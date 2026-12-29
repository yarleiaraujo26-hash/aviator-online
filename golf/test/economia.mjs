// Simula semanas de vários jogadores na economia de verdade (meta.js e progresso/) e mostra o ritmo.
// node test/economia.mjs [--curto] [--dias 60] [--vezes 20]
const arg = (n, d) => (process.argv.includes(n) ? +process.argv[process.argv.indexOf(n) + 1] : d),
  curto = process.argv.includes('--curto'),
  DIAS = arg('--dias', curto ? 30 : 60),
  VEZES = arg('--vezes', curto ? 8 : 20),
  H = 36e5;
let seed = 1;
Math.random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const RealDate = Date;
let agora = 0;
globalThis.Date = class extends RealDate {
  constructor(...a) {
    super(...(a.length ? a : [agora]));
  }
  static now() {
    return agora;
  }
};
const M = await import('../src/meta.js'),
  { HOLES, THEMES, holesOf } = await import('../src/holes.js'),
  { anota, soma3 } = await import('../src/progresso/marcas.js'),
  C = await import('../src/progresso/conquistas.js'),
  T = await import('../src/progresso/temporada.js'),
  S = await import('../src/progresso/passos.js');

// jogos: partidas num dia jogado; dias: chance de jogar no dia; pos: chance de cada lugar com 6; duo: vitória no duelo.
// Os lugares vêm da medição de test/partidas.mjs; ace, atalho e moeda são por buraco.
const PERFIS = {
  casual: { jogos: [4, 7], dias: 0.8, vai: 1, pos: [24, 20, 18, 15, 13, 10], duo: 0.5, ace: 0.05, abaixo: 0.2 },
  novato: { jogos: [3, 5], dias: 0.7, vai: 1, pos: [12, 15, 17, 18, 19, 19], duo: 0.38, ace: 0.02, abaixo: 0.1 },
  'fim de semana': {
    jogos: [10, 16],
    dias: [1, 0, 0, 0, 0, 0, 1],
    vai: 2,
    pos: [24, 20, 18, 15, 13, 10],
    duo: 0.5,
    ace: 0.05,
    abaixo: 0.2,
  },
  assíduo: { jogos: [10, 15], dias: 1, vai: 3, pos: [30, 22, 16, 13, 11, 8], duo: 0.56, ace: 0.1, abaixo: 0.3 },
  maratonista: { jogos: [28, 40], dias: 1, vai: 4, pos: [34, 22, 15, 12, 10, 7], duo: 0.6, ace: 0.14, abaixo: 0.4 },
  azarado: { jogos: [4, 7], dias: 0.8, vai: 1, pos: [0, 0, 0, 0, 0, 100], duo: 0, ace: 0, abaixo: 0.05 },
};
const entre = (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
  chance = p => Math.random() < p;
const falhas = [];
const exige = (ok, t) => ok || falhas.push(t);

function recolhe() {
  const { P } = M;
  M.newDay();
  T.atual();
  for (let i = 0; i < 4; i++) {
    M.fila();
    const c = P.chests[i];
    if (c?.at && c.at <= agora) M.openChest(M.tiraBau(i).type);
  }
  while (P.guarda.length) M.openChest(P.guarda.shift());
  for (const i of P.daily.it)
    if (!i.got && i.p >= M.DAILY.find(d => d.id === i.id).n) {
      i.got = true;
      M.soma('desafios');
      T.ganha(T.DESAFIO);
      if (P.daily.it.every(x => x.got)) P.gems += M.FECHOU;
      M.openChest(M.DAILY.find(d => d.id === i.id).r);
    }
  for (const p of S.PASSOS) S.receber(p.id);
  for (let c; (c = C.prontas()[0]);) C.receber(c.id);
  T.receberTudo();
  // melhora o taco mais barato enquanto sobrar para algumas entradas
  for (let ok = true; ok;) {
    ok = false;
    const l = Object.keys(P.clubs)
      .filter(M.podeSubir)
      .sort((a, b) => P.clubs[a].lv - P.clubs[b].lv);
    if (l.length && P.coins - M.upCost(P.clubs[l[0]].lv) >= THEMES[0].fee * 3) ok = M.upgrade(l[0]);
  }
  // com folga, compra visual e depois baú, como faz quem tem o que gastar
  const folga = P.coins - Math.max(...THEMES.map((t, i) => (M.unlocked(i) ? t.fee : 0))) * 4,
    v = M.VISUAIS.filter(([k, b]) => (!b.via || b.via.te !== undefined) && !M.tem(k, b.id) && M.PRECO[b.rar] <= folga)[0];
  if (v) {
    P.coins -= M.PRECO[v[1].rar];
    P[v[0] + 's'].push(v[1].id);
  } else if (folga > M.CHESTS.lenda.preco && Object.values(P.clubs).some(c => c.lv < M.MAXLV)) {
    P.coins -= M.CHESTS.lenda.preco;
    M.openChest('lenda');
  }
}
function visita(f, n, r) {
  const { P } = M;
  recolhe();
  if (agora - P.hourly >= H) {
    P.hourly = agora;
    P.coins += 100;
  }
  if (M.luckyFree()) {
    M.useLucky();
    M.soma('sorte');
    const x = Math.random();
    if (x < 0.75) M.openChest(x < 0.03 ? 'lenda' : x < 0.15 ? 'ouro' : x < 0.4 ? 'prata' : 'madeira');
    else P.coins += 25;
  }
  for (let j = 0; j < n; j++) {
    agora += entre(4, 7) * 6e4;
    let ti = THEMES.length - 1;
    while (ti && (!M.unlocked(ti) || P.coins < THEMES[ti].fee * 3)) ti--;
    const fee = M.taxa(ti);
    if (P.coins < fee) {
      r.travou++;
      continue;
    }
    const modo = P.st.m === 1 ? 'rush' : ['classic', 'classic', 'rush', 'duelo', 'elim'][entre(0, 4)],
      duo = modo === 'duelo';
    let pos = 1;
    if (duo) pos = chance(f.duo) ? 1 : 2;
    else for (let x = Math.random() * 100; pos < 6 && x >= f.pos[pos - 1]; pos++) x -= f.pos[pos - 1];
    P.coins -= fee;
    for (const h of [...holesOf(ti)].sort(() => Math.random() - 0.5).slice(0, 7)) {
      const i = HOLES[h],
        s = chance(f.ace) ? 1 : chance(f.abaixo) ? Math.max(1, i.par - 1) : i.par + entre(0, 2);
      M.soma('sink');
      M.track('sink');
      M.track('bounce', entre(1, 8));
      if (modo === 'rush') M.track('rush');
      if (s === 1) {
        M.soma('ace');
        M.soma('ace-' + i.theme);
        M.track('ace');
      }
      if (s < i.par) {
        M.soma('abaixo');
        M.track('under');
      }
      if (s <= i.par - 2) M.soma('eagle');
      if (chance(0.1)) M.soma('atalho');
      if (chance(0.7)) M.track('limpo');
      M.maior('dentroMax', chance(0.7) ? M.soma('dentro') : (P.fatos.dentro = 0));
      for (let q = entre(0, 1); q--;) {
        M.soma('moeda');
        M.track('coin');
      }
      anota(i, s, entre(6, 40));
    }
    if (modo === 'elim' && pos < 6) M.track('elim');
    M.soma('m-' + THEMES[ti].id);
    if (pos === 1) M.soma('w-' + THEMES[ti].id);
    const b = M.premia({ pos, n: duo ? 2 : 6, modo, ti, free: !fee });
    T.ganha(T.deJogo(pos, duo ? 2 : 6));
    r.jogos++;
    r.cheio += b.cheio ? 1 : 0;
    r.minimo = Math.min(r.minimo, P.coins);
    for (let k = 1; k < THEMES.length; k++)
      if (r.mundo[k] === undefined && M.unlocked(k)) {
        r.mundo[k] = r.dia;
        r.noJogo[k] = r.jogos;
      }
    recolhe();
  }
}
function vida(f) {
  const ini = new RealDate(2026, 0, 1, 9).getTime();
  agora = ini;
  M.reset();
  C.novas();
  const r = { mundo: [], noJogo: [], jogos: 0, cheio: 0, travou: 0, minimo: 1e9, fotos: {}, estrelas: 0 };
  for (r.dia = 1; r.dia <= DIAS; r.dia++) {
    const d = new RealDate(2026, 0, r.dia, 9);
    agora = Math.max(agora, d.getTime());
    const p = r.dia === 1 ? 1 : Array.isArray(f.dias) ? f.dias[d.getDay()] : f.dias;
    if (chance(p)) {
      const n = entre(...f.jogos);
      for (let v = 0; v < f.vai; v++) {
        agora = Math.max(agora, d.getTime() + v * 3 * H);
        visita(f, Math.floor(n / f.vai) + (v < n % f.vai ? 1 : 0), r);
      }
    }
    const { P } = M;
    if (r.dia === 31) r.estrelas = P.temp[2026 * 12]?.e || 0;
    if ([1, 3, 7, 14, 30, 60].includes(r.dia))
      r.fotos[r.dia] = {
        nivel: M.level().l,
        moedas: P.coins,
        gemas: P.gems,
        tacos: Object.keys(P.clubs).length,
        maior: Math.max(...Object.values(P.clubs).map(c => c.lv)),
        baus: P.fatos.baus || 0,
        conq: C.CONQ.reduce((a, c) => a + C.recebido(c), 0),
        visuais: P.balls.length + P.trails.length + P.flags.length + P.festas.length,
        trilha: T.atual().n,
        estr: soma3(),
      };
  }
  return r;
}
const mediana = l => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
for (const [nome, f] of Object.entries(PERFIS)) {
  const l = [...Array(VEZES)].map((_, i) => {
    seed = 1000 * (i + 1) + nome.length;
    return vida(f);
  });
  const mundo = THEMES.map((_, k) => mediana(l.map(r => r.mundo[k] ?? 999))),
    travou = l.reduce((a, r) => a + r.travou, 0),
    trilha = mediana(l.map(r => r.fotos[30].trilha)),
    rico = Math.round(mediana(l.map(r => r.fotos[30].moedas)) / THEMES.at(-1).fee);
  if (!curto) {
    console.log(
      `\n${nome}: ${mediana(l.map(r => r.jogos))} partidas em ${DIAS} dias. Menor saldo ${Math.min(...l.map(r => r.minimo))}. Baú sem espaço ${Math.round((100 * l.reduce((a, r) => a + r.cheio, 0)) / l.reduce((a, r) => a + r.jogos, 0))}% das partidas. Sem moedas para jogar: ${travou}.`,
    );
    console.log(
      '  mundos abertos no dia: ' +
        THEMES.slice(1)
          .map(
            (t, i) => `${t.name} ${mundo[i + 1] > DIAS ? 'nunca' : mundo[i + 1]} (partida ${mediana(l.map(r => r.noJogo[i + 1] ?? 999))})`,
          )
          .join(', '),
    );
    console.table(
      Object.fromEntries(
        Object.keys(l[0].fotos).map(d => [
          'dia ' + d,
          Object.fromEntries(Object.keys(l[0].fotos[d]).map(k => [k, mediana(l.map(r => r.fotos[d][k]))])),
        ]),
      ),
    );
  }
  exige(!travou, `${nome} ficou ${travou} vezes sem moedas para jogar`);
  exige(rico <= 40, `${nome} junta moedas para ${rico} entradas do último mundo: falta em que gastar`);
  exige(mundo[1] === 1, `${nome} só abre o segundo mundo no dia ${mundo[1]}`);
  if (nome === 'casual') {
    exige(mundo.at(-1) >= 5 && mundo.at(-1) <= 15, `casual abre o último mundo no dia ${mundo.at(-1)}, fora de 5 a 15`);
    exige(trilha >= T.FIM * 0.8, `casual chega só ao degrau ${trilha} da temporada em 30 dias`);
  }
  if (nome === 'azarado') exige(mundo.at(-1) <= DIAS, 'quem sempre perde nunca abre o último mundo');
}
console.log(
  falhas.length
    ? 'FALHOU:\n- ' + falhas.join('\n- ')
    : `Economia em ordem (${Object.keys(PERFIS).length} perfis, ${VEZES} vidas de ${DIAS} dias cada).`,
);
process.exit(falhas.length ? 1 : 0);
