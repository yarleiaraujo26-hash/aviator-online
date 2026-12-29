// Regras da partida: Clássico, Corrida, Duelo, Eliminação, desempate, Treino e salas online.
import { World, newBall, shoot, respawn, DT } from './physics.js';
import { buildHole, info, DESEMPATES, DES0 } from './holes.js';
import { planejar, remaining } from './bot.js';
import { persona, pondera } from './rivais.js';
import { LIMIT, APITO, FIM, T_DES, tempos, nota, classifica, empatados, encerra, encerraDes, decidido } from './regras.js';
export { LIMIT, RUSH_PTS, RELOGIO, BURACOS } from './regras.js';
export const COLORS = ['#2f8bff', '#f0463c', '#1fae63', '#a24dff', '#ff8a1f', '#e0479e'];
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
      p.des = p.prim = undefined;
    });
    this.todos = [...this.players];
    this.des = null; // no desempate: { hole, ps }
    this.passos = 64; // teto de passos de física por quadro
    this.fora = []; // eliminados, na ordem em que saíram
    this.me = this.players.find(p => p.me);
    this.rush = this.mode === 'rush';
    this.elim = this.mode === 'elim';
    this.solo = this.mode === 'treino' || this.mode === 'sorte';
  }
  start(i = 0, wait = 0) {
    if (!i) this.des = null;
    // depois do último buraco só vem o desempate, com quem empatou
    this.noDes = !!this.des;
    if (this.noDes) this.players = this.todos.filter(p => this.des.ps.includes(p));
    else if (this.elim) this.players = this.players.filter(p => !p.fora);
    this.i = i;
    const id = this.idDe(i);
    this.course = this.custom || buildHole(id);
    this.info = this.custom ? this.custom.info : info(id);
    this.world = new World(this.course);
    this.sim = new World(this.course);
    this.T = 0;
    this.acc = 0;
    this.phase = 'intro';
    this.intro = 3.4 + wait;
    this.first = false;
    [this.left, this.teto] = this.solo ? [Infinity, Infinity] : this.noDes ? [T_DES, T_DES] : tempos(this.mode, this.info.par);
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
      p.prim = undefined;
    }
    this.finished = 0;
    for (const p of this.players) if (p.bot && !p.remote) this.pensa(p, 0.35);
    this.course.viewer = this.me; // de quem é o estado (moedas, portas) mostrado na tela
    this.on('hole', { i, info: this.info });
  }
  idDe(i) {
    return this.des ? this.des.hole : this.holes[i];
  }
  // Distância em linha reta até a beira do copo: é o que o jogador vê, e vale no desempate
  longe(p) {
    const c = this.course.cup,
      b = p.ball.p;
    return Math.hypot(b[0] - c[0], b[1] - c[1] - 0.16, b[2] - c[2]);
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
      d = new Map(this.players.map(p => [p, p.done && !p.gaveUp ? 0 : this.noDes ? this.longe(p) : remaining(this.course, p.ball.p)]));
    return [...this.players].sort(
      (a, b) =>
        g(a) - g(b) || (this.noDes ? g(b) - g(a) : g(a) === 2 ? 0 : a.strokes - b.strokes) || d.get(a) - d.get(b) || a.doneT - b.doneT,
    );
  }
  ranking() {
    return classifica(this.mode, this.todos);
  }
  // Texto curto do resultado de um jogador
  rotulo(p) {
    if (this.elim)
      return p.fora && p.des !== undefined
        ? 'perdeu no desempate'
        : p.fora
          ? `saiu no buraco ${p.fora}`
          : this.players.length > 2
            ? 'segue no jogo'
            : 'campeão';
    return this.rush ? `${p.pts} pontos` : `${p.total} tacadas`;
  }
  finish(p, gaveUp = false) {
    if (p.done) return;
    p.done = true;
    p.gaveUp = gaveUp;
    p.doneT = this.T;
    if (!gaveUp) {
      if (p.strokes === 1) p.prim = 0;
      this.finished++;
      p.place = 1 + this.players.filter(q => q.done && !q.gaveUp && q !== p && q.strokes < p.strokes).length;
      if (!this.first && !this.solo) {
        this.first = true;
        if (this.left > this.teto) {
          this.left = this.teto;
          this.on('hurry', { p });
        }
      }
    }
    this.on('done', { p, gaveUp });
    if (gaveUp || this.noDes || p.strokes > this.info.par) return;
    if (p.me) this.falar(this.players.filter(q => q.bot)[Math.floor(this.rnd() * 5)], 'elogio', 2);
    else this.falar(p, 'bom');
  }
  scoreOf(p) {
    return nota(p, this.players, this.info.par);
  }
  close() {
    if (this.phase !== 'play') return;
    this.phase = 'end';
    for (const p of this.players) if (!p.done) this.finish(p, true);
    if (this.noDes) {
      this.fora.push(...encerraDes(this.players, { mode: this.mode, i: this.i }, p => this.longe(p)));
      return this.on('close', { last: true, des: true });
    }
    const sai = encerra(this.players, { mode: this.mode, par: this.info.par, i: this.i }, p => remaining(this.course, p.ball.p));
    this.fora.push(...sai);
    const ps = (this.elim ? !sai.length : this.i >= this.holes.length - 1) ? empatados(this.mode, this.todos) : [];
    if (ps.length) {
      this.des = { hole: DES0 + Math.floor(this.rnd() * DESEMPATES.length), ps };
      return this.on('close', { last: false, vai: true });
    }
    const last = this.i >= this.holes.length - 1 || (this.elim && (!!this.me?.fora || this.players.length <= 2));
    this.on('close', { last });
  }
  decidido() {
    return decidido(this.players, p => p.ball.rest);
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
    while (this.acc >= DT && n++ < this.passos) {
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
      if ((this.endT += dt) > FIM || this.turbo) this.close();
    } else if (this.left <= 0) {
      // tempo esgotado: ninguém bate mais, mas a bola que está rolando ainda vale
      this.left = 0;
      if (!this.apito) {
        this.apito = true;
        this.on('apito');
      }
      if ((this.endT += dt) > APITO || this.players.every(p => p.done || (p.ball.rest && !p.ball.oob))) this.close();
    } else if (this.elim && !this.noDes && this.decidido()) this.close();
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
    if (p.strokes === 1) p.prim ??= remaining(this.course, p.ball.p);
    if (this.noDes && p.strokes) return this.finish(p, true);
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
    p.ctl = { rush: this.rush, unica: this.noDes };
    p.job = planejar(c, this.sim, p, p.t0, this.T, this.rnd, p.ctl);
    this.queue.push(p);
  }
  // Avança o pensamento de quem bate primeiro até o instante lim (ms). Devolve true se ninguém está devendo jogada.
  cerebro(lim) {
    const q = this.queue;
    q.sort((a, b) => a.t0 - b.t0);
    // pelo menos uma fatia por quadro: em máquina lenta a física sozinha já gasta o tempo todo e o robô nunca bateria
    for (let n = 0; q.length && (!n || this.relogio() < lim); n++) {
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
      if (p.bot && !p.remote && !p.done && p.ball.rest && !p.ball.oob && !p.job && !p.plan) {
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
    if (!p?.bot || p.remote || !tipo || this.phase !== 'play' || this.turbo || this.T < (this.calado || 0)) return;
    const g = persona(p);
    if (!g.frases || this.rnd() > g.fala * k) return;
    this.calado = this.T + 5;
    this.on('say', { p, t: g.frases[tipo][Math.floor(this.rnd() * g.frases[tipo].length)] });
  }
}
