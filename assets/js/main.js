(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  const span = (p, a, b) => ease(clamp((p - a) / (b - a)));

  /* ---------- page furniture ---------- */
  $('#year').textContent = new Date().getFullYear();
  const nav = $('#nav'), menu = $('#menu');
  const setMenu = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; document.body.style.overflow = open ? 'hidden' : ''; };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('#links a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });
  matchMedia('(min-width:801px)').addEventListener('change', () => setMenu(false));

  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.reveal').forEach(el => seen.observe(el));

  /* career bar: segment widths follow real months */
  const month = s => { const [y, m] = s.split('-').map(Number); return y * 12 + m; };
  const now = new Date();
  $$('#track i').forEach(i => { i.style.flexGrow = (i.dataset.to ? month(i.dataset.to) : now.getFullYear() * 12 + now.getMonth() + 1) - month(i.dataset.from); });

  /* statement: words light up as they are read */
  const st = $('#statement');
  const words = st.textContent.trim().split(/\s+/).map((w, i) => { const s = document.createElement('span'); s.textContent = w; return s; });
  st.textContent = ''; words.forEach((s, i) => st.append(...(i ? [' ', s] : [s])));

  /* ---------- scroll model ---------- */
  const sections = $$('main > section');
  let boxes = [], VH = innerHeight;
  const measure = () => { VH = innerHeight; boxes = sections.map(el => { const r = el.getBoundingClientRect(); return { el, top: r.top + scrollY, h: r.height, tone: el.dataset.tone, scene: el.dataset.scene, solid: el.classList.contains('solid') }; }); };
  const pinned = id => { const b = boxes.find(b => b.el.dataset.scene === id); return clamp((scrollY - b.top) / Math.max(1, b.h - VH)); };
  const through = el => { const r = el.getBoundingClientRect(); return clamp((VH - r.top) / (VH * .9)); };

  const heroCopy = $('.hero-copy'), portrait = $('.portrait'), track = $('#track');
  const chapters = $$('.chapter').map(el => ({ el, id: el.dataset.scene, ol: $('.steps', el), li: $$('.steps li', el) }));

  function page() {
    const y = scrollY;
    const under = boxes.find(b => y + 36 >= b.top && y + 36 < b.top + b.h) || boxes[0];
    nav.classList.toggle('on-light', under.tone === 'light');
    nav.classList.toggle('on-solid', under.solid && under.tone === 'dark');

    if (y < VH * 2.5) {
      const p = pinned('hero');
      heroCopy.style.opacity = 1 - clamp(p / .35);
      heroCopy.style.transform = calm ? '' : `translateY(${-p * VH * .35}px)`;
      heroCopy.style.visibility = p > .36 ? 'hidden' : '';
    }
    const sr = st.getBoundingClientRect();
    if (sr.top < VH && sr.bottom > 0) {
      const p = calm ? 1 : clamp((VH * .92 - sr.top) / (sr.height + VH * .3)) * (words.length + 6);
      words.forEach((w, i) => w.style.setProperty('--o', lerp(.16, 1, clamp((p - i) / 5))));
    }
    if (!calm) { portrait.style.setProperty('--p', through(portrait)); track.style.setProperty('--p', ease(clamp(through(track) * 1.8))); }
    for (const c of chapters) {
      const p = pinned(c.id), n = c.li.length, at = Math.min(n - 1, Math.floor(p * n));
      c.ol.style.setProperty('--all', p);
      c.li.forEach((li, i) => { li.classList.toggle('on', i === at); li.style.setProperty('--f', clamp(p * n - i)); });
    }
  }

  /* ---------- the bridge ---------- */
  let bridge = null;
  try { bridge = window.Bridge && Bridge.create($('#scene')); } catch (e) { console.warn('3D scene unavailable:', e.message); }

  const overlay = $('#overlay'), P = window.Bridge ? Bridge.PART : {};
  const make = (cls, text) => { const d = document.createElement('div'); d.className = cls; if (cls.startsWith('box')) { const b = document.createElement('b'); b.textContent = text; d.append(b); } else d.textContent = text; overlay.append(d); return d; };
  const tags = [
    { el: make('tag', 'Arch'), at: [0, 38, 6], part: P.arch, when: 'parts' },
    { el: make('tag', 'Hangers'), at: [17.8, 18, 6], part: P.hanger, when: 'parts' },
    { el: make('tag', 'Deck'), at: [-24, 9, 7.4], part: P.deck, when: 'parts' },
    { el: make('tag', 'Pylons'), at: [55, 27, 10], part: P.pylon, when: 'parts' },
    { el: make('tag hot', 'Issue: hangers'), at: [10.7, 21, 6], part: P.hanger, when: 'issue' }
  ];
  const finds = [
    { el: make('box low', 'pylon'), part: P.pylon, test: q => q[0] < 0, from: .12 },
    { el: make('box low', 'pylon'), part: P.pylon, test: q => q[0] > 0, from: .12 },
    { el: make('box', 'arch'), part: P.arch, from: .34 },
    { el: make('box', 'deck'), part: P.deck, test: q => Math.abs(q[0]) < 50, from: .86 }
  ];

  /* camera: orbit around a target, wide enough to show `w` units across */
  function orbit(az, el, w, at, shift = [0, 0], fov = .62) {
    const [W, H] = bridge.size, d = Math.max(w / (2 * Math.tan(fov / 2) * (W / H)), 62);
    return { eye: [at[0] + d * Math.sin(az) * Math.cos(el), at[1] + d * Math.sin(el), at[2] + d * Math.cos(az) * Math.cos(el)], at, shift, fov };
  }
  const mix = (a, b, t) => ({ eye: a.eye.map((v, i) => lerp(v, b.eye[i], t)), at: a.at.map((v, i) => lerp(v, b.at[i], t)), shift: a.shift.map((v, i) => lerp(v, b.shift[i], t)), fov: lerp(a.fov, b.fov, t) });

  const sway = t => calm ? 0 : Math.sin(t * .16) * .05;
  const low = () => bridge.size[1] < 720 ? -.17 : -.06; /* short phones: keep the model clear of the text */
  const scenes = {
    hero(p, t, tall) {
      const start = tall ? orbit(.9 + sway(t), .06, 84, [0, 14, 0], [0, .26]) : orbit(.5 + sway(t), .05, 158, [0, 12, 0], [.08, .17]);
      const gate = { eye: [-88, 15, 0], at: [0, 17, 0], shift: [0, 0], fov: .95 }, inside = { eye: [-30, 14, 0], at: [60, 17, 0], shift: [0, 0], fov: 1.05 };
      const side = { eye: [-120, 24, 44], at: [-10, 14, 0], shift: [0, 0], fov: .8 };
      let c = mix(start, side, span(p, 0, .4)); c = mix(c, gate, span(p, .3, .68)); c = mix(c, inside, span(p, .6, 1));
      return { ...c, wire: lerp(.35, .75, span(p, .2, .7)), scan: calm ? 999 : ((t * 26) % 420) - 120 };
    },
    project(p, t, tall) {
      const w = tall ? 118 : 205, s = tall ? [0, low()] : [.3, -.06], w2 = tall ? 178 : 262;
      const k = [orbit(-.55, .16, w, [0, 13, 0], s), orbit(-.25, .2, w2, [0, 18, 0], s), orbit(.62, .34, w * .92, [0, 12, 0], s), orbit(.92, .13, w * (tall ? .8 : .86), [6, 13, 0], s)];
      let c = mix(k[0], k[1], span(p, .2, .34)); c = mix(c, k[2], span(p, .46, .62)); c = mix(c, k[3], span(p, .72, .86));
      const explode = span(p, .22, .36) * (1 - span(p, .46, .6));
      return { ...c, explode, form: clamp(lerp(.45, 1, p / .12), 0, 1), wire: span(p, .08, .2), scan: p < .24 ? lerp(-110, 130, p / .22) : p > .5 && p < .74 ? lerp(-70, 70, (p - .5) / .24) : 999,
        hot: span(p, .76, .84), hotPart: P.hanger, parts: explode > .7, issue: p > .82 };
    },
    vision(p, t, tall) {
      const s = tall ? [0, low()] : [.34, -.14];
      return { ...mix(orbit(.36, .1, tall ? 140 : 226, [0, 13, 0], s), orbit(.12, .14, tall ? 134 : 214, [0, 13, 0], s), ease(p)), build: lerp(.1, 1, clamp(p / .9)), wire: .55, find: true };
    },
    contact(p, t, tall) { return { ...(tall ? orbit(.95 + sway(t), .06, 92, [0, 13, 0], [0, -.36]) : orbit(-.42 + sway(t), .05, 170, [0, 12, 0], [.3, -.42])), wire: .35 }; }
  };

  const state = { time: 0, form: calm ? 1 : 0, explode: 0, build: 1, scan: 999, wire: 0, hot: 0, hotPart: 4, ptr: [9, 9], eye: [0, 20, 200], at: [0, 12, 0], shift: [0, 0], fov: .62 };
  const ptr = { x: 9, y: 9, px: 0, py: 0 };
  if (matchMedia('(hover:hover)').matches && !calm) addEventListener('pointermove', e => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = 1 - e.clientY / innerHeight * 2; }, { passive: true });

  let active = null, t0 = performance.now(), last = t0;
  function render(ms) {
    const dt = Math.min(.05, (ms - last) / 1000); last = ms; state.time = calm ? 12 : (ms - t0) / 1000;
    const vis = boxes.filter(b => b.scene && b.top < scrollY + VH && b.top + b.h > scrollY);
    if (!vis.length) { active = null; tags.forEach(t => t.el.classList.remove('show')); finds.forEach(f => f.el.classList.remove('show')); return; }
    /* when two scenes are near, the one filling more of the screen wins */
    const fill = b => Math.min(scrollY + VH, b.top + b.h) - Math.max(scrollY, b.top);
    const id = vis.sort((a, b) => fill(b) - fill(a))[0].scene;
    const [W, H] = bridge.size, tall = W / H < .85;
    const goal = { explode: 0, build: 1, wire: .3, hot: 0, scan: 999, form: 1, ...scenes[id](id === 'contact' ? 0 : pinned(id), state.time, tall) };
    if (id === 'hero' && !calm) goal.form = clamp((ms - t0) / 2600);
    const cut = id !== active; active = id;
    const k = cut || calm ? 1 : 1 - Math.exp(-dt * 7);
    for (const n of ['explode', 'build', 'wire', 'hot', 'fov']) state[n] = lerp(state[n], goal[n], k);
    for (const n of ['eye', 'at', 'shift']) state[n] = state[n].map((v, i) => lerp(v, goal[n][i], k));
    state.scan = goal.scan; state.form = goal.form; if (goal.hotPart) state.hotPart = goal.hotPart;
    /* small parallax from the pointer */
    const on = ptr.x < 5; ptr.px = lerp(ptr.px, on ? ptr.x : 0, .05); ptr.py = lerp(ptr.py, on ? ptr.y : 0, .05); state.ptr = [ptr.x, ptr.y];
    bridge.draw({ ...state, eye: [state.eye[0] + ptr.px * 5, state.eye[1] + ptr.py * 2.5, state.eye[2]] });

    for (const g of tags) {
      const show = !!goal[g.when]; g.el.classList.toggle('show', show); if (!show) continue;
      const [x, y] = bridge.project(g.at, g.part), w = g.w || (g.w = g.el.offsetWidth);
      g.el.style.transform = `translate(${clamp(x - w / 2, 10, W - w - 10)}px,${y - 40}px)`;
    }
    for (const f of finds) {
      const b = goal.find && state.build > f.from ? bridge.bounds(f.part, state.build, f.test) : null;
      f.el.classList.toggle('show', !!b); if (!b) continue;
      const x = Math.max(6, b[0] - 6), r = Math.min(W - 6, b[2] + 6);
      f.el.style.transform = `translate(${x}px,${b[1] - 6}px)`; f.el.style.width = r - x + 'px'; f.el.style.height = b[3] - b[1] + 12 + 'px';
    }
  }

  let ticking = false, dirty = true;
  const loop = ms => { if (dirty) { page(); dirty = false; } if (bridge && !document.hidden) render(ms); requestAnimationFrame(loop); };
  const refresh = () => { measure(); dirty = true; };
  addEventListener('scroll', () => { dirty = true; }, { passive: true });
  let width = innerWidth;
  addEventListener('resize', () => { if (bridge && (innerWidth !== width || matchMedia('(hover:hover)').matches || Math.abs(bridge.size[1] - $('#scene').clientHeight) > 2)) { width = innerWidth; bridge.resize(); } refresh(); });
  new ResizeObserver(refresh).observe(document.body);
  measure(); requestAnimationFrame(loop);
})();
