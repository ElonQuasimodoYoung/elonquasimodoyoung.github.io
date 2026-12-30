/* A through-arch bridge generated from code and drawn as a point cloud in raw WebGL.
   Usage: const b = Bridge.create(canvas); b.draw(state); b.project([x,y,z]) -> [px, py, depth] */
window.Bridge = (() => {
  const PART = { water: 0, pylon: 1, pier: 2, arch: 3, hanger: 4, deck: 5, shore: 6, traffic: 7 };
  const DECK = 9;
  const low = x => 2 + 30 * (1 - (x / 50) ** 2);
  const high = x => low(x) + 4.6 + 8 * (Math.abs(x) / 50) ** 1.6;

  /* deterministic random so every visit gets the same bridge */
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  function build(density) {
    seed = 7;
    const pts = [], lines = [];
    const put = (out, x, y, z, part, order) => out.push(x, y, z, part, order, rnd());
    /* a structural member: one line plus scanned points along it */
    const bar = (a, b, part, order, w = .14, d = 1) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const o = t => typeof order === 'function' ? order(a[0] + (b[0] - a[0]) * t) : order;
      put(lines, ...a, part, o(0)); put(lines, ...b, part, o(1));
      const n = Math.max(2, Math.round(L * density * d));
      for (let i = 0; i < n; i++) {
        const t = (i + rnd()) / n, j = () => (rnd() - .5) * 2 * w;
        put(pts, a[0] + (b[0] - a[0]) * t + j(), a[1] + (b[1] - a[1]) * t + j(), a[2] + (b[2] - a[2]) * t + j(), part, o(t));
      }
    };

    /* arch: built from both banks towards the crown */
    const N = 28, X = i => -50 + 100 * i / N;
    const archT = x => .22 + .46 * (1 - Math.abs(x) / 50);
    for (const z of [-6, 6]) for (let i = 0; i <= N; i++) {
      const x = X(i);
      bar([x, low(x), z], [x, high(x), z], PART.arch, archT, .16);
      if (i === N) continue;
      const u = X(i + 1), left = x < 0;
      bar([x, low(x), z], [u, low(u), z], PART.arch, archT, .3, 2.2);
      bar([x, high(x), z], [u, high(u), z], PART.arch, archT, .3, 2.2);
      bar([x, left ? high(x) : low(x), z], [u, left ? low(u) : high(u), z], PART.arch, archT, .14);
    }
    for (let i = 0; i <= N; i++) {
      const x = X(i);
      bar([x, high(x), -6], [x, high(x), 6], PART.arch, archT, .14);
      if (low(x) > DECK + 6 || low(x) < DECK - 1) bar([x, low(x), -6], [x, low(x), 6], PART.arch, archT, .12);
      if (i < N) bar([x, high(x), i % 2 ? -6 : 6], [X(i + 1), high(X(i + 1)), i % 2 ? 6 : -6], PART.arch, archT, .1);
      for (const z of [-6, 6]) if (Math.abs(low(x) - DECK) > .6) bar([x, low(x), z], [x, DECK, z], PART.hanger, .7 + .1 * Math.abs(x) / 50, .07);
    }

    /* deck: laid from the middle outwards */
    const deckT = x => .8 + .19 * Math.abs(x) / 96;
    for (const z of [-7.4, -3.6, 0, 3.6, 7.4]) for (let x = -96; x < 96; x += 6) bar([x, DECK, z], [x + 6, DECK, z], PART.deck, deckT, .16, z % 7.4 ? .9 : 1.7);
    for (let x = -96; x <= 96; x += 3) bar([x, DECK, -7.4], [x, DECK, 7.4], PART.deck, deckT, .1, .7);
    for (const z of [-7.4, 7.4]) for (let x = -96; x < 96; x += 6) { bar([x, DECK + 1.4, z], [x + 6, DECK + 1.4, z], PART.deck, deckT, .06); bar([x, DECK - 1.6, z], [x + 6, DECK - 1.6, z], PART.deck, deckT, .1); }

    /* four stone pylons */
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const cx = 54.5 * sx, cz = 10.4 * sz, y0 = -3, y1 = 27;
      const ring = y => { const k = 1 - .26 * (y - y0) / (y1 - y0), a = 3.4 * k, b = 2.7 * k; return [[cx - a, y, cz - b], [cx + a, y, cz - b], [cx + a, y, cz + b], [cx - a, y, cz + b]]; };
      for (let y = y0; y <= y1; y += 2) { const r = ring(y); for (let k = 0; k < 4; k++) bar(r[k], r[(k + 1) % 4], PART.pylon, .22 * (y - y0) / (y1 - y0), .1, 1.3); }
      const a = ring(y0), b = ring(y1);
      for (let k = 0; k < 4; k++) for (let y = 0; y < 10; y++) { const m = (p, t) => p + 0 * t; const l = (t, i) => a[k][i] + (b[k][i] - a[k][i]) * t; bar([l(y / 10, 0), l(y / 10, 1), l(y / 10, 2)], [l((y + 1) / 10, 0), l((y + 1) / 10, 1), l((y + 1) / 10, 2)], PART.pylon, .022 * m(y, 0), .14, 2); }
    }
    /* approach piers */
    for (const x of [-90, -80, -70, 70, 80, 90]) {
      for (const z of [-5, 5]) for (const s of [-.8, .8]) bar([x + s, -3, z], [x + s, DECK - 1.6, z], PART.pier, .12, .12, 1.4);
      bar([x, DECK - 1.8, -6], [x, DECK - 1.8, 6], PART.pier, .16, .2, 2);
    }

    const structure = pts.length / 6;
    /* harbour, headlands, traffic */
    const area = density / 3;
    for (let i = 0; i < 15000 * area; i++) { const x = (rnd() - .5) * 420, z = (rnd() - .5) * 300; put(pts, x, -3, z, PART.water, 0); }
    const hill = (x, z) => { const d = Math.max(0, Math.abs(x) - 66 - 14 * Math.sin(z * .045 + Math.sign(x)) - 5 * Math.sin(z * .13)); return Math.min(1, d / 40) * (9 + 5 * Math.sin(x * .07 + z * .05) + 3 * Math.sin(z * .16 - x * .11)); };
    for (let i = 0; i < 16000 * area; i++) {
      const x = (rnd() < .5 ? -1 : 1) * (52 + rnd() * 150), z = (rnd() - .5) * 280, h = hill(x, z);
      if (h < .15 || (Math.abs(z) < 9 && Math.abs(x) < 97)) continue;
      put(pts, x, -3 + h, z, PART.shore, 0);
    }
    for (let i = 0; i < 90; i++) put(pts, (rnd() - .5) * 192, DECK + .7, [-5.4, -2, 2, 5.4][i % 4], PART.traffic, 0);

    return { pts: new Float32Array(pts), lines: new Float32Array(lines), structure };
  }

  const VS = `
  precision highp float;
  attribute vec3 aPos; attribute vec3 aMeta;
  uniform mat4 uVP; uniform vec3 uOff[8]; uniform vec3 uEye;
  uniform float uFar,uTime,uForm,uBuild,uScan,uPx,uHot,uHotAmt,uMirror,uAlpha,uOnly,uSweep,uNight,uDetail; uniform mediump float uLine;
  uniform vec2 uPtr; uniform float uAspect;
  varying vec4 vCol;
  float h(float n){return fract(sin(n)*43758.5453);}
  void main(){
    int part=int(aMeta.x+.5); float order=aMeta.y, r=aMeta.z;
    vec3 p=aPos;
    if(part==7){float dir=p.z>0.?1.:-1.; p.x=mod(p.x+96.+dir*uTime*(7.+r*4.),192.)-96.;}
    if(part==0) p.y+=sin(p.x*.16+uTime*.7)*.35+sin(p.z*.21-uTime*.9+p.x*.05)*.35;
    vec3 off=uOff[0];
    if(part==1)off=uOff[1]; else if(part==2)off=uOff[2]; else if(part==3)off=uOff[3];
    else if(part==4)off=uOff[4]; else if(part==5||part==7)off=uOff[5]; else if(part==6)off=uOff[6];
    p+=vec3(off.x*sign(p.x),off.y,off.z);
    /* scattered cloud settles into place, sweeping along the span */
    float d=clamp(uForm*1.9-(aPos.x+100.)/200.*.6-r*.3,0.,1.); d=1.-pow(1.-d,3.);
    if(uLine<.5 && part!=0){
      vec3 s=vec3(h(r*91.7)-.5,h(r*37.3)-.3,h(r*71.1)-.5)*vec3(150.,80.,130.);
      p+=s*(1.-d);
    }
    if(uMirror>.5) p.y=-6.-p.y;
    vec4 c=uVP*vec4(p,1.);
    float dist=distance(uEye,p), near=dist/uFar;
    /* points step aside for the pointer */
    vec2 q=(c.xy/c.w-uPtr)*vec2(uAspect,1.); float m=length(q);
    if(part!=0&&uLine<.5&&uMirror<.5) c.xy+=q/(m+.001)*smoothstep(.16,0.,m)*.045*c.w*(.4+r);
    gl_Position=c;
    gl_PointSize=clamp(uPx*(part==0?90.:part==7?230.:part==6?105.:120.)*(.55+r*.8)/dist*max(1.,uFar/125.),1.25,uPx*(part==7?7.:5.));

    float t=clamp((aPos.y+3.)/42.,0.,1.);
    vec3 col=mix(vec3(.80,.66,.38),vec3(1.,.96,.86),smoothstep(.1,.7,t));
    float a=1.;
    if(part==0){col=vec3(.62,.54,.36); a=.4;}
    if(part==6){col=vec3(.56,.48,.30); a=.5;}
    if(part==7){col=aPos.z>0.?vec3(.49,.67,1.):vec3(1.,.95,.85); a=smoothstep(.75,1.,uForm)*step(.98,uBuild);}
    bool st=part>=1&&part<=5;
    if(st){
      float on=step(order,uBuild); a*=on;
      float fresh=on*smoothstep(.09,0.,uBuild-order)*step(uBuild,.995);
      col=mix(col,vec3(.49,.67,1.),fresh); a+=fresh*.3;
      if(abs(float(part)-uHot)<.5){col=mix(col,vec3(.42,.63,1.),uHotAmt); a+=uHotAmt*1.3;}
      else a*=1.-uHotAmt*.45;
      float w=smoothstep(7.,0.,abs(aPos.x-uScan)); col+=w*vec3(.2,.35,.6); a+=w*.4;
    }
    if(st&&uLine<.5) a*=step(r,uDetail);
    if(uOnly>-.5) a*=step(abs(float(part)-uOnly),.5);
    /* night light: cool points instead of evening bronze */
    col=mix(col,vec3(.62,.74,1.)*(.45+.6*dot(col,vec3(.3,.6,.1))),uNight*(st&&abs(float(part)-uHot)<.5?1.-uHotAmt:1.));
    if(uLine>.5) a*=step(aPos.x,uSweep);
    a*=mix(1.,.14,smoothstep(.75,2.3,near))*smoothstep(1.5,9.,dist);
    if(uLine>.5) a*=.62*d; else a*=.25+.75*d;
    if(uMirror>.5) a*=.3*smoothstep(-55.,-3.,p.y);
    vCol=vec4(col,a*uAlpha);
  }`;
  const FS = `
  precision mediump float; varying vec4 vCol; uniform float uLine;
  void main(){
    float a=vCol.a;
    if(uLine<.5){float d=length(gl_PointCoord-.5); a*=smoothstep(.5,.18,d);}
    gl_FragColor=vec4(vCol.rgb*a,a*.35);
  }`;

  /* evening sky and water, with the horizon where the camera puts it */
  const SKY_VS = `attribute vec2 aQ; varying vec2 vQ; void main(){vQ=aQ; gl_Position=vec4(aQ,0.,1.);}`;
  const SKY_FS = `
  precision mediump float; varying vec2 vQ; uniform float uHz; uniform float uGlow; uniform float uNight;
  float n(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){
    float y=vQ.y-uHz, g=exp(-pow((vQ.x-uGlow)*.75,2.));
    vec3 sky=mix(vec3(.36,.30,.165),vec3(.135,.112,.062),1.-exp(-max(y,0.)*(2.6-g*1.1)));
    vec3 sea=mix(vec3(.175,.148,.085),vec3(.082,.07,.04),1.-exp(min(y,0.)*(3.4-g*1.2)));
    vec3 c=mix(sea,sky,smoothstep(-.006,.006,y))+vec3(.10,.08,.04)*g*exp(-abs(y)*7.);
    c=mix(c,vec3(.34,.46,.86)*dot(c,vec3(.45,.45,.1))*1.15,uNight);
    gl_FragColor=vec4(c+(n(gl_FragCoord.xy*.01)-.5)*.012,1.);
  }`;

  /* column-major matrix helpers */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const norm = v => { const l = Math.hypot(...v) || 1; return v.map(n => n / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function view(eye, at) {
    const z = norm([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
  }
  function persp(fov, asp, sx, sy) {
    const f = 1 / Math.tan(fov / 2), n = .5, r = 900;
    return new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -sx, -sy, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]);
  }

  function create(canvas, opt = {}) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    const small = Math.min(innerWidth, innerHeight) < 600;
    const geo = build(opt.density || (small ? 1.7 : 2.6));
    let pr, sky, SU, bufQ, U, bufP, bufL, vp = new Float32Array(16), W = 1, H = 1, dpr = 1, off = [];

    function init() {
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
      const program = (vs, fs, ...names) => {
        const p = gl.createProgram();
        gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
        names.forEach((n, i) => gl.bindAttribLocation(p, i, n));
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
        return p;
      };
      sky = program(SKY_VS, SKY_FS, 'aQ'); SU = { hz: gl.getUniformLocation(sky, 'uHz'), glow: gl.getUniformLocation(sky, 'uGlow'), night: gl.getUniformLocation(sky, 'uNight') };
      pr = program(VS, FS, 'aPos', 'aMeta');
      U = {}; for (const n of ['uVP', 'uOff', 'uEye', 'uFar', 'uTime', 'uForm', 'uBuild', 'uScan', 'uPx', 'uHot', 'uHotAmt', 'uMirror', 'uLine', 'uAlpha', 'uPtr', 'uAspect', 'uOnly', 'uSweep', 'uNight', 'uDetail']) U[n] = gl.getUniformLocation(pr, n);
      const buf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
      bufQ = buf(new Float32Array([-1, -1, 3, -1, -1, 3])); bufP = buf(geo.pts); bufL = buf(geo.lines);
      gl.enableVertexAttribArray(0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    }
    init();
    let lost = false;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { init(); lost = false; });

    function resize() {
      W = canvas.clientWidth; H = canvas.clientHeight; dpr = Math.min(devicePixelRatio || 1, small ? 1.75 : 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    resize();

    const use = b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); };

    function draw(s) {
      if (lost) return;
      vp = mul(persp(s.fov, W / H, s.shift[0], s.shift[1]), view(s.eye, s.at));
      const e = s.explode;
      off = [[0, 0, 0], [20 * e, 0, 0], [6 * e, -5 * e, 0], [0, 15 * e, 0], [0, 6 * e, 0], [0, -1 * e, 0], [26 * e, 0, 0], [0, 0, 0]];
      gl.viewport(0, 0, canvas.width, canvas.height); const only = s.only ?? -1, night = s.night || 0;
      gl.clearColor(.075, .094, .161, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      const fx = s.at[0] - s.eye[0], fz = s.at[2] - s.eye[2], fl = Math.hypot(fx, fz) || 1;
      const hz = 1 - project([s.eye[0] + fx / fl * 800, s.eye[1] - 8, s.eye[2] + fz / fl * 800])[1] / H * 2;
      gl.useProgram(sky); gl.disableVertexAttribArray(1); gl.bindBuffer(gl.ARRAY_BUFFER, bufQ); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(SU.hz, hz); gl.uniform1f(SU.glow, s.shift[0] * 1.6); gl.uniform1f(SU.night, night); if (only < 0) gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(pr); gl.enableVertexAttribArray(1);
      gl.uniformMatrix4fv(U.uVP, false, vp); gl.uniform3fv(U.uOff, off.flat()); gl.uniform3fv(U.uEye, s.eye); gl.uniform1f(U.uFar, Math.max(90, Math.hypot(s.eye[0] - s.at[0], s.eye[1] - s.at[1], s.eye[2] - s.at[2])));
      gl.uniform1f(U.uTime, s.time); gl.uniform1f(U.uForm, s.form); gl.uniform1f(U.uBuild, s.build); gl.uniform1f(U.uScan, s.scan);
      gl.uniform1f(U.uPx, dpr * (opt.px || 1) * Math.max(.75, Math.min(1.15, H / 700)));
      gl.uniform1f(U.uOnly, only); gl.uniform1f(U.uSweep, s.sweep ?? 999); gl.uniform1f(U.uNight, night); gl.uniform1f(U.uDetail, s.detail ?? 1); gl.uniform1f(U.uHot, s.hotPart); gl.uniform1f(U.uHotAmt, s.hot);
      gl.uniform2fv(U.uPtr, s.ptr); gl.uniform1f(U.uAspect, W / H);
      use(bufP); gl.uniform1f(U.uLine, 0); gl.uniform1f(U.uAlpha, 1);
      gl.uniform1f(U.uMirror, 1); if (only < 0) gl.drawArrays(gl.POINTS, 0, geo.structure);
      gl.uniform1f(U.uMirror, 0); gl.drawArrays(gl.POINTS, 0, geo.pts.length / 6);
      if (s.wire > .01) { use(bufL); gl.uniform1f(U.uLine, 1); gl.uniform1f(U.uAlpha, s.wire); gl.drawArrays(gl.LINES, 0, geo.lines.length / 6); }
    }

    /* world position (after the exploded offset of its part) to CSS pixels */
    function project(p, part = 0) {
      const o = off[part] || [0, 0, 0], x = p[0] + o[0] * Math.sign(p[0]), y = p[1] + o[1], z = p[2] + o[2];
      const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
      return [((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w * .5 + .5) * W, (.5 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w * .5) * H, w];
    }

    /* a light sample of the structure, for measuring detection boxes */
    const sample = [];
    for (let i = 0; i < geo.structure; i += 9) { const k = i * 6, g = geo.pts; sample.push([g[k], g[k + 1], g[k + 2], g[k + 3], g[k + 4]]); }
    function bounds(part, built, test) {
      let a = 1e9, b = 1e9, c = -1e9, d = -1e9, n = 0;
      for (const q of sample) if (q[3] === part && q[4] <= built && (!test || test(q))) { const [x, y, w] = project(q, part); if (w < 1) continue; n++; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; }
      return n > 6 ? [a, b, c, d] : null;
    }
    /* nearest point of the structure to a screen position, for measuring */
    function pick(px, py, reach = 40) {
      let best = null, bd = reach;
      for (const q of sample) { const [x, y, w] = project(q, q[3]); if (w < 1) continue; const d = Math.hypot(x - px, y - py) + w * .03; if (d < bd) { bd = d; best = q; } }
      return best && { at: best.slice(0, 3), part: best[3] };
    }
    return { draw, resize, project, bounds, pick, get size() { return [W, H]; } };
  }
  return { create, PART };
})();
