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

## No celular

**iPhone:** o jogo abre no Safari, sem instalar nada, pelo endereço do servidor: na mesma rede, `http://IP-DO-COMPUTADOR:3000/golf.html`. Para virar ícone na tela inicial e abrir em tela cheia, toque em Compartilhar e em Adicionar à Tela de Início. Para jogar fora de casa, o servidor precisa estar publicado na internet.

**Android:** o mesmo endereço funciona no Chrome. Para instalar como aplicativo, gere o APK:

```
ANDROID_HOME=/caminho/do/sdk bash golf/celular/montar.sh
```

Precisa de Node 22, Java 21, Python 3 e do Android SDK com `platforms;android-36` e `build-tools;36.0.0`. O arquivo sai em `golf/celular/tacada-real.apk`; mande para o aparelho e permita a instalação. Guarde `golf/celular/tacada-real.keystore`, criado na primeira vez: sem ele não dá para atualizar o aplicativo já instalado. Se o Maven Central recusar por excesso de pedidos, rode com `ESPELHO=1`.

O aplicativo joga sozinho sem internet. Cada aparelho guarda o próprio progresso.

## Mexer no jogo

Dentro de `golf/`:

```
npm install
npm run build    # gera ../public/golf.html e ../golf-regras.js
npm test         # física, os 50 buracos, regras, saves, economia e salas (1 a 2 minutos)
```

Com o Playwright instalado há mais testes, em navegador: `node test/salas-tela.cjs classic` (partida online em duas páginas), `node test/salvar-tela.cjs` (progresso salvo), `node tools/partidas-tela.cjs` (partidas inteiras), `node tools/macaco.cjs` (toques ao acaso) e `node tools/custo.cjs` (peso do desenho de cada buraco).

- `ANALISE.md`: como o jogo é feito e as decisões de regra.
- `PISTAS.md`: como criar um buraco ou uma peça.
- `src/telas/LEIA.md` e `src/cenarios/LEIA.md`: como criar telas e cenários.
