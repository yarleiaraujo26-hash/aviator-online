// Gera ../golf-regras.js para o servidor (CommonJS): as regras de src/regras.js, o sorteio de adversários
// e a quantidade e o par dos buracos de cada mundo. node build.mjs chama; npm test falha se estiver desatualizado.
import { build } from 'esbuild';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DES0, DESEMPATES, HOLES, THEMES, holesOf } from './src/holes.js';
const aqui = fileURLToPath(new URL('.', import.meta.url));
export const ARQ = fileURLToPath(new URL('../golf-regras.js', import.meta.url));
export async function gera() {
  const pares = THEMES.map((t, i) => holesOf(i).map(h => HOLES[h].par));
  // a sala numera os buracos na ordem dos mundos
  let k = 0;
  if (THEMES.some((t, i) => holesOf(i).some(h => h !== k++))) throw new Error('holes.js: os buracos precisam seguir a ordem de THEMES');
  const o = await build({
    stdin: {
      contents: `export * from './src/regras.js';export { escolher } from './src/rivais.js';
/** Par de cada buraco, uma linha por mundo */
export const PARES = [\n${pares.map((l, i) => `[${l}]/*! ${THEMES[i].id} */`).join(',\n')}\n];
/** Buracos de desempate, por número */
export const DESEMPATES = [${DESEMPATES.map((h, i) => DES0 + i)}];`,
      resolveDir: aqui,
    },
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node18',
    charset: 'utf8',
    absWorkingDir: aqui,
  });
  return '// GERADO por golf/build.mjs. Não edite: mude golf/src e rode "node build.mjs" em golf/.\n' + o.outputFiles[0].text;
}
export async function grava() {
  const t = await gera();
  if (!fs.existsSync(ARQ) || fs.readFileSync(ARQ, 'utf8') !== t) fs.writeFileSync(ARQ, t);
}
