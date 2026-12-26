// Regras da partida: Clássico (menos tacadas), Corrida (chegar primeiro), Duelo, Eliminação, Treino e salas online.
import { World, newBall, shoot, respawn, DT } from './physics.js';
import { buildHole, HOLES } from './holes.js';
import { planejar, remaining } from './bot.js';
import { persona, pondera } from './rivais.js';
export const COLORS = ['#2f8bff', '#f0463c', '#1fae63', '#a24dff', '#ff8a1f', '#e0479e'];
export const LIMIT = 10;
export const RUSH_PTS = [10, 7, 5, 3, 2, 1];
// Segundos por buraco: relógio cheio e teto depois que o primeiro emboca
export const RELOGIO = { classic: [100, 45], duelo: [100, 45], rush: [75, 35], elim: [80, 35] };
const ESPERA = [2, 6]; // depois que o jogador termina: quando a partida acelera e quando ela se resolve de uma vez
export const COIN = 5; // moedas ganhas por moeda da pista

export class Match {
  // o: {mode, holes:[ids], players:[{id,name,me,bot,skill,skin,k}], on(ev,data), net, rnd, relogio}
  // rnd e relogio (ms) existem para simular partidas fora do navegador.
  constructor(o) {
    this.rnd = Math.random;
    this.relogio = () => performance.now();
    Object.assign(this, o);
    this.i = -1;
    this.phase = 'idle';
    this.players.forEach((p, i) => {
      p.color ||= COLORS[i % 6];
      p.card = [];
      p.total = 0;
      p.time = 0;
      p.pts = 0;
      p.falta = 0;
    });
    this.fora = []; // eliminados, na ordem em que saíram
    this.me = this.players.find(p => p.me);
    this.rush = this.mode === 'rush';
    this.elim = this.mode === 'elim';
    this.solo = this.mode === 'treino' || this.mode === 'sorte';
  }
  start(i = 0, wait = 0) {
    if (this.elim) this.players = this.players.filter(p => !p.fora);
    this.i = i;
    const id = this.holes[i];
    this.course = this.custom || buildHole(id);
    this.info = this.custom ? this.custom.info : HOLES[id];
    this.world = new World(this.course);
    this.sim = new World(this.course);
    this.T = 0;
    this.acc = 0;
    this.phase = 'intro';
    this.intro = 3.4 + wait;
    this.first = false;
    [this.left, this.teto] = this.solo ? [Infinity, Infinity] : RELOGIO[this.mode] || RELOGIO.classic;
    if (!this.net) {
      // buraco de par 4 é mais longo; na sala online quem marca o tempo é o servidor
      const mais = 20 * Math.max(0, this.info.par - 3);
      this.left += mais;
      this.teto += mais;
    }
    this.tempo = this.left;
    this.apito = false;
    this.espera = 0;
    this.endT = 0;
    this.queue = [];
    this.calado = 0;
    for (const p of this.players) {
      p.ball = newBall(this.course.start);
      p.coins = 0;
      p.strokes = 0;
      p.done = false;
      p.gaveUp = false;
      p.doneT = 0;
      p.wait = 0;
      p.job = null;
      p.plan = null;
      p.oobT = 0;
      p.raiva = 0;
      p.net = null;
      p.place = 0;
    }
    this.finished = 0;
    for (const p of this.players) if (p.bot) this.pensa(p, 0.35);
    this.course.viewer = this.me; // de quem é o estado (moedas, portas) mostrado na tela
    this.on('hole', { i, info: this.info });
  }
  skipIntro() {
    if (this.phase === 'intro' && !this.net) this.intro = Math.min(this.intro, 0.01);
  }
  canShoot(p = this.me) {
    return this.phase === 'play' && !this.apito && p && !p.done && p.ball.rest && !p.ball.oob;
  }
  hit(p, ang, pow, spread = 0) {
    if (!this.canShoot(p)) return false;
    const a = ang + (this.rnd() + this.rnd() - 1) * spread * (0.3 + 0.7 * pow);
    shoot(p.ball, a, pow, p.k || 1);
    p.strokes++;
    p.lastA = a;
    this.on('shot', { p, pow });
    return true;
  }
  // classificação ao vivo do buraco: quem embocou, quem ainda joga, quem desistiu
  sorted() {
    const g = p => (p.done ? (p.gaveUp ? 2 : 0) : 1),
      d = new Map(this.players.map(p => [p, p.done && !p.gaveUp ? 0 : remaining(this.course, p.ball.p)]));
    return [...this.players].sort(
      (a, b) => g(a) - g(b) || (this.rush || g(a) === 2 ? 0 : a.strokes - b.strokes) || a.doneT - b.doneT || d.get(a) - d.get(b),
    );
  }
  // classificação da partida. Empates: tempo somado e, se ninguém terminou, quem parou mais perto do copo.
  ranking() {
    const fim = (a, b) => a.time - b.time || (this.net ? (a.id < b.id ? -1 : 1) : a.falta - b.falta);
    if (this.elim) return [...this.players, ...this.fora.filter(p => !this.players.includes(p))].sort((a, b) => this.pior(a, b));
    return [...this.players].sort((a, b) => (this.rush ? b.pts - a.pts : a.total - b.total) || fim(a, b));
  }
  // Eliminação: quem saiu depois vem antes; entre os vivos vale só o último buraco
  pior(a, b) {
    const u = p => p.card.at(-1) || { s: 0, ok: true, t: 0, falta: 0 },
      x = u(a),
      y = u(b);
    return (b.fora || 99) - (a.fora || 99) || y.ok - x.ok || (x.ok ? x.s - y.s || x.t - y.t : x.falta - y.falta);
  }
  // Texto curto do resultado de um jogador
  rotulo(p) {
    if (this.elim) return p.fora ? `saiu no buraco ${p.fora}` : this.players.length > 2 ? 'segue no jogo' : 'campeão';
    return this.rush ? `${p.pts} pontos` : `${p.total} tacadas`;
  }
  finish(p, gaveUp = false) {
    if (p.done) return;
    p.done = true;
    p.gaveUp = gaveUp;
    p.doneT = this.T;
    if (!gaveUp) {
      p.place = ++this.finished;
      if (!this.first && !this.solo) {
        this.first = true;
        if (this.left > this.teto) {
          this.left = this.teto;
          this.on('hurry', { p });
        }
      }
    }
    this.on('done', { p, gaveUp });
    if (gaveUp || p.strokes > this.info.par) return;
    if (p.me) this.falar(this.players.filter(q => q.bot)[Math.floor(this.rnd() * 5)], 'elogio', 2);
    else this.falar(p, 'bom');
  }
  // Quem não termina nunca fica melhor do que quem terminou, senão valeria a pena parar de jogar.
  scoreOf(p) {
    if (p.done && !p.gaveUp) return p.strokes;
    const pior = Math.max(0, ...this.players.filter(q => q.done && !q.gaveUp).map(q => q.strokes));
    return Math.max(p.strokes + 2, this.info.par + 3, pior + 1);
  }
  close() {
    if (this.phase !== 'play') return;
    this.phase = 'end';
    for (const p of this.players) if (!p.done) this.finish(p, true);
    for (const p of this.players) {
      const falta = p.gaveUp ? remaining(this.course, p.ball.p) : 0;
      p.score = this.scoreOf(p);
      p.card.push({ s: p.score, ok: !p.gaveUp, t: p.gaveUp ? null : p.doneT, falta });
      p.total += p.score;
      p.falta += falta;
      p.time += p.gaveUp ? (this.rush ? 90 : 120) : p.doneT;
      p.gain = this.rush ? (p.gaveUp ? 0 : RUSH_PTS[p.place - 1] || 0) : 0;
      p.pts += p.gain;
    }
    let last = this.i >= this.holes.length - 1;
    if (this.elim) {
      const p = [...this.players].sort((a, b) => this.pior(a, b)).at(-1);
      p.fora = this.i + 1;
      this.fora.push(p);
      last ||= p.me || this.players.length <= 2;
    }
    this.on('close', { last });
  }
  // Eliminação: só falta um e ele já não alcança ninguém (no empate perde quem demorou mais)
  decidido() {
    const f = this.players.filter(p => !p.done);
    if (f.length !== 1 || this.players.some(p => p.gaveUp)) return false;
    const p = f[0];
    return p.strokes + (p.ball.rest ? 1 : 0) >= Math.max(...this.players.filter(q => q !== p).map(q => q.strokes));
  }
  // O jogador já terminou: resolve o resto na hora, com as mesmas regras e a mesma física.
  pular() {
    if (this.me?.done && !this.net) this.espera = 1e3;
  }
  get turbo() {
    return this.espera >= ESPERA[1];
  }
  update(dt) {
    if (this.phase === 'idle' || this.phase === 'over') return;
    dt = Math.min(dt, 0.1);
    if (this.phase === 'intro') {
      const b = this.intro;
      this.intro -= dt;
      for (const k of [3, 2, 1]) if (b > k && this.intro <= k) this.on('count', k);
      if (this.intro <= 0) {
        this.phase = 'play';
        this.on('go');
      }
    }
    const lim = this.relogio() + 3.5;
    if (this.phase === 'play' && this.me?.done && !this.net && !this.solo) this.espera += dt;
    if (!this.turbo) return this.avanca(this.espera >= ESPERA[0] ? dt * 2.5 : dt, lim);
    for (let i = 0; i < 300 && this.phase === 'play' && this.cerebro(lim); i++) {
      this.avanca(1 / 30, lim);
      if (this.relogio() >= lim) break;
    }
  }
  avanca(dt, lim) {
    this.acc += dt;
    let n = 0;
    while (this.acc >= DT && n++ < 64) {
      this.acc -= DT;
      this.T += this.phase === 'play' ? DT : 0;
      this.step();
    }
    if (this.phase === 'intro') this.cerebro(lim);
    if (this.phase !== 'play') return;
    const l = this.left;
    this.left -= dt;
    if (this.left < 10.5 && Math.ceil(l) !== Math.ceil(this.left) && this.left > 0 && !this.me?.done) this.on('tick', Math.ceil(this.left));
    this.bots(dt, lim);
    if (this.net || this.solo) return;
    if (this.players.every(p => p.done)) {
      if ((this.endT += dt) > 1.6 || this.turbo) this.close();
    } else if (this.left <= 0) {
      // tempo esgotado: ninguém bate mais, mas a bola que está rolando ainda vale
      this.left = 0;
      if (!this.apito) {
        this.apito = true;
        this.on('apito');
      }
      if ((this.endT += dt) > 8 || this.players.every(p => p.done || (p.ball.rest && !p.ball.oob))) this.close();
    } else if (this.elim && this.decidido()) this.close();
  }
  step() {
    if (this.phase !== 'play') return;
    this.world.setTime(this.T);
    for (const p of this.players) {
      const b = p.ball;
      if (p.remote) continue;
      if (p.done && b.holed) continue;
      this.world.step(b);
      while (p.coins < b.got.length) this.on('coin', { p, at: this.course.coinList[b.got[p.coins++]] });
      if (b.ev) {
        if (!this.turbo || b.ev === 'holed') this.on('ball', { p, ev: b.ev, v: b.hit || 0 });
        if (b.ev === 'holed') this.finish(p);
        if (b.ev === 'oob') {
          p.oobT = this.rush ? 0.5 : 0.8;
          p.raiva = Math.min(2, p.raiva + 1);
          this.falar(p, 'fora');
        }
      }
      if (b.oob) {
        p.oobT -= DT;
        if (p.oobT <= 0) {
          respawn(b);
          this.on('respawn', { p });
          this.over(p);
        }
      } else if (b.ev === 'stop') this.over(p);
    }
  }
  over(p) {
    if (!p.done && !this.solo && !this.rush && p.strokes >= LIMIT) this.finish(p, true);
    else p.wait = this.rush ? 0.25 : 0.6;
    if (p.bot && p.strokes > this.info.par) {
      p.raiva = Math.min(2, p.raiva + 0.5);
      this.falar(p, 'ruim', 0.5);
    }
  }
  // ---------- adversários ----------
  pensa(p, folga) {
    const c = this.course,
      dist = Math.hypot(p.ball.p[0] - c.cup[0], p.ball.p[2] - c.cup[2]);
    p.t0 = this.T + folga + pondera(p, { rush: this.rush, dist, rnd: this.rnd });
    p.ctl = { rush: this.rush };
    p.job = planejar(c, this.sim, p, p.t0, this.T, this.rnd, p.ctl);
    this.queue.push(p);
  }
  // Avança o pensamento de quem bate primeiro até o instante lim (ms). Devolve true se ninguém está devendo jogada.
  cerebro(lim) {
    const q = this.queue;
    q.sort((a, b) => a.t0 - b.t0);
    while (q.length && this.relogio() < lim) {
      const p = q[0];
      if (!p.done) {
        // passou da hora: bate com o melhor que achou até aqui
        if (this.T > p.t0 && !this.turbo) p.ctl.fim = true;
        const r = p.job.next();
        if (!r.done) continue;
        p.plan = r.value;
      }
      p.job = null;
      q.shift();
    }
    return !q.length;
  }
  bots(dt, lim) {
    for (const p of this.players)
      if (p.bot && !p.done && p.ball.rest && !p.ball.oob && !p.job && !p.plan) {
        p.wait -= dt;
        if (p.wait <= 0) this.pensa(p, this.rush ? 0.1 : 0.2);
      }
    this.cerebro(lim);
    for (const p of this.players)
      if (p.plan && this.T >= p.t0 + p.plan.dt) {
        const s = p.plan;
        p.plan = null;
        if (this.canShoot(p)) this.hit(p, s.a, s.w);
      }
  }
  // Frase de um adversário conforme a personalidade, sem falatório
  falar(p, tipo, k = 1) {
    if (!p?.bot || !tipo || this.phase !== 'play' || this.turbo || this.T < (this.calado || 0)) return;
    const g = persona(p);
    if (!g.frases || this.rnd() > g.fala * k) return;
    this.calado = this.T + 5;
    this.on('say', { p, t: g.frases[tipo][Math.floor(this.rnd() * g.frases[tipo].length)] });
  }
}
