// Escolha automática do nível gráfico: palpite inicial pela máquina e ajuste fino pelo ritmo dos quadros.
// Desce primeiro a resolução e depois o nível; sobe devagar. O que falhou uma vez não é tentado de novo, por isso não oscila.

// Palpite pelo nome da placa de vídeo. Na dúvida, Médio.
export function nivelInicial(placa, { nucleos = 4, memoria = 8 } = {}) {
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(placa)) return 0;
  if (nucleos <= 2 || memoria <= 2) return 0;
  // vídeo integrado de antes de 2016 e placas de celular simples
  if (/\bHD Graphics( [2-5]\d{3})?\b(?! [6-9]\d\d)|GMA|Mali-[4T]|Adreno \(TM\) [345]|Radeon\(?T?M?\)? (HD|R[2-5])\b/i.test(placa)) return 0;
  const forte = /RTX|GTX (9[78]0|1[06]\d0)|Radeon\s?(\(TM\) )?(RX|Pro)|Arc\W.*[AB]\d{3}|Apple M\d/i.test(placa);
  return forte && nucleos >= 4 && memoria >= 8 ? 2 : 1;
}
export function placaDe(gl) {
  const e = gl.getExtension('WEBGL_debug_renderer_info');
  return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}

export const PASSOS = [1, 0.85, 0.7]; // resolução; o Leve tem um degrau a mais
const degraus = q => (q ? PASSOS : [...PASSOS, 0.58]),
  JANELA = 2, // segundos de cada medida
  LENTO = 0.023, // quadro mais longo que isto não chega a 45 por segundo
  FOLGA = 12, // segundos bons seguidos para subir a resolução
  FOLGA_NIVEL = 30; // e para experimentar o nível de cima

export class Ritmo {
  // q: nível atual; teto: nível mais alto que esta máquina aguentou
  constructor(q, teto = 2) {
    this.q = this.quer = q;
    this.teto = teto;
    this.d = this.dMin = 0; // degrau da resolução e o melhor que já se provou possível
    this.bom = this.ruim = 0;
    this.espera(2.5);
  }
  get escala() {
    return degraus(this.q)[this.d];
  }
  // zera a medida e ignora os próximos s segundos (troca de buraco, aba que voltou)
  espera(s) {
    this.pula = s;
    this.t = this.n = this.lentos = this.cpu = 0;
  }
  // o nível pedido entrou em vigor
  trocou() {
    this.provando = this.quer > this.q;
    if (!this.provando) this.teto = this.quer;
    this.q = this.quer;
    this.d = this.dMin = this.bom = this.ruim = 0;
    this.antes = null;
    this.espera(2.5);
  }
  // dt: duração do quadro; cpu: quanto dele foi trabalho do jogo (s). Devolve 'resolucao', 'nivel' (urgente) ou undefined.
  // Fora da urgência a troca de nível fica em this.quer até o próximo buraco.
  passo(dt, cpu = 0) {
    if ((this.pula -= dt) > 0) return;
    this.t += dt;
    this.n++;
    this.cpu += cpu;
    if (dt > LENTO) this.lentos++;
    if (this.t < JANELA) return;
    const med = this.t / this.n,
      lentos = this.lentos / this.n,
      folgado = this.cpu / this.n < 0.009;
    this.t = this.n = this.lentos = this.cpu = 0;
    if (lentos > 0.35) {
      this.bom = 0;
      this.ruim++;
      return this._desce(med, folgado);
    }
    this.ruim = 0;
    this.antes = null;
    this.quer = Math.max(this.quer, this.q); // a lentidão era passageira
    if (lentos > 0.05) return void (this.bom = 0);
    this.bom += JANELA;
    if (this.d > this.dMin && this.bom >= FOLGA) {
      this.d--;
      this.bom = 0;
      this.subiu = true;
      this.espera(0.5);
      return 'resolucao';
    }
    if (this.bom > FOLGA) this.subiu = false;
    if (this.bom >= FOLGA_NIVEL) {
      this.provando = false;
      if (!this.d && this.q < this.teto) this.quer = this.q + 1;
    }
  }
  _desce(med, folgado) {
    const D = degraus(this.q);
    if (this.quer > this.q) this.quer = this.q;
    if (this.subiu) {
      // a resolução que acabou de subir não coube: fica no degrau de baixo de vez
      this.subiu = false;
      this.dMin = Math.min(D.length - 1, this.d + 1);
    }
    // Duas reduções sem melhora e com o processador folgado, cravado em 30 por segundo: quem segura os quadros é o navegador (economia de energia), não a placa.
    if (this.antes && this.antes.n >= 2 && folgado && med > 0.031 && med < 0.036 && med > this.antes.med * 0.93) {
      this.d = this.antes.d;
      this.antes = null;
      this.quer = this.q;
      this.espera(120);
      return 'resolucao';
    }
    // nível em experiência que não coube: volta para o de baixo e não tenta mais
    const fim = this.d === D.length - 1;
    if (this.q > 0 && (this.provando || fim)) {
      this.quer = this.q - 1;
      if (this.provando || this.ruim > (med > 0.04 ? 4 : 6)) return 'nivel';
    }
    if (fim) return;
    this.antes ||= { med, d: this.d, n: 0 };
    this.antes.n++;
    this.d++;
    this.espera(0.5);
    return 'resolucao';
  }
}
