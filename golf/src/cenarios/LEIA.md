# Cenários: um arquivo por mundo

Cada mundo tem `src/cenarios/<id>.js` (o `id` é o de `THEMES` em `holes.js`) e exporta duas coisas:

```js
export const look = { ... };        // cores e parâmetros; o que faltar vem do PADRAO em index.js
export function montar(ctx) { ... } // coloca o cenário do mundo; roda a cada buraco e a cada troca de nível gráfico
```

Mundo novo: crie o arquivo e acrescente uma linha de `import` e o nome em `CENARIOS`, em `index.js`.
Pista, muretas, piso, zonas, obstáculos, bandeira, terreno, colunas e céu são montados pelo `render.js` a partir do `look`. O `montar` só acrescenta o que está em volta.

## ctx

| Campo                                       | O que é                                                                                                |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `THREE`, `stage`, `grupo`, `course`, `look` | three, o palco, o `Group` do buraco (tudo dentro dele é descartado sozinho), a pista e o look completo |
| `q`                                         | nível gráfico: 0 Leve, 1 Médio, 2 Alto                                                                 |
| `r()`                                       | aleatório com semente do buraco. Use sempre este, nunca `Math.random`                                  |
| `mar`, `yChao`                              | se o chão é mar; altura do chão plano (no mar, -7)                                                     |
| `centro {x,z}`, `limites {x0,x1,z0,z1}`     | retângulo da pista                                                                                     |
| `colunas`                                   | `[{x,z,r}]` das colunas que sustentam a pista                                                          |
| `dist(x,z)`                                 | distância até a borda da pista                                                                         |
| `altura(x,z)`                               | altura do terreno, já com as colinas                                                                   |
| `livre(x,z,folga)`                          | verdadeiro se não encosta na pista nem em lago                                                         |
| `tempo`                                     | uniform `{ value }` em segundos, para shaders                                                          |
| `anima(f)`                                  | chama `f(dt, T)` a cada quadro. Prefira mover no shader                                                |
| `canvasTex(w,h,desenha,{repete})`           | textura desenhada em canvas                                                                            |

### Geometria pintada (`ctx.geo`)

Cor por vértice: várias peças de cores diferentes viram uma malha só. Todas saem prontas para `junta`.

- `pinta(geometria, cor, grad = 0.05, y0 = 1)`: pinta qualquer geometria; `grad` clareia para cima
- `junta([...])`: une (aceita listas dentro de listas)
- `cone(r, h, y, cor, lados)`, `tronco(r, h, cor, lados)`, `cilindro(r1, r2, h, y, cor, lados)`, `bola(r, x, y, z, cor, detalhe)`, `caixa(sx, sy, sz, x, y, z, cor)`
- `capim(cor1, cor2, laminas, alt, r)`: moita de lâminas

`junta` só une o que tem os mesmos atributos: passe tudo por `pinta`.

### Materiais (`ctx.mat`)

- `pintado({ balanco, liso, dupla, some })`: para geometria pintada. `balanco` mexe com o vento (0,5 árvore, 6 capim), `liso` tira as facetas, `dupla` mostra os dois lados, `some: false` desliga o pontilhado que apaga o objeto perto da câmera (use em coisa baixa)
- `liso(cor, { roughness, metalness, reflexo, flatShading, map })`: vira Lambert no Leve
- `agua({ cor, fundo, forma: 'mar' | 'caixa' | 'disco', hx, hz, r, fluxo: [vx, vz] })`: a geometria precisa de uv; com `caixa` e `disco` a margem ganha espuma
- `luz(cor)`: sem sombreamento (lâmpada, lava)

### Colocar na cena

- `malha(geo, mat, x, y, z, { sombra, giro, escala })`: objeto único
- `instancia(geo, lista, { material, sombra, raioSombra, mancha })`: lista de `{ x, z, y, giro, rx, rz, escala: n ou [x,y,z], cor }`. Sem `y`, assenta no terreno. Só quem está a menos de `raioSombra` (15) projeta sombra. `mancha` é o raio de uma sombra macia no chão, que segura o objeto quando não há sombra (Leve)
- `sorteia(n, { min, alcance, escala: [a,b], afunda, y, varia, inclina })`: posições em volta da pista. No Leve sorteia 55% de `n`; no Alto, 125%
- `espalha(geo, n, opções das duas)`: `sorteia` e `instancia` juntos
- `capim({ n, cor, cor2, alt, min, alcance })`: capim rente à pista (não existe no Leve)
- `ar({ n, cor, tam, vel, ondula, caixa, opaco, pisca, soma })`: neve, pólen, poeira, vaga-lumes em volta da câmera, movidos no shader. `soma: true` brilha; `cor` aceita duas cores
- `horizonte({ cor, alt, varia, raio, dentes })`: serra distante em anel
- `espuma([{x,z,r}], y)`: anéis de espuma na água

Exemplo:

```js
const pinheiro = junta([tronco(0.16, 0.8, 0x7a4a2a), cone(1.1, 1.6, 1.4, 0x2f8140)]);
ctx.espalha(pinheiro, 80, { min: 5, escala: [0.8, 1.7], mancha: 1.4, material: ctx.mat.pintado({ balanco: 0.5 }) });
```

## look

| Chave                                                               | Uso                                                                                                                         |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `g1`, `g2`                                                          | os dois tons do gramado                                                                                                     |
| `mureta { tipo, cor, cor2, rugo, relevo, reflexo, sem }`            | `tipo`: `madeira`, `pedra`, `gelo`, `ruina` (aceita `musgo`), `faixa`. Tipo novo: função em `DESENHO`, `visual/texturas.js` |
| `wall`, `skirt`                                                     | cor simples da mureta (compatibilidade); saia e colunas                                                                     |
| `solo`                                                              | textura do terreno: `relva`, `areia`, `neve`, `mata`                                                                        |
| `land`, `land2`                                                     | os dois tons do terreno                                                                                                     |
| `chao`                                                              | `terra`, `mar` ou `nenhum` (faça o seu em `montar`)                                                                         |
| `relevo(x, z, d)`                                                   | opcional: altura do terreno, com x e z a partir do centro e `d` = distância à pista. Devolva 0 para `d` menor que 5         |
| `top`, `meio`, `hor`, `nuvem { cor, quanto }`                       | céu. `quanto` de 0 a 1                                                                                                      |
| `sol { dir, cor, int }`, `amb { cor, chao, int }`, `exposicao`      | luz direta, luz de sombra (é ela que dá a cor das sombras) e brilho geral                                                   |
| `contorno { cor, int }`                                             | luz de contorno                                                                                                             |
| `nevoa { cor, de, ate, dens, alt, base, sol, brilho }`              | `de`/`ate`: distância; `dens`/`alt`/`base`: névoa baixa; `sol`/`brilho`: clarão na direção do sol                           |
| `water`, `fundo`, `margem`                                          | água rasa, água funda, pedras do lago                                                                                       |
| `areia`, `gelo { cor, cor2 }`, `tufo`, `pedra`, `malho`, `bandeira` | cores de peças da pista                                                                                                     |
| `efeito { piso, fora }`                                             | partícula ao quicar e ao sair: `grama`, `areia`, `neve`, `poeira`, `agua`                                                   |

## Cuidados

- **Orçamento por mundo**, em chamadas de desenho somando a sombra: até 35 no Leve, 60 no Médio, 70 no Alto. Triângulos: até 30 mil, 80 mil e 110 mil. Confira com `node tools/custo.cjs 12,30-35` (nada = os 50; `--cenas` mede sobrevoo, comemoração, replay e pódio; `--detalhe` lista cada chamada; `--memoria` procura vazamento). No Alto a cena é desenhada mais de uma vez: `stage.r.info.render` sozinho mostra só a última.
- **Junção automática** (`visual/enxuga.js`): depois do `montar`, malhas soltas com material de `ctx.mat` viram um desenho só e o que está fora da vista não vai para a placa. Quem anima continua mexendo na malha original. Fica de fora quem tem textura, transparência, brilho próprio ou `renderOrder`. Não troque cor nem material de uma malha depois do `montar`: use `visible`, posição, giro e escala. Uma `instancia` é parada; se for mover as cópias, ponha `userData.fixa = false` nela ainda dentro do `montar`.
- Um tipo de objeto repetido é sempre uma `instancia`, nunca um laço de `malha`.
- Material opaco: sempre por `ctx.mat`, que passa pela fábrica `fecha`/`padrao` de `visual/materiais.js`. É ela que liga o recorte da câmera (o objeto some quando tapa a bola). Com material do three criado à mão, isso não acontece.
- Shader próprio com `onBeforeCompile`: use `remenda(material, chave, uniforms, vert, frag)` de `visual/luz.js`. O three compara só o texto da função; sem uma chave própria, dois materiais diferentes podem acabar dividindo o mesmo shader.
- `ShaderMaterial` próprio: termine com `#include <tonemapping_fragment>` e `#include <colorspace_fragment>`, senão a cor muda entre Médio e Alto. Para a névoa, veja `NEVOA` em `visual/luz.js`.
- Textura guardada fora do buraco (reaproveitada entre buracos): marque `textura.fica = true`, senão ela é descartada na troca.
- Nada pode tapar a pista: deixe `min` de pelo menos 4 para objetos altos.
