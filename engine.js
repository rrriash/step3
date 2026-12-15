// Чистая логика доступна из браузера и из node --test.
const Eclipse = (() => {
  const names = [
    "Первый свет",
    "Лунный цветок",
    "Серебряная тропа",
    "Крылья мотылька",
    "Узел судьбы",
    "Две сестры",
    "Сад созвездий",
    "Искра",
    "Лес света",
    "Пробуждение совы",
    "Лунная река",
    "Два пути",
    "Зеркало ночи",
    "Изнанка затмения",
  ];
  const chapters = [
    "Искусство стежка",
    "Запутанные судьбы",
    "Распространение света",
    "Изнанка затмения",
  ];
  const alphabet = "ABCDEFGH";
  function rng(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  // Внешний контур делает граф связным. Срезаем углы многоугольника,
  // чтобы внутренние швы не пересекались и у каждой цены было место.
  function graph(n, seed) {
    const random = rng(seed),
      e = [],
      ring = Array.from({ length: n }, (_, i) => i);
    const add = (a, b) =>
      e.push({
        a: Math.min(a, b),
        b: Math.max(a, b),
        w: 1 + Math.floor(random() * 9),
      });
    ring.forEach((i) => add(i, (i + 1) % n));
    while (ring.length > 3) {
      const j = Math.floor(random() * ring.length);
      add(
        ring[(j + ring.length - 1) % ring.length],
        ring[(j + 1) % ring.length],
      );
      ring.splice(j, 1);
    }
    return { n, e };
  }
  function preset(n, list) {
    return {
      n,
      e: list.split(" ").map(([u, v, w]) => ({
        a: alphabet.indexOf(u),
        b: alphabet.indexOf(v),
        w: Number(w),
      })),
    };
  }
  const boards = [
    preset(3, "AB1 BC2 AC4"),
    preset(4, "AB3 BC1 CD4 AD2 AC5"),
    preset(5, "AB1 BC4 CD2 DE3 AE6 BD5 BE2"),
    preset(5, "AB1 BC2 AC3 CD4 DE5 AE8"),
    preset(6, "AB1 BC2 CD7 DE1 EF2 AF6 AC3 DF3 CF5"),
    preset(6, "AB2 BC2 CD4 DE2 EF2 AF4 AC2 DF2 AD6"),
    graph(7, 122),
    preset(4, "AB2 BC1 CD3 AD6 AC5"),
    preset(5, "AB4 BC1 CD2 DE2 AE5 AC6 CE1"),
    graph(6, 419),
    graph(7, 152),
    preset(6, "AB5 BC1 CD3 DE2 EF6 AF4 AC5 DF3 CF7"),
    graph(7, 223),
    graph(8, 581),
  ];
  const levels = boards.map((board, i) => ({
    ...board,
    i,
    name: names[i],
    chapter: i < 3 ? 0 : i < 7 ? 1 : i < 11 ? 2 : 3,
    mode: i < 7 ? "K" : i < 11 ? "P" : "B",
    root: [9, 10, 12].includes(i) ? [2, 4, 3][[9, 10, 12].indexOf(i)] : 0,
  }));
  function dsu(g, ids) {
    const p = Array.from({ length: g.n }, (_, i) => i);
    function find(x) {
      return p[x] === x ? x : (p[x] = find(p[x]));
    }
    for (const k of ids) {
      const { a, b } = g.e[k];
      p[find(a)] = find(b);
    }
    return { find, count: new Set(p.map((_, i) => find(i))).size };
  }
  function options(g, mode, chosen, skipped) {
    const { find } = dsu(g, chosen),
      root = find(g.root ?? 0);
    return g.e
      .map((_, k) => k)
      .filter((k) => {
        const { a, b } = g.e[k];
        return (
          !chosen.includes(k) &&
          !skipped.includes(k) &&
          (mode === "K" || (find(a) === root) !== (find(b) === root))
        );
      })
      .sort((a, b) => g.e[a].w - g.e[b].w || a - b);
  }
  function cost(g, ids) {
    return ids.reduce((sum, k) => sum + g.e[k].w, 0);
  }
  // С начальным лесом вычисляем самый экономный способ закончить попытку.
  function solve(g, mode = "K", initial = [], excluded = []) {
    const ids = [...initial],
      skipped = [...excluded],
      steps = [];
    while (ids.length < g.n - 1) {
      const k = options(g, mode, ids, skipped)[0];
      if (k === undefined) return { cost: Infinity, ids, steps };
      const e = g.e[k],
        { find } = dsu(g, ids),
        take = find(e.a) !== find(e.b);
      steps.push({ k, take });
      if (take) ids.push(k);
      else skipped.push(k);
    }
    return { ids, steps, cost: cost(g, ids) };
  }
  // Удаление одного ребра дерева оставляет две компоненты.
  // Выбираем разрыв с несколькими вариантами починки, когда это возможно.
  function repairPuzzle(g, seed) {
    const tree = solve(g).ids;
    const available = g.e.map((_, k) => k).filter((k) => !tree.includes(k));
    const cuts = tree
      .map((broken) => {
        const chosen = tree.filter((k) => k !== broken),
          d = dsu(g, chosen);
        const cross = available.filter(
          (k) => d.find(g.e[k].a) !== d.find(g.e[k].b),
        );
        const min = Math.min(...cross.map((k) => g.e[k].w));
        const answers = cross.filter((k) => g.e[k].w === min);
        return { g, chosen, skipped: [broken], available, d, cross, answers };
      })
      .filter((x) => x.answers.length);
    const varied = cuts.filter((x) => x.cross.length > x.answers.length);
    const pool = varied.length ? varied : cuts;
    return pool[seed % pool.length];
  }
  function begin(g, mode = g.mode) {
    if (!["K", "P"].includes(mode)) throw Error("Выбери способ вышивания");
    const best = solve(g).cost;
    return {
      g,
      mode,
      best,
      budget: best + (g.i < 0 || g.i >= 11 ? 0 : g.i < 3 ? 1 : 2),
      log: [],
      hints: 0,
      undos: 0,
    };
  }
  function state(s) {
    const { g, mode, log, budget, best } = s;
    const chosen = log.filter((x) => x.take).map((x) => x.k),
      skipped = log.filter((x) => !x.take).map((x) => x.k);
    const d = dsu(g, chosen),
      spent = cost(g, chosen),
      available = options(g, mode, chosen, skipped);
    const errors = log.filter((x) => !x.correct).length;
    const cycle = chosen.length > g.n - d.count;
    const minCost = cycle ? Infinity : solve(g, "K", chosen, skipped).cost;
    let fail = cycle
      ? "Этот шов замыкает цикл. Оба лоскута уже связаны. Отмени ход и пропусти шов."
      : !Number.isFinite(minCost)
        ? "После пропуска часть лоскутов отрезана. Отмени ход."
        : minCost > budget
          ? "Не хватит нити. Теперь нужно хотя бы " +
            minCost +
            ", а запас всего " +
            budget +
            ". Отмени ход."
          : g.i >= 11 && errors
            ? "В финале важен порядок ходов. " +
              log.at(-1).reason +
              " Отмени ход."
            : "";
    const win =
      !fail && d.count === 1 && chosen.length === g.n - 1 && spent <= budget;
    const stars = win
      ? 1 +
        Number(spent === best) +
        Number(spent === best && !errors && !s.hints && !s.undos)
      : 0;
    return { chosen, skipped, d, available, errors, spent, fail, win, stars };
  }
  function act(s, k, take) {
    const { available, d, fail, win } = state(s);
    if (fail || win || !available.includes(k) || (!take && s.mode === "P"))
      return false;
    const e = s.g.e[k],
      min = s.g.e[available[0]].w,
      cycle = d.find(e.a) === d.find(e.b);
    const reason =
      take && cycle
        ? "Этот шов замыкает цикл."
        : !take && !cycle
          ? "Шов соединяет разные группы."
          : e.w > min
            ? "Был доступен шов дешевле (" + min + ")."
            : take
              ? "Минимальный шов соединяет две группы."
              : "Пропуск сохраняет нить и не создаёт цикл.";
    s.log.push({ k, take, correct: e.w === min && take !== cycle, reason });
    return true;
  }
  function undo(s) {
    if (!s.log.length || state(s).win) return false;
    s.log.pop();
    s.undos++;
    return true;
  }
  return {
    repairPuzzle,
    levels,
    chapters,
    alphabet,
    graph,
    dsu,
    solve,
    begin,
    state,
    act,
    undo,
  };
})();
if (typeof module !== "undefined") module.exports = Eclipse;
