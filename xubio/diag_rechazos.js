// SOLO LECTURA. Imprime solo nombres de documentos, horas, tamaños y si coinciden (ningún dato del negocio).
const crypto = require("crypto");
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
const ar = (ms) => (ms ? new Date(ms - 3 * 3600 * 1000).toISOString().slice(5, 16).replace("T", " ") : "-");
const h = (o) => crypto.createHash("md5").update(JSON.stringify(o || null)).digest("hex").slice(0, 6);
(async () => {
  const prd = (await db.collection("app").get()).docs, qa = (await db.collection("qa_app").get()).docs;
  const q = Object.fromEntries(qa.map((d) => [d.id, d]));
  n("APP PRD vs QA: " + prd.sort((a, b) => b.updateTime.toMillis() - a.updateTime.toMillis()).map((d) => `${d.id} ${ar(d.updateTime.toMillis())} ${Math.round(JSON.stringify(d.data()).length / 1024)}KB ${q[d.id] ? (h(d.data()) === h(q[d.id].data()) ? "=" : "≠QA(" + Math.round(JSON.stringify(q[d.id].data()).length / 1024) + "KB " + ar(q[d.id].updateTime.toMillis()) + ")") : "noQA"}`).join(" | "));
  const c = await db.doc("qa_app/copiaDeProduccion").get();
  n("QA copiada: " + (c.exists ? ar(c.get("copiado")) : "nunca"));
  const desde = Date.now() - 30 * 3600 * 1000;
  const reg = (await db.collection("registros").where("fecha", ">=", desde).get()).docs.map((d) => d.data()).sort((a, b) => a.fecha - b.fecha);
  n(`REGISTROS 30h (${reg.length}): ` + reg.slice(-25).map((r) => ar(r.fecha) + " " + (r.rol || "") + " " + String(r.accion || r.tipo || "").slice(0, 30)).join(" | "));
  const man = (await db.collection("respaldosManuales").get()).docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.creado || 0) - (a.creado || 0));
  n("MANUALES: " + man.slice(0, 5).map((m) => m.id + " " + ar(m.creado) + " " + String(m.motivo || "").slice(0, 40)).join(" | "));
  const err = (await db.collection("erroresGuardado").where("fecha", ">=", desde).get()).docs.map((d) => d.data());
  n(`ERRORES 30h: ${err.length} ` + err.slice(-8).map((e) => ar(e.fecha) + " " + (e.ambiente || "") + " " + String(e.motivo || "").slice(0, 40)).join(" | "));
  const hs = (await db.collection("respaldosHorarios").orderBy("fecha", "desc").limit(30).get()).docs;
  n("HORARIOS: " + hs.map((d) => d.id.slice(5) + "(" + Math.round((d.get("bytesComprimido") || 0) / 1024) + "K)").join(" "));
})().catch((e) => { console.error(e); process.exit(1); });
