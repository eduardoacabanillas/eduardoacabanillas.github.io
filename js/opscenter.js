/* The operations center at the top of the page.
   The room is a picture (room.webp). On top of it, this draws what moves, in the right perspective:
   traffic on the map and in the network, charts, monitors that change, and their reflections in the desks and the floor.
   The camera drifts, follows the pointer and can be dragged.
   room-depth.webp: how near everything is, and next to it the lights on the server racks.
   room-mask.webp: red is a screen, green is the floor, blue is a desk. It keeps chairs in front of the screens. */
/* Where things are in the room, in meters, from the 3D model the picture was made with.
   camera: turns a place in the room into a place in the picture. */
const camera = [
  [.703056, .454797, -.027474, 1.46233],
  [.027996, .432673, -1.22073, 3.17312],
  [.064473, .996405, -.054949, .83013]
];
const wall = { x: 2.6, y: 1.2, r: 15.2, w: 10.9, h: 2.7, z: 1.18 }, desk = .7525, eye = 2.35;
/* Every monitor: what it shows (0 the Command Center, 1 charts, 2 the map, 3 text), its middle, and which way it faces */
const monitors = [
  [3, -1.055, 9.964, .972, .49], [0, -.491, 10.223, .972, .33], [2, .114, 10.365, .972, .17], [1, 1.096, 10.592, .972, .216], [3, 1.719, 10.67, .972, .036],
  [2, 2.727, 10.695, .972, .081], [0, 3.348, 10.708, .972, -.079], [3, 3.959, 10.598, .972, -.239], [3, 4.951, 10.416, .972, -.193], [0, 5.554, 10.241, .972, -.373],
  [1, 6.488, 9.863, .972, -.327], [3, 7.064, 9.629, .972, -.487], [1, 7.581, 9.285, .972, -.647], [0, .377, 7.11, .972, .4], [3, .975, 7.301, .972, .22],
  [1, 1.98, 7.475, .972, .16], [2, 2.598, 7.537, .972, 0], [0, 3.216, 7.476, .972, -.16], [3, 4.221, 7.302, .972, -.219], [0, 4.819, 7.111, .972, -.399],
  [1, 2.131, 4.203, .972, .11], [0, 2.752, 4.234, .972, -.05], [3, 3.366, 4.141, .972, -.21], [2, 4.076, 3.856, .972, -.552], [1, 4.585, 3.499, .972, -.712],
  [0, 5.012, 3.049, .972, -.872]
];
/* On the video wall, across and down from 0 to 1. A link on the map: start, bend, end. */
const arcs = [
  [.3025, .3235, .3378, .2284, .3732, .2721], [.3025, .3235, .2628, .2325, .2231, .2955], [.3025, .3235, .2993, .252, .2961, .2279], [.3732, .2721, .4326, .119, .492, .1985],
  [.3732, .2721, .3619, .2466, .3507, .2647], [.3732, .2721, .3683, .2991, .3635, .3824], [.3635, .3824, .3683, .4213, .3732, .5368], [.3732, .5368, .3948, .5749, .4165, .7426],
  [.4165, .7426, .4566, .543, .4968, .5294], [.492, .1985, .4992, .1881, .5064, .2059], [.492, .1985, .4888, .2186, .4855, .2794], [.5064, .2059, .5434, .2138, .5803, .3897],
  [.5064, .2059, .5289, .1391, .5514, .1618], [.5209, .1397, .5136, .1516, .5064, .2059], [.4968, .5294, .5169, .5785, .5369, .7647], [.5803, .3897, .5947, .3819, .6092, .4338],
  [.6092, .4338, .6341, .4423, .659, .5662], [.659, .5662, .667, .4488, .675, .4118], [.675, .4118, .6959, .313, .7168, .3088], [.659, .5662, .6967, .5992, .7344, .8235],
  [.3025, .3235, .2628, .3709, .2231, .6314], [.5369, .7647, .5586, .4779, .5803, .3897], [.3025, .3235, .333, .2923, .3635, .3824], [.4855, .2794, .451, .3813, .4165, .7426],
  [.2961, .2279, .2596, .1431, .2231, .2]
];
const cities = [[.3025, .3235], [.3732, .2721], [.3507, .2647], [.3635, .3824], [.4165, .7426], [.3732, .5368], [.492, .1985], [.5064, .2059], [.4855, .2794], [.4968, .5294], [.5369, .7647], [.5803, .3897], [.6092, .4338], [.659, .5662], [.675, .4118], [.7168, .3088], [.7344, .8235], [.2961, .2279], [.5209, .1397], [.5514, .1618]];
/* The network next to the map: its cables and its devices */
const cables = [
  [.8889, .1, .8444, .29], [.8889, .1, .9333, .29], [.8444, .29, .8444, .5], [.8444, .29, .9333, .5], [.9333, .29, .8444, .5], [.9333, .29, .9333, .5],
  [.8444, .5, .9333, .5], [.8444, .5, .8056, .71], [.9333, .5, .8056, .71], [.8444, .5, .8611, .71], [.9333, .5, .8611, .71], [.8444, .5, .9167, .71],
  [.9333, .5, .9167, .71], [.8444, .5, .9722, .71], [.9333, .5, .9722, .71], [.8056, .71, .7917, .9], [.8056, .71, .8194, .9], [.8611, .71, .8472, .9],
  [.8611, .71, .875, .9], [.9167, .71, .9028, .9], [.9167, .71, .9306, .9], [.9722, .71, .9583, .9], [.9722, .71, .9861, .9]
];
const devices = [[.8889, .1], [.8444, .29], [.9333, .29], [.8444, .5], [.9333, .5], [.8056, .71], [.8611, .71], [.9167, .71], [.9722, .71], [.7917, .9], [.8194, .9], [.8472, .9], [.875, .9], [.9028, .9], [.9306, .9], [.9583, .9], [.9861, .9]];
/* From a point on the screen to a point in the picture. Near things move more than far things. n: how near. */
const where = `precision highp float; uniform vec4 box; uniform vec2 size, move; uniform float push, time;
vec2 at() { return (vec2(gl_FragCoord.x, whole.y - gl_FragCoord.y) / whole * size - box.xy) / box.zw; }
vec2 shift(vec2 a, float n) { return a + move * (n - .16) - (a - vec2(.64, .42)) * push * (.03 + n * .22); }
float bell(float x) { return exp(-x * x); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float mist(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
`.replace("size, move", "size, move, whole");
/* The other way around, for things that have a place in the picture */
const place = `uniform vec4 box; uniform vec2 size, move; uniform float push;
vec2 put(vec2 p, float n) { float k = push * (.03 + n * .22); p = (p - move * (n - .16) - vec2(.64, .42) * k) / (1. - k); vec2 s = (box.xy + p * box.zw) / size; return vec2(s.x * 2. - 1., 1. - s.y * 2.); }
`;
const roomSpot = `attribute vec2 spot; void main() { gl_Position = vec4(spot, 0., 1.); }`;
const roomPaint = where + `uniform sampler2D room, depth, mask;
float near(vec2 p) { return texture2D(depth, vec2(clamp(p.x, .002, .998) * .5, clamp(p.y, .002, .998))).r; }
void main() {
  /* A few steps find which part of the picture lands here */
  vec2 a = at(), p = a; float n = 0.;
  for (int i = 0; i < 6; i++) { n = near(p); p = shift(a, n); }
  vec3 color = texture2D(room, p).rgb, m = texture2D(mask, p).rgb;
  /* The floor and the desks answer to the screens: their light slowly rises and falls */
  float swell = sin(time * .43 + p.x * 9.) * .5 + sin(time * .71 - p.x * 14. + 2.) * .3 + sin(time * 1.13 + p.y * 11.) * .2;
  color *= 1. + (m.g * .13 + m.b * .07) * swell;
  /* A thin haze in front of the video wall catches its light */
  float far = 1. - smoothstep(.12, .62, n), air = mist(p * vec2(7., 4.) + vec2(time * .035, -time * .02)) * .65 + mist(p * vec2(15., 9.) - vec2(time * .05, 0.)) * .35;
  float glow = exp(-dot((p - vec2(.63, .42)) * vec2(2.7, 4.2), (p - vec2(.63, .42)) * vec2(2.7, 4.2)));
  color += vec3(.016, .046, .100) * (air - .32) * glow * far;
  /* The lights on the server racks */
  vec2 q = (p - vec2(.80, .20)) / vec2(.20, .60);
  if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) {
    float led = texture2D(depth, vec2(.5 + q.x * .5, q.y)).r, r = hash(floor(p * vec2(820., 430.)));
    color += led * vec3(.34, .60, .95) * mix(-.42, .30, step(.62, fract(time * (.25 + r * .9) + r * 7.))) * step(.35, r);
  }
  color += (hash(gl_FragCoord.xy) - .5) / 255.;
  gl_FragColor = vec4(max(color, 0.), 1.);
}`;
/* The screens. spot: place in the picture, distance, how near. what: kind and a number of its own. Kinds from 10 are reflections in a desk. */
const screenSpot = place + `attribute vec4 spot; attribute vec4 what; varying vec2 uv, sort; varying float n;
void main() { uv = what.xy; sort = what.zw; n = spot.w; gl_Position = vec4(put(spot.xy, n) * spot.z, 0., spot.z); }`;
const screenPaint = `#extension GL_OES_standard_derivatives : enable
` + where + `uniform sampler2D room, mask; varying vec2 uv, sort; varying float n;
const vec3 ICE = vec3(.490, .827, .988), BLUE = vec3(.231, .510, .965);
float one(float k) { return fract(sin(k * 12.9898) * 43758.5453); }
float bar(vec2 p, vec2 a, vec2 b, vec2 w) { vec2 s = smoothstep(a - w, a + w, p) * (1. - smoothstep(b - w, b + w, p)); return s.x * s.y; }
/* A number that rests, then glides to its next value */
float drift(float k, float t) { float i = floor(t), f = smoothstep(0., .45, fract(t)); return mix(one(k + i * 7.), one(k + i * 7. + 7.), f); }
float wave(float x, float a) { return .5 + .17 * sin(x * 9. + a) + .10 * sin(x * 21. + a * 1.7) + .05 * sin(x * 47. - a * .6); }
float line(float y, float slope, float thick, float w) { float t = max(thick, w * .75) * sqrt(1. + slope * slope); return clamp(1. - abs(y) / t, 0., 1.) * min(1., thick / (w * .75) + .25); }
vec3 charts(vec2 p, float t) {
  vec2 w = max(fwidth(uv) * (sort.x > 3.5 && sort.x < 4.5 ? vec2(4.5, 2.) : vec2(1.)) * .6, .0006);
  vec3 c = vec3(.010, .026, .058);
  c += BLUE * .35 * bar(p, vec2(.04, .905), vec2(.96, .909), w) + ICE * .75 * bar(p, vec2(.04, .935), vec2(.17, .955), w) + BLUE * .7 * bar(p, vec2(.80, .940), vec2(.96, .950), w);
  for (int k = 0; k < 5; k++) { float y = .44 + float(k) * .105; c += BLUE * .20 * bar(p, vec2(.04, y), vec2(.96, y + .0035), w); }
  float a = p.x + t * .012, b = p.x * .8 + t * .008, sway = t * .05;
  float y1 = .44 + .42 * wave(a, sway), y2 = .44 + .26 * wave(b, 2.4 - sway), e = .004;
  float s1 = (.44 + .42 * wave(a + e, sway) - y1) / e * .56, s2 = (.44 + .26 * wave(b + e * .8, 2.4 - sway) - y2) / e * .56;
  float inside = bar(p, vec2(.04, .44), vec2(.96, .88), w);
  c += BLUE * inside * (1. - smoothstep(y1 - w.y, y1 + w.y, p.y)) * (.10 + .30 * clamp((p.y - .44) / .42, 0., 1.));
  c += BLUE * .95 * inside * line(p.y - y2, s2, .008, w.y) + ICE * inside * line(p.y - y1, s1, .010, w.y);
  float x = (p.x - .04) / .52 * 18., i = floor(x), h = .07 + .26 * (.25 + .75 * drift(i + 3., t * .16 + one(i) * .5));
  c += (BLUE * .85 + ICE * .10) * bar(p, vec2(.04, .07), vec2(.56, h), w) * smoothstep(.10, .26, fract(x)) * (1. - smoothstep(.74, .90, fract(x)));
  for (int k = 0; k < 4; k++) {
    float y = .10 + float(k) * .065, m = .35 + .6 * drift(float(k) + 40., t * .11 + float(k) * .23);
    c += BLUE * .16 * bar(p, vec2(.63, y), vec2(.96, y + .022), w) + (k == 3 ? ICE * .7 : BLUE * .85) * bar(p, vec2(.63, y), vec2(.63 + .33 * m, y + .022), w);
  }
  return min(c, 1.);
}
/* The same exposure as the picture, so a drawn screen looks like a photographed one */
vec3 expose(vec3 c, float light) {
  vec3 x = pow(c, vec3(2.2)) * light * vec3(.90, 1.05, 1.18) + vec3(.004, .010, .022);
  x = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14);
  vec3 dark = vec3(.027, .043, .078); return dark + (1. - dark) * clamp(pow(clamp(x, 0., 1.), vec3(.4545)) - dark * .55, 0., 1.);
}
void main() {
  vec2 p = shift(at(), n); vec3 m = texture2D(mask, p).rgb, c = texture2D(room, p).rgb;
  float kind = sort.x, own = sort.y, t = time;
  /* Someone opens another window now and then, and no two monitors are equally bright */
  float bright = .93 + .13 * drift(own * 31., t / (6. + own * 7.) + own * 9.) + .012 * sin(t * (.8 + own) + own * 40.);
  if (kind < .5) c *= bright * (1. + .16 * bell((fract(t / 4. + own) - .14) * 9.) * step(uv.y, .84));
  else if (kind < 1.5) c = expose(charts(uv, t + own * 60.), 3.2) * bright;
  else if (kind < 3.5) c *= bright;
  else if (kind < 4.5) {
    vec2 tile = floor(uv * vec2(9., 4.));
    float even = 1. + .028 * sin(t * (.21 + .2 * one(tile.x + tile.y * 9.)) + one(tile.y + tile.x * 5.) * 6.3);
    if (uv.x < 2. / 9.) {
      if (uv.y < .5) c = mix(c, expose(charts(uv * vec2(4.5, 2.), t), 4.2), bar(uv, vec2(.002, .008), vec2(.2205, .492), fwidth(uv)));
      else c *= 1. + .20 * bell((fract(t / 4.) - .14) * 9.) * step(uv.y, .93);
    } else if (uv.x < 7. / 9.) c *= 1. + .34 * (mist(uv * vec2(26., 9.) + vec2(-t * .10, t * .04)) - .45);
    c *= even;
  } else {
    /* In the desk: the picture already holds the reflection, so only what changed is added */
    if (kind > 10.5 && kind < 11.5) {
      vec3 was = pow(c, vec3(2.2)), change = (pow(charts(uv, t + own * 60.), vec3(2.2)) - pow(charts(uv, 0.), vec3(2.2))) * .07 * (1. - smoothstep(.55, 1., uv.y));
      c = pow(was + max(change, -.35 * was), vec3(.4545));
    }
    c *= 1. + (bright - .99) * 1.1; m.r = m.b;
  }
  gl_FragColor = vec4(c, m.r);
}`;
/* Lights on the wall. shape: 0 a point, 1 a ring, 2 a reflection in the floor */
const dotSpot = place + `attribute vec3 spot; attribute vec3 mark; uniform float sharp; varying float power, shape, n;
void main() { n = spot.z; gl_Position = vec4(put(spot.xy, n), 0., 1.); power = mark.x; shape = mark.z; gl_PointSize = mark.y * box.z / 1000. * sharp; }`;
const dotPaint = where + `uniform sampler2D mask; varying float power, shape, n;
void main() {
  vec2 q = gl_PointCoord * 2. - 1.; float d = length(q); if (d > 1.) discard;
  vec3 m = texture2D(mask, shift(at(), n)).rgb;
  float core = shape < .5 ? exp(-d * d * 6.) : shape < 1.5 ? bell((d - .74) * 8.) : exp(-q.x * q.x * 9. - q.y * q.y * 3.) * .5;
  vec3 tint = shape < .5 ? mix(vec3(.49, .83, .99), vec3(.92, .97, 1.), core) : shape < 1.5 ? vec3(.42, .76, .99) : vec3(.20, .46, .86);
  gl_FragColor = vec4(tint * core * power * (shape > 1.5 ? m.g : m.r), 0.);
}`;

export function createRoom(canvas, box) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const info = gl.getExtension("WEBGL_debug_renderer_info"), card = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
  if (/swiftshader|llvmpipe|software|basic render/i.test(card) || !gl.getExtension("OES_standard_derivatives")) { gl.getExtension("WEBGL_lose_context")?.loseContext(); return null; }
  /* The programs compile while the page goes on. draw() waits for them. */
  const quiet = gl.getExtension("KHR_parallel_shader_compile");
  const build = (v, f) => {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
    gl.linkProgram(program);
    return { program };
  };
  const room = build(roomSpot, roomPaint), screens = build(screenSpot, screenPaint), dots = build(dotSpot, dotPaint), all = [room, screens, dots];
  const finish = o => {
    o.at = {}; o.in = {};
    for (let i = gl.getProgramParameter(o.program, gl.ACTIVE_UNIFORMS); i--;) { const { name } = gl.getActiveUniform(o.program, i); o.at[name] = gl.getUniformLocation(o.program, name); }
    for (let i = gl.getProgramParameter(o.program, gl.ACTIVE_ATTRIBUTES); i--;) { const { name } = gl.getActiveAttrib(o.program, i); o.in[name] = gl.getAttribLocation(o.program, name); }
  };

  /* ---- From the room to the picture ---- */
  const see = (x, y, z) => { const [a, b, w] = camera.map(r => r[0] * x + r[1] * y + r[2] * z + r[3]); return [a / w, b / w, w]; };
  const near = w => Math.min(1, 2.6 / w);
  /* A mirror image is as near as the surface it shows in */
  const mirrored = (x, y, z, plane) => { const [a, b, w] = see(x, y, 2 * plane - z); return [a, b, w, near(w * (eye - plane) / (eye + z - 2 * plane))]; };
  const onWall = (u, v) => { const a = (u - .5) * wall.w / wall.r; return [wall.x + Math.sin(a) * wall.r, wall.y + Math.cos(a) * wall.r, wall.z + (1 - v) * wall.h]; };
  const mesh = [], corner = (p, u, v, kind, own) => mesh.push(p[0], p[1], p[2], p[3] ?? near(p[2]), u, v, kind, own);
  const quad = (put, kind, own, u0 = 0, u1 = 1) => { for (const [u, v] of [[u0, 0], [u1, 0], [u1, 1], [u0, 0], [u1, 1], [u0, 1]]) corner(put(u, v), u, v, kind, own); };
  for (let i = 0; i < 24; i++) quad((u, v) => see(...onWall(u, 1 - v)), 4, 0, i / 24, (i + 1) / 24);
  const onMonitor = ([, x, y, z, turn], u, v) => [x + (u - .5) * .6 * Math.cos(turn), y + (u - .5) * .6 * Math.sin(turn), z + (v - .5) * .338];
  monitors.forEach((m, i) => {
    const own = i * .618 % 1;
    quad((u, v) => mirrored(...onMonitor(m, u, v), desk), 10 + m[0], own);
    quad((u, v) => see(...onMonitor(m, u, v)), m[0], own);
  });

  const full = gl.createBuffer(), glass = gl.createBuffer(), points = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, full); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, glass); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh), gl.STATIC_DRAW);

  /* The picture that is already on the page is the first texture, so it is not loaded twice */
  let ready = 0, gone = false, linked = false;
  const texture = (unit, image) => {
    if (gone) return;
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    ready++;
  };
  const fetched = src => { const i = new Image(); i.src = src; return i; };
  [box.querySelector("img"), fetched("room-depth.webp"), fetched("room-mask.webp")].forEach((image, unit) => image.decode().then(() => texture(unit, image), () => {}));
  canvas.addEventListener("webglcontextlost", () => gone = true);

  /* ---- The lights that travel. Each one: place, how near, strength, size, shape ----
     The paths are worked out once, in 64 steps, and read from a list after that. */
  const steps = 64, path = f => { const list = new Float32Array((steps + 1) * 3); for (let i = 0; i <= steps; i++) { const [x, y, w, n] = f(i / steps); list.set([x, y, n ?? near(w)], i * 3); } return list; };
  const bend = (a, t) => [0, 1].map(k => (1 - t) ** 2 * a[k] + 2 * (1 - t) * t * a[k + 2] + t * t * a[k + 4]);
  const straight = (c, t) => [c[0] + (c[2] - c[0]) * t, c[1] + (c[3] - c[1]) * t];
  const maps = monitors.filter(m => m[0] === 2);
  const routes = arcs.map(a => ({
    pace: .034 / Math.max(.10, Math.hypot(a[4] - a[0], (a[5] - a[1]) * .25)),
    wall: path(t => see(...onWall(...bend(a, t)))), floor: path(t => mirrored(...onWall(...bend(a, t)), 0)),
    desks: maps.map(m => path(t => { const [u, v] = bend(a, t); return see(...onMonitor(m, (u - 2 / 9) * 1.8, 1 - v)); }))
  }));
  const wires = cables.map(c => ({ wall: path(t => see(...onWall(...straight(c, t)))), floor: path(t => mirrored(...onWall(...straight(c, t)), 0)) }));
  const spots = list => list.map(p => path(() => see(...onWall(...p))));
  const towns = spots(cities), boxes = spots(devices);
  const data = new Float32Array(1600 * 6);
  let count = 0;
  const add = (list, at, power, size, shape = 0) => {
    if (power < .01 || count >= 1600) return;
    const s = at * steps, i = Math.min(steps - 1, s | 0), f = s - i, from = i * 3, to = count++ * 6;
    for (let k = 0; k < 3; k++) data[to + k] = list[from + k] + (list[from + 3 + k] - list[from + k]) * f;
    data[to + 3] = power; data[to + 4] = size; data[to + 5] = shape;
  };
  const ends = q => Math.min(1, q * 9, (1 - q) * 9);
  function lights(time) {
    count = 0;
    routes.forEach((r, i) => {
      /* Long links take longer. Every light runs its link, then waits a moment. */
      const rest = 1.35 + (i * .37 % .5), t = (time * r.pace + i * .381) % rest - .05, back = i % 3 === 0;
      for (let k = 0; k < 10; k++) {
        const q = t - k * .016, at = back ? 1 - q : q; if (q < 0 || q > 1) continue;
        const fade = (1 - k / 10) ** 1.6 * ends(q);
        add(r.wall, at, fade * .95, k ? 4.4 - k * .2 : 6.2);
        if (k === 0) add(r.floor, at, fade * .30, 46, 2);
        if (k < 3) for (const d of r.desks) add(d, at, fade * .55, 2.2);
      }
    });
    towns.forEach((town, i) => {
      const t = (time * .19 + i * .618) % 1;
      add(town, 0, .28 + .30 * (.5 + .5 * Math.sin(time * .9 + i * 2.1)), 9);
      add(town, 0, (1 - t) ** 1.5 * Math.min(1, t * 6) * .55, 5 + t * 17, 1);
    });
    wires.forEach((r, i) => {
      const t = (time * .34 + i * .618) % 2.1 - .1, back = i % 4 === 3;
      for (let k = 0; k < 7; k++) {
        const q = t - k * .05, at = back ? 1 - q : q; if (q < 0 || q > 1) continue;
        const fade = (1 - k / 7) ** 1.5 * ends(q);
        add(r.wall, at, fade * .9, k ? 3.8 - k * .2 : 5.2);
        if (k === 0) add(r.floor, at, fade * .22, 40, 2);
      }
    });
    boxes.forEach((box, i) => add(box, 0, .10 + .16 * (.5 + .5 * Math.sin(time * .8 + i * 1.9)) ** 2, i ? 17 : 24));
    return count;
  }

  let w = 0, h = 0;
  const fields = (o, buffer, list) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const stride = list.reduce((s, f) => s + f[1], 0) * 4; let from = 0;
    for (const [name, n] of list) { gl.enableVertexAttribArray(o.in[name]); gl.vertexAttribPointer(o.in[name], n, gl.FLOAT, false, stride, from); from += n * 4; }
    return () => { for (const [name] of list) gl.disableVertexAttribArray(o.in[name]); };
  };
  return {
    draw({ time, sharp, lean, spin = 0, rise = 0 }) {
      if (gone || gl.isContextLost()) return null;
      if (ready < 3 || !linked && quiet && all.some(o => !gl.getProgramParameter(o.program, quiet.COMPLETION_STATUS_KHR))) return false;
      if (!linked) { if (all.some(o => !gl.getProgramParameter(o.program, gl.LINK_STATUS))) return null; all.forEach(finish); linked = true; }
      const area = canvas.getBoundingClientRect(), r = box.getBoundingClientRect();
      const W = Math.round(area.width * sharp), H = Math.round(area.height * sharp);
      if (!W || !H) return false;
      if (W !== w || H !== h) { canvas.width = w = W; canvas.height = h = H; gl.viewport(0, 0, w, h); }
      /* The camera drifts by itself, follows the pointer, and turns further when it is dragged */
      const move = [(Math.sin(time * .13) * .40 + lean[0] * .95) * .020 - spin * .16, (Math.sin(time * .17 + 1) * .28 + lean[1] * .75) * .012], push = rise * .9 + .012 + Math.sin(time * .09) * .012;
      const use = o => {
        gl.useProgram(o.program);
        gl.uniform4f(o.at.box, r.left - area.left, r.top - area.top, r.width, r.height); gl.uniform2f(o.at.size, area.width, area.height); gl.uniform2f(o.at.whole, W, H);
        gl.uniform2f(o.at.move, ...move); gl.uniform1f(o.at.push, push);
        if (o.at.time) gl.uniform1f(o.at.time, time);
        if (o.at.sharp) gl.uniform1f(o.at.sharp, sharp);
        ["room", "depth", "mask"].forEach((name, unit) => o.at[name] && gl.uniform1i(o.at[name], unit));
      };
      gl.disable(gl.BLEND);
      use(room); let done = fields(room, full, [["spot", 2]]); gl.drawArrays(gl.TRIANGLES, 0, 3); done();
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      use(screens); done = fields(screens, glass, [["spot", 4], ["what", 4]]); gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 8); done();
      const n = lights(time);
      gl.blendFunc(gl.ONE, gl.ONE);
      use(dots); done = fields(dots, points, [["spot", 3], ["mark", 3]]); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * 6), gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, n); done();
      return true;
    },
    dispose() { gone = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); }
  };
}
