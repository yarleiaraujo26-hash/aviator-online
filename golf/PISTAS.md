# Como criar pistas

Referência de tudo que o construtor (`src/course.js`) oferece. Um buraco é uma função que recebe um `Course` novo:

```js
const H = (name, par, build) => ({ theme: 'bosque', name, par, build });
export default [
  H('Primeira tacada', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(6).go(3, { hump: 0.45 }).go(3).round(2.5).cup();
  }),
];
```

Exemplos que funcionam de cada peça nova: `test/pecas-pistas.mjs`.

## 1. Convenções

- **Unidade**: bloco. Bola: raio 0,16. Copo: raio 0,32. Mureta: 0,34 de altura e 0,24 de grossura, sempre para FORA da largura pedida.
- **Eixos**: `x` cresce para a direita, `y` para cima, `z` para TRÁS. A pista normalmente avança para `-z`.
- **Rumo** (`headingDeg`): 0 = `-z` (frente), 90 = `+x` (direita), 180 = `+z`, -90 = `-x`. Positivo vira à direita.
- `y` é sempre a altura do PISO. Tempo em segundos. Ângulos em graus, salvo onde está escrito rad.
- **Peça sobre vão** (ponte, placa, elevador, gangorra): `(x, z)` é o meio da borda de ENTRADA e ela ocupa os `L` blocos seguintes no rumo.
- **`period`, `open`, `phase`**: o ciclo dura `period` s; com `phase: 0` a peça começa ABERTA em t=0 e fica assim a fração `open`. `phase: 0.5` começa no meio do ciclo.
- **Nada de acaso nem de estado global.** Todo movimento é função de `t`; o que depende do jogador mora na bola.
- Quem cai abaixo do piso mais baixo da pista - 0,75 volta ao último lugar onde parou.

### Números para calibrar (medidos na física atual, taco base)

| força                  | 10% | 30% | 50% | 70% | 100% |
| ---------------------- | --- | --- | --- | --- | ---- |
| alcance na grama plana | 0,5 | 3,4 | 8,7 | 16  | 30   |
| no gelo                |     | 21  | 50  | 84  | 103  |
| na areia               |     | 1,4 | 2,2 | 3,3 | 5,2  |

- Subir `dy` em 4 blocos de rampa, saindo de 2 blocos antes: 0,5 pede 50%; 1,0 pede 60%; 2,0 pede 70%; 3,0 pede 80%.
- Salto com `.go(2.4, { kick: 0.62 }).gap(L, -0.62)`, saindo de 3 blocos antes: voa 1,6 a 60%, 3,3 a 70%, 5,3 a 80%, 7,6 a 90%, 10 a 100%.
- Looping `R` 1,35 pede 70% saindo de 5 blocos antes, ou um `boost` de 12 na entrada.
- Mureta devolve 72% da velocidade de impacto; bumper devolve 125%.

## 2. Início, copo e rota

| função                | o que faz                                            |
| --------------------- | ---------------------------------------------------- |
| `c.tee(x, y, z)`      | saída da bola. Obrigatório, e antes do resto         |
| `c.hole(x, y, z)`     | copo. Obrigatório uma vez; `.cup()` do path já chama |
| `c.way([x,y,z], ...)` | pontos da rota                                       |

A **rota** (`c.guide`) guia o robô, a câmera de abertura e o olhar do jogador. `path` a preenche sozinho, na ordem em que as peças são criadas. Com `poly`, `rect`, `disc`, `tele`, `cannon` ou `portal`, acrescente `c.way` nos pontos por onde se passa. Para uma faixa que NÃO é o caminho principal (atalho): `const q = c.path(...); q.noguide = true; q.go(5).end();`

## 3. Faixa contínua: `c.path(x, y, z, rumo, largura)`

Funciona como tartaruga: cada chamada anda a partir do ponto atual. Termine com `.cup()` ou `.end()`.

| método                              | efeito                                                                                                                                                                                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.cap()`                            | fecha o começo com mureta (use na saída)                                                                                                                                                                                                                            |
| `.go(L, opt)`                       | anda `L`. `dy`: sobe suave e chega plano. `kick`: rampa que termina inclinada (salto). `drop`: desce já inclinada e chega plana (negativo desce). `hump`: lombada dessa altura. `h: (u, v) => altura`: relevo livre, `u` 0..1 no comprimento e `v` -1..1 na largura |
| `.curve(graus, R, { dy, bank })`    | curva de raio `R` no centro da faixa; positivo = direita. `dy` sobe por igual; `bank` 0,3 a 0,6 inclina para dentro. `R` precisa ser maior que meia largura + 0,1. `curve(360, 3.6, { dy: -1.5 })` é uma rampa em hélice                                            |
| `.width(w, L)`                      | muda a largura ao longo de `L`                                                                                                                                                                                                                                      |
| `.surf('grass' / 'ice' / 'wood')`   | piso dos trechos seguintes                                                                                                                                                                                                                                          |
| `.walls(esq, dir)`                  | liga ou desliga muretas dos trechos seguintes                                                                                                                                                                                                                       |
| `.loop(R, desvio = 2.2)`            | looping; sai `desvio` à direita. Largura de até 1,5                                                                                                                                                                                                                 |
| `.pipe(L, alt = 0.7, { dy, surf })` | **meia-pipa**: seção em U, com `alt` nas bordas. `L` mínimo 6, já com 2,4 de entrada e 2,4 de saída suaves. Só tacada diagonal perto de 100% escapa                                                                                                                 |
| `.gap(L, dy = 0)`                   | vão vazio; continua `L` à frente e `dy` acima                                                                                                                                                                                                                       |
| `.round(R)`                         | termina num green redondo de raio `R` (maior que meia largura)                                                                                                                                                                                                      |
| `.cup(dx, dz)`                      | põe o copo no centro do green ou da arena final, e termina                                                                                                                                                                                                          |
| `.end(fecha = false)`               | termina; `true` põe mureta no fim                                                                                                                                                                                                                                   |
| `.at((c, q) => ...)`                | entrega `q = {x, y, z, h, w}` da posição atual para encaixar qualquer peça, sem andar                                                                                                                                                                               |

### Peças direto no path (já criam o vão, no rumo e na largura atuais)

| método                                                            | peça (opções na seção 5)                                                                                                                                                                                              |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.arena(R, vira, opt)`                                            | atravessa praça redonda e sai virando `vira` graus. `vira: null` = praça final, seguida de `.cup()`. `bowl: {r, d}` = relevo no centro. `open: [[rumo absoluto, largura]]` = saídas extras. `wOut` = largura da saída |
| `.gate(opt)` / `.door(id)` / `.tunnel(L)`                         | portão, porta trancada, túnel (anda `L`)                                                                                                                                                                              |
| `.drawbridge(L, opt)` / `.rocker(L, opt)` / `.turnbridge(L, opt)` | levadiça, gangorra, ponte giratória                                                                                                                                                                                   |
| `.blinks(n, L, { wave, ...opt })`                                 | `n` placas de comprimento `L` que somem; `wave` = atraso de cada uma, em fração do período                                                                                                                            |
| `.lift(L, dy, opt)`                                               | elevador; a pista continua `dy` acima (ou abaixo)                                                                                                                                                                     |
| `.swbridge(L, id)`                                                | ponte que só aparece com o interruptor `id`                                                                                                                                                                           |

```js
c.path(0, 0, 0, 0, 2.6)
  .cap()
  .go(4)
  .arena(3, 90, { bowl: { r: 1.6, d: -0.5 } })
  .go(3)
  .lift(2.6, 1.4)
  .go(2)
  .gate({ period: 3 })
  .go(3)
  .round(2.4)
  .cup();
```

## 4. Plataformas planas

- `c.rect(x0, z0, x1, z1, y, opt)`: retângulo, `z0 < z1`. Arestas: 0 = sul (`z1`, perto do jogador), 1 = leste, 2 = norte, 3 = oeste.
- `c.disc(x, z, r, y, opt)`: disco fechado.
- `c.poly([[x,z], ...], y, opt)`: qualquer contorno, em sentido ANTI-HORÁRIO visto de cima (invertido dá erro).
- `c.arena(x, z, R, { y, open: [[rumo, largura], ...], ...opt })`: praça redonda com aberturas. `c.mouth(x, z, R, rumo, largura)` devolve `[x, z]` onde o `path` daquela abertura começa.

Opções de todas: `surf` ('grass', 'ice', 'wood'), `open: [[aresta, de, até]]` (trecho sem mureta, medido do 1º vértice da aresta; só `[aresta]` abre inteira), `holes: [[[x,z]...]]` (buracos; `holeWalls: false` tira a mureta deles), `h` (altura da mureta), e:

- `bowls: [{ x, z, r, d, flat }]`: **relevo redondo**. `d` positivo é cratera, negativo é morro; `flat` é o raio plano no centro (0,5). O copo cabe no centro: `c.hole(x, y - d, z)`.
- **Ralo**: no mesmo objeto, `to: [x, y, z], heading, v` leva a bola a outro ponto. Quem passa a mais de `vmax` (6) atravessa. Ex.: `bowls: [{ x: 0, z: -5, r: 1.7, d: 0.5, to: [9, 0, -9], heading: 90 }]`.

**Emendar path e poly**: comece o `path` exatamente sobre a aresta aberta, com a mesma largura da abertura.

```js
c.rect(-3, -9, 3, -3, 0, {
  open: [
    [0, 1.5, 4.5],
    [2, 1.5, 4.5],
  ],
}); // abertura sul e norte, largura 3
c.path(0, 0, -9, 0, 3).go(4).round(2.4).cup();
```

## 5. Peças

### Que mudam com o tempo

| função                                                                                                | parâmetros e uso                                                                                                                                                                                                                       |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `c.gate(x, z, w, rumo, { y, period: 3, open: 0.45, phase })`                                          | **portão** que entra no chão. Luz verde, amarela (fecha em 0,6 s), vermelha. Dois com `phase` 0 e 0.5 pedem ritmo                                                                                                                      |
| `c.drawbridge(x, z, w, L, rumo, { y, period: 5, open: 0.5, phase, ang: 70, far, split, rail: true })` | **ponte levadiça**. Erguida, devolve a bola. `far`: dobradiça do outro lado (erguida, a bola cai no vão). `split`: duas folhas                                                                                                         |
| `c.blink(x, z, w, L, rumo, { y, period: 3, on: 0.6, phase })`                                         | **placa que some**; pisca em vermelho 0,9 s antes. Sem mureta                                                                                                                                                                          |
| `c.lift(x, z, w, L, y0, y1, rumo, { period: 6, hold: 0.3, phase })`                                   | **elevador** de `y0` (entrada) a `y1` (saída). `hold` = fração parada em cada ponta. Deixe pelo menos 2 s parado em cada ponta (`period * hold`), senão não dá tempo de mirar lá em cima                                                                                                  |
| `c.rocker(x, z, w, L, rumo, { y, amp: 11, period: 5, phase })`                                        | **gangorra** sobre vão. Em t=0 a entrada está baixa. `amp` até 14                                                                                                                                                                      |
| `c.turnbridge(x, z, w, L, rumo, { y, period: 4.5, hold: 0.45, phase, dir: 1 })`                       | **ponte giratória**: `(x, z)` é o CENTRO do vão de `L`; vira 90 graus por `period`. Use `w` até `0.35 * L`. Num vão quadrado serve de cruzamento                                                                                       |
| `c.roller(x, z, w, amp, period, rumo, { y, r: 0.42, phase })`                                         | **rolo** que anda ± `amp` no rumo e empurra a bola. Deixe 1 bloco entre o fim do curso e a mureta                                                                                                                                      |
| `c.cannon(x, z, rumo, dist, { y, dy, elev: 50, sweep, period: 4, phase, hold: 1 })`                   | **canhão**: engole a bola a 0,5 do centro, espera `hold` s e dispara; ela toca o chão a `dist`, `dy` acima. `sweep`: o cano varre ± graus, com alvo desenhado no chão. Depois rola mais 1,4 x `dist`: ponha mureta, areia ou `elev` 65 |
| `c.slider(x, z, sx, sz, amp, period, eixo = 90, y, phase)`                                            | bloco que desliza ± `amp` no rumo `eixo`                                                                                                                                                                                               |
| `c.platform(x, y, z, sx, sz, [dx, dy, dz], period, phase)`                                            | plataforma que carrega a bola entre -d e +d; `y` é o topo                                                                                                                                                                              |
| `c.hammer(x, z, L, amp, period, y, rumo, phase)`                                                      | pêndulo que atravessa uma pista desse rumo. `L` 2,4 e `amp` 0,6 rad servem para largura 2,8                                                                                                                                            |
| `c.spinner(x, z, L, vel, y, { arms: 1 })`                                                             | barra giratória; `vel` em rad/s, positivo = anti-horário                                                                                                                                                                               |
| `c.windmill(x, z, y, vel, w)`                                                                         | moinho com vão de 1,04. Só para pistas de rumo 0 ou 180; `w` = largura da pista                                                                                                                                                        |

### Que dependem da bola

| função                                             | parâmetros e uso                                                                                                                                                                                 |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `c.button(x, z, id, { y, r: 0.5, optional })`      | **interruptor** `id` (1 a 5, cada um com sua cor). Acionado, fica ligado para aquela bola até o fim do buraco. `optional: true` quando só abre atalho: sem isso o robô entende que é obrigatório |
| `c.door(x, z, w, id, rumo, { y })`                 | **porta** que some com o interruptor `id`                                                                                                                                                        |
| `c.swbridge(x, z, w, L, id, rumo, { y })`          | **ponte** que aparece com o interruptor `id`                                                                                                                                                     |
| `c.coin(x, y, z)` / `c.coins([x,y,z], [x,y,z], n)` | **moedas** no piso `y`. Opcionais: use para premiar a linha arriscada. De 3 a 6 por buraco                                                                                                       |
| `c.portal([x, y, z, rumo], [x, y, z, rumo])`       | **portal duplo**; `rumo` = para onde a bola SAI. Mantém velocidade (mínimo 3) e ângulo de entrada. Deixe 2,5 blocos livres na frente de cada um                                                  |
| `c.thin(x, z, hx, hz, y, rot, min = 1.6)`          | **gelo fino**: quebra se a bola ficar mais lenta que `min`. `hx`, `hz` = meias medidas                                                                                                           |

### Que alteram o movimento

| função                                                              | parâmetros e uso                                                                                                                                                                |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `c.carousel(x, z, r, grausPorSegundo = 45, y)`                      | **carrossel** rente ao piso; carrega a bola parada. Positivo = horário. Acima de 60 com `r` 2,3 ela escorrega para fora                                                         |
| `c.magnet(x, z, r, f, { y, period, post: true })`                   | **ímã**: `f` 5 a 9 puxa, negativo empurra, até o raio `r`. `period` faz pulsar. `post: false` tira o poste do centro                                                            |
| `c.tunnel(x, z, w, L, rumo, { y })`                                 | cobertura: a bola não pula para fora. Fica transparente com a bola dentro                                                                                                       |
| `c.jump(x, z, rumo, dist, { y, dy, elev: 60, r })`                  | **mola com pontaria**: cai a `dist`, `dy` acima                                                                                                                                 |
| `c.spring(x, z, [vx, vy, vz], y, r)`                                | mola com velocidade livre; `null` mantém aquele componente                                                                                                                      |
| `c.boost(x, z, rumo, y, v = 11, hx, hz)`                            | acelera até `v`                                                                                                                                                                 |
| `c.belt(x, z, hx, hz, rumo, y, v)`                                  | correnteza                                                                                                                                                                      |
| `c.sand(x, z, r, y, rz)` / `c.ice(x, z, hx, hz, y, rot)`            | manchas de areia e gelo                                                                                                                                                         |
| `c.wind(x0, z0, x1, z1, [fx, fy, fz], y0 = -1, y1 = 5, period = 0)` | vento na caixa; com `period` vem em rajadas. Combine com `fan`                                                                                                                  |
| `c.tele([x,y,z], [x,y,z], rumo, v = 5, T = 0.9)`                    | cano de mão única; sai no rumo com velocidade `v`                                                                                                                               |
| `c.bumper(x, z, y, r)` / `c.cyl(x, y, z, r, h, { look })`           | rebatedor / cilindro fixo ('stone', 'metal')                                                                                                                                    |
| `c.box(x, y, z, sx, sy, sz, { ry, look, e, move })`                 | caixa livre; aqui `y` é o CENTRO e `ry` positivo é anti-horário (rumo = `-ry`). `look`: 'wood', 'stone', 'metal', 'hazard'. `move: t => ({ p: [dx,dy,dz], rx, ry, rz })` em rad |

### Enfeites

`c.decor.push({ type, ... })`: `pond {x, z, r}` (lago sob a pista), `chasm {x, z}` (fenda), `fan {x, y, z, h}` (ventilador soprando no rumo `h`), `tower {x, z}` (farol), `target {x, y, z, rings: [[raio, cor], ...]}`.

## 6. Receitas de decisão

- **Segura ou arriscada**: rota longa pelo `path`, atalho com `.blinks` ou `gap`, moedas só no atalho.
- **Hora certa**: `gate` logo depois de uma curva, para o jogador escolher onde parar e esperar.
- **Força exata**: `thin` antes do green pede força mínima; o `ralo` pune quem chega devagar.
- **Chave**: `button` num canto da `arena`, `.door(id)` na saída.
- **Combinações que não valem a pena**: duas peças de ritmo com menos de 3 blocos entre elas; `carousel` colado na mureta; `portal` virado para a mureta; `magnet` alcançando o copo.

## 7. Conferir antes de entregar

1. Inclua o buraco em `src/mundos/<mundo>.js` sempre no FIM da lista e rode `node build.mjs`, que atualiza a quantidade e o par em `../golf-regras.js`: o índice identifica miniaturas e salas online.
2. `node test/holes.mjs 25,26 6 v` mostra as tacadas do robô nesses buracos. Bom sinal: ele termina em `par` ou uma abaixo; o par sai de `node test/partidas.mjs` (coluna "par justo"). Se bate no limite de 12, falta `c.way` ou a janela de tempo é curta.
3. `npm test` inteiro e uma foto com `tools/jogo.cjs` (`node build.mjs` antes).
4. Faixas da mesma altura não podem se cruzar: as muretas de uma atravessam a outra. Para cruzar por cima, deixe 1,2 de altura entre os pisos.
5. Os exemplos novos rodam em `node test/pecas.mjs -v`.

## 8. Criar outra peça

Física em `src/physics.js` (zona nova em `step`, ou corpo com `move`, `on(t)` ou `sw`), construtor em `src/course.js` (chame `_peca(tipo, dados)`), desenho em `src/pecas.js` (`DESENHO[tipo]`) e prova em `test/pecas.mjs`. Crie zonas antes do `finish()`: a física as indexa ao criar o `World`. Ao copiar a posição de uma bola para simular, use `copia(b.p)` de `physics.js`: `[...b.p]` perde os interruptores ligados.
