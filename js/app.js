/* What every page needs: the loop that draws moving things, the menu, the terminal and the pause button.
   js/home.js runs the homepage and js/project.js runs the project pages. Both start by loading this file.
   The heavier parts (globe, terminal, skills map and so on) are separate files that load when needed.
   Every page is complete without any of this: the text is all in the HTML. */
const version = new URL(import.meta.url).search;
export const load = name => import(`./${name}.js${version}`);
export const $ = id => document.getElementById(id), $$ = (s, from = document) => [...from.querySelectorAll(s)];
export const root = document.documentElement;
export const calm = matchMedia("(prefers-reduced-motion: reduce)");
const mouse = matchMedia("(hover:hover) and (pointer:fine)");
root.classList.add("js");
/* See "glides" in style.css */
for (const type of ["pointerdown", "keydown"]) addEventListener(type, () => root.classList.add("glides"), { once: true, capture: true, passive: true });

/* ---------- Things that draw themselves ----------
   One loop for the whole page. It only draws what is on the screen,
   and it stops completely when there is nothing to draw, the tab is hidden or motion is paused. */
let clock = 6, held = false, frame = 0, before = 0; /* before: when the last picture was drawn, or 0 after a break */
const acts = new Map();
export const still = () => held || calm.matches;
function tick(now) {
  frame = 0;
  const gap = before && Math.max(0, Math.min(100, now - before)); before = now;
  if (!still()) clock += gap / 1000;
  let busy = false;
  for (const act of acts.values()) if (act.seen && (act.stale || !still())) { act.stale = false; act.draw(clock, gap); busy = true; }
  if (busy && !still()) wake(); else before = 0;
}
function wake() { if (!frame && !document.hidden) { frame = requestAnimationFrame(tick); } }
const watch = new IntersectionObserver(all => {
  for (const e of all) { const act = acts.get(e.target); if (act) { act.seen = e.isIntersecting; act.stale = true; } }
  wake();
}, { rootMargin: "60px" });
export function animate(el, draw) { const act = { draw, seen: false, stale: true }; acts.set(el, act); watch.observe(el); return () => { act.stale = true; wake(); }; }
document.addEventListener("visibilitychange", () => { before = 0; wake(); });

/* A soft way to a goal. share: how much of the way is done in a sixtieth of a second. gap: the time since the last picture.
   Because it counts time and not pictures, it takes equally long on every screen. */
const part = (share, gap) => 1 - (1 - share) ** (gap * .06);
export const toward = (at, goal, share, gap) => at + (goal - at) * part(share, gap);

/* A picture for the graphics card. It is unpacked in the background, so the page does not stop for it. */
export async function bitmap(src) {
  try { return await createImageBitmap(await (await fetch(src)).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }); }
  catch { const image = new Image(); image.src = src; await image.decode(); return image; }
}

/* Runs when the page has loaded and the browser has a free moment */
export const soon = run => { const go = () => window.requestIdleCallback ? requestIdleCallback(run, { timeout: 1200 }) : setTimeout(run); document.readyState === "complete" ? go() : addEventListener("load", go); };
/* Runs once, when the element is about to be seen */
export function near(el, run, margin = "500px") {
  const o = new IntersectionObserver(all => { if (all.some(e => e.isIntersecting)) { o.disconnect(); run(); } }, { rootMargin: margin });
  o.observe(el);
}

/* ---------- Scrolling ----------
   run is called once right away, and then at most once per frame while the page moves */
const movers = [];
let moving = 0;
function scrolled() { moving = 0; for (const run of movers) run(); root.classList.toggle("away", scrollY > 30); }
export function onScroll(run) { movers.push(run); run(); }
for (const type of ["scroll", "resize"]) addEventListener(type, () => { moving = moving || requestAnimationFrame(scrolled); }, { passive: true });
scrolled();

/* ---------- Menu ---------- */
export const nav = $("nav");
const menu = $("menu");
const unfold = yes => { nav.classList.toggle("open", yes); menu.setAttribute("aria-expanded", yes); };
menu.onclick = () => unfold(!nav.classList.contains("open"));
nav.onclick = e => { if (e.target.closest("a")) unfold(false); };
document.addEventListener("click", e => { if (!e.target.closest(".bar")) unfold(false); });

/* ---------- The live scenes ---------- */
const pointer = [0, 0], lean = [0, 0];
addEventListener("pointermove", e => { if (e.pointerType === "mouse") { pointer[0] = e.clientX / innerWidth * 2 - 1; pointer[1] = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
/* How sharp the scenes are. When a device can't keep up they get fewer pixels, so the movement stays smooth, and with too few the still picture comes back.
   To save power, some browsers show only 30 pictures a second. Fewer pixels change nothing about that, so then the scenes stay sharp.
   quickest: the shortest time between two pictures so far, also while nothing is drawn yet. */
const least = .45;
let sharp = Math.min(devicePixelRatio, 1.75), quickest = 40, gaps = [], was = null, enough = false;
function pace(gap, waiting) {
  quickest = Math.min(quickest, gap);
  if (waiting || gaps.push(gap) < 24) return;
  /* The slowest four don't count, because the page may just have been busy */
  const each = gaps.sort((a, b) => a - b).slice(0, 20).reduce((a, b) => a + b) / 20; gaps = [];
  if (each <= Math.max(20.5, Math.min(40, quickest * 1.2))) { was = null; enough = false; }
  else if (each < 40 && was && sharp < was.sharp * .55 && each > was.each * .9) { sharp = was.sharp; was = null; enough = true; }
  else if (each < 40 && (enough || sharp * .8 < least)) enough = true;
  else { was ??= { each, sharp }; sharp *= .8; enough = false; }
}
/* scene: where the camera is now. With rest: true nothing is drawn, for a scene that can't be seen.
   limit: how far dragging can turn the view before it drifts back. Without one it turns all the way around. */
export async function stage(id, make, scene, limit) {
  /* A poster does not move with the page, so its box says whether it is in view */
  const canvas = $(id), seen = canvas.closest(".poster") ?? canvas, g = sharp < least ? null : await make(canvas, $(id + "-box"));
  if (!g) return;
  /* A scene further down is built before it is in view, in small steps, one for each picture on the screen */
  while (g.prepare) {
    const done = g.prepare();
    if (done === null) return g.dispose();
    if (done) break;
    await new Promise(requestAnimationFrame);
  }
  let spin = 0, push = 0, held2 = null, begin = null, resting = false;
  /* Back to the still picture. A canvas that is switched off turns white, so it fades out first. */
  const stop = lost => {
    acts.delete(seen); watch.unobserve(seen); canvas.classList.remove("on");
    const off = () => { canvas.style.visibility = "hidden"; g.dispose(); };
    lost ? off() : setTimeout(off, 1100);
  };
  const draw = (time, gap) => {
    begin ??= time;
    for (const i of [0, 1]) lean[i] = toward(lean[i], pointer[i], .045, gap);
    if (held2 === null) { spin += push * gap * .06; push = toward(push, 0, .05, gap); if (limit) spin = toward(spin, 0, .015, gap); }
    if (limit) spin = Math.max(-limit, Math.min(limit, spin));
    const { width: w, height: h } = canvas.getBoundingClientRect(), now = scene(gap);
    /* A scene that rests is not on the screen at all, so nothing has to be put together from it */
    if (resting !== !!now.rest) canvas.style.visibility = (resting = !!now.rest) ? "hidden" : "";
    if (resting) return;
    const done = g.draw({ time: time - begin, sharp: Math.min(sharp, Math.sqrt(2.4e6 / (w * h || 1))), lean, spin, gap, ...now });
    if (done === null) return stop(true);
    if (gap && !still()) pace(gap, !done);
    if (!done) { begin = time; return; }
    if (!canvas.classList.contains("on")) canvas.classList.add("on");
    if (sharp < least) stop();
  };
  /* The first picture takes the longest, so it is drawn before anyone sees it */
  if (g.prepare) draw(clock, 0);
  const again = animate(seen, draw);
  /* Drag to look around. Up and down still scrolls the page on phones. */
  canvas.addEventListener("pointerdown", e => { if (still()) return; held2 = e.clientX; push = 0; canvas.setPointerCapture(e.pointerId); canvas.classList.add("drag"); });
  canvas.addEventListener("pointermove", e => { if (held2 === null) return; push = (e.clientX - held2) * (limit ? .0012 : .0055); spin += push; held2 = e.clientX; });
  for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, () => { held2 = null; canvas.classList.remove("drag"); });
  addEventListener("pagehide", e => { if (!e.persisted) g.dispose(); });
  return again;
}

/* ---------- The terminal that opens from anywhere ---------- */
let drawer = null, opener = null, making = null;
async function build() {
  const { createTerminal, read } = await load("terminal");
  await read();
  drawer = document.createElement("section");
  drawer.className = "drawer"; drawer.id = "drawer"; drawer.hidden = true;
  drawer.setAttribute("role", "dialog"); drawer.setAttribute("aria-label", "Terminal");
  const top = document.createElement("div"), x = document.createElement("button");
  top.className = "drawer-top"; top.textContent = "Terminal";
  x.type = "button"; x.className = "round"; x.setAttribute("aria-label", "Close terminal"); x.innerHTML = '<svg class="i" aria-hidden="true"><use href="#i-close"/></svg>'; x.onclick = hush;
  top.append(x);
  drawer.term = createTerminal({ first: "whoami", close: hush, move: hash => (hash === "#home" ? root : document.querySelector(hash)).scrollIntoView() });
  drawer.append(top, drawer.term.el);
  drawer.addEventListener("keydown", e => { if (e.key === "Escape") { e.stopPropagation(); hush(); } });
  document.body.append(drawer);
}
async function talk() {
  await (making ??= build());
  if (drawer.hidden) { opener = document.activeElement; drawer.hidden = false; root.classList.add("termed"); unfold(false); }
  /* On touch screens the keyboard would cover the page, so wait for a tap */
  (mouse.matches ? drawer.term.input : drawer.querySelector("button")).focus({ preventScroll: true });
}
function hush() { drawer.hidden = true; root.classList.remove("termed"); (opener?.isConnected && opener !== document.body ? opener : $("open-term")).focus({ preventScroll: true }); }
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
  before = 0; wake();
};
if (calm.matches) $("hold").hidden = true;

/* The names of the icons in the header: Escape hides them, moving on brings them back */
addEventListener("keydown", e => { if (e.key === "Escape") root.classList.add("hush"); });
document.addEventListener("focusin", () => root.classList.remove("hush"));
for (const b of $$("[data-tip]")) b.addEventListener("pointerenter", () => root.classList.remove("hush"));

if (mouse.matches && !calm.matches) load("reticle").then(m => m.createReticle());

/* ---------- From page to page ----------
   The browser may give up on the animation, for example when the next page is slow. Then the page just changes. */
for (const type of ["pageswap", "pagereveal"]) addEventListener(type, e => { const t = e.viewTransition; if (t) for (const step of [t.ready, t.finished, t.updateCallbackDone]) step?.catch(() => {}); });

/* ---------- The next page ----------
   Resting on a link, touching it or reaching it with the keyboard already fetches the files of that page, so it opens right away.
   The browser keeps them the way it keeps every page it opens. */
const known = new Set([location.pathname]);
async function ahead(to) {
  known.add(to.pathname);
  const get = file => fetch(new URL(file, to), { priority: "low" }).then(r => r.blob());
  try {
    const page = new DOMParser().parseFromString(await (await get(to)).text(), "text/html"), find = (s, name) => $$(s, page).map(e => e.getAttribute(name));
    const upright = $$(".poster source", page).find(s => matchMedia(s.getAttribute("media")).matches);
    const files = [...find("link[rel=stylesheet],link[rel=modulepreload]", "href"), ...find("script[type=module]", "src"), upright?.getAttribute("srcset") ?? find(".poster img", "src")[0]];
    await Promise.all(files.filter(Boolean).map(get));
  } catch { /* Then it loads when it is opened */ }
}
const resting = {}; /* one for each way: the page can move under a mouse that lies still while the keyboard is used */
const approach = (e, wait) => {
  clearTimeout(resting[e.type]);
  const a = e.target.closest?.("a[href]"), to = a && new URL(a.href);
  if (!to || to.origin !== location.origin || !to.pathname.endsWith("/") || known.has(to.pathname) || navigator.connection?.saveData) return;
  if (wait) resting[e.type] = setTimeout(ahead, wait, to); else ahead(to);
};
document.addEventListener("pointerover", e => { if (e.pointerType === "mouse") approach(e, 80); });
document.addEventListener("focusin", e => approach(e, 80));
document.addEventListener("touchstart", e => approach(e, 0), { passive: true });
