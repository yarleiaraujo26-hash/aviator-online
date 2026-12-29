// Controle (Gamepad API). Na partida: analógico esquerdo vira a mira e puxa a força, direito gira a câmera, gatilhos deixam fino.
// Nos menus vira setas, Enter e Esc, que telas/base.js já entende. Ligar e desligar a qualquer hora é normal.
import { P } from '../meta.js';
import { usa, meio } from './entrada.js';
import { poeMarca, glifo } from './botoes.js';
import { situacao } from './narrador.js';

const B = { ok: 0, volta: 1, rumo: 2, topo: 3, esq: 4, dir: 5, finoE: 6, finoD: 7, info: 8, menu: 9, c: 12, b: 13, e: 14, d: 15 },
  SETA = { c: 'ArrowUp', b: 'ArrowDown', e: 'ArrowLeft', d: 'ArrowRight' },
  MORTA = 0.18,
  lim = (v, a, b) => Math.max(a, Math.min(b, v));
// zona morta e curva: perto do centro o analógico rende pouco, para mirar com calma
const eixo = v => {
  const u = lim((Math.abs(v || 0) - MORTA) / (0.96 - MORTA), 0, 1);
  return Math.sign(v) * u ** 1.8;
};

export class Pad {
  // jogo: { ctl, cena, act, G, toast, layer, drop, avisaSituacao }
  constructor(jogo) {
    Object.assign(this, jogo);
    this.id = null;
    this.antes = [];
    this.espera = 0;
  }
  _acha() {
    let l;
    try {
      l = navigator.getGamepads?.() || [];
    } catch {
      return null; // página embutida sem permissão
    }
    const v = [...l].filter(g => g && g.connected !== false && g.buttons?.length);
    // com dois ligados, vale o que está sendo mexido
    return (
      (v.length > 1 && v.find(g => g.index !== this.indice && (g.buttons.some(b => b.pressed) || g.axes.some(a => Math.abs(a) > 0.6)))) ||
      v.find(g => g.index === this.indice) ||
      v[0] ||
      null
    );
  }
  vibra(forca, ms = 90) {
    if (!this.gp || !P.set.vibra || meio() !== 'controle') return;
    try {
      this.gp.vibrationActuator
        ?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: lim(forca * 0.6, 0, 1), weakMagnitude: lim(forca, 0, 1) })
        ?.catch?.(() => {});
    } catch {
      /* sem motor de vibração */
    }
  }
  _troca(gp) {
    const { ctl, G, act, toast } = this;
    if (gp) {
      poeMarca(gp.id);
      toast('Controle conectado');
      // botão que já vinha apertado não conta como comando
      this.antes = gp.buttons.map(b => b.pressed);
      // o navegador só mostra o controle depois do primeiro botão: quem apertou já está com ele na mão
      if (this.antes.includes(true)) usa('controle');
    } else {
      const usava = meio() === 'controle';
      this.antes = [];
      this._legenda(false);
      if (usava) {
        ctl.cancela();
        usa('mouse');
        const m = G.match;
        if (G.scr === 'game' && !G.demo && !G.net && m?.phase === 'play' && !ctl.modal) act.pause();
      }
      toast('Controle desconectado. Dá para seguir no mouse ou no teclado.', 3500);
    }
  }
  quadro(dt) {
    const gp = this._acha(),
      id = gp ? gp.index + gp.id : null;
    this.gp = gp;
    if (id !== this.id) {
      this.id = id;
      this.indice = gp?.index;
      this._troca(gp);
    }
    if (!gp || !document.hasFocus()) return;
    const b = gp.buttons.map(x => x.pressed || x.value > 0.5),
      ax = [0, 1, 2, 3].map(i => eixo(gp.axes[i])),
      novo = n => b[B[n]] && !this.antes[B[n]],
      solto = n => !b[B[n]] && this.antes[B[n]];
    if (b.some((v, i) => v && !this.antes[i]) || ax.some(v => Math.abs(v) > 0.08)) usa('controle');
    // pódio, replay, comemoração e sobrevoo: o botão que pula não faz mais nada
    if (['ok', 'volta', 'menu'].some(novo) && !this.ctl.modal && this.cena.pula()) this._legenda(false);
    else if (meio() === 'controle') {
      const { ctl, G } = this,
        raiz = ctl.modal || (G.scr === 'home' && document.getElementById('screen'));
      if (raiz) this._menu(raiz, dt, b, ax, novo);
      else if (G.scr === 'game' && !G.demo && G.match) this._partida(dt, gp, ax, novo, solto);
      this._legenda(!!raiz);
    } else this._legenda(false);
    this.antes = b;
  }
  _legenda(on) {
    const e = document.getElementById('padleg');
    if (!on) return e && this.drop('padleg');
    const m = this.ctl.modal,
      sai = m ? m.dataset.fechar : '',
      abas = m?.querySelector('.tabs'),
      k = `${sai}${!!abas}${this.id}`;
    if (e?.dataset.k === k) return;
    this.layer(
      'padleg',
      `<div class="padleg" aria-hidden="true">${glifo('ok')} escolher${sai ? ` ${glifo('volta')} voltar` : ''}${abas ? ` ${glifo('esq')}${glifo('dir')} abas` : ''}</div>`,
    ).dataset.k = k;
  }

  // ---------- menus ----------
  _tecla(key) {
    (document.activeElement || document.body).dispatchEvent(
      new KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true }),
    );
  }
  _anda(raiz, s) {
    const f = document.activeElement;
    if (f?.type === 'range' && raiz.contains(f) && (s === 'e' || s === 'd')) {
      s === 'd' ? f.stepUp() : f.stepDown();
      f.dispatchEvent(new Event('input', { bubbles: true }));
      f.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    this._tecla(SETA[s]);
  }
  _menu(raiz, dt, b, ax, novo) {
    // direção: direcional ou analógico, com repetição enquanto segura
    const [x, y] = ax,
      s =
        ['c', 'b', 'e', 'd'].find(n => b[B[n]]) ||
        (Math.max(Math.abs(x), Math.abs(y)) > 0.3 ? (Math.abs(x) > Math.abs(y) ? (x > 0 ? 'd' : 'e') : y > 0 ? 'b' : 'c') : null);
    if (!s) this.rumo = null;
    else if (s !== this.rumo) {
      this.rumo = s;
      this.espera = 0.38;
      this._anda(raiz, s);
    } else if ((this.espera -= dt) <= 0) {
      this.espera = 0.13;
      this._anda(raiz, s);
    }
    const corpo = raiz.querySelector('.corpo');
    if (corpo && ax[3]) corpo.scrollTop += ax[3] * 900 * dt;
    if (novo('ok')) {
      const f = document.activeElement;
      if (raiz.contains(f) && f.matches('button')) f.click();
      else this._tecla('Enter');
    } else if (novo('volta') || (novo('menu') && raiz.dataset.tela === 'pausa')) this._tecla('Escape');
    for (const [n, d] of [
      ['esq', -1],
      ['dir', 1],
    ])
      if (novo(n)) {
        const l = [...raiz.querySelectorAll('.tabs [role="tab"]')],
          i = l.findIndex(e => e.getAttribute('aria-selected') === 'true');
        if (l.length) {
          const e = l[(i + d + l.length) % l.length];
          e.focus();
          e.click();
        }
      }
  }

  // ---------- partida ----------
  _partida(dt, gp, ax, novo, solto) {
    const { ctl, act, G } = this,
      m = G.match,
      fino = 1 - 0.82 * lim(Math.max(gp.buttons[B.finoE]?.value || 0, gp.buttons[B.finoD]?.value || 0), 0, 1);
    let [x, y] = ax;
    // um eixo manda por vez: puxar a força não desvia a mira
    if (Math.abs(x) < Math.abs(y) * 0.6) x = 0;
    else if (Math.abs(y) < Math.abs(x) * 0.6) y = 0;
    if (x && !ctl.aim && !ctl.assistindo) ctl.viraMira(x * dt * 1.9 * fino * P.set.mira);
    if (y && !ctl.aim && ctl.pode() && (!ctl.carga || ctl.carga.fixo)) {
      if (!ctl.carga && y > 0) ctl.carrega(0);
      if (ctl.carga) {
        const era = ctl.carga.pw;
        ctl.poeForca(era + y * dt * 0.85 * fino);
        if (ctl.carga.pw === 1 && era < 1) this.vibra(0.35, 60);
        // empurrar até o zero desiste da tacada
        if (y < 0 && !ctl.carga.pw) ctl.cancela();
      }
    }
    if (ax[2] || ax[3]) ctl.viraCamera(ax[2] * dt * 2.2 * P.set.cam, ax[3] * dt * 1.3 * P.set.cam);
    if (novo('ok') && !ctl.principal() && !ctl.aim) {
      if (ctl.carga?.fixo) ctl.dispara();
      else if (ctl.carrega()) this.segura = true;
    }
    if (solto('ok') && this.segura) {
      this.segura = false;
      if (ctl.carga && !ctl.carga.fixo) ctl.dispara();
    }
    // sem tacada para cancelar, aperta o botão do cartão do tutorial, que não recebe o foco no meio do jogo
    if (novo('volta') && !ctl.cancela()) document.querySelector('#guia:not([hidden]) .b, #licao .licao:not(.some) .b')?.click();
    if (novo('rumo')) ctl.viraParaCaminho();
    if (novo('topo')) ctl.topo();
    if (novo('menu')) {
      ctl.cancela();
      act.pause();
    }
    if (novo('info')) this.avisaSituacao(situacao(m, ctl.angulo));
    const zoom = (gp.buttons[B.dir]?.pressed ? 1 : 0) - (gp.buttons[B.esq]?.pressed ? 1 : 0);
    if (ctl.assistindo) {
      if (novo('esq') || novo('e')) ctl.troca(-1);
      if (novo('dir') || novo('d')) ctl.troca(1);
      return;
    }
    if (zoom) ctl.cam.aproxima(1 - zoom * dt * 1.1);
    if (!m.solo) ['c', 'e', 'd', 'b'].forEach((n, i) => novo(n) && act.say(i));
  }
}
