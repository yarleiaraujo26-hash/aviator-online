// Cânion Vermelho: fim de tarde quente, sombra arroxeada, arenito em camadas e uma mina abandonada.
// Enfeites que os buracos pedem em c.decor (ver mundos/canion.js):
//   paredao {x, z, hx, hz, y, redondo}  rocha que sustenta um platô até a altura y
//   mina {x, y, z, h, w}                pórtico de madeira com lampiões, atravessado pela pista no rumo h
//   corda {x, y, z, L, w, f}            cordas da ponte: começa em z, anda L para -z e cede f no meio
//   aro {x, y, z, r, cor}               anel pintado em volta de um poço
//   rio {x, z, hx, hz}                  água rasa no fundo do cânion
//   fenda {x, z, hx, hz}                rachadura funda sob um salto
//   torre {x, y, z}                     torre de poço com roda girando
//   trilho {lado: 'n' | 'o' | 'l', folga, alt}   por onde passa o vagonete (padrão: atrás do buraco)
const suave = x => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));

// Paredões em degraus fechando o cânion ao longe; perto da pista, só dunas baixas
const relevo = (x, z, d) => {
  if (d < 5) return 0;
  const a = Math.atan2(z, x),
    e = d - 25 - 5 * Math.sin(a * 3 + 1) - 3 * Math.sin(a * 7 + 2) - 1.5 * Math.sin(a * 13),
    duna = suave((d - 8) / 11) * (0.7 + 0.7 * Math.sin(x * 0.17 + 1.3) * Math.cos(z * 0.13));
  return duna + 4.2 * suave(e / 3) + 3.6 * suave((e - 7) / 3) + 4.5 * suave((e - 15) / 4) + suave((e - 2) / 20) * Math.sin(x * 0.4) * 0.6;
};
export const look = {
  g1: 0xa2dd5e,
  g2: 0x7cc046,
  wall: 0xe9b56c,
  skirt: 0xa3512c,
  land: 0xeda067,
  land2: 0xc9673c,
  top: 0x3f7fd8,
  hor: 0xffd9a6,
  water: 0x3aa7c9,
  areia: 0xf9dfa0,
  margem: 0xb9673c,
  pedra: 0xc98a62,
  solo: 'areia',
  relevo,
  exposicao: 1.1,
  sol: { dir: [16, 15, 8], cor: 0xffdcae, int: 3.5 },
  amb: { cor: 0xc4c4ff, chao: 0xe0a070, int: 1.6 },
  contorno: { cor: 0xffb060, int: 0.55 },
  nevoa: { de: 40, ate: 170, dens: 0.3, alt: 5, sol: 0.9, cor: 0xffd2a0, brilho: 0xffc070 },
  nuvem: { cor: 0xffeedd, quanto: 0.35 },
  mureta: { tipo: 'pedra', cor: 0xdda05e, cor2: 0xf3cc8c, rugo: 0.92, relevo: 1.6, sem: 3 },
  efeito: { piso: 'grama', fora: 'areia', roda: true },
};

const [CACTO, CACTO2] = [0x5fa04c, 0x4a8a42],
  [TABUA, TABUA2, VIGA] = [0xb98250, 0x9a6638, 0x74492a],
  [FERRO, OURO, CORDA] = [0x5a5560, 0xffc53a, 0xe2c08a],
  CAMADAS = [0xb4532f, 0xd97a45, 0xf0b47c, 0xc7623a, 0xa94c2e, 0xe39a62, 0xc05a34];

export function montar(ctx) {
  const { junta, pinta, cilindro, caixa, bola, cone } = ctx.geo,
    { THREE: T, course: C, q, r, limites: B, centro, altura, dist } = ctx,
    V = (x, y, z) => new T.Vector3(x, y, z),
    pedidos = t => C.decor.filter(d => d.type === t),
    cor = new T.Color(),
    cor2 = new T.Color();
  // lugares ocupados pelos marcos: `livre` respeita o que está em course.decor com raio
  C.decor = C.decor.filter(d => d.type !== 'ocupado');
  const ocupa = (x, z, raio) => C.decor.push({ type: 'ocupado', x, z, r: raio });
  // `dist` mede até a borda: o miolo dos platôs largos também precisa ficar vazio
  for (const k of C.grid.keys()) {
    const [x, z] = [Math.floor(k / 1024) - 511.5, (k % 1024) - 511.5];
    if (dist(x, z) > 1.2) ocupa(x, z, 0.3);
  }
  // tudo que não se mexe vai para uma malha só
  const fixo = [],
    poe = (g, { x = 0, y = 0, z = 0, giro = 0, escala = 1 } = {}) => {
      const m = new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), giro),
        Array.isArray(escala) ? new T.Vector3(...escala) : new T.Vector3(escala, escala, escala),
      );
      fixo.push((Array.isArray(g) ? junta(g) : g.clone()).applyMatrix4(m));
    };

  // ---------- ferramentas ----------
  // camadas de arenito: a cor depende da altura (em unidades do objeto já no tamanho final)
  const estratos = (g, { passo = 0.8, base = 0, topo = 1e9, corTopo = look.land } = {}) => {
    g = g.index ? g.toNonIndexed() : g;
    const p = g.attributes.position,
      k = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 6) {
      // uma cor por face de quatro lados (dois triângulos seguidos): as faixas ficam nítidas
      const n6 = Math.min(6, p.count - i);
      let y = 0,
        mi = 1e9;
      for (let j = i; j < i + n6; j++) {
        y += p.getY(j) / n6;
        mi = Math.min(mi, p.getY(j));
      }
      const plana = mi > topo - 0.02,
        u = (y - base) / passo + 40,
        n = Math.floor(u);
      cor.set(plana ? corTopo : CAMADAS[(n * 3) % CAMADAS.length]);
      if (!plana) cor.lerp(cor2.set(CAMADAS[(n * 3 + 3) % CAMADAS.length]), 0.25 * (u - n));
      for (let j = 0; j < n6; j++) k.set([cor.r, cor.g, cor.b], (i + j) * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(k, 3));
    g.deleteAttribute('uv');
    g.computeVertexNormals();
    return g;
  };
  // sólido de revolução com contorno irregular; perfil: [[raio, altura]...] de baixo para cima
  const rocha = (perfil, lados, irr, fora = () => 1) => {
    const pos = [],
      P = (i, k) => {
        const a = ((i % lados) / lados) * Math.PI * 2,
          s = Math.sin((i % lados) * 12.9898 + 4.1) * 43758.5453,
          t = Math.sin((i % lados) * 78.233 + k * 37.7) * 12543.123,
          f = 1 + irr * ((s - Math.floor(s)) * 1.4 - 0.7 + (t - Math.floor(t)) * 0.6 - 0.3),
          R = perfil[k][0] * f * fora(a);
        return [Math.cos(a) * R, perfil[k][1], Math.sin(a) * R];
      };
    for (let k = 0; k < perfil.length - 1; k++)
      for (let i = 0; i < lados; i++) {
        const [a, b, c, d] = [P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)];
        pos.push(...a, ...d, ...c, ...a, ...c, ...b);
      }
    const n = perfil.length - 1;
    for (let i = 0; i < lados; i++) pos.push(0, perfil[n][1], 0, ...P(i + 1, n), ...P(i, n));
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    return g;
  };
  // viga entre dois pontos
  const viga = (a, b, e, c, e2 = e) => {
    const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      L = d.length(),
      m = new T.Matrix4().lookAt(V(0, 0, 0), d, Math.abs(d.y) > L * 0.99 ? V(1, 0, 0) : V(0, 1, 0));
    return pinta(new T.BoxGeometry(e, e2, L).applyMatrix4(m).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c, 0);
  };
  const roda = (R, esp, larg, c, raios = 4, cr = c) => [
    pinta(new T.TorusGeometry(R, esp, 5, 14).scale(1, 1, larg), c, 0),
    ...[...Array(raios)].map((_, i) => pinta(new T.BoxGeometry(R * 2, esp * 1.1, esp).rotateZ((i / raios) * Math.PI), cr, 0)),
  ];
  // procura um lugar livre em volta da pista; prefere o lado de lá, que a câmera vê da saída
  const vaga = (min, max, folga, alvo = [centro.x, B.z0 + (B.z1 - B.z0) * 0.35]) => {
    let m = null,
      nota = 1e9;
    for (let k = 0; k < 260; k++) {
      const x = B.x0 - max + r() * (B.x1 - B.x0 + 2 * max),
        z = B.z0 - max + r() * (B.z1 - B.z0 + 2 * max),
        d = dist(x, z);
      if (
        d < min ||
        d > max ||
        !ctx.livre(x, z, min) ||
        C.decor.some(o => o.type === 'ocupado' && Math.hypot(o.x - x, o.z - z) < o.r + folga)
      )
        continue;
      const n = Math.hypot(x - alvo[0], z - alvo[1]) + (z > B.z1 - 1 ? 40 : 0) + r() * 6;
      if (n < nota) [nota, m] = [n, { x, z }];
    }
    if (m) ocupa(m.x, m.z, folga);
    return m;
  };

  // ---------- platôs, rio, poços e pórticos pedidos pelo buraco ----------
  const paredoes = pedidos('paredao').map(d => {
    const topo = d.y - 0.62,
      n = d.redondo ? 26 : 34,
      e = d.redondo ? 2 : 7,
      fora = a => (Math.abs(Math.cos(a) / d.hx) ** e + Math.abs(Math.sin(a) / d.hz) ** e) ** (-1 / e);
    return { d, topo, n, fora };
  });
  fixo.push(
    ...paredoes.map(({ d, topo, n, fora }) => {
      const b = C.killY - 0.3,
        h = topo - b,
        m = Math.max(2, Math.round(h / 0.6)),
        perfil = [];
      for (let k = 0; k <= m; k++) {
        const u = k / m,
          y = b + h * u;
        perfil.push([1 + 0.16 * (1 - u) + (k % 2 ? 0.035 : 0), y]);
      }
      perfil.push([0.97, topo + 0.001]);
      for (let x = -d.hx; x <= d.hx; x += 2) for (let z = -d.hz; z <= d.hz; z += 2) ocupa(d.x + x, d.z + z, 1);
      return estratos(rocha(perfil, n, 0.05, fora), { passo: h / m, base: b, topo, corTopo: look.land }).translate(d.x, 0, d.z);
    }),
  );
  // desenhos rentes ao chão: não somem perto da câmera
  const chato = [];
  // faixa de margens sinuosas ao longo de x; afina nas pontas
  const faixa = (d, larg, y, c) => {
    const pos = [],
      uv = [],
      n = 40,
      P = (i, l) => {
        const x = d.x + d.hx * ((2 * i) / n - 1),
          m = d.z + Math.sin(x * 0.33) * 0.55 + Math.sin(x * 0.9 + 1) * 0.16;
        return [x, y, m + l * (larg + Math.sin(x * 0.7 + l * 2) * 0.28) * Math.min(1, 6 * (1 - Math.abs((2 * i) / n - 1)))];
      };
    for (let i = 0; i < n; i++)
      for (const [a, l] of [
        [i, -1],
        [i, 1],
        [i + 1, 1],
        [i, -1],
        [i + 1, 1],
        [i + 1, -1],
      ]) {
        pos.push(...P(a, l));
        uv.push(0.5, (l + 1) / 2);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return c === undefined ? g : pinta(g, c, 0);
  };
  for (const d of pedidos('rio')) {
    chato.push(faixa(d, d.hz + 0.5, ctx.yChao + 0.05, 0xa65a38));
    ctx.malha(faixa(d, d.hz, ctx.yChao + 0.09), ctx.mat.agua({ forma: 'caixa', hx: 9, hz: d.hz, fluxo: [1.1, 0] }), 0, 0, 0, {
      sombra: false,
    });
    for (let x = -d.hx; x <= d.hx; x += 1.5) ocupa(d.x + x, d.z, d.hz + 0.2);
  }
  for (const d of pedidos('fenda')) {
    // bordas cada vez mais escuras fingem profundidade: o terreno é plano ali
    [0xd98a58, 0x9c4a2c, 0x6a2a1e, 0x3d1618, 0x1f0b12].forEach((c, i) =>
      chato.push(faixa(d, d.hz * (1.3 - 0.2 * i), ctx.yChao + 0.03 + i * 0.012, c)),
    );
    for (let x = -d.hx; x <= d.hx; x += 1.5) ocupa(d.x + x, d.z, d.hz);
  }
  for (const d of pedidos('aro'))
    chato.push(pinta(new T.RingGeometry(d.r + 0.03, d.r + 0.2, 36).rotateX(-Math.PI / 2).translate(d.x, d.y + 0.012, d.z), d.cor, 0));
  if (chato.length) ctx.malha(junta(chato), ctx.mat.pintado({ some: false, liso: true }), 0, 0, 0, { sombra: false });

  const luzes = [],
    pisa = [];
  // pórtico de mina: dois esteios, travessa, mãos-francesas e lampiões
  for (const d of pedidos('mina')) {
    const a = (-d.h * Math.PI) / 180,
      w = d.w / 2 + 0.42,
      alt = d.alt ?? 1.75,
      m = new T.Matrix4().makeRotationY(a).setPosition(d.x, d.y, d.z),
      p = [
        ...[-1, 1].flatMap(s => [
          viga([s * (w + 0.08), -0.6, 0], [s * w, alt, 0], 0.26, TABUA2),
          viga([s * w, alt - 0.55, 0], [s * (w - 0.5), alt - 0.02, 0], 0.13, VIGA),
        ]),
        viga([-w - 0.35, alt + 0.1, 0], [w + 0.35, alt + 0.1, 0], 0.28, TABUA),
      ];
    if (d.placa)
      p.push(
        caixa(1.5, 0.42, 0.08, 0, alt + 0.48, 0.12, TABUA),
        viga([-0.5, alt + 0.4, 0.18], [0.5, alt + 0.56, 0.18], 0.07, OURO),
        viga([-0.5, alt + 0.56, 0.18], [0.5, alt + 0.4, 0.18], 0.07, OURO),
      );
    fixo.push(...p.map(g => g.applyMatrix4(m)));
    for (const s of [-1, 1]) luzes.push(V(s * (w - 0.02), alt - 0.32, 0.26).applyMatrix4(m));
  }
  // cordas da ponte pênsil
  for (const d of pedidos('corda')) {
    const cede = u => -d.f * (u < 0.5 ? suave(u * 2) : suave(2 - u * 2)),
      g = [];
    for (const s of [-1, 1]) {
      const x = d.x + s * (d.w / 2 + 0.1);
      for (const z of [d.z + 0.15, d.z - d.L - 0.15]) g.push(viga([x + s * 0.1, d.y - 0.7, z], [x + s * 0.1, d.y + 1.05, z], 0.17, TABUA2));
      const n = 12;
      for (let i = 0; i < n; i++) {
        const P = (k, h) => [x, d.y + cede(k / n) + h, d.z - (d.L * k) / n],
          mao = k => 0.95 - 0.45 * Math.sin((k / n) * Math.PI);
        g.push(viga(P(i, mao(i)), P(i + 1, mao(i + 1)), 0.05, CORDA));
        if (i) g.push(viga(P(i, -0.02), P(i, mao(i)), 0.035, CORDA));
        for (const k of [i + 0.25, i + 0.75])
          if (s > 0) g.push(caixa(d.w + 0.24, 0.07, 0.2, d.x, d.y + cede(k / n) - 0.06, d.z - (d.L * k) / n, k % 1 < 0.5 ? TABUA2 : VIGA));
      }
    }
    fixo.push(...g);
  }

  // ---------- trilho em viaduto, com vagonetes que passam ----------
  {
    const p = pedidos('trilho')[0] || {},
      lado = p.lado || 'n',
      f = p.folga ?? 5.5,
      yT = p.y ?? ctx.yChao + (p.alt ?? 1.9),
      M = 33,
      norte = lado === 'n',
      s = lado === 'l' ? 1 : -1,
      // u em unidades ao longo da linha; curva suave que se afasta da pista nas pontas
      em = u => {
        const k = 3.5 * (u / M) ** 2;
        return norte ? [centro.x + u, B.z0 - f - k] : [(s > 0 ? B.x1 : B.x0) + s * (f + k), centro.z - u];
      },
      rumo = u => {
        const [a, b] = [em(u - 0.1), em(u + 0.1)];
        return Math.atan2(b[0] - a[0], b[1] - a[1]);
      },
      dorm = [],
      cav = [],
      tr = [];
    for (let u = -M; u <= M; u += 0.9) dorm.push({ x: em(u)[0], z: em(u)[1], y: yT, giro: rumo(u) });
    for (let u = -M + 1.5; u <= M; u += 3) {
      const [x, z] = em(u),
        h = yT - altura(x, z);
      ocupa(x, z, 0.9);
      if (h > 0.5) cav.push({ x, z, y: yT, giro: rumo(u), escala: [1, h + 0.3, 1] });
    }
    for (let i = 0; i < 16; i++) {
      const u0 = -M + (i * M) / 8,
        u1 = u0 + M / 8;
      for (const k of [-0.36, 0.36]) {
        const P = u => {
          const [x, z] = em(u),
            a = rumo(u);
          return [x + Math.cos(a) * k, yT + 0.09, z - Math.sin(a) * k];
        };
        tr.push(viga(P(u0), P(u1), 0.07, 0x8a8088, 0.1));
        tr.push(viga([P(u0)[0], yT - 0.17, P(u0)[2]], [P(u1)[0], yT - 0.17, P(u1)[2]], 0.14, VIGA, 0.24));
      }
    }
    fixo.push(...tr);
    const dormente = caixa(1.15, 0.09, 0.24, 0, 0, 0, TABUA2);
    for (const d of dorm) poe(dormente, d);
    // cavalete unitário: 1 de altura, esticado até o chão
    const cavalete = junta([
      viga([-0.36, 0, 0], [-0.8, -1, 0], 0.16, TABUA2),
      viga([0.36, 0, 0], [0.8, -1, 0], 0.16, TABUA2),
      viga([-0.62, -0.55, 0], [0.62, -0.55, 0], 0.1, VIGA),
      viga([-0.42, -0.12, 0.05], [0.7, -0.9, 0.05], 0.08, TABUA),
      viga([0.42, -0.12, -0.05], [-0.7, -0.9, -0.05], 0.08, TABUA),
    ]);
    for (const p of cav) poe(cavalete, p);
    // bocas de mina nas duas pontas do trilho
    const ue = 27;
    const boca = junta([
      estratos(
        rocha(
          [
            [4.4, -4],
            [4.0, -1],
            [3.6, 0.6],
            [3.7, 1.6],
            [2.9, 3.0],
            [2.6, 4.2],
            [1.6, 5],
          ],
          11,
          0.22,
        ),
        { passo: 0.9, topo: 5 },
      ).translate(0, 0, -3.6),
      caixa(1.7, 2, 0.3, 0, 0.75, -0.15, 0x1d1014),
      viga([-0.95, -1.5, 0.1], [-0.85, 1.75, 0.1], 0.26, TABUA),
      viga([0.95, -1.5, 0.1], [0.85, 1.75, 0.1], 0.26, TABUA),
      viga([-1.25, 1.85, 0.1], [1.25, 1.85, 0.1], 0.28, TABUA),
    ]);
    for (const k of [-1, 1]) {
      const [x, z] = em(k * ue);
      ocupa(x, z, 4);
      poe(boca, { x, z, y: yT, giro: rumo(k * ue) + (k > 0 ? Math.PI : 0) });
    }
    const vag = z => [
      pinta(
        new T.CylinderGeometry(0.72, 0.5, 0.62, 4, 1)
          .rotateY(Math.PI / 4)
          .scale(0.86, 1, 1.15)
          .translate(0, 0.68, z),
        0x7d5a4a,
      ),
      caixa(0.98, 0.09, 1.3, 0, 1.0, z, FERRO),
      caixa(0.5, 0.12, 1.5, 0, 0.32, z, FERRO),
      ...[-1, 1].flatMap(a =>
        [-1, 1].map(b =>
          pinta(new T.CylinderGeometry(0.17, 0.17, 0.08, 10).rotateZ(Math.PI / 2).translate(a * 0.36, 0.3, z + b * 0.38), 0x2f2b33),
        ),
      ),
      ...[...Array(7)].map((_, i) =>
        bola(0.24, Math.sin(i * 2.4) * 0.24, 1.06 + 0.12 * ((i * 5) % 3) * 0.6, z + Math.cos(i * 2.4) * 0.36, i % 3 ? OURO : 0xa8764a, 0),
      ),
    ];
    const trem = ctx.malha(junta([vag(0), vag(-1.75), vag(1.75)]), ctx.mat.pintado());
    const VEL = 4.2,
      volta = 2 * ue + 12;
    ctx.anima((dt, t) => {
      const u = ((t * VEL + volta * 0.45) % volta) - ue - 3,
        [x, z] = em(u);
      trem.visible = Math.abs(u) < ue + 1.2;
      trem.position.set(x, yT + 0.02 + Math.abs(Math.sin(u * 2.1)) * 0.02, z);
      trem.rotation.set(0, rumo(u), Math.sin(t * 7) * 0.012);
    });
  }

  // ---------- marcos: caixa-d'água, cata-vento, torre de poço ----------
  const agua = vaga(4.2, 11, 1.8);
  if (agua) {
    const g = [
      cilindro(1.0, 1.0, 1.5, 3.1, TABUA, 12),
      cilindro(1.03, 1.03, 0.09, 2.7, FERRO, 12),
      cilindro(1.03, 1.03, 0.09, 3.5, FERRO, 12),
      cone(1.28, 0.75, 4.2, 0xc0533a, 12),
      cilindro(1.15, 1.15, 0.14, 2.3, VIGA, 12),
    ];
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        g.push(viga([a * 1.0, -0.4, b * 1.0], [a * 0.66, 2.3, b * 0.66], 0.17, TABUA2));
        g.push(viga([a * 0.9, 0.3, b * 0.9], [-a * 0.75 * (a === b ? 1 : -1), 1.7, b * 0.75 * (a === b ? 1 : -1)], 0.08, VIGA));
      }
    g.push(viga([0, 2.5, 1], [0, 1.9, 1.55], 0.16, FERRO));
    poe(g, { ...agua, y: altura(agua.x, agua.z), giro: 0.5 + r() });
    pisa.push({ ...agua, escala: 1.8 });
  }
  const vento = vaga(4.4, 13, 1.6);
  if (vento) {
    const g = [],
      y0 = altura(vento.x, vento.z),
      H = 4.4;
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        g.push(viga([a * 0.75, -0.3, b * 0.75], [a * 0.12, H, b * 0.12], 0.09, 0xd9d2c8));
        for (const [u, v] of [
          [0.08, 0.36],
          [0.4, 0.62],
          [0.66, 0.84],
        ]) {
          const w = k => 0.75 - 0.63 * k;
          g.push(viga([a * w(u), H * u, b * w(u)], a === b ? [-a * w(v), H * v, b * w(v)] : [a * w(v), H * v, -b * w(v)], 0.05, 0xb7aca2));
        }
      }
    g.push(
      caixa(0.3, 0.26, 0.9, 0, H + 0.12, -0.2, 0xc0533a),
      caixa(0.05, 0.75, 0.85, 0, H + 0.15, -1.25, 0xe8604a),
      viga([0, H + 0.12, -0.6], [0, H + 0.12, -1], 0.07, FERRO),
    );
    const giro = Math.atan2(-0.6 + r() * 0.5, 1);
    poe(g, { ...vento, y: y0, giro });
    pisa.push({ ...vento, escala: 1.4 });
    const pas = [pinta(new T.TorusGeometry(0.62, 0.03, 4, 18), FERRO, 0), bola(0.13, 0, 0, 0.04, 0xc0533a)];
    for (let i = 0; i < 14; i++)
      pas.push(
        pinta(
          new T.BoxGeometry(0.22, 0.78, 0.025)
            .rotateY(0.5)
            .translate(0, 0.72, 0)
            .rotateZ((i / 14) * Math.PI * 2),
          i % 2 ? 0xf6ead6 : 0xe8604a,
          0,
        ),
      );
    const rot = ctx.malha(
      junta(pas),
      ctx.mat.pintado({ dupla: true }),
      vento.x + Math.sin(giro) * 0.32,
      y0 + H + 0.12,
      vento.z + Math.cos(giro) * 0.32,
    );
    rot.rotation.order = 'YXZ';
    ctx.anima((dt, t) => rot.rotation.set(0, giro, t * 1.5 + Math.sin(t * 0.4) * 1.2));
  }
  for (const d of pedidos('torre')) {
    const H = d.alt ?? 5,
      g = [];
    for (const a of [-1, 1]) {
      g.push(viga([a * d.w * 0.5, 0, 0.55], [a * 0.42, H, 0], 0.2, TABUA2), viga([a * d.w * 0.5, 0, -0.55], [a * 0.42, H, 0], 0.2, TABUA2));
      for (const k of [0.3, 0.6]) {
        const l = d.w * 0.5 + (0.42 - d.w * 0.5) * k;
        g.push(viga([a * l, H * k, 0.55 * (1 - k)], [a * l, H * k, -0.55 * (1 - k)], 0.12, VIGA));
      }
    }
    for (const k of [0.62, 0.82]) {
      const l = d.w * 0.5 + (0.42 - d.w * 0.5) * k;
      g.push(viga([-l, H * k, 0], [l, H * k, 0], 0.14, TABUA));
    }
    g.push(viga([-0.7, H, 0], [0.7, H, 0], 0.22, TABUA));
    poe(g, d);
    const v = ctx.malha(junta(roda(0.72, 0.07, 1.4, FERRO, 3, 0xc0533a)), null, d.x, d.y + H + 0.55, d.z);
    ctx.anima((dt, t) => (v.rotation.z = Math.sin(t * 0.9) * 3));
  }

  // ---------- arcos e agulhas de pedra ----------
  const arco = (() => {
    const c = new T.CatmullRomCurve3([
        V(-3.5, -1, 0.3),
        V(-3.1, 1.6, 0),
        V(-1.7, 3.7, -0.2),
        V(0.4, 4.2, 0),
        V(2.4, 3.3, 0.2),
        V(3.4, 1.3, 0),
        V(3.7, -1, -0.3),
      ]),
      g = new T.TubeGeometry(c, 14, 1, 7),
      p = g.attributes.position,
      s = V(0, 0, 0);
    for (let i = 0; i <= 14; i++) {
      c.getPointAt(i / 14, s);
      const k = 0.78 + 0.75 * Math.abs(i / 7 - 1) ** 1.6 + 0.09 * Math.sin(i * 4.7);
      for (let j = 0; j < 8; j++) {
        const n = i * 8 + j,
          f = k * (1 + 0.12 * Math.sin((j % 7) * 3.1 + i * 1.9));
        p.setXYZ(n, s.x + (p.getX(n) - s.x) * f, s.y + (p.getY(n) - s.y) * f, s.z + (p.getZ(n) - s.z) * f * 1.15);
      }
    }
    return estratos(g, { passo: 0.62 });
  })();
  for (const [min, max, e] of [
    [5.4, 14, 1],
    [9.5, 26, 1.7],
  ]) {
    const p = vaga(min, max, 3.6 * e);
    if (p) poe(arco, { ...p, y: altura(p.x, p.z) - 0.3, giro: -0.5 + r(), escala: e });
  }
  const mesa = [
      [2.3, -1.2],
      [2.0, 0.5],
      [1.75, 1.0],
      [1.8, 1.6],
      [1.5, 2.1],
      [1.45, 2.9],
      [1.52, 3.3],
      [1.2, 3.7],
      [1.24, 4.2],
    ],
    agulha = [
      [1.0, -0.8],
      [0.8, 0.5],
      [0.55, 1.2],
      [0.62, 1.7],
      [0.42, 2.5],
      [0.5, 3.0],
      [0.36, 3.6],
      [0.66, 4.0],
      [0.6, 4.5],
    ];
  ctx.espalha(estratos(rocha(mesa, 10, 0.2), { passo: 0.52, topo: 4.2 }), 20, {
    min: 9,
    alcance: 34,
    escala: [0.8, 2.3],
    mancha: q ? 0 : 2.4,
    raioSombra: 99,
  });
  ctx.espalha(estratos(rocha(agulha, 7, 0.24), { passo: 0.45, topo: 4.5 }), 16, {
    min: 5.5,
    alcance: 20,
    escala: [0.6, 1.25],
    mancha: q ? 0 : 1.1,
    raioSombra: 99,
  });
  ctx.horizonte({ cor: 0xc4694a, alt: 19, varia: 9, dentes: 4 });

  // ---------- vegetação, pedras e tralha da mina ----------
  const braco = (x, y, s) => [
      pinta(new T.CylinderGeometry(0.13, 0.13, 0.5, 5, 1, true).rotateZ(Math.PI / 2).translate(x * 0.35, y, 0), CACTO2),
      pinta(new T.CapsuleGeometry(0.13, 0.5 * s, 2, 6).translate(x * 0.58, y + 0.3 * s, 0), CACTO),
    ],
    flor = [0, 1, 2].map(i => bola(0.07, Math.sin(i * 2.1) * 0.13, 2.02, Math.cos(i * 2.1) * 0.13, 0xff6f8e, 0));
  ctx.espalha(
    junta([pinta(new T.CapsuleGeometry(0.24, 1.6, 2, 7).translate(0, 1, 0), CACTO), braco(1, 1.1, 1), braco(-1, 0.8, 1.2), flor]),
    26,
    {
      min: 2.4,
      alcance: 26,
      escala: [0.65, 1.25],
      mancha: 0.7,
      raioSombra: 99,
    },
  );
  ctx.espalha(pinta(new T.IcosahedronGeometry(0.5, 0).scale(1.2, 0.75, 1).translate(0, 0.2, 0), 0xc06a42), 44, {
    min: 1.4,
    escala: [0.3, 1.3],
    mancha: q ? 0 : 0.9,
    raioSombra: 99,
    inclina: 0.5,
  });
  const barril = (x, z) => [
      cilindro(0.2, 0.2, 0.5, 0.25, TABUA, 9).translate(x, 0, z),
      cilindro(0.215, 0.215, 0.05, 0.12, FERRO, 9).translate(x, 0, z),
      cilindro(0.215, 0.215, 0.05, 0.4, FERRO, 9).translate(x, 0, z),
    ],
    caixote = (x, y, z, l, a) =>
      [
        caixa(l, l, l, 0, l / 2, 0, TABUA2),
        caixa(l * 1.04, l * 0.16, l * 1.04, 0, l * 0.9, 0, TABUA),
        caixa(l * 1.04, l * 0.16, l * 1.04, 0, l * 0.1, 0, TABUA),
      ].map(g => g.rotateY(a).translate(x, y, z));
  const tralha = junta([
    barril(0, 0),
    barril(0.46, 0.12),
    caixote(-0.5, 0, 0.1, 0.5, 0.3),
    caixote(-0.42, 0.5, 0.12, 0.34, 0.8),
    pinta(new T.IcosahedronGeometry(0.16, 0).translate(0.2, 0.08, 0.5), OURO),
  ]);
  for (const p of ctx.sorteia(7, { min: 1.5, alcance: 7, escala: [0.85, 1.15], afunda: 0.02, varia: 0.1 })) {
    poe(tralha, p);
    pisa.push({ ...p, escala: 0.9 });
  }
  // lampiões: os dos pórticos e alguns postes na beira da pista
  const postes = ctx.sorteia(7, { min: 0.9, alcance: 3.5, escala: [1, 1], varia: 0, afunda: 0.1 });
  const poste = junta([
    viga([0, 0, 0], [0, 1.25, 0], 0.09, VIGA),
    viga([-0.05, 1.2, 0], [0.34, 1.2, 0], 0.07, VIGA),
    viga([0, 0.95, 0], [0.22, 1.18, 0], 0.05, VIGA),
    cone(0.14, 0.1, 1.08, FERRO, 6).translate(0.3, 0, 0),
    cilindro(0.09, 0.09, 0.04, 0.8, FERRO, 6).translate(0.3, 0, 0),
  ]);
  for (const p of postes) poe(poste, p);
  for (const p of postes) luzes.push(V(p.x + Math.cos(p.giro) * 0.3, p.y + 0.93, p.z - Math.sin(p.giro) * 0.3));
  ctx.instancia(new T.SphereGeometry(0.085, 8, 6), luzes, { material: ctx.mat.luz(0xffd873), sombra: false });
  ctx.malha(junta(fixo), ctx.mat.pintado());
  // no Leve não há sombra: uma mancha no chão assenta os objetos da malha fixa
  if (!q) ctx.instancia(caixa(0.02, 0.02, 0.02, 0, 0, 0, VIGA), pisa, { mancha: 1 });
  ctx.capim({ n: 170, cor: 0xb98a3c, cor2: 0xf0d07a, alt: [0.2, 0.42] });

  // ---------- vento: rolos de feno, redemoinho, poeira e urubus ----------
  {
    const n = 3,
      g = [];
    for (let i = 0; i < 7; i++)
      g.push(
        pinta(new T.TorusGeometry(0.36 - (i % 3) * 0.05, 0.022, 3, 11).rotateX(i * 1.3).rotateY(i * 0.9), i % 2 ? 0xc79a52 : 0xa87a3a, 0),
      );
    const o = new T.InstancedMesh(junta(g), ctx.mat.pintado({ some: false }), n),
      M = new T.Matrix4(),
      Q = new T.Quaternion(),
      E = new T.Euler(),
      um = V(1, 1, 1),
      P = V(0, 0, 0),
      // rolam ao largo da pista, de um lado ao outro, na mesma direção da poeira
      faixa = [...Array(n)].map((_, i) => ({ z: [B.z1 + 3.2, B.z0 - 3.2, B.z0 - 8.5][i], v: 1.7 + r() * 0.8, f: r() }));
    o.castShadow = q > 0;
    o.frustumCulled = false;
    ctx.grupo.add(o);
    ctx.anima((dt, t) => {
      faixa.forEach((f, i) => {
        const L = 44,
          u = ((t * f.v) / L + f.f) % 1,
          x = centro.x + (u - 0.5) * L,
          z = f.z + Math.sin(t * 0.5 + i) * 0.7,
          s = Math.sin(Math.min(1, Math.min(u, 1 - u) * 12) * 1.57);
        P.set(x, altura(x, z) + 0.34 + Math.abs(Math.sin(t * 2.3 + i * 2)) * 0.35, z);
        o.setMatrixAt(i, M.compose(P, Q.setFromEuler(E.set(0, 0, -t * f.v * 2.4)), um.setScalar(Math.max(0.001, s))));
      });
      o.instanceMatrix.needsUpdate = true;
    });
  }
  if (q) {
    // redemoinho de poeira: discos macios subindo em espiral, tudo no shader
    const N = 70,
      s = new Float32Array(N * 3).map(() => r()),
      g = new T.InstancedBufferGeometry(),
      p = vaga(9, 18, 1.5) || { x: centro.x + 14, z: B.z0 - 8 };
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('s', new T.InstancedBufferAttribute(s, 3));
    g.instanceCount = N;
    const o = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { t: ctx.tempo, c: { value: new T.Color(0xffd3a0) }, o: { value: V(p.x, altura(p.x, p.z), p.z) } },
        vertexShader: `attribute vec3 s;uniform float t;uniform vec3 o;varying vec2 u;varying float a;void main(){u=position.xy;
          float k=fract(s.x+t*(.10+.05*s.y)),g=s.z*6.283+t*(3.6-1.6*k)+k*7.;float R=.18+1.15*k*k+.12*sin(t*3.+s.y*20.);
          vec3 w=o+vec3(sin(t*.23)*2.4+sin(t*.9+k*3.)*.35*k,k*4.2,cos(t*.19)*2.)+vec3(cos(g)*R,0.,sin(g)*R);
          a=smoothstep(0.,.12,k)*(1.-smoothstep(.6,1.,k))*.34;vec4 q=viewMatrix*vec4(w,1.);q.xy+=position.xy*(.22+.5*k);gl_Position=projectionMatrix*q;}`,
        fragmentShader: `uniform vec3 c;varying vec2 u;varying float a;void main(){float r=1.-dot(u,u);if(r<=0.)discard;gl_FragColor=vec4(c,a*r*r);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      }),
    );
    o.frustumCulled = false;
    o.renderOrder = 4;
    ctx.grupo.add(o);
    // urubus em círculo: a escala vertical bate as asas de todos
    const ave = (x, z, a) =>
        [-1, 1].map(l => {
          const b = new T.BufferGeometry();
          b.setAttribute(
            'position',
            new T.Float32BufferAttribute(l > 0 ? [0, 0, 0.22, 0, 0, -0.2, 1, 0.3, -0.12] : [0, 0, -0.2, 0, 0, 0.22, -1, 0.3, -0.12], 3),
          );
          b.computeVertexNormals();
          return pinta(b.rotateY(a).translate(x, 0, z), 0x3a2430, 0);
        }),
      bando = ctx.malha(
        junta([ave(4, 0, 0), ave(-1.5, 3.6, -2), ave(-3, -3.4, 2.4)]),
        ctx.mat.pintado({ dupla: true, some: false }),
        centro.x + 6,
        9,
        B.z0 - 14,
        { sombra: false },
      );
    ctx.anima((dt, t) => {
      bando.rotation.y = t * 0.16;
      bando.scale.y = 1 + 0.9 * Math.sin(t * 5) * Math.max(0, Math.sin(t * 0.7));
    });
  }
  ctx.ar({ n: 80, cor: [0xffd9a0, 0xffb878], tam: [0.012, 0.03], vel: [1.6, 0.02, 0.4], ondula: 0.6, opaco: 0.55 });
}
