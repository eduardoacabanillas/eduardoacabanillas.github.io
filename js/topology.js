/* The skills map. It is built from the list in index.html (#skill-list), so that list is the only place to edit skills.
   Each area holds its own position first and then one for each skill, in percent, in the same order as the list. The very first position is the middle.
   The positions were worked out ahead of time so that no two labels touch. */
const places = {
  wide: [[50,50],[[70,64.7],[84.1,55.7],[88,61.5],[85.2,67.4],[85.5,73.2],[83.1,79.1],[79.4,84.9],[82.4,91.1]],[[73.4,41.3],[82.4,26.4],[86,32.3],[88.3,38.1],[89.9,44],[89.2,49.8]],[[61.9,27.8],[52,15.4],[56.4,9.4],[62.6,3.4],[66.7,14.7],[70.6,8.8],[76.1,14.7],[75.5,20.6]],[[28.1,56.9],[17.9,69.6],[14.4,64.1],[11.7,58.6],[10.5,53.1]],[[26.5,34.5],[14,47.6],[11.6,42.1],[9.2,36.6],[11.6,31.1],[12.8,20.2],[16,8.3],[15.3,25.6],[17.1,3.4],[20.9,14.6]],[[60.2,78.3],[70.6,90.8],[70.4,96.6],[62.2,96.6],[54.3,96.6]],[[40.3,22.6],[30,8.7],[34.9,3.4],[46.1,3.4]],[[37.5,67.9],[46.3,85.5],[43.1,96.6],[37.2,91.7],[29.3,96.6],[29.7,86.2],[26,80.6],[23.8,75.1]]],
  tall: [[50,50],[[59.2,24.7],[53.1,12.4],[57,1.9],[61.8,8.9],[67,5.4],[72.6,15.8],[78.1,19.3],[80.8,22.8]],[[40.1,35.7],[18.3,44],[14.6,38.4],[14.4,32.9],[16.4,27.9],[23.6,23.7]],[[24.8,67.3],[36,81.9],[34.4,88.8],[26.1,85.4],[17.1,88.8],[11,81.9],[13.8,78.4],[11.1,74.9]],[[74.5,60.2],[82.9,55.4],[88,64.3],[87.1,68],[85,71.5]],[[55.6,70.8],[78.1,74.9],[73.9,78.4],[79.1,81.9],[71.6,85.4],[64.6,88.8],[57.5,81.9],[58.2,92.3],[51.2,85.4],[52.3,95.8]],[[39.1,26.8],[16.6,18.9],[24.6,15.4],[32,12],[41,8.5]],[[21.6,58.4],[10.9,71.5],[7.8,63.1],[8.8,50.2]],[[76.4,44.3],[85,26.3],[88.9,29.7],[84.5,33.2],[87.4,36.7],[87.1,40.2],[83.9,48.5],[87.4,51.9]]]
};
const short = s => s.replace(" (foundational)", "").replace("NIST Cybersecurity Framework (CSF)", "NIST CSF").replace("Multifactor authentication (MFA)", "Multifactor sign-in (MFA)").replace("Role-based access control (RBAC)", "Role-based access");
const make = (tag, cls, text = "") => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };

export function createMap(list, titles, still) {
  const areas = [...list.children].map(li => ({ id: li.dataset.id, name: li.querySelector("h3").textContent, links: [...li.querySelectorAll("p a")], skills: [...li.querySelectorAll("ul li")].map(s => ({ name: s.textContent, about: s.dataset.about, uses: s.dataset.in.split(" ").filter(Boolean) })) }));
  const el = make("div", "map"), filter = make("div", "filter"), board = make("div", "board"), canvas = make("canvas"), card = make("div", "card");
  const pen = canvas.getContext("2d");
  filter.setAttribute("role", "group"); filter.setAttribute("aria-label", "Show one area");
  board.setAttribute("role", "group"); board.setAttribute("aria-label", "Skills map. Use the arrow keys to move between skills.");
  canvas.setAttribute("aria-hidden", "true");
  card.id = "skill-card"; card.hidden = true;
  const count = areas.reduce((n, a) => n + a.skills.length, 0);
  const core = make("p", "core"); core.append(make("b", "", String(count)), " skills");
  board.append(canvas, core);
  el.append(filter, board);

  /* Every node: its button, its area, and what it hangs from */
  const nodes = [];
  areas.forEach((a, i) => {
    const add = (label, cls, data) => {
      const b = make("button", cls, label); b.type = "button"; b.tabIndex = -1;
      const n = { b, area: i, x: 0, y: 0, glow: 0, ...data }; nodes.push(n); board.append(b); return n;
    };
    const hub = a.hub = add(a.name, "hub", { slot: 0 });
    a.skills.forEach((s, j) => add(short(s.name), "leaf", { skill: s, from: hub, slot: j + 1 }));
  });
  nodes[0].b.tabIndex = 0;

  let mode = "", only = -1, open = null, hover = null, born = 0, W = 0, H = 0, leaving = 0;

  const chips = ["All", ...areas.map(a => a.name)].map((t, i) => {
    const b = make("button", "", t); b.type = "button"; b.onclick = () => pick(i - 1); filter.append(b); return b;
  });
  function pick(i) {
    if (i < 0 && mode === "phone") i = 0;
    only = i; shut();
    chips.forEach((c, n) => c.setAttribute("aria-pressed", String(n === i + 1)));
    if (mode === "phone") place(true);
    const out = n => i >= 0 && n.area !== i;
    for (const n of nodes) n.b.classList.toggle("dim", out(n));
    const first = nodes.find(n => !out(n)); 
    for (const n of nodes) n.b.tabIndex = n === first ? 0 : -1;
    el.dispatchEvent(new Event("change"));
  }

  function place(again) {
    const w = board.clientWidth, now = w < 700 ? "phone" : w < 1180 ? "tall" : "wide";
    if (!w) return;
    const changed = now !== mode; mode = now; board.dataset.mode = mode;
    if (changed && mode === "phone" && only < 0) return pick(0);
    if (changed && mode !== "phone" && !again) for (const n of nodes) n.b.hidden = false;
    if (mode === "phone") {
      const a = areas[only];
      for (const n of nodes) { n.b.hidden = n.area !== only; n.b.style.left = n.b.style.top = ""; if (!n.b.hidden) { n.b.style.left = n.slot ? "44px" : "0px"; n.b.style.top = n.slot ? 14 + n.slot * 50 + "px" : "0px"; } }
      board.style.height = a.skills.length * 50 + 66 + "px";
    } else {
      board.style.height = "";
      const p = places[mode];
      core.style.left = p[0][0] + "%"; core.style.top = p[0][1] + "%";
      for (const n of nodes) { const [x, y] = p[n.area + 1][n.slot]; n.b.style.left = x + "%"; n.b.style.top = y + "%"; }
    }
    measure();
  }
  function measure() {
    W = board.clientWidth; H = board.clientHeight;
    for (const n of nodes) { const at = n.b, side = mode === "phone"; n.x = at.offsetLeft; n.y = at.offsetTop + (side ? at.offsetHeight / 2 : 0); if (side && !n.slot) n.x += 21; }
  }

  /* The card with details, placed next to its button so that Tab goes into it */
  function show(n, pinned) {
    clearTimeout(leaving);
    if (open?.n === n && open.pinned >= pinned) return;
    shut();
    open = { n, pinned }; hover = n;
    n.b.classList.add("on"); n.b.setAttribute("aria-expanded", "true"); n.b.setAttribute("aria-controls", card.id);
    const s = n.skill, a = areas[n.area], used = make("p", "used"), uses = s ? s.uses.map(u => ["#" + u, titles[u]]) : a.links.map(l => [l.hash, l.textContent]);
    card.replaceChildren(make("h3", "", s ? s.name : a.name), make("p", "", s ? s.about : `${a.skills.length} skills in this area.`));
    if (uses.length) { used.append(s ? "Used in: " : "Related work: "); uses.forEach(([h, t]) => { const l = make("a", "", t); l.href = h; used.append(l, " "); }); }
    else used.append("Listed on my résumé.");
    card.append(used); card.hidden = false; n.b.after(card);
    if (mode === "phone") {
      card.style.left = "44px"; card.style.top = n.b.offsetTop + n.b.offsetHeight + 8 + "px"; card.dataset.side = "below";
      board.style.minHeight = card.offsetTop + card.offsetHeight + 8 + "px"; H = board.clientHeight;
    } else {
      const high = n.y > H * .55, w = card.offsetWidth, x = Math.max(0, Math.min(W - w, n.x - w / 2));
      card.dataset.side = high ? "above" : "below";
      card.style.left = x + "px"; card.style.top = high ? n.y - n.b.offsetHeight / 2 - card.offsetHeight - 10 + "px" : n.y + n.b.offsetHeight / 2 + 10 + "px";
    }
    el.dispatchEvent(new Event("change"));
  }
  function shut() {
    if (!open) return;
    open.n.b.classList.remove("on"); open.n.b.removeAttribute("aria-expanded"); open.n.b.removeAttribute("aria-controls");
    open = hover = null; card.hidden = true; board.style.minHeight = "";
    el.dispatchEvent(new Event("change"));
  }
  const node = e => nodes.find(n => n.b === e.target.closest?.("button"));
  board.addEventListener("pointerover", e => {
    if (e.pointerType !== "mouse") return;
    if (card.contains(e.target)) return clearTimeout(leaving);
    const n = node(e);
    if (n && !open?.pinned) show(n, 0);
  });
  board.addEventListener("pointerout", e => { if (e.pointerType === "mouse" && open && !open.pinned) { clearTimeout(leaving); leaving = setTimeout(shut, 260); } });
  board.addEventListener("click", e => {
    const n = node(e);
    if (!n) return card.contains(e.target) || shut();
    const again = open?.n === n && open.pinned;
    if (again) return shut();
    if (!n.skill && mode !== "phone") pick(only === n.area ? -1 : n.area);
    show(n, 1);
  });
  board.addEventListener("focusin", e => { const n = node(e); if (n) { for (const m of nodes) m.b.tabIndex = m === n ? 0 : -1; if (n.b.matches(":focus-visible")) show(n, 1); } });
  board.addEventListener("focusout", e => { if (open && !board.contains(e.relatedTarget)) shut(); });
  board.addEventListener("keydown", e => {
    if (e.key === "Escape" && open) { const b = open.n.b; e.stopPropagation(); shut(); if (card.contains(document.activeElement)) b.focus(); return; }
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], n = node(e);
    if (!way || !n) return;
    e.preventDefault();
    /* The closest one in that direction */
    let best = null, least = 1e9;
    for (const m of nodes) {
      if (m === n || m.b.hidden || m.b.classList.contains("dim")) continue;
      const dx = m.x - n.x, dy = m.y - n.y, along = dx * way[0] + dy * way[1], off = Math.abs(dx * way[1]) + Math.abs(dy * way[0]);
      if (along > 4 && along + off * 2.2 < least && off < along * 3) { least = along + off * 2.2; best = m; }
    }
    best?.b.focus();
  });

  const EM = "70,228,181", CY = "56,189,248";
  function draw(time) {
    const sharp = Math.min(devicePixelRatio, 2);
    if (!W) return;
    if (canvas.width !== Math.round(W * sharp) || canvas.height !== Math.round(H * sharp)) { canvas.width = Math.round(W * sharp); canvas.height = Math.round(H * sharp); }
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    pen.clearRect(0, 0, W, H);
    if (!born) born = time;
    const grow = still() ? 1 : Math.min(1, (time - born) / 1.4), cx = core.offsetLeft, cy = core.offsetTop;
    if (mode !== "phone") {
      for (const [r, a] of [[64, .5], [92, .22], [130, .10]]) { pen.strokeStyle = `rgba(${EM},${a})`; pen.lineWidth = 1; pen.setLineDash(r === 92 ? [2, 7] : []); pen.lineDashOffset = -time * 8; pen.beginPath(); pen.arc(cx, cy, r, 0, 7); pen.stroke(); }
      pen.setLineDash([]);
      /* A slow sweep around the middle */
      const a = time * .5, g = pen.createConicGradient ? pen.createConicGradient(a, cx, cy) : null;
      if (g) { g.addColorStop(0, `rgba(${EM},0)`); g.addColorStop(.82, `rgba(${EM},0)`); g.addColorStop(1, `rgba(${EM},.20)`); pen.fillStyle = g; pen.beginPath(); pen.arc(cx, cy, 92, 0, 7); pen.fill(); }
    }
    nodes.forEach((n, i) => {
      if (n.b.hidden) return;
      const near = hover && (hover === n || hover === n.from || (n.skill ? false : hover.from === n)), off = only >= 0 && n.area !== only || hover && !near;
      n.glow += ((near ? 1 : off ? -.75 : 0) - n.glow) * (still() ? 1 : .12);
      let sx, sy, mx, my;
      if (mode === "phone") {
        if (!n.from) return;
        sx = 20; sy = 40; mx = 20; my = n.y;
      } else {
        sx = n.from ? n.from.x : cx; sy = n.from ? n.from.y : cy;
        const dx = n.x - sx, dy = n.y - sy, bend = (i % 2 ? 1 : -1) * .10;
        mx = sx + dx / 2 - dy * bend; my = sy + dy / 2 + dx * bend;
      }
      const at = t => [(1 - t) ** 2 * sx + 2 * (1 - t) * t * mx + t * t * n.x, (1 - t) ** 2 * sy + 2 * (1 - t) * t * my + t * t * n.y];
      const far = Math.max(0, Math.min(1, n.from ? grow * 2 - 1 : grow * 2)), power = (n.from ? .34 : .5) * (1 + n.glow * 1.1), color = n.from ? CY : EM;
      if (!far) return;
      pen.strokeStyle = `rgba(${color},${Math.max(.05, power)})`; pen.lineWidth = n.glow > .4 ? 1.8 : 1.1;
      pen.beginPath(); pen.moveTo(sx, sy);
      if (far === 1) pen.quadraticCurveTo(mx, my, n.x, n.y); else for (let t = .05; t <= far; t += .05) pen.lineTo(...at(t));
      pen.stroke();
      if (far < 1 || still()) return;
      /* A pulse of light moving out along the line */
      const t = (time * (n.from ? .22 : .30) + i * .377) % (near ? 1 : 2.4);
      if (t < 1) for (let k = 0; k < 7; k++) {
        const q = t - k * .018; if (q < 0) break;
        pen.fillStyle = `rgba(${k ? color : "225,255,246"},${(1 - k / 7) * (off ? .15 : .95)})`;
        pen.beginPath(); pen.arc(...at(q), k ? 1.7 - k * .12 : 2.1, 0, 7); pen.fill();
      }
    });
  }
  function arrive() {
    if (still() || mode === "phone") return;
    const cx = core.offsetLeft, cy = core.offsetTop;
    for (const n of nodes) n.b.animate([{ opacity: 0, transform: `translate(${((n.from?.x ?? cx) - n.x) * .8}px,${((n.from?.y ?? cy) - n.y) * .8}px) scale(.6)` }, { opacity: 1, transform: "none" }], { duration: n.from ? 700 : 600, delay: n.from ? 480 + n.slot * 25 : 0, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
  }
  chips[0].classList.add("all");
  new ResizeObserver(() => { if (board.clientWidth !== W || !mode) { place(); shut(); el.dispatchEvent(new Event("change")); } }).observe(board);
  return { el, draw, arrive, start() { place(); if (mode !== "phone") pick(-1); } };
}
