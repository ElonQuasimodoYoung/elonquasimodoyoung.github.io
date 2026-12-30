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
  $$('.band > h2, .intro-row, .film, .scale, .lab, .info > div, .bio, .skills > div, .reach li, .line li, .papers a, .hobby > div, .lifts li, .payoff').forEach(el => { el.classList.add('reveal'); seen.observe(el); });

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

  /* ---------- code rain: strong at the top and bottom of the page, quiet behind the text ---------- */
  const rainEl = $('#rain'), rain = window.Rain && Rain(rainEl);
  if (rain) {
    const paint = () => { rain.size(); rain.draw(calm ? 6 : performance.now() / 1000); };
    let w = innerWidth; paint(); resizers.push(() => { if (innerWidth !== w || matchMedia('(hover:hover)').matches) { w = innerWidth; paint(); } });
    let next = 0;
    jobs.push({ on: true, draw: t => {
      const y = scrollY, H = innerHeight, end = document.documentElement.scrollHeight - H;
      const k = Math.max(clamp(1 - y / (H * .9)), clamp((y - end + H * .7) / (H * .7)));
      rainEl.style.setProperty('--rain', lerp(.2, .95, k).toFixed(3));
      if (calm || t < next) return; next = t + 1 / 24; rain.draw(t);
    } });
  }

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

  /* ---------- film: plays silently while it is on screen ---------- */
  const film = $('#film'); let stopped = false, auto = false;
  film.addEventListener('pause', () => { if (!auto) stopped = true; });
  film.addEventListener('play', () => { stopped = false; });
  if (!calm) new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { if (!stopped) film.play().catch(() => {}); }
    else if (!film.paused) { auto = true; film.pause(); setTimeout(() => { auto = false; }, 100); }
  }, { threshold: .4 }).observe(film);

  /* ---------- sign-off demo ---------- */
  const lab = $('#lab'), view = $('#view'); let v3 = null, two = null;
  try { v3 = window.Viewer && Viewer.create($('canvas', view)); } catch (e) { console.warn('3D view unavailable:', e.message); }
  if (!v3) { $('.try').hidden = true; }
  else {
    const cv = v3.canvas, svg = $('.over svg'), rule = $('line', svg), dots = $$('circle', svg), dist = $('#dist'), help = $('#help');
    const press = (list, on) => list.forEach(b => b.setAttribute('aria-pressed', b === on));
    const touch = matchMedia('(hover:none)').matches, SHOWN = [[1, 1, 1, 0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 0, 0, 0], [1, 1, 1, 1, 1, 1, 0, 0]];
    const els = $$('#els button'), checks = $$('[data-check]', lab), vers = $$('[data-ver]', lab), tabs = $$('[role=tab]', lab), names = els.map(b => b.textContent);
    let az = .42, el = .12, vaz = 0, drag = null, idle = 9, swing = 0, version = 2, part = -1, night = false, measure = false, signed = false, comparing = false;
    let ends = [];
    const s = { night: 0, ghost: 0, hot: Array(8).fill(0), show: [...SHOWN[2]] };
    resizers.push(v3.resize);

    const say = () => {
      help.textContent = !measure ? 'Drag to rotate' : ends.length === 1 ? (touch ? 'Tap the second point' : 'Click the second point') : ends.length ? (touch ? 'Tap to measure again' : 'Click to measure again') : (touch ? 'Tap two points on the object' : 'Click two points on the object');
      view.classList.toggle('aim', measure);
    };
    const status = () => {
      const done = checks.filter(b => b.disabled).length;
      $('#signoff').disabled = signed || done < 3 || version !== 2;
      $('#state').textContent = signed ? 'Signed off' : done === 3 ? 'Ready to sign off' : 'Wait for sign off'; $('#state').className = 'chip ' + (signed ? 'ok' : 'blue');
      $('#ver').textContent = version === 0 ? 'Initial version' : `V${version}` + (version === 2 && !signed ? ' · Draft' : ''); $('#ver').className = 'chip ' + (version === 2 && !signed ? 'warn' : version ? 'ok' : '');
      $('#card').classList.toggle('done', signed); $('#cardhead').textContent = signed ? 'Signed off' : done === 3 ? 'All checks approved' : 'Awaiting sign-off'; $('#again').hidden = !done;
    };
    const setVersion = n => {
      version = n; press(vers, vers[n]); ends = []; if (part >= 0 && !SHOWN[n][part]) setPart(-1);
      els.forEach((b, i) => { b.disabled = !SHOWN[n][i]; }); $('.els h5 i').textContent = SHOWN[n].filter(Boolean).length; setPart(part); say(); status();
    };
    const setPart = p => { part = p; press(els, els[p]); $('#f-el').textContent = p < 0 ? `All ${SHOWN[version].filter(Boolean).length} elements` : names[p]; };

    els.forEach((b, i) => b.addEventListener('click', () => setPart(part === i ? -1 : i)));
    vers.forEach((b, i) => b.addEventListener('click', () => setVersion(i)));
    checks.forEach(b => b.addEventListener('click', () => { b.disabled = true; b.textContent = 'Approved'; const c = b.previousElementSibling; c.textContent = 'Complete'; c.className = 'chip ok'; status(); (checks.find(x => !x.disabled) || $('#signoff')).focus({ preventScroll: true }); }));
    $('#signoff').addEventListener('click', () => { signed = true; status(); });
    $('#again').addEventListener('click', () => { signed = false; checks.forEach(b => { b.disabled = false; b.textContent = 'Approve'; const c = b.previousElementSibling; c.textContent = 'Not started'; c.className = 'chip'; }); status(); checks[0].focus({ preventScroll: true }); });
    const light = n => { night = n; $('#day').setAttribute('aria-pressed', !n); $('#night').setAttribute('aria-pressed', n); view.classList.toggle('dark', n); };
    $('#day').addEventListener('click', () => light(false)); $('#night').addEventListener('click', () => light(true));
    $('#ruler').addEventListener('click', e => { measure = !measure; ends = []; e.currentTarget.setAttribute('aria-pressed', measure); say(); });
    $('#home').addEventListener('click', () => { az = .42; el = .12; vaz = 0; swing = 0; setPart(-1); });
    const open = b => { tabs.forEach(t => { const on = t === b; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; }); comparing = b.id === 't-comp'; if (b.id === 't-over' || comparing) setVersion(2); };
    tabs.forEach((b, i) => { b.addEventListener('click', () => open(b)); b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const n = tabs[(i + d + 3) % 3]; n.focus(); open(n); } }); });

    cv.addEventListener('pointerdown', e => { az += swing; swing = 0; drag = { x: e.clientX, y: e.clientY, far: 0 }; cv.setPointerCapture(e.pointerId); vaz = 0; });
    cv.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY, far: drag.far + Math.hypot(dx, dy) };
      if (drag.far < 5) return;
      az -= dx * .008; vaz = -dx * .3; if (e.pointerType === 'mouse') el = clamp(el + dy * .005, -.05, 1.2);
    });
    cv.addEventListener('pointerup', e => {
      if (drag && drag.far < 6) {
        const r = cv.getBoundingClientRect(), hit = v3.pick(e.clientX - r.left, e.clientY - r.top, e.pointerType === 'mouse' ? 12 : 26);
        if (hit && measure) { ends = ends.length === 1 ? [ends[0], hit.at] : [hit.at]; say(); } else if (!measure) setPart(hit && hit.part !== part ? hit.part : -1);
      }
      drag = null; idle = 0;
    });
    cv.addEventListener('pointercancel', () => { drag = null; idle = 0; });
    cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (!k) return; e.preventDefault(); az += swing + k[0]; swing = 0; el = clamp(el + k[1], -.05, 1.2); idle = 0; });

    let phase = 0;
    onScreen(lab, (t, dt) => {
      idle += dt;
      if (!drag) { az += vaz * dt; vaz *= Math.exp(-dt * 4); if (!calm && idle > 2.5 && !measure) { phase += dt; } swing = lerp(swing, calm || measure || idle <= 2.5 ? swing : .34 * Math.sin(phase * .5), 1 - Math.exp(-dt * 3)); }
      const k = calm ? 1 : 1 - Math.exp(-dt * 8), to = (a, b) => { const x = lerp(a, b, k); return Math.abs(x - b) < .004 ? b : x; };
      s.night = to(s.night, night ? 1 : 0); s.ghost = to(s.ghost, part >= 0 ? 1 : 0); s.hot = s.hot.map((h, i) => to(h, i === part ? 1 : 0));
      const [W, H] = v3.size, tall = W / H < 1.1;
      v3.draw('signal', { az: az + swing, el, zoom: tall ? 1.16 : 1.22, at: [2.95, 3.1, 0], night: s.night, ghost: s.ghost, hot: s.hot, show: SHOWN[version] });
      const on = measure && ends.length > 0; svg.classList.toggle('show', on); dist.classList.toggle('show', on && ends.length === 2);
      if (on) {
        const a = v3.project(ends[0]), b = ends[1] ? v3.project(ends[1]) : a;
        [['x1', a[0]], ['y1', a[1]], ['x2', b[0]], ['y2', b[1]]].forEach(([n, v]) => rule.setAttribute(n, v));
        [a, b].forEach((p, i) => { dots[i].setAttribute('cx', p[0]); dots[i].setAttribute('cy', p[1]); });
        if (ends[1]) { dist.textContent = Math.hypot(...ends[0].map((v, i) => v - ends[1][i])).toFixed(2) + ' m'; dist.style.transform = `translate(${clamp((a[0] + b[0]) / 2 - dist.offsetWidth / 2, 8, W - dist.offsetWidth - 66)}px,${clamp((a[1] + b[1]) / 2 - 44, 8, H - 40)}px)`; }
      }
      if (comparing) {
        if (!two) { const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;left:-9999px;width:10px;height:10px'; c.setAttribute('aria-hidden', 'true'); document.body.append(c); two = Viewer.create(c, { dpr: Math.min(devicePixelRatio || 1, 2) }); }
        const A = $('#c-a'), w = A.clientWidth, h = A.clientHeight;
        if (two.size[0] !== w || two.size[1] !== h) { two.canvas.style.width = w + 'px'; two.canvas.style.height = h + 'px'; two.resize(); }
        [[A, 1], [$('#c-b'), 2]].forEach(([c, n]) => { if (c.width !== two.canvas.width || c.height !== two.canvas.height) { c.width = two.canvas.width; c.height = two.canvas.height; } two.draw('signal', { az: az + swing, el, zoom: 2, at: [.5, 2.75, 0], show: SHOWN[n], hot: [0, 0, 0, 0, 0, n === 2 ? 1 : 0, 0, 0] }); const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(two.canvas, 0, 0); });
      }
    });
    status();
  }

  requestAnimationFrame(loop);
})();
