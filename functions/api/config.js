// Configuración pública para los formularios (la clave de sitio de Turnstile es pública por diseño).
export function onRequestGet({ env }) {
  return Response.json(
    { turnstile: env.TURNSTILE_SITE_KEY || null },
    { headers: { "cache-control": "public, max-age=300" } }
  );
}
