// Esquema del formulario "Webs para bandas". Lo usan las funciones del servidor para validar.

export const PALETAS = ["Sangre", "Acero", "Óxido", "Neón", "Bosque", "Papel", "Según el logo"];
export const DOMINIO = ["Sí, ya lo tenemos", "No, queremos ayuda para comprarlo", "Por ahora sin dominio"];
export const CONTACTO = ["Correo", "Instagram", "Ambos"];
export const FECHAS = ["Locales y bares", "Festivales", "Regiones", "Extranjero", "Eventos privados"];

export const CAMPOS = {
  nombre: { req: true, max: 80 },
  ciudad: { req: true, max: 80 },
  anio: { req: true, anio: true },
  estilo: { req: true, max: 80 },
  frase: { req: true, max: 140 },
  bio: { max: 3000 },
  spotify: { req: true, url: true, max: 300 },
  lanzamientos: { max: 3000 },
  ytmusic: { url: true, max: 300 },
  otras: { url: true, max: 300 },
  videos: { max: 3000 },
  proximos: { max: 3000 },
  pasados: { max: 3000 },
  email_booking: { req: true, email: true },
  instagram: { max: 80 },
  tiktok: { max: 80 },
  youtube: { max: 160 },
  facebook: { max: 160 },
  gmail: { email: true },
  contacto_pref: { opciones: CONTACTO },
  paleta: { req: true, opciones: PALETAS },
  dominio_estado: { req: true, opciones: DOMINIO },
  dominio: { max: 80 },
  q_origen: { max: 3000 },
  q_nombre: { max: 1500 },
  q_letras: { max: 3000 },
  q_prensa: { max: 3000 },
  q_ahora: { max: 1500 },
  q_parecido: { max: 200 },
  q_dato: { max: 1500 },
  resp_nombre: { req: true, max: 80 },
  resp_whatsapp: { req: true, max: 30 },
  resp_email: { req: true, email: true },
  autorizacion: { req: true, opciones: ["Sí"] },
};

// Archivos por campo: mínimo, máximo y tipos aceptados.
const IMG = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif" };
export const ARCHIVOS = {
  logo: { min: 1, max: 1, tipos: { ...IMG, "image/svg+xml": "svg" } },
  portada: { min: 1, max: 1, tipos: IMG },
  galeria: { min: 3, max: 15, tipos: IMG },
  tecnico: { min: 0, max: 4, tipos: { ...IMG, "application/pdf": "pdf" } },
};
export const MAX_BYTES = 25 * 1024 * 1024;

export const ETIQUETAS = {
  nombre: "Nombre de la banda", ciudad: "Ciudad", anio: "Año de formación", estilo: "Estilo", frase: "La banda en una frase",
  bio: "Bio", spotify: "Spotify", lanzamientos: "Lanzamientos", ytmusic: "YouTube Music", otras: "Otras plataformas",
  videos: "Videos", proximos: "Próximas fechas", pasados: "Shows importantes", email_booking: "Correo de contrataciones",
  instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", facebook: "Facebook", gmail: "Correo de Google de la banda",
  contacto_pref: "Prefieren contacto por", paleta: "Paleta", dominio_estado: "¿Tienen dominio?", dominio: "Dominio",
  integrantes: "Integrantes", q_origen: "Cómo partió la banda", q_nombre: "Por qué se llaman así", q_letras: "De qué hablan sus letras",
  q_prensa: "Prensa", q_ahora: "Qué están preparando", q_fechas: "Fechas que buscan", q_parecido: "Bandas parecidas",
  q_dato: "Dato curioso", resp_nombre: "Quién llena", resp_whatsapp: "WhatsApp", resp_email: "Correo", autorizacion: "Autorización",
};
const et = k => ETIQUETAS[k] || k;

export function validar(datos) {
  const crudo = datos || {};
  const limpio = {};
  for (const [k, r] of Object.entries(CAMPOS)) {
    let v = crudo[k];
    v = v == null ? "" : String(v).trim();
    if (!v) { if (r.req) return { error: `Falta completar: ${et(k)}` }; limpio[k] = ""; continue; }
    if (r.max && v.length > r.max) return { error: `Texto demasiado largo en: ${et(k)}` };
    if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return { error: `El correo no es válido en: ${et(k)}` };
    if (r.url && !/^https?:\/\/\S+$/i.test(v)) return { error: `El link no es válido en: ${et(k)}` };
    if (r.anio) { const n = Number(v); if (!Number.isInteger(n) || n < 1950 || n > 2030) return { error: "El año de formación no es válido." }; v = n; }
    if (r.opciones && !r.opciones.includes(v)) return { error: `Opción no válida en: ${et(k)}` };
    limpio[k] = v;
  }
  // Integrantes: entre 1 y 12, cada uno con nombre e instrumento.
  const ints = Array.isArray(crudo.integrantes) ? crudo.integrantes : [];
  if (ints.length < 1) return { error: "Agrega al menos un integrante." };
  if (ints.length > 12) return { error: "Máximo 12 integrantes." };
  limpio.integrantes = [];
  for (const [i, x] of ints.entries()) {
    const n = String(x?.nombre || "").trim(), ins = String(x?.instrumento || "").trim(), inf = String(x?.influencias || "").trim();
    if (!n || !ins) return { error: `Falta el nombre o el instrumento del integrante ${i + 1}.` };
    if (n.length > 80 || ins.length > 60 || inf.length > 200) return { error: `Texto demasiado largo en el integrante ${i + 1}.` };
    limpio.integrantes.push({ nombre: n, instrumento: ins, influencias: inf });
  }
  const fechas = Array.isArray(crudo.q_fechas) ? crudo.q_fechas : [];
  if (fechas.some(f => !FECHAS.includes(f))) return { error: "Opción no válida en: Fechas que buscan" };
  limpio.q_fechas = [...new Set(fechas)];
  return { datos: limpio };
}
