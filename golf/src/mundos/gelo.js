// Buracos deste mundo. H(nome, par, função que monta a pista num Course novo).
const H = (name, par, build) => ({ theme: 'gelo', name, par, build });

export default [
  H('Pista lisa', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(3.5).surf('ice').go(3).curve(45, 4).curve(-45, 4).go(2).surf('grass').go(1.5).round(2.4).cup();
  }),
  H('Looping polar', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(3).width(1.5, 1).go(3).loop(1.35, 2.3).go(3).width(3, 1).go(1.5).round(2.8).cup();
    c.boost(0, -5, 0, 0, 12.5, 0.6, 0.9);
  }),
  H('Tobogã', 2, c => {
    const tube = (u, v) => 0.75 * v * v;
    c.tee(0, 3.2, -1);
    c.path(0, 3.2, 0, 0, 2.8)
      .cap()
      .go(3)
      .go(0.8, { h: (u, v) => 0.75 * v * v * u })
      .surf('ice')
      .go(5, { dy: -1.6, h: tube })
      .go(5, { dy: -1.6, h: tube })
      .go(0.8, { h: (u, v) => 0.75 * v * v * (1 - u) })
      .surf('grass')
      .go(3)
      .round(3)
      .cup();
  }),
  H('Lago congelado', 4, c => {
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
  }),
  H('Duplo looping', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3)
      .cap()
      .go(2.5)
      .width(1.5, 1)
      .go(3)
      .loop(1.2, 2.1)
      .go(4)
      .loop(1.2, 2.1)
      .go(2)
      .width(3, 1)
      .surf('ice')
      .go(3)
      .surf('grass')
      .curve(60, 3)
      .go(1)
      .round(2.4)
      .cup();
    c.boost(0, -4.6, 0, 0, 12, 0.6, 0.9).boost(2.1, -8.6, 0, 0, 12, 0.6, 0.9);
  }),
];
