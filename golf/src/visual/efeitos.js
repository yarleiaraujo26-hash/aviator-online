// Partículas, rastro em fita, sombra de contato e marcas na areia. Cada sistema é uma única chamada de desenho.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  UP = V(0, 1, 0),
  M4 = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E3 = new THREE.Euler(),
  P = V(),
  S = V(),
  A = V(),
  B = V(),
  C = new THREE.Color(),
  rnd = (a = 1, b = 0) => b + Math.random() * (a - b);

const inst = (n, item) => {
  const a = new THREE.InstancedBufferAttribute(new Float32Array(n * item), item);
  a.setUsage(THREE.DynamicDrawUsage);
  return a;
};

// Receitas de stage.efeito(nome, ponto, opções). s: sólidos; m: macias (soma = quanto brilha somando luz).
const RECEITA = {
  grama: k => ({ s: { n: 10 * k, v: 1.5, up: 2.5, s: 0.055, life: 0.55, f: 'fio' }, m: { n: 2, v: 0.5, s: 0.22, life: 0.35, a: 0.18 } }),
  areia: k => ({
    s: { n: 14 * k, v: 1.5, up: 2.4, s: 0.035, life: 0.5, g: 11 },
    m: { n: 6 * k, v: 0.8, up: 0.7, s: 0.32, life: 0.65, a: 0.4 },
  }),
  neve: k => ({ s: { n: 8 * k, v: 1.3, up: 2, s: 0.045, life: 0.6, g: 5 }, m: { n: 7 * k, v: 0.8, up: 0.8, s: 0.3, life: 0.8, a: 0.5 } }),
  poeira: k => ({ m: { n: 6 * k, v: 0.9, up: 0.5, s: 0.34, life: 0.7, a: 0.35 } }),
  faisca: k => ({ m: { n: 9 * k, v: 3.6, up: 2.6, s: 0.05, life: 0.32, a: 1, soma: 1, risco: 0.05, g: 8 } }),
  brilho: k => ({ m: { n: 10 * k, v: 1.2, up: 1.8, s: 0.12, life: 0.6, a: 0.9, soma: 1, g: 1 } }),
  lasca: k => ({ s: { n: 5 * k, v: 1.6, up: 1.8, s: 0.05, life: 0.4 }, m: { n: 3 * k, v: 0.5, s: 0.18, life: 0.3, a: 0.3 } }),
  agua: k => ({
    s: { n: 12 * k, v: 1.5, up: 4.2, s: 0.055, life: 0.75, f: 'gota', g: 11 },
    m: { n: 9 * k, v: 0.9, up: 2.6, s: 0.3, life: 0.6, a: 0.55, g: 7 },
  }),
  confete: k => ({
    s: { n: 70 * k, v: 2.7, up: 7, s: 0.12, life: 2, g: 5.5, f: 'papel', ar: 1.4 },
    m: { n: 18 * k, v: 2.4, up: 3.6, s: 0.1, life: 0.7, a: 1, soma: 1, g: 5 },
  }),
};

export class Efeitos {
  constructor(cena) {
    const n = 420;
    this.sol = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), n);
    this.sol.frustumCulled = false;
    this.sol.setColorAt(0, C);
    this.sol.count = 0;
    this.parts = [...Array(n)].map(() => ({ life: 0, p: V(), v: V(), c: new THREE.Color() }));
    this.pi = 0;
    const m = (this.nm = 260),
      g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('iP', (this.iP = inst(m, 4)));
    g.setAttribute('iC', (this.iC = inst(m, 4)));
    g.setAttribute('iR', (this.iR = inst(m, 4)));
    g.instanceCount = 0;
    this.mac = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        // iR.xyz = risco (direção e comprimento no mundo), iR.w = quanto soma luz
        vertexShader: `attribute vec4 iP,iC,iR;varying vec2 u;varying vec4 c;varying float s;void main(){u=position.xy;c=iC;s=iR.w;
        vec4 p=viewMatrix*vec4(iP.xyz,1.);vec2 d=(mat3(viewMatrix)*iR.xyz).xy;float l=length(d);vec2 e=l>1e-4?d/l:vec2(0.,1.);
        p.xy+=vec2(e.y,-e.x)*position.x*iP.w+e*position.y*(iP.w+l);gl_Position=projectionMatrix*p;}`,
        fragmentShader: `varying vec2 u;varying vec4 c;varying float s;void main(){float r=1.-dot(u,u);if(r<=0.)discard;
        float a=c.a*mix(r*r*(3.-2.*r),r*r*r,s);gl_FragColor=vec4(c.rgb*(1.+s),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-s*.85));}`,
      }),
    );
    this.mac.frustumCulled = false;
    this.mac.renderOrder = 3;
    this.soft = [...Array(m - 12)].map(() => ({ life: 0, p: V(), v: V(), c: new THREE.Color() }));
    this.si = 0;
    this.avulsos = [];
    cena.add(this.sol, this.mac);
    this.escala = 1;
  }
  limpa() {
    for (const p of this.parts) p.life = 0;
    for (const p of this.soft) p.life = 0;
  }
  solidas(p, n, cols, o = {}) {
    for (let i = 0; i < n; i++) {
      const q = this.parts[(this.pi = (this.pi + 1) % this.parts.length)],
        a = Math.random() * 6.283,
        s = (o.v ?? 2) * rnd(1.2, 0.4),
        e = o.esp ?? 0.05;
      q.p.set(p[0] + rnd(e, -e), p[1], p[2] + rnd(e, -e));
      q.v.set(Math.cos(a) * s, (o.up ?? 3) * rnd(1.2, 0.4), Math.sin(a) * s);
      if (o.dir) q.v.addScaledVector(A.fromArray(o.dir), rnd(1, 0.3));
      q.life = q.max = (o.life ?? 0.7) * rnd(1.2, 0.6);
      const z = (o.s ?? 0.08) * rnd(1.4, 0.6);
      q.g = o.g ?? 9;
      q.ar = o.ar ?? 0;
      q.gota = o.f === 'gota';
      q.x = z * (o.f === 'fio' ? 0.28 : o.f === 'gota' ? 0.6 : 1);
      q.y = z * (o.f === 'fio' ? 2.6 : o.f === 'papel' || o.flat ? 0.12 : 1);
      q.z = z * (o.f === 'fio' ? 0.28 : o.f === 'papel' ? 0.6 : o.f === 'gota' ? 0.6 : 1);
      q.c.set(cols[i % cols.length]).multiplyScalar(rnd(1.1, 0.82));
      q.r = Math.random() * 6;
      q.w = rnd(12, 5) * (i % 2 ? 1 : -1);
    }
  }
  macias(p, n, cols, o = {}) {
    for (let i = 0; i < n; i++) {
      const q = this.soft[(this.si = (this.si + 1) % this.soft.length)],
        a = Math.random() * 6.283,
        s = (o.v ?? 1) * rnd(1.2, 0.3);
      q.p.set(p[0] + rnd(0.05, -0.05), p[1] + rnd(0.05), p[2] + rnd(0.05, -0.05));
      q.v.set(Math.cos(a) * s, (o.up ?? 0.6) * rnd(1.1, 0.3), Math.sin(a) * s);
      if (o.dir) q.v.addScaledVector(A.fromArray(o.dir), rnd(1, 0.3));
      q.life = q.max = (o.life ?? 0.6) * rnd(1.2, 0.6);
      q.s = (o.s ?? 0.2) * rnd(1.3, 0.7);
      q.a = o.a ?? 0.5;
      q.g = o.g ?? 0.3;
      q.soma = o.soma ?? 0;
      q.risco = o.risco ?? 0;
      q.c.set(cols[i % cols.length]);
    }
  }
  efeito(nome, p, cols, o = {}) {
    const r = RECEITA[nome]?.((o.forca ?? 1) * this.escala);
    if (!r) return;
    if (r.s) this.solidas(p, Math.max(1, Math.round(r.s.n)), cols, { ...r.s, dir: o.dir });
    if (r.m) this.macias(p, Math.max(1, Math.round(r.m.n)), o.macia ?? cols, { ...r.m, dir: o.dir });
  }
  // mancha de luz que vale só para este quadro
  avulso(p, s, cor, a, soma = 1) {
    if (this.avulsos.length < 12) this.avulsos.push({ p, s, c: cor, a, soma });
  }
  passo(dt) {
    let k = 0;
    for (const q of this.parts)
      if (q.life > 0) {
        q.life -= dt;
        q.v.y -= q.g * dt;
        if (q.ar) {
          const f = Math.exp(-q.ar * dt);
          q.v.x *= f;
          q.v.z *= f;
          if (q.v.y < -1.6) q.v.y = -1.6;
          q.p.x += Math.sin(q.r) * dt * 0.7;
        }
        q.p.addScaledVector(q.v, dt);
        q.r += dt * q.w;
        const s = Math.min(1, (q.life / q.max) * 2.5);
        if (q.gota) {
          const v = q.v.length();
          Q.setFromUnitVectors(UP, A.copy(q.v).divideScalar(v || 1));
          S.set(q.x * s, q.y * s * (1 + v * 0.35), q.z * s);
        } else {
          Q.setFromEuler(E3.set(q.r, q.r * 0.7, 0));
          S.set(q.x * s, q.y * s, q.z * s);
        }
        this.sol.setMatrixAt(k, M4.compose(q.p, Q, S));
        this.sol.setColorAt(k++, q.c);
      }
    this.sol.count = k;
    this.sol.visible = k > 0;
    if (k) this.sol.instanceMatrix.needsUpdate = this.sol.instanceColor.needsUpdate = true;
    let j = 0;
    for (const q of this.soft)
      if (q.life > 0) {
        q.life -= dt;
        q.v.y -= q.g * dt;
        q.v.multiplyScalar(Math.exp(-(q.soma ? 1 : 2.4) * dt));
        q.p.addScaledVector(q.v, dt);
        const u = Math.max(0, q.life / q.max);
        this.iP.setXYZW(j, q.p.x, q.p.y, q.p.z, q.s * (q.soma ? 0.4 + 0.6 * u : 1.5 - 0.9 * u * u));
        this.iC.setXYZW(j, q.c.r, q.c.g, q.c.b, q.a * Math.min(1, u * 1.6));
        this.iR.setXYZW(j++, q.v.x * q.risco, q.v.y * q.risco, q.v.z * q.risco, q.soma);
      }
    for (const q of this.avulsos) {
      this.iP.setXYZW(j, q.p.x, q.p.y, q.p.z, q.s);
      this.iC.setXYZW(j, q.c.r, q.c.g, q.c.b, q.a);
      this.iR.setXYZW(j++, 0, 0, 0, q.soma);
    }
    this.avulsos.length = 0;
    this.mac.geometry.instanceCount = j;
    this.mac.visible = j > 0;
    if (j) this.iP.needsUpdate = this.iC.needsUpdate = this.iR.needsUpdate = true;
  }
}

// ---------- rastro em fita ----------
const PTS = 34,
  BOLAS = 8,
  VIDA = 0.5;
export class Fitas {
  constructor(cena) {
    const g = (this.g = new THREE.BufferGeometry()),
      n = PTS * BOLAS * 3;
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.cor = new THREE.BufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.idx = new THREE.BufferAttribute(new Uint16Array(PTS * BOLAS * 12), 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos);
    g.setAttribute('color', this.cor);
    g.setIndex(this.idx);
    this.m = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        forceSinglePass: true,
      }),
    );
    this.m.frustumCulled = false;
    this.m.renderOrder = 2;
    cena.add(this.m);
  }
  // e.fita: [{p, t, v}] do mais novo para o mais velho
  static anota(e, p, v, dt, vis, R) {
    const f = (e.fita ||= []);
    for (const q of f) q.t += dt;
    while (f.length && f[f.length - 1].t > VIDA) f.pop();
    const u = f[0];
    if (u && Math.hypot(u.p[0] - p[0], u.p[1] - p[1], u.p[2] - p[2]) > 2.2) f.length = 0;
    if (!vis || v < 0.7) return;
    if (!f[1] || Math.hypot(f[1].p[0] - p[0], f[1].p[1] - p[1], f[1].p[2] - p[2]) > R * 0.7) {
      f.unshift({ p: [p[0], p[1], p[2]], t: 0, v });
      if (f.length > PTS) f.pop();
    } else Object.assign(f[0], { p: [p[0], p[1], p[2]], t: 0, v });
  }
  desenha(bolas, cam, R) {
    let n = 0,
      k = 0,
      b = 0;
    for (const e of bolas) {
      const f = e.fita;
      if (!e.trail || !f || f.length < 2 || b++ >= BOLAS) continue;
      const n0 = n;
      for (let i = 0; i < f.length; i++) {
        const q = f[i],
          r = f[Math.min(i + 1, f.length - 1)],
          h = f[Math.max(i - 1, 0)],
          u = Math.max(q.t / VIDA, i / PTS),
          fo = Math.min(1, (q.v - 0.7) / 5);
        P.fromArray(q.p);
        A.set(h.p[0] - r.p[0], h.p[1] - r.p[1], h.p[2] - r.p[2]);
        B.copy(cam).sub(P);
        A.cross(B)
          .normalize()
          .multiplyScalar(R * (0.92 - 0.8 * u) * (0.65 + 0.35 * fo));
        const x = u * (e.trail.length - 1),
          a = Math.floor(x);
        C.copy(e.trail[a]).lerp(e.trail[Math.min(a + 1, e.trail.length - 1)], x - a);
        const al = (1 - u) ** 1.4 * (0.35 + 0.5 * fo) * (e.tag ? 0.6 : 1);
        this.pos.setXYZ(n, P.x + A.x, P.y + A.y, P.z + A.z);
        this.cor.setXYZW(n++, C.r, C.g, C.b, 0);
        this.pos.setXYZ(n, P.x, P.y, P.z);
        this.cor.setXYZW(n++, C.r + (1 - C.r) * 0.35, C.g + (1 - C.g) * 0.35, C.b + (1 - C.b) * 0.35, al);
        this.pos.setXYZ(n, P.x - A.x, P.y - A.y, P.z - A.z);
        this.cor.setXYZW(n++, C.r, C.g, C.b, 0);
        if (i) {
          const c = n0 + i * 3;
          for (const j of [c - 3, c - 2, c, c, c - 2, c + 1, c - 2, c - 1, c + 1, c + 1, c - 1, c + 2]) this.idx.array[k++] = j;
        }
      }
    }
    this.g.setDrawRange(0, k);
    this.m.visible = k > 0;
    if (k) this.pos.needsUpdate = this.cor.needsUpdate = this.idx.needsUpdate = true;
  }
}

// ---------- sombra de contato (manchas macias coladas no chão) ----------
export const matMancha = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    // instanceColor.r = força
    vertexShader:
      'varying vec2 u;varying float f;void main(){u=uv*2.-1.;f=instanceColor.r;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 u;varying float f;void main(){float r=max(0.,1.-dot(u,u));gl_FragColor=vec4(.02,.03,.06,f*r*r*(3.-2.*r));\n#include <colorspace_fragment>\n}',
  });
export const manchas = n => {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), matMancha(), n);
  m.setColorAt(0, C.set(0));
  m.count = 0;
  m.renderOrder = 1;
  return m;
};
export class Contato {
  constructor(cena, n) {
    this.m = manchas(n);
    this.m.frustumCulled = false;
    this.n = n;
    cena.add(this.m);
  }
  // chamado por bola; a primeira depois de um quadro desenhado limpa as sombras anteriores
  abre() {
    if (this.pronto) this.m.count = 0;
    this.pronto = false;
  }
  // p: ponto no chão; nrm: normal; h: altura do objeto acima dele
  poe(p, nrm, h, raio, forca) {
    if (this.m.count >= this.n) return;
    const s = raio * (1.45 + Math.min(1.6, h * 0.55));
    Q.setFromUnitVectors(UP, nrm);
    this.m.setMatrixAt(this.m.count, M4.compose(P.copy(p).addScaledVector(nrm, 0.006), Q, S.set(s, 1, s)));
    C.r = forca / (1 + h * 1.6);
    this.m.setColorAt(this.m.count++, C);
  }
  termina() {
    this.pronto = true;
    this.m.visible = this.m.count > 0;
    if (this.m.count) this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true;
  }
}

// ---------- marcas deixadas na areia ----------
export class Marcas {
  constructor(cena) {
    this.m = manchas(90);
    this.m.frustumCulled = false;
    this.i = 0;
    cena.add(this.m);
  }
  limpa() {
    this.m.count = this.i = 0;
    this.u = null;
  }
  poe(p, v, R) {
    if (this.u && Math.hypot(p[0] - this.u[0], p[2] - this.u[2]) < R * 0.55) return;
    this.u = [...p];
    const k = this.i++ % 90;
    Q.setFromAxisAngle(UP, Math.atan2(v[0], v[2]));
    this.m.setMatrixAt(k, M4.compose(P.set(p[0], p[1] + 0.02, p[2]), Q, S.set(R * 0.62, 1, R * 0.85)));
    C.r = 0.3;
    this.m.setColorAt(k, C);
    this.m.count = Math.min(90, this.i);
    this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true;
  }
}
