// Revisa que cada plantilla de cada banco genere ejercicios válidos y que su propia respuesta correcta se acepte.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import * as math from "mathjs";
globalThis.math = math;
const M = await import("../practica/motor.js");
const { BANCOS } = await import("../practica/bancos.js");
const { LISTOS } = await import("../practica/temas/indice.js");

const temas = [
  ...BANCOS.flatMap((b) => b.temas.map((t) => [b.materia.id, t])),
  ...readdirSync(new URL("../practica/temas/", import.meta.url)).filter((f) => f.endsWith(".json")).flatMap((f) => {
    const d = JSON.parse(readFileSync(new URL("../practica/temas/" + f, import.meta.url)));
    return (Array.isArray(d) ? d : [d]).flatMap((b) => b.temas.map((t) => [b.materia.id, t]));
  }),
];
const fmt = (v) => (v === Infinity ? "inf" : v === -Infinity ? "-inf" : String(+v.toFixed(8)));

// Construye lo que escribiría un alumno que contesta bien.
function correcta(e) {
  if (e.tipo === "opcion") return [String(M.opcionCorrecta(e))];
  if (e.tipo === "expresion") return [math.simplify(math.parse(e.respuestas[0]).transform((n) => (n.isSymbolNode && n.name in e.valores ? new math.ConstantNode(e.valores[n.name]) : n))).toString()];
  const v = e.respuestas.map((r) => Number(math.evaluate(r, e.valores)));
  if (e.tipo === "intervalo") return [`${v[0] === -Infinity || !v[2] ? "(" : "["}${fmt(v[0])}, ${fmt(v[1])}${v[1] === Infinity || !v[3] ? ")" : "]"}`];
  if (e.tipo === "desigualdad") return [v[0] === -Infinity ? `x ${v[3] ? "<=" : "<"} ${fmt(v[1])}` : v[1] === Infinity ? `x ${v[2] ? ">=" : ">"} ${fmt(v[0])}` : `${fmt(v[0])} ${v[2] ? "<=" : "<"} x ${v[3] ? "<=" : "<"} ${fmt(v[1])}`];
  return v.map(fmt);
}

test("el índice de temas listos apunta a archivos que existen", () => {
  for (const t of LISTOS) assert.doesNotThrow(() => readFileSync(new URL("../practica/temas/" + t.archivo, import.meta.url)), t.archivo);
});

for (const [mid, t] of temas) {
  test(`${mid}/${t.id}: ${Object.keys(t.plantillas).length} plantillas`, () => {
    assert.ok(t.nombre && Number(t.nEj) >= 1 && Number(t.nEj) <= 30);
    for (const [k, pl] of Object.entries(t.plantillas)) {
      for (let i = 0; i < 300; i++) {
        const e = M.generar(pl);
        assert.doesNotMatch(e.enunciado + e.opciones.join(), /\[\[|NaN|undefined|Infinity|\+ -|- -/, `${k}: ${e.enunciado}`);
        assert.equal(M.revisar(e, correcta(e)), true, `${k} no acepta su respuesta: ${e.enunciado} → ${correcta(e)}`);
        assert.equal(M.revisar(e, e.campos.map(() => "987654")), false, `${k} acepta cualquier cosa`);
        if (e.tipo === "opcion") assert.ok(M.opcionCorrecta(e) >= 0 && M.opcionCorrecta(e) < e.opciones.length, k);
        if (e.tipo === "intervalo" || e.tipo === "desigualdad") { const v = e.respuestas.map((r) => Number(math.evaluate(r, e.valores))); assert.ok(v[0] < v[1], `${k}: extremos desordenados`); }
        assert.ok(typeof M.respuestaTex(e) === "string");
      }
    }
  });
}

test("las pistas se arman bien y la respuesta correcta siempre se puede leer", () => {
  for (const [mid, t] of temas) for (const [k, pl] of Object.entries(t.plantillas)) for (let n = 0; n < 15; n++) {
    const ej = M.generar(pl);
    assert.ok(!/\[\[/.test(ej.pista), `${mid}/${t.id}/${k} pista`);
    correcta(ej).forEach((v) => assert.ok(M.diagnosticar(ej, v).ok, `${mid}/${t.id}/${k}: «${v}» marcada como ilegible`));
  }
});
