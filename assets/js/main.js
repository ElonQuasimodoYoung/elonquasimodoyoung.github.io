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
  $$('.band > h2, .intro-row, .film, .tour, .info > div, .bio, .skills li, .reach li, .line li, .papers a, .hobby > div, .lifts li, .payoff').forEach(el => { el.classList.add('reveal'); seen.observe(el); });

  $$('.skills ul').forEach(u => $$('li', u).forEach((li, i) => li.style.setProperty('--n', i)));

  const links = new Map($$('#links a').map(a => [a.hash.slice(1), a]));
  const spy = new IntersectionObserver(es => es.forEach(e => { const a = links.get(e.target.id); if (a) e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }), { rootMargin: '-45% 0px -54% 0px' });
  $$('main > section[id]').forEach(s => spy.observe(s));

  const line = $('#line'), jobsAt = $$('li', line), tip = document.createElement('i'); tip.className = 'tip'; tip.setAttribute('aria-hidden', 'true'); if (!calm) line.append(tip);
  const onScroll = () => {
    nav.classList.toggle('scrolled', scrollY > innerHeight * .5);
    nav.style.setProperty('--read', clamp(scrollY / (document.documentElement.scrollHeight - innerHeight)).toFixed(4));
    if (!calm) { const r = line.getBoundingClientRect(), y = innerHeight * .72 - r.top; line.style.setProperty('--p', clamp((y - 14) / (r.height - 54))); jobsAt.forEach(li => li.classList.toggle('dark', y < li.offsetTop + 14)); }
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* one light follows the pointer: panel edges and the code rain react to it */
  const ptr = { x: -999, y: -999, on: false }, root = document.documentElement; let lit = false;
  if (matchMedia('(hover:hover)').matches) {
    addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; if (!lit) { lit = true; requestAnimationFrame(() => { lit = false; root.style.setProperty('--px', ptr.x + 'px'); root.style.setProperty('--py', ptr.y + 'px'); }); } }, { passive: true });
    root.addEventListener('pointerleave', () => { ptr.on = false; ptr.x = ptr.y = -999; root.style.setProperty('--px', '-999px'); });
  }

  /* headings resolve out of code characters */
  const decode = (el, wait = 0) => {
    const full = el.textContent, GLYPHS = '<>/{}[]()=+*#$01', t0 = performance.now() + wait, span = 420 + full.length * 16, done = document.createElement('span'), mid = document.createElement('span'), rest = document.createElement('span');
    el.setAttribute('aria-label', full); mid.className = 'code'; rest.className = 'wait'; el.replaceChildren(done, mid, rest);
    const tick = now => {
      const k = clamp((now - t0) / span), n = Math.floor(k * full.length), m = Math.min(full.length, n + (now < t0 ? 0 : 4));
      if (k >= 1) { el.textContent = full; el.removeAttribute('aria-label'); return; }
      done.textContent = full.slice(0, n); mid.textContent = [...full.slice(n, m)].map(c => c === ' ' ? c : GLYPHS[Math.random() * GLYPHS.length | 0]).join(''); rest.textContent = full.slice(m); requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (!calm) {
    const heads = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { heads.unobserve(e.target); decode(e.target, 120); } }), { rootMargin: '0px 0px -10% 0px' });
    $$('.band h2, .tour > h3, .info h3').forEach(h => heads.observe(h));
    $$('h1 span').forEach((s, i) => decode(s, 250 + i * 220));
  }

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
      const k = Math.max(clamp(1 - y / (H * .9)), clamp((y - end + H * .7) / (H * .7)) * .5);
      if (calm) { rainEl.style.setProperty('--rain', lerp(.2, .95, k).toFixed(3)); return; }
      if (t < next) return; next = t + 1 / 24; rainEl.style.setProperty('--rain', 1); rain.draw(t, lerp(.2, .95, k), ptr.on ? [ptr.x, ptr.y] : null);
    } });
  }

  /* ---------- portrait ---------- */
  const img = $('#portrait');
  const startFace = () => {
    const face = window.Portrait && Portrait($('#dust'), img, calm);
    if (!face) return;
    let t0 = 0, form = 0, tx = 0, ty = 0, scan = 0;
    resizers.push(face.size);
    onScreen($('#top'), (t, dt) => {
      t0 = t0 || t;
      const leave = clamp((scrollY / $('#top').offsetHeight - .18) / .62);
      const goal = Math.min(clamp((t - t0) / 2.4), 1 - leave);
      form = t - t0 < 2.4 ? goal : lerp(form, goal, 1 - Math.exp(-dt * 10));
      if (Math.abs(form - goal) < .01) form = goal; /* settle on the sharp photo */
      /* the ring leans towards the pointer; a scan runs every seven seconds */
      tx = lerp(tx, ptr.on ? (ptr.x / innerWidth - .5) * .22 : 0, 1 - Math.exp(-dt * 3)); ty = lerp(ty, ptr.on ? (ptr.y / innerHeight - .5) * .26 : 0, 1 - Math.exp(-dt * 3));
      scan = form === 1 ? (scan + dt) % 7 : 5.2;
      face.draw(form, t, { scan: scan < 1.7 ? scan / 1.7 * 1.3 - .15 : -1, tilt: [tx, ty] });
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

  /* ---------- 3D tour: one bridge, five steps ---------- */
  const tour = $('#tour'), stage = $('#stage'); let v3 = null;
  try { v3 = window.Viewer && Viewer.create($('canvas', stage)); } catch (e) { console.warn('3D view unavailable:', e.message); }
  if (!v3) tour.classList.add('flat');
  else {
    tour.classList.add('live');
    const cv = v3.canvas, svg = $('svg', stage), rule = $('line', svg), dots = $$('circle', svg), dist = $('#dist'), hint = $('#hint'), tools = $('#tools'), cut = $('#cut'), tagA = $('#tag-a'), tagB = $('#tag-b');
    const items = $$('#steps li'), heads = items.map(li => $('button', li)), touch = matchMedia('(hover:none)').matches, tap = touch ? 'Tap' : 'Click';
    /* name, category, material, size, pieces, level of detail; then how far the part moves when the bridge is pulled apart */
    const PARTS = [
      ['Bored piles', 'Foundations', 'Reinforced concrete', '760 mm wide, 3.0 m long', 18, 'LoD 300', [0, 0, 0]],
      ['Pile caps', 'Foundations', 'Reinforced concrete', '3.4 × 9.4 × 0.8 m', 3, 'LoD 300', [0, 1.5, 0]],
      ['Pier', 'Substructure', 'Reinforced concrete', '4.3 m high', 1, 'LoD 350', [0, 2.7, 0]],
      ['Abutments', 'Substructure', 'Reinforced concrete', '10.0 m wide', 2, 'LoD 350', [3.4, 2.7, 0]],
      ['Bearings', 'Bearings', 'Rubber and steel', '560 × 600 mm', 20, 'LoD 350', [0, 4, 0]],
      ['Girders', 'Superstructure', 'Structural steel', '11.9 m long', 10, 'LoD 350', [.5, 5.2, 0]],
      ['Deck slab', 'Superstructure', 'Reinforced concrete', '32.0 × 10.0 m', 1, 'LoD 350', [0, 7, 0]],
      ['Road surface', 'Pavement', 'Asphalt', '8.6 m wide', 1, 'LoD 300', [0, 8.6, 0]],
      ['Traffic barriers', 'Road safety', 'Concrete and steel rail', '24.0 m long', 2, 'LoD 350', [0, 9.9, 1.6]],
      ['Traffic signal', 'Traffic control', 'Galvanised steel', '6.6 m arm', 1, 'LoD 350', [2.4, 9.9, 0]],
      ['Road sign', 'Traffic control', 'Aluminium', '780 × 980 mm', 1, 'LoD 300', [2.4, 9.9, 0]]
    ], N = PARTS.length, MOVE = [...PARTS.map(p => p[6]), [0, 0, 0]], ONE = Array(N + 1).fill(1), V1 = ONE.map((_, i) => +(i !== 8 && i !== 9)), ADDED = ONE.map((_, i) => +(i === 8 || i === 9));
    const SPANS = { Length: [[-16, 9.6, 5], [16, 9.6, 5]], Width: [[-15.9, 9.62, -5], [-15.9, 9.62, 5]], Girder: [[.2, 8.35, 4.3], [12.1, 8.35, 4.3]] };
    /* camera for each step: turn, tilt, size, look-at height, pulled apart */
    const CAMS = [[-.62, .2, 1, 6.6, 0], [-.7, .16, .8, 10.6, 1], [-.58, .2, .92, 8.6, .5], [-.5, .24, 1.04, 6.8, 0], [-.62, .26, 1.04, 7, 0]];
    const hot = ONE.map(() => 0), now = { zoom: 1, y: 8, apart: 1, ghost: 0, wipe: 0 };
    let step = 0, az = -1.25, el = .3, vaz = 0, swing = 0, phase = 0, idle = 9, drag = null, fly = 1, met = false, scan = -19;
    let size = 1, apart = 0, part = -1, over = -1, ends = [], span = '', split = .5;
    resizers.push(v3.resize);

    const say = () => { hint.textContent = step === 2 ? `${tap} a part to see its data` : step === 3 ? (ends.length === 1 ? `${tap} the second point` : `${tap} any two points to measure`) : 'Drag to turn'; stage.classList.toggle('aim', step === 3); };
    const setPart = p => {
      part = p; const d = PARTS[p], out = $('output', tools); if (out) out.textContent = d[0];
      $('#data').replaceChildren(...[['Object', d[0]], ['Category', d[1]], ['Material', d[2]], ['Size', d[3]], ['Pieces', d[4]], ['Level of detail', d[5]]].map(([k, v]) => { const r = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; r.append(a, b); return r; }));
    };
    const measure = n => { span = n; ends = SPANS[n] || []; $$('button', tools).forEach(b => b.setAttribute('aria-pressed', b.textContent === n)); say(); };
    const slider = (label, value, set) => { tools.innerHTML = `<label>${label}<input type="range" min="0" max="100" value="${Math.round(value * 100)}"></label>`; $('input', tools).addEventListener('input', e => { set(e.target.value / 100); idle = 0; }); };
    const TOOLS = [
      () => slider('Zoom', .25, x => { size = .8 + x * 1.6; }),
      () => slider('Pull apart', 1, x => { apart = x; }),
      () => { tools.innerHTML = '<button type="button" aria-label="Previous part">←</button><output></output><button type="button" aria-label="Next part">→</button>'; $$('button', tools).forEach((b, i) => b.addEventListener('click', () => setPart((part + (i ? 1 : N - 1)) % N))); setPart(part < 0 ? 5 : part); },
      () => { tools.innerHTML = Object.keys(SPANS).map(n => `<button type="button">${n}</button>`).join(''); $$('button', tools).forEach(b => b.addEventListener('click', () => measure(b.textContent))); measure('Length'); },
      () => slider('Compare', .5, x => { split = x; })
    ];
    const go = n => {
      step = n; items.forEach((li, i) => { li.classList.toggle('on', i === n); heads[i].setAttribute('aria-expanded', i === n); });
      ends = []; span = ''; over = -1; size = 1.2; split = .5; apart = CAMS[n][4]; scan = n || calm ? 1e4 : -19; az += swing; swing = vaz = 0; fly = 1; idle = 0; az = CAMS[n][0] + Math.atan2(Math.sin(az - CAMS[n][0]), Math.cos(az - CAMS[n][0]));
      TOOLS[n](); say();
    };
    heads.forEach((b, i) => b.addEventListener('click', () => {
      go(i);
      /* when the view sits above the steps, keep the open step clear of it */
      const r = stage.getBoundingClientRect(), y = items[i].getBoundingClientRect();
      if (y.left < r.right && r.left < y.right && y.top < r.bottom) scrollBy({ top: y.top - r.bottom - 8, behavior: 'instant' });
    }));

    const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => { az += swing; swing = vaz = fly = 0; drag = { x: e.clientX, y: e.clientY, far: 0 }; cv.setPointerCapture(e.pointerId); });
    let wait = 0;
    cv.addEventListener('pointermove', e => {
      if (!drag) { if (step === 2 && e.pointerType === 'mouse' && e.timeStamp > wait) { wait = e.timeStamp + 50; const h = v3.pick(...at(e), 0); over = h ? h.part : -1; cv.style.cursor = h ? 'pointer' : ''; } return; }
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY, far: drag.far + Math.hypot(dx, dy) };
      if (drag.far < 5) return;
      az -= dx * .007; vaz = -dx * .25; if (e.pointerType === 'mouse') el = clamp(el + dy * .005, .03, 1.3);
    });
    cv.addEventListener('pointerleave', () => { over = -1; cv.style.cursor = ''; });
    cv.addEventListener('pointerup', e => {
      if (drag && drag.far < 6 && (step === 2 || step === 3)) {
        const hit = v3.pick(...at(e), e.pointerType === 'mouse' ? 9 : 22);
        if (hit && step === 2) setPart(hit.part);
        if (hit && step === 3) { const first = !span && ends.length === 1 ? ends[0] : null; measure(''); ends = first ? [first, hit.at] : [hit.at]; say(); }
      }
      drag = null; idle = 0;
    });
    cv.addEventListener('pointercancel', () => { drag = null; idle = 0; });
    cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (!k) return; e.preventDefault(); az += swing + k[0]; swing = fly = 0; el = clamp(el + k[1], .03, 1.3); idle = 0; });

    const place = (e, x, y) => { e.style.transform = `translate(${x}px,${y}px)`; };
    onScreen(stage, (t, dt) => {
      if (!met) { const r = stage.getBoundingClientRect(); met = calm || r.top < innerHeight * .6; }
      idle += dt; if (scan < 1e4 && met) { scan += dt * 13; if (scan > 24) scan = 1e4; }
      const c = CAMS[step], [W, H] = v3.size, soft = r => calm ? 1 : 1 - Math.exp(-dt * r), to = (a, b, r = 5) => { const x = lerp(a, b, soft(r)); return Math.abs(x - b) < .0015 ? b : x; };
      if (!drag) {
        if (fly) { az = to(az, c[0], 3.4); el = to(el, c[1], 3.4); if (az === c[0] && el === c[1]) fly = 0; }
        az += vaz * dt; vaz *= Math.exp(-dt * 4);
        if (!calm && step !== 3) { if (idle > 3 && !fly) phase += dt; swing = lerp(swing, .22 * Math.sin(phase * .4), idle > 3 ? soft(2) : 0); }
      }
      now.zoom = to(now.zoom, c[2] * (step === 0 ? size / 1.2 : 1)); now.apart = to(now.apart, apart, 4); now.y = to(now.y, lerp(6.6, c[3], step === 1 ? apart : 1)); now.ghost = to(now.ghost, step === 2 ? .72 : 0);
      if (step === 1) now.zoom = to(now.zoom, lerp(1, c[2], apart));
      ONE.forEach((_, i) => { hot[i] = to(hot[i], step === 2 ? (i === part ? 1 : i === over ? .4 : 0) : 0, 9); });
      const wide = W / H, o = { az: az + swing, el, zoom: now.zoom * (wide < 1.1 ? 1.1 : 1.22), at: [0, now.y, 0], shift: [0, .07], apart: now.apart, move: MOVE, tint: [.2, .42, 1], scan };
      if (step === 4) {
        v3.draw('bridge', { ...o, show: V1, clip: [0, split] });
        v3.draw('bridge', { ...o, hot: ADDED, tint: [.16, .8, .36], clip: [split, 1] });
        place(cut, split * W, 0); place(tagA, Math.min(split * W - tagA.offsetWidth - 14, W), 0); place(tagB, split * W + 14, 0);
      } else v3.draw('bridge', { ...o, hot, ghost: now.ghost, show: ONE });
      cut.classList.toggle('show', step === 4); tagA.classList.toggle('show', step === 4 && split * W > 110); tagB.classList.toggle('show', step === 4 && W - split * W > 110);
      const on = step === 3 && ends.length > 0 && now.apart < .02; svg.classList.toggle('show', on); dist.classList.toggle('show', on && ends.length === 2);
      if (on) {
        const a = v3.project(ends[0]), b = ends[1] ? v3.project(ends[1]) : a;
        [['x1', a[0]], ['y1', a[1]], ['x2', b[0]], ['y2', b[1]]].forEach(([n, v]) => rule.setAttribute(n, v));
        [a, b].forEach((p, i) => { dots[i].setAttribute('cx', p[0]); dots[i].setAttribute('cy', p[1]); });
        if (ends[1]) { dist.textContent = Math.hypot(...ends[0].map((v, i) => v - ends[1][i])).toFixed(2) + ' m'; place(dist, clamp((a[0] + b[0]) / 2 - dist.offsetWidth / 2, 8, W - dist.offsetWidth - 8), clamp((a[1] + b[1]) / 2 - 46, 8, H - 40)); }
      }
    });
    go(0); now.apart = 0;
  }

  requestAnimationFrame(loop);
})();
