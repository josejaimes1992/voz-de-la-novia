/* Voz de la Novia — Instrumentos: guitarra para rasguear y teclado para ver y tocar acordes.
   Sonidos grabados: FluidR3_GM (Frank Wen), CC BY 3.0, preparados por midi-js-soundfonts (Benjamin Gleitzman).
   Posiciones de guitarra: chords-db (MIT), las mismas de los diagramas de la app. */
"use strict";
(function () {
const SH = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], FL = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const LA = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'], LAF = ['Do', 'Reb', 'Re', 'Mib', 'Mi', 'Fa', 'Solb', 'Sol', 'Lab', 'La', 'Sib', 'Si'];
const FLATR = new Set([5, 10, 3, 8, 1]);                       // Fa, Sib, Mib, Lab, Reb se escriben con bemol
const nm = (pc, root) => { const flat = FLATR.has(((root ?? pc) % 12 + 12) % 12); const L = (typeof V !== 'undefined' && V.latin) ? (flat ? LAF : LA) : (flat ? FL : SH); return L[((pc % 12) + 12) % 12]; };
const TYPES = [['', 'Mayor'], ['m', 'menor'], ['7', '7'], ['m7', 'm7'], ['maj7', 'maj7'], ['sus4', 'sus4'], ['sus2', 'sus2'], ['6', '6'], ['m6', 'm6'], ['9', '9'], ['add9', 'add9'], ['7sus4', '7sus4'], ['dim', 'dim'], ['m7b5', 'm7♭5'], ['aug', 'aum']];
const OPEN = [40, 45, 50, 55, 59, 64];                         // Mi La Re Sol Si Mi (6.ª a 1.ª)
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- sonido: muestras reales + un poco de sala ---------- */
let CTX = null, OUT = null, REV = null; const BANK = {}, BUF = {}, VOICE = {};
function ctx() {
  if (CTX) return CTX; const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; CTX = new C({ latencyHint: 'interactive' });
  const comp = CTX.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.2;
  OUT = CTX.createGain(); OUT.gain.value = 0.9; const dry = CTX.createGain(); dry.gain.value = 1; const wet = CTX.createGain(); wet.gain.value = 0.22;
  REV = CTX.createConvolver(); REV.buffer = room(CTX, 1.9);
  /* la caja de la guitarra: un poco más de cuerpo en los medios graves */
  const body = CTX.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 220; body.Q.value = 0.9; body.gain.value = 2.5;
  const air = CTX.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 6500; air.gain.value = -2;
  OUT.connect(body); body.connect(air); air.connect(dry); air.connect(REV); REV.connect(wet); dry.connect(comp); wet.connect(comp); comp.connect(CTX.destination);
  return CTX;
}
function room(c, secs) { const len = Math.floor(c.sampleRate * secs), b = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) { const t = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) * (i < 120 ? i / 120 : 1); } } return b; }
function bank(name) { if (!BANK[name]) BANK[name] = fetch('/sonidos/' + name + '.json?v=1').then(r => r.json()).then(j => j.notas).catch(() => { delete BANK[name]; return null; }); return BANK[name]; }
async function buf(name, m) {
  const k = name + ':' + m; if (BUF[k]) return BUF[k];
  BUF[k] = (async () => { const N = await bank(name); if (!N) return null; let src = m, rate = 1;
    if (!N[m]) { const ks = Object.keys(N).map(Number); src = ks.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a); rate = Math.pow(2, (m - src) / 12); }
    const bin = Uint8Array.from(atob(N[src]), ch => ch.charCodeAt(0)).buffer; const ab = await new Promise((ok, no) => ctx().decodeAudioData(bin, ok, no)); return { ab, rate }; })().catch(() => null);
  return BUF[k];
}
async function hit(name, m, when, vel, voice, len) {
  const c = ctx(); if (!c) return; if (c.state !== 'running') await c.resume().catch(() => {});
  const b = await buf(name, m); if (!b) return; const t = Math.max(c.currentTime + 0.005, when || 0);
  if (voice && VOICE[voice]) { const v = VOICE[voice]; try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.025); v.s.stop(t + 0.2); } catch {} }
  const s = c.createBufferSource(); s.buffer = b.ab; s.playbackRate.value = b.rate; const g = c.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.004); if (len) { g.gain.setTargetAtTime(0, t + len, 0.3); }
  s.connect(g); g.connect(OUT); s.start(t); s.stop(t + (len ? len + 2 : 6));
  if (voice) VOICE[voice] = { s, g };
}
function stopAll(fast) { if (!CTX) return; const t = CTX.currentTime; for (const k in VOICE) { const v = VOICE[k]; try { v.g.gain.setTargetAtTime(0, t, fast ? 0.02 : 0.12); v.s.stop(t + 1); } catch {} delete VOICE[k]; } }
const jit = (a) => (Math.random() * 2 - 1) * a;

/* ---------- acordes ---------- */
const I = { inst: 'guitar', tone: 'guitarra', r: 7, s: '', b: null, vi: 0, frets: null, keys: null, bpm: 84, loop: 0, open: false };
function guitarShapes() { return window.Acordes && Acordes.ready() ? Acordes.positions('guitar', I.r, I.s, I.b) : []; }
/* trastes reales de la posición (-1 = no se toca) */
function shapeFrets() { const ps = guitarShapes(); if (!ps.length) return null; const p = ps[((I.vi % ps.length) + ps.length) % ps.length];
  const base = p[2] || 1; return [...p[0]].map(c => { const f = c === 'x' ? -1 : (c >= 'a' ? c.charCodeAt(0) - 87 : Number(c)); return f > 0 && base > 1 ? f + base - 1 : f; }); }
function shapeFingers() { const ps = guitarShapes(); if (!ps.length) return null; const p = ps[((I.vi % ps.length) + ps.length) % ps.length]; return [...String(p[1] || '')].map(Number); }
function curFrets() { return I.frets || shapeFrets() || [-1, -1, -1, -1, -1, -1]; }
function chordPcs() { const iv = window.Acordes ? Acordes.intervals(I.s) : [0, 4, 7]; const s = new Set(iv.map(i => (I.r + i) % 12)); if (I.b != null) s.add(I.b); return s; }
function pianoNotes() { if (I.keys) return [...I.keys].sort((a, b) => a - b);
  const iv = window.Acordes ? Acordes.intervals(I.s) : [0, 4, 7]; const base = 60 + I.r - (I.r > 7 ? 12 : 0); const n = iv.map(i => base + i);
  n.unshift((I.b != null ? I.b : I.r) + 48 - (((I.b != null ? I.b : I.r)) > 7 ? 12 : 0)); return n; }
const label = () => nm(I.r, I.r) + (TYPES.find(t => t[0] === I.s)?.[0] ?? I.s) + (I.b != null && I.b !== I.r ? '/' + nm(I.b, I.r) : '');
/* nombre del acorde a partir de las notas que toques tú */
function detect(notes) {
  if (!notes.length) return ''; const low = Math.min(...notes) % 12; const set = new Set(notes.map(n => n % 12)); if (set.size === 1) return nm(low, low);
  let best = null;
  for (const r of set) for (const [suf] of TYPES) { const tp = new Set(Acordes.intervals(suf).map(i => (r + i) % 12)); let miss = 0, extra = 0;
    tp.forEach(x => { if (!set.has(x)) miss++; }); set.forEach(x => { if (!tp.has(x)) extra++; });
    const sc = miss * 3 + extra * 2 + (r === low ? 0 : 0.5) + suf.length * 0.05; if (!best || sc < best.sc) best = { sc, r, suf, miss, extra }; }
  if (!best || best.miss > 1 || best.extra > 1) return '¿?';
  return nm(best.r, best.r) + best.suf + (low !== best.r ? '/' + nm(low, best.r) : '');
}

/* ---------- tocar ---------- */
const tone = () => I.inst === 'piano' ? 'piano' : I.tone;
function strum(dir, opts = {}) {
  const c = ctx(); if (!c) return; const f = curFrets(); const t0 = c.currentTime + 0.02; const down = dir !== 'up';
  let idx = [0, 1, 2, 3, 4, 5].filter(i => f[i] >= 0); if (!down) idx = idx.reverse().filter((i, k) => k < 4 || i >= 3);   // hacia arriba: solo las agudas
  const gap = (opts.gap ?? (down ? 0.017 : 0.012)) * (opts.slow ? 3 : 1); const vel0 = opts.vel ?? (down ? 0.9 : 0.62);
  idx.forEach((s, k) => hit(tone(), OPEN[s] + f[s], t0 + k * gap + jit(0.003), vel0 * (1 + jit(0.08)) * (down && k === 0 ? 1.05 : 1), 's' + s)); flash(idx, down);
}
function arpeggio() { const c = ctx(); if (!c) return; const f = curFrets(); const t0 = c.currentTime + 0.03; const idx = [0, 1, 2, 3, 4, 5].filter(i => f[i] >= 0);
  const seq = [idx[0], ...idx.slice(2), idx[1], ...idx.slice(2).reverse()].filter(x => x != null); seq.forEach((s, k) => hit(tone(), OPEN[s] + f[s], t0 + k * 0.19, 0.72, 's' + s)); }
function pluckString(s, vel = 0.85) { const f = curFrets(); if (f[s] < 0) return; hit(tone(), OPEN[s] + f[s], 0, vel, 's' + s); flash([s], true); }
function playPiano(arp) { const c = ctx(); if (!c) return; const n = pianoNotes(); const t0 = c.currentTime + 0.02; stopAll(true);
  n.forEach((m, k) => hit('piano', m, t0 + (arp ? k * 0.16 : k * 0.008), k === 0 ? 0.55 : 0.5, 'p' + m, arp ? 2.8 : 2.4)); keyFlash(n); }
/* ritmo de rasgueo: ↓ ↓↑ ↑↓↑ (el más usado en alabanzas) */
const PATTERN = [['down', 0], ['down', 1], ['up', 1.5], ['up', 2.5], ['down', 3], ['up', 3.5]];
let LOOP = null;
function loopStart() { loopStop(); const c = ctx(); if (!c) return; let bar = c.currentTime + 0.05; I.loop = 1;
  const tick = () => { const beat = 60 / I.bpm; while (bar < c.currentTime + 0.25) { for (const [d, at] of PATTERN) { const when = bar + at * beat; setTimeout(() => { if (I.loop) strum(d, { vel: d === 'down' ? (at === 0 ? 0.95 : 0.78) : 0.55 }); }, Math.max(0, (when - c.currentTime) * 1000)); } bar += 4 * beat; } };
  tick(); LOOP = setInterval(tick, 120); paint(); }
function loopStop() { if (LOOP) clearInterval(LOOP); LOOP = null; I.loop = 0; }

/* ---------- pantalla ---------- */
function shell() { let r = document.getElementById('ins'); if (!r) { r = document.createElement('div'); r.id = 'ins'; r.className = 'ins'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Instrumentos'); document.body.appendChild(r); } document.documentElement.classList.add('ins-open'); return r; }
function paint() {
  if (!I.open) return; const root = shell(); const lab = I.frets ? (detect(curFrets().map((f, s) => f >= 0 ? OPEN[s] + f : null).filter(x => x != null)) || '—') : I.keys ? (detect([...I.keys]) || '—') : label();
  const pcs = I.inst === 'piano' ? [...new Set(pianoNotes().map(n => n % 12))] : [...new Set(curFrets().map((f, s) => f >= 0 ? (OPEN[s] + f) % 12 : null).filter(x => x != null))];
  const n = guitarShapes().length;
  root.innerHTML = `<header class="ins-top"><b>🎸 Instrumentos</b><div class="ins-seg">${[['guitar', 'Guitarra'], ['piano', 'Teclado']].map(([k, t]) => `<button class="${I.inst === k ? 'on' : ''}" data-ins="inst" data-v="${k}">${t}</button>`).join('')}</div><button class="ins-x" data-ins="close" aria-label="Cerrar">✕</button></header>
  <div class="ins-body">
    <section class="ins-ch"><div class="ins-name"><small>${I.frets || I.keys ? 'Tu acorde' : 'Acorde'}</small><b>${e(lab)}</b><span>${pcs.map(p => e(nm(p, I.r))).join(' · ')}</span></div>
      <div class="ins-pick"><input id="ins-q" placeholder="Escribe un acorde: G, Em, D/F#, C7…" autocomplete="off" autocapitalize="characters" value="">
        <div class="ins-roots">${SH.map((_, i) => `<button class="${!I.frets && !I.keys && I.r === i ? 'on' : ''}" data-ins="root" data-v="${i}">${e(nm(i, i))}</button>`).join('')}</div>
        <div class="ins-types">${TYPES.map(([s, t]) => `<button class="${!I.frets && !I.keys && I.s === s ? 'on' : ''}" data-ins="type" data-v="${e(s)}">${e(t)}</button>`).join('')}
          <label class="ins-bass">Bajo <select data-ins="bass"><option value="">—</option>${SH.map((_, i) => `<option value="${i}" ${I.b === i ? 'selected' : ''}>${e(nm(i, I.r))}</option>`).join('')}</select></label></div></div></section>
    ${I.inst === 'piano' ? pianoHtml() : guitarHtml(n)}
    <p class="ins-foot">Sonidos grabados de guitarra y piano: FluidR3 (CC BY 3.0).</p>
  </div>`;
}
function guitarHtml(n) {
  const f = curFrets(), fi = I.frets ? null : shapeFingers(); const used = f.filter(x => x > 0); let start = used.length ? Math.min(...used) : 1; if (Math.max(0, ...used) <= 4) start = 1; const cols = 5;
  const strings = [5, 4, 3, 2, 1, 0];          // arriba la 1.ª (Mi aguda), como en las tablaturas
  const W = 100 / (cols + 0.6); let cells = '';
  strings.forEach((s, row) => {
    cells += `<div class="gs-row" data-s="${s}"><button class="gs-open ${f[s] === 0 ? 'o' : f[s] < 0 ? 'x' : ''}" data-ins="sopen" data-s="${s}" title="Al aire / no tocar">${f[s] < 0 ? '✕' : f[s] === 0 ? '○' : ''}<i>${e(nm(OPEN[s] % 12, 4))}</i></button>`;
    for (let c = 0; c < cols; c++) { const fret = start + c; const on = f[s] === fret; cells += `<button class="gs-c${on ? ' on' : ''}" data-ins="fret" data-s="${s}" data-f="${fret}">${on ? `<b>${fi && fi[s] ? fi[s] : ''}</b><em>${e(nm(OPEN[s] + fret, I.r))}</em>` : ''}</button>`; }
    cells += `</div>`; });
  return `<section class="gtr"><div class="gtr-neck"><div class="gtr-frets"><span></span>${Array.from({ length: cols }, (_, c) => `<span>${start + c}</span>`).join('')}</div><div class="gtr-grid${start === 1 ? ' nut' : ''}">${cells}</div></div>
      <div class="gtr-hole" id="gtr-hole" aria-label="Pasa el dedo por aquí para rasguear">${strings.map(s => `<i class="st st${s}" data-s="${s}"></i>`).join('')}<span>Pasa el dedo<br>para rasguear</span></div></section>
    <div class="ins-row"><button class="ins-b pri" data-ins="down">↓ Rasgueo</button><button class="ins-b" data-ins="up">↑</button><button class="ins-b" data-ins="arp">Arpegio</button>
      <button class="ins-b ${I.loop ? 'on' : ''}" data-ins="loop">${I.loop ? '⏸ Parar ritmo' : '▶ Ritmo ↓ ↓↑ ↑↓↑'}</button><label class="ins-bpm">${I.bpm} bpm <input type="range" min="56" max="140" value="${I.bpm}" data-ins="bpm"></label></div>
    <div class="ins-row">${!I.frets && n > 1 ? `<button class="ins-b" data-ins="vi" data-d="-1">‹</button><span class="ins-mut">Posición ${(((I.vi % n) + n) % n) + 1} de ${n}</span><button class="ins-b" data-ins="vi" data-d="1">›</button>` : ''}
      <div class="ins-seg sm">${[['guitarra', 'Acero'], ['guitarra-nylon', 'Nylon']].map(([k, t]) => `<button class="${I.tone === k ? 'on' : ''}" data-ins="tone" data-v="${k}">${t}</button>`).join('')}</div>
      ${I.frets ? `<button class="ins-b" data-ins="reset">↺ Volver a ${e(label())}</button>` : `<span class="ins-mut">Toca los trastes para armar tu propio acorde</span>`}</div>`;
}
function pianoHtml() {
  const lo = innerWidth < 640 ? 48 : 48, hi = innerWidth < 640 ? 72 : 84; const notes = pianoNotes(); const on = new Set(notes); const pcs = chordPcs();
  const whites = []; for (let m = lo; m <= hi; m++) if (![1, 3, 6, 8, 10].includes(m % 12)) whites.push(m);
  const ww = 100 / whites.length; let k = '';
  whites.forEach((m, i) => { k += `<button class="pk w${on.has(m) ? ' on' : ''}" data-ins="key" data-m="${m}" style="left:${i * ww}%;width:${ww}%"><em>${on.has(m) ? e(nm(m, I.r)) : m % 12 === 0 ? e(nm(0, 0)) + (m / 12 - 1) : ''}</em></button>`; });
  whites.forEach((m, i) => { const b = m + 1; if (b <= hi && [1, 3, 6, 8, 10].includes(b % 12)) k += `<button class="pk b${on.has(b) ? ' on' : ''}" data-ins="key" data-m="${b}" style="left:${(i + 1) * ww - ww * 0.32}%;width:${ww * 0.64}%"><em>${on.has(b) ? e(nm(b, I.r)) : ''}</em></button>`; });
  return `<section class="pno"><div class="pno-k">${k}</div></section>
    <div class="ins-row"><button class="ins-b pri" data-ins="pplay">▶ Tocar acorde</button><button class="ins-b" data-ins="parp">Arpegio</button>
      ${I.keys ? `<button class="ins-b" data-ins="reset">↺ Volver a ${e(label())}</button>` : `<button class="ins-b" data-ins="inv" data-d="1">Inversión ↻</button><span class="ins-mut">Toca las teclas para armar tu propio acorde</span>`}</div>`;
}
let flashT = 0;
function flash(idx, down) { const h = document.getElementById('gtr-hole'); if (!h) return; idx.forEach((s, k) => { const el = h.querySelector('.st' + s); if (el) { setTimeout(() => { el.classList.remove('vib'); void el.offsetWidth; el.classList.add('vib'); }, k * 16); } }); }
function keyFlash(n) { n.forEach(m => { const el = document.querySelector(`.pk[data-m="${m}"]`); if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); } }); }
function setChord(r, s, b) { I.r = r; I.s = s; I.b = b; I.vi = 0; I.frets = null; I.keys = null; I.inv = 0; paint(); prewarm(); }
function prewarm() { const f = curFrets(); f.forEach((x, s) => { if (x >= 0) buf(tone(), OPEN[s] + x); }); }

function open(opts = {}) {
  I.open = true; if (opts.inst) I.inst = opts.inst === 'piano' ? 'piano' : 'guitar';
  if (opts.r != null) { I.r = +opts.r; I.s = opts.s || ''; I.b = opts.b === '' || opts.b == null ? null : +opts.b; I.vi = 0; I.frets = null; I.keys = null; }
  ctx(); bank(tone()); if (window.Acordes) Acordes.load().then(() => { paint(); prewarm(); }); paint(); history.pushState({ ins: 1 }, '');
}
function close(fromPop) { if (!I.open) return; loopStop(); stopAll(); I.open = false; const r = document.getElementById('ins'); if (r) r.remove(); document.documentElement.classList.remove('ins-open'); if (!fromPop && history.state && history.state.ins) history.back(); }
window.addEventListener('popstate', () => { if (I.open) close(true); });
window.Instrumentos = { open, close };

/* ---------- eventos ---------- */
document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('[data-ins]'); if (!b) return; const k = b.dataset.ins;
  if (k === 'open' && !I.open) { ev.preventDefault(); const d = b.dataset; if (typeof closeModal === 'function' && b.closest('#modal-root')) closeModal(); return open({ r: d.r, s: d.s, b: d.b }); }
  if (!I.open || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
  switch (k) {
    case 'close': return close();
    case 'inst': loopStop(); I.inst = b.dataset.v; bank(tone()); paint(); prewarm(); return;
    case 'tone': I.tone = b.dataset.v; bank(I.tone); paint(); prewarm(); return strum('down');
    case 'root': setChord(+b.dataset.v, I.frets || I.keys ? '' : I.s, null); return I.inst === 'piano' ? playPiano() : strum('down');
    case 'type': setChord(I.r, b.dataset.v, I.b); return I.inst === 'piano' ? playPiano() : strum('down');
    case 'down': return strum('down'); case 'up': return strum('up'); case 'arp': return arpeggio();
    case 'loop': if (I.loop) { loopStop(); paint(); } else loopStart(); return;
    case 'vi': I.vi += +b.dataset.d; paint(); prewarm(); return strum('down');
    case 'reset': I.frets = null; I.keys = null; paint(); return I.inst === 'piano' ? playPiano() : strum('down');
    case 'fret': { const s = +b.dataset.s, f = +b.dataset.f; const cur = curFrets().slice(); cur[s] = cur[s] === f ? 0 : f; I.frets = cur; paint(); return pluckString(s); }
    case 'sopen': { const s = +b.dataset.s; const cur = curFrets().slice(); cur[s] = cur[s] < 0 ? 0 : cur[s] === 0 ? -1 : 0; I.frets = cur; paint(); if (cur[s] >= 0) pluckString(s); return; }
    case 'pplay': return playPiano(false); case 'parp': return playPiano(true);
    case 'inv': { const n = pianoNotes(); const bass = n[0], up = n.slice(1); I.inv = ((I.inv || 0) + 1) % up.length; const rot = up.map((m, i) => i < I.inv ? m + 12 : m); I.keys = new Set([bass, ...rot]); paint(); return playPiano(); }
    case 'key': { const m = +b.dataset.m; const set = new Set(pianoNotes()); if (I.keys == null) I.keys = new Set(); else I.keys = new Set(I.keys);
      if (!I.keys.size) I.keys = new Set(); if (I.keys.has(m)) I.keys.delete(m); else { I.keys.add(m); hit('piano', m, 0, 0.55, 'p' + m, 2.2); }
      if (!I.keys.size) I.keys = null; paint(); return; }
  }
});
document.addEventListener('change', ev => { const t = ev.target; if (!I.open || !t.dataset) return;
  if (t.dataset.ins === 'bass') { setChord(I.r, I.s, t.value === '' ? null : +t.value); I.inst === 'piano' ? playPiano() : strum('down'); } });
document.addEventListener('input', ev => { const t = ev.target; if (!I.open || !t.dataset) return;
  if (t.dataset.ins === 'bpm') { I.bpm = +t.value; const l = t.closest('label'); if (l) l.firstChild.textContent = I.bpm + ' bpm '; } });
document.addEventListener('keydown', ev => { if (!I.open) return; const t = ev.target;
  if (t.id === 'ins-q' && ev.key === 'Enter') { const a = typeof chordAttrs === 'function' ? chordAttrs(t.value.trim().replace(/^Do/i, 'C').replace(/^Re/i, 'D').replace(/^Mi/i, 'E').replace(/^Fa/i, 'F').replace(/^Sol/i, 'G').replace(/^La/i, 'A').replace(/^Si/i, 'B'), 0) : null;
    if (a) { setChord(a.r, a.s, a.b === '' ? null : a.b); I.inst === 'piano' ? playPiano() : strum('down'); } else if (typeof toast === 'function') toast('No entiendo ese acorde. Escríbelo como G, Em, D/F#, C7…'); return; }
  if (/INPUT|SELECT|TEXTAREA/.test(t.tagName)) return;
  if (ev.key === 'Escape') close(); else if (ev.key === 'ArrowDown' || ev.key === ' ') { ev.preventDefault(); I.inst === 'piano' ? playPiano() : strum('down'); } else if (ev.key === 'ArrowUp') { ev.preventDefault(); strum('up'); } });
/* rasgueo con el dedo o el mouse: cada cuerda suena al cruzarla */
let drag = null;
document.addEventListener('pointerdown', ev => { const h = ev.target.closest && ev.target.closest('#gtr-hole'); if (!h || !I.open) return; ev.preventDefault(); h.setPointerCapture && h.setPointerCapture(ev.pointerId); drag = { h, last: null, y: ev.clientY, t: performance.now() }; ctx(); cross(ev); });
document.addEventListener('pointermove', ev => { if (drag) cross(ev); });
document.addEventListener('pointerup', () => { drag = null; }); document.addEventListener('pointercancel', () => { drag = null; });
function cross(ev) { const r = drag.h.getBoundingClientRect(); const rows = 6; const y = Math.min(r.height - 1, Math.max(0, ev.clientY - r.top)); const row = Math.floor(y / (r.height / rows)); const s = 5 - row;
  if (drag.last === s) return; const now = performance.now(); const sp = Math.min(1, Math.abs(ev.clientY - drag.y) / Math.max(8, now - drag.t) / 1.5); drag.y = ev.clientY; drag.t = now;
  const from = drag.last; drag.last = s; const list = from == null ? [s] : (from < s ? range(from - 1, s) : range(from + 1, s));
  list.forEach((x, k) => setTimeout(() => pluckString(x, 0.55 + sp * 0.4), k * 8)); }
function range(a, b) { const o = []; if (a <= b) for (let i = a; i <= b; i++) o.push(i); else for (let i = a; i >= b; i--) o.push(i); return o.filter(i => i >= 0 && i <= 5); }

const st = document.createElement('style'); st.textContent = `
html.ins-open,html.ins-open body{overflow:hidden}
.ins{position:fixed;inset:0;z-index:9100;background:var(--bg,#0f1013);color:var(--ink,#eceae3);display:flex;flex-direction:column}
.ins button{font:inherit;color:inherit;cursor:pointer}
.ins-top{display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top) + 8px) 12px 8px;border-bottom:1px solid var(--line,#2a2b30)}
.ins-top b{font-size:17px;white-space:nowrap}.ins-x{margin-left:auto;background:none;border:0;font-size:20px;width:40px;height:40px;border-radius:50%}
.ins-seg{display:flex;gap:4px;background:var(--surface,#16171b);border:1px solid var(--line,#2a2b30);border-radius:999px;padding:3px}.ins-seg button{border:0;background:none;border-radius:999px;padding:6px 14px;font-weight:600;font-size:14px;color:var(--muted,#9a978d)}
.ins-seg button.on{background:var(--accent,#E9C45A);color:var(--accent-ink,#14110a)}.ins-seg.sm button{padding:4px 10px;font-size:13px}
.ins-body{flex:1;overflow:auto;padding:12px 14px calc(env(safe-area-inset-bottom) + 18px);max-width:1100px;width:100%;margin:0 auto;box-sizing:border-box}
.ins-ch{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start;margin-bottom:12px}
.ins-name{min-width:150px;background:var(--accent,#E9C45A);color:var(--accent-ink,#14110a);border-radius:18px;padding:10px 16px;display:flex;flex-direction:column}
.ins-name small{font-size:11px;text-transform:uppercase;letter-spacing:.08em;opacity:.75}.ins-name b{font:800 46px/1.05 Georgia,serif}.ins-name span{font-size:13px;font-weight:600;opacity:.85}
.ins-pick{flex:1;min-width:260px;display:grid;gap:8px}.ins-pick input{background:var(--surface,#16171b);color:inherit;border:1px solid var(--line,#2a2b30);border-radius:12px;padding:9px 12px;font:inherit}
.ins-roots,.ins-types{display:flex;flex-wrap:wrap;gap:5px;align-items:center}.ins-roots button,.ins-types button{border:1px solid var(--line,#2a2b30);background:var(--surface,#16171b);border-radius:10px;padding:6px 10px;font-weight:700;font-size:14px;min-width:44px}
.ins-roots button.on,.ins-types button.on{background:var(--ink,#eceae3);color:var(--bg,#111);border-color:var(--ink,#eceae3)}
.ins-bass{font-size:13px;color:var(--muted,#9a978d);display:flex;gap:6px;align-items:center}.ins-bass select{background:var(--surface,#16171b);color:inherit;border:1px solid var(--line,#2a2b30);border-radius:8px;padding:5px}
.gtr{display:flex;gap:0;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.35);user-select:none;touch-action:none}
.gtr-neck{flex:1;background:linear-gradient(#3b2416,#2a170d);padding:6px 0 8px;position:relative}
.gtr-frets{display:grid;grid-template-columns:46px repeat(5,minmax(0,1fr));font-size:11px;color:#d9c3a1;opacity:.8}.gtr-frets span{text-align:center}
.gtr-grid{display:grid;gap:0}.gs-row{display:grid;grid-template-columns:46px repeat(5,minmax(0,1fr));height:44px;position:relative}
.gs-row::before{content:"";position:absolute;left:0;right:0;top:50%;height:var(--th,2px);background:linear-gradient(#f3ead6,#a99a7d);box-shadow:0 1px 1px rgba(0,0,0,.5);z-index:0}
.gs-row[data-s="0"]{--th:4px}.gs-row[data-s="1"]{--th:3.4px}.gs-row[data-s="2"]{--th:3px}.gs-row[data-s="3"]{--th:2.4px}.gs-row[data-s="4"]{--th:1.8px}.gs-row[data-s="5"]{--th:1.4px}
.gs-c{position:relative;z-index:1;background:none;border:0;border-right:3px solid #c9c2b2;display:grid;place-items:center;padding:0}.gs-open{border-right:3px solid #c9c2b2!important}.gtr-grid.nut .gs-open{border-right:8px solid #efe7d3!important}
.gs-c.on b{width:30px;height:30px;border-radius:50%;background:var(--accent,#E9C45A);color:#14110a;display:grid;place-items:center;font:800 15px system-ui;box-shadow:0 2px 6px rgba(0,0,0,.5)}
.gs-c em{position:absolute;bottom:-2px;font-style:normal;font-size:10px;color:#f3e3bf;opacity:.85}.gs-c:not(.on):hover::after{content:"";width:22px;height:22px;border-radius:50%;background:rgba(233,196,90,.25)}
.gs-open{position:relative;z-index:1;background:none;border:0;padding:0;color:#f3e3bf;font-weight:800;font-size:16px;display:flex;align-items:center;justify-content:flex-start;gap:4px;padding-left:6px!important}.gs-open i{font-style:normal;font-size:11px;opacity:.75;background:#2a170d;padding:0 2px;border-radius:3px}.gs-open.x{color:#f28b7f}
.gtr-hole{width:30%;min-width:120px;position:relative;background:radial-gradient(circle at 38% 50%,#0d0806 0 34%,#5a3a20 35% 37%,#c79a5e 38% 100%);display:grid;grid-template-rows:repeat(6,1fr);padding:30px 0 8px;cursor:grab}
.gtr-hole .st{display:block;align-self:center;height:var(--th,2px);background:linear-gradient(#f3ead6,#a99a7d);box-shadow:0 1px 1px rgba(0,0,0,.6)}
.gtr-hole .st0{--th:4px}.gtr-hole .st1{--th:3.4px}.gtr-hole .st2{--th:3px}.gtr-hole .st3{--th:2.4px}.gtr-hole .st4{--th:1.8px}.gtr-hole .st5{--th:1.4px}
.gtr-hole .st.vib{animation:vib .5s ease-out}@keyframes vib{0%{transform:translateY(0)}15%{transform:translateY(-2px)}30%{transform:translateY(2px)}45%{transform:translateY(-1.4px)}60%{transform:translateY(1px)}100%{transform:none}}
.gtr-hole span{position:absolute;right:8px;bottom:6px;font-size:10.5px;color:#2a170d;font-weight:800;text-align:right;opacity:.75;line-height:1.2}
.ins-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:12px 0 0}.ins-b{border:1px solid var(--line,#2a2b30);background:var(--surface,#16171b);border-radius:999px;padding:9px 16px;font-weight:700;font-size:14.5px}
.ins-b.pri{background:var(--accent,#E9C45A);color:var(--accent-ink,#14110a);border-color:var(--accent,#E9C45A);font-size:16px;padding:10px 20px}.ins-b.on{outline:2px solid var(--accent,#E9C45A)}
.ins-bpm{font-size:13px;color:var(--muted,#9a978d);display:flex;gap:6px;align-items:center}.ins-bpm input{width:110px;accent-color:var(--accent,#E9C45A)}.ins-mut{font-size:13px;color:var(--muted,#9a978d)}
.pno{position:relative;height:210px;border-radius:14px;overflow:hidden;background:#111;padding:8px 6px 6px;box-shadow:0 10px 30px rgba(0,0,0,.35);user-select:none;touch-action:manipulation}.pno-k{position:relative;height:100%}
.pk{position:absolute;top:0;border:0;padding:0;display:flex;align-items:flex-end;justify-content:center}.pk em{font-style:normal;font-weight:800;font-size:12px;margin-bottom:8px}
.pk.w{height:100%;background:linear-gradient(#fdfcf8,#e9e4d8);border:1px solid #9b958a;border-radius:0 0 7px 7px;color:#555;z-index:1}
.pk.b{height:60%;background:linear-gradient(#2b2b2b,#090909);border-radius:0 0 5px 5px;z-index:2;color:#f5e6bf;box-shadow:0 2px 3px rgba(0,0,0,.6)}
.pk.w.on{background:linear-gradient(#fff3cf,#E9C45A);color:#2a2008}.pk.b.on{background:linear-gradient(#a8873a,#6d5317)}
.pk.hit{filter:brightness(.88)}.ins-foot{font-size:11.5px;color:var(--muted,#9a978d);margin-top:16px}
@media (max-width:640px){.ins-name b{font-size:38px}.gs-row{height:40px}.gtr-hole{width:26%;min-width:86px}.pno{height:170px}.ins-roots button,.ins-types button{min-width:38px;padding:6px 8px}}
`; document.head.appendChild(st);
})();
