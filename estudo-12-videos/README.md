# Estudo completo — 12 vídeos de referência (2D em cenários 3D)

Analisei os 12 vídeos segundo a segundo: extraí 1 quadro por segundo (1.790 quadros), detectei os cortes automaticamente, transcrevi toda a narração com marcação de tempo e medi áudio e ritmo. 11 dos 12 vídeos são do canal **@opiorqueeverdade ("PIOR QUE É VERDADE")**. O vídeo 07 é de outro canal (**FUTZUEIRA.ON**) e usa outro estilo, então serve de contraste.

- Decupagem segundo a segundo de cada vídeo: [`decupagem/`](decupagem/)
- Narração transcrita com tempo: [`narracao/`](narracao/)

---

## 1. Ficha técnica

| # | Vídeo | Duração | Cortes secos* | Troca visual** | Palavras | Ritmo da fala | Loudness |
|---|---|---|---|---|---|---|---|
| 01 | Maior roubo da história da Champions | 1:59 | 31 | ~1,7 s | 380 | 3,2 pal/s | −14 LUFS |
| 02 | Grenal: maior clássico do Brasil | 2:25 | 53 | ~1,9 s | 454 | 3,2 | −14 |
| 03 | Como o Palmeiras ficou tão rico | 2:25 | 35 | ~2,9 s | 447 | 3,1 | −14 |
| 04 | Maior virada da década | 2:28 | 41 | ~2,3 s | 474 | 3,2 | −14 |
| 05 | Flamengo fez o SP devolver a taça | 2:35 | 49 | ~2,3 s | 463 | 3,0 | −15 |
| 06 | Clássico da paz com 9 expulsos | 2:37 | 68 | ~1,9 s | 509 | 3,3 | −14 |
| 07 | E se o rebaixamento fosse no sorteio? *(outro canal)* | 0:32 | 3 | ~3,3 s | 98 | 3,0 | −15 |
| 08 | O Galo salvou o Cruzeiro | 2:21 | 35 | ~1,9 s | 453 | 3,2 | −14 |
| 09 | Brasileirão 2005: a Máfia do Apito | 2:50 | 28 | ~2,2 s | 499 | 3,0 | −14 |
| 10 | 5 expulsos: roubaram o Galo? | 2:47 | 15 | ~4,8 s | 484 | 2,9 | −14 |
| 11 | Grêmio entregou pro Fla? | 2:45 | 15 | ~4,0 s | 484 | 3,0 | −14 |
| 12 | Juiz a favor do Boca? | 2:48 | 24 | ~3,5 s | 515 | 3,1 | −14 |

\* Corte seco = mudança brusca de imagem (limiar 0,30). \** Troca visual = qualquer mudança forte, incluindo dissolves e movimentos rápidos (limiar 0,12).

**Formato:** vertical 9:16 (os arquivos estão em 480×854; o original provavelmente é 1080×1920), 30 fps, 2 min 20 s a 2 min 50 s de duração. O áudio é normalizado em **−14 LUFS**, o padrão de YouTube, Shorts e Reels. A narração é contínua e fica em torno de **3,0 a 3,3 palavras por segundo**, sem pausas longas. Por baixo da voz há sempre uma trilha ou ambiência: quase nunca o áudio cai abaixo de −45 dB.

**Evolução visível:** os vídeos 01 a 08 cortam seco a cada 2 a 4 s. Os vídeos 09 a 12 já usam muitos **dissolves** (fusões), dupla exposição, *lens flare* e iluminação mais caprichada (pôr do sol, noite azul, abajur quente). Eles são o "nível 2" do canal.

---

## 2. O DNA visual: personagens 2D em cenário 3D

### Personagens
- **Desenho:** cabeça redonda e grande (cerca de 40% da altura), corpo em forma de "feijão" com o uniforme, braços e pernas finos como palitos, contorno preto grosso. A sombra é chapada, com um leve degradê na cabeça. O estilo lembra os "bonecos de bolinha".
- **Rostos feitos só de olhos e boca.** Toda a atuação está na troca de expressão: olhos pontinho para o neutro; olhos arregalados com pupila pequena para o choque; boca retangular com dentes ("grimace") para a tensão ou o riso nervoso; pálpebras meio fechadas para o deboche; lágrima ou **gota de suor no estilo emoji** para a pressão.
- **Expressão trocada por corte.** A expressão muda em corte seco, sincronizada com a palavra da narração (ex.: V02 3→4 s, de sério para sorriso; V04 0→5 s, de pânico para riso).
- **Movimentos "profissionais".** Na verdade são poucos ciclos bem feitos: caminhada com balanço, pulo de comemoração, queda (*pratfall*, rotação do corpo inteiro), braço apontando, mão no queixo, mão no rosto chorando, dança (V06 48–51 s), carregar objeto nas costas (V11 43–47 s). O resto é **pose + troca de rosto + movimento de câmera**. Esse é o truque que faz parecer muito animado com pouca animação.
- **Personagens identificáveis só pela cor da camisa, pelo número e por um traço** (barba, careca, bigode, óculos, cabelo grisalho). Exemplos: juiz de preto ou amarelo com apito, dirigente de terno, técnico de agasalho, goleiro de luva e camisa 1.
- **Personagens fixos do canal:** o **torcedor-narrador** (aparece no gancho e no fecho), a **apresentadora de agasalho verde** (V03), o **senhor torcedor no bar** e o **mascote detetive "FATO"** do cartão final.

### Cenários 3D (a "biblioteca" que se repete)
Os personagens são planos 2D (como *billboards*) colocados dentro de cenas 3D reais, com perspectiva, luz e profundidade de campo. A grama tem fios 3D em primeiro plano e a torcida é feita de *sprites* repetidos.

| Cenário | Onde aparece | Detalhes |
|---|---|---|
| Estádio noturno com refletores e prédios em volta | Todos | Placar de LED no topo, placas de publicidade (com "PIOR QUE É VERDADE" escondido) |
| Estádio de dia / pôr do sol | 03, 09, 10, 11 | Céu rosa e laranja, sombras longas |
| **Bar / boteco** (bandeirinhas, balcão, TV, piso xadrez, relógio) | 02, 09, 10, 11, 12 | Onde os torcedores rivais discutem. É o ambiente do "gancho" e do "fecho" |
| Sala de imprensa (fundo com escudo, microfones, canecas) | 01, 06, 08, 11, 12 | Para citações de técnico e jogador |
| Tribunal / STJD (balança, martelo, placas de mesa) | 05, 06, 09 | |
| Escritório de dirigente (janela com *skyline*, mesa de madeira, abajur) | 02, 03, 05, 10, 12 | |
| Vestiário (armários, banco, camisa pendurada, luz fluorescente) | 02, 04, 08, 11, 12 | |
| Sala de aula (lousa, carteiras) | 09, 10, 12 | Para **analogias** ("o professor descobre a cola") |
| Casa do torcedor (sofá, estante, abajur, TV) | 04, 06, 08, 10 | Para o "hoje em dia" |
| Rua, cidade, aeroporto, ponto de ônibus, cofre de banco, estúdio de áudio | variados | Usados uma vez por história |

### Props e infográficos (todos objetos 3D, nunca texto solto na tela)
Placar de LED, placar de madeira antigo, **tabela de classificação com placas deslizando** (V11, V12), **painel *split-flap*** de aeroporto (V09), **lousa com giz escrevendo sozinho** (V05, V10, V11), quadro na parede, **jornal ou revista com manchete**, **pasta, contrato ou papel com carimbo batendo** ("BUSCA E APREENSÃO", "ANULADO", "AFASTADOS"), calendário de folhinha com páginas voando, relógio de parede, **balança da justiça com ícones caindo** (V11), **mapa do Brasil em giz com rota animada** (V10), **mural de investigação com fio vermelho** (V09), fitas VHS etiquetadas ("JOGO 1", "JOGO 8"), **forma de onda de áudio com *timecode*** (V12), prancheta tática com fichas (V11), troféus em pedestal com brilho.
➡️ **Regra:** todo dado da narração (placar, ano, valor, regra) vira um **objeto físico dentro do cenário**, e a câmera se aproxima dele.

---

## 3. Linguagem de câmera (catálogo com exemplos)

| Movimento | Uso | Exemplos (vídeo, segundos) |
|---|---|---|
| **Drone de abertura**: aéreo do estádio iluminado que desce e se aproxima | Começo do vídeo ou de um capítulo ("Em 2009…") | 01 16–19 · 09 0 · 10 0–1 · 11 0–2 · 12 0–1 |
| **Push-in lento** (zoom de 4 a 5 s) num objeto ou rosto | Revelação, peso emocional | 02 6–9 (quadro 10×0) · 03 5–9 · 01 105–108 · 12 131–135 |
| **Travelling lateral** acompanhando a caminhada | Perseguição, entrada de personagem | 01 0–3 · 05 113–117 (Av. Paulista) · 11 43–47 |
| **Dolly passando por uma fila** de jogadores perfilados | Escalação, "antes do jogo" | 03 72–75 · 06 28–32 |
| **Plano tático top-down** com círculos amarelos nos jogadores | Explicar quantos sobraram, posicionamento | 06 78–80, 91–92 · 10 10–11 · 12 11–12 |
| **Replay 3D com grade de perspectiva** (linhas brancas tipo análise/VAR), bola gigante em primeiro plano, rastro | **Todo gol ou lance decisivo** | 01 12–14, 62 · 03 70–71 · 04 82–84, 100–102, 112–116 · 08 90, 100–104 |
| **Câmera atrás do gol / da rede** (rede em primeiro plano) | Gol sofrido, defesa | 02 31–33 · 04 40–43 · 11 71–73 |
| **Câmera rasteira** (grama em primeiro plano, *low angle*) | Bola parada, jogador caído, tensão | 01 82–85 · 06 10–11 · 08 77–81 |
| **Por trás do alambrado** (grade em primeiro plano) | Torcedor angustiado | 08 0–2, 66–67, 134 · 06 47 |
| **Over-the-shoulder** de alguém olhando a TV | Passagem do passado para o presente | 06 113–115 · 08 32–34 · 04 130–136 |
| **Fly-through** de um objeto (atravessar a taça) | "Uau" visual | 05 20–21, 140–142 |
| **ECU (close extremo)** na boca ou nos olhos | Grito, choque, frase de efeito | 01 86–89 · 02 120–125 · 08 72–74 |
| **Câmera subindo cada vez mais** até os jogadores virarem pontos | Fecho de um capítulo | 02 96–98 |
| **Dissolve / dupla exposição** entre cenas | Passagem de tempo (vídeos 09 a 12) | 10 26–29, 53–60 · 11 10–15 · 12 58–59 |

**Composição vertical:** o rosto fica no terço superior, a legenda no centro e a ação na metade de baixo. Nada importante encosta nas bordas. O *close* é usado com frequência porque no celular o rosto é o que segura a atenção.

---

## 4. Como os lances de gol são construídos (receita)

1. **Contexto aéreo** (1 s): visão tática alta, jogadores pequenos, a bola se move.
2. **Aproximação no executor** (1 s): personagem com a bola, rosto concentrado ou malicioso.
3. **Replay 3D com grade** (1–2 s): câmera baixa, bola grande em primeiro plano, linhas de perspectiva. A narração diz o placar ("3 a 3.").
4. **Câmera atrás do gol** ou **goleiro voando** (1 s).
5. **Comemoração** com confete ou papel picado nas cores do time + **placar atualizado** (1–2 s).
6. **Reação do outro lado** (1 s): torcedor rival triste, técnico suando.

Na sequência de gols rápidos, o **placar troca a cada segundo** (V04 40–43 s: 1×0 → 2×0 → 3×0) para dar a sensação de avalanche.

---

## 5. Estrutura de roteiro (o molde de todos os vídeos)

| Tempo | Bloco | O que acontece |
|---|---|---|
| 0–5 s | **Gancho** | "Você já imaginou…?" em 2ª pessoa (02, 04, 05, 06, 08) **ou** um fato absurdo direto (01, 09, 10, 11, 12). Personagem em close com expressão forte. |
| 5–10 s | **Confirmação** | "Pois aconteceu." / "Pior que é verdade." O título é mostrado como um objeto (quadro, placar, papel). |
| ~12–20 s | **Gancho de retenção** | "**Fica até o final**, porque…" (09, 10, 11, 12): promete uma revelação para o fim. |
| 20 s–1:40 | **História cronológica** | Capítulos abertos com ano e drone ("Em 1981", "Em 2011"). Um fato por frase, uma imagem por fato. Pelo menos 1 citação real entre aspas na legenda. |
| ~1:40–2:15 | **Virada / ironia** | "Só que…", "E a ironia:" Revelação do gancho de retenção. **Callback** visual da cena de abertura (01 76–80, 05 143–146, 06 134, 08 134). |
| ~2:15–2:25 | **Hoje (2024–2026)** | Ligação com o presente: TV na casa do torcedor, tabela atual. |
| últimos 7–8 s | **Cartão final fixo** | Mascote detetive "FATO" + pergunta polarizada em 2 opções ("ROUBO OU MILAGRE?", "ROUBADO OU JUSTO?", "ENTREGOU OU JOGOU SÉRIO?") + balão "COMENTA AÍ" + botão "INSCREVA-SE" animado + "PIOR QUE É VERDADE @opiorqueeverdade". |

**Frase-assinatura:** a última frase da história sempre termina em "…**pior que é verdade**", e o logo entra nesse momento.

---

## 6. Legendas e marca

- **Legendas:** 1 a 3 palavras por vez, em fonte sans arredondada e grossa, branca com contorno preto, **centralizadas no meio da tela** (não embaixo). Elas trocam em sincronia com a fala. Citações vão entre aspas ("Calma, só acaba quando termina.").
- **Marca d'água** discreta "@opiorqueeverdade" no topo e no rodapé de todo quadro.
- **Product placement do próprio canal:** a caneca, a placa de publicidade, a faixa e a caixa de doação "PIOR QUE É VERDADE" aparecem dentro dos cenários (01, 02, 05, 06, 08, 09). Isso reforça a marca sem interromper a história.

---

## 7. Áudio

- Narração em tom de "contador de história", com ritmo constante (~3,1 pal/s) e entonação de suspense nas perguntas.
- Trilha ou ambiência contínua por baixo da voz, que nunca fica em silêncio.
- Mix final em −14 LUFS.

---

## 8. Vídeo 07: o contraste (FUTZUEIRA.ON)

Tudo nele é **2D chapado (vetor)**, com fundo de estádio estático e "câmera" que só faz zoom digital. O ritmo vem de **cards de texto que surgem com efeito *pop*** ("E SE…?", "CARTÕES ENTRAM NA CONTA!") e não de cortes. A legenda fica em **caixa alta no rodapé, com a palavra-chave em amarelo**. O vídeo dura 32 s e termina com um CTA de celular ("SEGUIR → SEGUINDO ✓").
➡️ Ele mostra a diferença: o que dá aparência "profissional" aos outros 11 é **o cenário 3D + câmera virtual com movimento real + profundidade de campo + iluminação**. Os personagens em si são simples.

---

## 9. Checklist para produzir no mesmo nível

1. Roteiro de ~450 palavras (2:30) que siga o molde da seção 5, com 1 imagem para cada 3–7 palavras.
2. Gancho em 2ª pessoa ou fato absurdo + "Fica até o final" por volta dos 15 s.
3. Biblioteca fixa de cenários 3D (estádio noite/dia, bar, coletiva, tribunal, escritório, vestiário, casa, sala de aula) reaproveitada em todos os vídeos.
4. Personagens 2D com poucos ciclos de animação e muitas expressões; a expressão troca no corte.
5. Todo número vira um objeto 3D (placar, papel, lousa, tabela), e a câmera chega perto dele.
6. Todo gol segue a receita de 6 passos da seção 4, com replay em grade.
7. Abra cada capítulo com um drone. Use push-in para revelar, close extremo para impacto e dissolve para passar o tempo.
8. Callback da cena de abertura no fim, depois a frase-assinatura e o cartão final com uma pergunta de 2 opções.
9. Legenda de 1–3 palavras no centro, marca d'água, e a marca escondida nos cenários.
10. Áudio a −14 LUFS, com trilha contínua.
