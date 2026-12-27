/* The projects: the filter, the steps that change the pictures, and the event with a fingerprint */
const make = (tag, cls, text = "") => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };

/* Show one kind of project. A link to a hidden project brings all of them back. */
export function filterProjects(box, say) {
  const all = [...document.querySelectorAll("#projects article")], buttons = [...box.children];
  const show = kind => {
    let n = 0;
    for (const a of all) { const off = !!kind && a.dataset.kind !== kind; a.classList.toggle("off", off); a.classList.toggle("first", !off && !n); if (!off) n++; }
    for (const b of buttons) b.setAttribute("aria-pressed", b.dataset.show === kind);
    say.textContent = `${n} ${n === 1 ? "project" : "projects"} shown`;
    dispatchEvent(new Event("resize"));
  };
  for (const b of buttons) b.onclick = () => show(b.dataset.show);
  const reveal = hash => { const a = hash.length > 1 && document.getElementById(hash.slice(1))?.closest("article.off"); if (a) show(""); };
  document.addEventListener("click", e => { const a = e.target.closest?.('a[href^="#"]'); if (a) reveal(a.hash); }, true);
  box.hidden = false;
  return reveal;
}

/* Turns the written steps of a case into buttons. The picked one opens, and the picture shows it. */
export function steps(article) {
  const list = article.querySelector(".beats"), stage = article.querySelector(".stage");
  if (!list || !stage) return;
  const items = [...list.children], buttons = items.map((li, i) => {
    const h = li.querySelector("h4, h5"), p = li.querySelector("p"), b = make("button", "", h.textContent), fold = make("div", "fold");
    b.type = "button"; b.onclick = () => pick(i); h.replaceChildren(b);
    if (p) { p.replaceWith(fold); fold.append(p); fold.id = `${article.id}-step-${i}`; b.setAttribute("aria-controls", fold.id); }
    return b;
  });
  /* In the wide layout of the phishing case and the incident response plan every step stays open, and the forensics steps have nothing to open.
     There the buttons only say which one is current. */
  const wide = matchMedia("(min-width:1001px)"), open = () => !list.querySelector("p") || article.matches(".long, .full") && wide.matches;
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
  new IntersectionObserver(all => stage.classList.toggle("live", all.at(-1).isIntersecting)).observe(stage);
}

/* A sample event with its real SHA-256 fingerprint, worked out in the browser. One square for each of the 256 bits. */
export function fingerprint(box) {
  if (!globalThis.crypto?.subtle) return;
  const first = "7:39 PM, chute 514 cleared, took 0.8 min";
  const label = make("label", "", "Sample event"), input = make("input"), bits = make("div", "bits"), verdict = make("div", "verdict"), text = make("span"), undo = make("button", "", "Restore");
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
    text.textContent = changed ? `Record changed. ${changed} of 256 bits no longer match.` : "Fingerprint matches.";
    undo.hidden = !changed;
  };
  input.oninput = check; undo.onclick = () => { input.value = first; check(); input.focus(); };
  check();
}
