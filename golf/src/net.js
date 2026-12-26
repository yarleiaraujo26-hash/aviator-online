// Salas online (só funciona quando o jogo é aberto pelo servidor do projeto).
export class Net {
  constructor(on) {
    this.on = on;
    this.s = null;
  }
  async connect() {
    if (this.s?.connected) return true;
    if (!/^http/.test(location.protocol)) throw new Error('offline');
    if (!window.io)
      await new Promise((ok, no) => {
        const e = document.createElement('script');
        e.src = '/socket.io/socket.io.js';
        e.onload = ok;
        e.onerror = () => {
          e.remove();
          no(new Error('offline'));
        };
        document.head.append(e);
      });
    const s = (this.s = window.io('/golf', { reconnection: false, timeout: 5000 }));
    for (const k of ['room', 'hole', 'pos', 'shot', 'done', 'close', 'over', 'say', 'left']) s.on(k, d => this.on(k, d));
    s.on('disconnect', () => this.on('off'));
    await new Promise((ok, no) => {
      s.once('connect', ok);
      s.once('connect_error', () => no(new Error('offline')));
    });
    return true;
  }
  ask(ev, d) {
    return new Promise((ok, no) => this.s.timeout(5000).emit(ev, d, (e, r) => (e ? no(e) : r?.err ? no(new Error(r.err)) : ok(r))));
  }
  send(ev, d) {
    this.s?.connected && this.s.emit(ev, d);
  }
  leave() {
    this.s?.disconnect();
    this.s = null;
  }
}
