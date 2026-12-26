// Confere acordos entre arquivos que não se enxergam em tempo de execução.
import { createRequire } from 'node:module';
import { HOLES, THEMES, holesOf } from '../src/holes.js';
const { QTD } = createRequire(import.meta.url)('../../golf-salas.js');
const real = THEMES.map((t, i) => holesOf(i).length);
if (JSON.stringify(real) !== JSON.stringify(QTD)) {
  console.log('golf-salas.js: QTD deveria ser', real);
  process.exit(1);
}
if (new Set(HOLES.map(h => h.name)).size !== HOLES.length) {
  console.log('nomes de buraco repetidos');
  process.exit(1);
}
