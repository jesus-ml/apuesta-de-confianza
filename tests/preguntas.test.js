// Revisa los bancos de la Apuesta de confianza (preguntas.js).
import { test } from "node:test";
import assert from "node:assert/strict";
const { BANCOS } = await import("../preguntas.js");

test("los ids de los bancos no se repiten", () => {
  const ids = BANCOS.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length);
});

for (const b of BANCOS) {
  test(`banco ${b.id}`, () => {
    assert.ok(b.titulo && b.preguntas.length > 0);
    b.preguntas.forEach((p, i) => {
      assert.ok(p.texto?.trim(), `${b.id}#${i + 1} sin texto`);
      assert.equal(p.opciones.length, 4, `${b.id}#${i + 1} no tiene 4 opciones`);
      assert.ok(Number.isInteger(p.correcta) && p.correcta >= 0 && p.correcta <= 3, `${b.id}#${i + 1} correcta fuera de rango`);
      assert.equal(new Set(p.opciones.map((o) => o.trim().toLowerCase())).size, 4, `${b.id}#${i + 1} opciones repetidas`);
      assert.ok(p.explicacion?.trim(), `${b.id}#${i + 1} sin explicación`);
    });
  });
}
