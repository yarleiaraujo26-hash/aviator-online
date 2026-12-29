// Direção de cena: decide o que passa na tela em volta das jogadas (sobrevoo, comemoração, replay, pódio, transições)
// e em que ordem. main.js só avisa o que aconteceu. Nada aqui muda física, relógio dos rivais ou mira.
import { Espaco } from './espaco.js';
import { Voo } from './voo.js';
import { Anima, giraCopo } from './anima.js';
import { Gravador, Trilha, merito } from './jogada.js';
import { Replay } from './replay.js';
import { Podio } from './podio.js';
import { Transicao } from './transicao.js';
import { calmo } from './camera.js';
import { hex } from './telas/base.js';
import { acaoDe } from './acesso/teclas.js';

export class Cena {
  // o: { match, online, ligado (replay sozinho), cores(), ocupado(), som, layer, drop, efeito(p, ev, v) }
  constructor(stage, cv, o) {
    const e = new Espaco(stage);
    Object.assign(this, { s: stage, o, espaco: e, espera: [], grau: 0 });
    this.trans = new Transicao(stage, cv);
    this.voo = new Voo(stage, e);
    this.anima = new Anima(stage, e, o);
    this.grav = new Gravador();
    this.trilha = new Trilha();
    this.replay = new Replay(stage, e, this.anima, {
      ...o,
      layer: o.layer,
      drop: o.drop,
      evento: o.efeito,
      corta: () => this.trans.corta('some', 0.22),
    });
    this.podio = new Podio(stage, e, o);
    for (const n of ['keydown', 'pointerdown']) addEventListener(n, v => this._pulo(v), { capture: true });
    // o clique que pulou não pode apertar o botão que apareceu embaixo dele
    addEventListener(
      'click',
      v => {
        if (!v.isTrusted || !this.engole) return;
        this.engole = false;
        v.stopImmediatePropagation();
        v.preventDefault();
      },
      true,
    );
  }
  _pulo(v) {
    if (v.type === 'pointerdown') this.engole = false;
    // silenciar no meio do replay não o encerra
    if (v.ctrlKey || v.metaKey || v.altKey || acaoDe(v.code) === 'mudo') return;
    if (this.replay.on || this.podio.on) {
      v.preventDefault();
      v.stopImmediatePropagation();
      if (v.repeat) return;
      this.engole = v.type === 'pointerdown';
      this.pula();
    } else if (!v.repeat && v.key !== 'Escape') {
      // a tecla que pula o sobrevoo não pode também começar uma tacada
      if (this.voo.on && this.o.match.phase === 'intro' && !this.anima.festa && acaoDe(v.code) === 'forca') v.stopImmediatePropagation();
      if (this.anima.festa || v.type === 'pointerdown' || v.code === 'Enter' || acaoDe(v.code) === 'forca') this.pula();
    }
  }
  // pula o que estiver passando (pódio, replay, comemoração ou sobrevoo); true se havia algo
  pula() {
    const f = this.anima.festa;
    if (this.podio.on) this.podio.pula();
    else if (this.replay.on) this.replay.t > 0.12 && this.replay.encerra();
    else if (f) f.t > 0.12 && (f.t = 9);
    else if (this.voo.on) {
      this.voo.pula();
      // valendo, a câmera só termina de chegar: o comando já é da tacada
      if (this.o.match.phase !== 'intro') return false;
      this.o.match.skipIntro();
    } else return false;
    return true;
  }

  // ---------- troca de buraco ----------
  // antes de criar outra partida: entrega o que estiver pendente
  solta() {
    if (this.podio.on) {
      this.podio.zera();
      this.o.drop('modal');
    }
    this.replay.encerra(true);
  }
  // antes de Stage.load
  antes(demo) {
    this.replay.encerra(true);
    this.podio.cena = false;
    this.quer = null;
    this.espera.length = 0;
    this.voo.para();
    this.trans.corta(demo ? 'some' : 'iris', demo ? 0.6 : 0.62);
  }
  // depois de Stage.load e da câmera pronta
  buraco(m, demo) {
    this.trans.cor = hex(this.s.look.g1);
    this.anima.buraco(m);
    this.grav.novo();
    const id = m.holes[m.i],
      visto = this.ultimo === id && m.solo;
    this.ultimo = demo ? null : id;
    if (demo || m.mode === 'sorte') return;
    this.voo.saida();
    if (visto) return;
    this.voo.comeca(calmo());
    const d = this.voo.dur;
    if (m.solo) m.intro = d + 0.1;
    else if (!m.net) m.intro = Math.max(m.intro, d + 0.3);
  }

  // ---------- avisos da partida ----------
  tacada(p, pow) {
    if (this.replay.on) return;
    this.anima.tacada(p, pow);
    if (p.me) this.grav.bate(this.o.match, p);
  }
  // evento da física de verdade, antes de qualquer efeito
  bola(p, ev) {
    if (!p.me) return;
    const m = this.o.match,
      r = this.grav.evento(m, p, ev);
    if (!r || ev !== 'holed') return;
    const t = this.trilha.refaz(r),
      d = p.strokes - m.info.par;
    this.merece = merito(t, { solo: m.solo, folga: m.apito ? 0 : m.left });
    this.grau = p.strokes === 1 ? (t.atalho ? 4 : 3) : d < 0 ? 2 : d === 0 ? 1 : 0;
    this.quer = m.mode === 'sorte' ? null : this.merece;
  }
  // segundos entre a bola entrar e cair no fundo do copo
  get giro() {
    return giraCopo(this.grau);
  }
  caiuNoCopo(p) {
    this.anima.copo(p, p.me ? this.grau : 0, this.replay.on);
  }
  // roda f assim que comemoração e replay acabarem
  livre(f) {
    if (this.anima.festa || this.quer || this.replay.on) this.espera.push(f);
    else f();
  }
  volta(p) {
    if (!this.replay.on) this.anima.respawn(p);
  }
  // a sala online não espera
  corta() {
    this.quer = null;
    this.anima.festa = null;
    if (this.replay.on) this.replay.encerra();
    else this._segue();
  }
  _segue() {
    const l = this.espera.splice(0);
    for (const f of l) f();
  }

  // ---------- rever pelo botão ----------
  get temRever() {
    return this.grav.l.some(r => r.fim);
  }
  rever(fim) {
    const l = this.grav.l.filter(r => r.fim),
      r = l.find(q => q.fim === 'holed') || l.at(-1),
      m = this.o.match;
    if (!r || this.replay.on) return fim();
    const t = this.trilha.r === r ? this.trilha : this.trilha.refaz(r);
    this.replay.comeca(t, m.me, r.fim === 'holed' && this.merece ? this.merece : merito(t), fim);
  }

  // ---------- pódio ----------
  final(m, fim) {
    const pos = m.ranking().indexOf(m.me);
    if (m.elim && pos > 1) return false;
    this.replay.encerra(true);
    this.trans.corta('some', 0.35);
    this.podio.comeca(m, () => {
      this.trans.corta('some', 0.2);
      fim();
    });
    return true;
  }

  // ---------- um quadro ----------
  // devolve true se quem desenha as bolas é a cena
  bolas(dt) {
    if (this.podio.cena) return true;
    if (!this.replay.on) return false;
    this.replay.quadro(dt);
    return true;
  }
  quadro(dt) {
    const m = this.o.match,
      v = this.voo;
    if (v.on && m.phase !== 'intro') v.pula();
    const voava = v.on;
    v.quadro(dt);
    if (voava && !v.on && calmo()) this.trans.corta('some', 0.15);
    this.anima.quadro(dt);
    this.podio.quadro(dt);
    if (this.quer && !this.anima.festa && !this.replay.on) {
      const q = this.quer;
      this.quer = null;
      // na sala online só enquanto os outros ainda jogam: ninguém espera por um replay
      const cabe = !this.o.online || (m.phase === 'play' && m.players.some(p => !p.done));
      if (q.nota > 0 && this.o.ligado && cabe) this.replay.comeca(this.trilha, m.me, q, () => this._segue());
    }
    if (this.espera.length && !this.quer && !this.anima.festa && !this.replay.on) this._segue();
    this.trans.quadro(dt);
  }
  // ritmo e relógio do que está na tela
  tempo(dt) {
    return this.replay.on ? dt * this.replay.vel : dt;
  }
  // a bandeira sobe para a bola passar
  pertoDoCopo(near) {
    if (this.replay.on) {
      const c = this.o.match.course.cup,
        b = this.replay.p.ball.p;
      return Math.hypot(b[0] - c[0], b[2] - c[2]) < 1.5;
    }
    return near || !!this.anima.festa;
  }
  get T() {
    return this.replay.on ? this.replay.T : this.o.match.T;
  }
}
