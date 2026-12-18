// SOLO LECTURA: OP del 18/12 por tipo de pago y estado (solo cantidades).
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
const fISO = (f) => { const m = String(f || "").match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : String(f || "").slice(0, 10); };
(async () => {
  const v = ((await db.doc("app/st_pagosSemanales").get()).data() || {}).v || [];
  const grupos = {};
  v.filter((l) => fISO(l.fechaPagado) === "2026-12-18").forEach((l) => { const k = String(l.cuit || "").replace(/\D/g, "") + "_2026-12-18"; (grupos[k] = grupos[k] || []).push(l); });
  const ops = Object.fromEntries((await db.collection("xubioOP").get()).docs.filter((d) => d.id.endsWith("_2026-12-18")).map((d) => [d.id, d.data()]));
  const g = {};
  Object.entries(grupos).forEach(([k, ls]) => {
    const tipo = ls.some((l) => +l.echeq > 0) ? "echeq" : ls.some((l) => +l.transferencia > 0) ? "solo_transf" : "sin_op";
    const e = (ops[k] || {}).estado || "sin_doc";
    g[tipo + ":" + e] = (g[tipo + ":" + e] || 0) + 1;
  });
  const pend = (await db.collection("xubioPedidos").where("estado", "in", ["pendiente", "procesando"]).get()).size;
  n("OP 18/12 " + JSON.stringify(g) + " · pedidos pendientes " + pend);
})().catch((e) => { console.error(e); process.exit(1); });
