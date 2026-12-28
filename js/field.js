/* One dot for each of the 4,032 CloudTrail events, and the replay of the attack over them.
   The total, the four stages and their order are real. Which dots light up, and how many, is an illustration.
   The replay is a film: state(t) says where the camera is and what has happened after t seconds.
   So it can stop, jump to a stage and go back. */
const cols = 96, rows = 42, total = cols * rows;
const clamp = v => Math.max(0, Math.min(1, v)), blend = (a, b, k) => a + (b - a) * k;
export const ease = v => { v = clamp(v); return v * v * v * (v * (v * 6 - 15) + 10); };
const X = i => i % cols - (cols - 1) / 2, Z = i => (Math.floor(i / cols) - (rows - 1) / 2) * 1.5;

/* ---------- The four stages ----------
   center: the column with the label. dots: what rises around it: which dot, how high, and how late. */
let seed = 11;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function stage(col, row, tall, list) {
  const center = row * cols + col, dots = [[center, tall, 0]], taken = new Set([center]);
  for (const [dx, dy, high] of list) {
    const c = Math.round(col + dx), r = Math.round(row + dy), i = r * cols + c;
    if (taken.has(i) || c < 0 || c >= cols || r < 0 || r >= rows) continue;
    taken.add(i); dots.push([i, high, .15 + Math.hypot(dx, dy * 1.5) * .06]);
  }
  return { x: X(center), z: Z(center), tall, dots };
}
const around = (n, wide, deep, low, high) => Array.from({ length: n }, () => { const a = rnd() * 6.283, q = .18 + Math.sqrt(rnd()) * .82; return [Math.cos(a) * q * wide, Math.sin(a) * q * deep, blend(low, high, rnd() ** 2 * (1.15 - q * .6))]; });
const stages = [
  stage(17, 16, 11, around(40, 9, 6, 1.6, 7)),
  stage(38, 27, 10.5, around(120, 11, 7, 1.4, 8)),
  stage(58, 14, 12, around(9, 3, 2, .8, 2.2)),
  stage(79, 25, 9, [[-7, -1.4, 5], [-4, 3.2, 6], [2, -4.2, 5.2], [6.500, -1, 6.4], [5, 3.4, 4.8], [.4, 4.6, 5.6]])
];
const owner = new Uint8Array(total);
stages.forEach((s, n) => { for (const [i] of s.dots) owner[i] = n + 1; });

/* ---------- The film ----------
   hit: when a stage begins to rise. leave: when the camera moves on. */
const hit = [2.400, 7.300, 12.100, 16.700], leave = [5.400, 10.200, 14.800, 19.400], length = 23;
/* Where a picture stands still when a stage is picked */
const stops = [4.600, 9.400, 14, 18.700, length];
const from = [[-13, 12, -33], [12, 15, -37], [-12, 11.500, -34], [12, 14, -35]], to = [[-9, 12.500, -31], [8, 15.500, -34], [-8, 12, -32], [8, 14.500, -33]];
const aim = (s, d) => [s.x + d[0], d[1], s.z + d[2], s.x + 2, s.tall * .55, s.z];

/* What is in a state: camera (3), where it looks (3), the sweep, how strong the sweep is, replay on, 4 stages, 3 links, 4 labels */
const CAMERA = 0, SWEEP = 6, SHEER = 7, ON = 8, RISE = 9, LINK = 13, LABEL = 16, size = 20;

export function createField(canvas, names) {
  const pen = canvas.getContext("2d"), font = getComputedStyle(document.body).fontFamily;
  let w = 0, h = 0, lens = 1;
  const measure = () => { w = canvas.clientWidth; h = canvas.clientHeight; lens = Math.max(w * .62, 420); };

  function state(t) {
    measure();
    const s = new Float32Array(size), start = [0, 30, -66, 0, 0, -2];
    /* On a narrow screen the last picture is taken from further away, so the whole path fits */
    const back = Math.max(62, 80 * lens / (w * .86 || 1)), end = [-7, 15 + back * .26, -back, 0, 5 + 11 * clamp((700 - w) / 250), 0];
    const keys = [[0, start, -56]];
    stages.forEach((a, n) => keys.push([hit[n] + .100, aim(a, from[n]), a.x], [leave[n], aim(a, to[n]), a.x + 1.500]));
    keys.push([length - .800, end, 56], [length + 9, end, 56]);
    const k = Math.max(1, keys.findIndex(key => key[0] > t)), a = keys[k - 1], b = keys[k], q = ease((t - a[0]) / (b[0] - a[0]));
    for (let i = 0; i < 6; i++) s[CAMERA + i] = blend(a[1][i], b[1][i], q);
    s[SWEEP] = blend(a[2], b[2], q); s[ON] = ease(t / 1.200);
    /* The sweep is bright while it moves and faint while it waits */
    s[SHEER] = t ? clamp(t / .600) * (k % 2 ? blend(.22, 1, Math.sin(Math.PI * clamp((t - a[0]) / (b[0] - a[0])))) : .22) * (1 - clamp((t - length + 1.600) / .8)) : 0;
    const last = ease((t - length + 1.700) / .9);
    for (let n = 0; n < 4; n++) {
      s[RISE + n] = clamp((t - hit[n]) / 1.700);
      if (n < 3) s[LINK + n] = ease((t - leave[n]) / (hit[n + 1] + .200 - leave[n]));
      s[LABEL + n] = Math.max(ease((t - hit[n] - .500) / .6) * (1 - ease((t - leave[n]) / .7)), last);
    }
    return s;
  }

  /* A soft red light, drawn once and used for every glow */
  const glow = document.createElement("canvas"); glow.width = glow.height = 64;
  { const g = glow.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fecacaff"); r.addColorStop(.16, "#f87171b0"); r.addColorStop(.5, "#f8717130"); r.addColorStop(1, "#f8717100"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }

  /* The camera, which always moves a little */
  function camera(time, s) {
    const on = s[ON], ex = s[0] + Math.sin(time * .11) * blend(5, 1.400, on), ey = s[1] + Math.sin(time * .16) * .500, ez = s[2];
    let fx = s[3] - ex, fy = s[4] - ey, fz = s[5] - ez; const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
    const rl = Math.hypot(fz, fx), rx = fz / rl, rz = -fx / rl, ux = fy * rz, uy = fz * rx - fx * rz, uz = -fy * rx;
    /* From a place in the field to a point in the picture: across, down, scale. Nothing behind the camera. */
    return (x, y, z) => {
      const dx = x - ex, dy = y - ey, dz = z - ez, deep = dx * fx + dy * fy + dz * fz;
      if (deep < 3) return null;
      const k = lens / deep;
      return [w / 2 + (dx * rx + dz * rz) * k, h * .5 - (dx * ux + dy * uy + dz * uz) * k, k, deep];
    };
  }
  const ground = (time, on) => (x, z) => Math.sin(x * .16 + time * .4) * Math.cos(z / 1.5 * .21 - time * .28) * 1.500 * blend(1, .45, on);

  /* ---------- The names of the stages, on top of their columns ---------- */
  const small = () => w < 700, type = (weight, less) => `${weight} ${(small() ? 13 : 16) - less}px ${font}`;
  const tag = n => {
    const pad = small() ? 10 : 14; pen.font = type(600, 0); const a = pen.measureText(names[n][0]).width; pen.font = type(500, small() ? 1 : 2);
    return [Math.max(a, pen.measureText(names[n][1]).width) + pad * 2, small() ? 46 : 56, pad];
  };
  /* In the last picture all four are visible. Each may move up or sideways, so that no name covers another, or the line of another. */
  let places = [], fits = "";
  function arrange() {
    const key = [w, h, document.fonts.status].join(); if (key === fits) return; fits = key;
    const s = state(length), put = camera(0, s), high = ground(0, 1), gap = 8;
    const tags = stages.map((a, n) => { const p = put(a.x, high(a.x, a.z) + a.tall, a.z), [wide, tall] = tag(n); return { x: p[0], y: p[1], wide, tall }; });
    const orders = (left, done = []) => left.length ? left.flatMap(n => orders(left.filter(m => m !== n), [...done, n])) : [done];
    let best = Infinity;
    for (const order of orders([0, 1, 2, 3])) {
      const put = []; let sum = 0;
      for (const n of order) {
        const { x, y, wide, tall } = tags[n]; let pick = null;
        for (let up = 0; up <= 154; up += 7) for (let k = -6; k <= 6; k++) {
          const left = Math.max(6, Math.min(w - wide - 6, x - wide / 2 + k * (wide / 2 - 6) / 6)), top = y - 20 - up - tall;
          let cost = up + Math.abs(left + wide / 2 - x) * .7 + (top < 6 ? 2000 : 0);
          for (const o of put) {
            if (left < o.left + o.wide + gap && o.left < left + wide + gap && top < o.top + o.tall + gap && o.top < top + tall + gap) cost += 1000;
            if (o.x > left - 4 && o.x < left + wide + 4 && o.top < top && o.y > top) cost += 500;
            if (x > o.left - 4 && x < o.left + o.wide + 4 && top < o.top && y > o.top) cost += 500;
          }
          if (!pick || cost < pick.cost) pick = { n, x, y, left, top, wide, tall, cost, up, side: left + wide / 2 - x };
        }
        put.push(pick); sum += pick.cost;
      }
      if (sum < best) { best = sum; places = put.sort((a, b) => a.n - b.n); }
    }
  }

  function draw(time, s) {
    measure();
    const sharp = Math.min(devicePixelRatio, 2);
    if (!w) return;
    if (canvas.width !== Math.round(w * sharp) || canvas.height !== Math.round(h * sharp)) { canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp); }
    pen.setTransform(sharp, 0, 0, sharp, 0, 0); pen.clearRect(0, 0, w, h);
    const on = s[ON], put = camera(time, s), high = ground(time, on);

    /* The dots. Before the replay a band of light passes over them, like a search running. */
    const band = (time * 5) % 90 - 45, sweep = s[SWEEP];
    for (let i = 0; i < total; i++) {
      const n = owner[i];
      if (n && s[RISE + n - 1] > .02) continue;
      const x = X(i), z = Z(i), y = high(x, z), p = put(x, y, z);
      if (!p || p[0] < -8 || p[0] > w + 8 || p[1] < -8 || p[1] > h + 8) continue;
      const near = clamp((116 - p[3]) / 80), idle = Math.max(0, 1 - Math.abs(x - band) / 7), past = clamp((sweep - x) / 4 + .5), lit = blend(idle, Math.max(0, 1 - Math.abs(x - sweep) / 5) * s[SHEER], on);
      const size = Math.min(6, Math.max(1, p[2] * (.13 + lit * .08)));
      pen.globalAlpha = Math.min(1, blend(.42 + near * .5, blend(.10 + near * .14, .28 + near * .40, past), on) + lit * .45) * clamp((p[3] - 5) / 13);
      pen.fillStyle = lit > .3 ? "#7dd3fc" : y > .6 ? "#5b93e0" : "#3b6fc4";
      pen.fillRect(p[0] - size / 2, p[1] - size / 2, size, size);
    }

    /* The sweep: a sheet of light across the field */
    if (s[SHEER] > .01 && on) {
      const edge = [];
      for (let z = -33; z <= 33; z += 3) edge.push(z);
      const row = y => edge.map(z => put(sweep, y, z)).filter(Boolean);
      const sheet = [0, 1.500, 3, 5, 7.500, 10.500].map(row);
      pen.fillStyle = "#7dd3fc";
      for (let j = 0; j < 5; j++) {
        if (sheet[j].length < 2) break;
        pen.globalAlpha = s[SHEER] * .13 * (1 - j / 5) ** 1.600; pen.beginPath();
        sheet[j].forEach((p, i) => i ? pen.lineTo(p[0], p[1]) : pen.moveTo(p[0], p[1]));
        for (const p of [...sheet[j + 1]].reverse()) pen.lineTo(p[0], p[1]);
        pen.fill();
      }
      pen.strokeStyle = "#7dd3fc"; pen.lineCap = "round";
      for (const [wide, alpha] of [[9, .14], [1.600, .85]]) { pen.lineWidth = wide; pen.globalAlpha = alpha * s[SHEER]; pen.beginPath(); sheet[0].forEach((p, i) => i ? pen.lineTo(p[0], p[1]) : pen.moveTo(p[0], p[1])); pen.stroke(); }
    }

    const light = (p, r, alpha) => { pen.globalAlpha = alpha; pen.drawImage(glow, p[0] - r, p[1] - r, r * 2, r * 2); };
    const top = n => { const a = stages[n]; return [a.x, high(a.x, a.z) + a.tall * ease(s[RISE + n] * 1.700 / .9), a.z]; };

    /* Everything the attacker did is red */
    stages.forEach((a, n) => {
      const up = s[RISE + n];
      if (up < .02) return;
      /* A ring runs out over the field when a stage begins, and again every few seconds */
      const again = (time * .3 + n * .25) % 1;
      for (const [q, alpha] of [[up, up < 1 ? .9 : 0], [again, up < 1 ? 0 : .35]]) {
        if (!alpha) continue;
        pen.globalAlpha = alpha * (1 - q); pen.strokeStyle = "#f87171"; pen.lineWidth = 1.500; pen.beginPath();
        let open = false;
        for (let k = 0; k <= 40; k++) { const g = k / 40 * 6.2832, p = put(a.x + Math.cos(g) * q * 15, 0, a.z + Math.sin(g) * q * 15); if (!p) { open = false; continue; } open ? pen.lineTo(p[0], p[1]) : pen.moveTo(p[0], p[1]); open = true; }
        pen.stroke();
      }
      const tips = [];
      for (const [i, tall, late] of a.dots) {
        const q = ease((up * 1.700 - late) / .9); if (q <= 0) continue;
        const x = X(i), z = Z(i), y = high(x, z), foot = put(x, y, z), p = put(x, y + tall * q, z);
        if (!foot || !p) continue;
        const main = i === a.dots[0][0], fade = clamp((p[3] - 5) / 10) * clamp((210 - p[3]) / 60), width = Math.max(main ? 2 : 1.100, p[2] * (main ? .16 : .085));
        const ray = pen.createLinearGradient(0, p[1], 0, foot[1]); ray.addColorStop(0, "#f87171"); ray.addColorStop(1, "#f8717108");
        pen.globalAlpha = q * fade * (main ? 1 : .8); pen.strokeStyle = ray; pen.lineWidth = width; pen.lineCap = "butt"; pen.beginPath(); pen.moveTo(foot[0], foot[1]); pen.lineTo(p[0], p[1]); pen.stroke();
        light(p, width * (main ? 7 : 4.500), q * fade * (main ? .95 : .55));
        pen.globalAlpha = q * fade; pen.fillStyle = "#fee2e2";
        const dot = width * (main ? 1.250 : .95);
        /* Files are square, accounts are round */
        if (n === 1 && !main) pen.fillRect(p[0] - dot, p[1] - dot, dot * 2, dot * 2); else { pen.beginPath(); pen.arc(p[0], p[1], dot, 0, 7); pen.fill(); }
        tips.push([p, q * fade]);
      }
      /* Group membership: the account is tied to the others */
      if (n === 3) for (const [p, q] of tips.slice(1)) { const c = tips[0][0]; pen.globalAlpha = q * .75; pen.strokeStyle = "#f87171"; pen.lineWidth = 1.300; pen.beginPath(); pen.moveTo(c[0], c[1]); pen.lineTo(c[0] + (p[0] - c[0]) * q, c[1] + (p[1] - c[1]) * q); pen.stroke(); }
    });

    /* The path of the attacker, from stage to stage */
    pen.lineCap = "round"; pen.strokeStyle = "#f87171";
    for (let n = 0; n < 3; n++) {
      const q = s[LINK + n]; if (q <= 0) continue;
      const a = top(n), b = [stages[n + 1].x, stages[n + 1].tall, stages[n + 1].z];
      const on2 = k => put(blend(a[0], b[0], k), blend(a[1], b[1], k) + Math.sin(Math.PI * k) * 6, blend(a[2], b[2], k));
      const line = Array.from({ length: 37 }, (_, i) => on2(i / 36 * q));
      for (const [wide, alpha] of [[7, .13], [1.800, .9]]) {
        pen.lineWidth = wide; pen.globalAlpha = alpha; pen.beginPath(); let open = false;
        for (const p of line) { if (!p) { open = false; continue; } open ? pen.lineTo(p[0], p[1]) : pen.moveTo(p[0], p[1]); open = true; }
        pen.stroke();
      }
      const head = on2(q < 1 ? q : (time * .42 + n * .31) % 1);
      if (head) { light(head, Math.min(34, Math.max(9, head[2] * .9)), .95); pen.globalAlpha = 1; pen.fillStyle = "#fee2e2"; pen.beginPath(); pen.arc(head[0], head[1], 2.400, 0, 7); pen.fill(); }
    }

    arrange();
    stages.forEach((a, n) => {
      const show = s[LABEL + n]; if (show < .02) return;
      const p = put(...top(n)); if (!p) return;
      const [box, tall, pad] = tag(n), all = s[LABEL + (n + 1) % 4], big = small() ? 13 : 16;
      const left = Math.max(6, Math.min(w - box - 6, p[0] - box / 2 + places[n].side * all)), up = Math.max(6, p[1] - 20 - places[n].up * all - tall);
      pen.globalAlpha = show; pen.strokeStyle = "#f87171"; pen.lineWidth = 1; pen.beginPath(); pen.moveTo(p[0], p[1] - 5); pen.lineTo(p[0], up + tall); pen.stroke();
      pen.globalAlpha = show * .94; pen.fillStyle = "#0d1626"; pen.strokeStyle = "#33507a"; pen.beginPath(); pen.roundRect(left, up, box, tall, 4); pen.fill(); pen.stroke();
      pen.globalAlpha = show; pen.textBaseline = "middle"; pen.textAlign = "left";
      pen.fillStyle = "#e2e8f0"; pen.font = type(600, 0); pen.fillText(names[n][0], left + pad, up + tall * .33);
      pen.fillStyle = "#94a3b8"; pen.font = type(500, small() ? 1 : 2); pen.fillText(names[n][1], left + pad, up + tall * .70);
    });
    pen.globalAlpha = 1;
  }
  return { state, draw, length, stops, labels: () => (measure(), arrange(), places), chapters: [0, ...leave, length] };
}
