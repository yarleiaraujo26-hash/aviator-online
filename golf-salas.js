// Salas online do Tacada Real. Cada jogador simula a própria bola e um deles, o "motor", simula também as do computador.
// O servidor manda no resto: quem está na sala, sorteio, relógio comum, contagem de tacadas e placar.
// As regras vêm de golf/src/regras.js (golf-regras.js é gerado por golf/build.mjs), as mesmas do jogo local.
const crypto = require('crypto');
const {
  PARES,
  DESEMPATES,
  BURACOS,
  LIMIT,
  APITO,
  FIM,
  T_DES,
  tempos,
  classifica,
  empatados,
  encerra,
  encerraDes,
  decidido,
  escolher,
} = require('./golf-regras.js');
const QTD = PARES.map(l => l.length),
  PAR = PARES.flat(),
  VAGAS = 6,
  LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  MODOS = ['classic', 'rush', 'duelo', 'elim'],
  // habilidade média dos adversários: c vale para partidas por tacadas, r para a Corrida
  NIVEL = {
    facil: { c: 0.1, r: 0.05 },
    medio: { c: 0.45, r: 0.4 },
    dificil: { c: 0.8, r: 0.75 },
  };
// Tempos em ms. Os testes trocam alguns para não esperar.
const TEMPOS = {
  intro: 4400,
  placar: 7000,
  volta: 60000, // para quem caiu voltar à mesma partida
  lobby: 20000, // idem, com a sala parada
  dono: 5000, // quanto a sala espera um dono que caiu
  mudo: 12000, // sem nenhuma mensagem (o cliente manda "hora" a cada 3 s)
  atraso: 700, // folga da rede quando o relógio zera
  resolve: 4000, // depois do último humano, antes de o motor adiantar os robôs
  limite: 9000, // teto para os robôs se resolverem
  caido: 10000, // só falta quem caiu: quanto os outros esperam
  passo: 250,
};
const LIM = { salas: 300, criar: 30 };
const E_REST = 10,
  E_FALTA = 14,
  E_N = 19,
  E_PUB = 13; // o resto do estado só serve para retomar a bola

const num = (v, a, b) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a);
const int = (v, a, b) => Math.floor(num(v, a, b));
const txt = (v, n) =>
  (typeof v === 'string' ? v.slice(0, 80) : '')
    .replace(/[\p{Cc}\p{Cf}<>]/gu, '')
    .trim()
    .slice(0, n);
const ident = (v, d) => (typeof v === 'string' && /^[\w-]{1,16}$/.test(v) ? v : d);
const sorteia = (a, n) => {
  a = [...a];
  const o = [];
  while (o.length < n && a.length) o.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]);
  return o;
};

module.exports = function golf(io, { tempos: tt, limites } = {}) {
  const ns = io.of('/golf'),
    salas = new Map(),
    criadas = new Map(),
    T = { ...TEMPOS, ...tt },
    L = { ...LIM, ...limites };

  // ---------- sala ----------
  const novoCodigo = () => {
    let c;
    do c = Array.from({ length: 4 }, () => LETRAS[crypto.randomInt(32)]).join('');
    while (salas.has(c));
    return c;
  };
  const resumo = s => ({
    code: s.code,
    mode: s.mode,
    theme: s.theme,
    n: s.n,
    bots: s.bots,
    host: s.host,
    jogando: s.fase !== 'sala',
    qtd: QTD,
    players: [...s.p.values()].map(p => ({
      id: p.id,
      name: p.name,
      skin: p.skin,
      cor: p.cor,
      pronto: p.pronto,
      rev: p.rev,
      caiu: !p.k,
      espera: s.fase !== 'sala' && !s.j.includes(p),
    })),
  });
  const avisa = s => ns.to(s.code).emit('room', resumo(s));
  const naPartida = (s, ev, d) => ns.to(s.code + '#').emit(ev, d);
  const vagas = s => (s.mode === 'duelo' ? 2 : VAGAS);
  const buracosDe = s => (s.theme < 0 ? PAR.length : QTD[s.theme]);
  function ajusta(s, d) {
    if (MODOS.includes(d?.mode)) s.mode = d.mode;
    if (Number.isInteger(d?.theme) && d.theme >= -1 && d.theme < QTD.length) s.theme = d.theme;
    if ([3, 5, 7, 10].includes(d?.n)) s.n = d.n;
    if (d?.bots === '' || (typeof d?.bots === 'string' && Object.hasOwn(NIVEL, d.bots))) s.bots = d.bots;
    while (s.n > buracosDe(s)) s.n = { 10: 7, 7: 5 }[s.n] || 3;
  }
  function entra(s, k, d) {
    const cores = [...s.p.values(), ...s.j].map(p => p.cor),
      p = {
        id: 'j' + ++s.seq,
        tok: crypto.randomBytes(12).toString('hex'),
        name: txt(d?.name, 14) || 'Jogador',
        skin: ident(d?.skin, 'classica'),
        trail: ident(d?.trail, 'nuvem'),
        cor: [0, 1, 2, 3, 4, 5].find(c => !cores.includes(c)) ?? [0, 1, 2, 3, 4, 5].find(c => ![...s.p.values()].some(q => q.cor === c)),
        pronto: false,
        rev: false,
        vis: true,
      };
    s.p.set(p.id, p);
    liga(s, p, k);
    return p;
  }
  function liga(s, p, k) {
    if (p.k && p.k !== k) {
      const v = p.k;
      v.data.sala = v.data.eu = null;
      v.emit('trocado');
      v.disconnect(true);
    }
    p.k = k;
    p.caiu = 0;
    p.vis = true;
    k.data.sala = s;
    k.data.eu = p;
    k.join(s.code);
    if (s.fase !== 'sala' && s.j.includes(p)) k.join(s.code + '#');
  }
  function sai(s, p, motivo) {
    if (!s.p.delete(p.id)) return;
    const k = p.k;
    p.k = null;
    if (k) {
      k.data.sala = k.data.eu = null;
      k.leave(s.code);
      k.leave(s.code + '#');
    }
    if (!s.p.size) return void salas.delete(s.code);
    if (s.host === p.id) passaDono(s);
    if (s.fase !== 'sala' && s.j.includes(p)) {
      p.saiu = true;
      if (!p.done) Object.assign(p, { done: true, gaveUp: true, doneT: tempoDe(s) });
      naPartida(s, 'saiu', { id: p.id, motivo });
      if (s.j.some(q => !q.bot && !q.saiu)) {
        motor(s);
        confere(s);
      } else para(s);
    }
    avisa(s);
  }
  function passaDono(s) {
    const l = [...s.p.values()];
    s.host = (l.find(p => p.k) || l[0]).id;
  }

  // ---------- partida ----------
  function comeca(s) {
    if (s.fase !== 'sala') return 'A partida já começou';
    const gente = [...s.p.values()].filter(p => p.k);
    if (gente.length > vagas(s)) return 'O Duelo é para 2 jogadores';
    if (gente.some(p => p.id !== s.host && !p.pronto)) return 'Ainda falta alguém marcar que está pronto';
    if (gente.length < 2 && !s.bots) return 'Falta pelo menos mais uma pessoa, ou complete com o computador';
    s.j = gente;
    if (s.bots) {
      const livres = [0, 1, 2, 3, 4, 5].filter(c => !gente.some(p => p.cor === c)),
        nomes = new Set();
      for (const b of escolher(vagas(s) - gente.length, {
        dif: NIVEL[s.bots],
        mode: s.mode,
      }))
        if (!nomes.has(b.name)) {
          nomes.add(b.name);
          s.j.push({
            id: 'c' + ++s.seq,
            name: b.name,
            skin: b.skin,
            persona: b.persona,
            skill: b.skill,
            bot: true,
            cor: livres.shift(),
          });
        }
    }
    for (const p of s.j) {
      Object.assign(p, {
        card: [],
        total: 0,
        time: 0,
        pts: 0,
        falta: 0,
        fora: 0,
        des: undefined,
        prim: undefined,
        saiu: false,
        pronto: false,
        rev: false,
      });
      p.k?.join(s.code + '#');
    }
    const ini = QTD.slice(0, Math.max(0, s.theme)).reduce((a, b) => a + b, 0),
      pool = Array.from({ length: buracosDe(s) }, (_, i) => i + ini),
      n = Math.min(pool.length, s.mode === 'elim' ? s.j.length - 1 : s.n),
      novos = pool.filter(h => !s.holes.includes(h));
    s.holes = sorteia(novos.length >= n ? novos : pool, n);
    s.partida = ++s.np;
    s.i = -1;
    s.motor = null;
    s.des = s.prox = null;
    s.fim1 = null;
    buraco(s);
    avisa(s);
    return '';
  }
  // quem joga o buraco atual
  const vivos = s => s.j.filter(p => !p.fora && (!s.des || s.des.ps.includes(p.id)));
  const tempoDe = s => Math.max(0, (Date.now() - s.t0) / 1000);
  function buraco(s) {
    s.i++;
    s.fase = 'jogo';
    s.des = s.prox;
    s.prox = null;
    s.par = s.des ? 1 : PAR[s.holes[s.i]];
    const [cheio, teto] = s.des ? [T_DES, T_DES] : tempos(s.mode, s.par);
    s.t0 = Date.now() + T.intro;
    s.tempo = cheio;
    s.teto = teto;
    s.fim = s.t0 + cheio * 1000;
    s.primeiro = false;
    s.fecha = s.resolve = s.soCaido = 0;
    s.resolvendo = false;
    for (const p of s.j)
      if (!p.fora)
        Object.assign(p, {
          strokes: 0,
          done: !!p.saiu,
          gaveUp: !!p.saiu,
          doneT: 0,
          place: 0,
          est: null,
          tiro: 0,
          parado: true,
          segue: false,
          prim: undefined,
        });
      else p.segue = false;
    motor(s, true);
    for (const p of s.j) p.k?.emit('hole', foto(s, p));
  }
  const publico = p => ({
    id: p.id,
    name: p.name,
    skin: p.skin,
    trail: p.trail,
    cor: p.cor,
    bot: !!p.bot,
    persona: p.persona,
    skill: p.skill,
    caiu: !p.bot && !p.k,
    saiu: !!p.saiu,
    fora: p.fora,
    card: p.card,
    total: p.total,
    time: p.time,
    pts: p.pts,
    falta: p.falta,
    des: p.des,
    strokes: p.strokes,
    done: p.done,
    gaveUp: p.gaveUp,
    doneT: p.doneT,
    est: p.est,
  });
  const foto = (s, p) => ({
    partida: s.partida,
    mode: s.mode,
    holes: s.holes,
    i: s.i,
    des: s.des,
    fase: s.fase,
    t0: s.t0,
    fim: s.fim,
    tempo: s.tempo,
    motor: s.motor,
    resolvendo: s.resolvendo,
    eu: p.id,
    ps: s.j.map(publico),
  });
  // Quem simula os robôs: de preferência o mesmo de antes; aba escondida ou conexão caída passa a vez.
  function motor(s, quieto) {
    if (s.fase === 'sala') return;
    const l = s.j.filter(p => p.k),
      m = l.find(p => p.id === s.motor && p.vis) || l.find(p => p.vis) || l.find(p => p.id === s.motor) || l[0];
    if (!m || m.id === s.motor) return;
    s.motor = m.id;
    if (!quieto)
      naPartida(s, 'motor', {
        id: m.id,
        ps: s.j.filter(p => p.bot).map(({ id, strokes, est }) => ({ id, strokes, est })),
      });
  }
  // Decide se o buraco acabou. Chamada a cada acontecimento e a cada passo do relógio do servidor.
  function confere(s) {
    if (s.fase !== 'jogo') return;
    const t = Date.now(),
      v = vivos(s),
      ab = v.filter(p => !p.done);
    if (v.filter(p => !p.saiu).length < 2) return fechar(s);
    if (!ab.length) {
      s.fecha ||= t + (s.resolvendo ? 300 : FIM * 1000);
      if (t >= s.fecha) fechar(s);
      return;
    }
    if (s.mode === 'elim' && !s.des && decidido(v, p => p.parado)) return fechar(s);
    if (t > s.fim + APITO * 1000 + T.atraso) return fechar(s);
    if (t > s.fim + T.atraso && ab.every(p => p.parado || (!p.bot && !p.k))) return fechar(s);
    const gente = ab.filter(p => !p.bot);
    if (gente.some(p => p.k)) s.soCaido = s.resolve = 0;
    else if (gente.length) {
      s.soCaido ||= t + T.caido;
      if (t >= s.soCaido)
        for (const p of gente) {
          Object.assign(p, { done: true, gaveUp: true, doneT: tempoDe(s) });
          naPartida(s, 'done', {
            id: p.id,
            strokes: p.strokes,
            t: p.doneT,
            gaveUp: true,
          });
        }
    } else if (!s.resolvendo) {
      s.resolve ||= t + T.resolve;
      if (t >= s.resolve) {
        s.resolvendo = true;
        s.resolve = t + T.limite;
        naPartida(s, 'resolve', {});
      }
    } else if (t >= s.resolve) fechar(s);
  }
  function fechar(s) {
    if (s.fase !== 'jogo') return;
    s.fase = 'placar';
    const v = vivos(s);
    for (const p of v) if (!p.done) Object.assign(p, { done: true, gaveUp: true, doneT: tempoDe(s) });
    const era = s.des,
      longe = p => (p.est ? p.est[E_FALTA] : 999);
    let sai = [];
    if (era) encerraDes(v, { mode: s.mode, i: s.i }, longe);
    else sai = encerra(v, { mode: s.mode, par: s.par, i: s.i }, longe);
    const ativos = vivos(s).filter(p => !p.saiu);
    // sem gente na disputa não há por que assistir aos robôs até o fim
    const emp = !era && (s.mode === 'elim' ? !sai.length : s.i >= s.holes.length - 1) ? empatados(s.mode, s.j).map(p => p.id) : [];
    s.prox = emp.length
      ? {
          hole: DESEMPATES[Math.floor(Math.random() * DESEMPATES.length)],
          ps: emp,
        }
      : null;
    s.ultimo = !s.prox && (!!era || s.i >= s.holes.length - 1 || ativos.length < 2 || ativos.every(p => p.bot));
    s.ate = Date.now() + T.placar;
    s.fim1 = {
      partida: s.partida,
      i: s.i,
      last: s.ultimo,
      vai: s.prox,
      des: !!era,
      ate: s.ate,
      ordem: classifica(s.mode, s.j).map(p => p.id),
      ps: s.j.map(p => ({
        ...publico(p),
        est: undefined,
        place: p.place,
        score: p.score,
        gain: p.gain,
        prim: p.prim,
      })),
    };
    naPartida(s, 'close', s.fim1);
  }
  function para(s) {
    s.fase = 'sala';
    ns.in(s.code + '#').socketsLeave(s.code + '#');
    s.j = [];
  }
  function segue(s) {
    if (!s.ultimo) return buraco(s);
    naPartida(s, 'over', { partida: s.partida });
    para(s);
    avisa(s);
  }

  // ---------- relógio do servidor ----------
  function passo(s, t) {
    for (const p of [...s.p.values()]) {
      if (p.k && t - p.k.data.visto > T.mudo) p.k.disconnect(true);
      if (!p.k && t - p.caiu > (s.fase !== 'sala' && s.j.includes(p) ? T.volta : T.lobby)) sai(s, p, 'tempo');
      if (salas.get(s.code) !== s) return;
    }
    const h = s.p.get(s.host);
    if (!h.k && t - h.caiu > T.dono && [...s.p.values()].some(p => p.k)) {
      passaDono(s);
      avisa(s);
    }
    if (s.fase === 'jogo') confere(s);
    else if (s.fase === 'placar') {
      const g = s.j.filter(p => p.k);
      if (t >= s.ate || (g.length && g.every(p => p.segue))) segue(s);
    }
  }
  const relogio = setInterval(() => {
    const t = Date.now();
    for (const s of [...salas.values()])
      try {
        passo(s, t);
      } catch (e) {
        // uma sala com defeito some sem levar as outras nem o processo
        console.error('golf: sala encerrada por erro', e);
        salas.delete(s.code);
        ns.to(s.code).emit('fechada');
        for (const p of s.p.values()) if (p.k) p.k.data.sala = p.k.data.eu = null;
        ns.in(s.code).socketsLeave([s.code, s.code + '#']);
      }
    for (const [ip, l] of criadas) if (t - l[0] > 60000) criadas.delete(ip);
  }, T.passo);
  relogio.unref();

  // ---------- mensagens ----------
  ns.on('connection', k => {
    k.data.visto = Date.now();
    const baldes = {
      pos: [60, 30],
      entrar: [6, 0.5],
      say: [3, 1],
      geral: [60, 15],
    };
    for (const b in baldes)
      baldes[b] = {
        n: baldes[b][0],
        max: baldes[b][0],
        r: baldes[b][1],
        t: Date.now(),
      };
    let abuso = 0,
      avisado = false;
    const pode = b => {
      const q = baldes[b],
        t = Date.now();
      q.n = Math.min(q.max, q.n + ((t - q.t) / 1000) * q.r);
      q.t = t;
      if (q.n >= 1) return (q.n--, true);
      if (++abuso > 500) k.disconnect(true);
      return false;
    };
    // f(dados, responde, sala, jogador)
    const ouve = (ev, f, balde = 'geral') =>
      k.on(ev, (...a) => {
        try {
          k.data.visto = Date.now();
          const cb = typeof a.at(-1) === 'function' ? a.pop() : () => {};
          if (!pode(balde)) return cb({ err: 'Muitas tentativas. Espere um pouco.' });
          f(a[0], cb, k.data.sala, k.data.eu);
        } catch (e) {
          // um aviso por conexão, para ninguém encher o registro de propósito
          if (!avisado) console.error('golf: mensagem ignorada', ev, e?.message);
          avisado = true;
        }
      });
    const dentro = (ev, f, balde) => ouve(ev, (d, cb, s, p) => s && p && f(d, cb, s, p), balde);
    const dono = (ev, f) => dentro(ev, (d, cb, s, p) => s.host === p.id && s.fase === 'sala' && f(d, cb, s, p));

    ouve('hora', (d, cb) => cb(Date.now()));
    ouve(
      'create',
      (d, cb, s) => {
        if (s) return cb({ err: 'Você já está em uma sala' });
        const ip = k.handshake.address,
          l = criadas.get(ip) || [Date.now(), 0];
        if (salas.size >= L.salas || l[1] >= L.criar)
          return cb({
            err: 'Há salas demais abertas agora. Tente em alguns minutos.',
          });
        l[1]++;
        criadas.set(ip, l);
        const r = {
          code: novoCodigo(),
          mode: 'classic',
          theme: -1,
          n: BURACOS,
          bots: '',
          p: new Map(),
          j: [],
          holes: [],
          fase: 'sala',
          i: -1,
          seq: 0,
          np: 0,
        };
        ajusta(r, d);
        salas.set(r.code, r);
        const p = entra(r, k, d);
        r.host = p.id;
        cb({ eu: p.id, tok: p.tok, sala: resumo(r) });
      },
      'entrar',
    );
    ouve(
      'join',
      (d, cb, s) => {
        if (s) return cb({ err: 'Você já está em uma sala' });
        const r = salas.get(txt(d?.code, 4).toUpperCase());
        if (!r) return cb({ err: 'Sala não encontrada. Confira o código.' });
        if (k.data.expulso === r.code) return cb({ err: 'O anfitrião tirou você desta sala' });
        if (r.p.size >= vagas(r)) return cb({ err: 'A sala está cheia' });
        const p = entra(r, k, d);
        cb({ eu: p.id, tok: p.tok, sala: resumo(r) });
        avisa(r);
      },
      'entrar',
    );
    // Quem caiu ou recarregou a página volta com a senha que recebeu ao entrar.
    ouve('volta', (d, cb, s) => {
      if (s) return cb({ err: 'Você já está em uma sala' });
      const r = salas.get(txt(d?.code, 4).toUpperCase()),
        p = r?.p.get(d?.id);
      if (!p || typeof d.tok !== 'string' || d.tok !== p.tok)
        return cb({
          err: 'A partida acabou ou a sua vaga foi liberada',
          fim: true,
        });
      if (d.livre && p.k) return cb({ err: 'Esta partida está aberta em outra aba', fim: true });
      liga(r, p, k);
      const joga = r.fase !== 'sala' && r.j.includes(p);
      cb({
        eu: p.id,
        tok: p.tok,
        sala: resumo(r),
        jogo: joga ? foto(r, p) : null,
        close: r.fim1,
      });
      if (joga) {
        k.to(r.code + '#').emit('voltou', { id: p.id });
        motor(r);
        // o motor pode ser ele mesmo, que perdeu o que aconteceu enquanto estava fora
      }
      avisa(r);
    });
    dentro('sair', (d, cb, s, p) => sai(s, p, 'saiu'));
    dono('cfg', (d, cb, s) => {
      if (d?.mode === 'duelo' && s.p.size > 2) return k.emit('aviso', 'O Duelo é para 2 jogadores');
      ajusta(s, d);
      avisa(s);
    });
    dentro('pronto', (d, cb, s, p) => {
      if (s.fase !== 'sala') return;
      p.pronto = !!d;
      p.rev = false;
      avisa(s);
    });
    dono('expulsa', (d, cb, s, eu) => {
      const p = s.p.get(d);
      if (!p || p === eu) return;
      if (p.k) {
        p.k.data.expulso = s.code;
        p.k.emit('expulso');
      }
      sai(s, p, 'expulso');
    });
    dono('start', (d, cb, s) => {
      const e = comeca(s);
      if (e) k.emit('aviso', e);
    });
    // Revanche: quando todos os que ficaram querem, começa sozinha.
    dentro('revanche', (d, cb, s, p) => {
      if (s.fase !== 'sala') return;
      p.rev = p.pronto = true;
      const g = [...s.p.values()].filter(q => q.k);
      if (!g.every(q => q.rev) || comeca(s)) avisa(s);
    });
    dentro('vis', (d, cb, s, p) => {
      p.vis = !!d;
      motor(s);
    });
    dentro('segue', (d, cb, s, p) => {
      if (s.fase !== 'placar' || !s.j.includes(p) || p.segue) return;
      p.segue = true;
      const g = s.j.filter(q => q.k);
      naPartida(s, 'prontos', {
        n: g.filter(q => q.segue).length,
        de: g.length,
      });
    });
    dentro(
      'say',
      (d, cb, s, p) => {
        if (s.fase === 'sala' || !s.j.includes(p)) return;
        // frase de robô: { id, tipo, n }, só do motor
        const b = d?.id && s.motor === p.id && s.j.find(q => q.bot && q.id === d.id);
        if (b)
          k.to(s.code + '#').emit('say', {
            id: b.id,
            tipo: ident(d.tipo, 'bom'),
            n: int(d.n, 0, 9),
          });
        else naPartida(s, 'say', { id: p.id, n: int(d?.n, 0, 5) });
      },
      'say',
    );

    // A bola de quem fala, ou a de um robô se quem fala é o motor
    const minha = (s, p, id) => {
      if (s.fase !== 'jogo') return null;
      const q = id === undefined || id === p.id ? p : s.motor === p.id && s.j.find(x => x.bot && x.id === id);
      return q && vivos(s).includes(q) && !q.saiu ? q : null;
    };
    // Maior instante aceitável: o relógio do servidor mais a folga da estimativa do cliente
    const agora = (s, q) => (s.resolvendo && q.bot ? (s.fim - s.t0) / 1000 + APITO + 1 : (Date.now() - s.t0) / 1000 + 1.5);
    const corrige = q =>
      k.emit('corrige', {
        id: q.id,
        strokes: q.strokes,
        done: q.done,
        gaveUp: q.gaveUp,
      });
    dentro(
      'pos',
      (d, cb, s, p) => {
        if (s.fase !== 'jogo' || !Array.isArray(d) || d.length > VAGAS) return;
        const fora = [];
        let certo = false;
        for (const m of d) {
          if (!Array.isArray(m) || m.length !== E_N + 1) continue;
          const q = minha(s, p, m[0]),
            e = m.slice(1);
          if (!q || q.done || !e.every(v => typeof v === 'number' && Math.abs(v) < 1e6)) continue;
          if (e[0] < 0 || e[0] > agora(s, q) || (q.est && e[0] < q.est[0])) continue;
          if (e.slice(1, 4).some(v => Math.abs(v) > 500) || e.slice(4, 7).some(v => Math.abs(v) > 60)) continue;
          q.est = e;
          const era = q.parado;
          q.parado = !!(e[E_REST] & 1) && e[0] >= q.tiro;
          if (q.parado && q.strokes === 1) q.prim ??= e[E_FALTA];
          if (q.parado !== era || e[E_REST] & 1 || e[E_REST + 1]) certo = true;
          fora.push([q.id, ...e.slice(0, E_PUB)]);
        }
        if (!fora.length) return;
        // parada e rebatida não podem se perder; o resto do movimento pode
        (certo ? k : k.volatile).to(s.code + '#').emit('pos', fora);
        if (certo) confere(s);
      },
      'pos',
    );
    dentro('shot', (d, cb, s, p) => {
      const q = minha(s, p, d?.id);
      if (!q || !d) return;
      const t = d.T,
        ok =
          !q.done &&
          d.i === s.i &&
          d.n === q.strokes + 1 &&
          (s.des ? !q.strokes : s.mode === 'rush' || q.strokes < LIMIT) &&
          typeof t === 'number' &&
          t >= (q.strokes ? q.tiro + 0.2 : 0) &&
          t <= agora(s, q) &&
          t <= (s.fim - s.t0) / 1000 + 0.6;
      if (!ok) return corrige(q);
      q.strokes++;
      q.tiro = t;
      q.parado = false;
      k.to(s.code + '#').emit('shot', {
        id: q.id,
        n: q.strokes,
        T: t,
        w: num(d.w, 0, 1),
      });
    });
    dentro('done', (d, cb, s, p) => {
      const q = minha(s, p, d?.id);
      if (!q || q.done || d?.i !== s.i) return;
      const t = d.t,
        caiu = !d.gaveUp;
      if (typeof t !== 'number' || !(t >= q.tiro + (caiu ? 0.05 : 0)) || t > agora(s, q) || (caiu && !q.strokes)) return corrige(q);
      Object.assign(q, { done: true, gaveUp: !caiu, doneT: t });
      if (caiu && q.strokes === 1) q.prim = 0;
      if (caiu && !s.primeiro) {
        s.primeiro = true;
        const f = Date.now() + s.teto * 1000;
        if (f < s.fim && !s.resolvendo) {
          s.fim = f;
          naPartida(s, 'relogio', { fim: f, id: q.id });
        }
      }
      k.to(s.code + '#').emit('done', {
        id: q.id,
        strokes: q.strokes,
        t,
        gaveUp: q.gaveUp,
      });
      confere(s);
    });
    dentro('resolvido', (d, cb, s, p) => {
      if (s.resolvendo && s.motor === p.id && vivos(s).every(q => q.done || q.bot)) fechar(s);
    });
    k.on('disconnect', () => {
      const { sala: s, eu: p } = k.data;
      if (!s || p.k !== k) return;
      p.k = null;
      p.caiu = Date.now();
      p.pronto = p.rev = false;
      if (s.fase !== 'sala' && s.j.includes(p)) naPartida(s, 'caiu', { id: p.id, ate: p.caiu + T.volta });
      motor(s);
      avisa(s);
    });
  });
  return { salas, fim: () => clearInterval(relogio) };
};
module.exports.QTD = QTD;
module.exports.DESEMPATES = DESEMPATES;
