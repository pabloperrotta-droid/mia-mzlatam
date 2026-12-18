// SOLO LECTURA: qué pasó con las OP en la activación (cantidades por fecha de pago y estado).
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
(async () => {
  const c = (await db.doc("xubioConfig/op").get()).data() || {};
  const ops = (await db.collection("xubioOP").get()).docs.map((d) => ({ id: d.id, ...d.data() }));
  const rec = ops.filter((o) => (o.actualizado || 0) > Date.now() - 3 * 3600 * 1000);
  const g = {};
  rec.forEach((o) => { const k = o.id.split("_")[1] + " " + o.estado; g[k] = (g[k] || 0) + 1; });
  n(`config desde ${c.desde} activado ${c.activado ? new Date(c.activado - 3 * 3600 * 1000).toISOString().slice(0, 16) : "-"} · OP tocadas 3h: ${JSON.stringify(g)}`);
  const ped = (await db.collection("xubioPedidos").where("creado", ">=", Date.now() - 3 * 3600 * 1000).get()).docs.map((d) => d.data());
  n("pedidos 3h: " + ped.map((p) => new Date(p.creado - 3 * 3600 * 1000).toISOString().slice(11, 16) + " " + p.accion + " " + p.estado).join(" | "));
})().catch((e) => { console.error(e); process.exit(1); });
