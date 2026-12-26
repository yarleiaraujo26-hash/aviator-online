// Construtor de pistas: gera a malha (visual + colisão) de cada buraco.
// Convenção: y para cima; heading 0 aponta para -z; unidades ~ "blocos".
import earcut from 'earcut';

export const SURF = { grass: 0, sand: 1, ice: 2, boost: 3, wall: 4, belt: 5, spring: 6, wood: 7 };
export const BALL_R = 0.16;
export const CUP_R = 0.32;
export const WALL_H = 0.34;
export const WALL_T = 0.24;

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const smooth = u => u * u * (3 - 2 * u);
const rad = d => (d * Math.PI) / 180;
const frac = u => u - Math.floor(u);
const PISO = { surf: SURF.wood, e: 0.2 };
// 1 = aberto, 0 = fechado. Abre em t=0 (phase 0), fica `open` do período e muda em `s` segundos.
const ritmo = (t, period, phase, open, s) => {
  const u = frac(t / period + phase),
    d = Math.min(s / period, (1 - open) / 2);
  if (u < open) return 1;
  if (u < open + d) return 1 - smooth((u - open) / d);
  return u > 1 - d ? smooth((u - 1 + d) / d) : 0;
};
// Ry * Rx aplicado a v, na mesma convenção de physics.js
const girado = ([x, y, z], ry, rx) => {
  const c = Math.cos(rx),
    s = Math.sin(rx),
    b = y * s + z * c,
    C = Math.cos(ry),
    S = Math.sin(ry);
  return [C * x + S * b, y * c - z * s, -S * x + C * b];
};

class Mesh {
  constructor() {
    this.pos = [];
    this.idx = [];
    this.uv = [];
  }
  v(p) {
    this.pos.push(p[0], p[1], p[2]);
    return this.pos.length / 3 - 1;
  }
  // uv (só nas muretas): [comprimento percorrido, posição no perfil], 2 números por canto
  quad(a, b, c, d, uv) {
    if (uv) this.uv.push(...uv);
    const i = this.v(a);
    this.v(b);
    this.v(c);
    this.v(d);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
}

export class Course {
  constructor() {
    this.tri = []; // 9 números por triângulo
    this.surf = []; // superfície por triângulo
    this.mesh = { grass: new Mesh(), ice: new Mesh(), wood: new Mesh(), wall: new Mesh(), skirt: new Mesh() };
    this.bodies = [];
    this.zones = [];
    this.teles = [];
    this.winds = [];
    this.decor = [];
    this.pipes = [];
    this.guide = [];
    this.footprint = [];
    this.bordas = []; // linhas das muretas, para o visual: [{ pts: [{ p, u, o }], fecha }]
    this.magnets = [];
    this.coinList = [];
    this.pecas = []; // o que pecas.js desenha
    this.swMask = 0; // interruptores que o robô precisa acionar (bits)
    this.minY = 0;
  }
  _tri(a, b, c, s) {
    this.tri.push(...a, ...b, ...c);
    this.surf.push(s);
  }
  _quad(a, b, c, d, s) {
    this._tri(a, b, c, s);
    this._tri(a, c, d, s);
  }
  tee(x, y, z, yaw = 0) {
    this.start = [x, y + BALL_R, z];
    this.startYaw = yaw;
    if (!this.guide.length) this.guide.push([x, y, z]);
    return this;
  }
  hole(x, y, z) {
    this.cup = [x, y, z];
    this.guide.push([x, y, z]);
    return this;
  }
  way(...pts) {
    for (const p of pts) this.guide.push(p);
    return this;
  }

  // ---------- muretas ----------
  // pts: [{p,u}] percorridos com o lado de fora à direita (t × u)
  wall(pts, closed = false, opt = {}) {
    if (pts.length < 2) return;
    const H = opt.h ?? WALL_H,
      n = pts.length,
      prof = [];
    const T = i => {
      const a = pts[i % n],
        b = pts[(i + 1) % n];
      return norm(cross(norm(sub(b.p, a.p)), a.u));
    };
    // Do lado de dentro de uma curva fechada a mureta afina: com a grossura cheia ela se cruzaria.
    const grossura = (i, o) => {
      if (!closed && (i === 0 || i === n - 1)) return WALL_T;
      const e = sub(pts[i].p, pts[(i + n - 1) % n].p),
        f = sub(pts[(i + 1) % n].p, pts[i].p),
        le = len(e),
        lf = len(f),
        d = sub(norm(f), norm(e));
      if (d[0] * o[0] + d[1] * o[1] + d[2] * o[2] <= 1e-6) return WALL_T;
      return Math.max(0.03, Math.min(WALL_T, (0.9 * Math.min(le, lf)) / len(d)));
    };
    for (let i = 0; i < n; i++) {
      let o;
      if (closed || (i > 0 && i < n - 1)) {
        const a = T((i + n - 1) % n),
          b = T(i);
        const s = norm(add(a, b));
        const k = Math.max(0.5, s[0] * b[0] + s[1] * b[1] + s[2] * b[2]);
        o = s.map(x => x / k);
      } else o = i === 0 ? T(0) : T(n - 2);
      const { p, u } = pts[i],
        th = grossura(i, o),
        b = Math.min(0.05, th / 3),
        dep = (opt.depth ?? 0.55) + (pts[i].dep || 0);
      const top = add(p, u, H);
      prof.push({
        in0: add(p, u, -0.02),
        in1: add(p, u, H - b),
        t0: add(top, o, b),
        t1: add(top, o, th - b),
        out1: add(add(p, u, H - b), o, th),
        lip: add(add(p, u, H + 0.03), o, th),
        out0: add(add(p, u, -dep), o, th),
        low: add(p, u, -dep),
        reto: closed || (i > 0 && i < n - 1) ? dot(T((i + n - 1) % n), T(i % n)) > 0.9 : true,
        p,
        s: i ? prof[i - 1].s + len(sub(p, pts[i - 1].p)) : 0,
        o,
      });
    }
    this.bordas.push({ pts: prof.map((q, i) => ({ p: pts[i].p, u: pts[i].u, o: q.o })), fecha: closed });
    // textura da mureta: repete a cada 2,4 unidades, ajustada para fechar sem emenda nos anéis
    const total = prof[n - 1].s + (closed ? len(sub(pts[0].p, pts[n - 1].p)) : 0),
      ks = closed && total > 5 ? Math.round(total / 2.4) / total : 1 / 2.4,
      VP = { in0: 0, in1: 0.22, t0: 0.26, t1: 0.4, out1: 0.44, out0: 1 };
    const m = this.mesh.wall,
      sk = this.mesh.skirt;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = prof[i],
        b = prof[(i + 1) % n],
        sa = a.s * ks,
        sb = (i + 1 < n ? b.s : total) * ks,
        dir = norm(sub(b.p, a.p)),
        // nos cantos vivos a textura segue reta até a quina; nas curvas os cortes são compartilhados
        U = (q, s, k) => (q.reto ? s : s + dot(sub(q[k], q.p), dir) * ks);
      const f = (k1, k2, mm, phys) => {
        if (mm === m)
          mm.quad(b[k1], a[k1], a[k2], b[k2], [U(b, sb, k1), VP[k1], U(a, sa, k1), VP[k1], U(a, sa, k2), VP[k2], U(b, sb, k2), VP[k2]]);
        else mm.quad(a[k1], b[k1], b[k2], a[k2]);
        if (phys) this._quad(a[k1], b[k1], b[k2], a[k2], SURF.wall);
      };
      f('in0', 'in1', m, 1);
      f('in1', 't0', m, 0);
      f('t0', 't1', m, 0);
      f('t1', 'out1', m, 0);
      f('out1', 'out0', m, 1);
      f('out0', 'low', sk, 0);
      // topo com caimento para dentro da pista: bola que sobe na mureta volta em vez de ficar equilibrada
      this._quad(a.in1, b.in1, b.lip, a.lip, SURF.wall);
    }
    if (!closed)
      for (const [e, fim] of [
        [prof[0], 0],
        [prof[n - 1], 1],
      ]) {
        const face = (a, b, c, d, uv) =>
          fim ? m.quad(a, b, c, d, uv) : m.quad(d, c, b, a, [...uv.slice(6), ...uv.slice(4, 6), ...uv.slice(2, 4), ...uv.slice(0, 2)]);
        face(e.in0, e.in1, e.out1, e.out0, [0, 0, 0, 0.22, 0.12, 0.22, 0.12, 0]);
        face(e.in1, e.t0, e.t1, e.out1, [0, 0.27, 0.02, 0.3, 0.1, 0.3, 0.12, 0.27]);
        this._quad(e.in0, e.in1, e.out1, e.out0, SURF.wall);
      }
  }

  // Plataforma plana. pts [[x,z]...] em sentido anti-horário visto de cima
  // open: [[aresta, de, até]] (sem mureta nesse trecho); holes: [[[x,z]...]]
  poly(pts, y = 0, opt = {}) {
    let area = 0;
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i],
        b = pts[(i + 1) % n];
      area += a[0] * b[1] - b[0] * a[1];
    }
    if (area > 0) throw new Error('poly: sentido invertido');
    const holes = [...(opt.holes || [])],
      bowls = opt.bowls || [],
      flat = [],
      hi = [];
    for (const b of bowls) {
      const ring = [];
      for (let i = 0; i < 40; i++)
        ring.push([b.x + Math.cos((-i / 40) * Math.PI * 2) * b.r, b.z + Math.sin((-i / 40) * Math.PI * 2) * b.r]);
      ring.bowl = true;
      holes.push(ring);
      this._bowl(b, y, opt.surf || 'grass');
    }
    const all = [...pts];
    pts.forEach(p => flat.push(p[0], p[1]));
    for (const h of holes) {
      hi.push(all.length);
      h.forEach(p => {
        all.push(p);
        flat.push(p[0], p[1]);
      });
    }
    const idx = earcut(flat, hi),
      kind = opt.surf || 'grass',
      m = this.mesh[kind],
      P = i => [all[i][0], y, all[i][1]];
    for (let i = 0; i < idx.length; i += 3) {
      let a = P(idx[i]),
        b = P(idx[i + 1]),
        c = P(idx[i + 2]);
      if (cross(sub(b, a), sub(c, a))[1] < 0) [b, c] = [c, b];
      const k = m.v(a);
      m.v(b);
      m.v(c);
      m.idx.push(k, k + 1, k + 2);
      this._tri(a, b, c, SURF[kind]);
    }
    const U = [0, 1, 0],
      W = p => ({ p: [p[0], y, p[1]], u: U }),
      open = opt.open || [];
    if (!open.length) this.wall(pts.map(W), true, opt);
    else {
      let runs = [],
        cur = [];
      for (let i = 0; i < n; i++) {
        const a = pts[i],
          b = pts[(i + 1) % n],
          L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const at = d => [a[0] + ((b[0] - a[0]) * d) / L, a[1] + ((b[1] - a[1]) * d) / L];
        cur.push(W(a));
        for (const o of open.filter(o => o[0] === i).sort((p, q) => (p[1] ?? 0) - (q[1] ?? 0))) {
          const s = o[1] ?? 0,
            e = o[2] ?? L;
          this._sill([a[0] + ((b[0] - a[0]) * s) / L, y, a[1] + ((b[1] - a[1]) * s) / L], [at(e)[0], y, at(e)[1]]);
          if (s > 0.001) cur.push(W(at(s)));
          runs.push(cur);
          cur = e < L - 0.001 ? [W(at(e))] : [];
        }
      }
      if (cur.length) {
        cur.push(W(pts[0]));
        if (runs[0]) runs[0] = [...cur, ...runs[0].slice(1)];
        else runs.push(cur);
      }
      for (const r of runs) if (r.length > 1) this.wall(r, false, opt);
    }
    for (const h of holes) {
      if (h.bowl) continue;
      let ar = 0;
      h.forEach((a, i) => {
        const b = h[(i + 1) % h.length];
        ar += a[0] * b[1] - b[0] * a[1];
      });
      const ring = ar > 0 ? h : [...h].reverse();
      if (opt.holeWalls === false)
        ring.forEach((a, i) => {
          const b = ring[(i + 1) % ring.length];
          this._sill([a[0], y, a[1]], [b[0], y, b[1]]);
        });
      else this.wall(ring.map(W), true, opt);
    }
    for (const p of pts) this.footprint.push([p[0], p[1]]);
    for (let i = 0; i < n; i++) {
      const a = pts[i],
        b = pts[(i + 1) % n];
      const k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5);
      for (let j = 1; j < k; j++) this.footprint.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
    }
    return this;
  }
  rect(x0, z0, x1, z1, y = 0, opt = {}) {
    // arestas: 0=sul(z1) 1=leste 2=norte(z0) 3=oeste
    return this.poly(
      [
        [x0, z1],
        [x1, z1],
        [x1, z0],
        [x0, z0],
      ],
      y,
      opt,
    );
  }
  disc(x, z, r, y = 0, opt = {}) {
    const n = opt.n || 40,
      p = [];
    for (let i = 0; i < n; i++) {
      const a = (-i / n) * Math.PI * 2;
      p.push([x + Math.cos(a) * r, z + Math.sin(a) * r]);
    }
    return this.poly(p, y, opt);
  }
  _sill(a, b, dep = 0.55) {
    // acabamento da borda aberta (também colide: evita "vazar" por baixo)
    // o desenho começa um fio abaixo do piso para não riscar a emenda entre duas peças
    const k = 0.012;
    this.mesh.skirt.quad([a[0], a[1] - k, a[2]], [b[0], b[1] - k, b[2]], [b[0], b[1] - dep, b[2]], [a[0], a[1] - dep, a[2]]);
    this._quad(a, b, [b[0], b[1] - dep, b[2]], [a[0], a[1] - dep, a[2]], SURF.wall);
  }
  path(x, y, z, headingDeg = 0, w = 3) {
    return new Path(this, [x, y, z], headingDeg, w);
  }

  // ---------- zonas no piso ----------
  zone(type, shape, y = 0, extra = {}) {
    this.zones.push({ type, s: SURF[type], ...shape, y, ...extra });
    return this;
  }
  sand(x, z, r, y = 0, rz = r) {
    return this.zone('sand', { x, z, r, rz }, y);
  }
  ice(x, z, hx, hz, y = 0, rot = 0) {
    return this.zone('ice', { x, z, hx, hz, rot }, y);
  }
  boost(x, z, headingDeg, y = 0, v = 11, hx = 0.6, hz = 0.8) {
    return this.zone('boost', { x, z, hx, hz, rot: headingDeg }, y, { v, dir: [Math.sin(rad(headingDeg)), 0, -Math.cos(rad(headingDeg))] });
  }
  belt(x, z, hx, hz, headingDeg, y = 0, v = 2) {
    return this.zone('belt', { x, z, hx, hz, rot: headingDeg }, y, { v, dir: [Math.sin(rad(headingDeg)), 0, -Math.cos(rad(headingDeg))] });
  }
  spring(x, z, vel, y = 0, r = 0.55) {
    return this.zone('spring', { x, z, r, rz: r }, y, { vel });
  }

  // ---------- corpos ----------
  // move(t) => {p:[dx,dy,dz], rx, ry, rz}
  box(x, y, z, sx, sy, sz, o = {}) {
    this.bodies.push({
      kind: 'box',
      pos: [x, y, z],
      half: [sx / 2, sy / 2, sz / 2],
      e: o.e ?? 0.6,
      surf: o.surf ?? SURF.wall,
      ry: rad(o.ry || 0),
      rx: rad(o.rx || 0),
      rz: rad(o.rz || 0),
      move: o.move,
      on: o.on, // on(t) => existe neste instante?
      sw: o.sw, // bits do interruptor; swOn: existe com ele ligado (true) ou desligado (false)
      swOn: o.swOn,
      look: o.look || 'wood',
      group: o.group,
    });
    return this;
  }
  cyl(x, y, z, r, h, o = {}) {
    this.bodies.push({
      kind: 'cyl',
      pos: [x, y + h / 2, z],
      r,
      hh: h / 2,
      e: o.e ?? 0.6,
      surf: SURF.wall,
      ry: 0,
      rx: 0,
      rz: 0,
      move: o.move,
      look: o.look || 'stone',
    });
    return this;
  }
  bumper(x, z, y = 0, r = 0.42) {
    return this.cyl(x, y, z, r, 0.55, { e: 1.25, look: 'bumper' });
  }
  spinner(x, z, L, speed, y = 0, o = {}) {
    // barra giratória horizontal
    for (let i = 0; i < (o.arms || 1); i++)
      this.box(x, y + 0.24, z, L, 0.26, 0.26, { ry: (i * 180) / (o.arms || 1), look: 'hazard', e: 0.7, move: t => ({ ry: t * speed }) });
    return this.cyl(x, y, z, 0.3, 0.62, { look: 'metal' });
  }
  slider(x, z, sx, sz, amp, period, axisDeg = 90, y = 0, phase = 0) {
    const a = rad(axisDeg),
      d = [Math.sin(a), 0, -Math.cos(a)];
    return this.box(x, y + 0.3, z, sx, 0.6, sz, {
      look: 'hazard',
      move: t => {
        const k = Math.sin((t / period + phase) * Math.PI * 2) * amp;
        return { p: [d[0] * k, 0, d[2] * k] };
      },
    });
  }
  platform(x, y, z, sx, sz, d, period, phase = 0) {
    // plataforma móvel que carrega a bola
    return this.box(x, y - 0.15, z, sx, 0.3, sz, {
      surf: SURF.wood,
      e: 0.2,
      look: 'platform',
      move: t => {
        const k = Math.max(-1, Math.min(1, 1.5 * Math.sin((t / period + phase) * Math.PI * 2)));
        return { p: [d[0] * k, d[1] * k, d[2] * k] };
      },
    });
  }
  hammer(x, z, L, amp, period, y = 0, headingDeg = 0, phase = 0) {
    // pêndulo atravessando a pista
    const top = L + 0.35,
      h = rad(headingDeg);
    const f = t => Math.sin((t / period + phase) * Math.PI * 2) * amp;
    this.box(x, y + top, z, 0.7, 0.62, 0.7, {
      look: 'hammer',
      ry: -headingDeg,
      move: t => {
        const a = f(t),
          s = Math.sin(a) * L;
        return { p: [Math.cos(h) * s, -Math.cos(a) * L, Math.sin(h) * s], rz: a };
      },
    });
    this.decor.push({ type: 'hammer', x, y, z, top, h, f, L });
    return this;
  }
  windmill(x, z, y = 0, speed = 1.1, w = 3) {
    const g = 0.52,
      D = 1.1; // vão livre de cada lado do centro
    this.box(x - (w / 2 + g) / 2, y + 0.6, z, w / 2 - g, 1.2, D, { look: 'mill' });
    this.box(x + (w / 2 + g) / 2, y + 0.6, z, w / 2 - g, 1.2, D, { look: 'mill' });
    this.box(x, y + 1.0, z, g * 2, 0.4, D, { look: 'mill' });
    for (let i = 0; i < 2; i++)
      this.box(x, y + 2.15, z + D / 2 + 0.16, 0.42, 4.1, 0.1, { rz: i * 90, look: 'blade', e: 0.5, move: t => ({ rz: t * speed }) });
    this.decor.push({ type: 'mill', x, y, z, D });
    return this;
  }
  tele(from, to, headingDeg, v = 5, T = 0.9) {
    this.teles.push({ from, to, dir: [Math.sin(rad(headingDeg)), 0, -Math.cos(rad(headingDeg))], h: headingDeg, v, T, r: 0.36 });
    return this;
  }
  wind(x0, z0, x1, z1, f, y0 = -1, y1 = 5, period = 0) {
    this.winds.push({ x0, z0, x1, z1, y0, y1, f, period });
    return this;
  }

  // ---------- peças com ritmo ----------
  // Toda peça depende só do tempo t do buraco. As que cobrem vão recebem (x,z) no meio da borda de entrada.
  _peca(type, d) {
    this.pecas.push({ type, ...d });
    return this;
  }
  // Conjunto de caixas presas a um pino em (x,y,z). parts: [direita, cima, frente, larg, alt, comp, extra]
  _rig(type, x, y, z, headingDeg, parts, f, d = {}) {
    const H = -rad(headingDeg),
      i0 = this.bodies.length;
    for (const [lx, ly, lf, sx, sy, sz, e] of parts) {
      const off = q => girado([lx, ly, -lf], H + (q?.ry || 0), q?.rx || 0);
      if (f)
        this.box(x, y, z, sx, sy, sz, {
          ry: -headingDeg,
          ...e,
          move: t => {
            const q = f(t),
              g = off(q),
              p = q.p;
            return { p: p ? [g[0] + p[0], g[1] + p[1], g[2] + p[2]] : g, rx: q.rx || 0, ry: q.ry || 0 };
          },
        });
      else {
        const g = off();
        this.box(x + g[0], y + g[1], z + g[2], sx, sy, sz, { ry: -headingDeg, ...e });
      }
    }
    for (const b of this.bodies.slice(i0)) b.peca = true;
    return this._peca(type, { x, y, z, h: headingDeg, f, ...d });
  }
  gate(x, z, w, headingDeg = 0, { y = 0, period = 3, open = 0.45, phase = 0 } = {}) {
    const k = t => ritmo(t, period, phase, open, 0.3);
    return this._rig('gate', x, y, z, headingDeg, [[0, 0.3, 0, w, 0.6, 0.2]], t => ({ p: [0, -0.68 * k(t), 0] }), { w, k });
  }
  drawbridge(
    x,
    z,
    w,
    L,
    headingDeg = 0,
    { y = 0, period = 5, open = 0.5, phase = 0, ang = 70, far = false, split = false, rail = true } = {},
  ) {
    const k = t => ritmo(t, period, phase, open, 0.7),
      h = rad(headingDeg),
      l = split ? L / 2 : L;
    const leaf = (d, hd) => {
      const parts = [[0, -0.08, l / 2, w, 0.16, l - 0.02, PISO]];
      if (rail) for (const s of [-1, 1]) parts.push([s * (w / 2 - 0.06), 0.1, l / 2, 0.12, 0.2, l - 0.1]);
      this._rig('drawbridge', x + Math.sin(h) * d, y, z - Math.cos(h) * d, hd, parts, t => ({ rx: (1 - k(t)) * rad(ang) }), {
        w,
        L: l,
        k,
        rail,
      });
    };
    if (split || !far) leaf(0, headingDeg);
    if (split || far) leaf(L, headingDeg + 180);
    return this;
  }
  blink(x, z, w, L, headingDeg = 0, { y = 0, period = 3, on = 0.6, phase = 0 } = {}) {
    const f = t => frac(t / period + phase) < on;
    // quanto falta para sumir, em segundos (negativo: apagado, faltando isso para voltar)
    const left = t => {
      const u = frac(t / period + phase);
      return (u < on ? on - u : u - 1) * period;
    };
    return this._rig('blink', x, y, z, headingDeg, [[0, -0.1, L / 2, w, 0.2, L - 0.04, { ...PISO, on: f }]], null, { w, L, left });
  }
  lift(x, z, w, L, y0, y1, headingDeg = 0, { period = 6, hold = 0.3, phase = 0 } = {}) {
    // y0: altura na borda de entrada; y1: altura na saída
    const lo = Math.min(y0, y1),
      dy = y1 - y0,
      mv = Math.max(0.5, period * (0.5 - hold)),
      k = t => ritmo(t, period, phase, hold, mv),
      H = Math.abs(dy) + 0.4,
      parts = [[0, -H / 2, L / 2, w, H, L - 0.04, PISO]];
    for (const s of [-1, 1]) parts.push([s * (w / 2 - 0.06), 0.12, L / 2, 0.12, 0.24, L - 0.1]);
    this._rig('lift', x, y0, z, headingDeg, parts, t => ({ p: [0, dy * (1 - k(t)), 0] }), { w, L, H, dy });
    // parede sob o piso mais alto: impede a bola de entrar por baixo dele
    const hw = Math.abs(dy) + 0.3;
    return this._rig('muro', x, lo, z, headingDeg, [[0, hw / 2 - 0.32, dy > 0 ? L + 0.1 : -0.1, w, hw, 0.18]], null, {
      w,
      hw,
      off: dy > 0 ? L + 0.1 : -0.1,
    });
  }
  rocker(x, z, w, L, headingDeg = 0, { y = 0, amp = 11, period = 5, phase = 0 } = {}) {
    const a = rad(amp),
      up = (L / 2) * Math.sin(a),
      h = rad(headingDeg),
      parts = [[0, -0.08, 0, w, 0.16, L - 0.02, PISO]];
    for (const s of [-1, 1]) parts.push([s * (w / 2 - 0.06), 0.1, 0, 0.12, 0.2, L - 0.1]);
    const f = t => ({ rx: a * Math.max(-1, Math.min(1, 1.6 * Math.cos((t / period + phase) * Math.PI * 2))) });
    return this._rig('rocker', x + (Math.sin(h) * L) / 2, y + up, z - (Math.cos(h) * L) / 2, headingDeg, parts, f, { w, L, up });
  }
  turnbridge(x, z, w, L, headingDeg = 0, { y = 0, period = 4.5, hold = 0.45, phase = 0, dir = 1 } = {}) {
    // (x,z) é o eixo, no centro do vão; gira 90 graus a cada `period`
    const l = Math.sqrt(L * L - w * w) - 0.02,
      parts = [[0, -0.08, 0, w, 0.16, l, PISO]];
    for (const s of [-1, 1]) parts.push([s * (w / 2 - 0.06), 0.1, 0, 0.12, 0.2, l - 0.1]);
    const f = t => {
      const u = t / period + phase,
        n = Math.floor(u);
      return { ry: (-dir * Math.PI * (n + smooth(Math.max(0, (u - n - hold) / (1 - hold))))) / 2 };
    };
    return this._rig('turnbridge', x, y, z, headingDeg, parts, f, { w, L: l });
  }
  roller(x, z, w, amp, period = 4, headingDeg = 0, { y = 0, r = 0.42, phase = 0 } = {}) {
    // tambor deitado que vai e volta ao longo do rumo
    const h = rad(headingDeg),
      f = t => Math.sin((t / period + phase) * Math.PI * 2) * amp;
    this.bodies.push({
      kind: 'cyl',
      pos: [x, y + r + 0.01, z],
      r,
      hh: w / 2,
      e: 0.3,
      surf: SURF.wall,
      rx: 0,
      ry: -h,
      rz: Math.PI / 2,
      move: t => {
        const d = f(t);
        return { p: [Math.sin(h) * d, 0, -Math.cos(h) * d], rx: -d / r };
      },
      look: 'metal',
      peca: true,
    });
    return this._peca('roller', { x, y, z, h: headingDeg, w, r, f });
  }
  tunnel(x, z, w, L, headingDeg = 0, { y = 0 } = {}) {
    const parts = [[0, 1.02, L / 2, w + 0.5, 0.16, L]];
    for (const s of [-1, 1]) parts.push([s * (w / 2 + 0.12), 0.62, L / 2, 0.24, 0.7, L]);
    return this._rig('tunnel', x, y, z, headingDeg, parts, null, { w, L });
  }
  carousel(x, z, r, grausPorSegundo = 45, y = 0) {
    this.zones.push({ type: 'spin', s: SURF.wood, x, z, r, rz: r, y, w: rad(grausPorSegundo), peca: true });
    return this._peca('carousel', { x, y, z, r, w: rad(grausPorSegundo) });
  }
  thin(x, z, hx, hz, y = 0, rot = 0, min = 1.6) {
    // quebra se a bola passar mais devagar que `min` blocos por segundo
    this.zones.push({ type: 'thin', s: SURF.ice, x, z, hx, hz, rot, y, min, peca: true });
    return this._peca('thin', { x, y, z, hx, hz, h: rot, min });
  }
  magnet(x, z, r, f, { y = 0, period = 0, post = true } = {}) {
    // f > 0 puxa, f < 0 empurra; a força cai até zero na borda
    this.magnets.push({ x, y, z, r, f, period });
    if (post) {
      this.cyl(x, y, z, 0.22, 0.5, { look: 'metal' });
      this.bodies.at(-1).peca = true;
    }
    return this._peca('magnet', { x, y, z, r, f, period, post });
  }
  // optional: o robô não vai atrás dele (atalho); sem isso, ele entende que o interruptor é necessário
  button(x, z, id = 1, { y = 0, r = 0.5, optional = false } = {}) {
    this.zones.push({ type: 'button', s: SURF.grass, x, z, r, rz: r, y, bit: 1 << id, peca: true });
    if (!optional) this.swMask |= 1 << id;
    return this._peca('button', { x, y, z, r, id });
  }
  // some quando a bola aciona o interruptor id
  door(x, z, w, id = 1, headingDeg = 0, { y = 0 } = {}) {
    return this._rig('door', x, y, z, headingDeg, [[0, 0.3, 0, w, 0.6, 0.24, { sw: 1 << id, swOn: false }]], null, { w, id });
  }
  // só existe depois que a bola aciona o interruptor id
  swbridge(x, z, w, L, id = 1, headingDeg = 0, { y = 0 } = {}) {
    const e = { sw: 1 << id, swOn: true },
      parts = [[0, -0.08, L / 2, w, 0.16, L - 0.02, { ...PISO, ...e }]];
    for (const s of [-1, 1]) parts.push([s * (w / 2 - 0.06), 0.1, L / 2, 0.12, 0.2, L - 0.1, e]);
    return this._rig('swbridge', x, y, z, headingDeg, parts, null, { w, L, id });
  }
  cannon(x, z, headingDeg, dist, { y = 0, dy = 0, elev = 50, sweep = 0, period = 4, phase = 0, hold = 1 } = {}) {
    // recebe a bola, espera `hold` s e dispara; cai a `dist` blocos, `dy` acima. sweep: varre ± graus
    const h = rad(headingDeg),
      ang = t => h + rad(sweep) * Math.sin((t / period + phase) * Math.PI * 2),
      q = { from: [x, y, z], to: [x, y, z], h: headingDeg, dir: [Math.sin(h), 0, -Math.cos(h)], r: 0.5, T: hold };
    Object.assign(q, { dist, dy, elev, boca: 0.7, alt: 0.85, peca: true, mira: t => [Math.sin(ang(t)), 0, -Math.cos(ang(t))] });
    this.teles.push(q);
    return this._peca('cannon', { x, y, z, ang, elev, q });
  }
  portal(a, b, { r = 0.45 } = {}) {
    // a, b: [x, y, z, rumo de saída]. Vale nos dois sentidos e mantém a velocidade
    for (const [p, q] of [
      [a, b],
      [b, a],
    ]) {
      const o = rad(q[3]);
      this.teles.push({
        from: p.slice(0, 3),
        to: q.slice(0, 3),
        h: q[3],
        dir: [Math.sin(o), 0, -Math.cos(o)],
        ang: o,
        gira: o - rad(p[3]) - Math.PI,
        boca: 0.3,
        v: 3,
        T: 0.3,
        r,
        peca: true,
      });
    }
    return this._peca('portal', { a, b, r, n: this.pecas.filter(p => p.type === 'portal').length });
  }
  jump(x, z, headingDeg, dist, { y = 0, dy = 0, elev = 60, r = 0.55 } = {}) {
    // mola com pontaria: cai a `dist` blocos, `dy` acima
    const h = rad(headingDeg);
    return this.zone('spring', { x, z, r, rz: r }, y, { dist, dy, elev, dir: [Math.sin(h), 0, -Math.cos(h)], vel: [0, 0, 0] });
  }
  coin(x, y, z) {
    this.coinList.push([x, y, z]);
    return this;
  }
  coins(a, b, n) {
    // n moedas em linha de a até b ([x,y,z])
    for (let i = 0; i < n; i++) this.coin(...a.map((v, j) => v + ((b[j] - v) * i) / Math.max(1, n - 1)));
    return this;
  }

  // ---------- relevo redondo dentro de poly/rect/disc/arena ----------
  // {x,z,r,d,flat}: d > 0 cratera, d < 0 morro. to/heading: vira ralo que leva a bola a outro ponto
  _bowl(b, y, kind) {
    const N = 40,
      K = 9,
      f = (b.flat ??= b.to ? 0.3 : 0.5),
      m = this.mesh[kind],
      P = (i, k) => {
        const a = (-i / N) * Math.PI * 2,
          r = b.r + ((f - b.r) * k) / K;
        return [b.x + Math.cos(a) * r, y - b.d * smooth(k / K), b.z + Math.sin(a) * r];
      };
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < K; k++) {
        const p = [P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)];
        m.quad(...p);
        this._quad(...p, SURF[kind]);
      }
      const t = [P(i, K), P(i + 1, K), [b.x, y - b.d, b.z]],
        q = m.v(t[0]);
      m.v(t[1]);
      m.v(t[2]);
      m.idx.push(q, q + 1, q + 2);
      this._tri(...t, SURF[kind]);
    }
    if (b.to) {
      this.tele([b.x, y - b.d, b.z], b.to, b.heading || 0, b.v ?? 4, b.T ?? 0.9);
      this.teles.at(-1).r = 0.34;
      this.teles.at(-1).vmax = b.vmax ?? 6;
    }
  }
  // Praça redonda com aberturas para path. open: [[rumo, largura], ...]
  arena(x, z, R, { y = 0, open = [], ...opt } = {}) {
    const n = 48,
      cut = open.map(([g, w]) => [rad(g), Math.asin(w / 2 / R)]),
      A = [],
      pts = [],
      gaps = [];
    const inside = a => cut.some(([g, d]) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < d + 0.04);
    for (let i = 0; i < n; i++) {
      const a = (-i / n) * Math.PI * 2;
      if (!inside(a)) A.push([a, 0]);
    }
    const nn = a => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    for (const [g, d] of cut) A.push([g + d, 1], [g - d, 0]);
    A.sort((p, q) => nn(q[0]) - nn(p[0]));
    A.forEach(([a, o], i) => {
      pts.push([x + Math.sin(a) * R, z - Math.cos(a) * R]);
      if (o) gaps.push([i]);
    });
    return this.poly(pts, y, { ...opt, open: gaps });
  }
  // Meio da abertura de uma arena: onde o path deve começar
  mouth(x, z, R, headingDeg, w) {
    const c = Math.sqrt(R * R - (w * w) / 4),
      h = rad(headingDeg);
    return [x + Math.sin(h) * c, z - Math.cos(h) * c];
  }

  // ---------- fechamento: grade espacial ----------
  finish() {
    const n = this.surf.length,
      t = Float32Array.from(this.tri),
      S = 1.0,
      map = new Map();
    let minY = 1e9;
    for (let i = 0; i < n; i++) {
      const o = i * 9;
      let a = [1e9, 1e9, 1e9],
        b = [-1e9, -1e9, -1e9];
      for (let k = 0; k < 9; k++) {
        a[k % 3] = Math.min(a[k % 3], t[o + k]);
        b[k % 3] = Math.max(b[k % 3], t[o + k]);
      }
      if (this.surf[i] !== SURF.wall) minY = Math.min(minY, a[1]);
      const m = BALL_R + 0.02;
      for (let x = Math.floor((a[0] - m) / S); x <= Math.floor((b[0] + m) / S); x++)
        for (let z = Math.floor((a[2] - m) / S); z <= Math.floor((b[2] + m) / S); z++) {
          const k = (x + 512) * 1024 + (z + 512);
          let c = map.get(k);
          if (!c) map.set(k, (c = []));
          c.push(i);
        }
    }
    this.tris = t;
    this.surfs = Uint8Array.from(this.surf);
    this.grid = map;
    this.minY = minY;
    this.killY = minY - 0.75;
    delete this.tri;
    delete this.surf;
    // comprimento restante acumulado da rota
    const g = this.guide,
      rem = new Array(g.length).fill(0);
    for (let i = g.length - 2; i >= 0; i--) rem[i] = rem[i + 1] + len(sub(g[i + 1], g[i]));
    this.rem = rem;
    const xs = this.footprint.map(p => p[0]),
      zs = this.footprint.map(p => p[1]);
    this.bounds = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
    return this;
  }
}

// "Tartaruga": varre uma faixa contínua com muretas dos dois lados.
class Path {
  constructor(c, p, h, w) {
    this.c = c;
    this.p = p;
    this.h = rad(h);
    this.w = w / 2;
    this.s = [];
    this.kind = 'grass';
    this.wl = this.wr = true;
    this.capStart = false;
    this._push(this._flat());
  }
  _flat() {
    return {
      p: [...this.p],
      f: [Math.sin(this.h), 0, -Math.cos(this.h)],
      r: [Math.cos(this.h), 0, Math.sin(this.h)],
      hw: this.w,
      wl: this.wl,
      wr: this.wr,
    };
  }
  _push(s) {
    s.kind = this.kind;
    this.s.push(s);
    return this;
  }
  cap() {
    this.capStart = true;
    return this;
  }
  surf(k) {
    this.kind = k;
    return this;
  }
  walls(l, r = l) {
    this.wl = l;
    this.wr = r;
    return this;
  }
  width(w, L = 1) {
    const a = this.w,
      n = 8;
    for (let i = 1; i <= n; i++) {
      this._adv(L / n);
      this.w = a + (w / 2 - a) * smooth(i / n);
      this._push(this._flat());
    }
    return this;
  }
  _adv(d) {
    this.p[0] += Math.sin(this.h) * d;
    this.p[2] -= Math.cos(this.h) * d;
  }
  // opt.dy: subida suave | opt.kick: rampa que termina inclinada | opt.hump: lombada | opt.h(u,v): relevo livre
  go(L, opt = {}) {
    const free = opt.dy || opt.kick || opt.hump || opt.h || opt.drop,
      n = free ? Math.max(6, Math.ceil(L / 0.22)) : Math.max(1, Math.ceil(L / 2)),
      y0 = this.p[1];
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      this._adv(L / n);
      this.p[1] =
        y0 +
        (opt.dy ? opt.dy * smooth(u) : 0) +
        (opt.kick ? opt.kick * u * u : 0) +
        (opt.drop ? opt.drop * (1 - (1 - u) * (1 - u)) : 0) +
        (opt.hump ? opt.hump * Math.sin(u * Math.PI) ** 2 : 0);
      const s = this._flat();
      if (opt.h) {
        s.h = v => opt.h(u, v);
      }
      this._push(s);
    }
    return this;
  }
  curve(deg, R, opt = {}) {
    if (R < this.w + 0.1) throw new Error(`curve: raio ${R} menor que meia largura (${this.w}) + 0.1`);
    const n = Math.max(4, Math.ceil((Math.abs(rad(deg)) * (R + this.w)) / 0.3)),
      y0 = this.p[1],
      d = rad(deg) / n,
      chord = 2 * R * Math.sin(Math.abs(d) / 2);
    for (let i = 1; i <= n; i++) {
      this.h += d / 2;
      this._adv(chord);
      this.h += d / 2;
      const u = i / n;
      this.p[1] = y0 + (opt.dy || 0) * u;
      const s = this._flat();
      if (opt.bank) {
        const b = opt.bank * Math.sin(u * Math.PI) ** 0.8 * Math.sign(deg);
        s.h = v => -b * v + Math.abs(b);
      }
      this._push(s);
    }
    return this;
  }
  loop(R, shift = 2.2) {
    const n = 48,
      f = [Math.sin(this.h), 0, -Math.cos(this.h)],
      r = [Math.cos(this.h), 0, Math.sin(this.h)],
      o = [...this.p];
    for (let i = 1; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        k = shift * smooth(i / n),
        sn = Math.sin(a) * R,
        cs = R - Math.cos(a) * R;
      const p = [o[0] + f[0] * sn + r[0] * k, o[1] + cs, o[2] + f[2] * sn + r[2] * k];
      this._push({
        p,
        f: [f[0] * Math.cos(a), Math.sin(a), f[2] * Math.cos(a)],
        r,
        u: [-f[0] * Math.sin(a), Math.cos(a), -f[2] * Math.sin(a)],
        hw: this.w,
        wl: true,
        wr: true,
      });
    }
    this.p = [o[0] + r[0] * shift, o[1], o[2] + r[2] * shift];
    this._push(this._flat());
    return this;
  }
  round(R) {
    // termina em um green circular; devolve o centro em .center
    this.ri = this.s.length;
    const w0 = this.w,
      c = Math.sqrt(R * R - w0 * w0),
      a0 = Math.acos(c / R),
      n = 22,
      o = [...this.p],
      f = [Math.sin(this.h), 0, -Math.cos(this.h)];
    for (let i = 1; i <= n; i++) {
      const a = a0 + ((Math.PI - a0) * i) / n,
        d = c - R * Math.cos(a);
      this.w = Math.max(0.001, R * Math.sin(a));
      this.p = [o[0] + f[0] * d, o[1], o[2] + f[2] * d];
      this._push(this._flat());
    }
    this.center = [o[0] + f[0] * c, o[1], o[2] + f[2] * c];
    this.tip = true;
    return this;
  }
  gap(L, dy = 0) {
    this._build();
    this.capStart = false;
    if (!this.noguide) this.c.way([...this.p]);
    this._adv(L);
    this.p[1] += dy;
    this.s = [];
    this._push(this._flat());
    return this;
  }
  // ---------- atalhos: a peça entra na posição e no rumo atuais ----------
  _q() {
    const [x, y, z] = this.p;
    return { x, y, z, h: (this.h * 180) / Math.PI, w: this.w * 2 };
  }
  // chama f(course, {x,y,z,h,w}) na posição atual, sem mover
  at(f) {
    f(this.c, this._q());
    return this;
  }
  _over(L, dy, f) {
    const q = this._q();
    this.gap(L, dy);
    f(this.c, q);
    return this;
  }
  drawbridge(L, o = {}) {
    return this._over(L, 0, (c, q) => c.drawbridge(q.x, q.z, q.w, L, q.h, { y: q.y, ...o }));
  }
  rocker(L, o = {}) {
    return this._over(L, 0, (c, q) => c.rocker(q.x, q.z, q.w, L, q.h, { y: q.y, ...o }));
  }
  swbridge(L, id = 1) {
    return this._over(L, 0, (c, q) => c.swbridge(q.x, q.z, q.w, L, id, q.h, { y: q.y }));
  }
  lift(L, dy, o = {}) {
    return this._over(L, dy, (c, q) => {
      c.lift(q.x, q.z, q.w, L, q.y, q.y + dy, q.h, o);
      // a rota sobe no meio do elevador: assim o robô entende que vale a pena esperar nele
      const m = [q.x + (Math.sin(this.h) * L) / 2, q.z - (Math.cos(this.h) * L) / 2];
      if (!this.noguide) c.way([m[0], q.y, m[1]], [m[0], q.y + dy, m[1]]);
    });
  }
  turnbridge(L, o = {}) {
    const { w = Math.min(this.w * 2, L * 0.35), ...r } = o;
    return this._over(L, 0, (c, q) =>
      c.turnbridge(q.x + (Math.sin(this.h) * L) / 2, q.z - (Math.cos(this.h) * L) / 2, w, L, q.h, { y: q.y, ...r }),
    );
  }
  // n placas em fila sobre um vão; wave: atraso de cada placa em relação à anterior (fração do período)
  blinks(n, L, { wave = 0, phase = 0, ...o } = {}) {
    return this._over(n * L, 0, (c, q) => {
      for (let i = 0; i < n; i++)
        c.blink(q.x + Math.sin(this.h) * L * i, q.z - Math.cos(this.h) * L * i, q.w, L, q.h, { y: q.y, phase: phase - i * wave, ...o });
    });
  }
  gate(o = {}) {
    return this.at((c, q) => c.gate(q.x, q.z, q.w, q.h, { y: q.y, ...o }));
  }
  door(id = 1) {
    return this.at((c, q) => c.door(q.x, q.z, q.w, id, q.h, { y: q.y }));
  }
  tunnel(L) {
    return this.at((c, q) => c.tunnel(q.x, q.z, q.w, L, q.h, { y: q.y })).go(L);
  }
  // meia-pipa: a seção vira um U com `alt` de altura nas bordas
  pipe(L, alt = 0.7, { dy = 0, surf } = {}) {
    const k = this.kind,
      e = 2.4, // entrada mais curta vira rampa e joga a bola para fora
      U = m => ({ h: (u, v) => alt * v * v * m(u) });
    if (L < 6) throw new Error('pipe: comprimento mínimo 6');
    if (surf) this.kind = surf;
    this.go(e, U(smooth))
      .go(L - 2 * e, { dy, ...U(() => 1) })
      .go(
        e,
        U(u => 1 - smooth(u)),
      );
    this.kind = k;
    return this;
  }
  // Atravessa uma praça redonda e sai virando `turn` graus. open: saídas extras [[rumo absoluto, largura]]
  arena(R, turn = 0, { bowl, bowls = [], open = [], wOut, ...o } = {}) {
    const w = this.w * 2,
      h = (this.h * 180) / Math.PI,
      c = Math.sqrt(R * R - (w * w) / 4),
      x = this.p[0] + Math.sin(this.h) * c,
      z = this.p[2] - Math.cos(this.h) * c,
      y = this.p[1];
    this._build();
    this.capStart = false;
    this.center = [x, y, z];
    this.c.arena(x, z, R, {
      y,
      surf: this.kind,
      open: [[h + 180, w], ...(turn === null ? [] : [[h + turn, wOut || w]]), ...open],
      bowls: bowl ? [{ x, z, ...bowl }, ...bowls] : bowls,
      ...o,
    });
    if (!this.noguide) this.c.way([x, y - (bowl?.d || 0), z]);
    this.s = [];
    if (turn === null) {
      this.done = true;
      return this;
    }
    this.h += rad(turn);
    if (wOut) this.w = wOut / 2;
    const m = this.c.mouth(x, z, R, h + turn, this.w * 2);
    this.p = [m[0], y, m[1]];
    this._push(this._flat());
    return this;
  }
  cup(dx = 0, dz = 0) {
    const c = this.center;
    this.end();
    this.c.hole(c[0] + dx, c[1], c[2] + dz);
    return this;
  }
  end(capEnd = false) {
    this.capEnd = capEnd;
    this._build();
    this.capStart = false;
    return this;
  }
  _build() {
    const S = this.s,
      c = this.c;
    if (S.length < 2) return;
    for (const s of S) {
      if (!s.u) s.u = [0, 1, 0];
      const top = v => {
        const q = add(s.p, s.r, s.hw * v);
        if (s.h) q[1] += s.h(v);
        return q;
      };
      s.at = top;
    }
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i],
        b = S[i + 1],
        K = a.h || b.h ? 8 : 1,
        kind = b.kind,
        m = c.mesh[kind];
      for (let k = 0; k < K; k++) {
        const v0 = -1 + (2 * k) / K,
          v1 = -1 + (2 * (k + 1)) / K;
        const p = [a.at(v0), a.at(v1), b.at(v1), b.at(v0)];
        m.quad(...p);
        c._quad(...p, SURF[kind]);
      }
    }
    // saia inferior
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i],
        b = S[i + 1],
        d = -0.5;
      const f = (s, v) => add(add(s.p, s.r, s.hw * v), s.u, d); // sem o relevo: numa meia-pipa ele passaria por cima do piso
      c.mesh.skirt.quad(f(b, -1), f(b, 1), f(a, 1), f(a, -1));
    }
    const R = i => ({ p: S[i].at(1), u: S[i].u, dep: S[i].h?.(1) }),
      L = i => ({ p: S[i].at(-1), u: S[i].u, dep: S[i].h?.(-1) }),
      N = S.length;
    const ring = []; // sentido: direita indo, esquerda voltando
    for (let i = 0; i < N; i++) ring.push({ ...R(i), ok: S[i].wr });
    if (!this.capEnd && !this.tip) ring.push(null);
    for (let i = this.tip ? N - 2 : N - 1; i >= 0; i--) ring.push({ ...L(i), ok: S[i].wl });
    if (this.capStart) {
      ring.push({ ...R(0), ok: true, last: 1 });
    }
    // quebra em trechos
    let run = [];
    const flush = () => {
        if (run.length > 1) runs.push(run);
        run = [];
      },
      runs = [];
    for (const q of ring) {
      if (!q || !q.ok) {
        flush();
        continue;
      }
      const pr = run[run.length - 1];
      if (pr && len(sub(pr.p, q.p)) < 1e-4) continue;
      run.push(q);
    }
    flush();
    if (this.capStart && runs.length > 1 && runs[0][0] && runs[runs.length - 1].at(-1).last) {
      const l = runs.pop();
      runs[0] = [...l, ...runs[0].slice(1)];
    }
    for (const r of runs) {
      const closed = r.length > 3 && len(sub(r[0].p, r[r.length - 1].p)) < 1e-4;
      if (closed) r.pop();
      c.wall(r, closed);
    }
    if (!this.capEnd && !this.tip) c._sill(S[N - 1].at(-1), S[N - 1].at(1));
    if (!this.capStart) c._sill(S[0].at(-1), S[0].at(1));
    // bordas sem mureta ganham acabamento
    for (let i = 0; i < N - 1; i++) {
      if (!S[i].wl || !S[i + 1].wl) c._sill(S[i].at(-1), S[i + 1].at(-1));
      if (!S[i].wr || !S[i + 1].wr) c._sill(S[i].at(1), S[i + 1].at(1));
    }
    if (!this.noguide)
      for (let i = 0, E = this.ri || N; i < E; i++) {
        const g = c.guide.at(-1);
        if (!g || len(sub(g, S[i].p)) > 0.8) c.guide.push([...S[i].p]);
      }
    for (const s of S) {
      c.footprint.push([s.at(-1)[0], s.at(-1)[2]], [s.at(1)[0], s.at(1)[2]]);
    }
  }
}
