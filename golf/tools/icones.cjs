// Ícones do celular (iPhone, página instalada e aplicativo Android). node tools/icones.cjs
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path');
const raiz = path.resolve(__dirname, '..'),
  svg = fs
    .readFileSync(raiz + '/src/icons.js', 'utf8')
    .match(/marcaSvg = `([^`]+)`/)[1]
    .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '),
  pub = path.resolve(raiz, '../public'),
  res = raiz + '/celular/res';
const LADOS = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
(async () => {
  const b = await chromium.launch(),
    p = await b.newPage();
  // escala: quanto do quadro a marca ocupa; o Android corta até um terço das bordas do ícone adaptável
  const faz = async (arq, lado, escala, fundo = true) => {
    fs.mkdirSync(path.dirname(arq), { recursive: true });
    await p.setViewportSize({ width: lado, height: lado });
    await p.setContent(
      `<style>body{margin:0;height:100vh;display:grid;place-items:center;${fundo ? 'background:repeating-conic-gradient(#86d44a 0 25%,#79c63f 0 50%) 0 0/50% 50%' : ''}}svg{height:${escala * 100}vh}</style>${svg}`,
    );
    await p.screenshot({ path: arq, omitBackground: !fundo });
  };
  for (const l of [180, 192, 512]) await faz(`${pub}/tacada-real-${l}.png`, l, 0.68);
  for (const d in LADOS) {
    await faz(`${res}/mipmap-${d}/ic_launcher.png`, LADOS[d], 0.74);
    await faz(`${res}/mipmap-${d}/ic_launcher_round.png`, LADOS[d], 0.64);
    await faz(`${res}/mipmap-${d}/ic_launcher_foreground.png`, Math.round(LADOS[d] * 2.25), 0.46, false);
  }
  await b.close();
})();
