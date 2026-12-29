// Melhor marca por buraco. A chave é mundo + nome: buraco novo ou mudança de ordem não embaralha o que já foi feito.
import { P } from '../meta.js';
import { HOLES, holesOf } from '../holes.js';

export const chave = h => h.theme + '/' + h.name;
export const marca = h => P.marcas[chave(h)] || null;
// 1 estrela por terminar, 2 no par, 3 abaixo dele
export const estrelas = (h, m = marca(h)) => (!m ? 0 : m.s < h.par ? 3 : m.s === h.par ? 2 : 1);
// Guarda a marca (tacadas e segundos). Devolve o que melhorou: 's', 't', 'nova' ou ''.
export function anota(h, s, t) {
  const k = chave(h),
    m = P.marcas[k];
  t = Math.round(t * 10) / 10;
  if (!m) {
    P.marcas[k] = { s, t, n: 1 };
    return 'nova';
  }
  m.n++;
  const r = s < m.s ? 's' : t < m.t ? 't' : '';
  m.s = Math.min(m.s, s);
  m.t = Math.min(m.t, t);
  return r;
}
export const soma3 = (l = HOLES) => l.reduce((a, h) => a + estrelas(h), 0);
export const doMundo = ti => holesOf(ti).map(i => HOLES[i]);
export const feitos = () => HOLES.filter(marca).length;
