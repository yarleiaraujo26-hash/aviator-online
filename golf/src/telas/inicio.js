// Início, escolha de mundo e treino.
import { P } from '../meta.js';
import * as M from '../meta.js';
import { HOLES, THEMES, holesOf } from '../holes.js';
import { RUSH_PTS, LIMIT, BURACOS } from '../match.js';

import { I, chestSvg, marcaSvg } from '../icons.js';
import { botaoMudo } from '../acesso/prefs.js';
import { nomeTecla } from '../acesso/teclas.js';
import { prontas } from '../progresso/conquistas.js';
import {
  G,
  $,
  $$,
  act,
  abas,
  barra,
  coin,
  drop,
  esc,
  fmt,
  gramado,
  im,
  janela,
  layer,
  plural,
  registrar,
  telasDe,
  temTela,
} from './base.js';

export const MODE = {
  classic: 'Clássico',
  rush: 'Corrida',
  duelo: 'Duelo',
  elim: 'Eliminação',
  treino: 'Treino',
  sorte: 'Tacada da sorte',
};
const MODOS = [
  ['classic', I.iClassico, `${BURACOS} buracos, 6 jogadores. Menos tacadas vence.`],
  ['rush', I.iCorrida, `${BURACOS} buracos, relógio curto. Menos tacadas, mais pontos.`],
  ['duelo', I.iDuelo, `Um contra um, ${BURACOS} buracos. O vencedor leva quase tudo.`],
  ['elim', I.iElim, 'Seis jogadores. A cada buraco o pior sai, até sobrar um.'],
];
const COVER = ['O moinho', 'Salto do cânion', 'Looping polar', 'Passagem secreta', 'Espiral do farol'].map(n =>
  HOLES.findIndex(h => h.name === n),
);
const capa = i => (COVER[i] >= 0 ? COVER[i] : holesOf(i)[0]);
export const feeOf = M.taxa;
const premio = (i, m) => M.prize(THEMES[i].fee, 1, m === 'duelo' ? 2 : 6) / (feeOf(i) ? 1 : 2);
export const left = ms => {
  const s = Math.max(0, Math.ceil(ms / 1000)),
    h = Math.floor(s / 3600),
    m = Math.floor(s / 60) % 60;
  return h ? `${h}h ${m}min` : m ? `${m}min ${s % 60}s` : `${s}s`;
};
export const dura = min => (min < 60 ? min + ' min' : min / 60 + ' h');

const topbar = () => {
  const l = M.level(),
    pr = prontas().length;
  return `<div class="top"><button class="who" ${temTela('perfil') ? 'data-a="tela" data-v="perfil"' : 'data-a="settings"'} aria-label="Perfil, nível ${l.l}${pr ? `, ${pr} para receber` : ''}"><span class="lv">${l.l}</span><span><b>${esc(P.name)}</b>${barra(l.x, l.need)}</span>${pr ? `<em>${pr}<span> ${pr === 1 ? 'medalha' : 'medalhas'}</span></em>` : ''}</button><span class="sp"></span><span class="pill" title="Moedas">${I.coin}${fmt(P.coins)}</span><button class="pill" data-a="shop" aria-label="${P.gems} gemas, abrir loja">${I.gem}${fmt(P.gems)}</button>${botaoMudo(nomeTecla('mudo'))}<button class="ic" data-a="full" aria-label="Tela cheia" title="Tela cheia">${I.full}</button><button class="ic" data-a="settings" aria-label="Ajustes" title="Ajustes">${I.gear}</button></div>`;
};
const slot = (c, i) => {
  if (!c) return `<div class="slot"><span>${chestSvg('', ['#ffffff', '#ffffff'])}</span></div>`;
  const C = M.CHESTS[c.type],
    s = chestSvg(c.type, C.c),
    r = c.at - Date.now(),
    est = !c.at ? '' : r <= 0 ? 'rdy' : 'abr';
  return `<button class="slot has ${est}" data-a="chest" data-v="${i}" aria-label="${C.n}, ${est === 'rdy' ? 'pronto para abrir' : est ? 'abrindo' : 'fechado'}">${s}<b ${est === 'abr' ? `data-t="${c.at}"` : ''}>${est === 'rdy' ? 'Abrir' : est ? left(r) : dura(C.min)}</b></button>`;
};
// Última escolha, trocada pelo Bosque se o mundo trancou ou ficou caro.
function ultimo() {
  const u = (P.ult ||= { m: 'classic', ti: 0 });
  if (!MODOS.some(m => m[0] === u.m)) u.m = 'classic';
  const ok = THEMES[u.ti] && M.unlocked(u.ti) && P.coins >= feeOf(u.ti);
  return { m: u.m, ti: ok ? u.ti : 0 };
}
const jogar = () => {
  const { m, ti } = ultimo(),
    f = feeOf(ti);
  return `<div class="modos" role="group" aria-label="Modo de jogo">${MODOS.map(([id, ic]) => `<button class="${id === m ? 'a' : ''}" data-a="modo" data-v="${id}" aria-pressed="${id === m}">${ic}<b>${MODE[id]}</b></button>`).join('')}</div>
  <div class="ficha"><p>${MODOS.find(x => x[0] === m)[2]}</p><button class="onde" data-a="worlds" data-v="${m}" aria-label="Mundo: ${THEMES[ti].name}. Trocar"><span class="im" style="${im(capa(ti))}"></span><span class="g"><b>${THEMES[ti].name}</b><small>${f ? `Entrada ${coin(f)}` : 'Entrada grátis'}</small></span><span class="troca">Trocar</span></button>
  <button class="b pri xl" data-a="play" data-v="${m}:${ti}" data-foco>Jogar<small>Prêmio de ${coin(premio(ti, m))}</small></button></div>`;
};
act.modo = v => {
  P.ult = { ...P.ult, m: v };
  M.save();
  const e = $('.jogar');
  if (!e) return;
  e.innerHTML = jogar();
  $(`[data-v="${v}"]`, e).focus();
};
export function home() {
  G.scr = 'home';
  drop('hud', 'big', 'bubs', 'toast', 'hint', 'pw', 'guia', 'licao');
  M.newDay();
  const menu = telasDe('menu'),
    cartaz = telasDe('destaque');
  layer(
    'screen',
    `<div class="home"><h1 class="logo">${marcaSvg}<span>Tacada<br><em>Real</em></span></h1>${topbar()}${
      cartaz.length
        ? `<div class="cartazes">${cartaz.map(t => `<button data-a="tela" data-v="${t.id}">${t.icone}<span><b>${t.nome}</b>${t.resumo ? `<small>${t.resumo()}</small>` : ''}${t.progresso ? barra(t.progresso()) : ''}</span></button>`).join('')}</div>`
        : ''
    }
  <div class="dock"><nav class="nav" aria-label="Menu">${menu
    .map(t => {
      const s = t.selo?.();
      return `<button data-a="tela" data-v="${t.id}">${t.icone}<b>${t.nome}</b>${s ? `<em>${s}</em>` : ''}</button>`;
    })
    .join(
      '',
    )}</nav><div class="lado"><div class="slots" role="group" aria-label="Baús">${P.chests.map(slot).join('')}${P.chests.some(Boolean) ? '' : '<p>Vença partidas para <br>ganhar baús</p>'}</div><div class="jogar">${jogar()}</div></div></div></div>`,
  );
  if (!G.demo) G.startDemo();
}
setInterval(() => {
  if (G.scr !== 'home') return;
  let r = false;
  $$('[data-t]').forEach(e => {
    const q = +e.dataset.t - Date.now();
    if (q <= 0) r = true;
    else e.textContent = left(q);
  });
  if (r && !$('#modal')) home();
}, 1000);
act.close = () => {
  drop('modal');
  if (G.scr === 'home') home();
};
registrar({ id: 'amigos', nome: 'Amigos', icone: I.iAmigos, onde: 'menu', ordem: 50, abrir: () => act.online() });
registrar({ id: 'treino', nome: 'Treino', icone: I.iTreino, onde: 'menu', ordem: 60, abrir: () => act.practice() });

// ----- escolha de mundo -----
act.worlds = m => {
  m = MODE[m] ? m : ultimo().m;
  const u = ultimo(),
    nv = M.level().l;
  janela({
    id: 'mundos',
    titulo: 'Escolha o mundo',
    tema: THEMES[u.ti].id,
    topo: abas(
      'worlds',
      m,
      MODOS.map(x => [x[0], MODE[x[0]]]),
    ),
    corpo: `<div class="worlds">${THEMES.map((t, i) => {
      const f = feeOf(i),
        tranca = !M.unlocked(i),
        falta = !tranca && P.coins < f;
      return `<button class="wd ${tranca ? 'lk' : ''} ${falta ? 'caro' : ''}" style="${gramado(t.id)}" data-a="play" data-v="${m}:${i}" aria-disabled="${tranca || falta}" ${i === u.ti && !tranca && !falta ? 'data-foco' : ''}><span class="im" style="${im(capa(i))}"></span><b>${t.name}</b>${
        tranca
          ? `<span class="fe tr">${I.lock}Abre no nível ${t.level}</span>${barra(nv, t.level)}`
          : `<span class="fe"><span>1º lugar</span>${coin(premio(i, m))}</span><span class="fe"><span>Entrada</span>${f ? coin(f) : 'Grátis'}</span>${falta ? `<span class="fe tr">Faltam ${fmt(f - P.coins)} moedas</span>` : `<span class="vai">Jogar</span>`}`
      }</button>`;
    }).join(
      '',
    )}</div><p class="mut nota">${m === 'rush' ? `${BURACOS} buracos. Em cada um, menos tacadas valem mais pontos: ${RUSH_PTS.join(', ')}.` : m === 'elim' ? 'Até 5 buracos. Sai quem não termina ou usa mais tacadas; no empate, sai quem deixou a primeira tacada mais longe do copo.' : `${BURACOS} buracos, até ${LIMIT} tacadas em cada. Empate se decide em um buraco especial, de uma tacada só.`} Você tem ${coin(P.coins)}</p>`,
  });
};

// ----- treino -----
act.practice = v => {
  const at = THEMES.some(t => t.id === v) ? v : G.match && !G.demo ? G.match.info.theme || THEMES[0].id : THEMES[P.ult?.ti || 0].id;
  janela({
    id: 'treino',
    titulo: 'Treino',
    tema: at,
    fechar: G.scr === 'game' ? 'quit' : 'close',
    topo: abas(
      'practice',
      at,
      THEMES.map(t => [t.id, t.name.split(' ')[0]]),
    ),
    corpo: `<p class="mut">Sem relógio e sem limite de tacadas. Todos os ${plural(HOLES.length, 'buraco está liberado', 'buracos estão liberados')}.</p><div class="holes">${HOLES.map((h, i) => (h.theme === at ? `<button data-a="train" data-v="${i}"><span class="im" style="${im(i)}"></span><b>${h.name}</b><small>Par ${h.par}</small></button>` : '')).join('')}</div>`,
  });
};
