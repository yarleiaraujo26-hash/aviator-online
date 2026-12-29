// Como se faz cada coisa em cada meio de entrada. comando('tacada') usa o meio atual; comando('tacada', 'toque') escolhe.
import { P } from '../meta.js';
import { tecla } from './teclas.js';
import { glifo } from './botoes.js';
import { meio } from './entrada.js';

const T = {
  mirar: {
    mouse: () => `Segure o clique ${P.set.longe ? '' : 'na bola '}e puxe para trás`,
    toque: () => (P.set.longe ? 'Toque e puxe para trás' : 'Toque na bola e puxe para trás'),
    teclado: () => `Vire com ${tecla('esq')} ${tecla('dir')}`,
    controle: () => `${glifo('L')} para os lados`,
  },
  tacada: {
    mouse: () => 'Solte o clique',
    toque: () => 'Solte o dedo',
    teclado: () =>
      P.set.forca
        ? `${tecla('forca')}, acerte a força com ${tecla('sobe')} ${tecla('desce')} e ${tecla('forca')} de novo`
        : `Segure ${tecla('forca')} e solte na força certa`,
    controle: () => `${glifo('L')} para trás dá a força, ${glifo('ok')} bate`,
  },
  cancelar: {
    mouse: () => 'Solte perto da bola, <kbd>Esc</kbd> ou botão direito',
    toque: () => 'Volte o dedo até a bola e solte',
    teclado: () => '<kbd>Esc</kbd>',
    controle: () => glifo('volta'),
  },
  fino: {
    mouse: () => `Segure ${tecla('fino')} enquanto puxa`,
    toque: () => 'Puxe mais longe: o ângulo muda menos',
    teclado: () => `Segure ${tecla('fino')}`,
    controle: () => `Segure ${glifo('finoE')} ou ${glifo('finoD')}`,
  },
  camera: {
    mouse: () => 'Arraste fora da bola ou com o botão direito',
    toque: () => 'Arraste um dedo fora da bola',
    teclado: () => `${tecla('sobe')} ${tecla('desce')}`,
    controle: () => glifo('R'),
  },
  zoom: {
    mouse: () => 'Roda do mouse',
    toque: () => 'Afaste ou junte dois dedos',
    teclado: () => `${tecla('perto')} ${tecla('longe')}`,
    controle: () => `${glifo('esq')} ${glifo('dir')}`,
  },
  topo: {
    mouse: () => 'Botão do mapa, no alto à direita',
    toque: () => 'Botão do mapa, no alto à direita',
    teclado: () => tecla('topo'),
    controle: () => glifo('topo'),
  },
  rumo: { teclado: () => tecla('rumo'), controle: () => glifo('rumo') },
  situacao: { teclado: () => tecla('situacao'), controle: () => glifo('info') },
  frases: {
    mouse: () => 'Botão do balão, embaixo à direita',
    toque: () => 'Botão do balão, embaixo à direita',
    teclado: () => `${tecla('frase1')} a ${tecla('frase4')}`,
    controle: () => glifo('cruz'),
  },
  pausa: {
    mouse: () => 'Botão de pausa, no alto à direita',
    toque: () => 'Botão de pausa, no alto à direita',
    teclado: () => '<kbd>Esc</kbd>',
    controle: () => glifo('menu'),
  },
};
export const NOMES = {
  mirar: 'Mirar',
  tacada: 'Força e tacada',
  cancelar: 'Cancelar',
  fino: 'Ajuste fino',
  camera: 'Girar a câmera',
  zoom: 'Aproximar e afastar',
  topo: 'Ver a pista de cima',
  rumo: 'Virar para o caminho',
  situacao: 'Ler distância e placar',
  frases: 'Frases rápidas',
  pausa: 'Pausar',
};
export const comando = (acao, m = meio()) => T[acao]?.[m]?.() || '';

// Três dicas dos primeiros buracos
export const dica = (i, m = meio()) =>
  [
    `${comando('mirar', m)}. ${comando('tacada', m)}.`,
    {
      mouse: `${comando('camera', m)} para girar a câmera. Também dá para jogar no teclado ou com controle.`,
      toque: 'Arraste fora da bola para girar a câmera. Dois dedos aproximam.',
      teclado: `Mais precisão: ${tecla('fino')}. Câmera: ${tecla('sobe')} ${tecla('desce')} ${tecla('perto')} ${tecla('longe')}.`,
      controle: `${glifo('R')} gira a câmera. ${glifo('finoE')} deixa a mira mais fina.`,
    }[m],
    {
      mouse: `Solte perto da bola para cancelar. Segure ${tecla('fino')} para o ajuste fino e aperte ${tecla('topo')} para ver a pista de cima.`,
      toque: 'Volte o dedo até a bola para cancelar. O botão do mapa mostra a pista de cima.',
      teclado: `<kbd>Esc</kbd> cancela. ${tecla('topo')} mostra a pista de cima e ${tecla('situacao')} diz a distância do buraco.`,
      controle: `${glifo('volta')} cancela. ${glifo('topo')} mostra a pista de cima.`,
    }[m],
  ][i];

export const comoPula = () => ({ toque: 'Toque para pular', controle: `${glifo('ok')} pula` })[meio()] || 'Clique ou tecla para pular';

// Faixa curta embaixo enquanto a tacada é preparada
export const naMira = (puxando, fixo) => {
  const m = meio();
  if (puxando)
    return m === 'toque' ? 'Volte o dedo até a bola para cancelar' : `${tecla('fino')} ajuste fino <kbd>Esc</kbd> ou botão direito cancela`;
  if (m === 'controle') return `${glifo('ok')} bate ${glifo('finoE')} ajuste fino ${glifo('volta')} cancela`;
  return fixo
    ? `${tecla('sobe')} ${tecla('desce')} força ${tecla('forca')} bate <kbd>Esc</kbd> cancela`
    : `${tecla('esq')} ${tecla('dir')} giram <kbd>Esc</kbd> cancela`;
};
