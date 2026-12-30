/* The portrait assembles from its own pixels on load, and comes apart again as the page scrolls. */
window.Portrait = (canvas, img, calm) => {
  if (calm) return null;
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const N = innerWidth < 820 ? 130 : 200;
  let data;
  try {
    const c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, N, N); data = x.getImageData(0, 0, N, N).data;
  } catch (e) { return null; } /* opened straight from disk: the plain photo stays */

  const v = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = (j * N + i) * 4, a = data[k + 3] / 255 * Math.min(1, (1 - (j + .5) / N) / .16);
    if (a > .03) v.push((i + .5) / N, (j + .5) / N, data[k] / 255, data[k + 1] / 255, data[k + 2] / 255, a, Math.random(), Math.random());
  }
  const VS = `
  precision highp float; attribute vec2 aP; attribute vec4 aC; attribute vec2 aR;
  uniform vec4 uBox; uniform vec2 uSize; uniform float uForm,uTime,uCell; varying vec4 vC;
  void main(){
    float t=clamp(uForm*1.8-(1.-aP.y)*.35-aR.x*.45,0.,1.); t=t*t*(3.-2.*t); float o=1.-t;
    vec2 p=uBox.xy+aP*uBox.zw;
    float an=aR.x*6.283+aP.y*5.+uTime*.25;
    p+=o*uBox.z*vec2(cos(an)*.34*aR.y-.22*o,sin(an)*.26*aR.y-.30*o);
    gl_Position=vec4(p/uSize*2.-1.,0.,1.); gl_Position.y*=-1.;
    gl_PointSize=mix(max(1.5,uCell*.42),uCell,t);
    float lum=dot(aC.rgb,vec3(.3,.6,.1));
    vC=vec4(mix(mix(vec3(.80,.66,.38),vec3(.49,.67,1.),step(.72,aR.y)),aC.rgb,t),aC.a*mix(.25+lum,1.,t)*smoothstep(0.,.12,uForm));
  }`;
  const FS = `precision mediump float; varying vec4 vC; void main(){gl_FragColor=vec4(vC.rgb*vC.a,vC.a);}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  ['aP', 'aC', 'aR'].forEach((n, i) => gl.bindAttribLocation(pr, i, n)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  [[2, 0], [4, 8], [2, 24]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const U = {}; for (const n of ['uBox', 'uSize', 'uForm', 'uTime', 'uCell']) U[n] = gl.getUniformLocation(pr, n);

  let box, dpr;
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    const c = canvas.getBoundingClientRect(), f = img.getBoundingClientRect();
    canvas.width = c.width * dpr; canvas.height = c.height * dpr;
    box = [f.left - c.left, f.top - c.top, f.width, f.height, c.width, c.height];
  };
  size();
  let lost = false; canvas.addEventListener('webglcontextlost', () => { lost = true; img.style.opacity = 1; canvas.style.opacity = 0; });
  return {
    size,
    /* form 0 = scattered, 1 = photo */
    draw(form, time) {
      if (lost) return;
      const photo = form > .995 ? 1 : Math.max(0, (form - .93) / .065);
      img.style.opacity = Math.min(1, photo * 2); canvas.style.opacity = Math.max(0, 1 - photo);
      if (photo >= 1) return;
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(U.uBox, box[0], box[1], box[2], box[3]); gl.uniform2f(U.uSize, box[4], box[5]);
      gl.uniform1f(U.uForm, form); gl.uniform1f(U.uTime, time); gl.uniform1f(U.uCell, box[2] / N * dpr * 1.04);
      gl.drawArrays(gl.POINTS, 0, v.length / 8);
    }
  };
};
