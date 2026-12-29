// Liga o jogo ao som: a cada quadro olha a partida e decide tema, ambiente, rolagem, vento, água e peças móveis.
import * as A from '../audio.js';
import { SURF } from '../course.js';

const PISO = { [SURF.ice]: 'gelo', [SURF.sand]: 'areia', [SURF.wood]: 'madeira' },
  MURETA = { bosque: 'madeira', canion: 'pedra', gelo: 'gelo', selva: 'pedra', vento: 'madeira' },
  OBJETO = {
    stone: 'pedra',
    metal: 'metal',
    hammer: 'metal',
    hazard: 'madeira',
    platform: 'madeira',
    mill: 'madeira',
    blade: 'madeira',
    wood: 'madeira',
  };
export const piso = b => PISO[b.surf] || 'grama';
// material do que a bola acabou de bater: o corpo encostado nela ou, se não há nenhum, a mureta do mundo
function material(m, b) {
  let r = MURETA[m.course.theme] || 'madeira',
    q = 0.09;
  for (const w of m.world?.b || []) {
    const c = w.cur,
      k = w.b,
      x = b.p[0] - c.p[0],
      y = b.p[1] - c.p[1],
      z = b.p[2] - c.p[2],
      M = c.m,
      l = [M[0] * x + M[3] * y + M[6] * z, M[1] * x + M[4] * y + M[7] * z, M[2] * x + M[5] * y + M[8] * z],
      d =
        k.kind === 'box'
          ? Math.hypot(...l.map((v, i) => Math.max(0, Math.abs(v) - k.half[i])))
          : Math.hypot(Math.max(0, Math.hypot(l[0], l[2]) - k.r), Math.max(0, Math.abs(l[1]) - k.hh));
    if (d - 0.16 < q) {
      q = d - 0.16;
      r = OBJETO[k.look] || r;
    }
  }
  return r;
}
const naAgua = (m, b) =>
  m.course.theme === 'vento' || m.course.decor.some(d => d.type === 'pond' && Math.hypot(d.x - b.p[0], d.z - b.p[2]) < (d.r || 0) + 0.3);
// toca um acontecimento da bola de p com lugar, material e piso certos
export function bola(m, p, n, k = 1, em = 0) {
  const b = p.ball,
    o = { k, em, pos: [...b.p] };
  if (!p.me) o.de = 'rival';
  if (n === 'wall') o.mat = material(m, b);
  if (n === 'land') o.piso = piso(b);
  if (n === 'oob') n = m.world.zoneAt(...b.p)?.type === 'thin' ? 'quebra' : naAgua(m, b) ? 'agua' : 'oob';
  if (n === 'teleIn' && b.tele?.q.mira) n = 'pavio';
  if (n === 'button') {
    // o que o interruptor aciona responde de onde está
    const id = m.world.zoneAt(...b.p)?.bit;
    for (const q of m.course.pecas || [])
      if ((q.type === 'door' || q.type === 'swbridge') && 1 << q.id === id)
        A.play('engrenagem', { k: 1, pos: [q.x, q.y, q.z], de: 'mundo', em: 0.18 });
  }
  if (n === 'lip' && p.me) A.play('quase', { em: 0.12 });
  A.play(n, o);
}

const est = { m: null, giro: 0, y: 0, surf: 0, sent: new Map() };
// posição de uma peça com ritmo num número só, para saber quando ela parte e quando encaixa
const curso = (q, t) => {
  if (q.k) return q.k(t);
  const f = q.f?.(t);
  return f ? (f.p?.[1] || 0) + (f.ry || 0) + (f.rx || 0) : 0;
};
const RITMO = { gate: 1, drawbridge: 1, lift: 0.9, rocker: 0.6, turnbridge: 0.9 };
export function quadro(dt, { match: m, demo, tela, stage, pausado }) {
  const c = m?.course,
    jogo = tela === 'game' && m && !demo;
  A.tema(jogo ? c?.theme : 'menu');
  A.ambiente(c?.theme || null, jogo ? 1 : 0.35);
  A.abafa(!!pausado);
  if (!jogo || !c) {
    A.tensao(0);
    return A.rolar(0);
  }
  const cam = stage.cam.position;
  A.ouvinte([cam.x, cam.y, cam.z], stage.cs.yaw);
  A.tensao(!m.solo && m.phase === 'play' && m.left < 11 && !pausado ? 1 - Math.max(0, m.left) / 16 : 0);
  if (pausado || m.phase === 'intro') return A.rolar(0);
  const b = m.me?.ball;
  if (b) {
    const v = Math.hypot(...b.v),
      no = !b.rest && b.ground && !b.tele && !b.holed && !b.oob;
    A.rolar(no ? v : 0, piso(b));
    if (no && b.surf === SURF.sand && est.surf !== SURF.sand && v > 1.2) A.play('sand', { k: v, pos: b.p });
    if (b.ground) est.surf = b.surf;
    // subir meio bloco na vertical sem largar o piso só acontece num looping (ponte que se ergue é de madeira)
    est.giro -= dt;
    if (!(no && b.surf !== SURF.wood && v > 3 && b.v[1] > v * 0.7)) est.y = b.p[1];
    else if (b.p[1] - est.y > 0.5 && est.giro <= 0) {
      est.giro = 1.5;
      A.play('looping', { k: v / 14, pos: b.p });
    }
    let r = 0;
    for (const w of c.winds)
      if (!b.oob && b.p[0] > w.x0 && b.p[0] < w.x1 && b.p[2] > w.z0 && b.p[2] < w.z1 && b.p[1] < w.y1) {
        const k = w.period ? Math.max(0, Math.sin((m.T / w.period) * Math.PI * 2)) : 1;
        r = Math.max(r, k * Math.min(1, 0.35 + Math.hypot(...w.f) / 9));
      }
    A.laco('rajada', r);
  }
  // fontes do cenário: só a mais próxima de cada tipo
  const perto = (l, f) => {
    let q = null,
      d = 24;
    for (const o of l) {
      const p = f(o),
        e = p ? Math.hypot(p[0] - cam.x, p[1] - cam.y, p[2] - cam.z) : 1e9;
      if (e < d) {
        d = e;
        q = p;
      }
    }
    return q;
  };
  const agua = perto([...c.zones, ...c.decor], o =>
      o.type === 'belt' ? [o.x, o.y, o.z] : o.type === 'pond' && o.r > 1 ? [o.x, c.killY, o.z] : null,
    ),
    mill = perto(c.decor, o => (o.type === 'mill' ? [o.x, (o.y || 0) + 2, o.z] : null)),
    fan = perto(c.decor, o => (o.type === 'fan' ? [o.x, (o.y || 0) + 1, o.z] : null));
  if (agua) A.laco('agua', 0.8, agua);
  if (mill) A.laco('moinho', 1, mill);
  if (fan) A.laco('ventilador', 0.8, fan);
  const roda = perto(c.pecas || [], o => (o.type === 'carousel' ? [o.x, o.y, o.z] : null));
  if (roda) A.laco('carrossel', 1, roda);
  if (b) {
    let k = 0,
      q = null;
    for (const o of c.magnets || []) {
      const u = 1 - Math.hypot(o.x - b.p[0], o.z - b.p[2]) / o.r,
        w = Math.max(0, u) * (o.period ? Math.max(0, Math.sin((m.T / o.period) * Math.PI * 2)) : 1);
      if (w > k && !b.rest && !b.oob && Math.abs(b.p[1] - o.y) < 1) {
        k = w;
        q = [o.x, o.y, o.z];
      }
    }
    if (q || est.ima) A.laco('ima', k ? 0.25 + 0.75 * k : 0, q || b.p);
    est.ima = !!q;
  }
  // martelo assobia ao passar pelo ponto mais baixo
  if (est.m !== m.world) {
    est.m = m.world;
    est.sent.clear();
  }
  for (const q of c.pecas || []) {
    const g = RITMO[q.type];
    if ((!g && !q.left) || Math.hypot(q.x - cam.x, q.z - cam.z) > 22) continue;
    const o = est.sent.get(q),
      pos = [q.x, q.y + 0.3, q.z],
      de = 'mundo';
    if (q.left) {
      const lig = q.left(m.T) > 0;
      if (o && o.lig !== lig) A.play('pisca', { k: lig ? 1 : 0, pos, de });
      est.sent.set(q, { lig });
      continue;
    }
    const v = curso(q, m.T),
      anda = !!o && m.T > o.t ? Math.abs(v - o.v) / (m.T - o.t) > 0.02 : !!o?.anda;
    if (o && anda !== o.anda) A.play(anda ? 'engrenagem' : 'encaixe', { k: g, pos, de });
    est.sent.set(q, { v, t: m.T, anda });
  }
  for (const w of m.world.b) {
    if (w.b.look !== 'hammer') continue;
    const d = w.cur.p[1] - w.prv.p[1],
      s = Math.sign(d),
      a = est.sent.get(w);
    if (a < 0 && s > 0) A.play('swoosh', { k: 1, pos: [...w.cur.p], de: 'mundo' });
    if (s) est.sent.set(w, s);
  }
}
