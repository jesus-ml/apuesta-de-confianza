// Motor de ejercicios con números aleatorios.
// Usa la librería math.js (variable global `math`), que se carga con <script> antes que este módulo.
//
// Una PLANTILLA tiene esta forma (todo es texto, así se puede guardar en Firebase o escribir a mano):
// {
//   enunciado: "Deriva $f(x) = [[a]]x^{[[b]]}$",     texto con LaTeX entre $...$; [[expr]] se reemplaza por su valor
//   variables: "a = entero(2, 9)\nb = entero(2, 6)",  una por renglón; pueden usar las anteriores (c = a*b)
//   condicion: "a != b",                              opcional: si no se cumple, se vuelven a sortear
//   tipo: "expresion" | "numero" | "varios",
//   respuesta: "a*b*x^(b-1)",                         en «varios», una respuesta por campo separadas con «;»
//   variable: "x",                                    solo para «expresion» (puede ser "x,y")
//   campos: "x; y",                                   solo para «varios»: etiquetas de cada casilla
//   tolerancia: 0.01                                  opcional, para «numero» y «varios» (error relativo)
// }
//
// Funciones para sortear: entero(a, b), enteroNo0(a, b), decimal(a, b, decimales), elegir(v1, v2, ...).
// Funciones para escribir bonito en el enunciado: coef(a) → "" si a = 1, "-" si a = -1;
// signo(a) → "+ 3" o "- 3" (para términos que van después de otro); signoCoef(a) → "+" , "-", "+ 3", "- 3".

const M = () => globalThis.math;

function numTexto(v) {
  if (typeof v === "string") return v;
  if (typeof v === "boolean") return v ? "1" : "0";
  if (v && typeof v === "object" && "re" in v) return String(v);
  const n = Number(v);
  if (n === Infinity) return "\\infty";
  if (n === -Infinity) return "-\\infty";
  if (!Number.isFinite(n)) return String(v);
  if (Number.isInteger(n)) return String(n);
  return String(Math.round(n * 1e4) / 1e4);
}

function funcionesSorteo(rnd) {
  const entero = (a, b) => Math.floor(rnd() * (Math.floor(b) - Math.ceil(a) + 1)) + Math.ceil(a);
  return {
    entero,
    enteroNo0: (a, b) => { for (let i = 0; i < 200; i++) { const v = entero(a, b); if (v !== 0) return v; } return 1; },
    decimal: (a, b, d = 1) => { const f = 10 ** d; return Math.round((a + rnd() * (b - a)) * f) / f; },
    elegir: (...xs) => xs[Math.floor(rnd() * xs.length)],
    coef: (a) => (a === 1 ? "" : a === -1 ? "-" : numTexto(a)),
    signo: (a) => (a < 0 ? "- " + numTexto(-a) : "+ " + numTexto(a)),
    signoCoef: (a) => (a === 1 ? "+" : a === -1 ? "-" : a < 0 ? "- " + numTexto(-a) : "+ " + numTexto(a)),
    intervalo: (lo, hi, ci, cd) => intervaloTex(lo, hi, ci, cd),
    desig: (lo, hi, ci, cd) => desigTex(lo, hi, ci, cd),
  };
}

// ---------- Intervalos ----------
// Un intervalo se guarda como [lo, hi, ci, cd]: extremos (pueden ser ±Infinity) y 1 si el extremo está cerrado.
export function intervaloTex(lo, hi, ci, cd) {
  const izq = lo === -Infinity || !Number(ci) ? "(" : "[";
  const der = hi === Infinity || !Number(cd) ? ")" : "]";
  return izq + numTexto(lo) + ", " + numTexto(hi) + der;
}
export function desigTex(lo, hi, ci, cd) {
  if (lo === -Infinity && hi === Infinity) return "x \\in \\mathbb{R}";
  if (lo === -Infinity) return "x " + (Number(cd) ? "\\le " : "< ") + numTexto(hi);
  if (hi === Infinity) return "x " + (Number(ci) ? "\\ge " : "> ") + numTexto(lo);
  return numTexto(lo) + (Number(ci) ? " \\le " : " < ") + "x" + (Number(cd) ? " \\le " : " < ") + numTexto(hi);
}
function numExtremo(t) {
  const x = normalizar(t).replace(/\binfinito\b|\binf\b|∞/gi, "Infinity").replace(/^\+/, "");
  if (!x) throw new Error("vacío");
  const v = Number(M().evaluate(x));
  if (Number.isNaN(v)) throw new Error("no es número");
  return v;
}
// Lee lo que escribió el alumno como intervalo: «[-2, 5)», «(-inf; 3]».
export function leerIntervalo(t) {
  const s = String(t || "").trim().replace(/−/g, "-");
  const m = s.match(/^([\[(])(.*)([\])])$/);
  if (!m) return null;
  const partes = m[2].includes(";") ? m[2].split(";") : m[2].split(",");
  if (partes.length !== 2) return null;
  try { return { lo: numExtremo(partes[0]), hi: numExtremo(partes[1]), ci: m[1] === "[" ? 1 : 0, cd: m[3] === "]" ? 1 : 0 }; }
  catch { return null; }
}
// Lee una desigualdad: «-2 <= x < 5», «x >= 6», «3 > x».
export function leerDesigualdad(t) {
  const s = String(t || "").replace(/≤|=</g, "<=").replace(/≥|=>/g, ">=").replace(/−/g, "-").replace(/\s+/g, "");
  const p = s.split(/(<=|>=|<|>)/);
  const menor = (o) => o === "<" || o === "<=", mayor = (o) => o === ">" || o === ">=", igual = (o) => o.includes("=") ? 1 : 0;
  try {
    if (p.length === 3) {
      let [L, op, R] = p;
      if (R === "x" && L !== "x") { [L, R] = [R, L]; op = { "<": ">", "<=": ">=", ">": "<", ">=": "<=" }[op]; }
      if (L !== "x") return null;
      const v = numExtremo(R);
      return menor(op) ? { lo: -Infinity, hi: v, ci: 0, cd: igual(op) } : { lo: v, hi: Infinity, ci: igual(op), cd: 0 };
    }
    if (p.length === 5 && p[2] === "x") {
      const [A, o1, , o2, B] = p;
      if (menor(o1) && menor(o2)) return { lo: numExtremo(A), hi: numExtremo(B), ci: igual(o1), cd: igual(o2) };
      if (mayor(o1) && mayor(o2)) return { lo: numExtremo(B), hi: numExtremo(A), ci: igual(o2), cd: igual(o1) };
    }
  } catch { return null; }
  return null;
}
const mismoExtremo = (a, b) => (Number.isFinite(a) || Number.isFinite(b)) ? cerca(a, b, 1e-6) : a === b;
function mismoIntervalo(x, y) {
  if (!x || !y) return false;
  if (!mismoExtremo(x.lo, y.lo) || !mismoExtremo(x.hi, y.hi)) return false;
  // En ±∞ el corchete siempre está mal: el alumno debe usar paréntesis.
  const ci = x.lo === -Infinity ? 0 : x.ci, cd = x.hi === Infinity ? 0 : x.cd;
  if (y.lo === -Infinity && x.ci) return false;
  if (y.hi === Infinity && x.cd) return false;
  return ci === (y.lo === -Infinity ? 0 : Number(y.ci)) && cd === (y.hi === Infinity ? 0 : Number(y.cd));
}
function esperadoIntervalo(ej) {
  const [lo, hi, ci, cd] = ej.respuestas.map((r) => Number(M().evaluate(r, ej.valores)));
  return { lo, hi, ci: ci ? 1 : 0, cd: cd ? 1 : 0 };
}
const sinAcentos = (t) => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

function lineas(txt) {
  return String(txt || "").split(/\n|;(?![^(]*\))/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
}

// Sortea los valores de la plantilla y arma el ejercicio.
export function generar(pl, rnd = Math.random) {
  const f = funcionesSorteo(rnd);
  let sc = null;
  for (let intento = 0; intento < 100; intento++) {
    const s = { ...f };
    for (const l of lineas(pl.variables)) {
      const m = l.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/);
      if (!m) throw new Error("No entiendo el renglón de variables: «" + l + "». Usa la forma  nombre = expresión");
      s[m[1]] = M().evaluate(m[2], s);
    }
    if (!pl.condicion || M().evaluate(pl.condicion, s)) { sc = s; break; }
  }
  if (!sc) throw new Error("No encontré números que cumplan la condición «" + pl.condicion + "».");
  const valores = {};
  for (const k of Object.keys(sc)) if (!(k in f)) valores[k] = sc[k];

  const enunciado = String(pl.enunciado || "").replace(/\[\[([^\]]+)\]\]/g, (_, e) => numTexto(M().evaluate(e, sc)));
  const tipo = pl.tipo || "numero";
  const respuestas = String(pl.respuesta || "").split(";").map((r) => r.trim()).filter(Boolean);
  const campos = tipo === "varios" ? String(pl.campos || "").split(";").map((c) => c.trim()).filter(Boolean) : [""];
  while (tipo === "varios" && campos.length < respuestas.length) campos.push("");

  const opciones = tipo === "opcion" ? String(pl.opciones || "").split(";").map((o) => o.trim().replace(/\[\[([^\]]+)\]\]/g, (_, e) => numTexto(M().evaluate(e, sc)))).filter(Boolean) : [];
  const variosResp = tipo === "varios" || tipo === "intervalo" || tipo === "desigualdad";
  const pista = String(pl.pista || "").replace(/\[\[([^\]]+)\]\]/g, (_, e) => numTexto(M().evaluate(e, sc)));
  return {
    enunciado,
    pista,
    tipo,
    opciones,
    valores,
    respuestas: variosResp ? respuestas : [respuestas[0] || "0"],
    campos: tipo === "varios" ? campos : [""],
    variable: String(pl.variable || "x"),
    tolerancia: Number(pl.tolerancia) || 1e-6,
  };
}

// Reemplaza las variables sorteadas dentro de una expresión (para mostrar la respuesta correcta).
function sustituir(expr, valores) {
  return M().parse(expr).transform((n) =>
    n.isSymbolNode && n.name in valores && typeof valores[n.name] === "number" ? new (M().ConstantNode)(valores[n.name]) : n);
}

// Escritura en LaTeX más natural: «-20x^3» en vez de «-(20·x^3)».
const esSuma = (n) => n.isOperatorNode && (n.fn === "add" || n.fn === "subtract");
function manejador(node, options) {
  if (node.isOperatorNode && node.fn === "unaryMinus") {
    const a = node.args[0], t = a.toTex(options);
    return "-" + (esSuma(a) ? "\\left(" + t + "\\right)" : t);
  }
  if (node.isOperatorNode && node.fn === "multiply" && node.args.length === 2 && node.args[0].isConstantNode && !node.args[1].isConstantNode) {
    const b = node.args[1], t = b.toTex(options);
    return node.args[0].toTex(options) + (esSuma(b) ? "\\left(" + t + "\\right)" : t);
  }
}
const OPC = { parenthesis: "auto", implicit: "hide", handler: manejador };

// Convierte lo que escribe el alumno a algo que math.js entiende.
export function normalizar(t) {
  return String(t || "")
    .trim()
    .replace(/[×·⋅]/g, "*").replace(/÷/g, "/").replace(/−/g, "-")
    .replace(/√\s*(\d+(?:\.\d+)?|[a-zA-Z])/g, "sqrt($1)").replace(/√/g, "sqrt").replace(/π/g, "pi").replace(/∞/g, "Infinity")
    .replace(/≤/g, "<=").replace(/≥/g, ">=")
    .replace(/\bsen\b/g, "sin").replace(/\btg\b/g, "tan").replace(/\bln\b/g, "log")
    .replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2"); // 2,5 → 2.5
}

export function aTex(t) {
  const s = String(t || "").trim();
  if (/^[\[(].*[,;].*[\])]$/.test(s)) { const v = leerIntervalo(s); return v ? intervaloTex(v.lo, v.hi, v.ci, v.cd) : null; }
  if (/[<>≤≥]/.test(s)) { const v = leerDesigualdad(s); return v ? desigTex(v.lo, v.hi, v.ci, v.cd) : null; }
  try { return M().parse(normalizar(t)).toTex(OPC); } catch { return null; }
}

function valorNum(expr, scope = {}) {
  const v = M().evaluate(expr, scope);
  const n = typeof v === "number" ? v : Number(v);
  return n;
}

function cerca(a, b, tol) {
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
}

// Revisa la respuesta. `entradas` es un arreglo de textos (uno por casilla).
export function revisar(ej, entradas) {
  try {
    if (ej.tipo === "intervalo") return mismoIntervalo(leerIntervalo(entradas[0]), esperadoIntervalo(ej));
    if (ej.tipo === "desigualdad") return mismoIntervalo(leerDesigualdad(entradas[0]), esperadoIntervalo(ej));
    if (ej.tipo === "opcion") {
      const v = String(entradas[0] ?? "").trim(), ok = Number(M().evaluate(ej.respuestas[0], ej.valores));
      if (!v) return false;
      const i = /^\d+$/.test(v) ? Number(v) : ej.opciones.findIndex((o) => sinAcentos(o) === sinAcentos(v));
      return i === ok;
    }
    if (ej.tipo === "expresion") {
      const txt = normalizar(entradas[0]);
      if (!txt) return false;
      const alumno = M().compile(txt), correcto = M().compile(ej.respuestas[0]);
      const vars = ej.variable.split(",").map((v) => v.trim()).filter(Boolean);
      let validos = 0;
      for (let k = 0; k < 40 && validos < 8; k++) {
        const punto = {};
        vars.forEach((v, i) => { punto[v] = 0.37 + ((k * 0.731 + i * 0.419) % 2.6); });
        const esperado = Number(correcto.evaluate({ ...ej.valores, ...punto }));
        if (!Number.isFinite(esperado)) continue;
        const dado = Number(alumno.evaluate({ ...punto }));
        if (!cerca(dado, esperado, 1e-6)) return false;
        validos++;
      }
      return validos >= 3;
    }
    return ej.respuestas.every((r, i) => {
      const txt = normalizar(entradas[i]);
      if (!txt) return false;
      return cerca(valorNum(txt), valorNum(r, ej.valores), ej.tolerancia);
    });
  } catch {
    return false;
  }
}

// Índice de la opción correcta (tipo «opcion»).
export function opcionCorrecta(ej) { return Number(M().evaluate(ej.respuestas[0], ej.valores)); }

// Respuesta correcta en LaTeX, para mostrarla después de calificar.
export function respuestaTex(ej) {
  if (ej.tipo === "intervalo") { const e = esperadoIntervalo(ej); return intervaloTex(e.lo, e.hi, e.ci, e.cd); }
  if (ej.tipo === "desigualdad") { const e = esperadoIntervalo(ej); return desigTex(e.lo, e.hi, e.ci, e.cd); }
  if (ej.tipo === "opcion") return "\\text{" + (ej.opciones[Number(M().evaluate(ej.respuestas[0], ej.valores))] || "").replace(/[{}\\]/g, "") + "}";
  const partes = ej.respuestas.map((r, i) => {
    let tex;
    if (ej.tipo === "expresion") {
      try { tex = M().simplify(sustituir(r, ej.valores)).toTex(OPC); } catch { tex = r; }
    } else {
      try { tex = numTexto(valorNum(r, ej.valores)); } catch { tex = r; }
    }
    return (ej.campos[i] ? ej.campos[i] + " = " : "") + tex;
  });
  return partes.join(",\\quad ");
}

// Elige qué plantillas salen en un intento: recorre todas antes de repetir, en orden aleatorio.
export function armarIntento(plantillas, n, rnd = Math.random) {
  const lista = Object.entries(plantillas || {});
  if (!lista.length) return [];
  const sale = [];
  while (sale.length < n) {
    const ronda = [...lista].sort(() => rnd() - 0.5);
    sale.push(...ronda);
  }
  return sale.slice(0, n).map(([id, pl]) => ({ id, pl, ej: generar(pl, rnd) }));
}

// ---------- Lectura de lo que escribe el alumno, antes de calificar ----------
// Devuelve { ok: true, tex } si se entiende, o { ok: false, msg } con una explicación corta.
const FUNCIONES = new Set(["sqrt", "sin", "cos", "tan", "sec", "csc", "cot", "log", "ln", "exp", "abs", "asin", "acos", "atan", "cbrt", "nthRoot", "log10", "log2"]);
const CONSTANTES = new Set(["pi", "e", "Infinity", "inf", "i"]);
function balance(s) {
  let n = 0;
  for (const c of s) { if (c === "(") n++; if (c === ")") n--; if (n < 0) return "Sobra un paréntesis de cierre «)».";  }
  return n > 0 ? (n === 1 ? "Falta cerrar un paréntesis «)»." : `Faltan cerrar ${n} paréntesis «)».`) : "";
}
export function diagnosticar(ej, texto) {
  const s = String(texto ?? "").trim();
  if (!s) return { ok: true, vacio: true, tex: "" };
  const tipo = ej?.tipo || "numero";
  if (tipo === "opcion") return { ok: true, tex: "" };
  if (tipo === "intervalo") {
    const t = s.replace(/−/g, "-");
    if (!/^[\[(]/.test(t)) return { ok: false, msg: "Empieza con «[» o «(»." };
    if (!/[\])]$/.test(t)) return { ok: false, msg: "Termina con «]» o «)»." };
    const dentro = t.slice(1, -1);
    if (!/[,;]/.test(dentro)) return { ok: false, msg: "Separa los dos extremos con una coma: [a, b)." };
    const v = leerIntervalo(t);
    if (!v) return { ok: false, msg: "No reconozco uno de los extremos. Usa números, fracciones como 2/3 o inf." };
    if (v.lo > v.hi) return { ok: true, tex: intervaloTex(v.lo, v.hi, v.ci, v.cd), aviso: "El extremo izquierdo es mayor que el derecho." };
    return { ok: true, tex: intervaloTex(v.lo, v.hi, v.ci, v.cd) };
  }
  if (tipo === "desigualdad") {
    if (!/[<>≤≥]/.test(s)) return { ok: false, msg: "Usa <, <=, > o >=, por ejemplo -2 <= x < 5." };
    if (!/x/.test(s)) return { ok: false, msg: "La desigualdad debe tener la x." };
    const v = leerDesigualdad(s);
    if (!v) return { ok: false, msg: "No la entiendo. Escríbela como a < x <= b o como x >= a." };
    return { ok: true, tex: desigTex(v.lo, v.hi, v.ci, v.cd) };
  }
  const norm = normalizar(s);
  const b = balance(norm);
  if (b) return { ok: false, msg: b };
  let arbol;
  try { arbol = M().parse(norm); } catch { return { ok: false, msg: /[+\-*/^]\s*$/.test(norm) ? "Quedó una operación sin terminar al final." : "Revisa la notación: algo no se puede leer." }; }
  const permitidas = tipo === "expresion" ? String(ej.variable || "x").split(",").map((v) => v.trim()).filter(Boolean) : [];
  const raras = new Set(), funRaras = new Set();
  arbol.traverse((n, ruta, padre) => {
    if (!n.isSymbolNode) return;
    if (padre && padre.isFunctionNode && ruta === "fn") { if (!FUNCIONES.has(n.name)) funRaras.add(n.name); return; }
    if (!CONSTANTES.has(n.name) && !permitidas.includes(n.name)) raras.add(n.name);
  });
  if (funRaras.size) return { ok: false, msg: `No conozco la función «${[...funRaras][0]}». Puedes usar sqrt, sin, cos, tan, log y exp.` };
  if (raras.size) {
    const r = [...raras][0];
    if (tipo !== "expresion") return { ok: false, msg: `La respuesta debe ser un número y aparece «${r}».` };
    return { ok: false, msg: `No sé qué es «${r}». ${permitidas.length === 1 ? "Solo puedes usar la letra " + permitidas[0] : "Puedes usar " + permitidas.join(", ")}.` };
  }
  if (tipo !== "expresion") {
    try { const v = Number(M().evaluate(norm)); if (Number.isNaN(v)) return { ok: false, msg: "Eso no da un número." }; }
    catch { return { ok: false, msg: "Eso no da un número." }; }
  }
  let tex = null;
  try { tex = arbol.toTex(OPC); } catch {}
  return { ok: true, tex: tex ?? s };
}
