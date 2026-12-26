import { Stage, LOOK, BALLS, TRAILS, ballTexture } from './render.js';
import { Match, RUSH_PTS, LIMIT } from './match.js';
import { HOLES, THEMES, holesOf } from './holes.js';
import { escolher, adapta, persona } from './rivais.js';
import { Course, BALL_R } from './course.js';
import { newBall, shoot, DT } from './physics.js';
import { Net } from './net.js';
import * as M from './meta.js';
import { P } from './meta.js';
import * as A from './audio.js';
import { I, clubSvg, chestSvg } from './icons.js';

const T = __THUMBS__,
  ui = document.getElementById('ui'),
  cv = document.getElementById('c'),
  $ = (q, r = ui) => r.querySelector(q);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`),
  fmt = n => Math.round(n).toLocaleString('pt-BR'),
  coin = n => `<span class="amt">${I.coin}${fmt(n)}</span>`,
  gem = n => `<span class="amt">${I.gem}${fmt(n)}</span>`;
const pick = a => a[Math.floor(Math.random() * a.length)],
  shuffle = a =>
    a
      .map(v => [Math.random(), v])
      .sort((x, y) => x[0] - y[0])
      .map(x => x[1]);
const SAY = ['Boa tacada!', 'Quase!', 'Ops…', 'Que mira!', 'Foi sorte!', 'Bom jogo!'],
  NAMES = [
    'Bia',
    'Téo',
    'Duda',
    'Caju',
    'Nanda',
    'Zeca',
    'Pipoca',
    'Lulu',
    'Kiko',
    'Mari',
    'Tom',
    'Jade',
    'Rafa',
    'Pingo',
    'Luna',
    'Beto',
    'Cacau',
    'Nico',
  ];
const MODE = { classic: 'Clássico', rush: 'Corrida', duelo: 'Duelo', elim: 'Eliminação', treino: 'Treino', sorte: 'Tacada da sorte' };
M.load();
const stage = new Stage(cv);
stage.setQuality(P.set.q);
A.setVol(P.set.s, P.set.m);
let match = null,
  demo = false,
  net = null,
  room = null,
  aim = null,
  cam = null,
  key = {},
  charge = null,
  spec = null,
  ctx = null,
  scr = 'home',
  netT = 0,
  idle = 0;
const snd = (n, k) => {
  if (!demo) A.play(n, k);
};

// ===== interface: ações por data-a =====
const act = {};
ui.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  A.initAudio();
  A.play('click');
  act[b.dataset.a]?.(b.dataset.v, b);
});
const B = (a, t, c = '', v = '', dis = false) =>
  `<button class="b ${c}" data-a="${a}" data-v="${v}" ${dis ? 'disabled' : ''}>${t}</button>`;
const layer = (id, html) => {
    let e = document.getElementById(id);
    if (!e) {
      e = document.createElement('div');
      e.id = id;
      ui.append(e);
    }
    e.innerHTML = html;
    return e;
  },
  drop = (...ids) => ids.forEach(i => document.getElementById(i)?.remove());
const modal = (t, body, size = '', close = 'close') =>
  layer(
    'modal',
    `<div class="scrim"><section class="panel ${size}" role="dialog" aria-label="${t}"><div class="ph"><h2>${t}</h2>${close ? `<button class="ic" data-a="${close}" aria-label="Fechar">${I.x}</button>` : ''}</div>${body}</section></div>`,
  );
function toast(t, ms = 2200) {
  const e = layer('toast', `<div class="toast" role="status">${t}</div>`);
  clearTimeout(toast.t);
  toast.t = setTimeout(() => e.remove(), ms);
}
function big(t, s = '', ms = 1300) {
  drop('big');
  const e = layer('big', `<div class="big"><div>${t}${s ? `<br><small>${s}</small>` : ''}</div></div>`);
  clearTimeout(big.t);
  big.t = setTimeout(() => e.remove(), ms);
}
act.close = () => {
  drop('modal');
  if (scr === 'home') home();
};

const topbar = () => {
  const l = M.level();
  return `<div class="top"><button class="who" data-a="settings" aria-label="Perfil"><span class="lv">${l.l}</span><span><b>${esc(P.name)}</b><span class="bar" style="display:block"><i style="width:${(l.x / l.need) * 100}%"></i></span></span></button><span class="sp"></span><span class="pill">${I.coin}${fmt(P.coins)}</span><span class="pill">${I.gem}${fmt(P.gems)}</span><button class="ic" data-a="full" aria-label="Tela cheia">${I.full}</button><button class="ic" data-a="settings" aria-label="Ajustes">${I.gear}</button></div>`;
};
const left = ms => {
  const s = Math.max(0, Math.ceil(ms / 1000)),
    h = Math.floor(s / 3600),
    m = Math.floor(s / 60) % 60;
  return h ? `${h}h ${m}min` : m ? `${m}min ${s % 60}s` : `${s}s`;
};
const slot = (c, i) => {
  if (!c) return `<div class="slot">Vença para<br>ganhar baú</div>`;
  const C = M.CHESTS[c.type],
    s = chestSvg(c.type, C.c);
  if (!c.at)
    return `<button class="slot has" data-a="chest" data-v="${i}" aria-label="${C.n}">${s}${C.min < 60 ? C.min + ' min' : C.min / 60 + ' h'}</button>`;
  const r = c.at - Date.now();
  return r <= 0
    ? `<button class="slot has rdy" data-a="chest" data-v="${i}">${s}Abrir!</button>`
    : `<button class="slot has" data-a="chest" data-v="${i}">${s}<span data-t="${c.at}">${left(r)}</span></button>`;
};
const canUp = id => {
  const c = P.clubs[id];
  return c && c.lv < M.MAXLV && c.cards >= M.needCards(c.lv) && P.coins >= M.upCost(c.lv);
};
function home() {
  scr = 'home';
  drop('hud', 'big', 'bubs', 'toast');
  M.newDay();
  const up = Object.keys(P.clubs).some(canUp),
    hr = Date.now() - P.hourly > 36e5,
    dl = P.daily.it.some(i => !i.got && i.p >= M.DAILY.find(d => d.id === i.id).n);
  layer(
    'screen',
    `<div class="home"><h1 class="logo">Tacada<br>Real</h1>${topbar()}<div class="modes">
  <button class="mode m1" data-a="worlds" data-v="classic"><i>${I.flag}</i><span style="margin:0"><b>Clássico</b><span>3 buracos, 6 jogadores. Menos tacadas vence.</span></span></button>
  <button class="mode m2" data-a="worlds" data-v="rush"><i>${I.bolt}</i><span style="margin:0"><b>Corrida</b><span>Bata sem parar e chegue primeiro ao buraco.</span></span></button>
  <button class="mode m3" data-a="worlds" data-v="duelo"><i>${I.vs}</i><span style="margin:0"><b>Duelo</b><span>Um contra um, o vencedor leva tudo.</span></span></button>
  <button class="mode m4" data-a="worlds" data-v="elim"><i>${I.x}</i><span style="margin:0"><b>Eliminação</b><span>A cada buraco sai o pior. Fique até o fim.</span></span></button>
  <div class="mrow">${B('online', I.globe + 'Com amigos', 'wh')}${B('practice', I.redo + 'Treino', 'wh')}</div></div>
  <div class="dock"><nav class="nav"><button data-a="gear" data-v="club" class="${up ? 'dot' : ''}">${I.club}Tacos</button><button data-a="gear" data-v="ball">${I.ball}Bolas</button><button data-a="shop" class="${hr ? 'dot' : ''}">${I.shop}Loja</button><button data-a="daily" class="${dl ? 'dot' : ''}">${I.list}Desafios</button><button data-a="lucky" class="${M.luckyFree() ? 'dot' : ''}">${I.target}Sorte</button></nav><div class="slots">${P.chests.map(slot).join('')}</div></div></div>`,
  );
  if (!demo) startDemo();
}
setInterval(() => {
  if (scr !== 'home') return;
  let r = false;
  ui.querySelectorAll('[data-t]').forEach(e => {
    const q = +e.dataset.t - Date.now();
    if (q <= 0) r = true;
    else e.textContent = left(q);
  });
  if (r && !$('#modal')) home();
}, 1000);
act.full = () => {
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.().catch(() => toast('A tela cheia não está liberada aqui. Tente F11.'));
};
const im = i => (T[i] ? `background-image:url(${T[i]})` : `background:#${LOOK[HOLES[i].theme].g1.toString(16)}`);

// ----- escolha de mundo -----
const COVER = ['O moinho', 'Salto do cânion', 'Looping polar', 'Passagem secreta', 'Espiral do farol'].map(n =>
    HOLES.findIndex(h => h.name === n),
  ),
  feeOf = (i, m) => {
    const f = THEMES[i].fee;
    return i === 0 && P.coins < f ? 0 : f;
  };
act.worlds = m =>
  modal(
    MODE[m],
    `<p class="mut" style="margin:-10px 0 16px">${m === 'rush' ? `Pontos por ordem de chegada: ${RUSH_PTS.join(', ')}.` : m === 'elim' ? 'Seis jogadores, até cinco buracos. Sai quem usar mais tacadas; no empate, quem demorar mais.' : `Até ${LIMIT} tacadas por buraco. Empate se decide no tempo.`}</p><div class="worlds">${THEMES.map(
      (t, i) => {
        const ok = M.unlocked(i),
          f = feeOf(i),
          n = m === 'duelo' ? 2 : 6;
        return `<button class="wd" data-a="play" data-v="${m}:${i}" ${!ok || P.coins < f ? 'disabled' : ''}><span class="im" style="${im(COVER[i])}"></span>${ok ? '' : `<span class="lk">${I.lock}Nível ${t.level}</span>`}<span class="tx"><b>${t.name}</b><span class="fe"><span>Entrada</span>${f ? coin(f) : 'Grátis'}</span><span class="fe"><span>1º lugar</span>${coin(M.prize(t.fee, 1, n) / (f ? 1 : 2))}</span></span></button>`;
      },
    ).join('')}</div>`,
  );
act.play = v => {
  const [m, i] = v.split(':');
  begin(m, +i);
};
function begin(mode, ti) {
  const fee = feeOf(ti);
  if (P.coins < fee) return;
  P.coins -= fee;
  M.save();
  const n = mode === 'duelo' ? 1 : 5,
    players = [meP(), ...escolher(n, { dif: P.dif, mode, ti })];
  const holes = shuffle(holesOf(ti)).slice(0, mode === 'elim' ? n : 3);
  ctx = { mode, ti, fee, free: !fee };
  scr = 'vs';
  drop('screen');
  modal(
    'Procurando adversários',
    `<div class="vs ${n === 1 ? 'two' : ''}">${players.map(() => '<div>…</div>').join('')}</div><p class="mut" style="text-align:center">${THEMES[ti].name}. Adversários controlados pelo computador.</p>`,
    'm',
    '',
  );
  const cs = ['#2f8bff', '#f0463c', '#1fae63', '#a24dff', '#ff8a1f', '#e0479e'],
    el = [...ui.querySelectorAll('.vs div')];
  players.forEach((p, i) =>
    setTimeout(
      () => {
        if (el[i]) {
          el[i].innerHTML = `<i style="background:${p.color || cs[i]}">${esc(p.name[0].toUpperCase())}</i>${esc(p.name)}`;
          A.play(i ? 'tick' : 'click');
        }
      },
      i ? 250 + i * 230 : 0,
    ),
  );
  setTimeout(
    () => {
      drop('modal');
      run({ mode, holes, players });
    },
    900 + n * 230,
  );
}
const meP = () => {
  const f = M.clubFx(P.club, P.clubs[P.club].lv);
  return { id: 'me', name: P.name, me: true, skin: P.ball, k: f.k };
};

// ===== partida =====
function run(o, isDemo = false) {
  demo = isDemo;
  match = new Match({ ...o, on });
  aim = charge = null;
  if (!isDemo) scr = 'game';
  match.start(0);
}
function startDemo() {
  const n = shuffle(NAMES),
    pool = HOLES.map((h, i) => i);
  run(
    {
      mode: 'rush',
      holes: shuffle(pool),
      players: [0, 1, 2, 3].map(i => ({ id: 'b' + i, name: n[i], bot: true, skill: 0.75, skin: BALLS[(i * 2 + 1) % 9].id })),
    },
    true,
  );
}
function lookYaw(p) {
  const c = match.course,
    g = c.guide;
  if (Math.hypot(c.cup[0] - p[0], c.cup[2] - p[2]) < 4) return Math.atan2(c.cup[0] - p[0], -(c.cup[2] - p[2]));
  let bi = 0,
    bd = 1e9;
  g.forEach((q, i) => {
    const d = Math.hypot(q[0] - p[0], (q[1] - p[1]) * 2, q[2] - p[2]);
    if (d < bd) {
      bd = d;
      bi = i;
    }
  });
  let k = bi,
    L = 0;
  while (k < g.length - 1 && L < 3.6) {
    L += Math.hypot(g[k + 1][0] - g[k][0], g[k + 1][2] - g[k][2]);
    k++;
  }
  return Math.atan2(g[k][0] - p[0], -(g[k][2] - p[2]));
}
const TIPS = [
  'Segure o clique na bola, puxe para trás e solte. Arraste fora da bola para girar a câmera.',
  'Também dá para jogar no teclado: gire com <kbd>←</kbd> <kbd>→</kbd> e segure <kbd>Espaço</kbd> para carregar a força.',
  'Solte perto da bola para cancelar a tacada. A roda do mouse aproxima a câmera.',
];
function on(ev, d) {
  const me = match.me;
  if (ev === 'hole') {
    stage.load(match.course);
    stage.clearBalls();
    for (const p of match.players) {
      stage.addBall(p.id, p.skin || 'classica', !p.me, p.name, p.color);
      stage.setTrail(p.id, p.me ? TRAILS.find(t => t.id === P.trail).c : [p.color]);
    }
    if (match.course.decorT) match.course.decorT();
    const c = stage.cs;
    c.autoYaw = null;
    spec = null;
    aim = charge = null;
    cam = { k: 0 };
    c.pitch = 0.62;
    c.dist = 7.5;
    c.yaw = lookYaw(match.course.start);
    if (demo) {
      c.pitch = 0.5;
      c.dist = 15;
    } else {
      hud();
      if (match.solo) match.intro = Math.min(match.intro, 1.2);
    }
    return;
  }
  if (ev === 'say') return bubble(d.p, d.t);
  if (demo) {
    fx(ev, d);
    if (ev === 'close') setTimeout(() => demo && match?.start((match.i + 1) % match.holes.length), 1500);
    return;
  }
  if (ev === 'count') {
    big(d, `${esc(match.info.name)}, par ${match.info.par}`, 800);
    A.play('beep');
  }
  if (ev === 'go') {
    drop('big');
    big(match.solo ? 'Sua vez' : 'Valendo!', '', 700);
    A.play('go');
    const n = P.st.sink + P.st.m;
    if (match.mode !== 'sorte' && (n < 3 || (match.mode === 'treino' && n < 6)))
      hint(TIPS[Math.min(2, match.i + (match.solo ? P.st.sink % 3 : 0))]);
  }
  if (ev === 'tick') A.play('tick');
  if (ev === 'apito' && !me.done) big('Tempo!', me.ball.rest ? '' : 'Esta bola ainda vale', 1500);
  if (ev === 'hurry' && d.p !== me) toast(`${esc(d.p.name)} embocou! ${Math.ceil(match.left)}s para terminar`);
  if (ev === 'shot') {
    if (d.p === me) {
      A.play('hit', d.pow);
      drop('hint');
      net?.send('shot', { n: me.strokes });
    }
    bars();
  }
  if (ev === 'done') {
    bars();
    if (d.p === me) {
      if (net) net.send('done', { strokes: me.strokes, t: match.T, gaveUp: d.gaveUp });
      if (d.gaveUp) {
        if (match.phase === 'play') big('Limite de tacadas', '', 1500);
      } else celebrate(me);
      if (!net && !match.solo && match.phase === 'play' && match.players.some(p => !p.done))
        hint('<kbd>Espaço</kbd> vai direto para o placar');
    }
    if (d.p === me && match.solo && !d.gaveUp) setTimeout(soloEnd, match.mode === 'sorte' ? 300 : 1300, match);
  }
  if (ev === 'ball' && d.p === me) {
    if (d.ev === 'wall') M.track('bounce');
    if (d.ev === 'oob') {
      toast('Fora da pista! Voltando ao último ponto.', 1500);
      if (match.mode === 'sorte') setTimeout(soloEnd, 700, match);
    }
    if (d.ev === 'stop' && match.mode === 'sorte') setTimeout(soloEnd, 500, match);
  }
  if (ev === 'close') closeHole(d.last);
  fx(ev, d);
}
function fx(ev, d) {
  if (ev !== 'ball') return;
  const p = d.p,
    b = p.ball.p,
    me = p.me,
    th = LOOK[match.course.theme] || LOOK.bosque,
    q = [b[0], b[1] - BALL_R, b[2]],
    s = (n, k) => me && snd(n, k);
  switch (d.ev) {
    case 'wall':
      s('wall', d.v);
      if (d.v > 2.5) stage.burst(b, 4, [th.wall, 0xffffff], { v: 1.4, up: 1.6, s: 0.05, life: 0.35 });
      break;
    case 'land':
      s('land', d.v);
      stage.burst(q, 5, [th.g1, 0xffffff], { v: 1.5, up: 1.5, s: 0.06, life: 0.4 });
      break;
    case 'bumper':
      s('bumper');
      stage.burst(b, 10, [0xffc83d, 0xff5a5f, 0xffffff], { v: 3, up: 2, s: 0.07, life: 0.45 });
      match.course.bodies.forEach(k => {
        if (k.look === 'bumper' && Math.hypot(k.pos[0] - b[0], k.pos[2] - b[2]) < 0.9) k.visKick = 1;
      });
      break;
    case 'boost':
      s('boost');
      stage.burst(q, 12, [0x7fe0ff, 0xffffff], { v: 1.6, up: 1.4, s: 0.07 });
      break;
    case 'spring':
      s('spring');
      match.course.zones.forEach(z => {
        if (z.type === 'spring' && Math.hypot(z.x - b[0], z.z - b[2]) < 1) z.kick = 1;
      });
      stage.ripple(q, 0xffd23f);
      break;
    case 'teleIn':
      s('teleIn');
      stage.ripple(q, 0xb06bff, 1);
      break;
    case 'teleOut':
      s('teleOut');
      stage.burst(b, 8, [0xffffff, 0xb06bff], { v: 1.5, up: 1.5 });
      break;
    case 'oob':
      s('oob');
      stage.burst(
        [b[0], stage.landY === -7 ? b[1] : b[1] + 0.1, b[2]],
        14,
        match.course.theme === 'vento' ? [0xffffff, 0x9fd8ff] : [th.land, 0xffffff],
        { v: 2, up: 3.2, s: 0.1 },
      );
      if (me) stage.cs.shake = 0.6;
      break;
    case 'holed': {
      const c = match.course.cup;
      stage.ripple(c, 0xffd23f, 1.6);
      stage.burst([c[0], c[1] + 0.3, c[2]], me ? 90 : 18, [0xff4d6d, 0xffd23f, 0x4be08a, 0x46b9ff, 0xa77bff, 0xffffff], {
        v: 2.6,
        up: 7,
        s: 0.13,
        life: 1.9,
        g: 6,
        flat: 1,
      });
      break;
    }
  }
}
function celebrate(p) {
  const n = p.strokes,
    d = n - match.info.par,
    ace = n === 1;
  A.play(ace ? 'ace' : 'holed');
  if (match.mode !== 'sorte') {
    P.st.sink++;
    M.track('sink');
    if (ace) {
      P.st.ace++;
      M.track('ace');
    }
    if (d < 0) M.track('under');
    if (match.rush) M.track('rush');
    M.save();
  }
  if (match.mode === 'sorte') return;
  const t = ace ? 'De primeira!' : d <= -2 ? 'Eagle!' : d === -1 ? 'Birdie!' : d === 0 ? 'Par!' : d === 1 ? 'Bogey' : 'Embocou';
  big(t, match.rush ? `${p.place}º a chegar` : `${n} ${n > 1 ? 'tacadas' : 'tacada'}`, 1900);
}
const clock = s => (s === Infinity ? '' : `${Math.floor(Math.max(0, s) / 60)}:${String(Math.ceil(Math.max(0, s)) % 60).padStart(2, '0')}`);
function hud() {
  drop('screen', 'modal', 'bubs');
  const m = match,
    solo = m.solo;
  layer(
    'hud',
    `<div class="hud"><div class="pl"></div><div class="inf"><div><small>${m.mode === 'sorte' ? 'Uma chance' : solo ? 'Treino' : `Buraco ${m.i + 1} de ${m.holes.length}`}</small><b>${esc(m.info.name)}</b></div>${m.mode === 'sorte' ? '' : `<div><small>Par</small><b>${m.info.par}</b></div>`}${solo ? '' : `<div class="tm"><b></b></div>`}</div><div class="rt">${m.mode === 'treino' ? `<button class="ic" data-a="again" aria-label="Recomeçar (R)" title="Recomeçar (R)">${I.redo}</button>` : ''}<button class="ic" data-a="full" aria-label="Tela cheia">${I.full}</button><button class="ic" data-a="pause" aria-label="Pausar">${I.pause}</button></div>
  <div class="tac"><b>0</b><span>tacadas</span></div>${
    solo
      ? ''
      : `<div class="say">${SAY.slice(0, 4)
          .map((s, i) => `<button data-a="say" data-v="${i}">${s}</button>`)
          .join('')}</div>`
  }</div>`,
  );
  bars();
}
function bars() {
  const e = $('.pl');
  if (!e || !match) return;
  if (!match.solo)
    e.innerHTML = match
      .sorted()
      .map(
        (p, i) =>
          `<div class="${p.me ? 'me' : ''}"><i style="background:${p.color}">${i + 1}</i><span>${esc(p.name)}</span><b>${p.done && !p.gaveUp ? `${match.rush ? '' : p.strokes + '&nbsp;'}${I.check}` : p.gaveUp ? '–' : p.strokes}</b></div>`,
      )
      .join('');
  const n = match.me?.strokes ?? 0;
  $('.tac b').textContent = n;
  $('.tac span').textContent = n === 1 ? 'tacada' : 'tacadas';
}
function hint(h) {
  layer('hint', `<div class="hint">${h}</div>`);
  clearTimeout(hint.t);
  hint.t = setTimeout(() => drop('hint'), 9000);
}
const bubs = [];
function bubble(p, t) {
  if (demo || !p) return;
  const e = document.createElement('div');
  e.className = 'bub';
  e.textContent = t;
  layerBub().append(e);
  bubs.push({ p, e, t: 2.4 });
}
const layerBub = () => document.getElementById('bubs') || layer('bubs', '');
act.say = i => {
  const now = performance.now();
  if (now - (act.say.t || 0) < 1200) return;
  act.say.t = now;
  if (net) net.send('say', { n: +i });
  else {
    bubble(match.me, SAY[i]);
    const o = match.players.filter(p => p.bot);
    if (Math.random() < 0.4 && o.length) {
      const m = match;
      const q = pick(o);
      setTimeout(() => match === m && bubble(q, pick(persona(q).frases.elogio)), 1100);
    }
  }
};
act.pause = () =>
  modal(
    net ? 'Opções' : 'Pausa',
    `<div class="act" style="flex-direction:column;align-items:stretch">${B('resume', 'Continuar', 'gr')}${B('settings', 'Ajustes e controles', 'wh')}${B('quit', match.solo ? 'Sair' : 'Abandonar partida', 'rd')}</div>${match.solo ? '' : '<p class="mut" style="text-align:center;margin-top:12px">Quem abandona perde a entrada paga.</p>'}`,
    's',
    'resume',
  );
act.resume = () => drop('modal');
act.quit = () => {
  // abandonar conta como derrota: a sequência de vitórias acaba e a entrada não volta
  if (match && !demo && !net && !match.solo && match.phase !== 'over') {
    P.st.m++;
    P.st.streak = 0;
    M.save();
  }
  leaveNet();
  drop('modal', 'hint');
  match = null;
  home();
};
const paused = () => scr === 'game' && !net && !!document.getElementById('modal') && match?.phase === 'play';
act.again = () => {
  drop('modal');
  match.start(0);
};

function closeHole(last) {
  const m = match,
    R = m.rush,
    rk = m.ranking();
  if (!m.me.gaveUp && m.me.place === 1) A.play('coin');
  drop('hint');
  setTimeout(
    () => {
      if (match !== m || scr !== 'game') return;
      drop('big');
      modal(
        `Buraco ${m.i + 1}: ${esc(m.info.name)}`,
        `<table><thead><tr><th></th><th>Jogador</th>${m.holes.map((_, i) => `<th>${i + 1}</th>`).join('')}<th>${R ? 'Pontos' : 'Total'}</th></tr></thead><tbody>${rk
          .map(
            (p, i) =>
              `<tr class="${p.me ? 'me' : ''}"><td>${i + 1}</td><td><i style="background:${p.color}"></i>${esc(p.name)}</td>${m.holes
                .map((h, j) => {
                  const c = p.card[j];
                  if (!c) return '<td>·</td>';
                  if (R) return `<td class="${c.ok ? '' : 'miss'}">${c.ok ? c.t.toFixed(1).replace('.', ',') + 's' : '–'}</td>`;
                  return `<td class="${!c.ok ? 'miss' : c.s < HOLES[h].par ? 'under' : ''}">${c.s}</td>`;
                })
                .join('')}<td>${R ? `${p.pts}${p.gain ? ` <small>+${p.gain}</small>` : ''}` : p.total}</td></tr>`,
          )
          .join(
            '',
          )}</tbody></table>${m.elim ? `<p style="text-align:center;margin-top:10px">${m.fora.at(-1) === m.me ? 'Você foi eliminado' : `${esc(m.fora.at(-1).name)} saiu da partida`}</p>` : ''}${net ? '<p class="mut" style="text-align:center">Continuando em instantes…</p>' : `<div class="act" style="margin-top:14px">${B(last ? 'final' : 'next', last ? 'Ver resultado' : 'Próximo buraco', 'gr')}</div>`}`,
        'm',
        '',
      );
      if (!net) {
        const h = m.i;
        setTimeout(() => {
          if (match === m && m.i === h && m.phase === 'end' && document.getElementById('modal')) last ? act.final() : act.next();
        }, 9000);
      }
    },
    m.players.every(p => p.done && !p.gaveUp) ? 300 : 1100,
  );
}
act.next = () => {
  drop('modal');
  match.start(match.i + 1);
};
act.final = () => {
  const m = match;
  if (m.phase === 'over') return;
  m.phase = 'over';
  const rk = m.ranking(),
    pos = rk.indexOf(m.me) + 1,
    n = rk.length,
    win = pos === 1,
    L0 = M.level().l;
  let co = 0,
    xp = 0,
    ch = null;
  if (!net) {
    co = Math.round(M.prize(THEMES[ctx.ti].fee, pos, n) / (ctx.free ? 2 : 1));
    if (win) {
      ch = M.chestFor(ctx.ti);
      if (!M.giveChest(ch)) ch = 'cheio';
    }
  }
  xp = (n === 2 ? [40, 12] : [50, 35, 26, 16, 12, 10])[pos - 1] + (net ? 0 : ctx.ti * 6);
  P.coins += co;
  P.xp += xp;
  P.st.m++;
  M.track('play');
  if (!net) P.dif = adapta(P.dif, m.mode, pos, n);
  if (win) {
    P.st.w++;
    P.st.streak++;
    P.st.best = Math.max(P.st.best, P.st.streak);
    M.track('win');
  } else P.st.streak = 0;
  const L1 = M.level().l;
  if (L1 > L0) {
    P.gems += 5 * (L1 - L0);
    P.coins += 150 * (L1 - L0);
  }
  M.save();
  A.play(win ? 'win' : pos <= 3 ? 'coin' : 'lose');
  const pod =
    m.elim && pos > 2
      ? `<p style="text-align:center;font-size:19px">Seguem na disputa: ${rk
          .filter(p => !p.fora)
          .map(p => esc(p.name))
          .join(', ')}</p>`
      : n > 2
        ? `<div class="pod">${[1, 0, 2].map(i => `<div class="p${i + 1}"><b>${i + 1}</b>${esc(rk[i].name)}<span>${m.rotulo(rk[i])}</span></div>`).join('')}</div>`
        : `<p style="text-align:center;font-size:19px">${rk.map(p => `${esc(p.name)}: ${m.rotulo(p)}`).join(' · ')}</p>`;
  const nw = THEMES.findIndex((t, i) => t.level > L0 && t.level <= L1);
  modal(
    win ? 'Vitória!' : `${pos}º lugar`,
    `${pod}<div class="rew">${co ? `<span>${I.coin}+${fmt(co)}</span>` : ''}<span>+${xp} XP</span>${ch && ch !== 'cheio' ? `<span style="font-size:18px"><span style="font-size:34px">${chestSvg(ch, M.CHESTS[ch].c)}</span>${M.CHESTS[ch].n}</span>` : ''}</div>${ch === 'cheio' ? '<p class="mut" style="text-align:center">Seus 4 espaços de baú estão cheios. Abra um para voltar a ganhar.</p>' : ''}${L1 > L0 ? `<p style="text-align:center;font-size:18px;margin-bottom:10px">Você chegou ao nível ${L1}! ${gem(5 * (L1 - L0))} ${coin(150 * (L1 - L0))}${nw > 0 ? `<br>Novo mundo: ${THEMES[nw].name}` : ''}</p>` : ''}<div class="act">${net ? B('lobby', 'Voltar à sala', 'gr') : B('play', 'Jogar de novo', 'gr', `${ctx.mode}:${ctx.ti}`, P.coins < feeOf(ctx.ti))}${B('quit', 'Início', 'wh')}</div>`,
    'm',
    '',
  );
};

// ----- treino e tacada da sorte -----
act.practice = () =>
  modal(
    'Treino',
    `<p class="mut" style="margin:-10px 0 14px">Escolha qualquer um dos ${HOLES.length} buracos. Sem relógio e sem limite.</p><div class="holes">${HOLES.map((h, i) => `<button data-a="train" data-v="${i}"><div class="im" style="${im(i)}"></div><span>${h.name}</span></button>`).join('')}</div>`,
  );
act.train = i => {
  drop('modal');
  run({ mode: 'treino', holes: [+i], players: [meP()] });
};
act.trainNext = () => act.train((match.holes[0] + 1) % HOLES.length);
function soloEnd(m) {
  if (match !== m || scr !== 'game' || m.phase === 'over') return;
  if (m.mode === 'treino') {
    if (!m.me.done) return;
    modal(
      esc(m.info.name),
      `<p style="font-size:20px;margin-bottom:16px">${m.me.strokes} ${m.me.strokes > 1 ? 'tacadas' : 'tacada'} em ${m.me.doneT.toFixed(1).replace('.', ',')}s. O par é ${m.info.par}.</p><div class="act">${B('again', 'De novo', 'wh')}${B('trainNext', 'Próximo buraco', 'gr')}${B('practice', 'Escolher', 'wh')}${B('quit', 'Início', 'wh')}</div>`,
      's',
      '',
    );
    return;
  }
  m.phase = 'over';
  const b = m.me.ball,
    c = m.course.cup,
    d = b.holed ? 0 : m.me.ball.safe[2] === m.course.start[2] ? 99 : Math.hypot(b.p[0] - c[0], b.p[2] - c[2]);
  let r, t;
  if (d === 0) {
    r = 'lenda';
    t = 'Na mosca!';
  } else if (d < 0.9) {
    r = 'ouro';
    t = 'No círculo vermelho!';
  } else if (d < 1.8) {
    r = 'prata';
    t = 'No círculo branco!';
  } else if (d < 2.7) {
    r = 'madeira';
    t = 'No círculo azul!';
  } else t = 'Passou longe…';
  if (r) {
    ctx = { loot: M.openChest(r), type: r, t };
    loot();
  } else {
    P.coins += 25;
    M.save();
    A.play('lose');
    modal(
      t,
      `<p style="margin-bottom:16px">Leve ${coin(25)} de consolação e volte amanhã.</p><div class="act">${B('quit', 'Início', 'gr')}</div>`,
      's',
      '',
    );
  }
}
act.lucky = () => {
  const f = M.luckyFree();
  modal(
    'Tacada da sorte',
    `<div class="row">${chestSvg('x', M.CHESTS.lenda.c)}<div class="g">Na bandeira</div><b class="f" style="font-size:20px">Baú lendário</b></div><div class="row">${chestSvg('x', M.CHESTS.ouro.c)}<div class="g">Círculo vermelho</div><b class="f" style="font-size:20px">Baú de ouro</b></div><div class="row">${chestSvg('x', M.CHESTS.prata.c)}<div class="g">Círculo branco</div><b class="f" style="font-size:20px">Baú de prata</b></div><div class="row">${chestSvg('x', M.CHESTS.madeira.c)}<div class="g">Círculo azul</div><b class="f" style="font-size:20px">Baú de madeira</b></div><p class="mut" style="margin:12px 0">Uma tacada só. A primeira do dia é grátis.</p><div class="act">${B('luckyGo', f ? 'Tentar grátis' : `Tentar por ${gem(8)}`, 'gr', '', !f && P.gems < 8)}</div>`,
    's',
  );
};
act.luckyGo = () => {
  if (M.luckyFree()) M.useLucky();
  else if (P.gems >= 8) {
    P.gems -= 8;
    M.save();
  } else return;
  drop('modal');
  const c = new Course(),
    a = Math.random() * 5 - 2.5;
  c.tee(0, 0, -1);
  c.path(0, 0, 0, 0, 3).cap().go(4).go(2.6, { kick: 0.5 }).gap(3, -0.5).end();
  c.rect(-5, -21, 5, -9.6, 0, { open: [[0, 0.4, 9.6]] });
  c.way([0, 0, -12]).hole(a, 0, -15.5 - Math.random() * 1.6);
  const u = c.cup;
  c.decor.push({
    type: 'target',
    x: u[0],
    y: 0,
    z: u[2],
    rings: [
      [2.7, 0x2f8bff],
      [1.8, 0xffffff],
      [0.9, 0xf0463c],
    ],
  });
  c.finish();
  c.theme = pick(THEMES).id;
  c.index = 40;
  c.info = { name: 'Acerte o alvo', par: 1 };
  run({ mode: 'sorte', holes: [0], custom: c, players: [meP()] });
};

// ----- baús -----
function loot() {
  A.play('chest');
  const C = M.CHESTS[ctx.type];
  modal(
    ctx.t || C.n,
    `<div style="font-size:120px;width:120px;margin:-6px auto">${chestSvg('x', C.c, true)}</div><div class="loot">${ctx.loot
      .map((l, i) => {
        const s = `style="animation-delay:${0.25 + i * 0.13}s"`;
        if (l.k === 'coins') return `<div ${s}>${I.coin}${fmt(l.n)}</div>`;
        if (l.k === 'gems') return `<div ${s}>${I.gem}${l.n}</div>`;
        if (l.k === 'club') {
          const c = M.CLUBS.find(x => x.id === l.id);
          return `<div ${s} class="${l.isNew ? 'new' : ''}">${clubSvg(c)}<small>${c.name}${l.isNew ? ' (novo!)' : ''}</small>x${l.n}</div>`;
        }
        const b = (l.k === 'ball' ? BALLS : TRAILS).find(x => x.id === l.id);
        return `<div ${s} class="new">${l.k === 'ball' ? sph(b.id) : trl(b)}<small>${b.name} (novo!)</small></div>`;
      })
      .join('')}</div><div class="act">${B(scr === 'game' ? 'quit' : 'close', 'Guardar', 'gr')}</div>`,
    'm',
    '',
  );
}
act.chest = i => {
  const c = P.chests[i],
    C = M.CHESTS[c.type];
  if (c.at && c.at <= Date.now()) {
    P.chests[i] = null;
    ctx = { loot: M.openChest(c.type), type: c.type };
    return loot();
  }
  const busy = P.chests.some(x => x?.at && x.at > Date.now());
  const g = c.at ? M.rushGems(c) : Math.max(1, Math.ceil(C.min / 8));
  modal(
    C.n,
    `<div class="row">${chestSvg('x', C.c)}<div class="g">${coin(C.coins[0])} a ${coin(C.coins[1])}<br>${C.cards} cartas de tacos<br>Chance de lendário: ${C.odds[3]}% por carta</div></div><div class="act">${c.at ? `<p style="width:100%;text-align:center">Abre em ${left(c.at - Date.now())}</p>` : B('unlock', busy ? 'Outro baú está abrindo' : `Abrir em ${C.min < 60 ? C.min + ' min' : C.min / 60 + ' h'}`, 'gr', i, busy)}${B('rushC', `Abrir já por ${gem(g)}`, '', i, P.gems < g)}</div>`,
    's',
  );
};
act.unlock = i => {
  P.chests[i].at = Date.now() + M.CHESTS[P.chests[i].type].min * 6e4;
  M.save();
  act.close();
};
act.rushC = i => {
  const c = P.chests[i],
    g = c.at ? M.rushGems(c) : Math.max(1, Math.ceil(M.CHESTS[c.type].min / 8));
  if (P.gems < g) return;
  P.gems -= g;
  P.chests[i] = null;
  ctx = { loot: M.openChest(c.type), type: c.type };
  loot();
};

// ----- coleção -----
const prev = {},
  sph = id => `<span class="sph" style="background-image:url(${(prev[id] ||= ballTexture(id).image.toDataURL())})"></span>`,
  trl = t =>
    `<span class="trl" style="background:linear-gradient(90deg,${[...t.c].reverse().join(',')}${t.c.length < 2 ? ',' + t.c[0] : ''});outline:${t.id === 'nuvem' ? '2px solid #cddbec' : 0}"></span>`,
  rar = r => `<span class="rar" style="background:${M.RAR[r].c}">${M.RAR[r].n}</span>`;
act.gear = k => {
  const tabs = `<div class="tabs">${[
    ['club', 'Tacos'],
    ['ball', 'Bolas'],
    ['trail', 'Rastros'],
  ]
    .map(([i, t]) => `<button class="${i === k ? 'a' : ''}" data-a="gear" data-v="${i}">${t}</button>`)
    .join('')}<span class="sp"></span>${coin(P.coins)}</div>`;
  let g;
  if (k === 'club')
    g = [...M.CLUBS]
      .sort((a, b) => !!P.clubs[b.id] - !!P.clubs[a.id])
      .map(c => {
        const o = P.clubs[c.id],
          lv = o?.lv || 1,
          need = M.needCards(lv),
          sel = P.club === c.id;
        return `<div class="it ${sel ? 'sel' : ''} ${o ? '' : 'off'}"><span class="cl">${clubSvg(c)}</span><b>${c.name}</b>${rar(c.rar)}${[
          ['pw', 'Força'],
          ['ac', 'Precisão'],
          ['gl', 'Guia'],
        ]
          .map(([s, t]) => `<div class="st">${t}<s><i style="width:${M.stat(c, s, lv)}%"></i></s>${M.stat(c, s, lv)}</div>`)
          .join(
            '',
          )}${o ? `<small>Nível ${lv}${lv < M.MAXLV ? `, ${o.cards}/${need} cartas` : ' (máximo)'}</small>${sel ? '<b style="font-size:16px;color:#127a43">Em uso</b>' : B('use', 'Usar', 'bl sm', 'club:' + c.id)}${lv < M.MAXLV && o.cards >= need ? B('up', `Melhorar ${coin(M.upCost(lv))}`, 'gr sm', c.id, !canUp(c.id)) : ''}` : '<small>Encontre nos baús</small>'}</div>`;
      })
      .join('');
  else
    g = (k === 'ball' ? BALLS : TRAILS)
      .map(b => {
        const own = P[k + 's'].includes(b.id),
          sel = P[k] === b.id,
          pr = [150, 600, 1800, 5000][b.rar];
        return `<div class="it ${sel ? 'sel' : ''}">${k === 'ball' ? sph(b.id) : trl(b)}<b>${b.name}</b>${rar(b.rar)}${sel ? '<b style="font-size:16px;color:#127a43">Em uso</b>' : own ? B('use', 'Usar', 'bl sm', k + ':' + b.id) : B('buy', coin(pr), 'sm', k + ':' + b.id, P.coins < pr)}</div>`;
      })
      .join('');
  modal(
    'Coleção',
    tabs +
      `<div class="grid">${g}</div>${k === 'club' ? '' : '<p class="mut" style="margin-top:12px">Bolas e rastros mudam só o visual. O que muda o jogo é o taco.</p>'}`,
  );
};
act.use = v => {
  const [k, i] = v.split(':');
  P[k] = i;
  M.save();
  act.gear(k);
};
act.up = i => {
  if (M.upgrade(i)) {
    A.play('win');
    act.gear('club');
  }
};
act.buy = v => {
  const [k, i] = v.split(':'),
    b = (k === 'ball' ? BALLS : TRAILS).find(x => x.id === i),
    pr = [150, 600, 1800, 5000][b.rar];
  if (P.coins < pr || P[k + 's'].includes(i)) return;
  P.coins -= pr;
  P[k + 's'].push(i);
  P[k] = i;
  M.save();
  A.play('coin');
  act.gear(k);
};
act.shop = () => {
  const w = P.hourly + 36e5 - Date.now(),
    pr = { madeira: 3, prata: 10, ouro: 28, lenda: 75 };
  modal(
    'Loja',
    `<div class="row">${I.coin}<div class="g"><h3>100 moedas por hora</h3><span class="mut">Volte sempre que quiser.</span></div>${B('hour', w > 0 ? left(w) : 'Pegar', 'gr', '', w > 0)}</div>${Object.entries(
      M.CHESTS,
    )
      .map(
        ([k, c]) =>
          `<div class="row">${chestSvg(k, c.c)}<div class="g"><h3>${c.n}</h3><span class="mut">${fmt(c.coins[0])} a ${fmt(c.coins[1])} moedas, ${c.cards} cartas</span></div>${B('buyC', gem(pr[k]), '', k + ':' + pr[k], P.gems < pr[k])}</div>`,
      )
      .join(
        '',
      )}<div class="row">${I.gem}<div class="g"><h3>500 moedas</h3><span class="mut">Troque gemas por moedas.</span></div>${B('swap', gem(12), '', '', P.gems < 12)}</div><p class="mut">Não há compras com dinheiro real. Gemas vêm de baús e de subir de nível. Você tem ${P.gems}.</p>`,
    'm',
  );
};
act.hour = () => {
  if (Date.now() - P.hourly < 36e5) return;
  P.hourly = Date.now();
  P.coins += 100;
  M.save();
  A.play('coin');
  act.shop();
};
act.swap = () => {
  if (P.gems < 12) return;
  P.gems -= 12;
  P.coins += 500;
  M.save();
  A.play('coin');
  act.shop();
};
act.buyC = v => {
  const [k, g] = v.split(':');
  if (P.gems < +g) return;
  P.gems -= +g;
  ctx = { loot: M.openChest(k), type: k };
  loot();
};
act.daily = () =>
  modal(
    'Desafios do dia',
    P.daily.it
      .map((i, n) => {
        const d = M.DAILY.find(x => x.id === i.id),
          ok = i.p >= d.n;
        return `<div class="row">${chestSvg('x', M.CHESTS[d.r].c)}<div class="g"><h3>${d.t}</h3><div class="bar"><i style="width:${(i.p / d.n) * 100}%"></i></div><small class="mut">${i.p} de ${d.n}</small></div>${i.got ? '<b class="f">Recebido</b>' : B('claim', 'Receber', 'gr', n, !ok)}</div>`;
      })
      .join('') +
      `<p class="mut">Trocam à meia-noite. Suas marcas: ${P.st.w} vitórias em ${P.st.m} partidas, ${P.st.ace} de primeira, melhor sequência ${P.st.best}.</p>`,
    'm',
  );
act.claim = n => {
  const i = P.daily.it[n];
  if (i.got) return;
  i.got = true;
  const r = M.DAILY.find(x => x.id === i.id).r;
  ctx = { loot: M.openChest(r), type: r };
  loot();
};

// ----- ajustes -----
act.settings = () => {
  const s = P.set,
    sg = (k, o) =>
      `<div class="seg">${o.map(([v, t]) => `<button class="${String(s[k]) === String(v) ? 'a' : ''}" data-a="opt" data-v="${k}:${v}">${t}</button>`).join('')}</div>`;
  const m = modal(
    'Ajustes',
    `<label class="set"><span>Seu nome</span><input id="nome" type="text" maxlength="14" value="${esc(P.name)}"></label><label class="set"><span>Efeitos sonoros</span><input id="vs" type="range" min="0" max="1" step=".05" value="${s.s}"></label><label class="set"><span>Música</span><input id="vm" type="range" min="0" max="1" step=".05" value="${s.m}"></label><div style="display:flex;align-items:center;gap:14px;padding:8px 0"><span style="flex:1">Gráficos</span>${sg(
      'q',
      [
        [0, 'Leve'],
        [1, 'Médio'],
        [2, 'Alto'],
      ],
    )}</div><h3 style="margin:16px 0 8px">Controles</h3><table><tbody>${[
      ['Puxar a bola e soltar', 'Mirar e bater'],
      ['Arrastar fora da bola, botão direito', 'Girar a câmera'],
      ['Roda do mouse', 'Aproximar e afastar'],
      ['Setas ou A e D (Shift = fino)', 'Mirar pelo teclado'],
      ['Segurar Espaço', 'Carregar a força'],
      ['Esc', 'Cancelar tacada ou pausar'],
      ['1 a 4', 'Frases rápidas'],
    ]
      .map(
        r =>
          `<tr><td style="font:inherit;width:auto;text-align:left">${r[0]}</td><td style="font:inherit;text-align:left">${r[1]}</td></tr>`,
      )
      .join('')}</tbody></table>`,
    'm',
    scr === 'game' ? 'resume' : 'close',
  );
  $('#nome', m).oninput = e => {
    P.name = e.target.value.trim() || 'Jogador';
    M.save();
  };
  for (const [i, k] of [
    ['vs', 's'],
    ['vm', 'm'],
  ])
    $('#' + i, m).oninput = e => {
      s[k] = +e.target.value;
      A.setVol(s.s, s.m);
      M.save();
    };
};
act.opt = v => {
  const [k, x] = v.split(':');
  P.set[k] = +x;
  M.save();
  if (k === 'q') stage.setQuality(+x);
  act.settings();
};

// ===== online =====
act.online = () => {
  modal(
    'Jogar com amigos',
    `<p class="mut" style="margin:-8px 0 16px">Crie uma sala e passe o código, ou entre na sala de alguém. Até 6 pessoas.</p><div class="act" style="margin-bottom:18px">${B('mk', 'Criar sala Clássico', 'gr', 'classic')}${B('mk', 'Criar sala Corrida', 'rd', 'rush')}</div><div class="act" style="align-items:center"><input id="cod" type="text" maxlength="4" placeholder="Código" aria-label="Código da sala" style="text-transform:uppercase;width:150px;text-align:center">${B('join', 'Entrar', 'bl')}</div><p id="oe" style="text-align:center;margin-top:14px;color:#c22a21" role="alert"></p>`,
    'm',
  );
};
const oerr = e => {
  const o = $('#oe');
  if (o)
    o.textContent =
      e.message === 'offline'
        ? 'As salas online precisam do servidor do jogo: rode "npm start" no projeto e abra pelo endereço dele.'
        : e.message.includes('timed out')
          ? 'O servidor não respondeu. Tente de novo.'
          : e.message;
};
async function go(ev, d) {
  try {
    net ||= new Net(onNet);
    await net.connect();
    room = await net.ask(ev, { ...d, name: P.name, skin: P.ball });
    lobby();
  } catch (e) {
    leaveNet();
    oerr(e);
  }
}
act.mk = m => go('create', { mode: m, theme: -1 });
act.join = () => {
  const c = $('#cod').value.trim();
  if (c.length === 4) go('join', { code: c });
  else oerr(new Error('O código tem 4 letras ou números.'));
};
function lobby() {
  scr = 'lobby';
  const host = room.host === net.s.id;
  modal(
    `Sala ${MODE[room.mode]}`,
    `<div class="code">${room.code}</div><div class="vs">${[...Array(6)]
      .map((_, i) => {
        const p = room.players[i];
        return p
          ? `<div><i style="background:${['#2f8bff', '#f0463c', '#1fae63', '#a24dff', '#ff8a1f', '#e0479e'][i]}">${esc(p.name[0])}</i>${esc(p.name)}${p.id === room.host ? '<small class="mut">anfitrião</small>' : ''}</div>`
          : '<div class="mut">Vaga</div>';
      })
      .join(
        '',
      )}</div><div class="act">${host ? B('startR', 'Começar', 'gr') : '<p>Esperando o anfitrião começar…</p>'}${B('quit', 'Sair da sala', 'wh')}</div>`,
    'm',
    '',
  );
  if (!demo) startDemo();
}
act.startR = () => net.send('start');
act.lobby = () => {
  match = null;
  drop('hud', 'big', 'bubs');
  startDemo();
  lobby();
};
function leaveNet() {
  const n = net;
  net = null;
  room = null;
  n?.leave();
}
function onNet(ev, d) {
  if (!net) return;
  if (ev === 'off') {
    leaveNet();
    if (scr === 'game' || scr === 'lobby') {
      match = null;
      drop('modal');
      home();
      toast('A conexão com a sala caiu.');
    }
    return;
  }
  if (ev === 'room') {
    room = d;
    if (scr === 'lobby' && !d.playing) lobby();
    return;
  }
  if (ev === 'hole') {
    if (d.i === 0 || !match || demo) {
      const me = net.s.id;
      run({
        mode: d.mode,
        holes: d.holes,
        net: true,
        players: room.players.map(p =>
          p.id === me ? { ...meP(), id: p.id, k: 1 } : { id: p.id, name: p.name, skin: p.skin, remote: true },
        ),
      });
      match.intro = 4.4;
    } else {
      drop('modal');
      match.start(d.i, 1);
    }
    return;
  }
  if (!match || demo) return;
  const p = match.players.find(x => x.id === d?.id);
  if (ev === 'pos' && p?.remote) p.net = d.d;
  if (ev === 'shot' && p) {
    p.strokes = d.n;
    bars();
  }
  if (ev === 'done' && p && !p.me) {
    p.strokes = d.strokes;
    match.finish(p, d.gaveUp);
    p.doneT = d.t;
    if (!d.gaveUp) on('ball', { p, ev: 'holed' });
    bars();
  }
  if (ev === 'say' && p) bubble(p, SAY[d.n]);
  if (ev === 'left' && p) {
    toast(`${esc(p.name)} saiu`);
    match.finish(p, true);
  }
  if (ev === 'close') {
    for (const f of d.fim) {
      const q = match.players.find(x => x.id === f.id);
      if (q) {
        q.strokes = f.strokes;
        q.doneT = f.t;
        q.gaveUp = f.gaveUp;
        q.done = true;
      }
    }
    match.players
      .filter(q => q.done && !q.gaveUp)
      .sort((a, b) => a.doneT - b.doneT)
      .forEach((q, i) => (q.place = i + 1));
    match.close();
  }
  if (ev === 'over') act.final();
}

// ===== controles =====
const DEAD = 16,
  ballScr = () => stage.project(match.me.ball.p),
  canAim = () => scr === 'game' && !demo && match?.canShoot() && !document.getElementById('modal');
const pull = (dx, dy) => {
  const L = Math.hypot(dx, dy),
    pw = Math.max(0, Math.min(1, (L - DEAD) / (Math.min(innerHeight, 900) * 0.3))),
    y = stage.cs.yaw,
    sy = dy / Math.max(0.45, Math.sin(stage.cs.pitch));
  const f = sy,
    r = -dx;
  return { pw, a: y + Math.atan2(r, f) };
};
let drag = null;
cv.addEventListener('pointerdown', e => {
  A.initAudio();
  cv.focus({ preventScroll: true });
  if (match?.phase === 'intro' && !demo) match.skipIntro();
  if (scr !== 'game') return;
  cv.setPointerCapture(e.pointerId);
  if (aim && e.button === 2) {
    aim = null;
    stage.hideAim();
    return;
  }
  if (e.button === 0 && canAim()) {
    const b = ballScr();
    if (Math.hypot(e.clientX - b.x, e.clientY - b.y) < Math.max(56, innerHeight * 0.085)) {
      aim = { id: e.pointerId, bx: b.x, by: b.y, pw: 0, a: stage.cs.yaw };
      charge = null;
      stage.cs.autoYaw = null;
      return;
    }
  }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
cv.addEventListener('pointermove', e => {
  if (aim && aim.id === e.pointerId) {
    Object.assign(aim, pull(e.clientX - aim.bx, e.clientY - aim.by));
    aim.x = e.clientX;
    aim.y = e.clientY;
    return;
  }
  if (drag && drag.id === e.pointerId) {
    const c = stage.cs;
    c.yaw -= (e.clientX - drag.x) * 0.006;
    c.pitch = Math.max(0.2, Math.min(1.35, c.pitch + (e.clientY - drag.y) * 0.004));
    c.autoYaw = null;
    drag.x = e.clientX;
    drag.y = e.clientY;
  } else if (scr === 'game') {
    const b = canAim() && ballScr();
    cv.style.cursor = b && Math.hypot(e.clientX - b.x, e.clientY - b.y) < 60 ? 'grab' : 'default';
  }
});
const up = e => {
  if (aim && aim.id === e.pointerId) {
    const s = aim;
    aim = null;
    stage.hideAim();
    if (s.pw > 0.01 && canAim()) match.hit(match.me, s.a, s.pw, M.clubFx(P.club, P.clubs[P.club].lv).spread * (net ? 0.5 : 1));
  }
  if (drag?.id === e.pointerId) drag = null;
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', () => {
  aim = drag = null;
  stage.hideAim();
});
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener(
  'wheel',
  e => {
    if (scr === 'game') {
      stage.cs.dist = Math.max(3.2, Math.min(18, stage.cs.dist * (1 + Math.sign(e.deltaY) * 0.1)));
      e.preventDefault();
    }
  },
  { passive: false },
);
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (scr !== 'game' || demo) {
    if (e.key === 'Escape' && $('#modal') && scr === 'home') act.close();
    return;
  }
  key[e.code] = true;
  const md = document.getElementById('modal');
  if (e.code === 'Escape') {
    if (charge || aim) {
      charge = aim = null;
      stage.hideAim();
    } else if (md && match.phase !== 'end' && match.phase !== 'over') act.resume();
    else if (!md) act.pause();
  }
  if (md) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'Space' && !e.repeat) {
    if (match.phase === 'intro') match.skipIntro();
    else if (match.me?.done) match.pular();
    else if (canAim() && !aim) {
      document.activeElement?.blur?.();
      charge = { t: 0, pw: 0 };
      stage.cs.autoYaw = null;
    }
  }
  if (/^Digit[1-4]$/.test(e.code) && !match.solo) act.say(+e.code[5] - 1);
  if (e.code === 'KeyR' && match.mode === 'treino') act.again();
  if (e.code === 'KeyF') act.full();
});
addEventListener('keyup', e => {
  key[e.code] = false;
  if (e.code === 'Space' && charge) {
    const s = charge;
    charge = null;
    stage.hideAim();
    if (canAim() && s.pw > 0.02) match.hit(match.me, stage.cs.yaw, s.pw, M.clubFx(P.club, P.clubs[P.club].lv).spread * (net ? 0.5 : 1));
  }
});
addEventListener('blur', () => {
  key = {};
  charge = null;
});

function guide(ang, pow) {
  const f = M.clubFx(P.club, P.clubs[P.club].lv),
    b = newBall(match.me.ball.p),
    out = [];
  b.surf = match.me.ball.surf;
  shoot(b, ang, pow, match.me.k);
  let L = 0,
    last = [...b.p],
    t = match.T,
    max = f.guide * (0.35 + 0.65 * pow);
  for (let i = 0; i < 700 && L < max; i++) {
    t += DT;
    match.sim.setTime(t);
    match.sim.step(b);
    if (b.rest || b.oob || b.holed || b.tele) break;
    const d = Math.hypot(b.p[0] - last[0], b.p[1] - last[1], b.p[2] - last[2]);
    if (d > 0.24) {
      L += d;
      last = [...b.p];
      out.push(last);
    }
  }
  return { out, spread: f.spread * (0.3 + 0.7 * pow) };
}

// ===== laço principal =====
let prevT = performance.now();
function tick(dt) {
  if (!match) {
    stage.frame(dt, 0);
    return;
  }
  const m = match,
    me = m.me,
    c = stage.cs;
  if (!paused()) m.update(dt);
  if (match !== m) return;
  // bolas
  for (const p of m.players) {
    const b = p.ball;
    if (p.remote && p.net) {
      const n = p.net,
        k = Math.min(1, dt * 14),
        v = [0, 1, 2].map(i => {
          const d = n[i] + n[i + 3] * 0.05 - b.p[i];
          const s = Math.abs(d) > 4 ? d : d * k;
          b.p[i] += s;
          return s / Math.max(dt, 1e-3);
        });
      b.v = v;
    }
    stage.moveBall(p.id, b.p, b.v, dt, !b.tele && !(b.holed && p.done) && !(p.remote && p.done));
  }
  if (net && m.phase === 'play' && me && (netT += dt) > 0.066) {
    netT = 0;
    const b = me.ball;
    net.send(
      'pos',
      [...b.p, ...b.v].map(x => +x.toFixed(3)),
    );
  }
  // câmera
  let tg = me?.ball.p;
  if (demo) {
    const u = m.course.bounds;
    c.yaw += dt * 0.09;
    c.ahead = 0;
    tg = [(u.x0 + u.x1) / 2, 0.4, (u.z0 + u.z1) / 2];
    c.dist = Math.max(11, Math.hypot(u.x1 - u.x0, u.z1 - u.z0) * 0.86);
    c.tgt.set(...tg);
    const px = innerWidth > 900 ? 0.12 : 0;
    stage.cam.setViewOffset(innerWidth, innerHeight, px * innerWidth, innerHeight * 0.03, innerWidth, innerHeight);
  } else {
    if (stage.cam.view) stage.cam.clearViewOffset();
    c.ahead = 1.2;
    if (m.phase === 'intro' && !m.solo) {
      cam.k = Math.min(1, cam.k + dt / 2.7);
      const g = m.course.guide,
        u = 1 - (cam.k < 0.5 ? 2 * cam.k * cam.k : 1 - (2 - 2 * cam.k) ** 2 / 2),
        f = u * (g.length - 1),
        i = Math.floor(f),
        q = g[Math.min(i + 1, g.length - 1)],
        r = f - i;
      tg = g[i].map((v, j) => v + (q[j] - v) * r);
    } else if (me.done) {
      if (!spec || spec.done) spec = m.players.find(p => !p.done && p !== me) || (spec ?? me);
      if (m.phase === 'play' && spec !== me && m.T - me.doneT > 1.8) tg = spec.ball.p;
      else tg = m.course.cup;
    }
    const sp = Math.hypot(...me.ball.v);
    if (!me.ball.rest && !me.done && sp > 1.5 && !drag && c.autoYaw === null) {
      let d = (Math.atan2(me.ball.v[0], -me.ball.v[2]) - c.yaw) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      if (Math.abs(d) < 2.2) c.yaw += d * Math.min(1, dt * 0.7);
    }
    const w = me.ball.rest;
    if (w && !tick.was && !me.done && m.phase === 'play' && !drag) c.autoYaw = lookYaw(me.ball.p);
    tick.was = w;
    const k = 1 - Math.exp(-dt * (me.ball.tele ? 3 : 9));
    c.tgt.x += (tg[0] - c.tgt.x) * k;
    c.tgt.y += (tg[1] - c.tgt.y) * k;
    c.tgt.z += (tg[2] - c.tgt.z) * k;
    if (cam && cam.k === 0) c.tgt.set(...tg);
    const fine = key.ShiftLeft || key.ShiftRight ? 0.25 : 1;
    if (key.ArrowLeft || key.KeyA) {
      c.yaw -= dt * 1.5 * fine;
      c.autoYaw = null;
    }
    if (key.ArrowRight || key.KeyD) {
      c.yaw += dt * 1.5 * fine;
      c.autoYaw = null;
    }
    if (key.ArrowUp || key.KeyW) c.pitch = Math.min(1.35, c.pitch + dt);
    if (key.ArrowDown || key.KeyS) c.pitch = Math.max(0.2, c.pitch - dt);
    // mira
    if (charge) {
      charge.t += dt;
      const u = (charge.t / 1.25) % 2;
      charge.pw = u < 1 ? u : 2 - u;
    }
    const s = aim ? (aim.pw > 0 ? { a: aim.a, pw: aim.pw } : null) : charge ? { a: c.yaw, pw: charge.pw } : null;
    if (s && canAim()) {
      const g = guide(s.a, s.pw),
        b = ballScr();
      stage.showAim(me.ball.p, s.a, s.pw, g.out, g.spread);
      const e = document.getElementById('pw') || layer('pw', '<div class="pw"><i></i><b></b></div>'),
        q = e.firstChild;
      q.style.left = b.x + 'px';
      q.style.top = Math.max(100, Math.min(innerHeight - 100, b.y)) + 'px';
      q.firstChild.style.height = 162 * s.pw + 'px';
      q.lastChild.textContent = Math.round(s.pw * 100);
    } else {
      drop('pw');
      stage.showReady(me.ball.p, canAim());
    }
    const tm = $('.tm');
    if (tm && !m.solo) {
      const t = clock(m.left);
      if (tm.firstChild.textContent !== t) tm.firstChild.textContent = t;
      tm.classList.toggle('hot', m.left < 11);
    }
    if ((idle += dt) > 0.5) {
      idle = 0;
      if (m.phase === 'play') bars();
    }
  }
  for (let i = bubs.length - 1; i >= 0; i--) {
    const q = bubs[i];
    q.t -= dt;
    const s = stage.project([q.p.ball.p[0], q.p.ball.p[1] + 0.95, q.p.ball.p[2]]);
    q.e.style.left = Math.max(80, Math.min(innerWidth - 80, s.x)) + 'px';
    q.e.style.top = Math.max(110, Math.min(innerHeight - 30, s.y)) + 'px';
    q.e.style.visibility = s.ok ? '' : 'hidden';
    if (q.t <= 0) {
      q.e.remove();
      bubs.splice(i, 1);
    }
  }
  const cp = m.course.cup,
    near = m.players.some(p => !p.ball.holed && Math.hypot(p.ball.p[0] - cp[0], p.ball.p[2] - cp[2]) < 1.5);
  stage.frame(dt, m.T, near);
}
let raf = true;
function loop(t) {
  const dt = Math.min(0.1, (t - prevT) / 1000 || 0);
  prevT = t;
  if (raf) tick(dt);
  requestAnimationFrame(loop);
}
Promise.all([document.fonts?.load('20px Lilita'), document.fonts?.load('800 20px Nunito')]).finally(() => home());
requestAnimationFrame(loop);
window.__g = {
  stage,
  tick,
  act,
  get match() {
    return match;
  },
  get demo() {
    return demo;
  },
  get P() {
    return P;
  },
  M,
  HOLES,
  stop() {
    raf = false;
  },
  go() {
    raf = true;
  },
};
