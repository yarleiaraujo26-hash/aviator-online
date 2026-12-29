// Apresentação do buraco: abre no copo, recua até a pista inteira caber e desce até a bola, com a rota acesa no chão.
import * as THREE from 'three';
import { rumo, voltaAng } from './camera.js';

const K = 48,
  lim = (v, a, b) => Math.max(a, Math.min(b, v)),
  liso = u => ((u = lim(u, 0, 1)), u * u * (3 - 2 * u)),
  mista = (a, b, k) => a + (b - a) * k,
  eye = { x: 0, y: 0, z: 0 },
  m4 = new THREE.Matrix4(),
  MAXP = 150,
  // instante de cada parada: copo, pista inteira, bola
  U = [0, 0.14, 0.56, 0.7, 1];

export class Voo {
  constructor(stage, espaco) {
    this.s = stage;
    this.e = espaco;
    this.q = new Float32Array((K + 1) * 7); // alvo x y z, giro, inclinação, distância, adiante
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, depthWrite: false });
    this.rota = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 14).rotateX(-Math.PI / 2), m, MAXP);
    this.rota.frustumCulled = false;
    this.rota.renderOrder = 6;
    this.rota.visible = false;
    this.pts = new Float32Array(MAXP * 3);
    stage.scene.add(this.rota);
    this.on = false;
  }
  // duração justa para o tamanho da pista
  get dur() {
    return lim(2.3 + (this.s.course.rem?.[0] || 10) * 0.022, 2.4, 3.7);
  }
  // árvore ou moita no lugar da câmera da saída: começa olhando mais de cima
  saida() {
    const c = this.s.course,
      cs = this.s.camera.cs,
      yb = rumo(c, c.start);
    this.e.monta();
    for (let h = cs.pitch; h < 1.1; h += 0.06) {
      const cp = Math.cos(h) * cs.dist;
      if (!this.e.cabe(c.start[0] - Math.sin(yb) * cp, c.start[1] + Math.sin(h) * cs.dist, c.start[2] + Math.cos(yb) * cp)) continue;
      cs.pitch = h;
      return;
    }
  }
  _quadro(yaw, pitch) {
    const c = this.s.course,
      sp = Math.sin(pitch),
      cp = Math.cos(pitch),
      tv = Math.tan((this.s.cam.fov * Math.PI) / 360),
      th = tv * this.s.cam.aspect,
      n = c.guide.length;
    let lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (const p of c.guide)
      for (let j = 0; j < 3; j++) {
        lo[j] = Math.min(lo[j], p[j]);
        hi[j] = Math.max(hi[j], p[j]);
      }
    const o = lo.map((v, j) => (v + hi[j]) / 2);
    let d = 9;
    for (let i = 0; i <= n; i++) {
      const p = c.guide[i] || c.cup,
        x = p[0] - o[0],
        y = p[1] - o[1],
        z = p[2] - o[2],
        f = (x * Math.sin(yaw) - z * Math.cos(yaw)) * cp - y * sp,
        r = x * Math.cos(yaw) + z * Math.sin(yaw),
        u = (x * Math.sin(yaw) - z * Math.cos(yaw)) * sp + y * cp;
      d = Math.max(d, (Math.abs(r) + 1.6) / (th * 0.86) - f, (Math.abs(u) + 1.2) / (tv * 0.72) - f);
    }
    return { o, d };
  }
  planeja() {
    const s = this.s,
      c = s.course,
      cs = s.camera.cs,
      g = c.guide,
      yb = rumo(c, c.start),
      cup = c.cup;
    this.e.monta();
    // de que lado a pista inteira cabe mais de perto, sem girar demais
    let yw = yb,
      w = null,
      melhor = 1e9;
    const eixo = Math.atan2(cup[0] - c.start[0], -(cup[2] - c.start[2]));
    for (const off of [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35]) {
      const y = yb + voltaAng(eixo - yb) * 0.6 + off,
        q = this._quadro(y, 0.78),
        v = q.d * (1 + 0.16 * Math.abs(off));
      if (v < melhor) {
        melhor = v;
        w = q;
        yw = y;
      }
    }
    // o copo é visto por quem chega nele
    let k = g.length - 1;
    while (k > 0 && Math.hypot(g[k][0] - cup[0], g[k][2] - cup[2]) < 2) k--;
    const chega = Math.atan2(cup[0] - g[k][0], -(cup[2] - g[k][2])),
      yc = yw + lim(voltaAng(chega - yw), -1.1, 1.1);
    yw = yb + voltaAng(yw - yb);
    const P = [
      [cup[0], cup[1] + 0.55, cup[2], yc, 0.42, 4.6, 0],
      [cup[0], cup[1] + 0.5, cup[2], yc, 0.46, 5.4, 0],
      [...w.o, yw, 0.78, w.d, 0],
      [...w.o, yw + voltaAng(yb - yw) * 0.12, 0.76, w.d * 0.97, 0],
      [c.start[0], c.start[1], c.start[2], yb, cs.pitch, cs.dist, 1.2],
    ];
    const Q = this.q;
    for (let i = 0; i <= K; i++) {
      const u = i / K;
      let j = 0;
      while (j < U.length - 2 && u > U[j + 1]) j++;
      const f = liso((u - U[j]) / (U[j + 1] - U[j])),
        a = P[j],
        b = P[j + 1];
      for (let n = 0; n < 7; n++) Q[i * 7 + n] = n === 5 ? a[5] * (b[5] / a[5]) ** f : mista(a[n], b[n], f);
    }
    this._desvia();
    this._pontos();
  }
  _olho(i) {
    const Q = this.q,
      o = i * 7,
      cp = Math.cos(Q[o + 4]) * Q[o + 5];
    eye.x = Q[o] - Math.sin(Q[o + 3]) * cp;
    eye.y = Q[o + 1] + Math.sin(Q[o + 4]) * Q[o + 5];
    eye.z = Q[o + 2] + Math.cos(Q[o + 3]) * cp;
    return eye;
  }
  _ruim(i) {
    const Q = this.q,
      o = i * 7,
      e = this._olho(i);
    if (!this.e.cabe(e.x, e.y, e.z)) return true;
    // no meio do caminho o que importa é não entrar em nada; no copo é preciso ver o copo
    return i / K <= U[2] * 0.6 && !this.e.ve(e.x, e.y, e.z, Q[o], Q[o + 1], Q[o + 2], 1.4);
  }
  // onde algo atrapalha, sobe; depois espalha a subida pelos vizinhos para não dar tranco
  _desvia() {
    const Q = this.q,
      sobe = (this.sobe ||= new Float32Array(K + 1)),
      vai = (this.vai ||= new Float32Array(K + 1)),
      fim = Math.round(K * 0.97);
    for (let vez = 0; vez < 4; vez++) {
      let mal = 0;
      for (let i = 0; i <= K; i++) {
        sobe[i] = 0;
        const o = i * 7,
          p = Q[o + 4];
        while (i < fim && Q[o + 4] < 1.42 && this._ruim(i)) Q[o + 4] += 0.07;
        sobe[i] = Q[o + 4] - p;
        Q[o + 4] = p;
        if (sobe[i] > 0) mal++;
      }
      if (!mal) break;
      for (let i = 0; i <= K; i++) {
        let v = 0;
        for (let j = -14; j <= 14; j++) if (sobe[i + j] > 0) v = Math.max(v, sobe[i + j] * (1 - liso((Math.abs(j) - 1.5) / 12.5)));
        vai[i] = v * liso((K - i) / 6);
      }
      for (let i = 0; i <= K; i++) Q[i * 7 + 4] = Math.min(1.42, Q[i * 7 + 4] + vai[i]);
    }
  }
  _pontos() {
    const g = this.s.course.guide,
      L = this.s.course.rem?.[0] || 10,
      passo = Math.max(0.5, L / (MAXP - 4));
    let n = 0,
      resto = 0.5;
    for (let i = 1; i < g.length && n < MAXP; i++) {
      const a = g[i - 1],
        b = g[i],
        d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      while (resto < d && n < MAXP) {
        const k = resto / d;
        this.pts[n * 3] = mista(a[0], b[0], k);
        this.pts[n * 3 + 1] = mista(a[1], b[1], k) + 0.07;
        this.pts[n * 3 + 2] = mista(a[2], b[2], k);
        n++;
        resto += passo;
      }
      resto -= d;
    }
    this.n = n;
    this.rota.material.color.set(this.s.course.theme === 'gelo' ? 0x1c4f9c : 0xfff3b8);
  }
  comeca(calmo) {
    this.planeja();
    this.calmo = calmo;
    this.on = true;
    this.t = 0;
    this.v = 1;
    this.T = this.dur;
    this.quadro(0);
  }
  // quem pulou não espera: o resto do caminho passa em um terço de segundo, sem cortar por dentro de nada
  pula() {
    if (!this.on) return;
    if (this.t <= 0 || this.calmo) return this.para();
    this.v = Math.max(1, (this.T - this.t) / 0.34);
  }
  para() {
    this.on = false;
    this.rota.visible = false;
    this.s.camera.filme.k = 0;
  }
  quadro(dt) {
    if (!this.on) return;
    this.t += dt * this.v;
    const u = Math.min(1, this.t / this.T),
      Q = this.q,
      f = this.s.camera.filme;
    if (u >= 1) return this.para();
    const x = this.calmo ? K * 0.63 : u * K,
      i = Math.min(K - 1, Math.floor(x)),
      k = x - i,
      a = i * 7,
      yaw = mista(Q[a + 3], Q[a + 10], k),
      ah = mista(Q[a + 6], Q[a + 13], k),
      e = this._olho(i);
    f.p.set(e.x, e.y, e.z);
    this._olho(i + 1);
    f.p.lerp(eye, k);
    f.a.set(
      mista(Q[a], Q[a + 7], k) + Math.sin(yaw) * ah,
      mista(Q[a + 1], Q[a + 8], k) + (0.2 * ah) / 1.2,
      mista(Q[a + 2], Q[a + 9], k) - Math.cos(yaw) * ah,
    );
    f.k = f.perto = 1;
    f.bola = null;
    this._acende(this.calmo ? 0.62 : u);
  }
  // os pontos acendem da saída até o copo enquanto a pista inteira está na tela
  _acende(u) {
    const o = this.rota,
      cab = ((u - 0.2) / 0.42) * (this.n + 8),
      esc = lim(this.s.cam.position.distanceTo(this.s.camera.filme.a) / 15, 0.8, 2.6);
    o.visible = cab > 0;
    if (!o.visible) return;
    const n = Math.min(this.n, Math.floor(cab));
    for (let i = 0; i < n; i++) {
      const d = cab - i,
        s = Math.min(1, d / 2) * (1 + 0.9 * Math.max(0, 1 - d / 7)) * esc;
      m4.makeScale(s, 1, s).setPosition(this.pts[i * 3], this.pts[i * 3 + 1], this.pts[i * 3 + 2]);
      o.setMatrixAt(i, m4);
    }
    o.count = n;
    o.instanceMatrix.needsUpdate = true;
    o.material.opacity = 0.9 * (1 - liso((u - 0.76) / 0.2));
  }
}
