import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { BALL_R, CUP_R, SURF } from './course.js';
import { pose } from './physics.js';
import { ajustaLuz } from './visual/luz.js';
import { canvasTex, semente as rng, mapaBordas, ruido } from './visual/texturas.js';
import * as MAT from './visual/materiais.js';
import { Efeitos, Fitas, Contato, Marcas } from './visual/efeitos.js';
import { Pos } from './visual/pos.js';
import { CENARIOS, LOOK } from './cenarios/index.js';
import { criaCtx, geo as GEO } from './cenarios/kit.js';
import { desenhaPecas } from './pecas.js';

export { LOOK };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  UP = V(0, 1, 0),
  tmpM = new THREE.Matrix4(),
  tmpQ = new THREE.Quaternion(),
  tmpS = V(1, 1, 1),
  tmpV = V(),
  tmpN = V(),
  tmpC = new THREE.Color(),
  ease = x => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));

// Bolas colecionáveis (desenho em projeção equiretangular)
export const BALLS = [
  { id: 'classica', name: 'Clássica', c: ['#ffffff'], rar: 0 },
  { id: 'sol', name: 'Sol', c: ['#ffd23f'], rar: 0 },
  { id: 'menta', name: 'Menta', c: ['#5fe0b5'], rar: 0 },
  { id: 'praia', name: 'Praia', c: ['#ff5a5f', '#ffffff', '#2f9fe8', '#ffffff', '#ffd23f', '#ffffff'], k: 'gomos', rar: 1 },
  { id: 'zebra', name: 'Zebra', c: ['#ffffff', '#20242c'], k: 'faixas', rar: 1 },
  { id: 'melancia', name: 'Melancia', c: ['#2f9a48', '#1c6b33'], k: 'gomos', rar: 1 },
  { id: 'galaxia', name: 'Galáxia', c: ['#2a1e63', '#ff7ad9', '#7fe3ff'], k: 'pontos', rar: 2 },
  { id: 'lava', name: 'Lava', c: ['#2b0f0c', '#ff6a1f', '#ffc83d'], k: 'veios', rar: 2 },
  { id: 'ouro', name: 'Ouro maciço', c: ['#ffc83d'], k: 'metal', rar: 3 },
];
export const TRAILS = [
  { id: 'nuvem', name: 'Nuvem', c: ['#ffffff'], rar: 0 },
  { id: 'brasa', name: 'Brasa', c: ['#ffd23f', '#ff5a1f'], rar: 1 },
  { id: 'gelo', name: 'Geada', c: ['#e8fbff', '#46b9ff'], rar: 1 },
  { id: 'neon', name: 'Neon', c: ['#5dff9b', '#19c8ff'], rar: 2 },
  { id: 'arco', name: 'Arco-íris', c: ['#ff4d6d', '#ffd23f', '#4be08a', '#46b9ff', '#a77bff'], rar: 3 },
];
const texCache = {};
export function ballTexture(id) {
  if (texCache[id]) return texCache[id];
  const b = BALLS.find(x => x.id === id) || BALLS[0],
    r = rng(77);
  return (texCache[id] = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = b.c[0];
    g.fillRect(0, 0, w, h);
    if (b.k === 'gomos') {
      const n = b.c.length === 2 ? 12 : b.c.length;
      for (let i = 0; i < n; i++) {
        g.fillStyle = b.c[i % b.c.length];
        g.fillRect((i * w) / n, 0, w / n + 1, h);
      }
    }
    if (b.k === 'faixas')
      for (let i = 0; i < 7; i++) {
        g.fillStyle = b.c[1];
        g.beginPath();
        g.moveTo(0, i * 20 - 4);
        for (let x = 0; x <= w; x += 8) g.lineTo(x, i * 20 - 4 + Math.sin((x / w) * Math.PI * 4 + i) * 6);
        for (let x = w; x >= 0; x -= 8) g.lineTo(x, i * 20 + 6 + Math.sin((x / w) * Math.PI * 4 + i) * 6);
        g.fill();
      }
    if (b.k === 'pontos')
      for (let i = 0; i < 130; i++) {
        g.fillStyle = b.c[1 + (i % 2)];
        g.globalAlpha = 0.3 + r() * 0.7;
        g.beginPath();
        g.arc(r() * w, r() * h, 0.6 + r() * 3, 0, 7);
        g.fill();
      }
    if (b.k === 'veios')
      for (let i = 0; i < 16; i++) {
        g.strokeStyle = b.c[1 + (i % 2)];
        g.lineWidth = 2 + r() * 4;
        g.beginPath();
        let x = r() * w,
          y = r() * h;
        g.moveTo(x, y);
        for (let k = 0; k < 5; k++) g.lineTo((x += (r() - 0.5) * 60), (y += (r() - 0.5) * 40));
        g.stroke();
      }
    g.globalAlpha = 1;
    if (b.k !== 'metal')
      for (let y = 0; y < 13; y++) {
        const q = Math.max(3, Math.round(26 * Math.sin(((y + 0.5) / 13) * Math.PI)));
        for (let x = 0; x < q; x++) {
          g.fillStyle = 'rgba(0,0,0,.10)';
          g.beginPath();
          g.ellipse(
            ((x + (y % 2) / 2) * w) / q,
            ((y + 0.5) * h) / 13,
            2.6 / Math.max(0.3, Math.sin(((y + 0.5) / 13) * Math.PI)),
            2.6,
            0,
            0,
            7,
          );
          g.fill();
        }
      }
  }));
}

export class Stage {
  // q: nível inicial. A suavização de bordas do canvas só pode ser escolhida aqui (no Leve fica desligada).
  constructor(canvas, q = 1) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: q > 0, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.r.toneMapping = THREE.NeutralToneMapping;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(48, 1, 0.1, 400);
    this.time = { value: 0 };
    this.cupU = { value: V(0, -99, 0) };
    this.sun = new THREE.DirectionalLight(0xffffff, 2.5);
    this.sun.castShadow = true;
    const s = this.sun.shadow;
    s.mapSize.set(2048, 2048);
    s.bias = -0.0003;
    s.normalBias = 0.025;
    s.radius = 1.6;
    Object.assign(s.camera, { near: 1, far: 80 });
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x88aa77, 1.6);
    this.scene.add(this.sun, this.sun.target, this.hemi);
    const cor = () => ({ value: new THREE.Color() });
    this.ceu = { a: cor(), m: cor(), b: cor(), chao: cor(), nuvem: cor(), quanto: { value: 0.5 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), MAT.ceu(this));
    this.sky.renderOrder = 5; // desenhado por último entre os opacos: só pinta onde sobrou céu
    this.look = LOOK.bosque;
    this.bordas = {};
    this.scene.add(this.sky);
    this.world = new THREE.Group();
    this.scene.add(this.world);
    this.cs = { yaw: 0, pitch: 0.62, dist: 7, tgt: V(), autoYaw: null, shake: 0 };
    this._fx();
    this._aim();
    this.balls = new Map();
    this.quality = q;
    this.ajuste = 1;
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  setQuality(q) {
    const muda = q !== this.quality || !this._pronto;
    this._pronto = true;
    this.quality = q;
    this.r.shadowMap.enabled = q > 0;
    const s = this.sun.shadow,
      n = q > 1 ? 4096 : 2048;
    if (s.mapSize.x !== n) {
      s.mapSize.set(n, n);
      s.map?.dispose();
      s.map = null;
    }
    this._hz = null;
    this.efeitos.escala = [0.5, 1, 1.3][q];
    if (q > 1) this.pos ||= new Pos();
    else {
      this.pos?.solta();
      this.pos = null;
    }
    const t = ruido(),
      an = [1, 3, 8][q];
    if (t.anisotropy !== an) {
      t.anisotropy = an;
      t.needsUpdate = true;
    }
    this.ajuste = 1;
    this.resize();
    // os materiais e o cenário dependem do nível
    if (muda && this.course) this.load(this.course);
  }
  // Chamado a cada quadro real com a duração dele: se a máquina não dá conta, baixa a resolução aos poucos.
  ritmo(dt) {
    if (dt > 0.25 || document.hidden) return;
    this._rm = (this._rm ?? 1 / 60) * 0.98 + dt * 0.02;
    this._rt = (this._rt || 0) + dt;
    if (this._rt < 4 || this._rm < 1 / 42 || this.ajuste <= 0.6) return;
    this._rt = 0;
    this.ajuste = Math.max(0.6, this.ajuste * 0.85);
    this.resize();
  }
  resize() {
    const w = innerWidth,
      h = innerHeight;
    const d = devicePixelRatio || 1;
    this.r.setPixelRatio((this.quality === 0 ? Math.min(d, 1) * 0.75 : Math.min(d, this.quality === 2 ? 2 : 1.5)) * this.ajuste);
    this.r.setSize(w, h, false);
    this.pos?.tamanho(...this.r.getDrawingBufferSize(new THREE.Vector2()).toArray());
    this.cam.aspect = w / h;
    this.cam.fov = w < h ? 62 : 48;
    this.cam.updateProjectionMatrix();
  }

  // ---------- materiais ----------
  _turf(c1, c2, o) {
    return MAT.relva(this, c1, c2, o);
  }
  // Material liso, já pela fábrica de visual/materiais.js. o: opções do three e reflexo (0 a 1)
  _std(c, o) {
    return MAT.padrao(this, { color: c, side: THREE.DoubleSide, ...o });
  }
  _water(c, o) {
    return MAT.agua(this, c, { fundo: this.look.fundo, ...o });
  }
  _hazard() {
    return (this._hz ||= MAT.padrao(this, {
      map: canvasTex(128, 128, (g, w) => {
        g.fillStyle = '#ffc928';
        g.fillRect(0, 0, w, w);
        g.fillStyle = '#33343c';
        for (let i = -2; i < 4; i++) {
          g.beginPath();
          g.moveTo(i * 64, 0);
          g.lineTo(i * 64 + 32, 0);
          g.lineTo(i * 64 - 96, 128);
          g.lineTo(i * 64 - 128, 128);
          g.fill();
          g.beginPath();
          g.moveTo(i * 64 + 128, 0);
          g.lineTo(i * 64 + 160, 0);
          g.lineTo(i * 64 + 32, 128);
          g.lineTo(i * 64, 128);
          g.fill();
        }
      }),
    }));
  }

  // ---------- montagem do buraco ----------
  load(course) {
    const old = this.world;
    this.scene.remove(old);
    old.traverse(o => o.geometry?.dispose());
    // os materiais antigos só são soltos depois do primeiro quadro novo: assim o three reaproveita os shaders já compilados
    this._velho = old;
    const W = (this.world = new THREE.Group());
    this.scene.add(W);
    this.course = course;
    const L = (this.look = LOOK[course.theme] || LOOK.bosque),
      tema = LOOK[course.theme] ? course.theme : 'bosque',
      R = rng(course.index * 97 + 13);
    this.anim = [];
    const c = this.ceu;
    c.a.value.set(L.top);
    c.b.value.set(L.hor);
    c.m.value.set(L.meio ?? L.top).lerp(tmpC.set(L.hor), L.meio ? 0 : 0.5);
    c.chao.value.set(L.g2).multiplyScalar(0.55);
    c.nuvem.value.set(L.nuvem.cor);
    c.quanto.value = L.nuvem.quanto;
    this.mar = L.chao === 'mar';
    this.landY = this.mar ? -7 : course.killY + 0.12;
    ajustaLuz(this, L, this.landY);
    this.bordas.uBorda?.value.dispose();
    this.bordas = mapaBordas(course);
    if (course.cup) this.cupU.value.set(...course.cup);
    const mesh = (g, m, cast = false) => {
      const o = new THREE.Mesh(g, m);
      o.castShadow = cast;
      o.receiveShadow = true;
      W.add(o);
      return o;
    };
    const geo = d => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(d.pos, 3));
      g.setIndex(d.idx);
      return g;
    };
    const M = course.mesh;
    for (const [k, m] of [
      ['grass', this._turf(L.g1, L.g2)],
      ['ice', MAT.gelo(this)],
      ['wood', this._std(0xc48a52)],
    ])
      if (M[k].pos.length) {
        const g = mergeVertices(geo(M[k]), 1e-3);
        g.computeVertexNormals();
        mesh(g, m);
      }
    if (M.wall.pos.length) {
      const g = geo(M.wall);
      g.setAttribute('uv', new THREE.Float32BufferAttribute(M.wall.uv, 2));
      mesh(toCreasedNormals(g, 0.5), MAT.mureta(this, tema), true);
    }
    if (M.skirt.pos.length) {
      const g = geo(M.skirt).toNonIndexed();
      g.computeVertexNormals();
      // recebe luz sem sombra: as faces têm dois lados e fariam listras sobre si mesmas
      mesh(g, this._std(L.skirt), true).receiveShadow = false;
    }
    if (course.cup) this._cup(W, course.cup);
    this._zones(W, course);
    this._bodies(W, course);
    desenhaPecas(this, W, course);
    this._decor(W, course, L);
    const t = this._land(W, course, L, R);
    this._fiapos(W, course, L, R);
    CENARIOS[tema].montar(criaCtx(this, { W, course, look: L, R, mar: this.mar, ...t }));
    this.marcas.limpa();
    this.clearFx();
  }
  _cup(W, c) {
    const poe = (g, m, y, pai = W) => {
      const o = new THREE.Mesh(g, m);
      o.position.set(pai === W ? c[0] : 0, (pai === W ? c[1] : 0) + y, pai === W ? c[2] : 0);
      pai.add(o);
      return o;
    };
    const fundo = (this._copoT ||= canvasTex(4, 64, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#f4f7f2');
      q.addColorStop(0.13, '#e4eae2');
      q.addColorStop(0.15, '#5a6a60');
      q.addColorStop(0.55, '#1f2b25');
      q.addColorStop(1, '#0a100d');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
    }));
    fundo.fica = true;
    poe(
      new THREE.CylinderGeometry(CUP_R, CUP_R, 0.5, 40, 1, true),
      new THREE.MeshBasicMaterial({ map: fundo, side: THREE.BackSide }),
      -0.25,
    );
    poe(new THREE.CircleGeometry(CUP_R, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x080d0a }), -0.49);
    poe(new THREE.TorusGeometry(CUP_R + 0.012, 0.016, 8, 48).rotateX(Math.PI / 2), this._std(0xffffff, { roughness: 0.3 }), 0.004);
    const f = (this.flag = new THREE.Group());
    f.position.set(...c);
    const cor = this.look.bandeira,
      haste = (this._hasteT ||= canvasTex(8, 128, (g, w, h) => {
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#ef3b3b';
        for (let i = 0; i < 3; i++) g.fillRect(0, h - 46 + i * 16, w, 8);
      }));
    haste.fica = true;
    const pole = poe(new THREE.CylinderGeometry(0.026, 0.032, 2.55, 12), this._std(0xffffff, { map: haste, roughness: 0.35 }), 0.97, f);
    pole.castShadow = true;
    // pano com duas pontas; a posição de repouso fica em userData.p
    const fg = new THREE.PlaneGeometry(1.05, 0.64, 16, 6);
    fg.translate(0.525, 0, 0);
    const a = fg.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const u = a.getX(i) / 1.05,
        v = a.getY(i) / 0.32;
      a.setX(i, a.getX(i) - Math.max(0, 1 - Math.abs(v)) * 0.26 * u ** 3);
      a.setY(i, a.getY(i) * (1 - 0.18 * u));
    }
    const pano = canvasTex(256, 160, (g, w, h) => {
      const base = new THREE.Color(cor),
        hex = k =>
          '#' +
          base
            .clone()
            .lerp(new THREE.Color(k > 0 ? 0xffffff : 0x40000a), Math.abs(k))
            .getHexString();
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, hex(0.12));
      q.addColorStop(1, hex(-0.12));
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.92)';
      g.beginPath();
      g.arc(86, h / 2, 40, 0, 7);
      g.fill();
      g.fillStyle = hex(-0.05);
      g.font = '900 58px Nunito, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(this.course.bandeira ?? (this.course.index < 40 ? this.course.index + 1 : '1'), 86, h / 2 + 4);
      g.fillStyle = 'rgba(0,0,0,.16)';
      g.fillRect(0, 0, 9, h);
    });
    const cl = (this.cloth = new THREE.Mesh(
      fg,
      this._std(0xffffff, { map: pano, roughness: 0.9, emissive: cor, emissiveIntensity: 0.12 }),
    ));
    cl.position.set(0.02, 1.88, 0);
    cl.castShadow = true;
    cl.userData.p = fg.attributes.position.array.slice();
    f.add(cl);
    poe(new THREE.SphereGeometry(0.062, 16, 12), this._std(0xffc83d, { roughness: 0.25, reflexo: 0.6 }), 2.28, f).castShadow = true;
    W.add(f);
    this.flagY = 0;
  }
  // Tufinhos de grama encostados na mureta, por dentro da pista
  _fiapos(W, c, L, R) {
    if (!this.quality) return;
    const l = [],
      max = this.quality > 1 ? 900 : 480,
      Z = c.zones;
    for (const b of c.bordas) {
      const n = b.pts.length;
      for (let i = 0; i < (b.fecha ? n : n - 1); i++) {
        const p = b.pts[i],
          q = b.pts[(i + 1) % n],
          d = Math.hypot(q.p[0] - p.p[0], q.p[1] - p.p[1], q.p[2] - p.p[2]);
        if (p.u[1] < 0.9) continue;
        for (let k = R() * 0.3; k < d; k += 0.05 + R() * R() * 0.75) {
          const u = k / d,
            f = 0.03 + R() * 0.05,
            x = p.p[0] + (q.p[0] - p.p[0]) * u - p.o[0] * f,
            z = p.p[2] + (q.p[2] - p.p[2]) * u - p.o[2] * f,
            y = p.p[1] + (q.p[1] - p.p[1]) * u;
          if (Z.some(o => Math.hypot(o.x - x, o.z - z) < Math.max(o.r || 0, o.rz || 0, Math.hypot(o.hx || 0, o.hz || 0)))) continue;
          l.push([x, y, z]);
        }
      }
    }
    // o mesmo buraco pode ter trechos de gelo ou madeira: só fica onde o piso é grama
    const bons = l.filter(([x, y, z]) => this.chaoSob(x, y + 0.1, z, 0.3)?.s === SURF.grass),
      n = Math.min(max, bons.length);
    if (!n) return;
    const m = new THREE.InstancedMesh(
      GEO.capim(L.tufo ?? tmpC.set(L.g2).multiplyScalar(0.62).getHex(), L.g1, 4, 1, R),
      MAT.pintado(this, { balanco: 10, liso: true, dupla: true, some: false }),
      n,
    );
    for (let i = 0; i < n; i++) {
      const p = bons[Math.floor((i * bons.length) / n)],
        s = 0.06 + R() * 0.075;
      m.setMatrixAt(i, tmpM.compose(V(...p), tmpQ.setFromAxisAngle(UP, R() * 6.283), V(s, s, s)));
    }
    m.receiveShadow = true;
    m.computeBoundingSphere();
    W.add(m);
  }
  // Piso mais alto abaixo do ponto: { y, n: normal, s: superfície } ou null
  chaoSob(x, y, z, alcance = 6) {
    const c = this.course,
      l = c.grid.get((Math.floor(x) + 512) * 1024 + Math.floor(z) + 512);
    if (!l) return null;
    const T = c.tris;
    let r = null;
    for (const i of l) {
      if (c.surfs[i] === SURF.wall) continue;
      const o = i * 9,
        ax = T[o],
        az = T[o + 2],
        ux = T[o + 3] - ax,
        uy = T[o + 4] - T[o + 1],
        uz = T[o + 5] - az,
        vx = T[o + 6] - ax,
        vy = T[o + 7] - T[o + 1],
        vz = T[o + 8] - az,
        D = ux * vz - uz * vx;
      if (Math.abs(D) < 1e-7) continue;
      const a = ((x - ax) * vz - (z - az) * vx) / D,
        b = (ux * (z - az) - uz * (x - ax)) / D;
      if (a < -0.001 || b < -0.001 || a + b > 1.002) continue;
      const h = T[o + 1] + a * uy + b * vy;
      if (h > y + 0.05 || h < y - alcance || (r && h <= r.y)) continue;
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx],
        k = (n[1] < 0 ? -1 : 1) / Math.hypot(...n);
      r = { y: h, n: [n[0] * k, n[1] * k, n[2] * k], s: c.surfs[i] };
    }
    return r;
  }
  _zones(W, c) {
    const yAt = z => z.y + 0.012;
    const arrow = (this._arrow ||= canvasTex(64, 128, (g, w, h) => {
      g.fillStyle = '#1c86ff';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#7fe0ff';
      for (const y of [0, 64]) {
        g.beginPath();
        g.moveTo(4, y + 52);
        g.lineTo(32, y + 16);
        g.lineTo(60, y + 52);
        g.lineTo(60, y + 34);
        g.lineTo(32, y - 2);
        g.lineTo(4, y + 34);
        g.fill();
      }
    }));
    for (const z of c.zones) {
      if (z.peca) continue; // desenhado em pecas.js
      let g;
      if (z.hx) g = new THREE.PlaneGeometry(z.hx * 2, z.hz * 2);
      else {
        g = new THREE.CircleGeometry(1, 40);
        const p = g.attributes.position;
        for (let i = 1; i < p.count; i++) {
          const a = Math.atan2(p.getY(i), p.getX(i)),
            k = z.type === 'sand' ? (1 + 0.06 * Math.sin(a * 3 + z.x)) * MAT.FOLGA_AREIA : 1;
          p.setXY(i, p.getX(i) * z.r * k, p.getY(i) * z.rz * k);
        }
      }
      g.rotateX(-Math.PI / 2);
      let m;
      if (z.type === 'boost') {
        const t = arrow.clone();
        t.wrapT = THREE.RepeatWrapping;
        t.needsUpdate = true;
        m = new THREE.MeshBasicMaterial({ map: t });
        this.anim.push(d => (t.offset.y -= d * 1.6));
      } else if (z.type === 'belt') {
        m = this._water(this.look.water, { forma: 'caixa', hx: z.hx, hz: z.hz, fluxo: [z.dir[0] * z.v, z.dir[2] * z.v] });
        this._drift(W, z);
      } else if (z.type === 'spring') m = this._std(0x39414f);
      else m = z.type === 'ice' ? MAT.gelo(this) : MAT.areia(this, z);
      m.polygonOffset = true;
      m.polygonOffsetFactor = -2;
      m.polygonOffsetUnits = -2;
      const o = new THREE.Mesh(g, m);
      o.position.set(z.x, yAt(z), z.z);
      if (z.rot) o.rotation.y = (-z.rot * Math.PI) / 180;
      o.receiveShadow = true;
      W.add(o);
      if (z.type === 'spring') {
        const pad = new THREE.Group(),
          ring = new THREE.Mesh(new THREE.TorusGeometry(z.r * 0.86, 0.06, 10, 32).rotateX(Math.PI / 2), this._std(0xff5a3c)),
          cap = new THREE.Mesh(
            new THREE.CircleGeometry(z.r * 0.7, 28).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: 0xffd23f }),
          );
        cap.position.y = 0.02;
        pad.add(ring, cap);
        pad.position.copy(o.position);
        W.add(pad);
        z.vis = pad;
        z.kick = 0;
        this.anim.push(d => {
          z.kick = Math.max(0, z.kick - d * 3);
          pad.position.y = yAt(z) + Math.sin(z.kick * Math.PI) * 0.5;
          cap.scale.setScalar(0.85 + 0.15 * Math.sin(this.time.value * 6));
        });
      }
    }
    for (const q of c.teles.filter(q => !q.peca))
      for (const [p, out] of [
        [q.from, 0],
        [q.to, 1],
      ]) {
        const colr = [0x35c96b, 0xb06bff, 0xff9d2e][c.teles.indexOf(q) % 3];
        if (!out) {
          const g = new THREE.Group(),
            ring = new THREE.Mesh(new THREE.TorusGeometry(q.r, 0.08, 12, 32).rotateX(Math.PI / 2), this._std(colr)),
            d = new THREE.Mesh(new THREE.CircleGeometry(q.r, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0c1220 }));
          d.position.y = 0.015;
          ring.position.y = 0.02;
          g.add(ring, d);
          g.position.set(...p);
          g.traverse(o => (o.castShadow = true));
          W.add(g);
          const sw = new THREE.Mesh(
            new THREE.RingGeometry(0.1, q.r * 0.85, 3, 1).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: colr, transparent: true, opacity: 0.5 }),
          );
          sw.position.y = 0.022;
          g.add(sw);
          this.anim.push(d => (sw.rotation.y += d * 4));
        } else if (!this.course.teles.slice(0, c.teles.indexOf(q)).some(k => k.to[0] === p[0] && k.to[2] === p[2])) {
          const a = (q.h * Math.PI) / 180,
            t = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.9, 24, 1, true).rotateX(Math.PI / 2), this._std(colr));
          t.position.set(p[0] - Math.sin(a) * 0.45, p[1] + 0.3, p[2] + Math.cos(a) * 0.45);
          t.rotation.y = -a;
          t.castShadow = true;
          W.add(t);
          const l = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.07, 10, 28), this._std(colr));
          l.position.set(p[0], p[1] + 0.3, p[2]);
          l.rotation.y = -a;
          W.add(l);
        }
      }
  }
  _drift(W, z) {
    const n = 14,
      m = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(0.5, 0.05).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }),
        n,
      ),
      r = rng(5),
      s = [...Array(n)].map(() => [r(), r() * 1.7 - 0.85]);
    W.add(m);
    this.anim.push((d, T) => {
      s.forEach((q, i) => {
        const u = ((q[0] + (T * z.v) / (2 * z.hz)) % 1) * 2 - 1;
        m.setMatrixAt(i, tmpM.makeTranslation(z.x + z.dir[0] * u * z.hz, z.y + 0.03, z.z + q[1] * z.hx));
      });
      m.instanceMatrix.needsUpdate = true;
    });
  }
  _bodies(W, c) {
    this.vis = [];
    const mats = {
      wood: () => this._std(0x9a6237),
      stone: () => this._std(this.look.pedra, { flatShading: true }),
      metal: () => this._std(0x8c97a8, { metalness: 0.5, roughness: 0.35 }),
      hazard: () => this._hazard(),
      platform: () => this._std(0xc98f55),
      mill: () => this._std(0xfff3dd),
      blade: () => this._std(0xf0463c),
      hammer: () => this._std(this.look.malho, { flatShading: true }),
    };
    const cache = {};
    for (const b of c.bodies) {
      if (b.peca) continue;
      let g, o;
      if (b.look === 'bumper') {
        o = new THREE.Group();
        const a = new THREE.Mesh(new THREE.CylinderGeometry(b.r, b.r * 1.05, b.hh * 1.5, 32), this._std(0xffffff)),
          t = new THREE.Mesh(
            new THREE.SphereGeometry(b.r * 1.08, 32, 12, 0, 7, 0, Math.PI / 2).scale(1, 0.45, 1),
            this._std(0xf0342f, { roughness: 0.3 }),
          ),
          r = new THREE.Mesh(new THREE.TorusGeometry(b.r, 0.06, 10, 32).rotateX(Math.PI / 2), this._std(0xffc83d));
        a.position.y = -b.hh * 0.25;
        t.position.y = b.hh * 0.45;
        r.position.y = -b.hh * 0.2;
        o.add(a, t, r);
        b.visKick = 0;
        this.anim.push(d => {
          b.visKick = Math.max(0, b.visKick - d * 5);
          o.scale.set(1 + b.visKick * 0.16, 1 - b.visKick * 0.1, 1 + b.visKick * 0.16);
        });
      } else {
        g =
          b.kind === 'box'
            ? new RoundedBoxGeometry(b.half[0] * 2, b.half[1] * 2, b.half[2] * 2, 2, Math.min(0.06, ...b.half.map(h => h * 0.6)))
            : new THREE.CylinderGeometry(b.r, b.r * (b.look === 'stone' ? 1.05 : 1), b.hh * 2, b.look === 'stone' ? 9 : 28);
        o = new THREE.Mesh(g, (cache[b.look] ||= (mats[b.look] || mats.wood)()));
      }
      o.traverse(k => {
        k.castShadow = k.receiveShadow = true;
      });
      W.add(o);
      this.vis.push({ b, o, P: { p: [0, 0, 0], m: new Float64Array(9) }, once: false });
    }
  }
  _decor(W, c, L) {
    const A = (g, m, x, y, z) => {
      const o = new THREE.Mesh(g, m);
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true;
      W.add(o);
      return o;
    };
    for (const d of c.decor) {
      if (d.type === 'mill') {
        A(new THREE.CylinderGeometry(0.62, 0.85, 1.7, 8), this._std(0xfff3dd, { flatShading: true }), d.x, d.y + 2.0, d.z);
        A(new THREE.ConeGeometry(0.95, 0.9, 8), this._std(0x3a6fd0, { flatShading: true }), d.x, d.y + 3.3, d.z);
        A(new THREE.CylinderGeometry(0.14, 0.14, 0.7, 12).rotateX(Math.PI / 2), this._std(0xffc83d), d.x, d.y + 2.15, d.z + d.D / 2 + 0.05);
      }
      if (d.type === 'hammer') {
        const w = 1.75,
          m = this._std(L.skirt),
          h = d.h,
          R = [Math.cos(h), Math.sin(h)];
        for (const s of [-1, 1])
          A(new THREE.CylinderGeometry(0.1, 0.13, d.top + 0.7, 8), m, d.x + R[0] * w * s, d.y + d.top / 2 - 0.25, d.z + R[1] * w * s);
        const b = A(new RoundedBoxGeometry(w * 2 + 0.4, 0.2, 0.24, 2, 0.05), m, d.x, d.y + d.top + 0.1, d.z);
        b.rotation.y = -h;
        const rod = A(
          new THREE.CylinderGeometry(0.045, 0.045, d.L, 8).translate(0, -d.L / 2, 0),
          this._std(0x56606e),
          d.x,
          d.y + d.top,
          d.z,
        );
        this.anim.push((q, T) => {
          rod.rotation.set(0, -h, d.f(T), 'YXZ');
        });
      }
      if (d.type === 'pond') {
        const o = new THREE.Mesh(new THREE.CircleGeometry(d.r, 48).rotateX(-Math.PI / 2), this._water(L.water, { forma: 'disco', r: d.r }));
        o.position.set(d.x, c.killY + 0.24, d.z);
        W.add(o);
        if (d.r > 2) {
          const n = 48,
            m = new THREE.InstancedMesh(
              new THREE.IcosahedronGeometry(0.24, 0).scale(1.15, 0.55, 1),
              this._std(L.margem, { flatShading: true, roughness: 0.95 }),
              n,
            ),
            r = rng(21);
          for (let i = 0; i < n; i++) {
            const a = ((i + r() * 0.6) / n) * 6.283,
              k = (0.75 + r() * 0.75) * Math.max(0.8, d.r / 3.6);
            m.setMatrixAt(
              i,
              tmpM.compose(
                V(d.x + Math.cos(a) * (d.r + 0.05), c.killY + 0.2, d.z + Math.sin(a) * (d.r + 0.05)),
                tmpQ.setFromAxisAngle(UP, r() * 6),
                V(k, k, k),
              ),
            );
            m.setColorAt(i, tmpC.setScalar(0.82 + r() * 0.3));
          }
          m.castShadow = m.receiveShadow = true;
          W.add(m);
        }
      }
      if (d.type === 'chasm') {
        const g = new THREE.CircleGeometry(1, 9).rotateX(-Math.PI / 2).scale(11, 1, 1.7),
          o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x3b1409 }));
        o.position.set(d.x, c.killY + 0.2, d.z);
        W.add(o);
        const o2 = new THREE.Mesh(g.clone().scale(1.06, 1, 1.25), this._std(0x8d4222));
        o2.position.set(d.x, c.killY + 0.19, d.z);
        W.add(o2);
      }
      if (d.type === 'fan') {
        const G = new THREE.Group(),
          a = (d.h * Math.PI) / 180;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.1, 10, 32), this._std(0x3a6fd0)),
          hub = new THREE.Group();
        for (let i = 0; i < 4; i++) {
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.66, 0.04).translate(0, 0.36, 0), this._std(0xffffff));
          b.rotation.set(0, 0.5, (i * Math.PI) / 2, 'ZYX');
          hub.add(b);
        }
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 1.6, 10), this._std(0x3a6fd0));
        st.position.y = -1.5;
        G.add(ring, hub, st);
        G.position.set(d.x, d.y + 0.9, d.z);
        G.rotation.y = -a;
        G.traverse(o => (o.castShadow = true));
        W.add(G);
        this.anim.push(q => (hub.rotation.z += q * 14));
      }
      if (d.type === 'tower') {
        A(
          new THREE.CylinderGeometry(1.0, 1.35, 7, 20),
          this._std(0xffffff, {
            map: canvasTex(8, 64, (g, w, h) => {
              for (let i = 0; i < 4; i++) {
                g.fillStyle = i % 2 ? '#ffffff' : '#ee4438';
                g.fillRect(0, i * 16, 8, 16);
              }
            }),
          }),
          d.x,
          2.6,
          d.z,
        );
        A(new THREE.CylinderGeometry(1.25, 1.25, 0.2, 20), this._std(0x39414f), d.x, 6.15, d.z);
        A(new THREE.CylinderGeometry(0.65, 0.65, 0.9, 12), new THREE.MeshBasicMaterial({ color: 0xffe27a }), d.x, 6.7, d.z);
        A(new THREE.ConeGeometry(1, 0.8, 20), this._std(0xee4438), d.x, 7.5, d.z);
      }
      if (d.type === 'target')
        for (const [r, col] of d.rings) {
          const o = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), this._turf(col, col));
          o.material.polygonOffset = true;
          o.material.polygonOffsetFactor = -6 + r;
          o.position.set(d.x, d.y + 0.012 - r * 0.002, d.z);
          o.receiveShadow = true;
          W.add(o);
        }
    }
    for (const w of c.winds) {
      if (w.peca) continue; // desenhado pelo cenário do mundo
      const n = 26,
        m = new THREE.InstancedMesh(
          new THREE.BoxGeometry(0.7, 0.02, 0.02),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }),
          n,
        ),
        r = rng(9),
        s = [...Array(n)].map(() => [r(), r(), r()]),
        a = Math.atan2(w.f[0], -w.f[2]);
      W.add(m);
      const q = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 2 - a);
      this.anim.push((d, T) => {
        const k = w.period ? Math.max(0, Math.sin((T / w.period) * Math.PI * 2)) : 1;
        m.material.opacity = 0.6 * k;
        s.forEach((v, i) => {
          const u = (v[0] + T * 1.1) % 1,
            X = w.f[0] ? (w.f[0] > 0 ? u : 1 - u) : v[1],
            Z = w.f[2] ? (w.f[2] > 0 ? u : 1 - u) : v[1];
          tmpM.compose(V(w.x0 + (w.x1 - w.x0) * X, 0.25 + v[2] * 1.3, w.z0 + (w.z1 - w.z0) * Z), q, tmpS);
          m.setMatrixAt(i, tmpM);
        });
        m.instanceMatrix.needsUpdate = true;
      });
    }
  }
  _land(W, c, L, R) {
    const fp = c.footprint.filter((_, i) => i % 2 === 0),
      b = c.bounds,
      cx = (b.x0 + b.x1) / 2,
      cz = (b.z0 + b.z1) / 2,
      sea = this.mar,
      y0 = c.killY + 0.12;
    const dist = (x, z) => {
      let m = 1e9;
      for (const p of fp) {
        const d = (p[0] - x) ** 2 + (p[1] - z) ** 2;
        if (d < m) m = d;
      }
      return Math.sqrt(m);
    };
    const inside = (x, z) => {
      for (const [i, [px, pz]] of fp.entries()) if (Math.abs(px - x) < 0.8 && Math.abs(pz - z) < 0.8) return true;
      return false;
    };
    const hill = (x, z, d) => {
      if (L.relevo) return L.relevo(x - cx, z - cz, d);
      const k = ease((d - 6) / 22);
      return k * (2.6 + 2.8 * Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09) + 1.6 * Math.sin(x * 0.23 + z * 0.19));
    };
    if (sea) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), this._water(L.water));
      s.position.set(cx, -7, cz);
      W.add(s);
    } else if (L.chao !== 'nenhum') {
      const N = [48, 84, 110][this.quality],
        g = new THREE.PlaneGeometry(230, 230, N, N).rotateX(-Math.PI / 2),
        p = g.attributes.position,
        col = new Float32Array(p.count * 3),
        c1 = new THREE.Color(L.land),
        c2 = new THREE.Color(L.land2);
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i),
          z = p.getZ(i);
        const q = Math.hypot(x, z) / 115;
        x *= 0.35 + 0.65 * q;
        z *= 0.35 + 0.65 * q;
        x += cx;
        z += cz;
        const d = dist(x, z),
          h = Math.max(0, hill(x, z, d));
        p.setXYZ(i, x, y0 + h, z);
        tmpC.copy(c1).lerp(c2, Math.min(1, Math.max(0, 0.5 + 0.5 * Math.sin(x * 0.5) * Math.sin(z * 0.43) + h * 0.04)));
        col.set([tmpC.r, tmpC.g, tmpC.b], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, MAT.solo(this));
      m.receiveShadow = true;
      W.add(m);
    }
    // colunas de apoio
    const base = sea ? -7.5 : y0 - 0.2,
      pes = [],
      posts = [];
    let last = null;
    for (const q of c.guide) {
      if (q[1] - base < 1.1) continue;
      if (last && Math.hypot(q[0] - last[0], q[2] - last[2]) < 2.4) continue;
      last = q;
      posts.push(q);
    }
    if (sea) {
      const add = [
        [b.x0 + 0.8, b.z0 + 1],
        [b.x1 - 0.8, b.z0 + 1],
      ];
      for (const [x, z] of add) if (inside(x, z)) posts.push([x, 0, z]);
    }
    const colunas = []; // uma malha só
    for (const q of posts) {
      if (this.course.teles.some(t => Math.hypot(t.from[0] - q[0], t.from[2] - q[2]) < 0.6)) continue;
      if (c.pecas.some(d => d.type === 'muro' && Math.hypot(d.x - q[0], d.z - q[2]) < Math.abs(d.off) + 0.3)) continue;
      const h = q[1] - 0.5 - base;
      if (h < 0.3) continue;
      colunas.push(tmpM.clone().makeScale(1, h, 1).setPosition(q[0], base + h / 2, q[2]));
      pes.push({ x: q[0], z: q[2], r: 0.7 });
    }
    if (colunas.length) {
      const g = new THREE.CylinderGeometry(sea ? 0.75 : 0.2, sea ? 0.35 : 0.26, 1, 8),
        o = new THREE.InstancedMesh(g, this._std(L.skirt, { flatShading: true }), colunas.length);
      colunas.forEach((m, i) => o.setMatrixAt(i, m));
      o.castShadow = true;
      W.add(o);
    }
    // para a câmera: altura do terreno (null sobre o mar)
    this.chao = sea ? null : (x, z) => altura(x, z);
    const altura = sea ? () => -7 : (x, z) => y0 + Math.max(0, hill(x, z, dist(x, z)));
    return { dist, altura, yChao: this.landY, pes };
  }

  // ---------- bolas ----------
  addBall(id, skin, ghost, name, color) {
    const metal = skin === 'ouro',
      m = MAT.reflexo(
        this,
        new THREE.MeshStandardMaterial({
          map: ballTexture(skin),
          roughness: metal ? 0.25 : 0.32,
          metalness: metal ? 0.35 : 0,
          emissive: metal ? 0x6b4a00 : 0x3a3a3a, // um pouco de luz própria: a bola precisa ler branca em qualquer mundo
          emissiveMap: metal ? null : ballTexture(skin),
          transparent: ghost,
          opacity: ghost ? 0.82 : 1,
        }),
        metal ? 0.35 : 0.035,
        metal ? 0.9 : 0.55,
      );
    const o = new THREE.Mesh((this._bg ||= new THREE.SphereGeometry(BALL_R, 32, 24)), m);
    o.castShadow = true;
    this.scene.add(o);
    const e = { o, tag: null, fita: [], color, v: 0 };
    if (ghost) {
      const t = canvasTex(256, 64, (g, w, h) => {
        g.font = '800 30px Nunito, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const k = Math.min(230, g.measureText(name).width + 34);
        g.fillStyle = color;
        g.beginPath();
        g.roundRect(128 - k / 2, 8, k, 48, 24);
        g.fill();
        g.fillStyle = '#fff';
        g.fillText(name, 128, 34, 215);
      });
      e.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, opacity: 0.92 }));
      e.tag.scale.set(1.5, 0.375, 1);
      e.tag.renderOrder = 9;
      this.scene.add(e.tag);
    }
    if (!ghost) this.mine = e;
    this.balls.set(id, e);
    return e;
  }
  clearBalls() {
    for (const e of this.balls.values()) {
      this.scene.remove(e.o);
      if (e.tag) this.scene.remove(e.tag);
    }
    this.balls.clear();
    this.mine = null;
  }
  moveBall(id, p, v, dt, vis = true, w) {
    const e = this.balls.get(id);
    if (!e) return;
    e.o.visible = vis;
    if (e.tag) {
      const u = this.mine,
        d = u && u !== e ? Math.hypot(u.o.position.x - p[0], u.o.position.y - p[1], u.o.position.z - p[2]) : 9,
        k = Math.max(0, Math.min(1, (d - 0.25) / 0.7));
      e.o.material.opacity = 0.82 * k;
      e.tag.material.opacity = 0.92 * k;
      vis = vis && k > 0.02;
      e.o.visible = vis;
      let show = vis;
      for (const q of this.balls.values()) {
        if (q === e) break;
        if (q.tag?.visible && q.o.position.distanceTo(e.o.position) < 0.45) {
          show = false;
          break;
        }
      }
      e.tag.visible = show;
    }
    e.o.position.set(p[0], p[1], p[2]);
    const s = w ? Math.hypot(w[0], w[1], w[2]) : Math.hypot(v[0], v[2]);
    if (w) {
      // giro real da física: desliza ao sair da tacada e no gelo, continua girando no ar
      if (s > 0.05) e.o.quaternion.premultiply(tmpQ.setFromAxisAngle(V(w[0] / s, w[1] / s, w[2] / s), s * dt));
    } else if (s > 0.02) {
      tmpQ.setFromAxisAngle(V(v[2] / s, 0, -v[0] / s), (s * dt) / BALL_R);
      e.o.quaternion.premultiply(tmpQ);
    }
    if (e.tag) {
      e.tag.position.set(p[0], p[1] + 0.62, p[2]);
      const k = Math.min(1.5, Math.max(0.6, this.cam.position.distanceTo(e.o.position) / 8));
      e.tag.scale.set(1.5 * k, 0.375 * k, 1);
    }
    const v3 = Math.hypot(v[0], v[1], v[2]);
    e.v = v3;
    this.contato.abre();
    Fitas.anota(e, p, vis ? v3 : 0, dt, vis, BALL_R);
    if (vis) this._rolando(e, p, v, v3, dt);
  }
  // Sombra de contato, marcas na areia e o que a bola levanta do piso
  _rolando(e, p, v, s, dt) {
    const g = this.chaoSob(p[0], p[1] - BALL_R * 0.5, p[2]),
      h = g ? p[1] - BALL_R - g.y : 9;
    let y = g?.y;
    e.piso = null;
    if (g) {
      e.piso = Object.keys(SURF)[g.s];
      const z = this.course.zones.find(z => {
        if (Math.abs(z.y - g.y) > 0.3) return false;
        const dx = p[0] - z.x,
          dz = p[2] - z.z;
        if (z.r) return (dx / z.r) ** 2 + (dz / (z.rz || z.r)) ** 2 < 1;
        const a = ((z.rot || 0) * Math.PI) / 180,
          c = Math.cos(a),
          n = Math.sin(a);
        return Math.abs(dx * c + dz * n) < z.hx && Math.abs(-dx * n + dz * c) < z.hz;
      });
      if (z) e.piso = z.type;
    } else
      for (const k of this.vis || [])
        if (k.b.look === 'platform') {
          const o = k.o.position,
            b = k.b.half;
          if (Math.abs(p[0] - o.x) < b[0] && Math.abs(p[2] - o.z) < b[2] && p[1] > o.y) y = o.y + b[1];
        }
    if (y === undefined) return;
    const alt = Math.max(0, p[1] - BALL_R - y),
      op = e.tag ? e.o.material.opacity : 1;
    if (g) tmpN.fromArray(g.n);
    else tmpN.copy(UP);
    this.contato.poe(tmpV.set(p[0], y + 0.012, p[2]), tmpN, alt, BALL_R, 0.62 * op);
    if (h > 0.05 || !g) return;
    if (e.piso === 'sand') {
      if (s > 0.25 && !e.tag) this.marcas.poe([p[0], y, p[2]], v, BALL_R);
      if (s > 1 && Math.random() < dt * 26) this.efeito('areia', [p[0], y, p[2]], { forca: 0.18 });
    } else if (e.piso === 'grass' && s > 5 && Math.random() < dt * (s - 4) * 2.2)
      this.efeito('piso', [p[0], y, p[2]], { forca: 0.14, dir: [v[0] * 0.25, 0, v[2] * 0.25] });
    else if (e.piso === 'ice' && s > 3 && Math.random() < dt * 9)
      this.efeitos.macias([p[0], y + 0.02, p[2]], 1, [0xffffff], { v: 0.3, up: 0.3, s: 0.07, life: 0.5, a: 0.7 });
    else if (e.piso === 'belt' && s > 0.6 && Math.random() < dt * 14) this.efeito('agua', [p[0], y, p[2]], { forca: 0.14 });
  }
  setTrail(id, cols) {
    const e = this.balls.get(id);
    if (e) e.trail = cols.map(c => new THREE.Color(c));
  }
  // ---------- mira ----------
  _aim() {
    const g = (this.aim = new THREE.Group());
    const sh = new THREE.Shape();
    sh.moveTo(-0.1, 0.32);
    sh.lineTo(-0.1, 1);
    sh.lineTo(-0.24, 1);
    sh.lineTo(0, 1.42);
    sh.lineTo(0.24, 1);
    sh.lineTo(0.1, 1);
    sh.lineTo(0.1, 0.32);
    this.arrowM = new THREE.MeshBasicMaterial({ color: 0x4be08a, transparent: true, opacity: 0.95, depthTest: false });
    this.arrowO = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), this.arrowM);
    this.arrowO.renderOrder = 7;
    this.dots = new THREE.InstancedMesh(
      new THREE.CircleGeometry(0.055, 12).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthTest: false }),
      60,
    );
    this.dots.frustumCulled = false;
    this.dots.renderOrder = 6;
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.27, 0.34, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false }),
    );
    this.ring.renderOrder = 5;
    this.cone = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthTest: false, side: THREE.DoubleSide }),
    );
    this.cone.renderOrder = 4;
    g.add(this.arrowO, this.cone, this.ring);
    this.scene.add(g, this.dots);
    g.visible = this.dots.visible = false;
  }
  showReady(p, on) {
    this.aim.visible = on;
    this.dots.visible = false;
    if (on) {
      this.aim.position.set(p[0], p[1] - BALL_R + 0.03, p[2]);
      this.arrowO.visible = this.cone.visible = false;
      const s = 1 + 0.12 * Math.sin(this.time.value * 5);
      this.ring.scale.set(s, 1, s);
      this.ring.material.opacity = 0.75;
    }
  }
  showAim(p, ang, pow, pts, spread) {
    this.aim.visible = true;
    this.aim.position.set(p[0], p[1] - BALL_R + 0.03, p[2]);
    this.arrowO.visible = true;
    this.ring.scale.setScalar(1);
    this.arrowO.rotation.y = -ang;
    this.arrowO.scale.set(1 + pow * 0.5, 1, 0.7 + pow * 1.1);
    const c =
      pow < 0.5
        ? tmpC.set(0x4be08a).lerp(new THREE.Color(0xffd23f), pow * 2)
        : tmpC.set(0xffd23f).lerp(new THREE.Color(0xff3b30), pow * 2 - 1);
    this.arrowM.color.copy(c);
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
    this.dots.visible = true;
    let k = 0;
    for (const q of pts) {
      if (k >= 60) break;
      tmpM.makeTranslation(q[0], q[1] - BALL_R + 0.035, q[2]);
      this.dots.setMatrixAt(k++, tmpM);
    }
    this.dots.count = k;
    this.dots.instanceMatrix.needsUpdate = true;
  }
  hideAim() {
    this.aim.visible = this.dots.visible = false;
  }

  // ---------- partículas ----------
  _fx() {
    this.efeitos = new Efeitos(this.scene);
    this.fitas = new Fitas(this.scene);
    this.contato = new Contato(this.scene, 8);
    this.marcas = new Marcas(this.scene);
    this.rings = [...Array(5)].map(() => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ transparent: true, color: 0xffffff, depthWrite: false }),
      );
      m.visible = false;
      m.life = 0;
      this.scene.add(m);
      return m;
    });
  }
  clearFx() {
    this.efeitos.limpa();
  }
  burst(p, n, cols, o) {
    this.efeitos.solidas(p, Math.max(1, Math.round(n * this.efeitos.escala)), cols, o);
  }
  // Efeito pronto, com as cores do mundo atual. nome: 'piso' (conforme o mundo), 'fora', grama, areia, neve, poeira,
  // faisca, brilho, lasca, agua, confete. o: { forca, dir: [x,y,z], cores }
  efeito(nome, p, o = {}) {
    const L = this.look;
    if (nome === 'piso') nome = L.efeito.piso;
    if (nome === 'fora') nome = L.efeito.fora;
    const cores = {
      grama: [L.g1, L.g2, 0x4f8f35],
      areia: L.chao === 'terra' && L.efeito.fora === 'areia' ? [L.areia, L.land] : [L.areia, 0xe0b765],
      neve: [0xffffff, 0xdcefff],
      poeira: [L.land, 0xffffff],
      faisca: [0xffe08a, 0xffb03a],
      brilho: [0xffe9a0, 0xffffff],
      lasca: [L.mureta.cor, L.mureta.cor2],
      agua: [0xffffff, 0xbfeaff],
      confete: [0xff4d6d, 0xffd23f, 0x4be08a, 0x46b9ff, 0xa77bff, 0xffffff],
    }[nome];
    this.efeitos.efeito(nome, p, o.cores || cores, o);
  }
  ripple(p, col = 0xffffff, s = 1.4) {
    const r = this.rings.find(x => !x.visible) || this.rings[0];
    r.position.set(p[0], p[1] + 0.03, p[2]);
    r.visible = true;
    r.life = 0;
    r.sz = s;
    r.material.color.set(col);
  }

  frame(dt, T, ballNear) {
    this.time.value += dt;
    const t = this.time.value;
    for (const f of this.anim || []) f(dt, T);
    for (const v of this.vis || [])
      if (v.b.move || !v.once) {
        v.once = true;
        pose(v.b, T, v.P);
        const { p, m } = v.P;
        tmpM.set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1);
        v.o.position.set(p[0], p[1], p[2]);
        v.o.quaternion.setFromRotationMatrix(tmpM);
      }
    if (this.cloth) {
      const a = this.cloth.geometry.attributes.position,
        b = this.cloth.userData.p;
      for (let i = 0; i < a.count; i++) {
        const x = b[i * 3];
        a.array[i * 3 + 2] = Math.sin(x * 5 - t * 7) * 0.09 * x;
        a.array[i * 3 + 1] = b[i * 3 + 1] + Math.sin(x * 4 - t * 6) * 0.03 * x;
      }
      a.needsUpdate = true;
      this.cloth.geometry.computeVertexNormals();
      this.flagY += ((ballNear ? 1.1 : 0) - this.flagY) * Math.min(1, dt * 6);
      this.flag.position.y = this.course.cup[1] + this.flagY;
    }
    for (const r of this.rings)
      if (r.visible) {
        r.life += dt * 2;
        const s = r.sz * (0.2 + r.life);
        r.scale.set(s, 1, s);
        r.material.opacity = 1 - r.life;
        if (r.life >= 1) r.visible = false;
      }
    this._camera(dt);
    this._sombra();
    // brilho e clarão da bola em alta velocidade
    for (const e of this.balls.values())
      if (e.o.visible && e.trail && e.v > 6.5)
        this.efeitos.avulso(e.o.position, BALL_R * 2.5, e.trail[0], Math.min(0.55, (e.v - 6.5) * 0.08) * (e.tag ? 0.5 : 1));
    this.efeitos.passo(dt);
    this.fitas.desenha(this.balls.values(), this.cam.position, BALL_R);
    this.contato.termina();
    if (this.pos) this.pos.desenha(this.r, this.scene, this.cam);
    else this.r.render(this.scene, this.cam);
    if (this._velho) {
      this._velho.traverse(o => {
        for (const m of [].concat(o.material || [])) {
          if (m === this._hz) continue;
          if (m.map && !m.map.fica) m.map.dispose();
          m.dispose();
        }
      });
      this._velho = null;
    }
  }
  _camera(dt) {
    const c = this.cs;
    if (c.autoYaw !== null) {
      let d = (c.autoYaw - c.yaw) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      c.yaw += d * Math.min(1, dt * 3.2);
      if (Math.abs(d) < 0.01) c.autoYaw = null;
    }
    c.sd = c.sd === undefined ? c.dist : c.sd + (c.dist - c.sd) * Math.min(1, dt * 8);
    const cp = Math.cos(c.pitch) * c.sd,
      y = Math.sin(c.pitch) * c.sd;
    this.cam.position.set(c.tgt.x - Math.sin(c.yaw) * cp, c.tgt.y + y, c.tgt.z + Math.cos(c.yaw) * cp);
    if (c.shake > 0) {
      c.shake = Math.max(0, c.shake - dt * 2);
      this.cam.position.x += (Math.random() - 0.5) * c.shake * 0.15;
      this.cam.position.y += (Math.random() - 0.5) * c.shake * 0.15;
    }
    this.cam.lookAt(c.tgt.x + Math.sin(c.yaw) * (c.ahead ?? 1.2), c.tgt.y + 0.2, c.tgt.z - Math.cos(c.yaw) * (c.ahead ?? 1.2));
  }
  // Área de sombra: acompanha a câmera, cresce com o zoom e anda em passos de um texel para a borda não tremer.
  _sombra() {
    const c = this.cs,
      s = this.sun.shadow,
      d = this.solDir || UP;
    this.sky.position.copy(this.cam.position);
    if (this.quality) {
      // só depende da posição da câmera e do alvo, seja qual for o modo de câmera
      const longe = this.cam.position.distanceTo(c.tgt),
        t = [13, 18, 26].find(x => x >= longe * 1.55) || 34;
      if (s.camera.right !== t) {
        Object.assign(s.camera, { left: -t, right: t, top: t, bottom: -t });
        s.camera.updateProjectionMatrix();
      }
      // adianta a área no rumo do olhar, onde a sombra aparece mais
      this.cam.getWorldDirection(tmpV);
      tmpV.y = 0;
      tmpV.multiplyScalar(t * (c.ahead === 0 ? 0 : 0.42)).add(c.tgt);
      const px = (t * 2) / s.mapSize.x,
        ex = tmpN.crossVectors(UP, d).normalize(),
        ey = V().crossVectors(d, ex),
        a = tmpV.dot(ex),
        b = tmpV.dot(ey);
      tmpV.addScaledVector(ex, Math.round(a / px) * px - a).addScaledVector(ey, Math.round(b / px) * px - b);
    } else tmpV.copy(c.tgt);
    this.sun.target.position.copy(tmpV);
    this.sun.position.copy(tmpV).addScaledVector(d, 38);
  }
  project(p) {
    const v = V(p[0], p[1], p[2]).project(this.cam);
    return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight, ok: v.z < 1 };
  }
}
