// Primeiros passos: do save novo à terceira partida, sempre um objetivo e um prêmio.
import { P, da, save, unlocked, level } from '../meta.js';
import { THEMES } from '../holes.js';

const M2 = THEMES[1];
// vai: botão que leva ao objetivo ([ação, valor])
export const PASSOS = [
  {
    id: 'partida',
    nome: 'Jogue a primeira partida',
    sub: () => 'Clássico no Bosque Verde, 3 buracos. Vale até perdendo.',
    ok: () => P.st.m >= 1,
    vai: ['play', 'classic:0'],
    r: { bau: 'madeira', cartas: { raiz: 2 }, xp: 20 },
  },
  {
    id: 'taco',
    nome: 'Melhore um taco',
    sub: () => 'O baú do primeiro passo traz as cartas para o Raiz subir de nível.',
    ok: () => Object.values(P.clubs).some(c => c.lv > 1),
    vai: ['tela', 'colecao:club'],
    r: { gems: 10 },
  },
  {
    id: 'corrida',
    nome: 'Jogue uma Corrida',
    sub: () => 'Todos batem ao mesmo tempo. Quem emboca antes pontua mais.',
    ok: () => (P.modos.rush?.m || 0) >= 1,
    vai: ['play', 'rush:0'],
    r: { coins: 150, visual: ['ball', 'sol'] },
  },
  {
    id: 'sorte',
    nome: 'Tente a Tacada da sorte',
    sub: () => 'Uma tacada só, grátis uma vez por dia. Quanto mais perto do alvo, melhor o baú.',
    ok: () => (P.fatos.sorte || 0) >= 1,
    vai: ['tela', 'sorte'],
    r: { gems: 5, visual: ['trail', 'limao'] },
  },
  {
    id: 'mundo',
    nome: `Jogue em ${M2.name}`,
    sub: () =>
      unlocked(1) ? 'O segundo mundo já está aberto.' : `Abre no nível ${M2.level}. Você está no ${level().l}: jogue mais uma partida.`,
    ok: () => !!P.fatos['m-' + M2.id],
    vai: ['worlds', 'classic'],
    pode: () => unlocked(1),
    r: { bau: 'prata', visual: ['flag', 'listrada'] },
  },
];
export const recebeu = p => P.passos.includes(p.id);
export const ativo = () => !P.passos.includes('fim');
export const pronto = p => !recebeu(p) && p.ok();
export const atual = () => PASSOS.find(p => !recebeu(p));
export function receber(id) {
  const p = PASSOS.find(x => x.id === id);
  if (!p || !pronto(p)) return null;
  P.passos.push(id);
  if (PASSOS.every(recebeu)) P.passos.push('fim');
  save();
  return da(p.r);
}
