/* Fondos en movimiento para la pantalla y OBS.
   - Los incluidos ("m:luz", "m:bokeh"…) se dibujan en vivo con WebGL: no pesan, no necesitan internet y nunca se cortan.
   - Los videos subidos por la iglesia ("/fondo/<id>.mp4") se reproducen en bucle, sin sonido.
   Uso: VDN_MOV.mount(contenedor, fuente)  ·  VDN_MOV.thumb(fuente, ancho, alto) → imagen de muestra */
(function () {
  var HEAD = 'precision mediump float;uniform float uT;uniform vec2 uR;' +
    'float h1(float x){return fract(sin(x*127.1)*43758.5453);}' +
    'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}' +
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}' +
    'vec3 vig(vec3 c,vec2 uv){vec2 q=uv-.5;return c*(1.-dot(q,q)*.9);}';
  var FS = {
    /* Rayos de luz que bajan desde arriba, como gloria */
    luz: 'void main(){vec2 uv=gl_FragCoord.xy/uR;float A=uR.x/uR.y;vec2 p=uv-vec2(.5,1.12);p.x*=A;float r=length(p);float an=atan(p.x,-p.y);' +
      'float ry=pow(.5+.5*sin(an*13.+uT*.18),3.)*.6+pow(.5+.5*sin(an*21.-uT*.13+1.3),4.)*.45+pow(.5+.5*sin(an*7.+uT*.07),2.)*.25;' +
      'vec3 c=mix(vec3(.01,.03,.09),vec3(.04,.11,.24),uv.y);vec3 g=vec3(1.,.83,.5);' +
      'c+=g*ry*exp(-r*1.25)*.55+g*exp(-r*3.2)*.55;c+=vec3(.12,.14,.2)*fbm(uv*3.+vec2(uT*.025,uT*.01))*.22;gl_FragColor=vec4(vig(c,uv),1.);}',
    /* Luces doradas desenfocadas que flotan */
    bokeh: 'void main(){vec2 uv=gl_FragCoord.xy/uR;float A=uR.x/uR.y;vec3 c=mix(vec3(.05,.02,.01),vec3(.12,.06,.03),uv.y+.2*sin(uT*.05));' +
      'for(int i=0;i<22;i++){float f=float(i);vec2 o=vec2(h1(f*1.31),h1(f*7.17));o+=.06*vec2(sin(uT*.09+f*1.7),cos(uT*.11+f*2.3));o.y=fract(o.y+uT*.008*(.4+h1(f*3.1)));' +
      'float s=.035+.1*h1(f*5.3);vec2 d=uv-o;d.x*=A;float l=length(d);float b=smoothstep(s,s*.72,l)*(.1+.22*h1(f*9.7))+smoothstep(s*1.02,s*.95,l)*smoothstep(s*.8,s*.95,l)*.06;' +
      'vec3 k=mix(vec3(1.,.72,.32),vec3(1.,.9,.7),h1(f*4.4));k=mix(k,vec3(.95,.5,.25),step(.8,h1(f*6.6)));c+=k*b;}' +
      'gl_FragColor=vec4(vig(c,uv),1.);}',
    /* Cortinas de luz verde y violeta */
    aurora: 'void main(){vec2 uv=gl_FragCoord.xy/uR;vec3 c=mix(vec3(.0,.02,.05),vec3(.01,.05,.1),uv.y);' +
      'for(int i=0;i<3;i++){float f=float(i);float y=.62-.1*f+.09*sin(uv.x*2.6+uT*.16+f*2.1)+.12*(fbm(vec2(uv.x*1.8+uT*.04,f*3.))-.5);' +
      'float d=uv.y-y;float band=exp(-d*d*(d>0.?18.:90.))*(.55+.45*fbm(vec2(uv.x*9.+f,uv.y*2.-uT*.12)));' +
      'vec3 k=mix(vec3(.1,.95,.7),vec3(.55,.3,1.),f*.45+.25*sin(uv.x*2.+uT*.1));c+=k*band*.55;}' +
      'vec2 g=vec2(uv.x*uR.x/uR.y,uv.y)*70.;vec2 id=floor(g);vec2 fq=fract(g)-.5;float r=h21(id);if(r>.94){float d=length(fq-(vec2(h21(id*1.3),h21(id*2.7))-.5)*.6);c+=vec3(.85,.9,1.)*smoothstep(.08,0.,d)*(.5+.5*sin(uT*2.+r*40.))*(.4+.6*uv.y);}gl_FragColor=vec4(vig(c,uv),1.);}',
    /* Nubes que pasan despacio en un cielo claro */
    nubes: 'void main(){vec2 uv=gl_FragCoord.xy/uR;float A=uR.x/uR.y;vec3 sky=mix(vec3(.55,.72,.9),vec3(.13,.32,.62),uv.y);' +
      'vec2 q=vec2(uv.x*A*1.3,uv.y*3.)+vec2(uT*.03,0.);float cl=fbm(q+.6*fbm(q*.8+uT*.01));cl=smoothstep(.38,.8,cl+uv.y*.1);' +
      'vec2 sp=uv-vec2(.78,.82);sp.x*=A;float sun=exp(-length(sp)*5.);vec3 c=mix(sky,vec3(1.,.98,.95),cl*.9);c+=vec3(1.,.9,.7)*sun*.55;' +
      'c=mix(c,c*vec3(.92,.94,1.),.3);gl_FragColor=vec4(c*.82,1.);}',
    /* Cielo de noche con estrellas que titilan */
    estrellas: 'void main(){vec2 uv=gl_FragCoord.xy/uR;float A=uR.x/uR.y;vec3 c=mix(vec3(.0,.0,.02),vec3(.02,.02,.08),uv.y);' +
      'float n=fbm(vec2(uv.x*A,uv.y)*2.5+vec2(uT*.01,0.));c+=vec3(.25,.12,.4)*pow(n,3.)*.9+vec3(.05,.15,.3)*pow(fbm(uv*4.-uT*.008),3.)*.8;' +
      'for(int L=0;L<3;L++){float l=float(L);vec2 g=vec2(uv.x*A,uv.y)*(40.+l*35.)+vec2(uT*(.15+l*.1),0.);vec2 id=floor(g);vec2 f=fract(g)-.5;float r=h21(id+l*7.);' +
      'if(r>.9){vec2 o=vec2(h21(id*1.7)-.5,h21(id*2.9)-.5)*.6;float d=length(f-o);float tw=.55+.45*sin(uT*(1.+r*3.)+r*50.);c+=vec3(.9,.95,1.)*smoothstep(.09,0.,d)*tw*(1.-l*.25);}}' +
      'gl_FragColor=vec4(vig(c,uv),1.);}',
    /* Líneas de luz que ondulan */
    olas: 'void main(){vec2 uv=gl_FragCoord.xy/uR;vec3 c=mix(vec3(.01,.02,.07),vec3(.03,.05,.16),uv.y);' +
      'for(int i=0;i<7;i++){float f=float(i);float y=.5+.17*sin(uv.x*(2.2+f*.25)+uT*(.25+f*.04)+f*.8)*cos(uv.x*1.3-uT*.1+f);' +
      'float d=abs(uv.y-y);float w=.0035+.002*sin(uT+f);vec3 k=mix(vec3(.2,.75,1.),vec3(.75,.35,1.),f/6.);c+=k*(w/(d+w))*.32+k*exp(-d*30.)*.06;}' +
      'gl_FragColor=vec4(vig(c,uv),1.);}',
    /* Polvo de luz que sube */
    particulas: 'void main(){vec2 uv=gl_FragCoord.xy/uR;float A=uR.x/uR.y;vec3 c=mix(vec3(.04,.02,.01),vec3(.02,.03,.07),uv.y);c+=vec3(.25,.12,.04)*exp(-uv.y*3.)*.5;' +
      'for(int L=0;L<3;L++){float l=float(L);float sc=10.+l*7.;vec2 g=vec2(uv.x*A*sc,uv.y*sc-uT*(.35+l*.22));vec2 id=floor(g);vec2 f=fract(g)-.5;float r=h21(id+l*13.);' +
      'if(r>.72){vec2 o=vec2(sin(uT*.6+r*20.)*.25,h21(id*3.1)-.5);float d=length(f-o);float b=smoothstep(.22,0.,d)*(.35+.65*h21(id*5.));' +
      'c+=mix(vec3(1.,.75,.35),vec3(1.,.95,.8),r)*b*(.55-l*.12)*smoothstep(1.,.2,uv.y);}}gl_FragColor=vec4(vig(c,uv),1.);}',
    /* Atardecer cálido con montañas */
    atardecer: 'void main(){vec2 uv=gl_FragCoord.xy/uR;float A=uR.x/uR.y;vec3 c=mix(vec3(1.,.55,.22),vec3(.28,.12,.36),pow(uv.y,.8));' +
      'vec2 sp=uv-vec2(.5,.33);sp.x*=A;float l=length(sp);c+=vec3(1.,.8,.5)*exp(-l*4.)*.7;c=mix(c,vec3(1.,.93,.75),smoothstep(.075,.065,l));' +
      'float hz=fbm(vec2(uv.x*A*2.+uT*.03,uv.y*6.));c=mix(c,vec3(.95,.6,.45),hz*.18*smoothstep(.7,.3,uv.y));' +
      'float m1=.24+.08*fbm(vec2(uv.x*3.,1.));float m2=.15+.07*fbm(vec2(uv.x*5.+4.,2.));c=mix(c,vec3(.2,.08,.12),smoothstep(m1+.004,m1,uv.y));c=mix(c,vec3(.08,.03,.06),smoothstep(m2+.004,m2,uv.y));' +
      'gl_FragColor=vec4(vig(c,uv)*.9,1.);}',
    /* Cruz con resplandor */
    cruz: 'float bx(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}' +
      'void main(){vec2 uv=gl_FragCoord.xy/uR;float A=uR.x/uR.y;vec2 p=uv-vec2(.5,.52);p.x*=A;float r=length(p);float an=atan(p.y,p.x);' +
      'vec3 c=mix(vec3(.02,.02,.05),vec3(.06,.04,.12),uv.y);float ry=pow(.5+.5*sin(an*16.+uT*.12),5.)*.5+pow(.5+.5*sin(an*9.-uT*.09),4.)*.4;' +
      'c+=vec3(1.,.82,.55)*ry*exp(-r*2.2)*.35;float d=min(bx(p,vec2(.022,.24)),bx(p-vec2(0.,.08),vec2(.13,.022)));' +
      'float gl=exp(-max(d,0.)*28.)*(.75+.25*sin(uT*.6));c+=vec3(1.,.86,.6)*gl*.85;c=mix(c,vec3(1.,.97,.9),smoothstep(.003,0.,d));' +
      'c+=vec3(.15,.1,.2)*fbm(uv*3.+uT*.02)*.2;gl_FragColor=vec4(vig(c,uv),1.);}'
  };
  var LIST = [['m:luz', 'Rayos de gloria'], ['m:cruz', 'Cruz de luz'], ['m:bokeh', 'Luces doradas'], ['m:particulas', 'Polvo de luz'], ['m:olas', 'Ondas de luz'],
    ['m:aurora', 'Aurora'], ['m:estrellas', 'Cielo estrellado'], ['m:nubes', 'Nubes'], ['m:atardecer', 'Atardecer']];
  var FALLBACK = { luz: '#0b1b38', cruz: '#120c20', bokeh: '#1e0f06', particulas: '#140a05', olas: '#070b22', aurora: '#03101a', estrellas: '#05040f', nubes: '#5b7fa8', atardecer: '#a04a35' };
  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

  function prog(gl, key) {
    gl.__p = gl.__p || {}; if (gl.__p[key]) return gl.__p[key];
    var mk = function (t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn('fondo', key, gl.getShaderInfoLog(o)); return null; } return o; };
    var v = mk(gl.VERTEX_SHADER, VS), f = mk(gl.FRAGMENT_SHADER, HEAD + FS[key]); if (!v || !f) return null;
    var p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    if (!gl.__b) { gl.__b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, gl.__b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); }
    var o = { p: p, t: gl.getUniformLocation(p, 'uT'), r: gl.getUniformLocation(p, 'uR'), a: gl.getAttribLocation(p, 'p') }; gl.__p[key] = o; return o;
  }
  function draw(gl, P, w, h, t) {
    gl.viewport(0, 0, w, h); gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.__b); gl.enableVertexAttribArray(P.a); gl.vertexAttribPointer(P.a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(P.t, t); gl.uniform2f(P.r, w, h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function isVideo(src) { return /^\/fondo\/[a-f0-9]{24}\.(mp4|webm)$/.test(src || ''); }
  function isMov(src) { return /^m:[a-z]{3,12}$/.test(src || '') && !!FS[src.slice(2)]; }

  /* Pone el fondo dentro de "el" (que debe ocupar todo su espacio). Devuelve true si hay fondo en movimiento. */
  function mount(el, src) {
    if (!el) return false; src = src || '';
    if (el.__src === src) return !!src; el.__src = src;
    if (el.__stop) { el.__stop(); el.__stop = null; } el.innerHTML = '';
    if (!src) return false;
    if (isVideo(src)) {
      var v = document.createElement('video'); v.src = src; v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.setAttribute('playsinline', '');
      v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .8s';
      v.oncanplay = function () { v.style.opacity = '1'; }; el.appendChild(v); var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      el.__stop = function () { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} }; return true;
    }
    if (!isMov(src)) return false;
    var key = src.slice(2), cv = document.createElement('canvas');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .8s'; el.appendChild(cv);
    var gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }) || cv.getContext('experimental-webgl');
    var P = gl && prog(gl, key);
    if (!P) { el.innerHTML = ''; el.style.background = FALLBACK[key] || '#000'; return true; }
    var alive = true, last = 0, t0 = performance.now() - (Math.random() * 40000);
    function size() { var r = el.getBoundingClientRect(), k = Math.min(1, 1280 / Math.max(1, r.width)) * 0.75; cv.width = Math.max(320, Math.round(r.width * k)); cv.height = Math.max(180, Math.round(r.height * k)); }
    size(); var ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(el); else window.addEventListener('resize', size);
    function loop(now) { if (!alive) return; requestAnimationFrame(loop); if (document.hidden || now - last < 33) return; last = now; draw(gl, P, cv.width, cv.height, (now - t0) / 1000); cv.style.opacity = '1'; }
    requestAnimationFrame(loop);
    el.__stop = function () { alive = false; if (ro) ro.disconnect(); var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); };
    return true;
  }

  /* Imagen de muestra para los botones de elegir fondo */
  var TG = null, TC = null, CACHE = {};
  function thumb(src, w, h) {
    w = w || 160; h = h || 90; var k = src + w + 'x' + h; if (CACHE[k]) return CACHE[k];
    if (!isMov(src)) return '';
    try {
      if (!TC) { TC = document.createElement('canvas'); TG = TC.getContext('webgl', { preserveDrawingBuffer: true, antialias: false }) || TC.getContext('experimental-webgl', { preserveDrawingBuffer: true }); }
      if (!TG) return ''; TC.width = w; TC.height = h; var P = prog(TG, src.slice(2)); if (!P) return '';
      draw(TG, P, w, h, 9.5); CACHE[k] = TC.toDataURL('image/jpeg', 0.85); return CACHE[k];
    } catch (e) { return ''; }
  }
  window.VDN_MOV = { list: LIST, mount: mount, thumb: thumb, isVideo: isVideo, isMov: isMov, fallback: function (src) { return FALLBACK[(src || '').slice(2)] || '#000'; } };
})();
