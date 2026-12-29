// O meio que o jogador usa agora e as frases que citam botões. Quem ensina um comando chama frase(id):
// a frase certa para mouse, teclado, toque ou controle, ou '' se aquele meio não tem o comando (a lição não aparece).
// Para completar um meio: Object.assign(FRASES.controle, { mirar: '...' }); vale texto ou função que devolve texto. Para avisar a troca: usaMeio('controle').
// Teclas e botões vêm de ../acesso: o jogador pode trocar as teclas, e o controle pode ser de outra marca.
import { P } from '../meta.js';
import { tecla } from '../acesso/teclas.js';
import { glifo } from '../acesso/botoes.js';

const fixa = () => !!P.set.forca;
export const FRASES = {
  mouse: {
    mirar: () => (P.set.longe ? 'Segure o clique, puxe para trás e solte' : 'Segure a bola, puxe para trás e solte'),
    naBola: 'Comece com o cursor em cima da bola',
    maisLonge: 'Puxe mais para trás antes de soltar',
    soltar: 'Solte para bater',
    forca: 'Quanto mais longe você puxa, mais forte a bola sai.',
    fino: () => `Segure ${tecla('fino')} ao puxar para mirar bem devagar.`,
    cancelar: 'Mudou de ideia? Volte até a bola e solte para cancelar.',
    camera: 'Arraste fora da bola para girar a câmera.',
    topo: () => `Aperte ${tecla('topo')} para ver a pista de cima.`,
    placar: () => `${tecla('forca')} vai direto para o placar`,
  },
  teclado: {
    mirar: () =>
      fixa() ? `Vire com ${tecla('esq')} ${tecla('dir')} e aperte ${tecla('forca')}` : `Segure ${tecla('forca')} e solte na força certa`,
    maisLonge: () => (fixa() ? `Aperte ${tecla('forca')} de novo para bater` : `Segure ${tecla('forca')} por mais tempo`),
    soltar: () => (fixa() ? `Força com ${tecla('sobe')} ${tecla('desce')}. ${tecla('forca')} bate` : 'Solte para bater'),
    forca: () =>
      fixa()
        ? `Ajuste a força com ${tecla('sobe')} e ${tecla('desce')}, sem pressa.`
        : `A barra sobe e desce: solte ${tecla('forca')} na força que quiser.`,
    fino: () => `Segure ${tecla('fino')} com ${tecla('esq')} ou ${tecla('dir')} para mirar bem devagar.`,
    cancelar: 'Mudou de ideia? <kbd>Esc</kbd> cancela a tacada.',
    camera: () => `Gire a mira com ${tecla('esq')} e ${tecla('dir')}.`,
    topo: () => `Aperte ${tecla('topo')} para ver a pista de cima.`,
    placar: () => `${tecla('forca')} vai direto para o placar`,
  },
  toque: {
    mirar: () => (P.set.longe ? 'Toque, puxe para trás e solte' : 'Toque na bola, puxe para trás e solte'),
    naBola: 'Comece com o dedo em cima da bola',
    maisLonge: 'Puxe mais para trás antes de soltar',
    soltar: 'Solte para bater',
    forca: 'Quanto mais longe você puxa, mais forte a bola sai.',
    fino: 'Quanto mais longe você puxa, mais devagar a mira gira.',
    cancelar: 'Mudou de ideia? Volte o dedo até a bola e solte para cancelar.',
    camera: 'Arraste fora da bola para girar a câmera. Dois dedos aproximam.',
    topo: 'Toque no botão do mapa para ver a pista de cima.',
  },
  controle: {
    mirar: () => `Puxe ${glifo('L')} para trás e aperte ${glifo('ok')}`,
    maisLonge: () => `Deixe ${glifo('L')} para trás até a força certa`,
    soltar: () => `${glifo('ok')} bate`,
    forca: () => `${glifo('L')} para trás aumenta a força, para a frente diminui.`,
    fino: () => `Segure ${glifo('finoE')} ou ${glifo('finoD')} para mirar bem devagar.`,
    cancelar: () => `Mudou de ideia? ${glifo('volta')} cancela a tacada.`,
    camera: () => `Gire a câmera com ${glifo('R')} e a mira com ${glifo('L')}.`,
    topo: () => `Aperte ${glifo('topo')} para ver a pista de cima.`,
    placar: () => `${glifo('ok')} vai direto para o placar`,
  },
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
