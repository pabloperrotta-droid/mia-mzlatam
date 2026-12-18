// 18/12/2026 (OK del usuario: "borralas vos de ahí, si ya sabés cuáles son"): borra en Xubio las OP de pagos SOLO con
// transferencia del 18/12 que MIA creó por error (el usuario ya las había hecho a mano). Controles por cada una
// antes de borrar: la creó MIA hoy, el pago es solo transferencia, la OP en Xubio es de esa fecha y de ese proveedor
// y no tiene cheques. Solo cantidades en los avisos.
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const { xubio, comoLista, idDe } = require("./xubio");
const n = (s) => console.log("::notice::" + s);
const fISO = (f) => { const m = String(f || "").match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : String(f || "").slice(0, 10); };
(async () => {
  const v = ((await db.doc("app/st_pagosSemanales").get()).data() || {}).v || [];
  const grupos = {};
  v.filter((l) => fISO(l.fechaPagado) === "2026-12-18").forEach((l) => { const k = String(l.cuit || "").replace(/\D/g, "") + "_2026-12-18"; (grupos[k] = grupos[k] || []).push(l); });
  const col = db.collection("xubioOP");
  const inicio = Date.UTC(2026, 11, 18, 20, 10);
  const r = { borradas: 0, saltadas: 0, errores: 0 }, motivos = [];
  for (const [k, ls] of Object.entries(grupos)) {
    if (ls.some((l) => +l.echeq > 0) || !ls.some((l) => +l.transferencia > 0)) continue; // solo transferencia
    const d = (await col.doc(k).get()).data();
    if (!d || d.estado !== "creada" || !d.opId || !(d.creada > inicio)) continue;
    try {
      const lista = () => xubio("GET", "/pagoBean?fechaDesde=2026-12-18&fechaHasta=2026-12-18").then(comoLista);
      const op = (await lista()).find((o) => String(o.transaccionid) === String(d.opId));
      if (!op) {
        // Ya no está en Xubio (Xubio contesta "Pago eliminado" en texto y la corrida anterior lo tomó como error).
        await col.doc(k).set({ estado: "anterior", mensaje: "Pagada solo con transferencia antes de activar la integración (OP a mano). La OP que MIA creó por error el 18/12 se borró de Xubio.", opBorrada: d.opNumero || null, actualizado: Date.now() }, { merge: true });
        r.borradas++; continue;
      }
      const fecha = String(op.fecha || "").slice(0, 10);
      const cheques = comoLista(op.transaccionInstrumentoDePago).some((i) => i.chequePropio || i.chequeTerceros);
      if (fecha !== "2026-12-18" || cheques || String(op.numeroRecibo || "") !== String(d.opNumero || "")) {
        r.saltadas++; motivos.push("no coincide (fecha/cheques/número)"); continue;
      }
      r.saltadas++; motivos.push("sigue en Xubio: no se volvió a borrar"); continue;
      const sigue = (await lista()).some((o) => String(o.transaccionid) === String(d.opId));
      if (sigue) { r.errores++; motivos.push("después de borrar sigue apareciendo"); continue; }
      await col.doc(k).set({ estado: "anterior", mensaje: "Pagada solo con transferencia antes de activar la integración (OP a mano). La OP que MIA creó por error el 18/12 se borró de Xubio.", opBorrada: d.opNumero || null, actualizado: Date.now() }, { merge: true });
      r.borradas++;
    } catch (e) {
      r.errores++; motivos.push(String(e.message || e).replace(/\d{4,}/g, "#").slice(0, 160));
    }
  }
  n("Resultado: " + JSON.stringify(r) + (motivos.length ? " · " + motivos.join(" | ").slice(0, 700) : ""));
})().catch((e) => { console.error(e); n("ERROR " + e.message); process.exit(1); });
