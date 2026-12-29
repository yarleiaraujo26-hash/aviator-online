// Reações das bolas: tacada, batida, queda, areia, gelo, água, copo e o humor dos adversários.
// Só mexe no desenho, depois que a física já posicionou tudo. Um estado por bola, criado no começo do buraco.
import * as THREE from 'three';
import { BALL_R as R, CUP_R } from './course.js';
import { G } from './physics.js';
import { calmo } from './camera.js';
import { P } from './meta.js';
import { festa } from './visual/festas.js';

const lim = (v, a, b) => Math.max(a, Math.min(b, v)),
  liso = u => ((u = lim(u, 0, 1)), u * u * (3 - 2 * u)),
  D = new THREE.Matrix4(),
  V = new THREE.Vector3(),
  q3 = [0, 0, 0],
  d3 = [0, 0, 0];
const PISO = { sand: 'areia', ice: 'neve', wood: 'poeira', belt: 'agua' };
// grau da comemoração: 0 embocou, 1 par, 2 abaixo do par, 3 de primeira, 4 de primeira pelo atalho
const GRAU = [
  { gira: 0.12, voltas: 0.15, confete: 0.3, dur: 0.8 },
  { gira: 0.26, voltas: 0.45, confete: 0.6, dur: 1.1 },
  { gira: 0.42, voltas: 0.9, confete: 1.1, dur: 1.5 },
  { gira: 0.62, voltas: 1.5, confete: 1.5, dur: 1.9 },
  { gira: 0.72, voltas: 1.9, confete: 1.5, dur: 2 },
];
export const giraCopo = grau => (calmo() ? 0 : GRAU[grau].gira);

export class Anima {
  // o: { cores(): cores do taco, ocupado(): o jogador está mirando }
  constructor(stage, espaco, o) {
    Object.assign(this, { s: stage, e: espaco, o });
    this.b = new Map();
    this.festa = null;
    this._taco();
  }
  buraco(m) {
    this.m = m;
    this.b.clear();
    for (const p of m.players)
      this.b.set(p.id, {
        v: [0, 0, 0], // velocidade no quadro anterior
        n: [0, 1, 0], // eixo do amasso
        am: 0,
        at: 9,
        piso: null,
        hum: null, // 'pula', 'nega', 'sai'
        ht: 0,
        cai: -1,
        c0: [0, 0, 0],
        cv: [0, 0, 0],
        bateu: false,
        volta: 9,
        copo: null,
      });
    this.festa = null;
    this.taco.visible = false;
    this.aneis = this.fk = this.bat = 0;
    this.s.camera.filme.k = 0;
  }

  // ---------- taco ----------
  _taco() {
    const g = (this.taco = new THREE.Group()),
      h = (this.haste = new THREE.Group()),
      std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, transparent: true, ...o });
    this.mt = [std(0xffffff), std(0xffffff), std(0xdfe5ec, { metalness: 0.3, roughness: 0.3 })];
    const cabo = new THREE.CylinderGeometry(0.022, 0.016, 1.12, 10).translate(0, 0.56, 0),
      punho = new THREE.CylinderGeometry(0.036, 0.03, 0.36, 10).translate(0, 1.2, 0),
      poe = (geo, m, x = 0, y = 0, z = 0) => {
        const o = new THREE.Mesh(geo, m);
        o.position.set(x, y, z);
        o.castShadow = true;
        return o;
      },
      vara = new THREE.Group();
    vara.add(poe(cabo, this.mt[2]), poe(punho, this.mt[1]));
    vara.rotation.z = 0.24; // de lado, como quem segura
    vara.position.set(-0.12, 0.05, 0);
    h.add(
      poe(new THREE.BoxGeometry(0.44, 0.17, 0.13), this.mt[0], 0, 0.02),
      poe(new THREE.BoxGeometry(0.1, 0.175, 0.135), this.mt[1], 0, 0.02),
      vara,
    );
    h.position.y = -1.2;
    const eixo = (this.eixo = new THREE.Group());
    eixo.position.y = 1.2;
    eixo.add(h);
    g.add(eixo);
    g.visible = false;
    this.s.scene.add(g);
  }
  tacada(p, pow) {
    const s = this.s,
      b = p.ball,
      a = this.b.get(p.id),
      e = s.balls.get(p.id),
      v = b.v,
      n = Math.hypot(v[0], v[2]) || 1,
      eu = !!p.me;
    if (!a || !e) return;
    d3[0] = v[0] / n;
    d3[1] = 0;
    d3[2] = v[2] / n;
    this._amassa(a, d3, 0.1 + 0.3 * pow);
    a.hum = null;
    a.volta = 9;
    q3[0] = b.p[0] - d3[0] * R;
    q3[1] = b.p[1] - R;
    q3[2] = b.p[2] - d3[2] * R;
    const f = eu ? 0.12 + pow * pow * 0.9 : 0.1 + pow * 0.2;
    d3[0] *= pow * 1.6;
    d3[1] = pow * 0.6;
    d3[2] *= pow * 1.6;
    s.efeito(PISO[e.piso] || 'piso', q3, { forca: f, dir: d3 });
    if (!eu) return;
    if (pow > 0.35) s.ripple(q3, 0xffffff, 0.5 + pow * 0.9);
    if (pow > 0.8) s.cs.shake = Math.max(s.cs.shake, (pow - 0.6) * 0.9);
    const c = this.o.cores();
    this.mt[0].color.set(c[0]);
    this.mt[1].color.set(c[1]);
    this.taco.position.set(b.p[0], b.p[1] - R * 0.6, b.p[2]);
    this.taco.rotation.y = -Math.atan2(v[0], -v[2]);
    this.tt = 0;
    this.tp = pow;
    this.taco.visible = true;
    this._balanca(0);
  }
  _balanca(dt) {
    const t = (this.tt += dt),
      p = this.tp;
    if (t > 0.36) {
      this.taco.visible = false;
      return;
    }
    // encosta na bola já no primeiro quadro: a física não espera pelo taco
    const vai = 1 - (1 - lim(t / 0.2, 0, 1)) ** 3;
    this.eixo.rotation.x = calmo() ? 0.1 : -0.12 + (0.3 + 0.8 * p) * vai;
    this.haste.position.z = R + 0.065;
    const o = 1 - liso((t - 0.2) / 0.15);
    for (const m of this.mt) m.opacity = o;
  }

  // ---------- batidas ----------
  _amassa(a, n, k) {
    a.n[0] = n[0];
    a.n[1] = n[1];
    a.n[2] = n[2];
    a.am = k;
    a.at = 0;
  }
  // o que a bola tocou: aparência do corpo encostado nela ou null para mureta
  _corpo(b) {
    for (const w of this.m.world.b) {
      const c = w.cur.p,
        k = w.b;
      if (Math.hypot(b.p[0] - c[0], b.p[1] - c[1], b.p[2] - c[2]) > w.rad + R + 0.1) continue;
      const M = w.cur.m,
        x = b.p[0] - c[0],
        y = b.p[1] - c[1],
        z = b.p[2] - c[2],
        l = Math.abs(M[0] * x + M[3] * y + M[6] * z),
        u = Math.abs(M[1] * x + M[4] * y + M[7] * z),
        f = Math.abs(M[2] * x + M[5] * y + M[8] * z);
      if (
        k.kind === 'box'
          ? l < k.half[0] + R * 1.4 && u < k.half[1] + R * 1.4 && f < k.half[2] + R * 1.4
          : Math.hypot(l, f) < k.r + R * 1.4 && u < k.hh + R * 1.4
      )
        return k.look || 'peca';
    }
    return null;
  }
  // eventos da física; quem chama já tocou o som
  evento(p, ev, v) {
    const s = this.s,
      b = p.ball,
      a = this.b.get(p.id),
      eu = !!p.me;
    if (!a) return;
    if (ev === 'wall' || ev === 'bumper') {
      let x = b.v[0] - a.v[0],
        z = b.v[2] - a.v[2];
      const l = Math.hypot(x, z) || 1,
        k = lim(v / 12, 0, 1);
      d3[0] = x /= l;
      d3[1] = 0;
      d3[2] = z /= l;
      this._amassa(a, d3, 0.06 + 0.32 * k);
      if (v < 1.4) return;
      q3[0] = b.p[0] - x * R;
      q3[1] = b.p[1];
      q3[2] = b.p[2] - z * R;
      const c = ev === 'bumper' ? 'bumper' : this._corpo(b),
        metal = c === 'metal' || c === 'hammer' || c === 'bumper' || c === 'blade',
        pedra = c === 'stone';
      d3[0] = x * v * 0.16;
      d3[1] = 0.3 + k;
      d3[2] = z * v * 0.16;
      const f = (eu ? 1 : 0.45) * (0.25 + 1.15 * k);
      s.efeito(metal || v > 9 ? 'faisca' : pedra ? 'poeira' : 'lasca', q3, { forca: f, dir: d3 });
      if (eu && k > 0.45) {
        s.efeitos.macias(q3, 1, CLARAO, { v: 0, up: 0, s: 0.28 + k * 0.4, life: 0.16, a: 0.8, soma: 1, g: 0 });
        s.cs.shake = Math.max(s.cs.shake, (k - 0.4) * 0.75);
      }
    } else if (ev === 'land') {
      this._amassa(a, CIMA, lim(v / 16, 0.05, 0.34));
      if (v > 5.5) {
        q3[0] = b.p[0];
        q3[1] = b.p[1] - R;
        q3[2] = b.p[2];
        s.ripple(q3, 0xffffff, lim(v / 9, 0.5, 1.3));
        if (eu) s.cs.shake = Math.max(s.cs.shake, lim((v - 5) / 14, 0, 0.35));
      }
    } else if (ev === 'spring') this._amassa(a, CIMA, 0.4);
    else if (ev === 'oob') {
      a.cai = 0;
      a.bateu = false;
      for (let j = 0; j < 3; j++) {
        a.c0[j] = b.p[j];
        a.cv[j] = b.v[j];
      }
    } else if (ev === 'stop' && !eu && !p.done) {
      const c = this.m.course.cup,
        d = Math.hypot(b.p[0] - c[0], b.p[2] - c[2]);
      if (d < 0.8) this._humor(a, 'nega');
      else if (d < 2.4 && p.strokes < 3) this._humor(a, 'pula');
    }
  }
  _humor(a, h) {
    a.hum = h;
    a.ht = 0;
  }
  // segundos até a bola que saiu da pista tocar a água lá embaixo
  queda(b) {
    if (!this.s.mar) return 0;
    const h = Math.max(0, b.p[1] - this.s.landY);
    return (b.v[1] + Math.sqrt(b.v[1] ** 2 + 2 * G * h)) / G;
  }
  respawn(p) {
    const a = this.b.get(p.id);
    if (!a) return;
    a.cai = -1;
    a.volta = 0;
    a.piso = null;
    q3[0] = p.ball.p[0];
    q3[1] = p.ball.p[1] - R;
    q3[2] = p.ball.p[2];
    this.s.ripple(q3, p.me ? 0xffffff : p.color, 0.8);
    if (p.bot) this._humor(a, 'nega');
  }

  // ---------- copo ----------
  // A bola já está dentro para a física; no desenho ela ainda gira na borda antes de cair.
  copo(p, grau, replay = false) {
    const a = this.b.get(p.id),
      b = p.ball,
      c = this.m.course.cup;
    if (!a) return;
    const g = GRAU[p.me ? grau : 0],
      x = b.p[0] - c[0],
      z = b.p[2] - c[2];
    a.copo = {
      t: 0,
      gira: calmo() ? 0 : g.gira * (replay ? 0.6 : 1),
      voltas: g.voltas * (replay ? 0.6 : 1),
      a: Math.atan2(z, x),
      s: x * a.v[2] - z * a.v[0] < 0 ? -1 : 1,
      r: Math.hypot(x, z),
      caiu: false,
      grau,
      replay,
    };
    a.am = 0;
    a.hum = null;
    if (p.me && !replay) this.festa = { t: 0, dur: calmo() ? 0.9 : g.dur, grau, dir: null, tiros: 0 };
  }
  _confete(forca, cores) {
    const c = this.m.course.cup;
    q3[0] = c[0];
    q3[1] = c[1] + 0.3;
    q3[2] = c[2];
    this.s.efeito('confete', q3, cores ? { forca, cores } : { forca });
  }
  _caiu(p, k) {
    const s = this.s,
      c = this.m.course.cup;
    if (!p.me) {
      s.ripple(c, p.color, 1.1);
      const a = this.b.get(p.id);
      if (!this.o.ocupado() && !calmo()) this._humor(a, 'sai');
      return;
    }
    const g = GRAU[k.grau];
    s.ripple(c, 0xffd23f, 1.2 + k.grau * 0.35);
    // a embocada escolhida no Vestiário aparece inteira; o confete comum cresce com o grau
    if (P.festa === 'confete') this._confete(g.confete);
    else {
      festa(s, P.festa, [c[0], c[1] + 0.3, c[2]]);
      if (k.grau >= 3) this._confete(0.5);
    }
    this.aneis = k.replay || calmo() ? 0 : k.grau >= 2 ? k.grau - 1 : 0;
    this.at = 0;
    if (k.grau >= 2) {
      q3[0] = c[0];
      q3[1] = c[1] + 0.2;
      q3[2] = c[2];
      s.efeito('brilho', q3, { forca: k.grau, cores: OURO });
    }
    this.bat = 1 + k.grau * 0.5;
  }
  _copo(p, a, e, dt) {
    const k = a.copo,
      c = this.m.course.cup,
      o = e.o;
    k.t += dt;
    const g = k.gira,
      u = g ? Math.min(1, k.t / g) : 1;
    if (u >= 1 && !k.caiu) {
      k.caiu = true;
      this._caiu(p, k);
    }
    const q = k.t - g,
      // sobe até a borda, desce em espiral
      borda = Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.7,
      ang = k.a + k.s * k.voltas * Math.PI * 2 * (1 - (1 - u) ** 1.6),
      r = CUP_R - R + (R * 0.62 * borda || 0) - Math.max(0, u - 0.7) * 0.1,
      y = q > 0 ? Math.max(c[1] - 0.5 + R, c[1] - R * 0.5 - 7 * q * q) : c[1] - R * 0.5 + R * 1.1 * borda;
    const raio = u < 0.2 ? k.r + (r - k.r) * (u / 0.2) : r;
    o.position.set(c[0] + Math.cos(ang) * raio, y, c[2] + Math.sin(ang) * raio);
    o.visible = p.me || q < 0.3;
    if (e.o.material.opacity < 0.82 && e.tag) e.o.material.opacity = 0.82;
    if (u < 1) {
      V.set(-Math.sin(ang), 0, Math.cos(ang)).multiplyScalar(k.s);
      o.rotateOnWorldAxis(V.set(V.z, 0, -V.x), 22 * dt);
    }
    if (q > 0.9 && !this.festa) {
      a.copo = null;
      if (!p.me) o.visible = false;
    }
  }

  // ---------- um quadro ----------
  // depois de Stage.moveBall de cada bola
  bola(p, dt) {
    const a = this.b.get(p.id),
      e = this.s.balls.get(p.id),
      b = p.ball;
    if (!a || !e) return;
    const o = e.o;
    if (a.copo) this._copo(p, a, e, dt);
    else if (b.oob && a.cai >= 0) this._cai(p, a, e, dt);
    else if (e.piso !== a.piso) {
      // entrou em outro piso
      const v = Math.hypot(b.v[0], b.v[2]),
        r = e.piso === 'sand' ? 'areia' : e.piso === 'ice' ? 'neve' : e.piso === 'belt' ? 'agua' : null;
      if (r && a.piso && b.ground && v > 1.2) {
        q3[0] = b.p[0];
        q3[1] = b.p[1] - R;
        q3[2] = b.p[2];
        d3[0] = b.v[0] * 0.3;
        d3[1] = v * (r === 'neve' ? 0.05 : 0.14);
        d3[2] = b.v[2] * 0.3;
        this.s.efeito(r, q3, { forca: (p.me ? 1 : 0.4) * lim(v / 9, 0.15, 1.1), dir: d3 });
        if (r === 'areia') {
          d3[0] = b.v[0] / v;
          d3[1] = 0;
          d3[2] = b.v[2] / v;
          this._amassa(a, d3, lim(v / 40, 0.05, 0.2));
        }
      }
      a.piso = e.piso;
    }
    let esc = 1;
    if (a.volta < 0.32) {
      a.volta += dt;
      const u = Math.min(1, a.volta / 0.32);
      esc = calmo() ? 1 : 0.35 + 0.65 * (1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2);
      if (!calmo()) o.position.y += 0.4 * (1 - u) * (1 - u);
    }
    if (a.hum) esc *= this._reage(p, a, e, dt);
    // amasso: mola curta em torno do eixo da batida
    a.at += dt;
    const k = a.am * Math.exp(-a.at * 13) * Math.cos(a.at * 42);
    if (Math.abs(k) > 0.008 && o.visible && !calmo()) {
      const n = a.n,
        x = 1 - k,
        y = 1 + k * 0.45,
        f = x - y,
        m = D.elements;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m[j * 4 + i] = ((i === j ? y : 0) + f * n[i] * n[j]) * esc;
      o.matrixAutoUpdate = false;
      o.matrix.makeRotationFromQuaternion(o.quaternion).premultiply(D);
      // continua encostada em quem a amassou
      const d = Math.max(0, k) * R;
      o.matrix.setPosition(o.position.x - n[0] * d, o.position.y - n[1] * d, o.position.z - n[2] * d);
      o.matrixWorldNeedsUpdate = true;
    } else {
      o.matrixAutoUpdate = true;
      o.scale.setScalar(esc);
    }
    for (let j = 0; j < 3; j++) a.v[j] = b.v[j];
  }
  _cai(p, a, e, dt) {
    const s = this.s,
      o = e.o,
      t = (a.cai += dt);
    if (s.mar) {
      const y = a.c0[1] + a.cv[1] * t - (G * t * t) / 2;
      o.position.set(a.c0[0] + a.cv[0] * t * 0.8, Math.max(y, s.landY - 1), a.c0[2] + a.cv[2] * t * 0.8);
      if (y < s.landY && !a.bateu) {
        a.bateu = true;
        q3[0] = o.position.x;
        q3[1] = s.landY + 0.05;
        q3[2] = o.position.z;
        s.efeito('agua', q3, { forca: p.me ? 1.8 : 0.7 });
        s.ripple(q3, 0xffffff, 1.6);
        if (p.me) {
          s.ripple(q3, 0xbfeaff, 2.6);
          s.cs.shake = Math.max(s.cs.shake, 0.3);
        }
      }
      if (a.bateu) o.visible = false;
    } else {
      // afunda no chão do mundo
      o.position.y -= t * 0.35;
      const k = 1 - liso((t - 0.15) / 0.35);
      o.scale.setScalar(Math.max(0.01, k));
      o.visible = k > 0.02;
    }
    if (e.tag) e.tag.visible = o.visible;
  }
  _reage(p, a, e, dt) {
    const o = e.o,
      t = (a.ht += dt),
      fim = a.hum === 'nega' ? 0.55 : a.hum === 'sai' ? 0.75 : 0.62;
    // enquanto o jogador mira, ninguém se mexe
    if (t >= fim || calmo() || this.o.ocupado()) {
      a.hum = null;
      return 1;
    }
    if (a.hum === 'pula') o.position.y += Math.abs(Math.sin((t / fim) * Math.PI * 2)) * 0.26 * (1 - t / fim);
    else if (a.hum === 'nega') {
      // balança de um lado para o outro para quem está olhando
      V.set(1, 0, 0).applyQuaternion(this.s.cam.quaternion);
      const d = Math.sin(t * 34) * 0.07 * (1 - t / fim);
      o.position.x += V.x * d;
      o.position.z += V.z * d;
    } else {
      // quem embocou salta para fora do copo e some
      const c = this.m.course.cup,
        u = t / fim;
      o.visible = true;
      e.o.material.opacity = 0.82;
      o.position.set(c[0], c[1] - 0.1 + 3.6 * u * (1 - u) + u * 0.35, c[2]);
      o.rotateY(dt * 14);
      if (u > 0.55 && a.cor !== this.m.i) {
        a.cor = this.m.i;
        q3[0] = c[0];
        q3[1] = o.position.y;
        q3[2] = c[2];
        a.cores ||= [p.color, '#ffffff'];
        this.s.burst(q3, 7, a.cores, { v: 1.2, up: 1.6, s: 0.07, life: 0.5, g: 5 });
      }
      return 1 - liso((u - 0.6) / 0.4);
    }
    return 1;
  }
  quadro(dt) {
    if (this.taco.visible) this._balanca(dt);
    const s = this.s,
      fl = s.flag;
    if (this.bat > 0 && fl) {
      this.bat = Math.max(0, this.bat - dt * 1.5);
      const k = calmo() ? 0 : this.bat;
      fl.rotation.set(Math.sin(s.time.value * 21) * 0.09 * k, fl.rotation.y + k * dt * 5, Math.cos(s.time.value * 17) * 0.09 * k);
    }
    if (this.aneis > 0 && (this.at += dt) > 0.28) {
      this.at = 0;
      this.aneis--;
      s.ripple(this.m.course.cup, this.aneis & 1 ? 0xffffff : 0xffd23f, 2.4);
      this._confete(0.55);
    }
    const f = this.festa,
      c = s.camera.filme;
    if (!f) {
      if (this.fk > 0) c.k = liso((this.fk = Math.max(0, this.fk - dt / 0.3)));
      return;
    }
    f.t += dt;
    if (f.t >= f.dur) {
      this.festa = null;
      this.fk = c.k; // pulou no meio: a câmera ainda volta em curva
      return;
    }
    if (f.grau < 2 || calmo()) return;
    if (f.dir === null) this._lugar(f);
    if (f.dir === false) return;
    const u = f.t / f.dur,
      a = f.dir + 0.3 * u,
      r = 3.5 - 0.7 * liso(u),
      cup = this.m.course.cup;
    c.p.set(cup[0] + Math.sin(a) * r, cup[1] + 1.15 + 0.25 * u, cup[2] + Math.cos(a) * r);
    c.a.set(cup[0], cup[1] + 0.35 + 0.5 * liso(u * 1.5), cup[2]);
    c.bola = null;
    c.perto = 0.3;
    c.k = liso(f.t / 0.4) * (1 - liso((f.t - f.dur + 0.35) / 0.35));
  }
  // de onde filmar a comemoração: perto do olhar atual e com o copo à vista
  _lugar(f) {
    const cup = this.m.course.cup,
      cam = this.s.cam.position,
      y = Math.atan2(cam.x - cup[0], cam.z - cup[2]);
    f.dir = false;
    q3[0] = cup[0];
    q3[1] = cup[1] + 0.3;
    q3[2] = cup[2];
    this.e.monta();
    for (const d of LADOS) {
      V.set(cup[0] + Math.sin(y + d) * 3.3, cup[1] + 1.25, cup[2] + Math.cos(y + d) * 3.3);
      if (this.e.cabe(V.x, V.y, V.z) && this.e.ve(V.x, V.y, V.z, q3[0], q3[1], q3[2]) && !this.s.camera.tapada(q3, V)) {
        f.dir = y + d - 0.15;
        return;
      }
    }
  }
}
const CIMA = [0, 1, 0],
  CLARAO = [0xfff3c4],
  OURO = [0xffd23f, 0xffffff, 0xffe9a0],
  LADOS = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, 3.1];
