// Bosque Verde: manhã clara, pinheiros e madeira.
export const look = {
  g1: 0x8fd450,
  g2: 0x74bd3e,
  wall: 0xb5673a,
  skirt: 0x6b3f28,
  land: 0x5fae3f,
  land2: 0x3f8c37,
  top: 0x2f8fe6,
  hor: 0xd9f3ff,
  water: 0x2fa6de,
  solo: 'relva',
  exposicao: 1.14,
  sol: { dir: [13, 17, 8], cor: 0xffefc4, int: 3.3 },
  amb: { cor: 0xb4dcff, chao: 0x6f9c48, int: 1.45 },
  contorno: { cor: 0xe8ffc0, int: 0.4 },
  nevoa: { de: 38, ate: 165, dens: 0.22, alt: 4, sol: 0.55 },
  nuvem: { cor: 0xffffff, quanto: 0.55 },
  mureta: { tipo: 'madeira', cor: 0xb5673a, cor2: 0xdd9c5c, rugo: 0.7, relevo: 1.2 },
  margem: 0xb9b6a2,
};
const FOLHA = [0x2f8140, 0x45a04a, 0x276d3c];

export function montar(ctx) {
  const { cone, tronco, bola, junta, pinta, cilindro } = ctx.geo,
    [a, b, c] = FOLHA;
  ctx.horizonte({ cor: 0x3f8a52, alt: 13, varia: 7, dentes: 7 });
  ctx.espalha(junta([tronco(0.16, 0.8, 0x7a4a2a), cone(1.15, 1.6, 1.4, c), cone(0.92, 1.4, 2.2, a), cone(0.62, 1.2, 3, b)]), 150, {
    min: 5,
    escala: [0.8, 1.7],
    mancha: 1.4,
    material: ctx.mat.pintado({ balanco: 0.5 }),
  });
  ctx.espalha(
    junta([
      tronco(0.14, 1.1, 0x8a5a34),
      bola(0.95, 0, 1.8, 0, 0x6db84a),
      bola(0.6, 0.6, 1.4, 0.2, 0x5ca83f),
      bola(0.5, -0.5, 1.5, -0.3, 0x83c955),
    ]),
    40,
    { min: 5, escala: [0.8, 1.4], mancha: 1.3, material: ctx.mat.pintado({ balanco: 0.8 }) },
  );
  ctx.espalha(pinta(new ctx.THREE.IcosahedronGeometry(0.5, 0).scale(1.2, 0.75, 1).translate(0, 0.2, 0), 0x9aa39a), 40, {
    min: 1.6,
    escala: [0.4, 1.5],
    mancha: 0.9,
    inclina: 0.4,
  });
  ctx.capim({ n: 420, cor: 0x4f9a35, cor2: 0xa4dc5a });
  // flores e cogumelos perto da pista
  const flor = cor =>
    junta([cilindro(0.012, 0.012, 0.2, 0.1, 0x4f9a35, 3), bola(0.055, 0, 0.22, 0, cor, 0), bola(0.03, 0, 0.27, 0, 0xffd23f, 0)]);
  for (const cor of [0xffffff, 0xff8fb0, 0xffd84a])
    ctx.espalha(flor(cor), 26, {
      min: 0.6,
      alcance: 12,
      escala: [0.8, 1.4],
      afunda: 0.02,
      sombra: false,
      material: ctx.mat.pintado({ some: false }),
    });
  ctx.ar({ n: 60, cor: [0xfff6c8, 0xffffff], tam: [0.012, 0.03], vel: [0.25, 0.05, 0.1], ondula: 0.9, opaco: 0.7 });
}
