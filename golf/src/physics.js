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

const SPIN = []; // quanto o piso muda o giro da bola por segundo (rad/s²): no gelo ela desliza bem antes de rolar
SPIN[SURF.grass] = 230;
SPIN[SURF.sand] = 420;
SPIN[SURF.ice] = 28;
SPIN[SURF.boost] = 230;
SPIN[SURF.wall] = 160;
SPIN[SURF.belt] = 260;
SPIN[SURF.spring] = 230;
SPIN[SURF.wood] = 200;
const VCAP = 32; // acima disso a bola andaria quase um raio por passo e poderia cruzar uma mureta
const SMOOTH = 0.93; // cosseno da maior quina (~21°) tratada como piso curvo contínuo, sem perda
const PUSH = 0.1; // maior empurrão de um corpo móvel por iteração, para não jogar a bola através da mureta

// Interruptores já acionados viajam em p.sw (bits): assim newBall(b.p), no robô e na linha-guia, herda o estado da bola.
const comSw = (p, sw) => Object.assign([...p], { sw: sw || 0 });
export const copia = p => comSw(p, p.sw); // use no lugar de [...b.p] quando a cópia vai para newBall, simulate ou think
// Velocidade horizontal e vertical para cair a `dist` blocos, `dy` acima da saída, com `elev` graus de inclinação.
export function balistica(dist, dy, elev) {
  const a = (elev * Math.PI) / 180,
    v = Math.sqrt((G * dist * dist) / (2 * Math.cos(a) ** 2 * Math.max(0.05, dist * Math.tan(a) - dy)));
  return [v * Math.cos(a), v * Math.sin(a)];
}
export function newBall(p) {
  return {
    p: copia(p),
    got: [], // moedas da pista já apanhadas (índices de course.coinList)
    v: [0, 0, 0],
    w: [0, 0, 0], // giro em rad/s, eixos do mundo (visual; não altera a trajetória)
    n: [0, 1, 0], // normal do último piso tocado
    rest: true,
    still: 0,
    ls: 0,
    holed: false,
    oob: false,
    t: 0,
    ground: false,
    air: 99, // passos desde o último contato com o chão
    surf: 0,
    tele: null,
    safe: [...p],
    onMover: false,
    ev: null,
    hit: 0,
    cd: 0,
    ax: p[0], // âncora: detecta bola que treme sem sair do lugar
    az: p[2],
    at: 0,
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

// Índice de colisão da pista: grade fina, planos e caixas por triângulo. Feito uma vez por pista e
// dividido por todos os World dela (jogo, linha-guia e robô).
const CELL = 0.5,
  FAT = R + 0.01;
const cache = new WeakMap();
function index(c) {
  let x = cache.get(c);
  if (x) return x;
  const n = c.surfs.length,
    T = c.tris,
    pl = new Float64Array(n * 4),
    bb = new Float64Array(n * 6);
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  for (let i = 0; i < n; i++) {
    const o = i * 9,
      q = i * 6;
    for (let k = 0; k < 3; k++) {
      bb[q + k] = Math.min(T[o + k], T[o + 3 + k], T[o + 6 + k]) - R;
      bb[q + 3 + k] = Math.max(T[o + k], T[o + 3 + k], T[o + 6 + k]) + R;
    }
    x0 = Math.min(x0, bb[q]);
    x1 = Math.max(x1, bb[q + 3]);
    z0 = Math.min(z0, bb[q + 2]);
    z1 = Math.max(z1, bb[q + 5]);
    const ax = T[o + 3] - T[o],
      ay = T[o + 4] - T[o + 1],
      az = T[o + 5] - T[o + 2],
      bx = T[o + 6] - T[o],
      by = T[o + 7] - T[o + 1],
      bz = T[o + 8] - T[o + 2];
    let nx = ay * bz - az * by,
      ny = az * bx - ax * bz,
      nz = ax * by - ay * bx;
    const l = Math.hypot(nx, ny, nz);
    if (l > 1e-9) {
      nx /= l;
      ny /= l;
      nz /= l;
    } else nx = ny = nz = 0; // triângulo degenerado: o plano nunca descarta
    pl[i * 4] = nx;
    pl[i * 4 + 1] = ny;
    pl[i * 4 + 2] = nz;
    pl[i * 4 + 3] = nx * T[o] + ny * T[o + 1] + nz * T[o + 2];
  }
  if (!n) x0 = x1 = z0 = z1 = 0;
  const gx = Math.floor(x0 / CELL),
    gz = Math.floor(z0 / CELL),
    W = Math.floor(x1 / CELL) - gx + 1,
    H = Math.floor(z1 / CELL) - gz + 1,
    at = new Int32Array(W * H + 1),
    d = FAT - R;
  let list = null;
  // duas passadas: conta e depois preenche, mantendo a ordem original dos triângulos em cada célula
  for (let pass = 0; pass < 2; pass++) {
    const put = pass ? at.slice() : null;
    for (let i = 0; i < n; i++) {
      const q = i * 6,
        a0 = Math.max(0, Math.floor((bb[q] - d) / CELL) - gx),
        a1 = Math.min(W - 1, Math.floor((bb[q + 3] + d) / CELL) - gx),
        b0 = Math.max(0, Math.floor((bb[q + 2] - d) / CELL) - gz),
        b1 = Math.min(H - 1, Math.floor((bb[q + 5] + d) / CELL) - gz);
      for (let g = b0; g <= b1; g++)
        for (let f = a0; f <= a1; f++)
          if (pass) list[put[g * W + f]++] = i;
          else at[g * W + f + 1]++;
    }
    if (!pass) {
      for (let k = 0; k < W * H; k++) at[k + 1] += at[k];
      list = new Int32Array(at[W * H]);
    }
  }
  x = { pl, bb, gx, gz, W, H, at, list };
  cache.set(c, x);
  return x;
}

export class World {
  constructor(course) {
    this.c = course;
    this.t = 0;
    this.b = course.bodies.map(b => ({
      b,
      cur: { p: [0, 0, 0], m: new Float64Array(9) },
      prv: { p: [0, 0, 0], m: new Float64Array(9) },
      rad: b.kind === 'box' ? Math.hypot(...b.half) : Math.hypot(b.r, b.hh),
      tc: 0, // instantes em que cur, a matriz de cur e prv valem; corpos móveis só são posicionados quando preciso
      tm: 0,
      tp: NaN,
      q: null,
    }));
    for (const s of this.b) {
      pose(s.b, 0, s.cur);
      pose(s.b, 0, s.prv);
    }
    this.zr = course.zones.map(o => ((o.rot || 0) * Math.PI) / 180);
    this.zc = this.zr.map(Math.cos);
    this.zs = this.zr.map(Math.sin);
    for (const z of course.zones)
      if (z.dist) {
        const [v, vy] = balistica(z.dist, z.dy, z.elev);
        z.vel = [z.dir[0] * v, vy, z.dir[2] * v];
      }
    for (const q of course.teles) if (q.dist) [q.v, q.vy] = balistica(q.dist - q.boca, q.dy + R - q.alt, q.elev);
    this.x = index(course);
    // contato mais fundo encontrado por _deepest (reaproveitado: nada é alocado por passo)
    this.k = { n: [0, 0, 0], pen: 0, e: 0, s: 0, vel: [0, 0, 0], mv: false, rim: false, w: null, lx: 0, ly: 0, lz: 0 };
  }
  setTime(t) {
    this.t = t;
  }
  zoneAt(x, y, z) {
    const Z = this.c.zones;
    for (let i = Z.length - 1; i >= 0; i--) {
      const o = Z[i];
      if (Math.abs(y - R - o.y) > 0.35) continue;
      const dx = x - o.x,
        dz = z - o.z;
      if (o.hx) {
        const c = this.zc[i],
          s = this.zs[i];
        if (Math.abs(dx * c + dz * s) < o.hx && Math.abs(-dx * s + dz * c) < o.hz) return o;
      } else if ((dx / o.r) ** 2 + (dz / o.rz) ** 2 < 1) return o;
    }
    return null;
  }

  // Avança uma bola um passo (o tempo do mundo deve ter sido ajustado antes)
  step(b) {
    b.ev = null;
    if (b.holed || b.oob) return;
    const p = b.p,
      v = b.v,
      c = this.c,
      cup = c.cup;
    if (b.rest && !b.onMover) {
      if (!this._pushed(p)) return;
      // um obstáculo móvel alcançou a bola parada
      b.rest = false;
      b.t = 0;
      b.still = 0;
      anchor(b);
    }
    if (!b.rest) b.t += DT;
    if (b.cd > 0) b.cd -= DT;
    if (b.tele) {
      b.tele.k -= DT;
      if (b.tele.k <= 0) {
        const q = b.tele.q,
          k = q.boca || 0;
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
      d2 = Math.sqrt(dx * dx + dz * dz),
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
    const v2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
    if (v2 > VCAP * VCAP) {
      const k = VCAP / Math.sqrt(v2);
      v[0] *= k;
      v[1] *= k;
      v[2] *= k;
    }
    p[0] += v[0] * DT;
    p[1] += v[1] * DT;
    p[2] += v[2] * DT;
    for (let i = 0; i < c.coinList.length; i++) {
      const m = c.coinList[i];
      if (Math.abs(p[0] - m[0]) < 0.42 && Math.abs(p[2] - m[2]) < 0.42 && Math.abs(p[1] - m[1] - 0.3) < 0.5 && !b.got.includes(i))
        b.got = [...b.got, i];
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
    const was = b.air < 13, // no alto do looping a bola voa alguns passos entre uma faceta e outra
      bn = b.n,
      k = this.k,
      n = k.n;
    let ground = false,
      gs = SURF.wall,
      svx = 0,
      svy = 0,
      svz = 0,
      mover = false,
      top = false, // em cima de um obstáculo
      hit = 0,
      free = false, // esmagada: ignora corpos móveis até o fim do passo
      stat = false,
      sx = 0,
      sz = 0,
      mvd = false,
      mx = 0,
      mz = 0,
      mw = null;
    for (let it = 0; it < 6; it++) {
      if (!this._deepest(p, inCup, free)) break;
      const s = k.s,
        vel = k.vel;
      if (k.mv) {
        if (k.pen > PUSH) k.pen = PUSH;
        mvd = true;
        mx = n[0];
        mz = n[2];
      } else {
        stat = true;
        if (Math.abs(n[1]) < 0.7) {
          sx = n[0];
          sz = n[2];
        }
      }
      p[0] += n[0] * k.pen;
      p[1] += n[1] * k.pen;
      p[2] += n[2] * k.pen;
      if (mvd && stat && !free && mx * sx + mz * sz < -0.3) {
        // presa entre um corpo móvel e algo fixo: o fixo ganha e a bola escorre de lado, para longe do corpo
        free = true;
        const l = Math.hypot(sx, sz),
          w = k.mv ? k.w : mw,
          tx = -sz / l,
          tz = sx / l,
          d = (p[0] - w.cur.p[0]) * tx + (p[2] - w.cur.p[2]) * tz,
          q = (d || v[0] * tx + v[2] * tz) < 0 ? -3.4 : 3.4;
        v[0] = tx * q;
        v[2] = tz * q;
        if (v[1] > 0) v[1] = 0;
        ground = true;
        continue;
      }
      if (k.mv) mw = k.w;
      const floor = s !== SURF.wall || n[1] > 0.7;
      if (was && !k.mv && !k.rim && s !== SURF.wall && bn[0] * n[0] + bn[1] * n[1] + bn[2] * n[2] > SMOOTH) {
        // Rampas, loopings e curvas são facetadas. Entre duas facetas a bola só muda de direção: sem isto,
        // cada emenda comia a parte da velocidade perpendicular ao piso novo e um looping custava metade da energia.
        const o = v[0] * bn[0] + v[1] * bn[1] + v[2] * bn[2],
          tx = v[0] - o * bn[0],
          ty = v[1] - o * bn[1],
          tz = v[2] - o * bn[2],
          tn = tx * n[0] + ty * n[1] + tz * n[2];
        if (tn < -1e-9) {
          const qx = tx - tn * n[0],
            qy = ty - tn * n[1],
            qz = tz - tn * n[2],
            f = Math.sqrt((tx * tx + ty * ty + tz * tz) / (qx * qx + qy * qy + qz * qz));
          v[0] = qx * f;
          v[1] = qy * f;
          v[2] = qz * f;
        }
      }
      const vn = (v[0] - vel[0]) * n[0] + (v[1] - vel[1]) * n[1] + (v[2] - vel[2]) * n[2];
      if (vn < 0 && k.rim) {
        this._lip(b, vn);
        if (b.ev === 'lip') break;
      } else if (vn < 0) {
        let bounce = 0;
        if (!floor) bounce = vn < -0.25 ? k.e : 0;
        else if (vn < -1.6) bounce = s === SURF.sand || this.zoneAt(p[0], p[1], p[2])?.type === 'sand' ? 0.05 : 0.38;
        const j = (1 + bounce) * vn;
        v[0] -= j * n[0];
        v[1] -= j * n[1];
        v[2] -= j * n[2];
        if (!floor) {
          if (bounce && -vn > hit) {
            hit = -vn;
            b.ev = k.e > 1 ? 'bumper' : 'wall';
            b.hit = hit;
          }
          this._spin(b, n, vel, 0.3 * -j);
        } else if (vn < -2.2) {
          b.ev = b.ev || 'land';
          b.hit = -vn;
        }
      }
      if (n[1] > 0.45 || s !== SURF.wall) {
        if (!ground || s !== SURF.wall) {
          gs = s;
          svx = vel[0];
          svy = vel[1];
          svz = vel[2];
          mover = k.mv;
          bn[0] = n[0];
          bn[1] = n[1];
          bn[2] = n[2];
        }
        ground = true;
        top = !!k.w && s === SURF.wall && n[1] > 0.7;
        if (top) this._slideOff(v, k);
      }
    }
    b.ground = ground;
    b.air = ground ? 0 : b.air + 1;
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
      if (z && z.type === 'belt') {
        svx = z.dir[0] * z.v;
        svy = 0;
        svz = z.dir[2] * z.v;
      }
      if (z && z.type === 'spin') {
        svx = (z.z - p[2]) * z.w;
        svy = 0;
        svz = (p[0] - z.x) * z.w;
        mover = true;
      }
      if (z && z.type === 'button' && !(p.sw & z.bit)) {
        p.sw |= z.bit;
        b.ev = 'button';
      }
      const rx = v[0] - svx,
        ry = v[1] - svy,
        rz = v[2] - svz,
        sp = Math.sqrt(rx * rx + ry * ry + rz * rz);
      if (z && z.type === 'thin' && sp < z.min) {
        b.oob = true;
        b.ev = 'oob';
        return;
      }
      const over = Math.max(0, b.t - 11); // evita bola eterna em piso liso
      const f = FR[gs],
        // quase parada na boca do copo ou em cima de obstáculo, nada segura: ela cai
        slip = top || (d2 < CUP_R && sp < 0.6),
        // parada numa plataforma móvel, viaja grudada nela
        dec = slip ? 0 : (f[0] + f[1] * sp + over * 0.35) * (b.rest ? 60 : 1) * DT;
      const q = sp > dec ? 1 - dec / sp : 0,
        s1 = sp * q;
      v[0] = svx + rx * q;
      v[1] = svy + ry * q;
      v[2] = svz + rz * q;
      k.vel[0] = svx;
      k.vel[1] = svy;
      k.vel[2] = svz;
      this._spin(b, bn, k.vel, SPIN[gs] * DT * R);
      const ex = p[0] - b.ax,
        ez = p[2] - b.az;
      if (ex * ex + ez * ez > 0.0009) anchor(b);
      // parar exige não estar ganhando velocidade: no alto de uma rampa a bola inverte em vez de grudar
      const calm = s1 < 0.07 && s1 <= b.ls && !(z && (z.type === 'belt' || z.type === 'boost')),
        stuck = !mover && (b.t - b.at > 0.8 || b.t > 24); // esteira contra mureta, tremor num canto
      b.ls = s1;
      if ((calm || stuck) && !(d2 < CUP_R) && !free) {
        b.still += DT;
        if (b.still > 0.16 || stuck) {
          if (!b.rest) b.ev = 'stop';
          b.rest = true;
          b.onMover = mover;
          b.w[0] = b.w[1] = b.w[2] = 0;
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
      b.ls = 0;
      if (b.rest) {
        b.rest = false;
      }
    }
    if (b.cd <= 0)
      for (const q of c.teles) {
        const ex = p[0] - q.from[0],
          ez = p[2] - q.from[2];
        if (ex * ex + ez * ez < q.r * q.r && Math.abs(p[1] - q.from[1]) < 0.7 && !(q.vmax && Math.hypot(v[0], v[2]) > q.vmax)) {
          b.tele = { q, k: q.T, v: [v[0], v[2]] };
          b.ev = 'teleIn';
          v[0] = v[1] = v[2] = 0;
          return;
        }
      }
    if (p[1] < c.killY || b.t > 30) {
      b.oob = true;
      b.ev = 'oob';
    }
  }

  // Borda do copo. Bola lenta afunda o bastante para bater na parede de dentro e cai; bola rápida mal afunda e
  // passa por cima com um pulinho, perdendo velocidade e desviando se pegou de lado. Sem o teto no pulo, a quina
  // da borda virava rampa e jogava a bola por cima das muretas.
  _lip(b, vn) {
    const p = b.p,
      v = b.v,
      n = this.k.n,
      h = Math.hypot(n[0], n[2]) || 1,
      out = -(v[0] * n[0] + v[2] * n[2]) / h;
    v[0] -= vn * n[0];
    v[1] -= vn * n[1];
    v[2] -= vn * n[2];
    if (v[1] > 1.2) v[1] = 1.2;
    if (out > 2.5 && n[1] > 0.5) {
      p[1] = this.c.cup[1] + R;
      v[1] = Math.min(v[1], out * 0.1);
      b.ev = 'lip';
      b.hit = out;
    }
  }

  // Aproxima o giro do rolamento sem deslizar sobre uma superfície (normal n, velocidade vel), no máximo dv de
  // velocidade na borda da bola. O giro não devolve força: assim a trajetória fica igual à prevista na mira.
  _spin(b, n, vel, dv) {
    const w = b.w,
      v = b.v,
      x = v[0] - vel[0],
      y = v[1] - vel[1],
      z = v[2] - vel[2],
      o = w[0] * n[0] + w[1] * n[1] + w[2] * n[2],
      ex = (n[1] * z - n[2] * y) / R - w[0] + o * n[0],
      ey = (n[2] * x - n[0] * z) / R - w[1] + o * n[1],
      ez = (n[0] * y - n[1] * x) / R - w[2] + o * n[2],
      e = Math.sqrt(ex * ex + ey * ey + ez * ez),
      k = e * R > dv ? dv / (e * R) : 1,
      a = (1 - k * 0.1) * o - o; // o pião em torno da normal também morre aos poucos
    w[0] += ex * k + a * n[0];
    w[1] += ey * k + a * n[1];
    w[2] += ez * k + a * n[2];
  }

  // Bola em cima de um obstáculo (pedra, moinho, porta): escorrega para fora em vez de ficar morando lá
  _slideOff(v, k) {
    const b = k.w.b,
      m = k.w.cur.m;
    let x = v[0] - k.vel[0],
      z = v[2] - k.vel[2];
    if (x * x + z * z < 0.04) {
      if (b.kind === 'box') {
        const i = b.half[0] - Math.abs(k.lx) < b.half[2] - Math.abs(k.lz) ? 0 : 2,
          g = (i ? k.lz : k.lx) < 0 ? -1 : 1;
        x = m[i] * g;
        z = m[6 + i] * g;
      } else {
        x = k.lx || 1e-6;
        z = k.lz;
      }
    }
    const l = Math.hypot(x, z) || 1;
    v[0] += (x / l) * 3 * DT;
    v[2] += (z / l) * 3 * DT;
  }

  // Algum corpo móvel está empurrando este ponto parado?
  _pushed(p) {
    const k = this.k;
    for (const w of this.b) {
      if (!w.b.move) continue;
      k.pen = 1e-3;
      if (this._body(w, p) && k.vel[0] * k.n[0] + k.vel[1] * k.n[1] + k.vel[2] * k.n[2] > 0.05) return true;
    }
    return false;
  }

  // Procura o contato mais fundo e o deixa em this.k
  _deepest(p, inCup, free) {
    const c = this.c,
      X = this.x,
      T = c.tris,
      cup = c.cup,
      k = this.k,
      n = k.n,
      px = p[0],
      py = p[1],
      pz = p[2],
      gx = Math.floor(px / CELL) - X.gx,
      gz = Math.floor(pz / CELL) - X.gz;
    let best = 1e-5,
      found = false;
    if (gx >= 0 && gz >= 0 && gx < X.W && gz < X.H) {
      const { pl, bb, list } = X,
        cell = gz * X.W + gx;
      for (let j = X.at[cell], end = X.at[cell + 1]; j < end; j++) {
        const i = list[j],
          q = i * 4;
        // o plano do triângulo já está longe demais para superar o melhor contato
        const h = pl[q] * px + pl[q + 1] * py + pl[q + 2] * pz - pl[q + 3];
        if (h > R - best || h < best - R) continue;
        const a = i * 6;
        if (py < bb[a + 1] || py > bb[a + 4] || px < bb[a] || px > bb[a + 3] || pz < bb[a + 2] || pz > bb[a + 5]) continue;
        closest(p, T, i * 9);
        let qx = Q[0],
          qz = Q[2];
        const qy = Q[1],
          s = c.surfs[i];
        let rim = false;
        if (inCup && s !== SURF.wall && Math.abs(qy - cup[1]) < 0.03) {
          const hx = qx - cup[0],
            hz = qz - cup[2],
            h = Math.sqrt(hx * hx + hz * hz);
          if (h < CUP_R) {
            if (h < 1e-5 || py < cup[1]) continue;
            qx = cup[0] + (hx / h) * CUP_R;
            qz = cup[2] + (hz / h) * CUP_R;
            rim = true;
          }
        }
        const dx = px - qx,
          dy = py - qy,
          dz = pz - qz,
          dd = dx * dx + dy * dy + dz * dz;
        if (dd >= (R - best) * (R - best) || dd < 1e-12) continue;
        const d = Math.sqrt(dd);
        best = R - d;
        n[0] = dx / d;
        n[1] = dy / d;
        n[2] = dz / d;
        k.s = s;
        k.rim = rim;
        found = true;
      }
    }
    k.pen = best;
    if (found) {
      k.vel[0] = k.vel[1] = k.vel[2] = 0;
      k.e = 0.72;
      k.mv = false;
      k.w = null;
    }
    for (const w of this.b) if (!(free && w.b.move) && this._body(w, p)) found = true;
    return found;
  }

  // Contato com um corpo; só substitui this.k se for mais fundo que this.k.pen
  _body(w, p) {
    const b = w.b,
      C = w.cur,
      m = C.m,
      t = this.t;
    // porta e ponte de interruptor existem ou não conforme a bola; placas, conforme o instante
    if ((b.sw && !(p.sw & b.sw) === b.swOn) || (b.on && !b.on(t))) return false;
    if (b.move && w.tc !== t) {
      const q = (w.q = b.move(t)),
        a = q.p;
      C.p[0] = b.pos[0] + (a?.[0] || 0);
      C.p[1] = b.pos[1] + (a?.[1] || 0);
      C.p[2] = b.pos[2] + (a?.[2] || 0);
      w.tc = t;
    }
    const dx = p[0] - C.p[0],
      dy = p[1] - C.p[1],
      dz = p[2] - C.p[2];
    if (dx * dx + dy * dy + dz * dz > (w.rad + R) * (w.rad + R)) return false;
    if (b.move && w.tm !== t) {
      const q = w.q;
      mat(b.rx + (q.rx || 0), b.ry + (q.ry || 0), b.rz + (q.rz || 0), m);
      w.tm = t;
    }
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
      const dd = nx * nx + ny * ny + nz * nz;
      if (dd >= R * R) return false;
      if (dd > 1e-14) {
        const d = Math.sqrt(dd);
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
      const q = Math.sqrt(lx * lx + lz * lz) || 1e-6;
      if (q > b.r + R) return false;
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
    const k = this.k;
    if (pen <= k.pen) return false;
    k.pen = pen;
    const n = k.n,
      vel = k.vel;
    n[0] = m[0] * nx + m[1] * ny + m[2] * nz;
    n[1] = m[3] * nx + m[4] * ny + m[5] * nz;
    n[2] = m[6] * nx + m[7] * ny + m[8] * nz;
    k.e = b.e;
    k.mv = !!(b.move || b.on);
    k.rim = false;
    k.s = b.surf !== SURF.wall && n[1] < 0.6 ? SURF.wall : b.surf;
    k.w = w;
    k.lx = lx;
    k.ly = ly;
    k.lz = lz;
    if (b.move) {
      const P = w.prv,
        o = P.m;
      if (w.tp !== t) {
        pose(b, t - DT, P);
        w.tp = t;
      }
      vel[0] = (C.p[0] - P.p[0] + (m[0] - o[0]) * cx + (m[1] - o[1]) * cy + (m[2] - o[2]) * cz) / DT;
      vel[1] = (C.p[1] - P.p[1] + (m[3] - o[3]) * cx + (m[4] - o[4]) * cy + (m[5] - o[5]) * cz) / DT;
      vel[2] = (C.p[2] - P.p[2] + (m[6] - o[6]) * cx + (m[7] - o[7]) * cy + (m[8] - o[8]) * cz) / DT;
    } else vel[0] = vel[1] = vel[2] = 0;
    return true;
  }
}
const Q = [0, 0, 0];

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
  b.v[1] = 0;
  b.v[2] = -Math.cos(ang) * s;
  b.rest = false;
  b.still = 0;
  b.t = 0;
  b.onMover = false;
  b.cd = 0;
  // zera o que sobrou da jogada anterior: a mira simula com uma bola nova e tem de dar exatamente o mesmo caminho
  b.ground = false;
  b.air = 99;
  b.ls = 0;
  b.n[0] = b.n[2] = 0;
  b.n[1] = 1;
  b.w[0] = b.w[1] = b.w[2] = 0;
  anchor(b);
}
export function respawn(b) {
  b.p = comSw(b.safe, b.p.sw);
  b.v = [0, 0, 0];
  b.w = [0, 0, 0];
  b.oob = false;
  b.rest = true;
  b.onMover = false;
  b.tele = null;
  b.t = 0;
  b.still = 0;
  b.surf = 0;
  anchor(b);
}
function anchor(b) {
  b.ax = b.p[0];
  b.az = b.p[2];
  b.at = b.t;
}
