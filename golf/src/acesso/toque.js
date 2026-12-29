// Tela de toque: dois dedos na pista aproximam e afastam, e a página nunca rola nem dá zoom.
// Um dedo continua com controle.js: na bola puxa a tacada, fora dela gira a câmera.
export function toque(cv, ctl, ativo) {
  const dedos = new Map();
  let pinca = null; // distância entre os dedos; fica até o último sair, para o dedo que sobra não girar a câmera
  const abre = () => {
    const [a, b] = [...dedos.values()];
    return Math.max(24, Math.hypot(a.x - b.x, a.y - b.y));
  };
  const ouve = (n, f) =>
    cv.addEventListener(
      n,
      e => {
        if (e.pointerType !== 'touch') return;
        f(e);
      },
      true,
    );
  ouve('pointerdown', e => {
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    // com a tacada já puxada, o segundo dedo gira a câmera em vez de estragar a mira
    if (dedos.size === 2 && !pinca && ativo() && !(ctl.aim?.saiu && ctl.aim.pw > 0.03)) {
      ctl.cancela();
      ctl.giro = null;
      pinca = { d: abre() };
    }
    if (pinca) e.stopImmediatePropagation();
  });
  ouve('pointermove', e => {
    const q = dedos.get(e.pointerId);
    if (q) {
      q.x = e.clientX;
      q.y = e.clientY;
    }
    if (!pinca) return;
    e.stopImmediatePropagation();
    if (dedos.size < 2) return;
    const d = abre();
    ctl.cam.aproxima(pinca.d / d);
    pinca.d = d;
  });
  const sai = e => {
    dedos.delete(e.pointerId);
    if (!pinca) return;
    e.stopImmediatePropagation();
    ctl.pos.delete(e.pointerId);
    if (dedos.size) pinca.d = dedos.size > 1 ? abre() : pinca.d;
    else pinca = null;
  };
  ouve('pointerup', sai);
  ouve('pointercancel', sai);
  // Safari ignora touch-action para a pinça; segurar o dedo não abre menu de contexto
  for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
  document.addEventListener(
    'contextmenu',
    e => document.documentElement.dataset.entrada === 'toque' && e.target.type !== 'text' && e.preventDefault(),
  );
}
