// Primeiros passos: lista curta com um objetivo por vez. Some do início quando termina.
import * as S from '../progresso/passos.js';
import { I } from '../icons.js';
import { partes } from './arte.js';
import { G, B, act, extrasFinal, janela, linha, registrar } from './base.js';
import { loot } from './premios.js';

function abre() {
  const at = S.atual();
  janela({
    id: 'passos',
    titulo: 'Primeiros passos',
    tam: 'm',
    corpo: S.PASSOS.map((p, i) => {
      const got = S.recebeu(p),
        ok = S.pronto(p),
        vez = p === at || ok;
      return linha({
        icone: `<span class="num ${got ? 'got' : vez ? 'vez' : ''}">${got ? I.check : i + 1}</span>`,
        titulo: p.nome,
        sub: vez && !ok ? p.sub() : '',
        extra: got ? '' : `<span class="ganho">${partes(p.r)}</span>`,
        fim: got ? '' : ok ? B('passo', 'Receber', 'gr', p.id) : p === at && (p.pode?.() ?? true) ? B(p.vai[0], 'Ir', 'pri', p.vai[1]) : '',
        cls: got ? 'feito' : ok ? 'ok' : '',
      });
    }).join(''),
  });
}
act.passo = id => {
  const p = S.PASSOS.find(x => x.id === id),
    l = S.receber(id);
  if (!l) return;
  G.ctx = { loot: l, t: 'Passo cumprido', type: p.r.bau, volta: S.ativo() ? 'passos' : '' };
  loot();
};
registrar({
  id: 'passos',
  nome: 'Primeiros passos',
  icone: I.iPassos,
  onde: 'destaque',
  ordem: 5,
  visivel: S.ativo,
  resumo: () => (S.PASSOS.some(S.pronto) ? '<em class="pega">Prêmio pronto</em>' : S.atual().nome),
  progresso: () => S.PASSOS.filter(S.recebeu).length / S.PASSOS.length,
  abrir: abre,
});
let avisado = '';
extrasFinal.push(() => {
  const p = S.ativo() && S.PASSOS.find(S.pronto);
  if (!p || avisado === p.id) return [];
  avisado = p.id;
  return [{ icone: I.iPassos, texto: 'Passo cumprido', sub: 'O prêmio espera você no início' }];
});
