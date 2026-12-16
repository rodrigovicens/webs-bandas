import { ARCHIVOS } from "../../../../lib/esquema.js";
import { enviarAviso } from "../../../../lib/aviso.js";

const json = (o, s = 200) => Response.json(o, { status: s });
const NOMBRES = { logo: "el logo", portada: "la foto de portada", galeria: "la galería", tecnico: "el material técnico" };

export async function onRequestPost({ request, env, params, waitUntil }) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "Solicitud inválida." }, 400); }
  const { token } = body || {};
  if (!/^[\w-]+$/.test(params.id)) return json({ error: "Solicitud inválida." }, 400);
  const base = `pedidos/${params.id}`;
  const obj = await env.PEDIDOS.get(`${base}/_estado.json`);
  if (!obj) return json({ error: "El pedido no existe o ya se envió." }, 404);
  const estado = await obj.json();
  if (estado.token !== token) return json({ error: "No autorizado." }, 403);
  for (const [campo, r] of Object.entries(ARCHIVOS)) {
    const n = estado.archivos.filter(a => a.campo === campo).length;
    if (n < r.min) return json({ error: `Falta subir ${NOMBRES[campo]} (mínimo ${r.min}).` }, 400);
  }
  const pedido = {
    id: estado.id, estado: "nuevo", enviado: new Date().toISOString(), datos: estado.datos,
    archivos: estado.archivos.map(a => ({ campo: a.campo, clave: a.clave, nombre_original: a.original, bytes: a.bytes })),
  };
  await env.PEDIDOS.put(`${base}/pedido.json`, JSON.stringify(pedido, null, 2), { httpMetadata: { contentType: "application/json" } });
  await env.PEDIDOS.delete(`${base}/_estado.json`);
  // Aviso por correo en segundo plano: si falla, el pedido ya quedó guardado igual.
  waitUntil(enviarAviso(env, pedido).then(async r => {
    if (!r.ok) await env.PEDIDOS.put(`${base}/_aviso_error.json`, JSON.stringify({ ...r, fecha: new Date().toISOString() }));
  }).catch(() => {}));
  return json({ ok: true, id: estado.id });
}
