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
  };
}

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

  return {
    enunciado,
    tipo,
    valores,
    respuestas: tipo === "varios" ? respuestas : [respuestas[0] || "0"],
    campos,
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
    .replace(/√/g, "sqrt").replace(/π/g, "pi")
    .replace(/\bsen\b/g, "sin").replace(/\btg\b/g, "tan").replace(/\bln\b/g, "log")
    .replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2"); // 2,5 → 2.5
}

export function aTex(t) {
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

// Respuesta correcta en LaTeX, para mostrarla después de calificar.
export function respuestaTex(ej) {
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
  const lista = Object.values(plantillas || {});
  if (!lista.length) return [];
  const sale = [];
  while (sale.length < n) {
    const ronda = [...lista].sort(() => rnd() - 0.5);
    sale.push(...ronda);
  }
  return sale.slice(0, n).map((pl) => ({ pl, ej: generar(pl, rnd) }));
}
