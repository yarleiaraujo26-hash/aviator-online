// O meio que o jogador usa agora e as frases que citam botões. Quem ensina um comando chama frase(id):
// a frase certa para mouse, teclado, toque ou controle, ou '' se aquele meio não tem o comando (a lição não aparece).
// Para completar um meio: Object.assign(FRASES.controle, { mirar: '...' }); vale texto ou função que devolve texto. Para avisar a troca: usaMeio('controle').
export const FRASES = {
  mouse: {
    mirar: 'Segure a bola, puxe para trás e solte',
    naBola: 'Comece com o cursor em cima da bola',
    maisLonge: 'Puxe mais para trás antes de soltar',
    soltar: 'Solte para bater',
    forca: 'Quanto mais longe você puxa, mais forte a bola sai.',
    fino: 'Segure <kbd>Shift</kbd> ao puxar para mirar bem devagar.',
    cancelar: 'Mudou de ideia? Volte até a bola e solte para cancelar.',
    camera: 'Arraste fora da bola para girar a câmera.',
    topo: 'Aperte <kbd>C</kbd> para ver a pista de cima.',
    placar: '<kbd>Espaço</kbd> vai direto para o placar',
  },
  teclado: {
    mirar: 'Segure <kbd>Espaço</kbd> e solte na força certa',
    maisLonge: 'Segure <kbd>Espaço</kbd> por mais tempo',
    soltar: 'Solte para bater',
    forca: 'A barra sobe e desce: solte <kbd>Espaço</kbd> na força que quiser.',
    fino: 'Segure <kbd>Shift</kbd> com as setas para mirar bem devagar.',
    cancelar: 'Mudou de ideia? <kbd>Esc</kbd> cancela a tacada.',
    camera: 'Gire a mira com <kbd>←</kbd> e <kbd>→</kbd>.',
    topo: 'Aperte <kbd>C</kbd> para ver a pista de cima.',
    placar: '<kbd>Espaço</kbd> vai direto para o placar',
  },
  toque: {
    mirar: 'Toque na bola, puxe para trás e solte',
    naBola: 'Comece com o dedo em cima da bola',
    maisLonge: 'Puxe mais para trás antes de soltar',
    soltar: 'Solte para bater',
    forca: 'Quanto mais longe você puxa, mais forte a bola sai.',
    cancelar: 'Mudou de ideia? Volte até a bola e solte para cancelar.',
    camera: 'Arraste fora da bola para girar a câmera.',
    topo: 'Toque no botão do mapa para ver a pista de cima.',
  },
  controle: {},
};
let atual = 'mouse';
const ouve = new Set();
export const meio = () => atual;
export function usaMeio(m) {
  if (m === atual || !FRASES[m]) return;
  atual = m;
  ouve.forEach(f => f(m));
}
export const aoTrocarMeio = f => ouve.add(f);
export const frase = (id, m = atual) => {
  const f = FRASES[m][id];
  return (typeof f === 'function' ? f() : f) || '';
};

// O teclado é percebido em tutorial.js, quando o jogador mira ou carrega a força por ele.
if (typeof document !== 'undefined') {
  if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) atual = 'toque';
  addEventListener('pointerdown', e => usaMeio(e.pointerType === 'touch' ? 'toque' : 'mouse'), true);
}
