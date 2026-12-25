/* Voz de la Novia — Sincronía automática del audio del Mensaje con sus párrafos.
   Se escuchan trocitos cortos del audio (25 s cada ~2 minutos), la IA solo los transcribe, y cada transcripción
   se busca en el texto del mensaje para saber en qué segundo va cada parte. El texto que se muestra es siempre el del Mensaje. */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { geminiAudioText } from "./ayuda.ts";

export type Auto = [number, number, number][]; // [párrafo, letra dentro del párrafo, segundo]
const CLIP = 25;
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’']/g, "");
const words = (s: string) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);

async function run(cmd: string[], ms = 120000) {
  const p = Bun.spawn(cmd, { stdout: "pipe", stderr: "pipe" }); const t = setTimeout(() => p.kill(), ms);
  const out = await new Response(p.stdout).text(); await p.exited; clearTimeout(t); return { ok: p.exitCode === 0, out };
}
export async function duration(url: string) {
  const r = await run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", url], 60000); const d = parseFloat(r.out); return Number.isFinite(d) ? d : 0;
}
/* Ventanas: una cada ~2 minutos (más seguido en mensajes cortos), máximo 70 */
export function windows(dur: number) { const step = Math.max(60, dur / 70); const out: number[] = []; for (let t = 15; t + 8 < dur && out.length < 80; t += step) out.push(Math.round(t)); return out; }
async function clip(url: string, t: number, dir: string, k: number) {
  const f = `${dir}/${k}.mp3`; const r = await run(["ffmpeg", "-hide_banner", "-nostdin", "-loglevel", "error", "-y", "-ss", String(t), "-t", String(CLIP), "-i", url, "-vn", "-ac", "1", "-ar", "16000", "-b:a", "32k", "-f", "mp3", f], 90000);
  try { return r.ok ? new Uint8Array(readFileSync(f)) : null; } catch { return null; }
}

/* Busca cada transcripción en el texto (por grupos de 3 palabras) y se queda con los puntos que van en orden */
export function align(paras: { t: string }[], wins: { t: number; text: string }[]): Auto {
  const W: { w: string; i: number; o: number }[] = [];
  paras.forEach((p, i) => { const re = /[\p{L}\p{N}’']+/gu; let m; while ((m = re.exec(p.t))) { const w = norm(m[0]).replace(/[^a-z0-9]/g, ""); if (w) W.push({ w, i, o: m.index }); } });
  if (W.length < 20) return [];
  const tri = new Map<string, number[]>(); for (let k = 0; k + 2 < W.length; k++) { const key = W[k].w + " " + W[k + 1].w + " " + W[k + 2].w; const a = tri.get(key); if (a) { if (a.length < 40) a.push(k); } else tri.set(key, [k]); }
  const cand: { t: number; pos: number; score: number }[] = [];
  for (const win of wins) { const T = words(win.text); if (T.length < 6) continue;
    const votes = new Map<number, { n: number; ks: number[]; ds: number[] }>();
    for (let k = 0; k + 2 < T.length; k++) { const ps = tri.get(T[k] + " " + T[k + 1] + " " + T[k + 2]); if (!ps || ps.length > 25) continue;
      for (const p of ps) { const s = Math.round((p - k) / 4); const v = votes.get(s) || { n: 0, ks: [], ds: [] }; v.n++; v.ks.push(k); v.ds.push(p - k); votes.set(s, v); } }
    let best: [number, { n: number; ks: number[]; ds: number[] }] | null = null; for (const e of votes) { const n = e[1].n + (votes.get(e[0] - 1)?.n || 0) * 0.5 + (votes.get(e[0] + 1)?.n || 0) * 0.5; if (!best || n > best[1].n) best = [e[0], { n, ks: e[1].ks, ds: e[1].ds }]; }
    if (!best || best[1].n < 3) continue;
    /* El punto: la primera palabra que coincidió, y su segundo según su lugar dentro del trocito */
    const k0 = Math.min(...best[1].ks); const ds = [...best[1].ds].sort((a, b) => a - b); const pos = ds[ds.length >> 1] + k0; if (pos < 0 || pos >= W.length) continue;
    cand.push({ t: win.t + CLIP * (k0 / T.length), pos: Math.max(0, Math.min(W.length - 1, pos)), score: best[1].n });
    /* y la última palabra que coincidió (así se sabe dónde termina lo hablado antes de un silencio o un canto) */
    const k1 = Math.max(...best[1].ks); const pos1 = ds[ds.length >> 1] + k1; if (k1 - k0 >= 6 && pos1 > pos && pos1 < W.length) cand.push({ t: win.t + CLIP * (k1 / T.length), pos: pos1, score: best[1].n * 0.8 }); }
  /* Subsecuencia creciente (en tiempo y en texto) con más coincidencias */
  cand.sort((a, b) => a.t - b.t); const n = cand.length; const dp = cand.map(c => c.score), prev = new Array(n).fill(-1);
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (cand[j].pos < cand[i].pos && dp[j] + cand[i].score > dp[i]) { dp[i] = dp[j] + cand[i].score; prev[i] = j; }
  let bi = -1; for (let i = 0; i < n; i++) if (bi < 0 || dp[i] > dp[bi]) bi = i;
  const keep: typeof cand = []; for (let i = bi; i >= 0; i = prev[i]) keep.unshift(cand[i]);
  return keep.map(c => [W[c.pos].i, W[c.pos].o, Math.round(c.t * 10) / 10] as [number, number, number]);
}

const SYS = "You transcribe one short clip from a sermon recording (William Branham; in English, or in Spanish, sometimes with an interpreter). Write exactly the words spoken, in order, as plain text, in the language they are spoken (do not translate). If there is no speech (music, singing, silence), reply with nothing. No comments, no labels, no timestamps.";
/* Orden de trabajo: primero un trocito cada ~8 minutos (sincronía gruesa en ~1 minuto), luego se va afinando */
function passes(n: number) { const seen = new Set<number>(), out: number[] = []; for (const st of [8, 4, 2, 1]) for (let k = 0; k < n; k += st) if (!seen.has(k)) { seen.add(k); out.push(k); } return out; }
export async function autoSync(url: string, paras: { t: string }[], log = (s: string) => console.log(s), onPartial?: (auto: Auto) => Promise<void> | void): Promise<{ auto: Auto; dur: number; n: number } | { error: string }> {
  const dur = await duration(url); if (!dur) return { error: "sin duración" };
  const ts = windows(dur); const dir = mkdtempSync(`${tmpdir()}/vdn-sync-`); const order = passes(ts.length); const t0 = Date.now();
  try {
    const wins: { t: number; text: string }[] = []; let next = 0, done = 0, read = 0, wait429 = 0; const flushAt = new Set([Math.min(10, order.length), Math.min(20, order.length), Math.min(40, order.length)]);
    /* Cada trabajador corta su trocito y lo manda a transcribir en seguida (sin esperar a cortar todos) */
    await Promise.all(Array.from({ length: 4 }, async () => { while (next < order.length) { const k = order[next++]; const c = await clip(url, ts[k], dir, k); if (!c) continue; read++;
      let r: any = null; for (let a = 0; a < 4; a++) { r = await geminiAudioText(SYS, c); if (r && typeof r === "object" && r.error === 429) { wait429++; await Bun.sleep(20000 * (a + 1)); continue; } break; }
      wins.push({ t: ts[k], text: typeof r === "string" ? r : "" }); done++;
      if (onPartial && flushAt.has(done)) { const part = align(paras, [...wins].sort((a, b) => a.t - b.t)); if (part.length >= 2) { try { await onPartial(part); } catch {} } } } }));
    if (read < 2) return { error: "no se pudo leer el audio" };
    wins.sort((a, b) => a.t - b.t);
    if (!wins.some(w => w.text.trim())) return { error: wait429 ? "ocupado" : "sin transcripción" };
    const auto = align(paras, wins); if (auto.length < 2) return { error: "sin coincidencias" };
    log(`Sincronía: ${auto.length} puntos de ${ts.length} trocitos (${Math.round(dur / 60)} min de audio) en ${Math.round((Date.now() - t0) / 1000)} s${wait429 ? `, ${wait429} esperas por límite` : ""}`);
    return { auto, dur, n: ts.length };
  } finally { try { rmSync(dir, { recursive: true, force: true }); } catch {} }
}
