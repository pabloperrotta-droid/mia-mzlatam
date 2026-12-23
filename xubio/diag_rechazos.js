// SOLO LECTURA: OP de las facturas 00003-00000151 y 152 (solo cantidades y si coinciden).
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
const dig = (x) => String(x || "").replace(/\D/g, "");
const fISO = (f) => { const m = String(f || "").match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : String(f || "").slice(0, 10); };
(async () => {
  const v = ((await db.doc("app/st_pagosSemanales").get()).data() || {}).v || [];
  const ls = v.filter((l) => ["300000151", "300000152"].includes(dig(l.factura).replace(/^0+/, "")));
  n(`líneas ${ls.length} · mismo CUIT ${new Set(ls.map((l) => dig(l.cuit))).size === 1 ? "sí" : "NO"} · misma fecha ${new Set(ls.map((l) => fISO(l.fechaPagado))).size === 1 ? "sí" : "NO"} · e-cheq ${ls.map((l) => +l.echeq > 0 ? "sí" : "no").join("/")} · transf ${ls.map((l) => +l.transferencia > 0 ? "sí" : "no").join("/")}`);
  const claves = [...new Set(ls.map((l) => dig(l.cuit) + "_" + fISO(l.fechaPagado)))];
  for (const k of claves) {
    const d = (await db.collection("xubioOP").doc(k).get()).data() || {};
    const tot = ls.filter((l) => dig(l.cuit) + "_" + fISO(l.fechaPagado) === k).reduce((s, l) => s + (+l.importe || 0), 0);
    n(`OP grupo: estado ${d.estado} · líneas en la OP ${(d.lineas || []).length} · facturas en la OP ${(d.facturas || []).length} · total OP ${d.total != null ? (Math.abs(d.total - tot) < 1 ? "= suma de las 2 facturas" : "≠ suma (" + Math.round((d.total / tot) * 100) + "%)") : "-"} · cheques ${(d.cheques || []).length} · modo ${d.modo || "-"}`);
    n("campos OP: " + Object.keys(d).join(","));
  }
})().catch((e) => { console.error(e); process.exit(1); });
