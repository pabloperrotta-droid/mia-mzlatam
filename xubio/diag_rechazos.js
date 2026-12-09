// SOLO LECTURA. Solo cantidades, tamaños y horas.
const zlib = require("zlib");
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
const ar = (ms) => (ms ? new Date(ms - 3 * 3600 * 1000).toISOString().slice(5, 16).replace("T", " ") : "-");
function resumen(ps, pm) {
  // ps: st_pagosSemanales, pm: st_pagosMap
  const out = [];
  const forma = (o, prof = 0) => (o && typeof o === "object" ? (Array.isArray(o) ? "[" + o.length + "]" : "{" + Object.keys(o).length + "}") : typeof o);
  out.push("ps " + Object.keys(ps || {}).map((k) => k + forma(ps[k])).join(",").slice(0, 160));
  out.push("pm " + Object.keys(pm || {}).map((k) => k + forma(pm[k])).join(",").slice(0, 160));
  return out.join(" ; ");
}
async function abrir(ref) {
  const m = (await ref.get()).data();
  const partes = (await ref.collection("partes").get()).docs.sort((a, b) => +a.id - +b.id);
  const j = JSON.parse(zlib.gunzipSync(Buffer.from(partes.map((x) => x.get("datos")).join(""), "base64")).toString("utf8"));
  const app = (j.colecciones || {}).app || {};
  const g = (id) => (app[id] && (app[id].datos || app[id])) || null;
  return { creado: m.creado, ps: g("st_pagosSemanales"), pm: g("st_pagosMap") };
}
(async () => {
  const cur = { ps: (await db.doc("app/st_pagosSemanales").get()).data(), pm: (await db.doc("app/st_pagosMap").get()).data() };
  const qa = { ps: (await db.doc("qa_app/st_pagosSemanales").get()).data(), pm: (await db.doc("qa_app/st_pagosMap").get()).data() };
  n("PRD AHORA: " + resumen(cur.ps, cur.pm));
  n("QA 06:02: " + resumen(qa.ps, qa.pm));
  for (const id of ["2026-12-09_11", "2026-12-08_23", "2026-12-08_18"]) {
    try { const b = await abrir(db.collection("respaldosHorarios").doc(id)); n(`H ${id} (${ar(b.creado)}): ` + resumen(b.ps, b.pm)); } catch (e) { n("H " + id + " ERROR " + e.message); }
  }
})().catch((e) => { console.error(e); process.exit(1); });
