# Golf Battle: análise e como o Tacada Real foi construído

Este estudo usa só material público (loja, guias, avaliações de jogadores). O aplicativo **não** foi descompilado e nenhum arquivo, nome, arte, som ou pista dele foi copiado. Regras e mecânicas de jogo podem ser recriadas; código, arte e marca, não. Por isso o Tacada Real tem nome, pistas, visual e sons próprios.

## 1. O que as fontes confirmam

| Parte | Golf Battle | Fonte |
|---|---|---|
| Partida | até 6 jogadores ao mesmo tempo, na mesma pista, ou 1 contra 1 | [App Store](https://apps.apple.com/gb/app/golf-battle/id1422866002) |
| Clássico | vence quem usa menos tacadas; há contagem regressiva em algum momento do buraco | [Level Winner](https://www.levelwinner.com/golf-battle-ultimate-guide-12-tips-cheats-tricks-win-matches-earn-more-rewards/) |
| Corrida (Rush) | vence quem chega mais rápido; quem sai ou não termina cai para o fim da lista | Level Winner, [Gamezebo](https://www.gamezebo.com/walkthroughs/golf-battle-tips-cheats-and-strategies/) |
| Controle | mirar, puxar segurando e soltar, no sentido oposto ao alvo; câmera ajustável | Level Winner, Gamezebo, [Tops Games](https://tops.games/game/golf-battle) |
| Força | faixa larga com zona vermelha; bola rápida demais passa por cima do buraco | Level Winner |
| Física | ricochete em paredes retas e curvas, ladeiras, lombadas, vãos, areia que prende | Level Winner, Gamezebo |
| Mundos | floresta, deserto com areia e peças móveis, neve com gelo e loopings, selva com água, penhascos com molas e vento | App Store |
| Tacos | Força, Precisão e Linha-guia; melhoram com cartas repetidas e moedas | Level Winner |
| Baús | 1 por vitória, 4 espaços; melhores demoram mais; gemas aceleram | Level Winner |
| Economia | moedas e gemas, 100 moedas por hora, entrada maior nas fases altas | Level Winner |
| Prêmios | 200 / 150 / 120 moedas para 1º, 2º e 3º (relato de um jogador em 2019) | avaliação na App Store |
| Extras | Tacada da sorte (1 grátis por dia), desafios diários, passe de temporada, coleção | Level Winner, App Store |

Os guias são de 2018, então o jogo atual pode ter mudado.

## 2. O que nenhuma fonte informa e foi decidido aqui

Buracos por partida, duração do relógio, limite de tacadas, pontos da Corrida, tempo dos baús, números dos tacos e todas as constantes de física. Valores atuais:

- 7 buracos por partida; a Eliminação tem um a menos que os jogadores. Limite de 10 tacadas por buraco. Relógio: 100 s no Clássico e no Duelo, 90 s na Eliminação, 60 s na Corrida, que cai para 40 s quando o primeiro emboca.
- Vence quem usa menos tacadas. O tempo só limita o buraco, nunca decide a colocação.
- Empate no 1º, 2º ou 3º lugar: buraco especial (`mundos/desempate.js`), uma tacada e 40 s; fica na frente quem parar mais perto do copo.
- Corrida: 10, 7, 5, 3, 2 e 1 pontos por buraco, pela ordem de tacadas. Mesmas tacadas, mesmos pontos.
- Quem não termina o buraco recebe suas tacadas + 2, no mínimo par + 3 e sempre uma a mais que o pior que terminou.
- Buraco de par 4 tem 20 s a mais. Com o relógio zerado ninguém bate, mas a bola que está rolando ainda vale.
- Depois que o jogador termina, os adversários aceleram em 2 s e o resto se resolve em 6 s (ou com Espaço), com a mesma física.
- Eliminação: a cada buraco sai quem não terminou (o mais longe do copo) ou quem usou mais tacadas; no empate, quem deixou a primeira tacada mais longe do copo.
- Adversários: `src/rivais.js` tem as 8 personalidades e a dificuldade adaptativa. `node test/partidas.mjs` joga centenas de partidas e mostra pares, tempos e taxa de vitória.
- Baús: 2 min, 15 min, 1 h e 3 h.

## 3. Como o Tacada Real funciona

Tudo fica em `src/`. A física e as regras rodam também em Node, sem navegador: é o que permite os testes.

| Parte | Arquivos |
|---|---|
| Pistas | `course.js` (construtor), `mundos/*.js` (50 buracos, 10 por mundo), `holes.js` (junta tudo), `pecas.js` (desenho das peças). Referência em `PISTAS.md` |
| Física | `physics.js`: 240 passos por segundo, esfera contra triângulos, determinística. Sensação da bola: `G`, `VMAX` e a tabela `FR` |
| Regras | `regras.js` (relógio, pontuação, classificação), `match.js` (partida local). O servidor usa `../golf-regras.js`, gerado por `node build.mjs` com o par de cada buraco |
| Adversários | `bot.js` (testa tacadas na física real), `rivais.js` (8 personalidades e dificuldade que se ajusta ao jogador) |
| Comandos | `controle.js` (mouse, teclado, espectador), `mira.js`, `camera.js`, `acesso/` (teclas trocáveis, controle, toque, leitor de tela, contraste) |
| Imagem | `render.js`, `cenarios/` (guia próprio), `visual/` (materiais, luz, efeitos, catálogo de visuais, nível gráfico automático) |
| Cena | `cena.js` decide a ordem de sobrevoo (`voo.js`), comemoração (`anima.js`), replay (`jogada.js`, `replay.js`), pódio (`podio.js`) e transições. Tudo se pula com clique ou tecla |
| Som | `som/`: efeitos, ambiente e música sintetizados na hora. `audio.js` é a porta de entrada |
| Telas | `telas/` (guia próprio), `tutorial/` (primeira tacada, lições, dica e ajuda) |
| Progresso | `meta.js` (save, moedas, tacos, baús, desafios), `progresso/` (temporada, conquistas, marcas, primeiros passos) |
| Online | `net.js`, `partida-rede.js`, `telas/amigos.js` e o servidor `../golf-salas.js` |

`main.js` só liga essas partes e roda o laço principal.

**Salas online.** O servidor cuida da sala, do sorteio, do relógio, da contagem de tacadas e do placar. Cada um simula a própria bola; um dos jogadores, o "motor", simula também os adversários do computador e passa a vez se cair ou esconder a aba. O servidor recusa tacada fora de hora, tempo impossível, mensagem em excesso e entrada malformada. Ele não refaz a física: quem adultera o próprio jogo ainda consegue mentir que embocou. Serve para jogar entre amigos, não para ranking.

## 4. Equilíbrio

- `node test/partidas.mjs` joga partidas inteiras entre robôs e mostra tacadas por buraco, tempo, desistência e taxa de vitória.
- Par: média de tacadas do robô de força média menos 0,2, arredondada. Na dúvida, o par fica no valor mais generoso.
- Meça antes e depois, no Clássico e na Corrida, com robô médio e fraco: deixar o elevador do Teleférico mais lento ajudou na Corrida e piorou o Clássico.
- `node test/economia.mjs` simula semanas de jogo de seis perfis e mostra o ritmo de níveis, moedas e baús.

## 5. O que ainda falta em relação ao original

- O original anuncia mais de 120 pistas; aqui são 50.
- Ligas, ranking semanal e pistas de datas comemorativas.
- Contas e progresso na nuvem: o progresso fica no navegador de cada aparelho.
- Procurar adversários reais automaticamente: o online é por código ou link de sala.
