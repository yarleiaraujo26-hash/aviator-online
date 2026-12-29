// Teclas da partida, que o jogador pode trocar. Em P.set.teclas só fica o que difere do padrão.
//   codigos('forca')    ['Space']         acaoDe('KeyC')  'topo'
//   tecla('forca')      '<kbd>Espaço</kbd>' para textos da tela
import { P } from '../meta.js';

export const ACOES = [
  ['esq', 'Mirar para a esquerda', ['ArrowLeft', 'KeyA']],
  ['dir', 'Mirar para a direita', ['ArrowRight', 'KeyD']],
  ['fino', 'Ajuste fino, segurando', ['ShiftLeft', 'ShiftRight']],
  ['forca', 'Força e tacada', ['Space', '']],
  ['rumo', 'Virar para o caminho', ['KeyV', '']],
  ['sobe', 'Câmera para cima', ['ArrowUp', 'KeyW']],
  ['desce', 'Câmera para baixo', ['ArrowDown', 'KeyS']],
  ['perto', 'Aproximar', ['Equal', 'NumpadAdd']],
  ['longe', 'Afastar', ['Minus', 'NumpadSubtract']],
  ['topo', 'Ver a pista de cima', ['KeyC', '']],
  ['situacao', 'Ler distância e placar', ['KeyL', '']],
  ['mudo', 'Silenciar', ['KeyM', '']],
  ['cheia', 'Tela cheia', ['KeyF', '']],
  ['refaz', 'Recomeçar o treino', ['KeyR', '']],
  ['frase1', 'Frase 1', ['Digit1', '']],
  ['frase2', 'Frase 2', ['Digit2', '']],
  ['frase3', 'Frase 3', ['Digit3', '']],
  ['frase4', 'Frase 4', ['Digit4', '']],
];
const PADRAO = Object.fromEntries(ACOES.map(a => [a[0], a[2]])),
  // Esc sai de tudo, Tab e Enter andam pelos botões: não podem ser trocadas
  PRESAS = /^(Escape|Tab|Enter|NumpadEnter|Meta.*|Control.*|Alt.*|ContextMenu|F\d+|CapsLock|NumLock|PrintScreen|)$/;
export const podeUsar = code => !PRESAS.test(code);

export function codigos(acao) {
  const v = P.set.teclas?.[acao];
  return Array.isArray(v) ? v.filter(c => typeof c === 'string' && c && podeUsar(c)) : PADRAO[acao].filter(Boolean);
}
export const vagas = acao => {
  const v = P.set.teclas?.[acao];
  return [0, 1].map(i => (Array.isArray(v) ? v : PADRAO[acao])[i] || '');
};
export const acaoDe = code => ACOES.find(a => codigos(a[0]).includes(code))?.[0];
export const nomeDaAcao = id => ACOES.find(a => a[0] === id)?.[1];
export const trocadas = () => Object.keys(P.set.teclas || {}).length > 0;

// Põe a tecla na vaga i da ação. Se era de outra ação, sai de lá; devolve o nome de quem perdeu.
export function troca(acao, i, code) {
  if (!podeUsar(code)) return null;
  const t = (P.set.teclas = { ...P.set.teclas }),
    dono = acaoDe(code);
  let perdeu = null;
  const poe = (id, v) => (v.join() === PADRAO[id].join() ? delete t[id] : (t[id] = v));
  if (dono)
    poe(
      dono,
      vagas(dono).map(c => (c === code ? '' : c)),
    );
  if (dono && dono !== acao) perdeu = nomeDaAcao(dono);
  const v = vagas(acao);
  v[i] = code;
  poe(acao, v);
  return perdeu || '';
}
export const restaura = () => (P.set.teclas = {});

const NOMES = {
  Space: 'Espaço',
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ShiftLeft: 'Shift',
  ShiftRight: 'Shift direito',
  Backspace: 'Apagar',
  Delete: 'Del',
  Insert: 'Ins',
  PageUp: 'Page Up',
  PageDown: 'Page Down',
  Equal: '=',
  Minus: '-',
  Comma: ',',
  Period: '.',
  Slash: ';',
  IntlRo: '/',
  Semicolon: 'Ç',
  Quote: '~',
  BracketLeft: '´',
  BracketRight: '[',
  Backslash: ']',
  Backquote: "'",
  NumpadAdd: '+ num.',
  NumpadSubtract: '- num.',
  NumpadMultiply: '* num.',
  NumpadDivide: '/ num.',
  NumpadDecimal: ', num.',
};
// o navegador sabe o que está impresso na tecla deste teclado; sem isso vale o ABNT2
let mapa = null;
globalThis.navigator?.keyboard
  ?.getLayoutMap?.()
  .then(m => (mapa = m))
  .catch(() => {});
export function rotulo(code) {
  if (/^(Space|Arrow|Shift|Numpad)/.test(code) && NOMES[code]) return NOMES[code];
  const m = mapa?.get(code);
  if (m) return m.toUpperCase();
  return NOMES[code] || code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
}
const limpo = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const nomeTecla = acao => (codigos(acao)[0] ? rotulo(codigos(acao)[0]) : 'sem tecla');
export const tecla = acao => `<kbd>${limpo(nomeTecla(acao))}</kbd>`;
