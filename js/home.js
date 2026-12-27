/* The homepage: the operations center, the overview, the project cards, the timeline and the skills map */
const { $, $$, root, calm, load, soon, near, still, animate, stage, play, onScroll, nav } = await import("./app.js" + new URL(import.meta.url).search);

/* ---------- The address of a project ----------
   Before version 8.0 every project was a section of this page. Old links such as /#cloudtrail open the page of that project. */
const cards = $$("#gallery .card").map(card => ({ card, id: card.id, link: card.querySelector("a") }));
const moved = () => { const c = cards.find(c => "#" + c.id === location.hash); if (c) location.replace(c.link.href); };
moved(); addEventListener("hashchange", moved);

/* ---------- The menu marks the section in view ---------- */
const links = [...nav.children].map(a => [a, $(a.hash.slice(1))]);
onScroll(() => {
  let now = links[0][0];
  for (const [a, part] of links) if (part.getBoundingClientRect().top < innerHeight * .35) now = a;
  /* Contact is last, so on tall screens the page ends before it reaches the top */
  if (scrollY && innerHeight + scrollY >= root.scrollHeight - 4) now = links.at(-1)[0];
  for (const [a] of links) a === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
});

/* ---------- The live scenes: the operations center, the airfield behind Experience, and the sunrise at the end ---------- */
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
if (document.readyState === "complete") setTimeout(scenes, 60); else addEventListener("load", () => setTimeout(scenes, 60));

/* ---------- Projects ---------- */
load("gallery").then(m => m.createGallery(cards, calm));

/* ---------- The timeline lights up as you read it ---------- */
const line = document.querySelector(".log"), stops = [...line.children];
onScroll(() => {
  const r = line.getBoundingClientRect(), at = calm.matches ? r.height : innerHeight * .62 - r.top;
  line.style.setProperty("--lit", Math.max(0, Math.min(1, at / r.height)));
  for (const li of stops) li.classList.toggle("past", li.offsetTop < at);
});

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

/* ---------- Skills map ----------
   Loaded early, because it changes the height of the page and that would throw off a jump to a section further down */
$("skill-view").hidden = false;
let busy = false;
for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(type, () => busy = true, { once: true, passive: true });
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
  /* A link straight to a section should still end up there. After the back button, the browser has already returned to the right place. */
  if (location.hash && !busy && performance.getEntriesByType("navigation")[0]?.type === "navigate") document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
});

/* ---------- The terminal in the overview ---------- */
$("term-here").hidden = false;
soon(async () => $("term-here").append((await load("terminal")).createTerminal({ play, first: "help" }).el));

/* The opening animation never blocks anything, and any input finishes it */
const skip = () => { for (const a of document.getAnimations()) if (/^intro/.test(a.animationName)) a.finish(); };
for (const type of ["pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(type, skip, { once: true, passive: true });
