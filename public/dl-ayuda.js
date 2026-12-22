/* Voz de la Novia — al descargar el programa de Windows: pasos para que el antivirus no lo bloquee */
(function(){
  const WA='https://wa.me/51981305418?text='+encodeURIComponent('Dios le bendiga, hermano. Soy ________ del Tabernáculo ________, de ________ (ciudad y país). Necesito ayuda para instalar Voz de la Novia en Windows.');
  function css(){ if(document.getElementById('dla-css')) return; const s=document.createElement('style'); s.id='dla-css'; s.textContent=`
    .dla-bg{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.65);display:grid;place-items:center;padding:14px;overflow:auto}
    .dla{width:min(600px,100%);max-height:calc(100vh - 28px);overflow:auto;background:#14110c;color:#f3ead7;border:1px solid #6b5521;border-radius:18px;padding:22px 22px 18px;font:15px/1.55 system-ui,Segoe UI,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.6)}
    .dla h2{margin:0 0 6px;color:#e9c45a;font:700 21px Georgia,serif}.dla .why{margin:0 0 14px;color:#cfc4ad;font-size:14px}
    .dla ol{margin:0;padding:0;list-style:none;counter-reset:s}.dla li{counter-increment:s;position:relative;padding:10px 0 10px 42px;border-top:1px solid #2e261a}
    .dla li::before{content:counter(s);position:absolute;left:0;top:10px;width:28px;height:28px;border-radius:50%;background:#e9c45a;color:#1a1408;font-weight:800;display:grid;place-items:center}
    .dla li.warn::before{content:"!";background:#e0453a;color:#fff}.dla b{color:#fff}.dla kbd{background:#2b2418;border:1px solid #6b5521;border-radius:6px;padding:1px 7px;font:600 13px system-ui;color:#ffe6a3;white-space:nowrap}
    .dla small{display:block;color:#a89f8c;font-size:12.5px;margin-top:3px}.dla .ok{margin-top:12px;padding:10px 12px;border-radius:12px;background:#1f2a1f;color:#bff0cf;font-size:13.5px}
    .dla .bt{display:flex;gap:10px;margin-top:16px;flex-wrap:wrap}.dla .bt a,.dla .bt button{flex:1;min-width:180px;text-align:center;padding:12px 16px;border-radius:999px;font:700 15px system-ui;cursor:pointer;text-decoration:none}
    .dla .go{background:#e9c45a;color:#1a1408;border:0}.dla .dla-wa{background:#25d366;color:#fff;border:0}`; document.head.appendChild(s); }
  function show(port){ css(); const old=document.querySelector('.dla-bg'); if(old) old.remove();
    const f=port?'el archivo descargado (versión portátil)':'<b>VozDeLaNovia-Setup.exe</b>';
    const d=document.createElement('div'); d.className='dla-bg'; d.innerHTML=`<div class="dla" role="dialog" aria-label="Cómo instalar en Windows">
      <h2>⬇️ Tu descarga comenzó · cómo instalar</h2>
      <p class="why">Voz de la Novia es un programa nuevo y todavía no tiene la firma digital de Microsoft. Por eso <b>Windows o el antivirus pueden bloquearlo por precaución</b>, aunque es seguro. Para instalarlo sin problemas:</p>
      <ol>
        <li><b>Apaga un momento la protección del antivirus.</b> Toca Inicio, escribe <kbd>Seguridad de Windows</kbd> y ábrelo → <kbd>Protección antivirus y contra amenazas</kbd> → en «Configuración», <kbd>Administrar la configuración</kbd> → apaga <kbd>Protección en tiempo real</kbd> y acepta.
          <small>¿Usas otro antivirus (Avast, AVG, Norton, McAfee, ESET, Kaspersky…)? Clic derecho en su ícono junto al reloj → desactivar por 10 minutos.</small></li>
        <li><b>Abre ${f}</b> desde tus Descargas. Si aparece <kbd>Windows protegió su PC</kbd>, toca <kbd>Más información</kbd> → <kbd>Ejecutar de todas formas</kbd>.</li>
        <li><b>Instala:</b> <kbd>Siguiente</kbd> → <kbd>Instalar</kbd> → <kbd>Finalizar</kbd>. Abre <b>Voz de la Novia</b> y crea tu iglesia (nombre, ciudad y país, tu usuario y contraseña).</li>
        <li class="warn"><b>Vuelve a encender la protección</b> en el mismo lugar: <kbd>Protección en tiempo real</kbd> → encendida. Es importante para cuidar tu computadora.</li>
        <li><b>Si luego el programa no abre</b> o dice «Acceso denegado»: Seguridad de Windows → <kbd>Protección antivirus y contra amenazas</kbd> → <kbd>Historial de protección</kbd> → busca <b>vdn-server</b> → <kbd>Acciones</kbd> → <kbd>Permitir en el dispositivo</kbd> (o <kbd>Restaurar</kbd>).</li>
      </ol>
      <p class="ok">✔ Esto se hace solo al instalar. Las actualizaciones guardan tu iglesia, alabanzas y programas.</p>
      <div class="bt"><button type="button" class="go" data-dla="x">Entendido</button><a class="dla-wa" href="${WA}" target="_blank" rel="noopener">💬 ¿Necesitas ayuda? WhatsApp</a></div></div>`;
    document.body.appendChild(d);
    d.addEventListener('click',e=>{ if(e.target===d||e.target.closest('[data-dla="x"]')) d.remove(); }); }
  document.addEventListener('click',e=>{ const a=e.target.closest&&e.target.closest('a[href]'); if(!a) return; const h=a.getAttribute('href')||'';
    if(/^\/dl\/windows(-portatil)?$/.test(h)) setTimeout(()=>show(/portatil/.test(h)),400); });
  window.vdnDlAyuda=show;
})();
