// 25 buracos originais em 5 mundos. Cada função monta a pista num Course novo.
import { Course } from './course.js';

export const THEMES = [
  { id: 'bosque', name: 'Bosque Verde', level: 1, fee: 100 },
  { id: 'canion', name: 'Cânion Vermelho', level: 2, fee: 250 },
  { id: 'gelo', name: 'Vale Gelado', level: 4, fee: 500 },
  { id: 'selva', name: 'Ruínas da Selva', level: 6, fee: 1000 },
  { id: 'vento', name: 'Penhasco dos Ventos', level: 9, fee: 2500 },
];

const H = (theme, name, par, build) => ({ theme, name, par, build });

export const HOLES = [
  // ===== Bosque Verde =====
  H('bosque', 'Primeira tacada', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(6).go(3, { hump: 0.45 }).go(3).round(2.5).cup(0, -0.3);
  }),
  H('bosque', 'Cotovelo', 2, c => {
    c.tee(0, 0, 0);
    c.poly([[-1.6, 1.4], [1.6, 1.4], [1.6, -7], [9, -7], [9, -10.4], [0.4, -10.4], [-1.6, -8.4]], 0);
    c.way([0, 0, -8.2], [2, 0, -8.7]).hole(7.6, 0, -8.7);
    c.bumper(4.6, -7.9, 0, 0.35);
  }),
  H('bosque', 'O moinho', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(9).go(3, { dy: 0.7 }).go(2).round(2.6).cup();
    c.windmill(0, -6.5, 0, 1.0, 3);
  }),
  H('bosque', 'Ponte do lago', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3.2).cap().go(4).width(1.2, 0.8).walls(false).go(4.5).walls(true).width(3.2, 0.8).go(1).curve(60, 3).go(1.5).round(2.3).cup();
    c.decor.push({ type: 'pond', x: 0, z: -7, r: 3.4 });
  }),
  H('bosque', 'Atalho ou desvio', 3, c => {
    c.tee(0, 0, 0);
    // rota segura em S pela direita, salto direto pela frente
    c.poly([[-1.8, 1.6], [4.6, 1.6], [4.6, -3], [-1.8, -3]], 0, { open: [[2, 0.2, 3.0], [2, 4.9, 6.3]] });
    c.path(3, 0, -3, 0, 2.8).go(4).curve(35, 3).go(2).curve(-70, 3.4).go(2.6).curve(35, 3).go(1.2).end();
    const y = 0, a = c.guide.at(-1), z = a[2];
    c.poly([[-2.2, z], [a[0] + 1.4, z], [a[0] + 1.4, z - 4.4], [-2.2, z - 4.4]], y, { open: [[0, a[0] - 1.4 + 2.2, a[0] + 1.4 + 2.2], [0, 1.3, 3.1]] });
    const s = c.guide.length; const q = c.path(-0.95, 0, -3, 0, 1.4).go(2.2, { kick: 0.55 }); q.noguide = true; q.end();
    c.guide.length = s;
    const q2 = c.path(0, 0, z + 5, 0, 1.8).walls(true).go(5); q2.noguide = true; q2.end(); c.guide.length = s;
    c.way([a[0] - 1, 0, z - 2.2]).hole(-0.9, 0, z - 2.4);
  }),

  // ===== Cânion Vermelho =====
  H('canion', 'Caixa de areia', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3.4).cap().go(8).curve(90, 3.2).go(5).round(2.7).cup();
    c.sand(-0.8, -4.6, 0.9, 0, 1.3).sand(0.95, -7.2, 0.75, 0, 1.0).sand(8.2, -10.6, 1.2, 0, 0.7);
  }),
  H('canion', 'Portas de pedra', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3.6).cap().go(17).round(2.6).cup();
    c.slider(0, -5, 1.7, 0.5, 0.95, 3.4, 90, 0, 0).slider(0, -9.2, 1.7, 0.5, 0.95, 3.0, 90, 0, 0.35).slider(0, -13.4, 1.7, 0.5, 0.95, 2.6, 90, 0, 0.7);
  }),
  H('canion', 'Salto do cânion', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.8).cap().go(6).go(2.4, { kick: 0.62 }).gap(4.2, -0.62).go(6).round(2.8).cup();
    c.boost(0, -4.2, 0, 0, 10.5);
    c.decor.push({ type: 'chasm', x: 0, z: -10.5 });
  }),
  H('canion', 'Ferradura', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(6).curve(180, 3.6, { bank: 0.45 }).go(6).round(2.5).cup();
    c.spinner(7.2, -3.4, 2.5, 1.5);
    c.sand(7.2, 0.8, 0.8, 0, 0.6);
  }),
  H('canion', 'Descida da mina', 2, c => {
    c.tee(0, 2.4, -1);
    c.path(0, 2.4, 0, 0, 3).cap().go(4).go(5, { dy: -1.2 }).curve(-90, 3).go(4, { dy: -1.2 }).go(2).round(2.8).cup(0, 0.6);
    c.sand(-12.9, -12.9, 0.9, 0, 0.6);
    c.slider(-6.2, -12, 0.45, 1.3, 0.8, 3.2, 0, 1.2);
  }),

  // ===== Vale Gelado =====
  H('gelo', 'Pista lisa', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(3.5).surf('ice').go(3).curve(45, 4).curve(-45, 4).go(2).surf('grass').go(1.5).round(2.4).cup();
  }),
  H('gelo', 'Looping polar', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(3).width(1.5, 1).go(3).loop(1.35, 2.3).go(3).width(3, 1).go(1.5).round(2.8).cup();
    c.boost(0, -5, 0, 0, 12.5, 0.6, 0.9);
  }),
  H('gelo', 'Tobogã', 2, c => {
    const tube = (u, v) => 0.75 * v * v;
    c.tee(0, 3.2, -1);
    c.path(0, 3.2, 0, 0, 2.8).cap().go(3).go(0.8, { h: (u, v) => 0.75 * v * v * u }).surf('ice').go(5, { dy: -1.6, h: tube }).go(5, { dy: -1.6, h: tube }).go(0.8, { h: (u, v) => 0.75 * v * v * (1 - u) }).surf('grass').go(3).round(3).cup();
  }),
  H('gelo', 'Lago congelado', 3, c => {
    c.tee(0, 0, 6.4);
    const p = c.path(0, 0, 8, 0, 2.4).cap().go(3); p.end();
    const hole = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; hole.push([Math.cos(a) * 1.9, Math.sin(a) * 1.9]); }
    const pts = [[-1.2, 5], [1.2, 5]]; for (let i = 0; i <= 36; i++) { const a = Math.atan2(5, 1.2) - (i / 36) * (2 * Math.PI - 2 * (Math.PI / 2 - Math.atan2(5, 1.2))); const R = Math.hypot(5, 1.2); if (i > 0 && i < 36) pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
    c.poly(pts, 0, { surf: 'ice', holes: [hole], holeWalls: false, open: [[0]] });
    c.way([2.6, 0, 3.4], [3.6, 0, 0], [2.4, 0, -2.6]).hole(0, 0, -3.6);
    c.hammer(3.5, 0, 2.4, 0.55, 2.6, 0, 0).hammer(-3.5, 0, 2.4, 0.55, 2.6, 0, 0, 0.5);
    c.decor.push({ type: 'pond', x: 0, z: 0, r: 1.8 });
  }),
  H('gelo', 'Duplo looping', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(2.5).width(1.5, 1).go(3).loop(1.2, 2.1).go(4).loop(1.2, 2.1).go(2).width(3, 1).surf('ice').go(3).surf('grass').curve(60, 3).go(1).round(2.4).cup();
    c.boost(0, -4.6, 0, 0, 12, 0.6, 0.9).boost(2.1, -8.6, 0, 0, 12, 0.6, 0.9);
  }),

  // ===== Ruínas da Selva =====
  H('selva', 'Portões do templo', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.8).cap().go(13).go(3, { dy: 0.8 }).go(1).round(2.6).cup();
    c.hammer(0, -4.5, 2.4, 0.6, 2.4).hammer(0, -7.7, 2.4, 0.6, 2.4, 0, 0, 0.33).hammer(0, -10.9, 2.4, 0.6, 2.4, 0, 0, 0.66);
  }),
  H('selva', 'Rio selvagem', 2, c => {
    c.tee(0, 0, 0);
    c.rect(-3, -13, 3, 1.5, 0);
    c.belt(0, -5.2, 1.1, 3, 90, 0, 3.2).belt(0, -8.8, 1.1, 3, -90, 0, 3.2);
    c.way([0, 0, -3], [0, 0, -7]).hole(1.4, 0, -11.6);
    c.cyl(-1.2, 0, -11, 0.4, 0.8).cyl(0.2, 0, -7, 0.35, 0.8);
  }),
  H('selva', 'Passagem secreta', 3, c => {
    c.tee(0, 0, 0);
    c.rect(-3.2, -8, 3.2, 1.5, 0);
    c.box(0, 0.25, -5, 2.6, 0.5, 0.5, { look: 'stone' });
    c.way([-1.9, 0, -4.8], [-2.3, 0, -6.9]);
    c.rect(-6.5, -19, -0.5, -11, 0); c.rect(1.2, -19, 5.2, -11, 0);
    c.cyl(-3.5, 0, -14.6, 0.5, 0.8);
    c.tele([-2.3, 0, -7.1], [-5.6, 0, -11.9], 0, 4).tele([2.3, 0, -7.1], [2, 0, -11.9], 0, 6.5).tele([4.4, 0, -18], [-5.6, 0, -11.9], 0, 4);
    c.way([-5.6, 0, -12]).hole(-1.9, 0, -17.6);
  }),
  H('selva', 'Dança dos totens', 3, c => {
    c.tee(0, 0, 0);
    c.poly([[-1.4, 1.4], [1.4, 1.4], [1.4, -2], [4, -4.5], [4, -11], [1.6, -13.4], [-1.6, -13.4], [-4, -11], [-4, -4.5], [-1.4, -2]], 0);
    for (const [x, z] of [[0, -4.6], [-1.7, -6.3], [1.7, -6.3], [0, -8], [-2.7, -8.6], [2.7, -8.6]]) c.bumper(x, z);
    c.way([0.9, 0, -5.4], [0.9, 0, -7.6]).hole(0, 0, -11.4);
  }),
  H('selva', 'Jangada sagrada', 3, c => {
    c.tee(0, 0, -1);
    const a = c.path(0, 0, 0, 0, 3).cap().go(4); a.end();
    c.platform(0, 0, -7.5, 2.6, 2.4, [0, 0, 2.2], 7);
    c.box(-1.25, 0.12, -7.5, 0.12, 0.24, 2.4, { look: 'platform', move: t => ({ p: [0, 0, 2.2 * Math.max(-1, Math.min(1, 1.5 * Math.sin(t / 7 * Math.PI * 2)))] }) });
    c.box(1.25, 0.12, -7.5, 0.12, 0.24, 2.4, { look: 'platform', move: t => ({ p: [0, 0, 2.2 * Math.max(-1, Math.min(1, 1.5 * Math.sin(t / 7 * Math.PI * 2)))] }) });
    c.decor.push({ type: 'pond', x: 0, z: -7.5, r: 4.4 });
    c.path(0, 0, -11, 0, 3).go(3).curve(-70, 3).go(2).round(2.4).cup();
  }),

  // ===== Penhasco dos Ventos =====
  H('vento', 'Trampolim', 2, c => {
    c.tee(0, 0, 0);
    c.rect(-2, -6, 2, 1.5, 0);
    c.spring(-1, -4.9, [0, 8, -4.2], 0, 0.6).spring(1, -4.9, [0, 8, -4.2], 0, 0.6);
    c.rect(-2.6, -15, 2.6, -7, 1.4);
    c.way([0.9, 0, -4.9], [0.9, 1.4, -8]).hole(0, 1.4, -13);
  }),
  H('vento', 'Vento cruzado', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3.2).cap().go(3).walls(true, false).go(7).walls(true).go(2).curve(-50, 3).go(1).round(2.4).cup();
    c.wind(-1.6, -9.6, 1.6, -3.4, [3.4, 0, 0], -1, 3, 5);
    c.decor.push({ type: 'fan', x: -2.6, y: 0, z: -6.5, h: 90 });
  }),
  H('vento', 'Arquipélago', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.8).cap().go(3).go(1.8, { kick: 0.42 }).gap(2.6, -0.42).width(3.4, 0.5).go(3.2).go(1.8, { kick: 0.42 }).gap(2.6, -0.42).go(4).round(2.8).cup();
    c.decor.push({ type: 'fan', x: 3, y: 0, z: -13, h: -90 });
  }),
  H('vento', 'Espiral do farol', 2, c => {
    c.tee(0, 3, -1);
    c.path(0, 3, 0, 0, 2.2).cap().go(4).curve(360, 3.6, { dy: -1.5 }).curve(180, 3.6, { dy: -1.0 }).go(3, { dy: -0.5 }).round(2.4).cup();
    c.decor.push({ type: 'tower', x: 3.6, z: -4 });
  }),
  H('vento', 'Topo do mundo', 3, c => {
    c.tee(0, 0, -1);
    const cone = z0 => (u, v) => { const x = v * 3, z = (u * 6) - 3, r = Math.hypot(x, z); const k = Math.max(0, Math.min(1, (3 - r) / 2)); return 1.0 * k * k * (3 - 2 * k); };
    const p = c.path(0, 0, 0, 0, 3).cap().go(4).width(6, 1.5).go(1).go(6, { h: cone() }).go(1.5); p.noguide = true; p.end(true);
    c.way([0, 0, -4], [0, 0, -6.5]).hole(0, 1.0, -9.5);
    c.wind(-3, -13, 3, -5, [0, 0, 1.6], -1, 3, 6);
  }),
];

export function buildHole(i) { const c = new Course(); HOLES[i].build(c); c.finish(); c.theme = HOLES[i].theme; c.index = i; return c; }
