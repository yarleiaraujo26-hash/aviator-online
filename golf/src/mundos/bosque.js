// Buracos deste mundo. H(nome, par, função que monta a pista num Course novo).
const H = (name, par, build) => ({ theme: 'bosque', name, par, build });

export default [
  H('Primeira tacada', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(6).go(3, { hump: 0.45 }).go(3).round(2.5).cup(0, -0.3);
  }),
  H('Cotovelo', 2, c => {
    c.tee(0, 0, 0);
    c.poly(
      [
        [-1.6, 1.4],
        [1.6, 1.4],
        [1.6, -7],
        [9, -7],
        [9, -10.4],
        [0.4, -10.4],
        [-1.6, -8.4],
      ],
      0,
    );
    c.way([0, 0, -8.2], [2, 0, -8.7]).hole(7.6, 0, -8.7);
    c.bumper(4.6, -7.9, 0, 0.35);
  }),
  H('O moinho', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(9).go(3, { dy: 0.7 }).go(2).round(2.6).cup();
    c.windmill(0, -6.5, 0, 1.0, 3);
  }),
  H('Ponte do lago', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3.2)
      .cap()
      .go(4)
      .width(1.2, 0.8)
      .walls(false)
      .go(4.5)
      .walls(true)
      .width(3.2, 0.8)
      .go(1)
      .curve(60, 3)
      .go(1.5)
      .round(2.3)
      .cup();
    c.decor.push({ type: 'pond', x: 0, z: -7, r: 3.4 });
  }),
  H('Atalho ou desvio', 3, c => {
    c.tee(0, 0, 0);
    // rota segura em S pela direita, salto direto pela frente
    c.poly(
      [
        [-1.8, 1.6],
        [4.6, 1.6],
        [4.6, -3],
        [-1.8, -3],
      ],
      0,
      {
        open: [
          [2, 0.2, 3.0],
          [2, 4.9, 6.3],
        ],
      },
    );
    c.path(3, 0, -3, 0, 2.8).go(4).curve(35, 3).go(2).curve(-70, 3.4).go(2.6).curve(35, 3).go(1.2).end();
    const y = 0,
      a = c.guide.at(-1),
      z = a[2];
    c.poly(
      [
        [-2.2, z],
        [a[0] + 1.4, z],
        [a[0] + 1.4, z - 4.4],
        [-2.2, z - 4.4],
      ],
      y,
      {
        open: [
          [0, a[0] - 1.4 + 2.2, a[0] + 1.4 + 2.2],
          [0, 1.3, 3.1],
        ],
      },
    );
    const s = c.guide.length;
    const q = c.path(-0.95, 0, -3, 0, 1.4).go(2.2, { kick: 0.55 });
    q.noguide = true;
    q.end();
    c.guide.length = s;
    const q2 = c
      .path(0, 0, z + 5, 0, 1.8)
      .walls(true)
      .go(5);
    q2.noguide = true;
    q2.end();
    c.guide.length = s;
    c.way([a[0] - 1, 0, z - 2.2]).hole(-0.9, 0, z - 2.4);
  }),
];
