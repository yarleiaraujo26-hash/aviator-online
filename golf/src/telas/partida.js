// Partida: apresentação dos adversários, HUD, cartão entre buracos e resultado final.
import { P } from '../meta.js';
import * as M from '../meta.js';
import * as A from '../audio.js';
import { HOLES, THEMES } from '../holes.js';
import { LIMIT } from '../match.js';
import { PERSONAS, adapta } from '../rivais.js';
import { I, chestSvg, trofeuSvg } from '../icons.js';
import {
  G,
  $,
  $$,
  act,
  B,
  barra,
  bola,
  calmo,
  conta,
  drop,
  esc,
  extrasFinal,
  fmt,
  janela,
  layer,
  metros,
  plural,
  sequencia,
  tempo,
} from './base.js';
import { MODE, feeOf } from './inicio.js';
import { nomeTecla, tecla } from '../acesso/teclas.js';

const pr = n => n + 'º',
  temaDe = m => m.info.theme || m.course.theme;

// ----- adversários -----
export function versus(players, cores, ti, mode, ms) {
  drop('screen');
  janela({
    id: 'vs',
    titulo: `${MODE[mode]}: ${THEMES[ti].name}`,
    tema: THEMES[ti].id,
    tam: 'm',
    fechar: '',
    corpo: `<div class="vs ${players.length === 2 ? 'two' : ''}">${players.map((p, i) => `<div class="esp" style="--pc:${p.color || cores[i]}">${bola(p.skin)}<b>${esc(p.name)}</b>${p.persona ? `<small>${PERSONAS[p.persona].rotulo}</small>` : ''}</div>`).join('')}</div><p class="mut ct">Adversários controlados pelo computador.</p>`,
    pe: `<button class="b pri cont ${calmo() ? '' : 'corre'}" style="--dur:${ms}ms" data-a="vaiJa" data-v="" data-foco><span>Começar</span></button>`,
  });
  const e = $$('.vs > div');
  e.forEach((d, i) => setTimeout(() => (d.classList.remove('esp'), i && A.play('revela')), i * 130));
}

// ----- HUD -----
export const nomeDe = d =>
  d <= -3 ? 'albatroz' : d === -2 ? 'eagle' : d === -1 ? 'birdie' : d === 0 ? 'par' : d === 1 ? 'bogey' : '+' + d;
export function hud(SAY) {
  drop('screen', 'modal', 'bubs');
  const m = G.match,
    solo = m.solo,
    sorte = m.mode === 'sorte';
  layer(
    'hud',
    `<div class="hud"><div class="pl ${m.noDes ? 'metr' : ''}" role="list" aria-label="Placar ao vivo"></div>
  <div class="inf"><div><small>${sorte ? 'Uma chance' : solo ? 'Treino' : m.noDes ? 'Desempate' : `Buraco ${m.i + 1} de ${m.holes.length}`}</small><b>${esc(m.info.name)}</b></div>${solo ? '' : `<div class="tm" aria-label="Tempo restante"><b></b></div><u></u>`}</div>
  <div class="rt">${m.mode === 'treino' ? `<button class="ic" data-a="again" aria-label="Recomeçar" title="Recomeçar (${nomeTecla('refaz')})">${I.redo}</button>` : ''}<button class="ic" data-a="full" aria-label="Tela cheia" title="Tela cheia (${nomeTecla('cheia')})">${I.full}</button><button class="ic" data-a="pause" aria-label="Pausar" title="Pausar (Esc)">${I.pause}</button></div>
  ${sorte ? '<div class="tac" hidden><b></b><span></span></div>' : `<div class="tac"><b>0</b><div><span>tacadas</span><em>${m.noDes ? 'Tacada única' : `Par ${m.info.par}`}</em><small></small></div></div>`}${
    solo
      ? ''
      : `<div class="say"><div class="frs" hidden>${SAY.slice(0, 4)
          .map((s, i) => `<button data-a="say" data-v="${i}">${tecla('frase' + (i + 1))}${s}</button>`)
          .join(
            '',
          )}</div><button class="ic" data-a="falar" aria-expanded="false" aria-label="Frases rápidas" title="Frases rápidas">${I.chat}</button></div>`
  }</div>`,
  );
  if (!solo) {
    const e = $('.pl');
    e.style.height = `calc(var(--passo) * ${m.players.length})`;
    e.innerHTML = m.players
      .map(
        (p, i) =>
          `<div role="listitem" data-p="${esc(p.id)}" class="${p.me ? 'me' : ''}" style="--i:${i};--pc:${p.color}"><i>${i + 1}</i><span>${esc(p.name)}</span><b></b><s><u></u></s></div>`,
      )
      .join('');
    hud.ord = null;
  }
  bars();
}
act.falar = (_, b) => {
  const f = $('.say .frs');
  f.hidden = !f.hidden;
  b.setAttribute('aria-expanded', !f.hidden);
};
// Quanto do caminho até o copo cada bola já fez (0 a 1).
function avanco(m, p) {
  if (p.ball.holed || (p.done && !p.gaveUp)) return 1;
  const g = m.course.guide,
    b = p.ball.p;
  if (!g?.length) return 0;
  let k = 0,
    d = 1e9;
  for (let i = 0; i < g.length; i++) {
    const e = (g[i][0] - b[0]) ** 2 + ((g[i][1] - b[1]) * 2) ** 2 + (g[i][2] - b[2]) ** 2;
    if (e < d) {
      d = e;
      k = i;
    }
  }
  return Math.min(0.97, k / Math.max(1, g.length - 1));
}
const poe = (e, t) => {
  if (e && e.innerHTML !== t) e.innerHTML = t;
};
export function bars() {
  const m = G.match,
    e = $('.pl');
  if (!e || !m) return;
  if (!m.solo) {
    const av = new Map(m.players.map(p => [p, avanco(m, p)]));
    const l = m.sorted();
    const era = hud.ord,
      subiu = era ? l.filter((p, i) => era.indexOf(p.id) > i) : [];
    l.forEach((p, i) => {
      const r = $(`[data-p="${CSS.escape(String(p.id))}"]`, e);
      if (!r) return;
      r.style.setProperty('--i', i);
      r.style.setProperty('--av', av.get(p));
      r.firstChild.textContent = i + 1;
      r.classList.toggle('fim', p.done && !p.gaveUp);
      r.classList.toggle('fora', !!p.gaveUp && !m.noDes);
      r.classList.toggle('caiu', !!p.caiu);
      r.classList.toggle('risco', m.elim && i === l.length - 1 && m.phase === 'play');
      poe($('b', r), m.noDes ? (p.done ? metros(p.gaveUp ? m.longe(p) : 0) : '') : p.gaveUp ? 'fora' : p.strokes + (p.done ? I.check : ''));
      // se quase todos subiram, foi alguém que caiu: destacar todos só distrai
      if (subiu.length < 3 && subiu.includes(p) && m.phase === 'play') {
        r.classList.remove('sobe');
        void r.offsetWidth;
        r.classList.add('sobe');
      }
    });
    hud.ord = l.map(p => p.id);
    const f = $('.inf');
    f.style.setProperty('--r', Math.max(0, Math.min(1, m.left / m.tempo)));
  }
  const n = m.me?.strokes ?? 0,
    t = $('.tac');
  if (m.mode === 'sorte') return;
  const b = $('b', t);
  if (b.textContent !== String(n)) {
    b.textContent = n;
    b.classList.remove('bate');
    void b.offsetWidth;
    if (n) b.classList.add('bate');
  }
  $('span', t).textContent = n === 1 ? 'tacada' : 'tacadas';
  const d = n + 1 - m.info.par,
    vale = m.noDes
      ? 'Vale parar perto'
      : m.me?.done
        ? ''
        : !m.solo && !m.rush && n >= LIMIT - 1
          ? 'Última tacada'
          : n === 0
            ? 'Se entrar: de primeira'
            : `Se entrar: ${nomeDe(d)}`;
  $('small', t).textContent = vale;
  t.classList.toggle('acima', d > 1 && !m.noDes);
}

// ----- cartão entre buracos -----
export const PLACAR = 6000; // sem ninguém tocar em nada, o próximo buraco começa depois disto
const casa = (m, h, c) =>
  !c
    ? '<span class="h vz"></span>'
    : `<span class="h ${!c.ok ? 'miss' : c.s < HOLES[h].par ? (c.s < HOLES[h].par - 1 ? 'u2' : 'u1') : c.s > HOLES[h].par ? 'o1' : ''}"><q>${c.s}</q></span>`;
export function placar(last) {
  const m = G.match;
  if (m.noDes) return placarDes();
  const R = m.rush,
    rk = m.ranking(),
    E = m.elim, // na Eliminação só conta o buraco que acabou
    saiu = E && !m.des && m.fora.at(-1),
    era = p => (E ? 0 : R ? p.pts - p.gain : p.total - p.score),
    agora = p => (E ? p.score : R ? p.pts : p.total),
    antes = m.i && !E ? [...m.players].sort((a, b) => (R ? era(b) - era(a) : era(a) - era(b))) : m.players,
    quem =
      m.me.fora && m.me.fora <= m.i
        ? 'Você está assistindo.'
        : m.me.gaveUp
          ? 'Você não terminou este buraco.'
          : R
            ? `Você fez ${plural(m.me.strokes, 'tacada', 'tacadas')}: mais ${m.me.gain} pontos.`
            : `Você fez ${plural(m.me.score, 'tacada', 'tacadas')}: ${m.me.score === 1 ? 'de primeira' : nomeDe(m.me.score - m.info.par)}.`;
  const vai = !!m.des,
    prox = last ? 'Ver resultado' : vai ? 'Ir para o desempate' : 'Próximo buraco';
  const fim = vai
    ? ` <b>Empate!</b> ${m.des.ps.includes(m.me) ? 'Agora você joga' : 'Agora os empatados jogam'} um buraco especial, com uma tacada só. Fica na frente quem parar mais perto do copo.`
    : !E
      ? ''
      : saiu === m.me
        ? ' Foi o pior resultado: você saiu.'
        : ` ${esc(saiu.name)} saiu${m.players.length > 2 ? '' : ' e você venceu'}.`;
  const j = janela({
    id: 'placar',
    titulo: `Buraco ${m.i + 1}: ${esc(m.info.name)}`,
    tema: temaDe(m),
    tam: m.holes.length > 5 ? 'l' : 'm',
    fechar: '',
    corpo: `<p class="mut">${quem}${fim}</p><div class="cart ${m.holes.length > 5 ? 'longo' : ''}" style="--n:${m.players.length};--c:${m.holes.length}"><div class="cab"><span></span><span>Jogador</span>${m.holes.map((h, i) => `<span class="${i === m.i ? 'on' : ''}">${i + 1}<small>par ${HOLES[h].par}</small></span>`).join('')}<span>${E ? 'Agora' : R ? 'Pontos' : 'Total'}</span></div><div class="lin">${antes
      .map(
        (p, i) =>
          `<div class="${p.me ? 'me' : ''}" data-p="${esc(p.id)}" style="--i:${i};--pc:${p.color}"><b>${i + 1}</b><span class="nm"><i></i>${esc(p.name)}<em></em></span>${m.holes.map((h, k) => (k === m.i ? '<span class="h vz"></span>' : casa(m, h, p.card[k]))).join('')}<strong>${era(p)}</strong></div>`,
      )
      .join('')}</div></div>`,
    pe: G.net
      ? `<p class="esperaR" role="status"></p>${B('segue', prox, 'pri')}`
      : `${G.temRever() ? B('rever', 'Rever', 'wh') : ''}<button class="b pri cont" data-a="${last ? 'final' : 'next'}" data-v="" data-foco><span>${prox}</span></button>`,
  });
  const el = p => $(`.lin [data-p="${CSS.escape(String(p.id))}"]`, j),
    passos = antes.map((p, i) => [
      i ? 85 : 220,
      pulou => {
        const r = el(p);
        if (!r) return;
        const v = r.children[2 + m.i];
        v.outerHTML = casa(m, m.holes[m.i], p.card[m.i]);
        if (!pulou) {
          r.children[2 + m.i].classList.add('surge');
          A.play('revela');
        }
      },
    ]);
  passos.push([
    260,
    pulou =>
      m.players.forEach(p => {
        const t = el(p)?.lastElementChild;
        if (pulou && t) t.textContent = agora(p);
        else conta(t, era(p), agora(p), 380, v => Math.round(v));
      }),
  ]);
  passos.push([
    430,
    () =>
      rk.forEach((p, i) => {
        const r = el(p),
          s = antes.indexOf(p) - i;
        if (!r) return;
        r.style.setProperty('--i', i);
        r.firstChild.textContent = i + 1;
        r.lastElementChild.dataset.fixo = 1;
        r.lastElementChild.textContent = agora(p);
        r.classList.toggle('saiu', p === saiu);
        if (p === saiu) $('em', r).innerHTML = '<span class="menos sai">saiu</span>';
        else if (s && m.i && !E)
          $('em', r).innerHTML = `<span class="${s > 0 ? 'mais' : 'menos'}">${s > 0 ? I.up : I.down}${Math.abs(s)}</span>`;
      }),
  ]);
  sequencia(passos);
  const c = $('.cont', j);
  if (!c) return;
  c.style.setProperty('--dur', PLACAR + 'ms');
  if (!calmo()) c.classList.add('corre');
}
// Desempate: uma linha por jogador, da bola mais perto à mais longe, e o lugar que cada um ganhou
function placarDes() {
  const m = G.match,
    rk = m.ranking(),
    l = [...m.players].sort((a, b) => a.des - b.des || rk.indexOf(a) - rk.indexOf(b)),
    max = Math.max(1, ...l.map(p => p.des)),
    j = janela({
      id: 'placar',
      titulo: `Desempate: ${esc(m.info.name)}`,
      tema: temaDe(m),
      tam: 'm',
      fechar: '',
      corpo: `<p class="mut">${l.includes(m.me) ? `Você ${m.me.des ? `parou a ${metros(m.me.des)} do copo` : 'embocou de primeira'} e ficou em ${pr(rk.indexOf(m.me) + 1)}.` : 'Mais perto do copo fica na frente.'}</p><ol class="desl">${l
        .map(
          p =>
            `<li class="esp ${p.me ? 'me' : ''}" style="--pc:${p.color}"><b>${rk.indexOf(p) + 1}º</b><span>${esc(p.name)}<u style="width:${Math.max(3, (p.des / max) * 100)}%"></u></span><strong>${p.des ? metros(p.des) : 'Embocou!'}</strong></li>`,
        )
        .join('')}</ol>`,
      pe: G.net
        ? `<p class="esperaR" role="status"></p>${B('segue', 'Ver resultado', 'pri')}`
        : `<button class="b pri cont" data-a="final" data-v="" data-foco><span>Ver resultado</span></button>`,
    });
  sequencia(
    $$('.desl li', j)
      .reverse()
      .map(e => [320, pulou => (e.classList.remove('esp'), pulou || A.play('revela'))]),
  );
  const c = $('.cont', j);
  if (c && !calmo()) c.classList.add('corre');
}
act.next = () => {
  drop('modal');
  G.match.start(G.match.i + 1);
};

// ----- resultado final -----
act.final = () => {
  const m = G.match;
  if (m.phase === 'over') return;
  m.phase = 'over';
  const { ctx, net } = G,
    rk = m.ranking(),
    pos = rk.indexOf(m.me) + 1,
    n = rk.length;
  const R = M.premia({ pos, n, modo: m.mode, ti: ctx?.ti, free: ctx?.free, online: !!net });
  if (!net) P.dif = adapta(P.dif, m.mode, pos, n);
  const extras = extrasFinal.flatMap(
    f => f({ pos, n, venceu: R.win, modo: m.mode, mundo: ctx?.ti, tema: m.info.theme, online: !!net, visuais: R.visuais }) || [],
  );
  M.save();
  telaFinal({ m, rk, pos, n, ...R, extras });
};
function telaFinal({ m, rk, pos, n, win, co, xp, ch, cheio, antes, dep, sobe, extras }) {
  const { ctx, net } = G,
    pts = p =>
      (m.elim ? m.rotulo(p) : m.rush ? plural(p.pts, 'ponto', 'pontos') : plural(p.total, 'tacada', 'tacadas')) +
      (p.des === undefined || m.elim ? '' : ` e ${p.des ? metros(p.des) : 'copo'}`),
    nw = THEMES.findIndex(t => t.level > dep.l - sobe && t.level <= dep.l),
    ordem = n > 2 ? [1, 0, 2] : [0, 1],
    premios = [];
  if (co) premios.push(`<div>${I.coin}<span><b data-n="${co}">+${fmt(co)}</b><small>moedas</small></span></div>`);
  premios.push(
    `<div><i class="lvl">${dep.l}</i><span><b data-n="${xp}">+${xp}</b><small>de experiência</small>${barra(sobe ? 0 : antes.x, dep.need, 'cz xp')}</span></div>`,
  );
  if (ch && !cheio)
    premios.push(
      `<div class="bau">${chestSvg(ch, M.CHESTS[ch].c)}<span><b>${M.CHESTS[ch].n}</b><small>está no início, esperando você</small></span></div>`,
    );
  if (cheio)
    premios.push(
      `<div class="av">${chestSvg('madeira', ['#d5dde6', '#a5b3c7'])}<span><b>+${cheio} moedas</b><small>no lugar do baú: seus 4 espaços estão cheios</small></span></div>`,
    );
  if (sobe > 0)
    premios.push(
      `<div class="sub">${I.crown}<span><b>Nível ${dep.l}</b><small>mais ${150 * sobe} moedas e ${5 * sobe} gemas${nw > 0 ? `. Mundo novo: ${THEMES[nw].name}` : ''}</small></span></div>`,
    );
  extras.forEach(x =>
    premios.push(`<div>${x.icone || I.star}<span><b>${x.texto}</b>${x.sub ? `<small>${x.sub}</small>` : ''}</span></div>`),
  );
  const caro = !net && P.coins < feeOf(ctx.ti);
  const j = janela({
    id: 'final',
    titulo: win ? 'Vitória!' : n === 2 ? 'O duelo ficou para a próxima' : `Você ficou em ${pr(pos)}`,
    tema: temaDe(m),
    tam: 'l',
    fechar: '',
    corpo: `<div class="fin"><div class="palc">${
      m.elim && pos > 2
        ? `<div class="vs seis">${rk.map(p => `<div class="${p.fora ? 'saiu' : ''}" style="--pc:${p.color}">${bola(p.skin || 'classica')}<b>${esc(p.name)}</b><small>${pts(p)}</small></div>`).join('')}</div>`
        : `<div class="pod ${n > 2 ? '' : 'dois'}">${ordem
            .map(i => {
              const p = rk[i];
              return `<div class="p${i + 1} ${p.me ? 'me' : ''} esp">${i ? '' : trofeuSvg(1)}${bola(p.skin || 'classica')}<b>${esc(p.name)}</b><span>${pts(p)}</span><i>${i + 1}</i></div>`;
            })
            .join('')}</div>`
    }${
      n > 3 && !(m.elim && pos > 2)
        ? `<ol class="resto esp" start="4">${rk
            .slice(3)
            .map(
              (p, i) =>
                `<li class="${p.me ? 'me' : ''}"><b>${i + 4}</b>${esc(p.name)}<span>${m.elim ? `buraco ${p.fora}` : m.rush ? p.pts : p.total}</span></li>`,
            )
            .join('')}</ol>`
        : ''
    }</div><div class="prem ${premios.length > 4 ? 'muitos' : ''}"><h3>${win ? 'Você ganhou' : 'Você leva'}</h3>${premios.join('')}</div></div>`,
    pe: net
      ? '<p class="esperaR" role="status"></p>' +
        B('revanche', 'Revanche', 'pri') +
        B('lobby', 'Voltar à sala', 'wh') +
        B('quit', 'Início', 'wh')
      : (caro ? B('worlds', 'Escolher outro mundo', 'pri', ctx.mode) : B('play', 'Jogar de novo', 'pri', `${ctx.mode}:${ctx.ti}`)) +
        B('quit', 'Início', 'wh'),
  });
  const pe = [...ordem].sort((a, b) => b - a).map(i => $(`.pod .p${i + 1}`, j)),
    pre = $$('.prem > div', j);
  pre.forEach(e => e.classList.add('esp'));
  const mostra = (e, som) => pulou => {
    e?.classList.remove('esp');
    if (!pulou && som) A.play(som);
  };
  // o pódio já foi apresentado na pista: aqui ele só confirma
  const visto = m.podio && !(m.elim && pos > 2),
    passos = pe.map((e, i) => [visto ? 0 : i ? 300 : 200, mostra(e, !visto && i < pe.length - 1 ? 'revela' : '')]);
  passos.push([
    80,
    pulou => (
      mostra($('.resto', j))(pulou),
      visto || A.play(win ? 'win' : pos <= 3 ? 'holed' : 'lose'),
      win && !visto && A.play('plateia', { k: 1, em: 0.6 })
    ),
  ]);
  pre.forEach(e =>
    passos.push([
      320,
      pulou => {
        mostra(e, 'tick')(pulou);
        const b = $('[data-n]', e),
          x = $('.xp i', e);
        if (b && !pulou) conta(b, 0, +b.dataset.n, 420, v => '+' + fmt(v));
        if (x) x.style.width = (dep.x / dep.need) * 100 + '%';
      },
    ]),
  );
  sequencia(passos);
}
