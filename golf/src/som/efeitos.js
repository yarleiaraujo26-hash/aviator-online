// Efeitos: cada um descreve como escrever a fita e com que volume tocar.
// n: quantas versões guardar (0 = escreve uma nova a cada toque). min: intervalo mínimo entre dois iguais, em segundos.
// baixa: [quanto da música sobra, por quanto tempo]. eco: envio para a sala. faz(k, o): o.ton é a tônica (MIDI) do tema atual;
// pad: valor de k quando ninguém informa. tom: 1 marca os sons com nota, que acompanham a música.
import { Fita, rnd, vari, hz } from './sintese.js';

const lim = (x, a, b) => Math.max(a, Math.min(b, x));
// materiais das muretas e obstáculos: [frequência base, solta de afinação, parciais, corpo grave, estalo]
export const MATERIAIS = {
  madeira: {
    f: 410,
    p: [
      [1, 1, 0.11],
      [2.57, 0.45, 0.06],
      [4.31, 0.22, 0.035],
      [6.4, 0.1, 0.02],
    ],
    b: 165,
    e: [1500, 0.35],
  },
  pedra: {
    f: 1080,
    p: [
      [1, 0.8, 0.045],
      [1.83, 0.6, 0.034],
      [2.94, 0.45, 0.026],
      [4.1, 0.25, 0.018],
    ],
    b: 205,
    e: [3200, 0.6],
  },
  gelo: {
    f: 1720,
    p: [
      [1, 0.8, 0.17],
      [1.52, 0.5, 0.13],
      [2.63, 0.35, 0.09],
      [3.71, 0.2, 0.06],
    ],
    b: 230,
    e: [4600, 0.4],
  },
  metal: {
    f: 760,
    p: [
      [1, 0.7, 0.55],
      [2.32, 0.55, 0.42],
      [3.87, 0.35, 0.3],
      [5.93, 0.2, 0.2],
    ],
    b: 150,
    e: [3600, 0.4],
  },
};
const sino = [
    [1, 1, 1.1],
    [2.76, 0.32, 0.5],
    [5.4, 0.12, 0.2],
  ],
  tecla = [
    [1, 1, 0.55],
    [3.93, 0.28, 0.16],
    [9.4, 0.07, 0.05],
  ];
const nota = (f, t, m, a, p = tecla) => f.corpo(t, hz(m), a, p, 0.0015);
// sopro de metal suave para as fanfarras: harmônicos cheios com ataque de 25 ms
const metalSopro = (f, t, d, m, a) =>
  f.tom(t, d, hz(m), hz(m), a, { h: [1, 0.7, 0.5, 0.32, 0.2, 0.12, 0.07], at: 0.025, cai: 1.6, vib: 0.004 });

// gente: serra crua de várias gargantas passando por formantes
function vozes(dur, n, f0, f1, form, at) {
  const f = new Fita(dur, 22050),
    d = f.d;
  for (let v = 0; v < n; v++) {
    const m = vari(1, 0.3) * (Math.random() < 0.45 ? 1.7 : 1),
      t0 = rnd(0.18),
      fim = dur * rnd(0.72, 0.98),
      a = rnd(0.5, 1),
      w = rnd(4, 6.5),
      q = rnd(6.28);
    let ph = rnd(1);
    for (let i = Math.round(t0 * 22050); i < Math.min(d.length, fim * 22050); i++) {
      const s = i / 22050 - t0,
        u = s / (fim - t0);
      const hzv =
        m * (u < 0.3 ? f0 + ((f1 - f0) * u) / 0.3 : f1 + (f0 * 0.92 - f1) * ((u - 0.3) / 0.7)) * (1 + 0.012 * Math.sin(w * s * 6.28 + q));
      ph += hzv / 22050;
      ph -= Math.floor(ph);
      d[i] += (ph * 2 - 1) * a * Math.min(1, s / at) * Math.min(1, (1 - u) * 2.2);
    }
  }
  const o = new Fita(dur, 22050);
  for (const [hzf, q, g] of form) {
    const c = new Fita(dur, 22050);
    c.d.set(d);
    o.soma(c.filtra('b', hzf, q), 0, g);
  }
  return o.filtra('h', 260).pronta(1);
}
function palmas(dur, gente, sobe) {
  const f = new Fita(dur, 22050);
  for (let p = 0; p < gente; p++) {
    const ritmo = rnd(0.2, 0.3),
      tom = rnd(850, 2100),
      a = rnd(0.3, 1),
      fim = dur * rnd(0.6, 0.97);
    for (let t = rnd(0.05, 0.05 + sobe); t < fim; t += vari(ritmo, 0.14))
      f.ruido(t, 0.03, a * Math.min(1, (dur - t) / (dur * 0.5)), { f0: vari(tom, 0.08), q: 1.6, cai: 7 });
  }
  return f.pronta(1);
}

export const S = {
  hit: {
    n: 0,
    eco: 0.1,
    min: 0.03,
    g: k => 0.36 + 0.7 * k,
    faz: k => {
      const f = new Fita(0.4),
        b = vari(1240 + 380 * k, 0.04);
      f.corpo(
        0,
        b,
        0.5,
        [
          [1, 1, 0.07 + 0.04 * k],
          [1.94, 0.35 + 0.5 * k, 0.045],
          [3.4, 0.1 + 0.5 * k, 0.03],
        ],
        0.02,
      );
      f.tom(0, 0.12, vari(230 + 60 * k, 0.05), 85, 0.35 + 0.55 * k, { at: 0.001, cai: 5 });
      f.ruido(0, 0.02, 0.5 + 0.7 * k, { f0: 3800, q: 0.8, cai: 7 });
      if (k > 0.35) f.ruido(0.015, 0.3, 0.5 * (k - 0.3), { f0: 480, f1: 1900, q: 1.1, env: u => Math.sin(Math.PI * Math.sqrt(u)) ** 2 });
      return f;
    },
  },
  wall: {
    n: 0,
    eco: 0.16,
    min: 0.045,
    g: (k, o) => lim(Math.pow(k / 11, 0.8), 0.04, 1) * (o.mat === 'pedra' ? 0.9 : 0.72),
    faz: (k, o) => {
      const m = MATERIAIS[o.mat] || MATERIAIS.madeira,
        v = lim(k / 11, 0.05, 1),
        f = new Fita(m.p[0][2] * 1.2 + 0.1);
      m.p.forEach(([r, a, t], i) => f.modo(0, vari(m.f * r, 0.045), a * vari(1, 0.35) * Math.pow(v, i * 0.4), t * vari(1, 0.15)));
      f.tom(0, 0.09, vari(m.b * 1.25, 0.06), m.b * 0.7, 0.5, { at: 0.001 });
      // a própria bola estala um pouco, em qualquer material
      f.modo(0, vari(2350, 0.05), 0.22 * v, 0.03);
      return f.ruido(0, 0.022, m.e[1] * (0.4 + v), { f0: vari(m.e[0], 0.1), q: 0.8, cai: 6 });
    },
  },
  bumper: {
    n: 5,
    eco: 0.18,
    min: 0.06,
    g: () => 0.5,
    faz: () => {
      const f = new Fita(0.5),
        b = vari(300, 0.06);
      f.tom(0, 0.34, b, b * 1.75, 0.8, { h: [1, 0.45, 0.2], at: 0.002, cai: 4, curva: 0.45, vib: 0.05, vibHz: 19 });
      f.corpo(0.004, b * 4.2, 0.22, sino, 0.02);
      return f.ruido(0, 0.03, 0.5, { f0: 1400, q: 0.8 });
    },
  },
  land: {
    n: 0,
    eco: 0.1,
    min: 0.08,
    g: k => lim(k * 0.095, 0.06, 0.7),
    faz: (k, o) => {
      const f = new Fita(0.35),
        p = o.piso;
      f.tom(0, 0.14, vari(p === 'madeira' ? 190 : 150, 0.08), 62, 0.9, { at: 0.002, cai: 5 });
      if (p === 'areia') f.ruido(0, 0.2, 0.9, { f0: 1600, f1: 600, q: 0.6, cai: 5 });
      else if (p === 'gelo') f.corpo(0, 1500, 0.4, MATERIAIS.gelo.p, 0.05);
      else if (p === 'madeira') f.corpo(0, 340, 0.8, MATERIAIS.madeira.p, 0.05);
      else f.ruido(0, 0.09, 0.6, { f0: 900, f1: 400, q: 0.6, cai: 5 });
      return f;
    },
  },
  // bola quicando dentro do copo
  copo: {
    n: 5,
    eco: 0.12,
    min: 0.05,
    g: () => 0.8,
    faz: () => {
      const f = new Fita(0.62);
      let t = 0,
        d = vari(0.085, 0.2),
        a = 1;
      for (let i = 0; i < 6; i++) {
        f.corpo(
          t,
          vari(560, 0.05),
          a,
          [
            [1, 1, 0.07],
            [1.71, 0.6, 0.05],
            [2.9, 0.4, 0.03],
            [0.42, 0.7, 0.06],
          ],
          0.05,
        ).ruido(t, 0.012, a * 0.5, { f0: 2600, q: 0.8 });
        t += d;
        d *= rnd(0.62, 0.78);
        a *= rnd(0.5, 0.68);
      }
      return f;
    },
  },
  holed: {
    tom: 1,
    n: 3,
    eco: 0.3,
    baixa: [0.45, 1.3],
    g: () => 0.4,
    faz: (k, o, i) => {
      const f = new Fita(1.7),
        fr = [
          [0, 4, 7, 12],
          [0, 7, 4, 12],
          [7, 4, 7, 12],
        ][i % 3];
      fr.forEach((s, j) => {
        nota(f, 0.24 + j * 0.095, o.ton + s, 0.7);
        nota(f, 0.24 + j * 0.095, o.ton + s + 12, 0.25, sino);
      });
      return f;
    },
  },
  ace: {
    tom: 1,
    n: 2,
    eco: 0.35,
    baixa: [0.22, 3],
    g: () => 0.55,
    faz: (k, o) => {
      const f = new Fita(3.2);
      // arpejo que sobe e se abre num acorde com nona
      [0, 4, 7, 9, 12, 16, 19, 24].forEach((s, j) => {
        nota(f, 0.22 + j * 0.075, o.ton + s, 0.45);
        nota(f, 0.22 + j * 0.075, o.ton + s + 12, 0.16, sino);
      });
      [0, 7, 12, 16, 19, 26].forEach((s, j) => metalSopro(f, 0.86 + j * 0.012, 1.7, o.ton + s - 12, 0.2));
      for (let j = 0; j < 16; j++) nota(f, 0.95 + rnd(1.3), o.ton + [12, 16, 19, 24, 28][j % 5] + 12, rnd(0.05, 0.13), sino);
      return f;
    },
  },
  oob: {
    n: 3,
    eco: 0.2,
    baixa: [0.6, 0.6],
    g: () => 0.5,
    faz: () => {
      const f = new Fita(0.9);
      f.tom(0, 0.42, vari(520, 0.05), 120, 0.55, { h: [1, 0.25], at: 0.01, cai: 1.6, vib: 0.03, vibHz: 9 });
      f.ruido(0.02, 0.4, 0.4, { f0: 1700, f1: 350, q: 0.9, cai: 2 });
      f.tom(0.4, 0.2, 130, 48, 0.9, { at: 0.002 });
      return f.ruido(0.4, 0.16, 0.6, { f0: 700, f1: 260, q: 0.6 });
    },
  },
  agua: {
    n: 3,
    eco: 0.22,
    baixa: [0.6, 0.6],
    g: () => 0.55,
    faz: () => {
      const f = new Fita(1.15);
      f.tom(0, 0.12, 240, 70, 0.7, { at: 0.002 });
      f.ruido(0, 0.5, 0.9, { f0: 900, f1: 3400, q: 0.6, at: 0.006, cai: 6 });
      f.ruido(0.09, 0.65, 0.45, { f0: 3200, f1: 1200, q: 0.7, at: 0.05, cai: 4.5 });
      let t = 0.16;
      for (let i = 0; i < 9; i++) {
        const b = rnd(320, 950);
        f.tom(t, rnd(0.04, 0.09), b, b * rnd(1.5, 2.1), 0.4 * (1 - i / 11), { at: 0.006, cai: 2.5 });
        t += rnd(0.03, 0.12);
      }
      return f;
    },
  },
  boost: {
    n: 3,
    eco: 0.12,
    min: 0.2,
    g: () => 0.42,
    faz: () => {
      const f = new Fita(0.6),
        b = vari(170, 0.05);
      f.ruido(0, 0.5, 0.75, { f0: 500, f1: 4200, q: 1.3, at: 0.02, cai: 2.6 });
      return f.tom(0, 0.42, b, b * 4, 0.5, { h: [1, 0.6, 0.4, 0.25, 0.15], at: 0.012, cai: 2.4, curva: 0.7 });
    },
  },
  spring: {
    n: 4,
    eco: 0.16,
    min: 0.1,
    g: () => 0.52,
    faz: () => {
      const f = new Fita(0.75),
        b = vari(150, 0.06);
      f.tom(0, 0.5, b, b * 4.2, 0.85, { h: [1, 0.35, 0.18], at: 0.002, cai: 3.2, curva: 0.55, vib: 0.09, vibHz: 24 });
      f.corpo(0, b * 5.3, 0.25, MATERIAIS.metal.p, 0.03);
      return f.tom(0, 0.1, 190, 70, 0.8, { at: 0.001 });
    },
  },
  teleIn: {
    n: 3,
    eco: 0.3,
    g: () => 0.27,
    faz: () => {
      const f = new Fita(0.6),
        b = vari(880, 0.04);
      f.tom(0, 0.5, b, b * 0.2, 0.7, { h: [1, 0, 0.3], at: 0.01, cai: 1.8, vib: 0.07, vibHz: 17 });
      return f.ruido(0, 0.5, 0.5, { f0: 2400, f1: 260, q: 3, at: 0.02, cai: 1.6 });
    },
  },
  teleOut: {
    n: 3,
    eco: 0.3,
    g: () => 0.38,
    faz: () => {
      const f = new Fita(0.55),
        b = vari(190, 0.04);
      f.ruido(0, 0.22, 0.4, { f0: 300, f1: 2400, q: 3, at: 0.02, cai: 1 });
      f.tom(0, 0.24, b, b * 5, 0.6, { h: [1, 0, 0.25], at: 0.01, cai: 1 });
      // estalo de rolha ao sair do tubo
      f.tom(0.2, 0.09, 420, 1300, 0.9, { at: 0.002, cai: 5 });
      return f.ruido(0.2, 0.03, 0.4, { f0: 2200, q: 0.8 });
    },
  },
  looping: {
    tom: 1,
    n: 3,
    eco: 0.2,
    min: 0.8,
    g: k => 0.18 + 0.14 * lim(k, 0, 1),
    faz: (k, o) => {
      const f = new Fita(1),
        e = u => Math.sin(Math.PI * u) ** 1.5;
      f.ruido(0, 0.95, 0.9, { f0: vari(420, 0.1), f1: 1500, q: 1.6, env: e });
      f.tom(0.02, 0.85, 110, 260, 0.4, { h: [1, 0.5, 0.3], at: 0.25, cai: 1.4 });
      [0, 4, 7, 12].forEach((s, j) => nota(f, 0.12 + j * 0.13, o.ton + 12 + s, 0.1, sino));
      return f;
    },
  },
  // peça móvel cortando o ar
  swoosh: {
    n: 4,
    eco: 0.12,
    min: 0.25,
    g: k => 0.32 * k,
    faz: () => {
      const f = new Fita(0.5),
        a = vari(260, 0.15);
      f.ruido(0, 0.24, 1, { f0: a, f1: a * 3.2, q: 1.3, env: u => u * u });
      return f.ruido(0.24, 0.24, 1, { f0: a * 3.2, f1: a, q: 1.3, env: u => (1 - u) ** 2 });
    },
  },
  sand: {
    n: 4,
    eco: 0.05,
    min: 0.3,
    g: k => 0.16 + 0.05 * Math.min(6, k),
    faz: () => {
      const f = new Fita(0.45);
      f.ruido(0, 0.4, 0.8, { f0: 1500, f1: 500, q: 0.6, at: 0.004, cai: 4 });
      for (let i = 0; i < 26; i++) f.ruido(rnd(0.36) ** 1.3, 0.012, rnd(0.2, 0.7), { f0: rnd(1800, 5200), q: 1.5 });
      return f;
    },
  },
  // raspou na borda do copo e escapou; k = velocidade
  lip: {
    n: 0,
    eco: 0.14,
    min: 0.15,
    g: k => lim(0.3 + k * 0.05, 0.3, 0.7),
    faz: k => {
      const f = new Fita(0.4);
      let t = 0;
      for (let i = 0; i < 3; i++) {
        f.corpo(
          t,
          vari(1480, 0.05),
          1 - i * 0.28,
          [
            [1, 1, 0.09],
            [1.71, 0.5, 0.06],
            [0.38, 0.6, 0.06],
          ],
          0.03,
        ).ruido(t, 0.01, 0.5, { f0: 4200, q: 0.9 });
        t += rnd(0.022, 0.05);
      }
      return f.ruido(0.03, 0.24, 0.25, { f0: 900, f1: 1500 + 90 * Math.min(k, 12), q: 1.2, env: u => Math.sin(Math.PI * u) });
    },
  },
  // moeda apanhada na pista; k = quantas já foram, e cada uma sobe um degrau
  moeda: {
    tom: 1,
    n: 1,
    eco: 0.2,
    min: 0.03,
    chave: k => (Math.max(1, Math.round(k)) - 1) % 6,
    g: () => 0.34,
    faz: (k, o) => {
      const m = o.ton + 24 + [0, 2, 4, 7, 9, 12][(Math.max(1, Math.round(k)) - 1) % 6],
        f = new Fita(0.7);
      f.corpo(0, hz(m), 0.6, sino).corpo(0.06, hz(m + 7), 0.8, sino);
      return f.corpo(0.06, hz(m + 7) * 1.51, 0.25, [[1, 1, 0.2]]).ruido(0, 0.006, 0.3, { f0: 6500, q: 1 });
    },
  },
  button: {
    tom: 1,
    n: 2,
    eco: 0.22,
    g: () => 0.5,
    faz: (k, o) => {
      const f = new Fita(0.9);
      f.corpo(0, 620, 0.8, MATERIAIS.madeira.p, 0.02).tom(0, 0.09, 200, 90, 0.7, { at: 0.001 });
      f.corpo(
        0.085,
        1500,
        0.4,
        MATERIAIS.metal.p.map(([a, b, c]) => [a, b, c * 0.25]),
        0.02,
      );
      [7, 12].forEach((n, j) => nota(f, 0.13 + j * 0.09, o.ton + n, 0.55));
      return f;
    },
  },
  // a bola entrou no canhão: trinco e pavio
  pavio: {
    n: 2,
    eco: 0.1,
    g: () => 0.36,
    faz: () => {
      const f = new Fita(1.05);
      f.corpo(
        0,
        420,
        0.9,
        MATERIAIS.metal.p.map(([a, b, c]) => [a, b, c * 0.5]),
        0.03,
      ).tom(0, 0.1, 150, 80, 0.7, { at: 0.001 });
      f.ruido(0.12, 0.88, 0.35, { f0: 5200, f1: 7600, q: 0.8, env: u => 0.3 + 0.7 * u });
      for (let i = 0; i < 24; i++) f.ruido(0.14 + rnd(0.84), 0.01, rnd(0.2, 0.8), { f0: rnd(3000, 8000), q: 1.4 });
      return f;
    },
  },
  cannon: {
    n: 3,
    eco: 0.32,
    baixa: [0.6, 0.5],
    g: () => 0.85,
    faz: () => {
      const f = new Fita(1.1);
      f.tom(0, 0.5, vari(170, 0.06), 38, 1.2, { h: [1, 0.35, 0.15], at: 0.001, cai: 4, curva: 0.4 });
      f.ruido(0, 0.4, 1, { f0: 2600, f1: 240, q: 0.6, tipo: 'l', cai: 5 });
      f.ruido(0, 0.02, 0.8, { f0: 3800, q: 0.7 });
      return f.ruido(0.05, 0.8, 0.22, { f0: 700, f1: 200, q: 0.8, at: 0.05, cai: 3.5 });
    },
  },
  // gelo fino partindo, e a água por baixo
  quebra: {
    n: 3,
    eco: 0.3,
    baixa: [0.6, 0.6],
    g: () => 0.6,
    faz: () => {
      const f = new Fita(1.4);
      f.ruido(0, 0.05, 1, { f0: 3600, q: 0.7 }).tom(0, 0.14, 260, 70, 0.7, { at: 0.001 });
      for (let i = 0; i < 26; i++)
        f.corpo(rnd(0.5) ** 1.6 * 0.9, rnd(1500, 5200), rnd(0.08, 0.5), [
          [1, 1, rnd(0.04, 0.16)],
          [1.52, 0.5, 0.05],
        ]);
      return f.soma(S.agua.faz(), 0.22, 0.7);
    },
  },
  // peça pesada começando a se mover: madeira e corrente
  engrenagem: {
    n: 3,
    eco: 0.18,
    min: 0.12,
    g: k => 0.3 * k,
    faz: () => {
      const f = new Fita(0.75);
      f.ruido(0, 0.62, 0.45, { f0: 240, f1: 380, q: 1.6, env: u => Math.sin(Math.PI * Math.sqrt(u)) });
      for (let t = 0.02; t < 0.56; t += vari(0.062, 0.12))
        f.corpo(t, vari(540, 0.06), rnd(0.25, 0.5), MATERIAIS.madeira.p).corpo(t + 0.012, vari(1650, 0.08), 0.12, [[1, 1, 0.05]]);
      return f;
    },
  },
  // peça pesada chegando ao fim do curso
  encaixe: {
    n: 4,
    eco: 0.2,
    min: 0.1,
    g: k => 0.42 * k,
    faz: () => {
      const f = new Fita(0.4);
      f.tom(0, 0.2, vari(125, 0.06), 55, 1, { at: 0.002 }).corpo(0, vari(290, 0.05), 0.6, MATERIAIS.madeira.p, 0.03);
      return f.ruido(0, 0.04, 0.4, { f0: 900, q: 0.7 });
    },
  },
  // placa que some (k = 0) ou volta (k = 1)
  pisca: {
    n: 2,
    eco: 0.2,
    min: 0.08,
    chave: k => k,
    g: () => 0.16,
    faz: k => new Fita(0.25).tom(0, 0.2, k ? 420 : 760, k ? 760 : 420, 1, { h: [1, 0, 0.2], at: 0.01, cai: 2.5 }),
  },
  // cada item de uma lista aparecendo na tela
  revela: {
    n: 6,
    ui: 1,
    min: 0.03,
    g: () => 0.16,
    faz: () =>
      new Fita(0.14)
        .corpo(
          0,
          vari(860, 0.05),
          0.8,
          tecla.map(([a, b, c]) => [a, b, c * 0.2]),
        )
        .ruido(0, 0.02, 0.25, { f0: 3200, q: 0.9 }),
  },
  click: {
    n: 6,
    ui: 1,
    min: 0.03,
    g: () => 0.26,
    faz: () => {
      const f = new Fita(0.12);
      f.corpo(
        0,
        vari(1180, 0.03),
        0.8,
        [
          [1, 1, 0.05],
          [2.4, 0.4, 0.025],
        ],
        0.02,
      );
      return f.tom(0, 0.05, 520, 760, 0.5, { at: 0.002 });
    },
  },
  hover: {
    n: 4,
    ui: 1,
    min: 0.05,
    g: () => 0.07,
    faz: () => new Fita(0.06).corpo(0, vari(1900, 0.04), 1, [[1, 1, 0.03]]),
  },
  // k = segundos que faltam: mais agudo e mais forte perto do zero
  tick: {
    tom: 1,
    n: 1,
    ui: 1,
    pad: 11,
    min: 0.2,
    chave: k => (k > 0 ? Math.round(lim(k, 1, 11)) : 11),
    g: k => 0.2 + 0.022 * (11 - lim(k, 1, 11)),
    faz: (k, o) => {
      const f = new Fita(0.4),
        c = Math.round(lim(k, 1, 11)),
        b = c & 1 ? 1650 : 2050;
      f.corpo(0, b, 0.7, [
        [1, 1, 0.05],
        [1.62, 0.5, 0.03],
        [0.5, 0.5, 0.05],
      ]);
      if (c <= 5) nota(f, 0, o.ton + 12 + (5 - c), 0.5);
      return f;
    },
  },
  // k = 3, 2, 1
  beep: {
    tom: 1,
    n: 1,
    ui: 1,
    eco: 0.2,
    baixa: [0.6, 0.7],
    chave: k => k,
    g: () => 0.36,
    faz: (k, o) => {
      const f = new Fita(0.7),
        n = o.ton + ({ 3: 0, 2: 2, 1: 4 }[k] ?? 0);
      nota(f, 0, n, 0.8);
      nota(f, 0, n - 12, 0.4);
      return f.tom(0, 0.12, 150, 70, 0.5, { at: 0.002 });
    },
  },
  go: {
    tom: 1,
    n: 2,
    ui: 1,
    eco: 0.3,
    baixa: [0.5, 0.9],
    g: () => 0.45,
    faz: (k, o) => {
      const f = new Fita(1.1);
      [7, 12, 16, 19].forEach(s => {
        nota(f, 0, o.ton + s, 0.45);
        metalSopro(f, 0, 0.55, o.ton + s - 12, 0.17);
      });
      return f.ruido(0, 0.35, 0.25, { f0: 5200, q: 0.7, tipo: 'h', cai: 5 });
    },
  },
  coin: {
    tom: 1,
    n: 5,
    ui: 1,
    eco: 0.15,
    min: 0.05,
    g: () => 0.3,
    faz: (k, o, i) => {
      const f = new Fita(0.8),
        q = 2 + (i % 3);
      for (let j = 0; j < q; j++)
        f.corpo(j * vari(0.075, 0.15), vari(hz(o.ton + 31 + [0, 5, 7, 12][j]), 0.004), 0.8 - j * 0.1, [
          [1, 1, 0.42],
          [1.51, 0.4, 0.26],
          [2.74, 0.28, 0.14],
        ]).ruido(j * 0.075, 0.008, 0.4, { f0: 6200, q: 1 });
      return f;
    },
  },
  chest: {
    tom: 1,
    n: 2,
    ui: 1,
    eco: 0.3,
    baixa: [0.3, 2.2],
    g: () => 0.5,
    faz: (k, o) => {
      const f = new Fita(2.6);
      // trinco, dobradiça rangendo e a luz saindo
      f.corpo(
        0,
        900,
        0.7,
        MATERIAIS.metal.p.map(([a, b, c]) => [a, b, c * 0.3]),
        0.03,
      ).corpo(0.07, 260, 0.8, MATERIAIS.madeira.p, 0.03);
      let t = 0.12;
      for (let i = 0; i < 13; i++) {
        f.corpo(t, 480 + i * 26, 0.16, MATERIAIS.madeira.p, 0.03);
        t += 0.026 - i * 0.0011;
      }
      f.ruido(0.32, 1.2, 0.2, { f0: 1400, f1: 7000, q: 1.2, env: u => Math.sin(Math.PI * u) });
      [0, 4, 7, 11, 12, 16, 19, 24].forEach((s, j) => nota(f, 0.4 + j * 0.06, o.ton + s, 0.34, sino));
      [0, 7, 16, 21].forEach(s => metalSopro(f, 0.86, 1.5, o.ton + s - 12, 0.13));
      return f;
    },
  },
  // k = raridade de 0 a 3
  carta: {
    tom: 1,
    n: 2,
    ui: 1,
    eco: 0.2,
    chave: k => lim(Math.round(k), 0, 3),
    g: k => 0.24 + 0.05 * lim(k, 0, 3),
    faz: (k, o) => {
      const c = lim(Math.round(k), 0, 3),
        f = new Fita(0.35 + c * 0.35);
      f.ruido(0, 0.09, 0.8, { f0: 1500, f1: 5200, q: 0.9, at: 0.004, cai: 3 }).ruido(0.085, 0.018, 0.9, { f0: 2400, q: 0.7 });
      for (let j = 0; j <= c; j++) nota(f, 0.09 + j * 0.06, o.ton + 12 + [0, 4, 7, 12][j], 0.5, c ? sino : tecla);
      return f;
    },
  },
  up: {
    tom: 1,
    n: 2,
    ui: 1,
    eco: 0.3,
    baixa: [0.4, 1.3],
    g: () => 0.46,
    faz: (k, o) => {
      const f = new Fita(1.7);
      f.corpo(0, 980, 0.6, MATERIAIS.metal.p, 0.02).tom(0, 0.12, 190, 70, 0.7, { at: 0.001 });
      [0, 4, 7, 12, 16].forEach((s, j) => nota(f, 0.16 + j * 0.07, o.ton + s, 0.5));
      [0, 7, 12, 16].forEach(s => metalSopro(f, 0.5, 0.95, o.ton + s - 12, 0.16));
      return f;
    },
  },
  win: {
    tom: 1,
    n: 2,
    ui: 1,
    eco: 0.35,
    baixa: [0.12, 4],
    g: () => 0.62,
    faz: (k, o) => {
      const f = new Fita(4);
      // I  I  I  IV  V  I: chamada curta e acorde final aberto
      const b = 0.15;
      [
        [0, 1, 7],
        [1, 1, 7],
        [2, 1, 7],
        [3, 3, 12],
        [6, 3, 9],
        [9, 3, 14],
        [12, 10, 16],
      ].forEach(([p, d, s]) => {
        metalSopro(f, p * b, d * b * 0.95 + 0.06, o.ton + s, 0.34);
        nota(f, p * b, o.ton + s + 12, 0.2);
      });
      [
        [0, 3, [0, 4]],
        [3, 3, [5, 9]],
        [6, 3, [2, 5]],
        [9, 3, [7, 11]],
        [12, 11, [0, 4, 7, 12]],
      ].forEach(([p, d, ac]) => {
        ac.forEach(s => metalSopro(f, p * b, d * b, o.ton + s - 12, 0.2));
        f.tom(p * b, 0.4, hz(o.ton + ac[0] - 24), hz(o.ton + ac[0] - 24), 0.5, { h: [1, 0.4], cai: 3 });
      });
      for (let i = 0; i < 6; i++) f.tom(1.5 + i * 0.045, 0.12, 170, 80, 0.12 + i * 0.05, { at: 0.001 });
      f.ruido(1.8, 1.6, 0.4, { f0: 5600, q: 0.6, tipo: 'h', cai: 5 });
      for (let i = 0; i < 14; i++) nota(f, 1.9 + rnd(1.2), o.ton + [12, 16, 19, 24][i % 4] + 12, rnd(0.04, 0.12), sino);
      return f;
    },
  },
  lose: {
    tom: 1,
    n: 2,
    ui: 1,
    eco: 0.35,
    baixa: [0.3, 2.2],
    g: () => 0.42,
    // desce com leveza e termina na sexta: triste, sem castigar
    faz: (k, o, i) => {
      const f = new Fita(2.3);
      (i % 2 ? [7, 4, 2, -3] : [7, 5, 4, -3]).forEach((s, j) => {
        nota(f, j * 0.23, o.ton + s, 0.7);
        nota(f, j * 0.23, o.ton + s - 12, 0.3);
      });
      [-3, 0, 4].forEach(s => metalSopro(f, 0.7, 1.4, o.ton + s - 12, 0.11));
      return f;
    },
  },
  deny: {
    n: 2,
    ui: 1,
    min: 0.12,
    g: () => 0.3,
    faz: () => {
      const f = new Fita(0.3);
      for (const t of [0, 0.1]) f.tom(t, 0.09, 185, 150, 0.7, { h: [1, 0.5, 0.35, 0.2], at: 0.003, cai: 3 });
      return f;
    },
  },
  // k: 0,3 aplauso curto; 0,6 aplauso com gritos; 1 festa
  plateia: {
    n: 2,
    eco: 0.25,
    min: 0.8,
    chave: k => (k > 0.85 ? 3 : k > 0.45 ? 2 : 1),
    baixa: [0.5, 1.6],
    g: k => 0.22 + 0.25 * lim(k, 0, 1),
    faz: k => {
      const q = k > 0.85 ? 3 : k > 0.45 ? 2 : 1,
        dur = [0, 1.7, 2.5, 3.8][q],
        f = new Fita(dur, 22050);
      f.soma(palmas(dur, [0, 7, 14, 26][q], 0.5), 0, 0.8);
      if (q > 1)
        f.soma(
          vozes(
            dur * 0.62,
            q * 6,
            230,
            330,
            [
              [640, 4, 1],
              [1750, 6, 0.6],
              [2600, 7, 0.3],
            ],
            0.09,
          ),
          0.03,
          0.75,
        );
      if (q > 2) for (const t of [0.5, 1.2]) f.tom(t + rnd(0.2), 0.45, 1900, 2700, 0.13, { at: 0.03, cai: 0.8, curva: 0.5 });
      return f;
    },
  },
  // passou raspando
  quase: {
    n: 3,
    eco: 0.25,
    min: 2,
    g: () => 0.24,
    faz: () =>
      vozes(
        1.15,
        9,
        250,
        185,
        [
          [430, 4, 1],
          [820, 5, 0.6],
          [2400, 7, 0.1],
        ],
        0.12,
      ),
  },
};
