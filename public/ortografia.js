/* Voz de la Novia — corrector de tildes y ortografía para letras de alabanza (español).
   El corrector del navegador no ve errores como «cantare» (cantaré), «el vive» (Él vive) o «no esta» (no está),
   porque esas palabras existen sin tilde. Aquí se revisan con el contexto de la frase. Los acordes no se tocan. */
(function(){
  const L='A-Za-zÁÉÍÓÚÜÑáéíóúüñ';
  const WRE=new RegExp('['+L+']+','g');
  const low=s=>s.toLowerCase(); const strip=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  /* Respeta cómo estaba escrita la palabra: TODO EN MAYÚSCULAS sigue en mayúsculas, Inicial sigue con inicial */
  const isUp=c=>c!==c.toLowerCase()&&c===c.toUpperCase();
  function keepCase(to,from,ls){ if(from.length>1&&from===from.toUpperCase()&&from!==from.toLowerCase()) return to.toUpperCase();
    if(isUp(from[0])||ls) return to[0].toUpperCase()+to.slice(1); return to; }
  const cap=(s,like)=>like&&like[0]===like[0].toUpperCase()&&like[0]!==like[0].toLowerCase()?s[0].toUpperCase()+s.slice(1):s;

  /* Palabras que siempre llevan tilde (o mayúscula) */
  const ALWAYS={aqui:'aquí',alli:'allí',ahi:'ahí',asi:'así',jamas:'jamás',ademas:'además',tambien:'también',despues:'después',atras:'atrás',detras:'detrás',
    quizas:'quizás',alla:'allá',aca:'acá',demas:'demás',jesus:'Jesús',jesús:'Jesús',jehova:'Jehová',jehová:'Jehová',cristo:'Cristo',dios:'Dios',señor:'Señor',senor:'Señor',
    espiritu:'espíritu',corazon:'corazón',perdon:'perdón',razon:'razón',cantico:'cántico',canticos:'cánticos',musica:'música',eden:'Edén',jerusalen:'Jerusalén',
    belen:'Belén',sion:'Sion',angel:'ángel',angeles:'ángeles',santisimo:'santísimo',unico:'único',unica:'única',dia:'día',dias:'días',todavia:'todavía',
    alegria:'alegría',melodia:'melodía',maria:'María',sabiduria:'sabiduría',mio:'mío',mia:'mía',mios:'míos',mias:'mías',pais:'país',oir:'oír',oido:'oído',
    reir:'reír',raiz:'raíz',facil:'fácil',dificil:'difícil',debil:'débil',tenia:'tenía',vivia:'vivía',podia:'podía',queria:'quería',habia:'había',decia:'decía',
    venia:'venía',sentia:'sentía',creia:'creía',moria:'moría',servia:'servía',seguia:'seguía',pedia:'pedía',oia:'oía',caia:'caía',reia:'reía',
    murio:'murió',vencio:'venció',nacio:'nació',sufrio:'sufrió',subio:'subió',descendio:'descendió',vivio:'vivió',abrio:'abrió',cubrio:'cubrió',
    rompio:'rompió',prometio:'prometió',escogio:'escogió',eligio:'eligió',sirvio:'sirvió',cumplio:'cumplió',ofrecio:'ofreció',padecio:'padeció',
    resucito:'resucitó',crucificado:'crucificado',biblia:'Biblia',espiritusanto:'Espíritu Santo',aleluya:'aleluya',hosanna:'hosanna',mesias:'Mesías',
    ultimo:'último',ultima:'última',proposito:'propósito',victoria:'victoria',poder:'poder',gloria:'gloria',principe:'príncipe',lampara:'lámpara',
    pajaro:'pájaro',arbol:'árbol',lagrimas:'lágrimas',lagrima:'lágrima',debil:'débil',exito:'éxito',numero:'número',sabado:'sábado',domingo:'domingo',
    salmo:'salmo',espiritual:'espiritual',limpiame:'límpiame',lavame:'lávame',llename:'lléname',tomame:'tómame',usame:'úsame',guiame:'guíame',
    abrazame:'abrázame',perdoname:'perdóname',sostenme:'sostenme',levantame:'levántame',enseñame:'enséñame',ensename:'enséñame',mirame:'mírame',
    escuchame:'escúchame',renuevame:'renuévame',transformame:'transfórmame',cambiame:'cámbiame',restaurame:'restáurame',saname:'sáname',
    dame:'dame',amen:'amén',hijo:'hijo',ademas2:''};
  /* Dudosas: se sugieren, no se cambian solas */
  const MAYBE={amo:['amó','«amó» si es «Él amó» (pasado)'],salvo:['salvó','«salvó» si es pasado'],lavo:['lavó','«lavó» si es pasado'],perdono:['perdonó','«perdonó» si es pasado'],
    sano:['sanó','«sanó» si es pasado'],libero:['liberó','«liberó» si es pasado'],entrego:['entregó','«entregó» si es pasado'],levanto:['levantó','«levantó» si es pasado'],
    creo:['creó','«creó» si habla de la creación'],llamo:['llamó','«llamó» si es pasado'],triunfo:['triunfó','«triunfó» si es un verbo'],cambio:['cambió','«cambió» si es un verbo'],
    rio:['río','«río» si es el río'],hacia:['hacía','«hacía» si es el verbo hacer'],sabia:['sabía','«sabía» si es el verbo saber'],solo:null};
  const DEM=new Set(['éste','ésta','éstos','éstas','ése','ésa','ésos','ésas','aquél','aquélla','aquéllos','aquéllas']);
  const PREP=new Set(['a','de','con','para','por','sin','en','sobre','hacia','ante','tras','entre','según','contra','hasta','desde']);
  const EL_NEXT=new Set(['es','era','fue','será','sera','vive','viene','vino','vendrá','vendra','está','esta','estará','me','te','nos','os','lo','la','le','les','se','ha','han','hizo','dio','dijo',
    'murió','murio','resucitó','resucito','reina','salva','sana','ama','no','sí','si','puede','quiere','sabe','conoce','pagó','pago','llevó','llevo','cargó','cargo','venció','vencio','tiene',
    'hace','da','dice','mismo','solo','también','tambien','sabe','guía','guia','cuida','oye','escucha','va','irá','ira','pelea','lucha','abrió','abrio','prometió','prometio','volverá','volvera','cumple','cumplirá','sea','viva','reine','venga','guarde','bendiga','dará','dara','hará','hara','dirá','dira','sabrá','sabra','cuidará','cuidara','te','vivirá','vivira']);
  const ESTA_NEXT=new Set(['aquí','aqui','allí','alli','ahí','ahi','acá','aca','en','conmigo','contigo','con','cerca','lejos','presente','vivo','viva','escrito','escrita','sentado','sentada',
    'listo','lista','lleno','llena','de','por','para','junto','dentro','sobre','bien','mal','aquí','obrando','hablando','llamando','viniendo','aqui','tocando','esperando','mirando','reinando','preparando']);
  const TU_NEXT=new Set(['eres','estás','estas','vives','sabes','reinas','mereces','haces','das','conoces','amas','fuiste','serás','seras','estarás','estaras','has','vas','me','nos','sí','si',
    'solo','sólo','mismo','también','tambien','tienes','puedes','quieres','vienes','sostienes','guías','guias','oyes','escuchas','cuidas','llenas','sanas','salvas','perdonas','levantas','sigues','no','que']);
  /* Verbos frecuentes en alabanzas: el futuro «cantare» casi siempre es «cantaré» */
  const INF='cantar alabar adorar exaltar glorificar magnificar bendecir servir seguir vivir ir ser estar dar ver amar confiar esperar buscar levantar proclamar anunciar declarar honrar gozar reinar volver morir subir entrar llegar caminar andar correr danzar gritar clamar orar llorar reír reir celebrar recordar olvidar dejar cambiar oír oir creer entregar rendir postrar negar temer caer vencer triunfar regresar volar llevar mirar contemplar sentir conocer abrir cerrar tocar escuchar alzar elevar aclamar testificar predicar hablar contar mostrar guardar obedecer perdonar sanar salvar llenar habitar morar descansar despertar resucitar renacer crecer permanecer reposar velar velar luchar pelear marchar cruzar pasar quedar estar encontrar hallar soñar sonar callar'.split(' ');
  const STEM=new Set(INF.map(v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'')));
  const IRREG=['vendr','tendr','podr','har','dir','saldr','sabr','querr','pondr','habr','valdr'];
  function future(w){ const lw=low(w).normalize('NFD').replace(/[\u0300-\u036f]/g,''); if(/[áéíóú]/.test(low(w))) return null;
    for(const [end,acc,sure] of [['e','é',true],['as','ás',false],['an','án',false],['a','á',false]]){
      if(!lw.endsWith(end)) continue; const base=lw.slice(0,-end.length);
      if(STEM.has(base)||IRREG.includes(base)) return {to:low(w).slice(0,-end.length)+acc,sure}; }
    return null; }

  /* Revisa el texto (sin acordes). openEnd: el final del texto no es fin de línea (se está escribiendo) */
  function check(text,openEnd){
    const out=[]; const words=[]; let m; WRE.lastIndex=0;
    while((m=WRE.exec(text))) words.push({w:m[0],s:m.index,e:m.index+m[0].length});
    const lineStart=i=>{ let k=i-1; while(k>=0&&/[ \t¡¿"«(]/.test(text[k])) k--; return k<0||text[k]==='\n'; };
    const endAfter=(e,isLast)=>{ let k=e; while(k<text.length&&(text[k]===' '||text[k]==='\t')) k++; if(k>=text.length) return !(openEnd&&isLast); return /[\n.,;:!?¡¿)»"]/.test(text[k]); };
    const isHeader=i=>{ let k=i; while(k>0&&text[k-1]!=='\n') k--; return text[k]==='#'; };
    const add=(x,to,sure,why)=>{ if(to===x.w) return; out.push({start:x.s,end:x.e,from:x.w,to,sure,why}); };
    words.forEach((x,i)=>{
      if(isHeader(x.s)) return;
      const w=x.w, lw=low(w), prev=words[i-1], next=words[i+1], nl=next&&!/\n/.test(text.slice(x.e,next.s))?low(next.w):null;
      const pl=prev&&!/\n/.test(text.slice(prev.e,x.s))?low(prev.w):null, isLast=i===words.length-1;
      const atEnd=endAfter(x.e,isLast);
      const ls=lineStart(x.s);
      let to=null, sure=true, why='';
      if(DEM.has(lw)){ to=strip(lw); why='«esta, este, ese…» ya no llevan tilde (norma RAE)'; }
      else if(lw==='sólo'){ to='solo'; sure=false; why='«solo» ya no lleva tilde (norma RAE); se deja solo si hay duda'; }
      else if(ALWAYS[lw]&&ALWAYS[lw]!==w){ to=ALWAYS[lw]; why=strip(low(to))===strip(lw)&&low(to)===lw?'con mayúscula':'lleva tilde'; }
      else if(/(?:c|s)ion$/.test(lw)&&lw.length>4&&lw!=='sion'){ to=lw.replace(/ion$/,'ión'); why='lleva tilde (-ción / -sión)'; }
      else if(lw==='el'&&(atEnd||(nl&&EL_NEXT.has(nl))||(pl&&PREP.has(pl)&&(atEnd||!nl)))){ to='él'; why='«él» (persona) lleva tilde; «el» sin tilde es artículo'; }
      else if(lw==='esta'&&(atEnd||(nl&&ESTA_NEXT.has(nl))||pl==='no'||pl==='ya'||pl==='que'&&nl&&ESTA_NEXT.has(nl))){ to='está'; why='«está» (verbo estar) lleva tilde'; }
      else if(lw==='estas'&&(atEnd||(nl&&ESTA_NEXT.has(nl))||pl==='tú'||pl==='tu'||pl==='no')){ to='estás'; why='«estás» (verbo estar) lleva tilde'; }
      else if(lw==='tu'&&(atEnd||(nl&&TU_NEXT.has(nl))||(pl&&PREP.has(pl)&&atEnd)||pl==='y'&&(atEnd||(nl&&TU_NEXT.has(nl))))){ to='tú'; why='«tú» (persona) lleva tilde; «tu» sin tilde es «tu casa»'; }
      else if(lw==='mi'&&pl&&PREP.has(pl)&&(atEnd||nl==='me'||nl==='mismo'||nl==='también'||nl==='y')){ to='mí'; why='«mí» después de «a, para, por…» lleva tilde'; }
      else if(lw==='se'&&(nl==='que'&&(ls||['si','sí','ya','bien','no','pero','mas','y','hoy','bien','porque'].includes(pl))||pl==='yo'||pl==='ya'&&nl==='que'||pl==='bien'&&nl==='que'||(pl==='no'&&atEnd)||(pl==='lo'&&atEnd))){ to='sé'; why='«sé» (verbo saber) lleva tilde'; }
      else if(lw==='si'&&(atEnd&&pl!=='como')||lw==='si'&&nl==='señor'){ to='sí'; why='«sí» (afirmación) lleva tilde'; }
      else if(lw==='mas'&&(atEnd||['que','de','allá','alla','alto','grande','fuerte','y','cerca','dulce','bello','hermoso','santo','puro','precioso','bendito'].includes(nl)||['y','nada','mucho','cada','aún','aun','día','dia','cada','siempre'].includes(pl))){ to='más'; why='«más» (cantidad) lleva tilde'; }
      else if(lw==='aun'&&(atEnd||['más','mas','no','hay','estás','estas','vive','espera','sigue'].includes(nl))){ to='aún'; why='«aún» (todavía) lleva tilde'; }
      else if(['que','como','donde','quien','cuando','cuanto','cual'].includes(lw)&&(text[x.s-1]==='¿'||text[x.s-1]==='¡'||(pl==='sé'||pl==='se')&&pl!=null&&prev&&low(words[i-2]?.w||'')==='no')){ to={que:'qué',como:'cómo',donde:'dónde',quien:'quién',cuando:'cuándo',cuanto:'cuánto',cual:'cuál'}[lw]; why='en preguntas y exclamaciones lleva tilde'; }
      else { const f=future(w); if(f){ to=f.to; sure=f.sure; why=f.sure?'futuro: «yo cantaré» lleva tilde':'si es futuro («él cantará») lleva tilde'; }
        else if(MAYBE[lw]&&!(pl==='yo'||pl==='te'&&/o$/.test(lw)&&lw!=='creo')){ to=MAYBE[lw][0]; sure=false; why=MAYBE[lw][1]; } }
      if(to){ to=keepCase(to,w,ls); if(to===w) return; add(x,to,sure,why); return; }
      /* Primera letra de cada línea en mayúscula */
      if(ls&&/^[a-záéíóúñ]/.test(w)) add(x,w[0].toUpperCase()+w.slice(1),true,'inicio de línea con mayúscula');
    });
    return out;
  }

  /* Aplica cambios al texto CON acordes: los acordes se quedan en su sílaba */
  function applyToBody(body,fixes){
    if(!fixes.length) return body;
    const sp=window.lyricSplit(body); let plain=sp.plain; const chords=sp.chords.map(c=>({...c}));
    fixes.slice().sort((a,b)=>b.start-a.start).forEach(f=>{
      const d=f.to.length-(f.end-f.start); plain=plain.slice(0,f.start)+f.to+plain.slice(f.end);
      chords.forEach(c=>{ if(c.o>=f.end) c.o+=d; else if(c.o>f.start) c.o=Math.min(c.o,f.start+f.to.length); });
    });
    let out='', i=0; chords.sort((a,b)=>a.o-b.o).forEach(c=>{ out+=plain.slice(i,c.o)+'['+c.c+']'; i=c.o; }); return out+plain.slice(i);
  }

  /* ---------- En el editor ---------- */
  const AUTO_KEY='vdn-orto-auto';
  const autoOn=()=>{ try{ return localStorage.getItem(AUTO_KEY)!=='0'; }catch{ return true; } };
  const recent=[];
  /* ¿Dónde se está escribiendo? En el editor de canciones o en «Editar» de Culto en vivo */
  function ctxE(){ const pj=document.getElementById('pje-txt'); if(pj) return {body:pj, plain:document.getElementById('pje-plain'), box:document.getElementById('pje-orto-box')};
    const t=typeof edTA==='function'?edTA():null; return t?{body:t, plain:document.getElementById('e-plain'), box:document.getElementById('orto-box')}:null; }
  const curTA=()=>{ const c=ctxE(); if(!c) return null; if(c.plain&&!c.plain.hidden) return {ta:c.plain,plain:true}; return {ta:c.body,plain:false}; };
  function sync(from){ /* Mantiene juntas la letra sola y la versión con acordes, y la vista previa */
    const c=ctxE(); if(!c) return; const pl=c.plain, ta=c.body;
    if(from==='plain'){ pl.dispatchEvent(new Event('input')); } else { if(pl&&!pl.hidden) pl.value=window.lyricSplit(ta.value).plain; ta.dispatchEvent(new Event('input')); }
    if(window.V&&V.placer&&window.plRender) plRender(); }
  /* Corrección automática al terminar cada palabra */
  document.addEventListener('input',e=>{
    const ta=e.target; if(!ta||!['e-plain','e-body','e-pro','pje-plain','pje-txt'].includes(ta.id)||!e.inputType||!autoOn()) return;
    const ch=e.inputType==='insertLineBreak'||e.inputType==='insertParagraph'?'\n':(e.data||'');
    if(!/^[ \n.,;:!?)»]$/.test(ch.slice(-1))) return;
    const isPlain=ta.id==='e-plain'||ta.id==='pje-plain'; const cur=ta.selectionStart; if(cur!==ta.selectionEnd) return;
    let plain, pc;
    if(isPlain){ plain=ta.value; pc=cur; }
    else { const before=ta.value.slice(0,cur); if(/\[[^\]]*$/.test(before)) return; plain=window.lyricSplit(ta.value).plain; pc=window.lyricSplit(before).plain.length; }
    let ls=plain.lastIndexOf('\n',pc-2); ls=plain.lastIndexOf('\n',ls-1)+1; if(ls<0) ls=0;
    const sub=plain.slice(ls,pc); const all=check(sub,true);
    const ws=[...sub.matchAll(WRE)]; const from=ws.length>=3?ws[ws.length-3].index:0;
    const fx=all.filter(f=>f.sure&&f.start>=from).map(f=>({...f,start:f.start+ls,end:f.end+ls}))
      .filter(f=>!recent.some(r=>r.at===f.start&&r.from===f.to&&r.to===f.from&&Date.now()-r.t<60000));
    if(!fx.length) return;
    const shift=fx.filter(f=>f.end<=pc).reduce((a,f)=>a+f.to.length-(f.end-f.start),0);
    fx.forEach(f=>recent.push({at:f.start,from:f.from,to:f.to,t:Date.now()})); if(recent.length>40) recent.splice(0,recent.length-40);
    if(isPlain){ let v=ta.value; fx.slice().sort((a,b)=>b.start-a.start).forEach(f=>{ v=v.slice(0,f.start)+f.to+v.slice(f.end); }); ta.value=v; ta.setSelectionRange(pc+shift,pc+shift); sync('plain'); }
    else { const nb=applyToBody(ta.value,fx); ta.value=nb; const target=pc+shift; let k=0,n=0; while(k<nb.length&&n<target){ if(nb[k]==='['){ const j=nb.indexOf(']',k); if(j>0){ k=j+1; continue; } } k++; n++; } ta.setSelectionRange(k,k); sync('body'); }
    flash(fx.map(f=>`${f.from} → ${f.to}`).join(' · '));
  });
  /* El título también se corrige solo: al terminar cada palabra y, al salir del cuadro, el título completo */
  function fixTitle(ta,whole){ const v=ta.value, cur=ta.selectionStart; const ws=[...v.matchAll(WRE)]; const from=whole?0:(ws.length>=3?ws[ws.length-3].index:0);
    const fx=check(v,true).filter(f=>f.sure&&f.start>=from&&(whole||f.end<=cur)).filter(f=>!recent.some(r=>r.at===f.start&&r.from===f.to&&r.to===f.from&&Date.now()-r.t<60000)); if(!fx.length) return;
    fx.forEach(f=>recent.push({at:f.start,from:f.from,to:f.to,t:Date.now()}));
    let nv=v; fx.slice().sort((x,y)=>y.start-x.start).forEach(f=>{ nv=nv.slice(0,f.start)+f.to+nv.slice(f.end); }); const shift=fx.filter(f=>f.end<=cur).reduce((n,f)=>n+f.to.length-(f.end-f.start),0);
    ta.value=nv; if(document.activeElement===ta) ta.setSelectionRange(cur+shift,cur+shift); ta.dispatchEvent(new Event('input',{bubbles:true})); flash(fx.map(f=>`${f.from} → ${f.to}`).join(' · ')); }
  document.addEventListener('input',e=>{ const ta=e.target; if(!ta||!['e-title','pje-title'].includes(ta.id)||!e.inputType||!autoOn()) return; if(!/^[ .,;:!?)»]$/.test((e.data||'').slice(-1))) return; fixTitle(ta,false); });
  document.addEventListener('change',e=>{ const ta=e.target; if(ta&&['e-title','pje-title'].includes(ta.id)&&autoOn()) fixTitle(ta,true); });
  function flash(t){ let d=document.getElementById('orto-flash'); if(!d){ d=document.createElement('div'); d.id='orto-flash'; d.className='orto-flash'; document.body.appendChild(d); }
    d.textContent='✓ Corregido: '+t; d.classList.add('on'); clearTimeout(d._t); d._t=setTimeout(()=>d.classList.remove('on'),2200); }
  /* Revisar toda la letra */
  let ign=new Set();
  function review(){ const E=ctxE(); const box=E&&E.box; const c=curTA(); if(!box||!c) return;
    const body=E.body.value; const plain=window.lyricSplit(body).plain;
    const fx=check(plain,false).filter(f=>!ign.has(f.start+':'+f.from)); box.hidden=false;
    if(!fx.length){ box.innerHTML='<div class="orto-ok">✓ No se encontraron errores de tildes. <button type="button" class="btn sm ghost" data-orto="close">Cerrar</button></div>'; return; }
    const ctx=f=>{ const a=plain.lastIndexOf('\n',f.start-1)+1; let b=plain.indexOf('\n',f.end); if(b<0) b=plain.length; const line=plain.slice(a,b);
      return esc(line.slice(Math.max(0,f.start-a-30),f.start-a))+'<mark>'+esc(f.from)+'</mark>'+esc(line.slice(f.end-a,f.end-a+30)); };
    const nSure=fx.filter(f=>f.sure).length;
    box.innerHTML=`<div class="orto-h"><b>🔍 ${fx.length} ${fx.length===1?'posible error':'posibles errores'}</b><span class="sp"></span>${nSure?`<button type="button" class="btn sm pri" data-orto="all">Corregir ${nSure===fx.length?'todo':'los seguros'} (${nSure})</button>`:''}<button type="button" class="btn sm ghost" data-orto="close">Cerrar</button></div>
      <div class="orto-list">${fx.map((f,i)=>`<div class="orto-it${f.sure?'':' maybe'}"><div class="orto-t"><span class="orto-from">${esc(f.from)}</span> → <b class="orto-to">${esc(f.to)}</b>${f.sure?'':' <small class="orto-q">¿revisar?</small>'}<small class="orto-why">${esc(f.why)}</small><div class="orto-ctx">…${ctx(f)}…</div></div>
        <div class="orto-b"><button type="button" class="btn sm pri" data-orto="fix" data-i="${i}">Corregir</button><button type="button" class="btn sm ghost" data-orto="ign" data-i="${i}">Dejar así</button></div></div>`).join('')}</div>`;
    box._fx=fx; }
  function applyFixes(fx){ const ta=ctxE().body; ta.value=applyToBody(ta.value,fx); sync('body'); }
  document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-orto]'); if(!b) return; const a=b.dataset.orto, E=ctxE(), box=E&&E.box;
    if(a==='review') review();
    else if(a==='close'){ if(box){ box.hidden=true; box.innerHTML=''; } }
    else if(a==='auto'){ const on=!autoOn(); try{ localStorage.setItem(AUTO_KEY,on?'1':'0'); }catch{} b.setAttribute('aria-pressed',on); b.querySelector('b').textContent=on?'Sí':'No'; toast(on?'Corrección automática activada: se corrige al terminar cada palabra.':'Corrección automática desactivada.'); }
    else if(a==='fix'){ applyFixes([box._fx[+b.dataset.i]]); review(); }
    else if(a==='ign'){ const f=box._fx[+b.dataset.i]; ign.add(f.start+':'+f.from); review(); }
    else if(a==='all'){ const fx=box._fx.filter(f=>f.sure); applyFixes(fx); toast('Se corrigieron '+fx.length+' palabras.'); review(); }
  });
  /* ✨ Revisar con IA (Gemini, en la nube): encuentra también errores que las reglas no ven */
  let iaList=null;
  const reEsc=t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  function iaLocate(plain,list){ const lines=plain.split('\n'), off=[]; let o=0; lines.forEach(l=>{ off.push(o); o+=l.length+1; }); const out=[];
    for(const it of list){ const n=(it.line|0)-1; const order=[n,...lines.map((_,i)=>i).filter(i=>i!==n)];
      for(const k of order){ if(k<0||k>=lines.length) continue; const m=new RegExp('(^|[^'+L+'])('+reEsc(it.from)+')(?=$|[^'+L+'])').exec(lines[k]); if(m){ const st=off[k]+m.index+m[1].length; out.push({start:st,end:st+it.from.length,from:it.from,to:it.to,why:it.why||'sugerencia de la IA',sure:true,it}); break; } } }
    return out; }
  function iaShow(){ const E=ctxE(); const box=E&&E.box; if(!box||!iaList) return; const plain=window.lyricSplit(E.body.value).plain; const fx=iaLocate(plain,iaList); box.hidden=false; box._ia=true;
    if(!fx.length){ box.innerHTML='<div class="orto-ok">✨ La IA no encontró más errores. <button type="button" class="btn sm ghost" data-orto="close">Cerrar</button></div>'; box._fx=[]; return; }
    const ctx=f=>{ const a=plain.lastIndexOf('\n',f.start-1)+1; let b=plain.indexOf('\n',f.end); if(b<0) b=plain.length; const line=plain.slice(a,b); return esc(line.slice(Math.max(0,f.start-a-30),f.start-a))+'<mark>'+esc(f.from)+'</mark>'+esc(line.slice(f.end-a,f.end-a+30)); };
    box.innerHTML=`<div class="orto-h"><b>✨ La IA sugiere ${fx.length} ${fx.length===1?'corrección':'correcciones'}</b><span class="sp"></span><button type="button" class="btn sm pri" data-orto="all">Corregir todo (${fx.length})</button><button type="button" class="btn sm ghost" data-orto="close">Cerrar</button></div>
      <div class="orto-list">${fx.map((f,i)=>`<div class="orto-it"><div class="orto-t"><span class="orto-from">${esc(f.from)}</span> → <b class="orto-to">${esc(f.to)}</b><small class="orto-why">${esc(f.why)}</small><div class="orto-ctx">…${ctx(f)}…</div></div>
        <div class="orto-b"><button type="button" class="btn sm pri" data-orto="fix" data-i="${i}">Corregir</button><button type="button" class="btn sm ghost" data-orto="ign" data-i="${i}">Dejar así</button></div></div>`).join('')}</div>`;
    box._fx=fx; }
  async function iaReview(btn){ const E=ctxE(); const box=E&&E.box; if(!box) return; const plain=window.lyricSplit(E.body.value).plain; if(!plain.trim()){ toast('No hay letra para revisar.'); return; }
    const old=btn.innerHTML; btn.disabled=true; btn.innerHTML='✨ Revisando…'; box.hidden=false; box._ia=true; box.innerHTML='<div class="orto-ok">✨ La IA está leyendo la letra… (unos segundos)</div>';
    try{ let t=null; try{ t=JSON.parse(localStorage.getItem('vdn-token')||'null'); }catch{}
      const r=await fetch('/api/ortografia-ia',{method:'POST',headers:{'content-type':'application/json',...(t?{authorization:'Bearer '+t}:{})},body:JSON.stringify({text:plain.slice(0,8000)})});
      const d=await r.json().catch(()=>({})); if(!r.ok||!Array.isArray(d.fixes)){ const m={sin_internet:'Se necesita internet para revisar con IA.',limite:'Se alcanzó el límite de revisiones por ahora. Intenta en un rato.',ocupado:'La IA está ocupada. Intenta de nuevo en un minuto.'}[d.error]||'No se pudo revisar con IA ahora.'; box.innerHTML=`<div class="orto-ok">⚠ ${esc(m)} <button type="button" class="btn sm ghost" data-orto="close">Cerrar</button></div>`; return; }
      iaList=d.fixes; iaShow(); }
    catch{ box.innerHTML='<div class="orto-ok">⚠ Se necesita internet para revisar con IA. <button type="button" class="btn sm ghost" data-orto="close">Cerrar</button></div>'; }
    finally{ btn.disabled=false; btn.innerHTML=old; } }
  document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-orto]'); if(!b) return; const a=b.dataset.orto, E=ctxE(), box=E&&E.box;
    if(a==='ia'){ e.stopImmediatePropagation(); iaReview(b); return; }
    if(!box||!box._ia) return; e.stopImmediatePropagation();
    if(a==='close'){ iaList=null; box._ia=false; box.hidden=true; box.innerHTML=''; }
    else if(a==='fix'){ const f=box._fx[+b.dataset.i]; applyFixes([f]); iaList=iaList.filter(x=>x!==f.it); iaShow(); }
    else if(a==='ign'){ const f=box._fx[+b.dataset.i]; iaList=iaList.filter(x=>x!==f.it); iaShow(); }
    else if(a==='all'){ const fx=box._fx; applyFixes(fx); toast('Se corrigieron '+fx.length+' palabras.'); iaList=[]; iaShow(); }
    else if(a==='review'){ iaList=null; box._ia=false; review(); }
  },true);
  window.Orto={check,applyToBody,autoOn,review};
})();
