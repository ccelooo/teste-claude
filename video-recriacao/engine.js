/* Motor mínimo: WebGL (3D) + utilitários de Canvas 2D. Sem bibliotecas. */
'use strict';
const W = 1080, H = 456;               // faixa cinema
const GREEN = '#9dff1f';

/* ---------- matemática ---------- */
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const eout = k => 1 - Math.pow(1 - clamp(k), 3);
const ein = k => Math.pow(clamp(k), 3);
const back = k => { k = clamp(k) - 1; return 1 + k * k * (2.7 * k + 1.7); };
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

const M = {
  id: () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1],
  mul(a, b) { const r = new Array(16); for (let c = 0; c < 4; c++) for (let q = 0; q < 4; q++) r[c*4+q] = a[q]*b[c*4] + a[4+q]*b[c*4+1] + a[8+q]*b[c*4+2] + a[12+q]*b[c*4+3]; return r; },
  t: (x, y, z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1],
  s: (x, y = x, z = x) => [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1],
  rx: a => [1,0,0,0, 0,Math.cos(a),Math.sin(a),0, 0,-Math.sin(a),Math.cos(a),0, 0,0,0,1],
  ry: a => [Math.cos(a),0,-Math.sin(a),0, 0,1,0,0, Math.sin(a),0,Math.cos(a),0, 0,0,0,1],
  rz: a => [Math.cos(a),Math.sin(a),0,0, -Math.sin(a),Math.cos(a),0,0, 0,0,1,0, 0,0,0,1],
  chain(...m) { return m.reduce((a, b) => M.mul(a, b)); },
  persp(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2); return [t/asp,0,0,0, 0,t,0,0, 0,0,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0]; },
  look(e, c, up = [0,1,0]) {
    const sub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
    const nz = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
    const cr = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
    const d = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    const z = nz(sub(e, c)), x = nz(cr(up, z)), y = cr(z, x);
    return [x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -d(x,e),-d(y,e),-d(z,e),1];
  },
  apply(m, p, w = 1) { return [0,1,2].map(i => m[i]*p[0] + m[4+i]*p[1] + m[8+i]*p[2] + m[12+i]*w); },
};

/* ---------- geometria: 11 floats por vértice (pos, normal, uv, cor) ---------- */
function V(out, p, n, uv = [0,0], c = [1,1,1]) { out.push(p[0],p[1],p[2], n[0],n[1],n[2], uv[0],uv[1], c[0],c[1],c[2]); }
function quad(out, a, b, c, d, n, col, uvs = [[0,1],[1,1],[1,0],[0,0]]) {
  V(out,a,n,uvs[0],col); V(out,b,n,uvs[1],col); V(out,c,n,uvs[2],col);
  V(out,a,n,uvs[0],col); V(out,c,n,uvs[2],col); V(out,d,n,uvs[3],col);
}
const Geo = {
  plane(w, h, col) { const o = [], x = w/2, y = h/2; quad(o, [-x,-y,0], [x,-y,0], [x,y,0], [-x,y,0], [0,0,1], col); return o; },
  box(w, h, d, col) {
    const o = [], x = w/2, y = h/2, z = d/2;
    quad(o, [-x,-y,z], [x,-y,z], [x,y,z], [-x,y,z], [0,0,1], col);
    quad(o, [x,-y,-z], [-x,-y,-z], [-x,y,-z], [x,y,-z], [0,0,-1], col);
    quad(o, [x,-y,z], [x,-y,-z], [x,y,-z], [x,y,z], [1,0,0], col);
    quad(o, [-x,-y,-z], [-x,-y,z], [-x,y,z], [-x,y,-z], [-1,0,0], col);
    quad(o, [-x,y,z], [x,y,z], [x,y,-z], [-x,y,-z], [0,1,0], col);
    quad(o, [-x,-y,-z], [x,-y,-z], [x,-y,z], [-x,-y,z], [0,-1,0], col);
    return o;
  },
  /* superfície de revolução no eixo Z: perfil [[raio,z],...] */
  lathe(profile, seg, col, rfn) {
    const o = [];
    for (let i = 0; i + 1 < profile.length; i++) {
      const [r0,z0] = profile[i], [r1,z1] = profile[i+1];
      const dr = r1 - r0, dz = z1 - z0, l = Math.hypot(dr, dz) || 1;
      for (let s = 0; s < seg; s++) {
        const a0 = s/seg*Math.PI*2, a1 = (s+1)/seg*Math.PI*2;
        const f0 = rfn ? rfn(s) : 1;
        const P = (a, r, z) => [Math.cos(a)*r*f0, Math.sin(a)*r*f0, z];
        const N = a => [Math.cos(a)*dz/l, Math.sin(a)*dz/l, -dr/l];
        const u0 = s/seg, u1 = (s+1)/seg, v0 = i/(profile.length-1), v1 = (i+1)/(profile.length-1);
        const A = P(a0,r0,z0), B = P(a1,r0,z0), C = P(a1,r1,z1), D = P(a0,r1,z1);
        V(o,A,N(a0),[u0,v0],col); V(o,B,N(a1),[u1,v0],col); V(o,C,N(a1),[u1,v1],col);
        V(o,A,N(a0),[u0,v0],col); V(o,C,N(a1),[u1,v1],col); V(o,D,N(a0),[u0,v1],col);
      }
    }
    return o;
  },
  ring(ri, ro, d, seg, col) { return Geo.lathe([[ri,-d/2],[ro,-d/2],[ro,d/2],[ri,d/2],[ri,-d/2]], seg, col); },
  cyl(r, d, seg, col) { return Geo.lathe([[0.001,-d/2],[r,-d/2],[r,d/2],[0.001,d/2]], seg, col); },
  gear(r, d, teeth, col) { return Geo.lathe([[r*0.8,-d/2],[r,-d/2],[r,d/2],[r*0.8,d/2]], teeth*4, col, s => (s % 4 < 2 ? 1 : 0.94)); },
  torus(R, r, seg, sg2, col) {
    const o = [];
    const P = (a, b) => [Math.cos(a)*(R + r*Math.cos(b)), Math.sin(a)*(R + r*Math.cos(b)), r*Math.sin(b)];
    const N = (a, b) => [Math.cos(a)*Math.cos(b), Math.sin(a)*Math.cos(b), Math.sin(b)];
    for (let i = 0; i < seg; i++) for (let j = 0; j < sg2; j++) {
      const a0 = i/seg*Math.PI*2, a1 = (i+1)/seg*Math.PI*2, b0 = j/sg2*Math.PI*2, b1 = (j+1)/sg2*Math.PI*2;
      for (const [a,b] of [[a0,b0],[a1,b0],[a1,b1],[a0,b0],[a1,b1],[a0,b1]]) V(o, P(a,b), N(a,b), [a/6.283,b/6.283], col);
    }
    return o;
  },
  sphere(r, seg, col) {
    const o = [];
    const P = (u, v) => { const th = u*Math.PI*2, ph = v*Math.PI; return [Math.sin(ph)*Math.cos(th), Math.cos(ph), Math.sin(ph)*Math.sin(th)]; };
    for (let i = 0; i < seg; i++) for (let j = 0; j < seg/2; j++) {
      const u0 = i/seg, u1 = (i+1)/seg, v0 = j/(seg/2), v1 = (j+1)/(seg/2);
      for (const [u,v] of [[u0,v0],[u1,v1],[u1,v0],[u0,v0],[u0,v1],[u1,v1]]) { const n = P(u,v); V(o, n.map(x => x*r), n, [u,v], col); }
    }
    return o;
  },
  xform(g, m, col) {
    const o = g.slice();
    for (let i = 0; i < o.length; i += 11) {
      const p = M.apply(m, [o[i],o[i+1],o[i+2]]), n = M.apply(m, [o[i+3],o[i+4],o[i+5]], 0), l = Math.hypot(...n) || 1;
      o[i] = p[0]; o[i+1] = p[1]; o[i+2] = p[2]; o[i+3] = n[0]/l; o[i+4] = n[1]/l; o[i+5] = n[2]/l;
      if (col) { o[i+8] = col[0]; o[i+9] = col[1]; o[i+10] = col[2]; }
    }
    return o;
  },
};

/* ---------- WebGL ---------- */
const GL = (() => {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const gl = cv.getContext('webgl', { antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
  const vs = `attribute vec3 p,n,c; attribute vec2 uv; uniform mat4 VP,Mo; varying vec3 vW,vN,vC,vO; varying vec2 vU;
  void main(){ vec4 w=Mo*vec4(p,1.); vW=w.xyz; vO=p; vN=mat3(Mo)*n; vU=uv; vC=c; gl_Position=VP*w; }`;
  const fs = `precision highp float; varying vec3 vW,vN,vC,vO; varying vec2 vU;
  uniform vec4 color; uniform sampler2D tex; uniform float useTex,emis,spec,cut,mode,lit,time;
  uniform vec3 eye,ldir,lcol,amb,fogc; uniform vec2 fog;
  float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
  void main(){
    vec3 n=normalize(vN+1e-6), v=normalize(eye-vW); if(dot(n,v)<0.) n=-n;
    vec4 b=color*vec4(vC,1.);
    if(useTex>.5){ vec4 t=texture2D(tex,vU); b*=vec4(t.rgb/max(t.a,.001),t.a); }
    if(b.a<cut) discard;
    vec3 l=normalize(ldir); float d=max(dot(n,l),0.);
    vec3 col=b.rgb*max(amb+lcol*d,vec3(emis))+spec*pow(max(dot(reflect(-l,n),v),0.),40.);
    float a=b.a;
    if(mode>0.5&&mode<1.5){            /* prédios com janelas */
      vec3 an=abs(vN);
      if(an.y<.5){
        float u=(an.x>.5?vW.z:vW.x); vec2 q=vec2(u/.34,vW.y/.46), cell=floor(q), f=fract(q);
        float in_=step(.18,f.x)*step(f.x,.82)*step(.22,f.y)*step(f.y,.78);
        float r=h(cell+floor(vC.r*91.)+floor((an.x>.5?vW.x:vW.z)*.7));
        float on=step(1.-lit,r);
        vec3 wc=mix(vec3(1.,.78,.5),vec3(.93,.96,1.),step(.6,h(cell*1.7)));
        if(h(cell*3.1)>.985) wc=vec3(.62,1.,.12);
        col=mix(col,mix(vec3(.05,.06,.08),wc*(.75+.5*h(cell*2.3)),on),in_);
      }
    } else if(mode>1.5&&mode<2.5){     /* metal de estúdio */
      vec3 r=reflect(-v,n);
      float s=.12+.5*smoothstep(-.3,.9,r.y)+.7*smoothstep(.06,0.,abs(r.x-.45))+.45*smoothstep(.1,0.,abs(r.y-.25))+.35*smoothstep(.2,0.,abs(r.x+.7));
      col=b.rgb*s+spec*pow(max(dot(reflect(-l,n),v),0.),60.);
    } else if(mode>2.5&&mode<3.5){     /* vidro */
      float fr=pow(1.-max(dot(n,v),0.),2.2); vec3 r=reflect(-v,n);
      col=b.rgb*fr+vec3(1.)*smoothstep(.93,1.,dot(r,normalize(vec3(-.5,.7,.6))))+vec3(.7)*smoothstep(.06,0.,abs(r.y+.35));
      a=clamp(.06+fr*.85+smoothstep(.9,1.,dot(r,normalize(vec3(-.5,.7,.6)))),0.,1.);
    }
    float fg=smoothstep(fog.x,fog.y,length(eye-vW)); col=mix(col,fogc,fg);
    gl_FragColor=vec4(col*a,a);
  }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const A = ['p','n','uv','c'].map(n => gl.getAttribLocation(pr, n));
  const U = {}; for (const n of ['VP','Mo','color','tex','useTex','emis','spec','cut','mode','lit','time','eye','ldir','lcol','amb','fogc','fog']) U[n] = gl.getUniformLocation(pr, n);
  const cache = new Map();
  function mesh(key, make) {
    let m = cache.get(key);
    if (!m) { const g = make(), buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW); m = { buf, n: g.length / 11 }; cache.set(key, m); }
    return m;
  }
  function texture(canvas) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    const pot = v => 2 ** Math.round(Math.log2(v));
    const c = document.createElement('canvas'); c.width = Math.min(2048, pot(canvas.width)); c.height = Math.min(2048, pot(canvas.height));
    c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  let env = {};
  function begin(o = {}) {
    env = Object.assign({ fov: 35, eye: [0,0,10], at: [0,0,0], up: [0,1,0], ldir: [-.4,.7,.6], lcol: [.8,.8,.8], amb: [.35,.35,.37], fogc: [0,0,0], fog: [1e5,2e5], lit: .38 }, o);
    gl.viewport(0, 0, W, H); gl.clearColor(0,0,0,0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const vp = M.mul(M.persp(env.fov*Math.PI/180, W/H, .1, 4000), M.look(env.eye, env.at, env.up));
    env.vp = vp;
    gl.uniformMatrix4fv(U.VP, false, vp);
    gl.uniform3fv(U.eye, env.eye); gl.uniform3fv(U.ldir, env.ldir); gl.uniform3fv(U.lcol, env.lcol); gl.uniform3fv(U.amb, env.amb);
    gl.uniform3fv(U.fogc, env.fogc); gl.uniform2fv(U.fog, env.fog); gl.uniform1f(U.lit, env.lit);
  }
  function draw(m, mat = M.id(), o = {}) {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
    [[3,0],[3,12],[2,24],[3,32]].forEach(([n, off], i) => { gl.enableVertexAttribArray(A[i]); gl.vertexAttribPointer(A[i], n, gl.FLOAT, false, 44, off); });
    gl.uniformMatrix4fv(U.Mo, false, mat);
    gl.uniform4fv(U.color, o.color || [1,1,1,1]);
    gl.uniform1f(U.useTex, o.tex ? 1 : 0); if (o.tex) gl.bindTexture(gl.TEXTURE_2D, o.tex);
    gl.uniform1f(U.emis, o.emis || 0); gl.uniform1f(U.spec, o.spec || 0); gl.uniform1f(U.cut, o.cut === undefined ? .004 : o.cut); gl.uniform1f(U.mode, o.mode || 0);
    gl.depthMask(o.depth !== false);
    gl.drawArrays(gl.TRIANGLES, 0, m.n);
  }
  return { cv, mesh, texture, begin, draw, clearDepth: () => { gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); }, get env() { return env; } };
})();

/* ---------- texto ---------- */
const FONT = (size, weight = 800) => `${weight} ${size}px Inter, "Helvetica Neue", Arial, sans-serif`;
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const textCache = new Map();
function textTex(text, color = '#fff', weight = 800, pattern) {
  const key = text + color + weight + (pattern || '');
  let r = textCache.get(key);
  if (!r) {
    const size = 200, m = makeCanvas(8, 8).getContext('2d'); m.font = FONT(size, weight);
    const w = Math.ceil(m.measureText(text).width) + 30, c = makeCanvas(w, 260), x = c.getContext('2d');
    x.font = FONT(size, weight); x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = color; x.fillText(text, w/2, 135);
    if (pattern === 'windows') {
      x.globalCompositeOperation = 'source-atop'; const R = rng(7);
      x.fillStyle = 'rgba(40,40,46,.85)'; for (let i = 0; i < w; i += 14) x.fillRect(i, 0, 3, 260); for (let j = 0; j < 260; j += 17) x.fillRect(0, j, w, 4);
      for (let i = 0; i < w; i += 14) for (let j = 0; j < 260; j += 17) if (R() < .22) { x.fillStyle = `rgba(60,55,60,${.3+R()*.5})`; x.fillRect(i+3, j+4, 11, 13); }
    }
    r = { tex: GL.texture(c), aspect: w / 260, canvas: c };
    textCache.set(key, r);
  }
  return r;
}
/* texto 3D: camadas empilhadas fazem a extrusão. h = altura do quadro do texto */
function text3d(text, mat, h, o = {}) {
  const t = textTex(text, '#ffffff', o.weight || 900, o.pattern), m = GL.mesh('unitplane', () => Geo.plane(1, 1));
  const face = o.color || [1,1,1], side = o.side || face.map(v => v * .5), depth = o.depth === undefined ? h*.14 : o.depth, n = depth ? 14 : 1;
  for (let i = n - 1; i >= 0; i--) {
    const z = n > 1 ? -depth * i / (n - 1) : 0;
    GL.draw(m, M.chain(mat, M.t(0,0,z), M.s(h*t.aspect, h, 1)), { tex: t.tex, color: [...(i ? side : face), o.alpha === undefined ? 1 : o.alpha], emis: i ? 0 : (o.emis || 0), cut: n > 1 ? .5 : .02 });
  }
  return h * t.aspect;
}

/* ---------- utilitários 2D ---------- */
function fill(g, c) { g.fillStyle = c; g.fillRect(0, 0, W, H); }
function grad(g, stops, x0 = 0, y0 = 0, x1 = 0, y1 = H) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([k, c]) => gr.addColorStop(k, c)); return gr; }
function radial(g, x, y, r0, r1, stops) { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([k, c]) => gr.addColorStop(k, c)); return gr; }
function glow(g, x, y, r, color, a = 1) { g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; g.fillStyle = radial(g, x, y, 0, r, [[0, color], [1, 'rgba(0,0,0,0)']]); g.fillRect(x - r, y - r, 2*r, 2*r); g.restore(); }
function label(g, text, x, y, size, color, weight = 800, align = 'center') { g.font = FONT(size, weight); g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, x, y); }
function rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function vignette(g, a = .5) { g.fillStyle = radial(g, W/2, H/2, H*.45, W*.62, [[0,'rgba(0,0,0,0)'], [1,`rgba(0,0,0,${a})`]]); g.fillRect(0, 0, W, H); }
const scratch = makeCanvas(W, H);
/* desfoque radial (zoom) barato */
function zoomBlur(g, amount, cx = W/2, cy = H/2) {
  if (amount <= .002) return;
  const s = scratch.getContext('2d'); s.clearRect(0,0,W,H); s.drawImage(g.canvas, 0, 0);
  g.save(); for (let i = 1; i <= 7; i++) { const k = 1 + amount * i / 7; g.globalAlpha = 1 / (i + 1); g.setTransform(k, 0, 0, k, cx*(1-k), cy*(1-k)); g.drawImage(scratch, 0, 0); } g.restore();
}
function whip(g, dx, dy) {
  if (Math.abs(dx) + Math.abs(dy) < 2) return;
  const s = scratch.getContext('2d'); s.clearRect(0,0,W,H); s.drawImage(g.canvas, 0, 0);
  g.save(); for (let i = 1; i <= 8; i++) { g.globalAlpha = 1 / (i + 1); g.drawImage(scratch, dx*i/8, dy*i/8); } g.restore();
}
