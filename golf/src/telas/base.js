// Peças comuns de interface: janela, abas, linha, barra, cartão, registro de telas, foco e teclado. Guia em LEIA.md.
import { P } from '../meta.js';
import * as A from '../audio.js';
import { LOOK, ballTexture } from '../render.js';
import { HOLES } from '../holes.js';
import { I } from '../icons.js';
import { calmo } from '../acesso/calmo.js';
import { fala } from '../acesso/leitor.js';

const T = __THUMBS__;
// Ponte com main.js, que preenche G com match, net, room, ctx, scr, demo, run, meP, startDemo...
export const G = {};
export const ui = document.getElementById('ui'),
  $ = (q, r = ui) => r.querySelector(q),
  $$ = (q, r = ui) => [...r.querySelectorAll(q)];
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`),
  fmt = n => Math.round(n).toLocaleString('pt-BR'),
  coin = n => `<span class="amt">${I.coin}${fmt(n)}</span>`,
  gem = n => `<span class="amt">${I.gem}${fmt(n)}</span>`,
  metros = d => d.toFixed(d < 10 ? 2 : 1).replace('.', ',') + ' m',
  tempo = t => t.toFixed(1).replace('.', ',') + 's',
  plural = (n, um, mais) => `${n} ${n === 1 ? um : mais}`;
export { calmo };

// ----- ações: qualquer botão com data-a="nome" data-v="valor" chama act.nome(valor, botão) -----
export const act = {};
ui.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
  A.initAudio();
  A.play('click');
  act[b.dataset.a]?.(b.dataset.v, b);
});

// ----- camadas -----
export const layer = (id, html) => {
  let e = document.getElementById(id);
  if (!e) {
    e = document.createElement('div');
    e.id = id;
    ui.append(e);
  }
  e.innerHTML = html;
  return e;
};
const jan = () => document.getElementById('modal');
export const drop = (...ids) => {
  const tinha = ids.includes('modal') && jan();
  ids.forEach(i => document.getElementById(i)?.remove());
  if (tinha) setTimeout(devolveFoco);
};
export function toast(t, ms = 2200) {
  const e = layer('toast', `<div class="toast">${t}</div>`);
  fala(t);
  clearTimeout(toast.t);
  toast.t = setTimeout(() => e.remove(), ms);
}

// ----- foco: entra na janela, fica preso nela e volta para quem a abriu -----
let origem = null;
const assina = e =>
    e?.dataset?.a
      ? `[data-a="${CSS.escape(e.dataset.a)}"][data-v="${CSS.escape(e.dataset.v ?? '')}"]`
      : e?.id
        ? '#' + CSS.escape(e.id)
        : null,
  acha = (s, r = ui) => {
    if (!s) return null;
    try {
      return $$(s, r).find(vivo) || $$(s.replace(/\[data-v=.*$/, ''), r).find(vivo);
    } catch {
      return null;
    }
  },
  vivo = e => !e.disabled && e.getClientRects().length > 0,
  focaveis = r => $$('button,input,[tabindex="0"]', r).filter(vivo);
function devolveFoco() {
  if (jan() || (document.activeElement && document.activeElement !== document.body)) return;
  const e = acha(origem);
  origem = null;
  if (e) e.focus({ preventScroll: true });
  else if (G.scr === 'game') document.getElementById('c').focus({ preventScroll: true });
}

// ----- componentes -----
export const B = (a, t, c = '', v = '', dis = false) =>
  `<button class="b ${c}" data-a="${a}" data-v="${v}" ${dis ? 'disabled' : ''}>${t}</button>`;
export const hex = n => '#' + n.toString(16).padStart(6, '0');
// Cores do gramado de um mundo, para o topo da janela combinar com a pista.
export const gramado = tema => {
  const l = LOOK[tema];
  return l ? `--g1:${hex(l.g1)};--g2:${hex(l.g2)};--mur:${hex(l.wall)};--saia:${hex(l.skirt)};--terra:${hex(l.land)}` : '';
};
export const im = i => (T[i] ? `background-image:url(${T[i]})` : `background:${hex(LOOK[HOLES[i].theme].g1)}`);
const bolas = {};
export const bola = (id, c = '') =>
  `<span class="sph ${c}" style="background-image:url(${(bolas[id] ||= ballTexture(id).image.toDataURL())})"></span>`;

// itens: [[valor, texto, selo?]]; cada aba chama act[acao](valor)
export const abas = (acao, atual, itens) =>
  `<div class="tabs" role="tablist">${itens
    .map(
      ([v, t, s]) =>
        `<button role="tab" aria-selected="${v === atual}" class="${v === atual ? 'a' : ''}" data-a="${acao}" data-v="${v}">${t}${s ? `<em>${s}</em>` : ''}</button>`,
    )
    .join('')}</div>`;
export const barra = (v, max = 1, cls = '') =>
  `<span class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, (v / (max || 1)) * 100))}%"></i></span>`;
export const linha = ({ icone = '', titulo, sub = '', extra = '', fim = '', cls = '' }) =>
  `<div class="row ${cls}">${icone}<div class="g"><h3>${titulo}</h3>${sub ? `<span class="mut">${sub}</span>` : ''}${extra}</div>${fim}</div>`;
export const cartao = ({ arte = '', titulo, sub = '', fim = '', a, v = '', sel = false, apagado = false, cls = '' }) => {
  const m = `<span class="arte">${arte}</span><b>${titulo}</b>${sub ? `<small>${sub}</small>` : ''}${fim}`,
    c = `it ${sel ? 'sel' : ''} ${apagado ? 'off' : ''} ${cls}`;
  return a ? `<button class="${c}" data-a="${a}" data-v="${v}" aria-pressed="${sel}">${m}</button>` : `<div class="${c}">${m}</div>`;
};

// fechar: nome da ação do X e do Esc ('' = sem saída). pe: rodapé sempre visível. topo: abas ou saldo ao lado do título.
export function janela({ id, titulo, corpo, tam = '', fechar = 'close', pe = '', topo = '', tema = '' }) {
  const velho = jan(),
    mesma = velho && velho.dataset.tela === (id || titulo),
    ativo = document.activeElement,
    foco = velho?.contains(ativo) ? assina(ativo) : null,
    rol = mesma ? ($('.corpo', velho)?.scrollTop ?? 0) : 0;
  if (!velho) origem = assina(ativo) || origem;
  seq?.fim();
  const m = layer(
    'modal',
    `<div class="scrim${velho ? ' ja' : ''}"><section class="panel ${tam}${mesma ? ' ja' : ''}" role="dialog" aria-modal="true" aria-label="${titulo}" tabindex="-1" style="${gramado(tema)}"><div class="ph"><h2>${titulo}</h2>${topo}${fechar ? `<button class="ic" data-a="${fechar}" data-v="" aria-label="Fechar">${I.x}</button>` : ''}</div><div class="corpo">${corpo}</div>${pe ? `<div class="act pe">${pe}</div>` : ''}</section></div>`,
  );
  m.dataset.tela = id || titulo;
  m.dataset.fechar = fechar;
  $('.corpo', m).scrollTop = rol;
  const alvo = (mesma && acha(foco, m)) || $('[data-foco]', m) || focaveis(m).find(e => e.matches('.b.pri,.b.gr')) || $('.panel', m);
  alvo.focus({ preventScroll: true });
  return m;
}
export const modal = (titulo, corpo, tam = '', fechar = 'close', o = {}) => janela({ titulo, corpo, tam, fechar, ...o });

// ----- registro de telas -----
const telas = new Map();
// onde: 'menu' (barra do início), 'destaque' (cartaz sob o logotipo) ou nada (só abre por abrirTela).
export const registrar = t => telas.set(t.id, { ordem: 100, ...t });
export const abrirTela = (id, v) => telas.get(id)?.abrir(v);
export const temTela = id => telas.has(id);
export const telasDe = onde =>
  [...telas.values()].filter(t => t.onde === onde && (t.visivel?.() ?? true)).sort((a, b) => a.ordem - b.ordem);
act.tela = v => {
  const [id, ...r] = v.split(':');
  abrirTela(id, r.join(':'));
};
// Recompensas extras no resultado final: f({pos, n, venceu, modo, mundo, online}) devolve [{icone, texto, sub}].
export const extrasFinal = [];

// ----- animação em sequência que sempre dá para pular (clique ou tecla) -----
let seq = null;
export function sequencia(passos) {
  seq?.fim();
  let i = 0,
    t;
  const s = {
    fim() {
      clearTimeout(t);
      if (seq === s) seq = null;
      while (i < passos.length) passos[i++][1](true);
    },
  };
  const anda = () => {
    if (i >= passos.length) return void (seq === s && (seq = null));
    t = setTimeout(() => {
      passos[i++][1](false);
      anda();
    }, passos[i][0]);
  };
  seq = s;
  if (calmo()) s.fim();
  else anda();
  return s;
}
export function conta(e, de, ate, ms = 500, f = fmt) {
  if (!e) return;
  if (ms <= 0 || calmo()) return void (e.textContent = f(ate));
  const t0 = performance.now();
  (function q() {
    const k = Math.min(1, (performance.now() - t0) / ms);
    if (!e.isConnected || e.dataset.fixo) return;
    e.textContent = f(de + (ate - de) * (1 - (1 - k) ** 3));
    if (k < 1) requestAnimationFrame(q);
  })();
}
const teclas = v => document.documentElement.classList.toggle('teclas', v);
addEventListener('pointerdown', () => teclas(false), true);
addEventListener('pointerdown', e => seq && !e.target.closest?.('[data-a]') && seq.fim());

// ----- teclado nas telas: setas andam pelos botões, Tab fica preso, Esc fecha -----
const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function vizinho(de, [dx, dy], lista) {
  const a = de.getBoundingClientRect(),
    ax = a.left + a.width / 2,
    ay = a.top + a.height / 2;
  let melhor = null,
    nota = 1e9;
  for (const e of lista) {
    if (e === de) continue;
    const b = e.getBoundingClientRect(),
      frente = dx > 0 ? b.left - a.right : dx < 0 ? a.left - b.right : dy > 0 ? b.top - a.bottom : a.top - b.bottom;
    if (frente < -6) continue;
    const lado = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right),
      centro = dx ? Math.abs(b.top + b.height / 2 - ay) : Math.abs(b.left + b.width / 2 - ax),
      n = frente + lado * 6 + centro * 0.35;
    if (n < nota) {
      nota = n;
      melhor = e;
    }
  }
  return melhor;
}
addEventListener('keydown', e => {
  const m = jan(),
    raiz = m || (G.scr === 'home' && document.getElementById('screen'));
  if (!raiz) return;
  if (DIR[e.key] || ['Tab', 'Enter', 'Escape', ' '].includes(e.key)) teclas(true);
  const f = document.activeElement,
    dentro = raiz.contains(f) && f !== $('.panel', raiz),
    campo = f?.tagName === 'INPUT' ? f.type : '',
    come = () => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
  if (seq && !['Tab', 'Shift', 'Enter'].includes(e.key)) {
    seq.fim();
    return come();
  }
  if (e.key === 'Escape') {
    if (!m) return;
    come();
    if (m.dataset.fechar) act[m.dataset.fechar]?.('');
  } else if (e.key === 'Tab' && m) {
    const l = focaveis(m),
      i = l.indexOf(f);
    come();
    l.at(e.shiftKey ? (i < 0 ? -1 : i - 1) : (i + 1) % l.length)?.focus();
  } else if (DIR[e.key] && !e.altKey && !e.ctrlKey && !e.metaKey) {
    const lado = e.key === 'ArrowLeft' || e.key === 'ArrowRight';
    if ((campo && lado) || campo === 'range') {
      if (lado) return e.stopImmediatePropagation();
    }
    come();
    const l = focaveis(raiz),
      v = dentro ? vizinho(f, DIR[e.key], l) : $('[data-foco]', raiz) || l.find(x => x.matches('.b.pri')) || l[0];
    v?.focus();
    v?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  } else if (e.key === 'Enter' && !dentro) {
    const p = $('.b.pri:not(:disabled)', raiz);
    if (p) {
      come();
      p.click();
    }
  } else if (e.key === 'Enter' && campo === 'text') $(`[data-a="${f.dataset.enter}"]`, raiz)?.click();
  else if (m && !campo && (e.code === 'Space' || /^Digit[1-4]$/.test(e.code))) e.stopImmediatePropagation();
});
