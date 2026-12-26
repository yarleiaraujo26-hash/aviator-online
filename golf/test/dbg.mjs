import { buildHole } from '../src/holes.js';
import { World } from '../src/physics.js';
import { think, runAll, simulate, remaining } from '../src/bot.js';
for (const i of [8, 23]) {
  const c = buildHole(i),
    W = new World(c);
  console.log(i, 'cup', c.cup, 'rem0', remaining(c, c.start));
  for (const [a, w] of [
    [0, 0.3],
    [0, 0.5],
    [0, 0.7],
    [0, 0.85],
    [0, 1],
    [0.1, 0.8],
    [-0.1, 0.8],
  ]) {
    const b = simulate(W, c.start, a, w, 1, 0);
    console.log(
      a,
      w,
      b.holed,
      b.oob,
      b.p.map(x => +x.toFixed(2)),
      'rem',
      remaining(c, b.p).toFixed(1),
      't',
      b.t.toFixed(1),
    );
  }
}
