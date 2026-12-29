# Telas do Tacada Real

`base.js` tem as peças comuns. As telas ficam em `inicio.js`, `partida.js`, `amigos.js` (salas online), `colecao.js`, `premios.js` (loja, desafios, sorte e baús), `temporada.js`, `passos.js`, `conquistas.js`, `perfil.js` e `ajuda.js`. Os ajustes ficam em `ajustes.js`; teclado, controle, toque e leitor de tela, em `../acesso/`.

## Criar uma tela nova

1. Crie `golf/src/telas/minha.js`.
2. Registre a tela e importe o arquivo em `main.js` com `import './telas/minha.js';`.

```js
import { I } from '../icons.js';
import { registrar, janela, abas, linha, barra, act, B } from './base.js';

registrar({
  id: 'liga',
  nome: 'Liga',
  icone: I.star,            // SVG; os coloridos começam com i (I.iLoja)
  onde: 'destaque',         // 'menu' = barra de baixo; 'destaque' = cartaz sob o logotipo; vazio = só por abrirTela
  ordem: 10,                // menor aparece antes
  selo: () => '2 prontos',  // só no menu: etiqueta verde quando há algo a receber; '' some
  resumo: () => '5º lugar', // só no destaque
  progresso: () => 0.4,     // só no destaque, de 0 a 1
  visivel: () => true,      // opcional
  abrir: v => act.liga(v || 'agora'),
});

act.liga = aba =>
  janela({
    id: 'liga',             // o mesmo id redesenha sem piscar e guarda foco e rolagem
    titulo: 'Liga',
    tam: 'm',               // 's' 500, 'm' 720, 'l' 900, '' 1060 px
    tema: 'gelo',           // opcional: gramado do topo com as cores do mundo
    topo: abas('liga', aba, [['agora', 'Agora'], ['antes', 'Semana passada', 3]]),
    corpo: linha({ icone: I.crown, titulo: 'Bia', sub: '320 pontos', extra: barra(3, 10, 'cz') }),
    pe: B('close', 'Entendi', 'pri'), // rodapé, sempre visível
  });
```

- Início enxuto: a barra de baixo tem 5 itens. Conquistas abrem pelo perfil (a placa do canto avisa quantas medalhas há para receber) e a Tacada da sorte, pelos desafios. Antes de pôr um sexto item, veja se ele cabe dentro de um que já existe.
- De outro lugar: `abrirTela('liga', 'antes')`, ou um botão com `data-a="tela" data-v="liga:antes"`.
- Prêmio extra no resultado final: `extrasFinal.push(({ pos, n, venceu, modo, mundo, online }) => [{ icone: I.star, texto: '+3 estrelas', sub: 'para a trilha da temporada' }])`. A função roda uma vez por partida, antes de salvar, então pode creditar o prêmio nela.

## Peças de base.js

| Peça | Para quê |
|---|---|
| `janela({id, titulo, corpo, tam, fechar, pe, topo, tema})` | janela com foco preso, Esc e setas. `fechar` é a ação do X e do Esc (`'close'` se omitido, `''` não deixa sair) |
| `modal(titulo, corpo, tam, fechar, extras)` | forma curta da mesma janela |
| `abas(acao, atual, [[valor, texto, contador?]])` | cada aba chama `act[acao](valor)` |
| `linha({icone, titulo, sub, extra, fim, cls})` | item em lista; `cls: 'ok'` pronto, `'feito'` recebido |
| `barra(valor, max, 'cz')` | progresso; `cz` é para fundo claro |
| `cartao({arte, titulo, sub, a, v, sel, apagado, fim})` | item em grade (`<div class="grid">`) |
| `B(acao, texto, cor, valor, desabilitado)` | botão |
| `bola(id)` | bola 3D com a aparência `id`; serve de retrato do jogador |
| `sequencia([[ms, pulou => ...]])` | animação em passos que clique ou tecla pula; vai direto ao fim com movimento reduzido |
| `conta(elemento, de, ate, ms, formato)` | número que sobe |
| `toast`, `coin`, `gem`, `fmt`, `esc`, `plural`, `tempo` | textos |
| `G` | estado do jogo: `match`, `net`, `ctx`, `scr`, `demo`, `run()`, `startDemo()`, `meP()`, `stage` |

`data-foco` num botão faz o foco começar nele. Sem isso, começa no primeiro `.b.pri` ou `.b.gr`. Nome vindo de jogador passa por `esc()` antes de entrar no HTML.

## Cor por função

| Classe | Uso |
|---|---|
| `pri` amarelo | jogar ou seguir em frente, um por janela |
| `gr` verde | receber ou melhorar |
| `bl` azul | escolher, usar |
| `gm` turquesa | gastar gemas |
| `wh` branco | opção secundária, comprar visual com moedas |
| `rd` vermelho | sair, abandonar |

Botão desabilitado sempre vem com o motivo por escrito ao lado ("Faltam 250 moedas").

## Progressão

Contas em `src/progresso/` (sem tela) e `src/meta.js`; o catálogo de visuais é `src/visual/catalogo.js`.

- Conceder prêmio: `const l = da({ coins, gems, xp, bau: 'prata', visual: ['flag', 'listrada'], cartas: { raiz: 2 } })`, depois `G.ctx = { loot: l, t: 'Título', type: 'prata', volta: 'liga' }; loot()`. `volta` é a tela para onde Guardar leva. Visual repetido vira moedas.
- Fato novo: `soma('nome')` ou `maior('nome', valor)`; a conquista é uma linha em `progresso/conquistas.js`. Desafio do dia: `track('id')`.
- Estrelas da temporada: `ganha(n)` de `progresso/temporada.js`.
- Marca do buraco: `marca(h)`, `estrelas(h)` e `soma3()` de `progresso/marcas.js`, com `h` vindo de `HOLES`. A chave é mundo + nome: renomear um buraco apaga a marca dele.
- Aviso no canto, longe da bola: `avisa({ icone, titulo, sub })` de `telas/avisos.js`.
- Desenho de qualquer visual: `arte('ball' | 'trail' | 'flag' | 'festa', id)` de `telas/arte.js`.
- Mexeu em prêmio, preço ou nível? Rode `node test/economia.mjs` e veja o ritmo de cada perfil.

## Acesso

- Texto que cita tecla ou botão nunca é fixo: use `comando(acao)` de `../acesso/textos.js` ou `frase(id)` de `../tutorial/meio.js` (muda com mouse, toque, teclado ou controle) ou `tecla(acao)` de `../acesso/teclas.js` (tecla atual, já que dá para trocar). `aoTrocar(f)` de `../acesso/entrada.js` avisa quando o meio muda.
- Tecla nova de jogo: acrescente em `ACOES` e compare com `acaoDe(e.code)`, nunca com o código da tecla.
- `fala(texto)` de `../acesso/leitor.js` fala com o leitor de tela. `toast` já fala sozinho.
- Animação nova consulta `calmo()`, que junta o sistema e a opção do jogo; no CSS, `.calmo`. Cena nova que toma a tela entra em `Cena.pula()`, e assim teclado, controle e toque pulam.
- Ajuste novo: valor padrão em `meta.js` e uma linha com `opcoes()` ou `barraDe()` na aba certa de `ajustes.js`.
- Fonte em px cresce com a opção de texto. Confira em 1024x600 no tamanho Maior.

Celular: os ajustes de tela pequena ficam todos em `src/celular.css` (em pé até 600 px de largura, deitado até 480 px de altura). Confira tela nova em 390x844 e 844x390.
