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

- 3 buracos por partida. Clássico: 100 s e 10 tacadas; quando alguém emboca, restam no máximo 45 s. Corrida: 75 s, caindo para 35 s.
- Corrida: 10, 7, 5, 3, 2 e 1 pontos.
- Quem não termina o buraco recebe suas tacadas + 2, no mínimo par + 3 e sempre uma a mais que o pior que terminou.
- Buraco de par 4 tem 20 s a mais. Com o relógio zerado ninguém bate, mas a bola que está rolando ainda vale.
- Depois que o jogador termina, os adversários aceleram em 2 s e o resto se resolve em 6 s (ou com Espaço), com a mesma física.
- Eliminação: a cada buraco sai quem não terminou (o mais longe do copo) ou quem usou mais tacadas; no empate, quem demorou mais.
- Adversários: `src/rivais.js` tem as 8 personalidades e a dificuldade adaptativa. `node test/partidas.mjs` joga centenas de partidas e mostra pares, tempos e taxa de vitória.
- Baús: 2 min, 15 min, 1 h e 3 h.

## 3. Como o Tacada Real funciona

- `src/course.js` constrói as pistas: faixas com curvas, rampas, loopings e plataformas viram malha visual e de colisão ao mesmo tempo.
- `src/physics.js` é a física: 240 passos por segundo, esfera contra triângulos, atrito por superfície, borda do copo, corpos móveis que empurram ou carregam a bola, vento, molas e tubos.
- `src/holes.js` tem os 25 buracos. Para criar outro, veja a referência do construtor em `PISTAS.md`.
- `src/bot.js` é o adversário: ele simula dezenas de tacadas na mesma física e escolhe uma, com erro conforme a habilidade.
- `src/match.js` tem as regras; `src/meta.js`, moedas, tacos e baús; `src/render.js`, o 3D; `src/telas/`, as telas e o HUD (guia em `src/telas/LEIA.md`); `src/acesso/`, teclado, controle, toque e acessibilidade; `src/main.js`, o laço principal.
- `src/controle.js` cuida de mouse, teclado e espectador; `src/mira.js`, da previsão e do desenho da mira; `src/camera.js`, da câmera.
- `src/regras.js` tem relógio, pontuação e eliminação. O jogo local usa direto; o servidor usa `../golf-regras.js`, gerado por `node build.mjs` junto com a quantidade e o par dos buracos (`npm test` falha se estiver velho).
- Salas online: `../golf-salas.js` é o servidor (sala, sorteio, relógio, tacadas e placar), `src/net.js` a conexão, `src/partida-rede.js` a partida e `src/telas/amigos.js` as telas. Cada um simula a própria bola; um dos jogadores, o "motor", simula também os adversários do computador e passa a vez se cair ou esconder a aba.
- Testes das salas: `test/salas.mjs` (servidor), `test/salas-partida.mjs` (partidas com atraso de rede e quedas) e `node test/salas-tela.cjs [modo]` (2 páginas de navegador, fora do `npm test`).

Para ajustar a sensação da bola: `G`, `VMAX` e a tabela `FR` em `physics.js`.

## 4. Comandos

```
npm install && npm run build   # dentro de golf/: gera ../public/golf.html
npm test                       # o robô prova que os 25 buracos são possíveis
npm start                      # na raiz: abre o servidor em http://localhost:3000 (salas online)
```

`public/golf.html` é um arquivo único: abre com dois cliques e funciona sem internet, exceto as salas online.

## 5. O que ainda falta em relação ao original

- O original anuncia mais de 120 pistas; aqui são 25.
- Passe de temporada, ligas, ranking semanal e pistas de datas comemorativas.
- Contas e progresso na nuvem: hoje o progresso fica no navegador de cada computador.
- Procurar adversários reais automaticamente: hoje o online é por código de sala.
