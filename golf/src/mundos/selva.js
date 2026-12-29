// Buracos deste mundo. H(nome, par, função que monta a pista num Course novo).
// Em c.decor, os tipos jangada, totem, engrenagem, fonte, cascata e templo são desenhados por cenarios/selva.js.
const H = (name, par, build) => ({ theme: 'selva', name, par, build });
const TAU = Math.PI * 2;

// Balsa que vai e volta entre dois cais, parada um terço do ciclo em cada um. As porteiras (duas na balsa, uma em
// cada cais) só baixam com a balsa encostada: quem chega cedo fica no cais, quem embarca não cai no meio do rio.
function jangada(c, x, z, w, L, amp, period, phase) {
  const k = t => {
      const u = Math.max(-1, Math.min(1, 2.2 * Math.sin((t / period + phase) * TAU)));
      return u * (1.5 - 0.5 * u * u);
    },
    i0 = c.bodies.length;
  c.box(x, -0.15, z, w, 0.3, L, { surf: 7, e: 0.2, look: 'platform', move: t => ({ p: [0, 0, -amp * k(t)] }) });
  for (const s of [-1, 1])
    c.box(x + s * (w / 2 - 0.07), 0.13, z, 0.14, 0.3, L, { look: 'platform', move: t => ({ p: [0, 0, -amp * k(t)] }) });
  const porteira = s => t => Math.max(0, Math.min(1, (s * k(t) - 0.8) / 0.2));
  for (const s of [-1, 1]) {
    const f = porteira(s);
    c.box(x, 0.14, z - s * (L / 2 - 0.08), w - 0.3, 0.3, 0.12, {
      look: 'platform',
      e: 0.25,
      move: t => ({ p: [0, -0.32 * f(t), -amp * k(t)] }),
    });
    c.box(x, 0.14, z - s * (amp + L / 2 + 0.12), w + 0.5, 0.3, 0.14, {
      look: 'platform',
      e: 0.25,
      move: t => ({ p: [0, -0.32 * f(t), 0] }),
    });
  }
  for (const b of c.bodies.slice(i0)) b.peca = true; // o cenário desenha a balsa inteira
  const cais = s => z - s * (amp + L / 2 + 0.12);
  c.decor.push({
    type: 'jangada',
    x,
    z,
    w,
    L,
    anda: t => -amp * k(t),
    porteiras: [-1, 1].flatMap(s => [
      { z: z - s * (L / 2 - 0.08), w: w - 0.3, abre: porteira(s) },
      { z: cais(s), w: w + 0.5, abre: porteira(s), fixa: true },
    ]),
  });
}

export default [
  H('Portões do templo', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.8).cap().go(12.4).go(3, { dy: 0.8 }).curve(40, 3).go(1).round(2.5).cup();
    c.hammer(0, -4.5, 2.4, 0.6, 2.4).hammer(0, -7.7, 2.4, 0.6, 2.4, 0, 0, 0.33).hammer(0, -10.9, 2.4, 0.6, 2.4, 0, 0, 0.66);
    c.coin(1.05, 0, -6.1).coin(-1.05, 0, -9.3).coin(1.05, 0, -12.2);
  }),
  H('Rio selvagem', 3, c => {
    c.tee(0, 0, 0);
    // cada rio corre para uma beira sem mureta: atravesse com força ou mire contra a corrente
    c.rect(-3.2, -17, 3.2, 1.5, 0, {
      open: [
        [1, 5.1, 8.3],
        [3, 5.5, 8.7],
      ],
    });
    c.belt(0, -5.2, 1.6, 3.2, 90, 0, 5.6).belt(0, -9.9, 1.6, 3.2, -90, 0, 5.6);
    c.decor.push(
      { type: 'fonte', x: -3.2, x2: 3.2, z: -5.2, w: 3.2, s: 1 },
      { type: 'fonte', x: 3.2, x2: -3.2, z: -9.9, w: 3.2, s: -1 },
      { type: 'pond', x: 5.9, z: -5.2, r: 2.5 },
      { type: 'pond', x: -5.9, z: -9.9, r: 2.5 },
    );
    c.way([0, 0, -3], [0, 0, -7.5], [0, 0, -12]).hole(1.7, 0, -15.2);
    c.cyl(0.95, 0, -12.6, 0.5, 0.9).cyl(-1.1, 0, -7.55, 0.4, 0.8);
    c.coins([2.5, 0, -7.55], [2.5, 0, -12.4], 3);
  }),
  H('Passagem secreta', 3, c => {
    c.tee(0, 0, 0);
    c.rect(-3.2, -8, 3.2, 1.5, 0);
    c.box(0, 0.25, -5, 2.6, 0.5, 0.5, { look: 'stone' });
    c.way([-1.9, 0, -4.8], [-2.3, 0, -6.9]);
    c.rect(-6.5, -19, -0.5, -11, 0);
    c.rect(1.2, -19, 5.2, -11, 0);
    c.cyl(-3.5, 0, -14.6, 0.5, 0.8);
    // verde: chega longe do copo. roxo: sala das moedas, com um cano laranja que sai apontado para o copo
    c.tele([-2.3, 0, -7.1], [-5.6, 0, -11.9], 0, 4)
      .tele([2.3, 0, -7.1], [2, 0, -11.9], 0, 4.5)
      .tele([4.3, 0, -17.8], [-1.9, 0, -12.2], 0, 5.2);
    c.box(3.2, 0.25, -15.6, 1.7, 0.5, 0.4, { look: 'stone' });
    c.coins([4.5, 0, -13.4], [4.5, 0, -15.8], 3);
    c.way([-5.6, 0, -12]).hole(-1.9, 0, -17.6);
  }),
  H('Dança dos totens', 2, c => {
    c.tee(0, 0, 0);
    c.poly(
      [
        [-1.4, 1.4],
        [1.4, 1.4],
        [1.4, -2],
        [4.2, -4.8],
        [4.2, -11.4],
        [1.6, -14],
        [-1.6, -14],
        [-4.2, -11.4],
        [-4.2, -4.8],
        [-1.4, -2],
      ],
      0,
    );
    // cinco totens em roda em volta do copo
    for (let i = 0; i < 5; i++) {
      const g = t => (i / 5 + t / 20) * TAU;
      c.cyl(0, 0, -8.2, 0.42, 0.55, {
        e: 1.25,
        look: 'bumper',
        move: t => ({ p: [Math.sin(g(t)) * 2.35, 0, -Math.cos(g(t)) * 2.35] }),
      });
      Object.assign(c.bodies.at(-1), { peca: true, visKick: 0 });
    }
    c.decor.push({ type: 'totem', x: 0, z: -8.2, r: 0 });
    c.cyl(0, 0, -3.9, 0.5, 1.1);
    c.way([1, 0, -4]).hole(0, 0, -8.2);
    c.coin(-3.5, 0, -8.2).coin(3.5, 0, -8.2).coin(0, 0, -13);
  }),
  H('Jangada sagrada', 3, c => {
    c.tee(0, 0, 0);
    c.rect(-3.8, -5, 3.8, 1.5, 0, { open: [[2]] });
    jangada(c, -2.15, -8.2, 2.9, 3.1, 1.63, 7, 0.75);
    jangada(c, 2.15, -8.2, 2.9, 3.1, 1.63, 7, 0.25);
    c.box(0, -0.2, -8.2, 0.6, 0.4, 6.36, { look: 'wood', surf: 7, e: 0.2 });
    c.decor.push({ type: 'pond', x: 0, z: -8.2, r: 5.4 }, { type: 'cascata', x: -10.4, z: -9.4, giro: 80, k: 0.9 });
    c.coins([0, 0, -6.4], [0, 0, -10], 3);
    c.way([1.9, 0, -4], [2.15, 0, -6.6], [2.15, 0, -11.8]);
    c.poly(
      [
        [-3.8, -11.4],
        [3.8, -11.4],
        [3.8, -15.6],
        [1.8, -17.6],
        [-1.8, -17.6],
        [-3.8, -15.6],
      ],
      0,
      { open: [[0]] },
    );
    c.cyl(0, 0, -13.6, 0.4, 0.9);
    c.hole(1.5, 0, -15.6);
  }),
  H('Chave de pedra', 2, c => {
    c.tee(0, 0, 0);
    c.rect(-3.2, -8.6, 3.2, 1.5, 0, { open: [[2, 3.6, 5.8]] });
    c.button(2.3, -3.8, 1, { r: 0.65 }).door(-1.5, -8.6, 2.2, 1);
    c.cyl(-0.4, 0, -4.4, 0.55, 1);
    c.way([2.2, 0, -3.8], [0.4, 0, -6.4], [-1.5, 0, -8]);
    c.path(-1.5, 0, -8.6, 0, 2.2).go(2.2).curve(50, 2.4).go(0.6).round(2.3).cup();
    c.coin(-2.6, 0, -1.6).coin(2.6, 0, -7.9).coin(-1.5, 0, -10);
  }),
  H('Pedras do rio', 3, c => {
    c.tee(0, 0, -1);
    // em frente: três pedras que somem. pela direita: a margem, com a correnteza contra
    c.path(0, 0, 0, 0, 2.6).cap().go(3.6).end();
    const z1 = -3.6 - Math.sqrt(2.6 ** 2 - 1.3 ** 2),
      m1 = c.mouth(0, z1, 2.6, 0, 2.2),
      m2 = c.mouth(0, z1, 2.6, 90, 2.4),
      V = 6.9,
      z2 = m1[1] - V - Math.sqrt(2.8 ** 2 - 1.1 ** 2);
    c.arena(0, z1, 2.6, {
      open: [
        [180, 2.6],
        [0, 2.2],
        [90, 2.4],
      ],
    });
    c.way([0, 0, z1]);
    const L = z1 - z2 - 6.2;
    c.path(m2[0], 0, m2[1], 90, 2.4)
      .go(0.8)
      .curve(-90, 3.1)
      .at((c, q) => c.belt(q.x, q.z - L / 2, 1.2, L / 2 - 0.6, 180, 0, 2.4))
      .go(L)
      .curve(-90, 3.1)
      .go(m2[0] + 0.8 - c.mouth(0, z2, 2.8, 90, 2.4)[0])
      .end();
    c.arena(0, z2, 2.8, {
      open: [
        [180, 2.2],
        [90, 2.4],
      ],
    });
    for (let i = 0; i < 3; i++) c.blink(0, m1[1] - (i * V) / 3, 2.2, V / 3, 0, { period: 3.4, on: 0.62, phase: -i * 0.1 });
    c.coins([0, 0, m1[1] - 1.1], [0, 0, m1[1] - V + 1.1], 3);
    c.decor.push({ type: 'pond', x: 0.4, z: m1[1] - V / 2, r: 3.5 }, { type: 'cascata', x: -8.4, z: m1[1] - V / 2, giro: 90, k: 0.85 });
    c.hole(-1.3, 0, z2 - 0.8);
  }),
  H('Porta dos ecos', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.6).cap().go(7).end(true);
    c.portal([0, 0, -6.2, 180], [7, 0, -4.6, 0]);
    c.way([0, 0, -6.2]);
    c.path(7, 0, -3.6, 0, 2.6).cap().go(3.4).go(2.4, { kick: 0.62 }).end();
    // o portal devolve a velocidade da entrada: forte voa a muralha, fraco cai antes dela e dá a volta
    c.rect(3.4, -23, 10.6, -9.4, -1.2, { h: 0.6 });
    c.box(6, -0.9, -14.5, 5.2, 0.7, 0.5, { look: 'stone' });
    c.way([7, -1.2, -12.5], [9.6, -1.2, -14.4], [9.6, -1.2, -16.2]);
    c.cyl(9.4, -1.2, -18.6, 0.5, 0.9);
    c.coins([5, -1.2, -16.6], [6.4, -1.2, -16.6], 3);
    c.hole(5.4, -1.2, -20.4);
  }),
  H('Engrenagem do sol', 3, c => {
    c.tee(0, 0, -1);
    const V = 6,
      zc = -5 - V / 2;
    // em frente, a volta longa. Parar em cima da ponte e deixar que ela vire leva direto ao copo, à direita
    c.path(0, 0, 0, 0, 2.4)
      .cap()
      .go(5)
      .turnbridge(V, { w: 2.1, period: 4.5, hold: 0.45 })
      .go(1.4)
      .curve(90, 2.7)
      .go(2)
      .curve(90, 2.7)
      .go(0.9)
      .end();
    const x2 = 2 * 2.7 + 2,
      R = 2.7,
      z2 = -5 - V - 1.4 + 0.9 + Math.sqrt(R * R - 1.44);
    c.arena(x2, z2, R, {
      open: [
        [0, 2.4],
        [-90, 2.2],
      ],
    });
    const m = c.mouth(x2, z2, R, -90, 2.2),
      q = c.path(V / 2, 0, zc, 90, 2.2);
    q.noguide = true;
    q.go(m[0] - V / 2).end();
    c.coins([V / 2 + 0.5, 0, zc], [m[0] - 0.2, 0, zc], 3);
    c.decor.push({ type: 'pond', x: 0, z: zc, r: 3.4 }, { type: 'engrenagem' });
    c.hole(x2 + 0.6, 0, z2 + 0.6);
  }),
  H('Templo das raízes', 5, c => {
    c.tee(1.2, 0, 0);
    // pátio: a linha que passa pelo botão 1 é a mesma que entra na rampa da direita. À esquerda, a língua de pedra
    // sem beira pula um andar inteiro
    c.rect(-4.5, -7, 4.5, 2, 0, {
      open: [
        [2, 0.5, 2.9],
        [2, 7.2, 8.4],
      ],
    });
    c.button(2, -3.4, 1, { r: 0.6 }).door(2.8, -7, 2.4, 1);
    c.way([2, 0, -3.4]);
    c.path(2.8, 0, -7, 0, 2.4).go(4, { dy: 1.2 }).end();
    // primeiro andar: o botão 2 estende a ponte
    c.rect(-2.2, -17.6, 4.5, -11, 1.2, {
      open: [
        [0, 3.8, 6.2],
        [2, 2.9, 5.3],
      ],
    });
    c.button(2.8, -13.8, 2, { y: 1.2, r: 0.7 });
    c.way([2.8, 1.2, -13.8], [0.6, 1.2, -16.6]);
    c.path(0.4, 1.2, -17.6, 0, 2.4).swbridge(2.2, 2).go(2.8, { dy: 1.2 }).end();
    // segundo andar: um portão no ritmo guarda o topo
    c.rect(-4.5, -28, 4.5, -22.6, 2.4, {
      open: [
        [0, 0.6, 1.8],
        [0, 3.7, 6.1],
        [2, 3.2, 5.8],
      ],
    });
    c.path(0, 2.4, -28, 0, 2.6).gate({ period: 3.2, open: 0.5 }).go(3, { dy: 1 }).round(2.6).cup();
    c.boost(-3.3, -6.1, 0, 0, 13, 0.55, 0.8);
    const a = c.path(-3.3, 0, -7, 0, 1.2);
    a.noguide = true;
    a.walls(false, true).go(15.6, { dy: 2.4 }).end();
    c.coins([-3.3, 0.55, -12], [-3.3, 1.9, -17.8], 4);
    // degraus: [x0, x1, z0, z1, altura], sempre abaixo da saia da pista
    c.decor.push({
      type: 'templo',
      x: 0,
      fim: -44,
      degraus: [
        [-9.5, 9.5, -43, -12.5, -0.05],
        [-2.3, 7.2, -42, -11.2, 0.6],
        [-7, 7, -41, -22.9, 1.8],
        [-5, 5, -40, -31.2, 2.8],
      ],
      topo: [0, 2.8, -38],
      tochas: [
        [-3.6, 2.8, -32],
        [3.6, 2.8, -32],
        [5.8, 1.8, -23.8],
        [-5.8, 1.8, -23.8],
        [6, 0.6, -12],
      ],
      estatuas: [
        [5.7, 1.8, -28, -0.5],
        [-5.8, 1.8, -28, 0.5],
      ],
    });
  }),
];
