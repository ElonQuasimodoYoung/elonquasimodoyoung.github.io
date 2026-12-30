/* A small WebGL viewer for solid BIM objects. All geometry is generated here, in metres. */
window.Viewer = (() => {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
  const hex = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

  /* ---------- geometry ---------- */
  const STEEL = '#b9bcbd', DARK = '#2b2d2f', CONC = '#c4c2ba';
  const build = draw => {
    const v = []; let part = 0, lock = null, skip = null, put = null;
    const tri = (a, b, c, col, glow = 0, n) => {
      const f = unit(cross(sub(b, a), sub(c, a))); n = n || [f, f, f]; if (skip) return;
      const m = p => put ? [p[0] * put.c + p[2] * put.s, p[1], p[2] * put.c - p[0] * put.s] : p, o = put ? put.at : [0, 0, 0];
      [a, b, c].forEach((p, i) => v.push(...add(m(p), o), ...m(n[i]), ...col, part, glow));
    };
    const quad = (a, b, c, d, col, glow, n) => { tri(a, b, c, col, glow, n && [n[0], n[1], n[2]]); tri(a, c, d, col, glow, n && [n[0], n[2], n[3]]); };
    const frame = d => { const w = unit(d), u = unit(cross(Math.abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0], w)); return [u, cross(w, u), w]; };
    const g = {
      part: i => { skip = lock !== null && i === 0; part = lock === null ? i : lock; },
      /* add another object, turned and moved, as one part (without its own footing) */
      place: (name, as, at, turn) => { lock = as; put = { at, c: Math.cos(turn), s: Math.sin(turn) }; skip = false; make[name](g); lock = put = skip = null; },
      box: (x, y, z, w, h, d, c = CONC, turn = 0) => {
        c = hex(c); const C = Math.cos(turn), S = Math.sin(turn);
        const p = (i, j, k) => { const X = i * w / 2, Z = k * d / 2; return [x + X * C + Z * S, y + j * h / 2, z - X * S + Z * C]; };
        quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), c); quad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), c);
        quad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), c); quad(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), c);
        quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), c); quad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), c);
      },
      /* a round bar through a list of points */
      tube: (pts, r0, c = STEEL, r1 = r0, seg = 20) => {
        c = hex(c); const rings = pts.map((p, i) => {
          const d = unit(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])), w = d, ref = Math.abs(d[2]) > .9 ? [1, 0, 0] : [0, 0, 1], u = unit(cross(ref, w)), q = cross(w, u), r = r0 + (r1 - r0) * i / (pts.length - 1);
          return Array.from({ length: seg + 1 }, (_, k) => { const a = k / seg * 6.28318, n = add(u.map(x => x * Math.cos(a)), q, Math.sin(a)); return { p: add(p, n, r), n }; });
        });
        for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) { const a = rings[i][k], b = rings[i][k + 1], e = rings[i + 1][k + 1], f = rings[i + 1][k]; quad(a.p, b.p, e.p, f.p, c, 0, [a.n, b.n, e.n, f.n]); }
        [[0, 1], [rings.length - 1, 0]].forEach(([i, rev]) => { for (let k = 0; k < seg; k++) { const a = rings[i][k].p, b = rings[i][k + 1].p; rev ? tri(pts[i], b, a, c) : tri(pts[i], a, b, c); } });
      },
      /* a flat ring segment on the ground */
      band: (r0, r1, a0, a1, c, glow, n = 2) => { c = hex(c); const q = (r, i) => { const a = a0 + (a1 - a0) * i / n; return [r * Math.cos(a), 0, r * Math.sin(a)]; }; for (let i = 0; i < n; i++) quad(q(r0, i), q(r0, i + 1), q(r1, i + 1), q(r1, i), c, glow); },
      disc: (p, dir, r, c, glow = 0) => { c = hex(c); const [u, w] = frame(dir); for (let k = 0; k < 24; k++) { const q = a => add(add(p, u, r * Math.cos(a)), w, r * Math.sin(a)); tri(p, q(k / 24 * 6.28318), q((k + 1) / 24 * 6.28318), c, glow); } },
      /* a flat outline (convex pieces) pushed along z */
      prism: (polys, z0, z1, c = CONC, map = p => p) => {
        c = hex(c); for (const q of polys) {
          const A = q.map(([x, y]) => map([x, y, z1])), B = q.map(([x, y]) => map([x, y, z0]));
          for (let i = 1; i < q.length - 1; i++) { tri(A[0], A[i], A[i + 1], c); tri(B[0], B[i + 1], B[i], c); }
          for (let i = 0; i < q.length; i++) { const j = (i + 1) % q.length; quad(B[i], B[j], A[j], A[i], c); }
        }
      }
    };
    const view = draw(g); const data = new Float32Array(v); let lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
    for (let i = 0; i < data.length; i += 11) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], data[i + k]); hi[k] = Math.max(hi[k], data[i + k]); }
    return { data, count: data.length / 11, at: lo.map((l, i) => (l + hi[i]) / 2), r: Math.hypot(...sub(hi, lo)) / 2, floor: lo[1], ...view };
  };
  const arc = (x, y, r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x + r * Math.cos(a), y + r * Math.sin(a), 0]; });

  /* one signal head: housing, target board, visors and lenses */
  const head = (g, x, y, z, rows, cols = 1, board = true) => {
    const s = .3, w = cols * s + .1, h = rows * s + .1;
    if (board) { g.box(x, y, z - .02, w + .34, h + .34, .03, '#e9e9e6'); g.box(x, y, z, w + .28, h + .28, .03, DARK); }
    g.box(x, y, z + .1, w, h, .2, '#1d1f20');
    const lens = ['#ff3b30', '#ffb020', '#20d063', '#20d063'];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const X = x + (c - (cols - 1) / 2) * s, Y = y + ((rows - 1) / 2 - r) * s;
      g.disc([X, Y, z + .215], [0, 0, 1], .105, lens[r], r === 0 ? .9 : .12);
      /* a thin hood around the top half of the lens */
      const at = (k, q) => { const t = -.15 + (Math.PI + .3) * k / 12; return [X + q * Math.cos(t), Y + q * Math.sin(t)]; };
      g.prism(Array.from({ length: 12 }, (_, k) => [at(k, .112), at(k, .128), at(k + 1, .128), at(k + 1, .112)]), z + .2, z + .3, '#2b2e30');
    }
  };
  const make = {
    /* parts: 0 footing, 1 mast arm, 2 post signal, 3 arm signal, 4 end signal, 5 push button */
    signal: g => {
      g.part(0); g.box(0, .45, 0, .95, .9, .95, '#c9c6a8'); g.box(0, .93, 0, .5, .06, .5, STEEL);
      g.part(1); g.tube([[0, .95, 0], [0, 2.4, 0], [0, 4.6, 0], ...arc(1.1, 4.9, 1.1, Math.PI, Math.PI / 2, 12), [3.5, 6.06, 0], [6.6, 6.16, 0]], .14, STEEL, .075);
      g.part(2); g.box(0, 3.6, .12, .1, .1, .3, STEEL); head(g, 0, 3.6, .28, 3);
      g.part(3); g.box(3.7, 6.07, .1, .1, .1, .25, STEEL); head(g, 3.7, 6.0, .2, 3);
      g.part(4); g.box(6.1, 6.14, .1, .1, .1, .25, STEEL); head(g, 6.1, 5.95, .2, 4, 1);
      g.part(5); g.box(0, 1.75, .17, .16, .3, .1, '#e8c23a'); g.disc([0, 1.72, .225], [0, 0, 1], .05, '#30343a'); g.box(0, 2.75, .2, .3, .5, .16, '#1d1f20'); g.disc([0, 2.86, .285], [0, 0, 1], .09, '#ff3b30', .9); g.disc([0, 2.63, .285], [0, 0, 1], .09, '#20d063', .12);
    },
    sign: g => {
      g.box(0, .06, 0, .5, .12, .5, CONC); g.tube([[0, .1, 0], [0, 2.9, 0]], .035, STEEL);
      const rr = (w, h, r) => [[...arc(w / 2 - r, h / 2 - r, r, 0, 1.5708, 6), ...arc(-w / 2 + r, h / 2 - r, r, 1.5708, 3.1416, 6), ...arc(-w / 2 + r, -h / 2 + r, r, 3.1416, 4.7124, 6), ...arc(w / 2 - r, -h / 2 + r, r, 4.7124, 6.2832, 6)].map(p => [p[0], p[1] + 2.35])];
      g.prism(rr(.78, .98, .09), .04, .06, '#f2f2ef'); g.prism(rr(.7, .9, .07), .06, .064, '#26292b'); g.prism(rr(.65, .85, .05), .064, .068, '#f2f2ef');
      const ring = arc(0, 2.42, .235, 0, 6.2832, 32).map(p => [p[0], p[1], .075]); g.tube(ring, .026, '#d6342c', .026, 8);
      g.tube([[-.16, 2.58, .075], [.16, 2.26, .075]], .022, '#d6342c', .022, 8); g.box(0, 2.06, .07, .4, .05, .01, '#26292b'); g.box(0, 1.98, .07, .28, .04, .01, '#26292b');
    },
    barrier: g => {
      for (let i = 0; i < 5; i++) { g.box(-3.2 + i * 1.6, .36, -.12, .12, .78, .16, STEEL); g.box(-3.2 + i * 1.6, .62, -.02, .1, .2, .1, '#8d9193'); }
      const prof = [[-.155, .03], [-.12, .1], [-.05, .1], [0, .03], [.05, .1], [.12, .1], [.155, .03]], c = '#cfd2d3';
      for (let i = 0; i < 6; i++) { const [a, z0] = prof[i], [b, z1] = prof[i + 1]; g.prism([[[-3.6, .62 + a], [3.3, .62 + a], [3.3, .62 + b], [-3.6, .62 + b]]], 0, .012, c, p => { const k = (p[1] - .62 - a) / (b - a); return [p[0], p[1], z0 + (z1 - z0) * k + p[2]]; }); }
      g.box(3.42, .6, .06, .3, .56, .34, '#f2c200'); for (let i = 0; i < 3; i++) g.box(3.578, .44 + i * .17, .06, .006, .07, .34, DARK);
    },
    bearing: g => {
      g.box(0, .06, 0, 1.5, .1, 1.1, '#9da1a3'); g.box(0, .16, 0, 1, .1, .76, STEEL);
      for (let i = 0; i < 5; i++) g.box(0, .235 + i * .05, 0, .84, i % 2 ? .02 : .045, .62, i % 2 ? '#d8dadb' : '#33373a');
      g.box(0, .5, 0, 1, .1, .76, STEEL); g.box(0, .6, 0, 1.4, .1, 1, '#9da1a3');
      for (const x of [-.64, .64]) for (const z of [-.44, .44]) { g.tube([[x, .1, z], [x, .2, z]], .045, '#75797b'); g.tube([[x * .92, .64, z * .9], [x * .92, .72, z * .9]], .045, '#75797b'); }
    },
    footing: g => {
      g.box(0, 3.5, 0, 3.4, 1, 3.4, CONC); g.box(0, 4.5, 0, 1.3, 1.1, 1.3, '#cfcdc6');
      for (const x of [-1.1, 1.1]) for (const z of [-1.1, 1.1]) g.tube([[x, 0, z], [x, 3, z]], .36, '#b3b1a9');
    },
    pier: g => {
      g.box(0, .3, 0, 3, .6, 3, '#b3b1a9'); g.tube([[0, .6, 0], [0, 5.2, 0]], .72, CONC, .72, 36);
      g.prism([[[-3, 6], [-1, 5.1], [1, 5.1], [3, 6], [3, 6.7], [-3, 6.7]]], -.85, .85, '#cfcdc6'); for (const x of [-2.1, -.7, .7, 2.1]) g.box(x, 6.76, 0, .5, .12, .6, '#75797b');
    },
    abutment: g => {
      g.box(0, .25, .2, 7, .5, 2.6, '#aeaca4'); g.box(0, 1.3, -.5, 6, 1.7, .7, CONC); g.box(0, 2.3, -.75, 6, .7, .3, '#cfcdc6');
      for (const x of [-3.2, 3.2]) g.prism([[[-.9, .4], [1.5, .4], [1.5, 1.2], [-.2, 3.5], [-.9, 3.5]]], x - .2, x + .2, CONC, p => [p[2], p[1], p[0]]);
      for (const x of [-2.1, -.7, .7, 2.1]) g.box(x, 2.2, -.36, .6, .14, .36, '#75797b');
    },
    /* a two-span road bridge. parts: 0 piles, 1 pile caps, 2 pier, 3 abutments, 4 bearings, 5 girders, 6 deck, 7 road, 8 barriers, 9 signal, 10 sign, 11 ground grid */
    bridge: g => {
      const S = [-1, 1], Z = [-4, -2, 0, 2, 4], C2 = '#d2d0c8', C3 = '#a9a79f';
      g.part(0); for (const z of [-3.6, 0, 3.6]) { for (const x of S) g.tube([[x * .9, 0, z], [x * .9, 3, z]], .38, C3); for (const x of S) for (const k of S) g.tube([[x * 12.6 + k * .85, 0, z], [x * 12.6 + k * .85, 3, z]], .38, C3); }
      g.part(1); g.box(0, 3.4, 0, 3.4, .8, 9.4, CONC); for (const x of S) g.box(x * 12.6, 3.4, 0, 3.2, .8, 10.2, CONC);
      g.part(2); for (const z of [-2.6, 2.6]) g.tube([[0, 3.8, z], [0, 7.2, z]], .62, C2, .62, 32); g.prism([[[-4.9, 7.75], [-3.4, 7.1], [3.4, 7.1], [4.9, 7.75], [4.9, 8.1], [-4.9, 8.1]]], -.9, .9, C2, p => [p[2], p[1], -p[0]]);
      g.part(3); for (const x of S) {
        g.box(x * 12.1, 5.95, 0, 1.3, 4.3, 10, CONC); g.box(x * 12.6, 8.68, 0, .3, 1.16, 10, CONC);
        for (const z of S) g.prism([[[12.75, 3.8], [13.9, 3.8], [16, 7.6], [16, 9.26], [12.75, 9.26]]], z * 4.85 - .15, z * 4.85 + .15, C2, p => x > 0 ? p : [-p[0], p[1], p[2]]);
      }
      g.part(4); for (const z of Z) for (const x of [-11.8, -.5, .5, 11.8]) { g.box(x, 8.13, z, .56, .06, .6, STEEL); g.box(x, 8.2, z, .44, .1, .48, '#1f2224'); g.box(x, 8.27, z, .56, .04, .6, STEEL); }
      g.part(5); for (const z of Z) for (const x of S) { g.box(x * 6.15, 8.34, z, 11.9, .1, .62, '#7189a3'); g.box(x * 6.15, 8.8, z, 11.9, .84, .12, '#617a95'); g.box(x * 6.15, 9.24, z, 11.9, .08, .5, '#7189a3'); for (let i = 0; i < 6; i++) g.box(x * (1.15 + i * 2), 8.8, z, .06, .82, .46, '#58708a'); }
      g.part(6); g.box(0, 9.41, 0, 32, .26, 10, C2);
      g.part(7); g.box(0, 9.575, 0, 32, .07, 8.6, '#33363b'); for (let i = 0; i < 11; i++) g.box(-15 + i * 3, 9.615, 0, 1.4, .012, .14, '#f3f3ee'); for (const z of S) g.box(0, 9.615, z * 3.95, 32, .012, .12, '#f3f3ee');
      g.part(8); for (const z of S) { g.prism([[[4.38, 9.54], [4.96, 9.54], [4.96, 9.75], [4.38, 9.75]], [[4.38, 9.75], [4.96, 9.75], [4.88, 10.35], [4.64, 10.35]]], -12, 12, '#dedcd5', p => [p[2], p[1], p[0] * z]); g.tube([[-12, 10.72, z * 4.76], [12, 10.72, z * 4.76]], .055, STEEL, .055, 10); for (let i = 0; i < 13; i++) g.box(-11.7 + i * 1.95, 10.52, z * 4.76, .08, .4, .08, STEEL); }
      g.place('signal', 9, [13.6, 8.64, -4.6], -Math.PI / 2); g.place('sign', 10, [-14, 9.54, -4.65], -Math.PI / 2);
      g.part(11); for (let i = -15; i <= 15; i++) { g.box(i * 2, 0, 0, .035, .001, 60, '#7da9ff'); g.box(0, 0, i * 2, 60, .001, .035, '#7da9ff'); }
      g.band(20.4, 20.48, 0, 6.28318, '#9dc0ff', .5, 96); for (let i = 0; i < 72; i++) { const a = i / 72 * 6.28318; g.band(20.7, i % 6 ? 21.1 : 21.7, a - .0022, a + .0022, '#9dc0ff', i % 6 ? .35 : .8, 1); }
      return { at: [0, 7.6, 0], r: 17, floor: 0, grid: 11 };
    },
    kerb: g => {
      g.prism([[[-.45, 0], [.45, 0], [.45, .15], [-.05, .12], [-.45, .15]], [[-.45, .15], [-.05, .12], [-.1, .27], [-.16, .3], [-.45, .3]]], -1.8, 1.8, CONC, p => [p[2], p[1], p[0]]);
    }
  };
  const cache = {}, model = n => cache[n] || (cache[n] = build(make[n]));

  /* ---------- renderer ---------- */
  const VS = `attribute vec3 p,n,c;attribute vec2 q;uniform mat4 uM;uniform float uShadow,uFloor;uniform vec3 uL;uniform float uShow[12],uHot[12],uApart;uniform vec3 uOff[12];
varying vec3 vN,vC,vP;varying float vG,vH;
void main(){int i=int(q.x+.5);float s=0.,h=0.;vec3 o=vec3(0.);for(int k=0;k<12;k++)if(k==i){s=uShow[k];h=uHot[k];o=uOff[k];}
vec3 P=p+vec3(sign(p.x)*o.x,o.y,sign(p.z)*o.z)*uApart,w=P;if(uShadow>.5)w=vec3(P.xz-uL.xz/uL.y*(P.y-uFloor),uFloor-.01).xzy;
vN=n;vC=c;vP=P;vG=q.y;vH=h;gl_Position=s<.5?vec4(2.,2.,2.,1.):uM*vec4(w,1.);}`;
  const FS = `precision highp float;varying vec3 vN,vC,vP;varying float vG,vH;uniform highp float uShadow;uniform float uNight,uGhost,uAlpha,uGrid,uScan;uniform highp vec3 uL;uniform vec3 uE,uTint;
float ln(float x){return smoothstep(.455,.5,abs(fract(x)-.5));}
void main(){if(uGrid>.5){float k=vG>0.?vG:(1.-smoothstep(6.,29.,length(vP.xz)))*.5;gl_FragColor=vec4(vC*k,k);return;}if(uShadow>.5){gl_FragColor=vec4(0.,0.,0.,1.)*.3*uAlpha;return;}
vec3 N=normalize(vN),V=normalize(uE-vP),H=normalize(V+uL);if(dot(N,V)<0.)N=-N;
float edge=exp(-abs(vP.x-uScan)*1.7);
if(vP.x>uScan){float rim=pow(1.-abs(dot(N,V)),1.6),g=max(max(ln(vP.x)*(1.-abs(N.x)),ln(vP.y)*(1.-abs(N.y))),ln(vP.z)*(1.-abs(N.z)));
vec3 h=vec3(.33,.56,1.)*(.13+.55*rim+.75*g)+vec3(.45,1.,.62)*edge;float k=min(1.,.2+.5*rim+.6*g+edge)*uAlpha;gl_FragColor=vec4(min(h,1.)*k,k);return;}
float d=max(dot(N,uL),0.),f=max(dot(N,normalize(vec3(-uL.x,.25,-uL.z))),0.),s=pow(max(dot(N,H),0.),38.)*.28;
vec3 day=vC*(.30+.22*N.y+.92*d+.2*f)+s,ngt=vC*(vec3(.13,.15,.2)+.07*N.y+vec3(.3,.34,.42)*d+vec3(.22,.17,.1)*f)+s*.35;
vec3 c=mix(day,ngt,uNight)+vC*vG*(1.3+uNight)+vec3(.3,.95,.5)*edge;c=mix(c,uTint*(.35+.75*d+.2*f),vH*.72);
float a=mix(1.,.16+.84*vH,uGhost)*uAlpha;gl_FragColor=vec4(pow(min(c,1.),vec3(1./2.2))*a,a);}`;

  const PARTS = 12, fill = (a, v = 0) => Array.from({ length: PARTS }, (_, i) => a && i < a.length ? a[i] : a ? 0 : v);
  const create = (canvas, { dpr } = {}) => {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true, stencil: true, premultipliedAlpha: true, preserveDrawingBuffer: !!dpr });
    if (!gl) return null;
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(pr, h); }
    ['p', 'n', 'c', 'q'].forEach((n, i) => gl.bindAttribLocation(pr, i, n)); gl.linkProgram(pr); gl.useProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
    const U = {}; ['uM', 'uShadow', 'uFloor', 'uL', 'uShow', 'uHot', 'uNight', 'uGhost', 'uAlpha', 'uE', 'uTint', 'uOff', 'uApart', 'uGrid', 'uScan'].forEach(n => { U[n] = gl.getUniformLocation(pr, n); });
    const bufs = {}, size = [1, 1]; let M = null, cam = null, cur = null, vis = null, off = null, gap = 0;
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const resize = () => { const d = dpr || Math.min(devicePixelRatio || 1, 2); size[0] = canvas.clientWidth || 1; size[1] = canvas.clientHeight || 1; canvas.width = Math.round(size[0] * d); canvas.height = Math.round(size[1] * d); };
    const L = unit([.55, 1, .7]);
    const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
    const draw = (name, { az = .6, el = .2, zoom = 1, at, shift = [0, 0], night = 0, show, hot, ghost = 0, alpha = 1, tint = [.13, .72, .33], shadow = 1, apart = 0, move, clip, scan = 1e4 } = {}) => {
      const m = cur = model(name), [W, H] = size, asp = W / H, fov = .5, t = at || m.at;
      const d = m.r / Math.sin(fov / 2) / Math.min(1, asp * .92) / zoom;
      const eye = [t[0] + d * Math.sin(az) * Math.cos(el), t[1] + d * Math.sin(el), t[2] + d * Math.cos(az) * Math.cos(el)];
      const z = unit(sub(eye, t)), x = unit(cross([0, 1, 0], z)), y = cross(z, x), f = 1 / Math.tan(fov / 2), n = d * .02, r = d * 6;
      M = mul([f / asp, 0, 0, 0, 0, f, 0, 0, -shift[0], -shift[1], -(r + n) / (r - n), -1, 0, 0, -2 * r * n / (r - n), 0], [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
      cam = { eye, x, y, z, f, asp, shift }; vis = fill(show, 1); off = move || Array(PARTS).fill([0, 0, 0]); gap = apart;
      if (!bufs[name]) { bufs[name] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufs[name]); gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STATIC_DRAW); }
      gl.bindBuffer(gl.ARRAY_BUFFER, bufs[name]);
      [[3, 0], [3, 12], [3, 24], [2, 36]].forEach(([k, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 44, o); });
      gl.viewport(0, 0, canvas.width, canvas.height); clip ? (gl.enable(gl.SCISSOR_TEST), gl.scissor(Math.round(clip[0] * canvas.width), 0, Math.round(clip[1] * canvas.width) - Math.round(clip[0] * canvas.width), canvas.height)) : gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      gl.uniformMatrix4fv(U.uM, false, M); gl.uniform3fv(U.uL, L); gl.uniform3fv(U.uE, eye); gl.uniform3fv(U.uTint, tint); gl.uniform1f(U.uFloor, m.floor);
      gl.uniform1f(U.uNight, night); gl.uniform1f(U.uGhost, ghost); gl.uniform1f(U.uAlpha, alpha);
      gl.uniform3fv(U.uOff, off.flat()); gl.uniform1f(U.uApart, gap); gl.uniform1f(U.uScan, scan); gl.uniform1f(U.uGrid, 0);
      const all = vis.map((v, i) => i === m.grid ? 0 : v), h = fill(hot); gl.uniform1fv(U.uHot, h);
      const pass = s => { gl.uniform1fv(U.uShow, s); gl.drawArrays(gl.TRIANGLES, 0, m.count); };
      if (shadow) { gl.uniform1f(U.uShadow, 1); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false); pass(all); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); }
      gl.uniform1f(U.uShadow, 0);
      if (m.grid) { gl.uniform1f(U.uGrid, 1); gl.depthMask(false); pass(all.map((_, i) => i === m.grid ? 1 : 0)); gl.depthMask(true); gl.uniform1f(U.uGrid, 0); }
      if (ghost > .01) { pass(all.map((v, i) => h[i] > .5 ? v : 0)); gl.depthMask(false); pass(all.map((v, i) => h[i] > .5 ? 0 : v)); gl.depthMask(true); } else pass(all);
    };
    const project = p => { const w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15], q = i => (M[i] * p[0] + M[i + 4] * p[1] + M[i + 8] * p[2] + M[i + 12]) / w; return [(q(0) + 1) / 2 * size[0], (1 - q(1)) / 2 * size[1]]; };
    /* nearest surface under a point, with a small search around it for fingers and thin parts */
    const cast = (px, py) => {
      const X = (px / size[0] * 2 - 1 - cam.shift[0]) * cam.asp / cam.f, Y = (1 - py / size[1] * 2 - cam.shift[1]) / cam.f, dir = unit(cam.x.map((v, i) => v * X + cam.y[i] * Y - cam.z[i])), o = cam.eye, D = cur.data; let best = null, bt = 1e9;
      const V = i => { const m = off[D[i + 9 - i % 11]] || [0, 0, 0]; return [D[i] + Math.sign(D[i]) * m[0] * gap, D[i + 1] + m[1] * gap, D[i + 2] + Math.sign(D[i + 2]) * m[2] * gap]; };
      for (let i = 0; i < D.length; i += 33) {
        if (!vis[D[i + 9]] || D[i + 9] === cur.grid) continue;
        const a = V(i), e1 = sub(V(i + 11), a), e2 = sub(V(i + 22), a), h = cross(dir, e2), k = dot(e1, h); if (Math.abs(k) < 1e-9) continue;
        const s = sub(o, a), u = dot(s, h) / k; if (u < 0 || u > 1) continue; const q = cross(s, e1), v = dot(dir, q) / k; if (v < 0 || u + v > 1) continue;
        const t = dot(e2, q) / k; if (t > 0 && t < bt) { bt = t; best = D[i + 9]; }
      }
      return best === null ? null : { at: add(o, dir, bt), part: best };
    };
    const pick = (x, y, reach = 14) => { let h = cast(x, y); for (let r = 4; !h && r <= reach; r += 5) for (let k = 0; !h && k < 8; k++) h = cast(x + r * Math.cos(k * .7854), y + r * Math.sin(k * .7854)); return h; };
    resize(); return { draw, resize, project, pick, size, canvas };
  };
  return { create, names: Object.keys(make) };
})();
