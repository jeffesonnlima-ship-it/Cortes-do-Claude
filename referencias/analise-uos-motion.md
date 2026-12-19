# Análise de referência: vídeos uOS / motion⁺ (frame a frame)

Arquivos analisados: **213122.mp4** (vídeo A) e **213118.mp4** (vídeo B).
Os dois têm 720×1280 (9:16), 30 fps e áudio AAC 44,1 kHz.
- **A**: 30,3 s (906 frames). Motion design da marca **uOS** (sistema de compras para hotéis), com locução.
- **B**: 32,4 s (969 frames). Anúncio do pack **"motion⁺: Projetos 100% editáveis de Motion Design para CapCut"**. Mostra a mesma animação do A em dois celulares lado a lado: **ANTES** é a versão uOS (laranja/branco) e **DEPOIS** é a mesma peça trocada para a marca PicPay (verde/preto).

Método: cortes medidos por diferença de pixels entre frames, cores amostradas nos pixels, áudio analisado por espectrograma e detecção de ataques (onsets), e locução transcrita com marcação de tempo por palavra.
Notação: **f123** = frame 123 (a 30 fps, f30 = 1 s).

---

## 1. Linguagem visual (vídeo A)

| Item | Medida / característica |
|---|---|
| Fundo claro | cinza quase branco **#F3F3F3** no centro, **#E1E1E1** nas bordas (vinheta radial suave) |
| Laranja da marca | degradê **#DC6E41 → #D25116 → #B72A12** (claro em cima/esquerda, escuro embaixo) |
| Fundo escuro (bloco do meio) | **#171009 → #2C1A0D** (preto quente, puxado pro marrom), com faixas de luz laranja verticais |
| Laranja em destaque no escuro | **#E07848** com brilho (glow) |
| Ícones | 3D "fofos" (clay/glass): cifrão, cadeado, check, caixas, carrinhos, com brilho especular e sombra suave |
| UI | cards de vidro (glassmorphism) brancos, cantos ~16 px, sombra difusa, botões laranja em pílula |
| Tipografia | sans geométrica arredondada; palavra-chave em laranja e o resto em preto/cinza ("comprar **melhor**", "compras **inteligentes**") |
| Profundidade | desfoque de lente forte em tudo que entra e sai; objetos 3D em primeiro plano desfocados (parallax) |
| Ocupação | composição centralizada, elemento principal com ~35–45% da largura; muito respiro |

**Regra de ouro do estilo:** praticamente nenhum corte seco. Todo elemento **entra desfocado, crescendo e com leve rotação 3D**, e **sai desfocado, encolhendo ou subindo**. A troca de cena acontece no meio desse desfoque.

---

## 2. Linha do tempo frame a frame (vídeo A)

Locução (transcrita): *"Comprar melhor é essencial para proteger a lucratividade do seu hotel com o uOS. Você controla requisições, consulta estoques, compara cotações e acompanha aprovações em um único fluxo. Monitore variações de preços, organize fornecedores e confira se os produtos recebidos correspondem ao pedido. Mais controle em cada compra e mais oportunidades de economia. O uOS. Compras inteligentes, margem protegida. Acesse o site e agende uma demonstração."*

| Frames | Tempo | Locução | O que acontece na tela | Movimento / transição |
|---|---|---|---|---|
| f0–f2 | 0,00–0,07 | — | branco | entrada a partir do branco |
| f3–f11 | 0,10–0,37 | "Comprar" | "comprar **melhor**" surge | **entra desfocado + escala ~1,3→1 + rotação 3D leve no eixo X**; assenta em ~8 frames (ease-out forte) |
| f8–f20 | 0,27–0,67 | "melhor" | rabisco laranja sob "melhor" se desenha | traço animado (trim path) da esquerda para a direita |
| f12–f24 | 0,40–0,80 | — | texto parado | deriva lenta (câmera sobe ~2%) |
| f24–f30 | 0,80–1,00 | — | texto some | **sobe + desfoque + fade** em 6 frames |
| f31–f40 | 1,03–1,33 | "é essencial" | check 3D laranja num botão branco | **cresce do zero com overshoot** (0→110→100%) |
| f33–f43 | 1,10–1,43 | | texto curvo "é essencial" + anel | texto escreve **em arco** acima do ícone; anel laranja se desenha em volta (trim path circular) |
| f44–f60 | 1,47–2,00 | "para" | faixa laranja sobe de baixo | **wipe vertical de baixo para cima**: começa fino (f44) e acelera (ease-in), cobrindo a tela em ~16 frames |
| f57–f65 | 1,90–2,17 | "proteger" | "para / **proteger**" | **letras em cascata** (cada letra sobe e cresce com ~1 frame de atraso); cadeado com 3 anéis concêntricos pulsando |
| f62–f70 | 2,07–2,33 | | mãozinha (cursor) entra de baixo e toca no cadeado | cursor desliza na diagonal e "clica" em f67–f70 (escala 1→0,9→1) |
| f71–f77 | 2,37–2,57 | "a lucratividade" | segura | anéis seguem pulsando |
| f77–f85 | 2,57–2,83 | | card laranja vira um retângulo e encolhe | **zoom out com borrão de movimento** (100%→~35%) revelando fundo branco; **f85 = frame branco** (flash) |
| f86–f114 | 2,87–3,80 | "do seu hotel" | ícone 3D "$" com bolhas de setas ↗ orbitando | ícone nasce de um ponto (f86–f95); bolhas **giram em órbita** em 2 anéis; **push-in** lento |
| f114–f121 | 3,80–4,03 | | tudo encolhe | **zoom out + desfoque + fade** (7 frames) |
| f123–f137 | 4,10–4,57 | "com o uOS" | logo uOS: o símbolo "x" entra do canto superior esquerdo, 2 arcos giram em volta, círculo laranja claro atrás | arcos **expandem e giram em sentidos opostos**, depois fecham; logo assenta com escala |
| f138–f143 | 4,60–4,77 | | logo sobe e some | sobe + desfoque |
| f147–f196 | 4,90–6,53 | "Você controla requisições" | lista de produtos (Arroz, Pão, Sabonete, Café) com botões "Solicitar" | cards entram **em sequência**, ~4 frames de diferença entre eles (sobem + fade); cursor toca nos botões (o botão clareia); câmera inclina levemente |
| f193–f197 | 6,43–6,57 | | lista sai | **chicote para cima** (whip) com borrão vertical |
| f197–f230 | 6,57–7,67 | "consulta estoques" | painel de vidro "Estoque" com barras | painel surge desfocado; **cubos 3D laranja entram pelos cantos em primeiro plano**, desfocados (profundidade de campo); barras **crescem** linha a linha |
| f232–f265 | 7,73–8,83 | "compara cotações" | cards "Fornecedor A/B/C" com preços (R$ 24,90 / 26,90 / 28,90) | painel **gira em 3D** (perspectiva no eixo Y ~20°) e troca de conteúdo; seleção de opção (rádio) animada |
| f266–f330 | 8,87–11,0 | "e acompanha aprovações em um único fluxo" | fluxo Solicitação → Gestor → Diretoria | pílula surge de um ponto (revelação circular); itens **se somam embaixo** com linha vertical se desenhando; spinner → check |
| f330–f344 | 11,0–11,47 | | fluxo sobe e escurece | **dip to dark**: a cena sobe e desbota para o escuro com uma faixa de luz vertical (~14 frames) |
| f345–f356 | 11,50–11,87 | "Monitore" | pílulas "monitore" / "variações" no fundo preto | **entram do canto inferior esquerdo** com borrão de movimento pesado e escala 1,5→1 (≈10 frames) |
| f356–f366 | 11,87–12,20 | "variações" | seta laranja vira para a 2ª pílula, que acende | troca de destaque (a pílula ativa fica branca, a outra fica cinza) |
| f370–f395 | 12,3–13,2 | "de preços" | pílula laranja "de preços" com brilho radial e seta ↑ | pílula **escorrega da direita**; glow pulsa atrás |
| f396–f445 | 13,2–14,8 | "organize fornecedores" | card laranja com lista de fornecedores | card nasce desfocado e cresce; **rastro de luz (light streak)** cruza a tela |
| f450–f465 | 15,0–15,5 | "e confira" | "e confira" + spinner | texto desfocado → nítido |
| f466–f482 | 15,53–16,07 | "se os produtos recebidos" | folha laranja "6 entregas / Conferir produtos" | **sobe de baixo como bottom sheet** (~15 frames, ease-out), com borrão |
| f483–f496 | 16,1–16,53 | | | **push-in** (a folha cresce ~15%) |
| f496–f502 | 16,53–16,73 | | folha cai | **sai para baixo com borrão** (6 frames) |
| f503–f540 | 16,77–18,0 | "correspondem ao pedido" | check laranja grande + texto "correspondem ao pedido" | check surge do escuro com glow; o texto empilha palavra por palavra |
| f540–f600 | 18,0–20,0 | "Mais controle em cada compra" | fundo laranja, carrinhos 3D flutuando, card de vidro inclinado | card **gira em 3D** (tilt) enquanto carrinhos passam em **parallax** na frente e atrás |
| f600–f630 | 20,0–21,0 | "e mais oportunidades" | tile preto com check | entra com rastro horizontal e assenta |
| f632–f660 | 21,07–22,0 | "de economia" | card escuro "Economia R$ 80.560,00" com slider | **número contando** e slider correndo; faixas de luz verticais passando ao fundo; **push-in agressivo** no final |
| **f661** | **22,03** | | **frame branco** | **flash branco**: o maior pico de movimento do vídeo, é o "corte" principal |
| f662–f677 | 22,07–22,57 | "O uOS" | logo uOS (mesma animação de f123) | repetição proposital do logo |
| f685–f720 | 22,8–24,0 | "Compras inteligentes" | "compras **inteligentes**" com ícones "$" voando em volta | ícones entram de fora para dentro em parallax |
| f720–f756 | 24,0–25,2 | "margem protegida" | cadeado com "$" vira cadeado com check | **morph** do ícone; glow pulsa; depois **encolhe e desbota** (f750–f756) |
| f761–f780 | 25,37–26,0 | "Acesse o site" | pílula com URL "uoshotel.com.br" | pílula se expande da esquerda; URL **digita letra por letra** (~1 caractere por frame) |
| f795–f800 | 26,5–26,67 | "e agende uma demonstração" | logo uOS cai em cima da pílula | entra de cima com desfoque |
| f800–f895 | 26,7–29,8 | — | assinatura final parada | **brilho (glint) passa pelo logo** em ~28,5 s |
| f896–f906 | 29,87–30,2 | — | fim | fade para branco |

### Ritmo
- **24 trocas de cena em 30 s**, uma a cada **~1,25 s** em média (de 0,5 s a 2 s).
- A troca acontece **no fim de cada frase da locução**: a cena muda junto com a ideia, e não com a batida da música.
- Os cortes mais fortes (flash branco em f85 e f661; dip to dark em f344) **dividem o vídeo em 3 atos**: claro (problema/solução), escuro (funcionalidades), laranja/claro (benefício + assinatura).

---

## 3. Áudio (vídeo A)

| Camada | O que é | Quando |
|---|---|---|
| **Locução** | voz em português, ritmo rápido (~3 palavras por segundo), seca e próxima | 0,0–27,0 s, sem pausas longas |
| **Música** | base eletrônica corporativa e leve, por baixo da voz (bem abaixada) | o vídeo todo; termina em fade em ~29,5 s |
| **Whooshes / swishes** (agudos, energia em 5–9 kHz) | acompanham entradas e saídas com desfoque | 1,44 · 3,40 · 4,92 · 6,39 · 7,52 · 8,77 · 9,91 · 11,17 · 12,33 · 13,01 · 14,66 · 15,50 · 16,25 · 16,64 · 18,37 · 22,47 · 23,67 · 25,36 · 27,03 s |
| **Impactos graves (sub)** | batidas grossas nas trocas de ato | ~2,7 s (saída do card laranja) · ~3,9 s · ~12,0 s (entrada do bloco escuro) · ~17,4 s (check "pedido") · ~22,7 s (logo após o flash) · ~27,0 s (logo final) |
| **Cliques / pops** curtos | toques do cursor e botões | 2,2 s (cadeado) · 5,7–6,2 s (botões "Solicitar") · 8,3 s (seleção de fornecedor) |
| **Tics de digitação** | URL digitando | 25,4–26,0 s |

Mixagem: a voz fica na frente, a música uns 15–20 dB abaixo, e os whooshes curtos (0,2–0,4 s) e discretos. Cada SFX cai **no frame em que o desfoque está no máximo**.

---

## 4. Vídeo B (motion⁺ ANTES/DEPOIS): medidas da tela

Tela 720×1280. Todas as medidas abaixo estão nessa escala (multiplique por 1,5 para 1080×1920).

| Elemento | Posição / tamanho | Estilo |
|---|---|---|
| Fundo | tela inteira | degradê escuro **#2A272D** (topo) → **#0E0B11** (base); formas 3D azuis desfocadas (logo do CapCut) nos cantos superior esquerdo e inferior direito, com deriva lenta |
| "motion⁺" | centro, y ≈ 225–300 (letra ~95 px) | branco → azul-claro em degradê, "+" sobrescrito |
| Subtítulo | y ≈ 320–392, 2 linhas, ~28 px | branco, com ícone do CapCut azul |
| "ANTES" / "DEPOIS" | y ≈ 440, centralizados sobre cada celular | cinza claro, letras espaçadas (~6 px) |
| Celular esquerdo | x 70–350, y 463–950 (280×487) | moldura cinza-escura com contorno claro fino, raio ~40 px, tela recuada ~12 px |
| Celular direito | x 370–650, y 463–950 | igual; **20 px de espaço entre os dois** |
| Botão CTA | x 190–530, y 1000–1065 (340×65) | pílula branca, ícone de link em degradê (rosa→laranja), "ACESSAR PROJETOS" em fonte condensada preta ~30 px |

Os dois celulares tocam **sincronizados frame a frame**: o mesmo projeto, só com cores, ícones e textos trocados (uOS laranja → PicPay verde/preto). O título, o CTA e o fundo ficam **fixos** o vídeo todo. Só o que está dentro das telas se mexe.

### Cenas dentro dos celulares (B)
| Tempo | Cena |
|---|---|
| 0,0–1,9 | pílulas de texto entrando com cursor tocando |
| 1,9–3,4 | ícones "$" e setas orbitando |
| 3,5–4,0 | logo (uOS / PicPay) |
| 4,3–6,6 | 3 cards empilhados em leque (proprietários/investidores/gestores ↔ gold/platinum/black) |
| 6,7–8,8 | cartão com gráfico + cursor tocando |
| 8,8–9,9 | card de orçamento com barras (Orçamento ↔ Fatura-Maio) |
| 10,0–11,5 | "monitore custos" ↔ "zero anuidade" com chevrons gráficos |
| 11,6–13,7 | ícone do app orbitado por setas, no fundo escuro |
| 13,9–19,4 | **cards escuros em 3D inclinados virando** (4 viradas) |
| 19,4–20,4 | revelação circular com o nome da marca |
| 20,5–21,4 | logo se quebrando em peças (formas de quebra-cabeça) |
| 21,5–22,8 | lista de menu entrando em sequência |
| 23,0–24,0 | toggle sendo ligado pelo cursor |
| 24,1–27,0 | supergráfico do símbolo + frase ("a visão certa para cada decisão" ↔ "parcele suas compras em até 30x") |
| 27,2–32,4 | pílula com URL digitando + logo final |

### Áudio (B)
Sem locução. Só música e efeitos sonoros:
- **Impactos graves** em ~1,2 s · ~7,9 s · ~9,9 s · ~20,8 s · ~29,0 s.
- **Sequência de "plings" tonais** (notas curtas ~250 Hz e harmônicos) em 15,8 · 16,4 · 17,0 · 17,6 · 18,2 s, um por virada de card (a cada ~0,6 s).
- **Risers e varreduras** (subidas de frequência) antes das trocas grandes: ~4,3 s, ~13,8 s, ~20,3 s, ~21,7 s.
- Whooshes médios (2,7–4 kHz) nas entradas de elementos.

---

## 5. Receita para reproduzir o estilo

1. **Fundo**: cinza #F3F3F3 com vinheta, nunca branco puro chapado. Um ato no meio em preto quente (#171009) e um em laranja degradê.
2. **Toda entrada** (8–10 frames): desfoque 20→0 px, escala 130→100%, rotação 3D de 10–15° → 0°, ease-out forte (tipo expo).
3. **Toda saída** (6–7 frames): desfoque 0→20 px + subir 40–80 px ou encolher até 60%, ease-in.
4. **Elementos em lista**: 4 frames de atraso entre cada um.
5. **Câmera**: nunca parada. Push-in de 3–8% durante a cena, ou deriva lenta. Nas saídas, um "chicote" (whip) com borrão de movimento.
6. **Ícones 3D em primeiro plano**, desfocados, passando em parallax.
7. **Cortes de ato** com flash branco de 1 frame ou dip to dark de ~14 frames.
8. **Texto-chave** com cascata por letra (1 frame por letra) ou digitação.
9. **Som**: whoosh curto no pico do desfoque, impacto grave nas trocas de ato, clique nos toques do cursor, música baixa e locução na frente.
10. **Fechamento**: logo + pílula com o site digitando + glint passando no logo + fade.

---
Material de apoio em `analise-uos-frames/`:
- `a_s0–2.jpg` e `b_s0–2.jpg`: folhas de contato a 4 quadros por segundo, com o tempo marcado.
- `af_*.jpg`: trechos do vídeo A quadro a quadro (30 fps), com o número de cada frame.
- `espectro-video-A.png` e `espectro-video-B.png`: espectrogramas do áudio, onde aparecem os efeitos sonoros.
