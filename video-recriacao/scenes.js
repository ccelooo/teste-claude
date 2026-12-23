/* Cenas, na mesma ordem e nos mesmos tempos do vídeo de referência. */
'use strict';
const DUR = 64.375, FPS = 24, OUT_W = 1080, OUT_H = 1920, BAND_Y = 732;
const MODEL = 'OPUS 5.6';
const CAPTIONS = [
  [8.75, 9.95, 'Quem fez foi o'], [13.85, 15.2, 'Ele troca a minha roupa.'], [17.35, 18.1, 'De novo.'],
  [19.65, 20.95, 'Me bota numa cidade que'], [22.2, 22.85, 'Maior!'], [27.6, 28.4, 'Faz chover.'],
  [29.15, 31.1, 'E para a chuva.'], [33.65, 34.45, 'Ele modela.'], [34.7, 35.45, 'Ilumina.'], [35.65, 36.15, 'Filma.'],
  [36.6, 37.4, 'E edita.'], [40.15, 41.65, 'Esse rosto não é real.'], [48.65, 49.65, 'Nem essa voz.'],
  [52.1, 53.05, 'Eu só pedi.'], [54.65, 55.15, 'E você?'], [55.6, 56.4, 'Vai pedir o quê?'],
];

/* ---------- a pessoa (recorte da foto, sem alterar o rosto) ---------- */
const OFF = 160;   // margem para completar os ombros cortados pela borda da foto
const P = { w: 1170 + 2*OFF, h: 1710, fx: 580 + OFF, fy: 620 };
let PERSON, GRAY, WIRE, PINS, SCREEN;
function initPerson(img) {
  PERSON = makeCanvas(P.w, P.h); let x = PERSON.getContext('2d'); x.drawImage(img, OFF, 0);
  /* continua o tecido da camiseta além da borda, espelhando-o */
  const extend = (edge, pts) => { x.save(); x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.clip(); x.translate(2*edge, 0); x.scale(-1, 1); x.drawImage(img, OFF, 0); x.restore(); };
  extend(OFF + 1, [[OFF+2,1247], [95,1292], [42,1375], [12,1490], [0,1710], [OFF+2,1710]]);
  const R = OFF + img.width - 1;
  extend(R, [[R-1,1016], [R+62,1070], [R+108,1190], [R+140,1390], [R+160,1710], [R-1,1710]]);
  GRAY = makeCanvas(P.w, P.h); x = GRAY.getContext('2d'); x.filter = 'grayscale(1) contrast(1.15)'; x.drawImage(PERSON, 0, 0);
  /* versão "malha": cinza claro com linhas que seguem a luminância */
  const soft = makeCanvas(P.w, P.h), sx = soft.getContext('2d'); sx.filter = 'blur(6px)'; sx.drawImage(PERSON, 0, 0);
  const a = PERSON.getContext('2d').getImageData(0, 0, P.w, P.h), b = sx.getImageData(0, 0, P.w, P.h).data;
  WIRE = makeCanvas(P.w, P.h); const wx = WIRE.getContext('2d'), out = wx.createImageData(P.w, P.h);
  for (let y = 0; y < P.h; y++) for (let i = 0; i < P.w; i++) {
    const k = (y * P.w + i) * 4, l = (b[k]*.3 + b[k+1]*.59 + b[k+2]*.11) / 255;
    const lx = ((i + l*70) % 30 + 30) % 30 < 3.4, ly = ((y - l*90) % 30 + 30) % 30 < 3.4;
    const raw = (a.data[k]*.3 + a.data[k+1]*.59 + a.data[k+2]*.11);
    const v = lx || ly ? 92 : 158 + raw * .34;
    out.data[k] = v; out.data[k+1] = v; out.data[k+2] = v + 3; out.data[k+3] = a.data[k+3];
  }
  wx.putImageData(out, 0, 0);
  /* amostras para a parede de pinos */
  const c = 6.5, cols = Math.floor(P.w / c), rows = Math.floor(P.h / c), sm = makeCanvas(cols, rows), mx = sm.getContext('2d');
  mx.drawImage(PERSON, 0, 0, cols, rows); PINS = { c, cols, rows, d: mx.getImageData(0, 0, cols, rows).data };
  SCREEN = makeCanvas(256, 160); x = SCREEN.getContext('2d'); x.fillStyle = '#e9e9ee'; x.fillRect(0, 0, 256, 160);
  const s = .12; x.drawImage(PERSON, 128 - P.fx*s, 70 - P.fy*s, P.w*s, P.h*s);
}
function person(g, o = {}) {
  const { x = W/2, y = 200, s = .27, src = PERSON, filter, alpha = 1, rot = 0 } = o;
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha *= alpha; if (filter) g.filter = filter;
  g.drawImage(src, -P.fx*s, -P.fy*s, P.w*s, P.h*s); g.restore();
}
/* figura pequena de costas (desenho genérico) */
function backFigure(g, x, y, h) {
  g.save(); g.translate(x, y); g.scale(h/100, h/100);
  const shape = new Path2D('M-4,-84 C-11,-86 -10,-99 0,-99 C10,-99 11,-86 4,-84 L4,-80 C13,-79 17,-74 18,-66 L21,-45 C21,-41 16,-40 15,-44 L12,-62 L11,-44 L10,-1 L3,-1 L1,-36 L-1,-36 L-3,-1 L-10,-1 L-11,-44 L-12,-62 L-15,-44 C-16,-40 -21,-41 -21,-45 L-18,-66 C-17,-74 -13,-79 -4,-80 Z');
  g.fillStyle = '#17161a'; g.fill(shape); g.strokeStyle = 'rgba(255,238,215,.55)'; g.lineWidth = .9; g.stroke(shape); g.restore();
}

/* ---------- cenários reutilizados ---------- */
const PX = { fov: 35, eye: [0,0,723], at: [0,0,0] };   // 1 unidade = 1 pixel
const unit = () => GL.mesh('unitbox', () => Geo.box(1, 1, 1));
const box = (x, y, z, w, h, d, color, o = {}, rot) => GL.draw(unit(), M.chain(M.t(x,y,z), rot || M.id(), M.s(w,h,d)), Object.assign({ color: [...color, 1] }, o));
const uplane = () => GL.mesh('unitplane', () => Geo.plane(1, 1));

function whiteStudio(g, t, split = 0) {
  fill(g, grad(g, [[0,'#f7f7f8'], [.6,'#efeff1'], [1,'#dddde1']]));
  for (const bx of [-270, 270]) {
    const x = W/2 + bx + Math.sign(bx) * split * 320;
    g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(x - 1, 0, 2, H);
    g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(x + 1, 0, 3, H);
    if (split > 0) glow(g, x, H/2, 90 + split*120, 'rgba(255,240,215,.9)', split);
  }
}

let CLOUDS;
function initClouds() {
  CLOUDS = [0,1,2].map(layer => {
    const w = 900, h = 160, c = makeCanvas(w, h), x = c.getContext('2d'), R = rng(11 + layer*13);
    const oct = [[10,4],[22,9],[45,18],[90,36],[180,72]].map(([nx, ny]) => ({ nx, ny, v: Array.from({ length: nx*(ny+2) }, R) }));
    const noise = (px, py) => { let s = 0, amp = .5; for (const o of oct) { const u = px/w*o.nx, v = Math.max(0, py/h*o.ny), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, fa = a*a*(3-2*a), fb = b*b*(3-2*b);
      const at = (i, j) => o.v[((i % o.nx) + o.nx) % o.nx + Math.min(j, o.ny+1)*o.nx];
      s += amp*lerp(lerp(at(i,j), at(i+1,j), fa), lerp(at(i,j+1), at(i+1,j+1), fa), fb); amp *= .55; } return s; };
    const dens = (px, py) => noise(px, py) + (py/h - .5)*1.15;
    const img = x.createImageData(w, h);
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const d = dens(px, py), al = ss(.42, .56, d), lit = clamp(.5 + (d - dens(px, py - 7))*3.6 - (d - .6)*.35), k = (py*w + px)*4;
      img.data[k] = lerp(146, 255, lit); img.data[k+1] = lerp(136, 248, lit); img.data[k+2] = lerp(138, 236, lit); img.data[k+3] = al*255;
    }
    x.putImageData(img, 0, 0);
    const big = makeCanvas(1800, 320); big.getContext('2d').drawImage(c, 0, 0, 1800, 320);
    return big;
  });
}
function sky(g, t, o = {}) {
  const { horizon = 215, sunX = 790, pan = 0, platform = false } = o;
  fill(g, grad(g, [[0,'#9a9190'], [.35,'#c9bfb4'], [.6,'#f3e8d6'], [1,'#b7aca6']]));
  glow(g, sunX - pan*.2, horizon - 70, 290, 'rgba(255,226,180,.6)');
  glow(g, sunX - pan*.2, horizon - 70, 52, 'rgba(255,252,236,.95)');
  CLOUDS.forEach((c, i) => {
    const off = ((pan*(i+1)*.5 + t*(i+1)*9) % 1800 + 1800) % 1800, y = horizon - 118 + i*62, sc = 1 + i*.12;
    for (let k = -1; k < 2; k++) g.drawImage(c, k*1800*sc - off, y, 1800*sc, 320*sc);
  });
  if (platform) {
    g.fillStyle = grad(g, [[0,'#e9e4df'], [1,'#b9b3b2']], 0, 340, 0, H);
    g.beginPath(); g.moveTo(330, 368); g.lineTo(760, 368); g.lineTo(1010, H); g.lineTo(60, H); g.fill();
    glow(g, sunX - 160, 420, 130, 'rgba(255,244,220,.8)');
  }
}

/* cidade: malha única com janelas calculadas no shader */
function streetMesh() {
  return GL.mesh('street', () => {
    const R = rng(5), o = [];
    const add = (w,h,d,x,y,z,shade) => o.push(...Geo.xform(Geo.box(w,h,d), M.t(x,y,z), [shade, shade*.93, shade*.9]));
    for (let z = 6; z > -110; z -= 4.6) for (const side of [-1, 1]) {
      const h = 7 + R()*13, w = 4 + R()*2.5, x = side*(6 + w/2 + R()*.6);
      add(w, h, 4.3, x, h/2, z, .2 + R()*.22);
      add(w*.6, 2 + R()*5, 3, x + side*.4, h + 1, z, .2 + R()*.2);
      add(.25, .22, 4.3, side*6, 1.5, z, .55);                       // toldos
      add(w, .18, 4.45, x, h, z, .5);                                // cornija
    }
    for (let z = -118; z > -150; z -= 8) for (let x = -20; x <= 20; x += 5) { const h = 10 + R()*22; add(4.4, h, 4, x, h/2, z - R()*5, .2); }
    return o;
  });
}
const SIGNS = [['HOTEL', -5.6, 6.4, -7, true], ['JAZZ', 5.6, 5.2, -11, true], ['CINE', -5.6, 4.6, -19, true], ['BAR', 5.6, 2.5, -5, false], ['CAFÉ', -5.6, 2.3, -3, false], ['LIVROS', -5.7, 2.4, -13, false]];
function street(o = {}) {
  const { eye = [0,2.6,9], at = [0,4,-20], up = [0,1,0], fov = 48, lit = .27, bright = 1, lights = true } = o;
  GL.begin({ fov, eye, at, up, lit, fog: [28, 150], fogc: [.14*bright,.13*bright,.135*bright], amb: [.5*bright,.48*bright,.48*bright], lcol: [.35*bright,.33*bright,.32*bright] });
  GL.draw(streetMesh(), M.id(), { mode: 1 });
  const shop = rng(23);
  for (let z = 6; z > -96; z -= 2.3) for (const side of [-1, 1]) {
    const r = shop(), warm = r > .35;
    box(side*5.95, .72, z, .08, 1.25, 1.7, warm ? [.8, .66 - r*.14, .46] : [.12, .13, .17], { emis: warm ? (.4 + r*.55)*bright : 0 });
    for (const dz of [-.3, .3]) box(side*5.9, .72, z + dz, .09, 1.25, .06, [.06,.05,.05]);
    box(side*5.9, .95, z, .09, .07, 1.7, [.06,.05,.05]);
    box(side*5.7, 1.46, z, .5, .09, 1.8, r > .8 ? [.3,.42,.12] : [.13,.11,.11]);
    box(side*5.9, .72, z, .09, 1.25, .08, [.05,.05,.05]);
    box(side*5.85, 4 + shop()*3, z - 1.1, .3, 9, .16, [.2,.18,.18]);
  }
  box(0, -.1, -60, 60, .2, 160, [.1*bright,.1*bright,.11*bright]);
  for (let z = 4; z > -90; z -= 3) box(0, .02, z, .12, .02, 1.3, [.55,.55,.55], { emis: .2*bright });
  for (let i = 0; i < 9; i++) box(-2.4 + i*.6, .03, -1.5, .32, .02, 2.2, [.75,.74,.72], { emis: .1*bright });
  for (const [z, side] of [[-4,-1], [-9,1], [-16,-1], [-23,1]]) {   // carros
    box(side*4.2, .55, z, 1.5, .6, 3, [.55,.56,.6], { mode: 2, spec: .5 }); box(side*4.2, 1.05, z - .2, 1.35, .5, 1.6, [.2,.22,.25], { mode: 2 });
    box(side*4.2, .55, z + 1.52, 1.3, .14, .05, [1,.95,.85], { emis: 1.2*bright });
  }
  for (let i = 0; i < 9; i++) box(-3.6 + i*.9, .05, -15, .5, .03, 3.2, [.85,.84,.8], { emis: .45*bright });
  if (lights) for (let z = -2; z > -60; z -= 7) for (let i = 0; i <= 14; i++) {
    const x = -6 + i*12/14, y = 5.6 - Math.sin(i/14*Math.PI)*.9;
    box(x, y, z, .1, .1, .1, [1,.9,.7], { emis: 1.5*bright });
  }
  for (const [txt, x, y, z, vert] of SIGNS) {
    const chars = vert ? txt.split('') : [txt];
    box(x*.9, y, z - .05, vert ? 1.35 : 3.9, vert ? chars.length*1.15 + .4 : 1.15, .1, [.07,.07,.08]);
    chars.forEach((ch, i) => text3d(ch, M.t(x*.9, y + ((chars.length-1)/2 - i)*1.15, z + .06), 1.45, { depth: 0, color: [1,.97,.9], emis: .5*bright, alpha: clamp(.25 + bright*.75) }));
  }
}
function aerialMesh() {
  return GL.mesh('aerial', () => {
    const R = rng(21), o = [];
    for (let x = -60; x <= 60; x += 3.4) for (let z = -90; z <= 30; z += 3.4) {
      if (Math.abs(x) < 3) continue;
      const tall = R(), h = 1 + Math.pow(tall, 3)*16, w = 1.8 + R()*1.1, s = .2 + R()*.2;
      o.push(...Geo.xform(Geo.box(w, h, w), M.t(x, h/2, z), [s, s*.94, s*.93]));
    }
    return o;
  });
}
function aerial(o = {}) {
  const { eye = [0,34,36], at = [0,0,-12], up = [0,1,0], fov = 45, lit = .34, dim = 1 } = o;
  GL.begin({ fov, eye, at, up, lit, fog: [45, 140], fogc: [.17*dim,.16*dim,.165*dim], amb: [.5*dim,.48*dim,.48*dim], lcol: [.4*dim,.38*dim,.36*dim] });
  GL.draw(aerialMesh(), M.id(), { mode: 1 });
  box(0, -.1, -30, 140, .2, 140, [.07,.07,.08]);
  for (let z = 28; z > -88; z -= 1.6) box(((z*13)%3 > 0 ? 1 : -1)*.8, .1, z, .25, .12, .8, [1,.92,.75], { emis: dim });
}
function cityBackdrop(g, o) { fill(g, grad(g, [[0,'#1b1a20'], [.6,'#38343a'], [1,'#141316']])); street(o); g.drawImage(GL.cv, 0, 0); }
function blurred(g, px, fn) { const c = makeCanvas(W, H), x = c.getContext('2d'); fn(x); g.save(); g.filter = `blur(${px}px)`; g.drawImage(c, -px*2, -px*2, W + px*4, H + px*4); g.restore(); }

/* ================= CENAS ================= */

/* 0.0 – 1.9  dentro da lente */
function sAperture(g, t) {
  fill(g, '#0c0c0f');
  const cx = 500, cy = 235, open = eout(t/.42), r = 14 + open*250;
  for (let i = 0; i < 9; i++) {
    const a = i/9*Math.PI*2 + t*2.2;
    g.save(); g.translate(cx, cy); g.rotate(a);
    g.fillStyle = grad(g, [[0, i%2 ? '#34343a' : '#26262b'], [1,'#0e0e11']], r, -200, r+420, 200);
    g.beginPath(); g.moveTo(r, 0); g.lineTo(r*Math.cos(.7), r*Math.sin(.7)); g.lineTo(760, 760); g.lineTo(760, -40); g.fill();
    g.strokeStyle = 'rgba(210,210,220,.28)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(r, 0); g.lineTo(760, -40); g.stroke(); g.restore();
  }
  for (const rr of [330, 430]) { g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 16; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.stroke(); }
  g.fillStyle = grad(g, [[0,'rgba(255,255,255,0)'], [1,'rgba(255,255,255,.9)']], 0, 0, cx, 0);
  g.beginPath(); g.moveTo(0, 170); g.lineTo(cx, cy - 10); g.lineTo(cx, cy + 10); g.lineTo(0, 215); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(cx, cy, 11 + open*30, 15 + open*34, 0, 0, 7); g.fill();
  glow(g, cx, cy, 90 + open*200, 'rgba(255,255,255,.7)');
}
function lensRings(t) {
  const k = eout((t - .4)/.65);
  GL.begin({ fov: 42, eye: [lerp(-7, -.6, k), lerp(1.5, 0, k), lerp(13, 11.5, k)], at: [0,0,-1], amb: [.3,.3,.32], lcol: [1,1,.95] });
  const spec = [[4.6, 1.6, 3, [.1,.1,.11]], [3.9, .25, 4.6, [.62,1,.12]], [4.0, .9, 1.8, [.13,.13,.14]], [3.55, .2, .7, [.85,.7,.35]], [3.6, .7, -.6, [.16,.16,.17]], [3.2, .12, -1.2, [.62,1,.12]]];
  spec.forEach(([ri, th, z, c], i) => GL.draw(GL.mesh('lr'+i, () => Geo.ring(ri, ri+th, .5, 72)), M.chain(M.t(0,0,z), M.rz(t*(i%2 ? .8 : -.6))), { color: [...c,1], mode: 2, spec: .8 }));
  for (let i = 0; i < 40; i++) { const a = i/40*6.283 + t*.5; box(Math.cos(a)*5.3, Math.sin(a)*5.3, 3, .25, .8, .5, [.3,.3,.32], { mode: 2 }, M.rz(a + 1.5708)); }
  const curved = (txt, r, z, a0, h, col) => [...txt].forEach((ch, i) => { const a = a0 - i*h*.62/r; if (ch !== ' ') text3d(ch, M.chain(M.t(Math.cos(a)*r, Math.sin(a)*r, z), M.rz(a - 1.5708)), h, { depth: 0, color: col, emis: .4 }); });
  curved('FEITO EM CÓDIGO', 4.35, 2.2, .75, .62, [.9,.9,.92]);
  curved('2.8', 3.8, 1.2, -.2, .6, [1,.82,.45]);
}
function sRings(g, t) {
  fill(g, radial(g, W/2, H/2, 40, 640, [[0,'#3a3a3e'], [1,'#09090b']]));
  lensRings(t);
  const k = ss(.45, .7, t), R = lerp(60, 205, eout((t - .4)/.6));
  g.save(); g.globalAlpha = k; g.beginPath(); g.arc(W/2 + 10, H/2, R, 0, 7); g.clip();
  fill(g, radial(g, W/2, 180, 20, 330, [[0,'#ffffff'], [1,'#cfd0c8']]));
  person(g, { x: W/2 + 15, y: 195 + (1-k)*40, s: .22, rot: .09 }); g.restore();
  g.drawImage(GL.cv, 0, 0);
  const R2 = rng(3); for (let i = 0; i < 9; i++) glow(g, 300 + R2()*520 - (t-.4)*180, 80 + R2()*330, 14 + R2()*40, i%3 ? 'rgba(150,255,40,.55)' : 'rgba(255,210,120,.5)', k);
  zoomBlur(g, (1 - ss(.4, .8, t))*.25 + ss(.93, 1.02, t)*.3);
}
function sBarrel(g, t) {
  const k = (t - 1) / .9;
  fill(g, grad(g, [[0,'#26262a'], [1,'#08080a']]));
  GL.begin({ fov: 36, eye: [lerp(5, -3, eout(k)), lerp(-2.5, 1.5, k), lerp(11, 9, k)], at: [lerp(-1, 1.5, k), 0, -1], amb: [.25,.25,.27], lcol: [1,1,1], ldir: [.3,.8,.5] });
  const body = GL.mesh('barrel', () => Geo.lathe([[2.2,.6],[3.0,.6],[3.0,-.2],[3.35,-.35],[3.35,-1.5],[3.05,-1.6],[3.05,-2.6],[3.3,-2.7],[3.3,-4.2],[2.6,-4.4],[2.6,-7],[1.4,-7.4]], 96, [.2,.2,.22]));
  const turn = M.chain(M.ry(lerp(-.55, .5, k)), M.rz(t*.9));
  GL.draw(body, turn, { mode: 2, spec: .9 });
  GL.draw(GL.mesh('knurl', () => Geo.gear(3.45, .9, 90, [.3,.3,.33])), M.chain(turn, M.t(0,0,-3.4)), { mode: 2, spec: .5 });
  for (const [r, z, c] of [[3.02, .55, [.62,1,.12]], [2.3, .65, [.6,.6,.64]], [3.38, -.9, [.45,.45,.5]]]) GL.draw(GL.mesh('tr'+r, () => Geo.torus(r, .06, 96, 8)), M.chain(turn, M.t(0,0,z)), { color: [...c,1], mode: 2, spec: 1, emis: c[2] < .3 ? .7 : 0 });
  GL.draw(GL.mesh('glass', () => Geo.sphere(2.2, 48)), M.chain(turn, M.t(0,0,-.2), M.s(1,1,.35)), { color: [.5,.75,.55,1], mode: 3, depth: false });
  [...MODEL].forEach((ch, i) => { const a = 1.25 - i*.165; if (ch !== ' ') text3d(ch, M.chain(M.ry(lerp(-.55, .5, k)), M.rz(t*.5 - .5), M.t(Math.cos(a)*2.66, Math.sin(a)*2.66, .68), M.rz(a - 1.5708)), .62, { depth: 0, color: [.62,1,.12], emis: .7 }); });
  [...'Nº 0056'].forEach((ch, i) => { const a = 2.9 - i*.14; if (ch !== ' ') text3d(ch, M.chain(M.ry(lerp(-.55, .5, k)), M.rz(t*.5 - .5), M.t(Math.cos(a)*2.66, Math.sin(a)*2.66, .68), M.rz(a - 1.5708)), .45, { depth: 0 }); });
  GL.draw(GL.mesh('gear1', () => Geo.gear(1.5, .6, 24, [.55,.55,.6])), M.chain(M.t(4.6, -2.2, -2), M.ry(-.4), M.rz(-t*4)), { mode: 2, spec: .7 });
  GL.draw(GL.mesh('gear2', () => Geo.gear(.9, .5, 14, [.62,1,.12])), M.chain(M.t(-4.4, 2.3, -3), M.ry(.4), M.rz(t*6)), { mode: 2 });
  g.drawImage(GL.cv, 0, 0); glow(g, 250 + k*420, 90, 170, 'rgba(255,255,255,.55)'); vignette(g, .6);
  zoomBlur(g, (1 - ss(1, 1.15, t))*.3 + ss(1.75, 1.9, t)*.35);
}

/* 1.9 – 4.0  claquete */
let SLATE, STRIPES, SLATE_SMALL;
function initSlates() {
  let c = makeCanvas(1024, 640), x = c.getContext('2d');
  x.fillStyle = grad(x, [[0,'#202024'], [1,'#121215']], 0, 0, 0, 640); x.fillRect(0,0,1024,640);
  const R = rng(9); for (let i = 0; i < 500; i++) { x.strokeStyle = `rgba(255,255,255,${R()*.05})`; const a = R()*1024, b = R()*640; x.beginPath(); x.moveTo(a,b); x.lineTo(a + R()*120 - 40, b + R()*20); x.stroke(); }
  x.strokeStyle = '#d8d8dc'; x.lineWidth = 5; x.strokeRect(14,14,996,612);
  for (const [a,b,cc,d] of [[14,430,1010,430], [340,430,340,626], [680,430,680,626]]) { x.beginPath(); x.moveTo(a,b); x.lineTo(cc,d); x.stroke(); }
  label(x, 'DIREÇÃO', 110, 70, 46, '#e8e8ec', 600);
  label(x, 'CENA', 177, 470, 38, '#d0d0d6', 600); label(x, 'TOMADA', 510, 470, 38, '#d0d0d6', 600); label(x, 'CÂMERA', 845, 470, 38, '#d0d0d6', 600);
  label(x, '01', 177, 560, 100, '#fff'); label(x, '01', 510, 560, 100, '#fff'); label(x, 'nenhuma', 845, 560, 62, '#fff');
  SLATE = { tex: GL.texture(c), canvas: c };
  c = makeCanvas(1024, 640); x = c.getContext('2d'); x.drawImage(SLATE.canvas, 0, 0); label(x, MODEL, 512, 250, 190, GREEN, 900);
  SLATE_SMALL = GL.texture(c);
  c = makeCanvas(1024, 128); x = c.getContext('2d'); x.fillStyle = '#f2f2f2'; x.fillRect(0,0,1024,128); x.fillStyle = '#111114';
  for (let i = -1; i < 9; i++) { x.beginPath(); x.moveTo(i*128,128); x.lineTo(i*128+64,128); x.lineTo(i*128+128,0); x.lineTo(i*128+64,0); x.fill(); }
  STRIPES = GL.texture(c);
}
function clapper(mat, openA, slateTex = SLATE_SMALL) {   // tamanho base 10 x 6.25
  GL.draw(unit(), M.chain(mat, M.t(0,0,-.3), M.s(10.2,6.45,.55)), { color: [.1,.1,.11,1], spec: .4 });
  GL.draw(uplane(), M.chain(mat, M.s(10,6.25,1)), { tex: slateTex, emis: .15 });
  for (const [y, a] of [[3.55, 0], [4.35, openA]]) {
    const m = M.chain(mat, M.t(-5,y,-.1), M.rz(a), M.t(5,0,0));
    GL.draw(unit(), M.chain(m, M.s(10.2,.72,.5)), { color: [.14,.14,.15,1] });
    GL.draw(uplane(), M.chain(m, M.t(0,0,.27), M.s(10.1,.66,1)), { tex: STRIPES, emis: .2 });
  }
}
function sClapFly(g, t) {
  const k = (t - 1.9)/.55;
  fill(g, radial(g, 700, 120, 20, 800, [[0,'#4a4a50'], [1,'#09090b']]));
  const R = rng(4); for (let i = 0; i < 16; i++) glow(g, R()*W + k*60*(R()-.5), R()*H, 12 + R()*50, 'rgba(255,255,255,.4)', .2 + R()*.5);
  g.save(); g.filter = 'blur(5px)';
  g.fillStyle = '#17171a'; rrect(g, 40, 190 - k*30, 150, 130, 14); g.fill(); rrect(g, 930, 90 + k*30, 180, 120, 14); g.fill();
  g.strokeStyle = GREEN; g.lineWidth = 14; g.beginPath(); g.arc(110, 255 - k*30, 40, 0, 4.6); g.stroke(); g.restore();
  GL.begin({ eye: [0,0,30], at: [0,0,0], fov: 32, amb: [.45,.45,.48] });
  clapper(M.chain(M.t(lerp(9, 0, eout(k)), lerp(-3, -.5, k), lerp(-10, 9, ein(k))), M.ry(lerp(-.9, .2, k)), M.rz(lerp(.3, -.08, k)), M.s(1.05)), lerp(.75, .02, ein(k*1.1)));
  g.drawImage(GL.cv, 0, 0); vignette(g, .5); zoomBlur(g, ss(2.28, 2.42, t)*.4);
}
function sSlate(g, t) {
  const k = ss(2.4, 3.95, t);
  fill(g, radial(g, W/2, 30, 20, 700, [[0,'#b8b8bc'], [.5,'#3b3b40'], [1,'#101012']]));
  const a = ss(3.1, 3.7, t), b = ss(2.4, 3.15, t);
  const eye = [lerp(lerp(9, -8, b), 0, a), lerp(lerp(5.5, -7, b), -.3, a), lerp(lerp(3.2, 3.4, b), 12.2, a)];
  GL.begin({ eye, at: [lerp(lerp(1,-1,b), 0, a), lerp(0, .35, a), 0], up: [0, lerp(.25, 1, a), lerp(1, 0, a)], fov: 40, amb: [.5,.5,.52], lcol: [.7,.7,.7], ldir: [-.3,.5,.8] });
  clapper(M.id(), 0, SLATE.tex);
  text3d(MODEL, M.t(0, .62, .75), 2.85, { color: [.62,1,.12], side: [.3,.52,.05], depth: .65, emis: .12 });
  box(6.1, -2.4, .5, .5, .5, 1, [.8,.8,.84], { mode: 2 }, M.rz(.5));
  g.drawImage(GL.cv, 0, 0); vignette(g, .45);
  whip(g, (1 - ss(2.4, 2.62, t))*260, 0);
  zoomBlur(g, ss(3.85, 4.0, t)*.3);
}

/* 4.0 – 6.0  estúdio branco, equipamento e explosão de peças */
function rigPart(base, seed, t, draw) {
  const R = rng(seed*977 + 13), e = Math.max(0, t - 4.55), k = Math.pow(clamp(e/1.8), .6);
  const d = [base[0] || (R() - .5)*100, base[1] + 40 + (R() - .5)*120], l = Math.hypot(d[0], d[1]) || 1, dist = k*(70 + R()*260);
  draw(M.chain(M.t(base[0] + d[0]/l*dist, base[1] + d[1]/l*dist, base[2] + (R() - .35)*260*k), M.rz((R()-.5)*6*k), M.ry((R()-.5)*7*k), M.rx((R()-.5)*5*k)));
}
function rig(t) {
  GL.begin(Object.assign({ amb: [.42,.42,.44], lcol: [.75,.75,.75] }, PX));
  const b = (m, x,y,z, w,h,d, c, o = {}) => GL.draw(unit(), M.chain(m, M.t(x,y,z), M.s(w,h,d)), Object.assign({ color: [...c,1], spec: .35 }, o));
  const dark = [.11,.11,.12], mid = [.24,.24,.26], grn = [.62,1,.12];
  rigPart([0,-152,120], 1, t, m => clapper(M.chain(m, M.ry(.04), M.s(23.5)), 0));
  for (const s of [-1, 1]) {
    rigPart([s*345,-25,40], 2+s, t, m => {                          // monitor
      b(m, 0,0,0, 150,100,16, dark); GL.draw(uplane(), M.chain(m, M.t(0,0,9), M.s(136,86,1)), { tex: rig.screen, emis: .5 }); b(m, -55,-57,6, 20,8,8, grn, { emis: .6 }); b(m, 0,-78,-6, 12,56,12, mid);
    });
    rigPart([s*360,-155,60], 6+s, t, m => {                         // câmera
      b(m, 0,0,0, 170,105,80, dark); b(m, 0,62,0, 120,14,40, mid); b(m, s*40,10,42, 46,30,6, mid); b(m, s*40,10,46, 30,6,2, grn, { emis: 1 }); b(m, -s*62,-30,42, 24,8,4, grn, { emis: 1 }); b(m, -s*20,36,44, 9,9,4, [1,.2,.15], { emis: 1 });
    });
    rigPart([s*245,-150,110], 10+s, t, m => {                       // lente
      const mm = M.chain(m, M.ry(-s*.45));
      GL.draw(GL.mesh('rlens', () => Geo.lathe([[30,30],[50,30],[50,5],[44,0],[44,-45],[30,-50]], 40, dark)), mm, { spec: .5 });
      GL.draw(GL.mesh('rlensg', () => Geo.torus(47, 2.5, 40, 8, grn)), M.chain(mm, M.t(0,0,20)), { emis: .7 });
      GL.draw(GL.mesh('rglass', () => Geo.sphere(30, 24)), M.chain(mm, M.t(0,0,24), M.s(1,1,.3)), { color: [.3,.4,.5,1], mode: 2, spec: 1 });
    });
    rigPart([s*300,132,20], 14+s, t, m => {                         // microfone
      const mm = M.chain(m, M.rz(-s*.5), M.ry(1.5708));
      GL.draw(GL.mesh('mic', () => Geo.cyl(19, 105, 24, dark)), mm, { spec: .3 }); GL.draw(GL.mesh('micg', () => Geo.torus(20, 2, 30, 6, grn)), M.chain(mm, M.t(0,0,30)), { emis: .7 });
    });
    rigPart([s*470,40,-40], 18+s, t, m => { b(m, 0,0,0, 96,130,10, dark); b(m, 0,-110,0, 6,150,6, mid); });
    rigPart([s*168,-212,150], 22+s, t, m => GL.draw(GL.mesh('knob', () => Geo.gear(22, 16, 16, [.75,.75,.78])), m, { mode: 2 }));
  }
  if (t > 4.55) for (let i = 0; i < 150; i++) {
    const R = rng(100 + i), base = [(R() - .5)*640, -120 + R()*90, 60 + R()*60], kind = R(), c = kind > .85 ? grn : kind > .5 ? mid : dark, sz = 6 + R()*20;
    rigPart(base, 30 + i, t, m => kind < .3 ? GL.draw(GL.mesh('screw', () => Geo.cyl(.35, 2, 10, [.7,.7,.72])), M.chain(m, M.s(sz)), { mode: 2 }) : b(m, 0,0,0, sz*(1 + R()*2), sz, sz*.6, c, { emis: c === grn ? .5 : 0 }));
  }
}
function words(g, t, list) {
  for (const [txt, at, x, y, size] of list) {
    if (t < at) continue;
    const k = eout((t - at)/.22);
    g.save(); g.translate(x, y + (1-k)*26); g.scale(lerp(1.15, 1, k), lerp(1.15, 1, k)); g.globalAlpha = k;
    label(g, txt, 0, 0, size, '#2f2c31', 800); g.restore();
  }
}
function sRig(g, t) {
  whiteStudio(g, t);
  words(g, t, [['EU NÃO', 4.45, 265, 130, 66], ['ESSE', 4.7, 265, 208, 66], ['GRAVEI', 4.58, 815, 130, 66], ['VÍDEO', 4.85, 815, 208, 66]]);
  if (!rig.screen) rig.screen = GL.texture(SCREEN);
  person(g, { y: 196 + Math.sin(t*2)*2, s: lerp(.262, .272, ss(4, 6, t)) });
  rig(t); g.save(); g.globalAlpha = 1 - ss(5.75, 6, t); g.drawImage(GL.cv, 0, 0); g.restore();
  zoomBlur(g, (1 - ss(4, 4.18, t))*.25);
}
/* 6.0 – 8.4 */
function sStudio(g, t) {
  const split = ss(7.55, 8.4, t);
  whiteStudio(g, t, split);
  const sp = split*40;
  words(g, t, [['ESSE', 6.25, 275 - sp, 172, 70], ['ESTÚDIO', 6.42, 815 + sp, 172, 70], ['NÃO', 6.6, 275 - sp, 254, 70], ['EXISTE', 6.75, 815 + sp, 254, 70]]);
  person(g, { y: 196, s: lerp(.265, .28, ss(6, 8.4, t)) });
  if (split > .55) { g.save(); g.globalAlpha = ss(8.0, 8.4, t); sky(g, t); person(g, { y: 196, s: .28, filter: 'sepia(.18)' }); g.restore(); }
}
/* 8.4 – 11.5  acima das nuvens */
function sCloudClose(g, t) {
  sky(g, t, { pan: (t - 8.4)*40 });
  person(g, { y: 196, s: .28, filter: 'sepia(.18) brightness(1.02)' });
  glow(g, 690, 130, 170, 'rgba(255,225,180,.35)'); zoomBlur(g, ss(8.88, 9.0, t)*.35);
}
function bigWord(g, t, txt, x, y, size, at) {
  if (t < at) return;
  const k = back((t - at)/.3);
  g.save(); g.translate(x, y); g.scale(k, k);
  for (let i = 9; i >= 0; i--) label(g, txt, i*.9, i*.5, size, i ? '#6b4f38' : '#141114', 800);
  g.restore();
}
function sCloudWide(g, t) {
  const k = ss(9, 11.5, t), z = lerp(1.12, 1, eout((t - 9)/.6)) + ss(11.05, 11.5, t)*.12;
  g.save(); g.translate(W/2, H/2); g.scale(z, z); g.translate(-W/2, -H/2);
  sky(g, t, { pan: k*90, platform: true, horizon: 205 });
  backFigure(g, lerp(455, 700, k), lerp(448, 432, k), lerp(150, 112, k));
  g.font = FONT(122, 800);
  bigWord(g, t, 'OPUS', 420, 150, 124, 9.55); bigWord(g, t, '5', 678, 150, 124, 10.25); bigWord(g, t, '.6', 750, 150, 124, 10.55);
  g.restore();
  zoomBlur(g, ss(11.3, 11.5, t)*.35, 750, 150);
}
/* 11.5 – 13.9  voo por dentro das letras */
function sLetters(g, t) {
  const k = (t - 11.5)/1.9;
  sky(g, t, { pan: k*400, horizon: 260 });
  GL.begin({ eye: [0,0,14], at: [0,0,0], fov: 40, amb: [.18,.16,.15], lcol: [.6,.52,.44], ldir: [.7,.6,.5] });
  if (t < 12.5) {
    const a = (t - 11.5);
    GL.draw(GL.mesh('tor5', () => Geo.torus(7.5, 2.3, 96, 24, [.09,.085,.09])), M.chain(M.t(1.5 - a*3, -6.6 + a*.8, lerp(-6, 4, a)), M.rz(a*.5), M.ry(.35)), { spec: 1.2 });
  } else {
    const a = (t - 12.5)/.9;
    text3d('6', M.chain(M.t(lerp(6, -1, a), lerp(-1, 0, a), lerp(-9, 8, ein(a))), M.rz(lerp(-1.1, .1, a)), M.ry(lerp(.8, -.2, a))), 8, { color: [.11,.1,.1], side: [.22,.19,.17], depth: 1.4 });
    text3d('5.', M.chain(M.t(lerp(-4, -13, a), 0, lerp(-6, 1, a)), M.ry(.6)), 7, { color: [.11,.1,.1], side: [.22,.19,.17], depth: 1.4 });
  }
  g.drawImage(GL.cv, 0, 0);
  if (t < 12.5) { const R = rng(31); for (let i = 0; i < 130; i++) { const a = R()*1.9 - .2 + (t-11.5)*.5, rr = 300 + R()*130, x = 640 - (t-11.5)*220 - Math.cos(a)*rr*1.2, y = 500 - Math.sin(a)*rr*.95, s = 1 + R()*R()*9; g.fillStyle = 'rgba(255,245,225,.75)'; g.beginPath(); g.arc(x, y, s*.6, 0, 7); g.fill(); glow(g, x, y, s*2.5, 'rgba(255,235,200,.35)'); } }
  vignette(g, .75);
  zoomBlur(g, (1 - ss(11.5, 11.75, t))*.3 + ss(13.15, 13.4, t)*.4);
}
function sPortal(g, t) {
  const k = ss(13.4, 13.9, t), R = 118 + eout((t-13.4)/.2)*16 + ein((t - 13.66)/.24)*640;
  fill(g, '#121013');
  glow(g, W/2, H/2, R*2.1, 'rgba(230,228,232,.55)');
  g.fillStyle = '#141215'; g.beginPath(); g.arc(W/2, H/2, R*1.62, 0, 7); g.lineWidth = 2; g.fillStyle = radial(g, W/2, H/2, R, R*1.55, [[0,'#ffffff'], [.45,'#b4b2b7'], [1,'rgba(18,16,19,0)']]); g.fill();
  g.save(); g.beginPath(); g.arc(W/2, H/2, R, 0, 7); g.clip(); fill(g, '#f4f4f6'); person(g, { y: 196 + (1-k)*14, s: lerp(.2, .262, eout(k)) }); g.restore();
}
/* 13.9 – 16.4  troca */
function sTroca(g, t) {
  whiteStudio(g, t);
  const k = back((t - 13.95)/.3);
  g.save(); g.globalAlpha = clamp(k); label(g, 'TRO', 540 - 260*k, 232, 150, '#302d32', 900); label(g, 'CA', 540 + 260*k, 232, 150, '#302d32', 900); g.restore();
  person(g, { y: 196 + Math.sin((t - 13.9)*5)*3, s: .272 });
  zoomBlur(g, ss(14.28, 14.4, t)*.3, 540, 380);
}
let FABRIC;
function initFabric() {
  FABRIC = makeCanvas(1600, 900); const x = FABRIC.getContext('2d'), R = rng(77);
  x.fillStyle = '#123f2c'; x.fillRect(0,0,1600,900);
  for (let i = 0; i < 90; i++) { const a = R()*1600, b = R()*900, r = 60 + R()*220; x.save(); x.translate(a,b); x.rotate(R()*3); x.scale(1, .2 + R()*.25); x.fillStyle = radial(x, 0, 0, 0, r, [[0, R() > .5 ? 'rgba(75,150,108,.32)' : 'rgba(2,20,12,.55)'], [1,'rgba(0,0,0,0)']]); x.fillRect(-r,-r,2*r,2*r); x.restore(); }
  for (let i = 0; i < 26000; i++) { x.fillStyle = R() > .5 ? 'rgba(160,230,190,.09)' : 'rgba(0,0,0,.18)'; x.fillRect(R()*1600, R()*900, 2, 2); }
}
function zipTeeth(g, pts, side) {
  for (let i = 0; i < pts.length; i++) {
    const [x, y, a] = pts[i];
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = grad(g, [[0,'#f4f5f7'], [.45,'#8d9096'], [1,'#3f4146']], 0, -9, 0, 9);
    rrect(g, -7, side*2 - 9, 14, 30*side > 0 ? 24 : 24, 4); g.translate(0, side*(side > 0 ? 0 : 6)); g.fill(); g.restore();
  }
}
function sZipper(g, t) {
  const open = ss(14.95, 16.4, t), pull = lerp(-140, 620, ss(14.55, 15.75, t)), zoom = lerp(1.45, 1, ss(15.4, 16.2, t));
  if (open > 0) sMoon(g, t); else fill(g, '#06100b');
  g.save(); g.translate(W/2, H/2); g.scale(zoom, zoom); g.rotate(lerp(.12, -.05, open)); g.translate(-W/2, -H/2);
  const cx = y => 540 + Math.sin(y/190)*26;
  const half = y => { const d = clamp((pull - y)/560); return 2 + Math.pow(d, .75)*lerp(230, 980, ein((t - 15.55)/.85)); };
  for (const side of [-1, 1]) {
    g.save(); g.beginPath(); g.moveTo(cx(-300) + side*half(-300), -300);
    for (let y = -300; y <= 760; y += 24) g.lineTo(cx(y) + side*half(y), y);
    g.lineTo(W/2 + side*1400, 760); g.lineTo(W/2 + side*1400, -300); g.closePath();
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 30; g.fillStyle = '#123f2c'; g.fill(); g.shadowBlur = 0; g.clip();
    g.drawImage(FABRIC, -260 + side*half(200)*.12, -230); g.restore();
    const pts = []; for (let y = -290; y <= 750; y += 27) pts.push([cx(y) + side*(half(y) + 4), y + (side > 0 ? 13 : 0), Math.atan2(half(y+10)*side - half(y-10)*side, -20) + Math.PI/2 + (side > 0 ? Math.PI : 0)]);
    g.fillStyle = '#082417'; g.beginPath(); for (const [x, y] of pts) g.lineTo(x + side*20, y); for (const [x, y] of pts.slice().reverse()) g.lineTo(x + side*9, y); g.fill();
    for (const [x, y] of pts) { g.save(); g.translate(x, y); g.rotate(Math.atan((half(y+10) - half(y-10))/20)*side); g.fillStyle = grad(g, [[0,'#fafbfc'], [.5,'#9a9da3'], [1,'#45474d']], 0, -9, 0, 9); rrect(g, side > 0 ? -12 : -12, -9, 24, 17, 6); g.fill(); g.restore(); }
  }
  g.save(); g.translate(cx(pull), pull);
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 18; g.shadowOffsetY = 12;
  g.fillStyle = grad(g, [[0,'#ffffff'], [.35,'#aeb1b7'], [.6,'#e9eaee'], [1,'#5d6066']], -50, -40, 50, 60);
  g.beginPath(); g.moveTo(-58, -46); g.quadraticCurveTo(0, -66, 58, -46); g.lineTo(24, 54); g.quadraticCurveTo(0, 68, -24, 54); g.closePath(); g.fill();
  rrect(g, -12, -86, 24, 46, 10); g.fill();
  g.lineWidth = 9; g.strokeStyle = g.fillStyle; rrect(g, -18, 10, 36, 96 , 17); g.stroke(); g.restore();
  g.restore();
  zoomBlur(g, (1 - ss(14.4, 14.6, t))*.3);
}
/* 16.4 – 17.9  lua (cenário gráfico) */
let MOON;
function initMoon() {
  MOON = makeCanvas(1400, 260); const x = MOON.getContext('2d'), R = rng(55);
  x.beginPath(); x.moveTo(0, 90); for (let i = 0; i <= 1400; i += 40) x.lineTo(i, 70 + Math.sin(i/230)*30 + R()*10); x.lineTo(1400, 260); x.lineTo(0, 260); x.closePath();
  x.fillStyle = grad(x, [[0,'#c9c9cd'], [.4,'#86868c'], [1,'#3c3c42']], 0, 50, 0, 260); x.fill(); x.clip();
  for (let i = 0; i < 260; i++) { const a = R()*1400, b = 70 + R()*200, r = (2 + R()*R()*46)*(b/220); x.fillStyle = 'rgba(30,30,36,.45)'; x.beginPath(); x.ellipse(a, b, r, r*.32, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(240,240,245,.4)'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(a, b+1, r, r*.32, 0, .1, 3); x.stroke(); }
  for (let i = 0; i < 9000; i++) { x.fillStyle = R() > .5 ? 'rgba(255,255,255,.13)' : 'rgba(0,0,0,.18)'; x.fillRect(R()*1400, 60 + R()*200, 2, 2); }
}
function sMoon(g, t) {
  fill(g, '#010103');
  const R = rng(8); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${R()*.8})`; g.fillRect(R()*W, R()*300, R() > .93 ? 2.5 : 1.2, R() > .93 ? 2.5 : 1.2); }
  const k = t - 16.4;
  g.drawImage(MOON, -160 - k*25, 245);
  g.fillStyle = radial(g, 900, 90, 5, 52, [[0,'#a9d2ff'], [.7,'#2e66b8'], [1,'#0b1c3a']]); g.beginPath(); g.arc(900, 90, 46, 0, 7); g.fill();
  person(g, { y: 196 + Math.sin(t*2.4)*4, s: lerp(.262, .275, clamp(k/1.5)), filter: 'saturate(.82) brightness(1.03)' });
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.beginPath(); g.ellipse(540, 188 + Math.sin(t*2.4)*4, 150, 178, 0, 0, 7); g.stroke();
  g.strokeStyle = GREEN; g.lineWidth = 4; g.beginPath(); g.ellipse(540, 188 + Math.sin(t*2.4)*4, 158, 186, 0, 3.6, 4.5); g.stroke();
}
function scanRing(g, t, cy, mid) {
  GL.begin({ eye: [0,0,723], at: [0,0,0], fov: 35, amb: [.6,.6,.62], lcol: [.6,.6,.6] });
  const y = 228 - cy, m = M.chain(M.t(0, y, 0), M.rx(-1.33), M.rz(t*1.5));
  GL.draw(GL.mesh('ringW', () => Geo.ring(268, 300, 20, 90, [.93,.93,.95])), m, { spec: .5 });
  GL.draw(GL.mesh('ringG', () => Geo.torus(302, 6, 90, 8, [.62,1,.12])), m, { emis: 1 });
  GL.draw(GL.mesh('ringD', () => Geo.torus(266, 3, 90, 8, [.15,.15,.17])), m);
  for (let i = 0; i < 8; i++) GL.draw(unit(), M.chain(m, M.rz(i*.785), M.t(284,0,12), M.s(20,46,8)), { color: [1,1,1,1], emis: .5 });
  mid(y);
}
function ringAround(g, t, cy, drawPerson) {
  scanRing(g, t, cy, () => {});
  g.save(); g.beginPath(); g.rect(0, 0, W, cy); g.clip(); g.drawImage(GL.cv, 0, 0); g.restore();
  drawPerson();
  g.save(); g.beginPath(); g.rect(0, cy, W, H - cy); g.clip(); g.drawImage(GL.cv, 0, 0); g.restore();
}
function sHall(g, t) {
  fill(g, grad(g, [[0,'#5b4632'], [.55,'#8a6a47'], [1,'#2b2016']]));
  for (let i = 0; i < 26; i++) { g.fillStyle = i%2 ? 'rgba(30,20,12,.55)' : 'rgba(215,180,130,.18)'; g.fillRect(i*28 - 10, 0, 16, H); }
  g.save(); g.translate(810, 140); g.rotate(t*.12);
  g.fillStyle = '#e9e4d6'; g.beginPath(); g.arc(0, 0, 196, 0, 7); g.fill();
  for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(0, 0, 186 - r*44, i*.3927 + .02, (i+1)*.3927 - .02); g.arc(0, 0, 148 - r*44, (i+1)*.3927 - .03, i*.3927 + .03, true); g.fillStyle = (i + r) % 2 ? '#b9e58a' : '#fbf8ec'; g.fill(); }
  g.restore(); glow(g, 810, 140, 270, 'rgba(255,240,200,.18)');
  const R = rng(15); for (let i = 0; i < 46; i++) { const x = (i < 23 ? 20 + i*15 : 700 + (i-23)*16) + R()*8, y = 250 + R()*70; g.fillStyle = '#e8dcc0'; g.fillRect(x-2, y, 4, 26); glow(g, x, y - 5, 13 + Math.sin(t*13 + i*2)*2, 'rgba(255,190,80,.95)'); g.fillStyle = '#fff3c8'; g.beginPath(); g.ellipse(x, y-5, 2, 5, 0, 0, 7); g.fill(); }
  const cy = t < 18.38 ? lerp(20, 46, ss(17.9, 18.38, t)) : lerp(46, 330, ss(18.38, 18.62, t));
  ringAround(g, t, cy, () => person(g, { y: 196, s: .272, filter: 'sepia(.22) brightness(.98)' }));
  zoomBlur(g, (1 - ss(17.9, 18.05, t))*.3);
}
function sEssa(g, t) {
  whiteStudio(g, t);
  const k = back((t - 18.62)/.28);
  g.save(); g.globalAlpha = clamp(k); label(g, 'ES', 540 - 270*k, 215, 170, '#302d32', 900); label(g, 'SA!', 540 + 285*k, 215, 170, '#302d32', 900); g.restore();
  ringAround(g, t, lerp(330, 640, ein((t - 18.6)/1)), () => person(g, { y: 196 - Math.abs(Math.sin((t - 18.6)*6))*6, s: .275 }));
  zoomBlur(g, ss(19.45, 19.6, t)*.3);
}
/* 19.6 – 27.3  cidade */
function sStreetPerson(g, t) {
  const k = (t - 19.6)/1.4;
  cityBackdrop(g, { eye: [0, 2.8, lerp(11, 7, k)], at: [0, lerp(4.6, 4.2, k), -20], bright: lerp(.55, 1, ss(19.6, 20.6, t)) });
  person(g, { y: 196, s: lerp(.262, .278, k), filter: 'brightness(.93) saturate(.95)' });
  zoomBlur(g, (1 - ss(19.6, 19.8, t))*.3 + ss(20.85, 21.0, t)*.4);
}
function sNaoExiste(g, t) {
  const k = eout((t - 21)/1.2);
  fill(g, grad(g, [[0,'#4a464c'], [.5,'#2b292e'], [1,'#111014']]));
  aerial({ eye: [0, lerp(46, 24, k), lerp(52, 30, k)], at: [0, 6, -14] });
  GL.clearDepth();
  text3d('NÃO', M.chain(M.t(0, 16.5, -4), M.rx(-.42)), 16, { pattern: 'windows', depth: .9, emis: .55 });
  text3d('EXISTE', M.chain(M.t(0, 6, -1), M.rx(-.42)), 16, { pattern: 'windows', depth: .9, emis: .55 });
  g.drawImage(GL.cv, 0, 0);
  zoomBlur(g, (1 - ss(21, 21.3, t))*.22 + ss(22.05, 22.2, t)*.35);
}
function sMaiorFace(g, t) {
  const k = t - 22.2;
  blurred(g, 5, x => cityBackdrop(x, { eye: [0, 3, 6 - k*4], at: [0, 4.4, -20] }));
  const sh = (1 - ss(0, .5, k))*9;
  person(g, { x: 540 + Math.sin(t*90)*sh, y: 214 + Math.cos(t*77)*sh, s: lerp(.33, .39, eout(k/.5)), filter: 'brightness(.95)' });
  zoomBlur(g, (1 - ss(22.2, 22.38, t))*.35 + ss(22.75, 22.9, t)*.4);
}
function sMaiorWord(g, t) {
  const k = (t - 22.9)/.6;
  fill(g, '#1c1a1f');
  aerial({ eye: [lerp(10, -6, k), lerp(40, 26, k), 26], at: [0, 0, -8], up: [lerp(.55, .2, k), 1, 0], lit: .45 });
  g.drawImage(GL.cv, 0, 0); zoomBlur(g, .16);
  g.save(); g.translate(540, 228); g.rotate(-.27); const z = lerp(.55, 1.35, eout(k)); g.scale(z, z);
  for (let i = 8; i >= 0; i--) label(g, 'MAIOR', i*1.6, i*1.6, 190, i ? '#5e5a60' : '#f7f4ee', 900); g.restore();
  zoomBlur(g, ss(23.3, 23.5, t)*.5);
}
function sFall(g, t) {
  const k = (t - 23.5)/1.5, a = k*1.5 + .3;
  fill(g, '#121115');
  const y = lerp(23, 8, eout(k));
  street({ eye: [0, y, -13], at: [0, 0, -15], up: [Math.sin(a), 0, -Math.cos(a)], fov: 86, lit: .42, lights: false });
  g.drawImage(GL.cv, 0, 0);
  const R0 = rng(12); for (let i = 0; i < 40; i++) glow(g, R0()*W, (R0()*H + k*260) % H, 8 + R0()*30, 'rgba(255,214,150,.7)', .25 + R0()*.45);
  zoomBlur(g, lerp(.1, .025, k) + (1 - ss(23.5, 23.8, t))*.3);
  const r = lerp(16, 58, ein(k)), x = 540 + Math.sin(t*3)*24, yy = lerp(150, 250, k);
  dropBall(g, x, yy, r, t);
}
function dropBall(g, x, y, r, t, inner) {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
  g.translate(x, y); g.scale(1, -1); g.drawImage(g.canvas, x - r*2.2, y - r*1.6, r*4.4, r*3.2, -r, -r, r*2, r*2); g.restore();
  if (inner) { g.save(); g.beginPath(); g.arc(x, y, r*.96, 0, 7); g.clip(); inner(); g.restore(); }
  g.fillStyle = radial(g, x, y, r*.55, r, [[0,'rgba(255,255,255,0)'], [.82,'rgba(20,20,26,.35)'], [1,'rgba(245,248,255,.85)']]);
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(x - r*.38, y - r*.45, r*.2, r*.11, -.7, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = Math.max(1, r*.04); g.beginPath(); g.arc(x, y, r*.82, .5, 2.2); g.stroke();
}
function sWet(g, t) {
  const k = (t - 25)/1;
  cityBackdrop(g, { eye: [0, 2.2, lerp(12, 9, k)], at: [0, 4.2, -20], fov: 52, lit: .42 });
  g.save(); g.globalAlpha = .38; g.filter = 'blur(1.5px)'; g.translate(0, 2*322); g.scale(1, -1); g.drawImage(GL.cv, 0, 0); g.restore();
  g.fillStyle = grad(g, [[0,'rgba(10,10,14,0)'], [1,'rgba(8,8,12,.55)']], 0, 322, 0, H); g.fillRect(0, 322, W, H - 322);
  glow(g, 540, 335, 150, 'rgba(255,235,205,.55)');
  backFigure(g, 540, 392 + k*8, lerp(135, 158, k));
  g.save(); g.globalAlpha = .3; g.translate(0, 2*(385 + k*8)); g.scale(1, -1); backFigure(g, 540, 385 + k*8, lerp(120, 140, k)); g.restore();
  zoomBlur(g, (1 - ss(25, 25.2, t))*.3);
}
function sLookUp(g, t) {
  const k = (t - 26)/1.3;
  fill(g, grad(g, [[0,'#2c292f'], [1,'#17161a']]));
  const a = lerp(-.2, 1.1, ein(k)*.6 + k*.4);
  street({ eye: [0, 2, -6], at: [0, 40, -30], up: [Math.sin(a), 0, Math.cos(a)], fov: 66, lit: .42, lights: false });
  g.drawImage(GL.cv, 0, 0);
  rain(g, t, ss(26.3, 27.2, t)*.6, 0, 250);
  zoomBlur(g, ein((t - 26.7)/.6)*.45);
}
/* 27.3 – 33.6  chuva */
function rain(g, t, amount, seed, count, size = 1) {
  if (amount <= 0) return;
  const R = rng(1000 + seed);
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const d = .3 + R()*.7, x = R()*1200 - 60, sp = 900 + R()*700, y = ((R()*700 + t*sp*d) % 640) - 100, len = (24 + R()*55)*d*size;
    g.strokeStyle = `rgba(232,236,245,${amount*(.2 + d*.45)})`; g.lineWidth = (.7 + d*2.1)*size;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - len*.07, y + len); g.stroke();
  }
  g.restore();
}
let RAINBG;
function rainBackdrop(g, t) {
  if (!RAINBG) { RAINBG = makeCanvas(W, H); const x = RAINBG.getContext('2d'); blurred(x, 3.5, c => { cityBackdrop(c, { eye: [0, 3, 6], at: [0, 4.6, -20], lit: .48 }); const R = rng(44); for (let i = 0; i < 70; i++) glow(c, R()*W, R()*H, 5 + R()*18, 'rgba(255,240,215,.8)', .25 + R()*.5); }); }
  g.drawImage(RAINBG, -20, -10, W + 40, H + 20);
}
const RAIN_STOP = 29.2;
function drops(g, t, front, cam) {
  const R = rng(front ? 71 : 72), k = ss(RAIN_STOP, RAIN_STOP + 1.1, t);
  for (let i = 0; i < (front ? 90 : 260); i++) {
    const d = front ? 1.1 + R()*1.1 : .35 + R()*.7, bx = R()*1300 - 110, by = R()*560 - 50, r = (1.6 + R()*R()*(front ? 10 : 5))*d;
    const x = 540 + (bx - 540)*cam.z + cam.x*(d - 1), y = 228 + (by - 228)*cam.z + Math.sin(t*.8 + i)*2 - (1-k)*40;
    const stretch = 1 + (1 - k)*9*d;
    g.fillStyle = `rgba(225,232,245,${.18 + d*.18})`; g.beginPath(); g.ellipse(x, y, r*.62, r*.62*stretch, .06, 0, 7); g.fill();
    if (r > 3) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.stroke(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(x - r*.2, y - r*.25, r*.16, 0, 7); g.fill(); }
  }
}
function sRain(g, t) {
  const cam = { x: Math.sin((t - 29.2)*.55)*70, z: 1 + ss(29.2, 33, t)*.1 }, frozen = t >= RAIN_STOP;
  g.save(); g.translate(-cam.x*.25, 0); rainBackdrop(g, t); g.restore();
  const amt = ss(27.3, 27.7, t);
  if (frozen) drops(g, t, false, cam); else rain(g, t, amt, 1, 420);
  person(g, { x: 540 - cam.x*.1, y: 208, s: lerp(.268, .3, ss(27.3, 33, t)), filter: 'brightness(.93) saturate(.9)' });
  if (frozen) drops(g, t, true, cam); else rain(g, t, amt, 2, 110, 1.6);
  if (t >= RAIN_STOP && t < RAIN_STOP + .5) { const k = (t - RAIN_STOP)/.5; g.strokeStyle = `rgba(255,255,255,${1-k})`; g.lineWidth = 3; g.beginPath(); g.ellipse(540, 228, eout(k)*760, eout(k)*420, 0, 0, 7); g.stroke(); }
  zoomBlur(g, (1 - ss(27.3, 27.65, t))*.4);
}
function sDroplet(g, t) {
  const k = ss(32.7, 33.25, t), clay = ss(33.2, 33.45, t);
  sRain(g, Math.min(t, 33));
  g.fillStyle = `rgba(8,8,12,${k*.2})`; g.fillRect(0, 0, W, H);
  const r = lerp(12, 150, eout(k)) + ein((t - 33.38)/.22)*560;
  dropBall(g, 540, lerp(300, 228, k), r, t, () => {
    g.save(); g.translate(540, 228); g.scale(1, -1); g.translate(-540, -228);
    fill(g, clay > .5 ? '#e9e9ec' : '#3a363c'); if (clay <= .5) rainBackdrop(g, t);
    person(g, { y: 196, s: .19 + r*.0004, src: clay > .5 ? WIRE : PERSON });
    g.restore();
  });
}
/* 33.6 – 36.7  modela, ilumina, filma */
function wireCity(g, t) {
  fill(g, grad(g, [[0,'#f3f3f5'], [.7,'#e4e4e8'], [1,'#f0f0f2']]));
  const vx = 540, vy = 250, line = (a,b,c,d) => { g.beginPath(); g.moveTo(a,b); g.lineTo(c,d); g.stroke(); };
  g.strokeStyle = 'rgba(85,85,95,.45)'; g.lineWidth = 1;
  for (let i = -14; i <= 14; i++) line(vx + i*6, vy + 40, vx + i*130, H + 60);
  for (let j = 0; j < 9; j++) { const y = vy + 40 + Math.pow(j/8, 2)*190; line(0, y, W, y); }
  const R = rng(19);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const d0 = 1 + i*.62, d1 = d0 + .52, h = 250 + R()*260, x0 = vx + s*640/d0, x1 = vx + s*640/d1;
    const top0 = vy - h/d0, top1 = vy - h/d1, b0 = vy + 230/d0, b1 = vy + 230/d1;
    g.fillStyle = i%2 ? '#d9d9de' : '#cecfd4'; g.beginPath(); g.moveTo(x0, top0); g.lineTo(x1, top1); g.lineTo(x1, b1); g.lineTo(x0, b0); g.closePath(); g.fill(); g.stroke();
    for (let q = 1; q < 14; q++) line(x0, lerp(top0, b0, q/14), x1, lerp(top1, b1, q/14));
    for (let q = 1; q < 6; q++) line(lerp(x0, x1, q/6), lerp(top0, top1, q/6), lerp(x0, x1, q/6), lerp(b0, b1, q/6));
  }
  for (const [x, w] of [[120, 130], [260, 90], [760, 90], [870, 130]]) { g.fillStyle = '#bfc0c6'; rrect(g, x, 390, w, 30, 12); g.fill(); g.stroke(); rrect(g, x + w*.2, 370, w*.55, 26, 10); g.fill(); g.stroke(); }
}
function sModel(g, t) {
  const k = (t - 33.6)/1;
  wireCity(g, t);
  person(g, { y: 196, s: lerp(.27, .29, k), src: WIRE });
  const sx = lerp(-100, 1200, ss(34.3, 34.62, t));
  if (sx > 0) { g.save(); g.beginPath(); g.rect(0, 0, sx, H); g.clip(); sIlum(g, t); g.restore(); g.fillStyle = GREEN; g.fillRect(sx - 2, 0, 4, H); }
}
function sIlum(g, t) {
  const b = ss(34.65, 35.45, t);
  cityBackdrop(g, { eye: [0, 3, 8], at: [0, 4.4, -20], bright: lerp(.16, .95, b), lit: lerp(.06, .4, b), lights: b > .35 });
  g.fillStyle = `rgba(0,0,0,${(1-b)*.45})`; g.fillRect(0, 0, W, H);
  person(g, { y: 196, s: .282, filter: `brightness(${lerp(.3, .96, ss(34.75, 35.4, t)).toFixed(2)}) saturate(${lerp(.4, 1, b).toFixed(2)})` });
}
function sFilm(g, t) {
  const k = ss(35.5, 36.25, t), dive = ein((t - 36.3)/.42);
  blurred(g, 4, x => cityBackdrop(x, { eye: [0, 3, 8], at: [0, 4.4, -20] }));
  const s = lerp(1.75, .9, eout(k)) + dive*6;
  const R = 190*s;
  g.save(); g.translate(540, 232);
  g.fillStyle = '#131315'; g.beginPath(); g.arc(0, 0, R*1.18, 0, 7); g.fill();
  g.strokeStyle = '#34343a'; g.lineWidth = R*.035; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(0, 0, R*1.12, i*.0698 + t*.4, i*.0698 + .03 + t*.4); g.stroke(); }
  for (const [rr, w, c] of [[1.0, .14, '#1f3306'], [.9, .035, GREEN], [.76, .11, '#2c4a08'], [.63, .025, GREEN], [.52, .09, '#17230a'], [.4, .02, GREEN]]) { g.strokeStyle = c; g.lineWidth = R*w; g.beginPath(); g.arc(0, 0, R*rr, 0, 7); g.stroke(); }
  g.restore();
  g.save(); g.beginPath(); g.arc(540, 232, R*.39, 0, 7); g.clip(); fill(g, '#4a4a52'); rainBackdrop(g, t);
  person(g, { y: 232 - 8*s, s: .16*s + .06, filter: 'brightness(.97)' }); g.restore();
  g.save(); g.translate(540, 232); g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineCap = 'round'; g.lineWidth = R*.06;
  g.beginPath(); g.arc(0, 0, R*.76, 3.35, 3.95); g.stroke(); g.lineWidth = R*.035; g.beginPath(); g.arc(0, 0, R*.84, -.45, .15); g.stroke();
  label(g, MODEL, 0, -R*1.09, R*.085, '#fff', 700); label(g, '55mm  T1.4', 0, R*1.09, R*.075, '#ddd', 600); g.restore();
  if (dive > .25) { glow(g, 540, 232, 500, 'rgba(150,255,30,.5)', dive); }
  zoomBlur(g, (1 - ss(35.5, 35.7, t))*.3 + dive*.4);
}
/* 36.7 – 40.0  linha do tempo */
let TL;
function initTimeline() {
  const clip = (txt, bg, fg) => { const c = makeCanvas(512, 128), x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0,0,512,128); label(x, txt, 256, 66, 74, fg, 800); return GL.texture(c); };
  const thumb = src => { const c = makeCanvas(512, 256), x = c.getContext('2d'); x.fillStyle = '#17171c'; x.fillRect(0,0,512,256); const s = .2; x.drawImage(src, 256 - P.fx*s, 110 - P.fy*s, P.w*s, P.h*s); x.strokeStyle = '#eee'; x.lineWidth = 8; x.strokeRect(0,0,512,256); return GL.texture(c); };
  TL = { labels: [['modela','#f2f2f4','#141418'], ['ilumina','#9dff1f','#101800'], ['filma','#f2f2f4','#141418'], ['edita','#9dff1f','#101800'], ['esse rosto','#f2f2f4','#141418']].map(a => clip(...a)), thumbs: [thumb(WIRE), thumb(GRAY), thumb(PERSON), thumb(PERSON)] };
}
function sTimeline(g, t) {
  const k = (t - 36.7)/3.3;
  fill(g, grad(g, [[0,'#222225'], [1,'#08080a']]));
  const land = ss(39.35, 40, t);
  const x = lerp(-14, 13, ss(0, 1, k*.92));
  const eye = [lerp(x - 5, 16.4, land), lerp(8.5 - k*1.5, 9, land), lerp(8.5, .11, land)];
  GL.begin({ eye, at: [lerp(x + 1.5, 16.4, land), 0, lerp(-1, .1, land)], up: [lerp(.18, 0, land), 1, 0], fov: 42, amb: [.6,.6,.62], lcol: [.6,.6,.6], fog: [18, 52], fogc: [.05,.05,.06] });
  box(0, -.45, 0, 80, .3, 24, [.09,.09,.1], { spec: .4 });
  for (let i = -26; i <= 26; i++) box(i*1.5, -.28, -.5, .04, .02, 16, [.22,.22,.25], { emis: .2 });
  TL.labels.forEach((tex, i) => { const cx = -13 + i*7.2; box(cx, 0, -4.2, 4.6, .5, 1.3, [.3,.3,.33]); GL.draw(uplane(), M.chain(M.t(cx, .27, -4.2), M.rx(-1.5708), M.s(4.5,1.2,1)), { tex, emis: .25 }); });
  for (let i = 0; i < 9; i++) { const cx = -20 + i*5.4; box(cx, -.1, -1.7, 5.1, .2, 2.7, [.7,.7,.74]); GL.draw(uplane(), M.chain(M.t(cx, .02, -1.7), M.rx(-1.5708), M.s(4.9,2.5,1)), { tex: TL.thumbs[i % 4], emis: .2 }); }
  for (const [z, col, amp, seed] of [[1.2, [.62,1,.12], 2.1, 1], [3.8, [.75,.76,.8], 1.0, 2]]) {
    const R = rng(seed*31);
    for (let i = -90; i <= 90; i++) { const h = .15 + Math.abs(Math.sin(i*.19*seed) * .7 + R()*.5)*amp*(.6 + .4*Math.sin(i*.7 + t*9)); box(i*.25, h/2 - .3, z, .17, h, .9, col, { emis: seed === 1 ? .35 : .05 }); }
  }
  GL.draw(uplane(), M.chain(M.t(16.4, .04, .1), M.rx(-1.5708), M.s(7.2,3.6,1)), { tex: TL.thumbs[2], emis: .4 });
  const ph = x + 1.5 + Math.sin(t*2)*.4;
  box(ph, .2, -.5, .12, .9, 12, [.62,1,.12], { emis: 1.3, color: [.62,1,.12,1 - land] });
  box(ph, 1.9, -6, .12, 3.6, .12, [.62,1,.12], { emis: 1.3 });
  GL.draw(GL.mesh('tlring', () => Geo.ring(1.55, 1.75, .1, 60)), M.chain(M.t(2, 1.3, .2), M.rx(-1.2), M.rz(t*2)), { color: [.62,1,.12,1 - land], emis: 1 });
  g.drawImage(GL.cv, 0, 0);
  zoomBlur(g, (1 - ss(36.7, 37.15, t))*.5);
  g.save(); g.globalAlpha = ss(39.75, 40, t); sDark(g, 40); g.restore();
}
/* 40.0 – 42.4  "esse rosto" */
function darkStudio(g) { fill(g, '#0b0c11'); glow(g, 620, 190, 430, 'rgba(70,80,105,.5)'); }
function sDark(g, t) {
  const k = ss(40, 42.4, t);
  darkStudio(g);
  const o = { y: lerp(196, 200, k), s: lerp(.33, .37, k) };
  person(g, Object.assign({ filter: 'brightness(.95) contrast(1.04)' }, o));
  const a = ss(40.75, 41.0, t), b = ss(41.4, 41.7, t);
  if (a > 0 && b < 1) {
    const y0 = b*H, y1 = a*H;
    g.save(); g.beginPath(); g.rect(0, y0, W, y1 - y0); g.clip(); darkStudio(g); person(g, Object.assign({ src: WIRE, filter: 'brightness(.88)' }, o)); g.restore();
    g.fillStyle = GREEN; if (a < 1) g.fillRect(260, y1 - 2, 560, 3); if (b > 0) g.fillRect(260, y0 - 1, 560, 3);
  }
  zoomBlur(g, ss(42.25, 42.4, t)*.3);
}
/* 42.4 – 48.4  macro (ampliação da própria foto) */
function macro(g, t, keys, rot) {
  let i = 0; while (i < keys.length - 2 && t > keys[i+1][0]) i++;
  const [t0, ...a] = keys[i], [t1, ...b] = keys[i+1], k = ss(t0, t1, t);
  const fx = lerp(a[0], b[0], k), fy = lerp(a[1], b[1], k), s = Math.exp(lerp(Math.log(a[2]), Math.log(b[2]), k)), r = lerp(a[3], b[3], k);
  const layer = (x, filt) => { x.save(); x.translate(540, 228); x.rotate(r); x.filter = filt; x.drawImage(PERSON, -(fx + OFF)*s, -fy*s, P.w*s, P.h*s); x.restore(); };
  darkStudio(g); layer(g, 'blur(7px) brightness(.8)');
  const c = scratch, x = c.getContext('2d'); x.clearRect(0, 0, W, H); layer(x, 'contrast(1.08) saturate(1.05)');
  x.globalCompositeOperation = 'destination-in'; x.fillStyle = radial(x, 540, 228, 110, 430, [[0,'rgba(0,0,0,1)'], [1,'rgba(0,0,0,0)']]); x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
  g.drawImage(c, 0, 0); vignette(g, .55);
}
function sMacro(g, t) {
  macro(g, t, [[42.4, 580, 660, .37, 0], [43.0, 420, 560, 1.0, -.45], [43.8, 330, 530, 1.5, -.9], [44.5, 440, 508, 3.6, -.3], [45.0, 450, 505, 3.9, -.2],
    [45.8, 520, 190, 2.0, .35], [46.5, 700, 230, 2.3, .6], [47.2, 560, 860, 2.0, -.25], [48.4, 580, 1005, 2.9, -.45]]);
  const gg = ss(47.2, 48.4, t);
  if (gg > 0) { g.save(); g.globalAlpha = gg; fill(g, '#8d8d92'); pinWall(g, t, { fy: 960 - ss(47.6, 48.6, t)*200, s: lerp(2.6, 1.1, ss(47.6, 48.6, t)), rot: -.4*(1 - ss(47.8, 48.6, t)) }); g.restore(); }
}
/* parede de pinos: relevo gráfico a partir da luminância */
function pinWall(g, t, o) {
  const { fx = P.fx, fy = P.fy + 100, s = .34, rot = 0 } = o, { c, cols, rows, d } = PINS;
  g.save(); g.translate(540, 228); g.rotate(rot); g.scale(s, s); g.translate(-fx, -fy);
  const step = c, r = c*.56, hw = 640/s + 40, hh = 330/s + 60;
  const i0 = Math.floor((fx - hw)/step), i1 = Math.ceil((fx + hw)/step), j0 = Math.floor((fy - hh)/step), j1 = Math.ceil((fy + hh)/step);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const inside = i >= 0 && i < cols && j >= 0 && j < rows, k = (j*cols + i)*4, al = inside ? d[k+3]/255 : 0;
    const l = al > .5 ? (d[k]*.3 + d[k+1]*.59 + d[k+2]*.11)/255 : .5;
    const lift = al > .5 ? 7 + l*9 : Math.sin(Math.hypot(i*c - P.fx, j*c - P.fy)*.035 - t*7)*1.6;
    const x = i*c + (j & 1)*c*.5 - lift*.35, y = j*c - lift;
    const v = al > .5 ? Math.round(8 + Math.pow(l, .85)*255) : Math.round(140 + lift*9);
    g.fillStyle = `rgba(0,0,0,.45)`; g.beginPath(); g.arc(x + lift*.55 + 1.5, y + lift + 2, r, 0, 7); g.fill();
    g.fillStyle = `rgb(${v},${v},${v+4})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    if (s > .75) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x - r*.3, y - r*.3, r*.32, 0, 7); g.fill(); }
  }
  g.restore();
}
function sPins(g, t) {
  const k = ss(48.4, 50, t);
  fill(g, '#8d8d92');
  const pop = ss(48.6, 49.0, t);
  pinWall(g, t, { fy: P.fy + 90, s: lerp(.42, .3, k), rot: 0 });
  /* anéis verdes atrás da cabeça */
  const c = scratch, x = c.getContext('2d'); x.clearRect(0, 0, W, H);
  for (let i = 0; i < 4; i++) { const rr = 130 + ((i*75 + (t - 48.6)*110) % 300); x.strokeStyle = GREEN; x.lineWidth = 20; x.globalAlpha = pop*clamp((430 - rr)/220); x.beginPath(); x.arc(540, 200, rr, 0, 7); x.stroke(); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out'; const s = lerp(.42, .3, k); x.drawImage(PERSON, 540 - P.fx*s, 228 - (P.fy + 90)*s, P.w*s, P.h*s); x.globalCompositeOperation = 'source-over';
  g.drawImage(c, 0, 0); vignette(g, .35);
}
function pinField(g, t, height, color) {
  for (let j = 0; j <= 58; j++) for (let i = 0; i <= 136; i++) {
    const x = i*8 + (j & 1)*4, y = j*8, h = height(x - 540, y - 228), v = color(x - 540, y - 228, h);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x + h*.4 + 1, y + h*.6 + 1.5, 4.2, 0, 7); g.fill();
    g.fillStyle = v; g.beginPath(); g.arc(x - h*.2, y - h*.4, 4.4, 0, 7); g.fill();
  }
}
function sSwirl(g, t) {
  fill(g, '#7e7e83');
  const green = 1 - ss(50.3, 50.75, t), calm = ss(50.55, 51.0, t);
  pinField(g, t, (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x); return Math.sin(a*3 + r*.028 - (t - 50)*9)*9*(1 - calm)*clamp(r/80); },
    (x, y, h) => { const r = Math.hypot(x, y), v = 148 + h*10 - (r < 46 ? (46 - r)*2.6 : 0); return green > clamp(r/700) ? `rgb(${Math.round(v*.36)},${Math.round(v*.9)},${Math.round(v*.08)})` : `rgb(${v|0},${v|0},${(v+4)|0})`; });
  if (green > 0) { const R = rng(66); g.lineWidth = 2; for (let i = 0; i < 420; i++) { const a = R()*6.283 + (t - 50)*2, r0 = 40 + R()*320, len = 20 + R()*90; g.strokeStyle = `rgba(${150 + R()*60|0},255,30,${green*R()*.8})`; g.beginPath(); g.moveTo(540 + Math.cos(a)*r0, 228 + Math.sin(a)*r0); g.lineTo(540 + Math.cos(a + .12)*(r0 + len), 228 + Math.sin(a + .12)*(r0 + len)); g.stroke(); } }
  vignette(g, .45); zoomBlur(g, (1 - ss(50, 50.25, t))*.35);
}
function sCursor(g, t) {
  fill(g, '#8a8a8f');
  const rise = eout((t - 51)/.7), grow = ein((t - 52.0)/.4);
  pinField(g, t, (x, y) => Math.sin(Math.hypot(x, y)*.04 - t*6)*1.2, (x, y, h) => { const v = 146 + h*8 | 0; return `rgb(${v},${v},${v+4})`; });
  const w = 40 + grow*280, hgt = 92 + grow*700, lift = rise*16;
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(540 - w/2 + lift, 228 - hgt/2 + lift, w, hgt);
  g.fillStyle = '#4c7d0c'; g.fillRect(540 - w/2 - lift*.3 + 6, 228 - hgt/2*rise + 6, w, hgt*rise);
  g.fillStyle = GREEN; g.fillRect(540 - w/2 - lift*.3, 228 - hgt/2*rise, w, hgt*rise);
  g.fillStyle = 'rgba(0,60,0,.18)'; for (let y = 228 - hgt/2; y < 228 + hgt/2; y += 7) g.fillRect(540 - w/2 - lift*.3, y, w, 2);
  vignette(g, .4);
}
/* 52.2 – 54.4  o pedido sendo digitado */
const PROMPT = ['preciso que você gere uma cena de mim', `falando tudo que você ${MODEL} pode fazer`, 'usando mto 3D, imersão. me surpreenda'];
const typed = t => { const total = PROMPT.join('').length; return Math.floor(total*clamp(.02*ss(52.2, 52.45, t) + ss(52.35, 53.55, t)*.98)); };
function sType(g, t) {
  fill(g, '#030304');
  const n = typed(t); let left = n;
  const meas = g; meas.font = FONT(38, 600);
  const x0 = 540 - Math.max(...PROMPT.map(l => meas.measureText(l).width))/2, ys = [168, 222, 276];
  let cur = [x0, ys[0]];
  const lines = PROMPT.map((l, i) => { const part = l.slice(0, Math.max(0, left)); if (left > 0) { meas.font = FONT(38, 600); cur = [x0 + meas.measureText(part).width + 6, ys[i]]; } left -= l.length; return part; });
  const zoomOut = ss(53.05, 53.5, t), z = lerp(lerp(3.6, 1.7, ss(52.3, 52.9, t)), 1, zoomOut), cx = lerp(cur[0], 540, zoomOut), cy = lerp(cur[1], 228, zoomOut);
  const scroll = ein((t - 53.85)/.55)*520;
  g.save(); g.translate(540, 228); g.scale(z, z); g.translate(-cx, -cy - scroll);
  lines.forEach((l, i) => label(g, l, x0, ys[i], 38, '#f4f4f6', 600, 'left'));
  g.fillStyle = GREEN; if (t < 53.6 || Math.floor(t*4) % 2) g.fillRect(cur[0], cur[1] - 22, 12, 42);
  g.restore();
  if (scroll > 0) {
    const R = rng(Math.floor(t*14)); const code = 'const cena = render(rosto, voz, luz); câmera.filma(); função edita() { pixels += 3D; } ';
    g.font = FONT(15, 600); g.textAlign = 'left';
    for (let j = 0; j < 40; j++) { const y = H - scroll*1.05 + j*16; if (y < -20 || y > H) continue; g.fillStyle = R() > .9 ? 'rgba(157,255,31,.85)' : `rgba(220,220,225,${.2 + R()*.5})`; const o = R()*code.length | 0; g.fillText((code.slice(o) + code + code).slice(0, 140), 40 + R()*60, y); }
    whip(g, 0, scroll*.09);
  }
}
/* 54.4 – 59.3  a cidade na mão */
function miniCity(t, scale, yy) {
  GL.begin({ eye: [0, 210, 700], at: [0, 0, 0], fov: 36, amb: [.75,.75,.78], lcol: [.6,.6,.6], lit: .5 });
  const m = M.chain(M.t(-15, yy - 22, 80), M.ry(t*.5), M.s(scale));
  GL.draw(GL.mesh('disk', () => Geo.xform(Geo.cyl(1, .09, 64, [.14,.14,.16]), M.rx(1.5708))), M.chain(m, M.s(100)), { spec: .6 });
  GL.draw(GL.mesh('diskG', () => Geo.xform(Geo.torus(100, 2.5, 64, 8, [.62,1,.12]), M.rx(1.5708))), m, { emis: .9 });
  GL.draw(GL.mesh('minicity', () => { const R = rng(90), o = []; for (let x = -84; x <= 84; x += 17) for (let z = -84; z <= 84; z += 17) { if (Math.hypot(x, z) > 88) continue; const c = Math.max(0, 1 - Math.hypot(x, z)/95), h = 8 + R()*30 + c*c*R()*150; o.push(...Geo.xform(Geo.box(12, h, 12), M.t(x, h/2 + 5, z), (v => [v, v, v*1.04])(.42 + R()*.4))); o.push(...Geo.xform(Geo.box(3, h*.18, 3), M.t(x, h*1.09 + 5, z), [.6,.6,.65])); } return Geo.xform(o, M.s(1/11)); }), M.chain(m, M.s(11)), { mode: 1 });
}
function sHold(g, t) {
  fill(g, grad(g, [[0,'#e9e9ec'], [1,'#cfcfd4']]));
  g.fillStyle = `rgba(30,30,38,${ss(55.6, 56.8, t)*.36})`; g.fillRect(0, 0, W, H);
  const zoom = ss(56.7, 57.4, t);
  person(g, { y: lerp(150, 120, zoom), s: lerp(.215, .27, zoom), filter: `brightness(${(1 - ss(55.6, 56.8, t)*.08).toFixed(2)})` });
  const a = back((t - 54.75)/.7);
  if (a > 0) { miniCity(t, clamp(a, 0, 1.2)*(lerp(.72, 1.08, ss(55.3, 56.6, t)) + ein((t - 56.75)/.65)*2.1), -100 - zoom*40); g.drawImage(GL.cv, 0, 0); }
  zoomBlur(g, (1 - ss(54.4, 54.6, t))*.3 + ein((t - 57.05)/.35)*.5);
}
function sDive(g, t) {
  const k = eout((t - 57.4)/1.9);
  fill(g, '#242227');
  aerial({ eye: [0, lerp(9, 36, k), lerp(16, 38, k)], at: [0, lerp(2, 0, k), lerp(-2, -14, k)], lit: .4 });
  g.drawImage(GL.cv, 0, 0); zoomBlur(g, lerp(.2, 0, ss(57.4, 58.6, t)));
}
/* 59.3 – fim  título */
function sTitle(g, t) {
  const black = ss(61.7, 62.2, t), z = 1 + (t - 59.3)*.012;
  fill(g, '#1c1b20');
  aerial({ eye: [0, 40 + (t - 59.3)*.8, 42], at: [0, 0, -16], lit: .26, dim: .72 }); g.drawImage(GL.cv, 0, 0);
  g.fillStyle = `rgba(3,2,4,${black})`; g.fillRect(0, 0, W, H);
  const words = MODEL.split(' ');
  g.save(); g.translate(540, 228); g.scale(z, z);
  words.forEach((w, i) => {
    const at = 59.4 + i*.45; if (t < at) return;
    const k = eout((t - at)/.45), tex = textTex(w, '#ffffff', 900, 'windows').canvas, h = 232, tw = h*tex.width/tex.height, y = (i ? 78 : -80);
    g.globalAlpha = k; g.shadowColor = 'rgba(255,255,255,.55)'; g.shadowBlur = 10 + black*22;
    g.drawImage(tex, -tw/2*lerp(1.3, 1, k), y - h/2*lerp(1.3, 1, k), tw*lerp(1.3, 1, k), h*lerp(1.3, 1, k));
  });
  g.restore();
  g.fillStyle = `rgba(0,0,0,${ss(63.75, 64.35, t)})`; g.fillRect(0, 0, W, H);
}

const TIMELINE = [
  [0, sAperture], [.42, sRings], [1.0, sBarrel], [1.9, sClapFly], [2.42, sSlate], [4.0, sRig], [6.0, sStudio], [8.4, sCloudClose], [9.0, sCloudWide],
  [11.5, sLetters], [13.4, sPortal], [13.9, sTroca], [14.4, sZipper], [16.4, sMoon], [17.9, sHall], [18.6, sEssa], [19.6, sStreetPerson],
  [21.0, sNaoExiste], [22.2, sMaiorFace], [22.9, sMaiorWord], [23.5, sFall], [25.0, sWet], [26.0, sLookUp], [27.3, sRain], [32.7, sDroplet],
  [33.6, sModel], [34.62, sIlum], [35.5, sFilm], [36.72, sTimeline], [40.0, sDark], [42.4, sMacro], [48.4, sPins], [50.0, sSwirl], [51.0, sCursor],
  [52.2, sType], [54.4, sHold], [57.4, sDive], [59.3, sTitle],
];
function sceneAt(t) { let f = TIMELINE[0][1]; for (const [at, fn] of TIMELINE) if (t >= at) f = fn; return f; }

/* ---------- montagem do quadro ---------- */
const band = makeCanvas(W, H), bg = band.getContext('2d'), acc = makeCanvas(W, H), ag = acc.getContext('2d');
const BLUR = [[.42,1.9],[1.9,3.0],[4.55,5.8],[11.5,13.4],[22.9,23.5],[36.72,37.6],[57.4,58.6]];
let GRAIN;
function init(img) {
  initPerson(img); initClouds(); initSlates(); initFabric(); initMoon(); initTimeline();
  GRAIN = makeCanvas(W + 64, H + 64); const x = GRAIN.getContext('2d'), d = x.createImageData(GRAIN.width, GRAIN.height), R = rng(123);
  for (let i = 0; i < d.data.length; i += 4) { const v = R()*255; d.data[i] = d.data[i+1] = d.data[i+2] = v; d.data[i+3] = 255; }
  x.putImageData(d, 0, 0);
}
function drawBand(g, t, scene) { g.setTransform(1,0,0,1,0,0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.clearRect(0,0,W,H); g.save(); scene(g, t); g.restore(); }
function renderFrame(out, t) {
  const scene = sceneAt(t);
  if (BLUR.some(([a, b]) => t >= a && t < b)) {
    for (let i = 0; i < 3; i++) { drawBand(bg, t + i/(FPS*4), sceneAt(t)); ag.globalAlpha = 1/(i+1); ag.drawImage(band, 0, 0); }
    bg.clearRect(0,0,W,H); bg.drawImage(acc, 0, 0);
  } else drawBand(bg, t, scene);
  const f = Math.floor(t*FPS);
  bg.save(); bg.globalAlpha = .07; bg.globalCompositeOperation = 'overlay'; bg.drawImage(GRAIN, -((f*37)%64), -((f*53)%64)); bg.restore();
  out.fillStyle = '#000'; out.fillRect(0, 0, OUT_W, OUT_H); out.drawImage(band, 0, BAND_Y);
  for (const [a, b, text] of CAPTIONS) if (t >= a - .05 && t <= b + .1) {
    out.globalAlpha = ss(a - .05, a + .08, t)*(1 - ss(b - .02, b + .1, t)); label(out, text, OUT_W/2, 1254, 34, '#fff', 600); out.globalAlpha = 1;
  }
}
