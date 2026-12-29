// Penhasco dos Ventos: ilhas no mar, céu aberto, muretas brancas com faixa coral.
import { NEVOA, remenda, uniAr } from '../visual/luz.js';
import { ruido } from '../visual/texturas.js';

export const look = {
  g1: 0xb2e05a,
  g2: 0x93cb48,
  wall: 0xfff6e8,
  skirt: 0xb08a68,
  pedra: 0xb7b0a3,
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

const L = [0x5fb04c, 0x76c653, 0x4a9a42],
  ROCHA = [0xb08a66, 0x96714f, 0x7d5c41],
  CORAL = 0xf26a4f,
  CREME = 0xfff6e8;

// Força do vento no instante da partida, igual à da física. v: [dirX, dirZ, período, 1 se vira de lado]
const FORCA = `uniform float T;
float forca(vec4 v){if(v.z<=0.)return 1.;float s=sin(T/v.z*6.28318);return v.w>.5?s:max(s,0.);}
float aviso(vec4 v){if(v.z<=0.)return 0.;float f=(1.-fract(T/v.z*2.))*v.z*.5;return step(f,.9)*(.55+.45*sin(T*20.));}`;
const forca = (v, T) => {
  if (!v || !v[2]) return 1;
  const s = Math.sin((T / v[2]) * Math.PI * 2);
  return v[3] ? s : Math.max(0, s);
};
// Junta os dois sentidos de um vento que vira numa entrada só
function ventos(c) {
  const l = [];
  for (const w of c.winds) {
    const m = Math.hypot(w.f[0], w.f[2]),
      par = l.find(o => o.w.period === -w.period && w.period && o.w.x0 === w.x0 && o.w.z0 === w.z0 && o.w.f[0] === -w.f[0]);
    if (par) par.v[3] = 1;
    else l.push({ w, m, v: m > 0.1 ? [w.f[0] / m, w.f[2] / m, w.period, 0] : null });
  }
  return l;
}

export function montar(ctx) {
  const { cone, junta, pinta, cilindro, bola, caixa, tronco } = ctx.geo,
    T = ctx.THREE,
    { course: c, r, q, limites: lim, centro } = ctx,
    M = new T.Matrix4(),
    V = (x, y, z) => new T.Vector3(x, y, z),
    tempoJogo = { value: 0 },
    vs = ventos(c),
    tam = Math.hypot(lim.x1 - lim.x0, lim.z1 - lim.z0),
    enfeites = t => c.decor.filter(d => d.type === t);
  ctx.anima((dt, t) => (tempoJogo.value = t));

  // Tudo que não se mexe vira uma malha só: "perto" projeta sombra na pista, "longe" não
  const fixo = { perto: [], longe: [] },
    poe = (onde, g, x, y, z, { s = 1, giro = 0, rx = 0, rz = 0 } = {}) => {
      const e = Array.isArray(s) ? V(...s) : V(s, s, s);
      M.compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, giro, rz, 'YXZ')), e);
      fixo[onde].push((Array.isArray(g) ? junta(g) : g.clone()).applyMatrix4(M));
    };

  // ---------- ilhas flutuantes ----------
  // desalinha os vértices de um jeito repetível, sem abrir frestas entre as faces
  const torto = (g, k, seed = 0) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        h = Math.sin(Math.round(x * 50) * 12.9 + Math.round(y * 50) * 7.3 + Math.round(z * 50) * 3.7 + seed) * 43758.5,
        a = h - Math.floor(h) - 0.5,
        b = Math.sin(h) * 0.5;
      p.setXYZ(i, x * (1 + a * k), y + b * k * 0.25 * Math.min(1, -Math.min(0, y) * 3), z * (1 + a * k));
    }
    g.computeVertexNormals();
    return g;
  };
  const rocha = (n = 9, seed = 0) =>
    [
      [1, 0.86, 0.34, -0.17],
      [0.88, 0.55, 0.62, -0.63],
      [0.56, 0.24, 0.62, -1.23],
      [0.25, 0.01, 0.5, -1.77],
    ].map(([a, b, h, y], i) => torto(cilindro(a, b, h + 0.02, y, ROCHA[i % 3], n), 0.22, seed));
  const arvore = (x, z, s, k) =>
      (k
        ? [tronco(0.07, 0.4, 0x8a5f3c, 5), cone(0.42, 0.6, 0.55, L[2], 6), cone(0.32, 0.55, 0.9, L[0], 6)]
        : [tronco(0.07, 0.5, 0x8a5f3c, 5), bola(0.36, 0, 0.72, 0, L[2], 0), bola(0.24, 0.2, 0.55, 0.1, L[0], 0)]
      ).map(g => g.scale(s, s, s).translate(x, 0.12, z)),
    grama = seed => torto(cilindro(1.05, 1.0, 0.2, 0.02, L[1], 9), 0.2, seed);
  const ilhas = [0, 1, 2].map(i =>
    junta([
      rocha(8, i),
      grama(i),
      arvore(0.1, -0.35, 0.8, i),
      arvore(-0.45, 0.2, 0.55, !i),
      i > 1 ? arvore(0.5, 0.3, 0.6, 1) : [],
      bola(0.14, 0.35, 0.16, 0.45, 0xb9b2a4, 0),
    ]),
  );
  // ilha grande com riacho, casinha e cachoeira na beira de +z
  const grande = junta([
    rocha(11, 5),
    torto(cilindro(1.05, 1.0, 0.2, 0.02, L[0], 11), 0.12, 5),
    pinta(
      new T.CircleGeometry(0.3, 12)
        .rotateX(-Math.PI / 2)
        .scale(1, 1, 0.8)
        .translate(0, 0.135, 0.12),
      0x4cc3ee,
    ),
    pinta(new T.PlaneGeometry(0.22, 0.75).rotateX(-Math.PI / 2).translate(0, 0.136, 0.66), 0x4cc3ee),
    caixa(0.3, 0.2, 0.24, -0.5, 0.22, -0.2, CREME),
    pinta(new T.CylinderGeometry(0.02, 0.24, 0.17, 4).rotateY(Math.PI / 4).translate(-0.5, 0.4, -0.2), CORAL),
    caixa(0.07, 0.1, 0.02, -0.5, 0.17, -0.075, 0x5a6fa8),
    [
      [0.5, -0.3, 0.42, 1],
      [0.3, -0.62, 0.34, 0],
      [-0.1, -0.6, 0.4, 1],
      [0.66, 0.15, 0.3, 0],
      [-0.55, 0.4, 0.3, 1],
    ].map(a => arvore(...a)),
  ]);
  const ocupado = [],
    cabe = (x, z, raio) => !ocupado.some(o => Math.hypot(o.x - x, o.z - z) < o.r + raio) && ocupado.push({ x, z, r: raio }),
    quedas = [];
  const alturaRocha = 2.02;
  for (const p of ctx.sorteia(7, { min: 8, alcance: 26, escala: [2.6, 3.8], y: 0 })) {
    const s = p.escala[0];
    if (quedas.length >= 4 || !cabe(p.x, p.z, s + 1)) continue;
    const y = -0.6 - r() * 1.6 - (ctx.dist(p.x, p.z) < 12 ? 1 : 0),
      giro = Math.atan2(centro.x - p.x, centro.z - p.z + 6) + (r() - 0.5) * 1.1, // a cachoeira olha para a pista
      sy = Math.min(s * 0.72, (y + 6.1) / alturaRocha);
    poe('longe', grande, p.x, y, p.z, { s: [s, sy, s], giro });
    quedas.push({ x: p.x + Math.sin(giro) * s * 1.02, z: p.z + Math.cos(giro) * s * 1.02, y: y + 0.13 * sy, giro, l: 0.24 * s, h: y + 7 });
  }
  for (const [i, p] of ctx.sorteia(26, { min: 6, alcance: 40, escala: [0.9, 2.4], y: 0 }).entries()) {
    const s = p.escala[0];
    if (!cabe(p.x, p.z, s + 0.6)) continue;
    const y = -3.6 + r() * 3.4;
    poe('longe', ilhas[i % 3], p.x, y, p.z, { s: [s, Math.min(s, (y + 6.4) / alturaRocha), s], giro: p.giro });
  }
  cascatas(quedas);
  ctx.espuma(
    ctx.colunas.concat(quedas.map(k => ({ x: k.x + Math.sin(k.giro) * 0.5, z: k.z + Math.cos(k.giro) * 0.5, r: k.l * 0.5 + 0.1 }))),
  );

  // Pedra sob a pista: cada trecho vira a copa de um rochedo
  const pe = [];
  for (const g of c.guide) {
    const fosso = enfeites('fosso').some(d => Math.hypot(d.x - g[0], d.z - g[2]) < d.r),
      piso = (x, z) => ctx.stage.chaoSob(x, g[1] + 0.3, z, 1);
    let k = Math.min(fosso ? 2 : 3.6, ctx.dist(g[0], g[2]) * 1.02 + 0.1);
    // encolhe até caber debaixo do gramado: nos vãos do salto precisa aparecer o mar
    const sobra = () =>
      [0, 1, 2, 3, 4, 5, 6, 7].some(i => !piso(g[0] + Math.cos(i * 0.785) * k * 0.86, g[2] + Math.sin(i * 0.785) * k * 0.86));
    while (k > 0.8 && sobra()) k *= 0.88;
    if (!piso(g[0], g[2]) || k < 0.8) continue;
    if (pe.some(o => Math.hypot(o.x - g[0], o.z - g[2]) < Math.max(o.k, k) * 0.75 && Math.abs(o.y - g[1]) < 1.2)) continue;
    // nada de pedra atravessando uma pista que passa por baixo
    if (c.guide.some(o => o[1] < g[1] - 0.9 && Math.hypot(o[0] - g[0], o[2] - g[2]) < k + 1.6)) continue;
    pe.push({ x: g[0], z: g[2], y: g[1], k });
    poe('longe', rocha(10, pe.length), g[0], g[1] - 0.5, g[2], { s: [k, 0.7 + k * 0.42, k], giro: r() * 6 });
  }

  // ---------- nuvens ----------
  for (const p of ctx.sorteia(q ? 9 : 6, { min: 11, alcance: 60, escala: [0.8, 2], y: 0 })) {
    if (!cabe(p.x, p.z, 3.4 * p.escala[0])) continue;
    const s = p.escala[0];
    poe(
      'longe',
      [
        [0, 0, 0, 1.25],
        [1.35, -0.15, 0.2, 0.9],
        [-1.4, -0.2, -0.1, 0.95],
        [0.5, 0.45, -0.3, 0.85],
        [2.2, -0.35, 0, 0.5],
      ].map(([x, y, z, k]) => bola(k, x, y, z, 0xffffff, q ? 1 : 0)),
      p.x,
      ctx.dist(p.x, p.z) < 20 ? -4.6 + r() * 2 : -2 + r() * 9,
      p.z,
      { s: [s * 1.25, s * 0.62, s], giro: p.giro },
    );
  }

  // ---------- mastros, bandeirolas e birutas ----------
  const pano = [],
    // u: 0 no mastro, 1 na ponta; a, b: afastamento do eixo do pano
    ponto = (base, u, a, b, v, comp, amp, cor) => pano.push(...base, u, a, b, ...v, comp, amp, cor.r, cor.g, cor.b),
    ventoEm = (x, z) => {
      const l = vs.filter(k => k.v && x > k.w.x0 - 0.6 && x < k.w.x1 + 0.6 && z > k.w.z0 - 0.6 && z < k.w.z1 + 0.6);
      return l.sort((a, b) => b.m - a.m)[0];
    },
    C1 = new T.Color(CORAL),
    C2 = new T.Color(0xffffff),
    mastro = junta([cilindro(0.025, 0.035, 1, 0.5, 0xfdf6ea, 5), bola(0.055, 0, 1.02, 0, 0xffc83d, 0)]),
    postes = [];
  const bandeirola = (x, y, z, k, i) => {
    poe('perto', mastro, x, y, z, { s: [1, 0.95, 1] });
    postes.push([x, z]);
    const b = [x, y + 0.72, z],
      cor = i % 2 ? C2 : C1,
      n = 5,
      h = u => 0.19 * (1 - u);
    for (let j = 0; j < n; j++) {
      const u = j / n,
        w = (j + 1) / n,
        P = (a, s) => ponto(b, a, 0, s * h(a), k.v, 0.62, Math.min(1, k.m / 3), cor);
      P(u, -1);
      P(w, -1);
      P(w, 1);
      P(u, -1);
      P(w, 1);
      P(u, 1);
    }
  };
  let nb = 0;
  for (const b of c.bordas) {
    let falta = 0.9;
    for (let i = 0; i + 1 < b.pts.length + (b.fecha ? 1 : 0) && nb < 24; i++) {
      const p = b.pts[i],
        s = b.pts[(i + 1) % b.pts.length],
        d = Math.hypot(s.p[0] - p.p[0], s.p[1] - p.p[1], s.p[2] - p.p[2]);
      while (falta < d && nb < 24) {
        const u = falta / d,
          [x, y, z] = [0, 1, 2].map(j => p.p[j] + (s.p[j] - p.p[j]) * u + p.o[j] * 0.12),
          k = ventoEm(x, z);
        falta += 2.5;
        if (k && !postes.some(o => Math.hypot(o[0] - x, o[1] - z) < 1.7)) bandeirola(x, y + 0.3, z, k, nb++);
      }
      falta -= d;
    }
  }
  // biruta grande numa ilhota ao lado de cada vento
  const birutas = [];
  for (const k of vs) {
    if (!k.v || birutas.length > 3 || birutas.some(o => Math.hypot(o[0] - (k.w.x0 + k.w.x1) / 2, o[1] - (k.w.z0 + k.w.z1) / 2) < 4))
      continue;
    let bom = null;
    for (let i = 0; i < 90; i++) {
      const a = i * 0.7,
        d = 1 + i * 0.05,
        x = (k.w.x0 + k.w.x1) / 2 + Math.cos(a) * ((k.w.x1 - k.w.x0) / 2 + d),
        z = (k.w.z0 + k.w.z1) / 2 + Math.sin(a) * ((k.w.z1 - k.w.z0) / 2 + d),
        e = ctx.dist(x, z);
      // de preferência adiante e do lado, nunca entre a câmera e a saída
      const nota = Math.abs(e - 1.9) + Math.max(0, z - centro.z) * 0.15;
      if (e > 1.6 && Math.hypot(x - c.start[0], z - c.start[2]) > 4 && z < c.start[2] - 3 && (!bom || nota < bom.nota))
        bom = { x, z, nota };
    }
    if (!bom) continue;
    const { x, z } = bom,
      y = (ctx.stage.chaoSob((k.w.x0 + k.w.x1) / 2, 4, (k.w.z0 + k.w.z1) / 2)?.y ?? 0) - 0.5;
    birutas.push([x, z]);
    poe('longe', [...rocha(7, x), grama(z)], x, y, z, { s: [0.75, 0.6, 0.75] });
    poe('perto', cilindro(0.045, 0.06, 2.3, 1.15, 0xfdf6ea, 6), x, y, z);
    const b = [x, y + 2.25, z],
      N = 8,
      raio = u => 0.27 - 0.13 * u;
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < N; i++) {
        const P = (u, a) =>
          ponto(
            b,
            u,
            Math.cos((a / N) * 6.283) * raio(u),
            Math.sin((a / N) * 6.283) * raio(u),
            k.v,
            1.5,
            Math.min(1, k.m / 3),
            j % 2 ? C2 : C1,
          );
        for (const [u, a] of [
          [j / 5, i],
          [(j + 1) / 5, i],
          [(j + 1) / 5, i + 1],
          [j / 5, i],
          [(j + 1) / 5, i + 1],
          [j / 5, i + 1],
        ])
          P(u, a);
      }
  }
  panos();
  riscos();

  // ---------- turbinas ----------
  const pa = [0, 1, 2].map(i =>
      pinta(
        new T.CylinderGeometry(0.035, 0.085, 1, 4)
          .scale(1, 1, 0.3)
          .translate(0.02, 0.55, 0)
          .rotateY(0.35)
          .rotateZ((i * Math.PI * 2) / 3),
        0xffffff,
      ),
    ),
    rotor = junta([pa, bola(0.12, 0, 0, 0.04, CORAL, 1)]),
    corpo = junta([cilindro(0.045, 0.1, 1, -0.5, 0xffffff, 8), caixa(0.16, 0.16, 0.34, 0, 0, -0.14, CREME)]),
    turb = enfeites('turbina').map(d => ({ x: d.x, y: d.y + 1.1, z: d.z, giro: -rad(d.h), s: 1, k: vs[d.v ?? 0], a: 0 }));
  for (const p of ctx.sorteia(5, { min: 13, alcance: 34, y: 0 }))
    if (turb.length < 5 && cabe(p.x, p.z, 2.5))
      turb.push({ x: p.x, y: 1.5 + r() * 2, z: p.z, giro: 0.5 + r(), s: 2.4 + r(), a: r() * 6, k: vs[0] });
  for (const t of turb) poe(t.s === 1 ? 'perto' : 'longe', corpo, t.x, t.y, t.z, { s: [t.s, t.y + 7.2, t.s], giro: t.giro });
  if (turb.length) {
    const o = movel(rotor, turb.length, true),
      Q = new T.Quaternion(),
      E = new T.Euler();
    ctx.anima((dt, t) => {
      turb.forEach((b, i) => {
        // acelera e freia aos poucos, conforme o vento da pista
        b.v = (b.v ?? 0) + ((b.k ? forca(b.k.v, t) : 0.5) * 11 + 0.6 - (b.v ?? 0)) * Math.min(1, dt * 3);
        b.a -= (b.v * dt) / Math.sqrt(b.s);
        M.compose(
          V(b.x + Math.sin(b.giro) * 0.09 * b.s, b.y, b.z + Math.cos(b.giro) * 0.09 * b.s),
          Q.setFromEuler(E.set(0, b.giro, b.a, 'YXZ')),
          V(b.s, b.s, b.s),
        );
        o.setMatrixAt(i, M);
      });
      o.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------- balões, dirigível, gaivotas e veleiros ----------
  const gomos = (rx, ry, y, cores, n = 12, alt = 8) => {
      // esfera com gomos de duas cores e a barriga afinando para baixo
      const g = new T.SphereGeometry(1, n, alt),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const h = p.getY(i),
          k = h < 0 ? 1 - 0.42 * h * h : 1;
        p.setXYZ(i, p.getX(i) * rx * k, h * ry * (h < 0 ? 1.18 : 1) + y, p.getZ(i) * rx * k);
      }
      const o = g.toNonIndexed(),
        a = [];
      o.deleteAttribute('uv');
      o.computeVertexNormals();
      const q2 = o.attributes.position;
      for (let i = 0; i < q2.count; i += 3) {
        const x = (q2.getX(i) + q2.getX(i + 1) + q2.getX(i + 2)) / 3,
          z = (q2.getZ(i) + q2.getZ(i + 1) + q2.getZ(i + 2)) / 3,
          f = new T.Color(cores[Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * n * 0.999) % cores.length]);
        for (let j = 0; j < 3; j++) a.push(f.r, f.g, f.b);
      }
      o.setAttribute('color', new T.Float32BufferAttribute(a, 3));
      return o;
    },
    cesto = [caixa(0.42, 0.34, 0.42, 0, 0.17, 0, 0x9a6a3e), caixa(0.48, 0.07, 0.48, 0, 0.35, 0, 0x6e4a2a)];
  const cordas = (x0, z0, y0, x1, z1, y1) => {
    const d = V(x1 - x0, y1 - y0, z1 - z0),
      g = pinta(new T.CylinderGeometry(0.014, 0.014, d.length(), 4), 0x5d4a3a),
      Q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
    return g.applyQuaternion(Q).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  };
  {
    const balao = junta([
        gomos(1.35, 1.45, 3, [0xffffff, 0xcfcfcf, 0xffffff, 0x9c9c9c]),
        cesto,
        [-1, 1].flatMap(a => [-1, 1].map(b => cordas(a * 0.2, b * 0.2, 0.36, a * 0.42, b * 0.42, 1.5))),
      ]),
      l = [],
      cores = [0xff6b57, 0xffc93d, 0x4fb8ff, 0x8f6bff, 0x3fc98a, 0xff8ec2];
    for (const p of ctx.sorteia(q ? 9 : 10, { min: 6.5, alcance: 34, escala: [0.9, 1.7], y: 0 }))
      if (l.length < (q ? 6 : 4) && cabe(p.x, p.z, p.escala[0] * 1.3))
        l.push({ ...p, s: p.escala[0], f: r() * 6.28, w: 0.22 + r() * 0.16 });
    const o = movel(balao, l.length);
    l.forEach((b, i) => o.setColorAt(i, new T.Color(cores[i % cores.length])));
    ctx.anima(() => {
      const t = ctx.tempo.value;
      l.forEach((b, i) => {
        M.makeRotationY(b.giro + t * 0.06)
          .scale(V(b.s, b.s, b.s))
          .setPosition(
            b.x + Math.sin(t * 0.09 + b.f) * 0.9,
            -4.6 + 2.9 * (1 + Math.sin(t * b.w + b.f)),
            b.z + Math.cos(t * 0.07 + b.f) * 0.7,
          );
        o.setMatrixAt(i, M);
      });
      o.instanceMatrix.needsUpdate = true;
    });
    // Elevador da pista: dois balões de lado puxam a plataforma, sem ficar na frente da bola
    for (const p of c.pecas.filter(p => p.type === 'lift')) {
      const g = new T.Group(),
        m = -p.L / 2,
        lado = [-1, 1].flatMap(s => [
          gomos(1.05, 1.15, 3.5, s > 0 ? [CORAL, CREME] : [0xffc93d, CREME]).translate(s * (p.w / 2 + 1.25), 0, m),
          [-1, 1].flatMap(k =>
            [0.25, 1].map(e =>
              cordas(s * (p.w / 2 - 0.05), m + (k * p.L) / 2.2, 0.1, s * (p.w / 2 + 1.25 - 0.4 * (1 - e)), m + k * 0.3, 2.3),
            ),
          ),
        ]);
      g.add(new T.Mesh(junta(lado), ctx.mat.pintado({ liso: true, some: false })));
      g.children[0].castShadow = true;
      g.position.set(p.x, p.y, p.z);
      g.rotation.y = -rad(p.h);
      ctx.grupo.add(g);
      ctx.anima((dt, t) => (g.position.y = p.y + p.f(t).p[1] + Math.sin(t * 1.7) * 0.02));
    }
  }
  {
    const g = gomos(1, 1, 0, [CORAL, CREME, CREME], 12, 10)
        .rotateX(Math.PI / 2)
        .scale(1.5, 1.5, 4.2),
      dir = junta([
        g,
        caixa(0.9, 0.55, 2.1, 0, -1.65, 0.3, 0x3c5a8c),
        caixa(0.94, 0.18, 1.9, 0, -1.6, 0.3, 0xcfeaff),
        caixa(0.12, 2.6, 1.2, 0, 0, -3.7, CORAL),
        caixa(2.6, 0.12, 1.2, 0, 0, -3.7, CORAL),
        [-1, 1].map(s =>
          cilindro(0.12, 0.12, 0.7, 0, 0x33415c, 8)
            .rotateX(Math.PI / 2)
            .translate(s * 0.75, -1.5, -0.6),
        ),
      ]),
      o = ctx.malha(dir, ctx.mat.pintado({ liso: true }), 0, 0, 0, { sombra: false }),
      raio = tam / 2 + 17,
      f = r() * 1.2 - 2.4;
    ctx.anima(() => {
      const a = f + ctx.tempo.value * 0.022;
      o.position.set(centro.x + Math.cos(a) * raio, 1.4 + Math.sin(ctx.tempo.value * 0.3) * 0.5, centro.z + Math.sin(a) * raio);
      o.rotation.y = -a;
    });
  }
  {
    const asa = s =>
        [
          [0, 0.45, 0.17, 0xffffff],
          [0.45, 0.85, 0.1, 0x59636f],
        ].map(([a, b, k, cor]) => {
          const g = new T.BufferGeometry(),
            w = (1 - a) * 0.15;
          g.setAttribute(
            'position',
            new T.Float32BufferAttribute(
              [s * a, 0, -w, s * b, 0, -k * 0.4, s * b, 0, k * 0.6, s * a, 0, -w, s * b, 0, k * 0.6, s * a, 0, w],
              3,
            ),
          );
          g.computeVertexNormals();
          return pinta(g, cor, 0);
        }),
      corpoG = [
        pinta(new T.SphereGeometry(0.1, 7, 5).scale(1, 0.9, 2.5), 0xffffff, 0),
        pinta(new T.ConeGeometry(0.035, 0.12, 5).rotateX(-Math.PI / 2).translate(0, 0, -0.3), 0xffa531, 0),
      ],
      mat = ctx.mat.luz(0xffffff, { vertexColors: true, side: T.DoubleSide });
    remenda(
      mat,
      'gaivota',
      { uT: ctx.tempo },
      [
        ['#include <common>', 'uniform float uT;'],
        [
          '#include <begin_vertex>',
          `float gf=instanceMatrix[3].x*.7+instanceMatrix[3].z*.4,gb=.25+.75*smoothstep(-.2,.5,sin(uT*.7+gf*.13));
        transformed.y+=(sin(uT*9.+gf*.05)*gb+.22)*abs(position.x)*.62;`,
        ],
      ],
      [],
    );
    const l = [...Array([7, 12, 16][q])].map((_, i) => ({
        // as de perto voam abaixo da pista; as altas, só do lado de fora
        ...(i % 3
          ? { x: lim.x0 - 3 + r() * (lim.x1 - lim.x0 + 6), z: lim.z0 - 6 + r() * (lim.z1 - lim.z0 + 6), y: -4.6 + r() * 2.4 }
          : { x: i % 2 ? lim.x0 - 15 : lim.x1 + 15, z: lim.z0 + r() * (lim.z1 - lim.z0), y: 0.5 + r() * 3 }),
        R: 4 + r() * 6,
        w: (0.22 + r() * 0.16) * (r() < 0.5 ? -1 : 1),
        f: r() * 6.28,
        s: 0.8 + r() * 0.5,
      })),
      o = new T.InstancedMesh(junta([corpoG, asa(1), asa(-1)]), mat, l.length),
      Q = new T.Quaternion(),
      E = new T.Euler();
    o.frustumCulled = false;
    ctx.grupo.add(o);
    ctx.anima(() => {
      const t = ctx.tempo.value;
      l.forEach((b, i) => {
        const a = b.f + t * b.w,
          v = Math.sign(b.w);
        M.compose(
          V(b.x + Math.cos(a) * b.R, b.y + Math.sin(t * 0.5 + b.f) * 0.5, b.z + Math.sin(a) * b.R),
          Q.setFromEuler(E.set(0, -a + (v > 0 ? Math.PI : 0), v * 0.35, 'YXZ')),
          V(b.s, b.s, b.s),
        );
        o.setMatrixAt(i, M);
      });
      o.instanceMatrix.needsUpdate = true;
    });
    // algumas descansam do lado de fora da mureta
    const pousada = junta([
      pinta(new T.SphereGeometry(0.1, 7, 5).scale(0.95, 0.95, 1.7).translate(0, 0.14, 0), 0xffffff, 0),
      pinta(new T.SphereGeometry(0.105, 7, 4, 0, 6.3, 0, 1.4).scale(0.9, 0.9, 1.7).translate(0, 0.15, 0.03), 0x8d97a5, 0),
      bola(0.065, 0, 0.27, -0.13, 0xffffff, 0),
      pinta(new T.ConeGeometry(0.022, 0.08, 4).rotateX(-Math.PI / 2).translate(0, 0.265, -0.22), 0xffa531, 0),
      [-1, 1].map(s => caixa(0.012, 0.07, 0.012, s * 0.035, 0.03, 0, 0xffa531)),
    ]);
    const cand = c.bordas
      .flatMap(b => b.pts.filter(p => p.u[1] > 0.99))
      .filter(p => Math.hypot(p.p[0] - c.start[0], p.p[2] - c.start[2]) > 2.5);
    for (let i = 0, n = 0; i < 40 && n < 4 && cand.length; i++) {
      const p = cand[Math.floor(r() * cand.length)],
        x = p.p[0] + p.o[0] * 0.13,
        z = p.p[2] + p.o[2] * 0.13;
      if (postes.some(o => Math.hypot(o[0] - x, o[1] - z) < 0.7)) continue;
      postes.push([x, z]);
      poe('perto', pousada, x, p.p[1] + 0.35, z, { giro: r() * 6.28, s: 1.15 });
      n++;
    }
  }
  {
    const vela = (a, b, cor) => {
        const g = new T.BufferGeometry();
        g.setAttribute(
          'position',
          new T.Float32BufferAttribute([...a, ...b, 0.22, 0.5, (a[2] + b[2]) / 2, ...b, 0, 0.45, 0, 0.22, 0.5, (a[2] + b[2]) / 2], 3),
        );
        g.computeVertexNormals();
        return pinta(g, cor, 0);
      },
      barco = junta([
        pinta(new T.CylinderGeometry(0.34, 0.12, 0.3, 8).scale(0.8, 1, 2.6).translate(0, 0.1, 0), 0xa8623a, 0),
        caixa(0.36, 0.06, 1.3, 0, 0.26, 0, 0xf6e6cc),
        cilindro(0.025, 0.03, 2.3, 1.35, 0x7a5236, 5),
        vela([0, 2.4, 0.03], [0, 0.45, 0.95], 0xffffff),
        vela([0, 2.1, -0.05], [0, 0.42, -0.85], 0xffffff),
      ]),
      l = [...Array(q ? 6 : 4)].map((_, i) => ({
        R: tam / 2 + 6 + i * 6 + r() * 4,
        f: (i * 2.4 + r()) % 6.28,
        w: 0.4 / (tam / 2 + 6 + i * 6),
      })),
      o = movel(barco, l.length, true);
    l.forEach((b, i) => o.setColorAt(i, new T.Color([0xffffff, 0xffd0c4, 0xfff0b8, 0xcfe8ff][i % 4])));
    ctx.anima(() => {
      const t = ctx.tempo.value;
      l.forEach((b, i) => {
        const a = b.f + t * b.w;
        M.makeRotationFromEuler(new T.Euler(Math.sin(t * 1.1 + i) * 0.05, -a + Math.PI, 0.09 + Math.sin(t * 0.9 + i) * 0.05, 'YXZ'))
          .scale(V(1.5, 1.5, 1.5))
          .setPosition(centro.x + Math.cos(a) * b.R, -6.95, centro.z + Math.sin(a) * b.R);
        o.setMatrixAt(i, M);
      });
      o.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------- farol ----------
  const listras = (r0, r1, y0, y1, n, lados) =>
      [...Array(n)].map((_, i) => {
        const a = i / n,
          b = (i + 1) / n;
        return pinta(
          new T.CylinderGeometry(r0 + (r1 - r0) * b, r0 + (r1 - r0) * a, (y1 - y0) / n, lados).translate(
            0,
            y0 + ((a + b) / 2) * (y1 - y0),
            0,
          ),
          i % 2 ? CREME : 0xee4f3c,
          0,
        );
      }),
    lanterna = (k, y) => [
      cilindro(k * 1.35, k * 1.1, 0.2, y - 0.1, 0x3b4658, 16),
      [...Array(8)].map((_, i) => caixa(0.05, 0.34, 0.05, Math.cos(i * 0.785) * k * 1.24, y + 0.17, Math.sin(i * 0.785) * k * 1.24, CREME)),
      pinta(new T.TorusGeometry(k * 1.24, 0.03, 5, 20).rotateX(Math.PI / 2).translate(0, y + 0.35, 0), CREME, 0),
      cilindro(k * 0.62, k * 0.62, k, y + k / 2, 0xffe88f, 12),
      [...Array(6)].map((_, i) =>
        caixa(0.05, k, 0.05, Math.cos(i * 1.047) * k * 0.66, y + k / 2, Math.sin(i * 1.047) * k * 0.66, 0x3b4658),
      ),
      cone(k * 0.92, k * 0.75, y + k * 1.37, 0xee4f3c, 16),
      bola(k * 0.12, 0, y + k * 1.8, 0, 0xffc83d, 1),
    ],
    ilhota = k => [
      torto(cilindro(k, k * 1.35, 1.6, -6.6, ROCHA[1], 10), 0.3, 3),
      torto(cilindro(k * 0.8, k * 1.02, 0.5, -5.6, L[0], 10), 0.2, 4),
    ];
  let luz = null;
  for (const d of enfeites('farol')) {
    poe(
      'perto',
      [...listras(d.r * 1.12, d.r * 0.85, -6, d.y, 7, 22), ...lanterna(d.r * 0.85, d.y + 0.2), ...ilhota(d.r * 1.7)],
      d.x,
      0,
      d.z,
    );
    luz = [d.x, d.y + 0.2 + d.r * 0.42, d.z, 1];
  }
  for (const d of enfeites('alto')) {
    // o gramado é o terraço da torre; a lanterna fica num torreão ao lado, fora do jogo
    const a = rad(d.h),
      x = Math.sin(a) * (d.r + 1.25),
      z = -Math.cos(a) * (d.r + 1.25),
      torre = [
        ...listras(d.r * 1.12, d.r * 0.9, -6.4, d.y - 0.5, 6, 30),
        cilindro(d.r + 0.42, d.r * 0.9, 0.5, d.y - 0.62, 0x3b4658, 30),
        ...[...listras(0.9, 0.78, -6.4, d.y + 2.6, 9, 18), ...lanterna(0.85, d.y + 2.8)].flat(9).map(g => g.translate(x, 0, z)),
        ...ilhota(d.r * 1.6),
        [0.5, 2.2, 3.9, 5.4].map(g =>
          caixa(0.5, 0.8, 0.1, 0, 0, 0, 0x7fc4ea)
            .translate(0, d.y - 3.2, d.r * 0.99)
            .rotateY(g),
        ),
      ];
    poe('perto', torre, d.x, 0, d.z);
    luz = [d.x + x, d.y + 3.2, d.z + z, 1];
  }
  if (!luz) {
    // farol ao longe, na direção do copo
    const a = Math.atan2(c.cup[0] - c.start[0], -(c.cup[2] - c.start[2])) + (r() < 0.5 ? -1 : 1) * (0.2 + r() * 0.15),
      d = Math.hypot(c.cup[0] - c.start[0], c.cup[2] - c.start[2]) + 21,
      x = c.start[0] + Math.sin(a) * d,
      z = c.start[2] - Math.cos(a) * d;
    if (ctx.dist(x, z) > 9) {
      poe('longe', [...listras(1.7, 1.15, -6, 1.6, 6, 18), ...lanterna(1.15, 1.8), ...ilhota(3)], x, 0, z);
      luz = [x, 2.4, z, 1.5];
    }
  }
  if (luz) facho(luz);

  // ---------- olho do furacão: redemoinho no mar e tromba-d'água ao fundo ----------
  for (const d of enfeites('fosso')) redemoinho(d);

  ctx.ar({ n: 46, cor: 0xffffff, tam: [0.012, 0.03], vel: [2.2, 0.05, 0.5], ondula: 0.8, opaco: 0.6 });
  if (fixo.perto.length) ctx.malha(junta(fixo.perto), ctx.mat.pintado({ some: false }));
  if (fixo.longe.length) ctx.malha(junta(fixo.longe), ctx.mat.pintado(), 0, 0, 0, { sombra: false });

  // ---------- desenho ----------
  function movel(g, n, dupla) {
    const o = new T.InstancedMesh(g, ctx.mat.pintado({ dupla: !!dupla }), n);
    o.frustumCulled = false;
    ctx.grupo.add(o);
    return o;
  }
  function sombreador(g, uniforms, vertexShader, frag, o = {}) {
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: { ...uniAr, T: tempoJogo, t: ctx.tempo, uRu: { value: ruido() }, ...uniforms },
        vertexShader,
        fragmentShader: `${frag}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
        ...o,
      }),
    );
    m.frustumCulled = false;
    ctx.grupo.add(m);
    return m;
  }
  function panos() {
    if (!pano.length) return;
    const b = new T.InterleavedBuffer(new Float32Array(pano), 15),
      g = new T.BufferGeometry();
    for (const [k, n, i] of [
      ['position', 3, 0],
      ['e', 3, 3],
      ['v', 4, 6],
      ['k', 2, 10],
      ['cor', 3, 12],
    ])
      g.setAttribute(k, new T.InterleavedBufferAttribute(b, n, i));
    sombreador(
      g,
      {},
      `attribute vec3 e,cor;attribute vec4 v;attribute vec2 k;varying vec3 w,c;varying float a;uniform float t;${FORCA}
      void main(){float f=forca(v),m=smoothstep(0.,.55,abs(f)),fa=position.x*3.1+position.z*2.3;
        vec3 d=vec3(v.x,0.,v.y)*sign(f),lado=vec3(-v.y,0.,v.x);
        float q=(1.-m)*1.45+.1;vec3 eixo=normalize(d*cos(q)*(m+.02)-vec3(0.,sin(q),0.)*1.),cima=normalize(cross(lado,vec3(v.x,0.,v.y))*m+d*(1.-m)+vec3(0.,.001,0.));
        cima=normalize(cima-eixo*dot(cima,eixo));
        vec3 p=position+eixo*e.x*k.x+lado*e.y+cima*e.z;
        p+=lado*sin(e.x*6.5-t*(3.+10.*m*k.y)+fa)*.075*e.x*(.35+m)+cima*sin(e.x*5.-t*(4.+7.*m)+fa)*.05*e.x;
        w=p;c=cor;a=aviso(v);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying vec3 w,c;varying float a;${NEVOA}
      void main(){vec3 n=normalize(cross(dFdx(w),dFdy(w))),v=w-cameraPosition;if(dot(n,v)>0.)n=-n;
        vec3 k=mix(c,vec3(1.,.72,.05),a)*(.62+.5*abs(dot(n,arSol))+.12*n.y);
        gl_FragColor=vec4(arMistura(k,v,length(v)),1.);`,
      { side: T.DoubleSide },
    );
  }
  // Riscos de ar: andam no sentido do vento e só aparecem com a força do instante
  function riscos() {
    const o = [],
      d = [],
      s = [];
    for (const { w, v, m } of vs) {
      const y0 = Math.max(w.y0, -1),
        X = w.x1 - w.x0,
        Z = w.z1 - w.z0,
        n = Math.round(Math.max(12, Math.min(44, X * Z * 0.75)) * [0.6, 1, 1.2][q] * (v ? 1 : 1.3));
      for (let i = 0; i < n; i++) {
        const a = r(),
          b = r(),
          h = v ? 0.12 + r() * r() * 1.7 : 0;
        if (!v) {
          o.push(w.x0 + X * a, -5, w.z0 + Z * b);
          d.push(0, 8, 0);
          s.push(r(), 0, 7, 0);
        } else {
          const eixoX = Math.abs(v[0]) > Math.abs(v[1]),
            comp = eixoX ? X : Z;
          o.push(eixoX ? (v[0] > 0 ? w.x0 : w.x1) : w.x0 + X * a, Math.max(0, y0 + 1) + h, eixoX ? w.z0 + Z * b : v[1] > 0 ? w.z0 : w.z1);
          d.push(eixoX ? Math.sign(v[0]) * comp : v[0] * comp, 0, eixoX ? v[1] * comp : Math.sign(v[1]) * comp);
          s.push(r(), v[2], 1.6 + m * 1.3, v[3]);
        }
      }
    }
    if (!o.length) return;
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -1, 0, 0.5, -1, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [k, a, n] of [
      ['o', o, 3],
      ['d', d, 3],
      ['s', s, 4],
    ])
      g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(a), n));
    g.instanceCount = o.length / 3;
    sombreador(
      g,
      {},
      `attribute vec3 o,d;attribute vec4 s;varying vec2 u;varying float a;${FORCA}
      void main(){vec4 v=vec4(0.,0.,s.y,s.w);float f=forca(v),L=length(d),k=abs(f),pr=fract(s.x+T*s.z/L);
        vec3 e=d/L*sign(f+1e-4),p=o+d*(f<0.?1.-pr:pr);p.y+=sin(pr*9.+s.x*40.)*.09*step(abs(d.y),.1);
        float c=min(L*.3,.5+.9*k);p+=e*position.x*c;vec3 z=cameraPosition-p;p+=normalize(cross(e,z))*position.y*(.014+.0012*length(z));
        u=vec2(position.x+.5,position.y);a=k*smoothstep(0.,.15,pr)*smoothstep(1.,.8,pr)*(.55+.45*fract(s.x*17.));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying vec2 u;varying float a;void main(){float k=a*smoothstep(0.,.7,u.x)*smoothstep(1.,.92,u.x)*(1.-u.y*u.y);if(k<.01)discard;gl_FragColor=vec4(1.,1.,1.,k*.95);`,
      { transparent: true, depthWrite: false, side: T.DoubleSide },
    ).renderOrder = 4;
  }
  function cascatas(l) {
    if (!l.length) return;
    // y de 0 a -1 na queda; z sai da beira e cai a prumo
    const g = new T.PlaneGeometry(1, 1, 4, 12).translate(0, -0.5, 0),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.42 * (1 - Math.exp(p.getY(i) * 7)));
    const o = new T.InstancedMesh(g, undefined, l.length);
    l.forEach((k, i) => {
      M.makeRotationY(k.giro)
        .scale(V(k.l, k.h, 1))
        .setPosition(k.x - Math.sin(k.giro) * 0.12, k.y, k.z - Math.cos(k.giro) * 0.12);
      o.setMatrixAt(i, M);
    });
    o.material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { ...uniAr, t: ctx.tempo, uRu: { value: ruido() } },
      vertexShader: `varying vec3 w;varying vec2 u;varying float L;void main(){vec3 q=position;q.x*=1.+.55*(1.-uv.y);vec4 p=modelMatrix*instanceMatrix*vec4(q,1.);
        w=p.xyz;u=uv;L=length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 w;varying vec2 u;varying float L;uniform float t;uniform sampler2D uRu;${NEVOA}
      void main(){float y=w.y*.075,x=u.x*L;
        float a=texture2D(uRu,vec2(x*.22+L,y+t*.17)).r,b=texture2D(uRu,vec2(x*.5+L*3.,y*1.6+t*.29)).b;
        float d=min(u.x,1.-u.x)*L,k=smoothstep(.0,.22,d+(a-.5)*.3);
        vec3 c=mix(vec3(.42,.80,.96),vec3(1.),clamp(smoothstep(.35,.8,a*.55+b*.55)+smoothstep(.22,0.,u.y)*.7,0.,1.)),v=w-cameraPosition;
        float al=k*mix(.92,.5+.5*b,smoothstep(.5,0.,u.y));if(al<.02)discard;
        gl_FragColor=vec4(arMistura(c,v,length(v)),al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    });
    o.renderOrder = 2;
    o.frustumCulled = false;
    ctx.grupo.add(o);
  }
  // Dois feixes opostos girando na lanterna
  function facho([x, y, z, k]) {
    const C = 13 * k,
      g = junta(
        [0, 1].map(i => {
          const p = new T.CylinderGeometry(0.16 * k, 1.7 * k, C, 14, 1, true)
            .translate(0, -C / 2, 0)
            .rotateX(-Math.PI / 2 + 0.05)
            .rotateY(i * Math.PI);
          return pinta(p, 0xffffff, 0);
        }),
      ),
      o = sombreador(
        g,
        { C: { value: C } },
        `varying vec3 w,n;varying float d;uniform float C;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;d=length(position)/C;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}`,
        `varying vec3 w,n;varying float d;void main(){float b=abs(dot(normalize(n),normalize(cameraPosition-w)));float a=(1.-d)*(1.-d)*smoothstep(0.,.6,b)*.62;if(a<.01)discard;gl_FragColor=vec4(1.,.95,.62,a);`,
        { transparent: true, depthWrite: false, side: T.FrontSide },
      );
    o.position.set(x, y, z);
    o.renderOrder = 6;
    ctx.anima(() => (o.rotation.y = -ctx.tempo.value * 0.7));
  }
  function redemoinho({ x, z, r: R }) {
    const g = new T.PlaneGeometry(R * 4.4, R * 4.4).rotateX(-Math.PI / 2),
      o = sombreador(
        g,
        { R: { value: R } },
        'varying vec3 w;varying vec2 u;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;u=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*p;}',
        `varying vec3 w;varying vec2 u;uniform float t;uniform sampler2D uRu;${NEVOA}
        void main(){float d=length(u);if(d>1.)discard;float a=atan(u.y,u.x)/6.28318,s=a*4.+log(d+.05)*1.6+t*.35;
          float n=texture2D(uRu,vec2(a*2.+t*.05,d*1.3)).r,b=smoothstep(.45,.9,.5+.5*sin(s*6.28318)+(n-.5)*.7);
          vec3 c=mix(vec3(.02,.30,.52),vec3(.93,.98,1.),b),v=w-cameraPosition;
          gl_FragColor=vec4(arMistura(c,v,length(v)),smoothstep(1.,.55,d)*mix(.85*smoothstep(.75,.1,d),.95,b));`,
        { transparent: true, depthWrite: false },
      );
    o.position.set(x, -6.93, z);
    o.renderOrder = 1;
    // tromba-d'água
    const tr = new T.CylinderGeometry(1, 1, 1, 20, 22, true).translate(0, 0.5, 0),
      m = sombreador(
        tr,
        {},
        `varying vec3 w;varying vec2 u;uniform float t;void main(){float y=position.y,r=.45+2.9*pow(y,2.4)+.55*exp(-y*16.);
          vec3 p=vec3(position.x*r,y*17.,position.z*r);p.x+=sin(y*5.+t*.9)*.9*y+sin(t*.4)*1.2*(1.-y);p.z+=cos(y*4.+t*.7)*.7*y;
          vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;u=uv;gl_Position=projectionMatrix*viewMatrix*q;}`,
        `varying vec3 w;varying vec2 u;uniform float t;uniform sampler2D uRu;${NEVOA}
        void main(){float a=texture2D(uRu,vec2(u.x*2.+t*.55+u.y*1.5,u.y*1.4-t*.12)).r,b=texture2D(uRu,vec2(u.x*3.+t*.9,u.y*3.)).b;
          vec3 v=w-cameraPosition;float k=smoothstep(.25,.75,a*.7+b*.4);
          gl_FragColor=vec4(arMistura(mix(vec3(.62,.76,.88),vec3(1.),k),v,length(v)),(.35+.55*k)*smoothstep(1.,.8,u.y)*smoothstep(0.,.05,u.y));`,
        { transparent: true, depthWrite: false, side: T.DoubleSide },
      );
    m.position.set(x + 7, -7, z - R - 20);
    m.renderOrder = 2;
  }
}
const rad = g => (g * Math.PI) / 180;
