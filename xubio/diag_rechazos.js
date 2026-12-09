// 09/12/2026 — pedido del usuario: "producción tiene que estar como QA". Copia a Producción los documentos de app
// que pisó la pantalla atrasada (Pagos, pagos por obra, proveedores, cashflow de ingresos y datos generales) tal como
// están en QA. Antes guarda una copia de cómo estaba Producción. Facturas, OC, eCheqs y lo demás no se tocan.
// MODO=simular (no escribe) | MODO=aplicar. Los avisos muestran solo cantidades.
const zlib = require("zlib");
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const MODO = process.env.MODO || "simular";
const n = (s) => console.log("::notice::" + s);
const plano = (v) => (v instanceof admin.firestore.Timestamp ? { __timestamp__: v.toMillis() } : Array.isArray(v) ? v.map(plano) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plano(x)])) : v);
const DOCS = ["st_pagosSemanales", "st_pagosMap", "st_proveedoresMap", "st_cfIngresosValores", "state"];
(async () => {
  const prd = {}, qa = {};
  for (const id of DOCS) {
    prd[id] = await db.doc("app/" + id).get();
    qa[id] = await db.doc("qa_app/" + id).get();
    const p = prd[id].data() || {}, q = qa[id].data() || {};
    n(`${id}: Producción ${Math.round(JSON.stringify(p).length / 1024)}KB${p.v && Array.isArray(p.v) ? " " + p.v.length + " líneas" : ""} → QA ${Math.round(JSON.stringify(q).length / 1024)}KB${q.v && Array.isArray(q.v) ? " " + q.v.length + " líneas" : ""}`);
    if (!qa[id].exists) throw new Error("QA no tiene " + id);
  }
  n("modo " + MODO);
  if (MODO !== "aplicar") return;
  const copia = { colecciones: { app: {} } };
  for (const id of DOCS) copia.colecciones.app[id] = { datos: plano(prd[id].data()) };
  const b64 = zlib.gzipSync(JSON.stringify(copia)).toString("base64"), PARTE = 700000, partes = Math.ceil(b64.length / PARTE);
  const cid = "antes-de-copiar-QA-2026-12-09", ref = db.collection("respaldosManuales").doc(cid);
  for (let i = 0; i < partes; i++) await ref.collection("partes").doc(String(i)).set({ datos: b64.slice(i * PARTE, (i + 1) * PARTE) });
  await ref.set({ fecha: cid, creado: Date.now(), partes, motivo: "Copia de Producción antes de dejarla como QA (09/12)", usuario: "recuperación", formato: "respaldo" });
  n("copia guardada: " + cid);
  await db.runTransaction(async (tx) => {
    const snaps = [];
    for (const id of DOCS) snaps.push(await tx.get(db.doc("app/" + id)));
    snaps.forEach((s, i) => { if (!s.updateTime.isEqual(prd[DOCS[i]].updateTime)) throw new Error("Producción cambió recién en " + DOCS[i] + ": no se copió nada"); });
    DOCS.forEach((id) => tx.set(db.doc("app/" + id), { ...qa[id].data(), __sello: "copiaQA-0912:" + Date.now() }));
  });
  n("APLICADO: Producción quedó como QA en " + DOCS.join(", "));
})().catch((e) => { console.error(e); n("ERROR: " + e.message); process.exit(1); });
