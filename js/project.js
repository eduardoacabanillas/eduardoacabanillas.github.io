/* The project pages. Each part only runs on a page that has it. */
const { $, $$, calm, load, near, still, animate, onScroll } = await import("./app.js" + new URL(import.meta.url).search);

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

/* ---------- The steps of a case and the picture next to them ---------- */
load("cases").then(m => {
  for (const box of $$(".tour")) m.walk(box, onScroll, still);
  for (const box of $$(".desk, .duo")) m.steps(box);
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

/* ---------- CloudTrail events ---------- */
function events() {
  const asks = [
    "Full dataset queried in Splunk Enterprise with SPL.",
    "Attacker activity traced to a compromised IAM account.",
    "Unauthorized access to S3 objects.",
    "Persistence through a new IAM account and group membership changes."
  ];
  const canvas = $("events"), steps = [...$("steps").children];
  let field = null, step = 0, redraw = () => {};
  function ask(i) {
    step = i;
    steps.forEach((t, n) => t.setAttribute("aria-pressed", n === i));
    $("answer").textContent = asks[i];
    field?.pick(i); redraw();
  }
  steps.forEach((t, i) => t.onclick = () => ask(i));
  near(canvas, async () => {
    field = (await load("field")).createField(canvas);
    field.pick(step);
    redraw = animate(canvas, time => field.draw(time, still() ? 1 : .07));
    new ResizeObserver(redraw).observe(canvas);
  });
}
if ($("events")) events();

/* ---------- The résumé: the original pages, or the same words as text ---------- */
if ($("cv-view")) {
  const [original, text] = $("cv-view").children;
  const turn = words => { $("cv-original").hidden = words; $("cv-text").hidden = !words; original.setAttribute("aria-pressed", !words); text.setAttribute("aria-pressed", words); };
  original.onclick = () => turn(false); text.onclick = () => turn(true);
  $("cv-view").hidden = false; turn(false);
}
