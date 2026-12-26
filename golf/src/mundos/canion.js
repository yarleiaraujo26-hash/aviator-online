// Buracos deste mundo. H(nome, par, função que monta a pista num Course novo).
// Enfeites próprios (c.decor com type 'mina', 'corda', 'paredao'...) são desenhados em cenarios/canion.js.
const H = (name, par, build) => ({ theme: 'canion', name, par, build });
const RAD = Math.PI / 180;
const suave = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

// Porta de pedra em duas folhas: abre do meio para os lados. phase 0 = abrindo em t=0
const portaDupla = (c, { x, y, z, h, w }, period, phase) => {
  const a = h * RAD,
    [dx, dz] = [Math.cos(a), Math.sin(a)],
    folha = w / 2 - 0.3,
    // vão de cada lado do meio: 0,8 aberta, 0 fechada
    vao = t => {
      const u = (((t / period + phase) % 1) + 1) % 1;
      return 0.8 * (u < 0.5 ? suave(u / 0.16) : 1 - suave((u - 0.5) / 0.16));
    };
  for (const s of [-1, 1]) {
    c.box(x + (dx * s * folha) / 2, y + 0.4, z + (dz * s * folha) / 2, folha, 0.8, 0.5, {
      ry: -h,
      look: 'hazard',
      move: t => ({ p: [dx * s * vao(t), 0, dz * s * vao(t)] }),
    });
    const k = s * (w / 2 + 0.42);
    c.box(x + dx * k, y + 0.35, z + dz * k, 0.8, 1.7, 0.9, { ry: -h, look: 'stone' });
  }
};

// moeda encostada na mureta: `d` blocos à direita do meio da pista
const aoLado = d => (c, q) => c.coin(q.x + Math.cos(q.h * RAD) * d, q.y, q.z + Math.sin(q.h * RAD) * d);

export default [
  H('Caixa de areia', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3.4).cap().go(8).curve(90, 3.2).go(5).round(2.7).cup();
    c.sand(-0.8, -4.6, 0.9, 0, 1.3).sand(0.95, -7.2, 0.75, 0, 1.0).sand(8.2, -10.6, 1.2, 0, 0.7);
    c.coin(1.3, 0, -4.9).coin(-1.3, 0, -8).coin(6.6, 0, -12.5);
  }),
  H('Portas de pedra', 4, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3.4)
      .cap()
      .go(5)
      .at((c, q) => portaDupla(c, q, 4, 0))
      .go(2.4)
      .at(aoLado(1.35))
      .curve(50, 3.6)
      .go(1.6)
      .at(aoLado(-1.35))
      .at((c, q) => portaDupla(c, q, 4, 0.5))
      .go(1.6)
      .curve(-50, 3.6)
      .go(1.6)
      .at((c, q) => portaDupla(c, q, 4, 0))
      .go(1.2)
      .round(2.6)
      .cup(0.6, -0.4);
  }),
  H('Salto do cânion', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.8)
      .cap()
      .go(4.5)
      .go(2.4, { kick: 0.62 })
      .gap(3.6, -0.62)
      .width(3.4, 1)
      .go(4.5)
      .curve(60, 3)
      .go(0.8)
      .round(2.5)
      .cup();
    c.sand(-0.7, -16.4, 0.9, 0, 0.8);
    c.decor.push({ type: 'fenda', x: 0, z: -8.7, hx: 16, hz: 1.35 });
  }),
  H('Ferradura', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(6).curve(180, 3.6, { bank: 0.45 }).go(6).round(2.5).cup();
    c.spinner(7.2, -3.4, 2.5, 1.5);
    c.sand(7.2, 0.8, 0.8, 0, 0.6);
    c.coin(3.6, 0.75, -10.75).coin(8.4, 0, -3.4).coin(6, 0, -3.4);
  }),
  H('Descida da mina', 3, c => {
    c.tee(0, 2.4, -1);
    c.path(0, 2.4, 0, 0, 3)
      .cap()
      .go(2.2)
      .tunnel(2.4)
      .go(4.4, { dy: -1.2 })
      .curve(-90, 3)
      .go(4, { dy: -1.2 })
      .go(3.4)
      .round(2.8)
      .cup(-0.6, 0.9);
    c.slider(-8.6, -12, 0.5, 1.5, 0.75, 3.2, 0, 0);
    c.sand(-13.6, -13.4, 1, 0, 0.7);
    c.decor.push({ type: 'paredao', x: 0, z: -2, hx: 3, hz: 3.3, y: 2.4 });
    for (const z of [-2.1, -4.7]) c.decor.push({ type: 'mina', x: 0, y: 2.4, z, h: 0, w: 3, placa: z > -3 });
  }),

  H('Poço certo', 2, c => {
    // três poços: quanto mais difícil de acertar, mais perto do copo ele deixa a bola
    c.tee(0, 0, 0);
    c.poly(
      [
        [-2.4, 1.5],
        [2.4, 1.5],
        [4, -0.4],
        [4, -9],
        [2.6, -10.8],
        [-2.6, -10.8],
        [-4, -9],
        [-4, -0.4],
      ],
      0,
      {
        bowls: [
          { x: 0, z: -4.6, r: 1.25, d: 0.5, to: [-2.6, -1.6, -14.6], heading: 0, v: 5 },
          { x: -2.6, z: -8.2, r: 1.1, d: 0.5, to: [-0.2, -1.6, -14.6], heading: 0, v: 4 },
          { x: 2.7, z: -8.7, r: 0.75, d: 0.3, vmax: 2, to: [2.4, -1.6, -14.6], heading: 0, v: 4 },
        ],
      },
    );
    c.rect(-3.8, -20.6, 3.8, -13.2, -1.6);
    c.sand(-0.9, -16.4, 0.6, -1.6, 0.9).sand(1.2, -19.7, 1, -1.6, 0.5);
    c.decor.push({ type: 'paredao', x: 0, z: -4.5, hx: 5.3, hz: 7, y: 0 });
    c.decor.push({ type: 'aro', x: 0, y: 0, z: -4.6, r: 1.25, cor: 0x35c96b });
    c.decor.push({ type: 'aro', x: -2.6, y: 0, z: -8.2, r: 1.1, cor: 0xb06bff });
    c.decor.push({ type: 'aro', x: 2.7, y: 0, z: -8.7, r: 0.75, cor: 0xff9d2e });
    c.way([0, -0.5, -4.6], [-2.6, -1.6, -14.6], [-1.4, -1.6, -16.6]).hole(2.4, -1.6, -18.2);
  }),
  H('Elevador de carga', 4, c => {
    c.tee(-1.8, 0, -1);
    c.path(-1.8, 0, 0, 0, 2.4).cap().go(3).end();
    c.rect(-3.4, -7.6, 3.4, -3, 0, {
      open: [
        [0, 0.4, 2.8],
        [2, 1.15, 2.45],
        [2, 4, 6.4],
      ],
    });
    // hora: elevador em frente. força: rampa sem mureta à direita, na linha do copo
    c.way([-1.8, 0, -7], [-1.8, 0, -8.9], [-1.8, 2, -8.9]);
    c.lift(-1.8, -7.6, 2.4, 2.6, 0, 2, 0, { period: 5.5, hold: 0.28 });
    c.path(-1.8, 2, -10.2, 0, 2.4).go(2.6).end();
    const q = c.path(1.6, 0, -7.6, 0, 1.3).walls(false);
    q.noguide = true;
    q.go(5, { dy: 2 }).go(0.2).end();
    c.poly(
      [
        [-3.6, -12.8],
        [3.6, -12.8],
        [3.6, -17.6],
        [2, -19.4],
        [-2, -19.4],
        [-3.6, -17.6],
      ],
      2,
      {
        open: [
          [0, 0.6, 3],
          [0, 4.55, 5.85],
        ],
      },
    );
    c.sand(-1.6, -17.8, 1.1, 2, 0.8);
    c.coin(1.95, 0.31, -8.85).coin(1.25, 1, -10.1).coin(1.95, 1.69, -11.35);
    c.decor.push({ type: 'paredao', x: 0, z: -16.3, hx: 4.8, hz: 4.1, y: 2 }, { type: 'torre', x: -1.8, y: 2, z: -10.9, w: 3.3, alt: 3.4 });
    c.way([-1, 2, -14.2]).hole(1.6, 2, -17.2);
  }),
  H('Rolo compressor', 4, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 4.4).cap().go(12).curve(90, 3.4).go(8).round(2.9).cup();
    c.roller(-0.95, -7, 2.5, 2.2, 5, 0);
    c.sand(1.35, -7, 0.85, 0, 1.6);
    c.roller(7.2, -15.4, 2.2, 1.35, 3.4, 0);
    c.coin(-1.6, 0, -7).coin(7.2, 0, -17.2).coin(7.2, 0, -13.6);
  }),
  H('Ponte de corda', 4, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.6).cap().go(3).end();
    const z1 = -3 - Math.sqrt(2.8 ** 2 - 1.3 ** 2),
      b0 = c.mouth(0, z1, 2.8, 0, 1.5)[1],
      L = 8,
      z2 = 2 * b0 - L - z1;
    c.arena(0, z1, 2.8, {
      open: [
        [180, 2.6],
        [90, 2.6],
        [0, 1.5],
      ],
    });
    c.way([0, 0, z1]);
    // trilha segura: desce ao fundo do cânion, atravessa a areia e sobe do outro lado
    const e = c.mouth(0, z1, 2.8, 90, 2.6)[0],
      m = z1 - z2 - 5.2;
    c.path(e, 0, z1, 90, 2.6)
      .go(1.4)
      .curve(-90, 2.6, { dy: -0.3 })
      .go(m * 0.42, { dy: -0.9 })
      .go(m * 0.16)
      .go(m * 0.42, { dy: 0.9 })
      .curve(-90, 2.6, { dy: 0.3 })
      .go(1.4)
      .end();
    c.sand(e + 4.6, (z1 + z2) / 2, 0.8, -1.2, 0.7);
    c.way([0, 0, z2]);
    const q = c.path(0, 0, b0, 0, 1.5).surf('wood').walls(false);
    q.noguide = true;
    q.go(L / 2, { dy: -0.7, h: (u, v) => 0.12 * v * v * suave(u * 2) })
      .go(L / 2, { dy: 0.7, h: (u, v) => 0.12 * v * v * suave(2 - u * 2) })
      .end();
    c.arena(0, z2, 2.8, {
      open: [
        [180, 1.5],
        [90, 2.6],
        [-60, 2.6],
      ],
    });
    const s = c.mouth(0, z2, 2.8, -60, 2.6);
    c.path(s[0], 0, s[1], -60, 2.6).go(1.6).round(2.4).cup();
    c.coin(0.45, -0.45, b0 - 2.6)
      .coin(-0.45, -0.7, b0 - 4)
      .coin(0.45, -0.45, b0 - 5.4);
    c.decor.push({ type: 'corda', x: 0, z: b0, L, w: 1.5, f: 0.7, y: 0 }, { type: 'rio', x: 1, z: (z1 + z2) / 2, hx: 15, hz: 1.7 });
    for (const z of [z1, z2]) c.decor.push({ type: 'paredao', x: 0, z, hx: 3.5, hz: 3.5, y: 0, redondo: true });
  }),
  H('Coração da mina', 4, c => {
    c.tee(-1, 3, 0);
    c.poly(
      [
        [-2, 1.5],
        [2, 1.5],
        [3.4, 0.1],
        [3.4, -5],
        [-3.4, -5],
        [-3.4, 0.1],
      ],
      3,
      {
        open: [
          [2, 1.9, 4.3],
          [3, 4.65, 5.75],
        ],
      },
    );
    // pela mina: túnel, descida, galeria no fundo do desfiladeiro e elevador
    c.way([1.5, 3, -2.4]);
    let q;
    c.path(3.4, 3, -3, 90, 2.4)
      .go(0.8)
      .tunnel(3)
      .go(0.6)
      .curve(-90, 3, { dy: -0.9 })
      .go(5, { dy: -2.1 })
      .curve(-90, 3)
      .go(1.4)
      .gate({ period: 3.2, open: 0.5 })
      .go(1.4)
      .tunnel(3)
      .go(0.8)
      .arena(2.6, 90)
      .at((c, p) => c.boost(p.x, p.z - 0.6, 0, 0, 13, 1.1, 0.8))
      .go(1.4)
      .go(6, { dy: 3 })
      .go(0.6)
      .at((c, p) => (q = p))
      .end();
    const [x, z] = [q.x, q.z];
    // pelo alto: prancha sem mureta até o canhão, que varre o outro lado
    const p = c.path(-1.8, 3, -5, 0, 1.1).surf('wood').walls(false);
    p.noguide = true;
    p.go(3.6).end();
    c.cannon(-1.8, -8, -4, -4.9 - z, { y: 3, sweep: 7, period: 4, elev: 64 });
    c.poly(
      [
        [-6, z],
        [5.4, z],
        [5.4, z - 7],
        [3.4, z - 9],
        [-4, z - 9],
        [-6, z - 7],
      ],
      3,
      {
        open: [[0, x - 1.2 + 6, x + 1.2 + 6]],
        bowls: [{ x: 3, z: z - 6, r: 1.9, d: 0.35, flat: 0.6 }],
      },
    );
    c.sand(-3.3, z - 3.6, 2.5, 3, 2);
    c.coin(-1.5, 3, -6)
      .coin(-2.1, 3, -7)
      .coin(x - 2, 0, -14);
    c.decor.push(
      { type: 'paredao', x: 0, z: -1.7, hx: 4.5, hz: 4, y: 3 },
      { type: 'paredao', x: -0.3, z: z - 5.1, hx: 6.8, hz: 4.8, y: 3 },
      { type: 'trilho', lado: 'o', folga: 4.5, y: 2.6 },
      { type: 'mina', x: 4.1, y: 3, z: -3, h: 90, w: 2.4, placa: true },
      { type: 'mina', x: 7.3, y: 3, z: -3, h: 90, w: 2.4 },
      { type: 'mina', x: 5.1, y: 0, z: -14, h: -90, w: 2.4 },
      { type: 'mina', x: 1.9, y: 0, z: -14, h: -90, w: 2.4 },
      { type: 'mina', x: 10.9, y: 0, z: -10.9, h: 0, w: 2.4 },
    );
    c.way([x, 3, z - 2]).hole(3, 2.65, z - 6);
  }),
];
