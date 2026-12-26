// Buracos deste mundo. H(nome, par, função que monta a pista num Course novo).
const H = (name, par, build) => ({ theme: 'selva', name, par, build });

export default [
  H('Portões do templo', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.8).cap().go(13).go(3, { dy: 0.8 }).go(1).round(2.6).cup();
    c.hammer(0, -4.5, 2.4, 0.6, 2.4).hammer(0, -7.7, 2.4, 0.6, 2.4, 0, 0, 0.33).hammer(0, -10.9, 2.4, 0.6, 2.4, 0, 0, 0.66);
  }),
  H('Rio selvagem', 2, c => {
    c.tee(0, 0, 0);
    c.rect(-3, -13, 3, 1.5, 0);
    c.belt(0, -5.2, 1.1, 3, 90, 0, 3.2).belt(0, -8.8, 1.1, 3, -90, 0, 3.2);
    c.way([0, 0, -3], [0, 0, -7]).hole(1.4, 0, -11.6);
    c.cyl(-1.2, 0, -11, 0.4, 0.8).cyl(0.2, 0, -7, 0.35, 0.8);
  }),
  H('Passagem secreta', 3, c => {
    c.tee(0, 0, 0);
    c.rect(-3.2, -8, 3.2, 1.5, 0);
    c.box(0, 0.25, -5, 2.6, 0.5, 0.5, { look: 'stone' });
    c.way([-1.9, 0, -4.8], [-2.3, 0, -6.9]);
    c.rect(-6.5, -19, -0.5, -11, 0);
    c.rect(1.2, -19, 5.2, -11, 0);
    c.cyl(-3.5, 0, -14.6, 0.5, 0.8);
    c.tele([-2.3, 0, -7.1], [-5.6, 0, -11.9], 0, 4).tele([2.3, 0, -7.1], [2, 0, -11.9], 0, 6.5).tele([4.4, 0, -18], [-5.6, 0, -11.9], 0, 4);
    c.way([-5.6, 0, -12]).hole(-1.9, 0, -17.6);
  }),
  H('Dança dos totens', 3, c => {
    c.tee(0, 0, 0);
    c.poly(
      [
        [-1.4, 1.4],
        [1.4, 1.4],
        [1.4, -2],
        [4, -4.5],
        [4, -11],
        [1.6, -13.4],
        [-1.6, -13.4],
        [-4, -11],
        [-4, -4.5],
        [-1.4, -2],
      ],
      0,
    );
    for (const [x, z] of [
      [0, -4.6],
      [-1.7, -6.3],
      [1.7, -6.3],
      [0, -8],
      [-2.7, -8.6],
      [2.7, -8.6],
    ])
      c.bumper(x, z);
    c.way([0.9, 0, -5.4], [0.9, 0, -7.6]).hole(0, 0, -11.4);
  }),
  H('Jangada sagrada', 4, c => {
    c.tee(0, 0, -1);
    const a = c.path(0, 0, 0, 0, 3).cap().go(4);
    a.end();
    c.platform(0, 0, -7.5, 2.6, 2.4, [0, 0, 2.2], 7);
    c.box(-1.25, 0.12, -7.5, 0.12, 0.24, 2.4, {
      look: 'platform',
      move: t => ({ p: [0, 0, 2.2 * Math.max(-1, Math.min(1, 1.5 * Math.sin((t / 7) * Math.PI * 2)))] }),
    });
    c.box(1.25, 0.12, -7.5, 0.12, 0.24, 2.4, {
      look: 'platform',
      move: t => ({ p: [0, 0, 2.2 * Math.max(-1, Math.min(1, 1.5 * Math.sin((t / 7) * Math.PI * 2)))] }),
    });
    c.decor.push({ type: 'pond', x: 0, z: -7.5, r: 4.4 });
    c.path(0, 0, -11, 0, 3).go(3).curve(-70, 3).go(2).round(2.4).cup();
  }),
];
