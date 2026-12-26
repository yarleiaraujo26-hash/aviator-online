// Um arquivo por mundo. O id é o mesmo de THEMES em holes.js. Contrato e exemplos: LEIA.md.
import * as bosque from './bosque.js';
import * as canion from './canion.js';
import * as gelo from './gelo.js';
import * as selva from './selva.js';
import * as vento from './vento.js';

export const CENARIOS = { bosque, canion, gelo, selva, vento };

// Valores usados quando o look do mundo não informa a chave. Os objetos internos também são completados chave a chave.
const PADRAO = {
  g1: 0x86cf4c,
  g2: 0x74bf3f,
  wall: 0xb06a3c,
  skirt: 0x6b3a22,
  land: 0x5aa63f,
  land2: 0x3c8233,
  top: 0x3f9fe8,
  hor: 0xd6f1ff,
  water: 0x2f9fd8,
  fundo: undefined,
  areia: 0xf3d58a,
  margem: 0xcdbf95,
  tufo: undefined,
  pedra: 0xb06a48,
  malho: 0x5b8fd6,
  solo: 'relva',
  chao: 'terra',
  exposicao: 1,
  sol: { dir: [12, 18, 9], cor: 0xfff0cf, int: 3 },
  amb: { cor: 0xbfe0ff, chao: 0x6f9a4a, int: 1.4 },
  contorno: { cor: 0xffffff, int: 0.35 },
  nevoa: { de: 45, ate: 170, dens: 0.2, alt: 3, base: 0, sol: 0.6 },
  nuvem: { cor: 0xffffff, quanto: 0.5 },
  mureta: { tipo: 'madeira', cor: 0xb06a3c, cor2: 0xd79a5e },
  gelo: { cor: 0x7fc8f2, cor2: 0xbfe9ff },
  bandeira: 0xf0342f,
  efeito: { piso: 'grama', fora: 'poeira', roda: true },
};
const completa = look => {
  const o = { ...PADRAO, ...look };
  for (const k in PADRAO) if (PADRAO[k] && typeof PADRAO[k] === 'object') o[k] = { ...PADRAO[k], ...look[k] };
  return o;
};
export const LOOK = Object.fromEntries(Object.entries(CENARIOS).map(([k, m]) => [k, completa(m.look)]));
