#!/usr/bin/env python3
"""Gera um player HTML único (vídeo + trilha embutidos) com modo de dublagem.

uso: python3 -I build_html.py <video.mp4|webm> <musica.m4a|webm> <saida.html>
"""
import base64
import json
import sys

MIME = {'mp4': 'video/mp4', 'webm': 'video/webm'}
ROTEIRO = [
    [4.15, 5.9, 'Eu não gravei esse vídeo.'], [6.25, 8.0, 'Esse estúdio não existe.'],
    [8.75, 9.95, 'Quem fez foi o…'], [10.0, 11.3, '…Opus 5.6.'],
    [13.85, 15.2, 'Ele troca a minha roupa.'], [17.35, 18.1, 'De novo.'], [18.65, 19.4, 'Essa!'],
    [19.65, 20.95, 'Me bota numa cidade que…'], [21.05, 22.1, '…não existe.'], [22.2, 22.85, 'Maior!'],
    [27.6, 28.4, 'Faz chover.'], [29.15, 31.1, 'E para a chuva.'],
    [33.65, 34.45, 'Ele modela.'], [34.7, 35.45, 'Ilumina.'], [35.65, 36.15, 'Filma.'], [36.6, 37.4, 'E edita.'],
    [40.15, 41.65, 'Esse rosto não é real.'], [48.65, 49.65, 'Nem essa voz.'], [52.1, 53.05, 'Eu só pedi.'],
    [54.65, 55.15, 'E você?'], [55.6, 56.4, 'Vai pedir o quê?'],
]

PAGINA = r"""<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Seu vídeo</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;background:#0b0b0c;color:#eee;font:16px/1.45 system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;padding:12px;gap:12px}
  video{width:min(100%,420px,calc(78vh * 9 / 16));aspect-ratio:9/16;background:#000;border-radius:10px}
  .caixa{width:min(100%,520px);display:flex;flex-direction:column;gap:10px}
  .linha{display:flex;flex-wrap:wrap;gap:8px}
  button,.botao{font:600 15px system-ui,sans-serif;border:0;border-radius:8px;padding:11px 14px;background:#232326;color:#eee;cursor:pointer;flex:1 1 140px;text-align:center;text-decoration:none}
  button.forte{background:#9eff1f;color:#10140a}
  button:disabled{opacity:.4;cursor:default}
  [hidden]{display:none!important}
  #ponto{background:#17171a;border-radius:10px;padding:14px;text-align:center;min-height:112px}
  #agora{font-size:24px;font-weight:700;min-height:35px}
  #agora.falando{color:#9eff1f}
  #depois{color:#8a8a90;font-size:14px}
  #barra{height:4px;background:#2b2b30;border-radius:2px;margin-top:10px;overflow:hidden}
  #barra i{display:block;height:100%;width:0;background:#9eff1f}
  label{display:flex;gap:10px;align-items:center;font-size:14px;color:#bbb}
  label input{flex:1}
  p{margin:0;font-size:14px;color:#9a9aa0}
  #aviso{color:#ffcf70}
</style>
</head>
<body>
<video id="v" controls playsinline preload="auto"></video>
<div class="caixa">
  <div id="ponto" hidden><div id="agora"></div><div id="depois"></div><div id="barra"><i></i></div></div>
  <div class="linha">
    <button id="gravar" class="forte">Dublar com a minha voz</button>
    <button id="parar" hidden>Parar gravação</button>
    <button id="ver" hidden>Assistir com minha voz</button>
    <button id="original" hidden>Voltar ao áudio original</button>
    <a id="baixar" class="botao" hidden>Baixar minha gravação</a>
  </div>
  <label id="ajusteCaixa" hidden>Sincronia <input id="ajuste" type="range" min="-3" max="3" step="0.05" value="0"><span id="valor">0,00 s</span></label>
  <label>Ou use um áudio que você já gravou <input id="arquivo" type="file" accept="audio/*"></label>
  <p id="aviso" role="status"></p>
  <p>Para dublar: use fone de ouvido, toque em “Dublar” e leia cada frase quando ela ficar verde. Se o microfone for bloqueado aqui, abra este arquivo no Chrome de um computador.</p>
</div>
<script>
const VIDEO = "__VIDEO__", TIPO = "__TIPO__", MUSICA = "__MUSICA__", ROTEIRO = __ROTEIRO__;
const $ = id => document.getElementById(id);
const v = $('v'), agora = $('agora'), depois = $('depois'), barra = $('barra').firstElementChild;
const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
v.src = URL.createObjectURL(new Blob([bytes(VIDEO)], { type: TIPO }));

let ctx, musica, voz, fontes = [], modo = 'original', gravador, ocupado = false;
const aviso = t => $('aviso').textContent = t;

async function audio() {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  await ctx.resume();
  if (!musica) musica = await ctx.decodeAudioData(bytes(MUSICA).buffer);
}
function calar() { fontes.forEach(f => { try { f.stop(); } catch (e) {} }); fontes = []; }

// trilha (e voz, no modo dublado) tocadas pela WebAudio, presas ao relógio do vídeo
function tocar() {
  calar();
  if (modo === 'original' || v.paused) return;
  const t = v.currentTime, ganho = ctx.createGain();
  ganho.connect(ctx.destination);
  const base = modo === 'gravando' ? .35 : 1;
  ganho.gain.value = base;
  if (modo === 'dublado') for (const [ini, fim] of ROTEIRO) {   // abaixa a trilha durante cada fala
    if (fim < t) continue;
    const q = x => ctx.currentTime + Math.max(0, x - t);
    ganho.gain.setTargetAtTime(base * .4, q(ini - .1), .05);
    ganho.gain.setTargetAtTime(base, q(fim + .1), .15);
  }
  const m = ctx.createBufferSource(); m.buffer = musica; m.connect(ganho); m.start(0, Math.min(t, musica.duration)); fontes.push(m);
  if (modo === 'dublado' && voz) {
    const s = ctx.createBufferSource(), pos = t + Number($('ajuste').value);
    s.buffer = voz; s.connect(ctx.destination);
    if (pos < voz.duration) { s.start(ctx.currentTime + Math.max(0, -pos), Math.max(0, pos)); fontes.push(s); }
  }
}
v.addEventListener('playing', tocar);
['pause', 'waiting', 'seeking', 'ended'].forEach(e => v.addEventListener(e, calar));
v.addEventListener('seeked', tocar);
v.addEventListener('ended', () => { if (modo === 'gravando') parar(); });

function quadro() {
  if (modo === 'gravando') {
    const t = v.currentTime, i = ROTEIRO.findIndex(r => r[1] > t), r = ROTEIRO[i];
    if (!r) { agora.textContent = 'Pronto!'; agora.className = ''; depois.textContent = ''; barra.style.width = '0'; }
    else {
      const falando = t >= r[0];
      agora.textContent = r[2]; agora.className = falando ? 'falando' : '';
      const prox = ROTEIRO[i + 1];
      depois.textContent = (falando ? 'fale agora' : 'em ' + Math.ceil(r[0] - t) + ' s') + (prox ? ' · depois: ' + prox[2] : '');
      barra.style.width = falando ? 100 * (t - r[0]) / (r[1] - r[0]) + '%' : '0';
    }
  }
  requestAnimationFrame(quadro);
}
quadro();

function botoes() {
  const g = modo === 'gravando';
  $('gravar').hidden = g; $('parar').hidden = !g; $('ponto').hidden = !g; $('arquivo').disabled = g;
  $('gravar').textContent = voz ? 'Gravar de novo' : 'Dublar com a minha voz';
  $('ver').hidden = g || !voz; $('ajusteCaixa').hidden = g || !voz;
  $('original').hidden = g || modo === 'original';
  v.controls = !g;
}
function voltar() { v.pause(); calar(); modo = 'original'; v.muted = false; botoes(); }

async function gravar() {
  if (ocupado) return;
  ocupado = true; aviso('');
  let fluxo;
  try {
    v.pause();
    fluxo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true } });
    await audio();
    gravador = new MediaRecorder(fluxo);
    const pedacos = [];
    gravador.ondataavailable = e => pedacos.push(e.data);
    gravador.onstop = async () => {
      fluxo.getTracks().forEach(t => t.stop());
      voltar();
      try {
        const blob = new Blob(pedacos, { type: gravador.mimeType });
        voz = await ctx.decodeAudioData(await blob.arrayBuffer());
        const a = $('baixar');
        a.href = URL.createObjectURL(blob); a.download = 'minha-dublagem.' + (blob.type.includes('mp4') ? 'm4a' : 'webm'); a.hidden = false;
        $('ajuste').value = 0; $('valor').textContent = '0,00 s';
        botoes(); aviso('Gravação pronta. Toque em “Assistir com minha voz”.');
      } catch (e) { aviso('Não consegui ler a gravação. Tente gravar de novo.'); }
    };
    modo = 'gravando'; v.muted = true; v.currentTime = 0; botoes();
    gravador.onstart = () => v.play().catch(() => { aviso('O navegador não deixou o vídeo começar. Toque em “Parar” e tente de novo.'); });
    gravador.start();
  } catch (e) {
    if (fluxo) fluxo.getTracks().forEach(t => t.stop());
    voltar();
    aviso('Não consegui usar o microfone aqui. Abra o arquivo no Chrome de um computador, ou grave no celular e envie o áudio no campo acima.');
  } finally { ocupado = false; }
}
function parar() { if (gravador && gravador.state !== 'inactive') gravador.stop(); }
async function ver() {
  await audio();
  v.pause(); calar(); modo = 'dublado'; v.muted = true; v.currentTime = 0; botoes(); v.play();
}
$('gravar').onclick = gravar;
$('parar').onclick = parar;
$('ver').onclick = ver;
$('original').onclick = voltar;
$('ajuste').oninput = e => { $('valor').textContent = Number(e.target.value).toFixed(2).replace('.', ',') + ' s'; };
$('ajuste').onchange = () => { if (modo === 'dublado') tocar(); };
$('arquivo').onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    await audio();
    voz = await ctx.decodeAudioData(await f.arrayBuffer());
    $('baixar').hidden = true; voltar(); aviso('Áudio carregado. Toque em “Assistir com minha voz” e acerte a sincronia.');
  } catch (err) { aviso('Este navegador não conseguiu abrir esse áudio.'); }
};
</script>
</body>
</html>
"""


def main():
    video, musica, saida = sys.argv[1:4]
    b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
    html = (PAGINA.replace('__ROTEIRO__', json.dumps(ROTEIRO, ensure_ascii=False))
            .replace('__TIPO__', MIME[video.rsplit('.', 1)[-1].lower()])
            .replace('__VIDEO__', b64(video)).replace('__MUSICA__', b64(musica)))
    with open(saida, 'w', encoding='utf-8') as f:
        f.write(html)
    print(saida, f'{len(html.encode()) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
