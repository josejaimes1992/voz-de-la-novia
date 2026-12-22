/* Versión en inglés (english.vozdelanovia.com): con APP_LANG=en, las páginas y scripts se sirven traducidos
   con el diccionario i18n-en.json (texto en español → inglés). El código es el mismo para los dos idiomas. */
import { readFileSync } from "node:fs";
export const EN = String(Bun.env.APP_LANG || "").toLowerCase() === "en";
let DICT: Map<string, string> | null = null;
let ROOT: string | URL = ".";
export function i18nInit(appPath: (p: string) => string | URL) { ROOT = appPath("./i18n-en.json"); }
function dict() {
  if (!DICT) { try { DICT = new Map(Object.entries(JSON.parse(readFileSync(ROOT, "utf8")))); } catch (e) { console.error("i18n:", e); DICT = new Map(); } }
  return DICT;
}
const SPLIT = /(\$\{|[`'"<>{}\n])/;
const CACHE = new Map<string, string>();
export function translate(src: string): string {
  const hit = CACHE.get(src); if (hit !== undefined) return hit;
  const D = dict(); const parts = src.split(SPLIT);
  for (let i = 0; i < parts.length; i += 2) {
    const seg = parts[i]; if (!seg || !/[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(seg)) continue;
    const t1 = seg.replace(/^[ \t\n]+|[ \t\n]+$/g, ""); const key = t1.replace(/^[\s:,.·—–-]+/, "").trim();
    let k = key, v = D.get(k);
    if (v === undefined) { /* «⚙️ Filtros», «Tono:», «Mensajes (12)» → se traduce el centro y se conserva lo de alrededor */
      const m = /^([^A-Za-zÁÉÍÓÚÑáéíóúñ¿¡0-9]*)(.*?)([\s:…·,.;!?)(\d]*)$/s.exec(key);
      if (m && m[2] && m[2] !== key) { const v2 = D.get(m[2]); if (v2 !== undefined) { k = m[2]; v = v2; } }
    }
    if (v === undefined || v === k) continue;
    const at = seg.indexOf(k); if (at < 0) continue;
    parts[i] = seg.slice(0, at) + v + seg.slice(at + k.length);
  }
  let out = parts.join("");
  out = out.replace(/<html lang="es"/g, '<html lang="en"');
  if (CACHE.size > 400) CACHE.clear(); CACHE.set(src, out); return out;
}
export async function i18nOut(r: Response): Promise<Response> {
  const ct = r.headers.get("content-type") || "";
  if (!/text\/html|javascript|manifest\+json/.test(ct) || r.headers.get("content-encoding")) return r;
  let body = translate(await r.text()); if (/text\/html/.test(ct)) body = body.replace(/<head>/i, '<head><script>window.VDN_LANG="en"</script><style>.shal,a[href^="https://shalom.vozdelanovia.com"],.alt span:has(a[href^="https://shalom."]){display:none!important}</style>'); const h = new Headers(r.headers); h.delete("content-length");
  return new Response(body, { status: r.status, statusText: r.statusText, headers: h });
}
