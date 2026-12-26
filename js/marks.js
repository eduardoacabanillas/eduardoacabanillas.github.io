/* The overview counts. Each number is shown as that many marks: 183 squares for 183 tests, and so on.
   When another line is picked, the same marks move into the new shape. */
const MOST = 4032;

/* Where every mark goes, and how big it is, so that this many fill a box of this size */
function shape(count, w, h) {
  let cols = Math.max(1, Math.min(count, Math.round(Math.sqrt(count * w / h))));
  if (count < 20) cols = 10;
  while (Math.ceil(count / cols) * w / cols > h && cols < count) cols++;
  const step = w / cols, top = h - Math.ceil(count / cols) * step, side = step * (count > 1000 ? .5 : .72);
  return i => [(i % cols) * step, top + Math.floor(i / cols) * step, side];
}

export function createMarks(canvas) {
  const pen = canvas.getContext("2d"), now = new Float32Array(MOST * 4); /* x, y, size, strength */
  let count = 0, W = 0, H = 0, start = 0, from = null, settled = false;
  const ease = t => 1 - (1 - t) ** 3;
  return {
    show(n) { if (n === count) return; count = n; from = now.slice(); start = -1; settled = false; },
    /* True while something is still moving */
    draw(time, still) {
      const w = canvas.clientWidth, h = canvas.clientHeight, sharp = Math.min(devicePixelRatio, 2);
      if (!w || !h || !count) return;
      const resized = w !== W || h !== H;
      if (resized) { W = w; H = h; canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp); from = now.slice(); start = -1; settled = false; }
      if (settled) return;
      if (start < 0) start = time;
      const at = shape(count, w, h);
      pen.setTransform(sharp, 0, 0, sharp, 0, 0); pen.clearRect(0, 0, w, h);
      let left = false;
      for (let i = 0; i < MOST; i++) {
        const k = i * 4, on = i < count, [x, y, s] = at(on ? i : i % count), t = still ? 1 : Math.max(0, Math.min(1, (time - start) / .9 - (i * 7919 % 100) / 260));
        if (t < 1) left = true;
        const e = ease(t), was = from[k + 3];
        /* A mark that was not there before comes out of the one it belongs to */
        const fx = was > .01 ? from[k] : x + s / 2, fy = was > .01 ? from[k + 1] : y + s / 2;
        now[k] = fx + (x - fx) * e; now[k + 1] = fy + (y - fy) * e;
        now[k + 2] = from[k + 2] + ((on ? s : 0) - from[k + 2]) * e; now[k + 3] = was + ((on ? 1 : 0) - was) * e;
        if (now[k + 3] < .02 || now[k + 2] < .3) continue;
        pen.globalAlpha = now[k + 3] * (.62 + (i * 131 % 97) / 97 * .38);
        pen.fillStyle = i * 389 % 23 === 0 && count > 20 ? "#7dd3fc" : "#3b82f6";
        pen.fillRect(now[k], now[k + 1], now[k + 2], now[k + 2]);
      }
      pen.globalAlpha = 1;
      if (!left) settled = true;
    }
  };
}
