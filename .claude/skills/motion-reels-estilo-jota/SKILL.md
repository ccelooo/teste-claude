---
name: motion-reels-estilo-jota
description: Gera motions/anúncios curtos (15-45s) para Reels, TikTok e Shorts no estilo dos "Motions feitos com a Máquina de Reels" (kinetic typography, blur-in/out, color wipes, UI de celular com cursor clicando, ícones 3D flutuantes, SFX em cada beat). Use quando o usuário pedir um motion, vídeo promocional animado, anúncio animado, "motion no estilo Máquina de Reels/Jota" ou pedir para animar um roteiro/marca/produto nesse estilo. Sempre começa com storyboard numerado para aprovação antes de construir.
---

# Motion estilo Máquina de Reels (Jota)

Baseado no estudo em `referencias/motions-maquina-de-reels/ESTUDO.md` (21 motions analisados). Detalhes de transições, tipografia, áudio e exemplos em `references/catalogo.md` — leia antes de montar o storyboard.

## Regras de escopo
- **Sem fechamento padrão**: NÃO adicionar end card com logo grande, "COMERCIAL NÃO OFICIAL", "by @jota.videos" ou crédito de autor. Termine na última frase/CTA do roteiro (ex.: "Pede iFood"), segurando ~1,5s e fazendo loop limpo. Só use logo/CTA se o usuário pedir ou se for o fim natural do roteiro.
- Não copie marcas reais sem o usuário fornecer/pedir; use marca do cliente ou fictícia.
- Formato padrão: vertical 1080x1920 (ou 540x960 de preview), 30fps. Horizontal 1920x1080 só se pedido.

## Fluxo
1. **Brief** (pergunte só o que faltar): marca/produto, público, mensagem, CTA, cores da marca, duração (padrão 25-35s), com ou sem celular/UI.
2. **Roteiro em frases curtas** (6-12 palavras): hook ≤2s (pergunta, provocação ou cena de tempo: "Madrugada,", "Hoje à noite,"), problema → virada → 3-4 benefícios → CTA. Uma frase = uma cena.
3. **Storyboard numerado** (obrigatório, peça aprovação): para cada beat dê tempo (s), texto, palavra em destaque, elemento visual, transição de entrada/saída e SFX. Use a tabela abaixo.
4. **Construir em código** (HTML/CSS + GSAP ou Remotion/Canvas; frame-determinístico), renderizar com ffmpeg/Playwright em mp4 H.264 30fps. Não use gerador de vídeo por IA.
5. **Áudio**: cama musical + SFX por beat (ver abaixo); masterizar ~−14 dB RMS, pico ≤ −1 dB. Gere SFX/música com as ferramentas disponíveis (ex.: ElevenLabs sound/música) ou sintetize (whoosh = ruído filtrado com sweep; pop/tick = senoide curta; hit = sub 50-60Hz com decay).
6. **Verificar**: extraia contact sheet (1 frame a cada ~1,5s) e confira texto legível, safe area (topo/rodapé 12% livres para UI do Reels), sincronia e loop.

## Receita visual
- **Fundo**: ou claro limpo (#F7F7FA, sombras suaves, partículas leves) ou escuro com vinheta e poeira; cor dominante da marca chapada nos wipes/flashes + 1 cor de destaque + neutro.
- **Texto**: título bold grotesco (Montserrat/Poppins/Inter 700-800), destaque em cor da marca ou serifa itálica (ex.: Playfair/Instrument Serif); letras 3D infladas com contorno p/ palavras de impacto (CLIQUE., CONTRATADO). 1-2 linhas, centralizado ou alinhado à esquerda em cenas de UI. Fonte grande (≥64px em 1080 de largura).
- **Entrada de texto**: stagger por palavra/letra (40-70ms), de baixo +16-30px, blur 12→0, opacity 0→1, ease-out expo (cubic-bezier .16,1,.3,1), 350-500ms. **Saída**: blur 0→10 + fade 250ms, ou *morph* (palavra antiga desfoca enquanto a nova foca no mesmo lugar).
- **Celular/UI mock**: moldura iPhone com sombra suave, flutuação senoidal ±6px, leve rotação 3D (rotateY ±8°); telas trocam com push/crossfade+blur; cursor (seta ou mão) percorre curva bezier até o botão, escala 0.9 no clique, ripple, e **o clique dispara a próxima cena**.
- **Ícones 3D flutuantes**: chips arredondados (r≈28%) com ícone, 6-10 por cena, profundidade de campo (os da borda desfocados e maiores), deriva lenta + rotação ±12°, pop-in com overshoot.
- **Números**: count-up com dígitos rolando 600-900ms; selos/adesivos (65% OFF) com rotação ±8° e bounce.
- **Checklist em cascata**: itens entram a cada ~600ms, o ativo fica forte e os demais a 35% de opacidade, com card de UI à direita trocando junto.
- **Profundidade**: sombras de contato elípticas sob objetos flutuantes, parallax 2-3 camadas, câmera com push-in sutil contínuo (1.00→1.06 por cena).

## Transições (use ≥3 diferentes por vídeo, nunca corte seco)
| Tipo | Como |
|---|---|
| Color wipe | bloco da cor da marca varre diagonal/vertical em 350-450ms e vira o fundo da próxima cena |
| Flash de cor | tela inteira vira cor chapada por 3-5 frames e o novo conteúdo nasce dela |
| Match-cut | forma do elemento atual escala/transforma no próximo (círculo→círculos, card→card) |
| Blur through | tudo desfoca (0→24px) + fade, próxima cena foca |
| Push | cards/celular deslizam 100% na horizontal com motion blur |
| Claro↔escuro | inverte o fundo na virada narrativa (problema escuro → solução clara) |
| Zoom na UI | câmera entra no dispositivo e a tela vira o cenário |
| Órbita 3D | cubos de vidro / cilindro de posts girando (perspective 1200px) |

## Ritmo
- Hook 0-2s; frase de texto 1,5-3s; cena de UI 3-5s; 10-16 beats em 30-45s; transição 0,3-0,5s.
- Cada beat cai na batida da música (BPM 100-128; alinhar cortes a múltiplos de 1/2 beat).

## Áudio por beat
- Entrada de texto: tick/pop leve (−18 dB) | troca de cena: whoosh 300-500ms + impacto grave (−8 dB) | flash de cor: boom/riser curto | ícone surgindo: pop | clique do cursor: click | contador: ticks rápidos | palavra-chave final: hit + shimmer.
- Música contínua sem silêncio, com fade de ~0,5-1s no fim. Densidade: 0,5-1 SFX/s em vídeos dinâmicos, 0,1-0,2/s em estilo limpo/elegante.

## Template pronto
`referencias/motions-maquina-de-reels/teste-pulso/` contém um motion completo (HTML+GSAP, `render.js`, `audio.py`) feito com esta skill. Copie e adapte: textos, cores (`--L`, `--P`, `--P2`) e os tempos da timeline; regere os SFX em `audio.py` com os mesmos tempos. Dicas aprendidas: celular em fundo escuro precisa de borda clara/glow (senão some); lista ao lado do celular ≤20px e <250px de largura; sublinhado de palavra-destaque fica ABAIXO da linha base (nunca cruzando o texto); render ≈1,5 frames/s em 1080x1920 (rode em background).

## Regra de qualidade: ZERO elementos soltos (obrigatória)
Erro já ocorrido: uma "bolinha roxa" parada no botão do celular (efeito de clique posicionado em coordenadas da tela enquanto o celular flutuava; e `fromTo` aplicando o estado inicial visível desde t=0).
- Todo efeito (ripple de clique, anel de destaque, badge, caret) é FILHO do elemento a que pertence (dentro do botão/ícone/tela), nunca posicionado em coordenadas globais.
- Estado inicial de efeitos = opacidade 0 no CSS; ao animar use `fromTo(..., {immediateRender:false})`.
- Cursor só aparece entre o primeiro e o último toque; remova partículas/poeira decorativas em cenas de UI.
- Conteúdo que rola sob a barra de status precisa de fundo (gradiente branco) na barra.
- Texto 3D final: no máximo ~85% da largura; empilhe em 2 linhas se precisar (confira com frame final, nunca corte o ponto/borda).
- Telas de app: use dados genéricos/fictícios (nada de nome, endereço ou lojas reais do usuário), recrie a UI em HTML em vez de colar a gravação.
- Antes do render completo: rode a auditoria (`node render.js audit` em `referencias/.../ifood-saas/`) e confira que cada efeito só fica visível nos intervalos esperados; depois veja frames em tamanho real nos momentos de clique/transição.
- Áudio: registre `C(tipo, tempo)` na própria timeline (cues.json) e gere os SFX a partir dele, para nunca dessincronizar.
Template com a UI do iFood: `referencias/motions-maquina-de-reels/ifood-saas/`.
