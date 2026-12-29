// Síntese em JavaScript puro: cada som é escrito numa "fita" (Float32Array) e depois tocado por um só nó de áudio.
// Não depende do navegador, então também roda no Node para medir.
export const SR = 44100;
export const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
// variação em torno de um valor: vari(100, .05) fica entre 95 e 105
export const vari = (x, q) => x * (1 + (Math.random() * 2 - 1) * q);

export class Fita {
  constructor(dur, sr = SR) {
    this.sr = sr;
    this.d = new Float32Array(Math.ceil(dur * sr));
  }
  // corpo sólido vibrando: senoide amortecida; t60 é o tempo até cair 60 dB
  modo(t, f, a, t60) {
    const { d, sr } = this;
    if (f > sr * 0.45) return this;
    const w = (2 * Math.PI * f) / sr,
      r = Math.pow(10, -3 / (t60 * sr)),
      a1 = 2 * r * Math.cos(w),
      a2 = -r * r,
      i0 = Math.round(t * sr),
      n = Math.min(d.length, i0 + Math.ceil(t60 * 1.15 * sr));
    let y2 = 0,
      y1 = a * r * Math.sin(w);
    for (let i = i0 + 1; i < n; i++) {
      d[i] += y1;
      const y = a1 * y1 + a2 * y2;
      y2 = y1;
      y1 = y;
    }
    return this;
  }
  // parciais: [[razão, amplitude, t60], ...]
  corpo(t, f, a, parciais, solto = 0) {
    for (const [k, g, d] of parciais) this.modo(t, vari(f * k, solto), a * vari(g, solto * 4), d);
    return this;
  }
  // oscilador com deslize de f0 a f1 e envelope. forma: harmônicos [1, .3, ...]
  tom(t, dur, f0, f1, a, { h = [1], at = 0.004, cai = 5, vib = 0, vibHz = 5.5, curva = 1, segura = false } = {}) {
    const { d, sr } = this,
      i0 = Math.round(t * sr),
      n = Math.min(d.length - i0, Math.ceil(dur * sr)),
      L = Math.log(f1 / f0),
      fixo = f0 === f1 && !vib,
      dec = segura ? 1 : Math.exp(-cai / n),
      solta = sr * Math.min(0.03, dur * 0.3),
      H = h.length,
      teto = sr * 0.45;
    let ph = 0,
      f = f0,
      ev = 1;
    for (let i = 0; i < n; i++, ev *= dec) {
      if (!fixo && !(i & 7)) {
        const u = i / n,
          s = i / sr;
        f = f0 * Math.exp(L * (curva === 1 ? u : Math.pow(u, curva)));
        if (vib) f *= 1 + vib * Math.sin(2 * Math.PI * vibHz * s) * Math.min(1, s / 0.25);
      }
      ph += (2 * Math.PI * f) / sr;
      // harmônicos por recorrência: um seno e um cosseno por amostra, qualquer que seja o número deles
      const c2 = 2 * Math.cos(ph);
      let y2 = 0,
        y1 = Math.sin(ph),
        y = h[0] * y1;
      for (let k = 1; k < H; k++) {
        const z = c2 * y1 - y2;
        y2 = y1;
        y1 = z;
        if (f * (k + 1) < teto) y += h[k] * z;
      }
      d[i0 + i] += y * a * ev * Math.min(1, i / (sr * at)) * Math.min(1, (n - i) / solta);
    }
    return this;
  }
  // ruído por filtro de estado variável, com varredura de f0 a f1. tipo: 'b' faixa, 'l' grave, 'h' agudo
  ruido(t, dur, a, { f0 = 1200, f1 = f0, q = 1, tipo = 'b', at = 0.0008, cai = 5, env, curva = 1 } = {}) {
    const { d, sr } = this,
      i0 = Math.round(t * sr),
      n = Math.min(d.length - i0, Math.ceil(dur * sr)),
      k = 1 / q,
      L = Math.log(f1 / f0);
    let s1 = 0,
      s2 = 0,
      g = 0,
      a1 = 0,
      e = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      if (!(i & 31)) {
        const f = Math.min(sr * 0.45, f0 * Math.exp(L * (curva === 1 ? u : Math.pow(u, curva))));
        g = Math.tan((Math.PI * f) / sr);
        a1 = 1 / (1 + g * (g + k));
      }
      e = env ? env(u, i / sr) : Math.exp(-cai * u);
      const x = Math.random() * 2 - 1,
        v3 = x - s2,
        v1 = a1 * (s1 + g * v3),
        v2 = s2 + g * v1;
      s1 = 2 * v1 - s1;
      s2 = 2 * v2 - s2;
      const y = tipo === 'b' ? v1 * k : tipo === 'l' ? v2 : x - k * v1 - v2;
      d[i0 + i] += y * a * e * Math.min(1, i / (sr * at)) * Math.min(1, (n - i) / (sr * 0.004));
    }
    return this;
  }
  // filtra a fita inteira (mesmos tipos do ruído); com mix soma o filtrado ao original
  filtra(tipo, f, q = 0.7, mix = 0) {
    const { d, sr } = this,
      k = 1 / q,
      g = Math.tan((Math.PI * Math.min(f, sr * 0.45)) / sr),
      a1 = 1 / (1 + g * (g + k));
    let s1 = 0,
      s2 = 0;
    for (let i = 0; i < d.length; i++) {
      const x = d[i],
        v3 = x - s2,
        v1 = a1 * (s1 + g * v3),
        v2 = s2 + g * v1;
      s1 = 2 * v1 - s1;
      s2 = 2 * v2 - s2;
      const y = tipo === 'b' ? v1 * k : tipo === 'l' ? v2 : x - k * v1 - v2;
      d[i] = mix ? x + y * mix : y;
    }
    return this;
  }
  soma(o, t = 0, g = 1) {
    const i0 = Math.round(t * this.sr),
      n = Math.min(o.d.length, this.d.length - i0);
    for (let i = 0; i < n; i++) this.d[i0 + i] += o.d[i] * g;
    return this;
  }
  // corda dedilhada (Karplus-Strong). brilho 0..1, ponto = onde a corda é tocada
  corda(t, f, a, t60, brilho = 0.5, ponto = 0.18) {
    const { d, sr } = this,
      P = sr / f,
      // o filtro de média atrasa meio passo: descontado aqui para a corda sair afinada
      s = 0.5 - brilho * 0.42,
      N = Math.floor(P - s),
      fr = P - s - N,
      b = new Float32Array(N + 2),
      M = b.length,
      g = Math.pow(10, -3 / (t60 * f)),
      i0 = Math.round(t * sr);
    let lp = 0;
    const ex = new Float32Array(N);
    for (let i = 0; i < N; i++) ex[i] = lp += (Math.random() * 2 - 1 - lp) * (0.25 + brilho * 0.6);
    const pt = Math.max(1, Math.round(N * ponto));
    let m = 0;
    for (let i = 0; i < N; i++) {
      b[i] = ex[i] - ex[(i + pt) % N];
      m += b[i] / N;
    }
    for (let i = 0; i < N; i++) b[i] -= m;
    let w = N,
      z = 0;
    const n = Math.min(d.length, i0 + Math.ceil(t60 * 1.2 * sr));
    for (let i = i0; i < n; i++) {
      const r0 = (w - N + M * 2) % M,
        r1 = (r0 - 1 + M) % M,
        y = b[r0] * (1 - fr) + b[r1] * fr,
        o = (y * (1 - s) + z * s) * g;
      z = y;
      b[w] = o;
      w = (w + 1) % M;
      d[i] += y * a * Math.min(1, (i - i0) / (sr * 0.0015));
    }
    return this;
  }
  pico() {
    let m = 0;
    for (const x of this.d)
      if (x > m) m = x;
      else if (-x > m) m = -x;
    return m;
  }
  // tira o degrau contínuo, normaliza no pico pedido e fecha sem clique
  pronta(pico = 0) {
    const { d, sr } = this;
    let x1 = 0,
      y1 = 0;
    const r = 1 - (2 * Math.PI * 22) / sr;
    for (let i = 0; i < d.length; i++) {
      const x = d[i];
      y1 = x - x1 + r * y1;
      x1 = x;
      d[i] = y1;
    }
    const f = Math.min(d.length, Math.round(sr * 0.012));
    for (let i = 0; i < f; i++) d[d.length - 1 - i] *= i / f;
    if (pico) {
      const k = pico / (this.pico() || 1);
      for (let i = 0; i < d.length; i++) d[i] *= k;
    }
    return this;
  }
  // emenda o fim no começo com potência constante, para tocar em laço sem costura audível
  laco(x = 0.5) {
    const { d, sr } = this,
      n = Math.round(x * sr),
      L = d.length - n,
      o = new Float32Array(L);
    for (let i = 0; i < L; i++) o[i] = d[i];
    for (let i = 0; i < n; i++) {
      const u = ((i / n) * Math.PI) / 2;
      o[i] = d[i] * Math.sin(u) + d[L + i] * Math.cos(u);
    }
    this.d = o;
    return this;
  }
}
export const hz = m => 440 * Math.pow(2, (m - 69) / 12);

// eco do ambiente: cauda de ruído com brilho que some aos poucos e primeiros reflexos soltos
export function sala(dur, brilho, reflexos = [], sr = SR) {
  const L = [];
  for (let c = 0; c < 2; c++) {
    const f = new Fita(dur, sr),
      d = f.d;
    let lp = 0;
    for (let i = 0; i < d.length; i++) {
      const u = i / d.length,
        k = Math.max(0.02, brilho * (1 - u * 0.8));
      lp += (Math.random() * 2 - 1 - lp) * k;
      d[i] = (lp / Math.sqrt(k)) * Math.pow(10, -3 * u) * Math.min(1, i / (0.012 * sr));
    }
    for (const [t, g] of reflexos) {
      const j = Math.round((t + c * 0.007 + rnd(0.004)) * sr);
      for (let i = 0; i < 60; i++) d[j + i] += (Math.random() * 2 - 1) * g * 3 * (1 - i / 60);
    }
    L.push(f.pronta(0.9).d);
  }
  return L;
}
