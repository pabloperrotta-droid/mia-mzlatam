// Copia (no borra) comentarios y tildes de pagado del Cashflow que quedaron con el nombre viejo de una obra
// renombrada (cliente con "SHANG", centro de costo viejo "UNICENTER") al nombre nuevo. OK del usuario 28/12.
// Antes guarda un respaldo de app/state en respaldosManuales. Solo imprime cantidades.
const zlib = require("zlib");
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
const vacio = (v) => v == null || v === "" || (typeof v === "string" && !v.trim());
function claveNueva(k, e, m) {
  const pref = [["pf|" + e + "|", "pf|" + m + "|"], ["cc|" + e + "::subCosto::", "cc|" + m + "::subCosto::"], ["cc|" + e + "|", "cc|" + m + "|"], [e + "::subCosto::", m + "::subCosto::"], [e + "|", m + "|"]];
  if (k === e) return m;
  for (const [a, b] of pref) if (k.startsWith(a)) return b + k.slice(a.length);
  return null;
}
(async () => {
  const ref = db.doc("app/state");
  const st = (await ref.get()).data() || {};
  const obras = st.obras || [];
  const nuevas = obras.filter((o) => /SHANG/i.test(o.cliente || "") && /UNICENTER/i.test(o.obra || ""));
  if (nuevas.length !== 1) return n("obras candidatas: " + nuevas.length + " (se esperaba 1) - no se hizo nada");
  const cli = nuevas[0].cliente, e = cli + "|UNICENTER", m = cli + "|" + nuevas[0].obra;
  if (e === m) return n("el nombre nuevo es igual al viejo - no se hizo nada");
  if (obras.some((o) => o.cliente + "|" + o.obra === e)) return n("todavía existe una obra con el nombre viejo - no se hizo nada");
  const b64 = zlib.gzipSync(Buffer.from(JSON.stringify(st), "utf8")).toString("base64");
  const bref = db.collection("respaldosManuales").doc("antes-de-mover-comentarios-renombre-2026-12-28");
  const P = 900000, partes = Math.max(1, Math.ceil(b64.length / P));
  for (let i = 0; i < partes; i++) await bref.collection("partes").doc(String(i)).set({ datos: b64.slice(i * P, (i + 1) * P) });
  await bref.set({ fecha: "2026-12-28", creado: Date.now(), partes, nota: "app/state antes de copiar comentarios de obra renombrada" });
  const res = await db.runTransaction(async (tx) => {
    const d = (await tx.get(ref)).data() || {};
    const args = [], cuenta = {};
    for (const campo of ["cfIngresosComentarios", "cfPagados"]) {
      const mapa = d[campo] || {};
      let viejas = 0, copiadas = 0, yaEstaban = 0;
      for (const [k, v] of Object.entries(mapa)) {
        const nk = claveNueva(k, e, m);
        if (nk == null) continue;
        viejas++;
        if (!vacio(mapa[nk])) { yaEstaban++; continue; }
        args.push(new admin.firestore.FieldPath(campo, nk), v);
        copiadas++;
      }
      cuenta[campo] = { viejas, copiadas, yaEstaban };
    }
    if (args.length) tx.update(ref, ...args, "__sello", "arreglo-renombre:" + Date.now());
    return cuenta;
  });
  n("respaldo guardado (" + partes + " parte/s)");
  for (const [c, x] of Object.entries(res)) n(`${c}: con nombre viejo ${x.viejas} · copiados al nombre nuevo ${x.copiadas} · ya estaban en el nuevo ${x.yaEstaban}`);
})().catch((e) => { console.error(e); n("ERROR " + e.message); process.exit(1); });
