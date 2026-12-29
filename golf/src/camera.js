// Câmera: segue a bola antecipando a direção, desvia do relevo, abre em jogadas longas, vista de cima e recorte do que tapa a bola.
import * as THREE from 'three';
import { SURF, BALL_R } from './course.js';
import { pose } from './physics.js';
import { calmo } from './acesso/calmo.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  PI = Math.PI,
  lim = (v, a, b) => Math.max(a, Math.min(b, v)),
  suave = (taxa, dt) => 1 - Math.exp(-taxa * dt),
  degrau = u => u * u * (3 - 2 * u);
export const voltaAng = d => ((((d + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI;
export { calmo };
export const PITCH = [0.2, 1.35],
  DIST = [3.2, 18];

// direção da pista a partir de um ponto (ou do copo, se estiver perto)
export function rumo(course, p) {
  const c = course,
    g = c.guide;
  if (Math.hypot(c.cup[0] - p[0], c.cup[2] - p[2]) < 4) return Math.atan2(c.cup[0] - p[0], -(c.cup[2] - p[2]));
  let bi = 0,
    bd = 1e9;
  g.forEach((q, i) => {
    const d = Math.hypot(q[0] - p[0], (q[1] - p[1]) * 2, q[2] - p[2]);
    if (d < bd) {
      bd = d;
      bi = i;
    }
  });
  let k = bi,
    L = 0;
  while (k < g.length - 1 && L < 3.6) {
    L += Math.hypot(g[k + 1][0] - g[k][0], g[k + 1][2] - g[k][2]);
    k++;
  }
  return Math.atan2(g[k][0] - p[0], -(g[k][2] - p[2]));
}

export class Camera {
  constructor(stage) {
    this.s = stage;
    // cs: o que o jogador controla (giro, inclinação, distância) e o ponto seguido
    this.cs = { yaw: 0, pitch: 0.62, dist: 7, tgt: V(), autoYaw: null, shake: 0, ahead: 1.2 };
    // vista: o que a câmera mostra de fato, já com vista de cima e ajustes
    this.vista = { yaw: 0, pitch: 0.62, dist: 7 };
    this.uBola = { value: V(0, 0, -0.01) };
    this.uCorte = { value: 0 };
    this.uMargem = { value: 0.28 };
    this.uPerto = { value: 1 };
    this.uCima = { value: V(0, 1, 0) };
    this.cob = 0;
    this.v = V();
    this.bola = null;
    // câmera dirigida (sobrevoo, comemoração, replay, pódio): k mistura com a do jogo; bola: a que não pode
    // ficar tapada; perto: de que distância da lente as coisas se desfazem (1 = como no jogo)
    this.filme = { k: 0, p: V(), a: V(), bola: null, perto: 1 };
    this.olha = V();
    this.foco = V(); // centro do que se vê, usado pela sombra
    this.calmo = calmo();
    this.zera();
  }
  zera() {
    this.zoom = this.zoomAlvo = 1;
    this.sobe = this.vy = this.topK = this.topYaw = 0;
    this.topo = this.manual = false;
    this.v.set(0, 0, 0);
    this.bola = this.ult = this.viagem = null;
    this.uCorte.value = 0;
    this.cs.autoYaw = null;
  }
  buraco(course) {
    this.course = course;
    this.zera();
    this.voltas = voltasDe(course);
    this.pecas = course.bodies.filter(b => b.peca).map(b => ({ b, P: { p: [0, 0, 0], m: new Float64Array(9) } }));
    const c = this.cs;
    c.pitch = 0.62;
    c.dist = c.sd = 7.5;
    c.ahead = 1.2;
    c.yaw = rumo(course, course.start);
    c.tgt.set(...course.start);
  }

  // ---------- comandos do jogador ----------
  gira(dx, dy) {
    const c = this.cs;
    if (this.topo) this.topYaw -= dx;
    else {
      c.yaw -= dx;
      c.pitch = lim(c.pitch + dy, ...PITCH);
      this.manual = true;
    }
    this.para();
  }
  aproxima(k) {
    this.cs.dist = lim(this.cs.dist * k, ...DIST);
  }
  para() {
    this.cs.autoYaw = null;
    this.vy = 0;
  }
  vistaTopo(on = !this.topo) {
    this.topo = on;
    if (on) this._enquadra(true);
    return on;
  }

  // ---------- acompanhamento, uma vez por quadro ----------
  // q: { p, v, rest, tele, mirando, pw, fim, livre } da bola observada; fim = comemorando no copo
  segue(dt, q) {
    const c = this.cs,
      cup = this.course.cup,
      vs = this.v,
      kv = suave(4, dt);
    this.bola = q.tele || q.oculta ? null : q.p;
    const m = q.rest || q.tele || q.fim ? 0 : 1;
    vs.x += (q.v[0] * m - vs.x) * kv;
    vs.y += (q.v[1] * m - vs.y) * kv;
    vs.z += (q.v[2] * m - vs.z) * kv;
    const sp = vs.length(),
      hs = Math.hypot(vs.x, vs.z),
      lead = hs > 0.01 ? Math.min(0.3, 2.6 / hs) : 0;
    // enquanto a bola está no tubo a câmera já vai para a saída
    const a = q.tele?.q.to || q.p, // bola de outro jogador na sala: a rede não diz qual é o tubo
      u0 = this.course.bounds,
      // bola que voou para fora: a câmera fica na pista em vez de ir atrás dela no mato
      gx = lim(a[0] + vs.x * lead, u0.x0 - 1.5, u0.x1 + 1.5),
      gz = lim(a[2] + vs.z * lead, u0.z0 - 1.5, u0.z1 + 1.5),
      t = c.tgt,
      er = Math.hypot(gx - t.x, a[1] - t.y, gz - t.z),
      taxa = 9 / (1 + Math.max(0, er - 2) * 0.35),
      k = suave(taxa, dt),
      u = this.ult;
    // salto (tubo, volta à pista, outro jogador): viagem com tempo certo em vez de perseguição
    if (u && Math.hypot(a[0] - u[0], a[1] - u[1], a[2] - u[2]) > 1.6)
      this.viagem = { de: t.clone(), k: 0, dur: this.calmo ? 0.01 : q.tele ? 0.75 : 0.45 };
    this.ult = [...a];
    const j = this.viagem;
    if (j) {
      j.k = Math.min(1, j.k + dt / j.dur);
      t.set(gx, a[1], gz).lerp(j.de, 1 - degrau(j.k));
      if (j.k === 1) this.viagem = null;
    } else {
      t.x += (gx - t.x) * k;
      t.z += (gz - t.z) * k;
      t.y += (a[1] - t.y) * suave(taxa * 0.75, dt);
    }

    const volta =
        !q.rest && !q.fim && this.voltas.find(o => Math.hypot(o.x - q.p[0], o.z - q.p[2]) < o.r && Math.abs(o.y - q.p[1]) < o.r + 0.6),
      dc = Math.hypot(cup[0] - q.p[0], cup[2] - q.p[2]);
    this.noLooping = !!volta && q.p[1] > volta.y - volta.alt / 2 - 0.1;
    let z = 1;
    if (q.fim) z = 0.8;
    else if (q.rest) z = dc < 2.6 ? 0.86 : 1;
    else {
      z += 0.5 * degrau(lim((sp - 4) / 10, 0, 1)) + 0.3 * lim((-vs.y - 2.5) / 5, 0, 1);
      if (dc < 3 && sp < 6) z *= 0.84;
      if (volta) z = Math.max(z, 1.35);
    }
    if (q.mirando) z = 1 + 0.15 * (q.pw || 0);
    this.zoom += (z - this.zoom) * suave(z > this.zoom ? 2.4 : 1.3, dt);

    if (q.rest) this.manual = false;
    let d = null,
      w = 3.4;
    if (c.autoYaw !== null) d = voltaAng(c.autoYaw - c.yaw);
    else if (q.fim && !q.livre && !this.calmo) this.vy += (0.14 - this.vy) * suave(1.5, dt);
    else if (!q.rest && !q.livre && !this.manual && !q.mirando && hs > 1.6) {
      d = voltaAng(Math.atan2(vs.x, -vs.z) - c.yaw);
      w = 1.7;
      if (Math.abs(d) > 2.3) d = volta ? 0 : null;
      if (volta) d += 0.75; // de lado dá para ler o looping
    }
    if (d !== null) {
      // mola criticamente amortecida: começa e termina sem tranco
      this.vy = lim(this.vy + lim(w * w * d - 2 * w * this.vy, -12, 12) * dt, -2.4, 2.4);
      if (c.autoYaw !== null && Math.abs(d) < 0.004 && Math.abs(this.vy) < 0.02) this.para();
    } else if (!q.fim) this.vy *= Math.exp(-8 * dt);
    c.yaw += this.vy * dt;
  }
  // fundo do menu: gira em volta da pista inteira
  vitrine(dt) {
    const c = this.cs,
      u = this.course.bounds;
    c.yaw += dt * 0.09;
    c.ahead = 0;
    c.dist = Math.max(11, Math.hypot(u.x1 - u.x0, u.z1 - u.z0) * 0.86);
    c.tgt.set((u.x0 + u.x1) / 2, 0.4, (u.z0 + u.z1) / 2);
    this.bola = null;
  }

  // Menor distância em que a pista inteira cabe na tela, vista de cima
  _enquadra(gira) {
    const c = this.course,
      u = c.bounds,
      ys = c.guide.map(p => p[1]),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys),
      cx = (u.x0 + u.x1) / 2,
      cy = (y0 + y1) / 2,
      cz = (u.z0 + u.z1) / 2,
      pitch = 1.22,
      tv = Math.tan((this.s.cam.fov * PI) / 360),
      th = tv * this.s.cam.aspect;
    const mede = yaw => {
      const sp = Math.sin(pitch),
        cp = Math.cos(pitch),
        f = [Math.sin(yaw) * cp, -sp, -Math.cos(yaw) * cp],
        r = [Math.cos(yaw), 0, Math.sin(yaw)],
        up = [Math.sin(yaw) * sp, cp, -Math.cos(yaw) * sp];
      let d = 8;
      for (const x of [u.x0, u.x1])
        for (const y of [y0, y1])
          for (const z of [u.z0, u.z1]) {
            const q = [x - cx, y - cy, z - cz],
              o = b => q[0] * b[0] + q[1] * b[1] + q[2] * b[2];
            d = Math.max(d, Math.abs(o(r)) / (th * 0.72) - o(f), Math.abs(o(up)) / (tv * 0.76) - o(f));
          }
      return d;
    };
    if (gira) {
      const base = Math.atan2(c.cup[0] - c.start[0], -(c.cup[2] - c.start[2]));
      this.topYaw = [0, PI / 2, PI, -PI / 2]
        .map(y => [y, mede(y) * (1 + 0.22 * (1 - Math.cos(y - base)))])
        .sort((a, b) => a[1] - b[1])[0][0];
    }
    return { x: cx, y: cy, z: cz, pitch, d: mede(this.topYaw) };
  }

  // ---------- pose final ----------
  posiciona(dt, T = 0) {
    this.T = T;
    const c = this.cs,
      cam = this.s.cam,
      w = this.vista,
      t = c.tgt;
    c.sd = c.sd === undefined ? c.dist : c.sd + (c.dist - c.sd) * suave(8, dt);
    this.topK = lim(this.topK + (this.topo ? dt : -dt) / (this.calmo ? 0.01 : 0.55), 0, 1);
    let x = t.x,
      y = t.y,
      z = t.z,
      ah = c.ahead;
    w.yaw = c.yaw;
    w.pitch = c.pitch;
    w.dist = c.sd * this.zoom;
    const k = degrau(this.topK);
    if (k > 0 && this.course) {
      const q = this._enquadra(false);
      w.yaw += voltaAng(this.topYaw - w.yaw) * k;
      w.pitch += (q.pitch - w.pitch) * k;
      w.dist += (q.d - w.dist) * k;
      x += (q.x - x) * k;
      y += (q.y - y) * k;
      z += (q.z - z) * k;
      ah *= 1 - k;
    }
    const cp = Math.cos(w.pitch) * w.dist,
      px = x - Math.sin(w.yaw) * cp,
      pz = z + Math.cos(w.yaw) * cp;
    let py = y + Math.sin(w.pitch) * w.dist;
    const fm = this.filme,
      quer = this.course && fm.k < 1 ? this._folga(x, y, z, px, py, pz) * (1 - k) : 0;
    this.sobe += (quer - this.sobe) * suave(quer > this.sobe ? 14 : 2.5, dt);
    py += this.sobe;
    cam.position.set(px, py, pz);
    this.olha.set(x + Math.sin(w.yaw) * ah, y + 0.2 * (1 - k), z - Math.cos(w.yaw) * ah);
    this.foco.set(x, y, z);
    this.uPerto.value = 1 + (fm.perto - 1) * fm.k;
    if (fm.k > 0) {
      cam.position.lerp(fm.p, fm.k);
      this.olha.lerp(fm.a, fm.k);
      this.foco.lerp(fm.a, fm.k);
    }
    if (c.shake > 0) {
      c.shake = Math.max(0, c.shake - dt * 2);
      if (!this.calmo && !this.firme) {
        cam.position.x += (Math.random() - 0.5) * c.shake * 0.15;
        cam.position.y += (Math.random() - 0.5) * c.shake * 0.15;
      }
    }
    cam.lookAt(this.olha);
    cam.updateMatrixWorld();
    this.s.sky.position.copy(cam.position);
    this.s.sun.target.position.set(x, y, z);
    this.s.sun.position.set(x + 11, y + 22, z + 9);
    const b = fm.k > 0.5 ? fm.bola : this.bola;
    this.uCima.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse);
    if (b) {
      this.uBola.value.set(b[0], b[1], b[2]).applyMatrix4(cam.matrixWorldInverse);
      // no looping a bola corre por dentro, encostada no piso que a esconde
      this.uMargem.value = this.noLooping ? 0.1 : 0.28;
      const tapa = this.tapada(b),
        quer = this.noLooping || tapa ? 1 : 0;
      this.cob += ((tapa ? 1 : 0) - this.cob) * suave(tapa ? 18 : 8, dt);
      this.uCorte.value += (quer - this.uCorte.value) * suave(quer ? 18 : 6, dt);
    } else {
      this.uBola.value.set(0, 0, -0.01);
      this.uCorte.value = this.cob = 0;
    }
    this._contorno(b);
  }
  // contorno que mostra a própria posição quando algo tapa a bola
  _contorno(b) {
    if (!this.aro) {
      this.aro = new THREE.Mesh(
        new THREE.RingGeometry(BALL_R * 1.12, BALL_R * 1.5, 32),
        new THREE.MeshBasicMaterial({ color: 0xffc928, transparent: true, depthTest: false, depthWrite: false }),
      );
      this.aro.renderOrder = 11;
      this.s.scene.add(this.aro);
    }
    const k = b ? this.cob : 0;
    this.aro.visible = k > 0.05;
    if (!this.aro.visible) return;
    this.aro.position.set(b[0], b[1], b[2]);
    this.aro.quaternion.copy(this.s.cam.quaternion);
    this.aro.material.opacity = k;
  }
  // quanto subir para não entrar no morro nem na pista
  _folga(x, y, z, px, py, pz) {
    let up = 0;
    const chao = this.s.chao;
    if (chao)
      for (const f of [0.4, 0.6, 0.8, 1]) {
        const h = chao(x + (px - x) * f, z + (pz - z) * f) + (f === 1 ? 0.9 : 0.45);
        up = Math.max(up, (h - y) / f - (py - y));
      }
    up = Math.min(up, 14);
    for (const h of this._pisos(px, pz)) if (Math.abs(py + up - h) < 0.75) up = Math.max(up, h + 0.75 - py);
    return up;
  }
  _pisos(x, z) {
    const c = this.course,
      T = c.tris,
      out = [];
    for (const i of c.grid.get((Math.floor(x) + 512) * 1024 + (Math.floor(z) + 512)) || []) {
      const o = i * 9,
        ax = T[o],
        az = T[o + 2],
        bx = T[o + 3] - ax,
        bz = T[o + 5] - az,
        dx = T[o + 6] - ax,
        dz = T[o + 8] - az,
        D = bx * dz - dx * bz;
      if (Math.abs(D) < 1e-6) continue;
      const u = ((x - ax) * dz - dx * (z - az)) / D,
        v = (bx * (z - az) - (x - ax) * bz) / D;
      if (u >= 0 && v >= 0 && u + v <= 1) out.push(T[o + 1] + u * (T[o + 4] - T[o + 1]) + v * (T[o + 7] - T[o + 1]));
    }
    return out.sort((a, b) => a - b);
  }

  // ---------- a bola está escondida? ----------
  tapada(p, e = this.s.cam.position) {
    const c = this.course,
      o = [p[0], p[1] + BALL_R * 0.6, p[2]],
      d = [e.x - o[0], e.y - o[1], e.z - o[2]],
      L = Math.hypot(...d),
      mg = this.uMargem.value;
    d.forEach((v, i) => (d[i] = v / L));
    const vistos = new Set();
    let ult = -1;
    for (let s = 0.25; s < L; s += 0.4) {
      const k = (Math.floor(o[0] + d[0] * s) + 512) * 1024 + (Math.floor(o[2] + d[2] * s) + 512);
      if (k === ult) continue;
      ult = k;
      for (const i of c.grid.get(k) || []) {
        if (vistos.has(i)) continue;
        vistos.add(i);
        const r = raioTri(o, d, c.tris, i * 9);
        if (r > mg && r < L) return true;
      }
    }
    const sw = c.viewer?.ball?.p.sw || 0;
    for (const v of [...(this.s.vis || []), ...this.pecas]) {
      const { p: q, m } = v.P,
        b = v.b;
      if (b.peca) {
        if ((b.sw && !(sw & b.sw) === b.swOn) || (b.on && !b.on(this.T))) continue;
        pose(b, this.T, v.P);
      }
      const h = b.kind === 'box' ? b.half : [b.r, b.hh, b.r],
        r = [o[0] - q[0], o[1] - q[1], o[2] - q[2]];
      let a = mg,
        z = L;
      for (let j = 0; j < 3; j++) {
        const ro = m[j] * r[0] + m[3 + j] * r[1] + m[6 + j] * r[2],
          rd = m[j] * d[0] + m[3 + j] * d[1] + m[6 + j] * d[2];
        if (Math.abs(rd) < 1e-6) {
          if (Math.abs(ro) > h[j]) z = -1;
          continue;
        }
        const t1 = (-h[j] - ro) / rd,
          t2 = (h[j] - ro) / rd;
        a = Math.max(a, Math.min(t1, t2));
        z = Math.min(z, Math.max(t1, t2));
      }
      if (a < z) return true;
    }
    const hd = d[0] ** 2 + d[2] ** 2;
    for (const q of c.decor) {
      const [r, top] = q.type === 'mill' ? [0.85, 3.7] : q.type === 'tower' ? [1.35, 8] : [0, 0];
      if (!r || hd < 1e-6) continue;
      const s = lim(((q.x - o[0]) * d[0] + (q.z - o[2]) * d[2]) / hd, mg, L);
      if (Math.hypot(o[0] + d[0] * s - q.x, o[2] + d[2] * s - q.z) < r && o[1] + d[1] * s < (q.y ?? 0) + top) return true;
    }
    return false;
  }
  // O piso da própria bola (abaixo dela) nunca é furado, a não ser no looping.
  // O que chega perto da lente também se desfaz: a câmera nunca mostra o miolo de uma torre ou mureta.
  // Abre um buraco pontilhado no material em volta da linha câmera-bola. sempre: não depende de a bola estar tapada (árvores)
  recorta(m, chave = '', sempre = false) {
    const antes = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      antes.call(m, s, r);
      s.uniforms.uBola = this.uBola;
      s.uniforms.uCorte = this.uCorte;
      s.uniforms.uMargem = this.uMargem;
      s.uniforms.uCima = this.uCima;
      s.uniforms.uPerto = this.uPerto;
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uBola,uCima;uniform float uCorte,uMargem,uPerto;')
        .replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>
        {float kc=uCorte,L=length(uBola);vec3 n=uBola/L,q=-vViewPosition;float s=dot(q,n);
        if(uMargem>.2&&dot(q-uBola,uCima)<-.1)kc=0.;${sempre ? 'kc=1.;' : ''}
        if(s<L-uMargem){float r=length(q-n*s)*L/max(s,.1),a=max(1.-kc,mix(.05,1.,smoothstep(.55,1.1,r)));
        a=min(a,mix(.05,1.,smoothstep((1.4+kc)*uPerto,(3.+kc*1.6)*uPerto,length(q))));
        if(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>a)discard;}}`,
        );
    };
    m.customProgramCacheKey = () => 'corte' + sempre + chave;
    return m;
  }
}

function raioTri(o, d, T, k) {
  const e1 = [T[k + 3] - T[k], T[k + 4] - T[k + 1], T[k + 5] - T[k + 2]],
    e2 = [T[k + 6] - T[k], T[k + 7] - T[k + 1], T[k + 8] - T[k + 2]],
    h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]],
    a = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
  if (Math.abs(a) < 1e-9) return -1;
  const s = [o[0] - T[k], o[1] - T[k + 1], o[2] - T[k + 2]],
    u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / a;
  if (u < 0 || u > 1) return -1;
  const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]],
    v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / a;
  return v < 0 || u + v > 1 ? -1 : (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / a;
}

// Loopings: piso quase em pé só existe neles
function voltasDe(c) {
  const T = c.tris,
    out = [];
  for (let i = 0; i < c.surfs.length; i++) {
    if (c.surfs[i] === SURF.wall) continue;
    const o = i * 9,
      a = [T[o + 3] - T[o], T[o + 4] - T[o + 1], T[o + 5] - T[o + 2]],
      b = [T[o + 6] - T[o], T[o + 7] - T[o + 1], T[o + 8] - T[o + 2]],
      n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    if (Math.abs(n[1]) > 0.55 * Math.hypot(...n)) continue;
    const p = [T[o], T[o + 1], T[o + 2]];
    let g = out.find(q => q.p.some(r => Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]) < 3.2));
    if (!g) out.push((g = { p: [] }));
    g.p.push(p);
  }
  return out
    .map(({ p }) => {
      const lo = [0, 1, 2].map(j => Math.min(...p.map(q => q[j]))),
        hi = [0, 1, 2].map(j => Math.max(...p.map(q => q[j])));
      return {
        x: (lo[0] + hi[0]) / 2,
        y: (lo[1] + hi[1]) / 2,
        z: (lo[2] + hi[2]) / 2,
        r: Math.hypot(hi[0] - lo[0], hi[2] - lo[2]) / 2 + 0.7,
        alt: hi[1] - lo[1],
      };
    })
    .filter(o => o.alt > 1.2);
}
