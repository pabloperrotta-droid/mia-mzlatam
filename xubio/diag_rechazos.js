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
  const sub = (o, ruta) => ruta.reduce((x, k) => (x == null ? x : x[k]), o);
  const items = (x) => (Array.isArray(x) ? Object.fromEntries(x.map((it, i) => [(it && (it.id || it.nombre || it.proveedor || it.key)) || "#" + i, it])) : x || {});
  const casos = [["state", ["obras"]], ["state", ["reglasProveedoresPago"]], ["state", ["proveedoresCatalogo"]], ["state", ["registros"]], ["state", ["cambiosFinancieros"]], ["state", ["subobrasMap"]], ["state", ["costoSubobrasMap"]]];
  const pm = (await db.doc("app/st_pagosMap").get()).data() || {};
  Object.keys(pm.v || {}).forEach((k) => casos.push(["st_pagosMap", ["v", k]]));
  casos.push(["st_proveedoresMap", ["v", "SKINKO|PORTAL SALTA"]]);
  for (const [doc, ruta] of casos) {
    const cur = items(sub((await db.doc("app/" + doc).get()).data(), ruta)), qa = items(sub((await db.doc("qa_app/" + doc).get()).data(), ruta));
    if (h(cur) === h(qa)) continue;
    const vs = viejos.map(([d, g]) => [d, items(sub(g(doc) || {}, ruta[0] === "v" && !(g(doc) || {}).v ? ruta.slice(1) : ruta))]);
    let viejo = 0, nuevo = 0, falta = 0, agregado = 0;
    Object.keys({ ...cur, ...qa }).forEach((k) => {
      if (h(cur[k]) === h(qa[k])) return;
      if (cur[k] === undefined) return falta++;
      if (qa[k] === undefined) return agregado++;
      vs.some(([, v]) => h(v[k]) === h(cur[k])) ? viejo++ : nuevo++;
    });
    n(`${doc}/${ruta.join("/").slice(0, 30)}: ${Object.keys(cur).length}/${Object.keys(qa).length} · viejo ${viejo} · editado ${nuevo} · faltan ${falta} · agregados ${agregado}`);
  }
})().catch((e) => { console.error(e); process.exit(1); });
