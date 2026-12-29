// Mede o custo de cada buraco nos 3 níveis gráficos e acusa o que passa do orçamento de src/cenarios/LEIA.md.
// Uso: node tools/custo.cjs [buracos] [--nivel=0,1,2] [--json=saida.json] [--fotos=pasta] [--html=arquivo] [--tudo] [--detalhe] [--memoria]
//   buracos: "12", "0-9,31" ou o id de um mundo. --tudo lista também o que está dentro do orçamento.
//   --detalhe lista cada chamada do olhar com mais chamadas.
//   --memoria troca o buraco 30 vezes e joga 10 partidas curtas, e mostra o que cresceu.
// Chamadas e triângulos são o pior de 4 olhares de jogo (saída, 1/3, 2/3 e copo) e somam o mapa de sombra.
// A vista de cima (tecla C) mostra o buraco inteiro e sai em coluna própria, com 10% de tolerância.
// Tempos são de CPU, em renderização por software: servem para comparar antes e depois na mesma máquina, não são FPS.
const { fork } = require('child_process'),
  fs = require('fs'),
  path = require('path');
const LIM = { ch: [35, 60, 70], tri: [30e3, 80e3, 110e3] },
  NOME = ['Leve', 'Médio', 'Alto'],
  arg = k => {
    const a = process.argv.find(x => x.startsWith('--' + k));
    return a && (a.split('=')[1] ?? true);
  };

// roda na página: monta o buraco i e mede
async function mede({ i, fotos, detalhe }) {
  const g = window.__g,
    st = g.stage,
    r = st.r,
    gl = r.getContext(),
    espera = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  // Sem fotos, nada é pintado de verdade: interessam as contagens e a CPU, e isso poupa minutos
  const nomes = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear'];
  if (!fotos) for (const n of nomes) gl[n] = () => {};
  const t0 = performance.now();
  g.act.train(i);
  const monta = performance.now() - t0,
    m = g.match,
    c = m.course;
  m.intro = 0;
  m.update(0.02);
  const t1 = performance.now();
  g.tick(1 / 60);
  espera();
  const primeiro = performance.now() - t1;
  // CPU por quadro: 30 quadros com a bola rolando
  g.stage.mira.esconde?.();
  m.hit(m.me, Math.atan2(c.guide[1][0] - c.start[0], -(c.guide[1][2] - c.start[2])), 0.25);
  const ts = [];
  for (let k = 0; k < 30; k++) {
    const a = performance.now();
    g.tick(1 / 60);
    ts.push(performance.now() - a);
  }
  ts.sort((a, b) => a - b);
  // olhares fixos
  r.info.autoReset = false;
  let quem = null;
  const direto = r.renderBufferDirect;
  if (detalhe)
    r.renderBufferDirect = (cam, cena, geo, mat, o, grupo) => {
      const a = r.info.render.triangles;
      direto(cam, cena, geo, mat, o, grupo);
      quem?.push([
        (r.info.render.triangles - a) | 0,
        cena ? '' : 'sombra',
        o.isInstancedMesh ? o.count : 1,
        geo.type,
        mat.type,
        mat.color?.getHexString?.() || '',
        o.name || o.uuid.slice(0, 4),
      ]);
    };
  const cs = st.cs,
    G = c.guide,
    ve = [];
  st.camera.zera();
  g.stage.clearFx();
  for (const f of [0, 0.33, 0.66, 1, 'cima']) {
    const p = f === 'cima' ? G[0] : G[Math.round(f * (G.length - 1))],
      q = f === 1 ? G[Math.max(0, G.length - 3)] : f === 'cima' ? G[1] : G[Math.min(G.length - 1, Math.round(f * (G.length - 1)) + 2)];
    cs.pitch = 0.62;
    cs.dist = cs.sd = 7.5;
    cs.ahead = 1.2;
    cs.tgt.set(...p);
    cs.yaw = f === 1 ? Math.atan2(p[0] - q[0], -(p[2] - q[2])) : Math.atan2(q[0] - p[0], -(q[2] - p[2]));
    st.camera.vistaTopo(f === 'cima');
    st.camera.topK = f === 'cima' ? 1 : 0;
    st.camera.sobe = 0;
    st.time.value = 5;
    st.frame(0, 3);
    st.frame(0, 3);
    r.info.reset();
    if (detalhe) quem = [];
    st.frame(0, 3);
    if (detalhe) (window.__d ||= []).push(quem);
    quem = null;
    ve.push([r.info.render.calls, r.info.render.triangles]);
    if (fotos) (window.__f ||= []).push(r.domElement.toDataURL('image/jpeg', 0.92));
  }
  st.camera.vistaTopo(false);
  r.info.autoReset = true;
  r.renderBufferDirect = direto;
  if (!fotos) for (const n of nomes) delete gl[n];
  const f = window.__f,
    dt = window.__d;
  window.__f = window.__d = null;
  return {
    i,
    nome: g.HOLES[i].name,
    tema: c.theme,
    ch: Math.max(...ve.slice(0, 4).map(v => v[0])),
    tri: Math.max(...ve.slice(0, 4).map(v => v[1])),
    chC: ve[4][0],
    triC: ve[4][1],
    ve,
    tex: r.info.memory.textures,
    geo: r.info.memory.geometries,
    prog: r.info.programs.length,
    cpu: ts[15],
    pico: ts[29],
    monta,
    primeiro,
    fotos: f,
    det: dt,
  };
}

async function filho({ lista, niveis, fotos, html, detalhe }) {
  const { abrir } = require('./jogo.cjs'),
    j = await abrir({ ...(html ? { html: path.resolve(html) } : {}), largura: fotos ? 960 : 320, altura: fotos ? 540 : 180 });
  const out = [];
  for (const q of niveis) {
    // o ajuste automático não interfere na medida
    await j.p.evaluate(q => {
      __g.P.set.q = q;
      __g.P.set.auto = 0;
      __g.stage.setQuality(q);
      __g.stage.ritmo = () => {};
      __g.stage.r.debug.checkShaderErrors = true;
    }, q);
    for (const i of lista) {
      const o = await j.p.evaluate(mede, { i, fotos: !!fotos, detalhe });
      o.q = q;
      o.fotos?.forEach((d, k) => fs.writeFileSync(`${fotos}/${i}-${q}-${k}.jpg`, Buffer.from(d.split(',')[1], 'base64')));
      delete o.fotos;
      out.push(o);
    }
  }
  const erros = j.erros;
  await j.fim();
  process.send({ out, erros }, () => process.exit(0));
}

async function memoria(html) {
  const { abrir } = require('./jogo.cjs'),
    j = await abrir({ ...(html ? { html: path.resolve(html) } : {}), largura: 480, altura: 270 }),
    cdp = await j.c.newCDPSession(j.p);
  await cdp.send('HeapProfiler.enable');
  const foto = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    const h = await cdp.send('Runtime.getHeapUsage'),
      d = await cdp.send('Memory.getDOMCounters').catch(() => ({ nodes: 0, jsEventListeners: 0 }));
    return {
      heapMB: +(h.usedSize / 1048576).toFixed(1),
      ...(await j.p.evaluate(() => {
        const i = __g.stage.r.info;
        return {
          texturas: i.memory.textures,
          geometrias: i.memory.geometries,
          programas: i.programs.length,
          cena: __g.stage.scene.children.length,
        };
      })),
      nos: d.nodes,
      ouvintes: d.jsEventListeners,
    };
  };
  const vai = async l => {
    for (const i of l)
      await j.p.evaluate(i => {
        __g.act.train(i);
        __g.match.intro = 0;
        for (let k = 0; k < 3; k++) __g.tick(1 / 30);
      }, i);
  };
  const seis = [0, 12, 24, 31, 45, 8];
  await vai(seis);
  await vai(seis); // tudo que se guarda de propósito já foi guardado
  const l = [['6 buracos, 2 vezes', await foto()]];
  for (let k = 0; k < 5; k++) await vai(seis);
  l.push(['+ 30 trocas', await foto()]);
  const partida = () =>
    j.p.evaluate(async () => {
      __g.act.quit();
      __g.P.coins = 9999;
      __g.act.play('classic:0');
      await new Promise(r => setTimeout(r, 1750));
      for (let h = 0; h < 3; h++) {
        const m = __g.match;
        m.intro = 0;
        for (let k = 0; k < 4; k++) __g.tick(1 / 30);
        m.players.forEach((p, i) => {
          p.strokes = 2 + i;
          m.finish(p);
        });
        m.close();
        for (let k = 0; k < 3; k++) __g.tick(1 / 30);
        h < 2 ? __g.act.next() : __g.act.final();
      }
    });
  for (let k = 0; k < 4; k++) await partida();
  l.push(['+ 4 partidas', await foto()]);
  for (let k = 0; k < 10; k++) await partida();
  l.push(['+ 10 partidas', await foto()]);
  console.table(Object.fromEntries(l));
  await j.fim();
  process.exit(j.erros.length ? 1 : 0);
}

async function pai() {
  const { HOLES } = await import('../src/holes.js'),
    a = process.argv.slice(2).find(x => !x.startsWith('--')),
    todos = HOLES.map((h, i) => i);
  let lista = todos;
  if (a)
    lista = a.split(',').flatMap(x => {
      const m = x.match(/^(\d+)(?:-(\d+))?$/);
      return m ? todos.slice(+m[1], +(m[2] ?? m[1]) + 1) : todos.filter(i => HOLES[i].theme === x);
    });
  const niveis = String(arg('nivel') ?? '0,1,2')
      .split(',')
      .map(Number),
    fotos = arg('fotos') && path.resolve(arg('fotos')),
    N = Math.min(3, lista.length),
    t = Date.now();
  if (fotos) fs.mkdirSync(fotos, { recursive: true });
  const r = await Promise.all(
    [...Array(N)].map(
      (_, k) =>
        new Promise((ok, nao) => {
          const f = fork(__filename, ['--filho'], { stdio: 'inherit' });
          f.send({ lista: lista.filter((_, i) => i % N === k), niveis, fotos, html: arg('html'), detalhe: !!arg('detalhe') });
          f.on('message', ok);
          f.on('exit', c => c && nao(new Error('processo de medida saiu com ' + c)));
        }),
    ),
  );
  const l = r.flatMap(x => x.out).sort((x, y) => x.q - y.q || x.i - y.i),
    erros = r.flatMap(x => x.erros);
  if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(l));
  const p = (v, n) => String(v).padStart(n);
  let ruins = 0;
  for (const q of niveis) {
    const s = l.filter(o => o.q === q),
      med = k => s.reduce((a, o) => a + o[k], 0) / s.length,
      mx = k => Math.max(...s.map(o => o[k])),
      fora = s.filter(o => o.ch > LIM.ch[q] || o.tri > LIM.tri[q] || o.chC > LIM.ch[q] * 1.1 || o.triC > LIM.tri[q] * 1.1);
    ruins += fora.length;
    console.log(
      `\n${NOME[q]}: até ${LIM.ch[q]} chamadas e ${LIM.tri[q] / 1e3} mil triângulos. Fora do orçamento: ${fora.length} de ${s.length}`,
    );
    console.log('  nº buraco                 chamadas  triâng.  de cima        texturas  CPU ms  pico ms  montar ms  1º quadro ms');
    const linha = (n, o) =>
      console.log(
        `  ${n} ${p(o.ch.toFixed(0), 8)}${o.ch > LIM.ch[q] ? '!' : ' '} ${p((o.tri / 1e3).toFixed(1) + 'k', 7)}${o.tri > LIM.tri[q] ? '!' : ' '} ${p(o.chC.toFixed(0), 4)}${o.chC > LIM.ch[q] * 1.1 ? '!' : ' '} ${p((o.triC / 1e3).toFixed(1) + 'k', 7)}${o.triC > LIM.tri[q] * 1.1 ? '!' : ' '} ${p(o.tex.toFixed(0), 8)} ${p(o.cpu.toFixed(2), 7)} ${p(o.pico.toFixed(1), 8)} ${p(o.monta.toFixed(0), 10)} ${p(o.primeiro.toFixed(0), 13)}`,
      );
    for (const o of arg('tudo') ? s : fora) linha(p(o.i, 2) + ' ' + o.nome.slice(0, 22).padEnd(22), o);
    const K = ['ch', 'tri', 'chC', 'triC', 'tex', 'cpu', 'pico', 'monta', 'primeiro'];
    linha('   ' + 'média'.padEnd(22), Object.fromEntries(K.map(k => [k, med(k)])));
    linha('   ' + 'pior'.padEnd(22), Object.fromEntries(K.map(k => [k, mx(k)])));
  }
  if (arg('detalhe'))
    for (const o of l) {
      const k = o.ve.findIndex(v => v[0] === o.ch);
      console.log(`\n${o.i} ${o.nome}, ${NOME[o.q]}, olhar ${k}: triângulos, sombra?, cópias, geometria, material, cor, objeto`);
      for (const x of o.det[k].sort((a, b) => b[0] - a[0])) console.log('  ' + x.join('\t'));
    }
  console.log(`\n${lista.length} buracos em ${((Date.now() - t) / 1e3).toFixed(0)} s, ${erros.length} erros na página`);
  process.exit(ruins || erros.length ? 1 : 0);
}
if (arg('filho')) process.once('message', m => filho(m).catch(e => (console.error(e), process.exit(1))));
else if (arg('memoria')) memoria(arg('html'));
else pai();
