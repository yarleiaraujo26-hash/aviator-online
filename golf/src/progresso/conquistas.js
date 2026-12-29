// Conquistas permanentes, cada uma com três degraus. Tudo sai de contadores reais do save.
import { P, da, level, VISUAIS } from '../meta.js';
import { HOLES, THEMES } from '../holes.js';
import { soma3, feitos } from './marcas.js';

const f = k => () => P.fatos[k] || 0,
  v = m => () => P.modos[m]?.w || 0,
  parte = (n, ...l) => l.map(x => Math.max(1, Math.round(n * x))),
  mundos = p => THEMES.filter(t => P.fatos[p + t.id]).length;

export const GRUPOS = [
  ['mira', 'Pontaria'],
  ['pista', 'Pista'],
  ['modos', 'Vitórias'],
  ['jornada', 'Jornada'],
];
// t: texto com o alvo do degrau; metas: os três alvos
export const CONQ = [
  {
    id: 'primeira',
    g: 'mira',
    nome: 'De primeira',
    t: n => `Acerte ${n} ${n > 1 ? 'buracos' : 'buraco'} em uma tacada`,
    metas: [1, 10, 50],
    v: f('ace'),
  },
  ...THEMES.map(t => ({
    id: 'ace-' + t.id,
    g: 'mira',
    mundo: t.id,
    nome: `Mira: ${t.name}`,
    t: n => `Acerte de primeira ${n > 1 ? n + ' vezes' : 'uma vez'} em ${t.name}`,
    metas: [1, 5, 15],
    v: f('ace-' + t.id),
  })),
  { id: 'abaixo', g: 'mira', nome: 'Abaixo do par', t: n => `Termine ${n} buracos abaixo do par`, metas: [5, 50, 200], v: f('abaixo') },
  {
    id: 'eagle',
    g: 'mira',
    nome: 'Voo de águia',
    t: n => `Termine ${n > 1 ? n + ' buracos' : '1 buraco'} com duas tacadas a menos que o par`,
    metas: [1, 10, 40],
    v: f('eagle'),
  },
  {
    id: 'tabela',
    g: 'mira',
    nome: 'Geometria',
    t: n => `Emboque ${n > 1 ? n + ' vezes' : 'uma vez'} depois de 3 batidas na mureta`,
    metas: [1, 10, 40],
    v: f('tabela'),
  },
  {
    id: 'atalhos',
    g: 'pista',
    nome: 'Caminho mais curto',
    t: n => `Pegue ${n} ${n > 1 ? 'atalhos' : 'atalho'}`,
    metas: [1, 10, 40],
    v: f('atalho'),
  },
  { id: 'moedas', g: 'pista', nome: 'Bolso cheio', t: n => `Apanhe ${n} moedas da pista`, metas: [10, 100, 500], v: f('moeda') },
  {
    id: 'limpa',
    g: 'pista',
    nome: 'Pista limpa',
    t: n => `Apanhe todas as moedas de um buraco ${n > 1 ? `${n} vezes` : 'e termine'}`,
    metas: [1, 10, 40],
    v: f('todas'),
  },
  {
    id: 'looping',
    g: 'pista',
    nome: 'De cabeça para baixo',
    t: n => `Passe pelo alto de ${n > 1 ? n + ' loopings' : 'um looping'}`,
    metas: [1, 15, 60],
    v: f('loop'),
  },
  {
    id: 'dentro',
    g: 'pista',
    nome: 'Sem escorregar',
    t: n => `Termine ${n} buracos seguidos sem cair fora da pista`,
    metas: [5, 15, 30],
    v: f('dentroMax'),
  },
  {
    id: 'fio',
    g: 'pista',
    nome: 'Por um fio',
    t: n => `Emboque ${n > 1 ? n + ' vezes' : 'uma vez'} com menos de 10 segundos no relógio`,
    metas: [1, 5, 20],
    v: f('fio'),
  },
  {
    id: 'relampago',
    g: 'pista',
    nome: 'Relâmpago',
    t: n => `Termine ${n > 1 ? n + ' buracos' : '1 buraco'} em até 8 segundos`,
    metas: [1, 10, 50],
    v: f('raio'),
  },
  {
    id: 'classico',
    g: 'modos',
    nome: 'Dono do Clássico',
    t: n => `Vença ${n} ${n > 1 ? 'partidas' : 'partida'} no Clássico`,
    metas: [1, 10, 40],
    v: v('classic'),
  },
  {
    id: 'corrida',
    g: 'modos',
    nome: 'Pé na tábua',
    t: n => `Vença ${n} ${n > 1 ? 'Corridas' : 'Corrida'}`,
    metas: [1, 10, 40],
    v: v('rush'),
  },
  { id: 'duelo', g: 'modos', nome: 'Duelista', t: n => `Vença ${n} ${n > 1 ? 'Duelos' : 'Duelo'}`, metas: [1, 15, 60], v: v('duelo') },
  {
    id: 'elim',
    g: 'modos',
    nome: 'Último de pé',
    t: n => `Vença ${n} ${n > 1 ? 'Eliminações' : 'Eliminação'}`,
    metas: [1, 10, 40],
    v: v('elim'),
  },
  {
    id: 'intocavel',
    g: 'modos',
    nome: 'Intocável',
    t: n => `Vença ${n > 1 ? n + ' Eliminações' : 'uma Eliminação'} sem perder nenhum buraco`,
    dica: 'Ninguém pode usar menos tacadas que você em buraco algum.',
    metas: [1, 3, 10],
    v: f('intocavel'),
  },
  {
    id: 'virada',
    g: 'modos',
    nome: 'Virada',
    t: n => `Vença ${n > 1 ? n + ' vezes' : 'uma vez'} depois de um primeiro buraco ruim`,
    dica: 'Vale estar na metade de baixo da tabela.',
    metas: [1, 5, 20],
    v: f('virada'),
  },
  { id: 'embalo', g: 'modos', nome: 'Embalo', t: n => `Vença ${n} partidas seguidas`, metas: [2, 4, 7], v: () => P.st.best },
  { id: 'vitorias', g: 'modos', nome: 'Galeria de troféus', t: n => `Vença ${n} partidas`, metas: [5, 30, 100], v: () => P.st.w },
  {
    id: 'volta',
    g: 'modos',
    nome: 'Volta ao mapa',
    t: n => `Vença em ${n} ${n > 1 ? 'mundos diferentes' : 'mundo'}`,
    metas: [1, Math.ceil(THEMES.length / 2), THEMES.length],
    v: () => mundos('w-'),
  },
  { id: 'partidas', g: 'jornada', nome: 'Pé na grama', t: n => `Jogue ${n} partidas`, metas: [5, 50, 250], v: () => P.st.m },
  { id: 'nivel', g: 'jornada', nome: 'Subindo', t: n => `Chegue ao nível ${n}`, metas: [5, 12, 25], v: () => level().l },
  {
    id: 'buracos',
    g: 'jornada',
    nome: 'Colecionador de pistas',
    t: n => `Termine ${n} buracos diferentes`,
    metas: parte(HOLES.length, 0.2, 0.6, 1),
    v: feitos,
  },
  {
    id: 'estrelas',
    g: 'jornada',
    nome: 'Céu estrelado',
    t: n => `Junte ${n} estrelas de buraco`,
    metas: parte(HOLES.length * 3, 0.15, 0.45, 0.85),
    v: () => soma3(),
  },
  { id: 'baus', g: 'jornada', nome: 'Caça ao tesouro', t: n => `Abra ${n} baús`, metas: [5, 40, 150], v: f('baus') },
  {
    id: 'oficina',
    g: 'jornada',
    nome: 'Oficina',
    t: n => `Leve um taco ao nível ${n}`,
    metas: [3, 6, 10],
    v: () => Math.max(...Object.values(P.clubs).map(c => c.lv)),
  },
  {
    id: 'tacos',
    g: 'jornada',
    nome: 'Saco completo',
    t: n => `Tenha ${n} tacos diferentes`,
    metas: [4, 7, 10],
    v: () => Object.keys(P.clubs).length,
  },
  {
    id: 'estilo',
    g: 'jornada',
    nome: 'Estilo próprio',
    t: n => `Tenha ${n} visuais na coleção`,
    metas: [6, 18, 40],
    v: () => P.balls.length + P.trails.length + P.flags.length + P.festas.length,
  },
  { id: 'desafios', g: 'jornada', nome: 'Rotina de campeão', t: n => `Receba ${n} desafios do dia`, metas: [3, 25, 80], v: f('desafios') },
];
const PREMIO = [{ coins: 100 }, { coins: 250, gems: 3 }, { coins: 600, gems: 8 }];
export const NOME_DEGRAU = ['Bronze', 'Prata', 'Ouro'];
export const visualDe = (id, n) => VISUAIS.find(([, b]) => b.via?.cq === id && b.via.n === n);
export function premioDe(c, n) {
  const x = visualDe(c.id, n);
  return { ...PREMIO[n - 1], ...(x && { visual: [x[0], x[1].id] }) };
}
export const acheConq = id => CONQ.find(c => c.id === id);
export const degrau = c => {
  const x = c.v();
  return c.metas.filter(m => x >= m).length;
};
// degrau recebido nunca é tomado de volta, mesmo que as metas cresçam com mundos novos
export const recebido = c => P.conq[c.id] || 0;
export const pronta = c => degrau(c) > recebido(c);
export const prontas = () => CONQ.filter(pronta);
export function receber(id) {
  const c = acheConq(id);
  if (!c || !pronta(c)) return null;
  P.conq[id] = recebido(c) + 1;
  return { n: P.conq[id], loot: da(premioDe(c, P.conq[id])) };
}
let vistas = null;
// Conquistas alcançadas desde a última chamada: [[conquista, degrau]]
export function novas() {
  const era = vistas;
  vistas = new Map(CONQ.map(c => [c.id, degrau(c)]));
  return era ? CONQ.filter(c => vistas.get(c.id) > era.get(c.id)).map(c => [c, vistas.get(c.id)]) : [];
}
