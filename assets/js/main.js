(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- navigation and reveals ---------- */
  $('#year').textContent = new Date().getFullYear();
  const nav = $('#nav'), menu = $('#menu');
  const setMenu = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; document.body.style.overflow = open ? 'hidden' : ''; };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('#links a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });
  matchMedia('(min-width:821px)').addEventListener('change', () => setMenu(false));

  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.band > h2, .project, .bio, .skills div, .line li, .papers a').forEach(el => { el.classList.add('reveal'); seen.observe(el); });

  const links = new Map($$('#links a').map(a => [a.hash.slice(1), a]));
  const spy = new IntersectionObserver(es => es.forEach(e => { const a = links.get(e.target.id); if (a) e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }), { rootMargin: '-45% 0px -54% 0px' });
  $$('main > section[id]').forEach(s => spy.observe(s));

  const line = $('#line');
  const onScroll = () => {
    nav.classList.toggle('scrolled', scrollY > innerHeight * .5);
    if (!calm) { const r = line.getBoundingClientRect(); line.style.setProperty('--p', clamp((innerHeight * .72 - r.top) / r.height)); }
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* run each animation only while it is on screen */
  const jobs = [];
  const onScreen = (el, draw) => { const j = { draw, on: false }; new IntersectionObserver(([e]) => { j.on = e.isIntersecting; }, { rootMargin: '80px' }).observe(el); jobs.push(j); return j; };
  let last = performance.now();
  const loop = ms => { const dt = Math.min(.05, (ms - last) / 1000); last = ms; if (!document.hidden) for (const j of jobs) if (j.on) j.draw(ms / 1000, dt); requestAnimationFrame(loop); };
  const resizers = [];
  addEventListener('resize', () => resizers.forEach(f => f()));

  /* ---------- portrait ---------- */
  const img = $('#portrait');
  const startFace = () => {
    const face = window.Portrait && Portrait($('#dust'), img, calm);
    if (!face) return;
    let t0 = 0, form = 0;
    resizers.push(face.size);
    onScreen($('#top'), (t, dt) => {
      t0 = t0 || t;
      const leave = clamp((scrollY / $('#top').offsetHeight - .18) / .62);
      const goal = Math.min(clamp((t - t0) / 2.4), 1 - leave);
      form = t - t0 < 2.4 ? goal : lerp(form, goal, 1 - Math.exp(-dt * 10));
      if (Math.abs(form - goal) < .01) form = goal; /* settle on the sharp photo */
      face.draw(form, t);
    });
  };
  img.complete && img.naturalWidth ? startFace() : img.addEventListener('load', startFace, { once: true });

  /* ---------- bridge scenes ---------- */
  const P = window.Bridge ? Bridge.PART : {};
  const scene = (id, hz) => { try { const b = window.Bridge && Bridge.create($('canvas', $(id))); if (b) resizers.push(b.resize); return b; } catch (e) { console.warn('3D view unavailable:', e.message); return null; } };
  const el = (host, cls, text) => { const d = document.createElement('div'); d.className = cls; if (cls.startsWith('box')) { const b = document.createElement('b'); b.textContent = text; d.append(b); } else d.textContent = text; host.append(d); return d; };
  const orbit = (b, az, elv, w, at, shift = [0, 0], fov = .62) => { const [W, H] = b.size, d = Math.max(w / (2 * Math.tan(fov / 2) * (W / H)), 90); return { eye: [at[0] + d * Math.sin(az) * Math.cos(elv), at[1] + d * Math.sin(elv), at[2] + d * Math.cos(az) * Math.cos(elv)], at, shift, fov }; };
  const base = { form: 1, explode: 0, build: 1, scan: 999, wire: .45, hot: 0, hotPart: P.hanger, ptr: [9, 9] };

  const bim = scene('#bim');
  if (bim) {
    const host = $('#bim'), over = $('.over', host), cv = $('canvas', host), hint = $('.hint', host);
    const tags = [['Arch', [0, 38, 6], P.arch, 'parts'], ['Hangers', [17.8, 18, 6], P.hanger, 'parts'], ['Deck', [-24, 9, 7.4], P.deck, 'parts'], ['Pylons', [55, 27, 10], P.pylon, 'parts'], ['Issue: hangers', [0, 25, 6], P.hanger, 'issue']]
      .map(([t, at, part, when]) => ({ el: el(over, when === 'issue' ? 'tag hot' : 'tag', t), at, part, when }));
    let view = 'whole', az = .5, elv = .14, vaz = 0, drag = null, idle = 0, s = { explode: 0, hot: 0, w: 150 }, born = 0;
    $$('.views button', host).forEach(b => b.addEventListener('click', () => { view = b.dataset.view; $$('.views button', host).forEach(o => o.setAttribute('aria-pressed', o === b)); }));
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); hint.style.opacity = 0; });
    cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; az -= dx * .006; vaz = -dx * .006 * 60; if (e.pointerType === 'mouse') elv = clamp(elv + dy * .004, .03, 1.1); });
    const end = () => { drag = null; idle = 0; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    onScreen(host, (t, dt) => {
      born = born || t; idle += dt;
      if (!drag) { az += vaz * dt; vaz *= Math.exp(-dt * 3); if (!calm && idle > 1.5) az += dt * .07; }
      const k = calm ? 1 : 1 - Math.exp(-dt * 5), [W, H] = bim.size, tall = W / H < 1.3;
      s.explode = lerp(s.explode, view === 'parts' ? 1 : 0, k); s.hot = lerp(s.hot, view === 'issue' ? 1 : 0, k);
      s.w = lerp(s.w, (view === 'parts' ? 215 : view === 'issue' ? 135 : 160) * (tall ? .78 : 1), k);
      bim.draw({ ...base, ...orbit(bim, az, elv, s.w, [0, 13 + 5 * s.explode, 0], [0, tall ? .1 : .04]), ...{ explode: s.explode, hot: s.hot }, form: calm ? 1 : clamp((t - born) / 2.2), time: calm ? 9 : t, scan: calm || view !== 'whole' ? 999 : ((t - born) * 30 % 380) - 110 });
      for (const g of tags) {
        const on = view === g.when && (view === 'parts' ? s.explode > .8 : s.hot > .6); g.el.classList.toggle('show', on); if (!on) continue;
        const [x, y] = bim.project(g.at, g.part), w = g.w || (g.w = g.el.offsetWidth);
        g.el.style.transform = `translate(${clamp(x - w / 2, 8, W - w - 8)}px,${clamp(y - 36, 8, H - 100)}px)`;
      }
    });
  }

  const yolo = scene('#yolo');
  if (yolo) {
    const host = $('#yolo'), over = $('.over', host);
    const finds = [['box low', 'pylon', P.pylon, .12, q => q[0] < 0], ['box low', 'pylon', P.pylon, .12, q => q[0] > 0], ['box', 'arch', P.arch, .34], ['box', 'deck', P.deck, .86, q => Math.abs(q[0]) < 50]]
      .map(([c, t, part, from, test]) => ({ el: el(over, c, t), part, from, test }));
    let clock = 0;
    onScreen(host, (t, dt) => {
      clock = (clock + dt) % 15;
      const build = calm ? 1 : clamp(clock / 10.5 + .08), fade = calm ? 1 : clamp((15 - clock) / .8), [W] = yolo.size;
      yolo.draw({ ...base, ...orbit(yolo, calm ? .22 : .32 - build * .14, .1, 150, [0, 13, 0], [0, .06]), build: build * (fade > 0 ? 1 : 0), time: calm ? 9 : t, wire: .5 * fade });
      for (const f of finds) {
        const b = build > f.from && fade === 1 ? yolo.bounds(f.part, build, f.test) : null; f.el.classList.toggle('show', !!b); if (!b) continue;
        const x = Math.max(5, b[0] - 5), r = Math.min(W - 5, b[2] + 5);
        f.el.style.transform = `translate(${x}px,${b[1] - 5}px)`; f.el.style.width = r - x + 'px'; f.el.style.height = b[3] - b[1] + 10 + 'px';
      }
    });
  }

  /* ---------- device dashboard: signal lines without figures ---------- */
  const iot = $('#iot'), g = iot.getContext('2d');
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 2); iot.width = iot.clientWidth * d; iot.height = iot.clientHeight * d; g.setTransform(d, 0, 0, d, 0, 0); };
  fit(); resizers.push(fit);
  const wave = (i, x) => Math.sin(x * (.021 + i * .006) + i * 2) * .5 + Math.sin(x * (.057 - i * .008) + i) * .3 + Math.sin(x * .13 + i * 4) * .12;
  onScreen(iot, t => {
    const W = iot.clientWidth, H = iot.clientHeight, T = calm ? 40 : t * 42, rows = 4, h = H / (rows + .6), x0 = W * .13, x1 = W * .87;
    g.clearRect(0, 0, W, H); g.lineWidth = 2; g.lineJoin = 'round';
    for (let i = 0; i < rows; i++) {
      const y = h * (i + .8), hot = i === 1;
      g.fillStyle = hot ? '#7da9ff' : '#c6bda3'; g.beginPath(); g.arc(W * .07, y, 5, 0, 7); g.fill();
      if (!calm) { const k = (t * .6 + i * .27) % 1; g.strokeStyle = `rgba(198,189,163,${.5 * (1 - k)})`; g.beginPath(); g.arc(W * .07, y, 5 + k * 13, 0, 7); g.stroke(); }
      g.strokeStyle = hot ? '#7da9ff' : 'rgba(245,241,230,.5)'; g.beginPath();
      for (let x = x0; x <= x1; x += 3) g.lineTo(x, y - wave(i, x + T) * h * .42);
      g.stroke();
      g.fillStyle = hot ? '#7da9ff' : '#f5f1e6'; g.beginPath(); g.arc(x1, y - wave(i, x1 + T) * h * .42, 4, 0, 7); g.fill();
    }
  });

  requestAnimationFrame(loop);
})();
