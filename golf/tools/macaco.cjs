// Jogador macaco: aperta tudo ao acaso, com semente, e acusa o que nunca deveria acontecer. Fora do npm test.
// node tools/macaco.cjs [semente inicial] [quantas] [passos] [celular]
// O tempo é virtual (relógio, timers e quadros andam sob comando), então a mesma semente repete a mesma história
// e uma partida inteira cabe em poucos segundos.
const { abrir } = require('./jogo.cjs');

// ---------- dentro da página, antes do jogo ----------
function tempoVirtual(semente) {
  let T = 0,
    n = 1,
    s = semente * 7919 + 13;
  const D = Date,
    base = D.now(),
    fila = new Map(),
    quadros = [];
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  window.Date = class extends D {
    constructor(...a) {
      a.length ? super(...a) : super(base + pulo + T);
    }
    static now() {
      return base + pulo + T;
    }
  };
  let pulo = 0;
  performance.now = () => T;
  const poe = (f, ms, rep, a) => (fila.set(n, { f, em: T + Math.max(1, +ms || 0), rep: rep && Math.max(1, +ms || 0), a }), n++);
  window.setTimeout = (f, ms, ...a) => poe(f, ms, false, a);
  window.setInterval = (f, ms, ...a) => poe(f, ms, true, a);
  window.clearTimeout = window.clearInterval = i => fila.delete(i);
  window.requestAnimationFrame = f => quadros.push(f);
  window.requestIdleCallback = f => poe(f, 5, false, []);
  window.__vt = {
    get T() {
      return T;
    },
    salta: ms => (pulo += ms),
    anda(ms) {
      for (const fim = T + ms; T < fim;) {
        T += 1000 / 30;
        for (const [i, q] of [...fila].sort((a, b) => a[1].em - b[1].em)) {
          if (q.em > T || !fila.has(i)) continue;
          q.rep ? (q.em = T + q.rep) : fila.delete(i);
          q.f(...q.a);
        }
        for (const f of quadros.splice(0)) f(T);
      }
    },
  };
  // controle de mentira
  window.__pad = null;
  navigator.getGamepads = () => [window.__pad];
  document.hasFocus = () => true;
  let some = false;
  Object.defineProperty(document, 'hidden', { get: () => some });
  window.__aba = v => ((some = v), document.dispatchEvent(new Event('visibilitychange')), v && window.dispatchEvent(new Event('blur')));
}

// ---------- dentro da página, com o jogo aberto ----------
function macaco({ passos, toque, op = {} }) {
  const g = __g,
    R = Math.random,
    pick = a => a[Math.floor(R() * a.length)],
    ui = document.getElementById('ui'),
    cv = document.getElementById('c'),
    diz = [],
    hist = [],
    conta = {},
    visto = new Set();
  g.stage.r.render = () => {};
  g.stage.r.compile = () => {};
  const mal = (t, x = '') => {
    if (visto.has(t)) return;
    visto.add(t);
    diz.push({ t, x: String(x), hist: hist.slice(-14) });
  };
  const pe = (alvo, tipo, x, y, o = {}) =>
    alvo.dispatchEvent(
      new PointerEvent(tipo, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        pointerType: toque ? 'touch' : 'mouse',
        clientX: x,
        clientY: y,
        screenX: x,
        screenY: y,
        button: tipo === 'pointermove' ? -1 : 0,
        buttons: tipo === 'pointerup' ? 0 : 1,
        ...o,
      }),
    );
  cv.setPointerCapture = () => {};
  cv.requestPointerLock = () => Promise.resolve();
  const vivos = () =>
    [...ui.querySelectorAll('button,input')].filter(b => {
      if (b.disabled || !b.getClientRects().length || getComputedStyle(b).visibility === 'hidden') return false;
      return true;
    });
  const clica = b => {
    b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = b.getBoundingClientRect(),
      x = r.left + r.width / 2,
      y = r.top + r.height / 2,
      e = document.elementFromPoint(x, y);
    if (!e || !(b.contains(e) || e.contains(b))) {
      // embaixo de janela é normal
      if (document.getElementById('modal')?.contains(b) && r.width && x > 0 && y > 0 && x < innerWidth && y < innerHeight)
        mal('botão tapado: ' + (b.dataset.a || b.className), e && (e.id || e.className || e.tagName));
      if (e === cv) return;
      return;
    }
    pe(e, 'pointerdown', x, y);
    pe(e, 'pointerup', x, y);
    if (g.cena.engole) return void (g.cena.engole = false);
    if (!b.isConnected) return;
    b.focus?.({ preventScroll: true });
    b.click();
  };
  const tecla = (code, tipo = 'keydown', o = {}) =>
    (document.activeElement || document.body).dispatchEvent(
      new KeyboardEvent(tipo, {
        code,
        key: { Space: ' ' }[code] || code.replace(/^(Key|Digit)/, ''),
        bubbles: true,
        cancelable: true,
        ...o,
      }),
    );
  const TECLAS =
      'Space Space Space Enter Enter Escape Escape ArrowLeft ArrowRight ArrowUp ArrowDown Tab KeyC KeyV KeyL KeyM KeyR KeyF Digit1 Digit3 ShiftLeft Equal Minus'.split(
        ' ',
      ),
    presas = new Set(),
    puxa = () => {
      const m = g.match;
      if (!m?.me) return;
      const b = g.stage.project(m.me.ball.p);
      if (b.x < 0 || b.y < 0 || b.x > innerWidth || b.y > innerHeight) return;
      if (document.elementFromPoint(b.x, b.y) !== cv) return;
      pe(cv, 'pointermove', b.x, b.y, { buttons: 0 });
      pe(cv, 'pointerdown', b.x, b.y);
      const L = 40 + R() * 260,
        a = R() < 0.6 ? Math.PI / 2 + (R() - 0.5) : R() * 6.3;
      for (let i = 1; i < 5; i++) {
        pe(cv, 'pointermove', b.x + (Math.cos(a) * L * i) / 4, b.y + (Math.sin(a) * L * i) / 4);
        __vt.anda(33);
      }
      if (R() < 0.12) return; // esquece o botão apertado
      if (R() < 0.08) return void pe(cv, 'pointercancel', b.x, b.y);
      pe(cv, 'pointerup', b.x, b.y);
    },
    // joga de verdade: bola ao lado do copo e tacada certa
    emboca = () => {
      const m = g.match;
      if (g.scr === 'home' || !m?.me || !m.canShoot() || document.getElementById('modal')) return;
      const c = m.course.cup,
        p = m.me.ball.p,
        a = R() * 6.3,
        d = 0.45;
      p[0] = c[0] + Math.sin(a) * d;
      p[2] = c[2] + Math.cos(a) * d;
      p[1] = c[1] + 0.17;
      m.hit(m.me, Math.atan2(c[0] - p[0], -(c[2] - p[2])), 0.13);
    };
  const pad = () => {
    if (!window.__pad || R() < 0.02)
      window.__pad = window.__pad
        ? null
        : {
            id: pick(['Xbox', 'DualSense 054c', 'Pro Controller']),
            index: 0,
            connected: true,
            axes: [0, 0, 0, 0],
            buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
          };
    const p = window.__pad;
    if (!p) return;
    for (const b of p.buttons) b.pressed = !!(b.value = 0);
    p.axes = [0, 0, 0, 0];
    __vt.anda(34);
    if (R() < 0.5) p.axes = p.axes.map(() => (R() < 0.5 ? 0 : R() * 2 - 1));
    if (R() < 0.8) {
      const b = p.buttons[pick([0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 13, 14, 15])];
      b.pressed = !!(b.value = 1);
    }
    __vt.anda(34 + R() * 500);
    for (const b of p.buttons) b.pressed = !!(b.value = 0);
    p.axes = [0, 0, 0, 0];
  };
  const evitar = new Set(['full', ...(op.evita || [])]);
  const ACOES = [
    [
      'botão',
      26,
      () => {
        let l = vivos().filter(b => !evitar.has(b.dataset.a));
        if (!l.length) return;
        const b = pick(l);
        // abandonar corta a história: raro
        if (b.dataset.a === 'quit' && R() < 0.7) return;
        if (b.type === 'range') {
          b.value = R() * +b.max;
          b.dispatchEvent(new Event('input', { bubbles: true }));
          return 'faixa';
        }
        const n = b.dataset.a + ':' + (b.dataset.v || '');
        hist.push('  > ' + n);
        conta[b.dataset.a] = (conta[b.dataset.a] || 0) + 1;
        clica(b);
      },
    ],
    [
      'principal',
      10,
      () => {
        const l = vivos().filter(b => ['play', 'final', 'next', 'trainNext', 'again', 'resume', 'luckyGo'].includes(b.dataset.a));
        if (!l.length) return;
        const b = pick(l);
        hist.push('  > ' + b.dataset.a + ':' + (b.dataset.v || ''));
        conta[b.dataset.a] = (conta[b.dataset.a] || 0) + 1;
        clica(b);
        if (R() < 0.3) clica(b); // clique duplo
      },
    ],
    [
      'tecla',
      18,
      () => {
        const c = pick(TECLAS);
        hist.push('  > ' + c);
        tecla(c);
        if (R() < 0.8) {
          __vt.anda(R() * 900);
          tecla(c, 'keyup');
        } else presas.add(c);
      },
    ],
    ['solta teclas', 3, () => (presas.forEach(c => tecla(c, 'keyup')), presas.clear())],
    ['puxa', 16, puxa],
    ['emboca', 14, emboca],
    [
      'toque na pista',
      5,
      () => {
        const x = R() * innerWidth,
          y = R() * innerHeight;
        if (document.elementFromPoint(x, y) !== cv) return;
        pe(cv, 'pointerdown', x, y);
        pe(cv, 'pointermove', x + R() * 200 - 100, y + R() * 90);
        pe(cv, 'pointerup', x, y);
      },
    ],
    ['solta mouse', 3, () => pe(cv, 'pointerup', 9, 9)],
    ['controle', 10, pad],
    ['roda', 1, () => cv.dispatchEvent(new WheelEvent('wheel', { deltaY: R() - 0.5, cancelable: true }))],
    ['aba', 1.5, () => (__aba(true), __vt.anda(R() * 4000), __aba(false))],
    ['espera', 22, () => __vt.anda(R() < 0.2 ? 5000 + R() * 25000 : R() * 2500)],
    ['dia', 0.4, () => __vt.salta(864e5)],
  ];
  const soma = ACOES.reduce((s, a) => s + a[1], 0);
  let preso = 0,
    chave = '',
    era = null,
    ultima = null,
    partidas = 0;
  const m0 = g.P.st.m;
  const confere = nome => {
    if (document.getElementById('modal')) __vt.anda(40); // o foco volta num timer
    const { P, match: m, scr } = g,
      j = document.getElementById('modal'),
      id = i => document.getElementById(i);
    for (const k of ['coins', 'gems', 'xp']) if (!(Number.isInteger(P[k]) && P[k] >= 0)) mal(k + ' inválido', P[k]);
    if (P.st.w > P.st.m || P.st.streak > P.st.best) mal('estatística impossível', JSON.stringify(P.st));
    if (g.demo && !id('screen') && !j && scr === 'home') mal('início sem tela');
    if (scr === 'home')
      for (const i of ['hud', 'pw', 'guia', 'licao', 'seta', 'esp', 'replay', 'podio', 'hint']) if (id(i)) mal('sobrou no início: ' + i);
    const cine = ui.classList.contains('cine');
    if (cine !== (g.cena.replay.on || g.cena.podio.on)) mal('cine preso ' + cine);
    if (j && !j.contains(document.activeElement))
      mal('foco fora da janela ' + j.dataset.tela, document.activeElement?.outerHTML.slice(0, 120));
    const c = g.stage.cam.position;
    if (![c.x, c.y, c.z, g.stage.cam.fov].every(Number.isFinite)) mal('câmera NaN');
    if (m) for (const p of m.players) if (!p.ball.p.every(Number.isFinite)) mal('bola NaN', p.name);
    // sem saída: nada muda e não há janela, jogada nem relógio
    if (m && !g.demo && scr === 'game' && !j) {
      if (m.phase === 'end' || m.phase === 'over' || m.phase === 'idle' || (m.solo && m.me.done)) {
        if (era !== m.phase + m.i) ((era = m.phase + m.i), (preso = __vt.T));
        else if (__vt.T - preso > 25000)
          mal(
            `tela parada: ${m.mode} ${m.phase}`,
            JSON.stringify({ replay: g.cena.replay.on, podio: g.cena.podio.on, quer: !!g.cena.quer, espera: g.cena.espera.length }),
          );
      } else era = null;
      if (!m.solo && m.phase === 'play' && m.T > 260) mal('buraco que não acaba', m.T);
    } else era = null;
    // cada partida conta uma vez, terminada ou abandonada
    if (m && m !== ultima && !g.demo && !m.solo) {
      ultima = m;
      partidas++;
    }
    const aberta = scr === 'game' && m === ultima && m?.phase !== 'over' ? 1 : 0;
    if (ultima && scr !== 'vs' && P.st.m - m0 !== partidas - aberta)
      mal('partida contada errado', `[${scr} ${m?.mode} ${m?.phase} ${m === ultima} ${partidas}] ${P.st.m - m0} de ${partidas - aberta}`);
    if (scr === 'vs') {
      if (!chave) chave = __vt.T;
      else if (__vt.T - chave > 8000) mal('preso na apresentação');
    } else chave = '';
    op.extra?.(nome);
  };
  for (let i = 0; i < passos; i++) {
    let r = R() * soma,
      a;
    for (a of ACOES) if ((r -= a[1]) < 0) break;
    hist.push(`${i} ${a[0]} [${g.scr ?? ''} ${g.match?.mode} ${g.match?.phase} ${document.getElementById('modal')?.dataset.tela || ''}]`);
    try {
      a[2]();
      __vt.anda(30 + R() * 300);
      confere(a[0]);
    } catch (e) {
      mal('exceção ' + e.message, e.stack);
      if (diz.length > 6) break;
    }
  }
  return { diz, conta, st: g.P.st, coins: g.P.coins, modos: g.P.modos };
}
module.exports = { tempoVirtual, macaco };

if (require.main === module)
  (async () => {
    const [ini = 1, n = 4, passos = 500, cel] = process.argv.slice(2);
    let mau = 0;
    const usos = {};
    for (let s = +ini; s < +ini + +n; s++) {
      const save = {
        coins: [1000, 60, 90000][s % 3],
        gems: 40,
        xp: [0, 9000, 400][s % 3],
        name: 'Macaco',
        tut: s % 2 === 0,
        lic: [],
        chests: s % 4 ? [] : ['madeira', 'prata', 'ouro', 'lenda'].map(type => ({ type, at: 0 })),
        ult: { m: ['classic', 'rush', 'duelo', 'elim'][s % 4], ti: s % 3 === 1 ? s % 5 : 0 },
        set: { q: 0, auto: 0, forca: +(s % 5 === 0), longe: +(s % 3 === 0), calmo: +(s % 7 === 0) },
      };
      const j = await abrir({
        parado: false,
        largura: cel ? [844, 390][s % 2] : [1366, 1024][s % 2],
        altura: cel ? [390, 844][s % 2] : [768, 600][s % 2],
        antes: [
          [tempoVirtual, s],
          [v => (localStorage['tacada-real-v1'] ||= v), JSON.stringify(save)],
        ],
      });
      const r = await j.p.evaluate(macaco, { passos: +passos, toque: !!cel });
      console.log(`semente ${s}: ${JSON.stringify(r.st)} moedas ${r.coins} modos ${JSON.stringify(r.modos)}`);
      for (const k in r.conta) usos[k] = (usos[k] || 0) + r.conta[k];
      for (const d of r.diz) console.log(`  !! ${d.t} | ${d.x.slice(0, 900)}\n     ${d.hist.join('\n     ')}`);
      mau += r.diz.length + j.erros.length;
      await j.fim();
    }
    console.log('botões', JSON.stringify(usos));
    console.log(mau ? `${mau} problemas` : 'Nada de errado');
    process.exit(mau ? 1 : 0);
  })();
