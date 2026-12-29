// Tamanho do texto em 3 níveis. O CSS do jogo é todo em px, então cada font-size vira calc(Npx + var(--tx)):
// o texto pequeno, que é o que se lê mal, cresce mais em proporção que os títulos. Ícones e letreiros ficam como estão.
let feito = false;
const TETO = 34;
function percorre(regras) {
  for (const r of regras) {
    if (r.cssRules?.length) percorre(r.cssRules);
    const f = r.style?.fontSize && /^([\d.]+)px$/.exec(r.style.fontSize);
    if (f && +f[1] < TETO && !/svg\s*(,|$)/.test(r.selectorText || '')) r.style.fontSize = `calc(${f[1]}px + var(--tx, 0px))`;
  }
}
export function escala(nivel) {
  const h = document.documentElement;
  if (nivel && !feito) {
    feito = true;
    for (const s of document.styleSheets) percorre(s.cssRules);
  }
  h.style.setProperty('--tx', [0, 2, 4][nivel] + 'px');
  h.classList.toggle('tx1', nivel === 1);
  h.classList.toggle('tx2', nivel === 2);
  h.classList.toggle('tx', nivel > 0);
}
