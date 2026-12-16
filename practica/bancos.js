// Bancos de ejemplo. Desde el panel del profe, «Cargar bancos de ejemplo» los sube a Firebase.
// Cuando el profe manda un PDF, se convierte a este mismo formato (y también se puede pegar como JSON en el panel).
export const BANCOS = [
  {
    materia: { id: "calculo", nombre: "Cálculo Diferencial", orden: 1 },
    temas: [
      {
        id: "limites-sustitucion", nombre: "Límites por sustitución y factorización", orden: 1, nEj: 5, activo: true, mostrarRespuesta: true,
        desc: "Evalúa límites sustituyendo o factorizando para quitar la indeterminación 0/0.",
        plantillas: {
          p1: { enunciado: "Calcula $\\displaystyle\\lim_{x\\to [[c]]} \\left([[coef(a)]]x^2 [[signoCoef(b)]]x\\right)$", variables: "a = enteroNo0(-5, 5)\nb = enteroNo0(-9, 9)\nc = entero(-4, 4)", tipo: "numero", pista: "Es un polinomio: basta sustituir $x = [[c]]$." },
          p2: { enunciado: "Calcula $\\displaystyle\\lim_{x\\to [[c]]} \\frac{x^2 - [[c^2]]}{x - [[c]]}$", variables: "c = entero(2, 9)", tipo: "numero", pista: "Factoriza el numerador como diferencia de cuadrados y simplifica antes de sustituir." },
          p3: { enunciado: "Calcula $\\displaystyle\\lim_{x\\to [[r]]} \\frac{x^2 [[signoCoef(-(r+s))]]x [[signo(r*s)]]}{x - [[r]]}$", variables: "r = entero(1, 6)\ns = entero(-6, 6)", condicion: "r != s and r+s != 0 and r*s != 0", tipo: "numero", pista: "Factoriza el numerador; uno de los factores es $x - [[r]]$ y se cancela." },
        },
      },
      {
        id: "derivadas-potencia", nombre: "Derivadas: regla de la potencia", orden: 2, nEj: 5, activo: true, mostrarRespuesta: true,
        desc: "Deriva polinomios término por término. Escribe la respuesta como 6x^2 - 4 o 6*x^2-4.",
        plantillas: {
          p1: { enunciado: "Deriva $f(x) = [[coef(a)]]x$", variables: "a = enteroNo0(-9, 9)", tipo: "expresion", variable: "x", respuesta: "a", pista: "La derivada de $kx$ es la constante $k$." },
          p2: { enunciado: "Deriva $f(x) = [[coef(a)]]x^{[[n]]}$", variables: "a = enteroNo0(-9, 9)\nn = entero(2, 7)", tipo: "expresion", variable: "x", respuesta: "a*n*x^(n-1)", pista: "Baja el exponente multiplicando y réstale uno: $(x^n)' = nx^{n-1}$." },
          p3: { enunciado: "Deriva $f(x) = [[coef(a)]]x^{[[n]]} [[signoCoef(b)]]x^{2} [[signo(c)]]$", variables: "a = enteroNo0(-6, 6)\nn = entero(3, 6)\nb = enteroNo0(-9, 9)\nc = enteroNo0(-20, 20)", tipo: "expresion", variable: "x", respuesta: "a*n*x^(n-1) + 2*b*x", pista: "Deriva término por término; la derivada de una constante es cero." },
          p4: { enunciado: "Si $f(x) = [[coef(a)]]x^{[[n]]}$, calcula $f'([[k]])$", variables: "a = enteroNo0(-5, 5)\nn = entero(2, 4)\nk = enteroNo0(-3, 3)", tipo: "numero", respuesta: "a*n*k^(n-1)", pista: "Primero deriva y después sustituye $x = [[k]]$." },
        },
      },
      {
        id: "derivadas-producto-cadena", nombre: "Derivadas: producto y cadena", orden: 3, nEj: 4, activo: true, mostrarRespuesta: true,
        desc: "Regla del producto y regla de la cadena. No hace falta simplificar: cualquier forma equivalente cuenta.",
        plantillas: {
          p1: { enunciado: "Deriva $f(x) = ([[coef(a)]]x [[signo(b)]])^{[[n]]}$", variables: "a = enteroNo0(-5, 5)\nb = enteroNo0(-9, 9)\nn = entero(2, 5)", tipo: "expresion", variable: "x", respuesta: "n*a*(a*x+b)^(n-1)", pista: "Regla de la cadena: deriva la potencia y multiplica por la derivada de lo de adentro." },
          p2: { enunciado: "Deriva $f(x) = x^{[[n]]}([[coef(a)]]x [[signo(b)]])$", variables: "n = entero(2, 4)\na = enteroNo0(-6, 6)\nb = enteroNo0(-9, 9)", tipo: "expresion", variable: "x", respuesta: "n*x^(n-1)*(a*x+b) + a*x^n", pista: "Regla del producto: $(fg)' = f'g + fg'$." },
          p3: { enunciado: "Deriva $f(x) = \\sin([[coef(a)]]x)$", variables: "a = enteroNo0(-7, 7)", tipo: "expresion", variable: "x", respuesta: "a*cos(a*x)", pista: "La derivada de $\\sin(u)$ es $\\cos(u)\\cdot u'$." },
        },
      },
    ],
  },
  {
    materia: { id: "algebra-lineal", nombre: "Álgebra Lineal", orden: 2 },
    temas: [
      {
        id: "determinantes", nombre: "Determinantes 2×2 y 3×3", orden: 1, nEj: 4, activo: true, mostrarRespuesta: true,
        desc: "Calcula el determinante de cada matriz.",
        plantillas: {
          p1: { enunciado: "Calcula $\\det\\begin{pmatrix} [[a]] & [[b]] \\\\ [[c]] & [[d]] \\end{pmatrix}$", variables: "a = entero(-9, 9)\nb = entero(-9, 9)\nc = entero(-9, 9)\nd = entero(-9, 9)", tipo: "numero", respuesta: "a*d - b*c", pista: "Diagonal principal menos diagonal secundaria: $ad - bc$." },
          p2: { enunciado: "Calcula $\\det\\begin{pmatrix} [[a]] & [[b]] & 0 \\\\ 0 & [[c]] & [[d]] \\\\ [[e]] & 0 & [[f]] \\end{pmatrix}$", variables: "a = entero(-5, 5)\nb = entero(-5, 5)\nc = entero(-5, 5)\nd = entero(-5, 5)\ne = entero(-5, 5)\nf = entero(-5, 5)", tipo: "numero", respuesta: "a*c*f + b*d*e" },
        },
      },
      {
        id: "sistemas-2x2", nombre: "Sistemas de ecuaciones 2×2", orden: 2, nEj: 3, activo: true, mostrarRespuesta: true,
        desc: "Resuelve el sistema. Puedes escribir fracciones como 3/4.",
        plantillas: {
          p1: { enunciado: "Resuelve $\\begin{cases} [[coef(a)]]x [[signoCoef(b)]]y = [[a*x0 + b*y0]] \\\\ [[coef(c)]]x [[signoCoef(d)]]y = [[c*x0 + d*y0]] \\end{cases}$", variables: "x0 = entero(-6, 6)\ny0 = entero(-6, 6)\na = enteroNo0(-5, 5)\nb = enteroNo0(-5, 5)\nc = enteroNo0(-5, 5)\nd = enteroNo0(-5, 5)", condicion: "a*d - b*c != 0", tipo: "varios", campos: "x; y", respuesta: "x0; y0", pista: "Despeja una variable en una ecuación y sustitúyela en la otra, o usa eliminación." },
        },
      },
      {
        id: "producto-punto", nombre: "Producto punto y norma", orden: 3, nEj: 4, activo: true, mostrarRespuesta: true,
        desc: "Opera con vectores. Para raíces puedes escribir sqrt(13).",
        plantillas: {
          p1: { enunciado: "Si $u = ([[a]], [[b]], [[c]])$ y $v = ([[d]], [[e]], [[f]])$, calcula $u\\cdot v$", variables: "a = entero(-6, 6)\nb = entero(-6, 6)\nc = entero(-6, 6)\nd = entero(-6, 6)\ne = entero(-6, 6)\nf = entero(-6, 6)", tipo: "numero", respuesta: "a*d + b*e + c*f", pista: "Multiplica componente por componente y suma los resultados." },
          p2: { enunciado: "Calcula la norma de $u = ([[a]], [[b]])$", variables: "a = enteroNo0(-9, 9)\nb = enteroNo0(-9, 9)", tipo: "numero", respuesta: "sqrt(a^2 + b^2)", tolerancia: 0.001 },
        },
      },
    ],
  },
];
