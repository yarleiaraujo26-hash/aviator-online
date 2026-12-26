const s = (b, v = 24) => `<svg viewBox="0 0 ${v} ${v}" aria-hidden="true">${b}</svg>`;
export const I = {
  coin: s(
    '<circle cx="12" cy="12" r="10" fill="#e09a12"/><circle cx="12" cy="11" r="9.4" fill="#ffc928"/><circle cx="12" cy="11" r="6.6" fill="none" stroke="#e09a12" stroke-width="1.6"/><path d="M11 8v7M11 8l4 1.6-4 1.8" stroke="#b8740a" stroke-width="1.7" fill="#b8740a" stroke-linejoin="round" stroke-linecap="round"/>',
  ),
  gem: s(
    '<path d="M6 4h12l4 6-10 11L2 10z" fill="#18b8a6"/><path d="M6 4l6 6 6-6zM2 10h20" fill="#7ff0dd"/><path d="M8 10l4 11 4-11z" fill="#3fdcc6"/>',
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
};
export const clubSvg = c =>
  `<svg viewBox="0 0 90 120" aria-hidden="true"><path d="M66 8L40 92" stroke="#c9d3e0" stroke-width="6" stroke-linecap="round"/><path d="M66 8L57 37" stroke="${c.c[1]}" stroke-width="11" stroke-linecap="round"/><path d="M64.5 13l3 1M62.5 20l4 1.2M60.5 27l4 1.2" stroke="#0003" stroke-width="2"/><path d="M12 88h32l6 5-3 18H20q-10 0-10-11z" fill="${c.c[0]}"/><path d="M12 88h32l6 5H11z" fill="#fff5"/><path d="M18 101h22" stroke="${c.c[1]}" stroke-width="5" stroke-linecap="round"/></svg>`;
export const chestSvg = (t, c, open) =>
  `<svg viewBox="0 0 100 84" aria-hidden="true"><rect x="10" y="36" width="80" height="42" rx="7" fill="${c[1]}"/><rect x="10" y="36" width="80" height="34" rx="7" fill="${c[0]}"/><g ${open ? 'transform="translate(0 -14) rotate(-9 12 36)"' : ''}><path d="M10 38V28Q10 8 32 8h36q22 0 22 20v10z" fill="${c[0]}"/><path d="M10 30Q10 8 32 8h36q22 0 22 22-6-13-22-13H32q-16 0-22 13z" fill="#fff6"/><path d="M10 34h80v6H10z" fill="${c[1]}"/></g><path d="M22 ${open ? 40 : 10}v66M78 ${open ? 40 : 10}v66" stroke="${c[1]}" stroke-width="6"/><rect x="40" y="30" width="20" height="22" rx="5" fill="#ffe27a" stroke="${c[1]}" stroke-width="3"/><circle cx="50" cy="39" r="3" fill="${c[1]}"/><path d="M50 40v6" stroke="${c[1]}" stroke-width="3"/></svg>`;
