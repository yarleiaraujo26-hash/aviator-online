// Movimento reduzido: vale o que o sistema pede ou a opção do jogo (P.set.calmo). Sem dependências: câmera e telas usam.
const q = matchMedia('(prefers-reduced-motion: reduce)');
let sempre = false;
export const calmo = () => sempre || q.matches;
export const poeCalmo = v => (sempre = !!v);
export const aoMudarCalmo = f => q.addEventListener?.('change', f);
