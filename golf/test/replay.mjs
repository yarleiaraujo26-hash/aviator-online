// Prova que o replay repete a jogada exatamente: joga uma partida de treino com quadros de duração irregular,
// anota a bola a cada passo de física e compara, bit a bit, com a jogada refeita a partir só do estado inicial.
import { HOLES } from '../src/holes.js';
import { Match } from '../src/match.js';
import { copia } from '../src/physics.js';
import { BALL_R } from '../src/course.js';
import { think, runAll } from '../src/bot.js';
import { Gravador, Trilha } from '../src/jogada.js';

const so = process.argv[2] ? process.argv[2].split(',').map(Number) : HOLES.map((_, i) => i);
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const tr = new Trilha(),
  viu = {},
  conta = { jogadas: 0, passos: 0, ruins: 0, ms: 0, movel: 0 };
// o canhão existe em duas pistas e raramente fica no caminho do robô: nelas uma jogada sai da boca dele
const fila = [...so, ...(process.argv[2] ? [] : [-19, -49])];
for (const f of fila) {
  const h = Math.abs(f),
    canhao = f < 0;
  const g = new Gravador(),
    feitas = [];
  let m = null,
    vivo = [];
  m = new Match({
    mode: 'treino',
    holes: [h],
    players: [{ id: 'me', name: 'Eu', me: true, k: 1.03 }],
    rnd,
    on(ev, d) {
      if (ev === 'shot') {
        g.bate(m, d.p);
        vivo = [];
      }
      if (ev === 'ball') {
        viu[d.ev] = (viu[d.ev] || 0) + 1;
        const r = g.evento(m, d.p, d.ev);
        if (r) feitas.push([r, vivo.concat([[...d.p.ball.p, d.p.ball.p.sw || 0]])]);
      }
    },
  });
  m.start(0);
  const passo = m.world.step.bind(m.world);
  m.world.step = b => {
    if (g.atual && m.T > g.atual.T + 1e-9) vivo.push([...(m.ant || b.p)]);
    passo(b);
    m.ant = [...b.p, b.p.sw || 0];
  };
  m.intro = 0;
  m.update(0.01);
  g.novo();
  for (let q = 0; q < 14 && !m.me.done; q++) {
    for (let e = 0; e < 900 && !m.canShoot(); e++) m.update(0.004 + rnd() * 0.05);
    for (let e = 0, n = rnd() * 40; e < n; e++) m.update(0.004 + rnd() * 0.05);
    if (!m.canShoot()) continue;
    const b = m.me.ball,
      l = runAll(think(m.course, m.sim, copia(b.p), 1.03, m.T, b.surf, 40, rnd));
    if (canhao && !q) {
      const o = m.course.teles.find(t => t.mira).from;
      b.p = copia([o[0], o[1] + BALL_R, o[2] + 0.9]);
      l[0] = { a: 0, w: 0.2 };
    }
    m.ant = null;
    // uma em cada quatro sai torta, para o teste ver também areia, água e tabela
    m.hit(m.me, l[0].a + (q % 4 === 3 ? 0.5 : 0), l[0].w, 0.02);
    for (let e = 0; e < 1200 && g.atual; e++) m.update(0.004 + rnd() * 0.05);
  }
  const mexe = m.course.bodies.some(b => b.move || b.on);
  let mal = 0,
    np = 0;
  for (const [r, v] of feitas) {
    const t0 = performance.now();
    tr.refaz(r);
    conta.ms = Math.max(conta.ms, performance.now() - t0);
    conta.jogadas++;
    if (mexe) conta.movel++;
    np += tr.n;
    let ok = tr.fiel && v.length === tr.n + 1;
    // v[i] é a bola depois de i passos
    for (let i = 1; i <= tr.n && ok; i++) for (let j = 0; j < 3; j++) if (v[i][j] !== tr.P[i * 3 + j]) ok = false;
    if (!ok) {
      mal++;
      console.log('  diferente:', HOLES[h].name, r.fim, r.n, tr.n, tr.fiel, v.length);
    }
  }
  conta.passos += np;
  conta.ruins += mal;
  if (!feitas.length) {
    conta.ruins++;
    console.log('  nenhuma jogada em', h);
  }
  if (process.argv[2] || mal)
    console.log(mal ? 'XX' : 'ok', h, HOLES[h].name, feitas.length, 'jogadas', np, 'passos', feitas.map(([r]) => r.fim).join(' '));
}
if (!process.argv[2])
  for (const e of ['holed', 'oob', 'stop', 'wall', 'bumper', 'button', 'teleOut', 'cannon', 'spring', 'boost'])
    if (!viu[e]) {
      conta.ruins++;
      console.log('  o teste não passou por', e);
    }
console.log(
  `replay: ${conta.jogadas} jogadas (${conta.movel} em buraco com peça móvel), ${conta.passos} passos iguais bit a bit; pior caso ${conta.ms.toFixed(1)} ms; eventos ${JSON.stringify(viu)}`,
);
process.exit(conta.ruins ? 1 : 0);
