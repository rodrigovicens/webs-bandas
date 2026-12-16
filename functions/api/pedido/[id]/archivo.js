import { ARCHIVOS, MAX_BYTES } from "../../../../lib/esquema.js";

const json = (o, s = 200) => Response.json(o, { status: s });

export async function onRequestPut({ request, env, params }) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  const campo = url.searchParams.get("campo");
  const regla = ARCHIVOS[campo];
  if (!regla || !/^[\w-]+$/.test(params.id)) return json({ error: "Solicitud inválida." }, 400);
  const base = `pedidos/${params.id}`;
  const obj = await env.PEDIDOS.get(`${base}/_estado.json`);
  if (!obj) return json({ error: "El pedido no existe o ya se envió." }, 404);
  const estado = await obj.json();
  if (estado.token !== token) return json({ error: "No autorizado." }, 403);
  const ct = (request.headers.get("content-type") || "").split(";")[0].toLowerCase();
  const ext = regla.tipos[ct];
  if (!ext) return json({ error: "Formato de archivo no aceptado." }, 415);
  if (Number(request.headers.get("content-length") || 0) > MAX_BYTES) return json({ error: "El archivo pesa más de 25 MB." }, 413);
  const ya = estado.archivos.filter(a => a.campo === campo).length;
  if (ya >= regla.max) return json({ error: "Ya se subió el máximo de archivos para esta sección." }, 409);
  const n = String(ya + 1).padStart(2, "0");
  const clave = `${base}/${campo}/${n}.${ext}`;
  const original = (url.searchParams.get("nombre") || "").slice(0, 120);
  const puesto = await env.PEDIDOS.put(clave, request.body, { httpMetadata: { contentType: ct }, customMetadata: { original } });
  if (puesto.size > MAX_BYTES) { await env.PEDIDOS.delete(clave); return json({ error: "El archivo pesa más de 25 MB." }, 413); }
  // Se relee el estado justo antes de guardar para no perder archivos subidos en paralelo.
  const fresco = await (await env.PEDIDOS.get(`${base}/_estado.json`)).json();
  fresco.archivos.push({ campo, clave, original, bytes: puesto.size, tipo: ct });
  await env.PEDIDOS.put(`${base}/_estado.json`, JSON.stringify(fresco), { httpMetadata: { contentType: "application/json" } });
  return json({ ok: true });
}
