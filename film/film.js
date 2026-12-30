/* The film is a pure function of time, so every frame can be rendered exactly. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const P = Bridge.PART, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const io = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * k * (k * (6 * k - 15) + 10); };
  const out = (t, a, b) => 1 - (1 - clamp((t - a) / (b - a))) ** 4;
  const show = (el, k, y = 0, x = 0) => { el.style.opacity = k; el.style.visibility = k > .002 ? 'visible' : 'hidden'; el.style.transform = `translate(${x}px,${y}px)`; };
  const during = (t, a, b, f = .45) => out(t, a, a + f * 1.8) * (1 - io(t, b - f, b));

  const rain = Rain($('#rain')); rain.size(1.5);
  const main = Bridge.create($('#gl'), { density: 4.2, px: 1.35 });
  const orbit = (az, el, w, at, shift = [0, 0], fov = .62) => { const d = w / (2 * Math.tan(fov / 2) * (1920 / 1080)); return { eye: [at[0] + d * Math.sin(az) * Math.cos(el), at[1] + d * Math.sin(el), at[2] + d * Math.cos(az) * Math.cos(el)], at, shift, fov }; };

  /* library cards share one small renderer */
  const small = document.createElement('canvas'); small.style.cssText = 'position:absolute;left:-2000px;top:0;width:560px;height:236px'; document.body.append(small);
  const mini = Bridge.create(small, { density: 2.6, px: 1.25 });
  /* names and codes as published by Uniclass */
  const kinds = [['Steel arch', P.arch, 118, [0, 24, 0], 'Ss_20_10_30_84'], ['Bridge deck', P.deck, 235, [0, 6, 0], 'Ss_20_50_25'], ['Bridge structure', P.hanger, 112, [0, 19, 0], 'Ss_20_50'], ['Concrete pylon', P.pylon, 74, [54, 13, 0], 'Ss_20_50_20_72'], ['Concrete pier', P.pier, 62, [80, 4, 0], 'Ss_20_50_20_70'], ['Bridge', -1, 165, [0, 14, 0], 'En_80_94']];
  const cards = kinds.map(([name, , , , code], i) => { const d = document.createElement('div'); d.className = 'card abs'; d.style.left = 96 + (i % 3) * 584 + 'px'; d.style.top = 376 + (i / 3 | 0) * 326 + 'px'; const c = document.createElement('canvas'); c.width = 560; c.height = 236; const b = document.createElement('b'); b.innerHTML = `${document.body.className ? name.split(' ').pop().replace(/^./, c => c.toUpperCase()) : name}<span>${code}</span>`; d.append(c, b); $('#cards').append(d); return { d, g: c.getContext('2d') }; });

  const tag = (text, cls = 'tag') => { const d = document.createElement('div'); d.className = cls + ' abs'; d.textContent = text; $('#tags').append(d); return d; };
  const parts = [['Arch', [0, 38, 6], P.arch], ['Hangers', [17.8, 18, 6], P.hanger], ['Deck', [-24, 9, 7.4], P.deck], ['Pylons', [55, 27, 10], P.pylon]].map(([n, at, p], i) => ({ el: tag(n), at, p, i }));
  const mTag = tag('109 m', 'tag blue'), iTag = tag('Issue: hangers', 'tag hot');
  const pin = (el, [x, y], k, dy = -64) => { el.style.opacity = k; el.style.visibility = k > .002 ? 'visible' : 'hidden'; el.style.transform = `translate(${x - el.offsetWidth / 2}px,${y + dy}px) scale(${lerp(.8, 1, k)})`; };
  const tick = (el, k) => { el.style.background = `rgba(125,169,255,${k})`; el.style.borderColor = k > .5 ? '#7da9ff' : ''; el.innerHTML = k > .05 ? `<svg viewBox="0 0 36 36"><path d="m10 18 6 6 11-12" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1 - k}"/></svg>` : ''; };

  /* window the 3D view sits in while the side panel is open: x .0625–.6667, y .248–.911 */
  const WIN = [268, 1920 - 1288, 96, 96];
  const winShift = [-.279, -.158];

  const keys = [ /* time, camera */
    [0, () => orbit(.95, .1, 230, [0, 15, 0], [.16, .1])], [4.6, () => orbit(.55, .09, 168, [0, 13, 0], [.14, .16])],
    [6, () => orbit(.2, .13, 178, [0, 14, 0], [0, -.1])], [9.2, () => orbit(-.12, .13, 172, [0, 14, 0], [0, -.1])],
    [10.6, () => orbit(-.35, .2, 236, [0, 18, 0], [0, -.14])], [14.2, () => orbit(-.5, .22, 236, [0, 18, 0], [0, -.14])],
    [14.9, () => orbit(.75, .24, 250, [0, 13, 0], winShift)], [17.4, () => orbit(.12, .16, 236, [0, 13, 0], winShift)], [18.9, () => orbit(.0, .15, 232, [0, 13, 0], winShift)], [20.9, () => orbit(-.42, .2, 222, [0, 13, 0], winShift)],
    [21.4, () => orbit(-.42, .16, 240, [0, 14, 0], winShift)], [25.2, () => orbit(-.16, .16, 240, [0, 14, 0], winShift)],
    [26.4, () => orbit(.5, .1, 176, [4, 17, 0], winShift)], [30, () => orbit(.34, .1, 170, [4, 17, 0], winShift)],
    [35.4, () => orbit(.62, .045, 176, [0, 12, 0], [.26, -.36])], [39, () => orbit(.46, .045, 172, [0, 12, 0], [.26, -.36])]
  ].map(([t, f]) => [t, f()]);
  const mix = (a, b, k) => ({ eye: a.eye.map((v, i) => lerp(v, b.eye[i], k)), at: a.at.map((v, i) => lerp(v, b.at[i], k)), shift: a.shift.map((v, i) => lerp(v, b.shift[i], k)), fov: a.fov });
  const camera = t => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const [a, A] = keys[i], [b, B] = keys[i + 1]; const k = clamp((t - a) / (b - a)); return mix(A, B, lerp(k, k * k * (3 - 2 * k), b - a < 2 ? 1 : .35)); };

  window.DURATION = 39;
  window.seek = t => {
    /* ---- 3D ---- */
    const scan = t > 5.2 && t < 9 ? lerp(-104, 112, clamp((t - 5.4) / 2.9)) : 999;
    const explode = io(t, 9.2, 10.4) * (1 - io(t, 14, 14.8));
    const night = io(t, 16.2, 16.9) * (1 - io(t, 20.7, 21.3));
    /* design stages: more points and lines at each LOD */
    const lod = t < 21.1 || t > 25.5 ? 1 : t < 22.2 ? lerp(1, .2, io(t, 21.1, 21.5)) : t < 23.5 ? lerp(.2, .45, io(t, 22.1, 22.9)) : lerp(.45, 1, io(t, 23.4, 24.2));
    const hot = io(t, 25.9, 26.5) * (1 - io(t, 29, 29.6));
    main.draw({ time: 20 + t, form: clamp(t / 3 + .06), explode, build: 1, detail: lod, scan, sweep: t < 5.3 ? -999 : scan === 999 ? 999 : scan, wire: (t < 5.3 ? 1 : .75) * clamp((lod - .2) / .5), night, hot, hotPart: P.hanger, ptr: [9, 9], ...camera(t) });

    const w = io(t, 14.4, 15.2) * (1 - io(t, 30, 30.9)), gone = io(t, 10.9, 11.5) * (1 - io(t, 13.9, 14.4));
    const gl = $('#gl'); gl.style.clipPath = `inset(${WIN.map(v => v * w + 'px').join(' ')} round ${22 * w}px)`; gl.style.opacity = (1 - gone * .97) * (1 - io(t, 30, 30.6) * (1 - io(t, 34.5, 35.3)));
    rain.draw(t + 40); $('#rain').style.opacity = lerp(.3, .75, io(t, 30, 31));
    $$('#tools div').forEach((d, i) => show(d, during(t, 31 + i * .09, 34.6), 40 * (1 - out(t, 31 + i * .09, 32 + i * .09))));

    /* ---- words ---- */
    show($('#title'), during(t, .7, 4.7), 26 * (1 - out(t, .7, 1.8)));
    $$('.cap').forEach(c => show(c, during(t, +c.dataset.a, +c.dataset.b), 26 * (1 - out(t, +c.dataset.a, +c.dataset.a + 1))));
    show($('#end'), during(t, 35, 99), 26 * (1 - out(t, 35, 36.2)));

    /* ---- IFC in, GLB out ---- */
    const code = ['IFCBRIDGE        Arch bridge', 'IFCMEMBER        Arch and hangers', 'IFCPLATE         Deck', 'IFCCOLUMN        Pylons and piers'];
    $('#ifc').textContent = code.slice(0, 1 + Math.floor(clamp((t - 5.4) / 2.6) * 3)).join('\n'); show($('#ifc'), during(t, 5.3, 9.1));
    show($('#file'), during(t, 5, 9.1)); $('#fbar').style.transform = `scaleX(${clamp((t - 5.4) / 2.9)})`;
    $('#fdone').style.opacity = lerp(.3, 1, io(t, 8.1, 8.4)); $('#fdone').style.color = t > 8.2 ? '#7da9ff' : '';

    for (const p of parts) pin(p.el, main.project(p.at, p.p), during(t, 9.9 + p.i * .1, 11.1, .25));

    /* ---- library ---- */
    show($('#search'), during(t, 11, 14.3), 20 * (1 - out(t, 11, 11.8)));
    const typed = 'Ss_20_50_20'.slice(0, clamp(Math.floor((t - 12.1) / .08), 0, 11)); $('#q').textContent = typed || 'Search objects'; $('#q').style.color = typed ? '' : '#adb7cd';
    const found = io(t, 13, 13.3);
    if (t > 10.9 && t < 14.5) cards.forEach((c, i) => {
      const [, only, width, at] = kinds[i], hit = i === 3 || i === 4, k = during(t, 11.1 + i * .08, 14.3);
      const d = width / (2 * Math.tan(.31) * (560 / 236)), az = .3 + (t - 11) * .17 + (i % 3) * .06;
      mini.draw({ time: 9, form: 1, explode: 0, build: 1, scan: 999, wire: .6, hot: hit ? found : 0, hotPart: only, only, ptr: [9, 9], eye: [at[0] + d * Math.sin(az) * .97, at[1] + d * .25, at[2] + d * Math.cos(az) * .97], at, shift: [0, 0], fov: .62 });
      c.g.drawImage(small, 0, 0, 560, 236);
      show(c.d, k * (hit ? 1 : lerp(1, .3, found)), 50 * (1 - out(t, 11.1 + i * .08, 12.1 + i * .08))); c.d.style.borderColor = hit ? `rgba(125,169,255,${found})` : 'transparent';
    }); else cards.forEach(c => show(c.d, 0));

    /* ---- side panel ---- */
    const px = 60 * (1 - out(t, 14.8, 15.8)); show($('#side'), during(t, 14.8, 30.2), 0, px);
    show($('#p-review'), 1 - io(t, 20.9, 21.2)); show($('#p-ver'), io(t, 21, 21.3) * (1 - io(t, 25.3, 25.6))); show($('#p-issue'), io(t, 25.4, 25.7));
    const n = t > 16.4; for (const [id, on] of [['#ev', !n], ['#ni', n]]) { $(id).style.background = on ? '#7da9ff' : ''; $(id).style.color = on ? '#10131f' : ''; }
    $$('#p-review .tick').forEach((e, i) => tick(e, io(t, [17.1, 18.7, 19.2][i], [17.4, 19, 19.5][i])));
    const s = out(t, 19.6, 20.1); $('#signed').style.opacity = s; $('#signed').style.transform = `scale(${lerp(.85, 1, s)})`; $('#signed').style.transformOrigin = '0 50%';
    const at = t < 22.1 ? 0 : t < 23.4 ? 1 : 2;
    $$('#p-ver .v').forEach((e, i) => { tick(e.firstElementChild, i === at ? 1 : 0); e.style.color = i === at ? '' : '#adb7cd'; });
    $('#who').textContent = t > 27 ? 'Auditor' : 'Not assigned'; $('#who').style.color = t > 27 ? '#eef1f8' : '';
    $('#stat').textContent = t > 28.9 ? 'Resolved' : t > 27 ? 'In progress' : 'Open'; $('#stat').style.color = t > 28.9 ? '#7da9ff' : '';
    $('#resolve').style.opacity = t > 28.9 ? .35 : lerp(.35, 1, io(t, 27.2, 27.5));

    /* ---- measuring ---- */
    const m = during(t, 17.5, 19.3, .3), A = main.project([-54.5, 27, 10.4], P.pylon), B = main.project([54.5, 27, 10.4], P.pylon), g = io(t, 17.7, 18.4);
    const E = [lerp(A[0], B[0], g), lerp(A[1], B[1], g)];
    for (const [k, v] of Object.entries({ x1: A[0], y1: A[1], x2: E[0], y2: E[1] })) $('#ml').setAttribute(k, v);
    [['#ma', A], ['#mb', E]].forEach(([id, p]) => { $(id).setAttribute('cx', p[0]); $(id).setAttribute('cy', p[1]); }); $('svg.over').style.opacity = m;
    pin(mTag, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], m * io(t, 18.2, 18.5), -84);
    pin(iTag, main.project([0, 22, 6], P.hanger), during(t, 26.3, 29.2, .25), -30);

    /* ---- cursor ---- */
    const path = [[15.2, 1240, 900], [16.2, 1690, 402], [16.7, 1690, 402], [17.5, A[0], A[1]], [17.7, A[0], A[1]], [18.4, B[0], B[1]], [18.8, B[0], B[1]], [19.6, 1330, 860], [21.3, 1560, 640], [21.9, 1610, 523], [22.2, 1610, 523], [23.1, 1610, 606], [23.6, 1610, 606], [25.2, 1560, 800], [28, 1560, 800], [28.6, 1450, 920], [29.4, 1450, 920]];
    let i = 0; while (i < path.length - 2 && t > path[i + 1][0]) i++;
    const [ta, xa, ya] = path[i], [tb, xb, yb] = path[i + 1], k = io(t, ta, tb), c = $('#cursor');
    const press = [16.35, 17.6, 18.45, 22.05, 23.35, 28.85].reduce((v, q) => Math.max(v, 1 - Math.abs(t - q) / .12), 0);
    show(c, during(t, 15.3, 19.5, .25) + during(t, 21.4, 24.4, .25) + during(t, 27.8, 29.5, .25)); c.style.transform = `translate(${lerp(xa, xb, k) - 8}px,${lerp(ya, yb, k) - 4}px) scale(${1 - .18 * clamp(press)})`; c.style.transformOrigin = '8px 4px';
  };
  document.fonts.load('600 40px Archivo').then(() => document.fonts.ready).then(() => { seek(+new URLSearchParams(location.search).get('t') || 0); window.READY = true; });
})();
