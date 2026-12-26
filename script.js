"use strict";
{
const $ = id => document.getElementById(id);
const still = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- The six attacks ----------
   x: left to right (0 to 1). d: distance down the water (0 far, 1 near). */
const lantern = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="#ff8a78"/>`;
const ships = [
  { name: "Phishing", id: "T1566", x: .13, d: .6, w: 150,
    what: "A fishing boat with a baited line. The attacker sends a message that looks routine and waits for one person to bite.",
    tell: "the reply address and the link go to a different domain than the sender claims.",
    art: `<svg viewBox="0 0 150 100"><path fill="none" stroke="#e6f1fc" stroke-width="2" d="M112 62L146 18v64"/><path fill="#ff8a78" d="M141 80h10l-5 10z"/><path fill="#dcebfa" d="M50 34h34v28H50z"/><path fill="#7ba3d6" d="M50 34h12v28H50z"/><path fill="#16356b" d="M66 41h12v10H66z"/><path stroke="#dcebfa" stroke-width="3" d="M42 62V12"/><path fill="#c7dff5" d="M6 60h122c-4 20-12 32-24 34H28C16 90 10 78 6 60z"/><path fill="#5f8cc6" d="M6 60h40c0 16-6 28-10 34h-8C16 90 10 78 6 60z"/>${lantern(42, 12)}</svg>` },
  { name: "DNS tunneling", id: "T1071.004", x: .34, d: .34, w: 150,
    what: "A submarine, mostly under the surface. Commands and stolen data travel inside ordinary name lookups, which few networks inspect.",
    tell: "long, random-looking subdomains and far more lookups to one domain than any person would make.",
    art: `<svg viewBox="0 0 150 80"><path fill="none" stroke="#dcebfa" stroke-width="4" d="M82 32V8h12"/><path fill="#c7dff5" d="M58 32h38l6 24H52z"/><path fill="#5f8cc6" d="M58 32h12l-4 24H52z"/><path fill="#a9caeb" d="M8 66c14-14 34-14 68-14s56 2 68 14z"/><path fill="#5f8cc6" d="M8 66c14-14 34-14 52-14-8 4-12 9-14 14z"/>${lantern(94, 8)}</svg>` },
  { name: "Data theft", id: "T1041", x: .55, d: .2, w: 170,
    what: "A cargo ship riding low because it is loaded. Files are packed up and sent out over the same channel the attacker uses for control.",
    tell: "a computer that normally downloads starts uploading, often at night and to one address.",
    art: `<svg viewBox="0 0 170 80"><path fill="#dcebfa" d="M128 20h26v32h-26z"/><path fill="#16356b" d="M133 26h16v7h-16z"/><path fill="#7ba3d6" d="M20 34h24v18H20zM72 34h24v18H72z"/><path fill="#a9caeb" d="M46 34h24v18H46zM98 34h24v18H98z"/><path fill="#c7dff5" d="M46 16h24v16H46z"/><path fill="#5f8cc6" d="M72 16h24v16H72z"/><path fill="#c7dff5" d="M4 52h160l-10 22H20z"/><path fill="#5f8cc6" d="M4 52h30l6 22H20z"/>${lantern(141, 16)}</svg>` },
  { name: "Ransomware", id: "T1486", x: .2, d: .1, w: 140,
    what: "A pirate ship. The attacker locks every file they can reach, then asks for money to unlock them.",
    tell: "thousands of files renamed in minutes, right after backups and shadow copies are deleted.",
    art: `<svg viewBox="0 0 140 120"><path stroke="#dcebfa" stroke-width="4" d="M50 92V10M94 92V20"/><path fill="#dcebfa" d="M28 20h46c6 14 6 26 0 38H28c8-12 8-24 0-38zM76 30h38c6 11 6 21 0 32H76c7-11 7-21 0-32z"/><path fill="#7ba3d6" d="M28 20h14c8 14 8 26 0 38H28c8-12 8-24 0-38z"/><path fill="#ff8a78" d="M50 6h22l-6 6 6 6H50z"/><path fill="#c7dff5" d="M6 74l18 10h88l22-14c-2 24-12 38-26 42H34C18 106 8 94 6 74z"/><path fill="#5f8cc6" d="M6 74l18 10h20l2 28H34C18 106 8 94 6 74z"/>${lantern(130, 66)}</svg>` },
  { name: "Scheduled task", id: "T1053.005", x: .62, d: .56, w: 110,
    what: "A small boat at anchor. After breaking in, the attacker sets a task that starts their program again after every restart.",
    tell: "a new task with a system-sounding name that runs from a temporary or user folder.",
    art: `<svg viewBox="0 0 110 90"><path fill="none" stroke="#e6f1fc" stroke-width="2" d="M16 46L2 84"/><path stroke="#dcebfa" stroke-width="3" d="M40 42l46-24"/><path fill="#dcebfa" d="M82 14l14-6 4 7-14 7z"/><path fill="#c7dff5" d="M10 42h94c-4 18-12 28-24 30H34C22 70 14 60 10 42z"/><path fill="#5f8cc6" d="M10 42h30c0 14-2 24-6 30C22 70 14 60 10 42z"/>${lantern(98, 38)}</svg>` },
  { name: "Password spraying", id: "T1110.003", x: .4, d: .76, w: 190,
    what: "A line of small boats, each trying a different dock. One common password is tried on many accounts, so no account locks.",
    tell: "a single address fails once or twice on dozens of different accounts.",
    art: `<svg viewBox="0 0 190 80">${[[0, 26], [62, 12], [124, 28]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path stroke="#dcebfa" stroke-width="3" d="M30 26V2"/><path fill="#dcebfa" d="M33 2l20 22H33z"/><path fill="#c7dff5" d="M4 28h54c-3 12-8 18-16 18H20C11 45 6 38 4 28z"/><path fill="#5f8cc6" d="M4 28h18c0 8-1 14-2 18C11 45 6 38 4 28z"/>${lantern(30, 2)}</g>`).join("")}</svg>` }
];

const stage = $("top"), beam = $("beam"), cone = $("cone"), spot = $("spot"), glow = $("glow"), ray = $("ray");
let W = 0, H = 0, sea = 0, lamp = { x: 0, y: 0 };
let aim = null, at = null, used = false, paused = false, onScreen = true, last = 0;

/* Boats on the water, and the matching list below it */
for (const s of ships) {
  s.boat = document.createElement("button");
  s.boat.className = "boat"; s.boat.type = "button"; s.boat.tabIndex = -1;
  s.boat.innerHTML = `${s.art}<span>${s.name}</span>`;
  s.boat.onclick = () => pick(s, true);
  $("fleet").append(s.boat);

  const li = document.createElement("li");
  li.innerHTML = `<button type="button"><i></i><span>${s.name}</span><em></em></button>`;
  s.row = li.firstChild;
  s.row.onclick = () => pick(s, true);
  $("ships").append(li);
}

/* Each ship owns one point of the shield, going around its edge */
const points = [[.04, .12], [.5, 0], [.96, .12], [.95, .58], [.5, 1], [.05, .58]];
const NS = "http://www.w3.org/2000/svg";
ships.forEach((s, i) => {
  s.star = document.createElementNS(NS, "g");
  s.star.setAttribute("class", "star");
  s.star.innerHTML = `<circle r="34" fill="url(#halo)"/><path d="M0-14L3-3 14 0 3 3 0 14-3 3-14 0-3-3z"/>`;
  s.point = points[i];
  $("shield").append(s.star);
});
function rise(s) {
  if (still.matches || paused || !used) return s.star.classList.add("lit");
  const spark = document.createElementNS(NS, "circle");
  spark.setAttribute("class", "spark"); spark.setAttribute("r", 4);
  $("shield").append(spark);
  const fly = spark.animate([
    { transform: `translate(${s.px}px,${s.py - 20}px)`, opacity: 0 },
    { transform: `translate(${(s.px * 2 + s.sx) / 3}px,${(s.py + s.sy * 2) / 3}px)`, opacity: 1, offset: .6 },
    { transform: `translate(${s.sx}px,${s.sy}px)`, opacity: 1 }], { duration: 900, easing: "ease-in-out" });
  fly.onfinish = fly.oncancel = () => { spark.remove(); if (s.found) s.star.classList.add("lit"); };
}

function find(s) {
  if (!s.found) { s.found = true; rise(s); }
  s.boat.classList.add("found");
  s.row.classList.add("found");
}
function pick(s, swing) {
  find(s);
  for (const o of ships) {
    o.row.setAttribute("aria-pressed", o === s);
    o.row.querySelector("em").textContent = o.found ? "Found" : "Still hidden";
  }
  const n = ships.filter(o => o.found).length;
  $("count").textContent = n === ships.length ? "All 6 found. The shield is complete." : `${n} of 6 found`;
  const won = n === ships.length;
  stage.classList.toggle("won", won);
  $("again").hidden = !won;
  if (n > 1) $("hint").textContent = won ? "All six found. The shield is complete." : `${n} found, ${ships.length - n} to go. Each one lights a star.`;
  $("f-name").textContent = s.name;
  $("f-what").textContent = s.what;
  $("f-tell").textContent = s.tell;
  $("f-link").textContent = `Read about ${s.id} on MITRE ATT&CK`;
  $("f-link").href = `https://attack.mitre.org/techniques/${s.id.replace(".", "/")}/`;
  if (swing) { used = true; aim = { x: s.px, y: s.py }; wake(); }
}

/* Everything is placed from the real size of the scene */
function layout() {
  W = stage.clientWidth; H = stage.clientHeight;
  sea = H * (W <= 700 ? .66 : .58);
  const box = stage.getBoundingClientRect(), l = $("lamp").getBoundingClientRect();
  lamp = { x: l.left - box.left + l.width / 2, y: l.top - box.top + l.height / 2 };
  /* The shield sits in open sky: beside the words, or under them on a phone */
  const text = $("hint").previousElementSibling.getBoundingClientRect(), hint = $("hint").getBoundingClientRect();
  let sh, cx, top;
  if (W > 620) {
    const left = text.right - box.left + 30, right = W > 1000 ? lamp.x - 110 : W - 24;
    sh = Math.max(90, Math.min(W > 1000 ? 230 : 190, (right - left) / .86)); cx = (left + right) / 2;
    top = W > 1000 ? 74 : 92;
  } else {
    top = hint.bottom - box.top + 6; sh = Math.max(70, Math.min(120, sea - H * .1 - top)); cx = W * .34;
  }
  const sw = sh * .86;
  for (const s of ships) {
    s.sx = cx + (s.point[0] - .5) * sw; s.sy = top + s.point[1] * sh;
    s.star.setAttribute("transform", `translate(${s.sx} ${s.sy}) scale(${sh > 130 ? 1 : .7})`);
  }
  const [a, b, c, d, e, f] = ships.map(s => s.sx + " " + s.sy), bend = (x, y) => `Q${cx + (x - .5) * sw} ${top + y * sh} `;
  $("outline").setAttribute("d", `M${a}${bend(.32, .13)}${b}${bend(.68, .13)}${c}L${d}${bend(.88, .86)}${e}${bend(.12, .86)}${f}Z`);
  const size = Math.max(.56, Math.min(1, W / 1300));
  for (const s of ships) {
    s.px = Math.max(52, s.x * W * (W <= 1000 ? .8 : 1)); s.py = sea + 26 + s.d * (H - sea - (W <= 700 ? 96 : W <= 1000 ? 74 : 50));
    s.boat.style.left = s.px + "px"; s.boat.style.top = s.py + "px";
    s.boat.style.width = s.w * size * (.6 + s.d * .6) + "px";
  }
  const words = [...stage.querySelectorAll("nav, .intro")].map(e => e.getBoundingClientRect());
  words.push({ left: box.left + cx - sw / 2, right: box.left + cx + sw / 2, top: box.top + top, bottom: box.top + top + sh }); /* keep stars off the text */
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  $("sky").innerHTML = Array.from({ length: Math.round(W / 11) }, () => {
    const x = rnd() * W, y = rnd() ** 1.4 * sea * .8;
    if (words.some(r => x > r.left - box.left - 8 && x < r.right - box.left + 8 && y > r.top - box.top - 8 && y < r.bottom - box.top + 8)) return "";
    return `<circle cx="${x}" cy="${y}" r="${.6 + rnd() * 1.2}" fill="#dcebfa" opacity="${.35 + rnd() * .6}"/>`;
  }).join("");
  const wave = (dy, color, k) => {
    const d = rnd(), y = dy + 8 + d * (H - sea - 12), w = 14 + d * 60 * rnd() + 10, x = rnd() * W;
    return `<path d="M${x} ${y}q${w / 2} ${-2 - d * 4} ${w} 0" fill="none" stroke="${color}" stroke-width="${1 + d}" opacity="${k + rnd() * .3}"/>`;
  };
  const many = (n, ...o) => Array.from({ length: Math.round(n) }, () => wave(...o)).join("");
  for (const layer of $("waves").children) layer.innerHTML = many(W / 42, 0, "#6fa3e0", .16);
  for (const layer of $("glints").children) layer.innerHTML = many(W / 7, sea, "#f2f9ff", .5); /* seen only inside the light */
  if (!at) at = { x: ships[0].px, y: ships[0].py };
  if (!used) aim = { x: ships[0].px, y: ships[0].py };
  draw();
}

function draw() {
  const depth = Math.max(0, Math.min(1, (at.y - sea) / (H - sea)));
  const rx = Math.max(62, W * .085) * (.75 + depth * .6), ry = rx * (.26 + depth * .16);
  spot.setAttribute("cx", at.x); spot.setAttribute("cy", at.y);
  spot.setAttribute("rx", rx * 1.25); spot.setAttribute("ry", ry * 1.35);
  const lit = $("lit-shape");
  lit.setAttribute("cx", at.x); lit.setAttribute("cy", at.y); lit.setAttribute("rx", rx * .98); lit.setAttribute("ry", ry);
  const dx = at.x - lamp.x, dy = at.y - lamp.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  /* half-width of the pool as seen from the lamp */
  const r = Math.hypot(rx * nx, ry * ny);
  cone.setAttribute("points", [[lamp.x + nx * 5, lamp.y + ny * 5], [at.x + nx * r, at.y + ny * r], [at.x - nx * r, at.y - ny * r], [lamp.x - nx * 5, lamp.y - ny * 5]].map(p => p.join()).join(" "));
  ray.setAttribute("x1", lamp.x); ray.setAttribute("y1", lamp.y); ray.setAttribute("x2", at.x); ray.setAttribute("y2", at.y);
  glow.setAttribute("cx", lamp.x); glow.setAttribute("cy", lamp.y);
  for (const s of ships) {
    const q = Math.hypot((s.px - at.x) / (rx * 1.15), (s.py - at.y) / (ry * 1.9));
    s.boat.style.opacity = Math.max(s.found ? .8 : .09, Math.min(1, 1.7 - q));
    if (used && q < .62 && !s.found) pick(s);
  }
}

/* Runs only while the light is moving and the scene is on screen */
let raf = 0;
function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
function tick(now) {
  raf = 0;
  const dt = Math.min(50, now - last); last = now;
  if (!used && !paused && !still.matches) {
    const t = now / 4200;
    aim = { x: W * (.33 + .24 * Math.sin(t - 1)), y: sea + (H - sea) * (.45 + .22 * Math.sin(t * 1.7)) };
  }
  const k = still.matches ? 1 : 1 - Math.exp(-dt / 130);
  at.x += (aim.x - at.x) * k; at.y += (aim.y - at.y) * k;
  draw();
  const moving = Math.hypot(aim.x - at.x, aim.y - at.y) > .5;
  if (onScreen && (moving || (!used && !paused && !still.matches))) raf = requestAnimationFrame(tick);
}
function steer(e) {
  const b = stage.getBoundingClientRect(), y = e.clientY - b.top;
  if (e.type === "pointermove" && !used && y < sea) return;
  used = true;
  aim = { x: Math.max(0, Math.min(W, e.clientX - b.left)), y: Math.max(sea + 14, Math.min(H - 20, y)) };
  wake();
}
stage.addEventListener("pointermove", steer);
stage.addEventListener("pointerdown", e => { if (!e.target.closest("a,button")) steer(e); });
/* The sea rests when it is paused or scrolled out of view */
function calm() { stage.classList.toggle("calm", paused || !onScreen); }
$("pause").onclick = e => {
  paused = !paused; calm(); wake();
  e.target.textContent = paused ? "Play motion" : "Pause motion";
};
$("again").onclick = () => {
  for (const s of ships) {
    s.found = false;
    for (const e of [s.boat, s.row]) e.classList.remove("found");
    s.star.classList.remove("lit");
  }
  used = true; aim = { x: ships[0].px, y: ships[0].py }; at = { ...aim };
  pick(ships[0]); draw();
  $("hint").textContent = "Five attacks are hiding again. Move the light to find them.";
  stage.scrollIntoView({ block: "start" });
  ships[0].row.focus({ preventScroll: true });
};
layout();
const seen = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; calm(); if (onScreen) wake(); });
seen.observe(stage);
const sized = new ResizeObserver(layout);
sized.observe(stage);
pick(ships[0]);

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
  ["What do I have to work with?", "4,032 recorded events. Every dot is one of them."],
  ["Which account does not belong?", "One account stood out from the rest. Someone else was using it."],
  ["What did it touch?", "It opened files in S3 storage that it was not allowed to see."],
  ["How would the attacker get back in?", "They created a new account and changed its group membership, so losing the first one would not lock them out."]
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
const sizedDots = new ResizeObserver(dots);
sizedDots.observe($("events"));
}
