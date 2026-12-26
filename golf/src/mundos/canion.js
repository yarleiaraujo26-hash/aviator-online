// Buracos deste mundo. H(nome, par, função que monta a pista num Course novo).
const H = (name, par, build) => ({ theme: 'canion', name, par, build });

export default [
  H('Caixa de areia', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3.4).cap().go(8).curve(90, 3.2).go(5).round(2.7).cup();
    c.sand(-0.8, -4.6, 0.9, 0, 1.3).sand(0.95, -7.2, 0.75, 0, 1.0).sand(8.2, -10.6, 1.2, 0, 0.7);
  }),
  H('Portas de pedra', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3.6).cap().go(17).round(2.6).cup();
    c.slider(0, -5, 1.7, 0.5, 0.95, 3.4, 90, 0, 0)
      .slider(0, -9.2, 1.7, 0.5, 0.95, 3.0, 90, 0, 0.35)
      .slider(0, -13.4, 1.7, 0.5, 0.95, 2.6, 90, 0, 0.7);
  }),
  H('Salto do cânion', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.8).cap().go(6).go(2.4, { kick: 0.62 }).gap(4.2, -0.62).go(6).round(2.8).cup();
    c.boost(0, -4.2, 0, 0, 10.5);
    c.decor.push({ type: 'chasm', x: 0, z: -10.5 });
  }),
  H('Ferradura', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(6).curve(180, 3.6, { bank: 0.45 }).go(6).round(2.5).cup();
    c.spinner(7.2, -3.4, 2.5, 1.5);
    c.sand(7.2, 0.8, 0.8, 0, 0.6);
  }),
  H('Descida da mina', 2, c => {
    c.tee(0, 2.4, -1);
    c.path(0, 2.4, 0, 0, 3).cap().go(4).go(5, { dy: -1.2 }).curve(-90, 3).go(4, { dy: -1.2 }).go(2).round(2.8).cup(0, 0.6);
    c.sand(-12.9, -12.9, 0.9, 0, 0.6);
    c.slider(-6.2, -12, 0.45, 1.3, 0.8, 3.2, 0, 1.2);
  }),
];
