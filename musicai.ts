/* Voz de la Novia — Acordes al ritmo con el motor de Moises (Music.AI).
   Se sube el audio de la alabanza, Music.AI devuelve la línea de tiempo de acordes y se guarda (se paga una sola vez por audio). */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";

const API = () => (Bun.env.MUSICAI_BASE ?? "https://api.music.ai/v1").replace(/\/$/, "");
export const musicaiOn = () => !!Bun.env.MUSICAI_KEY;
/* Flujo de plantilla de Music.AI para acordes (no hay que crear nada en el panel) */
const WORKFLOW = () => Bun.env.MUSICAI_WORKFLOW || "music-ai/generate-chords";
const H = () => ({ Authorization: Bun.env.MUSICAI_KEY ?? "" });

export type ChordSeg = { t: number; e: number; c: string };

/* Etiquetas como "C:maj", "A:min7", "Bb:7", "D/F#", "N" → C, Am7, Bb7, D/F#; null si no hay acorde */
const QUAL: Record<string, string> = { maj: "", min: "m", "": "", m: "m", "7": "7", maj7: "maj7", min7: "m7", m7: "m7", dim: "dim", dim7: "dim7", hdim7: "m7b5", aug: "aug", sus2: "sus2", sus4: "sus4",
  "6": "6", min6: "m6", m6: "m6", "9": "9", maj9: "maj9", min9: "m9", m9: "m9", "11": "11", "13": "13", minmaj7: "m(maj7)", add9: "add9", "7sus4": "7sus4", "5": "5", "1": "" };
export function normChord(raw: any): string | null {
  let s = String(raw ?? "").trim(); if (!s || /^(N|X|N\.C\.?|none|null|silence)$/i.test(s)) return null;
  let bass = ""; const sl = s.lastIndexOf("/"); if (sl > 0) { bass = s.slice(sl + 1).trim(); s = s.slice(0, sl); }
  let root = "", q = "";
  if (s.includes(":")) { const [r, qq] = s.split(":"); root = r; q = qq; }
  else { const m = s.match(/^([A-G](?:#|b|♯|♭)?)(.*)$/); if (!m) return null; root = m[1]; q = m[2]; }
  root = root.replace("♯", "#").replace("♭", "b"); if (!/^[A-G](#|b)?$/.test(root)) return null;
  q = q.replace(/[()]/g, "").trim(); const qn = q in QUAL ? QUAL[q] : q.replace(/^min/, "m").replace(/^maj$/, "");
  /* bajo en grados (C:maj/3) → nota real */
  if (bass && /^b?\d+$/.test(bass)) { const N = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"], I: any = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const ri = (I[root[0]] + (root[1] === "#" ? 1 : root[1] === "b" ? -1 : 0) + 12) % 12; const deg: any = { "1": 0, "2": 2, b3: 3, "3": qn.startsWith("m") && !qn.startsWith("maj") ? 3 : 4, "4": 5, b5: 6, "5": 7, "6": 9, b7: 10, "7": 11 };
    bass = deg[bass] != null ? N[(ri + deg[bass]) % 12] : ""; }
  return root + qn + (bass && bass !== root ? "/" + bass : "");
}
/* La lista de Music.AI puede venir con distintos nombres de campos: se leen con tolerancia */
export function parseChordMap(data: any): ChordSeg[] {
  let arr: any = data; if (typeof arr === "string") { try { arr = JSON.parse(arr); } catch { return []; } }
  if (arr && !Array.isArray(arr)) arr = arr.chords || arr.chordMap || arr.annotations || arr.data || arr.result || Object.values(arr).find(Array.isArray) || [];
  if (!Array.isArray(arr)) return [];
  const pick = (o: any) => { const ks = Object.keys(o);
    const pref = [/simple.*pop/i, /basic.*pop/i, /pop.*simple/i, /complex.*pop/i, /pop/i, /^chord$/i, /chord/i, /label/i, /name/i];
    for (const re of pref) { const k = ks.find(k => re.test(k) && typeof o[k] === "string"); if (k) return o[k]; } return null; };
  const num = (o: any, re: RegExp) => { const k = Object.keys(o).find(k => re.test(k) && isFinite(Number(o[k]))); return k ? Number(o[k]) : NaN; };
  const out: ChordSeg[] = [];
  for (const o of arr) { if (!o || typeof o !== "object") continue;
    const t = num(o, /^(start|start_?time|begin|onset|time|t0|from)$/i), e0 = num(o, /^(end|end_?time|offset|stop|t1|to)$/i), d = num(o, /^(dur|duration)$/i);
    const c = normChord(pick(o)); if (!isFinite(t)) continue; const e = isFinite(e0) ? e0 : isFinite(d) ? t + d : NaN;
    const bass = Object.keys(o).find(k => /bass/i.test(k) && typeof o[k] === "string"); let cc = c;
    if (cc && bass && !cc.includes("/")) { const b = String(o[bass]).trim().replace("♯", "#").replace("♭", "b"); if (/^[A-G](#|b)?$/.test(b) && !cc.startsWith(b)) cc += "/" + b; }
    out.push({ t: Math.round(t * 100) / 100, e: isFinite(e) ? Math.round(e * 100) / 100 : NaN, c: cc || "" }); }
  out.sort((a, b) => a.t - b.t);
  for (let i = 0; i < out.length; i++) if (!isFinite(out[i].e)) out[i].e = i + 1 < out.length ? out[i + 1].t : out[i].t + 2;
  /* se juntan acordes iguales seguidos y se quitan los silencios muy cortos */
  const m: ChordSeg[] = []; for (const s of out) { const l = m[m.length - 1]; if (l && l.c === s.c) l.e = s.e; else m.push({ ...s }); }
  return m.filter(s => s.c || s.e - s.t > 1.5);
}

async function j(r: Response) { const t = await r.text(); try { return JSON.parse(t); } catch { return { _raw: t }; } }
/* Sube el audio (mp3 liviano) a Music.AI, corre el flujo de trabajo y devuelve los acordes */
export async function musicaiChords(o: { path?: string; bytes?: Uint8Array; name: string; log?: (s: string) => void }): Promise<{ chords: ChordSeg[]; key: string; sample: any } | { error: string }> {
  const log = o.log ?? ((s: string) => console.log(s)); if (!musicaiOn()) return { error: "no_key" };
  const tmp = `${tmpdir()}/vdn-mai-${randomBytes(5).toString("hex")}`; let src = o.path || "";
  try {
    if (!src && o.bytes) { src = tmp + ".in"; await Bun.write(src, o.bytes); }
    if (!src || !existsSync(src)) return { error: "no_audio" };
    /* mp3 estéreo 160 kbps: suficiente para el análisis y rápido de subir */
    const ff = Bun.spawn(["ffmpeg", "-hide_banner", "-nostdin", "-y", "-i", src, "-vn", "-ac", "2", "-ar", "44100", "-b:a", "160k", tmp + ".mp3"], { stdout: "ignore", stderr: "ignore" });
    const up0 = (await ff.exited) === 0 && existsSync(tmp + ".mp3") ? tmp + ".mp3" : src;
    const u = await fetch(API() + "/upload", { headers: H() }); const ud: any = await j(u);
    if (!u.ok || !ud.uploadUrl) { log(`Music.AI subida: ${u.status} ${JSON.stringify(ud).slice(0, 200)}`); return { error: u.status === 401 || u.status === 403 ? "bad_key" : "service" }; }
    const put = await fetch(ud.uploadUrl, { method: "PUT", headers: { "content-type": up0.endsWith(".mp3") ? "audio/mpeg" : "application/octet-stream" }, body: readFileSync(up0) });
    if (!put.ok) { log(`Music.AI PUT: ${put.status}`); return { error: "service" }; }
    const input = Bun.env.MUSICAI_INPUT || "inputUrl";
    const c = await fetch(API() + "/job", { method: "POST", headers: { ...H(), "content-type": "application/json" }, body: JSON.stringify({ name: ("Voz de la Novia · " + o.name).slice(0, 120), workflow: WORKFLOW(), params: { [input]: ud.downloadUrl } }) });
    const cd: any = await j(c); if (!c.ok || !cd.id) { log(`Music.AI trabajo: ${c.status} ${JSON.stringify(cd).slice(0, 300)}`); return { error: c.status === 402 ? "quota" : c.status === 401 || c.status === 403 ? "bad_key" : "service" }; }
    const t0 = Date.now(); let jd: any = null;
    while (Date.now() - t0 < 15 * 60_000) { await Bun.sleep(5000); const g = await fetch(API() + "/job/" + cd.id, { headers: H() }); jd = await j(g);
      if (jd.status === "SUCCEEDED" || jd.status === "FAILED") break; }
    if (!jd || jd.status !== "SUCCEEDED") { log(`Music.AI resultado: ${jd?.status} ${JSON.stringify(jd?.error || jd || {}).slice(0, 300)}`); fetch(API() + "/job/" + cd.id, { method: "DELETE", headers: H() }).catch(() => {}); return { error: jd?.status === "FAILED" ? "failed" : "timeout" }; }
    /* El resultado trae enlaces (o el valor directo) de cada salida del flujo */
    const res = jd.result || {}; let map: any = null, key = "";
    for (const [k, v] of Object.entries(res)) {
      let val: any = v; if (typeof v === "string" && /^https?:\/\//.test(v)) { try { const r = await fetch(v); val = await j(r); } catch { val = null; } }
      if (/key/i.test(k) && !/map/i.test(k)) key = typeof val === "string" ? val : val?._raw || val?.key || JSON.stringify(val || "").slice(0, 40);
      else if (/chord/i.test(k) || Array.isArray(val) || (val && typeof val === "object" && !val._raw)) { if (!map) map = val?._raw ?? val; }
    }
    const chords = parseChordMap(map);
    log(`Music.AI: ${chords.length} acordes, tono ${key || "?"} · salidas ${Object.keys(res).join(",")} · ejemplo ${JSON.stringify(Array.isArray(map) ? map[0] : typeof map === "string" ? map.slice(0, 160) : map && Object.keys(map)).slice(0, 300)}`);
    fetch(API() + "/job/" + cd.id, { method: "DELETE", headers: H() }).catch(() => {});
    if (!chords.length) return { error: "empty" };
    return { chords, key: String(key || "").replace(/^"|"$/g, "").slice(0, 40), sample: Array.isArray(map) ? map.slice(0, 2) : null };
  } catch (e: any) { log("Music.AI error: " + (e?.message || e)); return { error: "service" }; }
  finally { for (const f of [tmp + ".mp3", tmp + ".in"]) try { unlinkSync(f); } catch {} }
}
