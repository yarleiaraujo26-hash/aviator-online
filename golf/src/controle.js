// Controles: puxar para mirar (mouse), teclado, giro da câmera, vista de cima, espectador e seta para o buraco.
import { P } from './meta.js';
import { I } from './icons.js';
import { Previsao } from './mira.js';
import { rumo } from './camera.js';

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
    b.title = 'Ver a pista de cima (C)';
    b.innerHTML = MAPA;
    rt.prepend(b);
    this._botaoTopo();
  }
  _botaoTopo() {
    const b = document.getElementById('btopo');
    if (!b) return;
    b.classList.toggle('on', this.cam.topo);
    b.setAttribute('aria-pressed', this.cam.topo);
    b.setAttribute('aria-label', this.cam.topo ? 'Voltar à câmera da bola (C)' : 'Ver a pista de cima (C)');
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
      k = P.set.mira * (this.key.ShiftLeft || this.key.ShiftRight ? 0.25 : 1),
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
      return Math.hypot(e.clientX - b.x, e.clientY - b.y) < Math.max(56, innerHeight * 0.085);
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
          if (d.m >= 6 || d.botao !== 2 || !s) this.cam.gira(dx * 0.006 * P.set.cam, dy * 0.004 * P.set.cam);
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
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.code === 'Space' && !e.repeat) {
        if (g.match.phase === 'intro') g.match.skipIntro();
        else if (g.match.me?.done) g.match.pular();
        else if (this.pode() && !this.aim) {
          document.activeElement?.blur?.();
          this.carga = { t: 0, pw: 0 };
          this.cam.para();
        }
      }
      if (e.repeat) return;
      if (this.assistindo && /^Arrow(Left|Right)$/.test(e.code)) this.troca(e.code === 'ArrowLeft' ? -1 : 1);
      if (/^Digit[1-4]$/.test(e.code) && !g.match.solo) g.act.say(+e.code[5] - 1);
      if (e.code === 'KeyR' && g.match.mode === 'treino') g.act.again();
      if (e.code === 'KeyF') g.act.full();
      if (e.code === 'KeyC') this.topo();
    });
    addEventListener('keyup', e => {
      this.key[e.code] = false;
      if (e.code === 'Space' && this.carga) {
        const s = this.carga;
        this.carga = null;
        g.drop('pw');
        this._bate(this.cam.cs.yaw, s.pw);
      }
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
        `<div class="assiste">${b(-1, 'Jogador anterior', seta('M15 5l-7 7 7 7'))}<span><small>Assistindo</small><b></b></span>${b(1, 'Próximo jogador', seta('M9 5l7 7-7 7'))}${m.net ? '' : '<button class="pula" data-a="pular">Placar <kbd>Espaço</kbd></button>'}</div>`,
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
    const fino = K.ShiftLeft || K.ShiftRight ? 0.25 : 1,
      vira = (K.ArrowRight || K.KeyD ? 1 : 0) - (K.ArrowLeft || K.KeyA ? 1 : 0),
      sobe = (K.ArrowUp || K.KeyW ? 1 : 0) - (K.ArrowDown || K.KeyS ? 1 : 0);
    if (vira && !(this.assistindo && !K.KeyA && !K.KeyD)) {
      // gira em segundos, com arranque suave para dar para mirar com toques curtos
      this.rampa = Math.min(1, (this.rampa || 0.25) + dt * 3);
      c.yaw += vira * dt * 1.7 * this.rampa * fino * P.set.cam;
      cam.para();
      cam.manual = true;
      this.tecla = 2.5;
    } else this.rampa = 0;
    if (sobe) c.pitch = lim(c.pitch + sobe * dt, 0.2, 1.35);
    this.tecla = Math.max(0, this.tecla - dt);
    if (this.carga) {
      this.carga.t += dt * (fino < 1 ? 0.35 : 1);
      const u = (this.carga.t / 1.25) % 2;
      this.carga.pw = u < 1 ? u : 2 - u;
    }

    // câmera
    if (m.phase === 'intro' && !m.solo) cam.passeio(dt);
    else {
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
        livre: !!this.giro,
      });
    }

    this._desenhaMira(m, me, c);
  }
  _desenhaMira(m, me, c) {
    const g = this.jogo,
      pode = this.pode(),
      s = this.aim || (this.carga && { a: c.yaw, pw: this.carga.pw, L: 0, saiu: true });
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
          `<div class="pw"><i></i><b></b></div><div class="mtx"><span class="sol">Solte para cancelar</span><span class="aj">${this.aim ? '<kbd>Shift</kbd> ajuste fino <kbd>Esc</kbd> ou botão direito cancela' : '<kbd>A</kbd> <kbd>D</kbd> giram <kbd>Esc</kbd> cancela'}</span></div>`,
        ),
      [bar, tx] = e.children,
      nula = s.pw === 0;
    const w = this.stage.cam,
      px = innerHeight / 2 / (w.position.distanceTo(this.mira.g.position) * Math.tan((w.fov * Math.PI) / 360));
    bar.style.left = b.x + this.mira.raio * px + 14 + 'px';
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
      ok = m.phase === 'play' && !m.me.done && !m.me.ball.oob && !this.modal && !!cup;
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
      // margens que livram placar, relógio e botões
      k = Math.min((W - 54) / Math.abs(px || 1), (H - 128) / Math.abs(py || 1)),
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
