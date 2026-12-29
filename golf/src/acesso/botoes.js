// Desenho dos botões do controle, conforme a marca. glifo('ok') devolve HTML para usar em qualquer texto.
//   nomes: ok, volta, rumo, topo, esq, dir, finoE, finoD, menu, info, L (analógico esquerdo), R (direito), cruz
const F = (d, c) =>
  `<svg viewBox="0 0 24 24"><path d="${d}" fill="none" stroke="${c}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
const MARCAS = {
  xbox: {
    ok: ['A', '#8be36b'],
    volta: ['B', '#ff8b80'],
    rumo: ['X', '#8fc4ff'],
    topo: ['Y', '#ffd84d'],
    esq: ['LB'],
    dir: ['RB'],
    finoE: ['LT'],
    finoD: ['RT'],
    menu: ['☰', '', 'Menu'],
    info: ['⧉', '', 'Visualizar'],
  },
  ps: {
    ok: [F('M5 5l14 14M19 5L5 19', '#a9c6ff'), '', 'Xis'],
    volta: [F('M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z', '#ff9d95'), '', 'Círculo'],
    rumo: [F('M5 5h14v14H5z', '#f3b0e2'), '', 'Quadrado'],
    topo: [F('M12 4l9 15H3z', '#8fe8cd'), '', 'Triângulo'],
    esq: ['L1'],
    dir: ['R1'],
    finoE: ['L2'],
    finoD: ['R2'],
    menu: ['Options'],
    info: ['Create'],
  },
  nintendo: {
    ok: ['B'],
    volta: ['A'],
    rumo: ['Y'],
    topo: ['X'],
    esq: ['L'],
    dir: ['R'],
    finoE: ['ZL'],
    finoD: ['ZR'],
    menu: ['+', '', 'Mais'],
    info: ['-', '', 'Menos'],
  },
};
const COMUNS = {
  L: ['L', '', 'Analógico esquerdo'],
  R: ['R', '', 'Analógico direito'],
  cruz: ['<svg viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor"/></svg>', '', 'Direcional'],
};
let marca = 'xbox';
export const marcaDe = id =>
  /054c|playstation|dualshock|dualsense|sony/i.test(id) || /^wireless controller/i.test(id)
    ? 'ps'
    : /057e|nintendo|switch|joy-?con/i.test(id) || /^pro controller/i.test(id)
      ? 'nintendo'
      : 'xbox';
export const poeMarca = id => (marca = marcaDe(id));
export function glifo(n) {
  const [t, c = '', nome = ''] = MARCAS[marca][n] || COMUNS[n],
    redondo = ['ok', 'volta', 'rumo', 'topo', 'L', 'R'].includes(n);
  return `<kbd class="gl ${redondo ? 'red' : ''} ${n === 'L' || n === 'R' ? 'ana' : ''}" ${c ? `style="color:${c}"` : ''} ${nome ? `role="img" aria-label="${nome}"` : ''}>${t}</kbd>`;
}
