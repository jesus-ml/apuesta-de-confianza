// Escena de fondo: espacio profundo (nebulosa y estrellas), y una tangente y una secante animadas.
// La nebulosa se calcula una sola vez por tamaño de ventana; cada cuadro solo dibuja lo que se mueve.
// Todo se queda quieto con «prefers-reduced-motion».

const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Ruido para la nebulosa ----------
function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function ruido(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const s = (t) => t * t * (3 - 2 * t), u = s(xf), v = s(yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) { let t = 0, a = 0.5, f = 1; for (let o = 0; o < 5; o++) { t += a * ruido(x * f, y * f); f *= 2.03; a *= 0.5; } return t; }

const cv = document.getElementById("reticula");
if (cv) {
  const cx = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1, fijo = null, neb2 = null, capas = [], ox = 0, oy = 0, tx = 0, ty = 0, ultimo = 0, brillos = [], fugaz = null, proximaFugaz = 4000;

  function nebulosa(g, semilla = 0, ancho = W, alto = H) {
    // Se calcula a un cuarto de resolución y se escala: queda suave y es barato.
    const w = Math.ceil(ancho / 4), h = Math.ceil(alto / 4);
    const peq = document.createElement("canvas"); peq.width = w; peq.height = h;
    const p = peq.getContext("2d"), img = p.createImageData(w, h), d = img.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = i / w, y = j / h;
      const q = fbm(x * 3.2 + 7.1 + semilla, y * 3.2 + 1.3 - semilla);
      const n = fbm(x * 2.4 + q * 1.6, y * 2.4 + q * 1.1);           // dominio deformado: nubes con remolinos
      const foco = Math.exp(-(((x - 0.3) ** 2) / 0.09 + ((y - 0.38) ** 2) / 0.05));
      const foco2 = Math.exp(-(((x - 0.78) ** 2) / 0.05 + ((y - 0.62) ** 2) / 0.06)) * 0.6;
      const k = Math.max(0, n - 0.42) * 2.2 * (0.25 + foco + foco2);
      const o = (j * w + i) * 4;
      d[o] = 5 + 30 * k + 10 * foco;
      d[o + 1] = 11 + 95 * k + 18 * foco;
      d[o + 2] = 24 + 150 * k + 30 * foco;
      d[o + 3] = 255;
    }
    p.putImageData(img, 0, 0);
    g.imageSmoothingQuality = "high";
    g.drawImage(peq, 0, 0, ancho, alto);
  }

  function estrellas(g) {
    let s = 7;
    const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const n = Math.round((W * H) / 5200);
    for (let k = 0; k < n; k++) {
      const x = azar() * W, y = azar() * H * 0.9, r = azar() < 0.93 ? 0.6 + azar() * 0.6 : 1.2 + azar();
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = `rgba(${(200 + azar() * 55) | 0},${(225 + azar() * 30) | 0},255,${0.25 + azar() * 0.6})`; g.fill();
    }
    brillos = Array.from({ length: 22 }, () => ({ x: azar() * W, y: azar() * H * 0.85, f: 0.5 + azar() * 1.5, d: azar() * 6 }));
  }

  // y = sen(x)/x a la derecha, y otra curva abajo a la izquierda
  const sinc = (t) => (Math.abs(t) < 1e-6 ? 1 : Math.sin(t) / t);
  function curva1(u) { const t = (u - 0.5) * 28; return { x: W * 0.52 + u * W * 0.46, y: H * 0.46 - sinc(t) * H * 0.2 }; }
  function curva2(u) { return { x: W * 0.05 + u * W * 0.36, y: H * 0.80 - (Math.sin(u * 5.2) * 0.55 + u * 0.6) * H * 0.11 }; }

  // Capas que se mueven: la nebulosa (más grande que la pantalla para poder derivar) y dos planos de estrellas.
  const MARGEN = 0.12;
  function lienzo(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function dibujarFijo() {
    const NW = Math.round(W * (1 + 2 * MARGEN)), NH = Math.round(H * (1 + 2 * MARGEN));
    fijo = lienzo(NW, NH); nebulosa(fijo.getContext("2d"), 0, NW, NH);
    // Segunda nebulosa, más tenue y con otra forma, que se desplaza en sentido contrario
    neb2 = lienzo(Math.round(NW / 2), Math.round(NH / 2)); nebulosa(neb2.getContext("2d"), 9.3, neb2.width, neb2.height);
    // Dos planos de estrellas (lejano y cercano), cada uno se repite en horizontal para desplazarse sin cortes
    capas = [0.55, 1].map((brillo, i) => {
      const c = lienzo(W * dpr, H * dpr), g = c.getContext("2d"); g.scale(dpr, dpr);
      let s = 7 + i * 101;
      const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const n = Math.round((W * H) / (i ? 9000 : 5200));
      for (let k = 0; k < n; k++) {
        const x = azar() * W, y = azar() * H, r = i ? 0.9 + azar() * 1.1 : 0.5 + azar() * 0.6;
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
        g.fillStyle = `rgba(${(205 + azar() * 50) | 0},${(225 + azar() * 30) | 0},255,${(0.25 + azar() * 0.6) * brillo})`; g.fill();
      }
      return { c, vel: i ? 7 : 2.5 };            // píxeles por segundo
    });
    let s = 77; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
    brillos = Array.from({ length: 26 }, () => ({ x: azar() * W, y: azar() * H * 0.85, f: 0.5 + azar() * 1.5, d: azar() * 6 }));
  }

  function curvas() {
    cx.lineWidth = 1.3; cx.strokeStyle = "rgba(185,232,255,0.18)";
    cx.beginPath(); for (let u = 0; u <= 1.0001; u += 0.004) { const p = curva1(u); u === 0 ? cx.moveTo(p.x + ox, p.y + oy) : cx.lineTo(p.x + ox, p.y + oy); } cx.stroke();
    cx.beginPath(); for (let u = 0; u <= 1.0001; u += 0.005) { const p = curva2(u); u === 0 ? cx.moveTo(p.x + ox * 0.6, p.y + oy * 0.6) : cx.lineTo(p.x + ox * 0.6, p.y + oy * 0.6); } cx.stroke();
  }
  function etiqueta(texto, px, py, alfa) {
    cx.font = "13px KaTeX_Main, 'Times New Roman', serif";
    cx.fillStyle = "rgba(185,232,255," + alfa + ")";
    cx.fillText(texto, px, py);
  }
  function recta(p, m, largo, color) {
    const n = Math.hypot(1, m), dx = largo / n, dy = (largo * m) / n;
    cx.beginPath(); cx.moveTo(p.x - dx, p.y - dy); cx.lineTo(p.x + dx, p.y + dy);
    cx.strokeStyle = color; cx.lineWidth = 1.2; cx.stroke();
  }
  function tangente(t) {
    const u = 0.5 + Math.sin(t * 0.00016) * 0.4;
    const p = curva1(u), q = curva1(u + 0.0005), m = (q.y - p.y) / (q.x - p.x);
    const P = { x: p.x + ox, y: p.y + oy };
    recta(P, m, 130, "rgba(66,223,255,0.7)");
    cx.beginPath(); cx.arc(P.x, P.y, 3.5, 0, Math.PI * 2); cx.fillStyle = "rgba(66,223,255,0.95)"; cx.fill();
    const fp = (-m * (W * 0.46 / 28)) / (H * 0.2);
    const txt = "f′(x) = " + (fp >= 0 ? "+" : "−") + Math.abs(fp).toFixed(3);
    etiqueta(txt, P.x + 120 > W ? P.x - 125 : P.x + 14, P.y - 16, 0.8);
  }
  function secante(t) {
    const ciclo = (t % 9000) / 9000, h = 0.5 * Math.pow(1 - ciclo, 2.2) + 0.002;
    const u0 = 0.32 + 0.18 * Math.sin(t * 0.00005);
    const a = curva2(u0), b = curva2(Math.min(1, u0 + h));
    const A = { x: a.x + ox * 0.6, y: a.y + oy * 0.6 }, B = { x: b.x + ox * 0.6, y: b.y + oy * 0.6 };
    recta(A, (B.y - A.y) / (B.x - A.x), 160, "rgba(66,223,255," + (0.3 + 0.4 * ciclo) + ")");
    cx.fillStyle = "rgba(185,232,255,0.9)";
    for (const P of [A, B]) { cx.beginPath(); cx.arc(P.x, P.y, 3, 0, Math.PI * 2); cx.fill(); }
    etiqueta("h = " + h.toFixed(3), A.x - 8, A.y + 30, 0.75);
  }

  function medir() {
    dpr = Math.min(innerWidth < 760 ? 1.5 : 2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
    dibujarFijo(); pintar(reducido ? 4000 : 0);
  }

  function pintar(t) {
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.clearRect(0, 0, cv.width, cv.height);
    ox += (tx - ox) * 0.06; oy += (ty - oy) * 0.06;
    cx.scale(dpr, dpr);
    const seg = t / 1000;
    // Nebulosa principal: deriva lenta en una órbita amplia (unos 3 minutos por vuelta)
    const mx = W * MARGEN, my = H * MARGEN;
    const nx = -mx + Math.sin(seg * 0.035) * mx * 0.9 + ox * 0.5, ny = -my + Math.cos(seg * 0.028) * my * 0.9 + oy * 0.5;
    cx.drawImage(fijo, nx, ny, W + 2 * mx, H + 2 * my);
    // Segunda capa de nebulosa, en sentido contrario y con mezcla aditiva suave
    cx.globalCompositeOperation = "lighter"; cx.globalAlpha = 0.22 + 0.06 * Math.sin(seg * 0.2);
    cx.drawImage(neb2, -mx - Math.sin(seg * 0.03) * mx * 0.9, -my - Math.cos(seg * 0.024) * my * 0.9, W + 2 * mx, H + 2 * my);
    cx.globalAlpha = 1;
    // Estrellas: dos planos que avanzan a distinta velocidad (paralaje)
    for (const [i, cp] of capas.entries()) {
      const des = ((seg * cp.vel) % W + W) % W, px = (i ? 1 : 0.4);
      cx.drawImage(cp.c, -des + ox * px, oy * px, W, H);
      cx.drawImage(cp.c, W - des + ox * px, oy * px, W, H);
    }
    cx.globalCompositeOperation = "source-over";
    for (const b of brillos) {
      const a = 0.25 + 0.75 * Math.max(0, Math.sin(t * 0.001 * b.f + b.d));
      cx.beginPath(); cx.arc(b.x + ox * 0.5, b.y + oy * 0.5, 1.4, 0, Math.PI * 2); cx.fillStyle = `rgba(234,244,255,${a})`; cx.fill();
    }
    // Estrella fugaz ocasional
    if (!reducido) {
      if (!fugaz && t > proximaFugaz) {
        fugaz = { x: W * (0.2 + Math.random() * 0.7), y: H * Math.random() * 0.4, ang: Math.PI * (0.78 + Math.random() * 0.12), t0: t };
        proximaFugaz = t + 6000 + Math.random() * 9000;
      }
      if (fugaz) {
        const p = (t - fugaz.t0) / 1100;
        if (p >= 1) fugaz = null;
        else {
          const L = 700 * p, hx = fugaz.x + Math.cos(fugaz.ang) * L, hy = fugaz.y + Math.sin(fugaz.ang) * L;
          const cola = cx.createLinearGradient(hx, hy, hx - Math.cos(fugaz.ang) * 140, hy - Math.sin(fugaz.ang) * 140);
          const al = Math.sin(p * Math.PI);
          cola.addColorStop(0, `rgba(234,244,255,${0.9 * al})`); cola.addColorStop(1, "rgba(66,223,255,0)");
          cx.strokeStyle = cola; cx.lineWidth = 1.6;
          cx.beginPath(); cx.moveTo(hx, hy); cx.lineTo(hx - Math.cos(fugaz.ang) * 140, hy - Math.sin(fugaz.ang) * 140); cx.stroke();
        }
      }
    }
    // En la pantalla de acceso las curvas viven en las cápsulas; en las demás vistas van de fondo.
    if (W > 900 && !document.body.classList.contains("en-acceso")) { cx.globalAlpha = 0.4; curvas(); tangente(t); secante(t); cx.globalAlpha = 1; }
  }

  function bucle(t) {
    if (!document.hidden && t - ultimo > 33) { ultimo = t; pintar(t); }
    requestAnimationFrame(bucle);
  }

  addEventListener("resize", () => { clearTimeout(medir.t); medir.t = setTimeout(medir, 150); });
  if (!reducido) {
    addEventListener("pointermove", (e) => { tx = (e.clientX / innerWidth - 0.5) * -14; ty = (e.clientY / innerHeight - 0.5) * -10; }, { passive: true });
    addEventListener("scroll", () => { ty = -scrollY * 0.04; }, { passive: true });
  }
  medir();
  if (!reducido) requestAnimationFrame(bucle);
}

// ---------- Telemetría del riel ----------
const t0 = Date.now();
const reloj = document.getElementById("tm-reloj");
const enlace = document.getElementById("tm-enlace");
function telemetria() {
  if (reloj) {
    const s = Math.floor((Date.now() - t0) / 1000);
    reloj.textContent = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":");
  }
  if (enlace) { enlace.textContent = navigator.onLine ? "En línea" : "Sin conexión"; enlace.parentElement.classList.toggle("caido", !navigator.onLine); }
}
telemetria(); setInterval(telemetria, 1000);
addEventListener("online", telemetria); addEventListener("offline", telemetria);

// La posición del cursor en la regla indica en qué módulo está la persona (0 a 3).
export function modulo(n, etiqueta) {
  const t = document.getElementById("tm-num"), c = t?.parentElement;
  if (t) t.textContent = etiqueta;
  if (c) c.style.setProperty("--pos", 8 + Math.max(0, Math.min(3, Number(n) || 0)) * 28 + "%");
}

// ---------- Pantalla de acceso: problema de n cuerpos caótico ----------
// n masas distintas con condiciones iniciales al azar (ligadas gravitacionalmente, momento total cero).
// Ecuaciones de Newton integradas en tiempo real con Verlet de velocidad y un suavizado pequeño para los
// encuentros cercanos. Si un cuerpo escapa, la escena se desvanece y empieza otra configuración.
export function mosaico(canvas) {
  if (!canvas) return;
  const g = canvas.getContext("2d");
  // Ocupa toda la pantalla: el sistema se centra hacia la derecha en computadora y arriba en celular.
  let W = 0, H = 0, d = 1, cx0 = 0, cy0 = 0, S = 200, R = 200;
  const EPS2 = 0.25 * 0.25, N = 5;
  function medirLienzo() {
    W = innerWidth; H = innerHeight; d = Math.min(innerWidth < 760 ? 1.5 : 2, devicePixelRatio || 1);
    canvas.width = W * d; canvas.height = H * d; canvas.style.width = W + "px"; canvas.style.height = H + "px";
    const ancho = W > 900;
    cx0 = ancho ? W * 0.66 : W * 0.5; cy0 = ancho ? H * 0.47 : H * 0.34;
    S = Math.min(ancho ? W * 0.36 : W * 0.46, H * (ancho ? 0.42 : 0.3));
    R = Math.min(R, S * 1.6);
  }
  medirLienzo();
  addEventListener("resize", () => { clearTimeout(medirLienzo.t); medirLienzo.t = setTimeout(medirLienzo, 150); });
  const PALETA = [[66, 223, 255], [185, 232, 255], [42, 120, 255], [120, 200, 255], [234, 244, 255], [36, 87, 214]];
  let cuerpos = [], E0 = 0, alfa = 0, saliendo = false, tVida = 0;

  function aceleraciones() {
    for (const c of cuerpos) { c.ax = 0; c.ay = 0; }
    for (let i = 0; i < cuerpos.length; i++) for (let j = i + 1; j < cuerpos.length; j++) {
      const a = cuerpos[i], b = cuerpos[j], dx = b.x - a.x, dy = b.y - a.y, r2 = dx * dx + dy * dy + EPS2, f = 1 / (r2 * Math.sqrt(r2));
      a.ax += dx * f * b.m; a.ay += dy * f * b.m; b.ax -= dx * f * a.m; b.ay -= dy * f * a.m;
    }
  }
  function energia() {
    let K = 0, U = 0;
    for (const c of cuerpos) K += 0.5 * c.m * (c.vx * c.vx + c.vy * c.vy);
    for (let i = 0; i < cuerpos.length; i++) for (let j = i + 1; j < cuerpos.length; j++) {
      const a = cuerpos[i], b = cuerpos[j]; U -= (a.m * b.m) / Math.sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2 + EPS2);
    }
    return { K, U, E: K + U };
  }
  function nuevaConfiguracion() {
    cuerpos = Array.from({ length: N }, (_, i) => {
      const r = 0.3 + Math.random() * 0.6, th = Math.random() * Math.PI * 2, m = 0.6 + Math.random() * 1.2;
      // un poco de rotación para que no colapsen todos al centro
      const w = 0.6 + Math.random() * 0.5;
      return { m, x: r * Math.cos(th), y: r * Math.sin(th), vx: -w * r * Math.sin(th) + (Math.random() - 0.5) * 0.3, vy: w * r * Math.cos(th) + (Math.random() - 0.5) * 0.3, color: PALETA[i % PALETA.length], rastro: [] };
    });
    // centro de masa en el origen y momento total cero
    const M = cuerpos.reduce((s, c) => s + c.m, 0);
    const X = cuerpos.reduce((s, c) => s + c.m * c.x, 0) / M, Y = cuerpos.reduce((s, c) => s + c.m * c.y, 0) / M;
    const PX = cuerpos.reduce((s, c) => s + c.m * c.vx, 0) / M, PY = cuerpos.reduce((s, c) => s + c.m * c.vy, 0) / M;
    for (const c of cuerpos) { c.x -= X; c.y -= Y; c.vx -= PX; c.vy -= PY; }
    // arranque «frío» (2K ≈ 0.5|U|): queda ligado y dura más antes de expulsar un cuerpo
    const { K, U } = energia(), k = Math.sqrt((0.25 * Math.abs(U)) / K);
    for (const c of cuerpos) { c.vx *= k; c.vy *= k; }
    aceleraciones();
    E0 = energia().E; alfa = 0; saliendo = false; tVida = 0;
  }
  function paso(h) {
    for (const c of cuerpos) { c.vx += c.ax * h / 2; c.vy += c.ay * h / 2; c.x += c.vx * h; c.y += c.vy * h; }
    aceleraciones();
    for (const c of cuerpos) { c.vx += c.ax * h / 2; c.vy += c.ay * h / 2; }
  }
  nuevaConfiguracion();
  // Se avanza un poco antes de mostrar, para que arranque ya en movimiento
  for (let k = 0; k < 400; k++) paso(0.002);

  const inicio = performance.now(); let previo = inicio;
  function cuadro(t) {
    const dt = Math.min(0.05, (t - previo) / 1000); previo = t;
    const avance = dt * 0.32, n = Math.max(1, Math.ceil(avance / 0.0015));
    for (let k = 0; k < n; k++) paso(avance / n);
    tVida += dt;
    // Centro de masa (ya está en el origen, pero se corrige el error numérico) y escape
    const M = cuerpos.reduce((s, c) => s + c.m, 0);
    const X = cuerpos.reduce((s, c) => s + c.m * c.x, 0) / M, Y = cuerpos.reduce((s, c) => s + c.m * c.y, 0) / M;
    const radios = cuerpos.map((c) => Math.hypot(c.x - X, c.y - Y)), lejos = Math.max(...radios) > 3;
    // Zoom automático: la vista sigue el tamaño del sistema (radio cuadrático medio) para llenar el espacio
    // el zoom considera también las estelas, para que nada se salga del marco
    let alcance = Math.max(...radios);
    for (const c of cuerpos) for (let i = 0; i < c.rastro.length; i += 8) alcance = Math.max(alcance, Math.hypot(c.rastro[i][0], c.rastro[i][1]));
    R += (Math.min(S * 1.6, S / Math.max(0.6, alcance)) - R) * Math.min(1, dt * 1.2);
    if ((lejos || tVida > 70) && !saliendo) saliendo = true;
    alfa = saliendo ? Math.max(0, alfa - dt * 0.9) : Math.min(1, alfa + dt * 0.8);
    if (saliendo && alfa === 0) { nuevaConfiguracion(); for (let k = 0; k < 400; k++) paso(0.002); }
    for (const c of cuerpos) { c.rastro.push([c.x - X, c.y - Y]); if (c.rastro.length > 320) c.rastro.shift(); }

    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, W, H);
    g.globalAlpha = alfa;
    g.globalCompositeOperation = "lighter";
    for (const c of cuerpos) {
      const r = c.rastro, [cr, cg, cb] = c.color;
      for (let i = 1; i < r.length; i++) {
        const a = i / r.length;
        g.strokeStyle = `rgba(${cr},${cg},${cb},${a * 0.8})`; g.lineWidth = (0.5 + a * 2.2) * Math.max(1, S / 240);
        g.beginPath(); g.moveTo(cx0 + r[i - 1][0] * R, cy0 + r[i - 1][1] * R); g.lineTo(cx0 + r[i][0] * R, cy0 + r[i][1] * R); g.stroke();
      }
    }
    for (const c of cuerpos) {
      const Xp = cx0 + (c.x - X) * R, Yp = cy0 + (c.y - Y) * R, [cr, cg, cb] = c.color, rad = (3 + c.m * 2.6) * Math.max(1, S / 260);
      const luz = g.createRadialGradient(Xp, Yp, 0, Xp, Yp, rad * 5);
      luz.addColorStop(0, `rgba(${cr},${cg},${cb},0.5)`); luz.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      g.fillStyle = luz; g.fillRect(Xp - rad * 5, Yp - rad * 5, rad * 10, rad * 10);
      g.beginPath(); g.arc(Xp, Yp, rad, 0, Math.PI * 2); g.fillStyle = "#EAF4FF"; g.fill();
    }
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    // Ecuación y datos del sistema (su franja queda libre)

    const tx0 = W > 900 ? cx0 : W / 2, ty0 = W > 900 ? H - 70 : H - 40;
    g.font = "17px KaTeX_Main, 'Times New Roman', serif"; g.textAlign = "center";
    g.shadowColor = "rgba(5,11,24,0.9)"; g.shadowBlur = 8;
    g.fillStyle = "#EAF4FF";
    g.fillText("m\u1d62 r\u0308\u1d62 = \u03a3 G m\u1d62 m\u2c7c (r\u2c7c \u2212 r\u1d62) / |r\u2c7c \u2212 r\u1d62|\u00b3", tx0, ty0);
    g.fillStyle = "#B9E8FF"; g.font = "14px KaTeX_Main, 'Times New Roman', serif";
    g.fillText("n = " + N + " cuerpos,  E = " + energia().E.toFixed(3).replace("-", "\u2212") + "  (sistema caótico)", tx0, ty0 + 24);
    g.textAlign = "start"; g.shadowBlur = 0;
    if (reducido) return;
    if (document.body.classList.contains("en-acceso") && !document.hidden) requestAnimationFrame(cuadro);
    else { setTimeout(() => { previo = performance.now(); requestAnimationFrame(cuadro); }, 600); }
  }
  if (reducido) { alfa = 1; for (let n = 0; n < 200; n++) cuadro(inicio + n * 33); return; }
  requestAnimationFrame(cuadro);
}

// ---------- Pantalla de inicio: campo de torres de vidrio (estética de arranque de consola) ----------
// Torres translúcidas de alturas distintas sobre un suelo oscuro, con niebla y partículas que suben.
// La cámara avanza despacio y se mece; las torres que quedan atrás reaparecen al fondo.
export function torres(canvas) {
  if (!canvas) return;
  const g = canvas.getContext("2d");
  let W = 0, H = 0, d = 1, f = 600;
  function medir() {
    W = innerWidth; H = innerHeight; d = Math.min(innerWidth < 760 ? 1.25 : 1.75, devicePixelRatio || 1);
    canvas.width = W * d; canvas.height = H * d; canvas.style.width = W + "px"; canvas.style.height = H + "px";
    f = Math.max(W, H) * 0.75;
  }
  medir();
  addEventListener("resize", () => { clearTimeout(medir.t); medir.t = setTimeout(medir, 150); });
  let semilla = 11; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const PROF = 46, LADO = 13;
  const lista = [];
  for (let ix = -LADO; ix <= LADO; ix++) for (let iz = 0; iz < 20; iz++) {
    if (azar() > 0.42 || Math.abs(ix) <= 1) continue;         // pasillo libre al centro
    lista.push({ x: ix * 1.9 + (azar() - 0.5) * 0.5, z: iz * 2.3 + azar(), h: 0.5 + Math.pow(azar(), 2.2) * 8, w: 0.7 + azar() * 0.7, luz: azar(),
      fase: azar() * Math.PI * 2, ritmo: 0.12 + azar() * 0.25, retraso: 0.2 + (iz / 20) * 2.2 + (Math.abs(ix) / LADO) * 0.8 + azar() * 1.2 });
  }
  const motas = Array.from({ length: 90 }, () => ({ x: (azar() - 0.5) * 40, y: azar() * 9, z: azar() * PROF, v: 0.15 + azar() * 0.35 }));
  let inicio = null;
  let camZ = 0;
  // Crecimiento suave (de 0 a 1) para que cada torre suba desde el suelo
  const suave = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

  function proy(x, y, z, cam) {
    // giro de la cámara (balanceo lento) alrededor del eje vertical
    const dx = x - cam.x, dz = z, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
    const X = dx * c - dz * s, Z = dx * s + dz * c;
    if (Z < 0.4) return null;
    return [W / 2 + (X * f) / Z, H * 0.6 - ((y - cam.y) * f) / Z, Z];
  }

  function cuadro(t) {
    // El tiempo de la escena empieza cuando termina el arranque, para que las torres crezcan a la vista
    if (inicio === null && !document.body.classList.contains("arrancando")) inicio = t;
    const s = inicio === null ? 0 : (t - inicio) / 1000;
    camZ = s * 0.35;
    const cam = { x: Math.sin(s * 0.07) * 1.2, y: 2.4 + Math.sin(s * 0.11) * 0.25, yaw: Math.sin(s * 0.05) * 0.12 };
    g.setTransform(d, 0, 0, d, 0, 0);
    // Fondo: azul muy oscuro con resplandor en el horizonte
    const fondo = g.createLinearGradient(0, 0, 0, H);
    fondo.addColorStop(0, "#02040c"); fondo.addColorStop(0.55, "#071a3a"); fondo.addColorStop(0.62, "#0b2a5c"); fondo.addColorStop(1, "#020610");
    g.fillStyle = fondo; g.fillRect(0, 0, W, H);
    const halo = g.createRadialGradient(W / 2, H * 0.6, 0, W / 2, H * 0.6, W * 0.6);
    halo.addColorStop(0, "rgba(66,140,255,0.28)"); halo.addColorStop(1, "rgba(66,140,255,0)");
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    // Suelo: líneas de rejilla que se pierden en la niebla
    g.lineWidth = 1;
    for (let k = 0; k < 24; k++) {
      const z = ((k * 2 - camZ) % 48 + 48) % 48 + 1, a = Math.max(0, 1 - z / 48) * 0.22;
      const p = proy(-60, 0, z, cam), q = proy(60, 0, z, cam);
      if (p && q) { g.strokeStyle = `rgba(110,180,255,${a})`; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
    }
    // Torres ordenadas de atrás hacia adelante
    const vis = lista.map((o) => ({ o, z: ((o.z - camZ) % PROF + PROF) % PROF + 0.8 })).sort((a, b) => b.z - a.z);
    for (const { o, z } of vis) {
      // Altura viva: crece al entrar y luego respira (sube y baja) a su propio ritmo
      const altura = o.h * suave((s - o.retraso) / 2.4) * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(s * o.ritmo + o.fase)));
      if (altura < 0.02) continue;
      const cerca = Math.min(1, Math.max(0, (z - 3) / 9));     // las que se acercan a la cámara se desvanecen
      const niebla = Math.pow(Math.max(0, 1 - (z - 1) / PROF), 1.3) * cerca, w = o.w / 2;
      if (niebla < 0.02) continue;
      const P = (x, y, zz) => proy(o.x + x, y, zz, cam);
      const fr = [P(-w, 0, z - w), P(w, 0, z - w), P(w, altura, z - w), P(-w, altura, z - w)];
      const tr = [P(-w, 0, z + w), P(w, 0, z + w), P(w, altura, z + w), P(-w, altura, z + w)];
      if (fr.some((p) => !p) || tr.some((p) => !p)) continue;
      const cara = (pts, a, color = "90,160,255") => {
        g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
        g.fillStyle = `rgba(${color},${a * niebla})`; g.fill();
      };
      const lado = o.x - cam.x > 0 ? [fr[0], tr[0], tr[3], fr[3]] : [fr[1], tr[1], tr[2], fr[2]];
      cara(lado, 0.1);
      cara([fr[3], fr[2], tr[2], tr[3]], 0.22 + o.luz * 0.25, "170,220,255");   // tapa más luminosa
      const vidrio = g.createLinearGradient(0, fr[3][1], 0, fr[0][1]);
      vidrio.addColorStop(0, `rgba(150,210,255,${0.28 * niebla})`); vidrio.addColorStop(1, `rgba(40,110,230,${0.06 * niebla})`);
      g.beginPath(); fr.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = vidrio; g.fill();
      g.strokeStyle = `rgba(190,230,255,${0.45 * niebla})`; g.lineWidth = 1;
      g.beginPath(); g.moveTo(fr[0][0], fr[0][1]); g.lineTo(fr[3][0], fr[3][1]); g.lineTo(fr[2][0], fr[2][1]); g.lineTo(fr[1][0], fr[1][1]); g.stroke();
      g.beginPath(); g.moveTo(fr[3][0], fr[3][1]); g.lineTo(tr[3][0], tr[3][1]); g.lineTo(tr[2][0], tr[2][1]); g.lineTo(fr[2][0], fr[2][1]); g.stroke();
    }
    // Partículas de luz que suben
    g.globalCompositeOperation = "lighter";
    for (const m of motas) {
      const y = (m.y + s * m.v) % 9, z = ((m.z - camZ) % PROF + PROF) % PROF + 0.8, p = proy(m.x, y, z, cam);
      if (!p) continue;
      const a = Math.max(0, 1 - z / PROF) * Math.min(1, z / 6), r = Math.max(0.8, 16 / z);
      const luz = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 3);
      luz.addColorStop(0, `rgba(200,235,255,${0.7 * a})`); luz.addColorStop(1, "rgba(200,235,255,0)");
      g.fillStyle = luz; g.fillRect(p[0] - r * 3, p[1] - r * 3, r * 6, r * 6);
    }
    g.globalCompositeOperation = "source-over";
    if (reducido) return;
    if (document.body.classList.contains("en-acceso") && !document.hidden) requestAnimationFrame(cuadro);
    else setTimeout(() => requestAnimationFrame(cuadro), 600);
  }
  requestAnimationFrame(cuadro);
}

// ---------- Luz local bajo el cursor ----------
document.addEventListener("pointermove", (e) => {
  const el = e.target.closest?.(".luz");
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", e.clientX - r.left + "px");
  el.style.setProperty("--my", e.clientY - r.top + "px");
}, { passive: true });
