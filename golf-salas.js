// Salas online do Tacada Real. Cada jogador simula a própria bola; o servidor
// cuida de quem está na sala, sorteio dos buracos, relógio e placar.
// Quantidade de buracos por mundo, na mesma ordem de golf/src/holes.js (npm test confere).
const QTD = [10, 10, 10, 10, 10],
  CORES = 6;
const num = (v, a, b) => {
  v = Number(v);
  return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a;
};
const txt = (v, n) =>
  String(v ?? "")
    .replace(/[\u0000-\u001f<>]/g, "")
    .trim()
    .slice(0, n);

module.exports = function golf(io) {
  const ns = io.of("/golf"),
    salas = new Map();
  const novoCodigo = () => {
    let c;
    do
      c = Array.from(
        { length: 4 },
        () =>
          "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)],
      ).join("");
    while (salas.has(c));
    return c;
  };
  const resumo = (s) => ({
    code: s.code,
    mode: s.mode,
    theme: s.theme,
    host: s.host,
    playing: s.i >= 0,
    players: [...s.p.values()].map(({ id, name, skin }) => ({
      id,
      name,
      skin,
    })),
  });

  function buraco(s) {
    s.i++;
    clearTimeout(s.timer);
    if (s.i >= s.holes.length) {
      ns.to(s.code).emit("over");
      s.i = -1;
      ns.to(s.code).emit("room", resumo(s));
      return;
    }
    s.fim = new Map();
    s.t0 = Date.now() + 4400;
    ns.to(s.code).emit("hole", { i: s.i, holes: s.holes, mode: s.mode });
    prazo(s, s.mode === "rush" ? 75 : 100);
  }
  function prazo(s, seg) {
    clearTimeout(s.timer);
    s.timer = setTimeout(
      () => fechar(s),
      Math.max(0, s.t0 - Date.now()) + seg * 1000,
    );
  }
  function fechar(s) {
    if (s.i < 0 || s.fechado === s.i) return;
    s.fechado = s.i;
    clearTimeout(s.timer);
    ns.to(s.code).emit("close", { fim: [...s.fim.values()] });
    s.timer = setTimeout(() => buraco(s), 6500);
  }
  const checa = (s) => {
    if (
      s.i >= 0 &&
      s.fechado !== s.i &&
      [...s.p.keys()].every((id) => s.fim.has(id))
    ) {
      clearTimeout(s.timer);
      s.timer = setTimeout(() => fechar(s), 1500);
    }
  };

  ns.on("connection", (k) => {
    let s = null;
    const eu = (d) => ({
      id: k.id,
      name: txt(d?.name, 14) || "Jogador",
      skin: txt(d?.skin, 16),
    });
    const entra = (sala, d) => {
      s = sala;
      s.p.set(k.id, eu(d));
      k.join(s.code);
      ns.to(s.code).emit("room", resumo(s));
    };
    k.on("create", (d, cb) => {
      if (typeof cb !== "function" || s) return;
      const r = {
        code: novoCodigo(),
        mode: d?.mode === "rush" ? "rush" : "classic",
        theme: Math.floor(num(d?.theme, -1, 4)),
        host: k.id,
        p: new Map(),
        i: -1,
        fechado: -1,
      };
      salas.set(r.code, r);
      entra(r, d);
      cb(resumo(r));
    });
    k.on("join", (d, cb) => {
      if (typeof cb !== "function" || s) return;
      const r = salas.get(txt(d?.code, 4).toUpperCase());
      if (!r) return cb({ err: "Sala não encontrada" });
      if (r.p.size >= CORES) return cb({ err: "A sala está cheia" });
      if (r.i >= 0) return cb({ err: "A partida já começou" });
      entra(r, d);
      cb(resumo(r));
    });
    k.on("start", () => {
      if (!s || s.host !== k.id || s.i >= 0) return;
      const soma = QTD.slice(0, Math.max(0, s.theme)).reduce(
          (a, b) => a + b,
          0,
        ),
        pool = Array.from(
          {
            length: s.theme < 0 ? QTD.reduce((a, b) => a + b, 0) : QTD[s.theme],
          },
          (_, i) => i + soma,
        );
      s.holes = [];
      for (let i = 0; i < 3; i++)
        s.holes.push(
          pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
        );
      s.fechado = -1;
      buraco(s);
    });
    k.on("pos", (d) => {
      if (s && s.i >= 0 && Array.isArray(d) && d.length === 6)
        k.volatile
          .to(s.code)
          .emit("pos", { id: k.id, d: d.map((v) => num(v, -500, 500)) });
    });
    k.on("shot", (d) => {
      if (s)
        k.to(s.code).emit("shot", {
          id: k.id,
          n: Math.floor(num(d?.n, 0, 99)),
        });
    });
    k.on("done", (d) => {
      if (!s || s.i < 0 || s.fechado === s.i || s.fim.has(k.id)) return;
      const f = {
        id: k.id,
        strokes: Math.floor(num(d?.strokes, 1, 99)),
        t: num(d?.t, 0, 200),
        gaveUp: !!d?.gaveUp,
      };
      const primeiro = !f.gaveUp && ![...s.fim.values()].some((x) => !x.gaveUp);
      s.fim.set(k.id, f);
      ns.to(s.code).emit("done", f);
      if (primeiro) {
        const cap = s.mode === "rush" ? 35 : 45,
          total = s.mode === "rush" ? 75 : 100,
          resta = total - (Date.now() - s.t0) / 1000;
        if (resta > cap) {
          clearTimeout(s.timer);
          s.timer = setTimeout(() => fechar(s), cap * 1000);
        }
      }
      checa(s);
    });
    k.on("say", (d) => {
      if (s)
        ns.to(s.code).emit("say", { id: k.id, n: Math.floor(num(d?.n, 0, 5)) });
    });
    k.on("disconnect", () => {
      if (!s) return;
      s.p.delete(k.id);
      if (!s.p.size) {
        clearTimeout(s.timer);
        salas.delete(s.code);
        return;
      }
      if (s.host === k.id) s.host = s.p.keys().next().value;
      ns.to(s.code).emit("left", { id: k.id });
      ns.to(s.code).emit("room", resumo(s));
      if (s.i >= 0) checa(s);
    });
  });
};
module.exports.QTD = QTD;
