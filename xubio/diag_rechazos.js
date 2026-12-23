// 23/12/2026 (OK del usuario: "generá una nueva orden de pago para la factura que no se hizo"): pide una pasada
// (la Sección 189 arma la OP aparte) y muestra solo el estado (sin importes ni números).
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
const dig = (x) => String(x || "").replace(/\D/g, "");
const fISO = (f) => { const m = String(f || "").match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : String(f || "").slice(0, 10); };
(async () => {
  const v = ((await db.doc("app/st_pagosSemanales").get()).data() || {}).v || [];
  const l = v.find((x) => dig(x.factura).replace(/^0+/, "") === "300000151");
  const base = dig(l.cuit) + "_" + fISO(l.fechaPagado);
  await db.collection("xubioPedidos").add({ accion: "pasada", estado: "pendiente", creado: Date.now(), usuario: "OP aparte" });
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 10000));
    const d = (await db.collection("xubioOP").doc(base + "#2").get()).data();
    if (d && d.estado !== "creando") {
      const ok = d.importes && Math.abs((d.importes.retencion || 0) - Math.round(((+l.importeBruto || 0) * 0.02) * 100) / 100) < 1;
      n(`OP aparte: estado ${d.estado} · líneas ${(d.lineas || []).length} · retención = 2% del bruto de esa factura: ${ok ? "sí" : "NO"}`);
      return;
    }
  }
  n("todavía sin resultado");
})().catch((e) => { console.error(e); n("ERROR " + e.message); process.exit(1); });
