// Buracos de desempate: uma tacada só, vale parar perto do copo. Todos dão para acertar de primeira, mas quase nunca.
// Regra de desenho: a bola que erra por pouco precisa parar perto, e a que erra por muito, longe. Nada de sorte com relógio.
const H = (theme, name, build) => ({ theme, name, par: 1, esp: true, build });

export default [
  // morro: fraco volta, forte passa do copo e desce do outro lado
  H('bosque', 'Coroa do morro', c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.6).cap().go(7).go(5, { dy: 1 }).curve(28, 9).go(3).end();
    const g = c.guide.at(-1),
      a = (28 * Math.PI) / 180,
      x = g[0] + Math.sin(a) * 4.4,
      z = g[2] - Math.cos(a) * 4.4;
    c.arena(x, z, 4.5, { y: 1, open: [[208, 2.6]], bowls: [{ x, z, r: 3.6, d: -0.55, flat: 0.55 }] });
    c.way([x, 1.55, z]).hole(x, 1.55, z);
  }),
  // salto com a força certa; quem voa demais vai ao fundo da praça
  H('canion', 'Salto do abismo', c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(5).go(2.4, { kick: 0.62 }).gap(3.4, -0.62).end();
    c.rect(-4.5, -26, 4.5, -10.8, 0, { open: [[0]] });
    c.decor.push({ type: 'chasm', x: 0, z: -9.1 });
    c.cyl(0, 0, -17.2, 0.5, 0.7, { look: 'stone' });
    c.sand(-2.6, -22.6, 1.3, 0).sand(2.8, -19, 1.2, 0);
    c.way([0, 0, -11.6], [1.4, 0, -18], [0.6, 0, -22.8]).hole(0.6, 0, -22.8);
  }),
  // gelo: um toque a mais anda metros
  H('gelo', 'Fio da navalha', c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.2).cap().go(4).surf('ice').go(6).curve(-55, 7).curve(55, 7).go(7).surf('grass').go(1).round(3.6).cup(-1.7, -0.7);
  }),
  // duas curvas inclinadas e uma descida: a velocidade de saída decide tudo
  H('selva', 'Garganta do jaguar', c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.2).cap().go(5).curve(90, 4.5, { bank: 0.5 }).go(2).curve(-90, 4.5, { bank: 0.5, dy: -0.6 }).go(3).round(3.6).cup();
    const [x, y, z] = c.cup;
    c.cyl(x - 1.1, y, z + 1.9, 0.32, 0.6, { look: 'stone' }).cyl(x + 1.1, y, z + 1.9, 0.32, 0.6, { look: 'stone' });
  }),
  // vento de lado, constante, numa praça larga
  H('vento', 'Olho do vendaval', c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.6).cap().go(4).end();
    c.rect(-5.5, -27, 5.5, -4, 0, { open: [[0, 4.2, 6.8]] });
    c.wind(-5.5, -19, 5.5, -6, [1.3, 0, 0]);
    c.decor.push({ type: 'fan', x: -7, y: 0, z: -15, h: 90 });
    for (const [x, z] of [
      [-1.6, -12],
      [1.5, -14.5],
      [-0.6, -18.4],
      [2.7, -20.2],
    ])
      c.bumper(x, z, 0, 0.4);
    c.way([0, 0, -10], [0, 0, -16], [1.2, 0, -23]).hole(1.2, 0, -23);
  }),
];
