// Motor de áudio: mesa de mixagem, vozes, espaço, laços, música e ambiente sobre qualquer contexto WebAudio
// (o normal, do jogo, e o OfflineAudioContext dos testes).
import { rnd } from './sintese.js';
import { S } from './efeitos.js';
import { INST, TEMAS, Musica } from './musica.js';
import { AMB, LACOS } from './ambiente.js';
import { escreve } from './oficina.js';

const HORIZONTE = 0.6, // quanto a música é agendada à frente; cobre engasgos do jogo
  VOZES = 28;
const lim = (x, a, b) => Math.max(a, Math.min(b, x));

export class Motor {
  // oficina: Worker que escreve as amostras (opcional)
  constructor(ac, vol, oficina) {
    this.ac = ac;
    this.marcos = [];
    this.oficina = oficina;
    if (oficina) {
      oficina.onmessage = ({ data: d }) => {
        if (d.m) this.marcos.shift()?.();
        else if (!this.cache.has(d.k)) this.cache.set(d.k, this.buffer(d.c, d.sr));
      };
      // falhou: refaz o preparo aqui mesmo
      oficina.onerror = () => {
        this.oficina = null;
        this.marcos = [];
        this.pronto = this.prontoA = null;
      };
    }
    this.vol = vol;
    this.vivas = 0; // fontes tocando ou agendadas
    this.vozes = 0; // só efeitos
    this.cache = new Map();
    this.fila = [];
    this.fim = []; // [quando, função]: desmonte do que já silenciou
    this.ult = {};
    this.vez = {};
    this.ouv = { p: [0, 0, 0], yaw: 0 };
    this.lacos = {};
    this.mus = null;
    this.quer = { tema: null, amb: null };
    this.tens = 0;
    this.ate = 0; // fim do último abaixamento da música
    this._mesa();
  }
  ganho(v, out) {
    const g = this.ac.createGain();
    g.gain.value = v;
    if (out) g.connect(out);
    return g;
  }
  _filtro(tipo, f, out) {
    const b = this.ac.createBiquadFilter();
    b.type = tipo;
    b.frequency.value = f;
    b.Q.value = 0.5;
    b.connect(out);
    return b;
  }
  _mesa() {
    const ac = this.ac,
      teto = ac.createWaveShaper(),
      n = 2049,
      c = new Float32Array(n);
    // limitador e, por garantia, um teto suave que nunca passa de 0,96
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1,
        a = Math.abs(x);
      c[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.26 * Math.tanh((a - 0.7) / 0.26));
    }
    teto.curve = c;
    teto.connect(ac.destination);
    this.saida = this.ganho(1, teto);
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -9;
    comp.knee.value = 8;
    comp.ratio.value = 14;
    comp.attack.value = 0.002;
    comp.release.value = 0.16;
    // o compressor do navegador soma volume por conta própria; aqui ele é devolvido
    comp.connect(this.ganho(0.62, this.saida));
    this.soma = this.ganho(1.45, comp);
    this.efx = this.ganho(this.vol.s, this.soma);
    this.ui = this.ganho(this.vol.s, this.soma);
    this.musVol = this.ganho(this.vol.m, this.soma);
    this.baixa = this.ganho(1, this.musVol);
    this.musLp = this._filtro('lowpass', 20000, this.baixa);
    this.ambVol = this.ganho(this.vol.a, this.soma);
    this.ambLp = this._filtro('lowpass', 20000, this.ambVol);
    this.ecoS = this.ganho(1);
    this.ecoM = this.ganho(1);
    this._sala('bosque');
  }
  volume(vol) {
    this.vol = vol;
    const t = this.ac.currentTime;
    for (const [g, v] of [
      [this.efx, vol.s],
      [this.ui, vol.s],
      [this.musVol, vol.m],
      [this.ambVol, vol.a],
    ])
      g.gain.setTargetAtTime(v, t, 0.03);
  }
  buffer(canais, sr) {
    const b = this.ac.createBuffer(canais.length, canais[0].length, sr);
    canais.forEach((c, i) => b.copyToChannel(c, i));
    return b;
  }
  // amostra pedida por receita (ver oficina.js): da memória ou escrita na hora
  escrita(p) {
    const [c, sr] = escreve(p);
    return this.buffer(c, sr);
  }
  guarda(k, p) {
    let b = this.cache.get(k);
    if (!b) this.cache.set(k, (b = this.escrita(p)));
    return b;
  }
  // preparo antecipado, fora do caminho do jogo: no Worker ou, sem ele, um pouco a cada batida
  prepara(k, p) {
    if (this.cache.has(k)) return;
    if (this.oficina) this.oficina.postMessage({ k, p });
    else this.fila.push(() => this.guarda(k, p));
  }
  // chama f quando tudo o que foi pedido até aqui estiver pronto
  marco(f) {
    if (this.oficina) {
      this.marcos.push(f);
      this.oficina.postMessage({ m: 1 });
    } else this.fila.push(f);
  }
  _acustica(id) {
    const [dur, brilho, refl = []] = AMB[id].sala;
    return [dur, brilho, refl, this.ac.sampleRate];
  }
  // a sala tem envio próprio por barramento, para a música não ecoar no volume dos efeitos
  _sala(id) {
    const ac = this.ac,
      velha = this.eco,
      nova = [];
    const ir = this.guarda('sala' + id, ['sala', ...this._acustica(id)]);
    for (const [ent, out] of [
      [this.ecoS, this.efx],
      [this.ecoM, this.baixa],
    ]) {
      const c = ac.createConvolver(),
        g = this.ganho(0, out);
      c.buffer = ir;
      ent.connect(c);
      c.connect(g);
      g.gain.setTargetAtTime(1, ac.currentTime, 0.15);
      nova.push([ent, c, g]);
    }
    this.eco = nova;
    if (velha)
      for (const [ent, c, g] of velha) {
        ent.disconnect(c);
        g.gain.setTargetAtTime(0, ac.currentTime, 0.5);
        this.depois(4, () => (c.disconnect(), g.disconnect()));
      }
  }
  depois(s, f) {
    this.fim.push([this.ac.currentTime + s, f]);
  }
  fonte(buf, rate, t, dur, nos, laco, efeito) {
    const s = this.ac.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = rate;
    s.connect(nos[0]);
    this.vivas++;
    if (efeito) this.vozes++;
    s.onended = () => {
      this.vivas--;
      if (efeito) this.vozes--;
      s.disconnect();
      for (const n of nos) n.disconnect();
    };
    if (laco) {
      s.loop = true;
      s.start(t, rnd(buf.duration * 0.9));
    } else {
      s.start(t);
      if (dur) s.stop(t + dur);
    }
    return s;
  }
  pan(v, out) {
    const ac = this.ac;
    if (!ac.createStereoPanner) return this.ganho(1, out);
    const p = ac.createStereoPanner();
    p.pan.value = v;
    p.connect(out);
    return p;
  }
  // lado, volume e abafamento de um ponto do mundo para quem ouve
  lugar(pos, de) {
    if (!pos || !isFinite(pos[0] + pos[1] + pos[2])) return { pan: 0, g: de === 'rival' ? 0.35 : 1, lp: 0 };
    const o = this.ouv,
      dx = pos[0] - o.p[0],
      dy = pos[1] - o.p[1],
      dz = pos[2] - o.p[2],
      d = Math.hypot(dx, dy, dz),
      lado = ((dx * Math.cos(o.yaw) + dz * Math.sin(o.yaw)) / Math.max(d, 1)) * Math.min(1, d / 2.5);
    if (!de) return { pan: lado * 0.45, g: 1, lp: 0 };
    return {
      pan: lado * 0.85,
      g: (de === 'rival' ? 0.5 : 1) / (1 + (Math.max(0, d - 3) / 8) ** 1.6),
      lp: d > 9 ? 15000 / (1 + (d - 9) / 6) : 0,
    };
  }
  // ---- efeitos
  tonica() {
    // jingles são maiores: em tema menor usam a relativa
    const T = TEMAS[this.quer.tema || 'bosque'],
      t = T.ton + (T.menor ? 3 : 0);
    return 60 + ((t - 60 + 24) % 12);
  }
  _chave(n, d, k, o, i) {
    return `${n}|${d.chave ? d.chave(k) : ''}|${d.tom ? o.ton : ''}|${i}`;
  }
  play(n, a) {
    const d = S[n];
    if (!d) return;
    const o = typeof a === 'object' && a ? { ...a } : { k: a };
    const k = Number.isFinite(+o.k) ? +o.k : (d.pad ?? 1),
      ac = this.ac,
      em = o.em || 0,
      t = ac.currentTime + em;
    if (Math.abs(t - (this.ult[n + (o.de || '')] ?? -9)) < (d.min || 0.02)) return;
    if (this.vol.s < 0.005) return;
    const l = this.lugar(o.pos, o.de),
      g = d.g(k, o) * l.g * (o.g ?? 1);
    if (g < 0.012 || (this.vozes >= VOZES && (o.de || g < 0.2))) return;
    this.ult[n + (o.de || '')] = t;
    o.ton = this.tonica();
    let b;
    if (d.n) {
      const i = (this.vez[n] = ((this.vez[n] ?? Math.floor(rnd(d.n))) + 1 + Math.floor(rnd(Math.max(1, d.n - 1)))) % d.n);
      b = this.guarda(this._chave(n, d, k, o, i), ['efeito', n, k, o, i]);
    } else b = this.escrita(['efeito', n, k, o, 0]);
    const bus = d.ui ? this.ui : this.efx,
      p = this.pan(l.pan, bus),
      nos = [this.ganho(g * rnd(0.92, 1.04), p), p];
    if (l.lp) nos.unshift(this._filtro('lowpass', l.lp, nos[0]));
    if (d.eco) {
      const e = this.ganho(d.eco * (o.de ? 1.7 : 1) * 2.2, this.ecoS);
      nos[nos.length - 1].connect(e);
      nos.push(e);
    }
    // sons com nota acompanham o tom em que a música está; os outros variam um pouco a cada toque
    this.fonte(b, d.tom ? 2 ** ((this.mus?.transp || 0) / 12) : rnd(0.965, 1.035), t, 0, nos, false, true);
    if (d.baixa && !o.de) this.abaixa(d.baixa[0], d.baixa[1] + em);
  }
  abaixa(nivel, dur) {
    const t = this.ac.currentTime,
      p = this.baixa.gain;
    if (t < this.ate && nivel >= this.nivel) nivel = this.nivel;
    this.nivel = nivel;
    this.ate = Math.max(this.ate, t + dur);
    p.cancelScheduledValues(t);
    p.setTargetAtTime(nivel, t, 0.05);
    p.setTargetAtTime(1, this.ate, 0.5);
  }
  // pausa: a música continua atrás de uma parede
  abafa(v) {
    if (v === this.abafado) return;
    this.abafado = v;
    const t = this.ac.currentTime;
    this.musLp.frequency.setTargetAtTime(v ? 650 : 20000, t, v ? 0.08 : 0.2);
    this.ambLp.frequency.setTargetAtTime(v ? 400 : 20000, t, v ? 0.08 : 0.2);
  }
  ouvinte(p, yaw) {
    this.ouv.p = p;
    this.ouv.yaw = yaw;
  }
  // ---- laços: k de 0 a 1 diz volume, velocidade e brilho; quem não é renovado silencia e sai da mesa
  laco(n, k, pos, de = pos ? 'mundo' : '') {
    const d = LACOS[n],
      t = this.ac.currentTime;
    if (!d) return;
    let l = this.lacos[n];
    k = lim(k || 0, 0, 1);
    if (!l) {
      if (k < 0.02 || this.vol.s < 0.005) return;
      const p = this.pan(0, this.efx),
        g = this.ganho(0, p),
        f = this._filtro('lowpass', d.c[0], g),
        b = this.guarda('laco' + n, ['laco', n]);
      l = this.lacos[n] = { p, g, f, t: -1, calado: 0, s: this.fonte(b, d.v[0], t, 0, [f, g, p], true) };
    }
    l.visto = t;
    if (t - l.t < 0.045) return;
    l.t = t;
    const q = this.lugar(pos, de);
    this._poe(l, d, k, k * q.g, q.pan);
  }
  _poe(l, d, k, g, pan) {
    const t = this.ac.currentTime;
    l.alvo = g;
    l.g.gain.setTargetAtTime(d.g * g, t, 0.06);
    l.f.frequency.setTargetAtTime(d.c[0] * (d.c[1] / d.c[0]) ** k, t, 0.06);
    l.s.playbackRate.setTargetAtTime(d.v[0] + (d.v[1] - d.v[0]) * k, t, 0.08);
    if (l.p.pan) l.p.pan.setTargetAtTime(pan, t, 0.08);
  }
  rolar(v, piso = 'grama') {
    const n = LACOS[piso] ? piso : 'grama';
    for (const p of ['grama', 'gelo', 'areia', 'madeira'])
      if (p === n || this.lacos[p]) this.laco(p, p === n && v > 0.12 ? lim(v / 11, 0, 1) ** 0.75 : 0, null, '');
  }
  // ---- música
  tema(id) {
    if (this.quer.tema === id) return;
    this.quer.tema = id;
    this.pronto = null;
  }
  _trocaTema() {
    const id = this.quer.tema,
      t = this.ac.currentTime;
    if (id && this.mus?.id === id) return;
    if (this.mus) {
      const m = this.mus;
      m.g.gain.setTargetAtTime(0, t, 0.35);
      this.depois(3.5, () => {
        m.g.disconnect();
        for (const c of Object.values(m.canais)) c.forEach(n => n.disconnect());
      });
      this.mus = null;
    }
    if (!TEMAS[id]) return;
    const m = (this.mus = new Musica(id, (...a) => this._nota(m, ...a)));
    m.g = this.ganho(0, this.musLp);
    m.g.gain.setTargetAtTime(TEMAS[id].g, t + 0.25, 0.25);
    m.canais = {};
    m.t = t + 0.35;
    m.tens = this.tens;
  }
  _amostra(inst, midi) {
    const d = INST[inst],
      a = d.n ? Math.floor(rnd(d.n)) : Math.round(midi / 3) * 3;
    return [a, `${inst}|${a}`, ['inst', inst, a]];
  }
  _nota(m, inst, midi, t, v, dur) {
    const d = INST[inst],
      ac = this.ac;
    if (t < ac.currentTime) t = ac.currentTime;
    let c = m.canais[inst];
    if (!c) {
      const p = this.pan(d.pan, m.g),
        e = this.ganho(d.eco * 1.6, this.ecoM);
      p.connect(e);
      c = m.canais[inst] = [p, e];
    }
    const [a, k, p] = this._amostra(inst, midi),
      b = this.guarda(k, p),
      g = ac.createGain(),
      x = v * d.g;
    g.connect(c[0]);
    if (d.seg) {
      const at = Math.min(d.at || 0.012, dur * 0.5);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(x, t + at);
      g.gain.setTargetAtTime(0, t + Math.max(at, dur), d.rel / 4);
    } else g.gain.value = x;
    const rate = d.n ? rnd(0.975, 1.025) : 2 ** ((midi - a) / 12);
    this.fonte(b, rate, t, d.seg ? dur + d.rel * 2 : 0, [g]);
  }
  tensao(k) {
    this.tens = k;
    if (this.mus) this.mus.tens = k;
  }
  // ---- ambiente
  ambiente(id, forca = 1) {
    this.quer.forca = forca;
    if (this.amb && this.amb.id === id && this.amb.forca !== forca) {
      this.amb.forca = forca;
      this.amb.g.gain.setTargetAtTime(forca, this.ac.currentTime, 0.4);
    }
    if (this.quer.amb === id) return;
    this.quer.amb = id;
    this.prontoA = null;
  }
  _trocaAmb() {
    const id = this.quer.amb,
      t = this.ac.currentTime,
      A = AMB[id];
    if (this.amb) {
      const a = this.amb;
      a.g.gain.setTargetAtTime(0, t, 0.6);
      a.fontes.forEach(s => s.stop(t + 4));
      this.depois(4.2, () => a.g.disconnect());
      this.amb = null;
    }
    if (!A) return;
    const g = this.ganho(0, this.ambLp),
      f = this.quer.forca ?? 1;
    g.gain.setTargetAtTime(f, t, 0.8);
    this.amb = {
      id,
      g,
      forca: f,
      prox: A.soltos.map(([, a, b]) => t + rnd(a * 0.4, b)),
      fontes: A.lacos.map(([, v], i) => this.fonte(this.guarda(`amb${id}${i}`, ['amb', id, i]), 1, t, 0, [this.ganho(v, g)], true)),
    };
    this._sala(id);
  }
  _soltos(t) {
    const a = this.amb;
    if (!a) return;
    AMB[a.id].soltos.forEach(([faz, mi, ma, v], i) => {
      if (t < a.prox[i]) return;
      a.prox[i] = t + rnd(mi, ma);
      if (this.vol.a < 0.005) return;
      // sempre um canto novo, de um lado e de uma distância novos
      const f = faz(this.tonica()).pronta(0.9),
        l = rnd(0.35, 1),
        p = this.pan(rnd(-0.85, 0.85), a.g),
        e = this.ganho(0.5, this.ecoS),
        n = this.ganho(v * l, p);
      p.connect(e);
      this.fonte(this.buffer([f.d], f.sr), rnd(0.96, 1.05), t + 0.02, 0, [n, p, e]);
    });
  }
  // ---- batida do motor: chamada a cada ~60 ms
  bate(folga = 5) {
    const t = this.ac.currentTime,
      musica = this.vol.m > 0.004;
    if (this.fim.length) {
      const f = this.fim;
      this.fim = f.filter(x => x[0] > t);
      f.forEach(x => x[0] <= t && x[1]());
    }
    if (this.pronto === null) {
      this.pronto = false;
      this.fila = [];
      this._limpa();
      const T = TEMAS[this.quer.tema];
      if (T && musica) new Musica(this.quer.tema).notasUsadas().forEach(([i, a]) => this.prepara(`${i}|${a}`, ['inst', i, a]));
      const o = { ton: this.tonica() };
      // a troca acontece assim que as notas ficam prontas
      const lote = (this.lote = {});
      this.marco(() => {
        if (this.lote !== lote) return;
        this.pronto = true;
        this._trocaTema();
      });
      // festas e fanfarras prontas antes da hora, para não engasgar a comemoração
      for (const [n, k] of [
        ['holed', 1],
        ['go', 1],
        ['ace', 1],
        ['plateia', 0.6],
        ['win', 1],
        ['plateia', 1],
        ['chest', 1],
        ['up', 1],
        ['lose', 1],
      ])
        for (let i = 0; i < S[n].n; i++) this.prepara(this._chave(n, S[n], k, o, i), ['efeito', n, k, o, i]);
      this.prontoA = this.quer.amb === this.amb?.id ? true : null;
    }
    if (this.prontoA === null) {
      this.prontoA = false;
      const id = this.quer.amb,
        lote = (this.loteA = {});
      AMB[id]?.lacos.forEach((_, i) => this.prepara(`amb${id}${i}`, ['amb', id, i]));
      if (AMB[id]) this.prepara('sala' + id, ['sala', ...this._acustica(id)]);
      this.marco(() => {
        if (this.loteA !== lote) return;
        this.prontoA = true;
        this._trocaAmb();
      });
    }
    const lim0 = performance.now() + folga;
    while (this.fila.length && performance.now() < lim0) this.fila.shift()();
    if (musica && this.mus) {
      // voltou de um engasgo: retoma dali, sem despejar as notas atrasadas
      if (this.mus.t < t) this.mus.t = t + 0.08;
      this.mus.avanca(t + HORIZONTE);
    }
    this._soltos(t);
    for (const n in this.lacos) {
      const l = this.lacos[n];
      if (t - l.visto > 0.3 && l.alvo > 0) this._poe(l, LACOS[n], 0, 0, 0);
      if (l.alvo > 0.001) l.calado = 0;
      else if (!l.calado) l.calado = t;
      else if (t - l.calado > 1.5) {
        l.s.stop();
        delete this.lacos[n];
      }
    }
  }
  // esquece amostras que o tema novo não usa, para a memória não crescer a cada mundo
  _limpa() {
    const f = TEMAS[this.quer.tema]?.faixa || {},
      o = TEMAS[this.mus?.id]?.faixa || {},
      ton = '|' + this.tonica() + '|';
    for (const k of this.cache.keys()) {
      const i = k.split('|')[0];
      if (
        INST[i]
          ? !INST[i].n && !f[i] && !o[i]
          : S[i]
            ? S[i].tom && !k.includes(ton)
            : k.startsWith('amb') && !k.startsWith('amb' + this.quer.amb) && !k.startsWith('amb' + this.amb?.id)
      )
        this.cache.delete(k);
    }
  }
}
