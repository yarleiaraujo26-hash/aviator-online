// Jogadas gravadas. A física é determinística: basta guardar a bola logo depois da tacada e o relógio do buraco.
// Sem three.js, para poder ser provado em Node (test/replay.mjs).
import { World, copia, DT } from './physics.js';

const MAX = 7400; // 30 s de física, o limite de uma jogada
const clona = b => ({ ...b, p: copia(b.p), v: [...b.v], w: [...b.w], n: [...b.n], safe: [...b.safe] });

export class Gravador {
  novo() {
    this.l = [];
    this.atual = null;
  }
  // logo depois de Match.hit, antes do primeiro passo
  bate(m, p) {
    this.atual = { course: m.course, T: m.T, b: clona(p.ball), n: 0, fim: null, p: null, tacada: p.strokes };
    this.l.push(this.atual);
    if (this.l.length > 12) this.l.shift();
  }
  // evento da bola do jogador; parar, cair no copo ou sair da pista encerra a jogada
  evento(m, p, ev) {
    const r = this.atual;
    if (!r || (ev !== 'stop' && ev !== 'holed' && ev !== 'oob')) return null;
    r.n = Math.round((m.T - r.T) / DT);
    r.fim = ev;
    r.p = copia(p.ball.p);
    this.atual = null;
    return r;
  }
}

// Trajetória inteira de uma jogada refeita pela física, passo a passo. Os vetores são reaproveitados.
export class Trilha {
  constructor() {
    this.P = new Float64Array(MAX * 3);
    this.V = new Float32Array(MAX * 3);
    this.W = new Float32Array(MAX * 3);
    this.no = new Uint8Array(MAX); // 1 no chão, 2 dentro de tubo ou portal
    this.T = new Float64Array(MAX);
  }
  refaz(r) {
    const w = new World(r.course),
      b = clona(r.b),
      { P, V, W, no, T } = this;
    this.r = r;
    this.ev = [];
    this.saltos = []; // passos em que a bola muda de lugar de uma vez
    let t = r.T,
      i = 0;
    const anota = () => {
      const k = i * 3;
      for (let j = 0; j < 3; j++) {
        P[k + j] = b.p[j];
        V[k + j] = b.v[j];
        W[k + j] = b.w[j];
      }
      no[i] = b.tele ? 2 : b.ground ? 1 : 0;
      T[i] = t;
    };
    anota();
    const n = Math.min(MAX - 1, r.n);
    while (i < n) {
      t += DT;
      w.setTime(t);
      w.step(b);
      i++;
      anota();
      if (b.ev) this.ev.push({ i, ev: b.ev, v: b.hit || 0, sw: b.p.sw, got: b.got });
      if (b.ev === 'teleOut' || b.ev === 'cannon') this.saltos.push(i);
    }
    this.n = i;
    this.fiel =
      i === r.n && this.ev.at(-1)?.ev === r.fim && b.p[0] === r.p[0] && b.p[1] === r.p[1] && b.p[2] === r.p[2] && b.p.sw === r.p.sw;
    this._mede();
    return this;
  }
  _mede() {
    const { P, no, n } = this;
    let L = 0,
      ar = -1,
      melhor = 0;
    this.voo = null;
    for (let i = 1; i <= n; i++) {
      const k = i * 3,
        d = Math.hypot(P[k] - P[k - 3], P[k + 1] - P[k - 2], P[k + 2] - P[k - 1]);
      if (d < 1) L += d;
      if (no[i] === 0) {
        if (ar < 0) ar = i;
      } else if (ar >= 0) {
        const a = ar * 3,
          v = Math.hypot(P[k] - P[a], P[k + 2] - P[a + 2]);
        if (v > melhor) {
          melhor = v;
          this.voo = [ar, i];
        }
        ar = -1;
      }
    }
    this.L = L;
    this.salto = melhor;
    this.muros = this.ev.filter(e => (e.ev === 'wall' || e.ev === 'bumper') && e.v > 1.2).length;
  }
  // a bola chegou ao copo por fora da rota normal?
  get atalho() {
    const c = this.r.course,
      g = c.guide,
      { P, n } = this;
    if (g.length < 3) return false;
    let fora = 0,
      q = 0;
    for (let i = 0; i <= n; i += 24) {
      const k = i * 3;
      let d = 1e9;
      for (let j = 1; j < g.length; j++) {
        const a = g[j - 1],
          b = g[j],
          x = b[0] - a[0],
          y = b[1] - a[1],
          z = b[2] - a[2],
          l = x * x + y * y + z * z || 1,
          u = Math.max(0, Math.min(1, ((P[k] - a[0]) * x + (P[k + 1] - a[1]) * y + (P[k + 2] - a[2]) * z) / l));
        d = Math.min(d, Math.hypot(P[k] - a[0] - x * u, P[k + 1] - a[1] - y * u, P[k + 2] - a[2] - z * u));
      }
      q++;
      if (d > 1.7) fora++;
    }
    return fora / q > 0.14 || (c.rem?.[0] > 12 && this.L < c.rem[0] * 0.7);
  }
}

// Vale a pena rever? o: { solo, folga: segundos que faltavam no relógio }. nota 0 = só pelo botão.
export function merito(tr, o = {}) {
  const r = tr.r;
  if (r.fim !== 'holed') return { nota: 0, motivo: 'Sua jogada' };
  if (r.tacada === 1) return { nota: 5, motivo: 'De primeira' };
  if (!o.solo && o.folga < 3) return { nota: 4, motivo: 'No último segundo' };
  if (tr.salto > 5.5) return { nota: 3, motivo: 'Salto direto para o copo', salto: true };
  if (tr.muros >= 3 && tr.L > 8) return { nota: 2, motivo: `Tabela com ${tr.muros} batidas` };
  return { nota: 0, motivo: 'Sua embocada' };
}
