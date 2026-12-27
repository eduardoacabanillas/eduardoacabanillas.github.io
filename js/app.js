/* What every page needs: the loop that draws moving things, the menu, sounds, the terminal and the pause button.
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

/* ---------- Things that draw themselves ----------
   One loop for the whole page. It only draws what is on the screen,
   and it stops completely when there is nothing to draw, the tab is hidden or motion is paused. */
let clock = 6, held = false, frame = 0, before = 0;
const acts = new Map();
export const still = () => held || calm.matches;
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
export function animate(el, draw) { const act = { draw, seen: false, stale: true }; acts.set(el, act); watch.observe(el); return () => { act.stale = true; wake(); }; }
document.addEventListener("visibilitychange", () => { before = performance.now(); wake(); });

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

/* ---------- Sounds: off until the visitor turns them on ---------- */
let sound = null, loud = false;
export const play = name => { if (loud) sound?.play(name); };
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

/* ---------- The live scenes ---------- */
const pointer = [0, 0], lean = [0, 0];
addEventListener("pointermove", e => { if (e.pointerType === "mouse") { pointer[0] = e.clientX / innerWidth * 2 - 1; pointer[1] = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
let sharp = Math.min(devicePixelRatio, 1.75);
/* limit: how far dragging can turn the view before it drifts back. Without one it turns all the way around. */
export async function stage(id, make, scene, limit) {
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
  drawer.term = createTerminal({ play, first: "whoami", close: hush, move: hash => (hash === "#home" ? root : document.querySelector(hash)).scrollIntoView() });
  drawer.append(top, drawer.term.el);
  drawer.addEventListener("keydown", e => { if (e.key === "Escape") { e.stopPropagation(); hush(); } });
  document.body.append(drawer);
}
async function talk() {
  await (making ??= build());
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

if (mouse.matches && !calm.matches) load("reticle").then(m => m.createReticle());

/* ---------- From page to page ----------
   The browser may give up on the animation, for example when the next page is slow. Then the page just changes. */
for (const type of ["pageswap", "pagereveal"]) addEventListener(type, e => { const t = e.viewTransition; if (t) for (const step of [t.ready, t.finished, t.updateCallbackDone]) step?.catch(() => {}); });
