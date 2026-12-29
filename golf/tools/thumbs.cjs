// Fotografa cada buraco dentro do jogo e grava as miniaturas em assets/ (webp de 400x250). Uso: node tools/thumbs.cjs && npm run build
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path');
// o próprio navegador reduz e grava em webp
const webp = async (p, png, w = 400, h = 250) =>
  Buffer.from(
    await p.evaluate(
      async ([b, w, h]) => {
        const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob(), {
            resizeWidth: w,
            resizeHeight: h,
            resizeQuality: 'high',
          }),
          c = Object.assign(document.createElement('canvas'), { width: w, height: h });
        c.getContext('2d').drawImage(i, 0, 0);
        return c.toDataURL('image/webp', 0.68).split(',')[1];
      },
      [png.toString('base64'), w, h],
    ),
    'base64',
  );
(async () => {
  const total = (await import('../src/holes.js')).HOLES.length;
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const one = async list => {
    const p = await b.newPage({ viewport: { width: 480, height: 300 }, deviceScaleFactor: 1 });
    await p.goto('file://' + path.resolve(__dirname, '../../public/golf.html'));
    await p.waitForFunction(() => window.__g?.match);
    await p.evaluate(() => {
      __g.stop();
      document.getElementById('ui').style.display = 'none';
    });
    for (const i of list) {
      await p.evaluate(i => {
        __g.act.train(i);
        const m = __g.match,
          c = __g.stage.cs,
          u = m.course.bounds;
        m.intro = 0;
        m.update(0.02);
        __g.tick(0.01);
        __g.stage.mira.esconde();
        const w = u.x1 - u.x0,
          d = u.z1 - u.z0;
        c.autoYaw = null;
        c.yaw = ['Passagem secreta', 'Jangada sagrada', 'Portões do templo'].includes(__g.HOLES[i].name) ? 0.35 : -0.55;
        c.pitch = 0.72;
        c.sd = c.dist = Math.max(9, Math.hypot(w, d) * 0.86);
        c.ahead = 0;
        c.tgt.set((u.x0 + u.x1) / 2, 0.3, (u.z0 + u.z1) / 2);
        m.T = 1.3;
        __g.stage.frame(0.01, 1.3);
      }, i);
      fs.writeFileSync(`${__dirname}/../assets/${i}.webp`, await webp(p, await p.screenshot({ scale: 'css' })));
    }
    await p.close();
  };
  await Promise.all([0, 1, 2].map(k => one([...Array(total).keys()].filter(i => i % 3 === k))));
  await b.close();
})();
