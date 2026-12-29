// Ruínas da Selva: luz dourada filtrada, névoa baixa verde, pedra com musgo.
// O que é próprio de um buraco vem de course.decor (ver mundos/selva.js): jangada, totens, fonte, engrenagem, templo.
import { uniAr, NEVOA } from '../visual/luz.js';
import { ruido } from '../visual/texturas.js';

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
const FOLHA = [0x35a24c, 0x55bb4c, 0x267f42],
  PEDRA = [0xa9a58a, 0x98947b, 0xb8b498, 0x8b8770],
  MUSGO = 0x5f9c3f,
  RAIZ = 0x7d6a4c,
  TAU = Math.PI * 2;

export function montar(ctx) {
  const { junta, pinta, bola, caixa, cilindro } = ctx.geo,
    { THREE: T, r, q, course, dist, livre, altura } = ctx,
    V = (x, y, z) => new T.Vector3(x, y, z),
    chao = course.killY + 0.12,
    decor = t => course.decor.filter(d => d.type === t),
    // ponto de partida, copo e rumo de um ao outro: quase tudo se arruma em volta dessa linha
    A = course.start,
    B = course.cup,
    lh = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1,
    fx = (B[0] - A[0]) / lh,
    fz = (B[2] - A[2]) / lh;

  // ---------- pedra: cada bloco com seu tom, musgo no que olha para cima ----------
  const pedra = (g, cor = PEDRA[Math.floor(r() * 4)], musgo = 0.75) => {
      const o = pinta(g, cor, 0.03, 1),
        p = o.attributes.position,
        c = o.attributes.color,
        a = V(),
        b = V(),
        n = V(),
        m = new T.Color(MUSGO),
        k = new T.Color(),
        tom = 0.88 + r() * 0.2;
      for (let i = 0; i < p.count; i += 3) {
        a.fromBufferAttribute(p, i + 1).sub(n.fromBufferAttribute(p, i));
        b.fromBufferAttribute(p, i + 2).sub(n);
        n.crossVectors(a, b).normalize();
        const v = n.y > 0.55 ? musgo * (0.35 + 0.65 * r()) : n.y > -0.2 ? musgo * 0.22 * r() : 0;
        for (let j = 0; j < 3; j++) {
          k.fromBufferAttribute(c, i + j)
            .multiplyScalar(tom)
            .lerp(m, v);
          c.setXYZ(i + j, k.r, k.g, k.b);
        }
      }
      return o;
    },
    bloco = (sx, sy, sz, x, y, z, cor, musgo) => pedra(new T.BoxGeometry(sx, sy, sz).translate(x, y, z), cor, musgo),
    // raiz ou cipó: tubo que afina passando pelos pontos
    raiz = (pts, r0, r1, cor = RAIZ, lados = 5) => {
      const c = new T.CatmullRomCurve3(pts.map(p => V(...p))),
        n = q ? pts.length * 4 : pts.length * 2,
        g = new T.TubeGeometry(c, n, 1, lados),
        p = g.attributes.position,
        o = V(),
        w = V();
      for (let i = 0; i < p.count; i++) {
        const u = Math.floor(i / (lados + 1)) / n;
        c.getPointAt(u, o);
        w.fromBufferAttribute(p, i)
          .sub(o)
          .multiplyScalar(r0 + (r1 - r0) * u)
          .add(o);
        p.setXYZ(i, w.x, w.y, w.z);
      }
      return pinta(g, cor, 0.05, 1);
    },
    poe = (g, x, y, z, giro = 0, k = 1) => {
      const o = Array.isArray(g) ? junta(g) : g;
      return o.scale(k, k, k).rotateY(giro).translate(x, y, z);
    };
  const ruinas = [], // vira uma malha só
    chamas = [],
    quedas = []; // cortinas de água: [{x, y, z, w, h, giro, sai}]

  // ---------- estátua: guardião agachado segurando uma tigela ----------
  const guardiao = fogo => {
    const c = PEDRA[Math.floor(r() * 3)],
      esc = 0x6f6b57;
    return [
      bloco(1.5, 0.35, 1.4, 0, 0.17, 0),
      bloco(1.2, 0.25, 1.15, 0, 0.46, 0),
      pedra(new T.IcosahedronGeometry(0.62, 1).scale(1, 0.9, 0.85).translate(0, 1.05, -0.08), c),
      bloco(1.12, 0.78, 0.86, 0, 1.78, 0, c),
      bloco(1.3, 0.17, 1, 0, 2.2, 0.03, c),
      bloco(0.8, 0.2, 0.7, 0, 2.38, -0.02, c),
      ...[-1, 1].flatMap(s => [
        pinta(new T.CylinderGeometry(0.17, 0.17, 0.08, 10).rotateX(Math.PI / 2).translate(s * 0.27, 1.9, 0.44), esc),
        pinta(new T.CylinderGeometry(0.1, 0.1, 0.1, 8).rotateX(Math.PI / 2).translate(s * 0.27, 1.9, 0.46), 0x7ff0d0, 0),
        bloco(0.2, 0.5, 0.2, s * 0.62, 1.95, 0, c, 0.3),
        pedra(new T.CylinderGeometry(0.13, 0.17, 0.75, 6).rotateX(0.95).translate(s * 0.45, 1.05, 0.38), c, 0.2),
        pedra(new T.IcosahedronGeometry(0.27, 0).scale(1, 0.7, 1.3).translate(s * 0.42, 0.68, 0.35), c),
      ]),
      pinta(new T.ConeGeometry(0.16, 0.34, 4).rotateX(Math.PI * 0.62).translate(0, 1.72, 0.52), esc),
      bloco(0.62, 0.07, 0.06, 0, 1.5, 0.43, esc, 0),
      pedra(new T.CylinderGeometry(0.4, 0.2, 0.26, 9).translate(0, 1.18, 0.72), 0x8b8770, fogo ? 0 : 0.9),
    ];
  };
  const estatua = (x, z, giro, k = 1, fogo = false) => {
    const y = altura(x, z) - 0.1;
    ruinas.push(poe(guardiao(fogo), x, y, z, giro, k));
    if (fogo) chamas.push({ x: x + Math.sin(giro) * 0.72 * k, y: y + 1.3 * k, z: z + Math.cos(giro) * 0.72 * k, k: 1.1 * k });
  };
  // ---------- tocha de pedra ----------
  const tocha = (x, z, h = 1.25, y = altura(x, z)) => {
    ruinas.push(
      poe(
        [
          bloco(0.5, 0.22, 0.5, 0, 0.1, 0),
          pedra(new T.CylinderGeometry(0.11, 0.16, h, 6).translate(0, h / 2, 0), undefined, 0.35),
          pinta(new T.CylinderGeometry(0.27, 0.13, 0.26, 7).translate(0, h + 0.05, 0), 0x5d5747),
        ],
        x,
        y - 0.05,
        z,
        r() * 3,
      ),
    );
    chamas.push({ x, y: y + h + 0.08, z, k: 1 });
  };
  // ---------- coluna partida ----------
  const coluna = (x, z, h, caida) => {
    const p = [bloco(1, 0.3, 1, 0, 0.1, 0)];
    for (let y = 0.25; y < h; y += 0.62)
      p.push(pedra(new T.CylinderGeometry(0.33, 0.35, 0.6, 9).rotateY(r()).translate((r() - 0.5) * 0.07, y + 0.3, (r() - 0.5) * 0.07)));
    if (caida)
      for (let i = 0; i < 3; i++)
        p.push(
          pedra(
            new T.CylinderGeometry(0.34, 0.34, 0.6, 9)
              .rotateZ(Math.PI / 2)
              .rotateY(0.3 * r())
              .translate(0.9 + i * 0.7, 0.25, 0.3 + r() * 0.2),
          ),
        );
    ruinas.push(poe(p, x, altura(x, z) - 0.1, z, r() * TAU));
  };
  // ---------- santuário com a árvore em cima ----------
  const arvorona = (y, k = 1) => [
    raiz(
      [
        [0, y - 0.6, 0],
        [0.2, y + 2, 0],
        [-0.2, y + 4.6 * k, 0.2],
      ],
      0.75 * k,
      0.42 * k,
      0x86714f,
      7,
    ),
    ...[...Array(9)].map((_, i) => {
      const a = (i / 9) * TAU,
        d = (i ? 1.9 : 0) * k;
      return pinta(
        new T.IcosahedronGeometry((1.5 + r() * 0.5) * k, q ? 1 : 0)
          .scale(1.15, 0.62, 1.15)
          .translate(Math.sin(a) * d, y + (5 + (i ? r() * 0.8 : 1.2)) * k, Math.cos(a) * d),
        FOLHA[i % 3],
        0.05,
        y + 5 * k,
      );
    }),
  ];
  const santuario = () => {
    const p = [];
    // miolo escuro com luz lá dentro, umbrais, verga e testa esculpida
    p.push(bloco(4.6, 3, 2.6, 0, 1.5, -1.2, PEDRA[1]));
    p.push(
      pinta(new T.BoxGeometry(1.3, 2, 0.1).translate(0, 1, 0.12), 0x1c2219, 0),
      pinta(new T.BoxGeometry(0.7, 1.3, 0.1).translate(0, 0.65, 0.15), 0xffb347, 0),
    );
    for (const s of [-1, 1]) {
      p.push(bloco(0.5, 2.3, 0.6, s * 0.95, 1.15, 0.25), bloco(0.75, 2.7, 0.7, s * 1.95, 1.35, 0.15));
      p.push(pinta(new T.CylinderGeometry(0.24, 0.24, 0.1, 10).rotateX(Math.PI / 2).translate(s * 0.75, 3.35, 0.36), 0x7ff0d0, 0));
    }
    p.push(
      bloco(2.9, 0.5, 0.8, 0, 2.5, 0.25),
      bloco(5, 0.45, 3, 0, 3, -1.1),
      bloco(3.1, 0.95, 1.1, 0, 3.4, -0.2),
      bloco(3.5, 0.3, 1.4, 0, 3.95, -0.2),
    );
    p.push(bloco(0.7, 0.3, 0.4, 0, 3, 0.45, 0x6f6b57, 0.1));
    return p;
  };
  const cobreRaizes = (y0, frente) =>
    [-2.1, -1.35, 1.4, 2.2, 0.75].map((x, i) =>
      raiz(
        [
          [x * 0.2, 4.6, -0.9],
          [x * 0.75, 4.15 - i * 0.05, 0.3],
          [x * 1.05, 2.8, 0.75],
          [x * (1.05 + r() * 0.2), 1.2, 0.8 + r() * 0.3],
          [x * (1.2 + r() * 0.3), y0 + 0.2, frente * (0.6 + r() * 0.5)],
        ].slice(0, i === 4 ? 3 : 5),
        0.3,
        0.1,
      ),
    );
  const templo = (x, z, giro, k) => {
    const p = [],
      N = 4;
    for (let i = 0; i < N; i++) {
      const w = 9.4 - i * 1.5,
        y = i * 1.05;
      p.push(bloco(w, 1.05, w - 0.6, 0, y + 0.5, 0));
      // blocos soltos quebram a silhueta reta
      for (let j = 0; j < 5; j++) {
        const s = r() < 0.5 ? -1 : 1;
        p.push(bloco(0.9 + r(), 0.5 + r() * 0.3, 0.5, s * (1.6 + r() * (w / 2 - 2.2)), y + 0.95, w / 2 - 0.35));
      }
    }
    for (let i = 0; i < 9; i++) p.push(bloco(2.1, 0.47, 0.62, 0, 0.23 + i * 0.47, 6.4 - i * 0.42, PEDRA[i % 2 ? 0 : 2], 0.4));
    for (const s of [-1, 1]) p.push(bloco(0.45, 1.2, 4.6, s * 1.3, 1.9, 4.6).translate(0, 0, 0));
    const y = N * 1.05,
      g = junta([...santuario(), ...cobreRaizes(-1.4, 2.4), ...arvorona(4.2, 0.95)]).translate(0, y, -0.4);
    ruinas.push(poe([...p, g], x, altura(x, z) - 0.7, z, giro, k));
  };
  // ---------- paredão com cachoeira ----------
  const paredao = (x, z, giro, k = 1) => {
    const p = [];
    for (let i = 0; i < 26; i++) {
      const u = (i % 9) / 8 - 0.5,
        n = Math.floor(i / 9),
        beira = Math.abs(u) * 2;
      p.push(
        pedra(
          new T.IcosahedronGeometry(1.5 + r() * 0.6, 0)
            .scale(1.1, 1.15, 0.9)
            .rotateY(r() * 6)
            .translate(
              u * 11.5,
              0.6 + n * 2.3 * (1 - beira * 0.35) + r() * 0.5,
              -1.6 - n * 0.9 - beira * beira * 0.8 + (Math.abs(u) < 0.14 ? -0.8 : 0),
            ),
          0x7f7c69,
        ),
      );
    }
    p.push(bloco(3.4, 0.4, 2.2, 0, 6.3, -2.6), bloco(3, 0.4, 1.4, 0, 3, -0.9));
    const y = altura(x, z) - 0.4,
      S = Math.sin(giro),
      C = Math.cos(giro),
      no = (d, h, w, alto, sai) =>
        quedas.push({ x: x + S * d * k, y: y + h * k, z: z + C * d * k, w: w * k, h: alto * k, giro, sai: sai * k });
    ruinas.push(poe(p, x, y, z, giro, k));
    no(-1.5, 6.5, 2.3, 3.4, 0.45);
    no(-0.2, 3.2, 2.7, 3.2, 0.5);
    const o = ctx.malha(
      new T.CircleGeometry(3.3 * k, 40).rotateX(-Math.PI / 2),
      ctx.mat.agua({ forma: 'disco', r: 3.3 * k }),
      x + S * 2.4 * k,
      Math.max(chao, y + 0.4) + 0.1,
      z + C * 2.4 * k,
      { sombra: false },
    );
    o.renderOrder = 1;
  };

  // ---------- posições ----------
  // `dist` mede até a borda: no meio de uma praça larga também é grande. Aqui, triângulo por triângulo do piso.
  const dentro = (x, z) => {
    const P = course.tris,
      l = (i, j) => (P[j] - P[i]) * (z - P[i + 2]) - (P[j + 2] - P[i + 2]) * (x - P[i]);
    for (let i = 0; i < course.surfs.length; i++) {
      if (course.surfs[i] === 4) continue;
      const k = i * 9,
        a = l(k, k + 3),
        b = l(k + 3, k + 6),
        c = l(k + 6, k);
      if ((a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0)) return true;
    }
    return false;
  };
  // Anda do ponto (x,z) no rumo (dx,dz) até caber com essa folga
  const ate = (x, z, dx, dz, folga) => {
    for (let i = 0; i < 80 && (dentro(x, z) || !livre(x, z, folga)); i++) {
      x += dx * 0.5;
      z += dz * 0.5;
    }
    return [x, z];
  };
  // Ponto na beira da pista: fração u da rota, lado s, a `folga` da mureta
  const beira = (u, s, folga) => {
    const g = course.guide,
      i = Math.min(g.length - 2, Math.floor(u * (g.length - 1))),
      a = g[i],
      b = g[i + 1],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
      dx = (-(b[2] - a[2]) / l) * s,
      dz = ((b[0] - a[0]) / l) * s;
    return [...ate(a[0], a[2], dx, dz, folga), Math.atan2(-dx, -dz)];
  };
  const ocupado = [],
    vago = (x, z, d) => !ocupado.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + d) && ocupado.push([x, z, d]);

  const [grande] = decor('templo');
  if (grande) {
    // a pista sobe pelos próprios degraus do templo
    const cs = chao - 0.1,
      degrau = (x0, x1, z0, z1, y) => ruinas.push(bloco(x1 - x0, y - cs, z1 - z0, (x0 + x1) / 2, (y + cs) / 2, (z0 + z1) / 2));
    for (const [x0, x1, z0, z1, y] of grande.degraus) {
      degrau(x0, x1, z0, z1, y);
      const w = x1 - x0;
      for (let i = 0; i < w / 1.6; i++) {
        const x = x0 + 0.8 + i * 1.6;
        if (dist(x, z1 + 0.3) > 0.9) ruinas.push(bloco(1.4, 0.4, 0.5, x, y - 0.25 - r() * 0.2, z1 + 0.12));
      }
    }
    const [x, y, z] = grande.topo;
    ruinas.push(
      junta([...santuario(), ...cobreRaizes(-3.4, 1.6), ...arvorona(4.2, 1.25)])
        .scale(1.35, 1.35, 1.35)
        .translate(x, y, z),
    );
    for (const [tx, ty, tz] of grande.tochas) tocha(tx, tz, 1.1, ty);
    for (const [ex, ey, ez, g] of grande.estatuas) ruinas.push(poe(guardiao(false), ex, ey, ez, g, 1.15));
    // raízes que descem os degraus dos dois lados
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const w = 5.2 + i * 0.9;
        ruinas.push(
          raiz(
            [
              [s * 2.6, y + 1.5, z + 0.6],
              [s * (w - 0.6), 2.4, z + 3 + i],
              [s * (w + 0.6), 1.1, z + 8 + i * 2],
              [s * (w + 1.2 + r()), chao + 0.1, z + 13 + i * 3],
            ],
            0.34,
            0.1,
          ),
        );
      }
  } else {
    const [x, z] = ate(B[0], B[2], fx, fz, 7.4);
    vago(x, z, 7);
    templo(x, z, Math.atan2(-fx, -fz), 1.05);
  }
  for (const d of decor('cascata')) {
    vago(d.x, d.z, 6);
    paredao(d.x, d.z, ((d.giro || 0) * Math.PI) / 180, d.k || 1);
  }
  // fontes: carranca na mureta de cima do rio e a água que sai pela beira aberta
  for (const d of decor('fonte')) {
    const s = d.s;
    ruinas.push(
      poe([bloco(0.7, 1.5, 3.4, 0, 0.35, 0), bloco(0.9, 0.3, 3.8, 0, 1.2, 0)], d.x - s * 0.62, 0, d.z),
      ...[-1.05, 0, 1.05].map(k =>
        poe(
          [bloco(0.3, 0.42, 0.62, 0, 0.72, 0, 0xc0bca0, 0.3), bloco(0.34, 0.12, 0.3, 0.02, 0.6, 0, 0x4a5a4a, 0)],
          d.x - s * 0.25,
          0,
          d.z + k,
          s > 0 ? 0 : Math.PI,
        ),
      ),
    );
    for (const k of [-1.05, 0, 1.05])
      quedas.push({ x: d.x - s * 0.08, y: 0.62, z: d.z + k, w: 0.28, h: 0.62, giro: (s * Math.PI) / 2, sai: 0.18 });
    quedas.push({ x: d.x2, y: 0.02, z: d.z, w: d.w, h: 0.62, giro: (s * Math.PI) / 2, sai: 0.35 });
  }
  // guardiões na chegada, tochas e colunas ao longo da rota
  if (!grande) {
    for (const s of [-1, 1]) {
      const [x, z, g] = beira(0.93, s, 1.7);
      if (vago(x, z, 1)) estatua(x, z, g, 0.95, true);
    }
    for (const [u, s] of [
      [0.03, 1],
      [0.03, -1],
      [0.36, -1],
      [0.42, 1],
      [0.66, -1],
      [0.72, 1],
    ]) {
      const [x, z] = beira(u, s, 0.95);
      if (vago(x, z, 1.2)) tocha(x, z);
    }
  }
  for (const [u, s, h] of [
    [0.2, 1, 1.6],
    [0.55, -1, 2.3],
    [0.8, 1, 1],
    [0.25, -1, 0.7],
  ]) {
    const [x, z] = beira(u, s, 2.6);
    if (vago(x, z, 1.4)) coluna(x, z, h, h < 2);
  }
  if (grande) for (const x of [-6.2, 6.4]) tocha(x, -4.5);
  ctx.malha(junta(ruinas), ctx.mat.pintado({ some: false }));

  // ---------- fogo ----------
  const fogo = new T.InstancedMesh(
      junta([
        pinta(new T.ConeGeometry(0.17, 0.62, 6).translate(0, 0.3, 0), 0xff7a1c, 0),
        pinta(new T.ConeGeometry(0.15, 0.32, 6).rotateX(Math.PI).translate(0, -0.02, 0), 0xff7a1c, 0),
        pinta(new T.OctahedronGeometry(0.12).scale(1, 1.9, 1).translate(0, 0.2, 0.09), 0xffe27a, 0),
      ]),
      ctx.mat.luz(0xffffff, { vertexColors: true }),
      chamas.length,
    ),
    M = new T.Matrix4(),
    Q = new T.Quaternion(),
    E = new T.Euler();
  fogo.frustumCulled = false;
  ctx.grupo.add(fogo);
  ctx.anima((d, t) => {
    chamas.forEach((c, i) => {
      const a = Math.sin(t * 9 + i * 2.1) * 0.12 + Math.sin(t * 15.7 + i) * 0.08;
      fogo.setMatrixAt(
        i,
        M.compose(
          V(c.x, c.y, c.z),
          Q.setFromEuler(E.set(a * 0.8, t * 1.5 + i, a)),
          V(c.k * (1 - a * 0.5), c.k * (1.1 + a), c.k * (1 - a * 0.5)),
        ),
      );
    });
    fogo.instanceMatrix.needsUpdate = true;
  });

  // ---------- água que cai ----------
  if (quedas.length) {
    const gs = quedas.map(c => {
      const g = new T.PlaneGeometry(c.w, c.h, 1, 8).translate(0, -c.h / 2, 0),
        p = g.attributes.position,
        u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const k = 1 - u.getY(i);
        p.setZ(i, c.sai * Math.sqrt(k));
        u.setXY(i, (u.getX(i) - 0.5) * c.w, k * c.h);
      }
      g.setAttribute(
        'b',
        new T.Float32BufferAttribute(
          [...Array(p.count)].flatMap(() => [c.w / 2, c.h]),
          2,
        ),
      );
      return g.rotateY(c.giro).translate(c.x, c.y, c.z).toNonIndexed();
    });
    ctx.malha(
      junta(gs),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: { ...uniAr, t: ctx.tempo, uRu: { value: ruido() }, c: { value: new T.Color(ctx.look.water) } },
        vertexShader:
          'attribute vec2 b;varying vec3 w;varying vec2 u,k;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;u=uv;k=b;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader: `varying vec3 w;varying vec2 u,k;uniform float t;uniform vec3 c;uniform sampler2D uRu;${NEVOA}
        void main(){float y=u.y-t*2.6;vec4 n=texture2D(uRu,vec2(u.x*.5+w.x*.03,y*.07)),m=texture2D(uRu,vec2(u.x*1.1+.4,y*.16));
        float f=smoothstep(.42,.75,n.a*.55+m.r*.55),e=k.x-abs(u.x)+(n.r-.5)*.35*min(1.,k.x),q=max(1.-smoothstep(0.,.35,k.y-u.y+(m.a-.5)*.4),0.);
        vec3 v=w-cameraPosition,g=mix(c*1.15+.08,vec3(.95,.99,1.),max(f,q));
        float a=smoothstep(0.,.12,e)*mix(.78,.97,f);if(a<.02)discard;
        gl_FragColor=vec4(arMistura(g,v,length(v)),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      }),
      0,
      0,
      0,
      { sombra: false },
    ).renderOrder = 2;
  }

  // ---------- peças do buraco ----------
  const move = (o, f) => {
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = true;
    ctx.grupo.add(o);
    ctx.anima((d, t) => {
      f(o, t, d);
      o.instanceMatrix.needsUpdate = true;
    });
  };
  const balsas = decor('jangada');
  if (balsas.length) {
    const { w, L } = balsas[0],
      p = [],
      n = 7;
    for (let i = 0; i < n; i++) {
      const k = (w / n) * 0.5;
      p.push(
        pinta(
          new T.CylinderGeometry(k, k, L - (i % 2) * 0.12, 8)
            .rotateX(Math.PI / 2)
            .scale(1, 0.9, 1)
            .translate((i - (n - 1) / 2) * (w / n), -k * 0.9 - 0.005, 0),
          i % 2 ? 0xc89455 : 0xb98046,
          0.4,
          0,
        ),
      );
    }
    for (const z of [-L / 2 + 0.5, L / 2 - 0.5]) p.push(caixa(w + 0.06, 0.03, 0.16, 0, 0.005, z, 0xe6d3a0));
    for (const s of [-1, 1]) {
      p.push(
        pinta(
          new T.CylinderGeometry(0.08, 0.08, L, 7)
            .rotateX(Math.PI / 2)
            .scale(1, 2, 1)
            .translate(s * (w / 2 - 0.07), 0.13, 0),
          0x8d5c30,
        ),
      );
      for (const z of [-1, 1]) p.push(cilindro(0.09, 0.09, 0.5, 0.2, 0x6d4526, 7).translate(s * (w / 2 - 0.07), 0, z * (L / 2 - 0.1)));
    }
    move(new T.InstancedMesh(junta(p), ctx.mat.pintado({ some: false }), balsas.length), (o, t) =>
      balsas.forEach((b, i) => o.setMatrixAt(i, M.makeTranslation(b.x, 0, b.z + b.anda(t)))),
    );
    // porteiras: verdes quando abrem, vermelhas quando fecham
    const verde = new T.Color(0x49d873),
      verm = new T.Color(0xf0563c),
      cor = new T.Color(),
      lista = balsas.flatMap(b => b.porteiras.map(d => ({ b, ...d })));
    move(
      new T.InstancedMesh(
        junta([
          caixa(1, 0.1, 0.1, 0, 0.21, 0, 0xffffff),
          caixa(1, 0.1, 0.1, 0, 0.05, 0, 0xffffff),
          ...[-0.42, 0, 0.42].map(x => caixa(0.04, 0.32, 0.13, x, 0.13, 0, 0xd8d8d8)),
        ]),
        ctx.mat.pintado({ some: false }),
        lista.length,
      ),
      (o, t) => {
        lista.forEach((l, i) => {
          const a = l.abre(t);
          o.setMatrixAt(i, M.makeScale(l.w, 1, 1).setPosition(l.b.x, -0.34 * a, l.z + (l.fixa ? 0 : l.b.anda(t))));
          o.setColorAt(i, cor.copy(verm).lerp(verde, a));
        });
        o.instanceColor.needsUpdate = true;
      },
    );
  }
  const [roda] = decor('totem');
  if (roda) {
    const cs = course.bodies.filter(b => b.look === 'bumper'),
      g = junta([
        pinta(new T.CylinderGeometry(0.4, 0.44, 0.42, 9).translate(0, 0.21, 0), 0xf3ead2),
        pinta(new T.TorusGeometry(0.42, 0.06, 6, 18).rotateX(Math.PI / 2).translate(0, 0.42, 0), 0xffc83d, 0),
        pinta(new T.CylinderGeometry(0.34, 0.42, 0.34, 9).translate(0, 0.6, 0), 0xf0432f),
        pinta(new T.CylinderGeometry(0.12, 0.3, 0.2, 9).translate(0, 0.87, 0), 0x2fae8a),
        ...[-1, 1].flatMap(s => [
          pinta(new T.SphereGeometry(0.1, 8, 6).translate(s * 0.14, 0.64, 0.34), 0xffffff, 0),
          pinta(new T.SphereGeometry(0.05, 6, 5).translate(s * 0.14, 0.64, 0.43), 0x20222a, 0),
          pinta(new T.ConeGeometry(0.09, 0.3, 4).rotateZ(-s * 1.1).translate(s * 0.42, 0.72, 0), 0xffc83d, 0),
        ]),
        pinta(new T.ConeGeometry(0.07, 0.2, 4).rotateX(Math.PI / 2).translate(0, 0.52, 0.46), 0xffc83d, 0),
        caixa(0.34, 0.06, 0.04, 0, 0.2, 0.42, 0x20222a),
      ]),
      soco = cs.map(() => 0);
    move(new T.InstancedMesh(g, ctx.mat.pintado({ some: false }), cs.length), (o, t, d) =>
      cs.forEach((b, i) => {
        const [x, , z] = b.move(t).p;
        for (const e of ctx.stage.balls.values()) {
          const p = e.o.position;
          if (e.o.visible && Math.hypot(p.x - b.pos[0] - x, p.z - b.pos[2] - z) < 0.64) soco[i] = 1;
        }
        soco[i] = Math.max(0, soco[i] - d * 5);
        const k = 1 + soco[i] * 0.18,
          pulo = Math.abs(Math.sin(t * 3.2 + i * 1.3)) * 0.05;
        o.setMatrixAt(
          i,
          M.compose(V(b.pos[0] + x, pulo, b.pos[2] + z), Q.setFromEuler(E.set(0, Math.atan2(x, z), 0)), V(k, 1 + pulo - soco[i] * 0.12, k)),
        );
      }),
    );
  }
  // a pedra dentada que faz a ponte virar
  const ponte = decor('engrenagem')[0] && course.pecas.find(p => p.type === 'turnbridge');
  if (ponte) {
    const p = [
      pedra(new T.CylinderGeometry(1.95, 2.05, 0.3, 28), 0xb8b498, 0.3),
      pinta(new T.CylinderGeometry(1.2, 1.2, 0.34, 20), 0xd9a441, 0),
    ];
    for (let i = 0; i < 12; i++) p.push(bloco(0.5, 0.3, 0.5, 0, 0, 2.15, 0xa9a58a, 0.4).rotateY((i / 12) * TAU));
    for (let i = 0; i < 8; i++)
      p.push(pinta(new T.ConeGeometry(0.22, 0.5, 3).rotateX(Math.PI / 2).translate(0, 0.02, 1.5), 0xd9a441, 0).rotateY((i / 8) * TAU));
    const o = ctx.malha(junta(p), ctx.mat.pintado({ some: false }), ponte.x, chao + 0.3, ponte.z);
    ctx.anima((d, t) => (o.rotation.y = ponte.f(t).ry));
  }

  // ---------- mata ----------
  ctx.horizonte({ cor: 0x3c8a5c, alt: 17, varia: 8, dentes: 8 });
  const folgado = l =>
    l.filter(
      p =>
        !ocupado.some(o => Math.hypot(o[0] - p.x, o[1] - p.z) < o[2] + 0.2) &&
        !(grande && Math.abs(p.x - grande.x) < 9.5 && p.z < -9 && p.z > grande.fim),
    );
  const espalha = (g, n, o) => ctx.instancia(g, folgado(ctx.sorteia(n, o)), o);
  // árvore alta: raízes em quilha, copa em andares e cipós
  espalha(
    junta([
      pinta(new T.CylinderGeometry(0.2, 0.36, 6.4, 7).translate(0, 3.2, 0), 0x7b5f41),
      [0, 1, 2, 3].map(i =>
        pinta(
          new T.ConeGeometry(0.34, 1.7, 3)
            .scale(1, 1, 0.35)
            .rotateZ(-0.42)
            .translate(0.42, 0.7, 0)
            .rotateY((i / 4) * TAU),
          0x6d5439,
        ),
      ),
      [
        [0, 7, 0, 1.7],
        [1.5, 6.3, 0.4, 1.25],
        [-1.2, 6.2, 0.9, 1.2],
        [-0.3, 6, -1.4, 1.3],
      ].map(([x, y, z, k], i) =>
        pinta(new T.IcosahedronGeometry(k, q ? 1 : 0).scale(1.2, 0.55, 1.2).translate(x, y, z), FOLHA[i % 3], 0.12, 6.4),
      ),
      [
        [1.7, 1, 2.6],
        [-1.5, 1.3, 2],
        [-0.6, -1.8, 3],
        [0.7, 1.2, 1.6],
      ].map(([x, z, h]) => pinta(new T.ConeGeometry(0.05, h, 3).rotateX(Math.PI).translate(x, 6 - h / 2, z), 0x4f9a3f)),
    ]),
    34,
    { min: 5.5, alcance: 40, escala: [0.85, 1.5], mancha: 1.5, material: ctx.mat.pintado({ balanco: 0.12 }) },
  );
  // palmeira
  espalha(
    junta([
      pinta(new T.CylinderGeometry(0.1, 0.19, 3.1, 6).translate(0, 1.55, 0), 0x8f6a42),
      [...Array(7)].map((_, i) =>
        pinta(
          new T.ConeGeometry(0.28, 1.7, 4)
            .scale(1, 1, 0.25)
            .rotateZ(Math.PI / 2 + 0.45)
            .translate(-0.75, -0.28, 0)
            .rotateY((i / 7) * TAU)
            .translate(0, 3.1, 0),
          FOLHA[i % 3],
          0.08,
        ),
      ),
    ]),
    34,
    { min: 4.5, alcance: 30, escala: [0.8, 1.5], mancha: 0.9, material: ctx.mat.pintado({ balanco: 0.9 }) },
  );
  // planta de folha larga, rente à pista
  const folha = (a, incl, L, cor) => {
    const g = new T.SphereGeometry(0.5, 5, 3).scale(0.34 * L, 0.05, L).translate(0, 0, 0.5 * L);
    return pinta(g.rotateX(-incl).rotateY(a), cor, 0.5, 0.3);
  };
  espalha(
    junta([...Array(8)].map((_, i) => folha((i / 8) * TAU + (i % 2) * 0.3, i % 2 ? 0.95 : 0.45, i % 2 ? 0.85 : 1.05, FOLHA[i % 3]))),
    95,
    { min: 1.1, alcance: 30, escala: [0.6, 1.5], afunda: 0.02, mancha: 0.9, material: ctx.mat.pintado({ balanco: 1.6 }) },
  );
  espalha(
    junta([
      pinta(new T.IcosahedronGeometry(0.7, 0).scale(1, 0.7, 1).translate(0, 0.35, 0), FOLHA[0], 0.4, 0.4),
      bola(0.5, 0.5, 0.3, 0.2, FOLHA[1], 0),
      bola(0.35, -0.45, 0.25, 0.3, FOLHA[2], 0),
      ...[0, 1, 2].map(i => bola(0.09, Math.sin(i * 2.1) * 0.5, 0.72 - i * 0.07, Math.cos(i * 2.1) * 0.45, 0xff6f8a, 0)),
    ]),
    55,
    { min: 1.8, escala: [0.6, 1.5], mancha: 1.1, material: ctx.mat.pintado({ balanco: 1.2 }) },
  );
  espalha(pedra(new T.IcosahedronGeometry(0.5, 0).scale(1.2, 0.75, 1).translate(0, 0.2, 0), 0x9aa08e, 0.9), 34, {
    min: 1.6,
    escala: [0.4, 1.4],
    mancha: 0.9,
    inclina: 0.4,
    material: ctx.mat.pintado({ some: false }),
  });
  ctx.capim({ n: 420, cor: 0x2f7d3a, cor2: 0x86d052, alt: [0.25, 0.6] });

  // ---------- raios de luz entre as copas ----------
  if (q) {
    const pts = ctx.sorteia(9, { min: 3.2, alcance: 12, y: 0 }),
      pos = [],
      cor = [],
      s = ctx.look.sol.dir,
      H = 13;
    for (const p of pts) {
      const w = 0.8 + r() * 1.1,
        y = altura(p.x, p.z),
        dx = (s[0] / s[1]) * H,
        dz = (s[2] / s[1]) * H,
        f = 0.05 + r() * 0.05;
      for (const [a, b] of [
        [1, 0],
        [0, 1],
      ]) {
        const v = [
          [p.x - a * w, y, p.z - b * w, 0],
          [p.x, y, p.z, f * 0.5],
          [p.x + a * w, y, p.z + b * w, 0],
          [p.x - a * w * 0.6 + dx, y + H, p.z - b * w * 0.6 + dz, 0],
          [p.x + dx, y + H, p.z + dz, f],
          [p.x + a * w * 0.6 + dx, y + H, p.z + b * w * 0.6 + dz, 0],
        ];
        for (const i of [0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4]) {
          pos.push(v[i][0], v[i][1], v[i][2]);
          cor.push(v[i][3], v[i][3] * 0.93, v[i][3] * 0.62);
        }
      }
    }
    if (pos.length) {
      const g = new T.BufferGeometry(),
        m = new T.MeshBasicMaterial({
          vertexColors: true,
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
          side: T.DoubleSide,
          fog: false,
        });
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(cor, 3));
      const o = new T.Mesh(g, m);
      o.renderOrder = 3;
      ctx.grupo.add(o);
      ctx.anima((d, t) => (m.opacity = 0.8 + 0.2 * Math.sin(t * 0.7)));
    }
  }

  // ---------- araras cruzando o céu ----------
  {
    const n = [5, 9, 12][q],
      cores = [0xe8402f, 0x2f7fe0, 0xffc02e],
      asa = s => [0, 0, -0.16, 0, 0, 0.2, s * 0.62, 0.22, -0.02],
      g = new T.BufferGeometry(),
      a = [...Array(n)].map((_, i) => ({
        f: r() * 70,
        l: (i % 3) * 1.6 + r() * 1.2,
        y: r() * 1.4,
        v: 0.9 + r() * 0.2,
        b: Math.floor(i / 5),
      }));
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [...asa(1), ...asa(-1), -0.05, 0.02, 0.1, 0.05, 0.02, 0.1, 0, 0, 0.75, -0.07, 0, -0.1, 0.07, 0, -0.1, 0, 0, -0.42],
        3,
      ),
    );
    g.computeVertexNormals();
    const o = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide }), n);
    a.forEach((_, i) => o.setColorAt(i, new T.Color(cores[i % 3])));
    o.frustumCulled = false;
    o.castShadow = true;
    ctx.grupo.add(o);
    ctx.anima((d, t) => {
      a.forEach((p, i) => {
        // bandos que atravessam na diagonal, por cima da pista, e voltam do outro lado
        const s = p.b % 2 ? -1 : 1,
          u = ((t * 4.6 + p.b * 31 + (i % 5) * 1.5) % 80) - 40,
          bate = Math.sin(t * 11 * p.v + p.f);
        o.setMatrixAt(
          i,
          M.compose(
            V(ctx.centro.x + s * u, 7.6 + p.b * 1.4 + p.y + bate * 0.08, ctx.centro.z - s * u * 0.45 - 3 + p.l * (i % 2 ? 1 : -1)),
            Q.setFromEuler(E.set(0, s * 1.99, 0)),
            V(0.85, bate * 1.2, 0.85),
          ),
        );
      });
      o.instanceMatrix.needsUpdate = true;
    });
  }
  ctx.ar({ n: 70, cor: [0xfff2a0, 0xd8ff9a], tam: [0.015, 0.04], vel: [0.1, 0.08, 0.06], ondula: 1.3, opaco: 0.9, pisca: 1, soma: true });
}
