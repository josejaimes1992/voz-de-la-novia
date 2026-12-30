/* Búsqueda profunda en la Biblia: encuentra el versículo aunque se recuerde a medias, con faltas de ortografía
   o con otras palabras. 1) Búsqueda propia (palabras parecidas, misma raíz, cómo suenan). 2) Con internet, la IA
   sugiere citas probables y otras formas de decirlo, y luego ELIGE entre versículos reales. Nunca escribe texto:
   el cliente muestra el versículo de su propia Biblia. */
type Bible = { books: [string, string, string, string[][]][] };
type Idx = { V: { b: number; c: number; v: number; t: string; w: string[] }[]; df: Map<string, number>; words: string[]; books: { n: string; a: string }[] };
const IDX = new Map<string, Idx>();
const norm = (s: string) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const wordsOf = (s: string) => norm(s).split(/[^a-z0-9ñ]+/).filter(Boolean);
const STOP_ES = new Set("que los las del por para con una uno unos unas como pero mas este esta estos estas ese esa eso esto ellos ellas ser fue era son han hay muy sus cuando donde porque entonces todo toda todos todas solo sino aqui asi dijo dice les nos mis tus".split(" "));
const STOP_EN = new Set("the and that this with was were are you your they them their there then than what when where which who will would have has had not but for from into out unto shall thou thee thy hath".split(" "));
const stem = (w: string) => { let x = w; for (const suf of ["amente", "aciones", "acion", "mente", "ciones", "cion", "ando", "iendo", "aron", "ieron", "ados", "idas", "idos", "adas", "ado", "ido", "ada", "ida", "es", "s"]) if (x.length - suf.length >= 4 && x.endsWith(suf)) { x = x.slice(0, -suf.length); break; } return x.length > 7 ? x.slice(0, 7) : x; };
const phon = (w: string, en: boolean) => en ? w : w.replace(/^h/, "").replace(/([^c])h/g, "$1").replace(/v/g, "b").replace(/ll/g, "y").replace(/qu/g, "k").replace(/c([ei])/g, "s$1").replace(/c/g, "k").replace(/z/g, "s").replace(/g([ei])/g, "j$1").replace(/x/g, "ks").replace(/(.)\1+/g, "$1");
function lev(a: string, b: string, max: number) { if (Math.abs(a.length - b.length) > max) return max + 1; const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; let best = i; for (let j = 1; j <= b.length; j++) { const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); cur.push(v); if (v < best) best = v; } if (best > max) return max + 1; for (let j = 0; j <= b.length; j++) prev[j] = cur[j]; }
  return prev[b.length]; }
function index(id: string, B: Bible): Idx {
  const k = id; const hit = IDX.get(k); if (hit) return hit;
  const V: Idx["V"] = []; const df = new Map<string, number>();
  B.books.forEach((bk, b) => bk[3].forEach((ch, c) => ch.forEach((t, v) => { const w = wordsOf(t); V.push({ b, c, v, t, w }); for (const x of new Set(w)) if (x.length >= 3) df.set(x, (df.get(x) || 0) + 1); })));
  const out = { V, df, words: [...df.keys()], books: B.books.map(bk => ({ n: norm(bk[1]).replace(/\s+/g, ""), a: norm(bk[2]).replace(/\s+/g, "") })) }; IDX.set(k, out); return out;
}
function groups(I: Idx, q: string, en: boolean, wt = 1) {
  const stop = en ? STOP_EN : STOP_ES; const toks = [...new Set(wordsOf(q).filter(w => w.length >= 3 && !stop.has(w)))].slice(0, 14); const N = I.V.length;
  const out: { w: string; forms: Set<string>; idf: number; wt: number }[] = [];
  for (const t of toks) { const st = stem(t), max = t.length >= 8 ? 2 : t.length >= 4 ? 1 : 0, pt = phon(t, en); const forms = new Set<string>();
    for (const w of I.words) { const pw = phon(w, en); if (pw[0] !== pt[0] && max < 2) continue; if (w === t || pw === pt || (st.length >= 4 && w.startsWith(st) && w.length - st.length <= 5) || (max && lev(pt, pw, max) <= max)) forms.add(w); if (forms.size > 60) break; }
    if (!forms.size) continue; let d = 0; for (const f of forms) d = Math.max(d, I.df.get(f) || 0); out.push({ w: t, forms, idf: Math.log(1 + N / (1 + d)), wt }); }
  return out;
}
function local(I: Idx, q: string, en: boolean, extra: string[]) {
  const G = groups(I, q, en); const X = extra.slice(0, 12).flatMap(e => groups(I, e, en, 0.5)).filter(g => !G.some(h => h.w === g.w));
  if (!G.length) return { G, hits: [] as any[] };
  const tot = G.reduce((a, g) => a + g.idf, 0); const hits: any[] = [];
  for (let k = 0; k < I.V.length; k++) { const x = I.V[k]; const pos = new Map<number, number[]>(); let got = 0;
    G.forEach((g, gi) => { const ps: number[] = []; x.w.forEach((w, j) => { if (g.forms.has(w)) ps.push(j); }); if (ps.length) { pos.set(gi, ps); got += g.idf; } });
    if (got / tot < 0.45 || pos.size < Math.min(2, G.length)) continue;
    const ev: [number, number][] = []; for (const [gi, ps] of pos) for (const j of ps) ev.push([j, gi]); ev.sort((a, b) => a[0] - b[0]);
    let win = 1e9; const cnt = new Map<number, number>(); let l = 0; for (let r = 0; r < ev.length; r++) { cnt.set(ev[r][1], (cnt.get(ev[r][1]) || 0) + 1); while (cnt.size === pos.size) { win = Math.min(win, ev[r][0] - ev[l][0] + 1); const c = cnt.get(ev[l][1])! - 1; if (c) cnt.set(ev[l][1], c); else cnt.delete(ev[l][1]); l++; } }
    let xs = 0; for (const g of X) if (x.w.some(w => g.forms.has(w))) xs += 0.12;
    const exact = G.every(g => x.w.includes(g.w)); const prox = pos.size > 1 ? Math.max(0, 1 - (win - pos.size) / 25) : 0;
    hits.push({ k, score: got / tot + 0.3 * prox + (exact ? 0.1 : 0) + Math.min(0.3, xs) }); }
  hits.sort((a, b) => b.score - a.score); return { G, hits: hits.slice(0, 120) };
}
/* "Juan 3:16", "1 Corintios 13:4", "Sal 23:1" → índice del versículo */
function parseRef(I: Idx, s: string): number[] {
  const m = norm(s).trim().match(/^([123])?\s*([a-zñ]+(?:\s+de\s+[a-zñ]+)?)\.?\s*(\d+)\s*[:.,]\s*(\d+)(?:\s*-\s*(\d+))?/); if (!m) return [];
  const key = (m[1] || "") + m[2].replace(/\s+/g, ""); let bi = I.books.findIndex(b => b.n === key || b.a === key); if (bi < 0) bi = I.books.findIndex(b => b.n.startsWith(key) || (key.length >= 3 && key.startsWith(b.n)));
  if (bi < 0) return []; const c = +m[3] - 1, v1 = +m[4] - 1, v2 = m[5] ? Math.min(+m[5] - 1, v1 + 3) : v1; const out: number[] = [];
  for (let v = v1; v <= v2; v++) { const k = I.V.findIndex(x => x.b === bi && x.c === c && x.v === v); if (k >= 0) out.push(k); } return out;
}
const LIM = new Map<string, number[]>();
export async function bibleDeep(id: string, B: Bible | null, q: string, opts: { ai: (sys: string, user: string, max?: number) => Promise<any>; ip: string; en?: boolean }) {
  q = String(q || "").trim().slice(0, 300); if (!B || q.length < 3) return { ia: false, picks: [], others: [], palabras: [] };
  const en = !!opts.en; const I = index(id, B);
  const now = Date.now(); const arr = (LIM.get(opts.ip) || []).filter(t => now - t < 3600_000); const canAI = arr.length < 40; if (canAI) { arr.push(now); LIM.set(opts.ip, arr); }
  let extra: string[] = [], refs: number[] = [], ia = false;
  if (canAI) { const x = await opts.ai(en
      ? "Someone half-remembers a Bible verse (King James Version). It may have spelling mistakes or be worded differently. Give up to 6 likely references (\"Book chapter:verse\") and up to 10 short alternatives (1-4 words) with the words the KJV would use. Reply only JSON: {\"citas\":[...],\"variantes\":[...]}"
      : "Una persona recuerda a medias un versículo de la Biblia (Reina-Valera). Puede tener faltas de ortografía o decirlo con otras palabras. Da hasta 6 citas probables (\"Libro capítulo:versículo\", con el nombre del libro en español) y hasta 10 variantes cortas (de 1 a 4 palabras) con las palabras que usaría la Reina-Valera. Responde solo JSON: {\"citas\":[...],\"variantes\":[...]}", q, 400).catch(() => null);
    if (Array.isArray(x?.variantes)) extra = x.variantes.map((v: any) => String(v).slice(0, 60)).filter(Boolean).slice(0, 10);
    if (Array.isArray(x?.citas)) for (const c of x.citas.slice(0, 6)) for (const k of parseRef(I, String(c))) if (!refs.includes(k)) refs.push(k); }
  const L = local(I, q, en, extra); const score = new Map<number, number>(L.hits.map(h => [h.k, h.score]));
  /* las citas que propone la IA entran como candidatas (su texto es el real de la Biblia) */
  let cand = [...L.hits.map(h => h.k), ...refs.filter(k => !score.has(k))];
  let picks: number[] = [];
  if (canAI && cand.length) { const top = [...new Set([...L.hits.slice(0, 24).map(h => h.k), ...refs])].slice(0, 32);
    const list = top.map((k, i) => { const x = I.V[k]; return `[${i + 1}] ${B.books[x.b][1]} ${x.c + 1}:${x.v + 1} — ${x.t}`; }).join("\n");
    const y = await opts.ai(en
        ? "You receive what a person remembers of a Bible verse and a numbered list of real verses. Pick ONLY the verses that truly correspond to what the person remembers (same idea or words, even if misspelled or paraphrased), best first. If none corresponds, return an empty list. Reply only JSON: {\"elegidos\":[numbers]}"
        : "Recibes lo que una persona recuerda de un versículo de la Biblia y una lista numerada de versículos reales. Elige SOLO los que de verdad corresponden a lo que recuerda (la misma idea o las mismas palabras, aunque lo haya escrito con faltas o con otras palabras), del más parecido al menos. Si ninguno corresponde, devuelve una lista vacía. Responde solo JSON: {\"elegidos\":[números]}",
      `Lo que recuerda: «${q}»\n\nVersículos:\n${list}`, 300).catch(() => null);
    if (Array.isArray(y?.elegidos)) { ia = true; for (const n of y.elegidos) { const k = top[Number(n) - 1]; if (k != null && !picks.includes(k)) picks.push(k); if (picks.length >= 8) break; } } }
  if (!ia) cand = L.hits.map(h => h.k);   // sin IA, las citas sin respaldo propio no se muestran
  const ref = (k: number) => { const x = I.V[k]; return { b: x.b, c: x.c, v: x.v }; };
  return { ia, palabras: L.G.map(g => g.w), picks: picks.map(ref), others: cand.filter(k => !picks.includes(k)).slice(0, ia ? 15 : 30).map(ref) };
}
