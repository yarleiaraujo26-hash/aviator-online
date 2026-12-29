// Gera um único arquivo HTML que abre com dois cliques, sem internet.
import { build } from 'esbuild';
import fs from 'node:fs';
import { grava } from './gera-regras.mjs';
const thumbs = {};
if (fs.existsSync('assets'))
  for (const f of fs.readdirSync('assets'))
    if (/^\d+\.webp$/.test(f)) thumbs[parseInt(f)] = 'data:image/webp;base64,' + fs.readFileSync('assets/' + f).toString('base64');
const o = {
  bundle: true,
  minify: !process.env.LEGIVEL,
  write: false,
  target: 'es2022',
  loader: { '.woff2': 'dataurl' },
  legalComments: 'none',
};
// o sintetizador vai também como texto, para o jogo abrir um Worker sem precisar de outro arquivo
const som = (await build({ ...o, entryPoints: ['src/som/oficina.js'], format: 'iife' })).outputFiles[0].text;
const js = (
  await build({
    ...o,
    entryPoints: ['src/main.js'],
    format: 'iife',
    define: { __THUMBS__: JSON.stringify(thumbs), __SOM__: JSON.stringify(som) },
  })
).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
// celular.css por último: ajusta o que todos os outros definem
const folha = async f => (await build({ ...o, entryPoints: [f] })).outputFiles[0].text;
const css = (await folha('src/style.css')) + (await folha('src/celular.css'));
const html = fs
  .readFileSync('src/index.html', 'utf8')
  .replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => js);
const out = process.env.OUT || '../public/golf.html';
fs.writeFileSync(out, html);
await grava();
console.log(out, ((html.length / 1024) | 0) + ' KB');
