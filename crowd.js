/* crowd.js: small 3D people drawn straight on the graphics card (WebGL 2, no library).

   The ground is the page itself: 1 unit is 1 CSS pixel, x runs right and z runs down the page.
   Seen from the street the people stand up. Seen from straight above each one becomes a dot,
   so the same crowd can fill a street or form a chart that lines up with the page.

   Each person takes 8 numbers in crowd.inst:  x, y, z, size,  turn, heat, seed, pin
   heat 0 to 1 is cold to hot. A negative heat is plain white, stronger towards -1.
   pin 0 to 1 raises a message above the head. */

function makeCrowd(canvas, N, look) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;

  /* ---------- the bodies: round limbs, 1 unit tall, feet on the ground ---------- */
  const P = [], I = [], kinds = [];
  const tube = (rings, seg) => {                       /* rings: [x, y, z, rx, rz, warmth] from one end to the other */
    const base = P.length / 7;
    rings.forEach((p, i) => {
      const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)];
      const rx = p[3], rz = p[4] ?? rx, slope = -(b[3] - a[3]) / ((b[1] - a[1]) || 1e-3);
      for (let s = 0; s <= seg; s++) {
        const c = Math.cos(s / seg * 6.28319), d = Math.sin(s / seg * 6.28319);
        const n = [c / rx, slope / ((rx + rz) / 2), d / rz], l = Math.hypot(...n) || 1;
        P.push(p[0] + c * rx, p[1], p[2] + d * rz, n[0] / l, n[1] / l, n[2] / l, p[5] ?? 0);
      }
    });
    for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < seg; s++) {
      const a = base + i * (seg + 1) + s, b = a + seg + 1;
      I.push(a, b, a + 1, a + 1, b, b + 1);
    }
  };
  const ball = (x, y, z, rx, ry, rz, warm, seg, m) => {
    const from = P.length / 7, rings = [];
    for (let i = 0; i <= m; i++) { const t = Math.PI * i / m, r = Math.max(Math.sin(t), .02); rings.push([x, y + Math.cos(t) * ry, z, r * rx, r * rz, warm]); }
    tube(rings, seg);
    for (let k = from; k < P.length / 7; k++) {
      const o = k * 7, n = [(P[o] - x) / rx ** 2, (P[o + 1] - y) / ry ** 2, (P[o + 2] - z) / rz ** 2], l = Math.hypot(...n) || 1;
      P[o + 3] = n[0] / l; P[o + 4] = n[1] / l; P[o + 5] = n[2] / l;
    }
  };
  const TORSO = [
    [[0, .835, 0, .045, .04], [0, .81, 0, .1, .058], [0, .77, 0, .124, .07], [0, .68, 0, .116, .074], [0, .6, 0, .1, .068], [0, .53, 0, .102, .07], [0, .475, 0, .092, .062], [0, .455, 0, .04, .03]],
    [[0, .835, 0, .04, .036], [0, .81, 0, .088, .054], [0, .77, 0, .108, .066], [0, .69, 0, .1, .07], [0, .62, 0, .082, .062], [0, .52, 0, .112, .084], [0, .4, 0, .142, .112], [0, .3, 0, .156, .128], [0, .29, 0, .06, .05]],
    [[0, .845, 0, .05, .045], [0, .815, 0, .108, .064], [0, .77, 0, .134, .08], [0, .66, 0, .126, .084], [0, .55, 0, .126, .086], [0, .42, 0, .136, .096], [0, .345, 0, .14, .1], [0, .335, 0, .05, .04]]];
  const person = (k, far) => {                         /* k: trousers, dress with long hair, or coat with a hat */
    const from = I.length, w = [0, -.012, .012][k], q = far ? 5 : 7;
    for (const s of [-1, 1]) {
      tube(far ? [[s * .05, .5, 0, .056], [s * .054, .02, 0, .032]] : [[s * .05, .5, 0, .056], [s * .052, .3, 0, .043], [s * .054, .12, 0, .033], [s * .054, .03, 0, .03]], q);
      tube(far ? [[s * (.118 + w), .79, 0, .034], [s * (.15 + w), .64, 0, .031], [s * (.167 + w), .46, .018, .024, .024, .04]]
        : [[s * (.118 + w), .79, 0, .034], [s * (.142 + w), .7, 0, .034], [s * (.158 + w), .6, .004, .028], [s * (.165 + w), .5, .016, .023]], q);
      if (!far) { ball(s * .056, .02, .022, .031, .022, .055, -.05, 7, 4); ball(s * (.167 + w), .474, .02, .024, .032, .024, .1, 7, 4); }
    }
    if (!far) tube([[0, .86, 0, .03], [0, .81, 0, .034]], 8);
    ball(0, .925, .004, .056, .072, .064, .12, far ? 6 : 10, far ? 4 : 6);
    if (k === 1) tube([[0, .99, -.012, .03, .03, .02], [0, .965, -.016, .064, .062, .02], [0, .9, -.02, .072, .062], [0, .82, -.026, .07, .05, -.02], [0, .76, -.034, .05, .03, -.03]], far ? 6 : 10);
    if (k === 2) ball(0, .958, 0, .066, .05, .07, -.06, far ? 6 : 10, far ? 3 : 5);
    tube(far ? TORSO[k].filter((r, i) => i !== 1 && i !== 4) : TORSO[k], far ? 7 : 12);
    kinds.push({ from, n: I.length - from });
  };
  for (const far of [false, true]) for (const k of [0, 1, 2]) person(k, far);
  /* the first 252 people get the detailed bodies, so give them to whoever stands nearest */
  const near = Math.round(N * .21 / 3) * 3, count = i => (i < 3 ? near : N - near) / 3;

  /* ---------- shaders ---------- */
  const program = (v, f) => {
    const p = gl.createProgram(), u = {};
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
    return { p, u };
  };
  const HEAT = `uniform vec3 ramp[7];
    vec3 heat(float t){ t = clamp(t, 0., 1.) * 6.; float i = min(floor(t), 5.); return mix(ramp[int(i)], ramp[int(i) + 1], t - i); }`;
  const EACH = `layout(location=3) in vec4 a; layout(location=4) in vec4 c;
    uniform mat4 M; uniform vec2 shift, fog; uniform float haze;
    vec4 see(vec3 w){ return M * vec4(w, 1.); }
    float far(float w){ return smoothstep(fog.x, fog.y, w) * haze; }`;

  /* people glow like a thermal picture: hot in the middle of the body, cooler at its edge */
  const body = program(EACH + `layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float warm;
    uniform vec3 eye; uniform float bead, time; out vec3 N, V; out float h, f;
    void main(){
      vec3 q = p, m = n; q.x += sin(time * 1.1 + c.z * 47.) * p.y * p.y * .022;
      float s = sin(c.x), k = cos(c.x);
      q = vec3(k*q.x + s*q.z, q.y, k*q.z - s*q.x); m = vec3(k*m.x + s*m.z, m.y, k*m.z - s*m.x);
      vec3 w = a.xyz + q * a.w * (1. - bead);
      vec4 t = see(w); f = far(t.w); t.xy += shift * t.w; gl_Position = t;
      N = m; V = eye - w; h = max(c.y, 0.) + warm;
    }`, HEAT + `in vec3 N, V; in float h, f; uniform vec3 field; out vec4 o;
    void main(){ float d = max(dot(normalize(N), normalize(V)), 0.); o = vec4(mix(heat(h * (.62 + .5 * d) + .06 * d), field, f), 1.); }`);

  /* a soft shadow under everyone, and warm light on the ground under the hot ones */
  const floor = program(EACH + `layout(location=0) in vec2 p; uniform float bead; out vec2 q; out float h, f;
    void main(){ q = p; vec4 t = see(vec3(a.x + p.x * a.w * .62, .5, a.z + p.y * a.w * .62)); f = far(t.w); t.xy += shift * t.w; gl_Position = t; h = max(c.y, 0.) ; f = 1. - (1. - f) * (1. - bead); }`,
    HEAT + `in vec2 q; in float h, f; out vec4 o;
    void main(){ float r = max(1. - length(q), 0.); r *= r * (1. - f); o = vec4(heat(min(h, .8)) * r * .5 * h * h, r * .45); }`);

  /* seen from above: one round bead per person */
  const dots = program(EACH + `layout(location=0) in vec2 p; uniform vec2 px; uniform float bead, D; out vec2 q; out float h;
    void main(){ vec4 t = see(a.xyz); float r = a.w * .42 * bead * D / t.w; t.xy += shift * t.w + p * (r + 1.) * px * t.w; q = p * (r + 1.) / max(r, .01); h = c.y; gl_Position = r < .15 ? vec4(2., 2., 2., 1.) : t; }`,
    HEAT + `in vec2 q; in float h; uniform vec3 field, white; out vec4 o;
    void main(){ float r = length(q), e = fwidth(r), d = sqrt(max(1. - r * r, 0.));
      vec3 col = h < 0. ? mix(field, white, -h * (.74 + .26 * d)) : heat(h * (.74 + .34 * d));
      o = vec4(col, 1.) * smoothstep(1. + e * .5, 1. - e, r); }`);

  /* a line and a small message above the people who get a reminder */
  const pins = program(EACH + `layout(location=0) in vec2 p; uniform vec2 px; uniform float part, D; out vec2 q; out float s;
    void main(){
      s = c.w; q = p; vec4 t = see(a.xyz + vec3(0., a.w * 1.06, 0.));
      float k = clamp(a.w * D / t.w / 120., .12, 1.), H = mix(16., 44., k) * s, Z = mix(10., 25., k);
      vec2 off = part < .5 ? vec2(p.x * .8, (p.y * .5 + .5) * H) : vec2(p.x * Z * .5 + Z * .22, p.y * Z * .5 + H + Z * .36);
      t.xy += shift * t.w + off * px * t.w; t.z -= .002 * t.w; gl_Position = s < .02 ? vec4(2., 2., 2., 1.) : t;
    }`, `in vec2 q; in float s; uniform float part; uniform vec3 ink, white; out vec4 o;
    float box(vec2 p, vec2 b, float r){ vec2 d = abs(p) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
    void main(){
      if (part < .5) { o = vec4(white, 1.) * .9 * s; return; }
      float e = fwidth(q.x) * 1.2, d = box(q - vec2(0., .18), vec2(.92, .68), .34); vec2 t = q - vec2(-.5, -.62);
      d = min(d, max(max(-t.x - .18, t.x + t.y - .2), -t.y - .32));
      float l = min(box(q - vec2(0., .38), vec2(.52, .07), .07), box(q - vec2(-.14, .02), vec2(.38, .07), .07));
      o = vec4(mix(white, ink, smoothstep(e, -e, l) * .85), 1.) * smoothstep(e, -e, d) * s;
    }`);

  /* ---------- buffers ---------- */
  const inst = new Float32Array(N * 8), make = (t, d, m) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, m); return b; };
  const live = make(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW), mesh = make(gl.ARRAY_BUFFER, new Float32Array(P), gl.STATIC_DRAW);
  const quad = make(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW), index = gl.createBuffer();
  const each = from => { gl.bindBuffer(gl.ARRAY_BUFFER, live); for (const [l, o] of [[3, 0], [4, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, from * 32 + o); gl.vertexAttribDivisor(l, 1); } };
  let start = 0;
  kinds.forEach((k, i) => {
    k.vao = gl.createVertexArray(); gl.bindVertexArray(k.vao); gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
    for (const [l, n, o] of [[0, 3, 0], [1, 3, 12], [2, 1, 24]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 28, o); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); if (!i) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
    k.count = count(i); each(start); start += k.count;
  });
  const flat = gl.createVertexArray(); gl.bindVertexArray(flat); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0); each(0); gl.bindVertexArray(null);

  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255), ramp = new Float32Array(look.ramp.flatMap(rgb));
  const haze = rgb(look.haze), field = rgb(look.field), white = rgb(look.white), ink = rgb(look.ink);
  let W = 1, H = 1;

  /* camera: {x, z: the point on the page it looks at, cx, cy: where that point sits on screen, pitch, fov, bead, haze} */
  const matrix = c => {
    const f = 1 / Math.tan(c.fov / 2), D = H * f / 2, cs = Math.cos(c.pitch), sn = Math.sin(c.pitch), a = f / (W / H);
    const n = D * .05, F = D * 4 + 4000, A = (F + n) / (n - F), B = 2 * F * n / (n - F);
    const m = new Float32Array([a, 0, 0, 0, 0, f * cs, A * sn, -sn, 0, -f * sn, A * cs, -cs, -a * c.x, f * sn * c.z, A * (-cs * c.z - D) + B, cs * c.z + D]);
    return { m, D, eye: [c.x, D * sn, c.z + D * cs], shift: [c.cx / W * 2 - 1, 1 - c.cy / H * 2] };
  };
  const api = {
    inst, near,
    size(w, h, dpr) { W = w; H = h; const x = Math.round(w * dpr), y = Math.round(h * dpr); if (canvas.width !== x || canvas.height !== y) { canvas.width = x; canvas.height = y; } },
    /* where a point of the scene shows on screen: [x, y, how many times larger than at the target] */
    project(c, x, y, z) {
      const { m, D, shift } = matrix(c), w = m[3] * x + m[7] * y + m[11] * z + m[15];
      return [((m[0] * x + m[12]) / w + shift[0] + 1) * W / 2, (1 - ((m[5] * y + m[9] * z + m[13]) / w + shift[1])) * H / 2, D / w];
    },
    draw(c, time) {
      const { m, D, eye, shift } = matrix(c);
      gl.bindBuffer(gl.ARRAY_BUFFER, live); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst);
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const use = g => {
        const u = g.u; gl.useProgram(g.p); gl.uniformMatrix4fv(u.M, false, m); gl.uniform2f(u.shift, ...shift);
        if (u.fog) gl.uniform2f(u.fog, D * 1.15, D * 3.1); if (u.haze) gl.uniform1f(u.haze, c.haze); if (u.ramp) gl.uniform3fv(u.ramp, ramp);
        if (u.bead) gl.uniform1f(u.bead, c.bead); if (u.D) gl.uniform1f(u.D, D); if (u.px) gl.uniform2f(u.px, 2 / W, 2 / H);
        if (u.white) gl.uniform3f(u.white, ...white); if (u.ink) gl.uniform3f(u.ink, ...ink);
        return u;
      };
      gl.disable(gl.DEPTH_TEST);
      if (c.bead < .98) {
        use(floor); gl.bindVertexArray(flat); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
        gl.enable(gl.DEPTH_TEST);
        const u = use(body); gl.uniform3f(u.eye, ...eye); gl.uniform1f(u.time, time); gl.uniform3f(u.field, ...haze);
        for (const k of kinds) { gl.bindVertexArray(k.vao); gl.drawElementsInstanced(gl.TRIANGLES, k.n, gl.UNSIGNED_SHORT, k.from * 2, k.count); }
      }
      if (c.bead > .02) { gl.disable(gl.DEPTH_TEST); const u = use(dots); gl.uniform3f(u.field, ...field); gl.bindVertexArray(flat); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); }
      if (c.bead < .98) { gl.enable(gl.DEPTH_TEST); const u = use(pins); gl.bindVertexArray(flat); for (const p of [0, 1]) { gl.uniform1f(u.part, p); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); } }
      gl.bindVertexArray(null);
    }
  };
  return api;
}

/* Places people in a wide view of a street. Rows are arcs around the viewer and get wider with distance,
   so each group (sizes in groups) keeps the same width on screen from the front row to the back row.
   top and bottom are the screen heights of the back row's and front row's feet. far is how steeply the viewer
   looks down at the back row. The result also says which screen height the camera aims at (target)
   and how small the back row looks (shrink). */
function panorama(N, groups, { W, H, fov, pitch, far, top, bottom, aisle }, rnd) {
  const D = H / 2 / Math.tan(fov / 2), eye = D * Math.sin(pitch), back = D * Math.cos(pitch), cs = Math.cos(pitch), sn = Math.sin(pitch), half = W / 2 * .99, target = top + D * Math.tan(pitch - far);
  const reach = y => eye / Math.tan(Math.max(pitch + Math.atan((y - target) / D), .02)), r0 = reach(bottom), r1 = reach(top), wide = 2 * Math.atan(half / D);
  const gap = Math.sqrt(wide / 2 * (r1 * r1 - r0 * r0) / N), size = gap / .64, rows = Math.round((r1 - r0) / gap), at = [];
  let weight = 0; for (let r = 0; r < rows; r++) weight += r0 + (r + .5) * (r1 - r0) / rows;
  let left = N, w = weight;
  for (let r = 0; r < rows; r++) {
    const R = r0 + (r + .5) * (r1 - r0) / rows, n = r === rows - 1 ? left : Math.round(left * R / w); left -= n; w -= R;
    for (let i = 0; i < n; i++) at.push({ u: ((i + .5 + (r % 2 ? .25 : -.25) + (rnd() - .5) * .55) / n * 2 - 1) * half, R: R + (rnd() - .5) * gap * .55 });
  }
  at.sort((a, b) => a.u - b.u);
  const cuts = []; let i = 0, mid = (groups.length - 1) / 2;
  groups.forEach((n, g) => { for (let j = 0; j < n; j++, i++) at[i].g = g; if (g < groups.length - 1) cuts.push((at[i - 1].u + at[i].u) / 2 + (g + .5 - mid) * aisle + W / 2); });
  for (const p of at) {
    /* the angle at which someone in this row lands exactly u pixels from the middle of the screen: sin t - a cos t = b */
    const u = p.u + (p.g - mid) * aisle, a = u / D * cs, b = u / D * eye * sn / p.R, t = Math.atan(a) + Math.asin(Math.max(-1, Math.min(1, b / Math.hypot(1, a))));
    p.x = p.R * Math.sin(t); p.z = back - p.R * Math.cos(t);
  }
  return { at, cuts, size, target, shrink: D / (r1 * cs + eye * sn) };
}
