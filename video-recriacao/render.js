/* Renderiza os quadros em um Chromium sem tela e grava com o ffmpeg.
   uso: node render.js <recorte.png> <saida.mp4> [audio.wav]     (ou --stills t1,t2,... <pasta>) */
'use strict';
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { chromium } = require('playwright');

(async () => {
  const args = process.argv.slice(2), person = args.shift();
  const stills = args[0] === '--stills' ? args[1].split(',').map(Number) : null;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  page.on('pageerror', e => { console.error('ERRO', e.message, e.stack); process.exit(1); });
  page.on('console', m => console.log('console:', m.text()));
  await page.setContent('<canvas id="c" width="1080" height="1920"></canvas>');
  for (const f of ['engine.js', 'scenes.js']) await page.addScriptTag({ path: path.join(__dirname, f) });
  const url = 'data:image/png;base64,' + fs.readFileSync(person).toString('base64');
  await page.evaluate(async src => { const img = new Image(); img.src = src; await img.decode(); await document.fonts.load('800 40px Inter'); init(img); }, url);
  const grab = (t, q) => page.evaluate(([t, q]) => { const c = document.getElementById('c'); renderFrame(c.getContext('2d'), t); return c.toDataURL('image/jpeg', q).split(',')[1]; }, [t, q]);

  if (stills) {
    for (const t of stills) fs.writeFileSync(path.join(args[2], `s${t.toFixed(2).padStart(6, '0')}.jpg`), Buffer.from(await grab(t, .9), 'base64'));
  } else {
    const [out, audio] = args, total = Math.round(64.375 * 24);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '24', '-c:v', 'mjpeg', '-i', '-',
      ...(audio ? ['-i', audio] : []), '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-maxrate', '5M', '-bufsize', '10M', '-pix_fmt', 'yuv420p',
      ...(audio ? ['-c:a', 'aac', '-b:a', '192k'] : []), '-movflags', '+faststart', '-shortest', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const start = Date.now();
    for (let i = 0; i < total; i++) {
      const buf = Buffer.from(await grab(i / 24, .93), 'base64');
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 120 === 0) console.log(`quadro ${i}/${total}  ${((Date.now() - start) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('close', c => c ? rej(new Error('ffmpeg ' + c)) : res()));
    console.log('pronto', out);
  }
  await browser.close();
})();
