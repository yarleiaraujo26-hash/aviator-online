// Todo o som é sintetizado na hora (nenhum arquivo de áudio).
let ac,
  master,
  sfx,
  mus,
  noiseBuf,
  timer,
  vol = { s: 0.8, m: 0.45 };
export function initAudio() {
  if (ac) {
    if (ac.state === 'suspended') ac.resume();
    return;
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return;
  }
  master = ac.createDynamicsCompressor();
  master.connect(ac.destination);
  sfx = ac.createGain();
  mus = ac.createGain();
  sfx.connect(master);
  mus.connect(master);
  setVol(vol.s, vol.m);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  music();
}
export function setVol(s, m) {
  vol = { s, m };
  if (ac) {
    sfx.gain.value = s;
    mus.gain.value = m * 0.5;
  }
}
function tone(f, t = 0, d = 0.15, g = 0.3, type = 'sine', f2 = f, out = sfx) {
  const a = ac.currentTime + t,
    o = ac.createOscillator(),
    v = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, a);
  if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, a + d);
  v.gain.setValueAtTime(0.0001, a);
  v.gain.exponentialRampToValueAtTime(g, a + 0.006);
  v.gain.exponentialRampToValueAtTime(0.0001, a + d);
  o.connect(v).connect(out);
  o.start(a);
  o.stop(a + d + 0.03);
}
function noise(t = 0, d = 0.2, g = 0.3, f = 1200, q = 1, type = 'bandpass', f2 = f) {
  const a = ac.currentTime + t,
    s = ac.createBufferSource(),
    b = ac.createBiquadFilter(),
    v = ac.createGain();
  s.buffer = noiseBuf;
  b.type = type;
  b.frequency.setValueAtTime(f, a);
  b.frequency.exponentialRampToValueAtTime(f2, a + d);
  b.Q.value = q;
  v.gain.setValueAtTime(g, a);
  v.gain.exponentialRampToValueAtTime(0.0001, a + d);
  s.connect(b).connect(v).connect(sfx);
  s.start(a, Math.random() * 0.5, d + 0.02);
}
const S = {
  hit: k => {
    tone(900 + 500 * k, 0, 0.05, 0.25 + 0.3 * k, 'triangle', 380);
    noise(0, 0.05, 0.25 + k * 0.3, 2600, 0.8);
    tone(170, 0, 0.09, 0.3 * k + 0.05, 'sine', 80);
  },
  wall: k => {
    const g = Math.min(1, k / 9);
    tone(420 + Math.random() * 60, 0, 0.07, 0.08 + 0.3 * g, 'triangle', 220);
    noise(0, 0.04, 0.05 + 0.18 * g, 900, 1.4);
  },
  bumper: () => {
    tone(520, 0, 0.18, 0.3, 'square', 1040);
    tone(1040, 0.03, 0.2, 0.18, 'sine', 1560);
  },
  land: k => tone(140, 0, 0.1, Math.min(0.35, k * 0.05), 'sine', 70),
  holed: () => {
    [0, 0.07, 0.13, 0.18].forEach((t, i) => tone(620 - i * 60, t, 0.06, 0.25, 'triangle', 300));
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25 + i * 0.09, 0.35, 0.22, 'triangle'));
  },
  ace: () =>
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => {
      tone(f, 0.25 + i * 0.08, 0.6, 0.22, 'triangle');
      tone(f / 2, 0.25 + i * 0.08, 0.5, 0.12, 'sawtooth');
    }),
  oob: () => {
    noise(0, 0.45, 0.35, 1800, 0.6, 'lowpass', 200);
    tone(300, 0.05, 0.35, 0.18, 'sine', 90);
  },
  boost: () => {
    noise(0, 0.35, 0.25, 500, 1.5, 'bandpass', 3800);
    tone(240, 0, 0.3, 0.15, 'sawtooth', 900);
  },
  spring: () => tone(180, 0, 0.32, 0.35, 'triangle', 980),
  teleIn: () => tone(900, 0, 0.35, 0.25, 'sine', 160),
  teleOut: () => tone(200, 0, 0.25, 0.25, 'sine', 1000),
  sand: () => noise(0, 0.25, 0.3, 700, 0.7),
  click: () => tone(700, 0, 0.05, 0.16, 'triangle', 950),
  tick: () => tone(1000, 0, 0.05, 0.14, 'square'),
  beep: () => tone(520, 0, 0.14, 0.25, 'triangle'),
  go: () => {
    tone(784, 0, 0.35, 0.3, 'triangle');
    tone(1047, 0, 0.35, 0.2, 'triangle');
  },
  coin: () => {
    tone(988, 0, 0.07, 0.18, 'square');
    tone(1319, 0.07, 0.25, 0.18, 'square');
  },
  chest: () => {
    noise(0, 0.3, 0.3, 300, 1, 'lowpass', 1500);
    [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3 + i * 0.07, 0.4, 0.2, 'triangle'));
  },
  win: () => [523, 523, 523, 698, 880, 1047].forEach((f, i) => tone(f, [0, 0.12, 0.24, 0.36, 0.54, 0.72][i], 0.4, 0.25, 'triangle')),
  lose: () => [440, 392, 349, 294].forEach((f, i) => tone(f, i * 0.16, 0.35, 0.2, 'triangle')),
  deny: () => tone(200, 0, 0.18, 0.2, 'square', 140),
};
export function play(n, k = 1) {
  if (ac && S[n]) S[n](k);
}
function music() {
  // marimba generativa leve
  const chords = [
      [0, 4, 7, 11],
      [9, 12, 16, 19],
      [5, 9, 12, 16],
      [7, 11, 14, 17],
    ],
    beat = 0.27;
  let step = 0,
    next = ac.currentTime + 0.3;
  const hz = n => 261.6 * 2 ** (n / 12),
    pat = [0, 2, 1, 3, 2, 1, 3, 2];
  clearInterval(timer);
  timer = setInterval(() => {
    if (document.hidden || ac.state !== 'running') {
      next = ac.currentTime + 0.2;
      return;
    }
    while (next < ac.currentTime + 0.5) {
      const c = chords[Math.floor(step / 16) % 4],
        i = step % 16,
        t = next - ac.currentTime;
      if (vol.m > 0.01) {
        if (i % 8 === 0) tone(hz(c[0] - 24), t, 0.9, 0.35, 'sine', undefined, mus);
        if (Math.random() < 0.72) tone(hz(c[pat[i % 8]] + (Math.random() < 0.2 ? 12 : 0)), t, 0.38, 0.16, 'triangle', undefined, mus);
      }
      step++;
      next += beat;
    }
  }, 120);
}
