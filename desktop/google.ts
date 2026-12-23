/* Google Drive de la iglesia (programa de Windows/Mac).
   La iglesia entra con su cuenta de Google y el programa guarda en su Drive, dentro de la carpeta
   "Voz de la Novia – <iglesia>":
     - copia.zip    → alabanzas, programas, usuarios, ajustes y logo (liviano; se sube a los pocos minutos de cada cambio)
     - datos.json   → lo que leen los teléfonos desde vozdelanovia.com/mi-iglesia
     - archivos     → medios, fondos, audios y material propio, uno por uno (solo se sube lo nuevo)
     - Copia AAAA-MM-DD.zip → una copia por día, se guardan las 7 últimas
   Permiso que se pide: drive.file (la app solo ve los archivos que ella misma creó). */
import { randomBytes, createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, statSync, mkdirSync, rmSync } from "node:fs";

type GS = { email?: string; refresh?: string; folder?: string; folderName?: string; copia?: string; datos?: string;
  lastChange?: number; lastUp?: number; lastDay?: string; rev?: string; lastPull?: number; files?: Record<string, { id: string; size: number; mt: number }> };
type Pending = { verifier: string; intent: string; extra: any; at: number; status: "waiting" | "working" | "done" | "error"; msg?: string; result?: any; error?: string };

const AUTH = Bun.env.VDN_GOOGLE_AUTH || "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = Bun.env.VDN_GOOGLE_TOKEN || "https://oauth2.googleapis.com/token";
const API = Bun.env.VDN_GOOGLE_API || "https://www.googleapis.com";
const SCOPE = "openid email https://www.googleapis.com/auth/drive.file";

let dataDir = "", source = "", port = 4747, G: GS = {}, access = "", accessExp = 0, busy = false, gErr = "", progress = "";
const PEND = new Map<string, Pending>();
const gFile = () => `${dataDir}/google.json`;
function save() { try { writeFileSync(gFile(), JSON.stringify(G)); } catch {} }
export function gInit(dir: string, src: string, p: number) { dataDir = dir; source = src; port = p; try { G = JSON.parse(readFileSync(gFile(), "utf8")); } catch { G = {}; } }
export const gConnected = () => !!G.refresh;

/* IDs de la app en Google: vienen de vozdelanovia.com (así se pueden cambiar sin sacar otra versión) */
let CFG: { id: string; secret: string; webId?: string; mail?: boolean } | null = null, cfgAt = 0;
export async function gConfig() {
  if (Bun.env.VDN_GOOGLE_ID) return { id: Bun.env.VDN_GOOGLE_ID, secret: Bun.env.VDN_GOOGLE_SECRET || "", webId: Bun.env.VDN_GOOGLE_WEB_ID || "", mail: !!Bun.env.VDN_MAIL };
  if (CFG && Date.now() - cfgAt < (CFG.id ? 3600_000 : 60_000)) return CFG;
  cfgAt = Date.now();
  try { const r = await fetch(source + "/api/google/config", { signal: AbortSignal.timeout(8000) }); const j: any = await r.json();
    CFG = { id: String(j.desktopId || ""), secret: String(j.desktopSecret || ""), webId: String(j.webId || ""), mail: !!j.mail }; } catch { if (!CFG) CFG = { id: "", secret: "" }; }
  return CFG;
}
export function gStatus() {
  return { connected: !!G.refresh, email: G.email || "", folder: G.folderName || "", lastUp: G.lastUp || 0, busy, error: gErr, progress, available: !!(CFG && CFG.id) || !!Bun.env.VDN_GOOGLE_ID };
}

/* ---------- Entrar con Google (navegador del sistema → vuelve a http://127.0.0.1:<puerto>/google/callback) ---------- */
const b64u = (b: Buffer | Uint8Array) => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const redirect = () => `http://127.0.0.1:${port}/google/callback`;
export async function gStart(intent: string, extra: any) {
  const c = await gConfig(); if (!c.id) throw new Error("La conexión con Google todavía no está disponible.");
  for (const [k, v] of PEND) if (Date.now() - v.at > 30 * 60_000) PEND.delete(k);
  const state = b64u(randomBytes(18)), verifier = b64u(randomBytes(48));
  const challenge = b64u(createHash("sha256").update(verifier).digest());
  PEND.set(state, { verifier, intent, extra, at: Date.now(), status: "waiting" });
  const login = intent === "login";
  const q = new URLSearchParams({ client_id: c.id, redirect_uri: redirect(), response_type: "code", scope: login ? "openid email profile" : SCOPE, ...(login ? {} : { access_type: "offline" }), prompt: login ? "select_account" : "consent select_account",
    code_challenge: challenge, code_challenge_method: "S256", state });
  return { state, url: `${AUTH}?${q}` };
}
export const gPending = (state: string) => PEND.get(state);

/* Cambia el código por los permisos. Devuelve el trámite pendiente para que quien llama termine el paso (crear, restaurar o conectar). */
export async function gCallback(params: URLSearchParams) {
  const P = PEND.get(params.get("state") || ""); if (!P) throw new Error("Este enlace ya se usó o venció. Vuelve a Voz de la Novia e inténtalo otra vez.");
  if (params.get("error")) { P.status = "error"; P.error = params.get("error") === "access_denied" ? "No se dio permiso en Google." : "Google no completó el ingreso."; return P; }
  const c = await gConfig();
  const r = await fetch(TOKEN, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, signal: AbortSignal.timeout(20000),
    body: new URLSearchParams({ code: params.get("code") || "", client_id: c.id, client_secret: c.secret, redirect_uri: redirect(), grant_type: "authorization_code", code_verifier: P.verifier }) });
  const t: any = await r.json().catch(() => ({}));
  if (!r.ok || !t.access_token) { P.status = "error"; P.error = "Google no aceptó el ingreso (" + (t.error_description || t.error || r.status) + ")."; return P; }
  if (P.intent === "login") { /* Solo identificar la cuenta: no toca la conexión de Google Drive */
    try { const pl = JSON.parse(Buffer.from(String(t.id_token).split(".")[1], "base64url").toString()); P.email = String(pl.email || ""); P.name = String(pl.name || ""); if (pl.email_verified === false) throw 0; }
    catch { P.status = "error"; P.error = "Google no confirmó tu cuenta."; return P; }
    P.status = "working"; return P; }
  if (!String(t.scope || SCOPE).includes("drive.file")) { P.status = "error"; P.error = "Falta marcar el permiso de Google Drive. Inténtalo otra vez y marca la casilla de Drive."; return P; }
  let email = ""; try { email = JSON.parse(Buffer.from(String(t.id_token).split(".")[1], "base64url").toString()).email || ""; } catch {}
  if (G.email && G.email !== email) G = {};   /* otra cuenta: se empieza de cero */
  G.email = email; if (t.refresh_token) G.refresh = t.refresh_token; access = t.access_token; accessExp = Date.now() + (Number(t.expires_in) || 3000) * 1000; save();
  if (!G.refresh) { P.status = "error"; P.error = "Google no dio permiso permanente. Quita el acceso en myaccount.google.com/permissions y vuelve a intentarlo."; return P; }
  P.status = "working"; return P;
}
export async function gDisconnect() {
  const t = G.refresh; G = {}; access = ""; save();
  if (t) try { await fetch("https://oauth2.googleapis.com/revoke", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: t }), signal: AbortSignal.timeout(8000) }); } catch {}
}

/* ---------- Drive ---------- */
async function token() {
  if (access && Date.now() < accessExp - 60_000) return access;
  if (!G.refresh) throw new Error("Sin cuenta de Google");
  const c = await gConfig();
  const r = await fetch(TOKEN, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, signal: AbortSignal.timeout(20000),
    body: new URLSearchParams({ refresh_token: G.refresh, client_id: c.id, client_secret: c.secret, grant_type: "refresh_token" }) });
  const t: any = await r.json().catch(() => ({}));
  if (!r.ok || !t.access_token) { if (t.error === "invalid_grant") { gErr = "Se perdió el permiso de Google: vuelve a conectar la cuenta."; G.refresh = ""; save(); } throw new Error(gErr || "No se pudo renovar el permiso de Google"); }
  access = t.access_token; accessExp = Date.now() + (Number(t.expires_in) || 3000) * 1000; return access;
}
async function drive(path: string, init: RequestInit = {}, raw = false): Promise<any> {
  for (let i = 0; i < 2; i++) {
    const r = await fetch(API + path, { ...init, headers: { ...(init.headers as any || {}), authorization: "Bearer " + await token() }, signal: AbortSignal.timeout(10 * 60_000) });
    if (r.status === 401 && i === 0) { access = ""; continue; }
    if (raw) return r;
    if (r.status === 204) return {};
    const j = await r.json().catch(() => ({})); if (!r.ok) { const e: any = new Error(`Drive ${r.status}: ${j?.error?.message || ""}`); e.status = r.status; throw e; } return j;
  }
}
const q = (s: string) => encodeURIComponent(s);
async function list(query: string, fields = "files(id,name,size,modifiedTime,appProperties)") {
  const out: any[] = []; let page = "";
  do { const j = await drive(`/drive/v3/files?q=${q(query)}&fields=${q("nextPageToken," + fields)}&pageSize=1000&orderBy=modifiedTime desc&spaces=drive${page ? "&pageToken=" + q(page) : ""}`);
    out.push(...(j.files || [])); page = j.nextPageToken || ""; } while (page);
  return out;
}
const kindQ = (folder: string, kind: string) => `'${folder}' in parents and trashed=false and appProperties has { key='vdn' and value='${kind}' }`;
export async function findChurches() {
  return list("mimeType='application/vnd.google-apps.folder' and trashed=false and appProperties has { key='vdn' and value='iglesia' }", "files(id,name,modifiedTime)");
}
async function ensureFolder(church: string) {
  if (G.folder) { try { const f = await drive(`/drive/v3/files/${G.folder}?fields=id,trashed`); if (!f.trashed) return G.folder; } catch (e: any) { if (e.status !== 404) throw e; } G.folder = ""; G.copia = ""; G.datos = ""; G.files = {}; }
  const name = `Voz de la Novia – ${church || "Mi iglesia"}`.slice(0, 120);
  const f = await drive("/drive/v3/files?fields=id,name", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, mimeType: "application/vnd.google-apps.folder", appProperties: { vdn: "iglesia" }, description: "Datos de Voz de la Novia de tu iglesia (vozdelanovia.com). No los muevas ni los borres." }) });
  G.folder = f.id; G.folderName = name; save(); return f.id;
}
/* Subida "reanudable": sirve para archivos grandes. Con id actualiza el archivo; sin id lo crea. */
async function upload(body: Blob | Uint8Array | string, meta: { name: string; kind: string; rel?: string; mime?: string }, id?: string): Promise<string> {
  const blob = body instanceof Blob ? body : new Blob([body as any]);
  const mime = meta.mime || "application/octet-stream";
  const md: any = id ? { name: meta.name } : { name: meta.name, parents: [G.folder], appProperties: { vdn: meta.kind, ...(meta.rel ? { rel: meta.rel.slice(0, 100) } : {}) } };
  const init = await drive(`/upload/drive/v3/files${id ? "/" + id : ""}?uploadType=resumable&fields=id`, { method: id ? "PATCH" : "POST",
    headers: { "content-type": "application/json; charset=UTF-8", "x-upload-content-type": mime, "x-upload-content-length": String(blob.size) }, body: JSON.stringify(md) }, true);
  if (init.status === 404 && id) return upload(blob, meta);
  if (!init.ok) throw new Error(`Drive ${init.status} al subir ${meta.name}`);
  const loc = init.headers.get("location"); if (!loc) throw new Error("Drive no dio dirección de subida");
  const r = await fetch(loc, { method: "PUT", headers: { "content-type": mime, "content-length": String(blob.size) }, body: blob, signal: AbortSignal.timeout(30 * 60_000) });
  const j: any = await r.json().catch(() => ({})); if (!r.ok || !j.id) throw new Error(`Drive ${r.status} al subir ${meta.name}`); return j.id;
}
async function download(id: string) { const r = await drive(`/drive/v3/files/${id}?alt=media`, {}, true); if (!r.ok) throw new Error(`Drive ${r.status} al bajar`); return new Uint8Array(await r.arrayBuffer()); }

/* ---------- Subir lo de la iglesia ---------- */
export type SyncHooks = {
  church: () => Promise<string>; lastChange: () => Promise<number>;
  makeCopia: (out: string) => Promise<any>; makeDatos: () => Promise<any>; mergeDatos: (j: any) => Promise<number>;
  dirs: () => { label: string; dir: string; skip?: (rel: string) => boolean }[]; walk: (dir: string) => string[];
  /* Audios subidos desde el teléfono (están en Google Drive y faltan en esta PC) y aviso cuando hay audios recién compartidos */
  wantAudio?: () => Promise<{ id: string; gid: string }[]>; audioDir?: () => string; onShared?: () => void;
};
/* Audios: se comparten «con el enlace» para que el equipo de la iglesia los escuche desde su teléfono */
export function gAudioMap(): Record<string, string> { const m: Record<string, string> = {}; for (const [rel, f] of Object.entries<any>(G.files || {})) if (rel.startsWith("audio/") && f?.pub && f.id) m[rel.slice(6)] = f.id; return m; }
async function shareAnyone(id: string) { await drive(`/drive/v3/files/${id}/permissions?fields=id`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ role: "reader", type: "anyone", allowFileDiscovery: false }) }); }
let H: SyncHooks | null = null;
export function gHooks(h: SyncHooks) { H = h; }
const today = () => new Date().toISOString().slice(0, 10);
export async function gSync(force = false) {
  if (!H || !G.refresh || busy) return;
  /* Traer lo que se cambió desde el teléfono (vozdelanovia.com/mi-iglesia), cada ~2 minutos */
  if (G.datos && (force || Date.now() - (G.lastPull || 0) > 110_000)) {
    busy = true;
    try { const j = JSON.parse(new TextDecoder().decode(await download(G.datos))); G.lastPull = Date.now();
      if (j && j.rev !== G.rev && j.by !== "pc") { const n = await H.mergeDatos(j); if (n) force = true; } G.rev = j?.rev; save(); }
    catch (e: any) { if (/404/.test(String(e?.message))) { G.datos = ""; save(); } }
    finally { busy = false; }
  }
  const ch = await H.lastChange();
  const changed = ch > (G.lastChange || 0);
  if (!force && (!changed || Date.now() - ch < 45_000) && G.lastDay === today()) return;
  busy = true; progress = "Guardando en Google Drive…";
  try {
    await ensureFolder(await H.church());
    if (force || changed || !G.copia) {
      const tmp = `${dataDir}/drive-copia.zip`; await H.makeCopia(tmp);
      G.copia = await upload(Bun.file(tmp), { name: "copia.zip", kind: "copia", mime: "application/zip" }, G.copia); try { rmSync(tmp, { force: true }); } catch {}
      const dj = await H.makeDatos(); G.datos = await upload(JSON.stringify(dj), { name: "datos.json", kind: "datos", mime: "application/json" }, G.datos); G.rev = dj.rev; G.lastPull = Date.now();
    }
    /* Archivos (medios, fondos, audios…): solo los nuevos o cambiados; se quitan los que ya no están */
    G.files = G.files || {}; const seen = new Set<string>(); let n = 0;
    for (const d of H.dirs()) for (const rel0 of H.walk(d.dir)) {
      if (/\.part$|\.tmp$|(^|\/)\.subiendo-/i.test(rel0) || (d.skip && d.skip(rel0))) continue;
      const rel = `${d.label}/${rel0}`; seen.add(rel); const st = statSync(`${d.dir}/${rel0}`); const k = G.files[rel];
      if (k && k.size === st.size && k.mt === Math.round(st.mtimeMs)) continue;
      progress = `Subiendo archivos a Google Drive… ${++n}`;
      G.files[rel] = { id: await upload(Bun.file(`${d.dir}/${rel0}`), { name: rel, kind: "archivo", rel }, k?.id), size: st.size, mt: Math.round(st.mtimeMs) }; if (n % 20 === 0) save();
    }
    /* Compartir los audios «con el enlace» (solo quien tenga el enlace exacto los puede escuchar) */
    let shared = 0;
    for (const [rel, f] of Object.entries<any>(G.files)) if (rel.startsWith("audio/") && seen.has(rel) && !f.pub) { try { await shareAnyone(f.id); f.pub = true; shared++; } catch (e) { console.error("compartir audio", rel, e); } }
    /* Bajar a esta PC los audios que se subieron desde el teléfono (para escucharlos sin internet) */
    if (H.wantAudio && H.audioDir) { const dir = H.audioDir(); for (const w of await H.wantAudio()) {
      if (!/^[a-f0-9]{24}\.[a-z0-9]+$/.test(w.id) || existsSync(`${dir}/${w.id}`)) continue;
      try { progress = "Bajando audios del teléfono…"; const r = await fetch(`https://drive.google.com/uc?export=download&id=${encodeURIComponent(w.gid)}`, { signal: AbortSignal.timeout(10 * 60_000) });
        if (!r.ok || /text\/html/.test(r.headers.get("content-type") || "")) continue; mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/${w.id}`, new Uint8Array(await r.arrayBuffer()));
        const st = statSync(`${dir}/${w.id}`); G.files[`audio/${w.id}`] = { id: w.gid, size: st.size, mt: Math.round(st.mtimeMs), pub: true }; seen.add(`audio/${w.id}`); } catch {} } }
    if (shared) { const dj = await H.makeDatos(); G.datos = await upload(JSON.stringify(dj), { name: "datos.json", kind: "datos", mime: "application/json" }, G.datos); G.rev = dj.rev; H.onShared?.(); }
    for (const rel of Object.keys(G.files)) if (!seen.has(rel)) { try { await drive(`/drive/v3/files/${G.files[rel].id}`, { method: "DELETE" }); } catch {} delete G.files[rel]; }
    /* Una copia por día (se guardan 7) */
    if (G.lastDay !== today()) {
      const tmp = `${dataDir}/drive-dia.zip`; await H.makeCopia(tmp);
      await upload(Bun.file(tmp), { name: `Copia ${today()}.zip`, kind: "copia-dia", mime: "application/zip" }); try { rmSync(tmp, { force: true }); } catch {}
      const old = (await list(kindQ(G.folder!, "copia-dia"))).slice(7); for (const f of old) try { await drive(`/drive/v3/files/${f.id}`, { method: "DELETE" }); } catch {}
      G.lastDay = today();
    }
    G.lastChange = ch; G.lastUp = Date.now(); gErr = ""; save();
  } catch (e: any) { gErr = /fetch|network|timed? ?out|ENOTFOUND|getaddrinfo|unable to connect/i.test(String(e?.message)) ? "sin internet" : String(e?.message || e).slice(0, 200); save(); }
  finally { busy = false; progress = ""; }
}

/* ---------- Traer la iglesia desde Google (PC nueva) ---------- */
export async function gRestore(folderId: string, folderName: string, apply: (zip: Uint8Array) => Promise<any>, dirFor: (label: string) => string | null) {
  progress = "Bajando tu iglesia de Google Drive…";
  try {
    G.folder = folderId; G.folderName = folderName;
    const copias = await list(kindQ(folderId, "copia")); const datos = await list(kindQ(folderId, "datos")); G.datos = datos[0]?.id || "";
    if (!copias.length) {
      /* Iglesia creada desde el teléfono: solo tiene datos.json */
      if (!G.datos) throw new Error("En esa carpeta de Google Drive no hay datos de Voz de la Novia.");
      const j = JSON.parse(new TextDecoder().decode(await download(G.datos))); save(); return { datosOnly: j };
    }
    G.copia = copias[0].id; const r = await apply(await download(copias[0].id));
    const files = await list(kindQ(folderId, "archivo")); G.files = {}; let i = 0;
    for (const f of files) {
      const rel = String(f.appProperties?.rel || f.name || ""); const m = rel.match(/^([a-z]+)\/(.+)$/); if (!m || m[2].split("/").some(s => s === ".." || s === "")) continue;
      const base = dirFor(m[1]); if (!base) continue; progress = `Bajando archivos… ${++i} de ${files.length}`;
      const dest = `${base}/${m[2]}`; mkdirSync(dest.slice(0, dest.lastIndexOf("/")), { recursive: true }); writeFileSync(dest, await download(f.id));
      const st = statSync(dest); G.files[rel] = { id: f.id, size: st.size, mt: Math.round(st.mtimeMs) };
    }
    G.lastDay = today(); save(); return r;
  } finally { progress = ""; }
}
export function gMark(change: number) { G.lastChange = change; G.lastUp = Date.now(); save(); }
