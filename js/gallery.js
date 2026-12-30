/* The projects on the homepage. On a computer the section stays in place while the page scrolls, and each project fills the window in turn:
   the camera flies from one picture into the next (js/poster.js). On phones and in low windows they stand in a row to swipe through.
   Without this file they stand below each other, with their pictures. */
const search = new URL(import.meta.url).search;
const { $, still, stage, animate, toward, onScroll, near, load } = await import("./app.js" + search);

/* Three projects play the replay from their page. file, function, and the stage it stops at: the last one, or an earlier one that says more. */
const films = { cloudtrail: ["field", "createField"], llmnr: ["wire", "createWire"], phishing: ["mail", "createMail", 3] };
const flat = { flat: true, wide: { goal: [.64, .42], near: .55, cables: [] }, tall: { goal: [.5, .34], near: .55, cables: [] } };

/* live: false for visitors who want less motion or less data. Then the pictures stand still. */
export function createGallery(cards, live) {
  const part = $("projects"), pin = part.querySelector(".pin"), list = $("gallery"), strip = $("strip"), picks = [...strip.children], canvas = $("tour");
  const wide = matchMedia("(min-width:1001px) and (min-height:600px) and (scripting:enabled)"), row = matchMedia("(max-width:1000px),(max-height:599px)"), images = cards.map(c => c.card.querySelector(".big img"));
  let now = -1, at = 0, go = 0, seen = false, film = null, wait = 0, redraw = () => {};
  /* A browser from before 2024 does not know (scripting:enabled). There the projects stand below each other. */
  if (!wide.matches && !row.matches) return { to: i => cards[i].card.scrollIntoView({ behavior: "instant" }) };
  strip.hidden = false;

  const step = () => (part.offsetHeight - pin.offsetHeight) / (cards.length - 1), pitch = () => cards[1].card.offsetLeft - cards[0].card.offsetLeft;
  function show(i) {
    if (i === now) return;
    now = i;
    cards.forEach(({ card }, n) => card.classList.toggle("now", n === i));
    picks.forEach((b, n) => n === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
    warm();
    play(); redraw();
  }
  /* The picture that shows and the ones on both sides are fetched first. That starts when the section is about to be seen. */
  let close = false;
  function warm() { if (close) for (const n of [now, now + 1, now - 1]) cards[n]?.card.classList.add("near"); }
  near(part, () => { close = true; warm(); }, "900px");
  /* Goes to a project: a place on the page, or a place in the row */
  function to(i) {
    if (wide.matches) scrollTo({ top: part.getBoundingClientRect().top + scrollY + step() * i, behavior: "instant" });
    else list.scrollTo({ left: pitch() * i, behavior: still() ? "instant" : "smooth" });
    if (wide.matches) show(i);
  }
  const last = cards.length - 1, closest = n => Math.max(0, Math.min(last, Math.round(n)));
  list.addEventListener("scroll", () => { if (!wide.matches) show(closest(list.scrollLeft / pitch())); }, { passive: true });
  picks.forEach((b, i) => b.onclick = () => to(i));
  /* With the keyboard: the project whose link has the focus is the one that shows */
  list.addEventListener("focusin", e => { const i = cards.findIndex(c => c.card.contains(e.target)); if (i >= 0 && i !== now) to(i); });

  /* The moving picture is behind all the projects, or inside the one in the middle of the row */
  const place = () => { if (wide.matches) { if (canvas.parentNode !== pin) pin.insertBefore(canvas, list); } else if (now >= 0 && canvas.parentNode !== cards[now].card) { canvas.classList.remove("on"); cards[now].card.append(canvas); } };
  const fit = () => { if (!wide.matches) { list.scrollLeft = pitch() * Math.max(0, now); show(Math.max(0, now)); } place(); redraw(); };
  wide.addEventListener("change", fit);

  /* ---------- The replays ---------- */
  const reels = new Map();
  async function reel(i) {
    const [file, make, end] = films[cards[i].id], module = await import(`./${file}.js${search}`), el = document.createElement("canvas");
    el.className = "act"; el.setAttribute("aria-hidden", "true"); cards[i].card.append(el);
    const f = module[make](el), stop = end === undefined ? f.length : f.stops[end], r = { el, t: 0, stop, on: false };
    let drawn = null;
    r.redraw = animate(el, (time, gap) => {
      if (film !== r || !r.on) return;
      if (!still()) r.t = Math.min(stop, r.t + gap / 1000 * 1.5);
      const { clientWidth: w, clientHeight: h } = el, key = [r.t, w, h].join(); if (key === drawn && r.t >= stop) return; drawn = key;
      const upright = h > w; f.film.side = upright ? 0 : .15; f.film.drop = upright ? -.13 : -.02;
      f.draw(time, f.state(r.t));
      if (!el.classList.contains("on")) el.classList.add("on");
    });
    return r;
  }
  /* The picture shows the end of the replay. After a moment the replay starts over it. */
  function play() {
    clearTimeout(wait); if (film) { film.on = false; film.el.classList.remove("on"); film = null; }
    const mine = now; if (!live || !films[cards[mine]?.id]) return;
    wait = setTimeout(async () => {
      if (!seen || still()) return;
      if (!reels.has(mine)) reels.set(mine, reel(mine));
      const r = await reels.get(mine); if (now !== mine || !seen) return;
      film = r; r.t = 0; r.on = true; r.redraw();
    }, 1300);
  }

  /* The other pictures follow when the section has been in view for a moment */
  near(part, () => setTimeout(() => cards.forEach(({ card }) => card.classList.add("near")), 2500), "0px");

  /* ---------- The moving pictures ---------- */
  if (live) {
    new IntersectionObserver(([e]) => { const was = seen; seen = e.intersectionRatio > .45; if (seen !== was) seen ? play() : clearTimeout(wait); }, { threshold: [0, .45, .5] }).observe(pin);
    near(part, async () => {
      const [{ createPoster }, { paths }] = await Promise.all([load("poster"), load("paths")]);
      const shot = i => cards[i] && { image: images[i], paths: films[cards[i].id] ? flat : paths[cards[i].id] };
      const pick = () => now < 0 || film?.t > 1.5 ? null : { ...shot(now), ...wide.matches ? { next: [shot(now + 1), shot(now - 1)] } : { alone: true } };
      redraw = await stage("tour", canvas => createPoster(canvas, pick, () => { place(); redraw(); }), gap => ({ go: go = toward(go, wide.matches ? Math.max(0, Math.min(1, at - now + .5)) * .22 : 0, .12, gap) }), .30) ?? redraw;
      place();
    }, "900px");
    /* In the row, the moving picture follows when a card has come to rest */
    let rest = 0;
    list.addEventListener("scroll", () => { if (!wide.matches) { clearTimeout(rest); rest = setTimeout(() => { place(); redraw(); }, 160); } }, { passive: true });
  }

  /* ---------- From page to page ----------
     The picture is the same on the page of the project, so it stays where it is while the page around it changes */
  const carry = i => cards.forEach(({ card }, n) => card.querySelector(".big").style.viewTransitionName = n === i ? "picture" : "");
  const index = address => cards.findIndex(c => address && c.link.href === address.split("#")[0]);
  addEventListener("pageswap", e => { if (e.viewTransition) carry(index(e.activation?.entry?.url)); });
  addEventListener("pagereveal", async e => {
    if (!e.viewTransition) return carry(-1);
    carry(index(globalThis.navigation?.activation?.from?.url));
    await e.viewTransition.finished.catch(() => {}); carry(-1);
  });
  onScroll(() => {
    if (!wide.matches) return;
    at = -part.getBoundingClientRect().top / step();
    /* A little past the middle, so it never flickers between two */
    if (now < 0 || Math.abs(at - now) > .56) show(closest(at));
  });
  /* The browser brings back the place on the page, but not the place in the row. The visitor may come from the page of a project. */
  if (!wide.matches) { const from = Math.max(0, index(globalThis.navigation?.activation?.from?.url)); list.scrollLeft = pitch() * from; show(from); }
  return { to, get now() { return now; } };
}
