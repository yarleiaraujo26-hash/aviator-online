// Onde a câmera pode passar: cenário (árvores, torres, barcos) em células, mais relevo e pista. Montado uma vez por buraco.
import * as THREE from 'three';

const S = 0.75,
  MG = 14,
  bb = new THREE.Box3(),
  M = new THREE.Matrix4(),
  va = new THREE.Vector3(),
  vb = new THREE.Vector3(),
  vc = new THREE.Vector3(),
  c0 = new THREE.Vector3(),
  c1 = new THREE.Vector3();

export class Espaco {
  constructor(stage) {
    this.s = stage;
  }
  monta() {
    const s = this.s,
      c = s.course;
    if (this.mundo === s.world) return this;
    this.mundo = s.world;
    const u = c.bounds,
      ys = c.guide.map(p => p[1]);
    this.o = [u.x0 - MG, Math.min(s.landY, c.killY) - 1, u.z0 - MG];
    this.n = [u.x1 - u.x0 + MG * 2, Math.max(0, ...ys) + 16 - this.o[1], u.z1 - u.z0 + MG * 2].map(v => Math.ceil(v / S));
    const t = this.n[0] * this.n[1] * this.n[2];
    if (!this.g || this.g.length < t) this.g = new Uint8Array(t);
    else this.g.fill(0);
    s.enxuga?.inteiro();
    s.world.updateMatrixWorld(true);
    s.world.traverseVisible(o => {
      if (!o.isMesh || o.isSkinnedMesh || o.userData.pista) return; // lotes (enxuga.js): as peças de origem continuam na cena
      const g = o.geometry,
        m = [].concat(o.material)[0];
      if (m.isShaderMaterial || g.isInstancedBufferGeometry || m.transparent) return;
      if (!g.boundingBox) g.computeBoundingBox();
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, M);
          bb.copy(g.boundingBox).applyMatrix4(M.premultiply(o.matrixWorld));
          if (bb.max.y - bb.min.y > 0.8) this._caixa(bb);
        }
        return;
      }
      bb.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
      // chão, mar e serra do horizonte ficam de fora; enfeite rente ao piso também
      if (bb.max.x - bb.min.x > 130 || bb.max.y - bb.min.y < 0.5) return;
      this._malha(g, o.matrixWorld);
    });
    return this;
  }
  _poe(x, y, z) {
    const a = Math.floor((x - this.o[0]) / S),
      b = Math.floor((y - this.o[1]) / S),
      c = Math.floor((z - this.o[2]) / S),
      n = this.n;
    if (a >= 0 && b >= 0 && c >= 0 && a < n[0] && b < n[1] && c < n[2]) this.g[(b * n[2] + c) * n[0] + a] = 1;
  }
  // árvore ou pedra: cilindro dentro da caixa
  _caixa(b) {
    const x = (b.min.x + b.max.x) / 2,
      z = (b.min.z + b.max.z) / 2,
      rx = (b.max.x - b.min.x) / 2,
      rz = (b.max.z - b.min.z) / 2;
    this._poe(x, (b.min.y + b.max.y) / 2, z);
    for (let y = b.min.y; ; y += S) {
      const h = Math.min(y, b.max.y);
      for (let i = -rx; i <= rx + 1e-3; i += Math.min(S, rx || 1))
        for (let j = -rz; j <= rz + 1e-3; j += Math.min(S, rz || 1)) if ((i / rx) ** 2 + (j / rz) ** 2 <= 1.05) this._poe(x + i, h, z + j);
      if (y >= b.max.y) break;
    }
  }
  _malha(g, mw) {
    const p = g.attributes.position,
      q = g.index,
      n = q ? q.count : p.count;
    for (let i = 0; i < n; i += 3) {
      va.fromBufferAttribute(p, q ? q.getX(i) : i).applyMatrix4(mw);
      vb.fromBufferAttribute(p, q ? q.getX(i + 1) : i + 1).applyMatrix4(mw);
      vc.fromBufferAttribute(p, q ? q.getX(i + 2) : i + 2).applyMatrix4(mw);
      const k = Math.min(60, Math.ceil(Math.max(va.distanceTo(vb), va.distanceTo(vc), vb.distanceTo(vc)) / (S * 0.8)));
      for (let a = 0; a <= k; a++) {
        c0.lerpVectors(va, vb, a / k);
        c1.lerpVectors(va, vc, a / k);
        const m = Math.max(1, a);
        for (let b = 0; b <= a; b++)
          this._poe(c0.x + ((c1.x - c0.x) * b) / m, c0.y + ((c1.y - c0.y) * b) / m, c0.z + ((c1.z - c0.z) * b) / m);
      }
    }
  }
  cheio(x, y, z) {
    const n = this.n,
      a = Math.floor((x - this.o[0]) / S),
      b = Math.floor((y - this.o[1]) / S),
      c = Math.floor((z - this.o[2]) / S);
    return a >= 0 && b >= 0 && c >= 0 && a < n[0] && b < n[1] && c < n[2] && this.g[(b * n[2] + c) * n[0] + a] === 1;
  }
  // cabe uma câmera aqui?
  cabe(x, y, z) {
    const h = this.s.chao;
    if (h && y < h(x, z) + 0.7) return false;
    if (!h && y < -6) return false;
    for (let i = 0; i < 7; i++) {
      const d = i & 1 ? 0.55 : -0.55,
        e = i >> 1;
      if (i === 6 ? this.cheio(x, y, z) : this.cheio(x + (e === 0 ? d : 0), y + (e === 1 ? d : 0), z + (e === 2 ? d : 0))) return false;
    }
    for (const f of this.s.camera._pisos(x, z)) if (Math.abs(f - y) < 0.6) return false;
    return true;
  }
  // o cenário deixa ver de a até b? ignora o último trecho, perto do que se olha
  ve(ax, ay, az, bx, by, bz, perto = 1) {
    const L = Math.hypot(bx - ax, by - ay, bz - az),
      h = this.s.chao;
    for (let s = 0; s < L - perto; s += 0.4) {
      const k = s / L,
        x = ax + (bx - ax) * k,
        y = ay + (by - ay) * k,
        z = az + (bz - az) * k;
      if (this.cheio(x, y, z) || (h && s % 1.2 < 0.4 && y < h(x, z))) return false;
    }
    return true;
  }
}
