/* Indicador de sincronización de la versión de escritorio */
(()=>{
  const el=document.createElement('button'); el.id='dk-sync'; el.type='button';
  el.style.cssText='position:fixed;left:10px;bottom:10px;white-space:nowrap;max-width:calc(100vw - 20px);overflow:hidden;text-overflow:ellipsis;z-index:9000;font:600 12px/1 system-ui,Segoe UI,sans-serif;border-radius:999px;padding:7px 11px;border:1px solid rgba(128,128,128,.35);background:rgba(20,20,22,.88);color:#efece4;cursor:pointer;display:flex;gap:6px;align-items:center;backdrop-filter:blur(6px);opacity:.9';
  document.body.appendChild(el);
  let S={}; const tok=()=>{ try{ return JSON.parse(localStorage.getItem('vdn-token')||'null'); }catch{ return null; } };
  const ago=t=>{ if(!t) return 'nunca'; const m=Math.round((Date.now()-t)/60000); return m<1?'ahora':m<60?`hace ${m} min`:m<1440?`hace ${Math.round(m/60)} h`:`hace ${Math.round(m/1440)} d`; };
  function draw(){
    if(S.mode==='local'){ const ready=S.rvr&&S.nSermons>0; let t=S.syncing&&S.sermons?`Bajando mensajes ${S.sermons}`:S.syncing?'Bajando Biblia y Mensajes…':ready?`${S.nSermons} mensajes · RVR1960`:S.online===false?'Sin internet · conéctate una vez para bajar Biblia y Mensajes':'Bajando Biblia y Mensajes…';
      el.innerHTML=`<span style="color:${ready?'#9fd39f':'#e9c45a'}">●</span> ${t}`; el.title='Tus alabanzas y programas quedan solo en esta PC. La Biblia RVR1960 y los Mensajes se bajan una vez y se actualizan solos cuando hay internet.\n\nClic para buscar Mensajes nuevos.'; return; }
    if(S.mode!=='cloud'){ el.hidden=true; return; }
    let dot='#9fd39f', txt=`Sincronizado ${ago(S.lastPull)}`;
    if(S.syncing){ dot='#e9c45a'; txt='Sincronizando…'; }
    else if(S.mode==='cloud'&&S.needLogin){ dot='#ff8a7a'; txt='Vuelve a conectar la nube'; }
    else if(S.online===false){ dot='#ff8a7a'; txt='Sin internet'+(S.pending?` · ${S.pending} cambio${S.pending>1?'s':''} por subir`:''); }
    else if(S.pending){ dot='#e9c45a'; txt=`${S.pending} cambio${S.pending>1?'s':''} por subir`; }
    if(S.sermons) txt+=` · mensajes ${S.sermons}`;
    if(S.libros) txt+=` · material ${S.libros}`;
    if(S.error&&!S.syncing&&S.online!==false){ dot='#ff8a7a'; txt+=' · ⚠ revisar'; }
    el.innerHTML=`<span style="color:${dot}">●</span> ${txt}`;
    el.title=`Nube: ${S.cloud||''}\nÚltima bajada: ${ago(S.lastPull)}\nÚltima subida: ${ago(S.lastPush)}${S.error?`\n${S.error}`:''}\n\nClic para sincronizar ahora.`;
  }
  const up=document.createElement('button'); up.type='button'; up.hidden=true;
  up.style.cssText='position:fixed;left:10px;bottom:46px;z-index:9000;font:700 12px/1 system-ui,Segoe UI,sans-serif;border-radius:999px;padding:7px 11px;border:0;background:#e9c45a;color:#14110a;cursor:pointer';
  document.body.appendChild(up);
  up.onclick=async()=>{ const t=tok(); if(!t){ alert('Ingresa con tu usuario para actualizar.'); return; }
    const r=await fetch('/api/desktop/update',{method:'POST',headers:{authorization:'Bearer '+t}}); if(!r.ok){ const d=await r.json().catch(()=>({})); alert(d.error||'No se pudo.'); return; }
    up.disabled=true; const iv=setInterval(async()=>{ try{ const u=await (await fetch('/api/desktop/update')).json();
      if(u.error){ clearInterval(iv); up.disabled=false; up.textContent='⚠ '+u.error+' — reintentar'; return; }
      up.textContent=u.busy?`⬇ Descargando ${u.pct}%…`:(u.msg||'Listo'); if(!u.busy){ clearInterval(iv); } }catch{} },700); };
  /* Aviso de versión nueva: tarjeta con lo que trae y botón para instalar */
  const card=document.createElement('div'); card.hidden=true;
  card.style.cssText='position:fixed;right:16px;bottom:16px;z-index:9002;width:min(380px,calc(100vw - 32px));background:#141416;color:#efece4;border:1px solid #3a3320;border-radius:16px;padding:16px 16px 14px;box-shadow:0 16px 40px rgba(0,0,0,.45);font:14px/1.45 system-ui,Segoe UI,sans-serif';
  document.body.appendChild(card);
  const snoozeKey=v=>'vdn-upd-later-'+v;
  function drawCard(){ if(!S.update||up.disabled){ card.hidden=true; return; }
    let later=0; try{ later=+localStorage.getItem(snoozeKey(S.update))||0; }catch{}
    if(Date.now()<later){ card.hidden=true; return; }
    if(!card.hidden&&card.dataset.v===S.update) return; card.dataset.v=S.update;
    const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const notes=(S.updateNotes||[]).map(n=>`<li style="margin:3px 0">${esc(n)}</li>`).join('');
    card.innerHTML=`<div style="display:flex;gap:10px;align-items:center;margin-bottom:6px"><span style="font-size:22px">🎉</span><b style="font-size:15.5px;flex:1">Hay una mejora: versión ${esc(S.update)}</b><button type="button" data-x style="all:unset;cursor:pointer;color:#a7a395;padding:2px 6px;font-size:18px" aria-label="Cerrar">×</button></div>
      ${notes?`<div style="color:#cfcab9;font-size:13px;margin-bottom:2px">Qué trae:</div><ul style="margin:0 0 12px;padding-left:20px">${notes}</ul>`:'<p style="margin:0 0 12px;color:#cfcab9">Trae arreglos y mejoras.</p>'}
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" data-go style="border:0;border-radius:10px;padding:9px 14px;background:#e9c45a;color:#14110a;font-weight:800;cursor:pointer">⬆ Instalar ahora</button><button type="button" data-later style="border:1px solid #3a3a3e;border-radius:10px;padding:9px 14px;background:transparent;color:#efece4;cursor:pointer">Más tarde</button></div>
      <div style="color:#8d897c;font-size:12px;margin-top:8px">Tus alabanzas, programas y mensajes no se borran. El programa se cierra y se vuelve a abrir solo.</div>`;
    card.hidden=false;
    card.querySelector('[data-go]').onclick=()=>{ card.hidden=true; up.hidden=false; up.click(); };
    const snooze=()=>{ try{ localStorage.setItem(snoozeKey(S.update),String(Date.now()+12*3600_000)); }catch{} card.hidden=true; };
    card.querySelector('[data-later]').onclick=snooze; card.querySelector('[data-x]').onclick=snooze; }
  async function poll(){ try{ S=await (await fetch('/api/desktop/status')).json(); draw(); if(!up.disabled){ up.hidden=!S.update; if(S.update) up.textContent=`⬆ Nueva versión ${S.update} — instalar`; } drawCard(); }catch{} }
  /* Menú pequeño: sincronizar o empezar de nuevo */
  const menu=document.createElement('div'); menu.hidden=true;
  menu.style.cssText='position:fixed;left:10px;bottom:46px;z-index:9001;background:#141416;color:#efece4;border:1px solid #2a2a2e;border-radius:12px;padding:6px;display:grid;gap:4px;min-width:260px;box-shadow:0 10px 30px rgba(0,0,0,.4);font:500 13px/1.3 system-ui,Segoe UI,sans-serif';
  document.body.appendChild(menu);
  const mi=(t,f)=>{ const b=document.createElement('button'); b.type='button'; b.textContent=t; b.style.cssText='all:unset;cursor:pointer;padding:9px 10px;border-radius:8px'; b.onmouseenter=()=>b.style.background='#232327'; b.onmouseleave=()=>b.style.background=''; b.onclick=()=>{ menu.hidden=true; f(); }; menu.appendChild(b); };
  async function doSync(){ const t=tok(); if(!t){ alert('Ingresa con tu usuario para sincronizar.'); return; } S.syncing=true; draw();
    try{ S=await (await fetch('/api/desktop/sync',{method:'POST',headers:{authorization:'Bearer '+t}})).json(); }catch{} draw(); if(window.loadData) try{ loadData(); }catch{} }
  async function doReset(){ const t=tok(); if(!t){ alert('Primero ingresa con tu usuario de administrador (botón Ingresar).'); return; }
    const msg=S.mode==='local'?'Esto borra la iglesia de ESTA PC (alabanzas, programas y usuarios) y vuelve a la pantalla de bienvenida para crear otra iglesia o conectarte a la tuya.\nAntes se guarda una copia de seguridad por si acaso.\nLa Biblia y los Mensajes se conservan.\n\nEscribe tu contraseña para confirmar:':'Esto desconecta esta PC de la nube y vuelve a la pantalla de bienvenida. Lo que no se haya subido se perderá.\n\nEscribe tu contraseña para confirmar:';
    const pw=prompt(msg); if(!pw) return;
    const r=await fetch('/api/desktop/reset',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+t},body:JSON.stringify({password:pw})});
    const d=await r.json().catch(()=>({})); if(!r.ok){ alert(d.error||'No se pudo.'); return; }
    try{ localStorage.removeItem('vdn-token'); }catch{} location.href='/'; }
  /* ---- Conectar teléfonos: código QR con la dirección de esta PC en el Wi-Fi ---- */
  window.vdnPhones=()=>phonesModal();
  /* ---- Invitar hermanos: enlace por WhatsApp para entrar a esta iglesia desde cualquier lugar con su Google ---- */
  window.vdnInvite=()=>inviteModal();
  async function inviteModal(nuevo){ const t=tok(); if(!t){ alert('Primero ingresa con tu usuario de administrador.'); return; }
    if(!window.qrcode) await new Promise(r=>{ const sc=document.createElement('script'); sc.src='/qrcode.js'; sc.onload=r; sc.onerror=r; document.head.appendChild(sc); });
    let box=document.getElementById('vdn-inv'); if(!box){ box=document.createElement('div'); box.id='vdn-inv'; box.style.cssText='position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:14px'; document.body.appendChild(box); box.addEventListener('click',e=>{ if(e.target===box) box.hidden=true; }); }
    const E=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const wrap=h=>`<div style="width:min(600px,100%);max-height:90vh;overflow:auto;background:#141416;color:#efece4;border:1px solid #6b5521;border-radius:18px;padding:20px;font:14.5px/1.5 system-ui,Segoe UI,sans-serif"><div style="display:flex;align-items:center;margin-bottom:8px"><b style="font-size:18px;flex:1;color:#e9c45a">👥 Invitar hermanos</b><button type="button" data-x style="all:unset;cursor:pointer;font-size:22px;color:#a7a395;padding:0 6px">×</button></div>${h}</div>`;
    box.hidden=false; box.innerHTML=wrap('<p>⏳ Preparando la invitación… (se necesita internet)</p>'); box.querySelector('[data-x]').onclick=()=>box.hidden=true;
    let d; try{ const r=await fetch('/api/desktop/invite',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+t},body:JSON.stringify({nuevo:!!nuevo})}); d=await r.json(); if(!r.ok) throw new Error(d.error||'No se pudo.'); }
    catch(x){ box.innerHTML=wrap(`<p style="color:#ff8a7a">${E(x.message||'No se pudo crear la invitación.')}</p>`); box.querySelector('[data-x]').onclick=()=>box.hidden=true; return; }
    const msg=`Dios le bendiga 🙏 Te invito a unirte a *${d.church||'nuestra iglesia'}* en Voz de la Novia (alabanzas, programas, Biblia y Mensaje). Abre este enlace, entra con tu cuenta de Google e instala la app en tu teléfono:\n${d.url}`;
    const qr=u=>{ try{ const q=qrcode(0,'M'); q.addData(u); q.make(); const n=q.getModuleCount(), sc=Math.max(4,Math.floor(200/(n+2))); const c=document.createElement('canvas'); c.width=c.height=sc*(n+2); const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.fillStyle='#000'; for(let r=0;r<n;r++) for(let k=0;k<n;k++) if(q.isDark(r,k)) x.fillRect((k+1)*sc,(r+1)*sc,sc,sc); return c.toDataURL(); }catch{ return ''; } };
    const ROL={pending:'⏳ Espera tu aprobación',editor:'✏️ Puede editar',lector:'👁 Solo ver'};
    const list=M=>{ const P=M.filter(m=>m.rol==='pending'), A=M.filter(m=>m.rol!=='pending');
      return `${P.length?`<h3 style="margin:16px 0 6px;font-size:15px;color:#ffd27a">Solicitudes (${P.length})</h3>${P.map(m=>`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 0;border-top:1px solid #2a2a2e"><span style="flex:1;min-width:180px">${E(m.email)}</span><button type="button" data-m="editor" data-e="${E(m.email)}" style="${B('#e9c45a','#1a1408')}">✔ Puede editar</button><button type="button" data-m="lector" data-e="${E(m.email)}" style="${B('#2a2a2e','#efece4')}">👁 Solo ver</button><button type="button" data-m="quitar" data-e="${E(m.email)}" style="${B('transparent','#ff8a7a')}">✕ Rechazar</button></div>`).join('')}`:''}
      <h3 style="margin:16px 0 6px;font-size:15px">Hermanos con acceso por internet (${A.length})</h3>${A.length?A.map(m=>`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 0;border-top:1px solid #2a2a2e"><span style="flex:1;min-width:180px">${E(m.email)}<br><small style="color:#a7a395">${ROL[m.rol]||E(m.rol)}</small></span><button type="button" data-m="${m.rol==='editor'?'lector':'editor'}" data-e="${E(m.email)}" style="${B('#2a2a2e','#efece4')}">${m.rol==='editor'?'Cambiar a solo ver':'Dejar editar'}</button><button type="button" data-m="quitar" data-e="${E(m.email)}" style="${B('transparent','#ff8a7a')}">Quitar</button></div>`).join(''):'<p style="color:#a7a395;margin:0">Todavía nadie. Cuando un hermano abra el enlace, aparecerá aquí para que lo apruebes.</p>'}`; };
    const B=(bg,fg)=>`all:unset;cursor:pointer;padding:7px 12px;border-radius:999px;background:${bg};color:${fg};border:1px solid #3a3022;font-weight:700;font-size:13px`;
    const draw=M=>{ box.innerHTML=wrap(`<p style="margin:0 0 12px;color:#cfcab9">Manda este enlace por WhatsApp. El hermano lo abre, entra con <b>su cuenta de Google</b> y queda esperando tu aprobación. Después puede usar la iglesia desde su teléfono o cualquier computadora, <b>desde cualquier lugar</b>. Las alabanzas y programas se copian en vozdelanovia.com para eso.</p>
      <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><img alt="QR" src="${qr(d.url)}" style="width:150px;height:150px;border-radius:10px;background:#fff;image-rendering:pixelated"><div style="flex:1;min-width:200px"><div style="font:700 15px monospace;word-break:break-all;color:#ffe6a3">${E(d.url)}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><a href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener" data-ext style="${B('#25d366','#fff')};text-decoration:none">💬 Enviar por WhatsApp</a><button type="button" data-copy style="${B('#2a2a2e','#efece4')}">🔗 Copiar enlace</button></div>
        <button type="button" data-new style="all:unset;cursor:pointer;color:#a7a395;font-size:12.5px;margin-top:8px;text-decoration:underline">Cambiar el enlace (el anterior deja de funcionar)</button></div></div>
      <div id="inv-list">${list(M)}</div>`);
      box.querySelector('[data-x]').onclick=()=>box.hidden=true;
      box.querySelector('[data-copy]').onclick=async e=>{ try{ await navigator.clipboard.writeText(d.url); e.target.textContent='✔ Copiado'; }catch{ prompt('Copia el enlace:',d.url); } };
      box.querySelector('[data-new]').onclick=()=>{ if(confirm('¿Crear un enlace nuevo? El anterior dejará de funcionar.')) inviteModal(true); };
      const ext=box.querySelector('[data-ext]'); if(ext&&window.vdnNative) ext.onclick=e=>{ e.preventDefault(); vdnNative.openExternal(ext.href); };
      box.querySelectorAll('[data-m]').forEach(b=>b.onclick=async()=>{ b.disabled=true; try{ const r=await fetch('/api/desktop/miembros',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+t},body:JSON.stringify({email:b.dataset.e,rol:b.dataset.m})}); const j=await r.json(); if(r.ok){ d.miembros=j.miembros; box.querySelector('#inv-list').innerHTML=list(j.miembros); draw(j.miembros); poll(); } else alert(j.error||'No se pudo.'); }catch{ alert('Sin internet.'); } }); };
    draw(d.miembros||[]);
  }
  async function phonesModal(){
    if(!window.qrcode) await new Promise(r=>{ const sc=document.createElement('script'); sc.src='/qrcode.js'; sc.onload=r; sc.onerror=r; document.head.appendChild(sc); });
    let lan=[]; try{ lan=(await (await fetch('/api/desktop/status')).json()).lan||[]; }catch{}
    const esc2=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const qr=u=>{ try{ const q=qrcode(0,'M'); q.addData(u); q.make(); const n=q.getModuleCount(), sc=Math.max(4,Math.floor(240/(n+2))); const c=document.createElement('canvas'); c.width=c.height=sc*(n+2); const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.fillStyle='#000'; for(let r=0;r<n;r++) for(let k=0;k<n;k++) if(q.isDark(r,k)) x.fillRect((k+1)*sc,(r+1)*sc,sc,sc); return c.toDataURL(); }catch{ return ''; } };
    box.innerHTML=`<div style="width:min(560px,100%);max-height:88vh;overflow:auto;background:#141416;color:#efece4;border:1px solid #2a2a2e;border-radius:16px;padding:18px;font:14px/1.5 system-ui,Segoe UI,sans-serif">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b style="font-size:17px;flex:1">📱 Conectar teléfonos</b><button type="button" data-close style="all:unset;cursor:pointer;font-size:20px;color:#a7a395;padding:0 6px">×</button></div>
      ${lan.length?`<p style="margin:0 0 12px;color:#cfcab9">El teléfono debe estar en el <b>mismo Wi-Fi</b> que esta PC. En la app de Android toca <b>Escanear código QR</b>; en iPhone, apunta con la cámara y abre el enlace en Safari.</p>
        ${lan.map((u,i)=>`<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;${i?'border-top:1px solid #2a2a2e;padding-top:12px;margin-top:12px':''}"><img alt="Código QR" src="${qr(u+'/')}" style="width:190px;height:190px;border-radius:10px;background:#fff;image-rendering:pixelated"><div style="flex:1;min-width:180px"><div style="color:#a7a395;font-size:12.5px">${lan.length>1?`Red ${i+1}`:'Dirección de esta PC'}</div><code style="font-size:18px;color:#e9c45a;user-select:all">${esc2(u)}</code><div style="color:#a7a395;font-size:12.5px;margin-top:6px">También puedes escribirla en la app o en el navegador del teléfono.</div></div></div>`).join('')}
        <p style="margin:12px 0 0;color:#8d897c;font-size:12.5px">Si no conecta: en Windows, cuando pregunte el Firewall, permite <b>redes privadas</b>; y revisa que el Wi-Fi no sea de “invitados”.</p>`
      :'<p style="color:#ff8a7a">Esta PC no está conectada a ninguna red Wi-Fi o cable. Conéctala al mismo Wi-Fi que los teléfonos.</p>'}
    </div>`;
    box.hidden=false; box.querySelector('[data-close]').onclick=()=>box.hidden=true;
  }
  /* ---- Copias de seguridad: todo lo de esta PC en un .zip (para cambiar de computadora) ---- */
  const kb=n=>n>1e9?(n/1e9).toFixed(1)+' GB':n>1e6?Math.round(n/1e6)+' MB':Math.max(1,Math.round(n/1e3))+' KB';
  const escH=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  async function doBackup(){ const t=tok(); if(!t){ alert('Ingresa con tu usuario de administrador.'); return; }
    el.innerHTML='<span style="color:#e9c45a">●</span> Haciendo la copia de seguridad…';
    const r=await fetch('/api/desktop/backup',{method:'POST',headers:{authorization:'Bearer '+t}}); const d=await r.json().catch(()=>({})); draw();
    if(!r.ok){ alert(d.error||'No se pudo hacer la copia.'); return; }
    alert(`✔ Copia de seguridad lista (${kb(d.size)}).\n\nSe guardó en:\n${d.path}\n\nCópiala a una memoria USB, Google Drive o envíatela por correo. En la otra PC: instala Voz de la Novia y en la bienvenida elige “Restaurar una copia de seguridad”.`); }
  const box=document.createElement('div'); box.hidden=true; box.style.cssText='position:fixed;inset:0;z-index:9600;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:16px';
  document.body.appendChild(box); box.addEventListener('click',e=>{ if(e.target===box) box.hidden=true; });
  async function doRestoreMenu(){ const t=tok(); if(!t){ alert('Ingresa con tu usuario de administrador.'); return; }
    let L={backups:[]}; try{ L=await (await fetch('/api/desktop/backups',{headers:{authorization:'Bearer '+t}})).json(); }catch{}
    box.innerHTML=`<div style="width:min(560px,100%);max-height:85vh;overflow:auto;background:#141416;color:#efece4;border:1px solid #2a2a2e;border-radius:16px;padding:18px;font:14px/1.45 system-ui,Segoe UI,sans-serif">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b style="font-size:17px;flex:1">♻️ Restaurar una copia de seguridad</b><button type="button" data-close style="all:unset;cursor:pointer;font-size:20px;color:#a7a395;padding:0 6px">×</button></div>
      <p style="margin:0 0 12px;color:#cfcab9">Reemplaza las alabanzas, programas, usuarios, medios y logo de esta PC por los de la copia. La Biblia y los Mensajes se conservan. Antes de restaurar se guarda una copia de lo que hay ahora.</p>
      <label style="display:block;border:1.5px dashed #4a4636;border-radius:12px;padding:14px;text-align:center;cursor:pointer;margin-bottom:12px"><b>📂 Elegir un archivo de copia (.zip)</b><br><span style="color:#a7a395;font-size:13px">Por ejemplo, el que traes en una memoria USB</span><input type="file" accept=".zip" hidden data-file></label>
      <div style="color:#a7a395;font-size:13px;margin-bottom:6px">Copias guardadas en esta PC <a href="#" data-open style="color:#e9c45a">(abrir carpeta)</a>:</div>
      ${(L.backups||[]).map(b=>`<div style="display:flex;gap:8px;align-items:center;border-top:1px solid #2a2a2e;padding:8px 0"><span style="flex:1;min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escH(b.name.replace(/\.zip$/i,''))}</b><small style="color:#a7a395">${new Date(b.at).toLocaleString('es')} · ${kb(b.size)}</small></span><button type="button" data-file-name="${escH(b.name)}" style="border:1px solid #3a3a3e;border-radius:9px;padding:7px 12px;background:transparent;color:#efece4;cursor:pointer">Restaurar</button></div>`).join('')||'<p style="color:#a7a395;margin:4px 0">Todavía no hay copias en esta PC.</p>'}
    </div>`;
    box.hidden=false;
    box.querySelector('[data-close]').onclick=()=>box.hidden=true;
    box.querySelector('[data-open]').onclick=e=>{ e.preventDefault(); fetch('/api/desktop/open-backups',{method:'POST'}); };
    const go=async(body,q)=>{ const pw=prompt('Esto reemplaza lo que hay en esta PC por la copia.\n\nEscribe tu contraseña para confirmar:'); if(!pw) return;
      box.innerHTML='<div style="background:#141416;color:#efece4;border-radius:16px;padding:22px;font:15px system-ui">⏳ Restaurando la copia… no cierres el programa.</div>';
      const r=await fetch('/api/desktop/restore'+(q||''),{method:'POST',headers:{authorization:'Bearer '+t,'x-password':encodeURIComponent(pw),'content-type':'application/octet-stream'},body:body||''});
      const d=await r.json().catch(()=>({})); box.hidden=true; if(!r.ok){ alert(d.error||'No se pudo restaurar.'); return; }
      alert(`✔ Copia restaurada${d.church?` (${d.church})`:''}.\n\nAhora ingresa con el usuario y la contraseña que tenías en esa copia.`); try{ localStorage.removeItem('vdn-token'); }catch{} location.href='/'; };
    box.querySelector('[data-file]').onchange=e=>{ const f=e.target.files[0]; if(f) go(f,''); };
    box.querySelectorAll('[data-file-name]').forEach(b=>b.onclick=()=>go(null,'?file='+encodeURIComponent(b.dataset.fileName)));
  }
  document.addEventListener('click',e=>{ if(!menu.hidden&&!menu.contains(e.target)&&e.target!==el) menu.hidden=true; });
  el.onclick=async()=>{
    if(S.mode==='local'||(S.mode==='cloud'&&!S.needLogin)){ menu.innerHTML='';
      mi(S.mode==='local'?'↻ Buscar Mensajes nuevos':'↻ Sincronizar ahora',doSync);
      mi('📱 Conectar teléfonos (código QR)',phonesModal);
      if(S.mode==='local') mi('👥 Invitar hermanos por WhatsApp'+(S.remotePending?` · ${S.remotePending} ${S.remotePending===1?'solicitud':'solicitudes'}`:''),()=>inviteModal());
      { const g=S.google||{}; const t=tok();
        if(g.connected){ const ago=g.lastUp?Math.max(1,Math.round((Date.now()-g.lastUp)/60000)):0;
          mi(`☁️ Google Drive: ${g.email}${g.busy?' · guardando…':g.error?' · ⚠ '+g.error:ago?' · guardado hace '+(ago<60?ago+' min':Math.round(ago/60)+' h'):''}`,async()=>{ await fetch('/api/desktop/google/sync',{method:'POST',headers:{authorization:'Bearer '+t}}); alert('Guardando en Google Drive. Puedes seguir trabajando.'); poll(); });
          mi('⛔ Desconectar Google Drive',async()=>{ if(!confirm('¿Desconectar la cuenta '+g.email+'?\n\nLo que ya está en Google Drive no se borra, pero los cambios nuevos ya no se guardarán ahí.')) return; const r=await fetch('/api/desktop/google/disconnect',{method:'POST',headers:{authorization:'Bearer '+t}}); if(!r.ok) alert('Solo el administrador puede hacerlo.'); poll(); }); }
        else if(g.available) mi('☁️ Conectar con Google Drive',async()=>{
          const r=await fetch('/api/desktop/google/start',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+t},body:JSON.stringify({intent:'link'})}); const d=await r.json().catch(()=>({}));
          if(!r.ok){ alert(d.error||'No se pudo abrir Google.'); return; }
          alert('Se abrió Google en tu navegador.\n\nElige la cuenta de tu iglesia (o crea una) y acepta. Después vuelve aquí: se guardará todo en su Google Drive.');
          const iv=setInterval(async()=>{ const x=await (await fetch('/api/desktop/google/poll?state='+encodeURIComponent(d.state))).json().catch(()=>({}));
            if(x.status==='done'){ clearInterval(iv); poll(); alert('✔ Google Drive conectado'+(x.result&&x.result.email?' ('+x.result.email+')':'')+'.\n\nDesde ahora, cada cambio se guarda solo en el Drive de tu iglesia.'); }
            else if(x.status==='error'){ clearInterval(iv); alert(x.error||'No se pudo conectar.'); } },1500); }); }
      mi('💾 Hacer copia de seguridad ahora',doBackup);
      mi('♻️ Restaurar una copia de seguridad…',doRestoreMenu);
      mi(S.mode==='local'?'⟲ Empezar de nuevo (borrar esta iglesia de la PC)':'⟲ Desconectar y empezar de nuevo',doReset);
      menu.hidden=!menu.hidden; return; }
    if(S.mode!=='cloud'&&S.mode!=='local') return;
    const t=tok(); if(!t){ alert('Ingresa con tu usuario para sincronizar.'); return; }
    if(S.mode==='cloud'&&S.needLogin){ const pw=prompt('Escribe tu contraseña de la nube para volver a conectar:'); if(!pw) return;
      const r=await fetch('/api/desktop/relogin',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+t},body:JSON.stringify({password:pw})});
      if(!r.ok){ const d=await r.json().catch(()=>({})); alert(d.error||'No se pudo conectar.'); } poll(); return; }
    S.syncing=true; draw();
    try{ S=await (await fetch('/api/desktop/sync',{method:'POST',headers:{authorization:'Bearer '+t}})).json(); }catch{}
    draw(); if(window.loadData) try{ loadData(); }catch{}
  };
  poll(); setInterval(poll,10000);
})();
