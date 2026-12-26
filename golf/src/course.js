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
        b = 0.05,
        dep = opt.depth ?? 0.55;
      const top = add(p, u, H);
      prof.push({
        in0: add(p, u, -0.02),
        in1: add(p, u, H - b),
        t0: add(top, o, b),
        t1: add(top, o, WALL_T - b),
        out1: add(add(p, u, H - b), o, WALL_T),
        lip: add(add(p, u, H + 0.03), o, WALL_T),
        out0: add(add(p, u, -dep), o, WALL_T),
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
    const holes = opt.holes || [],
      flat = [],
      hi = [];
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
    this.mesh.skirt.quad(a, b, [b[0], b[1] - dep, b[2]], [a[0], a[1] - dep, a[2]]);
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
    this.c.way([...this.p]);
    this._adv(L);
    this.p[1] += dy;
    this.s = [];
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
      // em piso curvo a saia acompanha o relevo; reta, ela cortaria o fundo de um meio-tubo
      const K = a.h || b.h ? 8 : 1;
      for (let k = 0; k < K; k++) {
        const v0 = -1 + (2 * k) / K,
          v1 = -1 + (2 * (k + 1)) / K;
        c.mesh.skirt.quad(add(b.at(v0), b.u, d), add(b.at(v1), b.u, d), add(a.at(v1), a.u, d), add(a.at(v0), a.u, d));
      }
    }
    const R = i => ({ p: S[i].at(1), u: S[i].u }),
      L = i => ({ p: S[i].at(-1), u: S[i].u }),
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
