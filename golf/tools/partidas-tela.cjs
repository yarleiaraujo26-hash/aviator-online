// Partidas inteiras pela tela, nos 4 modos e 5 mundos, com desfechos diferentes: vitória, desempate, derrota, limite de tacadas, tempo esgotado,
// abandono e jogar de novo. Confere placar, dinheiro e volta ao início. Fora do npm test.
// node tools/partidas-tela.cjs [largura] [altura]
const { abrir } = require('./jogo.cjs'),
  { tempoVirtual } = require('./macaco.cjs');
function joga({ modo, ti, jeito }) {
  const g = __g,
    mal = [],
    $ = q => document.querySelector(q),
    anda = s => __vt.anda(s * 1000),
    ate = (f, s, o) => {
      for (let i = 0; i < s * 10; i++) {
        if (f()) return true;
        anda(0.1);
      }
      mal.push('esperou demais: ' + o + ` (${g.scr} ${g.match?.phase} ${$('#modal')?.dataset.tela})`);
      return false;
    };
  g.stage.r.render = g.stage.r.compile = () => {};
  const { P } = g,
    antes = P.coins,
    n0 = P.st.m;
  g.act.play(`${modo}:${ti}`);
  const taxa = antes - P.coins;
  if (!ate(() => g.scr === 'game' && !g.demo && g.match?.phase === 'play', 12, 'começar')) return mal;
  const m = g.match,
    emboca = (eu = m.me) => {
      const c = m.course.cup,
        p = eu.ball.p;
      p[0] = c[0];
      p[1] = c[1] + 0.17;
      p[2] = c[2] + 0.45;
      m.hit(eu, 0, 0.13);
    };
  let buracos = 0,
    desempate = 0;
  for (;;) {
    const h = m.i;
    buracos++;
    if (!ate(() => m.phase === 'play', 15, 'valer')) return mal;
    if (jeito === 'abandona' && h === 1) {
      const c = P.coins;
      g.act.pause();
      anda(0.2);
      $('[data-a="quit"]').click();
      anda(0.5);
      if (g.scr !== 'home' || P.coins !== c || P.st.m !== n0 + 1) mal.push(`abandono: ${g.scr} ${P.coins - c} ${P.st.m - n0}`);
      return mal;
    }
    for (let k = 0; k < 2500 && m.phase === 'play' && !m.me.done; k++) {
      if (jeito === 'empata') {
        if (m.noDes) m.canShoot() && m.hit(m.me, 3.1, 0.03);
        else for (const p of m.players) m.canShoot(p) && emboca(p);
      } else if (m.canShoot()) {
        if (jeito === 'ganha') emboca();
        else if (jeito === 'limite') m.hit(m.me, 3.1, 0.03);
        else if (jeito === 'perde' && m.T > 5) m.me.strokes < 4 ? m.hit(m.me, 3.1, 0.03) : emboca();
      }
      anda(0.1);
    }
    if (!ate(() => $('#modal')?.dataset.tela === 'placar', 60, 'placar')) return mal;
    const ultimo = !!$('[data-a="final"]');
    anda(3);
    if (m.noDes) desempate++;
    for (const p of m.noDes ? [] : [...m.players]) {
      const e = $(`#modal .lin [data-p="${p.id}"] strong`),
        v = m.elim ? p.score : m.rush ? p.pts : p.total;
      if (e && e.textContent !== String(v)) mal.push(`placar ${p.name}: ${e.textContent} e devia ser ${v}`);
      const casas = p.card.reduce((s, c) => s + c.s, 0);
      if (!m.rush && !m.elim && casas !== p.total) mal.push(`total ${p.name}: ${p.total}, soma ${casas}`);
    }
    if (h % 2) ate(() => $('#modal')?.dataset.tela !== 'placar', 12, 'avanço automático');
    else $('#modal .cont').click();
    if (ultimo) break;
    if (!ate(() => m.i === h + 1 || m.noDes, 5, 'próximo buraco')) return mal;
  }
  if (!ate(() => $('#modal')?.dataset.tela === 'final', 20, 'tela final')) return mal;
  anda(4);
  if (jeito === 'empata' && desempate !== 1) mal.push('empate geral sem desempate');
  if (P.st.m !== n0 + 1) mal.push('partida contada ' + (P.st.m - n0));
  if ($('#modal .esp')) mal.push('prêmio que não apareceu');
  const pos = m.ranking().indexOf(m.me) + 1;
  if (jeito === 'ganha' && pos > 2 && modo !== 'rush') mal.push('embocou tudo de primeira e ficou em ' + pos);
  const nova = $('#modal [data-a="play"]') || $('#modal [data-a="quit"]'),
    c = P.coins;
  nova.click();
  anda(4);
  if (nova.dataset.a === 'play') {
    if (g.match === m || g.scr !== 'game' || P.coins > c) mal.push('jogar de novo não abriu outra partida');
    g.act.quit();
    anda(0.5);
  }
  if (g.scr !== 'home' || !g.demo) mal.push('não voltou ao início');
  return Object.assign(mal, {
    resumo: `${buracos} buracos${desempate ? ' com desempate' : ''}, ${pos}º, taxa ${taxa}, saldo ${P.coins - antes}`,
  });
}
(async () => {
  const [largura = 1366, altura = 768] = process.argv.slice(2).map(Number);
  let mau = 0,
    k = 0;
  const JEITOS = ['ganha', 'perde', 'limite', 'tempo', 'abandona'];
  for (const modo of ['classic', 'rush', 'duelo', 'elim']) {
    const j = await abrir({
      parado: false,
      largura,
      altura,
      antes: [
        [tempoVirtual, 7 + k],
        [() => (localStorage['tacada-real-v1'] ||= '{"tut":true,"coins":90000,"xp":9000,"set":{"q":0,"auto":0}}'), 0],
      ],
    });
    for (let n = 0; n < 6; n++) {
      const ti = n % 5,
        jeito = n < 5 ? JEITOS[(n + k) % 5] : 'empata',
        r = await j.p.evaluate(
          a => {
            const f = window.__joga || (window.__joga = eval('(' + a.f + ')')),
              l = f(a);
            return { l: [...l], resumo: l.resumo };
          },
          { f: joga.toString(), modo, ti, jeito },
        );
      console.log(`${r.l.length ? '!!' : 'ok'}  ${modo} mundo ${ti} ${jeito}: ${r.resumo || ''} ${r.l.join('; ')}`);
      mau += r.l.length;
      if (r.l.length) await j.p.reload().then(() => j.p.evaluate(() => __vt.anda(500)));
    }
    mau += j.erros.length;
    k++;
    await j.fim();
  }
  process.exit(mau ? 1 : 0);
})();
