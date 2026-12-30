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
  $$('.band > h2, .intro-row, .film, .lab, .info > div, .bio, .skills > div, .reach li, .line li, .papers a').forEach(el => { el.classList.add('reveal'); seen.observe(el); });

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

  /* ---------- interactive model ---------- */
  const lab = $('#lab'), P = window.Bridge ? Bridge.PART : {};
  let model = null;
  try { model = window.Bridge && Bridge.create($('canvas', lab)); } catch (e) { console.warn('3D view unavailable:', e.message); }
  if (!model) { $('.try').hidden = true; }
  else {
    resizers.push(model.resize);
    const cv = $('canvas', lab), over = $('.over', lab), svg = $('svg', over), line = $('line', svg), dots = $$('circle', svg), help = $('#help');
    const tag = (text, cls = 'tag') => { const d = document.createElement('div'); d.className = cls; d.textContent = text; over.append(d); return d; };
    const names = { [P.pylon]: 'pylons', [P.pier]: 'piers', [P.arch]: 'arch', [P.hanger]: 'hangers', [P.deck]: 'deck' };
    const parts = [['Arch', [0, 38, 6], P.arch], ['Hangers', [17.8, 18, 6], P.hanger], ['Deck', [-24, 9, 7.4], P.deck], ['Pylons', [55, 27, 10], P.pylon]].map(([t, at, part]) => ({ el: tag(t), at, part }));
    const dist = tag('', 'tag hot'), flag = tag('', 'tag hot');
    const text = {
      whole: 'Drag the model to rotate it.', parts: 'The structure comes apart into the objects a library would hold.',
      measure: 'Click two points on the bridge to measure between them.', versions: 'Follow the model through three design stages: LOD 100, 200 and 300.',
      issue: 'Click any part to report an issue on it.'
    };
    if (matchMedia('(hover:none)').matches) for (const k in text) text[k] = text[k].replace('Click', 'Tap');
    const lods = [.16, .45, 1], wires = [0, .22, .5];
    let view = 'whole', az = .5, el = .14, vaz = 0, drag = null, idle = 0, born = 0, version = 2, night = false;
    let ends = [{ at: [-54.5, 27, 10.4], part: P.pylon }, { at: [54.5, 27, 10.4], part: P.pylon }];
    let issue = { at: [0, 24, 6], part: P.hanger };
    const s = { explode: 0, hot: 0, hotPart: P.hanger, w: 160, detail: 1, wire: .5, night: 0 };

    const say = () => {
      help.textContent = view === 'issue' && !issue ? (text.issue.startsWith('Tap') ? 'Resolved. Tap' : 'Resolved. Click') + ' another part to report a new issue.' : view === 'measure' && ends.length === 1 ? (text.issue.startsWith('Tap') ? 'Now tap the second point.' : 'Now click the second point.') : text[view];
      $('#versions').hidden = view !== 'versions'; $('#resolve').hidden = view !== 'issue' || !issue;
      lab.classList.toggle('aim', view === 'measure' || view === 'issue');
    };
    const press = (list, on) => list.forEach(b => b.setAttribute('aria-pressed', b === on));
    const tabs = $$('[data-view]', lab), vers = $$('[data-v]', lab);
    tabs.forEach(b => b.addEventListener('click', () => {
      view = b.dataset.view; press(tabs, b);
      if (view === 'versions') { version = 0; press(vers, vers[0]); }
      if (view === 'issue' && !issue) issue = { at: [0, 24, 6], part: P.hanger };
      if (view === 'measure' && ends.length < 2) ends = [];
      say();
    }));
    vers.forEach(b => b.addEventListener('click', () => { version = +b.dataset.v; press(vers, b); }));
    $('#light').addEventListener('click', e => { night = !night; e.currentTarget.setAttribute('aria-pressed', night); });
    $('#resolve').addEventListener('click', () => { issue = null; say(); $('[data-view=issue]', lab).focus({ preventScroll: true }); });

    const click = e => {
      if (view !== 'measure' && view !== 'issue') return;
      const r = cv.getBoundingClientRect(), hit = model.pick(e.clientX - r.left, e.clientY - r.top, e.pointerType === 'mouse' ? 36 : 54);
      if (!hit) return;
      if (view === 'issue') issue = hit; else ends = ends.length === 1 ? [ends[0], hit] : [hit];
      say();
    };
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, far: 0 }; cv.setPointerCapture(e.pointerId); vaz = 0; });
    cv.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY, far: drag.far + Math.hypot(dx, dy) };
      if (drag.far < 5) return;
      az -= dx * .006; vaz = -dx * .3; if (e.pointerType === 'mouse') el = clamp(el + dy * .004, .03, 1.1);
    });
    cv.addEventListener('pointerup', e => { if (drag && drag.far < 6) click(e); drag = null; idle = 0; });
    cv.addEventListener('pointercancel', () => { drag = null; idle = 0; });
    cv.addEventListener('keydown', e => {
      const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (!k) return;
      e.preventDefault(); az += k[0]; el = clamp(el + k[1], .03, 1.1); idle = 0;
    });

    const put = (d, [x, y], on, dy = -36) => {
      d.classList.toggle('show', on); if (!on) return;
      const [W, H] = model.size; d.style.transform = `translate(${clamp(x - d.offsetWidth / 2, 8, W - d.offsetWidth - 8)}px,${clamp(y + dy, 8, H - 40)}px)`;
    };
    onScreen(lab, (t, dt) => {
      born = born || t; idle += dt;
      /* it turns slowly by itself, except while someone is aiming at a point */
      if (!drag) { az += vaz * dt; vaz *= Math.exp(-dt * 3); if (!calm && idle > 1.5 && view !== 'measure' && view !== 'issue') az += dt * .07; }
      const k = calm ? 1 : 1 - Math.exp(-dt * 5), [W, H] = model.size, tall = W / H < 1.3;
      if (view === 'issue' && issue && issue.part !== s.hotPart) { s.hotPart = issue.part; s.hot = 0; }
      const goal = { explode: view === 'parts' ? 1 : 0, hot: view === 'issue' && issue ? 1 : 0, night: night ? 1 : 0, detail: view === 'versions' ? lods[version] : 1, wire: view === 'versions' ? wires[version] : .5, w: (view === 'parts' ? 215 : 160) * (tall ? .8 : 1) };
      for (const n in goal) s[n] = lerp(s[n], goal[n], k);
      const at = [0, 13 + 5 * s.explode, 0], d = Math.max(s.w / (2 * Math.tan(.31) * (W / H)), 90), shift = [0, tall ? .04 : 0];
      model.draw({ ...s, eye: [at[0] + d * Math.sin(az) * Math.cos(el), at[1] + d * Math.sin(el), at[2] + d * Math.cos(az) * Math.cos(el)], at, shift, fov: .62, build: 1, ptr: [9, 9],
        form: calm ? 1 : clamp((t - born) / 2.2), time: calm ? 9 : t, scan: calm || view !== 'whole' ? 999 : ((t - born) * 30 % 380) - 110 });

      for (const g of parts) put(g.el, model.project(g.at, g.part), view === 'parts' && s.explode > .8);
      put(flag, issue ? model.project(issue.at, issue.part) : [0, 0], view === 'issue' && !!issue && s.hot > .5);
      if (issue) flag.textContent = 'Issue: ' + (names[issue.part] || 'part');
      const on = view === 'measure' && ends.length > 0 && s.explode < .05; svg.classList.toggle('show', on);
      const a = on ? model.project(ends[0].at, ends[0].part) : [0, 0], b = on && ends[1] ? model.project(ends[1].at, ends[1].part) : a;
      if (on) {
        [['x1', a[0]], ['y1', a[1]], ['x2', b[0]], ['y2', b[1]]].forEach(([n, v]) => line.setAttribute(n, v));
        [a, b].forEach((p, i) => { dots[i].setAttribute('cx', p[0]); dots[i].setAttribute('cy', p[1]); });
        if (ends[1]) dist.textContent = Math.hypot(...ends[0].at.map((v, i) => v - ends[1].at[i])).toFixed(1) + ' m';
      }
      put(dist, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], on && ends.length === 2, -40);
    });
  }

  requestAnimationFrame(loop);
})();
