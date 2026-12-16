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
  const alphabet = "ABCDEFGHIJKL";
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
  // Два кольца со сдвигом на полшага. У каждого узла четыре соседа.
  function loom(n, seed) {
    const r = rng(seed),
      half = n / 2,
      e = [],
      points = [];
    for (let i = 0; i < n; i++) {
      const inner = i >= half,
        angle = (2 * Math.PI * (i + (inner ? 0.5 : 0))) / half;
      const radius = inner ? 96 : 201;
      points.push([
        250 + radius * Math.sin(angle),
        250 - radius * Math.cos(angle),
      ]);
    }
    const add = (a, b) =>
      e.push({
        a: Math.min(a, b),
        b: Math.max(a, b),
        w: 1 + Math.floor(r() * 12),
      });
    for (let i = 0; i < half; i++) {
      const next = (i + 1) % half;
      add(i, next);
      add(half + i, half + next);
      add(i, i + half);
      add(next, i + half);
    }
    return { n, e, points };
  }
  // F свободная сборка, K и P алгоритмы, S обмен, R обрыв, L ограничение степени.
  const campaign = [
    [preset(3, "AB1 BC2 AC4"), "F"],
    [preset(4, "AB3 BC1 CD4 AD2 AC5"), "KF"],
    [preset(5, "AB1 BC4 CD2 DE3 AE6 BD5 BE2"), "KS"],
    [preset(5, "AB1 BC2 AC3 CD4 DE5 AE8"), "KR"],
    [preset(6, "AB1 BC2 CD7 DE1 EF2 AF6 AC3 DF3 CF5"), "KL"],
    [preset(6, "AB2 BC2 CD4 DE2 EF2 AF4 AC2 DF2 AD6"), "KSR"],
    [loom(8, 122), "KRL"],
    [preset(4, "AB2 BC1 CD3 AD6 AC5"), "P"],
    [preset(5, "AB4 BC1 CD2 DE2 AE5 AC6 CE1"), "PS"],
    [loom(8, 419), "PRL", 2],
    [loom(10, 152), "PSR", 4],
    [loom(10, 101), "BOL", 0],
    [loom(12, 223), "BRSL", 3],
    [loom(12, 581), "BORSL", 6],
  ];
  // Колесо и решётка добавляют развилки и диагональные обходы.
  function board(shape, n, seed) {
    if (shape === "rings") return loom(n, seed);
    const random = rng(seed),
      e = [],
      points = [];
    const link = (u, v) =>
      e.push({
        a: Math.min(u, v),
        b: Math.max(u, v),
        w: 1 + Math.floor(random() * 12),
      });
    if (shape === "wheel") {
      for (let i = 0; i < n - 1; i++) {
        const angle = (i * 2 * Math.PI) / (n - 1);
        points.push([250 + 194 * Math.sin(angle), 250 - 194 * Math.cos(angle)]);
        link(i, (i + 1) % (n - 1));
        link(i, n - 1);
      }
      points.push([250, 250]);
    } else {
      const cols = n / 3;
      for (let i = 0; i < n; i++) {
        const x = i % cols,
          y = Math.floor(i / cols);
        points.push([
          250 + (x - (cols - 1) / 2) * (cols === 3 ? 136 : 108),
          250 + (y - 1) * (cols === 3 ? 136 : 118),
        ]);
        if (x) link(i - 1, i);
        if (y) link(i - cols, i);
        if (x && y)
          random() < 0.5 ? link(i - cols - 1, i) : link(i - 1, i - cols);
      }
    }
    return { n, e, points };
  }
  chapters.push(
    "Сигнальные огни",
    "Звёздный атлас",
    "Шёлковый лабиринт",
    "Острова тумана",
    "Полярная ночь",
    "Возвращение рассвета",
  );
  // Для каждого поля заданы форма, размер, веса по зерну, этапы и метки.
  // D разделяет маяки, Q связывает звёзды, T прокладывает сквозной путь.
  const journey = [
    [
      "Два берега",
      "wheel",
      7,
      11001,
      "D",
      "AD",
      "Оба берега видят свет. Вслед за ним в дельту вошли лодки.",
    ],
    [
      "Огни дельты",
      "rings",
      8,
      11520,
      "PD",
      "BG",
      "Вода разнесла огни по двум рукавам реки.",
    ],
    [
      "Лодочная станция",
      "grid",
      9,
      12019,
      "D",
      "AI",
      "Последняя лодка вернулась. На мачте вспыхнул третий фонарь.",
    ],
    [
      "Третий фонарь",
      "wheel",
      10,
      12504,
      "D",
      "ADG",
      "Три луча выхватили из тумана чьи-то белые паруса.",
    ],
    [
      "Белые паруса",
      "rings",
      10,
      13061,
      "KD",
      "CEI",
      "Корабли идут на север. На горизонте видна гавань.",
    ],
    [
      "Тихая гавань",
      "grid",
      12,
      13646,
      "PRD",
      "ADJ",
      "В гавани хранится карта, на которой исчезли все звёзды.",
    ],
    [
      "Ковш",
      "wheel",
      7,
      14063,
      "Q",
      "ACE",
      "Три звезды зажглись над колодцем.",
    ],
    [
      "Лисья тропа",
      "grid",
      9,
      14670,
      "Q",
      "ACG",
      "Лиса пробежала по тропе и стряхнула иней с ветвей.",
    ],
    [
      "Ледяная ветвь",
      "rings",
      8,
      15085,
      "FQ",
      "ABDF",
      "Сквозь прозрачный лёд проступил силуэт птицы.",
    ],
    [
      "Крыло лебедя",
      "wheel",
      11,
      15555,
      "Q",
      "ACFHI",
      "Лебедь поднялся над лесом. За ним тянется перламутровый след.",
    ],
    [
      "Жемчужный хвост",
      "rings",
      10,
      16119,
      "SQ",
      "ACDFI",
      "В сияющем хвосте кометы показался дракон.",
    ],
    [
      "Спящий дракон",
      "grid",
      12,
      16549,
      "DQ",
      "ADFL",
      "Дракон выдохнул облако пара. В нём блеснуло ушко иглы.",
    ],
    [
      "Ушко иглы",
      "wheel",
      7,
      17173,
      "T",
      "AC",
      "Нить проскользнула в самое узкое отверстие.",
    ],
    [
      "Змейка",
      "grid",
      9,
      17504,
      "T",
      "AI",
      "На шёлке остался след, похожий на изгиб реки.",
    ],
    [
      "Петля времени",
      "rings",
      8,
      18024,
      "PT",
      "AH",
      "Часовая стрелка сдвинулась. Полночь совсем близко.",
    ],
    [
      "Витая лестница",
      "wheel",
      10,
      18506,
      "T",
      "BF",
      "На вершине башни ветер подхватил конец нити.",
    ],
    [
      "Речной меандр",
      "rings",
      10,
      19004,
      "FT",
      "CG",
      "Нить обогнула скалы и легла поперёк ущелья.",
    ],
    [
      "Подвесной мост",
      "grid",
      12,
      19504,
      "ST",
      "AL",
      "Мост выдержал. Вдалеке показались острова.",
    ],
    [
      "Северная отмель",
      "grid",
      9,
      20030,
      "LD",
      "CDH",
      "Между островами открылась узкая полоса суши.",
    ],
    [
      "Залив туманов",
      "rings",
      10,
      20521,
      "PRQ",
      "BDEG",
      "Ветер разогнал туман над заливом.",
    ],
    [
      "Четыре ветра",
      "wheel",
      11,
      21012,
      "D",
      "ADFH",
      "Четыре ветра натянули паруса.",
    ],
    [
      "Ночное течение",
      "grid",
      12,
      21503,
      "KRT",
      "CJ",
      "Течение вынесло лодку к синим скалам.",
    ],
    [
      "Синие скалы",
      "rings",
      12,
      22118,
      "QD",
      "ACFH",
      "На скалах вспыхнули сигнальные костры.",
    ],
    [
      "Порт маяков",
      "grid",
      12,
      22578,
      "BSD",
      "ACHJ",
      "Корабль вошёл в порт. Над причалом зажглось полярное сияние.",
    ],
    [
      "Морозный узор",
      "rings",
      10,
      23089,
      "LQ",
      "ACEG",
      "Иней сложился в первый знак зимнего неба.",
    ],
    [
      "Танец льдин",
      "grid",
      12,
      23536,
      "DT",
      "BI",
      "Две льдины сошлись, открыв дорогу к полюсу.",
    ],
    [
      "Звёздная россыпь",
      "wheel",
      12,
      24039,
      "KQ",
      "ACDFHJ",
      "Звёзды отразились в хрустальном куполе.",
    ],
    [
      "Хрустальный купол",
      "rings",
      12,
      24512,
      "SLD",
      "DFK",
      "С купола скатились три светящиеся капли.",
    ],
    [
      "Стрела компаса",
      "grid",
      12,
      25003,
      "PRT",
      "DF",
      "Компас указал на самую яркую звезду.",
    ],
    [
      "Полярная звезда",
      "rings",
      12,
      25564,
      "BOQ",
      "ABEGKL",
      "Звезда указала мотыльку путь домой.",
    ],
    [
      "Долина росы",
      "grid",
      12,
      26054,
      "KRD",
      "ADIL",
      "Небо посветлело на востоке.",
    ],
    [
      "Песочные часы",
      "rings",
      12,
      26501,
      "ST",
      "EH",
      "Последняя песчинка упала в нижнюю чашу.",
    ],
    [
      "Солнечный венец",
      "wheel",
      12,
      27051,
      "DQ",
      "BDFIJ",
      "Над горизонтом показался золотой обод.",
    ],
    [
      "Последняя тень",
      "grid",
      12,
      27504,
      "BLT",
      "AH",
      "Тень растаяла у подножия горы.",
    ],
    [
      "Предрассветный хор",
      "rings",
      12,
      28017,
      "SRQ",
      "ACDFHK",
      "Первые птицы запели. Осталось соединить края неба.",
    ],
    [
      "Первый луч",
      "grid",
      12,
      28557,
      "BORDT",
      "AL",
      "Мотылёк вышел из тени. Все пятьдесят узоров ожили в свете нового дня.",
    ],
  ];
  for (const [name, shape, n, seed, stages, labels, story] of journey) {
    const marks = [...labels].map((c) => alphabet.indexOf(c));
    names.push(name);
    campaign.push([
      { ...board(shape, n, seed), marks, story },
      stages,
      marks[0],
    ]);
  }
  const levels = campaign.map(([field, stages, root = 0], i) => ({
    ...field,
    stages,
    root,
    i,
    name: names[i],
    mode: stages[0],
    chapter:
      i < 3
        ? 0
        : i < 7
          ? 1
          : i < 11
            ? 2
            : i < 14
              ? 3
              : 4 + Math.floor((i - 14) / 6),
  }));
  function dsu(g, ids) {
    const p = Array.from({ length: g.n }, (_, i) => i);
    function find(x) {
      return p[x] === x ? x : (p[x] = find(p[x]));
    }
    function join(a, b) {
      if (find(a) === find(b)) return false;
      p[find(a)] = find(b);
      return true;
    }
    for (const k of ids) join(g.e[k].a, g.e[k].b);
    return {
      find,
      join,
      get count() {
        return new Set(p.map((_, i) => find(i))).size;
      },
    };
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
  const edgeName = (g, k) => alphabet[g.e[k].a] + alphabet[g.e[k].b];
  function path(g, ids, k) {
    const { a, b } = g.e[k];
    const paths = new Map([[a, []]]);
    for (const [x, route] of paths) {
      if (x === b) return route;
      for (const j of ids) {
        const e = g.e[j];
        const y = e.a === x ? e.b : e.b === x ? e.a : null;
        if (y !== null && !paths.has(y)) paths.set(y, [...route, j]);
      }
    }
    return [];
  }
  function degree(g, ids, v) {
    return ids.filter((k) => g.e[k].a === v || g.e[k].b === v).length;
  }
  // Перебираем допустимые наборы швов только у хрупких вершин.
  // Каждый набор задаёт обычную задачу на дополнение леса.
  function constrained(g, limits = [], initial = [], blocked = []) {
    if (dsu(g, initial).count !== g.n - initial.length)
      return { cost: Infinity, ids: [] };
    const incident = g.e
      .map((_, k) => k)
      .filter(
        (k) =>
          !initial.includes(k) &&
          !blocked.includes(k) &&
          limits.some(([v]) => degree(g, [k], v)),
      );
    let best = { cost: Infinity, ids: [] };
    function enumerate(j, forced, denied) {
      if (limits.some(([v, max]) => degree(g, forced, v) > max)) return;
      if (j === incident.length) {
        if (dsu(g, forced).count !== g.n - forced.length) return;
        const s = solve(g, "K", forced, denied);
        if (s.cost < best.cost) best = s;
        return;
      }
      const k = incident[j];
      enumerate(j + 1, [...forced, k], denied);
      enumerate(j + 1, forced, [...denied, k]);
    }
    enumerate(0, initial, blocked);
    return best;
  }
  function limitsFor(g) {
    const tree = solve(g).ids;
    const hubs = Array.from({ length: g.n }, (_, v) => v).sort(
      (a, b) => degree(g, tree, b) - degree(g, tree, a),
    );
    let limits = [];
    for (const v of hubs) {
      if (degree(g, tree, v) < 2) break;
      const next = [...limits, [v, 1]];
      if (isFinite(constrained(g, next).cost)) limits = next;
      if (limits.length === (g.i >= 9 ? 2 : 1)) break;
    }
    return limits;
  }
  // Буря разрушает часть дерева игрока. Остальные стежки закреплены.
  function fracture(g, tree, n) {
    let best;
    function visit(i, cuts) {
      if (cuts.length === n) {
        const fixed = tree.filter((k) => !cuts.includes(k));
        const s = solve(g, "K", fixed, cuts);
        if (!Number.isFinite(s.cost)) return;
        const d = dsu(g, fixed);
        const choices = g.e.filter(
          ({ a, b }, k) => !cuts.includes(k) && d.find(a) !== d.find(b),
        ).length;
        const score = choices * 100 + s.cost;
        if (!best || score > best.score) best = { fixed, blocked: cuts, score };
        return;
      }
      for (let j = i; j <= tree.length - n + cuts.length; j++)
        visit(j + 1, [...cuts, tree[j]]);
    }
    visit(0, []);
    return best || (n > 1 ? fracture(g, tree, n - 1) : null);
  }
  // Самый выгодный обмен в дереве. У оптимального дерева улучшений нет.
  function exchange(g, ids) {
    let best = null;
    g.e.forEach((e, k) => {
      if (ids.includes(k)) return;
      for (const out of path(g, ids, k)) {
        const saving = g.e[out].w - e.w;
        if (saving > 0 && (!best || saving > best.saving))
          best = { k, out, saving };
      }
    });
    return best;
  }
  function tangled(g) {
    const reverse = { ...g, e: g.e.map((e) => ({ ...e, w: 20 - e.w })) };
    return solve(reverse).ids;
  }
  // Минимальное дерево на выбранных вершинах. В режиме маяков
  // виртуально объединяем их до начала Краскала, чтобы не связать два огня.
  function span(g, initial, vertices, beacons = []) {
    const ids = [];
    const { join } = dsu(g, []);
    for (const v of beacons.slice(1)) join(beacons[0], v);
    for (const k of initial) {
      const { a, b } = g.e[k];
      if (!join(a, b)) return { cost: Infinity, ids: [] };
      ids.push(k);
    }
    const sorted = g.e.map((_, k) => k).sort((a, b) => g.e[a].w - g.e[b].w);
    for (const k of sorted) {
      const { a, b } = g.e[k];
      if (vertices.has(a) && vertices.has(b) && join(a, b)) ids.push(k);
    }
    const need = vertices.size - Math.max(1, beacons.length);
    return { cost: ids.length === need ? cost(g, ids) : Infinity, ids };
  }
  // Звёзды обязательны. Каждый прочий лоскут можно использовать для обхода.
  function constellation(g, marks, initial) {
    const required = new Set(marks);
    for (const k of initial) {
      required.add(g.e[k].a);
      required.add(g.e[k].b);
    }
    const optional = Array.from({ length: g.n }, (_, i) => i).filter(
      (v) => !required.has(v),
    );
    let best = { cost: Infinity, ids: [] };
    for (let mask = 0; mask < 2 ** optional.length; mask++) {
      const vertices = new Set(required);
      optional.forEach((v, i) => {
        if (mask & (1 << i)) vertices.add(v);
      });
      const tree = span(g, initial, vertices);
      if (tree.cost < best.cost) best = tree;
    }
    return best;
  }
  // Перебираем простые пути между концами нити. Путь обязан
  // включать все уже сделанные стежки, даже если они пока разрознены.
  function trail(g, [from, to], initial) {
    const adj = Array.from({ length: g.n }, () => []);
    g.e.forEach(({ a, b }, k) => {
      adj[a].push([b, k]);
      adj[b].push([a, k]);
    });
    let best = { cost: Infinity, ids: [] };
    const path = [];
    function visit(v, mask, spent) {
      if (spent >= best.cost) return;
      if (v === to) {
        if (path.length === g.n - 1 && initial.every((k) => path.includes(k)))
          best = { cost: spent, ids: [...path] };
        return;
      }
      for (const [w, k] of adj[v]) {
        if (mask & (1 << w)) continue;
        path.push(k);
        visit(w, mask | (1 << w), spent + g.e[k].w);
        path.pop();
      }
    }
    visit(from, 1 << from, 0);
    return best;
  }
  function optimum(s, initial = s.fixed) {
    const { mode, g, marks } = s;
    if (mode === "D")
      return span(
        g,
        initial,
        new Set(Array.from({ length: g.n }, (_, v) => v)),
        marks,
      );
    if (mode === "Q") return constellation(g, marks, initial);
    if (mode === "T") return trail(g, marks, initial);
    return constrained(g, s.limits, initial, s.blocked);
  }
  function practice(n, seed, mode) {
    const g = {
      ...(["D", "Q", "T"].includes(mode)
        ? board(n < 8 ? "wheel" : "rings", n, seed)
        : n >= 8
          ? loom(n, seed)
          : graph(n, seed)),
      i: -1,
      root: seed % n,
      name: "Свободное полотно",
      stages: mode,
    };
    if (["D", "Q", "T"].includes(mode)) {
      const a = seed % n;
      g.marks =
        mode === "T"
          ? n < 8
            ? [0, Math.floor(n / 2)]
            : [0, n - 1]
          : Array.from(
              { length: mode === "D" ? (n < 10 ? 2 : 3) : Math.ceil(n / 2) },
              (_, i) => (a + i * 2) % n,
            );
    }
    return g;
  }
  function begin(g, mode = g.mode, previous) {
    let fixed = [],
      blocked = [],
      limits = [],
      ids = [];
    if (mode === "S") ids = tangled(g);
    if (mode === "R") {
      const broken = fracture(
        g,
        previous || solve(g).ids,
        g.n < 6 ? 1 : g.n < 10 ? 2 : g.n < 12 ? 3 : 4,
      );
      fixed = broken.fixed;
      blocked = broken.blocked;
      ids = [...fixed];
    }
    if (mode === "L") limits = limitsFor(g);
    const marks = ["Q", "D", "T"].includes(mode) ? g.marks : [];
    const best = optimum({ g, mode, marks, limits, fixed, blocked }).cost;
    return {
      g,
      mode,
      marks,
      fixed,
      blocked,
      limits,
      best,
      ids,
      skipped: [],
      log: [],
      hints: 0,
      undos: 0,
      mistakes: 0,
      pending: null,
    };
  }
  function state(s) {
    const { g, ids, skipped, blocked, mode, best } = s;
    const d = dsu(g, ids),
      spent = cost(g, ids);
    const available = options(
      g,
      mode === "P" ? "P" : "K",
      ids,
      skipped.concat(blocked),
    );
    const groups = new Set(s.marks.map(d.find)).size;
    const complete =
      mode === "D"
        ? groups === s.marks.length && d.count === groups
        : mode === "Q"
          ? groups === 1
          : d.count === 1 && ids.length === g.n - 1;
    const win = complete && spent === best && s.pending === null;
    const full = complete && !win && mode !== "S";
    const stars = win
      ? 3 - Number(!!(s.mistakes || s.undos || s.hints)) - Number(s.hints > 0)
      : 0;
    return {
      d,
      groups,
      spent,
      available,
      win,
      full,
      stars,
      chosen: ids,
      skipped: skipped.concat(blocked),
    };
  }
  function act(s, k, take = true) {
    const { g, ids, mode, limits, pending } = s;
    const { available, d, win } = state(s);
    const e = g.e[k];
    const reject = (reason) => ({ ok: false, reason });
    if (!e || win || s.blocked.includes(k) || s.fixed.includes(k))
      return reject("Этот шов закреплён или недоступен.");
    const name = edgeName(g, k);
    const remember = (reason, kind, extra = {}) => {
      s.log.push({
        k,
        kind,
        reason,
        before: [...ids],
        passes: [...s.skipped],
        ...extra,
      });
      return { ok: true, reason };
    };
    if (mode === "S") {
      if (pending === null) {
        if (ids.includes(k))
          return reject(
            "Начни с пунктирного шва. Золотые швы уже входят в дерево.",
          );
        const cycle = path(g, ids, k);
        if (!cycle.some((j) => g.e[j].w > e.w))
          return reject(
            "В этом цикле нет шва дороже " + e.w + ". Обмен не сэкономит нить.",
          );
        s.pending = k;
        return {
          ok: true,
          reason:
            "Добавлен " +
            name +
            ". Сними более дорогой золотой шов на пути между " +
            name[0] +
            " и " +
            name[1] +
            ".",
        };
      }
      if (!path(g, ids, pending).includes(k))
        return reject(
          "Этот шов вне цикла. Если убрать его, часть полотна отделится.",
        );
      const saving = e.w - g.e[pending].w;
      if (saving <= 0)
        return reject("Для экономии сними шов дороже " + g.e[pending].w + ".");
      const result = remember(
        "Экономия " + saving + " ед. Дерево осталось связным.",
        "обмен",
        { added: pending },
      );
      s.ids = ids.filter((j) => j !== k).concat(pending);
      s.pending = null;
      return result;
    }
    const method = mode === "K" || mode === "P";
    if (ids.includes(k) && !method) {
      const result = remember("Шов снят. Нить вернулась в запас.", "снять");
      s.ids = ids.filter((j) => j !== k);
      return result;
    }
    if (!available.includes(k)) {
      if (mode === "P")
        return reject(
          d.find(e.a) === d.find(e.b)
            ? "Оба конца уже освещены. Выбери выход из света к тёмному лоскуту."
            : "Оба конца в темноте. Сначала подведи свет к одному из них.",
        );
      return reject("Этот шов уже рассмотрен.");
    }
    const cycle = d.find(e.a) === d.find(e.b);
    if (method && e.w > g.e[available[0]].w) {
      const cheap = available[0];
      return reject(
        (mode === "K"
          ? "Краскал сравнивает все оставшиеся швы. "
          : "Прим сравнивает все выходы из света. ") +
          edgeName(g, cheap) +
          " стоит " +
          g.e[cheap].w +
          ", а " +
          name +
          " стоит " +
          e.w +
          ". Даже при том же итоге это другой порядок.",
      );
    }
    if (!take) {
      if (mode !== "K" || !cycle)
        return reject(
          "Между лоскутами ещё нет пути. Краскал пропускает только циклы.",
        );
      const result = remember(
        "Путь уже есть. Пропуск сохранил " + e.w + " ед. нити.",
        "пропустить",
      );
      s.skipped.push(k);
      return result;
    }
    if (cycle)
      return reject(
        "Уже есть путь через " +
          path(g, ids, k)
            .map((j) => edgeName(g, j))
            .join(", ") +
          ". " +
          (mode === "K" ? "Выбери «Пропустить»." : "Новый шов замкнёт цикл."),
      );
    if (mode === "D") {
      const lit = new Set(s.marks.map(d.find));
      if (lit.has(d.find(e.a)) && lit.has(d.find(e.b)))
        return reject(
          "Этот шов соединит два маяка. Каждому нужна своя отдельная сеть.",
        );
    }
    if (mode === "T") {
      for (const v of [e.a, e.b]) {
        const end = s.marks.includes(v);
        if (degree(g, ids, v) >= (end ? 1 : 2))
          return reject(
            end
              ? "Лоскут " +
                  alphabet[v] +
                  " на конце пути. Здесь может быть только один шов."
              : "В " + alphabet[v] + " уже два шва. Третий создаст развилку.",
          );
      }
      const next = dsu(g, [...ids, k]);
      if (next.count > 1 && next.find(s.marks[0]) === next.find(s.marks[1]))
        return reject(
          "Концы встретятся слишком рано. Включи в маршрут все лоскуты.",
        );
    }
    const violation = limits.find(([v, n]) => degree(g, [...ids, k], v) > n);
    if (violation)
      return reject(
        "Лоскут " +
          alphabet[violation[0]] +
          " выдержит только один шов. Сними прежний шов или найди обход.",
      );
    const result = remember(
      name + " соединяет две группы. Расход " + e.w + " ед.",
      "сшить",
    );
    s.ids.push(k);
    return result;
  }
  function undo(s) {
    if (s.pending !== null) {
      s.pending = null;
      return true;
    }
    const last = s.log.pop();
    if (!last) return false;
    s.ids = last.before;
    s.skipped = last.passes;
    s.undos++;
    return true;
  }
  return {
    levels,
    chapters,
    practice,
    optimum,
    alphabet,
    graph,
    loom,
    dsu,
    solve,
    begin,
    state,
    act,
    undo,
    repairPuzzle,
    degree,
    edgeName,
    constrained,
    exchange,
    path,
    cost,
  };
})();
if (typeof module !== "undefined") module.exports = Eclipse;
