/* Voz de la Novia — Acordes al ritmo: mientras suena el audio de la alabanza, se ve el acorde que suena y el que viene
   (los saca el motor de Moises · Music.AI una sola vez por audio; el equipo puede corregir cualquier acorde) */
"use strict";
(function(){
const CHS = new Map();          // audioId -> {status, chords, key, ...}
let OPEN = null, RAF = 0, EDIT = false, POLL = 0;
const $q = s => document.querySelector(s);
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lbl = c => { if (!c) return '—'; try { return typeof fmtChord === 'function' ? fmtChord(c, 0, /b/.test(c.slice(1, 2)), !!V.latin) : c; } catch { return c; } };
const fmt = t => { t = Math.max(0, t | 0); return (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); };

function playerFor(id) { const row = $q(`.chs[data-id="${CSS.escape(id)}"]`); const a = row && row.closest('.aud-row') && row.closest('.aud-row').querySelector('audio[data-aud-player]');
  try { if (typeof rpEl !== 'undefined' && rpEl && !rpEl.paused && rpEl.src && rpEl.src.includes(id)) return rpEl; } catch {}
  return a; }
async function load(sid, id, force) { try { const r = await fetch(`/api/acordes/${encodeURIComponent(sid)}/${encodeURIComponent(id)}`, { headers: S.token ? { Authorization: 'Bearer ' + S.token } : {} }); const d = await r.json(); CHS.set(id, d); return d; } catch { const d = { status: 'error', err: 'red' }; CHS.set(id, d); return d; } }
const ERR = { no_key: 'Falta activar el motor de acordes (clave de Fadr).', bad_key: 'La clave de Fadr no es válida.', quota: 'La cuenta de Fadr no tiene saldo.', failed: 'No se pudo analizar este audio.', timeout: 'Tardó demasiado. Inténtalo otra vez.', empty: 'No se encontraron acordes en este audio.', no_audio: 'No se encontró el archivo de audio.', service: 'El servicio no respondió. Inténtalo otra vez.', red: 'Sin conexión.' };

function html(sid, id) { const d = CHS.get(id) || { status: 'loading' };
  if (d.status === 'loading') return `<p class="muted chs-msg">Cargando…</p>`;
  if (d.status === 'running') return `<div class="chs-msg"><b>⏳ Sacando los acordes del audio con IA…</b><br><small class="muted">Tarda de 1 a 3 minutos. Puedes seguir usando la app; aparecerán solos.</small></div>`;
  if (d.status !== 'done') {
    const cost = '';
    if (d.desktop) return `<p class="muted chs-msg">Los acordes de este audio aún no se han sacado. Hazlo una vez desde la web o el celular y aparecerán aquí también.</p>`;
    return `<div class="chs-msg">${d.status === 'error' && d.err ? `<p class="chs-err">⚠ ${e(ERR[d.err] || d.err)}</p>` : ''}${S.canWrite ? (d.on === false ? `<p class="muted">${e(ERR.no_key)}</p>` : `<button class="btn pri" data-chs="start" data-s="${e(sid)}" data-id="${e(id)}">🎸 Sacar los acordes de este audio${cost}</button><small class="muted" style="display:block;margin-top:6px">Lo analiza una inteligencia artificial de música (Fadr). Queda guardado para todo el equipo.</small>`) : '<p class="muted">Este audio aún no tiene acordes al ritmo.</p>'}</div>`; }
  const C = d.chords || [];
  return `<div class="chs-live" aria-live="off"><div class="chs-now"><small>Ahora</small><b id="chs-now">—</b></div><div class="chs-next"><small>Sigue</small><b id="chs-next">—</b><span id="chs-in" class="muted"></span></div></div>
    <div class="chs-strip" id="chs-strip">${C.map((c, i) => `<button class="chs-c${c.c ? '' : ' nc'}" data-chs="${EDIT ? 'edit' : 'seek'}" data-i="${i}" data-t="${c.t}" style="flex-grow:${Math.max(1, Math.round((c.e - c.t) * 2))}"><b>${e(lbl(c.c))}</b><small>${fmt(c.t)}</small></button>`).join('')}</div>
    <div class="chs-foot"><small class="muted">${d.key ? 'Tono detectado: ' + e(d.key) + ' · ' : ''}Toca un acorde para ir a ese momento.</small>${S.canWrite ? `<button class="btn sm ${EDIT ? 'pri' : 'ghost'}" data-chs="toggle-edit">${EDIT ? '✓ Listo' : '✏ Corregir acordes'}</button>` : ''}</div>
    ${S.canWrite ? (hasLyrics(sid) ? `<div class="chs-put"><button class="btn pri" data-chs="put">📝 Poner estos acordes en la letra</button><small class="muted">Escucha la voz, ubica cada palabra de la letra que ya tienes y coloca cada acorde encima de la sílaba donde suena. Antes de guardar te muestro cómo queda.</small></div>`
      : `<div class="chs-put"><small class="muted">Esta canción aún no tiene letra. Primero toca <b>«🎙 Sacar la letra del audio»</b> (arriba) y luego vuelve aquí para poner los acordes encima.</small></div>`) : ''}`;
}
/* ---- Poner los acordes del audio encima de la letra que ya existe ---- */
const nrm = w => String(w).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ]/g, '');
function lev(a, b) { if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n; let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[n]; }
const sim = (a, b) => { if (!a || !b) return 0; if (a === b) return 1; const L = Math.max(a.length, b.length); return 1 - lev(a, b) / L; };
function songOf(sid) { return S.songs.get(sid) || {}; }
function hasLyrics(sid) { const b = String(songOf(sid).body || ''); return b.replace(/\[[^\]]*\]/g, '').split('\n').some(l => !/^\s*#/.test(l) && /\p{L}{2,}/u.test(l)); }
/* palabras de la letra (sin acordes) con su posición */
function lyricWords(plain) { const out = []; let off = 0;
  for (const line of plain.split('\n')) { if (!/^\s*#/.test(line)) { const re = /[\p{L}\p{N}']+/gu; let m; while ((m = re.exec(line))) { const n = nrm(m[0]); if (n) out.push({ i: off + m.index, len: m[0].length, n, line: off }); } } off += line.length + 1; }
  return out; }
/* alineación de la letra escrita con las palabras que se escucharon (programación dinámica, en orden) */
function alignWords(L, W) { const n = L.length, m = W.length; const GL = -0.6, GW = -0.15; const S2 = new Float32Array((n + 1) * (m + 1)), B = new Uint8Array((n + 1) * (m + 1)); const ix = (i, j) => i * (m + 1) + j;
  for (let i = 1; i <= n; i++) { S2[ix(i, 0)] = i * GL; B[ix(i, 0)] = 1; } for (let j = 1; j <= m; j++) { S2[ix(0, j)] = 0; B[ix(0, j)] = 2; }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) { const s0 = sim(L[i - 1].n, W[j - 1].n); const d = S2[ix(i - 1, j - 1)] + (s0 >= 0.72 ? 1 + s0 : -0.8), u = S2[ix(i - 1, j)] + GL, l = S2[ix(i, j - 1)] + GW;
    if (d >= u && d >= l) { S2[ix(i, j)] = d; B[ix(i, j)] = 0; } else if (u >= l) { S2[ix(i, j)] = u; B[ix(i, j)] = 1; } else { S2[ix(i, j)] = l; B[ix(i, j)] = 2; } }
  let j = 0, best = -1e9; for (let k = 0; k <= m; k++) if (S2[ix(n, k)] > best) { best = S2[ix(n, k)]; j = k; }
  const pairs = []; let i = n; while (i > 0 && j > 0) { const b = B[ix(i, j)]; if (b === 0) { if (sim(L[i - 1].n, W[j - 1].n) >= 0.72) { L[i - 1].s = W[j - 1].s; L[i - 1].e = W[j - 1].e; pairs.push([i - 1, j - 1]); } i--; j--; } else if (b === 1) i--; else j--; }
  pairs.reverse(); const matched = pairs.length;
  /* tramos sin pareja (otra pronunciación, otro idioma, palabras que el oído no entendió):
     se reparten en orden sobre las palabras que sí se escucharon en ese mismo tramo */
  const P2 = [[-1, -1], ...pairs, [n, m]];
  for (let q = 0; q + 1 < P2.length; q++) { let [ia, ja] = P2[q]; const [ib, jb] = P2[q + 1]; const nl = ib - ia - 1; let nw = jb - ja - 1; if (nl <= 0 || nw <= 0) continue;
    if (q === 0 && nw > nl) { ja = jb - 1 - nl; nw = nl; }      // al inicio: las últimas palabras antes de la primera reconocida (lo anterior suele ser la intro)
    if (q === P2.length - 2 && nw > nl) nw = nl;                // al final: las primeras después de la última reconocida
    for (let k = 0; k < nl; k++) { const w = W[ja + 1 + Math.min(nw - 1, Math.floor(k * nw / nl))]; const x = L[ia + 1 + k]; if (x.s == null) { x.s = w.s; x.e = w.e; x.guess = 1; } } }
  /* las palabras sin pareja toman el tiempo entre sus vecinas */
  const known = L.map((w, k) => w.s != null ? k : -1).filter(k => k >= 0);
  for (let k = 0; k < L.length; k++) if (L[k].s == null) { const a = known.filter(x => x < k).pop(), b = known.find(x => x > k); if (a != null && b != null && L[b].s - L[a].e < 45) { const f = (k - a) / (b - a); L[k].s = L[a].e + f * (L[b].s - L[a].e); L[k].e = L[k].s + 0.3; L[k].guess = 1; } }
  return matched; }
/* tiempos por línea (los da la revisión de la letra): las líneas mal reconocidas se reparten dentro de su tiempo */
function fillLineTimes(L, plain, LS) { if (!LS || !LS.length) return 0; const lines = []; let off = 0; for (const t of plain.split('\n')) { lines.push({ off, n: nrm(t) }); off += t.length + 1; }
  const st = new Map(); let k = 0; for (const ln of lines) { if (!ln.n) continue;
    for (let q = k; q < Math.min(LS.length, k + 5); q++) if (LS[q].n === ln.n || sim(LS[q].n.slice(0, 40), ln.n.slice(0, 40)) > 0.75) { if (LS[q].s != null) st.set(ln.off, LS[q].s); k = q + 1; break; } }
  const offs = [...st.keys()]; let fixed = 0;
  for (let i = 0; i < offs.length; i++) { const o = offs[i], s0 = st.get(o), s1 = i + 1 < offs.length ? st.get(offs[i + 1]) : null; const ws = L.filter(w => w.line === o); if (!ws.length) continue;
    const real = ws.filter(w => w.s != null && !w.guess); const bad = real.length < ws.length * 0.5 || real.some(w => w.s < s0 - 2.5 || (s1 != null && w.s > s1 + 2.5)); if (!bad) continue;
    const span = Math.max(1.5, Math.min(s1 != null && s1 > s0 ? s1 - s0 - 0.3 : ws.length * 0.5, ws.length * 0.9));
    ws.forEach((w, j) => { w.s = s0 + span * j / ws.length; w.e = w.s + span / ws.length * 0.85; w.guess = 1; }); fixed++; }
  return fixed; }
/* el acorde cae al inicio de una sílaba, no en medio */
function sylStart(word, raw) { if (raw <= 0) return 0; const V = /[aeiouáéíóúüAEIOUÁÉÍÓÚÜ]/; const st = [0];
  for (let j = 1; j < word.length; j++) if (V.test(word[j]) && !V.test(word[j - 1])) { const c0 = j - 1; if (c0 > 0 && !st.includes(c0)) st.push(c0); }
  let best = 0; for (const x of st) if (Math.abs(x - raw) < Math.abs(best - raw)) best = x; return best; }
function placeChords(body, chords, W, LS) {
  /* se quitan los acordes viejos (y las líneas que eran solo acordes) */
  const plain = String(body || '').split('\n').filter(l => !(/\[/.test(l) && !l.replace(/\[[^\]]*\]/g, '').trim())).join('\n').replace(/\[[^\]]*\]/g, ''); const L = lyricWords(plain); if (!L.length) return null;
  const matched = alignWords(L, W.map(w => ({ n: nrm(w.w), s: w.s, e: w.e })).filter(w => w.n)); const byLine = fillLineTimes(L, plain, LS);
  if (matched < Math.max(4, L.length * 0.25) && !byLine) return { error: 'No pude reconocer bien la letra en el audio. Revisa que el audio sea de esta canción.' };
  const T = L.filter(w => w.s != null).sort((a, b) => a.s - b.s); const first = T[0].s; const ins = new Map(); const intro = []; let used = 0, skipped = 0;
  for (const c of chords) { if (!c.c) continue;
    if (c.t < first - 0.6) { if (intro[intro.length - 1] !== c.c) intro.push(c.c); continue; }
    let k = T.findIndex(w => w.e >= c.t - 0.05); if (k < 0) { skipped++; continue; } let w = T[k];
    if (w.s - c.t > 2.5) { skipped++; continue; }
    if (k > 0 && c.t < w.s && w.s - c.t > 0.6 && c.t - T[k - 1].e < 0.25) w = T[k - 1];
    const dur = Math.max(0.15, w.e - w.s), fr = (c.t - w.s) / dur; const nx = T[T.indexOf(w) + 1];
    if (fr > 0.55 && nx && nx.s - c.t < 0.4) w = nx;   // al final de una palabra: va en la siguiente
    const raw = c.t <= w.s + 0.22 ? 0 : Math.round(((c.t - w.s) / Math.max(0.15, w.e - w.s)) * w.len);
    const off = sylStart(plain.substr(w.i, w.len), raw);
    const pos = w.i + off; ins.set(pos, c.c); used++; }
  let out = '', last = 0; for (const pos of [...ins.keys()].sort((a, b) => a - b)) { out += plain.slice(last, pos) + '[' + ins.get(pos) + ']'; last = pos; } out += plain.slice(last);
  if (intro.length && !/^\s*#\s*intro/im.test(out)) out = '#Intro:\n' + intro.slice(0, 12).map(c => '[' + c + ']').join(' ') + '\n' + out;
  else if (intro.length) out = out.replace(/^(\s*#\s*intro[^\n]*\n)(?:\s*(?:\[[^\]]*\]\s*)+\n)?/im, (m0, h) => h + intro.slice(0, 12).map(c => '[' + c + ']').join(' ') + '\n');
  return { body: out, used, matched, total: L.length, skipped, plain, L, ins, intro };
}
async function putChords(sid, id) { const d = CHS.get(id); const song = songOf(sid); if (!d || !d.chords || !song) return;
  const root = document.getElementById('modal-root'); const show = h => { root.innerHTML = `<div class="scrim" data-chs="put-close"><div class="modal" role="dialog" aria-label="Poner acordes en la letra" style="width:min(720px,100%)">${h}</div></div>`; };
  show(`<div class="body" style="padding:18px"><b>⏳ Escuchando la voz y ubicando cada palabra de la letra…</b><p class="muted">Suele tardar entre 20 y 60 segundos.</p></div>`);
  let tr; try { const r = await fetch(`/api/transcribe/${encodeURIComponent(sid)}/${encodeURIComponent(id)}?mode=sync`, { method: 'POST', headers: { Authorization: 'Bearer ' + S.token } }); tr = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(tr.error === 'no_key' ? 'Falta la clave del servicio de transcripción.' : tr.error === 'quota' ? 'El servicio de transcripción no tiene saldo.' : 'No se pudo escuchar la voz.'); }
  catch (x) { show(`<div class="body" style="padding:18px"><p class="chs-err">⚠ ${e(x.message)}</p><button class="btn" data-chs="put-close">Cerrar</button></div>`); return; }
  const res = placeChords(song.body, d.chords, tr.words || []);
  if (!res || res.error) { show(`<div class="body" style="padding:18px"><p class="chs-err">⚠ ${e(res ? res.error : 'La canción no tiene letra.')}</p><button class="btn" data-chs="put-close">Cerrar</button></div>`); return; }
  OPEN.put = res; const k = typeof songKey === 'function' ? songKey(song) : null;
  show(`<div class="body" style="padding:16px 18px;max-height:72vh;overflow:auto"><h3 style="margin:0 0 4px">📝 Así quedarían los acordes</h3>
    <p class="muted" style="margin:0 0 10px">Coloqué <b>${res.used}</b> acordes sobre la letra (reconocí ${res.matched} de ${res.total} palabras). Revísalo: después puedes corregir cualquier acorde en «Editar».</p>
    <div class="chs-prev">${typeof renderSheet === 'function' ? renderSheet(res.body, { chords: true, key: k }) : '<pre>' + e(res.body) + '</pre>'}</div></div>
    <div class="actions" style="padding:12px 18px;display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid var(--line)"><button class="btn pri" data-chs="put-save" data-f="body">Usar en «Acordes básicos»</button><button class="btn" data-chs="put-save" data-f="bodyPro">Guardar como «Versión original»</button><button class="btn ghost" data-chs="put-close">Cancelar</button></div>`);
}
async function putSave(f) { const { sid, put } = OPEN || {}; const song = songOf(sid); if (!put || !song) return;
  const prev = song[f] || ''; const nd = { ...song, [f]: put.body }; if (f === 'body') nd.chordsAuto = true; else nd.chordsProAuto = true;
  if (typeof writeDoc === 'function' && await writeDoc('songs', nd)) { document.getElementById('modal-root').innerHTML = ''; if (typeof toast === 'function') toast(prev && /\[/.test(prev) ? '✓ Acordes puestos. La versión anterior queda en «Historial».' : '✓ Acordes puestos en la letra.'); if (typeof render === 'function') render(); } }
function paint(sid, id) { const box = $q(`.chs[data-id="${CSS.escape(id)}"]`); if (!box) return; box.innerHTML = html(sid, id); box.hidden = false; tick(); }
function tick() { cancelAnimationFrame(RAF); if (!OPEN) return; const d = CHS.get(OPEN.id); if (!d || d.status !== 'done') return; const a = playerFor(OPEN.id); const now = $q('#chs-now'); if (!now) return;
  const t = a ? a.currentTime : 0, C = d.chords; let i = -1; for (let k = 0; k < C.length; k++) { if (C[k].t <= t + 0.08) i = k; else break; }
  const cur = i >= 0 && t < C[i].e + 0.3 ? C[i] : null; let nx = null; for (let k = i + 1; k < C.length; k++) if (C[k].c) { nx = C[k]; break; }
  now.textContent = cur && cur.c ? lbl(cur.c) : (i < 0 ? '…' : '—'); $q('#chs-next').textContent = nx ? lbl(nx.c) : '';
  const inn = $q('#chs-in'); if (inn) inn.textContent = nx ? ` en ${Math.max(0, nx.t - t).toFixed(1)} s` : '';
  const strip = $q('#chs-strip'); if (strip) { const on = strip.querySelector('.chs-c.on'); const el = strip.children[i];
    if (on !== el) { if (on) on.classList.remove('on'); if (el) { el.classList.add('on'); if (a && !a.paused) el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } } }
  RAF = requestAnimationFrame(tick); }

async function open(sid, id) { OPEN = { sid, id }; EDIT = false; document.querySelectorAll('.chs').forEach(b => { if (b.dataset.id !== id) { b.hidden = true; b.innerHTML = ''; } });
  const box = $q(`.chs[data-id="${CSS.escape(id)}"]`); if (box && !box.hidden && box.innerHTML) { box.hidden = true; box.innerHTML = ''; OPEN = null; return; }
  CHS.set(id, CHS.get(id) || { status: 'loading' }); paint(sid, id); const d = await load(sid, id); paint(sid, id); if (d.status === 'running') poll(sid, id); }
function poll(sid, id) { clearTimeout(POLL); POLL = setTimeout(async () => { const d = await load(sid, id); if (OPEN && OPEN.id === id) paint(sid, id); if (d.status === 'running') poll(sid, id); else if (d.status === 'done' && typeof toast === 'function') toast('🎸 ¡Listo! Ya tienes los acordes al ritmo.'); }, 5000); }

document.addEventListener('click', async ev => { const b = ev.target.closest && ev.target.closest('[data-chs]'); if (!b) return; const k = b.dataset.chs;
  if (k === 'open') { ev.preventDefault(); return open(b.dataset.s, b.dataset.id); }
  if (!OPEN) return; const { sid, id } = OPEN;
  if (k === 'start') { b.disabled = true; try { const r = await fetch(`/api/acordes/${encodeURIComponent(sid)}/${encodeURIComponent(id)}`, { method: 'POST', headers: { Authorization: 'Bearer ' + S.token } }); const d = await r.json().catch(() => ({}));
      if (!r.ok) { CHS.set(id, { status: 'error', err: d.error || 'service', on: d.error !== 'no_key' }); paint(sid, id); return; } CHS.set(id, { status: 'running' }); paint(sid, id); poll(sid, id); } catch { CHS.set(id, { status: 'error', err: 'red' }); paint(sid, id); } }
  else if (k === 'seek') { const a = playerFor(id); if (a) { a.currentTime = Math.max(0, +b.dataset.t - 0.15); if (a.paused) a.play().catch(() => {}); } }
  else if (k === 'toggle-edit') { EDIT = !EDIT; paint(sid, id); }
  else if (k === 'put') putChords(sid, id);
  else if (k === 'put-save') putSave(b.dataset.f);
  else if (k === 'put-close') { if (ev.target === b) document.getElementById('modal-root').innerHTML = ''; }
  else if (k === 'edit') { const d = CHS.get(id); const i = +b.dataset.i; const cur = d.chords[i].c || ''; const v = prompt('Acorde correcto (ej. G, Em, D/F#, C7). Déjalo vacío si no hay acorde:', cur); if (v == null) return;
    const c = v.trim().replace(/^Do/i, 'C').replace(/^Re/i, 'D').replace(/^Mi/i, 'E').replace(/^Fa/i, 'F').replace(/^Sol/i, 'G').replace(/^La/i, 'A').replace(/^Si/i, 'B');
    const r = await fetch(`/api/acordes/${encodeURIComponent(sid)}/${encodeURIComponent(id)}`, { method: 'PUT', headers: { Authorization: 'Bearer ' + S.token, 'content-type': 'application/json' }, body: JSON.stringify({ i, c }) });
    if (r.ok) { d.chords[i].c = c; paint(sid, id); } else if (typeof toast === 'function') toast('Ese acorde no se entiende. Escríbelo como G, Em, D/F#…'); }
});
window.CHS_API = { CHS, load, placeChords, lyricWords, alignWords, fillLineTimes, sylStart, nrm, songOf, hasLyrics, lbl, ERR };
document.addEventListener('play', ev => { if (OPEN && ev.target.tagName === 'AUDIO') tick(); }, true);

/* Se agrega el botón y el recuadro a cada audio de la canción */
if (typeof audioSection === 'function') { const _a = audioSection; audioSection = function (s, compact) { let h = _a.apply(this, arguments); if (!s || !(s.audio || []).length) return h;
  let n = 0; h = h.replace(/(<audio\b[^>]*data-aud-player[^>]*><\/audio>)/g, m => { const a = s.audio[n++]; if (!a) return m;
    return m + `<div class="chs-bar"><button class="btn sm chs-btn" data-chs="open" data-s="${e(s.id)}" data-id="${e(a.id)}">🎸 Acordes al ritmo</button><button class="btn sm pri" data-anz="open" data-s="${e(s.id)}" data-id="${e(a.id)}">🎛 Analizador</button></div><div class="chs" data-id="${e(a.id)}" hidden></div>`; });
  if (OPEN) setTimeout(() => { const d = CHS.get(OPEN.id); if (d) paint(OPEN.sid, OPEN.id); }, 0);
  return h; }; }

const st = document.createElement('style'); st.textContent = `
.aud{min-width:0}.aud-h{flex-wrap:wrap}.aud-row{min-width:0}.aud-row audio{max-width:100%;width:100%}.chs-bar,.chs{grid-column:1/-1;min-width:0;max-width:100%}.chs-bar{display:flex;gap:6px;margin:6px 0 0}.chs{overflow:hidden;margin-top:8px;border:1px solid var(--line);border-radius:14px;padding:12px;background:color-mix(in srgb,var(--surface) 80%,transparent)}
.chs-live{display:flex;gap:12px;align-items:stretch}.chs-now,.chs-next{display:flex;flex-direction:column;justify-content:center;border-radius:12px;padding:8px 14px}
.chs-now{flex:1.4;background:var(--accent);color:var(--accent-ink)}.chs-now small,.chs-next small{font-size:11px;text-transform:uppercase;letter-spacing:.08em;opacity:.75}.chs-now b{font:800 clamp(38px,9vw,64px)/1.05 var(--f-display,Georgia,serif)}
.chs-next{flex:1;border:1px dashed var(--line)}.chs-next b{font:700 clamp(24px,6vw,36px)/1.1 var(--f-display,Georgia,serif)}
.chs-strip{max-width:100%;display:flex;gap:4px;overflow-x:auto;padding:10px 0 4px;scroll-snap-type:x proximity}.chs-c{flex:1 0 auto;min-width:54px;border:1px solid var(--line);background:var(--surface);color:inherit;border-radius:10px;padding:6px 8px;cursor:pointer;display:flex;flex-direction:column;align-items:flex-start;font:inherit}
.chs-c b{font-size:16px}.chs-c small{font-size:10.5px;opacity:.6}.chs-c.nc{opacity:.45}.chs-c.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.chs-foot{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-top:4px}.chs-msg{margin:0}.chs-put{display:grid;gap:6px;margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)}.chs-put .btn{justify-self:start}.chs-prev{border:1px solid var(--line);border-radius:12px;padding:10px 12px}.chs-err{color:#e5534b;margin:0 0 8px}`;
document.head.appendChild(st);
})();
