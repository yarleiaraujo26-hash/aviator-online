// Catálogo dos visuais colecionáveis. Só dados: funciona também fora do navegador.
// k: desenho (pintados em pintura.js); rar: raridade; via: como se obtém. Sem via, vem de baú ou da loja.
// via: { nv: nível } | { cq: conquista, n: degrau (1 a 3) } | { te: tema da temporada, também à venda }
export const BALLS = [
  { id: 'classica', name: 'Clássica', c: ['#ffffff'], rar: 0 },
  { id: 'sol', name: 'Sol', c: ['#ffd23f'], rar: 0 },
  { id: 'menta', name: 'Menta', c: ['#5fe0b5'], rar: 0 },
  { id: 'praia', name: 'Praia', c: ['#ff5a5f', '#ffffff', '#2f9fe8', '#ffffff', '#ffd23f', '#ffffff'], k: 'gomos', rar: 1 },
  { id: 'zebra', name: 'Zebra', c: ['#ffffff', '#20242c'], k: 'faixas', rar: 1 },
  { id: 'melancia', name: 'Melancia', c: ['#2f9a48', '#1c6b33'], k: 'gomos', rar: 1 },
  { id: 'galaxia', name: 'Galáxia', c: ['#2a1e63', '#ff7ad9', '#7fe3ff'], k: 'pontos', rar: 2 },
  { id: 'lava', name: 'Lava', c: ['#2b0f0c', '#ff6a1f', '#ffc83d'], k: 'veios', rar: 2 },
  { id: 'ouro', name: 'Ouro maciço', c: ['#ffc83d'], k: 'metal', rar: 3 },
  { id: 'coral', name: 'Coral', c: ['#ff8d7a', '#ffe9df'], k: 'poa', rar: 0 },
  { id: 'damas', name: 'Tabuleiro', c: ['#fff4dc', '#b5432f'], k: 'xadrez', rar: 1 },
  { id: 'joaninha', name: 'Joaninha', c: ['#e2382f', '#1d1a22'], k: 'joaninha', rar: 1 },
  { id: 'vitral', name: 'Vitral', c: ['#1c2440', '#ff5a5f', '#ffc83d', '#2fb8a6', '#3f7cf0', '#b06bff'], k: 'vitral', rar: 2 },
  { id: 'planeta', name: 'Planeta', c: ['#d98a4e', '#f3cf9a', '#a8552f', '#fff0d4'], k: 'planeta', rar: 2 },
  { id: 'circuito', name: 'Circuito', c: ['#0d3b33', '#46f0b0', '#d9ff6b'], k: 'circuito', rar: 2, luz: 1 },
  { id: 'opala', name: 'Opala', c: ['#eafcff', '#ffc2ec', '#a9e8ff', '#d9ffc9'], k: 'nuvens', rar: 3 },
  { id: 'certeira', name: 'Na mosca', c: ['#ffffff', '#e2382f'], k: 'alvo', rar: 2, via: { cq: 'primeira', n: 2 } },
  { id: 'prata', name: 'Prata de lei', c: ['#d5deea'], k: 'metal', rar: 3, via: { cq: 'vitorias', n: 3 } },
  { id: 'meianoite', name: 'Meia-noite', c: ['#141a33', '#ffd76a'], k: 'estrelas', rar: 2, via: { nv: 12 } },
  // temporadas
  { id: 'petala', name: 'Pétala', c: ['#ffd9e8', '#ff7fae', '#ffd23f'], k: 'flores', rar: 2, via: { te: 0 } },
  { id: 'onda', name: 'Onda', c: ['#0f6fb8', '#3cc4e0', '#e9fbff'], k: 'ondas', rar: 2, via: { te: 1 } },
  { id: 'lunar', name: 'Lunar', c: ['#e8e4d2', '#bdb79f', '#fffbe9'], k: 'crateras', rar: 2, via: { te: 2 } },
  { id: 'bigorna', name: 'Bigorna', c: ['#3a3f4b', '#ff7a1f', '#ffd76a'], k: 'placas', rar: 2, via: { te: 3 } },
  { id: 'folhagem', name: 'Folhagem', c: ['#1f6b3c', '#6cc24a', '#c9f27a'], k: 'folhas', rar: 2, via: { te: 4 } },
  { id: 'confeito', name: 'Confeito', c: ['#ff9fc6', '#fff6e0', '#7fd8ff', '#ffd23f', '#a77bff'], k: 'confeito', rar: 2, via: { te: 5 } },
];
// p: partículas que a bola solta ao correr (só na sua, para não poluir a mesa)
export const TRAILS = [
  { id: 'nuvem', name: 'Nuvem', c: ['#ffffff'], rar: 0 },
  { id: 'brasa', name: 'Brasa', c: ['#ffd23f', '#ff5a1f'], rar: 1 },
  { id: 'gelo', name: 'Geada', c: ['#e8fbff', '#46b9ff'], rar: 1 },
  { id: 'neon', name: 'Neon', c: ['#5dff9b', '#19c8ff'], rar: 2 },
  { id: 'arco', name: 'Arco-íris', c: ['#ff4d6d', '#ffd23f', '#4be08a', '#46b9ff', '#a77bff'], rar: 3 },
  { id: 'limao', name: 'Limonada', c: ['#f6ff9a', '#9fe02f'], rar: 0 },
  { id: 'poente', name: 'Poente', c: ['#ffcf6b', '#ff6f61', '#7a3fa0'], rar: 1 },
  { id: 'faiscas', name: 'Faíscas', c: ['#fff3b0', '#ffae2b'], rar: 2, p: 'faisca' },
  { id: 'cometa', name: 'Cauda de cometa', c: ['#ffffff', '#8fd3ff', '#5b2ee0'], rar: 2, p: 'poeira', via: { cq: 'relampago', n: 2 } },
  { id: 'realeza', name: 'Realeza', c: ['#fff3c4', '#ffc928', '#b3261e'], rar: 3, p: 'brilho', via: { nv: 20 } },
  { id: 'brisa', name: 'Brisa florida', c: ['#ffe1ee', '#ff8fbd'], rar: 2, p: 'petala', via: { te: 0 } },
  { id: 'espuma', name: 'Espuma', c: ['#ffffff', '#5fd6ee'], rar: 2, p: 'bolha', via: { te: 1 } },
  { id: 'luar', name: 'Luar', c: ['#fff6cf', '#6f7fe0'], rar: 2, p: 'brilho', via: { te: 2 } },
  { id: 'fagulha', name: 'Fagulha', c: ['#ffd76a', '#ff5a1f', '#5a1a10'], rar: 2, p: 'faisca', via: { te: 3 } },
  { id: 'vagalume', name: 'Vaga-lume', c: ['#e4ff8a', '#3fae5a'], rar: 2, p: 'lume', via: { te: 4 } },
  { id: 'granulado', name: 'Granulado', c: ['#ffd1e6', '#fff0b8', '#b5ecff'], rar: 2, p: 'confeito', via: { te: 5 } },
];
// Bandeira do copo na sua tela. A do mundo troca de cor conforme a pista.
export const FLAGS = [
  { id: 'mundo', name: 'Do mundo', c: ['#f0463c', '#c22a21'], rar: 0 },
  { id: 'listrada', name: 'Listrada', c: ['#ffffff', '#1e6fe0'], k: 'listras', rar: 0 },
  { id: 'largada', name: 'Largada', c: ['#ffffff', '#1b1f2a'], k: 'xadrez', rar: 1 },
  { id: 'diagonal', name: 'Diagonal', c: ['#ffc928', '#14824a'], k: 'diagonal', rar: 1 },
  { id: 'raios', name: 'Raios de sol', c: ['#ff7a3d', '#ffd23f'], k: 'raios', rar: 1 },
  { id: 'losangos', name: 'Losangos', c: ['#5b2ee0', '#ff7ad9'], k: 'losangos', rar: 2 },
  { id: 'coroada', name: 'Coroada', c: ['#b3261e', '#ffc928'], k: 'coroa', rar: 3 },
  { id: 'exploradora', name: 'Exploradora', c: ['#0f9d7a', '#ffe9b8'], k: 'rosa', rar: 2, via: { cq: 'volta', n: 3 } },
  { id: 'atalhada', name: 'Seta', c: ['#14233f', '#ffc928'], k: 'seta', rar: 2, via: { cq: 'atalhos', n: 2 } },
  { id: 'veterana', name: 'Veterana', c: ['#27324f', '#d5deea'], k: 'estrela', rar: 2, via: { nv: 6 } },
  { id: 'florida', name: 'Florida', c: ['#ff8fbd', '#fff3f8'], k: 'flor', rar: 1, via: { te: 0 } },
  { id: 'marinha', name: 'Marinha', c: ['#0f6fb8', '#e9fbff'], k: 'ondas', rar: 1, via: { te: 1 } },
  { id: 'noturna', name: 'Noturna', c: ['#1c2150', '#ffe9a0'], k: 'lua', rar: 1, via: { te: 2 } },
  { id: 'flamejante', name: 'Flamejante', c: ['#3a1410', '#ff7a1f', '#ffd23f'], k: 'fogo', rar: 1, via: { te: 3 } },
  { id: 'folheada', name: 'Folheada', c: ['#d7f5a8', '#2f8a45'], k: 'folha', rar: 1, via: { te: 4 } },
  { id: 'caramelo', name: 'Caramelo', c: ['#fff0f6', '#ff6fa5'], k: 'diagonal', rar: 1, via: { te: 5 } },
];
// Comemoração quando a sua bola cai no copo
export const FESTAS = [
  { id: 'confete', name: 'Confete', c: ['#ff4d6d', '#ffd23f', '#4be08a', '#46b9ff', '#a77bff'], rar: 0 },
  { id: 'moedas', name: 'Chafariz de moedas', c: ['#ffc928', '#fff3c4', '#e59a10'], rar: 1 },
  { id: 'geiser', name: 'Gêiser', c: ['#ffffff', '#8fe0ff', '#3cb4ee'], rar: 1 },
  { id: 'tinta', name: 'Banho de tinta', c: ['#ff4d8d', '#ffb51f', '#19c8ff', '#7a4dff'], rar: 2 },
  { id: 'fogos', name: 'Fogos', c: ['#ff5a5f', '#ffd23f', '#6be8ff', '#c58bff'], rar: 3 },
  { id: 'estrelas', name: 'Chuva de estrelas', c: ['#fff3b0', '#ffffff', '#ffd23f'], rar: 2, via: { cq: 'estrelas', n: 2 } },
  { id: 'trovoada', name: 'Trovoada', c: ['#e9f6ff', '#8fb7ff', '#5b6cff'], rar: 2, via: { cq: 'intocavel', n: 1 } },
  { id: 'petalas', name: 'Pétalas', c: ['#ffd9e8', '#ff8fbd', '#ffffff'], rar: 2, via: { te: 0 } },
  { id: 'bolhas', name: 'Bolhas', c: ['#e9fbff', '#9fe6f7', '#ffffff'], rar: 2, via: { te: 1 } },
  { id: 'luas', name: 'Poeira de lua', c: ['#fff6cf', '#a9b4ff', '#ffffff'], rar: 2, via: { te: 2 } },
  { id: 'vulcao', name: 'Vulcão', c: ['#ff5a1f', '#ffc83d', '#3a1f1a'], rar: 2, via: { te: 3 } },
  { id: 'enxame', name: 'Vaga-lumes', c: ['#e4ff8a', '#9fe85a', '#fffbd0'], rar: 2, via: { te: 4 } },
  { id: 'doces', name: 'Pinhata', c: ['#ff9fc6', '#ffd23f', '#7fd8ff', '#a77bff', '#ffffff'], rar: 2, via: { te: 5 } },
];
export const LISTA = { ball: BALLS, trail: TRAILS, flag: FLAGS, festa: FESTAS };
export const TIPO = {
  ball: ['Bola', 'Bola nova'],
  trail: ['Rastro', 'Rastro novo'],
  flag: ['Bandeira', 'Bandeira nova'],
  festa: ['Embocada', 'Embocada nova'],
};
export const acha = (k, id) => LISTA[k].find(x => x.id === id) || LISTA[k][0];
