// Comemorações da embocada e partículas dos rastros especiais. Usam só os sistemas de Efeitos já existentes.
import { acha } from './catalogo.js';

// roda f(t) a cada quadro por `dura` segundos, enquanto o buraco estiver carregado
function anima(stage, dura, f) {
  let t = 0;
  stage.anim.push(dt => {
    if (t >= dura) return;
    t += dt;
    f(t, dt);
  });
}
// dispara as ações nas horas marcadas: [[segundo, ação]]
const agenda = (stage, l) => {
  let i = 0;
  anima(stage, l.at(-1)[0] + 0.1, t => {
    while (i < l.length && t >= l[i][0]) l[i++][1]();
  });
};
// jato contínuo: n partículas por segundo
const jato = (stage, dura, n, f) => {
  let s = 0;
  anima(stage, dura, (t, dt) => {
    s = Math.min(6, s + dt * n * stage.efeitos.escala);
    for (; s >= 1; s--) f(t);
  });
};
const al = (a, b) => a + Math.random() * (b - a);

const FESTA = {
  moedas(s, e, p, c) {
    jato(s, 0.7, 60, () => e.solidas(p, 1, c, { v: 1.3, up: 6.6, s: 0.15, life: 1.3, f: 'papel', g: 10 }));
    e.macias(p, 10, c, { v: 1, up: 3, s: 0.12, life: 0.7, a: 0.9, soma: 1, g: 2 });
  },
  geiser(s, e, p, c) {
    jato(s, 0.9, 70, t => {
      e.solidas(p, 1, c, { v: 0.5, up: 8 * (1 - t * 0.5), s: 0.075, life: 1, f: 'gota', g: 11 });
      e.macias(p, 1, c, { v: 0.35, up: 5.5 * (1 - t * 0.5), s: 0.34, life: 0.7, a: 0.5, g: 6 });
    });
  },
  tinta(s, e, p, c) {
    c.forEach((cor, i) =>
      agenda(s, [
        [
          i * 0.12,
          () => {
            e.solidas(p, 16, [cor], { v: 2.6, up: 4.6, s: 0.12, life: 1.1, f: 'gota', g: 11 });
            e.macias(p, 5, [cor], { v: 1.7, up: 1.6, s: 0.42, life: 0.8, a: 0.75, g: 3 });
            s.ripple(p, cor, 1.1 + i * 0.35);
          },
        ],
      ]),
    );
  },
  fogos(s, e, p, c) {
    agenda(
      s,
      c.map((cor, i) => [
        0.1 + i * 0.32,
        () => {
          const q = [p[0] + al(-1.4, 1.4), p[1] + al(2, 3.1), p[2] + al(-1.4, 0.4)];
          // miolo claro e coroa de riscos em todas as direções
          e.macias(q, 3, ['#ffffff'], { v: 0.2, up: 0.2, s: 0.5, life: 0.25, a: 0.9, soma: 1 });
          e.macias(q, 20, [cor], { v: 3.4, up: 2.8, s: 0.075, life: 0.8, a: 1, soma: 1, risco: 0.07, g: 3.4 });
          e.macias(q, 14, [cor, '#ffffff'], { v: 2.6, up: -2.4, s: 0.065, life: 0.8, a: 1, soma: 1, risco: 0.07, g: 2.4 });
        },
      ]),
    );
  },
  estrelas(s, e, p, c) {
    jato(s, 1.1, 42, () => {
      const q = [p[0] + al(-1.5, 1.5), p[1] + al(2, 3.2), p[2] + al(-1.5, 1)];
      e.macias(q, 1, c, { v: 0.3, up: -3, s: 0.085, life: 0.8, a: 1, soma: 1, risco: 0.1, g: 2 });
    });
    e.macias(p, 14, c, { v: 1.6, up: 2.4, s: 0.11, life: 0.8, a: 1, soma: 1, g: 2 });
  },
  trovoada(s, e, p, c) {
    const raio = () => {
      let x = p[0] + al(-0.4, 0.4),
        z = p[2];
      for (let y = 3.4; y > 0; y -= 0.17) {
        x += (p[0] - x) * 0.18 + al(-0.17, 0.17);
        e.macias([x, p[1] + y, z], 1, [c[0]], { v: 0.02, up: 0, s: 0.13, life: 0.28, a: 1, soma: 1, g: 0 });
        if (y > 2.2) e.macias([x, p[1] + y, z], 1, [c[2]], { v: 0.1, up: 0, s: 0.34, life: 0.35, a: 0.4, soma: 1, g: 0 });
      }
      e.macias(p, 12, c, { v: 3, up: 2.6, s: 0.06, life: 0.45, a: 1, soma: 1, risco: 0.05, g: 7 });
      s.ripple(p, c[1], 1.7);
    };
    agenda(s, [
      [0.02, raio],
      [0.42, raio],
    ]);
  },
  petalas(s, e, p, c) {
    e.solidas(p, 46, c, { v: 2, up: 6, s: 0.13, life: 2.4, f: 'papel', g: 4.6, ar: 1.6 });
    jato(s, 0.9, 22, () =>
      e.solidas([p[0] + al(-1.3, 1.3), p[1] + 2.6, p[2] + al(-1.3, 1.3)], 1, c, {
        v: 0.4,
        up: 0,
        s: 0.12,
        life: 2,
        f: 'papel',
        g: 3,
        ar: 1.6,
      }),
    );
  },
  bolhas(s, e, p, c) {
    jato(s, 1.1, 34, () => e.macias(p, 1, c, { v: 0.75, up: 2.1, s: al(0.12, 0.26), life: 1.5, a: 0.6, g: -0.8 }));
    e.solidas(p, 14, ['#ffffff', '#9fe6f7'], { v: 1.7, up: 3.4, s: 0.05, life: 0.7, f: 'gota', g: 10 });
  },
  luas(s, e, p, c) {
    // espiral de luz que sobe em volta da haste
    jato(s, 1.2, 60, t => {
      const a = t * 11 + (Math.random() < 0.5 ? 0 : Math.PI),
        r = 0.85 - t * 0.35;
      e.macias([p[0] + Math.cos(a) * r, p[1] + t * 2.1, p[2] + Math.sin(a) * r], 1, c, {
        v: 0.12,
        up: 0.2,
        s: 0.13,
        life: 0.8,
        a: 1,
        soma: 1,
        g: 0,
      });
    });
  },
  vulcao(s, e, p, c) {
    jato(s, 0.9, 55, t => {
      e.solidas(p, 1, c, { v: 1.5, up: 7.4 * (1 - t * 0.4), s: 0.11, life: 1.1, g: 10 });
      e.macias(p, 1, c.slice(0, 2), { v: 0.6, up: 5, s: 0.17, life: 0.7, a: 0.9, soma: 1, g: 6 });
    });
    e.macias(p, 8, [c[2]], { v: 0.8, up: 1.8, s: 0.5, life: 1.2, a: 0.35, g: -0.5 });
  },
  enxame(s, e, p, c) {
    jato(s, 1.3, 32, () =>
      e.macias([p[0] + al(-0.9, 0.9), p[1] + al(0, 0.5), p[2] + al(-0.9, 0.9)], 1, c, {
        v: 0.8,
        up: 1.5,
        s: 0.12,
        life: 1.7,
        a: 1,
        soma: 1,
        g: -0.4,
      }),
    );
  },
  doces(s, e, p, c) {
    e.solidas(p, 40, c, { v: 2.6, up: 5.8, s: 0.14, life: 1.5, g: 9 });
    e.solidas(p, 26, c, { v: 2, up: 6.6, s: 0.08, life: 2, f: 'papel', g: 5, ar: 1.4 });
    s.ripple(p, c[0], 2);
  },
};
// Toca a embocada escolhida no ponto p. O confete padrão continua vindo de stage.efeito.
export function festa(stage, id, p) {
  const f = acha('festa', id);
  if (!FESTA[f.id]) return stage.efeito('confete', p, { forca: 1.3 });
  FESTA[f.id](stage, stage.efeitos, p, f.c);
}

const SOLTA = {
  faisca: { n: 22, m: { v: 0.9, up: 1.5, s: 0.045, life: 0.35, a: 1, soma: 1, risco: 0.05, g: 7 } },
  brilho: { n: 16, m: { v: 0.25, up: 0.5, s: 0.085, life: 0.6, a: 1, soma: 1, g: 0.4 } },
  lume: { n: 12, m: { v: 0.4, up: 0.7, s: 0.09, life: 1, a: 1, soma: 1, g: -0.2 } },
  poeira: { n: 20, m: { v: 0.2, up: 0.25, s: 0.07, life: 0.8, a: 1, soma: 1, g: 0.2 } },
  bolha: { n: 13, m: { v: 0.3, up: 0.9, s: 0.12, life: 0.8, a: 0.55, g: -0.4 } },
  petala: { n: 12, s: { v: 0.5, up: 1.3, s: 0.085, life: 1.1, f: 'papel', g: 3, ar: 1.4 } },
  confeito: { n: 18, s: { v: 0.6, up: 1.6, s: 0.05, life: 0.7, g: 6 } },
};
// Partículas do rastro: quanto mais rápida a bola, mais solta
export function solta(stage, tipo, cores, p, v, dt) {
  const r = SOLTA[tipo];
  if (!r || v < 1.4 || Math.random() > dt * r.n * Math.min(1.4, v / 5) * stage.efeitos.escala) return;
  if (r.m) stage.efeitos.macias(p, 1, [cores[Math.floor(Math.random() * cores.length)]], r.m);
  else stage.efeitos.solidas(p, 1, [cores[Math.floor(Math.random() * cores.length)]], r.s);
}
