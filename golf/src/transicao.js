// Troca de cena sem corte seco: a última imagem fica parada por cima enquanto a nova carrega e depois se abre.
import { calmo } from './camera.js';

export class Transicao {
  constructor(stage, cv) {
    this.s = stage;
    this.cv = cv;
    const c = (this.c = document.createElement('canvas'));
    c.id = 'trans';
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;display:none';
    cv.after(c);
    this.on = false;
  }
  // tipo: 'iris' (abre em círculo) ou 'some' (dissolve). Chame antes de mexer na cena.
  corta(tipo = 'some', dur = 0.3) {
    const s = this.s;
    if (!s.course || document.hidden) return;
    const w = Math.min(1280, this.cv.width),
      h = Math.round((w * this.cv.height) / this.cv.width),
      c = this.c;
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const g = (this.g ||= c.getContext('2d'));
    // o quadro da placa de vídeo só pode ser copiado logo depois de desenhado
    if (s.pos) s.pos.desenha(s.r, s.scene, s.cam);
    else s.r.render(s.scene, s.cam);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(this.cv, 0, 0, w, h);
    this.tipo = calmo() ? 'some' : tipo;
    this.dur = calmo() ? 0.15 : dur;
    this.t = 0;
    this.on = true;
    c.style.opacity = 1;
    c.style.display = '';
  }
  quadro(dt) {
    if (!this.on || this.s.segura) return;
    // o quadro que carrega a pista demora: a abertura só anda em passos curtos
    this.t += Math.min(dt, 0.05);
    const k = Math.min(1, this.t / this.dur),
      c = this.c;
    if (k >= 1) {
      this.on = false;
      c.style.display = 'none';
      return;
    }
    if (this.tipo === 'some') {
      c.style.opacity = 1 - k * k * (3 - 2 * k);
      return;
    }
    const g = this.g,
      R = Math.hypot(c.width, c.height) / 2,
      r = R * 1.04 * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = this.cor || '#fff';
    g.beginPath();
    g.arc(c.width / 2, c.height / 2, r + c.height * 0.018, 0, 7);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.arc(c.width / 2, c.height / 2, r, 0, 7);
    g.fill();
  }
}
