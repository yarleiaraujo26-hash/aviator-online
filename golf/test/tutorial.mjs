// Lições e dica de buraco, sem navegador: toda peça tem frase curta e aparece em alguma pista; a dica aproxima do copo.
import assert from 'node:assert/strict';
import { HOLES, buildHole } from '../src/holes.js';
import { World, newBall } from '../src/physics.js';
import { runAll, simulate, remaining } from '../src/bot.js';
import { COMANDOS, PECAS, TODAS, locais, textoDe } from '../src/tutorial/licoes.js';
import { ARTE } from '../src/tutorial/arte.js';
import { FRASES, frase } from '../src/tutorial/meio.js';
import { procura, textoDica } from '../src/tutorial/dica.js';

const vistas = new Set(),
  ruins = [];
let pior = 0;
HOLES.forEach((h, i) => {
  const c = buildHole(i);
  for (const q of locais(c)) {
    assert(PECAS[q.id] && q.p.every(Number.isFinite), `${h.name}: peça ${q.id}`);
    vistas.add(q.id);
  }
  const t0 = performance.now(),
    d = runAll(procura(c, { ball: newBall(c.start), k: 1 }, 0));
  pior = Math.max(pior, performance.now() - t0);
  if (!d) return ruins.push(h.name + ': sem dica');
  const b = simulate(new World(c), c.start, d.a, d.w, 1, 2);
  if (!b.holed && (b.oob || remaining(c, b.p) > c.rem[0] * 0.75)) ruins.push(`${h.name}: ${textoDica(d)}`);
});
for (const id of Object.keys(PECAS)) assert(vistas.has(id), 'nenhuma pista usa ' + id);
for (const id of TODAS) {
  const t = textoDe(id).replace(/<[^>]+>/g, '');
  assert(ARTE[id] && t.length > 10 && t.length < 75, `lição ${id}: ${t.length} letras`);
}
for (const m in FRASES)
  for (const id in FRASES[m]) assert(FRASES.mouse[id] && frase(id, m).replace(/<[^>]+>/g, '').length < 75, `${m}.${id}`);
assert(COMANDOS.length);
assert(ruins.length <= 4, ruins.join('\n'));
console.log(`tutorial ok: ${vistas.size} peças, dica boa em ${HOLES.length - ruins.length} de ${HOLES.length} (pior busca ${pior | 0} ms)`);
if (ruins.length) console.log(ruins.join('\n'));
