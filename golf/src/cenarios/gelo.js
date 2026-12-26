// Vale Gelado: manhã fria, sombra azul, neve que brilha.
export const look = {
  g1: 0xe8f8f6,
  g2: 0xbfe6e8,
  wall: 0x4c8ee0,
  skirt: 0x7fa9d6,
  land: 0xf4f9ff,
  land2: 0xd8e8fa,
  top: 0x3f78d8,
  hor: 0xe9e4ff,
  water: 0x2b8fd0,
  tufo: 0x8fcfdc,
  areia: 0xf1dfb0,
  margem: 0xdcebfa,
  solo: 'neve',
  exposicao: 1.2,
  sol: { dir: [11, 18, 11], cor: 0xfff0dc, int: 2.8 },
  amb: { cor: 0xb4d0ff, chao: 0xcfe0f5, int: 1.7 },
  contorno: { cor: 0xbfe2ff, int: 0.5 },
  nevoa: { de: 32, ate: 150, dens: 0.3, alt: 4, sol: 0.5 },
  nuvem: { cor: 0xffffff, quanto: 0.6 },
  mureta: { tipo: 'gelo', cor: 0x4f97e6, cor2: 0xf6fbff, rugo: 0.35, relevo: 0.8, reflexo: 0.35 },
  gelo: { cor: 0x55b4ea, cor2: 0xa6e2fb },
  efeito: { piso: 'neve', fora: 'neve', roda: true },
};
const [A, B, D] = [0x2f7f80, 0x3f9690, 0x266d72];

export function montar(ctx) {
  const { cone, tronco, junta, pinta, bola } = ctx.geo,
    T = ctx.THREE;
  ctx.horizonte({ cor: 0xb9d0ee, alt: 24, varia: 16, dentes: 6 });
  ctx.espalha(
    junta([
      tronco(0.16, 0.8, 0x7a4a2a),
      cone(1.15, 1.6, 1.4, D),
      cone(0.92, 1.4, 2.2, A),
      cone(0.62, 1.2, 3, B),
      cone(0.66, 0.7, 2.62, 0xffffff),
      cone(0.42, 0.75, 3.3, 0xffffff),
      cone(0.9, 0.55, 1.95, 0xffffff),
    ]),
    150,
    { min: 5, escala: [0.8, 1.7], mancha: 1.4, material: ctx.mat.pintado({ balanco: 0.35 }) },
  );
  // pedra com touca de neve
  ctx.espalha(
    junta([
      pinta(new T.IcosahedronGeometry(0.5, 0).scale(1.2, 0.75, 1).translate(0, 0.2, 0), 0x9fb8d2),
      pinta(new T.IcosahedronGeometry(0.42, 0).scale(1.15, 0.45, 1).translate(0, 0.42, 0), 0xffffff),
    ]),
    40,
    { min: 1.6, escala: [0.4, 1.5], mancha: 0.9, inclina: 0.3 },
  );
  // montinhos de neve
  ctx.espalha(junta([bola(0.8, 0, -0.35, 0, 0xffffff, 2), bola(0.5, 0.6, -0.2, 0.2, 0xf2f8ff, 1)]), 34, {
    min: 1.4,
    alcance: 16,
    escala: [0.5, 1.3],
    afunda: 0.05,
    sombra: false,
  });
  ctx.ar({ n: 420, tam: [0.02, 0.05], vel: [0.25, -0.95, 0.1], ondula: 0.5, opaco: 0.95 });
}
