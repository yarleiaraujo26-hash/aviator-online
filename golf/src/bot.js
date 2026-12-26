// Cérebro dos adversários: testa tacadas na física real e escolhe a melhor.
import { newBall, shoot, DT } from './physics.js';
import { persona, erros, erra } from './rivais.js';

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
  return dc < 2 ? Math.min(best, dc) : dc < 4 ? Math.min(best, dc * 1.5) : best;
}
// Bola presa (esteira ou vento apertando contra a mureta) nunca para sozinha: depois de 1,5 s
// no mesmo lugar conta como parada, em vez de esperar 24 s e valer como queda.
export function presa(b, copo) {
  if (b.rest || b.oob || b.holed || b.tele) {
    b.ref = null;
    return false;
  }
  if (!b.ref || Math.hypot(b.p[0] - b.ref[0], b.p[1] - b.ref[1], b.p[2] - b.ref[2]) > 0.3) {
    b.ref = [...b.p, b.t];
    return false;
  }
  if (b.t - b.ref[3] < 1.5 || Math.hypot(b.p[0] - copo[0], b.p[2] - copo[2]) < 0.4) return false;
  b.rest = true;
  b.v = [0, 0, 0];
  b.safe = [...b.p];
  b.ref = null;
  b.ev = 'stop';
  return true;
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
const FATIA = 160; // passos de física entre um yield e outro (fração de milissegundo)
function* simula(world, from, ang, pow, k, t0, surf, maxT, ev) {
  const b = newBall(from);
  b.surf = surf;
  shoot(b, ang, pow, k);
  const n = maxT / DT;
  let t = t0;
  b.muros = 0;
  for (let i = 1; i <= n; i++) {
    t += DT;
    world.setTime(t);
    world.step(b);
    if ((b.ev === 'wall' || b.ev === 'bumper') && b.hit > 0.8) b.muros++;
    presa(b, world.c.cup);
    if (b.holed || b.oob || b.rest) break;
    if (ev && i % FATIA === 0) yield;
  }
  return b;
}
export const simulate = (world, from, ang, pow, k, t0, surf = 0, maxT = 14) =>
  simula(world, from, ang, pow, k, t0, surf, maxT).next().value;
// Gerador: cada yield é um ponto em que o jogo pode seguir desenhando.
// o.fim = true pede para encerrar já com o que tiver; o.ousa inclui a linha reta até o copo;
// o.pw = [mín, máx] limita a força; o.janela deixa esperar até tantos segundos pela hora certa;
// o.onde(d) diz onde a bola estará depois de d segundos (em cima de plataforma).
export function* think(c, world, from, k, t0, surf = 0, n = 46, rnd = Math.random, o = {}) {
  const looks = lookAngle(c, from),
    rem0 = remaining(c, from),
    res = [];
  const straight = Math.atan2(c.cup[0] - from[0], -(c.cup[2] - from[2]));
  const near = Math.hypot(c.cup[0] - from[0], c.cup[2] - from[2]);
  if (o.ousa) looks.splice(1, 0, straight);
  const [pMin, pMax] = o.pw || [0.16, 1];
  function* evalShot(a, w, d = o.janela ? rnd() ** 2 * o.janela : 0) {
    const b = yield* simula(world, o.onde ? o.onde(d) : from, a, w, k, t0 + d, surf, 14, true),
      s = b.holed ? -100 + b.t * 0.5 + w * 3 : b.oob ? 1e4 : remaining(c, b.p) + (b.onMover ? 3 : 0) + (b.rest ? 0 : 30);
    const r = { a, w, d, s, end: b.p, holed: b.holed, oob: b.oob, t: b.t, muros: b.muros };
    res.push(r);
    return r;
  }
  if (near < 9)
    for (const w of [0.12, 0.2, 0.28, 0.36, 0.46]) {
      const est = Math.min(1, w + near * 0.012);
      yield* evalShot(straight, est);
      yield;
      if (o.fim) break;
    }
  for (let i = 0; i < n && !(o.fim && res.length); i++) {
    let a, w, d;
    if (i < n * 0.62) {
      a = looks[i % looks.length] + (rnd() - 0.5) * (i < looks.length * 3 ? 0.04 : 1.2 * rnd());
      w = pMin + (pMax - pMin) * rnd();
      if (rnd() < 0.12) a = rnd() * Math.PI * 2;
    } else {
      res.sort((x, y) => x.s - y.s);
      const b = res[Math.floor(rnd() * Math.min(4, res.length))],
        z = 1 - i / n;
      a = b.a + (rnd() - 0.5) * 0.5 * z;
      w = Math.max(0.05, Math.min(1, b.w + (rnd() - 0.5) * 0.4 * z));
      if (o.janela) d = Math.max(0, b.d + (rnd() - 0.5) * 0.6 * z);
    }
    const r = yield* evalShot(a, w, d);
    yield;
    if (r.holed && i > 8) break;
  }
  res.sort((x, y) => x.s - y.s);
  res.rem0 = rem0;
  return res;
}
// Tacadas que ainda faltam, em média, a partir de uma distância pela rota
const falta = d => 1 + 0.8 * (1 - Math.exp(-d / 3)) + 0.05 * d;
// Escolha de um adversário: junta candidatas, repete as melhores com os próprios erros
// e fica com a que mais combina com a personalidade. Devolve { a, w, dt }, dt = atraso depois de t0.
export function* planejar(c, world, p, t0, t, rnd = Math.random, o = {}) {
  const g = persona(p),
    k = p.k || 1,
    from = [...p.ball.p];
  if (c.bodies.some(b => b.move)) o.janela = 3 * g.calma;
  if (p.ball.onMover) {
    // a plataforma leva a bola enquanto ele pensa: anota por onde ela vai passar
    const b = { ...p.ball, p: from, v: [...p.ball.v], safe: [...p.ball.safe] },
      rota = [];
    for (let i = 0; t < t0 + o.janela + 1; i++) {
      t += DT;
      world.setTime(t);
      world.step(b);
      if (!b.rest || b.oob) break; // vai escorregar: tem de bater antes
      if (t >= t0) rota.push([...b.p]);
      if (i % FATIA === 0) yield;
    }
    if (rota.length) o.janela = Math.min(o.janela, rota.length * DT);
    else rota.push([...from]);
    o.onde = d => rota[Math.min(rota.length - 1, Math.round(d / DT))];
  }
  const surf = p.ball.surf,
    dist = Math.hypot(c.cup[0] - from[0], c.cup[2] - from[2]),
    er = erros(p, dist);
  o.ousa = g.ousa > 0;
  if (dist > 6) o.pw = g.pw;
  const res = yield* think(c, world, from, k, t0, surf, Math.round(8 + p.skill * 16), rnd, o),
    vale = (b, d) => (b.holed ? 0 : b.oob || !b.rest ? falta(res.rem0) + g.medo : falta(d)),
    cand = [];
  for (const r of res) {
    if (!cand.some(q => Math.abs(q.a - r.a) < 0.02 && Math.abs(q.w - r.w) < 0.05)) cand.push(r);
    if (cand.length === 5) break;
  }
  const m = p.skill < 0.2 ? 1 : p.skill < 0.5 ? 2 : 3;
  let best = cand[0],
    bu = 1e9;
  for (const r of cand) {
    const v = [vale({ ...r, rest: r.s < 1e3 }, r.s)];
    for (let i = 0; i < m && !o.fim; i++) {
      const s = erra(p, r, er, rnd),
        b = yield* simula(world, o.onde ? o.onde(s.dt) : from, s.a, s.w, k, t0 + s.dt, surf, 14, true);
      v.push(vale(b, b.holed || b.oob ? 0 : remaining(c, b.p)));
      yield;
    }
    const med = v.reduce((x, y) => x + y, 0) / v.length,
      u = med - g.ousa * (med - Math.min(...v)) - g.tab * Math.min(2, r.muros);
    if (u < bu) {
      bu = u;
      best = r;
    }
  }
  return erra(p, best, er, rnd);
}
export const runAll = g => {
  let r;
  do r = g.next();
  while (!r.done);
  return r.value;
};
