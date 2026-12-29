// Desenhos das lições e da ajuda: um pedaço de pista visto de cima, 64x64. Bola branca, caminho pontilhado.
const INK = '#14233f',
  svg = b => `<svg viewBox="0 0 64 64" aria-hidden="true">${b}</svg>`,
  chao = (cor = '#7cc84a') => `<rect x="2" y="2" width="60" height="60" rx="12" fill="${cor}"/>`,
  bola = (x, y, r = 6) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.4"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.2}" fill="#c3cfdd"/>`,
  via = (d, c = '#fff') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.1 6.2"/>`,
  seta = (x, y, g = 0, c = '#fff', k = 1) =>
    `<path d="M-6 5 0-5 6 5" transform="translate(${x} ${y}) rotate(${g}) scale(${k})" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  copo = (x, y) =>
    `<ellipse cx="${x}" cy="${y}" rx="6" ry="4.4" fill="${INK}"/><path d="M${x} ${y}V${y - 21}" stroke="#eef3f8" stroke-width="2.4" stroke-linecap="round"/><path d="M${x} ${y - 21}l11 4-11 5z" fill="#f0463c"/>`;
const madeira = (x, y, w, h) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#a8622f" stroke="${INK}" stroke-width="2"/><path d="M${x + 2} ${y + 3}h${w - 4}" stroke="#d08a4c" stroke-width="2"/>`;

// mão aberta e apertando, para a primeira tacada; a ponta do dedo fica em (0,0)
export const MAO = `<svg class="mao" viewBox="-14 -4 44 50" aria-hidden="true"><path d="M-4 3.500a4 4 0 0 1 8 0V17l13.500 3.200q6 1.600 5.200 7.600L21 38q-1 5.500-6.500 5.500H6.500q-4 0-6.500-3.200L-10.500 27q-2-3.200.6-5 2.300-1.500 4.600.6L-4 23.800z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M8 24v8M14 25v7" stroke="${INK}" stroke-width="2.200" stroke-linecap="round" opacity=".35"/></svg>`;

export const ARTE = {
  // ----- controles -----
  bater: svg(
    `${chao()}<path d="M27 36V17M20 23l7-9 7 9" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 38v12" stroke="#ffd23f" stroke-width="5"/>${bola(27, 34)}<g transform="translate(28 45) scale(.42)"><path d="M-4 3.5a4 4 0 0 1 8 0V17l13.500 3.200q6 1.600 5.200 7.600L21 38H0L-10.500 27q1-6 6.500-3.200z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>`,
  ),
  forca: svg(
    `${chao()}${bola(20, 18)}<path d="M20 27v20" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/><circle cx="20" cy="48" r="5" fill="#ff8a1f" stroke="${INK}" stroke-width="2.400"/><rect x="40" y="9" width="14" height="46" rx="5" fill="${INK}"/><path d="M43 40h8v9q0 3-3 3h-2q-3 0-3-3z" fill="#3fd07c"/><path d="M43 26h8v12h-8z" fill="#ffc928"/><path d="M43 18h8v6h-8z" fill="#ff4a3d"/>`,
  ),
  fino: svg(
    `${chao()}${copo(42, 26)}${via('M22 44 37 30')}<path d="M10 40 34 19M23 56 47 35" stroke="#fff" stroke-width="2.200" opacity=".55"/>${bola(18, 48)}`,
  ),
  cancelar: svg(
    `${chao()}<circle cx="32" cy="32" r="17" fill="#ffd23f" fill-opacity=".45" stroke="#ffd23f" stroke-width="3" stroke-dasharray="5 4"/>${bola(32, 32, 7)}<path d="M44 9l10 10M54 9 44 19" stroke="#d5342a" stroke-width="5" stroke-linecap="round"/>`,
  ),
  camera: svg(
    `${chao()}<path d="M12 33a20 9 0 1 0 14-8" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round"/><path d="m33 19-9 5.500 7 7" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>${bola(32, 33)}`,
  ),
  topo: svg(
    `<rect x="2" y="2" width="60" height="60" rx="12" fill="#3f86c9"/><path d="M12 52V20q0-8 8-8h24q8 0 8 8v14" fill="none" stroke="${INK}" stroke-width="14" stroke-linejoin="round"/><path d="M12 52V20q0-8 8-8h24q8 0 8 8v14" fill="none" stroke="#7cc84a" stroke-width="9.500" stroke-linejoin="round"/>${bola(12, 48, 4)}<circle cx="52" cy="33" r="3" fill="${INK}"/><path d="M52 33V22l7 2.500-7 2.500" fill="#f0463c" stroke="#f0463c" stroke-width="1.500"/>`,
  ),
  tabela: svg(
    `${chao()}<path d="M56 6v52" stroke="${INK}" stroke-width="9"/><path d="M56 6v52" stroke="#c0603d" stroke-width="5"/>${via('M20 52 49 32 26 15')}<circle cx="50" cy="32" r="5" fill="none" stroke="#ffd23f" stroke-width="3"/>${bola(16, 54, 5)}<ellipse cx="23" cy="13" rx="6" ry="4.400" fill="${INK}"/>`,
  ),
  // ----- peças -----
  areia: svg(
    `${chao()}<path d="M12 30q2-15 20-14t21 14q2 17-18 17T12 30z" fill="#f0d189" stroke="#c99b4a" stroke-width="2.400"/><path d="M20 27h5M33 23h6M27 40h6M41 35h5M20 36h3" stroke="#c99b4a" stroke-width="2.400" stroke-linecap="round"/>${bola(33, 32)}`,
  ),
  gelo: svg(
    `${chao('#cfeefb')}<path d="M8 22 24 8M8 40 40 10M26 56 56 28M44 56l12-11" stroke="#fff" stroke-width="4" stroke-linecap="round"/>${via('M32 57V24', '#2f7fb5')}${bola(32, 20)}`,
  ),
  esteira: svg(
    `${chao()}<path d="M2 19h60v26H2z" fill="#2f9fe0"/><path d="M2 19h60M2 45h60" stroke="#bfe8ff" stroke-width="2.400"/>${seta(17, 32, 90)}${seta(48, 32, 90)}${bola(32, 32)}`,
  ),
  impulso: svg(
    `${chao()}<rect x="18" y="12" width="28" height="40" rx="4" fill="#1c86ff" stroke="${INK}" stroke-width="2.400"/>${seta(32, 23, 0, '#7fe0ff', 1.3)}${seta(32, 34, 0, '#7fe0ff', 1.3)}${bola(32, 46, 5)}`,
  ),
  portal: svg(
    `${chao()}<ellipse cx="17" cy="42" rx="11" ry="14" fill="#ffb45e" stroke="#c4571b" stroke-width="4.500"/><ellipse cx="47" cy="22" rx="11" ry="14" fill="#5cc8ea" stroke="#1c6f97" stroke-width="4.500"/>${bola(17, 42, 5)}<path d="M28 34q3-7 8-9" stroke="#fff" stroke-width="3" stroke-dasharray=".1 5" stroke-linecap="round" fill="none"/>${bola(47, 22, 5)}`,
  ),
  tubo: svg(
    `${chao()}<ellipse cx="17" cy="45" rx="11" ry="8" fill="#0c1220" stroke="#35c96b" stroke-width="4"/><path d="M36 27V15q0-4 4-4h15q4 0 4 4v12" fill="#35c96b" stroke="${INK}" stroke-width="2.400"/><ellipse cx="47.500" cy="27" rx="11.500" ry="7" fill="#0c1220" stroke="#35c96b" stroke-width="4"/>${via('M17 30q0-14 14-14')}${bola(47, 43, 5)}`,
  ),
  botao: svg(
    `${chao()}<circle cx="17" cy="45" r="10" fill="${INK}"/><circle cx="17" cy="45" r="7" fill="#4be08a"/><path d="M36 7h24v16H36z" fill="#c0603d" stroke="${INK}" stroke-width="2.400"/><path d="M44 7v16M52 7v16" stroke="${INK}" stroke-width="2" opacity=".5"/>${via('M25 39 40 29')}${seta(48, 32, 180, '#fff', 0.8)}`,
  ),
  ima: svg(
    `${chao()}<path d="M12 35V24a20 17 0 0 1 40 0v11H40V24a8 7 0 0 0-16 0v11z" fill="#f0463c" stroke="${INK}" stroke-width="2.400" stroke-linejoin="round"/><path d="M12 29h12v7H12zM40 29h12v7H40z" fill="#fff" stroke="${INK}" stroke-width="2.400"/>${bola(32, 52, 5.5)}${seta(32, 38, 0, '#fff', 0.7)}`,
  ),
  canhao: svg(
    `${chao()}<g transform="rotate(38 26 42)"><path d="M17 45V17q0-4 4-4h10q4 0 4 4v28z" fill="#46536b" stroke="${INK}" stroke-width="2.400"/><path d="M15 13h22v7H15z" fill="#69778f" stroke="${INK}" stroke-width="2.400"/></g><circle cx="24" cy="47" r="9" fill="#a8622f" stroke="${INK}" stroke-width="2.400"/>${bola(53, 11, 5)}`,
  ),
  elevador: svg(
    `${chao()}<path d="M36 26h26V12q0-10-10-10H36z" fill="#63b03a"/><path d="M36 26h26v14H36z" fill="#8a4a2c"/>${madeira(10, 34, 26, 9)}<path d="M15 43v14M31 43v14" stroke="${INK}" stroke-width="3"/>${bola(23, 28, 5.5)}${seta(23, 13)}`,
  ),
  vento: svg(
    `${chao()}<path d="M7 19h24q7 0 7-6t-6-6M7 31h36q9 0 9-8t-8-7M7 43h20q7 0 7 6t-6 6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>${bola(50, 45)}`,
  ),
  gelofino: svg(
    `${chao('#cfeefb')}<path d="m7 27 13 6 6-9 9 11 11-8 11 7M26 24l3-15M35 35l-5 20M46 27l3-13" fill="none" stroke="#2f7fb5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${bola(44, 46)}`,
  ),
  mola: svg(
    `${chao()}<ellipse cx="20" cy="49" rx="13" ry="8" fill="#39414f"/><ellipse cx="20" cy="46" rx="11" ry="6.500" fill="#ffd23f" stroke="#ff5a3c" stroke-width="4"/>${via('M21 36Q26 10 46 18')}${bola(49, 24)}`,
  ),
  batedor: svg(
    `${chao()}<circle cx="24" cy="26" r="14" fill="#f0463c" stroke="${INK}" stroke-width="2.400"/><circle cx="24" cy="26" r="7" fill="#fff"/><path d="M41 14l7-4M43 25l8 0M41 35l6 4" stroke="#ffd23f" stroke-width="3.500" stroke-linecap="round"/>${bola(47, 50)}`,
  ),
  ritmo: svg(
    `${chao()}<path d="M2 24h60v16H2z" fill="#3f86c9"/>${madeira(21, 21, 22, 22)}<path d="M21 28h22M21 35h22" stroke="${INK}" stroke-width="1.600" opacity=".5"/>${bola(32, 54, 5)}<circle cx="50" cy="13" r="9" fill="#fff" stroke="${INK}" stroke-width="2.400"/><path d="M50 8v5l4 2.500" fill="none" stroke="${INK}" stroke-width="2.400" stroke-linecap="round"/>`,
  ),
};
