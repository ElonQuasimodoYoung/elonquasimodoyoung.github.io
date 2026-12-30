/* Code rain: every column streams a real line of code from the kind of work on this page. */
window.Rain = canvas => {
  const LINES = ['const model = await loadIfc(file)', '<ModelViewer src={glb} />', 'IFCBRIDGE IFCPIER IFCDECK', 'graph.addNode("review", check)', 'kubectl rollout status deploy/api', 'app.MapGet("/objects/{id}")', 'agent.run(task, { tools })', 'git commit -m "sign-off"', 'type Role = "admin" | "auditor"', 'db.objects.find({ lod: 300 })', 'React.lazy(() => import("./Viewer"))', 'docker compose up --build', 'export const Library = () => {', 'gl.drawArrays(gl.POINTS, 0, n)', 'aws s3 sync dist s3://app', 'if (step.approved) next()', 'npm run build', 'SELECT * FROM versions'];
  const g = canvas.getContext('2d'), rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  let W = 0, H = 0, F = 15, CW = 20, RH = 19;
  const size = (scale = 1) => {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth; H = canvas.clientHeight; F = 15 * scale; CW = 21 * scale; RH = 19 * scale;
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0);
  };
  /* dim quiets the whole field; the code stays brighter around a point */
  const draw = (t, dim = 1, near) => {
    g.clearRect(0, 0, W, H); g.font = `500 ${F}px ui-monospace, "Cascadia Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const rows = Math.ceil(H / RH), cols = Math.ceil(W / CW);
    for (let c = 0; c < cols; c++) {
      const trail = 12 + Math.floor(rnd(c) * 18), gap = Math.floor(rnd(c + 50) * 22), loop = rows + trail + gap;
      const run = t * (5 + rnd(c + 99) * 9) + rnd(c + 7) * loop, head = Math.floor(run % loop), line = LINES[Math.floor(rnd(c + 31 + Math.floor(run / loop)) * LINES.length)];
      for (let k = 0; k < trail; k++) {
        const r = head - k; if (r < 0 || r >= rows) continue;
        const ch = line[r % (line.length + 3)]; if (!ch || ch === ' ') continue;
        let a = dim; if (near) { const dx = c * CW - near[0], dy = r * RH - near[1], q = dx * dx + dy * dy; if (q < 48400) a += (Math.max(.62, dim) - dim) * (1 - q / 48400); }
        g.globalAlpha = a * (k === 0 ? 1 : (1 - k / trail) ** 1.2 * .85); g.fillStyle = k === 0 ? '#e9fff0' : k < 3 ? '#9dffba' : '#3be477';
        g.fillText(ch, c * CW + CW / 2, r * RH + RH / 2);
      }
    }
    g.globalAlpha = 1;
  };
  return { size, draw };
};
