/* The replay of the phishing case. The same dots tell all of it: events in the SIEM, the alerts that belong together,
   the incident behind a barrier, the check, and the two reports. The five stages, their order and the two reports are real.
   The number of events and alerts is an illustration. */
const { clamp, blend, ease, dice, track, studio, low, createTags, ice, blue, deep, red, pale, line, slate } = await import("./film.js" + new URL(import.meta.url).search);

const rnd = dice(41), cols = 58, dots = [], alerts = [], hub = [0, 9, -17];
/* Events over time, one column for each moment */
for (let c = 0; c < cols; c++) {
  const high = Math.round(4 + 3.500 * Math.sin(c * .21) ** 2 + 4 * Math.sin(c * .53 + 1) ** 2 + 6 * Math.exp(-(((c - 38) / 5) ** 2)) + rnd() * 2.500);
  for (let r = 0; r < high; r++) dots.push({ a: [(c - (cols - 1) / 2) * 1.180, .8 + r * 1.120, 0], late: rnd() });
}
/* The alerts: some of the events, and their places around the message they lead to */
const picked = dots.filter(d => d.a[0] > 2 && d.a[1] > 4).sort((p, q) => p.late - q.late).slice(0, 16);
picked.forEach((d, i) => {
  const g = i / 16 * 6.283 + .2, far = i % 2 ? 1 : .66;
  d.alert = alerts.push(d); d.b = [hub[0] + Math.cos(g) * 13.500 * far, hub[1] + Math.sin(g) * 6.600 * far, hub[2] + Math.sin(g * 2 + 1) * 4.500];
});
/* The two reports: lines of text made of dots, the technical one longer than the summary */
const pages = [{ x: -11.500, turn: .30, text: [9, 0, 16, 17, 15, 17, 11, 0, 8, 16, 17, 14, 17, 16, 9, 0, 7, 17, 15, 16, 12, 5] }, { x: 11.500, turn: -.30, text: [10, 0, 17, 15, 17, 9, 0, 0, 7, 16, 14, 17, 8] }];
const onPage = (p, x, y) => [p.x + x * Math.cos(p.turn), y, -17 + x * Math.sin(p.turn)];
const letters = pages.flatMap(p => p.text.flatMap((n, row) => Array.from({ length: n }, (_, i) => [...onPage(p, -7.200 + i * .86, 19.400 - row * .84), row === 0 || n < 9])));
/* Every letter is one of the events. The rest of them stay behind as a faint floor. */
const order = [...dots.keys()].sort((p, q) => dots[p].a[0] - dots[q].a[0] || p - q);
order.forEach((n, i) => { const at = Math.floor(i * letters.length / order.length), mine = Math.floor((i - 1) * letters.length / order.length) !== at || i === 0; dots[n].c = letters[at]; dots[n].twin = !mine; });

const hit = [1, 5.400, 9.900, 14.300, 18.700], leave = [4.800, 9.200, 13.600, 18], length = 23.500, stops = [4, 8.600, 13, 17.200, length];
const ALERT = 6, LINK = 7, SEAL = 8, CHECK = 9, BOOK = 10, LABEL = 11, size = 17;

export function createMail(canvas, names) {
  const film = studio(canvas, low), { pen } = film;
  if (names) { film.middle = .57; film.roof = .08; }
  function state(t) {
    film.measure();
    const { w, h, lens } = film, s = new Float32Array(size), wide = (need, tall) => Math.max(need * lens / (w * .86 || 1), tall * lens / (h || 1));
    const from = (x, y, far, look) => [look[0] + x, look[1] + y, look[2] - far, ...look];
    const all = wide(66, names ? 41 : 32), near = Math.max(38, wide(29, 29)), books = Math.max(40, wide(37, !names ? 27 : w < 700 ? 38 : 33));
    const keys = [[0, from(-14, 9, all, [0, 7, 0])], [hit[0] + 2, from(4, 3, all * .86, [w < 700 ? 6 : 5, 7, 0])], [leave[0], from(6, 3, all * .84, [w < 700 ? 6 : 5, 7, 0])],
      [hit[1] + 1, from(-7, 5, near, hub)], [leave[1], from(-3, 5, near, hub)], [hit[2] + 1, from(8, 12, near * 1.080, hub)], [leave[2], from(4, 12, near * 1.080, hub)],
      [hit[3] + 1, from(-6, 6, near * 1.020, hub)], [leave[3], from(-2, 6, near * 1.020, hub)], [hit[4] + 1.800, from(0, 1.500, books, [0, 10.500, -17])], [length + 9, from(0, 1.500, books, [0, 10.500, -17])]];
    s.set(track(keys, t));
    s[ALERT] = clamp((t - hit[0]) / 1.800); s[LINK] = clamp((t - hit[1]) / 2.200); s[SEAL] = clamp((t - hit[2]) / 1.900); s[CHECK] = clamp((t - hit[3]) / 2); s[BOOK] = clamp((t - hit[4]) / 2.400);
    for (let n = 0; n < 4; n++) s[LABEL + n] = ease((t - hit[n] - .800) / .6) * (1 - ease((t - leave[n]) / .5));
    s[LABEL + 4] = s[LABEL + 5] = ease((t - hit[4] - 2) / .8);
    return s;
  }
  const camera = (time, s) => film.camera([s[0] + Math.sin(time * .13) * 1.300, s[1] + Math.sin(time * .19) * .5, s[2]], [s[3], s[4], s[5]]);
  const peak = [9, 20.500, 0], crown = put => pages.map(p => put(...onPage(p, 0, 21)));
  const tags = names && createTags(film, names, () => [null, null, null, null, ...crown(camera(0, state(length)))]);

  function draw(time, s) {
    if (!film.begin()) return;
    const put = camera(time, s), { path, dot, light, shape } = film, book = s[BOOK], link = s[LINK], seal = ease(s[SEAL]), check = s[CHECK];
    const calm = ease(link * 1.300) * (1 - ease(book * 1.600)), gone = ease(book * 2.200);

    /* The ground line of the timeline, with its ticks */
    const under = (1 - gone) * blend(.8, .3, calm);
    path([put(-36, 0, 0), put(36, 0, 0)], 1, under, line);
    for (let i = -34; i <= 34; i += 6.800) path([put(i, 0, 0), put(i, -.9, 0)], 1, under, line);

    /* The sheets of the two reports */
    pages.forEach((p, n) => {
      const k = ease((book - .42) / .5); if (k <= 0) return;
      const at = (x, y) => put(...onPage(p, x, y)), deepth = n ? 8 : 0;
      shape([at(-8.600, 20.900), at(8.600, 20.900), at(8.600, blend(20.900, deepth ? 7.400 : .3, k)), at(-8.600, blend(20.900, deepth ? 7.400 : .3, k))], "#0d1626", .92 * k, "#5b93e0", .85 * k, 1.200);
    });

    /* A line of light passes over the timeline while nothing else happens, and over the incident when it is checked */
    const band = (time * 9) % 96 - 48, scan = blend(-20, 20, ease(check));
    const where = d => {
      const k = d.b ? ease((link * 1.700 - d.late * .5) / 1.100) : 0, q = ease((book * 1.900 - (d.a[0] + 34) / 68 * .8) / 1);
      let [x, y, z] = d.a;
      if (k) { x = blend(x, d.b[0], k); y = blend(y, d.b[1], k) + Math.sin(Math.PI * k) * 3; z = blend(z, d.b[2], k); }
      if (q) { x = blend(x, d.c[0], q); y = blend(y, d.c[1], q) + Math.sin(Math.PI * q) * 4; z = blend(z, d.c[2] - .05, q); }
      return [x, y, z, q];
    };
    const center = put(...hub), places = alerts.map(where), dead = d => d.b ? clamp((scan - d.b[0]) / 2.500 + .5) * (check > 0 ? 1 : 0) : 0;

    /* The links from the alerts to the message */
    alerts.forEach((d, i) => {
      const k = ease((link * 1.700 - .75 - d.late * .4) / .6) * (1 - gone); if (k <= 0) return;
      const safe = dead(d), to = places[i], color = safe > .5 ? "#5b93e0" : red, a = hub, line = Array.from({ length: 13 }, (_, j) => { const q = j / 12 * k; return put(blend(a[0], to[0], q), blend(a[1], to[1], q) + Math.sin(Math.PI * q) * 1.200, blend(a[2], to[2], q)); });
      path(line, 1.500, k * blend(.85, .45, Math.max(seal * .6, safe)), color, true);
      const q = (time * .4 + d.late) % 1; if (k === 1 && !safe && seal < .5) { const p = line[Math.round((1 - q) * 12)]; light(p, 9, .8 * (1 - seal * 2)); }
    });

    /* The events */
    for (const d of dots) {
      const [x, y, z, q] = where(d), p = put(x, y, z); if (!p) continue;
      const lit = Math.max(0, 1 - Math.abs(x - band) / 5) * (1 - ease(s[ALERT] * 3)), own = d.b ? ease((s[ALERT] * 1.800 - d.late * 6) / .8) : 0, safe = dead(d), head = q > .5 && d.c[3];
      const r = Math.max(1, p[2] * blend(.27, .22, q));
      if (own && q < .6) {
        const color = safe > .5 ? ice : red, big = r * blend(1.250, 1.900, ease(link * 1.500));
        light(p, big * 5, own * .6 * (1 - q) * (1 - seal * .5), color); dot(p, big, own * (1 - q * .5), color); dot(p, big * .45, own * (1 - q), pale);
      } else dot(p, r, (d.twin ? 1 - q : 1) * blend(blend(.62 + lit * .4, .16, calm), head ? 1 : .72, q), head ? "#e2e8f0" : lit > .4 ? ice : q > .5 ? "#8fb6ea" : y > 9 ? "#5b93e0" : deep, true);
    }

    /* The message at the center: an envelope */
    const shown = ease((link - .45) / .35) * (1 - gone);
    if (shown > 0 && center) {
      const c = check > 0 && scan > 0 ? ice : red, at = (x, y) => put(hub[0] + x, hub[1] + y, hub[2] - .3), a = 3.100 * blend(.6, 1, shown), b = 2.050 * blend(.6, 1, shown);
      light(center, center[2] * 6, .5 * shown * (1 - seal * .4), c);
      shape([at(-a, -b), at(a, -b), at(a, b), at(-a, b)], "#0d1626", shown, c, shown, 1.800);
      path([at(-a, b), at(0, -.1), at(a, b)], 1.800, shown, c);
    }

    /* The barrier: it closes from both sides, and nothing gets out */
    if (seal > 0 && !(gone >= 1)) {
      const ring = (y, r, k) => Array.from({ length: 61 }, (_, i) => { const g = Math.PI / 2 + (i / 60 - .5) * 6.2832 * k; return put(hub[0] + Math.cos(g) * r, hub[1] + y, hub[2] + Math.sin(g) * r * .62); });
      const k = 1 - gone;
      for (const [y, alpha] of [[-9, .95], [0, .22], [9, .95]]) path(ring(y, 17, seal), y ? 1.800 : 1, alpha * k, ice, !!y);
      for (let i = 0; i < 30; i++) { const g = Math.PI / 2 + (i / 30 - .5) * 6.2832; if (Math.abs(i / 30 - .5) * 2 > seal) continue; const x = hub[0] + Math.cos(g) * 17, z = hub[2] + Math.sin(g) * 10.540; path([put(x, hub[1] - 9, z), put(x, hub[1] + 9, z)], 1, (z < hub[2] ? .20 : .38) * k, "#5b93e0"); }
    }
    /* The check: a sheet of light through the incident */
    if (check > 0 && check < 1) {
      const a = Math.sin(Math.PI * check), corners = [put(scan, hub[1] - 9, hub[2] - 9), put(scan, hub[1] + 9, hub[2] - 9), put(scan, hub[1] + 9, hub[2] + 9), put(scan, hub[1] - 9, hub[2] + 9)];
      shape(corners, ice, .16 * a, ice, .8 * a, 1.500);
    }

    if (tags) {
      const spot = [put(...peak), put(hub[0], hub[1] + 8.500, hub[2]), put(hub[0], hub[1] + 9.500, hub[2]), put(hub[0], hub[1] + 9.500, hub[2]), ...crown(put)];
      spot.forEach((p, n) => tags.draw(n, p, s[LABEL + n], n > 3 ? 1 : 0, n < 2 ? red : ice));
    }
    pen.globalAlpha = 1;
  }
  return { state, draw, film, first: [-30, 6, -46, 3, 8, 0], length, stops, labels: () => tags.all(), chapters: [0, ...leave, length] };
}
