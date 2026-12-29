// Aplica as preferências de acessibilidade e conforto (P.set) na página, na câmera e no som.
// Os valores padrão ficam em meta.js, junto do resto do save.
import { P, save } from '../meta.js';
import * as A from '../audio.js';
import { calmo, poeCalmo, aoMudarCalmo } from './calmo.js';
import { escala } from './escala.js';

let stage,
  depois = () => {};
const svg = b => `<svg viewBox="0 0 24 24" aria-hidden="true">${b}</svg>`,
  FALANTE = '<path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  traco = d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`;
export const ICONE_SOM = svg(FALANTE + traco('M16.5 9.2a4 4 0 0 1 0 5.6M19 6.2a8.2 8.2 0 0 1 0 11.6')),
  ICONE_MUDO = svg(FALANTE + traco('M16.5 9.5l5 5M21.5 9.5l-5 5'));

export function inicia(st, f) {
  stage = st;
  depois = f || depois;
  aoMudarCalmo(aplica);
  aplica();
}
export function volume() {
  const s = P.set;
  if (s.mudo) A.setVol(0, 0, 0);
  else A.setVol(s.s, s.m, s.a);
}
export function aplica() {
  const s = P.set,
    h = document.documentElement.classList;
  poeCalmo(s.calmo);
  h.toggle('calmo', calmo());
  h.toggle('formas', !!s.formas);
  h.toggle('forte', !!s.forte);
  escala([0, 1, 2].includes(s.texto) ? s.texto : 0);
  if (stage) {
    stage.camera.calmo = stage.mira.calmo = calmo();
    stage.camera.firme = !s.tremor;
  }
  volume();
  pintaMudo();
  depois();
}
export function pintaMudo() {
  const m = !!P.set.mudo;
  for (const b of document.querySelectorAll('[data-a="mudo"]')) {
    if (b.classList.contains('ic')) b.innerHTML = m ? ICONE_MUDO : ICONE_SOM;
    b.setAttribute('aria-pressed', m);
    b.classList.toggle('on', m);
  }
}
// Atributos do botão de silenciar: igual no início e na partida
export const botaoMudo = tecla =>
  `<button class="ic ${P.set.mudo ? 'on' : ''}" data-a="mudo" aria-label="Silenciar" aria-pressed="${!!P.set.mudo}" title="Silenciar${tecla ? ` (${tecla})` : ''}">${P.set.mudo ? ICONE_MUDO : ICONE_SOM}</button>`;
export function mudo() {
  P.set.mudo = P.set.mudo ? 0 : 1;
  save();
  volume();
  pintaMudo();
  return P.set.mudo;
}
