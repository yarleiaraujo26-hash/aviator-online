// Conexão com as salas online: abre o canal, mantém o relógio igual ao do servidor e volta sozinha quando cai.
// Só funciona quando o jogo é aberto pelo endereço de um servidor do projeto (../../golf-salas.js).
const CHAVE = 'tacada-real-sala',
  ESPERA = 60000; // quanto o servidor guarda a vaga de quem caiu
const EVS =
  'room hole pos shot done close over say saiu caiu voltou relogio motor resolve prontos corrige aviso expulso trocado fechada'.split(' ');
const guarda = (a, v) => {
  try {
    v === undefined ? a().removeItem(CHAVE) : a().setItem(CHAVE, JSON.stringify(v));
  } catch {
    /* sem armazenamento: só não dá para voltar depois de recarregar */
  }
};
const le = a => {
  try {
    return JSON.parse(a().getItem(CHAVE));
  } catch {
    return null;
  }
};
const aba = () => sessionStorage,
  casa = () => localStorage;
// No aplicativo do celular a página não vem de um servidor: o jogador diz o endereço dele
const CASA = 'tacada-real-servidor';
export const noApp = () => !!window.Capacitor;
export const servidor = () => {
  if (!noApp()) return '';
  try {
    return localStorage.getItem(CASA) || '';
  } catch {
    return '';
  }
};
export function mudaServidor(t) {
  t = t.trim();
  if (!t) return localStorage.removeItem(CASA);
  const u = new URL(/^https?:\/\//i.test(t) ? t : 'http://' + t);
  if (!/^https?:/.test(t) && !u.port && /^[\d.]+$/.test(u.hostname)) u.port = 3000;
  localStorage.setItem(CASA, u.origin);
}
export const abertoPorServidor = () => (noApp() ? !!servidor() : /^https?:$/.test(location.protocol));
const offline = () => new Error('offline');

export class Net {
  // on(ev, d): eventos do servidor, mais 'queda', 'volta' (d = resposta) e 'off' (d = motivo; acabou de vez)
  constructor(on) {
    this.on = on;
    this.s = null;
    this.sessao = null;
    this.dif = this.alvo = null; // relógio do servidor menos performance.now()
    this.am = [];
    this._vis = () => {
      this.send('vis', !document.hidden);
      if (!document.hidden) this.mede();
    };
    document.addEventListener('visibilitychange', this._vis);
  }
  static async script() {
    if (window.io) return;
    if (!abertoPorServidor()) throw offline();
    await new Promise((ok, no) => {
      const e = document.createElement('script'),
        falha = () => (clearTimeout(t), e.remove(), no(offline())),
        t = setTimeout(falha, 12000);
      e.src = servidor() + '/socket.io/socket.io.js';
      e.onload = () => (clearTimeout(t), window.io ? ok() : falha());
      e.onerror = falha;
      document.head.append(e);
    });
  }
  get viva() {
    return !!this.s?.connected;
  }
  async connect() {
    if (this.viva) return;
    await Net.script();
    const s = window.io(servidor() + '/golf', { reconnection: false, timeout: 10000, forceNew: true });
    for (const k of EVS) s.on(k, d => this.s === s && this.on(k, d));
    await new Promise((ok, no) => {
      const t = setTimeout(() => no(offline()), 11000);
      s.once('connect', () => (clearTimeout(t), ok()));
      s.once('connect_error', () => (clearTimeout(t), no(offline())));
    }).catch(e => {
      s.disconnect();
      throw e;
    });
    this.s = s;
    s.on('disconnect', () => this.s === s && this._caiu());
    this.am = [];
    await this.mede();
    this.mede();
    clearInterval(this.bate);
    this.bate = setInterval(() => this.mede(), 3000);
  }
  // ---------- relógio comum ----------
  async mede() {
    const s = this.s,
      a = performance.now();
    if (!s?.connected || this.medindo) return;
    this.medindo = true;
    try {
      const h = await s.timeout(8000).emitWithAck('hora', 0),
        b = performance.now();
      this.am.push({ r: b - a, d: h - (a + b) / 2 });
      if (this.am.length > 8) this.am.shift();
      // a ida e volta mais rápida é a que menos erra
      this.alvo = this.am.reduce((x, y) => (y.r < x.r ? y : x)).d;
      if (this.dif === null || Math.abs(this.alvo - this.dif) > 400) this.dif = this.alvo;
    } catch {
      // servidor mudo: melhor cair e voltar do que ficar esperando
      if (this.s === s) s.disconnect();
    } finally {
      this.medindo = false;
    }
  }
  agora() {
    const t = performance.now();
    // correções entram aos poucos para o relógio nunca dar um salto no meio de uma tacada
    const m = Math.max(0, t - (this.tu ?? t)) * 0.03;
    this.tu = t;
    this.dif += Math.max(-m, Math.min(m, this.alvo - this.dif));
    return t + this.dif;
  }
  // ---------- mensagens ----------
  async ask(ev, d) {
    let r;
    try {
      r = await this.s.timeout(5000).emitWithAck(ev, d);
    } catch {
      throw new Error('O servidor não respondeu. Tente de novo.');
    }
    if (r?.err) throw Object.assign(new Error(r.err), { fim: r.fim });
    if (r?.tok) {
      this.sessao = { code: r.sala.code, id: r.eu, tok: r.tok };
      guarda(aba, this.sessao);
      guarda(casa, this.sessao);
    }
    return r;
  }
  send(ev, d) {
    if (this.viva) this.s.emit(ev, d);
  }
  // Vaga guardada neste navegador para a sala code (ou a desta aba, se omitido)
  static guardada(code) {
    const a = le(aba),
      b = le(casa),
      ok = x => x?.tok && (!code || x.code === code);
    // a do navegador pode pertencer a outra aba aberta: livre pede que o servidor só aceite se ninguém estiver nela
    return ok(a) ? a : code && ok(b) ? { ...b, livre: true } : null;
  }
  static esquece() {
    guarda(aba);
    guarda(casa);
  }
  // ---------- queda ----------
  async _caiu() {
    this.s = null;
    clearInterval(this.bate);
    if (!this.sessao || this.voltando) return;
    this.voltando = true;
    const fim = Date.now() + ESPERA,
      eu = this.sessao;
    this.on('queda', { fim });
    while (this.sessao === eu && Date.now() < fim) {
      try {
        await this.connect();
        const r = await this.ask('volta', eu);
        this.voltando = false;
        return this.on('volta', r);
      } catch (e) {
        if (this.sessao !== eu) break;
        if (e.fim) {
          this.voltando = false;
          return this.on('off', e.message);
        }
        const s = this.s;
        this.s = null;
        s?.disconnect();
      }
      await new Promise(r => setTimeout(r, 1500));
    }
    this.voltando = false;
    if (this.sessao === eu) this.on('off', 'Não deu para reconectar a tempo.');
  }
  leave() {
    this.send('sair', 0);
    if (this.sessao) Net.esquece();
    this.sessao = null;
    clearInterval(this.bate);
    document.removeEventListener('visibilitychange', this._vis);
    const s = this.s;
    this.s = null;
    // o "sair" precisa ir antes do fim da conexão
    if (s) setTimeout(() => s.disconnect(), 150);
  }
}
// Com a aba escondida o navegador para o laço de desenho; um Worker mantém a partida andando.
export function pulso(f, ms = 200) {
  try {
    const u = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: 'text/javascript' })),
      w = new Worker(u);
    w.onmessage = f;
    return () => (w.terminate(), URL.revokeObjectURL(u));
  } catch {
    const t = setInterval(f, ms);
    return () => clearInterval(t);
  }
}
