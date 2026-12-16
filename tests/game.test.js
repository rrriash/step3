const test = require("node:test");
const assert = require("node:assert/strict");
const { levels, graph, solve, state, begin, act, undo } = require("../engine");

// Независимый перебор всех подмножеств из n-1 швов и обход графа без DSU.
function brute(g) {
  let best = Infinity;
  const links = Array.from({ length: g.n }, () => []);
  function visit(i, left, cost) {
    if (cost >= best || g.e.length - i < left) return;
    if (!left) {
      const seen = new Set([0]);
      for (const a of seen) for (const b of links[a]) seen.add(b);
      if (seen.size === g.n) best = cost;
      return;
    }
    const { a, b, w } = g.e[i];
    links[a].push(b);
    links[b].push(a);
    visit(i + 1, left - 1, cost + w);
    links[a].pop();
    links[b].pop();
    visit(i + 1, left, cost);
  }
  visit(0, g.n - 1, 0);
  return best;
}
test("400 задач мастерской, 4 размера и разные стартовые лоскуты", () => {
  for (let n = 5; n <= 8; n++)
    for (let seed = 0; seed < 100; seed++) {
      const g = { ...graph(n, seed * 3923), root: seed % n };
      assert.equal(g.e.length, 2 * n - 3);
      const expected = brute(g);
      assert.ok(Number.isFinite(expected));
      assert.equal(solve(g, "K").cost, expected);
      assert.equal(solve(g, "P").cost, expected);
    }
});
test("Починка восстанавливает минимум после удаления шва на 120 графах", () => {
  const { repairPuzzle, dsu } = require("../engine");
  for (let i = 0; i < 120; i++) {
    const g = graph(6 + (i % 3), 437 * i);
    const r = repairPuzzle(g, i);
    assert.equal(r.d.count, 2);
    const expected = brute({
      ...g,
      e: g.e.filter((_, k) => !r.skipped.includes(k)),
    });
    for (const k of r.available) {
      const tree = [...r.chosen, k];
      const isBest =
        dsu(g, tree).count === 1 &&
        tree.reduce((a, j) => a + g.e[j].w, 0) === expected;
      assert.equal(r.answers.includes(k), isBest);
    }
  }
});
const { optimum, exchange, dsu, cost, degree, practice } = require("../engine");
function finish(s) {
  const { mode, g } = s;
  function apply(k, take = true) {
    assert.equal(act(s, k, take).ok, true);
  }
  if (mode === "S") {
    while (!state(s).win) {
      const move = exchange(g, s.ids);
      assert.ok(move);
      const start = state(s).spent;
      apply(move.k);
      apply(move.out);
      assert.equal(state(s).d.count, 1);
      assert.ok(state(s).spent < start);
    }
  } else if (["K", "P"].includes(mode)) {
    for (const { k, take } of solve(g, mode).steps) apply(k, take);
  } else {
    const solution = optimum(s);
    for (const k of solution.ids.slice().reverse())
      if (!s.fixed.includes(k)) apply(k);
  }
  assert.equal(state(s).win, true);
  assert.equal(state(s).stars, 3);
  if (mode === "D") {
    const d = dsu(g, s.ids);
    assert.equal(d.count, g.marks.length);
    assert.equal(new Set(g.marks.map(d.find)).size, g.marks.length);
  } else if (mode === "Q") {
    const d = dsu(g, s.ids);
    assert.equal(new Set(g.marks.map(d.find)).size, 1);
    if (g.i >= 0) assert.ok(s.ids.length < g.n - 1);
  } else assert.equal(s.ids.length, g.n - 1);
  return s.ids;
}
for (const g of levels)
  test(g.name, () => {
    const expected = brute(g);
    for (const method of ["K", "P"])
      assert.equal(solve(g, method).cost, expected);
    for (const first of g.mode === "B" ? ["K", "P"] : [g.mode]) {
      let tree;
      for (const m of g.stages) {
        const mode =
          m === "B" ? first : m === "O" ? (first === "K" ? "P" : "K") : m;
        const s = begin(g, mode, tree);
        if (mode === "R") {
          assert.ok(s.blocked.every((k) => tree.includes(k)));
          assert.ok(s.fixed.every((k) => tree.includes(k)));
          assert.equal(
            s.best,
            brute({ ...g, e: g.e.filter((_, k) => !s.blocked.includes(k)) }),
          );
        }
        if (mode === "L") {
          assert.ok(s.best > expected);
          assert.equal(s.best, bruteLeaves(g, s.limits));
        }
        tree = finish(s);
      }
    }
  });
// Удаляем хрупкие листья. Остаток обязан быть деревом, каждый лист
// соединён с ним своим самым дешёвым швом.
function bruteLeaves(g, limits) {
  const stable = Array.from({ length: g.n }, (_, i) => i).filter(
    (v) => !limits.some(([u]) => u === v),
  );
  const e = g.e
    .filter((x) => stable.includes(x.a) && stable.includes(x.b))
    .map((x) => ({ a: stable.indexOf(x.a), b: stable.indexOf(x.b), w: x.w }));
  const rest = brute({ n: stable.length, e });
  return limits.reduce(
    (n, [v]) =>
      n +
      Math.min(
        ...g.e
          .filter(
            ({ a, b }) =>
              (a === v && stable.includes(b)) ||
              (b === v && stable.includes(a)),
          )
          .map((x) => x.w),
      ),
    rest,
  );
}
test("Оптимальный итог и порядок алгоритма различаются", () => {
  const s = begin(levels[1], "F");
  for (const k of [0, 3, 1]) assert.ok(act(s, k).ok);
  assert.equal(state(s).stars, 3);
  const k = begin(levels[1], "K");
  assert.match(act(k, 0).reason, /другой порядок/);
  assert.equal(k.log.length, 0);
  assert.ok(act(k, 1).ok);
});
test("Цикл требует явного пропуска", () => {
  const s = begin(levels[3], "K");
  act(s, 0);
  act(s, 1);
  assert.equal(act(s, 2).ok, false);
  assert.equal(act(s, 2, false).ok, true);
  assert.equal(state(s).spent, 3);
  undo(s);
  assert.deepEqual(s.skipped, []);
});
test("При равенстве цен допустимы другие деревья", () => {
  const s = begin(levels[5], "K");
  for (const k of [6, 7, 0, 3]) assert.ok(act(s, k).ok);
  for (const k of [1, 4]) assert.ok(act(s, k, false).ok);
  assert.ok(act(s, 5).ok);
  assert.ok(state(s).win);
});
test("Прим сравнивает все выходы, а не все рёбра", () => {
  const s = begin(levels[7], "P");
  assert.match(act(s, 1).reason, /темноте/);
  assert.ok(!act(s, 0, false).ok);
  assert.ok(act(s, 0).ok);
  assert.ok(act(s, 1).ok);
  assert.ok(!act(s, 4).ok);
});
test("Обмен не может разорвать дерево и допускает отмену", () => {
  const s = begin(levels[12], "S"),
    tree = s.ids.slice(),
    m = exchange(s.g, tree);
  act(s, m.k);
  assert.equal(state(s).win, false);
  assert.ok(!act(s, m.k).ok);
  undo(s);
  assert.equal(s.pending, null);
  act(s, m.k);
  act(s, m.out);
  undo(s);
  assert.deepEqual(s.ids, tree);
});
test("Хрупкий лоскут нельзя превратить в транзитный", () => {
  const s = begin(levels[4], "L");
  assert.ok(act(s, 0).ok);
  assert.ok(!act(s, 1).ok);
  assert.ok(act(s, 0).ok);
  assert.equal(s.ids.length, 0);
});
test("Починка сохраняет уцелевшую часть и исключает разрывы", () => {
  const s = begin(levels[13], "R");
  assert.equal(s.blocked.length, 4);
  for (const k of [...s.fixed, ...s.blocked]) assert.ok(!act(s, k).ok);
  finish(s);
});
test("Поля мастерской разрешимы во всех режимах", () => {
  for (let seed = 1; seed <= 20; seed++)
    for (const n of [6, 7, 8, 10, 12]) {
      for (const mode of "KPFLSRDQT")
        finish(begin(practice(n, seed, mode), mode));
    }
});

test("У каждого из 50 уровней свой граф, награда и место в главе", () => {
  const { chapters } = require("../engine");
  assert.equal(levels.length, 50);
  assert.equal(new Set(levels.map((g) => JSON.stringify(g.e))).size, 50);
  assert.equal(new Set(levels.map((g) => g.name)).size, 50);
  assert.equal(
    levels.reduce((n, g) => n + g.stages.length, 0),
    111,
  );
  for (const g of levels) {
    assert.ok(chapters[g.chapter]);
    if (g.i >= 14) assert.ok(g.story);
  }
});

// Независимая проверка леса через стягивание всех маяков в одну вершину.
function merged(g) {
  const rest = Array.from({ length: g.n }, (_, i) => i).filter(
    (i) => !g.marks.includes(i),
  );
  const index = (v) => rest.indexOf(v) + 1;
  const e = g.e
    .map(({ a, b, w }) => ({ a: index(a), b: index(b), w }))
    .filter((x) => x.a !== x.b);
  return brute({ n: rest.length + 1, e });
}

// Стоимость пути по подмножествам посещённых лоскутов и последней вершине.
function route(g) {
  const [a, b] = g.marks;
  const dp = Array.from({ length: 1 << g.n }, () => Array(g.n).fill(Infinity));
  dp[1 << a][a] = 0;
  for (let mask = 1; mask < dp.length; mask++) {
    for (const { a: u, b: v, w } of g.e) {
      if (!(mask & (1 << v)))
        dp[mask | (1 << v)][v] = Math.min(
          dp[mask | (1 << v)][v],
          dp[mask][u] + w,
        );
      if (!(mask & (1 << u)))
        dp[mask | (1 << u)][u] = Math.min(
          dp[mask | (1 << u)][u],
          dp[mask][v] + w,
        );
    }
  }
  return dp.at(-1)[b];
}

// Минимум для подмножества звёзд с заданным корнем.
// Сливаем поддеревья у корня и переносим корень по кратчайшим путям.
function starCost(g) {
  const n = g.n;
  const dist = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)),
  );
  for (const { a, b, w } of g.e) dist[a][b] = dist[b][a] = w;
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        dist[i][j] = Math.min(dist[i][j], dist[i][k] + dist[k][j]);
  const dp = Array.from({ length: 1 << g.marks.length }, () =>
    Array(n).fill(Infinity),
  );
  g.marks.forEach((v, i) => (dp[1 << i] = dist[v].slice()));
  for (let mask = 1; mask < dp.length; mask++) {
    for (let left = (mask - 1) & mask; left; left = (left - 1) & mask)
      for (let v = 0; v < n; v++)
        dp[mask][v] = Math.min(dp[mask][v], dp[left][v] + dp[mask ^ left][v]);
    const prev = dp[mask].slice();
    for (let u = 0; u < n; u++)
      for (let v = 0; v < n; v++)
        dp[mask][v] = Math.min(dp[mask][v], prev[u] + dist[u][v]);
  }
  return Math.min(...dp.at(-1));
}
for (const [mode, check] of Object.entries({
  D: merged,
  Q: starCost,
  T: route,
})) {
  test(
    "Точный минимум и подсказки для режима " +
      { D: "Маяки", Q: "Созвездие", T: "Одна нить" }[mode],
    () => {
      for (const g of levels.filter((l) => l.stages.includes(mode))) {
        const s = begin(g, mode),
          target = check(g);
        assert.equal(s.best, target, g.name);
        assert.ok(Number.isFinite(target));
        const plan = optimum(s).ids;
        for (const k of plan) {
          assert.ok(act(s, k).ok);
          assert.equal(optimum(s, s.ids).cost, target);
        }
        assert.ok(state(s).win);
        assert.ok(undo(s));
        assert.ok(!state(s).win);
        assert.ok(act(s, plan.at(-1)).ok);
        assert.ok(state(s).win);
      }
    },
  );
}
test("Маяки остаются раздельными, а путь нельзя замкнуть до последнего лоскута", () => {
  const g = {
    n: 4,
    marks: [0, 2],
    e: [
      [0, 1],
      [1, 2],
      [2, 3],
      [0, 3],
      [1, 3],
    ].map(([a, b]) => ({ a, b, w: 1 })),
  };
  for (const mode of ["D", "T"]) {
    const s = begin(g, mode);
    assert.ok(act(s, 0).ok);
    assert.ok(!act(s, 1).ok);
    assert.deepEqual(s.ids, [0]);
    assert.ok(act(s, 2).ok);
    if (mode === "T") {
      assert.ok(!act(s, 3).ok);
      assert.ok(act(s, 4).ok);
    }
    assert.ok(state(s).win);
  }
  for (const ids of [
    [0, 1],
    [3, 2],
  ]) {
    const s = begin(g, "Q");
    for (const k of ids) assert.ok(act(s, k).ok);
    assert.ok(state(s).win);
  }
});
