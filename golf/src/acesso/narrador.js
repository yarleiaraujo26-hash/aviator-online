// O que é lido em voz alta durante a partida: começo do buraco, vez, resultado de cada tacada do jogador e a posição quando ele pede.
// Mira e força só são lidas depois que param de mudar, e só para quem joga por teclado ou controle.
import { rumo, voltaAng } from '../camera.js';
import { fala } from './leitor.js';
import { meio } from './entrada.js';

const plural = (n, um, mais) => `${n} ${n === 1 ? um : mais}`,
  metros = d => (d < 1 ? 'menos de 1 metro' : plural(Math.round(d), 'metro', 'metros'));
const lado = a => {
  const g = Math.round((voltaAng(a) * 180) / Math.PI);
  if (Math.abs(g) < 4) return 'em frente';
  if (Math.abs(g) > 160) return 'atrás';
  return `${Math.abs(g)} graus à ${g > 0 ? 'direita' : 'esquerda'}`;
};
const ateCopo = m => {
  const b = m.me.ball.p,
    c = m.course.cup;
  return [Math.hypot(c[0] - b[0], c[2] - b[2]), Math.atan2(c[0] - b[0], -(c[2] - b[2]))];
};
const nome = d =>
  d <= -3 ? 'albatroz' : d === -2 ? 'eagle' : d === -1 ? 'birdie' : d === 0 ? 'par' : d === 1 ? 'bogey' : `${d} acima do par`;

// Texto completo da situação, dito a pedido (tecla L ou botão do controle) e mostrado também na tela
export function situacao(m, yaw) {
  const me = m.me,
    t = [];
  if (me.done) t.push(me.gaveUp ? 'Você não terminou este buraco.' : `Você embocou em ${plural(me.strokes, 'tacada', 'tacadas')}.`);
  else {
    const [d, a] = ateCopo(m);
    t.push(`Buraco a ${metros(d)}, ${lado(a - yaw)}.`);
    const r = rumo(m.course, me.ball.p);
    if (Math.abs(voltaAng(r - a)) > 0.2) t.push(`O caminho segue ${lado(r - yaw)}.`);
    t.push(`${me.strokes ? plural(me.strokes, 'tacada', 'tacadas') : 'Nenhuma tacada'}, par ${m.info.par}.`);
  }
  if (!m.solo) {
    t.push(`Você está em ${m.sorted().indexOf(me) + 1}º de ${m.players.length}.`);
    if (m.phase === 'play' && !me.done) t.push(`Restam ${plural(Math.max(0, Math.ceil(m.left)), 'segundo', 'segundos')}.`);
  }
  return t.join(' ');
}

let fora = 0,
  batida = 0;
export function evento(m, ev, d, yaw) {
  const me = m.me;
  if (!me) return;
  if (ev === 'hole') {
    fora = batida = 0;
    fala(
      `${m.solo ? '' : m.noDes ? 'Desempate, uma tacada só: ' : `Buraco ${m.i + 1} de ${m.holes.length}: `}${m.info.name}, par ${m.info.par}.`,
    );
  }
  if (ev === 'go') {
    const [q, a] = ateCopo(m);
    fala(`Sua vez. Buraco a ${metros(q)}, ${lado(a - yaw)}.`);
  }
  if (ev === 'shot' && d.p === me) batida = me.strokes;
  if (ev === 'ball' && d.p === me) {
    if (d.ev === 'oob') fora = 1;
    if (d.ev === 'stop' && !me.done && !fora && batida) {
      const [q] = ateCopo(m);
      fala(`Tacada ${me.strokes}. Parou a ${metros(q)} do buraco.`);
    }
    if (d.ev === 'stop') fora = 0;
  }
  if (ev === 'done' && d.p === me && m.phase === 'play')
    fala(
      d.gaveUp
        ? 'Limite de tacadas. Buraco encerrado.'
        : `Embocou em ${plural(me.strokes, 'tacada', 'tacadas')}: ${me.strokes === 1 ? 'de primeira' : nome(me.strokes - m.info.par)}.`,
    );
  if (ev === 'apito' && !me.done) fala('Tempo esgotado.');
  if (ev === 'tick' && d === 10) fala('Dez segundos.');
  if (ev === 'close' && !m.solo) {
    const i = m.ranking().indexOf(me) + 1;
    fala(`Fim do buraco. Você está em ${i}º de ${m.players.length + m.fora.filter(p => !m.players.includes(p)).length} no total.`, 1500);
  }
}

let parado = 0,
  ult = '',
  disse = '';
export function quadro(dt, m, ctl) {
  const x = ctl.carga?.fixo ? Math.round(ctl.carga.pw * 100) : -1,
    mexe = meio() === 'teclado' || meio() === 'controle';
  if (!mexe || (ctl.tecla <= 0 && x < 0) || !ctl.pode()) {
    parado = 0;
    ult = disse = '';
    return;
  }
  const a = rumo(m.course, m.me.ball.p),
    s = `${ctl.angulo.toFixed(3)} ${x}`;
  if (s !== ult) {
    ult = s;
    parado = 0;
    return;
  }
  parado += dt;
  if (parado < 0.7 || disse === s) return;
  const antes = disse.split(' ');
  disse = s;
  const t = [];
  if (antes[0] !== s.split(' ')[0]) {
    const l = lado(ctl.angulo - a);
    t.push(l === 'em frente' ? 'Mira no caminho.' : `Mira ${l} do caminho.`);
  }
  if (x >= 0 && antes[1] !== String(x)) t.push(`Força ${x}.`);
  fala(t.join(' '));
}
