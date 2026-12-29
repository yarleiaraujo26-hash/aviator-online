// Desempate: regras do empate e os buracos de uma tacada. node desempate.mjs [v]  (v: distâncias por habilidade)
import assert from 'node:assert/strict';
import { Match } from '../src/match.js';
import { DES0, DESEMPATES, buildHole, holesOf } from '../src/holes.js';
import { classifica, empatados, encerra, encerraDes } from '../src/regras.js';
import { World } from '../src/physics.js';
import { simulate } from '../src/bot.js';
import { escolher, DIF0 } from '../src/rivais.js';
const mul = a => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const J = (id, cartas, o = {}) => ({
  id,
  card: cartas.map(s => ({ s, ok: true, t: 9, falta: 0 })),
  total: cartas.reduce((a, b) => a + b, 0),
  pts: 0,
  time: 0,
  falta: 0,
  ...o,
});
const ids = l => l.map(p => p.id).join('');

// menos tacadas vence, mesmo sendo o mais lento
assert.equal(ids(classifica('classic', [J('a', [3, 3], { time: 5 }), J('b', [2, 3], { time: 900 })])), 'ba');
// só empata quem disputa o pódio e com gente no meio
let l = [J('a', [2, 2]), J('b', [2, 2], { bot: 1 }), J('c', [3, 2]), J('d', [2, 4], { bot: 1 }), J('e', [4, 2], { bot: 1 })];
assert.equal(ids(empatados('classic', l)), 'ab');
assert.equal(empatados('classic', [J('a', [2]), J('b', [3], { bot: 1 }), J('c', [3], { bot: 1 })]).length, 0);
// a distância ordena cada empate; quem embocou vem antes
l = [J('a', [2, 2], { des: 3 }), J('b', [2, 2], { des: 0.4 }), J('c', [1, 2]), J('d', [2, 2], { des: 0 })];
assert.equal(ids(classifica('classic', l)), 'cdba');
// os dois embocaram: menos tacadas no último buraco
assert.equal(ids(classifica('classic', [J('a', [2, 3], { des: 0 }), J('b', [3, 2], { des: 0 })])), 'ba');
// Corrida: mesmas tacadas, mesmos pontos, não importa quem chegou antes
l = [1, 2, 2, 4].map((n, i) => J('abcd'[i], [], { strokes: n, done: true, doneT: 40 - i * 9 }));
encerra(l, { mode: 'rush', par: 2, i: 0 }, () => 0);
assert.deepEqual(
  l.map(p => p.gain),
  [10, 7, 7, 3],
);
// Eliminação: empate no pior, sai a primeira tacada mais longe; na final, desempate
l = [2, 3, 3].map((n, i) => J('abc'[i], [], { strokes: n, done: true, prim: [1, 2, 8][i] }));
assert.equal(ids(encerra(l, { mode: 'elim', par: 2, i: 0 }, () => 0)), 'c');
l = [2, 2].map((n, i) => J('ab'[i], [], { strokes: n, done: true, bot: i }));
assert.equal(encerra(l, { mode: 'elim', par: 2, i: 4 }, () => 0).length, 0);
assert.equal(ids(empatados('elim', l)), 'ab');
Object.assign(l[0], { gaveUp: true });
assert.equal(ids(encerraDes(l, { mode: 'elim', i: 5 }, () => 2)), 'a');
console.log('ok  regras do empate');

const v = process.argv.includes('v');
for (let k = 0; k < DESEMPATES.length; k++) {
  const c = buildHole(DES0 + k),
    w = new World(c),
    rnd = mul(3 + k),
    d = b => (b.holed ? 0 : b.oob || !b.rest ? 99 : Math.hypot(b.p[0] - c.cup[0], b.p[1] - c.cup[1] - 0.16, b.p[2] - c.cup[2])),
    l = [];
  let acerto = null,
    n = 0;
  // varre ângulo e força, depois refina perto das melhores
  for (; n < (v ? 2600 : 900) && !acerto; n++) {
    let a = (rnd() - 0.5) * 0.7,
      p = 0.3 + 0.7 * rnd();
    if (n > 250) {
      l.sort((x, y) => x.d - y.d);
      const q = l[Math.floor(rnd() * 8)];
      a = q.a + (rnd() - 0.5) * 0.05;
      p = Math.min(1, q.p + (rnd() - 0.5) * 0.05);
    }
    const b = simulate(w, c.start, a, p, 1, 0);
    l.push({ a, p, d: d(b) });
    if (b.holed) acerto = { a, p };
  }
  l.sort((x, y) => x.d - y.d);
  assert(l[0].d < 1, `${DESEMPATES[k].name}: nem perto do copo`);
  // partidas de 6 de verdade, com um empate forçado
  const ds = [];
  for (let s = 0; s < (v ? 16 : 1); s++) {
    let fim = null;
    const r = mul(50 + s),
      m = new Match({
        mode: 'classic',
        holes: [holesOf(0)[0]],
        players: [
          { id: 'me', name: 'Eu', me: true, bot: true, skill: 0.45, k: 1 },
          ...escolher(5, { dif: DIF0, mode: 'classic', ti: 0, rnd: r }),
        ],
        rnd: r,
        relogio: () => 0,
        on: (ev, d) => ev === 'close' && (fim = d),
      });
    m.start(0);
    m.players.forEach(p => ((p.card = [{ s: 2, ok: true }]), (p.total = 2)));
    m.des = { hole: DES0 + k, ps: [...m.players] };
    m.start(1);
    m.skipIntro();
    for (let t = 0; !fim && t < 90; t += 1 / 30) m.update(1 / 30);
    assert(fim?.last && fim.des, 'o desempate não fechou');
    assert(m.players.every(p => p.strokes <= 1 && p.des >= 0));
    const rk = m.ranking();
    assert(rk.every((p, i) => !i || rk[i - 1].des <= p.des));
    ds.push(...m.players.map(p => p.des));
  }
  ds.sort((a, b) => a - b);
  console.log(
    `ok  ${DESEMPATES[k].name}: ${acerto ? `de primeira achada em ${n} tentativas` : `melhor ${l[0].d.toFixed(2)}`}; adversários ${[0.1, 0.25, 0.5, 0.75, 0.9].map(q => ds[Math.floor(q * (ds.length - 1))].toFixed(1)).join(' / ')}, embocam ${Math.round((ds.filter(x => !x).length / ds.length) * 100)}%`,
  );
}
