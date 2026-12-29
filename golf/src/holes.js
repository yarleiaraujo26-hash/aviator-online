// Junta os buracos dos 5 mundos numa lista única. O índice é a identidade do buraco (miniaturas, salas online).
import { Course } from './course.js';
import bosque from './mundos/bosque.js';
import canion from './mundos/canion.js';
import gelo from './mundos/gelo.js';
import selva from './mundos/selva.js';
import vento from './mundos/vento.js';
import desempate from './mundos/desempate.js';

export const THEMES = [
  { id: 'bosque', name: 'Bosque Verde', em: 'no Bosque Verde', level: 1, fee: 100 },
  { id: 'canion', name: 'Cânion Vermelho', em: 'no Cânion Vermelho', level: 2, fee: 250 },
  { id: 'gelo', name: 'Vale Gelado', em: 'no Vale Gelado', level: 4, fee: 500 },
  { id: 'selva', name: 'Ruínas da Selva', em: 'nas Ruínas da Selva', level: 6, fee: 1000 },
  { id: 'vento', name: 'Penhasco dos Ventos', em: 'no Penhasco dos Ventos', level: 10, fee: 2500 },
];

export const HOLES = [...bosque, ...canion, ...gelo, ...selva, ...vento];
// Buracos especiais de uma tacada, só para desempate. Ficam fora da lista do treino e das estrelas; o número começa em 900.
export const DESEMPATES = desempate;
export const DES0 = 900;
export const info = i => (i >= DES0 ? DESEMPATES[i - DES0] : HOLES[i]);
export const holesOf = ti => HOLES.map((h, i) => i).filter(i => HOLES[i].theme === THEMES[ti].id);

// Pista montada com antecedência, num momento de folga, para a troca de buraco não travar. Vale uma vez: jogar altera a pista.
let pronta;
export function adianta(i) {
  if (info(i) && pronta?.index !== i) pronta = buildHole(i);
}
export function buildHole(i) {
  if (pronta?.index === i) {
    const c = pronta;
    pronta = null;
    return c;
  }
  const c = new Course();
  info(i).build(c);
  c.finish();
  c.theme = info(i).theme;
  c.index = i;
  return c;
}
