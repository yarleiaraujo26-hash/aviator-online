// Modo para daltonismo: tudo que o jogo distingue pela cor ganha também um símbolo.
// Jogadores e raridades: máscara CSS presa à cor que já está no style de cada linha. Pista: placas em portais, tubos, botões, portas e pontes.
import * as THREE from 'three';
import { P, RAR } from '../meta.js';
import { COLORS } from '../match.js';
import { PERSONAS } from '../rivais.js';

// caminhos em 24x24, na ordem das cores dos jogadores e dos interruptores
const FORMAS = [
  ['círculo', 'M12 2.5a9.5 9.5 0 1 0 0 19a9.5 9.5 0 1 0 0-19z'],
  ['quadrado', 'M3.5 3.5h17v17h-17z'],
  ['triângulo', 'M12 2l11 19.5H1z'],
  ['losango', 'M12 .5L23.5 12L12 23.5L.5 12z'],
  ['estrela', 'M12.0 1.0L14.9 8.8L23.2 9.2L16.8 14.3L18.9 22.3L12.0 17.8L5.1 22.3L7.2 14.3L0.8 9.2L9.1 8.8z'],
  ['cruz', 'M8.5 1h7v7.5H23v7h-7.5V23h-7v-7.5H1v-7h7.5z'],
  ['triângulo para baixo', 'M12 22L1 2.5h22z'],
  ['anel', 'M12 1a11 11 0 1 0 0 22a11 11 0 1 0 0-22zM12 7.5a4.5 4.5 0 1 1 0 9a4.5 4.5 0 1 1 0-9z'],
  ['coração', 'M12 22.5C3 15.5 .8 12 .8 7.800C.8 1.5 8.8-.2 12 5.200C15.2-.2 23.2 1.5 23.2 7.800C23.2 12 21 15.5 12 22.500z'],
];
// cor de cada jogador: as 6 das salas e as dos adversários, sem repetir forma dentro de uma partida
const DE_COR = new Map([
  ...COLORS.map((c, i) => [c.toLowerCase(), i]),
  ...Object.values(PERSONAS).map((p, i) => [p.cor.toLowerCase(), 1 + (i % 8)]),
]);
export const formaDe = cor => DE_COR.get(String(cor).toLowerCase()) ?? 0;
export const nomeForma = i => FORMAS[i][0];
const mascara = i =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${FORMAS[i][1]}"/></svg>`)}") center/contain no-repeat`;

function css() {
  const e = document.createElement('style'),
    c = (i, cor) => {
      const s = `.formas [style*="${cor}" i]`;
      return `${['.pl', '.lin', '.vs', '.podio'].map(p => `.formas ${p} [style*="${cor}" i]`).join()},${s}.assiste{--fm:${mascara(i)}}`;
    };
  e.textContent =
    [...DE_COR].map(([cor, i]) => c(i, cor)).join('') +
    RAR.map((r, i) => `.formas .rar[style*="${r.c}" i],.formas .loot > div[style*="${r.c}" i]{--fm:${mascara([0, 1, 2, 4][i])}}`).join('');
  document.head.append(e);
}
css();

const pinta = (g, i, x, y, t) => {
  g.save();
  g.translate(x - t / 2, y - t / 2);
  g.scale(t / 24, t / 24);
  g.fill(new Path2D(FORMAS[i][1]));
  g.restore();
};
function textura(w, h, f) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const placas = {};
// placa redonda com símbolo (número da forma) ou quadrada com letra
const placa = v =>
  (placas[v] ||= Object.assign(
    textura(128, 128, g => {
      const letra = typeof v === 'string';
      g.beginPath();
      letra ? g.roundRect(8, 8, 112, 112, 22) : g.arc(64, 64, 56, 0, 7);
      g.fillStyle = '#14233f';
      g.fill();
      g.lineWidth = 9;
      g.strokeStyle = g.fillStyle = '#fff';
      g.stroke();
      if (!letra) return pinta(g, v, 64, v === 2 ? 58 : 64, v === 1 ? 50 : 60);
      g.font = '400 84px Lilita, Nunito, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(v, 64, 70);
    }),
    { fica: true },
  ));

let grupo = null;
// Refaz as placas da pista e os símbolos nos nomes. Chamado a cada buraco e quando a opção muda.
export function buraco(stage, match) {
  grupo?.removeFromParent();
  grupo = null;
  if (!P.set.formas || !stage.course) return;
  const c = stage.course,
    g = (grupo = new THREE.Group()),
    L = [],
    poe = (v, x, y, z, some) => {
      const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: placa(v), transparent: true, depthWrite: false }));
      o.position.set(x, y, z);
      o.renderOrder = 8;
      g.add(o);
      L.push([o, some]);
    },
    ligado = id => () => !!((c.viewer?.ball?.p.sw || 0) & (1 << id));
  for (const d of c.pecas || []) {
    if (d.type === 'button') poe(d.id % 6, d.x, d.y + 0.95, d.z, ligado(d.id));
    if (d.type === 'door') poe(d.id % 6, d.x, d.y + 1.15, d.z, ligado(d.id));
    if (d.type === 'swbridge') {
      const a = (d.h * Math.PI) / 180;
      poe(d.id % 6, d.x + (Math.sin(a) * d.L) / 2, d.y + 0.6, d.z - (Math.cos(a) * d.L) / 2, ligado(d.id));
    }
    if (d.type === 'portal') for (const p of [d.a, d.b]) poe('ABC'[d.n % 3], p[0], p[1] + d.r * 2 + 0.65, p[2]);
  }
  let n = 0;
  const saida = [];
  for (const q of c.teles || []) {
    if (q.peca || q.mira) continue;
    // tubos com a mesma saída levam a mesma letra
    let s = saida.find(o => Math.hypot(o.p[0] - q.to[0], o.p[2] - q.to[2]) < 0.1);
    if (!s) {
      saida.push((s = { p: q.to, l: 'DEFGHJ'[n++ % 6] }));
      poe(s.l, q.to[0], q.to[1] + 1.15, q.to[2]);
    }
    poe(s.l, q.from[0], q.from[1] + 0.85, q.from[2]);
  }
  stage.world.add(g);
  g.userData.quadro = () => {
    for (const [o, some] of L) {
      o.visible = !some?.();
      // de longe a placa cresce para continuar legível
      const k = Math.min(1.9, Math.max(0.5, stage.cam.position.distanceTo(o.position) * 0.062));
      o.scale.set(k, k, 1);
    }
  };
  for (const p of match?.players || []) {
    const e = stage.balls.get(p.id),
      i = formaDe(p.color);
    if (!e?.tag) continue;
    e.tag.material.map?.dispose();
    e.tag.material.map = textura(256, 64, g => {
      g.font = '800 30px Nunito, sans-serif';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      const w = Math.min(172, g.measureText(p.name).width),
        k = w + 70;
      g.fillStyle = p.color;
      g.beginPath();
      g.roundRect(128 - k / 2, 8, k, 48, 24);
      g.fill();
      g.fillStyle = '#fff';
      pinta(g, i, 128 - k / 2 + 27, 32, 26);
      g.strokeStyle = '#0b1730';
      g.lineWidth = 6;
      g.lineJoin = 'round';
      g.strokeText(p.name, 128 - k / 2 + 48, 34, 172);
      g.fillText(p.name, 128 - k / 2 + 48, 34, 172);
    });
    e.tag.material.needsUpdate = true;
  }
}
export const quadro = () => grupo?.userData.quadro();
