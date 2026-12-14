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
  let W = 0, H = 0, dpr = 1, fijo = null, ox = 0, oy = 0, tx = 0, ty = 0, ultimo = 0, brillos = [];

  function nebulosa(g) {
    // Se calcula a un cuarto de resolución y se escala: queda suave y es barato.
    const w = Math.ceil(W / 4), h = Math.ceil(H / 4);
    const peq = document.createElement("canvas"); peq.width = w; peq.height = h;
    const p = peq.getContext("2d"), img = p.createImageData(w, h), d = img.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = i / w, y = j / h;
      const q = fbm(x * 3.2 + 7.1, y * 3.2 + 1.3);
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
    g.drawImage(peq, 0, 0, W, H);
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

  function dibujarFijo() {
    fijo = document.createElement("canvas");
    fijo.width = W * dpr; fijo.height = H * dpr;
    const g = fijo.getContext("2d");
    g.scale(dpr, dpr);
    nebulosa(g);
    estrellas(g);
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
    cx.drawImage(fijo, (ox * 0.5 - 10) * dpr, (oy * 0.5 - 10) * dpr, (W + 20) * dpr, (H + 20) * dpr);
    cx.scale(dpr, dpr);
    for (const b of brillos) {
      const a = 0.25 + 0.75 * Math.max(0, Math.sin(t * 0.001 * b.f + b.d));
      cx.beginPath(); cx.arc(b.x + ox * 0.5, b.y + oy * 0.5, 1.4, 0, Math.PI * 2); cx.fillStyle = `rgba(234,244,255,${a})`; cx.fill();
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

// ---------- Cápsulas de la pantalla de acceso: una escena matemática recortada en franjas inclinadas ----------
export function mosaico(canvas) {
  if (!canvas) return;
  const g = canvas.getContext("2d");
  const W = 520, H = 560, d = Math.min(2, devicePixelRatio || 1);
  canvas.width = W * d; canvas.height = H * d;
  const ang = (34 * Math.PI) / 180, cs = Math.cos(ang), sn = Math.sin(ang);
  // Cuatro cápsulas paralelas, escalonadas a lo largo de su eje; luego se ajustan para caber completas.
  const largos = [330, 450, 400, 300], desliz = [-10, 35, -15, 45], sep = 104;
  let capsulas = largos.map((l, k) => ({ cx: k * sep * cs + desliz[k] * sn, cy: k * sep * sn - desliz[k] * cs, l }));
  let ancho = 92;
  (function ajustar() {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const c of capsulas) for (const e of [-1, 1]) {
      const px = c.cx - e * (c.l / 2 - ancho / 2) * sn, py = c.cy + e * (c.l / 2 - ancho / 2) * cs;
      x0 = Math.min(x0, px - ancho / 2); x1 = Math.max(x1, px + ancho / 2); y0 = Math.min(y0, py - ancho / 2); y1 = Math.max(y1, py + ancho / 2);
    }
    const m = 8, k = Math.min((W - 2 * m) / (x1 - x0), (H - 2 * m) / (y1 - y0));
    const dx = (W - (x1 - x0) * k) / 2 - x0 * k, dy = (H - (y1 - y0) * k) / 2 - y0 * k;
    capsulas = capsulas.map((c) => ({ cx: c.cx * k + dx, cy: c.cy * k + dy, l: c.l * k }));
    ancho *= k;
  })();
  function forma(c) {
    // Cápsula girada: se arma con la matriz de rotación para no depender de roundRect.
    const r = ancho / 2, mitad = c.l / 2 - r;
    const P = (x, y) => [c.cx + x * cs - y * sn, c.cy + x * sn + y * cs];
    const [ax, ay] = P(0, -mitad), [bx, by] = P(0, mitad);
    g.moveTo(...P(r, -mitad));
    g.arc(ax, ay, r, ang, ang + Math.PI, true);
    g.lineTo(...P(-r, mitad));
    g.arc(bx, by, r, ang + Math.PI, ang + 2 * Math.PI, true);
    g.closePath();
  }
  const f = (x) => 0.55 * Math.sin(x * 1.3) + 0.25 * Math.sin(x * 2.9 + 1) + 0.08 * x;
  const X = (x) => 40 + ((x + 3) / 7.5) * 440, Y = (y) => 300 - y * 150;
  const inicio = performance.now();
  function cuadro(t) {
    const s = (t - inicio) / 1000;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, W, H);
    g.save();
    g.beginPath(); capsulas.forEach(forma); g.clip();
    const fondo = g.createLinearGradient(0, 0, W, H);
    fondo.addColorStop(0, "#0b2f6b"); fondo.addColorStop(0.55, "#123f8f"); fondo.addColorStop(1, "#06152e");
    g.fillStyle = fondo; g.fillRect(0, 0, W, H);
    const luz = g.createRadialGradient(330, 200, 10, 330, 200, 320);
    luz.addColorStop(0, "rgba(66,223,255,0.35)"); luz.addColorStop(1, "rgba(66,223,255,0)");
    g.fillStyle = luz; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(185,232,255,0.12)"; g.lineWidth = 1;
    for (let x = -3; x <= 4.5; x += 0.5) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), H); g.stroke(); }
    for (let y = -1.6; y <= 2; y += 0.4) { g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(W, Y(y)); g.stroke(); }
    g.strokeStyle = "rgba(185,232,255,0.35)";
    g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(W, Y(0)); g.moveTo(X(0), 0); g.lineTo(X(0), H); g.stroke();
    // Área bajo la curva que crece y se encoge
    const b = 0.2 + 1.6 * (0.5 + 0.5 * Math.sin(s * 0.5));
    g.beginPath(); g.moveTo(X(-1), Y(0));
    for (let x = -1; x <= b; x += 0.02) g.lineTo(X(x), Y(f(x)));
    g.lineTo(X(b), Y(0)); g.closePath(); g.fillStyle = "rgba(66,223,255,0.2)"; g.fill();
    // Curva
    g.beginPath(); for (let x = -3; x <= 4.5; x += 0.02) { x === -3 ? g.moveTo(X(x), Y(f(x))) : g.lineTo(X(x), Y(f(x))); }
    g.strokeStyle = "#EAF4FF"; g.lineWidth = 2.2; g.stroke();
    // Tangente que recorre la curva
    const x0 = 0.75 + 2.6 * Math.sin(s * 0.35), h = 1e-3, m = (f(x0 + h) - f(x0 - h)) / (2 * h), L = 1.4;
    g.beginPath(); g.moveTo(X(x0 - L), Y(f(x0) - m * L)); g.lineTo(X(x0 + L), Y(f(x0) + m * L));
    g.strokeStyle = "#42DFFF"; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.arc(X(x0), Y(f(x0)), 5, 0, Math.PI * 2); g.fillStyle = "#42DFFF"; g.fill();
    g.restore();
    g.lineWidth = 1.2; g.strokeStyle = "rgba(66,223,255,0.55)";
    capsulas.forEach((c) => { g.beginPath(); forma(c); g.stroke(); });
    // Lectura de la pendiente, encima de todo para que siempre se lea completa
    const txt = "f′(x) = " + (m >= 0 ? "+" : "−") + Math.abs(m).toFixed(2);
    g.font = "17px KaTeX_Main, 'Times New Roman', serif";
    const tw = g.measureText(txt).width, lx = Math.min(W - tw - 14, Math.max(10, X(x0) + 14)), ly = Math.max(24, Y(f(x0)) - 18);
    g.fillStyle = "rgba(5,11,24,0.72)"; g.fillRect(lx - 8, ly - 17, tw + 16, 25);
    g.fillStyle = "#EAF4FF"; g.fillText(txt, lx, ly);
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
