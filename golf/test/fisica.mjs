// Casos da física que já deram defeito ou que não podem mudar sem querer. Uso: node test/fisica.mjs
import { Course, BALL_R as R, CUP_R } from '../src/course.js';
import { HOLES, buildHole } from '../src/holes.js';
import { World, newBall, shoot, respawn, DT } from '../src/physics.js';

let bad = 0;
const check = (name, ok, info) => {
  if (!ok) bad++;
  console.log(`${ok ? 'ok ' : 'XX '} ${name}${ok ? '' : '  → ' + info}`);
};
const pista = (f, cup = [500, 0, 500]) => {
  const c = new Course();
  c.tee(0, 0, 0);
  f(c);
  c.hole(...cup);
  return c.finish();
};
const solta = (p, v) => Object.assign(newBall(p), { v: [...v], rest: false });
// each(b, t) devolve false para parar
const roda = (c, b, T, each, t = 0) => {
  const W = new World(c);
  for (let i = 0; i < T / DT; i++) {
    t += DT;
    W.setTime(t);
    W.step(b);
    if (each ? each(b, t) === false : b.rest) break;
    if (b.holed || b.oob) break;
  }
  return b;
};
const sp = b => Math.hypot(...b.v),
  f2 = x => x.toFixed(3),
  graus = Math.PI / 180,
  T0 = performance.now();

{
  // alcance: as pistas foram desenhadas para estas distâncias
  const c = pista(c => c.rect(-60, -60, 60, 60));
  const quer = { 0.1: 0.51, 0.3: 3.36, 0.5: 8.73, 0.7: 16.14, 1: 30.26 };
  const erro = Object.entries(quer).filter(([w, d]) => {
    const b = newBall([0, R, 0]);
    shoot(b, 0, +w);
    roda(c, b, 20);
    return Math.abs(-b.p[2] - d) > d * 0.04;
  });
  check('alcance da tacada', !erro.length, erro.join());
}
{
  const c = pista(c => c.rect(-20, -40, 20, 40)),
    erro = [];
  for (const v of [3, 6, 15, 25])
    for (const a of [10, 30, 45, 60, 80]) {
      let q,
        ok = false;
      roda(c, solta([20 - R - Math.cos(a * graus), R, 0], [v * Math.cos(a * graus), 0, v * Math.sin(a * graus)]), 3, b => {
        if (b.ev === 'wall') {
          const e = -b.v[0] / q[0],
            tang = b.v[2] / q[2];
          ok = Math.abs(e - 0.72) < 0.02 && Math.abs(tang - 1) < 0.01 && Math.abs(b.v[1]) < 0.01;
          return false;
        }
        q = [...b.v];
      });
      if (!ok) erro.push(`${v}@${a}`);
    }
  check('ricochete: tangente preservada, 72% da normal', !erro.length, erro.join(' '));
}
{
  const formas = {
    quarto: c => c.rect(-2, -2, 2, 2),
    'cunha aguda': c =>
      c.poly([
        [-2, 2],
        [2, 2],
        [0, -6],
      ]),
    disco: c => c.disc(0, 0, 2.5),
    'curva em S': c => c.path(0, 0, 1, 0, 1.2).cap().go(2).curve(120, 1.5).curve(-120, 1.5).go(1).end(true),
  };
  for (const k in formas) {
    const c = pista(formas[k]);
    let fora = 0;
    for (const v of [6, 16, 30])
      for (let i = 0; i < 40; i++) {
        const a = i * 0.1571 + 0.013,
          b = roda(c, solta([0.05, R, 0.1], [Math.cos(a) * v, 0, Math.sin(a) * v]), 25);
        if (b.oob || !b.rest || b.p[1] > R + 0.02) fora++;
      }
    check(`não atravessa nem sobe na mureta: ${k}`, !fora, `${fora} de 120`);
  }
}
{
  const c = pista(c =>
    c
      .path(0, 0, 2, 0, 3)
      .cap()
      .go(1)
      .go(20, { h: () => 0 })
      .end(true),
  );
  let salto = 0,
    ev = 0;
  roda(c, solta([0.3, R, 0], [0.2, 0, -15]), 3, b => {
    salto = Math.max(salto, Math.abs(b.p[1] - R), Math.abs(b.v[1]));
    if (b.ev) ev++;
    return b.p[2] > -17;
  });
  check('emendas do piso não dão tranco', salto < 1e-4 && !ev, `${salto} ev ${ev}`);
}
{
  // looping: compara com a energia que sobra depois do atrito no mesmo caminho
  const c = pista(c => c.path(0, 0, 2, 0, 1.5).cap().go(6).loop(1.35, 2.3).go(30).end(true));
  for (const v of [12.5, 15]) {
    let ent = 0,
      sai = 0,
      atrito = 0,
      ant = null,
      subiu = false;
    roda(c, solta([0, R, 0], [0, 0, -v]), 6, b => {
      if (b.p[2] < -3.9 && !ent) ent = sp(b);
      if (ent && ant && b.ground) atrito += (1.55 + 0.26 * sp(b)) * Math.hypot(b.p[0] - ant[0], b.p[1] - ant[1], b.p[2] - ant[2]);
      ant = [...b.p];
      if (b.p[1] > 2.3) subiu = true;
      if (subiu && b.p[1] < R + 0.02 && b.p[2] < -4.1) {
        sai = sp(b);
        return false;
      }
    });
    const ideal = Math.sqrt(Math.max(0, ent * ent - 2 * atrito));
    check(`looping conserva energia (entra a ${f2(ent)})`, subiu && Math.abs(sai / ideal - 1) < 0.08, `sai ${f2(sai)} ideal ${f2(ideal)}`);
  }
}
{
  // rampa íngreme demais para segurar a bola: ela inverte em vez de grudar no alto
  const rampa = g => {
    const c = pista(c =>
        c
          .path(0, 0, 2, 0, 3)
          .cap()
          .go(2)
          .go(8, { h: u => Math.tan(g * graus) * 8 * u })
          .go(4)
          .end(true),
      ),
      b = solta([0, R, 0.2], [0, 0, -3.2]);
    return roda(c, b, 20);
  };
  check('para em rampa suave', rampa(4).p[2] < -1, '');
  check('volta em rampa de 8 graus', rampa(8).p[2] > 0, '');
}
{
  const cup = [0, 0, -3],
    c = pista(c => c.rect(-30, -40, 30, 10), cup);
  const passa = (off, v) => {
    let alto = 0;
    const b = roda(c, solta([off, R, -2.4], [0, 0, -v]), 8, b => {
      alto = Math.max(alto, b.p[1] - R);
      return !b.rest;
    });
    return { b, alto };
  };
  check(
    'copo: devagar entra',
    [2, 3, 4, 5].every(v => passa(0, v).b.holed && passa(0.1, v).b.holed),
    '',
  );
  check(
    'copo: rápida passa por cima',
    [9, 12, 15].every(v => !passa(0, v).b.holed),
    '',
  );
  let alto = 0;
  for (let v = 2; v < 18; v += 0.5) for (const o of [0, 0.07, 0.14, 0.21, 0.28]) alto = Math.max(alto, passa(o, v).alto);
  check('copo: a borda não arremessa a bola para o alto', alto < 0.12, `subiu ${f2(alto)}`);
  const desvio = passa(0.2, 7).b;
  check('copo: borda desvia quem pega de lado', Math.abs(desvio.p[0] - 0.2) > 0.3, f2(desvio.p[0]));
  let preso = 0;
  for (let d = 0.02; d < 0.6; d += 0.013) {
    const b = roda(c, solta([d, R, -3], [0, 0, 0]), 10, b => !b.rest);
    if (d < CUP_R ? !b.holed || b.t > 1.5 : !b.rest || b.holed) preso++;
  }
  check('copo: ninguém fica pendurado na borda', !preso, `${preso}`);
}
{
  const c = pista(c => {
    c.rect(-3, -13, 3, 1.5);
    c.belt(0, -5, 3, 3, 90, 0, 3.2);
  });
  const b = roda(c, solta([0, R, -5], [0, 0, -0.5]), 30);
  check('esteira prende a bola na mureta e ela para', b.rest && !b.oob && b.t < 6, `oob ${b.oob} t ${f2(b.t)}`);
}
{
  const c = pista(c => {
      c.platform(0, 0, 0, 3, 3, [0, 0, 2], 7);
      c.rect(-5, -6, 5, 6, -2);
    }),
    b = solta([0, R, 0], [0, 0, 0]);
  let ref = null,
    der = 0;
  roda(c, b, 60, (b, t) => {
    const z = b.p[2] - 2 * Math.max(-1, Math.min(1, 1.5 * Math.sin((t / 7) * Math.PI * 2)));
    if (t > 5) ref ??= z;
    if (ref !== null) der = Math.max(der, Math.abs(z - ref));
  });
  check('plataforma leva a bola parada por 1 minuto', b.rest && !b.oob && der < 0.05, `oob ${b.oob} deriva ${f2(der)}`);
}
{
  const c = pista(c => {
      c.rect(-4, -4, 4, 4);
      c.spinner(0, 0, 4, 1.5);
    }),
    b = newBall([1.2, R, 0.5]);
  roda(c, b, 6, () => {});
  check('girador empurra bola parada', Math.hypot(b.p[0] - 1.2, b.p[2] - 0.5) > 0.3 && !b.oob, b.p.map(f2).join());
}
{
  // porta que encosta na mureta: a bola escapa pelo lado, não pela parede
  const c = pista(c => {
    c.path(0, 0, 2, 0, 3.6).cap().go(10).end(true);
    c.slider(0, -5, 1.7, 0.5, 1.1, 3.4, 90);
  });
  let fora = 0,
    vm = 0;
  for (let i = 0; i < 80; i++) {
    const s = i % 2 ? 1 : -1,
      b = solta([s * 1.6, R, -5 + (i / 80 - 0.5) * 0.7], [0, 0, 0]);
    roda(
      c,
      b,
      7,
      b => {
        vm = Math.max(vm, sp(b));
      },
      i % 2 ? 0 : 1.7,
    );
    if (b.oob || Math.abs(b.p[0]) > 1.7) fora++;
  }
  check('esmagada contra a mureta não atravessa', !fora && vm > 0.5 && vm < 9, `fora ${fora} vmax ${f2(vm)}`);
}
{
  const c = pista(c => c.rect(-2, -2, 2, 2));
  let r = 0;
  for (let i = 0; i < 40; i++) {
    const b = roda(c, solta([1.5 + i * 0.018, 1, 0], [(((i * 7) % 5) - 2) * 0.15, 0, 0.1]), 15);
    if (b.rest && b.p[1] > 0.3) r++;
  }
  check('não estaciona em cima da mureta', !r, `${r} de 40`);
}
{
  const c = pista(c => {
    c.rect(-3, -10, 3, 3, 0, { surf: 'ice' });
  });
  const b = roda(c, solta([0, R, 0], [4, 0, -15]), 25);
  check('para no gelo em menos de 14 s', b.rest && b.t < 14, f2(b.t));
}
{
  // giro: sai deslizando, vira rolamento e continua no ar
  const c = pista(c => c.rect(-60, -60, 60, 60)),
    b = newBall([0, R, 0]),
    r = [];
  shoot(b, 0, 0.6);
  roda(c, b, 1, b => {
    r.push((-b.w[0] * R) / Math.max(1e-6, sp(b)));
  });
  check('deslizar vira rolar', r[0] < 0.3 && Math.abs(r.at(-1) - 1) < 0.01, `${f2(r[0])} ${f2(r.at(-1))}`);
}
{
  // Partida longa em todas as pistas: a linha-guia (bola nova em outro World) prevê exatamente a bola do jogo,
  // toda bola termina parada, no copo ou fora, e nada sai do lugar em pista fechada e plana.
  let seed = 5,
    difere = 0,
    lerdas = 0,
    invalidas = 0;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    fugas = [];
  HOLES.forEach((h, i) => {
    const c = buildHole(i),
      A = new World(c),
      B = new World(c);
    let b = newBall(c.start),
      t = 0;
    for (let n = 0; n < 14; n++) {
      const a = rnd() * 6.283,
        w = 0.2 + 0.8 * rnd(),
        g = newBall(b.p);
      g.surf = b.surf;
      shoot(g, a, w, 1.1);
      shoot(b, a, w, 1.1);
      for (let k = 0; k < 32 / DT && !(b.rest || b.oob); k++) {
        t += DT;
        A.setTime(t);
        A.step(b);
        B.setTime(t);
        B.step(g);
      }
      if (b.p.some((x, j) => x !== g.p[j]) || b.holed !== g.holed) difere++;
      if (!b.p.every(Number.isFinite)) invalidas++;
      if (b.t > 20) lerdas++;
      if (b.oob) {
        if (['Cotovelo', 'Dança dos totens', 'Caixa de areia'].includes(h.name)) fugas.push(h.name);
        respawn(b);
      }
      if (b.holed) b = newBall(c.start);
    }
  });
  check('determinismo: a mira prevê a bola do jogo bit a bit', !difere, `${difere} diferentes`);
  check('toda bola termina', !lerdas && !invalidas, `lerdas ${lerdas} inválidas ${invalidas}`);
  check('ninguém sai de pista fechada', !fugas.length, fugas.join());
}
console.log(`${bad ? bad + ' caso(s) com defeito' : 'Física em ordem'} (${((performance.now() - T0) / 1000).toFixed(1)} s)`);
process.exit(bad ? 1 : 0);
