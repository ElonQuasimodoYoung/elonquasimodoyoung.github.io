/* The portrait assembles from its own pixels on load, and comes apart again as the page scrolls.
   A ring of light orbits it, and a scan passes over it now and then. */
window.Portrait = (canvas, img, calm) => {
  if (calm) return null;
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const N = 120;
  let data;
  try {
    const c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, N, N); data = x.getImageData(0, 0, N, N).data;
  } catch (e) { return null; } /* opened straight from disk: the plain photo stays */

  const v = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = (j * N + i) * 4, a = data[k + 3] / 255;
    if (a > .03) v.push((i + .5) / N, (j + .5) / N, data[k] / 255, data[k + 1] / 255, data[k + 2] / 255, a, Math.random(), Math.random());
  }
  const VS = `
  precision highp float; attribute vec2 aP; attribute vec4 aC; attribute vec2 aR;
  uniform vec4 uBox; uniform vec2 uSize; uniform float uForm,uTime,uCell,uFade,uScan; varying vec4 vC;
  void main(){
    float t=clamp(uForm*1.8-(1.-aP.y)*.35-aR.x*.45,0.,1.); t=t*t*(3.-2.*t); float o=1.-t;
    vec2 p=uBox.xy+aP*uBox.zw;
    float an=aR.x*6.283+aP.y*5.+uTime*.25;
    p+=o*uBox.z*vec2(cos(an)*.8*aR.y-.1*o,sin(an)*.5*aR.y-1.1*o*(.3+aR.x));
    float b=exp(-pow((aP.y-uScan)/.045,2.));
    p+=b*uBox.z*vec2((aR.x-.5)*.05,-.012-.05*aR.y*aR.y);
    gl_Position=vec4(p/uSize*2.-1.,0.,1.); gl_Position.y*=-1.;
    gl_PointSize=mix(max(1.5,uCell*.42),uCell,t);
    float lum=dot(aC.rgb,vec3(.3,.6,.1));
    vec3 c=mix(mix(vec3(.49,.67,1.),vec3(.92,.95,1.),step(.72,aR.y)),aC.rgb,t);
    vC=vec4(mix(c,vec3(.55,1.,.7)*(.35+lum),b*.8),aC.a*mix(.25+lum,1.,t)*smoothstep(0.,.12,uForm)*max(uFade,b));
  }`;
  const FS = `precision mediump float; varying vec4 vC; void main(){gl_FragColor=vec4(vC.rgb*vC.a,vC.a);}`;
  /* the ring: small lights on wide orbits, hidden where they pass behind the photo */
  const RS = `
  precision highp float; attribute vec4 aO; uniform vec4 uBox; uniform vec2 uSize,uTilt; uniform float uTime,uForm,uDpr; varying vec4 vC;
  void main(){
    float r=mix(.74,1.06,aO.y),a=aO.x*6.2832+uTime*.16/pow(r,1.5)+(1.-uForm)*2.5*aO.z; r*=1.+(1.-uForm)*(.4+aO.z);
    vec3 p=vec3(cos(a)*r,(aO.w-.5)*.03,sin(a)*r);
    float e=.3+uTilt.y,l=-.2+uTilt.x; p=vec3(p.x,p.y*cos(e)+p.z*sin(e),p.z*cos(e)-p.y*sin(e)); p.xy=vec2(p.x*cos(l)-p.y*sin(l),p.x*sin(l)+p.y*cos(l));
    vec2 c=uBox.xy+uBox.zw*.5+p.xy*uBox.z,in2=abs(p.xy);
    float near=smoothstep(-1.,1.,p.z),hid=p.z<0.&&max(in2.x,in2.y)<.5?1.-uForm:1.;
    gl_Position=vec4(c/uSize*2.-1.,0.,1.); gl_Position.y*=-1.;
    float big=step(.965,aO.w); gl_PointSize=uDpr*mix(1.3,2.5,near)*(1.+big*1.2);
    float lane=.35+.65*pow(.5+.5*sin(aO.y*38.),2.);
    vC=vec4(mix(vec3(.36,.55,1.),vec3(.62,1.,.74),smoothstep(.45,1.,aO.z)),(.22+.6*near+big*.4)*lane*hid*smoothstep(0.,.5,uForm));
  }`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const DOT = `precision mediump float; varying vec4 vC; void main(){float a=vC.a*(1.-smoothstep(.3,.5,length(gl_PointCoord-.5)));gl_FragColor=vec4(vC.rgb*a,a);}`;
  const link = (vs, fs, names, data, layout, stride, uniforms) => {
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    names.forEach((n, i) => gl.bindAttribLocation(pr, i, n)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    const buf = gl.createBuffer(), U = {}; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    uniforms.forEach(n => { U[n] = gl.getUniformLocation(pr, n); });
    return { U, count: data.length * 4 / stride, use() { gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, buf); for (let i = 0; i < 3; i++) i < layout.length ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); layout.forEach(([n, o], i) => gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, o)); } };
  };
  const face = link(VS, FS, ['aP', 'aC', 'aR'], v, [[2, 0], [4, 8], [2, 24]], 32, ['uBox', 'uSize', 'uForm', 'uTime', 'uCell', 'uFade', 'uScan']);
  const ring = link(RS, DOT, ['aO'], Array.from({ length: 4 * (innerWidth < 821 ? 1500 : 3200) }, Math.random), [[4, 0]], 16, ['uBox', 'uSize', 'uTilt', 'uTime', 'uForm', 'uDpr']);
  if (!face || !ring) return null;
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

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
    /* form 0 = scattered, 1 = photo; scan runs 0 to 1 down the photo */
    draw(form, time, { scan = -1, tilt = [0, 0] } = {}) {
      if (lost) return;
      const photo = form > .995 ? 1 : Math.max(0, (form - .93) / .065);
      img.style.opacity = Math.min(1, photo * 2);
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (photo < 1 || scan > -.2) {
        const U = face.U; face.use(); gl.uniform4f(U.uBox, box[0], box[1], box[2], box[3]); gl.uniform2f(U.uSize, box[4], box[5]);
        gl.uniform1f(U.uForm, form); gl.uniform1f(U.uTime, time); gl.uniform1f(U.uCell, box[2] / N * dpr * 1.04); gl.uniform1f(U.uFade, 1 - photo); gl.uniform1f(U.uScan, scan);
        gl.drawArrays(gl.POINTS, 0, face.count);
      }
      const R = ring.U; ring.use(); gl.uniform4f(R.uBox, box[0], box[1], box[2], box[3]); gl.uniform2f(R.uSize, box[4], box[5]); gl.uniform2f(R.uTilt, tilt[0], tilt[1]);
      gl.uniform1f(R.uTime, time); gl.uniform1f(R.uForm, form); gl.uniform1f(R.uDpr, dpr); gl.drawArrays(gl.POINTS, 0, ring.count);
    }
  };
};
