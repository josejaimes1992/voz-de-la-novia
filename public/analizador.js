/* Voz de la Novia — Analizador de audio (estilo Moises):
   pistas separadas (voz, batería, bajo, instrumentos) con volumen, silencio y solo; acordes al ritmo;
   letra con los acordes encima que se va iluminando; cuadrícula de compases; diagramas; tono; velocidad;
   repetir una parte; corregir; exportar y guardar en la canción. */
"use strict";
(function(){
const API = () => window.CHS_API;
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = t => { t = Math.max(0, t | 0); return (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); };
const H = () => S.token ? { Authorization: 'Bearer ' + S.token } : {};
const STEM = { vocals: ['🎤', 'Voz'], voice: ['🎤', 'Voz'], drums: ['🥁', 'Batería'], bass: ['🎸', 'Bajo'], melodies: ['🎹', 'Instrumentos'], melody: ['🎹', 'Instrumentos'], piano: ['🎹', 'Piano'], guitar: ['🎸', 'Guitarra'], other: ['🎶', 'Otros'], instrumental: ['🎼', 'Pista sin voz'], original: ['🎵', 'Mezcla original'] };
const stemName = t => (STEM[t] || ['🎶', t])[1]; const stemIco = t => (STEM[t] || ['🎶'])[0];
let A = null, RAF = 0, POLL = 0, CTX = null;

/* ---------- motor de reproducción: varias pistas juntas, siempre en el mismo punto ---------- */
function trackUrl(type) { return type === 'original' ? (typeof audUrl === 'function' ? audUrl(A.entry) : '/audio/' + A.id) : `/api/acordes/${encodeURIComponent(A.sid)}/${encodeURIComponent(A.id)}/pista/${type}`; }
/* Con la mezcla normal suena el audio original (un solo archivo, sin cortes); al mover una pista se pasa a las pistas separadas */
function buildTracks() {
  const old = A.tracks.length || A.orig ? master() : null; const t0 = old ? old.currentTime : 0; const wasPlaying = old && !old.paused;
  for (const el of allEls()) { try { el.pause(); el.removeAttribute('src'); el.load(); } catch {} }
  const mk = type => { const el = new Audio(); el.preload = type === 'original' ? 'auto' : 'metadata'; el.src = trackUrl(type); el.preservesPitch = true; el.playbackRate = A.rate;
    el.addEventListener('waiting', () => { if (active().includes(el)) { A.buf = true; paintTransport(); } }); el.addEventListener('playing', () => { A.buf = false; paintTransport(); }); return el; };
  const st = (A.d && A.d.stems) || []; let list = st.filter(x => x !== 'instrumental'); if (!list.length) list = st.slice();
  A.orig = mk('original'); A.orig.addEventListener('loadedmetadata', () => { A.dur = A.orig.duration || A.dur; paintTransport(); }); A.orig.addEventListener('ended', () => { if (useOrig()) { pauseAll(); seek(0); } });
  A.tracks = (list.length ? list : ['original']).map(type => { const o = (A.mix || {})[type] || {}; return { type, el: type === 'original' ? A.orig : mk(type), vol: o.vol ?? 1, mute: !!o.mute, solo: !!o.solo, gain: null }; });
  if (list.length) A.tracks[0].el.addEventListener('ended', () => { if (!useOrig()) { pauseAll(); seek(0); } });
  if (CTX) wire(); applyMix(); if (t0) seek(t0); if (wasPlaying) playAll();
}
function allEls() { const s = new Set(); if (A.orig) s.add(A.orig); for (const t of A.tracks) s.add(t.el); return [...s]; }
function useOrig() { return !A.tracks.length || A.tracks[0].type === 'original' || A.tracks.every(t => !t.mute && !t.solo && Math.abs(t.vol - 1) < 0.01); }
function active() { return useOrig() ? [A.orig] : A.tracks.map(t => t.el); }
/* En iPhone el volumen de un audio no se puede cambiar: ahí se mezcla con Web Audio (solo si el audio es de este mismo sitio) */
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
function wire() { if (!IOS) return; for (const t of A.tracks) if (!t.gain && t.type !== 'original' && new URL(t.el.src, location.href).origin === location.origin) { try { const src = CTX.createMediaElementSource(t.el); t.gain = CTX.createGain(); src.connect(t.gain).connect(CTX.destination); } catch { t.gain = null; } } }
function master() { return active()[0]; }
function applyMix() { const solo = A.tracks.some(t => t.solo); A.mix = A.mix || {}; const was = A.mode; A.mode = useOrig() ? 'o' : 's';
  for (const t of A.tracks) { const v = !t.mute && (!solo || t.solo) ? t.vol : 0; if (t.type === 'original') { t.el.volume = Math.min(1, v); } else if (t.gain) t.gain.gain.value = v; else t.el.volume = Math.min(1, v); A.mix[t.type] = { vol: t.vol, mute: t.mute, solo: t.solo }; }
  /* cambio entre original y pistas mientras suena: se continúa en el mismo punto */
  if (was && was !== A.mode) { const prev = was === 'o' ? [A.orig] : A.tracks.map(t => t.el); const p0 = prev[0]; const playing = p0 && !p0.paused; const t = p0 ? p0.currentTime : 0;
    for (const el of prev) el.pause(); for (const el of active()) { try { el.currentTime = t; } catch {} } if (playing) playAll(); } }
async function playAll() {
  try { if (IOS && !CTX) { CTX = new (window.AudioContext || window.webkitAudioContext)(); } if (CTX && CTX.state === 'suspended') await CTX.resume(); if (CTX) wire(); applyMix(); } catch {}
  try { if (typeof rpEl !== 'undefined' && rpEl && !rpEl.paused) rpEl.pause(); } catch {}
  document.querySelectorAll('audio[data-aud-player]').forEach(x => { if (!x.paused) x.pause(); });
  const act = active(); for (const el of allEls()) if (!act.includes(el) && !el.paused) el.pause();
  const t = act[0].currentTime; for (const el of act) { if (Math.abs(el.currentTime - t) > 0.05) el.currentTime = t; el.playbackRate = A.rate; }
  await Promise.all(act.map(el => el.play().catch(() => {}))); paintTransport(); }
function pauseAll() { for (const el of allEls()) el.pause(); paintTransport(); }
function seek(t) { t = Math.max(0, Math.min(t, (A.dur || 1e9) - 0.05)); for (const el of allEls()) { try { el.currentTime = t; } catch {} } }
const now = () => (A && (A.tracks.length || A.orig) ? master().currentTime : 0);

/* ---------- letra con acordes: el texto con [acordes] se convierte en líneas con palabras y tiempos ---------- */
function chordLabel(c) { if (!c) return ''; try { const k = keyObj(); return fmtChord(c, A.shift, useFlatFor(k, A.shift), !!V.latin); } catch { return c; } }
/* acorde bonito: la séptima, maj7, add9… van arriba y pequeñas; el bajo después de la barra */
function chordHtml(c) { const l = chordLabel(c); const m = String(l).match(/^((?:Do|Re|Mi|Fa|Sol|La|Si|[A-G])(?:#|b|♯|♭)?)(m(?!aj))?([^/]*)(\/(?:Do|Re|Mi|Fa|Sol|La|Si|[A-G])(?:#|b|♯|♭)?)?$/); return m ? `${e(m[1])}${m[2] || ''}${m[3] ? `<sup>${e(m[3])}</sup>` : ''}${m[4] ? `<span class="cb">${e(m[4])}</span>` : ''}` : e(l); }
/* versión sencilla: sin séptimas ni bajo */
function simple(c) { const m = String(c || '').match(/^([A-G][#b]?)(.*?)(?:\/[A-G][#b]?)?$/); if (!m) return c; const q = m[2]; return m[1] + (/^(dim|°|º|ø)|b5/.test(q) ? 'dim' : /^m(?!aj)/.test(q) ? 'm' : /^(aug|\+)/.test(q) ? 'aug' : ''); }
function useChords() { if (!A.d || !A.d.chords) return; if (!A.full) A.full = A.d.chords; if (A.level !== 'simple') { A.d.chords = A.full; return; }
  const o = []; for (const c of A.full) { const n = simple(c.c), l = o[o.length - 1]; if (l && l.c === n && Math.abs(l.e - c.t) < 0.1) l.e = c.e; else o.push({ ...c, c: n }); } A.d.chords = o; }
const hasRich = () => (A.full || (A.d && A.d.chords) || []).some(c => c.c && simple(c.c) !== c.c);
function setD(d) { A.d = d; A.full = d.chords || null; useChords(); }
/* figura del acorde: diagrama, notas y sonido */
const INST = [['guitar', 'Guitarra'], ['piano', 'Piano'], ['ukulele', 'Ukelele']];
function figSheet() { const F = A.fig; if (!F) return; const a = typeof chordAttrs === 'function' ? chordAttrs(F.c, A.shift) : null; if (!a) return; const bass = a.b === '' ? null : a.b; const ok = window.Acordes && Acordes.ready(); const n = ok ? Acordes.count(A.inst, a.r, a.s, bass) : 0; F.v = n ? ((F.v % n) + n) % n : 0;
  const fl = useFlatFor(keyObj(), A.shift), nm = i => noteName(i, fl, !!V.latin); const iv = ok ? Acordes.intervals(a.s) : [0]; const names = iv.map(i => nm(a.r + i));
  sheet(`<div class="fg-h"><b class="fg-n">${chordHtml(F.c)}</b><button class="anz-ib" data-anz="fig-x" aria-label="Cerrar">✕</button></div>
    <div class="fg-d">${n > 1 ? '<button class="anz-ib" data-anz="fig-v" data-v="-1" aria-label="Posición anterior">‹</button>' : ''}<div class="fg-s">${ok ? Acordes.diagram(A.inst, a.r, a.s, bass, F.v, A.inst === 'piano' ? 270 : 170) : 'Cargando…'}</div>${n > 1 ? '<button class="anz-ib" data-anz="fig-v" data-v="1" aria-label="Otra posición">›</button>' : ''}</div>
    ${n > 1 ? `<small class="fg-c">Posición ${F.v + 1} de ${n}</small>` : ''}
    <div class="fg-t">${names.map(x => `<span>${e(x)}</span>`).join('')}${bass != null ? `<span class="b">Bajo: ${e(nm(bass))}</span>` : ''}</div>
    <div class="anz-inst c">${INST.map(([k, x]) => `<button class="${A.inst === k ? 'on' : ''}" data-anz="fig-i" data-v="${k}">${x}</button>`).join('')}</div>
    <div class="anz-row c"><button class="anz-b pri" data-anz="fig-p">🔊 Escuchar</button>${F.t != null ? `<button class="anz-b" data-anz="fig-go">▶ Ir a ${fmt(F.t)}</button>` : ''}</div>`); }
function keyObj() { try { return (A.song && A.song.key && songKey(A.song)) || parseKey(String((A.d && A.d.key) || '').replace(' mayor', '').replace(' menor', 'm')); } catch { return null; } }
function textFromTranscript(tr) {
  const st = tr && tr.structured; if (st && Array.isArray(st.sections) && st.sections.length)
    return st.sections.map(s => '#' + (s.label || 'Estrofa') + '\n' + s.lines.map(l => String(l.text || '').trim()).filter(Boolean).join('\n')).join('\n\n');
  const W = (tr && tr.words) || []; const out = []; let line = [];
  for (let i = 0; i < W.length; i++) { const w = String(W[i].w).trim(); if (!w) continue; const gap = i ? W[i].s - W[i - 1].e : 0;
    if (line.length && (gap > 0.9 || (line.length >= 8 && gap > 0.25) || line.length >= 12)) { out.push(line.join(' ')); if (gap > 3) out.push(''); line = []; } line.push(w); }
  if (line.length) out.push(line.join(' ')); return out.map(l => l.charAt(0).toUpperCase() + l.slice(1)).join('\n'); }
function sourceText() {
  if (A.text != null) return { text: A.text, auto: false };
  const has = API().hasLyrics(A.sid); const body = has ? String(A.song.body || '') : (A.tr && !A.tr.error ? textFromTranscript(A.tr) : '');
  if (A.src === 'cancion' && has && /\[/.test(body)) return { text: body, auto: false };
  return { text: body, auto: true }; }
function chorded() { const { text, auto } = sourceText(); if (!auto || !A.d || !A.d.chords || !A.tr || !A.tr.words) return text;
  const r = API().placeChords(text, A.d.chords, A.tr.words, lineStarts()); return r && !r.error ? r.body : text; }
function lineStarts() { const st = A.tr && A.tr.structured; if (!st || !Array.isArray(st.sections)) return null;
  const out = []; for (const sec of st.sections) for (const l of sec.lines || []) { const n = API().nrm(l.text || ''); if (n) out.push({ n, s: typeof l.start === 'number' ? l.start : null }); } return out.length ? out : null; }
function buildModel() {
  const T = chorded(); A.cur = T; const lines = []; let plain = '';
  for (const raw of String(T || '').split('\n')) { const ch = []; let txt = ''; const re = /\[([^\]]*)\]/g; let last = 0, m;
    while ((m = re.exec(raw))) { txt += raw.slice(last, m.index); ch.push({ o: txt.length, c: m[1].trim() }); last = re.lastIndex; } txt += raw.slice(last);
    const head = /^\s*#/.test(raw); const only = !head && ch.length && !txt.trim();
    lines.push({ type: head ? 'h' : only ? 'ch' : 'ln', text: head ? txt.replace(/^\s*#\s*/, '').replace(/:\s*$/, '') : only ? '' : txt, chords: ch, start: plain.length, words: [] });
    plain += (head ? '#' : '') + (only ? '' : head ? txt.replace(/^\s*#/, '') : txt) + '\n'; }
  const L = API().lyricWords(plain); const W = ((A.tr && A.tr.words) || []).map(w => ({ n: API().nrm(w.w), s: w.s, e: w.e })).filter(w => w.n);
  if (W.length && L.length) API().alignWords(L, W); API().fillLineTimes(L, plain, lineStarts());
  const words = []; for (const w of L) { const ln = lines.find(l => l.start === w.line); if (!ln) continue; const o = w.i - ln.start; const k = words.length; words.push({ s: w.s, e: w.e, k, ln }); ln.words.push({ o, len: w.len, k }); }
  for (const ln of lines) { const ws = ln.words.map(w => words[w.k]).filter(w => w.s != null); ln.s = ws.length ? ws[0].s : null; }
  /* tiempo de cada acorde escrito en la letra, para que se encienda cuando suena */
  const C = (A.d && A.d.chords) || []; let p = 0; const marks = []; const near = (w, c) => Math.abs(c.t - w) < 4;
  for (const ln of lines) for (const c of ln.chords) { const nw = ln.words.find(w => c.o < w.o + w.len); const wd = nw && words[nw.k]; const wt = wd && wd.s != null ? wd.s + Math.max(0, c.o - nw.o) / nw.len * ((wd.e || wd.s) - wd.s) : null; let j = -1;
    for (let k = p; k < C.length; k++) { if (wt != null && C[k].t > wt + 4) break; if (C[k].c === c.c && (wt == null || near(wt, C[k]))) { j = k; break; } }
    if (j >= 0) { c.t = C[j].t; p = j + 1; } else c.t = wt; c.m = marks.length; marks.push(c); }
  A.M = { marks: marks.filter(c => c.t != null).sort((a, b) => a.t - b.t), allMarks: marks, lines, words: words.filter(w => w.s != null).sort((a, b) => a.s - b.s), all: words };
}
function lineHtml(ln, li) {
  if (ln.type === 'h') return `<div class="kh">${e(ln.text)}</div>`;
  if (ln.type === 'ch') return `<div class="kl kchl" data-li="${li}">${ln.chords.map(c => `<b class="kch" role="button" data-anz="fig" data-m="${c.m}">${chordHtml(c.c)}</b>`).join('')}</div>`;
  if (!ln.text.trim()) return '<div class="kgap"></div>';
  const cuts = new Set([0, ln.text.length]); ln.chords.forEach(c => cuts.add(Math.min(c.o, ln.text.length))); ln.words.forEach(w => { cuts.add(w.o); cuts.add(w.o + w.len); });
  const P = [...cuts].sort((a, b) => a - b); const cm = new Map(); ln.chords.forEach(c => cm.set(Math.min(c.o, ln.text.length), c)); let h = '', grp = null;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[i + 1] ?? a; if (a === b && !cm.has(a)) continue; const w = ln.words.find(x => a >= x.o && a < x.o + x.len);
    const t = ln.text.slice(a, b); const c = `<span class="kc"><i${cm.has(a) ? ` role="button" data-anz="fig" data-m="${cm.get(a).m}"` : ''}>${cm.has(a) ? chordHtml(cm.get(a).c) : ''}</i><span class="kt"${w ? ` data-w="${w.k}"` : ''}>${t ? e(t) : '&nbsp;'}</span></span>`;
    const g = w ? w.k : null; if (g !== grp && grp != null) h += '</span>'; if (g != null && g !== grp) h += '<span class="kw">'; grp = g; h += c; }
  if (grp != null) h += '</span>';
  return `<div class="kl${ln.chords.length ? '' : ' nc'}" data-li="${li}">${h}</div>`; }

/* ---------- pantalla ---------- */
const TABS = [['letra', '📝 Letra y acordes'], ['acordes', '🎼 Acordes'], ['pistas', '🎚 Pistas']];
function shell() { let root = document.getElementById('anz'); if (!root) { root = document.createElement('div'); root.id = 'anz'; root.className = 'anz'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Analizador de audio'); document.body.appendChild(root); }
  document.documentElement.classList.add('anz-open'); return root; }
function paint() { if (!A) return; const root = shell(); const d = A.d || {};
  const sub = [d.key ? 'Tono ' + d.key : '', d.bpm ? d.bpm + ' bpm' : '', A.entry && A.entry.name].filter(Boolean).join(' · ');
  root.innerHTML = `<header class="anz-top"><button class="anz-ib" data-anz="close" aria-label="Cerrar">✕</button><div class="anz-tt"><b>${e(A.song.title || 'Canción')}</b><small>${e(sub)}</small></div>
      <div class="anz-acts">${d.status === 'done' ? `<button class="anz-b" data-anz="export">⤓ <span>Exportar</span></button>${S.canWrite ? `<button class="anz-b pri" data-anz="save">💾 <span>Guardar</span></button>` : ''}` : ''}</div></header>
    <div class="anz-body" id="anz-body">${d.status === 'done' ? `<div class="anz-stk"><section class="anz-ch">
        <div class="anz-now" data-anz="fig-now" role="button" title="Ver la figura del acorde"><small>Ahora</small><b id="anz-now">—</b><div class="anz-dg" id="anz-dg"></div></div>
        <div class="anz-nx"><small>Sigue</small><b id="anz-next">—</b><span id="anz-in"></span></div></section>
      <div class="anz-opts"><div class="anz-tp"><span>Tono</span><button data-anz="tp" data-v="-1" aria-label="Bajar medio tono">−</button><b id="anz-tpv">${A.shift > 0 ? '+' : ''}${A.shift}</b><button data-anz="tp" data-v="1" aria-label="Subir medio tono">+</button></div>
          <div class="anz-inst">${INST.map(([k, n]) => `<button class="${A.inst === k ? 'on' : ''}" data-anz="inst" data-v="${k}">${n}</button>`).join('')}</div></div></div>
      <nav class="anz-tabs">${TABS.map(([k, n]) => `<button class="${A.tab === k ? 'on' : ''}" data-anz="tab" data-v="${k}">${n}</button>`).join('')}</nav>
      <div id="anz-pane" class="anz-pane">${pane()}</div>` : startHtml()}</div>
    <footer class="anz-tr" id="anz-tr"></footer><div id="anz-sheet"></div>`;
  A.lastChord = A.lastWord = A.lastBeat = A.lastLine = null; A.wordEls = null; paintTransport(); tick(true); }
function startHtml() { const d = A.d || {};
  if (d.status === 'loading') return `<div class="anz-card"><p>Cargando…</p></div>`;
  if (d.status === 'running') return `<div class="anz-card"><div class="anz-spin"></div><h3>Analizando la canción con IA…</h3><p>Separando voz, batería, bajo e instrumentos, y sacando los acordes, el tono y el tempo. Tarda de 1 a 3 minutos. Mientras tanto puedes escucharla abajo.</p></div>`;
  const err = d.status === 'error' && d.err ? `<p class="anz-err">⚠ ${e(API().ERR[d.err] || d.err)}</p>` : '';
  if (d.desktop) return `<div class="anz-card"><h3>🎛 Analizador</h3><p>Este audio aún no se ha analizado. Hazlo una vez desde la web o el celular y aquí aparecerá todo.</p></div>`;
  return `<div class="anz-card"><h3>🎛 Analizar esta canción</h3>${err}
    <ul><li>🎚 Separa la <b>voz</b>, la <b>batería</b>, el <b>bajo</b> y los <b>instrumentos</b>, y puedes subir o bajar cada uno.</li><li>🎸 Saca los <b>acordes al ritmo</b>, el <b>tono</b> y el <b>tempo</b>.</li><li>📝 Pone cada acorde <b>encima de la sílaba</b> de la letra y la letra se va iluminando mientras suena.</li><li>⤓ Exportas cada pista y 💾 guardas los acordes en la canción.</li></ul>
    ${S.canWrite ? (d.on === false ? `<p class="anz-err">${e(API().ERR.no_key)}</p>` : `<button class="anz-b pri big" data-anz="start">🎛 Analizar ahora</button><small>Lo hace una inteligencia artificial de música (Fadr). Se analiza una sola vez y queda guardado para todo el equipo.</small>`) : '<p>Pide a quien dirige que lo analice una vez.</p>'}</div>`; }
function pane() {
  if (A.tab === 'pistas') return mixerHtml();
  if (A.tab === 'acordes') return gridHtml();
  return lyricsHtml(); }
function levelHtml() { return A.d && A.d.fineRun ? '<small class="anz-tag">⏳ Completando acordes (maj7, bajo)…</small>' : hasRich() ? `<div class="anz-seg"><button class="${A.level !== 'simple' ? 'on' : ''}" data-anz="level" data-v="full">Completos</button><button class="${A.level === 'simple' ? 'on' : ''}" data-anz="level" data-v="simple">Sencillos</button></div>` : ''; }
function lyricsHtml() {
  if (A.editing) return `<div class="anz-ed"><p class="anz-hint">Corrige la letra y los acordes. Escribe los acordes entre corchetes justo antes de la sílaba: <code>[G]Soy un ven[C]cedor</code>. Las líneas que empiezan con <code>#</code> son títulos (#Coro).</p>
    <textarea id="anz-ta" spellcheck="true" autocapitalize="sentences">${e(A.cur || '')}</textarea><div class="anz-row"><button class="anz-b pri" data-anz="ed-ok">✓ Aplicar</button><button class="anz-b" data-anz="ed-no">Cancelar</button></div></div>`;
  const has = API().hasLyrics(A.sid); let top = '';
  if (A.trSt === 'loading') top = `<p class="anz-hint">⏳ Escuchando la voz para ubicar cada palabra… (20 a 60 s, una sola vez)</p>`;
  else if (A.trSt === 'error') top = `<p class="anz-hint">⚠ ${e(A.trErr)} Igual puedes ver los acordes de la canción.</p>`;
  const songHasChords = has && /\[/.test(String(A.song.body || ''));
  const tools = `<div class="anz-row">${A.text == null && A.src !== 'cancion' ? levelHtml() : ''}${songHasChords && A.text == null ? `<div class="anz-seg"><button class="${A.src !== 'cancion' ? 'on' : ''}" data-anz="src" data-v="audio">Acordes del audio</button><button class="${A.src === 'cancion' ? 'on' : ''}" data-anz="src" data-v="cancion">Acordes de la canción</button></div>` : ''}
    ${A.text != null ? `<span class="anz-tag">✏ Corregida por ti</span><button class="anz-b sm" data-anz="ed-reset">Volver a la automática</button>` : ''}
    ${S.canWrite && A.cur ? `<button class="anz-b sm" data-anz="ed">✏ Corregir letra y acordes</button>` : ''}<label class="anz-chk"><input type="checkbox" data-anz="follow" ${A.follow ? 'checked' : ''}> Seguir la letra</label></div>`;
  if (!A.M || !A.M.lines.some(l => l.type !== 'h' && (l.text.trim() || l.chords.length))) return top + (A.trSt === 'loading' ? '' : `<p class="anz-hint">${has ? 'La canción no tiene letra que mostrar.' : 'Esta canción aún no tiene letra. Cuando termine de escucharse la voz, aquí aparecerá la letra sacada del audio con sus acordes; luego tócala «💾 Guardar» para ponerla en la canción.'}</p>`);
  const note = !has && A.trSt === 'ok' ? `<p class="anz-hint">🎙 Letra sacada del audio (la canción no tenía letra). Revísala con «✏ Corregir» y luego «💾 Guardar».</p>` : '';
  return top + tools + note + `<div class="anz-ly${A.M.words.length ? ' timed' : ''}" id="anz-ly">${A.M.lines.map(lineHtml).join('')}</div>`; }
function chordAt(t) { const C = (A.d && A.d.chords) || []; let i = -1; for (let k = 0; k < C.length; k++) { if (C[k].t <= t + 0.06) i = k; else break; } return i; }
function gridHtml() { const d = A.d, C = d.chords || [];
  const seen = new Map(); for (const c of C) if (c.c && !seen.has(c.c)) seen.set(c.c, 1);
  const dg = window.Acordes && Acordes.ready && Acordes.ready() ? `<div class="anz-dgs">${[...seen.keys()].slice(0, 24).map(c => { const a = typeof chordAttrs === 'function' ? chordAttrs(c, A.shift) : null;
    return `<div class="anz-dgi" role="button" data-anz="fig" data-c="${e(c)}">${a ? Acordes.diagram(A.inst, a.r, a.s, a.b === '' ? null : a.b, 0, A.inst === 'piano' ? 104 : 70) : ''}<b>${chordHtml(c)}</b></div>`; }).join('')}</div>` : '';
  const edit = S.canWrite && A.level !== 'simple' ? `<div class="anz-row"><button class="anz-b sm ${A.gedit ? 'pri' : ''}" data-anz="gedit">${A.gedit ? '✓ Listo' : '✏ Corregir acordes'}</button><small class="anz-hint">${A.gedit ? 'Toca el acorde que quieres cambiar.' : 'Toca un compás para ir a ese momento.'}</small></div>` : '';
  const bpm = +d.bpm || 0; const dur = A.dur || (C.length ? C[C.length - 1].e : 0); let grid = '';
  if (bpm >= 40 && bpm <= 240 && dur) { const beat = 60 / bpm; const f = C.find(c => c.c); const ph = f ? f.t % beat : 0; const n = Math.ceil((dur - ph) / beat); A.grid = { beat, ph, n };
    let prev = null; const cells = []; for (let b = 0; b < n; b++) { const t = ph + b * beat; const i = chordAt(t + 0.05); const c = i >= 0 && t < C[i].e + 0.2 ? C[i].c : ''; const show = c && c !== prev; prev = c;
      cells.push(`<button class="gb${b % 4 === 0 ? ' b1' : ''}${show ? ' chg' : ''}" data-anz="${A.gedit ? 'gfix' : 'seek'}" data-t="${t.toFixed(2)}" data-i="${i}" data-b="${b}">${show ? '<span>' + chordHtml(c) + '</span>' : b % 4 === 0 && c ? '<em>' + chordHtml(c) + '</em>' : ''}</button>`); }
    let rows = ''; for (let m = 0; m * 4 < cells.length; m++) rows += `<div class="gm"><span class="gn">${m + 1}</span>${cells.slice(m * 4, m * 4 + 4).join('')}</div>`;
    grid = `<div class="anz-grid" id="anz-grid">${rows}</div>`; }
  else { A.grid = null; grid = `<div class="anz-blocks">${C.map((c, i) => `<button class="gk${c.c ? '' : ' nc'}" data-anz="${A.gedit ? 'gfix' : 'seek'}" data-t="${c.t}" data-i="${i}"><b>${c.c ? chordHtml(c.c) : '—'}</b><small>${fmt(c.t)}</small></button>`).join('')}</div>`; }
  return `<div class="anz-row">${levelHtml()}</div>` + edit + grid + (dg ? `<h4 class="anz-h4">Acordes de la canción</h4>` + dg : ''); }
function mixerHtml() { const d = A.d; const st = d.stems || [];
  let h = `<div class="anz-mix">${A.tracks.map((t, i) => `<div class="mx${t.mute ? ' off' : ''}${t.solo ? ' solo' : ''}"><span class="mx-i">${stemIco(t.type)}</span><b class="mx-n">${e(stemName(t.type))}</b>
      <button class="mx-b${t.mute ? ' on' : ''}" data-anz="mute" data-i="${i}" title="Silenciar">M</button><button class="mx-b s${t.solo ? ' on' : ''}" data-anz="solo" data-i="${i}" title="Solo esta">S</button>
      <input type="range" min="0" max="${IOS ? 1.5 : 1}" step="0.05" value="${t.vol}" data-anz="vol" data-i="${i}" aria-label="Volumen de ${e(stemName(t.type))}"><span class="mx-v">${Math.round(t.vol * 100)}%</span></div>`).join('')}</div>`;
  if (st.length) h += `<div class="anz-row"><button class="anz-b sm" data-anz="mix-reset">Restablecer</button><button class="anz-b sm" data-anz="mix-novoc">🎤 Quitar la voz (para ensayar)</button><button class="anz-b sm" data-anz="mix-voc">Solo la voz</button></div>`;
  else if (d.stemsRun) h += `<div class="anz-card in"><div class="anz-spin"></div><p>Separando las pistas (voz, batería, bajo, instrumentos)… 1 a 3 minutos.</p></div>`;
  else if (S.canWrite && d.on !== false) h += `<div class="anz-card in">${d.stemsErr ? `<p class="anz-err">⚠ ${e(API().ERR[d.stemsErr] || 'No se pudieron separar las pistas.')}</p>` : ''}<p>Este audio se analizó antes de que existieran las pistas separadas.</p><button class="anz-b pri" data-anz="stems">🎚 Separar las pistas y mejorar los acordes</button><small>${d.edited ? 'Tus correcciones de acordes se mantienen.' : 'También se vuelven a sacar los acordes con más detalle (séptimas, sus, bajos).'}</small></div>`;
  else h += `<p class="anz-hint">Las pistas separadas aún no están listas para este audio.</p>`;
  return h + `<p class="anz-hint">Con todas las pistas al 100% suena el audio original completo. Al silenciar o mover una pista, se usan las pistas separadas. La velocidad se cambia abajo sin cambiar el tono de la voz.</p>`; }
function paintTransport() { const f = document.getElementById('anz-tr'); if (!f || !A || !A.orig) return; const m = master(); const playing = !m.paused;
  if (!f.firstChild) f.innerHTML = `<div class="tr-seek"><span id="tr-t">0:00</span><input type="range" id="tr-s" min="0" max="100" step="0.1" value="0" data-anz="scrub" aria-label="Posición"><span id="tr-d">0:00</span></div>
    <div class="tr-ctl"><button data-anz="back" aria-label="Atrás 5 segundos">⟲ 5</button><button class="tr-pp" data-anz="pp" id="tr-pp" aria-label="Reproducir">▶</button><button data-anz="fwd" aria-label="Adelante 5 segundos">5 ⟳</button>
    <button data-anz="loop" id="tr-loop" title="Repetir una parte: toca al inicio y al final">🔁 <span>A</span></button>
    <select data-anz="rate" id="tr-rate" aria-label="Velocidad">${[0.5, 0.6, 0.75, 0.85, 0.9, 1, 1.1, 1.25].map(r => `<option value="${r}" ${r === A.rate ? 'selected' : ''}>${r === 1 ? 'Velocidad normal' : r + '×'}</option>`).join('')}</select></div>`;
  document.getElementById('tr-pp').textContent = A.buf && playing ? '⏳' : playing ? '⏸' : '▶';
  const L = A.loop; const lb = document.getElementById('tr-loop'); lb.classList.toggle('on', !!L.a || L.a === 0); lb.querySelector('span').textContent = L.b != null ? fmt(L.a) + '–' + fmt(L.b) + ' ✕' : L.a != null ? 'B' : 'A';
  document.getElementById('tr-d').textContent = fmt(A.dur || 0); }

/* ---------- lo que cambia mientras suena ---------- */
let lastSync = 0;
function tick(force) { cancelAnimationFrame(RAF); if (!A || !A.orig) return; const m = master(); const t = m.currentTime;
  if (A.loop.b != null && t >= A.loop.b) seek(A.loop.a);
  /* las pistas se mantienen juntas: se corrige suave (velocidad) y solo se salta si se separan mucho */
  if (!m.paused && performance.now() - lastSync > 250) { lastSync = performance.now(); const act = active();
    for (const el of act.slice(1)) { if (el.paused) continue; const dft = el.currentTime - t; if (Math.abs(dft) > 0.35) { el.currentTime = t; el.playbackRate = A.rate; } else if (Math.abs(dft) > 0.03) el.playbackRate = A.rate * (dft > 0 ? 0.97 : 1.03); else if (el.playbackRate !== A.rate) el.playbackRate = A.rate; } }
  const ts = document.getElementById('tr-t'); if (ts) { ts.textContent = fmt(t); const sk = document.getElementById('tr-s'); if (sk && !A.scrub && A.dur) sk.value = (t / A.dur * 100).toFixed(2); }
  const d = A.d; if (d && d.status === 'done') {
    const C = d.chords || []; const i = chordAt(t); if (i !== A.lastChord || force) { A.lastChord = i; const cur = i >= 0 && t < C[i].e + 0.3 ? C[i] : null; let nx = null; for (let k = i + 1; k < C.length; k++) if (C[k].c) { nx = C[k]; break; }
      const n = document.getElementById('anz-now'); if (n) { n.innerHTML = cur && cur.c ? chordHtml(cur.c) : (i < 0 ? '…' : '—'); n.classList.toggle('lg', !!cur && chordLabel(cur.c).length > 3); A.curC = cur && cur.c ? cur : nx; document.getElementById('anz-next').innerHTML = nx ? chordHtml(nx.c) : '';
        const dg = document.getElementById('anz-dg'); const a = cur && cur.c && typeof chordAttrs === 'function' ? chordAttrs(cur.c, A.shift) : null;
        if (dg) dg.innerHTML = a && window.Acordes && Acordes.ready && Acordes.ready() ? Acordes.diagram(A.inst, a.r, a.s, a.b === '' ? null : a.b, 0, A.inst === 'piano' ? (innerWidth < 560 ? 96 : 150) : (innerWidth < 560 ? 64 : 92)) : ''; }
      A.nextAt = nx ? nx.t : null; }
    const inn = document.getElementById('anz-in'); if (inn) inn.textContent = A.nextAt != null ? 'en ' + Math.max(0, A.nextAt - t).toFixed(1) + ' s' : '';
    if (A.tab === 'letra' && A.M && A.M.marks.length) { let mk = -1; for (const c of A.M.marks) { if (c.t <= t + 0.06) mk = c.m; else break; }
      if (mk !== A.lastMark || force) { A.lastMark = mk; const ly = document.getElementById('anz-ly'); if (ly) { ly.querySelectorAll('.con').forEach(x => x.classList.remove('con')); const el = mk >= 0 && ly.querySelector(`[data-m="${mk}"]`); if (el) el.classList.add('con'); } } }
    if (A.tab === 'letra' && A.M && A.M.words.length) { const W = A.M.words; let lo = 0, hi = W.length - 1, k = -1; while (lo <= hi) { const md = (lo + hi) >> 1; if (W[md].s <= t + 0.05) { k = md; lo = md + 1; } else hi = md - 1; }
      const wk = k >= 0 ? W[k].k : -1; if (wk !== A.lastWord || force) { A.lastWord = wk; const ly = document.getElementById('anz-ly');
        if (ly) { ly.querySelectorAll('.kt.on').forEach(x => x.classList.remove('on')); if (wk >= 0) ly.querySelectorAll(`.kt[data-w="${wk}"]`).forEach(x => x.classList.add('on'));
          const ln = k >= 0 ? A.M.lines.indexOf(W[k].ln) : -1; if (ln !== A.lastLine || force) { A.lastLine = ln; ly.querySelectorAll('.kl.cur').forEach(x => x.classList.remove('cur'));
            ly.querySelectorAll('.kl').forEach(x => x.classList.toggle('past', ln >= 0 && +x.dataset.li < ln));
            const el = ly.querySelector(`.kl[data-li="${ln}"]`); if (el) { el.classList.add('cur'); if (A.follow && !m.paused) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } } } } }
    if (A.tab === 'acordes' && A.grid) { const b = Math.floor((t - A.grid.ph) / A.grid.beat); if (b !== A.lastBeat) { A.lastBeat = b; const g = document.getElementById('anz-grid');
      if (g) { const o = g.querySelector('.gb.on'); if (o) o.classList.remove('on'); const el = g.querySelector(`.gb[data-b="${b}"]`); if (el) { el.classList.add('on'); if (!m.paused && A.follow) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } } } }
  }
  RAF = requestAnimationFrame(() => tick()); }

/* ---------- datos ---------- */
async function loadChords() { const d0 = await API().load(A.sid, A.id); if (!A) return; setD(d0); if (A.d.fineRun || A.d.status === 'running' || A.d.stemsRun) poll(); }
function poll() { clearTimeout(POLL); POLL = setTimeout(async () => { if (!A) return; const before = A.d; const d = await API().load(A.sid, A.id); if (!A) return;
  const stemsNow = (d.stems || []).length !== ((before && before.stems) || []).length; setD(d); if (before.fineRun && !d.fineRun) { rebuild(); paint(); if (d.fine && typeof toast === 'function') toast('✨ Acordes completos listos: séptimas, maj7 y bajo.'); }
  if (before.status !== d.status || stemsNow || before.stemsRun !== d.stemsRun) { if (stemsNow) buildTracks(); if (d.status === 'done' && before.status !== 'done') { buildTracks(); getWords(); } paint(); if (stemsNow && typeof toast === 'function') toast('🎚 ¡Listo! Ya tienes las pistas separadas.'); }
  if (d.status === 'running' || d.stemsRun || d.fineRun) poll(); else askFine(); }, 5000); }
/* análisis anteriores solo tenían acordes simples: se completan solos con las pistas (sin cobrar) */
async function askFine() { if (!A || !A.d || !A.d.canFine || A.d.fineRun || !S.canWrite) return; const id = A.id; A.d.canFine = false; try { const r = await fetch(`/api/acordes/${encodeURIComponent(A.sid)}/${encodeURIComponent(id)}?finos=1`, { method: 'POST', headers: H() }); const x = await r.json(); if (A && A.id === id && x.status === 'running') { A.d.fineRun = true; if (!A.editing) repane(); poll(); } } catch {} }
async function getWords() { if (!S.token || A.trSt === 'loading' || A.trSt === 'ok') { rebuild(); return; } A.trSt = 'loading'; rebuild();
  const full = !API().hasLyrics(A.sid);
  try { const r = await fetch(`/api/transcribe/${encodeURIComponent(A.sid)}/${encodeURIComponent(A.id)}?mode=${full ? 'full' : 'sync'}`, { method: 'POST', headers: H() }); const tr = await r.json().catch(() => ({}));
    if (!A) return; if (!r.ok) { A.trSt = 'error'; A.trErr = tr.error === 'no_key' ? 'Falta la clave del servicio que escucha la voz.' : tr.error === 'no_audio' ? 'Este audio está en Drive y no se puede escuchar la voz desde aquí.' : tr.error === 'quota' ? 'El servicio que escucha la voz no tiene saldo.' : 'No se pudo escuchar la voz.'; }
    else { A.tr = tr; A.trSt = 'ok'; autoTitle(tr); } }
  catch { if (A) { A.trSt = 'error'; A.trErr = 'Sin conexión.'; } }
  rebuild(); }
/* canción creada sin título: se le pone el que sale de la letra cantada */
async function autoTitle(tr) { const song = S.songs.get(A.sid); const t = tr && tr.structured && String(tr.structured.title || '').trim(); if (!song || !song.titleAuto || !t || !S.canWrite) return;
  const nd = { ...song, title: t.slice(0, 120) }; delete nd.titleAuto; if (typeof writeDoc === 'function' && await writeDoc('songs', nd) && A) { A.song = S.songs.get(A.sid) || nd; const b = document.querySelector('.anz-tt b'); if (b) b.textContent = A.song.title; } }
function rebuild() { if (!A) return; try { buildModel(); } catch (x) { console.error(x); A.M = null; } if (A.d && A.d.status === 'done' && A.tab === 'letra') { const p = document.getElementById('anz-pane'); if (p) { p.innerHTML = pane(); A.lastWord = A.lastLine = null; tick(true); } } }
function repane() { const p = document.getElementById('anz-pane'); if (p) { p.innerHTML = pane(); A.lastWord = A.lastLine = A.lastBeat = null; tick(true); } }

async function open(sid, id, opts) { opts = opts || {}; const song = S.songs.get(sid); const entry = song && (song.audio || []).find(a => a.id === id); if (!song || !entry) return;
  close(); A = { sid, id, song, entry, d: { status: 'loading' }, tracks: [], mix: {}, rate: 1, shift: 0, inst: ['guitar', 'piano', 'ukulele'].includes(V.inst) ? V.inst : 'guitar', tab: 'letra', src: 'audio', text: null, loop: {}, follow: true, dur: entry.duration || 0 };
  buildTracks(); paint(); history.pushState({ anz: 1 }, ''); await loadChords(); if (!A) return;
  /* recién subido: se analiza solo y, mientras tanto, ya se va escuchando la letra */
  if (opts.auto && S.canWrite && A.d.status !== 'done' && A.d.status !== 'running' && A.d.on !== false && !A.d.desktop) {
    const r = await fetch(`/api/acordes/${encodeURIComponent(sid)}/${encodeURIComponent(id)}`, { method: 'POST', headers: H() }); const d = await r.json().catch(() => ({})); if (!A) return;
    A.d = r.ok ? { status: 'running' } : { status: 'error', err: d.error || 'service', on: d.error !== 'no_key' }; if (r.ok) { poll(); getWords(); } }
  buildTracks(); paint(); if (A.d.status === 'done') getWords();
  /* análisis hecho antes de que se guardaran las pistas: se recuperan sin volver a cobrar */
  if (A.d.rescan && S.token) { try { const r = await fetch(`/api/acordes/${encodeURIComponent(sid)}/${encodeURIComponent(id)}?stems=1&only=1`, { method: 'POST', headers: H() }); const x = await r.json().catch(() => ({}));
    if (A && A.id === id && (x.stems || []).length) { setD(await API().load(sid, id)); buildTracks(); paint(); if (typeof toast === 'function') toast('🎚 Pistas separadas listas.'); } } catch {} }
  askFine(); }
window.anzOpen = open;
function close(fromPop) { if (!A) return; clearTimeout(POLL); cancelAnimationFrame(RAF); for (const el of allEls()) { try { el.pause(); el.removeAttribute('src'); el.load(); } catch {} }
  A = null; const r = document.getElementById('anz'); if (r) r.remove(); document.documentElement.classList.remove('anz-open'); if (!fromPop && history.state && history.state.anz) history.back(); }
window.addEventListener('popstate', () => { if (A) close(true); });

/* ---------- exportar y guardar ---------- */
function sheet(h) { const s = document.getElementById('anz-sheet'); if (s) s.innerHTML = h ? `<div class="anz-scrim" data-anz="sh-close"><div class="anz-sh">${h}</div></div>` : ''; }
function dlBlob(name, text, type) { const u = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
function transposed(T) { if (!A.shift) return T; return String(T).replace(/\[([^\]]+)\]/g, (m0, c) => '[' + (chordLabel(c.trim()) || c) + ']'); }
function exportSheet() { const st = (A.d.stems || []); const base = (A.song.title || 'cancion').replace(/[\\/:*?"<>|]+/g, ' ').trim();
  sheet(`<h3>⤓ Exportar</h3><div class="anz-ex">${st.map(t => `<a class="anz-b" href="/api/acordes/${encodeURIComponent(A.sid)}/${encodeURIComponent(A.id)}/pista/${t}?dl=${encodeURIComponent(base + ' - ' + stemName(t))}" download>${stemIco(t)} ${e(stemName(t))} <small>MP3</small></a>`).join('')}
    <a class="anz-b" href="${e(trackUrl('original'))}" download="${e(base)}">🎵 Mezcla original</a>
    ${A.cur ? `<button class="anz-b" data-anz="ex-txt">📝 Letra con acordes <small>TXT${A.shift ? ' · en el tono que ves' : ''}</small></button>` : ''}<button class="anz-b" data-anz="ex-csv">🎼 Acordes con su tiempo <small>CSV</small></button></div>
    ${st.length ? '' : '<p class="anz-hint">Para exportar la voz, la batería, el bajo… primero sepáralas en «🎚 Pistas».</p>'}<button class="anz-b" data-anz="sh-close">Cerrar</button>`); }
function saveSheet() { if (!A.cur) { if (typeof toast === 'function') toast('Aún no hay letra con acordes para guardar.'); return; }
  sheet(`<h3>💾 Guardar en la canción</h3><p class="anz-hint">Se guarda la letra con los acordes tal como la ves${A.shift ? ' (en el tono original de la canción, sin el cambio de tono)' : ''}. Lo anterior queda en «Historial».</p>
    <div class="anz-ex"><button class="anz-b pri" data-anz="sv" data-f="body">Guardar en «Acordes básicos»</button><button class="anz-b" data-anz="sv" data-f="bodyPro">Guardar como «Versión original»</button></div><button class="anz-b" data-anz="sh-close">Cancelar</button>`); }
async function save(f) { const song = S.songs.get(A.sid) || A.song; const nd = { ...song, [f]: A.cur }; if (f === 'body') nd.chordsAuto = true; else nd.chordsProAuto = true;
  if (typeof writeDoc === 'function' && await writeDoc('songs', nd)) { A.song = S.songs.get(A.sid) || nd; sheet(''); if (typeof toast === 'function') toast('✓ Guardado en la canción. Lo anterior queda en «Historial».'); } }

/* ---------- eventos ---------- */
document.addEventListener('click', async ev => { const b = ev.target.closest && ev.target.closest('[data-anz]'); if (!b) { const w = A && ev.target.closest && ev.target.closest('#anz-ly .kt[data-w]'); if (w) { const x = A.M.all[+w.dataset.w]; if (x && x.s != null) { seek(Math.max(0, x.s - 0.15)); if (master().paused) playAll(); } } return; }
  const k = b.dataset.anz; if (k === 'open') { ev.preventDefault(); return open(b.dataset.s, b.dataset.id); } if (!A) return;
  if (b.tagName === 'INPUT' || b.tagName === 'SELECT') return;
  switch (k) {
    case 'close': return close();
    case 'pp': return master().paused ? playAll() : pauseAll();
    case 'back': return seek(now() - 5); case 'fwd': return seek(now() + 5);
    case 'seek': seek(+b.dataset.t - 0.05); if (master().paused) playAll(); return;
    case 'loop': { const L = A.loop; if (L.b != null) A.loop = {}; else if (L.a != null) { const t = now(); if (t > L.a + 0.5) L.b = t; else A.loop = {}; } else A.loop = { a: now() }; return paintTransport(); }
    case 'tab': A.tab = b.dataset.v; A.gedit = false; paint(); return;
    case 'tp': A.shift = Math.max(-6, Math.min(6, A.shift + +b.dataset.v)); paint(); return;
    case 'inst': A.inst = b.dataset.v; paint(); return;
    case 'level': A.level = b.dataset.v; useChords(); buildModel(); repane(); A.lastChord = null; tick(true); return;
    case 'fig': { const m = b.dataset.m != null && A.M ? A.M.allMarks[+b.dataset.m] : null; const c = m ? m.c : b.dataset.c; if (!c) return; A.fig = { c, t: m ? m.t : null, v: 0 }; if (window.Acordes && !Acordes.ready()) Acordes.load().then(() => { if (A && A.fig) figSheet(); }); return figSheet(); }
    case 'fig-now': if (A.curC) { A.fig = { c: A.curC.c, t: A.curC.t, v: 0 }; figSheet(); } return;
    case 'fig-v': A.fig.v += +b.dataset.v; return figSheet();
    case 'fig-i': A.inst = b.dataset.v; A.fig.v = 0; { const f = A.fig; paint(); A.fig = f; } return figSheet();
    case 'fig-p': { const a = chordAttrs(A.fig.c, A.shift); if (a) { pauseAll(); Acordes.play(A.inst, a.r, a.s, a.b === '' ? null : a.b, A.fig.v); } return; }
    case 'fig-go': { const t = A.fig.t; A.fig = null; sheet(''); seek(Math.max(0, t - 0.1)); if (master().paused) playAll(); return; }
    case 'fig-x': A.fig = null; return sheet('');
    case 'src': A.src = b.dataset.v; rebuild(); return;
    case 'start': { b.disabled = true; const r = await fetch(`/api/acordes/${encodeURIComponent(A.sid)}/${encodeURIComponent(A.id)}`, { method: 'POST', headers: H() }); const d = await r.json().catch(() => ({}));
      A.d = r.ok ? { status: 'running' } : { status: 'error', err: d.error || 'service', on: d.error !== 'no_key' }; paint(); if (r.ok) poll(); return; }
    case 'stems': { b.disabled = true; const r = await fetch(`/api/acordes/${encodeURIComponent(A.sid)}/${encodeURIComponent(A.id)}?stems=1`, { method: 'POST', headers: H() });
      if (r.ok) { A.d.stemsRun = true; repane(); poll(); } else { b.disabled = false; if (typeof toast === 'function') toast('No se pudo empezar. Inténtalo otra vez.'); } return; }
    case 'mute': { const t = A.tracks[+b.dataset.i]; t.mute = !t.mute; applyMix(); repane(); return; }
    case 'solo': { const t = A.tracks[+b.dataset.i]; t.solo = !t.solo; applyMix(); repane(); return; }
    case 'mix-reset': A.tracks.forEach(t => { t.mute = t.solo = false; t.vol = 1; }); applyMix(); repane(); return;
    case 'mix-novoc': A.tracks.forEach(t => { t.solo = false; t.mute = /voc|voice/.test(t.type); }); applyMix(); repane(); return;
    case 'mix-voc': A.tracks.forEach(t => { t.mute = false; t.solo = /voc|voice/.test(t.type); }); applyMix(); repane(); return;
    case 'gedit': A.gedit = !A.gedit; repane(); return;
    case 'gfix': { const i = +b.dataset.i; const C = A.d.chords; if (!(i >= 0 && C[i])) return; const v = prompt('Acorde correcto (ej. G, Em, D/F#, Cmaj7). Déjalo vacío si no hay acorde:', C[i].c || ''); if (v == null) return;
      const c = v.trim().replace(/^Do/i, 'C').replace(/^Re/i, 'D').replace(/^Mi/i, 'E').replace(/^Fa/i, 'F').replace(/^Sol/i, 'G').replace(/^La/i, 'A').replace(/^Si/i, 'B');
      const r = await fetch(`/api/acordes/${encodeURIComponent(A.sid)}/${encodeURIComponent(A.id)}`, { method: 'PUT', headers: { ...H(), 'content-type': 'application/json' }, body: JSON.stringify({ i, c }) });
      if (r.ok) { C[i].c = c; buildModel(); repane(); } else if (typeof toast === 'function') toast('Ese acorde no se entiende. Escríbelo como G, Em, D/F#…'); return; }
    case 'ed': A.editing = true; repane(); setTimeout(() => { const ta = document.getElementById('anz-ta'); if (ta) ta.focus(); }, 50); return;
    case 'ed-no': A.editing = false; repane(); return;
    case 'ed-ok': { const ta = document.getElementById('anz-ta'); A.text = ta ? ta.value : A.text; A.editing = false; rebuild(); repane(); return; }
    case 'ed-reset': A.text = null; rebuild(); return;
    case 'export': return exportSheet(); case 'save': return saveSheet();
    case 'sv': return save(b.dataset.f);
    case 'ex-txt': { const base = A.song.title || 'cancion'; dlBlob(base + '.txt', (A.song.title ? A.song.title + '\n' : '') + (A.d.key ? 'Tono: ' + (A.shift ? chordLabel(A.d.key.split(' ')[0]) : A.d.key) + '\n' : '') + '\n' + transposed(A.cur), 'text/plain;charset=utf-8'); return; }
    case 'ex-csv': dlBlob((A.song.title || 'acordes') + ' - acordes.csv', 'inicio,fin,acorde\n' + A.d.chords.map(c => [c.t.toFixed(2), c.e.toFixed(2), chordLabel(c.c)].join(',')).join('\n'), 'text/csv;charset=utf-8'); return;
    case 'sh-close': if (ev.target === b) sheet(''); return;
  }
});
document.addEventListener('input', ev => { const b = ev.target; if (!A || !b.dataset || !b.dataset.anz) return;
  if (b.dataset.anz === 'vol') { const t = A.tracks[+b.dataset.i]; t.vol = +b.value; applyMix(); const v = b.parentElement.querySelector('.mx-v'); if (v) v.textContent = Math.round(t.vol * 100) + '%'; }
  if (b.dataset.anz === 'scrub') { A.scrub = true; const t = +b.value / 100 * (A.dur || 0); document.getElementById('tr-t').textContent = fmt(t); } });
document.addEventListener('change', ev => { const b = ev.target; if (!A || !b.dataset || !b.dataset.anz) return;
  if (b.dataset.anz === 'scrub') { A.scrub = false; seek(+b.value / 100 * (A.dur || 0)); }
  if (b.dataset.anz === 'rate') { A.rate = +b.value; for (const el of allEls()) el.playbackRate = A.rate; }
  if (b.dataset.anz === 'follow') A.follow = b.checked; });
document.addEventListener('keydown', ev => { if (!A || /INPUT|TEXTAREA|SELECT/.test((ev.target.tagName || ''))) return;
  if (ev.key === ' ') { ev.preventDefault(); master().paused ? playAll() : pauseAll(); } else if (ev.key === 'ArrowLeft') seek(now() - 5); else if (ev.key === 'ArrowRight') seek(now() + 5); else if (ev.key === 'Escape') close(); });

const st = document.createElement('style'); st.textContent = `
html.anz-open,html.anz-open body{overflow:hidden}
.anz{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;background:#0f1013;color:#eceae3;--a:#E9C45A;--a2:#2b2615;--ln:#2a2b30;--mu:#9a978d;font-size:15px}
.anz button{font:inherit;color:inherit;cursor:pointer}
.anz-top{display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top) + 8px) 12px 8px;border-bottom:1px solid var(--ln)}
.anz-ib{background:none;border:0;font-size:20px;width:40px;height:40px;border-radius:50%}.anz-ib:hover{background:#1d1e22}
.anz-tt{flex:1;min-width:0;display:flex;flex-direction:column}.anz-tt b{font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.anz-tt small{color:var(--mu);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.anz-acts{display:flex;gap:6px}
.anz-b{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--ln);background:#1a1b1f;border-radius:999px;padding:8px 14px;text-decoration:none;color:inherit;font-weight:600;font-size:14px}
.anz-b.pri{background:var(--a);color:#14110a;border-color:var(--a)}.anz-b.sm{padding:5px 11px;font-size:13px}.anz-b.big{font-size:17px;padding:12px 22px}.anz-b small{opacity:.65;font-weight:500}.anz-b:disabled{opacity:.5}
.anz-body{flex:1;overflow:auto;padding:12px 14px 20px;overscroll-behavior:contain}
.anz-stk{position:sticky;top:-12px;z-index:3;background:#0f1013;margin:-12px -14px 0;padding:12px 14px 8px;box-shadow:0 8px 12px -10px #000}.anz-ch{display:flex;gap:10px;max-width:980px;margin:0 auto}
.anz-now{flex:1.3;background:var(--a);color:#14110a;border-radius:18px;padding:10px 16px;display:grid;grid-template-columns:1fr auto;grid-template-rows:auto 1fr;align-items:center;min-height:112px}
.anz-now small,.anz-nx small{font-size:11px;text-transform:uppercase;letter-spacing:.08em;opacity:.75}.anz-now b{font:800 clamp(40px,10vw,72px)/1 Georgia,serif;grid-column:1}.anz-dg{grid-column:2;grid-row:1/3;background:#fff;border-radius:12px;padding:4px;line-height:0}.anz-dg:empty{display:none}.anz-dg svg{max-height:112px;width:auto}
.anz-nx{flex:1;border:1px dashed var(--ln);border-radius:18px;padding:10px 14px;display:flex;flex-direction:column;gap:4px}.anz-nx b{font:700 clamp(26px,6vw,40px)/1 Georgia,serif}#anz-in{color:var(--mu);font-size:13px}
.anz-opts{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;max-width:980px;margin:8px auto 0}.anz-tp{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--mu)}.anz-tp button{width:30px;height:30px;border-radius:50%;border:1px solid var(--ln);background:#1a1b1f;font-size:17px}.anz-tp b{font:700 15px system-ui;color:#eceae3;min-width:24px;text-align:center}
.anz-inst{display:flex;gap:4px;flex-wrap:wrap}.anz-inst button,.anz-seg button{border:1px solid var(--ln);background:none;border-radius:999px;padding:3px 10px;font-size:12.5px;color:var(--mu)}.anz-inst button.on,.anz-seg button.on{background:#eceae3;color:#111;border-color:#eceae3}
.anz-tabs{display:flex;gap:4px;max-width:980px;margin:14px auto 10px;border-bottom:1px solid var(--ln);overflow-x:auto}.anz-tabs button{background:none;border:0;border-bottom:3px solid transparent;padding:9px 12px;font-weight:600;color:var(--mu);white-space:nowrap}.anz-tabs button.on{color:#eceae3;border-color:var(--a)}
.anz-pane{max-width:980px;margin:0 auto}
.anz-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 10px}.anz-seg{display:flex;gap:4px}.anz-chk{font-size:13px;color:var(--mu);display:flex;gap:5px;align-items:center;margin-left:auto}.anz-tag{font-size:12.5px;background:var(--a2);color:var(--a);border-radius:999px;padding:3px 10px}
.anz-hint{color:var(--mu);font-size:13.5px;margin:0 0 10px}.anz-err{color:#f28b7f}
.anz-ly{font-size:clamp(23px,3vw,30px);font-weight:700;letter-spacing:-.01em;line-height:1.2;padding-bottom:40vh}
.kh{font-size:12.5px;text-transform:uppercase;letter-spacing:.1em;color:var(--a);margin:18px 0 4px;font-weight:700}
.kl{display:flex;flex-wrap:wrap;align-items:flex-end;padding:7px 8px;margin:0 -8px;transition:opacity .3s}.anz-ly.timed .kl{opacity:.5}.anz-ly.timed .kl.past{opacity:.28}.anz-ly.timed .kl.cur{opacity:1;font-size:1.28em;padding-top:12px;padding-bottom:12px}
.kw{display:inline-flex;white-space:nowrap}.kc{display:inline-flex;flex-direction:column;white-space:pre}.kc i{font-style:normal;font-weight:600;color:var(--a);font-size:18px;line-height:1.5;min-height:1.5em;padding-right:.5em;letter-spacing:0}.kc i[data-m],.kch{cursor:pointer}.anz sup{font-size:.62em;line-height:0;vertical-align:baseline;position:relative;top:-.55em;font-weight:600;margin-left:.04em}.kc i.con,.kch.con{color:#fff;text-shadow:0 0 16px var(--a)}.cur .kc i{font-size:21px}.cb{opacity:.8}.kl.nc .kc i{display:none}
.kt{cursor:pointer;border-radius:4px}.kt.on{color:var(--a);text-shadow:0 0 14px rgba(233,196,90,.35)}.kchl{gap:12px 20px}.kch{color:var(--a);font-weight:600;font-size:19px;padding:3px 0}.fg-h{display:flex;justify-content:space-between;align-items:center}.fg-n{font:700 38px/1.1 system-ui}.fg-d{display:flex;align-items:center;justify-content:center;gap:8px;min-height:150px}.fg-s{background:#fff;color:#111;border-radius:16px;padding:12px;line-height:0}.fg-s .cd-none{line-height:1.4}.fg-s svg{max-width:100%;height:auto}.fg-d .anz-ib{font-size:34px;line-height:1}.fg-c{text-align:center;color:var(--mu)}.fg-t{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}.fg-t span{background:#26272c;border-radius:999px;padding:5px 13px;font-weight:700}.fg-t .b{background:var(--a2);color:var(--a)}.anz-inst.c,.anz-row.c{justify-content:center}.anz-inst.c button{padding:7px 14px;font-size:14px}.anz-dgi,.anz-now{cursor:pointer}.anz-now b.lg{font-size:clamp(28px,7vw,54px)}.kgap{height:14px}
.anz-ed textarea{width:100%;min-height:52vh;background:#15161a;color:#eceae3;border:1px solid var(--ln);border-radius:12px;padding:12px;font:15px/1.5 ui-monospace,Menlo,monospace}.anz-ed code{background:#1d1e22;padding:1px 5px;border-radius:5px}
.anz-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:6px}.gm{display:grid;grid-template-columns:22px repeat(4,1fr);gap:3px;align-items:stretch}.gn{font-size:10.5px;color:var(--mu);align-self:center}
.gb{min-height:46px;text-align:center;border:1px solid var(--ln);background:#16171b;border-radius:8px;font-weight:800;font-size:15px;padding:2px}.gb.b1{border-left:2px solid #4a4b52}.gb em{font-style:normal;color:var(--mu);font-weight:600;font-size:12px}.gb.chg{color:var(--a)}.gb.on{background:var(--a);color:#14110a;border-color:var(--a)}.gb.on em{color:#14110a}
.anz-blocks{display:flex;flex-wrap:wrap;gap:5px}.gk{border:1px solid var(--ln);background:#16171b;border-radius:10px;padding:6px 10px;display:flex;flex-direction:column;align-items:flex-start;min-width:58px}.gk b{font-size:16px}.gk small{font-size:10.5px;color:var(--mu)}.gk.nc{opacity:.45}
.anz-h4{margin:18px 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--mu)}
.anz-dgs{display:flex;flex-wrap:wrap;gap:8px}.anz-dgi{background:#fff;color:#111;border-radius:12px;padding:6px 6px 4px;display:flex;flex-direction:column;align-items:center}.anz-dgi b{font-size:13px}
.anz-mix{display:grid;gap:6px;margin-bottom:12px}.mx{display:grid;grid-template-columns:30px minmax(80px,1fr) 34px 34px minmax(90px,2fr) 44px;gap:8px;align-items:center;background:#16171b;border:1px solid var(--ln);border-radius:14px;padding:10px 12px}
.mx-i{font-size:20px}.mx-n{font-size:15px}.mx-b{height:32px;border-radius:8px;border:1px solid var(--ln);background:none;font-weight:800}.mx-b.on{background:#f28b7f;color:#111;border-color:#f28b7f}.mx-b.s.on{background:var(--a);border-color:var(--a)}.mx.off .mx-n,.mx.off .mx-i{opacity:.4}.mx input{width:100%;accent-color:var(--a)}.mx-v{font-size:12px;color:var(--mu);text-align:right}
.anz-card{max-width:620px;margin:24px auto;background:#16171b;border:1px solid var(--ln);border-radius:18px;padding:20px}.anz-card.in{margin:10px 0}.anz-card h3{margin:0 0 10px}.anz-card ul{padding-left:4px;list-style:none;display:grid;gap:8px;margin:0 0 16px}.anz-card small{display:block;color:var(--mu);margin-top:8px}
.anz-spin{width:28px;height:28px;border:3px solid var(--ln);border-top-color:var(--a);border-radius:50%;animation:anzs 1s linear infinite;margin-bottom:10px}@keyframes anzs{to{transform:rotate(360deg)}}
.anz-tr{border-top:1px solid var(--ln);background:#131418;padding:8px 14px calc(env(safe-area-inset-bottom) + 8px)}
.tr-seek{display:flex;gap:10px;align-items:center;font-size:12.5px;color:var(--mu);max-width:980px;margin:0 auto}.tr-seek input{flex:1;accent-color:var(--a)}
.tr-ctl{display:flex;gap:8px;align-items:center;justify-content:center;max-width:980px;margin:6px auto 0;flex-wrap:wrap}.tr-ctl button,.tr-ctl select{border:1px solid var(--ln);background:#1a1b1f;color:inherit;border-radius:999px;padding:7px 12px;font:inherit;font-size:13.5px}
.tr-pp{width:54px;height:54px;border-radius:50%!important;background:var(--a)!important;color:#14110a!important;font-size:22px!important;border:0!important;padding:0!important}#tr-loop.on{background:var(--a2);color:var(--a);border-color:var(--a)}
.anz-scrim{position:absolute;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;z-index:2}.anz-sh{background:#18191d;border:1px solid var(--ln);border-radius:20px 20px 0 0;padding:18px 18px calc(env(safe-area-inset-bottom) + 18px);width:min(560px,100%);display:grid;gap:12px}.anz-sh h3{margin:0}.anz-ex{display:grid;gap:8px}.anz-ex .anz-b{justify-content:flex-start;border-radius:14px;padding:11px 14px}
@media (max-width:560px){.anz-now{min-height:84px;padding:8px 10px;grid-template-columns:1fr auto}.anz-now b{font-size:44px}.anz-now b.lg{font-size:29px}.anz-dg svg{max-height:84px}.anz-nx{padding:8px 10px}.anz-nx b{font-size:26px}.anz-body{padding:10px 10px 16px}.anz-stk{top:-10px;margin:-10px -10px 0;padding:10px 10px 6px}.anz-acts .anz-b span{display:none}.mx{grid-template-columns:26px 1fr 32px 32px;grid-template-rows:auto auto}.mx input{grid-column:1/4}.mx-v{grid-column:4}.tr-ctl select{max-width:150px}}
`; document.head.appendChild(st);
})();
