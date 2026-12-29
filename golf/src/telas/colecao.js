// Coleção: grade à esquerda, detalhe à direita com comparação e próximo nível.
import { P } from '../meta.js';
import * as M from '../meta.js';
import * as A from '../audio.js';
import { LISTA } from '../visual/catalogo.js';
import { acheConq, NOME_DEGRAU, degrau } from '../progresso/conquistas.js';
import * as T from '../progresso/temporada.js';
import { THEMES } from '../holes.js';
import { I, clubSvg } from '../icons.js';
import { arte } from './arte.js';
import { act, B, abas, barra, bola, cartao, coin, fmt, janela, registrar } from './base.js';

export const podeMelhorar = id => M.podeSubir(id) && P.coins >= M.upCost(P.clubs[id].lv);
const PRECO = M.PRECO,
  ST = [
    ['pw', 'Força', 'bola mais rápida'],
    ['ac', 'Precisão', 'desvio menor'],
    ['gl', 'Guia', 'linha mais longa'],
  ];
const rar = r => `<span class="rar" style="--rc:${M.RAR[r].c}">${M.RAR[r].n}</span>`;
const vendo = {};
let subiu = null;

function detalheTaco(c) {
  const o = P.clubs[c.id],
    lv = o?.lv || 1,
    uso = M.CLUBS.find(x => x.id === P.club),
    ulv = P.clubs[P.club].lv,
    igual = P.club === c.id,
    max = lv >= M.MAXLV,
    need = M.needCards(lv),
    custo = M.upCost(lv);
  const st = ST.map(([s, n, d]) => {
    const v = M.stat(c, s, lv),
      u = M.stat(uso, s, ulv),
      p = max ? v : M.stat(c, s, lv + 1),
      df = v - u;
    return `<div class="st"><span>${n}<small>${d}</small></span><s><i class="px" style="width:${o ? p : v}%"></i><i style="width:${v}%"></i>${igual ? '' : `<u style="left:${u}%"></u>`}</s><b>${v}</b><em class="${df > 0 ? 'mais' : df < 0 ? 'menos' : ''}">${igual ? (max ? '' : `<q>+${p - v}</q>`) : df > 0 ? '+' + df : df < 0 ? '−' + -df : '='}</em></div>`;
  }).join('');
  const nota = igual
    ? max
      ? 'Nível máximo.'
      : `A faixa clara é o ganho no nível ${lv + 1}.`
    : `Comparado com ${uso.name}, que está em uso.`;
  const falta = need - (o?.cards || 0);
  return `<aside class="det ${subiu === c.id ? 'subiu' : ''}"><div class="palco">${clubSvg(c)}${o ? `<span class="nv">Nível ${lv}</span>` : ''}</div><div class="dt"><h3>${c.name}</h3>${rar(c.rar)}</div><div class="sts">${st}</div><small class="mut">${nota}</small>${
    o
      ? `${max ? '' : `<div class="cartas"><span>Cartas</span>${barra(o.cards, need, 'cz')}<b>${o.cards}/${need}</b></div>`}<div class="dact">${igual ? `<span class="uso">${I.check}Em uso</span>` : B('use', 'Usar', 'bl', 'club:' + c.id)}${max ? '' : falta > 0 ? `<span class="fal">Faltam ${falta} cartas para o nível ${lv + 1}</span>` : B('up', `Melhorar ${coin(custo)}`, 'gr', c.id, P.coins < custo)}</div>${!max && falta <= 0 && P.coins < custo ? `<small class="mut">Faltam ${fmt(custo - P.coins)} moedas para melhorar.</small>` : ''}`
      : `<div class="dact"><span class="fal">${I.lock}Encontre em baús. ${c.rar > 1 ? 'Os de ouro e lendários têm mais chance.' : ''}</span></div>`
  }</aside>`;
}
// Como se consegue um visual: [texto, barra, dá para comprar?]
function como(b) {
  const v = b.via;
  if (!v) return [`Aparece em baús ou por ${coin(PRECO[b.rar])}.`, '', true];
  if (v.nv) return [`Você ganha ao chegar ao nível ${v.nv}.`, barra(M.level().l, v.nv, 'cz'), false];
  if (v.cq) {
    const c = acheConq(v.cq),
      m = c.metas[v.n - 1];
    return [
      `Conquista ${c.nome}, ${NOME_DEGRAU[v.n - 1].toLowerCase()}: ${c.t(m).replace(/^./, x => x.toLowerCase())}.${degrau(c) >= v.n ? ' Já pode receber.' : ''}`,
      barra(c.v(), m, 'cz'),
      false,
    ];
  }
  return [
    T.atual().tema === T.TEMAS[v.te]
      ? 'Grátis na trilha desta temporada. Também está à venda.'
      : `Da temporada ${T.TEMAS[v.te].nome}, que volta duas vezes por ano. Também está à venda.`,
    '',
    true,
  ];
}
const EXPLICA = {
  ball: 'Bolas mudam só o visual. Quem muda a jogada é o taco.',
  trail: 'O rastro acompanha a sua bola quando ela corre.',
  flag: 'É a bandeira que marca o copo na sua tela.',
  festa: 'É a comemoração de quando a sua bola cai no copo.',
};
function detalheVisual(k, b) {
  const tem = M.tem(k, b.id),
    sel = P[k] === b.id,
    pr = PRECO[b.rar],
    [txt, bar, vende] = como(b);
  return `<aside class="det"><div class="palco">${k === 'trail' ? `<span class="demo">${arte(k, b.id)}${bola(P.ball)}</span>` : arte(k, b.id, 'gr')}</div><div class="dt"><h3>${b.name}</h3>${rar(b.rar)}</div><small class="mut">${EXPLICA[k]}</small>${tem ? '' : `<div class="obter"><b>Como conseguir</b><span>${txt}</span>${bar}</div>`}${tem || vende ? `<div class="dact">${sel ? `<span class="uso">${I.check}Em uso</span>` : tem ? B('use', 'Usar', 'bl', k + ':' + b.id) : B('buy', `Comprar ${coin(pr)}`, 'wh', k + ':' + b.id, P.coins < pr)}</div>` : ''}${!tem && vende && P.coins < pr ? `<small class="mut">Faltam ${fmt(pr - P.coins)} moedas.</small>` : ''}</aside>`;
}
const ORDEM = b => (b.via?.te !== undefined ? 1 : 0);
act.gear = k => {
  k = k === 'club' || LISTA[k] ? k : 'club';
  const id = (vendo[k] ||= P[k]);
  let g, d;
  if (k === 'club') {
    const l = [...M.CLUBS].sort((a, b) => !!P.clubs[b.id] - !!P.clubs[a.id] || a.rar - b.rar);
    g = l.map(c => {
      const o = P.clubs[c.id];
      return cartao({
        arte: clubSvg(c),
        titulo: c.name,
        sub: o ? `Nível ${o.lv}` : M.RAR[c.rar].n,
        a: 'ver',
        v: 'club:' + c.id,
        sel: c.id === id,
        apagado: !o,
        fim: (P.club === c.id ? `<i class="tq">${I.check}</i>` : '') + (podeMelhorar(c.id) ? `<i class="tu">${I.up}</i>` : ''),
      });
    });
    d = detalheTaco(l.find(c => c.id === id) || l[0]);
  } else {
    g = [...LISTA[k]]
      .sort((a, b) => M.tem(k, b.id) - M.tem(k, a.id) || ORDEM(a) - ORDEM(b))
      .map(b => {
        const tem = M.tem(k, b.id);
        return cartao({
          arte: arte(k, b.id),
          titulo: b.name,
          sub: tem ? 'Na coleção' : b.via?.nv ? `Nível ${b.via.nv}` : b.via?.cq ? 'Conquista' : b.via ? 'Temporada' : coin(PRECO[b.rar]),
          a: 'ver',
          v: k + ':' + b.id,
          sel: b.id === id,
          fim: P[k] === b.id ? `<i class="tq">${I.check}</i>` : tem ? '' : `<i class="tr">${I.lock}</i>`,
        });
      });
    d = detalheVisual(k, LISTA[k].find(b => b.id === id) || LISTA[k][0]);
  }
  janela({
    id: 'colecao',
    titulo: 'Coleção',
    tema: THEMES[P.ult?.ti || 0]?.id || 'bosque',
    topo:
      abas('gear', k, [
        ['club', 'Tacos', Object.keys(P.clubs).filter(podeMelhorar).length || ''],
        ['ball', 'Bolas'],
        ['trail', 'Rastros'],
        ['flag', 'Bandeiras'],
        ['festa', 'Embocada'],
      ]) + `<span class="saldo">${coin(P.coins)}</span>`,
    corpo: `<div class="col"><div class="grid">${g.join('')}</div>${d}</div>`,
  });
  subiu = null;
};
act.ver = v => {
  const [k, i] = v.split(':');
  vendo[k] = i;
  act.gear(k);
};
act.use = v => {
  const [k, i] = v.split(':');
  P[k] = i;
  M.save();
  act.gear(k);
};
act.up = i => {
  if (!M.upgrade(i)) return;
  A.play('up');
  subiu = i;
  act.gear('club');
};
act.buy = v => {
  const [k, i] = v.split(':'),
    b = LISTA[k].find(x => x.id === i),
    pr = PRECO[b.rar];
  if (P.coins < pr || M.tem(k, i) || (b.via && b.via.te === undefined)) return;
  P.coins -= pr;
  P[k + 's'].push(i);
  P[k] = i;
  M.save();
  A.play('coin');
  act.gear(k);
};
registrar({
  id: 'colecao',
  nome: 'Coleção',
  icone: I.iColecao,
  onde: 'menu',
  ordem: 10,
  selo: () => (Object.keys(P.clubs).some(podeMelhorar) ? 'Melhorar' : ''),
  abrir: v => act.gear(v || 'club'),
});
