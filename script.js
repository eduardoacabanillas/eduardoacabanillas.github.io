"use strict";
{
const $ = id => document.getElementById(id);

/* ---------- Menu ---------- */
const nav = $("nav"), menu = $("menu");
function open(yes) { nav.classList.toggle("open", yes); menu.setAttribute("aria-expanded", yes); }
menu.onclick = () => open(!nav.classList.contains("open"));
nav.onclick = e => { if (e.target.closest("a")) open(false); };
addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("open")) { open(false); menu.focus(); } });
document.addEventListener("click", e => { if (!e.target.closest(".bar")) open(false); });
/* Mark the section in view */
const links = [...nav.children].map(a => [a, $(a.hash.slice(1))]);
let marking = 0;
function mark() {
  marking = 0;
  let now = links[0][0];
  for (const [a, part] of links) if (part.getBoundingClientRect().top < innerHeight * .35) now = a;
  /* Contact is last, so on tall screens the page ends before it reaches the top */
  if (scrollY && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) now = links.at(-1)[0];
  for (const [a] of links) a === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
}
addEventListener("scroll", () => { marking = marking || requestAnimationFrame(mark); }, { passive: true });
mark();

/* ---------- Command Center screenshots ----------
   Each view is a part of a real screenshot: left, top and width in its own pixels.
   The second set is a closer crop for small screens. */
const screen = $("screen"), dash = $("view-dash"), report = $("view-report");
const views = [
  { img: dash, at: [0, 0, 1918], note: "The live dashboard. It refreshes every 4 seconds and tracks nine performance indicators." },
  { img: dash, at: [624, 36, 452], near: [640, 44, 330], note: "The most urgent chutes, ranked so the worst problem is first." },
  { img: dash, at: [467, 262, 941], near: [474, 270, 402], note: "One card for each problem chute: how long it has been a problem, its priority and how many packages are waiting to drop." },
  { img: dash, at: [1024, 408, 894], near: [1358, 455, 560], note: "A rule-based forecast for the next 15 minutes, with a warning for the next chute likely to back up." },
  { img: report, at: [0, 0, 1917], note: "The shift report: trends, clear times and problems by hour." },
  { img: report, at: [1181, 340, 736], near: [1184, 366, 600], note: "How long chutes took to get cleared. In this sample shift, 22 of 42 were cleared within 5 minutes." }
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
  $("deck").classList.toggle("zoomed", i > 0);
}
viewTabs.forEach((t, i) => t.onclick = () => {
  look(i);
  $("view-note").textContent = views[i].note;
  $("view-full").href = views[i].img.getAttribute("src");
});
new ResizeObserver(() => look(view)).observe(screen);

/* ---------- The dashboard comes together ----------
   Pieces of the same screenshot float above it in 3D and land as you scroll. */
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const deck = $("deck");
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
if (!calm.matches) deck.append(...pieces.map(p => p.e));

/* Picking a view lands it straight away */
$("views").addEventListener("click", () => { deck.classList.add("landed"); land(); });

/* ---------- The timeline lights up as you read it ---------- */
const line = document.querySelector(".line");
function light() {
  const r = line.getBoundingClientRect();
  line.style.setProperty("--lit", Math.max(0, Math.min(1, (innerHeight * .62 - r.top) / r.height)));
}

/* ---------- Cards catch the light from the pointer ---------- */
for (const group of document.querySelectorAll(".skills, .certs, .pair")) group.addEventListener("pointermove", e => {
  for (const card of group.children) {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--x", e.clientX - r.left + "px");
    card.style.setProperty("--y", e.clientY - r.top + "px");
  }
});

/* ---------- One dot for each of the 4,032 log events ----------
   The total is real. The groups are only an illustration of the search. */
const total = 4032, kind = Array(total).fill(0);
{
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 1500; i < 3700; i++) if (rnd() < (i % 400 < 150 ? .22 : .03)) kind[i] = 1;
  for (let i = 2350; i < 3050; i++) if (kind[i] && rnd() < .5) kind[i] = 2;
  for (const i of [2722, 2731, 2738, 2745]) kind[i] = 3;
}
const asks = [
  ["All 4,032 events", "The full CloudTrail dataset from the lab."],
  ["Compromised IAM account", "Activity from the account the attacker was using."],
  ["S3 object access", "Objects the account accessed without authorization."],
  ["Persistence", "A new IAM account and group membership changes, so the attacker could get back in."]
];
const field = $("events"), pen = field.getContext("2d");
const rise = new Float32Array(total); /* how far each dot has lifted, 0 to 1 */
let now = 0;
function plot(time) {
  const w = field.clientWidth, h = field.clientHeight, sharp = Math.min(devicePixelRatio, 2);
  if (!w) return;
  if (field.width !== Math.round(w * sharp)) { field.width = Math.round(w * sharp); field.height = Math.round(h * sharp); }
  pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  pen.clearRect(0, 0, w, h);
  const cols = 96, rows = 42, lens = Math.max(w * .62, 420), turn = Math.sin(time * .12) * .10 - .12, cos = Math.cos(turn), sin = Math.sin(turn);
  for (let i = 0; i < total; i++) {
    const want = now && kind[i] >= now ? 1 : 0;
    rise[i] += (want - rise[i]) * (calm.matches ? 1 : .07);
    const gx = i % cols - cols / 2, gz = rows / 2 - Math.floor(i / cols);
    const x = gx * cos - gz * 1.5 * sin, z = gx * sin + gz * 1.5 * cos + 66;
    const wave = Math.sin(gx * .16 + time * .7) * Math.cos(gz * .21 - time * .45) * 1.5;
    const y = 30 - wave, k = lens / z, px = w / 2 + x * k, py = h * .16 + y * k - 30 * lens / 100;
    if (px < -20 || px > w + 20) continue;
    const near = Math.max(0, Math.min(1, (112 - z) / 80)), up = rise[i];
    if (up > .02) {
      const tall = (now === 3 ? 15 : now === 2 ? 8 : 5) * up * k, size = Math.max(2.2, k * (now === 3 ? .5 : .34));
      const glow = pen.createLinearGradient(0, py - tall, 0, py);
      glow.addColorStop(0, "#ffd596"); glow.addColorStop(1, "#ff8a7800");
      pen.globalAlpha = up * (.45 + near * .55);
      pen.fillStyle = glow; pen.fillRect(px - size / 4, py - tall, size / 2, tall);
      pen.fillStyle = "#fff1d9"; pen.beginPath(); pen.arc(px, py - tall, size / 1.6, 0, 7); pen.fill();
    } else {
      const size = Math.max(1, k * .15);
      pen.globalAlpha = (now ? .22 : .42) + near * (now ? .25 : .58);
      pen.fillStyle = wave > .5 ? "#a5e3ff" : "#4aa8e0"; pen.fillRect(px - size / 2, py - size / 2, size, size);
    }
  }
  pen.globalAlpha = 1;
}
const tabs = [...$("steps").children];
function ask(i) {
  now = i;
  tabs.forEach((t, n) => t.setAttribute("aria-pressed", n === i));
  $("answer").firstElementChild.textContent = asks[i][0];
  $("answer").lastChild.textContent = " " + asks[i][1];
  if (calm.matches || held) for (let n = 0; n < 60; n++) plot(clock);
}
tabs.forEach((t, i) => t.onclick = () => ask(i));

/* ---------- Everything that moves on its own runs from here ----------
   Only what is on screen gets drawn, and the pause button stops all of it. */
const seen = new Set();
let held = false, clock = 5, before = 0;
const watch = new IntersectionObserver(all => all.forEach(e => {
  seen[e.isIntersecting ? "add" : "delete"](e.target);
  e.target.classList.toggle("live", e.isIntersecting);
}), { rootMargin: "80px" });
for (const e of [field, $("sea"), $("sea-far"), ...document.querySelectorAll(".seq, .lanes")]) watch.observe(e);

const pointer = [0, 0], cam = [0, 0];
addEventListener("pointermove", e => { pointer[0] = e.clientX / innerWidth - .5; pointer[1] = e.clientY / innerHeight - .5; }, { passive: true });
const seas = [];
let sharp = Math.min(devicePixelRatio, 1.5), slow = 0, fast = 0, frame = 0;
function tick(t) {
  requestAnimationFrame(tick);
  const gap = Math.min(100, t - before); before = t;
  if (held || document.hidden) return;
  clock += gap / 1000;
  if (seen.has(field)) plot(clock);
  if (++frame % 2 && innerWidth < 760) return; /* half the frames on phones, to save battery */
  for (const s of seas) if (seen.has(s.canvas) && s.scene !== null) {
    s.scene ??= sea(s.canvas, s.place);
    if (!s.scene) continue;
    cam[0] += (pointer[0] * 1.6 - cam[0]) * .04;
    cam[1] += ((s.first ? scrollY / innerHeight * 2.2 : 0) - pointer[1] * .7 - cam[1]) * .06;
    const w = s.canvas.clientWidth, h = s.canvas.clientHeight;
    const drawn = s.scene.draw(clock, 3.2 + clock * .2, cam, Math.min(sharp, Math.sqrt(1.5e6 / (w * h))));
    s.canvas.classList.toggle("on", !!drawn);
    if (drawn === null) s.scene = null;
    if (!drawn) continue;
    /* Slow computers get fewer pixels first, then the still picture */
    if (gap > 30) { fast = 0; if (++slow > 12) { slow = 0; sharp *= .75; if (sharp < .45) { s.scene = null; s.canvas.classList.remove("on"); } } } else if (++fast > 60) slow = fast = 0;
  }
}
$("hold").onclick = () => {
  held = !held;
  document.documentElement.classList.toggle("held", held);
  $("hold").textContent = held ? "Play motion" : "Pause motion";
};
function start() {
  if (calm.matches) return plot(clock);
  $("hold").hidden = false;
  const add = (id, first, place) => seas.push({ canvas: $(id), first, place });
  add("sea", true, (w, h) => w > 760 ? { x: w * .79, y: h * .70, tall: h * .44 } : { x: w * .76, y: 246, tall: 142 });
  add("sea-far", false, (w, h) => w > 760 ? { x: w * .82, y: h * .50, tall: h * .20 } : { x: w * .78, y: h * .27, tall: h * .13 });
  requestAnimationFrame(tick);
}
if (document.readyState === "complete") start(); else addEventListener("load", () => setTimeout(start, 60));
new ResizeObserver(() => { if (calm.matches || held) plot(clock); }).observe(field);

let moving = 0;
function scrolled() { moving = 0; land(); light(); document.documentElement.classList.toggle("away", scrollY > 60); }
for (const type of ["scroll", "resize"]) addEventListener(type, () => { moving = moving || requestAnimationFrame(scrolled); }, { passive: true });
scrolled();
}
