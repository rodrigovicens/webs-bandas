import { validar } from "../../../lib/esquema.js";
import { verificarTurnstile } from "../../../lib/turnstile.js";

const json = (o, s = 200) => Response.json(o, { status: s });
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, "0")).join("");

function nuevoId(nombre) {
  const d = new Date(Date.now() - 3 * 3600e3); // hora de Chile aprox., solo para ordenar
  const f = d.toISOString().slice(0, 16).replace("T", "_").replace(":", "");
  const slug = String(nombre).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "banda";
  return `${f}_${slug}_${hex(3)}`;
}

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "Solicitud inválida." }, 400); }
  const { datos, sitio_web, turnstile } = body || {};
  if (sitio_web) return json({ id: "ok", token: "ok" }); // campo trampa: bots
  const humano = await verificarTurnstile(env, turnstile, request.headers.get("CF-Connecting-IP"));
  if (!humano.ok) return json({ error: "No pudimos verificar que eres una persona. Recarga la página e intenta de nuevo.", turnstile: true }, 403);
  const v = validar(datos);
  if (v.error) return json({ error: v.error }, 400);
  const id = nuevoId(v.datos.nombre);
  const token = hex(16);
  const estado = { id, token, datos: v.datos, archivos: [], iniciado: new Date().toISOString(), pais: request.cf?.country || null };
  await env.PEDIDOS.put(`pedidos/${id}/_estado.json`, JSON.stringify(estado), { httpMetadata: { contentType: "application/json" } });
  return json({ id, token });
}
