/* The project pages. Each part only runs on a page that has it. */
const { $, $$, calm, load, near, soon, still, animate, stage, onScroll, toward } = await import("./app.js" + new URL(import.meta.url).search);

/* ---------- The picture that fills the first screen ----------
   The page slides over it while the camera goes forward. Without a graphics card the picture just grows a little. */
const part = n => Math.max(0, Math.min(1, n)), page = document.querySelector("main");
if ($("poster")) {
  const box = $("poster-box"), picture = box.querySelector("img"); let gone = 0, at = 0;
  onScroll(() => { gone = part(scrollY / box.offsetHeight); if (!still() && gone < 1) box.style.setProperty("--go", gone.toFixed(4)); });
  if (!calm.matches && !navigator.connection?.saveData) soon(async () => {
    const [{ createPoster }, { paths }] = await Promise.all([load("poster"), load("paths")]);
    stage("poster", canvas => createPoster(canvas, () => ({ image: picture, paths: paths[page.dataset.project] })), gap => ({ go: at = gone === 1 || Math.abs(gone - at) < 5e-4 ? gone : toward(at, gone, .16, gap) }), .30);
  });
}

/* ---------- The list of parts under the header ---------- */
const contents = document.querySelector(".contents");
if (contents) {
  const parts = $$("a", contents).map(a => [a, $(a.hash.slice(1))]), row = contents.firstElementChild;
  let now = null;
  onScroll(() => {
    let next = null;
    for (const [a, part] of parts) if (part.getBoundingClientRect().top < innerHeight * .4) next = a;
    if (next === now) return;
    now?.removeAttribute("aria-current"); now = next;
    now?.setAttribute("aria-current", "true");
    row.scrollTo({ left: now ? now.offsetLeft - (row.clientWidth - now.offsetWidth) / 2 : 0, behavior: still() ? "instant" : "smooth" });
  });
}

/* ---------- Details that open on request: on paper all of them are open ---------- */
const folds = $$(".more");
let shut = [];
addEventListener("beforeprint", () => { shut = folds.filter(d => !d.open); for (const d of shut) d.open = true; });
addEventListener("afterprint", () => { for (const d of shut) d.open = false; });

/* ---------- The related projects at the end play their scenes ---------- */
const related = $$(".related .card").map(card => ({ card, id: card.dataset.id }));
if (related.length && !calm.matches && !navigator.connection?.saveData) near(related[0].card, async () => (await load("scenes")).createScenes(related, { animate, still, near }), "900px");

/* ---------- The steps of a case and the picture next to them ---------- */
load("cases").then(m => {
  for (const box of $$(".tour")) m.walk(box, onScroll, still);
  for (const box of $$(".duo")) m.steps(box);
  if ($("seal")) m.fingerprint($("seal"));
});
if ($("risks")) load("governance").then(m => m.ratings($("risks")));

/* ---------- The network map ---------- */
if ($("console")) near($("console"), async () => (await load("network")).createNetwork($("console"), { animate, still, near }), "900px");

/* ---------- Command Center screenshots ----------
   Each view is a part of a real screenshot: left, top and width in its own pixels.
   The second set is a closer crop for small screens. */
function explorer() {
  const screen = $("screen"), dash = $("view-dash"), report = $("view-report"), deck = $("deck");
  const views = [
    { img: dash, at: [0, 0, 1918] },
    { img: dash, at: [624, 36, 452], near: [640, 44, 330] },
    { img: dash, at: [467, 262, 941], near: [474, 270, 402] },
    { img: dash, at: [1024, 408, 894], near: [1358, 455, 560] },
    { img: report, at: [0, 0, 1917] },
    { img: report, at: [1181, 340, 736], near: [1184, 366, 600] }
  ];
  const tabs = [...$("views").children];
  let view = 0;
  function look(i) {
    view = i;
    const v = views[i], w = screen.clientWidth, full = v.img.getAttribute("width"), h = v.img.getAttribute("height");
    const [x, y, span] = w < 640 && v.near || v.at, zoom = full / span;
    for (const img of [dash, report]) img.hidden = img !== v.img;
    /* stop at the bottom edge, so no empty strip shows */
    const top = Math.min(y, h - span * screen.clientHeight / w);
    v.img.style.transform = `translate(${-x * w / span}px,${-Math.max(0, top) * w / span}px) scale(${zoom})`;
    tabs.forEach((t, n) => t.setAttribute("aria-pressed", n === i));
  }
  tabs.forEach((t, i) => t.onclick = () => {
    look(i);
    $("view-full").href = views[i].img.getAttribute("src");
  });
  new ResizeObserver(() => look(view)).observe(screen);
  /* Pieces of the same screenshot float above it in 3D and land as you scroll */
  const pieces = [[12, 43, 1897, 125, 150], [12, 173, 1897, 85, 90], [13, 266, 447, 624, 50], [468, 266, 940, 624, 210], [1416, 266, 494, 134, 260], [1416, 408, 494, 482, 120], [12, 897, 1897, 114, 40]].map(([x, y, w, h, lift]) => {
    const e = document.createElement("div");
    e.className = "piece";
    Object.assign(e.style, { left: x / 19.18 + "%", top: y / 10.3 + "%", width: w / 19.18 + "%", height: h / 10.3 + "%", backgroundImage: `url(${dash.src})`, backgroundSize: `${191800 / w}% ${103000 / h}%`, backgroundPosition: `${x / (1918 - w) * 100}% ${y / (1030 - h) * 100}%` });
    return { e, lift };
  });
  const land = () => {
    const { top, height } = deck.parentElement.getBoundingClientRect(), tall = innerHeight;
    /* It starts tilted where the page opens, and lies flat once most of it is in view */
    const first = top + scrollY, from = Math.min(tall * .92, first), to = Math.min(from - 120, Math.max(tall * .12, (tall - height) * .45));
    const p = calm.matches || deck.classList.contains("landed") ? 1 : Math.max(0, Math.min(1, (from - top) / (from - to)));
    const up = 1 - p, small = innerWidth < 760 ? .6 : 1;
    deck.classList.toggle("flat", up < .002);
    deck.style.transform = up < .002 ? "none" : `translateY(${up * 1.5}%) rotateX(${up * 40}deg) rotateZ(${up * -14 * small}deg) scale(${1 - up * .16})`;
    for (const { e, lift } of pieces) e.style.transform = `translateZ(${up * lift * small}px)`;
  };
  if (!calm.matches) deck.append(...pieces.map(p => p.e));
  onScroll(land);
  $("views").addEventListener("click", () => { deck.classList.add("landed"); land(); }); /* picking a view lands it straight away */
}
if ($("screen")) explorer();

/* ---------- One mark for each role, permission and protected route ---------- */
for (const li of $$(".access li")) { const e = document.createElement("div"); e.className = "dots"; e.setAttribute("aria-hidden", "true"); e.append(...Array.from({ length: +li.querySelector("b").textContent }, () => document.createElement("i"))); li.prepend(e); }

/* ---------- One square for each of the 183 tests ---------- */
function tests() {
  $("cells").append(...Array.from({ length: 183 }, (_, i) => { const e = document.createElement("i"); e.style.animationDelay = (i * 7 + i * 37 % 90) + "ms"; return e; }));
  const box = document.querySelector(".tests"), n = box.querySelector("[data-count]"), end = +n.textContent;
  if (calm.matches || box.getBoundingClientRect().top <= innerHeight) return;
  box.classList.add("wait");
  near(box, () => {
    box.classList.add("shown");
    const start = performance.now();
    const step = now => { const p = Math.max(0, Math.min(1, (now - start) / 1100)); n.textContent = Math.round(end * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(step); };
    step(start);
  }, "0px 0px -12% 0px");
}
if ($("cells")) tests();

/* ---------- The replays ----------
   One player for the three of them: CloudTrail, Wireshark and phishing. js/field.js, js/wire.js and js/mail.js draw the films.
   steps: one button for each stage. make: loads the film. tell(k): stage k begins, or -1 before the start. mine: the visitor has pressed something. */
function player({ steps, make, tell, mine = () => {}, alone = () => {} }) {
  const canvas = $("events"), figure = $("replay"), play = $("play"), call = play.textContent.trim(), end = steps.length - 1;
  let film = null, ease = null, redraw = () => {}, t = 0, playing = false, now = null, words = "", old = null, last = null, turn = 1, timer = 0, early = -1, fresh = true, inView = false, wait = 0;
  canvas.hidden = play.hidden = false;
  /* The film starts behind the title and is by itself one screen further down. part: how far the page is on the way there. go: the same, but softer.
     above and below: the header, and the stages in front of the film. rest: how much of the window the title still covers. */
  const title = document.querySelector(".cinema > .title"), foot = steps[0].closest("figcaption, ol"), set = canvas.parentNode, ready = () => still() ? Math.round(there) : there;
  let there = 0, go = 0, above = 0, below = -1, rest = 0, wide = -1;
  function measure() {
    const r = figure.getBoundingClientRect(), first = title.offsetHeight, was = inView, before = [Math.round(there), rest].join();
    if (first !== wide) figure.style.setProperty("--first", (wide = first) + "px");
    above = document.querySelector(".bar").offsetHeight; const low = Math.max(0, Math.round(r.top + first + set.offsetHeight - foot.getBoundingClientRect().top));
    if (low !== below) figure.style.setProperty("--low", (below = low) + "px");
    there = part(-r.top / first); rest = Math.max(0, r.top + first); inView = rest < innerHeight * .36 && r.bottom > innerHeight * .55;
    if (inView !== was) auto();
    if (still() && before !== [Math.round(there), rest].join()) redraw();
  }

  /* The stage, its text and the button follow the time of the film */
  function show() {
    const chapters = film?.chapters, k = !t || !chapters ? -1 : Math.min(end, chapters.findIndex((c, i) => t < chapters[i + 1] || i === end));
    if (chapters) steps.forEach((b, i) => b.style.setProperty("--done", t ? Math.max(0, Math.min(1, (t - chapters[i]) / (chapters[i + 1] - chapters[i]))) : 0));
    if (k !== now) { now = k; steps.forEach((b, i) => b.setAttribute("aria-pressed", i === k)); tell(k); }
    const say = playing ? "Pause" : !t ? call : film && t >= film.length ? "Play Again" : "Play";
    if (say === words) return;
    words = say; play.lastElementChild.textContent = say;
    play.querySelector("use").setAttribute("href", playing ? "#i-pause" : "#i-play");
    figure.classList.toggle("run", !!t || playing);
  }
  const stop = () => { playing = false; clearTimeout(timer); show(); };
  /* From where the camera is now to another time, without racing through what is between */
  const jump = to => { old = last; turn = old && !still() ? 0 : 1; t = to; };
  /* With reduced motion, or while motion is paused, the replay is a row of still pictures */
  function next() {
    clearTimeout(timer);
    if (!playing || !film) return;
    if (still()) { t = film.stops.find(s => s > t + .01) ?? film.length; if (t >= film.length) playing = false; else timer = setTimeout(next, 3200); }
    redraw(); show();
  }
  /* It starts by itself the first time most of it is in view, and plays once. As soon as the visitor presses something, it is theirs. */
  function auto() {
    clearTimeout(wait);
    if (fresh && inView && film && !still()) wait = setTimeout(() => { if (still()) return; fresh = false; alone(); playing = true; next(); }, 900);
  }
  const touched = () => { fresh = false; clearTimeout(wait); mine(); };
  function toggle() {
    touched();
    if (playing) return stop();
    if (film && t >= film.length) jump(0);
    playing = true;
    const far = figure.getBoundingClientRect().top + title.offsetHeight;
    if (Math.abs(far) > innerHeight * .12) scrollBy({ top: far, behavior: still() ? "instant" : "smooth" });
    next(); show();
  }
  play.onclick = canvas.onclick = toggle;
  /* While it plays, a stage goes on from its start. Otherwise it shows the picture of that stage. */
  const pick = i => {
    touched();
    if (!film) { early = i; return; }
    const whole = film.stops[i] >= film.length;
    clearTimeout(timer); jump(playing && !still() && !whole ? film.chapters[i] + .01 : film.stops[i]);
    if (whole || still()) playing = false;
    redraw(); show();
  };
  steps.forEach((b, i) => b.onclick = () => pick(i));
  $("hold").addEventListener("click", () => { if (still() && playing) stop(); auto(); });
  show(); onScroll(measure);

  near(canvas, async () => {
    ({ film, ease } = await make(canvas));
    redraw = animate(canvas, (time, gap) => {
      if (still()) turn = 1;
      if (turn < 1) turn = Math.min(1, turn + gap / 1200);
      else if (playing && !still()) { t = Math.min(film.length, t + gap / 1000); if (t >= film.length) playing = false; }
      const s = film.state(t);
      if (turn < 1) { const q = ease(turn); s.forEach((v, i) => s[i] = old[i] + (v - old[i]) * q); }
      last = s;
      /* Behind the title, the scene stands to the side of it, or above it on a phone */
      const goal = ready(), lens = film.film; go = still() || Math.abs(goal - go) < 5e-4 ? goal : toward(go, goal, .16, gap);
      const k = ease(go), tall = innerWidth / innerHeight < .8, shot = k < 1 ? s.map((v, i) => i < 6 ? film.first[i] + (v - film.first[i]) * k : v) : s;
      /* As long as the title covers a part of the window, the scene stands below it and moves up with the page */
      const down = k * (rest + Math.min(44, rest * .5)); lens.above = above + down; lens.below = below - down; lens.named = part((k - .55) / .35);
      lens.side = tall ? 0 : .15 * (1 - k); lens.drop = (tall ? -.12 : .04) * (1 - k);
      figure.style.setProperty("--go", k.toFixed(3));
      film.draw(time, shot); figure.classList.add("drawn"); show();
    });
    new ResizeObserver(() => { measure(); redraw(); }).observe(foot); new ResizeObserver(redraw).observe(canvas);
    if (early >= 0) pick(early);
    if (playing) next();
    auto();
  });
}

/* CloudTrail. The names, findings, techniques and mitigations come from the text further down the page.
   A screen reader reads the stages aloud only when the visitor asked for them. */
function trail() {
  const row = $("steps"), steps = [...row.children], read = $("read"), first = [...read.children];
  const rows = $$("#findings tbody tr").map(tr => [...tr.cells].map(c => c.textContent.trim())), fixes = $$("#prevention dt").map(e => e.textContent);
  const answers = rows.map(([, finding, technique], i) => [["Finding", finding], ["MITRE ATT&CK", technique], ["Mitigation", [[0], [1, 3], [2], [2]][i].map(n => fixes[n]).join(", ")]]);
  answers.push([["Result", "Illustrated attack sequence across the full dataset, reconstructed from account compromise to persistent access."]]);
  player({
    steps,
    make: async canvas => { const [{ createField }, { ease }] = await Promise.all([load("field"), load("film")]); return { film: createField(canvas, rows.map(([name, , technique]) => [name, technique.split(" ")[0]])), ease }; },
    tell: k => {
      read.replaceChildren(...k < 0 ? first : answers[k].map(([name, text]) => { const p = document.createElement("p"), b = document.createElement("b"); b.textContent = name; p.append(b, " ", text); return p; }));
      const b = steps[Math.max(0, k)]; row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: still() ? "instant" : "smooth" });
    },
    mine: () => read.removeAttribute("aria-live"),
    alone: () => read.setAttribute("aria-live", "off")
  });
}

/* Wireshark and phishing. The stages are the steps written under the film: their headings become the buttons, and their text always stays in view.
   The second line of each name in the film. The phishing case ends with two reports. */
const notes = {
  wire: ["LLMNR, UDP 5355", "Rogue host", "SMB, TCP 445", "NTLM response captured"],
  mail: [["Security alerts", "Elastic SIEM"], ["Root cause and scope", "Correlated alerts"], ["Containment", "Threat contained"], ["Verification", "Remediation verified"], ["Technical report", "Findings and residual risk"], ["Executive summary", "Incident and response"]]
};
function reel(box) {
  const items = $$(".beats li", box), kind = box.dataset.film;
  const steps = items.map(li => { const h = li.querySelector("h3"), b = document.createElement("button"); b.type = "button"; b.textContent = h.textContent; h.replaceChildren(b); return b; });
  const names = notes[kind].map((note, i) => typeof note === "string" ? [steps[i].textContent, note] : note);
  player({
    steps,
    make: async canvas => { const [m, { ease }] = await Promise.all([load(kind), load("film")]); return { film: (m.createWire ?? m.createMail)(canvas, names), ease }; },
    tell: k => items.forEach((li, i) => li.classList.toggle("on", i === k))
  });
}
if ($("findings") && $("events")) trail(); else if ($("events")) reel($("steps"));
