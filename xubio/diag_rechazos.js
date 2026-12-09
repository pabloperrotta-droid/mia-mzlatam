// SOLO LECTURA. Solo cantidades y horas.
const zlib = require("zlib");
const crypto = require("crypto");
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
const ar = (ms) => (ms ? new Date(ms - 3 * 3600 * 1000).toISOString().slice(5, 16).replace("T", " ") : "-");
const h = (o) => crypto.createHash("md5").update(JSON.stringify(o)).digest("hex");
async function abrir(ref) {
  const m = (await ref.get()).data();
  const partes = (await ref.collection("partes").get()).docs.sort((a, b) => +a.id - +b.id);
  const j = JSON.parse(zlib.gunzipSync(Buffer.from(partes.map((x) => x.get("datos")).join(""), "base64")).toString("utf8"));
  const a = ((j.colecciones || {}).app || {}).st_pagosSemanales;
  return { creado: m.creado, v: ((a && (a.datos || a)) || {}).v || [] };
}
(async () => {
  const cur = ((await db.doc("app/st_pagosSemanales").get()).data() || {}).v || [];
  const ids = new Set(cur.map((l) => l.id)), hc = new Map(cur.map((l) => [l.id, h(l)]));
  n(`PRD ahora: ${cur.length} líneas · sello ${String(((await db.doc("app/st_pagosSemanales").get()).data() || {}).__sello || "").slice(0, 40)}`);
  const hs = (await db.collection("respaldosHorarios").orderBy("fecha", "desc").limit(30).get()).docs;
  const out = [];
  for (const d of hs) {
    try {
      const b = await abrir(d.ref);
      const bi = new Set(b.v.map((l) => l.id));
      const faltan = b.v.filter((l) => !ids.has(l.id)).length, sobran = cur.filter((l) => !bi.has(l.id)).length;
      const iguales = b.v.filter((l) => hc.get(l.id) === h(l)).length;
      out.push(`${d.id.slice(5)}: ${b.v.length} (faltan hoy ${faltan}, de más ${sobran}, idénticas ${iguales})`);
    } catch (e) { out.push(d.id + " ERR"); }
  }
  for (let i = 0; i < out.length; i += 8) n("H " + out.slice(i, i + 8).join(" | "));
  const ds = (await db.collection("respaldosDiarios").orderBy("fecha", "desc").limit(8).get()).docs;
  const o2 = [];
  for (const d of ds) { try { const b = await abrir(d.ref); const bi = new Set(b.v.map((l) => l.id)); o2.push(`${d.id.slice(5)}(${ar(b.creado)}): ${b.v.length} faltan ${b.v.filter((l) => !ids.has(l.id)).length} de más ${cur.filter((l) => !bi.has(l.id)).length} idénticas ${b.v.filter((l) => hc.get(l.id) === h(l)).length}`); } catch (e) { o2.push(d.id + " ERR"); } }
  n("D " + o2.join(" | "));
})().catch((e) => { console.error(e); process.exit(1); });
