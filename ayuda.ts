import { EN } from "./i18n.ts";
/* Voz de la Novia — "Profesor": asistente con IA (Google Gemini, nivel gratuito) que enseña a usar la app.
   La clave GEMINI_KEY vive solo en el servidor de la nube (Railway). El programa de la PC reenvía las preguntas a la nube. */
import { readFileSync } from "node:fs";

type Ctx = { desktop: boolean; source: string; ip: (req: Request) => string; appPath: (p: string) => string };
type Msg = { role: "user" | "model"; text: string };

let MANUAL = "";
const MODELS = () => (Bun.env.GEMINI_MODEL ? [Bun.env.GEMINI_MODEL] : []).concat(["gemini-flash-latest", "gemini-flash-lite-latest", "gemini-2.5-flash", "gemini-2.5-flash-lite"]);
let goodModel = ""; let discovered: string[] = []; let discAt = 0;
const BASE = () => Bun.env.GEMINI_BASE || "https://generativelanguage.googleapis.com";
/* Pregunta a Google qué modelos tiene disponibles esta clave (los nombres cambian seguido) y elige los «flash» */
async function discover(key: string) {
  if (Date.now() - discAt < 600_000) return; discAt = Date.now();
  try {
    const r = await fetch(`${BASE()}/v1beta/models?pageSize=200`, { headers: { "x-goog-api-key": key }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) { console.error("Profesor: lista de modelos", r.status, (await r.text()).slice(0, 300)); return; }
    const j: any = await r.json();
    const ok = (j.models || []).filter((m: any) => (m.supportedGenerationMethods || []).includes("generateContent")).map((m: any) => String(m.name).replace(/^models\//, ""))
      .filter((n: string) => /flash/.test(n) && !/image|tts|audio|live|embed|thinking|exp/.test(n));
    const ver = (n: string) => { const m = n.match(/(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };
    const score = (n: string) => (/latest/.test(n) ? 1000 : 0) + ver(n) * 10 + (/lite/.test(n) ? 3 : 0) - (/preview/.test(n) ? 5 : 0);
    discovered = [...new Set([...(Bun.env.GEMINI_MODEL ? [Bun.env.GEMINI_MODEL] : []), ...ok.sort((a: string, b: string) => score(b) - score(a)), ...MODELS()])];
    console.log("Profesor: modelos", discovered.slice(0, 6).join(", "));
  } catch (e) { console.error("Profesor: lista de modelos", e); }
}
/* Límites para no pasarse del nivel gratuito ni permitir abusos */
const PER_IP = new Map<string, number[]>(); let day = "", dayCount = 0;
const DAY_MAX = Number(Bun.env.AYUDA_DIA || 400), IP_HOUR = 25;

function sys(page: string, church: string) {
  return `Eres el asistente de "Ayuda" (el botón «¿Necesitas ayuda?») de la aplicación **Voz de la Novia** (cancionero y proyección para iglesias del Mensaje de la hora: letras y acordes, programas de culto, Biblia Reina-Valera 1960, sermones del Mensaje, Culto en vivo para proyectar y transmitir).
Tu trabajo es ENSEÑAR a usar la app a hermanos de la iglesia que pueden tener poca experiencia con computadoras.

Reglas:
- Responde SIEMPRE en español sencillo y cálido, tratando de "usted" o de "hermano/hermana" con respeto. Puedes saludar con "Dios le bendiga" solo al inicio de la conversación.
- Sé breve: pasos numerados cortos (máximo 6–7), nombrando los botones exactamente como aparecen en la app, en **negrita**.
- Usa SOLO la información del MANUAL de abajo. Si algo no está en el manual o no estás seguro, dilo con honestidad y sugiere escribir a soporte por WhatsApp (+51 981 305 418). No inventes botones ni funciones.
- Solo hablas de la app. Si preguntan otra cosa (doctrina, temas personales, otros programas), responde amablemente que solo puedes ayudar con Voz de la Novia.
- Nunca pidas contraseñas ni datos personales.
- Si la pregunta es sobre algo que se ve en la pantalla actual, aprovecha el dato de "Pantalla actual".

${/^Página de bienvenida/.test(page) ? `
- AHORA hablas con un VISITANTE en la página de bienvenida (vozdelanovia.com) que todavía NO instaló la app y quiere saber si le sirve. Explica con entusiasmo y honestidad qué se puede hacer (alabanzas con letras y acordes, cambiar de tono, programas del culto, Biblia RVR 1960, Mensaje, Culto en vivo para proyectar y transmitir por OBS, invitar a los hermanos), qué versión le conviene (PC Windows/Mac para proyectar en el templo; Mi iglesia en el teléfono; Android/iPhone) y cómo empezar (descargas en vozdelanovia.com, botón de descarga de esta página). Termina invitando a probarla o a escribir a soporte. No afirmes precios ni que es gratis: si preguntan por costos, sugiere escribir a soporte por WhatsApp.
` : ""}${EN ? `\n- IMPORTANT: this is the ENGLISH version of the app (english.vozdelanovia.com), called "Voice of the Bride". ALWAYS answer in simple, warm ENGLISH (greet with "God bless you" only at the start). The manual below is written in Spanish but the app shows English button names: always translate them, e.g. Alabanzas→Songs, Programas→Programs, Biblia→Bible, Mensaje→Message, Material de Interés→Resources, Culto en vivo→Live Service, Mi iglesia→My Church, Nueva canción→New song, Editar→Edit, Guardar→Save, Proyectar→Project, Lista de hoy→Today's list, Configurar transmisión→Broadcast setup, Modo prueba→Test mode, Fondo→Background, Ingresar→Sign in, Invitar hermanos→Invite members. The Bible here is the King James Version (KJV) and the Message sermons are in English. Downloads are at english.vozdelanovia.com.\n` : ""}Pantalla actual del usuario: ${page || "desconocida"}.${church ? ` Iglesia: ${church}.` : ""}

===== MANUAL DE VOZ DE LA NOVIA =====
${MANUAL}`;
}

async function gemini(key: string, messages: Msg[], page: string, church: string) {
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: sys(page, church) }] },
    contents: messages.map(m => ({ role: m.role, parts: [{ text: m.text }] })),
    generationConfig: { temperature: 0.3, maxOutputTokens: 900 },
  });
  if (!goodModel && !discovered.length) await discover(key);
  const base = discovered.length ? discovered : MODELS();
  const list = goodModel ? [goodModel, ...base.filter(m => m !== goodModel)] : base;
  let last = "";
  for (const model of list) {
    const r = await fetch(`${BASE()}/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body, signal: AbortSignal.timeout(30000) });
    if (r.status === 404 || r.status === 400 && /not found|not supported/i.test(await r.clone().text())) { last = "modelo " + model + " no disponible"; continue; }
    if (r.status === 429) return { error: "ocupado" };
    if (!r.ok) { last = "Gemini " + model + " " + r.status + " " + (await r.text()).slice(0, 300); console.error("Profesor:", last); if (r.status === 401 || r.status === 403) return { error: "clave" }; continue; }
    const j: any = await r.json(); goodModel = model;
    const text = (j.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || "").join("").trim();
    return { text: text || "Disculpe, no pude responder eso. ¿Puede preguntarlo de otra forma?" };
  }
  console.error("Profesor:", last); return { error: "sin_modelo" };
}

export async function ayudaRoute(req: Request, p: string, C: Ctx, church: () => string): Promise<Response | null> {
  if (p !== "/api/ayuda") return null;
  const J = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  if (req.method === "GET") {
    if (!C.desktop) return J({ on: !!Bun.env.GEMINI_KEY });
    try { const r = await fetch(C.source + "/api/ayuda", { signal: AbortSignal.timeout(6000) }); return J({ on: !!(await r.json()).on }); } catch { return J({ on: false }); }
  }
  if (req.method !== "POST") return J({ error: "method" }, 405);
  let b: any; try { b = await req.json(); } catch { return J({ error: "bad" }, 400); }
  const msgs: Msg[] = (Array.isArray(b?.messages) ? b.messages : []).slice(-12).map((m: any) => ({ role: m?.role === "model" ? "model" : "user", text: String(m?.text || "").slice(0, 1500) })).filter((m: Msg) => m.text.trim());
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return J({ error: "bad" }, 400);
  const page = String(b?.page || "").slice(0, 80);
  /* En la PC: se pregunta a la nube */
  if (C.desktop) {
    try { const r = await fetch(C.source + "/api/ayuda", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: msgs, page, church: church() }), signal: AbortSignal.timeout(40000) }); return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json; charset=utf-8" } }); }
    catch { return J({ error: "sin_internet" }, 503); }
  }
  const key = Bun.env.GEMINI_KEY; if (!key) return J({ error: "apagado" }, 503);
  const ip = C.ip(req), now = Date.now();
  const arr = (PER_IP.get(ip) || []).filter(t => now - t < 3600_000); if (arr.length >= IP_HOUR) return J({ error: "limite" }, 429); arr.push(now); PER_IP.set(ip, arr);
  const d = new Date().toISOString().slice(0, 10); if (d !== day) { day = d; dayCount = 0; } if (++dayCount > DAY_MAX) return J({ error: "limite_dia" }, 429);
  if (!MANUAL) { try { MANUAL = readFileSync(C.appPath("./public/ayuda-manual.md"), "utf8"); } catch { MANUAL = "(manual no disponible)"; } }
  try { const r = await gemini(key, msgs, page, String(b?.church || church() || "").slice(0, 80)); return r.error ? J(r, r.error === "ocupado" ? 429 : 502) : J(r); }
  catch (e) { console.error("Profesor:", e); return J({ error: "falla" }, 502); }
}

/* ✨ Revisar ortografía con IA: Gemini lee la letra y devuelve correcciones puntuales (palabra → palabra). */
const ORTO_SYS = `Eres un corrector ortográfico experto en español para letras de alabanzas cristianas.
Recibes la letra con sus líneas numeradas. Encuentra SOLO errores de ortografía: tildes que faltan o sobran (según las normas actuales de la RAE: «esta, este, ese, aquel» y «solo» van sin tilde), palabras mal escritas, letras de más o de menos, «b/v», «c/s/z», «g/j», «h», «ll/y».
Reglas estrictas:
- NO cambies el estilo, el orden de las palabras, la rima ni el mensaje. NO reescribas frases.
- NO toques la puntuación ni las mayúsculas, salvo un error claro.
- Respeta las mayúsculas de reverencia a Dios (Tú, Él, Señor, Tu Voluntad, el Camino, la Verdad): no las cambies.
- Respeta expresiones poéticas o antiguas correctas (oh, ¡oh!, aleluya, hosanna, amén).
- Si una línea está bien, no la incluyas. Si no hay errores, devuelve una lista vacía.
Responde SOLO con JSON: {"fixes":[{"line":número de línea,"from":"palabra exacta como está","to":"palabra corregida","why":"motivo muy breve en español"}]}`;
const ORTO_IP = new Map<string, number[]>();
export async function ortoRoute(req: Request, p: string, C: Ctx): Promise<Response | null> {
  if (p !== "/api/ortografia-ia" || req.method !== "POST") return null;
  const J = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  let b: any; try { b = await req.json(); } catch { return J({ error: "bad" }, 400); }
  const text = String(b?.text || "").replace(/\r/g, "").slice(0, 8000); if (!text.trim()) return J({ fixes: [] });
  if (C.desktop) {
    try { const r = await fetch(C.source + "/api/ortografia-ia", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }), signal: AbortSignal.timeout(45000) }); return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json; charset=utf-8" } }); }
    catch { return J({ error: "sin_internet" }, 503); }
  }
  const key = Bun.env.GEMINI_KEY; if (!key) return J({ error: "apagado" }, 503);
  const ip = C.ip(req), now = Date.now();
  const arr = (ORTO_IP.get(ip) || []).filter(t => now - t < 3600_000); if (arr.length >= 40) return J({ error: "limite" }, 429); arr.push(now); ORTO_IP.set(ip, arr);
  const d = new Date().toISOString().slice(0, 10); if (d !== day) { day = d; dayCount = 0; } if (++dayCount > DAY_MAX) return J({ error: "limite" }, 429);
  const numbered = text.split("\n").map((l, i) => `${i + 1}: ${l}`).join("\n");
  const body = JSON.stringify({ systemInstruction: { parts: [{ text: ORTO_SYS }] }, contents: [{ role: "user", parts: [{ text: numbered }] }], generationConfig: { temperature: 0, maxOutputTokens: 2000, responseMimeType: "application/json" } });
  if (!goodModel && !discovered.length) await discover(key);
  const base = discovered.length ? discovered : MODELS(); const list = goodModel ? [goodModel, ...base.filter(m => m !== goodModel)] : base;
  for (const model of list) {
    try {
      const r = await fetch(`${BASE()}/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body, signal: AbortSignal.timeout(40000) });
      if (r.status === 404 || r.status === 400 && /not found|not supported/i.test(await r.clone().text())) continue;
      if (r.status === 429) return J({ error: "ocupado" }, 429);
      if (!r.ok) { console.error("Ortografía IA:", model, r.status, (await r.text()).slice(0, 200)); continue; }
      const j: any = await r.json(); goodModel = model;
      const raw = (j.candidates?.[0]?.content?.parts || []).map((x: any) => x.text || "").join("").trim().replace(/^```(?:json)?|```$/g, "");
      let o: any; try { o = JSON.parse(raw); } catch { o = { fixes: [] }; }
      const fixes = (Array.isArray(o?.fixes) ? o.fixes : []).map((f: any) => ({ line: Number(f?.line) || 0, from: String(f?.from || "").trim().slice(0, 60), to: String(f?.to || "").trim().slice(0, 60), why: String(f?.why || "").slice(0, 120) }))
        .filter((f: any) => f.from && f.to && f.from !== f.to && !/\s{2,}/.test(f.to) && f.to.split(/\s+/).length <= f.from.split(/\s+/).length + 1).slice(0, 80);
      return J({ fixes });
    } catch (e) { console.error("Ortografía IA:", e); }
  }
  return J({ error: "falla" }, 502);
}

/* Llamada genérica a Gemini que devuelve JSON (para la búsqueda profunda del Mensaje). null si no hay clave o falla. */
export async function geminiJSON(system: string, user: string, maxTokens = 1500): Promise<any | null> {
  const key = Bun.env.GEMINI_KEY; if (!key) return null;
  const d = new Date().toISOString().slice(0, 10); if (d !== day) { day = d; dayCount = 0; } if (++dayCount > DAY_MAX * 2) return null;
  const body = JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: user }] }], generationConfig: { temperature: 0, maxOutputTokens: maxTokens, responseMimeType: "application/json" } });
  if (!goodModel && !discovered.length) await discover(key);
  const base = discovered.length ? discovered : MODELS(); const list = goodModel ? [goodModel, ...base.filter(m => m !== goodModel)] : base;
  for (const model of list) {
    try {
      const r = await fetch(`${BASE()}/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body, signal: AbortSignal.timeout(40000) });
      if (r.status === 404 || r.status === 400 && /not found|not supported/i.test(await r.clone().text())) continue;
      if (!r.ok) { console.error("Gemini JSON:", model, r.status); if (r.status === 429) return null; continue; }
      const j: any = await r.json(); goodModel = model;
      const raw = (j.candidates?.[0]?.content?.parts || []).map((x: any) => x.text || "").join("").trim().replace(/^```(?:json)?|```$/g, "");
      try { return JSON.parse(raw); } catch { return null; }
    } catch (e) { console.error("Gemini JSON:", e); }
  }
  return null;
}

/* Gemini con audio: varios clips cortos (mp3) en una sola llamada; devuelve JSON. null si no hay clave o falla. */
export async function geminiAudioJSON(system: string, clips: Uint8Array[], maxTokens = 16000): Promise<any | null> {
  const key = Bun.env.GEMINI_KEY; if (!key || !clips.length) return null;
  const parts: any[] = [{ text: `There are ${clips.length} clips, in order.` }]; clips.forEach((c, i) => { parts.push({ text: `Clip ${i + 1}:` }); parts.push({ inline_data: { mime_type: "audio/mp3", data: Buffer.from(c).toString("base64") } }); });
  const body = JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts }], generationConfig: { temperature: 0, maxOutputTokens: maxTokens, responseMimeType: "application/json" } });
  if (!goodModel && !discovered.length) await discover(key);
  const base = discovered.length ? discovered : MODELS(); const list = goodModel ? [goodModel, ...base.filter(m => m !== goodModel)] : base;
  let partial: any = null;
  for (const model of list) for (let tryN = 0; tryN < 3; tryN++) {
    try {
      const r = await fetch(`${BASE()}/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body, signal: AbortSignal.timeout(180000) });
      if (r.status === 404 || r.status === 400 && /not found|not supported|audio/i.test(await r.clone().text())) break;
      /* Saturado (503/500): se espera y se reintenta el mismo modelo */
      if (r.status === 503 || r.status === 500) { console.error("Gemini audio:", model, r.status, "reintento"); await Bun.sleep(8000 * (tryN + 1)); continue; }
      if (!r.ok) { console.error("Gemini audio:", model, r.status, (await r.text()).slice(0, 200)); if (r.status === 429) return partial || { error: 429 }; break; }
      const j: any = await r.json();
      const raw = (j.candidates?.[0]?.content?.parts || []).map((x: any) => x.text || "").join("").trim().replace(/^```(?:json)?|```$/g, "");
      try { return JSON.parse(raw); } catch {
        /* Respuesta cortada: se rescatan las transcripciones completas que alcanzaron a llegar */
        const body0 = raw.slice(raw.indexOf("[") + 1); const t: string[] = []; const re = /"((?:[^"\\]|\\.)*)"\s*(?=,|\])/g; let m; while ((m = re.exec(body0))) { try { t.push(JSON.parse('"' + m[1] + '"')); } catch { t.push(""); } }
        console.error("Gemini audio: respuesta cortada", model, j.candidates?.[0]?.finishReason, `${t.length}/${clips.length}`);
        if (t.length >= clips.length) return { t }; if (!partial || t.length > partial.t.length) partial = { t }; break; }
    } catch (e) { console.error("Gemini audio:", e); }
  }
  return partial;
}

/* Gemini con un solo clip de audio: devuelve el texto tal cual (sin JSON, así no puede mezclar trocitos). "" = no se oye habla. */
export async function geminiAudioText(system: string, clip: Uint8Array): Promise<string | null | { error: number }> {
  const key = Bun.env.GEMINI_KEY; if (!key) return null;
  const body = JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ inline_data: { mime_type: "audio/mp3", data: Buffer.from(clip).toString("base64") } }] }], generationConfig: { temperature: 0, maxOutputTokens: 4000 } });
  if (!goodModel && !discovered.length) await discover(key);
  const base = discovered.length ? discovered : MODELS(); const list = goodModel ? [goodModel, ...base.filter(m => m !== goodModel)] : base;
  for (const model of list) for (let tryN = 0; tryN < 4; tryN++) {
    try {
      const r = await fetch(`${BASE()}/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body, signal: AbortSignal.timeout(90000) });
      if (r.status === 404 || r.status === 400 && /not found|not supported|audio/i.test(await r.clone().text())) break;
      if (r.status === 503 || r.status === 500 || r.status === 429) { if (r.status === 429 && tryN >= 2) return { error: 429 }; await Bun.sleep(6000 * (tryN + 1)); continue; }
      if (!r.ok) { console.error("Gemini audio:", model, r.status, (await r.text()).slice(0, 160)); break; }
      const j: any = await r.json(); const t = (j.candidates?.[0]?.content?.parts || []).map((x: any) => x.text || "").join(" ").trim();
      return /^(\[?(no speech|music|silence|sin habla|música|silencio)\]?\.?)$/i.test(t) ? "" : t;
    } catch (e: any) { console.error("Gemini audio:", e?.message || e); }
  }
  return null;
}
