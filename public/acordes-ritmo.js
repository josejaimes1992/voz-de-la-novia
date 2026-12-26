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
const ERR = { no_key: 'Falta activar el motor de acordes (clave de Music.AI).', bad_key: 'La clave de Music.AI no es válida.', quota: 'La cuenta de Music.AI no tiene saldo.', failed: 'Music.AI no pudo analizar este audio.', timeout: 'Tardó demasiado. Inténtalo otra vez.', empty: 'No se encontraron acordes en este audio.', no_audio: 'No se encontró el archivo de audio.', service: 'El servicio no respondió. Inténtalo otra vez.', red: 'Sin conexión.' };

function html(sid, id) { const d = CHS.get(id) || { status: 'loading' };
  if (d.status === 'loading') return `<p class="muted chs-msg">Cargando…</p>`;
  if (d.status === 'running') return `<div class="chs-msg"><b>⏳ Sacando los acordes con el motor de Moises…</b><br><small class="muted">Tarda de 1 a 3 minutos. Puedes seguir usando la app; aparecerán solos.</small></div>`;
  if (d.status !== 'done') {
    const dur = (((S.songs.get(sid) || {}).audio || []).find(a => a.id === id) || {}).duration || 0; const cost = dur ? ` (≈ US$ ${Math.max(0.01, dur / 60 * 0.04).toFixed(2)}, una sola vez)` : '';
    if (d.desktop) return `<p class="muted chs-msg">Los acordes de este audio aún no se han sacado. Hazlo una vez desde la web o el celular y aparecerán aquí también.</p>`;
    return `<div class="chs-msg">${d.status === 'error' && d.err ? `<p class="chs-err">⚠ ${e(ERR[d.err] || d.err)}</p>` : ''}${S.canWrite ? (d.on === false ? `<p class="muted">${e(ERR.no_key)}</p>` : `<button class="btn pri" data-chs="start" data-s="${e(sid)}" data-id="${e(id)}">🎸 Sacar los acordes de este audio${cost}</button><small class="muted" style="display:block;margin-top:6px">Usa el mismo motor de la app Moises. Queda guardado para todo el equipo.</small>`) : '<p class="muted">Este audio aún no tiene acordes al ritmo.</p>'}</div>`; }
  const C = d.chords || [];
  return `<div class="chs-live" aria-live="off"><div class="chs-now"><small>Ahora</small><b id="chs-now">—</b></div><div class="chs-next"><small>Sigue</small><b id="chs-next">—</b><span id="chs-in" class="muted"></span></div></div>
    <div class="chs-strip" id="chs-strip">${C.map((c, i) => `<button class="chs-c${c.c ? '' : ' nc'}" data-chs="${EDIT ? 'edit' : 'seek'}" data-i="${i}" data-t="${c.t}" style="flex-grow:${Math.max(1, Math.round((c.e - c.t) * 2))}"><b>${e(lbl(c.c))}</b><small>${fmt(c.t)}</small></button>`).join('')}</div>
    <div class="chs-foot"><small class="muted">${d.key ? 'Tono detectado: ' + e(d.key) + ' · ' : ''}Toca un acorde para ir a ese momento.</small>${S.canWrite ? `<button class="btn sm ${EDIT ? 'pri' : 'ghost'}" data-chs="toggle-edit">${EDIT ? '✓ Listo' : '✏ Corregir acordes'}</button>` : ''}</div>`;
}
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
  else if (k === 'edit') { const d = CHS.get(id); const i = +b.dataset.i; const cur = d.chords[i].c || ''; const v = prompt('Acorde correcto (ej. G, Em, D/F#, C7). Déjalo vacío si no hay acorde:', cur); if (v == null) return;
    const c = v.trim().replace(/^Do/i, 'C').replace(/^Re/i, 'D').replace(/^Mi/i, 'E').replace(/^Fa/i, 'F').replace(/^Sol/i, 'G').replace(/^La/i, 'A').replace(/^Si/i, 'B');
    const r = await fetch(`/api/acordes/${encodeURIComponent(sid)}/${encodeURIComponent(id)}`, { method: 'PUT', headers: { Authorization: 'Bearer ' + S.token, 'content-type': 'application/json' }, body: JSON.stringify({ i, c }) });
    if (r.ok) { d.chords[i].c = c; paint(sid, id); } else if (typeof toast === 'function') toast('Ese acorde no se entiende. Escríbelo como G, Em, D/F#…'); }
});
document.addEventListener('play', ev => { if (OPEN && ev.target.tagName === 'AUDIO') tick(); }, true);

/* Se agrega el botón y el recuadro a cada audio de la canción */
if (typeof audioSection === 'function') { const _a = audioSection; audioSection = function (s, compact) { let h = _a.apply(this, arguments); if (!s || !(s.audio || []).length) return h;
  let n = 0; h = h.replace(/(<audio\b[^>]*data-aud-player[^>]*><\/audio>)/g, m => { const a = s.audio[n++]; if (!a) return m;
    return m + `<div class="chs-bar"><button class="btn sm chs-btn" data-chs="open" data-s="${e(s.id)}" data-id="${e(a.id)}">🎸 Acordes al ritmo</button></div><div class="chs" data-id="${e(a.id)}" hidden></div>`; });
  if (OPEN) setTimeout(() => { const d = CHS.get(OPEN.id); if (d) paint(OPEN.sid, OPEN.id); }, 0);
  return h; }; }

const st = document.createElement('style'); st.textContent = `
.aud{min-width:0}.aud-h{flex-wrap:wrap}.aud-row{min-width:0}.aud-row audio{max-width:100%;width:100%}.chs-bar,.chs{grid-column:1/-1;min-width:0;max-width:100%}.chs-bar{display:flex;gap:6px;margin:6px 0 0}.chs{overflow:hidden;margin-top:8px;border:1px solid var(--line);border-radius:14px;padding:12px;background:color-mix(in srgb,var(--surface) 80%,transparent)}
.chs-live{display:flex;gap:12px;align-items:stretch}.chs-now,.chs-next{display:flex;flex-direction:column;justify-content:center;border-radius:12px;padding:8px 14px}
.chs-now{flex:1.4;background:var(--accent);color:#111}.chs-now small,.chs-next small{font-size:11px;text-transform:uppercase;letter-spacing:.08em;opacity:.75}.chs-now b{font:800 clamp(38px,9vw,64px)/1.05 var(--f-display,Georgia,serif)}
.chs-next{flex:1;border:1px dashed var(--line)}.chs-next b{font:700 clamp(24px,6vw,36px)/1.1 var(--f-display,Georgia,serif)}
.chs-strip{max-width:100%;display:flex;gap:4px;overflow-x:auto;padding:10px 0 4px;scroll-snap-type:x proximity}.chs-c{flex:1 0 auto;min-width:54px;border:1px solid var(--line);background:var(--surface);color:inherit;border-radius:10px;padding:6px 8px;cursor:pointer;display:flex;flex-direction:column;align-items:flex-start;font:inherit}
.chs-c b{font-size:16px}.chs-c small{font-size:10.5px;opacity:.6}.chs-c.nc{opacity:.45}.chs-c.on{background:var(--accent);color:#111;border-color:var(--accent)}
.chs-foot{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-top:4px}.chs-msg{margin:0}.chs-err{color:#e5534b;margin:0 0 8px}`;
document.head.appendChild(st);
})();
