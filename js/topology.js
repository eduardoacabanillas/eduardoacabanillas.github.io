/* The skills map: eight areas around a core. Picking an area opens its skills on the right.
   It is built from the list in index.html (#skill-list), so that list is the only place to edit skills. */
const make = (tag, cls, text = "") => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };
const short = s => s.replace(" (foundational)", "").replace("NIST Cybersecurity Framework (CSF)", "NIST Cybersecurity Framework");
/* Where the areas sit, in percent of the left side. Order: the same as the list. */
const seats = [[46, 10], [76, 21], [87, 50], [76, 79], [46, 90], [16, 79], [7, 50], [16, 21]];

/* places: the text and the address of what a skill was used in. icon(name): draws the icon for an area or a skill (js/icons.js). still(): true when nothing should move. */
export function createMap(list, places, still, icon) {
  const areas = [...list.children].map(li => ({ id: li.dataset.id, name: li.querySelector("h3").textContent, skills: [...li.querySelectorAll("ul li")].map(s => ({ name: s.textContent, about: s.dataset.about, uses: s.dataset.in.split(" ").filter(Boolean) })) }));
  const el = make("div", "map"), board = make("div", "board"), canvas = make("canvas"), hubs = make("div", "hubs"), rack = make("ul", "rack"), core = make("div", "core");
  const pen = canvas.getContext("2d");
  canvas.setAttribute("aria-hidden", "true"); core.setAttribute("aria-hidden", "true");
  core.append(document.querySelector(".brand svg").cloneNode(true));
  hubs.setAttribute("role", "tablist"); hubs.setAttribute("aria-label", "Skill areas");
  const panel = make("div", "panel"); panel.id = "skill-panel"; panel.setAttribute("role", "tabpanel"); panel.tabIndex = -1; panel.append(rack);
  hubs.append(core); board.append(canvas, hubs, panel); el.append(board);

  areas.forEach((a, i) => {
    const b = a.b = make("button", "hub"); b.type = "button"; b.id = "area-" + a.id; b.setAttribute("role", "tab"); b.setAttribute("aria-controls", panel.id);
    b.append(icon(a.id), make("span", "", a.name)); hubs.append(b);
    b.onclick = () => pick(i);
  });
  /* Two areas are linked when both were used in the same project */
  const pairs = [];
  areas.forEach((a, i) => areas.forEach((b, j) => { if (j > i && a.skills.some(s => s.uses.some(u => !["experience", "certifications"].includes(u) && b.skills.some(t => t.uses.includes(u))))) pairs.push([i, j]); }));

  let open = -1, over = -1, opened = -9, born = 0, now = 0, W = 0, H = 0, mid = [0, 0], rows = [];
  const change = () => el.dispatchEvent(new Event("change"));
  function pick(i, quiet) {
    if (i === open) return;
    open = i; opened = quiet ? -9 : now;
    areas.forEach((a, n) => { a.b.setAttribute("aria-selected", n === i); a.b.tabIndex = n === i ? 0 : -1; });
    const a = areas[i]; panel.setAttribute("aria-labelledby", a.b.id);
    rack.replaceChildren(...a.skills.map((s, n) => {
      const li = make("li"), text = make("div"), to = make("div", "to");
      text.append(make("b", "", short(s.name)));
      if (s.about) text.append(make("p", "", s.about));
      for (const u of s.uses) { const l = make("a", "", places[u][0]); l.href = places[u][1]; to.append(l); }
      li.append(icon(s.name), text, to);
      if (!quiet && !still()) li.animate([{ opacity: 0, transform: "translateX(-26px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: 90 + n * 45, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
      return li;
    }));
    measure(); change();
  }
  hubs.addEventListener("keydown", e => {
    const to = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -open, End: 7 - open }[e.key];
    if (to === undefined) return;
    e.preventDefault(); pick((open + to + 8) % 8); areas[open].b.focus();
  });
  hubs.addEventListener("pointerover", e => { over = areas.findIndex(a => a.b === e.target.closest?.(".hub")); change(); });
  hubs.addEventListener("pointerleave", () => { over = -1; change(); });

  function measure() {
    W = board.clientWidth; H = board.clientHeight;
    const base = canvas.getBoundingClientRect(), at = r => [r.left - base.left + r.width / 2, r.top - base.top + r.height / 2];
    mid = at(core.getBoundingClientRect());
    for (const a of areas) a.at = at(a.b.firstChild.getBoundingClientRect());
    /* Measured from the layout, not from the moving rows */
    const top = rack.getBoundingClientRect();
    rows = [...rack.children].map(li => [top.left - base.left + li.offsetLeft, top.top - base.top + li.offsetTop + (board.dataset.mode === "phone" ? 31 : li.offsetHeight / 2)]);
  }

  const BLUE = "59,130,246", ICE = "125,211,252", STEEL = "74,110,165";
  /* A line with rounded corners through a few points, and the place a part of the way along it */
  function route(points, r) {
    const p = new Path2D(); p.moveTo(...points[0]);
    for (let i = 1; i < points.length - 1; i++) p.arcTo(...points[i], ...points[i + 1], r);
    p.lineTo(...points.at(-1));
    const long = points.slice(1).map((q, i) => Math.hypot(q[0] - points[i][0], q[1] - points[i][1])), all = long.reduce((a, b) => a + b, 0);
    return { p, all, at(t) { let d = t * all; for (let i = 0; i < long.length; i++) { if (d <= long[i] || i === long.length - 1) { const f = long[i] ? d / long[i] : 0; return points[i].map((v, k) => v + (points[i + 1][k] - v) * f); } d -= long[i]; } } };
  }
  function light(line, t, strength) {
    for (let k = 0; k < 8; k++) {
      const q = t - k * 7 / line.all; if (q < 0 || q > 1) continue;
      pen.fillStyle = `rgba(${k ? ICE : "226,232,240"},${(1 - k / 8) ** 1.5 * strength})`; pen.beginPath(); pen.arc(...line.at(q), k ? 1.7 - k * .12 : 2, 0, 7); pen.fill();
    }
  }
  function draw(time) {
    now = time;
    const sharp = Math.min(devicePixelRatio, 2);
    if (!W) return;
    if (canvas.width !== Math.round(W * sharp) || canvas.height !== Math.round(H * sharp)) { canvas.width = Math.round(W * sharp); canvas.height = Math.round(H * sharp); }
    pen.setTransform(sharp, 0, 0, sharp, 0, 0); pen.clearRect(0, 0, W, H);
    born ||= time;
    const grow = still() ? 1 : Math.min(1, (time - born) / 1.2), quick = still() ? 1 : Math.max(0, Math.min(1, (time - opened) / .6)), small = board.dataset.mode === "phone", beside = board.dataset.mode === "wide";
    /* Areas that share a project */
    if (!small) for (const [i, j] of pairs) {
      const a = areas[i].at, b = areas[j].at, near = [i, j].includes(over < 0 ? open : over), bend = .22;
      pen.strokeStyle = `rgba(${near ? BLUE : STEEL},${(near ? .55 : .2) * grow})`; pen.lineWidth = 1; pen.setLineDash([2, 6]); pen.beginPath(); pen.moveTo(...a);
      pen.quadraticCurveTo((a[0] + b[0]) / 2 + (mid[0] - (a[0] + b[0]) / 2) * bend, (a[1] + b[1]) / 2 + (mid[1] - (a[1] + b[1]) / 2) * bend, ...b); pen.stroke(); pen.setLineDash([]);
    }
    areas.forEach((a, i) => {
      const on = i === open, hot = on || i === over, d = Math.hypot(a.at[0] - mid[0], a.at[1] - mid[1]) || 1, end = [mid[0] + (a.at[0] - mid[0]) * grow, mid[1] + (a.at[1] - mid[1]) * grow];
      if (!small) {
        const line = route([mid, end], 0);
        pen.strokeStyle = `rgba(${hot ? ICE : BLUE},${hot ? .9 : .5})`; pen.lineWidth = hot ? 1.6 : 1; pen.stroke(line.p);
        if (grow === 1 && !still()) { const t = (time * (on ? .55 : .3) * 200 / d + i * .37) % (on ? 1.6 : 4.5); if (t < 1.2) light(line, t, on ? .95 : .7); }
      }
      /* One small dot around the area for each of its skills. They leave when it opens. */
      if (!small) a.skills.forEach((s, n) => {
        const angle = -Math.PI / 2 + (n - (a.skills.length - 1) / 2) * .27, r = 45, away = on ? 1 - quick : 1;
        if (!away) return;
        pen.fillStyle = `rgba(${ICE},${.75 * away * grow})`; pen.beginPath(); pen.arc(a.at[0] + Math.cos(angle) * r, a.at[1] + Math.sin(angle) * r, 1.9, 0, 7); pen.fill();
      });
    });
    /* From the open area to its skills */
    const from = areas[open]?.at;
    if (from && rows.length) {
      const bus = rows[0][0] - (beside ? 34 : 22);
      /* The top and right areas have a clear way to the list. The others go through the core and out between two areas. */
      const gap = (areas[1].at[1] + 62 + areas[2].at[1] - 48) / 2, far = Math.max(bus - 26, from[0] + 30);
      const way = open < 4 ? [from, [far, from[1]], [bus, from[1]]] : [from, mid, [mid[0] + mid[1] - gap, gap], [bus, gap]];
      rows.forEach(([x, y], n) => {
        const stub = !beside ? [[bus, rows[0][1] - 40], [bus, y], [x, y]] : [...way, [bus, y], [x, y]];
        const line = route(stub, 10), part = Math.max(0, Math.min(1, quick * 1.5 - n * .05));
        pen.strokeStyle = `rgba(${BLUE},.75)`; pen.lineWidth = 1.2;
        if (part < 1) { pen.setLineDash([line.all * part, line.all]); pen.stroke(line.p); pen.setLineDash([]); } else pen.stroke(line.p);
        if (part === 1 && !still()) { const t = (time * 210 / line.all + n * .618) % 3.4; if (t < 1.2) light(line, t, .9); }
        pen.fillStyle = `rgba(${ICE},${part})`; pen.beginPath(); pen.arc(x - 5, y, 2.4, 0, 7); pen.fill();
      });
    }
  }
  function place() {
    const w = board.clientWidth; if (!w) return;
    const mode = w < 700 ? "phone" : w < 1000 ? "tall" : "wide"; board.dataset.mode = mode;
    areas.forEach((a, i) => { const [x, y] = seats[i]; a.b.style.left = mode === "phone" ? "" : x + "%"; a.b.style.top = mode === "phone" ? "" : y + "%"; });
    measure(); change();
  }
  new ResizeObserver(place).observe(board);
  return { el, draw, arrive() { born = 0; opened = now; }, start() { pick(0, true); place(); } };
}
