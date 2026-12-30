/* Versión de escritorio (Windows): primer arranque, sincronización con la nube y estado.
   Solo se activa con DESKTOP=1. Funciona sin internet; cuando vuelve la conexión, sube los
   cambios hechos en esta PC y baja lo nuevo de la nube de la iglesia. */
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { makeBackup, restoreBackup, backupFolder, lastChange, walk } from "./backup.ts";
import { loginWithEmail } from "../cuentas.ts";
import { gInit, gConfig, gStatus, gStart, gPending, gCallback, gDisconnect, gSync, gHooks, gRestore, gMark, findChurches, gAudioMap } from "./google.ts";

type Ctx = {
  db: any; dataDir: string; brandDir: string; fondosDir: string; appDir: string;
  setRvr: (gz: Uint8Array | null) => void; setCfg: (c: any) => void; setStyle: (s: any) => void; resetIndex: () => void;
  publicUser: (u: any) => any; json: (d: unknown, s?: number) => Response;
};
type State = { mode: "cloud" | "local"; cloud?: string; token?: string; cloudUser?: any; localUserId?: number; pushedId?: number;
  lastPull?: number; lastPush?: number; needLogin?: boolean; srcIds?: string[]; srcLibros?: string[] };
/* De dónde baja la Biblia y los Mensajes una iglesia que usa el programa "solo en esta PC" */
/* Aviso de versión nueva del programa (se revisa en GitHub cada 6 horas) */
const VERSION = Bun.env.VDN_VERSION || "";
let latest = "", latestAt = 0, latestNotes: string[] = [];
const vnum = (v: string) => v.split(".").map(n => parseInt(n) || 0).reduce((a, n) => a * 1000 + n, 0);
async function checkUpdate() {
  if (!VERSION || Date.now() - latestAt < 2 * 3600_000) return; latestAt = Date.now();
  try { const r = await fetch("https://api.github.com/repos/josejaimes1992/voz-de-la-novia/releases/latest", { headers: { "user-agent": "voz-de-la-novia", accept: "application/vnd.github+json" }, signal: AbortSignal.timeout(10000) });
    const d: any = await r.json(); const v = String(d.tag_name || "").replace(/^escritorio-v/, ""); if (/^\d+\.\d+\.\d+$/.test(v)) latest = v;
    /* Lo que trae la versión nueva: las líneas "- …" debajo de "## Novedades" en la publicación */
    const body = String(d.body || ""); const i = body.indexOf("## Novedades"); latestNotes = [];
    if (i >= 0) for (const l of body.slice(i).split(/\r?\n/).slice(1)) { if (/^\s*(---|##)/.test(l)) break; const m = l.match(/^\s*[-*]\s+(.+)$/); if (m) latestNotes.push(m[1].trim()); } } catch { latestAt = 0; }
}
const SOURCE = (Bun.env.VDN_SOURCE || "https://vozdelanovia.com").replace(/\/+$/, "");

let C: Ctx; let ST: State | null = null;
let syncing = false, online: boolean | null = null, lastError = "", lastTry = 0, sermonsProgress = "";
const parseJ = (v: any) => typeof v === "string" ? JSON.parse(v) : v;

async function loadState() {
  const r = await C.db`SELECT data FROM docs WHERE col = 'desktop' AND id = 'state'`;
  ST = r[0] ? parseJ(r[0].data) : null;
}
async function saveState() {
  await C.db`INSERT INTO docs (col, id, data, updated_at) VALUES ('desktop', 'state', ${JSON.stringify(ST)}::jsonb, ${Date.now()})
             ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
}
async function putDoc(col: string, id: string, data: any) {
  await C.db`INSERT INTO docs (col, id, data, updated_at) VALUES (${col}, ${id}, ${JSON.stringify(data)}::jsonb, ${Date.now()})
             ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
}

export async function desktopInit(ctx: Ctx) {
  C = ctx; await loadState();
  gInit(C.dataDir, SOURCE, Number(Bun.env.PORT || 4747)); gConfig().catch(() => {});
  gHooks({ church: churchName, lastChange: () => lastChange(C.db),
    makeCopia: async (out) => makeBackup(C.db, DIRS(), ST, out, { church: await churchName(), mode: ST?.mode ?? "local", version: VERSION, kind: "Google Drive" }, true),
    makeDatos: driveDatos, mergeDatos, walk,
    wantAudio: async () => { const out: { id: string; gid: string }[] = []; for (const r of await C.db`SELECT data FROM docs WHERE col = 'songs'`) for (const a of (parseJ(r.data)?.audio || [])) if (a?.gid && a.web) out.push({ id: a.id, gid: a.gid }); return out; },
    audioDir: () => `${C.dataDir}/audio`, onShared: () => setTimeout(() => nubeSync(true), 1000),
    dirs: () => { const lib = new Set<string>([...(ST?.srcLibros || [])]); const L: any[] = [{ label: "fondos", dir: C.fondosDir }];
      if (ST?.mode !== "cloud") L.push({ label: "medios", dir: `${C.dataDir}/medios` }, { label: "audio", dir: `${C.dataDir}/audio` }, { label: "libros", dir: `${C.dataDir}/libros`, skip: (rel: string) => lib.has(rel.split("/")[0]) });
      return L; } });
  const rv = `${C.dataDir}/rvr1960.json.gz`;
  if (existsSync(rv)) { try { C.setRvr(new Uint8Array(readFileSync(rv))); } catch {} }
  if (ST) startLoop();
}
let looping = false;
function startLoop() {
  if (looping) return; looping = true;
  setTimeout(() => syncNow(true), 1500);
  /* Con nube: cada 30 s sube cambios y cada 5 min baja todo. Solo PC: cada 6 h revisa Biblia y Mensajes nuevos */
  setTimeout(autoBackup, 3 * 60_000); setInterval(autoBackup, 60 * 60_000);
  /* Google Drive: guarda los cambios ~1 minuto después de hacerlos (si la iglesia conectó su cuenta) */
  setTimeout(() => gSync(false), 20_000); setInterval(() => gSync(false), 60_000);
  /* Registro central: avisa a vozdelanovia.com que esta iglesia existe (nombre, ciudad, usuarios, canciones, versión) */
  setTimeout(regPing, Number(Bun.env.VDN_REG_DELAY || 90_000)); setInterval(regPing, 6 * 3600_000);
  setTimeout(() => nubeSync(), 25_000); setInterval(() => nubeSync(), 45_000);
  setInterval(() => { if (syncing || !ST) return;
    if (ST.mode === "cloud") syncNow(Date.now() - (ST.lastPull ?? 0) > 5 * 60_000);
    else if (Date.now() - (ST.lastPull ?? 0) > (online === false ? 60_000 : 6 * 3600_000)) syncNow(true); }, 30_000);
}

/* ---------- Copias de seguridad ---------- */
const DIRS = () => ({ data: C.dataDir, brand: C.brandDir, fondos: C.fondosDir });
const stamp = () => { const d = new Date(); const z = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}-${z(d.getMinutes())}`; };
const rnd = (n: number) => Buffer.from(crypto.getRandomValues(new Uint8Array(n))).toString("base64url");
async function regPing(): Promise<boolean> {
  try {
    if (!ST || ST.mode === "cloud") return false;
    if (!(ST as any).regId) { (ST as any).regId = "pc_" + rnd(12); (ST as any).regSecret = rnd(24); await saveState(); }
    const cr = await C.db`SELECT data FROM docs WHERE col = 'config' AND id = 'church'`; const cfg = parseJ(cr[0]?.data) || {};
    await adminEmailFix();
    const us: any[] = (await C.db`SELECT username, name, role, email, active FROM users`).filter((u: any) => u.active !== false && u.active !== 0 && u.active !== "0");
    const cnt = async (col: string) => Number((await C.db`SELECT count(*) AS n FROM docs WHERE col = ${col}`)[0]?.n || 0);
    const gEmail = gStatus().email || "";
    const miembros = us.filter(u => u.email).map(u => ({ email: u.email, nombre: u.name, rol: u.role }));
    if (gEmail && !miembros.some(m => String(m.email).toLowerCase() === gEmail.toLowerCase())) miembros.push({ email: gEmail, nombre: "Google Drive", rol: "admin" });
    const admin = us.find(u => u.role === "admin" && u.email)?.email || gEmail;
    await fetch(SOURCE + "/api/reg/ping", { method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(15000),
      body: JSON.stringify({ id: (ST as any).regId, secret: (ST as any).regSecret, tipo: "pc", nombre: cfg.name || "", lugar: cfg.place || "", admin_email: admin, version: VERSION,
        users: us.filter(u => u.role !== "pending").length, songs: await cnt("songs"), programs: await cnt("programs"), miembros }) });
    return true;
  } catch (e) { console.error("regPing:", e); return false; }
}
/* ---------- Compartir la iglesia por internet (invitaciones): copia de alabanzas y programas en vozdelanovia.com ---------- */
let nubeBusy = false, remote: any[] = [], remoteAt = 0;
const regH = () => ({ "x-vdn-iglesia": (ST as any)?.regId || "", "x-vdn-clave": (ST as any)?.regSecret || "" });
async function nubeSync(force = false) {
  if (!ST || !(ST as any).nube || nubeBusy) return; nubeBusy = true;
  try {
    const H = regH();
    const r = await fetch(SOURCE + "/api/reg/datos", { headers: H, signal: AbortSignal.timeout(30000) });
    if (r.ok) { const j: any = await r.json(); if (j.rev && j.rev !== (ST as any).nubeRev && j.by !== "pc") { try { await mergeDatos(JSON.parse(j.data)); } catch {} (ST as any).nubeRev = j.rev; force = true; } }
    const lc = await lastChange(C.db);
    if (force || r.status === 404 || lc > ((ST as any).nubeUp || 0)) {
      const d: any = await driveDatos(); d.by = "pc";
      const u = await fetch(SOURCE + "/api/reg/datos", { method: "POST", headers: { ...H, "content-type": "application/json" }, body: JSON.stringify(d), signal: AbortSignal.timeout(60000) });
      if (u.ok) { (ST as any).nubeRev = d.rev; (ST as any).nubeUp = Date.now(); }
    }
    const m = await fetch(SOURCE + "/api/reg/miembros", { headers: H, signal: AbortSignal.timeout(15000) }); if (m.ok) { remote = (await m.json()).miembros || []; remoteAt = Date.now(); }
    await saveState();
  } catch {} finally { nubeBusy = false; }
}
async function churchName() { try { const r = await C.db`SELECT data FROM docs WHERE col = 'config' AND id = 'church'`; return String(parseJ(r[0]?.data)?.name || ""); } catch { return ""; } }
const safe = (t: string) => t.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 50);
async function backupNow(kind: "Manual" | "Automática") {
  const name = await churchName(); const dir = backupFolder();
  const out = `${dir}/Copia ${kind === "Manual" ? "" : "automática "}${safe(name) || "Voz de la Novia"} ${stamp()}.zip`.replace(/ +/g, " ");
  return makeBackup(C.db, DIRS(), ST, out, { church: name, mode: ST?.mode ?? "local", version: VERSION, kind });
}
function listBackups() { const dir = backupFolder(); const fs = require("node:fs");
  return fs.readdirSync(dir).filter((f: string) => /\.zip$/i.test(f)).map((f: string) => { const st = fs.statSync(`${dir}/${f}`); return { name: f, size: st.size, at: st.mtimeMs, auto: /automática/i.test(f) }; }).sort((a: any, b: any) => b.at - a.at); }
let autoBusy = false;
async function autoBackup() {
  if (!ST || autoBusy) return; autoBusy = true;
  try { const f = `${C.dataDir}/copias.json`; let s: any = {}; try { s = JSON.parse(readFileSync(f, "utf8")); } catch {}
    const ch = await lastChange(C.db); if (ch <= (s.change || 0) || Date.now() - (s.at || 0) < 20 * 3600_000) return;
    const r = await backupNow("Automática"); writeFileSync(f, JSON.stringify({ at: Date.now(), change: ch, path: r.path }));
    /* Se guardan las 8 automáticas más recientes */
    const fs = require("node:fs"); for (const b of listBackups().filter((x: any) => x.auto).slice(8)) try { fs.rmSync(`${backupFolder()}/${b.name}`, { force: true }); } catch {}
    console.log("Copia automática:", r.path);
  } catch (e) { console.error("copia automática", e); } finally { autoBusy = false; }
}
async function afterRestore() {
  await loadState(); C.resetIndex();
  try { const r = await C.db`SELECT data FROM docs WHERE col = 'config' AND id = 'church'`; if (r[0]) C.setCfg(parseJ(r[0].data)); } catch {}
  try { const r = await C.db`SELECT data FROM docs WHERE col = 'settings' AND id = 'proj-style'`; if (r[0]) C.setStyle(parseJ(r[0].data)); } catch {}
  if (ST) startLoop();
}

/* Lo que leen los teléfonos desde vozdelanovia.com/mi-iglesia (solo lectura) */
async function driveDatos() {
  const rows = await C.db`SELECT col, id, data, updated_at FROM docs WHERE col IN ('songs', 'programs')`;
  const songs: any[] = [], programs: any[] = []; const amap = gAudioMap();
  for (const r of rows) { const d = parseJ(r.data) || {}; if (d.deleted) continue;
    if (r.col === "songs") { const au = (d.audio || []).map((a: any) => ({ id: a.id, name: a.name || "", by: a.by || "", at: a.at || 0, size: a.size || 0, duration: a.duration || 0, gid: a.gid || amap[a.id] || "", ...(a.web ? { web: true } : {}) })).filter((a: any) => a.gid);
      songs.push({ id: r.id, title: d.title || "", key: d.key || "", body: d.body || "", bodyPro: d.bodyPro || "", author: d.author || "", tags: d.tags || [], ...(au.length ? { audio: au } : {}), updated_at: Number(r.updated_at) }); }
    else programs.push({ id: r.id, ...d, updated_at: Number(r.updated_at) }); }
  programs.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || b.updated_at - a.updated_at);
  songs.sort((a, b) => a.title.localeCompare(b.title, "es"));
  const deleted: any[] = [];
  for (const r of await C.db`SELECT id, data FROM docs WHERE col = 'trash'`) { const t = parseJ(r.data) || {}; if (t.col === "songs" || t.col === "programs") deleted.push({ col: t.col, id: t.id, at: Number(t.deletedAt) || 0 }); }
  const cr2 = await C.db`SELECT data FROM docs WHERE col = 'config' AND id = 'church'`; const place = String(parseJ(cr2[0]?.data)?.place || "");
  return { app: "vdn-datos", v: 1, church: await churchName(), place, reg: (ST as any)?.regId || undefined, regKey: (ST as any)?.regSecret || undefined, nube: (ST as any)?.nube || undefined, at: Date.now(), rev: Math.random().toString(36).slice(2) + Date.now().toString(36), by: "pc", songs, programs: programs.slice(0, 150), deleted: deleted.slice(-500) };
}
/* Junta lo que se cambió desde el teléfono (vozdelanovia.com/mi-iglesia) con lo de esta PC. Gana lo más reciente de cada alabanza o programa. */
async function mergeDatos(j: any) {
  let n = 0; const now = Date.now();
  if (ST && j?.nube && j.reg && j.regKey) { const X = ST as any; if (!X.regId) { X.regId = j.reg; X.regSecret = j.regKey; } if (X.regId === j.reg && !X.nube) { X.nube = true; await saveState(); setTimeout(() => nubeSync(true), 3000); } }
  for (const [col, list] of [["songs", j?.songs || []], ["programs", j?.programs || []]] as [string, any[]][]) for (const it of list) {
    if (!it || typeof it.id !== "string" || !it.id || it.id.length > 80) continue;
    const ru = Number(it.updated_at) || 0; const loc = (await C.db`SELECT data, updated_at FROM docs WHERE col = ${col} AND id = ${it.id}`)[0];
    if (loc ? ru <= Number(loc.updated_at) : !ru) continue;
    if (!loc) { const tr = (await C.db`SELECT data FROM docs WHERE col = 'trash' AND id = ${col + ":" + it.id}`)[0]; if (tr && Number(parseJ(tr.data)?.deletedAt) >= ru) continue; }
    const base = loc ? (parseJ(loc.data) || {}) : {}; const { updated_at, id, ...rest } = it;
    /* Audios: se conservan los de esta PC y se suman los que se subieron desde el teléfono (y se quitan los del teléfono que allá se borraron) */
    let audio = base.audio;
    if (col === "songs" && Array.isArray(rest.audio)) { const inc = rest.audio.filter((a: any) => a && /^[a-f0-9]{24}\.[a-z0-9]+$/.test(String(a.id)) && typeof a.gid === "string" && /^[\w-]{10,100}$/.test(a.gid));
      const ids = new Set(inc.map((a: any) => a.id)); const mine = (base.audio || []).filter((a: any) => !(a.web && !ids.has(a.id)));
      const have = new Set(mine.map((a: any) => a.id)); audio = [...mine, ...inc.filter((a: any) => a.web && !have.has(a.id)).map((a: any) => ({ id: a.id, name: String(a.name || "Audio").slice(0, 80), by: String(a.by || "Teléfono").slice(0, 60), at: Number(a.at) || now, size: Number(a.size) || 0, gid: a.gid, web: true }))];
      audio = audio.map((a: any) => { const i = inc.find((x: any) => x.id === a.id); return i && !a.gid ? { ...a, gid: i.gid } : a; }); }
    const data = col === "songs" ? { ...base, ...(audio ? { audio } : {}), title: String(rest.title || "").slice(0, 200), key: String(rest.key || ""), body: String(rest.body || ""), ...(rest.bodyPro != null ? { bodyPro: String(rest.bodyPro) } : {}), author: String(rest.author || ""), tags: Array.isArray(rest.tags) ? rest.tags : (base.tags || []) } : { ...base, ...rest };
    await C.db`INSERT INTO docs (col, id, data, updated_at) VALUES (${col}, ${it.id}, ${JSON.stringify(data)}::jsonb, ${now})
               ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`; n++;
  }
  for (const t of j?.deleted || []) {
    if (!t || !["songs", "programs"].includes(t.col) || typeof t.id !== "string") continue;
    const loc = (await C.db`SELECT data, updated_at FROM docs WHERE col = ${t.col} AND id = ${t.id}`)[0]; if (!loc || Number(loc.updated_at) > Number(t.at)) continue;
    const item = parseJ(loc.data) || {};
    await C.db`INSERT INTO docs (col, id, data, updated_at) VALUES ('trash', ${t.col + ":" + t.id}, ${JSON.stringify({ col: t.col, id: t.id, item, title: item.title ?? "", deletedBy: "Teléfono", deletedAt: Number(t.at) || now })}::jsonb, ${now})
               ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
    await C.db`DELETE FROM docs WHERE col = ${t.col} AND id = ${t.id}`; n++;
  }
  if (typeof j?.church === "string" && j.church.trim() && j.by === "web" && !(await churchName())) { const cfg = { name: j.church.trim().slice(0, 80), logo: "/vdn-emblem.jpg?v=1" }; await putDoc("config", "church", cfg); C.setCfg(cfg); }
  return n;
}
const gDir = (label: string) => label === "marca" ? C.brandDir : label === "fondos" ? C.fondosDir : ["medios", "audio", "libros"].includes(label) ? `${C.dataDir}/${label}` : null;
/* Después de entrar con Google: crear la iglesia, traerla de Drive o solo conectar */
/* Programas creados con Google antes de 1.19.1: el administrador quedó sin correo, y al «Entrar con Google» con la misma cuenta
   se creaba otra cuenta «esperando aprobación». Si la cuenta de Google Drive de la iglesia no es de nadie, es del primer administrador. */
async function adminEmailFix() {
  try { const g = String(gStatus().email || "").trim().toLowerCase(); if (!g) return;
    const [has] = await C.db`SELECT id FROM users WHERE lower(email) = ${g} AND role <> 'pending'`; if (has) return;
    const [adm] = await C.db`SELECT id FROM users WHERE role = 'admin' AND (email IS NULL OR email = '') ORDER BY id LIMIT 1`; if (!adm) return;
    await C.db`UPDATE users SET email = NULL WHERE lower(email) = ${g} AND role = 'pending'`;   // la cuenta repetida suelta el correo
    await C.db`UPDATE users SET email = ${g}, updated_at = ${Date.now()} WHERE id = ${adm.id}`; console.log("Correo de Google asignado al administrador");
  } catch (e) { console.error("adminEmailFix:", e); }
}
async function gFinish(P: any) {
  const x = P.extra || {}; const email = gStatus().email;
  if (P.intent === "login") { await adminEmailFix(); P.result = await loginWithEmail(C.db, C.publicUser, P.email, P.name); P.status = "done"; return; }
  if (P.intent === "new") {
    if (Number((await C.db`SELECT count(*) AS n FROM users`)[0].n) > 0) throw new Error("Este programa ya tiene una iglesia configurada.");
    let username = (email.split("@")[0] || "admin").toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 30); if (username.length < 2) username = "admin";
    const name = (String(x.name || "").trim() || username).toUpperCase().slice(0, 40); const church = String(x.church || "").trim().slice(0, 80) || "Mi iglesia";
    /* el administrador queda con el correo de Google: así luego puede «Entrar con Google» o recuperar su contraseña */
    const [nu] = await C.db`INSERT INTO users (username, name, full_name, role, pass_hash, created_at, updated_at, email) VALUES (${username}, ${name}, ${""}, ${"admin"}, ${await Bun.password.hash(String(x.password || ""))}, ${Date.now()}, ${Date.now()}, ${String(email || "").toLowerCase() || null}) RETURNING *`;
    ST = { mode: "local", cloud: SOURCE, srcIds: [] }; await saveState();
    const cfg = { name: church, logo: "/vdn-emblem.jpg?v=1", place: String(x.place || "").trim().slice(0, 80) }; await putDoc("config", "church", cfg); C.setCfg(cfg); startLoop();
    P.result = { token: await newSession(nu.id), user: C.publicUser(nu), username, email }; P.status = "done";
    gSync(true); return;
  }
  if (P.intent === "restore") {
    P.msg = "Buscando tu iglesia en Google Drive…";
    const ch = await findChurches(); if (!ch.length) throw new Error(`En la cuenta ${email} no hay ninguna iglesia de Voz de la Novia. Revisa que sea la cuenta correcta o elige "Crear mi iglesia con Google".`);
    const f = ch.find((c: any) => c.id === x.folder);
    if (!f) { if (ch.length === 1) { x.folder = ch[0].id; P.extra = x; return gFinish(P); }
      /* La cuenta tiene varias iglesias: que la persona elija cuál bajar */
      P.choices = ch.map((c: any) => ({ id: c.id, name: String(c.name || "").replace(/^Voz de la Novia – /, "") || "Mi iglesia", at: c.modifiedTime || "" })); P.status = "choose"; P.msg = ""; return; }
    P.msg = "Bajando tu iglesia…";
    const rr: any = await gRestore(f.id, f.name, (buf) => restoreBackup(C.db, DIRS(), buf), gDir);
    if (rr && rr.datosOnly) {
      /* Iglesia creada desde el teléfono: se crea aquí con sus alabanzas y programas; el administrador es esta cuenta de Google */
      const j = rr.datosOnly; let username = (email.split("@")[0] || "admin").toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 30); if (username.length < 2) username = "admin";
      const pw = Math.random().toString(36).slice(2, 10);
      const [nu] = await C.db`INSERT INTO users (username, name, full_name, role, pass_hash, created_at, updated_at, email) VALUES (${username}, ${username.toUpperCase().slice(0, 20)}, ${""}, ${"admin"}, ${await Bun.password.hash(pw)}, ${Date.now()}, ${Date.now()}, ${email || null}) RETURNING *`;
      ST = { mode: "local", cloud: SOURCE, srcIds: [] } as any; if (j.reg && j.regKey) { (ST as any).regId = j.reg; (ST as any).regSecret = j.regKey; } await saveState();
      const cfg = { name: String(j.church || "").trim().slice(0, 80) || String(f.name || "").replace(/^Voz de la Novia – /, "") || "Mi iglesia", logo: "/vdn-emblem.jpg?v=1", place: String(j.place || "").slice(0, 80) }; await putDoc("config", "church", cfg); C.setCfg(cfg);
      await mergeDatos({ ...j, by: "web" }); startLoop(); gMark(await lastChange(C.db));
      P.result = { token: await newSession(nu.id), user: C.publicUser(nu), church: cfg.name, username, password: pw }; P.status = "done"; gSync(true); return;
    }
    await afterRestore(); gMark(await lastChange(C.db));
    const [adm] = await C.db`SELECT * FROM users WHERE role = 'admin' ORDER BY id LIMIT 1`; const u = adm || (await C.db`SELECT * FROM users ORDER BY id LIMIT 1`)[0];
    P.result = { token: await newSession(u.id), user: C.publicUser(u), church: String(f.name || "").replace(/^Voz de la Novia – /, "") }; P.status = "done"; return;
  }
  P.result = { ok: true, email }; P.status = "done"; gSync(true);
}
const gPage = (ok: boolean, msg = "") => new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Voz de la Novia</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#000;color:#efece4;font:17px/1.5 system-ui,sans-serif;text-align:center;padding:20px"><div><img src="/icon-192.png" alt="" width="84" style="border-radius:20px"><h1 style="font-size:24px">${ok ? "✔ Listo, ya entraste con Google" : "No se pudo entrar con Google"}</h1><p style="color:#a7a395;max-width:420px">${ok ? "Ya puedes cerrar esta pestaña y volver a <b>Voz de la Novia</b>." : String(msg).replace(/[<>&]/g, "")}</p></div><script>setTimeout(()=>{try{window.close()}catch(e){}},2500)</script></body></html>`, { headers: { "content-type": "text/html; charset=utf-8" } });

export async function authCfg() { return gConfig(); }
export function desktopHtml(h: string) {
  return h.replace("</body>", '<script src="/escritorio.js?v=14" defer></script></body>');
}

/* ---- Llamadas a la nube ---- */
async function cloud(path: string, opt: RequestInit = {}, ms = 20000) {
  const headers: any = { ...(opt.headers as any || {}) };
  if (ST?.token) headers.authorization = `Bearer ${ST.token}`;
  if (opt.body && !headers["content-type"]) headers["content-type"] = "application/json";
  const r = await fetch(ST!.cloud + path, { ...opt, headers, signal: AbortSignal.timeout(ms) });
  if (r.status === 401 && ST) { ST.needLogin = true; await saveState(); }
  return r;
}
const cleanUrl = (u: string) => { let s = String(u || "").trim().replace(/\/+$/, ""); if (s && !/^https?:\/\//i.test(s)) s = "https://" + s; return s; };

async function pendingRows() {
  const from = ST?.pushedId ?? 0;
  const rows = await C.db`SELECT id, col, doc_id FROM changes WHERE id > ${from} AND col IN ('songs', 'programs', 'playlists') ORDER BY id`;
  const last = rows.length ? Number(rows[rows.length - 1].id) : from;
  const seen = new Map<string, { col: string; id: string }>();
  for (const r of rows) seen.set(r.col + ":" + r.doc_id, { col: r.col, id: r.doc_id });
  return { items: [...seen.values()], last };
}

async function push() {
  const { items, last } = await pendingRows();
  if (!items.length) return 0;
  const writes: any[] = [], trash: string[] = [], dels: [string, string][] = [];
  for (const it of items) {
    const r = await C.db`SELECT data FROM docs WHERE col = ${it.col} AND id = ${it.id}`;
    if (r[0]) { const d = parseJ(r[0].data); delete d.ownerId; delete d.owner; delete d.audio; writes.push({ col: it.col, id: it.id, data: d }); }
    else if (it.col === "songs") trash.push(it.id); else dels.push([it.col, it.id]);
  }
  for (let i = 0; i < writes.length; i += 100) {
    const chunk = writes.slice(i, i + 100);
    const r = await cloud("/api/batch", { method: "POST", body: JSON.stringify({ writes: chunk }) }, 60000);
    if (r.status === 403) { for (const w of chunk) { const x = await cloud(`/api/${w.col}/${encodeURIComponent(w.id)}`, { method: "PUT", body: JSON.stringify(w.data) }); if (!x.ok && x.status !== 403) throw new Error("subida " + x.status); } }
    else if (!r.ok) throw new Error("subida " + r.status);
  }
  for (let i = 0; i < trash.length; i += 400) {
    const r = await cloud("/api/trash", { method: "POST", body: JSON.stringify({ ids: trash.slice(i, i + 400) }) });
    if (!r.ok && r.status !== 403) throw new Error("papelera " + r.status);
  }
  for (const [dcol, id] of dels) { const r = await cloud(`/api/${dcol}/${encodeURIComponent(id)}`, { method: "DELETE" }); if (!r.ok && r.status !== 404 && r.status !== 403) throw new Error("borrar " + r.status); }
  ST!.pushedId = last; ST!.lastPush = Date.now(); await saveState();
  return items.length;
}

async function download(path: string, dest: string) {
  if (existsSync(dest)) return;
  try { const r = await cloud(path, {}, 30000); if (r.ok) writeFileSync(dest, new Uint8Array(await r.arrayBuffer())); } catch {}
}

async function pull(full: boolean) {
  const r = await cloud("/api/data", {}, 60000); if (!r.ok) throw new Error("datos " + r.status);
  const d = await r.json();
  const { items: pend } = await pendingRows(); const busy = new Set(pend.map(x => x.col + ":" + x.id));
  const cu = ST!.cloudUser?.id, lu = ST!.localUserId;
  await C.db.begin(async (tx: any) => {
    for (const col of ["songs", "programs", "playlists"]) {
      const list: any[] = d[col] || []; const ids = new Set<string>();
      for (const it of list) {
        const id = String(it.id); ids.add(id); if (busy.has(col + ":" + id)) continue;
        const data = { ...it }; delete data.id;
        if (col !== "songs") { if (data.ownerId != null && data.ownerId === cu) data.ownerId = lu; else if (data.ownerId != null) continue; }
        await tx`INSERT INTO docs (col, id, data, updated_at) VALUES (${col}, ${id}, ${JSON.stringify(data)}::jsonb, ${Date.now()})
                 ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`;
      }
      const local = await tx`SELECT id FROM docs WHERE col = ${col}`;
      for (const l of local) if (!ids.has(l.id) && !busy.has(col + ":" + l.id)) await tx`DELETE FROM docs WHERE col = ${col} AND id = ${l.id}`;
    }
  });
  /* Nombre y logo de la iglesia, estilo de la pantalla */
  try { const c = await (await cloud("/api/config")).json(); if (c && c.name) {
    const lm = String(c.logo || "").match(/^\/marca\/(logo-[a-z0-9]{4,16}\.png)/); if (lm) await download("/marca/" + lm[1], `${C.brandDir}/${lm[1]}`);
    await putDoc("config", "church", c); C.setCfg(c); } } catch {}
  try { const s = await (await cloud("/api/proyector/estilo")).json(); if (s && s.font) {
    for (const v of [s.img, s.obsBg]) { const fm = String(v || "").match(/^\/fondo\/([a-f0-9]{24}\.jpg)$/); if (fm) await download("/fondo/" + fm[1], `${C.fondosDir}/${fm[1]}`); }
    { const lm = String(s.logo || "").match(/^\/marca\/(logo-[a-z0-9]{4,16}\.png)$/); if (lm) await download("/marca/" + lm[1], `${C.brandDir}/${lm[1]}`); }
    await putDoc("settings", "proj-style", s); C.setStyle(s); } } catch {}
  ST!.lastPull = Date.now(); ST!.needLogin = false; await saveState();
  if (full) await pullExtras();
}
/* Biblia, Mensajes y Material de Interés: cada parte por separado, para que un error en una no frene a las otras */
let partErrors: string[] = [];
async function pullExtras() {
  partErrors = [];
  const step = async (name: string, f: () => Promise<any>) => { try { await f(); } catch (e: any) { const m = `${name}: ${String(e?.message || e).slice(0, 160)}`; partErrors.push(m); console.error("Sincronizar", m); } };
  await step("Biblia", pullBible);
  await step("Mensajes", pullSermons);
  await step("Material de Interés", pullLibros);
  if (ST?.mode === "cloud") await step("Medios", pullMedios);
}
/* Medios para proyectar (PowerPoint, PDF, imágenes): se bajan las imágenes ya convertidas */
async function pullMedios() {
  const r = await cloud("/api/medios", {}, 60000); if (!r.ok) throw new Error("lista " + r.status);
  const list: any[] = (await r.json()).medios || []; const dir = `${C.dataDir}/medios`; ensureDir(dir);
  const local = await C.db`SELECT id FROM docs WHERE col = 'medios'`; const have = new Set<string>(local.map((x: any) => x.id)); const want = new Set(list.map(m => m.id));
  for (const m of list) { if (!/^[a-f0-9]{16}$/.test(m.id) || (m.status && m.status !== "ready")) continue; ensureDir(`${dir}/${m.id}/t`);
    for (let n = 1; n <= (m.pages || 0); n++) { await download(`/medio/${m.id}/${n}.jpg`, `${dir}/${m.id}/${n}.jpg`); await download(`/medio/${m.id}/t/${n}.jpg`, `${dir}/${m.id}/t/${n}.jpg`); }
    const data = { ...m }; delete data.id; await putDoc("medios", m.id, data); }
  for (const id of have) if (!want.has(id)) { await C.db`DELETE FROM docs WHERE col = 'medios' AND id = ${id}`; try { require("node:fs").rmSync(`${dir}/${id}`, { recursive: true, force: true }); } catch {} }
}
/* Material de Interés (PDF): se baja el archivo y las páginas se dibujan en esta PC */
let librosProgress = "";
async function pullLibros() {
  const r = await cloud("/api/libros", {}, 60000); if (!r.ok) throw new Error("lista " + r.status);
  const list: any[] = (await r.json()).libros || [];
  const dir = `${C.dataDir}/libros`; ensureDir(dir);
  const local = await C.db`SELECT id FROM docs WHERE col = 'libros'`; const have = new Set<string>(local.map((x: any) => x.id));
  const want = new Set(list.map(b => b.id)); let i = 0;
  for (const b of list) {
    i++; if (!/^[a-f0-9]{16}$/.test(b.id)) continue;
    const f = `${dir}/${b.id}/doc.pdf`;
    if (!existsSync(f)) {
      librosProgress = `${i} de ${list.length}`;
      const x = await cloud(`/libro/${b.id}.pdf?s=${encodeURIComponent(b.sig)}`, {}, 300000); if (!x.ok) continue;
      ensureDir(`${dir}/${b.id}`); writeFileSync(f, new Uint8Array(await x.arrayBuffer()));
    }
    const data = { title: b.title, author: b.author, cat: b.cat, desc: b.desc, public: b.public, pages: b.pages, size: b.size, orig: b.orig, by: b.by, at: b.at };
    await putDoc("libros", b.id, data);
  }
  const mine = new Set(ST?.mode === "local" ? (ST.srcLibros || []) : have);
  for (const id of have) if (mine.has(id) && !want.has(id)) { await C.db`DELETE FROM docs WHERE col = 'libros' AND id = ${id}`; try { require("node:fs").rmSync(`${dir}/${id}`, { recursive: true, force: true }); } catch {} }
  if (ST?.mode === "local") { ST.srcLibros = [...want]; await saveState(); }
  librosProgress = "";
}
/* Biblia RVR1960: se baja una vez y queda en la PC */
async function pullBible() {
  const rv = `${C.dataDir}/rvr1960.json.gz`; if (existsSync(rv)) return;
  const v = await (await cloud("/biblia/versiones")).json();
  if (!(v.versions || []).some((x: any) => x.id === "RVR1960")) return;
  const t = await (await cloud("/biblia/rvr1960.json", {}, 180000)).text(); JSON.parse(t);
  const gz = Bun.gzipSync(new TextEncoder().encode(t)); writeFileSync(rv, gz); C.setRvr(gz);
}

async function pullSermons() {
  const r = await cloud("/api/sermons", {}, 60000); if (!r.ok) return;
  const list: any[] = (await r.json()).sermons || [];
  const local = await C.db`SELECT id, data FROM docs WHERE col = 'sermons'`;
  const have = new Map<string, number>(); for (const l of local) { const d = parseJ(l.data); have.set(l.id, (d.paras || []).length); }
  const want = new Set(list.map(s => s.id));
  const todo = list.filter(s => have.get(s.id) !== s.n);
  let done = 0, changed = false;
  const work = async () => { while (todo.length) { const s = todo.shift()!;
    try { const x = await cloud(`/api/sermons/${encodeURIComponent(s.id)}`, {}, 60000); if (x.ok) { const d = await x.json(); delete d.id; await putDoc("sermons", s.id, d); changed = true; } } catch {}
    done++; sermonsProgress = `${done} de ${done + todo.length}`; } };
  await Promise.all(Array.from({ length: 6 }, work));
  /* Con nube: la PC queda igual que la nube. Solo PC: se respetan los mensajes que la iglesia importó por su cuenta */
  const mine = new Set(ST?.mode === "local" ? (ST.srcIds || []) : have.keys());
  for (const id of have.keys()) if (mine.has(id) && !want.has(id)) { await C.db`DELETE FROM docs WHERE col = 'sermons' AND id = ${id}`; changed = true; }
  if (ST?.mode === "local") { ST.srcIds = [...want]; await saveState(); }
  sermonsProgress = ""; if (changed) C.resetIndex();
}

export async function syncNow(full = false) {
  if (!ST || syncing) return;
  syncing = true; lastTry = Date.now();
  try {
    if (ST.mode === "local") {
      if (!ST.cloud) ST.cloud = SOURCE;
      await pullExtras();
      ST.lastPull = Date.now(); await saveState();
    } else {
      await push();
      await pull(full);
    }
    online = true; lastError = "";
  } catch (e: any) {
    const msg = String(e?.message || e);
    online = !/fetch|timed? ?out|abort|connect|network|ENOTFOUND|getaddrinfo|unable/i.test(msg) ? true : false;
    lastError = online ? msg : "sin internet";
  } finally { syncing = false; }
}

async function status() {
  checkUpdate();
  const nUsers = Number((await C.db`SELECT count(*) AS n FROM users`)[0].n); gConfig().catch(() => {});
  const pend = ST?.mode === "cloud" ? (await pendingRows()).items.length : 0;
  return { configured: nUsers > 0, mode: ST?.mode ?? null, cloud: ST?.cloud ?? null, user: ST?.cloudUser?.username ?? null,
    version: VERSION, update: latest && vnum(latest) > vnum(VERSION) ? latest : null, updateNotes: latest && vnum(latest) > vnum(VERSION) ? latestNotes.slice(0, 20) : [], native: Bun.env.VDN_NATIVE === "1",
    online, syncing, pending: pend, rvr: existsSync(`${C.dataDir}/rvr1960.json.gz`), nSermons: Number((await C.db`SELECT count(*) AS n FROM docs WHERE col = 'sermons'`)[0].n), lastPull: ST?.lastPull ?? null, lastPush: ST?.lastPush ?? null, lastTry, error: [lastError, ...partErrors].filter(Boolean).join(" · "), libros: librosProgress, needLogin: !!ST?.needLogin, sermons: sermonsProgress,
    nube: !!(ST as any)?.nube, remotePending: remote.filter(x => x.rol === "pending").length,
    lan: Object.values(networkInterfaces()).flat().filter((n: any) => n && n.family === "IPv4" && !n.internal).map((n: any) => `http://${n.address}:${Bun.env.PORT || 4747}`), google: gStatus() };
}

async function newSession(uid: number) {
  const token = randomBytes(32).toString("hex");
  await C.db`INSERT INTO sessions (token, user_id, created_at) VALUES (${token}, ${uid}, ${Date.now()})`;
  return token;
}
async function localUser(req: Request) {
  const h = req.headers.get("authorization") ?? ""; if (!h.startsWith("Bearer ")) return null;
  const r = await C.db`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ${h.slice(7)}`; return r[0] ?? null;
}

export async function desktopRoute(req: Request, p: string): Promise<Response | null> {
  const J = C.json;
  if (p === "/api/desktop/status") return J(await status());
  if (p === "/escritorio.js") return new Response(Bun.file(`${C.appDir}/public/escritorio.js`), { headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-cache" } });
  const configured = Number((await C.db`SELECT count(*) AS n FROM users`)[0].n) > 0;
  /* ---- Google Drive de la iglesia ---- */
  if (p === "/api/desktop/google/config") { const c = await gConfig(); return J({ available: !!c.id }); }
  if (p === "/google/callback") {
    let P: any; try { P = await gCallback(new URL(req.url).searchParams); } catch (e: any) { return gPage(false, String(e?.message || e)); }
    if (P.status === "working") gFinish(P).catch((e: any) => { P.status = "error"; P.error = String(e?.message || e); });
    return gPage(P.status !== "error", P.error);
  }
  if (p === "/api/desktop/google/start" && req.method === "POST") {
    const b = await req.json().catch(() => ({})); const intent = String(b.intent || "");
    if (intent === "new" || intent === "restore") { if (configured) return J({ error: "Este programa ya tiene una iglesia configurada." }, 409); }
    else if (intent === "login") { if (!configured) return J({ error: "Primero configura la iglesia." }, 400); }
    else if (intent === "link") { const u = await localUser(req); if (!u || u.role !== "admin") return J({ error: "Solo el administrador puede conectar Google Drive." }, 403); }
    else return J({ error: "bad" }, 400);
    if (intent === "new") { if (!String(b.church || "").trim()) return J({ error: "Escribe el nombre de tu iglesia." }, 400); if (String(b.password || "").length < 4) return J({ error: "La contraseña debe tener al menos 4 caracteres." }, 400); }
    try { const r = await gStart(intent, { church: b.church, name: b.name, password: b.password, folder: b.folder, place: b.place }); openExternal(r.url); return J(r); }
    catch (e: any) { return J({ error: String(e?.message || e) }, 400); }
  }
  if (p === "/api/desktop/google/poll") {
    const P = gPending(new URL(req.url).searchParams.get("state") || ""); if (!P) return J({ status: "error", error: "El ingreso venció. Inténtalo otra vez." });
    return J({ status: P.status, msg: P.msg || gStatus().progress || "", error: P.error || "", result: P.status === "done" ? P.result : undefined, choices: P.status === "choose" ? P.choices : undefined, email: P.status === "choose" ? gStatus().email : undefined });
  }
  if (p === "/api/desktop/google/choose" && req.method === "POST") {
    if (configured) return J({ error: "Este programa ya tiene una iglesia configurada." }, 409);
    const b = await req.json().catch(() => ({})); const P: any = gPending(String(b.state || ""));
    if (!P || P.status !== "choose" || !(P.choices || []).some((c: any) => c.id === b.folder)) return J({ error: "El ingreso venció. Inténtalo otra vez." }, 400);
    P.extra = { ...(P.extra || {}), folder: String(b.folder) }; P.status = "working"; P.msg = "Bajando tu iglesia…";
    gFinish(P).catch((e: any) => { P.status = "error"; P.error = String(e?.message || e); }); return J({ ok: true });
  }
  if (p === "/api/desktop/google/sync" && req.method === "POST") { const u = await localUser(req); if (!u || u.role !== "admin") return J({ error: "forbidden" }, 403); gSync(true); return J(gStatus()); }
  if (p === "/api/desktop/google/disconnect" && req.method === "POST") { const u = await localUser(req); if (!u || u.role !== "admin") return J({ error: "forbidden" }, 403); await gDisconnect(); return J(gStatus()); }
  if (!configured && (p === "/" || p === "/index.html" || p === "/configurar"))
    return new Response(Bun.file(`${C.appDir}/public/escritorio.html`), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
  if (p === "/api/desktop/setup" && req.method === "POST") {
    if (configured) return J({ error: "ya_configurado" }, 409);
    const b = await req.json().catch(() => ({}));
    const username = String(b.username ?? "").trim().toLowerCase(); const password = String(b.password ?? "");
    if (!/^[a-z0-9._-]{2,30}$/.test(username) || password.length < 4) return J({ error: "Usuario o contraseña no válidos (mínimo 4 caracteres)." }, 400);
    if (b.mode === "cloud") {
      const url = cleanUrl(b.url); if (!url) return J({ error: "Escribe la dirección de la nube de tu iglesia." }, 400);
      let lr: any;
      try { const r = await fetch(url + "/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, password }), signal: AbortSignal.timeout(20000) });
        lr = await r.json().catch(() => ({})); if (!r.ok) return J({ error: r.status === 403 ? "Usuario o contraseña incorrectos en la nube." : r.status === 429 ? "Demasiados intentos; espera unos minutos." : "La nube respondió con error " + r.status }, 400);
      } catch { return J({ error: "No se pudo conectar con esa dirección. Revisa el internet y la dirección." }, 400); }
      const cu = lr.user;
      const [nu] = await C.db`INSERT INTO users (username, name, full_name, role, pass_hash, created_at, updated_at) VALUES (${username}, ${cu.name || username.toUpperCase()}, ${cu.full_name || ""}, ${cu.role === "admin" ? "admin" : "moderator"}, ${await Bun.password.hash(password)}, ${Date.now()}, ${Date.now()}) RETURNING *`;
      ST = { mode: "cloud", cloud: url, token: lr.token, cloudUser: cu, localUserId: nu.id, pushedId: 0 };
      await saveState();
      try { await pull(false); online = true; } catch (e: any) { lastError = String(e?.message || e); }
      startLoop();
      return J({ token: await newSession(nu.id), user: C.publicUser(nu) });
    }
    const church = String(b.church ?? "").trim().slice(0, 80) || "Mi iglesia";
    const name = (String(b.name ?? "").trim() || username).toUpperCase().slice(0, 40);
    const [nu] = await C.db`INSERT INTO users (username, name, full_name, role, pass_hash, created_at, updated_at) VALUES (${username}, ${name}, ${""}, ${"admin"}, ${await Bun.password.hash(password)}, ${Date.now()}, ${Date.now()}) RETURNING *`;
    ST = { mode: "local", cloud: SOURCE, srcIds: [] }; await saveState();
    const cfg = { name: church, logo: "/vdn-emblem.jpg?v=1", place: String(b.place ?? "").trim().slice(0, 80) }; await putDoc("config", "church", cfg); C.setCfg(cfg);
    startLoop();
    return J({ token: await newSession(nu.id), user: C.publicUser(nu) });
  }
  if (p === "/api/desktop/invite" && req.method === "POST") {
    const u = await localUser(req); if (!u || u.role !== "admin") return J({ error: "Solo el administrador puede invitar." }, 403);
    if (!ST || ST.mode === "cloud") return J({ error: "Esta PC está conectada a otra nube." }, 400);
    const b = await req.json().catch(() => ({}));
    if (!(await regPing())) return J({ error: "Se necesita internet para crear la invitación." }, 503);
    (ST as any).nube = true; await saveState(); await nubeSync(true);
    try { const r = await fetch(SOURCE + "/api/reg/invite", { method: "POST", headers: { ...regH(), "content-type": "application/json" }, body: JSON.stringify({ nuevo: !!b.nuevo }), signal: AbortSignal.timeout(15000) });
      const j: any = await r.json(); if (!r.ok) throw new Error(j.error || "error"); return J({ ...j, church: await churchName(), miembros: remote }); }
    catch { return J({ error: "No se pudo crear la invitación. Revisa el internet." }, 503); }
  }
  if (p === "/api/desktop/miembros") {
    const u = await localUser(req); if (!u || u.role !== "admin") return J({ error: "forbidden" }, 403);
    if (!(ST as any)?.nube) return J({ miembros: [] });
    try { const r = await fetch(SOURCE + "/api/reg/miembros", { method: req.method === "POST" ? "POST" : "GET", headers: { ...regH(), "content-type": "application/json" }, body: req.method === "POST" ? await req.text() : undefined, signal: AbortSignal.timeout(15000) });
      const j: any = await r.json(); if (r.ok) { remote = j.miembros || []; remoteAt = Date.now(); } return J(j, r.status); }
    catch { return J({ error: "Sin internet" }, 503); }
  }
  if (p === "/api/desktop/sync" && req.method === "POST") {
    if (!(await localUser(req))) return J({ error: "unauthorized" }, 401);
    await syncNow(true); return J(await status());
  }
  /* Empezar de nuevo: vuelve a la pantalla de bienvenida (p. ej. para pasar de "solo esta PC" a la nube de la iglesia).
     Se conservan la Biblia y los Mensajes ya bajados. */
  if (p === "/api/desktop/reset" && req.method === "POST") {
    const u = await localUser(req); if (!u || u.role !== "admin") return J({ error: "Solo el administrador puede hacerlo." }, 403);
    const b = await req.json().catch(() => ({}));
    if (!(await Bun.password.verify(String(b.password ?? ""), u.pass_hash))) return J({ error: "Contraseña incorrecta." }, 400);
    try { await backupNow("Manual"); } catch {}
    await C.db.begin(async (tx: any) => {
      await tx`DELETE FROM sessions`; await tx`DELETE FROM changes`; await tx`DELETE FROM user_log`;
      await tx`DELETE FROM docs WHERE col IN ('songs', 'programs', 'trash', 'desktop', 'config', 'settings')`;
      await tx`DELETE FROM users`;
    });
    ST = null; C.setCfg({}); online = null; lastError = ""; await gDisconnect();
    return J({ ok: true });
  }
  if (p === "/api/desktop/backup" && req.method === "POST") {
    const u = await localUser(req); if (!u || u.role !== "admin") return J({ error: "Solo el administrador puede hacer la copia." }, 403);
    try { const r = await backupNow("Manual");
      if (process.platform === "win32") try { Bun.spawn(["explorer", `/select,${r.path.replace(/\//g, "\\")}`], { stdout: "ignore", stderr: "ignore", windowsHide: true } as any); } catch {}
      return J({ ...r, folder: backupFolder() }); }
    catch (e: any) { return J({ error: "No se pudo hacer la copia: " + String(e?.message || e) }, 500); }
  }
  if (p === "/api/desktop/backups" && req.method === "GET") {
    const u = configured ? await localUser(req) : null; if (configured && (!u || u.role !== "admin")) return J({ error: "forbidden" }, 403);
    return J({ folder: backupFolder(), backups: listBackups() });
  }
  if (p === "/api/desktop/open-backups" && req.method === "POST") { if (process.platform === "win32") openExternal(backupFolder()); return J({ ok: true }); }
  /* Restaurar una copia: desde un archivo elegido o desde la carpeta de copias. En la pantalla de bienvenida no pide usuario. */
  if (p === "/api/desktop/restore" && req.method === "POST") {
    if (configured) { const u = await localUser(req); if (!u || u.role !== "admin") return J({ error: "Solo el administrador puede restaurar una copia." }, 403);
      if (!(await Bun.password.verify(decodeURIComponent(req.headers.get("x-password") || ""), u.pass_hash))) return J({ error: "Contraseña incorrecta." }, 400); }
    try { const file = new URL(req.url).searchParams.get("file"); let buf: Uint8Array;
      if (file) { if (!/^[^\\/]+\.zip$/i.test(file)) return J({ error: "bad" }, 400); buf = new Uint8Array(readFileSync(`${backupFolder()}/${file}`)); }
      else buf = new Uint8Array(await req.arrayBuffer());
      if (configured) try { await backupNow("Automática"); } catch {}   /* por si acaso: copia de lo que había antes */
      const r = await restoreBackup(C.db, DIRS(), buf); await afterRestore(); return J({ ok: true, ...r });
    } catch (e: any) { return J({ error: String(e?.message || e) }, 400); }
  }
  if (p === "/api/desktop/relogin" && req.method === "POST") {
    const u = await localUser(req); if (!u || !ST || ST.mode !== "cloud") return J({ error: "unauthorized" }, 401);
    const b = await req.json().catch(() => ({}));
    try { const r = await fetch(ST.cloud + "/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: ST.cloudUser?.username ?? u.username, password: String(b.password ?? "") }), signal: AbortSignal.timeout(20000) });
      const lr = await r.json().catch(() => ({})); if (!r.ok) return J({ error: "Contraseña incorrecta en la nube." }, 400);
      ST.token = lr.token; ST.cloudUser = lr.user; ST.needLogin = false; await saveState(); syncNow(true); return J({ ok: true });
    } catch { return J({ error: "Sin conexión con la nube." }, 400); }
  }
  /* Abrir un enlace en el navegador normal de Windows (WhatsApp, página de descarga…) */
  if (p === "/api/desktop/open" && req.method === "POST") {
    const b = await req.json().catch(() => ({})); const u = String(b.url ?? "");
    if (!/^https?:\/\/[^\s"]+$/i.test(u)) return J({ error: "bad_url" }, 400);
    openExternal(u); return J({ ok: true });
  }
  /* Actualizar: baja el instalador nuevo y lo abre */
  if (p === "/api/desktop/update" && req.method === "POST") {
    if (!(await localUser(req))) return J({ error: "Ingresa con tu usuario para actualizar." }, 401);
    if (!upd.busy) runUpdate();
    return J({ ok: true });
  }
  if (p === "/api/desktop/update" && req.method === "GET") return J(upd);
  /* Audios: no se guardan en la PC; si hay internet se escuchan desde la nube */
  const am = p.match(/^\/audio\/([a-f0-9]{24}\.[a-z0-9]+)$/);
  if (am && ST?.mode === "cloud" && !existsSync(`${C.dataDir}/audio/${am[1]}`)) return Response.redirect(`${ST.cloud}/audio/${am[1]}`, 302);
  /* Audio subido desde el teléfono que todavía no se bajó a esta PC: se escucha desde Google Drive */
  if (am && ST?.mode !== "cloud" && !existsSync(`${C.dataDir}/audio/${am[1]}`)) {
    try { for (const r of await C.db`SELECT data FROM docs WHERE col = 'songs'`) { const a = (parseJ(r.data)?.audio || []).find((x: any) => x?.id === am[1] && x.gid); if (a) return Response.redirect(`https://drive.google.com/uc?export=download&id=${encodeURIComponent(a.gid)}`, 302); } } catch {} }
  return null;
}
function openExternal(u: string) {
  try {
    if (process.platform === "win32") Bun.spawn(["rundll32", "url.dll,FileProtocolHandler", u], { stdout: "ignore", stderr: "ignore", windowsHide: true } as any);
    else Bun.spawn([process.platform === "darwin" ? "open" : "xdg-open", u], { stdout: "ignore", stderr: "ignore" });
  } catch (e) { console.error("abrir enlace", e); }
}
const upd: { busy: boolean; pct: number; msg: string; error: string } = { busy: false, pct: 0, msg: "", error: "" };
async function runUpdate() {
  /* Mac: se abre la página de descarga (el .dmg se instala arrastrando a Aplicaciones) */
  if (process.platform !== "win32") { openExternal(`${SOURCE}/descargar`); Object.assign(upd, { busy: false, pct: 100, msg: "Se abrió la página de descarga: baja la versión para Mac y reemplaza la app en Aplicaciones.", error: "" }); return; }
  Object.assign(upd, { busy: true, pct: 0, msg: "Descargando la nueva versión…", error: "" });
  try {
    const native = Bun.env.VDN_NATIVE === "1";
    const name = native ? "VozDeLaNovia-Setup.exe" : "VozDeLaNovia.exe";
    const r = await fetch(`https://github.com/josejaimes1992/voz-de-la-novia/releases/latest/download/${name}`, { signal: AbortSignal.timeout(15 * 60_000) });
    if (!r.ok || !r.body) throw new Error("descarga " + r.status);
    const total = Number(r.headers.get("content-length")) || 0; const parts: Uint8Array[] = []; let got = 0;
    for await (const ch of r.body as any) { parts.push(ch); got += ch.length; if (total) upd.pct = Math.round(got * 100 / total); }
    const dir = native ? require("node:os").tmpdir() : `${Bun.env.USERPROFILE || Bun.env.HOME}/Downloads`;
    const out = `${dir.replace(/\\/g, "/")}/${native ? `VozDeLaNovia-Setup-${latest || "nueva"}.exe` : "VozDeLaNovia.exe"}`;
    ensureDir(dir); writeFileSync(out, Buffer.concat(parts));
    upd.pct = 100;
    if (native) {
      /* Actualización en un clic: un script aparte cierra el programa, instala en silencio (sin «Siguiente, Siguiente»)
         y lo vuelve a abrir. El script se lanza con Start-Process para que siga vivo cuando este programa se cierre. */
      upd.msg = "Instalando la mejora… Voz de la Novia se cerrará y se volverá a abrir solo en menos de un minuto.";
      const win = out.replace(/\//g, "\\"), q = (t: string) => t.replace(/'/g, "''");
      const pp = Number(Bun.env.VDN_PARENT_PID || 0);
      const ps1 = `${dir.replace(/\\/g, "/")}/vdn-actualizar.ps1`;
      const script = [
        "$ErrorActionPreference='SilentlyContinue'",
        `$setup='${q(win)}'`,
        `$exe=$null; if(${pp}){ $exe=(Get-Process -Id ${pp}).Path }`,
        "if(-not $exe){ $exe=Join-Path $env:LOCALAPPDATA 'Voz de la Novia\\VozDeLaNovia.exe' }",
        "Start-Sleep -Seconds 2",
        `if(${pp}){ Stop-Process -Id ${pp} -Force }`,
        "Get-Process VozDeLaNovia,vdn-server | Stop-Process -Force",
        "Start-Sleep -Seconds 1",
        "$p=Start-Process -FilePath $setup -ArgumentList '/S' -Wait -PassThru",
        "if($p.ExitCode -ne 0 -or -not (Test-Path $exe)){ Start-Process -FilePath $setup; exit }",
        "Start-Sleep -Seconds 1",
        "Start-Process -FilePath $exe",
        "Remove-Item -LiteralPath $setup",
      ].join("\r\n");
      writeFileSync(ps1, "\ufeff" + script);
      const ps1w = ps1.replace(/\//g, "\\");
      try { Bun.spawn(["powershell", "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", `Start-Process -WindowStyle Hidden -FilePath powershell -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File','"${q(ps1w)}"'`], { stdout: "ignore", stderr: "ignore", stdin: "ignore", windowsHide: true } as any); }
      catch { try { Bun.spawn(["powershell", "-NoProfile", "-Command", `Start-Process -FilePath '${q(win)}'`], { stdout: "ignore", stderr: "ignore", stdin: "ignore", windowsHide: true } as any); } catch { openExternal(out); } }
    }
    else { upd.msg = `Listo: se guardó en Descargas (${out.split("/").pop()}). Cierra este programa y ábrelo desde ahí.`; openExternal(dir); }
  } catch (e: any) { upd.error = "No se pudo descargar: " + String(e?.message || e); upd.msg = ""; }
  finally { upd.busy = false; }
}
export function ensureDir(d: string) { try { mkdirSync(d, { recursive: true }); } catch {} }
