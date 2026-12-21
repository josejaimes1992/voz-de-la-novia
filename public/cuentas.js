/* Cuentas al estilo Google: Iniciar sesión · Crear cuenta · Continuar con Google · ¿Olvidaste tu contraseña? (código por correo).
   Las cuentas nuevas quedan "esperando aprobación": pueden ver, y el administrador les da permiso de editar y proyectar. */
(function(){
const AC={cfg:null,view:'login',email:'',gsi:null};
const GL='<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const st=document.createElement('style'); st.textContent=`
.acc{background:var(--surface);border:1px solid var(--line);border-radius:22px;width:min(440px,100%);max-height:92vh;overflow:auto;padding:30px 30px 24px;position:relative;box-shadow:0 20px 60px rgba(0,0,0,.35)}
.acc .x{position:absolute;right:10px;top:10px}
.acc .lg{display:block;width:52px;height:52px;border-radius:14px;margin:0 auto 10px}
.acc h2{margin:0;text-align:center;font-size:24px;font-weight:600;letter-spacing:-.01em}
.acc .sub{margin:6px 0 22px;text-align:center;color:var(--muted);font-size:15px}
.acc .fl{position:relative;margin-bottom:14px}
.acc .fl input{width:100%;height:54px;border-radius:10px;border:1px solid var(--line);background:transparent;color:var(--ink);padding:18px 14px 4px;font-size:16px;outline:none;box-sizing:border-box}
.acc .fl input:focus{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.acc .fl span{position:absolute;left:14px;top:17px;color:var(--muted);font-size:16px;pointer-events:none;transition:all .15s}
.acc .fl input:focus+span,.acc .fl input:not(:placeholder-shown)+span{top:6px;font-size:12px;color:var(--accent)}
.acc .fl .eye{position:absolute;right:8px;top:9px;border:0;background:none;color:var(--muted);cursor:pointer;padding:8px;font-size:13px}
.acc .code input{text-align:center;letter-spacing:12px;font-size:26px;font-weight:700;padding:10px 0 0}
.acc .lnk{border:0;background:none;color:var(--accent);font:600 14px inherit;cursor:pointer;padding:6px 0}
.acc .row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:22px}
.acc .go{height:44px;padding:0 24px;border-radius:999px;border:0;background:var(--accent);color:var(--accent-ink,#111);font:700 15px inherit;cursor:pointer}
.acc .go:disabled{opacity:.6;cursor:wait}
.acc .or{display:flex;align-items:center;gap:12px;color:var(--muted);font-size:13px;margin:20px 0 14px}.acc .or::before,.acc .or::after{content:"";flex:1;height:1px;background:var(--line)}
.acc .gbx{display:flex;justify-content:center;min-height:44px}
.acc .gfb{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:44px;border-radius:999px;border:1px solid var(--line);background:#fff;color:#1f1f1f;font:600 15px inherit;cursor:pointer}
.acc .err{background:color-mix(in srgb,#e5484d 14%,transparent);color:#ff8f8f;border-radius:10px;padding:10px 12px;font-size:14px;margin:0 0 14px}
.acc .ok{background:color-mix(in srgb,#30a46c 16%,transparent);color:#7fdca9;border-radius:10px;padding:10px 12px;font-size:14px;margin:0 0 14px}
.acc .note{color:var(--muted);font-size:13px;margin:4px 0 0;line-height:1.45}
.acc .big{font-size:44px;text-align:center;margin:4px 0 8px}
`; document.head.appendChild(st);
const $=s=>document.querySelector(s); const e=t=>window.esc?esc(t):String(t??'');
const church=()=>(typeof CHURCH!=='undefined'&&CHURCH)||'tu iglesia';
async function cfg(){ if(AC.cfg) return AC.cfg; try{ AC.cfg=await (await fetch('/api/auth/config')).json(); }catch{ AC.cfg={google:'',mail:false,register:true}; } return AC.cfg; }
const googleOk=()=>AC.cfg&&AC.cfg.google&&(location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname));
function fl(id,label,type='text',extra=''){ return `<div class="fl"><input id="${id}" type="${type}" placeholder=" " ${extra}><span>${label}</span>${type==='password'?`<button type="button" class="eye" data-eye="${id}">Mostrar</button>`:''}</div>`; }
function shell(inner){ $('#modal-root').innerHTML=`<div class="scrim" data-act="close-modal"><div class="acc" role="dialog" aria-label="Cuenta" data-stop><button type="button" class="btn ghost x" data-act="close-modal" aria-label="Cerrar">${window.ICON?ICON.x:'✕'}</button><img class="lg" src="/icon-192.png" alt="">${inner}</div></div>`;
  document.querySelectorAll('.acc [data-eye]').forEach(b=>b.onclick=()=>{ const i=document.getElementById(b.dataset.eye); i.type=i.type==='password'?'text':'password'; b.textContent=i.type==='password'?'Mostrar':'Ocultar'; }); }
function msg(t,ok){ const m=$('#ac-msg'); if(!m) return; m.className=ok?'ok':'err'; m.textContent=t; m.hidden=!t; }
async function post(u,b){ const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}); const d=await r.json().catch(()=>({})); if(!r.ok){ const x=new Error(d.error||'error'); x.status=r.status; throw x; } return d; }
function busy(btn,on,t){ btn.disabled=on; if(t) btn.textContent=t; }
function signedIn(d,welcome){ S.token=d.token; lsSet('vdn-token',d.token); setUser(d.user); render();
  if(d.user.role==='pending'||d.created) return pendingView(d.user,welcome);
  closeModal(); toast(`Hola, ${d.user.name}.`); }

/* ---------- Iniciar sesión ---------- */
async function loginView(pref){
  await cfg();
  shell(`<h2>Iniciar sesión</h2><p class="sub">Usa tu cuenta de ${e(church())}</p><p id="ac-msg" hidden></p>
    <form id="ac-f" autocomplete="on">${fl('ac-user','Correo o usuario','text','autocomplete="username" autocapitalize="none" required')}${fl('ac-pw','Contraseña','password','autocomplete="current-password" required')}
    <button type="button" class="lnk" id="ac-forgot">¿Olvidaste tu contraseña?</button>
    <div class="row"><button type="button" class="lnk" id="ac-reg">Crear cuenta</button><button class="go" id="ac-go">Siguiente</button></div></form>
    ${googleOk()?`<div class="or">o</div><div class="gbx" id="ac-g"></div>`:''}`);
  if(pref) $('#ac-user').value=pref; setTimeout(()=>(pref?$('#ac-pw'):$('#ac-user')).focus(),30);
  $('#ac-forgot').onclick=()=>forgotView($('#ac-user').value.includes('@')?$('#ac-user').value.trim():'');
  $('#ac-reg').onclick=()=>registerView();
  $('#ac-f').onsubmit=async ev=>{ ev.preventDefault(); const go=$('#ac-go'); busy(go,true); msg('');
    try{ const r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:$('#ac-user').value.trim().toLowerCase(),password:$('#ac-pw').value})});
      if(r.status===429) throw new Error('Demasiados intentos. Espera unos minutos.');
      if(!r.ok) throw new Error('Correo, usuario o contraseña incorrectos.');
      signedIn(await r.json());
    }catch(x){ msg(x.message==='Failed to fetch'?'No hay conexión con el servidor.':x.message); busy(go,false); } };
  if(googleOk()) googleButton('#ac-g','signin_with');
}
/* ---------- Crear cuenta ---------- */
async function registerView(){
  await cfg();
  shell(`<h2>Crear una cuenta</h2><p class="sub">en ${e(church())}</p><p id="ac-msg" hidden></p>
    <form id="ac-f">${fl('ac-name','Nombre y apellido','text','autocomplete="name" required maxlength="80"')}${fl('ac-mail','Correo electrónico','email','autocomplete="email" autocapitalize="none" required')}
    ${fl('ac-pw','Contraseña (mínimo 6)','password','autocomplete="new-password" minlength="6" required')}${fl('ac-pw2','Confirmar contraseña','password','autocomplete="new-password" required')}
    <p class="note">Podrás ver alabanzas, la Biblia y el Mensaje enseguida. El administrador de ${e(church())} aprobará tu cuenta para que puedas editar y proyectar.</p>
    <div class="row"><button type="button" class="lnk" id="ac-back">Ya tengo cuenta</button><button class="go" id="ac-go">Crear cuenta</button></div></form>
    ${googleOk()?`<div class="or">o</div><div class="gbx" id="ac-g"></div>`:''}`);
  setTimeout(()=>$('#ac-name').focus(),30);
  $('#ac-back').onclick=()=>loginView();
  $('#ac-f').onsubmit=async ev=>{ ev.preventDefault(); const go=$('#ac-go'); msg('');
    if($('#ac-pw').value!==$('#ac-pw2').value) return msg('Las contraseñas no coinciden.');
    busy(go,true); try{ signedIn(await post('/api/register',{name:$('#ac-name').value,email:$('#ac-mail').value,password:$('#ac-pw').value}),true); }
    catch(x){ msg(x.status===429?'Demasiados intentos. Espera un rato.':x.message==='Failed to fetch'?'No hay conexión con el servidor.':x.message); busy(go,false); } };
  if(googleOk()) googleButton('#ac-g','signup_with');
}
/* ---------- ¿Olvidaste tu contraseña? ---------- */
async function forgotView(mail){
  await cfg();
  shell(`<h2>Recuperar tu cuenta</h2><p class="sub">Te enviaremos un código de 6 números a tu correo</p><p id="ac-msg" hidden></p>
    <form id="ac-f">${fl('ac-mail','Correo de tu cuenta','email','autocomplete="email" autocapitalize="none" required')}
    ${AC.cfg.mail?'':`<p class="note">⚠ El envío de correos aún no está activado aquí. Si no te llega el código, pide al administrador que te cambie la contraseña.</p>`}
    <div class="row"><button type="button" class="lnk" id="ac-back">Volver</button><button class="go" id="ac-go">Enviar código</button></div></form>
    ${googleOk()?`<div class="or">o entra con Google si tu cuenta usa Gmail</div><div class="gbx" id="ac-g"></div>`:''}`);
  if(mail) $('#ac-mail').value=mail; setTimeout(()=>$('#ac-mail').focus(),30);
  $('#ac-back').onclick=()=>loginView();
  $('#ac-f').onsubmit=async ev=>{ ev.preventDefault(); const go=$('#ac-go'); busy(go,true,'Enviando…'); msg('');
    try{ AC.email=$('#ac-mail').value.trim().toLowerCase(); await post('/api/password/forgot',{email:AC.email}); resetView(); }
    catch(x){ msg(x.message==='Failed to fetch'?'No hay conexión.':x.message); busy(go,false,'Enviar código'); } };
  if(googleOk()) googleButton('#ac-g','signin_with');
}
function resetView(){
  shell(`<h2>Revisa tu correo</h2><p class="sub">Si <b>${e(AC.email)}</b> tiene una cuenta, le enviamos un código de 6 números. Mira también en <b>Spam</b> o <b>Promociones</b>.</p><p id="ac-msg" hidden></p>
    <form id="ac-f"><div class="fl code"><input id="ac-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder=" " required><span>Código de 6 números</span></div>
    ${fl('ac-pw','Nueva contraseña (mínimo 6)','password','autocomplete="new-password" minlength="6" required')}
    <div class="row"><button type="button" class="lnk" id="ac-again">Reenviar código</button><button class="go" id="ac-go">Cambiar contraseña</button></div></form>`);
  setTimeout(()=>$('#ac-code').focus(),30);
  $('#ac-code').oninput=ev=>{ ev.target.value=ev.target.value.replace(/\D/g,'').slice(0,6); };
  $('#ac-again').onclick=async()=>{ try{ await post('/api/password/forgot',{email:AC.email}); msg('Te enviamos un código nuevo.',true); }catch(x){ msg(x.message); } };
  $('#ac-f').onsubmit=async ev=>{ ev.preventDefault(); const go=$('#ac-go'); busy(go,true); msg('');
    try{ const d=await post('/api/password/reset',{email:AC.email,code:$('#ac-code').value,password:$('#ac-pw').value}); signedIn(d); toast('Contraseña cambiada. ¡Bienvenido de nuevo!'); }
    catch(x){ msg(x.message); busy(go,false); } };
}
/* ---------- Cuenta nueva esperando aprobación ---------- */
function pendingView(u,fresh){
  shell(`<div class="big">${fresh?'🎉':'⏳'}</div><h2>${fresh?'¡Cuenta creada!':'Tu cuenta espera aprobación'}</h2>
    <p class="sub" style="margin-bottom:14px">Hola, ${e(u.full_name||u.name)}. Ya puedes ver las alabanzas, la Biblia y el Mensaje.</p>
    <p class="note" style="text-align:center">El administrador de ${e(church())} debe aprobar tu cuenta para que puedas <b>editar y proyectar</b>. Avísale que ya te registraste${u.email?` con <b>${e(u.email)}</b>`:''}.</p>
    <div class="row" style="justify-content:center"><button class="go" data-act="close-modal">Entendido</button></div>`);
}
/* ---------- Botón de Google ---------- */
function loadGsi(){ if(window.google&&google.accounts&&google.accounts.id) return Promise.resolve(); if(AC.gsi) return AC.gsi;
  AC.gsi=new Promise((res,rej)=>{ const s=document.createElement('script'); s.src='https://accounts.google.com/gsi/client'; s.async=true; s.onload=res; s.onerror=rej; document.head.appendChild(s); }); return AC.gsi; }
async function googleButton(sel,text){
  const box=$(sel); if(!box) return;
  try{ await loadGsi(); google.accounts.id.initialize({client_id:AC.cfg.google,callback:onGoogle,ux_mode:'popup',auto_select:false,itp_support:true});
    google.accounts.id.renderButton(box,{theme:(typeof curTheme==='function'?curTheme():'dark')==='dark'?'filled_black':'outline',size:'large',shape:'pill',text,locale:'es',width:Math.min(380,box.clientWidth||320)}); }
  catch{ box.innerHTML=`<button type="button" class="gfb" disabled>${GL} Google no disponible sin internet</button>`; }
}
async function onGoogle(r){ msg(''); try{ const d=await post('/api/login/google',{credential:r.credential}); signedIn(d,d.created); }
  catch(x){ msg(x.message==='google_off'?'Entrar con Google aún no está activado aquí.':x.message==='Failed to fetch'?'No hay conexión con el servidor.':x.message); } }

/* Reemplaza la ventana de "Ingresar" de siempre */
window.openLogin=()=>loginView();
window.accPending=pendingView;
})();
