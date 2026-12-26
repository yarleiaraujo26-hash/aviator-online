// Cânion Vermelho: fim de tarde quente, sombra arroxeada, arenito.
export const look = {
  g1: 0xa2dd5e,
  g2: 0x7cc046,
  wall: 0xe9b56c,
  skirt: 0xa3512c,
  land: 0xeda067,
  land2: 0xcf7040,
  top: 0x3f7fd8,
  hor: 0xffd9a6,
  water: 0x3aa7c9,
  areia: 0xf6d08a,
  margem: 0xb9673c,
  solo: 'areia',
  exposicao: 1.1,
  sol: { dir: [16, 15, 8], cor: 0xffdcae, int: 3.5 },
  amb: { cor: 0xc4c4ff, chao: 0xe0a070, int: 1.6 },
  contorno: { cor: 0xffb060, int: 0.55 },
  nevoa: { de: 40, ate: 170, dens: 0.3, alt: 5, sol: 0.9, cor: 0xffd2a0, brilho: 0xffc070 },
  nuvem: { cor: 0xffeedd, quanto: 0.35 },
  mureta: { tipo: 'pedra', cor: 0xdda05e, cor2: 0xf3cc8c, rugo: 0.92, relevo: 1.6, sem: 3 },
  efeito: { piso: 'grama', fora: 'areia', roda: true },
};
const [A, B] = [0x5fa04c, 0x4a8a42];

export function montar(ctx) {
  const { junta, pinta, cilindro } = ctx.geo,
    T = ctx.THREE,
    braco = (x, y, s) => [
      pinta(new T.CylinderGeometry(0.13, 0.13, 0.5, 7).rotateZ(Math.PI / 2).translate(x * 0.35, y, 0), B),
      pinta(new T.CapsuleGeometry(0.13, 0.5 * s, 3, 7).translate(x * 0.58, y + 0.3 * s, 0), A),
    ];
  ctx.horizonte({ cor: 0xc96f45, alt: 15, varia: 9, dentes: 4 });
  ctx.espalha(junta([pinta(new T.CapsuleGeometry(0.24, 1.6, 4, 8).translate(0, 1, 0), A), braco(1, 1.1, 1), braco(-1, 0.8, 1.2)]), 46, {
    min: 2.6,
    escala: [0.7, 1.3],
    mancha: 0.7,
  });
  // mesas de arenito em camadas
  ctx.espalha(
    junta([
      cilindro(1.5, 2.1, 2.2, 1.1, 0xc9683a, 7),
      cilindro(1.25, 1.5, 0.7, 2.5, 0xeca566, 7),
      cilindro(1.0, 1.2, 1.5, 3.5, 0xb9552d, 7),
      cilindro(1.05, 1.0, 0.25, 4.3, 0xf0b27a, 7),
    ]),
    34,
    { min: 11, escala: [1, 2.6], mancha: 2.6, raioSombra: 13 },
  );
  ctx.espalha(pinta(new T.IcosahedronGeometry(0.5, 0).scale(1.2, 0.75, 1).translate(0, 0.2, 0), 0xb9603a), 46, {
    min: 1.6,
    escala: [0.35, 1.5],
    mancha: 0.9,
    inclina: 0.5,
  });
  ctx.capim({ n: 170, cor: 0xb98a3c, cor2: 0xf0d07a, alt: [0.2, 0.42] });
  ctx.ar({ n: 70, cor: [0xffd9a0, 0xffb878], tam: [0.012, 0.028], vel: [1.1, 0.02, 0.4], ondula: 0.6, opaco: 0.55 });
}
