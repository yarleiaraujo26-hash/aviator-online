// Loja, desafios do dia, tacada da sorte e baús.
import { P } from '../meta.js';
import * as M from '../meta.js';
import * as A from '../audio.js';
import { TIPO, acha } from '../visual/catalogo.js';
import { ganha, DESAFIO } from '../progresso/temporada.js';
import { arte } from './arte.js';
import { I, clubSvg, chestSvg, trofeuSvg } from '../icons.js';
import { G, $, abrirTela, act, B, barra, coin, conta, fmt, gem, janela, linha, plural, registrar, sequencia, toast } from './base.js';
import { dura, left } from './inicio.js';

const bau = (t, aberto) => chestSvg(t, M.CHESTS[t].c, aberto),
  HORA = 36e5,
  GEMAS = { madeira: 3, prata: 10, ouro: 28, lenda: 75 },
  gemasDe = c => (c.at ? M.rushGems(c) : Math.max(1, Math.ceil(M.CHESTS[c.type].min / 8)));

// ----- abertura de baú -----
const raridade = l => (l.k === 'club' ? M.CLUBS.find(x => x.id === l.id).rar : l.isNew ? 2 : 0);
export function loot() {
  A.play('chest');
  const { type, loot: L, t } = G.ctx,
    carta = l => {
      if (l.k === 'coins') return [I.coin, `<b data-n="${l.n}">${fmt(l.n)}</b>`, l.sub || 'moedas'];
      if (l.k === 'gems') return [I.gem, `<b data-n="${l.n}">${l.n}</b>`, l.n === 1 ? 'gema' : 'gemas'];
      if (l.k === 'club') {
        const c = M.CLUBS.find(x => x.id === l.id);
        return [clubSvg(c), `<b>${c.name}</b>`, l.isNew ? 'Taco novo' : plural(l.n, 'carta', 'cartas'), M.RAR[c.rar].c];
      }
      if (l.k === 'xp') return [`<i class="lvl">${M.level().l}</i>`, `<b data-n="${l.n}">${l.n}</b>`, 'de experiência'];
      const b = acha(l.k, l.id);
      return [arte(l.k, b.id), `<b>${b.name}</b>`, TIPO[l.k][1], M.RAR[b.rar].c];
    };
  const m = janela({
    id: 'loot',
    titulo: t || M.CHESTS[type].n,
    tam: 'm',
    fechar: 'guardar',
    corpo: `<div class="abre ${type ? '' : 'so'}">${type ? bau(type, true) : trofeuSvg(1)}</div><div class="loot">${L.map(l => {
      const [a, n, s, c] = carta(l);
      return `<div class="${l.isNew ? 'new' : ''}" style="--rc:${c || 'transparent'}">${a}${n}<small>${s}</small></div>`;
    }).join('')}</div>`,
    pe: B('guardar', 'Guardar', 'pri'),
  });
  const cs = [...m.querySelectorAll('.loot > div')];
  cs.forEach(c => c.classList.add('esp'));
  sequencia(
    cs.map((c, i) => [
      i ? 110 : 260,
      pulou => {
        c.classList.remove('esp');
        const n = $('[data-n]', c);
        if (n && !pulou) conta(n, 0, +n.dataset.n, 450);
        if (!pulou) A.play('carta', raridade(L[i]));
      },
    ]),
  );
}
const chances = c =>
  `<span class="chs">${c.odds.map((o, i) => (o ? `<span class="rar" style="--rc:${M.RAR[i].c}" title="${M.RAR[i].n}">${o}%</span>` : '')).join('')}</span>`;
// fecha a tela de prêmio e volta para onde ela foi aberta (G.ctx.volta = id da tela)
act.guardar = () => (G.scr === 'game' ? act.quit() : G.ctx?.volta ? abrirTela(G.ctx.volta) : act.close());
const abreBau = (type, volta) => {
  G.ctx = { loot: M.openChest(type), type, volta };
  loot();
};
act.chest = i => {
  M.fila();
  const c = P.chests[i];
  if (!c) return;
  if (c.at && c.at <= Date.now()) {
    M.tiraBau(i);
    return abreBau(c.type);
  }
  const C = M.CHESTS[c.type],
    g = gemasDe(c);
  janela({
    id: 'bau',
    titulo: C.n,
    tam: 's',
    corpo: `<div class="abre qt">${bau(c.type)}</div><ul class="tem"><li>${coin(C.coins[0])} a ${coin(C.coins[1])}</li><li>${I.club}${C.cards} cartas de tacos</li><li>Em cada carta:${chances(C)}</li></ul><p class="mut ct">${c.at ? `Abre sozinho em ${left(c.at - Date.now())}. Pode fechar o jogo enquanto espera.` : `Está na fila: leva ${dura(C.min)} e começa sozinho quando o baú da frente ficar pronto.`}</p>`,
    pe: B('close', 'Esperar', 'pri') + B('rushC', `Abrir já ${gem(g)}`, 'gm', i, P.gems < g),
  });
};
act.rushC = i => {
  const c = P.chests[i],
    g = c && gemasDe(c);
  if (!c || P.gems < g) return;
  P.gems -= g;
  M.tiraBau(i);
  abreBau(c.type);
};

// ----- loja -----
act.shop = () => {
  M.newDay();
  const w = P.hourly + HORA - Date.now();
  janela({
    id: 'loja',
    titulo: 'Loja',
    topo: `<span class="saldo">${coin(P.coins)}${gem(P.gems)}</span>`,
    corpo: `<div class="hora ${w > 0 ? '' : 'on'}">${I.coin}<div class="g"><h3>100 moedas grátis</h3><span>${w > 0 ? 'Uma vez por hora. Volte daqui a pouco.' : 'Prontas para pegar.'}</span></div>${B('hour', w > 0 ? `<span data-t="${P.hourly + HORA}">${left(w)}</span>` : 'Pegar', 'gr', '', w > 0)}</div>
  <div class="prat">${Object.entries(M.CHESTS)
    .map(
      ([k, c]) =>
        `<div>${bau(k)}<h3>${c.n}</h3><small>${fmt(c.coins[0])} a ${fmt(c.coins[1])} moedas</small><small>${c.cards} cartas de tacos, cada uma:</small><small class="cz4">${chances(c)}</small><span class="dois">${B('buyC', gem(GEMAS[k]), 'gm', k, P.gems < GEMAS[k])}${B('buyM', coin(M.CHESTS[k].preco), 'wh', k, P.coins < M.CHESTS[k].preco)}</span></div>`,
    )
    .join(
      '',
    )}</div>${linha({ icone: I.coin, titulo: 'Trocar gemas por 500 moedas', sub: 'Gemas vêm de baús e de subir de nível. Aqui nada custa dinheiro de verdade.', fim: B('swap', gem(12), 'gm', '', P.gems < 12) })}`,
  });
};
act.hour = () => {
  M.newDay();
  if (Date.now() - P.hourly < HORA) return;
  P.hourly = Date.now();
  P.coins += 100;
  M.save();
  A.play('coin');
  act.shop();
};
act.swap = () => {
  if (P.gems < 12) return;
  P.gems -= 12;
  P.coins += 500;
  M.save();
  A.play('coin');
  act.shop();
};
act.buyM = k => {
  const n = M.CHESTS[k]?.preco;
  if (!n || P.coins < n) return;
  P.coins -= n;
  abreBau(k, 'loja');
};
act.buyC = k => {
  if (P.gems < GEMAS[k]) return;
  P.gems -= GEMAS[k];
  abreBau(k, 'loja');
};

// ----- desafios -----
const pronto = i => !i.got && i.p >= M.DAILY.find(d => d.id === i.id).n;
act.daily = () => {
  M.newDay();
  const n = new Date(),
    fim = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n;
  janela({
    id: 'desafios',
    titulo: 'Desafios do dia',
    tam: 'm',
    corpo: `${P.guarda.length ? linha({ icone: bau(P.guarda[0]), titulo: plural(P.guarda.length, 'baú guardado', 'baús guardados'), sub: 'De desafios que você cumpriu em outro dia.', fim: B('guardado', 'Receber', 'gr'), cls: 'ok' }) : ''}${P.daily.it
      .map((i, k) => {
        const d = M.DAILY.find(x => x.id === i.id),
          ok = i.p >= d.n;
        return linha({
          icone: bau(d.r, i.got),
          titulo: d.t,
          extra: barra(i.p, d.n, 'cz'),
          sub: i.got ? 'Recebido' : `${Math.min(i.p, d.n)} de ${d.n}. Vale um ${M.CHESTS[d.r].n.toLowerCase()} e ${DESAFIO} estrelas.`,
          fim: i.got ? `<span class="uso">${I.check}</span>` : ok ? B('claim', 'Receber', 'gr', k) : '',
          cls: i.got ? 'feito' : ok ? 'ok' : '',
        });
      })
      .join(
        '',
      )}<p class="mut ct">Receba os três e ganhe mais ${gem(M.FECHOU)}. Desafios novos em ${left(fim).replace(/ \d+s$/, '')}.</p><div class="marcas">${trofeuSvg(1)}${[
      [P.st.w, 'vitórias'],
      [P.st.m, 'partidas'],
      [P.st.ace, 'de primeira'],
      [P.st.best, 'seguidas'],
    ]
      .map(([v, t]) => `<span><b>${fmt(v)}</b>${t}</span>`)
      .join('')}</div>`,
  });
};
act.guardado = () => {
  const t = P.guarda.shift();
  if (t) abreBau(t, 'desafios');
};
act.claim = n => {
  const i = P.daily.it[n];
  if (!i || i.got || !pronto(i)) return;
  i.got = true;
  M.soma('desafios');
  ganha(DESAFIO);
  if (P.daily.it.every(x => x.got)) {
    P.gems += M.FECHOU;
    toast(`Dia completo: mais ${M.FECHOU} gemas`);
  }
  abreBau(M.DAILY.find(x => x.id === i.id).r, 'desafios');
};

// ----- tacada da sorte -----
act.lucky = () => {
  const f = M.luckyFree();
  janela({
    id: 'sorte',
    titulo: 'Tacada da sorte',
    tam: 'm',
    corpo: `<div class="alvo"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="114" r="102" fill="#1a63c4"/><circle cx="110" cy="110" r="102" fill="#2f8bff"/><circle cx="110" cy="110" r="69" fill="#fff"/><circle cx="110" cy="110" r="36" fill="#f0463c"/><circle cx="110" cy="110" r="9" fill="#14233f"/><path d="M110 110V38" stroke="#14233f" stroke-width="5" stroke-linecap="round"/><path d="M112 36l34 12-34 13z" fill="#ffc928"/></svg><ul>${[
      ['lenda', 'Na bandeira', '#14233f'],
      ['ouro', 'Círculo vermelho', '#f0463c'],
      ['prata', 'Círculo branco', '#fff'],
      ['madeira', 'Círculo azul', '#2f8bff'],
    ]
      .map(([k, t, c]) => `<li><i style="background:${c}"></i><span><b>${t}</b><small>${M.CHESTS[k].n}</small></span>${bau(k)}</li>`)
      .join('')}</ul></div><p class="mut ct">Você tem uma única tacada. A primeira do dia é grátis.</p>`,
    pe: f ? B('luckyGo', 'Tentar grátis', 'pri') : B('luckyGo', `Tentar de novo ${gem(8)}`, 'gm', '', P.gems < 8),
  });
};

registrar({
  id: 'loja',
  nome: 'Loja',
  icone: I.iLoja,
  onde: 'menu',
  ordem: 20,
  selo: () => (Date.now() - P.hourly > HORA ? 'Grátis' : ''),
  abrir: () => act.shop(),
});
registrar({
  id: 'desafios',
  nome: 'Desafios',
  icone: I.iDesafios,
  onde: 'menu',
  ordem: 30,
  selo: () => {
    const n = P.daily.it.filter(pronto).length + P.guarda.length;
    return n ? plural(n, 'pronto', 'prontos') : '';
  },
  abrir: () => act.daily(),
});
registrar({
  id: 'sorte',
  nome: 'Sorte',
  icone: I.iSorte,
  onde: 'menu',
  ordem: 40,
  selo: () => (M.luckyFree() ? 'Grátis' : ''),
  abrir: () => act.lucky(),
});
