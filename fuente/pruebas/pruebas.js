// Pruebas automáticas de MIA: node fuente/pruebas/pruebas.js        → corre las pruebas
//                             node fuente/pruebas/pruebas.js --foto → vuelve a sacar la "foto" (solo si el cambio de resultado es a propósito)
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { cargar } = require("./cargar");
const casos = require("./casos");

const f = cargar();
const ARCHIVO_FOTO = path.join(__dirname, "foto_resultados.json");
let fallas = 0;
const prueba = (nombre, fn) => {
  try {
    fn();
    console.log("  ✓ " + nombre);
  } catch (e) {
    fallas++;
    console.log("  ✗ " + nombre + "\n      " + String(e.message).split("\n").join("\n      "));
  }
};
const cerca = (a, b, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, a + " ≠ " + b);

console.log("Cálculos verificados con casos reales:");
prueba("Retención EUROLAMP (OP X-0001-00002753) = $248.199,20", () => {
  const r = f.calcularRetencionGananciasProveedor(casos.calcularRetencionGananciasProveedor[0][0]);
  cerca(r.retGanChe, 248199.2);
  assert.strictEqual(r.retGanTransf, 0);
});
prueba("Markup de CLIENTE1 ITUZAINGO (MB 23,3%) = 30,3%", () => {
  const mb = ((198549994 - 152360474) / 198549994) * 100;
  cerca(f.markupDeMb(mb), 30.3, 0.05);
});
prueba("Negativos: '-1000' se muestra '-1.000' y se lee -1000", () => {
  assert.strictEqual(f.conSeparadorMiles("-1000"), "-1.000");
  assert.strictEqual(Number(f.limpiarNumero("-1.000")), -1000);
});
prueba("OC MZ01: la parte de la sub obra para esa OC", () => {
  assert.strictEqual(f.montoDeSubCostoParaOC({ venta: 580000, ordenCompra: "MZ01" }, "MZ01"), 580000);
  assert.ok(f.ordenCompraIncluye("2640000099, MZ01", "mz01"));
});
// El estado de la app siempre tiene las mismas claves de primer nivel (obras, pagosMap…): lo que cambia
// es su contenido, incluidas sub-claves que se agregan o se borran.
prueba("Guardado: aplicar los cambios calculados reconstruye exactamente lo local", () => {
  const ejemplos = [
    [{ a: 1, b: { x: 1, y: [1, 2] }, c: "z" }, { a: 2, b: { x: 1, w: 3 }, c: "z" }],
    [{ obras: [{ n: 1 }], pagosMap: { "A|B": [1] } }, { obras: [], pagosMap: { "A|B": [1], "C|D": [2] } }],
    [{ a: {} }, { a: { k: 1 } }],
  ];
  for (const [local, base] of ejemplos) {
    const r = f.aplicarCambios(base, f.cambiosParaGuardar(local, base));
    assert.deepStrictEqual(JSON.parse(JSON.stringify(r)), local);
  }
});
prueba("Guardado: combinar no pisa lo que cambió otro usuario", () => {
  const r = f.combinarEstado({ a: 2, b: { x: 1, y: 5 } }, { a: 1, b: { x: 1, y: 2 } }, { a: 1, b: { x: 7, y: 2 }, c: 3 });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(r)), { a: 2, b: { x: 7, y: 5 }, c: 3 });
});
prueba("Guardado: una lista cambiada en otra pantalla no pisa un cambio de nombre (ej. PLAZA OESTE → DOT Y ARCOS)", () => {
  const o = (obra, status) => ({ cliente: "B+D", obra, status });
  const base = { obras: [o("PLAZA OESTE", "EN PROCESO"), o("ALCORTA", "EN PROCESO")] };
  // En la base ya quedó el cambio de nombre hecho en otra pantalla…
  const remoto = { obras: [o("DOT Y ARCOS", "EN PROCESO"), o("ALCORTA", "EN PROCESO")] };
  // …y esta pantalla (todavía con el nombre viejo) cambió el estado de otra obra.
  const local = { obras: [o("PLAZA OESTE", "EN PROCESO"), o("ALCORTA", "FINALIZADA")] };
  const r = JSON.parse(JSON.stringify(f.combinarEstado(local, base, remoto)));
  assert.deepStrictEqual(r.obras, [o("DOT Y ARCOS", "EN PROCESO"), o("ALCORTA", "FINALIZADA")]);
  // Agregar y quitar elementos (con id), sin perder lo que agregó la otra pantalla.
  const b2 = { pagosSemanales: [{ id: "a", v: 1 }, { id: "b", v: 1 }] };
  const r2 = { pagosSemanales: [{ id: "a", v: 1 }, { id: "b", v: 2 }, { id: "c", v: 1 }] };
  const l2 = { pagosSemanales: [{ id: "b", v: 1 }, { id: "d", v: 1 }] };
  const m2 = JSON.parse(JSON.stringify(f.combinarEstado(l2, b2, r2)));
  assert.deepStrictEqual(m2.pagosSemanales, [{ id: "b", v: 2 }, { id: "c", v: 1 }, { id: "d", v: 1 }]);
});
prueba("Guardado combinado con la base (caso Romina): una pantalla vieja no pisa el cambio de nombre", () => {
  const o = (obra, status) => ({ cliente: "B+D", obra, status });
  // Romina tenía la lista de ayer (PLAZA OESTE) y cambió el estado de ALCORTA; en la base ya está DOT Y ARCOS.
  const base = { obras: [o("PLAZA OESTE", "EN PROCESO"), o("ALCORTA", "EN PROCESO")], tc: 1 };
  const cambios = [[["obras"], [o("PLAZA OESTE", "EN PROCESO"), o("ALCORTA", "FINALIZADA")]], [["tc"], 2]];
  const enBase = { obras: [o("DOT Y ARCOS", "EN PROCESO"), o("ALCORTA", "EN PROCESO"), o("NUEVA", "EN PROCESO")] };
  const fin = JSON.parse(JSON.stringify(f.combinarCambiosConRemoto(cambios, base, (ruta) => f.valorEnRuta(enBase, ruta))));
  assert.deepStrictEqual(fin[0][1], [o("DOT Y ARCOS", "EN PROCESO"), o("ALCORTA", "FINALIZADA"), o("NUEVA", "EN PROCESO")]);
  assert.deepStrictEqual(fin[1], [["tc"], 2]);
  // Listas dentro de un mapa (ej. pagos de una obra) y en documentos propios ("v"): igual.
  const b2 = { pagosMap: { k: [{ id: 1, m: 1 }] } };
  const r2 = { v: { k: [{ id: 1, m: 1 }, { id: 2, m: 5 }] } };
  const fin2 = JSON.parse(JSON.stringify(f.combinarCambiosConRemoto([[["pagosMap", "k"], [{ id: 1, m: 9 }]]], b2, (ruta) => f.valorEnRuta(r2, ["v", ...ruta.slice(1)]))));
  assert.deepStrictEqual(fin2[0][1], [{ id: 1, m: 9 }, { id: 2, m: 5 }]);
});
prueba("Guardado combinado: si la pantalla vieja cambió la MISMA obra que otra renombró, no vuelve el nombre viejo ni queda repetida, y se avisa", () => {
  const o = (obra, status) => ({ cliente: "B+D", obra, status });
  const base = { obras: [o("PLAZA OESTE", "EN PROCESO"), o("ALCORTA", "EN PROCESO")] };
  const cambios = [[["obras"], [o("PLAZA OESTE", "FINALIZADA"), o("ALCORTA", "EN PROCESO")]]];
  const enBase = { obras: [o("DOT Y ARCOS", "EN PROCESO"), o("ALCORTA", "EN PROCESO")] };
  const desc = [];
  const fin = JSON.parse(JSON.stringify(f.combinarCambiosConRemoto(cambios, base, (ruta) => f.valorEnRuta(enBase, ruta), desc)));
  assert.deepStrictEqual(fin[0][1], enBase.obras);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(desc)), ["Obras: B+D – PLAZA OESTE"]);
});
prueba("Eco atrasado de un guardado propio: se ignora; lo de otra pantalla no", () => {
  assert.strictEqual(f.selloAtrasado("abc:3", "abc", 5), true);
  assert.strictEqual(f.selloAtrasado("abc:5", "abc", 5), false);
  assert.strictEqual(f.selloAtrasado("xyz:1", "abc", 5), false);
  assert.strictEqual(f.selloAtrasado(undefined, "abc", 5), false);
  assert.strictEqual(f.selloAtrasado("abc:1", "abc", undefined), false);
});
prueba("Proveedores sin id con los campos en otro orden (como los devuelve la base): el cambio de presupuesto se guarda", () => {
  // Caso real: presupuesto de LUCIO en NATURA CABILDO de 19 a 20 millones.
  const base = { proveedoresMap: { "NAT|CABILDO": [{ proveedor: "LUCIO", presupuesto: 19500000, tc: 1450 }, { proveedor: "RUBEN", presupuesto: 500000, tc: 1450 }] } };
  const local = [{ proveedor: "LUCIO", presupuesto: 20500000, tc: 1450 }, { proveedor: "RUBEN", presupuesto: 500000, tc: 1450 }];
  const enBase = { proveedoresMap: { "NAT|CABILDO": [{ presupuesto: 19500000, proveedor: "LUCIO", tc: 1450 }, { presupuesto: 500000, proveedor: "RUBEN", tc: 1450 }] } };
  const desc = [];
  const fin = JSON.parse(JSON.stringify(f.combinarCambiosConRemoto([[["proveedoresMap", "NAT|CABILDO"], local]], base, (r) => f.valorEnRuta(enBase, r), desc)));
  assert.strictEqual(fin[0][1].length, 2);
  assert.strictEqual(fin[0][1].find((x) => x.proveedor === "LUCIO").presupuesto, 20500000);
  assert.strictEqual(desc.length, 0);
  // Al recibir de la base con el cambio pendiente, tampoco se pierde.
  const m = JSON.parse(JSON.stringify(f.combinarEstado({ proveedoresMap: { "NAT|CABILDO": local } }, base, enBase)));
  assert.strictEqual(m.proveedoresMap["NAT|CABILDO"].find((x) => x.proveedor === "LUCIO").presupuesto, 20500000);
  assert.strictEqual(f.textoEstable({ b: 1, a: { d: 2, c: 3 } }), f.textoEstable({ a: { c: 3, d: 2 }, b: 1 }));
});
prueba("Cashflow (Excel): títulos de semana en cualquier formato de fecha", () => {
  const S = f.semanaDeTituloCashflow;
  assert.strictEqual(S("30/10/2026"), "30/10/2026");
  assert.strictEqual(S(" 30/10/2026 "), "30/10/2026");
  assert.strictEqual(S("30-10-26"), "30/10/2026");
  assert.strictEqual(S("30.10.2026"), "30/10/2026");
  assert.strictEqual(S("2026-10-30"), "30/10/2026");
  assert.strictEqual(S("26/10/2026"), "30/10/2026"); // lunes → su viernes
  assert.strictEqual(S("1/9/2027"), "03/09/2027");
  assert.strictEqual(S(46325), "30/10/2026"); // número de serie de Excel
  assert.strictEqual(S(new Date(2027, 11, 31)), "31/12/2027");
  assert.strictEqual(S("31/02/2027"), null);
  assert.strictEqual(S("11/13/2026"), null);
  assert.strictEqual(S("Categoría"), null);
  assert.strictEqual(S(1500), null);
});
prueba("Cashflow (Excel): importes escritos de distintas formas", () => {
  const N = (v) => JSON.parse(JSON.stringify(f.numeroDeCeldaCashflow(v)));
  assert.deepStrictEqual(N(1234.5), { valor: 1234.5 });
  assert.deepStrictEqual(N("$ 1.234.567,89"), { valor: 1234567.89 });
  assert.deepStrictEqual(N("1,234,567.89"), { valor: 1234567.89 });
  assert.deepStrictEqual(N("1.234"), { valor: 1234 });
  assert.deepStrictEqual(N("1234,5"), { valor: 1234.5 });
  assert.deepStrictEqual(N("(1.000)"), { valor: -1000 });
  assert.deepStrictEqual(N("-2.500,50"), { valor: -2500.5 });
  assert.deepStrictEqual(N("=1500*2"), { valor: 3000 });
  assert.deepStrictEqual(N(""), { valor: null });
  assert.deepStrictEqual(N(" - "), { valor: null });
  assert.deepStrictEqual(N("pendiente"), { invalido: "pendiente" });
  assert.deepStrictEqual(N("US$ 100"), { invalido: "US$ 100" });
});
prueba("Cashflow (Excel): nombres de columnas y de filas sin importar acentos ni mayúsculas", () => {
  assert.strictEqual(f.etiquetaCanonicaCf(" categoria "), "Categoría");
  assert.strictEqual(f.etiquetaCanonicaCf("Centro de costo"), "Centro de Costo");
  assert.strictEqual(f.etiquetaCanonicaCf("Nro factura"), "N° Factura");
  assert.strictEqual(f.etiquetaCanonicaCf("Id"), "ID");
  assert.strictEqual(f.textoComparableCf("  Préstamos   bancarios "), f.textoComparableCf("PRESTAMOS BANCARIOS"));
});
prueba("Cashflow: lo tildado como pagado no cuenta", () => {
  const m = { "a|30/10/2026": 100, "a|06/11/2026": 50 };
  assert.deepStrictEqual(JSON.parse(JSON.stringify(f.sinPagados(m, { "a|30/10/2026": true }))), { "a|06/11/2026": 50 });
  assert.strictEqual(f.sinPagados(m, {}), m);
});
prueba("Cashflow: semanas pasadas con algo cargado (siguen pendientes)", () => {
  const ing = { "f1|16/10/2026": 100, "f1|30/10/2026": 50, "f2|23/10/2026": "" };
  const egr = { "SUELDOS|09/10/2026": 0, "SUELDOS|23/10/2026": 100000000 };
  assert.deepStrictEqual(JSON.parse(JSON.stringify(f.semanasAnterioresConDatos([ing, egr], "30/10/2026"))), ["16/10/2026", "23/10/2026"]);
  assert.strictEqual(f.semanasAnterioresConDatos([ing, egr], "16/10/2026").length, 0);
});
prueba("Cashflow: semanas hasta fin de 2027 (mínimo 26)", () => {
  const ult = (d) => { const s = f.generarSemanas(d, f.semanasDeCashflow(d)); return [s.length, s[s.length - 1]]; };
  assert.deepStrictEqual(ult("30/10/2026"), [62, "31/12/2027"]);
  assert.deepStrictEqual(ult("01/01/2027"), [53, "31/12/2027"]);
  assert.ok(f.semanasDeCashflow("02/07/2027") >= 26);
});
prueba("Recibos de efectivo: importe en letras, obra y líneas", () => {
  assert.strictEqual(f.importeEnLetras(1543000), "UN MILLÓN QUINIENTOS CUARENTA Y TRES MIL PESOS");
  assert.strictEqual(f.importeEnLetras(1250.5), "MIL DOSCIENTOS CINCUENTA PESOS CON 50/100");
  assert.strictEqual(f.importeEnLetras(21000), "VEINTIÚN MIL PESOS");
  assert.strictEqual(f.importeEnLetras(101), "CIENTO UN PESOS");
  assert.strictEqual(f.importeEnLetras(100), "CIEN PESOS");
  assert.strictEqual(f.importeEnLetras(2000000), "DOS MILLONES DE PESOS");
  assert.strictEqual(f.importeEnLetras(1), "UN PESO");
  assert.strictEqual(f.importeEnLetras(31416), "TREINTA Y UN MIL CUATROCIENTOS DIECISÉIS PESOS");
  assert.strictEqual(f.importeEnLetras(1200000000), "MIL DOSCIENTOS MILLONES DE PESOS");
  assert.strictEqual(f.obraDeRecibo({ cliente: "Natura", centroCosto: "Santa Fe" }), "NATURA SANTA FE");
  assert.strictEqual(f.obraDeRecibo({ cliente: "NATURA", centroCosto: "NATURA CABILDO" }), "NATURA CABILDO");
  assert.strictEqual(f.obraDeRecibo({ cliente: "WU", centroCosto: "WU CIVIL WORK", subObra: "WU MORON" }), "WU MORON");
  assert.strictEqual(f.numeroDeRecibo(7), "0003-00000007");
  const L = [
    { id: "a", sePaga: "SI", efectivo: 1000 },
    { id: "b", sePaga: "SI", efectivo: 0, transferencia: 5 },
    { id: "c", sePaga: "NO", efectivo: 1000 },
    { id: "d", sePaga: "SI", efectivo: 1000, fechaPagado: "21/10/2026" },
  ];
  assert.deepStrictEqual(f.lineasParaRecibo(L).map((l) => l.id), ["a"]);
  assert.strictEqual(f.observacionesConRecibo("", 1), "Recibo 0003-00000001");
  assert.strictEqual(f.observacionesConRecibo("Pago parcial", 12), "Pago parcial · Recibo 0003-00000012");
  assert.strictEqual(f.observacionesConRecibo("Pago parcial · Recibo 0003-00000012", 12), "Pago parcial · Recibo 0003-00000012");
});
prueba("Gráficos por mes (Facturación y Pagos): suma por mes y año", () => {
  const r = JSON.parse(JSON.stringify(f.importePorMes([
    { fecha: "05/10/2026", importe: 100 },
    { fecha: "2026-10-20", importe: 50 },
    { fecha: "15-11-2026", importe: 7 },
    { fecha: "—", importe: 999 },
    { fecha: "03/10/2025", importe: 30 },
  ])));
  assert.strictEqual(r["2026|9"].ars, 150);
  assert.strictEqual(r["2026|10"].ars, 7);
  assert.strictEqual(r["2025|9"].ars, 30);
  assert.strictEqual(Object.keys(r).length, 3);
  assert.strictEqual(f.fechaEnMes("05/10/2026", { anio: 2026, mesIdx: 9 }), true);
  assert.strictEqual(f.fechaEnMes("2026-10-20", { anio: 2026, mesIdx: 9 }), true);
  assert.strictEqual(f.fechaEnMes("05/10/2025", { anio: 2026, mesIdx: 9 }), false);
  assert.strictEqual(f.fechaEnMes("cualquiera", null), true);
});
prueba("Cashflow simulación: costo con markup y total de la línea", () => {
  cerca(f.costoSimulado(100000000, 30), 76923076.92, 0.01);
  cerca(f.costoSimulado(100000000, "25,5"), 79681274.9, 0.01);
  assert.strictEqual(f.costoSimulado(100000000, ""), 0);
  assert.strictEqual(f.costoSimulado(100000000, undefined), 0);
  assert.strictEqual(f.costoSimulado("", 30), 0);
  assert.strictEqual(f.costoSimulado(100, 0), 100);
  assert.strictEqual(f.totalLineaSimulada({ valores: { a: "100", b: 50, c: "" } }), 150);
  assert.strictEqual(f.totalLineaSimulada({}), 0);
});
prueba("Cashflow simulación: costo repartido en N semanas desde la primera venta", () => {
  const sem = ["s1", "s2", "s3", "s4", "s5"];
  const l = { valores: { s2: "60000000", s4: "70000000" }, markup: "30", semanasCosto: "4" };
  const c = JSON.parse(JSON.stringify(f.costosSemanalesLinea(l, sem)));
  assert.deepStrictEqual(Object.keys(c), ["s2", "s3", "s4", "s5"]);
  cerca(c.s2, 25000000, 0.01);
  const sinN = JSON.parse(JSON.stringify(f.costosSemanalesLinea({ ...l, semanasCosto: "" }, sem)));
  assert.deepStrictEqual(Object.keys(sinN), ["s2", "s4"]);
  cerca(sinN.s4, 53846153.85, 0.01);
  const corta = JSON.parse(JSON.stringify(f.costosSemanalesLinea({ ...l, semanasCosto: "10" }, sem)));
  assert.strictEqual(Object.keys(corta).length, 4);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(f.costosSemanalesLinea({ valores: {}, markup: "30", semanasCosto: "3" }, sem))), {});
});
prueba("Cashflow simulación: venta total a mano, fila de control y costo sobre la venta", () => {
  const sem = ["s15", "s16", "s17", "s18", "s19"];
  const l = { ventaTotal: "1000000", valores: { s15: "250000", s16: "250000" }, markup: "30", semanasCosto: "4" };
  assert.strictEqual(f.ventaBaseLineaSimulada(l), 1000000);
  assert.strictEqual(f.faltaCargarLineaSimulada(l), 500000);
  assert.strictEqual(f.faltaCargarLineaSimulada({ valores: { a: 5 } }), null);
  assert.strictEqual(f.ventaBaseLineaSimulada({ valores: { a: 5 } }), 5);
  const c = JSON.parse(JSON.stringify(f.costosSemanalesLinea(l, sem)));
  assert.deepStrictEqual(Object.keys(c), ["s15", "s16", "s17", "s18"]);
  cerca(c.s15, 1000000 / 1.3 / 4, 0.01);
});
prueba("Pagos: factura dividida en varias obras", () => {
  const ls = [{ id: "a", importeBruto: 280000, subObra: "WU SAN MARTIN" }, { id: "b", importeBruto: 575000, centroCosto: "NATURA SANTA FE" }, { id: "c", importeBruto: 200000 }];
  assert.strictEqual(f.partePrincipalFactura(ls).id, "b");
  assert.strictEqual(f.partePrincipalFactura([]), null);
  const c = JSON.parse(JSON.stringify(f.copiasParaDividir({ id: "x", factura: "22", cuit: "20332214153", proveedorPago: "ANDRES", importe: 100, centroCosto: "X", mat: true }, 3)));
  assert.strictEqual(c.length, 2);
  assert.deepStrictEqual(c.map((x) => x.parteFactura), ["2/3", "3/3"]);
  assert.strictEqual(c[0].factura, "22");
  assert.strictEqual(c[0].importe, undefined);
  assert.strictEqual(c[0].centroCosto, undefined);
  assert.strictEqual(c[0].id, undefined);
});
prueba("Comparar Pagos con respaldo", () => {
  const antes = [{ id: "1", proveedorPago: "A", importe: 100, transferencia: 100, tc: 1 }, { id: "2", proveedorPago: "B", importe: 50 }, { id: "3", proveedorPago: "C", importe: "10" }];
  const ahora = [{ id: "1", proveedorPago: "A", importe: 100, transferencia: 0, tc: 2 }, { id: "3", proveedorPago: "C", importe: 10 }, { id: "4", proveedorPago: "D" }];
  const d = JSON.parse(JSON.stringify(f.compararLineasPagos(antes, ahora)));
  assert.deepStrictEqual(d.borradas.map((x) => x.id), ["2"]);
  assert.deepStrictEqual(d.agregadas.map((x) => x.id), ["4"]);
  assert.strictEqual(d.cambiadas.length, 1);
  assert.deepStrictEqual(d.cambiadas[0].campos.map((x) => x.campo), ["transferencia"]);
  const r = JSON.parse(JSON.stringify(f.resumenCambiosEstado({ obras: [{ id: 1, a: 1 }, { id: 2 }], x: { a: 1 }, igual: 5 }, { obras: [{ id: 1, a: 2 }, { id: 3 }], x: { a: 1 }, igual: 5 })));
  assert.deepStrictEqual(r, [{ clave: "obras", detalle: "1 agregados, 1 borrados, 1 cambiados" }]);
  const e = JSON.parse(JSON.stringify(f.estadoDeRespaldo({ colecciones: { app: { state: { datos: { obras: [1] } }, st_pagosSemanales: { datos: { v: [{ id: "z" }] } } }, facturas: { f1: { datos: { nro: 5 } } } } })));
  assert.deepStrictEqual(e.estado, { obras: [1], pagosSemanales: [{ id: "z" }] });
  assert.deepStrictEqual(e.facturas, [{ id: "f1", nro: 5 }]);
});
prueba("Proveedores: desplegable de servicio Xubio", () => {
  const o = JSON.parse(JSON.stringify(f.opcionesServicioXubio(["MATERIALES", "mano de obra"], ["MANO DE OBRA", "PINTURA", "", null])));
  assert.deepStrictEqual(o, [{ nombre: "mano de obra", enXubio: true }, { nombre: "MATERIALES", enXubio: true }, { nombre: "PINTURA", enXubio: false }]);
  assert.strictEqual(f.servicioEstaEnXubio("Materiales", ["MATERIALES"]), true);
  assert.strictEqual(f.servicioEstaEnXubio("PINTURA", ["MATERIALES"]), false);
  assert.strictEqual(f.servicioEstaEnXubio("", ["MATERIALES"]), true);
});
prueba("Pagos: factura s/f (sin factura) no va a Xubio y queda en verde", () => {
  for (const x of ["s/f", "S/F", " s / f ", "SF", "s.f.", "sin factura", "Sin Factura"]) assert.strictEqual(f.esSinFactura(x), true, x);
  for (const x of ["00004-00000003", "A-1", "", "sfa"]) assert.strictEqual(f.esSinFactura(x), false, x);
  const c = f.xubioClase({ cuit: "30-71720122-8", factura: "s/f" }, { estado: "factura_no_encontrada" });
  assert.strictEqual(c.icono, "✅");
  assert.strictEqual(c.bien, true);
  assert.strictEqual(f.xubioParaReintentar([{ id: "a", cuit: "30-71720122-8", factura: "S/F" }], {}, "2026-10-20").length, 0);
});
prueba("Pagos: Reintentar todas en Xubio elige solo ❌/⚠️ que el proceso atiende", () => {
  const base = { cuit: "30-71720122-8", cliente: "WU", importe: 100 };
  const L = [
    { ...base, id: "ok", factura: "A-1" },
    { ...base, id: "rech", factura: "A-2" },
    { ...base, id: "sinfac", factura: "" },
    { ...base, id: "nuevo", factura: "A-4" },
    { ...base, id: "pagviejo", factura: "A-5", fechaPagado: "01/10/2026" },
    { ...base, id: "pagnuevo", factura: "A-6", fechaPagado: "21/10/2026" },
  ];
  const est = {
    ok: { estado: "ok" },
    rech: { estado: "rechazada", firma: f.xubioFirma(L[1]) },
    pagviejo: { estado: "centro_no_encontrado", firma: f.xubioFirma(L[4]) },
    pagnuevo: { estado: "centro_no_encontrado", firma: f.xubioFirma(L[5]) },
  };
  assert.deepStrictEqual(f.xubioParaReintentar(L, est, "2026-10-20"), ["rech", "pagnuevo"]);
});
prueba("Pagos: ordenar por la columna Xubio", () => {
  const base = { cuit: "30-71720122-8", cliente: "WU", centroCosto: "SAN MARTIN", importe: 100 };
  const lin = (id, factura) => ({ ...base, id, factura });
  const L = [lin("ok", "A-1"), lin("rech", "A-2"), lin("sin", ""), lin("esp", "A-4"), lin("cnf", "A-5"), lin("blq", "A-6")];
  const est = {
    ok: { estado: "ok", firma: "x" },
    rech: { estado: "rechazada", firma: f.xubioFirma(L[1]) },
    cnf: { estado: "centro_no_encontrado", firma: f.xubioFirma(L[4]) },
    blq: { estado: "bloqueada", firma: f.xubioFirma(L[5]) },
  };
  assert.strictEqual(f.xubioClase(L[0], est.ok).icono, "✅");
  assert.strictEqual(f.xubioClase(L[1], est.rech).icono, "⚠️");
  assert.strictEqual(f.xubioClase(L[2], undefined).icono, "–");
  assert.strictEqual(f.xubioClase(L[3], undefined).icono, "⏳");
  assert.strictEqual(f.xubioClase(L[4], est.cnf).icono, "❌");
  const ord = (dir) =>
    [...L]
      .map((l) => ({ id: l.id, v: f.xubioValorOrden(l, est) }))
      .sort((a, b) => f.compararOrdenPago(a, b, { key: "v", dir }))
      .map((x) => x.id);
  // ▲: ❌, ⚠️ (agrupadas por motivo), ⏳, ✅; las que no se mandan, al final.
  assert.deepStrictEqual(ord("asc"), ["cnf", "blq", "rech", "esp", "ok", "sin"]);
  assert.deepStrictEqual(ord("desc"), ["ok", "esp", "rech", "blq", "cnf", "sin"]);
});
prueba("Búsqueda en la tabla de proveedores de Pagos", () => {
  const fila = { proveedor: "REFRIGERACION ALSINA", razonSocial: "Refrigeración Alsina SRL", cuit: "30-71720122-8", cbu: "0170099220000012345678", imputacion: "PINTURA" };
  assert.strictEqual(f.coincideBusquedaProveedor(fila, "alsina"), true);
  assert.strictEqual(f.coincideBusquedaProveedor(fila, "refrigeración"), true);
  assert.strictEqual(f.coincideBusquedaProveedor(fila, "30717201228"), true);
  assert.strictEqual(f.coincideBusquedaProveedor(fila, "pintura"), true);
  assert.strictEqual(f.coincideBusquedaProveedor(fila, "lucio"), false);
  assert.strictEqual(f.coincideBusquedaProveedor({ proveedor: "" }, "lucio"), true); // recién agregado
  assert.strictEqual(f.coincideBusquedaProveedor(fila, ""), true);
});
prueba("Factura con solo \"NETO :\" (sin gravado ni subtotal): el Importe Bruto se toma del neto (datos inventados)", () => {
  const it = (s, x, y) => ({ s, x, y, w: 30, h: 8 });
  const items = [
    it("FACTURA", 300, 780), it("A", 290, 760), it("Punto de Venta: 0014", 380, 740), it("Comp. Nro: 00012345", 470, 740),
    it("NETO", 401, 172), it(":", 455, 172), it("1000.00", 485, 172),
    it("IVA", 401, 157), it("21% :", 431, 157), it("210.00", 491, 157),
    it("IIBB CABA:", 401, 127), it("10.00", 497, 127),
    it("TOTAL", 401, 97), it(":", 455, 97), it("1220.00", 485, 97),
  ];
  const r = JSON.parse(JSON.stringify(f.facturaDesdeTexto(items)));
  assert.strictEqual(r.total, 1220);
  assert.strictEqual(r.neto, 1000);
});
prueba("Aviso de cambios pisados: si la pantalla siguió cambiando ese dato (ej. escribiendo el nombre), no avisa", () => {
  // Caso real (Romina): proveedor nuevo en la tabla de Proveedores, guardado letra por letra.
  const base = { reglasProveedoresPago: [] };
  const an = f.anotarGuardado([], [[["reglasProveedoresPago"], [{ proveedor: "ESCRIBANIA MAR", cuit: "27117685603" }]]], base, Date.now());
  const remoto = { reglasProveedoresPago: [{ proveedor: "ESCRIBANIA MARTA", cuit: "27117685603" }] };
  const local = { reglasProveedoresPago: [{ proveedor: "ESCRIBANIA MARTA", cuit: "27117685603" }] };
  assert.strictEqual(f.cambiosPisados(an, remoto, local).pisados.length, 0);
  // Si la pantalla todavía tiene lo que guardó y en la base no está, sí es un pisado.
  const local2 = { reglasProveedoresPago: [{ proveedor: "ESCRIBANIA MAR", cuit: "27117685603" }] };
  assert.strictEqual(f.cambiosPisados(an, remoto, local2).pisados.length, 1);
});
prueba("Aviso de cambios pisados: avisa si otra pantalla pisó lo guardado, y no si cambió otra cosa", () => {
  const o = (obra, status) => ({ cliente: "B+D", obra, status });
  const base = { obras: [o("PLAZA OESTE", "EN PROCESO"), o("ALCORTA", "EN PROCESO")], cf: { a: 1 } };
  const guardado = [[["obras"], [o("DOT Y ARCOS", "EN PROCESO"), o("ALCORTA", "EN PROCESO")]], [["cf", "a"], 5]];
  const an = f.anotarGuardado([], guardado, base, Date.now());
  // Otra pantalla cambió otra obra: no hay aviso.
  const ok = f.cambiosPisados(an, { obras: [o("DOT Y ARCOS", "EN PROCESO"), o("ALCORTA", "FINALIZADA")], cf: { a: 5 } });
  assert.strictEqual(ok.pisados.length, 0);
  // Otra pantalla volvió a poner PLAZA OESTE y cambió la celda: aviso de las dos cosas.
  const mal = f.cambiosPisados(an, { obras: [o("PLAZA OESTE", "EN PROCESO"), o("ALCORTA", "EN PROCESO")], cf: { a: 9 } });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(mal.pisados)), ["Obras: B+D – DOT Y ARCOS", "cf"]);
  // Si después esta misma pantalla le cambia el nombre otra vez, lo anotado antes se reemplaza (no hay falsa alarma).
  const base2 = { obras: [o("DOT Y ARCOS", "EN PROCESO"), o("ALCORTA", "EN PROCESO")] };
  const an2 = f.anotarGuardado(an, [[["obras"], [o("DOT", "EN PROCESO"), o("ALCORTA", "EN PROCESO")]]], base2, Date.now());
  assert.strictEqual(f.cambiosPisados(an2.filter((x) => x.el), { obras: [o("DOT", "EN PROCESO"), o("ALCORTA", "EN PROCESO")] }).pisados.length, 0);
  // Listas dentro de un mapa (pagos de una obra): si otro usuario agrega un pago, no es un cambio pisado.
  const b3 = { pagosMap: { "B+D|DOT": [{ proveedor: "X", monto: 1 }] } };
  const an3 = f.anotarGuardado([], [[["pagosMap", "B+D|DOT"], [{ proveedor: "X", monto: 1 }, { proveedor: "Y", monto: 2 }]]], b3, Date.now());
  assert.strictEqual(f.cambiosPisados(an3, { pagosMap: { "B+D|DOT": [{ proveedor: "X", monto: 1 }, { proveedor: "Y", monto: 2 }, { proveedor: "Z", monto: 3 }] } }).pisados.length, 0);
  assert.strictEqual(f.cambiosPisados(an3, { pagosMap: { "B+D|DOT": [{ proveedor: "X", monto: 1 }] } }).pisados.length, 1);
});
prueba("Datos repartidos: las 8 claves pesadas van a documentos propios", () => {
  assert.strictEqual(f.ESTADO_EXTERNO.length, 8);
  assert.ok(f.ESTADO_EXTERNO.includes("pagosSemanales") && f.ESTADO_EXTERNO.includes("cfSalidasValores"));
});

// Sección 97: facturas en PDF (textos tal cual los da pdf.js de una factura con el formato de ARCA).
const TEXTO_FC_A = ["A", "COD. 01", "FACTURA", "Razón Social: FERNANDEZ JORGE Y CHUMBA", "Domicilio Comercial: Av. Siempre Viva 123 - CABA",
  "Punto de Venta: 00014", "Comp. Nro: 00000002", "Fecha de Emisión: 02/10/2026", "CUIT: 20123456786", "Ingresos Brutos: 901-123456-7",
  "CUIT: 30718082311", "Apellido y Nombre / Razón Social: MZ LATAM SRL", "100.000,00", "Importe Neto Gravado: $ 100.000,00",
  "Importe Total: $ 121.000,00", "CAE N°: 70417054367476"];
prueba("Factura PDF: del texto sale CUIT del emisor (no el nuestro), número, tipo A y total", () => {
  const fc = f.armarFactura(null, f.facturaDesdeTexto(TEXTO_FC_A));
  assert.strictEqual(fc.cuit, "20123456786");
  assert.strictEqual(fc.factura, "00014-00000002");
  assert.strictEqual(fc.letra, "A");
  assert.strictEqual(fc.total, 121000);
  assert.strictEqual(fc.neto, 100000);
  assert.strictEqual(fc.fecha, "02/10/2026");
  assert.strictEqual(fc.razonSocial, "FERNANDEZ JORGE Y CHUMBA");
});
prueba("Factura PDF: el Importe Bruto es el de los productos (sin IVA ni percepciones de IIBB)", () => {
  const conPercepcion = ["FACTURA", "A", "COD. 01", "Subtotal: $ 200.000,00", "Importe Neto Gravado: $ 200.000,00", "IVA 21%: $ 42.000,00",
    "Percepción IIBB: $ 6.000,00", "Importe Otros Tributos: $ 6.000,00", "Importe Total: $ 248.000,00"];
  const a = f.armarFactura(null, f.facturaDesdeTexto(conPercepcion));
  assert.strictEqual(a.total, 248000);
  assert.strictEqual(a.neto, 200000);
  const c = f.armarFactura(null, f.facturaDesdeTexto(["FACTURA", "C", "COD. 011", "Subtotal: $ 80.000,00", "Importe Otros Tributos: $ 0,00", "Importe Total: $ 80.000,00"]));
  assert.strictEqual(c.letra, "C");
  assert.strictEqual(c.neto, 80000);
  const soloQr = f.armarFactura({ cuit: "1", pv: 1, nro: 1, tipo: 1, total: 121000 }, {});
  assert.strictEqual(soloQr.neto, 0, "Factura A sin el detalle: el bruto queda para completar a mano");
});
// Diseños reales distintos (datos inventados, mismas posiciones): totales a la derecha, totales en
// tabla con el título arriba, números a la inglesa, y títulos que no se pueden leer (son imagen).
const it = (s, x, y, w = 40, h = 9) => ({ s, x, y, w, h });
prueba("Factura PDF: importes por posición en distintos diseños de factura", () => {
  // Totales a la derecha, pero en el texto los importes quedan corridos respecto de su título.
  const a = f.facturaDesdeTexto([it("Cuit: 20-12345678-6", 380, 760, 90), it("Nº A00014-00000013", 380, 790, 100), it("COMERCIAL PRUEBA S.R.L. /", 80, 720, 120),
    it("$ 1000.00", 480, 120, 50), it("Subtotal:", 390, 120, 40), it("Neto gravado:", 390, 105, 55), it("$ 1000.00", 480, 105, 50),
    it("IVA 21%:", 390, 60, 40), it("$ 210.00", 480, 60, 50), it("TOTAL:", 390, 40, 35), it("$ 1210.00", 480, 40, 50)]);
  assert.strictEqual(a.total, 1210);
  assert.strictEqual(a.neto, 1000);
  assert.strictEqual(a.razonSocial, "COMERCIAL PRUEBA S.R.L.");
  assert.strictEqual(f.armarFactura(null, a).factura, "00014-00000013");
  // Totales en tabla (título arriba, importe abajo) y números a la inglesa.
  const b = f.facturaDesdeTexto([it("Sub Total", 30, 100, 45), it("Impuestos", 110, 100, 45), it("Total", 480, 100, 25),
    it("18,000,000", 20, 88, 60), it("500500.00", 100, 88, 45), it("3,780,000.00", 360, 88, 60), it("22,280,500.00", 470, 88, 65)]);
  assert.strictEqual(b.neto, 18000000);
  assert.strictEqual(b.total, 22280500);
  // Mismo caso pero sin títulos legibles: el renglón donde un importe es la suma de los demás.
  const c = f.facturaDesdeTexto([it("18,000,000", 20, 88, 60), it("500500.00", 100, 88, 45), it("3,780,000.00", 360, 88, 60), it("22,280,500.00", 470, 88, 65),
    it("307083776150010000286405811971722202610121", 20, 20, 300)]);
  assert.strictEqual(c.neto, 18000000);
  assert.strictEqual(c.total, 22280500);
  assert.strictEqual(c.cuit, "30708377615", "CUIT del código de barras de AFIP");
  // "Subtotal Gravado" (y no el "Subtotal" de la columna de los renglones de arriba).
  const d = f.facturaDesdeTexto([it("Subtotal", 520, 600, 40), it("13,863.21", 520, 588, 45), it("Subtotal Gravado :", 400, 120, 75), it("$23,878.76", 515, 120, 50),
    it("Total :", 455, 60, 30), it("$28,893.30", 510, 60, 50)]);
  assert.strictEqual(d.neto, 23878.76);
  assert.strictEqual(d.total, 28893.3);
});
prueba("Factura PDF: el QR de ARCA manda (nota de crédito C)", () => {
  const d = { ver: 1, fecha: "2026-10-02", cuit: 27111111117, ptoVta: 2, tipoCmp: 13, nroCmp: 15, importe: 3000, moneda: "PES", ctz: 1 };
  const qr = f.facturaDesdeQr("https://www.afip.gob.ar/fe/qr/?p=" + Buffer.from(JSON.stringify(d)).toString("base64"));
  const fc = f.armarFactura(qr, { total: 999, cuit: "20123456786" });
  assert.strictEqual(fc.cuit, "27111111117");
  assert.strictEqual(fc.factura, "00002-00000015");
  assert.strictEqual(fc.letra, "C");
  assert.ok(fc.notaCredito);
  assert.strictEqual(fc.total, 3000);
  assert.strictEqual(fc.fecha, "02/10/2026");
});
prueba("Factura PDF: importes y CUIT", () => {
  assert.strictEqual(f.fcLeerImporte("1.234.567,89"), 1234567.89);
  assert.strictEqual(f.fcLeerImporte("1234567.89"), 1234567.89);
  assert.strictEqual(f.fcLeerImporte("121.000"), 121000);
  assert.ok(f.cuitValido("30-71808231-1") && !f.cuitValido("30718082312"));
});
const OBRAS_FC = [{ cliente: "WU", obra: "WU CIVIL WORK" }, { cliente: "ARCOS", obra: "PALERMO" }, { cliente: "OTRO", obra: "PALERMO" }, { cliente: "ARCOS", obra: "BELGRANO" }];
const SUBS_FC = { "WU|WU CIVIL WORK": [{ id: "s1", nombre: "SUCURSAL FLORES" }] };
prueba("Factura PDF: centro de costo / sub obra desde el nombre del archivo", () => {
  const c = (n) => JSON.parse(JSON.stringify(f.centroDesdeNombreArchivo(n, OBRAS_FC, SUBS_FC)));
  assert.deepStrictEqual(c("San Andres - Belgrano.pdf"), { cliente: "ARCOS", centroCosto: "BELGRANO", subObra: "" });
  assert.deepStrictEqual(c("fc 123_sucursal flores.pdf"), { cliente: "WU", centroCosto: "WU CIVIL WORK", subObra: "SUCURSAL FLORES" });
  assert.deepStrictEqual(c("San Andres Palermo.pdf"), { cliente: "", centroCosto: "", subObra: "", ambiguo: true });
  assert.deepStrictEqual(c("Arcos Palermo.pdf"), { cliente: "ARCOS", centroCosto: "PALERMO", subObra: "" });
  assert.deepStrictEqual(c("factura.pdf"), { cliente: "", centroCosto: "", subObra: "", ambiguo: false });
});
prueba("Factura PDF: proveedor con el nombre de MIA (por CUIT)", () => {
  const tabla = [{ proveedor: "San Andres", cuit: "20-12345678-6", razonSocial: "FERNANDEZ JORGE Y CHUMBA" }];
  assert.strictEqual(f.proveedorPorCuit("20123456786", tabla, {}, []), "SAN ANDRES");
  assert.strictEqual(f.proveedorPorCuit("27111111117", tabla, {}, [{ cuit: "27111111117", proveedorPago: "pepe" }]), "PEPE");
});
prueba("Factura PDF: nombre de archivo de ARCA + imputación y sub obra escritas en el nombre", () => {
  const nombre = "20238459045_001_00001_00000540 victor nunez wu moron.pdf";
  const a = f.facturaDesdeNombreArchivo(nombre);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), { cuit: "20238459045", tipo: 1, pv: 1, nro: 540 });
  const fc = f.armarFactura(null, { total: 1000 }, a);
  assert.strictEqual(fc.factura, "00001-00000540");
  assert.strictEqual(fc.letra, "A");
  const obras = [{ cliente: "WU", obra: "WU CIVIL WORK" }, { cliente: "OTRO", obra: "CENTRO" }];
  const subs = { "WU|WU CIVIL WORK": [{ id: "s1", nombre: "WU MORÓN" }, { id: "s2", nombre: "WU FLORES" }] };
  assert.deepStrictEqual(JSON.parse(JSON.stringify(f.centroDesdeNombreArchivo(nombre, obras, subs))), { cliente: "WU", centroCosto: "WU CIVIL WORK", subObra: "WU MORÓN" });
  assert.strictEqual(f.imputacionDesdeNombreArchivo(nombre, "ARIEL CASA", ["PINTURA"], ["VICTOR NUÑEZ", "ARIEL CASA"]), "VICTOR NUÑEZ");
  assert.strictEqual(f.imputacionDesdeNombreArchivo("San Andres - Palermo.pdf", "SAN ANDRES", [], ["SAN ANDRES"], { cliente: "ARCOS", centroCosto: "PALERMO", subObra: "" }), "");
  assert.strictEqual(f.proveedorPorRazonSocial("CASA ARIEL S.R.L.", [{ proveedor: "Ariel Casa" }]), "ARIEL CASA");
});
prueba("Factura PDF: interno + rubro, sub obra abreviada e imputación por una palabra", () => {
  const c = (n, o, sb) => JSON.parse(JSON.stringify(f.centroDesdeNombreArchivo(n, o || [], sb || {})));
  assert.deepStrictEqual(c("27271455165_011_00001_00000220 hernan caminos interno sueldos.pdf"), { cliente: "INTERNO", centroCosto: "SUELDOS", subObra: "" });
  assert.deepStrictEqual(c("fc interno marketing.pdf"), { cliente: "INTERNO", centroCosto: "MKT", subObra: "" });
  assert.deepStrictEqual(c("interno finanzas.pdf"), { cliente: "INTERNO", centroCosto: "FINANCIERO", subObra: "" });
  assert.deepStrictEqual(c("Daniel interno.pdf"), { cliente: "INTERNO", centroCosto: "DANIEL", subObra: "" });
  assert.strictEqual(f.fcRubroInterno("horarios"), "HONORARIOS");
  const obras = [{ cliente: "WU", obra: "WU CIVIL WORK" }, { cliente: "SABORES EXPRESS", obra: "LANUS" }];
  const subs = { "WU|WU CIVIL WORK": [{ id: "s1", nombre: "WU MORON" }, { id: "s2", nombre: "WU FLORES" }] };
  const moron = { cliente: "WU", centroCosto: "WU CIVIL WORK", subObra: "WU MORON" };
  assert.deepStrictEqual(c("casas w moron.pdf", obras, subs), moron);
  assert.deepStrictEqual(c("W Morón Pintura.pdf", obras, subs), moron);
  assert.strictEqual(f.imputacionDesdeNombreArchivo("casas w moron.pdf", "SAN ANDRES", ["ARIEL CASAS", "PINTURA"], [], moron), "ARIEL CASAS");
  assert.strictEqual(f.imputacionDesdeNombreArchivo("W Morón Pintura.pdf", "SAN ANDRES", ["ARIEL CASAS", "PINTURA"], [], moron), "PINTURA");
  assert.strictEqual(f.imputacionDesdeNombreArchivo("w moron.pdf", "ARIEL CASAS", ["ARIEL CASAS", "PINTURA"], [], moron), "");
});
prueba("Proveedores: la tabla aprende de Pagos (solo lo vacío) y el PDF corrige el tipo de factura", () => {
  const tabla = [{ proveedor: "SAN ANDRES", cuit: "", razonSocial: "YA CARGADA", cbu: "", actividad: "", factura: "", imputacion: "" }, { proveedor: "OTRO", cuit: "1" }];
  const lineas = [
    { proveedorPago: "SAN ANDRES", cuit: "20-12345678-6", razonSocial: "FERNANDEZ", cbu: "111", mo: true, facturaA: true, proveedor: "PINTURA", cliente: "WU" },
    { proveedorPago: "SAN ANDRES", cuit: "20-12345678-6", cbu: "222", mo: true, proveedor: "PINTURA", cliente: "WU" },
    { proveedorPago: "SAN ANDRES", proveedor: "", cliente: "INTERNO", centroCosto: "VARIOS" },
  ];
  const t = JSON.parse(JSON.stringify(f.aprenderProveedores(tabla, lineas)));
  assert.deepStrictEqual(t[0], { proveedor: "SAN ANDRES", cuit: "20-12345678-6", razonSocial: "YA CARGADA", cbu: "222", actividad: "MO", factura: "A", imputacion: "PINTURA" });
  assert.strictEqual(f.aprenderProveedores(t, lineas), null, "sin cambios la segunda vez");
  const c = JSON.parse(JSON.stringify(f.corregirTipoFacturaProveedores(t, { "SAN ANDRES": "C" })));
  assert.strictEqual(c[0].factura, "C");
  assert.strictEqual(f.aprenderProveedores(c, lineas), null, "no vuelve a poner A después de la corrección");
});
prueba("Factura PDF: casos del usuario (NO interno finanzas, sistemas, imputación nueva del nombre)", () => {
  const c = (n) => JSON.parse(JSON.stringify(f.centroDesdeNombreArchivo(n, [], {})));
  assert.deepStrictEqual(c("27271455165_011_00001_00000220 NO INTERNO FINANZAS.pdf"), { cliente: "INTERNO", centroCosto: "FINANCIERO", subObra: "" });
  assert.deepStrictEqual(c("interno 20203505109_001_00002_00005891_MZ_Latam interno sistemas.pdf"), { cliente: "INTERNO", centroCosto: "SISTEMAS", subObra: "" });
  const nc = { cliente: "NATURA", centroCosto: "NATURA CABILDO", subObra: "" };
  assert.strictEqual(f.imputacionDesdeNombreArchivo("Factura A-00003-0000002683 natura cabildo pablo morh.pdf", "SOLO HIERROS", [], [], nc, "Solo Hierros SA"), "PABLO MORH");
  const moron = { cliente: "WU", centroCosto: "WU CIVIL WORK", subObra: "WU MORON" };
  assert.strictEqual(f.imputacionDesdeNombreArchivo("Factura Electrónica A (PV 14) A00014-00000013 - MZ LATAM  wu moron eurolmap.pdf", "EUROLAMP", [], [], moron, "ILUMINACION EUROLAMP S.R.L."), "");
  assert.strictEqual(f.imputacionDesdeNombreArchivo("27374280371_011_00002_00000249 WU MORON AYELEN.pdf", "", [], [], moron, ""), "AYELEN");
});
prueba("Rubros internos: se pueden crear nuevos y se reconocen en el nombre del archivo", () => {
  const r = f.rubrosInternos([{ cliente: "INTERNO", centroCosto: "Seguros" }, { cliente: "WU", centroCosto: "X" }]);
  assert.ok(r.includes("SEGUROS") && r.includes("SISTEMAS") && !r.includes("X"));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(f.centroDesdeNombreArchivo("fc interno seguros.pdf", [], {}, r))), { cliente: "INTERNO", centroCosto: "SEGUROS", subObra: "" });
});
prueba("Factura con varios centros de costo: partes numeradas en el nombre, brutos por renglón y finales proporcionales", () => {
  const n = "FACA0000200006013_1_wu_solei_imak_-_2_wu_oficina_imak_-_3_wu_coto_ezeiza.pdf";
  assert.deepStrictEqual(JSON.parse(JSON.stringify(f.fcPartesArchivo(n))), ["WU SOLEI IMAK", "WU OFICINA IMAK", "WU COTO EZEIZA"]);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(f.fcPartesArchivo("Factura A-00003-0000002716 wu palermo 2  pablo morh.pdf"))), []);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(f.fcPartesArchivo("27271455165_011_00001_00000215 (1) hernan caminos interno.pdf"))), []);
  const obras = [{ cliente: "WU", obra: "WU CIVIL WORK" }];
  const subs = { "WU|WU CIVIL WORK": ["WU SOLEIL", "WU OFICINA", "WU COTO EZEIZA"].map((x, i) => ({ id: "s" + i, nombre: x })) };
  const sub = (t) => f.centroDesdeNombreArchivo(t, obras, subs).subObra;
  assert.deepStrictEqual(JSON.parse(JSON.stringify(f.fcPartesArchivo(n).map(sub))), ["WU SOLEIL", "WU OFICINA", "WU COTO EZEIZA"]);
  // Renglones (importe de cada fila) + subtotal + total, con números inventados.
  const fc = { neto: 18000, total: 22230, renglones: [1, 10000, 3000, 5000, 18000, 500, 3780, 22230] };
  const brutos = JSON.parse(JSON.stringify(f.repartirFactura(fc, 3)));
  assert.deepStrictEqual(brutos, [10000, 3000, 5000]);
  const finales = JSON.parse(JSON.stringify(f.finalesProporcionales(22230, brutos)));
  assert.deepStrictEqual(finales, [12350, 3705, 6175]);
  assert.strictEqual(finales.reduce((a, b) => a + b, 0), 22230);
  assert.strictEqual(f.repartirFactura({ neto: 100, renglones: [30, 30] }, 3), null);
});
prueba("Forma de pago aprendida: por proveedor + imputación, y si no por proveedor", () => {
  const L = [
    { proveedorPago: "ARIEL CASAS", proveedor: "ARIEL CASAS", transferencia: 500, echeq: 500 },
    { proveedorPago: "ARIEL CASAS", proveedor: "VICTOR NUÑEZ", echeq: 900 },
    { proveedorPago: "SANZ", proveedor: "SANITARIOS", echeq: 100 },
    { proveedorPago: "SANZ", proveedor: "SANITARIOS" },
  ];
  const j = (x) => JSON.parse(JSON.stringify(x));
  assert.deepStrictEqual(j(f.formaPagoAprendida(L, "ARIEL CASAS", "VICTOR NUÑEZ")), { formaPago: "echeq", mix: null, desde: "imputacion" });
  assert.deepStrictEqual(j(f.formaPagoAprendida(L, "ARIEL CASAS", "ARIEL CASAS")), { formaPago: "mixto", mix: { transferencia: "50", echeq: "50" }, desde: "imputacion" });
  assert.deepStrictEqual(j(f.formaPagoAprendida(L, "ARIEL CASAS", "PINTURA")), { formaPago: "echeq", mix: null, desde: "proveedor" });
  assert.deepStrictEqual(j(f.formaPagoAprendida(L, "SANZ", "SANITARIOS")), { formaPago: "echeq", mix: null, desde: "imputacion" });
  assert.strictEqual(f.formaPagoAprendida(L, "NADIE", "X"), null);
});
prueba("Factura PDF: completa la línea tipeada a mano sin factura, sin pisar nada", () => {
  const fc = { cuit: "20123456786", factura: "00014-00000002", total: 121000, neto: 100000, letra: "A" };
  const lineas = [
    { id: "a", proveedorPago: "SAN ANDRES", factura: "", importe: 50000, fechaPagado: "" },
    { id: "b", proveedorPago: "SAN ANDRES", factura: "", importe: 121000, fechaPagado: "" },
    { id: "c", cuit: "20123456786", factura: "14-2", importe: 121000 },
  ];
  assert.strictEqual(f.lineaParaFactura(fc, lineas, "SAN ANDRES").linea.id, "c");
  assert.strictEqual(f.lineaParaFactura(fc, lineas.slice(0, 2), "SAN ANDRES").linea.id, "b");
  assert.strictEqual(f.lineaParaFactura(fc, lineas.slice(0, 1), "SAN ANDRES"), null);
  const r = f.completarLineaConFactura({ id: "a", factura: "", importe: 120000, importeBruto: 0, cuit: "", razonSocial: "", facturaA: false }, fc, "FERNANDEZ");
  assert.deepStrictEqual(JSON.parse(JSON.stringify(r.cambios)), { factura: "00014-00000002", cuit: "20123456786", razonSocial: "FERNANDEZ", importeBruto: 100000, facturaA: true });
  assert.strictEqual(r.avisos.length, 1);
});

prueba("Factura PDF: reconoce la factura cargada sin punto de venta (22 = 00002-00000022)", () => {
  assert.strictEqual(f.fcMismoNumero("22", "00002-00000022"), true);
  assert.strictEqual(f.fcMismoNumero("2-22", "00002-00000022"), true);
  assert.strictEqual(f.fcMismoNumero("3-22", "00002-00000022"), false);
  assert.strictEqual(f.fcMismoNumero("23", "00002-00000022"), false);
  const fc = { cuit: "20332214153", factura: "00002-00000022", total: 1276550, neto: 1055000, letra: "A" };
  const lineas = [
    { id: "x", cuit: "20332214153", factura: "22", importe: 338800, parteFactura: "1/3" },
    { id: "y", cuit: "20332214153", factura: "22", importe: 695750, parteFactura: "2/3" },
  ];
  const m = f.lineaParaFactura(fc, lineas, "ANDRES");
  assert.strictEqual(m.como, "misma");
  assert.strictEqual(m.linea.id, "x");
  const r = f.completarLineaConFactura(lineas[0], fc, "");
  assert.ok(r.avisos.every((t) => !/no coincide/.test(t)));
});

prueba("Cashflow: ajustes de la semana (a mano, suman o restan egresos)", () => {
  const v = { "Ajustes de la semana|2026-11-13": -50000, "Ajustes de la semana|2026-11-20": 120000.5, "SUELDOS|2026-11-13": 9 };
  assert.strictEqual(f.ajusteSemana(v, "2026-11-13"), -50000);
  assert.strictEqual(f.ajusteSemana(v, "2026-11-20"), 120000.5);
  assert.strictEqual(f.ajusteSemana(v, "2026-11-27"), 0);
  assert.strictEqual(f.ajusteSemana(null, "2026-11-27"), 0);
});

prueba("Xubio: \"falta fc\" (sin dígitos) no es una factura: no va a Xubio", () => {
  const c = f.xubioClase({ id: "a", cuit: "20123456786", factura: "falta fc" }, { estado: "en_otra_linea", firma: "x" });
  assert.ok(c.falta && /falta fc/.test(c.falta));
  assert.strictEqual(c.icono, "–");
  assert.strictEqual(f.xubioClase({ id: "b", cuit: "20123456786", factura: "22" }, null).falta, "");
});

prueba("Retenciones: proveedor con exclusión (Sin retenciones) no retiene, aunque sea Factura A MO", () => {
  const L = [{ facturaA: true, mo: true, mat: false, importeBruto: 1000000, transferencia: 1210000 }];
  assert.ok(f.calcularRetencionGananciasProveedor(L).retGanTransf > 0);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(f.calcularRetencionGananciasProveedor(L, true))), { retGanTransf: 0, retGanChe: 0 });
  const filas = [{ proveedor: "CASAS", cuit: "20-12345678-6", sinRetenciones: true }, { proveedor: "ANDRES", cuit: "20332214153" }];
  assert.strictEqual(f.proveedorSinRetenciones(filas, "casas", []), true);
  assert.strictEqual(f.proveedorSinRetenciones(filas, "OTRO NOMBRE", ["20123456786"]), true);
  assert.strictEqual(f.proveedorSinRetenciones(filas, "ANDRES", ["20332214153"]), false);
});

prueba("OC de WU: los adicionales de las sub obras se suman a su orden de compra", () => {
  const subs = [
    { nombre: "CRR BANFIELD", ordenCompra: "2640000493", adicionales: [{ concepto: "ADICIONAL", monto: 2160609 }] },
    { nombre: "OTRA", ordenCompra: "2640000493, 2640000500", adicionales: [{ concepto: "extra", monto: 100 }, { concepto: "2640000500", monto: 7 }] },
    { nombre: "SIN OC", ordenCompra: "", adicionales: [{ concepto: "ADICIONAL", monto: 999 }] },
    { nombre: "NUEVA", ordenCompra: "2640000493", adicionales: [{ concepto: "2640000999", monto: 5 }] },
  ];
  const r = f.adicionalesPorOC(subs, ["2640000493", "2640000500"]);
  assert.strictEqual(r["2640000493"].monto, 2160709);
  assert.strictEqual(r["2640000493"].subObras.join("|"), "CRR BANFIELD|OTRA");
  assert.strictEqual(r["2640000500"].monto, 7);
  assert.strictEqual(r["2640000999"].monto, 5);
  assert.strictEqual(r["2640000999"].existente, false);
});

prueba("Renombrar obra: comentarios y tildes del Cashflow pasan al nombre nuevo (191)", () => {
  const c = {
    "pf|CLIENTE1|LOCAL|_nota": "nota de la obra",
    "pf|CLIENTE1|LOCAL|2026-12-19": "semana",
    "cc|CLIENTE1|LOCAL|2026-12-19": "x",
    "CLIENTE1|LOCAL|PROV1|2026-12-19": "y",
    "CLIENTE1|LOCAL::subCosto::A|B": "z",
    "CLIENTE1|LOCAL": true,
    "CLIENTE1|LOCAL 2|_nota": "otra obra",
    "f123|_nota": "factura",
  };
  const r = f.moverClavesObra(c, "CLIENTE1", "LOCAL", "CLIENTE1", "CLIENTE1 LOCAL");
  assert.strictEqual(r["pf|CLIENTE1|CLIENTE1 LOCAL|_nota"], "nota de la obra");
  assert.strictEqual(r["pf|CLIENTE1|CLIENTE1 LOCAL|2026-12-19"], "semana");
  assert.strictEqual(r["cc|CLIENTE1|CLIENTE1 LOCAL|2026-12-19"], "x");
  assert.strictEqual(r["CLIENTE1|CLIENTE1 LOCAL|PROV1|2026-12-19"], "y");
  assert.strictEqual(r["CLIENTE1|CLIENTE1 LOCAL::subCosto::A|B"], "z");
  assert.strictEqual(r["CLIENTE1|CLIENTE1 LOCAL"], true);
  assert.strictEqual(r["CLIENTE1|LOCAL 2|_nota"], "otra obra");
  assert.strictEqual(r["f123|_nota"], "factura");
  assert.ok(!("pf|CLIENTE1|LOCAL|_nota" in r));
  // no pisa lo que ya hay en el nombre nuevo
  const r2 = f.moverClavesObra({ "pf|A|B|_nota": "viejo", "pf|A|C|_nota": "nuevo" }, "A", "B", "A", "C");
  assert.strictEqual(r2["pf|A|C|_nota"], "nuevo");
  const sin = { "f1|_nota": "x" };
  assert.strictEqual(f.moverClavesObra(sin, "A", "B", "A", "C"), sin);
});

prueba("Sub obras: el buscador encuentra por nombre o por número de orden de compra", () => {
  const sc = { nombre: "CRR BANFIELD - VILLA TESEI", ordenCompra: "2640000493, 2640000546" };
  assert.strictEqual(f.subObraCoincideBusqueda(sc, ""), true);
  assert.strictEqual(f.subObraCoincideBusqueda(sc, "banfield"), true);
  assert.strictEqual(f.subObraCoincideBusqueda(sc, "2640000546"), true);
  assert.strictEqual(f.subObraCoincideBusqueda(sc, "0546"), true);
  assert.strictEqual(f.subObraCoincideBusqueda(sc, "2640000999"), false);
  assert.strictEqual(f.subObraCoincideBusqueda({ nombre: "X" }, "2640000546"), false);
});

prueba("Pagos: filtros por número de factura y por importe", () => {
  const l = { factura: "00002-00000022", importe: 1276550, importeBruto: 1055000, transferencia: 1276550, efectivo: 0 };
  assert.strictEqual(f.lineaCoincideFiltrosPago(l, { factura: "22" }), true);
  assert.strictEqual(f.lineaCoincideFiltrosPago(l, { factura: "00000022" }), true);
  assert.strictEqual(f.lineaCoincideFiltrosPago(l, { factura: "23" }), false);
  assert.strictEqual(f.lineaCoincideFiltrosPago({ factura: "falta fc" }, { factura: "falta" }), true);
  assert.strictEqual(f.lineaCoincideFiltrosPago(l, { importe: "1.055.000" }), true);
  assert.strictEqual(f.lineaCoincideFiltrosPago(l, { importe: "1276" }), true);
  assert.strictEqual(f.lineaCoincideFiltrosPago(l, { importe: "999" }), false);
  assert.strictEqual(f.lineaCoincideFiltrosPago({ importe: 338800.5 }, { importe: "338.800,50" }), true);
  assert.strictEqual(f.lineaCoincideFiltrosPago(l, { factura: "22", importe: "1.055.000" }), true);
  assert.strictEqual(f.lineaCoincideFiltrosPago(l, {}), true);
});

prueba("Cashflow: ordenar filas de mayor a menor por una semana", () => {
  const v = { A: 0, B: 500, C: 0, D: 900, E: -10 };
  const L = ["A", "B", "C", "D", "E"];
  assert.strictEqual(f.ordenarPorSemana(L, (x) => v[x], "2026-12-18").join(""), "DBACE");
  assert.strictEqual(f.ordenarPorSemana(L, (x) => v[x], null), L);
});

prueba("Obras: MZ LATAM automático baja con los proveedores y nunca queda negativo", () => {
  assert.strictEqual(f.presupuestoMzLatamAutomatico(1000, 0, 0).real, 1000);
  assert.strictEqual(f.presupuestoMzLatamAutomatico(1000, 300, 400).original, 700);
  assert.strictEqual(f.presupuestoMzLatamAutomatico(1000, 300, 400).real, 600);
  assert.strictEqual(f.presupuestoMzLatamAutomatico(1000, 1200, 1500).real, 0);
  assert.strictEqual(f.presupuestoMzLatamAutomatico(null, 0, 0).real, 0);
  assert.strictEqual(f.esProveedorMzLatam("MZ LATAM"), true);
  assert.strictEqual(f.esProveedorMzLatam(" Mz  Latam "), true);
  assert.strictEqual(f.esProveedorMzLatam("MZ LATAM SRL"), false);
});

prueba("Cashflow: ajustes de semanas pasadas valen 0 y arranca en la semana con egresos sin pagar", () => {
  const v = { "Ajustes de la semana|11/12/2026": 500, "Ajustes de la semana|25/12/2026": 700 };
  assert.strictEqual(f.semanaActualCf("21/12/2026"), "25/12/2026");
  assert.strictEqual(f.ajusteSemana(v, "11/12/2026", "21/12/2026"), 0);
  assert.strictEqual(f.ajusteSemana(v, "25/12/2026", "21/12/2026"), 700);
  const eg = { "SUELDOS|04/12/2026": 100, "Ajustes de la semana|27/11/2026": 9, "CHEQUES|18/12/2026": 0 };
  const r = f.inicioCashflowConEgresosPendientes("25/12/2026", eg, "21/12/2026");
  assert.strictEqual(r.inicio, "04/12/2026");
  assert.strictEqual(r.cantidad, f.inicioCashflowConEgresosPendientes("25/12/2026", {}, "21/12/2026").cantidad + 3);
  assert.strictEqual(f.inicioCashflowConEgresosPendientes("08/01/2027", eg, "21/12/2026").inicio, "08/01/2027");
  // 192: un importe de una categoría borrada (no se ve) no hace arrancar antes
  const eg2 = { "BORRADA|04/09/2026": 100, "SUELDOS|11/12/2026": 5 };
  assert.strictEqual(f.inicioCashflowConEgresosPendientes("25/12/2026", eg2, "21/12/2026", ["SUELDOS"]).inicio, "11/12/2026");
  assert.strictEqual(f.inicioCashflowConEgresosPendientes("25/12/2026", { "BORRADA|04/09/2026": 100 }, "21/12/2026", ["SUELDOS"]).inicio, "25/12/2026");
});

prueba("OP: la línea marcada pagada después de la OP del día va en una OP aparte", () => {
  const l1 = { id: "a", cuit: "20-1-6", fechaPagado: "23-12-2026" }, l2 = { id: "b", cuit: "20-1-6", fechaPagado: "23-12-2026" };
  const ops = { "2016_2026-12-23": { estado: "creada", lineas: ["a"] } };
  assert.strictEqual(f.opDeLinea(ops, l1).estado, "creada");
  assert.strictEqual(f.opDeLinea(ops, l2).estado, "pendiente_aparte");
  ops["2016_2026-12-23#2"] = { estado: "creada", lineas: ["b"] };
  assert.strictEqual(f.opDeLinea(ops, l2), ops["2016_2026-12-23#2"]);
});

prueba("Cuentas en los importes: =13.000/4, mitad y mitad, porcentajes", () => {
  assert.strictEqual(f.evaluarCuenta("=13.000/4"), 3250);
  assert.strictEqual(f.evaluarCuenta("=454.960/2"), 227480);
  assert.strictEqual(f.evaluarCuenta("=(1.500+2.300)*2"), 7600);
  assert.strictEqual(f.evaluarCuenta("=50%*80.000"), 40000);
  assert.strictEqual(f.evaluarCuenta("1000x3"), 3000);
  assert.strictEqual(f.evaluarCuenta("=10/3"), 3.33);
  assert.strictEqual(f.evaluarCuenta("=1.234,5+0,5"), 1235);
  assert.strictEqual(f.evaluarCuenta("=13000/"), null);
  assert.strictEqual(f.evaluarCuenta("=alert(1)"), null);
  assert.ok(f.esCuenta("=5") && f.esCuenta("13.000/4") && f.esCuenta("100-20") && !f.esCuenta("-1000") && !f.esCuenta("13.000"));
});

console.log("Foto del comportamiento actual (" + Object.keys(casos).length + " funciones):");
const actual = {};
for (const [nombre, lista] of Object.entries(casos)) {
  assert.strictEqual(typeof f[nombre], "function", "No existe la función " + nombre);
  actual[nombre] = lista.map((args) => {
    try {
      return JSON.parse(JSON.stringify(f[nombre](...JSON.parse(JSON.stringify(args))) ?? null));
    } catch (e) {
      return { __error__: String(e.message) };
    }
  });
}
if (process.argv.includes("--foto")) {
  fs.writeFileSync(ARCHIVO_FOTO, JSON.stringify(actual, null, 1));
  console.log("  Foto guardada en " + ARCHIVO_FOTO);
} else {
  const foto = JSON.parse(fs.readFileSync(ARCHIVO_FOTO, "utf8"));
  for (const nombre of Object.keys(casos))
    prueba(nombre, () => assert.deepStrictEqual(actual[nombre], foto[nombre], "El resultado cambió respecto de la foto"));
}
console.log(fallas ? "\n" + fallas + " prueba(s) fallaron" : "\nTodas las pruebas pasaron");
process.exit(fallas ? 1 : 0);
