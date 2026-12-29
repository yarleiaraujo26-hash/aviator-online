// Pódio no mundo da partida: ilhota de grama acima da pista, com as bolas dos três primeiros.
import * as THREE from 'three';
import { calmo } from './camera.js';
import { esc } from './telas/base.js';

const lim = (v, a, b) => Math.max(a, Math.min(b, v)),
  mola = u => (u >= 1 ? 1 : 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2),
  // degraus: [x, altura, cor, clara]
  D = [
    [0, 1.15, 0xffc928, 0xffe48a],
    [-1.12, 0.78, 0xb9c8d8, 0xe6edf4],
    [1.12, 0.5, 0xd98a4e, 0xf0b084],
  ],
  RB = 0.34,
  p3 = [0, 0, 0];

export class Podio {
  // o: { som, layer, drop }
  constructor(stage, espaco, o) {
    Object.assign(this, { s: stage, e: espaco, o, on: false, cena: false });
  }
  comeca(m, fim) {
    const s = this.s,
      L = s.look,
      rk = m.ranking().slice(0, 3),
      g = (this.g = new THREE.Group()),
      std = (c, o) => s._std(c, { roughness: 0.7, ...o }),
      poe = (geo, mat, x, y, z, pai = g) => {
        const q = new THREE.Mesh(geo, mat);
        q.position.set(x, y, z);
        q.castShadow = q.receiveShadow = true;
        pai.add(q);
        return q;
      };
    const topo = this._lugar(m.course);
    g.position.copy(topo);
    g.rotation.y = -this.yaw;
    // ilhota nas cores do mundo
    poe(new THREE.CylinderGeometry(2.35, 2.35, 0.16, 48), std(L.g1), 0, -0.08, 0);
    poe(new THREE.TorusGeometry(2.35, 0.13, 10, 56).rotateX(Math.PI / 2), std(L.mureta.cor), 0, 0, 0);
    const rocha = new THREE.ConeGeometry(2.3, 2.6, 11, 4).rotateX(Math.PI),
      a = rocha.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const y = a.getY(i),
        k = 1 + 0.16 * Math.sin(a.getX(i) * 5 + y * 4) * Math.cos(a.getZ(i) * 4);
      if (y < 1.2) a.setXYZ(i, a.getX(i) * k, y, a.getZ(i) * k);
    }
    // facetada pela normal, e não pelo material: assim entra no mesmo lote do resto
    const facetas = rocha.toNonIndexed();
    facetas.computeVertexNormals();
    poe(facetas, std(L.skirt), 0, -1.42, 0);
    this.l = rk.map((p, i) => {
      const [x, h, c, c2] = D[i],
        q = new THREE.Group();
      q.position.set(rk.length === 2 ? (i ? 0.62 : -0.62) : x, -h, 0);
      g.add(q);
      poe(new THREE.BoxGeometry(1.08, h, 1), std(c), 0, h / 2, 0, q);
      poe(new THREE.BoxGeometry(1.14, 0.09, 1.06), std(c2), 0, h - 0.02, 0, q);
      const f = new THREE.Mesh(
        new THREE.PlaneGeometry(0.98, 0.49),
        new THREE.MeshBasicMaterial({ map: this._num(i + 1), transparent: true }),
      );
      f.position.set(0, h - 0.33, 0.505);
      q.add(f);
      const mat = s.balls.get(p.id)?.o.material.clone() || std(0xffffff);
      mat.opacity = 1;
      mat.transparent = false;
      const b = poe(new THREE.SphereGeometry(RB, 32, 24), mat, 0, h + RB, 0, q);
      b.visible = false;
      return { p, h, q, b, t0: calmo() ? 0 : [1.15, 0.65, 0.2][i] - (rk.length === 2 ? 0.4 : 0), foi: false };
    });
    s.world.add(g);
    s.enxuga?.junta(g);
    for (const e of s.balls.values()) {
      e.o.visible = false;
      if (e.tag) e.tag.visible = false;
      e.fita.length = 0;
    }
    Object.assign(this, { on: true, cena: true, t: 0, fim, dur: calmo() ? 1.4 : 3.2 });
    const html = this.l
      .map((d, i) => `<div data-i="${i}" class="${d.p.me ? 'me' : ''}" style="--pc:${d.p.color}">${esc(d.p.name)}</div>`)
      .join('');
    this.nomes = [...this.o.layer('podio', `<div class="podio">${html}</div>`).querySelectorAll('[data-i]')];
    this.o.drop('modal', 'big', 'hint', 'esp', 'seta', 'toast');
    document.getElementById('ui').classList.add('cine');
    this.quadro(0);
  }
  _num(n) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    g.font = '400 118px Lilita, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#14233f';
    g.fillText(n, 128, 70);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  // acima da pista, no ponto e no rumo com o caminho mais livre até a câmera
  _lugar(c) {
    const u = c.bounds,
      x = (u.x0 + u.x1) / 2,
      z = (u.z0 + u.z1) / 2,
      y0 = Math.max(0, ...c.guide.map(p => p[1])) + 3.4;
    this.e.monta();
    let m = null,
      nota = 1e9;
    for (const dy of [0, 2, 4, 6])
      for (const k of [0, 1, 2, 3, 4, 5]) {
        const yaw = this.s.camera.cs.yaw + k * 1.05,
          y = y0 + dy;
        let mal = 0;
        for (let i = -2; i <= 2; i++) {
          const a = yaw + i * 0.16;
          if (!this.e.cabe(x - Math.sin(a) * 6.6, y + 1.9, z + Math.cos(a) * 6.6)) mal += 2;
          for (const l of [-1.4, 0, 1.4])
            if (!this.e.ve(x - Math.sin(a) * 6.6, y + 1.9, z + Math.cos(a) * 6.6, x + Math.cos(yaw) * l, y + 0.9, z + Math.sin(yaw) * l, 0))
              mal++;
        }
        const n = mal * 3 + dy * 0.3 + k * 0.05;
        if (n < nota) {
          nota = n;
          m = new THREE.Vector3(x, y, z);
          this.yaw = yaw;
        }
      }
    return m;
  }
  pula() {
    if (this.on && this.t > 0.15) this.t = Math.max(this.t, this.dur);
  }
  // entrega o resultado já, sem esperar
  encerra() {
    if (!this.on) return;
    this.on = false;
    this.o.drop('podio');
    document.getElementById('ui').classList.remove('cine');
    this.fim();
  }
  zera() {
    this.encerra();
    this.cena = false;
  }
  quadro(dt) {
    if (!this.cena) return;
    const s = this.s,
      f = s.camera.filme,
      t = (this.t += dt),
      o = this.g.position,
      parado = calmo(),
      a = this.yaw + (parado ? 0 : 0.22 * Math.sin(Math.min(t, 40) * 0.3 - 0.4)),
      r = parado ? 6.2 : 5.6 + 1.1 * (1 - lim(t / 2.6, 0, 1)) ** 2;
    f.p.set(o.x - Math.sin(a) * r, o.y + 1.75, o.z + Math.cos(a) * r);
    f.a.set(o.x, o.y + 0.86, o.z);
    f.k = 1;
    f.perto = 0.3;
    f.bola = null;
    for (let i = 0; i < this.l.length; i++) {
      const d = this.l[i],
        u = parado ? 1 : lim((t - d.t0) / 0.42, 0, 1),
        v = parado ? 1 : lim((t - d.t0 - 0.2) / 0.4, 0, 1);
      d.q.position.y = -d.h * (1 - mola(u)) - (u < 0.02 ? 0.2 : 0);
      d.b.visible = v > 0;
      // cai do alto no degrau; depois o campeão pula de alegria
      const depois = Math.max(0, t - d.t0 - 0.6),
        h = i === 0 ? 0.3 : 0.1;
      d.b.position.y = d.h + RB + 1.5 * (1 - v * v) + (parado ? 0 : Math.abs(Math.sin(depois * 4.4 + i)) * h * (v >= 1 ? 1 : 0));
      d.b.rotation.y += dt * (i ? 0.7 : 1.6);
      if (!d.foi && t >= d.t0) {
        d.foi = true;
        this.nomes[i].classList.add('on');
        p3[0] = o.x + Math.cos(this.yaw) * d.q.position.x;
        p3[1] = o.y + 0.05;
        p3[2] = o.z + Math.sin(this.yaw) * d.q.position.x;
        s.efeito('poeira', p3, { forca: 0.7 });
        if (i) this.o.som('revela');
        else {
          this.o.som(d.p.me ? 'win' : 'holed');
          if (d.p.me) this.o.som('plateia', { k: 1, em: 0.4 });
          for (const l of parado ? [0] : [-1.7, 0, 1.7]) {
            p3[0] = o.x + Math.cos(this.yaw) * l;
            p3[1] = o.y + 0.5;
            p3[2] = o.z + Math.sin(this.yaw) * l;
            s.efeito('confete', p3, { forca: parado ? 0.3 : 0.9 });
          }
        }
      }
    }
    if (this.on && t >= this.dur) this.encerra();
  }
  // nomes seguem os degraus na tela; depois de posicionar a câmera
  depois() {
    if (!this.on) return;
    const o = this.g.position;
    for (let i = 0; i < this.l.length; i++) {
      const d = this.l[i],
        x = d.q.position.x;
      p3[0] = o.x + Math.cos(this.yaw) * x + -Math.sin(this.yaw) * 0.6;
      p3[1] = o.y + 0.0;
      p3[2] = o.z + Math.sin(this.yaw) * x + Math.cos(this.yaw) * 0.6;
      const q = this.s.project(p3);
      this.nomes[i].style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,0)`;
    }
  }
}
