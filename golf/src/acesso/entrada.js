// Por onde o jogador está comandando agora: 'mouse', 'toque', 'teclado' ou 'controle'. Muda sozinho a cada uso.
//   meio()            o atual
//   aoTrocar(f)       f(novo) a cada troca
// <html data-entrada="..."> acompanha, para o CSS.
const ouvem = [],
  html = document.documentElement;
let atual = matchMedia('(pointer: coarse)').matches ? 'toque' : 'mouse';
html.dataset.entrada = atual;
export const meio = () => atual;
export const aoTrocar = f => ouvem.push(f);
export function usa(m) {
  if (m === atual) return;
  atual = m;
  html.dataset.entrada = m;
  // alvos maiores continuam depois do primeiro toque, para a tela não pular quando a pessoa alterna
  if (m === 'toque') html.classList.add('dedo');
  ouvem.forEach(f => f(m));
}
if (matchMedia('(any-pointer: coarse)').matches) html.classList.add('dedo');
addEventListener('pointerdown', e => usa(e.pointerType === 'mouse' ? 'mouse' : 'toque'), true);
let andou = 0;
addEventListener(
  'pointermove',
  e => {
    // uma esbarrada no mouse não tira os botões do controle da tela
    if (e.pointerType !== 'mouse' || atual === 'mouse') return void (andou = 0);
    andou += Math.abs(e.movementX) + Math.abs(e.movementY);
    if (andou > 40) usa('mouse');
  },
  { capture: true, passive: true },
);
addEventListener(
  'keydown',
  e => {
    andou = 0;
    if (e.isTrusted && !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key) && e.target.type !== 'text') usa('teclado');
  },
  true,
);
