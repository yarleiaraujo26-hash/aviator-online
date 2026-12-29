// Conquistas: abas por assunto, três degraus cada, prêmio à vista.
import * as C from '../progresso/conquistas.js';
import { I } from '../icons.js';
import { partes } from './arte.js';
import { G, B, abas, act, barra, fmt, janela, linha, registrar } from './base.js';
import { loot } from './premios.js';

const COR = ['#dc8c52', '#a9b8ca', '#ffb51f'];
const medalhas = c => {
  const d = C.degrau(c);
  return `<span class="med" aria-label="${d} de 3 degraus">${COR.map((k, i) => `<i style="--mc:${i < d ? k : 'transparent'}" class="${i < d ? 'tem' : ''}">${I.star}</i>`).join('')}</span>`;
};
export const totalDegraus = () => C.CONQ.reduce((a, c) => a + C.degrau(c), 0);
let atual = 'mira';
act.conq = g => {
  const pr = C.prontas();
  // sem aba pedida, abre onde há algo a receber
  atual = C.GRUPOS.some(x => x[0] === g) ? g : pr[0]?.g || atual;
  const peso = c => (C.pronta(c) ? 0 : C.recebido(c) >= 3 ? 2 : 1);
  janela({
    id: 'conquistas',
    titulo: 'Conquistas',
    topo:
      abas(
        'conq',
        atual,
        C.GRUPOS.map(([id, n]) => [id, n, pr.filter(c => c.g === id).length || '']),
      ) + `<span class="saldo">${totalDegraus()} de ${C.CONQ.length * 3}</span>`,
    corpo: `<div class="conqs">${C.CONQ.filter(c => c.g === atual)
      .sort((a, b) => peso(a) - peso(b))
      .map(c => {
        const got = C.recebido(c),
          ok = C.pronta(c),
          fim = got >= 3,
          n = Math.min(2, got),
          m = c.metas[n],
          v = Math.min(c.v(), m);
        return linha({
          icone: medalhas(c),
          titulo: c.nome,
          sub: `${c.t(m)}.${c.dica ? ' ' + c.dica : ''}`,
          extra: fim
            ? ''
            : `<span class="lb">${barra(v, m, 'cz')}<b>${fmt(v)}/${fmt(m)}</b></span><span class="ganho">${partes(C.premioDe(c, n + 1))}</span>`,
          fim: ok ? B('pegaC', 'Receber', 'gr', c.id) : fim ? `<span class="uso">${I.check}</span>` : '',
          cls: fim ? 'feito' : ok ? 'ok' : '',
        });
      })
      .join('')}</div>`,
  });
};
act.pegaC = id => {
  const r = C.receber(id);
  if (!r) return;
  G.ctx = { loot: r.loot, t: `${C.acheConq(id).nome}: ${C.NOME_DEGRAU[r.n - 1].toLowerCase()}`, volta: 'conquistas' };
  loot();
};
registrar({
  id: 'conquistas',
  nome: 'Conquistas',
  icone: I.iConquistas,
  onde: 'menu',
  ordem: 35,
  selo: () => {
    const n = C.prontas().length;
    return n ? `${n} ${n > 1 ? 'prontas' : 'pronta'}` : '';
  },
  abrir: g => act.conq(g),
});
