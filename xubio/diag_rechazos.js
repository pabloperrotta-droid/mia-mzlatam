// 18/12/2026 (OK del usuario: "la de transferencias ya se habían hecho en Xubio, manualmente"): los pagos del 18/12
// SOLO con transferencia quedan como "anterior" (OP hecha a mano), salvo los que MIA ya haya creado. Solo cantidades.
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
const fISO = (f) => { const m = String(f || "").match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : String(f || "").slice(0, 10); };
const HECHA = new Set(["creada", "existente"]);
(async () => {
  const v = ((await db.doc("app/st_pagosSemanales").get()).data() || {}).v || [];
  const grupos = {};
  v.filter((l) => fISO(l.fechaPagado) === "2026-12-18").forEach((l) => { const k = String(l.cuit || "").replace(/\D/g, "") + "_2026-12-18"; (grupos[k] = grupos[k] || []).push(l); });
  const col = db.collection("xubioOP");
  const ops = Object.fromEntries((await col.get()).docs.filter((d) => d.id.endsWith("_2026-12-18")).map((d) => [d.id, d.data()]));
  let marcadas = 0, yaCreadasTransf = 0;
  const g = {};
  for (const [k, ls] of Object.entries(grupos)) {
    const tipo = ls.some((l) => +l.echeq > 0) ? "echeq" : ls.some((l) => +l.transferencia > 0) ? "solo_transf" : "sin_op";
    const e = (ops[k] || {}).estado || "sin_doc";
    if (tipo === "solo_transf") {
      if (HECHA.has(e)) yaCreadasTransf++;
      else if (process.env.MODO === "aplicar") {
        await col.doc(k).set({ estado: "anterior", mensaje: "Pagada solo con transferencia antes de activar la integración: la OP se hizo a mano.", lineas: ls.map((l) => l.id), actualizado: Date.now() });
        marcadas++;
      }
    }
    g[tipo + ":" + e] = (g[tipo + ":" + e] || 0) + 1;
  }
  n(`antes: ${JSON.stringify(g)} · solo transferencia marcadas "anterior": ${marcadas} · solo transferencia que MIA ya había creado: ${yaCreadasTransf}`);
  if (process.env.MODO === "aplicar") {
    await db.collection("xubioPedidos").add({ accion: "pasada", estado: "pendiente", creado: Date.now(), usuario: "OP e-cheq del 18/12" });
    n("pasada pedida (seguirá con las de e-cheq al arrancar el proceso)");
  }
})().catch((e) => { console.error(e); n("ERROR " + e.message); process.exit(1); });
