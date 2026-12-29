# Tacada Real

Minigolfe 3D em português: 50 buracos em cinco mundos, contra o computador ou com amigos.

## Jogar

Abra `public/golf.html` com dois cliques. É um arquivo só e funciona sem internet.

Segure a bola, puxe para trás e solte: quanto mais longe, mais forte. Arraste fora da bola para girar a câmera. Também funciona por teclado, controle e toque; as teclas estão em Ajustes, Controles.

O progresso fica salvo no navegador. Nada custa dinheiro de verdade.

## Jogar com amigos

O online precisa de um servidor. Na raiz do repositório:

```
npm install
npm start
```

Abra `http://localhost:3000/golf.html`, clique em Amigos, crie a sala e mande o link. Na mesma rede, troque `localhost` pelo IP do computador que está com o servidor.

## Mexer no jogo

Dentro de `golf/`:

```
npm install
npm run build    # gera ../public/golf.html e ../golf-regras.js
npm test         # física, os 50 buracos, regras, saves, economia e salas (1 a 2 minutos)
```

Com o Playwright instalado há mais dois testes, em navegador: `node test/salas-tela.cjs classic` (partida online de verdade em duas páginas) e `node tools/custo.cjs` (peso do desenho de cada buraco).

- `ANALISE.md`: como o jogo é feito e as decisões de regra.
- `PISTAS.md`: como criar um buraco ou uma peça.
- `src/telas/LEIA.md` e `src/cenarios/LEIA.md`: como criar telas e cenários.
