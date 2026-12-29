// Porta de entrada do acesso: main.js só chama inicia(), evento() e quadro(). Guia no fim de telas/LEIA.md.
import * as Prefs from './prefs.js';
import * as Formas from './formas.js';
import * as Contraste from './contraste.js';
import * as Narra from './narrador.js';
import { fala } from './leitor.js';
import { Pad } from './gamepad.js';
import { toque } from './toque.js';
import { acaoDe } from './teclas.js';
import { G, act, drop, layer, toast } from '../telas/base.js';

let ctl, pad;
export function inicia(stage, controle, cv, cena) {
  ctl = controle;
  const mostra = t => toast(t, 6000);
  pad = new Pad({ ctl, cena, act, G, toast, layer, drop, avisaSituacao: mostra });
  toque(cv, ctl, () => G.scr === 'game' && !G.demo && !!G.match);
  // o leitor de tela entrega as teclas ao jogo em vez de usá-las para navegar
  cv.setAttribute('role', 'application');
  act.mudo = () => {
    const m = Prefs.mudo();
    fala(m ? 'Som desligado' : 'Som ligado');
  };
  act.situacao = () => G.scr === 'game' && G.match && !G.demo && mostra(Narra.situacao(G.match, ctl.angulo));
  // silenciar vale em qualquer tela
  addEventListener(
    'keydown',
    e => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.type === 'text' || document.querySelector('[data-captura]')) return;
      if (acaoDe(e.code) === 'mudo') act.mudo();
    },
    true,
  );
  Prefs.inicia(stage, () => G.match && Formas.buraco(stage, G.match));
}
export function evento(ev, d) {
  const m = G.match;
  if (ev === 'hole') Formas.buraco(G.stage, m);
  if (G.demo) return;
  Narra.evento(m, ev, d, ctl.angulo);
  if (d?.p !== m.me) return;
  if (ev === 'shot') pad.vibra(0.25 + 0.6 * d.pow, 80);
  if (ev !== 'ball') return;
  if (d.ev === 'wall' && d.v > 2.5) pad.vibra(Math.min(0.6, d.v / 14), 50);
  if (d.ev === 'holed') pad.vibra(0.8, 260);
  if (d.ev === 'oob') pad.vibra(0.5, 180);
}
// antes de atualizar a partida
export const comeca = dt => pad.quadro(dt);
// depois de atualizar, antes de desenhar
export function quadro(dt) {
  const m = G.match;
  Formas.quadro();
  Contraste.quadro(G.stage, !G.demo && G.scr === 'game' && !!m && !m.me?.done && !m.me?.ball.tele);
  if (!G.demo && m) Narra.quadro(dt, m, ctl);
}
