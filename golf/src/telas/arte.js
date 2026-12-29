// Desenhos dos colecionáveis e dos prêmios, usados por coleção, baús, temporada, conquistas e perfil.
import * as M from '../meta.js';
import { TIPO, acha } from '../visual/catalogo.js';
import { fotoBandeira } from '../visual/pintura.js';
import { I, chestSvg } from '../icons.js';
import { bola, fmt } from './base.js';

export const rastro = t =>
  `<span class="trl" style="background:linear-gradient(90deg,${[...t.c].reverse().join(',')}${t.c.length < 2 ? ',' + t.c[0] : ''})"></span>`;
export const bandeira = (id, c = '') => `<span class="bnd ${c}"><i style="background-image:url(${fotoBandeira(id)})"></i></span>`;
const FORMA = {
  papel: (x, y, r, c, a) =>
    `<rect x="${x - r}" y="${y - r * 0.6}" width="${r * 2}" height="${r * 1.2}" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`,
  bola: (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`,
  aro: (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r * 1.3}" fill="${c}" fill-opacity=".45" stroke="#fff" stroke-width="1"/>`,
  risco: (x, y, r, c, a) =>
    `<path d="M${50 + (x - 50) * 0.6} ${78 + (y - 78) * 0.6}L${x} ${y}" stroke="${c}" stroke-width="${r * 0.7}" stroke-linecap="round"/>`,
  gota: (x, y, r, c) => `<ellipse cx="${x}" cy="${y}" rx="${r * 0.7}" ry="${r * 1.3}" fill="${c}"/>`,
};
const JEITO = {
  moedas: 'bola',
  geiser: 'gota',
  tinta: 'gota',
  fogos: 'risco',
  estrelas: 'risco',
  trovoada: 'risco',
  bolhas: 'aro',
  luas: 'bola',
  vulcao: 'bola',
  enxame: 'bola',
};
export function embocada(id) {
  const f = acha('festa', id),
    d = FORMA[JEITO[f.id] || 'papel'],
    k = f.id === 'geiser' || f.id === 'vulcao' ? 0.45 : 1;
  let s = f.id.length * 7 + f.id.charCodeAt(1);
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  r();
  const p = [...Array(24)].map((_, i) => {
    const a = (r() - 0.5) * 2.5 * k,
      q = 22 + r() * 46;
    return d(
      +(50 + Math.sin(a) * q).toFixed(1),
      +(78 - Math.cos(a) * q).toFixed(1),
      2.6 + r() * 3,
      f.c[i % f.c.length],
      Math.round(r() * 180),
    );
  });
  return `<svg class="emb" viewBox="0 0 100 100" aria-hidden="true"><rect x="2" y="2" width="96" height="96" rx="14" fill="#1b3157"/><ellipse cx="50" cy="84" rx="40" ry="10" fill="#6fbd3d"/><ellipse cx="50" cy="83" rx="11" ry="4" fill="#14233f"/>${p.join('')}</svg>`;
}
export const arte = (k, id, c = '') =>
  k === 'ball' ? bola(id, c) : k === 'trail' ? rastro(acha(k, id)) : k === 'flag' ? bandeira(id, c) : embocada(id);
// desenho e texto de um prêmio { coins, gems, xp, bau, visual }
export function premio(r) {
  if (r.visual) {
    const [k, id] = r.visual;
    return M.tem(k, id)
      ? { arte: I.coin, texto: fmt(M.PRECO[acha(k, id).rar] / 2) }
      : { arte: arte(k, id), texto: acha(k, id).name, tipo: TIPO[k][0] };
  }
  if (r.bau)
    return {
      arte: chestSvg(r.bau, M.CHESTS[r.bau].c),
      texto: M.CHESTS[r.bau].n
        .replace('Baú de ', '')
        .replace('Baú ', '')
        .replace(/^./, c => c.toUpperCase()),
      tipo: 'Baú',
    };
  if (r.gems) return { arte: I.gem, texto: fmt(r.gems) };
  return { arte: I.coin, texto: fmt(r.coins || 0) };
}
// todas as partes de um prêmio em linha
export const partes = r =>
  ['coins', 'gems', 'xp']
    .filter(k => r[k])
    .map(
      k =>
        `<span class="amt">${k === 'xp' ? '' : I[k === 'coins' ? 'coin' : 'gem']}${fmt(r[k])}${k === 'xp' ? ' de experiência' : ''}</span>`,
    )
    .concat(r.bau ? [`<span class="amt">${chestSvg(r.bau, M.CHESTS[r.bau].c)}${M.CHESTS[r.bau].n}</span>`] : [])
    .concat(r.visual && !M.tem(...r.visual) ? [`<span class="amt">${TIPO[r.visual[0]][0]} ${acha(...r.visual).name}</span>`] : [])
    .join('');
