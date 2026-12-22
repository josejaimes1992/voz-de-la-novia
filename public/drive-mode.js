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
  let ROL='admin';
  async function readIg(){ const r=await real('/api/reg/ig/'+IG+'/datos',{headers:{Authorization:'Google '+TOK}}); if(r.status===401){ gone(); throw new Error('auth'); }
    const j=await r.json().catch(()=>({})); if(r.status===403){ alert(j.error==='pendiente'?'Tu solicitud todavía espera la aprobación del administrador de la iglesia.':'Ya no tienes acceso a esta iglesia.'); location.replace('/mi-iglesia?elegir=1'); throw new Error('forbidden'); }
    if(!r.ok) throw new Error('nube '+r.status); ROL=j.rol||'lector'; USER.role=ROL==='admin'?'admin':ROL==='lector'?'lector':'moderator'; return JSON.parse(j.data); }
  async function read(){ const d=IG?await readIg():await (await gf(`/drive/v3/files/${DID}?alt=media`)).json(); d.songs=d.songs||[]; d.programs=d.programs||[]; d.playlists=d.playlists||[]; d.deleted=d.deleted||[]; D=d; lastRead=Date.now(); setChurch(d.church); return d; }
  function setChurch(n){ n=String(n||'Mi iglesia'); try{ sessionStorage.setItem('vdn-church',n); }catch{} document.title=n+' · Voz de la Novia'; const f=document.querySelector('.foot span'); if(f) f.textContent=n; }
  async function upload(obj){
    const body=JSON.stringify(obj);
    if(IG){ const r=await real('/api/reg/ig/'+IG+'/datos',{method:'PUT',headers:{Authorization:'Google '+TOK,'Content-Type':'application/json'},body}); if(r.status===401){ gone(); throw new Error('auth'); } if(!r.ok) throw new Error('nube '+r.status); return; }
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
      if(p==='/api/data'){ if(!D||Date.now()-lastRead>12000) await read(); USER.name=String(D.church||'MI IGLESIA').toUpperCase().slice(0,24); return J({songs:D.songs,programs:D.programs,playlists:D.playlists}); }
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
      if(/^\/api\/(proyector|medios|fondos|history|audio|programs\/[^/]+\/share)/.test(p)) return J({error:'Solo en el programa de la computadora'},404);
    }catch(e){ return J({error:String(e&&e.message||e)},503); }
    /* Biblia, Mensaje, Material y demás: del servidor, sin la sesión de Drive */
    const h=new Headers(init.headers||{}); h.delete('Authorization'); return real(input,{...init,headers:h});
  };
  /* El chat del equipo vive en el servidor de cada iglesia (PC): aquí no se conecta */
  const RWS=window.WebSocket; window.WebSocket=function(u,pr){ if(/\/ws\/equipo/.test(String(u))){ const f={readyState:1,send(){},close(){},addEventListener(){},removeEventListener(){}}; return f; } return new RWS(u,pr); };
  Object.assign(window.WebSocket,{CONNECTING:0,OPEN:1,CLOSING:2,CLOSED:3}); window.WebSocket.prototype=RWS.prototype;
  function salir(){ try{ sessionStorage.removeItem('vdn-g'); sessionStorage.removeItem('vdn-did'); sessionStorage.removeItem('vdn-ig'); localStorage.removeItem('vdn-last-ig'); localStorage.removeItem('vdn-last-did'); localStorage.removeItem('vdn-token'); }catch{} location.replace('/mi-iglesia'); }
  /* Sin proyección aquí (eso está en el programa de la PC) */
  const st=document.createElement('style'); st.textContent='[data-act="cif-new"],[data-act="send-culto"],.ch-fab,#ch-panel{display:none!important}'; document.head.appendChild(st);
  /* Culto en vivo: se ve, y explica cómo proyectar al templo con el programa de la PC */
  window.VDN_SOPORTE='https://wa.me/51981305418?text='+encodeURIComponent('Dios le bendiga, hermano. Soy ________ del Tabernáculo ________, de ________ (ciudad y país). Necesito ayuda con Voz de la Novia: ________');
  /* Descarga directa: Windows (o Mac si la está usando en una Mac) */
  const MAC=/Macintosh|Mac OS X/.test(navigator.userAgent)&&!/iPhone|iPad/.test(navigator.userAgent);
  const DL=MAC?{u:'/dl/mac',t:'⬇️ Descargar para Mac'}:{u:'/dl/windows',t:'⬇️ Descargar para Windows'};
  document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-act="culto-vivo"]'); if(!b) return; e.preventDefault(); e.stopImmediatePropagation();
    modal('📺 Culto en vivo',`<p style="margin:0 0 10px">Desde <b>Culto en vivo</b> se proyectan en la pantalla del templo las alabanzas, la Biblia, el Mensaje y los <b>títulos</b>, con fondos en movimiento y salida para OBS.</p>
      <p style="margin:0 0 14px">Para eso, instala el programa en la computadora conectada al proyector y entra con <b>“Ya tengo mi iglesia en Google”</b>. Tus alabanzas y programas aparecerán allí automáticamente.</p>
      <div class="menu"><a class="btn pri" href="${DL.u}" download style="text-decoration:none">${DL.t}</a><a class="btn" href="${window.VDN_SOPORTE}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">💬 ¿Dudas? Escribir a soporte</a></div>`); },true);
  /* Menú de la cuenta: iglesia, cambiar, recorrido, salir */
  window.addEventListener('load',()=>{
    window.openUserMenu=function(){ const nm=String((D&&D.church)||'Mi iglesia').replace(/[<>&"]/g,'');
      modal(nm,`<p class="muted" style="margin:0 0 12px">⛪ Tus alabanzas y programas se guardan en el Google Drive de tu iglesia.</p>
        <div class="menu"><button class="btn" id="dm-qr">📱 Abrir en el teléfono (código QR)</button><button class="btn" id="dm-tour">🧭 Ver el recorrido</button><button class="btn" id="dm-cambiar">⛪ Cambiar o crear otra iglesia</button>
        <a class="btn" href="${DL.u}" download style="text-decoration:none;color:inherit">${DL.t.replace('⬇️','💻')} (para proyectar)</a><a class="btn" href="${window.VDN_SOPORTE}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">💬 Soporte por WhatsApp</a><button class="btn" id="dm-salir">Salir</button></div>`);
      document.getElementById('dm-qr').onclick=async()=>{ if(!window.qrcode) await new Promise(r=>{ const sc=document.createElement('script'); sc.src='/qrcode.js'; sc.onload=r; sc.onerror=r; document.head.appendChild(sc); });
        const url='https://vozdelanovia.com/mi-iglesia'; let img=''; try{ const q=qrcode(0,'M'); q.addData(url); q.make(); img=q.createDataURL(6,2); }catch{}
        modal('📱 Abrir en el teléfono',`<div style="text-align:center">${img?`<img src="${img}" alt="Código QR" style="width:220px;height:220px;border-radius:12px;background:#fff;padding:6px;image-rendering:pixelated">`:''}
          <p style="margin:12px 0 6px">Apunta con la cámara del teléfono al código (o entra a <b>vozdelanovia.com/mi-iglesia</b>).</p>
          <p class="muted" style="margin:0;font-size:13.5px">Toca el botón de Google y entra con la <b>misma cuenta de Google de la iglesia</b>${ss('vdn-gmail')?`: <b>${ss('vdn-gmail')}</b>`:''}. Funciona con cualquier internet, no hace falta estar en el mismo Wi-Fi.</p></div>`); };
      document.getElementById('dm-tour').onclick=()=>{ closeModal(); window.vdnTour&&vdnTour(true); };
      document.getElementById('dm-cambiar').onclick=()=>{ try{ sessionStorage.removeItem('vdn-did'); sessionStorage.removeItem('vdn-ig'); }catch{} location.href='/mi-iglesia?elegir=1'; };
      document.getElementById('dm-salir').onclick=salir; };
  });
})();
