import { EN } from "./i18n.ts";
/* Voz de la Novia — Mensajes (sermones) del hermano William Branham
   Se importan desde archivos que sube el equipo (PDF o texto). Se guardan en la base de datos,
   no en el repositorio, y solo se entregan a usuarios con sesión. */
import { randomBytes } from "node:crypto";
import { unlinkSync } from "node:fs";
import { tool } from "./db.ts";

export type Sermon = { id: string; code: string; title: string; date: string; place?: string; paras: { n: string; t: string }[]; by?: string; at?: number; file?: string };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const CODE_RE = /\b(\d{2})-(\d{4})([A-Za-z]{0,2})\b/;

/* Texto plano de un PDF */
export async function pdfText(buf: Uint8Array): Promise<string | null> {
  const tmp = `${require("node:os").tmpdir().replace(/\\/g, "/")}/vdn-ser-${randomBytes(8).toString("hex")}`;
  await Bun.write(tmp + ".pdf", buf);
  try {
    const proc = Bun.spawn([tool("pdftotext"), "-enc", "UTF-8", tmp + ".pdf", tmp + ".txt"], { stdout: "ignore", stderr: "pipe" });
    if ((await proc.exited) !== 0) return null;
    return await Bun.file(tmp + ".txt").text();
  } finally { for (const e of [".pdf", ".txt"]) { try { unlinkSync(tmp + e); } catch {} } }
}

/* Busca en el texto del Mensaje su código, fecha y lugar (las ediciones traen al inicio o al final:
   "...predicado el domingo por la mañana, 28 de julio de 1963, en el Tabernáculo Branham en Jeffersonville, Indiana, EE. UU.") */
const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","setiembre","octubre","noviembre","diciembre"];
export function sermonMeta(text: string): { code?: string; date?: string; place?: string } {
  const t = String(text || "").replace(/\s+/g, " ");
  const out: { code?: string; date?: string; place?: string } = {};
  const cm = t.match(/\b([4-6]\d)-(\d{4})([MAEBSXmaebsx]{0,2})\b/);
  if (cm) out.code = `${cm[1]}-${cm[2]}${(cm[3] || "").toUpperCase()}`;
  const dm = t.match(new RegExp(`\\b(\\d{1,2})\\s+de\\s+(${MESES.join("|")})(?:\\s+de|\\s+del|,)?\\s+(19[4-6]\\d)\\b`, "i"));
  if (dm) { let mi = MESES.indexOf(dm[2].toLowerCase()); if (mi >= 9) mi--; out.date = `${dm[3]}-${String(mi + 1).padStart(2, "0")}-${String(+dm[1]).padStart(2, "0")}`; }
  const W = "[A-ZÁÉÍÓÚÑ][a-záéíóúñü'.]+(?:\\s(?:de\\s|del\\s|la\\s)?[A-ZÁÉÍÓÚÑ][a-záéíóúñü'.]+){0,3}";
  const pm = t.match(new RegExp(`\\b(${W}),\\s*(${W})(?:,\\s*(EE\\.?\\s?UU\\.?|E\\.?\\s?U\\.?\\s?A\\.?|U\\.?S\\.?A\\.?|Estados Unidos|Canadá|México|Sudáfrica|Suiza|Alemania|Noruega|Finlandia|India|Puerto Rico|Jamaica))`));
  if (pm) out.place = `${pm[1]}, ${pm[2]}, ${/^(EE|E\.?\s?U|U\.?S|Estados)/i.test(pm[3]) ? "EE. UU." : pm[3]}`;
  return out;
}

/* Convierte el texto de un sermón en párrafos numerados */
export function parseSermon(raw: string, fileName: string): Sermon | null {
  const clean0 = raw.replace(/\r/g, "").replace(/\u00ad/g, "");
  /* Quita encabezados y pies de página: solo las primeras y últimas líneas de cada página que se repiten en muchas páginas */
  const pages = clean0.split("\f").map(pg => pg.split("\n").map(l => l.replace(/\s+/g, " ").trim()));
  const keyOf = (l: string) => l.replace(/\d+/g, "#");
  const edgesOf = (pg: string[]) => { const ne = pg.filter(Boolean); return new Set([...ne.slice(0, 2), ...ne.slice(-2)]); };
  const edge = new Map<string, number>();
  for (const pg of pages) for (const k of new Set([...edgesOf(pg)].map(keyOf))) edge.set(k, (edge.get(k) ?? 0) + 1);
  const many = Math.max(3, Math.floor(pages.length * 0.3));
  const lines: string[] = [];
  for (const pg of pages) { const ed = edgesOf(pg);
    for (const l of pg) { if (l && ed.has(l) && l.length < 100 && ((pages.length >= 3 && (edge.get(keyOf(l)) ?? 0) >= many && !/^\d{1,4}\s+\S.{40,}/.test(l)) || /^\d{1,3}$/.test(l) || /^(página|pagina|page)\s*\d+/i.test(l))) continue; lines.push(l); } }
  const text = lines.join("\n");

  /* Código (p. ej. 65-1125) y título */
  const head = lines.slice(0, 60).join("\n");
  const cm = fileName.match(CODE_RE) || head.match(CODE_RE);
  const code = cm ? `${cm[1]}-${cm[2]}${(cm[3] || "").toUpperCase()}` : "";
  let title = fileName.replace(/\.[a-z0-9]+$/i, "").replace(CODE_RE, "").replace(/^(es|spa|span|sp)[-_ ]+/i, "").replace(/[_]+/g, " ").replace(/^[\s\-–·.]+|[\s\-–·.]+$/g, "").trim();
  const words = title.split(/\s+/).filter(w => /[a-záéíóúñ]{2,}/i.test(w)).length;
  if (!title || words < 2) {
    const cand = lines.slice(0, 25).find(l => l.length >= 4 && l.length <= 80 && /[a-záéíóúñ]/i.test(l) && !CODE_RE.test(l) && !/^\d/.test(l) && !/william|branham|palabra hablada|spoken word|voice of god|la voz de dios/i.test(l));
    if (cand) { const i = lines.indexOf(cand); let t = cand; const nx = lines[i + 1] || ""; if (cand === cand.toUpperCase() && nx && nx === nx.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{3}/.test(nx) && !CODE_RE.test(nx) && nx.length <= 80) t += " " + nx; title = t; }
    else title = title || code || fileName;
  }
  if (title === title.toUpperCase() || /^(\S+ )+\S+$/.test(title) && title.split(" ").every(w => /^[A-ZÁÉÍÓÚÑ¿¡"“(]/.test(w))) {
    const SMALL = new Set(["de", "del", "la", "las", "el", "los", "y", "e", "en", "es", "a", "al", "un", "una", "que", "por", "para", "con", "o", "su", "sus", "lo"]);
    title = title.toLowerCase().split(" ").map((w, i) => i > 0 && SMALL.has(w) ? w : w.replace(/^([¿¡"“(]*)([a-záéíóúñ])/, (_, a, b) => a + b.toUpperCase())).join(" ");
  }

  /* Párrafos: líneas que empiezan con el número siguiente (1, 2, 3… o E-1, E-2…) */
  const paras: { n: string; t: string }[] = []; let expect = 1; let cur: { n: string; t: string } | null = null; let pre: string[] = [];
  for (const l of lines) {
    if (!l) { continue; }
    const m = l.match(/^(?:E-)?(\d{1,4})[.)]?\s+(\S.*)$/);
    if (m && +m[1] === expect) { cur = { n: m[1], t: m[2] }; paras.push(cur); expect++; continue; }
    if (cur) cur.t = cur.t.endsWith("-") && /^[a-záéíóúñ]/.test(l) ? cur.t.slice(0, -1) + l : cur.t + " " + l;
    else pre.push(l);
  }
  let out = paras;
  if (out.length < 5) {
    /* Sin numeración: por bloques separados por renglón vacío */
    const blocks = text.split(/\n\s*\n/).map(b => b.replace(/\s+/g, " ").trim()).filter(b => b.length > 40);
    out = blocks.map((t, i) => ({ n: String(i + 1), t }));
  }
  out = out.map(p => ({ n: p.n, t: p.t.replace(/\s+([,.;:!?])/g, "$1").replace(/\s{2,}/g, " ").trim() })).filter(p => p.t);
  if (out.length < 3) return null;
  const date = code ? `19${code.slice(0, 2)}-${code.slice(3, 5)}-${code.slice(5, 7)}` : "";
  const id = (code || norm(title).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || randomBytes(4).toString("hex")) + (code && /[A-Z]$/.test(code) ? "" : "");
  const meta = sermonMeta(clean0.slice(0, 6000) + " " + clean0.slice(-6000));
  const code2 = code || meta.code || ""; const date2 = date || (code2 ? `19${code2.slice(0, 2)}-${code2.slice(3, 5)}-${code2.slice(5, 7)}` : meta.date || "");
  return { id: code ? id : (meta.code ? meta.code : id), code: code2, title: title.slice(0, 160), date: date2, ...(meta.place ? { place: meta.place } : {}), paras: out };
}

/* Índice en memoria para buscar rápido en todos los mensajes */
type Idx = { id: string; code: string; title: string; place: string; tn: string; paras: { n: string; t: string; nt: string }[] };
let INDEX: Idx[] | null = null;
/* Mensajes en inglés dentro de la versión en español (colección aparte; sus ids empiezan con "en:") */
const XIDX = new Map<string, Idx[]>();
let EPOCH = 0;
export function resetIndex(col = "sermons") { if (col !== "sermons") { XIDX.delete(col); return; } INDEX = null; EPOCH++; }
export const sermonEpoch = () => EPOCH;
export async function sermonsAll(db: any) { return index(db); }
async function index(db: any, col = "sermons"): Promise<Idx[]> {
  if (col === "sermons" ? INDEX : XIDX.get(col)) return (col === "sermons" ? INDEX : XIDX.get(col))!;
  const rows = await db`SELECT id, data FROM docs WHERE col = ${col}`; const pre = col === "sermons" ? "" : "en:";
  const L: Idx[] = rows.map((r: any) => { const d = typeof r.data === "string" ? JSON.parse(r.data) : r.data;
    return { id: pre + r.id, code: d.code || "", title: d.title || "", place: d.place || "", tn: norm(`${d.code} ${d.title} ${d.place || ""}`), paras: (d.paras || []).map((p: any) => ({ n: p.n, t: p.t, nt: norm(p.t) })) }; });
  L.sort((a, b) => a.code.localeCompare(b.code) || a.title.localeCompare(b.title, "es"));
  if (col === "sermons") INDEX = L; else XIDX.set(col, L);
  return L;
}
export async function sermonList(db: any) { return (await index(db)).map(s => ({ id: s.id, code: s.code, title: s.title, place: s.place, n: s.paras.length })); }
export async function sermonSearch(db: any, q: string, col = "sermons") {
  const all0 = norm(q).split(/[^a-z0-9ñ-]+/).filter(t => t.length > 1); if (!all0.length) return { titles: [], paras: [] };
  /* Las palabras cortas (de, la, el…) no se exigen sueltas, pero sí cuentan para la frase exacta */
  const long = all0.filter(t => t.length > 2); const toks = long.length ? long : all0;
  const all = await index(db, col); const phrase = all0.join(" ");
  const titles = all.filter(s => toks.every(t => s.tn.includes(t))).slice(0, 30).map(s => ({ id: s.id, code: s.code, title: s.title, place: s.place, n: s.paras.length }));
  const paras: any[] = [];
  for (const s of all) for (const p of s.paras) {
    if (!toks.every(t => p.nt.includes(t))) continue;
    const exact = p.nt.includes(phrase);
    /* Fragmento con la palabra buscada cerca del inicio (empieza en una palabra completa) */
    let i = Math.max(0, p.nt.indexOf(exact ? phrase : toks[0]) - 90); if (i > 0) { const sp = p.t.indexOf(" ", i); if (sp > 0 && sp - i < 20) i = sp + 1; }
    const L = 380; paras.push({ id: s.id, code: s.code, title: s.title, n: p.n, exact, snip: (i > 0 ? "…" : "") + p.t.slice(i, i + L) + (p.t.length > i + L ? "…" : "") });
    if (paras.length >= 400) break;
  }
  paras.sort((a, b) => (b.exact ? 1 : 0) - (a.exact ? 1 : 0));
  return { titles, paras: paras.slice(0, 80), more: paras.length > 80 };
}

/* ---------- Búsqueda profunda: encuentra un pasaje aunque solo se recuerde a medias ----------
   1) Búsqueda propia: palabras parecidas (faltas de ortografía, plural/singular), cerca unas de otras, sin exigir la frase exacta.
   2) Con internet, la IA sugiere otras formas de decirlo y ELIGE entre los párrafos encontrados. Nunca escribe texto: se muestra solo el Mensaje. */
const EN_STOP = new Set("the and that this with was were are you your they them their there then than what when where which who will would have has had not but for from into out about just like said say one all its his her him she our ours over very been being some such can could".split(" "));
export function sermonWarm(db: any) { setTimeout(() => { vocab(db).catch(() => {}); }, 20000); }
let VOCAB: { epoch: number; df: Map<string, number>; words: string[]; N: number } | null = null;
const wordsOf = (nt: string) => nt.split(/[^a-z0-9ñ]+/).filter(Boolean);
const stem = (w: string) => { let x = w; for (const suf of ["amente", "aciones", "acion", "mente", "ciones", "cion", "ando", "iendo", "aron", "ieron", "ados", "idas", "idos", "adas", "ado", "ido", "ada", "ida", "es", "s"]) if (x.length - suf.length >= 4 && x.endsWith(suf)) { x = x.slice(0, -suf.length); break; } return x.length > 7 ? x.slice(0, 7) : x; };
async function vocab(db: any) {
  if (VOCAB && VOCAB.epoch === EPOCH) return VOCAB; const all = await index(db); const df = new Map<string, number>(); let N = 0;
  for (const s of all) for (const p of s.paras) { N++; const seen = new Set<string>(); for (const w of wordsOf(p.nt)) if (w.length >= 3) seen.add(w); for (const w of seen) df.set(w, (df.get(w) || 0) + 1); }
  VOCAB = { epoch: EPOCH, df, words: [...df.keys()], N }; return VOCAB;
}
/* Cómo suena (para faltas típicas: b/v, c/s/z, ll/y, h muda, g/j, qu/k) */
const phon = (w: string) => EN ? w : w.replace(/^h/, "").replace(/([^c])h/g, "$1").replace(/v/g, "b").replace(/ll/g, "y").replace(/qu/g, "k").replace(/c([ei])/g, "s$1").replace(/c/g, "k").replace(/z/g, "s").replace(/g([ei])/g, "j$1").replace(/x/g, "ks").replace(/(.)\1+/g, "$1");
function lev(a: string, b: string, max: number) { if (Math.abs(a.length - b.length) > max) return max + 1; const prev = new Array(b.length + 1).fill(0).map((_, i) => i);
  for (let i = 1; i <= a.length; i++) { let cur = [i], best = i; for (let j = 1; j <= b.length; j++) { const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); cur.push(v); if (v < best) best = v; } if (best > max) return max + 1; for (let j = 0; j <= b.length; j++) prev[j] = cur[j]; }
  return prev[b.length]; }
/* Cada palabra recordada se convierte en un grupo de formas que valen: la misma raíz y las parecidas (hasta 1–2 letras distintas) */
async function groupsFor(db: any, q: string, weight = 1) {
  const V = await vocab(db); const toks = [...new Set(wordsOf(norm(q)).filter(w => w.length >= 3 && !STOP.has(w) && !(EN && EN_STOP.has(w))))].slice(0, 14); const out: { w: string; forms: Set<string>; idf: number; wt: number }[] = [];
  for (const t of toks) { const st = stem(t), max = t.length >= 8 ? 2 : t.length >= 4 ? 1 : 0; const forms = new Set<string>();
    const pt = phon(t); for (const w of V.words) { const pw = phon(w); if (pw[0] !== pt[0] && max < 2) continue; if (w === t || pw === pt || (st.length >= 4 && w.startsWith(st) && w.length - st.length <= 5) || (max && lev(pt, pw, max) <= max)) forms.add(w); if (forms.size > 60) break; }
    if (!forms.size) continue; let df = 0; for (const f of forms) df = Math.max(df, V.df.get(f) || 0);
    out.push({ w: t, forms, idf: Math.log(1 + V.N / (1 + df)), wt: weight }); }
  return out; }
export async function sermonDeepLocal(db: any, q: string, extra: string[] = []) {
  const G = await groupsFor(db, q); const X = (await Promise.all(extra.slice(0, 12).map(e => groupsFor(db, e, 0.5)))).flat().filter(g => !G.some(h => h.w === g.w));
  if (!G.length) return { groups: [], hits: [] as any[] };
  const all = await index(db); const tot = G.reduce((a, g) => a + g.idf, 0); const hits: any[] = [];
  const PF = G.map(g => [...new Set([...g.forms].map(f => f.slice(0, Math.min(5, f.length))))]);
  for (const s of all) { const P = s.paras;
    for (let i = 0; i < P.length; i++) { const nt = P[i].nt; let pre = 0; for (let gi = 0; gi < G.length; gi++) { for (const f of PF[gi]) if (nt.includes(f)) { pre += G[gi].idf; break; } } if (pre / tot < 0.5) continue;
      const W = wordsOf(nt); const pos = new Map<number, number[]>(); let got = 0;
      G.forEach((g, gi) => { const ps: number[] = []; W.forEach((w, k) => { if (g.forms.has(w)) ps.push(k); }); if (ps.length) { pos.set(gi, ps); got += g.idf; } });
      if (got / tot < 0.5 || pos.size < Math.min(2, G.length)) continue;
      /* ¿Están cerca? la ventana más chica que junta una palabra de cada grupo encontrado */
      const ev: [number, number][] = []; for (const [gi, ps] of pos) for (const k of ps) ev.push([k, gi]); ev.sort((a, b) => a[0] - b[0]);
      let win = 1e9; const cnt = new Map<number, number>(); let l = 0; for (let r = 0; r < ev.length; r++) { cnt.set(ev[r][1], (cnt.get(ev[r][1]) || 0) + 1); while (cnt.size === pos.size) { win = Math.min(win, ev[r][0] - ev[l][0] + 1); const c = cnt.get(ev[l][1])! - 1; if (c) cnt.set(ev[l][1], c); else cnt.delete(ev[l][1]); l++; } }
      let xs = 0; for (const g of X) if (W.some(w => g.forms.has(w))) xs += 0.15;
      const exact = G.every(g => W.includes(g.w)); const prox = pos.size > 1 ? Math.max(0, 1 - (win - pos.size) / 40) : 0;
      const score = got / tot + 0.35 * prox + (exact ? 0.1 : 0) + Math.min(0.3, xs);
      hits.push({ id: s.id, code: s.code, title: s.title, place: s.place, n: P[i].n, i, score: Math.round(score * 1000) / 1000, t: P[i].t, firstPos: Math.min(...[...pos.values()].map(a => a[0])) }); } }
  hits.sort((a, b) => b.score - a.score);
  return { groups: G.map(g => ({ w: g.w, forms: [...g.forms].slice(0, 12) })), hits: hits.slice(0, 120) };
}
const snipAt = (t: string, k: number, L = 560) => { let i = 0; if (k > 25) { const re = /[\p{L}\p{N}]+/gu; let m, c = 0; while ((m = re.exec(t))) { if (c++ === Math.max(0, k - 18)) { i = m.index; break; } } }
  return (i > 0 ? "…" : "") + t.slice(i, i + L) + (t.length > i + L ? "…" : ""); };
const DEEP_IP = new Map<string, number[]>();
export async function sermonDeep(db: any, q: string, opts: { ai: (sys: string, user: string, max?: number) => Promise<any>; ip: string; en?: boolean }) {
  q = String(q || "").trim().slice(0, 300); if (q.length < 3) return { ia: false, picks: [], others: [] };
  const now = Date.now(); const arr = (DEEP_IP.get(opts.ip) || []).filter(t => now - t < 3600_000); const canAI = arr.length < 30; if (canAI) { arr.push(now); DEEP_IP.set(opts.ip, arr); }
  let extra: string[] = []; let ia = false;
  if (canAI) { const x = await opts.ai(opts.en
      ? "Someone half-remembers a phrase from a sermon by William Branham. Give up to 10 short alternatives (1–4 words each) with synonyms or other ways it could be worded in the sermon text. Reply only JSON: {\"variantes\":[...]}"
      : "Una persona recuerda a medias una frase de un sermón del hermano William Branham (traducido al español). Da hasta 10 variantes cortas (de 1 a 4 palabras) con sinónimos u otras formas en que podría estar escrito en la traducción (por ejemplo, otro tiempo verbal, singular o plural, una palabra parecida). Responde solo JSON: {\"variantes\":[...]}", q, 400).catch(() => null);
    if (Array.isArray(x?.variantes)) extra = x.variantes.map((v: any) => String(v).slice(0, 60)).filter(Boolean).slice(0, 10); }
  const L = await sermonDeepLocal(db, q, extra); let hits = L.hits; let picks: any[] = [];
  if (canAI && hits.length) { const top = hits.slice(0, 30);
    const list = top.map((h, i) => `[${i + 1}] (${h.code} ¶${h.n}) ${snipAt(h.t, h.firstPos, 700)}`).join("\n\n");
    const x = await opts.ai(opts.en
        ? "You receive what a person remembers from a sermon and a numbered list of real paragraphs. Pick ONLY the paragraphs that truly correspond to what the person remembers (same idea or wording), best first. If none corresponds, return an empty list. Never write any other text. Reply only JSON: {\"elegidos\":[numbers]}"
        : "Recibes lo que una persona recuerda de un sermón y una lista numerada de párrafos reales del Mensaje. Elige SOLO los párrafos que de verdad corresponden a lo que la persona recuerda (la misma idea o las mismas palabras), del más parecido al menos. Si ninguno corresponde, devuelve una lista vacía. No escribas ningún otro texto. Responde solo JSON: {\"elegidos\":[números]}",
      `Lo que recuerda: «${q}»\n\nPárrafos:\n${list}`, 300).catch(() => null);
    if (Array.isArray(x?.elegidos)) { ia = true; const seen = new Set<number>(); for (const n of x.elegidos) { const k = Number(n) - 1; if (k >= 0 && k < top.length && !seen.has(k)) { seen.add(k); picks.push(top[k]); } if (picks.length >= 10) break; }
      hits = hits.filter(h => !picks.includes(h)); } }
  const out = (h: any) => ({ id: h.id, code: h.code, title: h.title, place: h.place, n: h.n, snip: snipAt(h.t, h.firstPos) });
  return { ia, variantes: extra, palabras: L.groups.map(g => g.w), picks: picks.map(out), others: hits.slice(0, ia ? 20 : 30).map(out) };
}
/* ---------- Ubicar una cita por lo que dice el texto (aunque el número de párrafo o la traducción no coincidan) ---------- */
const STOP = new Set("que los las del por para con una uno unos unas como pero mas este esta estos estas ese esa eso esto ellos ellas ustedes usted nosotros ser fue era son estan esta estaba han hay muy sus cuando donde porque entonces ahora todo toda todos todas solo tambien sino aqui alli asi bien ver ven verdad dijo dice decir".split(" "));
const stemsOf = (t: string) => { const out: string[] = []; for (const w of norm(t).split(/[^a-z0-9ñ]+/)) { if (w.length < 3 || STOP.has(w)) continue; out.push(w.length > 6 ? w.slice(0, 6) : w); } return out; };
export async function sermonMatch(db: any, text: string, code = "") {
  const A = [...new Set(stemsOf(text))].slice(0, 90); if (A.length < 4) return { hits: [] };
  const all = await index(db); const cu = String(code || "").toUpperCase().slice(0, 7);
  /* palabras "raras" (las más largas) para descartar rápido los párrafos que no tienen nada que ver */
  const keys = [...A].sort((a, b) => b.length - a.length).slice(0, 6);
  const score = (nt: string) => { let k = 0; for (const w of A) if (nt.includes(w)) k++; return k / A.length; };
  const hits: any[] = [];
  const scan = (list: typeof all, minKeys: number) => {
    for (const s of list) { const P = s.paras;
      for (let i = 0; i < P.length; i++) { const nt = P[i].nt; let kk = 0; for (const w of keys) if (nt.includes(w)) kk++;
        const nt2 = i + 1 < P.length ? nt + " " + P[i + 1].nt : nt; let kk2 = kk; if (kk < minKeys && i + 1 < P.length) { kk2 = 0; for (const w of keys) if (nt2.includes(w)) kk2++; }
        if (Math.max(kk, kk2) < minKeys) continue;
        const sc1 = score(nt), sc2 = i + 1 < P.length ? score(nt2) : 0; const scN = i + 1 < P.length ? score(P[i + 1].nt) : 0; const two = sc2 > Math.max(sc1, scN) + 0.12 && sc1 >= 0.2;
        hits.push({ id: s.id, code: s.code, title: s.title, place: s.place, i, n: P[i].n, span: two ? 2 : 1, score: Math.round((two ? sc2 : sc1) * 1000) / 1000 + (cu && s.code.toUpperCase().startsWith(cu) ? 0.15 : 0) }); } } };
  if (cu) scan(all.filter(s => s.code.toUpperCase().startsWith(cu)), 1);
  hits.sort((a, b) => b.score - a.score);
  if (!hits.length || hits[0].score < 0.5) { scan(all.filter(s => !cu || !s.code.toUpperCase().startsWith(cu)), Math.min(3, keys.length)); hits.sort((a, b) => b.score - a.score); }
  const seen = new Set<string>(); const out = hits.filter(h => { const k = h.id + "#" + h.i; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 5);
  return { hits: out.filter(h => h.score >= 0.4) };
}

/* ---------- Catálogo público de mensajes (código → título y ciudad) ---------- */
type Meta = { title: string; place: string };
let CAT: { at: number; map: Map<string, Meta> } | null = null;
const fixCase = (t: string) => String(t || "").replace(/\s+/g, " ").trim();
async function catalog(): Promise<Map<string, Meta>> {
  if (EN) return new Map(); /* versión en inglés: los títulos y lugares vienen con los mensajes */
  if (CAT && Date.now() - CAT.at < 24 * 3600_000) return CAT.map;
  const r = await fetch("https://tabernaculozoe.org/dove/controller/list_by_date.php", { method: "POST", headers: { "user-agent": "Mozilla/5.0", "content-type": "application/x-www-form-urlencoded", "x-requested-with": "XMLHttpRequest" }, body: "" });
  const d: any = await r.json(); const map = new Map<string, Meta>();
  for (const x of d?.resultado ?? []) { const code = String(x.Date || "").trim().toUpperCase(); if (!/^\d{2}-\d{4}/.test(code) || code.startsWith("00-")) continue;
    const m = { title: fixCase(x.Title), place: fixCase(x.Lugar).replace(/^-$/, "") }; if (!map.has(code)) map.set(code, m); }
  CAT = { at: Date.now(), map }; return map;
}
/* Buscar en el catálogo por el título (para los Mensajes que se subieron sin código) */
const tkey = (t: string) => norm(String(t || "")).replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();
export async function metaByTitle(title: string): Promise<(Meta & { code: string }) | null> {
  const k = tkey(title); if (k.length < 4) return null; const map = await catalog();
  const hits: string[] = []; for (const [c, m] of map) if (tkey(m.title) === k) hits.push(c);
  if (hits.length === 1) return { code: hits[0], ...map.get(hits[0])! };
  if (hits.length > 1) return null; /* el mismo título en varias fechas: no adivino */
  const A = new Set(k.split(" ").filter(w => w.length > 2)); let best: string | null = null, bs = 0, second = 0;
  for (const [c, m] of map) { const B = new Set(tkey(m.title).split(" ").filter(w => w.length > 2)); if (!B.size) continue; let n = 0; for (const w of A) if (B.has(w)) n++; const sc = n / Math.max(A.size, B.size); if (sc > bs) { second = bs; bs = sc; best = c; } else if (sc > second) second = sc; }
  return best && bs >= 0.85 && bs - second > 0.1 ? { code: best, ...map.get(best)! } : null;
}
export async function metaFor(code: string): Promise<Meta | null> {
  if (!code) return null; const map = await catalog(); const c = code.toUpperCase();
  if (map.has(c)) return map.get(c)!;
  const base = c.slice(0, 7); const alts = [...map.keys()].filter(k => k.startsWith(base));
  if (alts.length === 1) return map.get(alts[0])!;
  const suf = c.slice(7); const swap: Record<string, string> = { A: "E", E: "A", M: "M", B: "B" };
  if (suf && alts.includes(base + (swap[suf] || ""))) return null;
  return null;
}
/* Nombre que no es un título: empieza en minúscula, es parte de una frase, o está vacío */
export function badTitle(t: string, code: string) {
  const s = String(t || "").trim(); if (!s || s === code || !/[a-záéíóúñ]{3}/i.test(s)) return true;
  if (/^[a-záéíóúñ]/.test(s)) return true; if (s.split(/\s+/).length > 12) return true;
  if (/^(muy|y|que|estaba|bueno|gracias|amén|amen|hermano|hermanos|buenas|buenos)\b/i.test(s)) return true;
  return /[,;]\s*\w+\s*$/.test(s) && s.split(/\s+/).length > 7;
}
export async function syncSermonMeta(db: any) {
  const map = await catalog(); const rows = await db`SELECT id, data FROM docs WHERE col = 'sermons'`; let places = 0, titles = 0, missing: string[] = [];
  for (const r of rows) { const d = typeof r.data === "string" ? JSON.parse(r.data) : r.data; let ch = false;
    if (!d.code) { const t = await metaByTitle(d.title); if (!t) continue; d.code = t.code; ch = true; }
    if (!d.date && /^\d{2}-\d{4}/.test(d.code)) { d.date = `19${d.code.slice(0, 2)}-${d.code.slice(3, 5)}-${d.code.slice(5, 7)}`; ch = true; }
    const m = await metaFor(d.code); if (!m) { missing.push(d.code); if (ch) await db`UPDATE docs SET data = ${JSON.stringify(d)}::jsonb, updated_at = ${Date.now()} WHERE col = 'sermons' AND id = ${r.id}`; continue; }
    if (m.place && d.place !== m.place) { d.place = m.place; places++; ch = true; }
    if (m.title && !d.editedBy && badTitle(d.title, d.code)) { d.titleOld = d.title; d.title = m.title; titles++; ch = true; }
    if (ch) await db`UPDATE docs SET data = ${JSON.stringify(d)}::jsonb, updated_at = ${Date.now()} WHERE col = 'sermons' AND id = ${r.id}`; }
  resetIndex(); return { catalog: map.size, sermons: rows.length, places, titles, missing: missing.slice(0, 20), missingCount: missing.length };
}
