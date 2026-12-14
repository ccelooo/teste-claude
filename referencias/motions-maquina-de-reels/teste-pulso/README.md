# Motion de teste — "Pulso" (marca fictícia)
Gerado com a skill `motion-reels-estilo-jota`. 1080x1920, 30fps, 28,5s, sem end card/logo/crédito.

- `motion_pulso_teste.mp4` — resultado final (vídeo + áudio)
- `index.html` — animação (GSAP, timeline pausada; `window.seek(t)` renderiza qualquer instante)
- `render.js` — Playwright: `node render.js full` gera frames/f_0000.jpg…; `node render.js test "[1.5,8]"` gera frames de teste
- `audio.py` — música (112 BPM) + SFX sintetizados (numpy/scipy), mixados a ~−14 dB RMS
- Montagem: `ffmpeg -framerate 30 -i frames/f_%04d.jpg -i audio.wav -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -shortest out.mp4`
- Dependências: `npm i gsap` (copiado como gsap.min.js), Montserrat (woff2 em fonts/), `pip install scipy numpy`
