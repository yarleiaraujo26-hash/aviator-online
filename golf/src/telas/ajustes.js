// Ajustes em cinco abas. Um ajuste novo é uma linha: linhas.push(['imagem', () => opcoes('chave', 'Nome', [[0, 'Não'], [1, 'Sim']])]).
// Os valores ficam em P.set; act.opt('chave:numero') grava, aplica e redesenha a aba.
import { P, save } from '../meta.js';
import * as A from '../audio.js';
import { $, G, act, abas, B, esc, janela, toast } from './base.js';
import { aplica, volume } from '../acesso/prefs.js';
import { fala } from '../acesso/leitor.js';
import { ACOES, nomeDaAcao, podeUsar, restaura, rotulo, troca, trocadas, vagas } from '../acesso/teclas.js';
import { NOMES, comando } from '../acesso/textos.js';
import { meio } from '../acesso/entrada.js';
import { nomeForma } from '../acesso/formas.js';

const NAO_SIM = [
  [0, 'Não'],
  [1, 'Sim'],
];
export const opcoes = (k, nome, o, sub = '', atual = +P.set[k]) =>
  `<div class="set"><span>${nome}${sub ? `<small>${sub}</small>` : ''}</span><div class="seg" role="group" aria-label="${nome}">${o
    .map(([v, t]) => {
      const a = String(atual) === String(v);
      return `<button class="${a ? 'a' : ''}" data-a="opt" data-v="${k}:${v}" aria-pressed="${a}">${t}</button>`;
    })
    .join('')}</div></div>`;
// barra deslizante; pc: mostra em porcentagem
export const barraDe = (k, nome, min = 0, max = 1, passo = 0.05) =>
  `<label class="set"><span>${nome}</span><input type="range" data-set="${k}" id="aj-${k}" min="${min}" max="${max}" step="${passo}" value="${P.set[k]}"><output>${pc(P.set[k])}</output></label>`;
const pc = v => Math.round(v * 100) + '%';
export const linhas = [];
const extras = aba =>
  linhas
    .filter(l => l[0] === aba)
    .map(l => l[1]())
    .join('');

let aba = 'jogo',
  ref = null;
const ABAS = {
  jogo: () =>
    `<label class="set"><span>Seu nome</span><input id="nome" type="text" maxlength="14" value="${esc(P.name)}" autocomplete="off" spellcheck="false"></label>${opcoes(
      'longe',
      'Puxar a tacada',
      [
        [0, 'Na bola'],
        [1, 'De qualquer lugar'],
      ],
    )}${barraDe('mira', 'Sensibilidade da mira', 0.4, 2, 0.1)}${barraDe('cam', 'Velocidade da câmera', 0.4, 2, 0.1)}${opcoes('invx', 'Câmera: inverter lados', NAO_SIM)}${opcoes('invy', 'Câmera: inverter cima e baixo', NAO_SIM, 'Vale ao arrastar com o dedo ou o mouse.')}${opcoes(
      'forca',
      'Força no teclado',
      [
        [0, 'Segurar e soltar'],
        [1, 'Ajustar e confirmar'],
      ],
      P.set.forca ? 'A força fica parada até você bater, sem pressa.' : 'A força sobe e desce enquanto a tecla está apertada.',
    )}${opcoes('dicas', 'Dicas na pista', NAO_SIM, 'Lições curtas nos primeiros buracos e ajuda para quem está preso.')}`,
  controles: () => {
    const r = ref || (meio() === 'teclado' ? 'mouse' : meio());
    return `<div class="cols"><div><h3>Teclado</h3><table class="ctl tcl"><tbody>${ACOES.map(([id, nome]) => {
      const v = vagas(id);
      return `<tr class="${v.some(Boolean) ? '' : 'vazia'}"><td>${nome}</td><td>${v
        .map(
          (c, i) =>
            `<button class="tec" data-a="tecla" data-v="${id}:${i}" aria-label="${nome}, ${i ? 'segunda tecla' : 'tecla'}: ${c ? rotulo(c) : 'nenhuma'}. Trocar">${c ? esc(rotulo(c)) : '+'}</button>`,
        )
        .join('')}</td></tr>`;
    }).join('')}<tr><td>Cancelar, pausar ou voltar</td><td><kbd>Esc</kbd></td></tr></tbody></table></div><div><div class="refs">${abas(
      'refs',
      r,
      [
        ['mouse', 'Mouse'],
        ['controle', 'Controle'],
        ['toque', 'Toque'],
      ],
    )}</div><table class="ctl"><tbody>${Object.keys(NOMES)
      .map(k => [NOMES[k], comando(k, r)])
      .filter(l => l[1])
      .map(l => `<tr><td>${l[0]}</td><td>${l[1]}</td></tr>`)
      .join('')}</tbody></table>${r === 'controle' ? opcoes('vibra', 'Vibração', NAO_SIM) : ''}</div></div>`;
  },
  imagem: () =>
    `${opcoes(
      'q',
      'Gráficos',
      [
        [0, 'Leve'],
        [1, 'Médio'],
        [2, 'Alto'],
        ['auto', 'Automático'],
      ],
      '',
      P.set.auto ? 'auto' : P.set.q,
    )}${opcoes('rep', 'Rever as melhores jogadas', [
      [1, 'Automático'],
      [0, 'Só no botão'],
    ])}${opcoes('tremor', 'Tremor da câmera', NAO_SIM, 'Treme quando a bola cai fora ou sai de um canhão.')}<div class="set"><span>Tela cheia</span>${B('full', document.fullscreenElement ? 'Sair da tela cheia' : 'Usar tela cheia', 'wh sm')}</div>`,
  som: () =>
    `${opcoes('mudo', 'Silenciar tudo', NAO_SIM)}${barraDe('s', 'Efeitos')}${barraDe('m', 'Música')}${barraDe('a', 'Ambiente')}<p class="mut">Ambiente é vento, água, pássaros e outros sons do lugar.</p>`,
  acesso: () =>
    `${opcoes('texto', 'Tamanho do texto', [
      [0, 'Normal'],
      [1, 'Grande'],
      [2, 'Maior'],
    ])}${opcoes('forte', 'Contraste da bola e da mira', [
      [0, 'Normal'],
      [1, 'Alto'],
    ])}${opcoes('formas', 'Símbolos além das cores', NAO_SIM, `Para daltonismo: jogadores, portais, botões e portas ganham ${[0, 1, 2].map(nomeForma).join(', ')} e outros sinais.`)}${opcoes(
      'calmo',
      'Reduzir movimento',
      [
        [0, 'Como no sistema'],
        [1, 'Sempre'],
      ],
    )}<p class="mut">O jogo inteiro funciona pelo teclado e conversa com leitores de tela. O tremor da câmera fica em Imagem, e a força sem pressa, em Jogo.</p>`,
};

act.settings = v => {
  if (ABAS[v]) aba = v;
  const m = janela({
    id: 'ajustes',
    titulo: 'Ajustes',
    tam: 'l',
    fechar: G.scr === 'game' ? 'pause' : 'close',
    topo: abas('settings', aba, [
      ['jogo', 'Jogo'],
      ['controles', 'Controles'],
      ['imagem', 'Imagem'],
      ['som', 'Som'],
      ['acesso', 'Acessibilidade'],
    ]),
    corpo: `<div class="ajs">${ABAS[aba]()}${extras(aba)}</div>`,
    pe:
      (aba === 'controles' ? B('teclasPadrao', 'Restaurar teclas padrão', 'wh', '', !trocadas()) : '') +
      B('ajuda', 'Ajuda e tutorial', 'wh', 'settings'),
  });
  const n = $('#nome', m);
  if (n)
    n.oninput = () => {
      P.name = n.value.trim() || 'Jogador';
      save();
    };
  for (const e of m.querySelectorAll('[data-set]')) {
    e.oninput = () => {
      P.set[e.dataset.set] = +e.value;
      e.nextElementSibling.textContent = pc(+e.value);
      volume();
      save();
    };
    // um som de amostra ao soltar, para acertar o volume de ouvido
    e.onchange = () => e.dataset.set === 's' && A.play('hit', 0.5);
  }
};
act.opt = v => {
  const [k, x] = v.split(':');
  if (k === 'q') {
    // de volta ao automático: esquece o que mediu antes e olha a máquina de novo
    Object.assign(P.set, x === 'auto' ? { q: 1, auto: null, teto: 2 } : { q: +x, auto: 0 });
    G.graficos();
  } else P.set[k] = +x;
  save();
  aplica();
  act.settings();
};
act.refs = v => {
  ref = v;
  act.settings();
};
act.teclasPadrao = () => {
  restaura();
  save();
  act.settings();
  toast('Teclas de volta ao padrão');
};

// Espera a próxima tecla. Esc desiste, Del deixa a vaga vazia, clicar em outro lugar também desiste.
act.tecla = (v, b) => {
  const [id, i] = v.split(':');
  b.dataset.captura = '1';
  b.textContent = 'Aperte a tecla';
  fala(`Aperte a tecla para ${nomeDaAcao(id)}. Esc desiste.`);
  const fim = () => {
      removeEventListener('keydown', ouve, true);
      removeEventListener('pointerdown', fim, true);
      if (b.isConnected) act.settings();
    },
    ouve = e => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.key === 'Escape') return fim();
      if (e.code === 'Delete') {
        const l = vagas(id);
        l[+i] = '';
        P.set.teclas = { ...P.set.teclas, [id]: l };
      } else if (podeUsar(e.code)) {
        const perdeu = troca(id, +i, e.code);
        if (perdeu) toast(`${esc(rotulo(e.code))} saiu de: ${perdeu}`, 3000);
        else fala(`${nomeDaAcao(id)}: ${rotulo(e.code)}`);
      } else return toast('Esta tecla é do navegador ou dos menus. Tente outra.');
      save();
      fim();
    };
  addEventListener('keydown', ouve, true);
  // o clique que abriu a espera ainda está terminando
  setTimeout(() => b.isConnected && addEventListener('pointerdown', fim, true));
};
