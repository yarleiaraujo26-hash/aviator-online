// Partida online de verdade em 2 páginas de navegador, da entrada à tela final. Precisa do Playwright (fora do npm test).
// node test/salas-tela.cjs [modo] [pasta das fotos]
const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  assert = require('assert/strict');
const { Server } = require('socket.io'),
  golf = require('../../golf-salas.js'),
  { abrir } = require('../tools/jogo.cjs');
const modo = process.argv[2] || 'classic',
  dir = process.argv[3],
  dorme = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { buildHole } = await import('../src/holes.js'),
    { World } = await import('../src/physics.js'),
    { think, runAll } = await import('../src/bot.js');
  const html = fs.readFileSync(path.resolve(__dirname, '../../public/golf.html')),
    h = http.createServer((q, r) => (r.setHeader('content-type', 'text/html'), r.end(html))),
    io = new Server(h),
    { salas } = golf(io, { tempos: { resolve: 1500 } });
  await new Promise(r => h.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${h.address().port}/golf.html`,
    // gráficos no Leve: sem placa de vídeo, duas páginas ao mesmo tempo ficam lentas demais
    leve = p => p.addInitScript(() => localStorage['tacada-real-v1'] || (localStorage['tacada-real-v1'] = '{"set":{"q":0}}')),
    j = await abrir({ url, largura: 1024, altura: 600, parado: false });
  let b2;
  const foto = async (p, n) => dir && (await p.screenshot({ path: `${dir}/${modo}-${n}.png` }));
  try {
    const A = j.p,
      c2 = await j.b.newContext({ viewport: { width: 1024, height: 600 } }),
      B = (b2 = await c2.newPage());
    await leve(A);
    await leve(B);
    await A.goto(url);
    await A.waitForFunction(() => window.__g?.match);
    B.setDefaultTimeout(20000);
    A.setDefaultTimeout(20000);
    B.on('pageerror', e => (j.erros.push(e.stack), console.log('ERRO', e.stack)));
    // Ana cria a sala
    await A.evaluate(() => __g.act.online());
    await A.fill('#nomeS', 'Ana');
    await foto(A, '1-entrada');
    await A.click('[data-a="mk"]');
    await A.waitForSelector('.code');
    const code = await A.textContent('.code');
    await A.click(`[data-v="mode:${modo}"]`);
    await A.click('[data-v="theme:0"]');
    if (modo !== 'duelo') await A.click('[data-v="bots:facil"]');
    // 3 buracos bastam: o padrão de 7 só repetiria o mesmo caminho
    if (modo !== 'elim') await A.click('[data-v="n:3"]');
    // Beto entra pelo link
    await B.goto(`${url}?sala=${code}`);
    await B.waitForSelector('#cod');
    assert.equal(await B.inputValue('#cod'), code);
    await B.fill('#nomeS', 'Beto');
    await B.click('[data-a="join"]');
    await B.click('[data-a="pronto"]');
    await A.waitForSelector('[data-a="startR"]:not([disabled])');
    await foto(A, '2-sala-dono');
    await foto(B, '3-sala-amigo');
    await A.click('[data-a="startR"]');
    const estado = p =>
      p.evaluate(() => {
        const m = __g.match;
        if (!m?.foto) return null;
        const o = m.todos.find(q => !q.me && !q.bot);
        return {
          i: m.i,
          h: m.idDe(m.i),
          fase: m.phase,
          pode: m.canShoot() && !document.getElementById('modal'),
          T: m.T,
          p: [...m.me.ball.p],
          sw: m.me.ball.p.sw,
          surf: m.me.ball.surf,
          n: m.me.strokes,
          feito: m.me.done,
          fora: m.me.fora,
          outro: { p: [...o.ball.p], n: o.strokes, feito: o.done },
          robos: m.players.filter(q => q.bot).map(q => ({ p: [...q.ball.p], n: q.strokes, rem: q.remote })),
          final: document.getElementById('modal')?.dataset.tela === 'final',
        };
      });
    await A.waitForFunction(() => __g.match?.foto && __g.match.phase === 'play');
    await B.waitForFunction(() => __g.match?.foto && __g.match.phase === 'play');
    // relógio comum: lido nas duas páginas ao mesmo tempo
    const le = p => p.evaluate(() => (__g.match.net.agora() - __g.match.t0) / 1000 - Date.now() / 1000),
      [ta, tb] = await Promise.all([le(A), le(B)]);
    console.log('diferença entre os relógios:', Math.abs(ta - tb).toFixed(3), 's');
    assert(Math.abs(ta - tb) < 0.1);
    const pistas = {};
    let recarregou = false,
      viuRobo = 0,
      t0 = Date.now();
    const joga = async p => {
      const e = await estado(p);
      if (!e?.pode) return e;
      // a mira sai do robô, em Node; a tacada passa pelo jogo de verdade
      const c = (pistas[e.h] ||= buildHole(e.h)),
        s = runAll(think(c, new World(c), Object.assign([...e.p], { sw: e.sw }), 1, e.T + 0.6, e.surf, 40)),
        q = s[0];
      await p.evaluate(q => __g.match.hit(__g.match.me, q.a, q.w), q);
      return e;
    };
    for (let k = 0; ; k++) {
      assert(Date.now() - t0 < 400000, 'a partida não acabou');
      const ea = await joga(A);
      if (k === 6) await foto(A, '4-jogo');
      if (ea?.robos?.length) {
        const eb = await estado(B);
        if (eb?.i === ea.i && eb.robos.some(q => q.n) && ea.fase === 'play' && eb.robos.every(q => q.rem)) viuRobo++;
      }
      // Beto recarrega a página no meio do primeiro buraco e precisa voltar com as mesmas tacadas
      const eb = await estado(B);
      if (!recarregou && eb?.n >= 1 && !eb.feito && eb.fase === 'play') {
        recarregou = true;
        await B.reload();
        await B.waitForFunction(() => window.__g?.match?.foto, null, { timeout: 25000 });
        const d = await estado(B);
        console.log('recarregou: tacadas', eb.n, '->', d.n, 'buraco', eb.i, '->', d.i);
        if (d.i === eb.i) assert(d.n >= eb.n);
      } else await joga(B);
      for (const p of [A, B]) {
        const s = await p.$('[data-a="segue"]:not([disabled])');
        if (s && (await s.isVisible())) {
          await dorme(900);
          await foto(p, `5-placar-${p === A ? 'A' : 'B'}`);
          await s.click({ timeout: 2000 }).catch(() => {});
        }
      }
      const f = await Promise.all([A, B].map(p => p.evaluate(() => document.getElementById('modal')?.dataset.tela === 'final')));
      if (f.every(Boolean)) break;
      await dorme(120);
    }
    await dorme(3500);
    const res = await Promise.all(
      [A, B].map(p => p.evaluate(() => __g.match.ranking().map(q => [q.name, q.total, q.pts, q.fora, q.card.length].join()))),
    );
    console.log(res[0].join(' | '), '\nquadros em que a página 2 viu robôs da página 1:', viuRobo);
    assert.deepEqual(res[0], res[1], 'as duas páginas precisam mostrar o mesmo resultado');
    assert(recarregou);
    await foto(A, '6-final-A');
    await foto(B, '6-final-B');
    // revanche com o mesmo grupo
    const antes = [...salas.values()][0].partida;
    await A.click('[data-a="revanche"]');
    await B.waitForFunction(() => /1 de 2/.test(document.querySelector('.esperaR')?.textContent));
    await B.click('[data-a="revanche"]');
    await A.waitForFunction(() => __g.match?.i === 0 && __g.match.phase === 'intro');
    assert.equal([...salas.values()][0].partida, antes + 1);
    // Ana sai: Beto vence sozinho ou segue com os robôs, e vira o dono
    await A.evaluate(() => __g.act.quit());
    await dorme(500);
    assert.equal([...salas.values()][0].host, [...salas.values()][0].p.keys().next().value);
    assert.deepEqual(j.erros, []);
    console.log('ok  partida online', modo, 'em 2 páginas,', Math.round((Date.now() - t0) / 1000), 's');
  } catch (e) {
    console.log('XX ', e.stack);
    await foto(j.p, 'erro-A').catch(() => {});
    if (b2) await foto(b2, 'erro-B').catch(() => {});
    process.exitCode = 1;
  }
  await j.fim();
  io.close();
  process.exit();
})();
