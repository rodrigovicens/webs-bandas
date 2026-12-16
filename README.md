# Webs para bandas · V-Sense

Landing y formulario para pedir una página web de banda. Sitio estático + Cloudflare Pages Functions.

## Cómo funciona el formulario
1. `POST /api/pedido/iniciar` valida los datos (`lib/esquema.js`) y crea el pedido en R2.
2. `PUT /api/pedido/<id>/archivo?campo=logo|portada|galeria|tecnico` sube cada archivo.
3. `POST /api/pedido/<id>/finalizar` revisa los mínimos, guarda `pedidos/<id>/pedido.json` y manda el aviso por correo.

Si `/api/config` no responde (por ejemplo, en la vista previa de Claude), la página queda en modo demostración y no envía nada.

## Configuración en Cloudflare Pages
- Bucket R2 `webs-bandas-pedidos`, enlazado con el nombre **PEDIDOS** (Settings → Bindings → R2 bucket).
- Variables y secretos (Settings → Variables and secrets):
  - `RESEND_API_KEY` (secreto): para el aviso por correo. Sin ella, los pedidos se guardan igual pero no llega aviso.
  - `AVISO_DESTINO` (opcional): a quién llega el aviso. Por defecto rodrigo@v-sense.cl.
  - `AVISO_REMITENTE` (opcional): por defecto `avisos@avisos.v-sense.cl` (dominio verificado en Resend; DNS en DirectAdmin de v-sense.cl).
  - `TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY` (opcional): anti-bots.

## Probar en local
`npx wrangler pages dev` y abrir http://localhost:8788
