/* The homepage: the operations center, the hallway, the overview, the projects, the timeline and the skills map */
const { $, $$, root, calm, load, soon, near, still, animate, stage, onScroll, toward, nav } = await import("./app.js" + new URL(import.meta.url).search);

/* ---------- The address of a project ----------
   Before version 8.0 every project was a section of this page. Old links such as /#cloudtrail open the page of that project. */
const cards = $$("#gallery > li").map(card => ({ card, id: card.id, link: card.querySelector("a") }));
const moved = () => { const c = cards.find(c => "#" + c.id === location.hash); if (c) location.replace(c.link.href); };
moved(); addEventListener("hashchange", moved);

/* ---------- A link straight to a section ----------
   The page grows while it loads, so it is moved back to that section until it settles or the visitor does something.
   After the back button, the browser has already returned to the right place. */
const tour = load("gallery").then(m => m.createGallery(cards, !calm.matches && !navigator.connection?.saveData));
let busy = false;
for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(type, () => busy = true, { once: true, passive: true });
const aim = performance.getEntriesByType("navigation")[0]?.type === "navigate" && $(location.hash.slice(1));
if (aim) {
  /* "Back to Projects" on the page of a project leads to that project */
  const from = aim.id === "projects" ? cards.findIndex(c => c.link.href === document.referrer.split("#")[0]) : -1;
  const land = () => { if (busy) return; aim.scrollIntoView({ behavior: "instant" }); if (from > 0) tour.then(t => busy || t.to(from)); }, grows = new ResizeObserver(land);
  grows.observe(document.body); addEventListener("load", () => requestAnimationFrame(land)); setTimeout(() => grows.disconnect(), 4000);
}

/* ---------- The menu marks the section in view ---------- */
const links = [...nav.children].map(a => [a, $(a.hash.slice(1))]);
links.splice(2, 0, [null, $("overview")]); /* not in the menu, so nothing is marked there */
onScroll(() => {
  let now = links[0][0];
  for (const [a, part] of links) if (part.getBoundingClientRect().top < innerHeight * .35) now = a;
  /* Contact is last, so on tall screens the page ends before it reaches the top */
  if (scrollY && innerHeight + scrollY >= root.scrollHeight - 4) now = links.at(-1)[0];
  for (const [a] of links) if (a) a === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
});

/* ---------- The video wall ----------
   Every screen is a link to a project. In the live room it lights up under the pointer, and the camera flies into it on the way to the project. */
const hero = $("home");
let over = -1, left = 0;
const flight = () => { if (!left) return 0; const t = Math.min(1, (performance.now() - left) / 780); return Math.max(1e-4, t * t * (3 - 2 * t)); };
const scene = $("opscenter").parentNode, wall = hero.querySelector(".wall");
$$("a", wall).forEach((a, i) => {
  /* Further down the page has covered it */
  a.addEventListener("focus", () => { if (scrollY > innerHeight * .3 && a.matches(":focus-visible")) scrollTo({ top: 0, behavior: "instant" }); });
  for (const [type, now] of [["pointerenter", i], ["focus", i], ["pointerleave", -1], ["blur", -1]]) a.addEventListener(type, () => { if (!left) over = now; });
  a.addEventListener("click", e => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || still() || !$("opscenter").classList.contains("on")) return;
    e.preventDefault();
    if (left) return;
    over = i; left = performance.now(); root.classList.add("dive");
    /* The room fills the window during the flight, also on phones, where it is only a strip */
    scene.style.height = innerHeight - scene.getBoundingClientRect().top + "px";
    setTimeout(() => location.href = a.href, 700);
  });
});
/* Back from a project, the browser may show this page as it was left */
addEventListener("pageshow", () => { left = 0; over = -1; root.classList.remove("dive"); scene.style.height = ""; });

/* ---------- The opening ----------
   On a first visit the room is dark. The screens come on one after another, their light spreads over the desks and the floor, and the camera
   goes back until the whole room is there (js/opscenter.js). The text is readable the whole time, and any input finishes it quickly.
   Until the live room is ready the still picture waits in the dark, but not for long: without a live room its lights just come up. */
const lights = scene.getAnimations().find(a => a.animationName === "intro-lights"), inside = document.referrer.startsWith(location.origin + "/");
let hurry = 1, wait = 0;
if (lights && (inside || location.hash || scrollY > 30 || performance.getEntriesByType("navigation")[0]?.type === "back_forward")) lights.finish();
else if (lights?.currentTime < 600) { lights.pause(); wait = setTimeout(() => lights.play(), 1900); }
const dark = () => lights?.playState === "paused", lit = () => { if (dark()) lights.play(); };
function begin() {
  if (!dark()) return false;
  clearTimeout(wait); lights.finish(); root.classList.add("opens"); setTimeout(() => root.classList.remove("opens"), 4200);
  return true;
}
const skip = () => { hurry = 6; for (const a of document.getAnimations()) if (/^intro/.test(a.animationName)) a.finish(); };
for (const type of ["pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(type, skip, { once: true, passive: true });
$("hold").addEventListener("click", skip);

/* ---------- The live scenes ----------
   One camera, moved by the page: forward into the operations center, along the hall of servers behind it and out through its open end,
   in for a landing at the airfield, out again along the runway, and last away from the Earth as the sun comes up. */
const part = n => Math.max(0, Math.min(1, n));
/* The camera follows the page softly, not in steps */
const soft = () => { let at; return (goal, gap) => at = at === undefined || Math.abs(goal - at) < 1e-4 ? goal : toward(at, goal, .14, gap); };
const work = $("experience"), shown = $("projects"), full = matchMedia("(min-width:1001px) and (min-height:600px) and (scripting:enabled)"); /* one project fills the window */
onScroll(() => { if (scrollY < innerHeight * 1.4) hero.style.setProperty("--go", part(scrollY / scene.offsetHeight).toFixed(4)); wall.classList.toggle("behind", scrollY > innerHeight * .4); });
/* The hall: where the visitor is in it, how bright it is, and how much of the window is covered by text.
   It gets dark while the projects fill the window, and at the end, where the airfield begins. */
const pace = 9.5, read = [document.querySelector(".bio"), document.querySelector(".split"), $("skillbox")]; /* meters for each window of scrolling */
function walk(long) {
  const box = e => e.getBoundingClientRect(), tall = innerHeight, first = box($("about")).top, show = box(shown), end = box(work).top;
  const before = Math.min(part((.96 - first / tall) / .8), part(scrollY / tall * 1.8 - .04)), gone = part((end / tall - .12) / .55);
  const over = full.matches ? Math.max(part((show.top / tall - .42) / .5), part((.62 - show.bottom / tall) / .5)) : 1;
  const text = read.reduce((sum, e) => { const { top, bottom } = box(e); return sum + Math.max(0, Math.min(tall, bottom) - Math.max(0, top)); }, 0) / tall;
  return { walk: show.bottom > tall * .5 ? (tall - first) / tall * pace + 2 : long + 1 - (end / tall - .30) * pace, light: before * over * gone, dim: part(text * 1.5) };
}
function scenes() {
  if (calm.matches || navigator.connection?.saveData) return lit();
  const [into, land, rise, away, step, light, dim] = Array.from({ length: 7 }, soft), last = $("contact"), ahead = "250% 0px"; /* two and a half screens before they are in view */
  stage("opscenter", async (canvas, box) => (await load("opscenter")).createRoom(canvas, box, dark()), gap => ({ rise: into(part(scrollY / scene.offsetHeight), gap), over, dive: flight(), begin, hurry: still() ? 0 : hurry, rest: scrollY > scene.offsetHeight }), .30)
    .then(again => again ? $("hold").addEventListener("click", again) : lit());
  /* The hall is built right after the first screen, because it is next. When it is dark it rests. */
  soon(async () => {
    const { createHall, long } = await load("hall");
    stage("hall", createHall, gap => { const now = walk(long), lit = light(now.light, gap); return { walk: step(now.walk, gap), light: lit, dim: dim(now.dim, gap) * .54, rest: lit < .004 }; });
  });
  near(work, () => stage("airfield", async (canvas, box) => (await load("airfield")).createAirfield(canvas, box), gap => {
    const top = work.getBoundingClientRect().top / innerHeight;
    return { land: land(part((.72 - top) / .8), gap), rise: rise(part(-.12 - top), gap) };
  }, .30), ahead);
  near(last, () => stage("horizon", async (canvas, box) => (await load("globe")).createGlobe(canvas, box, { map: innerWidth < 760 ? "earth-small.webp" : "earth.webp", dawn: 1, sun: [-.20, .42, -.90], pitch: .75, yaw: 1.5 }), gap => {
    const { bottom, height } = last.getBoundingClientRect();
    return { near: away(part((bottom - innerHeight) / Math.min(height, innerHeight) / (innerWidth < 760 ? .45 : .8)), gap) };
  }), ahead);
}
if (document.readyState === "complete") setTimeout(scenes, 60); else addEventListener("load", () => setTimeout(scenes, 60));

/* ---------- About Me: the light comes up and the paragraphs brighten as they are reached ---------- */
const me = $("about"), said = $$(".bio p", me);
me.classList.toggle("reads", !calm.matches);
onScroll(() => {
  const r = me.getBoundingClientRect(), read = said.filter(p => p.getBoundingClientRect().top < innerHeight * .74);
  me.style.setProperty("--lit", calm.matches ? 1 : Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight * .8))).toFixed(3));
  for (const p of read) p.classList.add("lit");
});

/* ---------- The timeline lights up as you read it ---------- */
const line = document.querySelector(".log"), stops = [...line.children];
onScroll(() => {
  const r = line.getBoundingClientRect(), at = calm.matches ? r.height : innerHeight * .62 - r.top, past = stops.map(li => li.offsetTop < at);
  line.style.setProperty("--lit", Math.max(0, Math.min(1, at / r.height)));
  stops.forEach((li, i) => li.classList.toggle("past", past[i]));
});

/* ---------- Skills map ----------
   Loaded early, because it changes the height of the page and that would throw off a jump to a section further down */
$("skill-view").hidden = false;
soon(async () => {
  const [{ createMap }, { icon }] = await Promise.all([load("topology"), load("icons")]);
  /* What a skill was used for, and the page or section about it */
  const places = { experience: ["Amazon Air", "#experience"], certifications: ["Certifications", "#certifications"] };
  for (const a of $$("#skill-list p a")) { const c = cards.find(c => c.link.href === a.href); if (c) places[c.id] = [a.textContent, a.getAttribute("href")]; }
  const map = createMap($("skill-list"), places, still, icon), box = $("skillbox"), [asMap, asList] = $("skill-view").children;
  $("map-here").append(map.el);
  const turn = list => { box.classList.toggle("as-list", list); asMap.setAttribute("aria-pressed", !list); asList.setAttribute("aria-pressed", list); };
  asMap.onclick = () => turn(false); asList.onclick = () => turn(true);
  box.classList.add("ready");
  map.start();
  map.el.addEventListener("change", animate(map.el.querySelector("canvas"), map.draw));
  near(map.el, () => map.arrive(), "0px 0px -20% 0px");
});

/* ---------- The terminal in the overview ---------- */
$("term-here").hidden = false;
soon(async () => $("term-here").append((await load("terminal")).createTerminal({ first: "help" }).el));
