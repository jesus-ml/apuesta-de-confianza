// Pruebas del motor de ejercicios (practica/motor.js). Correr con: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import * as math from "mathjs";
globalThis.math = math;
const M = await import("../practica/motor.js");

const fijo = (v) => () => v;            // generador «aleatorio» fijo para pruebas
const ej = (pl, rnd) => M.generar(pl, rnd);

test("generar sustituye variables y expresiones en el enunciado", () => {
  const e = ej({ enunciado: "Deriva $[[coef(a)]]x^{[[n]]}$ y [[a*n]]", variables: "a = 3\nn = 4", tipo: "expresion", respuesta: "a*n*x^(n-1)" });
  assert.equal(e.enunciado, "Deriva $3x^{4}$ y 12");
  assert.deepEqual(e.valores, { a: 3, n: 4 });
});

test("coef, signo y signoCoef escriben bien los signos", () => {
  const e = ej({ enunciado: "[[coef(1)]]|[[coef(-1)]]|[[coef(5)]]|[[signo(-3)]]|[[signo(2)]]|[[signoCoef(1)]]|[[signoCoef(-1)]]|[[signoCoef(-4)]]", variables: "", tipo: "numero", respuesta: "0" });
  assert.equal(e.enunciado, "|-|5|- 3|+ 2|+|-|- 4");
});

test("entero, enteroNo0, decimal y elegir respetan sus rangos", () => {
  for (let i = 0; i < 500; i++) {
    const v = ej({ variables: "a = entero(-3, 3)\nb = enteroNo0(-2, 2)\nc = decimal(0, 1, 2)\nd = elegir(2, 5)", tipo: "numero", respuesta: "0" }).valores;
    assert.ok(Number.isInteger(v.a) && v.a >= -3 && v.a <= 3);
    assert.ok(v.b !== 0 && v.b >= -2 && v.b <= 2);
    assert.ok(v.c >= 0 && v.c <= 1 && Math.abs(Math.round(v.c * 100) - v.c * 100) < 1e-9);
    assert.ok(v.d === 2 || v.d === 5);
  }
});

test("la condición vuelve a sortear y falla con un mensaje claro si es imposible", () => {
  for (let i = 0; i < 200; i++) { const v = ej({ variables: "a = entero(1, 3)\nb = entero(1, 3)", condicion: "a != b", tipo: "numero", respuesta: "a" }).valores; assert.notEqual(v.a, v.b); }
  assert.throws(() => ej({ variables: "a = 1", condicion: "a > 5", tipo: "numero", respuesta: "a" }), /condición/);
  assert.throws(() => ej({ variables: "esto no es variable", tipo: "numero", respuesta: "1" }), /No entiendo/);
});

test("numero: acepta formas equivalentes y comas decimales", () => {
  const e = ej({ variables: "a = 1\nb = 2", tipo: "numero", respuesta: "a/b" });
  for (const r of ["1/2", "0.5", "0,5", " .5 ", "2/4"]) assert.equal(M.revisar(e, [r]), true, r);
  for (const r of ["", "0.6", "abc", "1/3"]) assert.equal(M.revisar(e, [r]), false, r);
});

test("numero: respeta la tolerancia", () => {
  const e = ej({ variables: "a = 2", tipo: "numero", respuesta: "sqrt(a)", tolerancia: 0.001 });
  assert.equal(M.revisar(e, ["1.414"]), true);
  assert.equal(M.revisar(e, ["sqrt(2)"]), true);
  assert.equal(M.revisar(e, ["1.4"]), false);
});

test("expresion: cualquier forma equivalente cuenta", () => {
  const e = ej({ variables: "a = 3\nn = 4", tipo: "expresion", respuesta: "a*n*x^(n-1)" });
  for (const r of ["12x^3", "12*x^3", "12 x^3", "4*3x^3", "x^3*12", "6x^3+6x^3"]) assert.equal(M.revisar(e, [r]), true, r);
  for (const r of ["12x^2", "3x^4", "", "12"]) assert.equal(M.revisar(e, [r]), false, r);
});

test("expresion: funciones con sen, ln y √", () => {
  const e = ej({ variables: "a = 2", tipo: "expresion", respuesta: "a*cos(a*x)" });
  assert.equal(M.revisar(e, ["2cos(2x)"]), true);
  assert.equal(M.revisar(e, ["cos(2x)"]), false);
  const l = ej({ variables: "", tipo: "expresion", respuesta: "1/x" });
  assert.equal(M.revisar(l, ["1/x"]), true);
  assert.equal(M.normalizar("sen(x)·2"), "sin(x)*2");
  assert.equal(M.normalizar("√4 + ln(x)"), "sqrt(4) + log(x)");
  assert.equal(M.normalizar("√(x+1)·π"), "sqrt(x+1)*pi");
  const r = ej({ variables: "", tipo: "numero", respuesta: "2" });
  assert.equal(M.revisar(r, ["√4"]), true);
});

test("varios: revisa cada casilla", () => {
  const e = ej({ variables: "x0 = 2\ny0 = -3", tipo: "varios", campos: "x; y", respuesta: "x0; y0" });
  assert.deepEqual(e.campos, ["x", "y"]);
  assert.equal(M.revisar(e, ["2", "-3"]), true);
  assert.equal(M.revisar(e, ["4/2", "-6/2"]), true);
  assert.equal(M.revisar(e, ["-3", "2"]), false);
  assert.equal(M.revisar(e, ["2", ""]), false);
});

test("intervalo: corchetes, infinitos y formas de escribir", () => {
  const e = ej({ variables: "lo = -3\nhi = 7\nci = 1\ncd = 0", tipo: "intervalo", respuesta: "lo; hi; ci; cd" });
  for (const r of ["[-3,7)", "[ -3 ; 7 )", "[-6/2, 7)", "[−3, 7)"]) assert.equal(M.revisar(e, [r]), true, r);
  for (const r of ["(-3,7)", "[-3,7]", "-3,7", "[7,-3)", "[-3,7,8)", ""]) assert.equal(M.revisar(e, [r]), false, r);
  const s = ej({ variables: "lo = -Infinity\nhi = 5\nci = 0\ncd = 1", tipo: "intervalo", respuesta: "lo; hi; ci; cd" });
  for (const r of ["(-inf,5]", "(-∞, 5]", "(-infinito, 5]"]) assert.equal(M.revisar(s, [r]), true, r);
  assert.equal(M.revisar(s, ["[-inf,5]"]), false, "al infinito nunca le va corchete");
  assert.equal(M.revisar(s, ["(-inf,5)"]), false);
});

test("desigualdad: acepta ≤, <=, orden invertido y una sola cota", () => {
  const e = ej({ variables: "lo = -3\nhi = 7\nci = 1\ncd = 0", tipo: "desigualdad", respuesta: "lo; hi; ci; cd" });
  for (const r of ["-3<=x<7", "-3 ≤ x < 7", "7>x>=-3", "-3 =< x < 7"]) assert.equal(M.revisar(e, [r]), true, r);
  for (const r of ["-3<x<7", "-3<=x<=7", "x<7", "-3<=y<7"]) assert.equal(M.revisar(e, [r]), false, r);
  const s = ej({ variables: "lo = 6\nhi = Infinity\nci = 1\ncd = 0", tipo: "desigualdad", respuesta: "lo; hi; ci; cd" });
  for (const r of ["x>=6", "6<=x", "x ≥ 6"]) assert.equal(M.revisar(s, [r]), true, r);
  assert.equal(M.revisar(s, ["x>6"]), false);
});

test("opcion: por índice o por texto, sin importar acentos", () => {
  const e = ej({ variables: "r = 0", tipo: "opcion", opciones: "Sí; No", respuesta: "r" });
  assert.deepEqual(e.opciones, ["Sí", "No"]);
  assert.equal(M.opcionCorrecta(e), 0);
  assert.equal(M.revisar(e, ["0"]), true);
  assert.equal(M.revisar(e, ["si"]), true);
  assert.equal(M.revisar(e, ["1"]), false);
  assert.equal(M.revisar(e, [""]), false);
});

test("respuestaTex y aTex escriben LaTeX legible", () => {
  const e = ej({ variables: "a = -5\nn = 3", tipo: "expresion", respuesta: "a*n*x^(n-1)" });
  assert.match(M.respuestaTex(e), /^-15/);
  assert.equal(M.intervaloTex(-Infinity, 3, 1, 1), "(-\\infty, 3]");
  assert.equal(M.desigTex(-2, 5, 1, 0), "-2 \\le x < 5");
  assert.equal(M.desigTex(6, Infinity, 1, 0), "x \\ge 6");
  assert.equal(M.aTex("[-2, 5)"), "[-2, 5)");
  assert.equal(M.aTex("-2<=x<5"), "-2 \\le x < 5");
  assert.equal(M.aTex("((("), null);
});

test("armarIntento usa todas las plantillas antes de repetir", () => {
  const pls = { a: { variables: "", tipo: "numero", respuesta: "1", enunciado: "A" }, b: { variables: "", tipo: "numero", respuesta: "2", enunciado: "B" }, c: { variables: "", tipo: "numero", respuesta: "3", enunciado: "C" } };
  for (let i = 0; i < 50; i++) {
    const r = M.armarIntento(pls, 3).map((x) => x.ej.enunciado).sort().join("");
    assert.equal(r, "ABC");
  }
  assert.equal(M.armarIntento(pls, 7).length, 7);
  assert.deepEqual(M.armarIntento({}, 5), []);
});

test("diagnosticar explica lo que no se entiende", () => {
  const d = (tipo, v, extra = {}) => M.diagnosticar({ tipo, variable: "x", ...extra }, v);
  assert.equal(d("intervalo", "[-2, 5)").ok, true);
  assert.match(d("intervalo", "-2, 5)").msg, /Empieza/);
  assert.match(d("intervalo", "[2 5]").msg, /coma/);
  assert.equal(d("desigualdad", "-2 <= x < 5").ok, true);
  assert.equal(d("numero", "sqrt(5)/2").ok, true);
  assert.match(d("numero", "(3+4").msg, /paréntesis/);
  assert.match(d("numero", "2x").msg, /número/);
  assert.equal(d("expresion", "3x^2-4x+1").ok, true);
  assert.match(d("expresion", "3y^2").msg, /«y»/);
  assert.match(d("expresion", "seno(x)").msg, /función/);
  assert.equal(d("numero", "  ").vacio, true);
});

test("armarIntento dice de qué plantilla sale cada ejercicio", () => {
  const r = M.armarIntento({ uno: { enunciado: "a", variables: "a = 1", respuesta: "a" } }, 2);
  assert.deepEqual(r.map((x) => x.id), ["uno", "uno"]);
});
