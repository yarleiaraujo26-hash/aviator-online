// Ajuda: controles, modos, peças da pista e rever o tutorial. Abre pela pausa, pelos ajustes ou por abrirTela('ajuda').
import { I } from '../icons.js';
import { ARTE } from '../tutorial/arte.js';
import { COMANDOS, PECAS, textoDe } from '../tutorial/licoes.js';
import { frase } from '../tutorial/meio.js';
import { LIMIT, BURACOS } from '../match.js';
import { G, B, abas, act, janela, registrar } from './base.js';

const MODOS = [
  [
    I.iClassico,
    'Clássico',
    `${BURACOS} buracos, 6 jogadores. Vence quem usa menos tacadas, no máximo ${LIMIT} por buraco. O tempo não conta.`,
  ],
  [I.iCorrida, 'Corrida', `${BURACOS} buracos com relógio curto. Cada um dá pontos a quem usa menos tacadas.`],
  [I.iDuelo, 'Duelo', `Você contra um adversário em ${BURACOS} buracos. Menos tacadas vence.`],
  [I.iElim, 'Eliminação', 'Seis jogadores. A cada buraco sai o pior, até sobrar um.'],
  [
    I.flag,
    'Desempate',
    'Empatou no 1º, 2º ou 3º lugar? Os empatados jogam um buraco especial, bem difícil, com uma tacada só. Fica na frente quem parar mais perto do copo.',
  ],
  [I.iTreino, 'Treino', 'Qualquer buraco, sozinho, sem relógio e sem limite de tacadas.'],
  [I.iSorte, 'Tacada da sorte', 'Uma tacada grátis por dia. Quanto mais perto do alvo, melhor o baú.'],
  [I.iAmigos, 'Amigos', 'Crie uma sala e passe o código para jogar com quem você conhece.'],
];
const NOME = { forca: 'Força', fino: 'Ajuste fino', cancelar: 'Cancelar', camera: 'Câmera', topo: 'Ver de cima', tabela: 'Tabela' };
const ficha = (arte, nome, texto) => `<div>${arte}<div><h3>${nome}</h3>${texto}</div></div>`;
let volta = 'close';
const ABAS = {
  controles: () =>
    `<div class="pecas dois">${ficha(ARTE.bater, 'Bater', (frase('mirar') || frase('mirar', 'mouse')) + '.')}${[
      'forca',
      'fino',
      'cancelar',
      'camera',
      'topo',
      'tabela',
    ]
      .filter(id => COMANDOS.some(l => l.id === id) && textoDe(id))
      .map(id => ficha(ARTE[id], NOME[id], textoDe(id)))
      .join('')}</div>`,
  modos: () => `<div class="pecas dois">${MODOS.map(m => ficha(...m)).join('')}</div>`,
  pecas: () =>
    `<div class="pecas">${Object.entries(PECAS)
      .map(([id, p]) => ficha(ARTE[id], p.nome, p.diz))
      .join('')}</div>`,
};
// v: aba, ou a ação para onde o fechar volta ('pause', 'settings')
act.ajuda = v => {
  if (!ABAS[v]) {
    volta = v === 'settings' ? 'settings' : G.scr === 'game' ? 'pause' : 'close';
    v = 'controles';
  }
  janela({
    id: 'ajuda',
    titulo: 'Ajuda',
    tam: 'l',
    fechar: volta,
    topo: abas('ajuda', v, [
      ['controles', 'Controles'],
      ['modos', 'Modos'],
      ['pecas', 'Peças da pista'],
    ]),
    corpo: ABAS[v](),
    pe: B('tutorial', 'Rever o tutorial', 'wh') + B(volta, 'Voltar', 'pri'),
  });
};
registrar({ id: 'ajuda', nome: 'Ajuda', icone: I.ball, abrir: v => act.ajuda(v) });
