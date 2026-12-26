// Elenco dos adversários: personalidades, erros humanos, frases e dificuldade adaptativa.
// Nada aqui mexe na bola nem no resultado: só em quem é escolhido e em como cada um mira.

// calma: tempo de pensar | mira, forca: tamanho do erro | fim: erro nas tacadas curtas
// vies: tendência de força (+ passa, - falta) | medo: peso de cair fora | ousa: aposta no melhor caso
// pw: faixa de força quando está longe | tab: gosto por tabela | escapa: chance de uma tacada ruim | pavio: piora depois de errar
export const BASE = {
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
  fala: 0.35,
};
const J = (nome, bola) => ({ nome, bola });
export const PERSONAS = {
  cauteloso: {
    ...BASE,
    rotulo: 'Cauteloso',
    cor: '#1f9a58',
    calma: 1.12,
    mira: 0.65,
    forca: 0.85,
    vies: -0.03,
    medo: 1.8,
    pw: [0.2, 0.8],
    escapa: 0.02,
    gente: [J('Dona Cida', 'menta'), J('Seu Nilo', 'melancia')],
    frases: {
      bom: ['Devagar se vai longe', 'Com calma dá certo'],
      ruim: ['Fui com pouca força', 'Quase lá'],
      fora: ['Era isso que eu temia', 'Arrisquei demais'],
      elogio: ['Tacada segura!', 'Muito bem jogado'],
    },
  },
  arrojado: {
    ...BASE,
    rotulo: 'Arrojado',
    cor: '#e53b30',
    calma: 0.85,
    forca: 1.1,
    vies: 0.04,
    medo: 0,
    ousa: 0.8,
    pw: [0.45, 1],
    escapa: 0.06,
    gente: [J('Faísca', 'lava'), J('Rojão', 'praia')],
    frases: {
      bom: ['Quem arrisca, petisca!', 'Viu esse atalho?'],
      ruim: ['Passou voando', 'Forte demais!'],
      fora: ['Valeu a tentativa!', 'De novo, e mais forte'],
      elogio: ['Gostei da coragem!', 'Assim que se joga!'],
    },
  },
  finalizador: {
    ...BASE,
    rotulo: 'Finalizador',
    cor: '#9a45f5',
    calma: 1.15,
    mira: 1.1,
    fim: 0.45,
    gente: [J('Mirela', 'galaxia'), J('Téo Mira', 'zebra')],
    frases: {
      bom: ['Perto do copo eu não erro', 'Essa era minha'],
      ruim: ['Deixa eu chegar perto', 'Agora vem a boa'],
      fora: ['Longe não é o meu forte', 'Ainda recupero'],
      elogio: ['Que finalização!', 'Direto no copo!'],
    },
  },
  apressado: {
    ...BASE,
    rotulo: 'Apressado',
    cor: '#f07a12',
    calma: 0.55,
    mira: 1.5,
    forca: 1.45,
    escapa: 0.08,
    gente: [J('Zuca', 'sol'), J('Pipoca', 'praia')],
    frases: {
      bom: ['Próximo!', 'Rapidinho!'],
      ruim: ['Nem mirei', 'Já vou de novo'],
      fora: ['Opa, apressei', 'Vai, vai, vai'],
      elogio: ['Rápido e certo!', 'Boa! Bora!'],
    },
  },
  azarado: {
    ...BASE,
    rotulo: 'Azarado',
    cor: '#8a6240',
    mira: 0.9,
    forca: 0.9,
    escapa: 0.2,
    fala: 0.5,
    gente: [J('Tropeço', 'classica'), J('Zica', 'zebra')],
    frases: {
      bom: ['Entrou? Entrou mesmo?', 'Hoje é meu dia!'],
      ruim: ['Só acontece comigo', 'Eu mirei certo, juro'],
      fora: ['De novo não…', 'Eu sabia'],
      elogio: ['Me empresta essa sorte', 'Queria uma dessas'],
    },
  },
  estavel: {
    ...BASE,
    rotulo: 'Constante',
    cor: '#0b8c8c',
    mira: 0.8,
    forca: 0.75,
    medo: 0.8,
    escapa: 0.005,
    fala: 0.25,
    gente: [J('Íris', 'menta'), J('Bento', 'classica')],
    frases: {
      bom: ['Como planejado', 'Uma de cada vez'],
      ruim: ['Sem problema', 'Ajusto na próxima'],
      fora: ['Acontece', 'Voltando ao plano'],
      elogio: ['Bem jogado', 'Boa leitura'],
    },
  },
  tabelador: {
    ...BASE,
    rotulo: 'Tabelador',
    cor: '#d63a90',
    calma: 1.1,
    mira: 0.95,
    tab: 0.35,
    pw: [0.3, 1],
    gente: [J('Nina Tabela', 'galaxia'), J('Quina', 'sol')],
    frases: {
      bom: ['Tabela perfeita!', 'Bateu e entrou'],
      ruim: ['Errei o ângulo', 'Faltou uma mureta'],
      fora: ['Cadê a mureta?', 'Sem parede não dá'],
      elogio: ['Que ângulo!', 'Geometria pura!'],
    },
  },
  esquentado: {
    ...BASE,
    rotulo: 'Pavio curto',
    cor: '#59677e',
    calma: 0.95,
    mira: 0.9,
    forca: 0.9,
    pavio: 0.8,
    fala: 0.5,
    gente: [J('Trovoada', 'lava'), J('Pimenta', 'melancia')],
    frases: {
      bom: ['Aí sim!', 'Agora ninguém segura'],
      ruim: ['Ah, não!', 'Esse copo se mexeu!'],
      fora: ['Grrr!', 'Que pista é essa?!'],
      elogio: ['Tá, essa foi boa', 'Humpf. Boa.'],
    },
  },
};
export const persona = p => p.perfil || PERSONAS[p.persona] || PERSONAS.estavel;

// skill vai de -0,25 (quem nunca jogou) a 1 (erra quase nada).
// Normal truncada em 3 desvios: erra como gente, sem tacada absurda.
export const gauss = r => (r() + r() + r() - 1.5) * 2;

// Desvios da tacada: ângulo (rad), força (fração) e instante (s)
export function erros(p, dist) {
  const g = persona(p),
    e = 1 - p.skill,
    perto = dist < 5 ? g.fim : 1,
    raiva = 1 + (p.raiva || 0) * g.pavio;
  return {
    a: (0.006 + 0.03 * e + 0.065 * e * e) * g.mira * perto * raiva,
    w: (0.02 + 0.08 * e + 0.15 * e * e) * g.forca * perto * raiva,
    t: 0.03 + 0.16 * e,
    vies: (g.vies + (p.raiva || 0) * g.pavio * 0.05) * (dist < 2 ? 0 : 1),
  };
}
export function erra(p, s, er, rnd) {
  const x = rnd() < persona(p).escapa ? 2 : 1;
  return {
    a: s.a + gauss(rnd) * er.a * x,
    w: Math.max(0.05, Math.min(1, s.w * (1 + er.vies + gauss(rnd) * er.w * x))),
    dt: Math.max(0, (s.d || 0) + gauss(rnd) * er.t),
  };
}
// Segundos olhando a jogada antes de bater
export function pondera(p, { rush, dist, rnd }) {
  const g = persona(p),
    e = 1 - p.skill;
  if (rush) return (0.5 + (0.2 + 2.1 * e) * (0.4 + rnd())) * (0.65 + 0.35 * g.calma);
  const base = (1.4 + 2.6 * rnd() + (rnd() < 0.12 ? 2 : 0) + 1.6 * e) * g.calma;
  // tacada curta é rápida; em cima de plataforma não dá para esperar
  return dist < 1.5 || p.ball?.onMover ? 0.7 + base * 0.35 : base;
}

export function embaralha(a, rnd = Math.random) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- dificuldade adaptativa ----------
// P.dif guarda a habilidade média dos adversários: c para partidas por tacadas, r para a Corrida.
export const DIF0 = { c: 0.22, r: 0.15 };
const canal = mode => (mode === 'rush' ? 'r' : 'c'),
  lim = (v, a, b) => Math.max(a, Math.min(b, v));
export const difDe = (dif, mode) => {
  const v = dif?.[canal(mode)];
  return Number.isFinite(v) ? lim(v, -0.15, 0.95) : DIF0[canal(mode)];
};
// Sorteia n adversários de personalidades diferentes em torno da habilidade do jogador:
// numa mesa cheia sempre há um favorito e um azarão.
export function escolher(n, { dif, mode, ti = 0, rnd = Math.random }) {
  const base = difDe(dif, mode) + (n === 1 ? DUELO : 0),
    degraus = n === 1 ? [0] : embaralha([-0.2, -0.1, 0, 0.1, 0.2], rnd);
  return embaralha(Object.keys(PERSONAS), rnd)
    .slice(0, n)
    .map((id, i) => {
      const g = PERSONAS[id],
        q = g.gente[Math.floor(rnd() * g.gente.length)];
      return {
        id: 'b' + i,
        name: q.nome,
        bot: true,
        persona: id,
        color: g.cor,
        skin: q.bola,
        skill: lim(base + degraus[i % 5] + (rnd() - 0.5) * 0.08, -0.25, 0.97),
        k: 1 + ti * 0.015,
      };
    });
}
const DUELO = 0.1;
// Colocação média esperada (0 = último, 1 = primeiro) de quem vence 1 em 4 numa mesa de 6
const ALVO = 0.64;
export function adapta(dif, mode, pos, n) {
  const c = canal(mode),
    nota = (n - pos) / (n - 1),
    passo = n === 2 ? 0.07 * (nota - 0.5) : 0.09 * (nota - ALVO);
  return { ...DIF0, ...dif, [c]: lim(difDe(dif, mode) + passo, -0.15, 0.95) };
}
