// Coleção: grade à esquerda, detalhe à direita com comparação e próximo nível.
import { P } from '../meta.js';
import * as M from '../meta.js';
import * as A from '../audio.js';
import { BALLS, TRAILS } from '../render.js';
import { THEMES } from '../holes.js';
import { I, clubSvg } from '../icons.js';
import { act, B, abas, barra, bola, cartao, coin, fmt, janela, registrar } from './base.js';

export const podeMelhorar = id => {
  const c = P.clubs[id];
  return c && c.lv < M.MAXLV && c.cards >= M.needCards(c.lv) && P.coins >= M.upCost(c.lv);
};
const PRECO = [150, 600, 1800, 5000],
  ST = [
    ['pw', 'Força', 'bola mais rápida'],
    ['ac', 'Precisão', 'desvio menor'],
    ['gl', 'Guia', 'linha mais longa'],
  ];
export const rastro = t =>
  `<span class="trl" style="background:linear-gradient(90deg,${[...t.c].reverse().join(',')}${t.c.length < 2 ? ',' + t.c[0] : ''})"></span>`;
const rar = r => `<span class="rar" style="--rc:${M.RAR[r].c}">${M.RAR[r].n}</span>`;
const lista = k => (k === 'ball' ? BALLS : TRAILS);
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
function detalheVisual(k, b) {
  const tem = P[k + 's'].includes(b.id),
    sel = P[k] === b.id,
    pr = PRECO[b.rar];
  return `<aside class="det"><div class="palco">${k === 'ball' ? bola(b.id, 'gr') : `<span class="demo">${rastro(b)}${bola(P.ball)}</span>`}</div><div class="dt"><h3>${b.name}</h3>${rar(b.rar)}</div><small class="mut">${k === 'ball' ? 'Bolas' : 'Rastros'} mudam só o visual. Quem muda a jogada é o taco.</small><div class="dact">${sel ? `<span class="uso">${I.check}Em uso</span>` : tem ? B('use', 'Usar', 'bl', k + ':' + b.id) : B('buy', `Comprar ${coin(pr)}`, 'wh', k + ':' + b.id, P.coins < pr)}</div>${!tem && P.coins < pr ? `<small class="mut">Faltam ${fmt(pr - P.coins)} moedas.</small>` : ''}</aside>`;
}
act.gear = k => {
  k = ['club', 'ball', 'trail'].includes(k) ? k : 'club';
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
    g = lista(k).map(b => {
      const tem = P[k + 's'].includes(b.id);
      return cartao({
        arte: k === 'ball' ? bola(b.id) : rastro(b),
        titulo: b.name,
        sub: tem ? (k === 'ball' ? 'Sua' : 'Seu') : coin(PRECO[b.rar]),
        a: 'ver',
        v: k + ':' + b.id,
        sel: b.id === id,
        fim: P[k] === b.id ? `<i class="tq">${I.check}</i>` : '',
      });
    });
    d = detalheVisual(k, lista(k).find(b => b.id === id) || lista(k)[0]);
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
  A.play('win');
  subiu = i;
  act.gear('club');
};
act.buy = v => {
  const [k, i] = v.split(':'),
    pr = PRECO[lista(k).find(x => x.id === i).rar];
  if (P.coins < pr || P[k + 's'].includes(i)) return;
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
