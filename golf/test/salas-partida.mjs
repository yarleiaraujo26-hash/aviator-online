// Partidas online com o cliente de verdade (MatchRede) sobre a rede, sem navegador: rede com atraso variável, robôs do
// motor, queda no meio e troca de motor. node test/salas-partida.mjs
import http from 'node:http';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { MatchRede, Trilha } from '../src/partida-rede.js';
import { World, copia, newBall, shoot, DT } from '../src/physics.js';
import { buildHole } from '../src/holes.js';
import { think, runAll } from '../src/bot.js';
const req = createRequire(import.meta.url),
  { Server } = req('socket.io'),
  { io } = req(path.join(req.resolve('socket.io'), '../../client-dist/socket.io.js')),
  golf = req('../../golf-salas.js'),
  dorme = ms => new Promise(r => setTimeout(r, ms));
const perto = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// ---------- só a interpolação: bola de verdade, amostras a 20 Hz com atraso de 30 a 110 ms ----------
{
  let maior = 0,
    salto = 0,
    longe = 0,
    n = 0;
  for (const h of [0, 7, 14, 23, 31, 44]) {
    const c = buildHole(h),
      W = new World(c),
      b = newBall(c.start),
      real = [],
      am = [],
      r = new Trilha(),
      vista = newBall(c.start);
    let T = 1;
    const s = runAll(think(c, new World(c), b.p, 1, T, 0, 30))[0];
    r.poe([0.9, ...b.p.slice(0, 3), 0, 0, 0, 0, 0, 0, 1, 0, 0], 0.95);
    shoot(b, s.a, s.w);
    for (let k = 0; !(b.rest || b.oob || b.holed) && k < 240 * 12; k++) {
      T += DT;
      W.setTime(T);
      W.step(b);
      real.push([T, ...b.p.slice(0, 3)]);
      if (k % 12 === 0) am.push([T, ...b.p.slice(0, 3), ...b.v, ...b.w, b.tele ? 8 : 0, 0, 0]);
    }
    const chega = am.map((e, i) => [e[0] + 0.03 + 0.08 * (((i * 7919) % 97) / 97), e]);
    // a rede entrega em ordem
    for (let i = 1; i < chega.length; i++) chega[i][0] = Math.max(chega[i][0], chega[i - 1][0]);
    let ant = null;
    for (let t = 1; t < T; t += 1 / 60) {
      while (chega.length && chega[0][0] <= t) r.poe(chega.shift()[1], t);
      r.le(t, vista);
      const v = [...vista.p],
        k = Math.round((t - r.atraso - 1) / DT) - 1,
        q = real[k];
      if (q && t > 1.4) {
        const e = perto(v, q.slice(1));
        // no instante em que ela entra ou sai de um tubo a diferença é o próprio tubo
        if (e > 2) longe++;
        else maior = Math.max(maior, e);
        n++;
      }
      if (ant && t > 1.4 && !vista.tele) salto = Math.max(salto, perto(v, ant) > 2 ? 0 : perto(v, ant) * 60);
      ant = v;
    }
  }
  assert(n > 300 && longe < n * 0.02, `${longe} de ${n} quadros longe do caminho`);
  assert(maior < 0.45 && salto < 45, `erro ${maior}, velocidade vista ${salto}`);
  console.log(`ok  interpolação: maior distância do caminho real ${maior.toFixed(2)} bloco, maior velocidade vista ${salto.toFixed(0)}`);
}

// ---------- partidas ----------
class Jogador {
  constructor(url, nome) {
    Object.assign(this, { url, nome, fechou: [], fala: 0, erros: [] });
    this.viva = false;
  }
  agora() {
    return Date.now();
  }
  send(ev, d) {
    if (this.viva) this.k.emit(ev, structuredClone(d));
  }
  async liga() {
    const k = (this.k = io(this.url, { transports: ['websocket'], forceNew: true, reconnection: false }));
    let ate = 0;
    k.onAny((ev, d) => {
      // atraso variável, sem trocar a ordem
      ate = Math.max(ate, Date.now() + 20 + Math.random() * 70);
      setTimeout(() => this.k === k && this.recebe(ev, d), ate - Date.now());
    });
    await new Promise(r => k.once('connect', r));
    this.viva = true;
  }
  cai() {
    this.viva = false;
    this.k.disconnect();
  }
  async volta() {
    await this.liga();
    const r = await this.k.timeout(3000).emitWithAck('volta', this.s);
    assert(!r.err, r.err);
    if (r.jogo?.fase === 'jogo' && r.jogo.i === this.m.i && this.m.phase !== 'end') this.m.sincroniza(r.jogo);
    else if (r.jogo?.fase === 'jogo') this.buraco(r.jogo);
    else if (r.close) this.m.fecha(r.close);
  }
  buraco(f) {
    if (this.m?.foto.partida === f.partida) this.m.foto = f;
    else
      this.m = new MatchRede({
        foto: f,
        rede: this,
        on: (ev, d) => {
          if (ev === 'close') {
            this.fechou.push(this.m.ranking().map(p => [p.id, p.total, p.pts, p.fora].join()));
            this.send('segue', 0);
          }
          if (ev === 'shot' && !d.p.me && d.p.bot) this.fala++;
        },
      });
    this.m.start();
  }
  recebe(ev, d) {
    if (ev === 'hole') return this.buraco(d);
    if (ev === 'close') return this.m.fecha(d);
    if (ev === 'over') return (this.fim = true);
    if (ev === 'corrige') this.erros.push(d);
    this.m?.recebe(ev, d);
  }
  quadro() {
    const m = this.m;
    if (!m || this.parado) return;
    m.update();
    if (m.canShoot() && m.T > (this.pausa || 0)) {
      const b = m.me.ball,
        s = runAll(think(m.course, m.sim, copia(b.p), 1, m.T, b.surf, 26))[0];
      m.update();
      if (m.canShoot()) m.hit(m.me, s.a, s.w);
      this.pausa = m.T + 0.3;
    } else if (m.phase === 'intro') this.pausa = 0;
  }
}
async function partida(cfg, nomes, noMeio) {
  const h = http.createServer(),
    s = new Server(h),
    g = golf(s, { tempos: { intro: 500, resolve: 700, placar: 4000, volta: 6000, caido: 2500 } });
  await new Promise(r => h.listen(0, '127.0.0.1', r));
  const l = nomes.map(n => new Jogador(`http://127.0.0.1:${h.address().port}/golf`, n)),
    code = {};
  for (const [i, j] of l.entries()) {
    await j.liga();
    const r = await j.k.timeout(3000).emitWithAck(i ? 'join' : 'create', { name: j.nome, code: code.c, ...cfg });
    code.c = r.sala.code;
    j.s = { code: code.c, id: r.eu, tok: r.tok };
    if (i) j.send('pronto', true);
  }
  await dorme(200);
  l[0].send('start', 0);
  const rel = setInterval(() => l.forEach(j => j.quadro()), 16),
    t0 = Date.now(),
    sala = [...g.salas.values()][0];
  try {
    await noMeio?.(l, sala);
    while (l.some(j => !j.fim && !j.foi)) {
      if (Date.now() - t0 > 150000) throw new Error('a partida não acabou');
      await dorme(50);
    }
  } finally {
    clearInterval(rel);
    l.forEach(j => j.k.disconnect());
    g.fim();
    await s.close();
  }
  const f = l.filter(j => !j.foi);
  for (const j of f) assert.deepEqual(j.fechou.at(-1), f[0].fechou.at(-1), 'placar diferente entre os jogadores');
  return { l, t: Math.round((Date.now() - t0) / 1000), erros: l.flatMap(j => j.erros) };
}
const ate = async (f, ms = 40000) => {
  for (let t = Date.now(); !f(); await dorme(20)) if (Date.now() - t > ms) throw new Error('não chegou lá: ' + f);
};
const casos = {
  'Clássico com 2 pessoas e 4 robôs': async () => {
    const r = await partida({ mode: 'classic', theme: 0, n: 3, bots: 'medio' }, ['A', 'B']);
    assert.equal(r.erros.length, 0, JSON.stringify(r.erros));
    assert(r.l[1].fala > 3, 'B não viu os robôs simulados por A baterem');
    return r;
  },
  'Corrida: motor cai e volta com a bola rolando': async () => {
    const r = await partida({ mode: 'rush', theme: 1, n: 3, bots: 'dificil' }, ['A', 'B'], async (l, s) => {
      const [a, b] = l;
      await ate(() => a.m?.phase === 'play' && a.m.me.strokes && !a.m.me.ball.rest);
      const n = a.m.me.strokes;
      a.cai();
      await ate(() => s.motor === b.s.id && b.m.motor);
      await dorme(1500);
      await a.volta();
      await ate(() => a.m.i > 0 || a.m.me.strokes >= n);
      assert.equal(a.m.motor, false);
      assert(a.m.i > 0 || a.m.players.filter(p => p.bot).every(p => p.remote));
    });
    return r;
  },
  'Eliminação: aba parada não trava, quem some sai': async () =>
    partida({ mode: 'elim', theme: 3, bots: 'facil' }, ['A', 'B', 'C'], async ([a, b, c]) => {
      await ate(() => c.m?.phase === 'play');
      // a página de A congela, sem cair; C some de vez
      a.parado = true;
      a.send('vis', false);
      c.cai();
      c.foi = true;
      await ate(() => b.m.motor);
      await dorme(3000);
      a.parado = false;
      a.send('vis', true);
    }),
};
let mau = 0;
await Promise.all(
  Object.entries(casos).map(async ([n, f]) => {
    try {
      const r = await f();
      console.log(`ok  ${n}: ${r.t} s, ${r.erros.length} correções`);
    } catch (e) {
      mau++;
      console.log('XX ', n, e.stack);
    }
  }),
);
process.exit(mau ? 1 : 0);
