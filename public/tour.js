/* Recorridos guiados: "Mi iglesia" (teléfono, iglesias con Google Drive) y "Culto en vivo" (la consola de proyección).
   Cada uno sale solo la primera vez y se puede volver a ver (menú de la iglesia / botón "❓ Cómo se usa"). */
(function(){
  const SOPORTE=()=>window.VDN_SOPORTE||('https://wa.me/51981305418?text='+encodeURIComponent('Dios le bendiga, hermano. Soy ________ del Tabernáculo ________, de ________ (ciudad y país). Necesito ayuda con Voz de la Novia: ________'));
  const SOP_BTN=()=>`<br><br><a href="${SOPORTE()}" target="_blank" rel="noopener" style="display:inline-block;background:#25d366;color:#fff;font-weight:700;padding:9px 16px;border-radius:999px;text-decoration:none">Contactar a soporte</a>`;
  const vis=el=>{ if(!el) return false; const r=el.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden'; };
  const pick=s=>{ for(const q of s.split('|')){ const el=[...document.querySelectorAll(q)].find(vis); if(el) return el; } return null; };
  const ls=(k,v)=>{ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch{ return '1'; } };

  const MI=[
    {t:'¡Dios le bendiga! 🙏',d:'Bienvenido a <b>Voz de la Novia</b>. Esperamos que esta herramienta sea de mucha bendición para su iglesia y su ministerio de alabanza. Le mostramos brevemente para qué sirve cada parte.'},
    {s:'.live-tile|#live-btn',t:'📺 Culto en vivo',d:'Desde aquí se proyectan las alabanzas, la Biblia, el Mensaje y los títulos en la pantalla del templo. Para proyectar se usa el programa de <b>Windows o Mac</b> en la computadora del templo: todo lo que guarde aquí aparece allá solo.'},
    {s:'.ht-songs|#tab-songs',t:'🎵 Alabanzas',d:'Aquí están los cánticos de su iglesia. Búsquelos por nombre o por una frase de la letra, mire los acordes y cámbielos de tono con un toque. Con <b>“Nueva canción”</b> agrega una: pegue la letra con acordes y la app los acomoda.'},
    {s:'.ht-prog|#tab-programs',t:'📋 Programas',d:'Arme el orden del culto: la fecha, el servicio y las alabanzas con su tono. Lo puede descargar en PDF o mandar por WhatsApp a los músicos.'},
    {s:'.ht-bible|#tab-bible',t:'📖 Biblia Reina-Valera 1960',d:'La Biblia completa. Elija el libro y el capítulo, o escriba una cita como <b>Juan 3:16</b> o una palabra para buscarla.'},
    {s:'.ht-msg|#tab-msg',t:'🌾 Mensaje',d:'Los sermones del Mensaje. Busque por título, por fecha o por una frase que recuerde, y léalos en la pantalla.'},
    {s:'.ht-lib|#tab-lib',t:'📚 Material de Interés',d:'Libros y estudios para leer y compartir con la congregación.'},
    {s:'#auth',t:'⛪ Su iglesia',d:'Toque aquí para cambiar de iglesia, volver a ver este recorrido o salir.'},
    {t:'💬 ¿Tiene alguna duda?',d:'Estamos para ayudarle. Escríbanos por WhatsApp y con gusto le atendemos.'+SOP_BTN(),btn:'Empezar'}
  ];
  const CULTO=[
    {t:'📺 Culto en vivo',d:'Desde aquí se maneja todo lo que ve la congregación en la pantalla del templo. Le mostramos en un minuto para qué sirve cada espacio.'},
    {s:'.pjw-tabs-ic',t:'Elija qué va a proyectar',d:'<b>Alabanzas</b> · <b>Biblia</b> · <b>Mensaje</b> (los sermones) · <b>Texto</b> (pegue un texto o una cita y se divide en diapositivas) · <b>Medios</b> (PowerPoint, PDF e imágenes) · <b>Títulos</b> (nombre del predicador, anuncios y versículos en una franja abajo).'},
    {s:'.pjw-lib .pjw-q|.pjw-lib',t:'🔎 Buscar',d:'Escriba el nombre, una frase de la letra o el tono. <b>Un clic</b> muestra sus estrofas en la vista previa; <b>doble clic</b> o <b>Enter</b> la agrega a la lista de hoy.'},
    {s:'.pjw-sl',t:'👁 Vista previa',d:'Aquí ve las estrofas <b>antes</b> de que salgan. Nada aparece en el templo hasta que haga <b>clic en una estrofa</b>: esa pasa a la pantalla al instante.'},
    {s:'.pjw-live .pjw-scr|.pjw-live',t:'🔴 En pantalla · en directo',d:'Esto es exactamente lo que está viendo la congregación ahora mismo.'},
    {s:'.pjw-btns',t:'⏯ Controles',d:'<b>Siguiente / Anterior</b> cambian de estrofa (también con las flechas ← → del teclado). <b>Negro</b> (tecla B) apaga la pantalla sin cerrar nada. <b>Logo</b> (tecla F10) muestra el logo de la iglesia.'},
    {s:'.pj-side',t:'📋 Lista de hoy',d:'Las alabanzas del culto en orden. Arrástrelas para cambiar el orden y haga clic para abrirlas. Si hay un programa del día, aparece aquí solo. Abajo se guardan las <b>citas del Mensaje</b> que vaya marcando.'},
    {s:'.pj-top [data-act="proj-style"]',t:'🎨 Fondo',d:'Cambie el color, la letra, una imagen o un <b>fondo en movimiento</b> para la pantalla. Puede tener un fondo distinto para la Biblia y el Mensaje.'},
    {s:'.pj-top [data-act="obs-open"]',t:'📡 Configurar transmisión',d:'Prepara la letra para la transmisión en vivo (OBS, YouTube, Facebook): estilo, tamaño y si avanza de <b>2 en 2 líneas</b>.'},
    {s:'.pj-top [data-act="pj-test"]',t:'🧪 Modo prueba',d:'Para practicar o preparar sin que nada salga en la pantalla del templo. Tóquelo otra vez para volver a lo real.'},
    {s:'.pj-top [data-act="scr-modal"]|.pj-top [data-act="open-proj"]',t:'🖥 Pantallas',d:'<b>Abrir pantalla</b> muestra la proyección en el proyector o el televisor. En el programa de la PC, <b>Pantallas</b> deja elegir qué sale en cada una (proyector, TV o transmisión).'},
    {s:'.pj-top [data-act="pj-min"]',t:'↩ Seguir en la app',d:'Esconde este control sin apagar la proyección, para buscar algo en el resto de la app. Para volver, toque <b>Culto en vivo</b>.'},
    {t:'¡Listo! 🙏',d:'Que Dios bendiga el culto. Puede volver a ver esta guía con el botón <b>❓ Cómo se usa</b> de arriba. ¿Alguna duda? Escríbanos.'+SOP_BTN(),btn:'Empezar'}
  ];

  let steps=[], key='', i=0, box, ring, scrim;
  function css(){ if(document.getElementById('vt-css')) return; const s=document.createElement('style'); s.id='vt-css'; s.textContent=`
    .vt-scrim{position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.55)}
    .vt-ring{position:fixed;z-index:9999;border-radius:14px;box-shadow:0 0 0 4px #e9c45a,0 0 0 9999px rgba(0,0,0,.6);pointer-events:none;transition:all .25s ease}
    .vt-box{position:fixed;z-index:10000;width:min(400px,calc(100vw - 24px));background:#14110c;color:#f3ead7;border:1px solid #6b5521;border-radius:18px;padding:18px 18px 14px;box-shadow:0 18px 50px rgba(0,0,0,.6);font:15px/1.5 Figtree,system-ui,sans-serif}
    .vt-box h3{margin:0 0 6px;font-size:18px;color:#e9c45a}.vt-box p{margin:0 0 14px}.vt-box b{color:#fff}
    .vt-f{display:flex;align-items:center;gap:8px}.vt-dots{flex:1;display:flex;flex-wrap:wrap;gap:5px}.vt-dots i{width:7px;height:7px;border-radius:50%;background:#4a3d22}.vt-dots i.on{background:#e9c45a}
    .vt-box button{font:inherit;font-weight:600;border-radius:999px;padding:9px 16px;cursor:pointer;border:1px solid #6b5521;background:transparent;color:#f3ead7}
    .vt-box button.vt-n{background:#e9c45a;color:#1a1408;border-color:#e9c45a}`; document.head.appendChild(s); }
  function end(){ [box,ring,scrim].forEach(e=>e&&e.remove()); box=ring=scrim=null; removeEventListener('resize',show); if(key) ls(key,'1'); }
  function place(r){ const W=box.offsetWidth, H=box.offsetHeight, m=12;
    if(!r){ Object.assign(box.style,{left:(innerWidth-W)/2+'px',top:(innerHeight-H)/2+'px'}); return; }
    const opts=[ {x:r.left+r.width/2-W/2, y:r.bottom+16}, {x:r.left+r.width/2-W/2, y:r.top-H-16}, {x:r.right+16, y:r.top+r.height/2-H/2}, {x:r.left-W-16, y:r.top+r.height/2-H/2} ];
    const cx=x=>Math.max(m,Math.min(x,innerWidth-W-m)); opts.forEach((o,k)=>{ if(k<2) o.x=cx(o.x); });
    const fits=o=>o.x>=m&&o.y>=m&&o.x+W<=innerWidth-m&&o.y+H<=innerHeight-m;
    let o=opts.find(fits)||{x:r.left+r.width/2-W/2,y:innerHeight-H-m};
    o.x=Math.max(m,Math.min(o.x,innerWidth-W-m)); o.y=Math.max(m,Math.min(o.y,innerHeight-H-m));
    Object.assign(box.style,{left:o.x+'px',top:o.y+'px'}); }
  function show(){ if(!box) return; const st=steps[i]; const el=st.s?pick(st.s):null;
    if(el&&el.scrollIntoView) el.scrollIntoView({block:'nearest',behavior:'instant'});
    const r=el&&el.getBoundingClientRect();
    if(r){ scrim.style.display='none'; ring.style.display='block'; Object.assign(ring.style,{left:r.left-6+'px',top:r.top-6+'px',width:r.width+12+'px',height:r.height+12+'px'}); }
    else { ring.style.display='none'; scrim.style.display='block'; }
    box.innerHTML=`<h3>${st.t}</h3><p>${st.d}</p><div class="vt-f"><div class="vt-dots">${steps.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>
      ${i===0?'<button class="vt-x">Saltar</button>':'<button class="vt-b">Atrás</button>'}<button class="vt-n">${st.btn||(i===0?'Empezar':'Siguiente')}</button></div>`;
    place(r);
    box.querySelector('.vt-n').onclick=()=>{ if(++i>=steps.length) end(); else show(); };
    const b=box.querySelector('.vt-b'); if(b) b.onclick=()=>{ i--; show(); };
    const x=box.querySelector('.vt-x'); if(x) x.onclick=end; }
  function run(list,k){ css(); end(); steps=list; key=k; i=0;
    scrim=document.createElement('div'); scrim.className='vt-scrim'; ring=document.createElement('div'); ring.className='vt-ring'; box=document.createElement('div'); box.className='vt-box';
    document.body.append(scrim,ring,box); addEventListener('resize',show); setTimeout(show,250); }

  /* Mi iglesia */
  window.vdnTour=function(){ try{ if(typeof IS_MOBILE==='function'&&IS_MOBILE()&&typeof go==='function'){ V.tab='home'; go('home'); } else if(typeof go==='function'){ V.tab='songs'; go('list'); } }catch{} run(MI,'vdn-tour-visto'); };
  /* Culto en vivo: pasa a Alabanzas para que se vean todos los espacios */
  window.vdnTourCulto=function(){ const t=document.querySelector('.pj [data-act="pj-tab"][data-t="songs"]'); if(t&&t.getAttribute('aria-pressed')!=='true') t.click(); setTimeout(()=>run(CULTO,'vdn-tour-culto'),300); };
  document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-act="pj-tour"]'); if(!b) return; e.preventDefault(); e.stopImmediatePropagation(); window.vdnTourCulto(); },true);

  const busy=()=>document.querySelector('[aria-label="Novedades"]')||document.querySelector('#modal-root .scrim')||box;
  addEventListener('load',()=>{
    if(window.VDN_DRIVE&&!ls('vdn-tour-visto')){ const t=()=>{ if(busy()) return setTimeout(t,800); window.vdnTour(); }; setTimeout(t,1200); }
    /* La primera vez que se abre Culto en vivo (no en el teléfono: allí no se proyecta) */
    if(window.VDN_DRIVE) return;
    const mo=new MutationObserver(()=>{ if(ls('vdn-tour-culto')){ mo.disconnect(); return; } const pj=document.querySelector('.pj.pjw'); if(pj&&!busy()&&innerWidth>=900){ mo.disconnect(); setTimeout(()=>{ if(document.querySelector('.pj.pjw')&&!ls('vdn-tour-culto')) window.vdnTourCulto(); },900); } });
    const pr=document.getElementById('proj-root'); if(pr) mo.observe(pr,{childList:true});
  });
})();
