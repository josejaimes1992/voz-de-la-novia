/* Voz de la Novia — Registro central de iglesias (solo en la nube, vozdelanovia.com).
   Las canciones y programas siguen guardados en cada iglesia; aquí solo se anota: nombre, ciudad y país, tipo,
   correo del administrador, cantidad de usuarios/canciones/programas, versión y última vez usada, y los correos de sus miembros
   (para que cada hermano vea «Mis iglesias»). */
import { randomBytes } from "node:crypto";

type Ctx = { db: any; ip: (req: Request) => string; webId: () => Promise<string> | string; church: () => string; version: string };
let ready = false;
async function init(db: any) {
  if (ready) return; ready = true;
  await db`CREATE TABLE IF NOT EXISTS reg_iglesias (id text PRIMARY KEY, secret text NOT NULL, nombre text, lugar text, tipo text, admin_email text,
    version text, n_users int DEFAULT 0, n_songs int DEFAULT 0, n_programs int DEFAULT 0, abrir text, created_at bigint, last_seen bigint)`;
  await db`CREATE TABLE IF NOT EXISTS reg_miembros (email text NOT NULL, iglesia text NOT NULL, nombre text, rol text, updated_at bigint, PRIMARY KEY (email, iglesia))`;
  await db`ALTER TABLE reg_miembros ADD COLUMN IF NOT EXISTS origen text`;
  /* Copia en la nube de las alabanzas y programas de una iglesia que invitó hermanos (para entrar desde cualquier lugar) */
  await db`CREATE TABLE IF NOT EXISTS reg_datos (iglesia text PRIMARY KEY, data text NOT NULL, rev text, by_ text, updated_at bigint)`;
  await db`CREATE TABLE IF NOT EXISTS reg_invites (code text PRIMARY KEY, iglesia text NOT NULL, created_at bigint, activo boolean DEFAULT true)`;
}
const WRITE = new Set(["admin", "moderator", "editor"]), READ = new Set(["admin", "moderator", "editor", "lector", "pending"]);
/* La iglesia (programa de la PC) se identifica con su id y su clave secreta */
async function churchAuth(req: Request, db: any) {
  const id = str(req.headers.get("x-vdn-iglesia"), 60), secret = str(req.headers.get("x-vdn-clave"), 80); if (!id || !secret) return "";
  const [r] = await db`SELECT secret FROM reg_iglesias WHERE id = ${id}`; return r && r.secret === secret ? id : "";
}
async function memberRole(db: any, email: string, id: string) { const [m] = await db`SELECT rol FROM reg_miembros WHERE email = ${email} AND iglesia = ${id}`; return String(m?.rol || ""); }
const J = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const str = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
const mail = (v: unknown) => { const e = str(v, 120).toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : ""; };
const RL = new Map<string, number[]>();
function limited(ip: string, max: number) { const now = Date.now(); const a = (RL.get(ip) || []).filter(t => now - t < 3600_000); if (a.length >= max) return true; a.push(now); RL.set(ip, a); return false; }

/* Correo verificado por Google: acepta un ID token (botón de Google) o un access token con permiso de correo */
async function googleEmail(req: Request, webId: string) {
  const h = req.headers.get("authorization") || ""; const m = h.match(/^Google\s+(.+)$/i); if (!m) return "";
  const t = m[1].trim();
  for (const q of t.split(".").length === 3 ? ["id_token", "access_token"] : ["access_token", "id_token"]) {
    try { const r = await fetch(`${Bun.env.VDN_TOKENINFO || "https://oauth2.googleapis.com/tokeninfo"}?${q}=${encodeURIComponent(t)}`, { signal: AbortSignal.timeout(8000) }); if (!r.ok) continue;
      const j: any = await r.json(); const aud = j.aud || j.azp || j.issued_to; if (webId && aud !== webId && j.azp !== webId) continue;
      if (j.email && (j.email_verified === true || j.email_verified === "true" || q === "access_token")) return String(j.email).toLowerCase(); } catch {}
  }
  return "";
}
function owners() { return String(Bun.env.REG_OWNERS || "").toLowerCase().split(/[,\s]+/).filter(Boolean); }

export async function registroRoute(req: Request, p: string, C: Ctx): Promise<Response | null> {
  if (!p.startsWith("/api/reg/")) return null;
  await init(C.db);
  /* Cada iglesia avisa que existe y cómo va (al crearse y cada cierto tiempo) */
  if (p === "/api/reg/ping" && req.method === "POST") {
    if (limited("p" + C.ip(req), 120)) return J({ error: "limite" }, 429);
    const b: any = await req.json().catch(() => null); if (!b) return J({ error: "bad" }, 400);
    const id = str(b.id, 60), secret = str(b.secret, 80); if (!/^[a-z]{2,6}_[A-Za-z0-9_-]{8,40}$/.test(id) || secret.length < 16) return J({ error: "bad" }, 400);
    const tipo = ["pc", "drive"].includes(b.tipo) ? b.tipo : "pc"; const now = Date.now();
    const [row] = await C.db`SELECT secret FROM reg_iglesias WHERE id = ${id}`;
    if (row && row.secret !== secret) return J({ error: "forbidden" }, 403);
    const num = (x: unknown, mx: number) => x == null || x === "" ? null : Math.max(0, Math.min(mx, Number(x) || 0));
    const v = { nombre: str(b.nombre, 80) || "Iglesia", lugar: str(b.lugar, 80) || null, admin: mail(b.admin_email) || null, version: b.version == null ? null : str(b.version, 20),
      nu: num(b.users, 100000), ns: num(b.songs, 1e6), np: num(b.programs, 1e6), abrir: str(b.abrir, 200) || null };
    if (!row) await C.db`INSERT INTO reg_iglesias (id, secret, nombre, lugar, tipo, admin_email, version, n_users, n_songs, n_programs, abrir, created_at, last_seen)
      VALUES (${id}, ${secret}, ${v.nombre}, ${v.lugar}, ${tipo}, ${v.admin}, ${v.version}, ${v.nu ?? 0}, ${v.ns ?? 0}, ${v.np ?? 0}, ${v.abrir}, ${now}, ${now})`;
    else await C.db`UPDATE reg_iglesias SET nombre = ${v.nombre}, lugar = COALESCE(${v.lugar}, lugar), admin_email = COALESCE(${v.admin}, admin_email), version = COALESCE(${v.version}, version),
      n_users = COALESCE(${v.nu}, n_users), n_songs = COALESCE(${v.ns}, n_songs), n_programs = COALESCE(${v.np}, n_programs), abrir = COALESCE(${v.abrir}, abrir), last_seen = ${now} WHERE id = ${id}`;
    if (Array.isArray(b.miembros)) {
      const L = b.miembros.slice(0, 2000).map((m: any) => ({ email: mail(m?.email), nombre: str(m?.nombre, 60), rol: str(m?.rol, 20) })).filter((m: any) => m.email);
      if (!b.agregar) await C.db`DELETE FROM reg_miembros WHERE iglesia = ${id} AND COALESCE(origen, 'pc') = 'pc'`;
      for (const m of L) await C.db`INSERT INTO reg_miembros (email, iglesia, nombre, rol, updated_at, origen) VALUES (${m.email}, ${id}, ${m.nombre}, ${m.rol}, ${now}, ${b.agregar ? "remoto" : "pc"})
        ON CONFLICT (email, iglesia) DO UPDATE SET nombre = EXCLUDED.nombre, rol = EXCLUDED.rol, updated_at = EXCLUDED.updated_at, origen = ${b.agregar ? "remoto" : "pc"}`;
    }
    return J({ ok: true });
  }
  /* «Mis iglesias»: las iglesias donde está el correo con que se entró con Google */
  if (p === "/api/reg/mis" && req.method === "GET") {
    if (limited("m" + C.ip(req), 200)) return J({ error: "limite" }, 429);
    const email = await googleEmail(req, String(await C.webId())); if (!email) return J({ error: "auth" }, 401);
    const rows = await C.db`SELECT i.id, i.nombre, i.lugar, i.tipo, i.abrir, m.rol, (SELECT count(*) FROM reg_datos d WHERE d.iglesia = i.id) AS nube FROM reg_miembros m JOIN reg_iglesias i ON i.id = m.iglesia WHERE m.email = ${email} AND COALESCE(m.rol, '') <> 'bloqueado' ORDER BY i.last_seen DESC`;
    const out = rows.map((r: any) => ({ id: r.id, nombre: r.nombre, lugar: r.lugar || "", tipo: r.tipo, rol: r.rol || "", abrir: r.abrir || "", nube: Number(r.nube) > 0 }));
    try { const u = await C.db`SELECT role FROM users WHERE lower(email) = ${email} AND active = true LIMIT 1`; if (u[0]) out.unshift({ id: "nube_shalom", nombre: C.church(), lugar: "", tipo: "nube", rol: u[0].role, abrir: "https://shalom.vozdelanovia.com" }); } catch {}
    return J({ email, iglesias: out });
  }
  /* Panel del creador: todas las iglesias (solo los correos en REG_OWNERS) */
  if (p === "/api/reg/panel" && req.method === "GET") {
    const email = await googleEmail(req, String(await C.webId())); if (!email) return J({ error: "auth" }, 401);
    if (!owners().includes(email)) return J({ error: "forbidden" }, 403);
    const rows = await C.db`SELECT id, nombre, lugar, tipo, admin_email, version, n_users, n_songs, n_programs, created_at, last_seen FROM reg_iglesias ORDER BY last_seen DESC`;
    let nube: any = null;
    try { const [u] = await C.db`SELECT count(*)::int AS n FROM users WHERE active = true`; const [s] = await C.db`SELECT count(*)::int AS n FROM docs WHERE col = 'songs'`; const [pr] = await C.db`SELECT count(*)::int AS n FROM docs WHERE col = 'programs'`;
      const [a] = await C.db`SELECT email FROM users WHERE role = 'admin' AND email IS NOT NULL AND email <> '' ORDER BY id LIMIT 1`;
      nube = { id: "nube_shalom", nombre: C.church(), lugar: "", tipo: "nube", admin_email: a?.email || "", version: C.version, n_users: u.n, n_songs: s.n, n_programs: pr.n, created_at: null, last_seen: Date.now() }; } catch {}
    const L = rows.map((r: any) => ({ ...r, created_at: Number(r.created_at) || null, last_seen: Number(r.last_seen) || null }));
    return J({ iglesias: nube ? [nube, ...L] : L });
  }
  /* ---- Compartir la iglesia por internet: copia en la nube, invitaciones y miembros ---- */
  if (p === "/api/reg/datos") {
    const id = await churchAuth(req, C.db); if (!id) return J({ error: "forbidden" }, 403);
    if (req.method === "GET") { const [d] = await C.db`SELECT data, rev, by_ FROM reg_datos WHERE iglesia = ${id}`; return d ? J({ data: d.data, rev: d.rev, by: d.by_ }) : J({ error: "none" }, 404); }
    if (req.method === "POST") { const t = await req.text(); if (t.length > 12_000_000) return J({ error: "too_large" }, 413); let j: any; try { j = JSON.parse(t); } catch { return J({ error: "bad" }, 400); }
      if (j?.app !== "vdn-datos") return J({ error: "bad" }, 400);
      await C.db`INSERT INTO reg_datos (iglesia, data, rev, by_, updated_at) VALUES (${id}, ${t}, ${str(j.rev, 60)}, ${j.by === "web" ? "web" : "pc"}, ${Date.now()}) ON CONFLICT (iglesia) DO UPDATE SET data = EXCLUDED.data, rev = EXCLUDED.rev, by_ = EXCLUDED.by_, updated_at = EXCLUDED.updated_at`;
      return J({ ok: true }); }
  }
  if (p === "/api/reg/invite" && req.method === "POST") {
    const id = await churchAuth(req, C.db); if (!id) return J({ error: "forbidden" }, 403);
    const b: any = await req.json().catch(() => ({}));
    if (b?.nuevo) await C.db`UPDATE reg_invites SET activo = false WHERE iglesia = ${id}`;
    let [r] = await C.db`SELECT code FROM reg_invites WHERE iglesia = ${id} AND activo = true ORDER BY created_at DESC LIMIT 1`;
    if (!r) { const code = randomBytes(6).toString("base64url"); await C.db`INSERT INTO reg_invites (code, iglesia, created_at, activo) VALUES (${code}, ${id}, ${Date.now()}, true)`; r = { code }; }
    return J({ code: r.code, url: "https://vozdelanovia.com/unirme/" + r.code });
  }
  if (p === "/api/reg/miembros") {
    const id = await churchAuth(req, C.db); if (!id) return J({ error: "forbidden" }, 403);
    if (req.method === "POST") { const b: any = await req.json().catch(() => ({})); const email = mail(b?.email); if (!email) return J({ error: "bad" }, 400);
      if (b.rol === "quitar") await C.db`DELETE FROM reg_miembros WHERE iglesia = ${id} AND email = ${email} AND origen = 'remoto'`;
      else if (["editor", "lector", "bloqueado"].includes(b.rol)) await C.db`UPDATE reg_miembros SET rol = ${b.rol}, updated_at = ${Date.now()} WHERE iglesia = ${id} AND email = ${email} AND origen = 'remoto'`;
      else return J({ error: "bad" }, 400); }
    const rows = await C.db`SELECT email, nombre, rol, updated_at FROM reg_miembros WHERE iglesia = ${id} AND origen = 'remoto' ORDER BY updated_at DESC`;
    return J({ miembros: rows.map((r: any) => ({ email: r.email, nombre: r.nombre || "", rol: r.rol, at: Number(r.updated_at) || 0 })) });
  }
  if (p === "/api/reg/invite-info" && req.method === "GET") {
    const code = str(new URL(req.url).searchParams.get("code"), 20);
    const [r] = await C.db`SELECT i.nombre, i.lugar FROM reg_invites v JOIN reg_iglesias i ON i.id = v.iglesia WHERE v.code = ${code} AND v.activo = true`;
    return r ? J({ nombre: r.nombre, lugar: r.lugar || "" }) : J({ error: "none" }, 404);
  }
  if (p === "/api/reg/join" && req.method === "POST") {
    if (limited("j" + C.ip(req), 30)) return J({ error: "limite" }, 429);
    const email = await googleEmail(req, String(await C.webId())); if (!email) return J({ error: "auth" }, 401);
    const b: any = await req.json().catch(() => ({})); const code = str(b?.code, 20);
    const [v] = await C.db`SELECT iglesia FROM reg_invites WHERE code = ${code} AND activo = true`; if (!v) return J({ error: "none" }, 404);
    const cur = await memberRole(C.db, email, v.iglesia);
    if (cur === "bloqueado") return J({ estado: "bloqueado", email });
    /* Con el enlace se entra al instante para VER; el administrador decide quién edita y puede quitar o bloquear */
    if (!cur) await C.db`INSERT INTO reg_miembros (email, iglesia, nombre, rol, updated_at, origen) VALUES (${email}, ${v.iglesia}, ${str(b?.nombre, 60)}, ${"lector"}, ${Date.now()}, ${"remoto"})`;
    else if (cur === "pending") await C.db`UPDATE reg_miembros SET rol = 'lector' WHERE email = ${email} AND iglesia = ${v.iglesia}`;
    return J({ estado: "activo", email });
  }
  const ig = p.match(/^\/api\/reg\/ig\/([a-z]{2,6}_[A-Za-z0-9_-]{8,40})\/datos$/);
  if (ig) {
    const email = await googleEmail(req, String(await C.webId())); if (!email) return J({ error: "auth" }, 401);
    const rol = await memberRole(C.db, email, ig[1]); if (!READ.has(rol)) return J({ error: rol === "pending" ? "pendiente" : "forbidden" }, 403);
    if (req.method === "GET") { const [d] = await C.db`SELECT data, rev FROM reg_datos WHERE iglesia = ${ig[1]}`; if (!d) return J({ error: "none" }, 404); const [i] = await C.db`SELECT nombre FROM reg_iglesias WHERE id = ${ig[1]}`; return J({ data: d.data, rev: d.rev, rol, nombre: i?.nombre || "" }); }
    if (req.method === "PUT") { if (!WRITE.has(rol)) return J({ error: "forbidden" }, 403); const t = await req.text(); if (t.length > 12_000_000) return J({ error: "too_large" }, 413);
      let j: any; try { j = JSON.parse(t); } catch { return J({ error: "bad" }, 400); } if (j?.app !== "vdn-datos") return J({ error: "bad" }, 400);
      j.by = "web"; j.at = Date.now(); const txt = JSON.stringify(j);
      await C.db`UPDATE reg_datos SET data = ${txt}, rev = ${str(j.rev, 60)}, by_ = ${"web"}, updated_at = ${Date.now()} WHERE iglesia = ${ig[1]}`; return J({ ok: true }); }
  }
  return J({ error: "not_found" }, 404);
}
export function newRegId(prefix: string) { return prefix + "_" + randomBytes(12).toString("base64url"); }
export function newRegSecret() { return randomBytes(24).toString("base64url"); }
