// Bosque Verde: manhã clara na mata. Riacho, casas na árvore, cogumelos gigantes, bichos discretos.
// As peças próprias do mundo são criadas em mundos/bosque.js, que deixa em course.decor o que é preciso para desenhá-las.
// Orçamento: tudo que não se mexe entra num "assentado" só (uma malha perto, outra longe) em vez de um objeto por enfeite.
import { SURF } from '../course.js';
const liso = u => u * u * (3 - 2 * u);
export const look = {
  g1: 0x8fd450,
  g2: 0x74bd3e,
  wall: 0xb5673a,
  skirt: 0x6b3f28,
  land: 0x5fae3f,
  land2: 0x3f8c37,
  top: 0x2f8fe6,
  hor: 0xc2e8ff,
  water: 0x2fa6de,
  solo: 'relva',
  exposicao: 1.14,
  sol: { dir: [13, 17, 8], cor: 0xffefc4, int: 3.3 },
  amb: { cor: 0xb4dcff, chao: 0x6f9c48, int: 1.45 },
  contorno: { cor: 0xe8ffc0, int: 0.4 },
  nevoa: { de: 36, ate: 150, dens: 0.26, alt: 4, sol: 0.65 },
  nuvem: { cor: 0xffffff, quanto: 0.55 },
  mureta: { tipo: 'madeira', cor: 0xb5673a, cor2: 0xdd9c5c, rugo: 0.7, relevo: 1.2 },
  margem: 0xb9b6a2,
  pedra: 0x9c9f93,
  // várzea plana perto da pista, para o riacho correr, e colinas ao fundo
  relevo: (x, z, d) =>
    liso(Math.min(1, Math.max(0, (d - 11) / 24))) *
    (3.6 + 3 * Math.sin(x * 0.1 + 1.3) * Math.cos(z * 0.085) + 1.4 * Math.sin(x * 0.21 + z * 0.17)),
};
const FOLHA = [0x2f8140, 0x45a04a, 0x276d3c],
  COPA = [0x6db84a, 0x5ca83f, 0x83c955],
  CASCA = 0x7a4a2a,
  TABUA = 0xc98f55,
  TABUA2 = 0xa56c3c,
  ESCURO = 0x2a1a10,
  CREME = 0xfff1d6,
  VERM = 0xe2463a,
  COR_TOCA = [0x35c96b, 0xff9d2e];
const GR = Math.PI / 180;

export function montar(ctx) {
  const { THREE, q, r, geo, course, yChao } = ctx,
    { cone, tronco, bola, junta, pinta, cilindro, caixa } = geo,
    do_ = t => course.decor.filter(d => d.type === t),
    M4 = new THREE.Matrix4(),
    P = new THREE.Vector3(),
    Q = new THREE.Quaternion(),
    S = new THREE.Vector3(),
    E = new THREE.Euler(),
    matriz = ({ x = 0, y = 0, z = 0, giro = 0, rx = 0, rz = 0, escala: k = 1 }) =>
      M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, giro, rz, 'YXZ')), Array.isArray(k) ? S.set(...k) : S.set(k, k, k)),
    // três malhas: alta e perto (faz sombra), miúda e perto, e longe
    perto = [],
    miudo = [],
    longe = [],
    poe = (g, o, baixo) => (ctx.dist(o.x, o.z) > 11 ? longe : baixo ? miudo : perto).push(g.clone().applyMatrix4(matriz(o))),
    // dentro da pista (com folga)? ctx.dist só conhece a borda, e praças largas têm miolo
    naPista = (x, z, f = 0.45) => {
      const t = course.tris;
      for (let k = 0; k < 9; k++) {
        const X = x + (k ? Math.cos(k * 0.785) * f : 0),
          Z = z + (k ? Math.sin(k * 0.785) * f : 0);
        for (const i of course.grid.get((Math.floor(X) + 512) * 1024 + Math.floor(Z) + 512) || []) {
          if (course.surfs[i] === SURF.wall) continue;
          const o = i * 9,
            l = (a, b) => (t[o + b] - t[o + a]) * (Z - t[o + a + 2]) - (t[o + b + 2] - t[o + a + 2]) * (X - t[o + a]),
            [a, b, c] = [l(0, 3), l(3, 6), l(6, 0)];
          if ((a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0)) return true;
        }
      }
      return false;
    },
    chao = (x, z) => ctx.altura(x, z),
    esfera = (rr, sy, cor, y = 0, det = 1) => pinta(new THREE.IcosahedronGeometry(rr, det).scale(1, sy, 1).translate(0, y, 0), cor),
    // meia-esfera achatada, virada para cima
    cupula = (rr, alt, y, cor, lados = 12) =>
      pinta(new THREE.SphereGeometry(rr, lados, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, alt / rr, 1).translate(0, y, 0), cor, 0.02),
    // malha instanciada que se mexe por JS: f(T, dt) devolve a lista de transformações
    viva = (g, n, f, mat = ctx.mat.pintado({ some: false }), sombra = false) => {
      const o = new THREE.InstancedMesh(g, mat, n);
      o.castShadow = sombra;
      o.receiveShadow = true;
      o.frustumCulled = false;
      ctx.grupo.add(o);
      const passo = (dt, T) => {
        f(T, dt).forEach((p, i) => o.setMatrixAt(i, matriz(p)));
        o.instanceMatrix.needsUpdate = true;
      };
      passo(0, 0);
      ctx.anima(passo);
      return o;
    };

  // ---------- moldes ----------
  const pintas = (rr, alt, y, n, k = 0.17) =>
    [...Array(n)].map((_, i) => {
      const a = i * 2.4,
        t = i ? 0.42 + 0.3 * ((i * 0.618) % 1) : 0,
        c = Math.cos(t * Math.PI * 0.5);
      return pinta(
        new THREE.IcosahedronGeometry(rr * k * (i % 3 ? 0.75 : 1.05), 0)
          .scale(1, 0.45, 1)
          .translate(Math.cos(a) * rr * Math.sin(t * Math.PI * 0.5), y + alt * c, Math.sin(a) * rr * Math.sin(t * Math.PI * 0.5)),
        CREME,
      );
    });
  // cogumelo de 1 de raio de chapéu
  const cogumelo = (cor, alto = 1.3, n = 7) =>
    junta([
      pinta(new THREE.CylinderGeometry(0.26, 0.4, alto, 8).translate(0, alto / 2, 0), CREME, 0.1, 1.2),
      pinta(new THREE.CylinderGeometry(0.98, 0.3, 0.16, 12).translate(0, alto - 0.06, 0), 0xe7cfa6),
      cupula(1, 0.72, alto, cor),
      pintas(1, 0.72, alto, n),
    ]);
  // versão miúda, para os que têm palmo de altura
  const cogumelinho = cor =>
      junta([
        pinta(new THREE.CylinderGeometry(0.26, 0.4, 1.1, 5, 1, true).translate(0, 0.55, 0), CREME, 0.1, 1.2),
        pinta(new THREE.ConeGeometry(1, 0.12, 8).rotateX(Math.PI).translate(0, 1.04, 0), 0xe7cfa6),
        pinta(new THREE.SphereGeometry(1, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.72, 1).translate(0, 1.1, 0), cor, 0.02),
        [0, 1, 2, 3].map(i =>
          pinta(
            new THREE.OctahedronGeometry(0.2, 0)
              .scale(1, 0.5, 1)
              .translate(i ? Math.cos(i * 2.1) * 0.62 : 0, i ? 1.62 : 1.82, i ? Math.sin(i * 2.1) * 0.62 : 0),
            CREME,
          ),
        ),
      ]),
    pedra = pinta(new THREE.IcosahedronGeometry(0.5, 0).scale(1.2, 0.75, 1).translate(0, 0.15, 0), 0x9aa39a),
    flor = cor =>
      junta([
        pinta(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 3, 1, true).translate(0, 0.1, 0), 0x4f9a35),
        pinta(new THREE.ConeGeometry(0.075, 0.07, 5).rotateX(Math.PI).translate(0, 0.22, 0), cor),
        pinta(new THREE.OctahedronGeometry(0.03, 0).translate(0, 0.265, 0), 0xffd23f),
      ]),
    samambaia = junta(
      [...Array(6)].map((_, i) =>
        pinta(
          new THREE.ConeGeometry(0.13, 0.85, 3)
            .scale(1, 1, 0.25)
            .translate(0, 0.42, 0)
            .rotateX(0.95)
            .rotateY((i / 6) * Math.PI * 2),
          i % 2 ? 0x3f9a3f : 0x57b548,
          0.5,
          0.3,
        ),
      ),
    ),
    toco = junta([
      cilindro(0.34, 0.44, 0.5, 0.2, CASCA, 8),
      cilindro(0.3, 0.3, 0.04, 0.46, 0xe0b680, 8),
      bola(0.16, 0.38, 0.12, 0.1, 0x6fae4a, 0),
    ]),
    lanterna = junta([
      caixa(0.1, 1.75, 0.1, 0, 0.85, 0, 0x7a4e2f),
      caixa(0.5, 0.08, 0.08, 0.16, 1.66, 0, 0x7a4e2f),
      caixa(0.22, 0.28, 0.22, 0.34, 1.36, 0, 0xffe27a),
      pinta(new THREE.ConeGeometry(0.22, 0.15, 4).rotateY(Math.PI / 4).translate(0.34, 1.57, 0), 0x51331d),
      caixa(0.26, 0.04, 0.26, 0.34, 1.21, 0, 0x51331d),
    ]),
    casa = teto => {
      const g = [
        pinta(new THREE.CylinderGeometry(0.34, 0.62, 5.2, 8).translate(0, 2.6, 0), CASCA, 0.04),
        // copa
        bola(1.7, 0, 6.3, -0.3, COPA[1]),
        bola(1.15, 1.35, 5.7, 0.1, COPA[0]),
        bola(1.2, -1.3, 5.8, -0.5, COPA[2]),
        // assoalho, parapeito e casinha à frente do tronco
        cilindro(1.62, 1.5, 0.16, 2.3, TABUA2, 10),
        cilindro(1.66, 1.66, 0.07, 2.42, TABUA, 10),
        caixa(1.7, 1.15, 1.25, 0, 3.02, 0.35, 0xe3b679),
        caixa(1.78, 0.12, 1.33, 0, 2.52, 0.35, TABUA2),
        pinta(
          new THREE.ConeGeometry(1.5, 1, 4)
            .rotateY(Math.PI / 4)
            .scale(1, 1, 0.82)
            .translate(0, 4.08, 0.35),
          teto,
        ),
        caixa(0.42, 0.78, 0.06, -0.38, 2.86, 1, 0x7a3f22),
        caixa(0.46, 0.46, 0.05, 0.4, 3.1, 1, 0x6b4326),
        caixa(0.36, 0.36, 0.06, 0.4, 3.1, 1.01, 0xffe08a),
        caixa(0.22, 0.6, 0.22, 0.55, 4.3, 0.1, 0x8d8577),
      ];
      for (let i = 0; i < 5; i++)
        g.push(
          pinta(
            new THREE.ConeGeometry(0.3, 1.1, 4)
              .rotateX(-0.5)
              .translate(0, 0.35, 0.55)
              .rotateY(i * 1.256),
            CASCA,
          ),
        );
      for (let i = 0; i < 9; i++) {
        const a = -2.2 + (i / 8) * 4.4 + Math.PI / 2;
        if (i !== 5) g.push(caixa(0.07, 0.5, 0.07, Math.cos(a + 1.57) * 1.55, 2.68, -Math.sin(a + 1.57) * 1.55, TABUA));
      }
      for (const s of [-0.17, 0.17]) g.push(caixa(0.05, 2.4, 0.05, -0.38 + s, 1.2, 1.72, 0x6b4326));
      for (let i = 0; i < 7; i++) g.push(caixa(0.34, 0.04, 0.05, -0.38, 0.25 + i * 0.32, 1.72, TABUA));
      return junta(g);
    },
    coelho = cor =>
      junta([
        pinta(new THREE.IcosahedronGeometry(0.17, 1).scale(0.85, 0.85, 1.2).translate(0, 0.16, 0), cor),
        bola(0.11, 0, 0.32, -0.17, cor),
        pinta(new THREE.ConeGeometry(0.035, 0.22, 4).rotateX(0.25).translate(0.045, 0.49, -0.13), cor),
        pinta(new THREE.ConeGeometry(0.035, 0.22, 4).rotateX(0.35).translate(-0.045, 0.49, -0.12), cor),
        bola(0.06, 0, 0.18, 0.2, 0xffffff, 0),
        bola(0.02, 0, 0.32, -0.28, 0x3a2620, 0),
      ]);

  // ---------- mata ----------
  ctx.horizonte({ cor: 0x3f8a52, alt: 14, varia: 7, dentes: 7 });
  const pinheiro = junta([
    tronco(0.16, 0.8, CASCA, 5),
    cone(1.15, 1.6, 1.4, FOLHA[2]),
    cone(0.92, 1.4, 2.2, FOLHA[0]),
    cone(0.62, 1.2, 3, FOLHA[1]),
  ]);
  ctx.espalha(pinheiro, 130, { min: 5.5, escala: [0.9, 2], mancha: 1.4, material: ctx.mat.pintado({ balanco: 0.5 }) });
  ctx.espalha(
    junta([
      tronco(0.14, 1.1, 0x8a5a34, 5),
      bola(0.95, 0, 1.8, 0, COPA[0]),
      bola(0.6, 0.6, 1.4, 0.2, COPA[1], 0),
      bola(0.5, -0.5, 1.5, -0.3, COPA[2], 0),
    ]),
    34,
    { min: 5, escala: [0.9, 1.6], mancha: 1.3, material: ctx.mat.pintado({ balanco: 0.8 }) },
  );
  ctx.capim({ n: 360, cor: 0x4f9a35, cor2: 0xa4dc5a });

  // ---------- miudezas da beira da pista ----------
  const sorteia = (g, n, o, baixo = true) => ctx.sorteia(n, o).forEach(p => naPista(p.x, p.z, 0.3) || poe(g, p, baixo));
  sorteia(pedra, 24, { min: 1.4, alcance: 26, escala: [0.4, 1.4], inclina: 0.4 }, false);
  for (const cor of [0xffffff, 0xff8fb0, 0xffd84a, 0xb48cff])
    sorteia(flor(cor), 16, { min: 0.6, alcance: 9, escala: [0.9, 1.5], afunda: 0.02 });
  sorteia(samambaia, 22, { min: 1, alcance: 15, escala: [0.7, 1.3], afunda: 0.02 });
  sorteia(toco, 5, { min: 1.6, alcance: 12, escala: [0.7, 1.1] });
  sorteia(cogumelinho(VERM), 10, { min: 0.8, alcance: 7, escala: [0.13, 0.3], inclina: 0.3 });
  sorteia(cogumelinho(0xe79a4e), 9, { min: 0.9, alcance: 9, escala: [0.12, 0.26], inclina: 0.3 });
  sorteia(cogumelo(VERM, 1.7), 4, { min: 5, alcance: 14, escala: [0.8, 1.7], inclina: 0.12 }, false);
  sorteia(cogumelo(0x8f6bd8, 2.1), 3, { min: 5, alcance: 16, escala: [0.7, 1.5], inclina: 0.12 }, false);
  // lanternas ao longo da rota, sempre do lado de fora da mureta
  {
    const g = course.guide;
    let ult = null;
    for (let i = 2, lado = 1; i < g.length - 1; i++) {
      const [x, , z] = g[i];
      if (ult && Math.hypot(x - ult[0], z - ult[1]) < 5.5) continue;
      const dx = g[i + 1][0] - g[i - 1][0],
        dz = g[i + 1][2] - g[i - 1][2],
        l = Math.hypot(dx, dz) || 1;
      for (let d = 1.6; d < 5.5; d += 0.3) {
        const X = x - (dz / l) * d * lado,
          Z = z + (dx / l) * d * lado;
        if (naPista(X, Z, 0.75) || !ctx.livre(X, Z, 0.5)) continue;
        poe(lanterna, { x: X, y: yChao - 0.03, z: Z, giro: Math.atan2(-(z - Z), x - X) });
        ult = [x, z];
        lado = -lado;
        break;
      }
    }
  }

  // ---------- riacho ----------
  const yAgua = yChao + 0.09;
  for (const d of do_('riacho')) {
    const c = new THREE.CatmullRomCurve3(d.pts.map(([x, z]) => new THREE.Vector3(x, 0, z))),
      n = Math.ceil(c.getLength() / (q ? 0.7 : 1.4)),
      pos = [],
      uv = [],
      idx = [];
    for (let i = 0; i <= n; i++) {
      const p = c.getPointAt(i / n),
        t = c.getTangentAt(i / n),
        h = (d.w / 2) * (1 + 0.12 * Math.sin(i * 0.9) + 0.08 * Math.sin(i * 2.3));
      for (const s of [-1, 1]) {
        const x = p.x - t.z * h * s,
          z = p.z + t.x * h * s;
        pos.push(x, yAgua, z);
        uv.push(s < 0 ? 0 : 1, 0.5);
        if ((i + (s > 0)) % 2 === 0 && !naPista(x, z, 0.4)) {
          const k = 0.24 + r() * 0.3;
          poe(
            pedra,
            { x: x + (r() - 0.5) * 0.2, y: yChao - 0.03, z: z + (r() - 0.5) * 0.2, giro: r() * 6, escala: [k * 1.4, k, k * 1.2] },
            true,
          );
        }
      }
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry(),
      t = c.getTangentAt(0.5);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const m = ctx.mat.agua({ forma: 'caixa', hx: d.w / 2, hz: 9, fluxo: [t.x * 0.9, t.z * 0.9] });
    m.side = THREE.DoubleSide;
    const o = ctx.malha(g, m, 0, 0, 0, { sombra: false });
    o.receiveShadow = false;
    if (d.queda) cachoeira(c.getPointAt(0.09), c.getTangentAt(0.09), d.w);
  }
  function cachoeira(p, t, w) {
    const giro = Math.atan2(t.x, t.z),
      alt = 3.1,
      base = Math.max(yAgua, chao(p.x, p.z)) - 0.05,
      no = (x, y, z) => ({
        x: p.x + Math.cos(giro) * x + Math.sin(giro) * z,
        y: base + y,
        z: p.z - Math.sin(giro) * x + Math.cos(giro) * z,
      }),
      bloco = pinta(new THREE.IcosahedronGeometry(1, 0), 0x8f978c, 0.12),
      musgo = pinta(new THREE.IcosahedronGeometry(1, 0), 0x5fa545, 0.1);
    for (const [x, y, z, k] of [
      [-w * 0.95, 0.5, -0.5, 1.5],
      [w * 0.95, 0.4, -0.5, 1.6],
      [-w * 0.8, 1.9, -0.9, 1.3],
      [w * 0.85, 2, -1, 1.25],
      [0, 0.9, -1.7, 1.9],
      [-w * 1.7, 0.2, -1, 1.2],
      [w * 1.7, 0.3, -1.1, 1.3],
    ])
      poe(bloco, { ...no(x, y, z), giro: x * 3 + y, escala: [k, k * 0.95, k] });
    for (const [x, y, z, k] of [
      [-w * 0.8, 2.9, -1.1, 0.8],
      [w * 0.9, 3, -1.1, 0.75],
    ])
      poe(musgo, { ...no(x, y, z), giro: x, escala: [k * 1.4, k * 0.5, k * 1.2] });
    const tex = ctx.canvasTex(
      64,
      128,
      (g, W, H) => {
        g.fillStyle = '#8fd8f6';
        g.fillRect(0, 0, W, H);
        for (let i = 0; i < 46; i++) {
          g.fillStyle = i % 3 ? 'rgba(255,255,255,.75)' : 'rgba(47,150,210,.5)';
          const x = (i * 37) % W,
            y = (i * 53) % H,
            h = 18 + ((i * 13) % 40);
          g.fillRect(x, y, 2 + (i % 3), h);
          g.fillRect(x, y - H, 2 + (i % 3), h);
        }
      },
      { repete: true },
    );
    const g = new THREE.PlaneGeometry(w * 0.95, alt, 1, 5),
      a = g.attributes.position;
    for (let i = 0; i < a.count; i++) a.setZ(i, 0.55 * (0.5 - a.getY(i) / alt) ** 0.6);
    const o = ctx.malha(g, new THREE.MeshBasicMaterial({ map: tex }), 0, 0, 0, { sombra: false, giro }),
      u = no(0, alt / 2 - 0.1, -0.25);
    o.position.set(u.x, u.y, u.z);
    ctx.anima(dt => (tex.offset.y += dt * 0.85));
    const e = no(0, 0, 0.35);
    ctx.espuma([{ x: e.x, z: e.z, r: w * 0.55 }], base + 0.08);
  }

  // ---------- lago: nenúfares e patos ----------
  const patos = [];
  for (const d of do_('pond').filter(d => d.r > 3)) {
    const y = course.killY + 0.25,
      folha = junta([
        pinta(new THREE.CylinderGeometry(0.42, 0.4, 0.03, 9, 1, false, 0.3, 5.7), 0x4fae4a),
        bola(0.1, 0.12, 0.08, 0.05, 0xff9cc0, 0),
      ]),
      junco = junta(
        [0, 1, 2, 3].map(i =>
          cilindro(0.02, 0.03, 0.9 + i * 0.12, 0.45, 0x5b9a3f, 4).translate(Math.cos(i * 2) * 0.13, 0, Math.sin(i * 2) * 0.13),
        ),
      );
    for (let i = 0; i < d.r * 4; i++) {
      const a = r() * 6.283,
        k = d.r * (0.45 + 0.45 * r()),
        x = d.x + Math.cos(a) * k,
        z = d.z + Math.sin(a) * k;
      if (!naPista(x, z, 0.6)) poe(folha, { x, y, z, giro: r() * 6, escala: 0.7 + r() * 0.7 }, true);
    }
    for (let i = 0; i < 9; i++) {
      const a = r() * 6.283,
        x = d.x + Math.cos(a) * (d.r - 0.15),
        z = d.z + Math.sin(a) * (d.r - 0.15);
      if (!naPista(x, z, 0.8)) poe(junco, { x, y: y - 0.1, z, giro: a, escala: 0.8 + r() * 0.5 }, true);
    }
  }
  for (const d of do_('patos')) for (let i = 0; i < 3; i++) patos.push({ ...d, y: course.killY + 0.27, f: i * 0.55, k: i ? 0.62 : 1 });
  if (patos.length)
    viva(
      junta([
        pinta(new THREE.IcosahedronGeometry(0.2, 1).scale(0.8, 0.6, 1.25).translate(0, 0.07, 0), 0xfff6e0),
        bola(0.1, 0, 0.27, -0.2, 0xfff6e0),
        caixa(0.07, 0.03, 0.1, 0, 0.26, -0.32, 0xff9d2e),
        pinta(new THREE.ConeGeometry(0.07, 0.16, 4).rotateX(2.2).translate(0, 0.14, 0.26), 0xfff6e0),
      ]),
      patos.length,
      T =>
        patos.map(p => {
          const a = T * 0.35 - p.f;
          return {
            x: p.x + Math.cos(a) * p.raio,
            y: p.y + Math.sin(T * 2 + p.f * 5) * 0.015,
            z: p.z + Math.sin(a) * p.raio,
            giro: -a + Math.PI,
            escala: p.k,
          };
        }),
    );

  // ---------- marcos de cada buraco ----------
  const fumo = [];
  do_('casa').forEach((d, i) => {
    const giro = d.giro || 0;
    poe(casa([0xd9503f, 0x3f8fa8][(course.index + i) % 2]), { x: d.x, y: chao(d.x, d.z) - 0.05, z: d.z, giro });
    fumo.push([
      d.x + 0.55 * Math.cos(giro) + 0.1 * Math.sin(giro),
      chao(d.x, d.z) + 4.7,
      d.z - 0.55 * Math.sin(giro) + 0.1 * Math.cos(giro),
    ]);
  });
  if (fumo.length)
    viva(
      esfera(0.16, 0.85, 0xf4f4f0, 0, 1),
      fumo.length * 5,
      T =>
        fumo.flatMap(([x, y, z], k) =>
          [...Array(5)].map((_, i) => {
            const u = (T * 0.22 + i / 5 + k * 0.37) % 1;
            return {
              x: x + u * 0.7,
              y: y + u * 2.2,
              z: z - u * 0.25,
              giro: i,
              escala: Math.sin(Math.min(1, u * 1.15) * Math.PI) * (0.6 + u) + 0.001,
            };
          }),
        ),
      ctx.mat.pintado({ some: false, liso: true }),
    );
  for (const d of do_('cogumelao'))
    poe(cogumelo(d.cor ?? VERM, d.alto ?? 1.5, 9), { x: d.x, y: chao(d.x, d.z) - 0.1, z: d.z, giro: d.x, escala: d.t, rz: d.rz || 0 });
  for (const d of do_('letreiro'))
    poe(
      junta([
        caixa(0.12, 1.3, 0.12, 0, 0.6, 0, 0x6b4326),
        caixa(1.1, 0.42, 0.08, 0.1, 1.15, 0.05, TABUA),
        pinta(
          new THREE.CylinderGeometry(0.3, 0.3, 0.08, 3)
            .rotateX(Math.PI / 2)
            .rotateZ(-Math.PI / 2)
            .translate(0.72, 1.15, 0.05),
          TABUA,
        ),
        caixa(0.62, 0.06, 0.02, 0.05, 1.15, 0.1, CREME),
        cone(0.1, 0.2, 1.36, 0x51331d, 4),
      ]),
      { x: d.x, y: yChao - 0.02, z: d.z, giro: d.giro || 0 },
    );
  for (const d of do_('pilha')) {
    const t = pinta(new THREE.CylinderGeometry(0.3, 0.3, 2.4, 8).rotateZ(Math.PI / 2), 0x8a5a34),
      p = pinta(new THREE.CylinderGeometry(0.27, 0.27, 2.44, 8).rotateZ(Math.PI / 2), 0xe6bd88);
    const g = [];
    for (const [y, l] of [
      [0.3, [-0.6, 0, 0.6]],
      [0.82, [-0.3, 0.3]],
      [1.34, [0]],
    ])
      for (const z of l) g.push(t.clone().translate(0, y, z), p.clone().translate(0, y, z));
    poe(junta(g), { x: d.x, y: chao(d.x, d.z) - 0.04, z: d.z, giro: d.giro || 0 });
  }
  for (const d of do_('horta')) {
    const cenoura = junta([cone(0.09, 0.22, 0.02, 0xff8a2e, 6).rotateX(Math.PI), geo.capim(0x3f9a3f, 0x6fcb4f, 5, 0.42)]),
      terra = caixa(d.w, 0.16, 0.5, 0, 0.05, 0, 0x7a4f30);
    for (let i = 0; i < 3; i++) {
      const c = Math.cos(d.giro || 0),
        s = Math.sin(d.giro || 0),
        fx = d.x + s * i * 0.75,
        fz = d.z + c * i * 0.75;
      poe(terra, { x: fx, y: yChao, z: fz, giro: d.giro || 0 });
      for (let k = 0; k < d.w / 0.45; k++) {
        const u = -d.w / 2 + 0.25 + k * 0.45;
        poe(cenoura, { x: fx + c * u, y: yChao + 0.13, z: fz - s * u, giro: k * 2.1, escala: 0.8 + (k % 3) * 0.12 });
      }
    }
  }
  // ponte de tábuas: emendas, vigas e estacas fincadas no lago
  for (const d of do_('ponte')) {
    for (let k = 0; k <= d.L; k += 0.42) poe(caixa(d.w, 0.012, 0.035, 0, 0, 0, 0x7a4f2c), { x: d.x, y: 0.004, z: d.z - k });
    for (const s of [-1, 1]) {
      poe(caixa(0.12, 0.16, d.L + 0.3, 0, 0, 0, 0x8a5a34), { x: d.x + s * (d.w / 2 + 0.05), y: -0.12, z: d.z - d.L / 2 });
      for (let k = 0; k <= 3; k++)
        poe(cilindro(0.09, 0.11, 0.95, -0.42, 0x6b4326, 7), { x: d.x + s * (d.w / 2 + 0.1), y: 0, z: d.z - (d.L * k) / 3 });
    }
  }

  // ---------- peças do mundo ----------
  const tronquinho = (rr, w) => {
    const g = [pinta(new THREE.CylinderGeometry(rr, rr, w, 11), 0x9a6236)];
    for (const s of [-1, 1]) {
      g.push(
        cilindro(rr * 0.84, rr * 0.84, 0.03, (s * (w + 0.02)) / 2, 0xeac391, 11),
        cilindro(rr * 0.4, rr * 0.4, 0.035, (s * (w + 0.03)) / 2, 0xc98f55, 9),
      );
    }
    // cascas e um galho cortado: é por eles que se vê o tronco girar
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      g.push(caixa(0.05, w * (0.4 + 0.1 * (i % 4)), 0.12, rr, ((i % 3) - 1) * w * 0.18, 0, i % 2 ? 0x6b4326 : 0x7f5230).rotateY(a));
    }
    g.push(pinta(new THREE.CylinderGeometry(0.07, 0.09, 0.14, 6).rotateZ(-Math.PI / 2).translate(rr + 0.04, w * 0.22, 0), 0xeac391));
    return junta(g);
  };
  const ts = do_('tronco');
  if (ts.length)
    viva(
      tronquinho(ts[0].r, ts[0].w),
      ts.length,
      T =>
        ts.map(({ corpo: b }) => {
          const m = b.move(T);
          return b.on(T)
            ? { x: b.pos[0] + m.p[0], y: b.pos[1] + m.p[1], z: b.pos[2] + m.p[2], rx: m.rx, rz: Math.PI / 2 }
            : { y: -50, escala: 0.001 };
        }),
      undefined,
      true,
    );
  for (const d of do_('fosso')) {
    poe(caixa(d.w, 0.02, 0.62, 0, 0, 0, ESCURO), { x: d.x, y: d.y + 0.004, z: d.z });
    for (const s of [-1, 1]) poe(caixa(d.w, 0.05, 0.1, 0, 0, 0, TABUA2), { x: d.x, y: d.y, z: d.z + s * 0.35 });
  }
  for (const d of do_('toca')) {
    const cor = COR_TOCA[d.cor],
      aro = pinta(new THREE.TorusGeometry(0.42, 0.07, 6, 18).rotateX(Math.PI / 2), cor, 0),
      [x, y, z] = d.de;
    poe(junta([aro, cilindro(0.38, 0.38, 0.012, 0.006, 0x120b07, 18)]), { x, y: y + 0.012, z });
    const flamula = (h, k = 1) => [
      caixa(0.07, h, 0.07, 0, h / 2, 0, 0xfff1d6),
      pinta(
        new THREE.ConeGeometry(0.24 * k, 0.7 * k, 3)
          .scale(1, 1, 0.12)
          .rotateZ(-Math.PI / 2)
          .translate(0.38 * k, h - 0.26 * k, 0),
        cor,
        0,
      ),
    ];
    poe(junta(flamula(1.9, 1.25)), { x: d.mastro[0], y: yChao, z: d.mastro[1], giro: 0.3 });
    // saída: tronco oco com o aro da mesma cor
    const [px, py, pz] = d.para;
    poe(
      junta([
        pinta(new THREE.CylinderGeometry(0.46, 0.5, 1.1, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0.3, 0.6), CASCA),
        pinta(new THREE.CircleGeometry(0.4, 14).translate(0, 0.3, 0.16), 0x120b07),
        pinta(new THREE.TorusGeometry(0.42, 0.08, 6, 18).translate(0, 0.3, 0.06), cor, 0),
        bola(0.2, 0.34, 0.66, 0.6, 0x6fae4a, 0),
        flamula(0.75, 0.8).map(g => g.translate(0, 0.72, 0.75)),
      ]),
      { x: px, y: py, z: pz, giro: -d.rumo * GR },
    );
  }
  // cogumelos rebatedores: b.visKick vem do jogo quando a bola bate
  const reb = course.bodies.filter(b => b.look === 'bumper');
  if (reb.length) {
    for (const b of reb) b.visKick = 0;
    viva(
      junta([
        pinta(new THREE.CylinderGeometry(0.62, 0.78, 0.62, 12).translate(0, 0.31, 0), CREME),
        pinta(new THREE.CylinderGeometry(1.12, 0.62, 0.14, 16).translate(0, 0.62, 0), 0xe7cfa6),
        cupula(1.14, 0.66, 0.68, VERM, 16),
        pintas(1.14, 0.66, 0.68, 9),
      ]),
      reb.length,
      (T, dt) =>
        reb.map((b, i) => {
          b.visKick = Math.max(0, b.visKick - dt * 4);
          const k = b.visKick,
            w = Math.sin(k * 9) * k;
          return {
            x: b.pos[0],
            y: b.pos[1] - b.hh,
            z: b.pos[2],
            giro: i * 2,
            escala: [b.r * (1 + w * 0.22), b.r * (1 - w * 0.25), b.r * (1 + w * 0.22)],
          };
        }),
      undefined,
      true,
    );
  }
  // chapéus pula-pula: z.kick também vem do jogo
  const pula = course.zones.filter(z => z.type === 'spring');
  if (pula.length) {
    for (const z of pula) z.kick = 0;
    viva(
      junta([
        pinta(new THREE.CylinderGeometry(1.02, 0.9, 0.12, 18).translate(0, 0.02, 0), 0xe7cfa6),
        cupula(1, 0.34, 0.06, 0xffb02e, 18),
        pintas(1, 0.34, 0.06, 9, 0.15),
      ]),
      pula.length,
      (T, dt) =>
        pula.map(z => {
          z.kick = Math.max(0, z.kick - dt * 2.4);
          const k = z.kick,
            w = Math.sin(k * 10) * k,
            v = 1 + 0.05 * Math.sin(T * 3 + z.x);
          return { x: z.x, y: z.y, z: z.z, giro: z.x, escala: [z.r * (1 - w * 0.12), z.r * v * (1 + w * 0.9), z.r * (1 - w * 0.12)] };
        }),
      undefined,
      true,
    );
  }
  for (const d of do_('moinho')) {
    const w = d.w / 2 + 0.26,
      meio = (0.52 + d.w / 2) / 2 + 0.26 * 0.5,
      larg = d.w / 2 - 0.52,
      D = 1.1,
      g = [];
    for (const s of [-1, 1]) {
      g.push(
        caixa(larg + 0.24, 1.2, D, s * (meio + 0.1), 0.6, 0, 0xf3e2bf),
        caixa(larg + 0.3, 0.16, D + 0.08, s * (meio + 0.1), 0.02, 0, 0x8d8577),
      );
      g.push(caixa(0.12, 1.2, D + 0.06, s * 0.58, 0.6, 0, 0x8a5a34));
    }
    g.push(caixa(w * 2, 0.16, D + 0.12, 0, 1.24, 0, 0x8a5a34), caixa(1.04, 0.4, D, 0, 1, 0, 0xf3e2bf));
    g.push(pinta(new THREE.CylinderGeometry(0.66, 1.05, 1.9, 8).translate(0, 2.2, 0), 0xf3e2bf, 0.03));
    for (let i = 0; i < 8; i += 2)
      g.push(
        caixa(0.1, 1.95, 0.1, 0.79, 0, 0, 0x8a5a34)
          .rotateZ(0.2)
          .translate(0.07, 2.2, 0)
          .rotateY(i * (Math.PI / 4) + Math.PI / 8),
      );
    g.push(cone(1.05, 1.1, 3.65, 0xc9483a, 8), bola(0.1, 0, 4.25, 0, 0xffc83d, 0));
    g.push(caixa(0.4, 0.5, 0.1, 0, 2.95, 0.72, 0x6b4326), caixa(0.3, 0.4, 0.1, 0, 2.95, 0.74, 0xffe08a));
    ctx.malha(junta(g), null, d.x, d.y, d.z);
    const pas = [pinta(new THREE.CylinderGeometry(0.15, 0.15, 0.5, 10).rotateX(Math.PI / 2).translate(0, 0, -0.05), 0xffc83d)];
    for (let i = 0; i < 4; i++) {
      const p = [caixa(0.09, 2.05, 0.06, 0, 1.02, 0, 0x8a5a34), caixa(0.42, 1.5, 0.03, 0.02, 1.25, 0.03, i % 2 ? 0xfff6e4 : VERM)];
      for (let k = 0; k < 4; k++) p.push(caixa(0.44, 0.04, 0.07, 0.02, 0.6 + k * 0.44, 0.03, 0x8a5a34));
      pas.push(p.map(x => x.rotateZ((i * Math.PI) / 2)));
    }
    const o = ctx.malha(junta(pas), null, d.x, d.y + 2.15, d.z + D / 2 + 0.16);
    ctx.anima((dt, T) => (o.rotation.z = T * d.vel));
  }
  for (const d of do_('roda')) {
    // calha: os próprios corpos da física
    for (const b of d.corpos.filter(b => !b.move)) {
      const [x, y, z] = b.half.map(h => h * 2);
      perto.push(
        caixa(x, y, z, 0, 0, 0, x > 0.5 ? (perto.length % 2 ? TABUA : 0xbb8048) : TABUA2).applyMatrix4(
          matriz({ x: b.pos[0], y: b.pos[1], z: b.pos[2], rx: b.rx }),
        ),
      );
    }
    const g = [],
      meia = d.w / 2,
      lado = -(meia + 1.05), // a roda de fora mergulha no riacho e move a de dentro
      Rg = d.y + d.R - yAgua + 0.18,
      anel = (rr, x, cor) => pinta(new THREE.TorusGeometry(rr, 0.055, 5, 28).rotateY(Math.PI / 2).translate(x, 0, 0), cor);
    for (let i = 0; i < d.pas; i++) {
      const a = (i / d.pas) * Math.PI * 2,
        b = a - d.incl;
      g.push(
        caixa(d.w - 0.08, 0.07, d.c0 * 2, 0, 0, 0, i % 2 ? TABUA : 0xbb8048)
          .rotateX(b + Math.PI / 2)
          .translate(0, -Math.cos(a) * d.T + Math.cos(b) * d.c0, -Math.sin(a) * d.T + Math.sin(b) * d.c0),
      );
      for (const x of [-meia + 0.07, meia - 0.07])
        g.push(
          caixa(0.06, d.T, 0.08, 0, -d.T / 2, 0, 0x8a5a34)
            .rotateX(a)
            .translate(x, 0, 0),
        );
    }
    for (const x of [-meia + 0.07, meia - 0.07]) g.push(anel(d.T - 0.1, x, 0x8a5a34));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      g.push(caixa(0.9, 0.5, 0.06, lado, -Rg + 0.26, 0, i % 2 ? TABUA2 : 0x8a5a34).rotateX(a));
      for (const s of [-0.42, 0.42]) g.push(caixa(0.07, Rg - 0.2, 0.09, lado + s, -Rg / 2 + 0.1, 0, TABUA2).rotateX(a));
    }
    for (const s of [-0.42, 0.42]) g.push(anel(Rg - 0.12, lado + s, 0x7a4a2a), anel(Rg * 0.55, lado + s, 0x7a4a2a));
    g.push(pinta(new THREE.CylinderGeometry(0.11, 0.11, meia * 2 + 2.6, 8).rotateZ(Math.PI / 2).translate(-0.65, 0, 0), 0x5b4a3a));
    const o = ctx.malha(junta(g), null, d.x, d.y + d.R, d.z);
    ctx.anima((dt, T) => (o.rotation.x = T * d.vel));
    // cavaletes do eixo
    for (const x of [lado - 0.72, meia + 0.42])
      for (const s of [-1, 1])
        poe(caixa(0.14, Rg + 0.35, 0.14, 0, 0, 0, 0x6b4326), { x: d.x + x, y: (yChao + d.y + d.R) / 2, z: d.z + s * 0.42, rx: s * 0.36 });
    ctx.espuma([{ x: d.x + lado, z: d.z, r: 0.75 }], yAgua + 0.02);
  }
  for (const d of do_('arvore')) ancestral(d);
  function ancestral(d) {
    const g = [],
      N = 28,
      cor = [new THREE.Color(0x8a5a36), new THREE.Color(0x6b4228)],
      topo = 9.5,
      // tronco torcido, com raízes que abrem embaixo; duas bocas: a do chão, ao sul, e a de cima, ao norte
      raio = (a, y) => {
        const k = Math.max(0, 1 - y / 2.2);
        return (
          d.r * (0.62 + 0.38 * Math.max(0, 1 - y / 5)) * (1 + 0.07 * Math.sin(a * 5 + y * 0.5) + 0.05 * Math.sin(a * 9 - y * 0.8)) +
          k * k * 0.45 * (0.5 + 0.5 * Math.sin(a * 6))
        );
      },
      boca = (a, y) => {
        // a medido do sul (+z)
        const s = Math.sin(a) * d.r;
        return (
          (Math.cos(a) > 0
            ? (s / 1.0) ** 2 + (Math.max(0, y - d.y) / 1.55) ** 2
            : (s / 1.0) ** 2 + (Math.max(0, y - d.y - d.alto) / 1.5) ** 2) < 1
        );
      },
      casco = (y0, y1, n) => {
        const pos = [],
          col = [],
          V = (a, y) => {
            const t = a + y * 0.03,
              rr = raio(a, y);
            return [Math.sin(t) * rr, y, Math.cos(t) * rr];
          };
        for (let j = 0; j < n; j++)
          for (let i = 0; i < N; i++) {
            const a0 = (i / N) * Math.PI * 2,
              a1 = ((i + 1) / N) * Math.PI * 2,
              ya = y0 + ((y1 - y0) * j) / n,
              yb = y0 + ((y1 - y0) * (j + 1)) / n,
              am = (a0 + a1) / 2;
            if (boca(am, (ya + yb) / 2)) continue;
            const [A, B, C, D] = [V(a0, ya), V(a1, ya), V(a1, yb), V(a0, yb)];
            pos.push(...A, ...B, ...C, ...A, ...C, ...D);
            const c = cor[(i + (j >> 2)) % 2].clone().multiplyScalar(0.9 + 0.25 * r());
            for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
          }
        const b = new THREE.BufferGeometry();
        b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        b.computeVertexNormals();
        b.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        return b;
      };
    // parte de baixo separada: fica translúcida quando a bola passa por dentro
    const m = ctx.mat.pintado({ dupla: true, some: false }),
      baixo = ctx.malha(casco(yChao - 0.3, 4.2, 12), m, d.x, 0, d.z);
    m.transparent = true;
    ctx.anima(dt => {
      const b = course.viewer?.ball?.p,
        dentro = b && Math.hypot(b[0] - d.x, b[2] - d.z) < d.r + 0.5;
      m.opacity += ((dentro ? 0.22 : 1) - m.opacity) * Math.min(1, dt * 7);
      baixo.castShadow = m.opacity > 0.6;
    });
    g.push(casco(4.2, topo, 8));
    // raízes
    for (const a of [0.75, 1.35, 1.95, 2.45, 3.85, 4.4, 4.95, 5.5])
      g.push(
        pinta(
          new THREE.ConeGeometry(0.34, 2, 5)
            .rotateX(Math.PI / 2 + 0.22)
            .translate(0, yChao + 0.35, d.r + 0.55)
            .rotateY(a),
          0x744a2c,
        ),
      );
    // galhos e copa, abertos para os lados e para o fundo: a pista continua à vista
    const galho = (a, y, L, sobe, k = 0.42) => {
      const x = Math.sin(a) * L,
        z = Math.cos(a) * L,
        h = new THREE.CylinderGeometry(k * 0.45, k, Math.hypot(L, sobe), 6);
      h.translate(0, Math.hypot(L, sobe) / 2, 0)
        .rotateX(Math.atan2(L, sobe))
        .rotateY(a)
        .translate(0, y, 0);
      g.push(pinta(h, 0x7a4e2f));
      return [x, y + sobe, z];
    };
    const copa = [];
    for (const [a, y, L, s, k] of [
      [2.2, 7.6, 4.6, 2.6, 2.3],
      [3.2, 8.4, 4.4, 3.4, 2.7],
      [4.2, 7.4, 4.8, 2.4, 2.3],
      [1.2, 8.3, 4.6, 3, 2],
      [5.2, 8.5, 4.4, 3.2, 2],
      [0.1, 9, 1.5, 3.4, 2.4],
    ]) {
      const [x, yy, z] = galho(a, y, L, s);
      copa.push([x, yy + 0.4, z, k], [x * 1.25 + 0.6, yy - 0.3, z * 1.2, k * 0.66], [x * 0.75 - 0.5, yy + 1.2, z * 0.8 + 0.4, k * 0.7]);
    }
    copa.forEach(([x, y, z, k], i) =>
      g.push(
        pinta(new THREE.IcosahedronGeometry(k, 1).scale(1, 0.72, 1).translate(x, y, z), [0x4f9e3e, 0x66b548, 0x3f8c3c][i % 3], 0.02, y),
      ),
    );
    // portais das bocas, janelinhas e luzes penduradas
    for (const [s, y] of [
      [1, d.y],
      [-1, d.y + d.alto],
    ]) {
      for (let i = 0; i <= 8; i++) {
        const t = (i / 8) * Math.PI;
        g.push(
          caixa(0.24, 0.44, 0.3, 0, 0, 0, i % 2 ? 0xc98f55 : 0xb0763f)
            .rotateZ(t + Math.PI)
            .translate(Math.cos(t) * 1.02, y + Math.sin(t) * 1.5 + 0.02, s * (raio(s > 0 ? 0 : Math.PI, y + 0.9) + 0.02)),
        );
      }
    }
    for (const [a, y] of [
      [0.35, 4.9],
      [-0.5, 5.6],
      [1.3, 5.2],
      [2.4, 4.7],
      [4, 5.3],
    ]) {
      const rr = raio(a, y);
      g.push(
        junta([
          caixa(0.62, 0.8, 0.16, 0, 0, 0, 0x5b3a22),
          caixa(0.44, 0.6, 0.2, 0, 0, 0, 0xffdf80),
          caixa(0.05, 0.6, 0.22, 0, 0, 0, 0x5b3a22),
        ])
          .rotateY(a + y * 0.03)
          .translate(Math.sin(a + y * 0.03) * rr, y, Math.cos(a + y * 0.03) * rr),
      );
    }
    for (const [a, l] of [
      [2.2, 3.6],
      [4.2, 3.6],
      [1.2, 3.4],
      [5.2, 3.4],
    ])
      for (const f of [0.62, 0.95]) {
        const x = Math.sin(a) * 4.6 * f,
          z = Math.cos(a) * 4.6 * f,
          y = 8.6 + f * 1.3;
        g.push(
          caixa(0.025, l * f, 0.025, x, y - (l * f) / 2, z, 0x51331d),
          caixa(0.24, 0.32, 0.24, x, y - l * f, z, 0xffd76a),
          caixa(0.3, 0.07, 0.3, x, y - l * f + 0.18, z, 0x51331d),
        );
      }
    const o = ctx.malha(junta(g), null, d.x, 0, d.z);
    o.castShadow = q > 0;
    // cogumelos-prateleira no tronco
    for (const [a, y, k] of [
      [1.1, 3.2, 0.5],
      [1.3, 3.8, 0.38],
      [-1.2, 3.4, 0.46],
      [2.2, 3, 0.42],
    ])
      perto.push(
        junta([
          cupula(k, k * 0.35, 0, 0xe79a4e, 9),
          pinta(new THREE.CylinderGeometry(k, k * 0.4, 0.08, 9).translate(0, -0.04, 0), CREME),
        ]).translate(d.x + Math.sin(a) * (raio(a, y) + 0.12), y, d.z + Math.cos(a) * (raio(a, y) + 0.12)),
      );
  }

  // as colunas que o jogo cria uma a uma viram uma malha só (duas chamadas em vez de duas por coluna)
  const cols = ctx.grupo.children.filter(
    o => o.geometry?.type === 'CylinderGeometry' && ctx.colunas.some(k => k.x === o.position.x && k.z === o.position.z),
  );
  for (const o of cols) {
    const h = o.geometry.parameters.height;
    ctx.grupo.remove(o);
    perto.push(
      pinta(new THREE.CylinderGeometry(0.17, 0.22, h, 7).translate(o.position.x, o.position.y, o.position.z), 0x7a4e2f),
      caixa(0.62, 0.14, 0.62, o.position.x, o.position.y + h / 2 - 0.05, o.position.z, 0x6b4326),
    );
    o.geometry.dispose();
  }

  // ---------- bichos ----------
  // coelhos: param, olham e dão pulinhos em volta de um ponto
  const tocaDeles = ctx.sorteia(q ? 4 : 3, { min: 1.8, alcance: 6, escala: [0.9, 1.3], afunda: 0 }).filter(p => ctx.dist(p.x, p.z) < 9);
  if (tocaDeles.length)
    viva(coelho(0xc9a27c), tocaDeles.length, T =>
      tocaDeles.map((p, i) => {
        const u = T * 0.23 + i * 0.37,
          n = Math.floor(u),
          f = Math.min(1, (u - n) * 3.2), // três pulos e descansa
          a = n * 1.9 + i + f * 1.9,
          y = f < 1 ? Math.abs(Math.sin(f * Math.PI * 3)) * 0.16 : 0;
        return { x: p.x + Math.cos(a) * 0.55, y: p.y + y, z: p.z + Math.sin(a) * 0.55, giro: -a + Math.PI, escala: p.escala[0] };
      }),
    );
  // asas: um V que abre e fecha. Bando ao longe, borboletas perto
  {
    const g = new THREE.BufferGeometry(),
      asa = [0, 0, -0.18, 0.5, 0.3, -0.05, 0, 0, 0.16, 0, 0, -0.18, 0, 0, 0.16, -0.5, 0.3, -0.05];
    g.setAttribute('position', new THREE.Float32BufferAttribute(asa, 3));
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        asa.map((_, i) => (i % 3 === 1 ? 1 : 0)),
        3,
      ),
    );
    const av = q ? 9 : 6,
      bo = q ? 7 : 4,
      casas = ctx.sorteia(bo, { min: 0.8, alcance: 6 }),
      C = ctx.centro,
      o = viva(
        g,
        av + casas.length,
        T => {
          const l = [];
          for (let i = 0; i < av; i++) {
            const lado = i % 2 ? 1 : -1,
              f = Math.ceil(i / 2),
              a = T * 0.055 + 0.9 - f * 0.035;
            l.push({
              x: C.x + Math.cos(a) * (46 + lado * f * 1.5),
              y: 15 + Math.sin(T * 0.4 + f) * 0.6,
              z: C.z + Math.sin(a) * (46 + lado * f * 1.5),
              giro: -a + Math.PI,
              escala: [2.3, 2.4 * Math.sin(T * 5.5 + i * 0.8), 2.3],
            });
          }
          casas.forEach((p, i) => {
            const a = T * (0.5 + 0.1 * (i % 3)) + i * 2;
            l.push({
              x: p.x + Math.cos(a) * 0.9 + Math.sin(a * 2.7) * 0.25,
              y: p.y + 0.75 + Math.sin(T * 1.7 + i) * 0.3,
              z: p.z + Math.sin(a) * 0.9,
              giro: -a + Math.PI,
              escala: [0.3, 0.55 * Math.sin(T * 11 + i * 2) + 0.05, 0.42],
            });
          });
          return l;
        },
        new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }),
      ),
      cor = new THREE.Color();
    for (let i = 0; i < av + casas.length; i++) o.setColorAt(i, cor.set(i < av ? 0x3d5468 : [0xffc23d, 0xff8fb0, 0x8fc7ff][i % 3]));
  }
  // feixes de sol entre as copas
  if (q) {
    const [sx, sy, sz] = look.sol.dir,
      tex = ctx.canvasTex(64, 64, (g, W, H) => {
        const a = g.createLinearGradient(0, 0, W, 0);
        a.addColorStop(0, 'rgba(255,255,255,0)');
        a.addColorStop(0.5, 'rgba(255,255,255,1)');
        a.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = a;
        g.fillRect(0, 0, W, H);
        const b = g.createLinearGradient(0, 0, 0, H);
        b.addColorStop(0, 'rgba(0,0,0,1)');
        b.addColorStop(0.45, 'rgba(0,0,0,0)');
        b.addColorStop(1, 'rgba(0,0,0,1)');
        g.fillStyle = b;
        g.fillRect(0, 0, W, H);
      }),
      m = new THREE.MeshBasicMaterial({
        map: tex,
        color: 0xffedb0,
        transparent: true,
        opacity: 0.13,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      }),
      l = ctx.sorteia(6, { min: 3.5, alcance: 14, y: yChao }),
      o = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m, Math.max(1, l.length)),
      dir = new THREE.Vector3(sx, sy, sz).normalize(),
      qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    l.forEach((p, i) => o.setMatrixAt(i, M4.compose(P.set(p.x, p.y - 1, p.z), qq, S.set(1.6 + (i % 3) * 0.8, 15, 1))));
    o.count = l.length;
    o.renderOrder = 5;
    o.frustumCulled = false;
    ctx.grupo.add(o);
    ctx.anima((dt, T) => (m.opacity = 0.11 + 0.03 * Math.sin(T * 0.6)));
  }
  // pólen e vaga-lumes que ainda não foram dormir
  ctx.ar({ n: 46, cor: [0xfff6c8, 0xffffff], tam: [0.012, 0.03], vel: [0.25, 0.05, 0.1], ondula: 0.9, opaco: 0.7 });
  ctx.ar({
    n: 44,
    cor: [0xffe36b, 0xd8ff7a],
    tam: [0.03, 0.06],
    vel: [0.06, 0.03, 0.04],
    ondula: 1.4,
    caixa: [22, 5, 22],
    opaco: 0.95,
    pisca: 1,
    soma: true,
  });

  const mat = ctx.mat.pintado();
  if (miudo.length) ctx.malha(junta(miudo), mat, 0, 0, 0, { sombra: false });
  if (perto.length) ctx.malha(junta(perto), mat);
  if (longe.length) ctx.malha(junta(longe), mat, 0, 0, 0, { sombra: false });
}
