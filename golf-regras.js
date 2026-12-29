// GERADO por golf/build.mjs. Não edite: mude golf/src e rode "node build.mjs" em golf/.
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// <stdin>
var stdin_exports = {};
__export(stdin_exports, {
  APITO: () => APITO,
  BURACOS: () => BURACOS,
  DESEMPATES: () => DESEMPATES,
  FIM: () => FIM,
  LIMIT: () => LIMIT,
  PARES: () => PARES,
  RELOGIO: () => RELOGIO,
  RUSH_PTS: () => RUSH_PTS,
  T_DES: () => T_DES,
  classifica: () => classifica,
  decidido: () => decidido,
  empatados: () => empatados,
  encerra: () => encerra,
  encerraDes: () => encerraDes,
  escolher: () => escolher,
  nota: () => nota,
  pior: () => pior,
  tempos: () => tempos
});
module.exports = __toCommonJS(stdin_exports);

// src/regras.js
var LIMIT = 10;
var RUSH_PTS = [10, 7, 5, 3, 2, 1];
var BURACOS = 7;
var RELOGIO = { classic: [100, 100], duelo: [100, 100], rush: [60, 40], elim: [90, 90] };
var T_DES = 40;
var APITO = 8;
var FIM = 1.6;
var tempos = (mode, par) => (RELOGIO[mode] || RELOGIO.classic).map((s) => s + 20 * Math.max(0, par - 3));
function nota(p, ps, par) {
  if (p.done && !p.gaveUp) return p.strokes;
  const pior2 = Math.max(0, ...ps.filter((q) => q.done && !q.gaveUp).map((q) => q.strokes));
  return Math.max(p.strokes + 2, par + 3, pior2 + 1);
}
var valor = (mode, p) => mode === "rush" ? -p.pts : p.total;
var retro = (a, b) => {
  for (let i = 1; i <= Math.min(a.card.length, b.card.length); i++) {
    const d = a.card.at(-i).s - b.card.at(-i).s;
    if (d) return d;
  }
  return 0;
};
var noDes = (a, b) => a.des === void 0 || b.des === void 0 ? 0 : a.des - b.des;
function pior(a, b) {
  const u = (p) => p.card.at(-1) || { s: 0, ok: true, falta: 0 }, x = u(a), y = u(b);
  return (b.fora || 99) - (a.fora || 99) || y.ok - x.ok || (x.ok ? x.s - y.s : x.falta - y.falta) || noDes(a, b) || (a.prim ?? 999) - (b.prim ?? 999);
}
function classifica(mode, ps) {
  if (mode === "elim") return [...ps].sort(pior);
  return [...ps].sort((a, b) => !!a.saiu - !!b.saiu || valor(mode, a) - valor(mode, b) || noDes(a, b) || retro(a, b) || a.falta - b.falta);
}
function empatados(mode, ps) {
  const l = classifica(mode, ps).filter((p) => !p.saiu);
  if (mode === "elim") {
    const v = l.filter((p) => !p.fora), [a, b] = v.map((p) => p.card.at(-1));
    return v.length === 2 && a.ok && b.ok && a.s === b.s && v.some((p) => !p.bot) ? v : [];
  }
  const o = [];
  for (let i = 0; i < Math.min(3, l.length); ) {
    const g = l.filter((p) => valor(mode, p) === valor(mode, l[i]));
    if (g.length > 1 && g.some((p) => !p.bot)) o.push(...g);
    i += g.length;
  }
  return o;
}
function encerra(ps, { mode, par, i }, longe) {
  const rush = mode === "rush";
  for (const p of ps) p.place = p.gaveUp ? 0 : 1 + ps.filter((q) => !q.gaveUp && q.strokes < p.strokes).length;
  for (const p of ps) {
    const falta = p.gaveUp ? longe(p) : 0;
    p.score = nota(p, ps, par);
    p.card.push({ s: p.score, ok: !p.gaveUp, t: p.gaveUp ? null : p.doneT, falta });
    p.total += p.score;
    p.falta += falta;
    p.time += p.gaveUp ? rush ? 90 : 120 : p.doneT;
    p.gain = rush ? p.gaveUp ? 0 : RUSH_PTS[p.place - 1] || 0 : 0;
    p.pts += p.gain;
  }
  if (mode !== "elim") return [];
  const foi = ps.filter((p) => p.saiu), sai = foi.length ? foi : empatados(mode, ps).length ? [] : [[...ps].sort(pior).at(-1)];
  for (const p of sai) p.fora = i + 1;
  return sai;
}
function encerraDes(ps, { mode, i }, longe) {
  for (const p of ps) {
    p.des = p.gaveUp ? longe(p) : 0;
    p.score = p.gain = 0;
  }
  if (mode !== "elim") return [];
  const pp = [...ps].sort((a, b) => !!a.saiu - !!b.saiu || pior(a, b)).at(-1);
  pp.fora = i + 1;
  return [pp];
}
function decidido(ps, parado) {
  const f = ps.filter((p2) => !p2.done);
  if (f.length !== 1 || ps.some((p2) => p2.gaveUp)) return false;
  const p = f[0];
  return p.strokes + (parado(p) ? 1 : 0) > Math.max(...ps.filter((q) => q !== p).map((q) => q.strokes));
}

// src/rivais.js
var BASE = {
  calma: 1,
  mira: 1,
  forca: 1,
  fim: 1,
  vies: 0,
  medo: 0.5,
  ousa: 0,
  pw: [0.16, 1],
  tab: 0,
  escapa: 0.04,
  pavio: 0,
  fala: 0.35
};
var PERSONAS = {
  cauteloso: {
    ...BASE,
    rotulo: "Cauteloso",
    cor: "#1f9a58",
    calma: 1.12,
    mira: 0.65,
    forca: 0.85,
    vies: -0.03,
    medo: 1.8,
    pw: [0.2, 0.8],
    escapa: 0.02,
    bola: "menta",
    gente: ["Dona Cida", "Seu Nilo"],
    frases: {
      bom: ["Devagar se vai longe", "Com calma dá certo"],
      ruim: ["Fui com pouca força", "Quase lá"],
      fora: ["Era isso que eu temia", "Arrisquei demais"],
      elogio: ["Tacada segura!", "Muito bem jogado"]
    }
  },
  arrojado: {
    ...BASE,
    rotulo: "Arrojado",
    cor: "#e53b30",
    calma: 0.85,
    forca: 1.1,
    vies: 0.04,
    medo: 0,
    ousa: 0.8,
    pw: [0.45, 1],
    escapa: 0.06,
    bola: "lava",
    gente: ["Faísca", "Rojão"],
    frases: {
      bom: ["Quem arrisca, petisca!", "Viu esse atalho?"],
      ruim: ["Passou voando", "Forte demais!"],
      fora: ["Valeu a tentativa!", "De novo, e mais forte"],
      elogio: ["Gostei da coragem!", "Assim que se joga!"]
    }
  },
  finalizador: {
    ...BASE,
    rotulo: "Finalizador",
    cor: "#9a45f5",
    calma: 1.15,
    mira: 1.1,
    fim: 0.45,
    bola: "zebra",
    gente: ["Mirela", "Téo Mira"],
    frases: {
      bom: ["Perto do copo eu não erro", "Essa era minha"],
      ruim: ["Deixa eu chegar perto", "Agora vem a boa"],
      fora: ["Longe não é o meu forte", "Ainda recupero"],
      elogio: ["Que finalização!", "Direto no copo!"]
    }
  },
  apressado: {
    ...BASE,
    rotulo: "Apressado",
    cor: "#f07a12",
    calma: 0.55,
    mira: 1.5,
    forca: 1.45,
    escapa: 0.08,
    bola: "sol",
    gente: ["Zuca", "Pipoca"],
    frases: {
      bom: ["Próximo!", "Rapidinho!"],
      ruim: ["Nem mirei", "Já vou de novo"],
      fora: ["Opa, apressei", "Vai, vai, vai"],
      elogio: ["Rápido e certo!", "Boa! Bora!"]
    }
  },
  azarado: {
    ...BASE,
    rotulo: "Azarado",
    cor: "#8a6240",
    mira: 0.9,
    forca: 0.9,
    escapa: 0.2,
    fala: 0.5,
    bola: "praia",
    gente: ["Tropeço", "Zica"],
    frases: {
      bom: ["Entrou? Entrou mesmo?", "Hoje é meu dia!"],
      ruim: ["Só acontece comigo", "Eu mirei certo, juro"],
      fora: ["De novo não…", "Eu sabia"],
      elogio: ["Me empresta essa sorte", "Queria uma dessas"]
    }
  },
  estavel: {
    ...BASE,
    rotulo: "Constante",
    cor: "#0b8c8c",
    mira: 0.8,
    forca: 0.75,
    medo: 0.8,
    escapa: 5e-3,
    fala: 0.25,
    bola: "ouro",
    gente: ["Íris", "Bento"],
    frases: {
      bom: ["Como planejado", "Uma de cada vez"],
      ruim: ["Sem problema", "Ajusto na próxima"],
      fora: ["Acontece", "Voltando ao plano"],
      elogio: ["Bem jogado", "Boa leitura"]
    }
  },
  tabelador: {
    ...BASE,
    rotulo: "Tabelador",
    cor: "#d63a90",
    calma: 1.1,
    mira: 0.95,
    tab: 0.35,
    pw: [0.3, 1],
    bola: "galaxia",
    gente: ["Nina Tabela", "Quina"],
    frases: {
      bom: ["Tabela perfeita!", "Bateu e entrou"],
      ruim: ["Errei o ângulo", "Faltou uma mureta"],
      fora: ["Cadê a mureta?", "Sem parede não dá"],
      elogio: ["Que ângulo!", "Geometria pura!"]
    }
  },
  esquentado: {
    ...BASE,
    rotulo: "Pavio curto",
    cor: "#59677e",
    calma: 0.95,
    mira: 0.9,
    forca: 0.9,
    pavio: 0.8,
    fala: 0.5,
    bola: "melancia",
    gente: ["Trovoada", "Pimenta"],
    frases: {
      bom: ["Aí sim!", "Agora ninguém segura"],
      ruim: ["Ah, não!", "Esse copo se mexeu!"],
      fora: ["Grrr!", "Que pista é essa?!"],
      elogio: ["Tá, essa foi boa", "Humpf. Boa."]
    }
  }
};
function embaralha(a, rnd = Math.random) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
var DIF0 = { c: 0.22, r: 0.15 };
var canal = (mode) => mode === "rush" ? "r" : "c";
var lim = (v, a, b) => Math.max(a, Math.min(b, v));
var difDe = (dif, mode) => {
  const v = dif?.[canal(mode)];
  return Number.isFinite(v) ? lim(v, -0.15, 0.95) : DIF0[canal(mode)];
};
function escolher(n, { dif, mode, ti = 0, rnd = Math.random }) {
  const base = difDe(dif, mode) + (n === 1 ? DUELO : 0), degraus = n === 1 ? [0] : embaralha([-0.2, -0.1, 0, 0.1, 0.2], rnd);
  return embaralha(Object.keys(PERSONAS), rnd).slice(0, n).map((id, i) => {
    const g = PERSONAS[id], q = g.gente[Math.floor(rnd() * g.gente.length)];
    return {
      id: "b" + i,
      name: q,
      bot: true,
      persona: id,
      color: g.cor,
      skin: g.bola,
      skill: lim(base + degraus[i % 5] + (rnd() - 0.5) * 0.08, -0.25, 0.97),
      k: 1 + ti * 0.015
    };
  });
}
var DUELO = 0.1;

// <stdin>
var PARES = [
  [2, 2, 3, 2, 3, 3, 3, 3, 4, 5],
  [3, 4, 3, 3, 3, 3, 5, 4, 4, 4],
  [2, 2, 2, 3, 3, 3, 3, 3, 4, 3],
  [3, 3, 3, 3, 3, 3, 3, 3, 4, 5],
  [2, 2, 4, 3, 3, 3, 3, 3, 4, 5]
  /*! vento */
];
var DESEMPATES = [900, 901, 902, 903, 904];
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  APITO,
  BURACOS,
  DESEMPATES,
  FIM,
  LIMIT,
  PARES,
  RELOGIO,
  RUSH_PTS,
  T_DES,
  classifica,
  decidido,
  empatados,
  encerra,
  encerraDes,
  escolher,
  nota,
  pior,
  tempos
});
