/* The replay of the Wireshark case, drawn like a flow graph: every host is a rail, time runs along the rails,
   and every packet jumps from one rail to another. The four stages, their order, the protocols, the rogue host and
   the two affected endpoints are real. The other hosts and packets are an illustration. */
const { clamp, blend, ease, dice, track, studio, low, createTags, arc, ice, blue, deep, red, pale, line, slate } = await import("./film.js" + new URL(import.meta.url).search);

const rails = [-21, -14, -7, 0, 7, 14, 21], far = 104, first = 1, second = 3, rogue = 5;
/* The second endpoint goes through the same four steps a little later */
const at = [20, 34, 48, 62], later = [27, 41, 55, 68];
const rnd = dice(23), packets = [], round = Array.from({ length: 17 }, (_, i) => i / 16);
for (let z = 3; z < far; z += .62 + rnd() * .7) {
  const a = Math.floor(rnd() * 7), b = (a + 1 + Math.floor(rnd() * 6)) % 7;
  if (a !== rogue && b !== rogue && ![...at, ...later].some(v => Math.abs(v - z) < 1.6)) packets.push([a, b, z, .5 + rnd() * 1.4]);
}
/* The captured NTLM response: a block of small squares */
const hash = Array.from({ length: 40 }, (_, i) => [i % 5 - 2, Math.floor(i / 5), rnd() * .5]);

const hit = [1.800, 6.200, 10.600, 15], leave = [5.200, 9.600, 14, 18.600], length = 22.500, stops = [4.400, 8.800, 13.200, 17.600, length];
const CURSOR = 6, ON = 7, STEP = 8, TWIN = 12, LABEL = 16, ALL = 20, size = 21;

export function createWire(canvas, names) {
  const film = studio(canvas, low), { pen } = film;
  if (names) { film.middle = .57; film.roof = .08; }
  function state(t) {
    film.measure();
    const { w, lens } = film, s = new Float32Array(size), wide = clamp((900 - w) / 500), back = Math.max(60, 62 * lens / (w * .84 || 1));
    const behind = (z, x, high = 13, off = 24, look = 1.500) => [x * .55, high + wide * 3, z - off - wide * 7, x, look, z + 7];
    /* The last picture is taken from the side, so time runs from left to right */
    const end = [back * .90, 6 + back * .44, 36, 0, 3 + wide * 6, 44];
    const start = [0, 26, -34, 0, 0, 24];
    const keys = [[0, [...start, 0]],
      [hit[0] + .300, [...behind(at[0], -7), at[0]]], [leave[0], [...behind(at[0] + 3, -4), at[0] + 3]],
      [hit[1] + .300, [...behind(at[1], 1, 11), at[1]]], [leave[1], [...behind(at[1] + 3, 3, 11), at[1] + 3]],
      [hit[2] + .300, [...behind(at[2], 3, 12), at[2]]], [leave[2], [...behind(at[2] + 3, 6, 12), at[2] + 3]],
      [hit[3] + .300, [...behind(at[3], 13, 13, 31, 5.500), at[3]]], [leave[3], [...behind(at[3] + 2, 12, 12, 31, 5.500), at[3] + 4]],
      [length - .700, [...end, far + 8]], [length + 9, [...end, far + 8]]];
    s.set(track(keys, t));
    s[ON] = ease(t / 1);
    for (let n = 0; n < 4; n++) {
      s[STEP + n] = clamp((t - hit[n]) / 1.500);
      s[TWIN + n] = clamp((t - leave[3] - .200 - n * .450) / .8);
      s[LABEL + n] = Math.max(ease((t - hit[n] - .700) / .6) * (1 - ease((t - leave[n]) / .6)), ease((t - length + 1.500) / .9));
    }
    s[ALL] = ease((t - length + 1.500) / .9);
    return s;
  }
  const camera = (time, s) => film.camera([s[0] + Math.sin(time * .12) * .9, s[1] + Math.sin(time * .17) * .4, s[2]], [s[3], s[4], s[5]]);
  /* Where the names point */
  const spots = put => [put(rails[first], 8.500, at[0]), arc(put, [rails[rogue], 0, at[1]], [rails[first], 0, at[1] + 3], .5, 9), arc(put, [rails[first], 0, at[2]], [rails[rogue], 0, at[2] + 3], .5, 7), put(rails[rogue], 11.500, at[3])];
  const tags = names && createTags(film, names, () => spots(camera(0, state(length))));

  function draw(time, s) {
    if (!film.begin()) return;
    const put = camera(time, s), on = s[ON], cursor = blend((time * 9) % (far + 30) - 15, s[CURSOR], on), { path, dot, light } = film;
    const fog = p => p ? clamp((p[3] - 4) / 9) * clamp((150 - p[3]) / 90) : 0;
    const caught = ease(s[STEP + 1] * 1.6), seen = [0, clamp(s[STEP] * 2), 0, clamp(s[TWIN] * 2)];

    /* The rails, in pieces, so they fade in the distance. The rogue host turns red with its first answer. */
    rails.forEach((x, n) => {
      const bad = n === rogue ? caught : 0, lit = n === first ? seen[1] : n === second ? seen[3] : 0;
      for (let z = -12; z < far; z += 6) {
        const a = put(x, 0, z), b = put(x, 0, z + 6); if (!a || !b) continue;
        const near = fog(b), past = z < cursor ? 1 : blend(.95, .45, on);
        path([a, b], 1.200 + (bad || lit) * .8, near * past * blend(.42, .95, Math.max(bad, lit * .8)), bad > .3 ? red : lit > .3 ? ice : on < .5 ? "#4673b3" : line, bad > .3);
      }
    });
    /* Seconds, as thin lines across */
    for (let z = 0; z <= far; z += 8) { const b = put(24, 0, z); path([put(-24, 0, z), b], 1, fog(b) * .20, line); }
    /* The cursor of the analysis */
    const edge = [put(-26, 0, cursor), put(26, 0, cursor)], shine = 1 - s[ALL];
    if (edge[0] && edge[1]) path(edge, 1.600, .75 * shine * fog(edge[1]), ice, true);

    /* The other packets: they light up when the cursor passes */
    for (const [a, b, z, high] of packets) {
      const p = put(rails[b], 0, z + .4), f = fog(p); if (f < .02) continue;
      const flash = Math.max(0, 1 - Math.abs(z - cursor) / 3.500) * shine, past = z < cursor ? 1 : blend(1, .32, on);
      const line = (on < 1 && film.w > 700 ? round : [0, .17, .33, .5, .67, .83, 1]).map(k => arc(put, [rails[a], 0, z], [rails[b], 0, z + .4], k, high * 1.800));
      path(line, blend(1.600, 1, on) + flash * .6, f * (blend(.85, .26, on) * past + flash * .5), flash > .25 ? ice : blue);
      dot(p, Math.max(1.200, p[2] * .13), f * (.55 * past + flash * .5), flash > .25 ? ice : "#5b93e0");
    }

    /* A packet that matters. k: how far it has come */
    const send = (from, to, z, k, high, color, width = 2.200, after = 3) => {
      if (k <= .01) return;
      const q = ease(k), a = [rails[from], 0, z], b = [rails[to], 0, z + after];
      path(Array.from({ length: 29 }, (_, i) => arc(put, a, b, i / 28 * q, high)), width, .95, color, true);
      const head = arc(put, a, b, q < 1 ? q : (time * .34 + z * .07) % 1, high);
      if (head) { light(head, clamp(head[2] / 40) * 16 + 12, .9, color); dot(head, 2.600, 1, color === red ? pale : "#ffffff"); }
      if (q > .92) { const e = put(...b); light(e, 20, (q - .92) * 9, color); dot(e, 3, 1, color); }
    };
    const story = (host, zs, k, soft) => {
      /* The question goes to every host on the segment */
      const q = k[0];
      if (q > .01) {
        const fade = .9 * soft;
        rails.forEach((x, n) => { if (n !== host) { const line = Array.from({ length: 21 }, (_, i) => arc(put, [rails[host], 0, zs[0]], [x, 0, zs[0] + 1.200], i / 20 * ease(q), 2.200 + Math.abs(n - host) * .9)); path(line, 1.700, fade * .75, ice, true); dot(line[20], 2.600, fade * q, ice); } });
        const p = put(rails[host], 0, zs[0]); light(p, 34, .8 * soft, ice); dot(p, 4, 1, "#ffffff");
      }
      send(rogue, host, zs[1], k[1], 9 * soft, red, 2.600);
      send(host, rogue, zs[2], k[2], 7 * soft, ice);
      if (k[2] > .6 && k[2] <= 1) for (let i = 0; i < 3; i++) send(host, rogue, zs[2] + .8 + i * .7, clamp((k[2] - .25 - i * .1) / .5), 6 * soft, "#5b93e0", 1.300);
      /* The response stands at the rogue host, square by square */
      if (k[3] > .01) {
        const x = rails[rogue], z = zs[3], foot = put(x, 0, z);
        light(foot, 46, .5 * k[3]);
        for (const [i, high, late] of hash) {
          const g = ease((k[3] * 1.700 - late - high * .07) / .5); if (g <= 0) continue;
          const p = put(x + i * .860, (1 + high * 1.150) * soft + (1 - g) * 5, z + i * .860); if (!p) continue;
          const r = Math.max(1.200, p[2] * .40 * soft); light(p, r * 3, .28 * g * fog(p)); dot(p, r, g * .95 * Math.max(.4, fog(p)), (i + high * 3) % 4 ? red : pale, true);
        }
      }
    };
    story(second, later, [0, 1, 2, 3].map(n => s[TWIN + n]), .72);
    story(first, at, [0, 1, 2, 3].map(n => s[STEP + n]), 1);

    if (tags) {
      const last = s[ALL], left = film.w < 700 ? 44 : 74;
      /* On the left end of the rail. The one of the rogue host stands next to the button, below its rail. */
      const show = (text, x, color, more = 0, down = -15) => { const p = put(x, 0, 44); if (p) tags.word(text, [left + more, put(x, 0, 44 - (film.w / 2 - left - more) / p[2])?.[1] + down], last, color); };
      show("Rogue host", rails[rogue], "#fecaca", ...(film.w < 700 ? [146, 16] : [170, -16])); show("Endpoint", rails[first], slate); show("Endpoint", rails[second], slate);
      path([put(rails[first], 0, at[0]), put(rails[first], 8.500, at[0])], 1, s[LABEL], ice);
      spots(put).forEach((p, n) => tags.draw(n, p, s[LABEL + n], last, n % 2 ? red : ice));
    }
    pen.globalAlpha = 1;
  }
  return { state, draw, film, first: [-23, 6.500, -4, 3, 1.500, 30], length, stops, labels: () => tags.all(), chapters: [0, ...leave.slice(0, 3), length] };
}
