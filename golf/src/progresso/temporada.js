// Trilha de temporada, gratuita. Uma por mês do calendário local; o tema se repete a cada seis meses.
import { P, da, save, tem, VISUAIS } from '../meta.js';

export const TEMAS = [
  { nome: 'Jardim em Flor', c: ['#ffd9e8', '#ff8fbd', '#c23a76'] },
  { nome: 'Maré Alta', c: ['#c9f1fb', '#3cb4d8', '#0d5f96'] },
  { nome: 'Noite Estrelada', c: ['#d9dcff', '#7480d8', '#2a2f73'] },
  { nome: 'Forja Acesa', c: ['#ffe0b8', '#ff8a3d', '#a8321a'] },
  { nome: 'Mata Encantada', c: ['#dff7c0', '#6cbf52', '#1f6b3c'] },
  { nome: 'Doce Confeitaria', c: ['#ffe9f3', '#ff9fc6', '#8c4bc4'] },
];
export const POR_DEGRAU = 10, // estrelas
  GANHO = { 2: [4, 2], 6: [5, 4, 3, 2, 2, 2] },
  DESAFIO = 5;
const TRILHA = [
    { coins: 100 },
    { gems: 3 },
    { bau: 'madeira' },
    { coins: 150 },
    { v: 'flag' },
    { bau: 'madeira' },
    { coins: 200 },
    { gems: 5 },
    { bau: 'prata' },
    { v: 'trail' },
    { coins: 250 },
    { bau: 'madeira' },
    { gems: 5 },
    { coins: 300 },
    { v: 'ball' },
    { bau: 'prata' },
    { coins: 350 },
    { gems: 8 },
    { bau: 'prata' },
    { v: 'festa' },
    { coins: 400 },
    { bau: 'prata' },
    { gems: 10 },
    { coins: 500 },
    { bau: 'ouro' },
    { coins: 600 },
    { gems: 12 },
    { bau: 'ouro' },
    { coins: 800 },
    { bau: 'lenda' },
  ],
  EXTRA = { coins: 200 }; // depois do fim, a cada degrau
export const FIM = TRILHA.length;

const idDe = (d = new Date()) => d.getFullYear() * 12 + d.getMonth();
export const tema = id => TEMAS[((id % TEMAS.length) + TEMAS.length) % TEMAS.length];
export const premio = (n, id = atual().id) => {
  if (n > FIM) return EXTRA;
  const r = TRILHA[n - 1];
  if (!r.v) return r;
  const t = TEMAS.indexOf(tema(id)),
    [k, b] = VISUAIS.find(([k, b]) => k === r.v && b.via?.te === t);
  return { visual: [k, b.id] };
};
const degraus = t => Math.floor(t.e / POR_DEGRAU);
const faltando = t => {
  const l = [];
  for (let n = 1; n <= degraus(t); n++) if (n > FIM ? n > FIM + (t.x || 0) : !t.got.includes(n)) l.push(n);
  return l;
};
const marca = (t, n) => (n > FIM ? (t.x = n - FIM) : t.got.push(n));
// Temporada do mês. Ao virar, o que ficou pronto na anterior é entregue sozinho: nada se perde.
// As anteriores continuam guardadas, então um relógio que pula e volta reencontra o progresso.
export function atual() {
  const id = idDe();
  let t = P.temp[id];
  if (!t || !Array.isArray(t.got)) t = P.temp[id] = { e: 0, got: [] };
  if (P.temp.id !== id) {
    const era = P.temp[P.temp.id];
    if (era) {
      const f = faltando(era);
      if (f.length) {
        const cx = [];
        for (const n of f) {
          marca(era, n);
          cx.push(...da(premio(n, P.temp.id)));
        }
        P.temp.sobra = { nome: tema(P.temp.id).nome, n: f.length };
      }
    }
    P.temp.id = id;
    const velhas = Object.keys(P.temp).filter(k => /^\d+$/.test(k) && +k !== id);
    // guarda as 6 mais próximas de hoje
    velhas
      .sort((a, b) => Math.abs(a - id) - Math.abs(b - id))
      .slice(6)
      .forEach(k => delete P.temp[k]);
    save();
  }
  return { id, t, tema: tema(id), n: degraus(t), resto: t.e % POR_DEGRAU, prontos: faltando(t) };
}
export function ganha(n) {
  const a = atual(),
    d = a.n;
  a.t.e += n;
  return { n, degrau: degraus(a.t), subiu: degraus(a.t) > d };
}
export const deJogo = (pos, n) => (GANHO[n] || GANHO[6])[pos - 1] ?? 2;
export function receber(n) {
  const a = atual();
  if (!a.prontos.includes(n)) return null;
  // os extras são contados em ordem
  if (n > FIM) n = FIM + (a.t.x || 0) + 1;
  marca(a.t, n);
  return da(premio(n));
}
export function receberTudo() {
  const out = [];
  for (const n of atual().prontos)
    for (const l of receber(n) || []) {
      const o = out.find(x => x.k === l.k && x.id === l.id && !x.sub === !l.sub);
      if (o) o.n += l.n;
      else out.push(l);
    }
  return out;
}
export const jaTem = r => r.visual && tem(...r.visual);
export const vira = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + 1, 1).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
};
