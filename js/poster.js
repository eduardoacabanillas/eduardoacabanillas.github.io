/* The picture that fills the first screen of a project page.
   Next to every picture is a small one that says how near everything is. With it, the camera can move forward into the scene as the page
   scrolls, drift a little, and follow the pointer: near things grow and move more than far things.
   Light travels along the cables. Their paths come from the 3D model the picture was made with (js/paths.js). */
const { bitmap } = await import("./app.js" + new URL(import.meta.url).search);
const spot = `attribute vec2 spot; void main() { gl_Position = vec4(spot, 0., 1.); }`;
const paint = `precision highp float; uniform sampler2D picture, depth; uniform vec4 box; uniform vec2 whole, move, goal; uniform float push, time;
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
  gl_FragColor = vec4(color + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
/* The lights on the cables. spot: place in the picture and how near. mark: strength, size, and 1 for the red ones. */
const dotSpot = `attribute vec3 spot; attribute vec3 mark; uniform vec4 box; uniform vec2 whole, move, goal; uniform float push; varying float power, red;
void main() { vec2 a = goal + (spot.xy + move * (spot.z - .25) - goal) / (1. - push * spot.z), s = (box.xy + a * box.zw) / whole; power = mark.x; red = mark.z; gl_Position = vec4(s.x * 2. - 1., 1. - s.y * 2., 0., 1.); gl_PointSize = mark.y * box.w / 1000. * (.35 + spot.z) / (1. - push * spot.z); }`;
const dotPaint = `precision mediump float; varying float power, red;
void main() { vec2 q = gl_PointCoord * 2. - 1.; float d = dot(q, q); if (d > 1.) discard; float core = exp(-d * 9.); gl_FragColor = vec4(mix(mix(vec3(.30, .62, 1.), vec3(1., .34, .30), red), vec3(1.), core * .8) * (core + exp(-d * 3.) * .28) * power, 0.); }`;

export function createPoster(canvas, image, paths) {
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

  /* A phone that is turned gets the other picture, with its own depth */
  let gone = false, linked = false, now = "", ready = false, shot = null, w = 0, h = 0;
  const textures = [gl.createTexture(), gl.createTexture()];
  const put = (unit, picture) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture); picture.close?.();
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  };
  async function change() {
    const src = now = image.currentSrc, tall = src.includes("-tall"), twin = src.replace(/(-tall)?\.webp/, "$1-depth.webp"); let both; ready = false;
    try { both = await Promise.all([bitmap(src), bitmap(twin)]); } catch { if (now === src) gone = true; return; }
    if (gone || now !== src) return;
    both.forEach((picture, unit) => put(unit, picture)); shot = paths[tall ? "tall" : "wide"]; ready = true;
  }
  change();
  canvas.addEventListener("webglcontextlost", () => gone = true);

  /* The place on a path after a part of its way */
  const data = new Float32Array(400 * 6);
  function lights(time) {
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
    draw({ time, sharp, lean, spin = 0, go = 0 }) {
      if (gone || gl.isContextLost()) return null;
      if (image.currentSrc !== now) change();
      if (!ready || !linked && quiet && all.some(o => !gl.getProgramParameter(o.program, quiet.COMPLETION_STATUS_KHR))) return false;
      if (!linked) { if (all.some(o => !gl.getProgramParameter(o.program, gl.LINK_STATUS))) return null; linked = true; }
      if (go >= 1) return true;
      const { width, height } = canvas.getBoundingClientRect(), W = Math.round(width * sharp), H = Math.round(height * sharp);
      if (!W || !H) return false;
      if (W !== w || H !== h) { canvas.width = w = W; canvas.height = h = H; gl.viewport(0, 0, w, h); }
      /* The same part of the picture as in the page: it covers the window. shot.at: which part stays when it is cut. */
      const size = Math.max(W / image.naturalWidth, H / image.naturalHeight), a = image.naturalWidth * size, b = image.naturalHeight * size, cut = getComputedStyle(image).objectPosition.split(" ").map(v => parseFloat(v) / 100);
      /* The camera arrives, then drifts. Scrolling moves it on into the scene. */
      const settle = Math.exp(-time * 1.3), push = shot.near * (.10 - .10 * settle + Math.sin(time * .16) * .012 + go * .62);
      const move = [(Math.sin(time * .13) * .5 + lean[0] * .9) * .020 - spin * .14, (Math.sin(time * .18 + 1) * .3 + lean[1] * .7) * .013];
      const use = o => {
        gl.useProgram(o.program);
        gl.uniform4f(o.box, (W - a) * cut[0], (H - b) * cut[1], a, b); gl.uniform2f(o.whole, W, H); gl.uniform2f(o.move, ...move); gl.uniform2f(o.goal, ...shot.goal); gl.uniform1f(o.push, push);
      };
      gl.disable(gl.BLEND); use(scene); gl.uniform1i(scene.picture, 0); gl.uniform1i(scene.depth, 1);
      const field = (o, buffer, list) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); let from = 0; const stride = list.reduce((s, f) => s + f[1], 0) * 4; for (const [name, n] of list) { const at = gl.getAttribLocation(o.program, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, gl.FLOAT, false, stride, from); from += n * 4; } };
      field(scene, full, [["spot", 2]]); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const n = lights(time);
      if (n) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); use(dots);
        field(dots, points, [["spot", 3], ["mark", 3]]); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * 6), gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, n);
      }
      return true;
    },
    dispose() { gone = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); }
  };
}
