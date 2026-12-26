// Buracos deste mundo. H(nome, par, função que monta a pista num Course novo).
const H = (name, par, build) => ({ theme: 'vento', name, par, build });
const rad = g => (g * Math.PI) / 180;
// Vento com o desenho deste mundo (cenarios/vento.js): riscos, bandeirolas e birutas seguem a força real.
const sopra = (c, x0, z0, x1, z1, f, { y0 = -1, y1 = 5, period = 0 } = {}) => {
  c.wind(x0, z0, x1, z1, f, y0, y1, period);
  c.winds.at(-1).peca = true;
};
// Vento que vira: sopra para um lado meio período e para o outro no resto, passando pela calmaria
const vira = (c, x0, z0, x1, z1, f, period, o) => {
  sopra(c, x0, z0, x1, z1, f, { ...o, period });
  sopra(
    c,
    x0,
    z0,
    x1,
    z1,
    f.map(v => -v),
    { ...o, period: -period },
  );
};
const enfeite = (c, type, x, y, z, o = {}) => c.decor.push({ type, x, y, z, ...o });

export default [
  // Duas molas: a larga cai longe do copo; a estreita, no fim, cai ao lado dele e passa pelas moedas no ar
  H('Trampolim', 2, c => {
    c.tee(0, 0, 0);
    c.disc(0, -2.6, 3.4, 0);
    c.jump(-1.25, -4.5, 0, 6.3, { dy: 1.4, elev: 72, r: 0.62 });
    c.jump(1.35, -4.7, 3, 8.2, { dy: 1.4, elev: 72, r: 0.42 });
    c.disc(0, -12, 3.9, 1.4);
    c.way([-1.25, 0, -4.5], [-1.25, 1.4, -10.8]).hole(0, 1.4, -13.4);
    c.coin(1.35, 4.3, -6.3).coin(1.45, 6.3, -8.7).coin(1.55, 3.3, -11.7);
  }),
  // O ventilador empurra para o lado sem mureta
  H('Vento cruzado', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3.2).cap().go(3).walls(true, false).go(7).walls(true).go(2).curve(-50, 3).go(1).round(2.5).cup(0.9, -0.9);
    sopra(c, -1.6, -9.8, 1.6, -3.2, [3.4, 0, 0], { period: 5 });
    c.coins([1.15, 0, -4.6], [1.15, 0, -8.6], 3);
    enfeite(c, 'turbina', -3.4, 0, -6.5, { h: 90, v: 0 });
  }),
  // Dois saltos em rumos diferentes; o segundo tem vento a favor
  H('Arquipélago', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.8)
      .cap()
      .go(3)
      .go(1.8, { kick: 0.42 })
      .gap(2.6, -0.42)
      .width(3.4, 0.5)
      .go(0.6)
      .arena(3.1, 50, { wOut: 2.8 })
      .go(1)
      .go(1.8, { kick: 0.42 })
      .gap(3, -0.42)
      .width(3.4, 0.5)
      .go(1.2)
      .round(3)
      .cup();
  }),
  // Descida em volta do farol: por fora é mais longe, mas a curva leva a bola
  H('Espiral do farol', 3, c => {
    c.tee(0, 3, -1);
    c.path(0, 3, 0, 0, 2.2).cap().go(4).curve(360, 3.6, { dy: -1.5 }).curve(180, 3.6, { dy: -1.0 }).go(3, { dy: -0.5 }).round(2.4).cup();
    // moedas na linha de dentro, colada no farol
    for (const g of [75, 100, 125]) c.coin(3.6 - 2.85 * Math.cos(rad(g)), 3 - g / 240, -4 - 2.85 * Math.sin(rad(g)));
    enfeite(c, 'farol', 3.6, 6.1, -4, { r: 1.25 });
  }),
  // Copo no alto do morro, com vento que troca de lado
  H('Topo do mundo', 4, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3)
      .cap()
      .go(4)
      .arena(4.2, null, { bowl: { r: 3.3, d: -1.2, flat: 1.1 }, h: 0.5 });
    const [x, y, z] = c.guide.pop();
    c.hole(x, y, z);
    c.coin(x - 1.5, 0, z - 3.4).coin(x, 0, z - 3.72).coin(x + 1.5, 0, z - 3.4);
    vira(c, x - 4.2, z - 4.2, x + 4.2, z + 3, [1.7, 0, 0], 6);
  }),
  H('Carona de balão', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.8).cap().go(3.4).arena(3.3, 0, { wOut: 2.6 }).lift(2.6, 2, { period: 6 }).go(1.2).curve(90, 2.4).go(1.6).round(2.9).cup();
    const [gx, , gz] = c.cup,
      mx = 2.05,
      mz = -6.4;
    const d = Math.hypot(gx - mx, gz - mz) - 0.6,
      g = (Math.atan2(gx - mx, -(gz - mz)) * 180) / Math.PI;
    c.jump(mx, mz, g, d, { dy: 2, elev: 70, r: 0.42 });
    c.cyl(1.5, 0, -7.4, 0.26, 0.5).cyl(1.5, 0, -5.4, 0.26, 0.5);
  }),
  // Reta curta sem mureta, com vento que vira a cada 3 s, ou o túnel abrigado, que sai longe do copo
  H('Cata-vento', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.8).cap().go(3).end();
    c.rect(-5.4, -6.6, 1.7, -3, 0, {
      open: [
        [0, 4, 6.8],
        [2, 0.4, 3],
        [2, 4.8, 7],
      ],
    });
    c.path(0, 0, -6.6, 0, 2.6).walls(false).go(9.4).end();
    const q = c.path(-4.2, 0, -6.6, 0, 2.2);
    q.noguide = true;
    q.go(1.4).tunnel(6.2).go(1.8).end();
    c.rect(-5.4, -21.4, 4.4, -16, 0, {
      open: [
        [0, 0.1, 2.3],
        [0, 4.1, 6.7],
      ],
    });
    c.bumper(1.6, -18).bumper(1.9, -19.9);
    c.way([0.1, 0, -18.6]).hole(3.1, 0, -19);
    c.coin(0.95, 0, -8.6).coin(-0.95, 0, -11).coin(0.95, 0, -13.4);
    vira(c, -1.7, -15.8, 1.7, -6.8, [3.1, 0, 0], 6);
  }),
  // Rampa e corrente de ar que segura a bola no alto: dá para planar por cima do mar. Pela ponte giratória é seguro e longo.
  H('Planador', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.8).cap().go(2.6).arena(3, 0, { open: [[-90, 2.4]] }).go(1).go(2, { kick: 0.6 }).end();
    const z = c.guide.at(-1)[2],
      zb = z - 13;
    c.arena(0, zb, 4.2, { open: [[-90, 2.4]] });
    c.way([0, 0, z - 9.4]).hole(1.3, 0, zb - 1);
    const [x0, z0] = c.mouth(0, z + 5.654, 3, -90, 2.4),
      [x1] = c.mouth(0, zb, 4.2, -90, 2.4),
      q = c.path(x0, 0, z0, -90, 2.4);
    q.noguide = true;
    q.go(1.9).curve(90, 2.4).go(3).turnbridge(4.8, { period: 4.5, hold: 0.55 });
    const zq = q.p[2];
    q.go(zq - zb - 2.4)
      .curve(90, 2.4)
      .go(x1 - q.p[0])
      .end();
    c.coin(-0.35, 1.25, z - 1.7).coin(-0.2, 1.85, z - 4.8).coin(0.25, 1.35, z - 7.9);
    sopra(c, -3, z - 9, 3, z, [0, 8.6, 0], { y0: -0.4, y1: 7 });
    sopra(c, -3, z - 9, 3, z, [1.3, 0, 0], { y0: -0.4, y1: 7 });
  }),
  // Fosso em anel com três travessias; o vento gira em volta e a calmaria fica no meio
  H('Olho do furacão', 3, c => {
    const R = 6.5,
      r0 = 2.5,
      r1 = 3.7,
      z0 = -3.2 - Math.sqrt(R * R - 1.96),
      // travessias: [rumo, largura]
      pontes = [
        [-100, 1.8],
        [55, 1.8],
        [146, 0.95],
      ],
      fosso = [];
    let mureta;
    pontes
      .sort((a, b) => a[0] - b[0])
      .forEach(([g, w], i) => {
        const [g2, w2] = pontes[(i + 1) % 3],
          fim = g2 + (i === 2 ? 360 : 0),
          arco = r => {
            const a = rad(g) + Math.asin(w / 2 / r),
              b = rad(fim) - Math.asin(w2 / 2 / r),
              n = Math.ceil((b - a) / 0.16);
            return [...Array(n + 1)].map((_, k) => a + ((b - a) * k) / n).map(t => [Math.sin(t) * r, z0 - Math.cos(t) * r]);
          };
        fosso.push([...arco(r1), ...arco(r0).reverse()]);
        // o trecho de frente para a saída tem mureta: tacada direta volta em vez de cair
        if (i === 2) mureta = arco(r1);
      });
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.8)
      .cap()
      .go(3.2)
      .arena(R, null, { bowl: { r: 1.7, d: 0.3, flat: 0.4 }, holes: fosso, holeWalls: false });
    c.wall(mureta.map(([x, z]) => ({ p: [x, 0, z], u: [0, 1, 0] })));
    c.guide.pop();
    c.way([-3.4, 0, z0 + 3.4], [-4.8, 0, z0], [-2.4, 0, z0]).hole(0, -0.3, z0);
    c.coin(1.73, 0, z0 + 2.57).coin(1.9, 0, z0 - 5.2).coin(4.2, 0, z0 - 3.6);
    const f = 3,
      o = { period: 5 };
    sopra(c, -2.5, z0 + 2.5, R, z0 + R, [-f, 0, 0], o);
    sopra(c, -R, z0 - 2.5, -2.5, z0 + R, [0, 0, -f], o);
    sopra(c, -R, z0 - R, 2.5, z0 - 2.5, [f, 0, 0], o);
    sopra(c, 2.5, z0 - R, R, z0 + 2.5, [0, 0, f], o);
  }),
  // O arquipélago inteiro: salto com vento a favor, ponte giratória, balão e a passarela até o alto do farol.
  // Quem acerta a hora do canhão sobe direto.
  H('Luz do farol', 4, c => {
    c.tee(0, 0, -1);
    const p = c.path(0, 0, 0, 0, 2.8).cap().go(3).go(2, { kick: 0.5 }).gap(4.4, -0.5);
    sopra(c, -2, -9.6, 2, -4.8, [0, 0, -2.4], { y0: -1, y1: 5 });
    p.width(3.6, 0.6).go(0.6).arena(3.6, -55, { wOut: 2.4, open: [[62, 1.7]] });
    const [ax, , az] = p.center;
    p.go(1)
      .turnbridge(4.8, { period: 4.2, hold: 0.6, w: 1.7 })
      .go(0.8)
      .arena(3, 95, { wOut: 2.4 })
      .lift(2.6, 2.4, { period: 6 })
      .go(1.4)
      .curve(50, 3)
      .go(2.5)
      .end();
    // alto do farol
    const q = p._q(),
      R = 3.1,
      k = Math.sqrt(R * R - 1.44),
      x = q.x + Math.sin(rad(q.h)) * k,
      z = q.z - Math.cos(rad(q.h)) * k;
    c.arena(x, z, R, { y: q.y, open: [[q.h + 180, q.w]], h: 0.55 });
    c.hole(x + 1.3, q.y, z - 0.9);
    for (const g of [-150, -110, -70]) c.coin(x + 2.55 * Math.sin(rad(g)), q.y, z - 2.55 * Math.cos(rad(g)));
    enfeite(c, 'alto', x, q.y, z, { r: R });
    // ilhota do canhão, à direita
    const [bx, , bz] = c.mouth(ax, az, 3.6, 62, 1.7).toSpliced(1, 0, 0),
      t = c.path(bx, 0, bz, 62, 1.7);
    t.noguide = true;
    t.go(1.4).round(1.45);
    const [cx, , cz] = t.center;
    t.end();
    c.cannon(cx, cz, (Math.atan2(x - cx, cz - z) * 180) / Math.PI, Math.hypot(x - cx, z - cz) - 0.6, { dy: q.y, elev: 70, sweep: 30, period: 5 });
  }),
];
