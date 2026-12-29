// Salvamento no navegador de verdade: duas abas, armazenamento bloqueado e cheio, virada de dia com o jogo aberto.
// node test/salvar-tela.cjs (precisa do Playwright, fora do npm test)
const assert = require('assert/strict'),
  { abrir } = require('../tools/jogo.cjs');
const poe = v => (localStorage['tacada-real-v1'] ||= v),
  save = '{"tut":true,"coins":1000,"gems":40,"set":{"q":0,"auto":0}}';
(async () => {
  let j = await abrir({ parado: false, antes: [[poe, save]] });
  const B = await j.c.newPage();
  await B.goto(j.p.url());
  await B.waitForFunction(() => window.__g?.match);
  await j.p.evaluate(() => __g.act.hour());
  await B.waitForFunction(() => __g.P.coins === 1100, null, { polling: 100, timeout: 5000 });
  assert.match(await B.textContent('.pill'), /1\.100/);
  await B.evaluate(() => __g.act.swap());
  await j.p.waitForFunction(() => __g.P.coins === 1600 && __g.P.gems === 28, null, { polling: 100, timeout: 5000 });
  // uma aba no meio da partida continua a partida dela
  await j.p.evaluate(() => __g.act.train(0));
  await B.evaluate(() => __g.act.swap());
  await j.p.waitForFunction(() => __g.P.coins === 2100 && __g.scr === 'game', null, { polling: 100, timeout: 5000 });
  assert.deepEqual(j.erros, []);
  await j.fim();
  for (const modo of ['bloqueado', 'cheio']) {
    j = await abrir({
      antes: [
        [
          m => {
            if (m === 'bloqueado')
              Object.defineProperty(window, 'localStorage', {
                get() {
                  throw new DOMException('negado', 'SecurityError');
                },
              });
            else
              Storage.prototype.setItem = () => {
                throw new DOMException('cheio', 'QuotaExceededError');
              };
          },
          modo,
        ],
      ],
    });
    await j.treino(0);
    const r = await j.p.evaluate(() => {
      __g.act.quit();
      for (const a of ['shop', 'hour', 'daily', 'settings', 'close']) __g.act[a]();
      return [__g.P.coins, __g.scr];
    });
    assert.deepEqual(r, [1100, 'home'], modo);
    assert.deepEqual(j.erros, []);
    await j.fim();
  }
  // o dia, o mês e o ano viram com a janela dos desafios aberta
  j = await abrir({ antes: [[poe, save]] });
  const r = await j.p.evaluate(() => {
    const D = Date,
      l = [];
    let pulo = 0;
    window.Date = class extends D {
      constructor(...a) {
        a.length ? super(...a) : super(D.now() + pulo);
      }
      static now() {
        return D.now() + pulo;
      }
    };
    for (const d of [1, 31, 366]) {
      __g.P.daily.it.forEach(i => (i.p = 99));
      const g = __g.P.guarda.length;
      __g.act.daily();
      pulo += d * 864e5;
      __g.act.claim(0);
      __g.M.track('win');
      __g.act.claim(0);
      l.push(__g.P.guarda.length - g);
      for (const t of ['temporada', 'conquistas', 'perfil', 'sorte']) __g.act.tela(t);
      __g.act.close();
    }
    return l;
  });
  // o clique de receber depois da virada vale: o baú é entregue na hora ou fica guardado
  assert(
    r.every(n => n >= 2),
    'baús de desafio perdidos na virada: ' + r,
  );
  assert.deepEqual(j.erros, []);
  await j.fim();
  console.log('salvamento ok');
})().catch(e => {
  console.error(e);
  process.exit(1);
});
