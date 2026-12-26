// Buracos deste mundo. H(nome, par, função que monta a pista num Course novo).
// c.decor com type 'marco' é o cenário próprio do buraco, desenhado em cenarios/gelo.js.
const H = (name, par, build) => ({ theme: 'gelo', name, par, build });
const RAD = Math.PI / 180;
// Pontos de um arco, do rumo a0 ao a1 (0 = norte, 90 = leste), sem as pontas se `pontas` for falso
const arco = (x, z, r, a0, a1, n = 24, pontas = true) => {
  const l = [];
  for (let i = pontas ? 0 : 1; i <= (pontas ? n : n - 1); i++) {
    const a = (a0 + ((a1 - a0) * i) / n) * RAD;
    l.push([x + Math.sin(a) * r, z - Math.cos(a) * r]);
  }
  return l;
};
const roda = (x, z, r, n = 32) => arco(x, z, r, 0, 360, n).slice(0, n);
// Ilha de grama dentro do gelo: encaixa no furo de mesmo tamanho feito na placa
const ilha = (c, x, z, r, n = 32, o) => c.poly(roda(x, z, r, n).reverse(), 0, { open: [...Array(n).keys()].map(i => [i]), ...o });
// Curva com a seção em U da calha: a bola sobe pela parede de fora em vez de bater na mureta
const curvaU = (p, graus, R, dy, U) => {
  const n = Math.ceil((Math.abs(graus) * RAD * (R + p.w)) / 0.3),
    d = (graus * RAD) / n,
    y0 = p.p[1];
  for (let i = 1; i <= n; i++) {
    p.h += d / 2;
    p._adv(2 * R * Math.sin(Math.abs(d) / 2));
    p.h += d / 2;
    p.p[1] = y0 + (dy * i) / n;
    p._push({ ...p._flat(), h: U });
  }
  return p;
};
// Moedas no alto da parede de fora de uma curva que começa em q (posição do path antes dela)
const moedasU = (c, p, lado, U, fr = 0.72) => {
  const s = p.s.at(-1),
    v = fr * lado;
  c.coin(s.p[0] + s.r[0] * s.hw * v, s.p[1] + U(v), s.p[2] + s.r[2] * s.hw * v);
  return p;
};
const marco = (c, k, x, z, d = {}) => c.decor.push({ type: 'marco', k, x, z, ...d });

export default [
  H('Pista lisa', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(3.5).surf('ice').go(3).curve(50, 4).curve(-50, 4).go(2).surf('grass').go(1.5).round(2.4).cup();
    c.coin(-0.84, 0, -8.3)
      .coin(0.05, 0, -9.8)
      .coin(c.cup[0] + 1.75, 0, c.cup[2] - 0.6);
  }),
  H('Looping polar', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3)
      .cap()
      .go(3)
      .width(1.5, 1)
      .go(3)
      .loop(1.35, 2.3)
      .go(2.5)
      .surf('ice')
      .width(2.6, 1)
      .curve(-70, 3)
      .go(1.5)
      .surf('grass')
      .round(2.6)
      .cup();
    marco(c, 'urso', -4, -6);
    c.boost(0, -5, 0, 0, 12.5, 0.42, 0.9);
    c.coin(0.7, 2.05, -8).coin(1.7, 2.05, -8); // no alto do looping, longe do meio
  }),
  H('Tobogã', 2, c => {
    const U = v => 0.8 * v * v,
      liga = u => u * u * (3 - 2 * u);
    c.tee(0, 4, -1);
    const p = c
      .path(0, 4, 0, 0, 2.6)
      .cap()
      .go(3)
      .surf('ice')
      .go(2.4, { dy: -0.4, h: (u, v) => U(v) * liga(u) })
      .go(2, { dy: -0.7, h: (u, v) => U(v) });
    moedasU(c, curvaU(p, 45, 3.6, -0.45, U), -1, U);
    curvaU(p, 25, 3.6, -0.25, U);
    moedasU(c, curvaU(p, -45, 3.6, -0.45, U), 1, U);
    curvaU(p, -25, 3.6, -0.25, U)
      .go(2.6, { dy: -0.9, h: (u, v) => U(v) })
      .go(2.4, { dy: -0.6, h: (u, v) => U(v) * (1 - liga(u)) })
      .surf('grass')
      .go(2.5)
      .round(3)
      .cup();
  }),
  H('Lago congelado', 3, c => {
    c.tee(0, 0, 6.4);
    const p = c.path(0, 0, 8, 0, 2.4).cap().go(3);
    p.end();
    const hole = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      hole.push([Math.cos(a) * 1.9, Math.sin(a) * 1.9]);
    }
    const pts = [
      [-1.2, 5],
      [1.2, 5],
    ];
    for (let i = 0; i <= 36; i++) {
      const a = Math.atan2(5, 1.2) - (i / 36) * (2 * Math.PI - 2 * (Math.PI / 2 - Math.atan2(5, 1.2)));
      const R = Math.hypot(5, 1.2);
      if (i > 0 && i < 36) pts.push([Math.cos(a) * R, Math.sin(a) * R]);
    }
    c.poly(pts, 0, { surf: 'ice', holes: [hole], holeWalls: false, open: [[0]] });
    c.way([2.6, 0, 3.4], [3.6, 0, 0], [2.4, 0, -2.6]).hole(0, 0, -3.6);
    c.hammer(3.5, 0, 2.4, 0.55, 2.6, 0, 0).hammer(-3.5, 0, 2.4, 0.55, 2.6, 0, 0, 0.5);
    c.decor.push({ type: 'pond', x: 0, z: 0, r: 1.8 });
    c.coin(2.3, 0, 0).coin(-2.3, 0, 0).coin(0, 0, 2.3); // rente à água
  }),
  // Um impulso só para os dois loopings: quem entra torto perde velocidade e não completa o segundo
  H('Duplo looping', 3, c => {
    c.tee(0, 0, -1);
    const p = c
      .path(0, 0, 0, 0, 3)
      .cap()
      .go(2.5)
      .width(1.5, 1)
      .go(3)
      .loop(1.2, 2.1)
      .surf('ice')
      .go(3.5)
      .loop(1.4, 2.1)
      .go(2)
      .width(3, 1)
      .go(2)
      .curve(70, 3)
      .surf('grass')
      .go(1)
      .arena(3.3, null, { bowl: { r: 2.2, d: -0.5 } });
    // o copo fica no alto do montinho de neve
    c.hole(p.center[0], 0.5, p.center[2]);
    c.boost(0, -4.7, 0, 0, 13, 0.75, 1);
  }),
  // Força exata: a placa de gelo não freia, só a casa de grama freia. Fundo aberto pune quem exagera.
  H('Curling', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(3).end();
    const pts = [[-1.5, -3], [1.5, -3], [2.9, -4.4], [2.9, -12], ...arco(0, -12, 2.9, 90, -90, 20, false), [-2.9, -12], [-2.9, -4.4]];
    c.poly(pts, 0, {
      surf: 'ice',
      holes: [roda(0, -12, 1.5)],
      holeWalls: false,
      open: [[0], ...[...Array(10).keys()].map(i => [i + 8])],
    });
    ilha(c, 0, -12, 1.5);
    const pedras = [
      [0, -8],
      [1.75, -9.4],
      [-1.55, -6.6],
    ];
    for (const [x, z] of pedras) {
      c.cyl(x, 0, z, 0.42, 0.34, { e: 0.7 });
      c.bodies.at(-1).peca = true; // desenhada em cenarios/gelo.js
    }
    marco(c, 'pedras', 0, 0, { lista: pedras });
    marco(c, 'lago', 0, -15.5, { r: 5.5 });
    const alvo = [
      [1.42, 0x2f6fd0],
      [1.05, 0xdfe9ff],
      [0.68, 0xe0524c],
    ];
    c.decor.push({ type: 'target', x: 0, y: 0, z: -12, rings: alvo });
    c.way([0, 0, -3], [1.2, 0, -8], [0, 0, -10.5]).hole(0, 0, -12);
    c.coin(-1.3, 0, -13.7).coin(0, 0, -14.3).coin(1.3, 0, -13.7);
  }),
  // O ímã faz a curva sem mureta; quem não confia nele usa a tabela e passa pelo portão, por dentro
  H('Polo Norte', 3, c => {
    c.tee(2.9, 0, -1);
    c.path(2.9, 0, 0, 0, 2.8).cap().go(3).end();
    c.poly([[1.5, -3], [4.3, -3], [4.3, -9], ...arco(0, -9, 4.3, 90, 0, 20, false), [0, -13.3], [-5, -13.3], [-5, -5.4], [1.5, -5.4]], 0, {
      surf: 'ice',
      holes: [roda(0, -9, 1.6)],
      holeWalls: false,
      open: [[0], ...[...Array(15).keys()].map(i => [i + 5]), [23]],
    });
    ilha(c, 0, -9, 1.6, 32, { holes: [roda(0, -9, 0.9, 24)] }); // neve em volta do polo: segura quem ele captura
    c.magnet(0, -9, 4.2, 12, { post: false });
    marco(c, 'polo', 0, -9);
    marco(c, 'pinguim', 0.3, -4.2);
    c.gate(-2, -6.6, 2.4, 90, { period: 3, open: 0.5 });
    c.way([2.9, 0, -8], [2.2, 0, -11], [0, 0, -11.8], [-5, 0, -11.8]);
    c.poly([[-5, -5.4], [-5, -13.3], ...arco(-7.4, -10.7, 2.6, 0, -90, 8), ...arco(-7.4, -8, 2.6, -90, -180, 8)], 0, { open: [[0]] });
    c.hole(-7.4, 0, -10);
    c.coin(2.9, 0, -11.7).coin(1.9, 0, -12.4).coin(-3.6, 0, -6).coin(-3.6, 0, -7.2);
  }),
  // Reto pelo gelo fino, que só aguenta bola rápida, ou a volta pela margem
  H('Gelo fino', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.6)
      .cap()
      .go(3)
      .arena(2.4, 0, { open: [[-90, 2.4]] })
      .end();
    const q = c.path(0, 0, -7.03, 0, 2.6);
    q.noguide = true;
    q.surf('ice').walls(false).go(7).surf('grass').walls(true).go(1).end();
    c.thin(0, -10.6, 1.3, 3.2, 0, 0, 3.2);
    c.path(-2.08, 0, -5.0, -90, 2.4).go(1.2).curve(90, 2.2).go(5, { hump: 0.5 }).go(1).curve(90, 2.2).go(1.2).end();
    c.arena(0, -17.4, 2.7, {
      open: [
        [180, 2.6],
        [-90, 2.4],
      ],
    });
    c.hole(1.7, 0, -17.4);
    marco(c, 'lago', 0.4, -10.8, { r: 7 });
    marco(c, 'placa', 2.1, -7.2);
    marco(c, 'placa', 2.1, -14.2, { giro: 0.4 });
    c.coin(-0.75, 0, -9).coin(0.75, 0, -10.6).coin(-0.75, 0, -12.2);
  }),
  // Vale em U: força exata para subir direto, ou o teleférico pela lateral
  H('Teleférico', 4, c => {
    c.tee(0, 2.4, -1);
    c.path(0, 2.4, 0, 0, 2.8)
      .cap()
      .go(2.5)
      .surf('ice')
      .go(7, { dy: -2.4 })
      .surf('grass')
      .arena(2.6, 0, { open: [[90, 2.4]] })
      .end();
    const q = c.path(0, 0, -13.88, 0, 2.8);
    q.noguide = true;
    q.surf('ice').go(7, { dy: 2.6 }).surf('grass').go(0.6).end();
    c.path(2.31, 0, -11.69, 90, 2.4).go(1).curve(-90, 2).lift(2.6, 2.6, { period: 6 }).go(5.3).curve(-90, 2.2).go(0.69).end();
    c.arena(0, -23.79, 2.7, {
      y: 2.6,
      open: [
        [180, 2.8],
        [90, 2.4],
        [0, 4],
      ],
    });
    c.hole(-1.6, 2.6, -22.8);
    marco(c, 'cabo', 9.4, 0);
    marco(c, 'estacao', 8, -13);
    c.coin(-1, 2.5, -19.8).coin(1, 2.5, -19.8).coin(1.4, 2.6, -25.2);
  }),
  // Grande final: a calha passa por baixo da largada, faz dois loopings e salta para o estádio
  H('Descida de bobsled', 4, c => {
    const U = v => 1.1 * v * v,
      reta = (L, dy) => [L, { dy, h: (u, v) => U(v) }];
    c.tee(0, 8, -1);
    const p = c
      .path(0, 8, 0, 0, 2.6)
      .cap()
      .go(2.5)
      .width(2, 1)
      .surf('ice')
      .go(2.4, { h: (u, v) => U(v) * u * u * (3 - 2 * u) })
      .go(...reta(4, -1.2));
    moedasU(c, curvaU(p, 50, 4.4, -0.28, U), -1, U);
    curvaU(p, 40, 4.4, -0.22, U).go(...reta(2, -0.2));
    moedasU(c, curvaU(p, 80, 4.4, -0.4, U), -1, U);
    curvaU(p, 100, 4.4, -0.5, U).go(...reta(11, -1));
    curvaU(p, 90, 4.4, -0.4, U)
      .go(2.4, { dy: -0.3, h: (u, v) => U(v) * (1 - u * u * (3 - 2 * u)) })
      .surf('grass')
      .width(1.5, 1)
      .at((c, q) => c.boost(q.x, q.z - 1.3, 0, q.y, 13, 0.75, 1.3))
      .go(2.8)
      .loop(1.35, 2.1)
      .surf('ice')
      .go(2.5)
      .loop(1.35, 2.1)
      .go(1.5)
      .go(2.4, { kick: 0.35 })
      .gap(4, -1.9)
      .end();
    const [x, y, z] = p.p;
    c.path(x, y, z, 0, 5).go(12, { drop: -y }).surf('grass').arena(4.6, null);
    c.hole(x, 0, z - 16);
    marco(c, 'torcida', x - 7, z - 15);
    marco(c, 'torcida', x + 7, z - 15);
    for (const [a, b] of [
      [-5.5, -21],
      [5.5, -21],
    ])
      marco(c, 'refletor', x + a, z + b);
    c.coin(x - 1.9, y, z - 0.8)
      .coin(x + 1.9, y - 0.4, z - 3)
      .coin(x + 3.4, 0, z - 17);
  }),
];
