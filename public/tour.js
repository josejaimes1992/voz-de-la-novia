/* Recorrido guiado: muestra para qué sirve cada parte de la app (la primera vez, y desde el menú "Ver el recorrido") */
(function(){
  const vis=el=>{ if(!el) return false; const r=el.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden'; };
  const pick=s=>{ for(const q of s.split('|')){ const el=[...document.querySelectorAll(q)].find(vis); if(el) return el; } return null; };
  const STEPS=[
    {t:'¡Dios le bendiga! 🙏',d:'Bienvenido a <b>Voz de la Novia</b>. Esperamos que esta herramienta sea de mucha bendición para su iglesia y su ministerio de alabanza. Le mostramos brevemente para qué sirve cada parte.'},
    {s:'.live-tile|#live-btn',t:'📺 Culto en vivo',d:'Desde aquí se proyectan las alabanzas, la Biblia, el Mensaje y los títulos en la pantalla del templo. Para proyectar se usa el programa de <b>Windows o Mac</b> en la computadora del templo: todo lo que guarde aquí aparece allá solo.'},
    {s:'.ht-songs|#tab-songs',t:'🎵 Alabanzas',d:'Aquí están los cánticos de tu iglesia. Búscalos por nombre o por una frase de la letra, mira los acordes y cámbialos de tono con un toque. Con <b>“Nueva canción”</b> agregas una: pega la letra con acordes y la app los acomoda.'},
    {s:'.ht-prog|#tab-programs',t:'📋 Programas',d:'Arma el orden del culto: la fecha, el servicio y las alabanzas con su tono. Lo puedes descargar en PDF o mandar por WhatsApp a los músicos.'},
    {s:'.ht-bible|#tab-bible',t:'📖 Biblia Reina-Valera 1960',d:'La Biblia completa. Elige el libro y el capítulo, o escribe una cita como <b>Juan 3:16</b> o una palabra para buscarla.'},
    {s:'.ht-msg|#tab-msg',t:'🕊️ Mensaje',d:'Los sermones del Mensaje. Busca por título, por fecha o por una frase que recuerdes, y léelos en la pantalla.'},
    {s:'.ht-lib|#tab-lib',t:'📚 Material de Interés',d:'Libros y estudios para leer y compartir con la congregación.'},
    {s:'#auth',t:'⛪ Tu iglesia',d:'Toca aquí para cambiar de iglesia, volver a ver este recorrido o salir.'},
    {t:'💬 ¿Tiene alguna duda?',d:'Estamos para ayudarle. Escríbanos por WhatsApp y con gusto le atendemos.<br><br><a href="'+(window.VDN_SOPORTE||'https://wa.me/51981305418')+'" target="_blank" rel="noopener" style="display:inline-block;background:#25d366;color:#fff;font-weight:700;padding:9px 16px;border-radius:999px;text-decoration:none">Contactar a soporte</a>',btn:'Empezar'}
  ];
  let i=0, box, ring, scrim;
  function css(){ if(document.getElementById('vt-css')) return; const s=document.createElement('style'); s.id='vt-css'; s.textContent=`
    .vt-scrim{position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.55)}
    .vt-ring{position:fixed;z-index:9999;border-radius:16px;box-shadow:0 0 0 4px #e9c45a,0 0 0 9999px rgba(0,0,0,.6);pointer-events:none;transition:all .25s ease}
    .vt-box{position:fixed;z-index:10000;left:50%;transform:translateX(-50%);width:min(380px,calc(100vw - 24px));background:#14110c;color:#f3ead7;border:1px solid #6b5521;border-radius:18px;padding:18px 18px 14px;box-shadow:0 18px 50px rgba(0,0,0,.6);font:15px/1.5 Figtree,system-ui,sans-serif}
    .vt-box h3{margin:0 0 6px;font-size:18px;color:#e9c45a}.vt-box p{margin:0 0 14px}.vt-box b{color:#fff}
    .vt-f{display:flex;align-items:center;gap:8px}.vt-dots{flex:1;display:flex;gap:5px}.vt-dots i{width:7px;height:7px;border-radius:50%;background:#4a3d22}.vt-dots i.on{background:#e9c45a}
    .vt-box button{font:inherit;font-weight:600;border-radius:999px;padding:9px 16px;cursor:pointer;border:1px solid #6b5521;background:transparent;color:#f3ead7}
    .vt-box button.vt-n{background:#e9c45a;color:#1a1408;border-color:#e9c45a}`; document.head.appendChild(s); }
  function end(){ [box,ring,scrim].forEach(e=>e&&e.remove()); box=ring=scrim=null; removeEventListener('resize',show); try{ localStorage.setItem('vdn-tour-visto','1'); }catch{} }
  function show(){ const st=STEPS[i]; const el=st.s?pick(st.s):null;
    if(el) el.scrollIntoView({block:'center',behavior:'instant'});
    const r=el&&el.getBoundingClientRect();
    if(r){ scrim.style.display='none'; ring.style.display='block'; Object.assign(ring.style,{left:r.left-6+'px',top:r.top-6+'px',width:r.width+12+'px',height:r.height+12+'px'}); }
    else { ring.style.display='none'; scrim.style.display='block'; }
    box.innerHTML=`<h3>${st.t}</h3><p>${st.d}</p><div class="vt-f"><div class="vt-dots">${STEPS.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>
      ${i===0?'<button class="vt-x">Saltar</button>':'<button class="vt-b">Atrás</button>'}<button class="vt-n">${st.btn||(i===0?'Empezar':'Siguiente')}</button></div>`;
    const below=r&&r.top+r.height/2<innerHeight/2; box.style.top=r?(below?Math.min(r.bottom+16,innerHeight-box.offsetHeight-12):Math.max(12,r.top-box.offsetHeight-16))+'px':'50%';
    box.style.transform=r?'translateX(-50%)':'translate(-50%,-50%)';
    box.querySelector('.vt-n').onclick=()=>{ if(++i>=STEPS.length) end(); else show(); };
    const b=box.querySelector('.vt-b'); if(b) b.onclick=()=>{ i--; show(); };
    const x=box.querySelector('.vt-x'); if(x) x.onclick=end; }
  window.vdnTour=function(){ css(); end();
    try{ if(typeof IS_MOBILE==='function'&&IS_MOBILE()&&typeof go==='function'){ V.tab='home'; go('home'); } else if(typeof go==='function'){ V.tab='songs'; go('list'); } }catch{}
    i=0; scrim=document.createElement('div'); scrim.className='vt-scrim'; ring=document.createElement('div'); ring.className='vt-ring'; box=document.createElement('div'); box.className='vt-box';
    document.body.append(scrim,ring,box); addEventListener('resize',show); setTimeout(show,250); };
  addEventListener('load',()=>{ let seen=null; try{ seen=localStorage.getItem('vdn-tour-visto'); }catch{} if(seen) return; const t=()=>{ if(document.querySelector('[aria-label="Novedades"]')||document.querySelector('#modal-root .scrim')) return setTimeout(t,800); window.vdnTour(); }; setTimeout(t,1200); });
})();
