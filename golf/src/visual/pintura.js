// Desenho das bolas (projeção equiretangular) e das bandeiras em canvas 2D.
// Cada função recebe (g, w, h, cores, sorteio 0..1).
import { acha } from './catalogo.js';

const circ = (g, x, y, r, sy = 1) => {
  g.beginPath();
  g.ellipse(x, y, r, r * sy, 0, 0, 7);
  g.fill();
};
// perto dos polos o desenho é espremido na horizontal: alarga para parecer redondo na esfera
const larg = (y, h) => 1 / Math.max(0.35, Math.sin((y / h) * Math.PI));
const bolha = (g, x, y, r, w, h) => {
  const k = larg(y, h);
  for (const d of [-w, 0, w]) {
    g.beginPath();
    g.ellipse(x + d, y, r * k, r, 0, 0, 7);
    g.fill();
  }
};
const estrela = (g, x, y, r, n = 5, dentro = 0.45, k = 1) => {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n - Math.PI / 2,
      q = i % 2 ? r * dentro : r;
    g.lineTo(x + Math.cos(a) * q * k, y + Math.sin(a) * q);
  }
  g.closePath();
  g.fill();
};
const flor = (g, x, y, r, c, miolo, k = 1) => {
  g.fillStyle = c;
  for (let i = 0; i < 5; i++) {
    const a = (i * 6.283) / 5 - 1.57;
    g.beginPath();
    g.ellipse(x + Math.cos(a) * r * 0.62 * k, y + Math.sin(a) * r * 0.62, r * 0.46 * k, r * 0.46, 0, 0, 7);
    g.fill();
  }
  g.fillStyle = miolo;
  g.beginPath();
  g.ellipse(x, y, r * 0.34 * k, r * 0.34, 0, 0, 7);
  g.fill();
};
// espalha n pontos com distância parecida pela esfera
const espiral = (n, w, h) => [...Array(n)].map((_, i) => [((i * 0.618034) % 1) * w, (Math.acos(1 - (2 * (i + 0.5)) / n) / Math.PI) * h]);

export const PINTA_BOLA = {
  poa(g, w, h, c) {
    g.fillStyle = c[1];
    for (const [x, y] of espiral(26, w, h)) bolha(g, x, y, 8, w, h);
  },
  xadrez(g, w, h, c) {
    g.fillStyle = c[1];
    for (let j = 0; j < 6; j++) for (let i = j % 2; i < 12; i += 2) g.fillRect((i * w) / 12, (j * h) / 6, w / 12, h / 6);
  },
  joaninha(g, w, h, c) {
    g.fillStyle = c[1];
    g.fillRect(0, 0, w, 20);
    for (const x of [0, w / 2]) g.fillRect(x - 3, 0, 6, h);
    for (const [x, y, r] of [
      [32, 46, 11],
      [92, 46, 11],
      [62, 74, 12],
      [30, 100, 9],
      [96, 100, 9],
    ])
      for (const d of [0, w / 2]) bolha(g, x + d, y, r, w, h);
  },
  vitral(g, w, h, c, r) {
    const n = 8,
      m = 5,
      px = [...Array(m + 1)].map((_, j) => [...Array(n)].map(() => [(r() - 0.5) * 14, j && j < m ? (r() - 0.5) * 12 : 0])),
      p = (i, j) => [(i * w) / n + px[j][i % n][0], (j * h) / m + px[j][i % n][1]];
    g.lineWidth = 4;
    g.lineJoin = 'round';
    g.strokeStyle = c[0];
    for (let j = 0; j < m; j++)
      for (let i = -1; i < n; i++) {
        const q = [p((i + n) % n, j), p((i + 1) % n, j), p((i + 1) % n, j + 1), p((i + n) % n, j + 1)].map((v, k) => [
          v[0] + (i < 0 && (k === 0 || k === 3) ? -w : 0) + (i === n - 1 && (k === 1 || k === 2) ? w : 0),
          v[1],
        ]);
        g.fillStyle = c[1 + (((i + n) * 2 + j * 3) % 5)];
        g.beginPath();
        q.forEach(v => g.lineTo(...v));
        g.closePath();
        g.fill();
        g.stroke();
      }
  },
  planeta(g, w, h, c) {
    [
      [14, 12, 1],
      [34, 7, 2],
      [48, 16, 3],
      [70, 6, 1],
      [84, 12, 2],
      [106, 9, 1],
    ].forEach(([y, e, k], n) => {
      g.fillStyle = c[k];
      g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin((x / w) * 6.283 * (2 + (n % 3)) + n * 2) * 2.4);
      for (let x = w; x >= 0; x -= 8) g.lineTo(x, y + e + Math.sin((x / w) * 6.283 * (3 - (n % 2)) + n) * 2.4);
      g.fill();
    });
    g.fillStyle = c[2];
    bolha(g, 170, 78, 13, w, h);
    g.fillStyle = c[3];
    bolha(g, 170, 78, 7, w, h);
  },
  circuito(g, w, h, c, r) {
    g.lineWidth = 3;
    g.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      let x = (i * w) / 16 + 6,
        y = 18 + r() * 60;
      g.strokeStyle = g.fillStyle = c[1 + (i % 4 === 0)];
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 3; k++) k % 2 ? g.lineTo(x, (y += 10 + r() * 16)) : g.lineTo((x += (r() - 0.5) * 34), (y += 6));
      g.stroke();
      circ(g, x, y, 4.4);
    }
  },
  nuvens(g, w, h, c, r) {
    for (let i = 0; i < 46; i++) {
      const x = r() * w,
        y = r() * h,
        q = 14 + r() * 24;
      for (const d of [-w, 0, w]) {
        const o = g.createRadialGradient(x + d, y, 0, x + d, y, q);
        o.addColorStop(0, c[1 + (i % 3)] + 'd0');
        o.addColorStop(1, c[1 + (i % 3)] + '00');
        g.fillStyle = o;
        g.fillRect(x + d - q, y - q, q * 2, q * 2);
      }
    }
  },
  alvo(g, w, h, c) {
    g.fillStyle = c[1];
    for (const x of [w / 4, (w * 3) / 4]) {
      g.fillStyle = c[1];
      circ(g, x, h / 2, 48);
      g.fillStyle = c[0];
      circ(g, x, h / 2, 33);
      g.fillStyle = c[1];
      circ(g, x, h / 2, 18);
    }
  },
  estrelas(g, w, h, c) {
    g.fillStyle = c[1];
    espiral(30, w, h).forEach(([x, y], i) => estrela(g, x, y, i % 3 ? 5 : 11, 5, 0.42, larg(y, h)));
  },
  flores(g, w, h, c) {
    for (const [x, y] of espiral(20, w, h)) for (const d of [-w, 0, w]) flor(g, x + d, y, 15, c[1], c[2], larg(y, h));
  },
  ondas(g, w, h, c) {
    for (let j = 0; j < 6; j++) {
      g.beginPath();
      for (let x = 0; x <= w; x += 4) g.lineTo(x, 12 + j * 21 - Math.abs(Math.sin((x / w) * Math.PI * 6 + (j % 2) * 1.57)) * 12);
      g.lineTo(w, h);
      g.lineTo(0, h);
      g.fillStyle = j % 2 ? c[0] : c[1];
      g.fill();
      g.lineWidth = 3.4;
      g.strokeStyle = c[2];
      g.stroke();
    }
  },
  crateras(g, w, h, c, r) {
    espiral(24, w, h).forEach(([x, y]) => {
      const q = 5 + r() * 9;
      g.fillStyle = c[2];
      bolha(g, x + 1.6, y + 1.8, q, w, h);
      g.fillStyle = c[1];
      bolha(g, x, y, q * 0.92, w, h);
    });
  },
  placas(g, w, h, c) {
    g.lineWidth = 5;
    for (let j = 0; j < 4; j++) {
      g.strokeStyle = c[1];
      g.beginPath();
      g.moveTo(0, j * 32);
      g.lineTo(w, j * 32);
      for (let i = 0; i < 6; i++) {
        const x = (i + (j % 2) / 2) * (w / 6);
        g.moveTo(x, j * 32);
        g.lineTo(x, j * 32 + 32);
      }
      g.stroke();
    }
    g.strokeStyle = c[2];
    g.lineWidth = 1.6;
    for (let j = 0; j < 4; j++) {
      g.beginPath();
      g.moveTo(0, j * 32);
      g.lineTo(w, j * 32);
      g.stroke();
    }
    g.fillStyle = '#8b93a3';
    for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) circ(g, i * (w / 12) + 11 + (j % 2) * 0, j * 32 + 8, 2);
  },
  folhas(g, w, h, c, r) {
    espiral(44, w, h).forEach(([x, y], i) => {
      g.fillStyle = c[1 + (i % 2)];
      g.save();
      g.translate(x, y);
      g.scale(larg(y, h), 1);
      g.rotate(r() * 6);
      g.beginPath();
      g.ellipse(0, 0, 13, 5.4, 0, 0, 7);
      g.fill();
      g.strokeStyle = c[0];
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(-12, 0);
      g.lineTo(12, 0);
      g.stroke();
      g.restore();
    });
  },
  confeito(g, w, h, c, r) {
    g.fillStyle = c[1];
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 4) g.lineTo(x, 84 + Math.sin((x / w) * 6.283 * 6) * 9);
    g.lineTo(w, h);
    g.fill();
    espiral(60, w, h).forEach(([x, y], i) => {
      g.save();
      g.translate(x, y);
      g.scale(larg(y, h), 1);
      g.rotate(r() * 6);
      g.fillStyle = c[2 + (i % 3)];
      g.beginPath();
      g.roundRect(-6, -2, 12, 4, 2);
      g.fill();
      g.restore();
    });
  },
};

const FUNDO = {
  listras(g, w, h, c) {
    for (let i = 1; i < 5; i += 2) {
      g.fillStyle = c[1];
      g.fillRect(0, (i * h) / 5, w, h / 5);
    }
  },
  xadrez(g, w, h, c) {
    const q = h / 5;
    g.fillStyle = c[1];
    for (let j = 0; j < 5; j++) for (let i = j % 2; i < w / q; i += 2) g.fillRect(i * q, j * q, q, q);
  },
  diagonal(g, w, h, c) {
    g.fillStyle = c[1];
    for (let x = -h; x < w; x += 64) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + h, 0);
      g.lineTo(x + h + 32, 0);
      g.lineTo(x + 32, h);
      g.fill();
    }
  },
  raios(g, w, h, c) {
    g.fillStyle = c[1];
    for (let i = 0; i < 16; i += 2) {
      g.beginPath();
      g.moveTo(86, h / 2);
      g.arc(86, h / 2, 300, (i * 6.283) / 16, ((i + 1) * 6.283) / 16);
      g.fill();
    }
  },
  losangos(g, w, h, c) {
    g.fillStyle = c[1];
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 7; i++) {
        const x = i * 44 + (j % 2) * 22,
          y = j * 40;
        g.beginPath();
        g.moveTo(x, y - 17);
        g.lineTo(x + 15, y);
        g.lineTo(x, y + 17);
        g.lineTo(x - 15, y);
        g.fill();
      }
  },
  coroa(g, w, h, c) {
    g.fillStyle = c[1];
    g.fillRect(0, 0, w, 14);
    g.fillRect(0, h - 14, w, 14);
    g.beginPath();
    [
      [150, 112],
      [144, 58],
      [165, 78],
      [182, 46],
      [199, 78],
      [220, 58],
      [214, 112],
    ].forEach(p => g.lineTo(...p));
    g.fill();
  },
  rosa(g, w, h, c) {
    g.fillStyle = c[1];
    estrela(g, 182, h / 2, 50, 4, 0.26);
    g.globalAlpha = 0.6;
    estrela(g, 182, h / 2, 30, 8, 0.5);
    g.globalAlpha = 1;
  },
  seta(g, w, h, c) {
    g.fillStyle = c[1];
    for (const x of [138, 176]) {
      g.beginPath();
      [
        [x, 36],
        [x + 20, 36],
        [x + 54, 80],
        [x + 20, 124],
        [x, 124],
        [x + 34, 80],
      ].forEach(p => g.lineTo(...p));
      g.fill();
    }
  },
  estrela(g, w, h, c) {
    g.fillStyle = c[1];
    g.fillRect(0, 0, w, 10);
    g.fillRect(0, h - 10, w, 10);
    estrela(g, 180, h / 2 + 4, 42);
  },
  flor(g, w, h, c) {
    for (const [x, y, r] of [
      [172, 80, 40],
      [24, 26, 22],
      [24, 136, 22],
      [230, 30, 18],
      [228, 134, 18],
    ])
      flor(g, x, y, r, c[1], '#ffc928');
  },
  ondas(g, w, h, c) {
    g.strokeStyle = c[1];
    g.lineWidth = 9;
    for (let j = 0; j < 4; j++) {
      g.beginPath();
      for (let x = 0; x <= w; x += 4) g.lineTo(x, 24 + j * 38 + Math.sin(x / 13 + j) * 8);
      g.stroke();
    }
  },
  lua(g, w, h, c) {
    g.fillStyle = c[1];
    circ(g, 178, 80, 38);
    g.fillStyle = c[0];
    circ(g, 194, 68, 34);
    g.fillStyle = c[1];
    for (const [x, y, r] of [
      [206, 62, 13],
      [140, 24, 8],
      [226, 126, 9],
      [30, 24, 9],
      [140, 138, 7],
      [26, 134, 7],
    ])
      estrela(g, x, y, r);
  },
  fogo(g, w, h, c) {
    for (const [cor, k] of [
      [c[1], 1],
      [c[2], 0.55],
    ]) {
      g.fillStyle = cor;
      g.beginPath();
      g.moveTo(0, h);
      for (let i = 0; i <= 8; i++) {
        const x = (i * w) / 8;
        g.quadraticCurveTo(x - 20, h - 60 * k, x - 8, h - (i % 2 ? 128 : 92) * k);
        g.quadraticCurveTo(x + 8, h - 50 * k, x + 8, h - 28 * k);
      }
      g.lineTo(w, h);
      g.fill();
    }
  },
  folha(g, w, h, c) {
    g.fillStyle = c[1];
    for (const [x, y, a, r] of [
      [180, 80, -0.6, 48],
      [22, 26, 0.7, 24],
      [22, 134, -0.7, 24],
    ]) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.beginPath();
      g.moveTo(-r, 0);
      g.quadraticCurveTo(0, -r * 0.85, r, 0);
      g.quadraticCurveTo(0, r * 0.85, -r, 0);
      g.fill();
      g.strokeStyle = c[0];
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(-r * 0.9, 0);
      g.lineTo(r * 0.7, 0);
      g.stroke();
      g.restore();
    }
  },
};
// Fundo da bandeira id. Devolve false na do mundo, que é pintada com a cor da pista.
export function pintaBandeira(id, g, w, h) {
  const b = acha('flag', id);
  if (!b.k) return false;
  g.fillStyle = b.c[0];
  g.fillRect(0, 0, w, h);
  FUNDO[b.k](g, w, h, b.c);
  return true;
}
const fotos = {};
export function fotoBandeira(id) {
  if (fotos[id]) return fotos[id];
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const g = c.getContext('2d'),
    b = acha('flag', id);
  if (!pintaBandeira(id, g, 256, 160)) {
    g.fillStyle = b.c[0];
    g.fillRect(0, 0, 256, 160);
    g.fillStyle = b.c[1];
    g.fillRect(0, 80, 256, 80);
  }
  return (fotos[id] = c.toDataURL());
}
