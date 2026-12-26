// Física da bola: esfera contra malha de triângulos + corpos móveis, passo fixo.
import { SURF, BALL_R as R, CUP_R } from './course.js';

export const DT = 1 / 240;
export const G = 14;
export const VMAX = 15.5; // velocidade da tacada a 100% com taco base
const FR = []; // resistência ao rolamento [desaceleração constante, amortecimento]
FR[SURF.grass] = [1.55, 0.26];
FR[SURF.sand] = [7.5, 2.2];
FR[SURF.ice] = [0.22, 0.05];
FR[SURF.boost] = [0, 0];
FR[SURF.wall] = [1.2, 0.3];
FR[SURF.belt] = [6, 0.5];
FR[SURF.spring] = [0, 0];
FR[SURF.wood] = [2.0, 0.35];

// Interruptores já acionados viajam em p.sw (bits): assim newBall(b.p), no robô e na linha-guia, herda o estado da bola.
const comSw = (p, sw) => Object.assign([...p], { sw: sw || 0 });
// Velocidade horizontal e vertical para cair a `dist` blocos, `dy` acima da saída, com `elev` graus de inclinação.
export function balistica(dist, dy, elev) {
  const a = (elev * Math.PI) / 180,
    v = Math.sqrt((G * dist * dist) / (2 * Math.cos(a) ** 2 * Math.max(0.05, dist * Math.tan(a) - dy)));
  return [v * Math.cos(a), v * Math.sin(a)];
}
export function newBall(p) {
  return {
    p: comSw(p, p.sw),
    got: [],
    v: [0, 0, 0],
    rest: true,
    still: 0,
    holed: false,
    oob: false,
    t: 0,
    ground: false,
    surf: 0,
    tele: null,
    safe: [...p],
    onMover: false,
    ev: null,
    cd: 0,
  };
}

function mat(rx, ry, rz, m) {
  // R = Ry * Rx * Rz
  const a = Math.cos(rx),
    b = Math.sin(rx),
    c = Math.cos(ry),
    d = Math.sin(ry),
    e = Math.cos(rz),
    f = Math.sin(rz);
  m[0] = c * e + d * b * f;
  m[1] = -c * f + d * b * e;
  m[2] = d * a;
  m[3] = a * f;
  m[4] = a * e;
  m[5] = -b;
  m[6] = -d * e + c * b * f;
  m[7] = d * f + c * b * e;
  m[8] = c * a;
  return m;
}
function pose(b, t, out) {
  const q = b.move ? b.move(t) : null,
    p = b.pos;
  out.p[0] = p[0] + (q?.p?.[0] || 0);
  out.p[1] = p[1] + (q?.p?.[1] || 0);
  out.p[2] = p[2] + (q?.p?.[2] || 0);
  mat(b.rx + (q?.rx || 0), b.ry + (q?.ry || 0), b.rz + (q?.rz || 0), out.m);
}
export { pose };

export class World {
  constructor(course) {
    this.c = course;
    this.t = -1;
    this.b = course.bodies.map(b => ({
      b,
      cur: { p: [0, 0, 0], m: new Float64Array(9) },
      prv: { p: [0, 0, 0], m: new Float64Array(9) },
      rad: b.kind === 'box' ? Math.hypot(...b.half) : Math.hypot(b.r, b.hh),
    }));
    for (const s of this.b) {
      pose(s.b, 0, s.cur);
      pose(s.b, 0, s.prv);
    }
    for (const z of course.zones)
      if (z.dist) {
        const [v, vy] = balistica(z.dist, z.dy, z.elev);
        z.vel = [z.dir[0] * v, vy, z.dir[2] * v];
      }
    for (const q of course.teles) if (q.dist) [q.v, q.vy] = balistica(q.dist - q.boca, q.dy + R - q.alt, q.elev);
    this.setTime(0);
  }
  setTime(t) {
    if (t === this.t) return;
    this.t = t;
    for (const s of this.b) {
      if (s.b.on) s.off = !s.b.on(t);
      if (s.b.move) {
        pose(s.b, t, s.cur);
        pose(s.b, t - DT, s.prv);
      }
    }
  }
  zoneAt(x, y, z) {
    for (let i = this.c.zones.length - 1; i >= 0; i--) {
      const o = this.c.zones[i];
      if (Math.abs(y - R - o.y) > 0.35) continue;
      const dx = x - o.x,
        dz = z - o.z;
      if (o.hx) {
        const a = (o.rot * Math.PI) / 180,
          c = Math.cos(a),
          s = Math.sin(a);
        if (Math.abs(dx * c + dz * s) < o.hx && Math.abs(-dx * s + dz * c) < o.hz) return o;
      } else if ((dx / o.r) ** 2 + (dz / o.rz) ** 2 < 1) return o;
    }
    return null;
  }

  // Avança uma bola um passo (o tempo do mundo deve ter sido ajustado antes)
  step(b) {
    b.ev = null;
    if (b.holed || b.oob) return;
    if (b.rest) {
      if (!b.onMover && !this._empurrada(b.p)) return;
      b.t = 0; // parada não conta para o limite de tempo da tacada
    }
    const p = b.p,
      v = b.v,
      c = this.c,
      cup = c.cup;
    b.t += DT;
    if (b.cd > 0) b.cd -= DT;
    if (b.tele) {
      b.tele.k -= DT;
      if (b.tele.k <= 0) {
        const q = b.tele.q;
        let d = q.dir,
          s = q.v;
        if (q.mira) d = q.mira(this.t);
        if (q.gira !== undefined) {
          // portal: sai com a mesma velocidade e o mesmo ângulo relativo (até 60 graus)
          const [vx, vz] = b.tele.v,
            a = Math.atan2(vx, -vz) + q.gira,
            r = Math.max(-1.05, Math.min(1.05, Math.atan2(Math.sin(a - q.ang), Math.cos(a - q.ang)))) + q.ang;
          d = [Math.sin(r), 0, -Math.cos(r)];
          s = Math.max(q.v, Math.hypot(vx, vz));
        }
        const k = q.boca || 0;
        p[0] = q.to[0] + d[0] * k;
        p[1] = q.to[1] + (q.alt || R);
        p[2] = q.to[2] + d[2] * k;
        v[0] = d[0] * s;
        v[1] = q.vy || 0;
        v[2] = d[2] * s;
        b.tele = null;
        b.cd = 0.5;
        b.ev = q.mira ? 'cannon' : 'teleOut';
      }
      return;
    }
    const dx = p[0] - cup[0],
      dz = p[2] - cup[2],
      d2 = Math.hypot(dx, dz),
      inCup = d2 < CUP_R && Math.abs(p[1] - cup[1]) < 0.7;
    v[1] -= G * (inCup ? 1.7 : 1) * DT;
    for (const w of c.winds)
      if (p[0] > w.x0 && p[0] < w.x1 && p[2] > w.z0 && p[2] < w.z1 && p[1] > w.y0 && p[1] < w.y1 && !b.rest) {
        const k = (w.period ? Math.max(0, Math.sin((this.t / w.period) * Math.PI * 2)) : 1) * DT;
        v[0] += w.f[0] * k;
        v[1] += w.f[1] * k;
        v[2] += w.f[2] * k;
      }
    for (const m of c.magnets) {
      const mx = m.x - p[0],
        mz = m.z - p[2],
        d = Math.hypot(mx, mz);
      if (d < m.r && d > 0.01 && Math.abs(p[1] - m.y) < 1 && !b.rest) {
        const k = (m.f * (1 - d / m.r) * (m.period ? Math.max(0, Math.sin((this.t / m.period) * Math.PI * 2)) : 1) * DT) / d;
        v[0] += mx * k;
        v[2] += mz * k;
      }
    }
    p[0] += v[0] * DT;
    p[1] += v[1] * DT;
    p[2] += v[2] * DT;
    for (let i = 0; i < c.coinList.length; i++) {
      const m = c.coinList[i];
      if (Math.abs(p[0] - m[0]) < 0.42 && Math.abs(p[2] - m[2]) < 0.42 && Math.abs(p[1] - m[1] - 0.3) < 0.5 && !b.got.includes(i))
        b.got.push(i);
    }

    // copo
    if (inCup && p[1] < cup[1] + R * 0.6) {
      const m = CUP_R - R;
      const ex = p[0] - cup[0],
        ez = p[2] - cup[2],
        e = Math.hypot(ex, ez);
      if (p[1] < cup[1] && e > m) {
        const nx = -ex / e,
          nz = -ez / e;
        p[0] = cup[0] - nx * m;
        p[2] = cup[2] - nz * m;
        const vn = v[0] * nx + v[2] * nz;
        if (vn < 0) {
          v[0] -= 1.3 * vn * nx;
          v[2] -= 1.3 * vn * nz;
        }
      }
      if (p[1] < cup[1] - R * 0.5) {
        b.holed = true;
        b.rest = true;
        b.ev = 'holed';
        return;
      }
    }
    let ground = false,
      gs = 0,
      gn = null,
      sv = [0, 0, 0],
      mover = false,
      hit = 0;
    for (let it = 0; it < 5; it++) {
      const k = this._deepest(p, inCup);
      if (!k) break;
      const { n, pen, e, s, vel, mv } = k;
      p[0] += n[0] * pen;
      p[1] += n[1] * pen;
      p[2] += n[2] * pen;
      const vn = (v[0] - vel[0]) * n[0] + (v[1] - vel[1]) * n[1] + (v[2] - vel[2]) * n[2];
      if (vn < 0) {
        const floor = s !== SURF.wall,
          bounce = floor ? (vn < -1.6 ? (s === SURF.sand ? 0.05 : 0.38) : 0) : vn < -0.25 ? e : 0;
        v[0] -= (1 + bounce) * vn * n[0];
        v[1] -= (1 + bounce) * vn * n[1];
        v[2] -= (1 + bounce) * vn * n[2];
        if (!floor && -vn > hit) {
          hit = -vn;
          b.ev = e > 1 ? 'bumper' : 'wall';
          b.hit = hit;
        } else if (floor && vn < -2.2) {
          b.ev = b.ev || 'land';
          b.hit = -vn;
        }
      }
      if (n[1] > 0.45 || s !== SURF.wall) {
        ground = true;
        gs = s;
        gn = n;
        sv = vel;
        mover = mv;
      }
    }
    b.ground = ground;
    if (ground) {
      const z = mover ? null : this.zoneAt(p[0], p[1], p[2]);
      if (z) gs = z.s;
      b.surf = gs;
      if (z && z.type === 'spring' && b.cd <= 0) {
        v[0] = z.vel[0] ?? v[0];
        v[1] = z.vel[1];
        v[2] = z.vel[2] ?? v[2];
        b.cd = 0.4;
        b.ev = 'spring';
        b.rest = false;
        return;
      }
      if (z && z.type === 'boost') {
        const d = z.dir,
          vd = v[0] * d[0] + v[2] * d[2];
        if (vd < z.v) {
          const k = Math.min(z.v - vd, 75 * DT);
          v[0] += d[0] * k;
          v[2] += d[2] * k;
        }
        const lx = v[0] - d[0] * (v[0] * d[0] + v[2] * d[2]),
          lz = v[2] - d[2] * (v[0] * d[0] + v[2] * d[2]);
        v[0] -= lx * 6 * DT;
        v[2] -= lz * 6 * DT;
        if (b.cd <= 0) {
          b.ev = 'boost';
          b.cd = 0.4;
        }
      }
      if (z && z.type === 'belt') sv = [z.dir[0] * z.v, 0, z.dir[2] * z.v];
      if (z && z.type === 'spin') {
        sv = [(z.z - p[2]) * z.w, 0, (p[0] - z.x) * z.w];
        mover = true;
      }
      if (z && z.type === 'button' && !(p.sw & z.bit)) {
        p.sw |= z.bit;
        b.ev = 'button';
      }
      const rx = v[0] - sv[0],
        ry = v[1] - sv[1],
        rz = v[2] - sv[2],
        sp = Math.hypot(rx, ry, rz);
      if (z && z.type === 'thin' && sp < z.min) {
        b.oob = true;
        b.ev = 'oob';
        return;
      }
      const over = Math.max(0, b.t - 11); // evita bola eterna em piso liso
      const f = FR[gs],
        dec = (f[0] + f[1] * sp + over * 0.35) * DT;
      const k = sp > dec ? 1 - dec / sp : 0;
      v[0] = sv[0] + rx * k;
      v[1] = sv[1] + ry * k;
      v[2] = sv[2] + rz * k;
      if (sp * k < 0.07 && !(z && (z.type === 'belt' || z.type === 'boost')) && !(d2 < CUP_R)) {
        b.still += DT;
        if (b.still > 0.16) {
          if (!b.rest) b.ev = 'stop';
          b.rest = true;
          b.onMover = mover;
          if (!mover) {
            v[0] = v[1] = v[2] = 0;
            b.safe = [...p];
          }
        }
      } else {
        b.still = 0;
        if (!mover) b.rest = false;
      }
    } else {
      b.still = 0;
      if (b.rest) {
        b.rest = false;
      }
    }
    if (b.cd <= 0)
      for (const q of c.teles)
        if (
          Math.hypot(p[0] - q.from[0], p[2] - q.from[2]) < q.r &&
          Math.abs(p[1] - q.from[1]) < 0.7 &&
          !(q.vmax && Math.hypot(v[0], v[2]) > q.vmax)
        ) {
          b.tele = { q, k: q.T, v: [v[0], v[2]] };
          b.ev = 'teleIn';
          v[0] = v[1] = v[2] = 0;
          return;
        }
    if (p[1] < c.killY || b.t > 24) {
      b.oob = true;
      b.ev = 'oob';
    }
  }

  // Bola parada que um corpo móvel (rolo, portão, barra) alcançou
  _empurrada(p) {
    for (const w of this.b) {
      if (!w.b.move || w.off) continue;
      const q = w.cur.p;
      if ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2 > (w.rad + R) ** 2) continue;
      const k = this._deepest(p, false);
      return !!k && k.mv && k.pen > 1e-3;
    }
    return false;
  }

  _deepest(p, inCup) {
    const c = this.c,
      T = c.tris,
      cup = c.cup,
      list = c.grid.get((Math.floor(p[0]) + 512) * 1024 + (Math.floor(p[2]) + 512));
    let best = 1e-5,
      bn = null,
      bs = 0,
      be = 0.72,
      bv = null,
      mv = false;
    if (list)
      for (let j = 0; j < list.length; j++) {
        const i = list[j],
          o = i * 9;
        const y0 = T[o + 1],
          y1 = T[o + 4],
          y2 = T[o + 7];
        if ((y0 > p[1] + R && y1 > p[1] + R && y2 > p[1] + R) || (y0 < p[1] - R && y1 < p[1] - R && y2 < p[1] - R)) continue;
        closest(p, T, o);
        let qx = Q[0],
          qy = Q[1],
          qz = Q[2];
        const s = c.surfs[i];
        if (inCup && s !== SURF.wall && Math.abs(qy - cup[1]) < 0.03) {
          const hx = qx - cup[0],
            hz = qz - cup[2],
            h = Math.hypot(hx, hz);
          if (h < CUP_R) {
            if (h < 1e-5 || p[1] < cup[1]) continue;
            qx = cup[0] + (hx / h) * CUP_R;
            qz = cup[2] + (hz / h) * CUP_R;
          }
        }
        const dx = p[0] - qx,
          dy = p[1] - qy,
          dz = p[2] - qz,
          d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const pen = R - d;
        if (pen > best && d > 1e-6) {
          best = pen;
          bn = [dx / d, dy / d, dz / d];
          bs = s;
          bv = ZERO;
          be = 0.72;
          mv = false;
        }
      }
    for (const w of this.b) {
      const b = w.b;
      if (w.off || (b.sw && !(p.sw & b.sw) === b.swOn)) continue;
      const C = w.cur,
        m = C.m;
      const dx = p[0] - C.p[0],
        dy = p[1] - C.p[1],
        dz = p[2] - C.p[2];
      if (dx * dx + dy * dy + dz * dz > (w.rad + R) ** 2) continue;
      const lx = m[0] * dx + m[3] * dy + m[6] * dz,
        ly = m[1] * dx + m[4] * dy + m[7] * dz,
        lz = m[2] * dx + m[5] * dy + m[8] * dz;
      let cx, cy, cz, nx, ny, nz, pen;
      if (b.kind === 'box') {
        const h = b.half;
        cx = Math.max(-h[0], Math.min(h[0], lx));
        cy = Math.max(-h[1], Math.min(h[1], ly));
        cz = Math.max(-h[2], Math.min(h[2], lz));
        nx = lx - cx;
        ny = ly - cy;
        nz = lz - cz;
        const d = Math.hypot(nx, ny, nz);
        if (d > 1e-7) {
          pen = R - d;
          nx /= d;
          ny /= d;
          nz /= d;
        } else {
          const a = h[0] - Math.abs(lx),
            e = h[1] - Math.abs(ly),
            f = h[2] - Math.abs(lz);
          nx = ny = nz = 0;
          if (a <= e && a <= f) {
            nx = Math.sign(lx) || 1;
            pen = a + R;
          } else if (e <= f) {
            ny = Math.sign(ly) || 1;
            pen = e + R;
          } else {
            nz = Math.sign(lz) || 1;
            pen = f + R;
          }
        }
      } else {
        const q = Math.hypot(lx, lz) || 1e-6;
        if (ly > b.hh && q < b.r) {
          nx = nz = 0;
          ny = 1;
          pen = b.hh + R - ly;
          cx = lx;
          cy = b.hh;
          cz = lz;
        } else if (q < b.r) {
          nx = lx / q;
          nz = lz / q;
          ny = 0;
          pen = b.r + R - q;
          cx = lx;
          cy = ly;
          cz = lz;
        } else {
          cx = (lx / q) * b.r;
          cz = (lz / q) * b.r;
          cy = Math.max(-b.hh, Math.min(b.hh, ly));
          nx = lx - cx;
          ny = ly - cy;
          nz = lz - cz;
          const d = Math.hypot(nx, ny, nz) || 1e-6;
          nx /= d;
          ny /= d;
          nz /= d;
          pen = R - d;
        }
      }
      if (pen > best) {
        best = pen;
        bn = [m[0] * nx + m[1] * ny + m[2] * nz, m[3] * nx + m[4] * ny + m[5] * nz, m[6] * nx + m[7] * ny + m[8] * nz];
        be = b.e;
        mv = !!(b.move || b.on);
        bs = b.surf;
        bv = ZERO;
        if (bs !== SURF.wall && bn[1] < 0.6) bs = SURF.wall;
        if (b.move) {
          const P = w.prv,
            k = P.m;
          bv = [
            (C.p[0] - P.p[0] + (m[0] - k[0]) * cx + (m[1] - k[1]) * cy + (m[2] - k[2]) * cz) / DT,
            (C.p[1] - P.p[1] + (m[3] - k[3]) * cx + (m[4] - k[4]) * cy + (m[5] - k[5]) * cz) / DT,
            (C.p[2] - P.p[2] + (m[6] - k[6]) * cx + (m[7] - k[7]) * cy + (m[8] - k[8]) * cz) / DT,
          ];
        }
      }
    }
    return bn ? { n: bn, pen: best, e: be, s: bs, vel: bv, mv } : null;
  }
}
const ZERO = [0, 0, 0],
  Q = [0, 0, 0];

// Ponto mais próximo num triângulo (Ericson, Real-Time Collision Detection)
function closest(p, T, o) {
  const ax = T[o],
    ay = T[o + 1],
    az = T[o + 2],
    bx = T[o + 3],
    by = T[o + 4],
    bz = T[o + 5],
    cx = T[o + 6],
    cy = T[o + 7],
    cz = T[o + 8];
  const abx = bx - ax,
    aby = by - ay,
    abz = bz - az,
    acx = cx - ax,
    acy = cy - ay,
    acz = cz - az;
  let x = p[0] - ax,
    y = p[1] - ay,
    z = p[2] - az;
  const d1 = abx * x + aby * y + abz * z,
    d2 = acx * x + acy * y + acz * z;
  if (d1 <= 0 && d2 <= 0) return set(ax, ay, az);
  x = p[0] - bx;
  y = p[1] - by;
  z = p[2] - bz;
  const d3 = abx * x + aby * y + abz * z,
    d4 = acx * x + acy * y + acz * z;
  if (d3 >= 0 && d4 <= d3) return set(bx, by, bz);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    return set(ax + v * abx, ay + v * aby, az + v * abz);
  }
  x = p[0] - cx;
  y = p[1] - cy;
  z = p[2] - cz;
  const d5 = abx * x + aby * y + abz * z,
    d6 = acx * x + acy * y + acz * z;
  if (d6 >= 0 && d5 <= d6) return set(cx, cy, cz);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    return set(ax + w * acx, ay + w * acy, az + w * acz);
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    return set(bx + w * (cx - bx), by + w * (cy - by), bz + w * (cz - bz));
  }
  const k = 1 / (va + vb + vc),
    v = vb * k,
    w = vc * k;
  set(ax + abx * v + acx * w, ay + aby * v + acy * w, az + abz * v + acz * w);
}
function set(x, y, z) {
  Q[0] = x;
  Q[1] = y;
  Q[2] = z;
}

// power 0..1, ang = direção no plano (0 = -z), k = multiplicador do taco
export function speedOf(power, k = 1, surf = 0) {
  return (0.5 + (VMAX * k - 0.5) * Math.pow(power, 1.25)) * (surf === SURF.sand ? 0.62 : 1);
}
export function shoot(b, ang, power, k = 1) {
  const s = speedOf(power, k, b.surf);
  b.v[0] = Math.sin(ang) * s;
  b.v[1] = b.onMover ? b.v[1] : 0;
  b.v[2] = -Math.cos(ang) * s;
  b.rest = false;
  b.still = 0;
  b.t = 0;
  b.onMover = false;
  b.cd = 0;
}
export function respawn(b) {
  b.p = comSw(b.safe, b.p.sw);
  b.v = [0, 0, 0];
  b.oob = false;
  b.rest = true;
  b.onMover = false;
  b.tele = null;
  b.t = 0;
  b.surf = 0;
}
