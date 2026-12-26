/* Voz de la Novia — Acordes al ritmo con Fadr (fadr.com): sube el audio, corre el análisis "main" (que incluye la
   progresión de acordes en MIDI/CSV) y la convierte en una línea de tiempo [inicio, fin, acorde]. Una sola vez por audio. */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import type { ChordSeg } from "./musicai.ts";
import { normChord } from "./musicai.ts";

const API = () => (Bun.env.FADR_BASE ?? "https://api.fadr.com").replace(/\/$/, "");
export const fadrOn = () => !!Bun.env.FADR_KEY;
const H = (x: any = {}) => ({ Authorization: "Bearer " + (Bun.env.FADR_KEY ?? ""), ...x });
async function j(r: Response) { const t = await r.text(); try { return JSON.parse(t); } catch { return { _raw: t }; } }

/* ---------- MIDI mínimo: notas con inicio y fin en segundos ---------- */
type Note = { p: number; t: number; e: number };
export function midiNotes(buf: Uint8Array): Note[] {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength); let o = 0;
  const str = (n: number) => String.fromCharCode(...buf.subarray(o, o + n));
  if (str(4) !== "MThd") return []; const hl = dv.getUint32(4); const ntr = dv.getUint16(10); const div = dv.getUint16(12); o = 8 + hl;
  const tempo: [number, number][] = [[0, 500000]]; const raw: { p: number; on: number; off: number }[] = [];
  for (let k = 0; k < ntr && o < buf.length; k++) {
    if (str(4) !== "MTrk") break; const len = dv.getUint32(o + 4); let q = o + 8; const end = q + len; let tick = 0, run = 0; const open = new Map<number, number>();
    const vlq = () => { let v = 0, b; do { b = buf[q++]; v = (v << 7) | (b & 127); } while (b & 128 && q < end); return v; };
    while (q < end) { tick += vlq(); let st = buf[q]; if (st < 0x80) st = run; else q++; run = st;
      const ty = st & 0xf0;
      if (st === 0xff) { const mt = buf[q++]; const ml = vlq(); if (mt === 0x51 && ml === 3) tempo.push([tick, (buf[q] << 16) | (buf[q + 1] << 8) | buf[q + 2]]); q += ml; }
      else if (st === 0xf0 || st === 0xf7) { q += vlq(); }
      else if (ty === 0x90 || ty === 0x80) { const p = buf[q++], v = buf[q++]; if (ty === 0x90 && v > 0) { if (!open.has(p)) open.set(p, tick); } else if (open.has(p)) { raw.push({ p, on: open.get(p)!, off: tick }); open.delete(p); } }
      else if (ty === 0xc0 || ty === 0xd0) q += 1; else q += 2; }
    for (const [p, on] of open) raw.push({ p, on, off: tick }); o = end; }
  tempo.sort((a, b) => a[0] - b[0]);
  const sec = (tk: number) => { if (div & 0x8000) return tk / (((256 - (div >> 8)) || 25) * (div & 0xff)); let s = 0, last = 0, us = 500000;
    for (const [t, u] of tempo) { if (t > tk) break; s += (t - last) * us / div / 1e6; last = t; us = u; } return s + (tk - last) * us / div / 1e6; };
  return raw.map(n => ({ p: n.p, t: sec(n.on), e: sec(n.off) })).filter(n => n.e > n.t).sort((a, b) => a.t - b.t);
}
/* Nombre del acorde a partir de las notas que suenan juntas */
const NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const TPL: [string, number[]][] = [["", [0, 4, 7]], ["m", [0, 3, 7]], ["7", [0, 4, 7, 10]], ["maj7", [0, 4, 7, 11]], ["m7", [0, 3, 7, 10]], ["sus4", [0, 5, 7]], ["sus2", [0, 2, 7]],
  ["dim", [0, 3, 6]], ["aug", [0, 4, 8]], ["6", [0, 4, 7, 9]], ["m6", [0, 3, 7, 9]], ["add9", [0, 2, 4, 7]], ["5", [0, 7]], ["m7b5", [0, 3, 6, 10]]];
export function nameFromNotes(ps: number[]): string | null {
  if (!ps.length) return null; const pcs = new Set(ps.map(p => p % 12)); const bass = Math.min(...ps) % 12; let best: { s: number; n: string } | null = null;
  for (let r = 0; r < 12; r++) for (const [q, iv] of TPL) { const want = iv.map(i => (r + i) % 12); const hit = want.filter(x => pcs.has(x)).length, extra = [...pcs].filter(x => !want.includes(x)).length;
    if (hit < Math.min(2, want.length)) continue; const s = hit * 2 - (want.length - hit) * 2 - extra * 1.5 + (r === bass ? 0.6 : 0) - (q.length > 1 ? 0.15 : 0);
    if (!best || s > best.s) best = { s, n: NAMES[r] + q + (bass !== r ? "/" + NAMES[bass] : "") }; }
  return best ? best.n : null;
}
export function notesToChords(notes: Note[]): ChordSeg[] {
  if (!notes.length) return []; const cuts = [...new Set(notes.flatMap(n => [n.t, n.e]).map(x => Math.round(x * 20) / 20))].sort((a, b) => a - b); const out: ChordSeg[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) { const a = cuts[i], b = cuts[i + 1]; if (b - a < 0.05) continue; const on = notes.filter(n => n.t <= a + 0.02 && n.e >= b - 0.02).map(n => n.p);
    const c = nameFromNotes(on) || ""; const l = out[out.length - 1]; if (l && l.c === c && Math.abs(l.e - a) < 0.06) l.e = b; else out.push({ t: a, e: b, c }); }
  return out.filter(s => s.c || s.e - s.t > 1.5).map(s => ({ t: Math.round(s.t * 100) / 100, e: Math.round(s.e * 100) / 100, c: s.c }));
}
/* CSV o texto: líneas con tiempo(s) y acorde */
export function textToChords(t: string): ChordSeg[] {
  const rows: { t: number; e: number; c: string }[] = [];
  for (const line of t.split(/\r?\n/)) { const cells = line.split(/[,;\t]| {2,}/).map(x => x.trim()).filter(Boolean); if (cells.length < 2) continue;
    const nums = cells.map(x => /^\d+(\.\d+)?$/.test(x) ? Number(x) : NaN); const ch = cells.find(x => isNaN(Number(x)) && /^[A-GN]/.test(x)); const ns = nums.filter(x => isFinite(x)); if (!ns.length || ch == null) continue;
    rows.push({ t: ns[0], e: ns[1] != null && ns[1] > ns[0] ? ns[1] : NaN, c: normChord(ch) || "" }); }
  rows.sort((a, b) => a.t - b.t); for (let i = 0; i < rows.length; i++) if (!isFinite(rows[i].e)) rows[i].e = i + 1 < rows.length ? rows[i + 1].t : rows[i].t + 2;
  const m: ChordSeg[] = []; for (const s of rows) { const l = m[m.length - 1]; if (l && l.c === s.c) l.e = s.e; else m.push({ ...s }); } return m;
}

export async function fadrChords(o: { path?: string; bytes?: Uint8Array; name: string; log?: (s: string) => void }): Promise<{ chords: ChordSeg[]; key: string; bpm?: number; stems?: { type: string; id: string }[]; src?: string } | { error: string }> {
  const log = o.log ?? ((s: string) => console.log(s)); if (!fadrOn()) return { error: "no_key" };
  const tmp = `${tmpdir()}/vdn-fadr-${randomBytes(5).toString("hex")}`; let src = o.path || "";
  try {
    if (!src && o.bytes) { src = tmp + ".in"; await Bun.write(src, o.bytes); } if (!src || !existsSync(src)) return { error: "no_audio" };
    const ff = Bun.spawn(["ffmpeg", "-hide_banner", "-nostdin", "-y", "-i", src, "-vn", "-ac", "2", "-ar", "44100", "-b:a", "192k", tmp + ".mp3"], { stdout: "ignore", stderr: "ignore" });
    if ((await ff.exited) !== 0 || !existsSync(tmp + ".mp3")) return { error: "no_audio" };
    const nm = (o.name.replace(/[^\w .-]+/g, " ").trim().slice(0, 60) || "cancion") + ".mp3";
    const u = await fetch(API() + "/assets/upload2", { method: "POST", headers: H({ "content-type": "application/json" }), body: JSON.stringify({ name: nm, extension: "mp3" }) }); const ud: any = await j(u);
    if (!u.ok || !ud.url) { log(`Fadr subida: ${u.status} ${JSON.stringify(ud).slice(0, 200)}`); return { error: u.status === 401 || u.status === 403 ? "bad_key" : u.status === 402 ? "quota" : "service" }; }
    const put = await fetch(ud.url, { method: "PUT", headers: { "Content-Type": "audio/mp3" }, body: readFileSync(tmp + ".mp3") }); if (!put.ok) { log(`Fadr PUT: ${put.status}`); return { error: "service" }; }
    const a = await fetch(API() + "/assets", { method: "POST", headers: H({ "content-type": "application/json" }), body: JSON.stringify({ name: nm, extension: "mp3", group: nm + "-" + randomBytes(3).toString("hex"), s3Path: ud.s3Path || ud.s3path }) }); const ad: any = await j(a);
    const aid = ad?.asset?._id; if (!a.ok || !aid) { log(`Fadr asset: ${a.status} ${JSON.stringify(ad).slice(0, 200)}`); return { error: "service" }; }
    const t = await fetch(API() + "/assets/analyze/stem", { method: "POST", headers: H({ "content-type": "application/json" }), body: JSON.stringify({ _id: aid, stemType: "main" }) }); const td: any = await j(t);
    const tid = td?.task?._id; if (!t.ok || !tid) { log(`Fadr tarea: ${t.status} ${JSON.stringify(td).slice(0, 300)}`); return { error: t.status === 402 ? "quota" : t.status === 401 || t.status === 403 ? "bad_key" : "service" }; }
    const t0 = Date.now(); let task: any = null;
    while (Date.now() - t0 < 15 * 60_000) { await Bun.sleep(6000); const g = await fetch(API() + "/tasks/" + tid, { headers: H() }); task = (await j(g))?.task;
      const st = task?.status || {}; if (st.complete && (st.midi === undefined || st.midi === true || st.complete === true)) break; if (st.failed || st.error) break; }
    if (!task?.status?.complete) { log(`Fadr resultado: ${JSON.stringify(task?.status || task || {}).slice(0, 300)}`); return { error: task ? "failed" : "timeout" }; }
    /* Los acordes vienen como otro archivo del grupo (MIDI y/o CSV): se buscan entre los del original */
    await Bun.sleep(4000); const src2: any = (await j(await fetch(API() + "/assets/" + aid, { headers: H() })))?.asset || {};
    const ids = [...new Set([...(src2.midi || []), ...(task.output?.assets || []), ...(src2.stems || [])].map((x: any) => typeof x === "string" ? x : x?._id).filter(Boolean))];
    let key = String(src2.metaData?.key || "").replace(":maj", " mayor").replace(":min", " menor"); let chords: ChordSeg[] = []; const seen: string[] = [];
    const bpm = Math.round(Number(src2.metaData?.tempo || src2.metaData?.bpm || 0)) || 0;
    const stems: { type: string; id: string }[] = []; const info = new Map<string, any>();
    /* todos los archivos que produjo el análisis: se buscan los ids en el resultado completo (pistas, MIDI, acordes) */
    const hexIds = (o: any) => [...new Set((JSON.stringify(o || {}).match(/"[a-f0-9]{24}"/g) || []).map(x => x.slice(1, -1)))].filter(x => x !== aid);
    const scan = async (list: string[]) => { for (const id of list) { if (info.has(id)) continue; const as: any = (await j(await fetch(API() + "/assets/" + id, { headers: H() })))?.asset; info.set(id, as || null); if (!as) continue;
      const md = as.metaData || {}; const ext = String(as.extension || "").toLowerCase();
      const desc = `${as.name || ""} ${md.sourceType || ""} ${md.midiType || ""} ${md.stemType || ""} ${ext}`.trim(); if (!seen.includes(desc)) seen.push(desc);
      if ((/^(mp3|wav|m4a|flac|ogg|aac)$/.test(ext) || (/stem/i.test(md.sourceType || "") && md.stemType)) && id !== aid) { const ty = String(md.stemType || (as.name || "").split("-").pop() || "other").toLowerCase().replace(/[^a-z_]/g, "") || "other"; if (!stems.some(x => x.type === ty)) stems.push({ type: ty, id }); } } };
    await scan(hexIds({ a: src2, t: task }));
    for (let k = 0; k < 10 && stems.length < 2; k++) { await Bun.sleep(6000); const s3: any = (await j(await fetch(API() + "/assets/" + aid, { headers: H() })))?.asset || {}; const t3: any = (await j(await fetch(API() + "/tasks/" + tid, { headers: H() })))?.task || {}; await scan(hexIds({ a: s3, t: t3 })); }
    /* acordes: primero la lista en texto (trae séptimas, sus, bajos), si no el MIDI de acordes */
    const cands = [...info.entries()].filter(([, as]) => as && /chord/i.test(`${as.name} ${as.metaData?.midiType || ""} ${as.metaData?.sourceType || ""}`)).sort(([, a], [, b]) => (/csv/i.test(b.name + b.extension) ? 1 : 0) - (/csv/i.test(a.name + a.extension) ? 1 : 0));
    for (const [id, as] of cands) {
      for (const ty of ["download", "preview"]) { const dl: any = await j(await fetch(API() + "/assets/download/" + id + "/" + ty, { headers: H() })); if (!dl?.url) continue;
        const bin = new Uint8Array(await (await fetch(dl.url)).arrayBuffer()); const ex2 = String(dl.ext || as.extension || "").toLowerCase(); let got: ChordSeg[] = [];
        if (ex2.includes("mid") || String.fromCharCode(...bin.subarray(0, 4)) === "MThd") got = notesToChords(midiNotes(bin)); else { const txt = new TextDecoder().decode(bin); log("Fadr acordes texto: " + txt.slice(0, 160).replace(/\n/g, " | ")); got = textToChords(txt); }
        if (got.length) { chords = got; break; } }
      if (chords.length) break; }
    log(`Fadr: ${chords.length} acordes, tono ${key || "?"}, ${bpm || "?"} bpm, pistas: ${stems.map(x => x.type).join(",") || "ninguna"} · archivos: ${seen.join(" | ").slice(0, 1500)}`);
    if (!chords.length) return { error: "empty" };
    return { chords, key, bpm, stems, src: aid };
  } catch (e: any) { log("Fadr error: " + (e?.message || e)); return { error: "service" }; }
  finally { for (const f of [tmp + ".mp3", tmp + ".in"]) try { unlinkSync(f); } catch {} }
}

/* Enlace temporal (firmado) para escuchar o bajar una pista separada */
const URLC = new Map<string, { url: string; at: number }>();
export async function fadrStemUrl(id: string, kind = "hqPreview"): Promise<string | null> {
  const k = id + ":" + kind; const c = URLC.get(k); if (c && Date.now() - c.at < 40 * 60_000) return c.url;
  for (const ty of [kind, "preview", "download"]) { try { const dl: any = await j(await fetch(API() + "/assets/download/" + id + "/" + ty, { headers: H() })); if (dl?.url) { URLC.set(k, { url: dl.url, at: Date.now() }); return dl.url; } } catch {} }
  return null; }

/* Vuelve a buscar las pistas de un análisis ya hecho (no se cobra de nuevo) */
export async function fadrRescan(aid: string): Promise<{ type: string; id: string }[]> {
  const stems: { type: string; id: string }[] = []; if (!fadrOn() || !aid) return stems;
  try { const src: any = (await j(await fetch(API() + "/assets/" + aid, { headers: H() })))?.asset || {};
    const ids = [...new Set((JSON.stringify(src).match(/"[a-f0-9]{24}"/g) || []).map(x => x.slice(1, -1)))].filter(x => x !== aid);
    for (const id of ids) { const as: any = (await j(await fetch(API() + "/assets/" + id, { headers: H() })))?.asset; if (!as) continue; const md = as.metaData || {}; const ext = String(as.extension || "").toLowerCase();
      if (/^(mp3|wav|m4a|flac|ogg|aac)$/.test(ext) || (/stem/i.test(md.sourceType || "") && md.stemType)) { const ty = String(md.stemType || (as.name || "").split("-").pop() || "other").toLowerCase().replace(/[^a-z_]/g, "") || "other"; if (!stems.some(x => x.type === ty)) stems.push({ type: ty, id }); } }
    console.log(`Fadr: pistas recuperadas ${stems.map(x => x.type).join(",") || "ninguna"}`);
  } catch (e: any) { console.log("Fadr rescan error: " + (e?.message || e)); }
  return stems; }
