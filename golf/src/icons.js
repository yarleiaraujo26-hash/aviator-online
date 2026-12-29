const s = (b, v = 24) => `<svg viewBox="0 0 ${v} ${v}" aria-hidden="true">${b}</svg>`;
export const I = {
  coin: s(
    '<circle cx="12" cy="12.6" r="10.4" fill="#b8740a"/><circle cx="12" cy="11.4" r="10.4" fill="#ffc928"/><circle cx="12" cy="11.4" r="7.8" fill="#f0a818"/><path d="M3.4 8.4A9 9 0 0 1 10 2.8" stroke="#fff2b8" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M7.4 14.6 6.6 8.4l3 2.2L12 7l2.4 3.6 3-2.2-.8 6.2z" fill="#fff3c4" stroke="#fff3c4" stroke-width=".8" stroke-linejoin="round"/>',
  ),
  gem: s(
    '<path d="M6.4 3.6h11.2L22.4 10 12 21.6 1.6 10z" fill="#12a594"/><path d="M6.4 3.6 8 10l4-6.4zM17.6 3.6 16 10l-4-6.4z" fill="#5fe6d2"/><path d="M12 3.6 8 10h8z" fill="#b6fff2"/><path d="M1.6 10H8L6.4 3.6z" fill="#34cdb9"/><path d="M22.4 10H16l1.6-6.4z" fill="#1fbba8"/><path d="M8 10h8l-4 11.6z" fill="#34cdb9"/><path d="M16 10h6.4L12 21.6z" fill="#0c8577"/>',
  ),
  gear: s(
    '<path fill="currentColor" d="M10 2h4l.6 2.8 1.9.8 2.4-1.6 2.8 2.8-1.6 2.4.8 1.9L24 12v2l-3 .8-.8 1.9 1.6 2.4-2.8 2.8-2.4-1.6-1.9.8L14 24h-4l-.7-2.9-1.9-.8L5 21.9l-2.8-2.8 1.6-2.4L3 14.8 0 14v-4l2.9-.6.8-1.9L2.1 5 4.9 2.2l2.4 1.6 1.9-.8z" transform="translate(1.6 .4) scale(.87)"/><circle cx="12" cy="12" r="3.6" fill="var(--hole,#fff)"/>',
  ),
  club: s(
    '<path d="M17 2l-7 15" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M3 17.5h8.5l-.8 4H5a2 2 0 0 1-2-2z" fill="currentColor"/>',
  ),
  ball: s(
    '<circle cx="12" cy="12" r="9.5" fill="currentColor"/><g fill="var(--hole,#fff)" opacity=".75"><circle cx="9" cy="8" r="1.2"/><circle cx="13.5" cy="7" r="1.2"/><circle cx="7.5" cy="12" r="1.2"/><circle cx="12" cy="11.5" r="1.2"/><circle cx="16.5" cy="11" r="1.2"/><circle cx="10.5" cy="16" r="1.2"/><circle cx="15" cy="15.5" r="1.2"/></g>',
  ),
  shop: s(
    '<path d="M3 9l1.5-6h15L21 9a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z" fill="currentColor"/><path d="M5 13v8h14v-8" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M10 21v-5h4v5" fill="currentColor"/>',
  ),
  list: s(
    '<rect x="4" y="3" width="16" height="19" rx="3" fill="currentColor"/><path d="M7.5 9l1.5 1.5L12 7.5M7.5 15.5L9 17l3-3M14 9.5h3M14 16h3" stroke="var(--hole,#fff)" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  target: s(
    '<circle cx="12" cy="12" r="10" fill="currentColor"/><circle cx="12" cy="12" r="6.5" fill="var(--hole,#fff)"/><circle cx="12" cy="12" r="3.3" fill="currentColor"/>',
  ),
  globe: s(
    '<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M2.5 12h19M12 2.5c-6 5.5-6 13.5 0 19 6-5.5 6-13.5 0-19z" fill="none" stroke="currentColor" stroke-width="2"/>',
  ),
  flag: s(
    '<path d="M6 22V3" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M7 3l12 4.5L7 12z" fill="currentColor"/>',
  ),
  bolt: s('<path d="M14 1L4 14h6l-2 9 11-14h-7z" fill="currentColor"/>'),
  vs: s(
    '<path d="M3 5l4 13L11 5M20.5 7c-1-2-6-2.5-6 .7 0 3.5 6.3 2.3 6.3 6.2 0 4-6 3.8-7.3 1" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  lock: s(
    '<rect x="4" y="10" width="16" height="12" rx="3" fill="currentColor"/><path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/>',
  ),
  x: s('<path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>'),
  pause: s('<path d="M7 4v16M17 4v16" stroke="currentColor" stroke-width="4.6" stroke-linecap="round"/>'),
  clock: s(
    '<circle cx="12" cy="13" r="9" fill="currentColor"/><path d="M12 8v5l3.5 2" stroke="var(--hole,#fff)" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M9 1.5h6" stroke="currentColor" stroke-width="2.6"/>',
  ),
  chat: s('<path d="M3 4h18v13H11l-5 5v-5H3z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'),
  back: s('<path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  check: s(
    '<path d="M4 13l5.5 5.5L20 6.5" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  redo: s(
    '<path d="M19 12a7.5 7.5 0 1 1-2.2-5.3" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M20 2v6h-6z" fill="currentColor"/>',
  ),
  full: s(
    '<path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  arrow: s(
    '<path d="M12 21V4M5 11l7-7 7 7" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  crown: s(
    '<path d="M3 19.5 1.6 7.2l6 4.2L12 3.4l4.4 8 6-4.2L21 19.5z" fill="#ffc928" stroke="#14233f" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 16.6h16" stroke="#d98f06" stroke-width="2"/>',
  ),
  star: s('<path d="M12 1.8l3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.4l-6.4 3.7 1.6-7.1L1.8 9.2 9 8.4z" fill="currentColor"/>'),
  up: s('<path d="M12 5l8 11H4z" fill="currentColor"/>'),
  down: s('<path d="M12 19L4 8h16z" fill="currentColor"/>'),
  pencil: s(
    '<path d="M4 20l1.2-5L16 4.2a2 2 0 0 1 2.8 0l1 1a2 2 0 0 1 0 2.8L9 18.8z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>',
  ),
  // ilustrações coloridas, para usar grandes
  iColecao: s(
    '<path d="M36 5 21 34" stroke="#14233f" stroke-width="4" stroke-linecap="round"/><path d="M36 5l-5.4 10.4" stroke="#f0463c" stroke-width="6.4" stroke-linecap="round"/><path d="M6 32h17l2.4 3-1.6 8H11q-5 0-5-5.4z" fill="#2f8bff"/><path d="M6 32h17l2.4 3H6z" fill="#8cc4ff"/><circle cx="36" cy="37" r="7.4" fill="#fff" stroke="#14233f" stroke-width="2"/><g fill="#c3cfde"><circle cx="34" cy="35" r="1.1"/><circle cx="38" cy="35" r="1.1"/><circle cx="36" cy="38.4" r="1.1"/></g>',
    48,
  ),
  iLoja: s(
    '<path d="M8 21h32v20a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z" fill="#ffe3a6"/><path d="M26 28h9v15h-9z" fill="#a8482f"/><path d="M12 28h10v8H12z" fill="#7cc4f2"/><path d="M7 6h34l4 14H3z" fill="#f0463c"/><path d="M14 6h7l-1.4 14H9zM28 6h7l4 14H29.4z" fill="#fff"/><path d="M3 20q3.4 6 8.4 0 4 6 8.4 0 4.2 6 8.4 0 4.4 6 8.4 0 5 6 8.4 0z" fill="#b02820"/>',
    48,
  ),
  iDesafios: s(
    '<rect x="8" y="7" width="32" height="37" rx="5" fill="#a8482f"/><rect x="12" y="12" width="24" height="28" rx="2" fill="#fff"/><rect x="17" y="3" width="14" height="9" rx="3" fill="#14233f"/><path d="m15.4 20 2.2 2.2 4-4.4M15.4 28.4l2.2 2.2 4-4.4" fill="none" stroke="#1a9a57" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M25 20h7.6M25 28.4h7.6M16 36h9" stroke="#b9c6d6" stroke-width="2.8" stroke-linecap="round"/>',
    48,
  ),
  iSorte: s(
    '<ellipse cx="24" cy="33" rx="21" ry="11" fill="#2f8bff"/><ellipse cx="24" cy="33" rx="14.4" ry="7.4" fill="#fff"/><ellipse cx="24" cy="33" rx="8" ry="4" fill="#f0463c"/><path d="M24 33V6" stroke="#14233f" stroke-width="2.8" stroke-linecap="round"/><path d="M25 5.4 41 11l-16 6.4z" fill="#ffc928"/><path d="M25 11h16l-16 6.4z" fill="#e59a10"/>',
    48,
  ),
  iClassico: s(
    '<ellipse cx="21" cy="39" rx="17" ry="6" fill="#74bf3f"/><path d="M20 39V6" stroke="#8c9bb0" stroke-width="3.4" stroke-linecap="round"/><path d="M21.6 5.6 42 13l-20.4 8.6z" fill="#f0463c"/><path d="M21.6 13H42l-20.4 8.6z" fill="#c22a21"/><circle cx="33" cy="36" r="6.4" fill="#fff" stroke="#8c9bb0" stroke-width="1.8"/><path d="M33 42.4a6.4 6.4 0 0 0 6-8.6 8 8 0 0 1-10 6.8 6.4 6.4 0 0 0 4 1.8z" fill="#cfd9e6"/>',
    48,
  ),
  iCorrida: s(
    '<rect x="20" y="2" width="8" height="6" rx="2" fill="#8c9bb0"/><path d="m37.6 11.4 3 3" stroke="#8c9bb0" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="27" r="18" fill="#8c9bb0"/><circle cx="24" cy="27" r="14" fill="#fff"/><path d="M24 27V13a14 14 0 0 1 12.6 20z" fill="#ffc928"/><path d="M24 27l7.4 4" stroke="#f0463c" stroke-width="3.4" stroke-linecap="round"/><circle cx="24" cy="27" r="2.6" fill="#14233f"/>',
    48,
  ),
  iElim: s(
    '<path d="M2 24h27v9H2z" fill="#74bf3f"/><path d="M2 31h27v5H2z" fill="#a8482f"/><circle cx="9.5" cy="17.4" r="6.4" fill="#2f8bff"/><circle cx="22.6" cy="17.4" r="6.4" fill="#ffc928"/><path d="M36 10v9M41.6 13v5M30.8 8v4" stroke="#8c9bb0" stroke-width="2.6" stroke-linecap="round"/><circle cx="37" cy="32" r="8.6" fill="#f0463c"/><path d="m33.6 28.6 6.8 6.8m0-6.8-6.8 6.8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
    48,
  ),
  iDuelo: s(
    '<path d="M4 9l22 26M44 9 22 35" stroke="#8c9bb0" stroke-width="3.4" stroke-linecap="round"/><path d="m4 9 7 8.4" stroke="#2f8bff" stroke-width="6" stroke-linecap="round"/><path d="m44 9-7 8.4" stroke="#f0463c" stroke-width="6" stroke-linecap="round"/><path d="m22 32 13 3.4-1.2 7.6H25q-5 0-4.4-5z" fill="#2f8bff"/><path d="m26 32-13 3.4 1.2 7.6H23q5 0 4.4-5z" fill="#f0463c"/><circle cx="24" cy="12" r="6" fill="#fff" stroke="#8c9bb0" stroke-width="1.8"/>',
    48,
  ),
  iAmigos: s(
    '<circle cx="16" cy="17" r="9" fill="#ffc928"/><circle cx="33" cy="17" r="9" fill="#2f8bff"/><path d="M2 43q0-14 14-14t14 14z" fill="#e59a10"/><path d="M19 43q0-14 14-14t14 14z" fill="#1a63c4"/>',
    48,
  ),
  iTemporada: s(
    '<path d="M3 41c8 0 6-9 14-9s7 7 14 7 7-15 14-15" fill="none" stroke="#74bf3f" stroke-width="6" stroke-linecap="round"/><path d="m24 3 6 11.6 12.8 2-9.200 9.200 2 12.800L24 32.800 12.400 38.600l2-12.800-9.200-9.200 12.800-2z" fill="#ffc928" stroke="#14233f" stroke-width="2" stroke-linejoin="round"/><path d="m24 3 6 11.600 12.800 2L24 21z" fill="#fff3c4"/><path d="m24 32.800 11.600 5.800-2-12.800L24 21z" fill="#e59a10"/>',
    48,
  ),
  iConquistas: s(
    '<path d="M13 3h8l5 14-8 5zM35 3h-8l-5 14 8 5z" fill="#f0463c"/><path d="M27 3h8l-5 19-8-5z" fill="#b02820"/><circle cx="24" cy="31" r="14.500" fill="#d98f06"/><circle cx="24" cy="30" r="13.500" fill="#ffc928"/><path d="m24 20.600 2.900 5.900 6.500.9-4.700 4.600 1.100 6.500-5.800-3.100-5.800 3.100 1.100-6.500-4.700-4.600 6.500-.9z" fill="#fff3c4"/>',
    48,
  ),
  iPassos: s(
    '<path d="M4 44c0-9 9-7 9-14s-8-6-8-13" fill="none" stroke="#74bf3f" stroke-width="7" stroke-linecap="round" transform="translate(6 0)"/><path d="M34 42V8" stroke="#8c9bb0" stroke-width="3.400" stroke-linecap="round"/><path d="M33 7 13 13l20 7z" fill="#f0463c"/><circle cx="10" cy="41" r="5.600" fill="#fff" stroke="#8c9bb0" stroke-width="1.800"/><ellipse cx="34" cy="43" rx="9" ry="3" fill="#4f8f35"/>',
    48,
  ),
  iTreino: s(
    '<path d="M4 38q10-9 20-5t20-6v15H4z" fill="#74bf3f"/><path d="M8 34q8-22 24-13" stroke="#14233f" stroke-width="3" fill="none" stroke-dasharray="1 6" stroke-linecap="round"/><path d="M36 28V7" stroke="#14233f" stroke-width="3" stroke-linecap="round"/><path d="M35 7 22 12l13 5z" fill="#f0463c"/><circle cx="9" cy="33" r="4.6" fill="#fff" stroke="#14233f" stroke-width="1.6"/>',
    48,
  ),
};

// Cada taco tem a sua cabeça; id desconhecido usa a de bloco. Desenhadas de lado, com o cabo saindo por cima.
const CAB = {
  bloco: (a, b) =>
    `<path d="M10 84h46l8 6-4 22H22q-12 0-12-13z" fill="${a}"/><path d="M10 84h46l8 6H10z" fill="#fff" opacity=".35"/><path d="M20 101h28" stroke="${b}" stroke-width="6" stroke-linecap="round"/>`,
  raiz: (a, b) =>
    `<rect x="8" y="82" width="56" height="30" rx="7" fill="${a}"/><path d="M8 89q0-7 7-7h42q7 0 7 7z" fill="#fff" opacity=".22"/><path d="M8 96q14-6 28 0t28-1M8 104q16-5 30 0t26-1" stroke="#0003" stroke-width="2.4" fill="none"/><rect x="50" y="82" width="8" height="30" fill="${b}"/>`,
  pedalada: (a, b) =>
    `<circle cx="34" cy="96" r="17" fill="none" stroke="${b}" stroke-width="7" stroke-dasharray="6.4 4.2"/><circle cx="34" cy="96" r="14" fill="${a}"/><circle cx="34" cy="96" r="5" fill="${b}"/><path d="M34 96h28" stroke="${a}" stroke-width="8" stroke-linecap="round"/><rect x="54" y="88" width="14" height="16" rx="4" fill="${b}"/>`,
  regua: (a, b) =>
    `<rect x="2" y="90" width="70" height="20" rx="3" fill="${a}"/><path d="M2 93q0-3 3-3h64q3 0 3 3v3H2z" fill="#fff"/><path d="M10 110v-9M18 110v-6M26 110v-9M34 110v-6M42 110v-9M50 110v-6M58 110v-9M66 110v-6" stroke="${b}" stroke-width="2.4"/>`,
  trovao: (a, b) =>
    `<path d="M6 86h54l8 8-6 18H18L6 100z" fill="${a}"/><path d="M6 86h54l8 8H6z" fill="#fff" opacity=".18"/><path d="M40 80 22 98h12l-7 17 24-21H38z" fill="${b}" stroke="${a}" stroke-width="2.4" stroke-linejoin="round"/>`,
  bussola: (a, b) =>
    `<path d="M4 90h62v14q0 8-8 8H12q-8 0-8-8z" fill="${a}"/><circle cx="35" cy="96" r="18" fill="${a}"/><circle cx="35" cy="96" r="13.6" fill="${b}"/><path d="m35 85 5 11H30z" fill="#f0463c"/><path d="m35 107-5-11h10z" fill="${a}"/><circle cx="35" cy="96" r="2.4" fill="#14233f"/>`,
  coral: (a, b) =>
    `<g transform="translate(5 0)"><path d="M10 112q-4-14 6-18-2-10 7-14 8 3 6 12 5-9 17-12 6 8-4 18 9-1 14 4 6 5 4 10z" fill="${a}"/><g fill="${b}"><circle cx="20" cy="100" r="3.4"/><circle cx="31" cy="104" r="2.8"/><circle cx="24" cy="88" r="2.6"/><circle cx="43" cy="104" r="3.4"/><circle cx="41" cy="90" r="2.4"/></g></g>`,
  cometa: (a, b) =>
    `<path d="M70 82Q40 80 20 90l8 2Q18 92 2 104l14-1q-8 4-10 9 30 2 48-6z" fill="${b}"/><circle cx="50" cy="97" r="16" fill="${a}"/><circle cx="45" cy="91" r="4" fill="#fff" opacity=".45"/><circle cx="56" cy="102" r="3" fill="#0003"/>`,
  agulha: (a, b) =>
    `<path d="M0 103 50 88h14q6 0 6 6v11q0 6-6 6H50z" fill="${a}"/><path d="M0 103 50 88h14q6 0 6 6z" fill="#fff" opacity=".3"/><path d="M54 99h9" stroke="${b}" stroke-width="5" stroke-linecap="round"/>`,
  coroa: (a, b) =>
    `<path d="M8 110 4 82l15 11 14-18 14 18 15-11-4 28z" fill="${a}"/><path d="M8 110 6 97q28 8 54 0l-2 13z" fill="#0002"/><path d="M8 110h50" stroke="${b}" stroke-width="7" stroke-linecap="round"/><g fill="${b}"><circle cx="4" cy="81" r="4"/><circle cx="33" cy="74" r="4.4"/><circle cx="62" cy="81" r="4"/></g><circle cx="33" cy="98" r="4" fill="#fff"/>`,
  horizonte: (a, b) =>
    `<path d="M6 100a30 26 0 0 1 60 0z" fill="${a}"/><path d="M15 100a21 18 0 0 1 42 0z" fill="#ffc928"/><path d="M4 98h64v7q0 7-7 7H11q-7 0-7-7z" fill="${b}"/><path d="M12 105q6-4 12 0t12 0 12 0 12 0" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
};
export const clubSvg = c =>
  `<svg viewBox="0 0 106 120" aria-hidden="true"><path d="M92 8 52 88" stroke="#14233f" stroke-width="8" stroke-linecap="round" opacity=".18" transform="translate(4 3)"/><path d="M92 8 52 90" stroke="#8c9bb0" stroke-width="7" stroke-linecap="round"/><path d="M90.4 8 50.4 90" stroke="#dfe7f0" stroke-width="2.6" stroke-linecap="round"/><path d="M92 8 77 39" stroke="${c.c[1]}" stroke-width="13" stroke-linecap="round"/><path d="m88 9 8 4M84.6 16l8 4M81.2 23l8 4M77.8 30l8 4" stroke="#14233f" stroke-width="2.4" opacity=".28"/>${(CAB[c.id] || CAB[c.cab] || CAB.bloco)(c.c[0], c.c[1])}</svg>`;

const BAU = {
  madeira: {
    corpo: '<path d="M10 52h80M10 64h80M32 40v36M68 40v36" stroke="#0003" stroke-width="2.4"/>',
    tampa: '<path d="M11 24h78M30 9v26M70 9v26" stroke="#0003" stroke-width="2.4"/>',
  },
  prata: {
    corpo:
      '<g fill="#fff" opacity=".85"><circle cx="30" cy="68" r="2.6"/><circle cx="70" cy="68" r="2.6"/><circle cx="30" cy="48" r="2.6"/><circle cx="70" cy="48" r="2.6"/></g>',
    tampa:
      '<g fill="#fff" opacity=".85"><circle cx="34" cy="20" r="2.6"/><circle cx="50" cy="18" r="2.6"/><circle cx="66" cy="20" r="2.6"/></g>',
  },
  ouro: {
    corpo: '<path d="M32 74V56q18-10 36 0v18" fill="none" stroke="#fff3c4" stroke-width="3"/>',
    tampa:
      '<path d="m50 11 5 7-5 7-5-7z" fill="#f0463c" stroke="#fff3c4" stroke-width="2"/><path d="M33 28q-2-10 8-14M67 28q2-10-8-14" fill="none" stroke="#fff3c4" stroke-width="3" stroke-linecap="round"/>',
  },
  lenda: {
    corpo: '<path d="m32 48 6 9-6 9-6-9zM68 48l6 9-6 9-6-9z" fill="#5fe6d2"/>',
    tampa: '<path d="m36 12 3-11 7 5 4-8 4 8 7-5 3 11z" fill="#ffc928" stroke="#d98f06" stroke-width="2" stroke-linejoin="round"/>',
  },
};
export const chestSvg = (t, c, open) => {
  const d = BAU[t] || { corpo: '', tampa: '' };
  return `<svg viewBox="0 ${open ? -18 : -4} 100 ${open ? 102 : 88}" aria-hidden="true"><ellipse cx="50" cy="79" rx="44" ry="5" fill="#14233f" opacity=".2"/><path d="M8 38h84v34q0 7-7 7H15q-7 0-7-7z" fill="${c[1]}"/><path d="M8 38h84v29q0 6-7 6H15q-7 0-7-6z" fill="${c[0]}"/>${d.corpo}${open ? `<path d="M8 38h84v7H8z" fill="#14233f" opacity=".55"/><path d="M14 40 4 12M34 38 30 4M66 38 70 4M86 40 96 12" stroke="#ffe27a" stroke-width="5" stroke-linecap="round" opacity=".9"/><g fill="#ffc928" stroke="#d98f06" stroke-width="1.6"><circle cx="36" cy="37" r="7"/><circle cx="64" cy="37" r="7"/><circle cx="50" cy="33" r="8"/></g>` : ''}<g ${open ? 'transform="translate(0 -20) rotate(-8 50 36)"' : ''}><path d="M8 38V27Q8 6 30 6h40q22 0 22 21v11z" fill="${c[0]}"/><path d="M8 29Q8 6 30 6h40q22 0 22 23-7-15-23-15H31Q15 14 8 29z" fill="#fff" opacity=".4"/>${d.tampa}<path d="M8 32h84v7H8z" fill="${c[1]}"/></g><path d="M15 ${open ? 45 : 12}v${open ? 33 : 66}M85 ${open ? 45 : 12}v${open ? 33 : 66}" stroke="${c[1]}" stroke-width="6"/>${open ? '' : `<rect x="39" y="29" width="22" height="24" rx="5" fill="#ffe27a" stroke="${c[1]}" stroke-width="3"/><circle cx="50" cy="38.6" r="3.4" fill="${c[1]}"/><path d="M50 40v7" stroke="${c[1]}" stroke-width="3.4"/>`}</svg>`;
};
// n: 1 ouro, 2 prata, 3 bronze
export const trofeuSvg = (n = 1) => {
  const [a, b, l] = [
    ['#ffc928', '#d98f06', '#fff3c4'],
    ['#c6d2e0', '#8293aa', '#ffffff'],
    ['#dc8c52', '#a05a2c', '#ffd9bd'],
  ][n - 1];
  return `<svg viewBox="0 0 80 88" aria-hidden="true"><path d="M20 16H7q0 24 18 26M60 16h13q0 24-18 26" fill="none" stroke="${b}" stroke-width="6" stroke-linecap="round"/><path d="M17 8h46q1 40-19 46v10h-8V54Q16 48 17 8z" fill="${a}"/><path d="M52 8h11q1 40-19 46 10-14 8-46z" fill="${b}"/><path d="M24 14q0 18 7 27" stroke="${l}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="m31 32-2.4-13 7 5L40 16l4.4 8 7-5L49 32z" fill="${l}"/><path d="M28 63h24l4 9H24z" fill="${b}"/><rect x="17" y="71" width="46" height="13" rx="4" fill="#14233f"/><rect x="31" y="74.6" width="18" height="5.6" rx="2" fill="${a}"/></svg>`;
};
// Bola com coroa: a marca do jogo.
export const marcaSvg = `<svg viewBox="0 0 64 70" aria-hidden="true"><circle cx="32" cy="43" r="25" fill="#14233f"/><circle cx="32" cy="42" r="22" fill="#fff"/><path d="M32 64a22 22 0 0 0 21-28.6A24 24 0 0 1 16 57a22 22 0 0 0 16 7z" fill="#cfd9e6"/><g fill="#c3cfde"><circle cx="24" cy="38" r="2.4"/><circle cx="33" cy="36" r="2.4"/><circle cx="42" cy="38" r="2.4"/><circle cx="28" cy="46" r="2.4"/><circle cx="37" cy="46" r="2.4"/><circle cx="32" cy="54" r="2.4"/></g><path d="M14 28 9 6l13 9L31 1l9 14 13-9-4 22q-17-7-35 0z" fill="#ffc928" stroke="#14233f" stroke-width="3.4" stroke-linejoin="round"/></svg>`;
