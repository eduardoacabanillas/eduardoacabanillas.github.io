/* The pictures on the project cards come alive, one at a time. Each one plays a short scene from its own project:
   four are drawn over the picture of the card, three are the replays from the project pages, and the first one points at parts of a real screenshot.
   Without this file every card shows its picture. */
const search = new URL(import.meta.url).search;
const { clamp, blend, ease, studio, ice, blue, deep, red, pale } = await import("./film.js" + search);

/* ---------- Tools for drawing over a picture. All places are in parts of its width: 1000 is the whole width. ---------- */
const parse = d => d.split("M").filter(Boolean).map(part => part.split("L").map(p => p.trim().split(" ").map(Number)));
/* A line that knows its length. part(a, b): the piece between two fractions. at(k): the point at a fraction. */
function cable(points) {
  const sums = [0]; points.forEach((p, i) => { if (i) sums.push(sums[i - 1] + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1])); });
  const all = sums.at(-1) || 1;
  const at = k => { const d = clamp(k) * all, i = Math.max(1, sums.findIndex(s => s >= d)), q = (d - sums[i - 1]) / (sums[i] - sums[i - 1] || 1); return [blend(points[i - 1][0], points[i][0], q), blend(points[i - 1][1], points[i][1], q)]; };
  return { at, part: (a, b) => [at(a), ...points.filter((_, i) => sums[i] > a * all && sums[i] < b * all), at(b)] };
}
const join = lines => cable(lines.flat());
const back = points => [...points].reverse();

/* ---------- Network: allowed traffic crosses the zones, and a request from the guest network is denied ---------- */
function network(s, lines) {
  const [office, guests, , vault] = lines.slice(8).map(l => l[0]);
  const zones = [[[100, 329], [270, 329], [236, 435], [52, 435]], [[312, 328], [480, 328], [473, 435], [289, 435]], [[524, 329], [687, 329], [711, 435], [527, 435]], [[734, 329], [898, 329], [949, 435], [766, 435]]];
  const drawn = lines.map(l => cable(l[0]));
  const ask = join([back(office), [[364, 269], [472, 249.600], [528, 249.600], [596, 269], [598, 283], [600, 329]]]), save = join([[[600, 329], [598, 283], [596, 269], [616, 252], [635, 269]], vault]);
  const guest = join([back(guests), [[404, 250], [527, 250], [598, 250], [634, 262]]]);
  return { length: 10, draw({ path, light, dot, shape }, t, time, at) {
    drawn.forEach((l, i) => { const k = ease((t - i * .080) / 1.100); if (k > 0) path(l.part(0, k).map(at), 1.600, .75, "#4d8df6", true); });
    const ride = (line, from, long, color = ice) => { const k = (t - from) / long; if (k < 0 || k > 1) return; path(line.part(Math.max(0, ease(k) - .16), ease(k)).map(at), 2.600, .9, color, true); const p = at(line.at(ease(k))); light(p, 16, .9, color); dot(p, 2.600, 1, color === red ? pale : "#ffffff"); };
    const zone = (n, k, color) => shape(zones[n].map(at), color, .14 * k, color, .95 * k, 2);
    const seen = (from, to = 99) => ease((t - from) / .5) * (1 - ease((t - to) / .8));
    zone(0, seen(1.200, 5.400) * .8, ice); zone(2, seen(3, 6) * .9, ice); zone(3, seen(4.600, 6.400) * .9, ice);
    ride(ask, 1.500, 1.700); ride(save, 3.200, 1.600);
    /* Denied: the request stops in front of the databases */
    const no = seen(7.300, 9.600), stop = guest.at(1);
    zone(1, seen(5.200), t > 7.200 ? red : ice); ride(guest, 5.600, 1.800, red);
    if (no > 0) { light(at(stop), 34, no); path([at([stop[0] - 13, stop[1] + 9]), at([stop[0] + 15, stop[1] - 9])], 4, no, red, true); const q = clamp((t - 7.300) / 1); path(Array.from({ length: 33 }, (_, i) => at([stop[0] + Math.cos(i / 32 * 6.2832) * q * 54, stop[1] + Math.sin(i / 32 * 6.2832) * q * 24])), 1.500, 1 - q, red); }
    zone(3, seen(7.300), ice);
  } };
}

/* ---------- Governance: the eight risks move from their current rating to the projected one, as on the project page ---------- */
function governance() {
  const tile = [112.203, -28.657, 305.787, -45.524, -63.437, 726.632, -.004, .04857], pad = (x, y) => { const w = tile[6] * x + tile[7] * y + 1; return [(tile[0] * x + tile[1] * y + tile[2]) / w, (tile[3] * x + tile[4] * y + tile[5]) / w]; };
  /* from: the peg in the picture. to: the middle of the tile. cell: its likelihood and impact. */
  const risks = [[[706, 243], [497, 449], [2, 4], red], [[578, 300], [313, 424], [1, 5], red], [[766, 330], [550, 543], [2, 3], red], [[833, 424], [612, 648], [2, 2], "#fbbf24"], [[633, 383], [760, 591], [3, 2], "#fbbf24"], [[447, 357], [354, 506], [1, 4], "#fbbf24"], [[694, 478], [400, 602], [1, 3], ice], [[965, 373], [692, 484], [3, 3], red]]
    .map(([a, b, cell, color]) => ({ a: a.map(v => v / 1.4), b: b.map(v => v / 1.4), cell, color }));
  return { length: 10.500, draw({ path, light, dot, shape }, t, time, at) {
    risks.forEach(({ a, b, cell, color }, n) => {
      const from = .8 + n * .950, k = ease((t - from) / 1.200), up = ease((t - from + .4) / .4); if (up <= 0) return;
      const way = q => at([blend(a[0], b[0], q), blend(a[1], b[1], q) - Math.sin(Math.PI * q) * 62]), last = k >= 1 ? clamp((t - from - 1.200) / .7) : 0;
      if (k > 0) path(Array.from({ length: 25 }, (_, i) => way(i / 24 * k)), 2, blend(.95, .40, last), k < 1 ? color : "#6ea8fe", k < 1);
      light(at(a), 26, up * (1 - k) * .9, color);
      if (k > 0 && k < 1) { light(way(k), 20, 1, color); dot(way(k), 3.500, 1, "#ffffff"); }
      if (k >= 1) {
        const mid = pad(...cell), corners = [[-.38, .38], [.38, .38], [.38, -.38], [-.38, -.38]].map(([x, y]) => { const p = pad(cell[0] + x, cell[1] + y); return at([b[0] + p[0] - mid[0], b[1] + p[1] - mid[1]]); });
        shape(corners, ice, .12 + (1 - last) * .35, ice, .95, 1.800); light(at(b), 24, .5 + (1 - last) * .5, ice); dot(at(b), 3.200, 1, "#ffffff");
      }
    });
  } };
}

/* ---------- Defender: malware runs on one endpoint, the endpoint is cut off, then scanned ---------- */
function defender(s, lines) {
  const cut = cable(parse("M531.9 397.6L572 393.3L611.7 389L624.4 386.9L634.4 383.6L641.7 379.1L646.3 373.6L648.1 367L647.3 359.5L642.3 339.8L637.5 321.1L632.9 303.5L628.6 286.8L624.5 271")[0]);
  const side = ["M272.3 417.3L162.8 415", "M293 386.1L275.6 370.1L259 354.8L243.2 340.1L228 326.1"].map(d => cable(parse(d)[0]));
  const rest = ["M647.6 269.4L657.2 285.1L667.3 301.6L678 319L689.3 337.3L693.2 342.3L698.1 346.4L704.2 349.8L711.5 352.4L719.9 354.2L729.4 355.2L762 356.9L794.7 358.6L827.6 360.3", "M677.2 287.9L655.2 268.8"].map(d => cable(parse(d)[0]));
  const ring = cable([...lines[0][1], ...lines[0][0]]), glass = (x, y) => [blend(blend(313, 532, x), blend(313, 527, x), y), blend(blend(225, 234, x), blend(356, 365, x), y)];
  return { length: 10, draw({ path, light, dot, shape }, t, time, at) {
    const bad = ease((t - 1.800) / .5), off = ease((t - 4.200) / .5), clean = ease((t - 7.600) / .6), shut = ease((t - 4) / 1.300), box = (x0, y0, x1, y1) => [glass(x0, y0), glass(x1, y0), glass(x1, y1), glass(x0, y1)].map(at);
    const run = (l, k, color, size = 1) => { const p = at(l.at(k)); path(l.part(Math.max(0, k - .22), k).map(at), 2.400 * size, .9, color, true); light(p, 13 * size, .9, color); };
    for (const l of rest) { path(l.part(0, 1).map(at), 1.600, .8, "#4d8df6", true); run(l, (time * .45) % 1, ice, .8); }
    for (const l of [cut, ...side]) {
      const color = bad > .5 && off < .5 ? red : "#4d8df6";
      if (off < 1) path(l.part(0, 1).map(at), 1.800, .85 * (1 - off), color, true);
      if (off > 0) for (let i = 0; i < 9; i++) path(l.part(i / 9, i / 9 + .040).map(at), 1.500, .55 * off, "#6b7f9e");
      if (t < 1.800) run(l, (time * .55) % 1, ice, .8);
      if (t > 2.200 && t < 4.200) run(l, clamp((t - 2.300) / 1.900) * .72, red);
    }
    /* On its screen: the malware, the scan, and the quarantine */
    shape(box(0, 0, 1, 1), red, .22 * bad * (1 - clean), red, .9 * bad * (1 - clean), 1.600);
    const wait = blend(.5 + .5 * Math.sin(time * 7), 1, off), file = clean > .5 ? ice : red;
    shape(box(.05, .57, .80, .70), file, bad * .30 * wait, file, bad, 1.600);
    if (t > 5.600 && t < 7.600) { const y = ease((t - 5.600) / 2); shape(box(0, Math.max(0, y - .22), 1, y), ice, .28); path([at(glass(0, y)), at(glass(1, y))], 2.200, 1, ice, true); }
    if (clean) shape(box(0, 0, 1, 1), ice, .05 * clean, ice, .8 * clean, 1.600);
    /* The ring closes from both sides */
    if (shut > 0) { path(ring.part(0, shut / 2).map(at), 2.600, .95, ice, true); path(ring.part(1 - shut / 2, 1).map(at), 2.600, .95, ice, true); }
  } };
}

/* ---------- Forensics: the disk is read from the outside in, and ten pieces of evidence come out of it ---------- */
function forensics() {
  const h = [192.4037, -15.7313, 428.302, -29.7961, -88.5244, 345.8802, .0297, .0881], disc = (r, a) => { const x = r * Math.cos(a), y = r * Math.sin(a), w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };
  const found = [[1, .67], [1, 1.97], [1, -2.66], [.837, 2.87], [.837, 1.47], [.673, -2.16], [.673, 2.42], [.673, .87], [.51, -3.06], [.51, 1.52]];
  return { length: 10.500, draw({ path, light, dot, shape }, t, time, at) {
    const read = clamp((t - .5) / 7.500), r = blend(1.040, .47, read), turn = -time * 1.900, rest = ease((t - 8) / .8);
    for (const track of [1, .837, .673, .51]) path(Array.from({ length: 61 }, (_, i) => at(disc(track, i / 60 * 6.2832))), 1.200, track > r ? .5 : .14, track > r ? "#6ea8fe" : deep);
    /* The light under the head, and what it has just passed */
    for (let i = 0; i < 26; i++) path([at(disc(r, turn + i * .075)), at(disc(r, turn + (i + 1) * .075))], 3, (1 - i / 26) * .95 * (1 - rest), ice, i < 6);
    const head = at(disc(r, turn)); light(head, 22, .95 * (1 - rest), ice); dot(head, 3, 1 - rest, "#ffffff");
    found.forEach(([track, a], n) => {
      const k = ease((t - .5 - (1.040 - track + .030 + (n % 3) * .040) / .57 * 7.500) / .8); if (k <= 0) return;
      const p = disc(track, a), up = [p[0], p[1] - 46 * k], u = at([1, 0])[0], q = at(up);
      light(at(p), 14, .8 * k, ice); dot(at(p), 2.400, k, "#ffffff"); path([at(p), q], 1.300, .8 * k, ice);
      const a2 = 9 * u * k, b = 12 * u * k; shape([[q[0] - a2, q[1] - b * 2], [q[0] + a2, q[1] - b * 2], [q[0] + a2, q[1]], [q[0] - a2, q[1]]], "#12233d", 1, ice, k, 1.300);
      for (const y of [.70, .46, .22]) path([[q[0] - a2 * .5, q[1] - b * 2 * y], [q[0] + a2 * (y > .3 ? .55 : .1), q[1] - b * 2 * y]], 1.200, .9 * k, y > .6 ? "#ffffff" : "#8fb6ea");
    });
  } };
}

/* ---------- Command Center: a frame moves over parts of the real dashboard, in its own pixels ---------- */
const parts = [[12, 43, 1897, 125], [468, 266, 940, 236], [1416, 408, 494, 482], [13, 266, 447, 624]];
function tour(pic) {
  const glass = document.createElement("div"), frame = document.createElement("i"); glass.className = "glass"; glass.append(frame); pic.querySelector(".in").append(glass);
  let now = -1;
  return { length: 9.200, plain: true, draw(_, t) {
    const n = t >= 9 || t < .3 ? -1 : Math.min(3, Math.floor((t - .3) / 2.200)); if (n === now) return;
    now = n; glass.classList.toggle("on", n >= 0); if (n < 0) return;
    const [x, y, w, h] = parts[n]; Object.assign(frame.style, { left: x / 19.18 + "%", top: y / 10.3 + "%", width: w / 19.18 + "%", height: h / 10.3 + "%" });
  } };
}

/* ---------- One scene at a time ----------
   The card under the pointer plays. Otherwise the cards in view take turns, and each plays once until it has left the screen. */
const over = { network, governance, defender, forensics }, whole = { cloudtrail: ["field", "createField"], llmnr: ["wire", "createWire"], phishing: ["mail", "createMail"] };
export function createScenes(cards, { animate, still, near }) {
  const all = []; let now = null, held = null, wait = 0;
  const start = scene => {
    if (now === scene) return;
    clearTimeout(wait); now?.card.classList.remove("run"); now = scene; if (!scene) return;
    scene.card.classList.add("run");
    if (scene.t >= scene.film.length || scene.done) {
      scene.done = false; scene.skip = true;
      const go = () => { scene.t = 0; scene.skip = false; };
      if (!scene.canvas || !scene.shown) go(); else { scene.canvas.animate({ opacity: [1, 0, 1] }, { duration: 560 }); setTimeout(go, 280); }
    }
  };
  /* What plays next, after a short breath */
  const next = () => {
    clearTimeout(wait);
    if (held || now && now.seen && !now.done) return;
    start(null);
    wait = setTimeout(() => { if (!still()) start(all.find(s => s.seen && !s.done) ?? null); }, 450);
  };
  const eye = new IntersectionObserver(list => {
    for (const e of list) { const s = all.find(s => s.pic === e.target); if (!s) continue; s.seen = e.intersectionRatio >= .6; if (!e.isIntersecting) s.done = false; }
    next();
  }, { threshold: [0, .6] });

  async function wake({ card, id }) {
    const pic = card.querySelector(".pic"), scene = { card, pic, t: 0, seen: false, done: false, shown: false };
    if (id === "command-center") scene.film = tour(pic);
    else {
      const canvas = scene.canvas = document.createElement("canvas"); canvas.className = "act";
      if (over[id]) {
        const s = studio(canvas), at = p => [p[0] * s.w / 1000, p[1] * s.w / 1000], film = over[id](s, [...pic.querySelectorAll("path")].map(p => parse(p.getAttribute("d"))));
        scene.film = { length: film.length, draw: (_, t, time) => { if (s.begin()) { film.draw(s, t, time, at); s.pen.globalAlpha = 1; } } };
        pic.querySelector(".in").append(canvas); pic.classList.add("over");
      } else {
        const [file, make] = whole[id], film = (await import(`./${file}.js${search}`))[make](canvas);
        scene.film = { length: film.length, draw: (_, t, time) => film.draw(time, film.state(t)) };
        scene.t = film.length; scene.pace = 1.700; pic.append(canvas); pic.classList.add("whole");
      }
    }
    let drawn = -1;
    const redraw = animate(scene.canvas ?? pic, (time, gap) => {
      const mine = now === scene && !still() && !scene.skip;
      if (mine) {
        scene.t = Math.min(scene.film.length, scene.t + gap / 1000 * (scene.pace ?? 1));
        if (scene.t >= scene.film.length) { scene.done = true; if (held !== scene) setTimeout(next); }
      }
      /* The pictures that are not playing stand still, which costs nothing */
      if (!mine && drawn === scene.t && !scene.stale) return;
      drawn = scene.t; scene.stale = false; scene.film.draw(null, scene.t, time);
      if (!scene.shown) { scene.shown = true; pic.classList.add("live"); }
    });
    new ResizeObserver(() => { scene.stale = true; redraw(); }).observe(pic);
    for (const [type, to] of [["pointerenter", scene], ["focusin", scene], ["pointerleave", null], ["focusout", null]]) card.addEventListener(type, e => { if (e.pointerType === "touch") return; held = to; if (to) { if (!still()) start(scene); } else next(); });
    all.push(scene); all.sort((a, b) => cards.findIndex(c => c.card === a.card) - cards.findIndex(c => c.card === b.card));
    eye.observe(pic);
  }
  for (const c of cards) near(c.card, () => wake(c), "400px");
}
