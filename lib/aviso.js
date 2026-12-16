// Aviso por correo de cada pedido nuevo, con Resend.
// Secretos/variables en Cloudflare Pages:
//   RESEND_API_KEY  (obligatorio para enviar)
//   AVISO_DESTINO   (a quién llega; por defecto rodrigo@v-sense.cl)
//   AVISO_REMITENTE (por defecto el remitente de prueba de Resend, que solo puede enviar al dueño de la cuenta de Resend)
import { ETIQUETAS } from "./esquema.js";

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fila = (k, v) => `<tr><td style="padding:6px 10px;color:#666;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 10px;white-space:pre-wrap">${v}</td></tr>`;

export function armarAviso(p) {
  const d = p.datos;
  const asunto = `🎸 Nuevo pedido de web · ${d.nombre} (${d.ciudad})`;
  const filas = [];
  for (const [k, v] of Object.entries(d)) {
    if (v === "" || v == null || (Array.isArray(v) && !v.length)) continue;
    let val;
    if (k === "integrantes") val = v.map(x => `<b>${esc(x.nombre)}</b> · ${esc(x.instrumento)}${x.influencias ? ` · <i>${esc(x.influencias)}</i>` : ""}`).join("<br>");
    else if (Array.isArray(v)) val = esc(v.join(", "));
    else if (/email|gmail/.test(k)) val = `<a href="mailto:${esc(v)}">${esc(v)}</a>`;
    else if (/^https?:\/\//.test(String(v))) val = `<a href="${esc(v)}">${esc(v)}</a>`;
    else val = esc(v);
    filas.push(fila(ETIQUETAS[k] || k, val));
  }
  const cuenta = c => p.archivos.filter(a => a.campo === c).length;
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#1d1d1f;max-width:680px">
<h2 style="margin:0 0 6px">${esc(d.nombre)} · ${esc(d.estilo)}</h2>
<p style="margin:0 0 14px;color:#666">Recibido ${new Date(p.enviado).toLocaleString("es-CL", { timeZone: "America/Santiago" })} · ID ${esc(p.id)}</p>
<p style="background:#f4f1ea;padding:12px 14px;border-radius:10px;margin:0 0 14px">Archivos: logo ${cuenta("logo")}, portada ${cuenta("portada")}, galería ${cuenta("galeria")}, material técnico ${cuenta("tecnico")}.<br>Están en R2, bucket <b>webs-bandas-pedidos</b>, carpeta <b>pedidos/${esc(p.id)}/</b></p>
<table style="border-collapse:collapse;width:100%">${filas.join("")}</table>
<p style="color:#666;font-size:13px;margin-top:16px">Puedes responder este correo para escribirle directo a ${esc(d.resp_nombre)}.</p>
</div>`;
  return { asunto, html, responder: d.resp_email };
}

export async function enviarAviso(env, pedido) {
  if (!env.RESEND_API_KEY) return { ok: false, motivo: "sin RESEND_API_KEY" };
  const { asunto, html, responder } = armarAviso(pedido);
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.AVISO_REMITENTE || "Webs para bandas <onboarding@resend.dev>",
      to: [env.AVISO_DESTINO || "rodrigo@v-sense.cl"],
      reply_to: responder || undefined, subject: asunto, html,
    }),
  });
  return { ok: r.ok, estado: r.status, detalle: r.ok ? undefined : (await r.text()).slice(0, 300) };
}
