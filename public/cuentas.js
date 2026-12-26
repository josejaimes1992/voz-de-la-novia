/* Cuentas: Bienvenida (Registrarse / Iniciar sesión) · Iniciar sesión · Crear cuenta · Continuar con Google ·
   ¿Olvidaste tu contraseña? (código por correo). Pantalla completa con el fondo oscuro de Voz de la Novia.
   Las cuentas nuevas quedan "esperando aprobación": pueden ver, y el administrador les da permiso de editar y proyectar. */
(function(){
const AC={cfg:null,email:'',gsi:null};
const st=document.createElement('style'); st.textContent=`
.vac{position:fixed;inset:0;z-index:200;overflow:auto;background:#03080b url(/bienvenida-fondo.jpg?v=1) center bottom/cover no-repeat;color:#f2f5f6;font-family:Figtree,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
.vac::before{content:"";position:fixed;inset:0;background:linear-gradient(180deg,rgba(2,8,11,.5) 0%,rgba(2,8,11,.8) 40%,rgba(2,8,11,.78) 75%,rgba(2,8,11,.55) 100%);pointer-events:none}
.vac .v-in{position:relative;min-height:100%;max-width:460px;margin:0 auto;display:flex;flex-direction:column;padding:calc(18px + env(safe-area-inset-top,0px)) 24px calc(24px + env(safe-area-inset-bottom,0px))}
.vac .v-top{display:flex;align-items:center;justify-content:space-between;min-height:48px}
.vac .v-ib{width:46px;height:46px;border-radius:50%;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;display:grid;place-items:center;cursor:pointer;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.vac .v-ib svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.vac .v-brand{text-align:center;margin:6px 0 22px}
.vac .v-brand img{width:96px;height:auto;filter:drop-shadow(0 6px 18px rgba(0,0,0,.6))}
.vac .v-brand.v-sm img{width:70px}
.vac .v-brand b{display:block;font:700 30px/1.05 Cinzel,"Cormorant Garamond",Georgia,serif;letter-spacing:.02em;margin-top:6px}
.vac .v-brand b em{font-style:normal;color:#e9c45a}
.vac .v-brand small{display:block;margin-top:6px;color:#e9c45a;font-size:12.5px;font-weight:600;letter-spacing:.18em;text-transform:uppercase}
.vac h2{margin:0 0 6px;font-size:26px;font-weight:700;text-align:center;letter-spacing:-.01em}
.vac .v-sub{margin:0 0 22px;text-align:center;color:#b9c7ca;font-size:15.5px;line-height:1.45}
.vac .v-sp{flex:1;min-height:20px}
.vac .v-fld{position:relative;margin-bottom:14px}
.vac .v-fld input{width:100%;height:58px;border-radius:16px;border:1.5px solid rgba(255,255,255,.22);background:rgba(4,14,18,.72);color:#fff;padding:0 18px;font-weight:500;font-size:16.5px;font-family:inherit;outline:none;box-sizing:border-box;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.vac .v-fld input::placeholder{color:#8fa1a5}
.vac .v-fld input:focus{border-color:#e9c45a;box-shadow:0 0 0 3px rgba(233,196,90,.18)}
.vac .v-fld.v-pw input{padding-right:56px}
.vac .v-eye{position:absolute;right:8px;top:7px;width:44px;height:44px;border:0;background:none;color:#cfd8da;cursor:pointer;display:grid;place-items:center}
.vac .v-eye svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.vac .v-code input{text-align:center;letter-spacing:14px;font-size:28px;font-weight:700}
.vac .v-chk{display:flex;align-items:center;gap:10px;margin:4px 0 6px;font-weight:600;font-size:15px;white-space:nowrap;cursor:pointer;user-select:none}
.vac .v-chk input{appearance:none;-webkit-appearance:none;width:26px;height:26px;border-radius:8px;border:2px solid rgba(255,255,255,.45);background:transparent;margin:0;display:grid;place-items:center;cursor:pointer}
.vac .v-chk input:checked{background:#e9c45a;border-color:#e9c45a}
.vac .v-chk input:checked::after{content:"";width:7px;height:13px;border:solid #14110a;border-width:0 3px 3px 0;transform:rotate(45deg) translate(-1px,-1px)}
.vac .v-lnk{border:0;background:none;color:#e9c45a;font-weight:700;font-size:15px;font-family:inherit;cursor:pointer;padding:8px 0}
.vac .v-pri,.vac .v-sec{display:flex;align-items:center;justify-content:center;width:100%;height:58px;border-radius:999px;font-weight:700;font-size:17px;font-family:inherit;cursor:pointer;text-decoration:none;margin-top:12px}
.vac .v-pri{border:0;background:linear-gradient(180deg,#f0cf6c,#d9ac38);color:#1a1405;box-shadow:0 8px 24px rgba(217,172,56,.28)}
.vac .v-pri:disabled{opacity:.6;cursor:wait}
.vac .v-sec{border:1.5px solid rgba(233,196,90,.8);background:rgba(4,14,18,.55);color:#f0cf6c;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.vac .v-or{display:flex;align-items:center;gap:16px;color:#b9c7ca;font-size:14px;margin:24px 0 18px}.vac .v-or::before,.vac .v-or::after{content:"";flex:1;height:1px;background:rgba(233,196,90,.45)}
.vac .v-gbx{display:flex;justify-content:center;min-height:44px}
.vac .v-gfb{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;height:56px;border-radius:999px;border:1px solid #dadce0;background:#fff;color:#1f1f1f;font:600 16.5px Roboto,Arial,sans-serif;cursor:pointer}
.vac .v-gfb svg{width:22px;height:22px}
.vac .v-gfb:disabled{opacity:.7;cursor:default}
.vac .v-msg{border-radius:14px;padding:12px 14px;font-size:14.5px;margin:0 0 14px;line-height:1.4}
.vac .v-msg.v-err{background:rgba(229,72,77,.18);color:#ffb3b3;border:1px solid rgba(229,72,77,.35)}
.vac .v-msg.v-ok{background:rgba(48,164,108,.18);color:#9be6bf;border:1px solid rgba(48,164,108,.35)}
.vac .v-note{color:#b9c7ca;font-size:13.5px;margin:6px 0 0;line-height:1.5;text-align:center}
.vac .v-skip{display:block;margin:16px auto 0;border:0;background:none;color:#b9c7ca;font-weight:600;font-size:15px;font-family:inherit;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.vac .v-big{font-size:56px;text-align:center;margin:10px 0}
.vac .v-row2{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.vac .v-row2 .v-lnk{font-size:14.5px;white-space:nowrap}
`; document.head.appendChild(st);
try{ const l=document.createElement('link'); l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family=Cinzel:wght@700&display=swap'; document.head.appendChild(l); }catch{}

const $=s=>document.querySelector(s); const e=t=>window.esc?esc(t):String(t??'');
const GL='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const EYE='<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF='<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7c1.6 0 3-.4 4.3-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
const BACK='<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', CLOSE='<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const church=()=>(typeof CHURCH!=='undefined'&&CHURCH)||'';
const ls={ get:k=>{ try{ return localStorage.getItem(k); }catch{ return null; } }, set:(k,v)=>{ try{ v==null?localStorage.removeItem(k):localStorage.setItem(k,v); }catch{} } };
async function cfg(){ if(AC.cfg) return AC.cfg; try{ AC.cfg=await (await fetch('/api/auth/config')).json(); }catch{ AC.cfg={google:'',mail:false,register:true}; } return AC.cfg; }
const googleOk=()=>AC.cfg&&AC.cfg.google&&(location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname));

function close(){ const r=$('#modal-root'); if(r) r.innerHTML=''; document.documentElement.style.overflow=''; }
function screen(inner,{back=null,small=false}={}){
  const r=$('#modal-root'); r.innerHTML=`<div class="vac" role="dialog" aria-modal="true" aria-label="Cuenta"><div class="v-in">
    <div class="v-top">${back?`<button type="button" class="v-ib" id="ac-back" aria-label="Volver">${BACK}</button>`:'<span></span>'}<button type="button" class="v-ib" id="ac-x" aria-label="Cerrar">${CLOSE}</button></div>
    <div class="v-brand${small?' v-sm':''}"><img src="/bienvenida-emblema.png?v=1" alt="">${small?'':`<b>VOZ DE LA <em>NOVIA</em></b>`}${church()?`<small>${e(church())}</small>`:''}</div>
    ${inner}</div></div>`;
  document.documentElement.style.overflow='hidden';
  $('#ac-x').onclick=close; if(back) $('#ac-back').onclick=back;
  r.querySelectorAll('[data-eye]').forEach(b=>b.onclick=()=>{ const i=document.getElementById(b.dataset.eye); const show=i.type==='password'; i.type=show?'text':'password'; b.innerHTML=show?EYE_OFF:EYE; b.setAttribute('aria-label',show?'Ocultar contraseña':'Mostrar contraseña'); });
}
const fld=(id,ph,type='text',extra='')=>`<div class="v-fld${type==='password'?' v-pw':''}"><input id="${id}" type="${type}" placeholder="${ph}" aria-label="${ph}" ${extra}>${type==='password'?`<button type="button" class="v-eye" data-eye="${id}" aria-label="Mostrar contraseña">${EYE}</button>`:''}</div>`;
function msg(t,ok){ const m=$('#ac-msg'); if(!m) return; m.className='v-msg '+(ok?'v-ok':'v-err'); m.textContent=t; m.hidden=!t; }
async function post(u,b){ const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}); const d=await r.json().catch(()=>({})); if(!r.ok){ const x=new Error(d.error||'error'); x.status=r.status; throw x; } return d; }
const netErr=x=>x.message==='Failed to fetch'?'No hay conexión con el servidor.':x.message;
function signedIn(d,welcome){ S.token=d.token; lsSet('vdn-token',d.token); setUser(d.user); render();
  if(d.user.role==='pending'||d.created) return pendingView(d.user,welcome);
  close(); toast(`Hola, ${d.user.name}.`); }

/* ---------- Bienvenida ---------- */
function welcomeView(){
  screen(`<div class="v-sp"></div><h2>Alaba con nosotros</h2><p class="v-sub">Letras, acordes, Biblia y Mensaje<br>desde tu celular.</p><div class="v-sp"></div>
    <button type="button" class="v-pri" id="ac-reg">Registrarse</button>
    <button type="button" class="v-sec" id="ac-in">Iniciar sesión</button>
    <button type="button" class="v-skip" id="ac-skip">Explorar sin cuenta</button>`);
  $('#ac-reg').onclick=()=>registerView(); $('#ac-in').onclick=()=>loginView(); $('#ac-skip').onclick=close;
}
/* ---------- Iniciar sesión ---------- */
async function loginView(pref){
  await cfg(); const saved=ls.get('vdn-acc-id')||'';
  screen(`<p id="ac-msg" class="v-msg" hidden></p>
    <form id="ac-f" autocomplete="on">${fld('ac-user','Correo o usuario','text','autocomplete="username" autocapitalize="none" required')}${fld('ac-pw','Contraseña','password','autocomplete="current-password" required')}
    <div class="v-row2"><label class="v-chk"><input type="checkbox" id="ac-rem" ${saved?'checked':''}>Recordar datos</label><button type="button" class="v-lnk" id="ac-forgot">¿Olvidaste tu contraseña?</button></div>
    <button class="v-pri" id="ac-go">Iniciar sesión</button></form>
    ${googleOk()?`<div class="v-or">o</div><div class="v-gbx" id="ac-g"></div>`:''}
    <p class="v-note" style="margin-top:22px">¿No tienes cuenta? <button type="button" class="v-lnk" id="ac-reg">Regístrate</button></p>`,{back:welcomeView});
  const u=$('#ac-user'); u.value=pref||saved; setTimeout(()=>(u.value?$('#ac-pw'):u).focus(),40);
  $('#ac-forgot').onclick=()=>forgotView(u.value.includes('@')?u.value.trim():'');
  $('#ac-reg').onclick=()=>registerView();
  $('#ac-f').onsubmit=async ev=>{ ev.preventDefault(); const go=$('#ac-go'); go.disabled=true; msg('');
    try{ const r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:u.value.trim().toLowerCase(),password:$('#ac-pw').value})});
      if(r.status===429) throw new Error('Demasiados intentos. Espera unos minutos.');
      if(!r.ok) throw new Error('Correo, usuario o contraseña incorrectos.');
      ls.set('vdn-acc-id',$('#ac-rem').checked?u.value.trim():null); signedIn(await r.json());
    }catch(x){ msg(netErr(x)); go.disabled=false; } };
  if(googleOk()) googleButton('#ac-g','signin_with');
}
/* ---------- Crear cuenta ---------- */
async function registerView(){
  await cfg();
  screen(`<h2>Crear una cuenta</h2><p class="v-sub">${church()?`Únete al equipo de ${e(church())}`:'Únete al equipo de alabanza'}</p><p id="ac-msg" class="v-msg" hidden></p>
    <form id="ac-f">${fld('ac-name','Nombre y apellido','text','autocomplete="name" required maxlength="80"')}${fld('ac-mail','Correo electrónico','email','autocomplete="email" autocapitalize="none" required')}
    ${fld('ac-pw','Contraseña (mínimo 6)','password','autocomplete="new-password" minlength="6" required')}${fld('ac-pw2','Confirmar contraseña','password','autocomplete="new-password" required')}
    <button class="v-pri" id="ac-go">Crear cuenta</button></form>
    ${googleOk()?`<div class="v-or">o</div><div class="v-gbx" id="ac-g"></div>`:''}
    <p class="v-note" style="margin-top:18px">Podrás ver alabanzas, Biblia y Mensaje enseguida. El administrador aprobará tu cuenta para que puedas editar y proyectar.</p>
    <p class="v-note">¿Ya tienes cuenta? <button type="button" class="v-lnk" id="ac-in">Inicia sesión</button></p>`,{back:welcomeView,small:true});
  setTimeout(()=>$('#ac-name').focus(),40);
  $('#ac-in').onclick=()=>loginView();
  $('#ac-f').onsubmit=async ev=>{ ev.preventDefault(); const go=$('#ac-go'); msg('');
    if($('#ac-pw').value!==$('#ac-pw2').value) return msg('Las contraseñas no coinciden.');
    go.disabled=true; try{ signedIn(await post('/api/register',{name:$('#ac-name').value,email:$('#ac-mail').value,password:$('#ac-pw').value}),true); }
    catch(x){ msg(x.status===429?'Demasiados intentos. Espera un rato.':netErr(x)); go.disabled=false; } };
  if(googleOk()) googleButton('#ac-g','signup_with');
}
/* ---------- ¿Olvidaste tu contraseña? ---------- */
async function forgotView(mail){
  await cfg();
  screen(`<h2>Recuperar tu cuenta</h2><p class="v-sub">Escribe el correo de tu cuenta y te enviaremos un código de 6 números.</p><p id="ac-msg" class="v-msg" hidden></p>
    <form id="ac-f">${fld('ac-mail','Correo electrónico','email','autocomplete="email" autocapitalize="none" required')}
    ${AC.cfg.mail?'':`<p class="v-note" style="margin-bottom:6px">El envío de correos aún no está activado. Si no te llega el código, pide al administrador que cambie tu contraseña.</p>`}
    <button class="v-pri" id="ac-go">Enviar código</button></form>
    ${googleOk()?`<div class="v-or">o si tu cuenta usa Gmail</div><div class="v-gbx" id="ac-g"></div>`:''}`,{back:()=>loginView(),small:true});
  if(mail) $('#ac-mail').value=mail; setTimeout(()=>$('#ac-mail').focus(),40);
  $('#ac-f').onsubmit=async ev=>{ ev.preventDefault(); const go=$('#ac-go'); go.disabled=true; go.textContent='Enviando…'; msg('');
    try{ AC.email=$('#ac-mail').value.trim().toLowerCase(); await post('/api/password/forgot',{email:AC.email}); resetView(); }
    catch(x){ msg(netErr(x)); go.disabled=false; go.textContent='Enviar código'; } };
  if(googleOk()) googleButton('#ac-g','signin_with');
}
function resetView(){
  screen(`<h2>Revisa tu correo</h2><p class="v-sub">Si <b>${e(AC.email)}</b> tiene una cuenta, le enviamos un código. Mira también en <b>Spam</b> o <b>Promociones</b>.</p><p id="ac-msg" class="v-msg" hidden></p>
    <form id="ac-f"><div class="v-fld v-code"><input id="ac-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="······" aria-label="Código de 6 números" required></div>
    ${fld('ac-pw','Nueva contraseña (mínimo 6)','password','autocomplete="new-password" minlength="6" required')}
    <button class="v-pri" id="ac-go">Cambiar contraseña</button></form>
    <p class="v-note" style="margin-top:16px">¿No te llegó? <button type="button" class="v-lnk" id="ac-again">Reenviar código</button></p>`,{back:()=>forgotView(AC.email),small:true});
  setTimeout(()=>$('#ac-code').focus(),40);
  $('#ac-code').oninput=ev=>{ ev.target.value=ev.target.value.replace(/\D/g,'').slice(0,6); };
  $('#ac-again').onclick=async()=>{ try{ await post('/api/password/forgot',{email:AC.email}); msg('Te enviamos un código nuevo.',true); }catch(x){ msg(netErr(x)); } };
  $('#ac-f').onsubmit=async ev=>{ ev.preventDefault(); const go=$('#ac-go'); go.disabled=true; msg('');
    try{ signedIn(await post('/api/password/reset',{email:AC.email,code:$('#ac-code').value,password:$('#ac-pw').value})); toast('Contraseña cambiada. ¡Bienvenido de nuevo!'); }
    catch(x){ msg(netErr(x)); go.disabled=false; } };
}
/* ---------- Cuenta nueva esperando aprobación ---------- */
function pendingView(u,fresh){
  screen(`<div class="v-sp"></div><div class="v-big">${fresh?'🎉':'⏳'}</div><h2>${fresh?'¡Cuenta creada!':'Tu cuenta espera aprobación'}</h2>
    <p class="v-sub">Hola, ${e(u.full_name||u.name)}. Ya puedes ver las alabanzas, la Biblia y el Mensaje.</p>
    <p class="v-note">El administrador${church()?` de ${e(church())}`:''} debe aprobar tu cuenta para que puedas <b>editar y proyectar</b>. Avísale que ya te registraste${u.email?` con <b>${e(u.email)}</b>`:''}.</p>
    <div class="v-sp"></div><button type="button" class="v-pri" id="ac-ok">Entendido</button>`,{small:true});
  $('#ac-ok').onclick=close;
}
/* ¿Estamos dentro de una app (la de Android, o el navegador interno de WhatsApp, Instagram, Facebook…)? */
document.addEventListener('click',ev=>{ const c=ev.target.closest&&ev.target.closest('[data-copy]'); if(!c) return; const u=c.dataset.copy; (navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>{ c.textContent='¡Copiado!'; }).catch(()=>{ prompt('Copia este enlace:',u); }); });
function embedded(){ try{ const ua=navigator.userAgent||''; const C=window.Capacitor; const cap=!!(C&&(C.isNativePlatform?C.isNativePlatform():(C.platform&&C.platform!=='web')));
  return cap||/VozDeLaNoviaApp|; wv\)|FBAN|FBAV|FB_IAB|Instagram|Line\/|WhatsApp|Snapchat|TikTok|musical_ly|Twitter|GSA\//i.test(ua)||(/iPhone|iPad|iPod/.test(ua)&&!/Safari\//.test(ua)&&!navigator.standalone); }catch{ return false; } }
/* Abre una dirección en el navegador del teléfono (no dentro de la app) */
function openOutside(url,out){ const ua=navigator.userAgent||''; const P=window.Capacitor&&Capacitor.Plugins;
  try{ if(P&&P.AppLauncher){ P.AppLauncher.openUrl({url}); return true; } if(P&&P.Browser){ P.Browser.open({url}); return true; } }catch{}
  /* La app de Android: una dirección fuera de la app (Railway) hace que se abra Chrome; desde allí pasa a la de la iglesia */
  if(/VozDeLaNoviaApp/.test(ua)){ location.href=out||url; return true; }
  const u=new URL(url);
  if(/Android/i.test(ua)){ if(/FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|TikTok|musical_ly|Twitter/i.test(ua)){ location.href=`intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;S.browser_fallback_url=${encodeURIComponent(url)};end`; return true; }
    /* Versión anterior de la app (no puede abrir el navegador): queda el enlace para copiar */
    if(/; wv\)/.test(ua)) return false; window.open(url,'_blank'); return true; }
  if(/iPhone|iPad|iPod/.test(ua)){ location.href='x-safari-'+url; setTimeout(()=>{ if(!document.hidden) window.open(url,'_blank'); },1200); return true; }
  window.open(url,'_blank'); return true; }
/* ---------- Botón clásico de Google (blanco, con la G de colores) ---------- */
function loadGsi(){ if(window.google&&google.accounts&&google.accounts.id) return Promise.resolve(); if(AC.gsi) return AC.gsi;
  AC.gsi=new Promise((res,rej)=>{ const s=document.createElement('script'); s.src='https://accounts.google.com/gsi/client'; s.async=true; s.onload=res; s.onerror=()=>{ AC.gsi=null; rej(); }; document.head.appendChild(s); }); return AC.gsi; }
async function googleButton(sel,text){
  const box=$(sel); if(!box) return;
  /* En el programa de la PC: Google se abre en el navegador y al terminar vuelve aquí solo */
  if(AC.cfg&&AC.cfg.desktop){ box.innerHTML=`<button type="button" class="v-gfb">${GL}${text==='signup_with'?'Registrarse con Google':'Continuar con Google'}</button>`;
    box.querySelector('button').onclick=async()=>{ msg(''); const b=box.querySelector('button'); b.disabled=true; b.lastChild.textContent=' Abriendo Google en tu navegador…';
      try{ const r=await fetch('/api/desktop/google/start',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({intent:'login'})}); const d=await r.json(); if(!r.ok) throw new Error(d.error||'No se pudo abrir Google.');
        b.lastChild.textContent=' Elige tu cuenta en el navegador y vuelve aquí…'; const t0=Date.now();
        const tick=async()=>{ if(Date.now()-t0>5*60000){ b.disabled=false; b.lastChild.textContent=' Continuar con Google'; return msg('Se acabó el tiempo. Inténtalo otra vez.'); }
          const x=await (await fetch('/api/desktop/google/poll?state='+encodeURIComponent(d.state))).json().catch(()=>({}));
          if(x.status==='done'&&x.result) return signedIn(x.result,x.result.created);
          if(x.status==='error'){ b.disabled=false; b.lastChild.textContent=' Continuar con Google'; return msg(x.error||'No se pudo entrar con Google.'); }
          setTimeout(tick,1500); }; setTimeout(tick,1500);
      }catch(x){ b.disabled=false; b.lastChild.textContent=' Continuar con Google'; msg(x.message||'No se pudo abrir Google.'); } };
    return; }
  /* Dentro de la app del celular o del navegador de otra app (WhatsApp, Instagram…): Google no deja entrar ahí.
     Se abre el navegador del teléfono, donde ya está tu cuenta; eliges la cuenta y la app entra sola. */
  if(embedded()){ box.innerHTML=`<button type="button" class="v-gfb" style="width:100%">${GL}${text==='signup_with'?'Registrarse con Google':'Continuar con Google'}</button>`;
    box.querySelector('button').onclick=async()=>{ msg(''); const b=box.querySelector('button'); b.disabled=true; b.lastChild.textContent=' Abriendo tu navegador…';
      try{ const d=await post('/api/login/google/puente',{}); const url=location.origin+d.path;
        /* App de Android nueva: la ventanita de cuentas del teléfono (página propia de la app) */
        if(/VozDeLaNoviaApp\/[2-9]/.test(navigator.userAgent)&&/^https:/.test(location.origin)){ const out=AC.cfg&&AC.cfg.outside?AC.cfg.outside+d.path+'&o='+encodeURIComponent(location.origin):url;
          try{ localStorage.setItem('vdn-gpuente',JSON.stringify({s:d.state,at:Date.now()})); }catch{}
          location.href='https://localhost/google.html?s='+encodeURIComponent(d.state)+'&o='+encodeURIComponent(location.origin)+'&c='+encodeURIComponent(AC.cfg.google)+'&out='+encodeURIComponent(out); return; } const out=AC.cfg&&AC.cfg.outside?AC.cfg.outside+d.path+'&o='+encodeURIComponent(location.origin):url; const opened=openOutside(url,out);
        b.lastChild.textContent=opened?' Elige tu cuenta en el navegador y vuelve aquí…':' Esperando que entres desde Chrome…'; const t0=Date.now(); let busy=false;
        const tick=async()=>{ if(busy) return; busy=true; try{ if(Date.now()-t0>10*60000){ stop(); b.disabled=false; b.lastChild.textContent=' Continuar con Google'; return msg('Se acabó el tiempo. Inténtalo otra vez.'); }
          const x=await (await fetch('/api/login/google/puente?s='+encodeURIComponent(d.state))).json().catch(()=>({}));
          if(x.status==='done'&&x.result){ stop(); return signedIn(x.result,x.result.created); }
          if(x.status==='expired'){ stop(); b.disabled=false; b.lastChild.textContent=' Continuar con Google'; return msg('Se acabó el tiempo. Inténtalo otra vez.'); } } finally{ busy=false; } };
        const iv=setInterval(tick,1500); const vis=()=>{ if(!document.hidden) tick(); }; document.addEventListener('visibilitychange',vis); window.addEventListener('focus',vis);
        function stop(){ clearInterval(iv); document.removeEventListener('visibilitychange',vis); window.removeEventListener('focus',vis); }
        /* Si el teléfono no abrió el navegador solo, queda el enlace a mano */
        setTimeout(()=>{ if(b.disabled&&!document.hidden&&!box.querySelector('.v-open')) box.insertAdjacentHTML('beforeend',`<p class="v-note v-open" style="font-size:13px">${/; wv\)/.test(navigator.userAgent)&&!/VozDeLaNoviaApp/.test(navigator.userAgent)?'Para entrar con Google con un toque, <b>actualiza la app</b> (en Chrome: vozdelanovia.com/dl/android). Mientras tanto: ':'¿No se abrió el navegador? '}<button type="button" class="v-lnk" data-copy="${url}">Copiar el enlace</button> y pégalo en Chrome.</p>`); },opened?4000:0);
      }catch(x){ b.disabled=false; b.lastChild.textContent=' Continuar con Google'; msg(x.message||'No se pudo abrir Google.'); } };
    return; }
  try{ await loadGsi(); google.accounts.id.initialize({client_id:AC.cfg.google,callback:onGoogle,ux_mode:'popup',auto_select:false,itp_support:true});
    google.accounts.id.renderButton(box,{theme:'outline',size:'large',shape:'pill',text,logo_alignment:'center',locale:'es',width:Math.min(400,Math.max(240,box.clientWidth||320))}); }
  catch{ box.innerHTML=`<button type="button" class="v-gfb" disabled>${GL}Google no disponible sin internet</button>`; }
}
async function onGoogle(r){ msg(''); try{ (d=>signedIn(d,d.created))(await post('/api/login/google',{credential:r.credential})); }
  catch(x){ msg(x.message==='google_off'?'Entrar con Google aún no está activado aquí.':netErr(x)); } }

/* Al volver de la ventanita de cuentas de la app (o de Chrome): se recoge la sesión con la clave guardada */
(function resumeGoogle(){ let g=null; try{ g=JSON.parse(localStorage.getItem('vdn-gpuente')||'null'); }catch{} if(!g||!g.s||Date.now()-g.at>10*60000){ try{ localStorage.removeItem('vdn-gpuente'); }catch{} return; }
  let n=0; const tick=async()=>{ n++; try{ const x=await (await fetch('/api/login/google/puente?s='+encodeURIComponent(g.s))).json();
      if(x.status==='done'&&x.result){ localStorage.removeItem('vdn-gpuente'); signedIn(x.result,x.result.created); return; }
      if(x.status==='expired'){ localStorage.removeItem('vdn-gpuente'); return; } }catch{}
    if(n<120&&Date.now()-g.at<10*60000) setTimeout(tick,n<10?800:2500); else localStorage.removeItem('vdn-gpuente'); };
  setTimeout(tick,300); })();
/* Reemplaza la ventana de "Ingresar" de siempre: en el celular empieza por la bienvenida */
window.openLogin=()=>matchMedia('(max-width:640px)').matches?welcomeView():loginView();
window.accPending=pendingView; window.accWelcome=welcomeView; window.accLogin=loginView;
/* App instalada en el celular, sin sesión: la bienvenida aparece al abrirla (una vez por sesión) */
try{ const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  if(standalone&&!ls.get('vdn-token')&&!sessionStorage.getItem('vdn-welc')){ sessionStorage.setItem('vdn-welc','1'); setTimeout(()=>{ if(!S.user) welcomeView(); },600); } }catch{}
})();
