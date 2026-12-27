/* The project pages: the steps that change the pictures, and the event with a fingerprint */
const make = (tag, cls, text = "") => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };

const live = stage => new IntersectionObserver(all => stage.classList.toggle("live", all.at(-1).isIntersecting)).observe(stage);

/* The steps of a case that scroll past its picture. The picture shows the step in the middle of the screen.
   Each heading is a button that brings its step there. */
export function walk(box, onScroll, still) {
  const items = [...box.querySelectorAll(".beats li")], stage = box.querySelector(".stage"), small = matchMedia("(max-width:1000px)");
  let now = -1;
  const pick = i => { if (i === now) return; now = i; stage.dataset.on = i; items.forEach((li, n) => { li.classList.toggle("on", n === i); li.querySelector("button").setAttribute("aria-current", n === i ? "step" : "false"); }); };
  /* On a phone the picture covers the top of the screen, so the middle is lower */
  const middle = () => small.matches ? (Math.min(innerHeight * .6, stage.getBoundingClientRect().bottom) + innerHeight) / 2 : innerHeight * .54;
  const center = li => { const r = li.getBoundingClientRect(); return r.top + r.height / 2; };
  items.forEach((li, i) => {
    const h = li.querySelector("h3"), b = make("button", "", h.textContent);
    b.type = "button"; h.replaceChildren(b);
    b.onclick = () => scrollBy({ top: center(li) - middle(), behavior: still() ? "instant" : "smooth" });
  });
  onScroll(() => { const at = middle(), near = items.map(li => Math.abs(center(li) - at)); pick(near.indexOf(Math.min(...near))); });
  live(stage);
}

/* Turns the written steps of a case into buttons. The picked one opens, and the picture shows it. */
export function steps(box) {
  const list = box.querySelector(".beats"), stage = box.querySelector(".stage");
  const items = [...list.children], buttons = items.map((li, i) => {
    const h = li.querySelector("h3"), p = li.querySelector("p"), b = make("button", "", h.textContent), fold = make("div", "fold");
    b.type = "button"; b.onclick = () => pick(i); h.replaceChildren(b);
    if (p) { p.replaceWith(fold); fold.append(p); fold.id = `${box.id}-step-${i}`; b.setAttribute("aria-controls", fold.id); }
    return b;
  });
  /* In the wide layout of the phishing case and the incident response plan every step stays open.
     There the buttons only say which one is current. */
  const wide = matchMedia("(min-width:1001px)"), open = () => box.matches(".desk, .spread") && wide.matches;
  const pick = i => {
    stage.dataset.on = i;
    items.forEach((li, n) => {
      const b = buttons[n]; li.classList.toggle("on", n === i);
      if (open()) { b.removeAttribute("aria-expanded"); b.setAttribute("aria-current", n === i ? "step" : "false"); }
      else { b.removeAttribute("aria-current"); b.setAttribute("aria-expanded", n === i); }
    });
  };
  for (const part of stage.querySelectorAll("[data-step]")) part.onclick = () => pick(+part.dataset.step);
  wide.addEventListener("change", () => pick(+stage.dataset.on));
  pick(0);
  live(stage);
}

/* A sample event with its real SHA-256 fingerprint, worked out in the browser. One square for each of the 256 bits. */
export function fingerprint(box) {
  if (!globalThis.crypto?.subtle) return;
  const first = "7:39 PM, chute 514 cleared, took 0.8 min";
  const label = make("label", "", "Edit sample event"), input = make("input"), bits = make("div", "bits"), verdict = make("div", "verdict"), text = make("span"), undo = make("button", "", "Restore");
  input.type = "text"; input.value = first; input.maxLength = 80; input.spellcheck = false; input.autocomplete = "off"; label.append(input);
  bits.setAttribute("aria-hidden", "true"); text.setAttribute("role", "status"); undo.type = "button"; undo.hidden = true;
  const cells = Array.from({ length: 256 }, () => make("i")); bits.append(...cells); verdict.append(text, undo); box.append(label, bits, verdict);
  const print = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].flatMap(b => Array.from({ length: 8 }, (_, i) => b >> 7 - i & 1));
  let kept = null, turn = 0;
  const check = async () => {
    const mine = ++turn, now = await print(input.value);
    if (mine !== turn) return;
    kept ??= now;
    let changed = 0;
    now.forEach((b, i) => { const odd = b !== kept[i]; if (odd) changed++; cells[i].className = odd ? "new" : b ? "one" : ""; });
    text.textContent = changed ? `Integrity check failed: ${changed} of 256 bits changed.` : "SHA-256 hash verified.";
    undo.hidden = !changed;
  };
  input.oninput = check; undo.onclick = () => { input.value = first; check(); input.focus(); };
  check();
}
