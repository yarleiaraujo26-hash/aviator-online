// Confere acordos entre arquivos que não se enxergam em tempo de execução.
import fs from 'node:fs';
import { HOLES } from '../src/holes.js';
import { gera, ARQ } from '../gera-regras.mjs';
if (!fs.existsSync(ARQ) || fs.readFileSync(ARQ, 'utf8') !== (await gera())) {
  console.log('golf-regras.js está desatualizado: rode "node build.mjs" em golf/ e inclua o arquivo no commit');
  process.exit(1);
}
if (new Set(HOLES.map(h => h.name)).size !== HOLES.length) {
  console.log('nomes de buraco repetidos');
  process.exit(1);
}
