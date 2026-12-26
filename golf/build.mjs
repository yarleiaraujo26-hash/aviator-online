// Gera um único arquivo HTML que abre com dois cliques, sem internet.
import { build } from 'esbuild';
import fs from 'node:fs';
const thumbs = {};
if (fs.existsSync('assets'))
  for (const f of fs.readdirSync('assets'))
    if (/^\d+\.jpg$/.test(f)) thumbs[parseInt(f)] = 'data:image/jpeg;base64,' + fs.readFileSync('assets/' + f).toString('base64');
const o = { bundle: true, minify: true, write: false, target: 'es2022', loader: { '.woff2': 'dataurl' }, legalComments: 'none' };
const js = (
  await build({ ...o, entryPoints: ['src/main.js'], format: 'iife', define: { __THUMBS__: JSON.stringify(thumbs) } })
).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const css = (await build({ ...o, entryPoints: ['src/style.css'] })).outputFiles[0].text;
const html = fs
  .readFileSync('src/index.html', 'utf8')
  .replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => js);
const out = process.env.OUT || '../public/golf.html';
fs.writeFileSync(out, html);
console.log(out, ((html.length / 1024) | 0) + ' KB');
