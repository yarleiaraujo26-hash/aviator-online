// Replay: mostra de novo uma jogada refeita pela física (jogada.js), com câmera de transmissão e final em câmera lenta.
// A partida continua correndo por trás; quem manda parar é o jogador ou a sala online.
import * as THREE from 'three';
import { DT } from './physics.js';
import { voltaAng, calmo } from './camera.js';
import { I } from './icons.js';
import { comoPula } from './acesso/textos.js';

const lim = (v, a, b) => Math.max(a, Math.min(b, v)),
  liso = u => ((u = lim(u, 0, 1)), u * u * (3 - 2 * u)),
  E = new THREE.Vector3(),
  ALVO = new THREE.Vector3(),
  q = [0, 0, 0],
  TUBO = { q: {} };

export class Replay {
  // o: { layer, drop, evento(p, ev, v), corta() }
  constructor(stage, espaco, anima, o) {
    Object.assign(this, { s: stage, e: espaco, a: anima, o, on: false });
    this.p = { me: true, ball: { p: [0, 0, 0], v: [0, 0, 0], w: [0, 0, 0], tele: null, oob: false, holed: false } };
  }
  // tr: Trilha já refeita; me: jogador dono da bola; fim(): chamado uma vez quando acaba ou é pulado
  comeca(tr, me, motivo, fim) {
    if (!tr.fiel) return fim?.();
    this.o.corta();
    const s = this.s,
      c = tr.r.course,
      b = this.p.ball;
    Object.assign(this, { on: true, tr, fim, i: 0, t: 0, k: 0, pl: -1, resta: 0.95, vel: 1, T: tr.T[0] });
    Object.assign(this.p, { id: me.id, color: me.color, strokes: tr.r.tacada });
    b.holed = b.oob = false;
    b.tele = null;
    b.surf = tr.r.b.surf;
    b.p.sw = tr.r.b.p.sw;
    b.got = tr.r.b.got;
    this.visto = c.viewer;
    c.viewer = this.p;
    for (const [id, e] of s.balls) {
      e.fita.length = 0;
      if (id !== me.id) {
        e.o.visible = false;
        if (e.tag) e.tag.visible = false;
      }
    }
    const a = this.a.b.get(me.id);
    if (a) {
      a.copo = a.hum = null;
      a.am = 0;
      a.cai = -1;
    }
    this.a.festa = null;
    this.a.fk = 0;
    this.calmo = calmo();
    s.clearFx();
    this.salto = motivo.salto && !this.calmo ? tr.voo : null;
    this._planos();
    document.getElementById('ui').classList.add('cine');
    this.o.layer(
      'replay',
      `<div class="rep" role="status"><i></i><span class="t">${I.redo}<b>Replay</b><em>${motivo.motivo}</em></span><span class="s">${comoPula()}</span><i></i></div>`,
    );
  }
  encerra(calado) {
    if (!this.on) return;
    this.o.corta();
    this.on = false;
    this.tr.r.course.viewer = this.visto;
    this.s.camera.filme.k = 0;
    this.s.camera.filme.bola = null;
    const a = this.a.b.get(this.p.id);
    if (a) a.copo = null;
    this.s.balls.get(this.p.id)?.fita.splice(0);
    document.getElementById('ui').classList.remove('cine');
    this.o.drop('replay');
    const f = this.fim;
    this.fim = null;
    if (!calado) f?.();
  }
  _pos(i, v) {
    const k = Math.min(this.tr.n, i) * 3,
      P = this.tr.P;
    return v.set(P[k], P[k + 1], P[k + 2]);
  }

  // ---------- planos ----------
  _planos() {
    const { tr } = this,
      n = tr.n,
      cup = tr.r.course.cup,
      hol = tr.r.fim === 'holed',
      dur = n * DT;
    this.meio = lim((dur - 1.1) / 2.7, 1, 3);
    this.e.monta();
    this.L = [];
    if (this.calmo) {
      // câmera parada que vê a jogada inteira
      this.L.push({ a: 0, b: n + 1, fixo: true, ...this._largo() });
      return;
    }
    const ult = tr.saltos.at(-1) ?? 0,
      f = hol ? Math.max(ult, n - 215, 0) : n + 1,
      cortes = [0, ...tr.saltos.filter(i => i < f - 60 && i > 60)];
    // o plano de seguir a bola se divide quando fica comprido
    for (let j = 0; j < cortes.length; j++) {
      const a = cortes[j],
        b = cortes[j + 1] ?? f;
      if (b <= a) continue;
      const m = Math.max(1, Math.min(2, Math.round((b - a) / (560 * this.meio))));
      for (let k = 0; k < m; k++) this.L.push(this._segue(a + ((b - a) * k) / m, a + ((b - a) * (k + 1)) / m));
    }
    if (hol) this.L.push({ a: f, b: n + 1, fixo: true, ...this._noCopo(f, cup) });
  }
  // pontos da jogada escondidos para quem está em E + deslocamento
  _tapados(a, b, x, y, z, solto, n = 6) {
    let mal = 0;
    const P = this.tr.P;
    for (let j = 0; j <= n; j++) {
      const i = Math.min(this.tr.n, Math.round(a + ((b - a) * j) / n));
      if (this.tr.no[i] === 2) continue;
      q[0] = P[i * 3];
      q[1] = P[i * 3 + 1];
      q[2] = P[i * 3 + 2];
      if (solto) E.set(q[0] + x, q[1] + y, q[2] + z);
      else E.set(x, y, z);
      if (!this.e.cabe(E.x, E.y, E.z)) mal += 2;
      else if (!this.e.ve(E.x, E.y, E.z, q[0], q[1], q[2]) || this.s.camera.tapada(q, E)) mal++;
    }
    return mal;
  }
  _segue(a, b) {
    a = Math.round(a);
    b = Math.round(b);
    const p = this._pos(a, new THREE.Vector3()),
      o = this._pos(Math.min(b, a + 200), new THREE.Vector3()).sub(p),
      yaw = Math.atan2(o.x, -o.z),
      ant = this.L.at(-1);
    let m = null,
      nota = 1e9;
    for (const h of [0.32, 0.55, 0.9])
      for (const d of [0.75, -0.75, 0.35, -0.35, 1.3, -1.3, 2.4, -2.4]) {
        const y = yaw + d,
          r = 4.1,
          cp = Math.cos(h) * r,
          v = [-Math.sin(y) * cp, Math.sin(h) * r, Math.cos(y) * cp],
          n =
            this._tapados(a, b, v[0], v[1], v[2], true) * 1.5 +
            h +
            Math.abs(Math.abs(d) - 0.75) * 0.25 +
            (ant?.yaw !== undefined && Math.abs(voltaAng(ant.yaw - y)) < 0.5 ? 0.6 : 0);
        if (n < nota) {
          nota = n;
          m = { a, b, o: v, yaw: y };
        }
        if (nota < 0.5) return m;
      }
    return m;
  }
  _noCopo(f, cup) {
    const p = this._pos(f, new THREE.Vector3()),
      vem = Math.atan2(p.x - cup[0], p.z - cup[2]);
    let m = null,
      nota = 1e9;
    for (const h of [0.6, 1.1, 1.9, 2.8])
      for (const d of [2.5, -2.5, 1.9, -1.9, 1.2, -1.2, 3.1, 0.7, -0.7]) {
        const r = h > 1.5 ? 2.2 : 2.7,
          x = cup[0] + Math.sin(vem + d) * r,
          z = cup[2] + Math.cos(vem + d) * r,
          n = this._tapados(f, this.tr.n, x, cup[1] + h, z, false, 7) * 1.5 + h * 0.5 + Math.abs(Math.abs(d) - 2.3) * 0.2;
        if (n < nota) {
          nota = n;
          m = { p: [x, cup[1] + h, z] };
        }
      }
    return m;
  }
  _largo() {
    const { P, n } = this.tr,
      lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i <= n; i += 20)
      for (let j = 0; j < 3; j++) {
        lo[j] = Math.min(lo[j], P[i * 3 + j]);
        hi[j] = Math.max(hi[j], P[i * 3 + j]);
      }
    const o = lo.map((v, j) => (v + hi[j]) / 2),
      d = Math.max(6, Math.hypot(hi[0] - lo[0], hi[2] - lo[2]) * 1.05),
      y = this.s.camera.cs.yaw,
      h = 1.05;
    return { p: [o[0] - Math.sin(y) * Math.cos(h) * d, o[1] + Math.sin(h) * d, o[2] + Math.cos(y) * Math.cos(h) * d], olha: o };
  }

  // ---------- um quadro ----------
  _velocidade() {
    const n = this.tr.n,
      i = this.i,
      r = n - i;
    let v = 1 + (this.meio - 1) * liso((i - 60) / 120);
    if (this.calmo) return Math.min(v, 1.6);
    if (this.salto) {
      const [a, b] = this.salto;
      if (i > a - 20 && i < b) v = 0.6;
    }
    // chega devagar ao copo
    if (this.tr.r.fim === 'holed') v = Math.min(v, 0.3 + (this.meio - 0.3) * liso((r - 95) / 190));
    return v;
  }
  // desenha a bola do replay; chamado no lugar do desenho normal das bolas
  quadro(dt) {
    const { tr, s } = this,
      b = this.p.ball,
      n = tr.n;
    this.t += dt;
    const alvo = this._velocidade();
    this.vel += ((this.i < n ? alvo : 0.9) - this.vel) * Math.min(1, dt * 12);
    const passo = this.i < n;
    this.i = Math.min(n, this.i + (dt * this.vel) / DT);
    const i = Math.floor(this.i),
      j = Math.min(n, i + 1),
      f = this.i - i,
      pulo = tr.saltos.includes(j) ? 0 : f;
    for (let a = 0; a < 3; a++) {
      b.p[a] = tr.P[i * 3 + a] + (tr.P[j * 3 + a] - tr.P[i * 3 + a]) * pulo;
      b.v[a] = tr.V[i * 3 + a];
      b.w[a] = tr.W[i * 3 + a];
    }
    this.T = tr.T[i] + (tr.T[j] - tr.T[i]) * f;
    b.ground = tr.no[i] === 1;
    b.tele = tr.no[i] === 2 ? TUBO : null;
    const d = dt * (passo ? this.vel : 0);
    for (; this.k < tr.ev.length && tr.ev[this.k].i <= this.i; this.k++) {
      const e = tr.ev[this.k];
      b.p.sw = e.sw;
      b.got = e.got;
      b.holed = e.ev === 'holed';
      b.oob = e.ev === 'oob';
      this.o.evento(this.p, e.ev, e.v);
    }
    s.moveBall(this.p.id, b.p, b.v, d, !b.tele && !b.holed, b.w);
    this.a.bola(this.p, passo ? d : dt);
    this._camera(dt);
    if (this.i >= n && (this.resta -= dt) <= 0) this.encerra();
  }
  _camera(dt) {
    const f = this.s.camera.filme,
      b = this.p.ball.p,
      c = this.tr.r.course.cup;
    let k = this.L.length - 1;
    while (k > 0 && this.i < this.L[k].a) k--;
    const P = this.L[k],
      novo = k !== this.pl;
    this.pl = k;
    if (novo) this.pt = 0;
    this.pt += dt;
    if (P.olha) {
      f.p.fromArray(P.p);
      f.a.fromArray(P.olha);
    } else if (P.fixo) {
      const u = 0.3 * liso(this.pt / 2.5);
      ALVO.set(b[0] + (c[0] - b[0]) * 0.4, b[1] + (c[1] - b[1]) * 0.4 + 0.1, b[2] + (c[2] - b[2]) * 0.4);
      if (novo) f.a.copy(ALVO);
      else f.a.lerp(ALVO, 1 - Math.exp(-7 * dt));
      f.p.set(P.p[0] + (c[0] - P.p[0]) * u, P.p[1] + (c[1] - P.p[1]) * u * 0.4, P.p[2] + (c[2] - P.p[2]) * u);
    } else {
      ALVO.set(b[0], b[1] + 0.1, b[2]);
      if (novo) f.a.copy(ALVO);
      else {
        const y = f.a.y;
        f.a.lerp(ALVO, 1 - Math.exp(-11 * dt));
        f.a.y = y + (ALVO.y - y) * (1 - Math.exp(-7 * dt));
      }
      f.p.set(f.a.x + P.o[0], f.a.y + P.o[1], f.a.z + P.o[2]);
      // pista alta passando no caminho: sobe junto
      const h = this.s.chao?.(f.p.x, f.p.z);
      if (h !== undefined && f.p.y < h + 0.8) f.p.y = h + 0.8;
    }
    f.k = 1;
    f.perto = 0.3;
    f.bola = this.p.ball.tele || this.i >= this.tr.n ? null : b;
  }
}
