// Firebase y utilidades compartidas entre la página del alumno y el panel del profe.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signInAnonymously, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase, ref, get, set, update, push, onValue, remove, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { firebaseConfig } from "../config.js";

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
export { ref, get, set, update, push, onValue, remove, serverTimestamp, onAuthStateChanged, signInAnonymously };

// Correos que pueden ver calificaciones y editar temas.
// Si cambias esta lista, cambia también la regla «practica» en database.rules.json.
export const ADMINS = ["morelosljesus@gmail.com", "jmorelosl@ciencias.unam.mx"];

export const conGoogle = (u) => !!u && !u.isAnonymous && u.providerData.some((p) => p.providerId === "google.com");
export const esAdmin = (u) => conGoogle(u) && u.emailVerified && ADMINS.includes(String(u.email || "").toLowerCase());

export async function entrarGoogle() {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: "select_account" });
  try {
    await signInWithPopup(auth, p);
  } catch (e) {
    if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") await signInWithRedirect(auth, p);
    else if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") throw e;
  }
}
export const salir = () => signOut(auth);

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

// Texto con fórmulas entre $...$ → HTML (usa KaTeX, cargado con <script>).
// También dibuja una recta real con {recta:a,b,ci,cd} (1 = extremo cerrado).
function formulas(t) {
  return String(t || "").split(/(\$[^$]+\$)/g).map((p) => {
    if (p.length > 2 && p.startsWith("$") && p.endsWith("$")) {
      try { return globalThis.katex.renderToString(p.slice(1, -1), { throwOnError: false }); } catch { return esc(p); }
    }
    return esc(p);
  }).join("");
}
export function recta(args) {
  const [a, b, ci, cd] = String(args).split(",").map(Number);
  if (![a, b].every(Number.isFinite) || a >= b) return "";
  const ini = Math.floor(a) - 2, fin = Math.ceil(b) + 2, W = 480, H = 66, m = 26;
  const X = (v) => m + ((v - ini) / (fin - ini)) * (W - 2 * m);
  const paso = fin - ini > 16 ? 2 : 1;
  let marcas = "";
  for (let v = ini; v <= fin; v++) {
    const largo = v % paso === 0 ? 6 : 3;
    marcas += `<line x1="${X(v)}" y1="${34 - largo}" x2="${X(v)}" y2="${34 + largo}" stroke="#71849E"/>`;
    if (v % paso === 0) marcas += `<text x="${X(v)}" y="58" text-anchor="middle" fill="#71849E" font-size="13" font-family="KaTeX_Main, serif">${v < 0 ? "−" + -v : v}</text>`;
  }
  const punto = (v, cerrado) => `<circle cx="${X(v)}" cy="34" r="6" fill="${cerrado ? "#42DFFF" : "#050B18"}" stroke="#42DFFF" stroke-width="2"/>`;
  return `<svg class="recta" viewBox="0 0 ${W} ${H}" role="img" aria-label="Recta real">
    <line x1="${m - 14}" y1="34" x2="${W - m + 14}" y2="34" stroke="#71849E"/>
    <path d="M${m - 14} 34 l8 -4 v8 z M${W - m + 14} 34 l-8 -4 v8 z" fill="#71849E"/>
    ${marcas}
    <line x1="${X(a)}" y1="34" x2="${X(b)}" y2="34" stroke="#42DFFF" stroke-width="3"/>
    ${punto(a, ci)}${punto(b, cd)}</svg>`;
}
export function conFormulas(t) {
  return String(t || "").split(/(\{recta:[^}]*\})/g).map((p) => p.startsWith("{recta:") ? recta(p.slice(7, -1)) : formulas(p)).join("");
}
export function tex(t, display = false) {
  try { return globalThis.katex.renderToString(String(t), { throwOnError: false, displayMode: display }); } catch { return esc(t); }
}

export function slug(t) {
  const base = String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30);
  return (base || "tema") + "-" + Math.random().toString(36).slice(2, 6);
}

export const ordenar = (obj) => Object.entries(obj || {}).sort((a, b) => (a[1].orden ?? 99) - (b[1].orden ?? 99) || String(a[1].nombre).localeCompare(String(b[1].nombre)));

export const fecha = (t) => t ? new Date(t).toLocaleString("es-MX", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
