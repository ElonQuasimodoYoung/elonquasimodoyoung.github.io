/* Code rain: every column streams a real line of code from the kind of work on this page. */
window.Rain = canvas => {
  const LINES = ['const model = await loadIfc(file)', '<ModelViewer src={glb} />', 'IFCBRIDGE IFCPIER IFCDECK', 'Ss_20_10_30_84', 'useStore(s => s.selection)', 'app.MapGet("/objects/{id}")', 'yolo.predict(frame)', 'git commit -m "sign-off"', 'type Role = "admin" | "auditor"', 'db.objects.find({ lod: 300 })', 'React.lazy(() => import("./Viewer"))', 'await n8n.run(workflow)', 'export const Library = () => {', 'gl.drawArrays(gl.POINTS, 0, n)', 'aws s3 sync dist s3://app', 'if (step.approved) next()', 'npm run build', 'SELECT * FROM versions'];
  const g = canvas.getContext('2d'), rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  let W = 0, H = 0, F = 15, CW = 20, RH = 19;
  const size = (scale = 1) => {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth; H = canvas.clientHeight; F = 15 * scale; CW = 21 * scale; RH = 19 * scale;
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0);
  };
  const draw = t => {
    g.clearRect(0, 0, W, H); g.font = `500 ${F}px ui-monospace, "Cascadia Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const rows = Math.ceil(H / RH), cols = Math.ceil(W / CW);
    for (let c = 0; c < cols; c++) {
      const trail = 12 + Math.floor(rnd(c) * 18), gap = Math.floor(rnd(c + 50) * 22), loop = rows + trail + gap;
      const run = t * (5 + rnd(c + 99) * 9) + rnd(c + 7) * loop, head = Math.floor(run % loop), line = LINES[Math.floor(rnd(c + 31 + Math.floor(run / loop)) * LINES.length)];
      for (let k = 0; k < trail; k++) {
        const r = head - k; if (r < 0 || r >= rows) continue;
        const ch = line[r % (line.length + 3)]; if (!ch || ch === ' ') continue;
        g.globalAlpha = k === 0 ? 1 : (1 - k / trail) ** 1.5 * .72; g.fillStyle = k === 0 ? '#eaf1ff' : k < 3 ? '#a9c6ff' : '#5f8df0';
        g.fillText(ch, c * CW + CW / 2, r * RH + RH / 2);
      }
    }
    g.globalAlpha = 1;
  };
  return { size, draw };
};
