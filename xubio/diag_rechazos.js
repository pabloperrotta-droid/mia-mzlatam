// SOLO LECTURA: chequeo general (solo cantidades y horas).
const zlib = require("zlib");
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
const ar = (ms) => (ms ? new Date(ms - 3 * 3600 * 1000).toISOString().slice(5, 16).replace("T", " ") : "-");
async function abrir(d) {
  const m = d.data();
  try {
    const ps = (await d.ref.collection("partes").get()).docs.sort((a, b) => +a.id - +b.id);
    const j = JSON.parse(zlib.gunzipSync(Buffer.from(ps.map((x) => x.get("datos")).join(""), "base64")).toString("utf8"));
    return `${d.id.slice(5)}(${ar(m.creado).slice(6)}) ok fc${Object.keys((j.colecciones || {}).facturas || {}).length}`;
  } catch (e) { return d.id + " ERROR"; }
}
(async () => {
  try { await db.doc("qa_app/pruebaCuota").set({ t: Date.now() }); await db.doc("qa_app/pruebaCuota").get(); n("BASE: lee y guarda OK"); } catch (e) { n("BASE: " + e.message); }
  const dia = (await db.collection("respaldosDiarios").orderBy("fecha", "desc").limit(3).get()).docs;
  const hs = (await db.collection("respaldosHorarios").orderBy("fecha", "desc").limit(4).get()).docs;
  n("RESPALDOS diarios: " + (await Promise.all(dia.map(abrir))).join(" | ") + " · por hora: " + (await Promise.all(hs.map(abrir))).join(" | "));
  const c = await db.doc("qa_app/copiaDeProduccion").get();
  const out = [];
  for (const col of ["facturas", "pdfsOC", "echeqs"]) out.push(`${col} ${(await db.collection(col).count().get()).data().count}/${(await db.collection("qa_" + col).count().get()).data().count}`);
  n(`QA copiada ${c.exists ? ar(c.get("copiado")) : "nunca"} · PRD/QA ${out.join(" · ")}`);
  const pd = (await db.doc("procesoXubio/pasadaDiaria").get()).data() || {};
  n(`XUBIO pasada diaria ${pd.fecha} inicio ${ar(pd.inicio).slice(6)} fin ${ar(pd.fin).slice(6)}`);
  const est = (await db.collection("xubioEstado").get()).docs.map((d) => d.data());
  const g = {}; est.filter((e) => (e.intento || 0) > Date.now() - 24 * 3600 * 1000).forEach((e) => (g[e.estado] = (g[e.estado] || 0) + 1));
  n("XUBIO líneas tocadas 24h: " + JSON.stringify(g));
  const ops = (await db.collection("xubioOP").get()).docs.map((d) => d.data());
  const go = {}; ops.filter((o) => (o.actualizado || 0) > Date.now() - 24 * 3600 * 1000).forEach((o) => (go[o.estado] = (go[o.estado] || 0) + 1));
  n("OP tocadas 24h: " + JSON.stringify(go));
  const err = (await db.collection("erroresGuardado").where("fecha", ">=", Date.now() - 24 * 3600 * 1000).get()).size;
  const ped = (await db.collection("xubioPedidos").where("estado", "in", ["pendiente", "procesando"]).get()).size;
  n(`ERRORES de guardado 24h: ${err} · pedidos Xubio pendientes: ${ped}`);
})().catch((e) => { console.error(e); n("ERROR " + e.message); process.exit(1); });
