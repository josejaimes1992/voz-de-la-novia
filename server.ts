// Voz de la Novia — servidor (Bun + Postgres)
import { EN, i18nInit, i18nOut } from "./i18n.ts";
import { seedEnglishSermons, englishList, fetchEnglish } from "./sermons-en.ts";
import { musicaiChords, musicaiOn } from "./musicai.ts";
import { fadrChords, fadrOn, fadrStemUrl, fadrRescan } from "./fadr.ts";
const chordsOn = () => fadrOn() || musicaiOn();
import { fineChords } from "./acordes-finos.ts";
import { bibleDeep } from "./biblia-deep.ts";
import { easyWorshipSongs } from "./easyworship.ts";
import { autoSync } from "./audiosync.ts";
import { ayudaRoute, ortoRoute, geminiJSON } from "./ayuda.ts";
import { registroRoute } from "./registro.ts";
import { makeDb, appPath, tool } from "./db.ts";
import { cuentasRoute, userByEmail, EMAIL_RE, cleanEmail } from "./cuentas.ts";
import { librosRoute, initLibros } from "./libros.ts";
import { mediosRoute, initMedios, medioExists, fixInterrupted, mediosList, limpiarTemporales } from "./medios.ts";
import { parseSermon, pdfText, sermonList, sermonSearch, sermonDeep, sermonWarm, sermonMatch, resetIndex, syncSermonMeta, metaFor, metaByTitle, sermonMeta, badTitle, sermonEpoch, sermonsAll } from "./sermones.ts";
import { buildRefs, type RefIndex } from "./refs.ts";
import { randomBytes, createDecipheriv } from "node:crypto";
import { mkdirSync, existsSync, unlinkSync, statSync, renameSync } from "node:fs";

const db = makeDb();
await db`CREATE TABLE IF NOT EXISTS docs (
  col text NOT NULL, id text NOT NULL, data jsonb NOT NULL, updated_at bigint NOT NULL,
  PRIMARY KEY (col, id))`;
await db`CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY, username text UNIQUE NOT NULL, name text NOT NULL, role text NOT NULL,
  pass_hash text NOT NULL, active boolean NOT NULL DEFAULT true, created_at bigint NOT NULL)`;
await db`CREATE TABLE IF NOT EXISTS sessions (
  token text PRIMARY KEY, user_id int NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at bigint NOT NULL)`;
await db`CREATE TABLE IF NOT EXISTS changes (
  id bigserial PRIMARY KEY, at bigint NOT NULL, user_id int, username text NOT NULL, action text NOT NULL,
  col text NOT NULL, doc_id text NOT NULL, title text, before jsonb, after jsonb, seen boolean NOT NULL DEFAULT false)`;
await db`ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name text NOT NULL DEFAULT ''`;
await db`ALTER TABLE users ADD COLUMN IF NOT EXISTS photo text`;
await db`ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at bigint`;
await db`ALTER TABLE users ADD COLUMN IF NOT EXISTS email text`;
await db`CREATE TABLE IF NOT EXISTS user_log (
  id bigserial PRIMARY KEY, at bigint NOT NULL, actor_id int, actor_name text NOT NULL, target_id int, target_name text NOT NULL,
  action text NOT NULL, detail jsonb NOT NULL DEFAULT '[]'::jsonb)`;
await db`CREATE INDEX IF NOT EXISTS changes_doc ON changes (col, doc_id, at DESC)`;

const SEED: [string, string, Record<string, unknown>][] = [["songs", "ej-santo", {"author": "Reginald Heber · trad. Juan B. Cabrera", "body": "# Estrofa 1\n[D]¡Santo! ¡[Bm]Santo! ¡[G]Santo! [D]Señor omni[A]potente,\n[D]siempre el [Bm]labio [E]mío loo[A]res te da[E]rá[A].\n[D]¡Santo! ¡[Bm]Santo! ¡[G]Santo! te a[D]doro [A]reverente,\n[G]Dios en tres [D]per[Bm]sonas, [D]ben[A]dita Trini[D]dad.\n\n# Estrofa 2\n[D]¡Santo! ¡[Bm]Santo! ¡[G]Santo! en [D]numeroso [A]coro,\n[D]santos esco[Bm]gidos te a[E]doran sin ce[A]sar,\n[D]de alegría [Bm]llenos, y [G]sus co[D]ronas de [A]oro\n[G]rinden ante el [D]tro[Bm]no y el [D]cris[A]talino [D]mar.", "category": "Himno", "ejemplo": true, "key": "D", "notes": "Ejemplo de dominio público. Edítalo o bórralo cuando quieras.", "title": "Santo, Santo, Santo", "updatedAt": 1790866763569}], ["songs", "ej-castillo", {"author": "Martín Lutero · trad. Juan B. Cabrera", "body": "# Estrofa 1\n[C]Castillo fuerte es [G]nuestro [C]Dios,\nde[F]fensa y [G]buen es[C]cudo;\ncon su po[G]der nos [C]libra[F]rá\nen [C]este [G]trance a[C]gudo.\nCon [Am]furia y con a[G]fán\na[C]cósa[F]nos Sa[C]tán;\npor [Am]armas deja [G]ver\nas[C]tucia y [F]gran po[G]der;\n[F]cual él no [C]hay en la [G]tie[C]rra.", "category": "Himno", "ejemplo": true, "key": "C", "notes": "", "title": "Castillo fuerte es nuestro Dios", "updatedAt": 1790866763569}], ["songs", "ej-cristo", {"author": "Anna B. Warner · trad. tradicional", "body": "# Intro\n[G] [C] [D] [G]\n\n# Estrofa\n[G]Cristo me ama, [C]bien lo [G]sé,\nsu pa[G]labra [D]me hace [G]ver,\nque los [G]niños [C]son de A[G]quel,\nquien es [G]nuestro a[D]migo [G]fiel.\n\n# Coro\n[G]Cristo me ama, [C]Cristo me [G]ama,\n[G]Cristo me ama, [D]la Biblia dice a[G]sí.", "category": "Infantil", "ejemplo": true, "key": "G", "notes": "Repetir el coro al final.", "title": "Cristo me ama", "updatedAt": 1790866763569}], ["programs", "ej-prog", {"date": "2026-10-01", "ejemplo": true, "items": [{"key": "G", "note": "", "songId": "ej-cristo"}, {"key": "Eb", "note": "Subir medio tono", "songId": "ej-santo"}, {"key": "C", "note": "Solo estrofa 1", "songId": "ej-castillo"}], "notes": "Programa de ejemplo.", "service": "Servicio de adoración · 10:00", "title": "Culto dominical", "updatedAt": 1790866763569}]];
const [{ n }] = await db`SELECT count(*)::int AS n FROM docs`;
if (n === 0 && Bun.env.SEED_SONGS !== "0") {
  for (const [col, id, data] of SEED) {
    await db`INSERT INTO docs (col, id, data, updated_at) VALUES (${col}, ${id}, ${JSON.stringify(data)}::jsonb, ${Date.now()}) ON CONFLICT DO NOTHING`;
  }
  console.log("Datos iniciales copiados:", SEED.length);
}

/* Usuarios iniciales: se crean solo si la tabla está vacía */
const [{ u }] = await db`SELECT count(*)::int AS u FROM users`;
if (u === 0) {
  const initial = Bun.env.INITIAL_PASSWORD ?? "";
  if (initial) {
    const hash = await Bun.password.hash(initial);
    const adm = (Bun.env.ADMIN_USER ?? "").trim().toLowerCase();
    const people: [string, string, string][] = adm ? [[adm, (Bun.env.ADMIN_NAME ?? adm).toUpperCase(), "admin"]] : [["jose", "JOSE", "admin"], ["jorge", "JORGE", "moderator"], ["jeremias", "JEREMIAS", "moderator"], ["michael", "MICHAEL", "moderator"]];
    for (const [username, name, role] of people) await db`INSERT INTO users (username, name, role, pass_hash, created_at) VALUES (${username}, ${name}, ${role}, ${hash}, ${Date.now()}) ON CONFLICT DO NOTHING`;
    console.log("Usuarios iniciales creados:", people.length);
  }
}

/* Sin ffmpeg (PC con Windows): guarda la imagen tal cual si es PNG, JPG, WEBP o GIF */
function rawImage(buf: Uint8Array, out: string) { const h = Buffer.from(buf.subarray(0, 12)); const ok = (h[0] === 0x89 && h[1] === 0x50) || (h[0] === 0xff && h[1] === 0xd8) || h.subarray(0, 4).toString() === "GIF8" || (h.subarray(0, 4).toString() === "RIFF" && h.subarray(8, 12).toString() === "WEBP");
  if (ok) require("node:fs").writeFileSync(out, buf); return ok; }
const TMPD = require("node:os").tmpdir().replace(/\\/g, "/");
const AUDIO_DIR = Bun.env.AUDIO_DIR ?? "/data/audio";
try { mkdirSync(AUDIO_DIR, { recursive: true }); } catch (e) { console.error("No se pudo crear la carpeta de audios", e); }
const AUDIO_TYPES: Record<string, string> = { "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "aac", "audio/wav": "wav", "audio/x-wav": "wav", "audio/wave": "wav", "audio/ogg": "ogg", "audio/webm": "webm", "audio/flac": "flac", "audio/x-flac": "flac", "audio/3gpp": "3gp", "audio/amr": "amr" };
const AUDIO_MIME: Record<string, string> = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg", webm: "audio/webm", flac: "audio/flac", "3gp": "audio/3gpp", amr: "audio/amr" };
const CHS_RUN = new Map<string, number>(); const FINE_RUN = new Set<string>();
const AUDIO_RE = /^[a-f0-9]{24}\.(mp3|m4a|aac|wav|ogg|webm|flac|3gp|amr)$/;
const COLS = new Set(["songs", "programs", "playlists"]);
const ID_RE = /^[A-Za-z0-9_.:-]{1,80}$/;
const USER_RE = /^[a-z0-9._-]{2,30}$/;
const ROLES = new Set(["admin", "moderator", "pending"]);
const attempts = new Map<string, { n: number; t: number }>();
let keyCheck: { ok: boolean; status: number; at: number } | null = null;
type User = { id: number; username: string; name: string; role: string };

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
function parseJ(v: unknown) { return typeof v === "string" ? JSON.parse(v) : v; }
async function currentUser(req: Request): Promise<User | null> {
  const h = req.headers.get("authorization") ?? "";
  if (!h.startsWith("Bearer ") || h.length < 20) return null;
  const rows = await db`SELECT u.id, u.username, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ${h.slice(7)} AND u.active = true`;
  return rows[0] ?? null;
}
async function logChange(tx: any, user: User, action: string, col: string, id: string, before: any, after: any) {
  const title = (after?.title ?? before?.title ?? null) as string | null;
  await tx`INSERT INTO changes (at, user_id, username, action, col, doc_id, title, before, after, seen)
           VALUES (${Date.now()}, ${user.id}, ${user.name}, ${action}, ${col}, ${id}, ${title},
                   ${before ? JSON.stringify(before) : null}::jsonb, ${after ? JSON.stringify(after) : null}::jsonb, ${user.role === "admin"})`;
}
async function upsert(tx: any, user: User, col: string, id: string, data: any, action?: string) {
  delete data.id;
  const prev = await tx`SELECT data FROM docs WHERE col = ${col} AND id = ${id}`;
  const before = prev[0] ? parseJ(prev[0].data) : null;
  const now = Date.now();
  data.updatedAt = now; data.updatedBy = user.name;
  if (!before) { data.createdBy = data.createdBy ?? user.name; data.createdAt = data.createdAt ?? now; }
  if (col === "songs") {
    if (before?.audio) data.audio = before.audio; else delete data.audio;
    const sig = (t: unknown) => String(t ?? "").split("\n").map(l => (l.match(/\[[^\]]*\]/g) ?? []).join("")).join("|").replace(/\|+$/, "");
    for (const [field, by] of [["body", "chordsBy"], ["bodyPro", "chordsProBy"]] as const) {
      delete data[by];
      const changed = sig(data[field]) !== sig(before?.[field]);
      if (changed && sig(data[field])) data[by] = user.name;
      else if (before?.[by]) data[by] = before[by];
      else if (!sig(data[field])) delete data[by];
    }
  }
  if (before) { if (before.createdBy) data.createdBy = before.createdBy; if (before.createdAt) data.createdAt = before.createdAt; }
  if (col === "programs" || col === "playlists") {
    if (before && before.ownerId != null && before.ownerId !== user.id && action !== "restore") throw new Error("forbidden");
    data.ownerId = before?.ownerId ?? user.id; data.owner = before?.owner ?? user.name;
    if (!("shareToken" in data) && before?.shareToken) data.shareToken = before.shareToken; else if (data.shareToken === null) delete data.shareToken;
    delete data._shared;
  }
  await tx`INSERT INTO docs (col, id, data, updated_at) VALUES (${col}, ${id}, ${JSON.stringify(data)}::jsonb, ${now})
           ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
  await logChange(tx, user, action ?? (before ? "update" : "create"), col, id, before, data);
}
/* ---- Papelera: las canciones borradas se guardan 60 días ---- */
const TRASH_DAYS = 60;
async function moveToTrash(tx: any, user: User, col: string, id: string) {
  const prev = await tx`SELECT data FROM docs WHERE col = ${col} AND id = ${id}`;
  if (!prev[0]) return false;
  const item = parseJ(prev[0].data);
  const entry = { col, id, item, title: item.title ?? "", deletedBy: user.name, deletedAt: Date.now() };
  await tx`INSERT INTO docs (col, id, data, updated_at) VALUES ('trash', ${col + ":" + id}, ${JSON.stringify(entry)}::jsonb, ${Date.now()})
           ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
  await tx`DELETE FROM docs WHERE col = ${col} AND id = ${id}`;
  await logChange(tx, user, "trash", col, id, item, null);
  return true;
}
function removeAudioFiles(item: any) { for (const a of item?.audio ?? []) { try { if (AUDIO_RE.test(a.id)) unlinkSync(`${AUDIO_DIR}/${a.id}`); } catch {} } }
async function purgeTrash() {
  const limit = Date.now() - TRASH_DAYS * 86400_000;
  const old = await db`SELECT id, data FROM docs WHERE col = 'trash' AND (data->>'deletedAt')::bigint < ${limit}`;
  for (const r of old) { removeAudioFiles(parseJ(r.data).item); await db`DELETE FROM docs WHERE col = 'trash' AND id = ${r.id}`; }
  if (old.length) console.log("Papelera: eliminadas definitivamente", old.length);
}
purgeTrash().catch(console.error);
setInterval(() => purgeTrash().catch(console.error), 6 * 3600_000);

function publicUser(u: any) { return { id: u.id, username: u.username, name: u.name, full_name: u.full_name ?? "", photo: u.photo ?? null, role: u.role, email: u.email ?? "", active: u.active, created_at: Number(u.created_at) || null, updated_at: Number(u.updated_at) || null }; }
const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const ROLE_ES: Record<string, string> = { admin: "Administrador", moderator: "Moderador", pending: "Esperando aprobación" };
function cleanFull(v: unknown) { return String(v ?? "").replace(/\s+/g, " ").trim().slice(0, 80); }
/* Aplica cambios de perfil y devuelve el detalle para el registro */
async function applyUserChanges(target: any, b: any, allowAdminFields: boolean) {
  const detail: { field: string; before?: string; after?: string }[] = [];
  const now = Date.now();
  if (typeof b.full_name === "string") { const v = cleanFull(b.full_name); if (v !== (target.full_name ?? "")) { await db`UPDATE users SET full_name = ${v} WHERE id = ${target.id}`; detail.push({ field: "Nombre completo", before: target.full_name || "", after: v }); } }
  if (typeof b.email === "string") { const v = cleanEmail(b.email);
    if (v !== String(target.email ?? "").toLowerCase()) { if (v && !EMAIL_RE.test(v)) throw new Error("bad_email"); const o = v ? await userByEmail(db, v) : null; if (o && o.id !== target.id) throw new Error("email_taken");
      await db`UPDATE users SET email = ${v || null} WHERE id = ${target.id}`; detail.push({ field: "Correo", before: target.email || "", after: v }); } }
  if (b.photo === null && target.photo) { await db`UPDATE users SET photo = NULL WHERE id = ${target.id}`; detail.push({ field: "Foto", before: "con foto", after: "sin foto" }); }
  if (typeof b.photo === "string") { if (b.photo.length > 400_000 || !PHOTO_RE.test(b.photo)) throw new Error("bad_photo"); await db`UPDATE users SET photo = ${b.photo} WHERE id = ${target.id}`; detail.push({ field: "Foto", before: target.photo ? "foto anterior" : "sin foto", after: "foto nueva" }); }
  if (allowAdminFields) {
    if (typeof b.name === "string" && b.name.trim()) { const v = b.name.trim().toUpperCase().slice(0, 40); if (v !== target.name) { await db`UPDATE users SET name = ${v} WHERE id = ${target.id}`; detail.push({ field: "Nombre corto", before: target.name, after: v }); } }
    if (ROLES.has(b.role) && b.role !== target.role) { await db`UPDATE users SET role = ${b.role} WHERE id = ${target.id}`; detail.push({ field: "Rol", before: ROLE_ES[target.role], after: ROLE_ES[b.role] }); }
    if (typeof b.active === "boolean" && b.active !== target.active) { await db`UPDATE users SET active = ${b.active} WHERE id = ${target.id}`; if (!b.active) await db`DELETE FROM sessions WHERE user_id = ${target.id}`; detail.push({ field: "Estado", before: target.active ? "Activo" : "Desactivado", after: b.active ? "Activo" : "Desactivado" }); }
    if (typeof b.password === "string" && b.password) { await db`UPDATE users SET pass_hash = ${await Bun.password.hash(b.password)} WHERE id = ${target.id}`; await db`DELETE FROM sessions WHERE user_id = ${target.id}`; detail.push({ field: "Contraseña", after: "cambiada por el administrador" }); }
  }
  if (detail.length) await db`UPDATE users SET updated_at = ${now} WHERE id = ${target.id}`;
  return detail;
}
async function logUser(actor: User, target: { id: number; name: string }, action: string, detail: unknown[]) {
  await db`INSERT INTO user_log (at, actor_id, actor_name, target_id, target_name, action, detail) VALUES (${Date.now()}, ${actor.id}, ${actor.name}, ${target.id}, ${target.name}, ${action}, ${JSON.stringify(detail)}::jsonb)`;
}

i18nInit(appPath);
const HTML = await Bun.file(appPath("./public/index.html")).text();
/* La app completa para las iglesias que guardan sus datos en Google Drive (Mi iglesia) */
const DRIVE_HTML = HTML
  .replace('<meta charset="utf-8">', '<meta charset="utf-8"><script src="/drive-mode.js?v=11"></script>')
  .replace('const CHURCH="Tabernáculo Shalom Adonai";', 'const CHURCH=(function(){try{return sessionStorage.getItem("vdn-church")||"Mi iglesia"}catch(e){return "Mi iglesia"}})();')
  .replace(/<img class="vdn church"[^>]*>/, "")
  .replace('href="/" data-act="home"', 'href="/mi-iglesia/app" data-act="home"')
  .replace("const name=S.user&&S.user.name?", "const name=!window.VDN_DRIVE&&S.user&&S.user.name?")
  .replace("S.canWrite=!!u&&u.role!=='pending';", "S.canWrite=!!u&&u.role!=='pending'&&u.role!=='lector';")
  .replace('<div class="home-hi"><div><h2>${hi}${name}</h2><p>Una fe. Un Mensaje. Una voz.</p></div></div>', '<div class="home-hi"><div><h2>${hi}${name}</h2><p>Una fe. Un Mensaje. Una voz.</p></div></div><button type="button" class="vdn-chg" data-act="vdn-chg-ig">⛪ <span>${esc(CHURCH)}</span> · Cambiar de iglesia</button>')
  .replaceAll("Tabernáculo Shalom Adonai", "Mi iglesia")
  .replace('<link rel="manifest" href="/manifest.webmanifest">', '<link rel="manifest" href="/mi-iglesia.webmanifest">')
  .replace("<title>", '<meta name="robots" content="noindex"><title>');
const LOGO = Bun.file(appPath("./public/logo.jpg"));
const SCR = new Map<string, any>(), SCR_WS = new Map<string, any>();
let AUDIO_MAP: Record<string, string> | null = null;
async function audioMap(): Promise<Record<string, string>> { if (AUDIO_MAP) return AUDIO_MAP; try { AUDIO_MAP = JSON.parse(await Bun.file(`${import.meta.dir}/data/sermons-en-audio.json`).text()); } catch { AUDIO_MAP = {}; } return AUDIO_MAP!; } const IA_IP = new Map<string, number[]>();
/* Mensajes en inglés dentro de la versión en español: el texto publicado (VGR), sin traducir nada.
   En la nube se guardan en la colección 'sermons_en'; en la PC se bajan al abrirlos y quedan en memoria. */
const EN_INDEX = () => appPath("./data/sermons-en-index.json");
const EN_MEM = new Map<string, any>();
async function enDoc(code0: string) { const code = String(code0 || "").toUpperCase();
  if (Bun.env.DESKTOP) { if (EN_MEM.has(code)) return EN_MEM.get(code); }
  else { const r = (await db`SELECT data FROM docs WHERE col = 'sermons_en' AND id = ${code}`)[0]; if (r) return { ...parseJ(r.data), id: "en:" + code }; }
  const f = englishList(EN_INDEX()).find(x => x.code === code); if (!f) return null;
  const d: any = await fetchEnglish(f.file).catch(() => null); if (!d) return null;
  if (Bun.env.DESKTOP) { if (EN_MEM.size > 40) EN_MEM.delete(EN_MEM.keys().next().value!); EN_MEM.set(code, { ...d, id: "en:" + code }); }
  else await db`INSERT INTO docs (col, id, data, updated_at) VALUES ('sermons_en', ${code}, ${JSON.stringify(d)}::jsonb, ${Date.now()}) ON CONFLICT (col, id) DO NOTHING`;
  return { ...d, id: "en:" + code }; }
/* Audio en español: Message Hub (permite copiarlo y distribuirlo completo y gratis). Se lee la página de cada mensaje para saber
   el enlace de su mp3 y se escucha directo desde su servidor; nada se guarda aquí salvo el enlace. */
const ES_AUDIO_MEM = new Map<string, string | null>();
/* Códigos con audio en español (para marcar 🔊 en la lista) */
let ES_SET: { at: number; set: Set<string> } | null = null;
async function esAudioSet() { if (ES_SET && Date.now() - ES_SET.at < 600_000) return ES_SET.set; const set = new Set<string>();
  for (const r of await db`SELECT id, data FROM docs WHERE col = 'audio_es'`) { const d = parseJ(r.data); if (d?.url) set.add(String(r.id)); } ES_SET = { at: Date.now(), set }; return set; }
/* Fuentes del audio en español, en orden: Message Hub (permite distribuirlo gratis) y, si no lo tiene, branham.org
   (Voice of God Recordings). En ambos casos se escucha directo desde su servidor; aquí solo se guarda el enlace. */
const ES_SRC = new Map<string, string>();
async function mhFind(code: string): Promise<string | null | false> {
  try { const x = await fetch("https://www.messagehub.info/es/listen.do?ref_num=" + encodeURIComponent(code), { headers: { "user-agent": "Mozilla/5.0 (VozDeLaNovia)" }, signal: AbortSignal.timeout(15000) });
    if (!x.ok) { console.error("Audio ES MH", code, x.status); return false; }
    const m = (await x.text()).match(/(?:https?:\/\/(?:www\.)?messagehub\.info)?(?:\.\.)?\/?mp3\/[^"'\s<>()]+?\.mp3/i);
    return m ? "https://www.messagehub.info" + m[0].replace(/^https?:\/\/(?:www\.)?messagehub\.info/i, "").replace(/^(?:\.\.)?\/?/, "/") : null;
  } catch (e: any) { console.error("Audio ES MH", code, e?.message || e); return false; } }
async function vgrFind(code: string): Promise<string | null | false> {
  try { const x = await fetch("https://branham.org/es/messagestream/SPN=" + encodeURIComponent(code), { headers: { "user-agent": "Mozilla/5.0 (VozDeLaNovia)" }, signal: AbortSignal.timeout(15000) });
    if (x.status === 404) return null; if (!x.ok) { console.error("Audio ES VGR", code, x.status); return false; }
    const m = (await x.text()).match(/https:\/\/[a-z0-9]+\.cloudfront\.net\/repo\/[^"'\s<>()]+?\.(?:m4a|mp3)/i); return m ? m[0] : null;
  } catch (e: any) { console.error("Audio ES VGR", code, e?.message || e); return false; } }
async function esAudioUrl(code: string): Promise<string | null> {
  if (ES_AUDIO_MEM.has(code)) return ES_AUDIO_MEM.get(code)!;
  const r = (await db`SELECT data FROM docs WHERE col = 'audio_es' AND id = ${code}`)[0]; const d = r ? parseJ(r.data) : null;
  const fresh = d && Date.now() - (d.at || 0) < 7 * 86400_000;
  if (d && d.url && d.v >= 2) { ES_AUDIO_MEM.set(code, d.url); ES_SRC.set(code, d.src || "Message Hub"); return d.url; }
  if (d && d.v === 3 && fresh) return null;
  /* Message Hub: si ya se revisó (v2) y no tenía, no se vuelve a preguntar */
  let url: string | null = null, src = "";
  const mh = d && d.v === 2 ? null : await mhFind(code); if (mh === false) return null; if (mh) { url = mh; src = "Message Hub"; }
  if (!url) { const vg = await vgrFind(code); if (vg === false) return null; if (vg) { url = vg; src = "branham.org"; } }
  if (url) { console.log("Audio ES", code, "ok", src); ES_AUDIO_MEM.set(code, url); ES_SRC.set(code, src); ES_SET = null; }
  await db`INSERT INTO docs (col, id, data, updated_at) VALUES ('audio_es', ${code}, ${JSON.stringify({ url, src, at: Date.now(), v: 3 })}::jsonb, ${Date.now()}) ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
  return url; }
/* Sincronía automática (en la nube): una a la vez, en segundo plano; el resultado queda guardado para todos */
const AUTO_V = 2; /* sube cuando cambia la forma de sincronizar: las sincronías anteriores se rehacen */
const SYNC_Q: { sid: string; code: string; url: string; es?: boolean }[] = []; let SYNC_BUSY = ""; 
function syncQueue(sid: string, code: string, url: string, es = false) { if (Bun.env.DESKTOP || SYNC_BUSY === sid || SYNC_Q.some(x => x.sid === sid)) return; if (SYNC_Q.length < 30) SYNC_Q.push({ sid, code, url, es }); syncNext(); }
async function syncNext() { if (SYNC_BUSY || !SYNC_Q.length) return; const job = SYNC_Q.shift()!; SYNC_BUSY = job.sid;
  try { const doc: any = job.es ? await esDocByCode(job.code) : EN ? await sermonById(job.code) : await enDoc(job.code); const save = async (patch: any) => { const r0 = (await db`SELECT data FROM docs WHERE col = 'audiosync' AND id = ${job.sid}`)[0]; const d0 = r0 ? parseJ(r0.data) : {};
      await db`INSERT INTO docs (col, id, data, updated_at) VALUES ('audiosync', ${job.sid}, ${JSON.stringify({ ...d0, ...patch })}::jsonb, ${Date.now()}) ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`; };
    /* Resultados parciales: la sincronía gruesa se puede usar mientras se afina */
    const res: any = doc?.paras?.length ? await autoSync(job.url, doc.paras, undefined, part => save({ autoPart: part, autoPartV: AUTO_V })) : { error: "sin texto" };
    const r = (await db`SELECT data FROM docs WHERE col = 'audiosync' AND id = ${job.sid}`)[0]; const d = r ? parseJ(r.data) : {};
    const nd = res.error ? { ...d, autoErr: res.error, autoErrAt: Date.now() } : { ...d, auto: res.auto, autoV: AUTO_V, autoAt: Date.now(), autoErr: undefined, autoErrAt: undefined, autoPart: undefined };
    if (res.error) console.error("Sincronía", job.code, res.error);
    await db`INSERT INTO docs (col, id, data, updated_at) VALUES ('audiosync', ${job.sid}, ${JSON.stringify(nd)}::jsonb, ${Date.now()}) ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
  } catch (e) { console.error("Sincronía", job.code, e); } finally { SYNC_BUSY = ""; setTimeout(syncNext, 3000); } }
async function esDocByCode(code: string) { const L = await sermonsAll(db); return L.find((s: any) => String(s.code || "").toUpperCase() === code) || null; }
async function sermonById(id: string) { if (/^en:/i.test(id)) return enDoc(id.slice(3)); const r = await db`SELECT data FROM docs WHERE col = 'sermons' AND id = ${id}`; return r[0] ? parseJ(r[0].data) : null; }
const STATIC: Record<string, string> = { "/drive-mode.js": "text/javascript; charset=utf-8", "/tour.js": "text/javascript; charset=utf-8", "/ortografia.js": "text/javascript; charset=utf-8", "/edhist.js": "text/javascript; charset=utf-8", "/acordes-ritmo.js": "text/javascript; charset=utf-8", "/analizador.js": "text/javascript; charset=utf-8", "/instrumentos.js": "text/javascript; charset=utf-8", "/profesor.js": "text/javascript; charset=utf-8", "/dl-ayuda.js": "text/javascript; charset=utf-8", "/ayuda-luz.jpg": "image/jpeg", "/mi-iglesia.js": "text/javascript; charset=utf-8", "/cuentas.js": "text/javascript; charset=utf-8", "/fondos-mov.js": "text/javascript; charset=utf-8", "/acordes.js": "text/javascript; charset=utf-8", "/chords.json": "application/json", "/chords-LICENSE.txt": "text/plain; charset=utf-8", "/vdn-logo.jpg": "image/jpeg", "/vdn-logo.png": "image/png", "/shalom-logo.png": "image/png", "/shalom-logo.jpg": "image/jpeg", "/vdn-icon.png": "image/png", "/proyeccion.js": "text/javascript; charset=utf-8", "/excel.js": "text/javascript; charset=utf-8", "/io.js": "text/javascript; charset=utf-8", "/novedades.js": "text/javascript; charset=utf-8", "/novedades.json": "application/json; charset=utf-8", "/holyrics.js": "text/javascript; charset=utf-8", "/jszip.min.js": "text/javascript; charset=utf-8", "/equipo.js": "text/javascript; charset=utf-8", "/placer.js": "text/javascript; charset=utf-8", "/himnario.js": "text/javascript; charset=utf-8", "/afinador.js": "text/javascript; charset=utf-8", "/audios.js": "text/javascript; charset=utf-8", "/reproductor.js": "text/javascript; charset=utf-8", "/seleccion.js": "text/javascript; charset=utf-8", "/cifrador.js": "text/javascript; charset=utf-8", "/qrcode.js": "text/javascript; charset=utf-8", "/icon-192.png": "image/png", "/icon-512.png": "image/png", "/icon-maskable-512.png": "image/png", "/apple-touch-icon.png": "image/png", "/biblia.js": "text/javascript; charset=utf-8", "/mensaje.js": "text/javascript; charset=utf-8", "/libros.js": "text/javascript; charset=utf-8", "/voz.js": "text/javascript; charset=utf-8", "/nube.png": "image/png", "/vdn-emblem.jpg": "image/jpeg", "/bienvenida-fondo.jpg": "image/jpeg", "/bienvenida-emblema.png": "image/png", "/og-portada.jpg": "image/jpeg", "/m-alabanzas.jpg": "image/jpeg", "/m-biblia.jpg": "image/jpeg", "/m-mensaje.jpg": "image/jpeg", "/m-material.jpg": "image/jpeg", "/profeta.jpg": "image/jpeg", "/chat.js": "text/javascript; charset=utf-8", "/auditoria.js": "text/javascript; charset=utf-8" };

/* ---- Proyección en vivo: un solo estado compartido, en memoria ---- */
type Proj = { mode: "text" | "black" | "logo"; media?: any; sub?: number; subs?: number; title: string; text: string; label: string; ref?: string; bible?: any; sermon?: any; read?: boolean; sc?: number; auto?: number; num?: string; songId: string | null; programId: string | null; idx: number; total: number; by: string; at: number };
let PROJ_PREV: Proj | null = null;
let PROJ: Proj = { mode: "logo", title: "", text: "", label: "", songId: null, programId: null, idx: 0, total: 0, by: "", at: Date.now() };
/* Modo prueba: un segundo "proyector" que solo ve quien está probando (no sale en la pantalla en vivo ni en OBS) */
let PROJ_T: Proj = { mode: "logo", title: "", text: "", label: "", songId: null, programId: null, idx: 0, total: 0, by: "", at: Date.now() }; let PROJ_T_PREV: Proj | null = null;
const CH_LIVE = { get P() { return PROJ; }, set P(v: Proj) { PROJ = v; }, get prev() { return PROJ_PREV; }, set prev(v: Proj | null) { PROJ_PREV = v; }, pub(full = true) { if (full) pubProj(); else SERVER.publish("proj", JSON.stringify(PROJ)); }, test: false };
const CH_TEST = { get P() { return PROJ_T; }, set P(v: Proj) { PROJ_T = v; }, get prev() { return PROJ_T_PREV; }, set prev(v: Proj | null) { PROJ_T_PREV = v; }, pub(_full = true) { SERVER.publish("proj-test", JSON.stringify(PROJ_T)); }, test: true };
/* Biblias: RV1909 (dominio público, en el repositorio) y RVR1960 (cifrada; se abre con BIBLE_KEY) */
let RVR1960: Uint8Array | null = null;
try {
  const k = Bun.env.BIBLE_KEY ?? ""; const f = appPath("./data/rvr1960.enc");
  if (k && existsSync(f)) { const raw = Buffer.from(await Bun.file(f).arrayBuffer()); const d = createDecipheriv("aes-256-gcm", Buffer.from(k, "hex"), raw.subarray(0, 12)); d.setAuthTag(raw.subarray(12, 28)); RVR1960 = new Uint8Array(Buffer.concat([d.update(raw.subarray(28)), d.final()])); console.log("Biblia RVR1960 lista"); }
} catch (e) { console.error("No se pudo abrir la RVR1960", e); }
/* Estilo de la pantalla (fondo, letra, color) — se guarda y se aplica en vivo */
initLibros(AUDIO_DIR);
initMedios(AUDIO_DIR.replace(/\/audio\/?$/, "")); fixInterrupted(db);
/* Medios temporales («solo para proyectar»): en la PC se borran al abrir el programa de nuevo; en la nube, a las 12 horas */
sermonWarm(db); limpiarTemporales(db, Bun.env.DESKTOP ? 0 : 12 * 3600_000); setInterval(() => limpiarTemporales(db, 12 * 3600_000), 30 * 60_000);
const FONDOS_DIR = AUDIO_DIR.replace(/\/audio\/?$/, "") + "/fondos";
/* ---- Ajustes de la iglesia (para que cada iglesia tenga su copia con su nombre y su logo) ---- */
const BRAND_DIR = AUDIO_DIR.replace(/\/audio\/?$/, "") + "/marca";
try { mkdirSync(BRAND_DIR, { recursive: true }); } catch {}
const CHURCH_DEFAULT = { name: Bun.env.CHURCH_NAME ?? "Tabernáculo Shalom Adonai", logo: Bun.env.CHURCH_LOGO ?? "/shalom-logo.jpg?v=1" };
let CFG: { name: string; logo: string } = { ...CHURCH_DEFAULT };
try { const r = await db`SELECT data FROM docs WHERE col = 'config' AND id = 'church'`; if (r[0]) CFG = { ...CFG, ...parseJ(r[0].data) }; } catch {}
const escH = (t: string) => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" } as any)[c]);
function brandHtml(h: string) { if (CFG.name === "Tabernáculo Shalom Adonai" && CFG.logo === "/shalom-logo.jpg?v=1") return h;
  return h.replaceAll("Tabernáculo Shalom Adonai", escH(CFG.name)).replaceAll("/shalom-logo.jpg?v=1", escH(CFG.logo)); }
try { mkdirSync(FONDOS_DIR, { recursive: true }); } catch {}
const FONTS = new Set(["Figtree", "Montserrat", "Poppins", "Merriweather", "Oswald", "Lora"]);
const VOZ_LIMIT = new Map<string, { n: number; t: number }>();
const STYLE_DEFAULT = { bg: "#000000", img: "", dim: 0.35, color: "#ffffff", ref: "#e9c45a", font: "Figtree", upper: false, upperRead: false, size: 1, sizeBible: 1, sizeMsg: 1, margin: 4, shadow: true, obsBg: "aurora", obsDim: 0.45, mov: "", movRead: "same" };
let STYLE: any = { ...STYLE_DEFAULT };
/* Programas antiguos sin dueño: pasan a ser de quien los creó (cada usuario ve los suyos) */
try { const us: any[] = await db`SELECT id, name, username FROM users`; const by = new Map<string, any>(); for (const u of us) { by.set(String(u.username || "").toLowerCase(), u); by.set(String(u.name || "").toLowerCase(), u); }
  const ps: any[] = await db`SELECT id, data FROM docs WHERE col = 'programs'`;
  for (const r of ps) { const d = parseJ(r.data); if (d.ownerId != null || d.ejemplo) continue; const u = by.get(String(d.createdBy || "").toLowerCase()); if (!u) continue; d.ownerId = u.id; d.owner = u.name; await db`UPDATE docs SET data = ${JSON.stringify(d)}::jsonb WHERE col = 'programs' AND id = ${r.id}`; }
} catch (e) { console.error("programas sin dueño:", e); }
try { const r = await db`SELECT data FROM docs WHERE col = 'settings' AND id = 'proj-style'`; if (r[0]) STYLE = { ...STYLE_DEFAULT, ...parseJ(r[0].data) }; } catch {}
/* Archivo con soporte de "Range" (videos que se reproducen en bucle o se adelantan) */
function rangeFile(req: Request, path: string, type: string) {
  if (!existsSync(path)) return new Response("No encontrado", { status: 404 });
  const size = statSync(path).size; const file = Bun.file(path); const range = req.headers.get("range");
  const base = { "accept-ranges": "bytes", "content-type": type, "cache-control": "public, max-age=31536000, immutable" };
  const rm = range && /^bytes=(\d*)-(\d*)$/.exec(range);
  if (rm) {
    let start = rm[1] ? Number(rm[1]) : size - Number(rm[2]); let end = rm[1] && rm[2] ? Number(rm[2]) : size - 1;
    start = Math.max(0, start); end = Math.min(size - 1, end);
    if (start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
    return new Response(req.method === "HEAD" ? null : file.slice(start, end + 1), { status: 206, headers: { ...base, "content-range": `bytes ${start}-${end}/${size}`, "content-length": String(end - start + 1) } });
  }
  return new Response(req.method === "HEAD" ? null : file, { headers: { ...base, "content-length": String(size) } });
}
function cleanStyle(b: any) {
  const col = (v: any, d: string) => typeof v === "string" && /^#[0-9a-f]{3,8}$/i.test(v) ? v : d;
  const bg = typeof b.bg === "string" && (/^#[0-9a-f]{3,8}$/i.test(b.bg) || /^(linear|radial)-gradient\([#0-9a-z%,.()\s-]{4,300}\)$/i.test(b.bg)) ? b.bg : STYLE.bg;
  const img = typeof b.img === "string" && (b.img === "" || /^\/fondo\/[a-f0-9]{24}\.jpg$/.test(b.img)) ? b.img : STYLE.img;
  const logo = typeof b.logo === "string" && (b.logo === "" || /^\/marca\/logo-[a-z0-9]{4,16}\.png$/.test(b.logo)) ? b.logo : (STYLE.logo || "");
  const MOVRE = /^(m:[a-z]{3,12}|\/fondo\/[a-f0-9]{24}\.(mp4|webm))$/;
  const mov = typeof b.mov === "string" && (b.mov === "" || MOVRE.test(b.mov)) ? b.mov : ((STYLE as any).mov ?? "");
  const movRead = typeof b.movRead === "string" && (b.movRead === "same" || b.movRead === "" || MOVRE.test(b.movRead)) ? b.movRead : ((STYLE as any).movRead ?? "same");
  const num = (v: any, lo: number, hi: number, d: number) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d;
  return { bg, img, dim: num(b.dim, 0, 0.85, STYLE.dim), color: col(b.color, STYLE.color), ref: col(b.ref, STYLE.ref), font: FONTS.has(b.font) ? b.font : STYLE.font,
    upper: typeof b.upper === "boolean" ? b.upper : STYLE.upper, upperRead: typeof b.upperRead === "boolean" ? b.upperRead : !!STYLE.upperRead, size: num(b.size, 0.6, 1.8, STYLE.size), sizeBible: num(b.sizeBible, 0.5, 2.2, STYLE.sizeBible ?? 1), sizeMsg: num(b.sizeMsg, 0.5, 2.2, STYLE.sizeMsg ?? 1), margin: num(b.margin, 0, 12, STYLE.margin), logo, logoBoth: typeof b.logoBoth === "boolean" ? b.logoBoth : !!STYLE.logoBoth, logoSize: num(b.logoSize, 0.3, 1, STYLE.logoSize ?? 0.7), shadow: typeof b.shadow === "boolean" ? b.shadow : STYLE.shadow, obsBg: typeof b.obsBg === "string" && (/^[a-z]{3,12}$/.test(b.obsBg) || /^\/fondo\/[a-f0-9]{24}\.jpg$/.test(b.obsBg) || MOVRE.test(b.obsBg)) ? b.obsBg : ((STYLE as any).obsBg ?? "aurora"), obsDim: num(b.obsDim, 0, 0.85, (STYLE as any).obsDim ?? 0.45), mov, movRead };
}
/* Navegar lo que está en pantalla desde la propia ventana del proyector (flechas del teclado) */
let BIBLES: Record<string, any> = {};
function bibleData(id: string) {
  if (EN || id === "KJV") { if (!BIBLES.KJV) { try { BIBLES.KJV = JSON.parse(new TextDecoder().decode(Bun.gunzipSync(new Uint8Array(require("node:fs").readFileSync(appPath("./public/biblia/kjv.json.gz")))))); } catch { return null; } } return BIBLES.KJV; }
  if (BIBLES[id]) return BIBLES[id];
  try { const gz = id === "RVR1960" ? RVR1960 : new Uint8Array(require("node:fs").readFileSync(appPath("./public/biblia/rv1909.json.gz"))); if (!gz) return null; BIBLES[id] = JSON.parse(new TextDecoder().decode(Bun.gunzipSync(gz))); return BIBLES[id]; } catch { return null; }
}
/* Referencias Biblia → Mensaje (se reconstruyen cuando cambian los mensajes) */
let REFS: { epoch: number; p: Promise<RefIndex> } | null = null;
function refIndex(): Promise<RefIndex> {
  const ep = sermonEpoch();
  if (!REFS || REFS.epoch !== ep) { const t0 = Date.now(); REFS = { epoch: ep, p: (async () => { const r = await buildRefs(await sermonsAll(db), bibleData("RVR1960") || bibleData("RV1909")); console.log(`referencias: ${r.byVerse.size} versículos en ${r.sermons} mensajes (${Date.now() - t0} ms)`); return r; })() }; REFS.p.catch(() => { REFS = null; }); }
  return REFS.p;
}
setTimeout(() => { refIndex().catch(() => {}); }, 15000);
/* Alabanzas cantadas hoy (todo lo que se proyectó en el servicio) */
const limaDay = () => new Date(Date.now() - 5 * 3600_000).toISOString().slice(0, 10);
let SUNG: { date: string; ids: string[] } = { date: limaDay(), ids: [] };
let SUNG_LOADED = false;
async function sungLoad() { if (SUNG_LOADED) return; SUNG_LOADED = true; try { const r = await db`SELECT data FROM docs WHERE col = 'sung' AND id = ${limaDay()}`; if (r[0]) { const d = parseJ(r[0].data); SUNG = { date: limaDay(), ids: Array.isArray(d.ids) ? d.ids : [] }; } } catch {} }
function sungNow() { if (SUNG.date !== limaDay()) SUNG = { date: limaDay(), ids: [] }; return SUNG; }
function sungSave() { const S2 = sungNow(); db`INSERT INTO docs (col, id, data, updated_at) VALUES ('sung', ${S2.date}, ${JSON.stringify(S2)}::jsonb, ${Date.now()}) ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`.catch(() => {}); SERVER.publish("proj", JSON.stringify({ _sung: S2 })); SERVER.publish("team", JSON.stringify({ _sung: S2 })); }
function pubProj() { SERVER.publish("proj", JSON.stringify(PROJ)); const P: any = PROJ; if (P.mode === "text" && P.songId) { const S2 = sungNow(); if (!S2.ids.includes(P.songId)) { S2.ids.push(P.songId); sungSave(); } } }
function msStepsSrv(t: string) { const z = +(STYLE as any).sizeMsg || 1; const per = Math.max(12, Math.round(40 / (z * z) * (STYLE.upperRead ? 0.82 : 1))); return Math.max(0, Math.ceil(String(t).split(/\s+/).length / per) - 1); }
const CHORD_TOK = /^\(?((?:[A-G]|Do|Re|Mi|Fa|Sol|La|Si)(?:#|b|♯|♭)?(?:m|maj|min|dim|aug|sus|add|M)?\d*(?:\([^)]*\))?(?:\/(?:[A-G]|Do|Re|Mi|Fa|Sol|La|Si)(?:#|b)?)?)\)?$/;
function songSlides(song: any) {
  const body = (song?.body && String(song.body).trim()) ? song.body : (song?.bodyPro || ""); const out: { label: string; text: string }[] = []; let label = "", block: string[] = [];
  const flush = () => { if (!block.length) return; const n = Math.ceil(block.length / 4), size = Math.ceil(block.length / n); for (let i = 0; i < block.length; i += size) out.push({ label, text: block.slice(i, i + size).join("\n") }); block = []; };
  for (const raw of String(body).split(/\r?\n/)) { const t = raw.replace(/\s+$/, "");
    if (/^\s*#/.test(t)) { flush(); label = t.replace(/^\s*#+\s*/, ""); continue; } if (!t.trim()) { flush(); continue; }
    const ly = t.replace(/\[[^\]]*\]/g, "").replace(/\s+/g, " ").trim(); if (!ly) continue;
    const toks = t.trim().split(/\s+/).filter(x => !/^(\||\/|-)$/.test(x)); if (!/\[/.test(t) && toks.length && toks.every(x => CHORD_TOK.test(x))) continue;
    block.push(ly); }
  flush(); return out;
}
async function projNav(d: number, kind: string, P0?: any): Promise<any | null> {
  const P: any = P0 ?? PROJ; if (P.mode !== "text") return null;
  if (P.media?.id) { const n = P.media.n + d; if (n >= 1 && n <= P.media.total && medioExists(P.media.id, n)) return { ...P, media: { ...P.media, n }, idx: n - 1 };
    /* Al terminar un archivo pasa al siguiente (o al anterior) de la lista de Medios */
    const L = (await mediosList(db)).filter((m: any) => m.status !== "converting" && m.status !== "error" && m.pages > 0); const i = L.findIndex((m: any) => m.id === P.media.id); const m = i < 0 ? null : L[i + Math.sign(d)];
    if (!m) return null; const k = d > 0 ? 1 : m.pages; if (!medioExists(m.id, k)) return null;
    return { ...P, title: m.title, media: { id: m.id, n: k, total: m.pages, title: m.title }, idx: k - 1, total: m.pages }; }
  if (P.sermon?.id) {
    /* Cita pegada en Texto: trae sus párrafos consigo (no está en la biblioteca) */
    let s: any, paras: any[];
    if (Array.isArray(P.sermon.paras) && P.sermon.paras.length) { paras = P.sermon.paras; s = { id: P.sermon.id }; }
    else { s = await sermonById(P.sermon.id); if (!s) return null; paras = s.paras || []; }
    const inline = Array.isArray(P.sermon.paras) && P.sermon.paras.length > 0;
    let pi = P.sermon.p, part = P.sermon.part || 0;
    /* Si se empezó desde una palabra (Ctrl+clic), ese párrafo se muestra desde ahí; los demás, completos */
    const p0 = P.sermon.p, from0 = Number(P.sermon.from) || 0; const TX = (i: number) => (i === p0 && from0 > 0 ? "…" + String(paras[i]?.t || "").slice(from0) : paras[i]?.t || "");
    const FR = (i: number) => (i === p0 ? from0 : 0); const HL = (i: number) => (inline ? paras[i]?.hl : i === p0 ? P.sermon.hl : undefined);
    if (kind === "glide") { /* bajada suave: un tercio de pantalla por movimiento de la rueda */
      const st0 = msStepsSrv(TX(pi)); let sc = (P.sc || 0) + d / (Math.max(st0, 1) * 3);
      if (sc > 1.001) { if (pi + 1 >= paras.length) return null; pi++; sc = 0; } else if (sc < -0.001) { if (pi - 1 < 0) return null; pi--; sc = 1; }
      sc = Math.max(0, Math.min(1, sc)); const st1 = msStepsSrv(TX(pi));
      return { ...P, text: TX(pi), num: paras[pi].n, sc, auto: 0, idx: pi, glide: true, sermon: { ...P.sermon, id: s.id || P.sermon.id, p: pi, part: Math.round(sc * st1), from: FR(pi), hl: HL(pi) } };
    }
    if (kind === "scroll") { const steps = msStepsSrv(TX(pi)); if (part + d >= 0 && part + d <= steps) part += d; else { pi += d; if (pi < 0 || pi >= paras.length) return null; part = d > 0 ? 0 : msStepsSrv(TX(pi)); } }
    else { pi += d; if (pi < 0 || pi >= paras.length) return null; part = 0; }
    const steps = msStepsSrv(TX(pi));
    return { ...P, text: TX(pi), num: paras[pi].n, sc: steps ? part / steps : 0, auto: 0, idx: pi, sermon: { ...P.sermon, id: s.id || P.sermon.id, p: pi, part, from: FR(pi), hl: HL(pi) } };
  }
  if (P.bible && Number.isInteger(P.bible.b)) {
    const B = bibleData(P.label === "RV1909" ? "RV1909" : "RVR1960") || bibleData("RV1909"); if (!B) return null; const books = B.books;
    let { b, c, v } = P.bible; v += d;
    if (v >= books[b][3][c].length) { if (c + 1 < books[b][3].length) { c++; v = 0; } else if (b + 1 < books.length) { b++; c = 0; v = 0; } else return null; }
    if (v < 0) { if (c > 0) { c--; v = books[b][3][c].length - 1; } else if (b > 0) { b--; c = books[b][3].length - 1; v = books[b][3][c].length - 1; } else return null; }
    const ref = `${books[b][1]} ${c + 1}:${v + 1}`;
    return { ...P, title: ref, text: books[b][3][c][v] || "", ref: `${ref} · ${B.id}`, label: B.id, idx: v, total: books[b][3][c].length, bible: { b, c, v } };
  }
  if (P.songId) {
    const r = await db`SELECT data FROM docs WHERE col = 'songs' AND id = ${P.songId}`; if (!r[0]) return null; const sl = songSlides(parseJ(r[0].data)); const i = (P.idx || 0) + d;
    if (i < 0 || i >= sl.length) return null; return { ...P, text: sl[i].text, label: sl[i].label, idx: i, total: sl.length };
  }
  return null;
}
const PROJ_HTML = Bun.file(appPath("./public/proyector.html"));
const str = (v: unknown, max: number) => String(v ?? "").slice(0, max);


/* ================= Transcripción de letras ================= */
const TR_VERSION = 4;
const TR_INFLIGHT = new Map<string, Promise<{ body: any; status: number }>>();
/* Frases que los modelos de voz "inventan" cuando hay música sin voz clara */
const TR_FAKE = [
  /iglesia de jesucristo de los santos/i, /santos de los [uú]ltimos d[ií]as/i, /amara\.org/i, /subt[ií]tulos? (realizados|por|hechos|de)/i,
  /gracias por (ver|mirar|escuchar|su atenci[oó]n)/i, /suscr[ií]b/i, /dale (like|me gusta)/i, /no olvides/i, /canal de youtube/i,
  /^\W*(m[uú]sica|music|aplausos|risas|instrumental|silencio)\W*$/i, /www\.|\.com\b/i, /transcri(pci[oó]n|to) (por|de)/i,
];
function trIsFake(t: string) { return TR_FAKE.some(r => r.test(t)); }
function trToks(t: string) { return String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9ñ\s]/g, " ").split(/\s+/).filter(w => w.length > 1); }
/* Prepara el audio para la voz: mono 16 kHz, quita graves y agudos que no son voz, iguala el volumen */
/* Prepara el audio para la voz y lo corta en partes de 30 s: los modelos escuchan mucho mejor el canto en partes cortas */
const TR_CHUNK = 30;
async function trPrepare(path: string): Promise<{ dir: string; files: string[] } | null> {
  const dir = `${TMPD}/tr-${randomBytes(6).toString("hex")}`;
  try {
    mkdirSync(dir, { recursive: true });
    const proc = Bun.spawn(["ffmpeg", "-hide_banner", "-nostdin", "-y", "-i", path, "-vn", "-ac", "1", "-ar", "16000",
      "-af", "highpass=f=80,dynaudnorm=f=250:g=11", "-f", "segment", "-segment_time", String(TR_CHUNK), "-reset_timestamps", "1", "-c:a", "flac", `${dir}/p%03d.flac`], { stdout: "ignore", stderr: "pipe" });
    const code = await proc.exited;
    const files = code === 0 ? [...new Bun.Glob("p*.flac").scanSync(dir)].sort().map(f => `${dir}/${f}`).filter(f => statSync(f).size > 2000) : [];
    if (files.length) return { dir, files };
    console.error("Preparar audio: ffmpeg terminó con", code, await new Response(proc.stderr).text().then(t => t.slice(-300)));
  } catch (e) { console.error("Preparar audio", e); }
  trClean(dir); return null;
}
function trClean(dir: string) { try { for (const f of new Bun.Glob("*").scanSync(dir)) unlinkSync(`${dir}/${f}`); require("node:fs").rmdirSync(dir); } catch {} }
async function trPool<T>(n: number, items: T[], fn: (x: T, i: number) => Promise<any>) {
  const out: any[] = new Array(items.length); let k = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (k < items.length) { const i = k++; out[i] = await fn(items[i], i); } }));
  return out;
}
async function transcribeAudio(o: { song: any; songId: string; audioId: string; entry: any; path: string; mode: string; key: string; cached: any; userName: string }): Promise<{ body: any; status: number }> {
  const { song, songId, audioId, entry, mode, key, cached } = o;
  const base = Bun.env.OPENAI_BASE_URL ?? "https://api.openai.com";
  const known = String(song.body || song.bodyPro || "").replace(/\[[^\]]*\]/g, "").replace(/^#.*$/gm, "").replace(/\s+/g, " ").trim();
  /* Pista: que es una canción cantada (sin temas de iglesia, que hacen inventar frases) */
  const context = known ? `Letra de la canción: ${known}`.slice(0, 800) : "Letra de una canción cantada en español, con estrofas y coros.";
  const fail = (r: Response, t: string) => { console.error("Transcripción falló", r.status, t.slice(0, 300)); return { body: { error: r.status === 401 ? "bad_key" : r.status === 429 ? "quota" : "service" }, status: 502 }; };
  const prep = await trPrepare(o.path);
  const parts = prep ? prep.files : [o.path];
  const offs = parts.map((_, i) => prep ? i * TR_CHUNK : 0);
  let hardFail: any = null;
  try {
    /* 1. Tiempos de cada palabra (whisper-1), parte por parte, descartando lo que no es voz */
    let timing: any = cached && cached.v === TR_VERSION && cached.words ? { words: cached.words, segments: cached.segments, duration: cached.duration, whisperText: cached.whisperText ?? "" } : null;
    if (!timing) {
      let dropped = 0;
      const res = await trPool(4, parts, async (f, i) => {
        const fd = new FormData();
        fd.append("file", Bun.file(f), prep ? `p${i}.flac` : audioId); fd.append("model", "whisper-1"); fd.append("language", "es");
        fd.append("response_format", "verbose_json"); fd.append("timestamp_granularities[]", "word"); fd.append("timestamp_granularities[]", "segment");
        fd.append("prompt", context.slice(0, 600));
        const r = await fetch(`${base}/v1/audio/transcriptions`, { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: fd });
        if (!r.ok) { const t = await r.text(); if (r.status === 401 || r.status === 429) hardFail = fail(r, t); else console.error("whisper parte", i, r.status, t.slice(0, 200)); return null; }
        return r.json();
      });
      if (hardFail) return hardFail;
      const words: any[] = [], segments: any[] = []; let prev = "";
      res.forEach((out: any, i: number) => { if (!out) return; const off = offs[i];
        const segs = (out.segments ?? []).filter((g: any) => {
          const t = String(g.text ?? "").trim(); const n = trToks(t).join(" ");
          const bad = !n || trIsFake(t) || ((g.no_speech_prob ?? 0) > 0.8 && (g.avg_logprob ?? 0) < -0.8) || (g.compression_ratio ?? 0) > 2.6;
          const rep = n && n === prev; if (n) prev = n;
          if (bad) dropped++;
          return !bad && !(rep && (g.end - g.start) < 1);
        });
        for (const g of segs) segments.push({ t: String(g.text ?? "").trim(), s: Math.round((g.start + off) * 100) / 100, e: Math.round((g.end + off) * 100) / 100 });
        for (const w of out.words ?? []) if (segs.some((g: any) => w.start >= g.start - 0.1 && w.start < g.end + 0.1)) words.push({ w: w.word, s: Math.round((w.start + off) * 100) / 100, e: Math.round((w.end + off) * 100) / 100 });
      });
      const dur = prep ? offs[offs.length - 1] + (res[res.length - 1]?.duration ?? TR_CHUNK) : (res[0]?.duration ?? 0);
      timing = { duration: dur || entry.duration || 0, words, segments, whisperText: segments.map((g: any) => g.t).join(" ") };
      console.log("Transcripción whisper:", parts.length, "partes,", segments.length, "segmentos,", words.length, "palabras, descartados", dropped);
    }
    const data: any = { v: TR_VERSION, ...timing, songId, by: o.userName, at: Date.now() };
    if (mode === "full") {
      /* 2. Texto preciso (modelo nuevo), también limpio de frases inventadas */
      let precise = "";
      for (const model of ["gpt-transcribe", "gpt-4o-transcribe"]) {
        let bad = false;
        const texts = await trPool(4, parts, async (f, i) => {
          const fd = new FormData();
          fd.append("file", Bun.file(f), prep ? `p${i}.flac` : audioId); fd.append("model", model); fd.append("prompt", context);
          if (model === "gpt-transcribe") { fd.append("languages[]", "es"); for (const k of ["Dios", "Jesús", "Señor", "Jehová", "Cristo", "Espíritu Santo", "aleluya", "Cordero", "Sion", "Rey de reyes"]) fd.append("keywords[]", k); }
          else fd.append("language", "es");
          const r = await fetch(`${base}/v1/audio/transcriptions`, { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: fd });
          if (r.ok) { const j: any = await r.json(); return String(j.text ?? ""); }
          const t = await r.text(); console.error("Modelo de transcripción", model, "parte", i, r.status, t.slice(0, 200));
          if (r.status === 401 || r.status === 429) hardFail = fail(r, t); else bad = true;
          return "";
        });
        if (hardFail) return hardFail;
        if (bad && texts.every((t: string) => !t)) continue;
        precise = texts.map((t: string) => t.trim()).filter(Boolean).join("\n"); data.preciseModel = model; break;
      }
      precise = precise.split(/(?<=[.!?¡¿\n])\s+/).filter(x => !trIsFake(x)).join(" ").trim();
      data.text = precise || timing.whisperText || "";
      if (trToks(data.text).length < 4) { data.structured = { title: "", model: "", sections: [], empty: true }; }
      else {
        /* 3. Revisión: une las dos versiones, quita lo inventado y ordena estrofas y coros */
        const timed = timing.segments.map((g: any) => `[${g.s.toFixed(1)}] ${g.t}`).join("\n").slice(0, 12000);
        const sys = `Eres un editor experto en letras de alabanzas cristianas en español. Recibes dos transcripciones automáticas e independientes de la MISMA grabación cantada:
A) TEXTO PRECISO: el más confiable para las palabras, pero sin tiempos.
B) SEGMENTOS CON TIEMPO (en segundos): sirven para el orden y los tiempos, pero tienen más errores y a veces frases inventadas.
Tu trabajo es devolver la letra tal como se canta en la grabación.
Reglas:
- La letra sale del TEXTO PRECISO. Una frase que aparece solo en B y no en A probablemente es inventada: descártala.
- Los modelos de voz a veces inventan frases cuando hay música sin voz clara, por ejemplo "La Iglesia de Jesucristo de los Santos de los Últimos Días", "Subtítulos realizados por...", "Gracias por ver", "Suscríbete". Elimina esas frases y cualquier otra que no tenga sentido como letra de la canción.
- Corrige una palabra solo cuando el error es evidente por el sentido de la frase o la rima. No inventes versos, no completes partes que no se oyen y no cambies el estilo.
- Divide en líneas como frases musicales (normalmente de 4 a 10 palabras). Mayúscula al inicio de cada línea y en los nombres de Dios; tildes correctas; sin punto final.
- Agrupa en secciones en el orden en que se cantan, incluidas las repeticiones: "Estrofa I", "Estrofa II", ..., "Pre-coro", "Coro", "Puente", "Final". La parte que se repite con la misma letra es el "Coro".
- Para cada línea pon "start": el segundo en que empieza, tomado del segmento de B que mejor coincide (null si no hay).
- Propón un título corto (normalmente la frase principal del coro).
- Si casi nada se entiende como letra cantada, devuelve "sections": [].
Responde SOLO un JSON: {"title": string, "sections": [{"label": string, "lines": [{"text": string, "start": number|null}]}]}`;
        const userMsg = `TÍTULO CONOCIDO: ${song.title && !song.titleAuto ? song.title : "(desconocido)"}\n\nA) TEXTO PRECISO:\n${data.text.slice(0, 8000)}\n\nB) SEGMENTOS CON TIEMPO:\n${timed || "(ninguno)"}`;
        const pTok = new Set([...trToks(precise), ...trToks(timing.whisperText || "")]);
        for (const model of ["gpt-5", "gpt-5-mini", "gpt-4.1", "gpt-4o-mini"]) {
          const body: any = { model, response_format: { type: "json_object" }, messages: [{ role: "system", content: sys }, { role: "user", content: userMsg }] };
          if (model.startsWith("gpt-5")) body.reasoning_effort = "low";
          const r = await fetch(`${base}/v1/chat/completions`, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
          if (!r.ok) { const t = await r.text(); console.error("Revisión", model, r.status, t.slice(0, 200)); if (r.status === 401 || r.status === 429) break; continue; }
          try {
            const j: any = await r.json(); const st = JSON.parse(j.choices?.[0]?.message?.content ?? "{}");
            if (Array.isArray(st.sections)) {
              /* Control final: cada línea tiene que estar respaldada por el texto preciso */
              const ok = (t: string) => { if (trIsFake(t)) return false; const w = trToks(t); if (!w.length) return false; if (!pTok.size) return true; return w.filter(x => pTok.has(x)).length / w.length >= 0.4; };
              data.structured = { title: String(st.title ?? "").slice(0, 100), model,
                sections: st.sections.slice(0, 40).map((x: any) => ({ label: String(x.label ?? "").slice(0, 40), lines: (Array.isArray(x.lines) ? x.lines : []).slice(0, 40).map((l: any) => ({ text: String(l.text ?? l ?? "").slice(0, 200).trim(), start: l.start != null && Number.isFinite(+l.start) ? +l.start : null })).filter((l: any) => l.text && ok(l.text)) })).filter((x: any) => x.lines.length) };
              if (trIsFake(data.structured.title)) data.structured.title = "";
              if (!data.structured.sections.length) data.structured.empty = true;
              break;
            }
          } catch (e) { console.error("Revisión: respuesta no válida", model); }
        }
      }
    }
    await db`INSERT INTO docs (col, id, data, updated_at) VALUES ('transcripts', ${audioId}, ${JSON.stringify(data)}::jsonb, ${Date.now()})
             ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
    console.log("Transcripción", mode, songId, audioId, Math.round(data.duration), "s,", (data.text || "").length, "letras de texto,", data.structured ? data.structured.sections.reduce((n: number, x: any) => n + x.lines.length, 0) + " líneas" : "", "por", o.userName, data.structured ? "con revisión " + (data.structured.model || "-") + (data.structured.empty ? " (sin letra clara)" : "") : "sin revisión");
    return { body: data, status: 200 };
  } finally { if (prep) trClean(prep.dir); }
}

const BUILD = String(Date.now());
/* ---- Versión de escritorio (DESKTOP=1): primer arranque y sincronización con la nube ---- */
let DK: any = null;
const CUENTAS = { db, json: (d: unknown, s = 200) => json(d, s), publicUser: (u: any) => publicUser(u),
  ip: (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local", church: () => CFG.name, desktop: !!Bun.env.DESKTOP,
  source: (Bun.env.VDN_SOURCE || "https://vozdelanovia.com").replace(/\/+$/, ""),
  webId: async () => DK ? String((await DK.authCfg()).webId || "") : (Bun.env.GOOGLE_WEB_ID || ""),
  mailOn: async () => DK ? !!(await DK.authCfg()).mail : !!Bun.env.RESEND_KEY };
if (Bun.env.DESKTOP === "1") {
  DK = await import("./desktop/sync.ts");
  await DK.desktopInit({ db, json, publicUser, resetIndex, appDir: Bun.env.APP_DIR ?? ".", dataDir: AUDIO_DIR.replace(/\/audio\/?$/, ""), brandDir: BRAND_DIR, fondosDir: FONDOS_DIR,
    setRvr: (gz: Uint8Array | null) => { RVR1960 = gz; delete BIBLES.RVR1960; }, setCfg: (c: any) => { CFG = { ...CHURCH_DEFAULT, ...c }; }, setStyle: (st: any) => { STYLE = { ...STYLE_DEFAULT, ...st }; } });
}

/* Gráficos OBS: canal independiente; no modifica PROJ, STYLE ni la salida del templo. */
const GFX_FONTS = new Set(["Segoe UI","Arial","Georgia","Montserrat","Oswald","Cinzel","Playfair Display","Merriweather Sans","Barlow Semi Condensed","Bebas Neue"]);
const GFX_DESIGN = {"logoScale":100,"titleScale":100,"subScale":100,"cornerScale":100,"marginX":76,"marginY":72,"fontName":"Montserrat","fontSub":"Montserrat","nameSize":46,"subSize":23,"nameColor":"#ffffff","subColor":"#d8b66d","barColor":"#141a26","barOpacity":96,"fade":24,"barHeight":122,"letterSpace":1.2,"align":"center","weight":700,"upperSub":true,"anim":"desplegar","tpl":"cinta","radius":0,"accentOpacity":100,"circleColor":"#141a26","circleOpacity":85,"panelColor":"#f2f5f9","panelOpacity":100,"unitDX":0,"unitDY":0,"logoDX":0,"logoDY":0,"textDX":0,"textDY":0};
type Gfx = { logoScale: number; titleScale: number; subScale: number; cornerScale: number; marginX: number; marginY: number; fontName: string; fontSub: string; nameSize: number; subSize: number; nameColor: string; subColor: string; barColor: string; barOpacity: number; fade: number; barHeight: number; letterSpace: number; align: string; weight: number; upperSub: boolean; anim: string; tpl: string; radius: number; accentOpacity: number; circleColor: string; circleOpacity: number; panelColor: string; panelOpacity: number; unitDX: number; unitDY: number; logoDX: number; logoDY: number; textDX: number; textDY: number; name: string; subtitle: string; logo: boolean; corner: boolean; title: boolean; logoUrl: string; color: string; size: number; width: number; position: string; duration: number; until: number; trigger: number; revision: number };
const gfxDefault = (): Gfx => ({ ...GFX_DESIGN, name: "", subtitle: CFG.name, logo: true, corner: false, title: false, logoUrl: "", color: "#d8b66d", size: 100, width: 1100, position: "bottom-left", duration: 10, until: 0, trigger: 0, revision: 0 });
const GFX_LIVE = gfxDefault(), GFX_TEST = gfxDefault();
try { const r = await db`SELECT data FROM docs WHERE col = 'settings' AND id = 'obs-graphics'`; const v = r[0] && parseJ(r[0].data); if (typeof v?.logoUrl === "string" && /^\/marca\/logo-[a-f0-9]{12}\.png$/.test(v.logoUrl)) GFX_LIVE.logoUrl = GFX_TEST.logoUrl = v.logoUrl; } catch {}
function gfxView(g: Gfx) {
  if (g.title && g.until && Date.now() >= g.until) { g.title = false; g.until = 0; g.revision++; }
  return { ...g, logoUrl: g.logoUrl || STYLE.logo || CFG.logo, church: CFG.name };
}
function gfxUpdate(g: Gfx, b: any) {
  if (!b || typeof b !== "object") return;
  for (const k of ["name", "subtitle"] as const) if (typeof b[k] === "string") g[k] = b[k].slice(0, 140);
  for (const k of ["logo", "corner"] as const) if (typeof b[k] === "boolean") g[k] = b[k];
  if (typeof b.color === "string" && /^#[0-9a-f]{6}$/i.test(b.color)) g.color = b.color;
  if (["bottom-left","bottom-right","top-left","top-right"].includes(b.position)) g.position = b.position;
  for (const [k, min, max] of [["size",25,200],["width",350,1750],["duration",0,3600]] as const) if (typeof b[k] === "number" && Number.isFinite(b[k])) g[k] = Math.round(Math.max(min, Math.min(max,b[k])));
  for (const k of ["fontName","fontSub"] as const) if (GFX_FONTS.has(b[k])) g[k] = b[k];
  for (const k of ["nameColor","subColor","barColor","circleColor","panelColor"] as const) if (typeof b[k] === "string" && /^#[0-9a-f]{6}$/i.test(b[k])) g[k] = b[k];
  for (const [k,min,max] of [["nameSize",26,92],["subSize",14,46],["logoScale",25,200],["titleScale",25,200],["subScale",25,200],["cornerScale",25,200],["marginX",0,300],["marginY",0,300],["barOpacity",0,100],["fade",0,45],["accentOpacity",0,100],["circleOpacity",0,100],["panelOpacity",0,100],["barHeight",60,330],["letterSpace",0,4],["unitDX",-1900,1900],["unitDY",-1080,1080],["logoDX",-1000,1000],["logoDY",-700,700],["textDX",-1000,1000],["textDY",-700,700]] as const) if (typeof b[k] === "number" && Number.isFinite(b[k])) g[k] = Math.round(Math.min(max,Math.max(min,b[k]))*10)/10;
  if (["center","left","right"].includes(b.align)) g.align = b.align;
  if ([400,500,600,700,800].includes(b.weight)) g.weight = b.weight;
  if (typeof b.upperSub === "boolean") g.upperSub = b.upperSub;
  if (["desplegar","deslizar","fundido","centro","rebote","subir"].includes(b.anim)) g.anim = b.anim;
  if (["cinta","minimal","caja","pastilla","noticiero","centrado","deportivo","capas","angular"].includes(b.tpl)) g.tpl = b.tpl;
  if (typeof b.radius === "number" && Number.isFinite(b.radius)) g.radius = Math.round(Math.max(0, Math.min(60, b.radius)));
  if (b.action === "show" && (g.name.trim() || g.subtitle.trim())) { g.logo = true; g.title = true; g.trigger++; g.until = g.duration ? Date.now() + g.duration * 1000 : 0; }
  if (b.action === "hide" || b.action === "clear") { g.title = false; g.until = 0; }
  if (b.action === "clear") { g.logo = false; g.corner = false; }
  if (b.action === "logo") { g.logo = b.logo !== false; if (!g.logo && !g.title) g.corner = false; }
  g.revision++;
}

const SERVER = Bun.serve({
  maxRequestBodySize: (Bun.env.DESKTOP ? 2100 : 520) * 1024 * 1024,
  port: Number(Bun.env.PORT ?? 3000),
  async fetch(req, server) { const __res = await (async () => {
    const url = new URL(req.url);
    /* www.vozdelanovia.com → vozdelanovia.com (una sola dirección; la sesión guardada no se separa) */
    if ((req.headers.get("host") || "").toLowerCase().startsWith("www.vozdelanovia.com")) return Response.redirect("https://vozdelanovia.com" + url.pathname + url.search, 301);
    /* vozdelanovia.com es la casa de todos (bienvenida, descargas, Mi iglesia). La nube del Tabernáculo Shalom Adonai
       está en shalom.vozdelanovia.com: lo que sea de la app (pantallas, enlaces de programas, la app instalada) se manda allá. */
    if (Bun.env.ROOT_LANDING === "1" && (req.headers.get("host") || "").toLowerCase().split(":")[0] === "vozdelanovia.com") {
      const pp = url.pathname;
      if ((pp === "/" || pp === "/index.html") && !url.search) return new Response(await Bun.file(appPath("./public/bienvenida.html")).text(), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (pp === "/" || pp === "/index.html" || pp === "/proyector" || pp === "/obs" || pp === "/equipo" || /^\/obs-graficos/.test(pp)) return Response.redirect("https://shalom.vozdelanovia.com" + (pp === "/index.html" ? "/" : pp) + url.search, 302);
    }
    /* Versión en inglés: la portada es la bienvenida; la app de la nube queda en /?app */
    if (EN && !Bun.env.DESKTOP && (url.pathname === "/" || url.pathname === "/index.html") && !url.search) return new Response(await Bun.file(appPath("./public/bienvenida.html")).text(), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
    if (EN && url.pathname === "/novedades.json") return json([]);
    const p = url.pathname;
    try {
      if (DK) { const dr = await DK.desktopRoute(req, p); if (dr) return dr; }
      if (p === "/api/proyector/estilo" && req.method === "GET") return json(STYLE);
      if (p.startsWith("/libro/")) { const lr = await librosRoute(req, url, p, null, db); if (lr) return lr; }
      if (p.startsWith("/medio/")) { const mr = await mediosRoute(req, p, null, db); if (mr) return mr; }
      const mk = p.match(/^\/marca\/(logo-[a-z0-9]{4,16}\.png)$/);
      if (mk) { const f = `${BRAND_DIR}/${mk[1]}`; return existsSync(f) ? new Response(Bun.file(f), { headers: { "content-type": "image/png", "cache-control": "public, max-age=31536000, immutable" } }) : new Response("", { status: 404 }); }
      const fv = p.match(/^\/fondo\/([a-f0-9]{24})\.(mp4|webm)$/);
      if (fv && (req.method === "GET" || req.method === "HEAD")) return rangeFile(req, `${FONDOS_DIR}/${fv[1]}.${fv[2]}`, fv[2] === "mp4" ? "video/mp4" : "video/webm");
      const fm = p.match(/^\/fondo\/([a-f0-9]{24})\.jpg$/);
      if (fm) { const f = `${FONDOS_DIR}/${fm[1]}.jpg`; return existsSync(f) ? new Response(Bun.file(f), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } }) : new Response("", { status: 404 }); }
      if (p === "/biblia/versiones" && EN) return json({ versions: [{ id: "KJV", name: "King James Version", url: "/biblia/kjv.json" }] });
      if (p === "/biblia/kjv.json") return new Response(Bun.file(appPath("./public/biblia/kjv.json.gz")), { headers: { "content-type": "application/json; charset=utf-8", "content-encoding": "gzip", "cache-control": "public, max-age=86400" } });
      if (p === "/biblia/versiones") return json({ versions: [...(RVR1960 ? [{ id: "RVR1960", name: "Reina-Valera 1960", url: "/biblia/rvr1960.json" }] : []), { id: "RV1909", name: "Reina-Valera 1909", url: "/biblia/rv1909.json" }, { id: "KJV", name: "King James (inglés)", url: "/biblia/kjv.json" }] });
      if (p === "/biblia/rvr1960.json") return RVR1960 ? new Response(RVR1960, { headers: { "content-type": "application/json; charset=utf-8", "content-encoding": "gzip", "cache-control": "public, max-age=86400" } }) : json({ error: "not_found" }, 404);
      if (p === "/biblia/rv1909.json") return new Response(Bun.file(appPath("./public/biblia/rv1909.json.gz")), { headers: { "content-type": "application/json; charset=utf-8", "content-encoding": "gzip", "cache-control": "public, max-age=86400" } });
      if (p === "/manifest.webmanifest") return new Response(Bun.file(appPath("./public/manifest.webmanifest")), { headers: { "content-type": "application/manifest+json", "cache-control": "no-cache" } });
      if (p === "/sw.js") return new Response(Bun.file(appPath("./public/sw.js")), { headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-cache", "service-worker-allowed": "/" } });
      /* Descargas: siempre la última versión publicada */
      const DL: Record<string, string> = { windows: "VozDeLaNovia-Setup.exe", "windows-portatil": "VozDeLaNovia.exe", mac: "VozDeLaNovia-Mac-AppleSilicon.dmg", "mac-intel": "VozDeLaNovia-Mac-Intel.dmg", android: "VozDeLaNovia-Android.apk" };
      const dlm = p.match(/^\/dl\/([a-z-]+)$/); if (dlm && DL[dlm[1]]) return Response.redirect(`https://github.com/josejaimes1992/voz-de-la-novia/releases/latest/download/${DL[dlm[1]]}`, 302);
      if (p === "/mac" || p === "/android" || p === "/iphone" || p === "/descargas") return Response.redirect("/descargar", 302);
      /* Google Drive de cada iglesia: IDs públicos de la app (el "secreto" de escritorio no es secreto para Google en apps instaladas) */
      if (p === "/api/google/config") return json({ desktopId: Bun.env.GOOGLE_DESKTOP_ID || "", desktopSecret: Bun.env.GOOGLE_DESKTOP_SECRET || "", webId: Bun.env.GOOGLE_WEB_ID || "", mail: !!Bun.env.RESEND_KEY });
      if (/^\/unirme\/[A-Za-z0-9_-]{4,20}$/.test(p) && !Bun.env.DESKTOP) return new Response(Bun.file(appPath("./public/unirme.html")), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (p === "/panel" && !Bun.env.DESKTOP) return new Response(Bun.file(appPath("./public/panel.html")), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (p === "/mi-iglesia/app") return new Response(DRIVE_HTML, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (p === "/mi-iglesia") return new Response(await Bun.file(appPath("./public/mi-iglesia.html")).text(), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (p === "/mi-iglesia.webmanifest") return new Response(Bun.file(appPath("./public/mi-iglesia.webmanifest")), { headers: { "content-type": "application/manifest+json", "cache-control": "no-cache" } });
      if (p === "/equipo") return new Response(await Bun.file(appPath("./public/equipo.html")).text(), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (p === "/privacidad" || p === "/terminos") return new Response(await Bun.file(appPath(`./public${p}.html`)).text(), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (p === "/bienvenida" || p === "/bienvenida.html") return new Response(await Bun.file(appPath("./public/bienvenida.html")).text(), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (p === "/descargar" || p === "/windows") return new Response(await Bun.file(appPath("./public/descargar.html")).text(), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (p === "/instalar" || p === "/instalar.html" || p === "/app") return new Response(brandHtml(await Bun.file(appPath("./public/instalar.html")).text()), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (p === "/" || p === "/index.html") return new Response(DK ? DK.desktopHtml(brandHtml(HTML)) : brandHtml(HTML), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (p === "/healthz") return new Response("ok");
      /* La app del teléfono busca la PC de la iglesia en el Wi-Fi: responde quién es (sin datos privados) */
      if (p === "/api/diag" && req.method === "POST") { const b: any = await req.json().catch(() => ({})); console.log("DIAG", JSON.stringify({ k: String(b.k || "").slice(0, 20), types: Array.isArray(b.types) ? b.types.slice(0, 10) : [], html: String(b.html || "").slice(0, 6000), plain: String(b.plain || "").slice(0, 600) })); return json({ ok: true }); }
      if (p === "/api/hola") return new Response(JSON.stringify({ app: "voz-de-la-novia", church: CFG.name, desktop: !!DK }), { headers: { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "no-store" } });
      if (p === "/obs/graficos") return new Response(Bun.file(appPath("./public/obs-graficos.html")), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store, no-cache, must-revalidate" } });
      if (p === "/api/obs/graficos" && req.method === "GET") return json(gfxView(url.searchParams.get("prueba") === "1" ? GFX_TEST : GFX_LIVE));
      if (p === "/obs") return new Response(Bun.file(appPath("./public/obs.html")), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (p === "/proyector") return new Response(brandHtml(await PROJ_HTML.text()), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (p === "/ws/equipo") {
        const t = url.searchParams.get("t") ?? ""; const u = t ? await currentUser(new Request(url, { headers: { authorization: "Bearer " + t } })) : null;
        if (!u) return new Response("unauthorized", { status: 401 });
        if (server.upgrade(req, { data: { team: true, uid: u.id } })) return undefined as unknown as Response;
        return new Response("Se esperaba WebSocket", { status: 400 });
      }
      if (p === "/ws/proyector") {
        if (server.upgrade(req, { data: { test: url.searchParams.get("prueba") === "1" } })) return undefined as unknown as Response;
        return new Response("Se esperaba WebSocket", { status: 400 });
      }
      const C = url.searchParams.get("prueba") === "1" ? CH_TEST : CH_LIVE;
      if (p === "/api/proyector" && req.method === "GET") return json(C.P);
      if (p === "/logo.jpg") return new Response(LOGO, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400" } });
      /* Sonidos grabados de guitarra y piano (FluidR3, CC BY 3.0) */
      const snd = p.match(/^\/sonidos\/(guitarra|guitarra-nylon|piano)\.json$/);
      if (snd) return new Response(Bun.file(appPath("./public/sonidos/" + snd[1] + ".json")), { headers: { "content-type": "application/json", "cache-control": "public, max-age=2592000, immutable" } });
      if (STATIC[p]) return new Response(Bun.file(appPath("./public" + p)), { headers: { "content-type": STATIC[p], "cache-control": "public, max-age=3600" } });
      if (/^\/landing\/[a-z0-9-]+\.(webp|jpg)$/.test(p)) { const f = Bun.file(appPath("./public" + p)); if (await f.exists()) return new Response(f, { headers: { "content-type": p.endsWith(".jpg") ? "image/jpeg" : "image/webp", "cache-control": "public, max-age=86400" } }); }

      const am = p.match(/^\/audio\/([^/]+)$/);
      if (am && (req.method === "GET" || req.method === "HEAD")) {
        if (!AUDIO_RE.test(am[1])) return new Response("No encontrado", { status: 404 });
        const path = `${AUDIO_DIR}/${am[1]}`; if (!existsSync(path)) return new Response("No encontrado", { status: 404 });
        const size = statSync(path).size; const type = AUDIO_MIME[am[1].split(".").pop()!] ?? "application/octet-stream";
        const range = req.headers.get("range"); const file = Bun.file(path);
        const base = { "accept-ranges": "bytes", "content-type": type, "cache-control": "public, max-age=604800, immutable" };
        const rm = range && /^bytes=(\d*)-(\d*)$/.exec(range);
        if (rm) {
          let start = rm[1] ? Number(rm[1]) : size - Number(rm[2]); let end = rm[1] && rm[2] ? Number(rm[2]) : size - 1;
          if (!rm[1] && rm[2]) end = size - 1; start = Math.max(0, start); end = Math.min(size - 1, end);
          if (start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
          return new Response(req.method === "HEAD" ? null : file.slice(start, end + 1), { status: 206, headers: { ...base, "content-range": `bytes ${start}-${end}/${size}`, "content-length": String(end - start + 1) } });
        }
        return new Response(req.method === "HEAD" ? null : file, { headers: { ...base, "content-length": String(size) } });
      }
      if (p === "/api/data" && req.method === "GET") {
        const rows = await db`SELECT col, id, data FROM docs WHERE col IN ('songs', 'programs', 'playlists')`;
        const u = await currentUser(req);
        const out: Record<string, unknown[]> = { songs: [], programs: [], playlists: [] };
        /* Los programas son privados: cada usuario ve solo los suyos (y los antiguos sin dueño) */
        for (const r of rows) { const d = parseJ(r.data); if (r.col === "programs" && (!u || (d.ownerId != null && d.ownerId !== u.id))) continue; if (r.col === "playlists" && (!u || d.ownerId !== u.id)) continue; if (out[r.col]) out[r.col].push({ ...d, id: r.id }); }
        return json(out);
      }

      /* ---- Sesión ---- */
      if (p === "/api/login" && req.method === "POST") {
        const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? server.requestIP(req)?.address ?? "?";
        const now = Date.now(); const a = attempts.get(ip);
        if (a && now - a.t < 10 * 60_000 && a.n >= 10) return json({ error: "too_many" }, 429);
        const body = await req.json().catch(() => ({}));
        const username = String(body.username ?? "").trim().toLowerCase();
        const rows = username.includes("@") ? (await userByEmail(db, username).then(u => u && u.active ? [u] : [])) : USER_RE.test(username) ? await db`SELECT * FROM users WHERE username = ${username} AND active = true` : [];
        const ok = rows[0] && typeof body.password === "string" && await Bun.password.verify(body.password, rows[0].pass_hash);
        if (!ok) {
          attempts.set(ip, { n: a && now - a.t < 10 * 60_000 ? a.n + 1 : 1, t: a && now - a.t < 10 * 60_000 ? a.t : now });
          return json({ error: "bad_login" }, 403);
        }
        attempts.delete(ip);
        const token = randomBytes(32).toString("hex");
        await db`INSERT INTO sessions (token, user_id, created_at) VALUES (${token}, ${rows[0].id}, ${now})`;
        return json({ token, user: publicUser(rows[0]) });
      }
      if (!Bun.env.DESKTOP) { const rr = await registroRoute(req, p, { db, ip: CUENTAS.ip, webId: CUENTAS.webId, church: () => CFG.name, version: "web" }); if (rr) return rr; }
      { const ar = await ayudaRoute(req, p, { desktop: !!Bun.env.DESKTOP, source: CUENTAS.source, ip: CUENTAS.ip, appPath }, () => CFG.name); if (ar) return ar; }
      { const orr = await ortoRoute(req, p, { desktop: !!Bun.env.DESKTOP, source: CUENTAS.source, ip: CUENTAS.ip, appPath }); if (orr) return orr; }
      /* La ventanita de cuentas de la app de Android (página propia de la app, https://localhost) entra por aquí */
      if (p.startsWith("/api/login/google") && req.headers.get("origin") === "https://localhost") {
        const H = { "access-control-allow-origin": "https://localhost", "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "content-type", "vary": "origin" };
        if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: H });
        const cr = await cuentasRoute(req, p, CUENTAS); if (cr) { const r2 = new Response(cr.body, cr); for (const [k, v] of Object.entries(H)) r2.headers.set(k, v); return r2; } }
      { const cr = await cuentasRoute(req, p, CUENTAS); if (cr) return cr; }
      const user = p.startsWith("/api/") ? await currentUser(req) : null;
      /* Cuenta nueva que espera aprobación: puede ver, pero no cambiar nada */
      if (user && user.role === "pending" && req.method !== "GET" && !["/api/logout", "/api/me", "/api/me/password"].includes(p)) return json({ error: "pending" }, 403);
      if (p === "/api/obs/graficos" && req.method === "POST") {
        if (!user) return json({ error: "unauthorized" }, 401);
        const g = url.searchParams.get("prueba") === "1" ? GFX_TEST : GFX_LIVE;
        gfxUpdate(g, await req.json().catch(() => null)); return json(gfxView(g));
      }
      if (p === "/api/obs/graficos/logo" && req.method === "POST") {
        if (!user) return json({ error: "unauthorized" }, 401);
        const g = url.searchParams.get("prueba") === "1" ? GFX_TEST : GFX_LIVE;
        const buf = new Uint8Array(await req.arrayBuffer());
        if (buf.length > 6_000_000) return json({ error: "too_large" }, 413);
        const sig = [137,80,78,71,13,10,26,10];
        if (buf.length < 33 || !sig.every((v,i)=>buf[i]===v) || String.fromCharCode(...buf.slice(12,16)) !== "IHDR") return json({ error: "Solo PNG válido" }, 415);
        const dims = new DataView(buf.buffer,buf.byteOffset,buf.byteLength); if (!dims.getUint32(16)||!dims.getUint32(20)||dims.getUint32(16)>8192||dims.getUint32(20)>8192) return json({error:"dimensiones inválidas"},400);
        const id = randomBytes(6).toString("hex"), logoUrl = "/marca/logo-"+id+".png";
        await Bun.write(BRAND_DIR + "/logo-"+id+".png", buf);
        if (g === GFX_LIVE) await db`INSERT INTO docs (col,id,data,updated_at) VALUES ('settings','obs-graphics',${JSON.stringify({logoUrl})}::jsonb,${Date.now()}) ON CONFLICT (col,id) DO UPDATE SET data=EXCLUDED.data,updated_at=EXCLUDED.updated_at`;
        g.logoUrl=logoUrl; g.revision++; return json(gfxView(g));
      }
      if (p === "/api/voz" && req.method === "POST") {
        const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "x"; const now = Date.now();
        const lim = VOZ_LIMIT.get(ip); if (lim && now - lim.t < 3600_000 && lim.n >= (user ? 120 : 30)) return json({ error: "limit" }, 429);
        VOZ_LIMIT.set(ip, lim && now - lim.t < 3600_000 ? { n: lim.n + 1, t: lim.t } : { n: 1, t: now });
        const key = Bun.env.OPENAI_API_KEY ?? ""; if (!key) return json({ error: "no_key" }, 503);
        const buf = new Uint8Array(await req.arrayBuffer()); if (buf.length > 3_000_000) return json({ error: "too_large" }, 413); if (buf.length < 500) return json({ error: "empty" }, 400);
        const ct = req.headers.get("content-type") ?? "audio/webm"; const ext = ct.includes("mp4") ? "m4a" : ct.includes("ogg") ? "ogg" : ct.includes("wav") ? "wav" : "webm";
        const fd = new FormData(); fd.append("file", new Blob([buf], { type: ct }), "voz." + ext); fd.append("model", "whisper-1"); fd.append("language", "es");
        fd.append("prompt", "Búsqueda de un cántico, un versículo o una frase. Ejemplos: Cuán grande es Él. Juan 3 16. Salmo 23.");
        const r = await fetch(`${Bun.env.OPENAI_BASE_URL ?? "https://api.openai.com"}/v1/audio/transcriptions`, { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: fd });
        if (!r.ok) { console.error("Voz", r.status, (await r.text()).slice(0, 200)); return json({ error: "service" }, 502); }
        const d: any = await r.json(); return json({ text: String(d.text ?? "").trim().slice(0, 200) });
      }
      if (p.startsWith("/api/libros")) { const lr = await librosRoute(req, url, p, user, db); if (lr) return lr; }
      if (p.startsWith("/api/medios")) { const mr = await mediosRoute(req, p, user, db); if (mr) return mr; }
      /* ---- Mensajes del hermano Branham (solo equipo con sesión) ---- */
      if (p === "/api/biblia/refs" && req.method === "GET") {
        const b = +(url.searchParams.get("b") ?? -1), c = +(url.searchParams.get("c") ?? -1), vq = url.searchParams.get("v");
        if (!(b >= 0 && c >= 0)) return json({ error: "bad" }, 400);
        const R = await refIndex();
        if (vq == null) { const counts: Record<number, number> = {}; for (let v = 0; v < 200; v++) { const a = R.byVerse.get(`${b}.${c}.${v}`); if (a) counts[v] = new Set(a.map(x => x.id + "#" + x.i)).size; } return json({ counts }); }
        const list = R.byVerse.get(`${b}.${c}.${+vq}`) || []; const all = await sermonsAll(db); const byId = new Map(all.map((s: any) => [s.id, s]));
        const refs = list.map(r => { const s: any = byId.get(r.id); if (!s) return null; const t = s.paras[r.i]?.t || ""; return { id: r.id, code: s.code, title: s.title, place: s.place, n: r.n, i: r.i, how: r.how, snip: t.length > 240 ? t.slice(0, 240) + "…" : t }; }).filter(Boolean) as any[];
        refs.sort((x, y) => (x.code || "").localeCompare(y.code || "") || x.i - y.i);
        return json({ refs });
      }
      if (p === "/api/ia/json" && req.method === "POST" && !Bun.env.DESKTOP) { const b: any = await req.json().catch(() => ({})); const sys = String(b.sys || "");
        if (!/sermón|sermon|Biblia|Bible/i.test(sys) || sys.length > 1500) return json({ error: "bad" }, 400);
        const ipk = "ia:" + CUENTAS.ip(req); const now = Date.now(); const arr = (IA_IP.get(ipk) || []).filter((t: number) => now - t < 3600_000); if (arr.length >= 60) return json({ error: "limite" }, 429); arr.push(now); IA_IP.set(ipk, arr);
        const r = await geminiJSON(sys, String(b.u || "").slice(0, 30000), Math.min(800, Number(b.max) || 400)); return r ? json(r) : json({ error: "falla" }, 502); }
      /* Búsqueda profunda en la Biblia (versículo recordado a medias, con faltas o con otras palabras) */
      if (p === "/api/biblia/profunda" && req.method === "GET") { const q = url.searchParams.get("q") ?? ""; const ver = url.searchParams.get("ver") || (RVR1960 ? "RVR1960" : "RV1909");
        const ai = Bun.env.DESKTOP
          ? async (sys: string, u: string, max?: number) => { try { const r = await fetch(CUENTAS.source + "/api/ia/json", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sys, u, max }), signal: AbortSignal.timeout(45000) }); return r.ok ? await r.json() : null; } catch { return null; } }
          : geminiJSON;
        const id = EN ? "KJV" : ver === "KJV" ? "KJV" : ver === "RVR1960" && RVR1960 ? "RVR1960" : "RV1909";
        return json(await bibleDeep(id, bibleData(id), q, { ai, ip: CUENTAS.ip(req), en: EN || id === "KJV" })); }
      if (p.startsWith("/api/sermons")) {
        /* Leer y buscar mensajes es público; importar, editar y borrar requiere usuario */
        if (!user && req.method !== "GET") return json({ error: "unauthorized" }, 401);
        const wantEn = !EN && url.searchParams.get("lang") === "en";
        if (p === "/api/sermons" && req.method === "GET") { if (wantEn || EN) return json({ sermons: wantEn ? englishList(EN_INDEX()) : await sermonList(db) });
          const L = await sermonList(db); let A: Set<string> | null = null;
          if (Bun.env.DESKTOP) { try { const x = await fetch(CUENTAS.source + "/api/sermons/audio-es", { signal: AbortSignal.timeout(8000) }); if (x.ok) A = new Set((await x.json()).codes || []); } catch {} } else A = await esAudioSet();
          return json({ sermons: A ? L.map((s: any) => A!.has(String(s.code || "").toUpperCase()) ? { ...s, audio: true } : s) : L }); }
        if (p === "/api/sermons/audio-es" && req.method === "GET" && !EN && !Bun.env.DESKTOP) return json({ codes: [...await esAudioSet()] });
        if (p === "/api/sermons/search" && req.method === "GET") { const q = url.searchParams.get("q") ?? "";
          if (wantEn && Bun.env.DESKTOP) { try { const r = await fetch(CUENTAS.source + "/api/sermons/search?lang=en&q=" + encodeURIComponent(q), { signal: AbortSignal.timeout(20000) }); if (r.ok) return json(await r.json()); } catch {} }
          return json(await sermonSearch(db, q, wantEn ? "sermons_en" : "sermons")); }
        const enm = p.match(/^\/api\/sermons\/en(?::|%3A)([\w-]{4,12})$/i);
        if (enm && req.method === "GET") { const d = await enDoc(enm[1]); return d ? json(d) : json({ error: "not_found" }, 404); }
        /* Audio original del mensaje (se reproduce directo desde el servidor oficial de branham.org) y marcas de sincronía por párrafo */
        const au = p.match(/^\/api\/sermons\/audio\/([\w-]{6,12})(\/marca)?$/);
        if (au) { const code = au[1].toUpperCase(); const enA = EN || url.searchParams.get("en") === "1"; const sid = (EN || !enA ? "aud-" : "aud-en-") + code;
          if (!au[2] && req.method === "GET") { const esA = !enA && !Bun.env.DESKTOP; let src = enA ? "branham.org" : "Message Hub";
            const aurl = enA ? (await audioMap())[code] || (await audioMap())[code.replace(/[A-Z]$/, "")] || null : esA ? await esAudioUrl(code) : null; if (esA && aurl) src = ES_SRC.get(code) || src; const r = (await db`SELECT data FROM docs WHERE col = 'audiosync' AND id = ${sid}`)[0];
            if (!r && Bun.env.DESKTOP) { try { const x = await fetch(CUENTAS.source + "/api/sermons/audio/" + code + (enA ? "?en=1" : ""), { signal: AbortSignal.timeout(15000) }); if (x.ok) { const j: any = await x.json(); return json({ url: aurl || j.url || null, src: j.src || src, anchors: Array.isArray(j.anchors) ? j.anchors : [], auto: Array.isArray(j.auto) ? j.auto : [], syncing: !!j.syncing, by: j.by || "" }); } } catch {} }
            const d = r ? (typeof r.data === "string" ? JSON.parse(r.data) : r.data) : {};
            const autoOk = Array.isArray(d.auto) && d.autoV === AUTO_V;
            if (aurl && !Bun.env.DESKTOP && !autoOk && !(d.autoErrAt && (d.autoErrAt > (d.autoAt || 0)) && Date.now() - d.autoErrAt < (d.autoErr === "ocupado" ? 1800_000 : 6 * 3600_000))) syncQueue(sid, code, aurl, esA);
            const syncing = SYNC_BUSY === sid || SYNC_Q.some(x => x.sid === sid);
            return json({ url: aurl, src, anchors: Array.isArray(d.a) ? d.a : [], auto: autoOk ? d.auto : (Array.isArray(d.autoPart) && d.autoPartV === AUTO_V ? d.autoPart : []), partial: !autoOk && Array.isArray(d.autoPart) && d.autoPartV === AUTO_V, syncing, by: d.by || "" }); }
          if (au[2] && req.method === "POST") { if (!user) return json({ error: "unauthorized" }, 401); const b: any = await req.json().catch(() => ({}));
            const r = (await db`SELECT data FROM docs WHERE col = 'audiosync' AND id = ${sid}`)[0]; const d = r ? (typeof r.data === "string" ? JSON.parse(r.data) : r.data) : {}; let A: [number, number][] = Array.isArray(d.a) ? d.a : [];
            const i = Math.max(0, Math.floor(Number(b.i) || 0)), t = Math.max(0, Number(b.t) || 0);
            A = A.filter(x => x[0] !== i); if (!b.borrar) A.push([i, Math.round(t * 10) / 10]); A.sort((x, y) => x[0] - y[0]); A = A.filter((x, k) => k === 0 || x[1] > A[k - 1][1]).slice(0, 400);
            await db`INSERT INTO docs (col, id, data, updated_at) VALUES ('audiosync', ${sid}, ${JSON.stringify({ ...d, a: A, by: user.name })}::jsonb, ${Date.now()}) ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
            return json({ anchors: A }); } }
        /* Búsqueda profunda: en la PC se usa la IA de la nube (si hay internet); si no, solo la búsqueda propia */
        if (p === "/api/sermons/profunda" && req.method === "GET") { const q = url.searchParams.get("q") ?? "";
          const ai = Bun.env.DESKTOP
            ? async (sys: string, u: string, max?: number) => { try { const r = await fetch(CUENTAS.source + "/api/ia/json", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sys, u, max }), signal: AbortSignal.timeout(45000) }); return r.ok ? await r.json() : null; } catch { return null; } }
            : geminiJSON;
          return json(await sermonDeep(db, q, { ai, ip: CUENTAS.ip(req), en: EN })); }
        if (p === "/api/sermons/match" && req.method === "POST") { const b: any = await req.json().catch(() => ({})); return json(await sermonMatch(db, String(b.text || "").slice(0, 8000), String(b.code || ""))); }
        if (p === "/api/sermons/import" && req.method === "POST") {
          const name = decodeURIComponent(req.headers.get("x-file-name") ?? "mensaje").slice(0, 200);
          const buf = new Uint8Array(await req.arrayBuffer());
          if (buf.length > 30_000_000) return json({ error: "too_large" }, 413);
          const isPdf = buf.length > 5 && String.fromCharCode(...buf.slice(0, 5)) === "%PDF-";
          const text = isPdf ? await pdfText(buf) : new TextDecoder("utf-8").decode(buf);
          if (!text || text.trim().length < 200) return json({ error: "no_text", file: name }, 422);
          const ser = parseSermon(text, name);
          if (!ser) return json({ error: "no_paras", file: name }, 422);
          try { if (!ser.code) { const t = await metaByTitle(ser.title); if (t) { ser.code = t.code; ser.date = `19${t.code.slice(0, 2)}-${t.code.slice(3, 5)}-${t.code.slice(5, 7)}`; } } const m = await metaFor(ser.code); if (m) { (ser as any).place = m.place; if (m.title && badTitle(ser.title, ser.code)) ser.title = m.title; } } catch {}
          const prev = await db`SELECT id FROM docs WHERE col = 'sermons' AND id = ${ser.id}`;
          const data = { ...ser, file: name, by: user.name, at: Date.now() };
          await db`INSERT INTO docs (col, id, data, updated_at) VALUES ('sermons', ${ser.id}, ${JSON.stringify(data)}::jsonb, ${Date.now()})
                   ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
          resetIndex();
          return json({ ok: true, id: ser.id, code: ser.code, title: ser.title, paras: ser.paras.length, replaced: !!prev[0] });
        }
        const sm = p.match(/^\/api\/sermons\/([A-Za-z0-9_-]{1,80})$/);
        if (sm && req.method === "GET") { const r = await db`SELECT data FROM docs WHERE col = 'sermons' AND id = ${sm[1]}`; if (!r[0]) return json({ error: "not_found" }, 404);
          /* Si le faltan código, fecha o lugar, se buscan en su propio texto (primeros y últimos párrafos) */
          const d = parseJ(r[0].data);
          if (!d.code) { try { const t = await metaByTitle(d.title); if (t) { d.code = t.code; if (!d.place && t.place) d.place = t.place; } } catch {} }
          if (d.code && !d.place) { try { const m = await metaFor(d.code); if (m && m.place) d.place = m.place; } catch {} }
          if (!d.code || !d.date || !d.place) { const P = d.paras || []; const m = sermonMeta([...P.slice(0, 4), ...P.slice(-4)].map((x: any) => x.t).join(" ") + " " + (d.title || ""));
            if (!d.code && m.code) d.code = m.code; if (!d.date) d.date = d.code && /^\d{2}-\d{4}/.test(d.code) ? `19${d.code.slice(0, 2)}-${d.code.slice(3, 5)}-${d.code.slice(5, 7)}` : (m.date || ""); if (!d.place && m.place) d.place = m.place; }
          return json(d); }
        if (sm && req.method === "PUT") {
          const r = await db`SELECT data FROM docs WHERE col = 'sermons' AND id = ${sm[1]}`; if (!r[0]) return json({ error: "not_found" }, 404);
          const old = parseJ(r[0].data); const b = await req.json().catch(() => ({}));
          const paras = Array.isArray(b.paras) ? b.paras.slice(0, 3000).map((x: any) => ({ n: String(x.n ?? "").slice(0, 8), t: String(x.t ?? "").replace(/\s+/g, " ").trim().slice(0, 20000) })).filter((x: any) => x.t) : old.paras;
          if (!paras.length) return json({ error: "empty" }, 400);
          const code = typeof b.code === "string" ? b.code.trim().slice(0, 20) : old.code;
          const data = { ...old, title: typeof b.title === "string" && b.title.trim() ? b.title.trim().slice(0, 160) : old.title, code, place: typeof b.place === "string" ? b.place.trim().slice(0, 120) : old.place, date: /^\d{2}-\d{4}/.test(code) ? `19${code.slice(0, 2)}-${code.slice(3, 5)}-${code.slice(5, 7)}` : old.date, paras, editedBy: user.name, editedAt: Date.now() };
          await db`UPDATE docs SET data = ${JSON.stringify(data)}::jsonb, updated_at = ${Date.now()} WHERE col = 'sermons' AND id = ${sm[1]}`;
          resetIndex(); return json(data);
        }
        if (sm && req.method === "DELETE") { if (user.role !== "admin") return json({ error: "forbidden" }, 403); await db`DELETE FROM docs WHERE col = 'sermons' AND id = ${sm[1]}`; resetIndex(); return json({ ok: true }); }
        return json({ error: "not_found" }, 404);
      }
      if (p === "/api/proyector/estilo" && req.method === "POST") {
        if (!user) return json({ error: "unauthorized" }, 401);
        STYLE = cleanStyle(await req.json().catch(() => ({})));
        await db`INSERT INTO docs (col, id, data, updated_at) VALUES ('settings', 'proj-style', ${JSON.stringify(STYLE)}::jsonb, ${Date.now()}) ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
        { SERVER.publish("proj", JSON.stringify({ _style: STYLE })); SERVER.publish("proj-style", JSON.stringify({ _style: STYLE })); }
        return json(STYLE);
      }
      /* Logo propio para el botón "Logo" de la pantalla (PNG con transparencia) */
      if (p === "/api/proyector/logo" && req.method === "POST") {
        if (!user) return json({ error: "unauthorized" }, 401);
        const buf = new Uint8Array(await req.arrayBuffer()); if (buf.length > 15_000_000) return json({ error: "too_large" }, 413); if (buf.length < 100) return json({ error: "empty" }, 400);
        const id = randomBytes(6).toString("hex"); const tmp = `${TMPD}/plogo-${id}`; await Bun.write(tmp, buf); const out = `${BRAND_DIR}/logo-${id}.png`;
        try { let ok = false; try { const proc = Bun.spawn([tool("ffmpeg"), "-hide_banner", "-nostdin", "-y", "-i", tmp, "-frames:v", "1", "-vf", "scale='min(1600,iw)':-2", out], { stdout: "ignore", stderr: "ignore", windowsHide: true } as any); ok = (await proc.exited) === 0 && existsSync(out); } catch {} if (!ok) ok = rawImage(buf, out);
          if (!ok) return json({ error: "not_image" }, 415); } finally { try { unlinkSync(tmp); } catch {} }
        STYLE = cleanStyle({ ...STYLE, logo: `/marca/logo-${id}.png` });
        await db`INSERT INTO docs (col, id, data, updated_at) VALUES ('settings', 'proj-style', ${JSON.stringify(STYLE)}::jsonb, ${Date.now()}) ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
        { SERVER.publish("proj", JSON.stringify({ _style: STYLE })); SERVER.publish("proj-style", JSON.stringify({ _style: STYLE })); }
        return json(STYLE);
      }
      if (p === "/api/config" && req.method === "GET") return json(CFG);
      if (p === "/api/config" && req.method === "PUT") {
        if (!user || user.role !== "admin") return json({ error: "forbidden" }, user ? 403 : 401);
        const b = await req.json().catch(() => ({})); const name = typeof b.name === "string" && b.name.trim() ? b.name.trim().slice(0, 80) : CFG.name;
        CFG = { ...CFG, name }; await db`INSERT INTO docs (col, id, data, updated_at) VALUES ('config', 'church', ${JSON.stringify(CFG)}::jsonb, ${Date.now()}) ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
        return json(CFG);
      }
      if (p === "/api/config/logo" && req.method === "POST") {
        if (!user || user.role !== "admin") return json({ error: "forbidden" }, user ? 403 : 401);
        const buf = new Uint8Array(await req.arrayBuffer()); if (buf.length > 10_000_000) return json({ error: "too_large" }, 413); if (buf.length < 100) return json({ error: "empty" }, 400);
        const id = Date.now().toString(36); const tmp = `${TMPD}/logo-${id}`; await Bun.write(tmp, buf); const out = `${BRAND_DIR}/logo-${id}.png`;
        try { let ok = false; try { const proc = Bun.spawn(["ffmpeg", "-hide_banner", "-nostdin", "-y", "-i", tmp, "-frames:v", "1", "-vf", "scale='min(512,iw)':-2", out], { stdout: "ignore", stderr: "pipe" }); ok = (await proc.exited) === 0 && existsSync(out); } catch { ok = rawImage(buf, out); }
          if (!ok) return json({ error: "not_image" }, 415); } finally { try { unlinkSync(tmp); } catch {} }
        CFG = { ...CFG, logo: `/marca/logo-${id}.png` }; await db`INSERT INTO docs (col, id, data, updated_at) VALUES ('config', 'church', ${JSON.stringify(CFG)}::jsonb, ${Date.now()}) ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
        return json(CFG);
      }
      if (p === "/api/fondos" && req.method === "GET") {
        if (!user) return json({ error: "unauthorized" }, 401);
        const files = [...new Bun.Glob("*.{jpg,mp4,webm}").scanSync(FONDOS_DIR)].filter(f => /^[a-f0-9]{24}\.(jpg|mp4|webm)$/.test(f)).map(f => ({ url: "/fondo/" + f, video: !f.endsWith(".jpg"), at: statSync(`${FONDOS_DIR}/${f}`).mtimeMs })).sort((a, b) => b.at - a.at);
        return json({ fondos: files });
      }
      if (p === "/api/fondos" && req.method === "POST") {
        if (!user) return json({ error: "unauthorized" }, 401);
        /* Video en bucle (MP4 o WebM): se guarda tal cual, sin sonido al proyectar */
        if (req.headers.get("x-kind") === "video") {
          const id = randomBytes(12).toString("hex"); const tmp = `${FONDOS_DIR}/.subiendo-${id}`;
          try {
            await Bun.write(tmp, req); const size = statSync(tmp).size;
            if (size > 250_000_000) return json({ error: "too_large" }, 413); if (size < 1000) return json({ error: "empty" }, 400);
            const h = new Uint8Array(await Bun.file(tmp).slice(0, 12).arrayBuffer());
            const ext = h[4] === 0x66 && h[5] === 0x74 && h[6] === 0x79 && h[7] === 0x70 ? "mp4" : (h[0] === 0x1a && h[1] === 0x45 && h[2] === 0xdf && h[3] === 0xa3 ? "webm" : "");
            if (!ext) return json({ error: "not_video" }, 415);
            renameSync(tmp, `${FONDOS_DIR}/${id}.${ext}`);
            return json({ url: `/fondo/${id}.${ext}`, video: true });
          } finally { try { unlinkSync(tmp); } catch {} }
        }
        const buf = new Uint8Array(await req.arrayBuffer()); if (buf.length > 15_000_000) return json({ error: "too_large" }, 413); if (buf.length < 100) return json({ error: "empty" }, 400);
        const id = randomBytes(12).toString("hex"); const tmp = `${TMPD}/fondo-${id}`; await Bun.write(tmp, buf);
        try {
          let ok = false; try { const proc = Bun.spawn(["ffmpeg", "-hide_banner", "-nostdin", "-y", "-i", tmp, "-frames:v", "1", "-vf", "scale='min(1920,iw)':-2", "-q:v", "3", `${FONDOS_DIR}/${id}.jpg`], { stdout: "ignore", stderr: "pipe" }); ok = (await proc.exited) === 0 && existsSync(`${FONDOS_DIR}/${id}.jpg`); } catch { ok = rawImage(buf, `${FONDOS_DIR}/${id}.jpg`); }
          if (!ok) return json({ error: "not_image" }, 415);
        } finally { try { unlinkSync(tmp); } catch {} }
        return json({ url: `/fondo/${id}.jpg` });
      }
      const fdm = p.match(/^\/api\/fondos\/([a-f0-9]{24})\.(jpg|mp4|webm)$/);
      if (fdm && req.method === "DELETE") { if (!user) return json({ error: "unauthorized" }, 401); try { unlinkSync(`${FONDOS_DIR}/${fdm[1]}.${fdm[2]}`); } catch {} return json({ ok: true }); }
      if (p === "/api/proyector/nav" && req.method === "POST") {
        if (!user) return json({ error: "unauthorized" }, 401);
        const b = await req.json().catch(() => ({})); const d = Number(b.d) < 0 ? -1 : 1; const kind = b.kind === "item" ? "item" : b.kind === "glide" ? "glide" : "scroll";
        const next = await projNav(d, kind, C.P); if (!next) return json(C.P);
        C.P = { ...next, src: undefined, by: user.name, at: Date.now() } as any; C.prev = null; C.pub(); return json(C.P);
      }
      /* La pantalla del proyector avisa cuánto bajó con la rueda (para que OBS y la consola la sigan) */
      if (p === "/api/proyector/sc" && req.method === "POST") {
        if (!user) return json({ error: "unauthorized" }, 401);
        const b = await req.json().catch(() => ({})); const P: any = C.P;
        if (P.mode !== "text" || !P.read || (b.key && b.key !== String(P.text || "").slice(0, 40))) return json({ ok: false });
        const sc = Math.min(1, Math.max(0, Number(b.sc) || 0)); const steps = msStepsSrv(P.text || "");
        C.P = { ...P, sc, auto: 0, glide: true, src: "wheel", sermon: P.sermon ? { ...P.sermon, part: Math.round(sc * steps) } : P.sermon, at: Date.now() } as any; C.pub(); return json({ ok: true });
      }
      if (p === "/api/proyector/sung") {
        await sungLoad();
        if (req.method === "GET") return json(sungNow());
        if (req.method === "DELETE") { if (!user) return json({ error: "unauthorized" }, 401); SUNG = { date: limaDay(), ids: [] }; sungSave(); return json(SUNG); }
        if (req.method === "POST") { if (!user) return json({ error: "unauthorized" }, 401); const b = await req.json().catch(() => ({})); const id = typeof b.id === "string" ? b.id.slice(0, 80) : ""; const S2 = sungNow();
          if (id) { if (b.off) S2.ids = S2.ids.filter(x => x !== id); else if (!S2.ids.includes(id)) S2.ids.push(id); sungSave(); } return json(S2); }
      }
      if (p === "/api/proyector/slides" && req.method === "GET") {
        const id = url.searchParams.get("song") ?? ""; const r = id ? await db`SELECT data FROM docs WHERE col = 'songs' AND id = ${id}` : [];
        return json({ texts: r[0] ? songSlides(parseJ(r[0].data)).map(x => x.text) : [] });
      }
      if (p === "/api/proyector/negro" && req.method === "POST") {
        if (!user) return json({ error: "unauthorized" }, 401);
        if (C.P.mode === "black") C.P = { ...(C.prev ?? { ...C.P, mode: "logo" }), by: user.name, at: Date.now() }, C.prev = null;
        else { C.prev = C.P; C.P = { ...C.P, mode: "black", by: user.name, at: Date.now() }; }
        C.pub(false); return json(C.P);
      }
      /* Pantallas abiertas (para elegir por cuál sale el sonido de los videos y por qué parlante) */
      if (p === "/api/proyector/pantallas") {
        if (!user) return json({ error: "unauthorized" }, 401);
        if (req.method === "POST") { const b: any = await req.json().catch(() => ({})); const ws = SCR_WS.get(str(b.id, 80));
          if (ws) { const cfg: any = {}; if (typeof b.name === "string") cfg.name = str(b.name, 40); if (typeof b.sink === "string") cfg.sink = str(b.sink, 200); if (b.rescan) cfg.rescan = 1; if (b.allow) cfg.allow = 1; if (b.ident) cfg.ident = 1; try { ws.send(JSON.stringify({ _cfg: cfg })); } catch {} } }
        return json({ pantallas: [...SCR.values()].filter(x => !x.test).sort((a, b) => a.since - b.since).map(({ test, since, ...x }) => x) });
      }
      if (p === "/api/proyector" && req.method === "POST") {
        if (!user) return json({ error: "unauthorized" }, 401);
        const b = await req.json().catch(() => ({}));
        const mode = b.mode === "black" || b.mode === "logo" ? b.mode : "text";
        const BEFORE = C.P;
        const bib = b.bible && Number.isInteger(b.bible.b) && Number.isInteger(b.bible.c) && Number.isInteger(b.bible.v) ? { b: b.bible.b, c: b.bible.c, v: b.bible.v } : undefined;
        C.P = { mode, title: str(b.title, 200), text: str(b.text, 8000), label: str(b.label, 60), ref: str(b.ref, 200), bible: bib, sermon: b.sermon && typeof b.sermon.id === "string" ? { id: str(b.sermon.id, 80), p: Number(b.sermon.p) || 0, part: Number(b.sermon.part) || 0, title: str(b.sermon.title, 160), code: str(b.sermon.code, 20), from: Math.max(0, Math.min(100000, Number(b.sermon.from) || 0)), paras: Array.isArray(b.sermon.paras) ? b.sermon.paras.slice(0, 300).map((x: any) => ({ n: str(x?.n, 10), t: str(x?.t, 8000), hl: Array.isArray(x?.hl) ? x.hl.filter((r: any) => Array.isArray(r) && Number.isFinite(+r[0]) && Number.isFinite(+r[1]) && +r[1] > +r[0]).slice(0, 80).map((r: any) => [Math.floor(+r[0]), Math.floor(+r[1]), /^[hbs]$/.test(String(r[2])) ? String(r[2]) : "h"]) : [] })).filter((x: any) => x.t) : undefined, hl: Array.isArray(b.sermon.hl) ? b.sermon.hl.filter((r: any) => Array.isArray(r) && (r.length === 2 || r.length === 3) && Number.isFinite(+r[0]) && Number.isFinite(+r[1]) && +r[1] > +r[0]).slice(0, 80).map((r: any) => [Math.max(0, Math.floor(+r[0])), Math.min(100000, Math.floor(+r[1])), /^[hbs]$/.test(String(r[2])) ? String(r[2]) : "h"]) : undefined, date: str(b.sermon.date, 20), place: str(b.sermon.place, 120) } : undefined,
          songId: b.songId ? str(b.songId, 80) : null, programId: b.programId ? str(b.programId, 80) : null,
          read: !!b.read, sc: Math.min(1, Math.max(0, Number(b.sc) || 0)), auto: Math.min(5, Math.max(0, Number(b.auto) || 0)), num: b.num ? str(b.num, 8) : undefined,
          media: b.media && typeof b.media.id === "string" && medioExists(b.media.id, Math.max(1, Number(b.media.n) || 1)) ? { id: b.media.id, n: Math.max(1, Number(b.media.n) || 1), total: Math.max(1, Number(b.media.total) || 1), title: str(b.media.title, 160), ...(b.media.z && Number(b.media.z.s) > 1.01 ? { z: { s: Math.min(12, Number(b.media.z.s) || 1), x: Math.max(0, Math.min(1, Number(b.media.z.x) || 0.5)), y: Math.max(0, Math.min(1, Number(b.media.z.y) || 0.5)) } } : {}), ...(b.media.kind === "video" ? { kind: "video", v: { play: !!b.media.v?.play, t: Math.max(0, Math.min(86400, Number(b.media.v?.t) || 0)), vol: Math.max(0, Math.min(1, Number(b.media.v?.vol ?? 1))), loop: !!b.media.v?.loop, snd: ["auto", "pc", "sel"].includes(b.media.v?.snd?.m) ? { m: b.media.v.snd.m, ids: Array.isArray(b.media.v.snd.ids) ? b.media.v.snd.ids.slice(0, 20).map((x: any) => str(x, 80)) : [] } : undefined, at: Date.now() } } : {}) } : undefined,
          idx: Number(b.idx) || 0, total: Number(b.total) || 0, sub: Math.min(30, Math.max(0, Number(b.sub) || 0)), subs: Math.min(30, Math.max(0, Number(b.subs) || 0)), by: user.name, at: Date.now() };
        /* Mensaje: completar título, código, fecha y lugar desde el Mensaje guardado (para la ficha de OBS) */
        const SM: any = (C.P as any).sermon;
        if (SM && (!SM.title || !SM.code || !SM.place)) { try { const d0 = await sermonById(SM.id); if (d0) { const d = d0;
          let code = SM.code || d.code || ""; let place = SM.place || d.place || "";
          if (!code) { const t = await metaByTitle(d.title).catch(() => null); if (t) { code = t.code; if (!place) place = t.place || ""; } }
          if (code && !place) { const m = await metaFor(code).catch(() => null); if (m?.place) place = m.place; }
          SM.title = SM.title || d.title || ""; SM.code = code; SM.place = place; SM.date = SM.date || d.date || (/^\d{2}-\d{4}/.test(code) ? `19${code.slice(0, 2)}-${code.slice(3, 5)}-${code.slice(5, 7)}` : ""); } } catch {} }
        if (mode !== "black") C.prev = null; else if (BEFORE.mode !== "black") C.prev = BEFORE;
        C.pub();
        return json(C.P);
      }
      if (p === "/api/me" && req.method === "GET") {
        if (!user) return json({ user: null });
        const r = await db`SELECT * FROM users WHERE id = ${user.id}`; return json({ user: publicUser(r[0]) });
      }
      if (p === "/api/me" && req.method === "PATCH") {
        if (!user) return json({ error: "unauthorized" }, 401);
        const b = await req.json().catch(() => ({}));
        const target = (await db`SELECT * FROM users WHERE id = ${user.id}`)[0];
        let detail; try { detail = await applyUserChanges(target, { full_name: b.full_name, photo: b.photo, email: b.email }, false); } catch (e: any) { return json({ error: /email/.test(String(e?.message)) ? String(e.message) : "bad_photo" }, 400); }
        if (detail.length) await logUser(user, target, "profile", detail);
        return json({ user: publicUser((await db`SELECT * FROM users WHERE id = ${user.id}`)[0]) });
      }
      if (p === "/api/team" && req.method === "GET") {
        if (!user) return json({ error: "unauthorized" }, 401);
        const rows = await db`SELECT id, name, full_name, photo, role, active FROM users ORDER BY name`;
        return json({ team: rows.map((u: any) => ({ id: u.id, name: u.name, full_name: u.full_name, photo: u.photo, role: u.role, active: u.active })) });
      }
      if (p === "/api/user-log" && req.method === "GET") {
        if (!user || user.role !== "admin") return json({ error: "forbidden" }, user ? 403 : 401);
        const rows = await db`SELECT id, at, actor_id, actor_name, target_id, target_name, action, detail FROM user_log ORDER BY id DESC LIMIT 150`;
        return json({ log: rows.map((r: any) => ({ ...r, at: Number(r.at), detail: parseJ(r.detail) })) });
      }
      if (p === "/api/logout" && req.method === "POST") {
        if (user) limpiarTemporales(db, 0, user.name).catch(() => {});
        const h = req.headers.get("authorization") ?? ""; if (h.startsWith("Bearer ")) await db`DELETE FROM sessions WHERE token = ${h.slice(7)}`;
        return json({ ok: true });
      }
      if (p === "/api/me/password" && req.method === "POST") {
        if (!user) return json({ error: "unauthorized" }, 401);
        const body = await req.json().catch(() => ({}));
        const row = (await db`SELECT pass_hash FROM users WHERE id = ${user.id}`)[0];
        if (typeof body.current !== "string" || !(await Bun.password.verify(body.current, row.pass_hash))) return json({ error: "bad_current" }, 403);
        if (typeof body.password !== "string" || body.password.length < 6) return json({ error: "too_short" }, 400);
        await db`UPDATE users SET pass_hash = ${await Bun.password.hash(body.password)}, updated_at = ${Date.now()} WHERE id = ${user.id}`;
        await logUser(user, user, "password", [{ field: "Contraseña", after: "cambiada por el mismo usuario" }]);
        return json({ ok: true });
      }

      /* ---- Usuarios (solo administrador) ---- */
      if (p === "/api/users") {
        if (!user || user.role !== "admin") return json({ error: "forbidden" }, user ? 403 : 401);
        if (req.method === "GET") return json({ users: (await db`SELECT * FROM users ORDER BY role, name`).map(publicUser) });
        if (req.method === "POST") {
          const b = await req.json().catch(() => ({}));
          const username = String(b.username ?? "").trim().toLowerCase(); const name = String(b.name ?? "").trim().slice(0, 40);
          if (!USER_RE.test(username) || !name || !ROLES.has(b.role) || typeof b.password !== "string" || b.password.length < 6) return json({ error: "bad_user" }, 400);
          const exists = await db`SELECT 1 FROM users WHERE username = ${username}`; if (exists.length) return json({ error: "exists" }, 409);
          const full = cleanFull(b.full_name); const photo = typeof b.photo === "string" && b.photo.length <= 400_000 && PHOTO_RE.test(b.photo) ? b.photo : null;
          const [nu] = await db`INSERT INTO users (username, name, full_name, photo, role, pass_hash, created_at, updated_at) VALUES (${username}, ${name.toUpperCase()}, ${full}, ${photo}, ${b.role}, ${await Bun.password.hash(b.password)}, ${Date.now()}, ${Date.now()}) RETURNING id, name`;
          { const em = cleanEmail(b.email); if (em && EMAIL_RE.test(em) && !(await userByEmail(db, em))) await db`UPDATE users SET email = ${em} WHERE id = ${nu.id}`; }
          await logUser(user, nu, "create", [{ field: "Usuario", after: "@" + username }, { field: "Nombre completo", after: full }, { field: "Rol", after: ROLE_ES[b.role] }, ...(photo ? [{ field: "Foto", after: "foto nueva" }] : [])]);
          return json({ ok: true });
        }
      }
      const um = p.match(/^\/api\/users\/(\d+)$/);
      if (um && req.method === "PATCH") {
        if (!user || user.role !== "admin") return json({ error: "forbidden" }, user ? 403 : 401);
        const id = Number(um[1]); const b = await req.json().catch(() => ({}));
        if (id === user.id && (b.active === false || (b.role && b.role !== "admin"))) return json({ error: "self" }, 400);
        if (typeof b.password === "string" && b.password && b.password.length < 6) return json({ error: "too_short" }, 400);
        const target = (await db`SELECT * FROM users WHERE id = ${id}`)[0]; if (!target) return json({ error: "not_found" }, 404);
        let detail; try { detail = await applyUserChanges(target, b, true); } catch (e: any) { return json({ error: /email/.test(String(e?.message)) ? String(e.message) : "bad_photo" }, 400); }
        if (detail.length) await logUser(user, { id, name: (b.name && String(b.name).trim().toUpperCase()) || target.name }, "update", detail);
        return json({ ok: true, user: publicUser((await db`SELECT * FROM users WHERE id = ${id}`)[0]) });
      }

      /* ---- Registro de cambios ---- */
      if (p === "/api/changes" && req.method === "GET") {
        if (!user || user.role !== "admin") return json({ error: "forbidden" }, user ? 403 : 401);
        const lim = Math.min(200, Number(url.searchParams.get("limit") ?? 60));
        const rows = await db`SELECT id, at, user_id, username, action, col, doc_id, title, seen FROM changes ORDER BY id DESC LIMIT ${lim}`;
        const [{ unread }] = await db`SELECT count(*)::int AS unread FROM changes WHERE seen = false`;
        return json({ changes: rows, unread });
      }
      if (p === "/api/changes/unread") {
        if (!user || user.role !== "admin") return json({ unread: 0 });
        const [{ unread }] = await db`SELECT count(*)::int AS unread FROM changes WHERE seen = false`;
        const [{ pending }] = await db`SELECT count(*)::int AS pending FROM users WHERE role = 'pending' AND active = true`;
        return json({ unread, pending: Number(pending) || 0 });
      }
      if (p === "/api/changes/seen" && req.method === "POST") {
        if (!user || user.role !== "admin") return json({ error: "forbidden" }, 403);
        const b = await req.json().catch(() => ({}));
        if (b.all) await db`UPDATE changes SET seen = true WHERE seen = false`;
        else if (Number.isFinite(b.id)) await db`UPDATE changes SET seen = true WHERE id = ${b.id}`;
        return json({ ok: true });
      }
      const cm = p.match(/^\/api\/changes\/(\d+)$/);
      if (cm && req.method === "GET") {
        if (!user) return json({ error: "unauthorized" }, 401);
        const rows = await db`SELECT * FROM changes WHERE id = ${Number(cm[1])}`;
        if (!rows[0]) return json({ error: "not_found" }, 404);
        return json({ change: { ...rows[0], before: parseJ(rows[0].before), after: parseJ(rows[0].after) } });
      }
      const hm = p.match(/^\/api\/history\/(songs|programs)\/([^/]+)$/);
      if (hm && req.method === "GET") {
        if (!user) return json({ error: "unauthorized" }, 401);
        const rows = await db`SELECT id, at, user_id, username, action, title FROM changes WHERE col = ${hm[1]} AND doc_id = ${decodeURIComponent(hm[2])} ORDER BY id DESC LIMIT 100`;
        return json({ history: rows });
      }

      /* ---- Acordes al ritmo (motor de Moises · Music.AI): una sola vez por audio, queda guardado ---- */
      /* Pistas separadas (voz, batería, bajo…): se sirven desde aquí para que se puedan mezclar y exportar */
      const pim = p.match(/^\/api\/acordes\/([A-Za-z0-9_.:-]{1,80})\/([a-f0-9]{24}\.[a-z0-9]+)\/pista\/([a-z_-]{2,20})$/);
      if (pim && (req.method === "GET" || req.method === "HEAD")) {
        const [, songId, audioId, ty] = pim;
        if (Bun.env.DESKTOP) return Response.redirect(CUENTAS.source + p + url.search, 302);
        const row = (await db`SELECT data FROM docs WHERE col = 'chordsync' AND id = ${audioId}`)[0]; const d: any = row ? parseJ(row.data) : null;
        const st = (d?.stems || []).find((x: any) => x.type === ty); if (!st || d.songId !== songId) return new Response("No encontrado", { status: 404 });
        const u = await fadrStemUrl(st.id); if (!u) return new Response("No disponible", { status: 502 });
        const h: any = {}; const rg = req.headers.get("range"); if (rg) h.range = rg;
        const r = await fetch(u, { headers: h }); const oh = new Headers();
        for (const k of ["content-type", "content-length", "content-range", "accept-ranges", "etag", "last-modified"]) { const v = r.headers.get(k); if (v) oh.set(k, v); }
        if (!oh.get("content-type") || /octet|binary/.test(oh.get("content-type")!)) oh.set("content-type", "audio/mpeg"); oh.set("accept-ranges", "bytes"); oh.set("cache-control", "private, max-age=1800");
        if (url.searchParams.get("dl")) { const nm = String(url.searchParams.get("dl")).replace(/[^\w .()-]+/g, " ").trim().slice(0, 90) || ty; oh.set("content-disposition", `attachment; filename="${nm}.mp3"; filename*=UTF-8''${encodeURIComponent(nm)}.mp3`); }
        return new Response(req.method === "HEAD" ? null : r.body, { status: r.status === 206 ? 206 : r.ok ? 200 : 502, headers: oh });
      }
      /* Importar canciones de EasyWorship 6/7 (Songs.db + SongWords.db) */
      if (p === "/api/import/easyworship" && req.method === "POST") {
        let fd: FormData; try { fd = await req.formData(); } catch { return json({ error: "bad_form" }, 400); }
        const files: { name: string; bytes: Uint8Array }[] = []; let total = 0;
        for (const v of fd.getAll("f")) { if (typeof v === "string") continue; total += v.size; if (total > 120 * 1024 * 1024) return json({ error: "too_big" }, 413); files.push({ name: (v as any).name || "", bytes: new Uint8Array(await v.arrayBuffer()) }); }
        const r = easyWorshipSongs(files); console.log(`EasyWorship: ${r.songs.length} canciones${user ? " por " + user.name : ""}`); return json(r);
      }
      const acm = p.match(/^\/api\/acordes\/([A-Za-z0-9_.:-]{1,80})\/([a-f0-9]{24}\.[a-z0-9]+)$/);
      if (acm) {
        const [, songId, audioId] = acm; const row = (await db`SELECT data FROM docs WHERE col = 'chordsync' AND id = ${audioId}`)[0]; const d: any = row ? parseJ(row.data) : null;
        if (req.method === "GET") {
          if (d && d.chords) return json({ status: "done", chords: d.chords, key: d.key || "", bpm: d.bpm || 0, stems: (d.stems || []).map((x: any) => x.type), stemsRun: CHS_RUN.has(audioId), stemsErr: d.stemsErr || "", rescan: !!d.src && !(d.stems || []).length && fadrOn(), fine: d.fine || 0, fineRun: FINE_RUN.has(audioId), canFine: fadrOn() && !d.fine && !d.edited && (d.stems || []).length > 0 && !(d.fineErrAt > Date.now() - 6 * 3600_000), by: d.by || "", at: d.at, on: chordsOn() });
          if (Bun.env.DESKTOP) { try { const x = await fetch(CUENTAS.source + "/api/acordes/" + songId + "/" + audioId, { signal: AbortSignal.timeout(8000) }); if (x.ok) return json(await x.json()); } catch {} return json({ status: "none", on: false, desktop: true }); }
          if (CHS_RUN.has(audioId)) return json({ status: "running", since: CHS_RUN.get(audioId) });
          return json({ status: d && d.err ? "error" : "none", err: d?.err || "", on: chordsOn() });
        }
        if (req.method === "POST") {
          if (!user || user.role === "pending") return json({ error: "unauthorized" }, 401);
          /* Completar los acordes (maj7, séptimas, bajo) con las pistas ya separadas: no se cobra */
          if (url.searchParams.get("finos") === "1") {
            if (!d || !d.chords || d.fine || d.edited || !(d.stems || []).length || !fadrOn()) return json({ status: "none" });
            if (!FINE_RUN.has(audioId)) { FINE_RUN.add(audioId);
              (async () => { const fc = await fineChords(d.chords, d.stems, id => fadrStemUrl(id, "download"), { bpm: d.bpm, key: d.key });
                const r1 = (await db`SELECT data FROM docs WHERE col = 'chordsync' AND id = ${audioId}`)[0]; const d1: any = r1 ? parseJ(r1.data) : null; if (!d1 || !d1.chords || d1.edited || d1.fine) return;
                const nd = fc ? { ...d1, basic: d1.chords, chords: fc, fine: 1 } : { ...d1, fineErrAt: Date.now() };
                await db`UPDATE docs SET data = ${JSON.stringify(nd)}::jsonb, updated_at = ${Date.now()} WHERE col = 'chordsync' AND id = ${audioId}`;
              })().catch(e => console.error("Acordes completos", e)).finally(() => FINE_RUN.delete(audioId)); }
            return json({ status: "running" }); }
          const onlyStems = url.searchParams.get("stems") === "1" && d && d.chords;
          if (d && d.chords && !onlyStems && url.searchParams.get("force") !== "1") return json({ status: "done", chords: d.chords, key: d.key || "" });
          if (onlyStems && (d.stems || []).length) return json({ status: "done" });
          if (onlyStems && d.src) { const st = await fadrRescan(d.src); if (st.length) { d.stems = st; d.stemsErr = ""; await db`UPDATE docs SET data = ${JSON.stringify(d)}::jsonb, updated_at = ${Date.now()} WHERE col = 'chordsync' AND id = ${audioId}`; return json({ status: "done", stems: st.map(x => x.type) }); } if (url.searchParams.get("only") === "1") return json({ status: "done", stems: [] }); }
          if (!chordsOn()) return json({ error: "no_key" }, 503);
          if (CHS_RUN.has(audioId)) return json({ status: "running" });
          const rows = await db`SELECT data FROM docs WHERE col = 'songs' AND id = ${songId}`; if (!rows[0]) return json({ error: "not_found" }, 404);
          const song = parseJ(rows[0].data); const entry = (song.audio ?? []).find((a: any) => a.id === audioId); if (!entry || !AUDIO_RE.test(audioId)) return json({ error: "no_audio" }, 404);
          const path = `${AUDIO_DIR}/${audioId}`; const who = user.full_name || user.name;
          CHS_RUN.set(audioId, Date.now());
          (async () => { let bytes: Uint8Array | undefined;
            if (!existsSync(path) && entry.gid) { try { const r = await fetch("https://drive.usercontent.google.com/download?id=" + encodeURIComponent(entry.gid) + "&export=download&confirm=t", { signal: AbortSignal.timeout(120000) }); if (r.ok) bytes = new Uint8Array(await r.arrayBuffer()); } catch {} }
            const res: any = await (fadrOn() ? fadrChords : musicaiChords)({ path: existsSync(path) ? path : undefined, bytes, name: `${song.title || songId} · ${entry.name || ""}` });
            let fino: any = {}; if (!res.error && (res.stems || []).length && (res.chords || []).length && !(onlyStems && d.edited)) { const fc = await fineChords(res.chords, res.stems, id => fadrStemUrl(id, "download"), { bpm: res.bpm, key: res.key }); if (fc) { fino = { basic: res.chords, fine: 1 }; res.chords = fc; } }
            const nd = onlyStems ? (res.error || !(res.stems || []).length ? { ...d, stemsErr: res.error || "empty" } : { ...d, stems: res.stems, bpm: res.bpm || d.bpm || 0, src: res.src, stemsErr: "", ...(!d.edited && (res.chords || []).length ? { chords: res.chords, key: res.key || d.key, ...fino } : {}) })
              : res.error ? { ...(d || {}), err: res.error, errAt: Date.now() } : { v: 2, chords: res.chords, key: res.key, bpm: res.bpm || 0, stems: res.stems || [], src: res.src, at: Date.now(), by: who, songId, ...fino };
            await db`INSERT INTO docs (col, id, data, updated_at) VALUES ('chordsync', ${audioId}, ${JSON.stringify(nd)}::jsonb, ${Date.now()}) ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
          })().catch(e => console.error("Acordes al ritmo", e)).finally(() => CHS_RUN.delete(audioId));
          return json({ status: onlyStems ? "done" : "running", stemsRun: true });
        }
        if (req.method === "PUT") {
          /* Corrección del equipo: cambia un acorde de la línea de tiempo */
          if (!user || user.role === "pending") return json({ error: "unauthorized" }, 401); if (!d || !d.chords) return json({ error: "not_found" }, 404);
          const b: any = await req.json().catch(() => ({})); const i = Number(b.i); const c = String(b.c ?? "").trim().slice(0, 16);
          if (!(i >= 0 && i < d.chords.length) || (c && !/^[A-G](#|b)?[0-9a-zA-Z()+#°ø-]*(\/[A-G](#|b)?)?$/.test(c))) return json({ error: "bad" }, 400);
          d.chords[i].c = c; d.edited = (d.edited || 0) + 1; d.editBy = user.full_name || user.name;
          await db`UPDATE docs SET data = ${JSON.stringify(d)}::jsonb, updated_at = ${Date.now()} WHERE col = 'chordsync' AND id = ${audioId}`; return json({ ok: true });
        }
      }

      /* ---- Transcripción de la letra cantada (servicio externo) ---- */
      const tm = p.match(/^\/api\/transcribe\/([A-Za-z0-9_.:-]{1,80})\/([a-f0-9]{24}\.[a-z0-9]+)$/);
      if (tm && req.method === "POST") {
        if (!user) return json({ error: "unauthorized" }, 401);
        const [, songId, audioId] = tm;
        const mode = url.searchParams.get("mode") === "sync" ? "sync" : "full";
        const force = url.searchParams.get("force") === "1";
        const cachedRow = await db`SELECT data FROM docs WHERE col = 'transcripts' AND id = ${audioId}`;
        const cached: any = cachedRow[0] ? parseJ(cachedRow[0].data) : null;
        if (!force && cached && cached.v === TR_VERSION && (mode === "sync" || cached.structured)) return json({ ...cached, cached: true });
        const key = Bun.env.OPENAI_API_KEY ?? "";
        if (!key) return json({ error: "no_key" }, 503);
        const rows = await db`SELECT data FROM docs WHERE col = 'songs' AND id = ${songId}`;
        if (!rows[0]) return json({ error: "not_found" }, 404);
        const song = parseJ(rows[0].data);
        const entry = (song.audio ?? []).find((a: any) => a.id === audioId);
        const path = `${AUDIO_DIR}/${audioId}`;
        if (!entry || !AUDIO_RE.test(audioId) || !existsSync(path)) return json({ error: "no_audio" }, 404);
        /* Si ya se está transcribiendo este audio, espera ese mismo resultado (no se cobra dos veces) */
        const flightKey = audioId + ":" + mode;
        const running = TR_INFLIGHT.get(flightKey);
        if (running) { try { const r = await running; return json(r.body, r.status); } catch { return json({ error: "service" }, 502); } }
        const job = transcribeAudio({ song, songId, audioId, entry, path, mode, key, cached: force ? null : cached, userName: user.name });
        TR_INFLIGHT.set(flightKey, job);
        try { const r = await job; return json(r.body, r.status); }
        catch (e) { console.error("Transcripción: error", e); return json({ error: "service" }, 502); }
        finally { TR_INFLIGHT.delete(flightKey); }
      }
      if (p === "/api/transcribe/status") {
        const key = Bun.env.OPENAI_API_KEY ?? "";
        if (!key) return json({ enabled: false, keyOk: false });
        if (!keyCheck || Date.now() - keyCheck.at > 10 * 60_000) {
          try { const r = await fetch(`${Bun.env.OPENAI_BASE_URL ?? "https://api.openai.com"}/v1/models/whisper-1`, { headers: { Authorization: `Bearer ${key}` } }); keyCheck = { ok: r.ok, status: r.status, at: Date.now() }; }
          catch { keyCheck = { ok: false, status: 0, at: Date.now() }; }
        }
        return json({ enabled: true, keyOk: keyCheck.ok, status: keyCheck.status });
      }

      /* ---- Audios de canciones ---- */
      const au = p.match(/^\/api\/audio\/([A-Za-z0-9_.:-]{1,80})(?:\/([a-f0-9]{24}\.[a-z0-9]+))?$/);
      if (au) {
        if (!user) return json({ error: "unauthorized" }, 401);
        const songId = au[1];
        const rows = await db`SELECT data FROM docs WHERE col = 'songs' AND id = ${songId}`;
        if (!rows[0]) return json({ error: "not_found" }, 404);
        const song = parseJ(rows[0].data);
        if (req.method === "POST" && !au[2]) {
          const type = (req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
          const ext = AUDIO_TYPES[type]; if (!ext) return json({ error: "bad_type" }, 415);
          const len = Number(req.headers.get("content-length") ?? 0); if (len > 110_000_000) return json({ error: "too_large" }, 413);
          const buf = new Uint8Array(await req.arrayBuffer()); if (buf.length > 110_000_000) return json({ error: "too_large" }, 413); if (buf.length < 100) return json({ error: "empty" }, 400);
          /* Comprime: MP3 mono 64 kbps (se escucha bien en cualquier celular o PC y ocupa ~0,5 MB por minuto) */
          const id = randomBytes(12).toString("hex"); const tmpIn = `${TMPD}/up-${id}.${ext}`; const tmpOut = `${TMPD}/up-${id}.mp3`;
          await Bun.write(tmpIn, buf);
          let file = id + "." + ext, size = buf.length, duration = 0;
          try {
            const proc = Bun.spawn(["ffmpeg", "-hide_banner", "-nostdin", "-y", "-i", tmpIn, "-vn", "-map_metadata", "-1", "-ac", "1", "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "64k", tmpOut], { stdout: "ignore", stderr: "pipe" });
            const err = await new Response(proc.stderr).text(); const code = await proc.exited;
            const dm = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(err); if (dm) duration = Math.round(+dm[1] * 3600 + +dm[2] * 60 + +dm[3]);
            if (code === 0 && existsSync(tmpOut)) {
              const outSize = statSync(tmpOut).size;
              if (outSize > 1000 && outSize < buf.length) { file = id + ".mp3"; size = outSize; await Bun.write(`${AUDIO_DIR}/${file}`, Bun.file(tmpOut)); }
            } else if (code !== 0 && !dm) { return json({ error: "bad_audio" }, 415); }
          } catch (e) { console.error("ffmpeg", e); }
          if (file === id + "." + ext) await Bun.write(`${AUDIO_DIR}/${file}`, buf);
          try { unlinkSync(tmpIn); } catch {} try { unlinkSync(tmpOut); } catch {}
          const name = (url.searchParams.get("name") ?? "Audio").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 80) || "Audio";
          const entry = { id: file, name, size, original: buf.length, duration, type: AUDIO_MIME[file.split(".").pop()!], by: user.name, at: Date.now() };
          const after = { ...song, audio: [...(song.audio ?? []), entry], updatedAt: Date.now(), updatedBy: user.name };
          await db.begin(async (tx) => {
            await tx`UPDATE docs SET data = ${JSON.stringify(after)}::jsonb, updated_at = ${Date.now()} WHERE col = 'songs' AND id = ${songId}`;
            await logChange(tx, user, "audio", "songs", songId, song, after);
          });
          return json({ ok: true, audio: entry });
        }
        if (req.method === "DELETE" && au[2]) {
          const entry = (song.audio ?? []).find((a: any) => a.id === au[2]); if (!entry) return json({ error: "not_found" }, 404);
          if (user.role !== "admin" && entry.by !== user.name) return json({ error: "forbidden" }, 403);
          const after = { ...song, audio: (song.audio ?? []).filter((a: any) => a.id !== au[2]), updatedAt: Date.now(), updatedBy: user.name };
          await db.begin(async (tx) => {
            await tx`UPDATE docs SET data = ${JSON.stringify(after)}::jsonb, updated_at = ${Date.now()} WHERE col = 'songs' AND id = ${songId}`;
            await logChange(tx, user, "audio-delete", "songs", songId, song, after);
          });
          try { unlinkSync(`${AUDIO_DIR}/${au[2]}`); } catch {}
          await db`DELETE FROM docs WHERE col = 'transcripts' AND id = ${au[2]}`;
          return json({ ok: true });
        }
        return json({ error: "method" }, 405);
      }

      /* ---- Lectura de PDF con posiciones de palabras (para alinear acordes) ---- */
      if (p === "/api/pdf-words" && req.method === "POST") {
        if (!user) return json({ error: "unauthorized" }, 401);
        const buf = new Uint8Array(await req.arrayBuffer());
        if (buf.length > 40_000_000) return json({ error: "too_large" }, 413);
        if (buf.length < 5 || String.fromCharCode(...buf.slice(0, 5)) !== "%PDF-") return json({ error: "not_pdf" }, 400);
        const tmp = `${TMPD}/vdn-${randomBytes(8).toString("hex")}`;
        await Bun.write(tmp + ".pdf", buf);
        try {
          const proc = Bun.spawn([tool("pdftotext"), "-bbox-layout", "-enc", "UTF-8", tmp + ".pdf", tmp + ".html"], { stdout: "ignore", stderr: "pipe" });
          const code = await proc.exited;
          if (code !== 0) return json({ error: "pdf_failed" }, 422);
          const x = await Bun.file(tmp + ".html").text();
          const unesc = (t: string) => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
          const pages = [...x.matchAll(/<page[^>]*>([\s\S]*?)<\/page>/g)].map(m =>
            [...m[1].matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([\s\S]*?)<\/word>/g)].map(w => [+w[1], +w[2], +w[3], +w[4], unesc(w[5])]));
          return json({ pages });
        } finally {
          await Bun.$`rm -f ${tmp + ".pdf"} ${tmp + ".html"}`.quiet().nothrow();
        }
      }

      /* ---- Papelera ---- */
      if (p.startsWith("/api/trash")) {
        if (!user || user.role !== "admin") return json({ error: "forbidden" }, user ? 403 : 401);
        if (p === "/api/trash" && req.method === "GET") {
          const rows = await db`SELECT id, data FROM docs WHERE col = 'trash' ORDER BY updated_at DESC`;
          return json({ days: TRASH_DAYS, items: rows.map((r: any) => { const d = parseJ(r.data); return { trashId: r.id, col: d.col, id: d.id, title: d.title, deletedBy: d.deletedBy, deletedAt: d.deletedAt, key: d.item?.key ?? "", audio: (d.item?.audio ?? []).length }; }) });
        }
        const b = await req.json().catch(() => ({}));
        const ids: string[] = Array.isArray(b.ids) ? b.ids.filter((x: unknown) => typeof x === "string").slice(0, 500) : [];
        if (p === "/api/trash" && req.method === "POST") {
          let n = 0, kept = 0; await db.begin(async (tx) => { for (const id of ids) { if (!ID_RE.test(id)) continue;
            if (b.keepAudio) { const r = await tx`SELECT data FROM docs WHERE col = 'songs' AND id = ${id}`; const it = r[0] ? parseJ(r[0].data) : null; if (it && Array.isArray(it.audio) && it.audio.length) { kept++; continue; } }
            if (await moveToTrash(tx, user, "songs", id)) n++; } });
          return json({ ok: true, count: n, kept });
        }
        if (p === "/api/trash/restore" && req.method === "POST") {
          let n = 0; const conflicts: string[] = [];
          await db.begin(async (tx) => {
            for (const tid of ids) {
              const r = await tx`SELECT data FROM docs WHERE col = 'trash' AND id = ${tid}`; if (!r[0]) continue;
              const d = parseJ(r[0].data); const exists = await tx`SELECT 1 FROM docs WHERE col = ${d.col} AND id = ${d.id}`;
              const newId = exists.length ? d.id + "-r" + randomBytes(3).toString("hex") : d.id; if (exists.length) conflicts.push(d.title);
              await tx`INSERT INTO docs (col, id, data, updated_at) VALUES (${d.col}, ${newId}, ${JSON.stringify(d.item)}::jsonb, ${Date.now()})`;
              await tx`DELETE FROM docs WHERE col = 'trash' AND id = ${tid}`;
              await logChange(tx, user, "untrash", d.col, newId, null, d.item); n++;
            }
          });
          return json({ ok: true, count: n, conflicts });
        }
        if (p === "/api/trash/purge" && req.method === "POST") {
          let n = 0;
          for (const tid of ids) { const r = await db`SELECT data FROM docs WHERE col = 'trash' AND id = ${tid}`; if (!r[0]) continue; removeAudioFiles(parseJ(r[0].data).item); await db`DELETE FROM docs WHERE col = 'trash' AND id = ${tid}`; n++; }
          return json({ ok: true, count: n });
        }
        return json({ error: "not_found" }, 404);
      }

      /* ---- Escritura ---- */
      if (p === "/api/batch" && req.method === "POST") {
        if (!user) return json({ error: "unauthorized" }, 401);
        const text = await req.text();
        if (text.length > 5_000_000) return json({ error: "too_large" }, 413);
        const body = JSON.parse(text);
        const writes = Array.isArray(body?.writes) ? body.writes : null;
        if (!writes || writes.length === 0 || writes.length > 200) return json({ error: "bad_body" }, 400);
        if (body.restore && user.role !== "admin") return json({ error: "forbidden" }, 403);
        for (const w of writes) {
          if (!w || !COLS.has(w.col) || typeof w.id !== "string" || !ID_RE.test(w.id) || !w.data || typeof w.data !== "object" || Array.isArray(w.data)) return json({ error: "bad_write" }, 400);
        }
        try { await db.begin(async (tx) => { for (const w of writes) await upsert(tx, user, w.col, w.id, { ...w.data }, body.restore ? "restore" : "import"); }); }
        catch (e: any) { if (e?.message === "forbidden") return json({ error: "forbidden" }, 403); throw e; }
        return json({ ok: true, count: writes.length });
      }
      /* ---- Chat interno del equipo (cabina, músicos, director) ---- */
      if (p === "/api/chat") {
        if (!user) return json({ error: "unauthorized" }, 401);
        if (req.method === "GET") {
          const since = Date.now() - 3 * 86400_000;
          const rows = await db`SELECT id, data FROM docs WHERE col = 'chat' AND updated_at > ${since} ORDER BY updated_at DESC LIMIT 80`;
          return json({ messages: rows.map((r: any) => ({ id: r.id, ...parseJ(r.data) })).reverse() });
        }
        if (req.method === "POST") {
          const b = await req.json().catch(() => ({})); const text = String(b.text ?? "").replace(/\s+/g, " ").trim().slice(0, 500); if (!text) return json({ error: "empty" }, 400);
          const at = Date.now(); const id = `m${at}-${randomBytes(3).toString("hex")}`; const msg = { text, by: user.name, uid: user.id, at };
          await db`INSERT INTO docs (col, id, data, updated_at) VALUES ('chat', ${id}, ${JSON.stringify(msg)}::jsonb, ${at})`;
          SERVER.publish("team", JSON.stringify({ _chat: { id, ...msg } }));
          if (Math.random() < 0.05) db`DELETE FROM docs WHERE col = 'chat' AND updated_at < ${at - 14 * 86400_000}`.catch(() => {});
          return json({ ok: true, id });
        }
      }
      /* ---- Compartir un programa con un enlace (WhatsApp) ---- */
      const shm = p.match(/^\/api\/shared\/([A-Za-z0-9_-]{6,40})$/);
      if (shm && req.method === "GET") {
        const rows = await db`SELECT id, data FROM docs WHERE col = 'programs'`;
        for (const r of rows) { const d = parseJ(r.data); if (d.shareToken === shm[1]) return json({ program: { id: "sh_" + shm[1], title: d.title || "Programa", date: d.date || "", service: d.service || "", notes: d.notes || "", items: d.items || [], owner: d.owner || "", token: shm[1] } }); }
        return json({ error: "not_found" }, 404);
      }
      const spm = p.match(/^\/api\/programs\/([^/]+)\/share$/);
      if (spm && (req.method === "POST" || req.method === "DELETE")) {
        if (!user) return json({ error: "unauthorized" }, 401);
        const r = await db`SELECT data FROM docs WHERE col = 'programs' AND id = ${spm[1]}`; if (!r[0]) return json({ error: "not_found" }, 404);
        const d = parseJ(r[0].data); if (d.ownerId != null && d.ownerId !== user.id) return json({ error: "forbidden" }, 403);
        if (req.method === "POST" && !d.shareToken) d.shareToken = randomBytes(9).toString("base64url");
        if (req.method === "DELETE") delete d.shareToken;
        if (d.ownerId == null) { d.ownerId = user.id; d.owner = user.name; }
        await db`UPDATE docs SET data = ${JSON.stringify(d)}::jsonb, updated_at = ${Date.now()} WHERE col = 'programs' AND id = ${spm[1]}`;
        return json({ token: d.shareToken || null });
      }
      const m = p.match(/^\/api\/(songs|programs|playlists)\/([^/]+)$/);
      if (m) {
        const col = m[1], id = decodeURIComponent(m[2]);
        if (!COLS.has(col) || !ID_RE.test(id)) return json({ error: "bad_path" }, 400);
        if (!user) return json({ error: "unauthorized" }, 401);
        if (col === "programs" || col === "playlists") { const pr = await db`SELECT data FROM docs WHERE col = ${col} AND id = ${id}`; const od = pr[0] ? parseJ(pr[0].data) : null; if (od && od.ownerId != null && od.ownerId !== user.id) return json({ error: "forbidden" }, 403); }
        if (req.method === "PUT") {
          const text = await req.text();
          if (text.length > 400_000) return json({ error: "too_large" }, 413);
          const data = JSON.parse(text);
          if (!data || typeof data !== "object" || Array.isArray(data)) return json({ error: "bad_body" }, 400);
          await db.begin(async (tx) => { await upsert(tx, user, col, id, data); });
          return new Response(null, { status: 204 });
        }
        if (req.method === "DELETE") {
          if (col === "songs" && user.role !== "admin") return json({ error: "forbidden" }, 403);
          if (col === "songs") { await db.begin(async (tx) => { await moveToTrash(tx, user, col, id); }); return new Response(null, { status: 204 }); }
          await db.begin(async (tx) => {
            const prev = await tx`SELECT data FROM docs WHERE col = ${col} AND id = ${id}`;
            await tx`DELETE FROM docs WHERE col = ${col} AND id = ${id}`;
            if (prev[0]) await logChange(tx, user, "delete", col, id, parseJ(prev[0].data), null);
          });
          return new Response(null, { status: 204 });
        }
        return json({ error: "method" }, 405);
      }
      return json({ error: "not_found" }, 404);
    } catch (e) {
      console.error(e);
      return json({ error: "server" }, 500);
    }
  })(); return EN && __res ? await i18nOut(__res) : __res; },
  websocket: {
    idleTimeout: 60,
    sendPings: true,
    open(ws) { if ((ws.data as any)?.team) { ws.subscribe("team"); return; } const T = !!(ws.data as any)?.test; ws.subscribe(T ? "proj-test" : "proj"); if (T) ws.subscribe("proj-style"); ws.send(JSON.stringify({ _ver: BUILD })); ws.send(JSON.stringify({ _style: STYLE })); ws.send(JSON.stringify(T ? PROJ_T : PROJ)); },
    message(ws, msg) { if (msg === "ping") { ws.send("pong"); return; }
      const d: any = ws.data; if (d?.team || typeof msg !== "string" || msg[0] !== "{") return;
      try { const j = JSON.parse(msg); const h = j?.hi; if (!h || typeof h.id !== "string") return; const id = str(h.id, 80);
        if (d.scr && d.scr !== id) { SCR.delete(d.scr); SCR_WS.delete(d.scr); } d.scr = id;
        SCR.set(id, { id, name: str(h.name, 40), info: str(h.info, 120), outs: Array.isArray(h.outs) ? h.outs.slice(0, 20).map((o: any) => ({ id: str(o?.id, 200), label: str(o?.label, 120) })) : [], sink: str(h.sink, 200), snd: !!h.snd, test: !!d.test, since: SCR.get(id)?.since || Date.now() });
        SCR_WS.set(id, ws); } catch {} },
    close(ws) { try { const d: any = ws.data; if (d?.scr && SCR_WS.get(d.scr) === ws) { SCR.delete(d.scr); SCR_WS.delete(d.scr); } if (d?.team) ws.unsubscribe("team"); else if (d?.test) { ws.unsubscribe("proj-test"); ws.unsubscribe("proj-style"); } else ws.unsubscribe("proj"); } catch {} },
  },
});
console.log("Voz de la Novia escuchando en", Bun.env.PORT ?? 3000);
/* Completa ciudad y nombre de los mensajes con el catálogo público (al arrancar) */
if (EN && !Bun.env.DESKTOP) setTimeout(() => { seedEnglishSermons(db, appPath("./data/sermons-en-index.json"), () => resetIndex()).catch(e => console.error("Sermons (EN)", e)); }, 3000);
if (!EN && !Bun.env.DESKTOP) setTimeout(() => { seedEnglishSermons(db, EN_INDEX(), () => resetIndex("sermons_en"), "sermons_en").catch(e => console.error("Mensajes en inglés", e)); }, 90000);
/* Revisa una vez qué mensajes de la biblioteca tienen audio en español en Message Hub (despacio: 2 a la vez) y deja el enlace guardado */
async function esAudioScan() { try { const L = await sermonsAll(db); const codes = [...new Set(L.map((x: any) => String(x.code || "").toUpperCase()).filter((c: string) => /^\d\d-\d{4}/.test(c)))];
  let i = 0, ok = 0, no = 0; const t0 = Date.now();
  await Promise.all([0, 1].map(async () => { while (i < codes.length) { const c = codes[i++]; const u = await esAudioUrl(c).catch(() => null); if (u) ok++; else no++; await Bun.sleep(400); } }));
  const r = await db`SELECT count(*)::int AS n FROM docs WHERE col = 'audio_es' AND data->>'url' IS NOT NULL`;
  let mhN = 0, vgN = 0; for (const c of codes) { const k = ES_SRC.get(c); if (k === "branham.org") vgN++; else if (k) mhN++; }
  console.log(`Audio ES revisión: ${ok} con audio (Message Hub ${mhN}, branham.org ${vgN}), ${no} sin audio, de ${codes.length} mensajes en ${Math.round((Date.now() - t0) / 60000)} min`); } catch (e) { console.error("Audio ES revisión", e); } }
if (!EN && !Bun.env.DESKTOP) setTimeout(esAudioScan, 120000);
if (!EN) setTimeout(() => { syncSermonMeta(db).then(r => console.log("Mensajes: catálogo", JSON.stringify(r))).catch(e => console.error("Catálogo de mensajes", e)); }, 5000);
