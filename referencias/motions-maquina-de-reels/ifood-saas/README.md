# Motion SaaS — app do iFood (1080x1920, 31s, com áudio)
Telas recriadas em HTML a partir da gravação de jornada do usuário (splash → home → Hits → produto → busca). Dados genéricos (nome, endereço e lojas fictícios).
- `ifood_saas_motion.mp4` — resultado final
- `index.html` — animação GSAP (`seek(t)`); `render.js` — `node render.js full|test "[t...]"|audit|range N`; `audio.py` + `cues.json` — áudio sincronizado com os cues da timeline
- `node render.js audit` lista cada efeito (clique, anel, cursor, caret) com os intervalos em que fica visível; use para provar que nada fica solto.
