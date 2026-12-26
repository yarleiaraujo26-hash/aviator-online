// Uma pista curta por peça do construtor. Fora do jogo: usadas por pecas.mjs e para fotografar.
// Também servem de exemplo de uso para quem cria pistas novas (ver ../PISTAS.md).
import { Course } from '../src/course.js';
const P = {
  portao: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(5).gate({ period: 2.8 }).go(4).gate({ period: 2.8, phase: 0.5 }).go(3).round(2.4).cup();
    c.coins([-0.8, 0, -7], [0.8, 0, -7], 3);
  },
  levadica: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.6).cap().go(5).drawbridge(3, { period: 5 }).go(4).round(2.4).cup();
    c.decor.push({ type: 'pond', x: 0, z: -6.5, r: 3 });
  },
  basculante: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.6).cap().go(5).drawbridge(4, { period: 5, split: true }).go(4).round(2.4).cup();
  },
  placas: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.6).cap().go(4).blinks(3, 1.8, { period: 3.2, on: 0.62, wave: 0.12 }).go(3).round(2.4).cup();
  },
  elevador: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.6).cap().go(4).lift(2.6, 1.4, { period: 6 }).go(4).round(2.4).cup();
  },
  desce: c => {
    c.tee(0, 1.4, -1);
    c.path(0, 1.4, 0, 0, 2.6).cap().go(4).lift(2.6, -1.4, { period: 6 }).go(4).round(2.4).cup();
  },
  gangorra: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.2).cap().go(4.5).rocker(4, { period: 5 }).go(3).round(2.4).cup();
  },
  giratoria: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.6).cap().go(5).turnbridge(4, { period: 4.5 }).go(3).round(2.4).cup();
  },
  rolo: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(13).round(2.6).cup();
    c.roller(-0.6, -7, 1.7, 2, 4.5, 0);
  },
  tunel: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.4).cap().go(3.5).tunnel(3.5).go(1).curve(60, 3).go(1).round(2.4).cup();
  },
  carrossel: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.4)
      .cap()
      .go(4)
      .arena(3.2, 90)
      .at(c => c.carousel(0, -4 - Math.sqrt(3.2 ** 2 - 1.2 ** 2), 2.3, 60))
      .go(4)
      .round(2.4)
      .cup();
  },
  gelofino: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(12).round(2.5).cup();
    c.thin(0, -7, 1.5, 2);
  },
  ima: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 4).cap().go(12).round(2.8).cup();
    c.magnet(-1.1, -5, 2.4, 7).magnet(1.1, -9, 2.4, -7);
  },
  interruptor: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.6).cap().go(3).arena(3, 0).door(1).go(3).swbridge(2.4, 2).go(3).round(2.4).cup();
    c.button(1.9, -5.6, 1).button(0, -10.6, 2);
  },
  canhao: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.6).cap().go(6).end(true);
    c.cannon(0, -5.2, 90, 9, { sweep: 12, period: 4 });
    c.way([0, 0, -5.2]);
    c.rect(6, -9, 14, -1.4, 0);
    c.way([9, 0, -5.2]).hole(11.5, 0, -5.2);
  },
  portal: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.6).cap().go(7).end(true);
    c.portal([0, 0, -6.2, 180], [6, 0, -1, 0]);
    c.way([0, 0, -6.2]);
    c.path(6, 0, 0, 0, 2.6).cap().go(7).round(2.4).cup();
  },
  ralo: c => {
    // devagar cai no ralo (atalho para perto do copo); rápido atravessa e segue pela rota longa
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.6)
      .cap()
      .go(3)
      .arena(3, 90, { bowl: { r: 1.7, d: 0.5, to: [9, 0, -9.5], heading: 90 } })
      .go(5)
      .curve(-90, 3)
      .go(1)
      .round(2.4)
      .cup();
  },
  morro: c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.6)
      .cap()
      .go(3)
      .arena(3.4, 0, { bowl: { r: 1.8, d: -0.6 } })
      .go(1)
      .arena(3.2, null, { bowl: { r: 2.2, d: 0.45 } });
    const [x, y, z] = c.guide.at(-1);
    c.guide.pop();
    c.hole(x, y, z);
  },
  meiapipa: c => {
    c.tee(0, 1.2, -1);
    c.path(0, 1.2, 0, 0, 3).cap().go(3).pipe(9, 0.9, { dy: -1.2 }).go(2).round(2.6).cup();
  },
  salto: c => {
    c.tee(0, 0, 0);
    c.rect(-2, -6, 2, 1.5, 0);
    c.jump(0, -4.5, 0, 7, { dy: 1 });
    c.way([0, 0, -4.5]);
    c.rect(-2.6, -16, 2.6, -9, 1);
    c.way([0, 1, -11.5]).hole(0, 1, -14);
  },
  curvinha: c => {
    // curva no limite: a mureta de dentro precisa afinar sem se cruzar
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 2.4).cap().go(5).curve(180, 1.35).go(8).round(2.2).cup();
  },
};
export const DEMOS = Object.keys(P);
export function demo(k, theme = 'bosque') {
  const c = new Course();
  P[k](c);
  c.finish();
  c.theme = theme;
  c.index = 60 + DEMOS.indexOf(k);
  c.info = { name: k, par: 3 };
  return c;
}
