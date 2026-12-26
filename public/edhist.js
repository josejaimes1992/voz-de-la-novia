/* Voz de la Novia — Editor de canciones: Deshacer / Rehacer (Ctrl+Z, Ctrl+Y) y borrador automático por 24 horas.
   Así no se pierde lo escrito aunque se seleccione todo por error, se cierre la app o se acabe la batería. */
"use strict";
(function(){
const DAY = 24 * 3600 * 1000, PRE = 'vdn-borrador:';
const EH = { tok: null, stack: [], pos: -1, at: 0, restoring: false, iv: null, saved: '' };
const q = s => document.querySelector(s);
const snap = () => { const b = q('#e-body'), p = q('#e-pro'); return b ? { b: b.value, p: p ? p.value : '' } : null; };
const same = (x, y) => x && y && x.b === y.b && x.p === y.p;
/* ¿Cambio grande de golpe? (seleccionar todo y escribir, pegar, borrar mucho): se guarda aparte para poder volver */
const big = (x, y) => Math.abs((x.b.length + x.p.length) - (y.b.length + y.p.length)) > 25 || (x.b.length > 40 && y.b.length < x.b.length * 0.5) || (x.p.length > 40 && y.p.length < x.p.length * 0.5);

function record(force) {
  if (EH.restoring) return; const cur = snap(); if (!cur) return; const top = EH.stack[EH.pos];
  if (same(cur, top)) return;
  const now = Date.now();
  if (top && !force && now - EH.at < 900 && !big(top, cur) && EH.pos > 0) EH.stack[EH.pos] = cur;   // se agrupan las letras que se escriben seguidas
  else { EH.stack = EH.stack.slice(0, EH.pos + 1); EH.stack.push(cur); if (EH.stack.length > 300) EH.stack.shift(); EH.pos = EH.stack.length - 1; }
  EH.at = now; paint();
}
function apply(s) {
  EH.restoring = true;
  try { const b = q('#e-body'), p = q('#e-pro'); if (b) b.value = s.b; if (p) p.value = s.p;
    const pl = q('#e-plain'); if (pl && typeof lyricSplit === 'function') pl.value = lyricSplit((typeof edTA === 'function' ? edTA() : b).value).plain;
    const ta = typeof edTA === 'function' ? edTA() : b; if (ta) ta.dispatchEvent(new Event('input')); }
  finally { EH.restoring = false; } EH.at = 0; paint(); saveDraft(true);
}
function undo() { record(true); if (EH.pos > 0) { EH.pos--; apply(EH.stack[EH.pos]); if (typeof toast === 'function') toast('↶ Deshecho'); } else if (typeof toast === 'function') toast('No hay nada más que deshacer.'); }
function redo() { if (EH.pos < EH.stack.length - 1) { EH.pos++; apply(EH.stack[EH.pos]); if (typeof toast === 'function') toast('↷ Rehecho'); } }
function paint() { document.querySelectorAll('[data-eh="undo"]').forEach(u => u.disabled = EH.pos <= 0); document.querySelectorAll('[data-eh="redo"]').forEach(r => r.disabled = EH.pos >= EH.stack.length - 1); }

/* ---- Borrador (en este aparato, 24 horas) ---- */
function fields() { const v = s => { const e = q(s); return e ? e.value : ''; };
  return { title: v('#e-title'), author: v('#e-author'), key: v('#e-key'), category: v('#e-cat'), body: v('#e-body'), bodyPro: v('#e-pro'), notes: v('#e-notes'), bpm: v('#e-bpm'), capo: v('#e-capo') }; }
const keyOf = id => PRE + id;
function saveDraft(force) {
  if (!q('#e-body') || !V.draft) return; const f = fields(); const sig = JSON.stringify(f); if (!force && sig === EH.saved) return; EH.saved = sig;
  const o = S.songs && S.songs.get(V.draft.id); const changed = !o || ['title', 'body', 'bodyPro', 'notes', 'author'].some(k => String(o[k] || '') !== String(f[k] || '').trim() && String(o[k] || '') !== String(f[k] || ''));
  try { if (!changed) { localStorage.removeItem(keyOf(V.draft.id)); return; }
    const rec = JSON.stringify({ id: V.draft.id, isNew: !o, at: Date.now(), f });
    localStorage.setItem(keyOf(V.draft.id), rec); if (!o) localStorage.setItem(keyOf('nuevo'), rec); } catch {}
}
function loadDraft(id, isNew) {
  const get = k => { try { const r = JSON.parse(localStorage.getItem(k) || 'null'); return r && Date.now() - r.at < DAY ? r : null; } catch { return null; } };
  return get(keyOf(id)) || (isNew ? get(keyOf('nuevo')) : null);
}
function clearDraft(id, isNew) { try { localStorage.removeItem(keyOf(id)); if (isNew) { const n = JSON.parse(localStorage.getItem(keyOf('nuevo')) || 'null'); if (!n || n.id === id) localStorage.removeItem(keyOf('nuevo')); } } catch {} }
function purge() { try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (!k || !k.startsWith(PRE)) continue; const r = JSON.parse(localStorage.getItem(k) || 'null'); if (!r || Date.now() - r.at > DAY) localStorage.removeItem(k); } } catch {} }
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'hace un momento' : m < 60 ? `hace ${m} min` : `hace ${Math.round(m / 60)} h`; };

function offerDraft() {
  if (!V.draft || q('#eh-draft')) return; const o = S.songs && S.songs.get(V.draft.id); const r = loadDraft(V.draft.id, !o); if (!r) return;
  const f = r.f || {}; const cur = fields(); if (f.body === cur.body && f.bodyPro === cur.bodyPro && f.title === cur.title && f.notes === cur.notes) return;
  if (!String(f.body || '').trim() && !String(f.title || '').trim()) return;
  const box = document.createElement('div'); box.id = 'eh-draft'; box.className = 'banner eh-draft';
  box.innerHTML = `<span>📝 Tienes un <b>borrador sin guardar</b>${f.title ? ` de «${String(f.title).replace(/[<>&"]/g, '')}»` : ''} (${ago(r.at)}). ¿Lo recuperas?</span><span class="eh-dbtns"><button class="btn pri sm" data-eh="recover">Recuperar</button><button class="btn sm" data-eh="discard">Descartar</button></span>`;
  const form = q('.form'); if (form) form.parentNode.insertBefore(box, form); EH.offer = r;
}
function recover() { const r = EH.offer; if (!r) return; const f = r.f || {}; record(true);
  const set = (s, v) => { const e = q(s); if (e && v != null) e.value = v; };
  set('#e-title', f.title); set('#e-author', f.author); set('#e-key', f.key); set('#e-cat', f.category); set('#e-notes', f.notes); set('#e-bpm', f.bpm); set('#e-capo', f.capo);
  EH.restoring = true; set('#e-body', f.body); set('#e-pro', f.bodyPro); EH.restoring = false;
  const pl = q('#e-plain'); if (pl && typeof lyricSplit === 'function') pl.value = lyricSplit(edTA().value).plain;
  const k = q('#e-key'); if (k) k.dispatchEvent(new Event('change')); edTA().dispatchEvent(new Event('input')); record(true);
  const b = q('#eh-draft'); if (b) b.remove(); EH.offer = null; if (typeof toast === 'function') toast('Borrador recuperado. Recuerda tocar «Guardar canción».'); }

function bind() {
  purge();
  if (EH.tok !== V.editTok) { EH.tok = V.editTok; EH.stack = []; EH.pos = -1; EH.saved = ''; EH.offer = null; }
  const bar = q('.orto-bar'); if (bar && !bar.querySelector('[data-eh]')) bar.insertAdjacentHTML('afterbegin', `<button type="button" class="btn sm" data-eh="undo" title="Deshacer (Ctrl+Z)">↶ Deshacer</button><button type="button" class="btn sm" data-eh="redo" title="Rehacer (Ctrl+Y)">↷ Rehacer</button>`);
  for (const s of ['#e-body', '#e-pro']) { const e = q(s); if (e && !e._eh) { e._eh = 1; e.addEventListener('input', () => record(false)); e.addEventListener('beforeinput', () => { const t = EH.stack[EH.pos], c = snap(); if (!same(t, c)) record(true); }); } }
  const pl = q('#e-plain'); if (pl && !pl._eh) { pl._eh = 1; pl.addEventListener('beforeinput', () => record(true)); }
  record(true); paint(); offerDraft();
  clearInterval(EH.iv); EH.iv = setInterval(() => { if (V.view !== 'edit' || !q('#e-body')) { clearInterval(EH.iv); EH.iv = null; return; } record(false); saveDraft(false); }, 1200);
}

document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-eh]'); if (!b) return; const k = b.dataset.eh;
  if (k === 'undo') undo(); else if (k === 'redo') redo(); else if (k === 'recover') recover();
  else if (k === 'discard') { const id = EH.offer && EH.offer.id; if (id) clearDraft(id, true); const x = q('#eh-draft'); if (x) x.remove(); EH.offer = null; } });
document.addEventListener('keydown', e => { if (V.view !== 'edit' || !(e.ctrlKey || e.metaKey) || e.altKey) return; const k = e.key.toLowerCase();
  const t = e.target; if (t && t.matches && t.matches('input,select') ) return;   // en el título, etc. funciona el deshacer normal
  if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); } else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); redo(); } }, true);
window.addEventListener('pagehide', () => { if (V.view === 'edit') saveDraft(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && V.view === 'edit') saveDraft(true); });

/* Se engancha al editor existente */
if (typeof bindEditor === 'function') { const _b = bindEditor; bindEditor = function () { const r = _b.apply(this, arguments); try { bind(); } catch (x) { console.error(x); } return r; }; }
if (typeof writeDoc === 'function') { const _w = writeDoc; writeDoc = async function (col, obj) { const r = await _w.apply(this, arguments); try { if (r && col === 'songs' && obj && obj.id) clearDraft(obj.id, true); } catch {} return r; }; }
const st = document.createElement('style'); st.textContent = '.eh-draft{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}.eh-draft>span:first-child{flex:1;min-width:220px}.eh-dbtns{display:flex;gap:6px}[data-eh][disabled]{opacity:.45}';
document.head.appendChild(st);
if (V.view === 'edit' && q('#e-body')) bind();
/* En el celular, mientras escribes, Deshacer/Rehacer flotan justo encima del teclado */
function fab() { let f = q('#eh-fab'); const t = document.activeElement; const on = V.view === 'edit' && innerWidth <= 820 && t && t.matches && t.matches('#e-body,#e-pro,#e-plain');
  if (!on) { if (f) f.remove(); return; }
  if (!f) { f = document.createElement('div'); f.id = 'eh-fab'; f.innerHTML = '<button type="button" data-eh="undo" aria-label="Deshacer">↶</button><button type="button" data-eh="redo" aria-label="Rehacer">↷</button>'; document.body.appendChild(f);
    f.addEventListener('pointerdown', e => e.preventDefault()); }   // no cierra el teclado
  const vv = window.visualViewport; const bottom = vv ? Math.max(8, innerHeight - (vv.offsetTop + vv.height) + 8) : 8; f.style.bottom = bottom + 'px'; paint(); }
document.addEventListener('focusin', fab); document.addEventListener('focusout', () => setTimeout(fab, 50));
if (window.visualViewport) { visualViewport.addEventListener('resize', fab); visualViewport.addEventListener('scroll', fab); }
const st2 = document.createElement('style'); st2.textContent = '#eh-fab{position:fixed;right:10px;z-index:60;display:flex;gap:6px}#eh-fab button{width:46px;height:42px;border-radius:12px;border:1px solid #3a3222;background:#121214;color:#f3efe4;font:700 20px system-ui;box-shadow:0 4px 16px #0006}#eh-fab button[disabled]{opacity:.4}';
document.head.appendChild(st2);
window.EH = EH;
})();
