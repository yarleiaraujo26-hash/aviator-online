// Mira: previsão da tacada (mesma física do jogo) e desenho da seta, do puxador, da linha-guia e dos marcadores.
import * as THREE from 'three';
import { BALL_R } from './course.js';
import { newBall, shoot, DT } from './physics.js';
import { calmo } from './camera.js';

const N = 90,
  PASSO = 0.24,
  R0 = 0.42, // raio da zona de cancelar
  RM = 1.55, // raio do puxador a 100%
  tmpM = new THREE.Matrix4(),
  c1 = new THREE.Color(),
  c2 = new THREE.Color();
const corForca = p => (p < 0.5 ? c1.set(0x4be08a).lerp(c2.set(0xffd23f), p * 2) : c1.set(0xffd23f).lerp(c2.set(0xff3b30), p * 2 - 1));

// Há algo na pista cuja posição ou força depende do instante da tacada?
const ritmado = c => c.bodies.some(b => b.move || b.on) || c.teles.some(q => q.mira) || [...c.winds, ...c.magnets].some(w => w.period);

// Simula a tacada até o alcance do taco. Guarda o estado: se não couber no tempo do quadro, continua no seguinte.
export class Previsao {
  constructor() {
    this.k = null;
    this.ms = 0;
  }
  // devolve { pts, bat: [[x,y,z]], fim: 'copo'|'para'|'fora'|null, onde }
  calcula(match, ang, pow, alcance, limite = 1.6) {
    const me = match.me,
      b0 = me.ball,
      t0 = performance.now(),
      movel = (this.movel = this.curso === match.course ? this.movel : ritmado(match.course));
    if (this.curso !== match.course) this.k = null;
    this.curso = match.course;
    const k = `${ang},${pow},${b0.p},${b0.p.sw},${b0.surf},${me.k},${alcance}`;
    let q = this.q;
    if (k !== this.k || !q || (movel && Math.abs(match.T - q.T) > 0.045)) {
      const b = newBall(b0.p);
      b.surf = b0.surf;
      shoot(b, ang, pow, me.k);
      this.k = k;
      q = this.q = {
        b,
        T: match.T,
        t: match.T,
        i: 0,
        L: 0,
        last: [...b.p],
        seg: 0,
        pts: [],
        bat: [],
        fim: null,
        onde: null,
        max: alcance,
        ok: false,
      };
    }
    while (!q.ok) {
      if (q.i % 16 === 15 && performance.now() - t0 > limite) break;
      const b = q.b;
      q.t += DT;
      match.sim.setTime(q.t);
      match.sim.step(b);
      if (b.holed || b.oob || b.rest) {
        q.fim = b.holed ? 'copo' : b.oob ? 'fora' : 'para';
        q.onde = b.holed ? match.course.cup : [...b.p];
        q.ok = true;
        break;
      }
      if (++q.i > 2400) q.ok = true;
      if (b.ev === 'teleOut' || b.ev === 'cannon') {
        q.last = [...b.p];
        q.seg++;
      }
      if (b.tele) continue;
      if ((b.ev === 'wall' || b.ev === 'bumper' || b.ev === 'lip') && b.hit > 0.5) {
        const u = q.bat.at(-1);
        if (!u || Math.hypot(u[0] - b.p[0], u[1] - b.p[1], u[2] - b.p[2]) > 0.35) q.bat.push([...b.p]);
      }
      const d = Math.hypot(b.p[0] - q.last[0], b.p[1] - q.last[1], b.p[2] - q.last[2]);
      if (d >= PASSO) {
        q.L += d;
        q.last = [...b.p];
        q.last.seg = q.seg;
        q.last.bat = q.bat.length;
        q.pts.push(q.last);
        if (q.L >= q.max || q.pts.length >= N) q.ok = true;
      }
    }
    this.ms = performance.now() - t0;
    return q;
  }
}

export class Mira {
  constructor(stage) {
    this.s = stage;
    this.calmo = calmo();
    const mat = (color, opacity = 0.95) =>
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, side: THREE.DoubleSide, forceSinglePass: true }),
      malha = (g, m, ordem) => {
        const o = new THREE.Mesh(g, m);
        o.renderOrder = ordem;
        return o;
      },
      deita = g => g.rotateX(-Math.PI / 2),
      anel = (a, b, n = 48) => deita(new THREE.RingGeometry(a, b, n));
    const g = (this.g = new THREE.Group()),
      sh = new THREE.Shape();
    sh.moveTo(-0.1, 0.32);
    for (const [x, y] of [
      [-0.1, 1],
      [-0.24, 1],
      [0, 1.42],
      [0.24, 1],
      [0.1, 1],
      [0.1, 0.32],
    ])
      sh.lineTo(x, y);
    this.seta = malha(deita(new THREE.ShapeGeometry(sh)), mat(0x4be08a), 7);
    this.anel = malha(anel(0.27, 0.34, 40), mat(0xffffff), 5);
    this.cone = malha(new THREE.BufferGeometry(), mat(0xffffff, 0.18), 4);
    // puxador: elástico atrás da bola, com o anel de 100%
    this.puxa = new THREE.Group();
    this.limite = malha(anel(RM - 0.035, RM + 0.035, 72), mat(0xffffff, 0.5), 5);
    this.fundo = malha(deita(new THREE.CircleGeometry(RM, 48)), mat(0x15264a, 0.16), 3);
    this.fita = malha(deita(new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0)), mat(0x4be08a, 0.85), 6);
    this.pino = malha(deita(new THREE.CircleGeometry(0.17, 24)), mat(0x4be08a), 8);
    this.aro = malha(anel(0.17, 0.225, 28), mat(0xffffff), 8);
    this.puxa.add(this.fundo, this.limite, this.fita, this.pino, this.aro);
    g.add(this.seta, this.cone, this.anel, this.puxa);
    this.pontos = new THREE.InstancedMesh(deita(new THREE.CircleGeometry(0.055, 12)), mat(0xffffff), N);
    this.bate = new THREE.InstancedMesh(anel(0.1, 0.16, 20), mat(0xffd23f), 24);
    for (const o of [this.pontos, this.bate]) {
      o.frustumCulled = false;
      o.renderOrder = 6;
    }
    const xis = new THREE.Group();
    for (const r of [1, -1]) xis.add(malha(deita(new THREE.PlaneGeometry(0.62, 0.13).rotateZ((r * Math.PI) / 4)), mat(0xff3b30), 8));
    const alvo = new THREE.Group();
    alvo.add(malha(anel(0.2, 0.25, 32), mat(0xffffff), 7), malha(deita(new THREE.CircleGeometry(0.2, 24)), mat(0xffffff, 0.35), 7));
    this.halo = malha(anel(0.88, 1, 40), mat(0xffffff, 0.45), 6);
    const copo = new THREE.Group();
    copo.add(malha(anel(0.36, 0.5, 40), mat(0x4be08a), 8));
    this.fins = { fora: xis, para: alvo, copo };
    stage.scene.add(g, this.pontos, this.bate, this.halo, xis, alvo, copo);
    this.esconde();
  }
  esconde() {
    this.g.visible = this.pontos.visible = this.bate.visible = this.halo.visible = false;
    for (const k in this.fins) this.fins[k].visible = false;
  }
  _base(p) {
    this.esconde();
    // a bola é desenhada por cima da seta e do puxador
    const b = this.s.mine?.o;
    if (b && b.renderOrder !== 10) {
      b.renderOrder = 10;
      b.material.transparent = true;
      b.material.needsUpdate = true;
    }
    this.g.visible = true;
    this.g.position.set(p[0], p[1] - BALL_R + 0.03, p[2]);
    // de longe (vista de cima) tudo cresce para continuar legível
    const e = Math.max(1, this.s.cam.position.distanceTo(this.g.position) / 13);
    this.g.scale.setScalar(e);
    this.raio = RM * e;
    return e;
  }
  // bola parada, esperando; dir: mostra para onde o teclado está virado
  pronta(p, on, dir = null) {
    if (!on) return this.esconde();
    this._base(p);
    this.cone.visible = this.puxa.visible = false;
    this.seta.visible = dir !== null;
    if (dir !== null) {
      this.seta.rotation.y = -dir;
      this.seta.scale.set(1, 1, 1);
      this.seta.material.color.set(0xffffff);
    }
    const s = this.calmo ? 1.05 : 1 + 0.12 * Math.sin(this.s.time.value * 5);
    this.anel.scale.set(s, 1, s);
    this.anel.material.opacity = 0.75;
  }
  // puxando mas ainda dentro da zona de cancelar; f = 0..1 dentro dela
  neutra(p, ang, f) {
    this._base(p);
    this.seta.visible = this.cone.visible = false;
    this.anel.scale.setScalar(1);
    this._puxador(ang, R0 * f, 0xffffff, 0);
  }
  _puxador(ang, r, cor, pw) {
    this.puxa.visible = true;
    this.puxa.rotation.y = -ang;
    this.fita.scale.set(0.16, 1, Math.max(0.001, r));
    for (const o of [this.pino, this.aro]) o.position.z = r;
    this.fita.material.color.set(cor);
    this.pino.material.color.set(cor);
    const cheio = pw >= 1;
    this.limite.material.color.set(cheio ? 0xff3b30 : 0xffffff);
    this.limite.material.opacity = cheio ? 1 : 0.5;
    this.limite.scale.setScalar(cheio && !this.calmo ? 1.02 + 0.02 * Math.sin(this.s.time.value * 14) : 1);
  }
  mostra(p, ang, pow, prev, spread) {
    const e = this._base(p),
      cor = corForca(pow);
    this.seta.visible = true;
    this.anel.scale.setScalar(1);
    this.seta.rotation.y = -ang;
    this.seta.scale.set(1 + pow * 0.5, 1, 0.7 + pow * 0.6);
    this.seta.material.color.copy(cor);
    this._puxador(ang, R0 + (RM - R0) * pow, cor, pow);
    this.cone.visible = spread > 0.004;
    if (this.cone.visible) {
      const L = 3.4,
        a = spread;
      this.cone.geometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute([0, 0, 0, Math.sin(-a) * L, 0, -Math.cos(a) * L, Math.sin(a) * L, 0, -Math.cos(a) * L], 3),
      );
      this.cone.rotation.y = -ang;
    }
    // os pontos escorrem no sentido da bola
    const u = this.calmo ? 0 : (this.s.time.value * 2.2) % 1,
      P = prev.pts;
    let n = 0;
    for (let i = 0; i < P.length && n < N; i++) {
      const a = P[i],
        b = P[i + 1];
      if (!b && u > 0.5) break;
      const f = b && b.seg === a.seg ? u : 0,
        // cada rebatida e o fim do alcance deixam a linha mais fina
        s = Math.min(e, 2.2) * Math.max(0.45, 1 - 0.16 * a.bat) * (prev.fim ? 1 : Math.min(1, 0.35 + (P.length - i) * 0.13));
      tmpM
        .makeScale(s, 1, s)
        .setPosition(a[0] + (b ? b[0] - a[0] : 0) * f, a[1] + (b ? b[1] - a[1] : 0) * f - BALL_R + 0.035, a[2] + (b ? b[2] - a[2] : 0) * f);
      this.pontos.setMatrixAt(n++, tmpM);
    }
    this.pontos.count = n;
    this.pontos.visible = n > 0;
    this.pontos.instanceMatrix.needsUpdate = true;
    // no gelo, piso quase branco: tons escuros
    const [fora, copo, normal] = this.s.course.theme === 'gelo' ? [0xb3261e, 0x0b7a43, 0x1c3f7a] : [0xffb3ad, 0xb8ffd4, 0xffffff];
    this.pontos.material.color.set(prev.fim === 'fora' ? fora : prev.fim === 'copo' ? copo : normal);
    n = 0;
    for (const q of prev.bat.slice(0, 24))
      this.bate.setMatrixAt(n++, tmpM.makeScale(e, 1, e).setPosition(q[0], q[1] - BALL_R + 0.04, q[2]));
    this.bate.count = n;
    this.bate.visible = n > 0;
    this.bate.instanceMatrix.needsUpdate = true;
    if (prev.fim) {
      const o = this.fins[prev.fim],
        q = prev.onde,
        copo = prev.fim === 'copo';
      o.visible = true;
      o.position.set(q[0], copo ? q[1] + 0.03 : q[1] - BALL_R + 0.045, q[2]);
      o.scale.setScalar(e * (copo && !this.calmo ? 1.05 + 0.13 * Math.sin(this.s.time.value * 8) : 1));
      // incerteza do taco: quanto a bola pode desviar até lá
      const r = Math.hypot(q[0] - p[0], q[2] - p[2]) * spread;
      if (prev.fim === 'para' && r > 0.32) {
        this.halo.visible = true;
        this.halo.position.copy(o.position);
        this.halo.scale.set(r, 1, r);
      }
    }
  }
}
