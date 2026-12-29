// Jogar com amigos: entrada, sala, queda e volta, e a ponte entre as mensagens do servidor e a partida.
import { P } from '../meta.js';
import * as M from '../meta.js';
import { THEMES } from '../holes.js';
import { COLORS, BURACOS } from '../match.js';
import { MatchRede } from '../partida-rede.js';
import { Net, abertoPorServidor, mudaServidor, noApp, pulso, servidor } from '../net.js';
import { persona } from '../rivais.js';
import { I } from '../icons.js';
import { G, $, act, B, bola, drop, esc, janela, layer, plural, toast } from './base.js';
import { MODE, home } from './inicio.js';

const MODOS = ['classic', 'rush', 'duelo', 'elim'],
  VAGAS = 6;
let net = null,
  room = null,
  eu = null,
  para = null, // desliga o pulso
  relogio = null;
const partida = () => (!G.demo && G.match instanceof MatchRede ? G.match : null);
const anfitriao = () => room?.host === eu;
const url = c => {
  if (noApp()) return c ? `${servidor()}/golf.html?sala=${c}` : '';
  try {
    const u = new URL(location.href);
    c ? u.searchParams.set('sala', c) : u.searchParams.delete('sala');
    history.replaceState(null, '', u);
    return u.href;
  } catch {
    return '';
  }
};
const codigoDaUrl = () => {
  const c = (new URLSearchParams(location.search).get('sala') || '').toUpperCase();
  return /^[A-Z0-9]{4}$/.test(c) ? c : '';
};

// ----- entrada -----
act.online = async () => {
  if (room) return sala();
  if (!abertoPorServidor()) return semServidor();
  if (!window.io) {
    janela({ id: 'amigos', titulo: 'Jogar com amigos', tam: 's', corpo: '<p class="ct" role="status">Procurando o servidor…</p>' });
    try {
      await Net.script();
    } catch {
      if (naTela('amigos')) semServidor();
      return;
    }
    if (!naTela('amigos')) return;
  }
  entrada();
};
const naTela = id => document.getElementById('modal')?.dataset.tela === id;
function semServidor() {
  janela({
    id: 'amigos',
    titulo: 'Jogar com amigos',
    tam: 'm',
    corpo: `<p class="semsv">${
      abertoPorServidor()
        ? `${noApp() ? servidor() : 'Este endereço'} não tem um servidor de salas respondendo, e sem ele os jogadores não se encontram.`
        : 'Para jogar com amigos, o jogo precisa ser aberto pelo endereço de um servidor do Tacada Real; esta cópia roda sozinha no seu aparelho.'
    }</p><p class="mut ct">Quem tem o projeto liga o servidor com <kbd>npm start</kbd>. Contra o computador, tudo funciona aqui mesmo${noApp() ? '.</p><label class="set"><span>Endereço do servidor</span><input id="srv" type="text" inputmode="url" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="192.168.0.10:3000" value="' + esc(servidor()) + '"></label>' : ':</p>'}`,
    pe:
      B('contra', 'Duelo', 'pri', 'duelo') +
      B('contra', 'Eliminação', 'bl', 'elim') +
      B('practice', 'Treino', 'wh') +
      (noApp() ? B('srv', 'Conectar', 'gr') : abertoPorServidor() ? B('online', 'Tentar de novo', 'wh') : ''),
  });
}
act.srv = () => {
  try {
    mudaServidor($('#srv').value);
  } catch {
    return toast('Este endereço não parece certo. Exemplo: 192.168.0.10:3000');
  }
  if (!servidor()) return toast('Digite o endereço do servidor.');
  delete window.io;
  act.online();
};
act.contra = m => act.worlds(m);
function entrada(erro = '') {
  const c = codigoDaUrl();
  janela({
    id: 'amigos',
    titulo: 'Jogar com amigos',
    tam: 'm',
    corpo: `<label class="set nomeS"><span>Seu nome na sala</span><input id="nomeS" type="text" maxlength="14" value="${esc(P.name)}" autocomplete="off" data-enter="${c ? 'join' : 'mk'}"></label><div class="on2"><div><h3>Criar uma sala</h3><p class="mut">Você escolhe o modo e o mundo, e passa o link aos amigos. Até ${VAGAS} jogadores.</p><div class="act">${B('mk', 'Criar sala', c ? 'bl' : 'pri')}</div></div><div><h3>Entrar com código</h3><p class="mut">São 4 letras ou números.</p><div class="act"><input id="cod" type="text" maxlength="4" placeholder="ABCD" autocomplete="off" aria-label="Código da sala" data-enter="join" value="${c}">${B('join', 'Entrar', c ? 'pri' : 'bl')}</div></div></div><p id="oe" role="alert">${esc(erro)}</p>`,
  });
  $('#nomeS').oninput = e => {
    P.name = e.target.value.trim() || 'Jogador';
    M.save();
  };
}
const erra = t => {
  const o = $('#oe');
  if (o) o.textContent = t;
};
let indo = false;
async function vai(ev, d) {
  if (indo) return;
  indo = true;
  erra('Conectando…');
  const n = new Net((e, x) => net === n && recebe(e, x));
  try {
    net?.leave();
    net = n;
    await n.connect();
    const r = await n.ask(ev, { ...d, name: P.name, skin: P.ball, trail: P.trail });
    entrou(r);
    return r;
  } catch (e) {
    const meu = net === n;
    if (meu) net = null;
    n.leave();
    if (e.fim) Net.esquece();
    if (!meu) return;
    if (e.message === 'offline') semServidor();
    else if (naTela('amigos')) entrada(e.message);
    else toast(esc(e.message), 3500);
  } finally {
    indo = false;
  }
}
act.mk = () => vai('create', (P.sala ||= { mode: 'classic', theme: -1, n: BURACOS, bots: '' }));
act.join = async () => {
  const c = $('#cod').value.trim().toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(c)) return erra('O código tem 4 letras ou números.');
  const v = Net.guardada(c);
  // já estive nesta sala: tenta a mesma vaga e, se ela não existe mais, entra como gente nova
  if (v) {
    try {
      const n = new Net((e, x) => net === n && recebe(e, x));
      await n.connect();
      const r = await n.ask('volta', v);
      net = n;
      return entrou(r);
    } catch {
      /* segue para a entrada comum */
    }
  }
  vai('join', { code: c });
};
// Chamada quando o jogo termina de abrir: link com código ou página recarregada no meio de uma sala
export async function abreLink() {
  const c = codigoDaUrl(),
    v = Net.guardada();
  if (v && (!c || v.code === c)) {
    if (!abertoPorServidor()) return;
    janela({ id: 'amigos', titulo: 'Jogar com amigos', tam: 's', corpo: '<p class="ct" role="status">Voltando à sala…</p>' });
    await vai('volta', v);
  } else if (c) act.online();
}

function entrou(r) {
  eu = r.eu;
  room = r.sala;
  G.net = net;
  url(room.code);
  para ||= pulso(() => document.hidden && partida()?.update());
  voltou(r);
}

// ----- sala -----
const seg = (nome, k, o) =>
  `<div class="set"><span>${nome}</span><div class="seg" role="group" aria-label="${nome}">${o
    .map(
      ([v, t, d]) =>
        `<button class="${room[k] === v ? 'a' : ''}" data-a="cfgSala" data-v="${k}:${v}" aria-pressed="${room[k] === v}" ${d ? 'disabled' : ''}>${t}</button>`,
    )
    .join('')}</div></div>`;
const BOTS = [
  ['', 'Não'],
  ['facil', 'Fácil'],
  ['medio', 'Médio'],
  ['dificil', 'Difícil'],
];
const EXPL = {
  classic: 'Menos tacadas vence.',
  rush: 'Relógio curto. Menos tacadas, mais pontos.',
  duelo: 'Um contra um.',
  elim: 'A cada buraco o pior sai. São tantos buracos quantos jogadores, menos um.',
};
function sala() {
  if (!room) return;
  G.scr = 'lobby';
  drop('screen');
  const h = anfitriao(),
    l = room.players,
    meu = l.find(p => p.id === eu) || l[0],
    vagas = room.mode === 'duelo' ? 2 : VAGAS,
    on = l.filter(p => !p.caiu),
    falta = on.filter(p => p.id !== room.host && !p.pronto),
    robos = room.bots ? vagas - on.length : 0,
    max = room.theme < 0 ? 10 : room.qtd[room.theme],
    porque = room.jogando
      ? 'A partida desta sala está em andamento.'
      : falta.length
        ? `Falta ${falta.length > 1 ? `${falta.length} marcarem` : `${esc(falta[0].name)} marcar`} que ${falta.length > 1 ? 'estão prontos' : 'está pronto'}.`
        : on.length < 2 && !room.bots
          ? 'Chame alguém ou complete as vagas com o computador.'
          : '';
  const vaga = i => {
    const p = l[i];
    if (!p)
      return room.bots && i < vagas
        ? '<div class="vaga pc">Computador</div>'
        : i < vagas
          ? '<div class="vaga">Vaga</div>'
          : '<div class="vaga nada"></div>';
    const st = p.caiu
      ? 'sem conexão'
      : p.id === room.host
        ? 'anfitrião'
        : p.espera
          ? 'entra na próxima'
          : p.pronto
            ? `<span class="ok">${I.check} pronto</span>`
            : 'ainda não';
    return `<div class="${p.caiu ? 'caiu' : ''}" style="--pc:${COLORS[p.cor]}">${bola(p.skin)}<b>${esc(p.name)}</b><small>${st}</small>${h && p.id !== eu && !room.jogando ? `<button class="tira" data-a="expulsa" data-v="${p.id}" aria-label="Tirar ${esc(p.name)} da sala" title="Tirar da sala">${I.x}</button>` : ''}</div>`;
  };
  const cfg = h && !room.jogando;
  janela({
    id: 'sala',
    titulo: 'Sua sala',
    tam: 'l',
    fechar: '',
    tema: THEMES[Math.max(0, room.theme)].id,
    corpo: `<div class="sala"><div><div class="convite"><span><small>Código</small><strong class="code">${room.code}</strong></span>${B('copia', 'Copiar link', 'bl')}</div>${
      /^(localhost|127\.|\[::1\])/.test(location.hostname)
        ? '<p class="mut soaqui">Este endereço só abre neste computador. Para amigos na mesma rede, abra o jogo pelo IP dele e copie o link de novo.</p>'
        : ''
    }<div class="vs seis">${Array.from({ length: Math.max(vagas, l.length) }, (_, i) => vaga(i)).join('')}</div></div><div class="regrasS">${
      cfg
        ? seg(
            'Modo',
            'mode',
            MODOS.map(m => [m, MODE[m], m === 'duelo' && l.length > 2]),
          ) +
          seg('Mundo', 'theme', [[-1, 'Todos'], ...THEMES.map((t, i) => [i, t.name.split(' ')[0]])]) +
          (room.mode === 'elim'
            ? ''
            : seg(
                'Buracos',
                'n',
                [3, 5, 7, 10].map(n => [n, n, n > max]),
              )) +
          seg('Completar com o computador', 'bots', BOTS)
        : `<dl><dt>Modo</dt><dd>${MODE[room.mode]}</dd><dt>Mundo</dt><dd>${room.theme < 0 ? 'Todos' : THEMES[room.theme].name}</dd>${room.mode === 'elim' ? '' : `<dt>Buracos</dt><dd>${room.n}</dd>`}<dt>Computador</dt><dd>${room.bots ? BOTS.find(b => b[0] === room.bots)[1] : 'Não joga'}</dd></dl>`
    }<p class="mut">${EXPL[room.mode]} Todos batem com a mesma força, seja qual for o taco.</p></div></div>`,
    pe:
      `<p class="porque" role="status">${h || room.jogando ? porque || (robos ? `${plural(robos, 'vaga será do computador', 'vagas serão do computador')}.` : 'Todos prontos.') : meu.pronto ? 'Esperando o anfitrião começar…' : 'Marque quando estiver pronto.'}</p>` +
      (room.jogando
        ? ''
        : h
          ? B('startR', 'Começar', 'pri', '', !!porque)
          : B('pronto', meu.pronto ? 'Não estou pronto' : 'Estou pronto', meu.pronto ? 'wh' : 'gr', meu.pronto ? 0 : 1)) +
      B('quit', 'Sair da sala', 'rd'),
  });
  if (!G.demo) G.startDemo();
}
act.cfgSala = v => {
  const [k, x] = v.split(':'),
    d = { [k]: k === 'theme' || k === 'n' ? +x : x };
  P.sala = { mode: room.mode, theme: room.theme, n: room.n, bots: room.bots, ...d };
  M.save();
  net.send('cfg', d);
};
act.pronto = v => net.send('pronto', v === '1');
act.expulsa = v => net.send('expulsa', v);
act.startR = () => net.send('start', 0);
act.copia = async () => {
  const t = url(room.code);
  try {
    await navigator.clipboard.writeText(t);
    toast('Link copiado. Mande para os amigos.');
  } catch {
    // fora de https o navegador não libera a área de transferência: copia por um campo
    const e = document.createElement('input');
    e.value = t;
    document.body.append(e);
    e.select();
    const ok = document.execCommand('copy');
    e.remove();
    toast(ok ? 'Link copiado. Mande para os amigos.' : `Passe o código ${room.code}`, 3500);
  }
};
act.lobby = () => {
  G.match = null;
  drop('hud', 'big', 'bubs', 'hint', 'modal');
  if (!room) return home();
  G.startDemo();
  sala();
};
act.revanche = (_, b) => {
  net?.send('revanche', 0);
  if (b) b.disabled = true;
};
act.segue = (_, b) => {
  net?.send('segue', 0);
  if (b) b.disabled = true;
};
// Sai de vez: usada por "Sair da sala", "Abandonar" e "Início"
act.saiSala = () => {
  const n = net;
  net = G.net = room = eu = null;
  para?.();
  para = null;
  clearInterval(relogio);
  drop('rede');
  if (n) url('');
  n?.leave();
};
function acabou(msg) {
  const estava = G.scr !== 'home';
  act.saiSala();
  if (estava) {
    G.match = null;
    drop('modal', 'hint', 'big', 'rede');
    G.demo = false;
    home();
  }
  toast(esc(msg), 4000);
}

// ----- mensagens -----
function buraco(f) {
  const m = partida();
  drop('modal', 'rede');
  if (m && m.foto.partida === f.partida && m.phase !== 'over') {
    m.foto = f;
    m.start();
  } else {
    G.ctx = null;
    G.run({ partida: new MatchRede({ foto: f, rede: net, on: G.on }) });
  }
}
// Resposta de create, join ou volta: descobre em que ponto a sala está
function voltou(r) {
  const m = partida(),
    j = r.jogo,
    c = r.close,
    mesma = m && m.phase !== 'over' && (j || c)?.partida === m.foto.partida;
  if (j?.fase === 'jogo') {
    if (mesma && m.i === j.i && m.phase !== 'end') m.sincroniza(j);
    else buraco(j);
    return;
  }
  if (mesma && c) {
    if (m.i === c.i) m.fecha(c);
    if (!j && m.phase === 'end' && c.last && m.i === c.i) return act.final();
    if (j && m.i === c.i) return;
  }
  if (m && m.phase === 'over') return;
  if (m) toast(j ? 'A partida continua no próximo buraco.' : 'A partida terminou enquanto você estava fora.', 3500);
  if (m) act.lobby();
  else sala();
}
function recebe(ev, d) {
  const m = partida(),
    quem = d?.id !== undefined && m?.acha(d.id);
  switch (ev) {
    case 'room':
      room = d;
      if (G.scr === 'lobby') sala();
      else if (naTela('final')) votos();
      return;
    case 'hole':
      return buraco(d);
    case 'close':
      return void m?.fecha(d);
    case 'over':
      if (m) act.final();
      return;
    case 'prontos': {
      const e = $('.esperaR');
      if (e) e.textContent = `${d.n} de ${d.de} prontos`;
      return;
    }
    case 'say':
      if (quem) G.bubble(quem, quem.bot ? persona(quem).frases[d.tipo]?.[d.n] || 'Boa!' : G.SAY[d.n]);
      return;
    case 'aviso':
      return toast(esc(d), 3500);
    case 'expulso':
      return acabou('O anfitrião tirou você da sala.');
    case 'fechada':
      return acabou('A sala foi encerrada.');
    case 'trocado':
      // a vaga agora é da outra aba: sai daqui sem avisar o servidor nem apagar a senha dela
      net.sessao = null;
      return acabou('Esta partida foi aberta em outra aba.');
    case 'off':
      return acabou(d);
    case 'queda':
      return faixa(d.fim);
    case 'volta':
      clearInterval(relogio);
      drop('rede');
      toast('Você voltou.');
      eu = d.eu;
      room = d.sala;
      return voltou(d);
  }
  m?.recebe(ev, d);
  if (!quem || m.phase === 'over') return;
  if (ev === 'saiu') toast(`${esc(quem.name)} saiu da partida`);
  if (ev === 'caiu') toast(`${esc(quem.name)} perdeu a conexão e pode voltar em 1 minuto`, 3000);
  if (ev === 'voltou') toast(`${esc(quem.name)} voltou`);
}
function votos() {
  const l = room.players.filter(p => !p.caiu),
    b = $('[data-a="revanche"]'),
    e = $('.esperaR'),
    n = l.filter(p => p.rev).length;
  if (b) b.disabled = !!l.find(p => p.id === eu)?.rev;
  if (e) e.textContent = l.length < 2 ? 'Os outros já saíram' : n ? `${n} de ${l.length} querem revanche` : '';
}
function faixa(fim) {
  const f = () => {
    const s = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
    layer(
      'rede',
      `<div class="rede" role="status"><span>Sem conexão. Tentando voltar à sala, sua vaga fica guardada por ${s} s</span>${B('quit', 'Desistir', 'wh')}</div>`,
    );
  };
  clearInterval(relogio);
  relogio = setInterval(f, 1000);
  f();
}
