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
} = Eclipse;
const view = document.querySelector("#view");
const key = "eclipse-step3-v1";
let records = {},
  persistent = true,
  run = null,
  selected = null,
  message = "",
  page = "";
try {
  const data = JSON.parse(localStorage.getItem(key) || "{}");
  levels.forEach(({ i }) => {
    for (const mode of ["K", "P"]) {
      const stars = data?.[i]?.[mode];
      if ([1, 2, 3].includes(stars)) (records[i] ??= {})[mode] = stars;
    }
  });
} catch {
  persistent = false;
}
function save() {
  const { g, mode } = run;
  if (g.i < 0) return;
  const row = (records[g.i] ??= {});
  row[mode] = Math.max(row[mode] || 0, state(run).stars);
  try {
    localStorage.setItem(key, JSON.stringify(records));
  } catch {
    persistent = false;
  }
}
const best = (i) => Math.max(records[i]?.K || 0, records[i]?.P || 0);
const total = () => levels.filter((l) => best(l.i)).length;
const award = (n) =>
  '<span class="stars" aria-label="Звёзд ' +
  n +
  ' из 3">' +
  "★".repeat(n) +
  "<span>" +
  "☆".repeat(3 - n) +
  "</span></span>";
const warn = () =>
  persistent
    ? ""
    : '<p role="status">Хранилище недоступно. Прогресс останется до закрытия страницы.</p>';
const algorithm = (m) => (m === "K" ? "Краскал" : "Прим");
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
function home() {
  const next = levels.find((l) => !best(l.i))?.i;
  const resume = run && !state(run).win;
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
 <button class="primary" onclick="${action}">${resume ? "Продолжить" : next === undefined ? "Все полотна" : next ? "Продолжить · " + num(next + 1) : "Начать игру"} <span>→</span></button>
 <div class="links"><button onclick="atlas()">Карта</button><button onclick="album()">Альбом</button><button onclick="workshop()">Мастерская</button></div>${warn()}</div>`,
  );
}
function heading(title, text) {
  return `<div class="heading"><small>✦ &nbsp; Лунная мастерская &nbsp; ✦</small><h2>${title}</h2><p>${text}</p>${warn()}${run && !state(run).win ? '<button class="resume" onclick="draw()">Вернуться к текущему полотну →</button>' : ""}</div>`;
}
function atlas() {
  show(
    "atlas",
    heading(
      "Карта полотен",
      `Собрано ${total()} из 14 &nbsp; · &nbsp; ★ ${levels.reduce((a, l) => a + best(l.i), 0)} из 42`,
    ) +
      '<div class="chapters">' +
      chapters
        .map(
          (title, j) =>
            `<section><small>Глава ${["I", "II", "III", "IV"][j]} &nbsp; / &nbsp; ${["Основы", "Краскал", "Прим", "Выбор пути"][j]}</small><h3>${title}</h3>${levels
              .filter((l) => l.chapter === j)
              .map((l) => {
                const i = l.i,
                  open = !i || best(i - 1);
                return `<button class="tile ${open && !best(i) ? "current" : ""}" ${open ? "" : "disabled"} onclick="start(${i})"><strong>${num(i + 1)}</strong> ${l.name}<span>${open ? (best(i) ? award(best(i)) : "→") : "◇"}</span></button>`;
              })
              .join("")}</section>`,
        )
        .join("") +
      "</div>",
  );
}
function ornament(i) {
  const n = 5 + (i % 7),
    ink = ["#88cfc2", "#9cbee9", "#f1b28e", "#b29fda"][i % 4];
  const petals = Array.from(
    { length: n },
    (_, j) => `<g transform="rotate(${(j * 360) / n})">
 <path d="M0 -8 Q-18 -24 0 -49 Q18 -24 0 -8" fill="${ink}" stroke="#ffdf97"/>
 <path d="M0 -14 L0 -42 M-5 -28 L0 -22 L5 -28" fill="none" stroke="#154054"/>
 <circle cy="-54" r="2" fill="#f6cd87"/></g>`,
  ).join("");
  return `<svg class="art" viewBox="-62 -62 124 124" aria-hidden="true"><circle r="58" stroke="#c7a96f" stroke-dasharray="2 3" fill="#0c2038"/>${petals}<g transform="rotate(${180 / n}) scale(.6)" opacity=".8">${petals}</g><circle r="10" fill="#ffda8f"/><path d="M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2Z" fill="#12394a"/></svg>`;
}
function album() {
  const seals = levels
    .slice(11)
    .filter((l) => records[l.i]?.K && records[l.i]?.P).length;
  show(
    "album",
    heading(
      "Альбом узоров",
      `Открыто ${total()} из 14. Финальные полотна, пройденные обоими способами: ${seals} из 3.`,
    ) +
      '<div class="gallery">' +
      levels
        .map(
          ({ i, name }) =>
            `<button ${best(i) ? "" : "disabled"} onclick="start(${i})">${best(i) ? ornament(i) : '<span class="blank">✧</span>'}${best(i) ? name : "Узор " + num(i + 1)}<br>${best(i) ? award(best(i)) : ""}${records[i]?.K && records[i]?.P ? "<br>Оба способа ✓" : ""}</button>`,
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
      "Случайное полотно без подсказок. Нити хватит ровно на минимальное дерево.",
    ) +
      `
 <section class="options"><label>Число лоскутов <select id="size">${[5, 6, 7, 8].map((n) => `<option ${n === 7 ? "selected" : ""}>${n}</option>`).join("")}</select></label>
 <p>Повтори задачу другим способом или выбери новый узор.</p>${choices("randomGame")}</section>
 <section class="options challenge"><h3>Обрыв нити</h3><p>Один шов порвался. Найди самую дешёвую замену на каждом из пяти полотен.</p><button class="primary" onclick="newRepair()">Начать испытание</button></section>`,
  );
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
  repair.pick = k;
  drawRepair();
  document.querySelector("#mend").focus({ preventScroll: true });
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
        ? "Выбери цену шва."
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
function choices(callback, i) {
  const args = i === undefined ? "" : i + ",";
  return `<div class="actions"><button onclick="${callback}(${args}'K')">Нить единства<br><b>Краскал</b></button><button onclick="${callback}(${args}'P')">Нить света<br><b>Прим</b></button></div>`;
}
function randomGame(mode, n = Number(document.querySelector("#size").value)) {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  init(
    {
      ...graph(n, seed),
      i: -1,
      mode: "B",
      root: seed % n,
      name: "Свободное полотно",
    },
    mode,
  );
}
function start(i, m) {
  if (i && !best(i - 1)) return;
  const l = levels[i];
  if (l.mode === "B" && !m) {
    show(
      "select",
      heading(
        l.name,
        "В финале нет запаса нити. Следуй выбранному алгоритму на каждом ходу.",
      ) +
        `<section class="options"><p>Пройди полотно обоими способами, чтобы получить особую отметку в альбоме.</p>${choices("start", i)}<p>Краскал ${award(records[i]?.K || 0)} &nbsp; Прим ${award(records[i]?.P || 0)}</p></section>`,
    );
    return;
  }
  init(l, m || l.mode);
}
function init(g, m) {
  run = begin(g, m);
  selected = null;
  message = "";
  page = "";
  draw();
}
const lessons = [
  "Начни с самого дешёвого шва. Нажми на его цену, затем на «Сшить».",
  "Попробуй начать в любой части полотна. Чем меньше цена, тем больше нити останется.",
  "У двух швов одинаковая цена. Если оба минимальны, порядок между ними выбираешь ты.",
  "Иди от дешёвых швов к дорогим. Если лоскуты одного цвета, пропусти шов, чтобы избежать цикла.",
  "Собери две группы в разных частях полотна. Проверь, какие швы внутри них можно пропустить.",
  "Даже среди швов одной цены бывают циклы. Сравни цвета лоскутов перед каждым ходом.",
  "Иди по возрастанию цены. Сшивай разные группы, пропускай циклы.",
  "Начни от A. Среди швов от золотых лоскутов к тёмным выбирай самый дешёвый.",
  "Дешёвый шов в темноте подождёт. Найди самый выгодный выход из освещённой области.",
  "Свет начинается с C. Проверь все выходы из золотой области, даже от старых лоскутов.",
  "Свет начинается с E. При равной цене выбирай любой шов на границе света.",
];
function label(k) {
  const e = run.g.e[k];
  return abc[e.a] + abc[e.b] + " (" + e.w + ")";
}
function pick(k) {
  if (!state(run).available.includes(k)) return;
  selected = k;
  message =
    "Выбран шов " +
    label(k) +
    ". " +
    (run.mode === "K" ? "Сшить или пропустить?" : "Расширить область света?");
  draw();
  document.querySelector("#sew")?.focus({ preventScroll: true });
}
function play(take) {
  if (selected === null || !act(run, selected, take)) return;
  const last = run.log.at(-1);
  message = label(selected) + ". " + last.reason;
  selected = null;
  if (state(run).win) save();
  draw();
}
function back() {
  if (undo(run)) {
    selected = null;
    message = "Ход отменён. Можно выбрать другой шов.";
    draw();
  }
}
function hint() {
  const { available, d, win, fail } = state(run);
  if (run.hints >= 2 || run.g.i < 0 || run.g.i >= 11 || win || fail) return;
  selected = available[0];
  run.hints++;
  const { a, b } = run.g.e[selected];
  message =
    "Игла выбрала " +
    label(selected) +
    ". " +
    (d.find(a) === d.find(b)
      ? "Уже есть путь. Пропусти шов."
      : "Это минимальная цена. Сшей лоскуты.");
  draw();
}
function field(v, board = run) {
  const { g, mode } = board,
    { chosen, skipped, d, available, win, fail } = v;
  const points = Array.from({ length: g.n }, (_, i) => {
    const a = (i * 2 * Math.PI) / g.n;
    return [250 + 183 * Math.sin(a), 250 - 183 * Math.cos(a)];
  });
  let lines = "",
    buttons = "";
  g.e.forEach(({ a, b, w }, k) => {
    const [x, y] = points[a],
      [X, Y] = points[b];
    const status = chosen.includes(k)
      ? "sewn"
      : skipped.includes(k)
        ? "skipped"
        : (v.g ? v.pick : selected) === k
          ? "selected"
          : available.includes(k)
            ? "ready"
            : "dim";
    const active = available.includes(k) && !win && !fail;
    // Уводим середину короткой диагонали от лоскута на внешней дуге.
    const span = Math.min(b - a, g.n - b + a);
    const f = span === 1 ? 1.04 : span === 2 && g.n >= 6 ? 0.86 : 1;
    const mx = 250 + f * ((x + X) / 2 - 250),
      my = 250 + f * ((y + Y) / 2 - 250);
    lines += `<path class="thread ${status}" d="M${x} ${y} Q${2 * mx - (x + X) / 2} ${2 * my - (y + Y) / 2} ${X} ${Y}" fill="none"/>`;
    buttons += `<g transform="translate(${mx} ${my})" class="edge ${status}" ${active ? `data-id="${k}" role="button" tabindex="0" aria-label="Шов ${abc[a]} ${abc[b]}, цена ${w}" aria-pressed="${status === "selected"}" onclick="${v.g ? "chooseRepair" : "pick"}(${k})"` : ""}>
   <circle r="27" fill="transparent"/><circle class="price" r="21"/><text y="8">${status === "skipped" ? "×" : w}</text></g>`;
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
  ];
  const nodes = points
    .map(([x, y], j) => {
      const lit = d.find(j) === d.find(g.root);
      const color =
        mode === "K" ? colors[d.find(j)] : lit ? "#ffda86" : "#213758";
      return `<g transform="translate(${x} ${y})" class="node"><circle r="32" fill="${color}" stroke="#ffe4a8" stroke-width="2"/><circle r="26" fill="none" stroke="${mode === "P" && !lit ? "#b2bfd7" : "#4d493d"}" stroke-width="1.6" stroke-dasharray="4 3"/><text y="9" fill="${mode === "P" && !lit ? "white" : "#0b1c32"}">${abc[j]}</text></g>`;
    })
    .join("");
  return `<div class="hoop"><svg viewBox="0 0 500 500" role="group" aria-label="Полотно. Выбери цену шва"><circle cx="250" cy="250" r="237" stroke="#cea876" stroke-width="2" stroke-dasharray="3 7" fill="none"/>${lines + buttons + nodes}</svg></div>`;
}
view.addEventListener("keydown", (e) => {
  if (e.target.matches("[data-id]") && ["Enter", " "].includes(e.key)) {
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  }
});
function draw() {
  const v = state(run),
    { g, mode, budget, log, best, hints, undos } = run;
  const { win, stars, spent, fail, d } = v,
    K = mode === "K";
  const title = g.i < 0 ? "Мастерская" : "Полотно " + num(g.i + 1) + " / 14";
  const tip =
    lessons[g.i] ||
    (K
      ? "Рассматривай швы по возрастанию цены. Пропускай циклы."
      : "Расширяй свет от " +
        abc[g.root] +
        " по самому дешёвому шву на границе.");
  const muted = selected === null || fail ? "disabled" : "";
  const light = Array.from({ length: g.n }, (_, j) => d.find(j)).filter(
    (x) => x === d.find(g.root),
  ).length;
  const headingText = win
    ? g.i === 13
      ? "Затмение позади!"
      : "Полотно готово!"
    : g.name;
  const story = [
    "На краю неба вспыхнула первая звезда.",
    "В темноте распустился лунный цветок.",
    "Дорожка из серебра привела тебя к мотыльку. Помоги ему расправить крылья.",
    "Крылья свободны. Мотылёк указывает путь к запутанным нитям.",
    "На месте узла появились два созвездия.",
    "Две звезды-сестры снова видят друг друга.",
    "Сад расцвёл. Теперь тебе предстоит провести свет через лес.",
    "Первая искра зажгла фонарь у тропы.",
    "Свет добрался до старого дуба.",
    "Сова открыла глаза и показала дорогу к реке.",
    "В реке отразились два пути к луне. Выбери, какой нитью идти дальше.",
    "Нити сошлись у воды. Впереди последнее отражение луны.",
    "Зеркало прояснилось. Остался последний разрыв на небе.",
  ];
  const success = !win
    ? ""
    : `<div class="reward">${ornament(Math.max(g.i, 0))}<div>${award(stars)}<p>Расход ${spent} · Минимум ${best}</p></div></div>
 ${story[g.i] ? `<p class="story">${story[g.i]}</p>` : ""}
 <p>${stars === 3 ? "Все ходы верны. Ни одного лишнего стежка." : stars === 1 ? "Можно сократить расход ещё на " + (spent - best) + "." : "Для трёх звёзд пройди без ошибок, отмен и подсказок."}</p>
 ${g.i === 13 ? "<p>Лунный мотылёк снова расправил крылья. Все 14 узоров в альбоме.</p>" : ""}
 <div class="actions">${g.i < 0 ? '<button class="primary" onclick="randomGame(run.mode,run.g.n)">Новое полотно</button>' : g.i === 13 ? '<button class="primary" onclick="album()">Открыть альбом</button>' : `<button class="primary" onclick="start(${g.i + 1})">Дальше →</button>`}<button onclick="review()">Разбор</button></div>
 ${g.mode === "B" ? '<button class="compare" onclick="review(true)">Сравнить алгоритмы</button>' : ""}${warn()}`;
  const panel = `<div class="resources"><span>Осталось нити <b>${Math.max(0, budget - spent)} / ${budget}</b></span><span>${K ? "Групп <b>" + d.count : "Свет <b>" + light + " / " + g.n}</b></span></div>
 <div class="meter"><div style="width:${Math.max(0, 100 - (spent / budget) * 100)}%"></div></div>
 <p class="tip">${tip}</p><p class="msg ${fail ? "error" : ""}" role="status">${fail || message || "Выбери цену шва на полотне."}</p>
 <div class="actions">${fail ? '<button class="primary" onclick="back()">Отменить ход</button>' : `<button class="primary" id="sew" ${muted} onclick="play(true)">Сшить</button>${K ? `<button ${muted} id="skip" onclick="play(false)">Пропустить</button>` : ""}`}</div>`;
  show(
    "play",
    `<div class="game">${field(v)}
 <section class="controls"><small>${title} &nbsp; / &nbsp; ${algorithm(mode)}</small><h2>${headingText}</h2>${win ? success : panel}
 <div class="tools">${!win && !fail ? `<button onclick="back()" ${!log.length ? "disabled" : ""}>↶ Отмена</button>${g.i >= 0 && g.i < 11 ? `<button onclick="hint()" ${hints >= 2 ? "disabled" : ""}>✧ Игла (${2 - hints})</button>` : ""}` : ""}
 <button onclick="init(run.g,run.mode)">↻ Заново</button></div></section></div>`,
  );
  if (!win && !fail && selected === null && log.length)
    document.querySelector("[data-id]")?.focus({ preventScroll: true });
}
function review(compare = false) {
  const { g, mode, log, hints, undos } = run;
  function column(title, list, cost) {
    return `<section><h3>${title}</h3><ol>${list.map((x) => `<li>${label(x.k)} · ${x.take ? "сшить" : "пропустить"}${x.correct === false ? '<br><span class="error">' + x.reason + "</span>" : ""}</li>`).join("")}</ol><b>Расход ${cost}</b></section>`;
  }
  function example(m) {
    const result = solve(g, m);
    return column(algorithm(m), result.steps, result.cost);
  }
  show(
    "review",
    heading(
      compare ? "Два пути к одному минимуму" : "Разбор решения",
      compare
        ? "Краскал объединяет группы по всему полю. Прим растёт от " +
            abc[g.root] +
            "."
        : "Подсказки: " +
            hints +
            ". Отмены: " +
            undos +
            ". При равных ценах верных путей может быть несколько.",
    ) +
      `
 <div class="columns">${compare ? example("K") + example("P") : column("Твои ходы", log, state(run).spent) + example(mode)}</div>
 <div class="actions"><button onclick="draw()">Назад</button>${compare ? `<button class="primary" onclick="init(run.g,'${mode === "K" ? "P" : "K"}')">Сменить способ</button>` : ""}</div>`,
  );
}
home();
