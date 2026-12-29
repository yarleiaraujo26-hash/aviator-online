// Trilha da temporada: 30 degraus à vista, sem rolagem lateral.
import * as T from '../progresso/temporada.js';
import * as Fatos from '../progresso/fatos.js';
import * as M from '../meta.js';
import { P } from '../meta.js';
import { TIPO, acha } from '../visual/catalogo.js';
import { I } from '../icons.js';
import { arte, premio } from './arte.js';
import { colhe } from './avisos.js';
import { G, B, act, barra, extrasFinal, fmt, janela, plural, registrar } from './base.js';
import { loot } from './premios.js';

const POR_LINHA = 10;
const casa = (a, n) => {
  const r = T.premio(n),
    x = premio(r),
    got = a.t.got.includes(n),
    ok = !got && a.n >= n,
    est = got ? 'got' : ok ? 'ok' : a.n + 1 === n ? 'vez' : '',
    v = n - 1,
    lin = Math.floor(v / POR_LINHA),
    col = lin % 2 ? POR_LINHA - 1 - (v % POR_LINHA) : v % POR_LINHA,
    rot = `Degrau ${n}: ${x.tipo ? x.tipo + ' ' : ''}${x.texto}. ${got ? 'Recebido' : ok ? 'Pronto para receber' : `Precisa de ${n * T.POR_DEGRAU} estrelas`}`;
  return `<${ok ? `button data-a="degrau" data-v="${n}"` : 'div'} class="dg ${est} ${r.visual ? 'vis' : ''}" style="grid-area:${lin + 1}/${col + 1}" aria-label="${rot}" title="${rot}"><span class="ar">${x.arte}</span><b>${ok ? 'Pegar' : x.texto}</b><i>${got ? I.check : n}</i></${ok ? 'button' : 'div'}>`;
};
function abre() {
  const a = T.atual(),
    fim = a.n >= T.FIM,
    f = P.temp.sobra;
  delete P.temp.sobra;
  janela({
    id: 'temporada',
    titulo: `Temporada: ${a.tema.nome}`,
    topo: `<span class="saldo estr">${I.star}${fmt(a.t.e)}</span>`,
    corpo: `<div class="temp" style="--t1:${a.tema.c[0]};--t2:${a.tema.c[1]};--t3:${a.tema.c[2]}"><div class="tcab"><span class="dgn">${Math.min(a.n, T.FIM)}</span><div class="g"><b>${fim ? 'Trilha completa' : `Faltam ${plural(T.POR_DEGRAU - a.resto, 'estrela', 'estrelas')} para o degrau ${a.n + 1}`}</b>${barra(a.resto, T.POR_DEGRAU, 'cz')}<small>${fim ? `A cada ${T.POR_DEGRAU} estrelas você ainda leva ${fmt(T.premio(T.FIM + 1).coins)} moedas.` : `Vitória em mesa cheia dá ${T.GANHO[6][0]} estrelas, qualquer partida dá pelo menos 2, e cada desafio do dia, ${T.DESAFIO}.`}</small></div></div><div class="trilha">${[...Array(T.FIM)].map((_, i) => casa(a, i + 1)).join('')}</div></div><p class="mut nota">${f ? `Da temporada ${f.nome}, ${plural(f.n, 'prêmio pronto foi entregue', 'prêmios prontos foram entregues')} a você. ` : ''}Tudo aqui é grátis. Em ${T.vira()} começa outra trilha, e o que estiver pronto é entregue sozinho.</p>`,
    pe:
      a.prontos.length > 1
        ? B('trilhaTudo', `Receber ${a.prontos.length} prêmios`, 'gr')
        : a.prontos.length
          ? B('degrau', 'Receber prêmio', 'gr', a.prontos[0])
          : '',
  });
}
const entrega = (l, t, type) => {
  if (!l?.length) return;
  G.ctx = { loot: l, t, type, volta: 'temporada' };
  loot();
};
act.degrau = n => {
  n = +n;
  const r = T.premio(n);
  entrega(T.receber(n), n > T.FIM ? 'Degrau extra' : `Degrau ${n}`, r.bau);
};
act.trilhaTudo = () => entrega(T.receberTudo(), 'Prêmios da trilha');

registrar({
  id: 'temporada',
  nome: 'Temporada',
  icone: I.iTemporada,
  onde: 'destaque',
  ordem: 10,
  visivel: () => P.st.m > 0, // na primeira visita só existe um caminho: jogar
  resumo: () => {
    const a = T.atual();
    return a.prontos.length
      ? `<em class="pega">${plural(a.prontos.length, 'prêmio pronto', 'prêmios prontos')}</em>`
      : `Degrau ${Math.min(a.n, T.FIM)} de ${T.FIM}`;
  },
  progresso: () => T.atual().resto / T.POR_DEGRAU,
  abrir: abre,
});

// fatos, estrelas, visuais de nível e conquistas entram no resultado
extrasFinal.push(({ pos, n, venceu, modo, tema, visuais }) => {
  Fatos.fim({ venceu, modo, tema });
  const g = T.ganha(T.deJogo(pos, n)),
    out = [
      {
        icone: `<span class="estr">${I.star}</span>`,
        texto: `+${g.n} estrelas`,
        sub: g.subiu ? 'Prêmio novo na trilha da temporada' : 'para a trilha da temporada',
      },
    ];
  for (const v of visuais || [])
    if (v.id) out.push({ icone: arte(v.k, v.id), texto: acha(v.k, v.id).name, sub: `${TIPO[v.k][1]} por chegar ao nível ${M.level().l}` });
  const c = colhe();
  if (c.length)
    out.push({
      icone: I.iConquistas,
      texto: plural(c.length, 'conquista', 'conquistas'),
      sub:
        c
          .slice(0, 2)
          .map(([x]) => x.nome)
          .join(', ') + (c.length > 2 ? ` e mais ${c.length - 2}` : ''),
    });
  return out;
});
