// Progressão: moedas, gemas, nível, tacos, baús, desafios. Tudo salvo no navegador. Sem dinheiro real.
import { THEMES } from './holes.js';
import { LISTA, acha } from './visual/catalogo.js';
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
// preco: em moedas na loja, sempre acima do que o baú devolve em moedas
export const CHESTS = {
  madeira: {
    preco: 400,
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
    preco: 1000,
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
    preco: 2800,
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
    preco: 8000,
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
// so: o desafio só é sorteado quando dá para cumprir
export const DAILY = [
  { id: 'play', t: 'Jogue 3 partidas', n: 3, r: 'prata' },
  { id: 'win', t: 'Vença 1 partida', n: 1, r: 'prata' },
  { id: 'ace', t: 'Acerte 1 buraco em uma tacada', n: 1, r: 'ouro' },
  { id: 'rush', t: 'Termine 4 buracos no modo Corrida', n: 4, r: 'madeira' },
  { id: 'bounce', t: 'Rebata 40 vezes nas muretas', n: 40, r: 'madeira' },
  { id: 'under', t: 'Faça 3 buracos abaixo do par', n: 3, r: 'prata' },
  { id: 'sink', t: 'Emboque 8 bolas', n: 8, r: 'madeira' },
  { id: 'up', t: 'Melhore 1 taco', n: 1, r: 'prata', so: () => Object.keys(P.clubs).some(podeSubir) },
  { id: 'coin', t: 'Pegue 6 moedas da pista', n: 6, r: 'madeira' },
  { id: 'duelo', t: 'Jogue 2 Duelos', n: 2, r: 'madeira' },
  { id: 'elim', t: 'Passe do 1º buraco em 2 Eliminações', n: 2, r: 'prata' },
  { id: 'limpo', t: 'Termine 5 buracos sem cair fora da pista', n: 5, r: 'madeira' },
];
export const FECHOU = 5; // gemas por receber os três desafios do dia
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
  flag: 'mundo',
  festa: 'confete',
  balls: ['classica'],
  trails: ['nuvem'],
  flags: ['mundo'],
  festas: ['confete'],
  chests: [null, null, null, null],
  guarda: [], // baús de desafios prontos que o dia virou antes de receber
  st: { m: 0, w: 0, ace: 0, sink: 0, streak: 0, best: 0 },
  modos: {}, // por modo: { m: partidas, w: vitórias }
  fatos: {}, // contadores das conquistas (progresso/fatos.js)
  marcas: {}, // melhor marca por buraco, chave mundo/nome (progresso/marcas.js)
  conq: {}, // degraus já recebidos por conquista
  temp: {}, // por temporada: { e: estrelas, got: degraus recebidos } (progresso/temporada.js)
  pago: 1, // último nível que já deu prêmio
  passos: [], // primeiros passos já recebidos (progresso/passos.js)
  daily: null,
  hourly: 0,
  lucky: 0,
  // forca 1: ajustar e confirmar no teclado; texto 0 a 2; formas: símbolos além da cor; forte: contraste da bola e da mira;
  // calmo: reduzir movimento mesmo que o sistema não peça; teclas: só as que o jogador trocou (acesso/teclas.js)
  // auto: nível gráfico escolhido pelo jogo (null: ainda não decidido); teto: o mais alto que esta máquina aguentou
  set: {
    s: 0.8,
    m: 0.4,
    a: 0.8,
    mudo: 0,
    q: 1,
    auto: null,
    teto: 2,
    inv: false,
    mira: 1,
    cam: 1,
    invx: 0,
    invy: 0,
    longe: 0,
    rep: 1,
    dicas: 1,
    forca: 0,
    texto: 0,
    formas: 0,
    forte: 0,
    calmo: 0,
    tremor: 1,
    vibra: 1,
    teclas: {},
  },
  tut: false, // já deu a primeira tacada guiada (tutorial/tutorial.js)
  lic: [], // lições já aprendidas (tutorial/licoes.js)
  dif: { c: 0.22, r: 0.15 },
});
export let P = fresh();
// Deixa qualquer save utilizável: campo que falta, número estragado ou item que não existe mais.
function arruma(s) {
  const f = fresh(),
    obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}),
    num = (v, d) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : d),
    r = { ...f, ...s };
  for (const k of ['st', 'set', 'dif']) r[k] = { ...f[k], ...obj(s[k]) };
  // antes os efeitos mandavam no volume do ambiente
  if (obj(s.set).a === undefined) r.set.a = r.set.s;
  r.set.teclas = obj(r.set.teclas);
  for (const k of ['modos', 'fatos', 'marcas', 'conq', 'temp']) r[k] = obj(r[k]);
  for (const k of ['coins', 'gems', 'xp', 'hourly']) r[k] = num(r[k], f[k]);
  for (const k in f.st) r.st[k] = num(r.st[k], 0);
  for (const k of ['fatos', 'conq']) for (const i in r[k]) r[k][i] = num(r[k][i], 0);
  for (const i in r.modos) r.modos[i] = { m: num(obj(r.modos[i]).m, 0), w: num(obj(r.modos[i]).w, 0) };
  for (const i in r.marcas) if (!(r.marcas[i]?.s > 0 && r.marcas[i].t >= 0)) delete r.marcas[i];
  for (const i in r.temp)
    if (/^\d+$/.test(i)) {
      if (Array.isArray(r.temp[i]?.got)) r.temp[i].e = num(r.temp[i].e, 0);
      else delete r.temp[i];
    }
  if (r.ult && !THEMES[r.ult.ti]) r.ult = { m: 'classic', ti: 0 };
  // o último mundo passou do nível 9 para o 10: quem já o tinha aberto continua com ele
  const nv = level(r.xp);
  if (s.pago === undefined && nv.l === 9) r.xp += nv.need - nv.x;
  r.pago = num(s.pago, level(r.xp).l);
  for (const k of ['guarda', 'passos', 'lic']) if (!Array.isArray(r[k])) r[k] = [];
  r.name = String(r.name || f.name).slice(0, 14);
  const cl = obj(r.clubs);
  r.clubs = { ...f.clubs };
  for (const c of CLUBS)
    if (cl[c.id]) r.clubs[c.id] = { lv: Math.min(MAXLV, Math.max(1, num(cl[c.id].lv, 1))), cards: num(cl[c.id].cards, 0) };
  if (!r.clubs[r.club]) r.club = f.club;
  for (const k in LISTA) {
    const l = Array.isArray(r[k + 's']) ? r[k + 's'] : [];
    r[k + 's'] = [...new Set([...f[k + 's'], ...l])].filter(id => LISTA[k].some(b => b.id === id));
    if (!r[k + 's'].includes(r[k])) r[k] = f[k];
  }
  r.chests = f.chests.map((_, i) => {
    const c = Array.isArray(r.chests) ? r.chests[i] : null;
    return c && CHESTS[c.type] ? { ...c, at: num(c.at, 0) } : null;
  });
  if (!r.daily?.it?.every?.(i => DAILY.some(d => d.id === i.id))) r.daily = null;
  // save de antes das conquistas: aproveita o que já era contado
  if (!s.fatos) r.fatos = { ace: r.st.ace, sink: r.st.sink };
  // quem já jogava antes do tutorial não vê a tacada guiada nem as lições de comando
  if (!s.lic && (s.tut || r.st.sink || r.st.m)) {
    r.tut = true;
    if (r.st.sink > 5) r.lic = ['forca', 'fino', 'cancelar', 'camera', 'topo', 'tabela', 'placar'];
  }
  // quem já jogou não precisa dos primeiros passos
  if (!s.passos && r.st.m >= 3) r.passos = ['fim'];
  return r;
}
export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s === 'object') P = arruma(s);
  } catch {
    /* sem armazenamento: joga sem salvar */
  }
  newDay();
  daNiveis();
  return P;
}
// Duas abas abertas: o que uma salvou passa a valer na outra, senão a última a salvar apagaria moedas e prêmios da primeira.
export function outraAba(f) {
  addEventListener('storage', e => {
    if (e.key !== KEY || !e.newValue) return;
    try {
      const s = JSON.parse(e.newValue);
      if (!s || typeof s !== 'object') return;
      P = arruma(s);
    } catch {
      return;
    }
    f();
  });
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
export const soma = (k, n = 1) => (P.fatos[k] = (P.fatos[k] || 0) + n);
export const maior = (k, v) => (P.fatos[k] = Math.max(P.fatos[k] || 0, v));

export function newDay() {
  relogio();
  const d = day();
  if (P.daily?.day === d) return;
  // desafio pronto e não recebido não se perde na virada do dia
  for (const i of P.daily?.it || []) if (!i.got && i.p >= DAILY.find(x => x.id === i.id).n) P.guarda.push(DAILY.find(x => x.id === i.id).r);
  const a = DAILY.filter(x => !x.so || x.so()),
    it = [];
  let s = d;
  while (it.length < 3) {
    s = (s * 16807 + 11) % 2147483647;
    it.push({ id: a.splice(s % a.length, 1)[0].id, p: 0, got: false });
  }
  P.daily = { day: d, it };
}
// Relógio do computador que andou para trás não pode deixar baú nem moeda grátis presos no futuro.
function relogio() {
  const n = Date.now();
  if (P.hourly > n) P.hourly = n;
  fila();
}
// Os baús abrem um depois do outro sozinhos, na ordem em que estão.
export function fila() {
  const n = Date.now(),
    dur = c => CHESTS[c.type].min * 6e4;
  for (const c of P.chests) if (c?.at) c.at = Math.min(c.at, n + dur(c));
  const andando = P.chests.filter(c => c?.at);
  if (andando.some(c => c.at > n)) return;
  let t = Math.max(0, ...andando.map(c => c.at));
  for (const c of P.chests)
    if (c && !c.at) {
      t = c.at = Math.max(t, Math.min(c.de ?? n, n)) + dur(c);
      if (t > n) return;
    }
}
export function tiraBau(i) {
  fila();
  const c = P.chests[i];
  P.chests[i] = null;
  for (const x of P.chests) if (x && !x.at) x.de = Date.now();
  fila();
  return c;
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
// Parte da entrada que volta por colocação: todo lugar leva algo, então perder nunca zera o bolso.
const VOLTA = { 2: [1.8, 0.25], 6: [2, 1.4, 1, 0.6, 0.4, 0.25] };
export const prize = (fee, place, n) => Math.round(fee * ((VOLTA[n] || VOLTA[6])[place - 1] ?? 0.25));
export const taxa = i => (i === 0 && P.coins < THEMES[0].fee ? 0 : THEMES[i].fee);
export function giveChest(type) {
  const i = P.chests.findIndex(c => !c);
  if (i < 0) return false;
  P.chests[i] = { type, at: 0, de: Date.now() };
  fila();
  save();
  return true;
}
// Fecha uma partida: paga moedas, experiência e baú e conta a vitória. Devolve o que a tela mostra.
export function premia({ pos, n, modo, ti = 0, free = false, online = false }) {
  const win = pos === 1,
    antes = level(),
    r = { win, antes, co: 0, ch: null, cheio: 0 };
  if (!online) {
    r.co = Math.round(prize(THEMES[ti].fee, pos, n) / (free ? 2 : 1));
    if (win) {
      r.ch = chestFor(ti);
      if (!giveChest(r.ch)) r.cheio = Math.round(CHESTS[r.ch].coins[0] / 2);
    }
  }
  // partida de 7 buracos dura mais que o dobro da Eliminação para quem sai cedo: a experiência acompanha
  r.xp = Math.round(
    (((n === 2 ? [40, 20] : [50, 38, 30, 24, 20, 18])[pos - 1] ?? 18) + (online ? 0 : ti * 6)) * (modo === 'elim' ? 1 : 1.5),
  );
  P.coins += r.co + r.cheio;
  P.xp += r.xp;
  P.st.m++;
  const m = (P.modos[modo] ||= { m: 0, w: 0 });
  m.m++;
  track('play');
  if (modo === 'duelo') track('duelo');
  if (win) {
    m.w++;
    P.st.w++;
    P.st.streak++;
    P.st.best = Math.max(P.st.best, P.st.streak);
    track('win');
  } else P.st.streak = 0;
  r.dep = level();
  // a experiência também vem de tacos e passos: paga todos os níveis desde a última partida
  r.sobe = r.dep.l - P.pago;
  if (r.sobe > 0) {
    P.pago = r.dep.l;
    P.gems += 5 * r.sobe;
    P.coins += 150 * r.sobe;
    r.visuais = daNiveis();
  }
  return r;
}
export const chestFor = ti => {
  const r = Math.random();
  return r < 0.03 + ti * 0.015 ? 'lenda' : r < 0.16 + ti * 0.05 ? 'ouro' : r < 0.5 + ti * 0.08 ? 'prata' : 'madeira';
};
export const rushGems = c => Math.max(1, Math.ceil((c.at - Date.now()) / 60000 / 8));
const R = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
// ----- prêmios -----
export const PRECO = [150, 600, 1800, 5000]; // moedas por raridade de visual
const SOBRA = [4, 12, 40, 120]; // moedas por carta que já não serve para nada
export const VISUAIS = Object.entries(LISTA).flatMap(([k, l]) => l.map(b => [k, b]));
export const tem = (k, id) => P[k + 's'].includes(id);
const faltam = c => {
  let n = -c.cards;
  for (let l = c.lv; l < MAXLV; l++) n += needCards(l);
  return Math.max(0, n);
};
export function podeSubir(id) {
  const c = P.clubs[id];
  return !!c && c.lv < MAXLV && c.cards >= needCards(c.lv);
}
function visual(k, id) {
  if (tem(k, id)) {
    const n = PRECO[acha(k, id).rar] / 2;
    P.coins += n;
    return { k: 'coins', n };
  }
  P[k + 's'].push(id);
  return { k, id, isNew: true, n: 1 };
}
function cartas(got, out) {
  let troco = 0;
  for (const id in got) {
    const isNew = !P.clubs[id],
      c = (P.clubs[id] ||= { lv: 1, cards: -1 }),
      serve = Math.min(got[id], faltam(c));
    c.cards += serve;
    troco += (got[id] - serve) * SOBRA[CLUBS.find(x => x.id === id).rar];
    if (serve) out.push({ k: 'club', id, n: serve, isNew });
  }
  if (troco) {
    P.coins += troco;
    out.push({ k: 'coins', n: troco, sub: 'por cartas repetidas' });
  }
}
// r: { coins, gems, xp, bau, visual: [tipo, id], cartas: { taco: n } }. Credita tudo e devolve a lista para a tela de abertura.
export function da(r) {
  const out = [];
  if (r.coins) out.push({ k: 'coins', n: r.coins });
  if (r.gems) out.push({ k: 'gems', n: r.gems });
  P.coins += r.coins || 0;
  P.gems += r.gems || 0;
  P.xp += r.xp || 0;
  if (r.xp) out.push({ k: 'xp', n: r.xp });
  if (r.cartas) cartas(r.cartas, out);
  if (r.visual) out.push(visual(...r.visual));
  if (r.bau)
    for (const l of openChest(r.bau)) {
      const o = out.find(x => x.k === l.k && x.id === l.id && !x.isNew && !l.isNew && !x.sub && !l.sub);
      if (o) o.n += l.n;
      else out.push(l);
    }
  save();
  return out;
}
// Visuais que se ganham por nível. Também cobre save antigo que já passou deles.
function daNiveis() {
  const l = level().l;
  return VISUAIS.filter(([k, b]) => b.via?.nv <= l && !tem(k, b.id)).map(([k, b]) => visual(k, b.id));
}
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
  cartas(got, out);
  if (Math.random() < C.skin) {
    const p = VISUAIS.filter(([k, b]) => !b.via && !tem(k, b.id));
    if (p.length) {
      const [k, b] = p[R(0, p.length - 1)];
      out.push(visual(k, b.id));
    }
  }
  soma('baus');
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
  maior('taco', c.lv);
  track('up');
  save();
  return true;
}
