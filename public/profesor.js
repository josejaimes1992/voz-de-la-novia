/* Voz de la Novia — "Profesor": chat con IA que enseña a usar la app */
(function(){
  const SS='vdn-profe'; let M=[]; try{ M=JSON.parse(sessionStorage.getItem(SS)||'[]'); }catch{}
  let open=false, busy=false, on=false;
  const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const PRE=!!window.VDN_AYUDA_PRE;
  const SUG=PRE?['¿Qué puedo hacer con Voz de la Novia?','¿Qué versión me conviene: web, teléfono o PC?','¿Cómo proyecto las alabanzas en el templo?','¿Funciona sin internet?','¿Cómo comparto la app con los hermanos de mi iglesia?','¿Dónde quedan guardados los datos de mi iglesia?']:['¿Cómo pongo acordes a una canción?','¿Cómo proyecto una alabanza en el templo?','¿Cómo armo el programa del culto?','¿Cómo comparto un programa por WhatsApp?','¿Cómo cambio el fondo de la proyección?','¿Cómo actualizo el programa de la PC?'];
  function page(){ if(PRE) return 'Página de bienvenida (visitante que aún no instala la app)'; try{ if(typeof PJ!=='undefined'&&PJ.open&&!PJ.min) return 'Culto en vivo, pestaña '+(PJ.tab||'songs');
    const n={home:'Inicio',list:'Alabanzas (lista)',song:'Viendo una alabanza',edit:'Editando una canción',programs:'Programas (lista)',program:'Dentro de un programa',bible:'Biblia',mensaje:'Mensaje',libros:'Material de Interés'}; return (n[V.view]||V.view||'')+(window.VDN_DRIVE?' · Mi iglesia (teléfono, Google Drive)':window.__VDN_NATIVE__?' · programa de la PC':''); }catch{ return ''; } }
  function md(t){ let h=e(t).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<code>$1</code>');
    h=h.split('\n').map(l=>/^\s*(\d+)[.)]\s+/.test(l)?`<div class="pf-li"><span>${l.match(/^\s*(\d+)/)[1]}</span><div>${l.replace(/^\s*\d+[.)]\s+/,'')}</div></div>`:/^\s*[-*•]\s+/.test(l)?`<div class="pf-li"><span>•</span><div>${l.replace(/^\s*[-*•]\s+/,'')}</div></div>`:l?`<p>${l}</p>`:'').join('');
    return h.replace(/(\+51 981 305 418)/g,'<a href="https://wa.me/51981305418" target="_blank" rel="noopener">$1</a>'); }
  function css(){ if(document.getElementById('pf-css')) return; const s=document.createElement('style'); s.id='pf-css'; s.textContent=`
    .pf-fab{position:fixed;right:16px;bottom:18px;z-index:61;display:flex;align-items:center;transition:right .2s,bottom .2s}
    .pf-main{height:46px;padding:0 14px 0 7px;border-radius:999px 0 0 999px;cursor:pointer;display:flex;align-items:center;gap:8px;background:#14110c;color:#e9c45a;font:700 14px var(--f-ui,system-ui);box-shadow:0 8px 22px rgba(0,0,0,.35);border:1px solid #6b5521;border-right:0}
    .pf-x{height:46px;width:30px;border-radius:0 999px 999px 0;border:1px solid #6b5521;border-left:1px solid #3a3022;background:#14110c;color:#a89f8c;font:700 18px system-ui;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.35)}.pf-x:hover{color:#fff}
    .pf-fab.min .pf-main{height:40px;width:40px;padding:0;justify-content:center;border-radius:999px 0 0 999px;border-right:0;opacity:.85}.pf-fab.min .pf-main:hover{opacity:1}.pf-fab.min .ic{width:28px;height:28px}
    .pf-fab .ic{flex:none;width:32px;height:32px;border-radius:50%;object-fit:cover;box-shadow:0 0 10px rgba(255,190,80,.7)}.pf-fab:hover{filter:brightness(1.12)}
    .pf{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:70;width:min(400px,calc(100vw - 24px));height:min(600px,calc(100vh - 90px));display:flex;flex-direction:column;background:var(--surface,#fff);color:var(--ink,#111);border:1px solid #6b5521;border-radius:18px;box-shadow:0 20px 60px rgba(0,0,0,.4);overflow:hidden;font-family:var(--f-ui,system-ui)}
    .pf-h{display:flex;align-items:center;gap:10px;padding:12px 14px;background:#14110c;color:#f3ead7}.pf-h .av{width:38px;height:38px;border-radius:50%;object-fit:cover;box-shadow:0 0 12px rgba(255,190,80,.6)}
    .pf-h b{display:block;font-size:15px;color:#e9c45a}.pf-h small{font-size:11.5px;opacity:.75}.pf-h button{margin-left:auto;background:none;border:0;color:#f3ead7;font-size:20px;cursor:pointer;padding:4px 8px}
    .pf-b{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px}
    .pf-m{max-width:88%;padding:9px 12px;border-radius:14px;font-size:14.5px;line-height:1.45}.pf-m p{margin:0 0 6px}.pf-m p:last-child{margin:0}
    .pf-m.u{align-self:flex-end;background:#e9c45a;color:#1a1408;border-bottom-right-radius:4px}.pf-m.a{align-self:flex-start;background:var(--bg,#f3f1ec);border:1px solid var(--line,#ddd);border-bottom-left-radius:4px}
    .pf-li{display:flex;gap:8px;margin:3px 0}.pf-li>span{flex:none;min-width:20px;height:20px;border-radius:50%;background:#e9c45a;color:#1a1408;font-size:11.5px;font-weight:700;display:grid;place-items:center}
    .pf-m code{background:rgba(0,0,0,.08);padding:0 4px;border-radius:4px}.pf-m a{color:#1f8a4c;font-weight:700}
    .pf-sug{display:flex;flex-wrap:wrap;gap:6px}.pf-sug button{border:1px solid var(--line,#ddd);background:var(--bg,#fff);color:var(--ink,#111);border-radius:999px;padding:6px 11px;font:600 12.5px var(--f-ui,system-ui);cursor:pointer;text-align:left}.pf-sug button:hover{border-color:#e9c45a}
    .pf-dots span{display:inline-block;width:7px;height:7px;margin:0 2px;border-radius:50%;background:#b8892b;animation:pfd 1s infinite}.pf-dots span:nth-child(2){animation-delay:.15s}.pf-dots span:nth-child(3){animation-delay:.3s}@keyframes pfd{50%{opacity:.25}}
    .pf-f{display:flex;gap:8px;padding:10px;border-top:1px solid var(--line,#ddd)}.pf-f textarea{flex:1;resize:none;height:44px;max-height:120px;padding:10px 12px;border-radius:12px;border:1px solid var(--line,#ccc);background:var(--bg,#fff);color:var(--ink,#111);font:15px var(--f-ui,system-ui)}
    .pf-f button{width:46px;border-radius:12px;border:0;background:#e9c45a;color:#1a1408;font-size:18px;cursor:pointer}.pf-f button:disabled{opacity:.5}
    .pf-note{font-size:11px;color:var(--muted,#888);padding:0 12px 8px;text-align:center}
    .pf.pre{--surface:#fff;--ink:#14110c;--bg:#f3f1ec;--line:#ddd2bc;--muted:#7a7366;--f-ui:Figtree,system-ui}
    @media (max-width:640px){.pf-main{padding:0 7px}.pf-fab .tx{display:none}.pf{right:8px;left:8px;width:auto;bottom:8px;height:calc(100vh - 70px)}}`; document.head.appendChild(s); }
  function save(){ try{ sessionStorage.setItem(SS,JSON.stringify(M.slice(-30))); }catch{} }
  function draw(){ let p=document.getElementById('pf'); if(!open){ if(p) p.remove(); fab(); return; }
    const f=document.getElementById('pf-fab'); if(f) f.remove();
    if(!p){ p=document.createElement('div'); p.id='pf'; p.className='pf'+(PRE?' pre':''); p.setAttribute('role','dialog'); p.setAttribute('aria-label','Ayuda de Voz de la Novia'); document.body.appendChild(p);
      p.innerHTML=`<div class="pf-h"><img class="av" src="/ayuda-luz.jpg" alt=""><div><b>Ayuda de Voz de la Novia</b><small>${PRE?'Pregúnteme qué se puede hacer con la app':'Pregúnteme cómo usar la app'}</small></div><button type="button" data-pf="new" title="Nueva conversación" style="font-size:15px">↺</button><button type="button" data-pf="close" aria-label="Cerrar">✕</button></div>
        <div class="pf-b" id="pf-b"></div><div class="pf-f"><textarea id="pf-in" placeholder="Escribe tu pregunta…" rows="1"></textarea><button type="button" data-pf="send" aria-label="Enviar">➤</button></div>
        <div class="pf-note">Responde una IA (Google Gemini) y puede equivocarse. No escribas contraseñas ni datos personales.</div>`;
      const ta=p.querySelector('#pf-in'); ta.addEventListener('keydown',ev=>{ if(ev.key==='Enter'&&!ev.shiftKey){ ev.preventDefault(); send(); } }); setTimeout(()=>ta.focus(),50); }
    const b=p.querySelector('#pf-b');
    b.innerHTML=`<div class="pf-m a"><p>¡Dios le bendiga! 🙏 ${PRE?'¿Tiene dudas antes de instalar? Soy el <b>asistente de Voz de la Novia</b>. Pregúnteme qué se puede hacer con la app, qué versión le conviene o cómo empezar con su iglesia.':'Soy su <b>asistente de ayuda</b>. Pregúnteme cómo hacer cualquier cosa en Voz de la Novia y se lo explico paso a paso.'}</p></div>`
      +M.map(m=>`<div class="pf-m ${m.role==='user'?'u':'a'}">${m.role==='user'?`<p>${e(m.text)}</p>`:md(m.text)}</div>`).join('')
      +(busy?'<div class="pf-m a pf-dots"><span></span><span></span><span></span></div>':'')
      +(!M.length&&!busy?`<div class="pf-sug">${SUG.map(s=>`<button type="button" data-pf="sug">${e(s)}</button>`).join('')}</div>`:'');
    b.scrollTop=b.scrollHeight; p.querySelector('[data-pf="send"]').disabled=busy; }
  const isMin=()=>{ try{ return localStorage.getItem('vdn-ayuda-min')==='1'; }catch{ return false; } };
  function fab(){ if(!on||open) return; css(); let f=document.getElementById('pf-fab');
    if(!f){ f=document.createElement('div'); f.id='pf-fab'; document.body.appendChild(f); }
    const min=isMin(); f.className='pf-fab'+(min?' min':'');
    f.innerHTML=min?`<button type="button" class="pf-main" data-pf="open" title="¿Necesitas ayuda?" aria-label="¿Necesitas ayuda?"><img class="ic" src="/ayuda-luz.jpg" alt=""></button><button type="button" class="pf-x" data-pf="max" title="Mostrar «¿Necesitas ayuda?»" aria-label="Mostrar" style="height:40px;width:18px;font-size:12px">‹</button>`
      :`<button type="button" class="pf-main" data-pf="open" title="¿Necesitas ayuda? Pregunta cómo usar la app"><img class="ic" src="/ayuda-luz.jpg" alt=""><span class="tx">${PRE?'¿Tienes dudas?':'¿Necesitas ayuda?'}</span></button><button type="button" class="pf-x" data-pf="min" title="Minimizar" aria-label="Minimizar">–</button>`;
    place(); }
  /* Que no se tape con el botón del chat del equipo: se pone a su izquierda */
  function place(){ const f=document.getElementById('pf-fab'); if(!f) return; const c=document.querySelector('.ch-fab')||(PRE?document.querySelector('a.wa'):null); const r0=c?c.getBoundingClientRect():null; const r=r0&&r0.width>0&&getComputedStyle(c).display!=='none'?r0:null;
    if(isMin()){ f.style.right='0px'; f.style.bottom=(r?Math.round(innerHeight-r.top+14):90)+'px'; return; }
    if(r&&r.width){ f.style.right=Math.round(innerWidth-r.left+10)+'px'; f.style.bottom=Math.round(innerHeight-r.bottom+(r.height-46)/2)+'px'; } else { f.style.right='16px'; f.style.bottom='18px'; } }
  setInterval(place,1500); addEventListener('resize',place);
  async function send(q){ const ta=document.getElementById('pf-in'); const text=(q||(ta&&ta.value)||'').trim(); if(!text||busy) return; if(ta) ta.value='';
    M.push({role:'user',text}); busy=true; save(); draw();
    try{ const r=await fetch('/api/ayuda',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:M.slice(-12),page:page()})}); const j=await r.json().catch(()=>({}));
      if(j.text) M.push({role:'model',text:j.text});
      else M.push({role:'model',text:{limite:'Hizo muchas preguntas seguidas. Espere un ratito y vuelva a intentar 🙏',limite_dia:'Por hoy la ayuda ya respondió muchas preguntas. Vuelva mañana o escriba a soporte: +51 981 305 418',ocupado:'La ayuda está ocupada en este momento. Intente de nuevo en un minuto.',sin_internet:'Para usar la ayuda se necesita internet.',apagado:'La ayuda todavía no está activada.',clave:'La ayuda no pudo conectarse con Google (clave). Ya se avisó al administrador.'}[j.error]||'No pude responder ahora. Intente de nuevo, o escriba a soporte: +51 981 305 418'});
    }catch{ M.push({role:'model',text:'No pude conectarme. Revise su internet e intente de nuevo.'}); }
    busy=false; save(); draw(); }
  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-pf]'); if(!b) return; const a=b.dataset.pf;
    if(a==='max'){ try{ localStorage.setItem('vdn-ayuda-min','0'); }catch{} fab(); return; }
    if(a==='min'){ try{ localStorage.setItem('vdn-ayuda-min','1'); }catch{} fab(); return; }
    if(a==='open'){ open=true; css(); draw(); } else if(a==='close'){ open=false; draw(); } else if(a==='send') send(); else if(a==='sug') send(b.textContent);
    else if(a==='new'){ M=[]; save(); draw(); } });
  window.vdnProfesor=q=>{ open=true; css(); draw(); if(q) send(q); };
  addEventListener('load',()=>{ fetch('/api/ayuda').then(r=>r.json()).then(j=>{ on=!!j.on; fab(); }).catch(()=>{}); });
})();
