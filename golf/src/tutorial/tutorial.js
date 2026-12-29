// Tutorial dentro da partida: a primeira tacada guiada, uma lição curta na hora certa e a dica de quem está preso.
// main.js chama inicia() uma vez, evento() a cada evento da partida e quadro() a cada quadro, antes de desenhar.
import { P, save } from '../meta.js';
import { G, act, drop, layer, ui, B, calmo } from '../telas/base.js';
import { simulate, remaining } from '../bot.js';
import { Previsao } from '../mira.js';
import { ARTE, MAO } from './arte.js';
import { COMANDOS, PECAS, TODAS, adiante, locais, naRota, textoDe } from './licoes.js';
import { glifo } from '../acesso/botoes.js';
import { aoTrocarMeio, frase, meio, usaMeio } from './meio.js';
import { procura, textoDica } from './dica.js';

const FACEIS = [0, 1, 3], // primeira partida no Bosque: buracos sem peça que mexe
  DURA = 7, // segundos que uma lição fica na tela
  VISTA = 1.8; // menos que isso não dá para ler: a lição volta outra vez
let ctl,
  emCena,
  prev,
  s = null, // estado do buraco
  cartao = null, // { id, t, e, alvo, dica }
  sessao = { tacadas: 0, vezes: {}, placar: 0 };

export const sabe = id => P.lic.includes(id);
function aprende(...ids) {
  const n = ids.filter(id => !sabe(id));
  if (!n.length) return;
  P.lic.push(...n);
  save();
  rodape();
}
// O rodapé da mira (Shift, Esc) só serve a quem desligou as lições e ainda não usou os dois comandos
const rodape = () => ui.classList.toggle('sem-aj', !P.tut || !!P.set.dicas || (sabe('fino') && sabe('cancelar')));

// cenaOn(): a cena está no comando da tela (sobrevoo, comemoração ou replay)?
export function inicia(controle, cenaOn = () => false) {
  ctl = controle;
  emCena = cenaOn;
  prev = new Previsao();
  rodape();
  aoTrocarMeio(() => {
    if (cartao && !cartao.dica) fecha();
    if (s) s.fala = null;
  });
}
// Primeira partida da vida: começa pelo buraco mais simples
export const primeira = () => !P.tut && !P.st.m;
export const buracos = (l, ti) => (primeira() && !ti ? [...FACEIS.filter(i => l.includes(i)), ...l.filter(i => !FACEIS.includes(i))] : l);

act.tutPula = () => {
  P.tut = true;
  aprende(...COMANDOS.map(l => l.id));
  save();
  limpa();
  rodape();
  document.getElementById('c').focus({ preventScroll: true });
};
act.dicaFora = () => {
  P.set.dicas = 0;
  save();
  limpa();
  rodape();
};
// Rever: no jogo continua de onde está; no início abre o primeiro buraco no treino
act.tutorial = () => {
  P.tut = false;
  P.lic = [];
  P.set.dicas = 1;
  save();
  sessao = { tacadas: 0, vezes: {}, placar: 0 };
  rodape();
  limpa();
  // só o treino já embocado troca de buraco: trocar no meio de uma partida jogaria fora a entrada paga
  if (G.scr === 'game' && !(G.match.solo && G.match.me.done)) {
    if (s) s = novo(G.match);
    drop('modal');
  } else act.train(FACEIS[0]);
};
function limpa() {
  drop('guia', 'licao');
  cartao = null;
}

// no controle o botão de voltar aperta o botão do cartão (acesso/gamepad.js)
const noPad = () => `<i class="nopad">${glifo('volta')}</i>`;
const novo = m => ({ m, t: 0, vista: 0, licoes: 0, fora: 0, turno: false, locais: null, forca: null, pos: null, dicaEm: 0, busca: null });
export function evento(m, ev, d) {
  const meu = d?.p === m.me;
  if (ev === 'hole') {
    limpa();
    s = novo(m);
    if (!P.tut && !m.net) m.intro = Math.min(m.intro, 2.2);
  }
  if (!s) return;
  if (ev === 'shot' && meu) {
    const c = m.course;
    sessao.tacadas++;
    if (sessao.pw !== undefined && Math.abs(d.pow - sessao.pw) > 0.2) aprende('forca');
    sessao.pw = d.pow;
    s.de = naRota(c, m.me.ball.p).rem;
    s.fora1 = false;
    s.turno = false;
    s.busca = s.dica = null;
    if (cartao) {
      const { id, t, dica } = cartao;
      if (!dica && (t > VISTA || (sessao.vezes[id] = (sessao.vezes[id] || 0) + 1) > 2)) aprende(id);
      fecha();
    }
    if (!P.tut) {
      P.tut = true;
      save();
      rodape();
      drop('guia');
      s.turno = true; // a segunda tacada é livre: nada de texto logo depois da guiada
    }
  }
  if (ev === 'ball' && meu) {
    if (d.ev === 'oob') {
      s.fora++;
      s.fora1 = true;
    }
    for (const id in PECAS) if (PECAS[id].ev === d.ev && sessao.vezes[id]) aprende(id);
  }
  if ((ev === 'done' && meu) || ev === 'close') limpa();
}
// Aviso de que Espaço leva ao placar: até usar, ou depois de visto em duas embocadas
export function avisoPlacar() {
  if (sabe('placar') || !frase('placar')) return '';
  if (++sessao.placar > 1) aprende('placar');
  return frase('placar');
}

// ---------- um quadro ----------
export function quadro(dt) {
  const m = G.match;
  if (G.scr !== 'game' || !s || s.m !== m) {
    if (cartao || document.getElementById('guia')) limpa();
    return;
  }
  observa(m);
  const livre = ctl.pode() && !emCena();
  if (!P.tut) return guia(m, dt, livre);
  if (m.mode === 'sorte') return;
  const calma = livre && !ctl.ocupado && !ctl.giro;
  s.t = calma ? s.t + dt : 0;
  if (cartao && !P.set.dicas) fecha();
  if (cartao) {
    cartao.e.classList.toggle('some', !calma);
    if (cartao.dica) marca(cartao.alvo);
    if (!calma) return;
    cartao.t += dt;
    if (cartao.t > (cartao.dica ? 20 : DURA)) {
      if (!cartao.dica) aprende(cartao.id);
      return fecha();
    }
    if (!cartao.dica) marca(cartao.alvo);
    acomoda(cartao.e, m, dt);
    return;
  }
  if (P.set.dicas && calma && s.t > 0.5 && !s.turno) escolhe(m);
}
// O que o jogador já sabe fazer não precisa de lição
function observa(m) {
  const a = ctl.aim || ctl.carga,
    k = ctl.key;
  if (a && !s.mirava) rodape();
  if (m.espera >= 1e3) aprende('placar');
  if ((ctl.carga || ctl.tecla > 0) && meio() !== 'controle') usaMeio('teclado');
  if (a && P.tut) {
    if ((ctl.tem ? ctl.tem('fino') : k.ShiftLeft || k.ShiftRight) && a.pw > 0) aprende('fino');
    if (s.dica && ctl.aim) marcaForca(s.dica.w);
  }
  if (s.mirava && !a && s.mirava.n === m.me.strokes && m.me.ball.rest && m.phase === 'play') {
    if (s.mirava.saiu) P.tut && aprende('cancelar');
    else s.fala = 'maisLonge';
  }
  s.mirava = a && { n: m.me.strokes, saiu: ctl.carga ? a.pw > 0.1 : a.saiu };
  const g = ctl.giro;
  if (g) s.girou = g.m;
  else if (s.girou !== undefined) {
    if (!P.tut) s.fala = 'naBola';
    else if (s.girou > 40) aprende('camera');
    s.girou = undefined;
  }
  if (P.tut && ctl.cam.topo) aprende('topo');
  if (cartao && !cartao.dica && sabe(cartao.id)) fecha();
}

// ---------- primeira tacada ----------
function guia(m, dt, livre) {
  // relógio parado enquanto a pessoa aprende; os adversários seguem jogando
  if (!m.net && m.phase === 'play' && !m.solo) m.left = Math.max(m.left, m.first ? Math.min(m.tempo, m.teto) : m.tempo);
  let e = document.getElementById('guia');
  if (!livre) {
    if (e) e.hidden = true;
    s.vista = 0;
    return;
  }
  if (!e) {
    e = layer('guia', `${MAO}<div class="licao"><p role="status"></p>${B('tutPula', noPad() + 'Já sei jogar', 'wh sm')}</div>`);
    s.fala = null;
  }
  e.hidden = false;
  s.vista += dt;
  const mao = e.firstChild,
    caixa = e.lastChild,
    p = m.me.ball.p,
    mira = ctl.aim || ctl.carga,
    // com o gesto em andamento vale o próximo passo, e nada antes de haver força
    id = mira ? 'soltar' : (frase(s.fala || 'mirar') && s.fala) || 'mirar',
    t = frase(id) || frase('mirar', 'mouse'),
    tx = caixa.firstChild;
  if (tx.innerHTML !== t) tx.innerHTML = t;
  caixa.classList.toggle('soltar', !!mira);
  caixa.style.visibility = mira && mira.pw < 0.12 ? 'hidden' : '';
  acomoda(caixa, m, dt);
  // no treino de outra pista a pessoa escolheu o que quer: só o texto, sem mão nem mira de exemplo
  const discreta = m.mode === 'sorte' || (m.solo && !FACEIS.includes(m.holes[m.i]));
  mao.style.display = discreta || mira || ctl.giro || meio() === 'teclado' || meio() === 'controle' ? 'none' : '';
  if (mao.style.display) return void (s.vista = 0);
  // a força do gesto é a que leva a bola mais longe no caminho certo
  const a = ctl.cam.cs.autoYaw ?? ctl.cam.cs.yaw;
  if (!s.forca) s.forca = { w: 0.35, m: 1e9, i: 0.35 };
  if (s.forca.i < 0.8) {
    const f = s.forca,
      b = simulate((s.sim ||= new m.sim.constructor(m.course)), p, a, f.i, m.me.k || 1, m.T, m.me.ball.surf),
      r = b.oob ? 1e4 : b.holed ? 0 : remaining(m.course, b.p);
    if (r < f.m - 0.3) Object.assign(f, { m: r, w: f.i });
    f.i += 0.09;
  }
  // 0,3 s chega; 0,9 s puxa; segura; solta e some
  const parado = calmo(),
    u = parado ? 1.7 : s.vista % 3,
    k = Math.max(0, Math.min(1, (u - 0.5) / 0.95)),
    pw = s.forca.w * k * k * (3 - 2 * k),
    aperta = u > 0.32 && u < 2;
  let q = ctl.stage.project(p);
  if (aperta && k > 0) {
    ctl.mira.mostra(p, a, pw, prev.calcula(m, a, pw, 5), 0);
    ctl.mira.g.updateMatrixWorld(true);
    const v = ctl.mira.pino.getWorldPosition(ctl.stage.vetor);
    q = ctl.stage.project([v.x, v.y, v.z]);
    s.solta = q;
  } else if (u >= 2 && s.solta) q = s.solta;
  const chega = Math.max(0, 1 - u / 0.3) * 26;
  mao.style.opacity = u < 0.3 ? u / 0.3 : u > 2.1 ? Math.max(0, 1 - (u - 2.1) / 0.3) : 1;
  mao.style.transform = `translate(${q.x + chega}px,${q.y + chega}px) scale(${aperta ? 0.86 : 1})`;
}

// ---------- lições e dica ----------
function escolhe(m) {
  const me = m.me,
    c = m.course,
    p = me.ball.p;
  if (dicaDoBuraco(m)) return;
  s.locais ||= locais(c);
  const q = adiante(c, s.locais, p, q => !sabe(q.id) && naTela(q.p));
  if (q) return mostra(q.id, q);
  if (s.licoes > 1) return;
  const r = naRota(c, p),
    x = {
      buraco: m.i,
      tacadas: me.strokes,
      total: sessao.tacadas,
      copo: Math.hypot(c.cup[0] - p[0], c.cup[2] - p[2]),
      recuou: me.strokes > 0 && (s.fora1 || r.rem > s.de - 1),
      seta: !!document.getElementById('seta'),
      curva: curva(c, r.i, p),
      rota: c.rem[0],
    },
    l = COMANDOS.find(l => !sabe(l.id) && textoDe(l.id) && l.quando(x));
  if (l) {
    s.licoes++;
    mostra(l.id);
  }
}
// O caminho vira mais de 50 graus nos próximos 13 blocos?
function curva(c, i, p) {
  const g = c.guide.slice(i + 1).filter(q => Math.hypot(q[0] - p[0], q[2] - p[2]) < 13);
  if (g.length < 3) return false;
  const rumo = (a, b) => Math.atan2(b[0] - a[0], a[2] - b[2]),
    d = rumo(g.at(-2), g.at(-1)) - rumo(p, g[0]);
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > 0.87;
}
function dicaDoBuraco(m) {
  const me = m.me,
    b = me.ball.p,
    c = m.course.cup;
  if (m.net || (me.strokes <= m.info.par && s.fora < 2) || (s.dicaEm && me.strokes - s.dicaEm < 2)) return false;
  // pertinho do copo não há o que descobrir
  if (Math.hypot(c[0] - b[0], c[2] - b[2]) < 3 && Math.abs(c[1] - b[1]) < 0.6) return false;
  s.busca ||= procura(m.course, me, m.T);
  const t0 = performance.now();
  let r;
  do r = s.busca.next();
  while (!r.done && performance.now() - t0 < 2.5);
  if (!r.done) return true;
  s.busca = null;
  s.dicaEm = me.strokes;
  if (!r.value) return false;
  const d = (s.dica = r.value);
  // alvo atrás do placar ou fora da tela: marca um ponto mais perto, na mesma direção
  if (!naTela(d.p, 90)) Object.assign(d, { p: d.perto, tabela: false });
  mostra('dica', { p: d.p, r: 0.42 }, d);
  return true;
}
function mostra(id, alvo, dica) {
  const e = layer(
    'licao',
    `<div class="anel" hidden></div><div class="licao${dica ? ' dica' : ''}">${dica ? ARTE.tabela : ARTE[id]}<p role="status">${dica ? textoDica(dica) : textoDe(id)}</p>${dica ? B('dicaFora', noPad() + 'Desligar dicas', 'wh sm') : ''}</div>`,
  );
  cartao = { id, t: 0, e: e.lastChild, anel: e.firstChild, alvo, dica };
  if (!dica) sessao.vezes[id] ||= 0;
  s.turno = true;
  s.pos = null;
  acomoda(cartao.e, G.match, 1);
}
function fecha() {
  drop('licao');
  cartao = null;
}
// Anel em volta da peça ou do ponto da dica, deitado no piso
function marca(q) {
  const e = cartao.anel,
    st = ctl.stage;
  if (!q?.r) return;
  const o = st.project(q.p),
    r = Math.min(170, raioPx(q.p, q.r)),
    ok = naTela(q.p);
  e.hidden = !ok;
  e.classList.toggle('dica', !!cartao.dica);
  if (!ok) return;
  e.style.width = r * 2 + 'px';
  e.style.height = Math.max(16, r * 2 * Math.sin(ctl.cam.vista.pitch)) + 'px';
  e.style.transform = `translate(${o.x}px,${o.y}px) translate(-50%,-50%)`;
}
function marcaForca(w) {
  const b = document.querySelector('#pw .pw');
  if (!b || b.querySelector('u')) return;
  const u = document.createElement('u');
  u.style.bottom = 5 + 162 * w + 'px';
  b.insertBefore(u, b.lastChild);
}

// ---------- lugar do texto: perto da bola, sem cobrir bola, puxada, caminho, buraco nem placar ----------
const naTela = (p, topo = 0) => {
  const o = ctl.stage.project(p);
  return o.ok && o.x > 0 && o.x < innerWidth && o.y > topo && o.y < innerHeight;
};
const raioPx = (p, r) => {
  const c = ctl.stage.cam,
    v = ctl.stage.vetor.set(p[0], p[1], p[2]);
  return (r * innerHeight) / 2 / (Math.max(0.5, v.distanceTo(c.position)) * Math.tan((c.fov * Math.PI) / 360));
};
function acomoda(e, m, dt) {
  s.relugar = (s.relugar || 0) - dt;
  const w = e.offsetWidth,
    h = e.offsetHeight;
  if (s.pos && s.relugar > 0 && s.tam === w + h) return;
  s.relugar = 0.2;
  s.tam = w + h;
  const st = ctl.stage,
    c = m.course,
    p = m.me.ball.p,
    b = st.project(p),
    puxa = Math.max(80, raioPx(p, 1.7)),
    bolas = [[b.x, b.y, puxa]],
    g = [p, ...c.guide.slice(naRota(c, p).i + 1), c.cup];
  for (let i = 0; i < g.length - 1; i++) {
    const L = Math.hypot(...g[i].map((v, k) => v - g[i + 1][k])),
      n = Math.max(1, Math.ceil(L / 0.8));
    for (let k = 0; k < n; k++) {
      const q = g[i].map((v, j) => v + ((g[i + 1][j] - v) * k) / n),
        o = st.project(q);
      if (o.ok && o.x > -200 && o.x < innerWidth + 200 && o.y > -200 && o.y < innerHeight + 200)
        bolas.push([o.x, o.y, Math.min(260, raioPx(q, 1.5))]);
    }
  }
  if (cartao?.alvo?.r) {
    const o = st.project(cartao.alvo.p);
    if (o.ok) bolas.push([o.x, o.y, Math.min(170, raioPx(cartao.alvo.p, cartao.alvo.r)) + 8]);
  }
  const cx = [
    ...ui.querySelectorAll('.hud .pl > div,.hud .inf,.hud .rt,.hud .tac,.hud .say,#seta > div,#toast > div,#big small,#hint > div'),
  ].map(o => o.getBoundingClientRect());
  let folga = 1;
  const cabe = (x, y) =>
    x >= 12 &&
    y >= 12 &&
    x + w <= innerWidth - 12 &&
    y + h <= innerHeight - 12 &&
    !cx.some(r => r.width && x < r.right + 8 && x + w > r.left - 8 && y < r.bottom + 8 && y + h > r.top - 8) &&
    !bolas.some(([bx, by, r]) => Math.hypot(Math.max(x - bx, 0, bx - x - w), Math.max(y - by, 0, by - y - h)) < r * folga);
  if (s.pos) folga = s.folga;
  if (!s.pos || !cabe(...s.pos)) {
    let nota = 1e9;
    s.pos = null;
    // tela apertada: chega mais perto, mas nunca em cima
    for (folga of [1, 0.8, 0.6]) {
      if (s.pos) break;
      s.folga = folga;
      for (let y = innerHeight - 14 - h; y > 12; y -= 26)
        for (let k = 0; k * 34 < innerWidth / 2; k++)
          for (const x of [innerWidth / 2 - w / 2 + k * 34, innerWidth / 2 - w / 2 - k * 34]) {
            const n = Math.hypot(x + w / 2 - b.x, y + h / 2 - b.y - puxa - h / 2) + (y < b.y ? 90 : 0);
            if (n < nota && cabe(x, y)) {
              nota = n;
              s.pos = [x, y];
            }
          }
    }
  }
  e.classList.toggle('sem-lugar', !s.pos);
  if (s.pos) {
    e.style.left = s.pos[0] + 'px';
    e.style.top = s.pos[1] + 'px';
  }
}
export const estado = () => ({ cartao, s, sessao, TODAS });
