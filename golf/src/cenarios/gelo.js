// Vale Gelado: fim de tarde, neve azulada, vila acesa e aurora ao longe.
import { uniAr, NEVOA } from '../visual/luz.js';

export const look = {
  // piso mais escuro que a neve: a bola branca precisa se destacar em qualquer nível gráfico
  g1: 0x5cbdb2,
  g2: 0x49a6a4,
  wall: 0x4c8ee0,
  skirt: 0x7f9fdc,
  land: 0xf4f6ff,
  land2: 0xcfdcf8,
  top: 0x1f3a8c,
  meio: 0x6f7ad0,
  hor: 0xf6c3b2,
  water: 0x1f6fc0,
  fundo: 0x0b2f6e,
  tufo: 0x9fe0dc,
  areia: 0xc3cdf0,
  margem: 0xcfd8f6,
  solo: 'neve',
  exposicao: 1.3,
  sol: { dir: [-13, 14, -8], cor: 0xffd2a6, int: 2.6 },
  amb: { cor: 0xadc8ff, chao: 0xb9c4ee, int: 2 },
  contorno: { cor: 0xffc4b0, int: 0.6 },
  nevoa: { cor: 0xb6b6e8, de: 30, ate: 135, dens: 0.3, alt: 4, sol: 0.8, brilho: 0xffb48c },
  nuvem: { cor: 0xffc9c4, quanto: 0.45 },
  mureta: { tipo: 'gelo', cor: 0x4a86de, cor2: 0xf2f5ff, rugo: 0.35, relevo: 0.8, reflexo: 0.35 },
  gelo: { cor: 0x2f86d6, cor2: 0x63b6ea },
  efeito: { piso: 'neve', fora: 'neve', roda: true },
};
const [A, B, D] = [0x2f7f80, 0x3f9690, 0x266d72],
  NEVE = 0xf6f8ff,
  SOMBRA = 0xdfe5ff,
  LUZ = 0xffd07a,
  MADEIRA = 0x7a4a35,
  FESTA = [0xffc65a, 0xff7a6b, 0x7fe3ff, 0xffe9b0];

export function montar(ctx) {
  const { tronco, junta, pinta, bola, caixa, cilindro } = ctx.geo,
    { q, r, course, dist, altura } = ctx,
    T = ctx.THREE,
    C = new T.Color(),
    M = new T.Matrix4(),
    P = new T.Vector3(),
    Q = new T.Quaternion(),
    E = new T.Euler(),
    S = new T.Vector3(),
    marcos = course.decor.filter(d => d.type === 'marco' && !d.auto);
  course.decor = course.decor.filter(d => !d.auto); // reservas de uma montagem anterior (troca de nível gráfico)

  // Tudo que é parado vira duas malhas só: uma com luz e sombra, outra acesa
  const lote = [],
    aceso = [],
    halos = [], // [x, y, z, raio, cor]
    poca = []; // luz no chão: [x, z, raio, cor]
  const matriz = (x, y, z, giro = 0, k = 1, rx = 0, rz = 0) =>
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, giro, rz, 'YXZ')), Array.isArray(k) ? S.set(...k) : S.set(k, k, k));
  const poe = (g, x, y, z, giro, k, rx, rz) => lote.push(g.clone().applyMatrix4(matriz(x, y, z, giro, k, rx, rz)));
  const acende = (g, x, y, z, giro, k) => aceso.push(g.clone().applyMatrix4(matriz(x, y, z, giro, k)));
  const no = (x, z, giro, k, lx, ly, lz) => new T.Vector3(lx, ly, lz).applyMatrix4(matriz(x, altura(x, z), z, giro, k));
  const reserva = (x, z, raio) => course.decor.push({ type: 'marco', auto: true, x, z, r: raio });

  // Faixa atrás de quem joga: nada alto ali, senão tapa a câmera
  const rota = course.guide
    .slice(0, -1)
    .map((g, i, a) => {
      const n = a[Math.min(i + 2, a.length - 1)],
        dx = n[0] - g[0],
        dz = n[2] - g[2],
        l = Math.hypot(dx, dz) || 1;
      return [g[0], g[2], dx / l, dz / l];
    })
    .filter(p => p[2] || p[3]);
  const atras = (x, z, folga) =>
    rota.some(([gx, gz, fx, fz]) => {
      const t = (x - gx) * fx + (z - gz) * fz;
      return t < 1 && t > -8 && Math.abs((x - gx) * fz - (z - gz) * fx) < folga;
    });
  // Distância até a borda não basta: no meio de uma praça larga ela também é grande
  const fora = (x, z, folga) =>
    [0, 1, 2, 3, 4, 5, 6, 7, 8].every(i => {
      const a = i * 0.785,
        k = i ? folga : 0;
      return !ctx.stage.chaoSob(x + Math.cos(a) * k, 90, z + Math.sin(a) * k, 200);
    });
  // Lugar livre mais perto de um ponto, a pelo menos `raio + min` da pista
  const acha = (ax, az, raio, min = 2.2, max = 13, larga = 0) => {
    let m = null;
    for (let k = 0; k < 260; k++) {
      const a = r() * 6.283,
        d = Math.sqrt(r()) * (max + raio + 6),
        x = ax + Math.cos(a) * d,
        z = az + Math.sin(a) * d,
        e = dist(x, z);
      if (e < raio + min || e > raio + max || atras(x, z, raio + 2.4) || Math.hypot(x - ini[0], z - ini[2]) < larga) continue;
      if (course.decor.some(o => o.r && Math.hypot(o.x - x, o.z - z) < o.r + raio)) continue;
      const nota = d + Math.max(0, e - raio - min) * 0.4;
      if ((!m || nota < m.nota) && fora(x, z, raio + min)) m = { x, z, nota };
    }
    if (m) reserva(m.x, m.z, raio);
    return m;
  };
  const cup = course.cup,
    ini = course.start,
    meio = course.guide[Math.floor(course.guide.length * 0.55)],
    vira = (x, z, p) => Math.atan2(p[0] - x, p[2] - z); // giro que deixa a frente (+z) olhando para p

  // ---------- céu ----------
  ctx.horizonte({ cor: 0x9a8fd0, alt: 20, varia: 15, dentes: 6 });
  if (q) ctx.horizonte({ cor: 0xb3a1d8, alt: 9, varia: 7, dentes: 9, raio: 112 });
  aurora(ctx);

  // ---------- marcos próprios de cada buraco ----------
  const MONTE0 = pinta(new T.IcosahedronGeometry(0.6, 0).scale(1, 0.75, 1), NEVE),
    MONTE = q ? pinta(new T.IcosahedronGeometry(0.6, 1).scale(1, 0.75, 1), NEVE) : MONTE0,
    pinguins = []; // { x, y, z, giro, k, tipo, f }
  const FEITO = {
    pedras(d) {
      const g = cor =>
        junta([
          pinta(new T.CylinderGeometry(0.36, 0.42, 0.1, 18).translate(0, 0.05, 0), 0x565f78),
          pinta(new T.CylinderGeometry(0.42, 0.42, 0.13, 18).translate(0, 0.165, 0), 0x79839c),
          pinta(new T.CylinderGeometry(0.33, 0.42, 0.1, 18).translate(0, 0.28, 0), 0x8f99b2),
          cilindro(0.2, 0.2, 0.03, 0.345, cor, 14),
          caixa(0.07, 0.12, 0.07, 0, 0.41, -0.12, cor),
          caixa(0.075, 0.06, 0.36, 0, 0.48, 0.02, cor),
        ]);
      d.lista.forEach(([x, z], i) => poe(g([0xe8433f, 0xffc531, 0xe8433f][i % 3]), x, d.y || 0, z, i * 1.3));
    },
    // Mastro listrado do polo, em cima do ímã
    polo(d) {
      for (let i = 0; i < 7; i++)
        lote.push(cilindro(0.17, 0.17, 0.34, 0.17 + i * 0.34, i % 2 ? 0xffffff : 0xe23b3f, 14).translate(d.x, 0, d.z));
      lote.push(cilindro(0.34, 0.5, 0.2, 0.05, NEVE, 14).translate(d.x, 0, d.z));
      acende(pinta(new T.SphereGeometry(0.3, 14, 10), 0xffd873), d.x, 2.62, d.z);
      halos.push([d.x, 2.62, d.z, 1.5, 0xffc86a]);
    },
    lago(d) {
      const y = ctx.yChao + 0.05,
        t = trincas(ctx).clone();
      t.repeat.setScalar(d.r / 5);
      t.needsUpdate = true;
      ctx.malha(
        new T.CircleGeometry(d.r, 40).rotateX(-Math.PI / 2),
        ctx.mat.liso(0xffffff, { map: t, roughness: 0.12, reflexo: 0.5 }),
        d.x,
        y,
        d.z,
        { sombra: false },
      );
      const n = Math.round(d.r * 5);
      for (let i = 0; i < n; i++) {
        const a = ((i + r() * 0.5) / n) * 6.283,
          k = 0.45 + r() * 0.5,
          x = d.x + Math.cos(a) * d.r,
          z = d.z + Math.sin(a) * d.r;
        if (dist(x, z) > 0.9) poe(MONTE0, x, y - 0.12, z, r() * 6, [k * 1.3, k * 0.7, k]);
      }
    },
    placa(d) {
      const g = junta([
        caixa(0.09, 1.1, 0.09, 0, 0.55, 0, MADEIRA),
        pinta(new T.CylinderGeometry(0.42, 0.42, 0.06, 3).rotateX(Math.PI / 2).translate(0, 1.12, 0.05), 0xe8433f),
        pinta(new T.CylinderGeometry(0.3, 0.3, 0.02, 3).rotateX(Math.PI / 2).translate(0, 1.12, 0.09), 0xffe9a8),
        caixa(0.05, 0.2, 0.02, 0, 1.16, 0.11, 0x3a2a3a),
        caixa(0.05, 0.05, 0.02, 0, 1.0, 0.11, 0x3a2a3a),
        bola(0.13, 0, 1.55, 0.02, NEVE, 0),
      ]);
      poe(g, d.x, altura(d.x, d.z), d.z, d.giro || 0);
    },
    // Casa de máquinas do teleférico, ao lado do elevador
    estacao(d) {
      const y = altura(d.x, d.z);
      poe(
        junta([
          caixa(1.7, 1.5, 2, 0, 0.75, 0, 0xc4574a),
          caixa(1.74, 0.2, 2.04, 0, 0.25, 0, 0x5d3a34),
          caixa(2.1, 0.16, 2.4, 0, 1.58, 0, 0x5d3a34),
          caixa(2.2, 0.2, 2.5, 0, 1.74, 0, NEVE),
        ]),
        d.x,
        y,
        d.z,
      );
      for (const s of [-0.5, 0.5]) {
        acende(caixa(0.04, 0.45, 0.6, -0.87, 0.95, s, LUZ), d.x, y, d.z);
        acende(caixa(0.5, 0.45, 0.04, s, 0.95, 1.02, LUZ), d.x, y, d.z);
      }
      halos.push([d.x - 1, y + 1, d.z, 1.4, 0xffb45a]);
    },
    // Arquibancada com torcida, virada para o copo
    torcida(d) {
      const giro = vira(d.x, d.z, cup),
        y = altura(d.x, d.z),
        n = q ? 5 : 2;
      for (let i = 0; i < 3; i++) {
        const h = 0.5 + i * 0.5;
        poe(caixa(4.6, h, 0.8, 0, h / 2, -i * 0.8, i % 2 ? 0x5f79c8 : 0x7f9be0), d.x, y, d.z, giro);
        for (let k = 0; k < n; k++) {
          const p = no(d.x, d.z, giro, 1, (k - (n - 1) / 2) * (4 / n) + (r() - 0.5) * 0.3, h, -i * 0.8);
          pinguins.push({ x: p.x, y: p.y, z: p.z, giro, k: 0.85 + r() * 0.3, tipo: 'pula', f: r() * 6 });
        }
      }
    },
    refletor(d) {
      const y = altura(d.x, d.z),
        giro = vira(d.x, d.z, cup);
      poe(junta([tronco(0.13, 5.4, 0x4d587c, 6), caixa(1.5, 0.75, 0.16, 0, 5.5, 0, 0x39436a)]), d.x, y, d.z, giro);
      for (const u of [-0.45, 0, 0.45])
        for (const v of [5.33, 5.67]) acende(caixa(0.34, 0.24, 0.04, u, v, 0.1, 0xfff3cf), d.x, y, d.z, giro);
      halos.push([d.x, y + 5.5, d.z, 2.6, 0xffe0a0]);
    },
    // Urso esculpido na neve
    urso(d) {
      const m = acha(d.x, d.z, 1.3, 1.2);
      if (!m) return;
      const g = junta([
        pinta(new T.IcosahedronGeometry(0.95, 1).scale(1, 1.05, 0.9).translate(0, 0.9, 0), NEVE),
        pinta(new T.IcosahedronGeometry(0.62, 1).translate(0, 2.05, 0.1), NEVE),
        pinta(new T.IcosahedronGeometry(0.3, 1).scale(1, 0.75, 1).translate(0, 1.93, 0.62), SOMBRA),
        bola(0.1, 0, 2.02, 0.9, 0x2b3150),
        ...[-1, 1].flatMap(s => [
          bola(0.19, s * 0.42, 2.55, 0, NEVE),
          bola(0.07, s * 0.24, 2.2, 0.66, 0x2b3150),
          bola(0.36, s * 0.55, 0.28, 0.75, NEVE),
          pinta(
            new T.IcosahedronGeometry(0.3, 1)
              .scale(0.8, 1.5, 0.8)
              .rotateZ(s * 0.5)
              .translate(s * 0.9, 1.25, 0.25),
            NEVE,
          ),
        ]),
        pinta(new T.TorusGeometry(0.52, 0.13, 6, 14).rotateX(Math.PI / 2).translate(0, 1.6, 0.08), 0xe8433f),
      ]);
      poe(g, m.x, altura(m.x, m.z) - 0.1, m.z, vira(m.x, m.z, meio), 1.15);
    },
    pinguim(d) {
      const giro = d.giro ?? vira(d.x, d.z, cup);
      pinguins.push({ x: d.x, y: d.y ?? altura(d.x, d.z), z: d.z, giro, k: d.k || 1, tipo: 'olha', f: r() * 6 });
    },
  };
  for (const d of marcos) FEITO[d.k]?.(d);

  // ---------- vila ----------
  const casa = (parede, telhado) =>
    junta([
      caixa(2.3, 1.35, 1.9, 0, 0.62, 0, parede),
      caixa(2.36, 0.22, 1.96, 0, 0.06, 0, 0x6d6a86),
      pinta(
        new T.CylinderGeometry(1, 1, 1.88, 3)
          .rotateX(-Math.PI / 2)
          .scale(1.33, 0.73, 1)
          .translate(0, 1.66, 0),
        parede,
      ),
      ...[-1, 1].flatMap(s => [
        pinta(new T.BoxGeometry(1.95, 0.12, 2.5).rotateZ(-s * 0.763).translate(s * 0.72, 1.78, 0), telhado),
        pinta(new T.BoxGeometry(1.9, 0.2, 2.6).rotateZ(-s * 0.763).translate(s * 0.8, 1.92, 0), NEVE, 0.02),
      ]),
      caixa(0.34, 1, 0.34, 0.62, 2.35, -0.45, 0x8a6f74),
      caixa(0.44, 0.14, 0.44, 0.62, 2.88, -0.45, NEVE),
      caixa(0.5, 0.85, 0.08, 0, 0.46, 0.96, 0x4f2f2a),
    ]);
  const janelas = junta([
      caixa(0.42, 0.42, 0.05, -0.72, 0.78, 0.96, LUZ),
      caixa(0.42, 0.42, 0.05, 0.72, 0.78, 0.96, LUZ),
      caixa(0.36, 0.36, 0.05, 0, 1.72, 0.95, 0xffb85a),
      caixa(0.05, 0.42, 0.42, 1.16, 0.78, 0, LUZ),
      caixa(0.05, 0.42, 0.42, -1.16, 0.78, 0, LUZ),
    ]),
    CASAS = [casa(0xa5523f, 0x55322c), casa(0x4f6fb0, 0x33406c), casa(0xc98a4a, 0x5d3a34)],
    fumaca = [],
    dir = [cup[0] - ini[0], cup[2] - ini[2]];
  for (let i = 0; i < [3, 6, 7][q]; i++) {
    // a maior parte perto do copo e do meio da pista, para a vila aparecer durante a jogada
    const f = [1.05, 0.55, 1.2, 0.8, 0.3, 1.3, 0.7][i],
      m = acha(ini[0] + dir[0] * f, ini[2] + dir[1] * f, 1.9, 2.8, 9, 11);
    if (!m) continue;
    const giro = vira(m.x, m.z, ini) + (r() - 0.5) * 0.7,
      k = 1 + r() * 0.3,
      y = altura(m.x, m.z) - 0.1;
    poe(CASAS[i % 3], m.x, y, m.z, giro, k);
    acende(janelas, m.x, y, m.z, giro, k);
    const c = no(m.x, m.z, giro, k, 0.62, 3, -0.45),
      j = no(m.x, m.z, giro, k, 0, 0.8, 1.05),
      p = no(m.x, m.z, giro, k, 0, 0, 1.9);
    fumaca.push([c.x, c.y, c.z]);
    halos.push([j.x, j.y, j.z, 1.4, 0xffb45a]);
    poca.push([p.x, p.z, 2.4, 0xffb978]);
  }

  // ---------- pista de patinação com pinguins ----------
  const rink = acha(meio[0], meio[2], 2.5, 1.6, 8);
  if (rink) {
    const y = altura(rink.x, rink.z) + 0.05,
      m = ctx.mat.liso(0xffffff, { map: riscos(ctx), roughness: 0.15, reflexo: 0.5 });
    ctx.malha(new T.CircleGeometry(2.5, 36).rotateX(-Math.PI / 2), m, rink.x, y, rink.z, { sombra: false });
    for (let i = 0; i < 16; i++) {
      const a = ((i + r() * 0.3) / 16) * 6.283;
      poe(MONTE0, rink.x + Math.cos(a) * 2.6, y - 0.08, rink.z + Math.sin(a) * 2.6, r() * 6, [0.85, 0.5, 0.7]);
    }
    for (let i = 0; i < 4; i++)
      pinguins.push({ x: rink.x, y, z: rink.z, k: 0.95, tipo: 'patina', f: i * 1.571 + r() * 0.5, R: i % 2 ? 1.05 : 1.75 });
    poca.push([rink.x, rink.z, 3.2, 0x8f9cff]);
  }

  // ---------- bonecos de neve ----------
  const boneco = junta([
    bola(0.5, 0, 0.42, 0, NEVE),
    bola(0.36, 0, 1.08, 0, NEVE),
    bola(0.27, 0, 1.58, 0, NEVE),
    pinta(new T.ConeGeometry(0.05, 0.28, 5).rotateX(Math.PI / 2).translate(0, 1.57, 0.38), 0xff8a2b),
    ...[-0.09, 0.09].map(x => bola(0.035, x, 1.66, 0.24, 0x222840, 0)),
    ...[1, 1.2].map(y => bola(0.035, 0, y, 0.35, 0x222840, 0)),
    pinta(new T.TorusGeometry(0.25, 0.07, 5, 10).rotateX(Math.PI / 2).translate(0, 1.36, 0), 0xe8433f),
    caixa(0.13, 0.36, 0.06, 0.14, 1.2, 0.3, 0xe8433f),
    cilindro(0.3, 0.3, 0.04, 1.79, 0x2d3560, 10),
    cilindro(0.18, 0.2, 0.3, 1.95, 0x2d3560, 10),
    ...[-1, 1].map(s => pinta(new T.CylinderGeometry(0.022, 0.03, 0.62, 4).rotateZ(s * 1.1).translate(s * 0.58, 1.24, 0), MADEIRA)),
  ]);
  for (let i = 0; i < [2, 4, 5][q]; i++) {
    const g = course.guide[Math.floor(((i + 0.6) / 5) * course.guide.length)],
      m = acha(g[0], g[2], 0.6, 0.7, 3, 5);
    if (m) poe(boneco, m.x, altura(m.x, m.z) - 0.05, m.z, vira(m.x, m.z, g), 0.8 + r() * 0.35);
  }

  // ---------- pedras, montinhos e cristais ----------
  const pedra = junta([
    pinta(new T.IcosahedronGeometry(0.5, 0).scale(1.2, 0.75, 1).translate(0, 0.2, 0), 0x8c93c4),
    pinta(new T.IcosahedronGeometry(0.42, 0).scale(1.15, 0.45, 1).translate(0, 0.42, 0), NEVE),
  ]);
  for (const p of ctx.sorteia(28, { min: 1.5, alcance: 30, escala: [0.4, 1.4], inclina: 0.3 }))
    poe(pedra, p.x, p.y, p.z, p.giro, p.escala, p.rx, p.rz);
  for (const p of ctx.sorteia(26, { min: 1.3, alcance: 14, escala: [0.6, 1.7] }))
    poe(MONTE, p.x, p.y, p.z, p.giro, [p.escala[0] * 1.3, p.escala[1] * 0.6, p.escala[2]]);
  // cristal: prismas com ponta, inclinados para fora de um mesmo pé
  const cristal = junta(
    [
      [0, 0, 1.5, 0.24, 0.05, 0],
      [0.3, 0.1, 1, 0.19, 0, -0.38],
      [-0.28, 0.05, 1.15, 0.2, 0.1, 0.32],
      [0.05, 0.28, 0.75, 0.16, 0.45, 0],
      [-0.05, -0.27, 0.85, 0.17, -0.4, 0.1],
    ].map(([x, z, h, w, a, b]) =>
      [
        pinta(new T.CylinderGeometry(w * 0.75, w, h * 0.7, 5).translate(0, h * 0.35, 0), 0x74c8ff, 0.35, 0.8),
        pinta(new T.ConeGeometry(w * 0.75, h * 0.35, 5).translate(0, h * 0.87, 0), 0xc9f1ff, 0.2, 0.9),
      ].map(g => g.applyMatrix4(matriz(x, 0, z, 0, 1, a, b))),
    ),
  );
  for (let i = 0; i < [4, 8, 10][q]; i++) {
    const g = course.guide[Math.floor(r() * course.guide.length)],
      m = acha(g[0], g[2], 0.5, 0.6, 5, 5);
    if (!m) continue;
    const k = 0.7 + r() * 0.8;
    acende(cristal, m.x, altura(m.x, m.z) - 0.08, m.z, r() * 6, k);
    poca.push([m.x, m.z, 1.5 * k, 0x6fb4ff]);
  }

  // ---------- luzes na beira da pista ----------
  const corda = [];
  for (const b of course.bordas) {
    let falta = 0.6;
    for (let i = 0; i < b.pts.length - (b.fecha ? 0 : 1); i++) {
      const p = b.pts[i],
        n = b.pts[(i + 1) % b.pts.length],
        d = Math.hypot(n.p[0] - p.p[0], n.p[1] - p.p[1], n.p[2] - p.p[2]);
      for (; falta < d; falta += q ? 1.25 : 2.5)
        corda.push([0, 1, 2].map(j => p.p[j] + ((n.p[j] - p.p[j]) * falta) / d + p.u[j] * 0.36 + p.o[j] * 0.13));
      falta -= d;
    }
  }
  if (corda.length) {
    const o = new T.InstancedMesh(new T.OctahedronGeometry(0.056, 0), ctx.mat.luz(0xffffff), corda.length);
    corda.forEach((p, i) => {
      o.setMatrixAt(i, M.makeTranslation(...p));
      o.setColorAt(i, C.set(FESTA[i % 4]));
    });
    o.computeBoundingSphere();
    ctx.grupo.add(o);
  }
  const poste = junta([
      tronco(0.05, 1.25, 0x39436a, 6),
      caixa(0.3, 0.06, 0.3, 0, 1.25, 0, 0x39436a),
      pinta(new T.ConeGeometry(0.24, 0.18, 4).rotateY(Math.PI / 4).translate(0, 1.66, 0), NEVE),
    ]),
    lampada = caixa(0.2, 0.28, 0.2, 0, 1.42, 0, 0xffdc92);
  for (const b of course.bordas) {
    let s = 2.5;
    for (let i = 1; i < b.pts.length; i++) {
      const p = b.pts[i],
        a = b.pts[i - 1],
        x = p.p[0] + p.o[0] * 0.95,
        z = p.p[2] + p.o[2] * 0.95;
      s += Math.hypot(p.p[0] - a.p[0], p.p[2] - a.p[2]);
      if (s < 5.5 || p.u[1] < 0.9 || p.p[1] - ctx.yChao > 2) continue;
      if (dist(x, z) < 0.8 || !ctx.livre(x, z, 0.5) || atras(x, z, 0.9) || !fora(x, z, 0.5)) continue;
      s = 0;
      const y = altura(x, z);
      poe(poste, x, y, z);
      acende(lampada, x, y, z);
      halos.push([x, y + 1.42, z, 0.6, 0xffb760]);
      poca.push([x, z, 1.9, 0xffb978]);
    }
  }

  // ---------- floresta ----------
  // cones sem fundo: ninguém vê, e são a maior parte dos triângulos do cenário
  const saia = (raio, h, y, cor) => pinta(new T.ConeGeometry(raio, h, q ? 7 : 6, 1, true).translate(0, y, 0), cor),
    pinheiro = junta([
      tronco(0.16, 0.8, 0x5d3a34),
      saia(1.15, 1.6, 1.4, D),
      saia(0.92, 1.4, 2.2, A),
      saia(0.62, 1.2, 3, B),
      saia(0.66, 0.7, 2.62, NEVE),
      saia(0.42, 0.75, 3.3, NEVE),
      saia(0.9, 0.55, 1.95, NEVE),
    ]);
  ctx.instancia(
    pinheiro,
    ctx.sorteia(125, { min: 4.6, escala: [0.8, 1.7] }).filter(p => dist(p.x, p.z) > 12 || !atras(p.x, p.z, 2)),
    { mancha: 1.4, raioSombra: 10, material: ctx.mat.pintado({ balanco: 0.35 }) },
  );

  teleferico(ctx, poe, matriz, marcos);
  ctx.malha(junta(lote), ctx.mat.pintado());
  if (aceso.length) ctx.malha(junta(aceso), ctx.mat.luz(0xffffff, { vertexColors: true }), 0, 0, 0, { sombra: false });
  if (pinguins.length) bando(ctx, pinguins, matriz);
  brilhos(ctx, poca, true);
  if (q) brilhos(ctx, halos, false);
  if (fumaca.length) chamine(ctx, fumaca);
  ctx.ar({ n: 380, tam: [0.012, 0.032], vel: [0.25, -0.95, 0.1], ondula: 0.5, opaco: 0.8 });
}

// ---------- texturas (guardadas entre buracos) ----------
const T1 = {};
const desenho = (ctx, nome, f) => {
  const t = (T1[nome] ||= ctx.canvasTex(512, 512, f, { repete: true }));
  t.fica = true;
  return t;
};
const sorte = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// lago rachado: placas com fendas claras e escuras
const trincas = ctx =>
  desenho(ctx, 'trincas', (g, w) => {
    const r = sorte(11);
    g.fillStyle = '#3f86cf';
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = i % 2 ? 'rgba(160,220,255,.12)' : 'rgba(20,50,130,.12)';
      g.beginPath();
      g.ellipse(r() * w, r() * w, 30 + r() * 70, 20 + r() * 40, r() * 3, 0, 7);
      g.fill();
    }
    const racha = (x, y, a, n, l) => {
      const ramos = [];
      g.lineWidth = l;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < n; k++) {
        a += (r() - 0.5) * 0.9;
        x += Math.cos(a) * 26;
        y += Math.sin(a) * 26;
        g.lineTo(x, y);
        if (l > 1.6 && r() < 0.45) ramos.push([x, y, a + (r() < 0.5 ? 1 : -1), 4, l * 0.5]);
      }
      g.stroke();
      for (const p of ramos) racha(...p);
    };
    for (let i = 0; i < 12; i++) {
      g.strokeStyle = i % 4 ? 'rgba(235,248,255,.85)' : 'rgba(14,34,96,.8)';
      racha(r() * w, r() * w, r() * 7, 12, i % 4 ? 3 : 5);
    }
  });
const riscos = ctx =>
  desenho(ctx, 'riscos', (g, w) => {
    const r = sorte(5);
    g.fillStyle = '#6fb6ee';
    g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 34; i++) {
      g.lineWidth = 1 + r() * 2;
      const a = r() * 7;
      g.beginPath();
      g.arc(w / 2 + (r() - 0.5) * 30, w / 2 + (r() - 0.5) * 30, 50 + r() * 190, a, a + 1 + r() * 2);
      g.stroke();
    }
    g.strokeStyle = 'rgba(232,67,63,.75)';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(w / 2, w / 2, 58, 0, 7);
    g.stroke();
  });

// ---------- efeitos no shader ----------
const FIM = `
#include <tonemapping_fragment>
#include <colorspace_fragment>`;
const cartoes = (T, nomes) => {
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const k in nomes) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(nomes[k][0]), nomes[k][1]));
  return g;
};
const solta = (ctx, g, material, ordem) => {
  const o = new ctx.THREE.Mesh(g, new ctx.THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...material }));
  o.frustumCulled = false;
  o.renderOrder = ordem;
  ctx.grupo.add(o);
};

// Cortina de luz em volta do vale
function aurora(ctx) {
  const T = ctx.THREE,
    n = ctx.q ? 72 : 36,
    p = [],
    uv = [],
    ix = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2,
      d = 122 + 9 * Math.sin(a * 5) + 5 * Math.sin(a * 11 + 1);
    for (const v of [0, 1]) {
      p.push(ctx.centro.x + Math.sin(a) * d, 14 + 8 * Math.sin(a * 3 + 2) + v * 62, ctx.centro.z - Math.cos(a) * d);
      uv.push(i / n, v);
    }
    if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  solta(
    ctx,
    g,
    {
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { t: ctx.tempo },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform float t;void main(){float x=u.x*6.2832;
        float f=.5+.5*sin(x*9.+t*.21+2.*sin(x*4.-t*.13)),r=.6+.4*sin(x*70.+3.*sin(x*13.+t*.4)+t*.6);
        float b=.05+.09*sin(x*7.+t*.17),h=smoothstep(b,b+.13,u.y)*pow(max(0.,1.-u.y),1.8);
        vec3 c=mix(vec3(.15,1.,.62),vec3(.55,.28,1.),smoothstep(.12,.62,u.y));
        gl_FragColor=vec4(c*h*(.25+.75*f*f)*r*1.05,1.);${FIM}}`,
    },
    -1,
  );
}

// Halo em volta das lâmpadas (virado para a câmera) ou poça de luz na neve
function brilhos(ctx, lista, chao) {
  if (!lista.length) return;
  const T = ctx.THREE,
    C = new T.Color(),
    a = lista.flatMap(l => (chao ? [l[0], ctx.altura(l[0], l[1]) + 0.05, l[1], l[2]] : l.slice(0, 4))),
    c = lista.flatMap(l => C.set(l.at(-1)).toArray());
  solta(
    ctx,
    cartoes(T, { a: [a, 4], c: [c, 3] }),
    {
      side: T.DoubleSide,
      blending: chao ? T.NormalBlending : T.AdditiveBlending, // na neve clara, somar estoura para branco
      polygonOffset: chao,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      uniforms: { t: ctx.tempo },
      vertexShader: `attribute vec4 a;attribute vec3 c;uniform float t;varying vec2 u;varying vec3 k;void main(){u=position.xy;
        k=c*(.93+.07*sin(t*5.+a.x*9.+a.z*5.));${
          chao
            ? 'vec4 q=viewMatrix*vec4(a.xyz+vec3(position.x,0.,position.y)*a.w,1.);'
            : 'vec4 q=viewMatrix*vec4(a.xyz,1.);q.xy+=position.xy*a.w;q.z+=.25;'
        }gl_Position=projectionMatrix*q;}`,
      fragmentShader: `varying vec2 u;varying vec3 k;void main(){float r=max(0.,1.-length(u));gl_FragColor=${chao ? 'vec4(k*1.15,r*(2.-r)*.5)' : 'vec4(k*r*r*.4,1.)'};${FIM}}`,
    },
    chao ? 1 : 3,
  );
}

// Fumaça das chaminés: bolas de vapor que sobem, crescem e somem
function chamine(ctx, pontos) {
  const n = [4, 7, 9][ctx.q],
    a = pontos.flatMap(p => [...Array(n)].flatMap((_, i) => [...p, i / n + ctx.r() * 0.05]));
  solta(
    ctx,
    cartoes(ctx.THREE, { a: [a, 4] }),
    {
      uniforms: { ...uniAr, t: ctx.tempo },
      vertexShader: `attribute vec4 a;uniform float t;varying vec2 u;varying float k;varying vec3 w;void main(){u=position.xy;k=fract(a.w+t*.11);
        w=a.xyz+vec3(k*k*1.5+sin(t*.8+a.x+k*4.)*.12*k,k*2.9,k*.5);vec4 q=viewMatrix*vec4(w,1.);q.xy+=position.xy*(.13+k*.5);gl_Position=projectionMatrix*q;}`,
      fragmentShader: `varying vec2 u;varying float k;varying vec3 w;${NEVOA}void main(){float r=1.-dot(u,u);if(r<=0.)discard;
        vec3 v=w-cameraPosition;gl_FragColor=vec4(arMistura(mix(vec3(1.,.8,.74),vec3(.72,.7,.95),k),v,length(v)),r*smoothstep(0.,.1,k)*(1.-k)*.6);${FIM}}`,
    },
    3,
  );
}

// ---------- o que anda ----------
// Cabines que passam num cabo ao lado da pista. O marco 'cabo' escolhe por onde.
function teleferico(ctx, poe, matriz, marcos) {
  const T = ctx.THREE,
    { junta, caixa, pinta, cilindro } = ctx.geo,
    { limites: L, altura, dist, r } = ctx,
    m = marcos.find(d => d.k === 'cabo'),
    X = m ? m.x : r() < 0.5 ? L.x0 - 5.5 : L.x1 + 5.5,
    H = m ? 6.6 : 5.6,
    z1 = L.z1 + 12,
    z0 = L.z0 - 26,
    n = Math.max(3, Math.round((z1 - z0) / 15)),
    postes = [];
  for (let i = 0; i <= n; i++) {
    let z = z1 + ((z0 - z1) * i) / n;
    for (let k = 0; k < 12 && dist(X, z) < 1.6; k++) z -= 0.6;
    postes.push([z, altura(X, z)]);
  }
  const topo = Math.max(...postes.map(p => p[1])) * 0.4 + ctx.yChao * 0.6 + H,
    [ini, fim] = [postes[0][0], postes[n][0]],
    comp = ini - fim,
    torre = pinta(new T.CylinderGeometry(0.12, 0.2, 1, 6).translate(0, 0.5, 0), 0x55608c),
    braco = junta([
      caixa(2, 0.12, 0.16, 0, 0, 0, 0x55608c),
      caixa(2.1, 0.08, 0.24, 0, 0.1, 0, NEVE),
      ...[-0.9, 0.9].map(x => cilindro(0.1, 0.1, 0.1, -0.1, 0xffc531, 8).translate(x, 0, 0)),
    ]);
  for (const [z, y] of postes) {
    poe(torre, X, y - 0.2, z, 0, [1, topo - y + 0.3, 1]);
    poe(braco, X, topo + 0.1, z);
  }
  // cabo com barriga entre as torres: a mesma conta move as cabines
  const cabo = z => {
    const i = postes.findIndex((p, i) => i < n && z <= p[0] && z >= postes[i + 1][0]);
    if (i < 0) return topo;
    const u = (postes[i][0] - z) / (postes[i][0] - postes[i + 1][0]);
    return topo - 0.05 - 1.6 * u * (1 - u);
  };
  const kf = ctx.q ? 5 : 2, // pedaços de cabo entre duas torres
    fio = caixa(0.05, 0.05, 1, 0, 0, 0, 0x343c60);
  for (const s of [-0.9, 0.9])
    for (let i = 0; i < n * kf; i++) {
      const a = ini - (comp * i) / (n * kf),
        b = ini - (comp * (i + 1)) / (n * kf),
        d = cabo(b) - cabo(a);
      poe(fio, X + s, cabo(a) + d / 2, (a + b) / 2, 0, [1, 1, Math.hypot(a - b, d)], Math.atan2(d, a - b));
    }
  const cabine = junta([
      caixa(0.95, 0.42, 1.15, 0, -1.75, 0, 0xe8433f),
      caixa(0.95, 0.12, 1.15, 0, -0.98, 0, 0xe8433f),
      caixa(1.05, 0.12, 1.25, 0, -0.88, 0, NEVE),
      caixa(0.05, 0.85, 0.05, 0, -0.42, 0, 0x343c60),
      caixa(0.12, 0.1, 0.4, 0, 0, 0, 0x343c60),
      ...[-1, 1].flatMap(a => [-1, 1].map(b => caixa(0.07, 0.6, 0.07, a * 0.43, -1.3, b * 0.53, 0xe8433f))),
    ]),
    N = Math.max(4, Math.round(comp / 11)) * 2,
    a = new T.InstancedMesh(cabine, ctx.mat.pintado(), N),
    b = new T.InstancedMesh(caixa(0.86, 0.58, 1.06, 0, -1.3, 0, 0xffd98a), ctx.mat.luz(0xffffff, { vertexColors: true }), N);
  a.frustumCulled = b.frustumCulled = false;
  ctx.grupo.add(a, b);
  const move = t => {
    for (let i = 0; i < N; i++) {
      const s = i % 2 ? 1 : -1,
        u = (((Math.floor(i / 2) * 2) / N + (t * 1.3) / comp) % 1) * comp,
        z = s > 0 ? ini - u : fim + u,
        w = matriz(X + s * 0.9, cabo(z), z, 0, 1, 0, 0.05 * Math.sin(t * 1.4 + i));
      a.setMatrixAt(i, w);
      b.setMatrixAt(i, w);
    }
    a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true;
  };
  move(0);
  ctx.anima((dt, t) => move(t));
}

function bando(ctx, lista, matriz) {
  const T = ctx.THREE,
    { junta, pinta, caixa } = ctx.geo,
    corpo = (R, sx, sy, sz, y, z, cor) =>
      pinta(new T.SphereGeometry(R, ctx.q ? 6 : 5, ctx.q ? 5 : 4).scale(sx, sy, sz).translate(0, y, z), cor),
    g = junta([
      corpo(0.3, 0.95, 1.3, 0.85, 0.42, 0, 0x2c3560),
      corpo(0.26, 0.85, 1.25, 0.7, 0.4, 0.1, NEVE),
      corpo(0.2, 1, 1, 1, 0.9, 0.02, 0x2c3560),
      corpo(0.13, 1.1, 0.8, 0.8, 0.88, 0.11, NEVE),
      pinta(new T.ConeGeometry(0.05, 0.16, 5).rotateX(Math.PI / 2).translate(0, 0.88, 0.27), 0xff9a2e),
      ...[-1, 1].flatMap(s => [
        caixa(0.16, 0.05, 0.22, s * 0.11, 0.02, 0.08, 0xff9a2e),
        pinta(
          new T.BoxGeometry(0.05, 0.42, 0.18)
            .translate(0, -0.18, 0)
            .rotateZ(s * 0.5)
            .translate(s * 0.27, 0.62, 0),
          0x2c3560,
        ),
      ]),
      ctx.q ? pinta(new T.TorusGeometry(0.17, 0.055, 4, 8).rotateX(Math.PI / 2).translate(0, 0.74, 0.02), 0xe8433f) : [],
    ]),
    o = new T.InstancedMesh(g, ctx.mat.pintado({ liso: true }), lista.length);
  o.frustumCulled = false;
  ctx.grupo.add(o);
  const move = t => {
    lista.forEach(({ x, y, z, giro, k, f, tipo, R }, i) => {
      let rz = 0;
      if (tipo === 'patina') {
        const s = R > 1.4 ? 1 : -1,
          a = f + t * (s > 0 ? 0.8 : -1.1);
        x += Math.sin(a) * R;
        z += Math.cos(a) * R;
        giro = a + (s * Math.PI) / 2;
        rz = -s * 0.22 + 0.06 * Math.sin(t * 4 + f);
      } else if (tipo === 'pula') y += Math.max(0, Math.sin(t * 5 + f)) * 0.22;
      else rz = 0.09 * Math.sin(t * 2.2 + f);
      o.setMatrixAt(i, matriz(x, y, z, giro, k, 0, rz));
    });
    o.instanceMatrix.needsUpdate = true;
  };
  move(0);
  ctx.anima((dt, t) => move(t));
}
