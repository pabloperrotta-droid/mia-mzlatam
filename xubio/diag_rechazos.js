// SOLO LECTURA. Solo cantidades.
const zlib = require("zlib");
const crypto = require("crypto");
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
const h = (o) => crypto.createHash("md5").update(JSON.stringify(o === undefined ? null : o)).digest("hex");
async function abrir(col, id) {
  const ref = db.collection(col).doc(id);
  const partes = (await ref.collection("partes").get()).docs.sort((a, b) => +a.id - +b.id);
  const j = JSON.parse(zlib.gunzipSync(Buffer.from(partes.map((x) => x.get("datos")).join(""), "base64")).toString("utf8"));
  const app = (j.colecciones || {}).app || {};
  return (k) => { const a = app[k]; return a ? (a.datos || a) : null; };
}
(async () => {
  const viejos = [];
  for (const d of ["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08"]) viejos.push([d, await abrir("respaldosDiarios", d)]);
  const curPS = ((await db.doc("app/st_pagosSemanales").get()).data() || {}).v || [];
  const qaPS = ((await db.doc("qa_app/st_pagosSemanales").get()).data() || {}).v || [];
  const qmap = new Map(qaPS.map((l) => [l.id, l]));
  const vmaps = viejos.map(([d, g]) => [d, new Map(((g("st_pagosSemanales") || {}).v || []).map((l) => [l.id, h(l)]))]);
  let igual = 0, viejo = 0, nuevo = 0; const deDia = {};
  curPS.forEach((l) => {
    const q = qmap.get(l.id); if (!q) return;
    if (h(q) === h(l)) return igual++;
    const hl = h(l); const m = vmaps.find(([, mp]) => mp.get(l.id) === hl);
    if (m) { viejo++; deDia[m[0]] = (deDia[m[0]] || 0) + 1; } else nuevo++;
  });
  const nuevas = curPS.filter((l) => !qmap.has(l.id)).length;
  const borradas = qaPS.filter((l) => !curPS.some((x) => x.id === l.id));
  const borradasViejas = borradas.filter((l) => !vmaps[0][1].has(l.id)).length;
  n(`PAGOS: comunes iguales a QA06 ${igual} · distintas: versión vieja ${viejo} ${JSON.stringify(deDia)} / versión nueva (editada hoy) ${nuevo} · líneas nuevas ${nuevas} · faltan ${borradas.length} (creadas después del 04/12: ${borradasViejas})`);
  for (const id of ["state", "st_pagosMap", "st_proveedoresMap", "st_cfIngresosValores"]) {
    const cur = (await db.doc("app/" + id).get()).data() || {}, qa = (await db.doc("qa_app/" + id).get()).data() || {};
    const A = cur.v !== undefined ? cur.v : cur, B = qa.v !== undefined ? qa.v : qa;
    const out = [];
    Object.keys({ ...A, ...B }).filter((k) => k !== "__sello" && h(A[k]) !== h(B[k])).forEach((k) => {
      const m = viejos.find(([, g]) => { const o = g(id) || {}; const O = o.v !== undefined ? o.v : o; return h(O[k]) === h(A[k]); });
      out.push(k.slice(0, 22) + "→" + (m ? "viejo " + m[0].slice(5) : "nuevo"));
    });
    n(id + ": " + out.slice(0, 30).join(", "));
  }
})().catch((e) => { console.error(e); process.exit(1); });
