// Avisos discretos de conquista e de marca nova: um por vez, no canto, sem receber clique e longe da bola.
import * as C from '../progresso/conquistas.js';
import { I } from '../icons.js';
import { G, calmo, drop, layer } from './base.js';

const fila = [];
let ganhas = [],
  ate = 0;
export const avisa = a => fila.push(a);
// Procura conquistas novas. A primeira chamada só anota o que já existia no save.
export function confere() {
  for (const [c, n] of C.novas()) {
    ganhas.push([c, n]);
    avisa({ icone: I.iConquistas, titulo: c.nome, sub: `Conquista de ${C.NOME_DEGRAU[n - 1].toLowerCase()}`, conq: 1 });
  }
}
// Conquistas desde a última chamada; o resultado final as lista, então os avisos pendentes delas saem da fila.
export function colhe() {
  confere();
  const g = ganhas;
  ganhas = [];
  for (let i = fila.length; i--;) if (fila[i].conq) fila.splice(i, 1);
  return g;
}
const cruza = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
function mostra() {
  const agora = performance.now(),
    aberto = document.querySelector('#aviso .aviso'),
    painel = document.querySelector('#modal .panel');
  // uma janela aberta por baixo do aviso tem preferência
  if (aberto && (agora >= ate || (painel && cruza(aberto.getBoundingClientRect(), painel.getBoundingClientRect())))) {
    ate = agora + 200;
    return drop('aviso');
  }
  if (agora < ate) return;
  if (!fila.length || (G.scr !== 'game' && G.scr !== 'home')) return;
  const a = fila[0],
    e = layer(
      'aviso',
      `<div class="aviso" role="status">${a.icone}<span><b>${a.titulo}</b><small>${a.sub}</small></span></div>`,
    ).firstChild,
    b = G.scr === 'game' && G.match?.me?.ball,
    p = b && G.stage.project(b.p),
    bola = p?.ok && { left: p.x - 90, right: p.x + 90, top: p.y - 90, bottom: p.y + 90 },
    livre = () => {
      const r = e.getBoundingClientRect();
      return !(painel && cruza(r, painel.getBoundingClientRect())) && !(bola && cruza(r, bola));
    };
  // com janela aberta espera ela fechar, a não ser que caiba ao lado; se a bola estiver embaixo, troca de lado
  if (!livre()) {
    e.classList.add('esq');
    if (!livre()) return drop('aviso');
  }
  fila.shift();
  if (!calmo()) e.classList.add('entra');
  ate = agora + 3400;
}
setInterval(mostra, 250);
// a primeira volta vem depois de o save carregar
setInterval(confere, 1500);
