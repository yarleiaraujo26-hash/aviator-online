// Buracos deste mundo. H(nome, par, função que monta a pista num Course novo).
// Em c.decor, os tipos 'jangada', 'totem', 'estatua', 'arco', 'tocha', 'cascata', 'templo' são desenhados por cenarios/selva.js.
const H = (name, par, build) => ({ theme: 'selva', name, par, build });
const TAU = Math.PI * 2;

// Balsa que vai e volta entre dois cais, parada um quarto do ciclo em cada um. As porteiras só baixam no cais: quem
// embarca não passa direto nem cai no meio do rio.
function jangada(c, x, z, w, L, amp, period, phase) {
  const k = t => Math.max(-1, Math.min(1, 1.5 * Math.sin((t / period + phase) * TAU))),
    i0 = c.bodies.length;
  c.platform(x, 0, z, w, L, [0, 0, -amp], period, phase);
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
  }
  for (const b of c.bodies.slice(i0)) b.peca = true; // o cenário desenha a balsa inteira
  c.decor.push({ type: 'jangada', x, z, w, L, anda: t => -amp * k(t), abre: [porteira(-1), porteira(1)] });
}

export default [
  H('Portões do templo', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.8).cap().go(12.4).go(3, { dy: 0.8 }).curve(40, 3).go(1).round(2.5).cup();
    c.hammer(0, -4.5, 2.4, 0.6, 2.4).hammer(0, -7.7, 2.4, 0.6, 2.4, 0, 0, 0.33).hammer(0, -10.9, 2.4, 0.6, 2.4, 0, 0, 0.66);
    c.coin(1.05, 0, -6.1).coin(-1.05, 0, -9.3).coin(1.05, 0, -12.2);
  }),
  H('Rio selvagem', 2, c => {
    c.tee(0, 0, 0);
    // cada rio corre para uma beira sem mureta: atravesse com força ou mire contra a corrente
    c.rect(-3.2, -17, 3.2, 1.5, 0, {
      open: [
        [1, 5.1, 8.3],
        [3, 5.5, 8.7],
      ],
    });
    c.belt(0, -5.2, 1.6, 3.2, 90, 0, 5.6).belt(0, -9.9, 1.6, 3.2, -90, 0, 5.6);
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
  H('Dança dos totens', 3, c => {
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
    jangada(c, -2.15, -8.2, 2.9, 3.1, 1.63, 8, 0.75);
    jangada(c, 2.15, -8.2, 2.9, 3.1, 1.63, 8, 0.25);
    c.box(0, -0.2, -8.2, 0.8, 0.4, 6.36, { look: 'wood', surf: 7, e: 0.2 });
    c.decor.push({ type: 'pond', x: 0, z: -8.2, r: 5.4 });
    c.coins([0, 0, -6.4], [0, 0, -10], 3);
    c.way([0, 0, -4.4], [0, 0, -11.6]);
    c.rect(-3.8, -14.4, 3.8, -11.4, 0, { open: [[0], [2, 2.3, 5.3]] });
    c.cyl(0, 0, -13.2, 0.4, 0.9);
    c.path(0, 0, -14.4, 0, 3).go(0.6).curve(-70, 3).go(1).round(2.4).cup();
  }),
  H('Chave de pedra', 2, c => {
    c.tee(0, 0, 0);
    c.rect(-3.2, -8.6, 3.2, 1.5, 0, { open: [[2, 3.6, 5.8]] });
    c.button(2.5, -3.6, 1).door(-1.5, -8.6, 2.2, 1);
    c.cyl(-0.4, 0, -4.4, 0.55, 1);
    c.way([1.5, 0, -3.6], [0, 0, -6.6], [-1.5, 0, -7.8]);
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
    c.decor.push({ type: 'pond', x: 0.4, z: m1[1] - V / 2, r: 3.5 });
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
    c.hole(x2 + 0.6, 0, z2 + 0.6);
  }),
  H('Templo das raízes', 5, c => {
    c.tee(0, 0, 0);
    // pátio: o botão 1 abre a rampa da direita; a língua de pedra à esquerda, sem beira, pula um andar inteiro
    c.rect(-4.5, -7, 4.5, 2, 0, {
      open: [
        [2, 0.6, 2.8],
        [2, 7.2, 8.4],
      ],
    });
    c.button(2.8, -3.8, 1, { r: 0.6 }).door(2.8, -7, 2.2, 1);
    c.cyl(1.3, 0, -1.9, 0.5, 1);
    c.way([2.2, 0, -3], [2.8, 0, -4.4]);
    c.path(2.8, 0, -7, 0, 2.2).go(4, { dy: 1.2 }).end();
    // primeiro andar: o botão 2 estende a ponte
    c.rect(-2.2, -18.4, 4.5, -11, 1.2, {
      open: [
        [0, 3.9, 6.1],
        [2, 2.9, 5.1],
      ],
    });
    c.button(2.8, -13.6, 2, { y: 1.2, r: 0.6 });
    c.cyl(1.6, 1.2, -16.1, 0.4, 0.9);
    c.way([2.8, 1.2, -13.6], [0.5, 1.2, -17]);
    c.path(0.5, 1.2, -18.4, 0, 2.2).swbridge(2.2, 2).go(2.8, { dy: 1.2 }).end();
    // segundo andar
    c.rect(-4.5, -29.4, 4.5, -23.4, 2.4, {
      open: [
        [0, 0.6, 1.8],
        [0, 3.9, 6.1],
        [2, 3.4, 5.6],
      ],
    });
    c.cyl(0.3, 2.4, -26.4, 0.5, 0.9);
    c.path(0, 2.4, -29.4, 0, 2.2).gate({ period: 3.2, open: 0.5 }).go(3, { dy: 1 }).round(2.6).cup();
    c.boost(-3.3, -6.1, 0, 0, 13, 0.55, 0.8);
    const a = c.path(-3.3, 0, -7, 0, 1.2);
    a.noguide = true;
    a.walls(false, true).go(16.4, { dy: 2.4 }).end();
    c.coins([-3.3, 0.55, -12], [-3.3, 1.85, -18.4], 4);
    c.decor.push({ type: 'templo', x: 0, z: -20 });
  }),
];
