/* Versión en inglés: los 1.206 sermones (The Spoken Word, ediciones de Voice of God Recordings) se bajan una sola vez
   del conjunto abierto «bro-william-branham-sermon-library» (CC BY-NC 4.0, github.com/philipatosam). */
import { readFileSync } from "node:fs";
const REPO = "https://raw.githubusercontent.com/philipatosam/bro-william-branham-sermon-library/ea2da9673e9418798bcce80e4fa1420045ebdba5/output/";
export const EN_SOURCE = "Voice of God Recordings · bro-william-branham-sermon-library (CC BY-NC 4.0)";
const MONTHS: Record<string, string> = { january: "01", february: "02", march: "03", april: "04", may: "05", june: "06", july: "07", august: "08", september: "09", october: "10", november: "11", december: "12" };
export function toDoc(j: any, file: string) {
  const code = String(j.id || file.split(" ")[0]).trim().toUpperCase();
  const m = /^(\d{2})-(\d{2})(\d{2})/.exec(code);
  let date = m ? `19${m[1]}-${m[2]}-${m[3]}` : "";
  const md = /([A-Za-z]+)\s+(\d{1,2})\w*,\s*(\d{4})/.exec(String(j.meta?.date || ""));
  if (md && MONTHS[md[1].toLowerCase()]) date = `${md[3]}-${MONTHS[md[1].toLowerCase()]}-${md[2].padStart(2, "0")}`;
  const paras = (j.paragraphs || []).map((p: any, i: number) => ({ n: String(p.number ?? i + 1), t: String(p.text || "").replace(/\s+/g, " ").trim() })).filter((p: any) => p.t);
  const place = [j.meta?.location].filter(Boolean).join("");
  return { code, title: String(j.title || "").trim(), date, ...(place ? { place } : {}), paras, by: "VGR", file, source: EN_SOURCE, at: Date.now() };
}
export async function seedEnglishSermons(db: any, indexPath: string | URL, onDone: () => void) {
  const have = Number((await db`SELECT count(*) AS n FROM docs WHERE col = 'sermons'`)[0].n);
  const files: string[] = JSON.parse(readFileSync(indexPath, "utf8"));
  if (have >= files.length) return;
  const exist = new Set((await db`SELECT id FROM docs WHERE col = 'sermons'`).map((r: any) => r.id));
  const todo = files.filter(f => !exist.has(f.split(" ")[0].toUpperCase()));
  console.log(`Sermons (EN): downloading ${todo.length} of ${files.length}…`);
  let ok = 0, bad = 0, i = 0;
  const worker = async () => { while (i < todo.length) { const f = todo[i++];
    try { const r = await fetch(REPO + encodeURIComponent(f), { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(String(r.status));
      const d = toDoc(await r.json(), f); if (d.paras.length < 1) throw new Error("empty");
      await db`INSERT INTO docs (col, id, data, updated_at) VALUES ('sermons', ${d.code}, ${JSON.stringify(d)}::jsonb, ${Date.now()}) ON CONFLICT (col, id) DO NOTHING`; ok++;
    } catch (e: any) { bad++; if (bad < 10) console.error("Sermon", f, e?.message || e); } } };
  await Promise.all(Array.from({ length: 6 }, worker));
  console.log(`Sermons (EN): ${ok} saved, ${bad} failed`); onDone();
}
