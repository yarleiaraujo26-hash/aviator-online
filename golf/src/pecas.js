// Desenho e animação das peças do construtor (course.pecas) e das moedas.
// Cada peça anima só em função de T (tempo do buraco) e do estado da bola do jogador (course.viewer).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { padrao } from './visual/materiais.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const RAD = Math.PI / 180;
const FERRO = 0x5b6577,
  OURO = 0xffc83d,
  BRANCO = 0xfff6e4,
  VERM = 0xf0463c;
export const CORES_ID = [0xffffff, 0x2fd07a, 0xff9d2e, 0xb06bff, 0x2fb4ff, 0xff5fa8];
const CORES_PORTAL = [
  [0x37b6ff, 0xff8a1f],
  [0x9b6bff, 0x2fd07a],
  [0xff5fa8, 0xffd23f],
];
const cor = new THREE.Color(),
  cor2 = new THREE.Color(),
  M4 = new THREE.Matrix4(),
  Q0 = new THREE.Quaternion(),
  EU = new THREE.Euler(),
  A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  CIMA = new THREE.Vector3(0, 1, 0);
const mistura = (a, b, k) => cor.set(a).lerp(cor2.set(b), k).getHex();
const suave = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

// ---------- geometria pintada por vértice: uma malha por parte móvel ----------
function tinta(g, hex) {
  g = g.index ? g.toNonIndexed() : g;
  const n = g.attributes.position.count,
    k = new Float32Array(n * 3);
  cor.set(hex);
  for (let i = 0; i < n; i++) k.set([cor.r, cor.g, cor.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(k, 3));
  g.deleteAttribute('uv');
  return g;
}
// Caixa de quinas chanfradas com sombreado suave: parece arredondada e tem 44 triângulos, contra 300 da RoundedBox.
function chanfro(w, h, d, r) {
  const pos = [],
    nor = [],
    H = [w / 2, h / 2, d / 2],
    // canto do lado s, visto da face do eixo e
    v = (s, e) => {
      for (let i = 0; i < 3; i++) {
        pos.push(s[i] * (H[i] - (i === e ? 0 : r)));
        nor.push(i === e ? s[i] : 0);
      }
    },
    // o sentido de cada triângulo sai do lado para onde ele deve olhar
    tri = (a, b, c) => {
      const p = [a, b, c].map(([s, e]) => s.map((k, i) => k * (H[i] - (i === e ? 0 : r)))),
        o = [0, 1, 2].map(i => a[0][i] + b[0][i] + c[0][i]),
        u = [0, 1, 2].map(i => p[1][i] - p[0][i]),
        t = [0, 1, 2].map(i => p[2][i] - p[0][i]),
        k = o[0] * (u[1] * t[2] - u[2] * t[1]) + o[1] * (u[2] * t[0] - u[0] * t[2]) + o[2] * (u[0] * t[1] - u[1] * t[0]);
      for (const q of k > 0 ? [a, b, c] : [a, c, b]) v(...q);
    };
  for (let e = 0; e < 3; e++) {
    const f = (e + 1) % 3,
      g = (e + 2) % 3,
      s = (x, y, z) => {
        const q = [0, 0, 0];
        q[e] = x;
        q[f] = y;
        q[g] = z;
        return q;
      };
    for (const x of [-1, 1]) {
      tri([s(x, -1, -1), e], [s(x, 1, -1), e], [s(x, 1, 1), e]);
      tri([s(x, -1, -1), e], [s(x, 1, 1), e], [s(x, -1, 1), e]);
      // quina entre a face e e a face f, ao longo de g
      for (const y of [-1, 1]) {
        tri([s(x, y, -1), e], [s(x, y, 1), e], [s(x, y, 1), f]);
        tri([s(x, y, -1), e], [s(x, y, 1), f], [s(x, y, -1), f]);
        if (!e) for (const z of [-1, 1]) tri([s(x, y, z), 0], [s(x, y, z), 1], [s(x, y, z), 2]);
      }
    }
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return G;
}
// No Leve a quina é viva: 12 triângulos.
let LEVE = false;
const cx = (w, h, d, x, y, z, hex, r = 0.03) =>
  tinta((LEVE ? new THREE.BoxGeometry(w, h, d) : chanfro(w, h, d, Math.min(r, w * 0.4, h * 0.4, d * 0.4))).translate(x, y, z), hex);
const cil = (r0, r1, h, x, y, z, hex, n = 20) => tinta(new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z), hex);
const deitado = (r, w, x, y, z, hex, n = 20) => tinta(new THREE.CylinderGeometry(r, r, w, n).rotateZ(Math.PI / 2).translate(x, y, z), hex);
const anel = (r, t, x, y, z, hex) => tinta(new THREE.TorusGeometry(r, t, 10, 36).rotateX(Math.PI / 2).translate(x, y, z), hex);

function textura(w, h, f) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const guardadas = {};
const tex = (k, w, h, f) => (guardadas[k] ||= Object.assign(textura(w, h, f), { fica: true }));

export function desenhaPecas(stage, W, course) {
  LEVE = !stage.quality;
  const L = stage.look,
    pintado = padrao(stage, { vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }),
    ball = () => course.viewer?.ball,
    ctx = { stage, W, course, L, pintado, ball, tem: id => !!((ball()?.p.sw || 0) & (1 << id)) };
  // malha pintada, com sombra
  ctx.malha = (gs, pai, mat = pintado) => {
    const o = new THREE.Mesh(gs.length > 1 ? mergeGeometries(gs) : gs[0], mat);
    o.castShadow = o.receiveShadow = true;
    pai.add(o);
    return o;
  };
  ctx.grupo = (d, pai = W) => {
    const g = new THREE.Group();
    g.position.set(d.x, d.y, d.z);
    g.rotation.order = 'YXZ';
    g.rotation.y = -d.h * RAD;
    pai.add(g);
    return g;
  };
  // grupo que segue o movimento f(T) da peça
  ctx.movel = d => {
    const g = ctx.grupo(d);
    ctx.anima((dt, T) => {
      const q = d.f(T);
      g.position.set(d.x + (q.p?.[0] || 0), d.y + (q.p?.[1] || 0), d.z + (q.p?.[2] || 0));
      g.rotation.set(q.rx || 0, -d.h * RAD + (q.ry || 0), 0);
    });
    return g;
  };
  ctx.anima = f => stage.anim.push(f);
  // enfeite colado no piso, sem brigar com a grama
  ctx.piso = (geo, mat, pai, y = 0.012) => {
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = mat.polygonOffsetUnits = -3;
    const o = new THREE.Mesh(geo.rotateX(-Math.PI / 2), mat);
    o.position.y = y;
    o.receiveShadow = true;
    pai.add(o);
    return o;
  };
  for (const d of course.pecas) DESENHO[d.type]?.(d, ctx);
  if (course.coinList.length) moedas(ctx);
}

const luz = hex => new THREE.MeshBasicMaterial({ color: hex, transparent: true });

// tábuas atravessadas com duas faixas de ferro e corrimão
function tabuado(w, L, z0, o = {}) {
  const n = Math.max(3, Math.round(L / 0.34)),
    s = L / n,
    a = o.cor || 0xc98f55,
    g = [];
  for (let i = 0; i < n; i++) g.push(cx(w, 0.12, s - 0.025, 0, -0.062, z0 - s * (i + 0.5), i % 2 ? a : mistura(a, 0x5b3417, 0.16), 0.02));
  g.push(cx(w - 0.1, 0.05, L - 0.04, 0, -0.14, z0 - L / 2, 0x7a4f2c));
  if (o.rail !== false)
    for (const x of [-1, 1]) {
      g.push(cx(0.12, 0.2, L - 0.1, x * (w / 2 - 0.06), 0.1, z0 - L / 2, o.trilho || VERM));
      for (const k of [0.04, 0.96]) g.push(cx(0.15, 0.24, 0.12, x * (w / 2 - 0.06), 0.11, z0 - L * k, OURO));
    }
  return g;
}

const DESENHO = {
  gate(d, c) {
    const G = c.grupo(d),
      M = c.movel(d),
      x = d.w / 2 + 0.12,
      st = [cx(d.w, 0.02, 0.3, 0, 0.004, 0, 0x20242c, 0.005)];
    for (const s of [-1, 1])
      st.push(
        cx(0.28, 1.02, 0.36, s * x, 0.4, 0, L0(c)),
        cx(0.34, 0.1, 0.42, s * x, 0.94, 0, BRANCO),
        cil(0.1, 0.12, 0.06, s * x, 1.0, 0, FERRO),
      );
    c.malha(st, G);
    // grade: travessa listrada e barras
    const bar = [cx(d.w - 0.02, 0.1, 0.16, 0, 0.55, 0, OURO), cx(d.w - 0.02, 0.08, 0.14, 0, 0.12, 0, FERRO)],
      n = Math.round(d.w / 0.24);
    for (let i = 0; i < n; i++) {
      const px = -d.w / 2 + (d.w * (i + 0.5)) / n;
      bar.push(cx(0.09, 0.6, 0.1, px, 0.29, 0, i % 2 ? VERM : BRANCO));
    }
    c.malha(bar, M);
    const m = luz(0x2fd07a);
    G.add(new THREE.Mesh(mergeGeometries([-1, 1].map(s => new THREE.SphereGeometry(0.09, 12, 8).translate(s * x, 1.07, 0))), m));
    c.anima((dt, T) => {
      // amarelo quando falta menos de 0,6 s para fechar
      const a = d.k(T) > 0.5,
        b = d.k(T + 0.6) > 0.5;
      m.color.set(a ? (b ? 0x2fe07a : 0xffd23f) : 0xff4a3d);
    });
  },

  drawbridge(d, c) {
    const M = c.movel(d),
      G = c.grupo(d),
      x = d.w / 2 + 0.12,
      H = 1.25,
      st = [deitado(0.09, d.w + 0.5, 0, -0.1, 0.02, FERRO, 12)];
    c.malha(tabuado(d.w, d.L - 0.02, 0, { rail: d.rail }), M);
    for (const s of [-1, 1])
      st.push(
        cx(0.26, H + 0.4, 0.28, s * x, H / 2 - 0.2, 0.16, L0(c)),
        cx(0.34, 0.12, 0.36, s * x, H + 0.05, 0.16, BRANCO),
        deitado(0.13, 0.12, s * x, H - 0.12, 0.05, FERRO, 14),
      );
    c.malha(st, G);
    // correntes do poste até a ponta
    const cg = new THREE.CylinderGeometry(0.022, 0.022, 1, 6),
      cm = padrao(c.stage, { color: 0x39414f, metalness: 0.4, roughness: 0.5 }),
      cs = [-1, 1].map(s => {
        const o = new THREE.Mesh(cg, cm);
        o.castShadow = true;
        G.add(o);
        return [o, s];
      });
    c.anima((dt, T) => {
      const r = d.f(T).rx,
        k = d.L * 0.9;
      for (const [o, s] of cs) {
        A.set(s * x, H - 0.12, 0.02);
        B.set(s * (d.w / 2 - 0.06), Math.sin(r) * k + 0.15, -Math.cos(r) * k);
        entre(o, A, B);
      }
    });
  },

  blink(d, c) {
    const G = c.grupo(d),
      m = padrao(c.stage, { color: 0x35c9ee, emissive: 0x0b7fb0, roughness: 0.35, transparent: true }),
      T0 = new THREE.Group();
    T0.position.set(0, 0, -d.L / 2);
    G.add(T0);
    const p = new THREE.Mesh(new RoundedBoxGeometry(d.w, 0.2, d.L - 0.04, 2, 0.05).translate(0, -0.1, 0), m);
    p.castShadow = p.receiveShadow = true;
    T0.add(p);
    const lm = luz(0xffffff),
      marca = c.piso(
        new THREE.PlaneGeometry(d.w - 0.3, d.L - 0.34),
        new THREE.MeshBasicMaterial({
          transparent: true,
          map: tex('placa', 128, 128, (g, w) => {
            g.strokeStyle = '#ffffff';
            g.lineWidth = 7;
            g.beginPath();
            g.roundRect(6, 6, w - 12, w - 12, 18);
            g.stroke();
            g.lineWidth = 5;
            g.beginPath();
            g.arc(64, 64, 22, 0, 7);
            g.moveTo(64, 50);
            g.lineTo(64, 64);
            g.lineTo(74, 70);
            g.stroke();
          }),
        }),
        T0,
        0.006,
      );
    // contorno que fica mesmo com a placa apagada
    const q = [];
    for (const s of [-1, 1])
      q.push(
        new THREE.BoxGeometry(d.w, 0.03, 0.04).translate(0, -0.03, (s * (d.L - 0.08)) / 2),
        new THREE.BoxGeometry(0.04, 0.03, d.L - 0.04).translate((s * (d.w - 0.04)) / 2, -0.03, 0),
      );
    const borda = new THREE.Mesh(mergeGeometries(q), lm);
    borda.position.z = -d.L / 2;
    G.add(borda);
    c.anima((dt, T) => {
      const l = d.left(T),
        fim = l > 0 && l < 0.9,
        pisca = fim && Math.sin(l * l * 38 + 1) > 0.2;
      T0.visible = l > 0;
      m.color.set(pisca ? 0xff6a4d : 0x35c9ee);
      m.emissive.set(pisca ? 0xb02a10 : 0x0b7fb0);
      T0.position.y = fim ? -0.012 * Math.random() : 0;
      m.opacity = 1;
      marca.material.opacity = 0.85;
      lm.opacity = l > 0 ? 0 : 0.3 + 0.6 * suave(1 + l / 0.7);
      lm.color.set(l < -0.7 ? 0xffffff : 0x7fe6ff);
    });
  },

  lift(d, c) {
    const M = c.movel(d),
      g = [cx(d.w - 0.06, d.H - 0.12, d.L - 0.1, 0, -d.H / 2 - 0.05, -d.L / 2, FERRO, 0.04)];
    for (let y = -0.3; y > -d.H; y -= 0.34) g.push(cx(d.w, 0.07, d.L - 0.05, 0, y, -d.L / 2, 0x8893a6, 0.02));
    g.push(cx(d.w, 0.12, d.L - 0.04, 0, -0.06, -d.L / 2, 0xe9edf3));
    for (const s of [-1, 1]) {
      g.push(cx(0.12, 0.24, d.L - 0.1, s * (d.w / 2 - 0.06), 0.12, -d.L / 2, OURO));
      for (let i = 0; i < 4; i++) g.push(cx(0.125, 0.1, 0.16, s * (d.w / 2 - 0.06), 0.13, -d.L * (0.14 + i * 0.24), 0x33343c, 0.01));
    }
    c.malha(g, M);
    const s = Math.min(d.w, d.L) * 0.55,
      seta = c.piso(
        new THREE.PlaneGeometry(s, s),
        new THREE.MeshBasicMaterial({
          transparent: true,
          map: tex('sobe', 128, 128, g => {
            g.fillStyle = '#2f8bff';
            for (const y of [12, 58]) {
              g.beginPath();
              g.moveTo(14, y + 46);
              g.lineTo(64, y);
              g.lineTo(114, y + 46);
              g.lineTo(114, y + 24 + 34);
              g.lineTo(64, y + 24);
              g.lineTo(14, y + 58);
              g.fill();
            }
          }),
        }),
        M,
        0.008,
      );
    seta.position.z = -d.L / 2;
    c.anima((dt, T) => {
      const v = d.f(T + 0.05).p[1] - d.f(T).p[1];
      seta.material.opacity = Math.abs(v) > 1e-4 ? 0.55 + 0.45 * Math.sin(T * 12) : 0.9;
      seta.rotation.y = v < -1e-4 ? Math.PI : 0;
    });
  },
  muro(d, c) {
    const h = Math.abs(d.hw);
    c.malha([cx(d.w, h, 0.16, 0, h / 2 - 0.34, -d.off, c.L.skirt)], c.grupo(d));
  },

  rocker(d, c) {
    c.malha(tabuado(d.w, d.L - 0.02, d.L / 2, { trilho: 0x2f8bff }), c.movel(d));
    const h = d.y - c.course.killY + 0.3,
      g = [deitado(0.12, d.w + 0.24, 0, -0.2, 0, FERRO, 14)];
    for (const s of [-1, 1])
      g.push(cil(0.1, 0.3, h, s * (d.w / 2 + 0.02), -0.2 - h / 2, 0, L0(c), 4), deitado(0.17, 0.1, s * (d.w / 2 + 0.1), -0.2, 0, OURO, 16));
    c.malha(g, c.grupo(d));
  },

  turnbridge(d, c) {
    const M = c.movel(d),
      G = c.grupo(d),
      g = tabuado(d.w, d.L, d.L / 2, { trilho: 0x1fae63 });
    g.push(cil(0.2, 0.2, 0.012, 0, 0.004, 0, OURO, 24));
    c.malha(g, M);
    const h = d.y - c.course.killY + 0.2;
    c.malha([cil(0.34, 0.5, h, 0, -0.17 - h / 2, 0, L0(c), 12), cil(0.42, 0.42, 0.1, 0, -0.2, 0, FERRO)], G);
  },

  roller(d, c) {
    const M = new THREE.Group(),
      P = new THREE.Group(),
      r = d.r,
      g = [deitado(r - 0.03, d.w - 0.04, 0, 0, 0, 0x6d788c, 28)],
      n = 10;
    for (let i = 0; i < n; i++)
      g.push(cx(d.w - 0.16, 0.07, 0.13, 0, r - 0.03, 0, i % 2 ? OURO : 0x33343c, 0.02).rotateX((i / n) * Math.PI * 2));
    for (const s of [-1, 1])
      g.push(deitado(r, 0.08, s * (d.w / 2 - 0.05), 0, 0, VERM, 28), deitado(0.13, 0.05, s * (d.w / 2), 0, 0, BRANCO, 16));
    c.malha(g, M);
    P.rotation.y = -d.h * RAD;
    P.add(M);
    c.W.add(P);
    const h = d.h * RAD;
    c.anima((dt, T) => {
      const k = d.f(T);
      P.position.set(d.x + Math.sin(h) * k, d.y + r + 0.01, d.z - Math.cos(h) * k);
      M.rotation.x = -k / r;
    });
  },

  tunnel(d, c) {
    const G = c.grupo(d),
      R = d.w / 2 + 0.26,
      alt = 1.32,
      m = padrao(c.stage, { vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, transparent: true, forceSinglePass: true }),
      n = Math.max(2, Math.round(d.L / 0.7)),
      g = [];
    // abóbada em gomos de duas cores
    for (let i = 0; i < n; i++)
      g.push(
        tinta(
          new THREE.CylinderGeometry(1, 1, d.L / n, 22, 1, true, -Math.PI / 2, Math.PI)
            .rotateX(-Math.PI / 2)
            .scale(R, alt - 0.25, 1)
            .translate(0, 0.25, -(d.L * (i + 0.5)) / n),
          i % 2 ? L0(c) : mistura(L0(c), 0xffffff, 0.3),
        ),
      );
    const v = c.malha(g, G, m),
      a = [];
    for (const z of [0, -d.L]) {
      a.push(tinta(new THREE.TorusGeometry(1, 0.075, 8, 28, Math.PI).scale(R + 0.03, alt - 0.22, 1.6).translate(0, 0.25, z), OURO));
      for (const s of [-1, 1]) a.push(cx(0.24, 0.62, 0.26, s * (R + 0.02), 0.05, z, OURO));
    }
    c.malha(a, G);
    const h = d.h * RAD;
    let o = 1;
    c.anima(dt => {
      const b = c.ball()?.p;
      let dentro = false;
      if (b) {
        const x = b[0] - d.x,
          z = b[2] - d.z,
          f = x * Math.sin(h) - z * Math.cos(h),
          l = x * Math.cos(h) + z * Math.sin(h);
        dentro = f > -0.5 && f < d.L + 0.5 && Math.abs(l) < R && Math.abs(b[1] - d.y) < 1.2;
      }
      o += ((dentro ? 0.28 : 1) - o) * Math.min(1, dt * 7);
      m.opacity = o;
      m.depthWrite = o > 0.9;
      v.castShadow = o > 0.6;
    });
  },

  carousel(d, c) {
    const G = new THREE.Group();
    G.position.set(d.x, d.y, d.z);
    c.W.add(G);
    const dir = Math.sign(d.w),
      t = tex('gira' + dir, 512, 512, (g, w) => {
        g.translate(w / 2, w / 2);
        const R = w / 2;
        for (let i = 0; i < 12; i++) {
          g.fillStyle = i % 2 ? '#ffb347' : '#ffe2a6';
          g.beginPath();
          g.moveTo(0, 0);
          g.arc(0, 0, R, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6 + 0.01);
          g.fill();
        }
        g.strokeStyle = '#d9543a';
        g.lineWidth = 26;
        g.beginPath();
        g.arc(0, 0, R - 13, 0, 7);
        g.stroke();
        g.strokeStyle = g.fillStyle = '#ffffff';
        g.lineWidth = 20;
        for (let i = 0; i < 3; i++) {
          g.save();
          g.rotate((i * Math.PI * 2) / 3);
          g.scale(1, dir);
          g.beginPath();
          g.arc(0, 0, R * 0.62, 0, 1.1);
          g.stroke();
          g.translate(Math.cos(1.1) * R * 0.62, Math.sin(1.1) * R * 0.62);
          g.rotate(1.1);
          g.beginPath();
          g.moveTo(-30, -2);
          g.lineTo(30, -2);
          g.lineTo(0, 38);
          g.fill();
          g.restore();
        }
        g.fillStyle = '#d9543a';
        g.beginPath();
        g.arc(0, 0, 44, 0, 7);
        g.fill();
        g.fillStyle = '#ffe2a6';
        g.beginPath();
        g.arc(0, 0, 24, 0, 7);
        g.fill();
      });
    const o = c.piso(new THREE.CircleGeometry(d.r, 56), padrao(c.stage, { map: t, roughness: 0.7 }), G);
    c.piso(new THREE.RingGeometry(d.r, d.r + 0.07, 56), padrao(c.stage, { color: FERRO }), G, 0.01);
    c.anima((dt, T) => (o.rotation.y = -d.w * T));
  },

  thin(d, c) {
    const G = c.grupo(d),
      t = tex('trinca', 256, 256, (g, w) => {
        g.fillStyle = '#9fe2f7';
        g.fillRect(0, 0, w, w);
        let s = 9;
        const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 26; i++) {
          let x = r() * w,
            y = r() * w,
            a = r() * 7;
          g.strokeStyle = i % 3 ? 'rgba(255,255,255,.9)' : 'rgba(46,120,170,.55)';
          g.lineWidth = 1 + r() * 2.4;
          g.beginPath();
          g.moveTo(x, y);
          for (let k = 0; k < 6; k++) {
            a += (r() - 0.5) * 1.3;
            g.lineTo((x += Math.cos(a) * 20), (y += Math.sin(a) * 20));
          }
          g.stroke();
        }
      }).clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(d.hx * 0.6, d.hz * 0.6);
    t.needsUpdate = true;
    const m = padrao(c.stage, { map: t, roughness: 0.08, emissive: 0xff2a10, emissiveIntensity: 0 });
    c.piso(new THREE.PlaneGeometry(d.hx * 2, d.hz * 2), m, G);
    // borda de aviso
    const q = [];
    for (const s of [-1, 1])
      q.push(
        new THREE.PlaneGeometry(d.hx * 2, 0.09).translate(0, s * (d.hz - 0.045), 0),
        new THREE.PlaneGeometry(0.09, d.hz * 2).translate(s * (d.hx - 0.045), 0, 0),
      );
    c.piso(mergeGeometries(q), new THREE.MeshBasicMaterial({ color: 0xff7a3d }), G, 0.016);
    const h = d.h * RAD;
    c.anima(dt => {
      // avermelha quando a bola está devagar demais em cima
      const b = c.ball();
      let k = 0;
      if (b && !b.rest) {
        const x = b.p[0] - d.x,
          z = b.p[2] - d.z;
        if (
          Math.abs(x * Math.cos(h) + z * Math.sin(h)) < d.hx &&
          Math.abs(z * Math.cos(h) - x * Math.sin(h)) < d.hz &&
          Math.abs(b.p[1] - d.y) < 0.4
        )
          k = Math.max(0, Math.min(1, 1 - (Math.hypot(b.v[0], b.v[2]) - d.min) / 2));
      }
      m.emissiveIntensity += (k * 0.8 - m.emissiveIntensity) * Math.min(1, dt * 10);
    });
  },

  magnet(d, c) {
    const G = new THREE.Group(),
      puxa = d.f > 0,
      hex = puxa ? 0xff5a5f : 0x37b6ff;
    G.position.set(d.x, d.y, d.z);
    c.W.add(G);
    if (d.post) {
      const g = [cil(0.22, 0.26, 0.34, 0, 0.17, 0, FERRO), anel(0.23, 0.035, 0, 0.34, 0, OURO)];
      c.malha(g, G);
      const T = new THREE.Group(),
        p = [];
      if (puxa) {
        p.push(tinta(new THREE.TorusGeometry(0.2, 0.085, 12, 24, Math.PI).rotateZ(Math.PI), VERM));
        for (const s of [-1, 1]) p.push(cil(0.085, 0.085, 0.16, s * 0.2, 0.08, 0, VERM), cil(0.087, 0.087, 0.1, s * 0.2, 0.2, 0, BRANCO));
      } else {
        p.push(tinta(new THREE.SphereGeometry(0.19, 20, 14), BRANCO));
        for (const y of [-0.12, 0, 0.12]) p.push(anel(Math.sqrt(0.0484 - y * y) + 0.01, 0.028, 0, y, 0, hex));
      }
      c.malha(p, T);
      T.position.y = 0.72;
      G.add(T);
      c.anima((dt, t) => {
        T.rotation.y = t * 1.4;
        T.position.y = 0.72 + 0.04 * Math.sin(t * 3);
      });
    }
    // ondas no chão, só onde há piso: fecham quando puxa, abrem quando empurra
    const p = [],
      e = 0.16,
      n = Math.ceil(d.r / e);
    for (let i = -n; i < n; i++)
      for (let j = -n; j < n; j++) {
        const x = (i + 0.5) * e,
          z = (j + 0.5) * e;
        if (Math.hypot(x, z) > d.r + e || !temPiso(c.course, d.x + x, d.y, d.z + z)) continue;
        const a = i * e,
          b = j * e;
        p.push(a, 0, b, a, 0, b + e, a + e, 0, b + e, a, 0, b, a + e, 0, b + e, a + e, 0, b);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      uniforms: { c: { value: new THREE.Color(hex) }, r: { value: d.r }, f: { value: 0 }, k: { value: 1 } },
      vertexShader: 'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 q;uniform vec3 c;uniform float r,f,k;void main(){float d=length(q)/r;if(d>1.)discard;
        float w=fract(d*3.+f),o=smoothstep(.0,.08,w)*smoothstep(.34,.2,w);
        gl_FragColor=vec4(mix(c,vec3(1.),o*.35),(.16+o*.62*k*(1.-d*.55))*smoothstep(1.,.97,d)+.5*smoothstep(.965,.98,d));
        #include <colorspace_fragment>
        }`,
    });
    const o = new THREE.Mesh(g, m);
    o.position.y = 0.014;
    G.add(o);
    c.anima((dt, T) => {
      m.uniforms.k.value = d.period ? Math.max(0, Math.sin((T / d.period) * Math.PI * 2)) : 1;
      m.uniforms.f.value = T * 1.1 * (puxa ? 1 : -1);
    });
  },

  button(d, c) {
    const G = new THREE.Group(),
      hex = CORES_ID[d.id % CORES_ID.length];
    G.position.set(d.x, d.y, d.z);
    c.W.add(G);
    c.piso(new THREE.RingGeometry(d.r * 0.78, d.r, 36), padrao(c.stage, { color: 0x39414f }), G, 0.012);
    const m = padrao(c.stage, { color: hex, emissive: hex, emissiveIntensity: 0.35, roughness: 0.4 }),
      cap = new THREE.Mesh(new THREE.CylinderGeometry(d.r * 0.74, d.r * 0.78, 0.07, 32), m),
      fm = new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        alphaMap: tex('feixe', 4, 64, (g, w, h) => {
          const q = g.createLinearGradient(0, 0, 0, h);
          q.addColorStop(0, '#000');
          q.addColorStop(1, '#fff');
          g.fillStyle = q;
          g.fillRect(0, 0, w, h);
        }),
      }),
      fx = new THREE.Mesh(new THREE.CylinderGeometry(d.r * 0.7, d.r * 0.7, 1.3, 28, 1, true).translate(0, 0.65, 0), fm);
    G.add(cap, fx);
    let k = 0;
    c.anima((dt, T) => {
      const on = c.tem(d.id);
      k += ((on ? 1 : 0) - k) * Math.min(1, dt * 12);
      cap.position.y = 0.012 - 0.034 * k;
      m.emissiveIntensity = on ? 0.9 : 0.3 + 0.25 * Math.sin(T * 4);
      fm.opacity = (0.4 + 0.12 * Math.sin(T * 4)) * (1 - k);
      fx.visible = k < 0.98;
    });
  },

  door(d, c) {
    const G = c.grupo(d),
      hex = CORES_ID[d.id % CORES_ID.length],
      x = d.w / 2 + 0.12,
      st = [cx(d.w, 0.02, 0.3, 0, 0.004, 0, 0x20242c, 0.005)];
    for (const s of [-1, 1])
      st.push(
        cx(0.28, 1.0, 0.38, s * x, 0.38, 0, 0x39414f),
        cx(0.32, 0.12, 0.42, s * x, 0.9, 0, hex),
        cx(0.3, 0.1, 0.4, s * x, 0.42, 0, hex),
      );
    c.malha(st, G);
    // painel maciço com cadeado na cor do interruptor
    const P = new THREE.Group();
    G.add(P);
    const g = [cx(d.w, 0.6, 0.16, 0, 0.3, 0, mistura(hex, 0x1b2130, 0.25))];
    for (const y of [0.1, 0.5]) g.push(cx(d.w, 0.07, 0.22, 0, y, 0, mistura(hex, 0xffffff, 0.35)));
    for (const s of [-1, 1])
      g.push(
        cx(0.3, 0.24, 0.03, 0, 0.26, s * 0.105, BRANCO),
        tinta(new THREE.TorusGeometry(0.085, 0.024, 8, 18, Math.PI).translate(0, 0.38, s * 0.105), BRANCO),
        cx(0.05, 0.1, 0.02, 0, 0.26, s * 0.124, 0x39414f, 0.01),
      );
    c.malha(g, P);
    let k = 0;
    c.anima(dt => {
      k += ((c.tem(d.id) ? 1 : 0) - k) * Math.min(1, dt * 7);
      P.position.y = -0.68 * k;
      P.visible = k < 0.97;
    });
  },

  swbridge(d, c) {
    const G = c.grupo(d),
      hex = CORES_ID[d.id % CORES_ID.length],
      P = new THREE.Group(),
      m = luz(hex),
      q = [],
      n = Math.round(d.L / 0.4);
    G.add(P);
    c.malha(tabuado(d.w, d.L - 0.02, 0, { trilho: hex, cor: mistura(hex, 0xffffff, 0.6) }), P);
    // antes de acionar: tracejado na cor do interruptor
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) q.push(new THREE.BoxGeometry(0.06, 0.04, 0.22).translate(s * (d.w / 2 - 0.05), 0, -(d.L * (i + 0.5)) / n));
    const o = new THREE.Mesh(mergeGeometries(q), m);
    G.add(o);
    let k = 0;
    c.anima((dt, T) => {
      const on = c.tem(d.id);
      k = on ? Math.min(1, k + dt * 3.5) : 0;
      P.visible = k > 0.01;
      P.scale.z = Math.max(0.01, suave(k));
      o.visible = !on;
      m.opacity = 0.55 + 0.35 * Math.sin(T * 4);
    });
  },

  cannon(d, c) {
    const G = new THREE.Group(),
      Y = new THREE.Group(),
      C = new THREE.Group();
    G.position.set(d.x, d.y, d.z);
    c.W.add(G);
    G.add(Y);
    Y.add(C);
    c.malha([anel(0.52, 0.07, 0, 0.03, 0, OURO)], G);
    c.piso(new THREE.CircleGeometry(0.5, 32), new THREE.MeshBasicMaterial({ color: 0x10151f }), G);
    // berço
    const b = [];
    for (const s of [-1, 1])
      b.push(
        cx(0.12, 0.62, 0.42, s * 0.4, 0.34, 0.05, L0(c)),
        deitado(0.13, 0.07, s * 0.48, 0.55, 0, OURO, 16),
        deitado(0.2, 0.09, s * 0.5, 0.18, 0.2, 0x7a4f2c, 16),
      );
    c.malha(b, Y);
    // cano: perfil torneado apontando para -z
    const pf = [
      [0, -0.46],
      [0.2, -0.42],
      [0.31, -0.24],
      [0.33, 0],
      [0.27, 0.42],
      [0.25, 0.66],
      [0.32, 0.7],
      [0.32, 0.84],
      [0.22, 0.86],
      [0.2, 0.5],
    ].map(p => new THREE.Vector2(...p));
    c.malha(
      [
        tinta(new THREE.LatheGeometry(pf, 28).rotateX(-Math.PI / 2), 0x343c4c),
        tinta(new THREE.TorusGeometry(0.335, 0.035, 8, 28).translate(0, 0, 0), OURO),
        tinta(new THREE.TorusGeometry(0.29, 0.03, 8, 28).translate(0, 0, -0.42), OURO),
        tinta(new THREE.SphereGeometry(0.09, 12, 10).translate(0, 0, 0.5), OURO),
      ],
      C,
    );
    C.position.y = 0.58;
    // alvo no chão onde a bola vai cair
    const am = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.8, depthWrite: false }),
      alvo = new THREE.Mesh(
        mergeGeometries([new THREE.RingGeometry(0.42, 0.52, 36), new THREE.CircleGeometry(0.12, 20)]).rotateX(-Math.PI / 2),
        am,
      );
    c.W.add(alvo);
    let k = 0,
      tinha = false;
    c.anima((dt, T) => {
      const a = d.ang(T),
        t = c.ball()?.tele,
        cheio = t?.q === d.q;
      if (tinha && !cheio) k = 1;
      tinha = cheio;
      k = Math.max(0, k - dt * 2.4);
      Y.rotation.y = -a;
      C.rotation.x = d.elev * RAD;
      const inc = cheio ? 0.05 * (1 + Math.sin(T * 30)) : 0;
      C.scale.set(1 + inc + k * 0.12, 1 + inc + k * 0.12, 1 - k * 0.22);
      alvo.position.set(d.x + Math.sin(a) * d.q.dist, d.y + d.q.dy + 0.02, d.z - Math.cos(a) * d.q.dist);
      am.opacity = cheio ? 1 : 0.55 + 0.2 * Math.sin(T * 4);
      alvo.scale.setScalar(1 + (cheio ? 0.15 * Math.sin(T * 18) : 0));
    });
  },

  portal(d, c) {
    const cs = CORES_PORTAL[d.n % CORES_PORTAL.length];
    [d.a, d.b].forEach((p, i) => {
      const G = c.grupo({ x: p[0], y: p[1], z: p[2], h: p[3] }),
        R = d.r + 0.12,
        g = [
          tinta(new THREE.TorusGeometry(R, 0.075, 12, 40).translate(0, R - 0.06, 0), cs[i]),
          tinta(new THREE.TorusGeometry(R + 0.085, 0.035, 8, 40).translate(0, R - 0.06, 0), BRANCO),
        ];
      for (const s of [-1, 1]) g.push(cx(0.22, 0.24, 0.3, s * (R * 0.72), 0.06, 0, 0x39414f));
      c.malha(g, G);
      const m = new THREE.MeshBasicMaterial({
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
          color: cs[1 - i],
          map: tex('espiral', 256, 256, (g, w) => {
            g.translate(w / 2, w / 2);
            const q = g.createRadialGradient(0, 0, 0, 0, 0, w / 2);
            q.addColorStop(0, 'rgba(255,255,255,1)');
            q.addColorStop(0.5, 'rgba(255,255,255,.75)');
            q.addColorStop(1, 'rgba(255,255,255,.95)');
            g.fillStyle = q;
            g.beginPath();
            g.arc(0, 0, w / 2, 0, 7);
            g.fill();
            for (let k = 0; k < 5; k++) {
              g.strokeStyle = 'rgba(20,24,60,.34)';
              g.lineWidth = 12;
              g.beginPath();
              for (let r = 6; r < w / 2; r += 3) {
                const a = (k * Math.PI * 2) / 5 + r * 0.035;
                g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
              }
              g.stroke();
            }
          }),
        }),
        o = new THREE.Mesh(new THREE.CircleGeometry(R - 0.02, 36), m);
      o.position.y = R - 0.06;
      G.add(o);
      c.piso(
        new THREE.CircleGeometry(R * 1.15, 32),
        new THREE.MeshBasicMaterial({ color: cs[i], transparent: true, opacity: 0.25, depthWrite: false }),
        G,
      );
      c.anima(dt => (o.rotation.z -= dt * 2.6));
    });
  },
};
const L0 = c => c.L.wall;

// há piso da pista bem embaixo de (x,z), na altura y?
function temPiso(c, x, y, z) {
  const T = c.tris;
  for (const i of c.grid.get((Math.floor(x) + 512) * 1024 + (Math.floor(z) + 512)) || []) {
    const o = i * 9;
    if (c.surfs[i] === 4 || Math.abs(T[o + 1] - y) > 0.3) continue;
    const l = (a, b) => (T[b] - T[a]) * (z - T[a + 2]) - (T[b + 2] - T[a + 2]) * (x - T[a]),
      p = l(o, o + 3),
      q = l(o + 3, o + 6),
      r = l(o + 6, o);
    if ((p >= 0 && q >= 0 && r >= 0) || (p <= 0 && q <= 0 && r <= 0)) return true;
  }
  return false;
}

// estica um cilindro unitário entre dois pontos
function entre(o, a, b) {
  o.position.copy(a).add(b).multiplyScalar(0.5);
  const l = a.distanceTo(b);
  o.scale.set(1, l, 1);
  o.quaternion.setFromUnitVectors(
    CIMA,
    b
      .clone()
      .sub(a)
      .divideScalar(l || 1),
  );
}

function moedas(c) {
  const L = c.course.coinList,
    g = mergeGeometries([
      tinta(new THREE.CylinderGeometry(0.2, 0.2, 0.055, LEVE ? 14 : 22).rotateX(Math.PI / 2), 0xffc21f),
      tinta(new THREE.TorusGeometry(0.19, 0.03, LEVE ? 4 : 5, LEVE ? 14 : 22), 0xffe17a),
      cx(0.07, 0.17, 0.075, 0, 0, 0, 0xfff0b0, 0.02),
    ]),
    m = new THREE.InstancedMesh(
      g,
      padrao(c.stage, { vertexColors: true, roughness: 0.28, metalness: 0.25, emissive: 0x8a5200, emissiveIntensity: 0.55 }),
      L.length,
    ),
    k = L.map(() => 0); // 0 na pista, 1 já apanhada
  m.castShadow = true;
  m.frustumCulled = false;
  c.W.add(m);
  c.anima((dt, T) => {
    const got = c.ball()?.got;
    L.forEach((p, i) => {
      k[i] = got?.includes(i) ? Math.min(1, k[i] + dt * 3) : 0;
      const u = k[i],
        s = u < 1 ? 1 + 0.35 * Math.sin(u * Math.PI) - suave(u) : 0;
      A.set(p[0], p[1] + 0.34 + 0.05 * Math.sin(T * 3 + i) + u * 0.8, p[2]);
      Q0.setFromEuler(EU.set(0, T * 2.6 + i * 0.5 + u * 9, 0));
      m.setMatrixAt(i, M4.compose(A, Q0, B.setScalar(Math.max(0, s))));
    });
    m.instanceMatrix.needsUpdate = true;
  });
}
