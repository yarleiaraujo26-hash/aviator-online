// Regras puras da partida: relógio, pontuação, classificação e eliminação. Sem navegador, sem 3D e sem física.
// match.js usa estas funções no jogo local e golf-salas.js usa as mesmas no servidor (por golf-regras.js, gerado no build).
export const LIMIT = 10;
export const RUSH_PTS = [10, 7, 5, 3, 2, 1];
export const BURACOS = 7; // por partida; a Eliminação tem um a menos que os jogadores
// Segundos por buraco: relógio cheio e teto depois que o primeiro emboca. Só a Corrida tem teto: nos outros modos
// quem joga com calma não perde tempo porque alguém foi rápido.
export const RELOGIO = { classic: [100, 100], duelo: [100, 100], rush: [60, 40], elim: [90, 90] };
export const T_DES = 40; // segundos para a tacada única do desempate
export const APITO = 8; // com o relógio zerado, quanto a bola que está rolando ainda pode andar
export const FIM = 1.6; // pausa entre o último jogador terminar e o buraco fechar
// buraco de par 4 é mais longo
export const tempos = (mode, par) => (RELOGIO[mode] || RELOGIO.classic).map(s => s + 20 * Math.max(0, par - 3));

// Quem não termina nunca fica melhor do que quem terminou, senão valeria a pena parar de jogar.
export function nota(p, ps, par) {
  if (p.done && !p.gaveUp) return p.strokes;
  const pior = Math.max(0, ...ps.filter(q => q.done && !q.gaveUp).map(q => q.strokes));
  return Math.max(p.strokes + 2, par + 3, pior + 1);
}
// O que vale em cada modo. O tempo nunca decide nada: ele só limita o buraco.
const valor = (mode, p) => (mode === 'rush' ? -p.pts : p.total);
// Igual até aqui: vence quem usou menos tacadas no último buraco, depois no penúltimo, e assim por diante
const retro = (a, b) => {
  for (let i = 1; i <= Math.min(a.card.length, b.card.length); i++) {
    const d = a.card.at(-i).s - b.card.at(-i).s;
    if (d) return d;
  }
  return 0;
};
// des: distância até o copo no buraco de desempate (ausente para quem não jogou)
const noDes = (a, b) => (a.des === undefined || b.des === undefined ? 0 : a.des - b.des);
// Eliminação: quem saiu depois vem antes; entre os vivos vale só o último buraco. No empate fica quem deixou
// a primeira tacada mais perto do copo; entre os dois últimos quem decide é o desempate.
export function pior(a, b) {
  const u = p => p.card.at(-1) || { s: 0, ok: true, falta: 0 },
    x = u(a),
    y = u(b);
  return (
    (b.fora || 99) - (a.fora || 99) ||
    y.ok - x.ok ||
    (x.ok ? x.s - y.s : x.falta - y.falta) ||
    noDes(a, b) ||
    (a.prim ?? 999) - (b.prim ?? 999)
  );
}
// Classificação da partida: quem abandonou fica por último; empate se resolve no buraco de desempate e, para quem
// não o jogou, pelos últimos buracos.
export function classifica(mode, ps) {
  if (mode === 'elim') return [...ps].sort(pior);
  return [...ps].sort((a, b) => !!a.saiu - !!b.saiu || valor(mode, a) - valor(mode, b) || noDes(a, b) || retro(a, b) || a.falta - b.falta);
}
// Quem joga o desempate: todos os empatados que disputam o 1º, o 2º ou o 3º lugar, desde que haja gente entre eles.
export function empatados(mode, ps) {
  const l = classifica(mode, ps).filter(p => !p.saiu);
  if (mode === 'elim') {
    const v = l.filter(p => !p.fora),
      [a, b] = v.map(p => p.card.at(-1));
    return v.length === 2 && a.ok && b.ok && a.s === b.s && v.some(p => !p.bot) ? v : [];
  }
  const o = [];
  for (let i = 0; i < Math.min(3, l.length);) {
    const g = l.filter(p => valor(mode, p) === valor(mode, l[i]));
    if (g.length > 1 && g.some(p => !p.bot)) o.push(...g);
    i += g.length;
  }
  return o;
}
// Fecha o buraco i: soma tudo no cartão de cada um e, na Eliminação, devolve quem sai.
// ps: quem ainda está na partida, todos com done. longe(p): distância até o copo de quem não terminou.
export function encerra(ps, { mode, par, i }, longe) {
  const rush = mode === 'rush';
  for (const p of ps) p.place = p.gaveUp ? 0 : 1 + ps.filter(q => !q.gaveUp && q.strokes < p.strokes).length;
  for (const p of ps) {
    const falta = p.gaveUp ? longe(p) : 0;
    p.score = nota(p, ps, par);
    p.card.push({ s: p.score, ok: !p.gaveUp, t: p.gaveUp ? null : p.doneT, falta });
    p.total += p.score;
    p.falta += falta;
    p.time += p.gaveUp ? (rush ? 90 : 120) : p.doneT;
    // mesmas tacadas, mesmos pontos
    p.gain = rush ? (p.gaveUp ? 0 : RUSH_PTS[p.place - 1] || 0) : 0;
    p.pts += p.gain;
  }
  if (mode !== 'elim') return [];
  // abandono conta como a saída do buraco
  const foi = ps.filter(p => p.saiu),
    sai = foi.length ? foi : empatados(mode, ps).length ? [] : [[...ps].sort(pior).at(-1)];
  for (const p of sai) p.fora = i + 1;
  return sai;
}
// Fecha o buraco de desempate: uma tacada cada um, vale a distância até o copo (0 = embocou).
export function encerraDes(ps, { mode, i }, longe) {
  for (const p of ps) {
    p.des = p.gaveUp ? longe(p) : 0;
    p.score = p.gain = 0;
  }
  if (mode !== 'elim') return [];
  const pp = [...ps].sort((a, b) => !!a.saiu - !!b.saiu || pior(a, b)).at(-1);
  pp.fora = i + 1;
  return [pp];
}
// Eliminação: só falta um e ele já não alcança ninguém
export function decidido(ps, parado) {
  const f = ps.filter(p => !p.done);
  if (f.length !== 1 || ps.some(p => p.gaveUp)) return false;
  const p = f[0];
  return p.strokes + (parado(p) ? 1 : 0) > Math.max(...ps.filter(q => q !== p).map(q => q.strokes));
}
