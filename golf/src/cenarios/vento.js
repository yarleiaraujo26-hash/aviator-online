// Penhasco dos Ventos: ilhas no mar, céu aberto, muretas brancas com faixa coral.
export const look = {
  g1: 0xb2e05a,
  g2: 0x93cb48,
  wall: 0xfff6e8,
  skirt: 0xb08a68,
  land: 0x1f86d0,
  land2: 0x1f86d0,
  top: 0x1f74e0,
  hor: 0xe2f1ff,
  water: 0x14aee8,
  fundo: 0x0a74cc,
  chao: 'mar',
  exposicao: 1.14,
  sol: { dir: [11, 17, 11], cor: 0xfff0cc, int: 3.2 },
  amb: { cor: 0xa8d2ff, chao: 0x7fb8e0, int: 1.5 },
  contorno: { cor: 0xfff0d8, int: 0.45 },
  nevoa: { de: 50, ate: 190, dens: 0.14, alt: 4, sol: 0.8, brilho: 0xffe6c4 },
  nuvem: { cor: 0xffffff, quanto: 0.7 },
  mureta: { tipo: 'faixa', cor: 0xfbf4e8, cor2: 0xf26a4f, rugo: 0.55, relevo: 0.7 },
  efeito: { piso: 'grama', fora: 'agua', roda: true },
};
const L = [0x5fb04c, 0x76c653, 0x4a9a42];

export function montar(ctx) {
  const { cone, junta, pinta, cilindro } = ctx.geo,
    T = ctx.THREE,
    lista = ctx.sorteia(26, { min: 12, escala: [0.8, 1.9], y: () => -3 + ctx.r() * 4 });
  ctx.instancia(
    junta([
      pinta(new T.ConeGeometry(2.6, 6, 8).rotateX(Math.PI).translate(0, -3, 0), 0xb08a66),
      cilindro(2.7, 2.6, 0.5, 0.1, L[1], 8),
      cone(0.8, 1.5, 1.1, L[2]),
      cone(0.55, 1.2, 1.9, L[0]),
    ]),
    lista,
    { sombra: false },
  );
  // onde a ponta da ilha toca a água
  ctx.espuma(
    ctx.colunas.concat(
      lista
        .map(p => ({ x: p.x, z: p.z, r: 2.6 * p.escala[0] * (1 + (-7 - p.y) / (6 * p.escala[1])) }))
        .filter(p => p.r > 0.15)
        .map(p => ({ ...p, r: p.r + 0.25 })),
    ),
  );
  ctx.ar({ n: 46, cor: 0xffffff, tam: [0.012, 0.03], vel: [2.2, 0.05, 0.5], ondula: 0.8, opaco: 0.6 });
}
