// Salas online com clientes socket.io de mentira, sem navegador: node test/salas.mjs [filtro]
import http from 'node:http';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const req = createRequire(import.meta.url),
  { Server } = req('socket.io'),
  { io } = req(req('node:path').join(req.resolve('socket.io'), '../../client-dist/socket.io.js')),
  golf = req('../../golf-salas.js');
const RAPIDO = {
    intro: 250,
    placar: 1500,
    volta: 1500,
    lobby: 1200,
    dono: 300,
    mudo: 60000,
    atraso: 100,
    resolve: 200,
    limite: 600,
    caido: 500,
    passo: 40,
  },
  dorme = ms => new Promise(r => setTimeout(r, ms));
async function servidor(o = {}) {
  const h = http.createServer(),
    s = new Server(h),
    g = golf(s, { tempos: { ...RAPIDO, ...o.tempos }, limites: { criar: 1000, ...o.limites } });
  await new Promise(r => h.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${h.address().port}/golf`,
    todos = [];
  return {
    salas: g.salas,
    async cliente(nome) {
      const c = new Cliente(url, nome);
      todos.push(c);
      await c.liga();
      return c;
    },
    async fim() {
      todos.forEach(c => c.k.disconnect());
      g.fim();
      await s.close();
    },
  };
}
const est = (T, x = 0, parado = 1, falta = 5) => [T, x, 0, 0, 0, 0, 0, 0, 0, 0, parado, 0, 0, 0, falta, x, 0, 0, 0];
class Cliente {
  constructor(url, nome) {
    Object.assign(this, { url, nome, log: [], esp: [] });
  }
  async liga() {
    this.k = io(this.url, { transports: ['websocket'], forceNew: true, reconnection: false });
    this.k.onAny((ev, d) => {
      this.log.push([ev, d]);
      if (ev === 'room') this.sala = d;
      if (ev === 'hole') this.pega(d);
      if (ev === 'motor') this.j.motor = d.id;
      this.esp = this.esp.filter(e => !(e.ev === ev && e.f(d) && (e.ok(d), true)));
    });
    await new Promise((ok, no) => (this.k.once('connect', ok), this.k.once('connect_error', no)));
  }
  pega(j) {
    this.j = j;
    this.n = Object.fromEntries(j.ps.map(p => [p.id, p.strokes]));
  }
  pede(ev, d) {
    return this.k.timeout(2000).emitWithAck(ev, d);
  }
  manda(ev, d) {
    this.k.emit(ev, d);
  }
  // a mensagem já recebida não conta: chame antes de provocar
  espera(ev, f = () => true, ms = 5000) {
    return new Promise((ok, no) => {
      const t = setTimeout(() => no(new Error(`${this.nome}: "${ev}" não chegou em ${ms} ms`)), ms);
      this.esp.push({ ev, f, ok: d => (clearTimeout(t), ok(d)) });
    });
  }
  async cria(d) {
    Object.assign(this, await this.pede('create', { name: this.nome, skin: 'sol', ...d }));
    return this.sala.code;
  }
  async entra(code) {
    const r = await this.pede('join', { code, name: this.nome });
    if (!r.err) Object.assign(this, r);
    return r;
  }
  async volta(o) {
    await this.liga();
    const r = await this.pede('volta', { code: this.sala.code, id: this.eu, tok: this.tok, ...o });
    if (r.jogo) this.pega(r.jogo);
    return r;
  }
  get T() {
    return (Date.now() - this.j.t0) / 1000;
  }
  async vale() {
    await dorme(Math.max(0, this.j.t0 - Date.now()) + 30);
  }
  bate(id = this.eu, T = this.T) {
    this.manda('shot', { id, i: this.j.i, n: ++this.n[id], T, w: 0.5 });
  }
  // termina o buraco com n tacadas
  joga(n, { id = this.eu, desiste = false } = {}) {
    const T0 = this.T - n * 0.21;
    if (T0 < 0) return dorme(-T0 * 1000 + 20).then(() => this.joga(n, { id, desiste }));
    for (let k = 0; k < n; k++) this.bate(id, T0 + k * 0.21);
    if (desiste) this.manda('pos', [[id, ...est(this.T)]]);
    this.manda('done', { id, i: this.j.i, strokes: n, t: this.T, gaveUp: desiste });
  }
}
async function mesa(S, n, cfg) {
  const c = [];
  for (let i = 0; i < n; i++) c.push(await S.cliente('J' + (i + 1)));
  const code = await c[0].cria(cfg);
  for (const x of c.slice(1)) assert.equal((await x.entra(code)).err, undefined);
  return c;
}
async function comeca(c) {
  const h = c.map(x => x.espera('hole'));
  c.slice(1).forEach(x => x.manda('pronto', true));
  await dorme(30);
  c[0].manda('start');
  await Promise.all(h);
}
const todos = (c, ev, f, ms) => Promise.all(c.map(x => x.espera(ev, f, ms)));

const testes = {
  async 'partida Clássica com 2 pessoas, revanche e placar igual para todos'(S) {
    const [a, b] = await mesa(S, 2, { mode: 'classic', theme: 0, n: 3 });
    assert.deepEqual(a.sala.players.length, 1);
    let ant;
    for (let volta = 0; volta < 2; volta++) {
      if (!volta) await comeca([a, b]);
      else {
        const h = todos([a, b], 'hole');
        a.manda('revanche');
        await dorme(50);
        b.manda('revanche');
        await h;
      }
      assert.equal(a.j.holes.length, 3);
      assert(a.j.holes.every(h => h < golf.QTD[0]));
      if (ant) assert(!a.j.holes.some(h => ant.includes(h)), 'a revanche repetiu buracos');
      ant = a.j.holes;
      for (let i = 0; i < 3; i++) {
        await a.vale();
        const f = todos([a, b], 'close');
        await a.joga(1);
        await b.joga(3);
        const [x, y] = await f;
        assert.deepEqual(x, y);
        assert.equal(x.last, i === 2);
        assert.equal(x.ps.find(p => p.id === a.eu).total, i + 1);
        assert.equal(x.ordem[0], a.eu);
        const prox = todos([a, b], i < 2 ? 'hole' : 'over', undefined, 1200);
        a.manda('segue');
        b.manda('segue');
        await prox;
      }
    }
  },
  async 'Eliminação completa com 6 pessoas'(S) {
    const c = await mesa(S, 6, { mode: 'elim', theme: 1 });
    await comeca(c);
    assert.equal(c[0].j.holes.length, 5);
    for (let i = 0; i < 5; i++) {
      await c[0].vale();
      const f = todos(c, 'close'),
        vivos = c.slice(0, 6 - i);
      // o último da lista sempre usa mais tacadas; com todos parados a sala fecha assim que ele não alcança ninguém
      await Promise.all(vivos.map((x, k) => (k === vivos.length - 1 ? 0 : x.joga(1))));
      // ainda dá para empatar sem ter batido: só fecha depois que a primeira dele para fora do copo
      const u = vivos.at(-1);
      u.bate();
      await dorme(60);
      u.manda('pos', [[u.eu, ...est(u.T)]]);
      const r = (await f)[0];
      assert.equal(r.ps.find(p => p.id === vivos.at(-1).eu).fora, i + 1);
      assert.equal(r.last, i === 4);
      const p = todos(c, r.last ? 'over' : 'hole');
      c.forEach(x => x.manda('segue'));
      await p;
    }
    assert.deepEqual(
      c[0].log.findLast(l => l[0] === 'close')[1].ordem,
      c.map(x => x.eu),
    );
  },
  async 'Corrida: pontos por menos tacadas, mesmo chegando depois; quem não termina fica em zero'(S) {
    const c = await mesa(S, 3, { mode: 'rush', n: 3 });
    await comeca(c);
    await c[0].vale();
    const f = c[0].espera('close');
    await c[1].joga(2);
    await dorme(60);
    await c[0].joga(1);
    await c[2].joga(1, { desiste: true });
    const g = Object.fromEntries((await f).ps.map(p => [p.id, p.gain]));
    assert.deepEqual([g[c[1].eu], g[c[0].eu], g[c[2].eu]], [7, 10, 0]);
  },
  async 'empate vai ao desempate, uma tacada cada, e vence a bola mais perto'(S) {
    const c = await mesa(S, 3, { mode: 'classic', n: 3 }),
      [a, b, x] = c;
    await comeca(c);
    for (let i = 0; i < 3; i++) {
      await a.vale();
      const f = todos(c, 'close');
      await Promise.all([a.joga(2), b.joga(2), x.joga(3)]);
      const [r] = await f;
      assert.equal(r.last, false);
      assert.deepEqual(r.vai?.ps?.slice().sort(), i === 2 ? [a.eu, b.eu].sort() : undefined);
      const h = todos(c, 'hole');
      c.forEach(q => q.manda('segue'));
      await h;
    }
    assert(golf.DESEMPATES.includes(a.j.des.hole));
    await a.vale();
    const perto = d => {
        const e = est(1);
        e[14] = d;
        return e;
      },
      f = todos(c, 'close');
    for (const [q, d] of [
      [a, 5],
      [b, 1.5],
    ]) {
      const T0 = q.T;
      q.bate(q.eu, T0);
      const no = q.espera('corrige');
      q.bate(q.eu, T0 + 0.3);
      await no;
      const e = perto(d);
      e[0] = q.T + 0.35;
      q.manda('pos', [[q.eu, ...e]]);
      q.manda('done', { id: q.eu, i: q.j.i, strokes: 1, t: q.T + 0.4, gaveUp: true });
    }
    // quem não empatou só assiste
    const no = x.espera('corrige', undefined, 300).catch(() => 'calado');
    x.bate();
    assert.equal(await no, 'calado');
    const [r] = await f;
    assert.equal(r.last, true);
    assert.deepEqual(r.ordem, [b.eu, a.eu, x.eu]);
  },
  async 'sala cheia, código errado, Duelo com 2 e regras de entrada'(S) {
    const c = await mesa(S, 6),
      x = await S.cliente('X');
    assert.match((await x.entra(c[0].sala.code)).err, /cheia/);
    assert.match((await x.entra('0000')).err, /não encontrada/);
    const av = c[0].espera('aviso');
    c[0].manda('cfg', { mode: 'duelo' });
    assert.match(await av, /2 jogadores/);
    const a2 = c[0].espera('aviso');
    c[0].manda('start');
    assert.match(await a2, /pronto/);
    const so = await S.cliente('So');
    await so.cria({ mode: 'duelo' });
    const a3 = so.espera('aviso');
    so.manda('start');
    assert.match(await a3, /mais uma pessoa/);
    const [d1, d2] = [await S.cliente('D1'), await S.cliente('D2')];
    assert.equal((await d1.entra(so.sala.code)).err, undefined);
    assert.match((await d2.entra(so.sala.code)).err, /cheia/);
    // só o dono configura e expulsa
    c[1].manda('cfg', { mode: 'rush' });
    c[1].manda('expulsa', c[2].eu);
    c[1].manda('start');
    await dorme(60);
    assert.equal(c[1].sala.mode, 'classic');
    assert.equal(c[1].sala.players.length, 6);
    // o mundo com menos buracos limita a quantidade
    c[0].manda('cfg', { theme: 0, n: 10 });
    await dorme(60);
    assert(c[0].sala.n <= golf.QTD[0]);
  },
  async 'expulsar: sai da sala e não volta com o mesmo código'(S) {
    const [a, b] = await mesa(S, 2),
      e = b.espera('expulso');
    a.manda('expulsa', b.eu);
    await e;
    await dorme(40);
    assert.equal(a.sala.players.length, 1);
    assert.match((await b.entra(a.sala.code)).err, /tirou você/);
  },
  async 'dono sai no meio: a sala troca de dono e a partida segue'(S) {
    const c = await mesa(S, 3, { bots: 'facil' });
    await comeca(c);
    assert.equal(c[0].j.ps.length, 6);
    assert.equal(c[0].j.motor, c[0].eu);
    await c[1].vale();
    const s = c[1].espera('saiu'),
      m = todos([c[1], c[2]], 'motor'),
      f = todos([c[1], c[2]], 'close');
    c[0].manda('sair');
    assert.equal((await s).id, c[0].eu);
    const [mt] = await m;
    assert.equal(mt.id, c[1].eu);
    assert.equal(mt.ps.length, 3);
    await dorme(40);
    assert.equal(c[1].sala.host, c[1].eu);
    // o novo motor resolve os robôs
    const rs = c[1].espera('resolve');
    await c[1].joga(1);
    await c[2].joga(2);
    await rs;
    for (const b of c[1].j.ps.filter(p => p.bot)) await c[1].joga(1, { id: b.id });
    const [r] = await f;
    assert.equal(r.ps.filter(p => p.gaveUp).length, 1);
    assert.equal(r.ordem.at(-1), c[0].eu, 'quem saiu deveria ficar por último');
  },
  async 'cair e voltar: mesma partida, tacadas e placar mantidos'(S) {
    const c = await mesa(S, 3);
    await comeca(c);
    const [a, b, d] = c;
    await a.vale();
    await dorme(300);
    b.bate();
    b.manda('pos', [[b.eu, ...est(b.T + 0.01, 7)]]);
    await dorme(60);
    const ca = todos([a, d], 'caiu');
    b.k.disconnect();
    await ca;
    const vo = a.espera('voltou'),
      r = await b.volta(),
      eu = r.jogo.ps.find(p => p.id === b.eu);
    await vo;
    assert.equal(eu.strokes, 1);
    assert.equal(eu.est[1], 7);
    assert.equal(r.jogo.t0, a.j.t0);
    const f = todos(c, 'close');
    await dorme(220);
    b.bate();
    b.manda('done', { i: 0, t: b.T + 0.1, gaveUp: false });
    await a.joga(1);
    await d.joga(1);
    assert.equal((await f)[1].ps.find(p => p.id === b.eu).strokes, 2);
    // dono cai na sala parada e volta depois da troca
    assert.equal((await (await S.cliente('Z')).pede('volta', { code: a.sala.code, id: b.eu, tok: 'x' })).fim, true);
  },
  async 'quem não volta não trava os outros nem impede o fim'(S) {
    const c = await mesa(S, 3, { n: 3 });
    await comeca(c);
    await c[0].vale();
    const sv = c[0].espera('saiu', undefined, 4000);
    c[2].k.disconnect();
    for (let i = 0; i < 3; i++) {
      await c[0].vale();
      const f = todos(c.slice(0, 2), 'close', undefined, 4000);
      await c[0].joga(1);
      await c[1].joga(2);
      const [r] = await f,
        p = todos(c.slice(0, 2), r.last ? 'over' : 'hole');
      c[0].manda('segue');
      c[1].manda('segue');
      await p;
    }
    assert.equal((await sv).id, c[2].eu);
    assert.equal((await c[2].volta()).fim, true);
  },
  async 'um dos dois abandona o Duelo: o outro vence na hora'(S) {
    const [a, b] = await mesa(S, 2, { mode: 'duelo' });
    await comeca([a, b]);
    const f = a.espera('close');
    b.manda('sair');
    const r = await f;
    assert.equal(r.last, true);
    assert.equal(r.ordem[0], a.eu);
    await a.espera('over', undefined, 3000);
  },
  async 'dono cai na sala e outro assume; entrar no meio espera a próxima'(S) {
    const [a, b] = await mesa(S, 2, { bots: 'medio' });
    a.k.disconnect();
    await b.espera('room', r => r.host === b.eu, 2000);
    await dorme(1300);
    assert.equal(b.sala.players.length, 1);
    await comeca([b]);
    assert.equal(b.j.ps.length, 6);
    const x = await S.cliente('Tarde');
    await x.entra(b.sala.code);
    assert.equal(x.sala.players.find(p => p.id === x.eu).espera, true);
    assert.equal(
      x.log.some(l => l[0] === 'hole'),
      false,
    );
    b.manda('sair');
    await x.espera('room', r => !r.jogando);
    assert.equal(x.sala.host, x.eu);
  },
  async 'tacadas e tempos impossíveis são rejeitados e a partida continua'(S) {
    const [a, b] = await mesa(S, 2);
    await comeca([a, b]);
    a.manda('shot', { i: 0, n: 1, T: 0 }); // antes de valer: o relógio aceita só a folga
    await a.vale();
    const p = [...S.salas.values()][0].p.get(a.eu),
      n0 = p.strokes;
    for (const d of [
      { i: 0, n: 9, T: a.T },
      { i: 0, n: n0 + 1, T: 1e9 },
      { i: 0, n: n0 + 1, T: -5 },
      { i: 0, n: n0 + 1, T: NaN },
      { i: 3, n: n0 + 1, T: a.T },
      { i: 0, n: '2', T: 'x' },
      {},
    ])
      a.manda('shot', d);
    a.manda('done', { i: 0, t: 99 });
    a.manda('done', { i: 0, t: -1 });
    b.manda('done', { i: 0, t: b.T }); // sem nenhuma tacada
    b.manda('done', { id: a.eu, i: 0, t: b.T }); // bola dos outros
    await dorme(80);
    assert.equal(p.strokes, n0);
    assert.equal(p.done, false);
    // rajada: a segunda tacada precisa esperar a bola parar
    await dorme(200);
    a.n[a.eu] = n0;
    a.bate(a.eu, a.T);
    a.bate(a.eu, a.T);
    await dorme(50);
    assert.equal(p.strokes, n0 + 1);
    a.n[a.eu] = n0 + 1;
    const f = todos([a, b], 'close');
    await dorme(250);
    await b.joga(1);
    a.bate();
    a.manda('done', { i: 0, t: a.T + 0.1 });
    await f;
  },
  async 'limite de 10 tacadas vale no servidor'(S) {
    const [a, b] = await mesa(S, 2);
    await comeca([a, b]);
    await a.vale();
    await dorme(2600);
    const T0 = a.T - 2.5;
    for (let k = 0; k < 12; k++) a.bate(a.eu, T0 + k * 0.21);
    await dorme(60);
    assert.equal([...S.salas.values()][0].p.get(a.eu).strokes, 10);
  },
  async 'mensagens inválidas não derrubam nada'(S) {
    const [a, b] = await mesa(S, 2),
      lixo = [
        undefined,
        null,
        0,
        'x',
        [],
        {},
        { id: {} },
        { toString: 1 },
        [[1, 2]],
        [[null]],
        'z'.repeat(5000),
        { __proto__: null, mode: {} },
        [Array(20).fill('a')],
      ],
      evs = [
        'create',
        'join',
        'volta',
        'cfg',
        'pronto',
        'expulsa',
        'start',
        'revanche',
        'vis',
        'segue',
        'say',
        'pos',
        'shot',
        'done',
        'resolvido',
        'hora',
        'inexistente',
      ];
    for (const rodada of [0, 1]) {
      for (const ev of evs) {
        const x = await S.cliente('lixo');
        for (const l of lixo) {
          x.manda(ev, l);
          a.manda(ev, l);
        }
        x.k.disconnect();
        await dorme(5);
      }
      if (!rodada) {
        await dorme(4000); // o balde de mensagens enche de novo
        a.manda('cfg', { mode: 'classic', theme: 0, n: 3, bots: '' });
        if ([...S.salas.values()][0].fase === 'sala') await comeca([a, b]);
      }
    }
    assert.equal(a.k.connected && b.k.connected, true);
    assert.equal(typeof (await b.pede('hora')), 'number');
    const x = await S.cliente('<b>\u202eNome comprido demais');
    await x.cria({ mode: 'hasOwnProperty', theme: 99, n: -1, bots: 'constructor', skin: '"><img' });
    assert.deepEqual([x.sala.mode, x.sala.theme, x.sala.n, x.sala.bots], ['classic', -1, 7, '']);
    assert.equal(x.sala.players[0].name, 'bNome comprido');
    assert.equal(x.sala.players[0].skin, 'classica');
    x.manda('cfg', { bots: ['facil'] });
    await dorme(100);
    assert.equal([...S.salas.values()].at(-1).bots, '');
  },
  async 'sala com defeito some e quem estava nela pode criar outra'(S) {
    const [a] = await mesa(S, 2),
      s = [...S.salas.values()][0],
      f = a.espera('fechada');
    s.fase = 'placar';
    s.j = null;
    await f;
    assert.equal(S.salas.size, 0);
    assert.ok((await a.pede('create', {})).sala);
  },
  async 'frequência e número de salas limitados; salas vazias somem'(S) {
    const l = [];
    for (let i = 0; i < 5; i++) {
      const c = await S.cliente('C' + i);
      l.push([c, await c.pede('create', {})]);
    }
    assert.match(l[4][1].err, /salas demais/);
    assert.equal(S.salas.size, 4);
    const a = l[0][0],
      r = await Promise.all(Array.from({ length: 30 }, () => l[4][0].pede('join', { code: 'QQQQ' })));
    assert(r.filter(x => /Muitas/.test(x.err)).length > 20);
    for (let i = 0; i < 1000; i++) a.manda('pos', []);
    for (let i = 0; i < 40 && a.k.connected; i++) await dorme(100);
    assert.equal(a.k.connected, false, 'quem inunda deveria ser desligado');
    l.forEach(([c]) => c.k.disconnect());
    await dorme(1500);
    assert.equal(S.salas.size, 0);
  },
  async 'relógio zera: fecha quando as bolas param, ou no teto'(S) {
    const [a, b] = await mesa(S, 2);
    await comeca([a, b]);
    await a.vale();
    await dorme(100);
    b.bate();
    const s = [...S.salas.values()][0];
    s.fim = Date.now() + 100;
    const f = a.espera('close');
    await dorme(400);
    assert.equal(s.fase, 'jogo', 'a bola rolando ainda vale');
    b.manda('pos', [[b.eu, ...est(b.T, 3)]]);
    const r = await f;
    assert(r.ps.every(p => p.gaveUp && p.score === s.par + 3));
  },
};
const filtro = process.argv[2];
let mau = 0;
process.on('unhandledRejection', () => {});
await Promise.all(
  Object.entries(testes)
    .filter(([n]) => !filtro || n.includes(filtro))
    .map(async ([n, f]) => {
      const S = await servidor(n.startsWith('frequência') ? { limites: { salas: 4 }, tempos: { lobby: 600 } } : {});
      try {
        await f(S);
        console.log('ok ', n);
      } catch (e) {
        mau++;
        console.log('XX ', n, '\n', e.stack);
      }
      await S.fim();
    }),
);
process.exit(mau ? 1 : 0);
