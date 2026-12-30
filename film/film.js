/* The film is a pure function of time, so every frame can be rendered exactly. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], phone = document.body.className === 'phone', nf = n => Math.round(n).toLocaleString('en-AU');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const io = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * k * (k * (6 * k - 15) + 10); }, out = (t, a, b) => 1 - (1 - clamp((t - a) / (b - a))) ** 4;
  const show = (el, k, y = 0) => { el.style.opacity = k; el.style.visibility = k > .002 ? 'visible' : 'hidden'; el.style.transform = y ? `translateY(${y}px)` : ''; };
  const during = (t, a, b, f = .35) => out(t, a, a + f * 1.8) * (1 - io(t, b - f, b)), on = (el, v, c = 'on') => el.classList.toggle(c, !!v), text = (el, v) => { if (el.textContent !== String(v)) el.textContent = v; };

  /* ---------- scenes: start, end, title, line ---------- */
  const CAPS = [[3.4, 8.5, 'The whole library at a glance', 'Projects, models, objects and sign-off status'], [8.7, 15.2, '', ''], [15.4, 19.8, 'IFC models become library objects', 'Every project’s uploads, tracked to completion'], [20, 25.6, 'Find any object by category', 'Twelve categories, from bridges to utilities'],
    [25.8, 32, 'Inspect it in 3D', 'Turn it, change the light, measure it'], [32.2, 37.6, 'Every object carries its data', 'Classification, pay items and embodied carbon'], [37.8, 41.8, 'Three checks, then sign-off', 'Level of information, level of detail and carbon'], [42, 45.4, 'Every version is kept', 'From the first import to the published release'], [45.6, 49, 'Compare any two versions', 'See what changed, side by side'], [49.2, 52.5, 'Every check has an owner', '432 validation tasks assigned to auditors']];
  const caps = CAPS.map(([, , h, p]) => { const d = document.createElement('div'); d.className = 'cap a'; d.innerHTML = `<h2>${h}</h2><p>${p}</p>`; $('#caps').append(d); return d; });
  const LT = [10, 11.9, 13.8, 15.4], sums = UI.LIB.map(l => l[2].reduce((a, r) => a + r[1] + r[2], 0));
  const LINES = ['Classification, cost and carbon data in three libraries', 'Master Classification Library: 9,528 categories and 4,821 items', 'Engineering cost and carbon library: 21,690 categories and 10,620 items', 'Asset Classification Library: 481 categories and 1,281 items'];

  /* ---------- 3D ---------- */
  const rain = Rain($('#rain')); rain.size(1.5);
  const V = (s, dpr) => Viewer.create($(s), { dpr }), hero = V('#hero', 1), main = V('#main > canvas', 2.4), hv = V('#hv > canvas', 1.8), va = V('#va > canvas', 1.6), vb = V('#vb > canvas', 1.6);
  const off = document.createElement('canvas'); off.style.cssText = 'position:absolute;left:-3000px;top:0;width:255px;height:118px'; document.body.append(off); const mini = Viewer.create(off, { dpr: 2.6 });
  const small = document.createElement('canvas'); small.style.cssText = 'position:absolute;left:-3000px;top:0;width:75px;height:75px'; document.body.append(small); const tiny = Viewer.create(small, { dpr: 2 });
  $$('.t1,.t2').forEach(c => { tiny.draw('signal', { az: c.className === 't1' ? .5 : 1.4, el: .15, shadow: 0 }); c.getContext('2d').drawImage(small, 0, 0, 150, 150); });
  const AT = [3, 3.1, 0], V1 = [1, 1, 1, 1, 1, 0, 0, 0], PED = [0, 0, 0, 0, 0, 1, 0, 0];
  const cards = UI.OBJ.map(([m, n, code, road], i) => { const d = document.createElement('div'); d.className = 'card a'; d.style.left = d.style.top = 0; d.innerHTML = `<canvas width="663" height="307"></canvas><b>${n}</b><p>${ic('clock', 12)}${28 - i * 2}-12-2026 ${9 + i}:4${i}:12</p><span class="c g sq" style="margin:0 5px 0 8px;height:21px;padding:0 7px">v1</span><span class="c v sq" style="height:21px;padding:0 7px">${code}</span>`; $('#cards').append(d); return { d, g: d.firstChild.getContext('2d'), m, road }; });

  /* ---------- camera: time and the part of the 1920 by 972 screen to frame ---------- */
  const F = phone ? [1780, 860] : [1680, 850], S0 = Math.max(F[0] / 1920, F[1] / 972), ALL = [0, 0, 1920, 972], P = (desk, hand) => phone ? hand : desk;
  const cat = [333, 225, 1108, 452], ovr = P([1330, 106, 560, 284], [1400, 106, 490, 240]), fol = [350, 330, 860, 420], p1 = P([366, 316, 700, 330], [600, 316, 470, 250]), p2 = P([600, 316, 830, 400], [616, 318, 790, 385]);
  const mod = P([333, 112, 1230, 600], [333, 180, 1050, 500]), ob1 = P([330, 100, 1290, 620], [330, 170, 1080, 540]), ob2 = P([690, 228, 900, 400], [700, 232, 640, 310]), vw = P([308, 150, 700, 398], [308, 150, 640, 396]), dat = P([796, 200, 1108, 566], [796, 202, 1106, 536]), sig = [796, 84, 1106, 540], his = P([796, 200, 1106, 562], [796, 240, 1106, 530]), com = [345, 225, 1545, 700], tas = P([333, 112, 1290, 600], [333, 210, 1290, 600]);
  const CAM = [[3.4, ALL], [4.4, ALL], [5.5, cat], [6.6, cat], [7.5, ovr], [8.6, ovr], [8.61, ALL], [8.9, ALL], [9.6, fol], [9.95, fol], [10, p1], [11.8, p1], [12.3, p2], [13.7, p2], [14.1, p1], [15.3, p1], [15.31, ALL], [16, ALL], [16.9, mod], [19.9, mod], [19.91, ALL], [20.5, ALL], [21.4, ob1], [23.4, ob1], [24.4, ob2], [25.7, ob2],
    [25.71, ALL], [26.3, ALL], [27.2, vw], [31.9, vw], [32.7, dat], [37.5, dat], [38.3, sig], [41.7, sig], [42.7, his], [45.5, his], [46.4, com], [49.1, com], [49.11, ALL], [49.7, ALL], [50.6, tas], [53, tas]]
    .map(([t, [x, y, w, h]]) => [t, x + w / 2, y + h / 2, Math.log(Math.max(1, Math.min(F[0] / (w * S0), F[1] / (h * S0))))]);
  const camera = t => { let i = 0; while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++; const a = CAM[i], b = CAM[i + 1], k = io(t, a[0], b[0]); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), Math.exp(lerp(a[3], b[3], k))]; };
  /* cursor: time, x, y; and when it clicks */
  const CUR = [[8.9, 760, 640], [9.7, 490, 560], [9.95, 490, 560], [20.8, 760, 640], [21.7, 430, 511], [22.2, 430, 511], [24.3, 860, 320], [25.7, 860, 320], [27, 640, 420], [27.9, 763, 214], [28.3, 763, 214], [28.9, 763, 292], [29.1, 763, 292], [31.9, 820, 420], [32.8, 836, 511], [33.4, 836, 511], [34.3, 836, 562], [34.9, 836, 562], [35.8, 836, 474], [36.4, 836, 474], [38.2, 1400, 400], [39.9, 1596, 128], [40.8, 1596, 128], [42, 1040, 184], [42.5, 1040, 184], [44.8, 1120, 300], [45.4, 1185, 184], [45.7, 1185, 184]];
  const CLICKS = [9.85, 21.9, 25.4, 28.1, 29, 29.5, 30.6, 33, 34.6, 36, 40.5, 42.1, 45.6];

  window.DURATION = 61;
  window.seek = t => {
    const dark = Math.max(1 - io(t, 3, 3.9), io(t, 52.5, 53.2));
    rain.draw(t + 40); $('#rain').style.opacity = lerp(.4, .8, dark) - .25 * io(t, 52.7, 53.3) * (1 - io(t, 57.4, 58));
    /* title and end card */
    const first = 1 - io(t, 2.9, 3.5), last = io(t, 57.4, 58.4), h = Math.max(first * io(t, 0, .7), last); $('#hero').style.opacity = h;
    if (h > .002) hero.draw('signal', { az: last ? .55 - (t - 57.4) * .06 : -.25 + t * .17, el: .06, at: [2.6, 3.2, 0], zoom: 1.02, night: .25, shadow: 0 });
    show($('#title'), during(t, .4, 3.3), 26 * (1 - out(t, .4, 1.4))); show($('#end'), during(t, 57.8, 99), 26 * (1 - out(t, 57.8, 59)));
    caps.forEach((c, i) => show(c, during(t, CAPS[i][0], CAPS[i][1]), 20 * (1 - out(t, CAPS[i][0], CAPS[i][0] + .8))));
    /* the records add up while each library opens */
    const cnt = LT.slice(0, 3).map((a, i) => out(t, a + .2, a + 1.15)), li = t < LT[0] ? 0 : t < LT[1] ? 1 : t < LT[2] ? 2 : 3;
    text(caps[1].firstChild, li ? `${nf(sums.reduce((s, v, i) => s + v * cnt[i], 0))} library records` : 'The data behind every object'); text(caps[1].lastChild, LINES[li]);
    /* scale */
    const sc = during(t, 53, 57.6, .4); show($('#scale'), sc, 26 * (1 - out(t, 53, 54.2)));
    if (sc > .002) { text($('#scale .n'), nf(UI.TOTAL * out(t, 53, 55))); [12, 99, 215, 432].forEach((v, i) => { const b = $$('#four div')[i], k = out(t, 53.8 + i * .16, 55.3 + i * .16); b.style.opacity = clamp(k * 1.6); text(b.firstChild, nf(v * k)); }); }

    /* window and camera */
    const w = out(t, 3.3, 4.4) * (1 - io(t, 52.4, 53)); show($('#win'), w, 90 * (1 - out(t, 3.3, 4.6))); if (w < .002) return;
    const [cx, cy, z] = camera(t), s = z * S0, x = clamp(F[0] / 2 - cx * s, F[0] - 1920 * s, 0), y = clamp(F[1] / 2 - cy * s, F[1] - 972 * s, 0); $('#ui').style.transform = `translate(${x}px,${y}px) scale(${s})`;
    const ORDER = [['dash', 3.3, 0], ['libs', 8.6, 8], ['lib', LT[0], 8], ['models', 15.3, 1], ['objects', 19.9, 2], ['detail', 25.7, 3], ['tasks', 49.1, 6]], cur = ORDER.filter(o => t >= o[1]).pop() || ORDER[0], page = cur[0];
    ORDER.forEach(o => show($('#p-' + o[0]), o === cur ? out(t, o[1], o[1] + .45) : 0)); $$('.nv').forEach((d, i) => on(d, i === cur[2]));

    if (page === 'dash') {
      const k = out(t, 4.6, 6.6), q = out(t, 6.8, 8);
      $$('#cat .pb').forEach((u, i) => { const [, a, b] = UI.CAT[i], p = a / b * k; u.firstChild.style.width = Math.max(p * 100, 7.5) + '%'; text(u.firstChild, (p * 100).toFixed(2) + '%'); text(u.lastChild, `${Math.round(a * k)}/${b}`); });
      $$('#ovr b').forEach((b, i) => text(b, Math.round(UI.OVR[i][2] * q)));
      [['sig', UI.SIG], ['grp', UI.GRP]].forEach(([id, l]) => { const sum = l.reduce((a, b) => a + b[1], 0); $$(`#${id} b`).forEach((b, i) => text(b, Math.round(l[i][1] * q))); $$(`#${id}s i`).forEach((b, i) => { b.style.width = l[i][1] / sum * 100 * k + '%'; }); });
    }
    if (page === 'libs') $$('.lf').forEach((d, i) => { const k = i ? 0 : io(t, 9.4, 9.7); d.style.borderColor = k > .3 ? '#198038' : ''; d.style.boxShadow = k ? `0 ${6 * k}px ${18 * k}px rgba(0,60,10,.16)` : ''; });
    if (page === 'lib') {
      const n = li - 1; text($('#lname'), UI.LIB[n][1]);
      [0, 1, 2].forEach(i => { const p = $('#pop' + i); show(p, i === n ? out(t, LT[i] + .1, LT[i] + .5) : 0, 10 * (1 - out(t, LT[i] + .1, LT[i] + .6))); if (i === n) { const v = UI.LIB[i][2].flatMap(r => [r[1], r[2]]); [...p.querySelectorAll('.num')].forEach((e, j) => text(e, '+' + Math.round(v[j] * cnt[i]))); } });
    }
    if (page === 'models') {
      const up = Math.round(6 * (1 - clamp((t - 16.9) / .9))), done = Math.round(6 * clamp((t - 17.8) / 1.4)), run = 6 - up - done, all = [up, run, 93 + done];
      $$('#mst b').forEach((b, i) => text(b, all[i]));
      $$('#prj .td').forEach((r, i) => { const v = i ? [0, 0, UI.PRJ[i][1]] : [up, run, 14 + done], tot = v[0] + v[1] + v[2]; r.querySelectorAll('i').forEach((b, j) => { b.style.width = v[j] / tot * 100 + '%'; }); r.querySelectorAll('.c').forEach((c, j) => { const h = (v[j] ? '<span class="d"></span>' : '') + v[j]; if (c.dataset.h !== h) { c.innerHTML = h; c.dataset.h = h; } c.style.cssText = v[j] ? 'border:0' : 'border:0;opacity:.5'; }); });
    }
    if (page === 'objects') {
      const f = io(t, 21.95, 22.75), pickd = t > 25.35; let slot = 0; text($('#ocount'), f > .5 ? 98 : 149); text($('#ofoot'), f > .5 ? 98 : 149); $('#reset').style.opacity = f > .5 ? 1 : .45;
      const r = $$('.ct')[7]; r.style.background = f > .02 ? '#dbfadf' : ''; r.style.fontWeight = f > .02 ? 600 : '';
      cards.forEach((c, i) => {
        const a = [i % 4, i / 4 | 0], b = c.road ? [slot % 4, 0] : a, k = out(t, 20.1 + i * .05, 20.9 + i * .05); if (c.road) slot++;
        c.d.style.transform = `translate(${20 + lerp(a[0], b[0], f) * 285}px,${14 + lerp(a[1], b[1], f) * 291 + 24 * (1 - k)}px)`; c.d.style.opacity = k * (c.road ? 1 : 1 - clamp(f * 2)); c.d.style.borderColor = !i && t > 24.2 ? '#198038' : ''; c.d.style.background = !i && pickd ? '#dbfadf' : ''; c.d.style.boxShadow = !i && t > 24.2 ? '0 6px 18px rgba(0,60,10,.16)' : '';
        if (c.road || f < .55) { const flat = c.m === 'signal' || c.m === 'sign'; mini.draw(c.m, { az: .45 + (t - 20) * .14 * (flat ? .5 : 1), el: flat ? .1 : .28, zoom: c.m === 'barrier' || c.m === 'kerb' ? 1.7 : 1.05, shadow: 0 }); c.g.clearRect(0, 0, 663, 307); c.g.drawImage(off, 0, 0, 663, 307); }
      });
    }
    if (page === 'detail') {
      const tab = t < 42.15 ? 0 : t < 45.65 ? 1 : 2; $$('#dtabs > div').forEach((d, i) => on(d, i === tab)); ['#dover', '#dhist', '#dcomp'].forEach((q, i) => show($(q), i === tab ? 1 : 0)); show($('#lpane'), tab === 2 ? 0 : 1); show($('#dtabs'), tab === 2 ? 0 : 1);
      const nt = io(t, 28.1, 28.6) * (1 - io(t, 31.7, 32.3)), night = t > 28.1 && t < 32, rule = t > 29 && t < 32, signed = t > 40.55;
      $('#main').style.background = `linear-gradient(rgb(${[110, 110, 111].map((v, i) => lerp(v, [52, 54, 59][i], nt))}),rgb(${[82, 82, 83].map((v, i) => lerp(v, [29, 31, 35][i], nt))}))`;
      on($('#main .day'), !night); on($('#main .night'), night); on($('#main .rule'), rule); ['#hv', '#va', '#vb'].forEach(q => on($(q + ' .day'), 1));
      if (tab < 2) main.draw('signal', { az: t < 29.2 ? lerp(-.85, .3, io(t, 25.7, 29.2)) : lerp(.3, .7, io(t, 32, 46)), el: .12, zoom: 1.02, at: AT, night: nt });
      /* measuring along the arm */
      const A = main.project([.3, 6, .14]), B = main.project([6.1, 6.15, .1]), g = io(t, 29.6, 30.6), m = during(t, 29.5, 32, .25), E = [lerp(A[0], B[0], g), lerp(A[1], B[1], g)], [ln, c1, c2] = $('#msvg').children; $('#msvg').style.opacity = m;
      Object.entries({ x1: A[0], y1: A[1], x2: E[0], y2: E[1] }).forEach(([k, v]) => ln.setAttribute(k, v)); [[c1, A], [c2, E]].forEach(([c, p]) => { c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); });
      $('#mtag').style.opacity = m * io(t, 30.5, 30.8); $('#mtag').style.transform = `translate(${(A[0] + B[0]) / 2 - 30}px,${(A[1] + B[1]) / 2 + 34}px)`; seek.ends = [317 + A[0], 156 + A[1], 317 + E[0], 156 + E[1]];
      /* data panels open one after the other */
      [['#x1', 33, 144], ['#x2', 34.6, 72], ['#x3', 36, 144]].forEach(([q, a, hh]) => { const k = io(t, a, a + .4) * (1 - io(t, 37.6, 37.61)); $(q).style.height = hh * k + 'px'; $(q + 's').style.transform = `rotate(${90 * k}deg)`; });
      $('#roll').style.transform = `translateY(${-(235 * io(t, 33.6, 34.3) + 345 * io(t, 35.1, 35.8)) * (1 - io(t, 37.6, 38.2))}px)`;
      /* checks and sign-off */
      const ok = [38.7, 39.2, 39.7].map(q => t > q); $$('#cks .c').forEach((c, i) => { text(c, `${['LoI', 'LoD', 'Carbon'][i]} · ${ok[i] ? 'Complete' : t > 38 ? 'Pending' : 'Not started'}`); c.className = 'c ' + (ok[i] ? 'gg' : t > 38 ? 'b' : ''); });
      const k = io(t, 40.55, 41); Object.assign($('#card').style, { height: lerp(102, 164, k) + 'px', background: signed ? '#dbfadf' : '#fffdf6', borderColor: signed ? '#9fdcab' : '#efcf8a', borderLeftColor: signed ? '#004204' : '#c9781e' }); $('#cdone').style.opacity = k; $('#chead').style.color = signed ? '#0a4a17' : '#8a5200';
      text($('#ctitle'), signed ? 'Signed off' : ok[2] ? 'Ready to sign off' : 'Awaiting sign-off'); [['#dver', 'c '], ['#cchip', 'c ']].forEach(([q]) => { text($(q), signed ? 'V2' : 'V2 · Draft'); $(q).className = 'c ' + (signed ? 'gg' : 'w'); }); text($('#cver'), signed ? 'V2' : 'V2 · Draft'); text($('#dst'), signed ? 'Signed off' : ok[2] ? 'Ready to sign off' : 'Wait for sign off'); $('#dstc').className = 'c ' + (signed ? 'gg' : 'b');
      $('#dsign').className = 'bt' + (ok[2] && !signed ? '' : ' x'); Object.assign($('#vcard').style, { background: signed ? '#f0fbf2' : '#fffdf6', borderColor: signed ? '#9fdcab' : '#efcf8a', borderLeftColor: signed ? '#004204' : '#c9781e' });
      if (tab === 1) { $$('.nd').forEach((d, i) => { d.style.opacity = out(t, 42.3 + i * .4, 42.8 + i * .4); }); const e = $('#edge'); e.style.strokeDasharray = 280; e.style.strokeDashoffset = 280 * (1 - io(t, 42.5, 43.6)); hv.draw('signal', { az: .5 - (t - 42) * .1, el: .12, zoom: 1.05, at: AT }); }
      if (tab === 2) { const o = { az: .6 - (t - 45.6) * .09, el: .1, zoom: 1.02, at: [2.8, 3.1, 0] }; va.draw('signal', { ...o, show: V1 }); vb.draw('signal', { ...o, hot: PED.map(v => v * io(t, 46.6, 47.2)) }); }
    }
    if (page === 'tasks') $$('.ts').forEach((e, i) => { const d = i < 3 || t > 50.6 + (i - 3) * .4, h = d ? `<span class="c gg">${ic('circle-check', 12)}Complete</span>` : `<span class="c b">${ic('clock', 12)}Pending</span>`; if (e.dataset.d !== String(d)) { e.innerHTML = h; e.dataset.d = d; } });

    /* cursor */
    let i = 0; while (i < CUR.length - 2 && t > CUR[i + 1][0]) i++; const [ta, xa, ya] = CUR[i], [tb, xb, yb] = CUR[i + 1], k = io(t, ta, tb); let X = lerp(xa, xb, k), Y = lerp(ya, yb, k);
    if (t > 29.05 && t < 31.9 && seek.ends) { const [ax, ay, bx, by] = seek.ends, j = io(t, 29.05, 29.45), l = io(t, 30.9, 31.9), q = t < 29.6; X = lerp(lerp(763, q ? ax : bx, j), 820, l); Y = lerp(lerp(292, q ? ay : by, j), 420, l); }
    const press = CLICKS.reduce((v, q) => Math.max(v, 1 - Math.abs(t - q) / .12), 0), c = $('#cur');
    c.style.opacity = during(t, 8.9, 10.1, .15) + during(t, 20.8, 25.7, .2) + during(t, 27, 41.4, .2) + during(t, 41.6, 46.2, .2); c.style.transform = `translate(${X - 6}px,${Y - 3}px) scale(${(1 - .2 * clamp(press)) * 1.7 / Math.sqrt(z) / S0 * .9})`;
  };
  Promise.all([document.fonts.load('600 40px Archivo'), document.fonts.load('600 15px "Public Sans"')]).then(() => document.fonts.ready).then(() => { seek(+new URLSearchParams(location.search).get('t') || 0); window.READY = true; });
})();
