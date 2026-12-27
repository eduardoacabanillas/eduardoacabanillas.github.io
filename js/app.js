/* Runs the page. The heavier parts (globe, terminal, skills map and so on) are separate files that load when needed.
   The page is complete without any of this: every fact is in index.html. */
const version = new URL(import.meta.url).search;
const load = name => import(`./${name}.js${version}`);
const $ = id => document.getElementById(id), $$ = (s, from = document) => [...from.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)"), mouse = matchMedia("(hover:hover) and (pointer:fine)");
root.classList.add("js");

/* ---------- Things that draw themselves ----------
   One loop for the whole page. It only draws what is on the screen,
   and it stops completely when there is nothing to draw, the tab is hidden or motion is paused. */
let clock = 6, held = false, frame = 0, before = 0;
const acts = new Map();
const still = () => held || calm.matches;
function tick(now) {
  frame = 0;
  const gap = Math.min(100, now - before); before = now;
  if (!still()) clock += gap / 1000;
  let busy = false;
  for (const act of acts.values()) if (act.seen && (act.stale || !still())) { act.stale = false; act.draw(clock, gap); busy = true; }
  if (busy && !still()) wake();
}
function wake() { if (!frame && !document.hidden) { frame = requestAnimationFrame(tick); } }
const watch = new IntersectionObserver(all => {
  for (const e of all) { const act = acts.get(e.target); if (act) { act.seen = e.isIntersecting; act.stale = true; } }
  before = performance.now(); wake();
}, { rootMargin: "60px" });
function animate(el, draw) { const act = { draw, seen: false, stale: true }; acts.set(el, act); watch.observe(el); return () => { act.stale = true; wake(); }; }
document.addEventListener("visibilitychange", () => { before = performance.now(); wake(); });

/* Runs when the page has loaded and the browser has a free moment */
const soon = run => { const go = () => window.requestIdleCallback ? requestIdleCallback(run, { timeout: 1200 }) : setTimeout(run); document.readyState === "complete" ? go() : addEventListener("load", go); };
/* Runs once, when the element is about to be seen */
function near(el, run, margin = "500px") {
  const o = new IntersectionObserver(all => { if (all.some(e => e.isIntersecting)) { o.disconnect(); run(); } }, { rootMargin: margin });
  o.observe(el);
}

/* ---------- Menu ---------- */
const nav = $("nav"), menu = $("menu");
const unfold = yes => { nav.classList.toggle("open", yes); menu.setAttribute("aria-expanded", yes); };
menu.onclick = () => unfold(!nav.classList.contains("open"));
nav.onclick = e => { if (e.target.closest("a")) unfold(false); };
document.addEventListener("click", e => { if (!e.target.closest(".bar")) unfold(false); });
/* Mark the section in view */
const links = [...nav.children].map(a => [a, $(a.hash.slice(1))]);
function mark() {
  let now = links[0][0];
  for (const [a, part] of links) if (part.getBoundingClientRect().top < innerHeight * .35) now = a;
  /* Contact is last, so on tall screens the page ends before it reaches the top */
  if (scrollY && innerHeight + scrollY >= root.scrollHeight - 4) now = links.at(-1)[0];
  for (const [a] of links) a === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
}

/* ---------- Sounds: off until the visitor turns them on ---------- */
let sound = null, loud = false;
const play = name => { if (loud) sound?.play(name); };
async function hear(yes) {
  loud = yes;
  $("sound").setAttribute("aria-pressed", yes);
  $("sound").dataset.tip = `Turn sound ${yes ? "off" : "on"}`;
  if (yes) sound ??= (await load("sound")).createSound();
  await sound?.on(loud);
  play("open");
}
if ("AudioContext" in window) $("sound").onclick = () => hear(!loud); else $("sound").hidden = true;
let over = null;
document.addEventListener("pointerover", e => { const on = e.target.closest?.("a, button, summary"); if (on && on !== over && e.pointerType === "mouse") play("hover"); over = on; });
document.addEventListener("click", e => { if (e.target.closest("a, button, summary") && !e.target.closest("#sound")) play("press"); });

/* ---------- The live scenes: the operations center, the airfield behind Experience, and the sunrise at the end ---------- */
const pointer = [0, 0], lean = [0, 0];
addEventListener("pointermove", e => { if (e.pointerType === "mouse") { pointer[0] = e.clientX / innerWidth * 2 - 1; pointer[1] = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
let sharp = Math.min(devicePixelRatio, 1.75);
/* limit: how far dragging can turn the view before it drifts back. Without one it turns all the way around. */
async function stage(id, make, scene, limit) {
  const canvas = $(id), g = await make(canvas, $(id + "-box"));
  if (!g) return;
  let slow = 0, fast = 0, odd = false, spin = 0, push = 0, held2 = null, begin = null;
  const stop = () => { g.dispose(); acts.delete(canvas); watch.unobserve(canvas); canvas.classList.remove("on"); };
  animate(canvas, (time, gap) => {
    /* Half the frames on phones, to save battery */
    if (innerWidth < 760 && !still() && (odd = !odd)) return;
    begin ??= time;
    lean[0] += (pointer[0] - lean[0]) * .045; lean[1] += (pointer[1] - lean[1]) * .045;
    if (held2 === null) { spin += push; push *= .95; if (limit) spin *= .985; }
    if (limit) spin = Math.max(-limit, Math.min(limit, spin));
    const { width: w, height: h } = canvas.getBoundingClientRect();
    const done = g.draw({ time: time - begin, sharp: Math.min(sharp, Math.sqrt(2.4e6 / (w * h || 1))), lean, spin, ...scene() });
    if (done === null) return stop();
    if (!done) { begin = time; return; }
    if (!canvas.classList.contains("on")) canvas.classList.add("on");
    /* Slower computers get fewer pixels first, then the still picture */
    if (gap > 30) { fast = 0; if (++slow > 14) { slow = 0; sharp *= .78; if (sharp < .45) stop(); } } else if (++fast > 60) slow = fast = 0;
  });
  /* Drag to look around. Up and down still scrolls the page on phones. */
  canvas.addEventListener("pointerdown", e => { if (still()) return; held2 = e.clientX; push = 0; canvas.setPointerCapture(e.pointerId); canvas.classList.add("drag"); });
  canvas.addEventListener("pointermove", e => { if (held2 === null) return; push = (e.clientX - held2) * (limit ? .0012 : .0055); spin += push; held2 = e.clientX; });
  for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, () => { held2 = null; canvas.classList.remove("drag"); });
  addEventListener("pagehide", e => { if (!e.persisted) g.dispose(); });
}
function scenes() {
  if (calm.matches || navigator.connection?.saveData) return;
  /* The camera moves into the room as the first screen scrolls away */
  stage("opscenter", async (canvas, box) => (await load("opscenter")).createRoom(canvas, box), () => ({ rise: Math.min(1, scrollY / innerHeight) }), .30);
  /* The camera starts low over the runway and climbs as the section moves up */
  const work = $("experience");
  near(work, () => stage("airfield", async (canvas, box) => (await load("airfield")).createAirfield(canvas, box), () => ({ rise: Math.max(0, Math.min(1, .35 - work.getBoundingClientRect().top / innerHeight)) }), .30), "300px");
  /* The sun rises behind the planet */
  near($("contact"), () => stage("horizon", async (canvas, box) => (await load("globe")).createGlobe(canvas, box, { map: innerWidth < 760 ? "earth-small.webp" : "earth.webp", dawn: 1, sun: [-.20, .42, -.90], pitch: .75, yaw: 1.5 }), () => ({})));
}

/* ---------- Command Center screenshots ----------
   Each view is a part of a real screenshot: left, top and width in its own pixels.
   The second set is a closer crop for small screens. */
const screen = $("screen"), dash = $("view-dash"), report = $("view-report"), deck = $("deck");
const views = [
  { img: dash, at: [0, 0, 1918], note: "Floor health, problem chutes and the forecast on one screen." },
  { img: dash, at: [624, 36, 452], near: [640, 44, 330], note: "Ranked worst first." },
  { img: dash, at: [467, 262, 941], near: [474, 270, 402], note: "Age, priority and packages waiting to drop." },
  { img: dash, at: [1024, 408, 894], near: [1358, 455, 560], note: "Warns which chute is likely to back up next." },
  { img: report, at: [0, 0, 1917], note: "Trends, clear times and problems by hour." },
  { img: report, at: [1181, 340, 736], near: [1184, 366, 600], note: "Sample shift: 22 of 42 chutes cleared within 5 minutes." }
];
const viewTabs = [...$("views").children];
let view = 0;
function look(i) {
  view = i;
  const v = views[i], w = screen.clientWidth, full = v.img.getAttribute("width"), h = v.img.getAttribute("height");
  const [x, y, span] = w < 640 && v.near || v.at, zoom = full / span;
  for (const img of [dash, report]) img.hidden = img !== v.img;
  /* stop at the bottom edge, so no empty strip shows */
  const top = Math.min(y, h - span * screen.clientHeight / w);
  v.img.style.transform = `translate(${-x * w / span}px,${-Math.max(0, top) * w / span}px) scale(${zoom})`;
  viewTabs.forEach((t, n) => t.setAttribute("aria-pressed", n === i));
}
viewTabs.forEach((t, i) => t.onclick = () => {
  look(i);
  $("view-note").textContent = views[i].note;
  $("view-full").href = views[i].img.getAttribute("src");
});
new ResizeObserver(() => look(view)).observe(screen);
/* Pieces of the same screenshot float above it in 3D and land as you scroll */
const pieces = [[12, 43, 1897, 125, 150], [12, 173, 1897, 85, 90], [13, 266, 447, 624, 50], [468, 266, 940, 624, 210], [1416, 266, 494, 134, 260], [1416, 408, 494, 482, 120], [12, 897, 1897, 114, 40]].map(([x, y, w, h, lift]) => {
  const e = document.createElement("div");
  e.className = "piece";
  Object.assign(e.style, { left: x / 19.18 + "%", top: y / 10.3 + "%", width: w / 19.18 + "%", height: h / 10.3 + "%", backgroundImage: `url(${dash.getAttribute("src")})`, backgroundSize: `${191800 / w}% ${103000 / h}%`, backgroundPosition: `${x / (1918 - w) * 100}% ${y / (1030 - h) * 100}%` });
  return { e, lift };
});
function land() {
  const { top, height } = deck.parentElement.getBoundingClientRect(), tall = innerHeight;
  const from = tall * .92, to = Math.max(tall * .12, (tall - height) * .45);
  const p = calm.matches || deck.classList.contains("landed") ? 1 : Math.max(0, Math.min(1, (from - top) / (from - to)));
  const up = 1 - p, small = innerWidth < 760 ? .6 : 1;
  deck.classList.toggle("flat", up < .002);
  deck.style.transform = up < .002 ? "none" : `translateY(${up * 9}%) rotateX(${up * 54}deg) rotateZ(${up * -26 * small}deg) scale(${1 - up * .22})`;
  for (const { e, lift } of pieces) e.style.transform = `translateZ(${up * lift * small}px)`;
}
if (!calm.matches) near(deck, () => { deck.append(...pieces.map(p => p.e)); land(); });
$("views").addEventListener("click", () => { deck.classList.add("landed"); land(); }); /* picking a view lands it straight away */

/* ---------- The timeline lights up as you read it ---------- */
const line = document.querySelector(".log"), stops = [...line.children];
function light() {
  const r = line.getBoundingClientRect(), at = calm.matches ? r.height : innerHeight * .62 - r.top;
  line.style.setProperty("--lit", Math.max(0, Math.min(1, at / r.height)));
  for (const li of stops) li.classList.toggle("past", li.offsetTop < at);
}
let moving = 0;
function scrolled() { moving = 0; mark(); land(); light(); root.classList.toggle("away", scrollY > 30); }
for (const type of ["scroll", "resize"]) addEventListener(type, () => { moving = moving || requestAnimationFrame(scrolled); }, { passive: true });
scrolled();

/* ---------- The counts in the overview ----------
   The picked line changes by itself until someone points at one */
const tally = $("tally"), lines = $$("li", tally);
near(tally, async () => {
  const marks = (await load("marks")).createMarks($("marks"));
  let on = 0, next = 0, mine = false;
  const again = animate($("marks"), time => { if (!next) next = time + 4.5; if (!mine && !still() && time > next) { next = time + 4.5; choose((on + 1) % lines.length); } marks.draw(time, still()); });
  const choose = i => { on = i; lines.forEach((li, n) => li.classList.toggle("on", n === i)); marks.show(+lines[i].firstElementChild.dataset.count); again(); };
  lines.forEach((li, i) => { for (const type of ["pointerenter", "focusin"]) li.addEventListener(type, e => { if (e.pointerType === "touch") return; mine = true; choose(i); }); });
  new ResizeObserver(again).observe($("marks"));
  choose(0);
}, "200px");

/* ---------- One mark for each role, permission and protected route ---------- */
for (const li of $$(".access li")) { const e = document.createElement("div"); e.className = "dots"; e.setAttribute("aria-hidden", "true"); e.append(...Array.from({ length: +li.querySelector("b").textContent }, () => document.createElement("i"))); li.prepend(e); }

/* ---------- Projects: the filter, the steps and the fingerprint ---------- */
const cases = load("cases").then(m => {
  const reveal = m.filterProjects($("kinds"), $("kinds-say"));
  for (const a of $$("#projects article:not(.plan), .duo")) m.steps(a);
  m.fingerprint($("seal"));
  return reveal;
});

/* ---------- The two case studies: one part at a time ---------- */
load("governance").then(m => { m.folder($("net-folder")); m.folder($("folder")); });

/* ---------- The network map ---------- */
near($("console"), async () => (await load("network")).createNetwork($("console"), { animate, still, near }), "900px");

/* ---------- One square for each of the 183 tests ---------- */
$("cells").append(...Array.from({ length: 183 }, (_, i) => { const e = document.createElement("i"); e.style.animationDelay = (i * 7 + i * 37 % 90) + "ms"; return e; }));
if (!calm.matches) {
  const box = document.querySelector(".tests"), n = box.querySelector("[data-count]"), end = +n.textContent;
  if (box.getBoundingClientRect().top > innerHeight) {
    box.classList.add("wait");
    near(box, () => {
      box.classList.add("shown");
      const start = performance.now();
      const step = now => { const p = Math.max(0, Math.min(1, (now - start) / 1100)); n.textContent = Math.round(end * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(step); };
      step(start);
    }, "0px 0px -12% 0px");
  }
}

/* ---------- CloudTrail events ---------- */
const asks = [
  "I searched the full dataset in Splunk Enterprise with SPL.",
  "I followed the activity of the IAM account the attacker was using.",
  "The account opened S3 objects it was not authorized to access.",
  "A new IAM account and group changes let the attacker get back in."
];
const steps = [...$("steps").children];
let field = null, step = 0, redraw = () => {};
function ask(i) {
  step = i;
  steps.forEach((t, n) => t.setAttribute("aria-pressed", n === i));
  $("answer").textContent = asks[i];
  field?.pick(i); redraw();
}
steps.forEach((t, i) => t.onclick = () => ask(i));
near($("events"), async () => {
  field = (await load("field")).createField($("events"));
  field.pick(step);
  redraw = animate($("events"), time => field.draw(time, still() ? 1 : .07));
  new ResizeObserver(redraw).observe($("events"));
});

/* ---------- Skills map ----------
   Loaded early, because it changes the height of the page and that would throw off a jump to a section further down */
$("skill-view").hidden = false;
let moved = false;
for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(type, () => moved = true, { once: true, passive: true });
soon(async () => {
  const [{ createMap }, { icon }] = await Promise.all([load("topology"), load("icons")]);
  const titles = { experience: "Amazon Air", certifications: "Certifications" };
  for (const a of $$("#skill-list p a")) titles[a.hash.slice(1)] = a.textContent;
  const map = createMap($("skill-list"), titles, still, icon), box = $("skillbox"), [asMap, asList] = $("skill-view").children;
  $("map-here").append(map.el);
  const turn = list => { box.classList.toggle("as-list", list); asMap.setAttribute("aria-pressed", !list); asList.setAttribute("aria-pressed", list); };
  asMap.onclick = () => turn(false); asList.onclick = () => turn(true);
  box.classList.add("ready");
  map.start();
  map.el.addEventListener("change", animate(map.el.querySelector("canvas"), map.draw));
  near(map.el, () => map.arrive(), "0px 0px -20% 0px");
  /* A link straight to a section should still end up there */
  if (location.hash && !moved) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
});

/* ---------- Terminal: one in the overview, one that opens from anywhere ---------- */
let drawer = null, opener = null;
$("term-here").hidden = false;
soon(async () => $("term-here").append((await load("terminal")).createTerminal({ play, first: "help" }).el));
async function talk() {
  if (!drawer) {
    const { createTerminal } = await load("terminal");
    drawer = document.createElement("section");
    drawer.className = "drawer"; drawer.id = "drawer"; drawer.hidden = true;
    drawer.setAttribute("role", "dialog"); drawer.setAttribute("aria-label", "Terminal");
    const top = document.createElement("div"), x = document.createElement("button");
    top.className = "drawer-top"; top.textContent = "Terminal";
    x.type = "button"; x.className = "round"; x.setAttribute("aria-label", "Close terminal"); x.innerHTML = '<svg class="i" aria-hidden="true"><use href="#i-close"/></svg>'; x.onclick = hush;
    top.append(x);
    drawer.term = createTerminal({ play, first: "whoami", close: hush, move: async hash => { (await cases)(hash); (hash === "#home" ? root : document.querySelector(hash)).scrollIntoView(); } });
    drawer.append(top, drawer.term.el);
    drawer.addEventListener("keydown", e => { if (e.key === "Escape") { e.stopPropagation(); hush(); } });
    document.body.append(drawer);
  }
  if (drawer.hidden) { opener = document.activeElement; drawer.hidden = false; root.classList.add("termed"); play("open"); unfold(false); }
  /* On touch screens the keyboard would cover the page, so wait for a tap */
  (mouse.matches ? drawer.term.input : drawer.querySelector("button")).focus({ preventScroll: true });
}
function hush() { drawer.hidden = true; root.classList.remove("termed"); play("close"); (opener?.isConnected && opener !== document.body ? opener : $("open-term")).focus({ preventScroll: true }); }
$("open-term").setAttribute("aria-keyshortcuts", "Control+`");
$("open-term").onclick = () => drawer && !drawer.hidden ? hush() : talk();
addEventListener("keydown", e => {
  if (e.ctrlKey && (e.key === "`" || e.code === "Backquote") && !document.querySelector("dialog[open]")) { e.preventDefault(); drawer && !drawer.hidden ? hush() : talk(); }
  else if (e.key === "Escape" && nav.classList.contains("open")) { unfold(false); menu.focus(); }
});

/* ---------- Pause button ---------- */
$("hold").onclick = () => {
  held = !held;
  root.classList.toggle("held", held);
  $("hold").setAttribute("aria-pressed", held);
  $("hold").dataset.tip = held ? "Play motion" : "Pause motion";
  before = performance.now(); wake();
};
if (calm.matches) $("hold").hidden = true;

/* The names of the icons in the header: Escape hides them, moving on brings them back */
addEventListener("keydown", e => { if (e.key === "Escape") root.classList.add("hush"); });
document.addEventListener("focusin", () => root.classList.remove("hush"));
for (const b of $$("[data-tip]")) b.addEventListener("pointerenter", () => root.classList.remove("hush"));

/* The opening animation never blocks anything, and any input finishes it */
const skip = () => { for (const a of document.getAnimations()) if (/^intro/.test(a.animationName)) a.finish(); };
for (const type of ["pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(type, skip, { once: true, passive: true });

if (mouse.matches && !calm.matches) load("reticle").then(m => m.createReticle());
if (document.readyState === "complete") setTimeout(scenes, 60); else addEventListener("load", () => setTimeout(scenes, 60));
