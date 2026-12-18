// 18/12/2026 — el usuario marcó como pagados los pagos del 18/12 después de pedir activar las OP, pero la activación
// corrió recién con su primer "Mandar a Xubio ahora" (17:14) y los tomó como "anterior". Se quitan esas marcas
// (solo fecha de pago 18/12 y estado "anterior") y se pide una pasada: MIA crea esas OP (con sus controles de
// duplicado). Después muestra cuántas quedaron en cada estado.
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
(async () => {
  if (process.env.MODO === "habilitar") {
    const docs = (await db.collection("xubioOP").get()).docs.filter((d) => d.id.endsWith("_2026-12-18") && d.get("estado") === "anterior");
    for (const d of docs) await d.ref.delete();
    await db.collection("xubioPedidos").add({ accion: "pasada", estado: "pendiente", creado: Date.now(), usuario: "OP del 18/12" });
    n("habilitadas " + docs.length + " · pasada pedida");
  }
  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setTimeout(r, 15000));
    const ops = (await db.collection("xubioOP").get()).docs.filter((d) => d.id.endsWith("_2026-12-18")).map((d) => d.data());
    const g = {};
    ops.forEach((o) => (g[o.estado] = (g[o.estado] || 0) + 1));
    const pend = (await db.collection("xubioPedidos").where("estado", "in", ["pendiente", "procesando"]).get()).size;
    if (!pend && !g.creando && i > 2) {
      n("OP del 18/12: " + JSON.stringify(g));
      const errs = {};
      ops.filter((o) => !["creada", "existente", "anterior"].includes(o.estado)).forEach((o) => { const k = String(o.mensaje || "").replace(/\d{3,}/g, "#").replace(/"[^"]*"/g, '"…"').slice(0, 90); errs[k] = (errs[k] || 0) + 1; });
      n("motivos: " + JSON.stringify(errs).slice(0, 900));
      return;
    }
  }
  n("todavía procesando");
})().catch((e) => { console.error(e); n("ERROR " + e.message); process.exit(1); });
