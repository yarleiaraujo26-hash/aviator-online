// O que se ensina: lições de comando e de peça, e onde cada peça está na pista.
import { frase } from './meio.js';

// Peças: nome e frase servem para a lição na pista e para a Ajuda. `ev`: o que a bola faz quando usa a peça.
export const PECAS = {
  areia: { nome: 'Areia', diz: 'A areia freia a bola. Bata mais forte para sair dela.' },
  gelo: { nome: 'Gelo', diz: 'No gelo a bola desliza e demora a parar. Bata mais fraco.' },
  gelofino: { nome: 'Gelo fino', diz: 'O gelo fino quebra se a bola passar devagar. Atravesse com força.' },
  esteira: { nome: 'Esteira de água', diz: 'A correnteza carrega a bola para o lado que a água corre.' },
  impulso: { nome: 'Acelerador', diz: 'As setas azuis dão um empurrão na bola.', ev: 'boost' },
  mola: { nome: 'Mola', diz: 'A mola joga a bola para o alto. Passe por cima dela.', ev: 'spring' },
  tubo: { nome: 'Tubo e toca', diz: 'A bola que cai no buraco escuro sai em outro ponto da pista.', ev: 'teleIn' },
  portal: { nome: 'Portal', diz: 'A bola entra em um portal e sai no outro, com a mesma força.', ev: 'teleIn' },
  botao: { nome: 'Botão e porta', diz: 'Passe a bola no botão para liberar o caminho.', ev: 'button' },
  ima: { nome: 'Ímã', diz: 'O ímã puxa a bola que passa perto. Mire um pouco para fora.' },
  canhao: { nome: 'Canhão', diz: 'Leve a bola até o canhão. Ele atira sozinho.', ev: 'cannon' },
  elevador: { nome: 'Elevador', diz: 'Entre quando o elevador estiver no seu piso. Ele leva a bola.' },
  vento: { nome: 'Vento', diz: 'O vento empurra a bola. Mire um pouco contra ele.' },
  batedor: { nome: 'Batedor', diz: 'A bola que bate aqui volta com mais força.', ev: 'bumper' },
  ritmo: { nome: 'Peças que se mexem', diz: 'Esta peça se mexe. Espere a hora certa para bater.' },
};

const DE_ZONA = { sand: 'areia', ice: 'gelo', thin: 'gelofino', belt: 'esteira', boost: 'impulso', spring: 'mola', button: 'botao' },
  DE_PECA = {
    portal: 'portal',
    cannon: 'canhao',
    lift: 'elevador',
    magnet: 'ima',
    gate: 'ritmo',
    drawbridge: 'ritmo',
    blink: 'ritmo',
    turnbridge: 'ritmo',
    roller: 'ritmo',
    rocker: 'ritmo',
  };
const d2 = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 2, a[2] - b[2]);

// Pontos da pista onde há peças: [{ id, p: [x,y,z], r }]; r 0 é piso, sem um lugar só para marcar
export function locais(c) {
  const l = [],
    poe = (id, x, y, z, r) => id && l.push({ id, p: [x, y, z], r });
  for (const z of c.zones) poe(DE_ZONA[z.type], z.x, z.y, z.z, z.r || Math.max(z.hx, z.hz));
  for (const q of c.pecas) {
    if (q.type === 'portal') for (const p of [q.a, q.b]) poe('portal', p[0], p[1], p[2], 0.8);
    else {
      // peças de vão nascem na borda de entrada: o meio delas fica meio comprimento adiante
      const h = ((q.h || 0) * Math.PI) / 180,
        k = ['drawbridge', 'blink', 'lift'].includes(q.type) ? (q.L || 0) / 2 : 0;
      poe(DE_PECA[q.type], q.x + Math.sin(h) * k, q.y, q.z - Math.cos(h) * k, Math.max(0.8, (q.type === 'magnet' ? 1.6 : q.w || 1.2) / 2));
    }
  }
  // piso inteiro de gelo, areia ou água, feito por path().surf(...)
  for (const [k, id] of [
    ['ice', 'gelo'],
    ['sand', 'areia'],
    ['belt', 'esteira'],
  ]) {
    const v = c.mesh[k]?.pos || [];
    for (let i = 0; i < v.length; i += 3) {
      const p = [v[i], v[i + 1], v[i + 2]];
      if (!l.some(q => q.id === id && d2(q.p, p) < 2)) poe(id, ...p, 0);
    }
  }
  for (const q of c.teles) if (!q.peca) poe('tubo', ...q.from, 0.6);
  for (const b of c.bodies) {
    if (b.look === 'bumper') poe('batedor', b.pos[0], b.pos[1] - b.hh, b.pos[2], b.r + 0.2);
    else if (b.move && !b.peca) {
      const p = b.move(0).p || [0, 0, 0];
      poe('ritmo', b.pos[0] + p[0], b.pos[1] + p[1], b.pos[2] + p[2], 0.9);
    }
  }
  for (const w of c.winds)
    for (const g of c.guide)
      if (
        g[0] > w.x0 &&
        g[0] < w.x1 &&
        g[2] > w.z0 &&
        g[2] < w.z1 &&
        g[1] > w.y0 &&
        g[1] < w.y1 &&
        !l.some(q => q.id === 'vento' && d2(q.p, g) < 2)
      )
        poe('vento', ...g, 0);
  return l;
}
// Metros de rota até o copo e o trecho da linha-guia mais perto de p
export function naRota(c, p) {
  let i = 0,
    d = 1e9;
  c.guide.forEach((g, k) => {
    const e = d2(g, p);
    if (e < d) {
      d = e;
      i = k;
    }
  });
  return { i, d, rem: c.rem[i] };
}
// Peça que vem agora: a mais perto da bola, à frente dela e a até `max` blocos, que passe no filtro
export function adiante(c, l, p, serve, max = 9) {
  const eu = naRota(c, p).rem;
  let m = null,
    md = max;
  for (const q of l) {
    const d = d2(q.p, p) - q.r;
    if (d >= md || !serve(q) || (naRota(c, q.p).rem > eu + 0.8 && d > 1)) continue;
    m = q;
    md = d;
  }
  return m;
}

// Lições de comando, em ordem de prioridade. x: { buraco, tacadas (no buraco), total, copo (distância), recuou, seta, curva, rota }
export const COMANDOS = [
  { id: 'fino', quando: x => x.tacadas > 0 && x.copo > 0.7 && x.copo < 4 },
  { id: 'camera', quando: x => x.tacadas > 0 && x.seta },
  { id: 'cancelar', quando: x => x.recuou },
  { id: 'forca', quando: x => x.total > 0 },
  { id: 'tabela', quando: x => x.total > 1 && x.curva, diz: 'A bola volta da mureta no mesmo ângulo. Use isso para fazer a curva.' },
  { id: 'topo', quando: x => x.buraco > 0 && x.tacadas === 0 && x.rota > 14 },
];
export const TODAS = [...COMANDOS.map(l => l.id), ...Object.keys(PECAS)];
export const textoDe = id => PECAS[id]?.diz || COMANDOS.find(l => l.id === id)?.diz || frase(id);
