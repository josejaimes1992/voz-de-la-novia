/* Voz de la Novia — poner acordes tocando la letra (sin escribir corchetes) */
"use strict";
const PL={li:null,pos:null,root:7,q:'',bass:null,existing:null};
/* Tipos de acorde agrupados: de lo básico a lo más elaborado */
const PL_QG=[
  ['Básicos',[['','Mayor'],['m','menor'],['7','7'],['m7','m7'],['maj7','maj7']]],
  ['Suspendidos',[['sus2','sus2'],['sus4','sus4'],['7sus4','7sus4'],['5','5 (quinta)']]],
  ['Con color',[['add9','add9'],['madd9','m(add9)'],['6','6'],['m6','m6'],['69','6/9'],['9','9'],['m9','m9'],['maj9','maj9'],['11','11'],['m11','m11'],['13','13']]],
  ['Tensión',[['dim','dim (°)'],['dim7','dim7'],['m7b5','m7b5 (ø)'],['aug','aug (+)'],['mmaj7','m(maj7)'],['7b9','7b9'],['7#9','7#9']]]
];
const PL_QUAL=PL_QG.flatMap(g=>g[1]);

/* Recorre una línea y devuelve palabras con su posición en el texto y los acordes que tienen delante */
function plWords(line){
  const toks=[]; let i=0, cur=null;
  while(i<line.length){
    if(line[i]==='['){ const j=line.indexOf(']',i); if(j<0){ i++; continue; }
      const join=!!(cur&&cur.text); if(cur) toks.push(cur);
      cur={pos:i,chord:{text:line.slice(i+1,j),start:i,end:j+1},text:'',join}; i=j+1; continue; }
    if(/\s/.test(line[i])){ if(cur){ toks.push(cur); cur=null; } i++; continue; }
    if(!cur) cur={pos:i,chord:null,text:'',join:false};
    cur.text+=line[i]; i++;
  }
  if(cur) toks.push(cur);
  return toks;
}
function plRender(){
  const ta=edTA(), pv=$('#e-prev'); if(!ta||!pv) return;
  const k=parseKey($('#e-key').value); const flat=useFlatFor(k,0);
  const lines=ta.value.split('\n');
  let html='<p class="muted" style="margin:0 0 10px;font-size:13px"><b>Toca la sílaba</b> donde cambia el acorde y elígelo. ⚡ <b>Rápido:</b> doble clic (o mantén presionado en el teléfono) y escribe <b>C</b> o <b>Do</b> + Enter; <b>Tab</b> pasa a la palabra siguiente.</p><div class="placer">';
  lines.forEach((line,li)=>{
    if(/^\s*#/.test(line)){ html+=`<div class="pl-sec"><span>${esc(line.replace(/^\s*#+\s*/,''))}</span><span class="pl-sa"><button type="button" data-act="sec-dup" data-li="${li}" title="Repetir esta parte al final">⧉ Repetir</button><button type="button" data-act="sec-up" data-li="${li}" title="Subir">↑</button><button type="button" data-act="sec-down" data-li="${li}" title="Bajar">↓</button><button type="button" data-act="sec-del" data-li="${li}" title="Quitar esta parte">✕</button></span></div>`; return; }
    if(!line.trim()){ html+='<div class="pl-gap"></div>'; return; }
    const ws=plWords(line);
    html+='<div class="pl-ln">'+ws.map(w=>{
      const c=w.chord?esc(fmtChord(w.chord.text,0,flat,V.latin)):'';
      const t0=w.chord?w.chord.end:w.pos; /* cada letra se puede tocar: el acorde queda justo en esa sílaba */
      const inner=[...w.text].map((ch,k)=>`<i data-pos="${k===0?w.pos:t0+k}">${esc(ch)}</i>`).join('');
      return `<button type="button" class="pl-w${w.chord?' has':''}${w.join?' join':''}" data-act="pl-pick" data-li="${li}" data-pos="${w.pos}"><span class="pl-c">${c||'+'}</span><span class="pl-t">${inner||'&nbsp;'}</span></button>`;
    }).join('')+`<button type="button" class="pl-w end" data-act="pl-pick" data-li="${li}" data-pos="${line.length}" aria-label="Acorde al final de la línea"><span class="pl-c">+</span><span class="pl-t">&nbsp;</span></button></div>`;
  });
  pv.innerHTML=html+'</div>';
}
function plChordName(){ return SHARP[PL.root]+PL.q+(PL.bass!=null&&PL.bass!==PL.root?'/'+SHARP[PL.bass]:''); }
function plOpen(li,pos){
  const ta=edTA(); const line=ta.value.split('\n')[li]||''; PL.li=li; PL.pos=pos; PL.existing=null;
  if(line[pos]==='['){ const j=line.indexOf(']',pos); if(j>0){ PL.existing={start:pos,end:j+1,text:line.slice(pos+1,j)}; const c=parseChord(PL.existing.text); if(c){ PL.root=c.root; PL.q=c.suf; PL.bass=c.bass; } } }
  plDraw();
}
function plUsed(){ const set=new Map(); const re=/\[([^\]]+)\]/g; let m; const t=edTA().value; while((m=re.exec(t))){ const c=parseChord(m[1]); if(c){ const n=SHARP[c.root]+c.suf+(c.bass!=null?'/'+SHARP[c.bass]:''); set.set(n,c); } } return set; }
function plDraw(){
  const nameOf=i=>V.latin?noteName(i,false,true):SHARP[i];
  const used=plUsed();
  $('#modal-root').innerHTML=`<div class="scrim" data-act="close-modal"><div class="modal" role="dialog" aria-label="Elegir acorde" data-stop style="width:min(460px,100%)">
    <header><h3>Acorde: <span style="color:var(--chord)">${esc(fmtChord(plChordName(),0,false,V.latin))}</span></h3><button class="btn ghost" data-act="close-modal" aria-label="Cerrar">${ICON.x}</button></header>
    <div class="body" style="display:grid;gap:12px">
      ${used.size?`<div><small class="muted">Usados en esta canción</small><div class="pl-grid">${[...used.keys()].map(n=>`<button class="chip" data-act="pl-used" data-n="${esc(n)}">${esc(fmtChord(n,0,false,V.latin))}</button>`).join('')}</div></div>`:''}
      <div><small class="muted">Nota</small><div class="pl-grid">${SHARP.map((n,i)=>`<button class="chip" data-act="pl-root" data-v="${i}" aria-pressed="${PL.root===i}">${esc(nameOf(i))}</button>`).join('')}</div></div>
      <div><small class="muted">Tipo</small>${PL_QG.map(([g,L])=>`<div class="pl-qg"><span>${g}</span><div class="pl-grid">${L.map(([v,t])=>`<button class="chip" data-act="pl-q" data-v="${v}" aria-pressed="${PL.q===v}">${t}</button>`).join('')}</div></div>`).join('')}
        <label class="pl-free">O escríbelo:<input id="pl-free" value="${esc(plChordName())}" placeholder="Ej. Cmaj7, F#m7b5, G/B" autocomplete="off" spellcheck="false"></label></div>
      <div><small class="muted">Bajo (opcional)</small><div class="pl-grid"><button class="chip" data-act="pl-bass" data-v="" aria-pressed="${PL.bass==null}">Ninguno</button>${SHARP.map((n,i)=>`<button class="chip" data-act="pl-bass" data-v="${i}" aria-pressed="${PL.bass===i}">/${esc(nameOf(i))}</button>`).join('')}</div></div>
      <div class="actions"><button class="btn" data-act="pl-listen">${ICON.play}Escuchar</button><span class="spacer"></span>${PL.existing?'<button class="btn danger" data-act="pl-remove">Quitar</button>':''}<button class="btn pri" data-act="pl-put">${PL.existing?'Cambiar':'Poner'} acorde</button></div>
    </div></div></div>`;
}
function plSound(){ if(window.Acordes) Acordes.play(V.inst||'guitar',PL.root,PL.q,PL.bass,0); }
function plApply(text){
  const ta=edTA(); const lines=ta.value.split('\n'); let line=lines[PL.li]||'';
  if(PL.existing) line=line.slice(0,PL.existing.start)+(text?'['+text+']':'')+line.slice(PL.existing.end);
  else if(text) line=line.slice(0,PL.pos)+'['+text+']'+line.slice(PL.pos);
  lines[PL.li]=line; ta.value=lines.join('\n'); closeModal(); plRender(); ta.dispatchEvent(new Event('input'));
}
document.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-act]'); if(!el) return; const a=el.dataset.act, d=el.dataset;
  if(a==='pl-toggle'){ V.placer=!V.placer; el.setAttribute('aria-pressed',V.placer); el.textContent=V.placer?'Ver vista previa':'🎹 Poner acordes con clic'; if(V.placer) plRender(); else edTA().dispatchEvent(new Event('input')); }
  else if(a==='pl-pick'){ const li=ev.target.closest('[data-pos]'); const pos=li&&li!==el?Number(li.dataset.pos):Number(d.pos);
    /* Un clic: ventana completa · Doble clic (o mantener presionado en el teléfono): escribir el acorde rápido */
    if(PLQ.skipClick){ PLQ.skipClick=false; return; }
    clearTimeout(PLQ.t); PLQ.t=setTimeout(()=>{ plOpen(Number(d.li),pos); if(PL.existing) plSound(); },260); }
  else if(a==='sec-add') plSecAdd(d.t);
  else if(a==='sec-dup'||a==='sec-del'||a==='sec-up'||a==='sec-down') plSecOp(a,Number(d.li));
  else if(a==='pl-root'){ PL.root=Number(d.v); plDraw(); plSound(); }
  else if(a==='pl-q'){ PL.q=d.v; plDraw(); plSound(); }
  else if(a==='pl-bass'){ PL.bass=d.v===''?null:Number(d.v); plDraw(); plSound(); }
  else if(a==='pl-used'){ const c=parseChord(d.n); if(c){ PL.root=c.root; PL.q=c.suf; PL.bass=c.bass; plDraw(); plSound(); } }
  else if(a==='pl-listen') plSound();
  else if(a==='pl-put'){ const f=$('#pl-free'); const v=f&&f.value.trim(); if(v&&v!==plChordName()){ const c=parseChord(v); if(!c){ toast('Ese acorde no se reconoce. Ej.: Cmaj7, Am7, D/F#'); return; } plApply(v); } else plApply(plChordName()); }
  else if(a==='pl-remove') plApply('');
});

/* ---------- Estructura de la canción: Verso 1, Coro, Puente… ---------- */
const SEC_NUM=new Set(['Verso']);
function plSecs(lines){ const out=[]; lines.forEach((l,i)=>{ if(/^\s*#/.test(l)) out.push({li:i,name:l.replace(/^\s*#+\s*/,'').trim()}); }); return out.map((x,k)=>({...x,end:k+1<out.length?out[k+1].li:lines.length})); }
function plSecName(t,lines){ const n=plSecs(lines).filter(x=>x.name.toLowerCase().replace(/\s*\d+$/,'')===t.toLowerCase()).length;
  if(SEC_NUM.has(t)) return t+' '+(n+1); return n?t+' '+(n+1):t; }
function plSecAdd(t){ const ta=edTA(); if(!ta) return; let v=ta.value; const lines=v.split('\n'); const name=plSecName(t,lines);
  const at=document.activeElement===ta?ta.selectionStart:v.length;
  let before=v.slice(0,at), after=v.slice(at);
  if(before&&!before.endsWith('\n')) before+='\n'; if(before.trim()&&!before.endsWith('\n\n')) before+='\n';
  const ins='# '+name+'\n'; ta.value=before+ins+(after.startsWith('\n')||!after?'':'\n')+after;
  const c=(before+ins).length; ta.focus(); try{ ta.setSelectionRange(c,c); }catch{}
  ta.dispatchEvent(new Event('input')); if(V.placer) plRender(); toast('Se agregó «'+name+'». Escribe la letra debajo.'); }
function plSecOp(a,li){ const ta=edTA(); const lines=ta.value.split('\n'); const S2=plSecs(lines); const k=S2.findIndex(x=>x.li===li); if(k<0) return; const sec=S2[k];
  const block=lines.slice(sec.li,sec.end);
  if(a==='sec-dup'){ while(block.length&&!block[block.length-1].trim()) block.pop(); const L=lines.slice(); while(L.length&&!L[L.length-1].trim()) L.pop(); L.push('',...block); ta.value=L.join('\n'); toast('«'+sec.name+'» se repitió al final.'); }
  else if(a==='sec-del'){ if(!confirm('¿Quitar «'+sec.name+'» con su letra?')) return; lines.splice(sec.li,sec.end-sec.li); ta.value=lines.join('\n'); }
  else { const j=a==='sec-up'?k-1:k+1; if(j<0||j>=S2.length) return; const o=S2[j]; const ob=lines.slice(o.li,o.end);
    const fix=b=>{ const x=b.slice(); while(x.length&&!x[x.length-1].trim()) x.pop(); x.push(''); return x; };
    const first=a==='sec-up'?o:sec, A=a==='sec-up'?fix(block):fix(ob), B=a==='sec-up'?fix(ob):fix(block);
    const second=a==='sec-up'?sec:o; lines.splice(first.li,second.end-first.li,...A,...B); ta.value=lines.join('\n').replace(/\n+$/,'\n'); }
  ta.dispatchEvent(new Event('input')); if(V.placer) plRender(); }

/* ---------- Acorde rápido: doble clic / mantener presionado → escribir "C", "Do", "Am7", "G/B"… ---------- */
const PLQ={t:null,skipClick:false,lp:null,li:0,pos:0,target:null};
const PLQ_SUF=[['',''],['m','m'],['7','7'],['m7','m7'],['maj7','maj7'],['sus4','sus4'],['sus2','sus2'],['add9','add9'],['6','6'],['9','9'],['dim','dim'],['m7b5','m7b5']];
function plqNorm(v){ v=(v||'').trim().replace(/\s+/g,''); if(!v) return '';
  const fix=t=>t.replace(/^(sol|do|re|mi|fa|la|si)/i,m=>m[0].toUpperCase()+m.slice(1).toLowerCase()).replace(/^([a-g])(?![a-z]{2})/,m=>m.toUpperCase()).replace(/^([a-g])(?=(b|#|m|maj|min|dim|aug|sus|add|\d|\/|$))/,m=>m.toUpperCase());
  const sl=v.lastIndexOf('/'); return sl>0?fix(v.slice(0,sl))+'/'+fix(v.slice(sl+1)):fix(v); }
function plqCanon(v){ const c=parseChord(plqNorm(v)); if(!c) return null; return {c,txt:SHARP[c.root]+c.suf+(c.bass!=null&&c.bass!==c.root?'/'+SHARP[c.bass]:'')}; }
function plqDesc(c){ const n=keyLong(c.root,false).replace(' mayor',''); const m={'' :'mayor','m':'menor','7':'séptima','m7':'menor séptima','maj7':'séptima mayor','sus4':'suspendido 4','sus2':'suspendido 2','add9':'con novena','dim':'disminuido','aug':'aumentado','m7b5':'semidisminuido','6':'sexta','9':'novena'};
  return n+' '+(m[c.suf]!=null?m[c.suf]:c.suf)+(c.bass!=null&&c.bass!==c.root?' con bajo en '+keyLong(c.bass,false).replace(' mayor',''):''); }
function plqClose(){ const b=document.getElementById('plq'); if(b) b.remove(); }
function plqOpen(target,li,pos){ plqClose(); clearTimeout(PLQ.t);
  const ta=edTA(); const line=ta.value.split('\n')[li]||''; PL.li=li; PL.pos=pos; PL.existing=null;
  if(line[pos]==='['){ const j=line.indexOf(']',pos); if(j>0) PL.existing={start:pos,end:j+1,text:line.slice(pos+1,j)}; }
  const r=target.getBoundingClientRect(); const box=document.createElement('div'); box.id='plq'; box.className='plq'; box.setAttribute('role','dialog'); box.setAttribute('aria-label','Acorde rápido');
  box.innerHTML=`<div class="plq-row"><input id="plq-in" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="C, Do, Am7, G/B…" value="${esc(PL.existing?PL.existing.text:'')}"><button type="button" class="plq-ok" data-plq="ok" aria-label="Poner">✓</button></div>
    <div class="plq-desc" id="plq-desc">Escribe la nota: <b>C</b> o <b>Do</b></div><div class="plq-sug" id="plq-sug"></div>
    <div class="plq-foot"><button type="button" data-plq="more">Más acordes…</button>${PL.existing?'<button type="button" data-plq="del">Quitar</button>':''}<span>Enter: poner · Tab: siguiente</span></div>`;
  document.body.appendChild(box);
  const W=Math.min(320,innerWidth-16); box.style.width=W+'px';
  let x=r.left+r.width/2-W/2; x=Math.max(8,Math.min(x,innerWidth-W-8)); let y=r.bottom+8; if(y+190>innerHeight) y=Math.max(8,r.top-198);
  box.style.left=x+'px'; box.style.top=y+'px';
  const inp=box.querySelector('#plq-in'); inp.focus(); inp.select(); plqUpd();
  inp.addEventListener('input',plqUpd);
  inp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); plqPut(false); } else if(e.key==='Tab'){ e.preventDefault(); plqPut(true); } else if(e.key==='Escape'){ e.preventDefault(); plqClose(); } });
  PLQ.li=li; PLQ.pos=pos; PLQ.target=target; }
function plqUpd(){ const inp=document.getElementById('plq-in'); if(!inp) return; const v=inp.value; const k=plqCanon(v); const desc=document.getElementById('plq-desc'), sug=document.getElementById('plq-sug');
  if(!v.trim()){ desc.innerHTML='Escribe la nota: <b>C</b> o <b>Do</b>'; sug.innerHTML=''; return; }
  if(!k){ desc.innerHTML='<span style="color:var(--danger)">No se reconoce todavía…</span>'; sug.innerHTML=''; return; }
  desc.innerHTML=`<b style="color:var(--chord)">${esc(fmtChord(k.txt,0,false,V.latin))}</b> · ${esc(plqDesc(k.c))}`;
  sug.innerHTML=PLQ_SUF.map(([q])=>{ const t=SHARP[k.c.root]+q; return `<button type="button" class="chip${q===k.c.suf&&k.c.bass==null?' on':''}" data-plq="pick" data-v="${esc(t)}">${esc(fmtChord(t,0,false,V.latin))}</button>`; }).join(''); }
function plqPut(next){ const inp=document.getElementById('plq-in'); if(!inp) return; const v=inp.value.trim();
  if(!v){ if(PL.existing) plApplyQ(''); plqClose(); if(next) plqNext(); return; }
  const k=plqCanon(v); if(!k){ toast('Ese acorde no se reconoce. Ej.: C, Do, Am7, Cmaj7, G/B'); inp.focus(); return; }
  if(window.Acordes) Acordes.play(V.inst||'guitar',k.c.root,k.c.suf,k.c.bass,0);
  plApplyQ(k.txt); plqClose(); if(next) plqNext(); }
function plApplyQ(text){ const ta=edTA(); const lines=ta.value.split('\n'); let line=lines[PL.li]||'';
  if(PL.existing) line=line.slice(0,PL.existing.start)+(text?'['+text+']':'')+line.slice(PL.existing.end);
  else if(text) line=line.slice(0,PL.pos)+'['+text+']'+line.slice(PL.pos);
  lines[PL.li]=line; ta.value=lines.join('\n'); plRender(); ta.dispatchEvent(new Event('input')); }
/* Tab: salta a la palabra siguiente para seguir poniendo acordes sin soltar el teclado */
function plqNext(){ const all=[...document.querySelectorAll('#e-prev .pl-w:not(.end)')]; const li=PLQ.li;
  const cur=all.findIndex(b=>Number(b.dataset.li)===li&&Number(b.dataset.pos)>=PLQ.pos); const nx=all[cur>=0?cur+1:0];
  if(nx){ nx.scrollIntoView({block:'nearest'}); plqOpen(nx,Number(nx.dataset.li),Number(nx.dataset.pos)); } }
document.addEventListener('dblclick',ev=>{ const w=ev.target.closest&&ev.target.closest('#e-prev .pl-w'); if(!w) return; ev.preventDefault(); clearTimeout(PLQ.t);
  const i=ev.target.closest('[data-pos]'); const pos=i&&i!==w?Number(i.dataset.pos):Number(w.dataset.pos); plqOpen(i&&i!==w?i:w,Number(w.dataset.li),pos); });
/* Teléfono: mantener presionado medio segundo */
document.addEventListener('touchstart',ev=>{ const w=ev.target.closest&&ev.target.closest('#e-prev .pl-w'); if(!w) return; clearTimeout(PLQ.lp);
  PLQ.lp=setTimeout(()=>{ PLQ.skipClick=true; const i=ev.target.closest('[data-pos]'); const pos=i&&i!==w?Number(i.dataset.pos):Number(w.dataset.pos); if(navigator.vibrate) try{ navigator.vibrate(15); }catch{} plqOpen(i&&i!==w?i:w,Number(w.dataset.li),pos); },480); },{passive:true});
['touchend','touchmove','touchcancel'].forEach(t=>document.addEventListener(t,()=>clearTimeout(PLQ.lp),{passive:true}));
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-plq]'); const box=document.getElementById('plq');
  if(!b){ if(box&&!box.contains(ev.target)&&!(ev.target.closest&&ev.target.closest('#e-prev .pl-w'))) plqClose(); return; }
  const a=b.dataset.plq;
  if(a==='ok') plqPut(false);
  else if(a==='pick'){ const inp=document.getElementById('plq-in'); inp.value=b.dataset.v; plqPut(false); }
  else if(a==='del'){ plApplyQ(''); plqClose(); }
  else if(a==='more'){ const li=PLQ.li,pos=PLQ.pos; plqClose(); plOpen(li,pos); } },true);
