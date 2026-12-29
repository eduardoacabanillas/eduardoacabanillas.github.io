/* A cargo airfield at night, drawn with WebGL and no libraries.
   Everything is built here from simple shapes: the runway, the ramp, the freighters, the mountains and every light.
   It is not a real airport, and the planes and the network traffic are made up.
   Distances are in meters. The runway runs along z, away from the camera, and x grows to the right. */

const flood = [[212, 24, -250], [212, 24, -345], [212, 24, -440], [212, 24, -535], [212, 24, -630], [212, 24, -725], [212, 24, -820], [212, 24, -930]];
const list = a => a.map(p => `vec3(${p.map(n => n.toFixed(1)).join(",")})`);

const shared = `
precision highp float;
uniform vec2 size, center;
uniform float focal, time, yaw;
uniform vec3 eye, beam;
const vec3 BG = vec3(7., 11., 20.) / 255., STEEL = vec3(26., 43., 66.) / 255., BLUE = vec3(59., 130., 246.) / 255., ICE = vec3(125., 211., 252.) / 255.;
const vec3 LAMP = vec3(.80, .90, 1.);
const vec3 HAZE = vec3(.050, .098, .175);
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
float haze(float d) { return 1. - exp(-pow(d / 2600., 1.25)); }
vec3 tone(vec3 c) { return 1. - exp(-c * 1.25); }
/* The eight light masts on the ramp */
vec3 lamps(vec3 p, vec3 n) {
  vec3 sum = vec3(0.);
  ${list(flood).map(f => `{ vec3 d = ${f} - p; float q = dot(d, d); sum += LAMP * max(dot(n, d) / sqrt(q), 0.) / (1. + q * .0013); }`).join("\n  ")}
  return sum * 2.6;
}`;
/* Where a point in the world lands on the screen. The horizon always goes through the middle of the box. */
const place = `
vec3 view(vec3 p) { p -= eye; float c = cos(yaw), s = sin(yaw); return vec3(c * p.x - s * p.z, p.y, -(s * p.x + c * p.z)); }
vec4 screen(vec3 v) { return vec4((center * 2. / size - 1.) * v.z + 2. * focal * v.xy / size, 1.0004 * v.z - 4., v.z); }`;

/* ---------- Sky, mountains and ground, in one pass ---------- */
const groundPixel = shared + `
vec3 sky(vec3 d) {
  float up = max(d.y, 0.), side = d.x / max(-d.z, .2);
  vec3 c = mix(vec3(.052, .108, .205), BG * .75, smoothstep(0., .34, pow(up, .72)));
  c += vec3(.045, .105, .20) * exp(-up * 15.) * (.45 + .55 * exp(-(side - .10) * (side - .10) * 5.));
  return c;
}
float ridge(float x, float seed) { return noise(vec2(x * 2.3, seed)) * .50 + (1. - abs(noise(vec2(x * 6.1, seed + 3.)) * 2. - 1.)) * .27 + noise(vec2(x * 15., seed + 7.)) * .14 + noise(vec2(x * 41., seed + 9.)) * .06 + noise(vec2(x * 110., seed + 5.)) * .03; }
float band(float x, float half2, float f) { return clamp((half2 - abs(x)) / f + .5, 0., 1.); }
float box2(vec2 p, vec2 a, vec2 b, vec2 f) { vec2 m = (a + b) * .5, h = abs(b - a) * .5; return band(p.x - m.x, h.x, f.x) * band(p.y - m.y, h.y, f.y); }
float stripes(float z, float step2, float on, float f) { float q = (fract(z / step2) - .5) * step2; return mix(clamp((on * .5 - abs(q)) / f + .5, 0., 1.), on / step2, smoothstep(step2 * .3, step2, f)); }
void main() {
  vec2 q = (gl_FragCoord.xy - center) / focal;
  float c = cos(yaw), s = sin(yaw);
  vec3 r = vec3(q, -1.); r = vec3(c * r.x + s * r.z, r.y, -s * r.x + c * r.z);
  vec3 d = normalize(r), col;
  float ang = d.x / -d.z;
  if (r.y > 0.) {
    col = sky(d);
    vec2 cell = floor(d.xy / -d.z * 210.), o = d.xy / -d.z * 210. - cell - .5; float st = hash(cell + 17.3);
    col += vec3(.65, .80, 1.) * step(.985, st) * smoothstep(.22, .0, length(o - (hash(cell + 3.1) - .5) * .5)) * smoothstep(.12, .42, r.y) * .5 * fract(st * 917.);
    /* Mountains in five layers. Each one closer is lower and darker, with haze settling between them. */
    float a = 1.2 / focal;
    vec3 land = vec3(0.); float rest = 1.;
    if (r.y < .21) for (int i = 0; i < 5; i++) {
      float f = 4. - float(i), high = (.052 - f * .0095) + ridge(ang * (1. + f * .28) + f * 5.3 + .4, f * 13.7 + 2.) * (.150 - f * .026);
      float down = high - r.y; if (down < -a) continue;
      float fold = ang + down * (noise(vec2(ang * 9., f)) - .5) * 2.6, slope = ridge((fold + .010) * (1. + f * .28) + f * 5.3 + .4, f * 13.7 + 2.) - ridge(fold * (1. + f * .28) + f * 5.3 + .4, f * 13.7 + 2.);
      vec3 body = mix(vec3(.048, .092, .168), vec3(.012, .023, .044), f / 4.);
      body += vec3(.055, .095, .155) * clamp(slope * 4.5, -.4, 1.) * exp(-down * 20.) * (1. - f * .16);
      body = mix(body, vec3(.062, .122, .215) * (1. - f * .07), smoothstep(.0, 1., 1. - r.y / max(high, .001)) * .62);
      float cover = smoothstep(-a, a, down); land += rest * cover * body; rest *= 1. - cover;
      if (rest < .004) break;
    }
    col = land + col * rest;
    col = mix(vec3(.060, .115, .200), col, smoothstep(-.004, .030, r.y));
  } else {
    float t = eye.y / max(-r.y, 1e-4); vec3 p = eye + r * t;
    float px = t / focal, fz = max(px * t / eye.y, .05), fx = max(px, .05); vec2 f = vec2(fx, fz), g = p.xz;
    float runway = band(g.x, 23., fx) * step(-3100., g.y), taxi = band(g.x - 82., 11., fx);
    float link = (band(g.y + 190., 11., fz) + band(g.y + 760., 11., fz) + band(g.y + 1500., 11., fz)) * step(20., g.x) * step(g.x, 110.);
    float ramp = box2(g, vec2(106., -1040.), vec2(262., -170.), f);
    float paved = clamp(runway + taxi + link + ramp, 0., 1.);
    float grain = noise(g * .9) * smoothstep(3., .2, fz), patch2 = noise(g * vec2(.035, .012)) * .6 + noise(g * vec2(.11, .05)) * .4;
    vec3 base = mix(vec3(.026, .044, .072) * (.45 + .7 * noise(g * .05) + .5 * noise(g * vec2(.21, .13)) * smoothstep(9., 2., fz)), vec3(.066, .082, .108) * (.75 + .3 * patch2 + .22 * grain), paved);
    /* Joints between the concrete slabs on the ramp */
    base *= 1. - .22 * ramp * max(1. - stripes(g.x, 15., 14.6, fx), 1. - stripes(g.y, 15., 14.6, fz)) * smoothstep(4., 1., fz);
    /* Paint */
    float paint = band(g.x, .5, fx) * stripes(g.y, 50., 30., fz) * step(g.y, -110.);
    paint += band(abs(g.x) - 21.5, .45, fx) * step(-3000., g.y);
    paint += box2(vec2(abs(g.x), g.y), vec2(4., -105.), vec2(20., -62.), f) * stripes(abs(g.x) - 4., 3.4, 1.9, fx);
    paint += box2(vec2(abs(g.x), g.y), vec2(8., -430.), vec2(15., -375.), f) + box2(vec2(abs(g.x), g.y), vec2(8., -250.), vec2(14., -228.), f) * stripes(abs(g.x) - 8., 3., 1.8, fx);
    float line2 = band(g.x - 82., .25, fx) + ramp * band(g.x - 124., .25, fx);
    vec3 lit = g.x > -60. && g.y > -1700. ? lamps(p, vec3(0., 1., 0.)) * smoothstep(-60., 20., g.x) * smoothstep(-1700., -1400., g.y) : vec3(0.);
    vec3 light = lit * (.62 + 1.15 * ramp) + vec3(.17, .26, .42);
    /* The landing lights of the plane on the runway */
    vec2 ahead = vec2(g.x - beam.x, beam.y - g.y); light += LAMP * beam.z * smoothstep(0., 24., ahead.y) * exp(-ahead.y * .013) * exp(-pow(ahead.x / (5. + max(ahead.y, 0.) * .22), 2.)) * 2.6;
    col = base * light * 1.9 + (vec3(.62, .70, .80) * paint * runway * .62 + ICE * line2 * .26 * paved) * (light * .8 + .10);
    /* Wet pavement gives the sky back, more so far away and in the puddles */
    vec3 up = normalize(vec3(d.x, -d.y, d.z));
    float grazing = pow(1. - up.y, 5.), wet = smoothstep(.40, .72, patch2);
    col += sky(up) * (grazing + .05 * paved) * mix(.12, .75 + .75 * wet, paved);
    /* Thin fog close to the ground, moving slowly and catching the ramp lights */
    float far2 = length(p - eye), mist = noise(g * vec2(.006, .0028) + vec2(time * .010, time * .022)) * .6 + noise(g * vec2(.017, .007) - vec2(time * .02, 0.)) * .4;
    float fog = smoothstep(180., 1500., far2) * smoothstep(.34, .85, mist) * .30;
    col = mix(col, HAZE * (.8 + 1.4 * lit * .20), fog);
    col = mix(col, vec3(.060, .115, .200), haze(far2) * .96);
  }
  col = max(col, BG * .62);
  col = tone(col) + (hash(gl_FragCoord.xy + fract(time)) - .5) / 200.;
  gl_FragColor = vec4(col, 1.);
}`;

/* ---------- Buildings and planes ---------- */
const solidVertex = shared + place + `
attribute vec3 at, normal; attribute float kind;
uniform mat4 model; uniform float flip;
varying vec3 p, n, o; varying float k, w;
void main() {
  vec4 m = model * vec4(at, 1.); n = mat3(model) * normal; o = at; k = kind; p = m.xyz;
  vec3 q = p; q.y *= flip;
  vec3 v = view(q); w = v.z; gl_Position = screen(v);
}`;
const solidPixel = shared + `
uniform float flip, own;
varying vec3 p, n, o; varying float k, w;
void main() {
  if (p.y < -.01) discard;
  vec3 N = normalize(n), V = normalize(eye - p), base = vec3(.50, .55, .62), glow = vec3(0.);
  float shine = .5;
  if (k > .5 && k < 1.5) base = vec3(.34, .38, .44);            /* wings */
  else if (k > 1.5 && k < 2.5) base = vec3(.060, .115, .235);    /* tail */
  else if (k > 2.5 && k < 3.5) { base = vec3(.030, .036, .046); }/* engine openings, wheels, cockpit glass */
  else if (k > 3.5 && k < 4.5) {                                 /* hangars and the sorting building */
    shine = .08; base = vec3(.105, .130, .170) * (.86 + .14 * step(.5, fract(p.z / 3.)));
    if (N.x < -.5) {
      float bay = p.z / 13., id = floor(bay), u = abs(fract(bay) - .5) * 13., f = w / focal * 1.2;
      float open = step(.26, hash(vec2(id, 3.))), door = clamp((4.2 - u) / f + .5, 0., 1.) * clamp((7.2 - p.y) / f + .5, 0., 1.);
      float panel = .72 + .28 * smoothstep(0., 7., 7.2 - p.y) - .10 * step(.92, fract(p.y / 1.5));
      glow += mix(vec3(1., .93, .84), LAMP, hash(vec2(id, 8.)) * .7) * door * open * panel * (.55 + .5 * hash(vec2(id, 5.))) * 1.5;
      glow += LAMP * clamp((.5 - abs(p.y - 10.6)) / f + .5, 0., 1.) * .34;
      glow += vec3(1., .94, .86) * exp(-max(p.y - 7.2, 0.) * .55) * .075 * step(7.2, p.y);
      base *= 1. - door * .7;
    }
    if (N.y > .5) base *= .35;
  } else if (k > 4.5) { base = vec3(.02); glow = mix(ICE, vec3(1.), .35) * (.55 + .25 * step(.12, fract(atan(o.x - 238., o.z + 1150.) * 2.)));  shine = 0.; }
  vec3 light = lamps(p, N) * .62 + vec3(.13, .20, .33) * (.6 + .4 * N.y) + vec3(.10, .17, .28) * max(-N.z, 0.);
  /* A departing plane carries its own lights, which shine on the tail and along the wings */
  light += own * (vec3(.34, .45, .66) * (.55 + .45 * N.y) + vec3(.30, .40, .60) * max(N.z, 0.) + LAMP * step(1.5, k) * step(k, 2.5) * 2.2);
  /* The painted stripe along the body */
  if (k < .5) base = mix(base, vec3(.075, .150, .300), smoothstep(.08, -.08, o.y + .9 + .045 * o.z));
  vec3 col = base * light * 1.5 + glow;
  float edge = pow(1. - max(dot(N, V), 0.), 3.);
  col += (vec3(.13, .26, .46) + lamps(p, N) * .05) * edge * shine * 1.5;
  col = mix(col, vec3(.060, .125, .235), haze(length(p - eye)));
  col = tone(col);
  gl_FragColor = flip > 0. ? vec4(col, 1.) : vec4(col, .36 * exp(-p.y * .040) * smoothstep(60., 260., w));
}`;

/* ---------- Lights ---------- */
const lightVertex = shared + place + `
attribute vec3 at, tint; attribute vec4 info; /* corner, size, seed. A seed over 1 blinks. */
uniform float flip, dot2;
varying vec2 c; varying vec3 color;
void main() {
  vec3 q = at; float m = 1.;
  if (flip < 0.) q.y = -q.y - .2;
  vec3 v = view(q);
  float real = info.z * focal / max(v.z, 1.), r = clamp(real * 1.45, 3.2 * dot2, 80. * dot2), power = clamp(pow(real / r, .42), .26, 1.3);
  float on = info.w > 1. ? pow(max(sin(time * 2.4 + info.w * 40.), 0.), 18.) * 1.8 : .86 + .14 * sin(time * (1. + info.w * 2.) + info.w * 90.);
  c = info.xy; color = tint * power * on * mix(1., .45, haze(v.z));
  vec2 stretch = vec2(r);
  if (flip < 0.) { stretch *= vec2(.62, 1. + 3.4 * smoothstep(1.5 * dot2, 9. * dot2, real)); color *= .40 * smoothstep(2300., 900., v.z) * mix(1., .35, step(at.x, -60.)); }
  gl_Position = screen(v); color *= smoothstep(-.80, -.38, gl_Position.y / gl_Position.w); gl_Position.xy += info.xy * stretch * 2. / size * gl_Position.w;
  if (v.z < 6.) gl_Position = vec4(2., 2., 2., 1.);
}`;
const lightPixel = `
precision highp float;
varying vec2 c; varying vec3 color;
uniform float flip;
void main() {
  float r = length(c); if (r > 1.) discard;
  float l = flip < 0. ? exp(-r * r * 4.) * 1.15 : exp(-r * r * 95.) * 2.2 + exp(-r * 5.) * .62;
  gl_FragColor = vec4((color + l * l * .35 * step(0., flip) * min(1., max(color.r, max(color.g, color.b)))) * l * (1. - r), 1.);
}`;

/* ---------- Connections between the planes and the buildings, and the light trail behind a departure ---------- */
const lineVertex = shared + place + `
attribute vec3 at, next; attribute vec4 info; /* side, how far along, seed, kind */
uniform float wide;
varying vec4 i; varying float deep;
void main() {
  vec3 a = view(at), b = view(next); deep = a.z; i = info;
  a.z = max(a.z, 1.); b.z = max(b.z, 1.);
  vec2 d = normalize(b.xy / b.z - a.xy / a.z + vec2(1e-7));
  gl_Position = screen(a); gl_Position.xy += vec2(-d.y, d.x) * info.x * wide * 2. / size * gl_Position.w;
}`;
const linePixel = `
precision highp float;
uniform float time; uniform vec2 roll;
varying vec4 i; varying float deep;
const vec3 BLUE = vec3(.231, .510, .965), ICE = vec3(.490, .827, .988);
void main() {
  float x = abs(i.x), core = exp(-x * x * 34.), l; vec3 col;
  if (i.w > .5) {
    float now = i.w > 1.5 ? roll.y : roll.x, age = now - i.y;
    l = step(0., age) * exp(-age * mix(.42, .17, i.z)) * (.75 + 1.4 * exp(-age * 3.)) * smoothstep(60., 220., deep) * (i.z > .5 ? 1.5 : .6);
    col = mix(ICE, vec3(.95, .98, 1.), exp(-age * 1.1)); core += exp(-x * x * 5.) * .16;
  } else {
    float pk = exp(-(1. - fract(i.y - time * .11 - i.z * 5.)) * 24.), ends = smoothstep(0., .06, i.y) * smoothstep(1., .94, i.y);
    l = ends * (.42 + pk * 1.6); col = mix(mix(BLUE, ICE, .5), vec3(.94, .98, 1.), pk);
  }
  gl_FragColor = vec4(col * l * core, 1.);
}`;

/* ---------- Shapes ---------- */
const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
function mesh() {
  const at = [], normal = [], kind = [];
  const tri = (a, b, c, k, n) => { n ??= Array(3).fill(unit(cross(sub(b, a), sub(c, a)))); at.push(...a, ...b, ...c); normal.push(...n.flat()); kind.push(k, k, k); };
  const quad = (a, b, c, d, k, n) => { tri(a, b, c, k, n && [n[0], n[1], n[2]]); tri(a, c, d, k, n && [n[0], n[2], n[3]]); };
  /* A tube through rings of [z, y, radius across, radius up] */
  const tube = (rings, k, x = 0, sides = 20) => rings.slice(1).forEach((b, i) => {
    const a = rings[i], lean = (a[2] - b[2]) / (b[0] - a[0] || 1);
    const p = ([z, y, rx, ry], j) => { const t = j / sides * Math.PI * 2; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry, z]; };
    const n = j => { const t = j / sides * Math.PI * 2; return unit([Math.cos(t), Math.sin(t), lean]); };
    for (let j = 0; j < sides; j++) quad(p(a, j), p(b, j), p(b, j + 1), p(a, j + 1), k, [n(j), n(j), n(j + 1), n(j + 1)]);
  });
  /* A flat, tapered piece between two sections of [x, y, z at the front, z at the back, thickness] */
  const blade = (a, b, k, tall) => {
    const c = ([x, y, z1, z2, t]) => { const m = z1 + (z2 - z1) * .32, s = tall ? [t, 0, 0] : [0, t, 0]; return [[x, y, z1], [x + s[0], y + s[1], m], [x, y, z2], [x - s[0], y - s[1], m]]; };
    const p = c(a), q = c(b);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(p[i], q[i], q[j], p[j], k); }
    quad(q[0], q[1], q[2], q[3], k);
  };
  const box = ([x1, x2], [y1, y2], [z1, z2], k) => {
    const v = (x, y, z) => [x ? x2 : x1, y ? y2 : y1, z ? z2 : z1];
    for (const [f, n] of [[[[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [-1, 0, 0]], [[[1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0]], [1, 0, 0]], [[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [0, 0, 1]], [[[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], [0, 0, -1]], [[[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], [0, 1, 0]]]) quad(...f.map(c => v(...c)), k, Array(4).fill(n));
  };
  return { at, normal, kind, tube, blade, box, quad };
}
/* A twin-engine freighter, nose toward -z, wheels at y = 0 minus the ride height added when it is placed */
function plane() {
  const m = mesh();
  m.tube([[-27, -.5, .05, .05], [-26.6, -.42, .75, .7], [-25.6, -.25, 1.45, 1.4], [-24, -.05, 2.05, 2.05], [-22, .05, 2.4, 2.45], [-19, .1, 2.52, 2.62], [10, .1, 2.52, 2.62], [15, .35, 2.3, 2.35], [20, .9, 1.65, 1.7], [25, 1.5, .85, .9], [28, 1.85, .22, .25]], 0);
  m.tube([[-25.05, .95, 1.05, .34], [-24.3, 1.2, 1.5, .50], [-23.4, 1.5, 1.5, .50]], 3);
  for (const s of [-1, 1]) {
    m.blade([s * 1.8, -1.2, -7, 6, .62], [s * 8.5, -.55, -2.6, 6.2, .42], 1); m.blade([s * 8.5, -.55, -2.6, 6.2, .42], [s * 23.4, 1.1, 6.6, 9.8, .16], 1);
    m.blade([s * 23.4, 1.1, 7, 9.8, .14], [s * 24.2, 4, 10, 11.6, .06], 2, true);
    m.blade([s * .9, 1.6, 19.5, 26, .28], [s * 9.2, 2.6, 25.2, 28, .10], 1);
    m.tube([[-8.4, -2.4, 1.32, 1.32], [-7.6, -2.4, 1.52, 1.52], [-4.6, -2.4, 1.44, 1.44], [-2.2, -2.3, .85, .85]], 0, s * 8, 16);
    m.tube([[-8.38, -2.4, .02, .02], [-8.36, -2.4, 1.2, 1.2]], 3, s * 8, 16);
    m.box([s * 8 - .22, s * 8 + .22], [-1.6, -.6], [-6.4, -1], 1);
    m.box([s * 4.4 - .5, s * 4.4 + .5], [-5, -1.4], [1.2, 4.2], 3);
  }
  m.box([-.3, .3], [-5, -2], [-19.6, -18.4], 3);
  m.blade([0, 2.2, 13.5, 24.4, .42], [0, 10.6, 23.2, 28.6, .16], 2, true);
  return m;
}
const stands = [-262, -330, -398, -466, -602, -670, -806];
const jet = (x, z) => [x, 5, z];
function town() {
  const m = mesh();
  m.box([262, 430], [0, 17], [-560, -215], 4); m.box([262, 400], [0, 24], [-705, -578], 4); m.box([262, 430], [0, 15], [-1010, -730], 4);
  m.box([285, 330], [17, 21], [-470, -300], 4);
  /* The control tower */
  m.tube([[0, 0, 0, 0], [0, 0, 0, 0]], 4);
  m.box([234, 242], [0, 44], [-1154, -1146], 4); m.box([230.5, 245.5], [44, 45.5], [-1157.5, -1142.5], 4); m.box([231.5, 244.5], [45.5, 50], [-1156.5, -1143.5], 5); m.box([230, 246], [50, 51.4], [-1158, -1142], 4);
  /* Masts, and tugs with carts on the ramp */
  for (const [x, , z] of flood) m.box([x - .35, x + .35], [0, 24], [z - .35, z + .35], 4);
  for (const [x, z] of [[236, -290], [232, -372], [238, -508], [231, -640], [236, -760], [152, -556], [148, -720]]) { m.box([x, x + 2.2], [.3, 2.2], [z, z + 3.6], 4); for (let i = 1; i < 4; i++) m.box([x, x + 2.2], [.5, 2.9], [z + i * 4.4, z + i * 4.4 + 3.4], 1); }
  return m;
}

/* Every light that stays in place: [x, y, z, size, r, g, b, seed] */
const white = [.92, .96, 1], blue = [.16, .42, 1], ice = [.42, .76, 1], warm = [1, .86, .68], red = [1, .20, .16];
function lamps2() {
  const out = [], put = (x, y, z, size, c, dim = 1, seed) => out.push([x, y, z, size, ...c.map(v => v * dim), seed ?? out.length * .618034 % 1]);
  for (let z = -60; z > -3100; z -= 60) for (const x of [-25.5, 25.5]) put(x, .5, z, 4.2, white, 1);
  for (let z = -90; z > -3000; z -= 30) put(0, .1, z, 1.7, white, .6);
  for (let x = -22; x <= 22; x += 4) put(x, .3, -58, 2.2, white, .8);
  /* The touchdown zone */
  for (let z = -120; z > -780; z -= 30) for (const s of [-1, 1]) for (const x of [10, 11.5, 13]) put(s * x, .1, z, 1.1, white, .45);
  for (let z = -20; z > -2600; z -= 30) for (const x of [70, 94]) if (!(x === 70 && [190, 760, 1500].some(c => Math.abs(z + c) < 16))) put(x, .5, z, 3, blue, 1.25);
  for (const c of [190, 760, 1500]) for (let x = 34; x < 70; x += 12) for (const s of [-13, 13]) put(x, .5, -c + s, 3, blue, 1.2);
  for (let z = -170; z >= -1040; z -= 30) put(106, .5, z, 2.4, blue, 1);
  /* A taxiway on the far side, and the perimeter road */
  for (let z = -1150; z > -2800; z -= 42) { put(-120, .5, z, 2.4, blue, .9); put(-144, .5, z, 2.4, blue, .9); }
  /* Approach slope lights: two white and two red means the height is right */
  [0, 1, 2, 3].forEach(i => put(-36 - i * 7, .8, -640, 3.4, i < 2 ? red : white, .8));
  for (const [x, y, z] of flood) for (const o of [-1.6, 0, 1.6]) put(x, y, z + o, 9.5, white, .8);
  for (let z = -225; z > -1000; z -= 26) put(261, 12.6, z, 3.2, warm, .6);
  put(238, 53, -1150, 5, red, .8, 1.3); put(300, 25, -640, 4, red, .7, 1.6);
  /* Town and highway lights in front of the mountains */
  let n = 7; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 1050; i++) { const z = -2300 - rnd() ** 1.3 * 5200, x = (rnd() ** 1.25 * 2.35 - 1.05) * -z; if (Math.abs(x) < 60 && z > -3300) continue; put(x, 3 + rnd() * 14 + (rnd() < .16 ? rnd() ** 2 * 260 : 0), z, 6 + rnd() * 11, rnd() < .32 ? warm : rnd() < .5 ? ice : white, (.10 + rnd() ** 2.5 * .95) * Math.min(1, Math.max(.15, 1.2 + x / -z * 1.2))); }
  return out;
}

/* A departure: how far along the runway, how high and how it leans after u seconds */
function course(u) {
  const go = u < 15 ? 1.75 * u * u : 393.75 + (u - 15) * 52.5, up = Math.max(0, u - 12.5), climb = up * up * 1.3 / (1 + up * .06), turn = Math.max(0, u - 18);
  return { x: turn * turn * 1.35, y: 5 + climb, z: 70 - go, pitch: Math.min(.24, up * .075), roll: -Math.min(.45, turn * .07), yaw: -Math.min(.75, turn * .05) };
}
const every = 46, lasts = 40;
function pose({ x, y, z, pitch = 0, roll = 0, yaw = 0 }) {
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll);
  /* roll around z, then pitch around x, then yaw around y */
  const X = [e, f, 0], Y = [-f, e, 0], Z = [0, 0, 1];
  const turn = ([p, q, r]) => { const q2 = c * q - d * r, r2 = d * q + c * r; return [a * p + b * r2, q2, -b * p + a * r2]; };
  return new Float32Array([...turn(X), 0, ...turn(Y), 0, ...turn(Z), 0, x, y, z, 1]);
}
const carry = (m, [x, y, z]) => [0, 1, 2].map(i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);

function lines() {
  const at = [], next = [], info = [], index = [];
  const ribbon = (pts, along, seed, kind) => {
    const base = at.length / 3;
    pts.forEach((p, i) => { const q = pts[i + 1] || p.map((v, j) => 2 * v - pts[i - 1][j]); for (const s of [-1, 1]) { at.push(...p); next.push(...q); info.push(s, along[i], seed, kind); } if (i) { const k = base + i * 2; index.push(k - 2, k - 1, k, k, k - 1, k + 1); } });
  };
  const roof = z => [268, 25, z], tower = [238, 47, -1150], jets = stands.map(z => [170, 11, z]);
  const pairs = [[jets[0], roof(-300)], [jets[1], roof(-300)], [jets[2], roof(-440)], [jets[3], roof(-440)], [jets[4], roof(-640)], [jets[5], roof(-640)], [jets[6], roof(-860)], [roof(-300), roof(-640)], [roof(-440), roof(-640)], [roof(-640), roof(-860)], [roof(-860), tower], [roof(-640), tower], [jets[3], tower]];
  pairs.forEach(([a, b], n) => {
    const far = Math.hypot(...sub(a, b)), pts = [], along = [];
    for (let i = 0; i <= 32; i++) { const t = i / 32; pts.push(a.map((v, j) => v + (b[j] - v) * t + (j === 1 ? Math.sin(Math.PI * t) * (5 + far * .065) : 0))); along.push(t); }
    ribbon(pts, along, n * .618034 % 1, 0);
  });
  for (const kind of [1, 2]) for (const [spot2, seed] of [[[0, -1, 20], 1], [[-23.5, 1, 9], 0], [[23.5, 1, 9], 0]]) {
    const pts = [], along = [];
    for (let u = 0; u <= lasts; u += .25) { pts.push(carry(pose(course(u)), spot2)); along.push(u); }
    ribbon(pts, along, seed, kind);
  }
  return { at, next, info, index, nodes: [...jets, roof(-300), roof(-440), roof(-640), roof(-860), tower] };
}

/* canvas: where to draw. box: an element whose middle is on the horizon, where the runway ends, and whose width sets the zoom.
   Returns null when this computer can't draw it well, so the still picture stays. */
export function createAirfield(canvas, box) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: true, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  /* Drawing this without a graphics card would make the page slow */
  const card = gl.getExtension("WEBGL_debug_renderer_info");
  if (card && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gl.getParameter(card.UNMASKED_RENDERER_WEBGL))) return null;
  const quiet = gl.getExtension("KHR_parallel_shader_compile"); /* prepare in the background */
  const build = (vertex, pixel, names) => {
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, pixel]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(program, s); }
    names.forEach((n, i) => gl.bindAttribLocation(program, i, n));
    gl.linkProgram(program);
    return { program, at: {} };
  };
  const ground = build("attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}", groundPixel, ["p"]);
  const solid = build(solidVertex, solidPixel, ["at", "normal", "kind"]);
  const light = build(lightVertex, lightPixel, ["at", "tint", "info"]);
  const line = build(lineVertex, linePixel, ["at", "next", "info"]);
  const all = [ground, solid, light, line];
  const buffers = {}, count = {};
  let ready = false, gone = false;
  const put = (name, data, kind = gl.ARRAY_BUFFER, Type = Float32Array, use = gl.STATIC_DRAW) => { buffers[name] ??= gl.createBuffer(); gl.bindBuffer(kind, buffers[name]); gl.bufferData(kind, new Type(data), use); };
  /* Two triangles for each light */
  const sprites = (name, set, use) => {
    const at = [], tint = [], info = [];
    for (const [x, y, z, size, r, g, b, seed] of set) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { at.push(x, y, z); tint.push(r, g, b); info.push(u, v, size, seed); }
    put(name + "At", at, gl.ARRAY_BUFFER, Float32Array, use); put(name + "Tint", tint, gl.ARRAY_BUFFER, Float32Array, use); put(name + "Info", info, gl.ARRAY_BUFFER, Float32Array, use);
    count[name] = at.length / 3;
  };
  /* Built in small steps, so the page never stops for it */
  const solids = (n, m) => { put(n + "At", m.at); put(n + "Normal", m.normal); put(n + "Kind", m.kind); count[n] = m.kind.length; };
  let ends = [];
  const steps = [
    ...all.map(p => () => { if (!gl.getProgramParameter(p.program, gl.LINK_STATUS)) return null; for (const n of ["size", "center", "focal", "time", "yaw", "eye", "beam", "model", "flip", "own", "dot2", "wide", "roll"]) p.at[n] = gl.getUniformLocation(p.program, n); }),
    () => { put("full", [-1, -1, 3, -1, -1, 3]); solids("jet", plane()); },
    () => solids("town", town()),
    () => { const w = lines(); put("lineAt", w.at); put("lineNext", w.next); put("lineInfo", w.info); put("lineIndex", w.index, gl.ELEMENT_ARRAY_BUFFER, Uint16Array); count.line = w.index.length; ends = w.nodes; },
    () => sprites("fixed", [...lamps2(), ...ends.map(([x, y, z], i) => [x, y, z, 3.6, ...ice, i * .37 % 1])]),
    () => { gl.disable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL); ready = true; }
  ];
  /* Does one step. True when everything is there, false while preparing, null if it can't work. */
  function prepare() {
    if (gone || gl.isContextLost()) return null;
    if (!ready && !(quiet && all.some(p => !gl.getProgramParameter(p.program, quiet.COMPLETION_STATUS_KHR))) && steps.shift()() === null) return null;
    return ready;
  }
  const feed = set => set.forEach(([name, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
  const rest = n => { for (let i = n; i < 3; i++) gl.disableVertexAttribArray(i); };
  const parked = stands.map((z, i) => pose({ x: 172 - (i % 3) * 1.5, y: 5, z, yaw: -Math.PI / 2 })), still2 = pose({ x: 0, y: 0, z: 0 });

  return {
    prepare,
    /* Draws one frame. True once there is a picture, false while preparing, null if it can't work. */
    draw({ time, sharp = 1, lean = [0, 0], spin = 0, land = 1, rise = 0 }) {
      if (gone || gl.isContextLost()) return null;
      if (!ready) return prepare() && false;
      const a = canvas.getBoundingClientRect(), b = box.getBoundingClientRect(), W = Math.round(a.width * sharp), H = Math.round(a.height * sharp);
      if (!W || !H) return true;
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      gl.viewport(0, 0, W, H);
      /* The camera comes in over the runway while land goes from 0 to 1, and climbs out along it with rise.
         In between it drifts slowly and follows the pointer a little. */
      const far = 1 - land;
      const eye = [31 + far * far * 130 + Math.sin(time * .045) * 6 + lean[0] * 6, 58 + far * far * 330 + Math.sin(time * .031 + 1) * 4 - lean[1] * 5 + rise ** 1.5 * 120, far ** 1.5 * 1300 - rise ** 1.4 * 420 + Math.sin(time * .026) * 12];
      const yaw = far * far * .055 + Math.sin(time * .038) * .012 + spin, x = (b.left + b.width / 2 - a.left) * sharp, y = (a.bottom - b.top - b.height / 2 + b.width * (far * far * .05 - rise * .26)) * sharp; /* the nose goes down, then up */
      const use = p => { gl.useProgram(p.program); gl.uniform2f(p.at.size, W, H); gl.uniform2f(p.at.center, x, y); gl.uniform1f(p.at.focal, b.width * sharp); gl.uniform1f(p.at.time, time); gl.uniform1f(p.at.yaw, yaw); gl.uniform3fv(p.at.eye, eye); gl.uniform3fv(p.at.beam, beam); };

      /* Two departures take turns */
      const when = [(time + 29) % every, (time + 29 + every / 2) % every], moving = when.filter(u => u < lasts).map(u => ({ u, m: pose(course(u)) })), glows = [];
      for (const { u, m } of moving) {
        const out = Math.max(0, Math.min(1, (lasts - u) / 6)), add = (p, size, c, dim, seed = .5) => glows.push([...carry(m, p), size, ...c.map(v => v * dim * out), seed]);
        add([0, 5.4, 2], 4, red, .9, 1.2); add([0, -3, 2], 4, red, .7, 1.75);
        add([-23.6, 1.2, 8.6], 4, white, 1, 1.45); add([23.6, 1.2, 8.6], 4, white, 1, 1.45);
        add([0, 1.9, 28.4], 3.4, white, .9); add([-4, -1.2, -7.2], 8, white, .9); add([4, -1.2, -7.2], 8, white, .9);
      }
      stands.forEach((z, i) => { if (i % 3 === 0) glows.push([172, 13, z, 3, ...red.map(v => v * .8), 1.1 + i * .13]); });
      /* Tugs on the ramp, and other traffic far away in the sky */
      for (let i = 0; i < 5; i++) { const s = (time * (5 + i) + i * 190) % 760, z = i % 2 ? -230 - s : -990 + s; glows.push([117 + i % 2 * 9, 1.3, z, 3.4, ...warm, .4], [117 + i % 2 * 9, 2.6, z, 2.4, 1, .62, .2, 1.2 + i * .11]); }
      for (let i = 0; i < 3; i++) { const s = (time * .006 + i * .37) % 1; glows.push([(-1.1 + s * 2.3) * 5200, 1150 + i * 420 + s * 260, -6200, 17, ...white.map(v => v * Math.sin(Math.PI * s) * .8), i ? .5 : 1.4]); }
      const low = moving.find(p => p.m[13] < 40), beam = low ? [low.m[12], low.m[14] - 8, 1 - low.m[13] / 40] : [0, 0, 0];
      sprites("moving", glows, gl.DYNAMIC_DRAW);

      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
      use(ground); feed([["full", 2]]); rest(1); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const bodies = () => {
        feed([["townAt", 3], ["townNormal", 3], ["townKind", 1]]); gl.uniformMatrix4fv(solid.at.model, false, still2); gl.uniform1f(solid.at.own, 0); gl.drawArrays(gl.TRIANGLES, 0, count.town);
        feed([["jetAt", 3], ["jetNormal", 3], ["jetKind", 1]]);
        [...parked, ...moving.map(p => p.m)].forEach((m, i) => { gl.uniform1f(solid.at.own, i < parked.length ? 0 : 1); gl.uniformMatrix4fv(solid.at.model, false, m); gl.drawArrays(gl.TRIANGLES, 0, count.jet); });
      };
      const lit = flip => {
        use(light); gl.uniform1f(light.at.flip, flip); gl.uniform1f(light.at.dot2, sharp);
        for (const n of ["fixed", "moving"]) { feed([[n + "At", 3], [n + "Tint", 3], [n + "Info", 4]]); gl.drawArrays(gl.TRIANGLES, 0, count[n]); }
      };
      /* First the reflections in the wet pavement, then the real thing on top */
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      use(solid); gl.uniform1f(solid.at.flip, -1); bodies();
      gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE); lit(-1);
      gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
      use(solid); gl.uniform1f(solid.at.flip, 1); bodies();
      gl.enable(gl.BLEND); gl.depthMask(false); lit(1);
      use(line); gl.uniform1f(line.at.wide, 2.4 * sharp); gl.uniform2f(line.at.roll, when[0], when[1]);
      feed([["lineAt", 3], ["lineNext", 3], ["lineInfo", 4]]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.lineIndex); gl.drawElements(gl.TRIANGLES, count.line, gl.UNSIGNED_SHORT, 0);
      return true;
    },
    /* Gives the memory on the graphics card back */
    dispose() { if (gone) return; gone = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); }
  };
}
