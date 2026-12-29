/* The server hallway behind the middle of the homepage, drawn with WebGL and no libraries.
   It is a straight hall, so every point of the window can be worked out on its own: the light goes from the camera to a wall, the floor,
   the ceiling, or out through the open end into the night. The racks on the walls are one picture, repeated (hall.webp).
   Distances are in meters: 2.6 wide and 3 high. z grows on the way in. */
const { bitmap } = await import("./app.js" + new URL(import.meta.url).search);

export const long = 62; /* from the first rack to the open end */
const corner = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
const paint = `precision highp float;
uniform sampler2D racks, lamps;
uniform vec2 size, aim; uniform vec3 eye; uniform float focal, turn, time, power, veil;
const vec3 BG = vec3(7., 11., 20.) / 255., ICE = vec3(.50, .80, 1.), BLUE = vec3(.16, .42, 1.);
const float W = 1.3, H = 3., STRIP = 2.30, END = ${long.toFixed(1)};
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
/* A thin bright line with soft edges, never thinner than one point of the window */
float thin(float d, float half2, float px) { float w = max(half2, px * .6); return smoothstep(w + px, w - px * .5, abs(d)) * half2 / w; }

/* One wall. q: along the hall, and up. soft: how blurred, for the reflection. */
vec3 wall(vec2 q, float side, float px, float soft) {
  vec2 uv = vec2((side > 0. ? q.x : -q.x + 1.2) / 4.8, 1. - q.y / H);
  vec3 c = texture2D(racks, uv, soft).rgb; c *= c * 1.5;
  /* Every lamp has its own rhythm. Most of them just stay on. */
  float l = texture2D(lamps, uv, soft).r;
  vec2 cell = floor(vec2(uv.x * 132., uv.y * 66.)); float n = hash(cell + side * 7.), beat = step(.78, n) * step(.5, fract(time * (.35 + n * 1.9) + n * 31.));
  c += l * mix(BLUE * 3., ICE * 2.6, step(.55, hash(cell + 3.))) * (1. - beat * .85);
  /* The line of light above the racks */
  float d = q.y - STRIP;
  c += ICE * 1.7 * thin(d, .013, px) + BLUE * .16 * exp(-abs(d) * 7.) + BLUE * .05 * exp(-abs(d) * 1.8);
  return c;
}
/* The night outside: the same dark blue, mountains and runway lights as at the airfield, where the hall leads */
float wave(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hash(vec2(i, 7.)), hash(vec2(i + 1., 7.)), f); }
vec3 night(vec3 r) {
  float up = r.y / r.z, x = r.x / r.z, px = 1. / focal; vec3 glow = vec3(.050, .118, .235) * (.55 + .45 * exp(-x * x * 5.));
  if (up > 0.) {
    vec3 c = mix(glow, BG * .5, smoothstep(0., .5, pow(up, .8)));
    vec2 cell = floor(r.xy / r.z * 90.), o = r.xy / r.z * 90. - cell - .5; float s = hash(cell + 17.3);
    c += vec3(.6, .8, 1.) * step(.975, s) * smoothstep(.16, 0., length(o - (hash(cell + 3.1) - .5) * .6)) * smoothstep(.10, .35, up) * .5;
    for (int i = 0; i < 3; i++) { float f = float(i), high = .115 - f * .034 + (wave(x * (5. + f * 3.) + f * 9.) - .5) * .060 + (wave(x * 17. + f * 5.) - .5) * .022 + (wave(x * 47. + f) - .5) * .008; c = mix(c, mix(glow * (.62 - f * .16), BG * .5, .15 + f * .25), smoothstep(-px, px, high - up)); }
    return c;
  }
  float z = 1.52 / max(-up, 1e-3), side = x * z; vec3 c = mix(glow * .55, BG * .55, smoothstep(0., .16, -up));
  /* Lights along the way, closer together the farther they are */
  float row = min(abs(side - 2.6), abs(side + 2.6)), mark = abs(fract(z / 3.4) - .5) * 3.4, big = .050 + z * px * .8;
  c += ICE * (exp(-(row * row + mark * mark * .30) / (big * big)) * .9 + exp(-row * row / (big * big * 30.)) * .035) * min(1., 26. / z);
  return c;
}
void main() {
  vec2 q = (gl_FragCoord.xy - aim * size) / focal; float cy = cos(turn), sy = sin(turn);
  vec3 r = normalize(vec3(q.x * cy + sy, q.y, cy - q.x * sy)); r.z = max(r.z, 1e-3);
  /* Never exactly along the hall: that would divide by zero and leave a black line */
  if (abs(r.x) < 1e-4) r.x = 1e-4; if (abs(r.y) < 1e-4) r.y = 1e-4;
  vec3 col = vec3(0.);
  float near = mix(.30, 1., smoothstep(30., 9., END - eye.z)); /* From far away the open end is as dark as the end of the hall */
  float tx = (r.x > 0. ? W - eye.x : -W - eye.x) / r.x, ty = (r.y > 0. ? H - eye.y : -eye.y) / r.y, tz = (END - eye.z) / r.z;
  float t = min(tx, ty); vec3 p = eye + r * t; float px = t / focal, fog = exp(-t * .066);
  if (tz < t) col = night(r) * near;
  else if (tx < ty) col = wall(p.zy, r.x, px, 0.) * fog;
  else if (r.y > 0.) {
    /* The ceiling: dark panels between beams, and light from the two lines */
    float beam = smoothstep(.10 + px * 3., .06, abs(fract(p.z / 1.2) - .5) * 1.2), e = W - abs(p.x);
    col = (BLUE * .050 * exp(-e * 2.6) * (1. - beam * .75) + BG * .30) * fog;
  } else {
    /* The floor is polished: it shows the walls upside down, softer the higher they stand */
    vec3 m = vec3(r.x, -r.y, r.z); float sx = (r.x > 0. ? W - p.x : -W - p.x) / r.x, sz = (END - p.z) / r.z, sy2 = H / m.y, s = min(sx, sy2);
    float mirror = .30 + .62 * pow(1. - m.y, 3.), wide = 1.2 + s * 1.1; vec3 back = vec3(0.);
    if (sz < s) back = night(m) * near; else if (sx < sy2) { vec3 h = p + m * s; back = wall(h.zy, r.x, px * (1. + s * 6.), min(wide, 4.5)) * exp(-(t + s) * .066); }
    vec2 tile = abs(fract(p.xz / .6) - .5) * .6; float seam = max(smoothstep(.291 - px * 2., .298, tile.x) , smoothstep(.291 - px * 8., .298, tile.y)) * exp(-t * .22);
    float grain = .9 + .2 * hash(floor(p.xz / .6)), e = W - abs(p.x);
    col = back * mirror * grain * (1. - seam * .7) + BLUE * .020 * exp(-e * 1.4) * fog;
  }
  /* Light in the air at the far end */
  float far = length(vec2(r.x, r.y * 1.2)) / r.z; col += BLUE * .10 * exp(-far * 9.) * (1. - exp(-t * .05));
  col = 1. - exp(-col * 1.55);
  col = BG + col * (1. - BG) * power;
  /* veil: darker behind text, and the bright lines most of all */
  col *= mix(1., min(1., .30 / max(max(col.r, max(col.g, col.b)), .001)), min(1., veil * 1.5));
  gl_FragColor = vec4(mix(BG, col, 1. - veil) + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

export function createHall(canvas) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  if (info && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))) { gl.getExtension("WEBGL_lose_context")?.loseContext(); return null; }
  const quiet = gl.getExtension("KHR_parallel_shader_compile"), fine = gl.getExtension("EXT_texture_filter_anisotropic");
  const program = gl.createProgram(), at = {};
  for (const [type, code] of [[gl.VERTEX_SHADER, corner], [gl.FRAGMENT_SHADER, paint]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program);
  let gone = false, pictures = 0, ready = false;
  canvas.addEventListener("webglcontextlost", () => gone = true);
  ["hall", "hall-lamps"].forEach(async (name, unit) => {
    let picture; try { picture = await bitmap((unit || innerWidth > 760 ? name : name + "-small") + ".webp"); } catch { gone = true; return; }
    if (gone) return;
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture); picture.close?.(); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(fine.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    pictures++;
  });
  /* Does one step. True when everything is there, false while preparing, null if it can't work. */
  function prepare() {
    if (gone || gl.isContextLost()) return null;
    if (ready || pictures < 2 || quiet && !gl.getProgramParameter(program, quiet.COMPLETION_STATUS_KHR)) return ready;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    for (const n of ["racks", "lamps", "size", "aim", "veil", "eye", "focal", "turn", "time", "power"]) at[n] = gl.getUniformLocation(program, n);
    gl.uniform1i(at.racks, 0); gl.uniform1i(at.lamps, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p"); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    return ready = true;
  }
  return {
    prepare,
    /* walk: how far along the hall, in meters. light: how bright, from 0 to 1. dim: how much darker because of text. */
    draw({ time, sharp = 1, lean = [0, 0], walk = 0, light = 1, dim = 0 }) {
      if (gone || gl.isContextLost()) return null;
      if (!ready) return prepare() && false;
      const { width, height } = canvas.getBoundingClientRect(), w = Math.round(width * sharp), h = Math.round(height * sharp);
      if (!w || !h) return true;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(at.size, w, h); gl.uniform2f(at.aim, .5, .54); gl.uniform1f(at.focal, Math.max(w * .56, h * .62)); gl.uniform1f(at.time, time);
      gl.uniform3f(at.eye, Math.sin(time * .11) * .05 + lean[0] * .16, 1.52 + Math.sin(time * .16 + 1) * .02 - lean[1] * .07, walk);
      gl.uniform1f(at.turn, lean[0] * .030 + Math.sin(time * .07) * .006); gl.uniform1f(at.power, light); gl.uniform1f(at.veil, dim);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
    dispose() { gone = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); }
  };
}
