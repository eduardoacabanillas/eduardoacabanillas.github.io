/* The picture that fills the first screen of a project page, and the projects on the homepage.
   Next to every picture is a small one that says how near everything is. With it, the camera can move forward into the scene as the page
   scrolls, drift a little, and follow the pointer: near things grow and move more than far things.
   Light travels along the cables. Their paths come from the 3D model the picture was made with (js/paths.js).
   When another picture takes over, the camera flies on into the old one while the new one comes up. */
const { bitmap } = await import("./app.js" + new URL(import.meta.url).search);
const spot = `attribute vec2 spot; void main() { gl_Position = vec4(spot, 0., 1.); }`;
const paint = `precision highp float; uniform sampler2D picture, depth; uniform vec4 box; uniform vec2 whole, move, goal; uniform float push, show;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float near(vec2 p) { return texture2D(depth, clamp(p, .002, .998)).r; }
vec2 from(vec2 a, float n) { return goal + (a - goal) * (1. - push * n) - move * (n - .25); }
void main() {
  vec2 a = (vec2(gl_FragCoord.x, whole.y - gl_FragCoord.y) - box.xy) / box.zw;
  /* Which part of the picture lands here: look from near to far until something is there, then find its exact distance */
  float far = 0., close = 1.;
  for (int i = 0; i < 20; i++) { float n = 1. - float(i) * .05; if (near(from(a, n)) >= n) { far = n; break; } close = n; }
  if (far < 1.) for (int i = 0; i < 5; i++) { float n = (far + close) * .5; if (near(from(a, n)) >= n) far = n; else close = n; }
  vec3 color = texture2D(picture, clamp(from(a, far), .001, .999)).rgb;
  gl_FragColor = vec4(color + (hash(gl_FragCoord.xy) - .5) / 255., show);
}`;
/* The lights on the cables. spot: place in the picture and how near. mark: strength, size, and 1 for the red ones. */
const dotSpot = `attribute vec3 spot; attribute vec3 mark; uniform vec4 box; uniform vec2 whole, move, goal; uniform float push, show; varying float power, red;
void main() { vec2 a = goal + (spot.xy + move * (spot.z - .25) - goal) / (1. - push * spot.z), s = (box.xy + a * box.zw) / whole; power = mark.x * show; red = mark.z; gl_Position = vec4(s.x * 2. - 1., 1. - s.y * 2., 0., 1.); gl_PointSize = mark.y * box.w / 1000. * (.35 + spot.z) / (1. - push * spot.z); }`;
const dotPaint = `precision mediump float; varying float power, red;
void main() { vec2 q = gl_PointCoord * 2. - 1.; float d = dot(q, q); if (d > 1.) discard; float core = exp(-d * 9.); gl_FragColor = vec4(mix(mix(vec3(.30, .62, 1.), vec3(1., .34, .30), red), vec3(1.), core * .8) * (core + exp(-d * 3.) * .28) * power, 0.); }`;

/* pick(): what to show now: the picture in the page and its places from js/paths.js, or null for nothing.
   A picture without depth has flat: true there. With alone, there is no flight from the picture before.
   next: the pictures that may come after this one.
   wake(): called when a new picture is ready. */
export function createPoster(canvas, pick, wake = () => {}) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const info = gl.getExtension("WEBGL_debug_renderer_info"), card = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
  if (/swiftshader|llvmpipe|software|basic render/i.test(card)) { gl.getExtension("WEBGL_lose_context")?.loseContext(); return null; }
  const quiet = gl.getExtension("KHR_parallel_shader_compile");
  const build = (v, f) => {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
    gl.linkProgram(program);
    return new Proxy({ program, at: {} }, { get: (o, name) => name === "program" ? program : o.at[name] ??= gl.getUniformLocation(program, name) });
  };
  const scene = build(spot, paint), dots = build(dotSpot, dotPaint), all = [scene, dots];
  const full = gl.createBuffer(), points = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, full); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  /* now: the picture that shows. old: the one before it, while it goes away. A phone that is turned gets the other picture, with its own depth. */
  let gone = false, linked = false, now = null, old = null, asked = "", turn = 1, w = 0, h = 0;
  const texture = picture => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    if (picture) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture); picture.close?.(); }
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([64, 64, 64, 0]));
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const drop = p => p?.textures.forEach(t => gl.deleteTexture(t));
  /* The picture and its depth, on the way or already here */
  const stock = new Map();
  const get = ({ image: { currentSrc: src }, paths }) => {
    if (!stock.has(src)) { const both = Promise.all([bitmap(src), paths.flat ? null : bitmap(src.replace(/(-tall)?\.webp/, "$1-depth.webp"))]); both.catch(() => {}); stock.set(src, both); }
    return stock.get(src);
  };
  /* The pictures on both sides are fetched before they are needed, and thrown away when the visitor moves on */
  let warm = "";
  function prepare(next) {
    if (warm === now.src) return; warm = now.src;
    const want = next.filter(n => n?.image.currentSrc);
    for (const [src, both] of stock) if (src !== asked && !want.some(n => n.image.currentSrc === src)) { stock.delete(src); both.then(all => all.forEach(p => p?.close?.()), () => {}); }
    want.forEach(get);
  }
  async function change(want) {
    const src = asked = want.image.currentSrc; if (now?.src === src) return;
    let both; try { both = await get(want); } catch { stock.delete(src); if (!now) gone = true; return; }
    if (gone || asked !== src || !stock.delete(src)) return;
    drop(old); old = now; now = { image: want.image, src, shot: want.paths[src.includes("-tall") ? "tall" : "wide"], textures: both.map(texture), born: null, push: 0 }; turn = old && !want.alone ? 0 : 1; wake();
  }
  canvas.addEventListener("webglcontextlost", () => gone = true);

  /* The place on a path after a part of its way */
  const data = new Float32Array(400 * 6);
  function lights(shot, time) {
    let n = 0;
    shot.cables.forEach(([red, ...path], i) => {
      const last = path.length / 3 - 1, long = path.at(-3) === path[0] && path.at(-2) === path[1] ? 9 : 5, t = (time / long + i * .381) % (long > 5 ? 1 : 1.5);
      for (let k = 0; k < 10; k++) {
        const q = t - k * .012; if (q < 0 && long === 5 || q > 1) continue;
        const s = (q + 1) % 1 * last, j = Math.min(last - 1, s | 0), f = s - j, end = long === 5 ? Math.min(1, q * 9, (1 - q) * 9) : 1;
        for (let c = 0; c < 3; c++) data[n * 6 + c] = path[j * 3 + c] + (path[j * 3 + 3 + c] - path[j * 3 + c]) * f;
        data[n * 6 + 3] = (1 - k / 10) ** 1.6 * end * .8; data[n * 6 + 4] = k ? 26 - k : 34; data[n * 6 + 5] = red; n++;
      }
    });
    return n;
  }
  return {
    /* go: how far the page has scrolled away from the picture, from 0 to 1 */
    draw({ time, sharp, lean, spin = 0, go = 0, gap = 0 }) {
      if (gone || gl.isContextLost()) return null;
      const want = pick();
      if (want?.image.currentSrc && want.image.currentSrc !== asked) change(want);
      if (!now || want?.alone && now.src !== want.image.currentSrc || !linked && quiet && all.some(o => !gl.getProgramParameter(o.program, quiet.COMPLETION_STATUS_KHR))) return false;
      if (!linked) { if (all.some(o => !gl.getProgramParameter(o.program, gl.LINK_STATUS))) return null; linked = true; }
      if (go >= 1 || !want) return true;
      const { width, height } = canvas.getBoundingClientRect(), W = Math.round(width * sharp), H = Math.round(height * sharp);
      if (!W || !H) return false;
      if (W !== w || H !== h) { canvas.width = w = W; canvas.height = h = H; gl.viewport(0, 0, w, h); }
      /* While motion is paused the new picture is there at once */
      if (old && (turn = gap ? turn + gap / 950 : 1) >= 1) { drop(old); old = null; }
      if (!old && want.next) prepare(want.next);
      const field = (o, buffer, list) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); let from = 0; const stride = list.reduce((s, f) => s + f[1], 0) * 4; for (const [name, n] of list) { const at = gl.getAttribLocation(o.program, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, gl.FLOAT, false, stride, from); from += n * 4; } };
      const layer = (p, show, out) => {
        const { image, shot } = p;
        /* The same part of the picture as in the page: it covers the window. The place it keeps when it is cut comes from the page too. */
        const size = Math.max(W / image.naturalWidth, H / image.naturalHeight), a = image.naturalWidth * size, b = image.naturalHeight * size, cut = getComputedStyle(image).objectPosition.split(" ").map(v => parseFloat(v) / 100);
        /* The camera arrives, then drifts. Scrolling moves it on into the scene, and so does leaving for the next picture. */
        p.born ??= time; const settle = Math.exp((p.born - time) * 1.3);
        if (!out) p.push = shot.near * (.10 - .10 * settle + Math.sin(time * .16) * .012 + go * .62);
        const push = p.push + out * out * .42 * shot.near;
        const move = [(Math.sin(time * .13) * .5 + lean[0] * .9) * .020 - spin * .14, (Math.sin(time * .18 + 1) * .3 + lean[1] * .7) * .013];
        const use = o => {
          gl.useProgram(o.program);
          gl.uniform4f(o.box, (W - a) * cut[0], (H - b) * cut[1], a, b); gl.uniform2f(o.whole, W, H); gl.uniform2f(o.move, ...move); gl.uniform2f(o.goal, ...shot.goal); gl.uniform1f(o.push, push); gl.uniform1f(o.show, show);
        };
        p.textures.forEach((t, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); });
        if (show < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND);
        use(scene); gl.uniform1i(scene.picture, 0); gl.uniform1i(scene.depth, 1);
        field(scene, full, [["spot", 2]]); gl.drawArrays(gl.TRIANGLES, 0, 3);
        const n = lights(shot, time);
        if (n) {
          gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); use(dots);
          field(dots, points, [["spot", 3], ["mark", 3]]); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * 6), gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, n);
        }
      };
      const soft = turn * turn * (3 - 2 * turn);
      if (old) layer(old, 1, soft); layer(now, old ? Math.max(.001, soft) : 1, 0);
      return true;
    },
    dispose() { gone = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); }
  };
}
