/* One dot for each of the 4,032 CloudTrail events, drawn as a field in perspective.
   The total is real. The groups are only an illustration of the search. */
const total = 4032, kind = Array(total).fill(0);
{
  let seed = 11;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 1500; i < 3700; i++) if (rnd() < (i % 400 < 150 ? .22 : .03)) kind[i] = 1;
  for (let i = 2350; i < 3050; i++) if (kind[i] && rnd() < .5) kind[i] = 2;
  for (const i of [2722, 2731, 2738, 2745]) kind[i] = 3;
}

export function createField(canvas) {
  const pen = canvas.getContext("2d"), rise = new Float32Array(total); /* how far each dot has lifted, 0 to 1 */
  let now = 0;
  function draw(time, step = .07) {
    const w = canvas.clientWidth, h = canvas.clientHeight, sharp = Math.min(devicePixelRatio, 2);
    if (!w) return;
    if (canvas.width !== Math.round(w * sharp)) { canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp); }
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    pen.clearRect(0, 0, w, h);
    const cols = 96, rows = 42, lens = Math.max(w * .62, 420), turn = Math.sin(time * .12) * .10 - .12, cos = Math.cos(turn), sin = Math.sin(turn);
    /* A band of light passes over the field, like a search running */
    const scan = (time * 9) % 90 - 45;
    for (let i = 0; i < total; i++) {
      const want = now && kind[i] >= now ? 1 : 0;
      rise[i] += (want - rise[i]) * step;
      const gx = i % cols - cols / 2, gz = rows / 2 - Math.floor(i / cols);
      const x = gx * cos - gz * 1.5 * sin, z = gx * sin + gz * 1.5 * cos + 66;
      const wave = Math.sin(gx * .16 + time * .7) * Math.cos(gz * .21 - time * .45) * 1.5;
      const k = lens / z, px = w / 2 + x * k, py = h * .16 + (30 - wave) * k - 30 * lens / 100;
      if (px < -20 || px > w + 20) continue;
      const near = Math.max(0, Math.min(1, (112 - z) / 80)), up = rise[i];
      if (up > .02) {
        const tall = (now === 3 ? 15 : now === 2 ? 8 : 5) * up * k, size = Math.max(2.2, k * (now === 3 ? .5 : .34));
        const glow = pen.createLinearGradient(0, py - tall, 0, py);
        glow.addColorStop(0, "#ff8f7a"); glow.addColorStop(1, "#ff8f7a00");
        pen.globalAlpha = up * (.45 + near * .55);
        pen.fillStyle = glow; pen.fillRect(px - size / 4, py - tall, size / 2, tall);
        pen.fillStyle = "#ffe2da"; pen.beginPath(); pen.arc(px, py - tall, size / 1.6, 0, 7); pen.fill();
      } else {
        const lit = Math.max(0, 1 - Math.abs(gx - scan) / 7), size = Math.max(1, k * (.15 + lit * .08));
        pen.globalAlpha = Math.min(1, (now ? .22 : .42) + near * (now ? .25 : .5) + lit * .4);
        pen.fillStyle = lit > .3 ? "#d8fff1" : wave > .4 ? "#46e4b5" : "#2f9fd0";
        pen.fillRect(px - size / 2, py - size / 2, size, size);
      }
    }
    pen.globalAlpha = 1;
  }
  return { draw, pick(i) { now = i; } };
}
