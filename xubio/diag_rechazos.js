// SOLO LECTURA. Solo cantidades y horas.
const zlib = require("zlib");
const crypto = require("crypto");
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
const ar = (ms) => (ms ? new Date(ms - 3 * 3600 * 1000).toISOString().slice(5, 16).replace("T", " ") : "-");
const h = (o) => crypto.createHash("md5").update(JSON.stringify(o === undefined ? null : o)).digest("hex");
async function abrir(ref) {
  const partes = (await ref.collection("partes").get()).docs.sort((a, b) => +a.id - +b.id);
  const j = JSON.parse(zlib.gunzipSync(Buffer.from(partes.map((x) => x.get("datos")).join(""), "base64")).toString("utf8"));
  const app = (j.colecciones || {}).app || {};
  return (id) => { const a = app[id]; return a ? (a.datos || a) : null; };
}
function comp(a, b) {
  // a, b: objetos; cuenta claves de primer nivel (y dentro de "v" si es objeto) distintas
  const A = a && a.v !== undefined ? a.v : a, B = b && b.v !== undefined ? b.v : b;
  if (Array.isArray(A) || Array.isArray(B)) return `lista ${(A || []).length}/${(B || []).length}`;
  const ks = new Set([...Object.keys(A || {}), ...Object.keys(B || {})].filter((k) => k !== "__sello"));
  let dif = 0, soloA = 0, soloB = 0; const difk = [];
  ks.forEach((k) => { const x = (A || {})[k], y = (B || {})[k]; if (x === undefined) soloB++; else if (y === undefined) soloA++; else if (h(x) !== h(y)) { dif++; difk.push(k); } });
  return `claves ${Object.keys(A || {}).length}/${Object.keys(B || {}).length} distintas ${dif} solo-ahora ${soloA} solo-antes ${soloB}`;
}
(async () => {
  const h11 = await abrir(db.collection("respaldosHorarios").doc("2026-12-09_11"));
  const d09 = await abrir(db.collection("respaldosDiarios").doc("2026-12-09"));
  for (const id of ["state", "st_pagosMap", "st_proveedoresMap", "st_cfIngresosValores", "st_pagosSemanales"]) {
    const cur = (await db.doc("app/" + id).get()).data();
    const qa = (await db.doc("qa_app/" + id).get()).data();
    n(`${id}: ahora vs 11:07 → ${comp(cur, h11(id))} || ahora vs QA06 → ${comp(cur, qa)} || 11:07 vs diario02:42 → ${comp(h11(id), d09(id))}`);
  }
  const st = (await db.doc("app/state").get()).data() || {}, st11 = h11("state") || {};
  const dk = Object.keys({ ...st, ...st11 }).filter((k) => k !== "__sello" && h(st[k]) !== h(st11[k]));
  n("state claves distintas vs 11:07: " + dk.join(", "));
  const err = (await db.collection("erroresGuardado").where("fecha", ">=", Date.now() - 6 * 3600 * 1000).get()).docs.map((d) => d.data());
  n("ERRORES: " + err.map((e) => ar(e.fecha) + " rol " + (e.rol || "?") + " pantalla " + String(e.pantalla || e.miPantalla || "").slice(0, 12) + " campos " + Object.keys(e).join("/")).join(" | "));
})().catch((e) => { console.error(e); process.exit(1); });
