// Dica para quem está preso num buraco: procura uma tacada boa que aguente a mão tremida e diz onde mirar.
import { World, newBall, shoot, copia, DT } from '../physics.js';
import { think, simulate, remaining } from '../bot.js';

const ERROS = [
  [0, 1, 0],
  [0.035, 1.06, 0.9],
  [-0.035, 0.94, 1.8],
];
export const nomeForca = w => (w < 0.34 ? 'fraca' : w < 0.67 ? 'média' : 'forte');
// Gerador, para rodar um pouco por quadro. Devolve { a, w, p: ponto a mirar, tabela, hora } ou null.
export function* procura(c, me, T) {
  const w = new World(c),
    de = copia(me.ball.p),
    k = me.k || 1,
    s = me.ball.surf;
  let n = 7;
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647,
    res = yield* think(c, w, de, k, T + 2, s, 46, rnd),
    cand = [];
  for (const r of res) {
    if (r.oob || cand.some(q => Math.abs(q.a - r.a) < 0.06 && Math.abs(q.w - r.w) < 0.08)) continue;
    if (cand.push(r) === 6) break;
  }
  let m = null;
  for (const r of cand) {
    const v = [];
    for (const [da, kw, dt] of ERROS) {
      const b = simulate(w, de, r.a + da, Math.min(1, r.w * kw), k, T + 2 + dt, s);
      v.push(b.holed ? 0 : b.oob ? res.rem0 + 3 : remaining(c, b.p));
      yield;
    }
    // entre duas parecidas, a de menos batidas é mais fácil de copiar
    const u = v.reduce((x, y) => x + y) / v.length + 0.5 * r.muros;
    if (!m || u < m.u) m = { ...r, u, hora: Math.max(...v) - Math.min(...v) > 5 };
  }
  if (!m || m.u > res.rem0 - 1) return null;
  // refaz a melhor para achar onde ela toca a mureta; sem tabela, o alvo é o caminho logo adiante
  const b = newBall(de);
  b.surf = s;
  shoot(b, m.a, m.w, k);
  const peca = q =>
    c.bodies.some(o => (o.move || o.peca) && Math.hypot(o.pos[0] - q[0], o.pos[2] - q[2]) < Math.max(...(o.half || [o.r])) + 0.8);
  let p = null,
    perto = null, // reserva para quando o alvo está fora da tela
    chao = [...b.p];
  for (let t = T + 2, i = 0; i < 1400 && !b.holed && !b.oob; i++) {
    t += DT;
    w.setTime(t);
    w.step(b);
    if (b.ground) chao = [...b.p];
    const d = Math.hypot(b.p[0] - de[0], b.p[2] - de[2]),
      bate = d > 0.9 && b.ev === 'wall' && b.hit > 0.8;
    if (!perto && (bate || d > 3)) perto = chao;
    if (bate && !peca(b.p)) return { a: m.a, w: m.w, p: [...b.p], perto, tabela: true, hora: m.hora };
    if (!p && (bate || d > 4.5 || b.tele)) p = chao;
    if (bate || b.rest || b.tele || d > 12) break;
  }
  return { a: m.a, w: m.w, p: p || chao, perto: perto || chao, tabela: false, hora: m.hora };
}
export const textoDica = d =>
  (d.tabela ? `Dica: bata na mureta marcada, com força ${nomeForca(d.w)}.` : `Dica: mire no ponto marcado, com força ${nomeForca(d.w)}.`) +
  (d.hora ? ' Espere o caminho abrir.' : '');
