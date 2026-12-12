// Firebase y utilidades compartidas entre la página del alumno y el panel del profe.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase, ref, get, set, update, push, onValue, remove, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { firebaseConfig } from "../config.js";

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
export { ref, get, set, update, push, onValue, remove, serverTimestamp, onAuthStateChanged };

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
export function conFormulas(t) {
  return String(t || "").split(/(\$[^$]+\$)/g).map((p) => {
    if (p.length > 2 && p.startsWith("$") && p.endsWith("$")) {
      try { return globalThis.katex.renderToString(p.slice(1, -1), { throwOnError: false }); } catch { return esc(p); }
    }
    return esc(p);
  }).join("");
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
