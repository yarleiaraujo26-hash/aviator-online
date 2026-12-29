// Voz para leitor de tela. fala('texto') entra numa região aria-live que ninguém vê; o que chega junto é lido junto.
const e = document.createElement('div');
e.id = 'leitor';
e.setAttribute('aria-live', 'polite');
e.setAttribute('role', 'status');
document.body.append(e);
let fila = [],
  t,
  limpa;
export const dito = []; // últimas falas, para os testes
export function fala(texto, espera = 120) {
  const s = String(texto)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n))
    .replace(/\s+/g, ' ')
    .trim();
  if (!s || fila.includes(s)) return;
  fila.push(s);
  clearTimeout(t);
  t = setTimeout(() => {
    const p = document.createElement('p');
    p.textContent = fila.join(' ');
    dito.push(p.textContent);
    if (dito.length > 60) dito.shift();
    fila = [];
    // parágrafo novo a cada vez: o mesmo texto repetido também é lido
    e.replaceChildren(p);
    clearTimeout(limpa);
    limpa = setTimeout(() => e.replaceChildren(), 8000);
  }, espera);
}
