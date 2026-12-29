// Observa a partida e conta os fatos que viram conquista, marca e desafio. Não mexe em bola nem em regra.
import { soma, maior, track, P } from '../meta.js';
import { anota } from './marcas.js';

const novo = () => ({ muros: 0, fora: 0, tira: null, alto: 0 });
let r = novo(),
  g = {}; // fatos da partida inteira

// Metros de rota até o copo a partir do trecho mais próximo da linha-guia. A conta do bot não serve: ela soma
// multa por estar longe da linha.
function falta(c, p) {
  let r = 0,
    d = 1e9;
  for (let i = 0; i < c.guide.length - 1; i++) {
    const a = c.guide[i],
      v = c.guide[i + 1].map((x, k) => x - a[k]),
      L = v[0] ** 2 + v[1] ** 2 + v[2] ** 2 || 1,
      t = Math.max(0, Math.min(1, v.reduce((q, x, k) => q + x * (p[k] - a[k]), 0) / L)),
      e = Math.hypot(p[0] - a[0] - v[0] * t, (p[1] - a[1] - v[1] * t) * 2, p[2] - a[2] - v[2] * t);
    if (e < d) {
      d = e;
      r = c.rem[i + 1] + Math.sqrt(L) * (1 - t);
    }
  }
  return r;
}
// Atalho: a tacada venceu bem mais rota do que a bola andou. Sobra 45% e 3 blocos para curva por dentro não contar.
function atalho(m, b) {
  const t = r.tira;
  r.tira = null;
  if (!t?.vale || falta(m.course, b.p) > t.rem - 6 || Math.hypot(...t.de.map((x, i) => x - b.p[i])) < 5) return;
  if (!m.solo) soma('atalho');
  g.atalho = true;
}
// Uma vez por quadro, com a bola do jogador
export function quadro(m) {
  const b = m.me?.ball,
    t = r.tira;
  if (!b || m.phase !== 'play' || b.oob) return;
  // normal do piso para baixo: só no alto de um looping
  if (r.alto && b.n[1] > 0.8) r.alto = 0;
  if (!r.alto && !b.rest && b.n[1] < -0.7) {
    r.alto = 1;
    if (!m.solo) soma('loop');
  }
  if (!t) return;
  const p = b.p;
  t.anda += Math.hypot(p[0] - t.p[0], p[1] - t.p[1], p[2] - t.p[2]);
  t.p = [...p];
  if (!t.vale && b.ground && !b.tele) {
    const ganho = t.rem - falta(m.course, p);
    t.vale = ganho > t.anda * 1.45 + 3;
  }
}
// Devolve 's' quando a embocada melhorou a marca de tacadas do buraco
export function evento(m, ev, d) {
  if (m.mode === 'sorte' || m.noDes) return;
  const me = m.me,
    meu = d?.p === me,
    conta = (...a) => m.solo || soma(...a);
  if (ev === 'hole') {
    r = novo();
    if (d.i === 0) g = { melhor: true, passou: 0 };
  }
  if (ev === 'shot' && meu) {
    r.muros = 0;
    r.tira = { de: [...me.ball.p], p: [...me.ball.p], anda: 0, rem: falta(m.course, me.ball.p), vale: false };
  }
  if (ev === 'coin' && meu && !m.solo) {
    soma('moeda');
    track('coin');
  }
  if (ev === 'ball' && meu) {
    if ((d.ev === 'wall' && d.v > 0.8) || d.ev === 'bumper') r.muros++;
    if (d.ev === 'oob') {
      r.fora++;
      r.tira = null;
      if (!m.solo) P.fatos.dentro = 0;
    }
    if (d.ev === 'stop' || d.ev === 'holed') atalho(m, me.ball);
  }
  if (ev === 'done' && meu && !d.gaveUp) return embocou(m, me, conta);
  if (ev === 'close' && !m.solo) {
    const c = me.card.at(-1);
    if (!c) return; // entrou na sala com a partida andando
    if (!c.ok || m.players.some(p => p !== me && !p.gaveUp && p.score < c.s)) g.melhor = false;
    if (m.i === 0) g.ruim = m.ranking().indexOf(me) >= m.players.length / 2;
    // na Eliminação, quem saiu não volta: basta ver se o jogador ainda está
    if (m.elim && m.i === 0 && !me.fora) track('elim');
  }
}
function embocou(m, me, conta) {
  const h = m.info,
    n = me.strokes,
    d = n - h.par;
  conta('sink');
  if (n === 1) {
    conta('ace');
    conta('ace-' + h.theme);
  }
  if (d < 0) conta('abaixo');
  if (d <= -2) conta('eagle');
  if (r.muros >= 3) conta('tabela');
  if (!m.solo) {
    if (m.left < 10) soma('fio');
    if (me.doneT <= 8) soma('raio');
    if (!r.fora) {
      maior('dentroMax', soma('dentro'));
      track('limpo');
    }
    const q = m.course.coinList.length;
    if (q && me.ball.got.length === q) soma('todas');
  }
  return anota(h, n, me.doneT);
}
// Fim da partida, chamado antes de salvar
export function fim({ venceu, modo, tema }) {
  soma('m-' + tema);
  if (!venceu) return;
  soma('w-' + tema);
  if (modo === 'elim' && g.melhor) soma('intocavel');
  if (g.ruim && modo !== 'duelo' && modo !== 'elim') soma('virada');
}
