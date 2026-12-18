// SOLO LECTURA: estado de la reactivación de las OP (solo cantidades).
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
(async () => {
  const c = (await db.doc("xubioConfig/op").get()).data() || {};
  const ops = (await db.collection("xubioOP").get()).docs.map((d) => d.data());
  const g = {};
  ops.filter((o) => (o.actualizado || 0) > Date.now() - 6 * 3600 * 1000).forEach((o) => (g[o.estado] = (g[o.estado] || 0) + 1));
  const pd = (await db.doc("procesoXubio/pasadaDiaria").get()).data() || {};
  n(`OP config: desde ${c.desde} · activado ${c.activado ? new Date(c.activado - 3 * 3600 * 1000).toISOString().slice(0, 16) : "-"} · prueba ${(c.prueba || []).length} · OP tocadas últimas 6 h: ${JSON.stringify(g)} · pasada diaria ${pd.fecha} fin ${pd.fin ? new Date(pd.fin - 3 * 3600 * 1000).toISOString().slice(11, 16) : "-"}`);
})().catch((e) => { console.error(e); process.exit(1); });
