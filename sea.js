"use strict";
/* The night sea behind the first screen and the contact section.
   One WebGL shader draws the sky, water, lighthouse and beam. No libraries.
   Without WebGL or a graphics card, the still pictures (sea.webp, sea-phone.webp
   and sea-far.webp) stay in place. */
const seaShader = `
precision highp float;
uniform vec2 size, focus, cam;
uniform float scale, time, turn;

const vec3 LAMP = vec3(0., 10.9, 34.);
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.; a *= .5; } return v; }

/* Light scattered by the mist, for the beam pointing along d */
vec3 shaft(vec3 ro, vec3 rd, vec3 d, float far) {
  vec3 w = ro - LAMP;
  float b = dot(rd, d), e = dot(d, w), g = dot(rd, w), den = max(1. - b * b, .02);
  float s = clamp((e - b * g) / den, 0., 260.);
  float t = clamp(dot(LAMP + d * s - ro, rd), 0., far);
  float r = .3 + s * .070, off = length(ro + rd * t - LAMP - d * s) / r;
  float mist = .92 + .75 * exp(-s * .035) * (-.5 + noise(vec2(s * .22 - time * .25, off * 1.3 + time * .08)));
  float core = exp(-off * off * 1.7) + .35 * exp(-off * off * 6.);
  vec3 tint = mix(vec3(1., .9, .74), vec3(.46, .76, 1.), smoothstep(0., 26., s));
  return tint * core * mist * exp(-s * .017) / (r * sqrt(den)) * .80;
}
vec3 beams(vec3 ro, vec3 rd, float far) {
  vec3 d = normalize(vec3(cos(turn), -.035, sin(turn)));
  return shaft(ro, rd, d, far) + .4 * shaft(ro, rd, vec3(-d.x, d.y, -d.z), far);
}

vec3 sky(vec3 rd) {
  float h = max(rd.y, 0.);
  vec3 c = mix(vec3(.026, .092, .180), vec3(.006, .020, .050), smoothstep(0., .36, h));
  c += vec3(.03, .13, .22) * exp(-h * 11.) * (.25 + .75 * exp(-rd.x * rd.x * 7.));
  float band = cloud(vec2(rd.x * 2.4 + rd.y * 1.6, rd.y * 3.4 - rd.x) + 4.);
  c += vec3(.040, .085, .150) * smoothstep(.40, .82, band) * smoothstep(.02, .3, h);
  vec2 g = rd.xy / max(rd.z, .2) * 46., id = floor(g);
  float k = hash(id);
  vec2 at = fract(g) - .5 - .6 * (vec2(hash(id + 3.), hash(id + 9.)) - .5);
  float star = smoothstep(.09, 0., length(at)) * step(.86, k) * (.35 + .65 * fract(k * 91.));
  star *= .75 + .25 * sin(time * (1. + k * 2.) + k * 90.);
  c += vec3(.75, .88, 1.) * star * smoothstep(.03, .2, h);
  float low = cloud(vec2(rd.x * 3. + time * .006, rd.y * 16.));
  c = mix(c, vec3(.022, .064, .118), smoothstep(.45, .8, low) * exp(-h * 9.) * .7);
  return c;
}

/* Lighthouse, rock and the keeper's house */
float box(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
float tube(vec3 p, float r, float h) { vec2 d = vec2(length(p.xz) - r, abs(p.y) - h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }
vec2 near(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
vec2 map(vec3 p) {
  p.z -= LAMP.z;
  float up = clamp((p.y - 1.) / 8.4, 0., 1.);
  float wall = max(length(p.xz) - mix(1.42, .92, up), abs(p.y - 5.2) - 4.2) * .92;
  vec2 m = vec2(wall, 1.);
  m = near(m, vec2(tube(p - vec3(0, 9.55, 0), 1.42, .13), 2.));
  float rail = max(abs(length(p.xz) - 1.34) - .025, min(abs(p.y - 10.28) - .03, abs(p.y - 10.) - .02));
  float a = atan(p.z, p.x) * 7.;
  rail = min(rail, max(max(abs(length(p.xz) - 1.34) - .03, abs(p.y - 9.95) - .34), abs(sin(a)) * .19 - .03));
  m = near(m, vec2(rail * .7, 2.));
  m = near(m, vec2(tube(p - vec3(0, 10.75, 0), .66, 1.05), 3.));
  float frame = max(max(abs(length(p.xz) - .7) - .03, abs(p.y - 10.75) - 1.05), abs(sin(atan(p.z, p.x) * 4. + .4)) * .17 - .025);
  m = near(m, vec2(frame * .7, 2.));
  vec3 q = p - vec3(0, 11.8, 0);
  m = near(m, vec2(max(length(q * vec3(1, .95, 1)) - .92, -q.y), 2.));
  m = near(m, vec2(tube(p - vec3(0, 13.1, 0), .035, .6), 2.));
  m = near(m, vec2(length(p - vec3(0, 12.78, 0)) - .13, 2.));
  vec3 h = p - vec3(3.5, 2.1, .3);
  float house = box(h, vec3(1.25, .8, 1.));
  float roof = max(dot(vec2(abs(h.z), h.y - 1.55), vec2(.64, .77)), abs(h.x) - 1.42);
  m = near(m, vec2(house, 5.)); m = near(m, vec2(max(roof, .72 - h.y), 2.));
  m = near(m, vec2(box(h - vec3(.8, 1.5, .2), vec3(.16, .5, .16)), 2.));
  float rough = noise(p.xz * .8 + p.y * .6) * .9 + noise(p.xz * 2.3 - p.y) * .42 + noise(p.xy * 5.) * .14 + noise(p.xy * 11. + p.z * 6.) * .06;
  float rock = (length((p - vec3(1.6, -1.3, 0)) * vec3(.42, 1., .55)) - 2.55 - rough * .75 + .35) * .55;
  m = near(m, vec2(rock, 4.));
  return m;
}
/* rgb and how solid the point is */
vec4 land(vec3 ro, vec3 rd) {
  /* Skip rays that pass well outside the island */
  float mid = (LAMP.z - ro.z) / max(rd.z, .01);
  vec3 c = ro + rd * mid;
  if (rd.z < .1 || c.x < -8. || c.x > 11. || c.y > 14.5) return vec4(0);
  float t = mid - 8. / rd.z, seen = 0.; vec2 m; vec3 p;
  for (int i = 0; i < 64; i++) { p = ro + rd * t; m = map(p); if (m.x < .012) { seen = 1.; break; } t += m.x; if (t > mid + 8.) break; }
  if (seen < .5 || p.y < -.05) return vec4(0);
  vec2 e = vec2(.02, 0);
  vec3 n = normalize(vec3(map(p + e.xyy).x - map(p - e.xyy).x, map(p + e.yxy).x - map(p - e.yxy).x, map(p + e.yyx).x - map(p - e.yyx).x));
  vec3 q = p - vec3(0, 0, LAMP.z), k;
  float moon = max(dot(n, normalize(vec3(-.75, .45, -.55))), 0.), edge = pow(1. - max(dot(n, -rd), 0.), 3.);
  if (m.y < 1.5) {
    float stripe = step(.5, fract((q.y - 1.) / 3.36));
    k = mix(vec3(.62, .72, .84), vec3(.045, .20, .36), stripe) * (.90 + .1 * noise(q.xy * 5.));
    float win = step(abs(q.x + .1), .15) * step(abs(fract((q.y - 2.9) / 2.8) - .5), .1) * step(3., q.y) * step(q.y, 9.);
    float door = step(abs(q.x + .1), .3) * step(q.y, 2.4);
    k = k * (moon * .95 + .07 + edge * .10);
    k = mix(k, vec3(1., .72, .36) * .95, win); k = mix(k, vec3(.02, .05, .09), door);
    k += vec3(1., .82, .55) * .35 * smoothstep(7.8, 9.4, q.y);
  } else if (m.y < 2.5) k = vec3(.05, .14, .24) * (.35 + moon * 1.7) + vec3(.3, .5, .7) * edge * .25;
  else if (m.y < 3.5) k = mix(vec3(1., .82, .52), vec3(1., .97, .90), pow(max(dot(n, -rd), 0.), 1.5)) * 1.25;
  else if (m.y < 4.5) {
    k = vec3(.024, .050, .082) * (.22 + moon * 2.4) + vec3(.10, .20, .30) * edge * .35;
    k += vec3(.20, .35, .46) * smoothstep(.55, .05, p.y + noise(p.xz * 2.5 + time * .5) * .5) * .35;
  } else {
    k = vec3(.20, .27, .36) * (.16 + moon * .9);
    vec2 w = abs(vec2(abs(q.x - 3.4) - .55, q.y - 2.1)) - vec2(.2, .26);
    k = mix(k, vec3(1., .70, .34), step(max(w.x, w.y), 0.) * step(n.z, -.5));
  }
  return vec4(k, 1);
}
vec3 waves(vec2 p, float far) {
  float a = 0., b = 0., amp = 1.; vec2 q = p * vec2(.32, .55);
  for (int i = 0; i < 5; i++) {
    vec2 o = q + vec2(time * .34, -time * .22) * (1. + float(i) * .35);
    float n = noise(o), e = .12;
    a += amp * (noise(o + vec2(e, 0)) - n); b += amp * (noise(o + vec2(0, e)) - n);
    q = mat2(.8, .6, -.6, .8) * q * 1.95; amp *= .72;
  }
  float calm = 1. / (1. + far * .022);
  return normalize(vec3(-a * 1.25 * calm, 1., -b * 1.9 * calm));
}
void main() {
  vec2 px = (gl_FragCoord.xy - focus) / scale;
  vec3 ro = vec3(cam.x, 2.3 + cam.y, 0), rd = normalize(vec3(px, 1.)), c;
  float far = rd.y < 0. ? -ro.y / rd.y : 1e3;
  vec4 isle = land(ro, rd);
  float solid = isle.a;
  if (solid > .5) c = isle.rgb;
  else if (rd.y < 0.) {
    vec3 p = ro + rd * far, n = waves(p.xz, far), r = reflect(rd, n);
    r.y = abs(r.y);
    float f = .03 + .97 * pow(1. - max(dot(n, -rd), 0.), 4.);
    vec4 mirror = land(p, normalize(vec3(r.x, r.y, r.z)));
    mirror.a *= smoothstep(9., 20., far); /* close up, reflections break apart */
    vec3 seen = mix(sky(r), mirror.rgb, mirror.a) + beams(p, r, 1e3) * .75;
    c = mix(vec3(.004, .020, .042), seen, clamp(f, 0., .9));
    /* The beam lighting up the water it passes over */
    vec2 d = p.xz - LAMP.xz; float s = length(d), way = dot(d / s, vec2(cos(turn), sin(turn)));
    float swath = smoothstep(.976, 1., way) + .3 * smoothstep(.984, 1., -way);
    float glint = pow(max(n.x * -sign(d.x) * .8 + n.z * -.55 + .30, 0.), 2.);
    c += vec3(.44, .70, .90) * swath * (.05 + glint * 1.7) * exp(-s * .014) * smoothstep(3., 9., s);
    /* Lamp light on the water in front of the rock */
    float path = exp(-pow((p.x) / (1. + (LAMP.z - p.z) * .06), 2.));
    c += vec3(1., .74, .44) * path * pow(max(n.y - .82, 0.) * 5., 1.) * smoothstep(.0, .25, abs(n.x)) * .22 * smoothstep(34., 20., p.z) * smoothstep(8., 18., far);
    c = mix(c, vec3(.040, .150, .260), smoothstep(60., 700., far) * .8);
  } else c = sky(rd);
  c += beams(ro, rd, solid > .5 ? LAMP.z - 1.5 : far);
  /* Glow around the lamp */
  vec2 l = px - (LAMP.xy - ro.xy) / LAMP.z;
  float o = length(l);
  c += vec3(1., .80, .52) * (.0016 / (o * o + .0018)) * .42 + vec3(.20, .46, .80) * .055 / (o * 6. + .30) * .62;
  c = 1. - exp(-c * 1.25);
  c = pow(c, vec3(.92));
  gl_FragColor = vec4(c + (hash(gl_FragCoord.xy + fract(time)) - .5) / 180., 1);
}`;

/* place(w, h) says where the foot of the lighthouse stands and how large it is */
function sea(canvas, place) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  /* Drawing this without a graphics card would make the page slow */
  const card = gl.getExtension("WEBGL_debug_renderer_info");
  if (card && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gl.getParameter(card.UNMASKED_RENDERER_WEBGL))) return null;
  const quiet = gl.getExtension("KHR_parallel_shader_compile"); /* prepare in the background */
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}"], [gl.FRAGMENT_SHADER, seaShader]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(program, s);
  }
  gl.bindAttribLocation(program, 0, "p");
  gl.linkProgram(program);
  let at;
  const setup = () => {
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    at = Object.fromEntries(["size", "focus", "cam", "scale", "time", "turn"].map(n => [n, gl.getUniformLocation(program, n)]));
  };
  return {
    /* Draws one frame. True once there is a picture, false while preparing, null if it can't work. */
    draw(time, turn, cam, sharp) {
      if (gl.isContextLost()) return null;
      if (!at) {
        if (quiet && !gl.getProgramParameter(program, quiet.COMPLETION_STATUS_KHR)) return false;
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
        setup();
      }
      const w = canvas.clientWidth, h = canvas.clientHeight, W = Math.round(w * sharp), H = Math.round(h * sharp);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); }
      const { x, y, tall } = place(w, h);
      gl.uniform2f(at.size, W, H);
      gl.uniform2f(at.focus, x * sharp, (h - y) * sharp);
      gl.uniform1f(at.scale, tall / 8.6 * 34 * sharp);
      gl.uniform2f(at.cam, cam[0], cam[1]);
      gl.uniform1f(at.time, time); gl.uniform1f(at.turn, turn);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    }
  };
}
