# Estudo — "Motions feitos com a ferramenta" (Máquina de Reels · editordofuturo.site)

Fonte: https://www.editordofuturo.site/#maquina-reels — carrossel de 21 vídeos (+ "mr-aula"). Criador: Jota (@jota.videos). Vídeos baixados de /videos/*.mp4.
Arquivos aqui: `sheets/*.jpg` (folha de contato por vídeo, com timestamp), `audio_report.txt` (loudness/bandas/onsets), `cuts.txt` (cortes duros).

## Limites do estudo (honestidade)
- Frames: vistos por folhas de contato (~20-24 frames/vídeo), não frame a frame. Easings/durações exatas são estimativas.
- Áudio: NÃO consegui transcrever (sem ASR local; upload ElevenLabs indisponível). Análise é por espectro/loudness/onsets. Espectrogramas = cama musical + transientes densos (whooshes/hits/pops) sincronizados com a animação; NÃO detectei narração humana clara. Texto na tela (kinetic typography) carrega a "fala". Confirmar de ouvido se preciso.
- mr-aula (1280x720, 115s), mr-4 (12s) e mrh-ifood-laco (7s) não têm trilha de áudio. mr-5 praticamente mudo (-72 dB).

## Inventário (ordem do carrossel; 08/21 = Mercado Livre)
Vertical 540x960: mr-bk(22s,30fps Burger King), mr-entregai(45s), mr-1(57s, "24 fps"), mr-2(69s, GTA 6 mapa), mr-saas(37s, SaaS do Zero), mr-ifood-black(30s), mr-4(12s, carrossel 3D de posts), mr-5(7s, "Low Ticket"), mr-7(40s, bruto→editado), mr-8(41s, curso motion IA), mr-9(10s, Level Up burger arcade), mr-10(10s, El Patrone), mr-11(46s, a própria Máquina de Reels), mr-12(45s, "Edite menos, fature mais").
Horizontal 854x480 (30fps): mrh-esteio(25s), mrh-mercadolivre(31.5s), mrh-ifood(34s), mrh-notholy(45s), mrh-aj(75s), mrh-mind(45s), mrh-nosuke(36s). Todos terminam com "by @jota.videos" + "COMERCIAL NÃO OFICIAL".
Vertical = 24 ou 30 fps; resolução do preview é baixa (marca d'água "PRÉVIA @jota.videos" em mr-9/10).

## Linguagem comum (vale p/ quase todos)
1. **Texto como roteiro**: uma frase por "cena", entra palavra a palavra / letra a letra (typewriter ou stagger com blur-in), última palavra-chave em COR DE DESTAQUE (ou itálico serifado). Frase completa fica ~1-2s e sai com blur+fade ou é substituída por *morph de texto* (palavra antiga desfoca e vira a nova: "Madrugada," → "carrinho"; "Menos teoria"~riscado→"Mais").
2. **Motion blur/blur-in/out** é a transição dominante: elemento chega desfocado e foca; sai desfocando. Quase não há corte duro (cuts.txt: 0-8 por vídeo). Transições = o próprio elemento transformando em outro.
3. **Transições entre cenas** (catálogo):
   - *Color wipe/slab*: bloco de cor sólida entra diagonal/vertical varrendo a tela (azul em esteio 6s, amarelo ML, roxo mr-11 15-19s, laranja mind 13s) e já é o fundo da cena seguinte.
   - *Flash de cor chapada*: tela inteira vira cor de marca (amarelo ML, vermelho iFood) e o conteúdo novo nasce dela.
   - *Match-cut por forma*: a forma do elemento atual vira outro (burger-silhueta como máscara de vídeo no BK; círculo "413.079" → 2 círculos no NotHoly; card → card).
   - *Push/slide lateral* de cards (Entregaí: celular+base vermelha desliza e troca de tela).
   - *Troca claro↔escuro* (fundo preto ↔ branco) como respiro/virada de narrativa (NotHoly 36→38s, iFood Black vermelho↔preto).
   - *Zoom/dolly em UI*: câmera entra no device e a UI vira o cenário (mr-2 mapa GTA com zoom em marcadores).
   - *Câmera 3D orbital*: carrossel de posts girando em cilindro (mr-4), cubos de vidro iridescentes flutuando (mr-11/12), cubos translúcidos (mr-8).
4. **UI de produto simulada**: celulares (iPhone mock, com leve sombra e flutuação), cards de dashboard, janela de terminal, toggles, barras de progresso, cursor/mão clicando (mão-ponteiro roxa em mr-11/12; seta de mouse em iFood/Esteio/Entregaí/SaaS). Cursor anima até o botão, clica, e o clique dispara a próxima cena = **sincronia cursor→cena**.
5. **Ícones 3D "dados/cubos" flutuando** (chips arredondados com ícone: coração, estrela, caminhão, sino) com desfoque de profundidade nas bordas — preenche espaço vazio e dá parallax (ML 15-25s, iFood 17-21s, NotHoly 38s, Nosuke).
6. **Contadores/números grandes**: count-up (413.079, 111.803, 320+, R$ 50.000 relógio 00:00:03→01) com dígitos rolando; selos "65% OFF" estilo adesivo com leve rotação e pop.
7. **Tipografia**: grotesca bold/condensada p/ títulos (Montserrat-like, Bebas/Anton p/ BK e GTA, Poppins/Inter p/ SaaS), serifada itálica p/ destaque elegante (mind "falhas", "colhendo", "recon"; NotHoly "Sana" script), script manuscrito vermelho p/ "Low Ticket/NÃO". Letras 3D inflacionadas roxas/pretas (mr-8, mr-12: "CONTRATADO", "CLIQUE.", "EDITORES DO FUTURO!") com contorno e sombra.
8. **Fechamento padrão**: logo centralizado grande + tagline + CTA pill ("Quero o MIND →", "Comece grátis ›", "Link na bio") + crédito "by @jota.videos" + "COMERCIAL NÃO OFICIAL" miúdo no rodapé. Última cena fica ~1-2s parada (loop-friendly).
9. **Ritmo**: texto ~1.5-3s por frase; cena de UI ~3-5s; vídeos de 25-45s têm ~10-16 "beats". Hook nos 2 primeiros segundos sempre (pergunta/provocação/"Hoje à noite,"/"Madrugada,").
10. **Cor**: cada vídeo = cor da marca dominante chapada (amarelo ML #FFF000-ish + azul-marinho; vermelho iFood; laranja Mind; azul royal Esteio; teal escuro AJ) + 1 cor de destaque + neutro. Fundo claro limpo com sombras suaves (estilo "Apple/Linear") OU escuro com vinheta e partículas.

## Áudio — padrões medidos (audio_report.txt)
- Mix quente e alto: RMS médio −14 a −18 dB, picos ≈ 0 dB (masterizado agressivo p/ Reels). Energia: ~45-70% <250 Hz, ~30-50% 250-3k, pouquíssimo >3k; corte em ~16 kHz.
- Estrutura: **cama musical contínua** (sem silêncio, <1%) + **SFX curtos por beat**. Onsets detectados: ~0.6-1.3/s em vídeos densos (mr-2 52 em 69s, aj 54 em 75s, mr-8 33/41s, nosuke 24/36s, notholy 26/45s) e ~0.1-0.2/s em vídeos mais "limpos"/musicais (esteio 2, mercadolivre 4, mind 7, bk 7).
- SFX típicos inferidos dos transientes que coincidem com: entrada de texto (tick/pop leve), troca de cena (whoosh + impacto grave), cubo/ícone surgindo (pop), clique do cursor (click), contador (ticks), logo final (hit/sub + shimmer). Whoosh nos color wipes; grave "boom" nos flashes de cor.
- Final: vídeo termina com fade da música / cauda curta (ML: queda de nível ~29.5s no end-card).
- Narração falada: não detectada (ver limites). Ritmo do texto na tela segue a batida da música (frases entram no tempo).

## Notas por vídeo (resumo útil)
- **mrh-mercadolivre (o da captura)**: 0s céu azul-noturno "Madrugada," c/ lua → morph p/ "carrinho" + celular amarelo → "E" solta letra a letra em branco → 07:42 borrado em amarelo → wipe amarelo diagonal → lista lateral "Chega hoje / Frete grátis / Compra Garantida / Rastreio no mapa" com item ativo em azul e card de UI à direita trocando a cada item (checklist animado) → flash amarelo → "Celular, mercado, presente e aquele carregador que sumiu." com ícones 3D azuis/navy flutuando e palavra-chave em azul → celular em fundo navy "Você só aperta 'comprar'." com confete → "E o Mercado Livre cuida" → logo + "Comprou, chegou!" → end card "by @jota.videos". Na tela do site, o carrossel renderiza o card em perspectiva 3D curva (cover-flow) com selo "RESULTADO REAL" e botão mudo.
- **mrh-ifood**: balões "pizza!/sushi!" estilo HQ + explosão; celular chat de família; ícones de categoria entram em órbita; Clube iFood roxo com preço R$12,90 e cupom; sino que toca com ondas; entregador de moto cruza a tela; "Bateu a dúvida? Pede ifood" logo.
- **mrh-notholy**: dark+vermelho, glitch/RGB-split no logo, UI de site, círculos de números, janelas "Investigue IP/Destrinche arquivos", virada para fundo branco "Quem decide o limite / é o seu escopo".
- **mrh-aj**: teal escuro, glassmorphism, celular, chat WhatsApp, checklist em cascata, dashboard, "R$ 497 por ano / R$ 41,42", fundo claro no preço.
- **mrh-mind**: terminal, cérebro de pontos (ASCII), números (320+ falhas) em laranja, wipe laranja, árvore de arquivos, prints de relatório com $525.
- **mrh-nosuke**: mascote raposa 2D, UI de painel de contas, barra de limite 95%, card "Otto precisa de você / Aprovar", logo final com raposas caindo.
- **mrh-esteio**: branco→azul, "VPS/SEGURANÇA/ATAQUE" carimbos sobre terminais, fluxo Novo projeto→build→deploy→HTTPS com log, grid +60 apps, ponte/paisagem pixel-art, preço R$ 0,25.
- **mr-bk**: maior showcase de transição: máscara em formato de hambúrguer com vídeo dentro, marquee de palavras ("NA CHAPA? NO FOGO • GRELHADA") com texto atrás do produto, cores chapa/fogo, padrão de logos, final "só por tempo limitado".
- **mr-entregai / mr-saas / mr-ifood-black**: SaaS/app promo vertical com celular + base 3D de cor; mr-saas com mascote robô e linha pontilhada; ifood-black com troca vermelho↔preto e selo "65% OFF".
- **mr-1**: colagem "papel recortado" (zine): bordas rasgadas, fita, estrelas, fundo bege diagonal, roxo+preto, toggles on/off mostrando "sem/com desfoque de movimento", filme 35mm; edição mais artesanal.
- **mr-2**: mapa neon roxo/magenta com pins numerados e zoom em regiões, imagem oficial em moldura neon, legenda palavra-a-palavra no rodapé (karaokê com destaque).
- **mr-4**: cilindro 3D giratório de posts de Instagram (sem áudio).
- **mr-5**: papel creme com recortes, texto serifado + manuscrito vermelho, lupa, fundo escurece no fim.
- **mr-7**: split "Vídeo bruto vs Edição" com toggles (Legendas / Música SFX / Color grading / Letterings) e timeline preenchendo conforme liga.
- **mr-8**: meme (J. Jonah/Peter) em cima + legenda, depois curso de motion: oferta com relógio contador, texto 3D inflado, cubos; fecha com logo "Editor do Futuro".
- **mr-9 / mr-10**: arcade/neon "PRESS START → ITEM LENDÁRIO → FATALITY → LEVEL UP" (9); vídeo de comida com palavras-impacto ("CHEDDAR/CREED/REQUEIJÃO/ROCK 'N' ROLL"), selo "10% OFF" e fechamento com chamas/estrelas (10).
- **mr-11 / mr-12**: promos da própria ferramenta — cubos de vidro, wizard-hat amarelo (logo), cursor-mão, painel "Reel automático" com checklist (Transcrever/Cortar/Legendar/Zoom-som/Revisar) e botão amarelo, "1 clique. 1 Reel pronto.", cronômetro 04:20h→00:47, "Editor do Futuro".
- **mr-aula** (115s, 1280x720, sem áudio): screen-recording do Claude no app montando um motion ao vivo; abas CRIAR → CRIANDO → MÚSICA → SOM → AJUSTES → FINAL, perguntas com opções, preview "Edite" renderizando; encerra com "Edite no piloto automático." / "Seu roteiro vira motion."

## Como usar depois
Pedidos de motion devem: hook em ≤2s; 1 frase/cena com palavra-chave colorida; blur-in/out + wipes de cor chapada em vez de corte; UI mock + cursor que "clica" p/ avançar; ícones 3D flutuantes; números em count-up; fechamento logo+CTA+crédito; áudio = cama musical + SFX em cada beat (whoosh nas trocas, pop no texto, click no cursor, hit no logo), master ~−14 dB RMS.
