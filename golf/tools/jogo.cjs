// Ferramenta de teste: abre o jogo num Chromium sem tela, com o laço parado, e avança quadros sob comando.
// const { abrir } = require('./jogo.cjs'); const j = await abrir({ html, largura, altura }); ... await j.fim();
// Só 3 navegadores rodam ao mesmo tempo na máquina (trava por arquivo), para não saturar a CPU.
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path');
const DIR = process.env.TRAVAS || '/tmp/golf-travas';
async function vaga() {
  fs.mkdirSync(DIR, { recursive: true });
  for (;;) {
    for (let i = 0; i < 3; i++) {
      const f = `${DIR}/${i}`;
      try {
        fs.writeFileSync(f, String(process.pid), { flag: 'wx' });
        const solta = () => {
          try {
            fs.unlinkSync(f);
          } catch {}
        };
        process.on('exit', solta);
        return solta;
      } catch {
        try {
          process.kill(+fs.readFileSync(f, 'utf8'), 0);
        } catch (e) {
          if (e.code === 'ESRCH')
            try {
              fs.unlinkSync(f);
            } catch {}
        }
      }
    }
    await new Promise(r => setTimeout(r, 300 + Math.random() * 400));
  }
}
async function abrir({
  html = path.resolve(__dirname, '../../public/golf.html'),
  url,
  largura = 1366,
  altura = 768,
  parado = true,
  placa = false, // true: deixa o jogo ver a placa de vídeo e escolher o nível gráfico
  contexto = {},
  antes = [], // [[função, argumento]] que rodam na página antes do jogo
} = {}) {
  const solta = await vaga(),
    b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    });
  const c = await b.newContext({ viewport: { width: largura, height: altura }, ...contexto }),
    p = await c.newPage(),
    erros = [];
  p.setDefaultTimeout(10000);
  // sem o nome da placa o jogo começa no Médio; com ele, a renderização por software cairia no Leve
  if (!placa)
    await p.addInitScript(() => {
      const f = WebGL2RenderingContext.prototype.getExtension;
      WebGL2RenderingContext.prototype.getExtension = function (n) {
        return n === 'WEBGL_debug_renderer_info' ? null : f.call(this, n);
      };
    });
  for (const [f, a] of antes) await p.addInitScript(f, a);
  p.on('pageerror', e => {
    erros.push(e.stack);
    console.log('ERRO NA PÁGINA', e.stack.slice(0, 700));
  });
  await p.goto(url || 'file://' + html);
  // com tempo virtual (tools/macaco.cjs) é preciso andar com o relógio; nada de timers da página aqui
  for (const fim = Date.now() + 20000; !(await p.evaluate(() => (window.__vt?.anda(50), !!window.__g?.match)));) {
    if (Date.now() > fim) throw new Error('o jogo não abriu');
    await new Promise(r => setTimeout(r, 50));
  }
  if (parado) await p.evaluate(() => __g.stop());
  return {
    p,
    b,
    c,
    erros,
    // avança s segundos de jogo desenhando só os 2 últimos quadros
    adv: s =>
      p.evaluate(s => {
        const r = __g.stage.r,
          o = r.render,
          n = Math.max(1, Math.round(s * 30));
        for (let i = 0; i < n; i++) {
          r.render = i < n - 2 ? () => {} : o;
          __g.tick(1 / 30);
        }
        r.render = o;
      }, s),
    treino: i =>
      p.evaluate(i => {
        __g.act.train(i);
        const m = __g.match;
        m.intro = 0;
        m.update(0.02);
        for (let k = 0; k < 3; k++) __g.tick(0.05);
      }, i),
    foto: f => p.screenshot({ path: f }),
    fim: async () => {
      await b.close();
      solta();
    },
  };
}
module.exports = { abrir };
