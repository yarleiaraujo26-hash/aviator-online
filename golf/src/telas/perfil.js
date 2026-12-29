// Perfil: resumo do jogador e melhor marca de cada buraco.
import { P } from '../meta.js';
import * as M from '../meta.js';
import { HOLES, THEMES } from '../holes.js';
import { acha } from '../visual/catalogo.js';
import { marca, estrelas, soma3, doMundo } from '../progresso/marcas.js';
import { CONQ, prontas } from '../progresso/conquistas.js';
import { I, clubSvg } from '../icons.js';
import { arte } from './arte.js';
import { totalDegraus } from './conquistas.js';
import { $, abas, act, barra, esc, fmt, im, janela, plural, registrar, tempo } from './base.js';
import { MODE } from './inicio.js';

export const estrelinhas = n =>
  `<span class="e3" aria-label="${n} de 3 estrelas">${[1, 2, 3].map(i => `<i class="${i <= n ? 'tem' : ''}">${I.star}</i>`).join('')}</span>`;
const pc = (a, b) => (b ? Math.round((a / b) * 100) + '%' : 'sem jogos');

function resumo() {
  const l = M.level(),
    t = M.CLUBS.find(c => c.id === P.club),
    f = P.fatos,
    pr = prontas().length,
    vis = k => [k, arte(k, P[k]), acha(k, P[k]).name];
  return `<div class="perf"><div class="eu"><div class="palco">${arte('flag', P.flag)}<span class="demo">${arte('trail', P.trail)}${arte('ball', P.ball)}</span></div><label class="nome"><span>Seu nome</span><input id="pnome" type="text" maxlength="14" value="${esc(P.name)}" autocomplete="off" spellcheck="false"></label><div class="nvl"><i class="lvl">${l.l}</i><div class="g"><b>Nível ${l.l}</b>${barra(l.x, l.need, 'cz')}<small>${fmt(l.x)} de ${fmt(l.need)} para o próximo</small></div></div></div><div><div class="nums">${[
    [P.st.m, 'partidas'],
    [P.st.w, 'vitórias'],
    [P.st.best, 'melhor sequência'],
    [f.ace || 0, 'de primeira'],
    [f.atalho || 0, 'atalhos'],
    [f.moeda || 0, 'moedas de pista'],
  ]
    .map(([v, n]) => `<span><b>${fmt(v)}</b>${n}</span>`)
    .join('')}</div><h3>Aproveitamento</h3><div class="aprov">${['classic', 'rush', 'duelo', 'elim']
    .map(k => {
      const m = P.modos[k] || { m: 0, w: 0 };
      return `<div><span>${MODE[k]}</span>${barra(m.w, m.m || 1, 'cz')}<b>${pc(m.w, m.m)}</b><small>${m.m ? `${fmt(m.w)} de ${fmt(m.m)}` : ''}</small></div>`;
    })
    .join(
      '',
    )}</div><div class="atl"><button data-a="perfil" data-v="buracos"><span class="estr">${I.star}</span><span><b>${soma3()} de ${HOLES.length * 3}</b><small>estrelas de buraco</small></span></button><button class="${pr ? 'ok' : ''}" data-a="tela" data-v="conquistas">${I.iConquistas}<span><b>${totalDegraus()} de ${CONQ.length * 3}</b><small>${pr ? plural(pr, 'medalha para receber', 'medalhas para receber') : 'medalhas de conquista'}</small></span></button></div></div><ul class="uso4">${[
    [['club', clubSvg(t), t.name], 'Taco'],
    [vis('ball'), 'Bola'],
    [vis('trail'), 'Rastro'],
    [vis('flag'), 'Bandeira'],
    [vis('festa'), 'Embocada'],
  ]
    .map(
      ([[k, a, n], q]) =>
        `<li><button data-a="gear" data-v="${k}" aria-label="${q}: ${n}. Trocar">${a}<span><small>${q}</small><b>${n}</b></span></button></li>`,
    )
    .join('')}</ul></div>`;
}
let mundo = null;
function buracos() {
  const ti = Math.max(
      0,
      THEMES.findIndex(t => t.id === (mundo || THEMES[P.ult?.ti || 0]?.id)),
    ),
    l = doMundo(ti);
  return `<div class="mds" role="tablist">${THEMES.map((t, i) => {
    const h = doMundo(i);
    return `<button role="tab" aria-selected="${i === ti}" class="${i === ti ? 'a' : ''}" data-a="pmundo" data-v="${t.id}">${t.name}<small>${I.star}${soma3(h)}/${h.length * 3}</small></button>`;
  }).join('')}</div><div class="holes marcs">${l
    .map(h => {
      const m = marca(h),
        i = HOLES.indexOf(h);
      return `<button data-a="train" data-v="${i}" title="Treinar ${esc(h.name)}"><span class="im" style="${im(i)}"></span><b>${h.name}</b>${estrelinhas(estrelas(h))}<small>${m ? `<strong>${m.s}</strong> ${m.s === 1 ? 'tacada' : 'tacadas'}, ${tempo(m.t)}` : 'Sem marca'}. Par ${h.par}</small></button>`;
    })
    .join(
      '',
    )}</div><p class="mut nota">Uma estrela por terminar, duas no par, três abaixo dele. Partida e treino valem. Clique para treinar.</p>`;
}
act.pmundo = v => {
  mundo = v;
  act.perfil('buracos');
};
act.perfil = a => {
  a = a === 'buracos' ? a : 'resumo';
  const m = janela({
    id: 'perfil',
    titulo: 'Perfil',
    topo: abas('perfil', a, [
      ['resumo', 'Resumo'],
      ['buracos', 'Buracos'],
    ]),
    corpo: a === 'buracos' ? buracos() : resumo(),
  });
  const e = $('#pnome', m);
  if (e)
    e.oninput = () => {
      P.name = e.value.trim() || 'Jogador';
      M.save();
    };
};
registrar({ id: 'perfil', nome: 'Perfil', icone: I.ball, abrir: v => act.perfil(v) });
