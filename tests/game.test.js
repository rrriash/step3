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
for (const g of levels)
  test(g.name, () => {
    const expected = brute(g);
    for (const mode of ["K", "P"]) {
      const solution = solve(g, mode);
      assert.equal(solution.cost, expected);
      const s = begin(g, mode);
      for (const step of solution.steps) assert.ok(act(s, step.k, step.take));
      assert.equal(state(s).stars, 3);
      assert.equal(state(s).chosen.length, g.n - 1);
    }
  });
test("Цикл не даёт победу даже при достаточном запасе. Отмена восстанавливает журнал", () => {
  const s = begin(levels[3]);
  s.budget = 30;
  for (const k of [0, 1, 2]) act(s, k, true);
  assert.match(state(s).fail, /цикл/);
  assert.ok(!act(s, 3, true));
  assert.ok(undo(s));
  assert.equal(state(s).errors, 0);
  act(s, 2, false);
  act(s, 3, true);
  act(s, 4, true);
  assert.equal(state(s).stars, 2);
});
test("Допускаются разные рёбра минимального веса и разные остовы", () => {
  const s = begin(levels[5]);
  for (const k of [6, 7, 0, 3]) act(s, k, true);
  for (const k of [1, 4]) act(s, k, false);
  act(s, 5, true);
  assert.equal(state(s).stars, 3);
});
test("Прим разрешает только расширение освещённой области", () => {
  const s = begin(levels[7]);
  assert.ok(!act(s, 1, true));
  assert.ok(!act(s, 0, false));
  assert.equal(s.log.length, 0);
});
test("Перерасход и разрыв выявляются сразу", () => {
  const s = begin(levels[0]);
  act(s, 2, true);
  assert.match(state(s).fail, /нити/);
  const t = begin(levels[0]);
  t.budget = 100;
  act(t, 0, false);
  act(t, 1, false);
  assert.match(state(t).fail, /отрезана/);
});
test("Минимум с нарушением порядка приносит две звезды, финал требует точности", () => {
  const s = begin(levels[0]);
  act(s, 1, true);
  act(s, 0, true);
  assert.equal(state(s).stars, 2);
  const t = begin(levels[11], "K");
  act(t, 3, true);
  assert.match(state(t).fail, /порядок/);
});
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
