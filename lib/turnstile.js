// Verificación anti-bots con Cloudflare Turnstile.
// Si TURNSTILE_SECRET_KEY no está configurada, no se exige (para no romper los formularios mientras se activa).
export async function verificarTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET_KEY) return { ok: true, omitido: true };
  if (!token) return { ok: false, motivo: "sin_token" };
  const fd = new FormData();
  fd.append("secret", env.TURNSTILE_SECRET_KEY);
  fd.append("response", token);
  if (ip) fd.append("remoteip", ip);
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: fd });
    const j = await r.json();
    return { ok: !!j.success, motivo: (j["error-codes"] || []).join(",") };
  } catch {
    return { ok: false, motivo: "error_red" };
  }
}
