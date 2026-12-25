/* Os "filmes": animações originais desenhadas em canvas, projetadas na tela.
   Também gera o som (projetor + música) sem precisar de arquivos de áudio. */
(function () {
  'use strict';
  const W = 1280;
  const H = 560;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');

  let filmId = 'lua';
  let playing = false;
  let time = 0;

  const rand = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const FILM_LIGHT = { lua: 0x8fa8ff, mare: 0x6fd0d8, neon: 0xff6fb0 };
  const TITLES = Object.fromEntries(Catalog.FILMS.map((f) => [f.id, f.title]));

  function sky(top, bottom) {
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
  }

  function disc(x, y, r, color) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  function hills(base, amp, speed, t, color) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) {
      const u = (x + t * speed) / 180;
      g.lineTo(x, base + Math.sin(u) * amp + Math.sin(u * 2.3) * amp * 0.4);
    }
    g.lineTo(W, H);
    g.fill();
  }

  const scenes = {
    lua(t) {
      sky('#0b1033', '#3b4a8f');
      for (let i = 0; i < 140; i++) {
        g.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.5 + i));
        disc((rand(i) * W + t * 3) % W, rand(i + 500) * H * 0.7, 1 + rand(i + 900) * 2, '#fff');
      }
      g.globalAlpha = 1;
      disc(960, 150, 92, '#fdf3c8');
      disc(930, 125, 18, '#e8d99b');
      disc(990, 180, 26, '#e8d99b');
      const bx = 250 + Math.sin(t * 0.25) * 90 + Math.min(t * 14, 380);
      const by = 300 - Math.min(t * 5, 130) + Math.sin(t * 1.2) * 12;
      g.strokeStyle = '#f4e4c1';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(bx - 40, by + 40); g.lineTo(bx - 14, by + 108);
      g.moveTo(bx + 40, by + 40); g.lineTo(bx + 14, by + 108);
      g.stroke();
      disc(bx, by, 66, '#d94f3d');
      g.fillStyle = '#f4b942';
      g.beginPath();
      g.ellipse(bx, by, 24, 66, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#6b3f1f';
      g.fillRect(bx - 18, by + 106, 36, 28);
      hills(440, 40, 12, t, '#1d2457');
      hills(490, 30, 28, t, '#0c0f2a');
    },
    mare(t) {
      sky('#f2b880', '#3f7f93');
      disc(330, 250 + Math.min(t * 2, 60), 80, '#fff0c2');
      const beam = Math.sin(t * 0.8);
      g.fillStyle = 'rgba(255,240,190,.28)';
      g.beginPath();
      g.moveTo(1040, 168);
      g.lineTo(1040 - 900 * Math.sign(beam || 1), 120 + beam * 60);
      g.lineTo(1040 - 900 * Math.sign(beam || 1), 240 + beam * 60);
      g.fill();
      g.fillStyle = '#f5ead8';
      g.fillRect(1015, 180, 50, 220);
      g.fillStyle = '#b8322a';
      for (let y = 215; y < 390; y += 70) g.fillRect(1015, y, 50, 32);
      g.fillRect(1005, 150, 70, 34);
      disc(1040, 168, 12, '#ffe9a0');
      hills(370, 10, 40, t, '#2c6e80');
      const x = 160 + (t * 22) % 800;
      const y = 392 + Math.sin(t * 2) * 8;
      g.fillStyle = '#3b1f1a';
      g.beginPath(); g.moveTo(x - 70, y); g.lineTo(x + 70, y); g.lineTo(x + 45, y + 30); g.lineTo(x - 45, y + 30); g.fill();
      g.fillStyle = '#fbf3e2';
      g.beginPath(); g.moveTo(x, y - 110); g.lineTo(x + 56, y - 8); g.lineTo(x, y - 8); g.fill();
      hills(435, 14, 70, t, '#1b5266');
      hills(485, 18, 110, t, '#0e3445');
    },
    neon(t) {
      sky('#14042b', '#7a1e63');
      disc(640, 320, 170, '#ff8a5c');
      g.fillStyle = '#4a1150';
      for (let y = 290; y < 470; y += 26) g.fillRect(440, y, 400, 4 + (y - 290) / 18);
      for (let i = 0; i < 26; i++) {
        const w = 60 + rand(i) * 60;
        const h = 70 + rand(i + 40) * 180;
        const x = ((i * 110 - t * 24) % (W + 220) + W + 220) % (W + 220) - 110;
        g.fillStyle = '#12051f';
        g.fillRect(x, 390 - h, w, h);
        g.fillStyle = i % 2 ? '#47e6ff' : '#ff5fc0';
        for (let k = 0; k < 10; k++) {
          if (rand(i * 17 + k) > 0.45) g.fillRect(x + 10 + (k % 3) * 18, 400 - h + Math.floor(k / 3) * 26, 8, 10);
        }
      }
      g.fillStyle = '#0a0412';
      g.fillRect(0, 390, W, H - 390);
      g.strokeStyle = '#ff5fc0';
      g.lineWidth = 3;
      for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(640 + i * 20, 390); g.lineTo(640 + i * 190, H); g.stroke(); }
      for (let i = 0; i < 7; i++) {
        const p = ((i / 7 + t * 0.22) % 1) ** 2;
        g.beginPath(); g.moveTo(0, 390 + p * 170); g.lineTo(W, 390 + p * 170); g.stroke();
      }
    },
  };

  function leader(t) {
    const n = 3 - Math.floor(t);
    g.fillStyle = '#d9d2c0';
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,.18)';
    g.beginPath();
    g.moveTo(W / 2, H / 2);
    g.arc(W / 2, H / 2, W, -Math.PI / 2, -Math.PI / 2 + (t % 1) * Math.PI * 2);
    g.fill();
    g.strokeStyle = '#2a241c';
    g.lineWidth = 6;
    for (const r of [150, 205]) { g.beginPath(); g.arc(W / 2, H / 2, r, 0, Math.PI * 2); g.stroke(); }
    g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke();
    g.fillStyle = '#2a241c';
    g.font = '600 220px "Bodoni Moda", serif';
    g.fillText(String(n), W / 2, H / 2 + 8);
  }

  function draw() {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (!playing) {
      g.fillStyle = '#e9e4d6';
      g.fillRect(0, 0, W, H);
      return;
    }
    if (time < 3) leader(time);
    else {
      const t = time - 3;
      scenes[filmId](t);
      if (t < 6) {
        g.globalAlpha = Math.min(1, t, 6 - t);
        g.fillStyle = '#fff8e8';
        g.shadowColor = 'rgba(0,0,0,.6)';
        g.shadowBlur = 18;
        g.font = 'italic 400 84px "Bodoni Moda", serif';
        g.fillText(TITLES[filmId], W / 2, 96);
        g.shadowBlur = 0;
        g.globalAlpha = 1;
      }
    }
    // riscos e poeira de película
    g.fillStyle = 'rgba(255,255,255,.35)';
    const seed = Math.floor(time * 12);
    for (let i = 0; i < 6; i++) g.fillRect(rand(seed + i) * W, rand(seed + i + 9) * H, 2, 2 + rand(seed + i + 3) * 14);
  }

  /* ---------- som ---------- */
  let audio = null;
  let master = null;
  let timer = null;
  let muted = false;
  const MELODIES = { lua: [523, 659, 784, 659, 880, 784, 659, 587], mare: [392, 440, 523, 440, 349, 392, 330, 294], neon: [220, 262, 330, 262, 196, 247, 294, 247] };

  function tone(freq, when, len, gain, type) {
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0.0001, when);
    amp.gain.exponentialRampToValueAtTime(gain, when + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + len);
    osc.connect(amp).connect(master);
    osc.start(when);
    osc.stop(when + len);
  }

  function startSound() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      master = audio.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(audio.destination);
    } catch { return; }
    let step = 0;
    timer = setInterval(() => {
      const now = audio.currentTime;
      for (let i = 0; i < 4; i++) tone(90, now + i * 0.11, 0.025, 0.02, 'square'); // projetor
      if (time > 3) tone(MELODIES[filmId][step++ % 8], now, 0.9, 0.06, filmId === 'neon' ? 'sawtooth' : 'sine');
      else tone(1000, now, 0.08, 0.05, 'sine');
    }, 450);
  }

  function stopSound() {
    clearInterval(timer);
    if (master) master.disconnect();
    master = null;
  }

  window.Film = {
    canvas,
    setFilm(id) { filmId = id; time = 0; draw(); },
    start() { stopSound(); playing = true; time = 0; startSound(); draw(); },
    stop() { playing = false; stopSound(); draw(); },
    tick(dt) { if (playing) { time += dt; draw(); } },
    setMuted(value) { muted = value; if (master) master.gain.value = value ? 0 : 1; },
    lightColor: () => FILM_LIGHT[filmId],
    isPlaying: () => playing,
  };
  draw();
})();
