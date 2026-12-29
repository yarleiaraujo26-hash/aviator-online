// Ajuste automático de gráficos contra máquinas de mentira: chega a um ponto que roda liso e fica nele.
import assert from 'node:assert/strict';
import { Ritmo, nivelInicial } from '../src/visual/ritmo.js';

const CUSTO = [4, 12, 24]; // milissegundos de placa por nível, em resolução cheia, numa máquina de força 1
// força: quantas vezes mais rápida que a referência; cap: teto de quadros imposto pelo navegador
function roda({ q, forca, hz = 60, cap = 0, cpu = 3, min = 6, teto, varia = () => 1 }) {
  const r = new Ritmo(q, teto),
    log = [];
  let t = 0,
    s = 7,
    e = 1,
    buraco = 0;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  while (t < min * 60) {
    const gpu = (CUSTO[r.q] * (0.25 + 0.75 * e * e)) / forca / varia(t),
      v = 1000 / (cap || hz),
      dt = Math.min(100, Math.ceil((Math.max(gpu, cpu) * (0.95 + rnd() * 0.1)) / v) * v) / 1000;
    t += dt;
    const a = r.passo(dt, cpu / 1000);
    if (a === 'resolucao') log.push([t, r.q, (e = r.escala)]);
    if (a === 'nivel' || (t > buraco + 50 && r.quer !== r.q)) {
      r.trocou();
      e = 1;
      log.push([t, r.q, e]);
    }
    if (t > buraco + 50) {
      buraco = t;
      r.espera(2.5);
    }
  }
  return { r, log, e, lisos: (CUSTO[r.q] * (0.25 + 0.75 * e * e)) / forca < 1000 / 45 };
}
const casos = {
  'notebook fraco começa no Médio': { q: 1, forca: 0.35 },
  'muito fraco começa no Alto': { q: 2, forca: 0.22 },
  'integrado razoável': { q: 1, forca: 1 },
  'forte começa no Leve': { q: 0, forca: 4 },
  'no limite do Alto': { q: 1, forca: 1.45 },
  'tela de 144 Hz': { q: 1, forca: 1.2, hz: 144 },
};
for (const [n, o] of Object.entries(casos)) {
  const { r, log, lisos } = roda(o);
  assert.ok(lisos, `${n}: não ficou liso ${JSON.stringify(log)}`);
  assert.ok(log.length <= 9, `${n}: mudou demais ${JSON.stringify(log)}`);
  assert.ok(!log.some(l => l[0] > 240), `${n}: ainda mudava depois de 4 minutos ${JSON.stringify(log)}`);
  if (process.argv[2] === '-v') console.log(n, 'nível', r.q, log.map(l => `${l[0] | 0}s:${l[1]}/${l[2]}`).join(' '));
}
assert.equal(roda({ q: 0, forca: 4 }).r.q, 2, 'máquina forte sobe até o Alto');
{
  // navegador limitado a 30 quadros para poupar bateria: não adianta piorar a imagem
  const { r, e } = roda({ q: 1, forca: 3, cap: 30, min: 3 });
  assert.equal(r.q, 1);
  assert.equal(e, 1);
}
{
  // lentidão passageira de 10 s: a resolução volta
  const { r, e } = roda({ q: 1, forca: 1, teto: 1, varia: t => (t > 60 && t < 70 ? 0.45 : 1) });
  assert.equal(r.q, 1);
  assert.equal(e, 1);
}
// tão lento que todo quadro bate no teto de 0,1 s do laço: tem de chegar ao Leve
assert.equal(roda({ q: 1, forca: 0.02 }).r.q, 0);
for (const [placa, q] of [
  ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', 0],
  ['ANGLE (Intel, Intel(R) HD Graphics 4000 Direct3D11 vs_5_0 ps_5_0, D3D11)', 0],
  ['ANGLE (Intel, Intel(R) HD Graphics 520 Direct3D11 vs_5_0 ps_5_0, D3D11)', 0],
  ['ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)', 1],
  ['ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)', 1],
  ['ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)', 1],
  ['ANGLE (NVIDIA, NVIDIA GeForce MX250 Direct3D11 vs_5_0 ps_5_0, D3D11)', 1],
  ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)', 2],
  ['ANGLE (AMD, AMD Radeon RX 6600 Direct3D11 vs_5_0 ps_5_0, D3D11)', 2],
  ['ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', 2],
  ['WebKit WebGL', 1],
])
  assert.equal(nivelInicial(placa), q, placa);
assert.equal(nivelInicial('RTX 4090', { nucleos: 2 }), 0);
console.log('Ajuste automático de gráficos: estável');
