// Ambiente: camadas contínuas em laço (vento, água, insetos) e acontecimentos soltos (pássaros, estalos, sinos).
import { Fita, rnd, vari, hz } from './sintese.js';

const R = 22050,
  T = 7.5;
// laço estéreo: dois lados diferentes com a mesma receita
const laco = (faz, pico) =>
  [0, 1].map(
    c =>
      faz(new Fita(T + 0.6, R), c)
        .laco(0.6)
        .pronta(pico).d,
  );
// ondas lentas que fecham um número inteiro de ciclos dentro do laço
const onda =
  (n, fase = 0) =>
  (u, s) =>
    0.5 + 0.5 * Math.sin((2 * Math.PI * n * s) / T + fase);

const vento = (f0, q, n) => (f, c) => {
  const a = onda(n, c * 0.9),
    b = onda(n + 2, 2 + c);
  f.ruido(0, T + 0.6, 1, { f0, q, tipo: 'l', env: (u, s) => 0.35 + 0.5 * a(u, s) + 0.15 * b(u, s) });
  return f.ruido(0, T + 0.6, 0.35, { f0: f0 * 2.4, q: 2.2, env: (u, s) => a(u, s) ** 2 });
};
const agua = f => {
  f.ruido(0, T + 0.6, 0.4, { f0: 950, q: 0.5, env: () => 1 }).ruido(0, T + 0.6, 0.12, { f0: 3600, q: 0.6, env: () => 1 });
  for (let t = 0; t < T + 0.5; t += rnd(0.012, 0.07)) {
    const b = rnd(380, 1500);
    f.tom(t, rnd(0.02, 0.07), b, b * rnd(1.15, 1.7), rnd(0.05, 0.3), { at: 0.005, cai: 3 });
  }
  return f;
};
const mar = (f, c) => {
  // três ondas de tamanhos diferentes por laço
  const w = (s, p, l) => {
    const x = (((s - p) % T) + T) % T;
    return x < l * 0.35 ? (x / (l * 0.35)) ** 2 : x < l ? (1 - (x - l * 0.35) / (l * 0.65)) ** 1.5 : 0;
  };
  const e = (u, s) => 0.12 + 0.8 * w(s, 0.4 + c * 0.25, 4) + 0.5 * w(s, 4.1 - c * 0.2, 3.2);
  return f
    .ruido(0, T + 0.6, 1, { f0: 620, q: 0.5, tipo: 'l', env: e })
    .ruido(0, T + 0.6, 0.3, { f0: 2600, q: 0.5, env: (u, s) => e(u, s - 0.25) ** 2 });
};
const grilos = (f, c) => {
  for (const [hzf, ciclos, a] of [
    [4150 + c * 90, 9, 0.5],
    [4720 - c * 60, 13, 0.35],
  ])
    for (let i = 0; i < ciclos; i++)
      for (let j = 0; j < 4; j++) f.tom((i * T) / ciclos + j * 0.034 + c * 0.05, 0.026, hzf, hzf * 0.985, a, { at: 0.006, cai: 1.5 });
  return f;
};
const cigarra = (f, c) =>
  f.ruido(0, T + 0.6, 1, {
    f0: 5200 + c * 300,
    q: 6,
    env: (u, s) => (0.55 + 0.45 * Math.sin(2 * Math.PI * 46 * s)) * (0.25 + 0.75 * onda(1, c)(u, s)),
  });

// ---- acontecimentos soltos
const passaro = () => {
  const tipo = Math.floor(rnd(4)),
    f = new Fita(1.6),
    b = rnd(2300, 3700);
  if (tipo === 0) {
    const n = 3 + Math.floor(rnd(4));
    for (let i = 0, t = 0; i < n; i++, t += rnd(0.11, 0.2))
      f.tom(t, rnd(0.05, 0.11), b * rnd(0.85, 1.1), b * rnd(1.05, 1.45), 0.8, { at: 0.012, cai: 1.5 });
  } else if (tipo === 1) {
    for (let i = 0; i < 15; i++)
      f.tom(i * 0.062, 0.045, b * 1.15 * (1 - i * 0.012), b * (1 - i * 0.012), 0.75 * Math.sin((Math.PI * (i + 1)) / 17), {
        at: 0.008,
        cai: 1.5,
      });
  } else if (tipo === 2) {
    [
      [0, 0.22, 1, 1.12],
      [0.27, 0.1, 1.3, 1.22],
      [0.41, 0.3, 1.12, 0.92],
    ].forEach(([t, d, p, q]) => f.tom(t, d, b * 0.75 * p, b * 0.75 * q, 0.8, { h: [1, 0.12], at: 0.02, cai: 1 }));
  } else for (let i = 0; i < 2; i++) f.tom(i * 0.42, 0.26, i ? 540 : 660, i ? 520 : 640, 0.8, { h: [1, 0.1], at: 0.05, cai: 0.8 });
  return f;
};
const picaPau = () => {
  const f = new Fita(1);
  for (let i = 0, t = 0; i < 11; i++, t += 0.052 + i * 0.001)
    f.corpo(
      t,
      720,
      0.9 - i * 0.05,
      [
        [1, 1, 0.04],
        [2.3, 0.5, 0.025],
      ],
      0.02,
    );
  return f;
};
const gaviao = () => new Fita(1.5).tom(0, 1.3, 2750, 1750, 0.8, { h: [1, 0.4, 0.2], at: 0.05, cai: 1.3, vib: 0.012, vibHz: 27 });
const pedrinhas = () => {
  const f = new Fita(1.4);
  for (let i = 0, t = 0; i < 9; i++, t += rnd(0.06, 0.19))
    f.corpo(t, rnd(900, 2100), rnd(0.2, 1) * (1 - i / 11), [
      [1, 1, 0.03],
      [1.8, 0.5, 0.02],
    ]);
  return f;
};
const estaloGelo = () => {
  const f = new Fita(1.6),
    b = rnd(500, 800);
  f.ruido(0, 0.03, 0.8, { f0: 3800, q: 0.7 });
  for (let i = 0, t = 0; i < 6; i++, t += rnd(0.015, 0.09))
    f.tom(t, 0.4, b * 3.4, b * 0.8, 0.5 / (i + 1), { at: 0.001, cai: 6, curva: 0.35 });
  return f;
};
const sininhos = ton => {
  const f = new Fita(3);
  for (let i = 0, t = 0; i < 5; i++, t += rnd(0.08, 0.4))
    f.corpo(t, hz(ton + 24 + [0, 2, 7, 9, 12][Math.floor(rnd(5))]), rnd(0.2, 0.6), [
      [1, 1, 1.9],
      [2.76, 0.3, 0.7],
    ]);
  return f;
};
const sapo = () => {
  const f = new Fita(0.9),
    b = rnd(130, 210);
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 7; j++) f.tom(i * 0.4 + j * 0.03, 0.028, b * 2, b * 2.5, 0.8, { h: [1, 0.6, 0.5, 0.3], at: 0.004, cai: 2 });
  return f.filtra('b', 620, 1.1);
};
const arara = () => {
  const f = new Fita(1.3);
  for (let i = 0; i < 2 + Math.floor(rnd(2)); i++)
    f.tom(i * 0.36, 0.26, vari(980, 0.08), 640, 0.7, { h: [1, 0.8, 0.6, 0.45, 0.3], at: 0.02, cai: 1.4, vib: 0.05, vibHz: 41 });
  return f.filtra('b', 1900, 1);
};
const gaivota = () => {
  const f = new Fita(2.4),
    n = 2 + Math.floor(rnd(4));
  for (let i = 0, t = 0; i < n; i++, t += rnd(0.24, 0.36))
    f.tom(t, 0.24, vari(1250, 0.05), 760, 0.8 - i * 0.08, { h: [1, 0.7, 0.4, 0.25], at: 0.025, cai: 1.2, curva: 0.7 });
  return f.filtra('b', 1700, 0.9);
};
const boia = ton =>
  new Fita(3.6)
    .corpo(0, hz(ton - 5), 0.8, [
      [1, 1, 3],
      [2.02, 0.4, 2],
      [2.98, 0.35, 1.3],
      [4.2, 0.15, 0.6],
    ])
    .corpo(1.1, hz(ton - 5), 0.35, [
      [1, 1, 2.2],
      [2.02, 0.4, 1.3],
    ]);

// lacos: [receita, volume]; soltos: [receita, intervalo mínimo, máximo, volume]; sala: [duração, brilho, reflexos]
export const AMB = {
  bosque: {
    lacos: [[vento(420, 0.6, 1), 0.2]],
    soltos: [
      [passaro, 2.2, 7, 0.085],
      [picaPau, 25, 60, 0.05],
    ],
    sala: [0.9, 0.35],
  },
  canion: {
    lacos: [
      [vento(330, 0.7, 1), 0.24],
      [cigarra, 0.018],
    ],
    soltos: [
      [gaviao, 20, 48, 0.06],
      [pedrinhas, 12, 34, 0.07],
    ],
    sala: [
      2,
      0.3,
      [
        [0.17, 0.5],
        [0.31, 0.35],
        [0.52, 0.2],
      ],
    ],
  },
  gelo: {
    lacos: [[vento(620, 1.4, 2), 0.2]],
    soltos: [
      [estaloGelo, 14, 38, 0.07],
      [sininhos, 9, 24, 0.045],
    ],
    sala: [2.3, 0.6],
  },
  selva: {
    lacos: [
      [grilos, 0.045],
      [agua, 0.05],
      [vento(300, 0.6, 1), 0.1],
    ],
    soltos: [
      [passaro, 3, 9, 0.07],
      [sapo, 6, 18, 0.06],
      [arara, 18, 45, 0.05],
    ],
    sala: [1.2, 0.22],
  },
  vento: {
    lacos: [
      [mar, 0.3],
      [vento(480, 0.8, 2), 0.18],
    ],
    soltos: [
      [gaivota, 6, 19, 0.065],
      [boia, 22, 50, 0.05],
    ],
    sala: [1.5, 0.4, [[0.09, 0.2]]],
  },
};
export const montaLaco = r => laco(r, 0.8);

// laços controlados pelo jogo (mono): rolagem por piso, água próxima, rajada, moinho, ventilador.
// faixa de reprodução: [velocidade parada, velocidade máxima]; corte do filtro: [parado, máximo]
const mono = (dur, faz) => [
  faz(new Fita(dur + 0.3, R), dur + 0.3)
    .laco(0.3)
    .pronta(0.8).d,
];
export const LACOS = {
  grama: {
    g: 0.34,
    v: [0.7, 1.35],
    c: [420, 3800],
    faz: () =>
      mono(2.6, (f, d) => {
        f.ruido(0, d, 0.5, { f0: 520, q: 0.5, env: () => 1 });
        for (let t = 0; t < d - 0.03; t += rnd(0.004, 0.02)) f.ruido(t, 0.018, rnd(0.1, 0.6), { f0: rnd(900, 3800), q: 1.2 });
        return f;
      }),
  },
  gelo: {
    g: 0.21,
    v: [0.75, 1.5],
    c: [1400, 9000],
    faz: () =>
      mono(2.6, (f, d) => {
        f.ruido(0, d, 0.5, { f0: 3400, q: 1.1, env: () => 1 }).ruido(0, d, 0.7, { f0: 1150, q: 14, env: () => 1 });
        for (let t = 0; t < d - 0.05; t += rnd(0.05, 0.25)) f.modo(t, rnd(2400, 5200), rnd(0.05, 0.25), 0.04);
        return f;
      }),
  },
  areia: {
    g: 0.36,
    v: [0.6, 1.2],
    c: [900, 6000],
    faz: () =>
      mono(2.6, (f, d) => {
        f.ruido(0, d, 0.35, { f0: 900, q: 0.5, env: () => 1 });
        for (let t = 0; t < d - 0.03; t += rnd(0.002, 0.009)) f.ruido(t, 0.01, rnd(0.2, 1), { f0: rnd(1500, 6500), q: 1.6 });
        return f;
      }),
  },
  madeira: {
    g: 0.5,
    v: [0.6, 1.5],
    c: [380, 2600],
    faz: () =>
      mono(2.6, (f, d) => {
        f.ruido(0, d, 0.9, { f0: 210, q: 2.2, env: () => 1 }).ruido(0, d, 0.4, { f0: 520, q: 3, env: () => 1 });
        // a bola passa pelas emendas das tábuas
        for (let i = 0; i < 14; i++)
          f.corpo(0.02 + i * 0.2, vari(330, 0.12), 0.9, [
            [1, 1, 0.05],
            [2.4, 0.4, 0.03],
          ]);
        return f;
      }),
  },
  agua: { g: 0.2, v: [0.95, 1.05], c: [2500, 7000], faz: () => mono(4, f => agua(f)) },
  rajada: {
    g: 0.34,
    v: [0.8, 1.25],
    c: [500, 3600],
    faz: () =>
      mono(4, (f, d) =>
        f
          .ruido(0, d, 1, { f0: 620, q: 0.7, env: () => 1 })
          .ruido(0, d, 0.6, { f0: 1050, q: 7, env: (u, s) => 0.5 + 0.5 * Math.sin((Math.PI * s) / 2) }),
      ),
  },
  moinho: {
    g: 0.13,
    v: [1, 1],
    c: [1800, 1800],
    faz: () =>
      mono(2.85, f => {
        for (let k = 0; k < 2; k++) {
          f.ruido(0.1 + k * 1.42, 0.7, 0.35, { f0: 300, f1: 520, q: 1.4, env: u => Math.sin(Math.PI * u) ** 2 });
          for (let i = 0; i < 9; i++)
            f.corpo(
              0.35 + k * 1.42 + i * 0.035,
              380 + i * 11 + k * 30,
              0.22,
              [
                [1, 1, 0.05],
                [2.6, 0.5, 0.03],
              ],
              0.03,
            );
        }
        return f;
      }),
  },
  ventilador: {
    g: 0.15,
    v: [0.9, 1.1],
    c: [900, 1800],
    faz: () =>
      mono(2, (f, d) =>
        f
          .tom(0, d, 86, 86, 0.35, { h: [1, 0.6, 0.35, 0.2], at: 0.001, segura: true })
          .ruido(0, d, 0.9, { f0: 480, q: 0.7, env: (u, s) => 0.55 + 0.45 * Math.sin(2 * Math.PI * 11 * s) }),
      ),
  },
  ima: {
    g: 0.2,
    v: [0.85, 1.3],
    c: [500, 2600],
    faz: () =>
      mono(2, (f, d) =>
        f
          .tom(0, d, 110, 110, 0.6, { h: [1, 0.3, 0.5, 0.15, 0.25], at: 0.001, segura: true })
          .tom(0, d, 113, 113, 0.5, { h: [1, 0.2, 0.4], at: 0.001, segura: true })
          .ruido(0, d, 0.12, { f0: 1800, q: 5, env: () => 1 }),
      ),
  },
  carrossel: {
    g: 0.13,
    v: [1, 1],
    c: [2200, 2200],
    faz: () =>
      mono(2.4, (f, d) => {
        f.ruido(0, d, 0.5, { f0: 190, q: 1.6, env: () => 1 });
        for (let i = 0; i < 16; i++)
          f.corpo(
            0.01 + i * 0.15,
            i % 4 ? 610 : 480,
            i % 4 ? 0.3 : 0.6,
            [
              [1, 1, 0.04],
              [2.5, 0.4, 0.02],
            ],
            0.03,
          );
        return f;
      }),
  },
};
