/* Voz de la Novia — Medios para proyectar: PowerPoint (PPT/PPTX), PDF e imágenes (JPG, PNG…).
   Todo se convierte a imágenes (una por diapositiva o página) para que la pantalla del templo
   las muestre al instante y sin depender de ningún programa. */
import { randomBytes } from "node:crypto";
import { mkdirSync, existsSync, rmSync, readdirSync, writeFileSync, renameSync, statSync, copyFileSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { tool } from "./db.ts";

type User = { id: number; name: string; role: string } | null;
let DIR = "/data/medios";
export function initMedios(dataDir: string) { DIR = dataDir.replace(/[\\/]+$/, "") + "/medios"; try { mkdirSync(DIR, { recursive: true }); } catch {} }
/* Si el servidor se reinició a mitad de una conversión, ese archivo queda marcado para volver a subirlo */
export async function fixInterrupted(db: any) {
  try { const rows = await db`SELECT id, data FROM docs WHERE col = 'medios'`;
    for (const r of rows) { const d = parse(r.data); if (d.status === "converting") { d.status = "error"; d.msg = "La conversión se interrumpió (el servidor se reinició). Bórralo y súbelo de nuevo.";
      await db`UPDATE docs SET data = ${JSON.stringify(d)}::jsonb, updated_at = ${Date.now()} WHERE col = 'medios' AND id = ${r.id}`; } } } catch {}
}
export function mediosDir() { return DIR; }
const TMP = () => tmpdir().replace(/\\/g, "/");
const jsonR = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8" } });
const parse = (v: any) => typeof v === "string" ? JSON.parse(v) : v;
const ID_RE = /^[a-f0-9]{16}$/;
const isWin = process.platform === "win32";

async function run(cmd: string[], ms = 240000) {
  /* La salida va a un archivo: si se leyera por "pipe" sin vaciarla, programas como LibreOffice se quedan trabados
     cuando escriben muchos avisos (el pipe se llena y esperan para siempre) */
  const log = `${TMP()}/vdn-run-${randomBytes(5).toString("hex")}.log`;
  try {
    /* En Linux se envuelve con "timeout" para matar también a los procesos hijos si se cuelga */
    const full = !isWin && Bun.which("timeout") ? ["timeout", "-s", "KILL", String(Math.ceil(ms / 1000)), ...cmd] : cmd;
    const p = Bun.spawn(full, { stdout: "ignore", stderr: Bun.file(log), stdin: "ignore", windowsHide: true, env: { ...process.env, HOME: process.env.HOME || TMP(), SAL_USE_VCLPLUGIN: "svp" } } as any);
    let killed = false; let t: any;
    /* Aunque el proceso no avise que terminó, a los ms + 10 s seguimos igual (la cola nunca se queda trabada) */
    const code = await Promise.race([p.exited, new Promise<number>(res => { t = setTimeout(() => { killed = true; try { p.kill(9); } catch {} res(-2); }, ms + 10000); })]);
    clearTimeout(t); if (code === 137 && full !== cmd) killed = true;
    let err = ""; try { err = await Bun.file(log).text(); } catch {}
    return { code: killed ? -2 : code, err: (killed ? "tiempo agotado; " : "") + err.slice(-2000) };
  } catch (e: any) { return { code: -1, err: String(e?.message || e) }; }
  finally { try { rmSync(log, { force: true }); } catch {} }
}
/* Qué clase de archivo es (por su contenido y su extensión) */
function kindOf(buf: Uint8Array, name: string): "pdf" | "img" | "ppt" | "video" | null {
  const h = Buffer.from(buf.subarray(0, 12)); const ext = (name.split(".").pop() || "").toLowerCase();
  if (h.subarray(4, 8).toString() === "ftyp" && ["mp4", "m4v", "mov", "qt", "3gp"].includes(ext)) return "video";
  if (h[0] === 0x1a && h[1] === 0x45 && h[2] === 0xdf && h[3] === 0xa3) return "video";
  if (h.subarray(4, 8).toString() === "ftyp" && !["m4a", "aac", "heic", "heif", "avif"].includes(ext)) return "video";
  if (h.subarray(0, 5).toString() === "%PDF-") return "pdf";
  if ((h[0] === 0xff && h[1] === 0xd8) || (h[0] === 0x89 && h[1] === 0x50) || h.subarray(0, 4).toString() === "GIF8" || (h.subarray(0, 4).toString() === "RIFF" && h.subarray(8, 12).toString() === "WEBP")) return "img";
  if (["ppt", "pptx", "pps", "ppsx", "pptm", "odp", "key"].includes(ext)) return "ppt";
  if (h[0] === 0x50 && h[1] === 0x4b) return ["pptx", "ppsx", "pptm", "odp"].includes(ext) ? "ppt" : null;
  if (h[0] === 0xd0 && h[1] === 0xcf) return "ppt";
  return null;
}

/* Imagen → JPG (máximo 1920 px) y miniatura (400 px). Sin ffmpeg se guarda tal cual. */
async function imgPages(src: string, dir: string) {
  mkdirSync(`${dir}/t`, { recursive: true });
  const a = await run([tool("ffmpeg"), "-hide_banner", "-nostdin", "-y", "-i", src, "-frames:v", "1", "-vf", "scale=1920:1920:force_original_aspect_ratio=decrease", "-q:v", "3", `${dir}/1.jpg`]);
  if (a.code !== 0 || !existsSync(`${dir}/1.jpg`)) { copyFileSync(src, `${dir}/1.jpg`); copyFileSync(src, `${dir}/t/1.jpg`); return 1; }
  const b = await run([tool("ffmpeg"), "-hide_banner", "-nostdin", "-y", "-i", `${dir}/1.jpg`, "-vf", "scale=400:400:force_original_aspect_ratio=decrease", "-q:v", "5", `${dir}/t/1.jpg`]);
  if (b.code !== 0) copyFileSync(`${dir}/1.jpg`, `${dir}/t/1.jpg`);
  return 1;
}

/* PDF → una imagen por página */
async function pdfPages(pdf: string, dir: string) {
  mkdirSync(`${dir}/t`, { recursive: true });
  const a = await run([tool("pdftoppm"), "-scale-to", "1920", "-jpeg", "-jpegopt", "quality=88", pdf, `${dir}/p`]);
  if (a.code !== 0) throw new Error("No se pudo leer el PDF.");
  await run([tool("pdftoppm"), "-scale-to", "400", "-jpeg", "-jpegopt", "quality=70", pdf, `${dir}/t/p`]);
  const fix = (d: string) => { for (const f of readdirSync(d)) { const m = f.match(/^p-0*(\d+)\.jpg$/); if (m) renameSync(`${d}/${f}`, `${d}/${Number(m[1])}.jpg`); } };
  fix(dir); fix(`${dir}/t`);
  const n = readdirSync(dir).filter(f => /^\d+\.jpg$/.test(f)).length;
  for (let i = 1; i <= n; i++) if (!existsSync(`${dir}/t/${i}.jpg`)) copyFileSync(`${dir}/${i}.jpg`, `${dir}/t/${i}.jpg`);
  if (!n) throw new Error("El PDF no tiene páginas.");
  return n;
}

/* PowerPoint → PDF: con LibreOffice (servidor) o con el PowerPoint de la PC (Windows) */
function sofficePaths() {
  const L = ["soffice", "libreoffice"];
  if (isWin) for (const b of [Bun.env.ProgramFiles, Bun.env["ProgramFiles(x86)"]]) if (b) L.unshift(`${b}\\LibreOffice\\program\\soffice.exe`);
  if (process.platform === "darwin") L.unshift("/Applications/LibreOffice.app/Contents/MacOS/soffice");
  return L;
}
async function officeToPdf(src: string, work: string): Promise<string> {
  const out = `${work}/doc.pdf`;
  if (isWin) {
    const ps = `$ErrorActionPreference='Stop'; $pp=New-Object -ComObject PowerPoint.Application; try { $p=$pp.Presentations.Open('${src.replace(/\//g, "\\").replace(/'/g, "''")}', $true, $false, $false); $p.SaveAs('${out.replace(/\//g, "\\").replace(/'/g, "''")}', 32); $p.Close() } finally { $pp.Quit() }`;
    const r = await run(["powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", ps], 240000);
    if (r.code === 0 && existsSync(out)) return out;
  }
  for (const bin of sofficePaths()) {
    if ((bin.includes("\\") || bin.startsWith("/Applications")) && !existsSync(bin)) continue;
    const prof = `${TMP()}/lo-${randomBytes(6).toString("hex")}`; console.log(`Medios: convirtiendo con ${bin}…`);
    const r = await run([bin, "--headless", "--invisible", "--norestore", "--nolockcheck", "--nodefault", `-env:UserInstallation=file:///${prof.replace(/^\//, "")}`, "--convert-to", "pdf", "--outdir", work, src], 300000);
    if (r.code !== 0) console.error("Medios: soffice", bin, r.code, r.err.slice(-300));
    try { rmSync(prof, { recursive: true, force: true }); } catch {}
    const made = readdirSync(work).find(f => f.toLowerCase().endsWith(".pdf"));
    if (r.code === 0 && made) { if (`${work}/${made}` !== out) renameSync(`${work}/${made}`, out); return out; }
  }
  throw new Error(isWin ? "Para subir PowerPoint en esta PC hace falta tener instalado Microsoft PowerPoint o LibreOffice. También puedes guardarlo como PDF (Archivo → Guardar como → PDF) y subir el PDF."
    : "No se pudo convertir el PowerPoint. Prueba guardarlo como PDF y subir el PDF.");
}

let queue: Promise<any> = Promise.resolve();
async function convert(db: any, id: string, kind: string, src: string, work: string, data: any) {
  const dir = `${DIR}/${id}`; mkdirSync(dir, { recursive: true }); const t0 = Date.now();
  try {
    let pages = 0;
    if (kind === "video") {
      const v = `${dir}/video.${data.vext}`; try { renameSync(src, v); } catch { copyFileSync(src, v); rmSync(src, { force: true }); } mkdirSync(`${dir}/t`, { recursive: true }); pages = 1;
      const a = await run([tool("ffmpeg"), "-hide_banner", "-nostdin", "-y", "-ss", "1", "-i", v, "-frames:v", "1", "-vf", "scale=1920:1080:force_original_aspect_ratio=decrease", "-q:v", "3", `${dir}/1.jpg`], 60000);
      const m = a.err.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/); if (m) data.dur = Math.round((+m[1] * 3600 + +m[2] * 60 + +m[3]) * 10) / 10;
      if (existsSync(`${dir}/1.jpg`)) await run([tool("ffmpeg"), "-hide_banner", "-nostdin", "-y", "-i", `${dir}/1.jpg`, "-vf", "scale=400:400:force_original_aspect_ratio=decrease", "-q:v", "5", `${dir}/t/1.jpg`], 30000);
    }
    else if (kind === "img") { pages = await imgPages(src, dir); try { copyFileSync(src, `${dir}/src.${data.ext || "img"}`); data.src = `src.${data.ext || "img"}`; } catch {} }
    else if (kind === "pdf") { pages = await pdfPages(src, dir); try { copyFileSync(src, `${dir}/src.pdf`); data.src = "src.pdf"; } catch {} }
    else { const pdf = await officeToPdf(src, work); pages = await pdfPages(pdf, dir); try { copyFileSync(pdf, `${dir}/src.pdf`); data.src = "src.pdf"; } catch {} }
    Object.assign(data, { pages, status: "ready" }); console.log(`Medios: ${data.title} listo (${pages} pantallas, ${Math.round((Date.now() - t0) / 1000)} s)`);
  } catch (e: any) {
    rmSync(dir, { recursive: true, force: true }); Object.assign(data, { status: "error", msg: String(e?.message || e).slice(0, 400) }); console.error(`Medios: ${data.title} falló:`, data.msg);
  } finally { try { rmSync(work, { recursive: true, force: true }); } catch {} }
  try { await db`UPDATE docs SET data = ${JSON.stringify(data)}::jsonb, updated_at = ${Date.now()} WHERE col = 'medios' AND id = ${id}`; } catch {}
}
/* Orden de la lista: el que se eligió arrastrando ("ord"); lo nuevo va al final, en el orden en que se subió */
export async function mediosList(db: any) { const rows = await db`SELECT id, data FROM docs WHERE col = 'medios'`; return rows.map((r: any) => ({ ...parse(r.data), id: r.id })).sort((a: any, b: any) => ((a.ord ?? a.at ?? 0) - (b.ord ?? b.at ?? 0)) || ((a.at || 0) - (b.at || 0))); }
const list = mediosList;

/* Ya está el archivo en el disco: se revisa, se registra y se convierte en segundo plano */
async function finishUpload(db: any, user: NonNullable<User>, name: string, keep: boolean, id: string, work: string, src: string, ext: string): Promise<Response> {
    const size = statSync(src).size; const buf = new Uint8Array(await Bun.file(src).slice(0, 16).arrayBuffer());
    const kind = kindOf(buf, name);
    const bad = (code: number, d: any) => { rmSync(work, { recursive: true, force: true }); return jsonR(d, code); };
    if (!kind) return bad(415, { error: "bad_type", msg: "Ese tipo de archivo no se puede proyectar. Usa videos (MP4, MOV, WebM), PowerPoint (PPT, PPTX), PDF o imágenes (JPG, PNG)." });
    if (kind !== "video" && size > 200_000_000) return bad(413, { error: "too_large", msg: "El archivo es muy grande (máximo 200 MB)." });
    if (size > MAX_VIDEO) return bad(413, { error: "too_large", msg: `El video es muy grande (máximo ${MAX_TXT}).` });
    const title = name.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").trim().slice(0, 160) || "Archivo";
    const prev = await list(db); const last = prev[prev.length - 1]; const ordN = last ? (last.ord ?? -1) + 1 : 0;
    const vext = kind === "video" ? (["mov", "qt"].includes(ext) ? "mov" : ext === "webm" || buf[0] === 0x1a ? "webm" : "mp4") : undefined;
    const data: any = { title, kind, ext, pages: 0, status: "converting", size, by: user.name, at: Date.now(), ...(vext ? { vext } : {}), ...(keep ? {} : { temp: true }), ...(prev.some((m: any) => m.ord != null) ? { ord: ordN } : {}) };
    await db`INSERT INTO docs (col, id, data, updated_at) VALUES ('medios', ${id}, ${JSON.stringify(data)}::jsonb, ${Date.now()})`;
    console.log(`Medios: recibido ${name} (${Math.round(size / 1024)} KB, ${kind}${keep ? "" : ", temporal"})`);
    /* La conversión sigue en segundo plano (un PowerPoint grande puede tardar); la consola consulta el estado */
    queue = queue.then(() => convert(db, id, kind, src, work, data)).catch(() => {});
    return jsonR({ ...data, id }, 202);
}
/* Subida por partes (2 MB cada una): con internet lento ningún envío tarda tanto como para cortarse, y si una parte falla se reintenta */
const UPS = new Map<string, { name: string; size: number; keep: boolean; by: string; got: number; work: string; src: string; ext: string; id: string; t: number }>();
setInterval(() => { for (const [k, u] of UPS) if (Date.now() - u.t > 3600_000) { UPS.delete(k); rmSync(u.work, { recursive: true, force: true }); } }, 600_000);
async function chunkRoute(req: Request, p: string, user: NonNullable<User>, db: any): Promise<Response | null> {
  if (p === "/api/medios/subir" && req.method === "POST") {
    const b: any = await req.json().catch(() => ({})); const size = Number(b.size) || 0; const name = String(b.name || "archivo").slice(0, 200);
    if (size <= 0) return jsonR({ error: "bad" }, 400); if (size > MAX_VIDEO) return jsonR({ error: "too_large", msg: `El archivo es muy grande (máximo ${MAX_TXT}).` }, 413);
    const id = randomBytes(8).toString("hex"); const work = `${TMP()}/vdn-md-${id}`; mkdirSync(work, { recursive: true });
    const ext = (name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "bin";
    const up = { name, size, keep: !!b.keep, by: user.name, got: 0, work, src: `${work}/original.${ext}`, ext, id, t: Date.now() }; writeFileSync(up.src, new Uint8Array(0));
    const uid = randomBytes(12).toString("hex"); UPS.set(uid, up); return jsonR({ uid, chunk: 2 * 1024 * 1024 });
  }
  const m = p.match(/^\/api\/medios\/subir\/([a-f0-9]{24})(\/fin)?$/); if (!m) return null;
  const up = UPS.get(m[1]); if (!up || up.by !== user.name) return jsonR({ error: "gone", msg: "La subida se interrumpió. Vuelve a subir el archivo." }, 410);
  up.t = Date.now();
  if (!m[2] && req.method === "PUT") {
    const off = Number(new URL(req.url).searchParams.get("off")); if (off !== up.got) return jsonR({ error: "offset", got: up.got }, 409);
    const buf = new Uint8Array(await req.arrayBuffer()); if (!buf.length || buf.length > 8 * 1024 * 1024 || up.got + buf.length > up.size) return jsonR({ error: "bad", got: up.got }, 400);
    appendFileSync(up.src, buf); up.got += buf.length; return jsonR({ got: up.got });
  }
  if (m[2] && req.method === "POST") {
    if (up.got !== up.size) return jsonR({ error: "incomplete", got: up.got }, 409);
    UPS.delete(m[1]); return finishUpload(db, user, up.name, up.keep, up.id, up.work, up.src, up.ext);
  }
  return jsonR({ error: "not_found" }, 404);
}

export async function mediosRoute(req: Request, p: string, user: User, db: any): Promise<Response | null> {
  /* Imágenes: públicas (la pantalla del proyector y OBS no tienen sesión) */
  const im = p.match(/^\/medio\/([a-f0-9]{16})\/(t\/)?(\d{1,4})\.jpg$/);
  if (im) { const f = `${DIR}/${im[1]}/${im[2] ? "t/" : ""}${Number(im[3])}.jpg`;
    return existsSync(f) ? new Response(Bun.file(f), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } }) : new Response("", { status: 404 }); }
  /* Alta resolución para acercar (zoom) sin perder calidad: se crea la primera vez que se pide */
  const hd = p.match(/^\/medio\/([a-f0-9]{16})\/hd\/(\d{1,4})\.jpg$/);
  if (hd) { const id = hd[1], n = Number(hd[2]), dir = `${DIR}/${id}`, out = `${dir}/hd/${n}.jpg`;
    if (!existsSync(out)) await hdMake(dir, n);
    const f = existsSync(out) ? out : `${dir}/${n}.jpg`;
    return existsSync(f) ? new Response(Bun.file(f), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400" } }) : new Response("", { status: 404 }); }
  /* Video: público como las imágenes, con «Range» para poder adelantar y atrasar */
  const vm = p.match(/^\/medio\/([a-f0-9]{16})\/video$/);
  if (vm) { const f = videoFile(vm[1]); if (!f) return new Response("", { status: 404 });
    const file = Bun.file(f), total = file.size, type = f.endsWith(".webm") ? "video/webm" : f.endsWith(".mov") ? "video/quicktime" : "video/mp4";
    const rg = (req.headers.get("range") || "").match(/^bytes=(\d*)-(\d*)$/);
    if (rg && (rg[1] || rg[2])) { let a = rg[1] ? Number(rg[1]) : Math.max(0, total - Number(rg[2])); let b = rg[1] && rg[2] ? Number(rg[2]) : total - 1; b = Math.min(b, total - 1, a + 8 * 1024 * 1024 - 1);
      if (a >= total || a > b) return new Response("", { status: 416, headers: { "content-range": `bytes */${total}` } });
      return new Response(file.slice(a, b + 1), { status: 206, headers: { "content-type": type, "content-range": `bytes ${a}-${b}/${total}`, "accept-ranges": "bytes", "content-length": String(b - a + 1), "cache-control": "no-store" } }); }
    return new Response(file, { headers: { "content-type": type, "accept-ranges": "bytes", "content-length": String(total), "cache-control": "no-store" } }); }
  if (!p.startsWith("/api/medios")) return null;
  if (!user) return jsonR({ error: "unauthorized" }, 401);
  if (p === "/api/medios" && req.method === "GET") return jsonR({ medios: await list(db) });
  if (p.startsWith("/api/medios/subir")) { const r = await chunkRoute(req, p, user, db); if (r) return r; }
  /* Al cerrar sesión: se borra lo que se subió «solo para proyectar» */
  if (p === "/api/medios/limpiar" && req.method === "POST") return jsonR({ ok: true, borrados: await limpiarTemporales(db, 0, user.name) });
  if (p === "/api/medios" && req.method === "POST") {
    const name = decodeURIComponent(req.headers.get("x-file-name") ?? "archivo"); const keep = req.headers.get("x-keep") === "1";
    const clen = Number(req.headers.get("content-length") || 0); if (clen > MAX_VIDEO) return jsonR({ error: "too_large", msg: `El archivo es muy grande (máximo ${MAX_TXT}).` }, 413);
    const id = randomBytes(8).toString("hex"); const work = `${TMP()}/vdn-md-${id}`; mkdirSync(work, { recursive: true });
    const ext = (name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "bin";
    const src = `${work}/original.${ext}`;
    /* Se guarda directo al disco (un video grande no pasa por la memoria) */
    try { writeFileSync(src, new Uint8Array(await req.arrayBuffer())); } catch { rmSync(work, { recursive: true, force: true }); return jsonR({ error: "upload", msg: "Se cortó la subida. Inténtalo de nuevo." }, 400); }
    return finishUpload(db, user, name, keep, id, work, src, ext);
  }
  if (p === "/api/medios/order" && req.method === "PUT") {
    const b: any = await req.json().catch(() => ({})); const ids: string[] = Array.isArray(b.ids) ? b.ids.filter((x: any) => typeof x === "string" && ID_RE.test(x)).slice(0, 2000) : [];
    const rows = await db`SELECT id, data FROM docs WHERE col = 'medios'`; const pos = new Map(ids.map((id, i) => [id, i])); const now = Date.now();
    for (const r of rows) { if (!pos.has(r.id)) continue; const d = parse(r.data); const ord = pos.get(r.id)!; if (d.ord === ord) continue; d.ord = ord;
      await db`UPDATE docs SET data = ${JSON.stringify(d)}::jsonb, updated_at = ${now} WHERE col = 'medios' AND id = ${r.id}`; }
    return jsonR({ ok: true });
  }
  const mm = p.match(/^\/api\/medios\/([a-f0-9]{16})$/);
  if (mm) {
    const r = await db`SELECT data FROM docs WHERE col = 'medios' AND id = ${mm[1]}`; if (!r[0]) return jsonR({ error: "not_found" }, 404);
    const d = parse(r[0].data);
    if (req.method === "PUT") { const b: any = await req.json().catch(() => ({})); d.title = String(b.title ?? d.title).trim().slice(0, 160) || d.title; if (b.keep === true) delete d.temp;
      await db`UPDATE docs SET data = ${JSON.stringify(d)}::jsonb, updated_at = ${Date.now()} WHERE col = 'medios' AND id = ${mm[1]}`; return jsonR({ ...d, id: mm[1] }); }
    if (req.method === "DELETE") { if (user.role !== "admin" && user.name !== d.by) return jsonR({ error: "forbidden" }, 403);
      await db`DELETE FROM docs WHERE col = 'medios' AND id = ${mm[1]}`; rmSync(`${DIR}/${mm[1]}`, { recursive: true, force: true }); return jsonR({ ok: true }); }
  }
  return jsonR({ error: "not_found" }, 404);
}
const HD_BUSY = new Map<string, Promise<void>>();
function hdMake(dir: string, n: number): Promise<void> {
  const key = `${dir}/${n}`; if (HD_BUSY.has(key)) return HD_BUSY.get(key)!;
  const job = (async () => { try {
    const srcs = existsSync(dir) ? readdirSync(dir).filter(f => /^src\./.test(f)) : []; if (!srcs.length) return; mkdirSync(`${dir}/hd`, { recursive: true });
    const src = `${dir}/${srcs[0]}`, out = `${dir}/hd/${n}.jpg`;
    if (srcs[0] === "src.pdf") { const a = await run([tool("pdftoppm"), "-f", String(n), "-l", String(n), "-singlefile", "-scale-to", "5000", "-jpeg", "-jpegopt", "quality=88", src, `${dir}/hd/${n}`], 120000); if (a.code !== 0) console.error("Medios HD:", a.err.slice(-200)); }
    else if (n === 1) await run([tool("ffmpeg"), "-hide_banner", "-nostdin", "-y", "-i", src, "-frames:v", "1", "-vf", "scale='if(gt(iw,ih),min(6000,iw),-2)':'if(gt(iw,ih),-2,min(6000,ih))'", "-q:v", "2", out], 60000);
  } catch (e) { console.error("Medios HD", e); } finally { HD_BUSY.delete(key); } })();
  HD_BUSY.set(key, job); return job; }
export function medioExists(id: string, n: number) { return ID_RE.test(id) && (existsSync(`${DIR}/${id}/${n}.jpg`) || (n === 1 && !!videoFile(id))); }
const MAX_VIDEO = Bun.env.DESKTOP ? 2_100_000_000 : 520_000_000; const MAX_TXT = Bun.env.DESKTOP ? "2 GB" : "500 MB";
function videoFile(id: string): string | null { if (!ID_RE.test(id)) return null; for (const e of ["mp4", "webm", "mov"]) { const f = `${DIR}/${id}/video.${e}`; if (existsSync(f)) return f; } return null; }
/* Lo temporal se borra al cerrar sesión, al abrir de nuevo el programa de la PC y, en la nube, a las 12 horas */
export async function limpiarTemporales(db: any, olderMs: number, by?: string) { let n = 0;
  try { for (const r of await db`SELECT id, data FROM docs WHERE col = 'medios'`) { const d = parse(r.data); if (!d.temp || d.status === "converting" && Date.now() - (d.at || 0) < 3600_000) continue; if (olderMs && Date.now() - (d.at || 0) < olderMs) continue; if (by && d.by !== by) continue;
    await db`DELETE FROM docs WHERE col = 'medios' AND id = ${r.id}`; rmSync(`${DIR}/${r.id}`, { recursive: true, force: true }); n++; } } catch (e) { console.error("Medios: limpiar", e); }
  if (n) console.log(`Medios: se borraron ${n} archivos temporales`); return n; }
