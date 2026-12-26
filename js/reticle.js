/* Four corner marks that lock on to whatever the pointer is over.
   The normal pointer stays, and the marks never catch clicks. */
const targets = "a, button, summary, input";
export function createReticle() {
  const el = document.createElement("div");
  el.className = "reticle"; el.setAttribute("aria-hidden", "true");
  el.append(...Array.from({ length: 4 }, () => document.createElement("i")));
  document.body.append(el);
  let on = null, frame = 0;
  const place = () => {
    frame = 0;
    if (!on?.isConnected) return hide();
    const r = on.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > innerHeight) return hide();
    Object.assign(el.style, { transform: `translate(${r.left - 5}px,${r.top - 5}px)`, width: r.width + 10 + "px", height: r.height + 10 + "px" });
  };
  const hide = () => { on = null; el.classList.remove("on"); };
  document.addEventListener("pointerover", e => {
    if (e.pointerType !== "mouse") return hide();
    const next = e.target.closest?.(targets);
    if (next === on) return;
    if (!next) return hide();
    /* Start from the pointer when nothing was marked before */
    if (!on) { el.style.transition = "none"; Object.assign(el.style, { transform: `translate(${e.clientX - 14}px,${e.clientY - 14}px)`, width: "28px", height: "28px" }); el.offsetWidth; el.style.transition = ""; }
    on = next; el.classList.add("on"); place();
  });
  document.addEventListener("pointerleave", hide);
  document.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && on) { el.classList.remove("hit"); el.offsetWidth; el.classList.add("hit"); } });
  addEventListener("scroll", () => { if (on) frame = frame || requestAnimationFrame(place); }, { passive: true, capture: true });
}
