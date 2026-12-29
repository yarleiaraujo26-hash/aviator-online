// Partida online: a mesma Match do jogo local, com o relógio do servidor, as bolas dos outros recebidas pela rede
// e o placar fechado pelo servidor. Sem DOM, para rodar também nos testes em Node.
import { Match, COLORS } from './match.js';
import { newBall, respawn } from './physics.js';
import { remaining } from './bot.js';
import { persona } from './rivais.js';
import { APITO } from './regras.js';

const ENVIO = 50; // ms entre posições enviadas
const REST = 1,
  CHAO = 2,
  MOVEL = 4,
  TUBO = 8,
  FORA = 16;
const EVS = ['', 'wall', 'land', 'bumper', 'boost', 'spring', 'teleIn', 'teleOut', 'button', 'cannon', 'lip', 'oob'];
const lim = (v, a, b) => Math.max(a, Math.min(b, v)),
  r3 = v => Math.round(v * 1000) / 1000;

// Caminho da bola de outro jogador. Amostra: [T, x, y, z, vx, vy, vz, wx, wy, wz, marcas, acontecimento, força]
export class Trilha {
  constructor() {
    this.b = [];
    this.fila = []; // [T, função]: tacadas e embocadas, no mesmo atraso do movimento
    this.atraso = 0.12;
    this.tarde = [];
  }
  poe(e, agora) {
    const u = this.b.at(-1);
    if (u && e[0] <= u[0]) return;
    // mostra a bola com atraso igual ao da rede mais uma amostra: sempre há duas entre as quais interpolar
    this.tarde.push(agora - e[0]);
    if (this.tarde.length > 24) this.tarde.shift();
    const q = lim(Math.max(...this.tarde) + ENVIO / 1000, 0.09, 0.45);
    this.atraso += (q - this.atraso) * (q > this.atraso ? 0.4 : 0.06);
    // parada, ela não manda nada: sem isto deslizaria devagar da última parada até a primeira amostra da tacada
    if (u && u[10] & REST && e[0] - u[0] > 0.12) {
      const s = [...u];
      s[0] = e[0] - 0.05;
      s[11] = 0;
      this.b.push(s);
    }
    this.b.push(e);
    if (this.b.length > 60) this.b.splice(0, this.b.length - 60);
  }
  // Põe em ball a posição no instante agora - atraso. emite(ev, força) toca o que aconteceu no caminho.
  le(agora, ball, emite) {
    const t = agora - this.atraso,
      B = this.b;
    while (this.fila.length && this.fila[0][0] <= t) this.fila.shift()[1]();
    while (B.length > 1 && B[1][0] <= t) {
      B.shift();
      if (B[0][11]) emite?.(EVS[B[0][11]], B[0][12]);
    }
    const a = B[0],
      b = B[1];
    if (!a || t < a[0]) return;
    let m = a;
    if (b) {
      const h = b[0] - a[0],
        u = (t - a[0]) / h,
        d = Math.hypot(b[1] - a[1], b[2] - a[2], b[3] - a[3]),
        v = Math.max(Math.hypot(a[4], a[5], a[6]), Math.hypot(b[4], b[5], b[6]));
      // tubo, canhão ou volta ao último ponto: salta em vez de atravessar o cenário
      if (d < 0.6 + v * h * 1.6 && !((a[10] ^ b[10]) & (TUBO | FORA))) {
        const u2 = u * u,
          u3 = u2 * u,
          h0 = 2 * u3 - 3 * u2 + 1,
          h1 = u3 - 2 * u2 + u,
          h2 = 3 * u2 - 2 * u3,
          h3 = u3 - u2;
        m = [...a];
        for (let i = 1; i < 4; i++) m[i] = h0 * a[i] + h1 * h * a[i + 3] + h2 * b[i] + h3 * h * b[i + 3];
        for (let i = 4; i < 10; i++) m[i] = a[i] + (b[i] - a[i]) * u;
      }
    } else if (!(a[10] & (REST | TUBO | FORA))) {
      // faltou a próxima amostra: segue reto por um instante
      const h = Math.min(0.12, t - a[0]);
      m = [...a];
      for (let i = 1; i < 4; i++) m[i] += a[i + 3] * h;
    }
    for (let i = 0; i < 3; i++) {
      ball.p[i] = m[i + 1];
      ball.v[i] = m[i + 4];
      ball.w[i] = m[i + 7];
    }
    ball.rest = !!(a[10] & REST);
    ball.ground = !!(a[10] & CHAO);
    ball.oob = !!(a[10] & FORA);
    ball.tele = a[10] & TUBO ? { q: {}, k: 1, v: [0, 0] } : null;
  }
  tudo() {
    while (this.fila.length) this.fila.shift()[1]();
  }
}

export class MatchRede extends Match {
  // foto: retrato da partida que veio do servidor. rede: { agora(), viva, send(ev, d) }
  constructor({ foto, rede, on, ...o }) {
    super({
      ...o,
      mode: foto.mode,
      holes: foto.holes,
      net: rede,
      players: foto.ps.map(p => ({
        id: p.id,
        name: p.name,
        skin: p.skin,
        trail: p.trail,
        color: COLORS[p.cor] || COLORS[0],
        me: p.id === foto.eu,
        bot: p.bot,
        persona: p.persona,
        skill: p.skill,
        k: 1, // na sala todos batem com a mesma força
      })),
    });
    this.todos = [...this.players];
    this.foto = foto;
    this.tela = on;
    this.on = (ev, d) => this._sai(ev, d);
    this.passos = 600;
    this.prox = 0;
  }
  acha(id) {
    return this.todos.find(p => p.id === id);
  }
  get motor() {
    return this.foto.motor === this.me.id;
  }
  // Começa o buraco descrito em this.foto, do início ou do ponto em que estiver
  start() {
    const f = this.foto;
    for (const q of f.ps) {
      const p = this.acha(q.id);
      p.card = q.card;
      for (const k of ['total', 'time', 'pts', 'falta', 'fora', 'saiu', 'caiu']) p[k] = q[k];
      p.remote = !(p.me || (p.bot && f.motor === f.eu));
    }
    this.players = this.todos.filter(p => !p.fora);
    this.fora = this.todos.filter(p => p.fora).sort((a, b) => a.fora - b.fora);
    this.des = f.des ? { hole: f.des.hole, ps: f.des.ps.map(id => this.acha(id)) } : null;
    this.resolvendo = f.resolvendo;
    this.avisou = false;
    super.start(f.i);
  }
  _abre() {
    const f = this.foto,
      ag = this.net.agora();
    this.first = true; // o teto depois do primeiro vem do servidor
    this.t0 = f.t0;
    this.fim = f.fim;
    this.tempo = f.tempo;
    this.left = (f.fim - Math.max(ag, f.t0)) / 1000;
    this.intro = (f.t0 - ag) / 1000;
    let T = Math.max(0, -this.intro);
    if (this.me.fora || !this.players.includes(this.me)) {
      // eliminado ou fora do desempate: fica assistindo
      this.me.ball = newBall(this.course.start);
      Object.assign(this.me, { done: true, gaveUp: true, doneT: -9, strokes: 0, coins: 0 });
    }
    for (const p of this.players) {
      const q = f.ps.find(x => x.id === p.id);
      p.trilha = new Trilha();
      p.tiros = [];
      p.mandou = null;
      p.evc = null;
      p.strokes = q.strokes;
      if (q.done) Object.assign(p, { done: true, gaveUp: q.gaveUp, doneT: q.doneT, place: q.gaveUp ? 0 : ++this.finished });
      if (q.est) this._poe(p, q.est);
      if (q.done && !q.gaveUp) p.ball.holed = true;
      // a minha bola estava rolando quando saí: refaz o caminho dela até agora
      if (!p.remote && !p.done && q.est && (!p.ball.rest || p.ball.onMover) && T - q.est[0] < 20) T = Math.min(T, q.est[0]);
    }
    this.T = T;
    if (this.resolvendo) this.espera = 1e3;
  }
  _poe(p, e) {
    const b = (p.ball = newBall([e[1], e[2], e[3]])),
      m = e[10];
    b.p.sw = e[13] || 0;
    b.v = e.slice(4, 7);
    b.w = e.slice(7, 10);
    b.rest = !!(m & REST);
    b.onMover = !!(m & MOVEL);
    b.safe = e.slice(15, 18);
    for (let i = 0; i < 30; i++) if (e[18] & (1 << i)) b.got.push(i);
    p.coins = b.got.length;
    if (m & (TUBO | FORA)) respawn(b);
  }
  _est(p) {
    const b = p.ball,
      ev = p.evc || ['', 0];
    return [
      r3(this.T),
      ...b.p.slice(0, 3).map(r3),
      ...b.v.map(r3),
      ...b.w.map(r3),
      (b.rest ? REST : 0) | (b.ground ? CHAO : 0) | (b.onMover ? MOVEL : 0) | (b.tele ? TUBO : 0) | (b.oob ? FORA : 0),
      EVS.indexOf(ev[0]),
      r3(ev[1]),
      b.p.sw || 0,
      r3(this.noDes ? this.longe(p) : remaining(this.course, b.p)),
      ...b.safe.slice(0, 3).map(r3),
      b.got.reduce((s, i) => (i < 30 ? s | (1 << i) : s), 0),
    ];
  }
  // Tudo o que a Match anuncia passa por aqui antes da tela
  _sai(ev, d) {
    if (ev === 'hole') this._abre();
    if (ev === 'ball' && !d.p.remote && EVS.includes(d.ev) && !(d.ev === 'wall' && d.v < 0.8)) {
      const a = d.p.evc;
      if (!a || a[0] === 'wall' || a[0] === 'land') d.p.evc = [d.ev, Math.max(d.v, a?.[0] === d.ev ? a[1] : 0)];
    }
    if (ev === 'say' && d.p.bot) {
      const f = persona(d.p).frases;
      for (const tipo in f) if (f[tipo].includes(d.t)) this.net.send('say', { id: d.p.id, tipo, n: f[tipo].indexOf(d.t) });
    }
    this.tela(ev, d);
  }
  canShoot(p = this.me) {
    return this.net.viva && !p?.remote && super.canShoot(p);
  }
  hit(p, ang, pow, spread) {
    if (!super.hit(p, ang, pow, spread)) return false;
    const t = { id: p.id, i: this.i, n: p.strokes, T: r3(this.T), w: r3(pow) };
    p.tiros.push(t);
    p.mandou = null;
    this.net.send('shot', t);
    return true;
  }
  finish(p, gaveUp = false) {
    if (p.done) return;
    super.finish(p, gaveUp);
    if (p.remote || this.quieto) return;
    if (gaveUp) this.envia(true, p);
    this._fim(p);
  }
  _fim(p) {
    this.net.send('done', { id: p.id, i: this.i, strokes: p.strokes, t: r3(p.doneT), gaveUp: p.gaveUp });
  }
  // encerra a jogada de alguém por ordem do servidor, sem avisar de volta
  _para(p, d) {
    this.quieto = true;
    this.finish(p, d.gaveUp);
    this.quieto = false;
    p.strokes = d.strokes ?? p.strokes;
    p.doneT = d.t ?? p.doneT;
  }

  // ---------- um quadro ----------
  update() {
    if (this.phase === 'idle' || this.phase === 'over') return;
    const ag = this.net.agora(),
      lm = this.relogio() + 3.5,
      alvo = (ag - this.t0) / 1000;
    if (this.phase === 'intro') {
      const b = this.intro;
      this.intro = -alvo;
      for (const k of [3, 2, 1]) if (b > k && this.intro <= k && this.intro > k - 1) this.on('count', k);
      if (this.intro > 0) this.cerebro(lm);
      else {
        this.phase = 'play';
        this.on('go');
      }
    }
    if (this.phase === 'play') {
      if (this.resolvendo) {
        if (this.motor) this._resolve(lm);
      } else {
        const dt = Math.max(0, alvo - this.T - this.acc);
        this.left = (this.fim - ag) / 1000 + dt;
        this.avanca(dt, lm);
        if (this.left <= 0) this._zera();
      }
    }
    for (const p of this.players)
      if (p.remote)
        p.trilha.le(alvo, p.ball, (ev, v) => {
          if (!p.ball.holed) this.tela('ball', { p, ev, v });
        });
    if (this.phase === 'play' && ag - this.prox > ENVIO) {
      this.prox = ag;
      this.envia();
    }
  }
  _zera() {
    this.left = 0;
    if (this.apito) return;
    this.apito = true;
    this.on('apito');
  }
  // Só faltam robôs: o motor adianta a partida deles, com as mesmas regras e a mesma física
  _resolve(lm) {
    for (let i = 0; i < 300 && this.cerebro(lm); i++) {
      const ab = this.players.filter(p => p.bot && !p.done);
      if (!ab.length || (this.apito && ((this.endT += 1 / 30) > APITO || ab.every(p => p.ball.rest && !p.ball.oob)))) {
        if (!this.avisou) {
          this.avisou = true;
          this.envia(true);
          this.net.send('resolvido', 0);
        }
        return;
      }
      this.avanca(1 / 30, lm);
      if (this.left <= 0) this._zera();
      if (this.relogio() >= lm) break;
    }
  }
  envia(ja, so) {
    const l = [];
    for (const p of so ? [so] : this.players) {
      if (p.remote || (p.done && !so)) continue;
      const u = p.mandou,
        b = p.ball;
      if (!ja && u && !p.evc && u.rest === b.rest && u.oob === b.oob && Math.hypot(...u.p.map((v, i) => v - b.p[i])) < 0.002) continue;
      l.push([p.id, ...this._est(p)]);
      p.evc = null;
      p.mandou = { p: b.p.slice(0, 3), rest: b.rest, oob: b.oob };
    }
    if (l.length) this.net.send('pos', l);
  }

  // ---------- mensagens do servidor ----------
  recebe(ev, d) {
    if (this.phase === 'over' || (this.phase === 'end' && !['saiu', 'caiu', 'voltou'].includes(ev))) return;
    const p = this.acha(d?.id),
      agora = (this.net.agora() - this.t0) / 1000;
    if (ev === 'pos') {
      for (const [id, ...e] of d) {
        const q = this.acha(id);
        if (q?.remote && !q.fora) q.trilha.poe(e, agora);
      }
    } else if (ev === 'shot' && p?.remote) {
      p.trilha.fila.push([
        d.T,
        () => {
          p.strokes = d.n;
          this.tela('shot', { p, pow: d.w });
        },
      ]);
    } else if (ev === 'done' && p) {
      if (!p.remote) return this._para(p, d);
      p.trilha.fila.push([
        d.t,
        () => {
          this._para(p, d);
          if (d.gaveUp) return;
          p.ball.holed = true;
          this.tela('ball', { p, ev: 'holed' });
        },
      ]);
    } else if (ev === 'relogio') {
      this.fim = d.fim;
      this.left = (d.fim - this.net.agora()) / 1000;
      this.tela('hurry', { p: p || this.me });
    } else if (ev === 'motor') this._motor(d.id, d.ps);
    else if (ev === 'resolve') {
      this.resolvendo = true;
      this.avisou = false;
      this.espera = 1e3;
    } else if (ev === 'corrige' && p) {
      p.strokes = d.strokes;
      if (p.done && !d.done) {
        p.done = p.gaveUp = false;
        p.ball.holed = false;
        respawn(p.ball);
        p.mandou = null;
      }
    } else if (ev === 'caiu' && p) p.caiu = true;
    else if (ev === 'voltou' && p) p.caiu = false;
    else if (ev === 'saiu' && p) {
      p.saiu = true;
      p.caiu = false;
      if (this.phase !== 'end' && !p.fora) this._para(p, { gaveUp: true });
    }
  }
  // Troca de quem simula os robôs
  _motor(id, ps) {
    this.foto.motor = id;
    const eu = this.motor;
    for (const p of this.players) {
      if (!p.bot || p.remote === !eu) continue;
      const q = ps.find(x => x.id === p.id);
      p.remote = !eu;
      p.job = p.plan = null;
      this.queue = this.queue.filter(x => x !== p);
      if (eu) {
        if (q?.est && !p.done) this._poe(p, q.est);
        p.strokes = q?.strokes ?? p.strokes;
        p.wait = 0.6;
        p.mandou = null;
      }
      p.trilha.tudo();
      p.trilha = new Trilha();
    }
    this.avisou = false;
  }
  // Voltei no mesmo buraco com a página aberta: acerta os outros e reenvia o que não chegou
  sincroniza(f) {
    this._motor(f.motor, f.ps);
    Object.assign(this.foto, f);
    this.fim = f.fim;
    if (f.resolvendo && !this.resolvendo) this.recebe('resolve');
    for (const q of f.ps) {
      const p = this.acha(q.id);
      p.caiu = q.caiu;
      if (p.fora) continue;
      if (q.saiu && !p.saiu) this.recebe('saiu', q);
      if (p.remote) {
        p.trilha.tudo();
        p.strokes = q.strokes;
        if (q.est) p.trilha.poe(q.est.slice(0, 13), q.est[0]);
      } else if (!q.done) {
        for (const t of p.tiros) if (t.n > q.strokes) this.net.send('shot', t);
        p.mandou = null;
        if (p.done) {
          this.envia(true, p);
          this._fim(p);
        }
      }
      if (q.done && !p.done) {
        this._para(p, { gaveUp: q.gaveUp, strokes: q.strokes, t: q.doneT });
        if (!q.gaveUp) p.ball.holed = true;
      }
    }
  }
  // O servidor fechou o buraco: o placar dele vale para todos
  fecha(d) {
    if (d.partida !== this.foto.partida || d.i !== this.i || this.phase === 'end' || this.phase === 'over') return false;
    for (const p of this.players) p.trilha.tudo();
    this.phase = 'end';
    const novos = [];
    for (const r of d.ps) {
      const p = this.acha(r.id);
      if (p.fora) continue;
      for (const k of 'strokes done gaveUp doneT card total time pts falta place score gain saiu des prim'.split(' ')) p[k] = r[k];
      if (r.fora) {
        p.fora = r.fora;
        novos.push(p);
      }
    }
    this.fora.push(...novos);
    this.acabou = d.last;
    this.ordem = d.ordem;
    this.ate = d.ate;
    if (d.vai) this.des = { hole: d.vai.hole, ps: d.vai.ps.map(id => this.acha(id)) };
    this.tela('close', { last: d.last, vai: !!d.vai, des: this.noDes });
    return true;
  }
  ranking() {
    return this.ordem ? this.ordem.map(id => this.acha(id)) : super.ranking();
  }
  rotulo(p) {
    if (p.saiu) return 'abandonou';
    if (this.elim && !p.fora) return this.acabou && this.players.filter(q => !q.fora).length < 2 ? 'campeão' : 'segue no jogo';
    return super.rotulo(p);
  }
}
