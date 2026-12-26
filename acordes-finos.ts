/* Voz de la Novia — Acordes completos: Fadr solo entrega acordes simples (G#m, F#). Con las pistas ya separadas
   (bajo e instrumentos) se escucha qué más suena: séptimas, maj7, add9, sus y la nota del bajo (E/B, F#m7/B). No se cobra. */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import type { ChordSeg } from "./musicai.ts";

const SR = 11025, HOP = 2048, N = 8192, NB = 4096;
const SH = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"], FL = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const IX: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pcOf = (s: string) => (IX[s[0]] + (s[1] === "#" ? 1 : s[1] === "b" ? 11 : 0)) % 12;
const rest = () => new Promise<void>(r => setTimeout(r, 0));

/* FFT real sencilla (radix 2): devuelve magnitudes */
function mkFFT(n: number) {
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2), rev = new Uint32Array(n), win = new Float64Array(n); const bits = Math.log2(n);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); }
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); rev[i] = r; win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)); }
  const re = new Float64Array(n), im = new Float64Array(n), mag = new Float64Array(n / 2);
  return (x: Float32Array, at: number) => {
    for (let i = 0; i < n; i++) { re[rev[i]] = (x[at + i] || 0) * win[i]; im[rev[i]] = 0; }
    for (let s = 2; s <= n; s <<= 1) { const h = s >> 1, st = n / s; for (let i = 0; i < n; i += s) for (let k = 0; k < h; k++) { const c = cos[k * st], d = sin[k * st], a = i + k, b = a + h; const tr = re[b] * c + im[b] * d, ti = im[b] * c - re[b] * d; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; } }
    for (let i = 0; i < n / 2; i++) mag[i] = Math.hypot(re[i], im[i]); return mag; };
}
/* Espectro en semitonos (3 casillas por semitono) */
const LO = 36, HI = 100, BPS = 3, NBIN = (HI - LO) * BPS;
function mkBins(n: number, tune: number) { const map = new Int32Array(n / 2).fill(-1); for (let i = 1; i < n / 2; i++) { const m = 69 + 12 * Math.log2(i * SR / n / 440) - tune; const b = Math.round((m - LO) * BPS); if (b >= 0 && b < NBIN) map[i] = b; } return map; }
/* Desafinación general de la grabación, en semitonos (−0.5 a 0.5) */
function tuning(x: Float32Array, fft: (x: Float32Array, at: number) => Float64Array) { let sx = 0, sy = 0; const step = Math.max(N, Math.floor(x.length / 60));
  for (let at = 0; at + N < x.length; at += step) { const m = fft(x, at); let mx = 0; for (let i = 60; i < 1500; i++) mx = Math.max(mx, m[i]); if (!mx) continue;
    for (let i = 60; i < 1500; i++) if (m[i] > mx * 0.1 && m[i] > m[i - 1] && m[i] >= m[i + 1]) { const a = m[i - 1], b = m[i], c = m[i + 1]; const p = i + 0.5 * (a - c) / (a - 2 * b + c || 1); const f = 69 + 12 * Math.log2(p * SR / N / 440); const d = 2 * Math.PI * (f - Math.round(f)); sx += Math.cos(d) * b; sy += Math.sin(d) * b; } }
  return sx || sy ? Math.atan2(sy, sx) / (2 * Math.PI) : 0; }
/* Notas que explican el espectro, descontando los armónicos (sin esto, un acorde simple parecería tener maj7 y novena) */
const P0 = 43, P1 = 84; const TPLS: { b: number[]; v: number[] }[] = [];
for (let p = P0; p <= P1; p++) { const b: number[] = [], v: number[] = []; for (let h = 1; h <= 8; h++) { const c = Math.round((p + 12 * Math.log2(h) - LO) * BPS); for (const [o, w] of [[-1, 0.45], [0, 1], [1, 0.45]]) if (c + o >= 0 && c + o < NBIN) { b.push(c + o); v.push(w * Math.pow(0.65, h - 1)); } } TPLS.push({ b, v }); }
function notesOf(spec: Float64Array): Float64Array { const K = TPLS.length; const a = new Float64Array(K).fill(1); const est = new Float64Array(NBIN);
  const y = new Float64Array(NBIN); let mx = 0; for (let i = 0; i < NBIN; i++) mx = Math.max(mx, spec[i]); const out = new Float64Array(12); if (!mx) return out; for (let i = 0; i < NBIN; i++) y[i] = spec[i] / mx;
  const num = TPLS.map(t => t.b.reduce((s, b, i) => s + t.v[i] * y[b], 0));
  for (let it = 0; it < 120; it++) { est.fill(0); for (let k = 0; k < K; k++) { const t = TPLS[k]; for (let i = 0; i < t.b.length; i++) est[t.b[i]] += a[k] * t.v[i]; }
    for (let k = 0; k < K; k++) { const t = TPLS[k]; let d = 1e-9; for (let i = 0; i < t.b.length; i++) d += t.v[i] * est[t.b[i]]; a[k] *= num[k] / d; } }
  for (let k = 0; k < K; k++) out[(P0 + k) % 12] += a[k]; const m = Math.max(...out); if (m > 0) for (let i = 0; i < 12; i++) out[i] /= m; return out; }

/* Nota del bajo en cada instante (−1 = no suena) */
async function bassTrack(x: Float32Array, tune: number): Promise<Int8Array> {
  const fft = mkFFT(NB); const n = Math.max(0, Math.floor(x.length / (HOP / 2))); const out = new Int8Array(n).fill(-1), lev = new Float64Array(n); const hz = (p: number) => 440 * Math.pow(2, (p + tune - 69) / 12);
  for (let f = 0; f < n; f++) { if (f % 40 === 0) await rest(); const m = fft(x, f * HOP / 2 - NB / 2); let best = 0, bp = -1; let e = 0; for (let i = 10; i < 300; i++) e += m[i]; lev[f] = e;
    for (let p = 26; p <= 57; p++) { let s = 0; const f0 = hz(p); for (let h = 1; h <= 5; h++) { const c = f0 * h * NB / SR, i0 = Math.round(c); if (i0 + 1 >= m.length) break; s += Math.max(m[i0], (m[i0 - 1] || 0) * 0.7, m[i0 + 1] * 0.7) * (h === 1 ? 1 : Math.pow(0.7, h - 1)); } if (s > best) { best = s; bp = p; } }
    out[f] = bp < 0 ? -1 : bp % 12; }
  const ref = [...lev].sort((a, b) => a - b)[Math.floor(n * 0.8)] || 0; for (let f = 0; f < n; f++) if (lev[f] < ref * 0.12) out[f] = -1; return out; }

const fps = SR / (HOP / 2);
/* Parte un acorde donde el bajo se queda en otra nota (las notas de paso no cuentan) */
function bassRuns(tr: Int8Array, t: number, e: number, min: number): { t: number; e: number; b: number }[] {
  const a = Math.max(0, Math.round(t * fps)), z = Math.min(tr.length, Math.round(e * fps)); const runs: { a: number; z: number; b: number }[] = [];
  for (let f = a; f < z; f++) { const b = tr[f]; const l = runs[runs.length - 1]; if (l && (l.b === b || b < 0)) l.z = f + 1; else runs.push({ a: f, z: f + 1, b }); }
  const need = Math.max(3, min * fps); const long: { a: number; z: number; b: number }[] = [];
  for (const r of runs) { if (r.b < 0 || r.z - r.a < need) continue; const l = long[long.length - 1]; if (l && l.b === r.b) l.z = r.z; else long.push({ ...r }); }
  if (!long.length) { const c = new Map<number, number>(); for (let f = a; f < z; f++) if (tr[f] >= 0) c.set(tr[f], (c.get(tr[f]) || 0) + 1); const top = [...c].sort((p, q) => q[1] - p[1])[0]; return [{ t, e, b: top && top[1] > (z - a) * 0.6 ? top[0] : -1 }]; }
  return long.map((r, i) => ({ t: i ? Math.round(r.a / fps * 100) / 100 : t, e: i + 1 < long.length ? Math.round(long[i + 1].a / fps * 100) / 100 : e, b: r.b })); }

/* Nombre completo: el acorde simple + lo que de verdad suena + el bajo */
export function fineName(simple: string, ch: Float64Array | number[], bass: number, flat = false): string {
  const m = simple.match(/^([A-G][#b]?)(m|dim|aug|)$/); if (!m) return simple; const nm = flat ? FL : SH; let r = pcOf(m[1]), q = m[2]; const v = (i: number) => ch[(r + i) % 12];
  /* mismas notas vistas desde el bajo: B con G# en el bajo es G#m7; G#m con E en el bajo es Emaj7 */
  let ext = "";
  if (q === "" && bass === (r + 9) % 12) { r = bass; q = "m"; ext = "7"; }
  else if (q === "m" && bass === (r + 8) % 12) { r = bass; q = ""; ext = "maj7"; }
  else if (q === "" || q === "m") {
    const third = v(q === "m" ? 3 : 4), b7 = v(10), M7 = v(11), nine = v(2), four = v(5); const base = Math.max(0.35, (v(0) + v(7)) / 2) ; const T = 0.42 * base;
    if (third < 0.16 && four > 0.5 * base && four > nine) { q = ""; ext = b7 > T ? "7sus4" : "sus4"; }
    else if (third < 0.12 && nine > 0.55 * base) { q = ""; ext = "sus2"; }
    else if (q === "" && M7 > T && M7 > b7 * 1.3) ext = "maj7";
    else if (b7 > T && b7 > M7 * 1.3) ext = "7";
    else if (nine > 0.6 * base) ext = "add9";
  }
  const root = nm[r]; if (q === "m" && ext === "add9") ext = ""; return root + q + ext + (bass >= 0 && bass !== r ? "/" + nm[bass] : ""); }

export async function refinePcm(chords: ChordSeg[], other: Float32Array, bass: Float32Array | null, o: { bpm?: number; key?: string } = {}): Promise<ChordSeg[]> {
  const fft = mkFFT(N), tune = tuning(other, fft), bins = mkBins(N, tune); const beat = o.bpm && o.bpm >= 40 && o.bpm <= 240 ? 60 / o.bpm : 0.7;
  const flat = /^([A-G]b|F( |$)|D menor|G menor|C menor)/.test(o.key || ""); const tr = bass ? await bassTrack(bass, tune) : new Int8Array(0); const out: ChordSeg[] = [];
  for (const c of chords) { if (!c.c) { out.push({ ...c }); continue; } await rest();
    const parts = tr.length ? bassRuns(tr, c.t, c.e, Math.max(0.7, beat * 0.9)) : [{ t: c.t, e: c.e, b: -1 }];
    for (const p of parts) { const spec = new Float64Array(NBIN); const a = Math.round((p.t + 0.1) * SR), z = Math.round((p.e - 0.05) * SR); let k = 0;
      for (let at = a; at === a || at + N * 0.7 < z; at += HOP) { const m = fft(other, at); let tot = 1e-9; for (let i = 20; i < 2500; i++) tot += m[i]; for (let i = 1; i < N / 2; i++) if (bins[i] >= 0) spec[bins[i]] += m[i] / tot; if (++k % 8 === 0) await rest(); }
      const name = fineName(c.c, p.e - p.t < 0.45 ? new Float64Array(12) : notesOf(spec), p.b, flat || /^[A-G]b/.test(c.c)); const l = out[out.length - 1];
      if (l && l.c === name && Math.abs(l.e - p.t) < 0.06) l.e = p.e; else out.push({ t: p.t, e: p.e, c: name }); } }
  return out; }

async function pcm(url: string): Promise<Float32Array | null> { const tmp = `${tmpdir()}/vdn-fino-${randomBytes(5).toString("hex")}`;
  try { const r = await fetch(url, { signal: AbortSignal.timeout(180000) }); if (!r.ok) return null; await Bun.write(tmp + ".in", await r.arrayBuffer());
    const ff = Bun.spawn(["ffmpeg", "-hide_banner", "-nostdin", "-y", "-i", tmp + ".in", "-vn", "-ac", "1", "-ar", String(SR), "-t", "1200", "-f", "f32le", tmp + ".raw"], { stdout: "ignore", stderr: "ignore" });
    if ((await ff.exited) !== 0 || !existsSync(tmp + ".raw")) return null; const b = readFileSync(tmp + ".raw"); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3))); }
  finally { for (const f of [tmp + ".in", tmp + ".raw"]) try { unlinkSync(f); } catch {} } }

/* Baja las pistas ya separadas y completa los acordes; null si no se pudo (se quedan los simples) */
export async function fineChords(chords: ChordSeg[], stems: { type: string; id: string }[], urlOf: (id: string) => Promise<string | null>, o: { bpm?: number; key?: string } = {}): Promise<ChordSeg[] | null> {
  try { const pick = (...t: string[]) => t.map(x => stems.find(s => s.type === x)).find(Boolean); const so = pick("other", "melodies", "melody", "piano", "guitar", "instrumental"), sb = pick("bass"); if (!so) return null;
    const uo = await urlOf(so.id), ub = sb ? await urlOf(sb.id) : null; if (!uo) return null; const po = await pcm(uo); if (!po || po.length < SR * 5) return null; const pb = ub ? await pcm(ub) : null;
    const r = await refinePcm(chords, po, pb, o); console.log(`Acordes completos: ${chords.length} → ${r.length} · ${r.slice(0, 16).map(c => c.c || "-").join(" ")}`); return r.length ? r : null;
  } catch (e: any) { console.log("Acordes completos error: " + (e?.message || e)); return null; } }
