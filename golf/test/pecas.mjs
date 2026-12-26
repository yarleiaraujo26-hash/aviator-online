// Prova, na física real, que cada peça do construtor funciona e que o robô atravessa a pista dela.
import { Course } from '../src/course.js';
import { World, newBall, shoot, respawn, DT } from '../src/physics.js';
import { think, runAll } from '../src/bot.js';
import { Match } from '../src/match.js';
import { DEMOS, demo } from './pecas-pistas.mjs';

let mal = 0;
const certo = (nome, ok, info = '') => {
  if (!ok) mal++;
  if (!ok || process.argv[2] === '-v') console.log(ok ? 'ok ' : 'XX ', nome, info);
};
const perto = (a, b, e) => Math.abs(a - b) <= e;
// joga de `de` (chão) no rumo ang com força pow a partir de t0; f(b, t) olha cada passo
function joga(c, de, ang, pow, t0 = 0, f, max = 20, w = new World(c)) {
  const b = Array.isArray(de) ? newBall([de[0], de[1] + 0.16, de[2]]) : de;
  if (pow) shoot(b, ang, pow);
  else Object.assign(b, { rest: false });
  let t = t0;
  while (t < t0 + max) {
    t += DT;
    w.setTime(t);
    w.step(b);
    if (f?.(b, t)) break;
    if (b.holed || b.oob || (b.rest && !b.onMover)) break;
  }
  b.fim = t;
  return b;
}
const pista = f => {
  const c = new Course();
  c.tee(0, 0, 0);
  f(c);
  if (!c.cup) c.hole(0, 0, 60);
  return c.finish();
};
const reta = (c, L = 20, w = 3) => c.path(0, 0, 2, 0, w).cap().go(L);

{
  const c = pista(c =>
    reta(c)
      .at(() => c.gate(0, -4, 3, 0, { period: 4, open: 0.5 }))
      .end(true),
  );
  certo('portão aberto deixa passar', joga(c, [0, 0, 0], 0, 0.6, 0).p[2] < -6);
  certo('portão fechado devolve', joga(c, [0, 0, 0], 0, 0.6, 2).p[2] > -4);
  const b = joga(c, [0, 0, -4], 0, 0, 2.5, (b, t) => t > 5, 9);
  certo('portão subindo não prende a bola parada', !b.oob && b.p[1] > 0.1, b.p);
}
{
  const c = pista(c => c.path(0, 0, 2, 0, 2.6).cap().go(5).drawbridge(3, { period: 6 }).go(20).end(true));
  certo('ponte baixada leva ao outro lado', joga(c, [0, 0, 0], 0, 0.75, 0).p[2] < -6);
  certo('ponte erguida devolve', joga(c, [0, 0, 0], 0, 0.5, 3.6).p[2] > -3);
}
{
  const c = pista(c => c.path(0, 0, 2, 0, 2.6).cap().go(5).blinks(3, 1.8, { period: 4, on: 0.5 }).go(20).end(true));
  certo('placas acesas sustentam', joga(c, [0, 0, 0], 0, 0.8, 0).p[2] < -8.4);
  const b = joga(c, [0, 0, -4], 0, 0, 0);
  certo('placa some debaixo da bola parada', b.oob && perto(b.fim, 2, 0.8), b.fim);
}
for (const dy of [1.4, -1.4]) {
  const y0 = dy < 0 ? 1.4 : 0,
    c = pista(c => c.path(0, y0, 2, 0, 2.6).cap().go(5).lift(2.6, dy, { period: 6 }).go(20).end(true)),
    b = joga(c, [0, y0, -4.3], 0, 0, 0, (b, t) => t > 3.6);
  certo(`elevador leva a bola parada (${dy})`, b.rest && perto(b.p[1], y0 + dy + 0.16, 0.02), b.p);
  shoot(b, 0, 0.5);
  certo(`do elevador se chega ao outro piso (${dy})`, joga(c, b, 0, 0, 3.6).p[2] < -5.6 && !b.oob, b.p);
  const d = joga(c, [0, y0, -4.3], 0, 0, 0, (b, t) => t > 40, 60);
  certo(`esperar no elevador não tira a bola (${dy})`, !d.oob && d.rest);
}
{
  const c = pista(c => c.path(0, 0, 2, 0, 2.2).cap().go(5).rocker(4, { period: 5 }).go(20).end(true)),
    r = [0, 1, 2, 3, 4].map(t => joga(c, [0, 0, 0], 0, 0.62, t));
  certo(
    'gangorra: há hora de passar e hora de esperar',
    r.some(b => b.p[2] < -7) && r.some(b => !(b.p[2] < -7)),
    r.map(b => b.p[2].toFixed(1) + (b.oob ? 'x' : '')),
  );
}
{
  const c = pista(c => c.path(0, 0, 2, 0, 2.6).cap().go(5).turnbridge(4, { period: 4.5 }).go(20).end(true));
  certo('ponte giratória alinhada deixa passar', joga(c, [0, 0, 0], 0, 0.85, 0).p[2] < -7);
  certo('ponte giratória atravessada não', joga(c, [0, 0, 0], 0, 0.85, 4.5).oob);
  const b = joga(c, [0, 0, -4.2], 0, 0, 0, (b, t) => t > 5.5);
  certo('ponte giratória carrega a bola', perto(Math.abs(b.p[0]), 0.8, 0.1) && perto(b.p[2], -5, 0.1), b.p);
}
{
  const c = pista(c => {
    reta(c).end(true);
    c.roller(0, -5, 2.8, 2, 5);
  });
  const w = new World(c),
    b = newBall([0, 0.16, -5.8]);
  let t = 0;
  for (; t < 2; t += DT) {
    w.setTime(t);
    w.step(b);
  }
  certo('rolo empurra a bola parada', b.p[2] < -7 && !b.oob && b.p[1] < 0.5, b.p);
}
{
  const c = pista(c => reta(c, 4, 2.4).tunnel(5).go(10).end(true));
  let y = 0;
  const b = newBall([0, 0.16, -3]);
  b.v = [1, 9, -3];
  joga(c, b, 0, 0, 0, b => void (y = Math.max(y, b.p[1])));
  certo('túnel segura a bola que pula', y < 0.95 && !b.oob && Math.abs(b.p[0]) < 1.2, y);
}
{
  const c = pista(c => {
      c.arena(0, 0, 4);
      c.carousel(0, 0, 3, 45);
    }),
    b = joga(c, [0, 0, -1.8], 0, 0, 0, (b, t) => t > 2);
  certo('carrossel gira a bola parada', b.rest && b.onMover && b.p[0] > 1.5 && perto(b.p[2], 0, 0.5), b.p);
}
{
  const c = pista(c => {
    reta(c, 22).end(true);
    c.thin(0, -7, 1.5, 2);
  });
  certo('gelo fino: rápido atravessa', joga(c, [0, 0, 0], 0, 0.75).p[2] < -9);
  certo('gelo fino: devagar quebra', joga(c, [0, 0, 0], 0, 0.4).oob);
}
{
  const f = k =>
    joga(
      pista(c => {
        reta(c, 22, 6).end(true);
        c.magnet(1.2, -5, 2.5, k, { post: false });
      }),
      [0, 0, 0],
      0,
      0.6,
      0,
      b => b.p[2] < -7.5,
    ).p[0];
  certo('ímã puxa e empurra', f(8) > 0.15 && f(-8) < -0.15, [f(8), f(-8)]);
}
{
  const c = pista(c => {
    c.path(0, 0, 2, 0, 3).cap().go(8).door(1).go(3).swbridge(2.4, 1).go(20).end(true);
    c.button(1, -3, 1);
  });
  certo('porta trancada devolve', joga(c, [0, 0, 0], 0, 0.7).p[2] > -6);
  certo('ponte desligada não existe', joga(c, [0, 0, -7], 0, 0.5).oob);
  let evs = 0;
  const b = joga(c, [1, 0, 0], 0, 0.35, 0, b => void (evs += b.ev === 'button'));
  certo('interruptor aciona uma vez', evs === 1 && b.p.sw === 2, [evs, b.p.sw]);
  const s = joga(c, newBall(b.p), 0, 0.85);
  certo('linha-guia e robô herdam o interruptor', s.p[2] < -11.4 && !s.oob, s.p);
  respawn(b);
  certo('voltar à pista mantém o interruptor', b.p.sw === 2);
  certo('outra bola continua trancada', joga(c, [0, 0, 0], 0, 0.85).p[2] > -6);
}
for (const [h, dist, dy] of [
  [90, 9, 0],
  [-45, 6, 1.5],
  [0, 11, -1],
]) {
  const a = (h * Math.PI) / 180,
    c = pista(c => {
      reta(c, 6).end(true);
      c.cannon(0, -3, h, dist, { dy });
    });
  // sem chão no destino: mede só o voo
  c.killY = -99;
  const w = new World(c),
    d = newBall([0, 0.16, -3]);
  d.rest = false;
  let t = 0,
    saiu = false;
  while (t < 9) {
    t += DT;
    w.setTime(t);
    w.step(d);
    if (d.ev === 'cannon') saiu = true;
    if (saiu && d.v[1] < 0 && d.p[1] < 0.16 + dy) break;
  }
  const q = { x: d.p[0], z: d.p[2] };
  certo(`canhão acerta o alvo (${h}, ${dist}, ${dy})`, Math.hypot(q.x - Math.sin(a) * dist, q.z + 3 + Math.cos(a) * dist) < 0.15, [
    q.x,
    q.z,
  ]);
}
{
  const c = pista(c => {
    reta(c, 12).end(true);
    c.rect(4, -8, 16, 2, 0);
    c.portal([0, 0, -6, 180], [5, 0, -3, 90]);
  });
  let antes = 0,
    depois = 0,
    dir;
  joga(c, [0, 0, 0], 0, 0.7, 0, b => {
    if (b.tele) antes ||= Math.hypot(...b.tele.v);
    if (b.ev === 'teleOut') {
      depois = Math.hypot(...b.v);
      dir = [...b.v];
      return true;
    }
  });
  certo('portal mantém a velocidade e vira', perto(antes, depois, 1e-6) && dir[0] > 0.99 * depois, [antes, depois, dir]);
  const v = joga(c, [8, 0, -3], -Math.PI / 2, 0.4);
  certo('portal funciona de volta', perto(v.p[0], 0, 0.2) && v.p[2] > -6, v.p);
}
{
  const c = pista(c => {
    c.rect(-3, -12, 3, 2, 0, { bowls: [{ x: 0, z: -5, r: 1.7, d: 0.5, to: [20, 0, 0], heading: 90 }] });
    c.rect(18, -2, 30, 2, 0);
  });
  certo('ralo engole devagar', joga(c, [0, 0, 0], 0, 0.42).p[0] > 18);
  certo('ralo deixa passar rápido', joga(c, [0, 0, 0], 0, 0.95, 0, b => b.p[2] < -7).p[2] < -6.9);
}
{
  const c = pista(c => reta(c, 3).pipe(10, 0.9).go(3).end(true));
  let lados = 0,
    s = 0;
  const b = joga(c, [0, 0, 0], 0.5, 0.75, 0, b => {
    if (b.p[2] < -2 && b.p[2] > -9 && Math.abs(b.p[0]) > 0.3 && Math.sign(b.p[0]) !== s) {
      s = Math.sign(b.p[0]);
      lados++;
    }
  });
  certo('meia-pipa balança a bola', lados >= 2 && !b.oob, [lados, b.p]);
}
{
  const c = pista(c => {
    c.rect(-2, -6, 2, 1.5, 0);
    c.rect(-4, -20, 4, -8, 1);
    c.jump(0, -4, 0, 7, { dy: 1 });
  });
  let z = 0;
  joga(c, [0, 0, 0], 0, 0.5, 0, b => {
    if (b.p[2] < -8 && b.ground) z = b.p[2];
    return !!z;
  });
  certo('mola com pontaria cai na distância pedida', perto(z, -11, 0.6), z);
}
{
  const c = pista(c => {
    reta(c, 12).end(true);
    c.coins([0, 0, -2], [0, 0, -4], 3).coin(1.2, 0, -3);
  });
  certo('moedas: pega as três da linha, não a do lado', joga(c, [0, 0, 0], 0, 0.6).got.join() === '0,1,2');
  c.info = { name: 'x', par: 2 };
  const vi = [],
    m = new Match({
      mode: 'treino',
      holes: [0],
      custom: c,
      players: [{ id: 1, me: true }],
      on: (e, d) => e === 'coin' && vi.push(d.at[2]),
    });
  m.start(0);
  m.intro = 0;
  m.update(0.02);
  m.hit(m.me, 0, 0.6);
  for (let i = 0; i < 200; i++) m.update(1 / 30);
  certo('partida avisa cada moeda uma vez', vi.join() === '-2,-3,-4', vi);
}
{
  // o adversário da partida precisa copiar a posição junto com p.sw (ver copia() em physics.js)
  const c = pista(c => {
    c.path(0, 0, 2, 0, 2.4).cap().go(6).door(1).go(3).round(2.2).cup();
    c.button(0, 1, 1);
  });
  c.info = { name: 'x', par: 2 };
  const m = new Match({ mode: 'treino', holes: [0], custom: c, players: [{ id: 1, name: 'r', bot: true, skill: 1 }], on() {} }),
    r = m.players[0];
  m.start(0);
  r.ball.p.sw = 2;
  m.intro = 0;
  for (let i = 0; i < 4500 && !r.done; i++) m.update(1 / 30);
  certo('adversário sabe que a porta dele já abriu', r.done && !r.gaveUp, [r.strokes, r.ball.p]);
}
// emendas: rolando reto por várias peças a bola nunca salta nem desvia
{
  const c = pista(c => {
    c.path(0, 0, 2, 0, 3).cap().go(4).arena(3, 0).go(2).end();
    const z = c.guide.at(-1)[2];
    c.rect(-3, z - 6, 3, z, 0, {
      open: [
        [0, 1.5, 4.5],
        [2, 1.5, 4.5],
      ],
    });
    c.path(0, 0, z - 6, 0, 3)
      .go(20)
      .end(true);
  });
  let vy = 0;
  const b = joga(c, [0.7, 0, 0], 0, 1, 0, b => void (vy = Math.max(vy, b.v[1])));
  certo('emendas lisas', vy < 1e-3 && perto(b.p[0], 0.7, 1e-6), [vy, b.p]);
  let erro = '';
  try {
    pista(c => c.path(0, 0, 0, 0, 3).curve(90, 1).end());
  } catch (e) {
    erro = e.message;
  }
  certo('curva impossível avisa', /raio/.test(erro));
}

// ---------- robô ----------
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const k of DEMOS) {
  const c = demo(k),
    S = new World(c),
    res = [];
  // determinismo: o mesmo instante dá o mesmo resultado, não importa o que o mundo simulou antes
  const a = joga(
      c,
      c.start.map((v, i) => (i === 1 ? v - 0.16 : v)),
      0,
      0.8,
      1.7,
    ),
    B = joga(
      c,
      c.start.map((v, i) => (i === 1 ? v - 0.16 : v)),
      0,
      0.8,
      1.7,
      null,
      20,
      S,
    );
  certo(`${k}: determinístico`, a.p.join() === B.p.join());
  for (let g = 0; g < 3; g++) {
    const b = newBall(c.start),
      w = new World(c);
    let t = rnd() * 6,
      n = 0;
    while (!b.holed && n < 12) {
      const s = runAll(think(c, S, b.p, 1, t, b.surf, 40, rnd))[0];
      shoot(b, s.a + (rnd() - 0.5) * 0.02, s.w);
      n++;
      do {
        t += DT;
        w.setTime(t);
        w.step(b);
      } while (!b.holed && !b.oob && !b.rest);
      if (b.oob) respawn(b);
    }
    res.push(b.holed ? n : 99);
  }
  certo(`${k}: robô completa`, Math.max(...res) < 12, res.join());
}
console.log(mal ? `${mal} falha(s) nas peças` : 'Todas as peças funcionam');
process.exit(mal ? 1 : 0);
