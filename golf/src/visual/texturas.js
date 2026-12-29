// Texturas geradas em código: ruído repetível, muretas e a mancha macia usada em sombras e partículas.
import * as THREE from 'three';

export const semente = s => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (o.repete) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

let _ruido;
// 256x256 que se repete. R: nuvem larga; G: borda de células (0 na linha); B: fiapos finos; A: nuvem média.
export function ruido() {
  if (_ruido) return _ruido;
  const N = 256,
    d = new Uint8Array(N * N * 4),
    r = semente(4),
    nuvem = per => {
      const g = Float32Array.from({ length: per * per }, r);
      return (x, y) => {
        const X = (x / N) * per,
          Y = (y / N) * per,
          i = X | 0,
          j = Y | 0,
          s = u => u * u * (3 - 2 * u),
          a = s(X - i),
          b = s(Y - j),
          q = (p, w) => g[(p % per) + (w % per) * per];
        return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b;
      };
    },
    [a4, a8, a16, a32, a64] = [4, 8, 16, 32, 64].map(nuvem),
    M = 9,
    ce = [...Array(M * M)].map(() => [0.12 + r() * 0.76, 0.12 + r() * 0.76]),
    fio = new Float32Array(N * N).fill(0.5);
  for (let i = 0; i < 7000; i++) {
    let x = r() * N,
      y = r() * N;
    const a = (r() - 0.5) * 1.5,
      v = r() - 0.5,
      n = 4 + r() * 8;
    for (let k = 0; k < n; k++) {
      const p = (Math.floor(x + N) % N) + (Math.floor(y + N) % N) * N;
      fio[p] += (v + 0.5 - fio[p]) * 0.75;
      x += Math.sin(a);
      y += Math.cos(a);
    }
  }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const X = (x / N) * M,
        Y = (y / N) * M,
        i = X | 0,
        j = Y | 0;
      let f1 = 9,
        f2 = 9;
      for (let v = -1; v < 2; v++)
        for (let u = -1; u < 2; u++) {
          const q = ce[((i + u + M) % M) + ((j + v + M) % M) * M],
            e = Math.hypot(i + u + q[0] - X, j + v + q[1] - Y);
          if (e < f1) {
            f2 = f1;
            f1 = e;
          } else if (e < f2) f2 = e;
        }
      const o = (x + y * N) * 4,
        c = (k, u) => (d[o + k] = Math.max(0, Math.min(255, u * 255)));
      c(0, (a4(x, y) * 0.5 + a8(x, y) * 0.3 + a16(x, y) * 0.2 - 0.5) * 1.5 + 0.5);
      c(1, (f2 - f1) * 1.6);
      c(2, fio[x + y * N]);
      c(3, a16(x, y) * 0.5 + a32(x, y) * 0.3 + a64(x, y) * 0.2);
    }
  const t = (_ruido = new THREE.DataTexture(d, N, N));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  t.fica = true;
  return t;
}

// Distância até a mureta mais próxima, vista de cima. R: distância/1,6; G: altura da mureta.
export function mapaBordas(course) {
  const b = course.bounds,
    x0 = b.x0 - 2,
    z0 = b.z0 - 2,
    W = b.x1 - b.x0 + 4,
    H = b.z1 - b.z0 + 4,
    N = 512,
    d = new Uint8Array(N * N * 2),
    m = new Float32Array(N * N).fill(1.6 * 1.6),
    lo = course.minY - 0.5,
    fx = W / N,
    fz = H / N;
  let hi = lo + 4;
  for (const l of course.bordas) for (const q of l.pts) hi = Math.max(hi, q.p[1] + 0.5);
  const f = hi - lo;
  for (const l of course.bordas) {
    const n = l.pts.length;
    for (let i = 0; i < (l.fecha ? n : n - 1); i++) {
      const A = l.pts[i],
        B = l.pts[(i + 1) % n];
      if (A.u[1] < 0.75 || B.u[1] < 0.75) continue; // looping: a sombra cairia no piso errado
      const [ax, ay, az] = A.p,
        dx = B.p[0] - ax,
        dz = B.p[2] - az,
        L = dx * dx + dz * dz || 1e-6,
        i0 = Math.max(0, Math.floor((Math.min(ax, B.p[0]) - 1.6 - x0) / fx)),
        i1 = Math.min(N - 1, Math.ceil((Math.max(ax, B.p[0]) + 1.6 - x0) / fx)),
        j0 = Math.max(0, Math.floor((Math.min(az, B.p[2]) - 1.6 - z0) / fz)),
        j1 = Math.min(N - 1, Math.ceil((Math.max(az, B.p[2]) + 1.6 - z0) / fz));
      // distância ao quadrado: a raiz fica para o fim, uma por ponto
      for (let j = j0; j <= j1; j++) {
        const pz = z0 + (j + 0.5) * fz - az;
        for (let k = i0; k <= i1; k++) {
          const px = x0 + (k + 0.5) * fx - ax;
          let u = (px * dx + pz * dz) / L;
          u = u < 0 ? 0 : u > 1 ? 1 : u;
          const ex = px - dx * u,
            ez = pz - dz * u,
            e = ex * ex + ez * ez,
            o = k + j * N;
          if (e < m[o]) {
            m[o] = e;
            d[o * 2 + 1] = ((ay + (B.p[1] - ay) * u - lo) / f) * 255;
          }
        }
      }
    }
  }
  for (let i = 0; i < m.length; i++) d[i * 2] = (Math.sqrt(m[i]) / 1.6) * 255;
  const t = new THREE.DataTexture(d, N, N, THREE.RGFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.unpackAlignment = 2;
  t.needsUpdate = true;
  return { uBorda: { value: t }, uBb: { value: new THREE.Vector4(x0, z0, 1 / W, 1 / H) }, uBy: { value: new THREE.Vector2(lo, f) } };
}
export const BORDA = `uniform sampler2D uBorda;uniform vec4 uBb;uniform vec2 uBy;
vec2 borda(vec3 w){vec2 b=texture2D(uBorda,(w.xz-uBb.xy)*uBb.zw).rg;return vec2(b.r*1.6,b.g*uBy.y+uBy.x);}`;

// ---------- muretas ----------
// O perfil da mureta ocupa a altura da textura: 0 a .22 face interna, .22 a .44 topo com quinas, .44 a 1 face externa.
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(),
  claro = (c, k) => mix(c, 0xffffff, k),
  escuro = (c, k) => mix(c, 0x1a1020, k);
const DESENHO = {
  // tábuas com veios e parafusos
  madeira(g, W, H, Y, c, c2, r) {
    const tabua = (v0, v1, x0, x1, cor) => {
      const y = Y(v1),
        h = Y(v0) - y;
      g.fillStyle = cor;
      g.fillRect(x0, y, x1 - x0, h);
      g.save();
      g.beginPath();
      g.rect(x0, y, x1 - x0, h);
      g.clip();
      for (let i = 0; i < h / 3.2; i++) {
        g.strokeStyle = r() < 0.55 ? 'rgba(50,18,4,.20)' : 'rgba(255,226,180,.16)';
        g.lineWidth = 0.8 + r() * 1.8;
        const yy = y + r() * h,
          a = r() * 5,
          f = r() * 6;
        g.beginPath();
        for (let x = x0; x <= x1; x += 12) g.lineTo(x, yy + Math.sin(x * 0.018 + f) * a);
        g.stroke();
      }
      g.fillStyle = 'rgba(255,235,200,.22)';
      g.fillRect(x0, y, x1 - x0, 3);
      g.fillStyle = 'rgba(40,14,4,.45)';
      g.fillRect(x0, y + h - 3, x1 - x0, 3);
      g.fillRect(x0, y, 2.5, h);
      g.restore();
      for (const x of [x0 + 12, x1 - 11]) {
        g.fillStyle = 'rgba(40,14,4,.55)';
        g.beginPath();
        g.arc(x, y + h / 2, 4, 0, 7);
        g.fill();
        g.fillStyle = 'rgba(255,240,210,.55)';
        g.beginPath();
        g.arc(x - 1, y + h / 2 - 1, 2, 0, 7);
        g.fill();
      }
    };
    tabua(0, 0.22, 0, W, escuro(c, 0.12));
    tabua(0.22, 0.44, 0, W / 2, claro(c2, 0.06));
    tabua(0.22, 0.44, W / 2, W, claro(c2, 0.16));
    [0.44, 0.63, 0.82].forEach((v, i) => {
      const e = [0, W * 0.42, W * 0.2][i];
      const cor = () => mix(c, r() < 0.5 ? 0x3a1408 : 0xffd9a0, r() * 0.16);
      if (e) tabua(v, v + 0.18, 0, e, cor());
      tabua(v, v + 0.18, e, W, cor());
    });
  },
  // blocos de arenito com camadas
  pedra(g, W, H, Y, c, c2, r) {
    blocos(g, W, H, Y, c, c2, r, (x, y, w, h) => {
      for (let i = 0; i < 4; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(150,60,20,.16)' : 'rgba(255,245,215,.20)';
        g.fillRect(x, y + r() * h, w, 1.5 + r() * 5);
      }
    });
  },
  // blocos de ruína com musgo e entalhes
  ruina(g, W, H, Y, c, c2, r, L) {
    blocos(g, W, H, Y, c, c2, r, (x, y, w, h, i) => {
      if (h > 60 && i % 2) {
        g.strokeStyle = 'rgba(40,46,30,.42)';
        g.lineWidth = 5;
        const s = Math.min(w, h) * 0.26,
          X = x + w / 2,
          Q = y + h / 2;
        g.beginPath();
        for (const [a, b] of [
          [-s, s],
          [-s, -s],
          [s, -s],
          [s, s * 0.5],
          [-s * 0.35, s * 0.5],
          [-s * 0.35, -s * 0.2],
          [s * 0.3, -s * 0.2],
        ])
          g.lineTo(X + a, Q + b);
        g.stroke();
      }
    });
    const musgo = L.mureta.musgo ?? '#5d9a3c';
    for (let i = 0; i < 150; i++) {
      const topo = i < 105,
        v = topo ? 0.2 + r() * 0.29 : 0.46 + r() * r() * 0.5,
        x = r() * W;
      g.globalAlpha = 0.35 + r() * 0.5;
      g.fillStyle = mix(musgo, r() < 0.5 ? '#2f5a26' : '#a6d05a', r() * 0.5);
      const s = (topo ? 5 : 3) + r() * 13;
      for (const k of [-W, 0, W]) {
        g.beginPath();
        g.ellipse(x + k, Y(v), s * 1.5, s * 0.75, 0, 0, 7);
        g.fill();
      }
    }
    g.globalAlpha = 1;
  },
  // gelo com capa de neve
  gelo(g, W, H, Y, c, c2, r) {
    const n = 4;
    for (const [v0, v1] of [
      [0, 0.22],
      [0.44, 1],
    ])
      for (let i = 0; i < n; i++) {
        const x = (i * W) / n,
          w = W / n,
          y = Y(v1),
          h = Y(v0) - y,
          q = g.createLinearGradient(0, y, 0, y + h);
        const t = r() * 0.14;
        q.addColorStop(0, claro(c, 0.42 + t));
        q.addColorStop(1, escuro(c, 0.08));
        g.fillStyle = q;
        g.fillRect(x, y, w, h);
        g.save();
        g.beginPath();
        g.rect(x, y, w, h);
        g.clip();
        g.fillStyle = 'rgba(255,255,255,.20)';
        for (let k = 0; k < 3; k++) {
          const a = x + r() * w,
            b = 6 + r() * 20;
          g.beginPath();
          g.moveTo(a, y);
          g.lineTo(a + b, y);
          g.lineTo(a + b - h * 0.6, y + h);
          g.lineTo(a - h * 0.6, y + h);
          g.fill();
        }
        g.restore();
        g.strokeStyle = 'rgba(255,255,255,.55)';
        g.lineWidth = 3;
        g.strokeRect(x + 2, y + 2, w - 4, h - 4);
        g.fillStyle = 'rgba(20,60,130,.35)';
        g.fillRect(x, y, 2, h);
      }
    g.fillStyle = c2;
    g.fillRect(0, Y(0.45), W, Y(0.21) - Y(0.45));
    const onda = (y0, s, k) => {
      g.beginPath();
      g.moveTo(0, y0 - s * 8);
      for (let x = 0; x <= W; x += 4) {
        const u = (x / W) * Math.PI * 2;
        g.lineTo(x, y0 + s * k * (0.55 + 0.45 * Math.sin(u * 5 + s) * Math.sin(u * 3 + 1.3)));
      }
      g.lineTo(W, y0 - s * 8);
      g.fill();
    };
    // canvas tem y para baixo: s = -1 sobe na imagem (face externa), s = 1 desce (face interna)
    g.fillStyle = 'rgba(110,160,220,.45)';
    onda(Y(0.445), -1, 52);
    onda(Y(0.215), 1, 30);
    g.fillStyle = c2;
    onda(Y(0.445), -1, 42);
    onda(Y(0.215), 1, 22);
  },
  // branco com faixa pintada
  faixa(g, W, H, Y, c, c2, r) {
    g.fillStyle = c;
    g.fillRect(0, 0, W, H);
    const n = 8;
    for (let i = 0; i < n; i += 2) {
      g.fillStyle = c2;
      const x = (i * W) / n;
      g.fillRect(x, Y(0.445), W / n, Y(0.215) - Y(0.445));
    }
    g.fillStyle = escuro(c, 0.06);
    g.fillRect(0, Y(0.21), W, Y(0) - Y(0.21));
    // casco externo: ripas brancas e uma faixa
    for (const [v, k] of [
      [0.46, 0],
      [0.64, 0.05],
      [0.82, 0.1],
    ]) {
      g.fillStyle = escuro(c, k);
      g.fillRect(0, Y(v + 0.18), W, Y(v) - Y(v + 0.18));
      g.fillStyle = 'rgba(70,60,90,.28)';
      g.fillRect(0, Y(v + 0.18), W, 3);
      g.fillStyle = 'rgba(255,255,255,.6)';
      g.fillRect(0, Y(v + 0.18) + 3, W, 3);
    }
    g.fillStyle = c2;
    g.fillRect(0, Y(0.58), W, Y(0.5) - Y(0.58));
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(90,70,60,${r() * 0.07})`;
      g.fillRect(r() * W, r() * H, 8 + r() * 40, 1.5);
    }
  },
};
function blocos(g, W, H, Y, c, c2, r, extra) {
  let k = 0;
  const bloco = (v0, v1, x0, x1, base) => {
    const y = Y(v1) + 1.5,
      h = Y(v0) - y - 1.5,
      x = x0 + 1.5,
      w = x1 - x0 - 3;
    g.fillStyle = mix(base, r() < 0.5 ? 0x5a2c18 : 0xfff4d8, r() * 0.17);
    g.beginPath();
    g.roundRect(x, y, w, h, 6);
    g.fill();
    g.save();
    g.clip();
    extra(x, y, w, h, k++);
    for (let i = 0; i < (w * h) / 420; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(60,30,15,.13)' : 'rgba(255,255,240,.13)';
      const s = 1.5 + r() * 4;
      g.fillRect(x + r() * w, y + r() * h, s, s);
    }
    g.fillStyle = 'rgba(255,255,240,.28)';
    g.fillRect(x, y, w, 3.5);
    g.fillRect(x, y, 3, h);
    g.fillStyle = 'rgba(40,18,10,.30)';
    g.fillRect(x, y + h - 4, w, 4);
    g.fillRect(x + w - 3, y, 3, h);
    g.restore();
  };
  g.fillStyle = escuro(c, 0.5);
  g.fillRect(0, 0, W, H);
  const fila = (v0, v1, n, desl, base) => {
    const cortes = [0];
    for (let i = 1; i < n; i++) cortes.push(((i + (r() - 0.5) * 0.34) * W) / n);
    for (let i = 0; i < n; i++) {
      const a = cortes[i] + desl,
        b = (cortes[i + 1] ?? W) + desl;
      const s = r();
      for (const q of b > W ? [0, -W] : [0]) {
        const r0 = r;
        r = semente(1 + ((s * 1e6) | 0));
        const cortado = k;
        bloco(v0, v1, a + q, b + q, base);
        if (q) k = cortado + 1;
        r = r0;
      }
    }
  };
  fila(0, 0.22, 3, 40, c);
  fila(0.22, 0.44, 4, 0, c2);
  fila(0.44, 0.72, 3, 0, c);
  fila(0.72, 1, 3, W / 6, c);
}
const _mur = {};
export function texMureta(L, id) {
  if (_mur[id]) return _mur[id];
  const t = canvasTex(
    512,
    512,
    (g, W, H) => {
      const p = L.mureta;
      g.lineJoin = 'round';
      DESENHO[p.tipo](g, W, H, v => H * (1 - v), claro(p.cor, 0), claro(p.cor2, 0), semente(p.sem ?? 8), L);
    },
    { repete: 1 },
  );
  t.fica = true;
  return (_mur[id] = t);
}
