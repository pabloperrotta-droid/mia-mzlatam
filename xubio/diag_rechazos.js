// Recuperación de Producción del 09/12/2026 (OK del usuario: "recuperá lo seguro y lo de la duda no lo subas").
// MODO=simular (no escribe) | MODO=aplicar. Los avisos muestran solo cantidades; ningún dato sale de la base.
const zlib = require("zlib");
const crypto = require("crypto");
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const MODO = process.env.MODO || "simular";
const n = (s) => console.log("::notice::" + s);
const plano = (v) => (v instanceof admin.firestore.Timestamp ? { __timestamp__: v.toMillis() } : Array.isArray(v) ? v.map(plano) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plano(x)])) : v);
const unplano = (v) => (Array.isArray(v) ? v.map(unplano) : v && typeof v === "object" ? (Object.keys(v).length === 1 && "__timestamp__" in v ? admin.firestore.Timestamp.fromMillis(v.__timestamp__) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, unplano(x)]))) : v);
const sinPdf = (v) => (Array.isArray(v) ? v.map(sinPdf) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, /^pdf(Data|Base64)$/.test(k) ? (x ? "[pdf]" : x) : sinPdf(x)])) : typeof v === "string" && v.length > 200000 && /^data:/.test(v) ? "[archivo]" : v);
const H = (v) => crypto.createHash("md5").update(JSON.stringify(sinPdf(plano(v === undefined ? null : v)))).digest("hex");
const PH = (v) => v === "[pdf]" || v === "[archivo]";
const conId = (a) => Array.isArray(a) && a.length > 0 && a.every((x) => x && typeof x === "object" && !Array.isArray(x) && x.id != null);
const esObj = (o) => o && typeof o === "object" && !Array.isArray(o);
const idx = (a) => new Map(a.filter((x) => x && x.id != null).map((x) => [String(x.id), x]));
async function abrir(col, id) {
  const ref = db.collection(col).doc(id);
  const partes = (await ref.collection("partes").get()).docs.sort((a, b) => +a.id - +b.id);
  if (!partes.length) return null;
  const j = JSON.parse(zlib.gunzipSync(Buffer.from(partes.map((x) => x.get("datos")).join(""), "base64")).toString("utf8"));
  const app = (j.colecciones || {}).app || {};
  return (k) => { const a = app[k]; return a ? (a.datos || a) : undefined; };
}
// Completa los "[pdf]" del respaldo por hora con el valor real de la copia completa (misma línea / misma clave).
let sinRelleno = 0;
function rellenar(h, ref) {
  if (PH(h)) { if (ref !== undefined && !PH(ref)) return ref; sinRelleno++; return h; }
  if (Array.isArray(h)) {
    if (conId(h) && Array.isArray(ref)) { const m = idx(ref); return h.map((x) => rellenar(x, m.get(String(x.id)))); }
    return h.map((x, i) => rellenar(x, Array.isArray(ref) ? ref[i] : undefined));
  }
  if (esObj(h)) return Object.fromEntries(Object.entries(h).map(([k, x]) => [k, rellenar(x, esObj(ref) ? ref[k] : undefined)]));
  return h;
}
const tienePH = (v) => (PH(v) ? true : Array.isArray(v) ? v.some(tienePH) : esObj(v) ? Object.values(v).some(tienePH) : false);
const NO_TOCAR = new Set(["registros", "cambiosFinancieros", "__sello"]);
const stats = { revertidos: 0, recuperados: 0, dudosos: 0, editadosHoy: 0, nuevosHoy: 0, conPdfFaltante: 0 };
// P = Producción ahora, G = copia buena de las 11:07, Ss = versiones viejas (lo que tenía la pantalla atrasada).
function tomarG(G, P) { if (tienePH(G)) { stats.conPdfFaltante++; return P; } return G; }
function merge(P, G, Ss, prof) {
  if (H(P) === H(G)) return P;
  const enS = (v) => Ss.some((s) => s !== undefined && H(s) === H(v));
  if (P !== undefined && enS(P)) { stats.revertidos++; return tomarG(G, P); }
  if (prof < 3 && conId(P) && Array.isArray(G) && (G.length === 0 || conId(G))) {
    const gm = idx(G), sms = Ss.map((s) => (Array.isArray(s) ? idx(s) : new Map()));
    const out = P.map((p) => {
      const g = gm.get(String(p.id));
      if (!g) { stats.nuevosHoy++; return p; }
      return merge(p, g, sms.map((m) => m.get(String(p.id))), prof + 1);
    });
    const pids = new Set(P.map((p) => String(p.id)));
    G.forEach((g) => {
      if (pids.has(String(g.id))) return;
      if (sms.some((m) => m.has(String(g.id)))) stats.dudosos++;
      else if (!tienePH(g)) { stats.recuperados++; out.push(g); } else stats.conPdfFaltante++;
    });
    return out;
  }
  if (prof < 3 && esObj(P) && esObj(G)) {
    const out = {};
    Object.keys(P).forEach((k) => {
      if (NO_TOCAR.has(k) && prof === 0) { out[k] = P[k]; return; }
      if (!(k in G)) { stats.nuevosHoy++; out[k] = P[k]; return; }
      out[k] = merge(P[k], G[k], Ss.map((s) => (esObj(s) ? s[k] : undefined)), prof + 1);
    });
    Object.keys(G).forEach((k) => {
      if (k in P || (NO_TOCAR.has(k) && prof === 0)) return;
      if (Ss.some((s) => esObj(s) && k in s)) stats.dudosos++;
      else if (!tienePH(G[k])) { stats.recuperados++; out[k] = G[k]; } else stats.conPdfFaltante++;
    });
    return out;
  }
  if (Array.isArray(P) && Array.isArray(G) && P.every((x) => typeof x !== "object") && G.every((x) => typeof x !== "object")) {
    const out = [...P];
    G.forEach((g) => { if (out.includes(g)) return; if (Ss.some((s) => Array.isArray(s) && s.includes(g))) stats.dudosos++; else { stats.recuperados++; out.push(g); } });
    return out;
  }
  stats.editadosHoy++;
  return P;
}
(async () => {
  const DOCS = ["st_pagosSemanales", "st_pagosMap", "st_proveedoresMap", "st_cfIngresosValores", "state"];
  const h11 = await abrir("respaldosHorarios", "2026-12-09_11");
  const d09 = await abrir("respaldosDiarios", "2026-12-09");
  const viejos = [];
  for (const id of ["2026-12-04", "2026-12-05", "2026-12-06"]) viejos.push(await abrir("respaldosDiarios", id));
  for (const id of ["2026-12-04_09", "2026-12-04_10", "2026-12-04_11", "2026-12-04_12", "2026-12-04_15", "2026-12-04_16", "2026-12-04_17", "2026-12-04_18", "2026-12-04_19", "2026-12-05_18", "2026-12-06_18", "2026-12-07_09"]) {
    try { const v = await abrir("respaldosHorarios", id); v && viejos.push(v); } catch (e) {}
  }
  const plan = {};
  for (const id of DOCS) {
    const snap = await db.doc("app/" + id).get();
    const P = plano(snap.data());
    const qa = id === "state" ? undefined : plano((await db.doc("qa_app/" + id).get()).data());
    const G = rellenar(rellenar(h11(id), qa !== undefined ? qa : d09(id)), d09(id));
    const antes = { ...stats };
    const M = merge(P, G, viejos.map((v) => v(id)), 0);
    plan[id] = { M, updateTime: snap.updateTime };
    n(id + ": " + Object.keys(stats).filter((k) => stats[k] - antes[k]).map((k) => k + " " + (stats[k] - antes[k])).join(" · "));
  }
  n("TOTAL: " + JSON.stringify(stats) + " · pdf sin completar " + sinRelleno + " · copias viejas " + viejos.length + " · modo " + MODO);
  if (MODO !== "aplicar") return;
  const copia = { colecciones: { app: {} } };
  for (const id of DOCS) copia.colecciones.app[id] = { datos: plano((await db.doc("app/" + id).get()).data()) };
  const b64 = zlib.gzipSync(JSON.stringify(copia)).toString("base64"), PARTE = 700000, partes = Math.ceil(b64.length / PARTE);
  const cid = "antes-recuperacion-2026-12-09", ref = db.collection("respaldosManuales").doc(cid);
  for (let i = 0; i < partes; i++) await ref.collection("partes").doc(String(i)).set({ datos: b64.slice(i * PARTE, (i + 1) * PARTE) });
  await ref.set({ fecha: cid, creado: Date.now(), partes, motivo: "Copia antes de recuperar los datos pisados por una pantalla atrasada (09/12)", usuario: "recuperación", formato: "respaldo" });
  n("copia guardada: respaldosManuales/" + cid);
  await db.runTransaction(async (tx) => {
    const refs = DOCS.map((id) => db.doc("app/" + id)), snaps = [];
    for (const r of refs) snaps.push(await tx.get(r));
    snaps.forEach((s, i) => { if (!s.updateTime.isEqual(plan[DOCS[i]].updateTime)) throw new Error("Producción cambió mientras se calculaba: " + DOCS[i]); });
    DOCS.forEach((id, i) => tx.set(refs[i], { ...unplano(plan[id].M), __sello: "recuperacion-0912:" + Date.now() }));
  });
  n("APLICADO");
})().catch((e) => { console.error(e); n("ERROR: " + e.message); process.exit(1); });
