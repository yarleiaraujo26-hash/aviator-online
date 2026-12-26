// Buracos deste mundo. H(nome, par, função que monta a pista num Course novo).
const H = (name, par, build) => ({ theme: 'vento', name, par, build });

export default [
  H('Trampolim', 2, c => {
    c.tee(0, 0, 0);
    c.rect(-2, -6, 2, 1.5, 0);
    c.spring(-1, -4.9, [0, 8, -4.2], 0, 0.6).spring(1, -4.9, [0, 8, -4.2], 0, 0.6);
    c.rect(-2.6, -15, 2.6, -7, 1.4);
    c.way([0.9, 0, -4.9], [0.9, 1.4, -8]).hole(0, 1.4, -13);
  }),
  H('Vento cruzado', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3.2).cap().go(3).walls(true, false).go(7).walls(true).go(2).curve(-50, 3).go(1).round(2.4).cup();
    c.wind(-1.6, -9.6, 1.6, -3.4, [3.4, 0, 0], -1, 3, 5);
    c.decor.push({ type: 'fan', x: -2.6, y: 0, z: -6.5, h: 90 });
  }),
  H('Arquipélago', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.8)
      .cap()
      .go(3)
      .go(1.8, { kick: 0.42 })
      .gap(2.6, -0.42)
      .width(3.4, 0.5)
      .go(3.2)
      .go(1.8, { kick: 0.42 })
      .gap(2.6, -0.42)
      .go(4)
      .round(2.8)
      .cup();
    c.decor.push({ type: 'fan', x: 3, y: 0, z: -13, h: -90 });
  }),
  H('Espiral do farol', 2, c => {
    c.tee(0, 3, -1);
    c.path(0, 3, 0, 0, 2.2).cap().go(4).curve(360, 3.6, { dy: -1.5 }).curve(180, 3.6, { dy: -1.0 }).go(3, { dy: -0.5 }).round(2.4).cup();
    c.decor.push({ type: 'tower', x: 3.6, z: -4 });
  }),
  H('Topo do mundo', 3, c => {
    c.tee(0, 0, -1);
    const cone = z0 => (u, v) => {
      const x = v * 3,
        z = u * 6 - 3,
        r = Math.hypot(x, z);
      const k = Math.max(0, Math.min(1, (3 - r) / 2));
      return 1.0 * k * k * (3 - 2 * k);
    };
    const p = c.path(0, 0, 0, 0, 3).cap().go(4).width(6, 1.5).go(1).go(6, { h: cone() }).go(1.5);
    p.noguide = true;
    p.end(true);
    c.way([0, 0, -4], [0, 0, -6.5]).hole(0, 1.0, -9.5);
    c.wind(-3, -13, 3, -5, [0, 0, 1.6], -1, 3, 6);
  }),
];
