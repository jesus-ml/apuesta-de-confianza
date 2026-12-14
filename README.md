# La apuesta de confianza

Juego en tiempo real para el curso **Desarrollo del Pensamiento Crítico** (Mtro. Jesús Morelos Lozada).
Los alumnos responden preguntas desde su celular y **apuestan qué tan seguros están** (50, 70, 90 o 100 %).
Se califica con la regla de Brier: `puntos = 100 · (1 − (confianza − acierto)²)`.

| Apuesta | Si aciertas | Si fallas |
|---|---|---|
| 50 % | 75 | 75 |
| 70 % | 91 | 51 |
| 90 % | 99 | 19 |
| 100 % | 100 | 0 |

## Dos modos

- **En vivo:** el profesor lanza cada pregunta desde su panel y todos responden al mismo tiempo.
- **Tarea (a su ritmo):** para quien no puede estar en la videollamada y jugar a la vez. El profesor elige el banco, el tiempo por pregunta (o «Sin límite») y la fecha de cierre, y comparte el enlace, que ya trae el código (`?c=CODIGO`). Cada alumno responde cuando pueda: el cronómetro de cada pregunta empieza cuando toca «Empezar», y la regla de la base de datos rechaza respuestas fuera de tiempo o después del cierre. El panel muestra el avance de cada alumno; al final el profesor publica los resultados y aparecen el ranking, la curva de calibración y el CSV, igual que en vivo.

## Páginas

- `index.html` — vista del **alumno** (el enlace que se comparte).
- `profe.html` — **panel del profesor**: crea la partida, lanza preguntas, ve los votos en vivo, revela, muestra el ranking y la curva de calibración, y descarga un CSV.

## Cómo agregar preguntas

Edita `preguntas.js`. Cada banco es una sesión; cada pregunta tiene `texto`, 4 `opciones` y `correcta` (0 = A, 1 = B, 2 = C, 3 = D).
La respuesta correcta solo se sube a la base de datos cuando el profesor la revela.

## Seguridad

- Todos entran con sesión anónima de Firebase; nadie necesita cuenta.
- Solo el navegador que creó la partida puede controlarla (reglas en `database.rules.json`).
- Cada alumno solo puede escribir su propia respuesta, una vez, y solo mientras la pregunta está abierta.
- Un alumno con conocimientos técnicos podría leer las respuestas de los demás desde la consola del navegador: es un juego de clase, no un examen de alto riesgo.

## Si alguien se sale

Desde el mismo celular y navegador basta con volver a entrar: conserva sus puntos. Desde otro dispositivo, entra con el mismo código y el mismo apodo; si su sesión anterior ya está desconectada, recupera su lugar y sus respuestas. Si el apodo está en uso por alguien conectado, el juego no lo deja entrar con ese nombre.

---

# leibniz.math: práctica de matemáticas (carpeta `practica/`)

Ejercicios numéricos por materia y tema, con **números aleatorios distintos para cada alumno y en cada intento**.

- `practica/index.html`: página del **alumno**. Entra con Google, elige materia y tema, resuelve y puede repetir las veces que quiera (los números cambian). Ve si cada respuesta está bien o mal, pero **no ve su calificación ni su número de intentos**.
- `practica/profe.html`: **panel del profe**. Calificaciones por alumno y tema (intentos, mejor, último, promedio, historial de cada intento con lo que escribió) y CSV; editor de temas y plantillas con botón «Probar»; importación de JSON.
- `practica/motor.js`: genera y revisa los ejercicios (math.js). Las respuestas con expresiones se revisan evaluándolas en varios puntos, así que cualquier forma equivalente cuenta.
- `practica/bancos.js`: bancos de ejemplo (Cálculo Diferencial y Álgebra Lineal).

## Formato de una plantilla

```json
{
  "enunciado": "Deriva $f(x) = [[coef(a)]]x^{[[n]]}$",
  "variables": "a = enteroNo0(-9, 9)\nn = entero(2, 6)",
  "tipo": "expresion",
  "variable": "x",
  "respuesta": "a*n*x^(n-1)"
}
```

Tipos: `numero`, `expresion` y `varios` (con `"campos": "x; y"` y respuestas separadas con `;`). Opcionales: `condicion` y `tolerancia`.

## Configuración en Firebase (una sola vez)

1. Authentication → Sign-in method → activar **Google**.
2. Authentication → Settings → Authorized domains → agregar el dominio donde está publicado el sitio (por ejemplo `jesus-ml.github.io`).
3. Realtime Database → Reglas → pegar el contenido de `database.rules.json` y publicar.

Los correos de profesor están en `practica/fb.js` (`ADMINS`) y en la regla `practica` de `database.rules.json`.

## Pruebas

```bash
npm install
npm test
```

Revisan el motor de ejercicios (todos los tipos de respuesta), que cada plantilla de cada banco y de `practica/temas/` genere ejercicios válidos y acepte su propia respuesta correcta, y que los bancos de la Apuesta de confianza estén bien formados.
