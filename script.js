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
}
viewTabs.forEach((t, i) => t.onclick = () => {
  look(i);
  $("view-note").textContent = views[i].note;
  $("view-full").href = views[i].img.getAttribute("src");
});
new ResizeObserver(() => look(view)).observe(screen);

/* ---------- One dot for each of the 4,032 log events ----------
   The total is real. The groups are only an illustration of the search. */
const total = 4032, kinds = ["rest", "acct", "file", "back"];
const kind = Array(total).fill(0);
{
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 1500; i < 3700; i++) if (rnd() < (i % 400 < 150 ? .22 : .03)) kind[i] = 1;
  for (let i = 2350; i < 3050; i++) if (kind[i] && rnd() < .5) kind[i] = 2;
  for (const i of [3312, 3318, 3331, 3345]) kind[i] = 3;
}
const asks = [
  ["All 4,032 events", "The full CloudTrail dataset from the lab."],
  ["Compromised IAM account", "Activity from the account the attacker was using."],
  ["S3 object access", "Objects the account accessed without authorization."],
  ["Persistence", "A new IAM account and group membership changes, so the attacker could get back in."]
];
let drawn = 0;
function dots() {
  const svg = $("events"), w = svg.clientWidth;
  if (w === drawn) return;
  drawn = w;
  const cols = w < 480 ? 56 : 84, step = w / cols, d = ["", "", "", ""];
  svg.setAttribute("height", total / cols * step);
  svg.style.setProperty("--s", step + "px");
  for (let i = 0; i < total; i++) d[kind[i]] += `M${((i % cols + .5) * step).toFixed(1)} ${((Math.floor(i / cols) + .5) * step).toFixed(1)}h0`;
  svg.innerHTML = kinds.map((k, i) => `<path class="${k}" d="${d[i]}"/>`).join("");
}
const tabs = [...$("steps").children];
let now = 0;
function ask(i) {
  now = i;
  $("events").dataset.step = i;
  tabs.forEach((t, n) => t.setAttribute("aria-pressed", n === i));
  $("answer").firstElementChild.textContent = asks[i][0];
  $("answer").lastChild.textContent = " " + asks[i][1];
}
tabs.forEach((t, i) => t.onclick = () => ask(i));
$("events").onclick = () => ask((now + 1) % tabs.length);
$("events").dataset.step = 0;
new ResizeObserver(dots).observe($("events"));
}
