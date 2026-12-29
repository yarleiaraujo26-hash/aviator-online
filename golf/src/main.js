import { Stage, LOOK, BALLS, TRAILS, ballTexture } from './render.js';
import { Match, COLORS, COIN } from './match.js';
import { HOLES, THEMES, holesOf } from './holes.js';
import { escolher, adapta, persona } from './rivais.js';
import { Course, BALL_R } from './course.js';
import { Controle } from './controle.js';
import { Net } from './net.js';
import { Cena } from './cena.js';
import * as M from './meta.js';
import { P } from './meta.js';
import * as A from './audio.js';
import * as Som from './som/ligacao.js';
import { G, $, act, ui, B, bola, layer, drop, modal, toast, esc, coin, plural, tempo } from './telas/base.js';
import { MODE, feeOf, home } from './telas/inicio.js';
import { hud, bars, placar, versus, nomeDe } from './telas/partida.js';
import { loot } from './telas/premios.js';

const cv = document.getElementById('c');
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
M.load();
const stage = new Stage(cv, P.set.q);
stage.setQuality(P.set.q);
A.setVol(P.set.s, P.set.m);
let match = null,
  demo = false,
  net = null,
  room = null,
  ctx = null,
  scr = 'home',
  netT = 0,
  idle = 0;
// Estado que as telas em telas/*.js leem e trocam.
for (const [k, get, set] of [
  ['match', () => match, v => (match = v)],
  ['demo', () => demo, v => (demo = v)],
  ['net', () => net, v => (net = v)],
  ['ctx', () => ctx, v => (ctx = v)],
  ['scr', () => scr, v => (scr = v)],
])
  Object.defineProperty(G, k, { get, set });
Object.assign(G, { stage, run: (...a) => run(...a), startDemo: () => startDemo(), meP: () => meP() });

function big(t, s = '', ms = 1300, grau) {
  drop('big');
  const e = layer('big', `<div class="big"><div>${t}${s ? `<small>${s}</small>` : ''}</div></div>`);
  if (grau !== undefined) e.dataset.grau = grau;
  clearTimeout(big.t);
  big.t = setTimeout(() => e.remove(), ms);
}
act.full = () => {
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.().catch(() => toast('A tela cheia não está liberada aqui. Tente F11.'));
};
act.play = v => {
  const [m, i] = v.split(':');
  begin(m, +i);
};
function begin(mode, ti) {
  const fee = feeOf(ti);
  if (P.coins < fee) return;
  P.coins -= fee;
  P.ult = { m: mode, ti };
  M.save();
  const n = mode === 'duelo' ? 1 : 5,
    players = [meP(), ...escolher(n, { dif: P.dif, mode, ti })];
  const holes = shuffle(holesOf(ti)).slice(0, mode === 'elim' ? n : 3);
  ctx = { mode, ti, fee, free: !fee };
  scr = 'vs';
  drop('screen');
  versus(players, COLORS, ti, mode);
  setTimeout(
    () => {
      drop('modal');
      run({ mode, holes, players });
    },
    900 + n * 130,
  );
}
const meP = () => {
  const f = M.clubFx(P.club, P.clubs[P.club].lv);
  return { id: 'me', name: P.name, me: true, skin: P.ball, k: f.k };
};

// ===== partida =====
function run(o, isDemo = false) {
  cena.solta();
  demo = isDemo;
  match = new Match({ ...o, on });
  ctl.limpa();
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
const TIPS = [
  'Segure o clique na bola, puxe para trás e solte. Arraste fora da bola, ou com o botão direito, para girar a câmera.',
  'Também dá para jogar no teclado: gire com <kbd>←</kbd> <kbd>→</kbd> e segure <kbd>Espaço</kbd> para carregar a força.',
  'Solte perto da bola para cancelar. Segure <kbd>Shift</kbd> para o ajuste fino e aperte <kbd>C</kbd> para ver a pista de cima.',
];
function on(ev, d) {
  const me = match.me;
  if (ev === 'hole') {
    cena.antes(demo);
    stage.load(match.course);
    stage.clearBalls();
    for (const p of match.players) {
      stage.addBall(p.id, p.skin || 'classica', !p.me, p.name, p.color);
      stage.setTrail(p.id, p.me ? TRAILS.find(t => t.id === P.trail).c : [p.color]);
    }
    if (match.course.decorT) match.course.decorT();
    const c = stage.cs;
    ctl.novoBuraco(match.course);
    if (demo) {
      c.pitch = 0.5;
      c.dist = 15;
    } else {
      hud(SAY);
      ctl.hud();
      if (match.solo) match.intro = Math.min(match.intro, 1.2);
    }
    cena.buraco(match, demo);
    return;
  }
  if (ev === 'say') return bubble(d.p, d.t);
  if (ev === 'shot') cena.tacada(d.p, d.pow);
  if (ev === 'ball') cena.bola(d.p, d.ev);
  if (ev === 'respawn') return cena.volta(d.p);
  if (demo) {
    fx(ev, d);
    if (ev === 'close') setTimeout(() => demo && match?.start((match.i + 1) % match.holes.length), 1500);
    return;
  }
  if (ev === 'count' && !match.solo) {
    big(d, `${esc(match.info.name)}, par ${match.info.par}`, 800);
    A.play('beep', d);
  }
  if (ev === 'go') {
    drop('big');
    big(match.solo ? 'Sua vez' : 'Valendo!', '', 700);
    A.play('go');
    const n = P.st.sink + P.st.m;
    if (match.mode !== 'sorte' && (n < 3 || (match.mode === 'treino' && n < 6)))
      hint(TIPS[Math.min(2, match.i + (match.solo ? P.st.sink % 3 : 0))]);
  }
  if (ev === 'tick') A.play('tick', d);
  if (ev === 'apito' && !me.done) big('Tempo!', me.ball.rest ? '' : 'Esta bola ainda vale', 1500);
  if (ev === 'hurry' && d.p !== me) toast(`${esc(d.p.name)} embocou! ${Math.ceil(match.left)}s para terminar`);
  if (ev === 'shot') {
    if (!cena.replay.on) Som.bola(match, d.p, 'hit', d.pow);
    if (d.p === me) {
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
    if (d.p === me && match.solo && !d.gaveUp) {
      const m = match;
      if (m.mode === 'sorte') setTimeout(soloEnd, 700, m);
      else cena.livre(() => soloEnd(m));
    }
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
  if (ev === 'coin' && d.p === me) {
    A.play('moeda', { k: d.p.coins, pos: d.at });
    stage.burst([d.at[0], d.at[1] + 0.35, d.at[2]], 10, [0xffd23f, 0xfff3b0], { v: 1.5, up: 2.6, s: 0.07, life: 0.5 });
    if (!match.solo) {
      P.coins += COIN;
      M.save();
    }
  }
  fx(ev, d);
}
function fx(ev, d) {
  if (ev !== 'ball' || (cena.replay.on && d.p !== cena.replay.p)) return;
  const p = d.p,
    b = p.ball.p,
    me = p.me,
    q = [b[0], b[1] - BALL_R, b[2]],
    s = (n, k, em) => demo || Som.bola(match, p, n, k, em);
  cena.anima.evento(p, d.ev, d.v);
  switch (d.ev) {
    case 'wall':
      s('wall', d.v);
      break;
    case 'land':
      s('land', d.v);
      stage.efeito({ sand: 'areia', ice: 'neve', wood: 'poeira', belt: 'agua' }[stage.balls.get(p.id)?.piso] || 'piso', q, {
        forca: Math.min(1.4, 0.4 + (d.v || 1) / 7),
      });
      break;
    case 'bumper':
      s('bumper');
      match.course.bodies.forEach(k => {
        if (k.look === 'bumper' && Math.hypot(k.pos[0] - b[0], k.pos[2] - b[2]) < 0.9) k.visKick = 1;
      });
      break;
    case 'boost':
      s('boost');
      stage.efeito('brilho', q, { cores: [0x7fe0ff, 0xffffff] });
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
      stage.efeito('brilho', b, { cores: [0xffffff, 0xb06bff] });
      break;
    case 'button':
      s('button');
      stage.ripple(q, 0x4be08a, 1.2);
      break;
    case 'cannon':
      s('cannon');
      stage.burst(b, 22, [0xffffff, 0xd9dde4, 0xffc83d], { v: 2.4, up: 2.2, s: 0.13, life: 0.6, g: 2 });
      if (me) stage.cs.shake = 0.5;
      break;
    case 'lip':
      s('lip', d.v);
      break;
    case 'oob':
      s('oob', 1, cena.anima.queda(p.ball));
      if (stage.mar) break; // o mar fica mais embaixo: anima.js acompanha a queda
      stage.efeito('fora', [b[0], b[1] + 0.1, b[2]], { forca: me ? 1.6 : 0.8 });
      if (me) stage.cs.shake = 0.6;
      break;
    case 'stop': {
      const c = match.course.cup;
      if (me && !p.done && Math.hypot(c[0] - b[0], c[2] - b[2]) < 0.75) s('quase');
      break;
    }
    case 'holed':
      s('copo', 1, me ? cena.giro : 0.1);
      cena.caiuNoCopo(p);
      break;
  }
}
function celebrate(p) {
  const n = p.strokes,
    d = n - match.info.par,
    ace = n === 1;
  // o som e o texto esperam a bola cair no fundo do copo
  const em = Math.max(0, cena.giro - 0.12);
  A.play(ace ? 'ace' : 'holed', { em });
  if (ace || d < 0) A.play('plateia', { k: ace || d < -1 ? 1 : 0.6, em: 0.35 + em });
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
  const s = [cena.grau === 4 && 'pelo atalho', match.rush ? `${p.place}º a chegar` : n > 1 && `${n} tacadas`].filter(Boolean).join(', ');
  big(t, s, 1900, cena.grau);
}
const clock = s => (s === Infinity ? '' : `${Math.floor(Math.max(0, s) / 60)}:${String(Math.ceil(Math.max(0, s)) % 60).padStart(2, '0')}`);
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
    match.solo ? '' : `<p class="mut ct">${net ? 'A partida continua para os outros.' : 'Quem abandona perde a entrada paga.'}</p>`,
    's',
    'resume',
    {
      id: 'pausa',
      pe: B('resume', 'Continuar', 'pri') + B('settings', 'Ajustes', 'wh') + B('quit', match.solo ? 'Sair do treino' : 'Abandonar', 'rd'),
    },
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
  const m = match;
  if (!m.me.gaveUp && m.me.place === 1) A.play('coin');
  drop('hint');
  setTimeout(
    () => {
      if (match !== m || scr !== 'game') return;
      if (net) cena.corta();
      cena.livre(() => {
        if (match !== m || scr !== 'game') return;
        drop('big');
        placar(last);
        if (!net) {
          const h = m.i;
          setTimeout(() => {
            if (match === m && m.i === h && m.phase === 'end' && !m.reviu && document.getElementById('modal'))
              last ? act.final() : act.next();
          }, 9000);
        }
      });
    },
    m.players.every(p => p.done && !p.gaveUp) ? 300 : 1100,
  );
}
// Rever a jogada a partir do placar: a janela sai e volta como estava, e o próximo buraco passa a esperar o jogador.
act.rever = () => {
  const j = document.getElementById('modal');
  if (!j) return;
  match.reviu = true;
  for (const e of j.querySelectorAll('.corre')) e.classList.remove('corre');
  for (const e of j.querySelectorAll('.scrim,.panel')) e.classList.add('ja');
  j.remove();
  cena.rever(() => {
    if (document.getElementById('modal') || scr !== 'game') return;
    ui.append(j);
    j.querySelector('[data-a=rever]')?.focus({ preventScroll: true });
  });
};
// o resultado abre depois do pódio
const resultado = act.final;
act.final = () => {
  const m = match;
  if (!m || m.phase === 'over' || m.podio) return;
  m.podio = true;
  if (!cena.final(m, resultado)) resultado();
};
// ----- treino e tacada da sorte -----
act.train = i => {
  drop('modal');
  run({ mode: 'treino', holes: [+i], players: [meP()] });
};
act.trainNext = () => act.train((match.holes[0] + 1) % HOLES.length);
function soloEnd(m) {
  if (match !== m || scr !== 'game' || m.phase === 'over') return;
  if (m.mode === 'treino') {
    if (!m.me.done) return;
    drop('big', 'hint');
    const d = m.me.strokes - m.info.par;
    modal(
      esc(m.info.name),
      `<p class="feito1"><b>${m.me.strokes === 1 ? 'De primeira' : nomeDe(d)}</b><span>${plural(m.me.strokes, 'tacada', 'tacadas')} em ${tempo(m.me.doneT)}, par ${m.info.par}</span></p>`,
      'm',
      '',
      {
        tema: m.course.theme,
        pe:
          B('trainNext', 'Próximo buraco', 'pri') +
          B('again', 'De novo', 'wh') +
          B('practice', 'Escolher', 'wh') +
          B('quit', 'Início', 'wh'),
      },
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
    modal(t, `<p class="ct">Leve ${coin(25)} de consolação e volte amanhã.</p>`, 's', '', { pe: B('quit', 'Início', 'pri') });
  }
}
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

// ----- ajustes -----
act.settings = () => {
  const s = P.set,
    sg = (k, o) =>
      `<div class="seg">${o.map(([v, t]) => `<button class="${String(s[k]) === String(v) ? 'a' : ''}" data-a="opt" data-v="${k}:${v}">${t}</button>`).join('')}</div>`;
  const m = modal(
    'Ajustes',
    `<div class="cols"><div><label class="set"><span>Seu nome</span><input id="nome" type="text" maxlength="14" value="${esc(P.name)}"></label><label class="set"><span>Efeitos sonoros</span><input id="vs" type="range" min="0" max="1" step=".05" value="${s.s}"></label><label class="set"><span>Música</span><input id="vm" type="range" min="0" max="1" step=".05" value="${s.m}"></label><div class="set"><span>Gráficos</span>${sg(
      'q',
      [
        [0, 'Leve'],
        [1, 'Médio'],
        [2, 'Alto'],
      ],
    )}</div><h3>Mira e câmera</h3><label class="set"><span>Sensibilidade da mira</span><input id="vmi" type="range" min=".4" max="2" step=".1" value="${s.mira}"></label><label class="set"><span>Velocidade da câmera</span><input id="vca" type="range" min=".4" max="2" step=".1" value="${s.cam}"></label><div class="set"><span>Puxar</span>${sg(
      'longe',
      [
        [0, 'Na bola'],
        [1, 'De qualquer lugar'],
      ],
    )}</div><div class="set"><span>Replay das melhores jogadas</span>${sg('rep', [
      [1, 'Sozinho'],
      [0, 'Só no botão'],
    ])}</div></div><div><h3>Controles</h3><table class="ctl"><tbody>${[
      ['Puxar a bola e soltar', 'Mirar e bater'],
      ['Segurar Shift ao mirar', 'Ajuste fino'],
      ['Botão direito, arrastar fora da bola', 'Girar a câmera'],
      ['C', 'Ver a pista inteira de cima'],
      ['Roda do mouse', 'Aproximar e afastar'],
      ['Setas ou A e D (Shift = fino)', 'Mirar pelo teclado'],
      ['Segurar Espaço', 'Carregar a força'],
      ['Esc', 'Cancelar tacada ou pausar'],
      ['1 a 4', 'Frases rápidas'],
    ]
      .map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`)
      .join('')}</tbody></table></div></div>`,
    '',
    scr === 'game' ? 'pause' : 'close',
    { id: 'ajustes' },
  );
  $('#nome', m).oninput = e => {
    P.name = e.target.value.trim() || 'Jogador';
    M.save();
  };
  for (const [i, k] of [
    ['vs', 's'],
    ['vm', 'm'],
    ['vmi', 'mira'],
    ['vca', 'cam'],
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
    `<div class="on2"><div><h3>Criar uma sala</h3><p class="mut">Você recebe um código para passar aos amigos. Até 6 pessoas.</p><div class="act">${B('mk', 'Clássico', 'bl', 'classic')}${B('mk', 'Corrida', 'bl', 'rush')}</div></div><div><h3>Entrar com código</h3><p class="mut">São 4 letras ou números.</p><div class="act"><input id="cod" type="text" maxlength="4" placeholder="ABCD" autocomplete="off" aria-label="Código da sala" data-enter="join">${B('join', 'Entrar', 'pri')}</div></div></div><p id="oe" role="alert"></p>`,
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
    `<p class="mut ct">Passe este código para seus amigos</p><div class="code">${room.code}</div><div class="vs">${[...Array(6)]
      .map((_, i) => {
        const p = room.players[i];
        return p
          ? `<div style="--pc:${COLORS[i]}">${bola(p.skin || 'classica')}<b>${esc(p.name)}</b>${p.id === room.host ? '<small>anfitrião</small>' : ''}</div>`
          : '<div class="vaga">Vaga</div>';
      })
      .join('')}</div>`,
    'm',
    '',
    { id: 'sala', pe: (host ? B('startR', 'Começar', 'pri') : '<p>Esperando o anfitrião começar…</p>') + B('quit', 'Sair da sala', 'wh') },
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
    Som.bola(match, p, 'hit', 0.5);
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
const ctl = new Controle(stage, cv, {
  act,
  layer,
  drop,
  som: A.play,
  aoTocar: A.initAudio,
  taco: () => M.clubFx(P.club, P.clubs[P.club].lv),
  bate(a, pw) {
    match.hit(match.me, a, pw, this.taco().spread * (net ? 0.5 : 1));
  },
  get match() {
    return match;
  },
  get demo() {
    return demo;
  },
  get scr() {
    return scr;
  },
});

// ===== animações e replay =====
const cena = new Cena(stage, cv, {
  layer,
  drop,
  som: A.play,
  efeito: (p, ev, v) => fx('ball', { p, ev, v }),
  cores: () => M.CLUBS.find(c => c.id === P.club).c,
  ocupado: () => ctl.ocupado,
  get match() {
    return match;
  },
  get online() {
    return !!net;
  },
  get ligado() {
    return !!P.set.rep;
  },
});
G.temRever = () => cena.temRever;

// ===== laço principal =====
let prevT = performance.now();
function tick(dt) {
  Som.quadro(dt, { match, demo, tela: scr, stage, pausado: paused() });
  if (!match) {
    stage.frame(dt, 0);
    return;
  }
  const m = match,
    me = m.me;
  if (!paused()) m.update(dt);
  if (match !== m) return;
  // bolas
  const filma = cena.bolas(dt);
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
    if (filma) continue;
    stage.moveBall(p.id, b.p, b.v, dt, !b.tele && !(b.holed && p.done) && !(p.remote && p.done), p.remote ? null : b.w);
    cena.anima.bola(p, dt);
  }
  if (net && m.phase === 'play' && me && (netT += dt) > 0.066) {
    netT = 0;
    const b = me.ball;
    net.send(
      'pos',
      [...b.p, ...b.v].map(x => +x.toFixed(3)),
    );
  }
  // câmera e mira
  if (demo) {
    stage.camera.vitrine(dt);
    const px = innerWidth > 900 ? 0.13 : 0;
    stage.cam.setViewOffset(innerWidth, innerHeight, px * innerWidth, innerHeight * 0.05, innerWidth, innerHeight);
  } else {
    if (stage.cam.view) stage.cam.clearViewOffset();
    ctl.tick(dt);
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
  cena.quadro(dt);
  stage.frame(cena.tempo(dt), cena.T, near || !!cena.anima.festa);
  cena.podio.depois();
  if (!demo) ctl.depois();
}
let raf = true;
function loop(t) {
  const dt = Math.min(0.1, (t - prevT) / 1000 || 0);
  prevT = t;
  if (raf) {
    stage.ritmo(dt);
    tick(dt);
  }
  requestAnimationFrame(loop);
}
Promise.all([document.fonts?.load('20px Lilita'), document.fonts?.load('800 20px Nunito')]).finally(() => home());
requestAnimationFrame(loop);
window.__g = {
  stage,
  ctl,
  cena,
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
  som: A.estado,
  stop() {
    raf = false;
  },
  go() {
    raf = true;
  },
};
