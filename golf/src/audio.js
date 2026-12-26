// Som do jogo: tudo é sintetizado na hora (nenhum arquivo). Este arquivo é a porta de entrada; o motor fica em som/.
//   play(nome, k) ou play(nome, {k, pos, de, mat, piso, em, g})
//     k: intensidade (cada som explica a sua em som/efeitos.js); pos: [x, y, z] no mundo;
//     de: 'rival' ou 'mundo' (mais baixo, some com a distância); mat: madeira, pedra, gelo, metal;
//     piso: grama, gelo, areia, madeira; em: atraso em segundos; g: volume extra
//   tema(id)       menu, bosque, canion, gelo, selva, vento ou null; troca com transição suave
//   ambiente(id, forca)  mesmo id dos mundos ou null
//   rolar(velocidade, piso)  chame a cada quadro enquanto a bola do jogador rola
//   laco(nome, k, pos)       som contínuo: agua, rajada, moinho, ventilador; chame a cada quadro
//   ouvinte(pos, yaw), tensao(0..1), abafa(bool), setVol(efeitos, musica, ambiente = efeitos)
// Nada aqui lança erro nem faz barulho se o áudio estiver bloqueado ou não existir.
import { Motor } from './som/motor.js';

let ac, m, timer, tentou;
let vol = { s: 0.8, m: 0.4, a: 0.8 };
const quer = { tema: null, amb: null, forca: 1 };
const tocando = () => ac.state === 'running' || performance.now() - tentou < 350;

export function initAudio() {
  if (ac) {
    if (ac.state !== 'running' && !document.hidden) acorda();
    return;
  }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  try {
    ac = new C({ latencyHint: 'interactive' });
    m = new Motor(ac, curva(), oficina());
  } catch {
    ac?.close?.();
    ac = m = undefined;
    return;
  }
  m.tema(quer.tema);
  m.ambiente(quer.amb, quer.forca);
  acorda();
  clearInterval(timer);
  timer = setInterval(() => ac.state === 'running' && seguro(() => m.bate()), 60);
}
// o Worker nasce do próprio texto do jogo (__SOM__ é posto pelo build); onde não puder, tudo roda aqui mesmo
function oficina() {
  try {
    const u = URL.createObjectURL(new Blob([__SOM__], { type: 'text/javascript' })),
      w = new Worker(u);
    setTimeout(() => URL.revokeObjectURL(u), 5000);
    return w;
  } catch {
    return null;
  }
}
function acorda() {
  tentou = performance.now();
  ac.resume()?.catch?.(() => {});
}
// um defeito no som nunca pode parar o jogo
function seguro(f) {
  try {
    f();
  } catch (e) {
    if (!seguro.e) console.warn('Som:', (seguro.e = e));
  }
}
const vivo = f => m && tocando() && seguro(f);
// ouvido percebe volume em curva: o controle ao quadrado soa linear
const curva = () => ({ s: vol.s ** 1.6 * 1.25, m: vol.m ** 1.3 * 1.5, a: vol.a ** 1.6 * 1.1 });

export function setVol(s, mu, a = s) {
  vol = { s, m: mu, a };
  if (m) seguro(() => m.volume(curva()));
}
export const play = (n, o) => vivo(() => m.play(n, o));
export function tema(id) {
  quer.tema = id;
  if (m) m.tema(id);
}
export function ambiente(id, forca = 1) {
  quer.amb = id;
  quer.forca = forca;
  if (m) seguro(() => m.ambiente(id, forca));
}
export const rolar = (v, piso) => vivo(() => m.rolar(v, piso));
export const laco = (n, k, pos) => vivo(() => m.laco(n, k, pos));
export const ouvinte = (p, yaw) => m?.ouvinte(p, yaw);
export const tensao = k => m?.tensao(k);
export const abafa = v => vivo(() => m.abafa(v));
export const estado = () => ({
  estado: ac?.state ?? 'sem',
  nos: m?.vivas ?? 0,
  tema: m?.mus?.id ?? null,
  amb: m?.amb?.id ?? null,
  fila: (m?.fila.length ?? 0) + (m?.marcos.length ?? 0),
  oficina: !!m?.oficina,
  tocou: Object.keys(m?.ult ?? {}),
  lacos: Object.keys(m?.lacos ?? {}),
});

if (typeof document !== 'undefined') {
  // navegadores só liberam som depois de um gesto; teclado também vale
  for (const e of ['pointerdown', 'keydown', 'touchend'])
    addEventListener(e, () => ac?.state !== 'running' && initAudio(), { capture: true, passive: true });
  let t;
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    clearTimeout(t);
    const g = m.saida.gain,
      a = ac.currentTime;
    if (document.hidden) {
      g.setTargetAtTime(0, a, 0.02);
      t = setTimeout(() => document.hidden && ac.suspend().catch(() => {}), 140);
    } else {
      acorda();
      g.setTargetAtTime(1, a, 0.08);
    }
  });
}
