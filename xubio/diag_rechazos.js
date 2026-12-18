// SOLO LECTURA: estado de Xubio de una línea y de su OP (números largos tapados).
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
const tapar = (x) => String(x || "").replace(/\d{4,}/g, "#");
const fISO = (f) => { const m = String(f || "").match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : String(f || "").slice(0, 10); };
(async () => {
  const v = ((await db.doc("app/st_pagosSemanales").get()).data() || {}).v || [];
  const l = v.find((x) => String(x.factura || "").replace(/\D/g, "").endsWith("1400076100"));
  if (!l) return n("no encontrada");
  if (process.env.MODO === "reintentar") {
    await db.collection("xubioEstado").doc(l.id).set({ forzar: true }, { merge: true });
    n("reintento pedido");
    await new Promise((r) => setTimeout(r, 150000));
  }
  const e = (await db.collection("xubioEstado").doc(l.id).get()).data() || {};
  n(`línea: estado ${e.estado} · ${tapar(e.mensaje).slice(0, 250)}`);
  const k = String(l.cuit || "").replace(/\D/g, "") + "_" + fISO(l.fechaPagado);
  const op = (await db.collection("xubioOP").doc(k).get()).data() || {};
  n(`OP: estado ${op.estado} · ${tapar(op.mensaje).slice(0, 300)}`);
})().catch((e) => { console.error(e); process.exit(1); });
