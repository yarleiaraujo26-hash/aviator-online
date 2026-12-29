// Sentido da câmera no navegador: mouse, dedo e teclado precisam concordar. node test/camera-tela.cjs [pasta das fotos]
const assert = require('assert');
const { abrir } = require('../tools/jogo.cjs');
const fotos = process.argv[2];
(async () => {
  for (const cel of [false, true]) {
    const [L, A] = cel ? [390, 844] : [1280, 720],
      j = await abrir({ largura: L, altura: A, contexto: cel ? { hasTouch: true, isMobile: true } : {} }),
      p = j.p,
      cdp = cel && (await p.context().newCDPSession(p));
    await j.treino(0);
    await p.evaluate(() => __g.match.skipIntro?.());
    await j.adv(2);
    const le = () =>
      p.evaluate(() => {
        const c = __g.stage.camera;
        return { yaw: c.cs.yaw, pitch: c.cs.pitch, topo: c.topYaw, n: __g.match.me.strokes };
      });
    const dedo = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const arrasta = async (x, y, dx, dy, solta = true) => {
      await (cel ? dedo('touchStart', x, y) : (await p.mouse.move(x, y), p.mouse.down()));
      for (let i = 1; i <= 10; i++) {
        const q = [x + (dx * i) / 10, y + (dy * i) / 10];
        await (cel ? dedo('touchMove', ...q) : p.mouse.move(...q));
      }
      const m = await le();
      if (solta) await (cel ? dedo('touchEnd') : p.mouse.up());
      return m;
    };
    const X = L * 0.25,
      Y = A * 0.3,
      nome = cel ? 'dedo' : 'mouse';
    let a = await le(),
      b = await arrasta(X, Y, 100, 0);
    assert(b.yaw - a.yaw > 0.4, `${nome}: arrastar para a direita vira para a direita (${b.yaw - a.yaw})`);
    await j.adv(1);
    const c = await le();
    assert(c.yaw >= b.yaw - 1e-6 && c.yaw - b.yaw < 0.45, `${nome}: o giro termina macio (${c.yaw - b.yaw})`);
    if (fotos) await j.foto(`${fotos}/cam-${nome}.png`);
    a = await le();
    b = await arrasta(X, Y, 0, 60);
    assert(b.pitch > a.pitch, `${nome}: arrastar para baixo sobe a câmera`);
    await j.adv(1);
    await p.evaluate(() => (__g.P.set.invx = __g.P.set.invy = 1));
    a = await le();
    b = await arrasta(X, Y, 80, -40);
    assert(b.yaw < a.yaw && b.pitch > a.pitch, `${nome}: invertido`);
    await p.evaluate(() => (__g.P.set.invx = __g.P.set.invy = 0));
    await j.adv(1);
    if (!cel) {
      a = await le();
      await p.keyboard.down('ArrowRight');
      await j.adv(0.4);
      await p.keyboard.up('ArrowRight');
      assert((await le()).yaw > a.yaw, 'a seta direita vira para o mesmo lado');
    }
    // vista de cima: a pista acompanha o ponteiro, em cima e embaixo do centro
    await p.evaluate(() => __g.stage.camera.vistaTopo(true));
    await j.adv(1.5);
    for (const lado of [-1, 1]) {
      const ponto = () =>
        p.evaluate(s => {
          const c = __g.stage.camera,
            r = 3 * s,
            f = c.foco,
            y = c.vista.yaw;
          window.__pt ||= {};
          const q = (window.__pt[s] ||= [f.x - Math.sin(y) * r, f.y, f.z + Math.cos(y) * r]);
          const v = __g.stage.project(q);
          return v.x;
        }, lado);
      const x1 = L * 0.14,
        y1 = A / 2 + lado * A * 0.12,
        x0 = await ponto(),
        bola = await p.evaluate(() => {
          const b = __g.stage.project(__g.match.me.ball.p);
          return [b.x, b.y];
        });
      assert(Math.hypot(bola[0] - x1, bola[1] - y1) > 76, 'o arrasto começa longe da bola');
      await arrasta(x1, y1, 60, 0);
      await j.adv(0.3);
      assert((await ponto()) > x0, `${nome}: vista de cima, lado ${lado}`);
    }
    assert.equal((await le()).n, 0, 'girar a câmera nunca bate na bola');
    assert.deepEqual(j.erros, []);
    if (fotos) {
      await p.evaluate(() => {
        __g.stage.camera.vistaTopo(false);
        __g.act.settings?.();
      });
      await j.foto(`${fotos}/aj-${nome}.png`);
    }
    await j.fim();
    console.log('ok ', nome);
  }
})().catch(e => (console.log('XX ', e.stack), process.exit(1)));
