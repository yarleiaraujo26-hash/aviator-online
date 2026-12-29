// Regras puras da partida: relógio, pontuação, classificação e eliminação. Sem navegador, sem 3D e sem física.
// match.js usa estas funções no jogo local e golf-salas.js usa as mesmas no servidor (por golf-regras.js, gerado no build).
export const LIMIT = 10;
export const RUSH_PTS = [10, 7, 5, 3, 2, 1];
// Segundos por buraco: relógio cheio e teto depois que o primeiro emboca
export const RELOGIO = { classic: [100, 45], duelo: [100, 45], rush: [75, 35], elim: [80, 35] };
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
// Eliminação: quem saiu depois vem antes; entre os vivos vale só o último buraco
export function pior(a, b) {
  const u = p => p.card.at(-1) || { s: 0, ok: true, t: 0, falta: 0 },
    x = u(a),
    y = u(b);
  return (b.fora || 99) - (a.fora || 99) || y.ok - x.ok || (x.ok ? x.s - y.s || x.t - y.t : x.falta - y.falta);
}
// Classificação da partida. Quem abandonou fica por último. Empates: tempo somado e, se ninguém terminou,
// quem parou mais perto do copo.
export function classifica(mode, ps) {
  if (mode === 'elim') return [...ps].sort(pior);
  return [...ps].sort(
    (a, b) => !!a.saiu - !!b.saiu || (mode === 'rush' ? b.pts - a.pts : a.total - b.total) || a.time - b.time || a.falta - b.falta,
  );
}
// Fecha o buraco i: soma tudo no cartão de cada um e, na Eliminação, devolve quem sai.
// ps: quem ainda está na partida, todos com done. longe(p): distância até o copo de quem não terminou.
export function encerra(ps, { mode, par, i }, longe) {
  const rush = mode === 'rush';
  ps.filter(p => !p.gaveUp)
    .sort((a, b) => a.doneT - b.doneT)
    .forEach((p, k) => (p.place = k + 1));
  for (const p of ps) {
    const falta = p.gaveUp ? longe(p) : 0;
    p.score = nota(p, ps, par);
    p.card.push({ s: p.score, ok: !p.gaveUp, t: p.gaveUp ? null : p.doneT, falta });
    p.total += p.score;
    p.falta += falta;
    p.time += p.gaveUp ? (rush ? 90 : 120) : p.doneT;
    p.gain = rush ? (p.gaveUp ? 0 : RUSH_PTS[p.place - 1] || 0) : 0;
    p.pts += p.gain;
  }
  if (mode !== 'elim') return [];
  // abandono conta como a saída do buraco
  const foi = ps.filter(p => p.saiu),
    sai = foi.length ? foi : [[...ps].sort(pior).at(-1)];
  for (const p of sai) p.fora = i + 1;
  return sai;
}
// Eliminação: só falta um e ele já não alcança ninguém (no empate perde quem demorou mais)
export function decidido(ps, parado) {
  const f = ps.filter(p => !p.done);
  if (f.length !== 1 || ps.some(p => p.gaveUp)) return false;
  const p = f[0];
  return p.strokes + (parado(p) ? 1 : 0) >= Math.max(...ps.filter(q => q !== p).map(q => q.strokes));
}
