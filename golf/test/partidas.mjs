// Joga partidas inteiras entre robôs, sem navegador, e mede se elas são justas.
// node partidas.mjs            relatório completo (menos de 60 s com 4 núcleos livres)
// node partidas.mjs --curto    versão do npm test: poucas partidas e só confere as regras
// node partidas.mjs --seg 200  mais tempo, números mais firmes
// node partidas.mjs --serie mediano   um jogador só, com a dificuldade mudando a cada partida
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { Match, LIMIT, BURACOS } from '../src/match.js';
import { HOLES, THEMES, holesOf } from '../src/holes.js';
import { remaining } from '../src/bot.js';
import { PERSONAS, BASE, escolher, embaralha, adapta, DIF0 } from '../src/rivais.js';

const DT = 1 / 30,
  // Modelo de jogador humano: mira pela linha-guia, pensa um pouco mais que a média e de vez em quando escorrega.
  // É uma suposição, não medição com gente; por isso a dificuldade se adapta em vez de ser fixa.
  HUMANO = { ...BASE, calma: 1.2, escapa: 0.07, fala: 0 },
  NIVEIS = { iniciante: 0.2, mediano: 0.45, bom: 0.7, craque: 0.9 };
const mulberry = a => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export function joga({ mode, ti, nivel, dif, seed, holes }) {
  const rnd = mulberry(seed),
    n = mode === 'duelo' ? 1 : 5,
    hs = holes || embaralha(holesOf(ti), rnd).slice(0, mode === 'elim' ? 5 : BURACOS),
    log = [],
    buracos = [];
  let pos;
  let erro = null;
  const eu = { id: 'me', name: 'Eu', me: true, bot: true, skill: nivel, perfil: HUMANO, k: 1.04 },
    m = new Match({
      mode,
      holes: hs,
      players: [eu, ...escolher(n, { dif, mode, ti, rnd })],
      rnd,
      relogio: () => 0,
      on(ev, d) {
        if (ev === 'shot') pos.get(d.p).w = d.pow;
        if (ev === 'ball' && d.ev === 'wall' && d.v > 0.8) pos.get(d.p).mur++;
        if (ev === 'close') buracos.push(d.last);
      },
    });
  let esperaMax = 0,
    dur = 0;
  for (let i = 0; i < hs.length || m.des; i++) {
    m.start(i);
    m.skipIntro();
    let t = 0,
      fimEu = null;
    pos = new Map(m.players.map(p => [p, { n: 0, mur: 0, d: remaining(m.course, m.course.start) }]));
    while (m.phase !== 'end') {
      m.update(DT);
      t += DT;
      if (eu.done && fimEu === null) fimEu = t;
      for (const p of m.players) {
        const q = pos.get(p);
        if (p.strokes > q.n && p.ball.rest && !p.ball.oob) {
          const d = p.ball.holed ? 0 : remaining(m.course, p.ball.p);
          log.push({ tac: 1, w: q.w, mur: q.mur, q: p.persona || 'eu', sk: p.skill, de: q.d, para: d, fora: p.ball.oob });
          q.n = p.strokes;
          q.mur = 0;
          q.d = d;
        }
      }
      if (t > 260) {
        erro = `buraco ${hs[i]} não terminou`;
        break;
      }
    }
    if (erro) break;
    dur += t;
    if (m.noDes) {
      if (m.players.some(p => p.strokes > 1 || !(p.des >= 0))) erro = 'desempate com mais de uma tacada ou sem distância';
      break;
    }
    if (fimEu !== null) esperaMax = Math.max(esperaMax, t - fimEu);
    for (const p of [...m.players]) {
      const c = p.card.at(-1);
      log.push({ h: hs[i], q: p.persona || 'eu', me: !!p.me, sk: p.skill, n: p.strokes, s: c.s, ok: c.ok, t: p.doneT, mode });
    }
    // regras que não podem falhar
    const ok = m.players.filter(p => !p.gaveUp).map(p => p.score);
    if (m.players.some(p => p.gaveUp && ok.some(s => s >= p.score))) erro = 'quem não terminou ficou na frente de quem terminou';
    if (m.players.some(p => p.strokes > LIMIT) && mode !== 'rush') erro = 'passou do limite de tacadas';
    if (mode === 'elim' && !m.des && m.fora.length !== i + 1) erro = 'a eliminação não tirou exatamente um';
    if (buracos.at(-1)) break;
  }
  const rk = m.ranking();
  if (!erro && !buracos.at(-1)) erro = 'a partida não fechou';
  if (rk.length !== n + 1 || new Set(rk).size !== n + 1) erro = 'classificação incompleta';
  const chave = mode === 'rush' ? 'pts' : 'total';
  return {
    pos: rk.indexOf(eu) + 1,
    n: n + 1,
    log,
    erro,
    dur,
    esperaMax,
    empate: mode !== 'elim' && rk[0][chave] === rk[1][chave],
    des: !!m.des,
    rk: rk.map(p => p.persona || 'eu'),
  };
}

const MODOS = ['classic', 'rush', 'duelo', 'elim'],
  arg = (k, f = Number) => process.argv.includes(k) && f(process.argv[process.argv.indexOf(k) + 1]),
  med = (a, f) => (a.length ? a.reduce((x, y) => x + f(y), 0) / a.length : NaN),
  f1 = x => (Number.isFinite(x) ? x.toFixed(1) : '-'),
  f2 = x => (Number.isFinite(x) ? x.toFixed(2) : '-'),
  pc = x => (Number.isFinite(x) ? Math.round(x * 100) + '%' : '-');

function curto() {
  let bad = 0;
  MODOS.forEach((mode, i) => {
    const r = joga({ mode, ti: i % THEMES.length, nivel: 0.45, dif: DIF0, seed: 11 + i });
    if (r.erro) bad++;
    console.log(
      `${r.erro ? 'XX ' : 'ok '} partida ${mode}: ${r.erro || `${r.n} jogadores, ${Math.round(r.dur)} s, espera de ${f1(r.esperaMax)} s`}`,
    );
  });
  process.exit(bad ? 1 : 0);
}

// Com os buracos já jogados, sorteia milhares de partidas para firmar as taxas de vitória.
function sorteia(banco, mode, nivel, nPart) {
  const rnd = mulberry(5),
    porH = {};
  for (const x of banco) ((porH[x.h] ||= {})[x.q] ||= []).push(x);
  const uma = (h, q, sk) => {
    const l = porH[h]?.[q];
    if (!l) return null;
    for (let i = 0; i < 60; i++) {
      const x = l[Math.floor(rnd() * l.length)];
      if (rnd() < Math.exp(-(((x.sk - sk) / 0.09) ** 2))) return x;
    }
    return l.reduce((a, b) => (Math.abs(b.sk - sk) < Math.abs(a.sk - sk) ? b : a));
  };
  let dif = { ...DIF0 },
    v = 0,
    c = 0,
    pos = 0,
    d = 0;
  for (let g = 0; g < nPart + 80; g++) {
    const ti = g % THEMES.length,
      hs = embaralha(holesOf(ti), rnd).slice(0, mode === 'elim' ? 5 : BURACOS),
      pts = [10, 7, 5, 3, 2, 1];
    let js = [{ persona: 'eu', skill: nivel }, ...escolher(mode === 'duelo' ? 1 : 5, { dif, mode, ti, rnd })],
      lugar = 0;
    const n = js.length;
    js.forEach(j => ((j.s = j.t = j.p = 0), (j.sorte = rnd())));
    for (const h of hs) {
      const lin = js.map(j => ({ j, x: uma(h, j.persona, j.skill) })).filter(l => l.x);
      if (lin.length < js.length) return null;
      if (mode === 'rush') {
        lin.forEach(l => (l.j.p += l.x.ok ? pts[lin.filter(q => q.x.ok && q.x.s < l.x.s).length] : 0));
      } else if (mode === 'elim') {
        lin.sort((a, b) => a.x.s - b.x.s || rnd() - 0.5);
        const f = lin.at(-1).j;
        js = js.filter(j => j !== f);
        if (f.persona === 'eu') {
          lugar = js.length + 1;
          break;
        }
      }
      lin.forEach(l => {
        l.j.s += l.x.s;
        l.j.t += l.x.t;
      });
    }
    if (mode === 'elim') lugar ||= 1;
    else
      lugar = js.sort((a, b) => b.p - a.p || (mode === 'rush' ? 0 : a.s - b.s) || a.sorte - b.sorte).findIndex(j => j.persona === 'eu') + 1;
    dif = adapta(dif, mode, lugar, n);
    if (g < 80) continue;
    c++;
    v += lugar === 1;
    pos += lugar;
    d += dif[mode === 'rush' ? 'r' : 'c'];
  }
  return { v: v / c, pos: pos / c, dif: d / c };
}

function relatorio(rs, seg) {
  const log = rs.flatMap(r => r.log),
    b = log.filter(x => x.h !== undefined),
    tac = log.filter(x => x.tac),
    tabela = (t, l) => {
      console.log('\n' + t);
      console.table(l);
    };
  console.log(`${rs.length} partidas inteiras, ${b.length} buracos e ${tac.length} tacadas em ${seg} s`);
  const porB = {};
  HOLES.forEach((h, i) => {
    // força do jogador mediano, sem a Eliminação, que corta buracos no meio
    const l = b.filter(x => x.h === i && x.mode !== 'elim' && x.mode !== 'rush' && x.sk > 0.25 && x.sk < 0.65),
      m = med(l, x => x.n);
    porB[`${i} ${h.name}`] = {
      par: h.par,
      'par justo': l.length > 8 ? Math.max(2, Math.min(4, Math.round(m - 0.2))) : '?',
      tacadas: f2(m),
      segundos: f1(med(l, x => x.t)),
      primeira: pc(med(l, x => x.ok && x.n === 1)),
      '4 ou mais': pc(med(l, x => x.n >= 4)),
      desiste: pc(med(l, x => !x.ok)),
      n: l.length,
    };
  });
  tabela('Buracos, jogador de força média', porB);
  const mm = {};
  for (const mode of MODOS)
    THEMES.forEach((t, ti) => {
      const l = rs.filter(r => r.mode === mode && r.ti === ti),
        x = l.flatMap(r => r.log.filter(y => y.h !== undefined));
      if (!l.length) return;
      mm[`${mode} / ${t.name}`] = {
        partidas: l.length,
        'segundos por partida': Math.round(med(l, r => r.dur)),
        'tacadas por buraco': f2(med(x, y => y.n)),
        'segundos por buraco': f1(
          med(
            x.filter(y => y.ok),
            y => y.t,
          ),
        ),
        primeira: pc(med(x, y => y.ok && y.n === 1)),
        'não termina': mode === 'elim' ? 'n/a' : pc(med(x, y => !y.ok)),
        'empate no topo': mode === 'elim' ? 'n/a' : pc(med(l, r => r.empate)),
        desempate: pc(med(l, r => r.des)),
        'espera máxima': f1(Math.max(...l.map(r => r.esperaMax))),
      };
    });
  tabela('Modos e mundos', mm);
  const pp = {};
  for (const q of [...Object.keys(PERSONAS), 'eu']) {
    const l = b.filter(x => x.q === q && x.mode !== 'elim'),
      cl = l.filter(x => x.mode !== 'rush'),
      t = tac.filter(x => x.q === q),
      perto = t.filter(x => x.de < 3);
    pp[PERSONAS[q]?.rotulo || 'Jogador'] = {
      tacadas: f2(med(l, x => x.n)),
      segundos: f1(med(cl, x => x.t)),
      primeira: pc(med(l, x => x.ok && x.n === 1)),
      'força de longe': pc(
        med(
          t.filter(x => x.de > 6),
          x => x.w,
        ),
      ),
      'muretas por tacada': f2(med(t, x => x.mur)),
      'fora da pista': pc(med(t, x => x.fora || (x.para === x.de && x.para > 0))),
      'acerta de perto': pc(med(perto, x => x.para === 0)),
      'vitórias (mesas de 6)': pc(
        med(
          rs.filter(r => r.n === 6 && r.rk.includes(q)),
          r => r.rk[0] === q,
        ),
      ),
      absurdas: pc(med(t, x => x.para > x.de + 4)),
    };
  }
  tabela('Personalidades', pp);
  const hh = {};
  for (const [lo, hi] of [
    [-0.25, 0],
    [0, 0.2],
    [0.2, 0.4],
    [0.4, 0.6],
    [0.6, 0.8],
    [0.8, 1],
  ]) {
    const l = b.filter(x => !x.me && x.mode !== 'elim' && x.sk >= lo && x.sk < hi);
    hh[`${lo} a ${hi}`] = {
      buracos: l.length,
      tacadas: f2(med(l, x => x.n)),
      primeira: pc(med(l, x => x.ok && x.n === 1)),
      'não termina': pc(med(l, x => !x.ok)),
    };
  }
  tabela('Habilidade dos adversários', hh);
  const vv = {},
    serie = arg('--serie', String);
  if (serie) {
    for (const mode of MODOS) {
      const l = rs.filter(r => r.mode === mode && r.k > 12);
      vv[mode] = { partidas: l.length, venceu: pc(med(l, r => r.pos === 1)), 'posição média': f1(med(l, r => r.pos)) };
    }
    tabela(`Jogador ${serie}, dificuldade se ajustando partida a partida`, vv);
  } else
    for (const nv in NIVEIS)
      for (const mode of MODOS) {
        const s = sorteia(b, mode, NIVEIS[nv], 3000);
        vv[`${nv} / ${mode}`] = {
          venceu: s ? pc(s.v) : '-',
          'posição média': s ? f1(s.pos) : '-',
          'dificuldade encontrada': s ? f2(s.dif) : '-',
        };
      }
  tabela('Vitórias do jogador com a dificuldade ajustada (3 mil sorteios dos buracos acima)', vv);
  const erros = rs.filter(r => r.erro);
  console.log(
    erros.length ? `${erros.length} partidas com problema: ${[...new Set(erros.map(r => r.erro))].join('; ')}` : 'Nenhuma regra violada',
  );
  process.exit(erros.length ? 1 : 0);
}

if (!isMainThread) {
  // cada processo joga séries com a dificuldade se adaptando, como no jogo real
  const { seed, ate, serie } = workerData,
    series = {},
    nomes = serie ? [serie] : Object.keys(NIVEIS);
  for (let i = 0; Date.now() < ate; i++) {
    const mode = MODOS[i % 4],
      nv = nomes[(Math.floor(i / 4) + seed) % nomes.length],
      s = (series[nv] ||= { dif: { ...DIF0 }, k: 0 }),
      v = ((i * 0.618 + seed * 0.23) % 1.1) - 0.15,
      ti = (Math.floor(i / 16) + i + seed * 2) % THEMES.length,
      r = joga({ mode, ti, nivel: NIVEIS[nv], dif: serie ? s.dif : { c: v, r: v }, seed: i * 7919 + seed * 104729 });
    s.dif = adapta(s.dif, mode, r.pos, r.n);
    parentPort.postMessage({ ...r, mode, ti, nv, k: s.k++ });
  }
} else if (process.argv[1]?.endsWith('partidas.mjs')) {
  if (process.argv.includes('--curto')) curto();
  const seg = arg('--seg') || 45,
    n = Math.min(4, availableParallelism()),
    rs = [];
  let vivos = n;
  for (let i = 0; i < n; i++)
    new Worker(new URL(import.meta.url), { workerData: { serie: arg('--serie', String), seed: i + 1, ate: Date.now() + seg * 1000 } })
      .on('message', r => rs.push(r))
      .on('error', e => {
        throw e;
      })
      .on('exit', () => --vivos || relatorio(rs, seg));
}
