// SOLO LECTURA: estado de Xubio de una línea (por CUIT y número de factura), sin datos del negocio en el aviso.
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
const dig = (x) => String(x || "").replace(/\D/g, "");
(async () => {
  const v = ((await db.doc("app/st_pagosSemanales").get()).data() || {}).v || [];
  const ls = v.filter((l) => dig(l.cuit) === "20332214153" && dig(l.factura).replace(/^0+/, "").endsWith("200000026".replace(/^0+/, "")));
  n("líneas: " + ls.length);
  for (const l of ls) {
    const e = (await db.collection("xubioEstado").doc(l.id).get()).data() || {};
    n(`estado ${e.estado || "-"} · ${String(e.mensaje || e.error || "").replace(/\d{4,}/g, "#").slice(0, 120)} · fechaPagado ${String(l.fechaPagado || "-")} (MIA) · centro elegido ${l.xubioCentro || l.centroXubio ? "sí" : "no"} · pagado ${l.pagado ? "sí" : "no"}`);
  }
  const op = (await db.doc("xubioConfig/op").get()).data() || {};
  n("config OP: desde " + (op.desde || "-") + " activado " + (op.activado ? new Date(op.activado).toISOString().slice(0, 10) : "-"));
  const ch = (await db.collection("echeqs").where("cuit", "==", "20332214153").get()).docs.map((d) => d.data());
  n("echeqs de ese CUIT: " + ch.length + " · emisión " + [...new Set(ch.map((c) => c.fechaEmision))].slice(-5).join(",") + " · asignados " + ch.filter((c) => c.asignadoA).length);
})().catch((e) => { console.error(e); process.exit(1); });
