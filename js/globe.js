/* The holographic globe, drawn with WebGL and no libraries.
   The first pass is one shader that draws the sphere, its glow and the projector rings.
   The second pass adds the arcs, nodes and orbits on top.
   The network traffic is made up. The map is real (Natural Earth, public domain). */

const TAU = Math.PI * 2;

const sphereShader = `
precision highp float;
uniform vec2 size, center;
uniform float radius, dist, time, floorOn, soft;
uniform mat3 turn, tilt;
uniform sampler2D map;
const float PI = 3.14159265, TAU = 6.2831853;
const vec3 BG = vec3(8., 15., 23.) / 255.;
const vec3 EM = vec3(.275, .894, .710), CY = vec3(.220, .741, .973);

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float line(float x, float w, float f) { float e = max(w, f); return (1. - smoothstep(0., e, abs(x))) * max(.25, min(1., w / e)); }
float map1(float lon, float lat, float half2) { return texture2D(map, vec2(fract(lon / TAU + .5), clamp(.5 - lat / PI, .003, .997) * .5 + half2)).r; }

/* A bright edge that travels around, with a tail that fades behind it */
float sweep(float a, float speed) { float s = fract((time * speed - a) / TAU); return exp(-s * 8.) * smoothstep(0., .035, s); }

/* One point of the surface. n is in map space, seen in camera space. px is one pixel in radians. */
vec3 surface(vec3 n, vec3 c, float px, float back) {
  float lat = asin(clamp(n.y, -1., 1.)), lon = atan(n.x, n.z);
  vec3 col = vec3(0.);
  float rows = 168., v = (lat / PI + .5) * rows, row = floor(v), mid = ((row + .5) / rows - .5) * PI;
  float count = max(1., floor(rows * 2. * cos(mid))), shift = .5 * mod(row, 2.), u = (lon / TAU + .5) * count + shift, cell = floor(u);
  vec2 q = vec2((u - cell - .5) * cos(lat) * 2. * rows / count, v - row - .5);
  float here = map1((cell + .5 - shift) / count * TAU - PI, mid, 0.);
  float rnd = hash(vec2(cell, row)), aa = px * rows / PI;
  float lit = step(.965, rnd) * (.55 + .45 * sin(time * (1. + rnd * 2.) + rnd * 90.));
  float r = .27 + lit * .10;
  float dot1 = (1. - smoothstep(r - aa, r + aa, length(q))) * step(.5, here);
  float ring = sweep(atan(c.x, c.z), .42);
  float day = smoothstep(-.55, .9, dot(c, normalize(vec3(-.62, .52, .58))));
  vec3 tint = mix(EM, CY, smoothstep(-.5, .7, c.x * .7 - c.y * .5));
  float s = map1(lon, lat, 0.), sd = (s - .5) * .1227;
  if (back > .5) return tint * (dot1 * (.11 + ring * .26) + (1. - smoothstep(0., px * 1.5, abs(sd))) * .07);
  float ground = smoothstep(.49, .53, s);
  col += mix(vec3(.004, .018, .028), vec3(.010, .052, .062), day);
  col += ground * tint * (.030 + .055 * day);
  col += tint * dot1 * (.26 + .66 * day + ring * 1.1);
  col += vec3(.75, 1., .93) * dot1 * lit * 1.1;
  float coast = 1. - smoothstep(0., px * 1.35, abs(sd));
  col += mix(tint, vec3(.8, 1., .97), .35) * (coast * (.34 + .62 * day + ring * .7) + exp(-abs(sd) * 75.) * (.05 + .10 * day));
  float border = map1(lon, lat, .5);
  col += tint * smoothstep(.80, .97, border) * ground * (.05 + .10 * day);
  float g = PI / 12.;
  float grat = line((fract(lat / g + .5) - .5) * g, .0012, px) + line((fract(lon / g + .5) - .5) * g * cos(lat), .0012, px) * step(abs(lat), 1.35);
  col += tint * grat * (.055 + .07 * day + ring * .22);
  col += tint * ring * .055;
  return col;
}

/* Flat rings below and around the globe */
vec4 disc(vec3 o, vec3 d, float h, float pix) {
  float t = (h - o.y) / d.y;
  if (t < 0.) return vec4(0., 0., 0., -1.);
  vec3 p = o + d * t;
  float r = length(p.xz), a = atan(p.x, p.z), f = t * pix * mix(1., 1. / abs(d.y), abs(p.z) / max(r, .01));
  float side = t * pix;
  return vec4(r, a, f, t);
}
vec3 stage(vec4 k) {
  float r = k.x, a = k.y, f = k.z, fade = exp(-r * .62) * smoothstep(3.4, 1.6, r);
  float w = .004;
  float c = line(r - .46, .010, f) * 1.5 + line(r - .52, w, f) * .7 + line(r - .86, w, f) * .7 + line(r - 1.30, w, f) + line(r - 1.42, w, f) * .5 + line(r - 1.95, w, f) * .8 + line(r - 2.6, w, f) * .8;
  float tick = TAU / 120., ta = abs(fract(a / tick + .5) - .5) * tick * r;
  c += (1. - smoothstep(0., max(.005, f), ta)) * step(1.30, r) * step(r, 1.36) * .9;
  float big = TAU / 12., ba = abs(fract(a / big + .5) - .5) * big * r;
  c += (1. - smoothstep(0., max(.004, f), ba)) * step(.86, r) * .35;
  float s = sweep(a, -.55) * step(.46, r) * step(r, 2.6);
  vec3 col = mix(EM, CY, smoothstep(.8, 2.6, r)) * (c * (.30 + s * 1.1) + s * .10);
  col += EM * exp(-r * 2.6) * .55;
  return col * fade * 1.35;
}
vec3 belt(vec4 k) {
  float r = k.x, a = k.y, f = k.z, tick = TAU / 180., ta = abs(fract(a / tick + .5) - .5) * tick * r, big = TAU / 18., ba = abs(fract(a / big + .5) - .5) * big * r;
  float c = line(r - 1.175, .0035, f) * .55 + (1. - smoothstep(0., max(.004, f), ta)) * step(1.175, r) * step(r, 1.200) * .55 + (1. - smoothstep(0., max(.005, f), ba)) * step(1.175, r) * step(r, 1.235);
  float s = sweep(a, .42);
  float band = smoothstep(1.17, 1.19, r) * smoothstep(1.30, 1.18, r);
  return mix(CY, EM, .35) * (c * (.38 + s * 1.3) + band * s * .30);
}

void main() {
  vec2 q = (gl_FragCoord.xy - center) / radius;
  float k = 1. / sqrt(dist * dist - 1.), pix = k / radius;
  vec3 ro = vec3(0., 0., dist), rd = normalize(vec3(q * k, -1.));
  float b = -dot(ro, rd), near2 = dot(ro, ro) - b * b, edge = sqrt(max(near2, 0.));
  vec3 light = vec3(0.);
  vec3 side = mix(EM, CY, smoothstep(-.9, .9, -q.x * .55 + q.y * .85));
  vec3 o2 = ro * tilt, d2 = rd * tilt;
  float cover = 0., thc = 0.;
  if (edge < 1.) {
    thc = sqrt(1. - near2);
    vec3 c = ro + rd * (b - thc), c2 = ro + rd * (b + thc);
    float facing = max(thc, .02);
    vec3 front = surface(c * turn, c, pix * (b - thc) / facing, 0.);
    vec3 behind = surface(c2 * turn, c2, pix * (b + thc) / facing, 1.);
    float rim = pow(1. - thc, 2.6);
    light += (front + behind * (.45 + .55 * thc));
    light += side * (rim * .62 + pow(1. - thc, 9.) * .7);
    light += side * pow(max(dot(normalize(vec3(-.45, .55, .70)), c), 0.), 22.) * .10;
    cover = .90;
  } else {
    float h = edge - 1.;
    light += side * (exp(-h * 26.) * .52 + exp(-h * 7.) * .17 + exp(-h * 2.3) * .075);
  }
  /* The ring of marks around the middle */
  vec4 kb = disc(o2, d2, 0., pix);
  if (kb.w > 0.) light += belt(kb) * (edge < 1. && kb.w > b - thc ? .10 : 1.);
  if (floorOn > .5) {
    vec4 kf = disc(o2, d2, -1.36, pix);
    if (kf.w > 0.) light += stage(kf) * (1. - cover);
    /* Light rising from the projector */
    float y = q.y + 1.32, w = mix(.40, 1.05, clamp(y / 1.1, 0., 1.));
    light += EM * exp(-pow(q.x / w, 2.) * 2.6) * smoothstep(-.12, .10, y) * exp(-max(y, 0.) * 1.9) * .15 * (1. - cover * .7) * (.93 + .07 * sin(time * 3.1));
  }
  float veil = smoothstep(0., soft, gl_FragCoord.y);
  vec3 col = BG + (1. - exp(-light * 1.15)) * veil;
  col += (hash(gl_FragCoord.xy) - .5) / 255.;
  gl_FragColor = vec4(col, 1.);
}`;

/* Shared by the ribbons and the nodes: places a point and finds out if the globe hides it */
const project = `
precision highp float;
uniform vec2 size, center;
uniform float radius, dist, time;
uniform mat3 turn, tilt;
vec2 flat2(vec3 p) { return p.xy / (dist - p.z) * sqrt(dist * dist - 1.); }
float hidden(vec3 p) {
  vec3 c = vec3(0., 0., dist), d = p - c; float L = length(d); d /= L;
  float b = -dot(c, d), n = sqrt(max(dist * dist - b * b, 0.));
  return smoothstep(1.004, .985, n) * smoothstep(b - .16, b, L);
}
vec4 place(vec2 q) { return vec4((center + q * radius) / size * 2. - 1., 0., 1.); }`;

const ribbonVertex = project + `
attribute vec3 at, next;
attribute vec4 info; /* side, how far along, kind, seed */
varying vec4 v; varying float back;
uniform float wide;
void main() {
  vec3 a, b;
  if (info.z > 1.5) { a = tilt * at; b = tilt * next; } else { a = turn * at; b = turn * next; }
  vec2 p = flat2(a), d = flat2(b) - p;
  d = normalize(d + vec2(1e-6)); 
  back = hidden(a);
  v = info;
  gl_Position = place(p + vec2(-d.y, d.x) * info.x * wide / radius);
}`;
const ribbonPixel = `
precision highp float;
uniform float time;
varying vec4 v; varying float back;
const vec3 EM = vec3(.275, .894, .710), CY = vec3(.220, .741, .973);
void main() {
  float x = abs(v.x), core = exp(-x * x * 38.), glow = exp(-x * x * 5.) * .20, l = 0.;
  vec3 col = mix(EM, CY, fract(v.w * 7.31));
  if (v.z < .5) { /* a connection: it draws itself, carries packets, then fades */
    float a = fract(time * (.052 + .03 * fract(v.w * 3.7)) + v.w);
    float head = smoothstep(.02, .30, a), tail = smoothstep(.70, .98, a);
    float on = smoothstep(tail - .02, tail + .02, v.y) * (1. - smoothstep(head - .004, head + .004, v.y));
    float tip = exp(-max(head - v.y, 0.) * 13.) * step(v.y, head) * (1. - smoothstep(.30, .36, a));
    float pk = fract(v.y * 1.5 - time * .34 - v.w * 5.);
    l = on * (.40 + tip * 2.6 + exp(-(1. - pk) * 22.) * 1.9 * step(.3, a));
    col = mix(col, vec3(.86, 1., .97), clamp(tip * .7 + exp(-(1. - pk) * 40.) * .6, 0., 1.));
  } else if (v.z < 1.5) { /* a thin beacon above a node */
    l = pow(1. - v.y, 1.6) * (.75 + .35 * sin(time * 2. + v.w * 40.)); 
  } else { /* an orbit with something travelling on it */
    float s = fract(v.w + time * (.035 + .02 * fract(v.w * 9.)) - v.y);
    l = .20 + exp(-s * 16.) * 1.7 + exp(-s * 420.) * 3.;
    col = mix(col, vec3(.9, 1., 1.), exp(-s * 160.));
    glow *= exp(-s * 60.) * 2.2;
  }
  gl_FragColor = vec4(col * l * (core + glow) * mix(1., .10, back), 1.);
}`;

const nodeVertex = project + `
attribute vec3 at; attribute vec3 corner; /* x, y, seed */
varying vec3 v; varying float back, face;
void main() {
  vec3 t = normalize(cross(vec3(0., 1., 0.), at)), b = cross(at, t);
  vec3 p = turn * (normalize(at) * 1.003 + (t * corner.x + b * corner.y) * .085);
  back = hidden(turn * at * 1.003); v = corner;
  gl_Position = place(flat2(p));
}`;
const nodePixel = `
precision highp float;
uniform float time;
varying vec3 v; varying float back, face;
void main() {
  float d = length(v.xy); if (d > 1.) discard;
  vec3 col = mix(vec3(.275, .894, .710), vec3(.220, .741, .973), step(.6, fract(v.z * 5.3)));
  float r = fract(time * .32 + v.z), pulse = (1. - smoothstep(0., .07, abs(d - r))) * (1. - r) * (1. - r);
  float l = (1. - smoothstep(.10, .15, d)) * 1.5 + exp(-d * 7.) * .7 + pulse * 1.1;
  gl_FragColor = vec4(mix(col, vec3(.9, 1., .97), 1. - smoothstep(.05, .13, d)) * l * mix(1., .06, back), 1.);
}`;

const spot = (lon, lat, r = 1) => { const a = lon * Math.PI / 180, b = lat * Math.PI / 180; return [Math.cos(b) * Math.sin(a) * r, Math.sin(b) * r, Math.cos(b) * Math.cos(a) * r]; };

/* Points on the map that the made-up traffic runs between */
const hubs = [[-117, 34], [-87, 42], [-74, 41], [-99, 19], [-46, -23], [-58, -34], [-122, 47], [-0, 51], [9, 50], [18, 59], [-4, 40], [31, 30], [3, 6], [28, -26], [55, 25], [73, 19], [78, 13], [104, 1], [114, 22], [127, 37], [140, 36], [151, -34], [-80, 26], [37, 55]];
const routes = [[0, 2], [0, 6], [1, 7], [2, 7], [2, 4], [22, 3], [0, 20], [7, 8], [8, 14], [10, 4], [9, 23], [11, 13], [14, 15], [16, 17], [17, 21], [18, 20], [19, 8], [12, 7], [22, 5], [3, 0], [15, 11], [6, 1]];

function shapes() {
  const at = [], next = [], info = [], index = [];
  const ribbon = (points, kind, seed) => {
    const base = at.length / 3, n = points.length;
    points.forEach((p, i) => {
      const q = points[i + 1] || p.map((x, j) => 2 * x - points[i - 1][j]);
      for (const side of [-1, 1]) { at.push(...p); next.push(...q); info.push(side, i / (n - 1), kind, seed); }
      if (i) { const k = base + i * 2; index.push(k - 2, k - 1, k, k, k - 1, k + 1); }
    });
  };
  routes.forEach(([a, b], n) => {
    const p = spot(...hubs[a]), q = spot(...hubs[b]), angle = Math.acos(p[0] * q[0] + p[1] * q[1] + p[2] * q[2]), points = [];
    for (let i = 0; i <= 56; i++) {
      const t = i / 56, u = Math.sin((1 - t) * angle) / Math.sin(angle), w = Math.sin(t * angle) / Math.sin(angle), up = 1.003 + Math.sin(Math.PI * t) * (.05 + angle * .17);
      points.push(p.map((x, j) => (x * u + q[j] * w) * up));
    }
    ribbon(points, 0, (n * .618034) % 1);
  });
  hubs.forEach((h, n) => { if (n % 2 === 0) ribbon([0, .25, .5, .75, 1].map(t => spot(...h, 1 + t * (.07 + (n % 5) * .02))), 1, (n * .381966) % 1); });
  for (const [r, lean, spin, seed] of [[1.42, 1.02, .5, .13], [1.55, -.82, 2.2, .47], [1.70, .42, 4.1, .81]]) {
    const points = [];
    for (let i = 0; i <= 200; i++) {
      const a = i / 200 * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r, y = z * Math.sin(lean), z2 = z * Math.cos(lean);
      points.push([x * Math.cos(spin) + z2 * Math.sin(spin), y, -x * Math.sin(spin) + z2 * Math.cos(spin)]);
    }
    ribbon(points, 2, seed);
  }
  const node = [], corner = [];
  hubs.forEach((h, n) => { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { node.push(...spot(...h)); corner.push(x, y, (n * .7549) % 1); } });
  return { at, next, info, index, node, corner };
}

/* Column by column, turned by yaw first and then by pitch */
function matrix(yaw, pitch) {
  const c = Math.cos(yaw), s = Math.sin(yaw), C = Math.cos(pitch), S = Math.sin(pitch);
  return new Float32Array([c, S * s, -C * s, 0, C, S, s, -S * c, C * c]);
}

/* canvas: where to draw. box: an element whose width is the width of the globe.
   Returns null when this computer can't draw it well, so the still picture stays. */
export function createGlobe(canvas, box, { floor = true, map, yaw = .80, pitch = .34, dist = 3.6 } = {}) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  /* Drawing this without a graphics card would make the page slow */
  const card = gl.getExtension("WEBGL_debug_renderer_info");
  if (card && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gl.getParameter(card.UNMASKED_RENDERER_WEBGL))) return null;
  const quiet = gl.getExtension("KHR_parallel_shader_compile"); /* prepare in the background */

  const build = (vertex, pixel, names) => {
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, pixel]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(program, s);
    }
    names.forEach((n, i) => gl.bindAttribLocation(program, i, n));
    gl.linkProgram(program);
    return { program, at: {} };
  };
  const sphere = build("attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}", sphereShader, ["p"]);
  const ribbons = build(ribbonVertex, ribbonPixel, ["at", "next", "info"]);
  const nodes = build(nodeVertex, nodePixel, ["at", "corner"]);
  const all = [sphere, ribbons, nodes];

  let ready = false, image = null, gone = false;
  const picture = new Image();
  picture.onload = () => { image = picture; };
  picture.src = map;

  const buffers = {};
  let count = 0, dots = 0;
  function setup() {
    const g = shapes();
    count = g.index.length; dots = g.node.length / 3;
    const put = (name, data, kind = gl.ARRAY_BUFFER, Type = Float32Array) => { buffers[name] = gl.createBuffer(); gl.bindBuffer(kind, buffers[name]); gl.bufferData(kind, new Type(data), gl.STATIC_DRAW); };
    put("full", [-1, -1, 3, -1, -1, 3]);
    for (const n of ["at", "next", "info", "node", "corner"]) put(n, g[n]);
    put("index", g.index, gl.ELEMENT_ARRAY_BUFFER, Uint16Array);
    for (const p of all) for (const n of ["size", "center", "radius", "dist", "time", "floorOn", "soft", "turn", "tilt", "map", "wide"]) p.at[n] = gl.getUniformLocation(p.program, n);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, image);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.blendFunc(gl.ONE, gl.ONE);
  }
  const feed = list => list.forEach(([name, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });

  return {
    /* Draws one frame. True once there is a picture, false while preparing, null if it can't work. */
    draw({ time, sharp = 1, lean = [0, 0], spin = 0, zoom = 1 }) {
      if (gone || gl.isContextLost()) return null;
      if (!ready) {
        if (!image || quiet && all.some(p => !gl.getProgramParameter(p.program, quiet.COMPLETION_STATUS_KHR))) return false;
        if (all.some(p => !gl.getProgramParameter(p.program, gl.LINK_STATUS))) return null;
        setup(); ready = true;
      }
      const a = canvas.getBoundingClientRect(), b = box.getBoundingClientRect();
      const W = Math.round(a.width * sharp), H = Math.round(a.height * sharp);
      if (!W || !H) return true;
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      gl.viewport(0, 0, W, H);
      const x = (b.left + b.width / 2 - a.left) * sharp, y = (a.bottom - b.top - b.height / 2) * sharp, radius = b.width / 2 * sharp * zoom;
      const turn = matrix(yaw + time * .040 + spin + lean[0] * .22, pitch + lean[1] * .14), tilt = matrix(lean[0] * .10, pitch * .82 + lean[1] * .10);
      const use = p => {
        gl.useProgram(p.program);
        gl.uniform2f(p.at.size, W, H); gl.uniform2f(p.at.center, x, y);
        gl.uniform1f(p.at.radius, radius); gl.uniform1f(p.at.dist, dist); gl.uniform1f(p.at.time, time);
        gl.uniformMatrix3fv(p.at.turn, false, turn); gl.uniformMatrix3fv(p.at.tilt, false, tilt);
      };
      gl.disable(gl.BLEND);
      use(sphere); gl.uniform1f(sphere.at.floorOn, floor ? 1 : 0); gl.uniform1f(sphere.at.soft, Math.max(1, H * .16)); gl.uniform1i(sphere.at.map, 0);
      feed([["full", 2]]); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      use(ribbons); gl.uniform1f(ribbons.at.wide, Math.max(3.2, Math.min(5, radius / sharp * .014)) * sharp);
      feed([["at", 3], ["next", 3], ["info", 4]]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.index); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      use(nodes); feed([["node", 3], ["corner", 3]]); gl.drawArrays(gl.TRIANGLES, 0, dots);
      return true;
    },
    /* Gives the memory on the graphics card back */
    dispose() { if (gone) return; gone = true; picture.onload = null; gl.getExtension("WEBGL_lose_context")?.loseContext(); }
  };
}
