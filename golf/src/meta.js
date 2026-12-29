// Progressão: moedas, gemas, nível, tacos, baús, desafios. Tudo salvo no navegador. Sem dinheiro real.
import { THEMES } from './holes.js';
import { BALLS, TRAILS } from './render.js';
export const RAR = [
  { n: 'Comum', c: '#6b8bb0' },
  { n: 'Raro', c: '#2f8bff' },
  { n: 'Épico', c: '#a24dff' },
  { n: 'Lendário', c: '#ff9d1f' },
];
// pw: força; ac: precisão; gl: alcance da linha-guia (0-100)
export const CLUBS = [
  { id: 'raiz', name: 'Raiz', rar: 0, pw: 40, ac: 45, gl: 40, c: ['#a8703f', '#6b8bb0'] },
  { id: 'pedalada', name: 'Pedalada', rar: 0, pw: 52, ac: 34, gl: 34, c: ['#3f7d4a', '#ffd23f'] },
  { id: 'regua', name: 'Régua', rar: 0, pw: 32, ac: 58, gl: 46, c: ['#e8e8f0', '#ef4b4b'] },
  { id: 'trovao', name: 'Trovão', rar: 1, pw: 70, ac: 42, gl: 40, c: ['#27324f', '#ffd23f'] },
  { id: 'bussola', name: 'Bússola', rar: 1, pw: 46, ac: 58, gl: 66, c: ['#1f7a8c', '#ffffff'] },
  { id: 'coral', name: 'Coral', rar: 1, pw: 54, ac: 66, gl: 44, c: ['#ff6b6b', '#ffe3c2'] },
  { id: 'cometa', name: 'Cometa', rar: 2, pw: 82, ac: 56, gl: 56, c: ['#5b2ee0', '#ff7ad9'] },
  { id: 'agulha', name: 'Agulha', rar: 2, pw: 56, ac: 84, gl: 64, c: ['#0f9d7a', '#c9ffe5'] },
  { id: 'coroa', name: 'Coroa', rar: 3, pw: 86, ac: 80, gl: 84, c: ['#ffb51f', '#b3261e'] },
  { id: 'horizonte', name: 'Horizonte', rar: 3, pw: 78, ac: 88, gl: 92, c: ['#ff5a8a', '#46b9ff'] },
];
export const MAXLV = 10;
export const stat = (c, k, lv) => Math.min(100, Math.round(c[k] + (lv - 1) * 2.2));
export const clubFx = (id, lv) => {
  const c = CLUBS.find(x => x.id === id) || CLUBS[0];
  return {
    k: 0.94 + (stat(c, 'pw', lv) / 100) * 0.24,
    spread: 0.055 * (1 - stat(c, 'ac', lv) / 100),
    guide: 1.6 + (stat(c, 'gl', lv) / 100) * 8,
  };
};
export const needCards = lv => [0, 2, 4, 8, 14, 22, 32, 45, 60, 80][lv] ?? 1e9;
export const upCost = lv => [0, 100, 250, 500, 900, 1500, 2400, 3600, 5200, 7500][lv] ?? 1e9;
export const CHESTS = {
  madeira: {
    n: 'Baú de madeira',
    min: 2,
    coins: [60, 140],
    gems: [0, 2],
    cards: 3,
    odds: [80, 18, 2, 0],
    c: ['#b9783f', '#7a4a25'],
    skin: 0.04,
  },
  prata: {
    n: 'Baú de prata',
    min: 15,
    coins: [150, 320],
    gems: [1, 4],
    cards: 6,
    odds: [66, 27, 6, 1],
    c: ['#b9c7d8', '#6f8199'],
    skin: 0.1,
  },
  ouro: {
    n: 'Baú de ouro',
    min: 60,
    coins: [400, 800],
    gems: [3, 8],
    cards: 10,
    odds: [50, 34, 13, 3],
    c: ['#ffc83d', '#c98512'],
    skin: 0.25,
  },
  lenda: {
    n: 'Baú lendário',
    min: 180,
    coins: [1200, 2200],
    gems: [10, 20],
    cards: 18,
    odds: [32, 38, 22, 8],
    c: ['#b06bff', '#5b2ee0'],
    skin: 0.7,
  },
};
export const DAILY = [
  { id: 'play', t: 'Jogue 3 partidas', n: 3, r: 'prata' },
  { id: 'win', t: 'Vença 1 partida', n: 1, r: 'prata' },
  { id: 'ace', t: 'Acerte 1 buraco em uma tacada', n: 1, r: 'ouro' },
  { id: 'rush', t: 'Termine 4 buracos no modo Corrida', n: 4, r: 'madeira' },
  { id: 'bounce', t: 'Rebata 40 vezes nas muretas', n: 40, r: 'madeira' },
  { id: 'under', t: 'Faça 3 buracos abaixo do par', n: 3, r: 'prata' },
  { id: 'sink', t: 'Emboque 8 bolas', n: 8, r: 'madeira' },
  { id: 'up', t: 'Melhore 1 taco', n: 1, r: 'prata' },
];
const KEY = 'tacada-real-v1',
  day = () => {
    const d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  };
const fresh = () => ({
  name: 'Jogador',
  coins: 1000,
  gems: 25,
  xp: 0,
  clubs: { raiz: { lv: 1, cards: 0 }, regua: { lv: 1, cards: 0 } },
  club: 'raiz',
  ball: 'classica',
  trail: 'nuvem',
  balls: ['classica'],
  trails: ['nuvem'],
  chests: [null, null, null, null],
  st: { m: 0, w: 0, ace: 0, sink: 0, streak: 0, best: 0 },
  daily: null,
  hourly: 0,
  lucky: 0,
  set: { s: 0.8, m: 0.4, q: 1, inv: false, mira: 1, cam: 1, longe: 0, rep: 1 },
  tut: false,
  dif: { c: 0.22, r: 0.15 },
});
export let P = fresh();
export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) {
      const f = fresh();
      P = { ...f, ...s, st: { ...f.st, ...s.st }, set: { ...f.set, ...s.set } };
    }
  } catch {
    /* sem armazenamento: joga sem salvar */
  }
  newDay();
  return P;
}
export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(P));
  } catch {
    /* idem */
  }
}
export function reset() {
  P = fresh();
  newDay();
  save();
}
export function newDay() {
  const d = day();
  if (P.daily?.day === d) return;
  const a = [...DAILY],
    it = [];
  let s = d;
  while (it.length < 3) {
    s = (s * 16807 + 11) % 2147483647;
    it.push({ id: a.splice(s % a.length, 1)[0].id, p: 0, got: false });
  }
  P.daily = { day: d, it };
}
export function track(id, n = 1) {
  newDay();
  const i = P.daily.it.find(x => x.id === id);
  if (i) i.p = Math.min(DAILY.find(d => d.id === id).n, i.p + n);
}
export const xpFor = l => 60 + (l - 1) * 45;
export function level(xp = P.xp) {
  let l = 1,
    x = xp;
  while (x >= xpFor(l)) {
    x -= xpFor(l);
    l++;
  }
  return { l, x, need: xpFor(l) };
}
export const unlocked = i => level().l >= THEMES[i].level;
export const luckyFree = () => P.lucky !== day();
export const useLucky = () => {
  P.lucky = day();
  save();
};
export function prize(fee, place, n) {
  if (n === 2) return place === 1 ? Math.round(fee * 1.9) : 0;
  return Math.round(fee * ([2, 1.5, 1.2][place - 1] || 0));
}
export function giveChest(type) {
  const i = P.chests.findIndex(c => !c);
  if (i < 0) return false;
  P.chests[i] = { type, at: 0 };
  save();
  return true;
}
export const chestFor = ti => {
  const r = Math.random();
  return r < 0.03 + ti * 0.015 ? 'lenda' : r < 0.16 + ti * 0.05 ? 'ouro' : r < 0.5 + ti * 0.08 ? 'prata' : 'madeira';
};
export const rushGems = c => Math.max(1, Math.ceil((c.at - Date.now()) / 60000 / 8));
const R = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
export function openChest(type) {
  const C = CHESTS[type],
    out = [{ k: 'coins', n: R(...C.coins) }],
    g = R(...C.gems);
  if (g) out.push({ k: 'gems', n: g });
  P.coins += out[0].n;
  P.gems += g;
  const got = {};
  for (let i = 0; i < C.cards; i++) {
    let x = Math.random() * 100,
      r = 0;
    while (r < 3 && x >= C.odds[r]) {
      x -= C.odds[r];
      r++;
    }
    const pool = CLUBS.filter(c => c.rar === r),
      c = pool[R(0, pool.length - 1)];
    got[c.id] = (got[c.id] || 0) + 1;
  }
  for (const id in got) {
    const isNew = !P.clubs[id];
    if (isNew) P.clubs[id] = { lv: 1, cards: got[id] - 1 };
    else P.clubs[id].cards += got[id];
    out.push({ k: 'club', id, n: got[id], isNew });
  }
  if (Math.random() < C.skin) {
    const p = [
      ...BALLS.filter(b => !P.balls.includes(b.id)).map(b => ['ball', b]),
      ...TRAILS.filter(b => !P.trails.includes(b.id)).map(b => ['trail', b]),
    ];
    if (p.length) {
      const [k, b] = p[R(0, p.length - 1)];
      P[k + 's'].push(b.id);
      out.push({ k, id: b.id, isNew: true, n: 1 });
    }
  }
  save();
  return out;
}
export function upgrade(id) {
  const c = P.clubs[id];
  if (!c || c.lv >= MAXLV || c.cards < needCards(c.lv) || P.coins < upCost(c.lv)) return false;
  P.coins -= upCost(c.lv);
  c.cards -= needCards(c.lv);
  c.lv++;
  P.xp += 15;
  track('up');
  save();
  return true;
}
