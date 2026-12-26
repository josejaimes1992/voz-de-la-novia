/* Cuentas: crear cuenta (queda esperando aprobación), entrar con Google y "¿Olvidaste tu contraseña?" con un código por correo.
   Sirve igual en la nube (shalom.vozdelanovia.com) y en el programa de Windows/Mac de cada iglesia.
   Los correos los envía vozdelanovia.com con Resend (RESEND_KEY). El programa de cada iglesia le pide a vozdelanovia.com que los envíe. */
import { randomBytes, randomInt, createHash } from "node:crypto";

type Ctx = {
  db: any; json: (d: unknown, s?: number) => Response; publicUser: (u: any) => any; ip: (req: Request) => string;
  church: () => string; desktop: boolean; source: string;
  webId: () => Promise<string>; mailOn: () => Promise<boolean>;
};
const EMAIL_RE = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i;
const cleanEmail = (v: unknown) => String(v ?? "").trim().toLowerCase().slice(0, 254);
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const RL = new Map<string, number[]>();
/* Límite de intentos: máximo n veces en la ventana (ms) */
function limited(key: string, n: number, win: number) {
  const now = Date.now(); const a = (RL.get(key) || []).filter(t => now - t < win);
  if (a.length >= n) { RL.set(key, a); return true; } a.push(now); RL.set(key, a); return false;
}
setInterval(() => { const now = Date.now(); for (const [k, a] of RL) if (!a.some(t => now - t < 3600_000)) RL.delete(k); for (const [k, c] of CODES) if (c.exp < now) CODES.delete(k); }, 600_000);
const CODES = new Map<string, { hash: string; exp: number; tries: number }>();

async function newSession(db: any, uid: number) {
  const token = randomBytes(32).toString("hex");
  await db`INSERT INTO sessions (token, user_id, created_at) VALUES (${token}, ${uid}, ${Date.now()})`; return token;
}
async function freeUsername(db: any, base: string) {
  let b = base.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9._-]/g, "").slice(0, 24); if (b.length < 2) b = "usuario";
  for (let i = 0; i < 200; i++) { const u = i ? `${b}${i + 1}` : b; const r = await db`SELECT id FROM users WHERE username = ${u}`; if (!r[0]) return u; }
  return b + randomBytes(3).toString("hex");
}
export async function userByEmail(db: any, email: string) {
  if (!EMAIL_RE.test(email)) return null; const r = await db`SELECT * FROM users WHERE lower(email) = ${email}`; return r[0] ?? null;
}
const shortName = (full: string, email: string) => ((full.split(/\s+/)[0] || email.split("@")[0]).toUpperCase().replace(/[^A-ZÁÉÍÓÚÑÜ0-9 ]/g, "").slice(0, 20) || "NUEVO");
async function createPending(db: any, full: string, email: string, password: string) {
  const username = await freeUsername(db, email.split("@")[0]); const now = Date.now();
  const [u] = await db`INSERT INTO users (username, name, full_name, role, pass_hash, created_at, updated_at, email) VALUES (${username}, ${shortName(full, email)}, ${full.slice(0, 80)}, ${"pending"}, ${await Bun.password.hash(password)}, ${now}, ${now}, ${email}) RETURNING *`;
  await db`INSERT INTO user_log (at, actor_id, actor_name, target_id, target_name, action, detail) VALUES (${now}, ${u.id}, ${u.name}, ${u.id}, ${u.name}, ${"register"}, ${JSON.stringify([{ field: "Correo", after: email }])}::jsonb)`;
  return u;
}

/* ---------- Correo ---------- */
const mailHtml = (code: string, church: string) => `<!doctype html><html><body style="margin:0;background:#f3f5f6;font-family:Arial,Helvetica,sans-serif;color:#1d2a2e">
<div style="max-width:480px;margin:0 auto;padding:28px 16px"><div style="background:#fff;border-radius:16px;padding:28px;text-align:center;border:1px solid #e3e8ea">
<img src="https://vozdelanovia.com/icon-192.png" width="64" height="64" alt="" style="border-radius:14px">
<h1 style="font-size:20px;margin:16px 0 6px">Tu código para cambiar la contraseña</h1>
<p style="margin:0 0 18px;color:#5b6b70">Voz de la Novia${church ? " · " + church.replace(/[<>&]/g, "") : ""}</p>
<div style="font-size:34px;letter-spacing:10px;font-weight:700;background:#f0f7f8;border-radius:12px;padding:14px 0;color:#0b6f78">${code}</div>
<p style="margin:18px 0 0;color:#5b6b70;font-size:14px">Escríbelo en la pantalla de Voz de la Novia. Vence en 15 minutos.<br>Si no lo pediste tú, ignora este correo: tu contraseña no cambia.</p>
</div><p style="text-align:center;color:#8a989c;font-size:12px;margin-top:14px">vozdelanovia.com</p></div></body></html>`;
async function resend(to: string, code: string, church: string) {
  const key = Bun.env.RESEND_KEY; if (!key) throw new Error("mail_off");
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: "Bearer " + key, "content-type": "application/json" }, signal: AbortSignal.timeout(15000),
    body: JSON.stringify({ from: Bun.env.MAIL_FROM || "Voz de la Novia <no-responder@vozdelanovia.com>", to: [to], subject: `${code} es tu código de Voz de la Novia`, html: mailHtml(code, church),
      text: `Tu código para cambiar la contraseña de Voz de la Novia es ${code}. Vence en 15 minutos. Si no lo pediste, ignora este correo.` }) });
  if (!r.ok) throw new Error("mail " + r.status + " " + (await r.text().catch(() => "")).slice(0, 200));
}
async function sendCode(C: Ctx, to: string, code: string) {
  if (!C.desktop) return resend(to, code, C.church());
  const r = await fetch(C.source + "/api/mail/codigo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ to, code, church: C.church() }), signal: AbortSignal.timeout(20000) });
  if (!r.ok) { const j: any = await r.json().catch(() => ({})); throw new Error(j.error || "mail " + r.status); }
}

/* ---------- Google desde la app del celular (o un navegador dentro de otra app) ----------
   Google no deja entrar dentro de una app. La app abre el navegador del teléfono (donde ya está la cuenta de Google)
   en /entrar-google?s=CLAVE; allí se elige la cuenta y la app, que pregunta cada segundo y medio con esa clave, entra sola. */
const PUENTE = new Map<string, { at: number; done?: any; err?: string }>();
function puenteClean() { const now = Date.now(); for (const [k, v] of PUENTE) if (now - v.at > 15 * 60_000) PUENTE.delete(k); }
const esc = (x: string) => String(x).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
function puentePage(clientId: string, state: string, church: string) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Entrar con Google · Voz de la Novia</title>
<style>body{margin:0;font:17px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0b0b0d;color:#f3efe6;display:flex;min-height:100vh;align-items:center;justify-content:center}
main{max-width:420px;padding:28px 22px;text-align:center}h1{font:700 26px Georgia,serif;color:#e8c35a;margin:0 0 6px}p{color:#cfc8b8;margin:10px 0}#g{display:flex;justify-content:center;margin:22px 0 10px}
.ok{font-size:54px;margin:8px 0}.btn{display:inline-block;margin-top:14px;padding:14px 22px;border-radius:999px;background:#e8c35a;color:#111;font-weight:700;text-decoration:none}.err{color:#ff8a80}</style></head>
<body><main id="m"><h1>Voz de la Novia</h1><p>${church ? esc(church) + " · " : ""}Elige tu cuenta de Google para entrar en la app.</p><div id="g"></div><p id="st" style="font-size:14px;color:#9a937f">Si no ves tu cuenta, toca el botón.</p></main>
<script src="https://accounts.google.com/gsi/client" async onload="go()"></script>
<script>const S=${JSON.stringify(state)};
function done(){ const back=/Android/i.test(navigator.userAgent)?'<a class="btn" href="intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=org.vozdelanovia.app;end">Volver a la app</a>':'';
  document.getElementById('m').innerHTML='<h1>Voz de la Novia</h1><div class="ok">✓</div><p><b>¡Listo!</b> Ya puedes volver a la app: entrará sola en unos segundos.</p>'+back+'<p style="font-size:14px;color:#9a937f">Puedes cerrar esta pestaña.</p>'; if(back) setTimeout(()=>{ location.href=document.querySelector('.btn').href; },700); }
async function cb(r){ const st=document.getElementById('st'); st.textContent='Entrando…'; st.className='';
  try{ const x=await fetch('/api/login/google',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({credential:r.credential,puente:S})}); const j=await x.json(); if(!x.ok) throw new Error(j.error||'No se pudo entrar.'); done(); }
  catch(e){ st.textContent=e.message||'No se pudo entrar.'; st.className='err'; } }
function go(){ google.accounts.id.initialize({client_id:${JSON.stringify(clientId)},callback:cb,auto_select:true,itp_support:true,use_fedcm_for_prompt:true});
  google.accounts.id.renderButton(document.getElementById('g'),{theme:'filled_black',size:'large',shape:'pill',text:'continue_with',locale:'es',width:300}); google.accounts.id.prompt(); }
</script></body></html>`;
}

/* ---------- Rutas ---------- */
export async function cuentasRoute(req: Request, p: string, C: Ctx): Promise<Response | null> {
  const J = C.json;
  if (p === "/api/auth/config") return J({ google: await C.webId().catch(() => ""), mail: await C.mailOn().catch(() => false), register: true, desktop: !!C.desktop, outside: !C.desktop && Bun.env.RAILWAY_PUBLIC_DOMAIN ? "https://" + Bun.env.RAILWAY_PUBLIC_DOMAIN : "" });

  /* Crear cuenta: queda "esperando aprobación" (solo puede ver) hasta que el administrador le dé permiso */
  if (p === "/api/register" && req.method === "POST") {
    if (limited("reg:" + C.ip(req), 6, 3600_000)) return J({ error: "too_many" }, 429);
    const b: any = await req.json().catch(() => ({})); const email = cleanEmail(b.email); const full = String(b.name ?? "").replace(/\s+/g, " ").trim();
    if (full.length < 2) return J({ error: "Escribe tu nombre." }, 400);
    if (!EMAIL_RE.test(email)) return J({ error: "Escribe un correo válido." }, 400);
    if (typeof b.password !== "string" || b.password.length < 6) return J({ error: "La contraseña debe tener al menos 6 caracteres." }, 400);
    if (await userByEmail(C.db, email)) return J({ error: "Ya existe una cuenta con ese correo. Ingresa o usa «¿Olvidaste tu contraseña?»." }, 409);
    const u = await createPending(C.db, full, email, b.password);
    return J({ token: await newSession(C.db, u.id), user: C.publicUser(u), created: true });
  }

  if (p === "/api/login/google/puente" && req.method === "POST") {
    if (limited("gp:" + C.ip(req), 30, 600_000)) return J({ error: "too_many" }, 429); puenteClean();
    const state = randomBytes(18).toString("base64url"); PUENTE.set(state, { at: Date.now() }); return J({ state, path: "/entrar-google?s=" + state });
  }
  if (p === "/api/login/google/puente" && req.method === "GET") {
    const st = new URL(req.url).searchParams.get("s") || ""; const v = PUENTE.get(st); if (!v) return J({ status: "expired" });
    if (v.done) { PUENTE.delete(st); return J({ status: "done", result: v.done }); } return J({ status: "wait" });
  }
  if (p === "/entrar-google" && req.method === "GET") {
    const u0 = new URL(req.url); const st = u0.searchParams.get("s") || "";
    /* La app abre esta página por la dirección de Railway (así se abre fuera de la app, en Chrome) y aquí se pasa a la dirección de la iglesia */
    const o = u0.searchParams.get("o") || ""; const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").toLowerCase();
    if (/\.up\.railway\.app$/.test(host) && /^https:\/\/([a-z0-9-]+\.)*vozdelanovia\.com$/i.test(o)) return new Response(null, { status: 302, headers: { location: o + "/entrar-google?s=" + encodeURIComponent(st), "cache-control": "no-store" } }); const id = await C.webId().catch(() => "");
    if (!id) return new Response("Entrar con Google no está activado.", { status: 400 });
    return new Response(puentePage(id, PUENTE.has(st) ? st : "", C.church() || ""), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "strict-origin-when-cross-origin" } });
  }

  /* Entrar con Google: si el correo ya tiene cuenta, entra; si no, se crea una que espera aprobación */
  if (p === "/api/login/google" && req.method === "POST") {
    if (limited("g:" + C.ip(req), 20, 600_000)) return J({ error: "too_many" }, 429);
    const b: any = await req.json().catch(() => ({})); const aud = await C.webId().catch(() => "");
    if (!aud || typeof b.credential !== "string") return J({ error: "google_off" }, 400);
    let t: any; try { const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(b.credential), { signal: AbortSignal.timeout(10000) }); t = await r.json(); if (!r.ok) throw 0; }
    catch { return J({ error: "No se pudo comprobar tu cuenta de Google. Revisa el internet." }, 400); }
    if (t.aud !== aud || String(t.email_verified) !== "true" || !t.email || Number(t.exp) * 1000 < Date.now()) return J({ error: "Google no confirmó tu cuenta." }, 403);
    const email = cleanEmail(t.email); let u = await userByEmail(C.db, email); let created = false;
    if (u && !u.active) return J({ error: "Tu cuenta está desactivada. Habla con el administrador." }, 403);
    if (!u) { u = await createPending(C.db, String(t.name || "").trim() || email.split("@")[0], email, randomBytes(24).toString("hex")); created = true;
      if (t.picture && /^https:\/\//.test(t.picture)) try { const im = await fetch(t.picture, { signal: AbortSignal.timeout(8000) }); const buf = Buffer.from(await im.arrayBuffer()); if (im.ok && buf.length < 250_000) { const ph = `data:${(im.headers.get("content-type") || "image/jpeg").split(";")[0]};base64,${buf.toString("base64")}`; if (/^data:image\/(jpeg|png|webp);/.test(ph)) { await C.db`UPDATE users SET photo = ${ph} WHERE id = ${u.id}`; u.photo = ph; } } } catch {} }
    const res = { token: await newSession(C.db, u.id), user: C.publicUser(u), created };
    /* Desde el navegador del teléfono para la app: el resultado lo recoge la app con su clave */
    if (typeof b.puente === "string" && b.puente) { const v = PUENTE.get(b.puente); if (!v) return J({ error: "Se acabó el tiempo. Vuelve a la app e inténtalo otra vez." }, 410); v.done = res; return J({ ok: true }); }
    return J(res);
  }

  /* ¿Olvidaste tu contraseña? → código de 6 números al correo */
  if (p === "/api/password/forgot" && req.method === "POST") {
    const b: any = await req.json().catch(() => ({})); const email = cleanEmail(b.email);
    if (!EMAIL_RE.test(email)) return J({ error: "Escribe un correo válido." }, 400);
    if (limited("fip:" + C.ip(req), 10, 3600_000) || limited("fem:" + email, 3, 900_000)) return J({ error: "Ya enviamos varios códigos. Espera unos minutos y revisa tu correo (también en spam)." }, 429);
    const u = await userByEmail(C.db, email);
    if (u && u.active) { const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      try { await sendCode(C, email, code); } catch (e: any) { console.error("correo", String(e?.message || e)); return J({ error: String(e?.message) === "mail_off" ? "El envío de correos aún no está activado. Pide al administrador que cambie tu contraseña." : "No se pudo enviar el correo. Revisa el internet e inténtalo otra vez." }, 503); }
      CODES.set(email, { hash: sha(code), exp: Date.now() + 15 * 60_000, tries: 0 }); }
    return J({ ok: true });   /* igual respuesta exista o no la cuenta */
  }
  if (p === "/api/password/reset" && req.method === "POST") {
    const b: any = await req.json().catch(() => ({})); const email = cleanEmail(b.email); const code = String(b.code ?? "").replace(/\D/g, "");
    const c = CODES.get(email);
    if (!c || c.exp < Date.now() || c.tries >= 5) { CODES.delete(email); return J({ error: "El código venció. Pide uno nuevo." }, 400); }
    if (sha(code) !== c.hash) { c.tries++; return J({ error: "El código no es correcto." }, 400); }
    if (typeof b.password !== "string" || b.password.length < 6) return J({ error: "La contraseña debe tener al menos 6 caracteres." }, 400);
    const u = await userByEmail(C.db, email); if (!u || !u.active) return J({ error: "No se encontró la cuenta." }, 404);
    CODES.delete(email); const now = Date.now();
    await C.db`UPDATE users SET pass_hash = ${await Bun.password.hash(b.password)}, updated_at = ${now} WHERE id = ${u.id}`;
    await C.db`DELETE FROM sessions WHERE user_id = ${u.id}`;
    await C.db`INSERT INTO user_log (at, actor_id, actor_name, target_id, target_name, action, detail) VALUES (${now}, ${u.id}, ${u.name}, ${u.id}, ${u.name}, ${"password"}, ${JSON.stringify([{ field: "Contraseña", after: "recuperada con código por correo" }])}::jsonb)`;
    return J({ token: await newSession(C.db, u.id), user: C.publicUser(u) });
  }

  /* Solo vozdelanovia.com: envía el código que pidió el programa de una iglesia (plantilla fija, con límites) */
  if (p === "/api/mail/codigo" && req.method === "POST" && !C.desktop) {
    const b: any = await req.json().catch(() => ({})); const to = cleanEmail(b.to); const code = String(b.code ?? "");
    if (!EMAIL_RE.test(to) || !/^\d{6}$/.test(code)) return J({ error: "bad" }, 400);
    if (limited("rip:" + C.ip(req), 8, 3600_000) || limited("rto:" + to, 4, 3600_000)) return J({ error: "Ya enviamos varios códigos. Espera unos minutos." }, 429);
    try { await resend(to, code, String(b.church ?? "").slice(0, 80)); return J({ ok: true }); } catch (e: any) { return J({ error: String(e?.message) === "mail_off" ? "mail_off" : "No se pudo enviar el correo." }, 503); }
  }
  return null;
}
export { EMAIL_RE, cleanEmail };

/* Programa de la PC: entrar con Google por el navegador (el botón de Google no funciona dentro de la ventana del programa) */
export async function loginWithEmail(db: any, publicUser: (u: any) => any, emailRaw: string, name: string) {
  const email = cleanEmail(emailRaw); if (!email) throw new Error("Google no dio el correo de la cuenta.");
  let u = await userByEmail(db, email); let created = false;
  if (u && !u.active) throw new Error("Tu cuenta está desactivada. Habla con el administrador.");
  if (!u) { u = await createPending(db, String(name || "").trim() || email.split("@")[0], email, randomBytes(24).toString("hex")); created = true; }
  return { token: await newSession(db, u.id), user: publicUser(u), created };
}
