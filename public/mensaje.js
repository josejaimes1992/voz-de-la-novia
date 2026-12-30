/* Voz de la Novia — Mensaje: buscar citas de los sermones y proyectarlas (como la Biblia) */
"use strict";
const MS={auto:0,listScroll:0,edit:false,list:null,loading:false,err:'',cur:null,curId:null,p:null,part:0,live:false,q:'',res:null,remote:null,imp:null};
const MS_WORDS=55;
/* Ver el Mensaje en inglés (texto publicado por VGR, King James y audio original). Solo en la versión en español. */
const MS_CAN_EN=window.VDN_LANG!=='en';
try{ MS.en=MS_CAN_EN&&localStorage.getItem('vdn-ms-en')==='1'; }catch{ MS.en=false; }
const msIsEn=id=>/^en:/i.test(String(id||''));
function msLangBtn(){ if(!MS_CAN_EN) return ''; return `<div class="ms-lang" role="group" aria-label="Idioma del Mensaje"><button class="${MS.en?'':'on'}" data-act="ms-lang" data-l="es" aria-pressed="${!MS.en}">🇪🇸 Español</button><button class="${MS.en?'on':''}" data-act="ms-lang" data-l="en" aria-pressed="${MS.en}">🇺🇸 English</button></div>`; }
/* Cambiar de idioma: la lista, la búsqueda y la Biblia (King James). Si hay un mensaje abierto, se abre el mismo mensaje en el otro idioma, en el mismo párrafo. */
async function msSetLang(en){ if(!MS_CAN_EN||MS.en===en) return; MS.en=en; try{ localStorage.setItem('vdn-ms-en',en?'1':'0'); }catch{}
  try{ if(typeof BB!=='undefined'){ if(en){ if(BB.ver!=='KJV'){ localStorage.setItem('vdn-biblia-prev',BB.ver||localStorage.getItem('vdn-biblia')||''); } BB.ver='KJV'; localStorage.setItem('vdn-biblia','KJV'); }
    else if(BB.ver==='KJV'){ const pv=localStorage.getItem('vdn-biblia-prev')||''; BB.ver=pv&&pv!=='KJV'?pv:null; if(BB.ver) localStorage.setItem('vdn-biblia',BB.ver); else localStorage.removeItem('vdn-biblia'); } BB.data=null; } }catch{}
  const cur=MS.cur, n=cur&&MS.p!=null&&cur.paras[MS.p]?cur.paras[MS.p].n:null, code=cur&&(cur.code||'').toUpperCase();
  MS.list=null; MS.res=null; MS.q=''; MS.deep=false; MS.dres=null; MS.curId=null; MS.cur=null; MS.p=null; render(); await msLoadList(true);
  if(!code) return; let id=null;
  if(en) id='en:'+code; else { const L=MS.list||[]; const hit=L.find(x=>(x.code||'').toUpperCase()===code)||L.find(x=>(x.code||'').toUpperCase().replace(/[A-Z]$/,'')===code.replace(/[A-Z]$/,'')); id=hit&&hit.id; }
  if(!id){ toast(en?'Este mensaje no está en la lista en inglés.':'Este mensaje aún no está en la biblioteca en español.'); return; }
  await msOpen(id,null); const s=MS.cur; if(s&&n!=null){ const i=s.paras.findIndex(p=>String(p.n)===String(n)); if(i>=0){ MS.p=i; render(); setTimeout(msScroll,30); } } }

(function(){ const st=document.createElement('style'); st.textContent=`
.ms-list{display:grid;gap:4px}
.ms-row{display:flex;gap:10px;align-items:baseline;text-align:left;border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:9px 12px;color:inherit;font:inherit;cursor:pointer;width:100%}
.ms-row code{font-family:var(--f-mono);font-size:12.5px;color:var(--accent);flex:none;min-width:72px}
.ms-row span{flex:1;min-width:0}
.ms-row small{display:block;color:var(--muted);font-size:12.5px;margin-top:2px}
.ms-p{display:block;width:100%;text-align:justify;border:0;border-bottom:1px solid var(--line);background:none;color:inherit;font:inherit;font-size:16px;line-height:1.5;padding:10px 12px;cursor:pointer}
.ms-p b{color:var(--accent);margin-right:6px;font-family:var(--f-ui)}
.ms-p[aria-current="true"]{background:#5b6b16;color:#fff}.ms-p[aria-current="true"] b{color:#fff}
.ms-p.onscr{box-shadow:inset 4px 0 0 #e05a4f}
.ms-head{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.ms-head h2{font-family:var(--f-display);font-size:22px;margin:0;flex:1;min-width:200px}
.ms-snip mark{background:var(--accent-soft);color:inherit;border-radius:3px}
.ms-lang{display:inline-flex;border:1px solid var(--line);border-radius:999px;overflow:hidden;flex:none}.ms-lang button{border:0;background:var(--surface);color:inherit;font:inherit;font-size:13.5px;padding:6px 12px;cursor:pointer}.ms-lang button.on{background:var(--accent);color:#fff;font-weight:600}
.ms-langbar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:2px 0 8px}.ms-langbar small{color:var(--muted);font-size:12.5px}
.ms-gen{border:1px solid var(--line);border-radius:14px;padding:10px 12px 12px;margin:8px 0 10px;background:color-mix(in srgb,var(--surface) 70%,transparent)}.ms-gen-h{display:block;font-size:13.5px;color:var(--muted);margin:0 0 6px}.ms-gen .search{width:100%}
.ms-infind{flex-wrap:wrap;max-width:100%}.ms-infind .search{flex:1 1 100%;min-width:0;width:100%}.ms-infind .search input{font-size:17px;min-height:48px}.ms-innav{display:inline-flex;align-items:center;gap:6px;flex:none}.ms-innav .btn{min-width:44px;min-height:40px}.ms-innav .bb-note{min-width:52px;text-align:right}.ms-infind [data-act="ms-in-all"]{margin-left:auto}
.ms-head{flex-wrap:wrap;min-width:0}.ms-head h2{min-width:0;flex:1 1 220px;overflow-wrap:break-word}
.ms-wplay{position:fixed;z-index:9999;background:#ffd60a;color:#111;border:0;border-radius:999px;padding:11px 16px;font:700 15px system-ui,sans-serif;box-shadow:0 6px 24px #0008;max-width:240px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ms-plist .ms-p{-webkit-touch-callout:none}
.msa-mini{position:fixed;left:8px;right:8px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:46;max-width:760px;margin:0 auto;display:flex;align-items:center;gap:6px;padding:8px 10px 12px;background:#121214;color:#f3efe4;border:1px solid #3a3222;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.45)}
.msa-mini button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
.msa-pp{flex:none;width:44px;height:44px;border-radius:50%;background:#e8c35a!important;color:#111!important;font-size:18px}
.msa-info{flex:1;min-width:0;text-align:left;display:flex;flex-direction:column;padding:0 4px}.msa-info b{font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.msa-info small{font-size:12px;color:#a7a395;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.msa-b{flex:none;min-width:38px;height:38px;border-radius:10px;font-size:13px;font-weight:700;color:#cfc8b8!important}.msa-x{font-size:16px}
.msa-prog{position:absolute;left:14px;right:14px;bottom:5px;height:3px;border-radius:3px;background:#2a2a2e;overflow:hidden}.msa-prog i{display:block;height:100%;width:0;background:#e8c35a}
@media (max-width:640px){.msa-mini{bottom:calc(88px + env(safe-area-inset-bottom,0px))} body:has(input:focus) .msa-mini{display:none} .msa-b[data-msa="back"],.msa-b[data-msa="fwd"]{min-width:34px}}
body.msa-on{padding-bottom:150px} body.rp-on .msa-mini{bottom:calc(110px + env(safe-area-inset-bottom,0px))}
.ms-afilter{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 6px}.ms-has-a{font-size:13px}
.ms-imp{border:1px dashed var(--line);border-radius:12px;padding:12px 14px;background:var(--surface);font-size:14px}
`; document.head.appendChild(st); })();

function msNorm(s){ return (s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase(); }
async function msLoadList(force){
  if(MS.loading||(MS.list&&MS.list.length&&!force)) return;
  MS.loading=true; MS.err=''; fetch('/api/proyector/estilo').then(x=>x.json()).then(x=>{ MS.style=x; if(typeof BB!=='undefined'&&!BB.style) BB.style=x; }).catch(()=>{});
  try{ MS.list=(await api('/api/sermons'+(MS.en?'?lang=en':''))).sermons; }catch(e){ if(e.message==='auth'){ lostAuth(); } MS.err='No se pudo cargar la lista de mensajes.'; }
  MS.loading=false; if(V.view==='mensaje') render();
}
async function msOpen(id,p){
  if(MS.curId!==id){ MS.listScroll=0; MS.qIn=''; } MS.curId=id; MS.edit=false; MS.p=p!=null?p:null; MS.part=0; if(!MS.cur||MS.cur.id!==id){ MS.cur=null; render();
    try{ MS.cur=await api('/api/sermons/'+encodeURIComponent(id)); }catch{ toast('No se pudo abrir el mensaje.'); MS.curId=null; } }
  MS.q=''; MS.res=null; render(); if(MS.p!=null) setTimeout(msScroll,30); msAudLoad();
}
/* ---------- Audio original del Mensaje: se escucha desde la fuente oficial y se puede empezar en cualquier párrafo ---------- */
const MSA={info:null,code:'',follow:true,now:-1};
const msAudOk=()=>!!(MSA.info&&MSA.info.url&&MS.cur&&MSA.code===msAudKey(MS.cur));
/* ---- Mini reproductor: el audio del Mensaje sigue sonando aunque salgas del mensaje; desde aquí se pausa, se adelanta o se vuelve al mensaje ---- */
const msFmtT=t=>{ t=Math.max(0,t|0); const h=t/3600|0, m=(t%3600)/60|0, x=t%60; return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0'); };
function msMiniWanted(){ const a=document.getElementById('ms-aud-el'); if(!a||!a.getAttribute('src')||a.dataset.stop==='1') return false; if(a.paused&&a.currentTime<1) return false;
  const here=V.view==='mensaje'&&MS.cur&&msAudKey(MS.cur)===a.dataset.code&&document.getElementById('ms-audio'); return !here; }
function msMini(){ const want=msMiniWanted(); let m=document.getElementById('msa-mini'); document.body.classList.toggle('msa-on',want);
  if(!want){ if(m) m.remove(); return; } const a=msAudEl();
  if(!m){ m=document.createElement('div'); m.id='msa-mini'; m.className='msa-mini'; m.setAttribute('role','region'); m.setAttribute('aria-label','Audio del Mensaje');
    m.innerHTML=`<button class="msa-pp" data-msa="pp" aria-label="Reproducir o pausar"></button><button class="msa-info" data-msa="open" title="Volver al mensaje"><b></b><small></small></button><button class="msa-b" data-msa="back" aria-label="Retroceder 10 segundos">↺10</button><button class="msa-b" data-msa="fwd" aria-label="Adelantar 10 segundos">10↻</button><button class="msa-b msa-x" data-msa="x" aria-label="Cerrar el audio">✕</button><i class="msa-prog"><i></i></i>`;
    document.body.appendChild(m); }
  m.querySelector('.msa-pp').textContent=a.paused?'▶':'⏸';
  m.querySelector('.msa-info b').textContent=(a.dataset.scode?a.dataset.scode+' · ':'')+(a.dataset.title||'Mensaje');
  const d=isFinite(a.duration)?a.duration:0; m.querySelector('.msa-info small').textContent=`${msFmtT(a.currentTime)}${d?' / '+msFmtT(d):''} · Toca para volver al mensaje`;
  m.querySelector('.msa-prog i').style.width=(d?Math.min(100,a.currentTime/d*100):0)+'%'; }
document.addEventListener('click',async e=>{ const b=e.target.closest&&e.target.closest('[data-msa]'); if(!b) return; const a=msAudEl(), k=b.dataset.msa;
  if(k==='pp'){ if(a.paused) a.play().catch(()=>{}); else a.pause(); }
  else if(k==='back') a.currentTime=Math.max(0,a.currentTime-10);
  else if(k==='fwd') a.currentTime=Math.min((a.duration||1e9)-1,a.currentTime+10);
  else if(k==='x'){ a.pause(); a.dataset.stop='1'; }
  else if(k==='open'){ const id=a.dataset.id; if(!id) return; const t=a.currentTime; V.view='mensaje'; if(typeof MS!=='undefined'&&MS.en!==msIsEn(id)&&typeof msSetLang==='function'){ MS.en=msIsEn(id); try{ localStorage.setItem('vdn-ms-en',MS.en?'1':'0'); }catch{} MS.list=null; }
    await msOpen(id,null); MSA.follow=true; const i=MS.cur?msAudParaAt(t):-1; if(i>=0){ MS.p=i; render(); setTimeout(()=>msGoPara?msGoPara(i,false):msScroll(),60); } }
  msMini(); });
setInterval(msMini,1000);
/* Si suena otra cosa (una alabanza), el Mensaje se pausa */
document.addEventListener('play',e=>{ const a=document.getElementById('ms-aud-el'); if(!a) return; if(e.target===a){ a.dataset.stop='0'; msMediaSession(); } else if(e.target.tagName==='AUDIO'&&!a.paused) a.pause(); },true);
/* Controles en la pantalla de bloqueo / Dynamic Island */
function msMediaSession(){ if(!('mediaSession' in navigator)) return; const a=msAudEl(); try{
  navigator.mediaSession.metadata=new MediaMetadata({title:a.dataset.title||'Mensaje',artist:'William Marrion Branham',album:(a.dataset.scode||'')+(a.dataset.src?' · '+a.dataset.src:''),artwork:[{src:'/icon-512.png',sizes:'512x512',type:'image/png'}]});
  const H={play:()=>a.play(),pause:()=>a.pause(),seekbackward:x=>{ a.currentTime=Math.max(0,a.currentTime-(x&&x.seekOffset||10)); },seekforward:x=>{ a.currentTime=a.currentTime+(x&&x.seekOffset||10); },seekto:x=>{ if(x&&x.seekTime!=null) a.currentTime=x.seekTime; },previoustrack:null,nexttrack:null};
  for(const [k,f] of Object.entries(H)) try{ navigator.mediaSession.setActionHandler(k,f); }catch{} }catch{} }
function msAudEl(){ let a=document.getElementById('ms-aud-el'); if(!a){ a=document.createElement('audio'); a.id='ms-aud-el'; a.preload='metadata'; document.body.appendChild(a);
  a.addEventListener('timeupdate',msAudTick); a.addEventListener('play',msAudPaint); a.addEventListener('pause',msAudPaint); a.addEventListener('loadedmetadata',msAudPaint); a.addEventListener('ratechange',msAudPaint); } return a; }
const msAudKey=s=>(msIsEn(s.id)?'en:':'')+(s.code||s.id);
const msAudQ=()=>msIsEn(MSA.code)?'?en=1':'';
async function msAudLoad(){ const s=MS.cur; if(!s) return; const code=msAudKey(s); if(MSA.code===code&&MSA.info) return; MSA.code=code; MSA.info=null; MSA.now=-1;
  try{ const r=await api('/api/sermons/audio/'+encodeURIComponent(code.replace(/^en:/,''))+msAudQ()); if(MSA.code!==code) return; MSA.info=r; }catch{ MSA.info={url:null,anchors:[]}; }
  if(MSA.info&&MSA.info.url){ const a=msAudEl(); if(a.dataset.code!==code){ a.pause(); a.dataset.code=code; a.src=MSA.info.url; } a.dataset.id=s.id; a.dataset.title=s.title||''; a.dataset.scode=s.code||''; a.dataset.src=MSA.info.src||''; render(); }
  if(MSA.info&&MSA.info.syncing) msAudPoll(code); }
/* Mientras la nube sincroniza, se pregunta cada 10 s; al terminar se aplica sin cortar el audio */
function msAudPoll(code){ clearTimeout(MSA.pt); MSA.pt=setTimeout(async()=>{ if(MSA.code!==code) return; try{ const r=await api('/api/sermons/audio/'+encodeURIComponent(code.replace(/^en:/,''))+msAudQ()); if(MSA.code!==code) return;
  const had=(MSA.info.auto||[]).length; MSA.info={...MSA.info,auto:r.auto||[],anchors:r.anchors||MSA.info.anchors,syncing:r.syncing,partial:r.partial}; MSA.now=-1; if(!had&&(r.auto||[]).length&&r.syncing){ toast('El audio ya sigue el texto; se sigue afinando.'); render(); } const src=document.querySelector('#ms-audio .ms-aud-src'); if(src&&!r.syncing&&(r.auto||[]).length){ toast('✓ El audio ya está sincronizado con el texto.'); render(); } if(r.syncing) msAudPoll(code); }catch{ msAudPoll(code); } },10000); }
function msAudBar(){ if(!msAudOk()) return ''; const a=msAudEl(), d=a.duration||0, t=a.currentTime||0, R=MS.p!=null?MS.cur.paras[MS.p]:null;
  return `<div class="ms-audio" id="ms-audio"><button class="btn pri ms-aud-play" data-act="ms-aud" data-op="${a.paused?'play':'pause'}" aria-label="${a.paused?'Reproducir':'Pausa'}">${a.paused?'▶':'⏸'}</button>
    <span class="ms-aud-t" id="ms-aud-t">${msHms(t)} / ${d?msHms(d):'--:--'}</span><input type="range" id="ms-aud-seek" min="0" max="${Math.max(1,Math.round(d))}" step="1" value="${Math.round(t)}" aria-label="Posición del audio">
    <select id="ms-aud-rate" aria-label="Velocidad">${[0.75,1,1.25,1.5,1.75,2].map(v=>`<option value="${v}" ${a.playbackRate===v?'selected':''}>${v}×</option>`).join('')}</select>
    <label class="ms-aud-follow"><input type="checkbox" id="ms-aud-follow" ${MSA.follow?'checked':''}> Seguir el texto</label><small class="bb-note ms-aud-tip">💡 Mantén presionada una palabra (en la PC: Alt+clic) para escuchar desde ahí.</small>
    ${S.canWrite&&R?`<button class="btn sm ghost" data-act="ms-aud-mark" title="Si el audio va adelantado o atrasado: pon el audio justo donde empieza el párrafo marcado y toca aquí">📍 El párrafo ${esc(R.n)} empieza aquí</button>`:''}
    <small class="ms-aud-src">${window.VDN_LANG==='en'||msIsEn(MSA.code)||!MSA.info.src?'🔊 Voz original · branham.org':'🔊 Audio en español · '+esc(MSA.info.src)}${(MSA.info.auto||[]).length&&!MSA.info.syncing?' · ✓ Sincronizado automáticamente':(MSA.info.auto||[]).length?' · ⏳ Ya sigue el texto; afinando la sincronía…':MSA.info.syncing?' · ⏳ Sincronizando el audio con el texto (alrededor de un minuto)…':''}${(MSA.info.anchors||[]).length?` · ${MSA.info.anchors.length} ${MSA.info.anchors.length===1?'marca':'marcas'} del equipo`:''}</small></div>`; }
const msHms=x=>{ x=Math.max(0,Math.floor(x||0)); const h=Math.floor(x/3600), m=Math.floor(x%3600/60), s2=String(x%60).padStart(2,'0'); return h?`${h}:${String(m).padStart(2,'0')}:${s2}`:`${m}:${s2}`; };
/* Dónde empieza cada párrafo: proporcional al largo del texto, corregido con las marcas que haya puesto el equipo */
function msAudMap(){ const P=MS.cur.paras, d=msAudEl().duration||0; const cum=[0]; for(const p of P) cum.push(cum[cum.length-1]+p.t.length+40); const tot=cum[cum.length-1]||1;
  /* Las marcas del equipo mandan; los puntos automáticos llenan entre ellas (si alguno contradice el orden, se descarta) */
  const man=(MSA.info.anchors||[]).filter(a=>a[0]>0&&a[0]<P.length).map(a=>[cum[a[0]],a[1],1]);
  const aut=(MSA.info.auto||[]).filter(a=>a[0]>=0&&a[0]<P.length).map(a=>[cum[a[0]]+Math.min(a[1],P[a[0]].t.length),a[2],0]);
  const all=[...man,...aut].sort((x,y)=>x[0]-y[0]||y[2]-x[2]); const out=[[0,0]];
  for(let k=0;k<all.length;k++){ const q=all[k], last=out[out.length-1]; if(q[2]){ while(out.length>1&&(out[out.length-1][1]>=q[1]||out[out.length-1][0]>=q[0])&&!out[out.length-1][2]) out.pop(); out.push(q); continue; }
    const nm=all.slice(k+1).find(x=>x[2]); if(q[1]>last[1]&&q[0]>last[0]&&(!nm||q[1]<nm[1])&&(!d||q[1]<d)) out.push(q); }
  out.push([tot,Math.max(d,out[out.length-1][1]+1)]); return {cum,pts:out}; }
function msAudTimeOf(i,off=0){ const {cum,pts}=msAudMap(), c=cum[i]+Math.max(0,off|0); for(let k=1;k<pts.length;k++) if(c<=pts[k][0]){ const [c0,t0]=pts[k-1],[c1,t1]=pts[k]; return t0+(c1>c0?(c-c0)/(c1-c0):0)*(t1-t0); } return 0; }
function msAudParaAt(t){ const {cum,pts}=msAudMap(); let c=0; for(let k=1;k<pts.length;k++) if(t<=pts[k][1]){ const [c0,t0]=pts[k-1],[c1,t1]=pts[k]; c=c0+(t1>t0?(t-t0)/(t1-t0):0)*(c1-c0); break; }
  let lo=0, hi=cum.length-2; while(lo<hi){ const mid=(lo+hi+1)>>1; if(cum[mid]<=c) lo=mid; else hi=mid-1; } return lo; }
async function msAudPlayFrom(i,off=0){ const a=msAudEl(); const go=()=>{ a.currentTime=Math.max(0,msAudTimeOf(i,off)-(off?1.5:0.5)); a.play().catch(()=>toast('Toca ▶ para empezar el audio.')); };
  if(a.readyState>=1) go(); else { a.addEventListener('loadedmetadata',go,{once:true}); a.load(); } }
function msAudPaint(){ const b=document.querySelector('#ms-audio .ms-aud-play'), a=msAudEl(); if(b){ b.textContent=a.paused?'▶':'⏸'; b.dataset.op=a.paused?'play':'pause'; }
  const sk=document.getElementById('ms-aud-seek'); if(sk&&a.duration) sk.max=Math.round(a.duration); msAudTick(); }
function msAudTick(){ const a=msAudEl(); const t=document.getElementById('ms-aud-t'); if(t) t.textContent=`${msHms(a.currentTime)} / ${a.duration?msHms(a.duration):'--:--'}`;
  const sk=document.getElementById('ms-aud-seek'); if(sk&&!MSA.seeking) sk.value=Math.round(a.currentTime);
  if(!msAudOk()||!a.duration) return; const i=msAudParaAt(a.currentTime); if(i===MSA.now) return; MSA.now=i;
  const L=document.getElementById('ms-plist'); if(!L) return; L.querySelectorAll('.ms-p.aud-now').forEach(e=>e.classList.remove('aud-now')); const el=L.querySelector(`.ms-p[data-i="${i}"]`); if(el){ el.classList.add('aud-now'); if(MSA.follow&&!a.paused){ const r1=el.getBoundingClientRect(), r2=L.getBoundingClientRect(); if(r1.top<r2.top||r1.bottom>r2.bottom) L.scrollTop+=r1.top-r2.top-L.clientHeight/3; } } }
document.addEventListener('input',e=>{ if(e.target.id==='ms-aud-seek'){ MSA.seeking=true; const t=document.getElementById('ms-aud-t'), a=msAudEl(); if(t) t.textContent=`${msHms(+e.target.value)} / ${a.duration?msHms(a.duration):'--:--'}`; } });
document.addEventListener('change',e=>{ const id=e.target.id, a=msAudEl(); if(id==='ms-aud-seek'){ MSA.seeking=false; a.currentTime=+e.target.value; } else if(id==='ms-aud-rate'){ a.playbackRate=+e.target.value; } else if(id==='ms-aud-follow'){ MSA.follow=e.target.checked; } });
/* Un párrafo largo se proyecta en partes */
function msParts(t){
  const w=t.split(/\s+/); if(w.length<=MS_WORDS*1.25) return [t];
  const n=Math.ceil(w.length/MS_WORDS), size=Math.ceil(w.length/n); const out=[]; let i=0;
  while(i<w.length){ let j=Math.min(w.length,i+size);
    for(let k=j;k>i+size*0.6&&k<w.length;k--){ if(/[.;:!?]$/.test(w[k-1])){ j=k; break; } }
    out.push(w.slice(i,j).join(' ')); i=j; }
  return out;
}
window.viewMensaje=function(){
  msLoadList();
  const can=S.canWrite; const r=MS.remote||(typeof PJ!=='undefined'&&PJ.remote)||null; const onP=r&&r.mode==='text'&&r.sermon?r.sermon:null;
  let h=`<div class="bb">${MS_CAN_EN&&!(MS.edit&&MS.curId)?`<div class="ms-langbar">${msLangBtn()}${MS.en?'<small>Mensajes en inglés tal como los publicó VGR (sin traducción automática) · Biblia King James · audio original</small>':''}</div>`:''}
    ${MS.curId&&MS.cur?`<div class="bb-find ms-infind"><div class="search">${ICON.search}<input id="ms-qin" name="vdn-ms-in" type="search" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" data-form-type="other" data-lpignore="true" enterkeyhint="search" placeholder="Buscar en este mensaje…" value="${esc(MS.qIn||'')}" aria-label="Buscar en este mensaje"></div><span class="ms-innav"><span id="ms-incount" class="bb-note" aria-live="polite">${msInCount()}</span><button class="btn sm" data-act="ms-innav" data-d="-1" aria-label="Coincidencia anterior">▲</button><button class="btn sm" data-act="ms-innav" data-d="1" aria-label="Coincidencia siguiente">▼</button></span><button class="btn ghost" data-act="ms-in-all" title="Buscar esta frase en todos los mensajes">Buscar en todos</button></div>
    <div id="ms-resin" class="bb-sug" style="max-height:26vh">${msInHtml()}</div>`:`<div class="bb-find ms-tfind"><div class="search">${ICON.search}<input id="ms-t" name="vdn-ms-title" type="search" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" data-form-type="other" data-lpignore="true" enterkeyhint="search" placeholder="Buscar mensaje por título o código…" value="${esc(MS.tq||'')}" aria-label="Buscar mensaje por título o código"></div></div>
    ${MS.deep?msDeepPanel():`<section class="ms-gen" aria-label="Buscar dentro de los mensajes"><b class="ms-gen-h">Buscar dentro de los mensajes</b><div class="search">${ICON.search}<input id="ms-q" name="vdn-ms-q" type="search" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" data-form-type="other" data-lpignore="true" enterkeyhint="search" placeholder="Una frase en todos los mensajes…" value="${esc(MS.q||'')}" aria-label="Buscar una frase en todos los mensajes"></div>
    <div class="ms-deep-btns"><button class="btn sm pri" data-act="ms-search-go">🔍 Buscar</button>${MS.en?'':`<button class="btn sm" data-act="ms-deep" title="Encuentra un pasaje aunque solo recuerdes a medias cómo dice">🔎 Búsqueda profunda</button>`}</div>
    <div id="ms-res" class="bb-sug">${msResHtml()}</div></section>`}`}`;
  if(MS.curId){
    const s=MS.cur;
    if(!s) return h+'<div class="loading">Abriendo el mensaje…</div></div>';
    if(MS.edit&&can){
      const txt=s.paras.map(p=>`${p.n} ${p.t}`).join('\n\n');
      return h+`<div class="ms-head"><button class="btn ghost" data-act="ms-edit-cancel">${ICON.back}Cancelar</button><h2>Editar mensaje</h2></div>
        <div class="grid2"><label class="f">Título<input id="ms-e-title" value="${esc(s.title)}"></label><label class="f">Código<input id="ms-e-code" value="${esc(s.code||'')}" placeholder="65-1125"></label><label class="f">Ciudad<input id="ms-e-place" value="${esc(s.place||'')}" placeholder="Jeffersonville, Indiana, E.U.A."></label></div>
        <p class="muted" style="margin:0;font-size:13px">Cada párrafo empieza con su número y se separa del siguiente con una línea en blanco. Puedes corregir el texto, unir o separar párrafos.</p>
        <textarea id="ms-e-text" spellcheck="true" style="width:100%;min-height:60vh;font:inherit;font-size:16px;line-height:1.5;padding:12px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:inherit;resize:vertical">${esc(txt)}</textarea>
        <div class="actions"><button class="btn pri" data-act="ms-edit-save">Guardar cambios</button><button class="btn" data-act="ms-edit-cancel">Cancelar</button>${S.isAdmin?`<span style="flex:1"></span>${V.confirm==='ms-del'?`<span class="confirm">¿Borrar este mensaje? <button class="btn danger" data-act="ms-del-yes">Sí, borrar</button><button class="btn" data-act="confirm-no">No</button></span>`:`<button class="btn ghost danger" data-act="ms-del">Borrar mensaje</button>`}`:''}</div></div>`;
    }
    h+=`<div class="ms-head"><button class="btn ghost" data-act="ms-back">${ICON.back}Mensajes</button><h2>${esc(s.title)}${s.place?`<small style="display:block;font-family:var(--f-ui);font-size:13.5px;color:var(--muted);font-weight:500;margin-top:2px">${esc(s.place)}</small>`:''}</h2><code style="color:var(--accent)">${esc(s.code||'')}</code>${can&&!msIsEn(s.id)?`<button class="btn" data-act="ms-edit">${ICON.edit}Editar</button>`:''}</div>${msAudBar()}
      <div class="bb-vlist" id="ms-plist" style="max-height:66vh">${s.paras.map((p,i)=>`<button class="ms-p${onP&&onP.id===s.id&&onP.p===i?' onscr':''}" data-act="ms-p" data-i="${i}" aria-current="${MS.p===i}" title="Doble clic: proyectar · Ctrl+clic en una palabra: proyectar desde ahí"><b>${esc(p.n)}</b>${msAudOk()?`<span class="ms-pplay" data-act="ms-aplay" data-i="${i}" role="button" title="Escuchar desde este párrafo (o mantén presionada una palabra para empezar desde ahí)">▶</span>`:''}<span class="t">${MS.qIn&&MS.qIn.trim().length>1?msMark(p.t,MS.qIn):esc(p.t)}</span></button>`).join('')}</div>`;
    if(can&&!LECT.ctl) h+=lectCtlBtn();
    if(can&&LECT.ctl){ const P=MS.p!=null?s.paras[MS.p]:null; const steps=P?msSteps(P.t):0; const onThis=onP&&onP.id===s.id&&onP.p===MS.p;
      h+=`<div class="bb-bar">
        ${window.bbLiveBox?bbLiveBox(r):''}
        <span class="ref">${P?`Párrafo ${esc(P.n)}${onThis&&steps?` · ${Math.round((MS.part/steps)*100)}% leído`:''}`:'Elige un párrafo'}<small>${MS.live?'● En vivo · ↓↑ o ⏬⏫ bajan/suben el texto y pasan de párrafo · ▶◀ párrafo · F9 negro':'Enter, doble clic o “Proyectar” lo pone en pantalla'}</small></span>
        <button class="btn" data-act="ms-step" data-d="-1" aria-label="Párrafo anterior">◀</button>
        <button class="btn" data-act="ms-scroll" data-d="-1" title="Subir el texto en pantalla (Re Pág)">⏫</button>
        <button class="btn ${MS.live?'':'pri'}" data-act="ms-proj" aria-pressed="${MS.live}">${ICON.screen}${MS.live?'En vivo':'Proyectar'}</button>
        <button class="btn" data-act="ms-scroll" data-d="1" title="Bajar el texto en pantalla (Av Pág)">⏬</button>
        <button class="btn" data-act="ms-step" data-d="1" aria-label="Párrafo siguiente">▶</button>
        <select id="ms-auto" class="bb-ver" title="Desplazamiento automático mientras se lee" aria-label="Desplazamiento automático">${[[0,'Auto: no'],[0.6,'Auto: lento'],[1,'Auto: normal'],[1.6,'Auto: rápido']].map(([v,t])=>`<option value="${v}" ${+MS.auto===v?'selected':''}>${t}</option>`).join('')}</select>
        <button class="btn" data-act="ms-mode" data-m="black" aria-pressed="${r&&r.mode==='black'}" title="F9">Negro</button>
        <button class="btn" data-act="ms-mode" data-m="logo" aria-pressed="${r&&r.mode==='logo'}">Logo</button>
        <button class="btn" data-act="proj-style">🎨 Fondo</button><button class="btn" data-act="open-proj">Abrir pantalla</button>${LECT.ctl?'<button class="btn ghost" data-act="lect-ctl" data-on="0" title="Volver a solo lectura">✕ Ocultar</button>':''}</div>`; }
    return h+'</div>';
  }
  if(MS.err) h+=`<div class="banner">${esc(MS.err)}</div>`;
  if(!MS.list) h+='<div class="loading">Cargando mensajes…</div>';
  else if(!MS.list.length&&document.getElementById('dk-sync')){ clearTimeout(MS.rt); MS.rt=setTimeout(()=>{ if(V.view==='mensaje') msLoadList(true); },5000); h+=`<div class="empty"><b>⏳ Bajando los Mensajes a esta PC…</b>La primera vez necesita internet. Aparecen aquí solos en cuanto terminen.</div>`; }
  else if(!MS.list.length) h+=`<div class="empty"><b>Aún no hay mensajes</b>${can?'Usa “Importar mensajes” para agregarlos.':'El equipo todavía no ha subido mensajes.'}</div>`;
  else { const hasA=!MS.en&&MS.list.some(s=>s.audio); const L=MS.onlyA&&hasA?MS.list.filter(s=>s.audio):MS.list;
    if(hasA) h+=`<div class="ms-afilter"><button class="btn sm ${MS.onlyA?'pri':'ghost'}" data-act="ms-onlya" aria-pressed="${!!MS.onlyA}">🔊 Solo los que tienen audio en español</button>${MS.onlyA?'<button class="btn sm ghost" data-act="ms-onlya">Ver todos</button>':''}</div>`;
    h+=`<div class="ms-list" id="ms-list">${msListHtml(L)}</div>`; }
  if(can&&!MS.en&&MS.list) h+=`<div class="ms-imp"><div class="ms-head"><b style="flex:1">Biblioteca de mensajes</b><label class="btn" style="cursor:pointer">＋ Importar mensajes<input type="file" id="ms-file" accept=".pdf,.txt,.zip,application/pdf,text/plain,application/zip" multiple hidden></label></div>
    ${MS.imp?`<p style="margin:8px 0 0">${esc(MS.imp)}</p>`:`<p class="muted" style="margin:6px 0 0;font-size:13px">Descarga los mensajes en PDF (por ejemplo desde Message Hub) y súbelos aquí: puedes elegir muchos a la vez o un .zip. Se guardan solo para el equipo.</p>`}</div>`;
  return h+'</div>';
};
/* Lista de mensajes filtrada por el buscador de títulos (título, código o ciudad) */
function msListHtml(L){ const q=msNorm(MS.tq||'').trim(); const toks=q.split(/\s+/).filter(Boolean);
  const F=toks.length?L.filter(s=>{ const n=msNorm(`${s.code||''} ${s.title||''} ${s.place||''}`); return toks.every(t=>n.includes(t)); }):L;
  if(!F.length) return `<p class="bb-note">Ningún título coincide con “${esc(MS.tq)}”. Si buscas una frase del contenido, usa <b>Buscar dentro de los mensajes</b>.</p>`;
  return F.map(s=>`<button class="ms-row" data-act="ms-open" data-id="${esc(s.id)}"><code>${esc(s.code||'—')}</code><span>${esc(s.title)}${s.audio&&!MS.en?' <span class="ms-has-a" title="Tiene audio en español">🔊</span>':''}${s.place?`<small>${esc(s.place)}</small>`:''}</span></button>`).join(''); }
function msListCur(){ const hasA=!MS.en&&(MS.list||[]).some(s=>s.audio); return MS.onlyA&&hasA?MS.list.filter(s=>s.audio):(MS.list||[]); }
/* Contador y flechas de la búsqueda dentro del mensaje */
function msInCount(){ const H=msInHits(); if(!H) return ''; if(!H.length) return '0'; return MS.inIdx>=0?`${MS.inIdx+1} de ${H.length}`:`${H.length}`; }
function msInNav(d){ const H=(msInHits()||[]).slice().sort((x,y)=>x.i-y.i); if(!H.length) return; const k=MS.inIdx??-1; MS.inIdx=k<0?(d>0?0:H.length-1):(k+d+H.length)%H.length; msGoPara(H[MS.inIdx].i,true); const c=$('#ms-incount'); if(c) c.textContent=msInCount(); }
function msMark(text,q){ const toks=msNorm(q).split(/[^a-z0-9ñ]+/).filter(t=>t.length>1); let out=esc(text); for(const t of toks){ const re=new RegExp('('+t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').split('').map(c=>({a:'[aáà]',e:'[eéè]',i:'[iíì]',o:'[oóò]',u:'[uúùü]',n:'[nñ]'}[c]||c)).join('')+')','gi'); out=out.replace(re,'<mark>$1</mark>'); } return out; }
/* Buscar dentro del mensaje abierto */
function msInHits(){ const s=MS.cur, q=(MS.qIn||'').trim(); if(!s||q.length<2) return null; const toks=msNorm(q).split(/[^a-z0-9ñ]+/).filter(t=>t.length>1); if(!toks.length) return null; const phrase=toks.join(' ');
  const out=[]; s.paras.forEach((p,i)=>{ const n=msNorm(p.t); if(toks.every(t=>n.includes(t))){ const at=Math.max(0,n.indexOf(n.includes(phrase)?phrase:toks[0])-60); out.push({i,n:p.n,exact:n.includes(phrase),snip:(at?'…':'')+p.t.slice(at,at+200)+(p.t.length>at+200?'…':'')}); } });
  return out.sort((a,b)=>(b.exact?1:0)-(a.exact?1:0)||a.i-b.i); }
function msInHtml(){ const H=msInHits(); if(!H) return ''; if(!H.length) return '<p class="bb-note">No aparece en este mensaje. Prueba con otra palabra o “Buscar en todos”.</p>';
  return `<p class="bb-note" style="margin:0 2px">${H.length} ${H.length===1?'párrafo':'párrafos'} · Enter va al siguiente</p>`+H.slice(0,40).map(h=>`<button data-act="ms-inhit" data-i="${h.i}"><b>Párrafo ${esc(h.n)}</b><small class="ms-snip">${msMark(h.snip,MS.qIn)}</small></button>`).join(''); }
function msDeepPanel(){ if(MS.dq==null) MS.dq=MS.q||'';
  return `<section class="ms-deep-panel" aria-label="Búsqueda profunda"><div class="ms-deep-head"><span class="ms-deep-ic">🔎</span><b>Búsqueda profunda</b><span style="flex:1"></span><button class="btn sm ghost" data-act="ms-deep-off" title="Volver a la búsqueda normal">✕ Cerrar</button></div>
    <p class="ms-deep-how"><b>Cómo usarla:</b> escribe lo que recuerdes de un pasaje, aunque no sea exacto (otras palabras, faltas de ortografía, otro orden) y toca <b>Buscar a fondo</b>. Tarda unos segundos. Solo muestra párrafos reales del Mensaje.</p>
    <div class="ms-deep-row"><div class="search">${ICON.search}<input id="ms-dq" type="search" autocomplete="off" enterkeyhint="search" placeholder="Ej.: el águila que vuela por encima de la tormenta" value="${esc(MS.dq)}" aria-label="Lo que recuerdas"></div><button class="btn pri" data-act="ms-deep-go">🔎 Buscar a fondo</button></div>
    <div id="ms-dres" class="bb-sug">${msDeepHtml()}</div></section>`; }
function msDeepHtml(){ const R=MS.dres; if(!R) return ''; if(R.loading) return '<p class="bb-note">🔎 Buscando a fondo… (puede tardar unos segundos)</p>'; if(R.err) return '<p class="bb-note">No se pudo buscar ahora. Inténtalo de nuevo.</p>';
  const row=x=>`<button data-act="ms-go" data-id="${esc(x.id)}" data-n="${esc(x.n)}"><b>${esc(x.code)} · Párrafo ${esc(x.n)}</b> <span class="bb-note">${esc(x.title)}</span><small class="ms-snip">${msMarkDeep(x.snip,R.palabras||[])}</small></button>`;
  let h=''; if((R.picks||[]).length) h+=`<p class="bb-note ms-deep-h">✨ Los que mejor coinciden con lo que recuerdas</p>`+R.picks.map(row).join('');
  if((R.others||[]).length) h+=`<p class="bb-note ms-deep-h">${(R.picks||[]).length?'Otros parecidos':R.ia===false?'Ordenados por parecido (sin la ayuda de la IA: sin internet o se alcanzó el límite)':'Parecidos'}</p>`+R.others.map(row).join('');
  return (R.picks||[]).length||(R.others||[]).length?h:'<p class="bb-note">No encontré nada parecido. Prueba con otras palabras que recuerdes (un nombre, un lugar, una palabra poco común).</p>'; }
/* Resalta las palabras recordadas y sus parecidas (misma raíz) */
function msMarkDeep(text,words){ let out=esc(text); for(const w of words){ const st=w.length>6?w.slice(0,Math.max(4,w.length-3)):w; const re=new RegExp('(?<![\\p{L}])('+st.split('').map(c=>({a:'[aáà]',e:'[eéè]',i:'[iíì]',o:'[oóò]',u:'[uúùü]',n:'[nñ]',b:'[bv]',v:'[bv]',s:'[szc]',z:'[szc]'}[c]||c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))).join('')+'[\\p{L}]*)','giu'); out=out.split(/(<[^>]*>)/).map(seg=>seg.startsWith('<')?seg:seg.replace(re,'<mark>$1</mark>')).join(''); } return out; }
async function msDeep(){ const di=$('#ms-dq'); if(di) MS.dq=di.value; const q=(MS.dq||'').trim(); if(q.length<3){ toast('Escribe un poco más de lo que recuerdas.'); return; } const my=++MS.seq||(MS.seq=1); MS.dres={loading:true}; const b=$('#ms-dres'); if(b) b.innerHTML=msDeepHtml();
  try{ const r=await api('/api/sermons/profunda?q='+encodeURIComponent(q)); if(my!==MS.seq) return; MS.dres=r; }catch{ if(my===MS.seq) MS.dres={err:true}; }
  const b2=$('#ms-dres'); if(b2) b2.innerHTML=msDeepHtml(); }
function msResHtml(){
  if(!MS.q.trim()) return ''; const R=MS.res; if(!R) return '<p class="bb-note">Buscando…</p>';
  let h='';
  for(const x of R.paras||[]) h+=`<button data-act="ms-go" data-id="${esc(x.id)}" data-n="${esc(x.n)}"><b>${esc(x.code)} · Párrafo ${esc(x.n)}</b> <span class="bb-note">${esc(x.title)}</span><small class="ms-snip">${msMark(x.snip,MS.q)}</small></button>`;
  if(!h&&MS.en) h='<p class="bb-note">No aparece con esas palabras exactas. Prueba con menos palabras.</p>';
  if(!h) h='<p class="bb-note">¿No lo encuentras? No aparece con esas palabras exactas. Prueba la <button class="btn sm" data-act="ms-deep" style="display:inline-flex;margin:0 4px">🔎 Búsqueda profunda</button> para buscarlo aunque no sea exacto.</p>'; if(R.more) h+='<p class="bb-note">Hay más resultados: agrega otra palabra para afinar.</p>';
  return h;
}
async function msSearch(){
  const q=MS.q.trim(); if(q.length<2){ MS.res=null; const b=$('#ms-res'); if(b) b.innerHTML=''; return; }
  const my=++MS.seq||(MS.seq=1);
  try{ const r=await api('/api/sermons/search?q='+encodeURIComponent(q)+(MS.en?'&lang=en':'')); if(my!==MS.seq) return; MS.res=r; }catch{ MS.res={titles:[],paras:[]}; }
  const b=$('#ms-res'); if(b) b.innerHTML=msResHtml();
}
function msScroll(){ const cur=document.querySelector('#ms-plist [aria-current="true"]'); const L=$('#ms-plist'); if(cur&&L){ const a=cur.getBoundingClientRect(), b=L.getBoundingClientRect(); if(a.top<b.top||a.bottom>b.bottom) L.scrollTop+=a.top-b.top-L.clientHeight/4; } }
function msSteps(t){ const x=(typeof BB!=='undefined'&&BB.style)||MS.style||{}; const z=+x.sizeMsg||1; const per=Math.max(12,Math.round(40/(z*z)*(x.upperRead?0.82:1))); return Math.max(0,Math.ceil(t.split(/\s+/).length/per)-1); }
/* Posición (en letras) donde se hizo clic dentro de un texto; se ajusta al inicio de la palabra */
/* Mantener presionada una palabra (celular) o Alt+clic (PC): el audio empieza desde esa palabra */
let MSW=null;
function msWordHide(){ const b=document.getElementById('ms-wplay'); if(b) b.remove(); }
function msWordShow(i,off,x,y){ msWordHide(); const P0=MS.cur&&MS.cur.paras[i]; if(!P0) return; const w=(P0.t.slice(off).match(/^\S+/)||[''])[0].replace(/[.,;:!?¡¿"“”()]+$/,'').slice(0,24);
  const b=document.createElement('button'); b.id='ms-wplay'; b.className='ms-wplay'; b.dataset.act='ms-wplay'; b.dataset.i=i; b.dataset.o=off; b.textContent=`▶ Escuchar desde «${w}»`;
  b.style.left=Math.max(8,Math.min(innerWidth-250,x-110))+'px'; b.style.top=Math.max(8,y-64)+'px'; document.body.appendChild(b); clearTimeout(msWordShow.t); msWordShow.t=setTimeout(msWordHide,6000); }
document.addEventListener('pointerdown',e=>{ if(!e.target.closest||e.target.closest('#ms-wplay')) return; msWordHide(); const t=e.target.closest('#ms-plist .ms-p .t'); if(!t||V.view!=='mensaje'||!msAudOk()) return;
  const btn=t.closest('.ms-p'), i=+btn.dataset.i, x=e.clientX, y=e.clientY;
  MSW={x,y,tm:setTimeout(()=>{ const P0=MS.cur&&MS.cur.paras[i]; if(!P0) return; const off=msCaretOffset({clientX:x,clientY:y},t,P0.t); MSW.fired=true; msWordShow(i,off,x,y); if(navigator.vibrate) navigator.vibrate(15); },480)}; },true);
document.addEventListener('pointermove',e=>{ if(MSW&&!MSW.fired&&Math.hypot(e.clientX-MSW.x,e.clientY-MSW.y)>10){ clearTimeout(MSW.tm); MSW=null; } },true);
['pointerup','pointercancel'].forEach(n=>document.addEventListener(n,()=>{ if(MSW&&!MSW.fired){ clearTimeout(MSW.tm); MSW=null; } },true));
/* Tras mantener presionado no se marca el párrafo ni sale el menú del sistema */
document.addEventListener('click',e=>{ if(MSW&&MSW.fired&&e.target.closest&&e.target.closest('#ms-plist .ms-p')){ e.preventDefault(); e.stopPropagation(); MSW=null; } },true);
document.addEventListener('contextmenu',e=>{ if(MSW&&MSW.fired&&e.target.closest&&e.target.closest('#ms-plist')) e.preventDefault(); },true);
function msCaretOffset(e,box,text){ let node=null,off=0;
  try{ if(document.caretPositionFromPoint){ const c=document.caretPositionFromPoint(e.clientX,e.clientY); if(c){ node=c.offsetNode; off=c.offset; } }
    else if(document.caretRangeFromPoint){ const r=document.caretRangeFromPoint(e.clientX,e.clientY); if(r){ node=r.startContainer; off=r.startOffset; } } }catch{}
  if(!node||!box.contains(node)) return 0; const r=document.createRange(); r.setStart(box,0); try{ r.setEnd(node,off); }catch{ return 0; }
  let o=Math.min(r.toString().length,text.length); while(o>0&&!/\s/.test(text[o-1])) o--; while(o<text.length&&/\s/.test(text[o])) o++; return o>=text.length?0:o; }
/* ---- Resaltado (negrita) en citas del Mensaje ----
   Rangos [inicio,fin] de letras dentro del párrafo. Se calculan desde las *negritas* de una cita pegada (WhatsApp)
   o resaltando a mano en la consola. */
/* Formato del texto proyectado: rangos [inicio, fin, estilo] — estilo 'h' resaltado (amarillo), 'b' negrita, 's' sombreado.
   En texto libre también: *resaltado*  **negrita**  ==sombreado== */
function vdnParse(t){ const R=[]; let o='',k=0,m; const re=/\*\*([^*\n]+?)\*\*|==([^=\n]+?)==|\*([^*\n]+?)\*/g;
  while((m=re.exec(t))){ o+=t.slice(k,m.index); const st=m[1]!=null?'b':m[2]!=null?'s':'h'; const g=m[1]!=null?m[1]:m[2]!=null?m[2]:m[3]; R.push([o.length,o.length+g.length,st]); o+=g; k=re.lastIndex; }
  return {t:o+t.slice(k),R}; }
function vdnNorm(R,len){ const L=(Array.isArray(R)?R:[]).filter(r=>Array.isArray(r)&&r.length>=2).map(r=>[Math.max(0,r[0]|0),Math.min(len,r[1]|0),/^[hbs]$/.test(r[2])?r[2]:'h']).filter(r=>r[1]>r[0]).sort((a,b)=>a[0]-b[0]);
  const out=[]; for(const r of L){ const l=out[out.length-1]; if(l&&r[0]<l[1]){ if(r[2]===l[2]){ l[1]=Math.max(l[1],r[1]); continue; } r[0]=l[1]; if(r[1]<=r[0]) continue; } if(l&&r[0]===l[1]&&r[2]===l[2]){ l[1]=r[1]; continue; } out.push(r); } return out.slice(0,80); }
function vdnRich(t,hl,cls){ t=String(t||''); cls=cls||{h:'hl',b:'hb',s:'hs'}; const E=x=>x.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let R=vdnNorm(hl,t.length); if(!R.length&&/\*[^*\n]+\*|==[^=\n]+==/.test(t)){ const p=vdnParse(t); t=p.t; R=p.R; }
  let h='',k=0; for(const [a,b,st] of R){ if(a<k) continue; const tag=st==='s'?'mark':'b'; h+=E(t.slice(k,a))+`<${tag} class="${cls[st]||cls.h}">${E(t.slice(a,b))}</${tag}>`; k=b; } return h+E(t.slice(k)); }
function msHlNorm(R,len){ return vdnNorm(R,len); }
function msRich(t,hl,cls){ const c=cls||'hl'; return vdnRich(t,hl,{h:c,b:c+'-b',s:c+'-s'}); }
/* Aplica un estilo a [a,b] (o lo quita con estilo null): lo que había ahí se reemplaza */
function msHlApply(R,a,b,st,len){ let L=vdnNorm(R,len).flatMap(r=>r[1]<=a||r[0]>=b?[r]:[...(r[0]<a?[[r[0],a,r[2]]]:[]),...(r[1]>b?[[b,r[1],r[2]]]:[])]); if(st) L.push([a,b,st]); return vdnNorm(L,len); }
/* Ubica cada frase en negrita (de lo pegado) dentro del párrafo del Mensaje, aunque cambien tildes o signos */
function msHlFind(para,phrases){ const toks=[]; const re=/[\p{L}\p{N}]+/gu; let m; while((m=re.exec(para))) toks.push({s:m.index,e:m.index+m[0].length,w:msNorm(m[0])});
  const out=[]; for(const ph0 of phrases||[]){ const ph=typeof ph0==='object'&&ph0?ph0.t:ph0, st=typeof ph0==='object'&&ph0?ph0.st:'h'; const W=(String(ph).match(/[\p{L}\p{N}]+/gu)||[]).map(msNorm); if(!W.length) continue;
    let best=null; for(let i=0;i<toks.length;i++){ if(toks[i].w!==W[0]&&(W.length<2||toks[i].w!==W[1])) continue;
      let j=i, k=toks[i].w===W[0]?0:1, hit=0, last=i, miss=0; while(j<toks.length&&k<W.length){ if(toks[j].w===W[k]){ hit++; last=j; j++; k++; miss=0; } else { let f=-1; for(let q=1;q<=2&&j+q<toks.length;q++) if(toks[j+q].w===W[k]){ f=q; break; } if(f>0){ j+=f; } else { k++; miss++; if(miss>2) break; } } }
      const sc=hit/W.length; if(sc>=0.6&&(!best||sc>best.sc)) best={sc,a:toks[i].s,b:toks[last].e}; }
    if(best) out.push([best.a,best.b,st]); }
  return msHlNorm(out,para.length); }
/* Rangos de resaltado guardados para un párrafo (citas del culto o la cita recién pegada) */
/* Texto del párrafo para proyectar: el editado en la cita del culto, o el original */
function msParaText(s,i){ const p=s&&s.paras[i]; if(!p) return ''; try{ if(typeof pjCites==='function'){ const c=pjCites().find(x=>x.sid===s.id&&String(x.n)===String(p.n)); if(c&&typeof c.txt==='string'&&c.txt.trim()) return c.txt; } }catch{} return p.t; }
function msHlFor(sid,n){ try{ if(MS.hlTmp&&MS.hlTmp.sid===sid&&String(MS.hlTmp.n)===String(n)) return MS.hlTmp.hl||[]; if(typeof pjCites==='function'){ const c=pjCites().find(x=>x.sid===sid&&String(x.n)===String(n)); if(c&&c.hl) return c.hl; } }catch{} return []; }
function msGoPara(i,keepFocus){ MS.p=i; MS.part=0; if(keepFocus) MS.focusQ=true; render(); setTimeout(msScroll,20); }
function msOnScreen(){ const s=MS.cur, r=MS.remote; return !!(MS.live&&s&&r&&r.mode==='text'&&r.sermon&&r.sermon.id===s.id&&r.sermon.p===MS.p); }
async function msProject(){
  const s=MS.cur; if(!s||MS.p==null||!S.canWrite||!lectLive(MS.live)) return; const P=s.paras[MS.p]; const PT=msParaText(s,MS.p);
  /* Ctrl+clic en una palabra: el párrafo se proyecta desde esa palabra */
  const from=MS.fromP===MS.p&&MS.from>0&&MS.from<PT.length?MS.from:0; const T=from?'…'+PT.slice(from):PT;
  const steps=msSteps(T); MS.part=Math.max(0,Math.min(MS.part,steps));
  /* Resaltados de esta cita (se corren si se empezó desde una palabra) */
  let hl=vdnNorm(msHlFor(s.id,P.n),PT.length); if(from) hl=hl.map(([a,b,st])=>[a-from+1,b-from+1,st]).filter(([a,b])=>b>1).map(([a,b,st])=>[Math.max(1,a),b,st]); hl=vdnNorm(hl,T.length);
  const st={mode:'text',read:true,title:s.title,text:T,num:P.n,label:'Mensaje',ref:`${s.code||''}${s.code?'\n':''}${s.title}`,sc:steps?MS.part/steps:0,auto:+MS.auto||0,songId:null,programId:null,idx:MS.p,total:s.paras.length,sermon:{id:s.id,p:MS.p,part:MS.part,title:s.title||'',code:s.code||'',date:s.date||'',place:s.place||'',from,hl}};
  MS.remote=st; MS.live=true; render(); setTimeout(msScroll,20);
  try{ MS.remote=await api('/api/proyector',{method:'POST',body:JSON.stringify(st)}); }catch(e){ if(e.message==='auth') lostAuth(); else toast('No se pudo poner en pantalla. Revisa el internet.'); }
  if(V.view==='mensaje') render();
}
async function msMode(m){ const r=MS.remote||{}; if(r.mode===m){ if(MS.p!=null) return msProject(); m='logo'; }
  MS.remote={...r,mode:m}; render(); try{ MS.remote=await api('/api/proyector',{method:'POST',body:JSON.stringify({...r,mode:m})}); }catch{ toast('No se pudo cambiar la pantalla.'); } if(V.view==='mensaje') render(); }
function msStep(d,noProj){
  const s=MS.cur; if(!s) return; if(MS.p==null){ MS.p=d>0?0:s.paras.length-1; }
  else { const p=MS.p+d; if(p<0||p>=s.paras.length) return; MS.p=p; } MS.part=0;
  render(); setTimeout(msScroll,20); if(MS.live&&!noProj) msProject();
}
/* Bajar/subir el texto del párrafo en pantalla; al llegar al final pasa al siguiente párrafo */
function msScrollLive(d){
  const s=MS.cur; if(!s||MS.p==null) return; const r=MS.remote; const onThis=r&&r.sermon&&r.sermon.id===s.id&&r.sermon.p===MS.p&&r.mode==='text';
  if(!onThis){ return msProject(); }
  const P0=s.paras[MS.p].t; const f0=MS.fromP===MS.p&&MS.from>0?MS.from:0; const steps=msSteps(f0?'…'+P0.slice(f0):P0); const np=MS.part+d; MS.auto=0;
  if(np>=0&&np<=steps){ MS.part=np; return msProject(); }
  if(d>0&&MS.p+1<s.paras.length){ MS.p++; MS.part=0; return msProject(); }
  if(d<0&&MS.p>0){ MS.p--; MS.part=msSteps(s.paras[MS.p].t); return msProject(); }
}
/* Importar: PDF, texto o .zip con muchos */
async function msImport(files){
  if(files.some(f=>/\.zip$/i.test(f.name))&&!window.JSZip&&window.ioZip){ try{ await ioZip(); }catch{} }
  const list=[]; for(const f of files){ if(/\.zip$/i.test(f.name)&&window.JSZip){ try{ const z=await JSZip.loadAsync(f); for(const [n,e] of Object.entries(z.files)){ if(e.dir||!/\.(pdf|txt)$/i.test(n)) continue; list.push({name:n.split('/').pop(),blob:await e.async('blob')}); } }catch{ toast('No se pudo abrir el .zip '+f.name); } } else list.push({name:f.name,blob:f}); }
  if(!list.length){ toast('No hay PDF ni texto para importar.'); return; }
  let ok=0, bad=[]; for(let i=0;i<list.length;i++){ const it=list[i]; MS.imp=`Importando ${i+1} de ${list.length}: ${it.name}…`; if(V.view==='mensaje') render();
    try{ const send=body=>fetch('/api/sermons/import',{method:'POST',headers:{Authorization:'Bearer '+S.token,'X-File-Name':encodeURIComponent(it.name),'Content-Type':'application/octet-stream'},body});
      let r=await send(it.blob);
      /* Si el servidor no pudo leer el PDF (p. ej. en la PC sin el lector), se lee aquí en el navegador y se envía como texto */
      if(!r.ok&&r.status===422&&/\.pdf$/i.test(it.name)&&window.readPdfBrowser){ try{ const pages=await readPdfBrowser(new File([it.blob],it.name,{type:'application/pdf'})); const txt=(pages||[]).join('\n\n'); if(txt.trim().length>200) r=await send(new Blob([txt],{type:'text/plain'})); }catch{} }
      if(r.ok) ok++; else bad.push(it.name); }catch{ bad.push(it.name); } }
  MS.imp=`Listo: ${ok} ${ok===1?'mensaje importado':'mensajes importados'}.${bad.length?` No se pudieron leer ${bad.length}: ${bad.slice(0,5).join(', ')}${bad.length>5?'…':''}`:''}`;
  await msLoadList(true); render();
}
async function msSaveEdit(){
  const s=MS.cur; if(!s) return; const raw=($('#ms-e-text').value||'').replace(/\r/g,'');
  const paras=[]; let last=0;
  for(const blk of raw.split(/\n\s*\n/)){ const b=blk.replace(/\s+/g,' ').trim(); if(!b) continue;
    const m=b.match(/^(?:¶\s*)?(\d{1,4}[a-z]?)[.)]?\s+(.+)$/i);
    if(m){ paras.push({n:m[1],t:m[2]}); last=parseInt(m[1],10)||last; } else { last++; paras.push({n:String(last),t:b}); } }
  if(!paras.length){ toast('El texto está vacío.'); return; }
  try{ MS.cur=await api('/api/sermons/'+encodeURIComponent(s.id),{method:'PUT',body:JSON.stringify({title:$('#ms-e-title').value,code:$('#ms-e-code').value,place:$('#ms-e-place').value,paras})}); MS.edit=false; MS.p=null; toast('Mensaje guardado.'); msLoadList(true); render(); }
  catch(e){ if(e.message==='auth') lostAuth(); else toast('No se pudo guardar.'); }
}
function msAfter(){
  const qn=$('#ms-qin'); if(qn){ const upd=()=>{ const b=$('#ms-resin'); if(b) b.innerHTML=msInHtml(); const c=$('#ms-incount'); if(c) c.textContent=msInCount(); const L=$('#ms-plist'); if(L){ const s=MS.cur; L.querySelectorAll('.ms-p').forEach(el=>{ const p=s.paras[+el.dataset.i]; el.innerHTML=`<b>${esc(p.n)}</b>${MS.qIn&&MS.qIn.trim().length>1?msMark(p.t,MS.qIn):esc(p.t)}`; }); } };
    qn.addEventListener('input',e=>{ MS.qIn=e.target.value; MS.inIdx=-1; clearTimeout(MS.ti); MS.ti=setTimeout(upd,120); });
    qn.addEventListener('keydown',e=>{ if(e.key==='Escape'){ MS.qIn=''; qn.value=''; upd(); qn.blur(); } else if(e.key==='Enter'){ e.preventDefault(); msInNav(e.shiftKey?-1:1); } });
    if(MS.focusQ){ MS.focusQ=false; qn.focus(); const n=qn.value.length; try{ qn.setSelectionRange(n,n); }catch{} } }
  const qi=$('#ms-q'); if(qi){ qi.addEventListener('input',e=>{ MS.q=e.target.value; clearTimeout(MS.t); MS.res=null; const b=$('#ms-res'); if(b&&!MS.q.trim()) b.innerHTML=''; MS.t=setTimeout(msSearch,220); });
    qi.addEventListener('keydown',e=>{ if(e.key==='Enter'&&MS.deep){ e.preventDefault(); msDeep(); return; } if(e.key==='Escape'){ MS.q=''; qi.value=''; MS.res=null; $('#ms-res').innerHTML=''; qi.blur(); } });
    if(MS.focusQ){ MS.focusQ=false; qi.focus(); const n=qi.value.length; try{ qi.setSelectionRange(n,n); }catch{} } }
  const ti=$('#ms-t'); if(ti){ ti.addEventListener('input',e=>{ MS.tq=e.target.value; const b=$('#ms-list'); if(b) b.innerHTML=msListHtml(msListCur()); });
    ti.addEventListener('keydown',e=>{ if(e.key==='Escape'){ MS.tq=''; ti.value=''; const b=$('#ms-list'); if(b) b.innerHTML=msListHtml(msListCur()); ti.blur(); } else if(e.key==='Enter'){ e.preventDefault(); ti.blur(); } }); }
  const dqi=$('#ms-dq'); if(dqi){ dqi.addEventListener('input',e=>{ MS.dq=e.target.value; }); dqi.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); msDeep(); } else if(e.key==='Escape'){ MS.deep=false; render(); } }); }
  qi&&qi.addEventListener('keydown',e=>{ if(e.key==='Enter'&&!MS.deep){ e.preventDefault(); clearTimeout(MS.t); msSearch(); } });
  const L=$('#ms-plist'); if(L){ L.scrollTop=MS.listScroll||0; L.addEventListener('scroll',()=>{ MS.listScroll=L.scrollTop; },{passive:true}); }
  const au=$('#ms-auto'); if(au) au.addEventListener('change',e=>{ MS.auto=+e.target.value; if(MS.live&&MS.p!=null) msProject(); });
  const fi=$('#ms-file'); if(fi) fi.addEventListener('change',()=>{ const f=[...fi.files]; fi.value=''; if(f.length) msImport(f); });
}
document.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-act]'); if(!el) return; const a=el.dataset.act, d=el.dataset;
  if(a==='ms-open') msOpen(d.id,null);
  else if(a==='ms-lang') msSetLang(d.l==='en');
  else if(a==='ms-onlya'){ MS.onlyA=!MS.onlyA; render(); }
  else if(a==='ms-deep'){ MS.deep=true; MS.dq=MS.q||''; MS.dres=null; render(); const di=$('#ms-dq'); if(di){ di.focus(); try{ di.setSelectionRange(di.value.length,di.value.length); }catch{} } if(MS.dq.trim().length>=3) msDeep(); }
  else if(a==='ms-deep-go'){ msDeep(); }
  else if(a==='ms-search-go'){ clearTimeout(MS.t); msSearch(); }
  else if(a==='ms-deep-off'){ MS.deep=false; MS.dres=null; render(); if(MS.q.trim().length>1) msSearch(); }
  else if(a==='ms-go'){ (async()=>{ const gq=MS.deep?'':MS.q; await msOpen(d.id,null); const s=MS.cur; if(!s) return; MS.qIn=gq; const i=s.paras.findIndex(p=>p.n===d.n); MS.p=i>=0?i:null; MS.part=0; render(); setTimeout(msScroll,30); })(); }
  else if(a==='ms-aplay'){ msAudPlayFrom(+d.i); }
  else if(a==='ms-wplay'){ msWordHide(); msAudPlayFrom(+d.i,+d.o); }
  else if(a==='ms-aud'){ const el=msAudEl(); if(d.op==='play') el.play().catch(()=>{}); else el.pause(); }
  else if(a==='ms-aud-mark'){ const el=msAudEl(); if(MS.p==null) return; (async()=>{ try{ const r=await api('/api/sermons/audio/'+encodeURIComponent(MSA.code.replace(/^en:/,''))+'/marca'+msAudQ(),{method:'POST',body:JSON.stringify({i:MS.p,t:el.currentTime})}); MSA.info.anchors=r.anchors||[]; MSA.now=-1; toast('📍 Listo: el párrafo '+MS.cur.paras[MS.p].n+' empieza en '+msHms(el.currentTime)+'. Los demás se ajustan solos.'); render(); }catch{ toast('No se pudo guardar la marca.'); } })(); }
  else if(a==='ms-back'){ MS.curId=null; MS.p=null; MS.edit=false; render(); }
  else if(a==='ms-edit'){ MS.edit=true; V.confirm=null; render(); window.scrollTo(0,0); }
  else if(a==='ms-edit-cancel'){ MS.edit=false; V.confirm=null; render(); }
  else if(a==='ms-edit-save') msSaveEdit();
  else if(a==='ms-del'){ V.confirm='ms-del'; render(); }
  else if(a==='ms-del-yes'){ (async()=>{ try{ await api('/api/sermons/'+encodeURIComponent(MS.curId),{method:'DELETE'}); toast('Mensaje borrado.'); MS.curId=null; MS.cur=null; MS.edit=false; V.confirm=null; await msLoadList(true); render(); }catch{ toast('No se pudo borrar.'); } })(); }
  else if(a==='ms-p'&&ev.altKey&&msAudOk()&&MS.cur){ const i=+d.i, P0=MS.cur.paras[i]; if(P0){ ev.preventDefault(); msAudPlayFrom(i,msCaretOffset(ev,el.querySelector('.t')||el,P0.t)); } }
  else if(a==='ms-p'&&(ev.ctrlKey||ev.metaKey)&&S.canWrite){ const s0=MS.cur, i=+d.i; if(!s0||!s0.paras[i]) return; const o=msCaretOffset(ev,el.querySelector('.t')||el,s0.paras[i].t);
    MS.p=i; MS.part=0; MS.auto=0; MS.from=o; MS.fromP=o>0?i:null; msProject(); }
  else if(a==='ms-p'){ MS.fromP=null; const i=+d.i; const now=Date.now(); const dbl=MS.lastTap&&MS.lastTap.i===i&&now-MS.lastTap.t<450; MS.lastTap={i,t:now}; if(MS.p!==i){ MS.p=i; MS.part=0; } render(); if(dbl&&S.canWrite){ MS.lastTap=null; MS.part=0; msProject(); } }
  else if(a==='ms-scroll') msScrollLive(+d.d);
  else if(a==='ms-inhit') msGoPara(+d.i,false);
  else if(a==='ms-innav') msInNav(+d.d);
  else if(a==='ms-in-all'){ MS.q=(MS.qIn||'').trim(); MS.res=null; MS.curId=null; MS.cur=null; MS.p=null; MS.deep=false; render(); if(MS.q) msSearch(); setTimeout(()=>{ const x=$('#ms-q'); if(x) x.focus(); },60); }
  else if(a==='ms-proj'){ if(MS.p==null) toast('Primero elige un párrafo.'); else if(MS.live&&MS.remote&&MS.remote.sermon&&MS.remote.mode==='text'&&MS.remote.sermon.p===MS.p){ MS.live=false; render(); toast('Modo en vivo apagado.'); } else msProject(); }
  else if(a==='ms-step') msStep(+d.d);
  else if(a==='ms-mode') msMode(d.m);
});
document.addEventListener('keydown',e=>{
  if(V.view!=='mensaje'||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select')) return;
  if(MS.cur&&(e.key==='ArrowDown'||e.key==='ArrowUp')){ e.preventDefault(); const d=e.key==='ArrowDown'?1:-1;
    /* en vivo: baja/sube el texto dentro del párrafo y sigue con el siguiente; si no, solo marca */
    if(msOnScreen()) msScrollLive(d); else msStep(d,true); }
  else if(MS.cur&&e.key==='ArrowRight'){ e.preventDefault(); msStep(1); }
  else if(MS.cur&&e.key==='ArrowLeft'){ e.preventDefault(); msStep(-1); }
  else if(MS.cur&&(e.key==='PageDown'||e.key===' ')){ e.preventDefault(); msScrollLive(1); }
  else if(MS.cur&&e.key==='PageUp'){ e.preventDefault(); msScrollLive(-1); }
  else if(e.key==='Enter'&&MS.p!=null&&S.canWrite){ e.preventDefault(); MS.part=0; msProject(); }
  else if(e.key.length===1&&/[\p{L}\p{N}]/u.test(e.key)){ e.preventDefault(); MS.focusQ=true; if(MS.curId&&MS.cur){ MS.qIn=e.key; MS.inIdx=-1; render(); } else { MS.q=e.key; render(); clearTimeout(MS.t); MS.t=setTimeout(msSearch,400); } }
});
window.mensajeAfterRender=msAfter;

/* Rueda del mouse sobre la vista previa: el texto en pantalla baja despacio, con transición */
let msWT=0, msWA=0;
async function msGlide(d){ try{ const r=await api('/api/proyector/nav',{method:'POST',body:JSON.stringify({d,kind:'glide'})}); MS.remote=r; if(r&&r.sermon&&MS.cur&&r.sermon.id===MS.cur.id){ MS.p=r.sermon.p; MS.part=r.sermon.part||0; } if(V.view==='mensaje') render(); }catch{} }
document.addEventListener('wheel',e=>{ if(V.view!=='mensaje'||!S.canWrite) return; const box=e.target.closest&&e.target.closest('.bb-live'); if(!box) return; e.preventDefault();
  const r=MS.remote; const onThis=r&&r.sermon&&MS.cur&&r.sermon.id===MS.cur.id&&r.mode==='text'; if(!onThis){ if(Date.now()-msWT>800){ msWT=Date.now(); msScrollLive(1); } return; }
  msWA+=e.deltaY*(e.deltaMode===1?16:1); if(Math.abs(msWA)>=50&&Date.now()-msWT>260){ msWT=Date.now(); const d=msWA>0?1:-1; msWA=0; msGlide(d); } },{passive:false});
