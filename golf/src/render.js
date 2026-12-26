import * as THREE from 'three';
import { mergeVertices, toCreasedNormals, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { BALL_R, CUP_R } from './course.js';
import { pose } from './physics.js';
import { desenhaPecas } from './pecas.js';

export const LOOK = {
  bosque: {
    g1: 0x86cf4c,
    g2: 0x74bf3f,
    wall: 0xa8482f,
    skirt: 0x6b3a22,
    land: 0x4f9a3d,
    land2: 0x3c8233,
    top: 0x3f9fe8,
    hor: 0xd6f1ff,
    sun: 0xfff1d0,
    water: 0x2f9fd8,
    veg: 'pine',
    leaf: [0x2f7d3a, 0x3c9145, 0x27693a],
  },
  canion: {
    g1: 0x9fce54,
    g2: 0x8dbf47,
    wall: 0xf0c078,
    skirt: 0xa3512c,
    land: 0xe08a4e,
    land2: 0xc76a37,
    top: 0x3a97e0,
    hor: 0xffe3bd,
    sun: 0xffe2b0,
    water: 0x3aa7c9,
    veg: 'cactus',
    leaf: [0x5c9a4a, 0x4a8740, 0x6cab54],
  },
  gelo: {
    g1: 0xdff4fa,
    g2: 0xc8e8f3,
    wall: 0x4c86d8,
    skirt: 0x7fa9d6,
    land: 0xf4fbff,
    land2: 0xd3e8f5,
    top: 0x5a8fe0,
    hor: 0xf3e6ff,
    sun: 0xfff4ea,
    water: 0x2b86c8,
    veg: 'snowpine',
    leaf: [0x2f7a78, 0x3a8c86, 0x266a6c],
  },
  selva: {
    g1: 0x5fbf5a,
    g2: 0x4fae4d,
    wall: 0xb9b39a,
    skirt: 0x77715c,
    land: 0x2f7f45,
    land2: 0x22663a,
    top: 0x3fa3c8,
    hor: 0xe5f7c9,
    sun: 0xfff6c8,
    water: 0x1f9c93,
    veg: 'palm',
    leaf: [0x2f9a48, 0x47ad4a, 0x238241],
  },
  vento: {
    g1: 0xa6dc58,
    g2: 0x92ce4a,
    wall: 0xfff4e0,
    skirt: 0xb08a68,
    land: 0x1f86d0,
    land2: 0x1f86d0,
    top: 0x2f7fe6,
    hor: 0xffe9d6,
    sun: 0xfff0d8,
    water: 0x2791dd,
    veg: 'isle',
    leaf: [0x57a84a, 0x6bb850, 0x46933f],
  },
};
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const UP = V(0, 1, 0),
  tmpM = new THREE.Matrix4(),
  tmpQ = new THREE.Quaternion(),
  tmpS = V(1, 1, 1),
  tmpC = new THREE.Color();

const ease = u => (u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u));
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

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
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.r.toneMapping = THREE.NoToneMapping;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(48, 1, 0.1, 400);
    this.time = { value: 0 };
    this.cupU = { value: V(0, -99, 0) };
    this.sun = new THREE.DirectionalLight(0xffffff, 2.5);
    this.sun.castShadow = true;
    const s = this.sun.shadow;
    s.mapSize.set(2048, 2048);
    s.bias = -0.0004;
    s.normalBias = 0.03;
    Object.assign(s.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 70 });
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x88aa77, 1.6);
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(300, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, t: this.time },
        vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 d;uniform vec3 a,b;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec3 q=normalize(d);float y=max(q.y,0.);vec3 c=mix(b,a,smoothstep(0.,.55,y));if(q.y>.02){vec2 p=q.xz/(q.y+.12)*1.4+t*.008;float k=n(p)*.55+n(p*2.1)*.3+n(p*4.3)*.15;k=smoothstep(.52,.68,k)*smoothstep(.02,.2,q.y);c=mix(c,vec3(1.),k*.85);}gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`,
      }),
    );
    this.scene.add(this.sky);
    this.world = new THREE.Group();
    this.scene.add(this.world);
    this.cs = { yaw: 0, pitch: 0.62, dist: 7, tgt: V(), autoYaw: null, shake: 0 };
    this._fx();
    this._aim();
    this.balls = new Map();
    this.quality = 1;
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  setQuality(q) {
    this.quality = q;
    this.r.shadowMap.enabled = q > 0;
    this.scene.traverse(o => {
      if (o.material) [].concat(o.material).forEach(m => (m.needsUpdate = true));
    });
    this.resize();
  }
  resize() {
    const w = innerWidth,
      h = innerHeight;
    this.r.setPixelRatio(this.quality === 0 ? 0.75 : Math.min(devicePixelRatio || 1, this.quality === 2 ? 2 : 1.5));
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.fov = w < h ? 62 : 48;
    this.cam.updateProjectionMatrix();
  }

  // ---------- materiais ----------
  _turf(c1, c2, o = {}) {
    const m = new THREE.MeshStandardMaterial({ color: c1, roughness: o.rough ?? 0.95, metalness: 0, side: THREE.DoubleSide });
    m.onBeforeCompile = s => {
      s.uniforms.uCup = this.cupU;
      s.uniforms.c2 = { value: new THREE.Color(c2) };
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\nvarying vec3 vW;uniform vec3 uCup,c2;float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`,
        )
        .replace(
          '#include <color_fragment>',
          `float cd=distance(vW.xz,uCup.xz);if(cd<${CUP_R.toFixed(3)}&&abs(vW.y-uCup.y)<.06)discard;
        ${o.ice ? 'float st=smoothstep(.46,.5,abs(fract((vW.x+vW.z*.6)*.35)-.5));diffuseColor.rgb=mix(diffuseColor.rgb,c2,st*.7);' : 'vec2 ck=floor(vW.xz/1.1);float k=mod(ck.x+ck.y,2.);diffuseColor.rgb=mix(diffuseColor.rgb,c2,k);diffuseColor.rgb*=.96+.08*hh(floor(vW.xz*22.));'}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),smoothstep(${(CUP_R + 0.07).toFixed(3)},${(CUP_R + 0.05).toFixed(3)},cd)*step(abs(vW.y-uCup.y),.1)*.9);`,
        );
    };
    return m;
  }
  _std(c, o = {}) {
    return new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, side: THREE.DoubleSide, ...o });
  }
  _water(c) {
    return new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { c: { value: new THREE.Color(c) }, t: this.time, hz: { value: this.sky.material.uniforms.b.value } },
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;uniform vec3 c,hz;uniform float t;float h(vec2 p){p=fract(p*vec2(.3183,.3678));p+=dot(p,p+19.19);return fract(p.x*p.y*91.);}vec2 h2(vec2 p){return vec2(h(p),h(p+7.7));}
      float vor(vec2 x){vec2 n=floor(x),f=fract(x);float a=9.,b=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(i,j),o=.5+.4*sin(t*.9+6.28*h2(n+g));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
      void main(){float v=vor(w.xz*.75);float d=length(w-cameraPosition);vec3 k=mix(c,vec3(1.),smoothstep(.09,.02,v)*.5*smoothstep(70.,15.,d));k=mix(k,hz,smoothstep(30.,170.,d));gl_FragColor=vec4(k,.96);
      #include <colorspace_fragment>
      }`,
    });
  }
  _hazard() {
    return (this._hz ||= new THREE.MeshStandardMaterial({
      roughness: 0.6,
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
    old.traverse(o => {
      o.geometry?.dispose?.();
    });
    const W = (this.world = new THREE.Group());
    this.scene.add(W);
    this.course = course;
    const L = (this.look = LOOK[course.theme] || LOOK.bosque),
      R = rng(course.index * 97 + 13);
    this.anim = [];
    this.sky.material.uniforms.a.value.set(L.top);
    this.sky.material.uniforms.b.value.set(L.hor);
    this.scene.fog = new THREE.Fog(L.hor, 45, 170);
    this.sun.color.set(L.sun);
    this.hemi.groundColor.set(L.land);
    this.hemi.color.set(0xffffff);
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
      ['ice', this._turf(0xaee6ff, 0xffffff, { ice: 1, rough: 0.12 })],
      ['wood', this._std(0xc48a52)],
    ])
      if (M[k].pos.length) {
        const g = mergeVertices(geo(M[k]), 1e-3);
        g.computeVertexNormals();
        mesh(g, m);
      }
    if (M.wall.pos.length) mesh(toCreasedNormals(geo(M.wall), 0.5), this._std(L.wall, { roughness: 0.55 }), true);
    if (M.skirt.pos.length) {
      const g = geo(M.skirt).toNonIndexed();
      g.computeVertexNormals();
      mesh(g, this._std(L.skirt), true);
    }
    if (course.cup) this._cup(W, course.cup);
    this._zones(W, course);
    this._bodies(W, course);
    desenhaPecas(this, W, course);
    this._decor(W, course, L);
    this._land(W, course, L, R);
    this._weather(W, course);
    this.trail.count = 0;
    this.clearFx();
  }
  _cup(W, c) {
    const t = new THREE.Mesh(
      new THREE.CylinderGeometry(CUP_R, CUP_R, 0.5, 32, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x1d2a22, side: THREE.BackSide }),
    );
    t.position.set(c[0], c[1] - 0.25, c[2]);
    W.add(t);
    const lip = new THREE.Mesh(
      new THREE.CylinderGeometry(CUP_R + 0.002, CUP_R + 0.002, 0.07, 32, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide }),
    );
    lip.position.set(c[0], c[1] - 0.035, c[2]);
    W.add(lip);
    const b = new THREE.Mesh(new THREE.CircleGeometry(CUP_R, 24), new THREE.MeshBasicMaterial({ color: 0x0d1511 }));
    b.rotation.x = -Math.PI / 2;
    b.position.set(c[0], c[1] - 0.49, c[2]);
    W.add(b);
    const f = (this.flag = new THREE.Group());
    f.position.set(...c);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 10), this._std(0xffffff));
    pole.position.y = 0.95;
    pole.castShadow = true;
    const band = canvasTex(8, 64, (g, w, h) => {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? '#fff' : '#ef3b3b';
        g.fillRect(0, i * 8, w, 8);
      }
    });
    pole.material.map = band;
    const fg = new THREE.PlaneGeometry(1.0, 0.62, 14, 5);
    fg.translate(0.5, 0, 0);
    const cl = (this.cloth = new THREE.Mesh(
      fg,
      new THREE.MeshStandardMaterial({ color: 0xf0342f, side: THREE.DoubleSide, roughness: 0.8 }),
    ));
    cl.position.y = 1.88;
    cl.castShadow = true;
    cl.userData.p = fg.attributes.position.array.slice();
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), this._std(0xffc83d));
    top.position.y = 2.22;
    f.add(pole, cl, top);
    W.add(f);
    this.flagY = 0;
  }
  _zones(W, c) {
    const yAt = z => z.y + 0.012;
    const col = { sand: 0xf3d58a, ice: 0xbdeaff, boost: 0xffffff, belt: this.look.water, spring: 0xffffff };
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
            k = z.type === 'sand' ? 1 + 0.06 * Math.sin(a * 3 + z.x) : 1;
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
        m = this._water(col.belt);
        const up = (m.uniforms.t = { value: 0 });
        this.anim.push((d, T) => (up.value = T * 2.2));
        this._drift(W, z);
      } else if (z.type === 'spring') m = this._std(0x39414f);
      else m = this._std(col[z.type], { roughness: z.type === 'ice' ? 0.15 : 1 });
      m.polygonOffset = true;
      m.polygonOffsetFactor = -2;
      m.polygonOffsetUnits = -2;
      const o = new THREE.Mesh(g, m);
      o.position.set(z.x, yAt(z), z.z);
      if (z.rot) o.rotation.y = (-z.rot * Math.PI) / 180;
      o.receiveShadow = true;
      W.add(o);
      if (z.type === 'sand') {
        const rim = new THREE.Mesh(g.clone().scale(1.1, 1, 1.1), this._std(0xd9b264));
        rim.position.copy(o.position);
        rim.position.y -= 0.004;
        rim.material.polygonOffset = true;
        rim.material.polygonOffsetFactor = -1;
        rim.receiveShadow = true;
        W.add(rim);
      }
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
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }),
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
      stone: () => this._std(this.look.veg === 'palm' ? 0xa9a68c : 0xb06a48, { flatShading: true }),
      metal: () => this._std(0x8c97a8, { metalness: 0.5, roughness: 0.35 }),
      hazard: () => this._hazard(),
      platform: () => this._std(0xc98f55),
      mill: () => this._std(0xfff3dd),
      blade: () => this._std(0xf0463c),
      hammer: () => this._std(this.look.veg === 'palm' ? 0x8f8b74 : 0x5b8fd6, { flatShading: true }),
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
        const o = new THREE.Mesh(new THREE.CircleGeometry(d.r, 40).rotateX(-Math.PI / 2), this._water(L.water));
        o.position.set(d.x, c.killY + 0.24, d.z);
        W.add(o);
        const rim = new THREE.Mesh(new THREE.RingGeometry(d.r - 0.05, d.r + 0.35, 40).rotateX(-Math.PI / 2), this._std(0xe8d9a8));
        rim.position.set(d.x, c.killY + 0.235, d.z);
        if (d.r > 2) W.add(rim);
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
      sea = c.theme === 'vento',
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
      const k = ease((d - 6) / 22);
      return k * (2.6 + 2.8 * Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09) + 1.6 * Math.sin(x * 0.23 + z * 0.19));
    };
    if (sea) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), this._water(L.water));
      s.position.set(cx, -7, cz);
      W.add(s);
      this.landY = -7;
    } else {
      const N = 84,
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
      const f = g.toNonIndexed();
      f.computeVertexNormals();
      const m = new THREE.Mesh(f, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
      m.receiveShadow = true;
      W.add(m);
      this.landY = y0;
    }
    // colunas de apoio
    const base = sea ? -7.5 : y0 - 0.2,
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
    const pm = this._std(L.skirt, { flatShading: true });
    for (const q of posts) {
      if (this.course.teles.some(t => Math.hypot(t.from[0] - q[0], t.from[2] - q[2]) < 0.6)) continue;
      if (c.pecas.some(d => d.type === 'muro' && Math.hypot(d.x - q[0], d.z - q[2]) < Math.abs(d.off) + 0.3)) continue;
      const h = q[1] - 0.5 - base;
      if (h < 0.3) continue;
      const o = new THREE.Mesh(new THREE.CylinderGeometry(sea ? 0.75 : 0.2, sea ? 0.35 : 0.26, h, 8), pm);
      o.position.set(q[0], base + h / 2, q[2]);
      o.castShadow = true;
      W.add(o);
    }
    // vegetação e pedras
    const paint = (g, hex, sh = 0.12) => {
      const n = g.attributes.position.count,
        k = new Float32Array(n * 3),
        C = new THREE.Color(hex);
      for (let i = 0; i < n; i++) {
        const s = 1 + (g.attributes.position.getY(i) - 1) * sh * 0.4;
        k.set([C.r * s, C.g * s, C.b * s], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(k, 3));
      g.deleteAttribute('uv');
      return g.index ? g.toNonIndexed() : g;
    };
    const cone = (r, h, y, col) => paint(new THREE.ConeGeometry(r, h, 7).translate(0, y, 0), col),
      trunk = (r, h, col) => paint(new THREE.CylinderGeometry(r * 0.8, r, h, 6).translate(0, h / 2, 0), col),
      l = L.leaf,
      kinds = [];
    if (L.veg === 'pine' || L.veg === 'snowpine') {
      const sn = L.veg === 'snowpine';
      kinds.push([
        mergeGeometries([
          trunk(0.16, 0.8, 0x7a4a2a),
          cone(1.15, 1.6, 1.4, l[2]),
          cone(0.92, 1.4, 2.2, l[0]),
          cone(0.62, 1.2, 3.0, l[1]),
          ...(sn ? [cone(0.66, 0.7, 2.62, 0xffffff), cone(0.42, 0.75, 3.3, 0xffffff), cone(0.9, 0.55, 1.95, 0xffffff)] : []),
        ]),
        5,
        150,
        0.8,
        1.7,
      ]);
      if (!sn)
        kinds.push([
          mergeGeometries([
            trunk(0.14, 1.1, 0x8a5a34),
            paint(new THREE.IcosahedronGeometry(0.95, 1).translate(0, 1.8, 0), 0x6db84a),
            paint(new THREE.IcosahedronGeometry(0.6, 1).translate(0.6, 1.4, 0.2), 0x5ca83f),
          ]),
          5,
          40,
          0.8,
          1.4,
        ]);
    }
    if (L.veg === 'cactus') {
      const arm = (x, y, s) => [
        paint(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 7).rotateZ(Math.PI / 2).translate(x * 0.35, y, 0), l[1]),
        paint(new THREE.CapsuleGeometry(0.13, 0.5 * s, 3, 7).translate(x * 0.58, y + 0.3 * s, 0), l[0]),
      ];
      kinds.push([
        mergeGeometries([
          paint(new THREE.CapsuleGeometry(0.24, 1.6, 4, 8).translate(0, 1, 0), l[0]),
          ...arm(1, 1.1, 1),
          ...arm(-1, 0.8, 1.2),
        ]),
        2.6,
        46,
        0.7,
        1.3,
      ]);
      kinds.push([
        mergeGeometries([
          paint(new THREE.CylinderGeometry(1.5, 2.1, 2.2, 7).translate(0, 1.1, 0), 0xc9683a),
          paint(new THREE.CylinderGeometry(1.25, 1.5, 0.7, 7).translate(0, 2.5, 0), 0xe59a5c),
          paint(new THREE.CylinderGeometry(1.0, 1.2, 1.5, 7).translate(0, 3.5, 0), 0xb9552d),
        ]),
        11,
        34,
        1,
        2.6,
      ]);
    }
    if (L.veg === 'palm') {
      const leaves = [];
      for (let i = 0; i < 7; i++) {
        const g = new THREE.ConeGeometry(0.28, 1.7, 4)
          .scale(1, 1, 0.25)
          .rotateZ(Math.PI / 2 + 0.45)
          .translate(-0.75, -0.28, 0)
          .rotateY((i / 7) * Math.PI * 2)
          .translate(0.35, 3.1, 0);
        leaves.push(paint(g, l[i % 3], 0.2));
      }
      kinds.push([
        mergeGeometries([paint(new THREE.CylinderGeometry(0.11, 0.2, 3.1, 6).translate(0, 1.55, 0), 0x8f6a42), ...leaves]),
        4.5,
        90,
        0.8,
        1.6,
      ]);
      kinds.push([
        mergeGeometries([
          paint(new THREE.IcosahedronGeometry(0.7, 0).scale(1, 0.7, 1).translate(0, 0.35, 0), l[0]),
          paint(new THREE.IcosahedronGeometry(0.5, 0).translate(0.5, 0.3, 0.2), l[1]),
        ]),
        1.8,
        90,
        0.6,
        1.4,
      ]);
      kinds.push([
        mergeGeometries(
          [0, 1, 2, 3].map(i =>
            paint(new THREE.BoxGeometry(5 - i * 1.2, 0.9, 5 - i * 1.2).translate(0, 0.45 + i * 0.9, 0), i % 2 ? 0xa9a68c : 0x8f8b74),
          ),
        ),
        14,
        5,
        1,
        1.7,
      ]);
    }
    if (L.veg === 'isle')
      kinds.push([
        mergeGeometries([
          paint(new THREE.ConeGeometry(2.6, 6, 8).rotateX(Math.PI).translate(0, -3, 0), 0xa07a5a),
          paint(new THREE.CylinderGeometry(2.7, 2.6, 0.5, 8).translate(0, 0.1, 0), l[1]),
          cone(0.8, 1.5, 1.1, l[2]),
          cone(0.55, 1.2, 1.9, l[0]),
        ]),
        12,
        26,
        0.8,
        1.9,
      ]);
    if (L.veg !== 'isle')
      kinds.push([
        paint(
          new THREE.IcosahedronGeometry(0.5, 0).scale(1.2, 0.75, 1).translate(0, 0.2, 0),
          L.veg === 'cactus' ? 0xb9603a : L.veg === 'snowpine' ? 0xb4cbe0 : 0x9aa39a,
        ),
        1.6,
        40,
        0.4,
        1.5,
      ]);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });
    mat.onBeforeCompile = s => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nfloat nz=1./gl_FragCoord.w;if(nz<6.5&&fract(dot(floor(gl_FragCoord.xy),vec2(.5,.25)))*1.1+.02>smoothstep(3.,6.5,nz))discard;',
      );
    };
    for (const [g, min, n, s0, s1] of kinds) {
      const m = new THREE.InstancedMesh(g, mat, n);
      let k = 0;
      for (let t = 0; t < n * 14 && k < n; t++) {
        const a = R() * 6.283,
          far = min + 2 + R() * R() * 42,
          ex = (b.x1 - b.x0) / 2 + far,
          ez = (b.z1 - b.z0) / 2 + far,
          x = cx + Math.cos(a) * ex,
          z = cz + Math.sin(a) * ez,
          d = dist(x, z);
        if (d < min || c.decor.some(q => q.r && Math.hypot(q.x - x, q.z - z) < q.r + 1)) continue;
        const s = s0 + R() * (s1 - s0);
        tmpM.compose(
          V(x, sea ? -3 + R() * 4 : y0 + Math.max(0, hill(x, z, d)) - 0.12, z),
          tmpQ.setFromAxisAngle(UP, R() * 6.283),
          V(s, s * (0.9 + R() * 0.25), s),
        );
        m.setMatrixAt(k++, tmpM);
      }
      m.count = k;
      m.castShadow = !sea;
      m.receiveShadow = true;
      m.computeBoundingSphere();
      W.add(m);
    }
  }
  _weather(W, c) {
    if (c.theme !== 'gelo') return;
    const n = 420,
      m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.035), new THREE.MeshBasicMaterial({ color: 0xffffff }), n),
      r = rng(3),
      s = [...Array(n)].map(() => [r() * 24 - 12, r() * 9, r() * 24 - 12, r()]);
    m.frustumCulled = false;
    W.add(m);
    this.anim.push((d, T) => {
      const t = this.cs.tgt;
      s.forEach((q, i) => {
        tmpM.makeTranslation(t.x + q[0] + Math.sin(T + q[3] * 9) * 0.4, t.y + 8 - ((q[1] + T * (0.7 + q[3] * 0.6)) % 9), t.z + q[2]);
        m.setMatrixAt(i, tmpM);
      });
      m.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------- bolas ----------
  addBall(id, skin, ghost, name, color) {
    const metal = skin === 'ouro',
      m = new THREE.MeshStandardMaterial({
        map: ballTexture(skin),
        roughness: metal ? 0.25 : 0.35,
        metalness: metal ? 0.35 : 0,
        emissive: metal ? 0x6b4a00 : 0x000000,
        transparent: ghost,
        opacity: ghost ? 0.82 : 1,
      });
    const o = new THREE.Mesh((this._bg ||= new THREE.SphereGeometry(BALL_R, 28, 20)), m);
    o.castShadow = true;
    this.scene.add(o);
    const e = { o, tag: null, hist: [], q: new THREE.Quaternion(), color, scale: 1 };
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
    this.trail.count = 0;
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
    e.hist.unshift(vis && s > 1.2 ? [p[0], p[1], p[2]] : null);
    if (e.hist.length > 26) e.hist.pop();
  }
  setTrail(id, cols) {
    const e = this.balls.get(id);
    if (e) e.trail = cols.map(c => new THREE.Color(c));
  }
  _drawTrails() {
    let k = 0;
    for (const e of this.balls.values())
      if (e.trail)
        for (let i = 1; i < e.hist.length; i++) {
          const p = e.hist[i];
          if (!p) continue;
          const u = i / 26,
            s = (1 - u) * 0.8;
          tmpM.makeScale(s, s, s).setPosition(p[0], p[1], p[2]);
          this.trail.setMatrixAt(k, tmpM);
          const f = u * (e.trail.length - 1),
            a = Math.floor(f);
          tmpC.copy(e.trail[a]).lerp(e.trail[Math.min(a + 1, e.trail.length - 1)], f - a);
          this.trail.setColorAt(k++, tmpC);
          if (k >= 180) break;
        }
    this.trail.count = k;
    this.trail.instanceMatrix.needsUpdate = true;
    if (this.trail.instanceColor) this.trail.instanceColor.needsUpdate = true;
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
    this.trail = new THREE.InstancedMesh(
      new THREE.SphereGeometry(BALL_R * 0.95, 10, 8),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.35, depthWrite: false }),
      200,
    );
    this.trail.frustumCulled = false;
    this.trail.count = 0;
    this.scene.add(this.trail);
    const n = 320;
    this.fxM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), n);
    this.fxM.frustumCulled = false;
    this.parts = [...Array(n)].map(() => ({ life: 0, p: V(), v: V(), r: 0, s: 0, c: new THREE.Color(), g: 0, flat: 1 }));
    this.pi = 0;
    this.scene.add(this.fxM);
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
    for (const p of this.parts) p.life = 0;
  }
  burst(p, n, cols, o = {}) {
    for (let i = 0; i < n; i++) {
      const q = this.parts[(this.pi = (this.pi + 1) % this.parts.length)],
        a = Math.random() * 6.283,
        s = (o.v ?? 2) * (0.4 + Math.random() * 0.8);
      q.p.set(p[0], p[1], p[2]);
      q.v.set(Math.cos(a) * s, (o.up ?? 3) * (0.4 + Math.random() * 0.8), Math.sin(a) * s);
      q.life = q.max = (o.life ?? 0.7) * (0.6 + Math.random() * 0.6);
      q.s = (o.s ?? 0.08) * (0.6 + Math.random() * 0.8);
      q.g = o.g ?? 9;
      q.c.set(cols[i % cols.length]);
      q.flat = o.flat ? 0.15 : 1;
      q.r = Math.random() * 6;
    }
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
    this.parts.forEach((q, i) => {
      if (q.life > 0) {
        q.life -= dt;
        q.v.y -= q.g * dt;
        q.p.addScaledVector(q.v, dt);
        q.r += dt * 9;
        const s = q.s * Math.min(1, (q.life / q.max) * 2.5);
        tmpQ.setFromEuler(new THREE.Euler(q.r, q.r * 0.7, 0));
        tmpM.compose(q.p, tmpQ, V(s, s * q.flat, s));
        this.fxM.setColorAt(i, q.c);
      } else tmpM.makeScale(0, 0, 0);
      this.fxM.setMatrixAt(i, tmpM);
    });
    this.fxM.instanceMatrix.needsUpdate = true;
    if (this.fxM.instanceColor) this.fxM.instanceColor.needsUpdate = true;
    for (const r of this.rings)
      if (r.visible) {
        r.life += dt * 2;
        const s = r.sz * (0.2 + r.life);
        r.scale.set(s, 1, s);
        r.material.opacity = 1 - r.life;
        if (r.life >= 1) r.visible = false;
      }
    this._drawTrails();
    this._camera(dt);
    this.r.render(this.scene, this.cam);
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
    this.sky.position.copy(this.cam.position);
    this.sun.target.position.copy(c.tgt);
    this.sun.position.set(c.tgt.x + 11, c.tgt.y + 22, c.tgt.z + 9);
  }
  project(p) {
    const v = V(p[0], p[1], p[2]).project(this.cam);
    return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight, ok: v.z < 1 };
  }
}
