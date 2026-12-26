/* Line rosettes, the fine wave patterns printed on real certificates.
   Each certification gets its own. They are decoration and don't mean anything. */
const TAU = Math.PI * 2, steps = 540;
/* lobes, waves, wave height, second lobes, second waves */
const plans = [[6, 30, .15, 6, 18], [8, 40, .12, 4, 24], [5, 35, .17, 10, 20], [12, 36, .13, 6, 30], [9, 45, .14, 3, 18], [4, 28, .18, 8, 24], [7, 42, .12, 7, 21], [10, 50, .13, 5, 25], [3, 27, .19, 9, 27]];

function shape(n, curves) {
  const [q, p, h, q2, p2] = plans[n % plans.length], out = [];
  for (let c = 0; c < curves; c++) {
    const inner = c % 3 === 2, shift = Math.floor(c / 3 * (inner ? 1 : 1)) / Math.ceil(curves / 3) * TAU + (c % 3) * .7, r = new Float32Array(steps + 1);
    for (let i = 0; i <= steps; i++) {
      const a = i / steps * TAU;
      r[i] = inner ? .47 + .035 * Math.cos(q2 * a) + (.07 + .03 * Math.cos(q2 * a)) * Math.cos(p2 * a + shift)
        : .78 + .035 * Math.cos(q * a) + h * (.72 + .28 * Math.cos(q * a + 1)) * Math.cos(p * a + shift);
    }
    out.push(r);
  }
  return out;
}

export function createRosette(canvas, n, curves = 30) {
  const pen = canvas.getContext("2d");
  let from = shape(n, curves), to = from, mix = 1, last = 0;
  return {
    show(next) {
      if (mix < 1) from = from.map((r, c) => r.map((v, i) => v + (to[c][i] - v) * mix)); else from = to;
      to = shape(next, curves); mix = 0;
    },
    /* Moves to the new pattern straight away when there is no animation */
    draw(time, still) {
      const size = canvas.clientWidth, sharp = Math.min(devicePixelRatio, 2), W = Math.round(size * sharp);
      if (!W) return;
      if (canvas.width !== W) canvas.width = canvas.height = W;
      mix = still ? 1 : Math.min(1, mix + Math.min(.1, time - last || 0) / .9); last = time;
      const e = mix < .5 ? 4 * mix ** 3 : 1 - (2 - 2 * mix) ** 3 / 2, R = W / 2;
      pen.clearRect(0, 0, W, W);
      pen.save(); pen.translate(R, R); pen.rotate(time * .02 + e * .5);
      const color = pen.createLinearGradient(-R, -R, R, R);
      color.addColorStop(0, "#46e4b5"); color.addColorStop(1, "#38bdf8");
      pen.strokeStyle = color; pen.lineWidth = Math.max(.6, sharp * (size > 100 ? .7 : .5));
      from.forEach((r, c) => {
        const s = to[c];
        pen.globalAlpha = size > 100 ? .34 + .22 * Math.sin(c * 1.7 + time * .6) : .5;
        pen.beginPath();
        for (let i = 0; i <= steps; i++) {
          const a = i / steps * TAU, k = (r[i] + (s[i] - r[i]) * e) * R;
          pen.lineTo(Math.cos(a) * k, Math.sin(a) * k);
        }
        pen.stroke();
      });
      pen.restore();
    }
  };
}
