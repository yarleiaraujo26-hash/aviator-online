// Buracos deste mundo. H(nome, par, função que monta a pista num Course novo).
// O que só este mundo tem (roda d'água, troncos, tocas, cogumelos) é montado aqui e desenhado em cenarios/bosque.js,
// que lê course.decor pelos tipos 'riacho', 'roda', 'troncos', 'toca', 'moinho', 'casa', 'arvore' e afins.
import { SURF } from '../course.js';
const H = (name, par, build) => ({ theme: 'bosque', name, par, build });
const RAD = Math.PI / 180;
const PISO = { surf: SURF.wood, e: 0.2 };

// ---------- enfeites com lugar marcado ----------
// r reserva o chão em volta: nada do cenário espalhado nasce ali
const marco = (c, type, x, z, r, o) => c.decor.push({ type, x, z, r, ...o });
// riacho por pontos [x,z]; começa numa cachoeira se `queda`
function riacho(c, pts, w = 2.2, o = {}) {
  c.decor.push({ type: 'riacho', pts, w, ...o });
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]],
      n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5);
    for (let k = 0; k <= n; k++)
      c.decor.push({ type: 'vago', x: a[0] + ((b[0] - a[0]) * k) / n, z: a[1] + ((b[1] - a[1]) * k) / n, r: w / 2 - 0.4 });
  }
}

// ---------- peças próprias ----------
const cogumelo = (c, x, z, y = 0, r = 0.42) => {
  c.bumper(x, z, y, r);
  c.bodies.at(-1).peca = true;
};
// chapéu que arremessa a bola: ver c.jump
const pulapula = (c, x, z, rumo, dist, o) => {
  c.jump(x, z, rumo, dist, o);
  c.zones.at(-1).peca = true;
};
function moinho(c, x, z, y, vel, w) {
  const n = c.bodies.length;
  c.windmill(x, z, y, vel, w);
  for (const b of c.bodies.slice(n)) b.peca = true;
  c.decor.pop();
  c.decor.push({ type: 'moinho', x, y, z, w, vel });
}
// Entrada de toca no fundo de um relevo; `cor` liga a entrada à saída
function toca(c, tele, b, y, cor, mastro) {
  tele.peca = true;
  c.decor.push({ type: 'toca', mastro, de: [b.x, y - b.d, b.z], para: b.to, rumo: b.heading, cor });
}
// Roda de pás que ergue a bola: ela desce até o pé da roda e as pás a empurram calha acima. Só para rumo 0.
// O piso que encosta na bola aqui é corpo com `on`: uma parede fixa atrás dela faria a física tratá-la como esmagada.
function roda(p, { R = 1.45, periodo = 9, pas = 8 } = {}) {
  const fim = 88 * RAD,
    N = 9,
    dy = R * (1 - Math.cos(fim)),
    L = R * Math.sin(fim) + 0.5,
    on = () => true;
  p.at((c, { x, y, z, w }) => {
    const n = c.bodies.length,
      cy = y + R,
      vel = (Math.PI * 2) / periodo,
      passo = fim / N,
      caixa = (dx, r, a, sx, sy, sz, o) => c.box(x + dx, cy - Math.cos(a) * r, z - Math.sin(a) * r, sx, sy, sz, { rx: a / RAD, ...o });
    for (let i = 0; i < N; i++) {
      const a = (i + 0.5) * passo;
      caixa(0, R + 0.1, a, w, 0.2, R * passo + 0.03, { ...PISO, on });
      for (const s of [-1, 1]) caixa(s * (w / 2 + 0.1), R - 0.08, a, 0.2, 0.55, R * passo + 0.03);
    }
    c.box(x, y + dy - 0.1, z - L + 0.25, w, 0.2, 0.52, { ...PISO, on });
    for (const s of [-1, 1]) c.box(x + s * (w / 2 + 0.1), y + dy + 0.08, z - L + 0.25, 0.2, 0.52, 0.52);
    // pá inclinada para trás: no alto ela vira um escorregador para fora
    const c0 = 0.42,
      T = R - 0.05,
      incl = 24 * RAD;
    for (let i = 0; i < pas; i++) {
      const g = t => t * vel + (i / pas) * Math.PI * 2;
      c.box(x, cy, z, w - 0.08, 0.07, c0 * 2, {
        e: 0.1,
        move: t => {
          const a = g(t),
            b = a - incl;
          return { p: [0, -Math.cos(a) * T + Math.cos(b) * c0, -Math.sin(a) * T + Math.sin(b) * c0], rx: b + Math.PI / 2 };
        },
      });
    }
    for (const b of c.bodies.slice(n)) b.peca = true;
    c.decor.push({ type: 'roda', x, y, z, w, R, vel, pas, incl, T, c0, corpos: c.bodies.slice(n) });
  });
  return p.gap(L, dy);
}
// Troncos que descem rolando uma pista de rumo 0. chao(s): altura do piso a `s` blocos do alto.
// Nas duas pontas o tronco sai e entra num fosso; enquanto volta ao alto ele não existe.
// Cada um desce durante a fração `uso` do período; no resto o lado dele fica livre.
function troncos(c, { z, comp, r = 0.4, periodo, uso = 0.5, chao, lista }) {
  const S = 0.5; // trecho gasto afundando em cada ponta
  for (const { x, w, fase } of lista) {
    const u = t => ((((t / periodo + fase) % 1) + 1) % 1) / uso;
    c.bodies.push({
      kind: 'cyl',
      pos: [x, 0, z],
      r,
      hh: w / 2,
      e: 0.3,
      surf: SURF.wall,
      rx: 0,
      ry: 0,
      rz: Math.PI / 2,
      look: 'wood',
      peca: true,
      on: t => u(t) > 0.01 && u(t) < 0.985,
      move: t => {
        const s = u(t) * comp,
          k = Math.max(0, 1 - Math.min(s, comp - s) / S),
          i = (chao(s + 0.1) - chao(s - 0.1)) / 0.2,
          n = Math.hypot(1, i);
        return { p: [0, chao(s) + (r + 0.01) / n - k * k * (2 * r + 0.1), s - (i * r) / n], rx: s / r };
      },
    });
    c.decor.push({ type: 'tronco', x, w, r, corpo: c.bodies.at(-1) });
  }
  c.decor.push({ type: 'fosso', x: 0, w: 3.6, r: 0, z, y: chao(0) }, { type: 'fosso', x: 0, w: 3.6, r: 0, z: z + comp, y: chao(comp) });
}

export default [
  H('Primeira tacada', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(5).go(3, { hump: 0.45 }).go(2.4).round(2.7).cup(0, -0.2);
    c.coins([-1.05, 0.45, -6.5], [1.05, 0.45, -6.5], 2).coin(0, 0, -14.6);
    marco(c, 'casa', 6.2, -13.5, 2.4, { giro: -0.7 });
    marco(c, 'letreiro', -2.9, -1.2, 0.6, { giro: 0.35 });
    riacho(
      c,
      [
        [-15, -24],
        [-8.5, -19.5],
        [0, -18.2],
        [8, -20],
        [13, -26],
      ],
      2,
      { queda: true },
    );
  }),
  H('Cotovelo', 2, c => {
    c.tee(0, 0, 0);
    c.poly(
      [
        [-1.6, 1.4],
        [1.6, 1.4],
        [1.6, -7.4],
        [10, -7.4],
        [10, -11],
        [0.6, -11],
        [-1.6, -8.8],
      ],
      0,
    );
    c.way([0, 0, -8.6], [2, 0, -9.2]).hole(8.6, 0, -9.9);
    cogumelo(c, 5.6, -8.4, 0, 0.42);
    // só pega quem bate na tabela do canto com força e volta
    c.coins([3.2, 0, -10.6], [5, 0, -10.6], 3);
    marco(c, 'cogumelao', 5, -2.4, 1.6, { t: 0.95 });
    marco(c, 'cogumelao', 6.6, -3.2, 1, { t: 0.6 });
  }),
  H('O moinho', 3, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3).cap().go(8.4).curve(55, 3).go(2.6, { dy: 0.6 }).go(0.8).round(2.6).cup();
    moinho(c, 0, -6.2, 0, 1.0, 3);
    c.coin(-1.05, 0, -9.9).coin(-0.55, 0, -11);
    marco(c, 'casa', -5.6, -9.5, 2.4, { giro: 0.6 });
    riacho(
      c,
      [
        [13, -2],
        [8, -4.6],
        [4.6, -5.4],
        [0, -6.4],
        [-5, -5],
        [-12, -7],
        [-17, -5],
      ],
      1.9,
      { queda: true },
    );
  }),
  H('Ponte do lago', 2, c => {
    c.tee(0, 0, -1);
    c.path(0, 0, 0, 0, 3.2)
      .cap()
      .go(3.6)
      .width(1.3, 0.8)
      .walls(false)
      .surf('wood')
      .go(5)
      .surf('grass')
      .walls(true)
      .width(3, 0.8)
      .go(0.6)
      .curve(75, 3)
      .go(1.4)
      .round(2.4)
      .cup(0.5, 0.7);
    c.coin(0.45, 0, -5.6).coin(-0.45, 0, -6.9).coin(0.45, 0, -8.2);
    c.decor.push({ type: 'pond', x: 0, z: -7, r: 4.2 });
    marco(c, 'ponte', 0, -4.4, 0, { L: 5, w: 1.3 });
    riacho(
      c,
      [
        [-16, -9],
        [-10, -6.5],
        [-3.6, -7],
      ],
      1.9,
      { queda: true },
    );
    marco(c, 'patos', 2.4, -7.6, 0, { raio: 0.7 });
  }),
  H('Atalho ou desvio', 3, c => {
    c.tee(0, 0, 0);
    // rota segura em S pela direita, salto direto pela frente
    c.poly(
      [
        [-1.8, 1.6],
        [4.6, 1.6],
        [4.6, -3],
        [-1.8, -3],
      ],
      0,
      {
        open: [
          [2, 0, 2.8],
          [2, 5, 6.4],
        ],
      },
    );
    c.path(3.2, 0, -3, 0, 2.8).go(4).curve(35, 3).go(2).curve(-70, 3.4).go(2.6).curve(35, 3).go(1.2).end();
    const a = c.guide.at(-1),
      z = a[2];
    c.poly(
      [
        [-2, z],
        [a[0] + 1.4, z],
        [a[0] + 1.4, z - 4.4],
        [-2, z - 4.4],
      ],
      0,
      {
        open: [
          [0, a[0] - 1.4 + 2, a[0] + 1.4 + 2],
          [0, 0, 1.8],
        ],
      },
    );
    const atalho = (...q) => Object.assign(c.path(...q), { noguide: true });
    atalho(-1.1, 0, -3, 0, 1.4).go(2.2, { kick: 0.55 }).end();
    atalho(-1.1, 0, z + 5, 0, 1.8)
      .go(5)
      .end();
    c.coins([-1.1, 0.9, -6.9], [-1.1, 0.9, -8.5], 2).coin(-1.1, 0, z + 2);
    c.way([a[0] - 1, 0, z - 2.2]).hole(-0.9, 0, z - 2.6);
    riacho(
      c,
      [
        [-15, -5.5],
        [-9, -8.6],
        [-1, -7.6],
        [5, -9],
        [12, -7],
        [18, -9],
      ],
      2.4,
      { queda: true },
    );
    marco(c, 'casa', -6, -13, 2.4, { giro: 0.8 });
  }),
  H('Roda d’água', 3, c => {
    c.tee(0, 0, -1);
    const p = c.path(0, 0, 0, 0, 2.6).cap().go(4).width(1.7, 1).go(1.5, { dy: -0.35 });
    roda(p);
    // do alto: descer pela calha em curva ou saltar pelo lado aberto direto para o gramado
    p.width(2.8, 0.9).go(1.4).curve(90, 2.4).walls(true, false).go(2.2).walls(true).go(3, { dy: -1.05 }).curve(90, 2);
    p.go(0.4)
      .arena(2.7, null, { open: [[-62, 2.6]] })
      .cup(0.3, 0.6);
    c.coins([2.9, 1.05, -11.2], [4.2, 1.05, -11.2], 2).coin(6.2, 0.75, -9.8);
    riacho(
      c,
      [
        [-14, -15],
        [-6, -12.5],
        [-2.6, -7],
        [-2.4, 0],
        [-5, 8],
      ],
      2.2,
      { queda: true },
    );
    marco(c, 'casa', -7, -4, 2.4, { giro: 1.2 });
  }),
  H('Toca do coelho', 2, c => {
    c.tee(0, 0, 0);
    // o copo fica numa horta cercada: só se entra pelas tocas. A verde é fácil e deixa longe; a laranja sai na cara do copo
    const h = 0.5,
      verde = { x: -1.5, z: -5, r: 1.35, d: 0.45, to: [-2.6, h, -13.4], heading: 35, v: 2.6 },
      laranja = { x: 4.7, z: -6.1, r: 0.7, d: 0.2, to: [2, h, -12.7], heading: 0, v: 4.4, vmax: 4.5 };
    c.poly(
      [
        [-2.6, 1.5],
        [2.6, 1.5],
        [3.4, -1.5],
        [3.4, -5.2],
        [5.6, -5.2],
        [5.6, -7],
        [3.4, -7],
        [3.4, -7.8],
        [2, -9.2],
        [-2, -9.2],
        [-3.4, -7.8],
        [-3.4, -1.5],
      ],
      0,
      { bowls: [verde, laranja] },
    );
    // cada relevo criou o seu tele, na mesma ordem
    [verde, laranja].forEach((b, i) =>
      toca(
        c,
        c.teles[i],
        b,
        0,
        i,
        [
          [-4.1, -5],
          [6.2, -6.1],
        ][i],
      ),
    );
    cogumelo(c, 1.5, -6.9, 0, 0.42);
    c.coin(-2.8, 0, -2.3).coin(0.9, 0, -4.15).coin(4.7, 0, -5.55);
    marco(c, 'horta', 6.2, -13, 1.6, { w: 2.6, giro: Math.PI / 2 });
    marco(c, 'horta', -7.4, -13, 1.6, { w: 2.6, giro: Math.PI / 2 });
    marco(c, 'casa', -7.2, -5, 2.4, { giro: 1 });
    marco(c, 'cogumelao', 6.6, -1.6, 1.5, { t: 1.3 });
    riacho(
      c,
      [
        [-17, -13],
        [-10, -9.6],
        [-4, -10.6],
        [4, -10.4],
        [10, -9],
        [17, -12],
      ],
      1.8,
      { queda: true },
    );
    c.poly(
      [
        [-3.6, -11.8],
        [3.6, -11.8],
        [4.4, -13.4],
        [4.4, -16.6],
        [2.8, -18.2],
        [-2.8, -18.2],
        [-4.4, -16.6],
        [-4.4, -13.4],
      ],
      h,
    );
    c.way([-0.8, 0, -3], [-1.5, 0, -5], [-2.6, h, -13.4], [-1, h, -15.4]).hole(2, h, -16.4);
  }),
  H('Cogumelos saltadores', 3, c => {
    c.tee(0, 0, 0);
    // dois chapéus: o grande joga na ilha do meio, que segue pela gangorra; o pequeno, atrás da pedra, joga direto no gramado
    const y = 0.4,
      A = [-4.4, -9.6],
      v = c.mouth(...A, 2.4, 62, 2);
    c.rect(-2.7, -4.4, 2.7, 1.4, 0);
    const pula = (x, z, para, r, elev) =>
      pulapula(c, x, z, Math.atan2(para[0] - x, z - para[1]) / RAD, Math.hypot(para[0] - x, para[1] - z), { dy: y, elev, r });
    pula(-1.6, -3.2, A, 0.75, 64);
    c.way([-1.6, 0, -3.2]);
    c.arena(...A, 2.4, { y, open: [[62, 2]] });
    c.way([A[0], y, A[1]]);
    const p = c.path(v[0], y, v[1], 62, 2).go(0.7).rocker(3.4, { period: 4.4, amp: 10 }).go(0.7).arena(2.8, null).cup(0.5, -0.9),
      G = p.center;
    pula(1.75, -3.6, [G[0] - 1.1, G[2] + 0.9], 0.42, 64);
    c.cyl(1.2, 0, -2.1, 0.42, 0.6);
    // moedas no ar, no meio do salto direto
    const [px, pz, gx, gz] = [1.75, -3.6, G[0] - 1.1, G[2] + 0.9],
      D = Math.hypot(gx - px, gz - pz);
    for (const u of [0.38, 0.5, 0.62])
      c.coin(px + (gx - px) * u, u * D * Math.tan(64 * RAD) * (1 - u) + y * u * u - 0.14, pz + (gz - pz) * u);
    c.coin(A[0] - 1.6, y, A[1] - 0.9);
    c.decor.push({ type: 'pond', x: 0.2, z: -9.5, r: 7.4 });
    marco(c, 'patos', -0.6, -8.4, 0, { raio: 1 });
    for (const [x, z, t, cor, alto] of [
      [-6.2, -2.6, 2, 0xe2463a, 1.9],
      [-8.3, -4.4, 1.2, 0x8f6bd8, 1.6],
      [6.4, -3.4, 1.5, 0xe79a4e, 1.7],
      [9.6, -14, 2.2, 0xe2463a, 2.2],
      [-6.4, -16.6, 2.3, 0x8f6bd8, 2.3],
      [0.4, -18.6, 1.6, 0xe79a4e, 2],
    ])
      marco(c, 'cogumelao', x, z, t, { t, cor, alto });
  }),
  H('Ladeira dos troncos', 4, c => {
    c.tee(0, 0, -1);
    // duas ladeiras com troncos descendo; a clareira do meio tem recuos dos dois lados onde nenhum tronco passa
    const R = 3,
      W = 3.2,
      sobe = 1,
      rampa = 4.4,
      cM = Math.sqrt(R * R - (W * W) / 4),
      zM = -4 - rampa - cM,
      zT = zM - cM - rampa,
      rumo = 52;
    const p = c.path(0, 0, 0, 0, W).cap().go(4).go(rampa, { dy: sobe });
    p.arena(R, 0, { open: [[rumo, 1.3]] })
      .go(rampa, { dy: sobe })
      .go(1.9)
      .width(2.6, 0.8)
      .curve(90, 2.2)
      .go(1.2);
    const y = 2 * sobe,
      G = [p.p[0] + Math.sqrt(2.7 ** 2 - 1.3 ** 2), p.p[2]],
      M = c.mouth(0, zM, R, rumo, 1.3),
      alvo = Math.atan2(M[0] - G[0], G[1] - M[1]) / RAD;
    p.arena(2.7, null, { open: [[alvo, 1.5]] }).cup(0.7, -0.6);
    // trilha de tábuas sem mureta, da clareira direto ao gramado
    const N = c.mouth(...G, 2.7, alvo, 1.5),
      q = Object.assign(c.path(M[0], sobe, M[1], Math.atan2(N[0] - M[0], M[1] - N[1]) / RAD, 1.3), { noguide: true });
    q.surf('wood')
      .walls(false)
      .go(Math.hypot(N[0] - M[0], N[1] - M[1]), { dy: sobe })
      .end();
    const suave = u => u * u * (3 - 2 * u);
    for (const u of [0.25, 0.42, 0.59, 0.76]) c.coin(M[0] + (N[0] - M[0]) * u, sobe + sobe * suave(u), M[1] + (N[1] - M[1]) * u);
    marco(c, 'pilha', -4.6, zT + 1, 1.4, { giro: 1.3 });
    marco(c, 'pilha', 4.4, -3, 1.4, { giro: -0.3 });
    marco(c, 'casa', -6.6, zM + 1, 2.4, { giro: 1.3 });
    // na primeira ladeira só o lado esquerdo tem tronco; na segunda eles se revezam. A clareira é abrigo
    const sobra = 0.2;
    [-4, zT + rampa].forEach((pe, i) =>
      troncos(c, {
        z: pe - rampa - sobra,
        comp: rampa + 2 * sobra,
        periodo: 6,
        chao: s => sobe * (i + suave(Math.max(0, Math.min(1, (rampa + sobra - s) / rampa)))),
        lista: [
          { x: -0.83, w: 1.4, fase: 0.25 },
          { x: 0.83, w: 1.4, fase: 0.75 },
        ].slice(0, i + 1),
      }),
    );
  }),
  H('A árvore ancestral', 4, c => {
    c.tee(0, 0, -1);
    const R = 4.3,
      a = 1.4,
      w = 2.6,
      zs = -6,
      zc = zs - R,
      zn = zs - 2 * R;
    let p0 = 0; // onde a curva de subida começa
    marco(c, 'arvore', 0, zc, 2.3, { y: 0, alto: a, R });
    // por fora: a volta no tronco. Por dentro: oco com elevador, mais curto e com hora certa
    const p = c
      .path(0, 0, 0, 0, 2.4)
      .cap()
      .go(-zs - Math.sqrt(2.5 ** 2 - 1.2 ** 2));
    p.arena(2.5, 90, { open: [[0, 1.5]], wOut: w })
      .go(0.4)
      .at((_, q) => (p0 = q.x))
      .curve(-180, R, { dy: a, bank: 0.25 });
    p.go(p.p[0] - Math.sqrt(2.5 ** 2 - 1.3 ** 2)).arena(2.5, 0, { open: [[180, 1.5]] });
    p.go(0.6).curve(-90, R, { dy: 0.6, bank: 0.25 }).go(1).drawbridge(2.2, { period: 4.6, open: 0.62 }).go(0.6).round(2.6).cup();
    const [mx, mz] = c.mouth(0, zs, 2.5, 0, 1.5),
      nz = c.mouth(0, zn, 2.5, 180, 1.5)[1],
      vao = mz - nz,
      L = 1.8,
      q = Object.assign(c.path(mx, 0, mz, 0, 1.5), { noguide: true });
    q.go((vao - L) / 2)
      .lift(L, a, { period: 5, hold: 0.28 })
      .go((vao - L) / 2)
      .end();
    // por dentro vale moeda; por fora só na beirada de fora da curva
    c.coin(0, 0, mz - 0.4).coin(0, a, nz + 0.4);
    for (const g of [25, 90, 155])
      c.coin(p0 + Math.sin(g * RAD) * (R + 0.95), a * (g / 180) + 0.12, zs - R + Math.cos(g * RAD) * (R + 0.95));
    marco(c, 'casa', 9.6, -3.4, 2.4, { giro: -0.8 });
    marco(c, 'cogumelao', -4.6, -2, 1.2, { t: 1 });
    riacho(
      c,
      [
        [17, -22],
        [10, -18],
        [2, -19],
        [-6, -18.4],
        [-12.6, -12],
        [-12, -2],
        [-15, 6],
      ],
      2.2,
      { queda: true },
    );
  }),
];
