// Controles: puxar para mirar (mouse), teclado, giro da câmera, vista de cima, espectador e seta para o buraco.
import { P } from './meta.js';
import { I } from './icons.js';
import { Previsao } from './mira.js';
import { rumo } from './camera.js';
import { acaoDe, codigos, nomeTecla, tecla } from './acesso/teclas.js';
import { naMira } from './acesso/textos.js';
import { aoTrocar } from './acesso/entrada.js';
import { botaoMudo } from './acesso/prefs.js';

const MORTA = 16, // px até sair da zona de cancelar
  lim = (v, a, b) => Math.max(a, Math.min(b, v)),
  cheia = () => Math.min(innerHeight, 900) * 0.3; // px de 0 a 100%
const icone = b => `<svg viewBox="0 0 24 24" aria-hidden="true">${b}</svg>`,
  MAPA = icone(
    '<path d="M2.5 6.5L9 3.5l6 3 6.5-3v14L15 20.5l-6-3-6.5 3z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M9 4v13M15 7v13" stroke="currentColor" stroke-width="2"/>',
  );

export class Controle {
  // jogo: acesso ao que é do main.js { match, scr, demo, act, layer, drop, som, taco(), bate(a, pw) }
  constructor(stage, cv, jogo) {
    Object.assign(this, { stage, cv, jogo, cam: stage.camera, mira: stage.mira });
    this.prev = new Previsao();
    this.key = {};
    this.pos = new Map();
    this.limpa();
    jogo.act.topo = () => this.topo();
    jogo.act.espec = v => this.troca(+v);
    jogo.act.pular = () => jogo.match?.pular();
    this._eventos();
    // trocou de mouse para teclado ou controle no meio da mira: a faixa de ajuda acompanha
    aoTrocar(() => jogo.drop('pw'));
  }
  limpa() {
    this.solta();
    this.carga = this.giro = this.spec = null;
    this.tecla = 0;
    this.era = true;
    this.jogo.drop('esp', 'seta', 'pw');
    this.mira.esconde();
  }
  novoBuraco(course) {
    this.limpa();
    this.cam.buraco(course);
    this._botaoTopo();
  }
  hud() {
    const rt = document.querySelector('.hud .rt');
    if (!rt || document.getElementById('btopo')) return;
    const b = document.createElement('button');
    b.id = 'btopo';
    b.className = 'ic';
    b.dataset.a = 'topo';
    b.title = `Ver a pista de cima (${nomeTecla('topo')})`;
    b.innerHTML = MAPA;
    rt.prepend(b);
    b.insertAdjacentHTML('afterend', botaoMudo(nomeTecla('mudo')));
    this._botaoTopo();
  }
  _botaoTopo() {
    const b = document.getElementById('btopo');
    if (!b) return;
    b.classList.toggle('on', this.cam.topo);
    b.setAttribute('aria-pressed', this.cam.topo);
    b.setAttribute('aria-label', this.cam.topo ? 'Voltar à câmera da bola' : 'Ver a pista de cima');
  }
  topo() {
    this.cam.vistaTopo();
    this._botaoTopo();
    document.activeElement?.blur?.();
  }
  get modal() {
    return document.getElementById('modal');
  }
  pode() {
    const g = this.jogo;
    return g.scr === 'game' && !g.demo && !!g.match?.canShoot() && !this.modal;
  }
  // ângulo para onde a tacada sairia agora
  get angulo() {
    return this.aim?.a ?? this.carga?.a ?? this.cam.cs.yaw;
  }
  tem(acao) {
    return codigos(acao).some(c => this.key[c]);
  }

  // ---------- comandos do teclado e do controle ----------
  // Começa a tacada na direção da câmera. Sem força, ela sobe e desce sozinha; com força (0 a 1), fica onde for posta.
  carrega(pw) {
    if (!this.pode() || this.aim || this.carga) return false;
    document.activeElement?.blur?.();
    this.carga = { t: 0, pw: pw ?? 0, fixo: pw !== undefined, cedo: this.stage.camera.filme.k > 0 };
    this.cam.para();
    return true;
  }
  poeForca(pw) {
    if (this.carga?.fixo) this.carga.pw = lim(pw, 0, 1);
  }
  dispara() {
    const s = this.carga;
    if (!s) return;
    const a = s.a ?? this.cam.cs.yaw;
    this.carga = null;
    this.jogo.drop('pw');
    // toque rápido enquanto a câmera chega é de quem ainda estava pulando o sobrevoo
    if (s.cedo && !s.fixo && s.t < 0.15) return this.mira.esconde();
    this._bate(a, s.pw);
  }
  // vira a mira e a câmera juntas
  viraMira(d) {
    const s = this.carga;
    this.cam.cs.yaw += d;
    if (s?.a !== undefined) s.a += d;
    this.cam.para();
    this.cam.manual = true;
    this.tecla = 2.5;
  }
  // gira só a câmera: a tacada que está sendo preparada continua apontada para o mesmo lugar
  viraCamera(dx, dy) {
    if (this.carga && dx) this.carga.a ??= this.cam.cs.yaw;
    this.cam.gira(-dx, dy);
    if (!this.carga && dx) this.tecla = 2.5;
  }
  viraParaCaminho() {
    const m = this.jogo.match,
      b = (m?.me.done ? this.spec : m?.me)?.ball;
    if (!b || this.aim) return;
    if (this.carga) this.carga.a = undefined;
    this.cam.cs.autoYaw = rumo(m.course, b.p);
    this.tecla = 2.5;
  }
  // pula a apresentação ou vai ao placar; false se a hora é de bater
  principal() {
    const m = this.jogo.match;
    if (m.phase === 'intro') m.skipIntro();
    else if (m.me?.done) m.pular();
    else return false;
    return true;
  }
  get ocupado() {
    return !!(this.aim || this.carga);
  }

  // ---------- puxada ----------
  // A mira guarda ângulo no mundo e comprimento da puxada. Só o movimento do mouse a altera,
  // então girar, inclinar ou aproximar a câmera no meio do gesto nunca muda a tacada.
  comeca(id) {
    this.cam.para();
    this.carga = null;
    this.aim = { id, a: this.cam.cs.yaw, L: 0, pw: 0, saiu: false };
    this.cv.style.cursor = 'none';
  }
  puxa(dx, dy, dist = Infinity) {
    const s = this.aim,
      w = this.cam.vista,
      F = MORTA + cheia(),
      k = P.set.mira * (this.tem('fino') ? 0.25 : 1),
      sp = Math.max(0.45, Math.sin(w.pitch)),
      rel = s.a - w.yaw;
    let x = -Math.sin(rel),
      y = Math.cos(rel) * sp;
    const n = Math.hypot(x, y);
    x *= s.L / n;
    y *= s.L / n;
    // Sem espaço até a borda da tela, a puxada rende mais por pixel (nunca muda o que já foi puxado)
    let g = 1;
    if (x * dx + y * dy >= 0 && s.L < F) g = lim((F - s.L) / (dist * k), 1, 8);
    x += dx * k * g;
    y += dy * k * g;
    const L = Math.hypot(x, y);
    if (L > 0.01) s.a = w.yaw + Math.atan2(-x, y / sp);
    s.L = Math.min(L, F * 1.3);
    const antes = s.pw;
    s.pw = lim((s.L - MORTA) / cheia(), 0, 1);
    if (s.pw > 0) s.saiu = true;
    if (s.pw === 1 && antes < 1) this.jogo.som('tick');
  }
  solta() {
    this.aim = null;
    this.cv.style.cursor = 'default';
    if (document.pointerLockElement === this.cv) document.exitPointerLock();
  }
  cancela() {
    if (!this.ocupado) return false;
    this.solta();
    this.carga = null;
    this.mira.esconde();
    this.jogo.drop('pw');
    return true;
  }
  _bate(a, pw) {
    this.mira.esconde();
    if (pw > 0.01 && this.pode()) {
      this.tecla = 0;
      this.jogo.bate(a, pw);
    }
  }
  // Arrastar para a direita vira a vista para a direita, como as setas e o controle; para baixo, a câmera sobe.
  // Na vista de cima, a pista acompanha o ponteiro em volta do centro da tela.
  _arrasta(d, dx, dy, e) {
    const h = (P.set.invx ? -1 : 1) * P.set.cam;
    if (this.cam.topo) {
      const x = e.clientX - innerWidth / 2,
        y = e.clientY - innerHeight / 2,
        r = Math.max(60, Math.hypot(x, y));
      return this.cam.gira(((x * dy - y * dx) / (r * r)) * h, 0);
    }
    const giro = dx * 0.006 * h,
      t = performance.now(),
      dt = Math.max(4, t - (d.t || t - 16)) / 1000;
    d.v = dt > 0.1 ? 0 : (d.v || 0) * 0.6 + (giro / dt) * 0.4;
    d.t = t;
    this.cam.gira(-giro, dy * 0.004 * P.set.cam * (P.set.invy ? -1 : 1));
  }
  // px de tela livres na direção do movimento (fora da janela também vale: o ponteiro está capturado)
  _espaco(e, dx, dy) {
    const S = window.screen,
      l = S.availLeft || 0,
      t = S.availTop || 0,
      n = Math.hypot(dx, dy) || 1;
    let d = Infinity;
    if (dx > 0) d = Math.min(d, ((l + S.width - e.screenX) / dx) * n);
    if (dx < 0) d = Math.min(d, ((e.screenX - l) / -dx) * n);
    if (dy > 0) d = Math.min(d, ((t + S.height - e.screenY) / dy) * n);
    if (dy < 0) d = Math.min(d, ((e.screenY - t) / -dy) * n);
    return Math.max(1, d - 2);
  }
  _trava() {
    if (this.preso || document.pointerLockElement || !this.cv.requestPointerLock) return;
    this.preso = true;
    try {
      this.cv.requestPointerLock()?.catch?.(() => {});
    } catch {
      /* navegador ou página sem permissão: fica o ganho por falta de espaço */
    }
  }

  _eventos() {
    const cv = this.cv,
      g = this.jogo,
      noJogo = () => g.scr === 'game' && !g.demo && !!g.match;
    const naBola = e => {
      const b = this.stage.project(g.match.me.ball.p);
      // a ponta do dedo é menos exata que o ponteiro
      return Math.hypot(e.clientX - b.x, e.clientY - b.y) < Math.max(e.pointerType === 'touch' ? 76 : 56, innerHeight * 0.085);
    };
    const aperta = (e, botao) => {
      if (botao === 0 && !this.aim && this.pode() && (P.set.longe || naBola(e))) {
        this.preso = false;
        this.comeca(e.pointerId);
        this._ancora = { x: e.clientX, y: e.clientY };
        if (e.pointerType === 'mouse' && this._espaco(e, 0, 1) < (cheia() + MORTA) / P.set.mira) this._trava();
      } else if (!this.giro) {
        this.giro = { id: e.pointerId, botao, m: 0 };
        if (!this.aim) cv.style.cursor = 'grabbing';
      }
    };
    const larga = (e, botao) => {
      const s = this.aim,
        d = this.giro;
      if (s && botao === 0 && s.id === e.pointerId) {
        this.solta();
        g.drop('pw');
        this._bate(s.a, s.pw);
      } else if (d && d.botao === botao && d.id === e.pointerId) {
        this.giro = null;
        // solto em movimento, o giro termina macio em vez de parar seco
        if (d.m >= 6 && !this.aim && !this.cam.topo && !this.cam.calmo && performance.now() - d.t < 60) this.cam.vy = lim(d.v, -3, 3);
        if (!this.aim) cv.style.cursor = 'default';
        if (d.m < 6) {
          if (botao === 2) this.cancela();
          else if (botao === 0 && this.assistindo) this.troca(1);
        }
      }
    };
    cv.addEventListener('pointerdown', e => {
      g.aoTocar();
      cv.focus({ preventScroll: true });
      if (g.match?.phase === 'intro' && !g.demo) g.match.skipIntro();
      if (!noJogo()) return;
      cv.setPointerCapture(e.pointerId);
      this.pos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      aperta(e, e.button);
    });
    cv.addEventListener('pointermove', e => {
      if (!noJogo()) return;
      const q = this.pos.get(e.pointerId),
        travado = document.pointerLockElement === cv,
        dx = travado ? e.movementX : q ? e.clientX - q.x : 0,
        dy = travado ? e.movementY : q ? e.clientY - q.y : 0;
      if (q) {
        q.x = e.clientX;
        q.y = e.clientY;
      }
      if (dx || dy) {
        const d = this.giro,
          s = this.aim;
        if (d && d.id === e.pointerId) {
          d.m += Math.hypot(dx, dy);
          if (d.m >= 6 || d.botao !== 2 || !s) this._arrasta(d, dx, dy, e);
        } else if (s && s.id === e.pointerId) {
          const L = travado ? Infinity : this._espaco(e, dx, dy);
          if (L < 24 && s.L < cheia()) this._trava();
          this.puxa(dx, dy, L);
        }
      }
      // com um botão já apertado, o segundo chega como pointermove
      if (e.button > -1) (e.buttons & [1, 4, 2][e.button] ? aperta : larga)(e, e.button);
      if (!q && !this.aim && !this.giro) cv.style.cursor = this.pode() && naBola(e) ? 'grab' : 'default';
    });
    cv.addEventListener('pointerup', e => {
      larga(e, e.button);
      this.pos.delete(e.pointerId);
      if (this.giro?.id === e.pointerId) this.giro = null;
    });
    cv.addEventListener('pointercancel', e => {
      this.pos.delete(e.pointerId);
      this.giro = null;
      this.cancela();
    });
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === cv) {
        if (!this.aim) document.exitPointerLock();
      } else if (this.aim && this.preso) this.cancela(); // Esc com o ponteiro preso
    });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener(
      'wheel',
      e => {
        if (g.scr !== 'game') return;
        this.cam.aproxima(1 + Math.sign(e.deltaY) * 0.1);
        e.preventDefault();
      },
      { passive: false },
    );
    addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      const m = this.modal;
      if (g.scr !== 'game' || g.demo) {
        if (e.key === 'Escape' && m && g.scr === 'home') g.act.close();
        return;
      }
      if (e.code === 'Escape') {
        if (this.cancela()) return;
        if (m && g.match.phase !== 'end' && g.match.phase !== 'over') g.act.resume();
        else if (!m) g.act.pause();
      }
      if (m || e.ctrlKey || e.metaKey || e.altKey) return;
      this.key[e.code] = true;
      const a = acaoDe(e.code);
      if (a || /^(Space|Arrow)/.test(e.code)) e.preventDefault();
      if (e.repeat) return;
      if (a === 'forca' && !this.principal()) {
        if (this.carga?.fixo) this.dispara();
        else this.carrega(P.set.forca ? 0.5 : undefined);
      }
      if (this.assistindo && /^(esq|dir)$/.test(a) && codigos(a)[0] === e.code) this.troca(a === 'esq' ? -1 : 1);
      if (/^frase/.test(a) && !g.match.solo) g.act.say(+a[5] - 1);
      if (a === 'refaz' && g.match.mode === 'treino') g.act.again();
      if (a === 'cheia') g.act.full();
      if (a === 'topo') this.topo();
      if (a === 'rumo') this.viraParaCaminho();
      if (a === 'situacao') g.act.situacao?.();
    });
    addEventListener('keyup', e => {
      this.key[e.code] = false;
      if (this.carga && !this.carga.fixo && acaoDe(e.code) === 'forca') this.dispara();
    });
    addEventListener('blur', () => {
      this.key = {};
      this.giro = null;
      this.cancela();
    });
  }

  // ---------- espectador ----------
  get assistindo() {
    const m = this.jogo.match;
    return !!(m?.me?.done && m.phase === 'play' && this.spec);
  }
  troca(n) {
    const m = this.jogo.match,
      l = m.players.filter(p => p !== m.me && !p.done);
    if (!l.length) return;
    this.spec = l[(l.indexOf(this.spec) + n + l.length) % l.length] || l[0];
    this.cam.cs.autoYaw = rumo(m.course, this.spec.ball.p);
    document.activeElement?.blur?.();
  }
  _espectador(m) {
    const l = m.players.filter(p => p !== m.me && !p.done);
    // no turbo a partida se resolve de uma vez: não há o que assistir
    if (m.phase !== 'play' || !l.length || m.solo || m.turbo) {
      if (this.spec) this.jogo.drop('esp');
      this.spec = this.specNome = null;
      return;
    }
    if (!this.spec && m.T - m.me.doneT <= 1.8) return;
    if (!l.includes(this.spec)) {
      this.spec = null;
      this.troca(1);
    }
    if (this.specNome !== this.spec.id + l.length) {
      this.specNome = this.spec.id + l.length;
      const b = (v, t, s) =>
          `<button data-a="espec" data-v="${v}" aria-label="${t}" ${l.length < 2 ? 'disabled' : ''}>${icone(s)}</button>`,
        seta = d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
      const e = this.jogo.layer(
        'esp',
        `<div class="assiste">${b(-1, 'Jogador anterior', seta('M15 5l-7 7 7 7'))}<span><small>Assistindo</small><b></b></span>${b(1, 'Próximo jogador', seta('M9 5l7 7-7 7'))}${m.net ? '' : `<button class="pula" data-a="pular">Placar ${tecla('forca')}</button>`}</div>`,
      );
      e.querySelector('b').textContent = this.spec.name;
      e.querySelector('.assiste').style.setProperty('--cor', this.spec.color);
    }
  }

  // ---------- um quadro ----------
  tick(dt) {
    const g = this.jogo,
      m = g.match,
      me = m.me,
      cam = this.cam,
      c = cam.cs,
      K = this.key;
    if (this.modal) this.key = {};
    if (this.ocupado && (me.done || me.ball.oob || m.phase !== 'play')) this.cancela();
    if (me.done) this._espectador(m);

    // teclado
    const fino = this.tem('fino') ? 0.25 : 1,
      // assistindo, a primeira tecla de cada lado troca de jogador e só a segunda gira a câmera
      gira = l => codigos(l).some((k, i) => K[k] && !(i === 0 && this.assistindo)),
      vira = (gira('dir') ? 1 : 0) - (gira('esq') ? 1 : 0),
      sobe = (this.tem('sobe') ? 1 : 0) - (this.tem('desce') ? 1 : 0),
      zoom = (this.tem('perto') ? 1 : 0) - (this.tem('longe') ? 1 : 0);
    if (vira) {
      // gira em segundos, com arranque suave para dar para mirar com toques curtos
      this.rampa = Math.min(1, (this.rampa || 0.25) + dt * 3);
      this.viraMira(vira * dt * 1.7 * this.rampa * fino * P.set.cam);
    } else this.rampa = 0;
    if (sobe && this.carga?.fixo) this.poeForca(this.carga.pw + sobe * dt * 0.55 * fino);
    else if (sobe) c.pitch = lim(c.pitch + sobe * dt, 0.2, 1.35);
    if (zoom) cam.aproxima(1 - zoom * dt * 1.1);
    this.tecla = Math.max(0, this.tecla - dt);
    if (this.carga && !this.carga.fixo) {
      this.carga.t += dt * (fino < 1 ? 0.35 : 1);
      const u = (this.carga.t / 1.25) % 2;
      this.carga.pw = u < 1 ? u : 2 - u;
    }

    // câmera
    const foco = me.done ? (this.spec ?? me) : me,
      b = foco.ball,
      fim = foco.done;
    if (b.rest && !this.era && !fim && m.phase === 'play' && !this.giro && !this.ocupado) c.autoYaw = rumo(m.course, b.p);
    this.era = b.rest;
    cam.segue(dt, {
      p: fim && !foco.gaveUp ? m.course.cup : b.p,
      v: b.v,
      rest: b.rest,
      tele: b.tele,
      oculta: fim,
      mirando: this.ocupado,
      pw: (this.aim || this.carga)?.pw,
      fim,
      livre: !!this.giro || b.oob,
    });

    this._desenhaMira(m, me, c);
  }
  _desenhaMira(m, me, c) {
    const g = this.jogo,
      pode = this.pode(),
      s = this.aim || (this.carga && { a: this.angulo, pw: this.carga.pw, L: 0, saiu: !this.carga.fixo });
    if (!s || !pode) {
      if (document.getElementById('pw')) g.drop('pw');
      this.mira.pronta(me.ball.p, pode, this.tecla > 0 ? c.yaw : null);
      return;
    }
    if (s.pw > 0) {
      const f = g.taco(),
        k = 0.3 + 0.7 * s.pw,
        q = this.prev.calcula(m, s.a, s.pw, f.guide * (0.35 + 0.65 * s.pw));
      this.mira.mostra(me.ball.p, s.a, s.pw, q, f.spread * k);
    } else this.mira.neutra(me.ball.p, s.a, Math.min(1, s.L / MORTA));
    const b = this.stage.project(me.ball.p),
      e =
        document.getElementById('pw') ||
        g.layer(
          'pw',
          `<div class="pw"><i></i><b></b></div><div class="mtx"><span class="sol">Solte para cancelar</span><span class="aj">${naMira(!!this.aim, this.carga?.fixo)}</span></div>`,
        ),
      [bar, tx] = e.children,
      nula = s.pw === 0;
    const w = this.stage.cam,
      px = innerHeight / 2 / (w.position.distanceTo(this.mira.g.position) * Math.tan((w.fov * Math.PI) / 360));
    // tela estreita: a barra e o número ao lado dela não passam da borda
    bar.style.left = Math.min(b.x + this.mira.raio * px + 14, innerWidth - 84) + 'px';
    bar.style.top = lim(b.y, 190, innerHeight - 190) + 'px';
    bar.style.visibility = nula ? 'hidden' : '';
    bar.classList.toggle('max', s.pw === 1);
    bar.firstChild.style.height = 162 * s.pw + 'px';
    bar.lastChild.textContent = s.pw === 1 ? 'MÁX' : Math.round(s.pw * 100);
    tx.classList.toggle('nula', nula && s.saiu);
  }

  // depois de desenhar: seta na borda quando o buraco está fora do quadro
  depois() {
    const g = this.jogo,
      m = g.match,
      cam = this.stage.cam,
      cup = m.course.cup,
      ok = m.phase === 'play' && !m.me.done && !m.me.ball.oob && !this.modal && !document.getElementById('big') && !!cup;
    let fora = false,
      x = 0,
      y = 0;
    if (ok) {
      const w = this.stage.vetor.set(cup[0], cup[1] + 0.6, cup[2]).applyMatrix4(cam.matrixWorldInverse),
        t = Math.tan((cam.fov * Math.PI) / 360),
        d = Math.max(0.01, Math.abs(w.z));
      x = w.x / (d * t * cam.aspect);
      y = w.y / (d * t);
      // atrás da câmera: empurra para a borda, para baixo
      if (w.z > -0.1) y = Math.min(y, -Math.abs(x) - 1);
      fora = w.z > -0.1 || Math.abs(x) > 0.94 || y > 0.9 || y < -0.94;
    }
    let e = document.getElementById('seta');
    if (!fora) {
      if (e) g.drop('seta');
      return;
    }
    if (!e)
      e = g.layer(
        'seta',
        `<div class="ponta"><svg viewBox="0 0 44 44" aria-hidden="true"><path d="M22 3l15 28-15-7-15 7z"/></svg></div><div class="dist">${I.flag}<b></b></div>`,
      );
    const W = innerWidth / 2,
      H = innerHeight / 2,
      px = x * W,
      py = -y * H,
      // margens que livram placar, relógio, botões e, em cima, o aviso
      cima = py < 0 && document.querySelector('.toast') ? 186 : 128,
      k = Math.min((W - 54) / Math.abs(px || 1), (H - cima) / Math.abs(py || 1)),
      [s, t] = e.children,
      b = m.me.ball.p,
      dist = Math.hypot(cup[0] - b[0], cup[2] - b[2]),
      n = Math.hypot(px, py) || 1;
    let sx = W + px * k,
      sy = H + py * k;
    // a lista de jogadores ocupa o canto de cima: contorna pelo lado mais curto
    if (sx < W && sy < H) {
      const l = [...document.querySelectorAll('.hud .pl > div')].map(o => o.getBoundingClientRect()),
        dx = Math.max(0, ...l.map(o => o.right)) + 36 - sx,
        dy = Math.max(0, ...l.map(o => o.bottom)) + 40 - sy;
      if (l.length && dx > 0 && dy > 0) dx < dy ? (sx += dx) : (sy += dy);
    }
    s.style.transform = `translate(${sx}px,${sy}px) rotate(${Math.atan2(px, -py)}rad)`;
    t.style.transform = `translate(${sx - (px / n) * 46}px,${sy - (py / n) * 40}px) translate(-50%,-50%)`;
    const v = Math.round(dist) + ' m';
    if (t.lastChild.textContent !== v) t.lastChild.textContent = v;
  }
}
