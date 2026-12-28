function useFloatingCfHeader(n) {
  const d = useRef(null),
    c = useRef(null),
    [p, g] = useState({ floating: false, left: 0, width: 0 });
  return (
    useEffect(() => {
      function C() {
        const f = d.current;
        if (!f) return;
        const F = f.getBoundingClientRect(),
          A = F.top < n && F.bottom > n;
        (g((k) => {
          const L = { floating: A, left: F.left, width: f.clientWidth };
          return k.floating === L.floating && k.left === L.left && k.width === L.width ? k : L;
        }),
          c.current && (c.current.scrollLeft = f.scrollLeft));
      }
      (C(), window.addEventListener("scroll", C, true), window.addEventListener("resize", C));
      const S = d.current;
      return (
        S && S.addEventListener("scroll", C),
        () => {
          (window.removeEventListener("scroll", C, true),
            window.removeEventListener("resize", C),
            S && S.removeEventListener("scroll", C));
        }
      );
    }, [n]),
    { scrollRef: d, innerRef: c, floating: p.floating, left: p.left, width: p.width }
  );
}
function esObjetivoInteractivo(n) {
  return !!(n && n.closest && n.closest("input, textarea, select, button, a"));
}
function attachDragScroll(n) {
  if (!n || n.__dragScrollAttached) return;
  n.__dragScrollAttached = true;
  let d = false,
    c = false,
    p = 0,
    g = 0;
  function C(f) {
    if (!d) return;
    const F = f.clientX - p;
    (!c && Math.abs(F) > 4 && ((c = true), (n.style.cursor = "grabbing"), (n.style.userSelect = "none")),
      c && ((n.scrollLeft = g - F), f.preventDefault()));
  }
  function S() {
    ((d = false),
      (c = false),
      (n.style.cursor = ""),
      (n.style.userSelect = ""),
      document.removeEventListener("mousemove", C),
      document.removeEventListener("mouseup", S));
  }
  n.addEventListener("mousedown", (f) => {
    f.button !== 0 ||
      esObjetivoInteractivo(f.target) ||
      ((d = true),
      (c = false),
      (p = f.clientX),
      (g = n.scrollLeft),
      document.addEventListener("mousemove", C),
      document.addEventListener("mouseup", S));
  });
}
const SCROLL_GROUPS = {};
function syncScrollGroup(name, el) {
  if (!el) return;
  const g = SCROLL_GROUPS[name] || (SCROLL_GROUPS[name] = new Set());
  for (const o of [...g]) o.isConnected || g.delete(o);
  if (el.__syncGroup === name && g.has(el)) return;
  const ref = [...g].find((o) => o !== el);
  (g.add(el),
    (el.__syncGroup = name),
    ref && (el.scrollLeft = ref.scrollLeft),
    el.addEventListener("scroll", () => {
      if (el.__esperado != null && Math.abs(el.scrollLeft - el.__esperado) < 1) {
        el.__esperado = null;
        return;
      }
      el.__esperado = null;
      for (const o of g)
        o !== el &&
          o.isConnected &&
          Math.abs(o.scrollLeft - el.scrollLeft) >= 1 &&
          ((o.scrollLeft = el.scrollLeft), (o.__esperado = o.scrollLeft));
    }));
}
function attachDragScrollProxy(n, d) {
  if (!n || n.__dragScrollAttached) return;
  n.__dragScrollAttached = true;
  let c = false,
    p = false,
    g = 0,
    C = 0;
  function S(F) {
    if (!c) return;
    const A = d(),
      k = F.clientX - g;
    (!p && Math.abs(k) > 4 && ((p = true), (n.style.cursor = "grabbing")),
      p && A && ((A.scrollLeft = C - k), F.preventDefault()));
  }
  function f() {
    ((c = false),
      (p = false),
      (n.style.cursor = ""),
      document.removeEventListener("mousemove", S),
      document.removeEventListener("mouseup", f));
  }
  n.addEventListener("mousedown", (F) => {
    if (F.button !== 0) return;
    const A = d();
    A &&
      ((c = true),
      (p = false),
      (g = F.clientX),
      (C = A.scrollLeft),
      document.addEventListener("mousemove", S),
      document.addEventListener("mouseup", f));
  });
}
function EgresoNombreEditable({ nombre, editable, onRename, onDelete }) {
  const [editando, setEditando] = useState(false),
    [valor, setValor] = useState(nombre),
    [error, setError] = useState("");
  const abrir = () => {
      (setValor(nombre), setError(""), setEditando(true));
    },
    cancelar = () => {
      (setEditando(false), setError(""));
    },
    guardar = () => {
      const nuevo = (valor || "").trim().toUpperCase();
      if (!nuevo || nuevo === nombre) return cancelar();
      const err = onRename(nuevo);
      err ? setError(err) : setEditando(false);
    };
  return editando
    ? React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: 2, width: "100%" } },
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: 4 } },
          React.createElement("input", {
            autoFocus: true,
            value: valor,
            onChange: (e) => {
              (setValor(e.target.value), setError(""));
            },
            onKeyDown: (e) => {
              e.key === "Enter" ? guardar() : e.key === "Escape" && cancelar();
            },
            style: { ...inputStyle, padding: "3px 6px", fontSize: 12, flex: 1, minWidth: 0, textTransform: "uppercase" },
          }),
          React.createElement(
            "button",
            {
              onClick: guardar,
              title: "Guardar nombre",
              style: { border: "none", background: "none", cursor: "pointer", color: GREEN, fontWeight: 700, fontSize: 13 },
            },
            "✓",
          ),
          React.createElement(
            "button",
            {
              onClick: cancelar,
              title: "Cancelar",
              style: { border: "none", background: "none", cursor: "pointer", color: MUTED, fontSize: 13 },
            },
            "✕",
          ),
        ),
        error && React.createElement("div", { style: { fontSize: 10.5, color: RED } }, error),
      )
    : React.createElement(
        React.Fragment,
        null,
        React.createElement(
          "span",
          { title: nombre, style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 } },
          nombre,
        ),
        editable &&
          React.createElement(
            "span",
            { style: { display: "flex", alignItems: "center", gap: 2, flexShrink: 0 } },
            React.createElement(
              "button",
              {
                onClick: abrir,
                title: "Cambiar nombre",
                style: { border: "none", background: "none", cursor: "pointer", color: MUTED },
              },
              React.createElement(Pencil, { size: 11 }),
            ),
            React.createElement(
              "button",
              {
                onClick: () => sinPermisoParaEliminar() || onDelete(),
                title: "Eliminar categoría",
                style: { border: "none", background: "none", cursor: "pointer", color: RED },
              },
              React.createElement(Trash2, { size: 11 }),
            ),
          ),
      );
}
// Sección 153: costo de una línea de venta simulada a partir del markup (pedido del usuario, 03/11/2026).
// Costo = venta ÷ (1 + MUP%). Sin markup cargado no hay costo. Ej.: venta 100.000.000 con MUP 30% → costo 76.923.077.
function costoSimulado(venta, markup) {
  const v = Number(venta) || 0,
    m = String(markup ?? "").trim() === "" ? null : Number(String(markup).replace(",", "."));
  if (!v || m == null || isNaN(m) || m <= -100) return 0;
  return v / (1 + m / 100);
}
function totalLineaSimulada(linea) {
  return Object.values((linea && linea.valores) || {}).reduce((t, x) => t + (Number(x) || 0), 0);
}
// Sección 155: venta total que se carga a mano en la línea (ej. 1.000.000). El costo se calcula sobre esa venta;
// si no se cargó, sobre la suma de las semanas.
function ventaBaseLineaSimulada(linea) {
  const v = Number(linea && linea.ventaTotal) || 0;
  return v || totalLineaSimulada(linea);
}
// Lo que falta cargar en semanas para llegar a la venta total (negativo: se cargó de más). null si no hay venta total.
function faltaCargarLineaSimulada(linea) {
  const v = Number(linea && linea.ventaTotal) || 0;
  return v ? v - totalLineaSimulada(linea) : null;
}
// Sección 154: costo de la línea repartido por semana. Con "en N semanas": costo total (venta total ÷ (1 + MUP))
// en partes iguales durante N semanas a partir de la primera semana con venta de la línea (pedido del usuario,
// 03/11/2026: "si me paga el 15 de diciembre, el primer costo va el 15 de diciembre"). Sin N: cada semana el costo
// de su venta. Devuelve { semana: costo }.
function costosSemanalesLinea(linea, semanas) {
  const r = {},
    sem = semanas || [],
    vals = (linea && linea.valores) || {},
    n = parseInt(String((linea && linea.semanasCosto) ?? "").trim(), 10);
  if (!(n > 0)) {
    sem.forEach((w) => {
      const c = costoSimulado(vals[w], linea && linea.markup);
      c && (r[w] = c);
    });
    return r;
  }
  const total = costoSimulado(ventaBaseLineaSimulada(linea), linea.markup),
    i0 = sem.findIndex((w) => (Number(vals[w]) || 0) !== 0);
  if (!total || i0 < 0) return r;
  for (let k = 0; k < n && i0 + k < sem.length; k++) r[sem[i0 + k]] = total / n;
  return r;
}
// Sección 145/146: imprimir una tabla de Cash (real o simulado) en PDF A3 apaisado, en bloques de 18 semanas.
// filas: [{ etiqueta, valores: [número|null por semana], negrita, fondo, notas: [texto chico por semana] }]
function imprimirTablaCashPdf({ titulo, info, semanas, filas, archivo, tablaFinal }) {
  if (!(window.jspdf && window.jspdf.jsPDF)) return alert("No se pudo cargar el generador de PDF. Probá recargar la página.");
  // Sección 146: A3 apaisado; los bloques de 18 semanas van uno debajo del otro (no uno por hoja), así se usan
  // menos hojas. Si un bloque no entra en lo que queda de la hoja, pasa a la siguiente.
  const doc = new window.jspdf.jsPDF({ orientation: "landscape", unit: "mm", format: "a3" }),
    ANCHO_HOJA = 420,
    ALTO_HOJA = 297,
    X0 = 10,
    ANCHO_ET = 52,
    POR_BLOQUE = Math.floor((ANCHO_HOJA - 2 * X0 - ANCHO_ET) / 19),
    ANCHO_COL = (ANCHO_HOJA - 2 * X0 - ANCHO_ET) / POR_BLOQUE,
    hoy = new Date(),
    fechaHoy = String(hoy.getDate()).padStart(2, "0") + "/" + String(hoy.getMonth() + 1).padStart(2, "0") + "/" + hoy.getFullYear(),
    bloques = Math.max(1, Math.ceil(semanas.length / POR_BLOQUE)),
    altoFila = (f) => (f.notas ? 9 : 6.5),
    // soloPrimerBloque: filas que van solo en el primer bloque de semanas (las líneas de clientes simulados).
    filasDe = (b) => filas.filter((f) => !f.soloPrimerBloque || b === 0),
    altoBloque = (b) => 7 + filasDe(b).reduce((a, f) => a + altoFila(f), 0) + 6;
  let hoja = 1,
    y = 0;
  const pie = () => {
      doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(130, 130, 130);
      doc.text("MZ LATAM · " + titulo + " · impreso el " + fechaHoy + " · hoja " + hoja, ANCHO_HOJA - X0, ALTO_HOJA - 5, { align: "right" });
    },
    nuevaHoja = () => {
      pie();
      doc.addPage();
      hoja++;
      y = 12;
    };
  doc.setFont("helvetica", "bold").setFontSize(14).setTextColor(30, 30, 30).text(titulo, X0, 14);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(110, 110, 110);
  y = 20;
  for (const t of info || []) doc.text(t, X0, y), (y += 4.8);
  y += 3;
  for (let b = 0; b < bloques; b++) {
    const idx0 = b * POR_BLOQUE,
      sems = semanas.slice(idx0, idx0 + POR_BLOQUE),
      ancho = ANCHO_ET + ANCHO_COL * sems.length;
    altoBloque(b) <= ALTO_HOJA - 12 && y + altoBloque(b) > ALTO_HOJA - 10 && nuevaHoja();
    const encabezado = () => {
      doc.setFillColor(239, 237, 231).rect(X0, y, ancho, 7, "F");
      doc.setFont("helvetica", "bold").setFontSize(8).setTextColor(60, 60, 60);
      doc.text(semanaLabelCorta(sems[0]) + " a " + semanaLabelCorta(sems[sems.length - 1]), X0 + 2, y + 4.8);
      sems.forEach((s, i) => doc.text("Sem. " + semanaLabelCorta(s), X0 + ANCHO_ET + ANCHO_COL * (i + 1) - 1.5, y + 4.8, { align: "right" }));
      y += 7;
    };
    encabezado();
    for (const f of filasDe(b)) {
      const alto = altoFila(f);
      // Un bloque más alto que la hoja (muchas líneas simuladas) sigue en la próxima con los títulos de las semanas.
      y + alto > ALTO_HOJA - 10 && (nuevaHoja(), encabezado());
      f.fondo && doc.setFillColor(...f.fondo).rect(X0, y, ancho, alto, "F");
      doc.setFont("helvetica", f.negrita ? "bold" : "normal").setFontSize(8.5).setTextColor(30, 30, 30);
      doc.text(doc.splitTextToSize(String(f.etiqueta), ANCHO_ET - 3)[0], X0 + 2, y + 4.4);
      doc.setFont("helvetica", f.negrita ? "bold" : "normal");
      sems.forEach((s, i) => {
        const v = f.valores[idx0 + i],
          xd = X0 + ANCHO_ET + ANCHO_COL * (i + 1) - 1.5;
        if (v == null || v === "") return;
        typeof v == "number" && v < 0 ? doc.setTextColor(176, 58, 46) : doc.setTextColor(30, 30, 30);
        doc.setFontSize(7.5).text(typeof v == "number" ? fmt(v) : String(v), xd, y + 4.4, { align: "right" });
        const n = f.notas && f.notas[idx0 + i];
        n && doc.setFontSize(5.6).setTextColor(176, 58, 46).text(n, xd, y + 7.6, { align: "right" });
      });
      doc.setDrawColor(225, 222, 214).setLineWidth(0.2).line(X0, y + alto, X0 + ancho, y + alto);
      y += alto;
    }
    y += 6;
  }
  if (tablaFinal) {
    const alto = 12 + 5 * tablaFinal.filas.length;
    y + alto > ALTO_HOJA - 10 && nuevaHoja();
    y += 2;
    doc.setFont("helvetica", "bold").setFontSize(10).setTextColor(30, 30, 30).text(tablaFinal.titulo, X0, y);
    y += 5;
    const anchos = tablaFinal.anchos;
    let x = X0;
    doc.setFontSize(8).setTextColor(90, 90, 90);
    tablaFinal.columnas.forEach((c, i) => (doc.text(c, i ? x + anchos[i] - 1.5 : x + 1, y, i ? { align: "right" } : undefined), (x += anchos[i])));
    y += 1.5;
    for (const fila of tablaFinal.filas) {
      y += 5;
      x = X0;
      doc.setFont("helvetica", fila.negrita ? "bold" : "normal").setTextColor(30, 30, 30);
      fila.celdas.forEach((c, i) => (doc.text(String(c), i ? x + anchos[i] - 1.5 : x + 1, y, i ? { align: "right" } : undefined), (x += anchos[i])));
    }
  }
  pie();
  doc.save(archivo + " " + fechaHoy.replace(/\//g, "-") + ".pdf");
}
// Sección 138: mapa de valores sin los importes tildados como pagados.
function sinPagados(m, pagados) {
  const p = pagados || {};
  if (!m || !Object.keys(p).length) return m || {};
  const o = {};
  for (const k in m) p[k] || (o[k] = m[k]);
  return o;
}
// Tilde chiquito "pagado" debajo de cada importe de Cashflow (solo si la celda tiene importe).
function TildePagadoCf({ clave, valor, pagados, setPagados, puedeEditar }) {
  const hay = valor !== "" && valor != null && Number(valor) !== 0,
    pag = !!(pagados || {})[clave];
  if (!hay && !pag) return null;
  return React.createElement(
    "label",
    {
      title: pag ? "Pagado: no cuenta en los totales ni en el saldo. Destildá para que vuelva a contar." : "Tildá cuando esté pagado (o cobrado): deja de contar en los totales y en el saldo",
      style: { display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 3, fontSize: 9.5, color: pag ? "#1A7F37" : MUTED, cursor: puedeEditar ? "pointer" : "default", marginTop: 1, userSelect: "none" },
    },
    React.createElement("input", {
      type: "checkbox",
      checked: pag,
      disabled: !puedeEditar,
      onChange: (e) => setPagados && setPagados((x) => {
        const o = { ...(x || {}) };
        e.target.checked ? (o[clave] = true) : delete o[clave];
        return o;
      }),
      style: { width: 11, height: 11, margin: 0, cursor: "inherit" },
    }),
    pag ? "pagado" : "pag.",
  );
}
// Sección 193: en Ingresos, además del nombre y RESTA, la columna TOTAL queda fija (left 380).
// Sección 190: en los paneles CASH y SIMULACIÓN DE CASH la columna de títulos de la izquierda queda fija
// al desplazar las semanas (las celdas de la primera columna pasan a "sticky"; las filas de ancho completo no).
// Sección 190: un comentario no se borra sin confirmar (botón "Borrar comentario" o guardarlo vacío).
function confirmarBorrarComentarioCf(texto) {
  return window.confirm("¿Seguro que querés borrar este comentario?" + (texto ? "\n\n\"" + String(texto).slice(0, 300) + "\"" : ""));
}
function fijarPrimeraColumnaCf(raiz) {
  if (!raiz) return;
  raiz.querySelectorAll("[data-fija-izq]").forEach((grid) => {
    const x0 = grid.getBoundingClientRect().left;
    for (const c of grid.children) {
      if (c.dataset.fijaListo) continue;
      const r = c.getBoundingClientRect();
      if (!r.width || r.left - x0 > 2 || r.width > 300) continue;
      c.dataset.fijaListo = "1";
      c.style.position = "sticky";
      c.style.left = "0px";
      c.style.zIndex = c.style.zIndex || "1";
      const bg = getComputedStyle(c).backgroundColor;
      (!bg || bg === "transparent" || bg === "rgba(0, 0, 0, 0)") && (c.style.background = "#fff");
    }
  });
}
function CashflowView({
  obras: n,
  facturas: d,
  proveedoresMap: c,
  pagosMap: p,
  canEdit: g,
  costoSubobrasMap: C,
  subCostoProveedoresMap: S,
  subCostoPagosMap: f,
  cfIngresosValores: FRaw,
  setCfIngresosValores: A,
  cfIngresosComentarios: k,
  setCfIngresosComentarios: L,
  cfIngresosCategorias: oe,
  setCfIngresosCategorias: ve,
  cfIngresosCategoriasValores: PRaw,
  setCfIngresosCategoriasValores: M,
  cfIngresosCategoriasComentarios: Pe,
  setCfIngresosCategoriasComentarios: ye,
  cfEgresosCategorias: Z,
  setCfEgresosCategorias: Ye,
  cfEgresosValores: eeRaw,
  setCfEgresosValores: lt,
  cfEgresosComentarios: ne,
  setCfEgresosComentarios: Be,
  cfSalidasValores: LeRaw,
  setCfSalidasValores: Lt,
  cfSaldoInicial: nt,
  setCfSaldoInicial: H,
  cfBancos: Ee,
  setCfBancos: Nt,
  cfSimulacionLineas: qt,
  setCfSimulacionLineas: po,
  cfSemanaInicio: oo,
  setCfSemanaInicio: Eo,
  cfDiasPagoCliente: Oo,
  setCfDiasPagoCliente: Bo,
  cfRegaliasPagadas: regPag = {},
  setCfRegaliasPagadas: setRegPag,
  cfPagados: pagadosCf = {},
  setCfPagados: setPagadosCf,
  navBarHeight: w,
  onGoToObra: Ne,
}) {
  // Sección 138: cada importe (fila + semana) se puede tildar como pagado y deja de contar en todas las cuentas.
  // *Raw = lo cargado (se ve y se edita en las celdas, se exporta e importa); F, P, ee, Le = sin lo pagado.
  const F = useMemo(() => sinPagados(FRaw, pagadosCf), [FRaw, pagadosCf]),
    P = useMemo(() => sinPagados(PRaw, pagadosCf), [PRaw, pagadosCf]),
    ee = useMemo(() => sinPagados(eeRaw, pagadosCf), [eeRaw, pagadosCf]),
    Le = useMemo(() => sinPagados(LeRaw, pagadosCf), [LeRaw, pagadosCf]),
    tildePagado = (clave, valor) =>
      React.createElement(TildePagadoCf, { clave, valor, pagados: pagadosCf, setPagados: setPagadosCf, puedeEditar: !!g });
  const at = { position: "sticky", top: w, zIndex: 2, background: "#fff" },
    dt = { position: "sticky", left: 0, zIndex: 1 },
    Gt = { ...at, left: 0, zIndex: 3 },
    vt = { position: "sticky", left: 260, zIndex: 1 },
    y = { ...vt, background: "#fff", zIndex: 3 },
    G = { background: "#fff", zIndex: 2 },
    te = { ...dt, background: "#fff", zIndex: 3 },
    V = useFloatingCfHeader(w),
    ut = useFloatingCfHeader(w),
    At = useFloatingCfHeader(w),
    go = {
      border: "none",
      outline: "none",
      background: "transparent",
      width: "100%",
      padding: "9px 2px",
      fontFamily: "inherit",
      color: TEXT,
    },
    [No, Jt] = useState(""),
    [ht, St] = useState(""),
    [zt, gn] = useState(null),
    [bn, sn] = useState(null),
    [fo, v] = useState("ingresos"),
    [E, K] = useState({}),
    [de, Bt] = useState(""),
    [Ft, Xe] = useState(""),
    [rt, Ct] = useState(""),
    // Sección 184: clic en una semana ordena las filas de mayor a menor por esa semana (por solapa).
    [ordSem, setOrdSem] = useState({}),
    [kt, Oe] = useState(null),
    [jt, q] = useState("");
  function Ae(s, b) {
    const R = s.id + "|" + b;
    (Oe({ clave: R, titulo: s.cliente + " · " + s.obra + " · Sem. " + semanaLabelCorta(b) }), q(k[R] || ""));
  }
  function Ve() {
    if (!kt) return;
    const s = jt.trim();
    if (!s && k[kt.clave] && !confirmarBorrarComentarioCf(k[kt.clave])) return;
    (L((b) => {
      const R = { ...b };
      return (s ? (R[kt.clave] = s) : delete R[kt.clave], R);
    }),
      Oe(null));
  }
  function bo() {
    kt &&
      confirmarBorrarComentarioCf(k[kt.clave]) &&
      (L((s) => {
        const b = { ...s };
        return (delete b[kt.clave], b);
      }),
      Oe(null));
  }
  const [l, I] = useState(null),
    [U, ce] = useState("");
  function me(s, b) {
    const R = s + "|" + b;
    (I({ clave: R, titulo: s + " · Sem. " + semanaLabelCorta(b) }), ce(ne[R] || ""));
  }
  function ge() {
    if (!l) return;
    const s = U.trim();
    if (!s && ne[l.clave] && !confirmarBorrarComentarioCf(ne[l.clave])) return;
    (Be((b) => {
      const R = { ...b };
      return (s ? (R[l.clave] = s) : delete R[l.clave], R);
    }),
      I(null));
  }
  function Ke() {
    l &&
      confirmarBorrarComentarioCf(ne[l.clave]) &&
      (Be((s) => {
        const b = { ...s };
        return (delete b[l.clave], b);
      }),
      I(null));
  }
  const [Y, se] = useState(null),
    [be, Ue] = useState("");
  function it(s, b) {
    const R = s + "|" + b;
    (se({ clave: R, titulo: s + " · Sem. " + semanaLabelCorta(b) }), Ue(Pe[R] || ""));
  }
  function pt() {
    if (!Y) return;
    const s = be.trim();
    if (!s && Pe[Y.clave] && !confirmarBorrarComentarioCf(Pe[Y.clave])) return;
    (ye((b) => {
      const R = { ...b };
      return (s ? (R[Y.clave] = s) : delete R[Y.clave], R);
    }),
      se(null));
  }
  function Io() {
    Y &&
      confirmarBorrarComentarioCf(Pe[Y.clave]) &&
      (ye((s) => {
        const b = { ...s };
        return (delete b[Y.clave], b);
      }),
      se(null));
  }
  const raizCfRef = useRef(null);
  const [Ot, no] = useState(false),
    Kt = useRef(Array.from({ length: 7 }, () => React.createRef())).current,
    ae = useMemo(() => {
      const x = inicioCashflowConEgresosPendientes(oo, ee, void 0, Z);
      return generarSemanas(x.inicio, x.cantidad);
    }, [oo, ee, Z]),
    regMap = useMemo(() => regaliasPorSemana(d, ae), [d, ae]),
    Qt = useMemo(() => {
      const s = fechaAObjetoDate(fechaHoyArgentinaDDMMAAAA());
      return d
        .filter((b) => b.status === "ADEUDA")
        .map((b) => {
          const R = normalizarFecha(b.fecha),
            j = fechaAObjetoDate(R),
            Q = j && s ? Math.round((s - j) / 864e5) : null;
          return {
            id: "f" + b.id,
            tipo: "Facturado (adeuda)",
            cliente: b.cliente,
            obra: b.obra,
            concepto: b.concepto || "FACTURA",
            nro: b.nro,
            fecha: R,
            importe: b.importe || 0,
            diasDesdeEmision: Q,
          };
        });
    }, [d]),
    lo = useMemo(
      () =>
        n
          .map((s) => {
            const b = d
                .filter((j) => j.cliente === s.cliente && j.obra === s.obra)
                .reduce((j, Q) => j + (Q.importe || 0), 0),
              R = s.ventaFinal - b;
            return { o: s, pendiente: R };
          })
          .filter((s) => s.pendiente > 1)
          .map(({ o: s, pendiente: b }) => ({
            id: "pf|" + s.cliente + "|" + s.obra,
            tipo: "Pendiente de facturar",
            cliente: s.cliente,
            obra: s.obra,
            obraFinalizada: s.status === "FINALIZADA",
            concepto: "PENDIENTE DE FACTURAR",
            nro: null,
            fecha: null,
            importe: b,
          })),
      [n, d],
    ),
    Wt = useMemo(() => [...Qt, ...lo], [Qt, lo]),
    tn = useMemo(() => Array.from(new Set(Wt.map((s) => s.cliente))).sort(), [Wt]);
  function Lo() {
    const s = { ...FRaw };
    let b = 0;
    const R = viernesDeLaSemana(/* @__PURE__ */ new Date());
    (Qt.forEach((j) => {
      if (Object.keys(FRaw).some((It) => It.indexOf(j.id + "|") === 0 && Number(FRaw[It]) > 0)) return;
      const J = fechaAObjetoDate(j.fecha);
      if (!J) return;
      const fe = Number(Oo[j.cliente]) || 30,
        ke = new Date(J);
      ke.setDate(ke.getDate() + fe);
      let We = viernesDeLaSemana(ke);
      We < R && (We = R);
      const wt = dateAFechaStr(We);
      ((s[j.id + "|" + wt] = j.importe), b++);
    }),
      lo.forEach((j) => {
        if (Object.keys(FRaw).some((fe) => fe.indexOf(j.id + "|") === 0 && Number(FRaw[fe]) > 0)) return;
        const J = j.importe / 3;
        ([30, 40, 50].forEach((fe) => {
          const ke = /* @__PURE__ */ new Date();
          ke.setDate(ke.getDate() + fe);
          let We = viernesDeLaSemana(ke);
          We < R && (We = R);
          const wt = dateAFechaStr(We);
          s[j.id + "|" + wt] = (Number(s[j.id + "|" + wt]) || 0) + J;
        }),
          b++);
      }),
      A(s),
      gn(b + " ítem(s) completado(s) automáticamente (los que ya tenían algo cargado a mano no se tocaron)."));
  }
  const B = useMemo(() => {
      const s = [];
      Object.entries(c).forEach(([R, j]) => {
        const [Q, J] = R.split("|"),
          fe = p[R] || [];
        j.forEach((ke) => {
          const We = fe.filter((It) => It.proveedor === ke.proveedor).reduce((It, et) => It + et.monto, 0),
            wt = (ke.presupuesto || 0) - We;
          wt > 1 &&
            s.push({
              id: R + "|" + ke.proveedor,
              ccId: "cc|" + R,
              cliente: Q,
              obra: J,
              proveedor: ke.proveedor,
              saldo: wt,
            });
        });
      });
      const b = "::subCosto::";
      return (
        Object.entries(S || {}).forEach(([R, j]) => {
          const Q = R.indexOf(b);
          if (Q < 0) return;
          const J = R.slice(0, Q),
            fe = Number(R.slice(Q + b.length)),
            [ke, We] = J.split("|"),
            wt = ((C[J] || [])[fe] || {}).nombre || "SUB OBRA",
            It = We + " · " + wt,
            et = (f || {})[R] || [];
          j.forEach((gt) => {
            const Ut = et.filter((Tt) => Tt.proveedor === gt.proveedor).reduce((Tt, ue) => Tt + ue.monto, 0),
              Yt = (gt.presupuesto || 0) - Ut;
            Yt > 1 &&
              s.push({
                id: R + "|" + gt.proveedor,
                ccId: "cc|" + R,
                cliente: ke,
                obra: It,
                proveedor: gt.proveedor,
                saldo: Yt,
              });
          });
        }),
        n.forEach((R) => {
          if (R.cliente !== "WU" || !(R.mzLatamVirtualSaldo > 1)) return;
          const j = obraKey(R.cliente, R.obra);
          s.push({
            id: j + "|MZ LATAM (estimado)",
            ccId: "cc|" + j,
            cliente: R.cliente,
            obra: R.obra,
            proveedor: "MZ LATAM (estimado)",
            saldo: R.mzLatamVirtualSaldo,
            esVirtualMzLatam: true,
          });
        }),
        s
      );
    }, [c, p, S, f, C, n]),
    re = useMemo(() => {
      const s = {};
      return (
        B.forEach((b) => {
          (s[b.ccId] || (s[b.ccId] = { ccId: b.ccId, cliente: b.cliente, obra: b.obra, saldo: 0, proveedores: [] }),
            (s[b.ccId].saldo += b.saldo),
            s[b.ccId].proveedores.push(b));
        }),
        Object.values(s).sort((b, R) => R.saldo - b.saldo)
      );
    }, [B]),
    ot = useMemo(() => {
      const s = de.trim().toLowerCase();
      return s
        ? Wt.filter(
            (b) =>
              (b.cliente || "").toLowerCase().includes(s) ||
              (b.obra || "").toLowerCase().includes(s) ||
              (b.tipo || "").toLowerCase().includes(s),
          )
        : Wt;
    }, [Wt, de]),
    Ht = useMemo(() => {
      const s = Ft.trim().toLowerCase();
      return s ? Z.filter((b) => b.toLowerCase().includes(s)) : Z;
    }, [Z, Ft]),
    $t = useMemo(() => {
      const s = rt.trim().toLowerCase();
      return s
        ? re.filter(
            (b) =>
              (b.cliente || "").toLowerCase().includes(s) ||
              (b.obra || "").toLowerCase().includes(s) ||
              b.proveedores.some((R) => (R.proveedor || "").toLowerCase().includes(s)),
          )
        : re;
    }, [re, rt]),
    eo = useMemo(
      () =>
        ae.map((s) => {
          const b = Wt.reduce((ke, We) => ke + (Number(F[We.id + "|" + s]) || 0), 0),
            R = oe.reduce((ke, We) => ke + (Number(P[We + "|" + s]) || 0), 0),
            j = b + R,
            Q = Z.reduce((ke, We) => ke + (Number(ee[We + "|" + s]) || 0), 0),
            J = re.reduce((ke, We) => ke + Do(We, s), 0),
            fe = Q + J + regaliaPendiente(regMap, regPag, s) + ajusteSemana(ee, s);
          return { semana: s, ingresos: j, egresos: fe, neto: j - fe };
        }),
      [ae, Wt, F, oe, P, Z, ee, re, Le, regMap, regPag],
    ),
    // Sección 137: lo cargado en semanas anteriores a la primera que se ve sigue pendiente (hasta que se borre)
    // y entra en el saldo. Así el saldo de cada semana es el mismo mirando desde cualquier semana.
    previas = useMemo(() => {
      const ss = semanasAnterioresConDatos([F, P, ee, Le], ae[0]);
      let ingresos = 0,
        egresos = 0;
      for (const s of ss) {
        ingresos += Wt.reduce((ke, We) => ke + (Number(F[We.id + "|" + s]) || 0), 0) + oe.reduce((ke, We) => ke + (Number(P[We + "|" + s]) || 0), 0);
        egresos += Z.reduce((ke, We) => ke + (Number(ee[We + "|" + s]) || 0), 0) + re.reduce((ke, We) => ke + Do(We, s), 0) + ajusteSemana(ee, s);
      }
      return { semanas: ss, ingresos, egresos, neto: ingresos - egresos };
    }, [ae, Wt, F, oe, P, Z, ee, re, Le]),
    vo = useMemo(() => {
      let s = (Number(nt) || 0) + previas.neto;
      return eo.map((b) => ((s += b.neto), s));
    }, [eo, nt, previas]),
    qo = useMemo(() => Ee.reduce((s, b) => s + (Number(b.acuerdo) || 0), 0), [Ee]),
    ao = useMemo(() => Ee.reduce((s, b) => s + (Number(b.utilizado) || 0), 0), [Ee]),
    Fo = useMemo(() => qo - ao, [qo, ao]);
  function zo() {
    Nt((s) => [
      ...s,
      {
        id: "banco_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
        nombre: "",
        acuerdo: "",
        utilizado: "",
      },
    ]);
  }
  function Ho(s, b, R) {
    Nt((j) => j.map((Q) => (Q.id === s ? { ...Q, [b]: R } : Q)));
  }
  function nn(s) {
    Nt((b) => b.filter((R) => R.id !== s));
  }
  const [Zt, Uo] = useState(false);
  function pn() {
    (po((s) => [
      ...s,
      { id: "sim_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7), nombre: "", valores: {} },
    ]),
      Uo(true));
  }
  function yn(s, b) {
    po((R) => R.map((j) => (j.id === s ? { ...j, nombre: b } : j)));
  }
  function _e(s, b, R) {
    po((j) => j.map((Q) => (Q.id === s ? { ...Q, valores: { ...Q.valores, [b]: R } } : Q)));
  }
  function setMupSim(s, b) {
    po((R) => R.map((j) => (j.id === s ? { ...j, markup: b } : j)));
  }
  function setVentaSim(s, b) {
    po((R) => R.map((j) => (j.id === s ? { ...j, ventaTotal: b } : j)));
  }
  function setSemCostoSim(s, b) {
    po((R) => R.map((j) => (j.id === s ? { ...j, semanasCosto: b } : j)));
  }
  function xt(s) {
    po((b) => b.filter((R) => R.id !== s));
  }
  function we(s, b, R) {
    const j = (s.clipboardData || window.clipboardData).getData("text");
    if (!j) return;
    s.preventDefault();
    const J = j
      .replace(/\r/g, "")
      .split(
        `
`,
      )
      .filter((fe, ke, We) => !(ke === We.length - 1 && fe === ""))
      .map((fe) => fe.split("	"));
    po((fe) => {
      const ke = fe.map((We) => ({ ...We, valores: { ...We.valores } }));
      return (
        J.forEach((We, wt) => {
          const It = ke[R + wt];
          It &&
            We.forEach((et, gt) => {
              const Ut = ae[b + gt];
              if (!Ut) return;
              const Yt = et
                .trim()
                .replace(/\./g, "")
                .replace(",", ".")
                .replace(/[^0-9.\-]/g, "");
              Yt !== "" && (It.valores[Ut] = Yt);
            });
        }),
        ke
      );
    });
  }
  const Mo = useMemo(() => {
      const s = {};
      return (
        ae.forEach((b) => {
          s[b] = qt.reduce((R, j) => R + (Number(j.valores[b]) || 0), 0);
        }),
        s
      );
    }, [ae, qt]),
    // Sección 153: costo de cada línea simulada (venta ÷ (1 + MUP)), en la misma semana que la venta. Resta como egreso.
    costosLinea = useMemo(() => Object.fromEntries(qt.map((j) => [j.id, costosSemanalesLinea(j, ae)])), [ae, qt]),
    CoSim = useMemo(() => {
      const s = {};
      return (
        ae.forEach((b) => {
          s[b] = qt.reduce((R, j) => R + ((costosLinea[j.id] || {})[b] || 0), 0);
        }),
        s
      );
    }, [ae, qt, costosLinea]),
    hayCostoSim = qt.some((j) => costoSimulado(ventaBaseLineaSimulada(j), j.markup) > 0),
    // Sección 145: el saldo con simulación arranca igual que el real (incluye lo arrastrado de semanas anteriores).
    Yo = useMemo(() => {
      let s = (Number(nt) || 0) + previas.neto;
      return eo.map((b) => ((s += b.neto + (Mo[b.semana] || 0) - (CoSim[b.semana] || 0)), s));
    }, [eo, nt, Mo, CoSim, previas]);
  // Sección 145: imprimir el Cash real y la simulación (pedido del usuario, 28/10/2026).
  const ZEBRA_PDF = [246, 243, 236],
    acuerdoFaltan = (saldos) => saldos.map((x) => { const u = Math.max(-x, 0); return u > Fo ? "falta " + fmt(u - Fo) : ""; }),
    infoCash = () => [
      "Saldo inicial (caja y bancos hoy): " + fmt(Number(nt) || 0) + "   ·   Acuerdo total disponible: " + fmt(Fo),
      ...(previas.semanas.length ? ["Incluye lo cargado en semanas anteriores: ingresos " + fmt(previas.ingresos) + " · egresos " + fmt(previas.egresos)] : []),
    ];
  function imprimirCashReal() {
    imprimirTablaCashPdf({
      titulo: "Cashflow real",
      info: infoCash(),
      semanas: ae,
      archivo: "Cashflow real",
      filas: [
        { etiqueta: "Ingresos", valores: eo.map((x) => x.ingresos) },
        { etiqueta: "Egresos", valores: eo.map((x) => x.egresos), fondo: ZEBRA_PDF },
        { etiqueta: "Neto semanal", valores: eo.map((x) => x.neto), negrita: true },
        { etiqueta: "Saldo acumulado", valores: vo, negrita: true, fondo: ZEBRA_PDF },
        { etiqueta: "Caja", valores: vo.map((x) => Math.max(x, 0)) },
        { etiqueta: "Utilizar acuerdo", valores: vo.map((x) => Math.max(-x, 0)), notas: acuerdoFaltan(vo), fondo: ZEBRA_PDF },
      ],
      tablaFinal: Ee.length
        ? {
            titulo: "Bancos",
            columnas: ["Banco", "Acuerdo", "Usado", "Disponible"],
            anchos: [60, 35, 35, 35],
            filas: [
              ...Ee.map((b) => ({ celdas: [b.nombre || "—", fmt(Number(b.acuerdo) || 0), fmt(Number(b.utilizado) || 0), fmt((Number(b.acuerdo) || 0) - (Number(b.utilizado) || 0))] })),
              { negrita: true, celdas: ["TOTAL", fmt(qo), fmt(ao), fmt(Fo)] },
            ],
          }
        : null,
    });
  }
  function imprimirCashSimulado() {
    imprimirTablaCashPdf({
      titulo: "Cashflow simulado",
      info: [...infoCash(), "Ingresos simulados: líneas hipotéticas que se suman al cashflow real (no modifican los ingresos ni egresos reales)."],
      semanas: ae,
      archivo: "Cashflow simulado",
      filas: [
        // Pedido del usuario: las líneas de clientes simulados solo en el primer bloque de semanas.
        ...qt.flatMap((l, i) => [
          { etiqueta: (l.nombre || "(sin nombre)") + (Number(l.ventaTotal) ? " · venta " + fmt(Number(l.ventaTotal)) : "") + " · cargado " + fmt(totalLineaSimulada(l)) + (faltaCargarLineaSimulada(l) ? " · falta " + fmt(faltaCargarLineaSimulada(l)) : ""), valores: ae.map((s) => Number(l.valores[s]) || null), fondo: i % 2 ? ZEBRA_PDF : null, soloPrimerBloque: true },
          ...(costoSimulado(ventaBaseLineaSimulada(l), l.markup) > 0
            ? [{ etiqueta: "   Costo (MUP " + l.markup + "%" + (parseInt(l.semanasCosto, 10) > 0 ? ", en " + parseInt(l.semanasCosto, 10) + " semanas" : "") + ") · total -" + fmt(costoSimulado(ventaBaseLineaSimulada(l), l.markup)), valores: ae.map((s) => ((costosSemanalesLinea(l, ae)[s] || 0) ? -costosSemanalesLinea(l, ae)[s] : null)), fondo: i % 2 ? ZEBRA_PDF : null, soloPrimerBloque: true }]
            : []),
        ]),
        { etiqueta: "TOTAL INGRESOS SIMULADOS · " + fmt(ae.reduce((t, w) => t + (Mo[w] || 0), 0)), valores: ae.map((s) => Mo[s] || 0), negrita: true, fondo: [241, 233, 210] },
        ...(hayCostoSim
          ? [
              { etiqueta: "TOTAL COSTOS SIMULADOS · -" + fmt(ae.reduce((t, w) => t + (CoSim[w] || 0), 0)), valores: ae.map((s) => -(CoSim[s] || 0)), negrita: true },
              { etiqueta: "NETO SIMULADO · " + fmt(ae.reduce((t, w) => t + (Mo[w] || 0) - (CoSim[w] || 0), 0)), valores: ae.map((s) => (Mo[s] || 0) - (CoSim[s] || 0)), negrita: true, fondo: [241, 233, 210] },
            ]
          : []),
        { etiqueta: "Saldo acumulado (real)", valores: vo },
        { etiqueta: "Saldo acumulado (con simulación)", valores: Yo, negrita: true, fondo: ZEBRA_PDF },
        { etiqueta: "Utilizar acuerdo (con simulación)", valores: Yo.map((x) => Math.max(-x, 0)), notas: acuerdoFaltan(Yo) },
      ],
    });
  }
  const botonImprimir = (fn, titulo) =>
    React.createElement(
      "button",
      { onClick: fn, style: { ...smallBtnGhost, marginLeft: 10, fontWeight: 600 }, title: titulo },
      "🖨 Imprimir",
    );
  function yo(s, b) {
    let R = 0;
    return (
      Object.keys(s).forEach((j) => {
        j.indexOf(b + "|") === 0 && (R += Number(s[j]) || 0);
      }),
      R
    );
  }
  function alternarOrdSem(tab, sem) {
    setOrdSem((x) => ({ ...x, [tab]: x[tab] === sem ? null : sem }));
  }
  function Do(s, b) {
    const R = Number(Le[s.ccId + "|" + b]) || 0,
      j = s.proveedores.reduce((Q, J) => Q + (Number(Le[J.id + "|" + b]) || 0), 0),
      hayProv = s.proveedores.some((J) => (Number(Le[J.id + "|" + b]) || 0) !== 0);
    // Con importes positivos se toma el mayor entre la fila de la obra y la suma de sus proveedores
    // (son dos formas de cargar lo mismo). Si hay un negativo, antes se perdía en ese "mayor" y no
    // restaba (Sección 88): ahora manda la suma de proveedores si hay alguno cargado, si no la obra.
    return R >= 0 && j >= 0 ? Math.max(R, j) : hayProv ? j : R;
  }
  function dn(s) {
    const b = /* @__PURE__ */ new Set(),
      R = s.ccId + "|";
    Object.keys(Le).forEach((Q) => {
      (Q.indexOf(R) === 0 && b.add(Q.slice(R.length)),
        s.proveedores.forEach((J) => {
          const fe = J.id + "|";
          Q.indexOf(fe) === 0 && b.add(Q.slice(fe.length));
        }));
    });
    let j = 0;
    return (
      b.forEach((Q) => {
        j += Do(s, Q);
      }),
      j
    );
  }
  function Fn() {
    // Sección 139: además de las semanas que se ven, las semanas anteriores que tienen algo cargado.
    const semX = [...semanasAnterioresConDatos([FRaw, PRaw, eeRaw, LeRaw], ae[0]), ...ae];
    const s = XLSX.utils.book_new(),
      b = ["ID", "Cliente", "Centro de Costo", "Tipo", "N° Factura", "Importe Total", ...semX],
      R = b.length - semX.length,
      j = Wt.map((et) => [
        et.id,
        et.cliente,
        et.obra,
        et.tipo,
        et.nro || "",
        et.importe,
        ...semX.map((gt) => Number(FRaw[et.id + "|" + gt]) || 0 || ""),
      ]),
      Q = XLSX.utils.aoa_to_sheet([b, ...j]);
    (Wt.forEach((et, gt) => {
      semX.forEach((Ut, Yt) => {
        const Tt = k[et.id + "|" + Ut];
        if (!Tt) return;
        const ue = XLSX.utils.encode_cell({ r: gt + 1, c: R + Yt });
        (Q[ue] || (Q[ue] = { t: "s", v: "" }), (Q[ue].c = [{ a: "MIA", t: Tt }]), (Q[ue].c.hidden = true));
      });
    }),
      XLSX.utils.book_append_sheet(s, Q, "Ingresos"));
    const J = ["Categoría", ...semX],
      fe = J.length - semX.length,
      ke = Z.map((et) => [et, ...semX.map((gt) => Number(eeRaw[et + "|" + gt]) || 0 || "")]),
      We = XLSX.utils.aoa_to_sheet([J, ...ke]);
    (Z.forEach((et, gt) => {
      semX.forEach((Ut, Yt) => {
        const Tt = ne[et + "|" + Ut];
        if (!Tt) return;
        const ue = XLSX.utils.encode_cell({ r: gt + 1, c: fe + Yt });
        (We[ue] || (We[ue] = { t: "s", v: "" }), (We[ue].c = [{ a: "MIA", t: Tt }]), (We[ue].c.hidden = true));
      });
    }),
      XLSX.utils.book_append_sheet(s, We, "Egresos"));
    const wt = ["ID", "Cliente", "Centro de Costo", "Proveedor", "Saldo", ...semX],
      It = [];
    (re.forEach((et) => {
      (It.push([
        et.ccId,
        et.cliente,
        et.obra,
        "",
        et.saldo,
        ...semX.map((gt) => Number(LeRaw[et.ccId + "|" + gt]) || 0 || ""),
      ]),
        et.proveedores.forEach((gt) => {
          It.push([
            gt.id,
            gt.cliente,
            gt.obra,
            gt.proveedor,
            gt.saldo,
            ...semX.map((Ut) => Number(LeRaw[gt.id + "|" + Ut]) || 0 || ""),
          ]);
        }));
    }),
      XLSX.utils.book_append_sheet(s, XLSX.utils.aoa_to_sheet([wt, ...It]), "Salidas Semanales"),
      descargarLibroXlsx(s, "cashflow_" + fechaConGuiones(dateAFechaStr(/* @__PURE__ */ new Date())) + ".xlsx"));
  }
  // Sección 142: importar el Excel de Cashflow. Lee con leerHojaCashflow (tolerante a cómo se cargó el Excel),
  // arma todos los cambios, pide confirmación si va a borrar importes cargados, y recién ahí los aplica.
  async function Yn(s) {
    try {
      const R = XLSX.read(await s.arrayBuffer(), { type: "array", cellDates: true }),
        eq = (a, b) => textoComparableCf(a) === textoComparableCf(b),
        avisos = [],
        invalidos = [],
        noUbicadas = [],
        nuevosIng = { ...FRaw },
        nuevosComIng = { ...k },
        nuevosEgr = { ...eeRaw },
        nuevosComEgr = { ...ne },
        nuevasCats = [],
        nuevosSal = { ...LeRaw };
      let nIng = 0,
        nEgr = 0,
        nSal = 0,
        nComI = 0,
        nComE = 0,
        borra = 0,
        carga = 0;
      const poner = (mapa, clave, valor) => {
          const antes = mapa[clave];
          valor === null
            ? antes !== undefined && antes !== "" && Number(antes) !== 0 && (borra++, (mapa[clave] = ""))
            : (Number(antes) !== valor && carga++, (mapa[clave] = valor));
        },
        hoja = (nombres, clave, titulo) => {
          const h = hojaDeLibroCashflow(R, nombres);
          if (!h) return null;
          const l = leerHojaCashflow(h.ws, clave);
          l.filaTitulos > 1 && avisos.push(titulo + ": los títulos están en la fila " + l.filaTitulos);
          l.corregidas && avisos.push(titulo + ": " + l.corregidas + " columna(s) con fecha que no es viernes se tomaron en su semana");
          l.repetidas.length && avisos.push(titulo + ": semanas repetidas en dos columnas (se sumaron): " + [...new Set(l.repetidas)].map(semanaLabelCorta).join(", "));
          l.noReconocidas.length && avisos.push(titulo + ": columna(s) que parecen fecha pero no se entienden (no se cargaron): " + l.noReconocidas.slice(0, 5).join(", "));
          if (!l.semanas.length) {
            avisos.push(titulo + ": no se reconoció ninguna semana en los títulos de las columnas, no se cambió nada en esa hoja");
            return null;
          }
          for (const f of l.filas) for (const x of f.invalidos) invalidos.push(titulo + " fila " + f.filaExcel + " (" + semanaLabelCorta(x.semana) + "): \"" + String(x.texto).slice(0, 20) + "\"");
          return l;
        };
      const lI = hoja(["Ingresos"], "ID", "Ingresos");
      if (lI)
        for (const f of lI.filas) {
          const d = f.datos,
            id = d.ID != null ? String(d.ID).trim() : "";
          let fila = id ? Wt.find((x) => x.id === id) : null;
          fila ||
            (fila = Wt.find(
              (x) =>
                eq(x.cliente, d.Cliente) && eq(x.obra, d["Centro de Costo"]) && eq(x.tipo, d.Tipo) && eq(x.nro || "", d["N° Factura"] != null ? d["N° Factura"] : ""),
            ));
          if (!fila) {
            noUbicadas.push("Ingresos fila " + f.filaExcel);
            continue;
          }
          for (const [sem, v] of Object.entries(f.semanas)) poner(nuevosIng, fila.id + "|" + sem, v);
          for (const sem of lI.semanas) {
            const c = f.comentarios[sem],
              kk = fila.id + "|" + sem;
            c ? ((nuevosComIng[kk] = c), nComI++) : delete nuevosComIng[kk];
          }
          nIng++;
        }
      const lE = hoja(["Egresos"], "Categoría", "Egresos");
      if (lE) {
        const usadas = new Set();
        for (const f of lE.filas) {
          const nombre = String(f.datos["Categoría"] || "").replace(/\s+/g, " ").trim().toUpperCase();
          if (!nombre) {
            noUbicadas.push("Egresos fila " + f.filaExcel + " (sin categoría)");
            continue;
          }
          let cat = Z.find((x) => eq(x, nombre)) || nuevasCats.find((x) => eq(x, nombre));
          cat || ((cat = nombre), nuevasCats.push(nombre));
          usadas.has(cat) && avisos.push("Egresos: la categoría " + cat + " está repetida (vale la última fila)");
          usadas.add(cat);
          for (const [sem, v] of Object.entries(f.semanas)) poner(nuevosEgr, cat + "|" + sem, v);
          for (const sem of lE.semanas) {
            const c = f.comentarios[sem],
              kk = cat + "|" + sem;
            c ? ((nuevosComEgr[kk] = c), nComE++) : delete nuevosComEgr[kk];
          }
          nEgr++;
        }
      }
      const lS = hoja(["Salidas Semanales", "Salidas", "Salidas Semanal"], "ID", "Salidas Semanales");
      if (lS)
        for (const f of lS.filas) {
          const d = f.datos,
            id = d.ID != null ? String(d.ID).trim() : "";
          let clave = null;
          if (id) for (const cc of re) cc.ccId === id ? (clave = id) : cc.proveedores.some((p) => p.id === id) && (clave = id);
          if (!clave) {
            const cc = re.find((x) => eq(x.cliente, d.Cliente) && eq(x.obra, d["Centro de Costo"]));
            if (cc) {
              if (!String(d.Proveedor || "").trim()) clave = cc.ccId;
              else {
                const p = cc.proveedores.find((x) => eq(x.proveedor, d.Proveedor));
                p && (clave = p.id);
              }
            }
          }
          if (!clave) {
            noUbicadas.push("Salidas fila " + f.filaExcel);
            continue;
          }
          for (const [sem, v] of Object.entries(f.semanas)) poner(nuevosSal, clave + "|" + sem, v);
          nSal++;
        }
      if (!lI && !lE && !lS && !avisos.length)
        return sn("⚠️ El archivo no tiene hojas Ingresos, Egresos ni Salidas Semanales: no se cambió nada.");
      if (
        borra > 0 &&
        !window.confirm(
          "Este Excel va a BORRAR " + borra + " importe(s) que hoy están cargados (en el Excel esas celdas están vacías) y va a cargar o cambiar " + carga + ".\n\n¿Seguir?",
        )
      )
        return sn("Importación cancelada: no se cambió nada.");
      lI && (A(nuevosIng), L(nuevosComIng));
      lE && (lt(nuevosEgr), Be(nuevosComEgr), nuevasCats.length && Ye([...Z, ...nuevasCats]));
      lS && Lt(nuevosSal);
      sn(
        "Importado: " + nIng + " ingreso(s), " + nEgr + " categoría(s) de egresos" + (nuevasCats.length ? " (" + nuevasCats.length + " nueva(s): " + nuevasCats.slice(0, 6).join(", ") + ")" : "") +
          ", " + nSal + " salida(s) semanal(es) actualizadas" + (nComI ? ", " + nComI + " comentario(s) de Ingresos" : "") + (nComE ? ", " + nComE + " comentario(s) de Egresos" : "") +
          ". " + carga + " importe(s) cargados o cambiados" + (borra ? ", " + borra + " borrados" : "") + "." +
          (noUbicadas.length ? " " + noUbicadas.length + " fila(s) no se pudieron ubicar (revisá que el Cliente/Centro de Costo/Proveedor existan en MIA): " + noUbicadas.slice(0, 6).join(", ") + "." : "") +
          (invalidos.length ? " ⚠️ " + invalidos.length + " celda(s) con texto que no es un importe (no se cargaron ni se borró lo que había): " + invalidos.slice(0, 5).join("; ") + "." : "") +
          (avisos.length ? " ⚠️ " + avisos.join(" · ") + "." : ""),
      );
    } catch (e) {
      sn("No se pudo leer el archivo" + (e && e.message ? ": " + e.message : "") + ".");
    }
  }
  function vn(s, b, R, j, Q, J) {
    const fe = (s.clipboardData || window.clipboardData).getData("text");
    if (!fe) return;
    s.preventDefault();
    const We = fe
      .replace(/\r/g, "")
      .split(
        `
`,
      )
      .filter((wt, It, et) => !(It === et.length - 1 && wt === ""))
      .map((wt) => wt.split("	"));
    J((wt) => {
      const It = { ...wt };
      return (
        We.forEach((et, gt) => {
          const Ut = b[Q + gt];
          if (!Ut) return;
          const Yt = R(Ut);
          et.forEach((Tt, ue) => {
            const So = ae[j + ue];
            if (!So) return;
            // Sección 142: el importe pegado se lee igual que al importar ("$ 1.234,5", "1,234.5", "(1.000)").
            const Wo = numeroDeCeldaCashflow(Tt);
            Wo.valor != null && (It[Yt + "|" + So] = Wo.valor);
          });
        }),
        It
      );
    });
  }
  const Wn = useMemo(() => {
    const s = ae.map((J, fe) => ({
        semana: semanaLabelCorta(J),
        ingresos: eo[fe].ingresos,
        egresos: eo[fe].egresos,
        neto: eo[fe].neto,
        saldoAcum: vo[fe],
      })),
      b = s.map((J) => ({ semana: J.semana, saldo: J.saldoAcum })),
      R = Ee.map((J) => ({
        nombre: J.nombre,
        acuerdo: Number(J.acuerdo) || 0,
        utilizado: Number(J.utilizado) || 0,
        disponible: (Number(J.acuerdo) || 0) - (Number(J.utilizado) || 0),
      })),
      j = Wt.map((J) => ({ ...J, resta: J.importe - yo(F, J.id) }))
        .filter((J) => J.resta > 0.5)
        .sort((J, fe) => fe.resta - J.resta)
        .slice(0, 10),
      Q = re
        .map((J) => ({ ...J, resta: J.saldo - dn(J) }))
        .filter((J) => J.resta > 0.5)
        .sort((J, fe) => fe.resta - J.resta)
        .slice(0, 10);
    return {
      fechaGeneracion: dateAFechaStr(/* @__PURE__ */ new Date()),
      semanas: ae,
      filasSemanales: s,
      chartSemanas: b,
      saldoInicial: Number(nt) || 0,
      totalIngresos: eo.reduce((J, fe) => J + fe.ingresos, 0),
      totalEgresos: eo.reduce((J, fe) => J + fe.egresos, 0),
      saldoFinal: vo.length > 0 ? vo[vo.length - 1] : Number(nt) || 0,
      pendienteAsignarIngresos: Wt.reduce((J, fe) => J + (fe.importe - yo(F, fe.id)), 0),
      pendienteAsignarSalidas: re.reduce((J, fe) => J + (fe.saldo - dn(fe)), 0),
      totalAcuerdoBancos: qo,
      totalUtilizadoBancos: ao,
      totalDisponibleBancos: Fo,
      bancos: R,
      topIngresosPendientes: j,
      topSalidasPendientes: Q,
      // Sección 178: el mismo detalle semanal con el cash simulado (solo si hay líneas simuladas).
      haySimulacion: qt.length > 0,
      // Sección 180: qué se simula (cliente, venta y markup de cada línea).
      lineasSim: qt.map((l) => ({ nombre: l.nombre || "(sin nombre)", venta: ventaBaseLineaSimulada(l), markup: Number(l.markup) || 0 })),
      filasSimuladas: ae.map((J, fe) => {
        const ing = eo[fe].ingresos + (Mo[J] || 0),
          egr = eo[fe].egresos + (CoSim[J] || 0);
        return { semana: semanaLabelCorta(J), ingresos: ing, egresos: egr, neto: ing - egr, saldoReal: vo[fe], saldoSim: Yo[fe] };
      }),
      totalVentasSim: ae.reduce((J, fe) => J + (Mo[fe] || 0), 0),
      totalCostosSim: ae.reduce((J, fe) => J + (CoSim[fe] || 0), 0),
      saldoFinalSim: Yo.length > 0 ? Yo[Yo.length - 1] : Number(nt) || 0,
    };
  }, [ae, eo, vo, nt, Ee, qo, ao, Fo, Wt, F, re, Le, qt, Mo, CoSim, Yo]);
  async function Zo() {
    if (!(window.html2canvas && window.jspdf)) {
      alert("No se pudo cargar el generador de PDF. Probá recargar la página.");
      return;
    }
    no(true);
    try {
      await new Promise((J) => setTimeout(J, 50));
      const { jsPDF: s } = window.jspdf,
        b = 1280,
        R = 720,
        j = new s({ orientation: "landscape", unit: "px", format: [b, R] });
      for (let J = 0; J < Kt.length; J++) {
        const fe = Kt[J].current;
        if (!fe) continue;
        const We = (await window.html2canvas(fe, { scale: 2, backgroundColor: "#ffffff", logging: false })).toDataURL(
          "image/png",
        );
        (J > 0 && j.addPage([b, R], "landscape"), j.addImage(We, "PNG", 0, 0, b, R));
      }
      const Q = j.output("blob");
      await ofrecerDescarga("cash_" + Wn.fechaGeneracion.replace(/\//g, "-") + ".pdf", Q);
    } catch {
      alert("No se pudo generar la presentación. Probá de nuevo.");
    } finally {
      no(false);
    }
  }
  useLayoutEffect(() => fijarPrimeraColumnaCf(raizCfRef.current));
  return React.createElement(
    "div",
    { ref: raizCfRef, style: { padding: "22px 28px" } },
    React.createElement(
      "style",
      null,
      ".cf-cell-input:focus { background: #FFF4D6 !important; box-shadow: inset 0 0 0 2px " +
        GOLD +
        "; border-radius: 4px; } .cf-hscroll::-webkit-scrollbar { height: 14px; } .cf-hscroll::-webkit-scrollbar-track { background: #F0EFE9; } .cf-hscroll::-webkit-scrollbar-thumb { background: #B9B3A0; border-radius: 7px; border: 3px solid #F0EFE9; } .cf-hscroll::-webkit-scrollbar-thumb:hover { background: #a49d88; } .cf-hscroll { scrollbar-width: auto; scrollbar-color: #B9B3A0 #F0EFE9; } .cf-hscroll.cf-nobar { scrollbar-width: none; } .cf-hscroll > div > div, .cf-hscroll-floating > div > div { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .cf-hscroll > div > div > div, .cf-hscroll > div > div > span { overflow: hidden; text-overflow: ellipsis; } .cf-hscroll.cf-nobar::-webkit-scrollbar { height: 0; display: none; }",
    ),
    React.createElement(
      "div",
      { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 } },
      React.createElement(
        "div",
        { style: { fontFamily: "Georgia, serif", fontSize: 18, fontWeight: 700, color: NAVY } },
        "Cashflow semanal",
      ),
      React.createElement(
        "div",
        { style: { display: "flex", gap: 8, alignItems: "center" } },
        // Sección 100: de a una semana (pedido del usuario: "que pueda ir por semana"); los saltos de
        // 26 semanas quedan en los extremos.
        React.createElement(
          "button",
          { onClick: () => Eo(moverSemanas(oo, -26)), style: smallBtnGhost, title: "26 semanas para atrás" },
          "«",
        ),
        React.createElement(
          "button",
          { onClick: () => Eo(moverSemanas(oo, -1)), style: smallBtnGhost, title: "Una semana para atrás" },
          "‹ Semana anterior",
        ),
        React.createElement(
          "button",
          { onClick: () => Eo(dateAFechaStr(viernesDeLaSemana(/* @__PURE__ */ new Date()))), style: smallBtnGhost },
          "Hoy",
        ),
        React.createElement(
          "button",
          { onClick: () => Eo(moverSemanas(oo, 1)), style: smallBtnGhost, title: "Una semana para adelante" },
          "Semana siguiente ›",
        ),
        React.createElement(
          "button",
          { onClick: () => Eo(moverSemanas(oo, 26)), style: smallBtnGhost, title: "26 semanas para adelante" },
          "»",
        ),
      ),
    ),
    g &&
      React.createElement(
        "div",
        {
          style: {
            background: "#fff",
            borderRadius: 12,
            border: "1px solid " + BORDER,
            boxShadow: CARD_SHADOW,
            padding: "12px 18px",
            marginBottom: 20,
          },
        },
        React.createElement(
          "div",
          { style: { fontSize: 12.5, fontWeight: 700, color: NAVY, marginBottom: 6 } },
          "Exportar / Importar Excel",
        ),
        React.createElement(
          "div",
          { style: { fontSize: 11.5, color: MUTED, marginBottom: 8 } },
          '"Exportar Excel" baja todo lo que está cargado ahora en Ingresos, Egresos y Salidas Semanales (una hoja por sección, con una columna por semana). Los comentarios de Ingresos y de Egresos se incluyen como comentario nativo de Excel sobre la celda de esa semana, igual que si lo agregaras a mano en Excel. Lo podés modificar en Excel y volver a subirlo con "Importar Excel": la celda del Excel manda siempre — si trae un número lo reemplaza y si la dejás vacía borra lo que hubiera antes en esa semana puntual, así el resultado queda igual al archivo que subís (lo mismo con los comentarios: si le sacás la nota a una celda en Excel, se borra el comentario en la aplicación). No crea filas nuevas en Ingresos ni en Salidas Semanales (esas se calculan solas a partir de las facturas y los pagos pendientes); en Egresos sí puede agregar categorías nuevas si el Excel trae alguna que todavía no existe.',
        ),
        React.createElement(
          "div",
          { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" } },
          React.createElement(
            "button",
            { onClick: Fn, style: smallBtnGhost },
            React.createElement(Download, { size: 13, style: { verticalAlign: "-2px" } }),
            " Exportar Excel",
          ),
          React.createElement(
            "label",
            { style: smallBtnPrimary },
            React.createElement(Upload, { size: 13, style: { verticalAlign: "-2px" } }),
            " Importar Excel",
            React.createElement("input", {
              type: "file",
              accept: ".xlsx,.xls,.csv",
              style: { display: "none" },
              onChange: async (s) => {
                const b = s.target.files[0];
                b && (await Yn(b), (s.target.value = ""));
              },
            }),
          ),
        ),
        bn && React.createElement("div", { style: { fontSize: 11.5, color: MUTED, marginTop: 8 } }, bn),
      ),
    React.createElement(
      "div",
      { style: { display: "flex", gap: 6, marginBottom: 16 } },
      [
        { id: "ingresos", label: "Ingresos" },
        { id: "egresos", label: "Egresos" },
        { id: "salidas", label: "Salidas Semanales" },
      ].map((s) =>
        React.createElement(
          "button",
          {
            key: s.id,
            onClick: () => v(s.id),
            style: {
              padding: "9px 20px",
              borderRadius: 8,
              border: "1px solid " + BORDER,
              cursor: "pointer",
              fontSize: 12.5,
              fontWeight: 700,
              letterSpacing: 0.3,
              fontFamily: "inherit",
              background: fo === s.id ? NAVY : "#fff",
              color: fo === s.id ? "#fff" : NAVY,
            },
          },
          s.label,
        ),
      ),
    ),
    fo === "ingresos" &&
      React.createElement(
        "div",
        {
          style: {
            background: "#fff",
            borderRadius: 12,
            border: "1px solid " + BORDER,
            boxShadow: CARD_SHADOW,
            overflow: "hidden",
            marginBottom: 20,
          },
        },
        React.createElement(
          "div",
          {
            style: {
              padding: "12px 18px",
              fontWeight: 700,
              color: NAVY,
              background: "#EFEDE7",
              fontSize: 13,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              letterSpacing: 0.3,
              flexWrap: "wrap",
              gap: 10,
            },
          },
          React.createElement("span", null, "INGRESOS"),
          React.createElement(
            "div",
            { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, fontWeight: 400 } },
            React.createElement(
              "span",
              { style: { color: MUTED } },
              "Pendiente de asignar (total ingresos − asignado por semana):",
            ),
            React.createElement(
              "b",
              { style: { color: GOLD } },
              fmt(Wt.reduce((s, b) => s + (b.importe - yo(F, b.id)), 0)),
            ),
          ),
        ),
        Wt.length > 0 &&
          React.createElement(
            "div",
            { style: { padding: "10px 18px", borderBottom: "1px solid " + BORDER } },
            React.createElement("input", {
              placeholder: "Buscar por cliente...",
              value: de,
              onChange: (s) => Bt(s.target.value),
              style: { ...inputStyle, width: "100%" },
            }),
          ),
        Wt.length === 0 && oe.length === 0
          ? React.createElement(
              "div",
              { style: { padding: 16, fontSize: 12.5, color: MUTED } },
              "No hay facturas adeudadas ni venta pendiente de facturar.",
            )
          : ot.length === 0 && oe.length === 0
            ? React.createElement(
                "div",
                { style: { padding: 16, fontSize: 12.5, color: MUTED } },
                "No hay ingresos que coincidan con la búsqueda.",
              )
            : React.createElement(
                "div",
                {
                  className: "cf-hscroll",
                  ref: (s) => {
                    ((V.scrollRef.current = s), attachDragScroll(s));
                  },
                  style: { overflowX: "scroll" },
                },
                React.createElement(
                  "div",
                  {
                    style: {
                      display: "grid",
                      gridTemplateColumns: "260px 120px 120px repeat(" + ae.length + ", 110px)",
                      minWidth: 500 + ae.length * 110,
                    },
                  },
                  React.createElement(
                    "div",
                    {
                      style: {
                        ...te,
                        padding: "8px 18px",
                        fontSize: 11,
                        fontWeight: 700,
                        color: MUTED,
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                      },
                    },
                    "CLIENTE / CENTRO DE COSTO / ORIGEN",
                  ),
                  React.createElement(
                    "div",
                    {
                      style: {
                        ...y,
                        padding: "8px 6px",
                        fontSize: 11,
                        fontWeight: 700,
                        color: MUTED,
                        textAlign: "right",
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                      },
                    },
                    "RESTA",
                  ),
                  React.createElement(
                    "div",
                    {
                      style: {
                        ...y, left: 380,
                        padding: "8px 6px",
                        fontSize: 11,
                        fontWeight: 700,
                        color: MUTED,
                        textAlign: "right",
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                      },
                    },
                    "TOTAL",
                  ),
                  ae.map((s) =>
                    React.createElement(
                      "div",
                      {
                        key: s,
                        onClick: () => alternarOrdSem("ingresos", s),
                        title: ordSem.ingresos === s ? "Ordenado de mayor a menor por esta semana (clic para volver al orden normal)" : "Ordenar de mayor a menor por esta semana",
                        style: { cursor: "pointer",
                          ...G,
                          padding: "8px 6px",
                          fontSize: 11,
                          fontWeight: 700,
                          color: MUTED,
                          textAlign: "center",
                          borderBottom: "1px solid " + BORDER,
                          borderRight: "1px solid " + BORDER,
                        },
                      },
                      semanaLabelCorta(s), ordSem.ingresos === s ? " ▼" : "",
                    ),
                  ),
                  React.createElement(
                    "div",
                    {
                      style: {
                        ...dt,
                        padding: "7px 18px",
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: NAVY,
                        background: "#F1E9D2",
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                      },
                    },
                    "TOTAL INGRESOS",
                  ),
                  React.createElement(
                    "div",
                    {
                      style: {
                        ...vt,
                        padding: "7px 6px",
                        fontSize: 12.5,
                        fontWeight: 700,
                        textAlign: "right",
                        background: "#F1E9D2",
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                        color: GOLD,
                      },
                    },
                    fmt(Wt.reduce((s, b) => s + (b.importe - yo(F, b.id)), 0)),
                  ),
                  React.createElement(
                    "div",
                    {
                      style: {
                        position: "sticky",
                        left: 380,
                        zIndex: 1,
                        padding: "7px 6px",
                        fontSize: 12.5,
                        fontWeight: 700,
                        textAlign: "right",
                        background: "#F1E9D2",
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                        fontVariantNumeric: "tabular-nums",
                      },
                    },
                    fmt(Wt.reduce((s, b) => s + b.importe, 0) + oe.reduce((s, b) => s + yo(P, b), 0)),
                  ),
                  ae.map((s) =>
                    React.createElement(
                      "div",
                      {
                        key: s,
                        style: {
                          padding: "7px 6px",
                          fontSize: 12,
                          fontWeight: 700,
                          textAlign: "right",
                          background: "#F1E9D2",
                          borderBottom: "1px solid " + BORDER,
                          borderRight: "1px solid " + BORDER,
                          color: GREEN,
                        },
                      },
                      fmt(
                        Wt.reduce((b, R) => b + (Number(F[R.id + "|" + s]) || 0), 0) +
                          oe.reduce((b, R) => b + (Number(P[R + "|" + s]) || 0), 0),
                      ),
                    ),
                  ),
                  ordenarPorSemana(oe, (c) => Number(PRaw[c + "|" + ordSem.ingresos]) || 0, ordSem.ingresos).map((s, b) => {
                    const R = b % 2 === 1 ? ZEBRA : "#fff";
                    return React.createElement(
                      React.Fragment,
                      { key: "cat-ingreso|" + s },
                      React.createElement(
                        "div",
                        {
                          style: {
                            ...dt,
                            padding: "6px 18px",
                            fontSize: 12,
                            fontStyle: "italic",
                            borderBottom: "1px solid " + BORDER,
                            borderRight: "1px solid " + BORDER,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            background: R,
                          },
                        },
                        React.createElement("span", null, s),
                        g &&
                          React.createElement(
                            "button",
                            {
                              onClick: () => sinPermisoParaEliminar() || ve((j) => j.filter((Q) => Q !== s)),
                              style: { border: "none", background: "none", cursor: "pointer", color: RED },
                            },
                            React.createElement(Trash2, { size: 11 }),
                          ),
                      ),
                      React.createElement(
                        "div",
                        {
                          style: {
                            ...vt,
                            padding: "6px 6px",
                            fontSize: 12,
                            textAlign: "right",
                            borderBottom: "1px solid " + BORDER,
                            borderRight: "1px solid " + BORDER,
                            color: MUTED,
                            background: R,
                          },
                        },
                        "—",
                      ),
                      React.createElement(
                        "div",
                        {
                          style: {
                            position: "sticky",
                            left: 380,
                            zIndex: 1,
                            padding: "6px 6px",
                            fontSize: 12,
                            textAlign: "right",
                            fontStyle: "italic",
                            fontWeight: 600,
                            color: MUTED,
                            borderBottom: "1px solid " + BORDER,
                            borderRight: "1px solid " + BORDER,
                            background: R,
                          },
                        },
                        fmt(yo(P, s)),
                      ),
                      ae.map((j, Q) => {
                        const J = s + "|" + j,
                          fe = Pe[J];
                        return React.createElement(
                          "div",
                          {
                            key: j,
                            style: {
                              padding: "5px 6px 2px",
                              borderBottom: "1px solid " + BORDER,
                              borderRight: "1px solid " + BORDER,
                              background: R,
                            },
                          },
                          g
                            ? React.createElement(MilesInput, {
                                className: "cf-cell-input",
                                style: { ...go, textAlign: "right", fontSize: 11.5 },
                                value: PRaw[J] ?? "",
                                onChange: (ke) => M((We) => ({ ...We, [J]: ke })),
                                onPaste: (ke) => vn(ke, oe, (We) => We, Q, b, M),
                              })
                            : React.createElement(
                                "div",
                                { style: { textAlign: "right", fontSize: 12 } },
                                fmt(Number(PRaw[J]) || 0),
                              ),
                          tildePagado(J, PRaw[J]),
                          (fe || g) &&
                            React.createElement(
                              "div",
                              { style: { textAlign: "center", lineHeight: 1, marginTop: 1 } },
                              React.createElement(
                                "button",
                                {
                                  onClick: () => it(s, j),
                                  title: fe ? "Comentario: " + fe : "Agregar comentario",
                                  style: {
                                    border: "none",
                                    background: "none",
                                    cursor: "pointer",
                                    padding: 1,
                                    color: fe ? GOLD : "#D8D3C4",
                                    lineHeight: 0,
                                  },
                                },
                                React.createElement(MessageSquare, { size: 10, fill: fe ? GOLD : "none" }),
                              ),
                            ),
                        );
                      }),
                    );
                  }),
                  ordenarPorSemana(ot, (c) => Number(FRaw[c.id + "|" + ordSem.ingresos]) || 0, ordSem.ingresos).map((s, b) => {
                    const R = yo(F, s.id),
                      j = s.importe - R,
                      Q = s.obraFinalizada,
                      J = Q ? "#F7D9D4" : b % 2 === 1 ? ZEBRA : "#fff",
                      fe = "Resta: " + fmt(j);
                    return React.createElement(
                      React.Fragment,
                      { key: s.id },
                      React.createElement(
                        "div",
                        {
                          onClick: Ne ? () => Ne(s.cliente, s.obra) : void 0,
                          title: Ne ? "Ir al centro de costo " + s.cliente + " · " + s.obra : void 0,
                          style: {
                            ...dt,
                            padding: "6px 18px",
                            fontSize: 12,
                            borderBottom: "1px solid " + BORDER,
                            borderRight: "1px solid " + BORDER,
                            background: J,
                            cursor: Ne ? "pointer" : "default",
                          },
                        },
                        React.createElement(
                          "div",
                          { style: { fontWeight: 600, color: Q ? RED : "inherit" } },
                          s.cliente,
                          " · ",
                          s.obra,
                          Q && " ⚠ OBRA FINALIZADA",
                        ),
                        React.createElement(
                          "div",
                          { style: { color: Q ? RED : MUTED, fontSize: 11 } },
                          s.tipo,
                          s.nro ? " · N° " + s.nro : "",
                        ),
                        s.fecha &&
                          React.createElement(
                            "div",
                            { style: { color: Q ? RED : MUTED, fontSize: 10.5 } },
                            "Fecha: ",
                            s.fecha,
                            s.diasDesdeEmision != null ? " · Días: " + s.diasDesdeEmision : "",
                          ),
                        // Sección 170: comentario de la fila (cliente / centro de costo), aparte de los de cada semana.
                        (() => {
                          const nota = k[s.id + "|_nota"];
                          return (nota || g) &&
                            React.createElement(
                              "div",
                              {
                                onClick: (ev) => {
                                  ev.stopPropagation();
                                  (Oe({ clave: s.id + "|_nota", titulo: s.cliente + " · " + s.obra + (s.nro ? " · N° " + s.nro : "") }), q(nota || ""));
                                },
                                title: nota ? "Comentario: " + nota : "Agregar comentario a este cliente",
                                style: { display: "flex", alignItems: "flex-start", gap: 4, marginTop: 2, cursor: "pointer", fontSize: 10.5, color: nota ? "#8A6D12" : "#C9C3B3", fontStyle: nota ? "italic" : "normal" },
                              },
                              React.createElement(MessageSquare, { size: 10, fill: nota ? GOLD : "none", style: { flexShrink: 0, marginTop: 1, color: nota ? GOLD : "#D8D3C4" } }),
                              nota ? React.createElement("span", { style: { whiteSpace: "pre-wrap" } }, nota) : "comentario",
                            );
                        })(),
                      ),
                      React.createElement(
                        "div",
                        {
                          title: fe,
                          style: {
                            ...vt,
                            padding: "6px 6px",
                            fontSize: 12,
                            textAlign: "right",
                            borderBottom: "1px solid " + BORDER,
                            borderRight: "1px solid " + BORDER,
                            color: j > 0.5 ? GOLD : MUTED,
                            fontWeight: 600,
                            background: J,
                          },
                        },
                        fmt(j),
                      ),
                      React.createElement(
                        "div",
                        {
                          style: {
                            position: "sticky",
                            left: 380,
                            zIndex: 1,
                            padding: "6px 6px",
                            fontSize: 12,
                            textAlign: "right",
                            borderBottom: "1px solid " + BORDER,
                            borderRight: "1px solid " + BORDER,
                            fontVariantNumeric: "tabular-nums",
                            background: J,
                          },
                        },
                        fmt(s.importe),
                      ),
                      ae.map((ke, We) => {
                        const wt = s.id + "|" + ke,
                          It = k[wt];
                        return React.createElement(
                          "div",
                          {
                            key: ke,
                            style: {
                              padding: "5px 6px 2px",
                              borderBottom: "1px solid " + BORDER,
                              borderRight: "1px solid " + BORDER,
                              background: J,
                            },
                          },
                          g
                            ? React.createElement(MilesInput, {
                                className: "cf-cell-input",
                                style: { ...go, textAlign: "right", fontSize: 11.5 },
                                value: FRaw[wt] ?? "",
                                onChange: (et) => A((gt) => ({ ...gt, [wt]: et })),
                                onPaste: (et) => vn(et, ot, (gt) => gt.id, We, b, A),
                                title: fe,
                                hint: fe,
                              })
                            : React.createElement(
                                "div",
                                { title: fe, style: { textAlign: "right", fontSize: 12 } },
                                fmt(Number(FRaw[wt]) || 0),
                              ),
                          tildePagado(wt, FRaw[wt]),
                          (It || g) &&
                            React.createElement(
                              "div",
                              { style: { textAlign: "center", lineHeight: 1, marginTop: 1 } },
                              React.createElement(
                                "button",
                                {
                                  onClick: () => Ae(s, ke),
                                  title: It ? "Comentario: " + It : "Agregar comentario",
                                  style: {
                                    border: "none",
                                    background: "none",
                                    cursor: "pointer",
                                    padding: 1,
                                    color: It ? GOLD : "#D8D3C4",
                                    lineHeight: 0,
                                  },
                                },
                                React.createElement(MessageSquare, { size: 10, fill: It ? GOLD : "none" }),
                              ),
                            ),
                        );
                      }),
                    );
                  }),
                ),
              ),
        V.floating &&
          React.createElement(
            "div",
            {
              className: "cf-hscroll-floating",
              ref: (s) => {
                ((V.innerRef.current = s),
                  s && V.scrollRef.current && (s.scrollLeft = V.scrollRef.current.scrollLeft),
                  attachDragScrollProxy(s, () => V.scrollRef.current));
              },
              style: {
                position: "fixed",
                top: w,
                left: V.left,
                width: V.width,
                overflow: "hidden",
                zIndex: 30,
                boxShadow: "0 2px 6px rgba(0,0,0,0.10)",
              },
            },
            React.createElement(
              "div",
              {
                style: {
                  display: "grid",
                  gridTemplateColumns: "260px 120px 120px repeat(" + ae.length + ", 110px)",
                  minWidth: 500 + ae.length * 110,
                },
              },
              React.createElement(
                "div",
                {
                  style: {
                    ...te,
                    padding: "8px 18px",
                    fontSize: 11,
                    fontWeight: 700,
                    color: MUTED,
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                  },
                },
                "CLIENTE / CENTRO DE COSTO / ORIGEN",
              ),
              React.createElement(
                "div",
                {
                  style: {
                    ...y,
                    padding: "8px 6px",
                    fontSize: 11,
                    fontWeight: 700,
                    color: MUTED,
                    textAlign: "right",
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                  },
                },
                "RESTA",
              ),
              React.createElement(
                "div",
                {
                  style: {
                    ...y, left: 380,
                    padding: "8px 6px",
                    fontSize: 11,
                    fontWeight: 700,
                    color: MUTED,
                    textAlign: "right",
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                  },
                },
                "TOTAL",
              ),
              ae.map((s) =>
                React.createElement(
                  "div",
                  {
                    key: s,
                    onClick: () => alternarOrdSem("ingresos", s),
                    title: ordSem.ingresos === s ? "Ordenado de mayor a menor por esta semana (clic para volver al orden normal)" : "Ordenar de mayor a menor por esta semana",
                    style: { cursor: "pointer",
                      ...G,
                      padding: "8px 6px",
                      fontSize: 11,
                      fontWeight: 700,
                      color: MUTED,
                      textAlign: "center",
                      borderBottom: "1px solid " + BORDER,
                      borderRight: "1px solid " + BORDER,
                    },
                  },
                  semanaLabelCorta(s), ordSem.ingresos === s ? " ▼" : "",
                ),
              ),
            ),
          ),
        g &&
          React.createElement(
            "div",
            {
              style: {
                display: "flex",
                gap: 8,
                padding: "10px 18px",
                alignItems: "center",
                borderTop: "1px solid " + BORDER,
              },
            },
            React.createElement("input", {
              placeholder: "Nueva fila manual (ej. AFORO)",
              style: inputStyle,
              value: ht,
              onChange: (s) => St(s.target.value),
            }),
            React.createElement(
              "button",
              {
                onClick: () => {
                  ht.trim() && (ve((s) => [...s, ht.trim().toUpperCase()]), St(""));
                },
                style: smallBtnGhost,
              },
              React.createElement(Plus, { size: 13 }),
              " Agregar fila manual",
            ),
          ),
      ),
    fo === "egresos" &&
      React.createElement(
        "div",
        {
          style: {
            background: "#fff",
            borderRadius: 12,
            border: "1px solid " + BORDER,
            boxShadow: CARD_SHADOW,
            overflow: "hidden",
            marginBottom: 20,
          },
        },
        React.createElement(
          "div",
          {
            style: {
              padding: "12px 18px",
              fontWeight: 700,
              color: NAVY,
              background: "#EFEDE7",
              fontSize: 13,
              letterSpacing: 0.3,
              display: "flex",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
            },
          },
          React.createElement("span", null, "EGRESOS"),
          React.createElement(
            "span",
            { style: { fontSize: 11.5, fontWeight: 400, color: MUTED } },
            "Importe total: ",
            React.createElement(
              "b",
              { style: { color: RED, fontWeight: 700 } },
              fmt(Z.reduce((s, b) => s + yo(ee, b), 0) + re.reduce((s, b) => s + dn(b), 0) + ae.reduce((s, b) => s + regaliaPendiente(regMap, regPag, b) + ajusteSemana(ee, b), 0)),
            ),
          ),
        ),
        React.createElement(
          "div",
          { style: { padding: "10px 18px", borderBottom: "1px solid " + BORDER } },
          React.createElement("input", {
            placeholder: "Buscar por categoría...",
            value: Ft,
            onChange: (s) => Xe(s.target.value),
            style: { ...inputStyle, width: "100%" },
          }),
        ),
        Ht.length === 0
          ? React.createElement(
              "div",
              { style: { padding: 16, fontSize: 12.5, color: MUTED } },
              "No hay categorías que coincidan con la búsqueda.",
            )
          : React.createElement(
              "div",
              {
                className: "cf-hscroll",
                ref: (s) => {
                  ((ut.scrollRef.current = s), attachDragScroll(s));
                },
                style: { overflowX: "scroll" },
              },
              React.createElement(
                "div",
                {
                  style: {
                    display: "grid",
                    gridTemplateColumns: "260px repeat(" + ae.length + ", 110px) 130px",
                    minWidth: 390 + ae.length * 110,
                  },
                },
                React.createElement(
                  "div",
                  {
                    style: {
                      ...te,
                      padding: "8px 18px",
                      fontSize: 11,
                      fontWeight: 700,
                      color: MUTED,
                      borderBottom: "1px solid " + BORDER,
                      borderRight: "1px solid " + BORDER,
                    },
                  },
                  "CATEGORÍA",
                ),
                ae.map((s) =>
                  React.createElement(
                    "div",
                    {
                      key: s,
                      onClick: () => alternarOrdSem("egresos", s),
                      title: ordSem.egresos === s ? "Ordenado de mayor a menor por esta semana (clic para volver al orden normal)" : "Ordenar de mayor a menor por esta semana",
                      style: { cursor: "pointer",
                        ...G,
                        padding: "8px 6px",
                        fontSize: 11,
                        fontWeight: 700,
                        color: MUTED,
                        textAlign: "center",
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                      },
                    },
                    semanaLabelCorta(s), ordSem.egresos === s ? " ▼" : "",
                  ),
                ),
                React.createElement(
                  "div",
                  {
                    style: {
                      ...G,
                      padding: "8px 6px",
                      fontSize: 11,
                      fontWeight: 700,
                      color: MUTED,
                      textAlign: "right",
                      borderBottom: "1px solid " + BORDER,
                      borderRight: "1px solid " + BORDER,
                    },
                  },
                  "TOTAL",
                ),
                React.createElement(
                  "div",
                  {
                    style: {
                      ...dt,
                      padding: "7px 18px",
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: NAVY,
                      background: "#F1E9D2",
                      borderBottom: "1px solid " + BORDER,
                      borderRight: "1px solid " + BORDER,
                    },
                  },
                  "TOTAL EGRESOS",
                ),
                ae.map((s) =>
                  React.createElement(
                    "div",
                    {
                      key: s,
                      style: {
                        padding: "7px 6px",
                        fontSize: 12,
                        fontWeight: 700,
                        textAlign: "right",
                        background: "#F1E9D2",
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                        color: RED,
                      },
                    },
                    fmt(
                      Z.reduce((b, R) => b + (Number(ee[R + "|" + s]) || 0), 0) + re.reduce((b, R) => b + Do(R, s), 0) + regaliaPendiente(regMap, regPag, s) + ajusteSemana(ee, s),
                    ),
                  ),
                ),
                React.createElement(
                  "div",
                  {
                    style: {
                      padding: "7px 6px",
                      fontSize: 12.5,
                      fontWeight: 700,
                      textAlign: "right",
                      background: "#F1E9D2",
                      borderBottom: "1px solid " + BORDER,
                      borderRight: "1px solid " + BORDER,
                    },
                  },
                  fmt(Z.reduce((s, b) => s + yo(ee, b), 0) + re.reduce((s, b) => s + dn(b), 0) + ae.reduce((s, b) => s + regaliaPendiente(regMap, regPag, b) + ajusteSemana(ee, b), 0)),
                ),
                React.createElement(
                  "div",
                  {
                    style: {
                      ...dt,
                      padding: "6px 18px",
                      fontSize: 12.5,
                      fontStyle: "italic",
                      color: MUTED,
                      borderBottom: "1px solid " + BORDER,
                      borderRight: "1px solid " + BORDER,
                      background: "#fff",
                    },
                    title: "Se completa solo, con el total de la pestaña Salidas Semanales",
                  },
                  "SALIDAS SEMANALES",
                ),
                ae.map((s) =>
                  React.createElement(
                    "div",
                    {
                      key: s,
                      style: {
                        padding: "7px 6px",
                        fontSize: 12,
                        textAlign: "right",
                        fontStyle: "italic",
                        color: MUTED,
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                        background: "#fff",
                      },
                    },
                    fmt(re.reduce((b, R) => b + Do(R, s), 0)),
                  ),
                ),
                React.createElement(
                  "div",
                  {
                    style: {
                      padding: "6px 6px",
                      fontSize: 12,
                      textAlign: "right",
                      fontWeight: 600,
                      fontStyle: "italic",
                      color: MUTED,
                      borderBottom: "1px solid " + BORDER,
                      borderRight: "1px solid " + BORDER,
                      background: "#fff",
                    },
                  },
                  fmt(re.reduce((s, b) => s + dn(b), 0)),
                ),
                React.createElement(
                  "div",
                  {
                    style: {
                      ...dt,
                      padding: "6px 18px",
                      fontSize: 12.5,
                      fontStyle: "italic",
                      color: MUTED,
                      borderBottom: "1px solid " + BORDER,
                      borderRight: "1px solid " + BORDER,
                      background: "#fff",
                    },
                    title:
                      "Se calcula sola en la primera semana de cada mes: facturación del mes anterior × 1% (hasta jun 2027), 1,5% (jul 2027 – jun 2028), 2% (jul 2028 – jun 2029), 2,5% (desde jul 2029). Tildá \"Pagada\" cuando la pagues y deja de sumar.",
                  },
                  "REGALÍAS",
                ),
                ae.map((s) => {
                  const x = regMap[s],
                    pagada = !!(x && regPag[x.clave]),
                    tasaTxt = x ? String(x.tasa).replace(".", ",") : "";
                  return React.createElement(
                    "div",
                    {
                      key: s,
                      title: x
                        ? "Facturación " +
                          x.mesNombre +
                          ": " +
                          fmt(x.base) +
                          " × " +
                          tasaTxt +
                          " = " +
                          fmt(x.monto) +
                          (pagada ? " · PAGADA (no suma en Egresos ni en CASH)" : "")
                        : "",
                      style: {
                        padding: "5px 6px 2px",
                        fontSize: 12,
                        textAlign: "right",
                        fontStyle: "italic",
                        color: pagada ? "#A8A395" : MUTED,
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                        background: "#fff",
                      },
                    },
                    x &&
                      React.createElement(
                        React.Fragment,
                        null,
                        React.createElement(
                          "div",
                          { style: { textDecoration: pagada ? "line-through" : "none" } },
                          fmt(x.monto),
                        ),
                        React.createElement(
                          "label",
                          {
                            style: {
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 3,
                              fontSize: 10,
                              fontStyle: "normal",
                              color: pagada ? GREEN : MUTED,
                              cursor: g && setRegPag ? "pointer" : "default",
                            },
                          },
                          React.createElement("input", {
                            type: "checkbox",
                            checked: pagada,
                            disabled: !g || !setRegPag,
                            onChange: () =>
                              setRegPag((j) => {
                                const Q = { ...(j || {}) };
                                return (Q[x.clave] ? delete Q[x.clave] : (Q[x.clave] = true), Q);
                              }),
                            style: { margin: 0, width: 11, height: 11 },
                          }),
                          "Pagada",
                        ),
                      ),
                  );
                }),
                React.createElement(
                  "div",
                  {
                    style: {
                      padding: "6px 6px",
                      fontSize: 12,
                      textAlign: "right",
                      fontWeight: 600,
                      fontStyle: "italic",
                      color: MUTED,
                      borderBottom: "1px solid " + BORDER,
                      borderRight: "1px solid " + BORDER,
                      background: "#fff",
                    },
                    title: "Regalías pendientes (sin las tildadas como pagadas)",
                  },
                  fmt(ae.reduce((s, b) => s + regaliaPendiente(regMap, regPag, b), 0)),
                ),
                // Sección 169: ajustes de la semana (a mano; positivo suma egresos, negativo resta).
                React.createElement(
                  "div",
                  {
                    style: {
                      ...dt,
                      padding: "6px 18px",
                      fontSize: 12.5,
                      fontStyle: "italic",
                      color: NAVY,
                      borderBottom: "2px solid " + BORDER,
                      borderRight: "1px solid " + BORDER,
                      background: "#FBF7EA",
                    },
                    title: "Se carga a mano: lo que surge en la semana. En positivo suma egresos; en negativo (ej. -50.000) los resta. Con el globito anotás qué es.",
                  },
                  "AJUSTES DE LA SEMANA (+/−)",
                ),
                ae.map((j) => {
                  const J = CF_AJUSTE + "|" + j,
                    fe = ne[J],
                    v = Number(eeRaw[J]) || 0;
                  return React.createElement(
                    "div",
                    {
                      key: j,
                      style: { padding: "7px 6px 2px", borderBottom: "2px solid " + BORDER, borderRight: "1px solid " + BORDER, background: "#FBF7EA" },
                    },
                    fechaAObjetoDate(j) < fechaAObjetoDate(semanaActualCf())
                      ? React.createElement("div", { style: { textAlign: "right", fontSize: 11, color: MUTED }, title: "Semana pasada: los ajustes de semanas anteriores a la actual valen 0" }, "—")
                      : g
                      ? React.createElement(MilesInput, {
                          className: "cf-cell-input",
                          style: { ...go, textAlign: "right", fontSize: 11.5, color: v < 0 ? GREEN : undefined },
                          value: eeRaw[J] ?? "",
                          placeholder: "+ / −",
                          onChange: (ke) => lt((We) => ({ ...We, [J]: ke })),
                        })
                      : React.createElement("div", { style: { textAlign: "right", fontSize: 12, color: v < 0 ? GREEN : undefined } }, v ? fmt(v) : ""),
                    (fe || g) &&
                      React.createElement(
                        "div",
                        { style: { textAlign: "center", lineHeight: 1, marginTop: 1 } },
                        React.createElement(
                          "button",
                          {
                            onClick: () => me(CF_AJUSTE, j),
                            title: fe ? "Comentario: " + fe : "Anotar qué es",
                            style: { border: "none", background: "none", cursor: "pointer", padding: 1, color: fe ? GOLD : "#D8D3C4", lineHeight: 0 },
                          },
                          React.createElement(MessageSquare, { size: 10, fill: fe ? GOLD : "none" }),
                        ),
                      ),
                  );
                }),
                React.createElement(
                  "div",
                  {
                    style: {
                      padding: "6px 6px",
                      fontSize: 12,
                      textAlign: "right",
                      fontWeight: 600,
                      color: MUTED,
                      borderBottom: "2px solid " + BORDER,
                      borderRight: "1px solid " + BORDER,
                      background: "#FBF7EA",
                    },
                  },
                  fmt(ae.reduce((s, b) => s + ajusteSemana(ee, b), 0)),
                ),
                ordenarPorSemana(Ht, (c) => Number(eeRaw[c + "|" + ordSem.egresos]) || 0, ordSem.egresos).map((s, b) => {
                  const R = b % 2 === 1 ? ZEBRA : "#fff";
                  return React.createElement(
                    React.Fragment,
                    { key: s },
                    React.createElement(
                      "div",
                      {
                        style: {
                          ...dt,
                          padding: "6px 18px",
                          fontSize: 12.5,
                          borderBottom: "1px solid " + BORDER,
                          borderRight: "1px solid " + BORDER,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          background: R,
                        },
                      },
                      React.createElement(EgresoNombreEditable, {
                        nombre: s,
                        editable: g,
                        onDelete: () => Ye((j) => j.filter((Q) => Q !== s)),
                        onRename: (nuevo) => {
                          if (Z.some((j) => j !== s && j.trim().toUpperCase() === nuevo))
                            return "Ya existe una categoría con ese nombre.";
                          if (nuevo.includes("|")) return 'El nombre no puede tener el carácter "|".';
                          const mover = (j) => {
                            const Q = {};
                            return (
                              Object.entries(j || {}).forEach(([J, fe]) => {
                                Q[J.startsWith(s + "|") ? nuevo + J.slice(s.length) : J] = fe;
                              }),
                              Q
                            );
                          };
                          return (
                            Ye((j) => j.map((Q) => (Q === s ? nuevo : Q))),
                            lt((j) => mover(j)),
                            Be((j) => mover(j)),
                            null
                          );
                        },
                      }),
                    ),
                    ae.map((j, Q) => {
                      const J = s + "|" + j,
                        fe = ne[J];
                      return React.createElement(
                        "div",
                        {
                          key: j,
                          style: {
                            padding: "7px 6px 2px",
                            borderBottom: "1px solid " + BORDER,
                            borderRight: "1px solid " + BORDER,
                            background: R,
                          },
                        },
                        g
                          ? React.createElement(MilesInput, {
                              className: "cf-cell-input",
                              style: { ...go, textAlign: "right", fontSize: 11.5 },
                              value: eeRaw[J] ?? "",
                              onChange: (ke) => lt((We) => ({ ...We, [J]: ke })),
                              onPaste: (ke) => vn(ke, Ht, (We) => We, Q, b, lt),
                            })
                          : React.createElement(
                              "div",
                              { style: { textAlign: "right", fontSize: 12 } },
                              fmt(Number(eeRaw[J]) || 0),
                            ),
                        tildePagado(J, eeRaw[J]),
                        (fe || g) &&
                          React.createElement(
                            "div",
                            { style: { textAlign: "center", lineHeight: 1, marginTop: 1 } },
                            React.createElement(
                              "button",
                              {
                                onClick: () => me(s, j),
                                title: fe ? "Comentario: " + fe : "Agregar comentario",
                                style: {
                                  border: "none",
                                  background: "none",
                                  cursor: "pointer",
                                  padding: 1,
                                  color: fe ? GOLD : "#D8D3C4",
                                  lineHeight: 0,
                                },
                              },
                              React.createElement(MessageSquare, { size: 10, fill: fe ? GOLD : "none" }),
                            ),
                          ),
                      );
                    }),
                    React.createElement(
                      "div",
                      {
                        style: {
                          padding: "6px 6px",
                          fontSize: 12,
                          textAlign: "right",
                          borderBottom: "1px solid " + BORDER,
                          borderRight: "1px solid " + BORDER,
                          fontWeight: 600,
                          color: MUTED,
                          background: R,
                        },
                      },
                      fmt(yo(ee, s)),
                    ),
                  );
                }),
              ),
            ),
        ut.floating &&
          React.createElement(
            "div",
            {
              className: "cf-hscroll-floating",
              ref: (s) => {
                ((ut.innerRef.current = s),
                  s && ut.scrollRef.current && (s.scrollLeft = ut.scrollRef.current.scrollLeft),
                  attachDragScrollProxy(s, () => ut.scrollRef.current));
              },
              style: {
                position: "fixed",
                top: w,
                left: ut.left,
                width: ut.width,
                overflow: "hidden",
                zIndex: 30,
                boxShadow: "0 2px 6px rgba(0,0,0,0.10)",
              },
            },
            React.createElement(
              "div",
              {
                style: {
                  display: "grid",
                  gridTemplateColumns: "260px repeat(" + ae.length + ", 110px) 130px",
                  minWidth: 390 + ae.length * 110,
                },
              },
              React.createElement(
                "div",
                {
                  style: {
                    ...te,
                    padding: "8px 18px",
                    fontSize: 11,
                    fontWeight: 700,
                    color: MUTED,
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                  },
                },
                "CATEGORÍA",
              ),
              ae.map((s) =>
                React.createElement(
                  "div",
                  {
                    key: s,
                    onClick: () => alternarOrdSem("egresos", s),
                    title: ordSem.egresos === s ? "Ordenado de mayor a menor por esta semana (clic para volver al orden normal)" : "Ordenar de mayor a menor por esta semana",
                    style: { cursor: "pointer",
                      ...G,
                      padding: "8px 6px",
                      fontSize: 11,
                      fontWeight: 700,
                      color: MUTED,
                      textAlign: "center",
                      borderBottom: "1px solid " + BORDER,
                      borderRight: "1px solid " + BORDER,
                    },
                  },
                  semanaLabelCorta(s), ordSem.egresos === s ? " ▼" : "",
                ),
              ),
              React.createElement(
                "div",
                {
                  style: {
                    ...G,
                    padding: "8px 6px",
                    fontSize: 11,
                    fontWeight: 700,
                    color: MUTED,
                    textAlign: "right",
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                  },
                },
                "TOTAL",
              ),
            ),
          ),
        g &&
          React.createElement(
            "div",
            { style: { display: "flex", gap: 8, padding: "10px 18px", alignItems: "center" } },
            React.createElement("input", {
              placeholder: "Nueva categoría",
              style: inputStyle,
              value: No,
              onChange: (s) => Jt(s.target.value),
            }),
            React.createElement(
              "button",
              {
                onClick: () => {
                  No.trim() && (Ye((s) => [...s, No.trim().toUpperCase()]), Jt(""));
                },
                style: smallBtnGhost,
              },
              React.createElement(Plus, { size: 13 }),
              " Agregar categoría",
            ),
          ),
      ),
    fo === "salidas" &&
      React.createElement(
        "div",
        {
          style: {
            background: "#fff",
            borderRadius: 12,
            border: "1px solid " + BORDER,
            boxShadow: CARD_SHADOW,
            overflow: "hidden",
            marginBottom: 20,
          },
        },
        React.createElement(
          "div",
          {
            style: {
              padding: "12px 18px",
              fontWeight: 700,
              color: NAVY,
              fontSize: 13,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              letterSpacing: 0.3,
              flexWrap: "wrap",
              gap: 10,
              background: "#EFEDE7",
            },
          },
          React.createElement("span", null, "SALIDAS SEMANALES (pagos a proveedores pendientes)"),
          React.createElement(
            "div",
            { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, fontWeight: 400 } },
            React.createElement(
              "span",
              { style: { color: MUTED } },
              "Pendiente de asignar (total salidas semanales − asignado por semana):",
            ),
            React.createElement("b", { style: { color: GOLD } }, fmt(re.reduce((s, b) => s + (b.saldo - dn(b)), 0))),
          ),
        ),
        B.length > 0 &&
          React.createElement(
            "div",
            { style: { padding: "10px 18px", borderBottom: "1px solid " + BORDER } },
            React.createElement("input", {
              placeholder: "Buscar por cliente...",
              value: rt,
              onChange: (s) => Ct(s.target.value),
              style: { ...inputStyle, width: "100%" },
            }),
          ),
        B.length === 0
          ? React.createElement(
              "div",
              { style: { padding: 16, fontSize: 12.5, color: MUTED } },
              "No hay pagos a proveedores pendientes.",
            )
          : $t.length === 0
            ? React.createElement(
                "div",
                { style: { padding: 16, fontSize: 12.5, color: MUTED } },
                "No hay salidas semanales que coincidan con la búsqueda.",
              )
            : React.createElement(
                "div",
                {
                  className: "cf-hscroll",
                  ref: (s) => {
                    ((At.scrollRef.current = s), attachDragScroll(s));
                  },
                  style: { overflowX: "scroll" },
                },
                React.createElement(
                  "div",
                  {
                    style: {
                      display: "grid",
                      gridTemplateColumns: "260px 130px repeat(" + ae.length + ", 110px) 130px",
                      minWidth: 520 + ae.length * 110,
                    },
                  },
                  React.createElement(
                    "div",
                    {
                      style: {
                        ...te,
                        padding: "8px 18px",
                        fontSize: 11,
                        fontWeight: 700,
                        color: MUTED,
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                      },
                    },
                    "CENTRO DE COSTO / PROVEEDOR",
                  ),
                  React.createElement(
                    "div",
                    {
                      style: {
                        ...G,
                        padding: "8px 6px",
                        fontSize: 11,
                        fontWeight: 700,
                        color: MUTED,
                        textAlign: "right",
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                      },
                    },
                    "SALDO",
                  ),
                  ae.map((s) =>
                    React.createElement(
                      "div",
                      {
                        key: s,
                        onClick: () => alternarOrdSem("salidas", s),
                        title: ordSem.salidas === s ? "Ordenado de mayor a menor por esta semana (clic para volver al orden normal)" : "Ordenar de mayor a menor por esta semana",
                        style: { cursor: "pointer",
                          ...G,
                          padding: "8px 6px",
                          fontSize: 11,
                          fontWeight: 700,
                          color: MUTED,
                          textAlign: "center",
                          borderBottom: "1px solid " + BORDER,
                          borderRight: "1px solid " + BORDER,
                        },
                      },
                      semanaLabelCorta(s), ordSem.salidas === s ? " ▼" : "",
                    ),
                  ),
                  React.createElement(
                    "div",
                    {
                      style: {
                        ...G,
                        padding: "8px 6px",
                        fontSize: 11,
                        fontWeight: 700,
                        color: MUTED,
                        textAlign: "right",
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                      },
                    },
                    "RESTA",
                  ),
                  React.createElement(
                    "div",
                    {
                      style: {
                        ...dt,
                        padding: "7px 18px",
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: NAVY,
                        background: "#F1E9D2",
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                      },
                    },
                    "TOTAL SALIDAS SEMANALES",
                  ),
                  React.createElement(
                    "div",
                    {
                      style: {
                        padding: "7px 6px",
                        fontSize: 12.5,
                        fontWeight: 700,
                        textAlign: "right",
                        background: "#F1E9D2",
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                        color: RED,
                        fontVariantNumeric: "tabular-nums",
                      },
                    },
                    fmt(B.reduce((s, b) => s + b.saldo, 0)),
                  ),
                  ae.map((s) =>
                    React.createElement(
                      "div",
                      {
                        key: s,
                        style: {
                          padding: "7px 6px",
                          fontSize: 12,
                          fontWeight: 700,
                          textAlign: "right",
                          background: "#F1E9D2",
                          borderBottom: "1px solid " + BORDER,
                          borderRight: "1px solid " + BORDER,
                          color: RED,
                        },
                      },
                      fmt(re.reduce((b, R) => b + Do(R, s), 0)),
                    ),
                  ),
                  React.createElement(
                    "div",
                    {
                      style: {
                        padding: "7px 6px",
                        fontSize: 12.5,
                        fontWeight: 700,
                        textAlign: "right",
                        background: "#F1E9D2",
                        borderBottom: "1px solid " + BORDER,
                        borderRight: "1px solid " + BORDER,
                        color: GOLD,
                      },
                    },
                    fmt(re.reduce((s, b) => s + (b.saldo - dn(b)), 0)),
                  ),
                  ordenarPorSemana($t, (c) => Do(c, ordSem.salidas), ordSem.salidas).map((s, b) => {
                    const R = s.saldo - dn(s),
                      j = !!E[s.ccId] || !!rt.trim();
                    return React.createElement(
                      React.Fragment,
                      { key: s.ccId },
                      React.createElement(
                        "div",
                        {
                          onClick: () => K((Q) => ({ ...Q, [s.ccId]: !Q[s.ccId] })),
                          style: {
                            ...dt,
                            padding: "7px 18px",
                            fontSize: 12.5,
                            borderBottom: "1px solid " + BORDER,
                            borderRight: "1px solid " + BORDER,
                            fontWeight: 700,
                            color: NAVY,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            background: "#FAFAF7",
                          },
                        },
                        React.createElement(
                          "span",
                          {
                            style: {
                              display: "inline-block",
                              transform: j ? "rotate(90deg)" : "rotate(0deg)",
                              transition: "transform 0.15s",
                              fontSize: 10,
                            },
                          },
                          "▶",
                        ),
                        React.createElement(
                          "span",
                          {
                            title: s.cliente + " · " + s.obra,
                            style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 },
                          },
                          s.cliente,
                          " · ",
                          s.obra,
                        ),
                      ),
                      React.createElement(
                        "div",
                        {
                          style: {
                            padding: "7px 6px",
                            fontSize: 12.5,
                            textAlign: "right",
                            borderBottom: "1px solid " + BORDER,
                            borderRight: "1px solid " + BORDER,
                            color: RED,
                            fontWeight: 700,
                            background: "#FAFAF7",
                            fontVariantNumeric: "tabular-nums",
                          },
                        },
                        fmt(s.saldo),
                      ),
                      ae.map((Q, J) =>
                        React.createElement(
                          "div",
                          {
                            key: Q,
                            style: {
                              padding: "7px 6px",
                              borderBottom: "1px solid " + BORDER,
                              borderRight: "1px solid " + BORDER,
                              background: "#FAFAF7",
                            },
                          },
                          // Sección 177: cerrado, muestra la suma de lo cargado en sus proveedores esa semana (abierto,
                          // la suma no se repite: se ve en cada proveedor).
                          !j && s.proveedores.some((p) => (Number(LeRaw[p.id + "|" + Q]) || 0) !== 0)
                            ? React.createElement(
                                "div",
                                {
                                  onClick: () => K((x) => ({ ...x, [s.ccId]: true })),
                                  title: "Suma de los proveedores de esta obra en la semana (lo mismo que entra en el total; sin los tildados como pagados). Abrí la obra para ver o cambiar cada uno.",
                                  style: { textAlign: "right", fontSize: 12, fontWeight: 700, color: NAVY, cursor: "pointer", fontVariantNumeric: "tabular-nums" },
                                },
                                fmt(Do(s, Q)),
                              )
                            : g
                            ? React.createElement(MilesInput, {
                                className: "cf-cell-input",
                                style: { ...go, textAlign: "right", fontSize: 11.5, fontWeight: 700 },
                                value: LeRaw[s.ccId + "|" + Q] ?? "",
                                onChange: (fe) => Lt((ke) => ({ ...ke, [s.ccId + "|" + Q]: fe })),
                                onPaste: (fe) => vn(fe, $t, (ke) => ke.ccId, J, b, Lt),
                                title: "Resta: " + fmt(R),
                                hint: "Resta: " + fmt(R),
                              })
                            : React.createElement(
                                "div",
                                {
                                  title: "Resta: " + fmt(R),
                                  style: { textAlign: "right", fontSize: 12, fontWeight: 700 },
                                },
                                fmt(Number(LeRaw[s.ccId + "|" + Q]) || 0),
                              ),
                          tildePagado(s.ccId + "|" + Q, LeRaw[s.ccId + "|" + Q]),
                        ),
                      ),
                      React.createElement(
                        "div",
                        {
                          style: {
                            padding: "7px 6px",
                            fontSize: 12.5,
                            textAlign: "right",
                            borderBottom: "1px solid " + BORDER,
                            borderRight: "1px solid " + BORDER,
                            fontWeight: 700,
                            background: "#FAFAF7",
                            color: R > 0.5 ? GOLD : MUTED,
                          },
                        },
                        fmt(R),
                      ),
                      j &&
                        s.proveedores.map((Q, J) => {
                          const fe = yo(Le, Q.id),
                            ke = Q.saldo - fe,
                            We = J % 2 === 1 ? ZEBRA : "#fff";
                          return React.createElement(
                            React.Fragment,
                            { key: Q.id },
                            React.createElement(
                              "div",
                              {
                                style: {
                                  ...dt,
                                  padding: "6px 18px 6px 34px",
                                  fontSize: 12,
                                  fontStyle: Q.esVirtualMzLatam ? "italic" : "normal",
                                  borderBottom: "1px solid " + BORDER,
                                  borderRight: "1px solid " + BORDER,
                                  color: MUTED,
                                  background: We,
                                },
                              },
                              Q.proveedor,
                            ),
                            React.createElement(
                              "div",
                              {
                                style: {
                                  padding: "6px 6px",
                                  fontSize: 12,
                                  textAlign: "right",
                                  borderBottom: "1px solid " + BORDER,
                                  borderRight: "1px solid " + BORDER,
                                  color: RED,
                                  fontVariantNumeric: "tabular-nums",
                                  background: We,
                                },
                              },
                              fmt(Q.saldo),
                            ),
                            ae.map((wt, It) =>
                              React.createElement(
                                "div",
                                {
                                  key: wt,
                                  style: {
                                    padding: "7px 6px",
                                    borderBottom: "1px solid " + BORDER,
                                    borderRight: "1px solid " + BORDER,
                                    background: We,
                                  },
                                },
                                g
                                  ? React.createElement(MilesInput, {
                                      className: "cf-cell-input",
                                      style: { ...go, textAlign: "right", fontSize: 11.5 },
                                      value: LeRaw[Q.id + "|" + wt] ?? "",
                                      onChange: (et) => Lt((gt) => ({ ...gt, [Q.id + "|" + wt]: et })),
                                      onPaste: (et) => vn(et, s.proveedores, (gt) => gt.id, It, J, Lt),
                                      title: "Resta: " + fmt(ke),
                                      hint: "Resta: " + fmt(ke),
                                    })
                                  : React.createElement(
                                      "div",
                                      { title: "Resta: " + fmt(ke), style: { textAlign: "right", fontSize: 12 } },
                                      fmt(Number(LeRaw[Q.id + "|" + wt]) || 0),
                                    ),
                                tildePagado(Q.id + "|" + wt, LeRaw[Q.id + "|" + wt]),
                              ),
                            ),
                            React.createElement(
                              "div",
                              {
                                style: {
                                  padding: "6px 6px",
                                  fontSize: 12,
                                  textAlign: "right",
                                  borderBottom: "1px solid " + BORDER,
                                  borderRight: "1px solid " + BORDER,
                                  color: ke > 0.5 ? GOLD : MUTED,
                                  fontWeight: 600,
                                  background: We,
                                },
                              },
                              fmt(ke),
                            ),
                          );
                        }),
                    );
                  }),
                ),
              ),
        At.floating &&
          React.createElement(
            "div",
            {
              className: "cf-hscroll-floating",
              ref: (s) => {
                ((At.innerRef.current = s),
                  s && At.scrollRef.current && (s.scrollLeft = At.scrollRef.current.scrollLeft),
                  attachDragScrollProxy(s, () => At.scrollRef.current));
              },
              style: {
                position: "fixed",
                top: w,
                left: At.left,
                width: At.width,
                overflow: "hidden",
                zIndex: 30,
                boxShadow: "0 2px 6px rgba(0,0,0,0.10)",
              },
            },
            React.createElement(
              "div",
              {
                style: {
                  display: "grid",
                  gridTemplateColumns: "260px 130px repeat(" + ae.length + ", 110px) 130px",
                  minWidth: 520 + ae.length * 110,
                },
              },
              React.createElement(
                "div",
                {
                  style: {
                    ...te,
                    padding: "8px 18px",
                    fontSize: 11,
                    fontWeight: 700,
                    color: MUTED,
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                  },
                },
                "CENTRO DE COSTO / PROVEEDOR",
              ),
              React.createElement(
                "div",
                {
                  style: {
                    ...G,
                    padding: "8px 6px",
                    fontSize: 11,
                    fontWeight: 700,
                    color: MUTED,
                    textAlign: "right",
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                  },
                },
                "SALDO",
              ),
              ae.map((s) =>
                React.createElement(
                  "div",
                  {
                    key: s,
                    onClick: () => alternarOrdSem("salidas", s),
                    title: ordSem.salidas === s ? "Ordenado de mayor a menor por esta semana (clic para volver al orden normal)" : "Ordenar de mayor a menor por esta semana",
                    style: { cursor: "pointer",
                      ...G,
                      padding: "8px 6px",
                      fontSize: 11,
                      fontWeight: 700,
                      color: MUTED,
                      textAlign: "center",
                      borderBottom: "1px solid " + BORDER,
                      borderRight: "1px solid " + BORDER,
                    },
                  },
                  semanaLabelCorta(s), ordSem.salidas === s ? " ▼" : "",
                ),
              ),
              React.createElement(
                "div",
                {
                  style: {
                    ...G,
                    padding: "8px 6px",
                    fontSize: 11,
                    fontWeight: 700,
                    color: MUTED,
                    textAlign: "right",
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                  },
                },
                "RESTA",
              ),
            ),
          ),
      ),
    React.createElement(
      "div",
      {
        style: {
          background: "#fff",
          borderRadius: 12,
          border: "1px solid " + BORDER,
          boxShadow: CARD_SHADOW,
          overflow: "hidden",
        },
      },
      React.createElement(
        "div",
        {
          style: {
            padding: "12px 18px",
            fontWeight: 700,
            color: NAVY,
            background: "#EFEDE7",
            fontSize: 13,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            letterSpacing: 0.3,
            flexWrap: "wrap",
            gap: 10,
          },
        },
        React.createElement("span", null, "CASH", botonImprimir(imprimirCashReal, "PDF del Cash real (A3 apaisado, bloques de 18 semanas uno debajo del otro) con los bancos")),
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" } },
          React.createElement(
            "div",
            { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, fontWeight: 400 } },
            React.createElement(
              "span",
              { style: { color: MUTED } },
              "Saldo inicial (lo que hay hoy en caja y bancos, puede ser negativo):",
            ),
            g
              ? React.createElement(MilesInput, {
                  style: { ...inputStyle, width: 140 },
                  value: nt,
                  onChange: (s) => H(s),
                  onFocus: (s) => s.target.select(),
                })
              : React.createElement("b", null, fmt(Number(nt) || 0)),
          ),
          React.createElement(
            "div",
            { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, fontWeight: 400 } },
            React.createElement(
              "span",
              { style: { color: MUTED } },
              "Acuerdo total disponible (suma del disponible de todos los bancos):",
            ),
            React.createElement("b", null, fmt(Fo)),
          ),
          previas.semanas.length > 0 &&
            React.createElement(
              "div",
              {
                style: { fontSize: 11.5, fontWeight: 400, color: previas.neto < 0 ? RED : MUTED },
                title:
                  "Lo cargado en semanas anteriores a " + semanaLabelCorta(ae[0]) + " sigue pendiente hasta que lo borres o lo cambies, y ya está sumado en el saldo acumulado. Semanas: " + previas.semanas.map(semanaLabelCorta).join(", "),
              },
              "Incluye lo cargado en semanas anteriores: ingresos " + fmt(previas.ingresos) + " · egresos " + fmt(previas.egresos),
            ),
        ),
      ),
      React.createElement(
        "div",
        { className: "cf-hscroll", ref: (s) => {
          (attachDragScroll(s), syncScrollGroup("cash", s));
        }, style: { overflowX: "scroll" } },
        React.createElement(
          "div",
          {
            "data-fija-izq": 1,
            style: {
              display: "grid",
              gridTemplateColumns: "260px repeat(" + ae.length + ", 110px)",
              minWidth: 260 + ae.length * 110,
            },
          },
          React.createElement("div", {
            style: {
              ...G,
              padding: "8px 18px",
              borderBottom: "1px solid " + BORDER,
              borderRight: "1px solid " + BORDER,
            },
          }),
          ae.map((s) =>
            React.createElement(
              "div",
              {
                key: s,
                style: {
                  ...G,
                  padding: "8px 6px",
                  fontSize: 11,
                  fontWeight: 700,
                  color: MUTED,
                  textAlign: "center",
                  borderBottom: "1px solid " + BORDER,
                  borderRight: "1px solid " + BORDER,
                },
              },
              "Sem. ",
              semanaLabelCorta(s),
            ),
          ),
          React.createElement(
            "div",
            {
              style: {
                padding: "6px 18px",
                fontSize: 12.5,
                fontWeight: 600,
                borderBottom: "1px solid " + BORDER,
                borderRight: "1px solid " + BORDER,
              },
            },
            "Ingresos",
          ),
          eo.map((s) =>
            React.createElement(
              "div",
              {
                key: s.semana,
                style: {
                  padding: "6px 6px",
                  fontSize: 12,
                  textAlign: "right",
                  color: GREEN,
                  borderBottom: "1px solid " + BORDER,
                  borderRight: "1px solid " + BORDER,
                },
              },
              fmt(s.ingresos),
            ),
          ),
          React.createElement(
            "div",
            {
              style: {
                padding: "6px 18px",
                fontSize: 12.5,
                fontWeight: 600,
                borderBottom: "1px solid " + BORDER,
                borderRight: "1px solid " + BORDER,
                background: ZEBRA,
              },
            },
            "Egresos",
          ),
          eo.map((s) =>
            React.createElement(
              "div",
              {
                key: s.semana,
                style: {
                  padding: "6px 6px",
                  fontSize: 12,
                  textAlign: "right",
                  color: RED,
                  borderBottom: "1px solid " + BORDER,
                  borderRight: "1px solid " + BORDER,
                  background: ZEBRA,
                },
              },
              fmt(s.egresos),
            ),
          ),
          React.createElement(
            "div",
            {
              style: {
                padding: "6px 18px",
                fontSize: 12.5,
                fontWeight: 700,
                color: NAVY,
                borderBottom: "1px solid " + BORDER,
                borderRight: "1px solid " + BORDER,
              },
            },
            "Neto semanal",
          ),
          eo.map((s) =>
            React.createElement(
              "div",
              {
                key: s.semana,
                style: {
                  padding: "6px 6px",
                  fontSize: 12,
                  textAlign: "right",
                  fontWeight: 700,
                  color: s.neto >= 0 ? GREEN : RED,
                  borderBottom: "1px solid " + BORDER,
                  borderRight: "1px solid " + BORDER,
                },
              },
              fmt(s.neto),
            ),
          ),
          React.createElement(
            "div",
            {
              style: {
                padding: "6px 18px",
                fontSize: 12.5,
                fontWeight: 700,
                background: "#F1E9D2",
                borderBottom: "1px solid " + BORDER,
                borderRight: "1px solid " + BORDER,
              },
            },
            "Saldo acumulado",
          ),
          vo.map((s, b) =>
            React.createElement(
              "div",
              {
                key: b,
                style: {
                  padding: "6px 6px",
                  fontSize: 12,
                  textAlign: "right",
                  fontWeight: 700,
                  background: "#F1E9D2",
                  color: s >= 0 ? NAVY : RED,
                  borderBottom: "1px solid " + BORDER,
                  borderRight: "1px solid " + BORDER,
                },
              },
              fmt(s),
            ),
          ),
          React.createElement(
            "div",
            {
              style: {
                padding: "6px 18px",
                fontSize: 12.5,
                fontWeight: 600,
                borderBottom: "1px solid " + BORDER,
                borderRight: "1px solid " + BORDER,
              },
            },
            "Caja",
          ),
          vo.map((s, b) =>
            React.createElement(
              "div",
              {
                key: b,
                style: {
                  padding: "6px 6px",
                  fontSize: 12,
                  textAlign: "right",
                  color: GREEN,
                  borderBottom: "1px solid " + BORDER,
                  borderRight: "1px solid " + BORDER,
                },
              },
              fmt(Math.max(s, 0)),
            ),
          ),
          React.createElement(
            "div",
            {
              style: {
                padding: "6px 18px",
                fontSize: 12.5,
                fontWeight: 600,
                borderBottom: "1px solid " + BORDER,
                borderRight: "1px solid " + BORDER,
                background: ZEBRA,
              },
            },
            "Utilizar acuerdo",
          ),
          vo.map((s, b) => {
            const R = Math.max(-s, 0),
              j = R > Fo;
            return React.createElement(
              "div",
              {
                key: b,
                style: {
                  padding: "6px 6px",
                  borderBottom: "1px solid " + BORDER,
                  borderRight: "1px solid " + BORDER,
                  background: ZEBRA,
                },
              },
              React.createElement(
                "div",
                { style: { fontSize: 12, textAlign: "right", fontWeight: j ? 700 : 400, color: j ? RED : GREEN } },
                fmt(R),
              ),
              React.createElement(
                "div",
                { style: { fontSize: 10, textAlign: "right", color: RED, visibility: j ? "visible" : "hidden" } },
                j ? "Faltan " + fmt(R - Fo) : " ",
              ),
            );
          }),
        ),
      ),
    ),
    React.createElement(
      "div",
      {
        style: {
          background: "#fff",
          borderRadius: 12,
          border: "1px solid " + BORDER,
          boxShadow: CARD_SHADOW,
          overflow: "hidden",
          marginTop: 20,
          maxWidth: 480,
        },
      },
      React.createElement(
        "div",
        {
          style: {
            padding: "10px 16px",
            fontWeight: 700,
            color: NAVY,
            background: "#EFEDE7",
            fontSize: 12.5,
            letterSpacing: 0.3,
          },
        },
        "BANCOS",
      ),
      React.createElement(
        "div",
        { className: "cf-hscroll", ref: attachDragScroll, style: { overflowX: "scroll" } },
        React.createElement(
          "div",
          { style: { display: "grid", gridTemplateColumns: "1.5fr 1fr 1fr 1fr 26px" } },
          React.createElement(
            "div",
            {
              style: {
                padding: "6px 14px",
                fontSize: 10,
                fontWeight: 700,
                color: MUTED,
                borderBottom: "1px solid " + BORDER,
                borderRight: "1px solid " + BORDER,
              },
            },
            "BANCO",
          ),
          React.createElement(
            "div",
            {
              style: {
                padding: "6px 5px",
                fontSize: 10,
                fontWeight: 700,
                color: MUTED,
                textAlign: "right",
                borderBottom: "1px solid " + BORDER,
                borderRight: "1px solid " + BORDER,
              },
            },
            "ACUERDO",
          ),
          React.createElement(
            "div",
            {
              style: {
                padding: "6px 5px",
                fontSize: 10,
                fontWeight: 700,
                color: MUTED,
                textAlign: "right",
                borderBottom: "1px solid " + BORDER,
                borderRight: "1px solid " + BORDER,
              },
            },
            "USADO",
          ),
          React.createElement(
            "div",
            {
              style: {
                padding: "6px 5px",
                fontSize: 10,
                fontWeight: 700,
                color: MUTED,
                textAlign: "right",
                borderBottom: "1px solid " + BORDER,
                borderRight: "1px solid " + BORDER,
              },
            },
            "DISP.",
          ),
          React.createElement("div", { style: { borderBottom: "1px solid " + BORDER } }),
          Ee.map((s, b) => {
            const R = (Number(s.acuerdo) || 0) - (Number(s.utilizado) || 0),
              j = b % 2 === 1 ? ZEBRA : "#fff";
            return React.createElement(
              React.Fragment,
              { key: s.id },
              React.createElement(
                "div",
                {
                  style: {
                    padding: "3px 5px 3px 14px",
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                    background: j,
                  },
                },
                g
                  ? React.createElement("input", {
                      placeholder: "Banco",
                      className: "cf-cell-input",
                      style: { ...go, fontSize: 11.5 },
                      value: s.nombre,
                      onChange: (Q) => Ho(s.id, "nombre", Q.target.value),
                    })
                  : React.createElement("span", { style: { fontSize: 11.5 } }, s.nombre),
              ),
              React.createElement(
                "div",
                {
                  style: {
                    padding: "3px 5px",
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                    background: j,
                  },
                },
                g
                  ? React.createElement(MilesInput, {
                      className: "cf-cell-input",
                      style: { ...go, textAlign: "right", fontSize: 11.5 },
                      value: s.acuerdo,
                      onChange: (Q) => Ho(s.id, "acuerdo", Q),
                      onFocus: (Q) => Q.target.select(),
                    })
                  : React.createElement(
                      "div",
                      { style: { textAlign: "right", fontSize: 11.5 } },
                      fmt(Number(s.acuerdo) || 0),
                    ),
              ),
              React.createElement(
                "div",
                {
                  style: {
                    padding: "3px 5px",
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                    background: j,
                  },
                },
                g
                  ? React.createElement(MilesInput, {
                      className: "cf-cell-input",
                      style: { ...go, textAlign: "right", fontSize: 11.5 },
                      value: s.utilizado,
                      onChange: (Q) => Ho(s.id, "utilizado", Q),
                      onFocus: (Q) => Q.target.select(),
                    })
                  : React.createElement(
                      "div",
                      { style: { textAlign: "right", fontSize: 11.5 } },
                      fmt(Number(s.utilizado) || 0),
                    ),
              ),
              React.createElement(
                "div",
                {
                  style: {
                    padding: "3px 5px",
                    textAlign: "right",
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: R >= 0 ? NAVY : RED,
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                    background: j,
                  },
                },
                fmt(R),
              ),
              React.createElement(
                "div",
                {
                  style: {
                    padding: "3px 2px",
                    borderBottom: "1px solid " + BORDER,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: j,
                  },
                },
                g &&
                  React.createElement(
                    "button",
                    {
                      onClick: () => sinPermisoParaEliminar() || nn(s.id),
                      style: { border: "none", background: "none", cursor: "pointer", color: RED, display: "flex" },
                    },
                    React.createElement(Trash2, { size: 12 }),
                  ),
              ),
            );
          }),
          React.createElement(
            "div",
            { style: { padding: "6px 14px", fontSize: 11.5, fontWeight: 700, color: NAVY, background: "#F1E9D2" } },
            "TOTAL",
          ),
          React.createElement(
            "div",
            {
              style: { padding: "6px 5px", fontSize: 11.5, fontWeight: 700, textAlign: "right", background: "#F1E9D2" },
            },
            fmt(qo),
          ),
          React.createElement(
            "div",
            {
              style: { padding: "6px 5px", fontSize: 11.5, fontWeight: 700, textAlign: "right", background: "#F1E9D2" },
            },
            fmt(ao),
          ),
          React.createElement(
            "div",
            {
              style: {
                padding: "6px 5px",
                fontSize: 11.5,
                fontWeight: 700,
                textAlign: "right",
                background: "#F1E9D2",
                color: Fo >= 0 ? NAVY : RED,
              },
            },
            fmt(Fo),
          ),
          React.createElement("div", { style: { background: "#F1E9D2" } }),
        ),
      ),
      g &&
        React.createElement(
          "div",
          { style: { padding: "8px 14px" } },
          React.createElement(
            "button",
            { onClick: zo, style: smallBtnGhost },
            React.createElement(Plus, { size: 13 }),
            " Agregar banco",
          ),
        ),
    ),
    React.createElement(
      "div",
      { style: { display: "flex", justifyContent: "center", marginTop: 20 } },
      React.createElement(
        "button",
        {
          onClick: () => Uo((s) => !s),
          style: {
            background: Zt ? NAVY : "#fff",
            color: Zt ? "#fff" : NAVY,
            border: "1px solid " + NAVY,
            padding: "10px 26px",
            borderRadius: 30,
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
          },
        },
        Zt ? "Cerrar simulación" : "Simular",
      ),
    ),
    Zt &&
      React.createElement(
        "div",
        {
          style: {
            background: "#fff",
            borderRadius: 12,
            border: "1px solid " + BORDER,
            boxShadow: CARD_SHADOW,
            overflow: "hidden",
            marginTop: 16,
          },
        },
        React.createElement(
          "div",
          {
            style: {
              padding: "12px 18px",
              fontWeight: 700,
              color: NAVY,
              background: "#EFEDE7",
              fontSize: 13,
              letterSpacing: 0.3,
            },
          },
          "SIMULACIÓN DE CASH",
          botonImprimir(imprimirCashSimulado, "PDF de la simulación (A3 apaisado, bloques de 18 semanas uno debajo del otro)"),
        ),
        React.createElement(
          "div",
          { style: { padding: "12px 18px", fontSize: 11.5, color: MUTED, borderBottom: "1px solid " + BORDER } },
          "Agregá líneas de venta hipotéticas en las semanas que quieras, para ver cómo quedaría el Saldo Acumulado y el uso del Acuerdo Bancario si se concretan. Al lado del nombre se ve el total de la línea. En la sublínea de costo poné el markup (MUP %): MIA calcula el costo (venta total ÷ (1 + MUP)) y lo resta como egreso: si ponés en cuántas semanas, lo reparte en partes iguales desde la primera semana con venta de la línea; si no, cada semana el costo de su venta. No modifica los Ingresos ni Egresos reales de arriba.",
        ),
        React.createElement(
          "div",
          {
            className: "cf-hscroll cf-nobar",
            ref: (s) => {
              (attachDragScroll(s), syncScrollGroup("cash", s));
            },
            style: { overflowX: "scroll" },
          },
          React.createElement(
            "div",
            {
              "data-fija-izq": 1,
              style: {
                display: "grid",
                gridTemplateColumns: "260px repeat(" + ae.length + ", 110px) 40px",
                minWidth: 300 + ae.length * 110,
              },
            },
            React.createElement(
              "div",
              {
                style: {
                  ...G,
                  padding: "8px 18px",
                  fontSize: 11,
                  fontWeight: 700,
                  color: MUTED,
                  borderBottom: "1px solid " + BORDER,
                  borderRight: "1px solid " + BORDER,
                },
              },
              "LÍNEA DE VENTA SIMULADA",
            ),
            ae.map((s) =>
              React.createElement(
                "div",
                {
                  key: s,
                  style: {
                    ...G,
                    padding: "8px 6px",
                    fontSize: 11,
                    fontWeight: 700,
                    color: MUTED,
                    textAlign: "center",
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                  },
                },
                semanaLabelCorta(s),
              ),
            ),
            React.createElement("div", { style: { ...G, borderBottom: "1px solid " + BORDER } }),
            qt.length === 0
              ? React.createElement(
                  "div",
                  { style: { gridColumn: "1 / -1", padding: 16, fontSize: 12.5, color: MUTED } },
                  "Todavía no agregaste ninguna línea de ingreso a simular.",
                )
              : qt.map((s, b) => {
                  // Sección 156: diseño compacto, con los campos a completar marcados (recuadro blanco).
                  const campo = {
                      border: "1px solid #D3CBB8",
                      background: "#fff",
                      borderRadius: 4,
                      padding: "2px 6px",
                      height: 24,
                      boxSizing: "border-box",
                      fontSize: 11.5,
                      fontFamily: "inherit",
                      color: TEXT,
                      outline: "none",
                    },
                    celda = (extra) => ({ padding: "3px 4px", borderBottom: "1px solid " + BORDER, borderRight: "1px solid " + BORDER, ...extra }),
                    FONDO_COSTO = "#FAF7F0",
                    costoTotal = costoSimulado(ventaBaseLineaSimulada(s), s.markup),
                    cargado = totalLineaSimulada(s),
                    f = faltaCargarLineaSimulada(s),
                    ok = f != null && Math.abs(f) < 1,
                    colorCtrl = f == null ? MUTED : ok ? GREEN : f > 0 ? GOLD : RED;
                  return React.createElement(
                    React.Fragment,
                    { key: s.id },
                    // Línea de venta: nombre y venta total en una sola fila.
                    React.createElement(
                      "div",
                      { style: celda({ padding: "3px 8px 3px 14px", borderTop: b > 0 ? "2px solid " + BORDER : "none", display: "flex", alignItems: "center", gap: 6 }) },
                      // Sección 157: eliminar la línea, a la izquierda (antes estaba al final de todas las semanas).
                      React.createElement(
                        "button",
                        {
                          onClick: () => sinPermisoParaEliminar() || (window.confirm("¿Eliminar la línea de simulación" + (s.nombre ? " \"" + s.nombre + "\"" : "") + "?") && xt(s.id)),
                          title: "Eliminar esta línea de simulación",
                          style: { border: "none", background: "none", cursor: "pointer", color: RED, display: "flex", padding: 0, flexShrink: 0 },
                        },
                        React.createElement(Trash2, { size: 14 }),
                      ),
                      React.createElement("input", {
                        placeholder: "Cliente / obra",
                        className: "cf-cell-input",
                        style: { ...campo, flex: 1, minWidth: 0, fontWeight: 700, fontSize: 12 },
                        value: s.nombre,
                        onChange: (j) => yn(s.id, j.target.value),
                      }),
                      React.createElement(MilesInput, {
                        className: "cf-cell-input",
                        placeholder: "Venta $",
                        title: "Venta total de la línea (ej. 1.000.000). El costo se calcula sobre esta venta.",
                        style: { ...campo, width: 104, textAlign: "right" },
                        value: s.ventaTotal ?? "",
                        onChange: (j) => setVentaSim(s.id, j),
                      }),
                    ),
                    ae.map((j, Q) =>
                      React.createElement(
                        "div",
                        { key: j, style: celda({ borderTop: b > 0 ? "2px solid " + BORDER : "none" }) },
                        React.createElement(MilesInput, {
                          className: "cf-cell-input",
                          style: { ...campo, width: "100%", textAlign: "right", color: GREEN },
                          value: s.valores[j] ?? "",
                          onChange: (J) => _e(s.id, j, J),
                          onPaste: (J) => we(J, Q, b),
                        }),
                      ),
                    ),
                    React.createElement(
                      "div",
                      {
                        style: {
                          borderBottom: "1px solid " + BORDER,
                          borderTop: b > 0 ? "2px solid " + BORDER : "none",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        },
                      },
                      React.createElement(
                        "button",
                        {
                          onClick: () => sinPermisoParaEliminar() || (window.confirm("¿Eliminar la línea de simulación" + (s.nombre ? " \"" + s.nombre + "\"" : "") + "?") && xt(s.id)),
                          title: "Eliminar esta línea de simulación",
                          style: { border: "none", background: "none", cursor: "pointer", color: RED, display: "flex" },
                        },
                        React.createElement(Trash2, { size: 13 }),
                      ),
                    ),
                    // Sublínea de costo (markup y en cuántas semanas): resta como egreso en la simulación.
                    React.createElement(
                      "div",
                      { style: celda({ padding: "3px 8px 3px 14px", background: FONDO_COSTO, display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, color: MUTED }) },
                      "↳ Costo · MUP",
                      React.createElement("input", {
                        className: "cf-cell-input",
                        inputMode: "decimal",
                        placeholder: "%",
                        title: "Markup de la obra: costo total = venta de la línea ÷ (1 + MUP%)",
                        style: { ...campo, width: 44, textAlign: "right" },
                        value: s.markup ?? "",
                        onChange: (j) => setMupSim(s.id, j.target.value.replace(/[^0-9.,\-]/g, "")),
                      }),
                      "% en",
                      React.createElement("input", {
                        className: "cf-cell-input",
                        inputMode: "numeric",
                        placeholder: "—",
                        title: "En cuántas semanas se paga el costo, a partir de la primera semana con cobro de esta línea (vacío: cada semana el costo de su venta)",
                        style: { ...campo, width: 34, textAlign: "right" },
                        value: s.semanasCosto ?? "",
                        onChange: (j) => setSemCostoSim(s.id, j.target.value.replace(/[^0-9]/g, "")),
                      }),
                      "sem.",
                    ),
                    ae.map((j) =>
                      React.createElement(
                        "div",
                        { key: j, style: celda({ padding: "6px 8px", fontSize: 11.5, textAlign: "right", color: RED, background: FONDO_COSTO }) },
                        (costosLinea[s.id] || {})[j] ? "-" + fmt(costosLinea[s.id][j]) : "",
                      ),
                    ),
                    React.createElement("div", { style: { borderBottom: "1px solid " + BORDER, background: FONDO_COSTO } }),
                    // Sección 155: fila de control (cargado en semanas contra la venta) y costo total.
                    React.createElement(
                      "div",
                      {
                        style: {
                          gridColumn: "1 / -1",
                          padding: "3px 14px 4px",
                          borderBottom: "1px solid " + BORDER,
                          background: FONDO_COSTO,
                          fontSize: 11,
                          color: MUTED,
                          display: "flex",
                          gap: 12,
                        },
                      },
                      React.createElement("span", null, "Control: cargado ", React.createElement("b", { style: { color: NAVY } }, fmt(cargado)), f != null ? " de " : "", f != null && React.createElement("b", { style: { color: NAVY } }, fmt(Number(s.ventaTotal) || 0))),
                      React.createElement(
                        "b",
                        { style: { color: colorCtrl } },
                        f == null ? "cargá la venta para controlar" : ok ? "✓ completo" : f > 0 ? "falta " + fmt(f) : "sobra " + fmt(-f),
                      ),
                      costoTotal > 0 && React.createElement("span", null, "· Costo total ", React.createElement("b", { style: { color: RED } }, "-" + fmt(costoTotal))),
                    ),
                  );
                }),
            qt.length > 0 &&
              React.createElement(
                React.Fragment,
                null,
                React.createElement(
                  "div",
                  {
                    style: {
                      padding: "7px 18px",
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: NAVY,
                      background: "#F1E9D2",
                      borderRight: "1px solid " + BORDER,
                      display: "flex",
                      flexDirection: "column",
                      gap: 1,
                    },
                  },
                  // Sección 158/159: título chico arriba y el total de todas las semanas abajo (antes no entraba).
                  React.createElement("span", { style: { fontSize: 10.5, letterSpacing: 0.3 } }, "TOTAL INGRESOS SIMULADOS"),
                  React.createElement("span", { style: { color: GREEN, fontSize: 13.5 } }, fmt(ae.reduce((t, w) => t + (Mo[w] || 0), 0))),
                ),
                ae.map((s) =>
                  React.createElement(
                    "div",
                    {
                      key: s,
                      style: {
                        padding: "7px 6px",
                        fontSize: 12,
                        fontWeight: 700,
                        textAlign: "right",
                        background: "#F1E9D2",
                        borderRight: "1px solid " + BORDER,
                        color: GREEN,
                      },
                    },
                    fmt(Mo[s] || 0),
                  ),
                ),
                React.createElement("div", { style: { background: "#F1E9D2" } }),
              ),
            // Sección 153: total de costos simulados y neto (venta − costo), que es lo que suma al saldo.
            hayCostoSim &&
              [
                ["TOTAL COSTOS SIMULADOS", (w) => -(CoSim[w] || 0), "#fff"],
                ["NETO SIMULADO (VENTA − COSTO)", (w) => (Mo[w] || 0) - (CoSim[w] || 0), "#F1E9D2"],
              ].map(([et, fn, bg]) =>
                React.createElement(
                  React.Fragment,
                  { key: et },
                  React.createElement(
                    "div",
                    { style: { padding: "7px 18px", fontSize: 12.5, fontWeight: 700, color: NAVY, background: bg, borderRight: "1px solid " + BORDER, borderTop: "1px solid " + BORDER, display: "flex", flexDirection: "column", gap: 1 } },
                    React.createElement("span", { style: { fontSize: 10.5, letterSpacing: 0.3 } }, et),
                    React.createElement(
                      "span",
                      { style: { fontSize: 13.5, color: ae.reduce((t, w) => t + fn(w), 0) < 0 ? RED : GREEN } },
                      fmt(ae.reduce((t, w) => t + fn(w), 0)),
                    ),
                  ),
                  ae.map((w) =>
                    React.createElement(
                      "div",
                      { key: w, style: { padding: "7px 6px", fontSize: 12, fontWeight: 700, textAlign: "right", background: bg, borderRight: "1px solid " + BORDER, borderTop: "1px solid " + BORDER, color: fn(w) < 0 ? RED : GREEN } },
                      fmt(fn(w)),
                    ),
                  ),
                  React.createElement("div", { style: { background: bg, borderTop: "1px solid " + BORDER } }),
                ),
              ),
          ),
        ),
        React.createElement(
          "div",
          { style: { padding: "10px 18px" } },
          React.createElement(
            "button",
            { onClick: pn, style: smallBtnPrimary },
            React.createElement(Plus, { size: 13 }),
            " Agregar línea de ingreso",
          ),
        ),
        React.createElement(
          "div",
          {
            className: "cf-hscroll",
            ref: (s) => {
              (attachDragScroll(s), syncScrollGroup("cash", s));
            },
            style: { overflowX: "scroll", borderTop: "1px solid " + BORDER },
          },
          React.createElement(
            "div",
            {
              "data-fija-izq": 1,
              style: {
                display: "grid",
                gridTemplateColumns: "260px repeat(" + ae.length + ", 110px)",
                minWidth: 260 + ae.length * 110,
              },
            },
            React.createElement("div", {
              style: {
                ...G,
                padding: "8px 18px",
                borderBottom: "1px solid " + BORDER,
                borderRight: "1px solid " + BORDER,
              },
            }),
            ae.map((s) =>
              React.createElement(
                "div",
                {
                  key: s,
                  style: {
                    ...G,
                    padding: "8px 6px",
                    fontSize: 11,
                    fontWeight: 700,
                    color: MUTED,
                    textAlign: "center",
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                  },
                },
                "Sem. ",
                semanaLabelCorta(s),
              ),
            ),
            React.createElement(
              "div",
              {
                style: {
                  padding: "6px 18px",
                  fontSize: 12.5,
                  fontWeight: 600,
                  borderBottom: "1px solid " + BORDER,
                  borderRight: "1px solid " + BORDER,
                },
              },
              "Saldo acumulado (real)",
            ),
            vo.map((s, b) =>
              React.createElement(
                "div",
                {
                  key: b,
                  style: {
                    padding: "6px 6px",
                    fontSize: 12,
                    textAlign: "right",
                    color: s >= 0 ? MUTED : RED,
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                  },
                },
                fmt(s),
              ),
            ),
            React.createElement(
              "div",
              {
                style: {
                  padding: "6px 18px",
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: NAVY,
                  background: "#F1E9D2",
                  borderBottom: "1px solid " + BORDER,
                  borderRight: "1px solid " + BORDER,
                },
              },
              "Saldo acumulado (con simulación)",
            ),
            Yo.map((s, b) =>
              React.createElement(
                "div",
                {
                  key: b,
                  style: {
                    padding: "6px 6px",
                    fontSize: 12,
                    textAlign: "right",
                    fontWeight: 700,
                    background: "#F1E9D2",
                    color: s >= 0 ? NAVY : RED,
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                  },
                },
                fmt(s),
              ),
            ),
            React.createElement(
              "div",
              {
                style: {
                  padding: "6px 18px",
                  fontSize: 12.5,
                  fontWeight: 600,
                  borderBottom: "1px solid " + BORDER,
                  borderRight: "1px solid " + BORDER,
                  background: ZEBRA,
                },
              },
              "Utilizar acuerdo (con simulación)",
            ),
            Yo.map((s, b) => {
              const R = Math.max(-s, 0),
                j = R > Fo;
              return React.createElement(
                "div",
                {
                  key: b,
                  style: {
                    padding: "6px 6px",
                    borderBottom: "1px solid " + BORDER,
                    borderRight: "1px solid " + BORDER,
                    background: ZEBRA,
                  },
                },
                React.createElement(
                  "div",
                  { style: { fontSize: 12, textAlign: "right", fontWeight: j ? 700 : 400, color: j ? RED : GREEN } },
                  fmt(R),
                ),
                React.createElement(
                  "div",
                  { style: { fontSize: 10, textAlign: "right", color: RED, visibility: j ? "visible" : "hidden" } },
                  j ? "Faltan " + fmt(R - Fo) : " ",
                ),
              );
            }),
          ),
        ),
      ),
    React.createElement(CashSlides, { data: Wn, refs: Kt }),
    React.createElement(
      "div",
      { style: { display: "flex", justifyContent: "flex-end", marginTop: 24 } },
      React.createElement(
        "button",
        {
          onClick: Zo,
          disabled: Ot,
          style: {
            display: "flex",
            alignItems: "center",
            gap: 8,
            background: NAVY,
            color: "#fff",
            border: "1px solid " + GOLD,
            padding: "12px 20px",
            borderRadius: 30,
            fontWeight: 700,
            fontSize: 13,
            cursor: Ot ? "default" : "pointer",
            boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
            opacity: Ot ? 0.7 : 1,
          },
        },
        React.createElement(Download, { size: 15 }),
        " ",
        Ot ? "Generando presentación..." : "Descargar presentación del Cash (PDF)",
      ),
    ),
    kt &&
      React.createElement(
        "div",
        {
          style: {
            position: "fixed",
            inset: 0,
            background: "rgba(20,20,20,0.6)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          },
          onClick: () => Oe(null),
        },
        React.createElement(
          "div",
          {
            style: { background: "#fff", borderRadius: 12, width: "90%", maxWidth: 420, padding: 20 },
            onClick: (s) => s.stopPropagation(),
          },
          React.createElement(
            "div",
            { style: { fontSize: 13, fontWeight: 700, color: NAVY, marginBottom: 4 } },
            "Comentario",
          ),
          React.createElement("div", { style: { fontSize: 11.5, color: MUTED, marginBottom: 10 } }, kt.titulo),
          React.createElement("textarea", {
            autoFocus: true,
            value: jt,
            onChange: (s) => q(s.target.value),
            disabled: !g,
            placeholder: "Escribí una aclaración para esta celda...",
            style: {
              ...inputStyle,
              width: "100%",
              minHeight: 90,
              resize: "vertical",
              boxSizing: "border-box",
              fontFamily: "inherit",
            },
          }),
          React.createElement(
            "div",
            { style: { display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 } },
            React.createElement("button", { onClick: () => Oe(null), style: smallBtnGhost }, "Cerrar"),
            g &&
              k[kt.clave] &&
              React.createElement(
                "button",
                { onClick: bo, style: { ...smallBtnGhost, color: RED, borderColor: RED } },
                "Borrar comentario",
              ),
            g && React.createElement("button", { onClick: Ve, style: smallBtnPrimary }, "Guardar"),
          ),
        ),
      ),
    l &&
      React.createElement(
        "div",
        {
          style: {
            position: "fixed",
            inset: 0,
            background: "rgba(20,20,20,0.6)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          },
          onClick: () => I(null),
        },
        React.createElement(
          "div",
          {
            style: { background: "#fff", borderRadius: 12, width: "90%", maxWidth: 420, padding: 20 },
            onClick: (s) => s.stopPropagation(),
          },
          React.createElement(
            "div",
            { style: { fontSize: 13, fontWeight: 700, color: NAVY, marginBottom: 4 } },
            "Comentario",
          ),
          React.createElement("div", { style: { fontSize: 11.5, color: MUTED, marginBottom: 10 } }, l.titulo),
          React.createElement("textarea", {
            autoFocus: true,
            value: U,
            onChange: (s) => ce(s.target.value),
            disabled: !g,
            placeholder: "Escribí una aclaración para esta celda...",
            style: {
              ...inputStyle,
              width: "100%",
              minHeight: 90,
              resize: "vertical",
              boxSizing: "border-box",
              fontFamily: "inherit",
            },
          }),
          React.createElement(
            "div",
            { style: { display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 } },
            React.createElement("button", { onClick: () => I(null), style: smallBtnGhost }, "Cerrar"),
            g &&
              ne[l.clave] &&
              React.createElement(
                "button",
                { onClick: Ke, style: { ...smallBtnGhost, color: RED, borderColor: RED } },
                "Borrar comentario",
              ),
            g && React.createElement("button", { onClick: ge, style: smallBtnPrimary }, "Guardar"),
          ),
        ),
      ),
    Y &&
      React.createElement(
        "div",
        {
          style: {
            position: "fixed",
            inset: 0,
            background: "rgba(20,20,20,0.6)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          },
          onClick: () => se(null),
        },
        React.createElement(
          "div",
          {
            style: { background: "#fff", borderRadius: 12, width: "90%", maxWidth: 420, padding: 20 },
            onClick: (s) => s.stopPropagation(),
          },
          React.createElement(
            "div",
            { style: { fontSize: 13, fontWeight: 700, color: NAVY, marginBottom: 4 } },
            "Comentario",
          ),
          React.createElement("div", { style: { fontSize: 11.5, color: MUTED, marginBottom: 10 } }, Y.titulo),
          React.createElement("textarea", {
            autoFocus: true,
            value: be,
            onChange: (s) => Ue(s.target.value),
            disabled: !g,
            placeholder: "Escribí una aclaración para esta celda...",
            style: {
              ...inputStyle,
              width: "100%",
              minHeight: 90,
              resize: "vertical",
              boxSizing: "border-box",
              fontFamily: "inherit",
            },
          }),
          React.createElement(
            "div",
            { style: { display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 } },
            React.createElement("button", { onClick: () => se(null), style: smallBtnGhost }, "Cerrar"),
            g &&
              Pe[Y.clave] &&
              React.createElement(
                "button",
                { onClick: Io, style: { ...smallBtnGhost, color: RED, borderColor: RED } },
                "Borrar comentario",
              ),
            g && React.createElement("button", { onClick: pt, style: smallBtnPrimary }, "Guardar"),
          ),
        ),
      ),
  );
}
