// 17/12/2026 — pedido del usuario: "las obras que no tienen el proveedor MZ LATAM y no están finalizadas, cargarles
// el proveedor MZ LATAM con el costo inicial menos los proveedores" (Sección 185). Entrada: "qa:simular",
// "qa:aplicar", "prd:simular" o "prd:aplicar". Avisos: solo cantidades.
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const [AMB, MODO] = String(process.env.MODO || "qa:simular").split(":");
const P = AMB === "prd" ? "" : "qa_";
const n = (s) => console.log("::notice::" + s);
const norm = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
(async () => {
  const st = (await db.doc(P + "app/state").get()).data() || {};
  const obras = st.obras || [];
  const pmRef = db.doc(P + "app/st_proveedoresMap");
  const pagos = ((await db.doc(P + "app/st_pagosMap").get()).data() || {}).v || {};
  let agregar = 0, yaTienen = 0, finalizadas = 0, wu = 0, sinCosto = 0;
  const plan = {};
  const snap0 = await pmRef.get();
  const pm = (snap0.data() || {}).v || {};
  obras.forEach((e) => {
    if (e.cliente === "WU") return wu++;
    if (e.status === "FINALIZADA") return finalizadas++;
    const k = e.cliente + "|" + e.obra, lista = pm[k] || [];
    if (lista.some((p) => norm(p.proveedor) === "mz latam")) return yaTienen++;
    const ci = Number(e.costoInicial) || 0;
    if (!(ci > 0)) return sinCosto++;
    const pg = pagos[k] || [];
    const orig = lista.reduce((z, p) => z + (Number(p.presupuestoOriginal != null ? p.presupuestoOriginal : p.presupuesto) || 0), 0);
    const real = lista.reduce((z, p) => z + Math.max(Number(p.presupuesto) || 0, pg.filter((x) => x.proveedor === p.proveedor).reduce((a, x) => a + (x.monto || 0), 0)), 0);
    plan[k] = { proveedor: "MZ LATAM", presupuestoOriginal: Math.max(ci - orig, 0), presupuesto: Math.max(ci - real, 0), tc: e.tc || 0 };
    agregar++;
  });
  n(`${AMB}: obras ${obras.length} · agregar MZ LATAM ${agregar} · ya lo tienen ${yaTienen} · finalizadas ${finalizadas} · WU ${wu} · sin costo inicial ${sinCosto} · modo ${MODO}`);
  if (MODO !== "aplicar" || !agregar) return;
  await db.runTransaction(async (tx) => {
    const s = await tx.get(pmRef);
    if (!s.updateTime.isEqual(snap0.updateTime)) throw new Error("Proveedores cambió recién: no se hizo nada");
    const v = { ...((s.data() || {}).v || {}) };
    Object.entries(plan).forEach(([k, row]) => (v[k] = [...(v[k] || []), row]));
    tx.set(pmRef, { ...(s.data() || {}), v, __sello: "mzlatam-1712:" + Date.now() });
  });
  n("APLICADO: " + agregar + " obras con MZ LATAM");
})().catch((e) => { console.error(e); n("ERROR: " + e.message); process.exit(1); });
