// Ruínas da Selva: luz dourada filtrada, névoa baixa verde, pedra com musgo.
export const look = {
  g1: 0x74d25c,
  g2: 0x55ab48,
  wall: 0xb9b39a,
  skirt: 0x77715c,
  land: 0x46a04a,
  land2: 0x2a6c3c,
  top: 0x3a9cc4,
  hor: 0xe3f7c4,
  water: 0x1fa79b,
  fundo: 0x0c5a52,
  margem: 0x8f8b74,
  pedra: 0xa9a68c,
  malho: 0x8f8b74,
  solo: 'mata',
  exposicao: 1.2,
  sol: { dir: [8, 18, 9], cor: 0xffeeb0, int: 3.1 },
  amb: { cor: 0xa6e6d2, chao: 0x3f7a48, int: 1.35 },
  contorno: { cor: 0xdcffa0, int: 0.5 },
  nevoa: { de: 32, ate: 140, dens: 0.26, alt: 2.4, sol: 0.7 },
  nuvem: { cor: 0xf6ffe6, quanto: 0.6 },
  mureta: { tipo: 'ruina', cor: 0xa8a489, cor2: 0xc6c1a4, rugo: 0.95, relevo: 1.8, musgo: 0x5d9a3c, sem: 5 },
  efeito: { piso: 'grama', fora: 'poeira', roda: true },
};
const L = [0x35a24c, 0x55bb4c, 0x267f42];

export function montar(ctx) {
  const { junta, pinta, bola, caixa } = ctx.geo,
    T = ctx.THREE;
  ctx.horizonte({ cor: 0x3c8a5c, alt: 17, varia: 8, dentes: 8 });
  const folhas = [...Array(7)].map((_, i) =>
    pinta(
      new T.ConeGeometry(0.28, 1.7, 4)
        .scale(1, 1, 0.25)
        .rotateZ(Math.PI / 2 + 0.45)
        .translate(-0.75, -0.28, 0)
        .rotateY((i / 7) * Math.PI * 2)
        .translate(0.35, 3.1, 0),
      L[i % 3],
      0.08,
    ),
  );
  ctx.espalha(junta([pinta(new T.CylinderGeometry(0.11, 0.2, 3.1, 6).translate(0, 1.55, 0), 0x8f6a42), folhas]), 90, {
    min: 4.5,
    escala: [0.8, 1.6],
    mancha: 0.9,
    material: ctx.mat.pintado({ balanco: 0.9 }),
  });
  ctx.espalha(
    junta([
      pinta(new T.IcosahedronGeometry(0.7, 0).scale(1, 0.7, 1).translate(0, 0.35, 0), L[0]),
      bola(0.5, 0.5, 0.3, 0.2, L[1], 0),
      bola(0.35, -0.45, 0.25, 0.3, L[2], 0),
    ]),
    90,
    { min: 1.8, escala: [0.6, 1.4], mancha: 1.1, material: ctx.mat.pintado({ balanco: 1.2 }) },
  );
  // pirâmides em degraus
  ctx.espalha(junta([0, 1, 2, 3].map(i => caixa(5 - i * 1.2, 0.9, 5 - i * 1.2, 0, 0.45 + i * 0.9, 0, i % 2 ? 0xb0ad92 : 0x8f8b74))), 5, {
    min: 14,
    escala: [1, 1.7],
    raioSombra: 24,
  });
  ctx.espalha(pinta(new T.IcosahedronGeometry(0.5, 0).scale(1.2, 0.75, 1).translate(0, 0.2, 0), 0x9aa39a), 40, {
    min: 1.6,
    escala: [0.4, 1.5],
    mancha: 0.9,
    inclina: 0.4,
  });
  ctx.capim({ n: 420, cor: 0x2f7d3a, cor2: 0x86d052, alt: [0.25, 0.6] });
  ctx.ar({ n: 70, cor: [0xfff2a0, 0xd8ff9a], tam: [0.015, 0.04], vel: [0.1, 0.08, 0.06], ondula: 1.3, opaco: 0.9, pisca: 1, soma: true });
}
