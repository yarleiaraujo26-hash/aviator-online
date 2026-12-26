// Prova que cada buraco é possível: o robô joga na física real e mede o resultado.
import { HOLES, buildHole } from '../src/holes.js';
import { World, newBall, shoot, respawn, DT } from '../src/physics.js';
import { think, runAll } from '../src/bot.js';
const only = process.argv[2] ? process.argv[2].split(',').map(Number) : HOLES.map((_, i) => i),
  games = +(process.argv[3] || 4);
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let bad = 0;
for (const i of only) {
  const t0 = performance.now();
  let c;
  try {
    c = buildHole(i);
  } catch (e) {
    console.log(i, HOLES[i].name, 'ERRO', e.stack);
    bad++;
    continue;
  }
  const res = [],
    path = [];
  for (let g = 0; g < games; g++) {
    const W = new World(c),
      S = new World(c),
      b = newBall(c.start);
    let t = rnd() * 5,
      n = 0;
    path.length = 0;
    // assenta
    while (!b.holed && n < 12) {
      const pensa = () => {
        const l = runAll(think(c, S, b.p, 1, t, b.surf, 60, rnd));
        return Object.assign(l[0], { bom: l[0].holed || l[0].s < l.rem0 * 0.6 });
      };
      let s = pensa();
      // com peças móveis espera até 4 s pela hora certa, como um jogador, em vez de gastar tacada
      for (let e = 0; e < 5 && !s.bom && c.bodies.some(q => q.move || q.on); e++) {
        for (let k = 0; k < 0.8 / DT || !(b.rest || b.oob); k++) {
          t += DT;
          W.setTime(t);
          W.step(b);
        }
        if (b.oob) break;
        s = pensa();
      }
      if (b.oob) {
        respawn(b);
        n++;
        continue;
      }
      path.push(`${s.a.toFixed(2)}@${s.w.toFixed(2)}→${s.holed ? 'COPO' : s.end.map(x => x.toFixed(1)).join('/')}`);
      shoot(b, s.a + (g ? (rnd() - 0.5) * 0.02 : 0), s.w, 1);
      n++;
      for (let k = 0; k < 24 / DT; k++) {
        t += DT;
        W.setTime(t);
        W.step(b);
        if (b.holed || b.oob || b.rest) break;
      }
      if (b.oob) respawn(b);
    }
    res.push(b.holed ? n : 99);
  }
  const ok = res.every(x => x < 12);
  if (!ok) bad++;
  console.log(
    `${ok ? 'ok ' : 'XX '} ${String(i).padStart(2)} ${HOLES[i].name.padEnd(22)} par ${HOLES[i].par} tacadas ${res.join(',')}  tris ${c.surfs.length} ${(performance.now() - t0) | 0}ms ${ok && !process.argv[4] ? '' : path.join(' | ')}`,
  );
}
console.log(bad ? `${bad} com problema` : 'Todos os buracos são completáveis');
process.exit(bad ? 1 : 0);
