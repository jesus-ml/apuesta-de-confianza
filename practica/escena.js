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

// ---------- Pantalla de acceso: un sistema dinámico con órbitas en forma de flor ----------
// Flujo hamiltoniano de H(r, θ) = r / (1 + b·cos kθ): x' = ∂H/∂y, y' = −∂H/∂x.
// Cada curva de nivel H = c es exactamente la flor r = c(1 + b·cos kθ); las partículas la recorren y dejan estela.
export function mosaico(canvas) {
  if (!canvas) return;
  const g = canvas.getContext("2d");
  const W = 520, H = 560, d = Math.min(2, devicePixelRatio || 1);
  canvas.width = W * d; canvas.height = H * d;
  const k = 6, cx0 = W / 2, cy0 = 262, R = 215;
  let a = 0.55;
  const ham = (x, y) => Math.hypot(x, y) / (1 + a * Math.cos(k * Math.atan2(y, x)));
  const e = 1e-4;
  function vel(x, y) {
    const hx = (ham(x + e, y) - ham(x - e, y)) / (2 * e), hy = (ham(x, y + e) - ham(x, y - e)) / (2 * e);
    return [hy, -hx];
  }
  // Punto sobre la curva de nivel c en el ángulo θ
  const sobre = (c, th) => { const r = c * (1 + a * Math.cos(k * th)); return [r * Math.cos(th), r * Math.sin(th)]; };
  const N = innerWidth < 760 ? 420 : 900;
  const nueva = () => { const c = 0.12 + Math.random() ** 0.8 * 0.46, th = Math.random() * Math.PI * 2; const [x, y] = sobre(c, th); return { x, y, c, vida: 200 + Math.random() * 400 }; };
  const ps = Array.from({ length: N }, nueva);
  const color = (c) => { const t = Math.min(1, c / 0.6); return [Math.round(234 - 168 * t), Math.round(244 - 21 * t), 255]; };
  const inicio = performance.now();
  let previo = inicio;

  function niveles() {
    // Curvas de nivel tenues como estructura de fondo
    g.lineWidth = 1;
    for (let n = 1; n <= 6; n++) {
      const c = n * 0.1;
      g.beginPath();
      for (let s = 0; s <= 360; s++) { const [x, y] = sobre(c, (s * Math.PI) / 180); const X = cx0 + x * R, Y = cy0 + y * R; s ? g.lineTo(X, Y) : g.moveTo(X, Y); }
      g.strokeStyle = `rgba(66,223,255,${0.05 + n * 0.012})`; g.stroke();
    }
  }

  function cuadro(t) {
    const s = (t - inicio) / 1000, dt = Math.min(0.05, (t - previo) / 1000); previo = t;
    a = 0.55 + 0.15 * Math.sin(s * 0.35);                  // los pétalos se abren y se cierran
    g.setTransform(d, 0, 0, d, 0, 0);
    // Estela: se desvanece lo anterior hacia transparente
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "rgba(0,0,0,0.085)"; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "source-over";
    if (Math.floor(s * 10) % 3 === 0) niveles();
    // Resplandor del centro
    const luz = g.createRadialGradient(cx0, cy0, 0, cx0, cy0, 120);
    luz.addColorStop(0, "rgba(66,223,255,0.05)"); luz.addColorStop(1, "rgba(66,223,255,0)");
    g.fillStyle = luz; g.fillRect(cx0 - 120, cy0 - 120, 240, 240);
    g.globalCompositeOperation = "lighter";
    const paso = dt * 0.32;
    for (const p of ps) {
      // Runge-Kutta de orden 2
      const [u1, v1] = vel(p.x, p.y);
      const [u2, v2] = vel(p.x + u1 * paso / 2, p.y + v1 * paso / 2);
      let nx = p.x + u2 * paso, ny = p.y + v2 * paso;
      // Se proyecta de vuelta a su curva de nivel: H se conserva exactamente y la flor no se deforma.
      { const th = Math.atan2(ny, nx), r = p.c * (1 + a * Math.cos(k * th)); nx = r * Math.cos(th); ny = r * Math.sin(th); }
      const [r, gg, b] = color(p.c);
      g.strokeStyle = `rgba(${r},${gg},${b},0.55)`; g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(cx0 + p.x * R, cy0 + p.y * R); g.lineTo(cx0 + nx * R, cy0 + ny * R); g.stroke();
      p.x = nx; p.y = ny;
      if (--p.vida < 0 || p.x * p.x + p.y * p.y > 1.6) Object.assign(p, nueva());
    }
    g.globalCompositeOperation = "source-over";
    // Ecuaciones del sistema (su franja se limpia cada cuadro para que no se embarre con la estela)
    g.clearRect(0, H - 70, W, 70);
    g.font = "16px KaTeX_Main, 'Times New Roman', serif"; g.textAlign = "center";
    g.shadowColor = "rgba(5,11,24,0.9)"; g.shadowBlur = 8;
    g.fillStyle = "#EAF4FF";
    g.fillText("H(r, \u03b8) = r / (1 + " + a.toFixed(2) + " cos 6\u03b8)", W / 2, H - 41);
    g.fillStyle = "#B9E8FF";
    g.fillText("\u1e8b = \u2202H/\u2202y,   \u1e8f = \u2212\u2202H/\u2202x", W / 2, H - 18);
    g.textAlign = "start"; g.shadowBlur = 0;
    if (reducido) return;
    if (document.body.classList.contains("en-acceso") && !document.hidden) requestAnimationFrame(cuadro);
    else setTimeout(() => requestAnimationFrame(cuadro), 600);
  }
  // Con movimiento reducido, se dibuja la flor completa una vez (sin animación)
  if (reducido) { for (let n = 0; n < 220; n++) cuadro(inicio + n * 33); return; }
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
