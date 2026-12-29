/* Earth at night, drawn with WebGL and no libraries.
   The first pass is one shader that draws the planet, lit by a single sun, and the thin air around it.
   The second pass adds the network connections on top.
   The relief and the city lights are NASA data, the coastlines are Natural Earth. The network traffic is made up. */

const { bitmap } = await import("./app.js" + new URL(import.meta.url).search);
const sphereShader = `
precision highp float;
uniform vec2 size, center;
uniform float radius, dist, time, dawn;
uniform vec3 sun;
uniform mat3 turn;
uniform sampler2D map;
const float PI = 3.14159265, TAU = 6.2831853;
const vec3 BG = vec3(7., 11., 20.) / 255., STEEL = vec3(26., 43., 66.) / 255., BLUE = vec3(59., 130., 246.) / 255., ICE = vec3(125., 211., 252.) / 255.;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

/* The texture holds four maps: relief, city lights, and side by side below them the coastline and the tone of the land */
float relief(vec2 p) { return texture2D(map, vec2(fract(p.x), clamp(p.y, .002, .998) * .4)).r; }
float lights(vec2 p) { return texture2D(map, vec2(fract(p.x), .4 + clamp(p.y, .002, .998) * .4)).r; }
float half2(vec2 p, float side) { return texture2D(map, vec2(clamp(fract(p.x), .001, .999) * .5 + side, .8 + clamp(p.y, .004, .996) * .2)).r; }

/* n: the point on the map. c: the same point as the camera sees it. L: the sun, on the map. */
vec3 surface(vec3 n, vec3 c, vec3 eye, vec3 L) {
  float lat = asin(clamp(n.y, -1., 1.)), lon = atan(n.x, n.z), cl = max(cos(lat), .05);
  vec2 p = vec2(lon / TAU + .5, .5 - lat / PI);
  float ground = smoothstep(.485, .53, half2(p, 0.)), tone = half2(p, .5), high = relief(p);
  /* Mountains catch the light on one side and fall into shade on the other */
  float e = 1. / 2000.;
  vec3 east = vec3(cos(lon), 0., -sin(lon)), north = vec3(-sin(lat) * sin(lon), cos(lat), -sin(lat) * cos(lon));
  float dx = (relief(p + vec2(e, 0.)) - relief(p - vec2(e, 0.))) / cl, dy = relief(p - vec2(0., e * 2.)) - relief(p + vec2(0., e * 2.));
  vec3 bent = normalize(n - (east * dx + north * dy) * 1.9 * ground);
  float up = dot(n, L), day = smoothstep(-.16, .62, up), direct = max(dot(bent, L), 0.) * smoothstep(-.06, .22, up), night = 1. - smoothstep(-.10, .26, up);
  /* A little moonlight, so the dark side keeps its shape */
  float moon = .5 + .5 * dot(bent, normalize(n + vec3(.0, .55, .0) + east * -.7));
  vec3 rock = mix(STEEL * .95, vec3(.42, .54, .68), clamp(tone * .85 + high * .55, 0., 1.));
  vec3 land = rock * vec3(.92, .98, 1.06) * direct * 1.3 + rock * BLUE * day * .22 + (vec3(.012, .024, .046) + rock * vec3(.15, .22, .34) * moon * moon) * (1. - day * .6);
  vec3 h = normalize(sun + eye);
  float shine = pow(max(dot(c, h), 0.), 40.) * .05 + pow(max(dot(c, h), 0.), 6.) * .13;
  vec3 sea = vec3(.016, .032, .066) + vec3(.030, .078, .165) * (direct + day * .35) + mix(BLUE, ICE, .6) * shine * smoothstep(-.05, .3, up);
  vec3 col = mix(sea, land, ground);
  float city = lights(p);
  col += mix(ICE, vec3(1., .97, .92), smoothstep(.15, .8, city)) * city * city * night * 2.1 + BLUE * city * night * .30;
  return col;
}

void main() {
  vec2 q = (gl_FragCoord.xy - center) / radius;
  float k = 1. / sqrt(dist * dist - 1.), pix = k / radius;
  vec3 ro = vec3(0., 0., dist), rd = normalize(vec3(q * k, -1.));
  float b = -dot(ro, rd), near2 = dot(ro, ro) - b * b, edge = sqrt(max(near2, 0.));
  /* The point of the edge closest to this pixel decides how much sun the air there gets */
  vec3 limb = normalize(ro + rd * b);
  float lit = smoothstep(-.55, .85, dot(limb, sun)), blaze = pow(max(dot(limb, sun), 0.), 3.);
  vec3 space = BG, col;
  float h = max(edge - 1., 0.);
  vec3 air = BLUE * exp(-h * 15.) * .42 + mix(BLUE, ICE, .75) * exp(-h * 75.) * .75;
  space += air * lit * (.35 + .95 * blaze + dawn * .5) + STEEL * exp(-h * 3.2) * lit * .42;
  col = space;
  float inside = 1. - smoothstep(1. - 1.5 * pix * dist, 1., edge);
  if (edge < 1.) {
    float thc = sqrt(1. - near2);
    vec3 c = ro + rd * (b - thc), n = c * turn, eye = -rd;
    float rim = 1. - thc, up = dot(c, sun), sky = smoothstep(-.30, .55, up);
    vec3 s = surface(n, c, eye, sun * turn);
    s = mix(s, BLUE * .55 + ICE * .18, pow(rim, 3.) * sky * .72);
    s += mix(BLUE, ICE, .7) * pow(rim, 7.) * (sky * .85 + dawn * lit * .8) + STEEL * pow(rim, 2.5) * .30;
    col = mix(space, s, inside);
  }
  /* Sunrise, for the last section */
  if (dawn > 0.) {
    vec2 at = normalize(sun.xy) * 1.004;
    vec2 d = q - at, along = normalize(sun.xy);
    float out2 = dot(d, along), side = dot(d, vec2(-along.y, along.x)), r = length(d);
    float over = mix(.30, 1., smoothstep(-.02, .015, edge - 1.));
    col += dawn * over * (vec3(.92, .97, 1.) * exp(-r * r * 2600.) * 1.1 + ICE * exp(-r * 17.) * .55 + BLUE * exp(-r * 4.6) * .26 + ICE * exp(-abs(edge - 1.) * 150.) * exp(-abs(side) * 3.2) * .9);
  }
  col = 1. - exp(-col * 1.28); col = max(col - (1. - exp(-BG * 1.28)) + BG, 0.);
  col += (hash(gl_FragCoord.xy) - .5) / 200.;
  gl_FragColor = vec4(col, 1.);
}`;

/* Shared by the ribbons and the nodes: places a point and finds out if the globe hides it */
const project = `
precision highp float;
uniform vec2 size, center;
uniform float radius, dist, time;
uniform mat3 turn;
vec2 flat2(vec3 p) { return p.xy / (dist - p.z) * sqrt(dist * dist - 1.); }
float hidden(vec3 p) {
  vec3 c = vec3(0., 0., dist), d = p - c; float L = length(d); d /= L;
  float b = -dot(c, d), n = sqrt(max(dist * dist - b * b, 0.));
  return smoothstep(1.004, .985, n) * smoothstep(b - .16, b, L);
}
vec4 place(vec2 q) { return vec4((center + q * radius) / size * 2. - 1., 0., 1.); }`;

const ribbonVertex = project + `
attribute vec3 at, next;
attribute vec3 info; /* side, how far along, seed */
varying vec3 v; varying float back;
uniform float wide;
void main() {
  vec3 a = turn * at, b = turn * next;
  vec2 p = flat2(a), d = flat2(b) - p;
  d = normalize(d + vec2(1e-6)); 
  back = hidden(a);
  v = info;
  gl_Position = place(p + vec2(-d.y, d.x) * info.x * wide / radius);
}`;
const ribbonPixel = `
precision highp float;
uniform float time;
varying vec3 v; varying float back;
const vec3 BLUE = vec3(.231, .510, .965), ICE = vec3(.490, .827, .988);
/* A connection draws itself, carries a few packets, then fades */
void main() {
  float x = abs(v.x), core = exp(-x * x * 44.), haze = exp(-x * x * 6.) * .10;
  float a = fract(time * (.030 + .018 * fract(v.z * 3.7)) + v.z);
  float head = smoothstep(.02, .30, a), tail = smoothstep(.72, .98, a);
  float on = smoothstep(tail - .06, tail + .06, v.y) * (1. - smoothstep(head - .004, head + .004, v.y));
  float tip = exp(-max(head - v.y, 0.) * 16.) * step(v.y, head) * (1. - smoothstep(.30, .36, a));
  float pk = exp(-(1. - fract(v.y * 1.2 - time * .16 - v.z * 5.)) * 26.) * step(.3, a);
  float ends = .45 + .55 * sin(v.y * 3.14159);
  vec3 col = mix(mix(BLUE, ICE, .55), vec3(.94, .98, 1.), clamp(tip * .8 + pk * .8, 0., 1.));
  gl_FragColor = vec4(col * on * (.42 * ends + tip * 1.3 + pk * 1.1) * (core + haze) * mix(1., .05, back), 1.);
}`;

const nodeVertex = project + `
attribute vec3 at; attribute vec3 corner; /* x, y, seed */
varying vec3 v; varying float back, face;
void main() {
  vec3 t = normalize(cross(vec3(0., 1., 0.), at)), b = cross(at, t);
  vec3 p = turn * (normalize(at) * 1.003 + (t * corner.x + b * corner.y) * .044);
  back = hidden(turn * at * 1.003); v = corner;
  gl_Position = place(flat2(p));
}`;
const nodePixel = `
precision highp float;
uniform float time;
varying vec3 v; varying float back, face;
void main() {
  float d = length(v.xy); if (d > 1.) discard;
  float r = fract(time * .16 + v.z), pulse = (1. - smoothstep(0., .05, abs(d - r))) * (1. - r) * (1. - r);
  float l = (1. - smoothstep(.11, .17, d)) * .95 + pulse * .34;
  gl_FragColor = vec4(mix(vec3(.490, .827, .988), vec3(.95, .98, 1.), 1. - smoothstep(.05, .15, d)) * l * mix(1., .0, back), 1.);
}`;

const spot = (lon, lat, r = 1) => { const a = lon * Math.PI / 180, b = lat * Math.PI / 180; return [Math.cos(b) * Math.sin(a) * r, Math.sin(b) * r, Math.cos(b) * Math.cos(a) * r]; };

/* Points on the map that the made-up traffic runs between */
const hubs = [[-117, 34], [-87, 42], [-74, 41], [-99, 19], [-46, -23], [-58, -34], [-122, 47], [-0, 51], [9, 50], [18, 59], [-4, 40], [31, 30], [3, 6], [28, -26], [55, 25], [73, 19], [78, 13], [104, 1], [114, 22], [127, 37], [140, 36], [151, -34], [-80, 26], [37, 55]];
const routes = [[0, 2], [0, 6], [1, 7], [2, 7], [2, 4], [22, 3], [7, 8], [8, 14], [10, 4], [9, 23], [11, 13], [14, 15], [16, 17], [17, 21], [18, 20], [12, 7], [22, 5], [3, 0], [15, 11], [6, 1], [22, 12]];

function shapes() {
  const at = [], next = [], info = [], index = [];
  const ribbon = (points, seed) => {
    const base = at.length / 3, n = points.length;
    points.forEach((p, i) => {
      const q = points[i + 1] || p.map((x, j) => 2 * x - points[i - 1][j]);
      for (const side of [-1, 1]) { at.push(...p); next.push(...q); info.push(side, i / (n - 1), seed); }
      if (i) { const k = base + i * 2; index.push(k - 2, k - 1, k, k, k - 1, k + 1); }
    });
  };
  routes.forEach(([a, b], n) => {
    const p = spot(...hubs[a]), q = spot(...hubs[b]), angle = Math.acos(p[0] * q[0] + p[1] * q[1] + p[2] * q[2]), points = [];
    for (let i = 0; i <= 56; i++) {
      const t = i / 56, u = Math.sin((1 - t) * angle) / Math.sin(angle), w = Math.sin(t * angle) / Math.sin(angle), up = 1.003 + Math.sin(Math.PI * t) * (.015 + angle * angle * .085);
      points.push(p.map((x, j) => (x * u + q[j] * w) * up));
    }
    ribbon(points, (n * .618034) % 1);
  });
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
export function createGlobe(canvas, box, { map, sun = [.86, .44, .02], dawn = 0, yaw = 1.16, pitch = .44, dist = 3.6 } = {}) {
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

  const light = sun.map(v => v / Math.hypot(...sun));
  let ready = false, image = null, gone = false;
  bitmap(map).then(i => { gone ? i.close?.() : image = i; }, () => { gone = true; });

  const buffers = {};
  let count = 0, dots = 0;
  /* Built in small steps, so the page never stops for it */
  const steps = [
    ...all.map(p => () => { if (!gl.getProgramParameter(p.program, gl.LINK_STATUS)) return null; for (const n of ["size", "center", "radius", "dist", "time", "dawn", "sun", "turn", "map", "wide"]) p.at[n] = gl.getUniformLocation(p.program, n); }),
    () => {
      const g = shapes();
      count = g.index.length; dots = g.node.length / 3;
      const put = (name, data, kind = gl.ARRAY_BUFFER, Type = Float32Array) => { buffers[name] = gl.createBuffer(); gl.bindBuffer(kind, buffers[name]); gl.bufferData(kind, new Type(data), gl.STATIC_DRAW); };
      put("full", [-1, -1, 3, -1, -1, 3]);
      for (const n of ["at", "next", "info", "node", "corner"]) put(n, g[n]);
      put("index", g.index, gl.ELEMENT_ARRAY_BUFFER, Uint16Array);
    },
    () => {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, image); image.close?.();
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.blendFunc(gl.ONE, gl.ONE); ready = true;
    }
  ];
  /* Does one step. True when everything is there, false while preparing, null if it can't work. */
  function prepare() {
    if (gone || gl.isContextLost()) return null;
    if (!ready && image && !(quiet && all.some(p => !gl.getProgramParameter(p.program, quiet.COMPLETION_STATUS_KHR))) && steps.shift()() === null) return null;
    return ready;
  }
  const feed = list => list.forEach(([name, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });

  return {
    prepare,
    /* Draws one frame. True once there is a picture, false while preparing, null if it can't work. */
    /* near: 1 is close to the edge of the planet, before sunrise. 0 is the whole view. */
    draw({ time, sharp = 1, lean = [0, 0], spin = 0, near = 0 }) {
      if (gone || gl.isContextLost()) return null;
      if (!ready) return prepare() && false;
      const a = canvas.getBoundingClientRect(), b = box.getBoundingClientRect();
      const W = Math.round(a.width * sharp), H = Math.round(a.height * sharp);
      if (!W || !H) return true;
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      gl.viewport(0, 0, W, H);
      /* Seen from closer, the planet is larger. The place where the sun comes up stays where it is. */
      const whole = b.width / 2 * sharp, radius = whole * (1 + near ** 1.5 * 1.7), [u, v] = light.map(n => n / Math.hypot(light[0], light[1]));
      const x = (b.left + b.width / 2 - a.left) * sharp + u * (whole - radius), y = (a.bottom - b.top - b.height / 2) * sharp + v * (whole - radius);
      const turn = matrix(yaw + near * .55 + time * .016 + spin + lean[0] * .22, pitch + lean[1] * .14);
      const use = p => {
        gl.useProgram(p.program);
        gl.uniform2f(p.at.size, W, H); gl.uniform2f(p.at.center, x, y);
        gl.uniform1f(p.at.radius, radius); gl.uniform1f(p.at.dist, dist - (dist - 1.7) * near); gl.uniform1f(p.at.time, time);
        gl.uniformMatrix3fv(p.at.turn, false, turn);
      };
      gl.disable(gl.BLEND);
      use(sphere); gl.uniform1f(sphere.at.dawn, dawn * (1 - near * .8)); gl.uniform3fv(sphere.at.sun, light); gl.uniform1i(sphere.at.map, 0);
      feed([["full", 2]]); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      use(ribbons); gl.uniform1f(ribbons.at.wide, Math.max(2.6, Math.min(3.6, radius / sharp * .009)) * sharp);
      feed([["at", 3], ["next", 3], ["info", 3]]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.index); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      use(nodes); feed([["node", 3], ["corner", 3]]); gl.drawArrays(gl.TRIANGLES, 0, dots);
      return true;
    },
    /* Gives the memory on the graphics card back */
    dispose() { if (gone) return; gone = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); }
  };
}
