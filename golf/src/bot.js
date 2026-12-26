// Cérebro dos adversários: testa tacadas na física real e escolhe a melhor.
import { World, newBall, shoot, DT } from './physics.js';

// Distância que falta até o buraco seguindo a rota da pista
export function remaining(c, p) {
  const g = c.guide;
  let best = 1e9;
  const dc = Math.hypot(p[0] - c.cup[0], p[2] - c.cup[2]) + Math.abs(p[1] - c.cup[1]) * 2;
  for (let i = 0; i < g.length - 1; i++) {
    const a = g[i],
      b = g[i + 1],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      L = dx * dx + dy * dy + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy + (p[2] - a[2]) * dz) / L));
    const d = Math.hypot(p[0] - a[0] - dx * t, (p[1] - a[1] - dy * t) * 2, p[2] - a[2] - dz * t);
    const s = d * 1.6 + Math.max(0, d - 2) * 12 + c.rem[i + 1] + Math.sqrt(L) * (1 - t);
    if (s < best) best = s;
  }
  return dc < 2 ? Math.min(best, dc) : best;
}
// Interruptor necessário ainda não acionado pesa como 12 blocos de pista
function faltaBotao(c, p) {
  let m = c.swMask & ~p.sw,
    n = 0;
  for (; m; m &= m - 1) n += 12;
  return n;
}
function lookAngle(c, p) {
  // direção de um ponto adiante na rota
  const g = c.guide,
    out = [];
  let bi = 0,
    bd = 1e9;
  g.forEach((q, i) => {
    const d = Math.hypot(q[0] - p[0], (q[1] - p[1]) * 2, q[2] - p[2]);
    if (d < bd) {
      bd = d;
      bi = i;
    }
  });
  for (const k of [1, 2, 4, 7, 11]) {
    const q = g[Math.min(g.length - 1, bi + k)];
    const a = Math.atan2(q[0] - p[0], -(q[2] - p[2]));
    if (!out.some(x => Math.abs(x - a) < 0.03)) out.push(a);
  }
  return out;
}
export function simulate(world, from, ang, pow, k, t0, surf = 0, maxT = 14) {
  const b = newBall(from);
  b.surf = surf;
  shoot(b, ang, pow, k);
  let t = t0;
  const n = maxT / DT;
  for (let i = 0; i < n; i++) {
    t += DT;
    world.setTime(t);
    world.step(b);
    if (b.holed || b.oob) break;
    if (b.rest) break;
  }
  return b;
}
// Gerador: cada yield é um ponto em que o jogo pode seguir desenhando.
export function* think(c, world, from, k, t0, surf = 0, n = 46, rnd = Math.random) {
  const looks = lookAngle(c, from),
    rem0 = remaining(c, from),
    res = [];
  const straight = Math.atan2(c.cup[0] - from[0], -(c.cup[2] - from[2]));
  const near = Math.hypot(c.cup[0] - from[0], c.cup[2] - from[2]);
  const evalShot = (a, w) => {
    const b = simulate(world, from, a, w, k, t0, surf),
      s = b.holed ? -100 + b.t * 0.5 + w * 3 : b.oob ? 1e4 : remaining(c, b.p) + (b.onMover ? 1 : 0) + faltaBotao(c, b.p);
    const r = { a, w, s, end: b.p, holed: b.holed, t: b.t };
    res.push(r);
    return r;
  };
  if (near < 9)
    for (const w of [0.12, 0.2, 0.28, 0.36, 0.46]) {
      const est = Math.min(1, w + near * 0.012);
      evalShot(straight, est);
      yield;
    }
  for (let i = 0; i < n; i++) {
    let a, w;
    if (i < n * 0.62) {
      a = looks[i % looks.length] + (rnd() - 0.5) * (i < looks.length * 3 ? 0.04 : 1.2 * rnd());
      w = 0.16 + 0.84 * rnd();
      if (rnd() < 0.12) a = rnd() * Math.PI * 2;
    } else {
      res.sort((x, y) => x.s - y.s);
      const b = res[Math.floor(rnd() * Math.min(4, res.length))],
        z = 1 - i / n;
      a = b.a + (rnd() - 0.5) * 0.5 * z;
      w = Math.max(0.05, Math.min(1, b.w + (rnd() - 0.5) * 0.4 * z));
    }
    const r = evalShot(a, w);
    yield;
    if (r.holed && i > 8) break;
  }
  res.sort((x, y) => x.s - y.s);
  res.rem0 = rem0;
  return res;
}
export const runAll = g => {
  let r;
  do r = g.next();
  while (!r.done);
  return r.value;
};
