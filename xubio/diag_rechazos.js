// Sección 186 (OK del usuario: "probemos Xubio... listo"): activa la OP de prueba de UN pago y pide una pasada.
// Después muestra el resultado (números largos tapados).
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "mzlatam-app" });
const db = admin.firestore();
const n = (s) => console.log("::notice::" + s);
const CLAVE = "20332214153_2026-12-18";
const tapar = (x) => String(x || "").replace(/\d{4,}/g, "#");
(async () => {
  if (process.env.MODO === "limpiar") {
    await db.doc("xubioConfig/op").set({ prueba: [] }, { merge: true });
    const d = (await db.collection("xubioOP").doc(CLAVE).get()).data() || {};
    const ch = (await db.collection("echeqs").where("cuit", "==", "20332214153").get()).docs.map((x) => x.data());
    n(`prueba desactivada · OP ${d.estado} · e-cheqs asignados ${ch.filter((c) => c.asignadoA === CLAVE).length}/${ch.length}`);
    return;
  }
  if (process.env.MODO === "activar") {
    await db.doc("xubioConfig/op").set({ prueba: [CLAVE] }, { merge: true });
    await db.collection("xubioPedidos").add({ accion: "pasada", estado: "pendiente", creado: Date.now(), usuario: "prueba OP" });
    n("prueba activada y pasada pedida");
  }
  for (let i = 0; i < 24; i++) {
    const d = (await db.collection("xubioOP").doc(CLAVE).get()).data();
    if (d && !["creando"].includes(d.estado)) {
      n(`OP: estado ${d.estado} · modo ${d.modo || "-"} · tiene número ${d.opNumero ? "sí" : "no"} · ${tapar(d.mensaje).slice(0, 300)}`);
      return;
    }
    await new Promise((r) => setTimeout(r, 10000));
  }
  n("OP: todavía sin resultado");
})().catch((e) => { console.error(e); n("ERROR " + e.message); process.exit(1); });
