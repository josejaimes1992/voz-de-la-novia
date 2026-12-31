/* Voz de la Novia — control de proyección en vivo (solo equipo) */
"use strict";
const PJ={min:false,q:'',open:false,programId:null,songIds:[],si:0,remote:null,ws:null,retry:0,online:false,timer:null,sending:false};

(function(){ const st=document.createElement('style'); st.textContent=`
.pj{position:fixed;inset:0;z-index:45;background:var(--bg);display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
.pj-top{display:flex;gap:8px;align-items:center;padding:8px 16px;border-bottom:1px solid var(--line);background:var(--surface);flex-wrap:wrap}
.pj-top .ttl{flex:1;min-width:0;font-family:var(--f-display);font-weight:700;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pj-top a.btn{text-decoration:none;color:inherit}
.pj-st{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);font-weight:600}
.pj-st::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--danger)}
.pj-st.on::before{background:var(--ok)}
.pj-songs{display:flex;gap:6px;overflow-x:auto;padding:10px 16px 0;scrollbar-width:none}
.pj-songs .chip{font-family:var(--f-ui);font-weight:600;white-space:nowrap}
.pj-songs .chip[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.pj-body{flex:1;overflow:auto;padding:12px 16px 20px}
.pj-now{display:grid;grid-template-columns:minmax(0,220px) minmax(0,1fr);gap:14px;align-items:center;margin-bottom:14px}
.pj-scr{aspect-ratio:16/9;background:#000;border-radius:8px;border:1px solid var(--line);display:grid;place-items:center;padding:8px;overflow:hidden;color:#fff;text-align:center;font-weight:700;font-size:11px;line-height:1.25;white-space:pre-line}
.pj-scr img{height:70%;width:auto}
.pj-now small{color:var(--muted);font-size:13px;display:block}
.pj-now b{font-size:15px}
.pj-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.pj-sl{display:grid;gap:6px;text-align:left;border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:10px 12px;min-height:96px;align-content:start}
.pj-sl:hover{border-color:var(--accent)}
.pj-sl .h{display:flex;justify-content:space-between;gap:8px;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--accent);font-weight:700}
.pj-sl .h span:last-child{color:var(--muted);font-family:var(--f-mono)}
.pj-sl p{margin:0;white-space:pre-line;font-size:15px;line-height:1.35}
.pj-sl[aria-current="true"]{border:2px solid var(--accent);background:var(--accent-soft);padding:9px 11px}
.pj-bot{display:grid;grid-template-columns:1fr 1fr 1.4fr 1.4fr;gap:8px;padding:8px 16px;border-top:1px solid var(--line);background:var(--surface)}
.pj-bot .btn{justify-content:center;padding:12px 8px;font-size:15px}
.pj-bot .btn[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.pj-empty{color:var(--muted);padding:20px 0}.pjmd-keep{display:flex!important;align-items:center;gap:8px;font-size:12.5px;margin-top:8px;cursor:pointer;text-align:left;justify-content:flex-start}.pjmd-keep input{width:18px!important;height:18px;flex:0 0 auto;margin:0}.pjv-ctl input[type=checkbox]{width:18px!important;height:18px;margin:0}.pjmd-note{display:block;font-size:11.5px;color:var(--muted);margin-top:3px;line-height:1.35}.pjmd-tmp{color:#e9a13b}.pjv{display:grid;gap:12px;padding:12px}.pjz-wrap{padding:10px 12px 0;display:grid;gap:8px}.pjz{position:relative;aspect-ratio:16/9;max-height:44vh;background:#000;border-radius:10px;overflow:hidden;cursor:zoom-in;touch-action:none;user-select:none;outline:2px solid #e9c45a}.pjz img{position:absolute;left:0;top:0;transform-origin:0 0;max-width:none;pointer-events:none;transition:transform .12s ease-out}.pjz-ctl{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.pjz-ctl b{min-width:48px;text-align:center}.pjz-ctl small{color:var(--muted);font-size:12px;flex:1 1 220px}.pjw-live.pjz-on .pjw-scr{cursor:grab;touch-action:none}.pjz{cursor:grab!important}.pjz:active,.pjw-live.pjz-on .pjw-scr:active{cursor:grabbing}.pjs{border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:grid;gap:6px}.pjs-h{font-weight:700}.pjs-opt,.pjs-chk{display:flex!important;gap:8px;align-items:flex-start;cursor:pointer;font-size:13.5px;text-align:left}.pjs-opt input,.pjs-chk input{width:18px!important;height:18px;flex:0 0 auto;margin:2px 0 0}.pjs-opt small,.pjs-chk small{display:block;color:var(--muted);font-size:12px}.pjs-list{display:grid;gap:6px;margin-left:26px}.pjs-scr{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;border:1px solid var(--line);border-radius:10px;padding:6px 8px}.pjs-scr.on{border-color:#e9c45a}.pjs-acts{display:flex;gap:4px;align-items:center;flex-wrap:wrap}.pjs-acts select{max-width:240px;font-size:12.5px}.pjv-prev{position:relative;border-radius:12px;overflow:hidden;background:#000}.pjv-prev video{display:block;width:100%;max-height:46vh;background:#000}.pjv-tag{position:absolute;left:10px;top:10px;font-size:12.5px;font-weight:700;background:rgba(0,0,0,.65);color:#fff;padding:4px 10px;border-radius:999px;pointer-events:none}.pjv-h2{font-weight:700;font-size:13px;text-align:center;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}.pjv-h2:empty{display:none}.pjmd-up-th{position:relative;display:grid;place-items:center;overflow:hidden;background:#000}.pjmd-up-th img{width:100%;height:100%;object-fit:cover;opacity:.55}.pjmd-bar{position:absolute;left:3px;right:3px;bottom:3px;height:5px;border-radius:9px;background:rgba(255,255,255,.25);overflow:hidden}.pjmd-bar b{display:block;height:100%;background:#e9c45a;transition:width .25s}.pjmd-bar.big{position:relative;left:0;right:0;bottom:0;height:10px;flex:1}.pjv-up{display:flex;align-items:center;gap:12px;font-size:14px}.pjv-poster{position:relative;aspect-ratio:16/9;max-height:42vh;border-radius:12px;overflow:hidden;background:#000;display:grid;place-items:center}.pjv-poster img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.pjv-poster span{position:relative;font-weight:700;background:rgba(0,0,0,.6);padding:6px 12px;border-radius:999px;color:#fff}.pjv-bar{display:flex;align-items:center;gap:10px;font-variant-numeric:tabular-nums;font-size:14px}.pjv-bar input{flex:1}.pjv-ctl{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:center}.pjv-ctl label{display:flex;align-items:center;gap:6px;font-size:13.5px}.pjv-vol input{width:120px}.pjv-note{margin:0;font-size:12.5px;color:var(--muted);text-align:center}.md-modal{width:min(1100px,100%)!important;max-height:90vh}.md-modal .body{padding:0!important;display:flex;flex-direction:column;min-height:0}.md-cols{display:grid;grid-template-columns:300px minmax(0,1fr);min-height:0;flex:1;height:min(66vh,640px)}.md-cols .md-lib{border-right:1px solid var(--line);display:flex;flex-direction:column;min-height:0}.md-cols .md-lib .pjw-scroll,.md-cols .pjw-scroll{overflow:auto;flex:1;min-height:0}.md-cols .pjw-sl{display:flex;flex-direction:column;min-height:0}.md-cols .pjw-q{padding:8px 10px}.md-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 12px;border-top:1px solid var(--line);background:var(--surface)}.md-now{flex:1;min-width:180px;font-size:13px;color:var(--muted)}@media(max-width:720px){.md-cols{grid-template-columns:1fr;height:auto}.md-cols .md-lib{border-right:0;border-bottom:1px solid var(--line);max-height:34vh}}.pjmd-up{display:grid;gap:4px}.pjmd-prog{color:var(--muted);font-size:12px}.pjmd-row{gap:8px;align-items:center}.pjmd-th{width:56px;height:32px;object-fit:cover;border-radius:4px;background:#000;flex:none}.pjmd-wait{display:grid;place-items:center;color:#fff;font-size:15px}.pjmd-x{all:unset;cursor:pointer;color:var(--muted);padding:4px 6px;border-radius:6px}.pjmd-x:hover{background:var(--sunk);color:var(--danger)}.pjmd-del{display:flex;gap:4px}#vdn-testbar{display:none;position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:9998;background:#7c3aed;color:#fff;font:600 13px system-ui,Segoe UI,sans-serif;padding:6px 8px 6px 14px;border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,.3);align-items:center;gap:8px;white-space:nowrap}body.vdn-test #vdn-testbar{display:flex}#vdn-testbar button{all:unset;cursor:pointer;background:#fff;color:#5b21b6;border-radius:999px;padding:4px 10px;font-weight:800}.pjw-live.test{background:color-mix(in srgb,#7c3aed 12%,var(--surface))!important}.pjw-live.test .pjw-h{color:#7c3aed}.pj-testbtn[aria-pressed="true"]{background:#7c3aed!important;color:#fff!important;border-color:#7c3aed!important}.pjm-hlx{font-weight:800;color:#b07d00;background:color-mix(in srgb,#ffd54a 22%,transparent);border-radius:3px}.pjw-v[aria-current="true"] .pjm-hlx{color:#fff6c2;background:rgba(255,255,255,.2)}.pjm-hlp{color:#ffd54a;font-weight:800}.pjw-v .h{display:flex;align-items:center;gap:6px}.pjw-v .h .sp{flex:1}.pjm-edit{outline:2px dashed var(--accent);outline-offset:-2px}.pjm-ws{user-select:none;-webkit-user-select:none;line-height:1.7}.pjm-w{cursor:pointer;border-radius:4px;padding:1px 1px}.pjm-w:hover{background:color-mix(in srgb,#ffd54a 25%,transparent)}.pjm-w.on-h{font-weight:800;color:#b07d00;background:color-mix(in srgb,#ffd54a 30%,transparent)}.pjm-w.on-b{font-weight:900}.pjm-w.on-s{background:color-mix(in srgb,#ffd54a 45%,transparent)}.pjm-hlx-b{font-weight:900}.pjm-hlx-s{color:inherit;background:color-mix(in srgb,#ffd54a 40%,transparent);border-radius:3px}.pjm-hlp-b{font-weight:900}.pjm-hlp-s{color:inherit;background:rgba(255,213,74,.38)}.pjt-wa{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:12.5px;color:var(--muted);margin:6px 0}.pjt-pinfo{font-size:13px;margin:4px 0 6px;color:var(--ink);background:color-mix(in srgb,var(--accent) 10%,transparent);border-radius:8px;padding:6px 10px}.pje-tb{display:flex;gap:6px;flex-wrap:wrap}.pje-pv{background:#000;color:#fff;border-radius:10px;padding:14px 16px;font-size:16px;line-height:1.45;white-space:pre-wrap;max-height:220px;overflow:auto}.pjv-h{color:#ffd54a;font-weight:800}.pjv-b{font-weight:900}.pjv-s{color:inherit;background:rgba(255,213,74,.38);border-radius:3px}.pjc-it .ed{margin-left:2px}.pjc-fmt{font-size:12px;align-self:center}.pjm-tb{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 6px}.pjm-edited{font:600 10px var(--f-ui);text-transform:none;letter-spacing:0;color:var(--muted);margin-left:6px}.pj-mx{position:fixed;z-index:9999;min-width:230px;background:var(--surface,#fff);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:5px;box-shadow:0 12px 32px rgba(0,0,0,.25);display:grid}.pj-mx button{all:unset;cursor:pointer;padding:8px 10px;border-radius:8px;font-size:13.5px}.pj-mx button:hover:not(:disabled){background:color-mix(in srgb,var(--accent) 14%,transparent)}.pj-mx button:disabled{opacity:.4;cursor:default}.pj-mx hr{border:0;border-top:1px solid var(--line);margin:4px 2px}.pjm-w.pend{background:color-mix(in srgb,#ffd54a 55%,transparent)}.pjm-w.pend-off{background:color-mix(in srgb,#e5484d 25%,transparent);text-decoration:line-through}.pjm-tip{display:block;color:var(--muted);font-size:12px;margin-top:6px}.pjm-pre{opacity:.45}.pjm-from{color:var(--accent);font-size:.8em;margin:0 2px;vertical-align:1px}.scr-list{display:grid;gap:8px}.scr-row{display:grid;grid-template-columns:36px minmax(0,1fr) minmax(160px,auto) auto auto;gap:8px;align-items:center;border:1px solid var(--line);border-radius:10px;padding:8px 10px}.scr-row.prim{opacity:.85}.scr-ic{width:34px;height:24px;border:2px solid currentColor;border-radius:4px;display:grid;place-items:center;font-weight:800;font-size:12px}.scr-t small{display:block;color:var(--muted);font-size:12px}.scr-row select{font:inherit;font-size:13px;padding:6px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);max-width:100%}@media(max-width:640px){.scr-row{grid-template-columns:36px 1fr}.scr-row select{grid-column:1/-1}}.pjmd-row{touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.pjmd-drag{background:var(--surface)!important;box-shadow:0 10px 28px rgba(0,0,0,.3);border-radius:8px;opacity:.95}.pjmd-ph{border:2px dashed var(--accent);border-radius:8px;margin:2px 6px;background:color-mix(in srgb,var(--accent) 8%,transparent)}body.pjmd-noselect{-webkit-user-select:none;user-select:none;cursor:grabbing}.pjmd-hint{color:var(--muted);font-size:11.5px;padding:2px 12px 6px}.pjmd-grid{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;padding:10px;align-content:start}.pjmd-grid{grid-auto-rows:max-content}.pjmd-sl{position:relative;border:2px solid var(--line);border-radius:8px;padding:0;background:#000;cursor:pointer;overflow:hidden;height:auto;min-height:0;display:block}.pjmd-sl img{width:100%;aspect-ratio:16/9;height:auto;object-fit:contain;display:block}.pjmd-sl span{position:absolute;left:4px;bottom:4px;background:rgba(0,0,0,.7);color:#fff;font:700 11px/1 var(--f-ui);padding:3px 6px;border-radius:5px}.pjmd-sl[aria-current=true]{border-color:#e74c3c;box-shadow:0 0 0 2px #e74c3c}.pjmd-sl:hover{border-color:var(--accent)}.pjm-in{display:flex;gap:6px;align-items:center;padding:6px 10px;border-bottom:1px solid var(--line)}.pjm-in input{flex:1;min-width:0;font:inherit;font-size:14px;padding:7px 10px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink)}.pjm-in input:focus{outline:none;border-color:var(--accent)}.pjm-inc{font-size:12px;color:var(--muted);min-width:44px;text-align:center}.pjw-v.pjm-match{background:color-mix(in srgb,var(--accent) 7%,transparent)}.pjw-v.pjm-cur{outline:2px solid var(--accent);outline-offset:-2px}.pjw-v.pjm-match mark{background:rgba(233,196,90,.6);color:inherit;border-radius:3px;padding:0 1px}.pjm-fq input{border-color:var(--accent)!important}.pjm-hits .pjm-hit{align-items:flex-start;padding:8px 10px}.pjm-hits .pjm-hit .t{display:block;white-space:normal}.pjm-hits .pjm-ti{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pjm-hits .snip{display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden;white-space:normal;font-size:13px;line-height:1.45;color:var(--ink);margin-top:5px;font-weight:400;font-family:inherit}.pjm-hits mark,.pjm-hl mark{background:rgba(233,196,90,.55);color:inherit;border-radius:3px;padding:0 1px}.pjw-v.pjm-hl{outline:2px solid var(--accent);outline-offset:-2px}
.pjw .pjw-grid .pjw-v[aria-current="true"]{background:#a8392f;color:#fff;box-shadow:inset 4px 0 0 #ff8a7f}.pjw .pjw-grid .pjw-v[aria-current="true"] .h,.pjw .pjw-grid .pjw-v[aria-current="true"] .h b{color:#ffe1dc}
.pjw .pjw-grid .pjw-v[aria-current="true"] .h::after{content:"● en pantalla";font:800 9.5px var(--f-ui);letter-spacing:.08em;margin-left:8px;color:#fff;background:rgba(0,0,0,.25);border-radius:999px;padding:1px 7px}
/* ---- Zonas del en vivo, cada una con su color: Vista previa (azul) · Pantalla (rojo) · Lista de hoy (dorado) ---- */
.pjw .pjw-grid>.pjw-sl>.pjw-h,.pjw .pjw-grid>.pjw-bb{border-top:3px solid #3d8fd6}
.pjw .pjw-grid>.pjw-sl>.pjw-h{background:color-mix(in srgb,#3d8fd6 13%,var(--surface));color:#3d8fd6}
.pjw .pjw-grid>.pjw-sl>.pjw-h::before{content:"👁 Vista previa";flex:none;font:800 10px var(--f-ui);letter-spacing:.08em;text-transform:uppercase;color:#fff;background:#3d8fd6;border-radius:999px;padding:3px 8px;margin-right:2px}
.pjw .pjw-grid>.pjw-sl{background:color-mix(in srgb,#3d8fd6 4%,var(--bg))}
.pjw .pjw-grid>.pjw-live{background:color-mix(in srgb,#e05a4f 7%,var(--bg))}
.pjw .pjw-grid>.pjw-live>.pjw-h{border-top:3px solid #e05a4f;background:color-mix(in srgb,#e05a4f 16%,var(--surface));color:#e05a4f}
.pjz-dot{width:9px;height:9px;border-radius:50%;background:#e05a4f;flex:none;box-shadow:0 0 0 0 rgba(224,90,79,.7);animation:pjzPulse 1.6s infinite}
@keyframes pjzPulse{0%{box-shadow:0 0 0 0 rgba(224,90,79,.65)}70%{box-shadow:0 0 0 8px rgba(224,90,79,0)}100%{box-shadow:0 0 0 0 rgba(224,90,79,0)}}
.pjw .pjw-grid>.pjw-live .pjw-scr{box-shadow:0 0 0 4px color-mix(in srgb,#e05a4f 25%,transparent),0 10px 28px rgba(0,0,0,.3)}
.pjw .pjw-grid>aside.pj-side{background:color-mix(in srgb,#c9a227 6%,var(--bg));padding-top:0}
.pjw .pjw-grid>aside.pj-side>.pj-side-h{margin:0 -8px 6px;padding:10px 12px;border-top:3px solid #c9a227;background:color-mix(in srgb,#c9a227 16%,var(--surface))}
.pjw .pjw-grid>aside.pj-side>.pj-side-h::before{content:"📋 Lista de hoy";display:block;font:800 10px var(--f-ui);letter-spacing:.08em;text-transform:uppercase;color:#9a7a10;margin-bottom:2px}
.pjw .pjw-grid>.pjw-lib .pjw-tabs{border-top:3px solid color-mix(in srgb,var(--muted) 45%,transparent)}
.pjf-it.warn{border-color:#e08a2b;background:color-mix(in srgb,#e08a2b 12%,transparent)}.pjf-sim{font:700 11px var(--f-sans,system-ui);border-radius:999px;padding:1px 7px;margin-left:4px}.pjf-sim.ok{background:#2fa36b;color:#fff}.pjf-sim.mid{background:#e0a32b;color:#1b1406}.pjf-sim.bad{background:var(--danger);color:#fff}
.pjf-cmp{flex-basis:100%;min-width:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-top:6px}.pjf-cmp>div{border:1px solid var(--line);border-radius:8px;background:var(--bg);padding:8px 10px;max-height:260px;overflow:auto;font-size:13.5px;line-height:1.5}.pjf-cmp h5{margin:0 0 6px;font-size:12px;color:var(--muted)}.pjf-cmp p{margin:0}
.pjf-cmp mark.dx-a{background:color-mix(in srgb,var(--danger) 30%,transparent);color:inherit;border-radius:3px}.pjf-cmp mark.dx-b{background:color-mix(in srgb,#e0c22b 40%,transparent);color:inherit;border-radius:3px}.pjf-nav{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.pjc{margin-top:10px;border-top:1px solid var(--line);padding-top:8px;display:grid;gap:4px}.pjc-h{font-weight:700;font-size:13px;padding:0 4px}.pjc-h small{color:var(--muted);font-weight:600;margin-left:4px}
.pjc-it{display:grid;grid-template-columns:auto 1fr;grid-auto-flow:column;grid-auto-columns:auto;gap:8px;align-items:center;text-align:left;border:1px solid var(--line);border-left:3px solid #c9a227;border-radius:8px;background:var(--surface);color:inherit;font:inherit;padding:6px 8px;cursor:pointer}
.pjc-it:hover{border-color:var(--accent)}.pjc-it.on{background:var(--accent-soft);border-color:var(--accent)}.pjc-it .n{font:700 12px var(--f-mono,monospace);color:#b8860b}
.pjc-it .t{display:grid;min-width:0}.pjc-it .t b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pjc-it .t small{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pjc-it .rm{color:var(--muted);padding:0 4px;font-size:16px}.pjc-it .rm:hover{color:var(--danger)}
.pjc-add{margin-left:auto;font:600 11px var(--f-sans,system-ui);color:var(--accent);border:1px solid var(--accent);border-radius:999px;padding:0 8px;text-transform:none;letter-spacing:0;cursor:pointer}.pjc-add:hover{background:var(--accent);color:var(--accent-ink)}
.pjw-v .h{display:flex;align-items:center;gap:8px}
.pjf{display:grid;gap:6px}.pjf-it{min-width:0;display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;justify-content:space-between;border:1px solid #c9a227;background:color-mix(in srgb,#c9a227 12%,transparent);border-radius:8px;padding:7px 10px;font-size:13px}.pjf-it .acts{display:flex;gap:6px;flex-wrap:wrap}.pjf-it>span:first-child{min-width:0;flex:1 1 260px}#pjt-text,#pjt-title{width:100%;box-sizing:border-box}
.pj .pjw-lib .pjw-tabs{display:flex;flex-wrap:nowrap;gap:3px}.pj .pjw-lib .pjw-tabs button{flex:1 1 auto;padding:7px 3px;font-size:11.5px;min-width:0;white-space:nowrap}
.pj-vch{display:inline-flex;gap:3px;margin-right:6px;vertical-align:middle}.pj-vch span{font:600 10px var(--f-mono,monospace);border:1px solid var(--line);border-radius:5px;padding:0 4px;color:var(--muted);cursor:pointer;background:var(--bg)}.pj-vch span:hover{border-color:var(--accent);color:var(--accent)}
.obs-ch{display:grid;gap:2px}.obs-ch .ch{display:block;white-space:pre-line;border-radius:6px;padding:1px 6px;margin:0 -6px}.obs-ch .ch+.ch{border-top:1px dashed color-mix(in srgb,currentColor 30%,transparent)}[aria-current="true"] .obs-ch .ch.on{background:color-mix(in srgb,var(--accent) 30%,transparent);outline:2px solid var(--accent)}
/* ---- Consola en el celular: letra grande primero, luego el programa y al final el buscador ---- */
.pjm-now{display:flex;align-items:center;gap:8px;padding:6px 16px;font-size:13px;font-weight:600;border-bottom:1px solid var(--line);background:var(--surface);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pjm-now small{color:var(--muted);font-weight:500;margin-right:4px}
.pjm-now i{flex:none;width:8px;height:8px;border-radius:50%;background:var(--muted)}.pjm-now i.on{background:#e05a4f}
.pjm-body{display:block;padding:10px 12px 14px;-webkit-overflow-scrolling:touch}
.pjm-body .pj-sl{display:block;width:100%;height:auto;min-height:0;margin:0 0 8px;padding:12px 14px;overflow:visible;-webkit-appearance:none;appearance:none;font:inherit;color:inherit}
.pjm-body .pj-sl .h{margin-bottom:6px}
.pjm-body .pj-sl p{display:block;overflow-wrap:anywhere}
.pjm-body .pj-sl p{font-size:clamp(19px,5vw,26px);line-height:1.38;font-weight:500}
.pjm-body .pj-sl[aria-current="true"]{background:#2b5f93;border-color:#3d8fd6;color:#fff}.pjm-body .pj-sl[aria-current="true"] .h span{color:#d6ecff}
.pjm-prog{display:flex;gap:6px;overflow-x:auto;padding:8px 12px;border-top:1px solid var(--line);background:var(--surface);scrollbar-width:none;flex:none}
.pjm-it{flex:none;width:150px;text-align:left;border:1px solid var(--line);background:var(--bg);color:inherit;border-radius:10px;padding:6px 9px;font:inherit;cursor:pointer;display:grid;gap:1px}
.pjm-it .n{font:700 11px var(--f-mono);color:var(--muted)}.pjm-it .n i{color:#e05a4f;font-style:normal}
.pjm-it b{font-size:13.5px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pjm-it small{font-size:11.5px;color:var(--muted)}
.pjm-it[aria-pressed="true"]{border:2px solid var(--accent);padding:5px 8px}
.pjm-find{position:relative;padding:8px 12px;border-top:1px solid var(--line);background:var(--surface);flex:none}
.pjm-find input{width:100%;font:inherit;font-size:16px;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:inherit}
.pjm-res{position:absolute;left:8px;right:8px;bottom:100%;max-height:58vh;overflow:auto;background:var(--surface);border:1px solid var(--line);border-radius:14px 14px 0 0;box-shadow:0 -12px 30px rgba(0,0,0,.35);padding:4px 8px;display:none;z-index:5}
.pjm-res:not(:empty){display:block}
@media (max-width:640px){.pj-top{padding:6px 10px;gap:6px}.pj-top .btn{padding:6px 9px;font-size:13px}.pj-top .ttl{font-size:16px}
  .pj-bot{grid-template-columns:.8fr .8fr 1.2fr 1.4fr;gap:6px;padding:6px 10px}.pj-bot .btn{padding:10px 4px;font-size:14px}}

.pjw-grid.side.bbmode{grid-template-columns:minmax(0,1fr) minmax(290px,26%) minmax(220px,18%)}
.pjw-grid{position:relative}.pjw-grid.bbmode>.pjw-lib{position:absolute;z-index:3;left:14px;top:8px;width:auto;background:transparent;border:0;min-height:0}
.pjw-grid.bbmode>.pjw-lib .pjw-tabs{border:1px solid var(--line);border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,.15)}
.pjw-bb{overflow:auto;padding:58px 14px 14px}
.pjw-bb .bb-live,.pjw-bb [data-act="open-proj"],.pjw-bb [data-act="proj-style"]{display:none!important}
.pjw-bb .bb-vlist{max-height:calc(100vh - 290px)}
.pjw-bb .bb-bar{position:sticky;bottom:0}

.pjw-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:6px;border-bottom:1px solid var(--line);background:var(--surface)}
.pjw-tabs button{border:1px solid var(--line);background:var(--bg);color:var(--muted);border-radius:8px;padding:7px 4px;font:700 12.5px var(--f-ui);cursor:pointer}
.pj .pjw-lib .pjw-tabs-six button{font-size:10.5px;padding-left:2px;padding-right:2px}.pjw-tabs button[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.pjw-lib .pjw-tabs.pjw-tabs-ic{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:8px}
.pjw-lib .pjw-tabs.pjw-tabs-ic button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:9px 2px 7px;font:700 13px var(--f-ui);min-height:66px;border-radius:12px;white-space:nowrap}
.pjw-lib .pjw-tabs.pjw-tabs-ic button svg{width:26px;height:26px;flex:none}
.pjw-lib .pjw-tabs.pjw-tabs-ic button:hover{color:var(--text,inherit);border-color:var(--accent)}
.pj-chip{display:inline-block;margin-left:4px;padding:1px 7px;border-radius:999px;background:var(--accent);color:var(--accent-ink);font:700 10.5px var(--f-ui);vertical-align:1px}
.pjw-grid.bbmode>.pjw-lib .pjw-tabs.pjw-tabs-ic{grid-template-columns:repeat(6,auto);gap:4px;padding:5px}
.pjw-grid.bbmode>.pjw-lib .pjw-tabs.pjw-tabs-ic button{flex-direction:row;min-height:34px;padding:5px 10px;gap:6px;font-size:12px;border-radius:9px}
.pjw-grid.bbmode>.pjw-lib .pjw-tabs.pjw-tabs-ic button svg{width:18px;height:18px}
.pj-pvf{position:fixed;z-index:46;border:0;pointer-events:none;transform-origin:0 0;background:#000;border-radius:0}
.pjw-h select{padding:3px 6px;border-radius:6px;border:1px solid var(--line);background:var(--bg);color:inherit;font:600 12px var(--f-ui)}

.pj-it{position:relative}
.pj-it.pick{outline:2px solid #3d8fd6;outline-offset:-2px;background:color-mix(in srgb,#3d8fd6 16%,transparent)}
.pj-it .rm{position:absolute;right:4px;top:4px;width:20px;height:20px;border-radius:50%;display:none;place-items:center;font-size:14px;line-height:1;color:var(--muted);background:var(--sunk)}
.pj-it:hover .rm{display:grid}.pj-it .rm:hover{background:#e05a4f;color:#fff}
.pj-it.drop-before{box-shadow:0 -3px 0 #3d8fd6}
.pj-drop{margin:6px 2px;padding:12px 8px;border:2px dashed var(--line);border-radius:10px;text-align:center;color:var(--muted);font-size:12.5px}
.pj-drop.drop-on{border-color:#3d8fd6;background:color-mix(in srgb,#3d8fd6 12%,transparent);color:var(--ink)}
.pj-side-tip{margin:4px 6px 10px;font-size:11.5px;color:var(--muted);line-height:1.4}.pj-side-tip kbd{border:1px solid var(--line);border-radius:4px;padding:0 4px;font-size:10.5px}
.pj-side-h .btn.sm{padding:5px 10px;font-size:12px}
.pjw-row .add{flex:none;width:22px;height:22px;border-radius:6px;display:grid;place-items:center;font-size:14px;font-weight:700;color:var(--muted);border:1px solid var(--line);opacity:.55}
.pjw-row:hover .add{opacity:1}.pjw-row .add:hover{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.pjw-row[draggable="true"]{cursor:grab}

/* ---- Vista de computadora tipo Holyrics ---- */
.pjw .pj-top .ttl small{font-family:var(--f-ui);font-weight:600;font-size:13px}
.pjw-grid{flex:1;min-height:0;display:grid;grid-template-columns:minmax(230px,22%) minmax(0,1fr) minmax(300px,28%);background:var(--line);gap:1px}
.pjw-grid.side{grid-template-columns:minmax(220px,19%) minmax(0,1fr) minmax(290px,26%) minmax(220px,18%)}
.pjw-grid>section,.pjw-grid>aside{background:var(--bg);display:flex;flex-direction:column;min-height:0;min-width:0}
.pjw-grid>aside.pj-side{border:0;max-height:none}
.pjw-h{display:flex;align-items:center;gap:8px;padding:8px 12px;font:700 12px var(--f-ui);text-transform:uppercase;letter-spacing:.06em;color:var(--muted);border-bottom:1px solid var(--line);background:var(--surface);min-height:40px}
.pjw-h .sp{flex:1}.pjw-h .pv{color:#5aa9e6;white-space:nowrap}.pjw-h .btn.sm{padding:4px 10px;font-size:12px;text-transform:none;letter-spacing:0}
.pjw-q{padding:8px;border-bottom:1px solid var(--line)}
.pjw-q input{width:100%;font:inherit;font-size:15px;padding:8px 10px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:inherit}
.pjw-scroll{flex:1;overflow:auto;min-height:0}
.pjw-row{display:flex;align-items:center;gap:8px;width:100%;text-align:left;border:0;border-bottom:1px solid color-mix(in srgb,var(--line) 60%,transparent);background:none;color:inherit;font:inherit;padding:6px 10px;cursor:pointer}
.pjw-row:hover{background:var(--sunk)}
.pjw-row.sel{background:color-mix(in srgb,#2f7fc1 30%,var(--bg));box-shadow:inset 3px 0 0 #3d8fd6}
.pjw-row .t{flex:1;min-width:0;font-size:13.5px;font-weight:600;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pjw-row .t small{display:block;font-weight:500;text-transform:none;color:var(--muted);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pjw-row .sg{font-size:11px;font-weight:800;color:#8a6a00}
.pjw-row .lv{color:#e05a4f;font-style:normal;font-size:11px}
.pjw-row .key.sm{min-width:26px;height:22px;font-size:10px;border-radius:6px}
.pjw-v{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line);background:var(--surface);color:inherit;font:inherit;padding:8px 14px 10px;cursor:pointer}
.pjw-v:hover{background:var(--sunk)}
.pjw-v .h{display:flex;justify-content:space-between;font:700 10.5px var(--f-ui);text-transform:uppercase;letter-spacing:.06em;color:var(--accent);margin-bottom:2px}
.pjw-v .h b{color:var(--muted);font-family:var(--f-mono)}
.pjw-v p{margin:0;white-space:pre-line;font-size:16px;line-height:1.4}
.pjw-v[aria-current="true"]{background:#2b5f93;color:#fff}.pjw-v[aria-current="true"] .h,.pjw-v[aria-current="true"] .h b{color:#d6ecff}
.pjw-live{padding-bottom:10px}
.pjw-scr{position:relative;margin:12px;aspect-ratio:16/9;border-radius:8px;overflow:hidden;display:grid;place-items:center;padding:6% 7%;text-align:center;border:2px solid #e05a4f}
.pjw-scr i{position:absolute;inset:0;background:#000}
.pjw-scr span{position:relative;white-space:pre-line;font:700 clamp(11px,1.05vw,17px)/1.3 var(--f-ui);text-shadow:0 1px 3px rgba(0,0,0,.6);display:-webkit-box;-webkit-line-clamp:9;-webkit-box-orient:vertical;overflow:hidden}
.pjw-now{margin:0 12px 8px}.pjw-now b{display:block;font-size:14px}.pjw-now small{color:var(--muted);font-size:12px}
.pjw-btns{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:0 12px}
.pjw-btns .btn{justify-content:center;padding:10px 6px}
.pjw-btns .btn small{opacity:.6;font-size:11px;margin-left:4px}
.pjw-btns .btn[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.pjw-tip{margin:10px 12px 0;font-size:12px;color:var(--muted);line-height:1.45}

.pj-wrap{flex:1;min-height:0;display:flex;flex-direction:column}
.pj-wrap.has-side{display:grid;grid-template-columns:300px minmax(0,1fr)}
.pj-col{display:flex;flex-direction:column;min-height:0;min-width:0}
.pj-side{border-right:1px solid var(--line);background:var(--surface);overflow:auto;padding:8px;display:flex;flex-direction:column;gap:4px}
.pj-side-h{padding:6px 8px 10px;border-bottom:1px solid var(--line);margin-bottom:4px}
.pj-side-h b{display:block;font-family:var(--f-display);font-size:16px}
.pj-side-h small{display:block;color:var(--muted);font-size:12.5px;margin-top:2px;white-space:pre-line}
.pj-it{display:flex;align-items:center;gap:10px;text-align:left;border:1px solid transparent;background:none;color:inherit;border-radius:10px;padding:8px 10px;cursor:pointer;font:inherit}
.pj-it:hover{background:var(--sunk)}
.pj-it[aria-pressed="true"]{background:var(--accent-soft);border-color:var(--accent)}
.pj-it .n{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:var(--sunk);font:700 12px var(--f-mono);color:var(--muted)}
.pj-it[aria-pressed="true"] .n{background:var(--accent);color:var(--accent-ink)}
.pj-it .t{flex:1;min-width:0}
.pj-it .t b{display:block;font-size:14.5px;line-height:1.25}
.pj-it .t em{display:block;font-size:12.5px;color:var(--accent);font-style:normal;margin-top:2px;line-height:1.3}
.pj-it .t em.x{color:var(--muted)}
.pj-it .lv{color:#e05a4f;font-style:normal;font-size:12px}
@media (max-width:760px){.pj-wrap.has-side{display:flex;flex-direction:column}.pj-side{border-right:0;border-bottom:1px solid var(--line);max-height:34vh;flex:none}}


.pj-find{position:relative;padding:10px 16px 0}
.pj-find input{width:100%;font:inherit;font-size:16px;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:inherit}
.pj-res{display:grid;gap:4px;margin-top:6px}
.pj-r{display:flex;gap:8px;align-items:center;border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:6px 6px 6px 12px}
.pj-r .t{flex:1;min-width:0;text-align:left;background:none;border:0;color:inherit;font:inherit;padding:6px 0;cursor:pointer}
.pj-r .t b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px}
.pj-r .t small{color:var(--muted);font-size:12px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pj-r .btn{padding:8px 10px;font-size:13px;white-space:nowrap}
.pj-mini{position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:44;display:flex;gap:6px;align-items:center;background:var(--ink);color:var(--bg);border-radius:14px;padding:6px 6px 6px 12px;box-shadow:0 8px 28px rgba(0,0,0,.35);max-width:760px;margin:0 auto}
.pj-mini .lv{flex:1;min-width:0;font-size:13px;line-height:1.25;cursor:pointer;background:none;border:0;color:inherit;text-align:left;padding:4px 0;font-family:inherit}
.pj-mini .lv b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px}
.pj-mini .lv i{font-style:normal;color:#e05a4f;font-weight:700;margin-right:4px}
.pj-mini button.mb{min-width:44px;height:40px;border-radius:10px;border:0;background:rgba(127,127,127,.25);color:inherit;font:600 15px/1 inherit;font-family:inherit;cursor:pointer;padding:0 10px}
.pj-mini button.mb.pri{background:var(--accent);color:var(--accent-ink)}
body.pj-has-mini{padding-bottom:70px}
body.pj-has-mini .toast{bottom:calc(86px + env(safe-area-inset-bottom,0px))}
.pj-top .ttl{min-width:140px}
.row{touch-action:manipulation}
@media (max-width:560px){.pj-now{grid-template-columns:120px minmax(0,1fr)}}
`; document.head.appendChild(st); })();

/* Divide la letra en diapositivas: por sección y párrafo, máx. 4 líneas */
function pjSlides(song){
  const body=(song&&song.body&&song.body.trim())?song.body:(song&&song.bodyPro)||'';
  const out=[]; let label='', block=[];
  const flush=()=>{ if(!block.length) return; const n=Math.ceil(block.length/4), size=Math.ceil(block.length/n);
    for(let i=0;i<block.length;i+=size) out.push({label,text:block.slice(i,i+size).join('\n')}); block=[]; };
  for(const L of parseSong(body)){
    if(L.type==='sec'){ flush(); label=L.text; continue; }
    if(L.type==='gap'){ flush(); continue; }
    if(L.chordOnly) continue; const ly=L.lyric.replace(/\s+/g,' ').trim(); if(ly) block.push(ly);
  }
  flush(); return out;
}
function pjSong(){ return S.songs.get(PJ.songIds[PJ.si]); }
/* Agrega una canción a la lista en vivo (después de la actual) y, si se pide, la proyecta ya */
function pjAdd(id,show){
  if(!S.songs.has(id)) return; let i=PJ.songIds.indexOf(id);
  if(i<0){ i=Math.min(PJ.si+1,PJ.songIds.length); PJ.songIds.splice(i,0,id); pjPersist(); }
  PJ.si=i; if(show){ if(pjSlides(pjSong()).length) pjShow(0); else toast('Esa canción no tiene letra para proyectar.'); }
}
/* Versiones: en la consola sale una fila por canción y sus versiones como botoncitos de tono */
function pjIsVer(s){ return !!(s&&s.versionOf&&S.songs.has(s.versionOf)); }
function pjVMap(){ const m=new Map(); for(const x of S.songs.values()) if(pjIsVer(x)){ let a=m.get(x.versionOf); if(!a) m.set(x.versionOf,a=[]); a.push(x); } return m; }
function pjVChips(s,vm){ const v=(vm||pjVMap()).get(s.id); if(!v||!v.length) return ''; return `<span class="pj-vch">${v.map(x=>{ const k=songKey(x); return `<span role="button" data-act="pj-peek" data-id="${esc(x.id)}" title="Versión: ${esc(x.title)}">${k?esc(keyText(k)):'v'}</span>`; }).join('')}</span>`; }
function pjFind(q,n){
  const toks=searchTokens(q); if(!toks.length) return [];
  const best=new Map(); for(const s of S.songs.values()){ const m=matchSong(s,toks,'all'); if(!m) continue; const main=pjIsVer(s)?S.songs.get(s.versionOf):s; const o=best.get(main.id); if(!o||m.score>o.m.score) best.set(main.id,{s:main,m}); }
  const out=[...best.values()];
  out.sort((a,b)=>b.m.score-a.m.score||COLL.compare(a.s.title,b.s.title)); return out.slice(0,n||8);
}
/* Acordes que usa una alabanza (para sugerir las que conectan con la que se está cantando) */
const PJ_CH=new WeakMap();
function pjChords(s){ let x=PJ_CH.get(s); if(x) return x; x=new Set(); const re=/\[([^\]]+)\]/g; let m; const b=(s.body||'')+'\n'+(s.bodyPro||''); while((m=re.exec(b))){ const c=parseChord(m[1]); if(c) x.add(c.root+':'+(/^m(?!aj)/.test(c.suf)?'m':'')); } PJ_CH.set(s,x); return x; }
function pjKeyScore(a,b){ if(!a||!b) return 0; const d=((b.idx-a.idx)%12+12)%12; if(a.minor===b.minor&&d===0) return 3; if(a.minor!==b.minor&&((!a.minor&&d===9)||(a.minor&&d===3))) return 2.2; if(a.minor===b.minor&&(d===7||d===5)) return 1.4; return 0; }
function pjSuggest(){
  const cur=pjSong(); if(!cur) return []; const k=songKey(cur), mine=pjChords(cur); const inList=new Set(PJ.songIds);
  const out=[]; for(const s of S.songs.values()){ if(inList.has(s.id)) continue; const ks=pjKeyScore(k,songKey(s)); const ch=pjChords(s); let j=0; if(mine.size&&ch.size){ let n=0; for(const c of ch) if(mine.has(c)) n++; j=n/new Set([...mine,...ch]).size; }
    const sc=ks+j*3; if(sc>=1.2) out.push({s,sc,ks,j}); }
  out.sort((a,b)=>(isSung(a.s.id)?1:0)-(isSung(b.s.id)?1:0)||b.sc-a.sc||COLL.compare(a.s.title,b.s.title)); return out.slice(0,10);
}
function pjKeyQuery(q){ const t=q.trim(); if(!/^([A-Ga-g]|do|re|mi|fa|sol|la|si)(#|b|♯|♭)?\s*(m|menor)?$/i.test(t)) return null; return parseKey(t.replace(/\s*menor$/i,'m')); }
function pjSugHtml(){
  const cur=pjSong(); const L=pjSuggest(); if(!cur) return ''; const k=songKey(cur);
  if(!L.length) return `<p class="muted" style="margin:6px 2px;font-size:13px">Escribe el nombre, una frase o un tono (ej. G, Sol, Em) para buscar.</p>`;
  return `<p class="pj-sug-h">Para seguir desde «${esc(cur.title)}»${k?` · ${esc(keyText(k))}`:''}: alabanzas con los mismos acordes o tonos cercanos</p>`+L.map(({s,ks,j})=>`<div class="pj-r${isSung(s.id)?' sung':''}"><button class="t" data-act="pj-pick" data-id="${esc(s.id)}" title="Tocar: ver sus diapositivas · Doble clic: proyectar"><b>${esc(s.title)}${isSung(s.id)?' <span class="pill sung-pill">✓ Cantada</span>':''}</b><small>${esc(keyText(songKey(s))||'Sin tono')} · ${ks>=3?'mismo tono':ks>=2?'tono relativo':ks>0?'tono vecino':'acordes parecidos'}${j?` · ${Math.round(j*100)}% acordes iguales`:''}</small></button><button class="btn pri" data-act="pj-go" data-id="${esc(s.id)}">${ICON.screen}Proyectar</button></div>`).join('');
}
function pjResHtml(sug){
  if(!PJ.q.trim()) return sug?pjSugHtml():'';
  const kq=pjKeyQuery(PJ.q); if(kq){ const L=[...S.songs.values()].filter(s=>{ const k=songKey(s); return k&&k.idx===kq.idx&&k.minor===kq.minor; }).sort((a,b)=>(isSung(a.id)?1:0)-(isSung(b.id)?1:0)||COLL.compare(a.title,b.title)).slice(0,20);
    return `<p class="pj-sug-h">Alabanzas en ${esc(keyText(kq))} (${L.length})</p>`+L.map(s=>`<div class="pj-r${isSung(s.id)?' sung':''}"><button class="t" data-act="pj-pick" data-id="${esc(s.id)}"><b>${esc(s.title)}${isSung(s.id)?' <span class="pill sung-pill">✓ Cantada</span>':''}</b><small>${esc(keyText(songKey(s)))}</small></button><button class="btn pri" data-act="pj-go" data-id="${esc(s.id)}">${ICON.screen}Proyectar</button></div>`).join(''); }
  const r=pjFind(PJ.q); if(!r.length) return '<p class="muted" style="margin:6px 2px;font-size:13px">Sin resultados.</p>';
  return r.map(({s,m})=>`<div class="pj-r${isSung(s.id)?' sung':''}"><button class="t" data-act="pj-pick" data-id="${esc(s.id)}" title="Tocar: ver sus diapositivas · Doble clic: proyectar"><b>${esc(s.title)}${isSung(s.id)?' <span class="pill sung-pill">✓ Cantada</span>':''}</b><small>${m.line?esc(m.line):esc(keyText(songKey(s)))}</small></button><button class="btn pri" data-act="pj-go" data-id="${esc(s.id)}">▶ Proyectar</button></div>`).join('');
}

/* Lista de hoy suelta (sin programa): se guarda en este equipo y se conserva al salir del en vivo, hasta vaciarla o 24 h después del último cambio */
const PJ_LKEY='vdn-lista-hoy';
function pjListLoad(){ try{ const o=JSON.parse(localStorage.getItem(PJ_LKEY)||'null'); if(!o||!Array.isArray(o.ids)||Date.now()-(+o.t||0)>24*3600_000) return []; return o.ids.filter(id=>S.songs.has(id)); }catch{ return []; } }
function pjListSave(){ if(PJ.programId) return; try{ const ids=PJ.songIds||[]; const prev=localStorage.getItem(PJ_LKEY); const o=prev?JSON.parse(prev):null; if(o&&JSON.stringify(o.ids)===JSON.stringify(ids)) return; if(ids.length) localStorage.setItem(PJ_LKEY,JSON.stringify({ids,t:Date.now()})); else localStorage.removeItem(PJ_LKEY); }catch{} }
function pjListClear(){ if(!confirm('¿Vaciar la Lista de hoy?')) return; PJ.songIds=[]; PJ.si=0; PJ.sel=new Set(); try{ localStorage.removeItem(PJ_LKEY); }catch{} pjRender(true); }
function openProj(opt){
  if(!S.canWrite) return;
  if(opt.live){ /* Culto en vivo: abre la consola directo (con el programa de hoy si existe) */
    const today=new Date(Date.now()-5*3600_000).toISOString().slice(0,10); const tp=[...S.programs.values()].find(p=>p.date===today&&!p._shared);
    PJ.programId=tp?tp.id:null; PJ.songIds=tp?(tp.items||[]).map(it=>it.songId).filter(id=>S.songs.has(id)):pjListLoad(); PJ.tab=PJ.tab||'songs';
    PJ.si=0; PJ.open=true; PJ.min=false; PJ.q=''; PJ.peek=null; const r=PJ.remote; if(r&&r.songId){ const i=PJ.songIds.indexOf(r.songId); if(i>=0) PJ.si=i; }
    if(typeof bbLoad==='function') bbLoad(); if(typeof msLoadList==='function') msLoadList();
    pjConnect(); pjRender(true); if(typeof keepAwake==='function') keepAwake(true); return; }
  if(PJ.open&&opt.songId){ pjAdd(opt.songId,!!opt.show); if(!opt.stayMin) PJ.min=false; pjRender(true); return; }
  if(opt.programId){ const p=S.programs.get(opt.programId); PJ.programId=opt.programId; PJ.songIds=(p?.items||[]).map(it=>it.songId).filter(id=>S.songs.has(id)); }
  else { PJ.programId=null; const L=pjListLoad(); PJ.songIds=L.includes(opt.songId)?L:[...L,opt.songId]; PJ.si=PJ.songIds.indexOf(opt.songId); }
  if(!PJ.songIds.length) return;
  PJ.si=opt.songId&&!opt.programId?Math.max(0,PJ.songIds.indexOf(opt.songId)):0; PJ.open=true; PJ.min=false; PJ.q='';
  const r=PJ.remote; if(r&&r.songId){ const i=PJ.songIds.indexOf(r.songId); if(i>=0) PJ.si=i; }
  pjConnect(); pjRender(true); if(typeof keepAwake==='function') keepAwake(true);
}
function closeProj(){ PJ.open=false; PJ.min=false; document.body.classList.remove('pj-has-mini'); $('#proj-root').innerHTML=''; if(typeof render==='function'&&V.view==='song') render(); if(PJ.ws){ PJ.ws.onclose=null; try{ PJ.ws.close(); }catch{} PJ.ws=null; } clearTimeout(PJ.timer); if(!V.live&&typeof keepAwake==='function') keepAwake(false); }

function pjConnect(){
  if(PJ.ws&&PJ.ws.readyState<2) return;
  const url=vdnWsUrl();
  let ws; try{ ws=new WebSocket(url); }catch{ return pjLater(); }
  PJ.ws=ws;
  ws.onopen=()=>{ PJ.retry=0; PJ.online=true; pjRender(); };
  ws.onmessage=ev=>{ if(ev.data==='pong') return; try{ const d=JSON.parse(ev.data); if(d._ver) return; if(d._sung){ setSung(d._sung); return; } if(d._style){ PJ.style=d._style; if(PJ.open&&!PJ.min) pjRender(); return; } PJ.remote=d; pjRender(); }catch{} };
  ws.onclose=()=>{ PJ.online=false; if(PJ.open){ pjRender(); pjLater(); } };
  ws.onerror=()=>{ try{ ws.close(); }catch{} };
}
function pjLater(){ if(!PJ.open) return; PJ.retry=Math.min(PJ.retry+1,5); clearTimeout(PJ.timer); PJ.timer=setTimeout(pjConnect,500*2**PJ.retry); }
setInterval(()=>{ if(PJ.ws&&PJ.ws.readyState===1) PJ.ws.send('ping'); },25000);

async function pjSend(st){
  const prev=PJ.remote; PJ.remote={...st,by:S.user?.name||'',at:Date.now()}; pjRender();
  try{ const r=await api('/api/proyector',{method:'POST',body:JSON.stringify(st)}); PJ.remote=r; pjRender(); }
  catch(e){ PJ.remote=prev; pjRender(); if(e.message==='auth'){ closeProj(); lostAuth(); } else toast('No se pudo cambiar la pantalla. Revisa el internet.'); }
}
function pjShow(i,sub){
  const s=pjSong(); if(!s) return; const sl=pjSlides(s); if(!sl[i]) return;
  const st=obsStepOn(); const n=st?obsChunks(sl[i].text).length:1; const k=sub==null?0:sub<0?n-1:Math.min(sub,n-1);
  pjSend({mode:'text',title:s.title,text:sl[i].text,label:sl[i].label,songId:s.id,programId:PJ.programId,idx:i,total:sl.length,sub:k,subs:st?n:0});
}
function pjStep(d){
  const r=PJ.remote, s=pjSong(); if(!s) return; const n=pjSlides(s).length;
  const here=r&&r.mode==='text'&&r.songId===s.id;
  if(!here){ return pjShow(d>0?0:Math.max(0,n-1),d>0?0:-1); }
  if(obsStepOn()){ const cur=pjSlides(s)[r.idx]; const cn=cur?obsChunks(cur.text).length:1; const k=(r.sub||0)+d; if(k>=0&&k<cn) return pjSend({...r,sub:k,subs:cn}); }
  const i=r.idx+d;
  if(i>=0&&i<n) return pjShow(i,d>0?0:-1);
  const j=PJ.si+(d>0?1:-1);
  if(j>=0&&j<PJ.songIds.length){ PJ.si=j; const m=pjSlides(pjSong()).length; pjRender(true); return pjShow(d>0?0:Math.max(0,m-1),d>0?0:-1); }
}
async function pjNav(d){ const r=PJ.remote||{};
  if(r.mode==='text'&&r.media){ await mdStep(d); return; }
  if(r.mode==='text'&&r.label==='Nota'&&PJ.tab==='txt'){ const sl=pjTxtSlides(); const i=(r.idx||0)+d; if(i>=0&&i<sl.length) pjTxtShow(i); return; }
  if(r.mode==='text'&&(r.bible||r.sermon)){ try{ PJ.remote=await api('/api/proyector/nav',{method:'POST',body:JSON.stringify({d,kind:r.bible?'item':'scroll'})}); if(r.bible&&PJ.remote.bible&&typeof BB!=='undefined'){ BB.b=PJ.remote.bible.b; BB.c=PJ.remote.bible.c; BB.v=PJ.remote.bible.v; } if(r.sermon&&PJ.remote.sermon&&typeof MS!=='undefined'){ MS.p=PJ.remote.sermon.p; MS.part=PJ.remote.sermon.part||0; } pjRender(); }catch{ toast('No se pudo cambiar.'); } return; }
  pjStep(d); }
function pjMode(m){ const r=PJ.remote||{}; if(r.mode===m) m='text'; if(m==='text'&&!r.text){ return pjShow(0); } pjSend({...r,mode:m}); }


/* Íconos grandes de las pestañas de Culto en vivo */
const PJ_TAB_IC=(()=>{ const sv=d=>`<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  return { songs:sv('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
    bible:sv('<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v16H6.5A1.5 1.5 0 0 0 5 20.5z"/><path d="M5 20.5A1.5 1.5 0 0 0 6.5 22H19v-3"/><path d="M12 7v7M9.5 9.5h5"/>'),
    msg:sv('<path d="M12 22V6"/><path d="M12 9c-3-.3-4.8-2.3-4.8-5 3 .3 4.8 2.3 4.8 5z"/><path d="M12 9c3-.3 4.8-2.3 4.8-5-3 .3-4.8 2.3-4.8 5z"/><path d="M12 13.5c-3-.3-4.8-2.3-4.8-5 3 .3 4.8 2.3 4.8 5z"/><path d="M12 13.5c3-.3 4.8-2.3 4.8-5-3 .3-4.8 2.3-4.8 5z"/><path d="M12 18c-3-.3-4.8-2.3-4.8-5 3 .3 4.8 2.3 4.8 5z"/><path d="M12 18c3-.3 4.8-2.3 4.8-5-3 .3-4.8 2.3-4.8 5z"/><path d="M12 6c-1.3-1.2-1.3-3 0-4.2 1.3 1.2 1.3 3 0 4.2z"/>'),
    txt:sv('<path d="M4 6h16M4 11h16M4 16h10"/><path d="M17 15l3 3-3 3"/>'),
    media:sv('<rect x="3" y="4" width="18" height="14" rx="2"/><circle cx="8.5" cy="9" r="1.8"/><path d="M21 15l-5-5-9 8"/>'),
    gfx:sv('<rect x="2" y="13" width="20" height="7" rx="2"/><path d="M6 16.5h8"/><path d="M5 9V4h14v5M12 4v5"/>') }; })();
/* ---------- Medios: PowerPoint, PDF e imágenes ---------- */
const PJ_MD_ACCEPT='video/mp4,video/webm,video/quicktime,.mp4,.m4v,.mov,.webm,.ppt,.pptx,.pps,.ppsx,.pptm,.odp,.pdf,.jpg,.jpeg,.png,.webp,.gif,image/*,application/pdf';
/* Mientras haya archivos convirtiéndose, se consulta el estado cada 2 segundos */
function pjMediaPoll(){ clearTimeout(PJ.mpt); if(!(PJ.mlist||[]).some(m=>m.status==='converting')) return;
  PJ.mpt=setTimeout(async()=>{ try{ const L=(await api('/api/medios')).medios||[]; const was=new Map((PJ.mlist||[]).map(m=>[m.id,m.status])); const upk=(PJ.mlist||[]).filter(m=>m.status==='uploading'), tl=new Map((PJ.mlist||[]).filter(m=>m.thumbLocal).map(m=>[m.id,m.thumbLocal])); PJ.mlist=[...L.map(m=>tl.has(m.id)?{...m,thumbLocal:tl.get(m.id)}:m),...upk];
    for(const m of L){ if(was.get(m.id)==='converting'&&m.status==='ready') toast(m.kind==='video'?`✓ "${m.title}" listo para proyectar.`:`✓ "${m.title}" listo para proyectar (${m.pages} ${m.pages===1?'pantalla':'pantallas'}).`); if(was.get(m.id)==='converting'&&m.status==='error') toast(`⚠ "${m.title}": ${m.msg||'no se pudo convertir'}`); }
    if(PJ.open&&PJ.tab==='media') pjRender(); }catch{} pjMediaPoll(); },2000); }
async function pjMediaLoad(){ if(PJ.mloading) return; PJ.mloading=true; try{ const upk=(PJ.mlist||[]).filter(m=>m.status==='uploading'); PJ.mlist=[...((await api('/api/medios')).medios||[]),...upk]; }catch{ PJ.mlist=PJ.mlist||[]; } PJ.mloading=false; if(PJ.open&&PJ.tab==='media') pjRender(); pjMediaPoll(); }
const pjMdIcon=k=>k==='video'?'🎬':k==='ppt'?'📊':k==='pdf'?'📄':'🖼️';
const pjDur=s=>{ s=Math.max(0,Math.round(s||0)); const h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=String(s%60).padStart(2,'0'); return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`; };
function pjMediaLib(){
  if(!PJ.mlist){ pjMediaLoad(); return '<p class="pj-sug-h">Cargando…</p>'; }
  const q=(typeof msNorm==='function'?msNorm(PJ.mdq||''):(PJ.mdq||'').toLowerCase()).trim();
  const L=q?PJ.mlist.filter(m=>(typeof msNorm==='function'?msNorm(m.title):m.title.toLowerCase()).includes(q)):PJ.mlist;
  return `<div class="pjw-q pjmd-up"><label class="btn pri" style="width:100%;justify-content:center;cursor:pointer">＋ Subir video, PPT, PDF o imagen<input type="file" id="pjmd-up" multiple accept="${PJ_MD_ACCEPT}" hidden></label>
      <label class="pjmd-keep" title="Si no lo marcas, el archivo es solo para proyectar en este culto"><input type="checkbox" id="pjmd-keep" ${PJ.mkeep?'checked':''}> ☁ Guardar en la nube para usarlo otra vez</label>
      <small class="pjmd-note">${PJ.mkeep?'Lo que subas quedará guardado hasta que lo borres.':'Lo que subas es <b>solo para proyectar</b>: se borra solo al cerrar sesión (en la PC, al cerrar el programa) o a las 12 horas.'}</small>${PJ.mup?`<small class="pjmd-prog">${esc(PJ.mup)}</small>`:''}</div>
    ${PJ.mlist.length>6?`<div class="pjw-q"><input id="pjmd-q" type="search" placeholder="Buscar archivo" value="${esc(PJ.mdq||'')}" autocomplete="off"></div>`:''}
    ${PJ.mlist.length>1&&!q?'<div class="pjmd-hint">Arrastra para ordenar (en el teléfono: mantén presionado). Al terminar un archivo, “Siguiente” pasa al de abajo.</div>':''}
    <div class="pjw-scroll" id="pjmd-list">${L.map(m=>`<div class="pjw-row pjmd-row${PJ.mid===m.id?' sel':''}" data-act="pjmd-open" data-id="${esc(m.id)}" role="button" tabindex="0">${m.status==='uploading'?`<span class="pjmd-th pjmd-up-th">${m.thumb?`<img src="${esc(m.thumb)}" alt="">`:pjMdIcon(m.kind)}<i class="pjmd-bar"><b data-upb="${m.id}" style="width:${Math.round((m.pct||0)*100)}%"></b></i></span>`:m.status==='converting'?'<span class="pjmd-th pjmd-wait">⏳</span>':m.status==='error'?'<span class="pjmd-th pjmd-wait">⚠</span>':`<img class="pjmd-th" src="${m.thumbLocal&&m.status!=='ready'?esc(m.thumbLocal):`/medio/${esc(m.id)}/t/1.jpg`}" alt="" loading="lazy" onerror="this.outerHTML='<span class=&quot;pjmd-th pjmd-wait&quot;>${pjMdIcon(m.kind)}</span>'">`}<span class="t" style="text-transform:none">${esc(m.title)}<small>${m.status==='uploading'?`<span data-upp="${m.id}">${esc(m.note||`Subiendo… ${Math.round((m.pct||0)*100)}%`)}</span>`:m.status==='converting'?(m.kind==='video'?'⏳ Preparando el video…':'Convirtiendo… (puede tardar un poco)'):m.status==='error'?`<span style="color:var(--danger)">No se pudo convertir</span>`:`${pjMdIcon(m.kind)} ${m.kind==='video'?'Video'+(m.dur?' · '+pjDur(m.dur):''):m.kind==='ppt'?'PowerPoint':m.kind==='pdf'?'PDF':'Imagen'}${m.pages>1?` · ${m.pages} ${m.kind==='pdf'?'páginas':'diapositivas'}`:''}${m.temp?' · <span class="pjmd-tmp" title="Se borra al cerrar sesión">⏳ temporal</span>':''}`}</small></span>${PJ.mdel===m.id?`<span class="pjmd-del"><button class="btn sm danger" data-act="pjmd-del-yes" data-id="${esc(m.id)}">Borrar</button><button class="btn sm" data-act="pjmd-del-no">No</button></span>`:`<button class="pjmd-x" data-act="pjmd-del" data-id="${esc(m.id)}" title="Borrar" aria-label="Borrar">✕</button>`}</div>`).join('')||`<p class="pj-sug-h" style="padding:12px">${PJ.mlist.length?'Sin resultados.':'Aún no hay archivos. Sube un PowerPoint, un PDF o imágenes: cada diapositiva o página se convierte en una pantalla.'}</p>`}</div>`;
}
function pjMediaCenter(r){
  const m=(PJ.mlist||[]).find(x=>x.id===PJ.mid)||(PJ.mlist||[])[0]; if(m&&!PJ.mid) PJ.mid=m.id;
  if(!m) return `<section class="pjw-sl"><div class="pjw-h">Medios</div><p class="pj-empty" style="padding:16px">Sube un archivo a la izquierda (PowerPoint, PDF, JPG o PNG).</p></section>`;
  if(m.status==='uploading'||(m.kind==='video'&&m.status==='converting')){ const pc=Math.round((m.pct||(m.status==='converting'?1:0))*100), th=m.thumb||m.thumbLocal;
    return `<section class="pjw-sl"><div class="pjw-h"><span style="text-transform:none;letter-spacing:0;font-size:13px;color:var(--ink)">${pjMdIcon(m.kind)} ${esc(m.title)}</span></div><div class="pjw-scroll" id="pj-body"><div class="pjv">
      <div class="pjv-poster">${th?`<img src="${esc(th)}" alt="">`:''}<span>${m.status==='uploading'?'⬆ Subiendo…':'⏳ Preparando…'}</span></div>
      <div class="pjv-up"><i class="pjmd-bar big"><b data-upb="${m.id}" style="width:${pc}%"></b></i><b data-upp="${m.id}">${m.status==='uploading'?esc(m.note||`Subiendo… ${pc}%`):'Preparando el video… (unos segundos)'}</b></div>
      <p class="pjv-note">Podrás proyectarlo en cuanto termine. Mientras tanto puedes seguir usando la consola.</p></div></div></section>`; }
  if(m.status==='converting') return `<section class="pjw-sl"><div class="pjw-h">${pjMdIcon(m.kind)} ${esc(m.title)}</div><p class="pj-empty" style="padding:16px">⏳ Convirtiendo ${m.kind==='ppt'?'el PowerPoint':'el archivo'} en pantallas… Un PowerPoint grande puede tardar hasta un par de minutos. Puedes seguir usando la consola.</p></section>`;
  if(m.status==='error') return `<section class="pjw-sl"><div class="pjw-h">${pjMdIcon(m.kind)} ${esc(m.title)}</div><p class="pj-empty" style="padding:16px;color:var(--danger)">⚠ ${esc(m.msg||'No se pudo convertir este archivo.')}</p><p class="pj-empty" style="padding:0 16px">Puedes borrarlo e intentar de nuevo, o guardarlo como PDF desde PowerPoint y subir el PDF.</p></section>`;
  if(m.kind==='video') return pjVidCenter(m,r);
  const on=r&&r.mode==='text'&&r.media&&r.media.id===m.id?r.media.n:0;
  return `<section class="pjw-sl"><div class="pjw-h"><span style="text-transform:none;letter-spacing:0;font-size:13px;color:var(--ink)">${pjMdIcon(m.kind)} ${esc(m.title)}</span><span class="sp"></span><span>${m.pages} ${m.pages===1?'pantalla':'pantallas'}</span>${mdNeighbor(m.id,1)?`<button class="btn sm" data-act="pjmd-next" title="Proyectar el siguiente archivo de la lista" style="margin-left:8px;text-transform:none;letter-spacing:0">Siguiente archivo ▶</button>`:''}</div>
    ${on?pjZoomStage(m,on):''}
    <div class="pjw-scroll pjmd-grid" id="pj-body">${Array.from({length:m.pages},(_,k)=>k+1).map(n=>`<button class="pjmd-sl" data-act="pjmd-show" data-n="${n}" aria-current="${on===n}" title="Proyectar ${n}"><img src="/medio/${esc(m.id)}/t/${n}.jpg" alt="" loading="lazy"><span>${n}</span></button>`).join('')}</div></section>`;
}
/* ---------- Video: se reproduce en el proyector con sonido; aquí se controla ---------- */
function pjVidCur(r){ r=r||PJ.remote||{}; return r.mode==='text'&&r.media&&r.media.kind==='video'?r.media:null; }
function pjVidPos(md){ const v=md&&md.v; if(!v) return 0; let t=(v.t||0)+(v.play?Math.max(0,(Date.now()-(v.at||Date.now()))/1000):0); const d=pjVidDur(md.id); if(d) t=v.loop?t%d:Math.min(t,d); return t; }
function pjVidDur(id){ const m=(PJ.mlist||[]).find(x=>x.id===id); if(m&&m.dur) return m.dur; PJ.vdur=PJ.vdur||{}; if(PJ.vdur[id]) return PJ.vdur[id];
  if(!PJ.vdurAsk||!PJ.vdurAsk[id]){ PJ.vdurAsk={...(PJ.vdurAsk||{}),[id]:1}; const v=document.createElement('video'); v.preload='metadata'; v.muted=true; v.onloadedmetadata=()=>{ if(isFinite(v.duration)){ PJ.vdur[id]=v.duration; if(PJ.open&&PJ.tab==='media') pjRender(); } v.removeAttribute('src'); v.load(); }; v.src='/medio/'+id+'/video'; }
  return 0; }
function pjVidCenter(m,r){ if(!PJ.scrs&&!PJ.scrsAsk){ PJ.scrsAsk=1; pjScrLoad().then(()=>{ PJ.scrsAsk=0; pjSndPaint(); }); } const md=pjVidCur(r), on=md&&md.id===m.id, v=on?md.v||{}:{}, d=pjVidDur(m.id), pos=on?pjVidPos(md):0; PJ.vol=PJ.vol==null?1:PJ.vol;
  return `<section class="pjw-sl"><div class="pjw-h"><span style="text-transform:none;letter-spacing:0;font-size:13px;color:var(--ink)">🎬 ${esc(m.title)}</span><span class="sp"></span>${m.temp?`<button class="btn sm" data-act="pjmd-keep" data-id="${esc(m.id)}" title="Guardarlo en la nube para usarlo otra vez" style="text-transform:none;letter-spacing:0">☁ Guardar en la nube</button>`:'<span style="text-transform:none;letter-spacing:0">☁ Guardado</span>'}${mdNeighbor(m.id,1)?`<button class="btn sm" data-act="pjmd-next" style="margin-left:8px;text-transform:none;letter-spacing:0">Siguiente archivo ▶</button>`:''}</div>
    <div class="pjw-scroll" id="pj-body"><div class="pjv">
      <div class="pjv-prev"><video id="pjv-prev" data-id="${esc(m.id)}" src="/medio/${esc(m.id)}/video" poster="/medio/${esc(m.id)}/t/1.jpg" controls playsinline preload="metadata" ${PJ.pvMuted===false&&!on?'':'muted'}></video><span class="pjv-tag">${on?(v.play?'🔴 En pantalla · ▶ reproduciendo':'🔴 En pantalla · ⏸ en pausa'):'Vista previa · no está en pantalla'}</span></div>
      <div class="pjv-ctl"><button class="btn" data-act="pjv-jump" data-d="-10" title="Atrás 10 segundos">⏪ 10 s</button><button class="btn" data-act="pjv-jump" data-d="10" title="Adelante 10 segundos">10 s ⏩</button>${on?`<button class="btn" data-act="pjv-off" title="Quitar el video de la pantalla del templo">⏹ Quitar de la pantalla</button>`:`<button class="btn pri" data-act="pjv-from" style="min-width:240px">📺 Mandar a la pantalla desde <b id="pjv-from-t">${pjDur(PJ.pv&&PJ.pv.id===m.id?PJ.pv.t:0)}</b></button>`}</div>
      <p class="pjv-note" style="margin-top:-4px">${on?'<b>Un solo control:</b> lo que hagas en este video (▶ reproducir, ⏸ pausa, adelantar o atrasar con la barra) pasa al instante a la pantalla del templo.':'Busca aquí el punto que quieras (la vista previa no suena en el templo) y toca «Mandar a la pantalla» para que empiece justo ahí.'}</p>
      ${m.temp?'<p class="pjv-note">⏳ Este video es <b>solo para proyectar</b>: se borra solo al cerrar sesión (en la PC, al cerrar el programa). Si lo quieres para otra vez, toca «☁ Guardar en la nube».</p>':''}
      <div class="pjv-ctl"><label class="pjv-vol">🔊 Volumen en el templo <input type="range" id="pjv-vol" min="0" max="100" step="5" value="${Math.round((on&&v.vol!=null?v.vol:PJ.vol)*100)}"></label>
        <label><input type="checkbox" id="pjv-loop" ${(on?v.loop:PJ.vloop)?'checked':''}> 🔁 Repetir</label>
        <label>Al terminar: <select id="pjv-end"><option value="logo" ${PJ.vend!=='black'&&PJ.vend!=='stay'?'selected':''}>Mostrar el logo</option><option value="black" ${PJ.vend==='black'?'selected':''}>Pantalla negra</option><option value="stay" ${PJ.vend==='stay'?'selected':''}>Quedarse en el último cuadro</option></select></label></div>
      ${pjSndHtml()}
    </div></div></section>`; }
/* Vista previa del video: se conserva el punto y si estaba sonando aunque la consola se vuelva a dibujar */
document.addEventListener('timeupdate',e=>{ const v=e.target; if(v.id!=='pjv-prev'||!v._pvReady) return; PJ.pv={id:v.dataset.id,t:v.currentTime,play:!v.paused}; const l=document.getElementById('pjv-from-t'); if(l) l.textContent=pjDur(v.currentTime); },true);
['play','pause','seeked'].forEach(ev=>document.addEventListener(ev,e=>{ const v=e.target; if(v.id!=='pjv-prev'||!v._pvReady) return; PJ.pv={id:v.dataset.id,t:v.currentTime,play:!v.paused}; const l=document.getElementById('pjv-from-t'); if(l) l.textContent=pjDur(v.currentTime); },true));
document.addEventListener('volumechange',e=>{ if(e.target.id==='pjv-prev') PJ.pvMuted=e.target.muted; },true);
new MutationObserver(()=>{ const v=document.getElementById('pjv-prev'); if(!v||v._pvDone) return; v._pvDone=1; if(pjPvLinked(v)){ v._pvReady=true; const f=()=>{ PJ.pvUser=0; pjPvFollow(); }; if(v.readyState>=1) f(); else v.addEventListener('loadedmetadata',f,{once:true}); return; } const st=PJ.pv; if(!(st&&st.id===v.dataset.id)){ v._pvReady=true; return; } { const go=()=>{ try{ v.currentTime=st.t; }catch{} if(st.play) v.play().catch(()=>{}); setTimeout(()=>{ v._pvReady=true; },300); }; if(v.readyState>=1) go(); else v.addEventListener('loadedmetadata',go,{once:true}); } }).observe(document.documentElement,{childList:true,subtree:true});
async function pjVidFrom(){ const pv=document.getElementById('pjv-prev'); const m=(PJ.mlist||[]).find(x=>x.id===(pv&&pv.dataset.id)); if(!m) return; const t=pv?pv.currentTime:0; const md=pjVidCur();
  PJ.vendAt=null; await pjVidSend(m,md&&md.id===m.id?{...(md.v||{}),t,play:true}:{play:true,t,vol:PJ.vol??1,loop:!!PJ.vloop}); toast('📺 En pantalla desde '+pjDur(t)); pjRender(); }
/* Un solo control: con el video en pantalla, lo que se haga en la vista previa pasa a la pantalla, y si otro equipo lo cambia, la vista previa lo sigue */
function pjPvLinked(v){ const md=pjVidCur(); return md&&v&&md.id===v.dataset.id?md:null; }
function pjPvProg(v,fn){ v._prog=(v._prog||0)+1; try{ fn(); }catch{} setTimeout(()=>{ v._prog=Math.max(0,(v._prog||1)-1); },450); }
let pjPvT=0;
['play','pause','seeked'].forEach(ev=>document.addEventListener(ev,e=>{ const v=e.target; if(v.id!=='pjv-prev'||!v._pvReady||v._prog||v.ended||!v.isConnected) return; const md=pjPvLinked(v); if(!md||PJ.mid!==md.id) return;
  PJ.pvUser=Date.now(); clearTimeout(pjPvT); pjPvT=setTimeout(async()=>{ if(!v.isConnected||!pjPvLinked(v)||PJ.mid!==md.id) return; const m=(PJ.mlist||[]).find(x=>x.id===md.id); if(!m) return; const cur=pjVidCur()||md; PJ.vendAt=null;
    await pjVidSend(m,{...(cur.v||{}),t:v.currentTime,play:!v.paused&&!v.ended}); const tg=document.querySelector('.pjv-tag'); if(tg) tg.textContent=!v.paused?'🔴 En pantalla · ▶ reproduciendo':'🔴 En pantalla · ⏸ en pausa'; },160); },true));
function pjPvFollow(){ pjPvSound(); const v=document.getElementById('pjv-prev'); const md=pjPvLinked(v); if(md&&v&&!v.muted){ v.muted=true; } { const tg=document.querySelector('.pjv-tag'); if(tg&&md) tg.textContent=md.v&&md.v.play?'🔴 En pantalla · ▶ reproduciendo':'🔴 En pantalla · ⏸ en pausa'; } if(!md||v.seeking||v._prog||Date.now()-(PJ.pvUser||0)<2500||v.readyState<1) return;
  const pos=pjVidPos(md), play=!!(md.v&&md.v.play); if(Math.abs(v.currentTime-pos)>1) pjPvProg(v,()=>{ v.currentTime=pos; });
  if(play&&v.paused&&!(pjVidDur(md.id)&&pos>=pjVidDur(md.id)-0.3)) pjPvProg(v,()=>{ v.play().catch(()=>{}); }); else if(!play&&!v.paused) pjPvProg(v,()=>{ v.pause(); }); }
setInterval(()=>{ if(PJ.open&&PJ.tab==='media') pjPvFollow(); },700);
function pjVidSyncPrev(){ const md=pjVidCur(), pv=document.getElementById('pjv-prev'); if(!md||!pv) return; try{ pv.currentTime=pjVidPos(md); }catch{} if(md.v&&md.v.play) pv.play().catch(()=>{}); else pv.pause(); }
/* ---- ¿Por dónde sale el sonido del video? ---- */
PJ.vsnd=(()=>{ try{ return JSON.parse(localStorage.getItem('vdn-vsnd')||'null')||{m:'auto',ids:[]}; }catch{ return {m:'auto',ids:[]}; } })();
function pjSndSave(){ try{ localStorage.setItem('vdn-vsnd',JSON.stringify(PJ.vsnd)); }catch{} }
async function pjScrLoad(){ try{ PJ.scrs=(await api('/api/proyector/pantallas')).pantallas||[]; }catch{ PJ.scrs=PJ.scrs||[]; } }
setInterval(async()=>{ if(!(PJ.open&&PJ.tab==='media'&&document.getElementById('pjv-snd'))) return; const before=JSON.stringify(PJ.scrs||[]); await pjScrLoad(); if(JSON.stringify(PJ.scrs)!==before) pjSndPaint(); },4000);
function pjSndHtml(){ const S2=PJ.vsnd||{m:'auto',ids:[]}, L=PJ.scrs||[];
  const r=(k,t,sub)=>`<label class="pjs-opt"><input type="radio" name="pjsnd" value="${k}" ${S2.m===k?'checked':''}> <span><b>${t}</b>${sub?`<small>${sub}</small>`:''}</span></label>`;
  const rows=L.map(x=>{ const nm=x.name||'Pantalla sin nombre', on=S2.m==='sel'&&(S2.ids||[]).includes(x.id), named=(x.outs||[]).some(o=>o.label);
    return `<div class="pjs-scr${on?' on':''}"><label class="pjs-chk"><input type="checkbox" data-snd-scr="${esc(x.id)}" ${on?'checked':''} ${S2.m==='sel'?'':'disabled'}> <span><b>${esc(nm)}</b><small>${esc(x.info||'')}${x.snd?' · 🔊 suena aquí':''}</small></span></label>
      <div class="pjs-acts">${named?`<select data-snd-sink="${esc(x.id)}" title="Parlante de esa pantalla">${(x.outs||[]).filter(o=>o.label||o.id==='default').map(o=>`<option value="${esc(o.id==='default'?'':o.id)}" ${(x.sink||'')===(o.id==='default'?'':o.id)?'selected':''}>${esc(o.id==='default'?'Predeterminado del equipo: '+(o.label.replace(/^Default - |^Predeterminado - /,'')||'el actual'):o.label)}</option>`).join('')}</select>`:`<button class="btn sm" data-act="pjs-allow" data-id="${esc(x.id)}" title="Para ver los parlantes de ese equipo (PC, TV por HDMI…)">🔎 Ver parlantes</button>`}
        <button class="btn sm ghost" data-act="pjs-ident" data-id="${esc(x.id)}" title="Muestra el nombre en esa pantalla">👁</button><button class="btn sm ghost" data-act="pjs-name" data-id="${esc(x.id)}" title="Ponerle nombre">✏</button></div></div>`; }).join('');
  return `<div class="pjs" id="pjv-snd"><div class="pjs-h">🔊 ¿Por dónde sale el sonido del video?</div>
    ${r('auto','Automático','La primera pantalla que se abrió en cada equipo')}
    ${r('pc','Esta computadora','Suena aquí, en la PC donde manejas (por ejemplo, la PC de la sala de audio conectada a la mesa). Las pantallas quedan sin sonido.')}
    ${r('sel','Elegir pantallas y parlantes','Marca por cuál pantalla suena y elige su parlante: el de la PC o el de la TV / proyector (HDMI).')}
    <div class="pjs-list">${rows||'<p class="pjv-note" style="text-align:left">No hay pantallas abiertas ahora. Abre la pantalla del proyector (o la de la TV) y aparecerá aquí.</p>'}</div></div>`; }
function pjSndPaint(){ const el=document.getElementById('pjv-snd'); if(el) el.outerHTML=pjSndHtml(); }
async function pjSndApply(){ pjSndSave(); pjSndPaint(); const md=pjVidCur(); if(md){ const m=(PJ.mlist||[]).find(x=>x.id===md.id); if(m) await pjVidSend(m,{...(md.v||{}),t:pjVidPos(md)}); } pjPvSound(); }
/* «Esta computadora»: un reproductor invisible suena aquí, al ritmo de la pantalla, aunque cambies de pestaña en la consola */
function pjPvSound(){ const md=pjVidCur(); let a=document.getElementById('pjv-pc'); const want=PJ.open&&md&&PJ.vsnd&&PJ.vsnd.m==='pc';
  if(!want){ if(a){ a.pause(); a.remove(); } return; }
  if(!a){ a=document.createElement('video'); a.id='pjv-pc'; a.preload='auto'; a.playsInline=true; a.style.cssText='position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:-10px;top:-10px'; document.body.appendChild(a); }
  const src='/medio/'+md.id+'/video'; if(a.dataset.id!==md.id){ a.dataset.id=md.id; a.src=src; }
  const v=md.v||{}; a.loop=!!v.loop; a.volume=Math.max(0,Math.min(1,v.vol==null?1:v.vol)); a.muted=false; if(a.readyState<1) return;
  const pos=pjVidPos(md); if(Math.abs(a.currentTime-pos)>0.6) try{ a.currentTime=pos; }catch{}
  if(v.play&&a.paused) a.play().catch(()=>{ toast('Toca cualquier parte de la consola para activar el sonido aquí.'); }); else if(!v.play&&!a.paused) a.pause(); }
setInterval(pjPvSound,600);
document.addEventListener('change',e=>{ const el=e.target; if(!el) return;
  if(el.name==='pjsnd'){ PJ.vsnd={...(PJ.vsnd||{}),m:el.value,ids:(PJ.vsnd&&PJ.vsnd.ids)||[]}; if(el.value==='sel'&&!PJ.vsnd.ids.length&&(PJ.scrs||[])[0]) PJ.vsnd.ids=[PJ.scrs[0].id]; pjSndApply(); }
  else if(el.dataset&&el.dataset.sndScr){ const ids=new Set(PJ.vsnd.ids||[]); el.checked?ids.add(el.dataset.sndScr):ids.delete(el.dataset.sndScr); PJ.vsnd={...PJ.vsnd,ids:[...ids]}; pjSndApply(); }
  else if(el.dataset&&el.dataset.sndSink!=null){ api('/api/proyector/pantallas',{method:'POST',body:JSON.stringify({id:el.dataset.sndSink,sink:el.value})}).then(r=>{ PJ.scrs=r.pantallas||PJ.scrs; toast('🔊 Parlante cambiado'); setTimeout(()=>pjScrLoad().then(pjSndPaint),800); }).catch(()=>toast('No se pudo cambiar el parlante.')); } });
async function pjVidSend(m,v){ v={...v,snd:PJ.vsnd||{m:'auto',ids:[]}}; await pjSend({mode:'text',title:m.title,text:' ',label:'Video',ref:'',songId:null,programId:null,idx:0,total:1,media:{id:m.id,n:1,total:1,title:m.title,kind:'video',v}}); mdRender(); }
async function pjVid(op,val){ const md=pjVidCur(); const m=(PJ.mlist||[]).find(x=>x.id===(md?md.id:PJ.mid)); if(!m) return; const v=md?{...(md.v||{})}:{vol:PJ.vol??1,loop:!!PJ.vloop};
  if(!md){ if(op==='vol') PJ.vol=val; else if(op==='loop') PJ.vloop=val; else if(op==='play'||op==='restart') return pjMediaShow(1); return; }
  const pos=md?pjVidPos(md):0, d=pjVidDur(m.id)||1e9;
  if(op==='play'){ v.play=true; v.t=pos>=d-0.3?0:pos; } else if(op==='pause'){ v.play=false; v.t=pos; } else if(op==='back'){ v.t=Math.max(0,pos-10); } else if(op==='fwd'){ v.t=Math.min(d-0.5,pos+10); } else if(op==='restart'){ v.t=0; v.play=true; }
  else if(op==='seek'){ v.t=Math.max(0,Math.min(d-0.3,val)); } else if(op==='vol'){ v.vol=val; v.t=pos; PJ.vol=val; } else if(op==='loop'){ v.loop=val; v.t=pos; PJ.vloop=val; }
  await pjVidSend(m,v); pjRender(); }
/* Reloj del video: actualiza el tiempo y, al terminar, pasa al logo o a negro */
setInterval(()=>{ if(!PJ.open) return; const md=pjVidCur(); if(!md) return; const pos=pjVidPos(md), d=pjVidDur(md.id);
  if(PJ.tab==='media'){ const t=document.getElementById('pjv-t'), sk=document.getElementById('pjv-seek'); if(t) t.textContent=pjDur(pos); if(sk&&!PJ.vseeking) sk.value=Math.round(pos); }
  if(md.v&&md.v.play&&!md.v.loop&&d&&pos>=d-0.25&&PJ.vendAt!==md.v.at){ PJ.vendAt=md.v.at; const e=PJ.vend||'logo';
    if(e==='stay'){ const m=(PJ.mlist||[]).find(x=>x.id===md.id); if(m) pjVidSend(m,{...md.v,play:false,t:d-0.05}); } else pjMode(e); } },500);
document.addEventListener('input',e=>{ const id=e.target&&e.target.id; if(id==='pjv-seek'){ PJ.vseeking=true; const t=document.getElementById('pjv-t'); if(t) t.textContent=pjDur(+e.target.value); } });
document.addEventListener('change',e=>{ const el=e.target, id=el&&el.id; if(id==='pjv-seek'){ PJ.vseeking=false; pjVid('seek',+el.value); } else if(id==='pjv-vol'){ pjVid('vol',(+el.value)/100); } else if(id==='pjv-loop'){ pjVid('loop',el.checked); } else if(id==='pjv-end'){ PJ.vend=el.value; } else if(id==='pjmd-keep'){ PJ.mkeep=el.checked; pjRender(); } });
/* ---------- Zoom en PDF e imágenes: lo que se ve aquí es lo que ve el templo ---------- */
function pjZCur(){ const r=PJ.remote||{}; const md=r.mode==='text'&&r.media&&r.media.kind!=='video'?r.media:null; if(!md) return null; const k=md.id+':'+md.n; if(PJ.zk!==k||Date.now()-(PJ.zUserAt||0)>1500){ const rz=md.z&&md.z.s>1.01?{...md.z}:{s:1,x:.5,y:.5}; if(PJ.zk!==k||!PJ.z||Math.abs(PJ.z.s-rz.s)>1e-3||Math.abs(PJ.z.x-rz.x)>1e-3||Math.abs(PJ.z.y-rz.y)>1e-3){ PJ.zk=k; PJ.z=rz; } } return md; }
function pjZNat(md){ const k=md.id+':'+md.n; if(PJ.zNatK===k&&PJ.zNat) return PJ.zNat; if(PJ.zNatK!==k){ PJ.zNatK=k; PJ.zNat=null; const im=new Image(); im.onload=()=>{ if(PJ.zNatK===k){ PJ.zNat={w:im.naturalWidth,h:im.naturalHeight}; pjZPaint(); } }; im.src=`/medio/${md.id}/${md.n}.jpg`; } return null; }
function pjZoomStage(m,n){ pjZCur();
  return `<div class="pjz-wrap"><div class="pjz" id="pjz" data-id="${esc(m.id)}" data-n="${n}"><img id="pjz-img" src="/medio/${esc(m.id)}/hd/${n}.jpg" alt="" draggable="false" onload="pjZPaint()"></div>
    <div class="pjz-ctl"><button class="btn sm" data-act="pjz" data-op="out" title="Alejar">−</button><b id="pjz-pct">${Math.round((PJ.z||{s:1}).s*100)}%</b><button class="btn sm" data-act="pjz" data-op="in" title="Acercar">+</button><button class="btn sm" data-act="pjz" data-op="reset">⤢ Ver completo</button><button class="btn sm" data-act="pjz" data-op="fitw" title="Para hojas largas: llena el ancho y bajas con la rueda">↔ Ajustar al ancho</button>
    <small>🖱 Aquí o sobre «En pantalla»: <b>Ctrl + rueda</b> acerca o aleja donde está el cursor · <b>rueda</b> baja y sube por la página · <b>clic sostenido</b> para arrastrar · doble clic: ver completo. El templo ve lo mismo.</small></div></div>`; }
function pjZClamp(z,dw,dh,W,H){ const hw=(W/2)/(z.s*dw), hh=(H/2)/(z.s*dh); z.x=hw>=.5?.5:Math.max(hw,Math.min(1-hw,z.x)); z.y=hh>=.5?.5:Math.max(hh,Math.min(1-hh,z.y)); return z; }
/* Geometría de una superficie de zoom: el recuadro grande (#pjz) o el monitor «En pantalla» */
function pjZGeo(el){ const md=pjZCur(); if(!md) return null; el=el||document.getElementById('pjz')||document.querySelector('#proj-root .pjw-live .pjw-scr'); if(!el) return null;
  let W,H,ox=0,oy=0,nat;
  if(el.id==='pjz'){ const img=document.getElementById('pjz-img'); if(!img||!img.naturalWidth) return null; W=el.clientWidth; H=el.clientHeight; nat={w:img.naturalWidth,h:img.naturalHeight}; }
  else { nat=pjZNat(md); if(!nat) return null; const r=el.getBoundingClientRect(), sc=Math.min(r.width/1920,r.height/1080); W=1920*sc; H=1080*sc; ox=(r.width-W)/2; oy=(r.height-H)/2; }
  const c=Math.min(W/nat.w,H/nat.h); return {el,W,H,ox,oy,dw:nat.w*c,dh:nat.h*c}; }
function pjZPaint(){ const st=document.getElementById('pjz'); const g=st&&pjZGeo(st); if(!g) return; const img=document.getElementById('pjz-img'); const z=pjZClamp(PJ.z||{s:1,x:.5,y:.5},g.dw,g.dh,g.W,g.H); const tx=g.W/2-z.s*z.x*g.dw, ty=g.H/2-z.s*z.y*g.dh;
  Object.assign(img.style,{width:g.dw+'px',height:g.dh+'px',transform:`translate(${tx}px,${ty}px) scale(${z.s})`}); const p=document.getElementById('pjz-pct'); if(p) p.textContent=Math.round(z.s*100)+'%'; }
let pjZT=0, pjZLast=0;
setInterval(()=>{ if(PJ.open&&document.getElementById('pjz')){ pjZCur(); pjZPaint(); } },500);
function pjZSend(){ PJ.zUserAt=Date.now(); pjZPaint(); const now=Date.now(), go=async()=>{ pjZLast=Date.now(); const md=pjZCur(); if(!md) return; const m=(PJ.mlist||[]).find(x=>x.id===md.id)||{id:md.id,title:md.title,pages:md.total}; const n=md.n, z=PJ.z;
    await pjSend({mode:'text',title:m.title,text:' ',label:'Medio',ref:'',songId:null,programId:null,idx:n-1,total:m.pages,media:{id:m.id,n,total:m.pages,title:m.title,...(z.s>1.01?{z:{s:z.s,x:z.x,y:z.y}}:{})}}); };
  clearTimeout(pjZT); if(now-pjZLast>110) go(); else pjZT=setTimeout(go,110); }
function pjZZoom(f,cx,cy,el){ if(el&&!el.isConnected) el=null; const g=pjZGeo(el); if(!g||!(g.dw>0&&g.dh>0)) return; const z=PJ.z; const s2=Math.max(1,Math.min(10,z.s*f)); if(s2===z.s) return;
  if(cx==null){ cx=g.W/2; cy=g.H/2; } else { cx-=g.ox; cy-=g.oy; } const ux=z.x+(cx-g.W/2)/(z.s*g.dw), uy=z.y+(cy-g.H/2)/(z.s*g.dh);
  PJ.z={s:s2,x:ux-(cx-g.W/2)/(s2*g.dw),y:uy-(cy-g.H/2)/(s2*g.dh)}; pjZClamp(PJ.z,g.dw,g.dh,g.W,g.H); pjZSend(); }
const pjZSurf=t=>{ if(!t||!t.closest) return null; const a=t.closest('#pjz'); if(a) return a; const b=t.closest('#proj-root .pjw-live .pjw-scr'); return b&&pjZCur()&&PJ.tab!=='gfx'?b:null; };
/* Ctrl + rueda: acercar o alejar donde está el cursor · rueda sola: bajar/subir por la página (Mayús + rueda: a los lados) · clic sostenido: arrastrar */
document.addEventListener('wheel',e=>{ const st=pjZSurf(e.target); if(!st) return; const r=st.getBoundingClientRect();
  if(e.ctrlKey||e.metaKey){ e.preventDefault(); pjZZoom(e.deltaY<0?1.15:1/1.15,e.clientX-r.left,e.clientY-r.top,st); return; }
  const g=pjZGeo(st); if(!g||!(g.dw>0)||PJ.z.s<=1.01){ return; } e.preventDefault();
  let dx=e.deltaX, dy=e.deltaY; if(e.deltaMode===1){ dx*=40; dy*=40; } if(e.shiftKey&&!dx){ dx=dy; dy=0; }
  PJ.z={...PJ.z,x:PJ.z.x+dx/(PJ.z.s*g.dw),y:PJ.z.y+dy/(PJ.z.s*g.dh)}; pjZClamp(PJ.z,g.dw,g.dh,g.W,g.H); pjZSend(); },{passive:false});
/* Ajustar al ancho: para hojas largas (se recorre de arriba a abajo con la rueda) */
function pjZFitW(){ const g=pjZGeo(); if(!g||!(g.dw>0)) return; const s2=Math.max(1,Math.min(10,g.W/g.dw)); PJ.z={s:s2,x:.5,y:0}; pjZClamp(PJ.z,g.dw,g.dh,g.W,g.H); pjZSend(); }
(()=>{ let d=null; const pts=new Map();
  document.addEventListener('pointerdown',e=>{ const st=pjZSurf(e.target); if(!st||e.button>0) return; e.preventDefault(); pts.set(e.pointerId,{x:e.clientX,y:e.clientY}); try{ st.setPointerCapture(e.pointerId); }catch{} d={st,x:e.clientX,y:e.clientY,z:{...PJ.z}}; });
  document.addEventListener('pointermove',e=>{ if(!d||!pts.has(e.pointerId)) return; pts.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(!d.st.isConnected) d.st=d.st.id==='pjz'?document.getElementById('pjz'):document.querySelector('#proj-root .pjw-live .pjw-scr'); const g=d.st&&pjZGeo(d.st); if(!g||!(g.dw>0&&g.dh>0)) return;
    if(pts.size>=2){ const [a,b]=[...pts.values()]; const dist=Math.hypot(a.x-b.x,a.y-b.y); if(d.pd){ const r=d.st.getBoundingClientRect(); pjZZoom(dist/d.pd,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top,d.st); } d.pd=dist; return; }
    if(PJ.z.s<=1.01) return; PJ.z={...PJ.z,x:d.z.x-(e.clientX-d.x)/(PJ.z.s*g.dw),y:d.z.y-(e.clientY-d.y)/(PJ.z.s*g.dh)}; pjZClamp(PJ.z,g.dw,g.dh,g.W,g.H); pjZSend(); });
  const up=e=>{ pts.delete(e.pointerId); if(!pts.size) d=null; else if(d){ d.pd=null; d.z={...PJ.z}; } };
  document.addEventListener('pointerup',up); document.addEventListener('pointercancel',up);
  document.addEventListener('dblclick',e=>{ if(pjZSurf(e.target)){ PJ.z={s:1,x:.5,y:.5}; pjZSend(); } });
  addEventListener('resize',()=>pjZPaint());
})();
async function pjMediaShow(n){ const m=(PJ.mlist||[]).find(x=>x.id===PJ.mid); if(!m||m.status&&m.status!=='ready') return;
  if(m.kind==='video'){ PJ.vendAt=null; await pjVidSend(m,{play:true,t:0,vol:PJ.vol??1,loop:!!PJ.vloop}); pjRender(); return; }
  n=Math.min(Math.max(1,n),m.pages);
  await pjSend({mode:'text',title:m.title,text:' ',label:'Medio',ref:'',songId:null,programId:null,idx:n-1,total:m.pages,media:{id:m.id,n,total:m.pages,title:m.title}});
  if(typeof BB!=='undefined'){ BB.remote=PJ.remote; BB.live=false; if(V.view==='bible') render(); } mdRender(); }
/* Siguiente / anterior: al terminar un archivo pasa al siguiente de la lista (en el orden de la izquierda) */
function mdNeighbor(id,d){ const L=(PJ.mlist||[]).filter(m=>m.status!=='converting'&&m.status!=='error'&&m.pages>0); const i=L.findIndex(m=>m.id===id); return i<0?null:L[i+d]||null; }
function mdCan(r,d){ if(!(r&&r.mode==='text'&&r.media)) return false; const n=r.media.n+d; return (n>=1&&n<=r.media.total)||!!mdNeighbor(r.media.id,d); }
async function mdStep(d){ if(!PJ.mlist) await pjMediaLoad(); const r=(typeof BB!=='undefined'&&BB.remote&&BB.remote.at>=(PJ.remote&&PJ.remote.at||0))?BB.remote:(PJ.remote||{}); if(!(r.mode==='text'&&r.media)) return;
  const n=r.media.n+d; if(n>=1&&n<=r.media.total){ PJ.mid=r.media.id; return pjMediaShow(n); }
  const m=mdNeighbor(r.media.id,d); if(!m) return; PJ.mid=m.id; await pjMediaShow(d>0?1:m.pages); }
async function pjMediaFile(d){ const r=PJ.remote||{}; const cur=r.mode==='text'&&r.media?r.media.id:PJ.mid; const m=mdNeighbor(cur,d)||(!cur?null:null); if(!m) return; PJ.mid=m.id; await pjMediaShow(1); }
/* Ordenar la lista arrastrando (mouse: arrastrar; táctil: mantener presionado) */
async function pjMediaSaveOrder(){ try{ await api('/api/medios/order',{method:'PUT',body:JSON.stringify({ids:(PJ.mlist||[]).map(m=>m.id)})}); }catch{ toast('No se pudo guardar el orden.'); } }
(()=>{ let D=null;
  const rowAt=(x,y)=>{ const el=document.elementFromPoint(x,y); return el&&el.closest&&el.closest('#pjmd-list .pjmd-row'); };
  function start(row,e){ const list=row.parentElement; const r=row.getBoundingClientRect();
    D={row,list,id:row.dataset.id,dy:e.clientY-r.top,ph:document.createElement('div')}; D.ph.className='pjmd-ph'; D.ph.style.height=r.height+'px';
    row.after(D.ph); Object.assign(row.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',zIndex:9999,pointerEvents:'none'}); row.classList.add('pjmd-drag');
    document.body.classList.add('pjmd-noselect'); if(navigator.vibrate) try{ navigator.vibrate(15); }catch{} }
  function move(e){ if(!D) return; D.row.style.top=(e.clientY-D.dy)+'px';
    const over=rowAt(e.clientX,e.clientY); if(over&&over!==D.row&&over.parentElement===D.list){ const b=over.getBoundingClientRect(); if(e.clientY<b.top+b.height/2) over.before(D.ph); else over.after(D.ph); }
    const lb=D.list.getBoundingClientRect(); if(e.clientY<lb.top+30) D.list.scrollTop-=10; else if(e.clientY>lb.bottom-30) D.list.scrollTop+=10; }
  function end(){ if(!D) return; const {row,ph}=D; ph.replaceWith(row); row.removeAttribute('style'); row.classList.remove('pjmd-drag'); document.body.classList.remove('pjmd-noselect');
    const ids=[...D.list.querySelectorAll('.pjmd-row')].map(x=>x.dataset.id); D=null; PJ.justDragged=Date.now();
    const vis=new Set(ids); const rest=(PJ.mlist||[]).filter(m=>!vis.has(m.id)); const byId=new Map((PJ.mlist||[]).map(m=>[m.id,m]));
    const before=(PJ.mlist||[]).map(m=>m.id).join(); PJ.mlist=[...ids.map(i=>byId.get(i)).filter(Boolean),...rest];
    if(PJ.mlist.map(m=>m.id).join()!==before){ pjMediaSaveOrder(); } pjRender(); }
  let pend=null;
  document.addEventListener('pointerdown',e=>{ const row=e.target.closest&&e.target.closest('#pjmd-list .pjmd-row'); if(!row||e.target.closest('button')||PJ.mdq) return;
    const x0=e.clientX,y0=e.clientY; const touch=e.pointerType!=='mouse';
    pend={row,x0,y0,touch,t:touch?setTimeout(()=>{ if(pend){ start(pend.row,{clientY:pend.y0}); pend=null; } },350):0}; });
  document.addEventListener('pointermove',e=>{ if(D){ e.preventDefault(); move(e); return; } if(!pend) return; const dist=Math.hypot(e.clientX-pend.x0,e.clientY-pend.y0);
    if(pend.touch){ if(dist>10){ clearTimeout(pend.t); pend=null; } } else if(dist>6){ const p=pend; pend=null; start(p.row,{clientY:p.y0}); move(e); } },{passive:false});
  document.addEventListener('touchmove',e=>{ if(D) e.preventDefault(); },{passive:false});
  const up=()=>{ if(pend){ clearTimeout(pend.t); pend=null; } end(); };
  document.addEventListener('pointerup',up); document.addEventListener('pointercancel',up);
  document.addEventListener('contextmenu',e=>{ if(e.target.closest&&e.target.closest('#pjmd-list .pjmd-row')) e.preventDefault(); });
  document.addEventListener('click',e=>{ if(PJ.justDragged&&Date.now()-PJ.justDragged<300&&e.target.closest&&e.target.closest('#pjmd-list')){ e.stopImmediatePropagation(); e.preventDefault(); } },true);
})();
/* Miniatura al instante (antes de subir): un cuadro del video o la misma imagen */
async function pjThumb(f){ try{ if(/^image\//.test(f.type)) return URL.createObjectURL(f);
  if(!/^video\//.test(f.type)&&!/\.(mp4|m4v|mov|webm)$/i.test(f.name)) return '';
  const u=URL.createObjectURL(f), v=document.createElement('video'); v.muted=true; v.playsInline=true; v.preload='auto'; v.src=u;
  await new Promise((res,rej)=>{ v.onloadeddata=res; v.onerror=rej; setTimeout(rej,8000); });
  try{ v.currentTime=Math.min(1,(v.duration||3)/3); await new Promise(r=>{ v.onseeked=r; setTimeout(r,2500); }); }catch{}
  const c=document.createElement('canvas'); c.width=480; c.height=Math.round(480*(v.videoHeight||9)/(v.videoWidth||16)); c.getContext('2d').drawImage(v,0,0,c.width,c.height);
  const d=c.toDataURL('image/jpeg',.78); URL.revokeObjectURL(u); return d; }catch{ return ''; } }
/* Subida por partes de 2 MB: si el internet es lento o una parte falla, se reintenta sola */
async function pjUpChunks(f,onp){ const H={Authorization:'Bearer '+S.token};
  const st=await fetch('/api/medios/subir',{method:'POST',headers:{...H,'Content-Type':'application/json'},body:JSON.stringify({name:f.name,size:f.size,keep:!!PJ.mkeep})});
  const sj=await st.json().catch(()=>({})); if(!st.ok) throw new Error(sj.msg||(st.status===413?'El archivo es muy grande.':'No se pudo empezar la subida (error '+st.status+').'));
  const CH=sj.chunk||2097152; let off=0, fails=0;
  while(off<f.size){ const part=f.slice(off,Math.min(f.size,off+CH)), base=off;
    try{ off=await new Promise((res,rej)=>{ const x=new XMLHttpRequest(); x.open('PUT',`/api/medios/subir/${sj.uid}?off=${base}`); x.setRequestHeader('Authorization','Bearer '+S.token); x.setRequestHeader('Content-Type','application/octet-stream'); x.timeout=90000;
        x.upload.onprogress=ev=>{ if(ev.lengthComputable) onp((base+ev.loaded)/f.size); };
        x.onload=()=>{ let d={}; try{ d=JSON.parse(x.responseText); }catch{} if((x.status===200||x.status===409)&&typeof d.got==='number') res(d.got); else if(x.status===410||x.status===401) rej(Object.assign(new Error(d.msg||'La subida se interrumpió. Vuelve a subir el archivo.'),{fatal:1})); else rej(new Error('error '+x.status)); };
        x.onerror=()=>rej(new Error('red')); x.ontimeout=()=>rej(new Error('tiempo')); x.send(part); });
      fails=0; onp(off/f.size); }
    catch(e){ if(e.fatal) throw e; if(++fails>6) throw new Error('Se cortó la conexión mientras subía. Revisa el internet e inténtalo de nuevo.'); onp(base/f.size,'Reintentando…'); await new Promise(r=>setTimeout(r,1500*fails)); } }
  onp(1,'Preparando el archivo…');
  const fin=await fetch(`/api/medios/subir/${sj.uid}/fin`,{method:'POST',headers:H}); const d=await fin.json().catch(()=>({})); if(!fin.ok) throw new Error(d.msg||'No se pudo terminar la subida.'); return d; }
function pjUpPaint(m){ const pc=Math.round((m.pct||0)*100); document.querySelectorAll(`[data-upp="${m.id}"]`).forEach(el=>el.textContent=m.note||`Subiendo… ${pc}%`); document.querySelectorAll(`[data-upb="${m.id}"]`).forEach(el=>el.style.width=pc+'%'); }
async function pjMediaUpload(files){
  if(!files.length) return; let ok=0; const bad=[]; files=[...files].sort((a,b)=>a.name.localeCompare(b.name,'es',{numeric:true,sensitivity:'base'}));
  const kindF=f=>/^video\//.test(f.type)||/\.(mp4|m4v|mov|webm)$/i.test(f.name)?'video':/\.pdf$/i.test(f.name)?'pdf':/^image\//.test(f.type)?'img':'ppt';
  const items=[]; for(const f of files){ const k=kindF(f), lim=k==='video'?(window.vdnNative?2.1e9:5.2e8):200e6;
    if(f.size>lim){ bad.push(`${f.name}: muy grande (máximo ${k==='video'?(window.vdnNative?'2 GB':'500 MB'):'200 MB'})`); continue; }
    const m={id:'up'+Math.random().toString(36).slice(2,10),title:f.name.replace(/\.[^.]+$/,''),kind:k,status:'uploading',pct:0,thumb:'',temp:!PJ.mkeep}; items.push([f,m]); PJ.mlist=[...(PJ.mlist||[]),m]; }
  if(items.length){ PJ.mid=items[0][1].id; pjRender(true); }
  for(const [f,m] of items){ pjThumb(f).then(t=>{ if(t){ m.thumb=t; if(PJ.open&&PJ.tab==='media') pjRender(); } }); }
  for(const [f,m] of items){
    try{ let last=0; const d=await pjUpChunks(f,(x,note)=>{ m.pct=x; m.note=note||''; if(Date.now()-last>250||note){ last=Date.now(); pjUpPaint(m); } });
      ok++; PJ.mlist=(PJ.mlist||[]).some(x=>x===m)?(PJ.mlist||[]).map(x=>x===m?{...d,thumbLocal:m.thumb}:x):[...(PJ.mlist||[]).filter(x=>x.id!==d.id),{...d,thumbLocal:m.thumb}]; if(PJ.mid===m.id) PJ.mid=d.id; pjMediaPoll(); pjRender(); }
    catch(e){ bad.push(`${f.name}: ${e.message}`); PJ.mlist=(PJ.mlist||[]).filter(x=>x!==m); if(PJ.mid===m.id) PJ.mid=null; pjRender(); } }
  PJ.mup=''; pjRender(true); if(ok) toast(ok===1?(items[0][1].kind==='video'?'✓ Video subido.':'Subido. Se está convirtiendo; en unos segundos aparecen las diapositivas.'):`Subidos ${ok} archivos.`); if(bad.length) setTimeout(()=>alert('No se pudieron subir:\n\n'+bad.join('\n')),50);
}
document.addEventListener('change',e=>{ if(e.target&&e.target.id==='pjmd-up'){ const fs=[...e.target.files]; e.target.value=''; pjMediaUpload(fs); } });
document.addEventListener('input',e=>{ if(e.target&&e.target.id==='pjmd-q'){ PJ.mdq=e.target.value; const box=$('#pjmd-list'); if(box){ const t=document.createElement('div'); t.innerHTML=pjMediaLib(); const n=t.querySelector('#pjmd-list'); if(n) box.innerHTML=n.innerHTML; } } });
/* Arrastrar archivos sobre la consola (pestaña Medios) */
document.addEventListener('dragover',e=>{ if(PJ.open&&PJ.tab==='media'&&e.dataTransfer&&[...e.dataTransfer.types].includes('Files')){ e.preventDefault(); } });
document.addEventListener('drop',e=>{ if(PJ.open&&PJ.tab==='media'&&e.dataTransfer&&e.dataTransfer.files.length){ e.preventDefault(); pjMediaUpload([...e.dataTransfer.files]); } });
function pjSide(r){
  const p=PJ.programId&&S.programs.get(PJ.programId); const its=(p&&p.items||[]).filter(it=>S.songs.has(it.songId)); const used=new Set();
  const rows=PJ.songIds.map((id,i)=>{ let k=its.findIndex((x,j)=>!used.has(j)&&x.songId===id); const it=k>=0?(used.add(k),its[k]):null; const so=S.songs.get(id); const key=it&&it.key?parseKey(it.key):songKey(so);
    const live=r&&r.mode==='text'&&r.songId===id;
    return `<button class="pj-it${isSung(id)?' sung':''}${PJ.sel&&PJ.sel.has(i)?' pick':''}" data-act="pj-song" data-i="${i}" aria-pressed="${i===PJ.si}" draggable="true" data-drag="it"><span class="n">${i+1}</span><span class="t"><b>${esc(so?so.title:'')}</b>${isSung(id)?'<span class="sg">✓ Cantada</span>':''}${it&&it.note?`<em>${esc(it.note)}</em>`:''}${!it&&p?'<em class="x">Agregada ahora</em>':''}</span>${key?`<span class="key sm"${typeof kc==='function'?kc(key):''}>${esc(keyText(key))}</span>`:''}${live?'<i class="lv" title="En pantalla">●</i>':''}${S.canWrite&&!(p&&p._shared)?`<span class="rm" data-act="pj-rm" data-i="${i}" role="button" title="Quitar del programa" aria-label="Quitar">×</span>`:''}</button>`; }).join('');
  const can=S.canWrite&&!(p&&p._shared);
  return `<aside class="pj-side" id="pj-side"><div class="pj-side-h"><b>${esc(p?p.title||'Programa':'Lista de hoy')}</b>${p&&p.notes?`<small>${esc(p.notes)}</small>`:''}${!p&&can&&PJ.songIds.length?`<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn pri sm" data-act="pj-saveprog">Guardar como programa</button><button class="btn sm" data-act="pj-clearlist" title="La lista se guarda en este equipo hasta vaciarla o 24 horas después del último cambio">Vaciar lista</button></div>`:''}</div>${rows}
    ${pjCitesHtml(r)}
    ${can?`<div class="pj-drop" data-drop="end">⤵ Arrastra aquí alabanzas de la izquierda (o usa ＋)</div><p class="pj-side-tip">Clic: abrir · Shift/Ctrl + clic: elegir varias · <kbd>Delete</kbd>: quitar · arrastra para ordenar</p>`:''}</aside>`;
}
/* ---- Armar el programa: agregar, quitar y ordenar (se guarda en el programa) ---- */
function pjPersist(){
  const p=PJ.programId&&S.programs.get(PJ.programId); if(!p||p._shared||!S.canWrite) return;
  const pool=(p.items||[]).slice(); const items=PJ.songIds.map(id=>{ const k=pool.findIndex(x=>x.songId===id); return k>=0?pool.splice(k,1)[0]:{songId:id,key:'',note:''}; });
  const np=JSON.parse(JSON.stringify(p)); np.items=items; clearTimeout(PJ.saveT); PJ.saveT=setTimeout(()=>writeDoc('programs',np),300); S.programs.set(np.id,np);
}
function pjInsert(id,at){ if(!S.songs.has(id)) return; const cur=PJ.songIds[PJ.si]; at=Math.max(0,Math.min(at,PJ.songIds.length)); PJ.songIds.splice(at,0,id);
  PJ.si=cur!=null?PJ.songIds.indexOf(cur,0):0; if(PJ.si<0) PJ.si=0; PJ.sel=new Set([at]); PJ.anchor=at; pjPersist(); pjRender(); }
function pjMove(from,to){ if(from===to||from+1===to) return; const cur=PJ.songIds[PJ.si]; const [id]=PJ.songIds.splice(from,1); if(to>from) to--; PJ.songIds.splice(to,0,id);
  PJ.si=Math.max(0,PJ.songIds.indexOf(cur)); PJ.sel=new Set([to]); PJ.anchor=to; pjPersist(); pjRender(); }
function pjRemove(idx){ idx=[...new Set(idx)].filter(i=>i>=0&&i<PJ.songIds.length).sort((a,b)=>b-a); if(!idx.length) return;
  const cur=PJ.songIds[PJ.si]; const names=idx.map(i=>S.songs.get(PJ.songIds[i])?.title||''); for(const i of idx) PJ.songIds.splice(i,1);
  const ni=PJ.songIds.indexOf(cur); PJ.si=ni>=0?ni:Math.max(0,Math.min(PJ.si,PJ.songIds.length-1)); PJ.sel=new Set(); PJ.anchor=null; pjPersist(); pjRender(true);
  toast(idx.length===1?`Quitada: ${names[0]}`:`Quitadas ${idx.length} alabanzas del programa`); }
async function pjSaveAsProgram(){ const d=new Date(); const np={id:newId('p'),title:'Culto '+d.toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long'}),date:d.toISOString().slice(0,10),service:'',notes:'',items:PJ.songIds.map(id=>({songId:id,key:'',note:''}))};
  if(await writeDoc('programs',np)){ PJ.programId=np.id; S.programs.set(np.id,np); pjRender(); toast('Programa guardado. Lo encuentras en Programas.'); } }
/* Arrastrar y soltar */
document.addEventListener('dragstart',e=>{ const el=e.target.closest&&e.target.closest('[data-drag]'); if(!el||!PJ.open) return;
  if(el.dataset.drag==='song') e.dataTransfer.setData('text/vdn-song',el.dataset.id); else e.dataTransfer.setData('text/vdn-idx',el.dataset.i); e.dataTransfer.effectAllowed='copyMove'; PJ.dragging=el.dataset.drag; });
document.addEventListener('dragend',()=>{ PJ.dragging=null; document.querySelectorAll('.drop-before,.drop-on').forEach(x=>x.classList.remove('drop-before','drop-on')); });
document.addEventListener('dragover',e=>{ if(!PJ.dragging) return; const side=e.target.closest&&e.target.closest('#pj-side'); if(!side) return; e.preventDefault();
  document.querySelectorAll('.drop-before,.drop-on').forEach(x=>x.classList.remove('drop-before','drop-on'));
  const it=e.target.closest('.pj-it'); if(it){ const r=it.getBoundingClientRect(); const after=e.clientY>r.top+r.height/2; const nx=after?it.nextElementSibling:it; if(nx&&nx.classList.contains('pj-it')) nx.classList.add('drop-before'); else side.querySelector('.pj-drop')?.classList.add('drop-on'); } else side.querySelector('.pj-drop')?.classList.add('drop-on'); });
document.addEventListener('drop',e=>{ if(!PJ.dragging) return; const side=e.target.closest&&e.target.closest('#pj-side'); if(!side) return; e.preventDefault();
  const mark=side.querySelector('.drop-before'); const at=mark?+mark.dataset.i:PJ.songIds.length;
  const id=e.dataTransfer.getData('text/vdn-song'), from=e.dataTransfer.getData('text/vdn-idx'); PJ.dragging=null;
  if(id) pjInsert(id,at); else if(from!=='') pjMove(+from,at); });
/* ======== Vista de computadora tipo Holyrics: Biblioteca | Estrofas | En directo | Programa ======== */
function pjWide(){ return innerWidth>=1100; }
function pjCenter(){ return PJ.peek&&S.songs.get(PJ.peek)||pjSong(); }
function pjRow(s,extra){ const sg=isSung(s.id), live=PJ.remote&&PJ.remote.mode==='text'&&PJ.remote.songId===s.id; const k=songKey(s);
  return `<button class="pjw-row${sg?' sung':''}${pjCenter()&&pjCenter().id===s.id?' sel':''}" data-act="pj-peek" data-id="${esc(s.id)}" title="Clic: ver estrofas · Doble clic: proyectar · Arrastra al programa" draggable="true" data-drag="song"><span class="add" data-act="pj-addlist" data-id="${esc(s.id)}" role="button" title="Agregar al programa" aria-label="Agregar al programa">＋</span><span class="t">${esc(s.title)}${(()=>{ const vc=pjVChips(s,PJ._vm); return vc||extra?`<small>${vc}${extra||''}</small>`:''; })()}</span>${sg?'<span class="sg">✓</span>':''}${live?'<i class="lv">●</i>':''}${k?`<span class="key sm"${typeof kc==='function'?kc(k):''}>${esc(keyText(k))}</span>`:''}</button>`; }
function pjLibHtml(){
  const q=PJ.q.trim(); PJ._vm=pjVMap();
  if(q){ const kq=pjKeyQuery(q); if(kq){ const L=[...S.songs.values()].filter(s=>{ const k=songKey(s); return k&&k.idx===kq.idx&&k.minor===kq.minor; }).sort((a,b)=>(isSung(a.id)?1:0)-(isSung(b.id)?1:0)||COLL.compare(a.title,b.title));
      return `<p class="pj-sug-h">En ${esc(keyText(kq))} (${L.length})</p>`+L.slice(0,300).map(s=>pjRow(s)).join(''); }
    const r=pjFind(q,80); return r.length?r.map(({s,m})=>pjRow(s,m.line?esc(m.line):'')).join(''):'<p class="pj-sug-h">Sin resultados.</p>'; }
  const sug=pjSuggest(); const cur=pjSong();
  let h=sug.length?`<p class="pj-sug-h">🎵 Conectan con «${esc(cur?cur.title:'')}» (acordes y tono)</p>`+sug.map(({s,ks,j})=>pjRow(s,`${ks>=3?'mismo tono':ks>=2?'tono relativo':ks>0?'tono vecino':'acordes parecidos'}${j?` · ${Math.round(j*100)}% acordes`:''}`)).join(''):'';
  const all=[...S.songs.values()].filter(x=>!pjIsVer(x)).sort((a,b)=>COLL.compare(a.title,b.title));
  return h+`<p class="pj-sug-h">Todas las alabanzas (${all.length})</p>`+all.slice(0,PJ.libN||250).map(s=>pjRow(s)).join('')+(all.length>(PJ.libN||250)?`<button class="btn ghost" data-act="pj-libmore" style="width:100%;margin:6px 0">Ver más…</button>`:'');
}
/* Gráficos OBS: solo dentro de Culto en vivo. */
function pjGfxURL(mode){ return '/obs/graficos?v=6&'+mode+'=1'+(window.VDN_TEST?'&prueba=1':''); }
function pjGfxLib(){ return `<div class="pjw-scroll" style="padding:12px;display:grid;gap:10px;align-content:start"><b>Gráficos para transmisión</b><small class="muted">Títulos y logo independientes de la proyección del templo.</small><label>Fuente de navegador OBS</label><input readonly class="input" style="width:100%;font-size:12px" value="${esc(location.origin+'/obs/graficos?v=6')}"><button class="btn" data-act="pjgfx-copy">Copiar URL</button><small class="muted">En OBS: agrega una fuente Navegador a 1920 × 1080 o 3840 × 2160. Colócala sobre tus cámaras. El modo prueba no altera la salida real.</small></div>`; }
function pjGfxCenter(){ return `<section class="pjw-sl" style="min-height:0"><div class="pjw-h">Títulos · edición y vista previa</div><iframe id="pjgfx-control" title="Control de gráficos animados" src="${pjGfxURL('control')}" style="width:100%;flex:1;min-height:360px;border:0;background:var(--surface)"></iframe></section>`; }
function pjGfxLive(){ return `<section class="pjw-live${window.VDN_TEST?' test':''}"><div class="pjw-h"><i class="pjz-dot"></i>${window.VDN_TEST?'Prueba · gráficos':'En pantalla · gráficos en directo'}</div><div style="aspect-ratio:16/9;background:#171d28;border-radius:8px;overflow:hidden"><iframe id="pjgfx-monitor" title="Vista previa de salida OBS" src="${pjGfxURL('monitor')}" style="width:100%;height:100%;border:0"></iframe></div><p class="pjw-tip">Vista sincronizada de la capa de gráficos de OBS. No incluye la cámara ni modifica la pantalla del templo.</p></section>`; }
function pjRenderWide(r,qf,qpos,scrollTop){
  const root=$('#proj-root'); const s=pjCenter(); const sl=s?pjSlides(s):[]; const peek=!!(PJ.peek&&s&&s.id===PJ.peek&&!PJ.songIds.includes(PJ.peek));
  const onSong=r.mode==='text'&&s&&r.songId===s.id; const st=PJ.style||{}; const k=s?songKey(s):null;
  const lib=$('#pj-res'), keepLib=lib?lib.scrollTop:0, body=$('#pj-body'), keepBody=body&&!scrollTop?body.scrollTop:0; const tsc=$('#pjt-scroll'), keepTxt=tsc?tsc.scrollTop:0;
  const scrBg=st.img?`url('${st.img}') center/cover,${st.bg||'#000'}`:(st.bg||'#000');
  const scr=r.mode==='black'?'':r.media?`<img src="/medio/${esc(r.media.id)}/${r.media.n}.jpg" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000">`:r.mode==='logo'?pjLogoHtml('height:78%;max-width:90%;object-fit:contain'):`<span style="font-size:calc(clamp(11px,1.05vw,17px) * ${st.size||1});color:${st.color||'#fff'};text-transform:${(r.bible||r.sermon)?(st.upperRead?'uppercase':'none'):(st.upper?'uppercase':'none')}">${msRich(r.text||'',r.sermon&&r.sermon.hl,'pjm-hlp')}</span>`;
  root.innerHTML=`<div class="pj pjw" role="dialog" aria-label="Proyección">
    <div class="pj-top"><button class="btn ghost" data-act="pj-close" aria-label="Cerrar proyección">${ICON.x}</button>
      <span class="ttl">${pjHeadTitle(s,k)}</span>
      <span class="pj-st ${PJ.online?'on':''}">${PJ.online?'Conectado':'Reconectando…'}</span>
      <button class="btn" data-act="pj-tour" title="Guía rápida: para qué sirve cada espacio">❓ Cómo se usa</button><button class="btn" data-act="pj-min" title="Esconder el control para usar el resto de la app">${ICON.search}Seguir en la app</button>
      <button class="btn" data-act="proj-style">🎨 Fondo</button><button class="btn" data-act="obs-open" aria-pressed="${obsStepOn()}" title="Configurar la transmisión en vivo (OBS, YouTube, Facebook)${obsStepOn()?' · ahora avanza de 2 en 2 líneas':''}">📡 Configurar transmisión${obsStepOn()?' <small class="pj-chip">2 en 2</small>':''}</button><button class="btn pj-testbtn" data-act="pj-test" aria-pressed="${!!window.VDN_TEST}" title="Probar sin que salga en la pantalla en vivo">🧪 ${window.VDN_TEST?'Salir de prueba':'Modo prueba'}</button><button class="btn" data-act="open-proj">${ICON.screen}Abrir pantalla</button>${window.__VDN_NATIVE__?'<button class="btn" data-act="scr-modal" title="Elegir qué muestra cada pantalla (proyector, TV, transmisión)">🖥 Pantallas</button>':''}</div>
    <div class="pjw-grid side${PJ.tab==='bible'?' bbmode':''}">
      <section class="pjw-lib"><div class="pjw-tabs pjw-tabs-six pjw-tabs-ic" role="tablist">${[['songs','Alabanzas'],['bible','Biblia'],['msg','Mensaje'],['txt','Texto'],['media','Medios'],['gfx','Títulos']].map(([k,l])=>`<button data-act="pj-tab" data-t="${k}" aria-pressed="${(PJ.tab||'songs')===k}" title="${l}">${PJ_TAB_IC[k]}<span>${l}</span></button>`).join('')}</div>
        ${PJ.tab==='bible'?'':(PJ.tab||'songs')==='songs'?`<div class="pjw-q"><input id="pj-q" type="search" placeholder="Buscar nombre, frase o tono (G, Sol, Em)…" value="${esc(PJ.q)}" autocomplete="off" aria-label="Buscar alabanza"></div><div class="pjw-scroll" id="pj-res">${pjLibHtml()}</div>`:PJ.tab==='bible'?pjBibleLib():PJ.tab==='txt'?pjTxtLib():PJ.tab==='media'?pjMediaLib():PJ.tab==='gfx'?pjGfxLib():pjMsgLib()}</section>
      ${PJ.tab==='bible'?`<section class="pjw-bb" id="pjw-bb">${typeof viewBible==='function'?viewBible():''}</section>`:PJ.tab==='msg'?pjMsgCenter(r):PJ.tab==='txt'?pjTxtCenter(r):PJ.tab==='media'?pjMediaCenter(r):PJ.tab==='gfx'?pjGfxCenter():`<section class="pjw-sl"><div class="pjw-h">${peek?'<span class="pv">Vista previa</span> ':''}${esc(s?s.title:'Elige una alabanza')}<span class="sp"></span>${peek?`<button class="btn pri sm" data-act="pj-peekadd">＋ Agregar a la lista</button>`:''}</div>
        <div class="pjw-scroll" id="pj-body">${sl.length?sl.map((x,i)=>`<button class="pjw-v" data-act="${peek?'pj-peekshow':'pj-show'}" data-i="${i}" aria-current="${onSong&&r.idx===i}"><span class="h">${esc(x.label||'')} <b>${i+1}</b></span>${pjSlP(x,onSong&&r.idx===i,r)}</button>`).join(''):`<p class="pj-empty" style="padding:16px">${s?'Esta alabanza no tiene letra para proyectar.':'Busca una alabanza a la izquierda.'}</p>`}</div></section>`}
      ${PJ.tab==='gfx'?pjGfxLive():`<section class="pjw-live${window.VDN_TEST?' test':''}"><div class="pjw-h"><i class="pjz-dot"></i>${window.VDN_TEST?'🧪 Prueba · no sale en vivo':'En pantalla · en directo'} <span class="sp"></span>${window.VDN_TEST?'<button class="btn sm" data-act="pj-testwin" style="margin-right:6px">Ver en grande</button>':''}<span class="pj-st ${PJ.online?'on':''}"></span></div>
        <div class="pjw-scr" style="background:${scrBg}">${st.img?`<i style="opacity:${st.dim??.35}"></i>`:''}${scr}</div>
        <p class="pjw-now"><b>${r.mode==='black'?'■ Pantalla en negro':r.mode==='logo'?'Logo':esc((r.title||'')+(r.total?` · ${r.idx+1} de ${r.total}`:''))}</b>${r.by?`<small>Último cambio: ${esc(r.by)}</small>`:''}</p>
        <div class="pjw-btns"><button class="btn" data-act="pj-nav" data-d="-1">◀ Anterior</button><button class="btn pri" data-act="pj-nav" data-d="1">Siguiente ▶</button>
          <button class="btn" data-act="pj-mode" data-m="black" aria-pressed="${r.mode==='black'}">Negro <small>(B / F9)</small></button><button class="btn" data-act="pj-mode" data-m="logo" aria-pressed="${r.mode==='logo'}">Logo <small>(F10)</small></button><button class="btn sm ghost" data-act="proj-style" data-to="logo" title="Subir o cambiar el logo" style="grid-column:1/-1;justify-self:end;font-size:12px">🖼 Cambiar logo</button></div>
        <p class="pjw-tip">Clic en una alabanza: ver sus estrofas · Doble clic: proyectar · Clic en una estrofa: en vivo · ← → cambian de estrofa</p></section>`}
      ${pjSide(r)}
    </div></div>`;
  if(PJ.tab==='gfx'){ const f=document.getElementById('pjgfx-control'); if(f) f.addEventListener('load',()=>f.contentWindow.postMessage({type:'vdn-graphics-auth',token:S.token||''},location.origin)); }
  pjBindTabs(); requestAnimationFrame(pjPrevSync); if(PJ.tab==='bible'&&window.bibleAfterRender) bibleAfterRender(); const qi=$('#pj-q'); if(qi){ qi.addEventListener('input',e=>{ PJ.q=e.target.value; clearTimeout(PJ.qt); PJ.qt=setTimeout(()=>{ const box=$('#pj-res'); if(box){ box.innerHTML=pjLibHtml(); box.scrollTop=0; } },80); });
  qi.addEventListener('keydown',e=>{ if(e.key==='Enter'){ const f=document.querySelector('#pj-res .pjw-row'); if(f){ e.preventDefault(); pjAdd(f.dataset.id,true); PJ.peek=null; PJ.q=''; pjRender(true); } } else if(e.key==='Escape'){ PJ.q=''; qi.value=''; const box=$('#pj-res'); if(box) box.innerHTML=pjLibHtml(); } });
  if(qf){ qi.focus(); try{ qi.setSelectionRange(qpos,qpos); }catch{} } }
  const L2=$('#pj-res'); if(L2) L2.scrollTop=PJ.q===PJ.lastQ?keepLib:0; PJ.lastQ=PJ.q;
  const ts2=$('#pjt-scroll'); if(ts2){ if(keepTxt) ts2.scrollTop=keepTxt; const c=ts2.querySelector('#pjt-slides [aria-current="true"]'); if(c&&keepTxt){ const x=c.getBoundingClientRect(), y=ts2.getBoundingClientRect(); if(x.top<y.top||x.bottom>y.bottom) c.scrollIntoView({block:'nearest',behavior:'smooth'}); } }
  const nb=$('#pj-body'); if(nb){ nb.scrollTop=keepBody; const c=nb.querySelector('[aria-current="true"]'); if(c&&!scrollTop){ const a=c.getBoundingClientRect(), b=nb.getBoundingClientRect(); if(a.top<b.top||a.bottom>b.bottom) c.scrollIntoView({block:'nearest',behavior:'smooth'}); } }
}
/* ---- «En pantalla»: la misma pantalla del proyector, en miniatura (se ve exacto: fondo, letra, logo, movimiento) ---- */
function pjPrevSync(){ const el=document.querySelector('#proj-root .pjw-scr'); let f=PJ.pvf; const r=el&&el.getBoundingClientRect(); { const lv=document.querySelector('#proj-root .pjw-live'); if(lv&&typeof pjZCur==='function') lv.classList.toggle('pjz-on',!!pjZCur()&&PJ.tab!=='gfx'); }
  if(!(PJ.open&&!PJ.min&&r&&r.width>20&&r.height>20&&r.bottom>0&&r.top<innerHeight)){ if(f) f.style.display='none'; return; }
  const src='/proyector?previa=1'+(window.VDN_TEST?'&prueba=1':'');
  if(!f){ f=document.createElement('iframe'); f.className='pj-pvf'; f.setAttribute('tabindex','-1'); f.setAttribute('aria-hidden','true'); f.title='Vista de la pantalla'; document.body.appendChild(f); PJ.pvf=f; }
  if(f.dataset.src!==src){ f.src=src; f.dataset.src=src; }
  const W=1920,H=1080, sc=Math.min(r.width/W,r.height/H);
  Object.assign(f.style,{display:'block',left:(r.left+(r.width-W*sc)/2)+'px',top:(r.top+(r.height-H*sc)/2)+'px',width:W+'px',height:H+'px',transform:'scale('+sc+')'}); }
setInterval(()=>{ if(PJ.open||PJ.pvf) pjPrevSync(); },600); addEventListener('resize',()=>pjPrevSync());
/* ---- Pestañas Biblia y Mensaje dentro de la consola ---- */
function pjBibleLib(){
  if(typeof BB==='undefined') return ''; if(!BB.data){ bbLoad(); clearTimeout(PJ.bbt); PJ.bbt=setTimeout(()=>{ if(PJ.open&&PJ.tab==='bible') pjRender(); },700); return '<p class="pj-sug-h">Abriendo la Biblia…</p>'; }
  const books=bbBooks(); const q=(PJ.bq||'').trim(); const pr=q?bbParse(q):null;
  const deepOn=!pr&&q.length>=3&&BB.deep&&BB.deep.q===q; const words=!pr&&q.length>=3&&!deepOn?bbSearchWords(q):null;
  const vrow=(x,m)=>`<button class="pjw-row pjm-hit" data-act="pjb-go" data-keep="1" data-b="${x.b}" data-c="${x.c}" data-v="${x.v}"><span class="t" style="text-transform:none"><span class="pjm-ti">${esc(bbRef(x.b,x.c,x.v))}</span><span class="snip">${m}</span></span></button>`;
  return `<div class="pjw-q"><input id="pjb-q" type="search" placeholder="Cita (jn 3 16) o lo que recuerdes del versículo" value="${esc(PJ.bq||'')}" autocomplete="off" aria-label="Cita bíblica o palabras del versículo"></div>
    ${pr?`<button class="pjw-row sel" data-act="pjb-go" data-b="${pr.b}" data-c="${pr.c}" data-v="${pr.v==null?'':pr.v}"><span class="t">${esc(bbRef(pr.b,pr.c,pr.v))}<small>Enter para ${pr.v!=null?'proyectar':'abrir'}</small></span></button>`:''}
    ${deepOn?`<div class="pjw-scroll pjm-hits" id="pjb-books">${bbDeepHtml(vrow,'pjb-deep-off',t=>`<p class="pj-sug-h">${t}</p>`)}</div>`
    :words?`<div class="pjw-scroll pjm-hits" id="pjb-books"><p class="pj-sug-h pjm-hh"><span>${words.length?`${words.length}${words.length>=80?'+':''} versículo${words.length>1?'s':''} · clic para proyectar`:'No aparece con esas palabras exactas.'}</span></p>${bbDeepBtn('pjb-deep',!words.length).replace('bb-deepb','pjm-deepb')}${words.map(x=>vrow(x,pjMark(x.tx,q))).join('')}</div>`
    :`<div class="pjw-scroll" id="pjb-books">${pr?'':bbDeepBtn('pjb-deep',1).replace('bb-deepb','pjm-deepb')}${books.map((bk,i)=>`<button class="pjw-row${i===BB.b?' sel':''}" data-act="pjb-book" data-b="${i}"><span class="t">${esc(bk[1])}</span><small style="color:var(--muted);font-size:11px">${bk[3].length}</small></button>`).join('')}</div>`}`;
}
function pjBibleCenter(r){
  if(typeof BB==='undefined'||!BB.data) return '<section class="pjw-sl"><div class="pjw-h">Biblia</div></section>';
  const bk=bbBooks()[BB.b], ch=bk[3][BB.c]||[]; const on=r&&r.mode==='text'&&r.bible&&r.bible.b===BB.b&&r.bible.c===BB.c?r.bible.v:-1;
  return `<section class="pjw-sl"><div class="pjw-h">${esc(bk[1])} ${BB.c+1}<span class="sp"></span><button class="btn sm" data-act="pjb-ch" data-d="-1" ${BB.c<=0?'disabled':''}>◀ Cap.</button><select id="pjb-chsel" aria-label="Capítulo">${bk[3].map((_,i)=>`<option value="${i}" ${i===BB.c?'selected':''}>${i+1}</option>`).join('')}</select><button class="btn sm" data-act="pjb-ch" data-d="1" ${BB.c>=bk[3].length-1?'disabled':''}>Cap. ▶</button></div>
    <div class="pjw-scroll" id="pj-body">${ch.map((t,i)=>`<button class="pjw-v" data-act="pjb-v" data-v="${i}" aria-current="${on===i}"><span class="h">${esc(bk[1])} ${BB.c+1}:${i+1}</span><p>${esc(t)}</p></button>`).join('')}</div></section>`;
}
/* ===== Texto libre: escribir lo que quieras y proyectarlo; las notas se guardan en este equipo ===== */
const PJ_TXT_QUICK=[['Bienvenidos','Bienvenidos a la casa de Dios'],['Oremos','Oremos'],['Ofrenda','Momento de la ofrenda'],['Santa Cena','Santa Cena'],['Bautismos','Servicio de bautismos'],['Silencio','Guardemos silencio, por favor']];
function pjNotes(){ try{ return JSON.parse(localStorage.getItem('vdn-notes')||'[]')||[]; }catch{ return []; } }
function pjNotesSave(L){ try{ localStorage.setItem('vdn-notes',JSON.stringify(L.slice(0,200))); }catch{} }
function pjTxt(){ if(!PJ.note) PJ.note={id:'',title:'',text:''}; return PJ.note; }
function pjTxtSlides(){ return String(pjTxt().text||'').replace(/\r\n?|[\u2028\u2029\u0085]/g,'\n').split(/\n\s*\n/).map(x=>x.replace(/\s+$/,'').replace(/^\s*\n/,'')).filter(x=>x.trim()); }
/* Una cita pegada (código + título arriba, luego párrafos) se proyecta igual que el Mensaje:
   modo lectura, rueda del mouse, referencia abajo, y se ve en la escena Biblia/Mensaje de OBS. */
/* Cita con la referencia ABAJO (texto… y al final «64-0719 La Fiesta De Las Trompetas»): se pasa la referencia arriba */
const PJ_CODE_RX=/(?<!\d)(\d{2})\s?[-‐‑‒–—]\s?(\d{4})([A-Za-z]{0,2})(?!\d)/;
function pjFooterFirst(text){ const T=String(text||'').replace(/\r\n?|[\u2028\u2029\u0085]/g,'\n').replace(/\s+$/,''); const L=T.split('\n'); let last=L.length-1; while(last>=0&&!L[last].trim()) last--;
  for(let k=last;k>=Math.max(1,last-2);k--){ if(!PJ_CODE_RX.test(L[k])) continue; if(L[k].replace(PJ_CODE_RX,'').split(/\s+/).filter(w=>/\p{L}{2}/u.test(w)).length>9) return null;   // una línea larga con un código en medio no es una referencia
    if(k<=1) return null;   // en las primeras líneas es un encabezado normal (el título puede ocupar 2 líneas)
    const after=L.slice(k+1,last+1).map(x=>x.trim()).filter(Boolean); if(after.length>1||after.some(x=>x.split(/\s+/).length>12)) return null;   // después del código solo puede ir el título
    const head=L.slice(k,last+1).map(x=>x.trim()).filter(Boolean).join(' '); const body=L.slice(0,k).join('\n').trim(); if(!body||body.split(/\s+/).length<12) return null;
    if(L.slice(0,Math.min(4,k)).some(x=>PJ_CODE_RX.test(x))) return null;   // ya tiene la referencia arriba
    return {text:head+'\n'+body, foot:true}; }
  return null; }
function pjCitaParse(text){ const FF=pjFooterFirst(text); if(FF) text=FF.text; const T0=String(text||'').replace(/\r\n?|[\u2028\u2029\u0085]/g,'\n').trim(); if(!T0) return null; const L0=T0.split('\n');
  /* el código puede venir en la 1.ª línea o después de un encabezado (ej. "CITA 1 …") */
  const RX=/(?<!\d)(\d{2})\s?[-‐‑‒–—]\s?(\d{4})([A-Za-z]{0,2})/; let hi=-1; for(let k=0;k<Math.min(4,L0.length);k++) if(RX.test(L0[k])){ hi=k; break; } if(hi<0) return null;
  const lines=L0.slice(hi); const h=lines[0]; const m=RX.exec(h);
  const code=`${m[1]}-${m[2]}${(m[3]||'').toUpperCase()}`; const title=(h.slice(0,m.index)+' '+h.slice(m.index+m[0].length)).replace(/\*\*|==|\*/g,'').replace(/^[\s·\-–—:]+|[\s·\-–—:]+$/g,'').replace(/\s+/g,' ').trim();
  const body=lines.slice(1).join('\n').trim(); if(!body) return null; const paras=[];
  for(const blk of body.split(/\n\s*\n/)){ let b=blk.trim(); if(!b) continue; let n=''; const nm=/^(?:E-)?(\d{1,4})[ \t]*[.)\-–]?[ \t]+(?=\S)/.exec(b); if(nm){ n=nm[1]; b=b.slice(nm[0].length); }
    const P=vdnParse(b.replace(/\s*\n\s*/g,' ')); paras.push({n,t:P.t,hl:P.R}); }
  if(!paras.length) return null; let hh=0; for(const c of code+title+body) hh=(hh*31+c.charCodeAt(0))|0;
  /* si el Mensaje está en la biblioteca, se usa su título correcto */ const x=(typeof MS!=='undefined'&&MS.list||[]).find(z=>(z.code||'').toUpperCase()===code||(z.code||'').toUpperCase().startsWith(code.slice(0,7)));
  return {id:'cita-'+(hh>>>0).toString(36),code:x?x.code:code,title:x?x.title:title,place:x?x.place||'':'',paras,foot:!!FF}; }
function pjCitaBody(body){ const paras=[]; for(const blk of String(body||'').replace(/\r\n?|[\u2028\u2029\u0085]/g,'\n').split(/\n\s*\n/)){ let b=blk.trim(); if(!b) continue; let n=''; const nm=/^(?:E-)?(\d{1,4})[ \t]*[.)\-–]?[ \t]+(?=\S)/.exec(b); if(nm){ n=nm[1]; b=b.slice(nm[0].length); }
    const P=vdnParse(b.replace(/\s*\n\s*/g,' ')); paras.push({n,t:P.t,hl:P.R}); } return paras; }
function pjCitaShow(C,i){ const P=C.paras[i]; if(!P) return; pjSend({mode:'text',read:true,title:C.title,text:P.t,num:P.n,label:C.code?'Mensaje':'Texto',ref:C.code?[C.code,C.title].filter(Boolean).join('\n'):(C.title||''),sc:0,auto:0,idx:i,total:C.paras.length,songId:null,programId:null,
  sermon:{id:C.id,p:i,part:0,title:C.title,code:C.code,date:'',place:C.place||'',hl:P.hl,paras:C.paras.map(x=>({n:x.n,t:x.t,hl:x.hl}))}}); }
function pjTxtShow(i){ const n=pjTxt(); const C=pjCitaParse(n.text);
  /* La cita se proyecta tal como la mandaste (con tus negritas), sin salir de Texto. Si el sistema la ubicó,
     se usan el título, lugar y número de párrafo correctos del Mensaje. */
  /* solo se usa lo que el sistema ubicó si de verdad coincide: si no, se inventaría el título de otro Mensaje */
  const F=(PJ.found||[]).filter(f=>(f.sim||0)>=0.6); if(C&&F.length&&(!C.code||(F[0].code||'').slice(0,7)===C.code.slice(0,7))){ const f0=F[0]; C.code=f0.code||C.code; C.title=f0.title||C.title; C.place=f0.place||C.place;
    C.paras.forEach((p,k)=>{ const f=F[k]; if(f&&f.sid===f0.sid&&f.n) p.n=String(f.n); }); }
  /* Sin encabezado (solo el párrafo pegado): si el sistema lo ubicó en un Mensaje, o si es un texto largo,
     se proyecta igual en modo lectura para poder bajar con la rueda del mouse */
  if(!C){ const B=pjCitaBody(n.text); const big=B.length&&(F.length||(B.length===1&&B[0].t.length>260));
    if(big){ const f0=F[0]||{}; let hh=0; for(const c of n.text) hh=(hh*31+c.charCodeAt(0))|0;
      B.forEach((p,k)=>{ const f=F[k]; if(f&&f.sid===f0.sid&&f.n) p.n=String(f.n); });
      const X={id:'cita-_'+(hh>>>0).toString(36),code:f0.code||'',title:f0.title||'',place:f0.place||'',paras:B};   // texto propio: sin título abajo
      return pjCitaShow(X,Math.max(0,Math.min(B.length-1,i))); } }
  if(C){ /* la cita entera: la diapositiva 0 es el título (si va arriba), así que se empieza en el primer párrafo */ return pjCitaShow(C,Math.max(0,Math.min(C.paras.length-1,C.foot?i:(i>0?i-1:0)))); }
  const sl=pjTxtSlides(); if(!sl[i]) return toast('Escribe algo primero.'); pjSend({mode:'text',title:n.title||'Nota',text:sl[i],label:'Nota',idx:i,total:sl.length,songId:null,programId:null}); }
function pjTxtLib(){ const L=pjNotes(); const n=pjTxt();
  return `<div style="padding:8px"><button class="btn pri" data-act="pjt-new" style="width:100%">＋ Nueva nota</button></div>
    <div class="pjw-scroll">${L.length?`<p class="pj-sug-h">Mis notas (${L.length})</p>`+L.map(x=>`<button class="pjw-row${n.id===x.id?' sel':''}" data-act="pjt-open" data-id="${esc(x.id)}"><span class="t" style="text-transform:none">${esc(x.title||x.text.split('\n')[0].slice(0,40)||'Nota')}<small>${esc(x.text.replace(/\s+/g,' ').slice(0,60))}</small></span></button>`).join(''):''}
      <p class="pj-sug-h">Rápidas (un clic y sale en pantalla)</p>${PJ_TXT_QUICK.map(([t,x],i)=>`<button class="pjw-row" data-act="pjt-quick" data-i="${i}"><span class="t" style="text-transform:none">${esc(t)}<small>${esc(x)}</small></span></button>`).join('')}</div>`; }
function pjTxtCenter(r){ const n=pjTxt(); const sl=pjTxtSlides(); const live=r&&r.mode==='text'&&r.label==='Nota'?r.idx:(r&&r.mode==='text'&&r.sermon&&/^cita-/.test(r.sermon.id||'')?(+r.sermon.p||0)+(/^cita-_/.test(r.sermon.id)?0:1):-1);
  return `<section class="pjw-sl"><div class="pjw-h">Texto libre<span class="sp"></span><span style="text-transform:none;letter-spacing:0">Ctrl+Enter proyecta</span></div>
    <div class="pjw-scroll" id="pjt-scroll" style="display:grid;grid-template-columns:minmax(0,1fr);gap:8px;align-content:start;padding:10px 12px">
      <input id="pjt-title" class="input" placeholder="Título (opcional, no sale en pantalla)" value="${esc(n.title)}">
      <div class="pjt-wa"><span>Negrita de WhatsApp sale como:</span><button type="button" class="btn sm${pjWaPref()==='h'?' pri':''}" data-act="pjt-wa" data-v="h">✨ Resaltado</button><button type="button" class="btn sm${pjWaPref()==='b'?' pri':''}" data-act="pjt-wa" data-v="b"><b>B</b> Negrita</button></div>
      <p id="pjt-pinfo" class="pjt-pinfo" ${PJ.pasteInfo?'':'hidden'}>${esc(PJ.pasteInfo||'')}</p>
      <div id="pjt-found">${pjFoundHtml()}</div>
      <textarea id="pjt-text" placeholder="Escribe aquí lo que quieres mostrar…&#10;&#10;Deja una línea en blanco para hacer otra diapositiva.&#10;&#10;Si pegas una cita del Mensaje (por ejemplo: 64-0719 La Fiesta De Las Trompetas · 291 Ahora, ¡lo mismo…) la reconozco y te ofrezco proyectarla como Mensaje." style="min-height:180px;resize:vertical;font:17px/1.45 var(--f-sans,system-ui);padding:10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:inherit">${esc(n.text)}</textarea>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn pri" data-act="pjt-show">📺 Proyectar</button><button class="btn" data-act="pjt-save">💾 Guardar nota</button>${n.id?`<button class="btn ghost" data-act="pjt-del">🗑 Borrar nota</button>`:''}<button class="btn ghost" data-act="pjt-clear">Limpiar</button></div>
      ${sl.length>1?`<p class="pj-sug-h" style="margin:4px 0 0">Diapositivas (clic para proyectar · ← → para pasar)</p>`:''}
      <div id="pjt-slides" style="display:grid;gap:6px">${sl.length>1?sl.map((x,i)=>`<button class="pjw-v" data-act="pjt-slide" data-i="${i}" aria-current="${live===i}"><span class="h">Diapositiva <b>${i+1}</b></span><p>${msRich(x,null,'pjm-hlx')}</p></button>`).join(''):''}</div>
    </div></section>`; }
document.addEventListener('input',e=>{ const t=e.target; if(t.id==='pjt-text'){ pjTxt().text=t.value; pjDetectSoon(); clearTimeout(PJ.ttT); PJ.ttT=setTimeout(()=>{ const box=$('#pjt-slides'); if(box){ const sl=pjTxtSlides(); box.innerHTML=sl.length>1?sl.map((x,i)=>`<button class="pjw-v" data-act="pjt-slide" data-i="${i}"><span class="h">Diapositiva <b>${i+1}</b></span><p>${msRich(x,null,'pjm-hlx')}</p></button>`).join(''):''; } },250); } else if(t.id==='pjt-title') pjTxt().title=t.value; });
/* Pegar una cita con negritas (WhatsApp, Word): se guardan como *así* para resaltarlas al proyectar */
/* Negrita de WhatsApp: se proyecta como resaltado amarillo (por defecto) o como negrita */
function pjWaPref(){ try{ return localStorage.getItem('vdn-wa-bold')==='b'?'b':'h'; }catch{ return 'h'; } }
/* Convierte el formato de WhatsApp (*negrita*, _cursiva_, ~tachado~, ```mono```) al de la app */
function pjWaText(t){ const mk=pjWaPref()==='b'?'**':'*'; let n=0;
  t=String(t).replace(/```([\s\S]*?)```/g,'$1').replace(/(^|[\s(¡¿"“])~([^~\n]+?)~(?=[\s.,;:!?)"”]|$)/gm,'$1$2').replace(/(^|[\s(¡¿"“])_([^_\n]+?)_(?=[\s.,;:!?)"”]|$)/gm,'$1$2');
  /* *texto* de WhatsApp (sin tocar ** ni ==) */
  t=t.replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)(?<!\s)\*(?!\*)/gm,(m0,pre,x)=>{ n++; return pre+mk+x+mk; }); return {t,n}; }
/* Del formato propio de WhatsApp saca el texto original del mensaje (con sus *asteriscos*) */
function pjWaRaw(wa,plain){ let strs=[]; const take=v=>{ if(typeof v==='string'){ if(v.length>15) strs.push(v); } else if(Array.isArray(v)) v.forEach(take); else if(v&&typeof v==='object') Object.values(v).forEach(take); };
  try{ take(JSON.parse(wa)); }catch{ strs=[String(wa)]; }
  const key=pjW(plain).slice(0,8).join(' '); const norm=t=>pjW(t.replace(/[*_~`]/g,'')).join(' ');
  /* el que más se parece a lo copiado y trae marcas de formato */
  let best='', bs=-1; for(const x of strs){ const nx=norm(x); const sc=(key&&nx.includes(key.split(' ').slice(0,4).join(' '))?2:0)+(/\*[^*\n]+\*/.test(x)?1:0)+Math.min(1,x.length/Math.max(1,plain.length)); if(sc>bs){ bs=sc; best=x; } }
  if(!best||!/\*[^*\n]+\*|_[^_\n]+_/.test(best)) return '';
  /* si se copió solo una parte, se recorta al mismo inicio y fin que lo copiado */
  if(plain&&plain.length<best.replace(/[*_~]/g,'').length*0.9){ const P=plain.trim(); const a0=P.slice(0,20), b0=P.slice(-20); const map=[]; let flat=''; for(let i=0;i<best.length;i++){ if('*_~'.includes(best[i])) continue; map.push(i); flat+=best[i]; }
    const ia=flat.indexOf(a0), ib=flat.lastIndexOf(b0); if(ia>=0&&ib>=ia){ let A=map[ia], B=map[ib+b0.length-1]+1; while(A>0&&'*_~'.includes(best[A-1])) A--; while(B<best.length&&'*_~'.includes(best[B])) B++; return best.slice(A,B); } }
  return best; }
/* Pegar: reconoce las negritas venga como venga (texto de WhatsApp con *asteriscos*, o copiado con formato de WhatsApp Web, Word, Docs) */
document.addEventListener('paste',e=>{ const t=e.target; if(!t||(t.id!=='pjt-text'&&t.id!=='pje-t')) return; const cd=e.clipboardData; if(!cd) return;
  const html=cd.getData('text/html')||''; let plain=cd.getData('text/plain')||''; const mk=pjWaPref()==='b'?'**':'*'; let txt='', n=0, how='';
  /* WhatsApp Web guarda además su propio formato ("application/whatsapp") con el texto original, que trae las *negritas* */
  let wa=''; try{ wa=cd.getData('application/whatsapp')||''; }catch{}
  if(wa){ const raw=pjWaRaw(wa,plain); if(raw) plain=raw; }
  if(html&&/<(b|strong)\b|font-weight\s*:\s*(bold|[6-9]00)/i.test(html)){
    const d=new DOMParser().parseFromString(html,'text/html'); const out=[];
    const isBold=c=>{ const tg=c.tagName; if(tg==='B'||tg==='STRONG') return true; const fw=(c.getAttribute('style')||'').match(/font-weight\s*:\s*(bold|\d+)/i); return !!(fw&&(fw[1]==='bold'||+fw[1]>=600)); };
    const walk=(nd,bold)=>{ for(const c of nd.childNodes){ if(c.nodeType===3){ const v=c.nodeValue.replace(/[ \t\r\n]+/g,' '); if(!v) continue; if(bold&&v.trim()){ n++; out.push(v.replace(/^(\s*)(.*?)(\s*)$/s,(m0,a,b2,c2)=>a+mk+b2+mk+c2)); } else out.push(v); continue; }
        if(c.nodeType!==1) continue; const tg=c.tagName; if(tg==='BR'){ out.push('\n'); continue; } if(/^(SCRIPT|STYLE|IMG)$/.test(tg)) continue;
        const blk=/^(P|DIV|LI|H\d|TR|SECTION|ARTICLE)$/.test(tg); if(blk&&out.length&&!/\n$/.test(out[out.length-1])) out.push('\n'); walk(c,bold||isBold(c)); if(blk) out.push('\n'); } };
    walk(d.body,false); txt=out.join(''); const esc2=mk.replace(/\*/g,'\\*'); txt=txt.replace(new RegExp(esc2+'(\\s*)'+esc2,'g'),'$1').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim(); how='html';
  }
  else if(plain){ const r=pjWaText(plain); txt=r.t; n=r.n; how='wa'; }
  /* Diagnóstico: si no llegaron negritas, se guarda en el registro del servidor qué mandó el portapapeles (para ajustar el reconocimiento) */
  if(!n){ try{ api('/api/diag',{method:'POST',body:JSON.stringify({k:'paste',types:[...(cd.types||[])],html:(wa?'WA:'+wa:html).slice(0,6000),plain:plain.slice(0,600)})}).catch(()=>{}); }catch{} }
  if(!txt) return; e.preventDefault(); const a=t.selectionStart, b=t.selectionEnd; t.value=t.value.slice(0,a)+txt+t.value.slice(b); t.selectionStart=t.selectionEnd=a+txt.length; t.dispatchEvent(new Event('input',{bubbles:true}));
  PJ.pasteInfo=n?`✓ Se pegó con ${n} parte${n>1?'s':''} en negrita → saldrán ${pjWaPref()==='b'?'en negrita':'resaltadas en amarillo'}.`:(/\d{2}\s?[-–]\s?\d{4}/.test(txt)?'Lo que copiaste no traía negritas. En WhatsApp: toca la flechita ▾ del mensaje → “Copiar”, y pégalo aquí; o márcalas con clic derecho.':'');
  const pi=document.getElementById('pjt-pinfo'); if(pi){ pi.textContent=PJ.pasteInfo; pi.hidden=!PJ.pasteInfo; } });
document.addEventListener('keydown',e=>{ if(e.target&&e.target.id==='pjt-text'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); pjTxtShow(0); } });
document.addEventListener('click',e=>{ const el=e.target.closest('[data-act^="pjt-"]'); if(!el) return; e.preventDefault(); const a=el.dataset.act;
  if(a==='pjt-wa'){ const v=el.dataset.v; try{ localStorage.setItem('vdn-wa-bold',v); }catch{}
    /* cambia también lo que ya está pegado */ const n0=pjTxt(); if(n0&&n0.text){ n0.text=v==='b'?n0.text.replace(/(^|[^*])\*(?!\*)([^*\n]+?)\*(?!\*)/g,'$1**$2**'):n0.text.replace(/\*\*([^*\n]+?)\*\*/g,'*$1*'); const ta=$('#pjt-text'); if(ta) ta.value=n0.text; pjDetectSoon(); }
    pjRender(); return; } const n=pjTxt();
  if(a==='pjt-new'||a==='pjt-clear'){ PJ.note={id:a==='pjt-clear'?n.id:'',title:a==='pjt-clear'?n.title:'',text:''}; pjRender(); setTimeout(()=>{ const t=$('#pjt-text'); if(t) t.focus(); },30); }
  else if(a==='pjt-open'){ const x=pjNotes().find(y=>y.id===el.dataset.id); if(x){ PJ.note={...x}; pjRender(); } }
  else if(a==='pjt-quick'){ const q=PJ_TXT_QUICK[+el.dataset.i]; PJ.note={id:'',title:q[0],text:q[1]}; pjRender(); pjTxtShow(0); }
  else if(a==='pjt-show') pjTxtShow(0);
  else if(a==='pjt-slide') pjTxtShow(+el.dataset.i);
  else if(a==='pjt-save'){ if(!n.text.trim()) return toast('Escribe algo primero.'); const L=pjNotes(); if(!n.id) n.id='n'+Date.now().toString(36); const i=L.findIndex(y=>y.id===n.id); const rec={id:n.id,title:n.title.trim(),text:n.text}; if(i>=0) L[i]=rec; else L.unshift(rec); pjNotesSave(L); toast('Nota guardada.'); pjRender(); }
  else if(a==='pjt-del'){ pjNotesSave(pjNotes().filter(y=>y.id!==n.id)); PJ.note={id:'',title:'',text:''}; toast('Nota borrada.'); pjRender(); }
});
/* ===== Citas del Mensaje: párrafos de varios mensajes para el culto ===== */
function pjCitesKey(){ return PJ.programId?'p:'+PJ.programId:'d:'+new Date(Date.now()-5*3600_000).toISOString().slice(0,10); }
function pjCites(){ const k=pjCitesKey(); if(PJ._citesFor!==k){ PJ._citesFor=k; let L=[]; const p=PJ.programId&&S.programs.get(PJ.programId); if(p&&Array.isArray(p.cites)) L=p.cites.slice(); else { try{ L=JSON.parse(localStorage.getItem('vdn-cites-'+k)||'[]')||[]; }catch{} } PJ.cites=L; } return PJ.cites||(PJ.cites=[]); }
function pjCitesSave(){ const k=pjCitesKey(); const L=pjCites(); try{ localStorage.setItem('vdn-cites-'+k,JSON.stringify(L.slice(0,200))); }catch{}
  const p=PJ.programId&&S.programs.get(PJ.programId); if(p&&!p._shared&&S.canWrite){ const np=JSON.parse(JSON.stringify(p)); np.cites=L; S.programs.set(np.id,np); clearTimeout(PJ.citesT); PJ.citesT=setTimeout(()=>writeDoc('programs',np),400); } }
function pjCiteAdd(c){ const L=pjCites(); if(L.some(x=>x.sid===c.sid&&x.n===c.n)){ toast('Esa cita ya está en la lista.'); return false; } L.push({sid:c.sid,code:c.code||'',title:c.title||'',place:c.place||'',i:c.i,n:c.n,snip:String(c.snip||'').slice(0,90),...(c.hl&&c.hl.length?{hl:c.hl}:{})}); pjCitesSave(); pjRender(); toast(`Cita agregada: ${c.code||c.title} · párrafo ${c.n}`); return true; }
function pjCitesHtml(r){ const L=pjCites(); const live=r&&r.mode==='text'&&r.sermon;
  return `<div class="pjc"><div class="pjc-h">📜 Citas del Mensaje <small>${L.length||''}</small></div>${L.length?L.map((c,k)=>`<button class="pjc-it${live&&live.id===c.sid&&String(r.num)===String(c.n)?' on':''}" data-act="pjc-go" data-k="${k}"><span class="n">¶${esc(c.n)}</span><span class="t"><b>${esc(c.title||c.code)}</b><small>${esc(c.code||'')}${c.snip?' · '+esc(c.snip):''}</small></span>${c.txt!=null||(c.hl&&c.hl.length)?'<span class="pjc-fmt" title="Tiene texto editado o resaltado">✨</span>':''}<span class="rm ed" data-act="pjc-ed" data-k="${k}" role="button" title="Editar texto, negrita y resaltado">✏️</span><span class="rm" data-act="pjc-rm" data-k="${k}" role="button" title="Quitar">×</span></button>`).join(''):`<p class="pj-side-tip" style="margin:4px 0">Doble clic (o «＋ Cita») en un párrafo del Mensaje, o pega la cita en la pestaña Texto.</p>`}</div>`; }
async function pjCiteGo(c){ try{ if(!MS.cur||MS.cur.id!==c.sid) await msOpen(c.sid,null); const s=MS.cur; if(!s) return; let i=s.paras.findIndex(p=>String(p.n)===String(c.n)); if(i<0) i=Math.min(c.i||0,s.paras.length-1);
  MS.p=i; MS.part=0; MS.auto=0; await msProject(); PJ.tab='msg'; pjRender(true); setTimeout(()=>{ const el=document.querySelector(`#pj-body [data-act="pjm-p"][data-i="${i}"]`); if(el) el.scrollIntoView({block:'center'}); },60); }catch(e){ toast('No se pudo abrir esa cita.'); } }
document.addEventListener('dblclick',e=>{ const el=e.target.closest('#pj-body [data-act="pjm-p"]'); if(!el||!PJ.open) return; const s=MS.cur; const i=+el.dataset.i; if(!s||!s.paras[i]) return; pjCiteAdd({sid:s.id,code:s.code,title:s.title,place:s.place,i,n:s.paras[i].n,snip:s.paras[i].t}); });
document.addEventListener('click',e=>{ const el=e.target.closest('[data-act^="pjc-"],[data-act^="pjf-"],[data-act="pjm-hl"],[data-act="pjm-br"]'); if(!el) return; e.preventDefault(); e.stopPropagation(); const a=el.dataset.act;
  if(a==='pjm-hl'){ const s=MS.cur, i=+el.dataset.i; if(!s) return; PJ.hlEdit=PJ.hlEdit&&PJ.hlEdit.sid===s.id&&PJ.hlEdit.i===i?null:{sid:s.id,i,st:'h'}; pjRender(); return; }
  if(a==='pjm-br'){ if(PJ.hlEdit){ PJ.hlEdit.st=el.dataset.st; pjRender(); } return; }
  if(a==='pjc-add'){ const s=MS.cur; const i=+el.dataset.i; if(s&&s.paras[i]) pjCiteAdd({sid:s.id,code:s.code,title:s.title,place:s.place,i,n:s.paras[i].n,snip:s.paras[i].t}); }
  else if(a==='pjc-rm'){ const L=pjCites(); L.splice(+el.dataset.k,1); pjCitesSave(); pjRender(); }
  else if(a==='pjc-go'){ const c=pjCites()[+el.dataset.k]; if(c) pjCiteGo(c); }
  else if(a==='pjc-ed'){ const c=pjCites()[+el.dataset.k]; if(c) pjCiteEdit(c); }
  else if(a==='pjf-ed'){ const c=(PJ.found||[])[+el.dataset.k]; if(!c) return; if(!pjCites().some(x=>x.sid===c.sid&&String(x.n)===String(c.n))) pjCiteAdd(c); const cc=pjCites().find(x=>x.sid===c.sid&&String(x.n)===String(c.n)); if(cc) pjCiteEdit(cc); }
  else if(a==='pjf-cmp'){ const k=+el.dataset.k; PJ.cmpK=PJ.cmpK===k?null:k; const box=$('#pjt-found'); if(box) box.innerHTML=pjFoundHtml(); }
  else if(a==='pjf-mv'){ const c=(PJ.found||[])[+el.dataset.k]; if(!c) return; const sm=PJ_SC.get(c.sid); if(!sm) return; const i=Math.max(0,Math.min(sm.paras.length-1,c.i+(+el.dataset.d))); c.i=i; c.n=sm.paras[i].n; c.snip=sm.paras[i].t; c.sim=pjSim(c.pasted||'',c.snip); c.hl=msHlFind(c.snip,pjBolds(c.pasted)); const box=$('#pjt-found'); if(box) box.innerHTML=pjFoundHtml(); }
  else if(a==='pjf-go'){ const c=(PJ.found||[])[+el.dataset.k]; if(c){ MS.hlTmp={sid:c.sid,n:c.n,hl:c.hl||[]}; pjCiteGo(c); } }
  else if(a==='pjf-add'){ const c=(PJ.found||[])[+el.dataset.k]; if(c) pjCiteAdd(c); }
  else if(a==='pjf-all'){ let n=0; for(const c of (PJ.found||[])) if(!pjCites().some(x=>x.sid===c.sid&&x.n===c.n)){ pjCites().push({sid:c.sid,code:c.code,title:c.title,place:c.place||'',i:c.i,n:c.n,snip:String(c.snip||'').slice(0,90),...(c.hl&&c.hl.length?{hl:c.hl}:{})}); n++; } pjCitesSave(); pjRender(); toast(`${n} citas agregadas.`); }
},true);
/* ---- Reconocer una cita pegada: código (64-0719) + número de párrafo, o por el texto ---- */
const PJ_SC=new Map();
async function pjSermon(id){ if(PJ_SC.has(id)) return PJ_SC.get(id); const s=await api('/api/sermons/'+encodeURIComponent(id)); PJ_SC.set(id,s); return s; }
const pjW=t=>msNorm(t).replace(/[^a-z0-9ñ ]+/g,' ').split(/\s+/).filter(w=>w.length>2);
function pjBestPara(s,txt){ const A=new Set(pjW(txt)); if(A.size<4) return -1; let bi=-1,bs=0; s.paras.forEach((p,i)=>{ const B=new Set(pjW(p.t)); let k=0; for(const w of A) if(B.has(w)) k++; const sc=k/A.size; if(sc>bs){ bs=sc; bi=i; } }); return bs>=0.6?bi:-1; }
/* Frases en negrita de lo pegado: *así* (WhatsApp) */
function pjBolds(t){ const L=[]; const re=/\*\*([^*\n]{2,}?)\*\*|==([^=\n]{2,}?)==|\*([^*\n]{2,}?)\*/g; let m; while((m=re.exec(String(t||'')))) L.push(m[1]!=null?{t:m[1],st:'b'}:m[2]!=null?{t:m[2],st:'s'}:{t:m[3],st:'h'}); return L; }
/* Ubica un bloque pegado: primero por el número de párrafo, si el texto coincide; si no, por lo que dice el texto,
   dentro del mismo Mensaje y, si hace falta, en toda la biblioteca (aunque sea otra traducción) */
async function pjLocate(s,txt,num,code,push){
  if(s){ let i=num?s.paras.findIndex(p=>String(p.n)===String(num)):-1; if(i>=0&&pjSim(txt,s.paras[i].t)>=0.5) return push(s,i,txt,num);
    const j=pjBestPara(s,txt); if(j>=0) return push(s,j,txt,num); }
  try{ const r=await api('/api/sermons/match',{method:'POST',body:JSON.stringify({text:txt,code:code||(s&&s.code)||''})}); const h=(r.hits||[])[0];
    /* si la cita trae su código, no se cambia por otro Mensaje parecido (ej. «Comunión» 65-1212 no es 59-1216) */
    if(h&&!(s&&h.id!==s.id)){ const s2=s&&s.id===h.id?s:await pjSermon(h.id); const k=s2.paras.findIndex(p=>String(p.n)===String(h.n)); if(k>=0) return push(s2,k,txt,num,h.score); } }catch{}
  if(s&&num){ const i=s.paras.findIndex(p=>String(p.n)===String(num)); if(i>=0) return push(s,i,txt,num); } }
async function pjDetect(text){
  const out=[]; PJ.miss=[]; const FF=pjFooterFirst(text); const T=String(FF?FF.text:(text||'')).replace(/\r\n?|[\u2028\u2029\u0085]/g,'\n'); if(T.trim().length<12) return out;
  if(!MS.list||!MS.list.length) await msLoadList(true); const list=MS.list||[];
  /* código del Mensaje: 63-1216, 63-1216M, 63–1216 (cualquier guion) */
  const re=/(?<!\d)(\d{2})\s?[-‐‑‒–—]\s?(\d{4})([A-Za-z]{0,2})(?![\d])/g; const hits=[]; let m; while((m=re.exec(T))){ let sf=m[3].toUpperCase(); if(sf==='AM'||sf==='A'||sf==='MA') sf='M'; else if(sf==='PM'||sf==='P'||sf==='N') sf='E'; else if(!/^[ME]?$/.test(sf)) sf=''; hits.push({at:m.index,end:re.lastIndex,code:`${m[1]}-${m[2]}${sf}`}); }
  const seenP=new Set();
  const push=(s,i,pasted,reqN,score)=>{ const k=s.id+'#'+i; if(seenP.has(k)) return; seenP.add(k); const sim=pjSim(pasted,s.paras[i].t); out.push({sid:s.id,code:s.code,title:s.title,place:s.place,i,n:s.paras[i].n,snip:s.paras[i].t,pasted,reqN,sim:score!=null?Math.max(sim,Math.min(1,score)):sim,hl:msHlFind(s.paras[i].t,pjBolds(pasted))}); };
  for(let h=0;h<hits.length;h++){ const H=hits[h]; const seg=T.slice(H.end,h+1<hits.length?hits[h+1].at:T.length); const line=seg.split('\n')[0];
    let cands=list.filter(x=>(x.code||'').toUpperCase().startsWith(H.code.slice(0,7))); if(H.code.length>7){ const ex=cands.filter(x=>x.code.toUpperCase()===H.code); if(ex.length) cands=ex; }
    const tw=new Set(pjW(line));
    /* si el código no está, se busca por el título escrito en la misma línea */
    if(!cands.length&&tw.size>=2){ const sc=x=>{ const w=pjW(x.title); return w.length?w.filter(v=>tw.has(v)).length/w.length:0; }; const best=list.map(x=>[x,sc(x)]).sort((a,b)=>b[1]-a[1])[0]; if(best&&best[1]>=0.7) cands=[best[0]]; }
    if(cands.length>1) cands.sort((a,b)=>pjW(b.title).filter(w=>tw.has(w)).length-pjW(a.title).filter(w=>tw.has(w)).length);
    const x=cands[0]; if(!x){ /* el código no está: se busca por el texto en toda la biblioteca */ const n1=out.length; const body0=seg.slice(line.length);
      for(const blk of (body0.trim()?body0:seg).split(/\n\s*\n/)){ const b=blk.trim(); if(pjW(b).length<6) continue; const nm=/^(?:E-)?(\d{1,4})[ \t]*[.)\-–]?[ \t]+(?=\S)/.exec(b); await pjLocate(null,nm?b.slice(nm[0].length):b,nm?nm[1]:null,H.code,push); }
      if(out.length===n1) PJ.miss=(PJ.miss||[]).concat({code:H.code,why:'no'}); continue; } let s; try{ s=await pjSermon(x.id); }catch{ PJ.miss=(PJ.miss||[]).concat({code:H.code,why:'err'}); continue; } const n0=out.length;
    /* cada número de párrafo al inicio de una línea es un párrafo distinto (112 …, 113 …) */
    const body=seg.slice(line.length); const P=[]; const pr=/(?:^|\n)[ \t]*(?:E-)?(\d{1,4})[ \t]*[.)\-–]?[ \t]+(?=\S)/g; let q; while((q=pr.exec(body))) P.push({n:q[1],at:q.index,st:pr.lastIndex});
    /* bloques separados por línea en blanco; si empiezan con número, ese es el párrafo pedido */
    const blocks=[]; for(const blk of body.split(/\n\s*\n/)){ const b=blk.trim(); if(!b) continue; const nm=/^(?:E-)?(\d{1,4})[ \t]*[.)\-–]?[ \t]+(?=\S)/.exec(b); blocks.push({n:nm?nm[1]:null,txt:nm?b.slice(nm[0].length):b}); }
    if(!blocks.length&&seg.trim()) blocks.push({n:null,txt:seg.trim()});
    for(const B of blocks){ await pjLocate(s,B.txt,B.n,H.code,push); }
    if(out.length===n0) PJ.miss=(PJ.miss||[]).concat({code:s.code||H.code,title:s.title,why:'para'});
  }
  if(!out.length&&!hits.length){ /* sin código: se busca en todos los Mensajes por lo que dice cada bloque */
    for(const blk of T.split(/\n\s*\n/)){ const b=blk.trim(); if(pjW(b).length<6) continue; const nm=/^(?:E-)?(\d{1,4})[ \t]*[.)\-–]?[ \t]+(?=\S)/.exec(b); await pjLocate(null,nm?b.slice(nm[0].length):b,nm?nm[1]:null,'',push); } }
  return out; }
function pjDetectSoon(){ PJ.cmpK=null; clearTimeout(PJ.detT); PJ.detT=setTimeout(async()=>{ const t=pjTxt().text; PJ.found=await pjDetect(t).catch(()=>[]); const box=$('#pjt-found'); if(box) box.innerHTML=pjFoundHtml(); },700); }
function pjSim(a,b){ const A=pjW(a), B=new Set(pjW(b)); if(!A.length) return 0; let k=0; for(const w of A) if(B.has(w)) k++; return k/A.length; }
/* Comparar palabra por palabra (LCS): marca lo que sobra o falta */
function pjDiff(a,b){ const ta=String(a).split(/(\s+)/).filter(x=>x.trim()), tb=String(b).split(/(\s+)/).filter(x=>x.trim()); const na=ta.map(w=>pjW(w).join('')), nb=tb.map(w=>pjW(w).join(''));
  const A=na.slice(0,600), B=nb.slice(0,600); const n=A.length, m=B.length; const L=Array.from({length:n+1},()=>new Uint16Array(m+1));
  for(let i=n-1;i>=0;i--) for(let j=m-1;j>=0;j--) L[i][j]=A[i]&&A[i]===B[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  const okA=new Set(), okB=new Set(); for(let i=0,j=0;i<n&&j<m;){ if(A[i]&&A[i]===B[j]){ okA.add(i); okB.add(j); i++; j++; } else if(L[i+1][j]>=L[i][j+1]) i++; else j++; }
  const paint=(t,ok,cls)=>t.map((w,i)=>ok.has(i)||!pjW(w).length?esc(w):`<mark class="${cls}">${esc(w)}</mark>`).join(' ');
  return {a:paint(ta,okA,'dx-a'),b:paint(tb,okB,'dx-b'),pct:Math.round(100*okA.size/Math.max(1,ta.filter(w=>pjW(w).length).length))}; }
function pjFoundHtml(){ const F=PJ.found||[]; const M=(PJ.miss||[]).filter(m=>!F.some(f=>(f.code||'').startsWith(m.code.slice(0,7))));
  const miss=M.map(m=>`<div class="pjf-it warn"><span>⚠ ${m.why==='no'?`Veo el código <b>${esc(m.code)}</b>, pero ese Mensaje no está en tu biblioteca de Mensajes. Revisa el código, o impórtalo en la sección Mensaje.`:m.why==='para'?`Encontré el Mensaje <b>${esc(m.code)} · ${esc(m.title||'')}</b>, pero no encontré ese texto en ninguno de sus párrafos (ni en otros Mensajes). Toca <b>📺 Proyectar</b>: sale tal como lo pegaste, igual que un Mensaje (rueda del mouse, referencia abajo y escena Biblia de OBS).`:`No se pudo abrir el Mensaje <b>${esc(m.code)}</b>. Revisa la conexión.`}</span></div>`).join('');
  if(!F.length) return miss?`<div class="pjf">${miss}</div>`:'';
  return `<div class="pjf">${F.map((c,k)=>{ const warn=c.reqN&&String(c.reqN)!==String(c.n); const open=PJ.cmpK===k; const d=open?pjDiff(c.pasted||'',c.snip||''):null;
    return `<div class="pjf-it${warn?' warn':''}"><span>📜 Es del Mensaje <b>${esc(c.code||'')} · ${esc(c.title)}</b> · Párrafo <b>${esc(c.n)}</b>${c.hl&&c.hl.length?` <small class="pjf-sim ok">✨ ${c.hl.length} resaltado${c.hl.length>1?'s':''}</small>`:''}${c.sim!=null?` <small class="pjf-sim ${c.sim>=0.85?'ok':c.sim>=0.6?'mid':'bad'}">${Math.round(c.sim*100)}% igual</small>`:''}${warn?`<br><small>⚠ Pegaste el párrafo <b>${esc(c.reqN)}</b>, pero en este Mensaje el texto coincide con el <b>${esc(c.n)}</b>. Compara antes de proyectar.</small>`:''}</span>
      <span class="acts"><button class="btn sm" data-act="pjf-cmp" data-k="${k}">${open?'Cerrar comparación':'🔍 Ver y comparar'}</button><button class="btn pri sm" data-act="pjf-go" data-k="${k}">📺 Proyectar como Mensaje</button><button class="btn sm" data-act="pjf-add" data-k="${k}">＋ A citas</button><button class="btn sm" data-act="pjf-ed" data-k="${k}" title="Agregar a citas y editar con negrita o resaltado">✏️ Editar</button></span>
      ${open?`<div class="pjf-cmp"><div><h5>Lo que pegaste</h5><p>${d.a}</p></div><div><h5>Párrafo ${esc(c.n)} del Mensaje <span class="pjf-sim ${d.pct>=85?'ok':d.pct>=60?'mid':'bad'}">${d.pct}% igual</span></h5><p>${d.b}</p></div>
        <div class="pjf-nav"><button class="btn sm" data-act="pjf-mv" data-k="${k}" data-d="-1">‹ Párrafo anterior</button><small><mark class="dx-a">rojo</mark> = solo en lo pegado · <mark class="dx-b">amarillo</mark> = solo en el Mensaje</small><button class="btn sm" data-act="pjf-mv" data-k="${k}" data-d="1">Párrafo siguiente ›</button></div></div>`:''}</div>`; }).join('')}${miss}${F.length>1?`<button class="btn sm" data-act="pjf-all">＋ Agregar las ${F.length} a citas</button>`:''}</div>`; }
function pjMsgLib(){
  if(typeof MS==='undefined') return ''; if(!MS.list||!MS.list.length){ const was=MS.list; msLoadList(true).then(()=>{ if(PJ.open&&PJ.tab==='msg'&&MS.list&&(MS.list.length||!was)) pjRender(); });
    if(MS.list&&!MS.list.length&&document.getElementById('dk-sync')){ clearTimeout(PJ.msRetry); PJ.msRetry=setTimeout(()=>{ if(PJ.open&&PJ.tab==='msg') pjRender(); },5000);
      return `<p class="pj-sug-h" style="padding:12px">⏳ Los Mensajes todavía se están bajando a esta PC (necesita internet la primera vez). Aparecen aquí solos en cuanto terminen.</p>`; }
    if(MS.list&&!MS.list.length) return '<p class="pj-sug-h" style="padding:12px">Aún no hay mensajes. Impórtalos desde la sección Mensaje.</p>';
    return '<p class="pj-sug-h">Cargando mensajes…</p>'; }
  const q=msNorm(PJ.mq||'').trim(); const L=q?MS.list.filter(x=>msNorm(`${x.code} ${x.title} ${x.place||''}`).includes(q)):MS.list;
  const fq=(PJ.mf||'').trim();
  return `<div class="pjw-q"><input id="pjm-q" type="search" placeholder="Buscar mensaje por título o código" value="${esc(PJ.mq||'')}" autocomplete="off" aria-label="Buscar mensaje"></div>
    <div class="pjw-q pjm-fq"><input id="pjm-f" type="search" placeholder="🔎 Buscar frase o palabras en todos los mensajes" value="${esc(PJ.mf||'')}" autocomplete="off" aria-label="Buscar frase en los mensajes"></div>
    ${fq.length>=3?pjMsgHits():`<div class="pjw-scroll" id="pjm-list">${pjDeepBtn()}${L.slice(0,400).map(x=>`<button class="pjw-row${MS.curId===x.id?' sel':''}" data-act="pjm-open" data-id="${esc(x.id)}"><span class="t" style="text-transform:none">${esc(x.title)}<small>${esc(x.code||'')}${x.place?' · '+esc(x.place):''}</small></span></button>`).join('')||'<p class="pj-sug-h">Sin resultados.</p>'}</div>`}`;
}
/* Búsqueda por frase o palabras dentro de todos los Mensajes */
function pjMark(text,q){
  const toks=msNorm(q||'').split(/[^a-z0-9ñ]+/).filter(t=>t.length>1); if(!toks.length) return esc(text);
  const t=String(text||''); const n=[...t].map(c=>(c.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()[0])||c).join('');
  const hit=new Array(t.length).fill(false); const ph=toks.join(' '); let k=n.indexOf(ph);
  while(k>=0){ for(let x=k;x<k+ph.length;x++) hit[x]=true; k=n.indexOf(ph,k+ph.length); }
  const isW=c=>/[a-z0-9ñ]/.test(c||'');
  for(const w of toks){ if(w.length<3) continue; let i=n.indexOf(w); while(i>=0){ if(!isW(n[i-1])) for(let x=i;x<i+w.length;x++) hit[x]=true; i=n.indexOf(w,i+w.length); } }
  let out='', on=false; for(let i=0;i<t.length;i++){ if(hit[i]!==on){ out+=on?'</mark>':'<mark>'; on=hit[i]; } out+=esc(t[i]); } return out+(on?'</mark>':'');
}
function pjMsgSearch(){ const q=(PJ.mf||'').trim(); if(q.length<3){ PJ.mfRes=null; return; } if(PJ.mfRes&&PJ.mfRes.q===q) return;
  const my=PJ.mfSeq=(PJ.mfSeq||0)+1; PJ.mfRes={q,loading:true};
  api('/api/sermons/search?q='+encodeURIComponent(q)).then(d=>{ if(my!==PJ.mfSeq) return; PJ.mfRes={q,paras:d.paras||[],more:!!d.more}; pjMsgListRefresh(); })
    .catch(()=>{ if(my===PJ.mfSeq){ PJ.mfRes={q,paras:[],err:true}; pjMsgListRefresh(); } }); }
function pjBDeep(){ PJ.bqDeep=0; bbDeepGo(PJ.bq,()=>{ if(PJ.open&&PJ.tab==='bible'){ pjRender(); } }); }
/* Búsqueda profunda (con IA) desde el culto en vivo: encuentra el pasaje aunque no se recuerde exacto */
function pjDeepBtn(q){ return (typeof MS!=='undefined'&&MS.en)?'':`<button class="btn sm pjm-deepb" data-act="pjm-deep" title="Encuentra el pasaje aunque solo recuerdes la idea, otras palabras o con faltas">🔎 Búsqueda profunda${q?'':' (aunque no sea exacto)'}</button>`; }
function pjDeepGo(){ const q=(PJ.mf||'').trim(); if(q.length<3){ const f=$('#pjm-f'); if(f){ f.placeholder='🔎 Escribe lo que recuerdes del pasaje y presiona Enter'; f.focus(); } PJ.mfWantDeep=1; toast('Escribe lo que recuerdes del pasaje (aunque no sea exacto) y presiona Enter.'); return; } PJ.mfWantDeep=0; const my=PJ.mfSeq=(PJ.mfSeq||0)+1; PJ.mfDeep={q,loading:true}; pjMsgListRefresh();
  api('/api/sermons/profunda?q='+encodeURIComponent(q)).then(r=>{ if(my!==PJ.mfSeq) return; PJ.mfDeep={q,...r}; pjMsgListRefresh(); }).catch(()=>{ if(my===PJ.mfSeq){ PJ.mfDeep={q,err:true}; pjMsgListRefresh(); } }); }
function pjDeepHits(){ const R=PJ.mfDeep; const head=`<div class="pjm-deeph"><b>🔎 Búsqueda profunda</b><span style="flex:1"></span><button class="btn sm ghost" data-act="pjm-deep-off">✕ Volver</button></div>`;
  if(R.loading) return `<div class="pjw-scroll" id="pjm-list">${head}<p class="pj-sug-h">Buscando a fondo… (unos segundos)</p></div>`;
  if(R.err) return `<div class="pjw-scroll" id="pjm-list">${head}<p class="pj-sug-h">No se pudo buscar ahora. Inténtalo de nuevo.</p></div>`;
  const hq=(R.palabras||[]).join(' ')||R.q; const row=h=>`<button class="pjw-row pjm-hit" data-act="pjm-hit" data-id="${esc(h.id)}" data-n="${esc(h.n)}" data-q="${esc(hq)}"><span class="t" style="text-transform:none"><span class="pjm-ti">${esc(h.title)}</span><small>${esc(h.code||'')} · Párrafo ${esc(h.n)}</small><span class="snip">${typeof msMarkDeep==='function'?msMarkDeep(h.snip,R.palabras||[]):pjMark(h.snip,hq)}</span></span></button>`;
  const P=R.picks||[], O=R.others||[]; let h='';
  if(P.length) h+=`<p class="pj-sug-h">✨ Los que mejor coinciden · clic para abrirlo</p>`+P.map(row).join('');
  if(O.length) h+=`<p class="pj-sug-h">${P.length?'Otros parecidos':R.ia===false?'Ordenados por parecido (sin la ayuda de la IA)':'Parecidos'}</p>`+O.map(row).join('');
  return `<div class="pjw-scroll pjm-hits" id="pjm-list">${head}${h||'<p class="pj-sug-h">No encontré nada parecido. Prueba con otras palabras que recuerdes (un nombre, un lugar, una palabra poco común).</p>'}</div>`; }
function pjMsgHits(){ if(PJ.mfDeep&&PJ.mfDeep.q===(PJ.mf||'').trim()) return pjDeepHits(); pjMsgSearch(); const R=PJ.mfRes||{};
  if(R.loading) return '<div class="pjw-scroll" id="pjm-list"><p class="pj-sug-h">Buscando en todos los mensajes…</p></div>';
  const P=R.paras||[]; if(!P.length) return `<div class="pjw-scroll" id="pjm-list"><p class="pj-sug-h">${R.err?'No se pudo buscar.':'No aparece con esas palabras exactas.'}</p>${pjDeepBtn()}</div>`;
  return `<div class="pjw-scroll pjm-hits" id="pjm-list"><p class="pj-sug-h pjm-hh"><span>${P.length}${R.more?'+':''} párrafo${P.length>1?'s':''} · clic para abrirlo</span>${pjDeepBtn(1)}</p>${P.map(h=>`<button class="pjw-row pjm-hit" data-act="pjm-hit" data-id="${esc(h.id)}" data-n="${esc(h.n)}"><span class="t" style="text-transform:none"><span class="pjm-ti">${esc(h.title)}</span><small>${esc(h.code||'')} · Párrafo ${esc(h.n)}${h.exact?' · <b>frase exacta</b>':''}</small><span class="snip">${pjMark(h.snip,R.q)}</span></span></button>`).join('')}</div>`; }
function pjMsgListRefresh(){ const box=$('#pjm-list'); if(!box) return; const tmp=document.createElement('div'); tmp.innerHTML=pjMsgLib(); const nl=tmp.querySelector('#pjm-list'); if(nl){ box.className=nl.className; box.innerHTML=nl.innerHTML; } }
/* Buscar dentro del Mensaje abierto: resalta, cuenta y salta entre los párrafos que tienen la frase */
function pjInFind(jump){
  const body=$('#pj-body'), s=typeof MS!=='undefined'&&MS.cur; if(!body||!s) return;
  const q=(PJ.mi||'').trim(), nq=msNorm(q).replace(/\s+/g,' '); const hits=[];
  body.querySelectorAll('.pjw-v[data-i]').forEach(el=>{ const i=+el.dataset.i, p=s.paras[i]; if(!p) return; const P=el.querySelector('p');
    const ok=nq.length>=2&&msNorm(p.t).replace(/\s+/g,' ').includes(nq);
    el.classList.toggle('pjm-match',ok); el.classList.remove('pjm-cur');
    if(ok){ hits.push(el); P.innerHTML=pjMark(p.t,q); } else if(!(PJ.hit&&PJ.hit.id===s.id&&PJ.hit.i===i)) P.textContent=p.t; });
  PJ.miHits=hits.length; if(PJ.miK==null||PJ.miK>=hits.length) PJ.miK=0;
  const c=$('#pjm-inc'); if(c) c.textContent=nq.length<2?'':hits.length?`${PJ.miK+1} de ${hits.length}`:'0';
  if(hits.length){ const el=hits[PJ.miK]; el.classList.add('pjm-cur'); if(jump) el.scrollIntoView({block:'center'}); }
}
/* Título de arriba: lo que se está trabajando en la pestaña abierta (no la última alabanza) */
function pjHeadTitle(s,k){ const t=PJ.tab||'songs';
  if(t==='msg'){ const m=typeof MS!=='undefined'&&MS.cur; return m?`${esc(m.title)}${m.code?` <small class="muted">· ${esc(m.code)}</small>`:''}`:'Mensaje'; }
  if(t==='gfx') return 'Títulos';
  if(t==='bible') return 'Biblia'; if(t==='txt') return 'Texto'; if(t==='media'){ const m=(PJ.mlist||[]).find(x=>x.id===PJ.mid); return m?`Medios <small class="muted">· ${esc(m.title)}</small>`:'Medios'; }
  return `${esc(s?s.title:'')}${k?` <small class="muted">· ${esc(keyText(k))}</small>`:''}`; }
/* Ctrl+clic en una palabra del Mensaje: proyecta ese párrafo desde esa palabra */
document.addEventListener('click',e=>{ if(!(e.ctrlKey||e.metaKey)) return; const b=e.target.closest&&e.target.closest('#pj-body [data-act="pjm-p"]'); if(!b||!PJ.open||typeof MS==='undefined') return;
  if(e.target.closest('[data-act="pjc-add"]')) return; const st=MS.cur, i=+b.dataset.i; if(!st||!st.paras[i]) return; e.preventDefault(); e.stopImmediatePropagation();
  const o=msCaretOffset(e,b.querySelector('p')||b,msParaText(st,i)); MS.p=i; MS.part=0; MS.auto=0; MS.from=o; MS.fromP=o>0?i:null; msProject().then(()=>pjRender()); },true);
/* Un párrafo del Mensaje en la consola. Clic derecho: menú para resaltar, negrita, sombrear o editar el texto.
   En modo de marcar, las palabras se tocan o se arrastran con el "pincel" elegido. */
const PJ_BR={h:'✨ Resaltar',b:'𝐁 Negrita',s:'▒ Sombrear'};
function pjMsgPara(s,p,i,on,fr){ const hit=PJ.hit&&PJ.hit.id===s.id&&PJ.hit.i===i; const T=msParaText(s,i); const hl=msHlFor(s.id,p.n); const edit=PJ.hlEdit&&PJ.hlEdit.sid===s.id&&PJ.hlEdit.i===i;
  const ed=T!==p.t?'<span class="pjm-edited" title="Texto editado para proyectar (el Mensaje original no cambia)">✏️ editado</span>':'';
  const head=`<span class="h">Párrafo ${esc(p.n)}${ed}<span class="sp"></span><span class="pjc-add" data-act="pjm-hl" data-i="${i}" role="button" title="Marcar palabras (o clic derecho en el párrafo)">${edit?'✓ Listo':'✨ Resaltar'}</span><span class="pjc-add" data-act="pjc-add" data-i="${i}" role="button" title="Agregar a las citas del culto">＋ Cita</span></span>`;
  if(edit){ const R=vdnNorm(hl,T.length); const stAt=(a,b)=>{ const r=R.find(r=>a<r[1]&&b>r[0]); return r?r[2]:''; }; let h='',k=0,m,w=0; const re=/\S+/g;
    while((m=re.exec(T))){ const st=stAt(m.index,m.index+m[0].length); h+=esc(T.slice(k,m.index))+`<span class="pjm-w${st?' on on-'+st:''}" data-w="${w++}" data-a="${m.index}" data-b="${m.index+m[0].length}" data-st="${st}">${esc(m[0])}</span>`; k=re.lastIndex; }
    const br=PJ.hlEdit.st; const tb=['h','b','s'].map(k=>`<button type="button" class="btn sm${br===k?' pri':''}" data-act="pjm-br" data-st="${k}">${PJ_BR[k]}</button>`).join('')+`<button type="button" class="btn sm${br===''?' pri':''}" data-act="pjm-br" data-st="">⌫ Quitar</button>`;
    return `<div class="pjw-v pjm-edit" data-i="${i}">${head}<div class="pjm-tb">${tb}</div><p class="pjm-ws">${h}</p><small class="pjm-tip">Elige el pincel y toca o arrastra sobre las palabras. Tocar otra vez una palabra marcada la quita.</small></div>`; }
  const body=hit?pjMark(T,PJ.hit.q):(on===i&&fr>0&&fr<T.length?`<span class="pjm-pre">${esc(T.slice(0,fr))}</span><span class="pjm-from" title="En pantalla desde aquí">▶</span>${msRich(T.slice(fr),vdnNorm(hl,T.length).map(([a,b,st])=>[a-fr,b-fr,st]),'pjm-hlx')}`:(hl.length?msRich(T,hl,'pjm-hlx'):esc(T)));
  return `<button class="pjw-v${hit?' pjm-hl':''}" data-act="pjm-p" data-i="${i}" aria-current="${on===i}" title="Clic: proyectar · Clic derecho: resaltar, negrita, sombrear o editar · Ctrl+clic en una palabra: proyectar desde ahí">${head}<p>${body}</p></button>`; }
/* La cita del culto de ese párrafo (la crea si hace falta) */
function pjCiteOf(s,i,create){ const p=s.paras[i]; const L=pjCites(); let c=L.find(x=>x.sid===s.id&&String(x.n)===String(p.n));
  if(!c&&create){ L.push({sid:s.id,code:s.code||'',title:s.title||'',place:s.place||'',i,n:p.n,snip:String(p.t).slice(0,90)}); c=L[L.length-1]; } return c; }
function pjRefreshLive(s,i){ const r=PJ.remote||{}; if(r.mode==='text'&&r.sermon&&r.sermon.id===s.id&&r.sermon.p===i&&MS.cur&&MS.cur.id===s.id){ MS.p=i; msProject(); } }
/* Guarda los resaltados de un párrafo en su cita (si no es cita todavía, la agrega) */
function pjHlSet(s,i,R){ const p=s.paras[i]; const T=msParaText(s,i); const c=pjCiteOf(s,i,true);
  c.hl=vdnNorm(R,T.length); if(!c.hl.length) delete c.hl; if(MS.hlTmp&&MS.hlTmp.sid===s.id&&String(MS.hlTmp.n)===String(p.n)) MS.hlTmp=null; pjCitesSave(); pjRefreshLive(s,i); }
/* Une marcas del mismo estilo separadas solo por espacios o signos */
function pjHlJoin(R,T){ const M=[]; for(const r of vdnNorm(R,T.length)){ const l=M[M.length-1]; if(l&&l[2]===r[2]&&/^[\s,.;:¡!¿?"“”'‘’()\-—–…]*$/.test(T.slice(l[1],r[0]))) l[1]=r[1]; else M.push(r.slice()); } return M; }
function pjHlPaint(s,i,a,b,st){ const T=msParaText(s,i); let R=msHlFor(s.id,s.paras[i].n); pjHlSet(s,i,pjHlJoin(msHlApply(R,a,b,st,T.length),T)); }
(()=>{ let D=null;
  const word=t=>t&&t.closest&&t.closest('.pjm-edit .pjm-w');
  const paint=()=>{ if(!D) return; const lo=Math.min(D.a,D.b), hi=Math.max(D.a,D.b); D.box.querySelectorAll('.pjm-w').forEach(w=>{ const k=+w.dataset.w; w.classList.toggle('pend',k>=lo&&k<=hi&&!!D.st); w.classList.toggle('pend-off',k>=lo&&k<=hi&&!D.st); }); };
  document.addEventListener('pointerdown',e=>{ if(e.button!==0) return; const w=word(e.target); if(!w) return; e.preventDefault(); const br=PJ.hlEdit?PJ.hlEdit.st:'h';
    /* tocar una palabra que ya tiene ese mismo estilo la quita */ D={box:w.closest('.pjm-ws'),a:+w.dataset.w,b:+w.dataset.w,st:br&&w.dataset.st===br?'':br}; paint(); });
  document.addEventListener('pointerover',e=>{ if(!D) return; const w=word(e.target); if(w&&D.box.contains(w)){ D.b=+w.dataset.w; paint(); } });
  document.addEventListener('pointerup',()=>{ if(!D) return; const d=D; D=null; const s=MS.cur; const i=+d.box.closest('.pjm-edit').dataset.i; if(!s||!s.paras[i]) return;
    const lo=Math.min(d.a,d.b), hi=Math.max(d.a,d.b); const W=[...d.box.querySelectorAll('.pjm-w')].filter(w=>+w.dataset.w>=lo&&+w.dataset.w<=hi); if(!W.length) return;
    pjHlPaint(s,i,+W[0].dataset.a,+W[W.length-1].dataset.b,d.st||null); pjRender(); });
})();
/* ---- Clic derecho en un párrafo del Mensaje ---- */
function pjMxClose(){ const m=document.getElementById('pj-mx'); if(m) m.remove(); }
function pjMx(x,y,items){ pjMxClose(); const m=document.createElement('div'); m.id='pj-mx'; m.className='pj-mx'; m.setAttribute('role','menu');
  m.innerHTML=items.map((it,k)=>it==='-'?'<hr>':`<button type="button" role="menuitem" data-k="${k}"${it.dis?' disabled':''}>${it.t}</button>`).join(''); document.body.appendChild(m);
  const r=m.getBoundingClientRect(); m.style.left=Math.min(x,innerWidth-r.width-8)+'px'; m.style.top=Math.min(y,innerHeight-r.height-8)+'px';
  m.addEventListener('click',e=>{ const b=e.target.closest('button[data-k]'); if(!b) return; e.stopPropagation(); pjMxClose(); items[+b.dataset.k].f(); }); }
document.addEventListener('pointerdown',e=>{ if(!e.target.closest||!e.target.closest('#pj-mx')) pjMxClose(); },true);
document.addEventListener('keydown',e=>{ if(e.key==='Escape') pjMxClose(); });
document.addEventListener('contextmenu',e=>{ const el=e.target.closest&&e.target.closest('#pj-body .pjw-v[data-i]'); if(!el||!PJ.open||PJ.tab!=='msg'||typeof MS==='undefined'||!MS.cur) return;
  const s=MS.cur, i=+el.dataset.i; if(!s.paras[i]) return; e.preventDefault(); const T=msParaText(s,i);
  /* la palabra donde se hizo clic derecho */
  let a=-1,b=-1; const w=e.target.closest('.pjm-w'); if(w){ a=+w.dataset.a; b=+w.dataset.b; } else { const box=el.querySelector('p'); const o=msCaretOffset(e,box,T); const m=/\S+/.exec(T.slice(o)); if(m){ a=o+m.index; b=a+m[0].length; } }
  const word=a>=0?T.slice(a,b).replace(/[^\p{L}\p{N}]+$/u,''):''; if(word&&b>a) b=a+word.length+(T.slice(a,b).length-T.slice(a,b).replace(/^[^\p{L}\p{N}]+/u,'').length?0:0);
  const short=word.length>18?word.slice(0,17)+'…':word;
  const items=[];
  if(word){ items.push({t:`✨ Resaltar «${esc(short)}»`,f:()=>{ pjHlPaint(s,i,a,b,'h'); pjRender(); }},{t:`𝐁 Negrita «${esc(short)}»`,f:()=>{ pjHlPaint(s,i,a,b,'b'); pjRender(); }},{t:`▒ Sombrear «${esc(short)}»`,f:()=>{ pjHlPaint(s,i,a,b,'s'); pjRender(); }}); }
  items.push({t:'🖌 Marcar varias palabras…',f:()=>{ PJ.hlEdit={sid:s.id,i,st:'h'}; pjRender(); }});
  items.push({t:'🧹 Quitar formato del párrafo',dis:!msHlFor(s.id,s.paras[i].n).length,f:()=>{ pjHlSet(s,i,[]); pjRender(); toast('Formato quitado.'); }});
  items.push('-');
  items.push({t:'✏️ Editar texto para proyectar…',f:()=>pjEditPara(s,i)});
  if(word) items.push({t:`▶ Proyectar desde «${esc(short)}»`,f:()=>{ MS.p=i; MS.part=0; MS.auto=0; MS.from=a; MS.fromP=a>0?i:null; msProject().then(()=>pjRender()); }});
  items.push({t:'📺 Proyectar párrafo',f:()=>{ MS.p=i; MS.part=0; MS.auto=0; MS.fromP=null; msProject().then(()=>pjRender()); }});
  items.push({t:'＋ Agregar a Citas',dis:!!pjCiteOf(s,i,false),f:()=>{ pjCiteAdd({sid:s.id,code:s.code,title:s.title,place:s.place,i,n:s.paras[i].n,snip:s.paras[i].t}); }});
  pjMx(e.clientX,e.clientY,items); });
/* Editar una cita guardada (abre su Mensaje si hace falta) */
async function pjCiteEdit(c){ try{ const s=await pjSermon(c.sid); let i=s.paras.findIndex(p=>String(p.n)===String(c.n)); if(i<0) i=Math.min(c.i||0,s.paras.length-1); pjEditPara(s,i); }catch{ toast('No se pudo abrir esa cita.'); } }
/* Editar el texto de un párrafo solo para proyectar (el Mensaje original no se toca). Se guarda en la cita del culto. */
function pjEditPara(s,i){ const p=s.paras[i]; const T=msParaText(s,i); const c0=pjCiteOf(s,i,false);
  $('#modal-root').innerHTML=`<div class="scrim" data-act="close-modal"><div class="modal" role="dialog" aria-label="Editar cita" data-stop style="width:min(760px,100%)"><header><h3>✏️ ${esc(s.code||'')} · ${esc(s.title)} · Párrafo ${esc(p.n)}</h3><button class="btn ghost" data-act="close-modal" aria-label="Cerrar">${ICON.x}</button></header>
    <div class="body" style="display:grid;gap:10px"><p class="muted" style="margin:0;font-size:13px">Selecciona palabras y toca un botón (o clic derecho). Puedes también acortar o corregir el texto: solo cambia para proyectar, el Mensaje original queda igual.</p>
      <div class="pje-tb"><button type="button" class="btn sm" data-fmt="*">✨ Resaltar</button><button type="button" class="btn sm" data-fmt="**"><b>B</b> Negrita</button><button type="button" class="btn sm" data-fmt="==">▒ Sombrear</button><button type="button" class="btn sm ghost" data-fmt="">🧹 Quitar formato</button></div>
      <textarea id="pje-t" rows="8" style="width:100%;font:inherit;font-size:15px;line-height:1.5;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink)">${esc(pjMarkup(T,msHlFor(s.id,p.n)))}</textarea>
      <div><div class="muted" style="font-size:12px;margin-bottom:4px">Así se verá en pantalla:</div><div id="pje-pv" class="pje-pv"></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" id="pje-save">💾 Guardar cita</button><button class="btn" id="pje-proj">📺 Guardar y proyectar</button>${c0&&c0.txt!=null?'<button class="btn ghost" id="pje-orig">Volver al texto original</button>':''}</div></div></div></div>`;
  const ta=$('#pje-t'); const pv=$('#pje-pv'); const draw=()=>{ pv.innerHTML=vdnRich(ta.value,null,{h:'pjv-h',b:'pjv-b',s:'pjv-s'}); }; draw(); ta.addEventListener('input',draw); ta.focus();
  document.querySelectorAll('.pje-tb [data-fmt]').forEach(b=>{ b.addEventListener('mousedown',e=>e.preventDefault()); b.onclick=()=>{ if(ta.selectionStart===ta.selectionEnd){ toast('Primero selecciona las palabras.'); return; } pjWrapSel(ta,b.dataset.fmt); draw(); }; });
  const save=()=>{ const P=vdnParse(ta.value.trim()); const c=pjCiteOf(s,i,true); if(P.t===p.t) delete c.txt; else c.txt=P.t; c.hl=vdnNorm(P.R,P.t.length); if(!c.hl.length) delete c.hl; pjCitesSave(); closeModal(); pjRender(); pjRefreshLive(s,i); toast('Cita guardada.'); };
  $('#pje-save').onclick=save; $('#pje-proj').onclick=async()=>{ save(); try{ if(!MS.cur||MS.cur.id!==s.id) await msOpen(s.id,null); MS.p=i; MS.part=0; MS.auto=0; MS.fromP=null; await msProject(); PJ.tab='msg'; pjRender(true); }catch{} };
  const o=$('#pje-orig'); if(o) o.onclick=()=>{ const c=pjCiteOf(s,i,false); if(c){ delete c.txt; delete c.hl; pjCitesSave(); } closeModal(); pjRender(); pjRefreshLive(s,i); toast('Se volvió al texto original.'); }; }
/* Pone (o quita) marcas alrededor de lo seleccionado en un cuadro de texto */
function pjWrapSel(t,m){ const a=t.selectionStart, b=t.selectionEnd; if(a===b) return; const sel=t.value.slice(a,b).replace(/\*\*|==|\*/g,''); const lead=sel.match(/^\s*/)[0], tail=sel.match(/\s*$/)[0]; const core=sel.trim(); const v=m&&core?lead+m+core+m+tail:sel;
  t.value=t.value.slice(0,a)+v+t.value.slice(b); t.selectionStart=a; t.selectionEnd=a+v.length; t.focus(); t.dispatchEvent(new Event('input',{bubbles:true})); }
/* Rangos → texto con *marcas* (para editar) */
function pjMarkup(T,R){ let o='',k=0; for(const [a,b,st] of vdnNorm(R,T.length)){ const m=st==='b'?'**':st==='s'?'==':'*'; o+=T.slice(k,a)+m+T.slice(a,b)+m; k=b; } return o+T.slice(k); }
/* ---- Texto libre: clic derecho sobre lo seleccionado ---- */
document.addEventListener('contextmenu',e=>{ const t=e.target; if(!t||(t.id!=='pjt-text'&&t.id!=='pje-t')) return; const a=t.selectionStart, b=t.selectionEnd; if(a===b) return; e.preventDefault();
  const wrap=m=>{ t.selectionStart=a; t.selectionEnd=b; pjWrapSel(t,m); };
  pjMx(e.clientX,e.clientY,[{t:'✨ Resaltar (amarillo)',f:()=>wrap('*')},{t:'𝐁 Negrita',f:()=>wrap('**')},{t:'▒ Sombrear',f:()=>wrap('==')},{t:'🧹 Quitar formato',f:()=>wrap('')}]); });
function pjMsgCenter(r){
  const s=typeof MS!=='undefined'&&MS.cur; if(!s) return `<section class="pjw-sl"><div class="pjw-h">Mensaje</div><p class="pj-empty" style="padding:16px">${MS&&MS.curId?'Abriendo…':'Elige un mensaje a la izquierda.'}</p></section>`;
  const on=r&&r.mode==='text'&&r.sermon&&r.sermon.id===s.id?r.sermon.p:-1; const fr=on>=0?(+r.sermon.from||0):0;
  return `<section class="pjw-sl"><div class="pjw-h"><span style="text-transform:none;letter-spacing:0;font-size:13px;color:var(--ink)">${esc(s.title)}</span><span class="sp"></span><span>${esc(s.code||'')}</span></div>
    <div class="pjm-in"><input id="pjm-in" type="search" placeholder="🔎 Buscar palabra o frase en este mensaje" value="${esc(PJ.mi||'')}" autocomplete="off" aria-label="Buscar en este mensaje"><span id="pjm-inc" class="pjm-inc"></span><button type="button" class="btn sm" data-act="pjm-inmv" data-d="-1" title="Anterior (Mayús+Enter)">‹</button><button type="button" class="btn sm" data-act="pjm-inmv" data-d="1" title="Siguiente (Enter)">›</button></div>
    <div class="pjw-scroll" id="pj-body">${s.paras.map((p,i)=>pjMsgPara(s,p,i,on,fr)).join('')}</div></section>`;
}
function pjBindTabs(){
  const bq=$('#pjb-q'); if(bq){ bq.addEventListener('input',e=>{ PJ.bq=e.target.value; clearTimeout(PJ.bqt); PJ.bqt=setTimeout(()=>{ pjRender(); const n=$('#pjb-q'); if(n){ n.focus(); const l=n.value.length; try{ n.setSelectionRange(l,l); }catch{} } },250); });
    bq.addEventListener('keydown',e=>{ if(e.key!=='Enter') return; e.preventDefault(); const pr=bbParse(PJ.bq||''); if(!pr){ if((PJ.bq||'').trim().length>=3&&PJ.bqDeep){ clearTimeout(PJ.bqt); pjBDeep(); } return; } BB.b=pr.b; BB.c=pr.c; PJ.bq=''; if(pr.v!=null){ BB.v=pr.v; BB.live=true; bbProject().then(()=>pjRender()); } pjRender(); }); }
  const cs=$('#pjb-chsel'); if(cs) cs.addEventListener('change',e=>{ BB.c=+e.target.value; BB.v=null; pjRender(true); });
  const mi=$('#pjm-in'); if(mi){ mi.addEventListener('input',e=>{ PJ.mi=e.target.value; PJ.miK=0; clearTimeout(PJ.mit); PJ.mit=setTimeout(()=>pjInFind(true),200); });
    mi.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); const n=PJ.miHits||0; if(!n) return; PJ.miK=((PJ.miK||0)+(e.shiftKey?-1:1)+n)%n; pjInFind(true); } if(e.key==='Escape'){ PJ.mi=''; mi.value=''; pjInFind(false); } }); }
  if((PJ.mi||'').trim().length>=2) pjInFind(false);
  const mf=$('#pjm-f'); if(mf) mf.addEventListener('keydown',e=>{ if(e.key==='Enter'&&PJ.mfWantDeep&&(PJ.mf||'').trim().length>=3){ e.preventDefault(); clearTimeout(PJ.mft); pjDeepGo(); } });
  if(mf) mf.addEventListener('input',e=>{ PJ.mf=e.target.value; clearTimeout(PJ.mft); PJ.mft=setTimeout(()=>{ pjMsgSearch(); pjMsgListRefresh(); },300); });
  const mq=$('#pjm-q'); if(mq) mq.addEventListener('input',e=>{ PJ.mq=e.target.value; clearTimeout(PJ.mqt); PJ.mqt=setTimeout(()=>{ const box=$('#pjm-list'); if(box){ const tmp=document.createElement('div'); tmp.innerHTML=pjMsgLib(); const nl=tmp.querySelector('#pjm-list'); if(nl) box.innerHTML=nl.innerHTML; } },120); });
}
(function(){ const _r=window.render; if(typeof _r!=='function') return;
  window.render=function(){ _r.apply(this,arguments); if(PJ.open&&!PJ.min&&PJ.tab==='bible'&&pjWide()){ const box=document.getElementById('pjw-bb'); if(box&&typeof viewBible==='function'){ const L=box.querySelector('#bb-vlist'); const st=L?L.scrollTop:0; box.innerHTML=viewBible(); if(window.bibleAfterRender) bibleAfterRender(); const L2=box.querySelector('#bb-vlist'); if(L2&&!L2.querySelector('[aria-current="true"]')) L2.scrollTop=st; } } }; })();
let pjWas=null; addEventListener('resize',()=>{ const w=pjWide(); if(PJ.open&&!PJ.min&&w!==pjWas){ pjWas=w; pjRender(true); } });
function pjRender(scrollTop){
  if(PJ.open) pjListSave();
  const root=$('#proj-root'); if(!PJ.open){ root.innerHTML=''; document.body.classList.remove('pj-has-mini'); return; }
  const s=pjSong(); const sl=s?pjSlides(s):[]; const r=PJ.remote||{mode:'logo'};
  document.body.classList.toggle('pj-has-mini',PJ.min);
  if(PJ.min){
    const what=r.mode==='black'?'Pantalla en negro':r.mode==='logo'?'Logo':`${r.title||''}${r.total?` · ${r.idx+1}/${r.total}`:''}`;
    root.innerHTML=`<div class="pj-mini" role="region" aria-label="Proyección en vivo">
      <button class="lv" data-act="pj-max" title="Abrir el control"><b><i>●</i>${esc(what)}</b><span style="opacity:.75">${PJ.online?'En vivo · toca para abrir el control':'Reconectando…'}</span></button>
      <button class="mb" data-act="pj-step" data-d="-1" aria-label="Anterior">◀</button><button class="mb pri" data-act="pj-step" data-d="1" aria-label="Siguiente">▶</button>
      <button class="mb" data-act="pj-mode" data-m="black" aria-pressed="${r.mode==='black'}" title="Negro">■</button></div>`;
    return;
  }
  const qf=document.activeElement&&document.activeElement.id==='pj-q'; const qpos=qf?document.activeElement.selectionStart:0;
  const ae=document.activeElement, tf=ae&&/^pjt-(text|title)$/.test(ae.id)?{id:ae.id,a:ae.selectionStart,b:ae.selectionEnd,st:ae.scrollTop}:null;
  if(pjWide()){ pjRenderWide(r,qf,qpos,scrollTop); if(tf){ const el=document.getElementById(tf.id); if(el){ el.focus(); try{ el.setSelectionRange(tf.a,tf.b); }catch{} el.scrollTop=tf.st; } } return; }
  const body=$('#pj-body'); const keep=body&&!scrollTop?body.scrollTop:0;
  const onSong=r.mode==='text'&&s&&r.songId===s.id;
  const scr=r.mode==='black'?'':r.mode==='logo'?pjLogoHtml(''):esc(r.text||'');
  root.innerHTML=`<div class="pj" role="dialog" aria-label="Proyección">
    <div class="pj-top"><button class="btn ghost" data-act="pj-close" aria-label="Cerrar proyección">${ICON.x}</button>
      <span class="ttl">${pjHeadTitle(s,null)}</span>
      <span class="pj-st ${PJ.online?'on':''}">${PJ.online?'Conectado':'Reconectando…'}</span>
      <button class="btn" data-act="pj-min" title="Esconder el control para buscar en el cancionero">${ICON.search}Seguir buscando</button>
      <button class="btn" data-act="proj-style">🎨 Fondo</button><button class="btn" data-act="obs-open" aria-pressed="${obsStepOn()}" title="Configurar la transmisión en vivo (OBS, YouTube, Facebook)${obsStepOn()?' · ahora avanza de 2 en 2 líneas':''}">📡 Configurar transmisión${obsStepOn()?' <small class="pj-chip">2 en 2</small>':''}</button><button class="btn pj-testbtn" data-act="pj-test" aria-pressed="${!!window.VDN_TEST}" title="Probar sin que salga en la pantalla en vivo">🧪 ${window.VDN_TEST?'Salir de prueba':'Modo prueba'}</button><button class="btn" data-act="open-proj">${ICON.screen}Abrir pantalla</button>${window.__VDN_NATIVE__?'<button class="btn" data-act="scr-modal" title="Elegir qué muestra cada pantalla (proyector, TV, transmisión)">🖥 Pantallas</button>':''}</div>
    <div class="pjm-now"><i class="${r.mode==='text'?'on':''}"></i><span><small>En pantalla</small> ${r.mode==='black'?'■ Negro':r.mode==='logo'?'Logo':esc((r.title||'')+(r.total?` · ${r.idx+1}/${r.total}`:''))}${r.mode==='text'&&r.subs>1&&obsStepOn()?` <small style="color:var(--accent);font-weight:700">📡 parte ${(r.sub||0)+1}/${r.subs}</small>`:''}</span></div>
    <div class="pj-body pjm-body" id="pj-body">${sl.length?sl.map((x,i)=>`<button class="pj-sl" data-act="pj-show" data-i="${i}" aria-current="${onSong&&r.idx===i}"><span class="h"><span>${esc(x.label||'')}</span><span>${i+1}</span></span>${pjSlP(x,onSong&&r.idx===i,r)}</button>`).join(''):`<p class="pj-empty" style="padding:16px">${s?'Esta alabanza no tiene letra para proyectar.':'Busca una alabanza abajo para empezar.'}</p>`}</div>
    ${PJ.songIds.length?`<div class="pjm-prog" id="pjm-prog">${PJ.songIds.map((id,i)=>{ const so=S.songs.get(id); const k=so?songKey(so):null; const live=r.mode==='text'&&r.songId===id; return `<button class="pjm-it${isSung(id)?' sung':''}" data-act="pj-song" data-i="${i}" aria-pressed="${i===PJ.si}"><span class="n">${i+1}${live?' <i>●</i>':''}</span><b>${esc(so?so.title:'')}</b>${k?`<small>${esc(keyText(k))}${isSung(id)?' · ✓':''}</small>`:(isSung(id)?'<small>✓ Cantada</small>':'')}</button>`; }).join('')}</div>`:''}
    <div class="pjm-find"><div class="pjm-res" id="pj-res">${pjResHtml(PJ.sug)}</div><input id="pj-q" type="search" placeholder="🎵 Buscar la siguiente (mismo acorde primero)…" value="${esc(PJ.q)}" autocomplete="off" aria-label="Buscar alabanza"></div>
    <div class="pj-bot">
      <button class="btn" data-act="pj-mode" data-m="black" aria-pressed="${r.mode==='black'}">Negro</button>
      <button class="btn" data-act="pj-mode" data-m="logo" aria-pressed="${r.mode==='logo'}">Logo</button>
      <button class="btn" data-act="pj-step" data-d="-1">${ICON.back}Anterior</button>
      <button class="btn pri" data-act="pj-step" data-d="1">Siguiente <span style="transform:rotate(180deg);display:inline-flex">${ICON.back}</span></button>
    </div></div>`;
  const qi=$('#pj-q'); if(qi){ qi.addEventListener('input',e=>{ PJ.q=e.target.value; clearTimeout(PJ.qt); PJ.qt=setTimeout(()=>{ const box=$('#pj-res'); if(box) box.innerHTML=pjResHtml(true); },80); });
    qi.addEventListener('focus',()=>{ PJ.sug=true; const box=$('#pj-res'); if(box) box.innerHTML=pjResHtml(true); });
    qi.addEventListener('blur',()=>{ setTimeout(()=>{ if(document.activeElement&&document.activeElement.id==='pj-q') return; PJ.sug=false; if(!PJ.q.trim()){ const box=$('#pj-res'); if(box) box.innerHTML=''; } },250); }); if(qf){ qi.focus(); try{ qi.setSelectionRange(qpos,qpos); }catch{} } }
  const ps=$('#pjm-prog'); if(ps){ const c=ps.querySelector('[aria-pressed="true"]'); if(c) ps.scrollLeft=c.offsetLeft-ps.clientWidth/2+c.clientWidth/2; }
  const nb=$('#pj-body'); if(nb){ nb.scrollTop=keep; if(!scrollTop){ const c=nb.querySelector('[aria-current="true"]'); if(c){ const a=c.getBoundingClientRect(), b=nb.getBoundingClientRect(); if(a.top<b.top||a.bottom>b.bottom) c.scrollIntoView({block:'nearest',behavior:'smooth'}); } } }
}

document.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-act]'); if(!el) return; const a=el.dataset.act, ds=el.dataset;
  switch(a){
    case 'proj-song': if(PJ.open){ openProj({songId:V.songId,show:true,stayMin:true}); PJ.min=true; pjRender(); toast('En pantalla: '+(S.songs.get(V.songId)?.title||'')); } else openProj({songId:V.songId}); break;
    case 'pj-min': PJ.min=true; pjRender(); break;
    case 'pj-max': PJ.min=false; pjRender(true); break;
    case 'pj-pick': { const now=Date.now(); const dbl=PJ.lastPick&&PJ.lastPick.id===ds.id&&now-PJ.lastPick.t<450; PJ.lastPick={id:ds.id,t:now}; pjAdd(ds.id,dbl); PJ.q=dbl?'':PJ.q; pjRender(true); break; }
    case 'pj-go': pjAdd(ds.id,true); PJ.q=''; pjRender(true); break;
    case 'proj-prog': openProj({programId:V.programId}); break;
    case 'pj-close': closeProj(); break;
    case 'pj-show': { const sb=ev.target.closest('[data-sub]'); pjShow(+ds.i,sb?+sb.dataset.sub:0); break; }
    case 'pj-step': pjStep(+ds.d); break;
    case 'pj-mode': pjMode(ds.m); break;
    case 'pj-song': { const i=+ds.i; if(!PJ.sel) PJ.sel=new Set();
      if(ev.shiftKey&&PJ.anchor!=null){ PJ.sel=new Set(); const a0=Math.min(PJ.anchor,i), a1=Math.max(PJ.anchor,i); for(let k=a0;k<=a1;k++) PJ.sel.add(k); pjRender(); break; }
      if(ev.ctrlKey||ev.metaKey){ PJ.sel.has(i)?PJ.sel.delete(i):PJ.sel.add(i); PJ.anchor=i; pjRender(); break; }
      PJ.sel=new Set([i]); PJ.anchor=i; PJ.si=i; PJ.peek=null; pjRender(true); break; }
    case 'pj-rm': ev.stopPropagation(); pjRemove([+ds.i]); break;
    case 'pj-addlist': ev.stopPropagation(); pjInsert(ds.id,PJ.songIds.length); toast('Agregada: '+(S.songs.get(ds.id)?.title||'')); break;
    case 'pj-saveprog': pjSaveAsProgram(); break;
    case 'pj-clearlist': pjListClear(); break;
    case 'pj-peek': { const now=Date.now(); const dbl=PJ.lastPeek&&PJ.lastPeek.id===ds.id&&now-PJ.lastPeek.t<450; PJ.lastPeek={id:ds.id,t:now};
      if(dbl){ PJ.peek=null; pjAdd(ds.id,true); pjRender(true); } else { const i=PJ.songIds.indexOf(ds.id); if(i>=0){ PJ.si=i; PJ.peek=null; } else PJ.peek=ds.id; pjRender(true); } break; }
    case 'pj-nav': pjNav(+ds.d); break;
    case 'pjmd-open': PJ.mid=ds.id; PJ.mdel=null; pjRender(true); break;
    case 'pjmd-show': pjMediaShow(+ds.n); break;
    case 'pjv': pjVid(ds.op); break;
    case 'pjz': if(ds.op==='fitw') pjZFitW(); else if(ds.op==='reset'){ PJ.z={s:1,x:.5,y:.5}; pjZSend(); } else pjZZoom(ds.op==='in'?1.4:1/1.4); break;
    case 'pjv-from': pjVidFrom(); break;
    case 'pjv-sync': pjVidSyncPrev(); break;
    case 'pjv-jump': { const v=document.getElementById('pjv-prev'); if(v){ v.currentTime=Math.max(0,Math.min((v.duration||1e9)-0.3,v.currentTime+(+ds.d))); } } break;
    case 'pjs-ident': api('/api/proyector/pantallas',{method:'POST',body:JSON.stringify({id:ds.id,ident:1})}).catch(()=>{}); break;
    case 'pjs-name': { const x=(PJ.scrs||[]).find(y=>y.id===ds.id); const n=prompt('Nombre para esta pantalla (por ejemplo: Proyector, TV del pasillo, PC de audio):',x&&x.name||''); if(n!=null) api('/api/proyector/pantallas',{method:'POST',body:JSON.stringify({id:ds.id,name:n})}).then(()=>setTimeout(()=>pjScrLoad().then(pjSndPaint),700)).catch(()=>{}); } break;
    case 'pjs-allow': (async()=>{ try{ const st=await navigator.mediaDevices.getUserMedia({audio:true}); st.getTracks().forEach(t=>t.stop()); }catch{} await api('/api/proyector/pantallas',{method:'POST',body:JSON.stringify({id:ds.id,allow:1})}).catch(()=>{}); toast('Si en esa pantalla aparece un aviso de permiso, toca «Permitir».'); setTimeout(()=>pjScrLoad().then(pjSndPaint),2000); setTimeout(()=>pjScrLoad().then(pjSndPaint),6000); })(); break;
    case 'pjv-off': pjMode(PJ.vend==='black'?'black':'logo'); break;
    case 'pjmd-keep': (async()=>{ try{ const d=await api('/api/medios/'+ds.id,{method:'PUT',body:JSON.stringify({keep:true})}); PJ.mlist=(PJ.mlist||[]).map(x=>x.id===ds.id?{...x,...d}:x); toast('☁ Guardado en la nube: ya no se borrará al cerrar sesión.'); pjRender(); }catch{ toast('No se pudo guardar.'); } })(); break;
    case 'pjmd-next': (async()=>{ const m=mdNeighbor(PJ.mid,1); if(m){ PJ.mid=m.id; await pjMediaShow(1); } })(); break;
    case 'pjmd-del': PJ.mdel=ds.id; pjRender(); break;
    case 'pjmd-del-no': PJ.mdel=null; pjRender(); break;
    case 'pjmd-del-yes': (async()=>{ try{ await api('/api/medios/'+ds.id,{method:'DELETE'}); PJ.mlist=(PJ.mlist||[]).filter(x=>x.id!==ds.id); if(PJ.mid===ds.id) PJ.mid=null; PJ.mdel=null; pjRender(true); }catch{ toast('No se pudo borrar.'); } })(); break;
    case 'culto-vivo': openProj({live:true}); break;
    case 'send-culto': { const id=ds.id||V.songId; const so=S.songs.get(id); if(!so) break;
      if(!PJ.open){ openProj({live:true}); }
      if(PJ.songIds.includes(id)){ PJ.min=true; pjRender(); toast('«'+so.title+'» ya está en la lista de Culto en vivo'); break; }
      PJ.songIds.push(id); pjPersist(); PJ.min=true; pjRender(); render(); toast('📺 «'+so.title+'» agregada a la lista de Culto en vivo'); break; }
    case 'pjgfx-copy': navigator.clipboard.writeText(location.origin+'/obs/graficos?v=6').then(()=>toast('URL de gráficos copiada')).catch(()=>toast('Copia la URL del campo de la izquierda.')); break;
    case 'pj-tab': if(ds.t==='bible'&&typeof BB!=='undefined'&&!BB.data){ bbLoad(); const w=setInterval(()=>{ if(BB.data||BB.err){ clearInterval(w); if(PJ.open&&PJ.tab==='bible') pjRender(true); } },300); setTimeout(()=>clearInterval(w),20000); }
      PJ.tab=ds.t; if(ds.t==='bible'&&V.view==='bible'){ V.tab='songs'; V.view='list'; } pjRender(true); break;
    case 'pjb-book': BB.b=+ds.b; BB.c=0; BB.v=null; pjRender(true); break;
    case 'pjb-ch': { const bk=bbBooks()[BB.b]; BB.c=Math.max(0,Math.min(bk[3].length-1,BB.c+(+ds.d))); BB.v=null; pjRender(true); break; }
    case 'pjb-deep': if((PJ.bq||'').trim().length<3){ PJ.bqDeep=1; const n=$('#pjb-q'); if(n){ n.placeholder='🔎 Escribe lo que recuerdes del versículo y presiona Enter'; n.focus(); } toast('Escribe lo que recuerdes del versículo (aunque tenga faltas) y presiona Enter.'); break; } pjBDeep(); break;
    case 'pjb-deep-off': BB.deep=null; pjRender(); break;
    case 'pjb-go': BB.b=+ds.b; BB.c=+ds.c; if(!ds.keep) PJ.bq=''; if(ds.v!==''){ BB.v=+ds.v; BB.live=true; bbProject().then(()=>pjRender()); } pjRender(true); break;
    case 'pjb-v': BB.v=+ds.v; BB.live=true; bbProject().then(()=>pjRender()); break;
    case 'pjm-deep': pjDeepGo(); break;
    case 'pjm-deep-off': PJ.mfDeep=null; pjMsgListRefresh(); break;
    case 'pjm-open': (async()=>{ await msOpen(ds.id,0); pjRender(true); })(); break;
    case 'pjm-inmv': { const n=PJ.miHits||0; if(n){ PJ.miK=((PJ.miK||0)+(+ds.d)+n)%n; pjInFind(true); } break; }
    case 'pjm-hit': (async()=>{ await msOpen(ds.id,0); const s=MS.cur; if(!s) return; const i=Math.max(0,s.paras.findIndex(p=>String(p.n)===String(ds.n)));
      PJ.hit={id:s.id,i,q:ds.q||(PJ.mfRes&&PJ.mfRes.q)||PJ.mf||''}; MS.p=i; pjRender(true);
      setTimeout(()=>{ const el=document.querySelector(`#pj-body .pjw-v[data-i="${i}"]`); if(el) el.scrollIntoView({block:'center'}); },40);
      document.querySelectorAll('.pjm-hit.sel').forEach(x=>x.classList.remove('sel')); })(); break;
    case 'pjm-p': MS.p=+ds.i; MS.part=0; MS.auto=0; MS.fromP=null; msProject().then(()=>pjRender()); break;
    case 'pj-peekadd': if(PJ.peek){ pjAdd(PJ.peek,false); PJ.peek=null; pjRender(true); } break;
    case 'pj-peekshow': if(PJ.peek){ const id=PJ.peek; PJ.peek=null; pjAdd(id,false); pjShow(+ds.i); pjRender(true); } break;
    case 'pj-libmore': PJ.libN=(PJ.libN||250)+500; { const box=$('#pj-res'); if(box){ const t=box.scrollTop; box.innerHTML=pjLibHtml(); box.scrollTop=t; } } break;
  }
});
document.addEventListener('keydown',e=>{
  if(!PJ.open||e.target.closest('input,textarea,select')) return;
  const k=e.key;
  if((k==='Delete'||k==='Backspace')&&!PJ.min&&PJ.sel&&PJ.sel.size){ e.preventDefault(); pjRemove([...PJ.sel]); return; }
  if(!PJ.min&&PJ.tab==='bible'&&pjWide()&&typeof bbStep==='function'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    if(k==='ArrowDown'){ e.preventDefault(); bbStep(1,true); return; } if(k==='ArrowUp'){ e.preventDefault(); bbStep(-1,true); return; }
    if(k==='ArrowRight'||k==='PageDown'){ e.preventDefault(); BB.live=true; bbStep(1); return; } if(k==='ArrowLeft'||k==='PageUp'){ e.preventDefault(); BB.live=true; bbStep(-1); return; }
    if(k==='Enter'&&BB.v!=null){ e.preventDefault(); BB.live=true; bbProject(); return; }
    if(k.length===1&&/[\p{L}\p{N}]/u.test(k)){ e.preventDefault(); qkOpen(k); return; } }
  if(PJ.min){ if(k==='PageDown'){ e.preventDefault(); pjStep(1); } else if(k==='PageUp'){ e.preventDefault(); pjStep(-1); } return; }
  if(k==='F2'&&PJ.tab!=='bible'&&PJ.tab!=='msg'){ e.preventDefault(); pjEditOpen(e.shiftKey?'all':'one'); return; }
  if(k==='ArrowRight'||k==='ArrowDown'||k==='PageDown'||k===' '){ e.preventDefault(); pjNav(1); }
  else if(k==='ArrowLeft'||k==='ArrowUp'||k==='PageUp'){ e.preventDefault(); pjNav(-1); }
  else if(k==='b'||k==='B'||k==='.') pjMode('black');
  else if(k==='F10'){ e.preventDefault(); pjMode('logo'); }
  else if(k==='Escape') closeProj();
  else if(/^[1-9]$/.test(k)) pjShow(+k-1);
});

/* Doble toque / doble clic en una canción de la lista mientras se proyecta: la proyecta al instante */
document.addEventListener('click',ev=>{
  if(PJ.swallow&&Date.now()<PJ.swallow){ ev.preventDefault(); ev.stopPropagation(); PJ.swallow=0; return; }
  if(!PJ.open||!PJ.min) return; const el=ev.target.closest('[data-act="open-song"]');
  if(el) PJ.lastRow={id:el.dataset.id,t:Date.now()};
},true);
document.addEventListener('pointerdown',ev=>{
  const last=PJ.lastRow; if(!PJ.open||!PJ.min||!last) return;
  if(Date.now()-last.t<450&&V.view==='song'&&V.songId===last.id&&!ev.target.closest('.pj-mini')){
    ev.preventDefault(); PJ.lastRow=null; PJ.swallow=Date.now()+700; pjAdd(last.id,true); pjRender(); toast('En pantalla: '+(S.songs.get(last.id)?.title||'')); }
},true);

/* Abre la pantalla del proyector; si ya se eligió el monitor externo, la abre directamente allí */
/* ---------- Varias pantallas (programa de Windows): elegir qué muestra cada pantalla ---------- */
const SCR_VIEWS=[['proyector','Proyector (letra, Biblia, Mensaje, medios)'],['obs','Subtítulos abajo (para transmisión / mezclador)'],['obs-biblia','Transmisión: cámara + texto a un lado'],['','Nada (no usar)']];
function scrPrefs(){ try{ return JSON.parse(localStorage.getItem('vdn-screens')||'{}')||{}; }catch{ return {}; } }
function scrSave(o){ try{ localStorage.setItem('vdn-screens',JSON.stringify(o)); }catch{} }
async function scrOpen(i,view){ await vdnNative.invoke('open_projector',{screen:i,view:view||'proyector'}); }
async function scrModal(){
  let L=[], lan=[]; try{ L=await vdnNative.invoke('list_screens'); }catch{} try{ lan=(await (await fetch('/api/desktop/status')).json()).lan||[]; }catch{}
  const P=scrPrefs(); const sec=L.filter(x=>!x.primary);
  const row=x=>{ const v=P[x.i]!=null?P[x.i]:(x.primary?'':'proyector'); return `<div class="scr-row${x.primary?' prim':''}"><div class="scr-ic">${x.i+1}</div><div class="scr-t"><b>Pantalla ${x.i+1}${x.primary?' · esta (principal)':''}</b><small>${x.w}×${x.h}${x.name?' · '+esc(x.name.replace(/^\\\\\.\\/,'')):''}${x.open?' · <span style="color:var(--ok,#2e7d32)">abierta</span>':''}</small></div>
    <select data-scr="${x.i}">${SCR_VIEWS.map(([k,t])=>`<option value="${k}" ${v===k?'selected':''}>${t}</option>`).join('')}</select>
    <button class="btn sm pri" data-act="scr-open" data-i="${x.i}">${x.open?'Actualizar':'Abrir'}</button>${x.open?`<button class="btn sm" data-act="scr-close" data-i="${x.i}">Cerrar</button>`:''}</div>`; };
  $('#modal-root').innerHTML=`<div class="scrim" data-act="close-modal"><div class="modal" role="dialog" aria-label="Pantallas" data-stop style="width:min(760px,100%)"><header><h3>🖥 Pantallas</h3><button class="btn ghost" data-act="close-modal" aria-label="Cerrar">${ICON.x}</button></header>
    <div class="body" style="display:grid;gap:10px">
      <p class="muted" style="margin:0;font-size:13.5px">Elige qué muestra cada pantalla conectada (proyector, TV, monitor de transmisión). Todas cambian juntas cuando proyectas.</p>
      <div class="scr-list">${L.map(row).join('')||'<p class="muted">No se detectaron pantallas.</p>'}</div>
      ${sec.length?`<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="scr-all">▶ Abrir en todas</button><button class="btn" data-act="scr-close" data-i="">Cerrar todas</button></div>`:'<div class="banner">Solo hay una pantalla. Conecta el proyector o la TV (cable HDMI) y en Windows elige <b>Extender</b> (tecla Windows + P).</div>'}
      ${window.vdnPhones?`<button class="btn" type="button" onclick="closeModal();vdnPhones()">📱 Conectar teléfonos (código QR)</button>`:''}
      <details><summary style="cursor:pointer;font-weight:600">Pantallas en otras computadoras o TVs de la red</summary><div style="font-size:13.5px;line-height:1.5;padding-top:6px">En cualquier PC, TV con navegador o tablet conectada al mismo Wi-Fi o red, abre:<br>${lan.map(u=>`<code style="user-select:all">${esc(u)}/proyector</code>`).join('<br>')||'<code>http://(IP de esta PC):4747/proyector</code>'}<br>Para OBS en otra PC: <code>${esc((lan[0]||'http://IP:4747'))}/obs</code>. Si Windows pregunta por el Firewall, permite redes privadas.</div></details>
    </div></div></div>`;
}
document.addEventListener('change',e=>{ const el=e.target; if(!el||!el.dataset||el.dataset.scr==null) return; const P=scrPrefs(); P[el.dataset.scr]=el.value; scrSave(P); });
document.addEventListener('click',async e=>{ const el=e.target.closest('[data-act^="scr-"]'); if(!el) return; const a=el.dataset.act;
  try{ if(a==='scr-open'){ const i=+el.dataset.i; const v=(document.querySelector(`[data-scr="${i}"]`)||{}).value; if(!v){ await vdnNative.invoke('close_projector',{screen:i}); } else await scrOpen(i,v); }
    else if(a==='scr-close'){ await vdnNative.invoke('close_projector',{screen:el.dataset.i===''?null:+el.dataset.i}); }
    else if(a==='scr-all'){ const L=await vdnNative.invoke('list_screens'); const P=scrPrefs(); let n=0; for(const x of L){ const v=P[x.i]!=null?P[x.i]:(x.primary?'':'proyector'); if(v){ await scrOpen(x.i,v); n++; } } toast(n?`Abiertas ${n} pantallas.`:'Elige qué mostrar en cada pantalla.'); }
  }catch(err){ toast('No se pudo: '+(err&&err.message||err)); }
  setTimeout(()=>{ if(document.querySelector('.scr-list')) scrModal(); },500); });
async function openProyector(ev){
  /* Programa de Windows: ventana propia, directo en la pantalla 2 y a pantalla completa.
     Con 2 o más pantallas secundarias (o con Shift+clic) se elige qué muestra cada una. */
  if(window.__VDN_NATIVE__&&window.vdnNative){ try{
      let L=[]; try{ L=await vdnNative.invoke('list_screens'); }catch{}
      const sec=L.filter(x=>!x.primary); const P=scrPrefs();
      if(sec.length>=2||(ev&&ev.shiftKey)||(sec.length===1&&P[sec[0].i]!=null&&P[sec[0].i]!=='proyector')) return scrModal();
      await vdnNative.invoke('open_projector',sec[0]?{screen:sec[0].i,view:'proyector'}:{}); return; }
    catch(e){ console.warn('proyector nativo',e); window.__vdnProjFallback=true; } }
  let feat='';
  try{ if('getScreenDetails' in window){ const st=await navigator.permissions.query({name:'window-management'}).catch(()=>null);
    if(st&&st.state==='granted'){ const sd=await window.getScreenDetails(); let saved=null; try{ saved=localStorage.getItem('vdn-screen'); }catch{}
      const key=x=>`${x.label||''}|${x.left},${x.top}|${x.width}x${x.height}`; let s=sd.screens.find(x=>key(x)===saved)||sd.screens.find(x=>!x.isPrimary&&x!==sd.currentScreen);
      if(s) feat=`popup,left=${s.availLeft},top=${s.availTop},width=${s.availWidth},height=${s.availHeight}`; } } }catch{}
  /* Si la pantalla ya está abierta, NO se vuelve a cargar (eso la sacaba de pantalla completa) */
  const w=window.open('','vdn-proyector',feat); if(!w){ toast('El navegador bloqueó la ventana. Permite ventanas emergentes para esta página.'); return; }
  let already=false; try{ already=/\/proyector/.test(w.location.pathname); }catch{}
  if(already){ toast('La pantalla del proyector ya está abierta.'); return; }
  try{ w.location.href='/proyector'; }catch{}
  /* la app se queda en esta pantalla (la 1): se devuelve el foco aquí */
  setTimeout(()=>{ try{ window.focus(); }catch{} },300);
  if(feat) toast('Pantalla del proyector abierta en la pantalla 2. Haz un clic sobre ella (o F11) para que quede a pantalla completa.');
}
document.addEventListener('click',ev=>{ const el=ev.target.closest('[data-act="open-proj"]'); if(el){ ev.preventDefault(); openProyector(ev); } else if(ev.target.closest('[data-act="scr-modal"]')){ ev.preventDefault(); if(window.__VDN_NATIVE__) scrModal(); } });

/* ---- Modo prueba: probar Mensaje, Biblia, citas o medios sin que salga en la pantalla en vivo ni en OBS ---- */
async function pjTest(on){ window.VDN_TEST=!!on; document.body.classList.toggle('vdn-test',window.VDN_TEST);
  try{ if(PJ.ws) PJ.ws.close(); }catch{} try{ if(typeof LW!=='undefined'&&LW.ws) LW.ws.close(); }catch{} PJ.ws=null; if(typeof LW!=='undefined') LW.ws=null;
  try{ const r=await api('/api/proyector'); PJ.remote=r; if(typeof BB!=='undefined') BB.remote=r; if(typeof MS!=='undefined') MS.remote=r; }catch{}
  pjConnect(); try{ lwConnect(); }catch{} pjRender(); try{ if(typeof render==='function') render(); }catch{}
  toast(window.VDN_TEST?'🧪 Modo prueba: lo que proyectes NO sale en la pantalla en vivo.':'Modo normal: todo vuelve a salir en la pantalla en vivo.'); }
document.addEventListener('click',e=>{ const el=e.target.closest&&e.target.closest('[data-act="pj-test"],[data-act="pj-testwin"],[data-act="pj-testoff"]'); if(!el) return; e.preventDefault(); e.stopPropagation(); const a=el.dataset.act;
  if(a==='pj-test') pjTest(!window.VDN_TEST); else if(a==='pj-testoff') pjTest(false);
  else window.open('/proyector?prueba=1','vdn-prueba','width=960,height=560'); },true);
/* aviso fijo arriba mientras está en prueba */
(()=>{ const b=document.createElement('div'); b.id='vdn-testbar'; b.innerHTML='🧪 <b>MODO PRUEBA</b> — lo que proyectes no sale en la pantalla en vivo <button type="button" data-act="pj-testoff">Salir de prueba</button>'; document.body.appendChild(b); })();
/* Logo que se ve en la vista previa de la consola (el mismo que sale en pantalla) */
function pjLogoHtml(css){ const st=PJ.style||PJS||(typeof BB!=='undefined'&&BB.style)||{};
  if(!PJ.style&&!PJ._stF){ PJ._stF=1; fetch('/api/proyector/estilo').then(x=>x.json()).then(j=>{ PJ.style=j; if(j.logo&&PJ.open) pjRender(); }).catch(()=>{}); } const u=st.logo||'/vdn-logo.jpg?v=3';
  return `<img src="${esc(u)}" alt="" style="${css}" onerror="this.onerror=null;this.src='/vdn-logo.jpg?v=3'">`; }
/* ---------- Fondo y letra de la pantalla ---------- */
const PJ_BG=[['Negro','#000000'],['Azul noche','linear-gradient(160deg,#0b1d3a 0%,#02060f 100%)'],['Azul real','linear-gradient(135deg,#1e3c72 0%,#2a5298 100%)'],['Morado','linear-gradient(135deg,#2b1055 0%,#7597de 140%)'],['Vino','linear-gradient(160deg,#3a0a12 0%,#120206 100%)'],['Dorado','radial-gradient(circle at 50% 30%,#5a4416 0%,#1a1206 70%)'],['Verde','linear-gradient(160deg,#0f2e1f 0%,#030b07 100%)'],['Amanecer','linear-gradient(180deg,#2c1a4a 0%,#c0574a 120%)'],['Gris','linear-gradient(160deg,#2b2f36 0%,#0d0f12 100%)'],['Celeste','linear-gradient(135deg,#0f4c75 0%,#3282b8 100%)']];
const PJ_FONTS=['Figtree','Montserrat','Poppins','Oswald','Merriweather','Lora'];
const PJ_COLORS=['#ffffff','#fff6d8','#e9c45a','#9fd3ff','#000000'];
let PJS=null, PJF=[];
async function styleOpen(){
  try{ PJS=await (await fetch('/api/proyector/estilo')).json(); }catch{ PJS={bg:'#000000',img:'',dim:.35,color:'#ffffff',ref:'#e9c45a',font:'Figtree',upper:false,size:1,margin:4,shadow:true}; }
  try{ PJF=(await api('/api/fondos')).fondos||[]; }catch{ PJF=[]; }
  styleDraw();
}
function stylePrev(){ const x=PJS; const mth=x.mov&&window.VDN_MOV?(VDN_MOV.isMov(x.mov)?VDN_MOV.thumb(x.mov,480,270):''):''; return `<div style="aspect-ratio:16/9;border-radius:10px;overflow:hidden;position:relative;border:1px solid var(--line);background:${mth?`url('${mth}') center/cover,`:''}${x.img?`url('${x.img}') center/cover,`:''}${x.bg}">${x.mov&&window.VDN_MOV&&VDN_MOV.isVideo(x.mov)?`<video src="${esc(x.mov)}" muted autoplay loop playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></video>`:''}<div style="position:absolute;inset:0;background:#000;opacity:${(x.img||x.mov)?x.dim:0}"></div><div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:0 ${x.margin}%;font-family:'${x.font}',sans-serif;font-weight:700;color:${x.color};font-size:${Math.round(22*x.size)}px;line-height:1.2;${x.upper?'text-transform:uppercase;':''}${x.shadow?'text-shadow:0 2px 8px rgba(0,0,0,.7);':''}"><span>Cuán grande es Él<br>Santo, santo es el Señor</span></div><div style="position:absolute;left:0;right:0;bottom:6%;text-align:center;font-family:'${x.font}',sans-serif;font-weight:700;font-size:12px;color:${x.ref}">Juan 3:16 · RVR1960</div></div>`; }
/* Fondos en movimiento (incluidos y videos de la iglesia) */
function movSw(src,on,act,extra=''){ const V=window.VDN_MOV; const vid=V&&V.isVideo(src); const th=V&&V.isMov(src)?V.thumb(src,112,63):'';
  return `<button type="button" data-act="${act}" data-m="${esc(src)}" ${extra} aria-pressed="${on}" title="${esc(movName(src))}" style="position:relative;width:84px;height:48px;border-radius:8px;overflow:hidden;padding:0;cursor:pointer;border:${on?'3px solid var(--accent)':'1px solid var(--line)'};background:${th?`url('${th}') center/cover`:'#111'}">${vid?`<video src="${esc(src)}#t=1" muted preload="metadata" playsinline style="width:100%;height:100%;object-fit:cover;pointer-events:none"></video><span style="position:absolute;left:4px;bottom:2px;font-size:11px">🎬</span>`:''}${!src?'<span style="font-size:12px;color:#ccc">Ninguno</span>':''}</button>`; }
function movName(src){ if(!src) return 'Sin movimiento'; const L=(window.VDN_MOV&&VDN_MOV.list)||[]; const f=L.find(([k])=>k===src); return f?f[1]:'Tu video'; }
function movSection(x){ const V=window.VDN_MOV; if(!V) return ''; const vids=PJF.filter(f=>f.video).map(f=>f.url); const all=['',...V.list.map(([k])=>k),...vids];
  const rd=x.movRead==null?'same':x.movRead;
  return `<div><b style="font-size:14px">Fondo en movimiento</b> <span class="muted" style="font-size:12.5px">(va detrás de la letra)</span>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center">${all.map(m=>movSw(m,(x.mov||'')===m,'pjs-mov')).join('')}
      <label class="btn" style="cursor:pointer">＋ Subir video (MP4)<input type="file" id="pjs-vup" accept="video/mp4,video/webm,.mp4,.webm" hidden></label>
      ${vids.includes(x.mov)?`<button type="button" class="btn ghost danger" data-act="pjs-delvid" data-u="${esc(x.mov)}">Borrar este video</button>`:''}</div>
    <label class="f" style="margin-top:8px">En la Biblia y el Mensaje usar<select id="pjs-movrd"><option value="same" ${rd==='same'?'selected':''}>El mismo fondo de las alabanzas</option><option value="" ${rd===''?'selected':''}>Sin movimiento (fondo de color o imagen)</option>${all.filter(Boolean).map(m=>`<option value="${esc(m)}" ${rd===m?'selected':''}>${esc(movName(m))}</option>`).join('')}</select></label>
    <p class="muted" style="margin:6px 0 0;font-size:12.5px">Los videos se repiten en bucle y sin sonido. Usa videos cortos (10 a 60 segundos) en MP4.</p></div>`; }
function styleDraw(){
  const x=PJS; if(!document.getElementById('pjs-font-css')){ const l=document.createElement('link'); l.id='pjs-font-css'; l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family=Figtree:wght@700&family=Montserrat:wght@700&family=Poppins:wght@700&family=Merriweather:wght@700&family=Oswald:wght@600&family=Lora:wght@700&display=swap'; document.head.appendChild(l); }
  const sw=(bg,on,act,extra='')=>`<button type="button" data-act="${act}" ${extra} aria-pressed="${on}" style="width:56px;height:36px;border-radius:8px;border:${on?'3px solid var(--accent)':'1px solid var(--line)'};background:${bg};background-size:cover;background-position:center;cursor:pointer"></button>`;
  $('#modal-root').innerHTML=`<div class="scrim" data-act="close-modal"><div class="modal" role="dialog" aria-label="Fondo y letra" data-stop style="width:min(640px,100%)">
    <header><h3>🎨 Fondo y letra de la pantalla</h3><button type="button" class="btn ghost" data-act="close-modal" aria-label="Cerrar">${ICON.x}</button></header>
    <div class="body" style="display:grid;gap:14px">
      <div id="pjs-prev">${stylePrev()}</div>
      <div id="pjs-logo-sec"><b style="font-size:14px">Logo de la pantalla <span class="muted" style="font-weight:400">(lo que sale con el botón Logo)</span></b>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;align-items:center">
          <div style="width:96px;height:54px;border-radius:8px;border:1px solid var(--line);background:#000;display:grid;place-items:center;overflow:hidden">${x.logo?`<img src="${x.logo}" alt="" style="max-width:90%;max-height:90%">`:'<img src="/vdn-logo.jpg?v=3" alt="" style="max-height:90%">'}</div>
          <label class="btn" style="cursor:pointer">＋ ${x.logo?'Cambiar logo':'Subir logo de la iglesia'}<input type="file" id="pjs-logo" accept="image/png,image/jpeg,image/webp,image/*" hidden></label>
          ${x.logo?`<button type="button" class="btn ghost" data-act="pjs-nologo">Usar el de siempre</button>`:''}
        </div>
        ${x.logo?`<div class="grid2" style="margin-top:8px"><label class="f">Tamaño del logo: ${Math.round((x.logoSize||0.7)*100)}%<input type="range" min="0.3" max="1" step="0.05" value="${x.logoSize||0.7}" id="pjs-logoSize"></label><label style="display:flex;gap:8px;align-items:center;align-self:end"><input type="checkbox" id="pjs-logoBoth" ${x.logoBoth?'checked':''}> Mostrar también el logo de Voz de la Novia</label></div>`:'<p class="muted" style="margin:6px 0 0;font-size:12.5px">Mejor un PNG con fondo transparente.</p>'}</div>
      <div><b style="font-size:14px">Fondo de color</b><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${PJ_BG.map(([n,v],i)=>`<span title="${n}">${sw(v,!x.img&&x.bg===v,'pjs-bg',`data-i="${i}"`)}</span>`).join('')}</div></div>
      <div><b style="font-size:14px">Fondo con imagen</b><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center">${PJF.filter(f=>!f.video).map(f=>sw(`url('${f.url}')`,x.img===f.url,'pjs-img',`data-u="${f.url}"`)).join('')}
        <label class="btn" style="cursor:pointer">＋ Subir imagen<input type="file" id="pjs-up" accept="image/*" hidden></label>${x.img?`<button type="button" class="btn ghost" data-act="pjs-noimg">Quitar imagen</button><button type="button" class="btn ghost danger" data-act="pjs-delimg" data-u="${x.img}">Borrar esta imagen</button>`:''}</div>
        ${(x.img||x.mov||(x.movRead&&x.movRead!=='same'))?`<label class="f" style="margin-top:8px">Oscurecer el fondo (para que se lea mejor): ${Math.round(x.dim*100)}%<input type="range" min="0" max="0.85" step="0.05" value="${x.dim}" id="pjs-dim"></label>`:''}</div>
      ${movSection(x)}
      <div class="grid2">
        <label class="f">Tipo de letra<select id="pjs-font">${PJ_FONTS.map(f=>`<option ${f===x.font?'selected':''} style="font-family:'${f}'">${f}</option>`).join('')}</select></label>
        <label class="f">Tamaño · Alabanzas: ${Math.round(x.size*100)}%<input type="range" min="0.6" max="1.8" step="0.05" value="${x.size}" id="pjs-size"></label>
      </div>
      <div class="grid2">
        <label class="f">Tamaño · Biblia: ${Math.round((x.sizeBible||1)*100)}%<input type="range" min="0.5" max="2.2" step="0.05" value="${x.sizeBible||1}" id="pjs-sizeb"></label>
        <label class="f">Tamaño · Mensaje: ${Math.round((x.sizeMsg||1)*100)}%<input type="range" min="0.5" max="2.2" step="0.05" value="${x.sizeMsg||1}" id="pjs-sizem"></label>
      </div>
      <div><b style="font-size:14px">Color de la letra</b><div style="display:flex;gap:6px;margin-top:6px;align-items:center">${PJ_COLORS.map(c=>sw(c,x.color===c,'pjs-color',`data-c="${c}"`)).join('')}<span class="muted" style="font-size:13px;margin-left:8px">Cita:</span>${['#e9c45a','#ffffff','#9fd3ff'].map(c=>sw(c,x.ref===c,'pjs-ref',`data-c="${c}"`)).join('')}</div></div>
      <div class="grid2">
        <label class="f">Margen a los lados: ${x.margin}% <small class="muted">(súbelo si la TV corta los bordes)</small><input type="range" min="0" max="12" step="1" value="${x.margin}" id="pjs-margin"></label>
        <div style="display:grid;gap:6px;align-content:end"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pjs-upper" ${x.upper?'checked':''}> Alabanzas en MAYÚSCULAS</label><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pjs-upr" ${x.upperRead?'checked':''}> Biblia y Mensaje en MAYÚSCULAS</label><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pjs-shadow" ${x.shadow?'checked':''}> Sombra en la letra</label></div>
      </div>
      <p class="muted" style="margin:0;font-size:12.5px">Los cambios se ven al instante en la pantalla del proyector.</p>
    </div></div></div>`;
  const on=(id,ev,fn)=>{ const el=$(id); if(el) el.addEventListener(ev,fn); };
  on('#pjs-font','change',e=>styleSet({font:e.target.value}));
  on('#pjs-size','input',e=>styleSet({size:+e.target.value},true));
  on('#pjs-sizeb','input',e=>styleSet({sizeBible:+e.target.value},true));
  on('#pjs-sizem','input',e=>styleSet({sizeMsg:+e.target.value},true));
  on('#pjs-margin','input',e=>styleSet({margin:+e.target.value},true));
  on('#pjs-dim','input',e=>styleSet({dim:+e.target.value},true));
  on('#pjs-upper','change',e=>styleSet({upper:e.target.checked}));
  on('#pjs-upr','change',e=>styleSet({upperRead:e.target.checked}));
  on('#pjs-shadow','change',e=>styleSet({shadow:e.target.checked}));
  on('#pjs-logoSize','input',e=>styleSet({logoSize:+e.target.value},true));
  on('#pjs-logoBoth','change',e=>styleSet({logoBoth:e.target.checked}));
  on('#pjs-logo','change',async e=>{ const f=e.target.files[0]; if(!f) return; toast('Subiendo logo…');
    try{ const r=await fetch('/api/proyector/logo',{method:'POST',headers:{Authorization:'Bearer '+S.token,'Content-Type':'application/octet-stream'},body:f}); const d=await r.json(); if(!r.ok) throw 0; PJS=d; PJ.style=d; if(typeof BB!=='undefined') BB.style={...PJS}; styleDraw(); if(PJ.open) pjRender(); toast('Logo listo. Pulsa “Logo” para verlo en pantalla.'); }catch{ toast('No se pudo subir ese logo (usa PNG o JPG).'); } });
  on('#pjs-movrd','change',e=>styleSet({movRead:e.target.value}));
  on('#pjs-vup','change',async e=>{ const f=e.target.files[0]; if(!f) return; if(f.size>250e6){ toast('Ese video es muy grande (máximo 250 MB).'); return; } toast('Subiendo video… puede tardar un poco.');
    try{ const r=await fetch('/api/fondos',{method:'POST',headers:{Authorization:'Bearer '+S.token,'Content-Type':'application/octet-stream','X-Kind':'video'},body:f}); const d=await r.json(); if(!r.ok) throw new Error(d.error||'x'); PJF.unshift({url:d.url,video:true}); styleSet({mov:d.url}); toast('Listo: el video ya es el fondo.'); }catch(err){ toast(String(err.message)==='not_video'?'Ese archivo no es un video MP4 o WebM.':'No se pudo subir ese video.'); } });
  on('#pjs-up','change',async e=>{ const f=e.target.files[0]; if(!f) return; toast('Subiendo imagen…');
    try{ const r=await fetch('/api/fondos',{method:'POST',headers:{Authorization:'Bearer '+S.token,'Content-Type':'application/octet-stream'},body:f}); const d=await r.json(); if(!r.ok) throw 0; PJF.unshift({url:d.url}); styleSet({img:d.url}); }catch{ toast('No se pudo subir esa imagen.'); } });
}
let PJS_T=null;
function styleSet(ch,soft){ Object.assign(PJS,ch); if(typeof BB!=='undefined') BB.style={...PJS}; if(soft){ const pv=$('#pjs-prev'); if(pv) pv.innerHTML=stylePrev(); const lab=document.activeElement&&document.activeElement.closest('label'); if(lab&&lab.firstChild&&lab.firstChild.nodeType===3){ const k=document.activeElement.id; const v=PJS[({'pjs-sizeb':'sizeBible','pjs-sizem':'sizeMsg'})[k]||k.replace('pjs-','')]; lab.firstChild.nodeValue=lab.firstChild.nodeValue.replace(/\d+%/, (k==='pjs-margin'?v:Math.round(v*100))+'%'); } } else styleDraw();
  clearTimeout(PJS_T); PJS_T=setTimeout(async()=>{ try{ PJS=await api('/api/proyector/estilo',{method:'POST',body:JSON.stringify(PJS)}); PJ.style=PJS; }catch(e){ if(e.message==='auth') lostAuth(); else toast('No se pudo guardar el estilo.'); } },soft?250:0); }
document.addEventListener('click',ev=>{ const el=ev.target.closest('[data-act]'); if(!el) return; const a=el.dataset.act, d=el.dataset;
  if(a==='proj-style') styleOpen().then(()=>{ if(d.to==='logo'){ const el=document.getElementById('pjs-logo-sec'); if(el){ el.scrollIntoView({block:'center'}); el.style.outline='2px solid var(--accent)'; el.style.borderRadius='10px'; } } });
  else if(a==='pjs-bg') styleSet({bg:PJ_BG[+d.i][1],img:''});
  else if(a==='pjs-img') styleSet({img:d.u});
  else if(a==='pjs-mov') styleSet({mov:d.m});
  else if(a==='pjs-delvid'){ (async()=>{ try{ await api('/api/fondos/'+d.u.split('/').pop(),{method:'DELETE'}); PJF=PJF.filter(f=>f.url!==d.u); styleSet({mov:'',movRead:PJS.movRead===d.u?'same':PJS.movRead}); }catch{ toast('No se pudo borrar.'); } })(); }
  else if(a==='pjs-noimg') styleSet({img:''});
  else if(a==='pjs-nologo') styleSet({logo:''});
  else if(a==='pjs-delimg'){ (async()=>{ try{ await api('/api/fondos/'+d.u.split('/').pop(),{method:'DELETE'}); PJF=PJF.filter(f=>f.url!==d.u); styleSet({img:''}); }catch{ toast('No se pudo borrar.'); } })(); }
  else if(a==='pjs-color') styleSet({color:d.c});
  else if(a==='pjs-ref') styleSet({ref:d.c});
});

/* F9: poner la pantalla en negro (y volver a mostrar lo que había) desde cualquier parte */
document.addEventListener('keydown',async e=>{ if(e.key!=='F9') return; e.preventDefault(); if(!S.token){ toast('Ingresa con tu usuario para controlar la pantalla.'); return; }
  try{ const r=await api('/api/proyector/negro',{method:'POST'}); PJ.remote=r; if(typeof BB!=='undefined') BB.remote=r; if(typeof MS!=='undefined') MS.remote=r; toast(r.mode==='black'?'■ Pantalla en negro (F9 para volver)':'Pantalla restaurada'); if(PJ.open) pjRender(); if(V.view==='bible'||V.view==='mensaje') render(); }
  catch(err){ if(err.message==='auth') lostAuth(); else toast('No se pudo cambiar la pantalla.'); } });

/* Mantiene la Biblia y el Mensaje sincronizados con lo que está en pantalla (por ejemplo, si se navega desde la ventana del proyector) */
const LW={ws:null,t:null};
function lwConnect(){
  if(!S.token||(LW.ws&&LW.ws.readyState<2)) return;
  let ws; try{ ws=new WebSocket(vdnWsUrl()); }catch{ return; }
  LW.ws=ws;
  ws.onmessage=ev=>{ if(ev.data==='pong') return; let d; try{ d=JSON.parse(ev.data); }catch{ return; } if(d._ver) return; if(d._sung){ setSung(d._sung); return; } if(d._style){ PJ.style=d._style; if(typeof BB!=='undefined') BB.style=d._style; if(typeof MS!=='undefined') MS.style=d._style; return; }
    let changed=false;
    if(typeof BB!=='undefined'){ BB.remote=d; if(d.mode==='text'&&d.bible&&BB.live&&BB.data&&(BB.b!==d.bible.b||BB.c!==d.bible.c||BB.v!==d.bible.v)){ BB.b=d.bible.b; BB.c=d.bible.c; BB.v=d.bible.v; } changed=V.view==='bible'; }
    if(typeof MS!=='undefined'){ MS.remote=d; if(d.mode==='text'&&d.sermon&&MS.cur&&MS.cur.id===d.sermon.id&&MS.live){ MS.p=d.sermon.p; MS.part=d.sermon.part||0; } changed=changed||V.view==='mensaje'; }
    const ae=document.activeElement; if(changed&&!(ae&&ae.closest&&ae.closest('input,textarea,select'))&&!document.getElementById('qk')){ render(); if(V.view==='mensaje'&&typeof msScroll==='function') setTimeout(msScroll,20); } };
  ws.onclose=()=>{ LW.ws=null; clearTimeout(LW.t); LW.t=setTimeout(lwConnect,3000); };
  ws.onerror=()=>{ try{ ws.close(); }catch{} };
}
setInterval(()=>{ if(LW.ws&&LW.ws.readyState===1) LW.ws.send('ping'); else if(S.token&&(V.view==='bible'||V.view==='mensaje')) lwConnect(); },20000);
document.addEventListener('click',()=>{ if(S.token&&!LW.ws&&(V.view==='bible'||V.view==='mensaje')) setTimeout(lwConnect,300); });

/* Aviso: la app (no el proyector) quedó abierta en la pantalla externa */
(async function(){ try{
  if(!('getScreenDetails' in window)||!navigator.permissions) return; const st=await navigator.permissions.query({name:'window-management'}).catch(()=>null); if(!st||st.state!=='granted') return;
  const sd=await window.getScreenDetails(); let off=false;
  const chk=()=>{ const on=!off&&sd.screens.length>1&&sd.currentScreen&&!sd.currentScreen.isPrimary; let b=document.getElementById('scr-warn');
    if(on&&!b){ b=document.createElement('div'); b.id='scr-warn'; b.className='scr-warn'; b.innerHTML=`<b>La app está abierta en la pantalla ${sd.screens.indexOf(sd.currentScreen)+1} (${esc(sd.currentScreen.label||'externa')}).</b> Esa pantalla es para el proyector. Pásala a tu pantalla con <kbd>Windows</kbd> + <kbd>Shift</kbd> + <kbd>←</kbd> (o <kbd>→</kbd>), o arrastrándola. <button type="button" aria-label="Cerrar">×</button>`;
      b.querySelector('button').onclick=()=>{ off=true; b.remove(); }; document.body.appendChild(b); }
    if(!on&&b) b.remove(); };
  chk(); sd.addEventListener('currentscreenchange',chk); sd.addEventListener('screenschange',chk);
  const st2=document.createElement('style'); st2.textContent=`.scr-warn{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:90;width:min(720px,94vw);background:#3a2a06;color:#fff3cf;border:2px solid #e9c45a;border-radius:14px;padding:12px 44px 12px 16px;font:500 14.5px/1.45 var(--f-ui);box-shadow:0 12px 40px rgba(0,0,0,.5)}
.scr-warn b{color:#ffd76a}.scr-warn kbd{background:#000;border:1px solid #777;border-radius:5px;padding:0 6px;font:600 12.5px var(--f-mono)}
.scr-warn button{position:absolute;right:8px;top:8px;width:28px;height:28px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:18px;cursor:pointer}`; document.head.appendChild(st2);
}catch{} })();

/* ---- Alabanzas ya cantadas hoy: fondo amarillo para que el director vea cómo va el servicio ---- */
S.sung=new Set();
function isSung(id){ return !!(S.sung&&S.sung.has(id)); }
function setSung(d){ const before=[...S.sung].join(); S.sung=new Set((d&&d.ids)||[]); if([...S.sung].join()===before) return; if(PJ.open) pjRender(); if(['list','program','programs'].includes(V.view)&&!(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))) render(); }
async function sungLoad(){ try{ setSung(await (await fetch('/api/proyector/sung')).json()); }catch{} }
sungLoad(); setInterval(()=>{ if(!document.hidden&&S.user&&(!PJ.ws||PJ.ws.readyState!==1)) sungLoad(); },60000);
document.addEventListener('click',async ev=>{ const el=ev.target.closest('[data-act="sung-reset"],[data-act="sung-toggle"]'); if(!el) return; ev.preventDefault(); ev.stopPropagation();
  try{ if(el.dataset.act==='sung-reset'){ setSung(await api('/api/proyector/sung',{method:'DELETE'})); toast('Listo: se borró la marca de cantadas.'); } else setSung(await api('/api/proyector/sung',{method:'POST',body:JSON.stringify({id:el.dataset.id,off:isSung(el.dataset.id)})})); }catch{ toast('No se pudo cambiar.'); } },true);
(function(){ const st=document.createElement('style'); st.textContent=`
.sung{background:color-mix(in srgb,#f3cf4a 24%,var(--surface))!important;box-shadow:inset 4px 0 0 #e2b72c}
.pj-it.sung[aria-pressed="true"]{background:color-mix(in srgb,#f3cf4a 38%,var(--surface))!important}
.pj-it .sg,.item .sg{display:inline-block;font-size:11px;font-weight:700;color:#8a6a00;background:#f7dc6f;border-radius:999px;padding:1px 7px;margin-top:3px}
:root:not([data-theme="light"]):not([data-theme="sepia"]) .pj-it .sg,:root:not([data-theme="light"]):not([data-theme="sepia"]) .item .sg{color:#2a2000}
.sung-pill{background:#f7dc6f!important;color:#3a2c00!important;font-size:10.5px;vertical-align:middle}
.pj-sug-h{margin:8px 2px 4px;font-size:12.5px;color:var(--muted);font-weight:600}
.pjm-deepb{margin:6px 2px 10px;max-width:calc(100% - 4px);white-space:normal;text-align:left;height:auto;line-height:1.25;padding:7px 10px}.pjm-hh{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.pjm-hh .pjm-deepb{margin:0 0 0 auto}.pjm-deeph{display:flex;align-items:center;gap:8px;margin:4px 2px 6px;font-size:14px}
.sung-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:12px 0 4px;padding:8px 12px;border-radius:10px;background:color-mix(in srgb,#f3cf4a 16%,var(--surface));border:1px solid color-mix(in srgb,#e2b72c 50%,transparent);font-size:13.5px}
`; document.head.appendChild(st); })();

/* ===== OBS: letra abajo en 2 líneas para la transmisión + exportar PNG ===== */
const OBS_FONTS=['Barlow Semi Condensed','Oswald','Montserrat','Figtree'];
const OBS_BGP={aurora:['Aurora','#030607',[['#1f6f73',72,42,62],['#0c3640',18,82,58],['#2c8f89',88,12,38]]],bruma:['Bruma','#050a0b',[['#3a6b68',55,50,72],['#0b2226',12,18,52],['#14403f',92,88,50]]],oceano:['Océano','#02060c',[['#0f3f6b',62,36,66],['#0a5a72',22,82,52],['#071d2c',92,92,50]]],esmeralda:['Esmeralda','#020806',[['#105c46',66,55,62],['#0a3a2c',18,20,52],['#1d7d60',90,14,36]]],indigo:['Índigo','#04040c',[['#2c2b72',60,40,62],['#14123a',18,86,56],['#3b3084',90,14,36]]],vino:['Vino','#090305',[['#5c1528',66,45,62],['#2a0811',18,82,56],['#7c2336',90,14,36]]],oro:['Oro viejo','#080603',[['#5e4416',66,45,56],['#2a1c08',18,82,56],['#7c5c1e',88,18,32]]],carbon:['Carbón','#050505',[['#2b2e34',60,40,66],['#15171a',18,86,56],['#3b3f46',88,14,36]]]};
const OBS_BGS=Object.fromEntries([...Object.entries(OBS_BGP).map(([k,[n,b,L]])=>[k,[n,L.map(([c,x,y,z])=>`radial-gradient(circle at ${x}% ${y}%,${c} 0%,transparent ${z*0.75}%)`).join(',')+','+b]]),['templo',['Igual que la pantalla del templo','repeating-linear-gradient(45deg,#333 0 6px,#555 6px 12px)']]]);
function obsOpt(){ let o={}; try{ o=JSON.parse(localStorage.getItem('vdn-obs')||'{}')||{}; }catch{} return {t:1,pos:'abajo',may:true,franja:false,biblia:true,mensaje:false,fuente:'Barlow Semi Condensed',pasos:true,used:false,ml:3,mt:1,bsc:false,bscn:'Biblia',res:1920,...o}; }
function obsSave(o){ try{ localStorage.setItem('vdn-obs',JSON.stringify(o)); }catch{} }
function obsUrl(o){ const q=new URLSearchParams(); if(o.t!==1) q.set('t',String(o.t)); if(o.pos==='arriba') q.set('pos','arriba'); if(!o.may) q.set('may','0'); if(o.franja) q.set('franja','1'); if(!o.biblia) q.set('biblia','0'); if(o.mensaje) q.set('mensaje','1'); if(o.fuente!=='Barlow Semi Condensed') q.set('fuente',o.fuente); if(o.bsc&&o.bscn){ q.set('escena',o.bscn); if(o.bscm) q.set('escmsg','1'); } if(o.mensaje){ if(o.ml!==3) q.set('ml',String(o.ml)); if(o.mt!==1) q.set('mt',String(o.mt)); } const s=q.toString(); return location.origin+'/obs'+(s?'?'+s:''); }
function obsTwo(text){
  const L=String(text||'').split('\n').map(s=>s.trim().replace(/^\/\/|\/\/$/g,'').trim()).filter(Boolean);
  if(!L.length) return [];
  if(L.length===1){ const w=L[0].split(/\s+/); if(L[0].length<34||w.length<4) return L; let best=1,bd=1e9; for(let k=1;k<w.length;k++){ const d=Math.abs(w.slice(0,k).join(' ').length-w.slice(k).join(' ').length); if(d<bd){bd=d;best=k;} } return [w.slice(0,best).join(' '),w.slice(best).join(' ')]; }
  if(L.length===2) return L;
  let best=1,bm=1e9; for(let k=1;k<L.length;k++){ const a=L.slice(0,k).join(' ').length,b=L.slice(k).join(' ').length,m=Math.max(a,b); if(m<bm){bm=m;best=k;} }
  return [L.slice(0,best).join(' '),L.slice(best).join(' ')];
}
/* Divide la estrofa en partes de 2 líneas para la transmisión (una línea muy larga va sola, partida en 2) */
function obsChunks(text){
  const L=String(text||'').split('\n').map(s=>s.trim().replace(/^\/\/|\/\/$/g,'').trim()).filter(Boolean); const out=[]; let c=[];
  for(const l of L){ if(l.length>44){ if(c.length){ out.push(c); c=[]; } out.push(obsTwo(l)); continue; } c.push(l); if(c.length===2){ out.push(c); c=[]; } }
  if(c.length) out.push(c); return out.length?out:[[]];
}
function obsStepOn(){ const o=obsOpt(); return !!(o.used&&o.pasos); }
function pjSlP(x,cur,r){ if(!obsStepOn()) return `<p>${esc(x.text)}</p>`; const ch=obsChunks(x.text); if(ch.length<2) return `<p>${esc(x.text)}</p>`;
  return `<p class="obs-ch">${ch.map((c,k)=>`<span class="ch${cur&&(r.sub||0)===k?' on':''}" data-sub="${k}">${esc(c.join('\n'))}</span>`).join('')}</p>`; }
function obsFontsCss(){ if(document.getElementById('obs-font-css')) return; const l=document.createElement('link'); l.id='obs-font-css'; l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@700&family=Oswald:wght@600&family=Montserrat:wght@700&family=Figtree:wght@700&display=swap'; document.head.appendChild(l); }
/* Dibuja una diapositiva en un lienzo transparente 1920×1080, igual que la pantalla de OBS */
function obsDraw(cv,lines,o,checker){
  const W=cv.width,H=cv.height,c=cv.getContext('2d'); c.clearRect(0,0,W,H);
  if(checker){ c.fillStyle='#3a3f47'; c.fillRect(0,0,W,H); c.fillStyle='#2c3036'; const q=W/32; for(let y=0;y<H;y+=q) for(let x=(y/q)%2?q:0;x<W;x+=2*q) c.fillRect(x,y,q,q); }
  if(!lines.length) return;
  const txt=lines.map(l=>o.may?l.toLocaleUpperCase('es'):l); const fam=`"${o.fuente}", "Arial Narrow", Arial, sans-serif`;
  let fs=Math.round(Math.min(W*.052,H*.095)*o.t); const maxW=W*.92;
  c.font=`700 ${fs}px ${fam}`; const widest=Math.max(...txt.map(t=>c.measureText(t).width)); if(widest>maxW) fs=Math.floor(fs*maxW/widest*.98);
  c.font=`700 ${fs}px ${fam}`; c.textAlign='center'; c.textBaseline='alphabetic';
  const lh=fs*1.12, n=txt.length, blockH=lh*n, pad=fs*.35;
  const yTop=o.pos==='arriba'?H*.06:H-H*.06-blockH;
  if(o.franja){ const g=c.createLinearGradient(0,0,W,0); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(.12,'rgba(0,0,0,.62)'); g.addColorStop(.88,'rgba(0,0,0,.62)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(0,yTop-pad,W,blockH+pad*2); }
  txt.forEach((t,i)=>{ const y=yTop+lh*i+fs*.9;
    c.save(); c.shadowColor='rgba(0,0,0,.85)'; c.shadowBlur=fs*.14; c.shadowOffsetY=fs*.05; c.lineJoin='round'; c.lineWidth=Math.max(2,fs*.06); c.strokeStyle='rgba(0,0,0,.55)'; c.strokeText(t,W/2,y); c.restore();
    c.fillStyle='#ffffff'; c.fillText(t,W/2,y); });
}
function obsPrevLines(){ const s=typeof pjSong==='function'?pjSong():null; const sl=s?pjSlides(s):[]; const r=PJ&&PJ.remote; const i=r&&r.songId===(s&&s.id)?r.idx:0; const t=(sl[i]||sl[0]||{text:'Y yo soy feliz en alabarle\nY lo hago con el alma'}).text; if(obsOpt().pasos){ const ch=obsChunks(t); return ch[Math.min((r&&r.sub)||0,ch.length-1)]; } return obsTwo(t); }
function obsOpen(){
  if(!window.__obsPJF){ window.__obsPJF=true; api('/api/fondos').then(d=>{ PJF=d.fondos||[]; if(document.getElementById('obs-cv')) obsOpen(); }).catch(()=>{}); }
  if(!PJS){ fetch('/api/proyector/estilo').then(r=>r.json()).then(j=>{ if(!PJS){ PJS=j; if(document.getElementById('obs-cv')) obsOpen(); } }).catch(()=>{}); }
  obsFontsCss(); if(!obsOpt().used){ obsSave({...obsOpt(),used:true}); if(typeof pjRender==='function') try{ pjRender(); }catch{} } const o=obsOpt(); const s=typeof pjSong==='function'?pjSong():null;
  $('#modal-root').innerHTML=`<div class="scrim" data-act="close-modal"><div class="modal" role="dialog" aria-label="Letra para OBS" data-stop style="width:min(680px,100%)">
    <header><h3>📡 Letra para la transmisión (OBS)</h3><button type="button" class="btn ghost" data-act="close-modal" aria-label="Cerrar">${ICON.x}</button></header>
    <div class="body" style="display:grid;gap:14px">
      <canvas id="obs-cv" width="1920" height="1080" style="width:100%;aspect-ratio:16/9;border-radius:10px;border:1px solid var(--line)"></canvas>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px 16px;font-size:14px">
        <label style="display:grid;gap:4px">Tamaño de letra <input type="range" id="obs-t" min="0.6" max="1.6" step="0.05" value="${o.t}"></label>
        <label style="display:grid;gap:4px">Tipo de letra <select id="obs-f" class="input">${OBS_FONTS.map(f=>`<option ${f===o.fuente?'selected':''}>${f}</option>`).join('')}</select></label>
        <label style="display:grid;gap:4px">Posición <select id="obs-pos" class="input"><option value="abajo" ${o.pos!=='arriba'?'selected':''}>Abajo</option><option value="arriba" ${o.pos==='arriba'?'selected':''}>Arriba</option></select></label>
        <div style="display:grid;gap:6px;align-content:end">
          <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="obs-may" ${o.may?'checked':''}> MAYÚSCULAS</label>
          <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="obs-fr" ${o.franja?'checked':''}> Franja oscura detrás</label></div>
        <div style="display:grid;gap:6px;align-content:end">
          <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="obs-bb" ${o.biblia?'checked':''}> Mostrar también la Biblia</label>
          <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="obs-ms" ${o.mensaje?'checked':''}> Mostrar también el Mensaje</label></div>
        ${o.mensaje?`<label style="display:grid;gap:4px">Mensaje · tamaño de letra <input type="range" id="obs-mt" min="0.6" max="1.8" step="0.05" value="${o.mt}"></label>
        <label style="display:grid;gap:4px">Mensaje · líneas a la vista: <b id="obs-mlv">${o.ml}</b><input type="range" id="obs-ml" min="2" max="6" step="1" value="${o.ml}"></label>`:''}
      </div>
      <label style="display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1px solid var(--accent);border-radius:10px;background:var(--accent-soft)"><input type="checkbox" id="obs-pasos" ${o.pasos?'checked':''} style="margin-top:3px"><span><b>Transmisión de 2 en 2 líneas</b><br><small style="color:var(--muted)">Una estrofa de 4 líneas sale en 2 partes. Con <b>Siguiente</b> pasas primero las partes en la transmisión; la pantalla del templo sigue mostrando la estrofa completa. También puedes tocar cada parte en la estrofa.</small></span></label>
      <div style="display:grid;gap:6px"><b style="font-size:14px">1) Dirección para OBS</b>
        <div style="display:flex;gap:8px"><input id="obs-url" class="input" readonly value="${esc(obsUrl(o))}" style="flex:1;min-width:0;font-family:var(--f-mono);font-size:12px"><button class="btn pri" data-act="obs-copy">Copiar</button></div>
        <ol style="margin:4px 0 0;padding-left:20px;font-size:13px;color:var(--muted);line-height:1.55">
          <li>En OBS, en <b>Fuentes</b> pulsa <b>+</b> → <b>Navegador</b> (Browser).</li>
          <li>Pega la dirección. Ancho <b>1920</b>, alto <b>1080</b>. Acepta.</li>
          <li>Ponla <b>encima</b> de la cámara. El fondo ya es transparente.</li>
          <li>Listo: cada vez que proyectes una estrofa desde aquí, en la transmisión sale en 2 líneas. Con <b>Negro</b> o <b>Logo</b> la letra desaparece.</li>
        </ol></div>
      <div style="display:grid;gap:8px;border:1px solid var(--line);border-radius:10px;padding:10px 12px"><b style="font-size:14px">📖 Biblia a media pantalla (opcional)</b>
        <span style="font-size:13px;color:var(--muted)">Cuando proyectes una cita, OBS cambia solo a una escena con la cámara a la izquierda y el versículo grande a la derecha. Al quitarla, vuelve a la escena de antes.</span>
        <div><b style="font-size:13px">Fondo (se cambia al instante en OBS)</b><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${Object.entries(OBS_BGS).map(([k,[n,g]])=>`<button type="button" data-act="obs-bg" data-k="${k}" title="${n}" aria-pressed="${(({azul:'oceano',noche:'bruma',celeste:'aurora',purpura:'indigo',dorado:'oro',atardecer:'vino',grafito:'carbon'})[PJS&&PJS.obsBg]||(PJS&&PJS.obsBg)||'aurora')===k}" style="width:62px;height:38px;border-radius:8px;cursor:pointer;border:${(({azul:'oceano',noche:'bruma',celeste:'aurora',purpura:'indigo',dorado:'oro',atardecer:'vino',grafito:'carbon'})[PJS&&PJS.obsBg]||(PJS&&PJS.obsBg)||'aurora')===k?'3px solid var(--accent)':'1px solid var(--line)'};background:${g}"></button>`).join('')}</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center">${(PJF||[]).filter(f=>!f.video).map(f=>`<button type="button" data-act="obs-bg" data-k="${esc(f.url)}" title="Tu foto" style="width:62px;height:38px;border-radius:8px;cursor:pointer;border:${PJS&&PJS.obsBg===f.url?'3px solid var(--accent)':'1px solid var(--line)'};background:url('${esc(f.url)}') center/cover"></button>`).join('')}<label class="btn" style="height:38px;padding:0 12px;cursor:pointer;font-size:13px">📷 Subir foto<input type="file" id="obs-bgup" accept="image/*" hidden></label></div>${window.VDN_MOV?`<div style="margin-top:8px"><span class="muted" style="font-size:12.5px">En movimiento:</span><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">${[...VDN_MOV.list.map(([k])=>k),...(PJF||[]).filter(f=>f.video).map(f=>f.url)].map(m=>movSw(m,PJS&&PJS.obsBg===m,'obs-bg',`data-k="${esc(m)}"`)).join('')}</div></div>`:''}${PJS&&/^(\/fondo\/|m:)/.test(PJS.obsBg||'')?`<label style="display:flex;gap:8px;align-items:center;margin-top:8px;font-size:13px">Oscurecer el fondo <input type="range" id="obs-bgdim" min="0" max="0.85" step="0.05" value="${PJS.obsDim??0.45}" style="flex:1"> <span id="obs-bgdimv">${Math.round((PJS.obsDim??0.45)*100)}%</span></label>`:''}</div>
        <label style="display:flex;gap:8px;align-items:center">Tamaño de tu lienzo en OBS <select id="obs-res" class="input" style="width:auto;padding:3px 8px">${[[1920,'1920 × 1080 (Full HD)'],[2560,'2560 × 1440 (2K)'],[3840,'3840 × 2160 (4K)']].map(([w,n])=>`<option value="${w}" ${o.res===w?'selected':''}>${n}</option>`).join('')}</select></label>
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="obs-bsc" ${o.bsc?'checked':''}> Cambiar sola a la escena <input id="obs-bscn" class="input" value="${esc(o.bscn)}" style="width:120px;padding:3px 8px"> cuando proyecte una cita</label>
        ${o.bsc?`<label style="display:flex;gap:8px;align-items:center;margin-left:26px"><input type="checkbox" id="obs-bscm" ${o.bscm?'checked':''}> También con el <b>Mensaje</b> (el párrafo baja suave a la derecha, junto con la rueda del mouse)</label>`:''}
        ${o.bsc?`<ol style="margin:0;padding-left:20px;font-size:13px;color:var(--muted);line-height:1.6">
          <li>Con la casilla marcada, <b>vuelve a copiar la dirección del punto 1</b> y pégala en tu fuente de Navegador de siempre. Clic derecho en esa fuente → <b>Propiedades</b> → <b>Permisos de la página: "Acceso avanzado a OBS"</b>.</li>
          <li>En OBS crea una escena nueva llamada <b>${esc(o.bscn)}</b>.</li>
          <li>Ahí agrega tu <b>cámara</b> (+ → Dispositivo de captura de video → "Agregar existente"). Clic derecho en la cámara → Transformar → <b>Editar transformación</b>: Posición <b>${Math.round(80*o.res/1920)} , ${Math.round(291*o.res/1920)}</b> · Tipo de caja delimitadora <b>"Escalar a los límites exteriores"</b> · marca <b>"Recortar a la caja delimitadora"</b> · Tamaño de caja <b>${Math.round(883*o.res/1920)} × ${Math.round(497*o.res/1920)}</b>. <i>(Así la cámara llena el recuadro sin franjas negras aunque no sea 16:9.)</i></li>
          <li>Encima de la cámara agrega un <b>Navegador</b> con esta dirección. <b style="color:var(--danger)">Importante:</b> en sus Propiedades escribe Ancho <b>${o.res}</b> y Alto <b>${Math.round(o.res*9/16)}</b> (OBS trae 800×600 por defecto). <b>No la estires con el mouse</b> porque se deforma; después usa clic derecho → Transformar → <b>Ajustar a la pantalla</b> (Ctrl+F):
            <div style="display:flex;gap:8px;margin-top:4px"><input id="obs-burl" class="input" readonly value="${esc(location.origin+'/obs?vista=biblia'+(o.may?'':'&may=0')+(o.fuente!=='Barlow Semi Condensed'?'&fuente='+encodeURIComponent(o.fuente):'')+(o.t!==1?'&t='+o.t:'')+(o.mt&&o.mt!==1?'&mt='+o.mt:''))}" style="flex:1;min-width:0;font-family:var(--f-mono);font-size:12px"><button class="btn" data-act="obs-bcopy">Copiar</button></div></li>
          <li>Listo. El fondo lo eliges arriba y cambia al instante, sin volver a copiar nada. Todo se adapta solo a Full HD, 2K o 4K.</li></ol>`:''}
      </div>
      <div style="display:grid;gap:6px"><b style="font-size:14px">2) Imágenes PNG (opcional)</b>
        <span style="font-size:13px;color:var(--muted)">Una imagen transparente por estrofa, con este mismo estilo. Sirve para editar videos o para OBS sin internet.</span>
        <div>${s?`<button class="btn" data-act="obs-png" data-id="${esc(s.id)}">🖼 Descargar PNG de «${esc(s.title)}»</button>`:'<span style="font-size:13px">Abre una alabanza para descargar sus PNG.</span>'}</div></div>
    </div></div></div>`;
  const redraw=()=>{ const cv=$('#obs-cv'); if(cv) obsDraw(cv,obsPrevLines(),obsOpt(),true); };
  const on=(id,ev,fn)=>{ const el=$(id); if(el) el.addEventListener(ev,fn); };
  const set=ch=>{ const n={...obsOpt(),...ch}; obsSave(n); const u=$('#obs-url'); if(u) u.value=obsUrl(n); redraw(); };
  on('#obs-t','input',e=>set({t:+e.target.value})); on('#obs-f','change',e=>set({fuente:e.target.value})); on('#obs-pos','change',e=>set({pos:e.target.value}));
  on('#obs-may','change',e=>set({may:e.target.checked})); on('#obs-res','change',e=>{ set({res:+e.target.value}); obsOpen(); }); on('#obs-bscm','change',e=>{ set({bscm:e.target.checked}); }); on('#obs-bsc','change',e=>{ set({bsc:e.target.checked}); obsOpen(); }); on('#obs-bscn','change',e=>{ set({bscn:e.target.value.trim()||'Biblia'}); obsOpen(); }); on('#obs-pasos','change',e=>{ set({pasos:e.target.checked}); try{ pjRender(); }catch{} }); on('#obs-fr','change',e=>set({franja:e.target.checked})); on('#obs-bb','change',e=>set({biblia:e.target.checked})); on('#obs-ms','change',e=>{ set({mensaje:e.target.checked}); obsOpen(); }); on('#obs-mt','input',e=>set({mt:+e.target.value})); on('#obs-ml','input',e=>{ set({ml:+e.target.value}); const v=$('#obs-mlv'); if(v) v.textContent=e.target.value; });
  redraw(); document.fonts&&document.fonts.load('700 40px "Barlow Semi Condensed"').then(redraw).catch(()=>{}); document.fonts&&document.fonts.ready.then(redraw);
}
async function obsPng(id){
  try{
    obsFontsCss(); const o=obsOpt(); toast('Preparando imágenes…');
    let song=S.songs&&S.songs.get?S.songs.get(id):null; let texts=[];
    try{ const d=await (await fetch('/api/proyector/slides?song='+encodeURIComponent(id))).json(); texts=d.texts||[]; }catch{}
    if(!texts.length&&song) texts=pjSlides(song).map(x=>x.text);
    if(!texts.length) return toast('Esta alabanza no tiene letra.');
    try{ await document.fonts.load(`700 60px "${o.fuente}"`); }catch{}
    if(!window.JSZip){ await new Promise((ok,ko)=>{ const sc=document.createElement('script'); sc.src='/jszip.min.js'; sc.onload=ok; sc.onerror=ko; document.head.appendChild(sc); }); }
    const zip=new JSZip(); const cv=document.createElement('canvas'); cv.width=1920; cv.height=1080;
    let nI=0; for(let i=0;i<texts.length;i++){ const parts=o.pasos?obsChunks(texts[i]):[obsTwo(texts[i])]; for(let k=0;k<parts.length;k++){ obsDraw(cv,parts[k],o,false); const b=await new Promise(r=>cv.toBlob(r,'image/png')); nI++; zip.file(String(i+1).padStart(2,'0')+(parts.length>1?String.fromCharCode(97+k):'')+'.png',b); } }
    const name=((song&&song.title)||'alabanza').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').slice(0,60)||'alabanza';
    const blob=await zip.generateAsync({type:'blob'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name+'-OBS.zip'; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },2000);
    toast(`Listo: ${nI} imágenes PNG.`);
  }catch(e){ console.error(e); toast('No se pudieron crear las imágenes.'); }
}
document.addEventListener('click',ev=>{ const el=ev.target.closest('[data-act]'); if(!el) return; const a=el.dataset.act;
  if(a==='obs-open'){ ev.preventDefault(); obsOpen(); }
  else if(a==='obs-bg'){ (async()=>{ try{ if(!PJS||!PJS.font) PJS=await (await fetch('/api/proyector/estilo')).json(); }catch{} styleSet({obsBg:el.dataset.k},true); obsOpen(); })(); }
  else if(a==='obs-bcopy'){ const u=$('#obs-burl'); if(!u) return; u.select(); (navigator.clipboard?navigator.clipboard.writeText(u.value):Promise.reject()).then(()=>toast('Dirección copiada. Pégala en el Navegador de la escena Biblia.')).catch(()=>{ try{ document.execCommand('copy'); toast('Dirección copiada.'); }catch{} }); }
  else if(a==='obs-copy'){ const u=$('#obs-url'); if(!u) return; u.select(); (navigator.clipboard?navigator.clipboard.writeText(u.value):Promise.reject()).then(()=>toast('Dirección copiada. Pégala en OBS.')).catch(()=>{ try{ document.execCommand('copy'); toast('Dirección copiada.'); }catch{} }); }
  else if(a==='obs-png'){ ev.preventDefault(); obsPng(el.dataset.id); }
});


/* ===== Editar desde la consola: clic derecho en una estrofa (o F2 / Mayús+F2) ===== */
function pjShownSong(){ return pjWide()&&typeof pjCenter==='function'?pjCenter():pjSong(); }
function pjBodyField(song){ return (song&&song.body&&song.body.trim())?'body':'bodyPro'; }
/* Las mismas estrofas que pjSlides, pero recordando de qué líneas de la letra salió cada una */
function pjSlideLines(song){
  const body=song[pjBodyField(song)]||''; const P=parseSong(body); const out=[]; let block=[];
  const flush=()=>{ if(!block.length) return; const n=Math.ceil(block.length/4), size=Math.ceil(block.length/n);
    for(let i=0;i<block.length;i+=size){ const part=block.slice(i,i+size); out.push({from:part[0],to:part[part.length-1]}); } block=[]; };
  P.forEach((L,i)=>{ if(L.type==='sec'||L.type==='gap'){ flush(); return; } if(L.chordOnly) return; if(L.lyric.replace(/\s+/g,' ').trim()) block.push(i); });
  flush(); return out;
}
function pjEditIdx(){ const s=pjShownSong(); const r=PJ.remote||{}; return s&&r.songId===s.id?r.idx||0:0; }
function pjEditOpen(mode,i,sid){
  if(!S.canWrite){ toast('Ingresa con tu usuario para editar.'); return; }
  const s=sid?S.songs.get(sid):pjShownSong(); if(sid) i=null; if(!s){ toast('Abre una alabanza primero.'); return; }
  const f=pjBodyField(s), L=String(s[f]||'').split('\n'); const idx=i!=null?i:pjEditIdx(); const map=pjSlideLines(s);
  let from=0,to=L.length-1, title='Editar toda la canción';
  if(mode==='one'){ const m=map[idx]; if(!m){ mode='all'; } else { from=m.from; to=m.to; title=`Editar estrofa ${idx+1}`; } }
  PJ.edit={id:s.id,f,from,to,mode,idx};
  const txt=L.slice(from,to+1).join('\n');
  $('#modal-root').innerHTML=`<div class="scrim" data-act="close-modal"><form class="modal" id="pje-form" role="dialog" aria-label="${esc(title)}" data-stop style="width:min(${mode==='all'?760:620}px,100%)">
    <header><h3>✏ ${esc(title)} · ${esc(s.title)}</h3><button type="button" class="btn ghost" data-act="close-modal" aria-label="Cerrar">${ICON.x}</button></header>
    <div class="body" style="display:flex;flex-direction:column;gap:10px;max-height:calc(100vh - 150px);overflow:auto">
      ${mode==='all'?`<label class="f">Título<input id="pje-title" class="input" value="${esc(s.title||'')}"></label>`:''}
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
        <span class="pill" style="font-weight:700">✎ Solo letra</span>
        <span style="flex:1"></span>
        <button type="button" class="btn sm" data-orto="review">🔍 Revisar ortografía</button><button type="button" class="btn sm" data-orto="ia" title="Una inteligencia artificial lee toda la letra y sugiere correcciones de ortografía">✨ Revisar con IA</button>
        <button type="button" class="btn sm orto-auto" data-orto="auto" aria-pressed="${!window.Orto||Orto.autoOn()}" title="Corrige tildes al terminar cada palabra: cantaré, Él, está, Jesús…">⚡ Corrección automática: <b>${!window.Orto||Orto.autoOn()?'Sí':'No'}</b></button>
      </div>
      <div id="pje-orto-box" class="orto-box" style="flex:none" hidden></div>
      <textarea id="pje-txt" spellcheck="true" lang="es" hidden style="width:100%;min-height:${mode==='all'?'40vh':'190px'};flex:none;font:15px/1.5 var(--f-mono,monospace);padding:10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:inherit;resize:vertical">${esc(txt)}</textarea>
      <textarea id="pje-plain" spellcheck="true" lang="es" autocorrect="on" autocapitalize="sentences" style="width:100%;min-height:${mode==='all'?'40vh':'190px'};flex:none;font:17px/1.6 var(--f-ui,system-ui);padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:inherit;resize:vertical"></textarea>
      <small style="color:var(--muted)"><span data-pje-hint="acordes">Los acordes van entre corchetes, por ejemplo <code>[G]Dale la gloria</code>.</span><span data-pje-hint="letra" hidden>Aquí ves solo la letra: corrige lo que haga falta y <b>los acordes no se pierden</b> (se mantienen guardados en su lugar).</span> ${mode==='all'?'Deja una línea en blanco entre estrofas; <code># Coro</code> pone un título de sección.':'Una línea en blanco la divide en dos estrofas.'} · <b>Ctrl+Enter</b> guarda.</small>
      <div class="actions" style="justify-content:space-between"><span>${mode==='one'?`<button type="button" class="btn ghost" data-act="pje-all">Editar toda la canción</button>`:''}</span><span style="display:flex;gap:8px"><button type="button" class="btn" data-act="close-modal">Cancelar</button><button class="btn pri" type="submit">Guardar</button></span></div>
    </div></form></div>`;
  const ta=$('#pje-txt'), pl=$('#pje-plain');
  const ctrlEnter=e=>{ if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); $('#pje-form').requestSubmit(); } };
  if(ta&&pl){ ta.addEventListener('keydown',ctrlEnter); pl.addEventListener('keydown',ctrlEnter);
    pl.value=window.lyricSplit?lyricSplit(ta.value).plain:ta.value;
    /* Solo letra: lo que cambias aquí pasa a la versión con acordes sin perder ningún acorde */
    pl.addEventListener('input',()=>{ if(!window.lyricMerge) return; ta.value=lyricMerge(lyricSplit(ta.value),pl.value); });
    const setMode=m=>{ PJ.emode=m; const L=m==='letra'; if(L&&window.lyricSplit) pl.value=lyricSplit(ta.value).plain; ta.hidden=L; pl.hidden=!L;
      document.querySelectorAll('[data-pje-mode]').forEach(b=>b.classList.toggle('pri',b.dataset.pjeMode===m));
      document.querySelectorAll('[data-pje-hint]').forEach(h=>h.hidden=h.dataset.pjeHint!==m);
      const box=$('#pje-orto-box'); if(box){ box.hidden=true; box.innerHTML=''; } const f=L?pl:ta; f.focus(); f.setSelectionRange(f.value.length,f.value.length); };
    document.querySelectorAll('[data-pje-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.pjeMode)));
    setMode('letra'); }
  $('#pje-form').addEventListener('submit',async e=>{ e.preventDefault(); await pjEditSave(); });
}
async function pjEditSave(){
  const E=PJ.edit; if(!E) return; const s=S.songs.get(E.id); if(!s) return;
  const L=String(s[E.f]||'').split('\n'); const nv=$('#pje-txt').value.replace(/\r/g,'').replace(/\s+$/,'');
  const body=E.mode==='all'?nv:[...L.slice(0,E.from),...nv.split('\n'),...L.slice(E.to+1)].join('\n');
  const d=JSON.parse(JSON.stringify(s)); d[E.f]=body; if(E.mode==='all'){ const t=$('#pje-title'); if(t&&t.value.trim()) d.title=t.value.trim(); }
  const ok=await writeDoc('songs',d); if(!ok) return;
  closeModal(); PJ.edit=null; PJ.ctxI=null; toast('Guardado.');
  const r=PJ.remote||{}; if(r.mode==='text'&&r.songId===s.id&&pjSong()&&pjSong().id===s.id){ const n=pjSlides(S.songs.get(s.id)).length; pjShow(Math.min(r.idx||0,Math.max(0,n-1)),r.sub||0); }
  pjRender();
}
/* Menú del clic derecho */
function pjCtxClose(){ const m=document.getElementById('pj-ctx'); if(m) m.remove(); }
document.addEventListener('contextmenu',()=>{ pjCtxClose(); if(typeof pjMxClose==='function') pjMxClose(); },true);
/* Clic derecho en una alabanza de la lista de la izquierda o de la Lista de hoy: proyectar, editar la letra o agregar */
document.addEventListener('contextmenu',e=>{
  if(!PJ.open||!S.canWrite) return; const t=e.target.closest&&e.target.closest('#proj-root .pjw-lib [data-id], #proj-root .pj-side [data-act="pj-song"]'); if(!t) return;
  const id=t.dataset.id||PJ.songIds[+t.dataset.i]; const so=S.songs.get(id); if(!so) return;
  e.preventDefault(); PJ.ctxSid=id; const inList=PJ.songIds.includes(id);
  const m=document.createElement('div'); m.id='pj-ctx'; m.setAttribute('role','menu');
  m.innerHTML=`<div style="padding:6px 10px 4px;font-size:12px;color:var(--muted);max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(so.title)}</div><button data-act="pjs-show">📺 Proyectar</button><button data-act="pjs-edit">✏ Editar letra</button>${inList?'':'<button data-act="pjs-add">＋ Agregar a la Lista de hoy</button>'}`;
  m.style.cssText=`position:fixed;z-index:9999;left:${Math.min(e.clientX,innerWidth-270)}px;top:${Math.min(e.clientY,innerHeight-170)}px;display:grid;min-width:230px;padding:5px;border-radius:10px;border:1px solid var(--line);background:var(--surface);box-shadow:0 12px 32px rgba(0,0,0,.35)`;
  document.body.appendChild(m);
});
document.addEventListener('click',e=>{ const b=e.target.closest('#pj-ctx [data-act^="pjs-"]'); if(!b) return; e.stopPropagation(); const a=b.dataset.act, id=PJ.ctxSid; pjCtxClose(); if(!S.songs.has(id)) return;
  if(a==='pjs-show'){ pjAdd(id,true); PJ.q=''; pjRender(true); }
  else if(a==='pjs-edit') pjEditOpen('all',null,id);
  else if(a==='pjs-add'){ pjInsert(id,PJ.songIds.length); toast('Agregada: '+(S.songs.get(id)?.title||'')); }
},true);
document.addEventListener('contextmenu',e=>{
  if(!PJ.open) return; const sl=e.target.closest('#pj-body [data-i]'); if(!sl||PJ.tab==='msg'||sl.matches('[data-act="pjm-p"],.pjm-edit')) return;
  e.preventDefault(); pjCtxClose(); PJ.ctxI=+sl.dataset.i;
  const m=document.createElement('div'); m.id='pj-ctx'; m.setAttribute('role','menu');
  m.innerHTML=`<button data-act="pjx-show">📺 Proyectar esta estrofa</button><button data-act="pjx-one">✏ Editar esta estrofa <kbd>F2</kbd></button><button data-act="pjx-all">✏ Editar toda la canción <kbd>Mayús+F2</kbd></button>`;
  m.style.cssText=`position:fixed;z-index:9999;left:${Math.min(e.clientX,innerWidth-250)}px;top:${Math.min(e.clientY,innerHeight-140)}px;display:grid;min-width:230px;padding:5px;border-radius:10px;border:1px solid var(--line);background:var(--surface);box-shadow:0 12px 32px rgba(0,0,0,.35)`;
  document.body.appendChild(m);
});
document.addEventListener('click',e=>{ const b=e.target.closest('#pj-ctx [data-act]'); if(!b){ if(!e.target.closest('#pj-ctx')) pjCtxClose(); return; }
  const a=b.dataset.act, i=PJ.ctxI; pjCtxClose();
  if(a==='pjx-show'){ const s=pjShownSong(); if(s&&pjSong()&&s.id===pjSong().id) pjShow(i); else { const el=document.querySelector(`#pj-body [data-i="${i}"]`); if(el) el.click(); } }
  else if(a==='pjx-one') pjEditOpen('one',i); else if(a==='pjx-all') pjEditOpen('all',i);
},true);
document.addEventListener('keydown',e=>{ if(e.key==='Escape') pjCtxClose(); });
document.addEventListener('click',e=>{ if(e.target.closest('[data-act="pje-all"]')){ e.preventDefault(); const E=PJ.edit; pjEditOpen('all',E?E.idx:0); } });
(()=>{ const st=document.createElement('style'); st.textContent=`#pj-ctx button{display:flex;justify-content:space-between;gap:14px;align-items:center;text-align:left;border:0;background:transparent;color:inherit;font:inherit;font-size:14px;padding:8px 10px;border-radius:7px;cursor:pointer}#pj-ctx button:hover{background:var(--accent-soft);color:var(--accent)}#pj-ctx kbd{font:11px var(--f-mono,monospace);color:var(--muted);border:1px solid var(--line);border-radius:4px;padding:0 4px}`; document.head.appendChild(st); })();

/* OBS: subir una foto propia como fondo de la escena Biblia/Mensaje, y oscurecerla */
document.addEventListener('change',async ev=>{ const t=ev.target; if(!t||t.id!=='obs-bgup'||!t.files||!t.files[0]) return; const f=t.files[0];
  if(!S.token){ toast('Ingresa con tu usuario para subir fotos.'); return; }
  if(f.size>15e6){ toast('La foto es muy pesada (máximo 15 MB).'); return; }
  toast('Subiendo foto…');
  try{ const r=await fetch('/api/fondos',{method:'POST',headers:{Authorization:'Bearer '+S.token,'Content-Type':'application/octet-stream'},body:f}); const d=await r.json(); if(!r.ok) throw 0;
    PJF=[{url:d.url},...(PJF||[])]; if(!PJS||!PJS.font) PJS=await (await fetch('/api/proyector/estilo')).json(); styleSet({obsBg:d.url},true); obsOpen(); toast('Listo: la foto ya es el fondo en OBS.'); }
  catch{ toast('No se pudo subir esa imagen. Usa JPG o PNG.'); } });
document.addEventListener('input',ev=>{ const t=ev.target; if(!t||t.id!=='obs-bgdim') return; const v=+t.value; const lab=document.getElementById('obs-bgdimv'); if(lab) lab.textContent=Math.round(v*100)+'%';
  clearTimeout(window.__obsDimT); window.__obsDimT=setTimeout(()=>{ if(PJS) styleSet({obsDim:v},true); },150); });

/* Medios también desde la Biblia (y desde cualquier pantalla): ventana con la biblioteca y las diapositivas */
function mdRender(){ const box=document.getElementById('md-body'); if(!box) return; const r=(typeof BB!=='undefined'&&BB.remote)||PJ.remote||{};
  const L=box.querySelector('#pjmd-list'); const st=L?L.scrollTop:0; const G=box.querySelector('#pj-body'); const gs=G?G.scrollTop:0;
  const on=r.mode==='text'&&r.media; box.innerHTML=`<div class="md-cols"><section class="md-lib">${pjMediaLib()}</section>${pjMediaCenter(r)}</div>
    <div class="md-bar"><span class="md-now">${on?`En pantalla: <b>${esc(r.media.title||'')}</b> · ${r.media.n} de ${r.media.total}`:'Elige una diapositiva para proyectarla'}</span>
      <button class="btn" data-act="md-step" data-d="-1" ${mdCan(r,-1)?'':'disabled'}>◀ Anterior</button><button class="btn pri" data-act="md-step" data-d="1" ${mdCan(r,1)?'':'disabled'}>Siguiente ▶</button>
      <button class="btn" data-act="md-mode" data-m="black" aria-pressed="${r.mode==='black'}">Negro</button><button class="btn" data-act="md-mode" data-m="logo" aria-pressed="${r.mode==='logo'}">Logo</button></div>`;
  const L2=box.querySelector('#pjmd-list'); if(L2) L2.scrollTop=st; const G2=box.querySelector('#pj-body'); if(G2) G2.scrollTop=gs; }
function mdOpen(){ if(!S.canWrite){ toast('Ingresa con tu usuario para proyectar.'); return; }
  $('#modal-root').innerHTML=`<div class="scrim" data-act="close-modal"><div class="modal md-modal" role="dialog" aria-label="Medios" data-stop><header><h3>🖼 Medios · PowerPoint, PDF e imágenes</h3><button class="btn ghost" data-act="close-modal" aria-label="Cerrar">${ICON.x}</button></header><div class="body" id="md-body"></div></div></div>`;
  if(!PJ.mlist) pjMediaLoad().then(mdRender); else { mdRender(); pjMediaPoll(); }
  if(!PJ.mid&&PJ.mlist&&PJ.mlist[0]) PJ.mid=PJ.mlist[0].id; mdRender(); }
async function mdNav(d){ await mdStep(d); }
{ const _pr=pjRender; pjRender=function(){ const out=_pr.apply(this,arguments); mdRender(); return out; }; }
document.addEventListener('click',e=>{ const el=e.target.closest('[data-act]'); if(!el) return; const a=el.dataset.act;
  if(a==='md-open'){ e.preventDefault(); mdOpen(); }
  else if(a==='md-step'){ mdNav(+el.dataset.d); }
  else if(a==='md-mode'){ (async()=>{ const r=(typeof BB!=='undefined'&&BB.remote)||PJ.remote||{}; const m=r.mode===el.dataset.m?'text':el.dataset.m; await pjSend({...r,mode:m}); if(typeof BB!=='undefined'){ BB.remote=PJ.remote; if(V.view==='bible') render(); } mdRender(); })(); } });
document.addEventListener('keydown',e=>{ if(!document.getElementById('md-body')) return; if(e.target.closest&&e.target.closest('input,textarea')) return;
  if(e.key==='ArrowRight'||e.key==='PageDown'){ e.preventDefault(); e.stopImmediatePropagation(); mdNav(1); } else if(e.key==='ArrowLeft'||e.key==='PageUp'){ e.preventDefault(); e.stopImmediatePropagation(); mdNav(-1); } },true);
