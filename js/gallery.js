/* The project cards on the homepage: the filter, and the picture that carries over to the page of a project */
const ease = "cubic-bezier(.2,.8,.2,1)";

export function createGallery(cards, calm) {
  const list = document.getElementById("gallery"), box = document.getElementById("kinds"), say = document.getElementById("kinds-say"), buttons = [...box.children];
  let kind = "", turn = 0;

  const place = () => { list.dataset.view = kind; for (const { card } of cards) card.hidden = !!kind && card.dataset.kind !== kind; };
  async function show(next, quiet) {
    if (next === kind) return;
    kind = next;
    const mine = ++turn;
    for (const b of buttons) b.setAttribute("aria-pressed", b.dataset.show === kind);
    /* Kept with this step of the browser history, so the back button returns to the same view. Nothing is saved on the device. */
    if (!quiet) history.replaceState({ ...history.state, kind }, "");
    const seen = cards.filter(c => !c.card.hidden), leaving = seen.filter(c => kind && c.card.dataset.kind !== kind);
    if (!quiet) { const n = cards.filter(c => !kind || c.card.dataset.kind === kind).length; say.textContent = `${n} ${n === 1 ? "project" : "projects"} shown`; }
    if (quiet || calm.matches) return place();
    /* The cards that go fade first. Then the ones that stay move to their new place, and the page closes up below them. */
    await Promise.all(leaving.map(c => c.card.animate({ opacity: [1, 0] }, { duration: 130, fill: "forwards" }).finished.catch(() => {})));
    if (mine !== turn) return;
    const from = new Map(seen.map(c => [c, c.card.getBoundingClientRect()])), tall = list.offsetHeight;
    place();
    for (const { card } of cards) card.getAnimations().forEach(a => a.cancel());
    for (const c of cards) {
      if (c.card.hidden) continue;
      const was = from.get(c), now = c.card.getBoundingClientRect();
      if (was && !leaving.includes(c)) c.card.animate({ transform: [`translate(${was.left - now.left}px,${was.top - now.top}px)`, "none"] }, { duration: 420, easing: ease });
      else c.card.animate({ opacity: [0, 1], transform: ["scale(.985)", "none"] }, { duration: 360, easing: ease });
    }
    list.animate({ height: [tall + "px", list.offsetHeight + "px"] }, { duration: 420, easing: ease });
  }
  for (const b of buttons) b.onclick = () => show(b.dataset.show);
  box.hidden = false;
  if (buttons.some(b => b.dataset.show === history.state?.kind)) show(history.state.kind, true);

  /* The picture of the picked card moves into place on the next page, where the browser can do that */
  const carry = (card, on) => { const p = card?.querySelector(on ? ".whole.live .act, .pic:not(.whole.live) .in img:last-of-type" : "[style*=view-transition-name]"); if (p) p.style.viewTransitionName = on ? "picture" : ""; };
  addEventListener("pageswap", e => { if (e.viewTransition) carry(cards.find(c => c.link.href === e.activation?.entry?.url)?.card, true); });
  addEventListener("pagereveal", async e => {
    for (const c of cards) carry(c.card, false);
    if (!e.viewTransition) return;
    const from = globalThis.navigation?.activation?.from?.url, card = from && cards.find(c => c.link.href === from.split("#")[0])?.card;
    carry(card, true);
    await e.viewTransition.finished.catch(() => {}); carry(card, false);
  });
}
