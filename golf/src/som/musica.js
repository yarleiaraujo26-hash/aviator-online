// Música original gerada na hora: cada tema tem modo, andamento, harmonia, melodias escritas e instrumentos próprios.
// O sequenciador monta a forma (exposição, resposta, improviso, respiro), varia as repetições e muda de tom a cada volta.
import { Fita, rnd, vari, hz } from './sintese.js';

const R22 = 22050;
const h = (n, p) => [...Array(n)].map((_, i) => 1 / Math.pow(i + 1, p));
// g: volume; pan: lugar no palco; eco: envio para a sala; seg: nota sustentada (respeita a duração); n: versões (percussão)
export const INST = {
  marimba: {
    g: 0.5,
    pan: -0.4,
    eco: 0.18,
    faz: m => {
      const f = hz(m),
        t = 1.0 * Math.pow(220 / f, 0.45);
      return new Fita(t * 1.2 + 0.05)
        .corpo(0, f, 1, [
          [1, 1, t],
          [3.93, 0.22, t * 0.25],
          [9.6, 0.05, 0.05],
        ])
        .ruido(0, 0.015, 0.12, { f0: 900, q: 0.8 });
    },
  },
  kalimba: {
    g: 0.54,
    pan: 0.5,
    eco: 0.28,
    faz: m => {
      const f = hz(m);
      return new Fita(1.5)
        .corpo(0, f, 1, [
          [1, 1, 1.2],
          [2.01, 0.12, 0.7],
          [5.42, 0.18, 0.16],
          [8.9, 0.05, 0.06],
        ])
        .ruido(0, 0.012, 0.14, { f0: 2600, q: 1 });
    },
  },
  violao: {
    g: 0.58,
    pan: 0.4,
    eco: 0.16,
    faz: m => new Fita(2).corda(0, hz(m), 1, 1.7, 0.42, 0.21).filtra('b', 118, 1.2, 0.5).filtra('b', 215, 1.4, 0.35),
  },
  harpa: {
    g: 0.6,
    pan: -0.5,
    eco: 0.34,
    faz: m => new Fita(2.6).corda(0, hz(m), 1, 2.4, 0.62, 0.4).filtra('b', 320, 0.8, 0.3),
  },
  celesta: {
    g: 0.44,
    pan: 0.25,
    eco: 0.42,
    faz: m =>
      new Fita(2.1).corpo(0, hz(m), 1, [
        [1, 1, 1.9],
        [2, 0.1, 1],
        [4.02, 0.24, 0.6],
        [6.9, 0.05, 0.18],
      ]),
  },
  sino: {
    g: 0.2,
    pan: -0.65,
    eco: 0.6,
    faz: m =>
      new Fita(3).corpo(0, hz(m), 1, [
        [1, 1, 2.8],
        [1.003, 0.6, 2.4],
        [2.76, 0.3, 1.1],
        [5.4, 0.1, 0.4],
      ]),
  },
  rhodes: {
    g: 0.34,
    pan: -0.3,
    eco: 0.24,
    faz: m => {
      const f = new Fita(2.6),
        d = f.d,
        w = (2 * Math.PI * hz(m)) / f.sr;
      for (let i = 0; i < d.length; i++) {
        const s = i / f.sr;
        d[i] =
          Math.sin(w * i + 1.1 * Math.exp(-3.2 * s) * Math.sin(w * i)) * Math.exp(-1.9 * s) * Math.min(1, s / 0.004) +
          0.07 * Math.sin(w * 7.02 * i) * Math.exp(-16 * s);
      }
      return f;
    },
  },
  baixo: {
    g: 0.54,
    pan: 0,
    eco: 0.03,
    faz: m =>
      new Fita(1.7, R22).corda(0, hz(m), 0.55, 1.5, 0.12, 0.3).tom(0, 1.5, hz(m), hz(m), 0.8, { h: [1, 0.28, 0.08], at: 0.006, cai: 3.6 }),
  },
  sub: {
    g: 0.42,
    pan: 0,
    eco: 0.05,
    seg: 1,
    rel: 0.5,
    faz: m => new Fita(3.4, R22).tom(0, 3.4, hz(m), hz(m), 1, { h: [1, 0.35, 0.12], at: 0.09, cai: 1 }),
  },
  flauta: {
    g: 0.22,
    pan: 0.15,
    eco: 0.36,
    seg: 1,
    rel: 0.14,
    faz: m => {
      const f = hz(m);
      return new Fita(3)
        .tom(0, 3, f, f, 1, { h: [1, 0.32, 0.12, 0.04], at: 0.055, segura: true, vib: 0.007, vibHz: 4.9 })
        .ruido(0, 3, 0.22, { f0: f, q: 5, at: 0.02, env: (u, s) => 0.5 + 1.4 * Math.exp(-s * 22) })
        .ruido(0, 0.09, 0.3, { f0: f * 2.6, q: 1.4, at: 0.004 });
    },
  },
  assobio: {
    g: 0.22,
    pan: -0.15,
    eco: 0.5,
    seg: 1,
    rel: 0.18,
    faz: m => {
      const f = hz(m),
        o = new Fita(3);
      o.tom(0, 3, f, f, 1, { h: [1, 0.06, 0.02], at: 0.06, segura: true, vib: 0.009, vibHz: 5.3 });
      return o.ruido(0, 3, 0.1, { f0: f, q: 9, at: 0.03, env: () => 1 });
    },
  },
  concertina: {
    g: 0.21,
    pan: 0.25,
    eco: 0.24,
    seg: 1,
    rel: 0.09,
    faz: m => {
      const f = hz(m),
        o = new Fita(3),
        q = [1, 0.62, 0.55, 0.3, 0.26, 0.14, 0.12, 0.07];
      // duas palhetas levemente desafinadas dão o batimento característico
      o.tom(0, 3, f, f, 0.6, { h: q, at: 0.035, segura: true });
      return o.tom(0, 3, f * 1.0046, f * 1.0046, 0.45, { h: q, at: 0.045, segura: true });
    },
  },
  manto: {
    g: 0.16,
    pan: 0,
    eco: 0.4,
    seg: 1,
    at: 0.5,
    rel: 0.9,
    faz: m => {
      const f = hz(m),
        o = new Fita(4.2, R22);
      for (const d of [-0.0038, 0.0009, 0.0044]) o.tom(0, 4.2, f * (1 + d), f * (1 + d), 0.4, { h: h(7, 1.35), at: 0.02, segura: true });
      return o.filtra('l', 1700, 0.7);
    },
  },
  vidro: {
    g: 0.12,
    pan: 0,
    eco: 0.55,
    seg: 1,
    at: 0.6,
    rel: 1.1,
    faz: m => {
      const f = hz(m),
        o = new Fita(4.2, R22);
      for (const d of [-0.002, 0.0025])
        o.tom(0, 4.2, f * (1 + d), f * (1 + d), 0.5, { h: [1, 0.08, 0.25, 0, 0.06], at: 0.02, segura: true });
      return o;
    },
  },
  tronco: {
    g: 0.55,
    pan: -0.65,
    eco: 0.2,
    faz: m =>
      new Fita(0.45)
        .corpo(0, hz(m), 1, [
          [1, 1, 0.32],
          [2.7, 0.3, 0.1],
          [5.1, 0.12, 0.05],
        ])
        .ruido(0, 0.01, 0.25, { f0: 1300, q: 0.8 }),
  },
  pulso: {
    g: 0.5,
    pan: 0,
    eco: 0.08,
    faz: m => new Fita(0.32, R22).tom(0, 0.3, hz(m), hz(m), 1, { h: h(9, 1), at: 0.004, cai: 5 }).filtra('l', 1500, 1),
  },
  // percussão: o "tom" escolhe só a versão
  chocalho: {
    n: 4,
    g: 0.25,
    pan: 0.6,
    eco: 0.08,
    faz: () =>
      new Fita(0.1).ruido(0, 0.09, 1, { f0: vari(6800, 0.06), q: 0.8, tipo: 'h', env: u => Math.exp(-(((u - 0.28) / 0.17) ** 2)) }),
  },
  aro: {
    n: 3,
    g: 0.4,
    pan: 0.35,
    eco: 0.18,
    faz: () =>
      new Fita(0.14)
        .corpo(0, vari(1720, 0.02), 1, [
          [1, 1, 0.045],
          [1.47, 0.6, 0.03],
          [0.31, 0.5, 0.05],
        ])
        .ruido(0, 0.008, 0.5, { f0: 3500, q: 0.8 }),
  },
  cajonG: {
    n: 3,
    g: 0.5,
    pan: 0,
    eco: 0.06,
    faz: () => new Fita(0.32).tom(0, 0.28, 108, 62, 1, { at: 0.002, cai: 5 }).ruido(0, 0.03, 0.25, { f0: 700, q: 0.7 }),
  },
  cajonA: {
    n: 4,
    g: 0.24,
    pan: 0.1,
    eco: 0.14,
    faz: () =>
      new Fita(0.2).ruido(0, 0.13, 1, { f0: 2100, q: 0.6, cai: 6 }).corpo(0, vari(300, 0.04), 0.6, [
        [1, 1, 0.09],
        [1.6, 0.5, 0.06],
      ]),
  },
  tamborG: {
    n: 3,
    g: 0.48,
    pan: -0.2,
    eco: 0.16,
    faz: () =>
      new Fita(0.55).tom(0, 0.5, 128, 78, 1, { h: [1, 0.2], at: 0.002, cai: 4.5, curva: 0.4 }).ruido(0, 0.02, 0.3, { f0: 1100, q: 0.7 }),
  },
  tamborA: {
    n: 4,
    g: 0.46,
    pan: 0.5,
    eco: 0.2,
    faz: () =>
      new Fita(0.3)
        .corpo(0, vari(262, 0.02), 1, [
          [1, 1, 0.2],
          [1.59, 0.5, 0.12],
          [2.14, 0.35, 0.09],
        ])
        .ruido(0, 0.02, 0.5, { f0: 2400, q: 0.7 }),
  },
  pele: {
    n: 4,
    g: 0.46,
    pan: -0.06,
    eco: 0.14,
    faz: () =>
      new Fita(0.4)
        .tom(0, 0.36, vari(104, 0.04), 74, 1, { h: [1, 0.25, 0.1], at: 0.003, cai: 5, curva: 0.4 })
        .ruido(0, 0.05, 0.35, { f0: 850, q: 0.6 }),
  },
  triangulo: {
    n: 2,
    g: 0.11,
    pan: 0.7,
    eco: 0.4,
    faz: () =>
      new Fita(1.1).corpo(0, vari(4100, 0.003), 1, [
        [1, 0.7, 0.9],
        [1.52, 0.8, 0.8],
        [2.1, 0.5, 0.5],
      ]),
  },
  coracao: {
    n: 2,
    g: 0.6,
    pan: 0,
    eco: 0.05,
    faz: () => new Fita(0.3).tom(0, 0.26, 118, 50, 1, { h: [1, 0.15], at: 0.002, cai: 4.5, curva: 0.35 }),
  },
};

// ---- temas. g: volume do conjunto; melodias: "grau.duração" em passos; 8 é a oitava, # sobe meio tom, r é silêncio; uma cadeia por compasso
export const TEMAS = {
  // bossa solar em fá maior, violão e piano elétrico
  menu: {
    g: 1.0,
    ton: 65,
    esc: [0, 2, 4, 5, 7, 9, 11],
    passos: 8,
    tempo: 2,
    dur: 0.252,
    A: [1, 6, 2, 5, 3, 6, 2, 5],
    B: [4, 5, 3, 6, 2, 5, 1, 1],
    mA: ['5.3 3.3 5.2', '6.5 5.3', '4.3 6.3 8.2', '7.5 r.3', '7.3 5.3 7.2', '8.3 6.2 3.3', '4.3 2.3 4.2', '5.5 r.3'],
    mB: ['8.3 10.5', '9.3 7.5', '7.3 9.5', '8.3 5.5', '6.3 8.3 6.2', '5.3 4.3 2.2', '3.6 r.2', 'r.8'],
    cel: [
      [3, 3, 2],
      [2, 3, 3],
      [3, 2, 1, 2],
      [1, 2, 3, 2],
    ],
    voz: ['flauta', 'rhodes', 'kalimba'],
    contra: 'kalimba',
    v: 0,
    perc: ['chocalho', 'aro', 'cajonG'],
    faixa: { violao: [52, 66], rhodes: [52, 84], baixo: [34, 50], flauta: [64, 84], kalimba: [64, 88], manto: [52, 66] },
    base(s) {
      const { p, b, ac } = s;
      if (s.tem('baixo')) {
        if (p === 0) s.n('baixo', ac.r, 0.85);
        if (p === 3) s.n('baixo', ac.q, 0.4);
        if (p === 4) s.n('baixo', ac.q, 0.75);
        if (p === 7) s.n('baixo', s.prox.r, 0.42);
      }
      if (s.tem('harm') && (b & 1 ? [2, 5] : [0, 3, 6]).includes(p))
        ac.v.forEach((m, i) => s.n('violao', m, (p ? 0.42 : 0.55) - i * 0.03, 0, i * 0.009));
      if (s.tem('perc')) {
        s.n('chocalho', 0, p & 1 ? 0.45 : p % 4 === 2 ? 0.95 : 0.6);
        if ((b & 1 ? [2, 5] : [0, 3, 6]).includes(p)) s.n('aro', 0, 0.55);
        if (p === 4) s.n('cajonG', 0, 0.6);
        if (p === 0) s.n('cajonG', 0, 0.3);
      }
      if (s.tem('pad') && p === 0) ac.v.forEach(m => s.n('manto', m, 0.6, 8));
    },
  },
  // passeio folclórico em sol maior: marimba, kalimba e violão
  bosque: {
    g: 0.92,
    ton: 67,
    esc: [0, 2, 4, 5, 7, 9, 11],
    passos: 16,
    tempo: 4,
    dur: 0.152,
    gingado: 0.14,
    A: [1, 4, 1, 5, 6, 4, 2, 5],
    B: [4, 5, 3, 6, 4, 5, 1, 1],
    mA: [
      '5.3 6.1 5.2 3.2 5.4 r.4',
      '6.3 5.1 4.2 6.2 8.6 r.2',
      '5.3 6.1 5.2 3.2 1.4 3.4',
      '2.8 r.4 5.2 6.2',
      '8.3 7.1 6.2 8.2 10.4 8.4',
      '6.3 8.1 6.2 4.2 6.4 5.4',
      '4.3 5.1 6.2 4.2 2.4 4.4',
      '5.2 6.2 7.2 9.2 5.6 r.2',
    ],
    mB: [
      '8.6 6.2 8.4 9.4',
      '9.6 7.2 5.8',
      '7.6 5.2 7.4 8.4',
      '8.6 6.2 3.8',
      '4.2 5.2 6.2 8.2 6.8',
      '5.2 6.2 7.2 9.2 7.8',
      '8.4 5.4 3.4 5.4',
      '1.10 r.6',
    ],
    cel: [
      [3, 1, 2, 2, 4, 4],
      [4, 2, 2, 4, 4],
      [2, 2, 2, 2, 8],
      [6, 2, 4, 4],
    ],
    voz: ['kalimba', 'flauta', 'marimba'],
    contra: 'marimba',
    v: 1,
    perc: ['chocalho', 'aro', 'cajonG'],
    faixa: { marimba: [52, 86], kalimba: [66, 86], violao: [52, 68], baixo: [34, 50], flauta: [66, 86], manto: [52, 68] },
    base(s) {
      const { p, ac } = s;
      if (s.tem('baixo')) {
        if (p === 0) s.n('baixo', ac.r, 0.85);
        if (p === 8) s.n('baixo', ac.q, 0.62);
        if (p === 14 && rnd() < 0.35) s.n('baixo', s.prox.r + (rnd() < 0.5 ? 2 : -1), 0.4);
      }
      if (s.tem('harm')) {
        const i = [0, 3, 6, 8, 11, 14].indexOf(p);
        if (i >= 0) s.n('marimba', ac.v[[0, 2, 1, 3, 1, 2][(i + (s.b & 1)) % 6]], i % 3 ? 0.36 : 0.5);
        if (p === 4 || p === 12) ac.v.slice(1).forEach((m, j) => s.n('violao', m, 0.42, 0, j * 0.012));
      }
      if (s.tem('perc')) {
        if (!(p & 1)) s.n('chocalho', 0, p % 4 === 2 ? 0.9 : 0.5);
        if (p === 0 || (p === 10 && rnd() < 0.4)) s.n('cajonG', 0, p ? 0.4 : 0.62);
        if (p === 4 || p === 12) s.n('aro', 0, 0.5);
      }
      if (s.tem('pad') && p === 0) ac.v.forEach(m => s.n('manto', m, 0.62, 16));
    },
  },
  // cavalgada em lá menor com dominante maior: violão, assobio e tambor
  canion: {
    g: 1.12,
    ton: 69,
    menor: 1,
    esc: [0, 2, 3, 5, 7, 8, 10],
    passos: 16,
    tempo: 4,
    dur: 0.163,
    A: [1, 1, 7, 7, 6, 6, 'V', 'V'],
    B: [4, 1, 7, 3, 4, 1, 'V', 1],
    mA: ['1.2 3.2 5.10 4.1 3.1', '5.4 8.8 r.4', '7.6 5.2 4.8', '2.4 4.8 r.4', '3.6 4.1 3.1 1.8', '8.6 7.2 6.8', '5.10 4.2 2.4', '5.12 r.4'],
    mB: ['8.6 7.2 6.8', '5.6 4.2 3.8', '4.4 5.2 4.2 2.8', '3.4 5.4 7.8', '6.4 8.4 11.8', '10.6 9.2 8.8', '7#.6 8.2 9.8', '8.12 r.4'],
    cel: [
      [6, 2, 8],
      [2, 2, 4, 8],
      [3, 1, 4, 8],
      [4, 4, 6, 2],
    ],
    voz: ['assobio', 'violao', 'flauta'],
    contra: 'violao',
    v: 2,
    oit: { violao: -12 },
    perc: ['tamborG', 'tamborA', 'chocalho', 'aro'],
    faixa: { violao: [45, 76], baixo: [33, 49], assobio: [69, 88], flauta: [69, 88], manto: [52, 68], sino: [57, 70] },
    base(s) {
      const { p, b, ac } = s;
      if (s.tem('baixo')) {
        if (p === 0) s.n('baixo', ac.r, 0.85);
        if (p === 8) s.n('baixo', ac.q, 0.62);
      }
      if (s.tem('harm')) {
        const k = { 4: 0.5, 6: 0.26, 7: 0.3, 12: 0.5, 14: 0.26, 15: 0.3 }[p];
        if (k) (p % 4 ? ac.v.slice(2) : ac.v).forEach((m, i) => s.n('violao', m, k - i * 0.02, 0, i * 0.013));
      } else if (s.tem('ded') && p % 2 === 0) s.n('violao', ac.v[[0, 2, 1, 3, 2, 3, 1, 2][p / 2]], p % 8 ? 0.4 : 0.55);
      if (s.tem('perc')) {
        if (p === 0 || p === 8) s.n('tamborG', 0, p ? 0.42 : 0.62);
        if (p === 6 || p === 7 || p === 14 || p === 15) s.n('tamborA', 0, p & 1 ? 0.34 : 0.2);
        if (p % 4 === 2) s.n('chocalho', 0, 0.7);
        if (p === 4 || p === 12) s.n('aro', 0, 0.36);
      }
      if (p === 0 && b % 4 === 0 && s.tem('pad')) s.n('sino', ac.r + 24, 0.5);
      if (s.tem('pad') && p === 0) ac.v.slice(0, 3).forEach(m => s.n('manto', m, 0.6, 16));
    },
  },
  // valsa em ré lídio: celesta, harpa e vidro, quase sem percussão
  gelo: {
    g: 0.75,
    ton: 74,
    esc: [0, 2, 4, 6, 7, 9, 11],
    passos: 12,
    tempo: 4,
    dur: 0.176,
    A: [1, 1, 2, 2, 6, 3, 2, 1],
    B: [3, 6, 2, 1, 3, 6, 2, 2],
    mA: ['3.6 5.6', '7.8 5.4', '6.6 4.6', '2.8 r.4', '8.4 10.4 8.4', '7.8 5.4', '4.4 6.4 9.4', '8.8 r.4'],
    mB: ['10.4 9.4 7.4', '8.8 6.4', '6.4 8.4 9.4', '7.12', '5.4 7.4 10.4', '10.4 8.4 6.4', '4.4 6.4 9.4', '11.6 r.6'],
    cel: [
      [4, 4, 4],
      [8, 4],
      [4, 2, 2, 4],
      [6, 6],
    ],
    voz: ['celesta', 'flauta', 'harpa'],
    contra: 'sino',
    v: 3,
    oit: { flauta: -12, harpa: -12, sino: -12 },
    perc: ['triangulo', 'chocalho', 'cajonG'],
    faixa: { celesta: [72, 94], harpa: [50, 82], sub: [33, 50], vidro: [54, 72], flauta: [62, 82], sino: [62, 84] },
    base(s) {
      const { p, b, ac } = s;
      if (s.tem('baixo') && p === 0) s.n('sub', ac.r, 0.75, 11);
      if (s.tem('harm') && p % 2 === 0) {
        const o = [ac.r + 12, ac.v[0], ac.v[1], ac.v[2], ac.v[3], ac.v[1] + 12, ac.v[2] + 12],
          i = (b & 1 ? [0, 2, 4, 6, 5, 3] : [0, 1, 2, 3, 4, 5])[p / 2];
        s.n('harpa', o[i], p ? 0.34 : 0.48);
      }
      if (s.tem('perc')) {
        if (p === 0 && b % 2 === 0) s.n('triangulo', 0, 0.6);
        if (p === 4 || p === 8) s.n('chocalho', 0, 0.34);
        if (p === 0) s.n('cajonG', 0, 0.28);
      }
      if (s.tem('pad') && p === 0) ac.v.forEach(m => s.n('vidro', m, 0.75, 12));
    },
  },
  // dança em dó dórico, três contra dois: tambores, troncos, marimba e flauta
  selva: {
    g: 1.25,
    ton: 72,
    menor: 1,
    esc: [0, 2, 3, 5, 7, 9, 10],
    passos: 12,
    tempo: 3,
    dur: 0.196,
    A: [1, 1, 7, 7, 4, 4, 1, 1],
    B: [3, 7, 4, 1, 3, 7, 5, 1],
    mA: [
      '5.2 7.1 8.6 r.3',
      '8.2 7.1 5.3 3.6',
      '4.2 5.1 7.6 r.3',
      '4.2 3.1 2.9',
      '6.3 8.3 6.6',
      '4.2 5.1 6.3 4.6',
      '5.2 4.1 3.3 5.6',
      '1.9 r.3',
    ],
    mB: ['10.3 9.3 7.6', '9.3 7.3 4.6', '8.3 6.3 4.6', '5.3 3.3 5.6', '7.3 8.3 10.6', '11.3 9.3 7.6', '9.3 7.3 5.6', '8.9 r.3'],
    cel: [
      [2, 1, 3, 3, 3],
      [3, 3, 6],
      [2, 1, 2, 1, 6],
      [3, 2, 1, 6],
    ],
    voz: ['flauta', 'marimba', 'kalimba'],
    contra: 'kalimba',
    v: 4,
    oit: { marimba: -12 },
    perc: ['chocalho', 'tamborG', 'tamborA'],
    faixa: { marimba: [50, 78], baixo: [36, 50], flauta: [72, 90], kalimba: [70, 90], tronco: [46, 62], manto: [52, 68] },
    base(s) {
      const { p, b, ac } = s;
      if (s.tem('baixo')) {
        if (p === 0) s.n('baixo', ac.r, 0.85);
        if (p === 5) s.n('baixo', ac.q, 0.45);
        if (p === 9) s.n('baixo', ac.r + 12, 0.55);
      }
      if (s.tem('harm')) {
        if (p % 4 === 0) s.n('marimba', ac.v[(p / 4 + b) % 4], 0.5);
        if (p % 4 === 2) s.n('marimba', ac.v[(p / 2 + 1) % 4], 0.3);
      }
      if (s.tem('perc')) {
        s.n('chocalho', 0, p % 3 ? 0.36 : 0.85);
        const g = { 0: 0.7, 6: 0.36, 9: 0.5 }[p],
          a = { 3: 0.55, 5: 0.3, 8: 0.5, 10: 0.2, 11: 0.38 }[p];
        if (g) s.n('tamborG', 0, g);
        if (a && (a > 0.3 || rnd() < 0.7)) s.n('tamborA', 0, a);
      }
      if (s.tem('ded')) {
        const i = [0, 2, 5, 7, 9].indexOf(p);
        if (i >= 0) s.n('tronco', [ac.r, ac.q, ac.r + 12, ac.q, ac.r][i] + 12, i ? 0.4 : 0.6);
      }
      if (s.tem('pad') && p === 0) ac.v.slice(0, 3).forEach(m => s.n('manto', m, 0.55, 12));
    },
  },
  // giga de porto em mi mixolídio: concertina, harpa e pandeiro de pele
  vento: {
    g: 1.12,
    ton: 64,
    esc: [0, 2, 4, 5, 7, 9, 10],
    passos: 12,
    tempo: 3,
    dur: 0.172,
    A: [1, 1, 7, 4, 1, 6, 7, 1],
    B: [4, 1, 7, 4, 4, 1, 7, 1],
    mA: [
      '1.2 2.1 3.2 5.1 5.3 3.3',
      '5.2 6.1 8.3 5.6',
      '7.3 4.3 2.6',
      '4.2 5.1 6.3 8.6',
      '8.2 7.1 5.2 3.1 5.6',
      '6.2 5.1 3.3 1.6',
      '2.2 3.1 4.3 7.3 6.3',
      '8.9 r.3',
    ],
    mB: ['8.3 6.3 8.3 9.3', '10.6 8.3 5.3', '9.3 7.3 4.6', '6.3 8.3 6.6', '11.3 10.3 8.6', '10.3 8.3 5.6', '4.3 7.3 9.6', '8.9 r.3'],
    cel: [
      [2, 1, 3, 3, 3],
      [3, 3, 2, 1, 3],
      [2, 1, 2, 1, 6],
      [6, 3, 3],
    ],
    voz: ['concertina', 'flauta', 'harpa'],
    contra: 'harpa',
    v: 5,
    oit: { flauta: 12 },
    perc: ['pele', 'triangulo', 'chocalho'],
    faixa: { concertina: [52, 82], harpa: [52, 84], baixo: [34, 50], flauta: [76, 94], manto: [52, 68] },
    base(s) {
      const { p, b, ac } = s;
      if (s.tem('baixo')) {
        if (p === 0) s.n('baixo', ac.r, 0.85);
        if (p === 6) s.n('baixo', ac.q, 0.65);
        if (p === 11 && rnd() < 0.3) s.n('baixo', s.prox.r, 0.35);
      }
      if (s.tem('harm') && p % 3 !== 1) {
        const o = [...ac.v, ac.v[0] + 12];
        s.n('harpa', o[[0, 0, 2, 3, 0, 1, 4, 0, 3, 2, 0, 1][(p + (b & 1) * 3) % 12]], p % 3 ? 0.3 : 0.45);
      }
      if (s.tem('perc')) {
        const k = { 0: 0.7, 3: 0.3, 5: 0.36, 6: 0.55, 8: 0.24, 9: 0.34, 11: 0.4 }[p];
        if (k) s.n('pele', 0, k);
        if (p === 3 || p === 9) s.n('triangulo', 0, 0.5);
        if (p % 3 === 0) s.n('chocalho', 0, 0.45);
      }
      if (s.tem('pad') && p === 0) ac.v.slice(0, 3).forEach(m => s.n(b % 8 > 3 && s.tem('perc') ? 'concertina' : 'manto', m, 0.42, 12));
    },
  },
};

export const melodia = t =>
  t.split(' ').map(x => {
    const [g, d] = x.split('.');
    return { g: g === 'r' ? null : parseInt(g), s: g.endsWith('#') ? 1 : 0, d: +d };
  });
export const grau = (T, g, s = 0) => 12 * Math.floor((g - 1) / 7) + T.esc[(((g - 1) % 7) + 7) % 7] + s;
// acorde em semitons a partir da tônica: terças empilhadas na escala; 'V' é a dominante maior do modo menor
export const acorde = (T, a) => (a === 'V' ? [7, 11, 14, 17] : [0, 2, 4, 6].map(i => grau(T, a + i)));
const janela = (x, lo) => lo + ((((x - lo) % 12) + 12) % 12);

const FORMAS = [
  // [parte, melodia, camadas]
  [
    ['A4', 0, 'pad harm'],
    ['A', 1, 'pad harm baixo'],
    ['B', 1, 'harm baixo perc ded'],
    ['A', 1, 'harm baixo perc ded contra'],
    ['B4', 0, 'pad ded'],
  ],
  [
    ['A', 2, 'harm baixo perc ded'],
    ['B', 1, 'pad harm baixo perc contra'],
    ['A4', 0, 'pad'],
    ['A', 1, 'pad ded baixo'],
    ['B', 1, 'harm baixo perc ded contra'],
  ],
  [
    ['B', 1, 'pad ded baixo'],
    ['A', 2, 'harm baixo perc'],
    ['A', 1, 'pad harm baixo perc contra'],
    ['B4', 0, 'pad harm'],
  ],
  [
    ['A', 1, 'baixo perc ded'],
    ['B', 2, 'pad harm baixo perc'],
    ['A4', 0, 'pad ded'],
    ['B', 1, 'pad harm baixo contra'],
  ],
];
const MODULA = [0, 2, -3, 5, -2, 3];

export class Musica {
  constructor(id, toca) {
    this.id = id;
    this.T = TEMAS[id];
    this.toca = toca; // (inst, midi, quando, força, segundos)
    this.volta = -1;
    this.transp = 0;
    this.i = 0;
    this.sec = null;
    this.t = 0;
    this.tens = 0;
    this.usadas = [];
  }
  // amostras de que o tema precisa: [instrumento, altura ou versão]
  notasUsadas() {
    const o = [];
    for (const [k, [a, b]] of Object.entries(this.T.faixa)) for (let m = Math.round((a - 3) / 3) * 3; m <= b + 5; m += 3) o.push([k, m]);
    for (const k of [...this.T.perc, 'coracao']) for (let i = 0; i < INST[k].n; i++) o.push([k, i]);
    return o;
  }
  _novaVolta() {
    this.volta++;
    // a primeira volta apresenta o tema; as outras embaralham forma, voz e tom sem repetir a anterior
    let f = 0,
      m = 0;
    if (this.volta) {
      do f = Math.floor(rnd(FORMAS.length));
      while (f === this.forma);
      do m = MODULA[Math.floor(rnd(MODULA.length))];
      while (m === this.transp);
    }
    this.forma = f;
    this.transp = m;
    this.roteiro = [...FORMAS[f]];
    this.vozI = this.volta;
  }
  _novaParte() {
    if (!this.roteiro?.length) this._novaVolta();
    const [q, mel, cam] = this.roteiro.shift(),
      T = this.T,
      parte = q[0];
    this.sec = {
      prog: T[parte].slice(0, q[1] ? +q[1] : 8),
      mel: mel === 1 ? T['m' + parte] : null,
      solo: mel === 2,
      cam: cam.split(' '),
      voz: T.voz[(mel ? this.vozI++ : this.vozI) % T.voz.length],
      celula: T.cel[Math.floor(rnd(T.cel.length))],
      g: 5,
    };
    this.b = 0;
    this.p = 0;
  }
  _acorde(a, sexta) {
    const c = acorde(this.T, a),
      t = this.T.ton + this.transp;
    if (sexta && c[3] - c[0] === 11) c[3] = c[0] + 9;
    return {
      r: janela(t + c[0], 36),
      q: janela(t + c[2], 38),
      v: c.map(x => janela(t + x, 53)).sort((x, y) => x - y),
      pc: c.map(x => ((x % 12) + 12) % 12),
    };
  }
  _linha() {
    // eventos de melodia do compasso: escrita (com variações) ou improvisada sobre a célula rítmica da parte
    const s = this.sec,
      T = this.T,
      ev = [];
    let p = 0;
    if (s.mel) {
      const calada = this.volta > 0 && rnd() < 0.08;
      for (const n of melodia(s.mel[this.b])) {
        if (n.g !== null && !calada) {
          if (this.volta && n.d >= 4 && rnd() < 0.2) {
            // bordadura: divide a nota longa com a vizinha de cima ou de baixo
            const v = n.g + (rnd() < 0.5 ? 1 : -1),
              m = Math.max(1, Math.floor(n.d / 4));
            ev.push({ p, g: n.g, s: n.s, d: m }, { p: p + m, g: v, s: 0, d: m }, { p: p + 2 * m, g: n.g, s: n.s, d: n.d - 2 * m });
          } else if (!(this.volta && n.d <= 2 && rnd() < 0.18)) ev.push({ p, g: n.g, s: n.s, d: n.d });
        }
        p += n.d;
      }
    } else if (s.solo) {
      if (this.b % 4 === 3) {
        // fim de frase: nota do acorde e respiro
        s.g = this._perto(s.g);
        ev.push({ p: 0, g: s.g, s: 0, d: Math.floor(T.passos / 2) });
      } else
        for (const d of s.celula) {
          const forte = p % T.tempo === 0;
          s.g = Math.max(1, Math.min(11, s.g + [-2, -1, -1, 1, 1, 2, 3][Math.floor(rnd(7))]));
          if (forte) s.g = this._perto(s.g);
          if (rnd() < 0.86) ev.push({ p, g: s.g, s: 0, d });
          p += d;
        }
    }
    return ev;
  }
  _perto(g) {
    const pc = this.ac.pc;
    for (const k of [0, -1, 1, -2, 2]) if (pc.includes(((grau(this.T, g + k) % 12) + 12) % 12)) return g + k;
    return g;
  }
  avanca(ate) {
    while (this.t < ate) {
      this._passo();
      this.t += this.T.dur * (1 - 0.07 * this.tens);
    }
  }
  _passo() {
    const T = this.T;
    if (!this.sec || this.b >= this.sec.prog.length) this._novaParte();
    const s = this.sec,
      p = this.p,
      quem = this;
    if (p === 0) {
      this.ac = this._acorde(s.prog[this.b]);
      this.prox = this._acorde(s.prog[(this.b + 1) % s.prog.length]);
      this.lin = this._linha();
      // melodia parada na fundamental briga com a sétima maior do acorde: troca por sexta
      if (this.lin.some(e => e.d >= T.tempo * 1.4 && (((grau(T, e.g, e.s) - acorde(T, s.prog[this.b])[0]) % 12) + 12) % 12 === 0))
        this.ac = this._acorde(s.prog[this.b], true);
    }
    const g = T.gingado && p % 4 === 2 ? T.gingado * T.dur * 2 : 0,
      t0 = this.t + g,
      n = (inst, m, v, passos = 0, atraso = 0) => this.toca(inst, m, t0 + atraso + rnd(0.007), v * vari(1, 0.13), passos * T.dur);
    T.base({ p, b: this.b, ac: this.ac, prox: this.prox, n, tem: c => s.cam.includes(c) && !(quem.tens > 0.4 && c === 'pad') });
    for (const e of this.lin)
      if (e.p === p) {
        const m = T.ton + this.transp + grau(T, e.g, e.s) + (T.oit?.[s.voz] || 0);
        if (this.tens < 0.5) n(s.voz, m, p ? 0.72 : 0.85, e.d * 0.94);
        // o contracanto responde nas notas longas, uma terça abaixo dentro do acorde
        if (e.d >= T.passos / 2 && s.cam.includes('contra') && T.contra !== s.voz)
          [0, 1, 2].forEach(k =>
            n(
              T.contra,
              T.ton + this.transp + grau(T, this._perto(e.g - 2 - k * 2)) + (T.oit?.[T.contra] || 0),
              0.34 - k * 0.05,
              2,
              T.dur * T.tempo * (0.5 + k * 0.5),
            ),
          );
      }
    if (this.tens > 0) this._tensao(n);
    if (++this.p >= T.passos) {
      this.p = 0;
      this.b++;
    }
  }
  // camada dos segundos finais: coração no tempo e um pulso grave que se fecha em meio tom
  _tensao(n) {
    const { p, tens: k } = this,
      T = this.T,
      q = T.tempo,
      r = this.ac.r + 12;
    if (p % q === 0) n('coracao', 0, 0.5 + 0.5 * k);
    if (k > 0.5 && p % q === (q === 3 ? 2 : 3)) n('coracao', 0, 0.35 * k);
    if (q !== 4 || p % 2 === 0 || k > 0.6) n('pulso', r + (p % (q * 2) >= q ? 0 : 12), (p % q ? 0.35 : 0.6) * (0.5 + 0.5 * k));
    if (k > 0.5 && p % (q * 2) === q) n('pulso', r + 13, 0.3 * k);
    n('chocalho', 0, (p % q ? 0.4 : 0.8) * k);
  }
}
