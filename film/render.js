/* Renders the film to PNG or JPEG frames.
   node film/render.js <url> <out dir> <fps> <worker> <workers> [comma-separated seconds for stills]
   Then: ffmpeg -framerate 30 -i out/%05d.jpg -c:v libx264 -pix_fmt yuv420p bim-library.mp4 */
const { chromium } = require('playwright');
(async () => {
  const [url, out, fps, w, n, stills] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => { console.error(e.message); process.exit(1); });
  await p.goto(url); await p.waitForFunction('window.READY');
  const shot = async (t, path) => { await p.evaluate(t => new Promise(r => requestAnimationFrame(() => { seek(t); requestAnimationFrame(r); })), t); await p.screenshot({ path, type: 'jpeg', quality: 95 }); };
  if (stills) for (const t of stills.split(',')) await shot(+t, `${out}/s${t.padStart(5, '0')}.jpg`);
  else { const total = Math.round(await p.evaluate('DURATION') * fps); for (let i = +w; i < total; i += +n) await shot(i / fps, `${out}/${String(i).padStart(5, '0')}.jpg`); }
  await b.close();
})();
