// Escena visual compartida: retículo polar de fondo, telemetría del riel y luz local bajo el cursor.
// Todo es decorativo-funcional y se apaga con «prefers-reduced-motion».

const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Retículo polar (instrumento de observación) ----------
const cv = document.getElementById("reticula");
if (cv) {
  const cx = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1, fijo = null, ox = 0, oy = 0, tx = 0, ty = 0, ang = 0, ultimo = 0;

  function centro() { return W > 900 ? { x: W * 0.74, y: H * 0.42, r: Math.min(W, H) * 0.46 } : { x: W * 0.62, y: H * 0.3, r: Math.min(W, H) * 0.62 }; }

  function dibujarFijo() {
    fijo = document.createElement("canvas");
    fijo.width = W * dpr; fijo.height = H * dpr;
    const g = fijo.getContext("2d");
    g.scale(dpr, dpr);
    const { x, y, r } = centro();
    // Retícula cartesiana muy tenue
    g.strokeStyle = "rgba(113,132,158,0.055)"; g.lineWidth = 1;
    for (let i = 0; i < W; i += 48) { g.beginPath(); g.moveTo(i + .5, 0); g.lineTo(i + .5, H); g.stroke(); }
    for (let j = 0; j < H; j += 48) { g.beginPath(); g.moveTo(0, j + .5); g.lineTo(W, j + .5); g.stroke(); }
    // Anillos
    for (let k = 1; k <= 5; k++) {
      g.beginPath(); g.arc(x, y, (r * k) / 5, 0, Math.PI * 2);
      g.strokeStyle = k === 5 ? "rgba(66,223,255,0.16)" : "rgba(113,132,158,0.10)"; g.stroke();
    }
    // Ejes y marcas de medición cada 5°, rótulos cada 30°
    g.strokeStyle = "rgba(113,132,158,0.10)";
    g.beginPath(); g.moveTo(x - r * 1.08, y); g.lineTo(x + r * 1.08, y); g.moveTo(x, y - r * 1.08); g.lineTo(x, y + r * 1.08); g.stroke();
    g.font = "11px KaTeX_Main, 'Times New Roman', serif"; g.fillStyle = "rgba(113,132,158,0.55)"; g.textAlign = "center"; g.textBaseline = "middle";
    for (let d = 0; d < 360; d += 5) {
      const a = (d * Math.PI) / 180, largo = d % 30 === 0 ? 12 : d % 10 === 0 ? 7 : 4;
      g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r - largo), y + Math.sin(a) * (r - largo));
      g.strokeStyle = d % 30 === 0 ? "rgba(66,223,255,0.35)" : "rgba(113,132,158,0.25)"; g.stroke();
      if (d % 30 === 0) g.fillText(String(d).padStart(3, "0"), x + Math.cos(a) * (r + 18), y + Math.sin(a) * (r + 18));
    }
    // Curva de una función sobre el retículo: y = sen(x)/x, el instrumento «mide» algo
    g.beginPath();
    for (let i = -r; i <= r; i += 2) {
      const t = (i / r) * 14, v = t === 0 ? 1 : Math.sin(t) / t;
      const px = x + i, py = y - v * r * 0.42;
      i === -r ? g.moveTo(px, py) : g.lineTo(px, py);
    }
    g.strokeStyle = "rgba(185,232,255,0.22)"; g.lineWidth = 1.3; g.stroke();
    // Segunda curva (abajo a la izquierda) para la secante que tiende a la tangente
    if (W > 900) {
      g.beginPath();
      for (let u = 0; u <= 1.0001; u += 0.005) { const p = curva2(u); u === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y); }
      g.strokeStyle = "rgba(185,232,255,0.2)"; g.lineWidth = 1.3; g.stroke();
    }
  }

  const x0Centro = () => centro().x;
  // y = sen(x)/x sobre el retículo; la tangente lo recorre
  const sinc = (t) => (Math.abs(t) < 1e-6 ? 1 : Math.sin(t) / t);
  function puntoSinc(i) { const { x, y, r } = centro(); return { x: x + i, y: y - sinc((i / r) * 14) * r * 0.42 }; }
  // Curva de la esquina inferior izquierda
  function curva2(u) { return { x: W * 0.05 + u * W * 0.36, y: H * 0.80 - (Math.sin(u * 5.2) * 0.55 + u * 0.6) * H * 0.11 }; }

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
    const { r } = centro();
    const i = Math.sin(t * 0.00016) * Math.min(r * 0.85, (W - x0Centro()) - 150);
    const p = puntoSinc(i), q = puntoSinc(i + 0.5);
    const p0 = { x: p.x + ox, y: p.y + oy };
    const m = (q.y - p.y) / 0.5;                       // pendiente en pantalla
    recta(p0, m, 130, "rgba(66,223,255,0.7)");
    cx.beginPath(); cx.arc(p0.x, p0.y, 3.5, 0, Math.PI * 2); cx.fillStyle = "rgba(66,223,255,0.9)"; cx.fill();
    const fp = -m * (r * 0.42 > 0 ? 1 / (r * 0.42) : 0) * (r / 14);   // pendiente en unidades de la función
    const txt = "f\u2032(x) = " + (fp >= 0 ? "+" : "\u2212") + Math.abs(fp).toFixed(3);
    etiqueta(txt, p0.x + 120 > W ? p0.x - 125 : p0.x + 14, p0.y - 16, 0.8);
  }

  function secante(t) {
    if (W <= 900) return;
    const ciclo = (t % 9000) / 9000;                   // h va de 0.5 a casi 0 y vuelve a empezar
    const h = 0.5 * Math.pow(1 - ciclo, 2.2) + 0.002;
    const u0 = 0.32 + 0.18 * Math.sin(t * 0.00005);
    const a = curva2(u0), b = curva2(Math.min(1, u0 + h));
    const A = { x: a.x + ox * 0.6, y: a.y + oy * 0.6 }, B = { x: b.x + ox * 0.6, y: b.y + oy * 0.6 };
    const m = (B.y - A.y) / (B.x - A.x);
    recta(A, m, 160, "rgba(66,223,255," + (0.3 + 0.4 * ciclo) + ")");
    cx.fillStyle = "rgba(185,232,255,0.9)";
    for (const P of [A, B]) { cx.beginPath(); cx.arc(P.x, P.y, 3, 0, Math.PI * 2); cx.fill(); }
    etiqueta("h = " + h.toFixed(3), A.x - 8, A.y + 30, 0.75);
  }

  function medir() {
    dpr = Math.min(innerWidth < 760 ? 1.5 : 2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
    dibujarFijo(); pintar(0);
  }

  function pintar(t) {
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.clearRect(0, 0, cv.width, cv.height);
    ox += (tx - ox) * 0.06; oy += (ty - oy) * 0.06;
    cx.drawImage(fijo, ox * dpr, oy * dpr);
    cx.scale(dpr, dpr);
    tangente(reducido ? 4000 : t); secante(reducido ? 5000 : t);
    if (reducido) return;
    const { x, y, r } = centro(), X = x + ox, Y = y + oy;
    // Barrido lento con estela
    const g = cx.createConicGradient ? cx.createConicGradient(ang - 0.9, X, Y) : null;
    if (g) {
      g.addColorStop(0, "rgba(66,223,255,0)"); g.addColorStop(0.14, "rgba(66,223,255,0.07)"); g.addColorStop(0.1432, "rgba(66,223,255,0)"); g.addColorStop(1, "rgba(66,223,255,0)");
      cx.fillStyle = g; cx.beginPath(); cx.moveTo(X, Y); cx.arc(X, Y, r, ang - 0.9, ang); cx.closePath(); cx.fill();
    }
    cx.beginPath(); cx.moveTo(X, Y); cx.lineTo(X + Math.cos(ang) * r, Y + Math.sin(ang) * r);
    cx.strokeStyle = "rgba(66,223,255,0.28)"; cx.lineWidth = 1; cx.stroke();
    // Punto que orbita el anillo exterior
    const b = -ang * 0.35;
    cx.beginPath(); cx.arc(X + Math.cos(b) * r, Y + Math.sin(b) * r, 2.2, 0, Math.PI * 2); cx.fillStyle = "rgba(185,232,255,0.8)"; cx.fill();
  }

  function bucle(t) {
    if (!document.hidden) {
      if (t - ultimo > 33) { ang += 0.0045 * Math.min(4, (t - ultimo) / 16.7); ultimo = t; pintar(t); }
    }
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

// Módulo activo en el riel (lo actualizan las páginas)
// La posición del cursor en la regla indica en qué módulo está la persona (0 a 3).
export function modulo(n, etiqueta) {
  const t = document.getElementById("tm-num"), c = t?.parentElement;
  if (t) t.textContent = etiqueta;
  if (c) c.style.setProperty("--pos", 8 + Math.max(0, Math.min(3, Number(n) || 0)) * 28 + "%");
}

// ---------- Luz local bajo el cursor ----------
document.addEventListener("pointermove", (e) => {
  const el = e.target.closest?.(".luz");
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", e.clientX - r.left + "px");
  el.style.setProperty("--my", e.clientY - r.top + "px");
}, { passive: true });
