/* Mi iglesia con la app completa: es la misma app de Voz de la Novia (Alabanzas, Programas, Biblia, Mensaje, Material),
   pero las alabanzas y los programas se leen y se guardan en el Google Drive de la iglesia (datos.json) en vez del servidor.
   La Biblia, el Mensaje y el Material vienen de vozdelanovia.com como siempre. Proyectar necesita el programa de la PC. */
(function(){
  const ss=k=>{ try{ return sessionStorage.getItem(k); }catch{ return null; } };
  let G=null; try{ G=JSON.parse(ss('vdn-g')||'null'); }catch{}
  const IG=ss('vdn-ig'); /* iglesia de la PC compartida por invitación: sus datos vienen de vozdelanovia.com */
  const DID=IG?null:ss('vdn-did');
  if(!G||!G.tok||(!DID&&!IG)||G.exp<Date.now()+20000){ location.replace('/mi-iglesia'+(G&&(DID||IG)?'?vencio=1':'')); return; }
  window.VDN_DRIVE=true;
  try{ if(!localStorage.getItem('vdn-novedades-vista')){ const x=new XMLHttpRequest(); x.open('GET','/novedades.json',false); x.send(); const N=JSON.parse(x.responseText); if(N[0]) localStorage.setItem('vdn-novedades-vista',N[0].v); } }catch{}
  try{ localStorage.setItem('vdn-token',JSON.stringify('drive')); }catch{}
  const TOK=G.tok, API='https://www.googleapis.com', real=window.fetch.bind(window);
  let D=null, lastRead=0, chain=Promise.resolve();
  const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
  function gone(){ try{ sessionStorage.removeItem('vdn-g'); }catch{} location.replace('/mi-iglesia?vencio=1'); }
  async function gf(path,init={}){ const r=await real(API+path,{...init,headers:{...(init.headers||{}),Authorization:'Bearer '+TOK}}); if(r.status===401){ gone(); throw new Error('auth'); } if(!r.ok) throw new Error('Drive '+r.status); return r; }
  let ROL='admin'; const BK=ss('vdn-did-bk'), IGKEY=ss('vdn-ig-key'); let bkT=null;
  async function driveBackup(obj){ try{ const body=JSON.stringify({...obj,by:'web'}); const r=await real(`${API}/upload/drive/v3/files/${BK}?uploadType=media`,{method:'PATCH',headers:{Authorization:'Bearer '+TOK,'Content-Type':'application/json'},body}); }catch{} }
  addEventListener('beforeunload',()=>{ if(bkT&&D){ clearTimeout(bkT); driveBackup(D); } });
  const regH=(id,key)=>({'x-vdn-iglesia':id,'x-vdn-clave':key,'Content-Type':'application/json'});
  async function readIg(){ const r=await real('/api/reg/ig/'+IG+'/datos',{headers:{Authorization:'Google '+TOK}}); if(r.status===401){ gone(); throw new Error('auth'); }
    const j=await r.json().catch(()=>({})); if(r.status===403){ alert(j.error==='pendiente'?'Tu solicitud todavía espera la aprobación del administrador de la iglesia.':'Ya no tienes acceso a esta iglesia.'); location.replace('/mi-iglesia?elegir=1'); throw new Error('forbidden'); }
    if(!r.ok) throw new Error('nube '+r.status); ROL=j.rol||'lector'; if(BK&&ROL==='admin'&&!bkT){ bkT=setTimeout(()=>{ if(D) driveBackup(D); },20000); } USER.role=ROL==='admin'?'admin':ROL==='lector'?'lector':'moderator'; return JSON.parse(j.data); }
  async function read(){ const d=IG?await readIg():await (await gf(`/drive/v3/files/${DID}?alt=media`)).json(); d.songs=d.songs||[]; d.programs=d.programs||[]; d.playlists=d.playlists||[]; d.deleted=d.deleted||[]; D=d; lastRead=Date.now(); setChurch(d.church); return d; }
  function setChurch(n){ n=String(n||'Mi iglesia'); try{ sessionStorage.setItem('vdn-church',n); }catch{} document.title=n+' · Voz de la Novia'; const f=document.querySelector('.foot span'); if(f) f.textContent=n; }
  async function upload(obj){
    const body=JSON.stringify(obj);
    if(IG){ const r=await real('/api/reg/ig/'+IG+'/datos',{method:'PUT',headers:{Authorization:'Google '+TOK,'Content-Type':'application/json'},body}); if(r.status===401){ gone(); throw new Error('auth'); } if(!r.ok) throw new Error('nube '+r.status);
      /* El administrador guarda además una copia en su Google Drive (respaldo), cada cierto tiempo */
      if(BK){ clearTimeout(bkT); bkT=setTimeout(()=>driveBackup(obj),60000); } return; }
    try{ const r=await gf(`/upload/drive/v3/files/${DID}?uploadType=resumable&fields=id`,{method:'PATCH',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':'application/json'},body:JSON.stringify({name:'datos.json'})});
      const loc=r.headers.get('Location'); if(loc){ const p=await real(loc,{method:'PUT',headers:{'Content-Type':'application/json'},body}); if(p.ok) return; } }catch(e){ if(String(e.message)==='auth') throw e; }
    await gf(`/upload/drive/v3/files/${DID}?uploadType=media`,{method:'PATCH',headers:{'Content-Type':'application/json'},body});
  }
  /* Cada cambio: se vuelve a leer lo último, se aplica y se sube (así no se pisa lo que cambió la PC u otro teléfono) */
  function save(mut){ const job=chain.then(async()=>{ const f=await read(); mut(f); f.at=Date.now(); f.rev=rid(); f.by='web'; f.deleted=f.deleted.slice(-500); await upload(f); D=f; }); chain=job.catch(()=>{}); return job; }
  const J=(o,s=200)=>new Response(o==null?null:JSON.stringify(o),{status:o==null?204:s,headers:{'content-type':'application/json'}});
  const COLS=new Set(['songs','programs','playlists']);
  const USER={id:1,username:'iglesia',name:'MI IGLESIA',full_name:'',role:'admin',email:'',active:true};
  const clean=o=>{ const x={...o}; delete x._shared; return x; };
  window.fetch=async function(input,init={}){
    let url; try{ url=new URL(typeof input==='string'?input:input.url,location.href); }catch{ return real(input,init); }
    if(url.origin!==location.origin||!url.pathname.startsWith('/api/')) return real(input,init);
    const p=url.pathname, m=String(init.method||'GET').toUpperCase();
    try{
      if(p==='/api/data'){ if(!D||Date.now()-lastRead>12000) await read(); USER.name=String(D.church||'MI IGLESIA').toUpperCase().slice(0,24); return J({songs:D.songs.map(x=>x.audio?{...x,audio:x.audio.filter(a=>a&&a.gid)}:x),programs:D.programs,playlists:D.playlists}); }
      if(p==='/api/me'){ if(!D) await read().catch(()=>{}); if(D) USER.name=String(D.church||'MI IGLESIA').toUpperCase().slice(0,24); return J({user:USER}); }
      if(p==='/api/config') { if(!D) await read().catch(()=>{}); return J({name:(D&&D.church)||'Mi iglesia',logo:'/vdn-emblem.jpg?v=1'}); }
      const dm=p.match(/^\/api\/(songs|programs|playlists)\/([^/]+)$/);
      if(dm&&COLS.has(dm[1])&&(m==='PUT'||m==='DELETE')){ const col=dm[1], id=decodeURIComponent(dm[2]);
        if(m==='PUT'){ const b=clean(JSON.parse(init.body||'{}')); await save(d=>{ d[col]=d[col].filter(x=>x.id!==id); d[col].push({...b,id,updated_at:Date.now()}); }); }
        else await save(d=>{ d[col]=d[col].filter(x=>x.id!==id); d.deleted.push({col,id,at:Date.now()}); });
        return J(null); }
      if(p==='/api/batch'&&m==='POST'){ const b=JSON.parse(init.body||'{}'); const W=(b.writes||[]).filter(w=>w&&COLS.has(w.col)&&w.id&&w.data);
        await save(d=>{ for(const w of W){ d[w.col]=d[w.col].filter(x=>x.id!==w.id); d[w.col].push({...clean(w.data),id:w.id,updated_at:Date.now()}); } }); return J({ok:true,count:W.length}); }
      if(p==='/api/logout'){ salir(); return J(null); }
      if(p==='/api/changes/unread') return J({unread:0,pending:0});
      if(p==='/api/changes') return J({changes:[],items:[]});
      if(p==='/api/trash') return J({items:[]});
      if(p==='/api/users') return J({users:[USER]});
      if(p==='/api/team') return J({users:[]});
      if(p==='/api/chat') return J({messages:[]});
      if(p==='/api/user-log') return J({log:[]});
      const ad=p.match(/^\/api\/audio\/([^/]+)\/([a-f0-9]{24}\.[a-z0-9]+)$/);
      if(ad&&m==='DELETE'){ const sid=decodeURIComponent(ad[1]); const cur=(D&&D.songs||[]).find(x=>x.id===sid); const a0=cur&&(cur.audio||[]).find(a=>a.id===ad[2]);
        if(a0&&!a0.web) return J({error:'Este audio se subió desde la computadora: bórralo desde allá.'},403);
        await save(d=>{ const x=d.songs.find(y=>y.id===sid); if(!x) return; x.audio=(x.audio||[]).filter(a=>a.id!==ad[2]); x.updated_at=Date.now(); });
        if(a0&&a0.gid){ try{ await gf('/drive/v3/files/'+a0.gid,{method:'DELETE'}); }catch{} } return J(null); }
      if(/^\/api\/(proyector|medios|fondos|history|audio|programs\/[^/]+\/share)/.test(p)) return J({error:'Solo en el programa de la computadora'},404);
    }catch(e){ return J({error:String(e&&e.message||e)},503); }
    /* Biblia, Mensaje, Material y demás: del servidor, sin la sesión de Drive */
    const h=new Headers(init.headers||{}); h.delete('Authorization'); return real(input,{...init,headers:h});
  };
  /* ---- Audios desde el teléfono: se guardan en Google Drive y se comparten «con el enlace» para que el equipo los escuche ---- */
  async function audFolder(){
    if(DID){ try{ const f=await (await gf(`/drive/v3/files/${DID}?fields=parents`)).json(); if(f.parents&&f.parents[0]) return f.parents[0]; }catch(e){ if(String(e.message)==='auth') throw e; } }
    const k='vdn-aud-folder:'+(ss('vdn-gmail')||''); let id=null; try{ id=localStorage.getItem(k); }catch{}
    if(id){ try{ const f=await (await gf(`/drive/v3/files/${id}?fields=id,trashed`)).json(); if(!f.trashed) return id; }catch(e){ if(String(e.message)==='auth') throw e; } }
    const f=await (await gf('/drive/v3/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Voz de la Novia – Audios',mimeType:'application/vnd.google-apps.folder',description:'Audios de alabanzas que subiste desde Voz de la Novia. Tu iglesia los escucha con el enlace. No los borres.'})})).json();
    try{ localStorage.setItem(k,f.id); }catch{} return f.id; }
  const AT={mp3:'audio/mpeg',m4a:'audio/mp4',aac:'audio/aac',wav:'audio/wav',ogg:'audio/ogg',webm:'audio/webm',flac:'audio/flac','3gp':'audio/3gpp',amr:'audio/amr'};
  const TE={'audio/mpeg':'mp3','audio/mp3':'mp3','audio/mp4':'m4a','audio/x-m4a':'m4a','audio/aac':'aac','audio/wav':'wav','audio/x-wav':'wav','audio/wave':'wav','audio/ogg':'ogg','audio/webm':'webm','audio/flac':'flac','audio/3gpp':'3gp','audio/amr':'amr'};
  window.vdnDriveAudioUpload=async function(songId,file){
    if(file.size>100*1024*1024){ toast('El archivo es muy grande. El máximo es 100 MB.'); return; }
    const ext=(file.name.split('.').pop()||'').toLowerCase(); const type=file.type&&file.type.startsWith('audio/')?file.type:AT[ext];
    if(!type){ toast('Ese archivo no parece un audio. Usa MP3, M4A, WAV u OGG.'); return; }
    const e2=TE[type]||(AT[ext]?ext:'mp3'); const name=file.name.replace(/\.[^.]+$/,'').slice(0,80);
    const prog=document.getElementById('aud-prog'); const P=t=>{ const el=document.getElementById('aud-prog')||prog; if(el){ el.hidden=false; el.textContent=t; } };
    try{
      P('Preparando…'); const folder=await audFolder(); const song=(D&&D.songs||[]).find(x=>x.id===songId);
      const init=await gf('/upload/drive/v3/files?uploadType=resumable&fields=id',{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':type,'X-Upload-Content-Length':String(file.size)},
        body:JSON.stringify({name:(((song&&song.title)||'Alabanza')+' – '+name).slice(0,150)+'.'+e2,parents:[folder],appProperties:{vdn:'audio'}})});
      const loc=init.headers.get('Location'); if(!loc) throw new Error('Drive sin dirección');
      const gid=await new Promise((res,rej)=>{ const x=new XMLHttpRequest(); x.open('PUT',loc); x.setRequestHeader('Content-Type',type);
        x.upload.onprogress=e=>{ if(e.lengthComputable) P('Subiendo a Google Drive… '+Math.round(e.loaded/e.total*100)+'%'); };
        x.onload=()=>{ try{ const j=JSON.parse(x.responseText); if(x.status<300&&j.id) res(j.id); else rej(new Error('Drive '+x.status)); }catch(err){ rej(err); } }; x.onerror=()=>rej(new Error('red')); x.send(file); });
      P('Compartiendo con tu iglesia…');
      await gf(`/drive/v3/files/${gid}/permissions?fields=id`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role:'reader',type:'anyone',allowFileDiscovery:false})});
      const dur=await new Promise(r=>{ try{ const a=new Audio(); a.preload='metadata'; const u=URL.createObjectURL(file); a.onloadedmetadata=()=>{ r(Math.round(a.duration)||0); URL.revokeObjectURL(u); }; a.onerror=()=>r(0); a.src=u; setTimeout(()=>r(0),6000); }catch{ r(0); } });
      const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('')+'.'+e2;
      const by=(ss('vdn-gmail')||'').split('@')[0]||'Teléfono';
      await save(d=>{ const x=d.songs.find(y=>y.id===songId); if(!x) throw new Error('No se encontró la alabanza'); x.audio=[...(x.audio||[]),{id,name,by,at:Date.now(),size:file.size,duration:dur,gid,web:true}]; x.updated_at=Date.now(); });
      const el=document.getElementById('aud-prog'); if(el) el.hidden=true; toast('Audio subido. Tu iglesia ya lo puede escuchar.'); try{ lastSig=''; }catch{} await loadData(); render();
    }catch(e){ const el=document.getElementById('aud-prog'); if(el) el.hidden=true; if(String(e&&e.message)!=='auth') toast('No se pudo subir el audio. Revisa tu conexión e inténtalo otra vez.'); }
  };
  /* El chat del equipo vive en el servidor de cada iglesia (PC): aquí no se conecta */
  const RWS=window.WebSocket; window.WebSocket=function(u,pr){ if(/\/ws\/equipo/.test(String(u))){ const f={readyState:1,send(){},close(){},addEventListener(){},removeEventListener(){}}; return f; } return new RWS(u,pr); };
  Object.assign(window.WebSocket,{CONNECTING:0,OPEN:1,CLOSING:2,CLOSED:3}); window.WebSocket.prototype=RWS.prototype;
  /* Botón «Cambiar de iglesia» del inicio */
  const chg=()=>{ try{ sessionStorage.removeItem('vdn-did'); sessionStorage.removeItem('vdn-ig'); sessionStorage.removeItem('vdn-ig-key'); sessionStorage.removeItem('vdn-did-bk'); }catch{} location.href='/mi-iglesia?elegir=1'; };
  document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('[data-act="vdn-chg-ig"]')){ e.preventDefault(); e.stopImmediatePropagation(); chg(); } },true);
  { const st2=document.createElement('style'); st2.textContent='.vdn-chg{display:flex;align-items:center;gap:6px;margin:-4px 0 14px;padding:8px 14px;border-radius:999px;border:1px solid var(--line);background:var(--surface,transparent);color:var(--ink);font:600 13.5px var(--f-ui);cursor:pointer;max-width:100%}.vdn-chg span{font-weight:800;color:var(--accent);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'; document.head.appendChild(st2); }
  /* ---- Invitar hermanos: la iglesia pasa a la nube de vozdelanovia.com (el administrador sigue siendo el dueño) ---- */
  async function invite(nuevo){
    let id=IG, key=IGKEY;
    try{
      if(!IG){ /* primera vez desde Google Drive: se sube la copia y desde ahora todos (tú también) usan la nube */
        if(!confirm('Quien tenga el enlace podrá VER tu iglesia con su propia cuenta de Google (tú decides quién puede editar y puedes bloquear a quien no reconozcas). Para eso, las alabanzas y programas de tu iglesia se guardarán también en vozdelanovia.com (tú sigues siendo el administrador y se mantiene una copia en tu Google Drive).\n\n¿Continuar?')) return;
        toast('Preparando la invitación…');
        const d=await read(); const k=()=>Array.from(crypto.getRandomValues(new Uint8Array(18)),x=>'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_'[x%64]).join('');
        if(!d.reg||!d.regKey){ await save(f=>{ if(!f.reg){ f.reg='dr_'+k().slice(0,16); f.regKey=k()+k(); } }); }
        id=D.reg; key=D.regKey; const email=ss('vdn-gmail')||'';
        await real('/api/reg/ping',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,secret:key,tipo:'drive',nombre:D.church||'',lugar:D.place||'',admin_email:email,songs:(D.songs||[]).length,programs:(D.programs||[]).length,miembros:email?[{email,rol:'admin'}]:[],agregar:true})});
        const up=await real('/api/reg/datos',{method:'POST',headers:regH(id,key),body:JSON.stringify({...D,nube:true,by:'web',rev:rid()})}); if(!up.ok) throw new Error('No se pudo subir la copia.');
        await save(f=>{ f.nube=true; });
        try{ sessionStorage.setItem('vdn-ig',id); sessionStorage.setItem('vdn-ig-key',key); sessionStorage.setItem('vdn-did-bk',DID); sessionStorage.setItem('vdn-inv-open','1'); localStorage.setItem('vdn-last-ig',id); }catch{}
        location.reload(); return;
      }
      if(!key) return alert('Abre la iglesia desde tu cuenta de administrador para invitar.');
      const r=await real('/api/reg/invite',{method:'POST',headers:regH(id,key),body:JSON.stringify({nuevo:!!nuevo})}); const j=await r.json(); if(!r.ok) throw new Error('No se pudo crear la invitación.');
      const m=await (await real('/api/reg/miembros',{headers:regH(id,key)})).json().catch(()=>({miembros:[]}));
      inviteModal(j.url,m.miembros||[],id,key);
    }catch(e){ alert((e&&e.message)||'No se pudo. Revisa tu internet.'); }
  }
  async function inviteModal(url,M,id,key){
    if(!window.qrcode) await new Promise(r=>{ const sc=document.createElement('script'); sc.src='/qrcode.js'; sc.onload=r; sc.onerror=r; document.head.appendChild(sc); });
    let img=''; try{ const q=qrcode(0,'M'); q.addData(url); q.make(); img=q.createDataURL(5,2); }catch{}
    const E=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const church=(D&&D.church)||'nuestra iglesia';
    const msg=`Dios le bendiga 🙏 Te invito a unirte a *${church}* en Voz de la Novia (alabanzas, programas, Biblia y Mensaje). Abre este enlace, entra con tu cuenta de Google e instala la app en tu teléfono:\n${url}`;
    const ROLN={pending:'👁 Solo ver',editor:'✏️ Puede editar',lector:'👁 Solo ver',admin:'⭐ Administrador'};
    const A=M.filter(x=>x.rol!=='admin'&&x.rol!=='bloqueado'), Bl=M.filter(x=>x.rol==='bloqueado');
    modal('👥 Invitar hermanos',`<p style="margin:0 0 12px">Manda este enlace por WhatsApp. Quien lo abra entra con <b>su propia cuenta de Google</b> y puede <b>ver</b> la iglesia al instante. Tú decides quién puede <b>editar</b>, y puedes quitar o bloquear a quien no reconozcas.</p>
      <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">${img?`<img src="${img}" alt="QR" style="width:140px;height:140px;border-radius:10px;background:#fff;padding:4px;image-rendering:pixelated">`:''}
      <div style="flex:1;min-width:200px"><div style="font:700 14px monospace;word-break:break-all">${E(url)}</div><div class="menu" style="margin-top:8px"><a class="btn" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener" style="text-decoration:none;background:#25d366;color:#fff;border-color:#25d366">💬 Enviar por WhatsApp</a><button class="btn" id="iv-copy">🔗 Copiar enlace</button></div></div></div>
      <h3 style="margin:16px 0 6px;font-size:15px">Hermanos con acceso (${A.length})</h3>${A.length?A.map(x=>`<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:8px 0;border-top:1px solid var(--line)"><span style="flex:1;min-width:160px">${E(x.email)}<br><small class="muted">${ROLN[x.rol]||E(x.rol)}</small></span><button class="btn sm${x.rol==='editor'?'':' pri'}" data-iv="${x.rol==='editor'?'lector':'editor'}" data-e="${E(x.email)}">${x.rol==='editor'?'Solo ver':'✏️ Dejar editar'}</button><button class="btn sm ghost" data-iv="quitar" data-e="${E(x.email)}" title="Lo quita; con el enlace podría volver a entrar">Quitar</button><button class="btn sm ghost" data-iv="bloqueado" data-e="${E(x.email)}" title="No podrá volver a entrar" style="color:var(--danger)">🚫 Bloquear</button></div>`).join(''):'<p class="muted" style="margin:0">Todavía nadie. Cuando un hermano abra el enlace, aparecerá aquí.</p>'}
      ${Bl.length?`<h3 style="margin:16px 0 6px;font-size:15px">Bloqueados (${Bl.length})</h3>${Bl.map(x=>`<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:8px 0;border-top:1px solid var(--line)"><span style="flex:1;min-width:160px">${E(x.email)}</span><button class="btn sm" data-iv="lector" data-e="${E(x.email)}">Desbloquear</button></div>`).join('')}`:''}
      <p class="muted" style="margin:14px 0 0;font-size:12.5px"><button class="btn sm ghost" id="iv-new">Cambiar el enlace</button> (el anterior deja de funcionar)</p>`);
    const cp=document.getElementById('iv-copy'); if(cp) cp.onclick=async()=>{ try{ await navigator.clipboard.writeText(url); cp.textContent='✔ Copiado'; }catch{ prompt('Copia el enlace:',url); } };
    const nw=document.getElementById('iv-new'); if(nw) nw.onclick=()=>{ if(confirm('¿Crear un enlace nuevo? El anterior dejará de funcionar.')) invite(true); };
    document.querySelectorAll('[data-iv]').forEach(b=>b.onclick=async()=>{ b.disabled=true; const r=await real('/api/reg/miembros',{method:'POST',headers:regH(id,key),body:JSON.stringify({email:b.dataset.e,rol:b.dataset.iv})}); const j=await r.json().catch(()=>({})); if(r.ok) inviteModal(url,j.miembros||[],id,key); else { b.disabled=false; alert('No se pudo.'); } });
  }
  addEventListener('load',()=>{ if(ss('vdn-inv-open')){ try{ sessionStorage.removeItem('vdn-inv-open'); }catch{} setTimeout(()=>invite(false),1500); } });
  function salir(){ try{ sessionStorage.removeItem('vdn-g'); sessionStorage.removeItem('vdn-did'); sessionStorage.removeItem('vdn-ig'); sessionStorage.removeItem('vdn-ig-key'); sessionStorage.removeItem('vdn-did-bk'); localStorage.removeItem('vdn-last-ig'); localStorage.removeItem('vdn-last-did'); localStorage.removeItem('vdn-token'); }catch{} location.replace('/mi-iglesia'); }
  /* Sin proyección aquí (eso está en el programa de la PC) */
  const st=document.createElement('style'); st.textContent='[data-act="cif-new"],[data-act="send-culto"],.ch-fab,#ch-panel{display:none!important}'; document.head.appendChild(st);
  /* Culto en vivo: se ve, y explica cómo proyectar al templo con el programa de la PC */
  window.VDN_SOPORTE='https://wa.me/51981305418?text='+encodeURIComponent('Dios le bendiga, hermano. Soy ________ del Tabernáculo ________, de ________ (ciudad y país). Necesito ayuda con Voz de la Novia: ________');
  /* Descarga directa: Windows (o Mac si la está usando en una Mac) */
  const PHONE=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const MAC=/Macintosh|Mac OS X/.test(navigator.userAgent)&&!/iPhone|iPad/.test(navigator.userAgent);
  const DL=MAC?{u:'/dl/mac',t:'⬇️ Descargar para Mac'}:{u:'/dl/windows',t:'⬇️ Descargar para Windows'};
  document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-act="culto-vivo"]'); if(!b) return; e.preventDefault(); e.stopImmediatePropagation();
    modal('📺 Culto en vivo',`<p style="margin:0 0 10px">Desde <b>Culto en vivo</b> se proyectan en la pantalla del templo las alabanzas, la Biblia, el Mensaje y los <b>títulos</b>, con fondos en movimiento y salida para OBS.</p>
      <p style="margin:0 0 14px">Para eso, instala el programa en la computadora conectada al proyector y entra con <b>“Ya tengo mi iglesia en Google”</b>. Tus alabanzas y programas aparecerán allí automáticamente.</p>
      <div class="menu"><a class="btn pri" href="${DL.u}" download style="text-decoration:none">${DL.t}</a><a class="btn" href="${window.VDN_SOPORTE}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">💬 ¿Dudas? Escribir a soporte</a></div>`); },true);
  /* Menú de la cuenta: iglesia, cambiar, recorrido, salir */
  window.addEventListener('load',()=>{
    window.openUserMenu=function(){ const nm=String((D&&D.church)||'Mi iglesia').replace(/[<>&"]/g,'');
      modal(nm,`<p class="muted" style="margin:0 0 12px">⛪ ${IG?(ROL==="admin"?"Iglesia compartida: tú eres el administrador. Las alabanzas y programas están en vozdelanovia.com (con copia en tu Google Drive).":"Iglesia compartida contigo"+(ROL==="lector"?" (solo ver).":"."))+(ss("vdn-gmail")?" Cuenta: "+ss("vdn-gmail"):""):"Tus alabanzas y programas se guardan en el Google Drive de tu iglesia."}</p>
        <div class="menu"><button class="btn" id="dm-cambiar" style="border-color:var(--accent)">⛪ Cambiar de iglesia</button>${(!IG||IGKEY)?'<button class="btn" id="dm-inv" style="border-color:#25d366">👥 Invitar hermanos por WhatsApp</button>':''}${PHONE?'':'<button class="btn" id="dm-qr">📱 Abrir en el teléfono (código QR)</button>'}<button class="btn" id="dm-tour">🧭 Ver el recorrido</button>
        ${PHONE?'':`<a class="btn" href="${DL.u}" download style="text-decoration:none;color:inherit">${DL.t.replace('⬇️','💻')} (para proyectar)</a>`}<a class="btn" href="${window.VDN_SOPORTE}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">💬 Soporte por WhatsApp</a><button class="btn" id="dm-salir">Salir</button></div>`);
      const inv=document.getElementById('dm-inv'); if(inv) inv.onclick=()=>invite(false);
      const qrb=document.getElementById('dm-qr'); if(qrb) qrb.onclick=async()=>{ if(!window.qrcode) await new Promise(r=>{ const sc=document.createElement('script'); sc.src='/qrcode.js'; sc.onload=r; sc.onerror=r; document.head.appendChild(sc); });
        const url='https://vozdelanovia.com/mi-iglesia'; let img=''; try{ const q=qrcode(0,'M'); q.addData(url); q.make(); img=q.createDataURL(6,2); }catch{}
        modal('📱 Abrir en el teléfono',`<div style="text-align:center">${img?`<img src="${img}" alt="Código QR" style="width:220px;height:220px;border-radius:12px;background:#fff;padding:6px;image-rendering:pixelated">`:''}
          <p style="margin:12px 0 6px">Apunta con la cámara del teléfono al código (o entra a <b>vozdelanovia.com/mi-iglesia</b>).</p>
          <p class="muted" style="margin:0;font-size:13.5px">Toca el botón de Google y entra con la <b>misma cuenta de Google de la iglesia</b>${ss('vdn-gmail')?`: <b>${ss('vdn-gmail')}</b>`:''}. Funciona con cualquier internet, no hace falta estar en el mismo Wi-Fi.</p></div>`); };
      document.getElementById('dm-tour').onclick=()=>{ closeModal(); window.vdnTour&&vdnTour(true); };
      document.getElementById('dm-cambiar').onclick=()=>{ try{ sessionStorage.removeItem('vdn-did'); sessionStorage.removeItem('vdn-ig'); }catch{} location.href='/mi-iglesia?elegir=1'; };
      document.getElementById('dm-salir').onclick=salir; };
  });
})();
