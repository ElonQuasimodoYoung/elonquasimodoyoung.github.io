/* The film is a pure function of time, so every frame can be rendered exactly. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], phone = document.body.className === 'phone';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const io = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * k * (k * (6 * k - 15) + 10); };
  const out = (t, a, b) => 1 - (1 - clamp((t - a) / (b - a))) ** 4;
  const show = (el, k, y = 0) => { el.style.opacity = k; el.style.visibility = k > .002 ? 'visible' : 'hidden'; el.style.transform = `translateY(${y}px)`; };
  const during = (t, a, b, f = .35) => out(t, a, a + f * 1.8) * (1 - io(t, b - f, b));

  /* ---------- sample content ---------- */
  const CAPS = [[4, 9.2, 'See the whole library at a glance', 'Projects, models, objects and sign-off status'], [9.4, 14.8, 'IFC models become library objects', 'Upload, process and track every file'], [15, 21.2, 'Find any object by category', 'Road, bridge, building, rail and more'],
    [21.4, 28.6, 'Inspect it in 3D', 'Turn it, change the light, measure it'], [28.8, 35, 'Three checks before sign-off', 'Information, detail and carbon'], [35.2, 40, 'Compare every version', 'See what changed, side by side'], [40.2, 43.6, 'Every check has an owner', 'Tasks go to auditors and stay in view']];
  const caps = CAPS.map(([, , h, p]) => { const d = document.createElement('div'); d.className = 'cap abs'; d.innerHTML = `<h2>${h}</h2><p>${p}</p>`; $('#caps').append(d); return d; });
  const NAV = [['layout-dashboard', 'Dashboard'], ['layers', 'Models'], ['box', 'Objects'], ['clipboard-check', 'Objects Sign-off'], ['boxes', 'Assets Group'], ['clipboard-list', 'Group Sign-off'], ['list-checks', 'Task Assignment'], ['file-text', 'Report'], ['library', 'Library Management'], ['users', 'User Management'], ['settings', 'Setting']];
  $('#nav').innerHTML = NAV.map(([i, n]) => `<div>${icon(i)}${n}</div>`).join('');
  const BARS = [['Road', 120, 480, '#3184d4'], ['Bridge', 48, 150, '#3ea04d'], ['Building services', 30, 200, '#9b3fae'], ['Building structure', 42, 120, '#fc8908']];
  $('#bars').innerHTML = BARS.map(([n, , , c]) => `<div class="pct">${n}<u><i style="background:${c}"></i><b></b></u></div>`).join('');
  const OVR = [['folder-kanban', 'Total Projects', 8], ['layers', 'Total Models', 64], ['box', 'Total BIM Objects', 240], ['boxes', 'Total Assets Group', 10]];
  $('#ovr').innerHTML = OVR.map(([i, n]) => `<div class="stat">${icon(i)}${n}<b></b></div>`).join('');
  const SIG = [['Signed Off', 180, '#139e4b'], ['Wait for sign off', 36, '#f09f08'], ['Rejected', 24, '#df2925']];
  $('#split').innerHTML = SIG.map(([, , c]) => `<i style="background:${c}"></i>`).join(''); $('#sig').innerHTML = SIG.map(([n, , c]) => `<div class="stat" style="padding:14px 0"><s style="background:${c}"></s>${n}<b></b></div>`).join('');
  const FILES = [['traffic-signals.ifc', 10.4, 1.5, 18], ['safety-barriers.ifc', 10.9, 1.5, 24], ['bridge-components.ifc', 11.4, 1.7, 12], ['kerbs-and-drainage.ifc', 11.9, 1.7, 30]], G = 'grid-template-columns:2fr 3fr 1.2fr 1fr';
  $('#files').innerHTML = `<div class="tr th" style="${G}"><span>Model</span><span>Progress</span><span>Status</span><span>Objects</span></div>` + FILES.map(([n]) => `<div class="tr" style="${G}"><b>${n}</b><div class="prog"><i></i></div><span class="chip" style="justify-self:start"></span><b class="n"></b></div>`).join('');
  const CATS = [['Bridge', 4], ['Building services', 0], ['Building structure', 0], ['Car park', 0], ['Rail corridor', 0], ['Road', 4], ['Tunnel structure', 0], ['Utility', 0]];
  $('#cats').innerHTML = CATS.map(([n, c]) => `<div class="cat">${n}<b>${c}</b></div>`).join('');
  const OBJ = [['signal', 'Traffic Signal Mast Arm', 'Road'], ['pier', 'Reinforced Concrete Pier', 'Bridge'], ['barrier', 'Safety Barrier Terminal', 'Road'], ['bearing', 'Expansion Bearing', 'Bridge'], ['abutment', 'Boxed Abutment', 'Bridge'], ['sign', 'Regulatory Sign', 'Road'], ['footing', 'Bridge Footing, Piles', 'Bridge'], ['kerb', 'Kerb and Gutter', 'Road']];
  const cards = OBJ.map(([m, n, c]) => { const d = document.createElement('div'); d.className = 'card abs'; d.style.left = d.style.top = 0; d.innerHTML = `<canvas width="730" height="480"></canvas><b>${n}</b><span class="chip ok">v1</span><span class="chip vio">${c}</span>`; $('#cards').append(d); return { d, g: d.firstChild.getContext('2d'), m, road: c === 'Road' }; });
  $('#list').innerHTML = ['Footing', 'Mast arm post', 'Post signal, three aspect', 'Arm signal, three aspect', 'Arm signal, four aspect', 'Pedestrian signal and button'].map(n => `<div>${icon('box')}${n}</div>`).join('');
  $('#chk').innerHTML = [['LoI', 'Level of information'], ['LoD', 'Level of detail'], ['Carbon', 'Carbon data']].map(([a, b]) => `<div class="check" style="grid-template-columns:1fr auto 120px;padding:15px 0"><div><b style="font-size:18px">${a}</b><span>${b}</span></div><span class="chip"></span><span class="btn-app line"></span></div>`).join('');
  $('#d-hist').innerHTML = `<svg class="abs" width="750" height="584" style="left:0;top:0"><path id="edge" d="M150 120V450" stroke="#9fb3a5" stroke-width="3" fill="none"/></svg>` + [['IR', 'Initial version', 'Post and first signal', 'background:#e3eaf6;color:#30456c;border:2px solid #8fa3c7'], ['1', 'Version 1', 'Two signals added to the arm', ''], ['2', 'Version 2', 'Pedestrian signal and button added', '']].map(([i, a, b, s], k) => `<div class="abs hn" style="left:119px;top:${88 + k * 170}px;display:flex;align-items:center;gap:28px"><div class="node" style="${s}">${i}</div><div><div style="font-size:21px;font-weight:700">${a}</div><div style="color:var(--mute);font-size:17px">${b}</div></div></div>`).join('');
  const TG = 'grid-template-columns:1.3fr 2fr 1.2fr 1.2fr', TASK = [['LoI Validation', 'Traffic Signal Mast Arm'], ['LoD Validation', 'Traffic Signal Mast Arm'], ['Carbon Validation', 'Traffic Signal Mast Arm'], ['LoD Validation', 'Regulatory Sign'], ['Carbon Validation', 'Safety Barrier Terminal'], ['LoI Validation', 'Expansion Bearing'], ['LoD Validation', 'Boxed Abutment']];
  $('#tasks').innerHTML = `<div class="tr th" style="${TG}"><span>Assignment type</span><span>Object</span><span>Assignee</span><span>Task status</span></div>` + TASK.map(([a, b], i) => `<div class="tr" style="${TG}"><span>${a}</span><b>${b}</b><span class="chip" style="justify-self:start">Auditor ${i % 3 + 1}</span><span class="chip st" style="justify-self:start"></span></div>`).join('');

  /* ---------- 3D ---------- */
  const rain = Rain($('#rain')); rain.size(1.5);
  const hero = Viewer.create($('#hero'), { dpr: 1 }), main = Viewer.create($('#cv'), { dpr: 2.4 });
  const off = document.createElement('canvas'); off.style.cssText = 'position:absolute;left:-3000px;top:0;width:365px;height:240px'; document.body.append(off); const mini = Viewer.create(off, { dpr: 2 });
  const AT = [3, 3.1, 0], V1 = [1, 1, 1, 1, 1, 0, 0, 0], NONE = Array(8).fill(0), PED = [0, 0, 0, 0, 0, 1, 0, 0];
  for (const id of ['#ca', '#cb']) { $(id).width = 730; $(id).height = 880; }
  const tall = document.createElement('canvas'); tall.style.cssText = 'position:absolute;left:-3000px;top:0;width:365px;height:440px'; document.body.append(tall); const pair = Viewer.create(tall, { dpr: 2 });

  /* ---------- camera over the interface: time, centre x, centre y, zoom ---------- */
  const F = phone ? [1780, 860] : [1680, 850], S0 = Math.max(F[0] / 1600, F[1] / 810);
  const L = z => 250 + 800 / z; /* centre x that puts the page's left edge on the frame */
  const Z = (desk, hand) => phone ? hand : desk, d1 = Z(1.4, 1.5), m1 = Z(1.2, 1.35), o1 = Z(1.2, 1.45), k1 = Z(1.25, 1.35);
  const CAM = [[3.6, 800, 405, 1], [5, 800, 405, 1], [6.3, L(d1), 300, d1], [7.4, L(d1), 300, d1], [8.3, 1360, 430, Z(1.6, 1.8)], [9.2, 1360, 430, Z(1.6, 1.8)],
    [9.21, 800, 405, 1], [10, 800, 405, 1.02], [11.2, L(m1), 370, m1], [14.7, L(m1), 370, m1], [14.71, 800, 405, 1], [15.8, 800, 405, 1], [17, L(o1), 350, o1], [21, L(o1), 350, o1],
    [21.3, 800, 405, 1], [22.4, 540, 348, Z(1.9, 1.85)], [28.4, 540, 348, Z(1.95, 1.9)], [29.4, 1200, Z(302, 325), Z(1.75, 1.9)], [32.6, 1200, Z(302, 325), Z(1.75, 1.9)], [33.4, 1130, 300, Z(1.45, 1.55)], [35, 1130, 300, Z(1.45, 1.55)],
    [35.8, 1200, Z(440, 462), 1.4], [37.2, 1200, Z(440, 462), 1.4], [38.2, 1200, 458, 1.5], [40, 1200, 458, 1.52], [40.01, 800, 405, 1], [40.8, 800, 405, 1], [42, L(k1), 380, k1], [44, L(k1), 380, k1]];
  const camera = t => { let i = 0; while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++; const a = CAM[i], b = CAM[i + 1], k = io(t, a[0], b[0]); return [1, 2, 3].map(n => lerp(a[n], b[n], k)); };
  const CUR = [[16.4, 700, 560], [17.3, 380, 436], [17.7, 380, 436], [19.4, 640, 420], [20.4, 690, 262], [21, 690, 262], [22.6, 640, 420], [23.3, 784, 212], [23.8, 784, 212], [24.9, 784, 260], [25.2, 784, 260], [28.7, 900, 420], [29.6, 1552, 290], [29.9, 1552, 290], [30.7, 1552, 364], [31, 1552, 364], [31.8, 1552, 438], [32.1, 1552, 438], [33.3, 1510, 107], [33.9, 1510, 107], [35.3, 1080, 164], [36.6, 1080, 164], [37.2, 1230, 164], [38.4, 1230, 164]];
  const CLICKS = [17.5, 20.7, 23.5, 25, 25.7, 26.9, 29.7, 30.8, 31.9, 33.6, 35.35, 37.3];

  window.DURATION = 47;
  window.seek = t => {
    rain.draw(t + 40); $('#rain').style.opacity = lerp(.75, .4, io(t, 3.4, 4.4)) + .35 * io(t, 43.6, 44.4);
    /* title and end card */
    const first = 1 - io(t, 3.3, 3.9), last = io(t, 43.7, 44.6), h = Math.max(first * io(t, 0, .7), last); $('#hero').style.opacity = h;
    if (h > .002) hero.draw('signal', { az: last ? .55 - (t - 43.6) * .06 : -.25 + t * .17, el: .06, at: [2.6, 3.2, 0], zoom: 1.02, night: .25, shadow: 0 });
    show($('#title'), during(t, .5, 3.7), 26 * (1 - out(t, .5, 1.6))); show($('#end'), during(t, 44, 99), 26 * (1 - out(t, 44, 45.2)));
    caps.forEach((c, i) => show(c, during(t, CAPS[i][0], CAPS[i][1]), 20 * (1 - out(t, CAPS[i][0], CAPS[i][0] + .8))));
    /* window and camera */
    const w = out(t, 3.6, 4.7) * (1 - io(t, 43.5, 44.1)); show($('#win'), w, 90 * (1 - out(t, 3.6, 4.9))); if (w < .002) return;
    let [cx, cy, z] = camera(t); const s = z * S0; const x = clamp(F[0] / 2 - cx * s, F[0] - 1600 * s, 0), y = clamp(F[1] / 2 - cy * s, F[1] - 810 * s, 0); $('#ui').style.transform = `translate(${x}px,${y}px) scale(${s})`;
    const page = t < 9.2 ? 0 : t < 14.7 ? 1 : t < 21.1 ? 2 : t < 40 ? 3 : 4, from = [3.6, 9.2, 14.7, 21.1, 40][page];
    ['#p-dash', '#p-mod', '#p-obj', '#p-det', '#p-task'].forEach((q, i) => show($(q), i === page ? out(t, from, from + .5) : 0, 14 * (1 - out(t, from, from + .6)))); $$('#nav div').forEach((d, i) => d.classList.toggle('on', i === [0, 1, 2, 3, 6][page]));

    if (page === 0) {
      const k = out(t, 4.6, 7); $$('#bars u').forEach((u, i) => { const [, a, b] = BARS[i], p = a / b * k; u.firstChild.style.width = Math.max(p * 100, 7) + '%'; u.firstChild.textContent = Math.round(p * 100) + '%'; u.lastChild.textContent = `${Math.round(a * k)}/${b}`; });
      $$('#ovr b').forEach((b, i) => { b.textContent = Math.round(OVR[i][2] * k); }); const q = out(t, 7.2, 8.8); $$('#sig b').forEach((b, i) => { b.textContent = Math.round(SIG[i][1] * q); }); $$('#split i').forEach((b, i) => { b.style.width = SIG[i][1] / 240 * 100 * q + '%'; });
    }
    if (page === 1) {
      let up = 0, run = 0, done = 0, n = 0;
      $$('#files .tr:not(.th)').forEach((r, i) => { const [, a, d, o] = FILES[i], k = clamp((t - a) / d); k >= 1 ? done++ : k > 0 ? run++ : up++; const c = Math.round(o * k); n += c; r.querySelector('.prog i').style.width = k * 100 + '%'; r.querySelector('.n').textContent = c || ''; const p = r.querySelector('.chip'); p.textContent = k >= 1 ? 'Completed' : k > 0 ? 'Processing' : 'Uploaded'; p.className = 'chip ' + (k >= 1 ? 'ok' : k > 0 ? 'blue' : 'warn'); });
      $$('#seg b').forEach((b, i) => { b.textContent = [up, run, done][i]; }); $$('#seg span').forEach((b, i) => b.classList.toggle('on', i === (done === 4 ? 2 : run ? 1 : 0))); $('#objs').textContent = n;
    }
    if (page === 2) {
      const f = io(t, 17.55, 18.3); let slot = 0; $('#count').textContent = f > .5 ? 'Road, 4 objects' : '8 objects';
      $$('.cat')[5].style.background = f > .02 ? '#dcfae0' : ''; $$('.cat')[5].style.fontWeight = f > .02 ? 700 : '';
      cards.forEach((c, i) => {
        const a = [i % 4, i / 4 | 0], b = c.road ? [slot % 4, 0] : a; if (c.road) slot++;
        const k = out(t, 14.9 + i * .06, 15.8 + i * .06), big = i === 0 ? io(t, 20.2, 20.6) : 0;
        c.d.style.transform = `translate(${20 + lerp(a[0], b[0], f) * 254}px,${66 + lerp(a[1], b[1], f) * 280 + 30 * (1 - k)}px)`; c.d.style.opacity = k * (c.road ? 1 : 1 - clamp(f * 2)); c.d.style.borderColor = big > .3 ? '#139e4b' : ''; c.d.style.background = big > .3 ? '#dcfae0' : '';
        if (c.road || f < .55) { mini.draw(c.m, { az: .45 + (t - 15) * .16 * (c.m === 'signal' || c.m === 'sign' ? .5 : 1), el: c.m === 'signal' || c.m === 'sign' ? .1 : .3, zoom: c.m === 'barrier' || c.m === 'kerb' ? 1.25 : 1 }); c.g.clearRect(0, 0, 730, 480); c.g.drawImage(off, 0, 0, 730, 480); }
      });
    }
    if (page === 3) {
      const nt = io(t, 23.5, 24) * (1 - io(t, 28.3, 28.9)), night = t > 23.5 && t < 28.6, rule = t > 25 && t < 28.6;
      $('#d-view').style.background = `linear-gradient(rgb(${[110, 110, 112].map((v, i) => lerp(v, [52, 54, 59][i], nt))}),rgb(${[82, 82, 83].map((v, i) => lerp(v, [29, 31, 35][i], nt))}))`;
      $('#b-day').setAttribute('aria-pressed', !night); $('#b-night').setAttribute('aria-pressed', night); $('#b-rule').setAttribute('aria-pressed', rule);
      const az = t < 25 ? lerp(-.75, .3, io(t, 21.1, 25)) : lerp(.3, .55, io(t, 28.4, 38)); main.draw('signal', { az, el: .12, zoom: 1.2, at: AT, night: nt });
      /* measuring along the arm */
      const A = main.project([.3, 6, .14]), B = main.project([6.1, 6.15, .1]), g = io(t, 25.8, 26.8), m = during(t, 25.7, 28.5, .25), E = [lerp(A[0], B[0], g), lerp(A[1], B[1], g)], sv = $('#msvg'); sv.style.opacity = m;
      const [ln, c1, c2] = sv.children; Object.entries({ x1: A[0], y1: A[1], x2: E[0], y2: E[1] }).forEach(([k, v]) => ln.setAttribute(k, v)); [[c1, A], [c2, E]].forEach(([c, p]) => { c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); });
      const tg = $('#mtag'); tg.style.opacity = m * io(t, 26.7, 27); tg.style.transform = `translate(${(A[0] + B[0]) / 2 - 36}px,${(A[1] + B[1]) / 2 + 52}px)`;
      const c = $('#cur'); c.dataset.a = JSON.stringify([258 + A[0], 138 + A[1], 258 + E[0], 138 + E[1]]);
      /* checks and sign-off */
      const ok = [29.7, 30.8, 31.9].map(q => t > q + .05), signed = t > 33.65, tab = t < 35.4 ? 0 : t < 37.35 ? 1 : 2;
      $$('#chk .check').forEach((r, i) => { r.children[1].textContent = ok[i] ? 'Complete' : 'Pending'; r.children[1].className = 'chip ' + (ok[i] ? 'ok' : 'blue'); r.children[2].textContent = ok[i] ? 'Approved' : 'Approve'; r.children[2].style.cssText = ok[i] ? 'border-color:transparent;background:none;color:#139e4b' : ''; });
      $('#d-sign').style.background = $('#d-sign').style.borderColor = ok[2] && !signed ? '#004204' : '#8fa793'; $('#d-card').classList.toggle('done', signed); $('#d-head').textContent = signed ? 'Signed off' : ok[2] ? 'All checks approved' : 'Awaiting sign-off';
      $('#d-state').textContent = signed ? 'Signed off' : ok[2] ? 'Ready to sign off' : 'Wait for sign off'; $('#d-state').className = 'chip ' + (signed ? 'ok' : 'blue'); $('#d-ver').textContent = signed ? 'V2' : 'V2 · Draft'; $('#d-ver').className = 'chip ' + (signed ? 'ok' : 'warn');
      $$('#d-tabs .tab').forEach((d, i) => d.classList.toggle('on', i === tab)); ['#d-over', '#d-hist', '#d-comp'].forEach((q, i) => show($(q), i === tab ? 1 : 0));
      $$('.hn').forEach((d, i) => { d.style.opacity = out(t, 35.45 + i * .35, 36 + i * .35); }); const e = $('#edge'); e.style.strokeDasharray = 330; e.style.strokeDashoffset = 330 * (1 - io(t, 35.5, 36.5));
      if (tab === 2) [['#ca', V1, NONE], ['#cb', undefined, PED.map(v => v * io(t, 37.9, 38.5))]].forEach(([q, vis, hot]) => { pair.draw('signal', { az: .62 - (t - 37.4) * .09, el: .1, zoom: 2, at: [.35, 2.75, 0], show: vis, hot }); const g = $(q).getContext('2d'); g.clearRect(0, 0, 730, 880); g.drawImage(tall, 0, 0, 730, 880); });
    }
    if (page === 4) $$('#tasks .tr:not(.th)').forEach((r, i) => { const k = out(t, 40.2 + i * .07, 40.9 + i * .07); r.style.opacity = k; const d = i < 3 || t > 41.4 + (i - 3) * .45, p = r.querySelector('.st'); p.textContent = d ? 'Complete' : 'Pending'; p.className = 'chip st ' + (d ? 'ok' : 'blue'); });

    /* cursor */
    let i = 0; while (i < CUR.length - 2 && t > CUR[i + 1][0]) i++;
    const [ta, xa, ya] = CUR[i], [tb, xb, yb] = CUR[i + 1], k = io(t, ta, tb); let X = lerp(xa, xb, k), Y = lerp(ya, yb, k);
    if (t > 25.1 && t < 28.7) { const [ax, ay, bx, by] = JSON.parse($('#cur').dataset.a || '[0,0,0,0]'), j = io(t, 25.1, 25.65), l = io(t, 27, 28.7); X = lerp(lerp(784, t < 25.8 ? ax : bx, j), 900, l); Y = lerp(lerp(260, t < 25.8 ? ay : by, j), 420, l); }
    const press = CLICKS.reduce((v, q) => Math.max(v, 1 - Math.abs(t - q) / .12), 0), c = $('#cur');
    c.style.opacity = during(t, 16.4, 21, .2) + during(t, 22.6, 34.4, .2) + during(t, 35, 38.4, .2); c.style.transform = `translate(${X - 6}px,${Y - 3}px) scale(${(1 - .2 * clamp(press)) * 1.25 / Math.sqrt(z)})`;
  };
  Promise.all([document.fonts.load('600 40px Archivo'), document.fonts.load('600 15px "Public Sans"')]).then(() => document.fonts.ready).then(() => { seek(+new URLSearchParams(location.search).get('t') || 0); window.READY = true; });
})();
