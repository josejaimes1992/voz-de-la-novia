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
  let html='<p class="muted" style="margin:0 0 10px;font-size:13px"><b>Toca la sílaba</b> donde cambia el acorde y elígelo. Toca un acorde para cambiarlo o quitarlo.</p><div class="placer">';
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
  else if(a==='pl-pick'){ const li=ev.target.closest('[data-pos]'); const pos=li&&li!==el?Number(li.dataset.pos):Number(d.pos); plOpen(Number(d.li),pos); if(PL.existing) plSound(); }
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
