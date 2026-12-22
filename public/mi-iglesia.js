/* Mi iglesia (vozdelanovia.com/mi-iglesia): crear la iglesia desde el teléfono y editar sus alabanzas y programas.
   Todo vive en el Google Drive de la iglesia (carpeta "Voz de la Novia – …", archivo datos.json).
   El programa de Windows/Mac lee estos cambios y los junta con los suyos; y lo que cambia la PC aparece aquí. */
const $=s=>document.querySelector(s); const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const GL='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const API='https://www.googleapis.com';
/* Al elegir la iglesia se abre la app completa (/mi-iglesia/app). ?simple=1 deja la vista sencilla. */
const SIMPLE=new URLSearchParams(location.search).has('simple');
function goIg(id,church,o){ try{ o=o||{}; if(o.key) sessionStorage.setItem('vdn-ig-key',o.key); else sessionStorage.removeItem('vdn-ig-key'); if(o.bk) sessionStorage.setItem('vdn-did-bk',o.bk); else sessionStorage.removeItem('vdn-did-bk'); sessionStorage.setItem('vdn-ig',id); sessionStorage.removeItem('vdn-did'); sessionStorage.setItem('vdn-church',church||'Mi iglesia'); localStorage.setItem('vdn-last-ig',id); localStorage.removeItem('vdn-last-did'); }catch{} location.replace('/mi-iglesia/app'); }
function goApp(id,church){ try{ sessionStorage.removeItem('vdn-ig'); localStorage.removeItem('vdn-last-ig'); sessionStorage.setItem('vdn-did',id); localStorage.setItem('vdn-last-did',id); sessionStorage.setItem('vdn-church',church||'Mi iglesia'); }catch{} location.replace('/mi-iglesia/app'); }
let CID='', TOK='', tc=null, D=null, DID='', V={tab:'songs',q:'',song:null,prog:null,shift:0,chords:true,edit:null};
const ELEGIR=new URLSearchParams(location.search).has('elegir');
const WANT_NEW=new URLSearchParams(location.search).has('crear');
try{ const t=JSON.parse(sessionStorage.getItem('vdn-g')||'null'); if(t&&t.exp>Date.now()+60000) TOK=t.tok; }catch{}
function toast(t){ const d=document.createElement('div'); d.className='toast'; d.textContent=t; document.body.appendChild(d); setTimeout(()=>d.remove(),2600); }

/* ---------- Entrar con Google ---------- */
function home(msg){ $('#tabs').hidden=true; $('#h-out').hidden=true;
  $('#app').innerHTML=`<div class="hero"><div class="in"><a href="/" title="Ir a la página principal" style="color:inherit;text-decoration:none"><img class="emb" src="/bienvenida-emblema.png?v=1" alt="Voz de la Novia"><div class="nm">VOZ DE LA <em>NOVIA</em></div></a>
  <h1>Gestiona tu cuenta</h1><p>Crea tu iglesia o entra a la que ya tienes con la <b>cuenta de Google de tu iglesia</b>. Tus alabanzas y programas se guardan en su Google Drive.</p>
  ${msg?`<p class="err">${esc(msg)}</p>`:''}<div class="sp"></div>
  <button class="gbtn" id="go">${GL}Continuar con Google</button>
  <p class="hint">Te recomendamos una cuenta solo para la iglesia (por ejemplo, tabernaculobetel@gmail.com). Voz de la Novia solo puede ver los archivos que ella misma guardó.<br><a href="/privacidad">Privacidad</a> · <a href="/bienvenida">Descargar para computadora</a> · <a href="https://shalom.vozdelanovia.com/">Soy de Shalom</a></p></div></div>`;
  $('#go').onclick=login; }
async function cfg(){ if(CID) return CID; const j=await (await fetch('/api/google/config')).json(); CID=j.webId||''; return CID; }
async function login(){ try{ if(!await cfg()) return home('La conexión con Google aún no está activada. Inténtalo más tarde.');
    if(!window.google||!google.accounts) return home('No se pudo cargar Google. Revisa tu internet y vuelve a intentarlo.');
    tc=tc||google.accounts.oauth2.initTokenClient({client_id:CID,scope:'https://www.googleapis.com/auth/drive.file openid email',callback:r=>{ if(r.error) return home('No se dio permiso en Google.'); TOK=r.access_token; try{ sessionStorage.setItem('vdn-g',JSON.stringify({tok:TOK,exp:Date.now()+(r.expires_in||3600)*1000})); }catch{} load(); }});
    tc.requestAccessToken({prompt:'select_account'});
  }catch(e){ home('No se pudo entrar con Google.'); } }
async function g(path,init={}){ const r=await fetch(API+path,{...init,headers:{...(init.headers||{}),Authorization:'Bearer '+TOK}});
  if(r.status===401){ TOK=''; try{ sessionStorage.removeItem('vdn-g'); }catch{} throw new Error('auth'); } if(!r.ok) throw new Error('Drive '+r.status); return r; }
const q=s=>encodeURIComponent(s);

/* ---------- Guardar en Drive ---------- */
async function upload(obj,id,parent){
  const body=JSON.stringify(obj); const meta=id?{name:'datos.json'}:{name:'datos.json',parents:[parent],appProperties:{vdn:'datos'},mimeType:'application/json'};
  try{ const r=await g(`/upload/drive/v3/files${id?'/'+id:''}?uploadType=resumable&fields=id`,{method:id?'PATCH':'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':'application/json'},body:JSON.stringify(meta)});
    const loc=r.headers.get('Location'); if(loc){ const p=await fetch(loc,{method:'PUT',headers:{'Content-Type':'application/json'},body}); if(!p.ok) throw new Error('put '+p.status); return (await p.json()).id; } }catch(e){ if(String(e.message)==='auth') throw e; }
  /* Plan B: subida en una sola parte */
  const bd='vdn'+Date.now(); const mp=`--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${bd}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${bd}--`;
  const r=await g(`/upload/drive/v3/files${id?'/'+id:''}?uploadType=multipart&fields=id`,{method:id?'PATCH':'POST',headers:{'Content-Type':'multipart/related; boundary='+bd},body:mp}); return (await r.json()).id;
}
const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
/* Cambia los datos sin pisar lo que otra persona (o la PC) guardó: se vuelve a leer, se aplica el cambio y se sube */
async function save(mut,okMsg){
  try{ const fresh=await (await g(`/drive/v3/files/${DID}?alt=media`)).json(); mut(fresh); fresh.at=Date.now(); fresh.rev=rid(); fresh.by='web'; fresh.deleted=(fresh.deleted||[]).slice(-500);
    await upload(fresh,DID); setD(fresh); if(okMsg) toast(okMsg); return true; }
  catch(e){ if(String(e.message)==='auth'){ home('Tu sesión de Google venció. Entra otra vez.'); return false; } toast('No se pudo guardar. Revisa tu internet.'); return false; } }
function setD(x){ D=x; D.songs=D.songs||[]; D.programs=D.programs||[]; D.songMap=new Map(D.songs.map(s=>[s.id,s]));
  $('#h-t').textContent=D.church||'Mi iglesia'; $('#h-s').textContent='Guardado en Google Drive · '+new Date(D.at||Date.now()).toLocaleString('es',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}); }

/* ---------- Abrir o crear la iglesia ---------- */
/* ---------- Mis iglesias ---------- */
async function myEmail(){ try{ let e=sessionStorage.getItem('vdn-gmail'); if(e) return e; const j=await (await g('/oauth2/v3/userinfo')).json(); e=String(j.email||'').toLowerCase(); if(e) sessionStorage.setItem('vdn-gmail',e); return e; }catch(x){ if(String(x.message)==='auth') throw x; return ''; } }
async function regMine(){ try{ const r=await fetch('/api/reg/mis',{headers:{Authorization:'Google '+TOK}}); if(!r.ok) return []; return (await r.json()).iglesias||[]; }catch{ return []; } }
/* Avisa al registro central que esta iglesia existe (nombre, ciudad, canciones, programas) */
async function regPing(d,email){ try{
  if(!d.reg||!d.regKey){ const k=()=>Array.from(crypto.getRandomValues(new Uint8Array(18)),x=>'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_'[x%64]).join('');
    const reg='dr_'+k().slice(0,16), regKey=k()+k(); if(await save(x=>{ if(!x.reg){ x.reg=reg; x.regKey=regKey; } })){ d.reg=D.reg; d.regKey=D.regKey; } }
  if(!d.reg) return; const pcLinked=(d.songs||[]).length&&d.by==='pc'||!!d.reg&&d.reg.startsWith('pc_');
  await fetch('/api/reg/ping',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:d.reg,secret:d.regKey,tipo:'drive',nombre:d.church||'',lugar:d.place||'',admin_email:pcLinked?undefined:email,
    version:pcLinked?undefined:'teléfono',users:pcLinked?undefined:1,songs:(d.songs||[]).length,programs:(d.programs||[]).length,miembros:email?[{email,rol:'admin',nombre:''}]:[],agregar:true})}); }catch{} }
async function openChurch(id){ DID=id; const d=await (await g(`/drive/v3/files/${id}?alt=media`)).json(); if(!d||d.app!=='vdn-datos') throw new Error('formato');
  setD(d); const email=await myEmail(); await regPing(d,email);
  if(d.nube&&d.reg&&!SIMPLE) return goIg(d.reg,d.church,{key:d.regKey,bk:id});
  if(!SIMPLE) return goApp(DID,d.church); $('#h-out').hidden=false; $('#tabs').hidden=false; render(); }
async function load(pick){
  $('#app').innerHTML='<p class="empty">Buscando tus iglesias…</p>';
  try{
    const L=(await (await g(`/drive/v3/files?q=${q("appProperties has { key='vdn' and value='datos' } and trashed=false")}&fields=files(id,modifiedTime,parents)&orderBy=modifiedTime desc&pageSize=50`)).json()).files||[];
    if(WANT_NEW&&!pick&&!sessionStorage.getItem('vdn-crear-visto')){ try{ sessionStorage.setItem('vdn-crear-visto','1'); }catch{} return createView(L.length); }
    if(pick&&pick!=='__any') return openChurch(pick);
    if(pick==='__any'&&L[0]) return openChurch(L[0].id);
    let last=null; try{ last=sessionStorage.getItem('vdn-did')||localStorage.getItem('vdn-last-did'); }catch{}
    const [names,reg]=await Promise.all([Promise.all(L.map(async x=>{ try{ const p=x.parents&&x.parents[0]; return p?(await (await g(`/drive/v3/files/${p}?fields=name`)).json()).name.replace(/^Voz de la Novia – /,''):'Iglesia'; }catch{ return 'Iglesia'; } })),regMine()]);
    const norm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
    const others=reg.filter(r=>(r.tipo!=='drive'||r.nube)&&!names.some(n=>norm(n)===norm(r.nombre)));
    const READ=['admin','moderator','editor','lector','pending']; const canIg=r=>r.nube&&READ.includes(r.rol);
    let lastIg=null; try{ lastIg=localStorage.getItem('vdn-last-ig'); }catch{}
    /* Con varias iglesias siempre se elige a mano; solo al volver de una sesión vencida se regresa a la misma */
    const VENCIO=new URLSearchParams(location.search).has('vencio'), total=L.length+others.filter(canIg).length;
    if(!ELEGIR&&(VENCIO||total<=1)){ if(lastIg&&others.some(r=>r.id===lastIg&&canIg(r))) return goIg(lastIg,others.find(r=>r.id===lastIg).nombre);
      if(last&&L.some(x=>x.id===last)) return openChurch(last); if(L.length===1&&!others.length) return openChurch(L[0].id);
      if(!L.length&&others.length===1&&canIg(others[0])) return goIg(others[0].id,others[0].nombre);
      if(!L.length&&!others.length) return createView(0); }
    chooser(L,names,others);
  }catch(e){ if(String(e.message)==='auth') return home(); home('No se pudieron leer los datos de tu iglesia. Inténtalo otra vez.'); }
}
function chooser(L,names,others){
  $('#tabs').hidden=true; $('#h-out').hidden=false; const email=sessionStorage.getItem('vdn-gmail')||'';
  $('#app').innerHTML=`<h2 style="margin-bottom:4px">⛪ Mis iglesias</h2>${email?`<p style="color:var(--mu);margin:0 0 14px;font-size:13.5px">Con la cuenta ${esc(email)}</p>`:''}
    <div class="list">${L.map((x,i)=>`<button class="row" data-pick="${x.id}"><span><b>${esc(names[i])}</b><small>📱 Google Drive · toca para entrar</small></span><span class="k">›</span></button>`).join('')}
    ${others.map(r=>r.tipo==='nube'?`<a class="row" href="${esc(r.abrir)}" style="text-decoration:none;color:inherit"><span><b>${esc(r.nombre)}</b><small>☁️ En la nube · toca para abrir</small></span><span class="k">›</span></a>`
      :r.nube&&['admin','moderator','editor','lector','pending'].includes(r.rol)?`<button class="row" data-ig="${esc(r.id)}" data-n="${esc(r.nombre)}"><span><b>${esc(r.nombre)}</b>${r.lugar?`<small style="display:block">📍 ${esc(r.lugar)}</small>`:''}<small style="display:block">💻 Iglesia compartida · ${r.rol==='lector'||r.rol==='pending'?'solo ver':'puedes editar'} · toca para entrar</small></span><span class="k">›</span></button>`
      :r.rol==='pending'?`<div class="row" style="cursor:default"><span><b>${esc(r.nombre)}</b><small style="display:block">⏳ Tu solicitud espera la aprobación del administrador.</small></span></div>`
      :`<div class="row" style="cursor:default"><span><b>${esc(r.nombre)}</b>${r.lugar?`<small style="display:block">📍 ${esc(r.lugar)}</small>`:''}<small style="display:block">💻 Está en el programa de la computadora de la iglesia. Para usarla en el teléfono, conéctate al mismo Wi-Fi y escanea el código QR de <b>«Conectar teléfono»</b> en la PC.</small></span></div>`).join('')}</div>
    <button class="btn gold" id="c-new" style="width:100%;height:48px;margin-top:14px">+ Crear una iglesia nueva</button>
    <p class="note" style="text-align:center"><button class="back" id="c-out">Salir y entrar con otra cuenta</button></p>`;
  document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>load(b.dataset.pick));
  document.querySelectorAll('[data-ig]').forEach(b=>b.onclick=()=>goIg(b.dataset.ig,b.dataset.n));
  $('#c-new').onclick=()=>createView(L.length); $('#c-out').onclick=()=>$('#h-out').click(); }
function createView(has){
  $('#tabs').hidden=true; $('#h-out').hidden=false;
  const em=sessionStorage.getItem('vdn-gmail')||'';
  $('#app').innerHTML=`${em&&!has?`<div class="note" style="margin:0 0 14px;padding:12px;border:1px solid var(--line,#2a3a3a);border-radius:12px">No encontramos ninguna iglesia en la cuenta <b>${esc(em)}</b>.<br>¿Tu iglesia está en otra cuenta de Google? <button class="back" id="c-other" style="display:inline;padding:0">Entrar con otra cuenta</button></div>`:''}<h2>Crear mi iglesia</h2><p style="color:var(--mu)">Se creará en el Google Drive de esta cuenta la carpeta de tu iglesia. Después podrás agregar alabanzas y programas desde aquí o desde el programa de Windows/Mac.</p>
    <label class="f">Nombre de la iglesia<input id="c-name" placeholder="Ej. Tabernáculo Betel" maxlength="80"></label>
    <label class="f">Ciudad y país<input id="c-place" placeholder="Ej. Lima, Perú" maxlength="80"></label>
    <button class="btn gold" id="c-go" style="width:100%;height:50px">Crear mi iglesia</button>
    ${has?`<p class="note"><button class="back" id="c-skip">Ya tengo una iglesia en esta cuenta → abrirla</button></p>`:''}`;
  setTimeout(()=>$('#c-name').focus(),50);
  const co=$('#c-other'); if(co) co.onclick=()=>{ $('#h-out').click(); setTimeout(login,300); };
  if(has) $('#c-skip').onclick=()=>{ location.href='/mi-iglesia?elegir=1'; };
  $('#c-go').onclick=async()=>{ const name=$('#c-name').value.trim(); if(name.length<2) return toast('Escribe el nombre de tu iglesia.'); const b=$('#c-go'); b.disabled=true; b.textContent='Creando…';
    try{ const fr=await (await g('/drive/v3/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:`Voz de la Novia – ${name}`,mimeType:'application/vnd.google-apps.folder',appProperties:{vdn:'iglesia'},description:'Datos de Voz de la Novia de tu iglesia (vozdelanovia.com). No los muevas ni los borres.'})})).json();
      const d={app:'vdn-datos',v:1,church:name,place:($('#c-place')?.value||'').trim().slice(0,80),at:Date.now(),rev:rid(),by:'web',songs:[],programs:[],deleted:[]};
      DID=await upload(d,null,fr.id); setD(d); await regPing(d,await myEmail()); if(!SIMPLE) return goApp(DID,name); setD(d); $('#tabs').hidden=false; V.tab='songs'; render(); toast('¡Tu iglesia quedó creada!');
    }catch(e){ if(String(e.message)==='auth') return home(); toast('No se pudo crear. Inténtalo otra vez.'); b.disabled=false; b.textContent='Crear mi iglesia'; } };
}

/* ---------- Acordes ---------- */
const SH=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'], FL=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
const NI={C:0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11,Cb:11,'E#':5,Fb:4,'B#':0};
const KEYS=['C','C#','Db','D','Eb','E','F','F#','Gb','G','Ab','A','Bb','B','Cm','C#m','Dm','D#m','Ebm','Em','Fm','F#m','Gm','G#m','Am','Bbm','Bm'];
function tr(ch,n){ if(!n) return ch; return ch.replace(/(^|\/)([A-G](?:#|b)?)/g,(m,p,r)=>{ const i=NI[r]; if(i==null) return m; const k=((i+n)%12+12)%12; return p+(/b/.test(r)?FL:SH)[k]; }); }
function sheet(body,shift,chords){ let out='', gap=true;
  for(const raw of String(body||'').split(/\r?\n/)){
    const line=raw.replace(/\s+$/,'');
    if(/^\s*#/.test(line)){ out+=`<div class="sec">${esc(line.replace(/^\s*#+\s*/,''))}</div>`; gap=true; continue; }
    if(!line.trim()){ if(!gap) out+='<div class="gap"></div>'; gap=true; continue; }
    gap=false;
    if(!/\[[^\]]+\]/.test(line)){ out+=`<div class="ln">${esc(line)}</div>`; continue; }
    if(!chords){ const t=line.replace(/\[[^\]]*\]/g,''); if(t.trim()) out+=`<div class="ln">${esc(t)}</div>`; continue; }
    const parts=line.split(/(\[[^\]]+\])/); let segs=[], c='';
    for(const p of parts){ if(/^\[[^\]]+\]$/.test(p)){ if(c) segs.push([c,'']); c=p.slice(1,-1); } else if(p||c){ segs.push([c,p]); c=''; } }
    if(c) segs.push([c,'']);
    out+='<div class="ln wc">'+segs.map(([ch,t])=>`<span class="sg"><span class="c">${ch?esc(tr(ch,shift)):'&nbsp;'}</span><span>${t?esc(t):'&nbsp;'}</span></span>`).join('')+'</div>';
  }
  return `<div class="sheet">${out||'<p class="empty">Esta alabanza aún no tiene letra.</p>'}</div>`; }
/* Pegar una canción con los acordes ARRIBA de la letra → los pone dentro de la letra [G]así */
const CH_RE=/^\(?[A-G](#|b)?(m|maj|min|dim|aug|sus|add|M)?\d*(\/[A-G](#|b)?)?\)?$/;
const isChordLine=l=>{ const t=l.trim().split(/\s+/).filter(Boolean); return t.length>0&&t.every(x=>CH_RE.test(x)||/^[|\-–x\d]+$/.test(x)); };
function chordsOverLyrics(text){ const L=String(text).replace(/\r/g,'').split('\n'); const out=[];
  for(let i=0;i<L.length;i++){ const a=L[i];
    if(isChordLine(a)&&!/\[/.test(a)){ const b=L[i+1]; const pos=[]; a.replace(/\S+/g,(m,o)=>{ pos.push([o,m]); return m; });
      if(b!=null&&b.trim()&&!isChordLine(b)&&!/^\s*#/.test(b)){ let s=b.padEnd(Math.max(b.length,(pos[pos.length-1]||[0])[0]),' ');
        for(let k=pos.length-1;k>=0;k--){ const [o,m]=pos[k]; s=s.slice(0,o)+'['+m.replace(/[()]/g,'')+']'+s.slice(o); }
        out.push(s.replace(/\s+$/,'')); i++; }
      else out.push(pos.map(([,m])=>'['+m.replace(/[()]/g,'')+']').join(' ')); }
    else out.push(a); }
  return out.join('\n'); }
const norm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const fmt=d=>{ const x=new Date(String(d||'')+'T12:00:00'); return isNaN(x)?{m:'',d:'',w:String(d||'')}:{m:x.toLocaleDateString('es',{month:'short'}).replace('.',''),d:x.getDate(),w:x.toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long'})}; };
const keyOpts=sel=>`<option value="">—</option>`+KEYS.map(k=>`<option ${k===sel?'selected':''}>${k}</option>`).join('');

/* ---------- Editar alabanza ---------- */
function songEditor(s){
  const n=!s; s=s||{id:'w'+rid(),title:'',key:'',author:'',body:''};
  $('#tabs').hidden=true; scrollTo(0,0);
  $('#app').innerHTML=`<button class="back" id="bk">← Cancelar</button><h2>${n?'Nueva alabanza':'Editar alabanza'}</h2>
    <div class="two"><label class="f">Título<input id="e-t" value="${esc(s.title)}" maxlength="120"></label><label class="f">Tono<select id="e-k">${keyOpts(s.key)}</select></label></div>
    <label class="f">Autor (opcional)<input id="e-a" value="${esc(s.author||'')}" maxlength="80"></label>
    <label class="f">Letra con acordes<textarea id="e-b" spellcheck="false" placeholder="# Estrofa 1&#10;[G]Señor mi Dios, al [C]contemplar los [G]cielos">${esc(s.body||'')}</textarea></label>
    <div class="help">Escribe los acordes entre corchetes justo antes de la sílaba: <code>[G]Señor mi [C]Dios</code>. Para títulos de partes usa <code># Coro</code>.<br>¿Pegaste una canción con los acordes <b>arriba</b> de la letra? Toca <button class="btn" id="e-conv" style="height:30px;margin-top:6px">Acomodar acordes</button></div>
    <div class="savebar"><button class="btn" id="e-prev">Vista previa</button><button class="btn gold" id="e-save">Guardar</button></div><div id="e-pv"></div>`;
  $('#bk').onclick=()=>{ $('#tabs').hidden=false; render(); };
  $('#e-conv').onclick=()=>{ const t=$('#e-b'); const c=chordsOverLyrics(t.value); if(c===t.value) toast('No encontré acordes arriba de la letra.'); else { t.value=c; toast('Listo: acordes acomodados.'); } };
  $('#e-prev').onclick=()=>{ $('#e-pv').innerHTML='<h3>Vista previa</h3>'+sheet($('#e-b').value,0,true); $('#e-pv').scrollIntoView({behavior:'smooth'}); };
  $('#e-save').onclick=async()=>{ const title=$('#e-t').value.trim(); if(!title) return toast('Escribe el título.');
    let body=$('#e-b').value; if(!/\[[^\]]+\]/.test(body)&&body.split('\n').some(isChordLine)) body=chordsOverLyrics(body);
    const item={...s,title,key:$('#e-k').value,author:$('#e-a').value.trim(),body,updated_at:Date.now()};
    const b=$('#e-save'); b.disabled=true; b.textContent='Guardando…';
    if(await save(d=>{ d.songs=(d.songs||[]).filter(x=>x.id!==item.id); d.songs.push(item); d.songs.sort((a,b)=>String(a.title).localeCompare(String(b.title),'es')); },'Alabanza guardada.')){ V.song=item.id; V.shift=0; $('#tabs').hidden=false; render(); }
    else { b.disabled=false; b.textContent='Guardar'; } };
}
/* ---------- Editar programa ---------- */
function progEditor(p){
  const n=!p; const today=new Date(); const iso=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
  p=JSON.parse(JSON.stringify(p||{id:'w'+rid(),title:'Culto',date:iso,service:'',notes:'',items:[]}));
  $('#tabs').hidden=true; scrollTo(0,0);
  const draw=()=>{ $('#pi').innerHTML=(p.items||[]).map((it,i)=>{ const s=D.songMap.get(it.songId); return `<div class="it"><b>${i+1}. ${esc(s?s.title:'(alabanza borrada)')}</b><select data-k="${i}">${keyOpts(it.key||(s&&s.key)||'')}</select><button data-up="${i}" aria-label="Subir">↑</button><button data-dn="${i}" aria-label="Bajar">↓</button><button data-rm="${i}" aria-label="Quitar">✕</button></div>`; }).join('')||'<p class="empty" style="padding:10px">Aún no agregaste alabanzas.</p>';
    $('#pi').querySelectorAll('[data-k]').forEach(x=>x.onchange=()=>{ p.items[+x.dataset.k].key=x.value; });
    $('#pi').querySelectorAll('[data-up]').forEach(x=>x.onclick=()=>{ const i=+x.dataset.up; if(i>0){ [p.items[i-1],p.items[i]]=[p.items[i],p.items[i-1]]; draw(); } });
    $('#pi').querySelectorAll('[data-dn]').forEach(x=>x.onclick=()=>{ const i=+x.dataset.dn; if(i<p.items.length-1){ [p.items[i+1],p.items[i]]=[p.items[i],p.items[i+1]]; draw(); } });
    $('#pi').querySelectorAll('[data-rm]').forEach(x=>x.onclick=()=>{ p.items.splice(+x.dataset.rm,1); draw(); }); };
  $('#app').innerHTML=`<button class="back" id="bk">← Cancelar</button><h2>${n?'Nuevo programa':'Editar programa'}</h2>
    <div class="two" style="grid-template-columns:1fr 1fr"><label class="f">Fecha<input id="p-d" type="date" value="${esc(p.date)}"></label><label class="f">Nombre<input id="p-t" value="${esc(p.title)}" maxlength="80"></label></div>
    <label class="f">Servicio (opcional)<input id="p-s" value="${esc(p.service||'')}" placeholder="Ej. Culto de la noche" maxlength="80"></label>
    <label class="f">Notas (opcional)<textarea id="p-n" style="min-height:70px;font-family:inherit">${esc(p.notes||'')}</textarea></label>
    <b>Alabanzas</b><div id="pi" style="margin-top:8px"></div>
    <input class="search" id="p-q" placeholder="+ Agregar alabanza: escribe para buscar" style="margin-top:6px"><div class="list" id="p-r" style="margin-top:8px"></div>
    <div class="savebar"><button class="btn gold" id="p-save">Guardar programa</button></div>`;
  draw();
  $('#p-q').oninput=e=>{ const t=norm(e.target.value).trim(); $('#p-r').innerHTML=t?D.songs.filter(s=>norm(s.title).includes(t)).slice(0,8).map(s=>`<button class="row" data-add="${esc(s.id)}"><b>${esc(s.title)}</b><span class="k">${esc(s.key||'')}</span></button>`).join('')||'<p class="empty" style="padding:8px">No hay alabanzas con ese nombre.</p>':'';
    $('#p-r').querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{ const s=D.songMap.get(b.dataset.add); p.items.push({songId:s.id,key:s.key||''}); $('#p-q').value=''; $('#p-r').innerHTML=''; draw(); }); };
  $('#bk').onclick=()=>{ $('#tabs').hidden=false; render(); };
  $('#p-save').onclick=async()=>{ p.date=$('#p-d').value; p.title=$('#p-t').value.trim()||'Culto'; p.service=$('#p-s').value.trim(); p.notes=$('#p-n').value; p.updated_at=Date.now();
    const b=$('#p-save'); b.disabled=true; b.textContent='Guardando…';
    if(await save(d=>{ d.programs=(d.programs||[]).filter(x=>x.id!==p.id); d.programs.unshift(p); d.programs.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))); },'Programa guardado.')){ V.prog=p.id; $('#tabs').hidden=false; render(); }
    else { b.disabled=false; b.textContent='Guardar programa'; } };
}
async function remove(kind,id,name){ if(!confirm(`¿Borrar «${name}»?`)) return;
  if(await save(d=>{ const k=kind==='song'?'songs':'programs'; d[k]=(d[k]||[]).filter(x=>x.id!==id); d.deleted=(d.deleted||[]); d.deleted.push({col:kind==='song'?'songs':'programs',id,at:Date.now()}); },'Borrado.')){ V.song=null; V.prog=null; render(); } }

/* ---------- Pantallas ---------- */
function render(){ document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===V.tab))); const A=$('#app'); scrollTo(0,0);
  if(V.song){ const s=D.songMap.get(V.song); if(!s){ V.song=null; return render(); } const body=(V.ver==='pro'&&s.bodyPro)?s.bodyPro:s.body; const key=s.key?tr(s.key,V.shift):'';
    A.innerHTML=`<button class="back" id="bk">← Volver</button><h2>${esc(s.title)}</h2>${s.author?`<small style="color:var(--mu)">${esc(s.author)}</small>`:''}
    <div class="bar"><div class="seg"><button data-ch="1" aria-pressed="${V.chords}">Con acordes</button><button data-ch="0" aria-pressed="${!V.chords}">Solo letra</button></div>
    ${V.chords?`<div class="seg"><button data-sh="-1">−</button><button disabled style="color:var(--gd);font-weight:700">${key?esc(key):'Tono'}${V.shift?` (${V.shift>0?'+':''}${V.shift})`:''}</button><button data-sh="1">+</button></div>`:''}
    ${s.bodyPro&&s.bodyPro.trim()&&V.chords?`<div class="seg"><button data-ver="" aria-pressed="${V.ver!=='pro'}">Básicos</button><button data-ver="pro" aria-pressed="${V.ver==='pro'}">Original</button></div>`:''}
    <button class="btn" id="s-ed">✏️ Editar</button><button class="btn del" id="s-del">Borrar</button></div>${sheet(body,V.shift,V.chords)}`;
    $('#bk').onclick=()=>{ V.song=null; V.shift=0; render(); }; $('#s-ed').onclick=()=>songEditor(s); $('#s-del').onclick=()=>remove('song',s.id,s.title);
    A.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{ V.chords=b.dataset.ch==='1'; render(); });
    A.querySelectorAll('[data-sh]').forEach(b=>b.onclick=()=>{ V.shift=((V.shift+ +b.dataset.sh)+18)%12-6; render(); });
    A.querySelectorAll('[data-ver]').forEach(b=>b.onclick=()=>{ V.ver=b.dataset.ver; render(); });
    return; }
  if(V.tab==='progs'){
    if(V.prog){ const p=D.programs.find(x=>x.id===V.prog); if(!p){ V.prog=null; return render(); } const f=fmt(p.date);
      A.innerHTML=`<button class="back" id="bk">← Programas</button><h2>${esc(p.title||'Programa')}</h2><small style="color:var(--mu)">${esc(f.w)}${p.service?' · '+esc(p.service):''}</small>
      <div class="bar"><button class="btn" id="p-ed">✏️ Editar</button><button class="btn del" id="p-del">Borrar</button></div>
      ${p.notes?`<p style="white-space:pre-wrap;color:var(--mu)">${esc(p.notes)}</p>`:''}
      <div class="list">${(p.items||[]).map((it,i)=>{ const s=D.songMap.get(it.songId); return s?`<button class="row" data-song="${esc(s.id)}" data-key="${esc(it.key||'')}"><b style="color:var(--mu);width:22px">${i+1}</b><b>${esc(s.title)}</b><span class="k">${esc(it.key||s.key||'')}</span></button>`:''; }).join('')||'<p class="empty">Este programa no tiene alabanzas.</p>'}</div>`;
      $('#bk').onclick=()=>{ V.prog=null; render(); }; $('#p-ed').onclick=()=>progEditor(p); $('#p-del').onclick=()=>remove('prog',p.id,p.title||'Programa');
      A.querySelectorAll('[data-song]').forEach(b=>b.onclick=()=>{ const s=D.songMap.get(b.dataset.song); V.song=b.dataset.song; V.shift=0;
        const a=s&&NI[String(s.key||'').replace(/m.*$/,'')], k=NI[String(b.dataset.key||'').replace(/m.*$/,'')]; if(a!=null&&k!=null) V.shift=((k-a)+18)%12-6; render(); });
      return; }
    const P=D.programs;
    A.innerHTML=`<div class="tool"><button class="add" id="p-new" style="flex:1">+ Nuevo programa</button></div>`+(P.length?`<div class="list">${P.map(p=>{ const f=fmt(p.date); return `<button class="row" data-prog="${esc(p.id)}"><span class="cal"><small>${esc(f.m)}</small><b>${esc(f.d)}</b></span><span><b>${esc(p.title||'Programa')}</b><small>${(p.items||[]).length} alabanzas${p.service?' · '+esc(p.service):''}</small></span></button>`; }).join('')}</div>`:'<p class="empty">Todavía no hay programas. Toca «+ Nuevo programa».</p>');
    $('#p-new').onclick=()=>{ if(!D.songs.length) return toast('Primero agrega algunas alabanzas.'); progEditor(null); };
    A.querySelectorAll('[data-prog]').forEach(b=>b.onclick=()=>{ V.prog=b.dataset.prog; render(); });
    return; }
  const S=D.songs;
  A.innerHTML=`<div class="tool"><input class="search" id="q" type="search" placeholder="Buscar por nombre o letra" value="${esc(V.q)}"><button class="add" id="s-new">+ Nueva</button></div><div class="list" id="L"></div>
    <p class="note">${S.length} alabanzas · se guardan en el Google Drive de tu iglesia${D.by==='pc'?' · actualizado desde la computadora':''}.</p>`;
  const draw=()=>{ const t=norm(V.q).trim().split(/\s+/).filter(Boolean);
    const L=S.filter(s=>!t.length||t.every(w=>norm(s.title).includes(w))||(t.length&&norm(s.body).replace(/\[[^\]]*\]/g,'').includes(t.join(' ')))).slice(0,300);
    $('#L').innerHTML=L.map(s=>`<button class="row" data-song="${esc(s.id)}"><span><b>${esc(s.title)}</b>${s.author?`<small>${esc(s.author)}</small>`:''}</span><span class="k">${esc(s.key||'')}</span></button>`).join('')||`<p class="empty">${S.length?'No se encontró ninguna alabanza.':'Tu iglesia aún no tiene alabanzas. Toca «+ Nueva» para agregar la primera.'}</p>`;
    $('#L').querySelectorAll('[data-song]').forEach(b=>b.onclick=()=>{ V.song=b.dataset.song; V.shift=0; render(); }); };
  $('#q').oninput=e=>{ V.q=e.target.value; draw(); }; $('#s-new').onclick=()=>songEditor(null); draw();
}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{ V.tab=b.dataset.tab; V.song=null; V.prog=null; render(); });
$('#h-out').onclick=()=>{ try{ if(TOK&&window.google) google.accounts.oauth2.revoke(TOK,()=>{}); sessionStorage.removeItem('vdn-g'); sessionStorage.removeItem('vdn-gmail'); sessionStorage.removeItem('vdn-did'); sessionStorage.removeItem('vdn-ig'); sessionStorage.removeItem('vdn-ig-key'); sessionStorage.removeItem('vdn-did-bk'); localStorage.removeItem('vdn-last-did'); localStorage.removeItem('vdn-last-ig'); }catch{} TOK=''; D=null; home(); };
if(TOK) load(); else home(new URLSearchParams(location.search).has('vencio')?'Por seguridad, Google pide confirmar cada hora. Toca el botón de Google para seguir.':undefined);

/* ---------- Instalar como app en el teléfono (Android: un toque · iPhone: Compartir → Agregar a inicio) ---------- */
(function(){
  const STANDALONE=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const FORCE=new URLSearchParams(location.search).has('instalar');
  const MOBILE=IOS||/Android|Mobile/i.test(navigator.userAgent); if(!MOBILE) return; /* en la computadora no se ofrece instalar la app del teléfono */
  let BIP=null; if('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{});
  const no=()=>{ try{ return localStorage.getItem('vdn-inst-no')==='1'; }catch{ return false; } };
  function steps(){ const ios=IOS; const d=document.createElement('div'); d.className='inst-bg'; d.innerHTML=`<div class="inst-box"><h3>📲 Instalar la app</h3>${ios?`<ol><li>Abre esta página en <b>Safari</b>.</li><li>Toca el botón <b>Compartir</b> <span style="font-size:18px">⬆︎</span> (abajo en el centro).</li><li>Elige <b>«Agregar a inicio»</b> y luego <b>Agregar</b>.</li><li>Abre <b>Voz de la Novia</b> desde tu pantalla de inicio.</li></ol>`:`<ol><li>En <b>Chrome</b>, toca el menú <b>⋮</b> (arriba a la derecha).</li><li>Elige <b>«Instalar aplicación»</b> o <b>«Agregar a la pantalla principal»</b>.</li><li>Abre <b>Voz de la Novia</b> desde tu pantalla de inicio.</li></ol><p class="inst-alt">¿Prefieres el archivo? <a href="/dl/android">Descargar la app de Android</a></p>`}<button type="button" class="btn gold" id="inst-ok">Entendido</button></div>`;
    document.body.appendChild(d); d.querySelector('#inst-ok').onclick=()=>d.remove(); d.onclick=e=>{ if(e.target===d) d.remove(); }; }
  function bar(){ if(STANDALONE||document.getElementById('inst')||(no()&&!FORCE)) return;
    const b=document.createElement('div'); b.id='inst'; b.className='inst'; b.innerHTML=`<span class="inst-ic">📲</span><span class="inst-t"><b>Instala la app de tu iglesia</b><small>Ábrela desde tu pantalla de inicio, como cualquier app.</small></span><button type="button" class="inst-go">Instalar</button><button type="button" class="inst-x" aria-label="Cerrar">✕</button>`;
    document.body.appendChild(b);
    b.querySelector('.inst-go').onclick=async()=>{ if(BIP){ BIP.prompt(); const r=await BIP.userChoice.catch(()=>null); BIP=null; if(r&&r.outcome==='accepted') b.remove(); } else steps(); };
    b.querySelector('.inst-x').onclick=()=>{ b.remove(); try{ localStorage.setItem('vdn-inst-no','1'); }catch{} }; }
  const st=document.createElement('style'); st.textContent=`.inst{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:50;display:flex;align-items:center;gap:10px;padding:12px;border-radius:16px;background:#0f2a33;border:1px solid #e9c45a;color:#f3ead7;box-shadow:0 10px 30px rgba(0,0,0,.5);max-width:560px;margin:0 auto}
  .inst-ic{font-size:26px}.inst-t{flex:1;min-width:0}.inst-t b{display:block;font-size:15px}.inst-t small{display:block;font-size:12.5px;opacity:.8}
  .inst-go{border:0;border-radius:999px;background:#e9c45a;color:#1a1408;font-weight:800;padding:10px 16px;cursor:pointer}.inst-x{border:0;background:none;color:#a89f8c;font-size:16px;cursor:pointer;padding:4px}
  .inst-bg{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.65);display:grid;place-items:center;padding:16px}.inst-box{width:min(420px,100%);background:#0f2a33;color:#f3ead7;border:1px solid #e9c45a;border-radius:18px;padding:20px}
  .inst-box h3{margin:0 0 8px;color:#e9c45a}.inst-box ol{margin:0 0 14px;padding-left:20px;line-height:1.7}.inst-box .btn{width:100%;height:46px}.inst-alt{font-size:13px;opacity:.85}.inst-alt a{color:#e9c45a}`; document.head.appendChild(st);
  addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); BIP=e; bar(); });
  addEventListener('appinstalled',()=>{ const b=document.getElementById('inst'); if(b) b.remove(); });
  if(FORCE&&!STANDALONE) setTimeout(()=>{ bar(); if(IOS) steps(); },900);
  else if(IOS&&!STANDALONE) setTimeout(bar,2500);
})();
