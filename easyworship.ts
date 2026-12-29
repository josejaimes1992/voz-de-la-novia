/* Voz de la Novia — importar canciones de EasyWorship 6 / 7.
   EasyWorship no tiene "exportar": guarda las canciones en dos bases SQLite de la carpeta
   C:\Users\Public\Documents\Softouch\EasyWorship\Default\v6.1\Databases\Data
     Songs.db      → tabla song (rowid, title, author, copyright…)
     SongWords.db  → tabla word (song_id, words en RTF)
   Aquí se leen las dos y se devuelve cada canción con sus estrofas en texto. */
import { Database } from "bun:sqlite";
import { writeFileSync, unlinkSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/* Windows-1252 para los \'hh de RTF (acentos y ñ) */
const CP1252: Record<number, string> = { 0x80: "€", 0x82: "‚", 0x83: "ƒ", 0x84: "„", 0x85: "…", 0x86: "†", 0x87: "‡", 0x88: "ˆ", 0x89: "‰", 0x8a: "Š", 0x8b: "‹", 0x8c: "Œ", 0x8e: "Ž", 0x91: "‘", 0x92: "’", 0x93: "“", 0x94: "”", 0x95: "•", 0x96: "–", 0x97: "—", 0x98: "˜", 0x99: "™", 0x9a: "š", 0x9b: "›", 0x9c: "œ", 0x9e: "ž", 0x9f: "Ÿ" };
const cp = (n: number) => CP1252[n] ?? String.fromCharCode(n);
const SKIP = new Set(["fonttbl", "colortbl", "stylesheet", "info", "pict", "header", "footer", "listtable", "listoverridetable", "rsidtbl", "generator", "xmlnstbl", "themedata", "datastore", "latentstyles"]);

/** RTF → texto plano (los \par son saltos de línea; EasyWorship separa diapositivas con una línea vacía) */
export function rtfText(rtf: string): string {
  if (!rtf) return ""; if (!/^\s*\{\\rtf/.test(rtf)) return rtf.replace(/\r/g, "");
  let out = "", i = 0, uc = 1, skipChars = 0; const stack: { skip: boolean; uc: number }[] = []; let skip = false;
  while (i < rtf.length) {
    const c = rtf[i];
    if (c === "{") { stack.push({ skip, uc }); i++; if (rtf.startsWith("\\*", i)) skip = true; continue; }
    if (c === "}") { const s = stack.pop(); if (s) { skip = s.skip; uc = s.uc; } i++; continue; }
    if (c === "\\") {
      const n = rtf[i + 1];
      if (n === "'") { const h = parseInt(rtf.substr(i + 2, 2), 16); i += 4; if (skipChars > 0) { skipChars--; continue; } if (!skip && !isNaN(h)) out += cp(h); continue; }
      if (n === "\\" || n === "{" || n === "}") { if (!skip) out += n; i += 2; continue; }
      if (n === "~") { if (!skip) out += " "; i += 2; continue; }
      if (n === "-" || n === "_") { i += 2; continue; }
      if (n === "\n" || n === "\r") { if (!skip) out += "\n"; i += 2; continue; }
      const m = /^([a-zA-Z]+)(-?\d+)? ?/.exec(rtf.slice(i + 1, i + 40));
      if (!m) { i++; continue; }
      const w = m[1], arg = m[2] != null ? parseInt(m[2]) : null; i += 1 + m[0].length;
      if (SKIP.has(w)) { skip = true; continue; }
      if (skip) continue;
      if (w === "par" || w === "line" || w === "sect" || w === "page") out += "\n";
      else if (w === "tab") out += " ";
      else if (w === "uc" && arg != null) uc = arg;
      else if (w === "u" && arg != null) { out += String.fromCharCode(arg < 0 ? arg + 65536 : arg); skipChars = uc; }
      else if (w === "emdash") out += "—"; else if (w === "endash") out += "–"; else if (w === "lquote") out += "‘"; else if (w === "rquote") out += "’"; else if (w === "ldblquote") out += "“"; else if (w === "rdblquote") out += "”"; else if (w === "bullet") out += "•";
      continue;
    }
    if (c === "\r" || c === "\n") { i++; continue; }
    if (skipChars > 0) { skipChars--; i++; continue; }
    if (!skip) out += c; i++;
  }
  return out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

/* "Verse 1", "Chorus", "Estrofa 2", "Coro"… al inicio de una diapositiva */
const LABEL = /^(verse|verso|estrofa|chorus|coro|refr[aá]n|bridge|puente|pre[- ]?chorus|pre[- ]?coro|tag|ending|final|intro|outro|interludio|vamp)\s*\d*\s*:?$/i;
const ES: Record<string, string> = { verse: "Estrofa", verso: "Estrofa", estrofa: "Estrofa", chorus: "Coro", coro: "Coro", "refrán": "Coro", refran: "Coro", bridge: "Puente", puente: "Puente", "pre-chorus": "Pre-coro", prechorus: "Pre-coro", "pre chorus": "Pre-coro", "pre-coro": "Pre-coro", precoro: "Pre-coro", tag: "Final", ending: "Final", final: "Final", intro: "Intro", outro: "Final", interludio: "Interludio", vamp: "Puente" };
function slides(text: string) {
  return text.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).map(b => {
    const L = b.split("\n"); let description = "";
    if (L.length > 1 && LABEL.test(L[0].trim())) { const m = /^([a-zA-Zá -]+?)\s*(\d*)\s*:?$/.exec(L[0].trim())!; const k = m[1].toLowerCase().trim(); description = (ES[k] || m[1]) + (m[2] ? " " + m[2] : ""); L.shift(); }
    return { description, text: L.join("\n").trim() };
  }).filter(p => p.text);
}

/** Lee Songs.db + SongWords.db (bytes) y devuelve las canciones */
export function easyWorshipSongs(files: { name: string; bytes: Uint8Array }[]) {
  const notes: string[] = [];
  const songsF = files.find(f => /^songs\.(db|dat)$/i.test(f.name.split(/[\\/]/).pop() || ""));
  const wordsF = files.find(f => /^songwords\.(db|dat)$/i.test(f.name.split(/[\\/]/).pop() || ""));
  if (!songsF || !wordsF) return { songs: [], notes: ["Faltan archivos: elige los dos, Songs.db y SongWords.db (de la carpeta Databases\\Data de EasyWorship)."] };
  const dir = mkdtempSync(join(tmpdir(), "ew-"));
  try {
    const p1 = join(dir, "Songs.db"), p2 = join(dir, "SongWords.db"); writeFileSync(p1, songsF.bytes); writeFileSync(p2, wordsF.bytes);
    const d1 = new Database(p1, { readonly: true }), d2 = new Database(p2, { readonly: true });
    const cols = (d: Database, t: string) => (d.query(`PRAGMA table_info(${t})`).all() as any[]).map(c => String(c.name).toLowerCase());
    const sc = cols(d1, "song"); if (!sc.length) { notes.push("Songs.db no tiene la tabla de canciones de EasyWorship 6/7."); return { songs: [], notes }; }
    const pick = (...n: string[]) => n.find(x => sc.includes(x));
    const rows = d1.query(`SELECT rowid AS id, title${pick("author") ? ", author" : ""}${pick("copyright") ? ", copyright" : ""} FROM song`).all() as any[];
    const wc = cols(d2, "word"); const wsid = wc.includes("song_id") ? "song_id" : wc.includes("songid") ? "songid" : null;
    if (!wsid) { notes.push("SongWords.db no tiene la tabla de letras de EasyWorship 6/7."); return { songs: [], notes }; }
    const q = d2.query(`SELECT words FROM word WHERE ${wsid} = ?`);
    const songs = rows.map(r => { const w: any = q.get(r.id); const txt = rtfText(w && w.words ? String(w.words) : ""); return { title: String(r.title || "").trim() || "Sin título", author: String(r.author || "").trim(), paragraphs: slides(txt) }; }).filter(s => s.paragraphs.length);
    d1.close(); d2.close();
    if (songs.length < rows.length) notes.push(`${rows.length - songs.length} canciones sin letra no se incluyeron.`);
    return { songs, notes };
  } catch (e: any) { return { songs: [], notes: ["No pude leer los archivos de EasyWorship: " + (e?.message || e)] }; }
  finally { try { rmSync(dir, { recursive: true, force: true }); } catch {} }
}
