"use strict";
const {
  levels,
  chapters,
  alphabet: abc,
  graph,
  solve,
  begin,
  state,
  act,
  undo,
  edgeName,
  degree,
  dsu,
  exchange,
  optimum,
} = Eclipse;
const view = document.querySelector("#view");
const key = "eclipse-step3-v2";
let recent = null,
  records = {},
  saves = {},
  legacy = {},
  persistent = true,
  page = "",
  run = null,
  selected = null,
  marked = null,
  message = "",
  bad = false,
  series;
function validStars(n) {
  return [1, 2, 3].includes(n) ? n : 0;
}
try {
  const data = JSON.parse(localStorage.getItem(key) || "{}");
  legacy = JSON.parse(localStorage.getItem("eclipse-step3-v1") || "{}") || {};
  for (const g of levels) {
    if (validStars(data?.stars?.[g.i])) records[g.i] = data.stars[g.i];
    if (data?.saves?.[g.i]) saves[g.i] = data.saves[g.i];
    if (data?.recent === g.i && saves[g.i]) recent = g.i;
  }
} catch {
  persistent = false;
}
function storeProgress() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ stars: records, saves, recent }),
    );
  } catch {
    persistent = false;
  }
}
const best = (i) => records[i] || 0;
const total = () => Object.keys(records).length;
const unlocked = (i) =>
  !i ||
  best(i - 1) ||
  validStars(legacy[i - 1]?.K) ||
  validStars(legacy[i - 1]?.P);
const award = (n) =>
  '<span class="stars">' +
  "★".repeat(n) +
  "<span>" +
  "☆".repeat(3 - n) +
  "</span></span>";
const names = {
  D: "Маяки",
  Q: "Созвездие",
  T: "Одна нить",
  F: "Свободный узор",
  K: "Краскал",
  P: "Прим",
  S: "Переплетение",
  R: "После бури",
  L: "Хрупкий шёлк",
  B: "Выбор пути",
  O: "Другой путь",
};
const warn = () =>
  persistent
    ? ""
    : '<p role="status">Хранилище недоступно. Прогресс останется до закрытия страницы.</p>';

const num = (n) => String(n).padStart(2, "0");
function show(where, html) {
  const changed = page !== where;
  page = where;
  document.body.className = where;
  view.innerHTML = html;
  if (changed) {
    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
  }
}
function rules() {
  document.querySelector("#help").showModal();
}
function ornament(i) {
  const n = 5 + (i % 7),
    ink = ["#88cfc2", "#9cbee9", "#f1b28e", "#b29fda"][i % 4];
  const petals = Array.from(
    { length: n },
    (_, j) => `<g transform="rotate(${(j * 360) / n})">
 <path d="M0 -8 Q-${12 + Math.floor(i / 7) * 2} -24 0 -49 Q${12 + Math.floor(i / 7) * 2} -24 0 -8" fill="${ink}" stroke="#ffdf97"/>
 <path d="M0 -14 L0 -42 M-5 -28 L0 -22 L5 -28" fill="none" stroke="#154054"/>
 <circle cy="-54" r="2" fill="#f6cd87"/></g>`,
  ).join("");
  return `<svg class="art" viewBox="-62 -62 124 124" aria-hidden="true"><circle r="58" stroke="#c7a96f" stroke-dasharray="2 3" fill="#0c2038"/>${petals}<g transform="rotate(${180 / n}) scale(.6)" opacity=".8">${petals}</g><circle r="10" fill="#ffda8f"/><path d="M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2Z" fill="#12394a"/></svg>`;
}
let repair;
function newRepair(round = 1, score = 0) {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  const g = { ...graph(6 + Math.floor((round - 1) / 2), seed), root: 0 };
  repair = {
    ...Eclipse.repairPuzzle(g, seed),
    round,
    score,
    pick: null,
    answer: null,
    win: false,
  };
  drawRepair();
}
function chooseRepair(k) {
  if (repair.win || !repair.available.includes(k)) return;
  if (repair.pick === k) return mend();
  repair.pick = k;
  drawRepair();
  focusEdge(k);
}
function mend() {
  if (repair.win || repair.pick === null) return;
  const r = repair;
  r.win = true;
  const right = r.answers.includes(r.pick);
  if (right) r.score++;
  r.answer = right ? r.pick : r.answers[0];
  drawRepair();
}
function drawRepair() {
  const r = repair,
    g = r.g;
  const edge = (k) => abc[g.e[k].a] + abc[g.e[k].b] + " (" + g.e[k].w + ")";
  const chosen = r.win ? [...r.chosen, r.answer] : r.chosen;
  const board = field(
    { ...r, chosen, d: Eclipse.dsu(g, chosen) },
    { g, mode: "K" },
  );
  const right = r.win && r.answer === r.pick;
  const result = right
    ? "Верно! " +
      edge(r.answer) +
      " соединяет обе группы с минимальным расходом."
    : r.win
      ? edge(r.pick) +
        (r.cross.includes(r.pick) ? " обойдётся дороже. " : " замкнёт цикл. ") +
        "Подходит " +
        edge(r.answer) +
        ". На поле показана починка."
      : r.pick === null
        ? "Выбери шов и нажми на него ещё раз."
        : "Твой выбор: " + edge(r.pick) + ".";
  show(
    "play",
    `<div class="game">${board}<section class="controls"><small>Обрыв нити · ${r.round} / 5</small>
 <h2>${r.win && r.round === 5 ? "Итог: " + r.score + " из 5" : "Почини полотно"}</h2>
 <p>Шов ${edge(r.skipped[0])} порван. Соедини две группы одним самым дешёвым швом. В каждом раунде одна попытка.</p>
 <p class="msg" role="status">${result}</p>
 <div class="actions">${r.win ? (r.round === 5 ? '<button class="primary" onclick="newRepair()">Ещё серия</button>' : '<button class="primary" onclick="newRepair(repair.round+1,repair.score)">Дальше →</button>') : `<button id="mend" class="primary" ${r.pick === null ? "disabled" : ""} onclick="mend()">Починить</button>`}</div>
 <div class="tools"><button onclick="workshop()">К мастерской</button></div></section></div>`,
  );
}
function home() {
  const next = recent ?? levels.find((l) => !best(l.i))?.i;
  const resume = run && (!state(run).win || hasNext());
  const action = resume
    ? "draw()"
    : next === undefined
      ? "atlas()"
      : "start(" + next + ")";
  show(
    "home",
    `<div class="intro"><small>✦ &nbsp; Лунная мастерская &nbsp; ✦</small>
  <h1>Изнанка<br><em>затмения</em></h1>
  <p>Затмение разорвало небо. Соедини лоскуты световой нитью и верни мотыльку его узор.</p>
  <div class="scope">${levels.length} уровней · ${chapters.length} глав</div>
  <button class="primary" onclick="${action}">${resume ? "Продолжить" : next === undefined ? "Все полотна" : next || saves[0] ? "Продолжить · " + num(next + 1) : "Начать игру"} <span>→</span></button>
  <div class="links"><button onclick="atlas()">Карта</button><button onclick="album()">Альбом</button><button onclick="workshop()">Мастерская</button><button onclick="rules()">Правила</button></div>
  <a class="gdd-link" href="docs/GDD.pdf" target="_blank" rel="noopener">Дизайн-документ игры (PDF)</a>${warn()}</div>`,
  );
}
function heading(title, text) {
  return `<div class="heading"><small>✦ &nbsp; Лунная мастерская &nbsp; ✦</small><h2>${title}</h2><p>${text}</p>${warn()}${run && (!state(run).win || hasNext()) ? '<button class="resume" onclick="draw()">Вернуться к текущему полотну →</button>' : ""}</div>`;
}
function atlas() {
  const current =
    recent ??
    levels.find((l) => !best(l.i) && unlocked(l.i))?.i ??
    levels.length - 1;
  const labels = [
    "Основы",
    "Краскал",
    "Прим",
    "Выбор пути",
    "Маяки",
    "Созвездие",
    "Одна нить",
    "Смешанные задачи",
    "Сложные маршруты",
    "Финал",
  ];

  show(
    "atlas",
    heading(
      "Карта полотен",
      `Собрано ${total()} из ${levels.length} &nbsp; · &nbsp; ★ ${levels.reduce((a, l) => a + best(l.i), 0)} из ${levels.length * 3}`,
    ) +
      `<div class="jump"><button class="primary" onclick="start(${current})">К уровню ${num(current + 1)} · ${levels[current].name}</button><label>Глава <select aria-label="Перейти к главе" onchange="document.getElementById('chapter'+this.value)?.focus();this.selectedIndex=0"><option value="">Выбрать</option>${chapters.map((title, j) => `<option value="${j}">${j + 1}. ${title}</option>`).join("")}</select></label></div><div class="chapters">` +
      chapters
        .map(
          (title, j) =>
            `<section tabindex="-1" id="chapter${j}"><small>Глава ${j + 1} &nbsp; / &nbsp; ${labels[j]}</small><h3>${title}</h3>${levels
              .filter((l) => l.chapter === j)
              .map((l) => {
                const i = l.i,
                  open = unlocked(i);
                return `<button class="tile ${open && !best(i) ? "current" : ""}" ${open ? "" : "disabled"} onclick="start(${i})"><strong>${num(i + 1)}</strong><span>${l.name}<small>${[...l.stages].map((m) => names[m]).join(" · ")}</small></span><span>${open ? (saves[i] ? "↻" : best(i) ? award(best(i)) : "→") : "◇"}</span></button>`;
              })
              .join("")}</section>`,
        )
        .join("") +
      "</div>",
  );
}
function album() {
  show(
    "album",
    heading(
      "Альбом узоров",
      `Открыто ${total()} из ${levels.length}. Собери три звезды на каждом полотне.`,
    ) +
      '<div class="gallery">' +
      levels
        .map(
          ({ i, name }) =>
            `<button ${best(i) ? "" : "disabled"} onclick="start(${i})">${best(i) ? ornament(i) : '<span class="blank">✧</span>'}${best(i) ? name : "Узор " + num(i + 1)}<br>${best(i) ? award(best(i)) : ""}</button>`,
        )
        .join("") +
      "</div>",
  );
}
function workshop() {
  show(
    "workshop",
    heading(
      "Мастерская",
      "Тренируй любой приём на случайном поле. Здесь открыты все режимы.",
    ) +
      `
 <section class="options"><label>Лоскуты <select id="size">${[6, 7, 8, 10, 12].map((n) => `<option ${n === 8 ? "selected" : ""}>${n}</option>`).join("")}</select></label>
 <div class="training">${["K", "P", "F", "L", "S", "R", "D", "Q", "T"].map((m) => `<button onclick="randomGame('${m}')">${names[m]}</button>`).join("")}</div></section>
 <section class="options challenge"><h3>Обрыв нити</h3><p>Найди самую дешёвую замену порванному шву на пяти полотнах. Одна попытка на раунд.</p><button class="primary" onclick="newRepair()">Начать испытание</button></section>`,
  );
}
function randomGame(mode, n = Number(document.querySelector("#size").value)) {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  const g = Eclipse.practice(n, seed, mode);
  series = [];
  enter(g, mode);
}
function hasNext() {
  return series.length < run.g.stages.length - 1;
}
function method(stage, first) {
  return stage === "B"
    ? first
    : stage === "O"
      ? first === "K"
        ? "P"
        : "K"
      : stage;
}
function encode(s) {
  return {
    mode: s.mode,
    hints: s.hints,
    undos: s.undos,
    mistakes: s.mistakes,
    log: s.log.map((x) => [x.added ?? null, x.k, x.kind !== "пропустить"]),
    pending: s.pending,
  };
}
function checkpoint() {
  const { g } = run;
  if (g.i < 0) return;
  if (state(run).win && !hasNext()) {
    records[g.i] = Math.max(best(g.i), score());
    delete saves[g.i];
    recent = null;
  } else {
    saves[g.i] = [...series, run].map(encode);
    recent = g.i;
  }
  storeProgress();
}
function score() {
  return Math.min(...[...series, run].map((s) => state(s).stars));
}
function restore(g) {
  const saved = saves[g.i];
  if (!Array.isArray(saved) || !saved.length || saved.length > g.stages.length)
    return false;
  const all = [];
  try {
    for (const item of saved) {
      const mode = method(g.stages[all.length], saved[0].mode);
      if (
        mode !== item.mode ||
        !["K", "P", "S", "F", "L", "R", "D", "Q", "T"].includes(mode)
      )
        return false;
      const s = begin(g, mode, all.at(-1)?.ids);
      for (const [added, k, take] of item.log) {
        if (added !== null && !act(s, added).ok) return false;
        if (!act(s, k, take).ok) return false;
      }
      if (item.pending !== null && !act(s, item.pending).ok) return false;
      for (const stat of ["hints", "undos", "mistakes"])
        s[stat] = Number(item[stat]) || 0;
      if (all.length < saved.length - 1 && !state(s).win) return false;
      all.push(s);
    }
    run = all.pop();
    series = all;
    resetSelection();
    page = "";
    draw();
    return true;
  } catch {
    return false;
  }
}
function start(i, choice, reset = false) {
  if (!unlocked(i)) return;
  const g = levels[i];
  if (!reset && !choice && restore(g)) return;
  if (g.mode === "B" && !choice) {
    show(
      "select",
      heading(
        g.name,
        g.stages.includes("O")
          ? "Пройди полотно обоими способами. Выбери, с какого начать."
          : "Выбери первый способ. Затем предстоит починить именно твоё дерево.",
      ) +
        `
 <section class="options"><h3>Первый этап</h3><div class="actions"><button onclick="start(${i},'K')">Все группы<br><b>Краскал</b></button><button onclick="start(${i},'P')">От ${abc[g.root]}<br><b>Прим</b></button></div></section>`,
    );
    return;
  }
  series = [];
  enter(g, choice || g.mode);
}
function resetSelection() {
  selected = null;
  marked = null;
  message = "";
  bad = false;
}
function enter(g, mode) {
  run = begin(g, mode, series.at(-1)?.ids);
  resetSelection();
  page = "";
  checkpoint();
  draw();
}
function nextStage() {
  if (!state(run).win) return;
  const g = run.g;
  if (!hasNext()) {
    if (g.i < 0) randomGame(run.mode, g.n);
    else if (g.i === levels.length - 1) album();
    else start(g.i + 1);
    return;
  }
  series.push(run);
  enter(g, method(g.stages[series.length], series[0].mode));
}
function label(k) {
  return edgeName(run.g, k) + " (" + run.g.e[k].w + ")";
}
function focusEdge(k) {
  const el = view.querySelector('[data-id="' + k + '"]');
  if (el) el.focus({ preventScroll: true });
}
function pick(k) {
  if (state(run).win) return;
  if (selected === k) return play(true);
  const { g, mode, ids, pending, fixed, blocked } = run;
  resetSelection();
  if (blocked.includes(k))
    message = "Обрыв. Этот шов недоступен до конца этапа.";
  else if (fixed.includes(k))
    message = "Уцелевший шов закреплён. Соедини группы новыми стежками.";
  else {
    selected = k;
    const removal = ids.includes(k);
    const action =
      mode === "S"
        ? pending === null
          ? "добавить шов и замкнуть цикл"
          : "снять шов из цикла"
        : removal
          ? "снять стежок"
          : "сшить";
    message = label(k) + ". Нажми ещё раз, чтобы " + action + ".";
    if (mode === "S" && pending === null && removal)
      message = "Шов " + label(k) + " уже в дереве. Начни с пунктирной линии.";
    if (mode === "S" && pending !== null && !removal)
      message =
        "Цикл уже есть. Теперь выбери золотой шов на нём или нажми «Отмена».";
    if (mode === "K")
      message =
        label(k) +
        ". Нажми ещё раз, чтобы сшить, или пропусти шов, если он замыкает цикл.";
    if (g.i === 3 && mode === "K" && k === 2 && ids.length === 2)
      message = "AC замкнёт цикл. Нажми «Пропустить» или клавишу X.";
    if (g.i === 0 && mode === "F")
      message =
        label(k) +
        ". Нажми ещё раз, чтобы " +
        action +
        ". На этом этапе порядок любой.";
  }
  draw();
  focusEdge(k);
}
function play(take) {
  if (selected === null) return;
  const k = selected;
  const result = act(run, k, take);
  resetSelection();
  message = result.reason;
  if (result.ok && objective(run, state(run))) message = "";
  if (!result.ok) {
    run.mistakes++;
    bad = true;
    marked = k;
    if (run.mode === "K" && state(run).available.includes(k)) selected = k;
  }
  checkpoint();
  draw();
  if (result.ok && run.ids.includes(k)) {
    const line = view.querySelector('[data-stitch="' + k + '"]');
    if (line && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const length = line.getTotalLength();
      line.animate(
        [
          { strokeDasharray: length + " " + length, strokeDashoffset: length },
          { strokeDasharray: length + " " + length, strokeDashoffset: 0 },
        ],
        { duration: 320, easing: "ease-out" },
      );
    }
  }
  if (!state(run).win)
    focusEdge(selected ?? view.querySelector("[data-id]")?.dataset.id);
}
function back() {
  if (undo(run)) {
    resetSelection();
    message = "Последнее действие отменено.";
    checkpoint();
    draw();
  }
}
function hint() {
  const s = run,
    v = state(s),
    { g, mode, ids } = s;
  if (v.win) return;
  resetSelection();
  if (mode === "K" || mode === "P") {
    marked = v.available[0];
    const e = g.e[marked];
    message =
      label(marked) +
      (v.d.find(e.a) === v.d.find(e.b)
        ? ". Уже есть путь. Пропусти шов."
        : ". Это самый дешёвый доступный шов. Сшей лоскуты.");
  } else if (mode === "S") {
    const move = exchange(g, ids);
    if (s.pending === null) {
      marked = move.k;
      message =
        "Начни обмен с " +
        label(marked) +
        ". Он создаст цикл с более дорогим швом.";
    } else {
      marked = Eclipse.path(g, ids, s.pending).sort(
        (a, b) => g.e[b].w - g.e[a].w,
      )[0];
      message = "Сними " + label(marked) + ". Это самый дорогой шов в цикле.";
    }
  } else {
    const add = optimum(s, ids);
    if (add.cost === s.best) {
      marked = add.ids.find((k) => !ids.includes(k));
      message =
        "Добавь " + label(marked) + ". После этого ещё можно уложиться в цель.";
    } else {
      const target = optimum(s);
      marked = ids.find((k) => !target.ids.includes(k));
      message =
        "Сними " + label(marked) + ". С текущими швами минимум недостижим.";
    }
  }
  s.hints++;
  checkpoint();
  draw();
}
function field(v, board = run) {
  const { g, mode } = board,
    { chosen, skipped, d, win } = v;
  const points =
    g.points ||
    Array.from({ length: g.n }, (_, i) => [
      250 + 183 * Math.sin((2 * Math.PI * i) / g.n),
      250 - 183 * Math.cos((2 * Math.PI * i) / g.n),
    ]);
  const compact = !!g.points;
  const radius = compact ? 22 : 31,
    price = compact ? 17 : 21;
  let lines = "",
    buttons = "";
  const turn = v.g ? v.pick : selected;
  const gold = chosen;
  const cycle =
    board.pending != null ? Eclipse.path(g, chosen, board.pending) : [];
  const step = [...chosen, ...skipped].length;
  const guide =
    !v.g && !win && turn === null && !bad && marked === null && !message
      ? g.i === 0 && step === 0
        ? 0
        : g.i === 1 && mode === "K" && step === 0
          ? 1
          : g.i === 7 && step === 0
            ? 0
            : -1
      : -1;
  g.e.forEach(({ a, b, w }, k) => {
    const [x, y] = points[a],
      [X, Y] = points[b];
    const active =
      !win &&
      (mode !== "S" ||
        (board.pending === null ? !gold.includes(k) : gold.includes(k))) &&
      !skipped.includes(k) &&
      (!gold.includes(k) ||
        (!v.g && !["K", "P"].includes(mode) && !board.fixed.includes(k))) &&
      board.pending !== k;
    const status = skipped.includes(k)
      ? "skipped"
      : board.pending === k
        ? "proposed"
        : gold.includes(k)
          ? "sewn"
          : mode === "P" && !v.available.includes(k)
            ? "dim"
            : "ready";
    const extra =
      (turn === k ? " selected" : "") +
      (!v.g && marked === k ? (bad ? " wrong" : " guided") : "") +
      (guide === k && active ? " guided" : "") +
      (cycle.includes(k) ? " ring" : "");
    const span = Math.min(b - a, g.n - b + a);
    const f = compact
      ? 1
      : span === 1
        ? 1.04
        : span === 2 && g.n >= 6
          ? 0.86
          : 1;
    const mx = 250 + f * ((x + X) / 2 - 250),
      my = 250 + f * ((y + Y) / 2 - 250);
    const route = `M${x} ${y} Q${2 * mx - (x + X) / 2} ${2 * my - (y + Y) / 2} ${X} ${Y}`;
    const click = active
      ? `onclick="${v.g ? "chooseRepair" : "pick"}(${k})" ${!v.g && mode === "K" ? `oncontextmenu="event.preventDefault();selected=${k};play(false)"` : ""}`
      : "";
    lines += `<path data-stitch="${k}" class="thread ${status}${extra}" d="${route}" fill="none"/>${active ? `<path class="hit" data-line="${k}" d="${route}" ${click}/>` : ""}`;
    buttons += `<g transform="translate(${mx} ${my})" class="edge ${status}${extra}" ${active ? `data-id="${k}" role="button" tabindex="0" aria-label="Шов ${abc[a]} ${abc[b]}, цена ${w}${gold.includes(k) ? ", сшит" : ""}" aria-pressed="${turn === k}" ${click}` : ""}>
 <circle r="${price + 6}" fill="transparent"/><circle class="price" r="${price}"/><text y="${compact ? 6 : 8}">${status === "skipped" ? "×" : w}</text></g>`;
  });
  const colors = [
    "#e7b7a0",
    "#8dded2",
    "#a6bdf0",
    "#e8d294",
    "#cfade1",
    "#a9d58a",
    "#eb96b5",
    "#96cad8",
    "#f19969",
    "#7bc4a0",
    "#99a2f0",
    "#fff5cf",
  ];
  const nodes = points
    .map(([x, y], j) => {
      const dark = mode === "P" && d.find(j) !== d.find(g.root);
      const fragile = board.limits?.some(([v]) => v === j);
      const marked = board.marks?.includes(j);
      const halo =
        mode === "D" ? "#6ef9ff" : mode === "Q" ? "#ffdb68" : "#ff9cf5";
      const ring = marked
        ? `<circle r="${radius + 5}" fill="#071831" stroke="${halo}" stroke-width="4"/><circle r="${radius + 1}" fill="none" stroke="#081b32" stroke-width="3"/>`
        : "";
      const fill = fragile
        ? "#ffc3d5"
        : mode === "P"
          ? dark
            ? "#213758"
            : "#ffda86"
          : colors[d.find(j)];
      return `<g transform="translate(${x} ${y})" class="node"><title>${abc[j]}${marked ? (mode === "D" ? " · маяк" : mode === "Q" ? " · звезда" : " · конец пути") : ""}</title>${ring}<circle r="${radius}" fill="${marked ? halo : fill}" stroke="${fragile ? "#ff669e" : "#ffe4a8"}" stroke-width="${fragile ? 5 : 2}"/><circle r="${radius - 5}" fill="none" stroke="${dark ? "#b2bfd7" : "#4d493d"}" stroke-width="1.5" stroke-dasharray="4 3"/><text y="${compact ? 7 : 9}" fill="${dark ? "white" : "#0b1c32"}">${abc[j]}</text></g>`;
    })
    .join("");
  return `<div class="hoop ${compact ? "compact" : ""}"><svg viewBox="0 0 500 500" role="group" aria-label="Полотно. Выбери шов и нажми повторно."><circle cx="250" cy="250" r="237" stroke="#cea876" stroke-width="2" stroke-dasharray="3 7" fill="none"/>${lines + buttons + nodes}</svg></div>`;
}
view.addEventListener("keydown", (e) => {
  if (page !== "play" || e.repeat) return;
  const target = e.target.closest("[data-id]");
  if (target && ["Enter", " "].includes(e.key)) {
    e.preventDefault();
    target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    return;
  }
  if (view.querySelector(".mission") && run && !state(run).win) {
    if (e.key === "Escape") {
      resetSelection();
      draw();
    }
    if (e.code === "KeyX" && run.mode === "K" && selected !== null) {
      e.preventDefault();
      play(false);
    }
  }
});
function coaching(s, v) {
  const { mode, g, ids, limits, pending, skipped } = s;
  const step = ids.length + skipped.length;
  const targets = s.marks.map((v) => abc[v]).join(", ");
  if (mode === "D")
    return `Голубые маяки ${targets} должны остаться в разных сетях. Подключи каждый лоскут ровно к одному маяку. Ищи самый дешёвый вариант.`;
  if (mode === "Q")
    return `Соедини золотые звёзды ${targets} с минимальным расходом. Остальные лоскуты можно пропустить или использовать для обхода.`;
  if (mode === "T")
    return `Проложи самый дешёвый путь от ${abc[s.marks[0]]} до ${abc[s.marks[1]]} через все лоскуты по одному разу. У розовых концов по одному шву, у остальных по два. Начни с любого шва.`;
  if (mode === "F") {
    if (g.i === 0) {
      if (!step)
        return "Соедини A, B и C двумя швами за 3 единицы нити. Число на линии показывает цену. Дважды нажми на AB за 1 или на BC за 2.";
      if (v.spent > 2)
        return "Этот шов уже дороже цели. Нажми на него дважды, чтобы снять. Попробуй соединить лоскуты через B.";
      return (
        "Остался один лоскут. На него есть " +
        (s.best - v.spent) +
        " ед. нити. Оба порядка, AB потом BC и BC потом AB, дают тот же минимум."
      );
    }
    return (
      "Собери дерево за " +
      s.best +
      " ед. Начни с любого края, даже с самого дорогого шва будущего дерева. Здесь оценивается только итог."
    );
  }
  if (mode === "K") {
    if (g.i === 1 && !step)
      return "Теперь тренируем Краскала. Он всегда начинает с самого дешёвого шва на всём поле. Сравни AB за 3 и BC за 1. Такой порядок гарантирует минимум на любом поле.";
    if (g.i === 1 && step === 1)
      return "Теперь найди следующую цену по возрастанию. Можно начать отдельную группу вдали от первого шва.";
    if (g.i === 3 && step === 2)
      return "A и C уже соединены через B. У них один цвет. Выбери шов AC с ценой 3. Пропусти его, чтобы избежать цикла.";
    return "Рассматривай все швы от дешёвых к дорогим. Концы в одной группе? Пропусти шов. Иначе сшей. При равной цене порядок свободный.";
  }
  if (mode === "P") {
    if (g.i === 7 && !step)
      return "Начни с золотого A. BC стоит всего 1, но оба конца в темноте. Выбери самый дешёвый выход из A. Сравни AB, AC и AD.";
    if (g.i === 7 && step === 1)
      return "Свет дошёл до B. Теперь BC доступен. Сравни его со всеми выходами из A и B. Цена может стать ниже предыдущей.";
    return (
      "Начни от " +
      abc[g.root] +
      ". На каждом ходу найди самый дешёвый переход от любого золотого лоскута к тёмному. Не обязательно идти от последнего."
    );
  }
  if (mode === "S")
    return pending !== null
      ? "Появился цикл. Дважды нажми на более дорогой золотой шов внутри него. Другие стежки должны остаться на месте."
      : "Полотно уже связано, но слишком дорого. Добавь пунктирный шов и сними более дорогой шов из образовавшегося цикла. Добейся минимума.";
  if (mode === "L" && limits.length === 1)
    return (
      "Розовый лоскут " +
      abc[limits[0][0]] +
      " выдержит только один шов. Проложи путь в обход него. Швы можно снимать повторным двойным нажатием."
    );
  if (mode === "L")
    return (
      "Хрупкие лоскуты " +
      limits.map(([v]) => abc[v]).join(" и ") +
      " выдерживают по одному шву. Сначала продумай обход. Уложись в цель в любом порядке."
    );
  return (
    (s.blocked.length === 1 ? "Буря порвала шов " : "Буря порвала швы ") +
    s.blocked.map((k) => edgeName(g, k)).join(", ") +
    ". Повреждённые швы отмечены крестиком. Уцелевшие стежки закреплены. Соедини группы с минимальным расходом."
  );
}
function goalLine(s, v) {
  if (s.mode === "D") {
    const lit = new Set(s.marks.map(v.d.find));
    const connected = Array.from({ length: s.g.n }, (_, i) => i).filter((i) =>
      lit.has(v.d.find(i)),
    ).length;
    return "Свет · " + connected + "/" + s.g.n;
  }
  if (s.mode === "Q") return "Групп звёзд · " + v.groups;
  if (s.mode === "T") return "Швов · " + s.ids.length + "/" + (s.g.n - 1);
  if (s.mode === "S") return "Сэкономь ещё " + (v.spent - s.best) + " ед.";
  if (s.mode === "L")
    return s.limits
      .map(([j]) => abc[j] + " · " + degree(s.g, s.ids, j) + "/1")
      .join("   ");
  if (s.mode === "P") return "Свет · " + (s.ids.length + 1) + "/" + s.g.n;
  return "Групп · " + v.d.count;
}
function objective(s, v) {
  if (
    s.mode === "T" &&
    s.ids.length &&
    !Number.isFinite(optimum(s, s.ids).cost)
  )
    return "Путь зашёл в тупик. Через все лоскуты уже не пройти. Сними шов двойным нажатием или отмени ход.";
  if (v.full)
    return (
      "Расход выше цели на " +
      (v.spent - s.best) +
      ". Сними дорогой шов двойным нажатием и найди замену."
    );
  if (v.spent >= s.best && !["S", "K", "P"].includes(s.mode))
    return "Нити на завершение уже не хватит. Дважды нажми на сделанный шов, чтобы вернуть нить.";
  return "";
}
const rewards = [
  "Первая звезда загорелась. Её свет упал на спящий цветок.",
  "Лунный цветок раскрылся. Между лепестками блестит серебряная тропа.",
  "На конце тропы дрожит мотылёк. Ветер спутал нити на его крыльях.",
  "Мотылёк взлетел. Впереди два созвездия, стянутые тугим узлом.",
  "В узле прятались две звезды. Одной не хватает света.",
  "Звёзды-сёстры зажгли фонари в саду.",
  "Сад ожил. Подхвати искру, чтобы найти тропу в лесу.",
  "Искра осветила первую ветку. Остальной лес ещё спит.",
  "Лес проснулся. Слышишь, как на дубе зашуршали перья?",
  "Сова открыла глаза и показала дорогу к реке.",
  "В реке отразились два пути к луне.",
  "Оба пути сошлись у озера. В воде видно оборванное полотно неба.",
  "Зеркало ночи прояснилось. Осталось вернуть последний узор на крылья.",
  "Мотылёк расправил крылья. За озером погасли маяки. Помоги лодкам найти берег.",
];
function resultText() {
  const { g, mode } = run;
  if (mode === "D")
    return `У каждого маяка своя сеть. Все лоскуты получили свет. Всего сетей получилось ${run.marks.length}.`;
  if (mode === "Q")
    return `Все звёзды связаны. В созвездии ${run.ids.length + 1} из ${g.n} лоскутов. Расход нити минимален.`;
  if (mode === "T")
    return `Путь прошёл через все лоскуты без развилок. Для сравнения, обычному дереву на этом поле нужно ${solve(g).cost} ед. нити.`;
  if (mode === "F" && g.i === 0)
    return "1 + 2 и 2 + 1 дают один расход. Это оптимальное дерево. Дальше ты узнаешь, как находить минимум на любом поле.";
  if (mode === "K" && g.i === 1)
    return "Краскал выбрал BC, AD, AB по цене 1, 2, 3. Обратный порядок даст те же 6 единиц, но это уже другой способ. Попробуй его на следующем этапе.";
  if (mode === "S" && run.log.length)
    return (
      "Каждый обмен сохранил связность. Экономия за весь этап составила " +
      (Eclipse.cost(g, run.log[0].before) - run.best) +
      " ед."
    );
  if (mode === "L")
    return (
      "Все хрупкие лоскуты целы. Обычный минимум без ограничений равен " +
      solve(g).cost +
      ", с ограничением на швы получилось " +
      run.best +
      "."
    );
  if (mode === "R")
    return (
      "Все группы снова связаны. Для починки потребовалось " +
      (run.best - Eclipse.cost(g, run.fixed)) +
      " ед. дополнительной нити."
    );
  if (g.stages[series.length] === "O")
    return (
      "Оба алгоритма дали минимум " +
      run.best +
      ". Сравни их первые ходы в разборе."
    );
  if (mode === "P")
    return "Свет дошёл до каждого лоскута. Каждый стежок был самым дешёвым выходом из света.";
  return "Все лоскуты связаны без циклов. Минимальный расход достигнут.";
}
function draw() {
  const s = run,
    v = state(s),
    { g, mode, ids, pending } = s;
  const i = series.length,
    more = hasNext();
  const meta =
    g.i < 0 ? "Мастерская" : "Уровень " + num(g.i + 1) + " / " + levels.length;
  const phases =
    g.i < 0
      ? ""
      : `<div class="phase" aria-label="Этап ${i + 1} из ${g.stages.length}">${[...g.stages].map((m, j) => `<span class="${j < i ? "past" : j === i ? "now" : ""}" title="${names[method(m, series[0]?.mode || mode)]}"></span>`).join("")} <small>Этап ${i + 1} / ${g.stages.length}</small></div>`;
  const modeName = names[mode];
  const next = more
    ? "Дальше · " + names[method(g.stages[i + 1], series[0]?.mode || mode)]
    : g.i < 0
      ? "Новое полотно"
      : g.i === levels.length - 1
        ? "К альбому"
        : "Следующий уровень →";
  const front = `<small>${meta} &nbsp; / &nbsp; ${modeName}</small>${phases}`;
  const won = v.win
    ? `<h2>${more ? "Этап пройден" : g.i === levels.length - 1 ? "Затмение позади!" : "Полотно готово!"}</h2>
 <div class="reward">${!more ? ornament(Math.max(0, g.i)) : ""}<div>${award(more ? v.stars : score())}<p>Расход ${v.spent} · Цель ${s.best}</p></div></div>
 <p class="story">${resultText()}</p>
 ${!more && g.i >= 0 ? `<p class="chapter-note">${g.story || rewards[g.i]}</p>` : ""}
 ${(more ? v.stars : score()) < 3 ? `<p class="chapter-note">${(more ? v.stars : score()) === 1 ? "Подсказка стоит двух звёзд." : "За ошибку или отмену снимается одна звезда."} ${more ? "Можно повторить этот этап." : "В зачёт идёт худший этап полотна."}</p>` : ""}
 <button class="primary advance" onclick="nextStage()">${next}</button>
 <div class="tools"><button onclick="review()">Разбор</button>${["K", "P"].includes(mode) ? '<button onclick="review(true)">Сравнить методы</button>' : ""}
 <button onclick="enter(run.g,run.mode)">Повторить</button></div>${warn()}`
    : "";
  const explain = ["K", "P", "F"].includes(mode);
  const helper = explain
    ? '<button class="explanation" onclick="exampleOrder(run.mode===&quot;P&quot;?1:0)">Почему важен порядок?</button>'
    : '<button class="explanation" onclick="rules()">Как играть?</button>';
  const available = selected !== null;
  const alert = objective(s, v);
  const note =
    message ||
    alert ||
    (mode === "K"
      ? "Два нажатия на шов соединяют лоскуты. Для пропуска выдели шов и нажми «Пропустить»."
      : "Нажми на линию или цену. Нажми ещё раз для подтверждения.");
  const body = `<h2>${g.name}</h2>
 <div class="resources"><span>Расход / цель <b>${v.spent} / ${s.best}</b></span><b>${goalLine(s, v)}</b></div>
 <div class="meter"><div style="width:${100 * (mode === "S" ? s.best / v.spent : mode === "D" ? ids.length / (g.n - s.marks.length) : mode === "Q" ? (s.marks.length - v.groups) / (s.marks.length - 1) : ids.length / (g.n - 1))}%"></div></div>
 <p class="tip">${coaching(s, v)}</p>
 <div class="msg ${bad || (alert && !message) ? "error" : ""}" role="status">${note}</div>
 <div class="actions">${helper}${mode === "K" ? `<button class="primary" id="skip" ${available ? "" : "disabled"} onclick="play(false)">Пропустить</button>` : ""}</div>
 <div class="tools"><button onclick="back()" ${s.log.length || pending !== null ? "" : "disabled"}>↶ Отмена</button><button onclick="hint()">✧ Подсказка</button><button onclick="enter(run.g,run.mode)">↻ Заново</button></div>`;
  show(
    "play",
    `<div class="game">${field(v)}<section class="controls mission">${front}${v.win ? won : body}</section></div>`,
  );
  if (v.win) view.querySelector(".advance")?.focus({ preventScroll: true });
}
function review(compare = false) {
  const { g, mode, log, undos, mistakes, hints } = run;
  function column(title, list, cost) {
    return `<section><h3>${title}</h3><ol>${list.map((x) => `<li>${x.added === undefined ? "" : label(x.added) + " вместо "}${label(x.k)} · ${x.kind || (x.take ? "сшить" : "пропустить")}</li>`).join("")}</ol><b>Расход ${cost}</b></section>`;
  }
  function example(m) {
    const solution = solve(g, m);
    return column(names[m], solution.steps, solution.cost);
  }
  const other = ["K", "P"].includes(mode)
    ? example(mode)
    : column(
        "Один из минимумов",
        optimum(run).ids.map((k) => ({
          k,
          kind: run.fixed.includes(k) ? "закреплён" : "в решении",
        })),
        run.best,
      );
  const intro = compare
    ? "Краскал смотрит на всё поле, Прим растёт от " +
      abc[g.root] +
      ". При равных ценах порядок может отличаться."
    : "Ошибки · " +
      mistakes +
      "   Подсказки · " +
      hints +
      "   Отмены · " +
      undos +
      ". Подходит любое решение с минимальным расходом.";
  show(
    "review",
    heading(
      compare ? "Два пути к одному минимуму" : names[mode] + " · разбор",
      intro,
    ) +
      `<div class="columns">${compare ? example("K") + example("P") : column("Твои ходы", log, state(run).spent) + other}</div><div class="actions"><button onclick="draw()">К полотну</button></div>`,
  );
}
function exampleOrder(index) {
  const dialog = document.querySelector("#order");
  const config = [
    [
      [0, 1],
      "Краскал · расход 3",
      "AB стоит 1 и дешевле всех. Затем BC за 2 соединяет C с остальными. Краскал ищет минимум по всему полю и пропускает циклы.",
    ],
    [
      [1, 0],
      "Прим из C · расход 3",
      "Первый ход из C стоит 2. Шов AB за 1 пока недоступен. После BC он открывается. Получилось то же дерево, что у Краскала, хотя порядок другой.",
    ],
    [
      [2, 0],
      "Дороже на 2 · расход 5",
      "Шов AC за 4 соединяет лоскуты, но его можно заменить на BC за 2. Оба алгоритма избегают этой лишней траты.",
    ],
  ][index];
  const edges = [
    ["AB", 65, 32, 255, 32, 160, 32, 1],
    ["BC", 255, 32, 160, 158, 221, 95, 2],
    ["AC", 65, 32, 160, 158, 99, 95, 4],
  ];
  const [ids, title, info] = config;
  document.querySelector("#triangle").innerHTML =
    `<svg viewBox="0 0 320 190" aria-label="${ids.map((k) => edges[k][0]).join(", ")}" role="img">${edges
      .map(([name, x, y, X, Y, m, n, w], k) => {
        const on = ids.includes(k);
        return `<path d="M${x} ${y} L${X} ${Y}" stroke="${on ? "#ffcf77" : "#647991"}" stroke-width="${on ? 5 : 2}" stroke-dasharray="${on ? "none" : "4 5"}"/><text x="${m}" y="${n + 5}" fill="${on ? "#ffcf77" : "#b0c3d9"}" stroke="#0d2139" stroke-width="9" paint-order="stroke">${w}</text>`;
      })
      .join("")}${[
      [65, 32],
      [255, 32],
      [160, 158],
    ]
      .map(
        ([x, y], j) =>
          `<circle cx="${x}" cy="${y}" r="21" fill="${j === 2 && index === 1 ? "#ffcf77" : "#8edbd4"}"/><text x="${x}" y="${y + 6}" fill="#081628">${abc[j]}</text>`,
      )
      .join("")}</svg>`;
  dialog
    .querySelectorAll(".examples button")
    .forEach((b, i) => b.setAttribute("aria-pressed", i === index));
  document.querySelector("#explain").innerHTML =
    `<b>${title}</b><p>${info}</p><p>В свободном узоре важна сумма. На этапе с именем алгоритма нужно ещё и следовать его правилу.</p>`;
  if (!dialog.open) dialog.showModal();
}
home();
