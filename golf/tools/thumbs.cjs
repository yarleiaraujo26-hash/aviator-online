// Fotografa cada buraco dentro do jogo e grava as miniaturas em assets/. Uso: node tools/thumbs.cjs && npm run build
const { chromium } = require('playwright'),
  path = require('path');
(async () => {
  const total = (await import('../src/holes.js')).HOLES.length;
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const one = async list => {
    const p = await b.newPage({ viewport: { width: 480, height: 300 }, deviceScaleFactor: 1 });
    await p.goto('file://' + path.resolve(__dirname, '../../public/golf.html'));
    await p.waitForTimeout(800);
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
      await p.screenshot({ path: `${__dirname}/../assets/${i}.jpg`, type: 'jpeg', quality: 72, scale: 'css' });
    }
    await p.close();
  };
  await Promise.all([0, 1, 2].map(k => one([...Array(total).keys()].filter(i => i % 3 === k))));
  await b.close();
})();
