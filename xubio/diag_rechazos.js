// SOLO LECTURA: ¿Producción quedó igual a QA?
const crypto = require("crypto");
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
const ar = (ms) => new Date(ms - 3 * 3600 * 1000).toISOString().slice(11, 16);
const h = (o) => { const x = { ...(o || {}) }; delete x.__sello; return crypto.createHash("md5").update(JSON.stringify(x)).digest("hex"); };
(async () => {
  const out = [];
  for (const id of ["st_pagosSemanales", "st_pagosMap", "st_proveedoresMap", "st_cfIngresosValores", "state"]) {
    const p = await db.doc("app/" + id).get(), q = await db.doc("qa_app/" + id).get();
    out.push(`${id} ${h(p.data()) === h(q.data()) ? "IGUAL" : "DISTINTO"} (Prod ${ar(p.updateTime.toMillis())})`);
  }
  n(out.join(" | "));
})().catch((e) => { console.error(e); process.exit(1); });
