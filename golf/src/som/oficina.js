// Escreve qualquer amostra do jogo a partir de um pedido simples. Roda num Worker, para não roubar tempo do desenho;
// sem Worker, o motor chama a mesma função na hora.
import { sala } from './sintese.js';
import { S } from './efeitos.js';
import { INST } from './musica.js';
import { AMB, LACOS, montaLaco } from './ambiente.js';

const RECEITA = {
  inst(n, a) {
    const f = INST[n].faz(a).pronta(0.9);
    return [[f.d], f.sr];
  },
  efeito(n, k, o, i) {
    const f = S[n].faz(k, o, i).pronta(0.95);
    return [[f.d], f.sr];
  },
  amb: (id, i) => [montaLaco(AMB[id].lacos[i][0]), 22050],
  laco: n => [LACOS[n].faz(), 22050],
  sala: (dur, brilho, refl, sr) => [sala(dur, brilho, refl, sr), sr],
};
export const escreve = ([tipo, ...a]) => RECEITA[tipo](...a);

if (typeof WorkerGlobalScope !== 'undefined')
  onmessage = ({ data: { k, p, m } }) => {
    if (m) return postMessage({ m });
    const [c, sr] = escreve(p);
    postMessage(
      { k, c, sr },
      c.map(x => x.buffer),
    );
  };
