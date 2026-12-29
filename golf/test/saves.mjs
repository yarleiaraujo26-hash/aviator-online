// Saves de versões antigas, estragados e com o relógio do computador fora de hora. node test/saves.mjs
import assert from 'node:assert/strict';
const RealDate = Date,
  AGORA = new RealDate(2026, 4, 20, 15).getTime();
let agora = AGORA,
  guardado = null;
globalThis.Date = class extends RealDate {
  constructor(...a) {
    super(...(a.length ? a : [agora]));
  }
  static now() {
    return agora;
  }
};
globalThis.localStorage = { getItem: () => guardado, setItem: (_, v) => (guardado = v) };
const M = await import('../src/meta.js'),
  T = await import('../src/progresso/temporada.js'),
  C = await import('../src/progresso/conquistas.js'),
  S = await import('../src/progresso/passos.js'),
  { estrelas, marca } = await import('../src/progresso/marcas.js'),
  { HOLES, THEMES } = await import('../src/holes.js');
const abre = s => {
  guardado = typeof s === 'string' ? s : JSON.stringify(s);
  return M.load();
};
const H = 36e5;
// formato da primeira versão, sem bandeira, embocada, marcas, conquistas nem temporada
const antigo = () => ({
  name: 'Bia',
  coins: 3210,
  gems: 41,
  xp: 700,
  clubs: { raiz: { lv: 3, cards: 5 }, regua: { lv: 2, cards: 1 }, cometa: { lv: 1, cards: 2 } },
  club: 'cometa',
  ball: 'galaxia',
  trail: 'brasa',
  balls: ['classica', 'galaxia'],
  trails: ['nuvem', 'brasa'],
  chests: [{ type: 'prata', at: 0 }, { type: 'ouro', at: AGORA - 1000 }, null, { type: 'madeira', at: 0 }],
  st: { m: 40, w: 12, ace: 3, sink: 110, streak: 2, best: 4 },
  daily: {
    day: 20260520,
    it: [
      { id: 'play', p: 3, got: false },
      { id: 'win', p: 1, got: true },
      { id: 'ace', p: 0, got: false },
    ],
  },
  hourly: AGORA - 2 * H,
  lucky: 20260519,
  set: { s: 0.5, m: 0, q: 1, inv: true },
  tut: true,
});
const testes = {
  'acessibilidade: ajustes antigos ficam, o ambiente herda os efeitos e o resto começa no padrão'() {
    const s = abre(antigo()).set;
    assert.deepEqual([s.s, s.m, s.q, s.inv, s.a], [0.5, 0, 1, true, 0.5]);
    assert.deepEqual(
      [s.mudo, s.forca, s.texto, s.formas, s.forte, s.calmo, s.tremor, s.vibra, s.rep, s.dicas],
      [0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
    );
    assert.deepEqual(s.teclas, {});
    const t = abre({ ...antigo(), set: { s: 0.5, a: 0.1, texto: 2, teclas: { esq: ['KeyJ', ''] } } }).set;
    assert.deepEqual([t.a, t.texto, t.teclas], [0.1, 2, { esq: ['KeyJ', ''] }]);
  },
  'save antigo mantém tudo e ganha os campos novos'() {
    const P = abre(antigo());
    assert.equal(P.name, 'Bia');
    assert.deepEqual([P.coins, P.gems, P.xp], [3210, 41, 700]);
    assert.deepEqual(P.clubs.raiz, { lv: 3, cards: 5 });
    assert.deepEqual([P.club, P.ball, P.trail, P.flag, P.festa], ['cometa', 'galaxia', 'brasa', 'mundo', 'confete']);
    assert.equal(P.set.inv, true);
    assert.equal(P.st.w, 12);
    assert.equal(P.fatos.ace, 3);
    assert.equal(S.ativo(), false);
    assert.equal(P.daily.it[0].p, 3);
    assert.ok(C.prontas().length > 3);
    assert.equal(P.chests.filter(Boolean).length, 3);
    assert.ok(P.chests.filter(c => c?.at > agora).length === 1);
  },
  'premiação de nível não é paga de novo a quem já era de nível alto'() {
    const P = abre(antigo()),
      g = P.gems;
    M.premia({ pos: 6, n: 6, modo: 'classic', ti: 0 });
    assert.ok(P.gems - g <= 5);
  },
  'quem tinha o último mundo no nível 9 continua com ele'() {
    let xp = 0;
    for (let l = 1; l < 9; l++) xp += M.xpFor(l);
    abre({ ...antigo(), xp });
    assert.ok(M.unlocked(THEMES.length - 1));
  },
  'ida e volta do save novo'() {
    const P = abre(antigo());
    P.marcas['bosque/' + HOLES[0].name] = { s: 1, t: 3.2, n: 2 };
    T.ganha(47);
    T.receberTudo();
    M.save();
    const era = JSON.parse(JSON.stringify(P));
    assert.deepEqual(M.load(), era);
    assert.equal(estrelas(HOLES[0]), 3);
  },
  'marca de buraco que não existe mais não atrapalha'() {
    const P = abre({ ...antigo(), marcas: { 'bosque/Sumiu': { s: 1, t: 1, n: 1 }, 'bosque/x': null } });
    assert.equal(C.CONQ.find(c => c.id === 'buracos').v(), 0);
    assert.equal(marca(HOLES[0]), null);
    assert.ok(P);
  },
  'save estragado abre assim mesmo'() {
    for (const s of [
      '{',
      'null',
      '[]',
      '7',
      '{"coins":null,"xp":"x","clubs":[],"chests":{},"daily":{"day":1},"st":null,"set":3,"temp":[],"fatos":{"ace":"a"},"passos":7}',
      '{"clubs":{"nada":{"lv":99}},"club":"nada","ball":"nada","balls":["nada"],"chests":[{"type":"nada"},{"type":"ouro","at":"x"}],"modos":{"duelo":5},"conq":{"primeira":null},"ult":{"m":"x","ti":44}}',
    ]) {
      const P = abre(s);
      assert.ok(Number.isFinite(P.coins) && Number.isFinite(P.xp), s);
      assert.ok(P.clubs[P.club] && P.balls.includes(P.ball), s);
      M.premia({ pos: 1, n: 6, modo: 'duelo', ti: 0 });
      T.ganha(30);
      T.receberTudo();
      for (let c; (c = C.prontas()[0]);) C.receber(c.id);
      assert.ok(Number.isFinite(P.coins) && Number.isFinite(P.gems), s);
    }
  },
  'relógio que volta não prende baú, moeda grátis nem desafio'() {
    const P = abre(antigo());
    agora = AGORA + 400 * 24 * H;
    M.newDay();
    P.hourly = agora;
    M.useLucky();
    M.fila();
    M.save();
    agora = AGORA;
    M.load();
    const Q = M.P;
    assert.ok(Q.hourly <= agora);
    assert.ok(M.luckyFree());
    assert.equal(Q.daily.day, 20260520);
    for (let i = 0; i < 40 && Q.chests.some(Boolean); i++) {
      agora += H;
      M.fila();
      Q.chests.forEach((c, k) => c?.at && c.at <= agora && M.tiraBau(k));
    }
    assert.ok(!Q.chests.some(Boolean));
  },
  'desafio pronto fica guardado quando o dia vira'() {
    const P = abre(antigo());
    agora = AGORA + 24 * H;
    M.newDay();
    assert.deepEqual(P.guarda, ['prata']);
  },
  'temporada que vira entrega o que estava pronto e não perde estrelas se o relógio voltar'() {
    const P = abre(antigo());
    T.ganha(T.POR_DEGRAU * 3 + 4);
    const c = P.coins;
    agora = new RealDate(2026, 5, 2, 10).getTime();
    assert.equal(T.atual().n, 0);
    assert.equal(P.temp.sobra.n, 3);
    assert.ok(P.coins > c);
    agora = AGORA;
    const a = T.atual();
    assert.equal(a.n, 3);
    assert.equal(a.prontos.length, 0);
  },
  'sem moedas ainda dá para jogar no primeiro mundo'() {
    const P = abre({ ...antigo(), coins: 0 });
    assert.equal(M.taxa(0), 0);
    M.premia({ pos: 6, n: 6, modo: 'classic', ti: 0, free: true });
    assert.ok(P.coins > 0);
  },
};
let ruim = 0;
for (const [n, f] of Object.entries(testes)) {
  agora = AGORA;
  try {
    f();
    console.log('ok  ' + n);
  } catch (e) {
    ruim++;
    console.log('ERRO ' + n + '\n    ' + (e.stack || e).split('\n').slice(0, 4).join('\n    '));
  }
}
process.exit(ruim ? 1 : 0);
