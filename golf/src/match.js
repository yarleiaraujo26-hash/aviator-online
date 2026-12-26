// Regras da partida: Clássico (menos tacadas), Corrida (chegar primeiro), Duelo, Treino e salas online.
import { World, newBall, shoot, respawn, DT } from './physics.js';
import { buildHole, HOLES } from './holes.js';
import { think } from './bot.js';
export const COLORS = ['#2f8bff', '#f0463c', '#1fae63', '#a24dff', '#ff8a1f', '#e0479e'];
export const LIMIT = 10;
export const RUSH_PTS = [10, 7, 5, 3, 2, 1];
export const COIN = 5; // moedas ganhas por moeda da pista

export class Match {
  // o: {mode, holes:[ids], players:[{id,name,me,bot,skill,skin,k}], on(ev,data), net}
  constructor(o) {
    Object.assign(this, o);
    this.i = -1;
    this.phase = 'idle';
    this.players.forEach((p, i) => {
      p.color = COLORS[i % 6];
      p.card = [];
      p.total = 0;
      p.time = 0;
      p.pts = 0;
    });
    this.me = this.players.find(p => p.me);
    this.rush = this.mode === 'rush';
    this.solo = this.mode === 'treino' || this.mode === 'sorte';
  }
  start(i = 0, wait = 0) {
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
    this.left = this.solo ? Infinity : this.rush ? 75 : 100;
    this.queue = [];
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
      p.net = null;
      p.place = 0;
    }
    this.finished = 0;
    this.course.viewer = this.me; // de quem é o estado (moedas, portas) mostrado na tela
    this.on('hole', { i, info: this.info });
  }
  skipIntro() {
    if (this.phase === 'intro' && !this.net) this.intro = Math.min(this.intro, 0.01);
  }
  canShoot(p = this.me) {
    return this.phase === 'play' && p && !p.done && p.ball.rest && !p.ball.oob;
  }
  hit(p, ang, pow, spread = 0) {
    if (!this.canShoot(p)) return false;
    const a = ang + (Math.random() + Math.random() - 1) * spread * (0.3 + 0.7 * pow);
    shoot(p.ball, a, pow, p.k || 1);
    p.strokes++;
    p.lastA = a;
    this.on('shot', { p, pow });
    return true;
  }
  sorted() {
    // classificação ao vivo do buraco
    return [...this.players].sort(
      (a, b) =>
        (b.done && !b.gaveUp) - (a.done && !a.gaveUp) || (this.rush ? a.doneT - b.doneT : a.strokes - b.strokes || a.doneT - b.doneT),
    );
  }
  ranking() {
    return [...this.players].sort((a, b) => (this.rush ? b.pts - a.pts || a.time - b.time : a.total - b.total || a.time - b.time));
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
        const cap = this.rush ? 35 : 45;
        if (this.left > cap) {
          this.left = cap;
          this.on('hurry', { p });
        }
      }
    }
    this.on('done', { p, gaveUp });
  }
  scoreOf(p) {
    return p.gaveUp || !p.done ? Math.max(p.strokes + 2, this.info.par + 3) : p.strokes;
  }
  close() {
    if (this.phase !== 'play') return;
    this.phase = 'end';
    for (const p of this.players) {
      if (!p.done) this.finish(p, true);
      p.score = this.scoreOf(p);
      p.card.push({ s: p.score, ok: !p.gaveUp, t: p.gaveUp ? null : p.doneT });
      p.total += p.score;
      p.time += p.gaveUp ? (this.rush ? 90 : 120) : p.doneT;
      p.gain = this.rush ? (p.gaveUp ? 0 : RUSH_PTS[p.place - 1] || 0) : 0;
      p.pts += p.gain;
    }
    this.on('close', { last: this.i >= this.holes.length - 1 });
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
    this.acc += dt;
    let n = 0;
    while (this.acc >= DT && n++ < 30) {
      this.acc -= DT;
      this.T += this.phase === 'play' ? DT : 0;
      this.step();
    }
    if (this.phase !== 'play') return;
    const l = this.left;
    this.left -= dt;
    if (this.left < 10.5 && Math.ceil(l) !== Math.ceil(this.left) && this.left > 0) this.on('tick', Math.ceil(this.left));
    this.bots(dt);
    if (!this.net && (this.left <= 0 || this.players.every(p => p.done))) {
      this.endT = (this.endT || 0) + dt;
      if (this.left <= 0 || this.endT > 1.6) {
        this.endT = 0;
        this.close();
      }
    }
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
        this.on('ball', { p, ev: b.ev, v: b.hit || 0 });
        if (b.ev === 'holed') this.finish(p);
        if (b.ev === 'oob') p.oobT = this.rush ? 0.5 : 0.8;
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
  }
  // ---------- adversários ----------
  bots(dt) {
    for (const p of this.players)
      if (p.bot && !p.done && p.ball.rest && !p.ball.oob && !p.job && !p.plan) {
        p.wait -= dt;
        if (p.wait <= 0) {
          const think0 = (this.rush ? 0.5 : 1.3) + Math.random() * (this.rush ? 1.1 : 2.8) * (1.3 - p.skill),
            t0 = this.T + think0 + 0.35;
          p.t0 = t0;
          p.job = think(this.course, this.sim, p.ball.p, p.k || 1, t0, p.ball.surf, Math.round(14 + p.skill * 20));
          this.queue.push(p);
        }
      }
    const lim = performance.now() + 3.5;
    while (this.queue.length && performance.now() < lim) {
      const p = this.queue[0];
      if (p.done || !p.job) {
        p.job = null;
        this.queue.shift();
        continue;
      }
      const r = p.job.next();
      if (r.done) {
        p.job = null;
        this.queue.shift();
        p.plan = this.choose(p, r.value);
      }
    }
    for (const p of this.players)
      if (p.plan && this.T >= p.t0) {
        const s = p.plan;
        p.plan = null;
        if (this.canShoot(p)) this.hit(p, s.a, s.w);
      }
  }
  choose(p, list) {
    const e = 1 - p.skill,
      near = Math.hypot(p.ball.p[0] - this.course.cup[0], p.ball.p[2] - this.course.cup[2]) < 2.2;
    let s = list[0];
    if (s.holed && !near && Math.random() < 0.25 + e * 0.75) s = list.find(x => !x.holed) || s;
    if (Math.random() < e * 0.45) s = list[Math.min(list.length - 1, 1 + Math.floor(Math.random() * 4))];
    const g = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
    return { a: s.a + g() * (0.012 + e * 0.09), w: Math.max(0.06, Math.min(1, s.w * (1 + g() * (0.03 + e * 0.16)))) };
  }
}
