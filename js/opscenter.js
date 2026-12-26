/* The operations center at the top of the page.
   The room is a picture (room.webp). This adds what moves: the camera shifts a little, light travels
   along the links on the video wall, and the small lights on the server racks blink.
   room-depth.webp holds two gray pictures next to each other: how near everything is, and the rack lights. */
/* Where the links on the video wall are in the picture. Each point: across, down.
   wall: how near the wall is, on the scale of the depth picture. */
const wall = ".158", links = [
  [[0.5383,0.3877],[0.5405,0.3851],[0.5435,0.3822],[0.5458,0.3803],[0.548,0.3788],[0.5509,0.3772],[0.5531,0.3764],[0.5554,0.3758],[0.5583,0.3755],[0.5606,0.3757],[0.5628,0.3761],[0.5657,0.3772],[0.568,0.3783]],
  [[0.5383,0.3877],[0.5358,0.3852],[0.5325,0.3824],[0.53,0.3807],[0.5275,0.3793],[0.5242,0.3779],[0.5216,0.3773],[0.5191,0.377],[0.5158,0.3771],[0.5133,0.3776],[0.5107,0.3785],[0.5074,0.3801],[0.5049,0.3817]],
  [[0.5383,0.3877],[0.5381,0.3857],[0.5379,0.3832],[0.5377,0.3814],[0.5374,0.3797],[0.5372,0.3777],[0.537,0.3762],[0.5368,0.3749],[0.5365,0.3733],[0.5363,0.3722],[0.5361,0.3712],[0.5359,0.37],[0.5357,0.3693]],
  [[0.568,0.3783],[0.5717,0.3742],[0.5767,0.3696],[0.5804,0.3667],[0.5842,0.3643],[0.5892,0.3618],[0.5929,0.3606],[0.5967,0.3598],[0.6017,0.3596],[0.6054,0.36],[0.6091,0.3609],[0.6141,0.3628],[0.6179,0.3649]],
  [[0.568,0.3783],[0.5673,0.3776],[0.5663,0.3768],[0.5656,0.3763],[0.5649,0.376],[0.564,0.3756],[0.5632,0.3754],[0.5625,0.3754],[0.5616,0.3754],[0.5609,0.3756],[0.5602,0.3758],[0.5593,0.3763],[0.5585,0.3767]],
  [[0.568,0.3783],[0.5676,0.3791],[0.5672,0.3804],[0.5669,0.3815],[0.5666,0.3827],[0.5662,0.3846],[0.5659,0.3861],[0.5656,0.3877],[0.5652,0.3901],[0.5649,0.392],[0.5646,0.394],[0.5641,0.3969],[0.5638,0.3992]],
  [[0.5638,0.3992],[0.5641,0.4004],[0.5645,0.4023],[0.5648,0.4038],[0.5652,0.4056],[0.5655,0.4082],[0.5658,0.4103],[0.5661,0.4126],[0.5665,0.4159],[0.5668,0.4185],[0.5671,0.4213],[0.5675,0.4254],[0.5678,0.4286]],
  [[0.5678,0.4286],[0.5691,0.4298],[0.5709,0.4319],[0.5723,0.4337],[0.5736,0.4358],[0.5755,0.4391],[0.5768,0.4419],[0.5782,0.445],[0.5799,0.4495],[0.5813,0.4531],[0.5826,0.4571],[0.5844,0.4628],[0.5857,0.4674]],
  [[0.5857,0.4674],[0.5883,0.462],[0.5917,0.4553],[0.5942,0.4508],[0.5967,0.4466],[0.6001,0.4417],[0.6026,0.4385],[0.6052,0.4357],[0.6086,0.4326],[0.6111,0.4307],[0.6136,0.4292],[0.617,0.4278],[0.6195,0.4272]],
  [[0.6179,0.3649],[0.6183,0.3646],[0.6189,0.3643],[0.6194,0.3642],[0.6198,0.3642],[0.6204,0.3642],[0.6209,0.3643],[0.6213,0.3644],[0.6219,0.3647],[0.6224,0.3649],[0.6229,0.3653],[0.6234,0.3658],[0.6239,0.3663]],
  [[0.6179,0.3649],[0.6176,0.3655],[0.6173,0.3664],[0.6172,0.3672],[0.6169,0.3681],[0.6166,0.3695],[0.6165,0.3706],[0.6163,0.3718],[0.616,0.3735],[0.6158,0.3749],[0.6156,0.3763],[0.6153,0.3784],[0.615,0.3801]],
  [[0.6239,0.3663],[0.6263,0.3667],[0.6293,0.3678],[0.6317,0.3691],[0.634,0.3707],[0.6371,0.3734],[0.6395,0.3758],[0.6418,0.3786],[0.6449,0.3828],[0.6472,0.3864],[0.6495,0.3904],[0.6526,0.3962],[0.655,0.401]],
  [[0.6239,0.3663],[0.6254,0.3645],[0.6273,0.3624],[0.6287,0.3611],[0.6301,0.3599],[0.632,0.3587],[0.6335,0.3579],[0.6349,0.3574],[0.6368,0.357],[0.6382,0.3569],[0.6396,0.3571],[0.6415,0.3575],[0.643,0.3581]],
  [[0.6301,0.3538],[0.6296,0.3542],[0.629,0.3549],[0.6286,0.3554],[0.6281,0.3561],[0.6275,0.3572],[0.627,0.3581],[0.6266,0.359],[0.6259,0.3605],[0.6255,0.3617],[0.625,0.363],[0.6244,0.3648],[0.6239,0.3663]],
  [[0.6195,0.4272],[0.6208,0.4288],[0.6224,0.4313],[0.6237,0.4335],[0.6249,0.4359],[0.6266,0.4397],[0.6279,0.4429],[0.6291,0.4463],[0.6308,0.4514],[0.632,0.4555],[0.6333,0.4599],[0.6349,0.4662],[0.6361,0.4713]],
  [[0.655,0.401],[0.6559,0.4009],[0.6571,0.4008],[0.658,0.401],[0.6589,0.4012],[0.6602,0.4018],[0.6611,0.4023],[0.662,0.403],[0.6632,0.4042],[0.6642,0.4051],[0.665,0.4062],[0.6663,0.4079],[0.6672,0.4093]],
  [[0.6672,0.4093],[0.6688,0.4097],[0.6709,0.4105],[0.6725,0.4115],[0.6741,0.4126],[0.6762,0.4146],[0.6778,0.4163],[0.6794,0.4183],[0.6815,0.4213],[0.6831,0.4239],[0.6846,0.4267],[0.6867,0.4308],[0.6883,0.4341]],
  [[0.6883,0.4341],[0.6889,0.4309],[0.6896,0.4269],[0.6902,0.4241],[0.6907,0.4214],[0.6914,0.4181],[0.692,0.4159],[0.6925,0.4138],[0.6932,0.4112],[0.6937,0.4095],[0.6943,0.408],[0.695,0.4063],[0.6955,0.4051]],
  [[0.6955,0.4051],[0.6969,0.4024],[0.6987,0.3991],[0.7001,0.3969],[0.7015,0.3949],[0.7034,0.3925],[0.7047,0.3909],[0.7061,0.3896],[0.7079,0.3881],[0.7093,0.3872],[0.7107,0.3865],[0.7125,0.3859],[0.7139,0.3856]],
  [[0.6883,0.4341],[0.6908,0.4353],[0.694,0.4374],[0.6964,0.4395],[0.6989,0.442],[0.7021,0.4459],[0.7045,0.4493],[0.707,0.4532],[0.7102,0.4589],[0.7126,0.4637],[0.715,0.4688],[0.7183,0.4764],[0.7206,0.4825]],
  [[0.5383,0.3877],[0.5358,0.3892],[0.5325,0.392],[0.53,0.3947],[0.5275,0.3978],[0.5241,0.4026],[0.5216,0.4068],[0.5191,0.4115],[0.5157,0.4184],[0.5133,0.4242],[0.5107,0.4304],[0.5074,0.4394],[0.5048,0.4467]],
  [[0.6361,0.4713],[0.6376,0.4635],[0.6394,0.4537],[0.6409,0.4468],[0.6423,0.4404],[0.6442,0.4324],[0.6456,0.4269],[0.647,0.4218],[0.6489,0.4157],[0.6503,0.4116],[0.6517,0.408],[0.6535,0.4037],[0.655,0.401]],
  [[0.5383,0.3877],[0.5402,0.387],[0.5428,0.3864],[0.5447,0.3863],[0.5466,0.3864],[0.5492,0.387],[0.5511,0.3877],[0.553,0.3887],[0.5556,0.3904],[0.5575,0.392],[0.5594,0.3939],[0.5619,0.3968],[0.5638,0.3992]],
  [[0.615,0.3801],[0.6129,0.3833],[0.61,0.3883],[0.6077,0.3928],[0.6055,0.3978],[0.6026,0.4053],[0.6004,0.4115],[0.5982,0.4184],[0.5953,0.4283],[0.5931,0.4364],[0.5909,0.4451],[0.588,0.4575],[0.5857,0.4674]],
  [[0.5357,0.3693],[0.5333,0.3669],[0.5303,0.3643],[0.528,0.3627],[0.5257,0.3613],[0.5226,0.36],[0.5203,0.3594],[0.518,0.3591],[0.5149,0.3591],[0.5126,0.3595],[0.5103,0.3603],[0.5072,0.3617],[0.5049,0.3631]]
];
const cover = `attribute vec2 spot; varying vec2 at; uniform vec4 box; uniform vec2 size;
void main() { at = (vec2(spot.x * .5 + .5, .5 - spot.y * .5) * size - box.xy) / box.zw; gl_Position = vec4(spot, 0., 1.); }`;
const paint = `precision highp float; varying vec2 at; uniform sampler2D room, depth; uniform vec2 move; uniform float time, push;
float near(vec2 p) { return texture2D(depth, vec2(clamp(p.x, .002, .998) * .5, clamp(p.y, .002, .998))).r; }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  /* Near things move more than far things. A few steps find which part of the picture lands here. */
  vec2 p = at;
  for (int i = 0; i < 6; i++) { float n = near(p); p = at + move * (n - .16) - (at - vec2(.64, .42)) * push * (.03 + n * .22); }
  vec3 color = texture2D(room, p).rgb;
  /* The rack lights sit in the right part of the room */
  vec2 q = (p - vec2(.80, .20)) / vec2(.20, .60);
  if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) {
    float led = texture2D(depth, vec2(.5 + q.x * .5, q.y)).r;
    vec2 cell = floor(p * vec2(820., 430.));
    float r = hash(cell), beat = step(.62, fract(time * (.25 + r * .9) + r * 7.));
    color += led * vec3(.34, .60, .95) * mix(-.42, .30, beat) * step(.35, r);
  }
  color += (hash(gl_FragCoord.xy) - .5) / 255.;
  gl_FragColor = vec4(max(color, 0.), 1.);
}`;
const dotSpot = `attribute vec4 mark; uniform vec4 box; uniform vec2 size, move; uniform float push, sharp; varying float power;
void main() {
  vec2 p = mark.xy; float n = ${wall};
  p = (p - move * (n - .16) - vec2(.64, .42) * push * (.03 + n * .22)) / (1. - push * (.03 + n * .22));
  vec2 s = (box.xy + p * box.zw) / size;
  gl_Position = vec4(s.x * 2. - 1., 1. - s.y * 2., 0., 1.); power = mark.z;
  gl_PointSize = mark.w * box.z / 1000. * sharp;
}`;
const dotPaint = `precision mediump float; varying float power;
void main() { vec2 q = gl_PointCoord * 2. - 1.; float d = dot(q, q); if (d > 1.) discard;
  float core = exp(-d * 6.); gl_FragColor = vec4(mix(vec3(.49, .83, .99), vec3(.92, .97, 1.), core) * core * power, 0.); }`;

export function createRoom(canvas, box) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const info = gl.getExtension("WEBGL_debug_renderer_info"), card = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
  if (/swiftshader|llvmpipe|software|basic render/i.test(card)) { gl.getExtension("WEBGL_lose_context")?.loseContext(); return null; }
  const build = (v, f, names) => {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    return { program, at: Object.fromEntries(names.map(n => [n, gl.getUniformLocation(program, n)])) };
  };
  const back = build(cover, paint, ["box", "size", "room", "depth", "move", "time", "push"]), dots = build(dotSpot, dotPaint, ["box", "size", "move", "push", "sharp"]);
  if (!back || !dots) return null;
  const full = gl.createBuffer(), points = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, full); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  /* The picture that is already on the page is the first texture, so it is not loaded twice */
  const still = box.querySelector("img"), depth = new Image();
  let ready = 0, gone = false;
  const texture = (unit, image) => {
    if (gone) return;
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    ready++;
  };
  still.decode().then(() => texture(0, still), () => {});
  depth.src = "room-depth.webp"; depth.decode().then(() => texture(1, depth), () => {});
  canvas.addEventListener("webglcontextlost", () => gone = true);

  /* Every link carries one light at a time. Its tail fades out behind it. */
  const TAIL = 9, data = new Float32Array(links.length * TAIL * 4);
  const along = (path, t) => { const x = Math.max(0, Math.min(.9999, t)) * (path.length - 1), i = Math.floor(x), f = x - i; return path[i].map((v, k) => v + (path[i + 1][k] - v) * f); };
  function lights(time) {
    let n = 0;
    links.forEach((path, i) => {
      const t = (time * .11 + i * .381) % 1.7 - .1;
      for (let k = 0; k < TAIL; k++) {
        const q = t - k * .014;
        if (q < 0 || q > 1) continue;
        const [x, y] = along(path, q), end = Math.min(1, q * 9, (1 - q) * 9), fade = (1 - k / TAIL) ** 1.6 * end;
        data.set([x, y, fade * .95, k ? 4.6 - k * .22 : 6.4], n++ * 4);
      }
    });
    return n;
  }
  let w = 0, h = 0;
  return {
    draw({ time, sharp, lean, spin = 0, rise = 0 }) {
      if (gone || gl.isContextLost()) return null;
      if (ready < 2) return false;
      const area = canvas.getBoundingClientRect(), r = box.getBoundingClientRect();
      const W = Math.round(area.width * sharp), H = Math.round(area.height * sharp);
      if (!W || !H) return false;
      if (W !== w || H !== h) { canvas.width = w = W; canvas.height = h = H; gl.viewport(0, 0, w, h); }
      /* The camera drifts by itself, follows the pointer, and turns further when it is dragged */
      const move = [(Math.sin(time * .13) * .35 + lean[0] * .75) * .020 - spin * .16, (Math.sin(time * .17 + 1) * .25 + lean[1] * .6) * .012], push = rise * .9;
      const place = at => { gl.uniform4f(at.box, r.left - area.left, r.top - area.top, r.width, r.height); gl.uniform2f(at.size, area.width, area.height); gl.uniform2f(at.move, ...move); gl.uniform1f(at.push, push); };
      gl.disable(gl.BLEND);
      gl.useProgram(back.program); gl.bindBuffer(gl.ARRAY_BUFFER, full); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(back.program, "spot"), 2, gl.FLOAT, false, 0, 0);
      place(back.at); gl.uniform1i(back.at.room, 0); gl.uniform1i(back.at.depth, 1); gl.uniform1f(back.at.time, time); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const n = lights(time);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(dots.program); gl.bindBuffer(gl.ARRAY_BUFFER, points); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      const mark = gl.getAttribLocation(dots.program, "mark");
      gl.enableVertexAttribArray(mark); gl.vertexAttribPointer(mark, 4, gl.FLOAT, false, 0, 0);
      place(dots.at); gl.uniform1f(dots.at.sharp, sharp); gl.drawArrays(gl.POINTS, 0, n);
      return true;
    },
    dispose() { gone = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); }
  };
}
