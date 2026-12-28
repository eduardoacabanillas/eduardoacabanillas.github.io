/* Tools for the drawn scenes: the three replays and the pictures on the project cards.
   A scene is a film. state(t) says where the camera is and what has happened after t seconds, and draw() draws that.
   So every scene can stop, jump to a moment and go back. */
export const clamp = v => Math.max(0, Math.min(1, v)), blend = (a, b, k) => a + (b - a) * k;
export const ease = v => { v = clamp(v); return v * v * v * (v * (v * 6 - 15) + 10); };
export const ice = "#7dd3fc", blue = "#3b82f6", deep = "#3b6fc4", red = "#f87171", pale = "#fee2e2", line = "#33507a", slate = "#94a3b8";

/* The same numbers every time, so a scene always looks the same */
export const dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;

/* Values between keyframes. keys: [[time, [a, b, …]], …] */
export function track(keys, t) {
  const last = keys.at(-1); if (t >= last[0]) return last[1];
  const k = Math.max(1, keys.findIndex(key => key[0] > t)), a = keys[k - 1], b = keys[k], q = ease((t - a[0]) / (b[0] - a[0]));
  return a[1].map((v, i) => blend(v, b[1][i], q));
}

const glow = {};
function sprite(color) {
  if (glow[color]) return glow[color];
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, alpha] of [[0, "ff"], [.16, "b0"], [.5, "30"], [1, "00"]]) r.addColorStop(at, (at ? color : "#ffffff") + alpha);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return glow[color] = c;
}

/* lens(w, h): how strongly the camera enlarges */
export const low = (w, h) => Math.max(Math.min(w * .62, h * 1.420), 420); /* for scenes with high things in them */
export function studio(canvas, lens = w => Math.max(w * .62, 420)) {
  const pen = canvas.getContext("2d");
  const s = {
    pen, w: 0, h: 0, lens: 1, thick: 1,
    /* middle: where the camera looks, from the top of the picture. roof: the space above the names, where the picture fades out. */
    middle: .5, roof: 0,
    /* above and below: parts of the canvas, in pixels, that something else stands in front of. side and drop: how far the scene is moved out of the middle. */
    above: 0, below: 0, side: 0, drop: 0,
    /* named: how visible the names are */
    named: 1,
    measure() { s.w = canvas.clientWidth; s.h = canvas.clientHeight - s.above - s.below; s.lens = lens(s.w, s.h); s.thick = Math.max(1, Math.min(1.700, s.w / 900)); return s.w > 0 && s.h > 0; },
    /* An empty picture in the right size. False when the canvas is not on the page. */
    begin() {
      if (!s.measure()) return false;
      const tall = canvas.clientHeight, sharp = Math.min(devicePixelRatio, 2, Math.sqrt(4e6 / (s.w * tall))), w = Math.round(s.w * sharp), h = Math.round(tall * sharp);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      pen.setTransform(sharp, 0, 0, sharp, 0, s.above * sharp); pen.clearRect(0, -s.above, s.w, tall); pen.lineCap = pen.lineJoin = "round";
      return true;
    },
    /* From a place in the scene to a point in the picture: across, down, scale, distance. Null behind the camera. */
    camera([ex, ey, ez], [tx, ty, tz]) {
      let fx = tx - ex, fy = ty - ey, fz = tz - ez; const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
      const rl = Math.hypot(fz, fx), rx = fz / rl, rz = -fx / rl, ux = fy * rz, uy = fz * rx - fx * rz, uz = -fy * rx, { w, h, lens } = s;
      return (x, y, z) => {
        const dx = x - ex, dy = y - ey, dz = z - ez, far = dx * fx + dy * fy + dz * fz;
        if (far < 3) return null;
        const k = lens / far;
        return [w * (.5 + s.side) + (dx * rx + dz * rz) * k, h * (s.middle + s.drop) - (dx * ux + dy * uy + dz * uz) * k, k, far];
      };
    },
    light(p, r, alpha, color = red) { if (p && alpha > .01) { pen.globalAlpha = Math.min(1, alpha); pen.drawImage(sprite(color), p[0] - r, p[1] - r, r * 2, r * 2); } },
    dot(p, r, alpha, color, square) {
      if (!p || alpha < .01) return;
      pen.globalAlpha = Math.min(1, alpha); pen.fillStyle = color;
      if (square) pen.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); else { pen.beginPath(); pen.arc(p[0], p[1], r, 0, 7); pen.fill(); }
    },
    /* A line through points. With glow it gets a wide, faint line below it. */
    path(points, width, alpha, color, soft) {
      if (alpha < .01) return;
      pen.strokeStyle = color; pen.beginPath(); let open = false;
      for (const p of points) { if (!p) { open = false; continue; } open ? pen.lineTo(p[0], p[1]) : pen.moveTo(p[0], p[1]); open = true; }
      width *= s.thick; if (soft) { pen.lineWidth = width * 4; pen.globalAlpha = Math.min(1, alpha) * .15; pen.stroke(); }
      pen.lineWidth = width; pen.globalAlpha = Math.min(1, alpha); pen.stroke();
    },
    /* A flat shape with corners */
    shape(points, fill, alpha, edge, edgeAlpha = 0, width = 1) {
      if (points.some(p => !p)) return;
      pen.beginPath(); points.forEach((p, i) => i ? pen.lineTo(p[0], p[1]) : pen.moveTo(p[0], p[1])); pen.closePath();
      if (fill && alpha > .005) { pen.globalAlpha = Math.min(1, alpha); pen.fillStyle = fill; pen.fill(); }
      if (edge && edgeAlpha > .005) { pen.globalAlpha = Math.min(1, edgeAlpha); pen.strokeStyle = edge; pen.lineWidth = width; pen.stroke(); }
    }
  };
  return s;
}
/* The corners of a rectangle that lies flat: middle, half its width, half its depth, height */
export const plate = (put, x, z, a, b, y = 0) => [put(x - a, y, z - b), put(x + a, y, z - b), put(x + a, y, z + b), put(x - a, y, z + b)];
/* A jump from one place to another. k: how far along, from 0 to 1. */
export const arc = (put, a, b, k, rise) => put(blend(a[0], b[0], k), blend(a[1], b[1], k) + Math.sin(Math.PI * k) * rise, blend(a[2], b[2], k));

/* ---------- The names of the stages, each with a line to its place ----------
   names: [[name, second line], …]. ends(): where they point in the last picture. Null for a name that is not in it. */
export function createTags(s, names, ends) {
  const { pen } = s, font = getComputedStyle(document.body).fontFamily;
  const small = () => s.w < 700, type = (weight, less) => `${weight} ${(small() ? 13 : 15) - less}px ${font}`;
  const box = n => {
    const pad = small() ? 10 : 14; pen.font = type(600, 0); const a = pen.measureText(names[n][0]).width; pen.font = type(500, small() ? 1 : 2);
    return [Math.max(a, pen.measureText(names[n][1]).width) + pad * 2, small() ? 46 : 56, pad];
  };
  /* In the last picture all of them are visible. Each may move up or sideways, so that no name covers another, or the line of another. */
  let places = [], fits = "";
  function arrange() {
    const key = [s.w, s.h, document.fonts.status].join(); if (key === fits) return; fits = key;
    const { w } = s, gap = 8, tags = ends().map((p, n) => { if (!p) return null; const [wide, tall] = box(n); return { x: p[0], y: p[1], wide, tall }; });
    const orders = (left, done = []) => left.length ? left.flatMap(n => orders(left.filter(m => m !== n), [...done, n])) : [done];
    let best = Infinity;
    for (const order of orders([...tags.keys()].filter(n => tags[n]))) {
      const put = []; let sum = 0;
      for (const n of order) {
        const { x, y, wide, tall } = tags[n]; let pick = null;
        for (let up = 0; up <= 154; up += 7) for (let k = -6; k <= 6; k++) {
          const left = Math.max(6, Math.min(w - wide - 6, x - wide / 2 + k * (wide / 2 - 6) / 6)), top = y - 20 - up - tall;
          let cost = up + Math.abs(left + wide / 2 - x) * .7 + (top < 6 + s.roof * s.h ? 2000 : 0);
          for (const o of put) {
            if (left < o.left + o.wide + gap && o.left < left + wide + gap && top < o.top + o.tall + gap && o.top < top + tall + gap) cost += 1000;
            if (o.x > left - 4 && o.x < left + wide + 4 && o.top < top && o.y > top) cost += 500;
            if (x > o.left - 4 && x < o.left + o.wide + 4 && top < o.top && y > o.top) cost += 500;
          }
          if (!pick || cost < pick.cost) pick = { n, x, y, left, top, wide, tall, cost, up, side: left + wide / 2 - x };
        }
        put.push(pick); sum += pick.cost;
      }
      if (sum < best) { best = sum; places = []; for (const p of put) places[p.n] = p; }
    }
  }
  return {
    all() { s.measure(); arrange(); return places.filter(Boolean); },
    /* p: the top of the column. show: how visible. all: how much of the last picture is there. */
    draw(n, p, show, all, color = red) {
      show *= s.named;
      if (show < .02 || !p) return;
      arrange();
      const [wide, tall, pad] = box(n), move = places[n] ?? { side: 0, up: 0 }, left = Math.max(6, Math.min(s.w - wide - 6, p[0] - wide / 2 + move.side * all)), up = Math.max(6 + s.roof * s.h, p[1] - 20 - move.up * all - tall);
      pen.globalAlpha = show; pen.strokeStyle = color; pen.lineWidth = 1; pen.beginPath(); pen.moveTo(p[0], p[1] - 5); pen.lineTo(p[0], up + tall); pen.stroke();
      pen.globalAlpha = show * .94; pen.fillStyle = "#0d1626"; pen.strokeStyle = line; pen.beginPath(); pen.roundRect(left, up, wide, tall, 4); pen.fill(); pen.stroke();
      pen.globalAlpha = show; pen.textBaseline = "middle"; pen.textAlign = "left";
      pen.fillStyle = "#e2e8f0"; pen.font = type(600, 0); pen.fillText(names[n][0], left + pad, up + tall * .33);
      pen.fillStyle = slate; pen.font = type(500, small() ? 1 : 2); pen.fillText(names[n][1], left + pad, up + tall * .70);
    },
    /* A small word next to a point */
    word(text, p, alpha, color = slate) { alpha *= s.named; if (!p || alpha < .02) return; pen.globalAlpha = alpha; pen.fillStyle = color; pen.font = type(500, small() ? 1 : 1); pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillText(text, p[0], p[1]); }
  };
}
