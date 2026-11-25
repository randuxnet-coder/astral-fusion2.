(()=>{"use strict";if(window.AstralToolMode)return;const t="astral.3d.draft.02cl.v1",e="astral.k055g.before-tool-edit.v1",n="astral.k04h.open3d.once",o="astral.k055g.keep-mode.once",i="astral.k055g.last-mode",a=["select","draw","explode","joints"],r="en"===document.documentElement.lang,s=(t,e)=>r?e:t;let d="select",l=!1,p=null,c=null,u=null,m=null,g=null,b=null,f=null,h=null,x=null,k=null,v=null,y=null,w=null,E=null;function j(){try{const e=JSON.parse(localStorage.getItem(t)||"null");return 1===e?.version&&Array.isArray(e.strokes)?e:null}catch(t){return null}}function M(t){return Array.isArray(t?.points)&&t.points.length>0&&t.points.every(t=>Array.isArray(t)&&3===t.length&&t.every(Number.isFinite))}function A(t){return[0,1,2].map(e=>t.reduce((t,n)=>t+n[e],0)/t.length)}function S(t,e){return Math.hypot(...t.map((t,n)=>t-e[n]))}function C(t,e="*"){return(t?.strokes||[]).map((t,e)=>({s:t,i:e})).filter(({s:t})=>M(t)&&("*"===e||t._n3===e))}function I(t){return t.map(t=>t.slice())}function K(t,e,n){const o=C(t,e),i=Math.max(0,Math.min(100,Number(n)||0));if(o.length<2)return{ok:!1,reason:"parts",count:o.length};const a=o.map(({s:t})=>{if(t._k055gExplode?.base?.length===t.points.length)return I(t._k055gExplode.base);const e=t.towerExplosion?.offset;return Array.isArray(e)&&3===e.length&&e.every(Number.isFinite)?t.points.map(t=>t.map((t,n)=>+(t-e[n]).toFixed(7))):I(t.points)}),r=a.map(A),s=[0,1,2].map(t=>r.reduce((e,n)=>e+n[t],0)/r.length),d=1.45*Math.max(.04,...r.map(t=>S(t,s)))*i/100;for(let t=0;t<o.length;t++){const{s:n}=o[t],l=a[t],p=r[t].map((t,e)=>t-s[e]);let c=Math.hypot(...p);if(c<1e-6){const e=2.3999632297*t;p[0]=Math.cos(e),p[1]=(t-(o.length-1)/2)/Math.max(1,o.length),p[2]=Math.sin(e),c=Math.hypot(...p)}const u=p.map(t=>d*t/c);n.points=l.map(t=>t.map((t,e)=>+(t+u[e]).toFixed(7))),n._k055gExplode={version:1,base:I(l),amount:i,group:e},n.towerExplosion&&(n.towerExplosion.percent=i,n.towerExplosion.offset=u.slice())}return{ok:!0,count:o.length,amount:i}}function L(t,e,n,o,i,a="nearest"){const r=t?.strokes?.[e];if(!M(r)||1===r.catRig||!["0","1","2"].includes(String(o))||!Number.isFinite(Number(i)))return!1;const s=r._k055gJoint?.base?.length===r.points.length?r._k055gJoint.base:I(r.points),d=function(t,e,n,o,i="nearest"){const a=A(o),r=t[n],s=n>=0&&n!==e&&M(r)?r.points:o;return"A"===i?s[0].slice():"B"===i?s[s.length-1].slice():"K"===i?s[Math.floor((s.length-1)/2)].slice():s.reduce((t,e)=>S(e,a)<S(t,a)?e:t,s[0]).slice()}(t.strokes,e,n,s,a),l=Math.max(-160,Math.min(160,Number(i)))*Math.PI/180;return r.points=s.map(t=>function(t,e,n,o){const i=t.map((t,n)=>t-e[n]),a=[0,0,0];a[n]=1;const r=Math.sin(o),s=Math.cos(o),d=[a[1]*i[2]-a[2]*i[1],a[2]*i[0]-a[0]*i[2],a[0]*i[1]-a[1]*i[0]],l=a.reduce((t,e,n)=>t+e*i[n],0);return i.map((t,n)=>+(e[n]+t*s+d[n]*r+a[n]*l*(1-s)).toFixed(7))}(t,d,Number(o),l)),r._k055gJoint={version:1,base:I(s),pivot:d,axis:Number(o),degrees:Number(i),parent:n,anchor:a},!0}function z(a,r){if(!r)return!1;try{const r=localStorage.getItem(t),s=JSON.stringify(a);if(s.length>18e5)throw Error("size");return null!==r&&localStorage.setItem(e,r),localStorage.setItem(t,s),sessionStorage.setItem(n,"1"),sessionStorage.setItem(o,"1"),sessionStorage.setItem(i,d),location.reload(),!0}catch(t){return alert(s("Tallennus epäonnistui. Aiempi työ säilyy.","Could not save. Your previous work is unchanged.")),!1}}function N(){const a=localStorage.getItem(e);if(a&&confirm(s("Palautetaanko työkalua edeltävä tilanne?","Restore the version before the last tool edit?")))try{const r=localStorage.getItem(t);localStorage.setItem(t,a),null!==r&&localStorage.setItem(e,r),sessionStorage.setItem(n,"1"),sessionStorage.setItem(o,"1"),sessionStorage.setItem(i,d),location.reload()}catch(t){alert(s("Palautus epäonnistui.","Could not restore."))}}function O(){return document.getElementById("cz-turn")}function T(){const t=O();if(t&&"draw"!==d!=("true"===t.getAttribute("aria-pressed"))){l=!0;try{t.click()}finally{l=!1}}}function B(){const t=document.getElementById("cat-joint-tools");if(!t||t.hidden)return;const e=t.querySelector("button");if(!e)return;const n="true"===e.getAttribute("aria-expanded");"joints"===d!==n&&e.click()}function P(t){if(!a.includes(t))return!1;if(d=t,T(),B(),p)for(const t of p.querySelectorAll("[data-tool]"))t.setAttribute("aria-pressed",String(t.dataset.tool===d));return c&&(c.textContent=s("Tila: ","Mode: ")+{select:s("Valitse · kamera","Select · camera"),draw:s("Piirrä viiva","Draw a line"),explode:s("Räjäytys","Exploded view"),joints:s("Nivelet","Joints")}[d]),u&&(u.hidden=!["explode","joints"].includes(d),R()),!0}function q(t,e,n){const o=document.createElement(t);return void 0!==e&&(o.textContent=e),n&&(o.style.cssText=n),o}function F(t){const e=document.createElement("select");return e.id=t,e.style.cssText="max-width:100%;min-width:100px;min-height:38px;border-radius:7px;background:#1f3850;color:#fff7df;border:1px solid #c7aa7e",e}function V(t,e,n){const o=n??t.value;t.replaceChildren();for(const[n,o]of e){const e=document.createElement("option");e.value=String(n),e.textContent=o,t.add(e)}[...t.options].some(t=>t.value===String(o))&&(t.value=String(o))}function R(){if(!u||u.hidden)return;w&&(w.hidden="explode"!==d),E&&(E.hidden="joints"!==d);const t=j(),e=t?.strokes||[];if("explode"===d){const e=function(t){return["*",...new Set((t?.strokes||[]).map(t=>t._n3).filter(t=>"string"==typeof t&&t))]}(t);V(m,e.map(t=>[t,"*"===t?s("Koko työ","Whole scene"):t]),m.value);const n=C(t,m.value||"*").length;u.querySelector("#k055g-hint").textContent=s("Osia: ","Parts: ")+n+" · "+s("lasipinnat ja XYZ säilyvät","glass skins and XYZ remain")}else if("joints"===d){const t=window.AstralK04O,n=!!t?.state?.().active,o=e.some(t=>1===t.catRig),i=n?Object.keys(t.exportXYZ()?.pose?.joints||{}):e.map((t,e)=>String(e)),a=n?i.map(t=>[t,t]):e.flatMap((t,e)=>1===t.catRig?[]:[[e,e+1+". "+(t.name||t.sourceId||s("Kohde","Object"))]]);E.hidden=!n&&o&&!a.length,V(g,a,g.value),b.hidden=n,h.hidden=n,f.hidden=n,n||V(b,[[-1,s("Oman kohteen alku (A)","Own start (A)")],...a.map(([t,e])=>[t,e])],b.value),u.querySelector("#k055g-hint").textContent=n?s("Sätkyukon oma nivelmoottori","Native puppet joint engine"):o&&!a.length?s("Kissan nivelet: tartu suoraan tassuun, korvaan tai päähän.","Cat joints: drag a paw, ear or head on the 3D canvas."):s("Kohde ja kiinnitys valitaan. 3D-kierto säilyttää XYZ-geometrian.","Select part and pivot. Rotation preserves XYZ geometry.")}}function Y(){const t=document.getElementById("cz-dock"),e=O();if(!t||!e)return!1;if(document.getElementById("k055g-tools"))return!0;const n=q("style");n.textContent="#k055g-tools{display:flex;gap:5px;align-items:center;flex-wrap:wrap;padding:5px;background:#0d2638f5;border:1px solid #ad936c;border-radius:9px;box-sizing:border-box;width:100%;max-width:100%;margin-bottom:3px}#k055g-tools button{height:38px;min-width:64px;padding:5px 8px;border-radius:8px;border:1px solid #ae9a78;background:#233e56;color:#fff1cc;font:13px system-ui}#k055g-tools button[aria-pressed=true]{background:#74603a;border-color:#f7dd90}#k055g-tools[hidden],#k055g-panel[hidden]{display:none!important}#k055g-panel{max-height:32dvh;overflow:auto;padding:7px;box-sizing:border-box;background:#112c40;color:#fff1cc;border:1px solid #bba16c;border-radius:9px;width:100%;font:13px system-ui}#k055g-panel button{min-height:38px;background:#28485d;color:#fff1cc;border:1px solid #b7a07a;border-radius:7px;margin:4px}#k055g-panel input{accent-color:#bba16c}#k055g-panel label{display:inline-flex;flex-wrap:wrap;align-items:center;gap:5px;margin:3px}",document.head.append(n),p=q("div"),p.id="k055g-tools",p.setAttribute("role","toolbar");for(const[t,e,n]of[["select","Valitse","Select"],["draw","Piirrä","Draw"],["explode","Räjäytys","Explode"],["joints","Nivelet","Joints"]]){const o=q("button",s(e,n));o.type="button",o.dataset.tool=t,o.onclick=()=>P(t),p.append(o)}c=q("span","","font:12px system-ui;color:#cde8ff;flex:1 0 100%"),c.setAttribute("role","status"),p.append(c),u=q("div"),u.id="k055g-panel",u.hidden=!0;const r=q("p","");r.id="k055g-hint",r.style.cssText="margin:3px 0 5px",u.append(r),m=F("k055g-group");const M=q("div");M.id="k055g-explode",w=M,M.append(q("label",s("Ryhmät","Groups")),m),v=document.createElement("input"),v.type="range",v.min="0",v.max="100",v.step="5",v.value="65",v.setAttribute("aria-label",s("Räjäytyksen erotus","Exploded view separation")),y=q("output","65 %"),v.oninput=()=>y.textContent=v.value+" %";const A=q("label",s("Erotus","Separation"));A.append(v,y),M.append(A);const S=q("button",s("Avaa osat","Separate parts"));S.onclick=()=>{const t=j();K(t,m.value||"*",v.value).ok?z(t,!0):alert(s("Tarvitaan vähintään kaksi XYZ-osaa.","At least two XYZ parts are needed."))},M.append(S),u.append(M);const C=q("div");C.id="k055g-joints",E=C,g=F("k055g-part"),b=F("k055g-parent"),h=F("k055g-axis"),f=F("k055g-anchor"),V(h,[["0","X"],["1","Y"],["2","Z"]],"2"),V(f,[["nearest",s("Lähin kiinnityspiste","Nearest anchor")],["A",s("Alku A","Start A")],["K",s("Keskikohta K","Midpoint K")],["B",s("Loppu B","End B")]],"nearest");const I=q("label",s("Liikutettava osa","Moving part"));I.append(g);const Y=q("label",s("Kiinnitysosa","Parent / pivot"));Y.append(b);const X=q("label",s("Akseli","Axis"));X.append(h);const Z=q("label",s("Kiinnityspiste","Anchor point"));Z.append(f),C.append(I,Y,Z,X),x=document.createElement("input"),x.id="k055g-angle",x.type="range",x.min="-90",x.max="90",x.step="5",x.value="0",k=q("output","0°"),x.oninput=()=>k.textContent=x.value+"°";const D=q("label",s("Kulma","Angle"));D.append(x,k),C.append(D);const J=q("button",s("Kierrä niveltä","Rotate joint"));J.onclick=()=>{const t=window.AstralK04O;if(t?.state?.().active){const e=g.value,n=Number(x.value)*Math.PI/180,o=t.exportXYZ()?.pose?.joints?.[e]?.angle||0;return void(t.nudgePart(e,n-o,0)?k.textContent=x.value+"°":alert(s("Nivelen säätö ei onnistunut.","Could not adjust joint.")))}const e=j();L(e,Number(g.value),Number(b.value),h.value,x.value,f.value)?z(e,!0):alert(s("Valitse kelvollinen XYZ-osa.","Select a valid XYZ part."))},C.append(J);const _=q("button",s("Palauta edellinen muokkaus","Restore previous edit"));function H(){const t="astral-3d-active"===document.body.id;p.hidden=!t,u.hidden=!t||!["explode","joints"].includes(d)}_.onclick=N,u.append(C,_),t.insertBefore(u,t.firstChild),t.insertBefore(p,u),new MutationObserver(function(){H(),"astral-3d-active"===document.body.id&&(T(),B())}).observe(document.body,{attributes:!0,attributeFilter:["id"]});const $=new MutationObserver(()=>{"astral-3d-active"===document.body.id&&B()}),G=document.getElementById("cat-joint-tools");if(G)$.observe(G,{attributes:!0,attributeFilter:["hidden"]});else{const t=document.getElementById("board-wrap");if(t){const e=new MutationObserver(()=>{const t=document.getElementById("cat-joint-tools");t&&(e.disconnect(),$.observe(t,{attributes:!0,attributeFilter:["hidden"]}),B())});e.observe(t,{childList:!0})}}e.addEventListener("click",()=>{if(l)return;const t="true"!==e.getAttribute("aria-pressed");"draw"===d!==t&&P(t?"draw":"select")},!1);const Q="1"===sessionStorage.getItem(o)?sessionStorage.getItem(i):null;return sessionStorage.removeItem(o),P(a.includes(Q)?Q:"select"),H(),g.onchange=()=>{x.value="0",k.textContent="0°";const t=window.AstralK04O;if(t?.state?.().active){t.selectPart(g.value);const e=t.exportXYZ()?.pose?.joints?.[g.value]?.angle||0;x.value=String(Math.round(180*e/Math.PI)),k.textContent=x.value+"°"}},window.AstralToolMode=Object.freeze({getMode:()=>d,setMode:P,explodeDraft:K,jointDraft:L,getDraft:j,restore:N,refresh:R}),!0}if(!Y()){const t=new MutationObserver(()=>{Y()&&t.disconnect()});t.observe(document.documentElement,{childList:!0,subtree:!0})}})(),(()=>{"use strict";if(window.AstralK055J)return;const t=t=>document.getElementById(t),e="en"===document.documentElement.lang,n=(t,n)=>e?n:t,o="astral.k055j.recent",i=[["line","Viiva","Line","#cz-line"],["free","Vapaa","Free","#cz-free"],["magnet","Magneetti","Magnet","#astral-02cy-magnet"],["skin","Nahka","Skin",null],["undo","Kumoa","Undo","#cz-undo"],["erase","Pyyhekumi","Eraser","#b5-3d-erase"]],a=t=>i.find(e=>e[0]===t);let r,s,d,l,p,c,u,m="line",g=!1;try{let t=localStorage.getItem(o);a(t)&&"undo"!==t&&(m=t)}catch(t){}const b=t=>{const e=document.createElement("button");return e.type="button",e.textContent=t,e},f=()=>!l.hidden&&"true"===p.getAttribute("aria-expanded");function h(t){if(a(t)&&"undo"!==t){m=t,x();try{localStorage.setItem(o,t)}catch(t){}}}function x(){const t=a(m)||a("line");d&&(d.textContent=n("Viimeisin: ","Recent: ")+n(t[1],t[2]))}function k(t){const e=a(t);if(!e)return!1;const n="skin"===t?[...document.querySelectorAll("button")].find(t=>!r.contains(t)&&!t.disabled&&/^(Nahka|Skin)$/i.test((t.textContent||"").trim())):document.querySelector(e[3]);return!(!n||n.disabled||(n.click(),h(t),0))}function v(){if(!g)return;const t=f(),e="astral-3d-active"===document.body.id&&"draw"===window.AstralToolMode?.getMode?.()&&!t;r.hidden=!e,p.textContent=t?n("✕ Sulje työkalut","✕ Close tools"):u,p.setAttribute("aria-label",t?n("Sulje työkalut","Close tools"):n("Avaa työkalut","Open tools")),["explode","joints"].includes(window.AstralToolMode?.getMode?.())||(c.hidden=!0)}function y(){if(g)return!0;const e=t("board-wrap"),o=t("k055g-tools"),a=t("cz-dock");if(l=t("b5-dock-content"),p=t("b5-dock-toggle"),c=t("k055g-panel"),!(e&&o&&a&&l&&p&&c&&window.AstralToolMode))return!1;const y=document.createElement("style");y.id="k055j-style",y.textContent=["#k055j-bar[hidden],#k055j-bar .k055j-strip[hidden],#k055g-panel[hidden]{display:none!important}","#k055j-bar{position:absolute!important;bottom:7px!important;left:7px!important;right:7px!important;z-index:62!important;display:flex!important;align-items:center!important;gap:5px!important;min-height:45px!important;max-height:55px!important;padding:4px!important;box-sizing:border-box!important;background:rgba(15,35,53,.70)!important;border:1px solid #e4c995!important;border-radius:10px!important;pointer-events:auto!important}","#k055j-bar .k055j-strip{display:flex!important;flex:1 1 auto!important;min-width:0!important;gap:4px!important;overflow-x:auto!important;overflow-y:hidden!important;scrollbar-width:none!important;touch-action:pan-x!important}","#k055j-bar button{flex:0 0 auto!important;min-height:39px!important;min-width:55px!important;padding:5px 8px!important;margin:0!important;border:1px solid #dec58f!important;border-radius:8px!important;background:rgba(40,66,89,.90)!important;color:#fff6de!important;font:600 12px system-ui!important;white-space:nowrap!important;touch-action:manipulation!important}","#k055j-bar .k055j-last{background:rgba(119,91,49,.94)!important}","#k055j-bar .k055j-min{min-width:35px!important;width:35px!important;font-size:18px!important;padding:0!important}","#b5-dock-toggle{background:#345572!important;color:#fff8e2!important;border:2px solid #d8bc88!important;font-weight:750!important}","#k055g-panel{max-height:min(24dvh,215px)!important;overflow-y:auto!important;background:#172f46!important;border:1px solid #d8bc88!important;box-sizing:border-box!important}","#k055j-detail-head{position:sticky!important;top:0!important;z-index:12!important;display:flex!important;justify-content:space-between!important;align-items:center!important;gap:5px!important;background:#25455c!important;color:#fff6db!important;padding:4px 5px!important;border-radius:7px!important;font:600 12px system-ui!important}","#k055j-detail-close{min-height:35px!important;padding:5px 8px!important;border:1px solid #e2c38a!important;border-radius:7px!important;background:#594a3d!important;color:#fff5df!important;font:700 12px system-ui!important}"].join("\n"),document.head.append(y),r=document.createElement("div"),r.id="k055j-bar",r.hidden=!0,r.setAttribute("role","toolbar"),r.setAttribute("aria-label",n("Piirron pikatyökalut","Quick drawing tools"));for(const t of["pointerdown","pointermove","pointerup"])r.addEventListener(t,t=>t.stopPropagation());s=document.createElement("div"),s.className="k055j-strip",d=b(""),d.className="k055j-last",d.dataset.quick="last",d.onclick=()=>k(m),s.append(d);for(const[t,e,o]of i){const i=b(n(e,o));i.dataset.quick=t,i.onclick=()=>k(t),s.append(i)}const w=b("−");w.className="k055j-min",w.setAttribute("aria-label",n("Pienennä pikarivi","Collapse quickbar")),w.onclick=()=>{s.hidden=!s.hidden,w.textContent=s.hidden?"＋":"−"},r.append(s,w),e.append(r),x();const E=document.createElement("div");E.id="k055j-detail-head";const j=document.createElement("span");j.textContent=n("Työkalun asetukset","Tool settings");const M=b(n("✕ Sulje asetukset","✕ Close settings"));return M.id="k055j-detail-close",M.onclick=()=>{c.hidden=!0},E.append(j,M),c.insertBefore(E,c.firstChild),u=p.textContent,p.addEventListener("pointerdown",()=>{r.hidden=!0},!0),p.addEventListener("click",()=>queueMicrotask(v)),o.addEventListener("click",()=>queueMicrotask(v)),t("cz-turn")?.addEventListener("click",()=>queueMicrotask(v)),new MutationObserver(v).observe(document.body,{attributes:!0,attributeFilter:["id"]}),document.addEventListener("click",t=>{const e=t.target?.closest?.("button");if(!e||r.contains(e))return;const n=i.find(t=>t[3]&&e.matches(t[3]));n?h(n[0]):/^(Nahka|Skin)$/i.test((e.textContent||"").trim())&&h("skin")}),g=!0,v(),window.AstralK055J=Object.freeze({version:"K055J",status:()=>({mode:window.AstralToolMode?.getMode(),barVisible:!r.hidden,drawerOpen:f(),detailVisible:!c.hidden,closeCount:document.querySelectorAll("#k055j-detail-close").length}),refresh:v,action:k}),!0}if(!y()){let t=0;const e=()=>{y()||++t>=60||setTimeout(e,250)};"loading"===document.readyState?document.addEventListener("DOMContentLoaded",e,{once:!0}):setTimeout(e,250)}})(),(()=>{"use strict";if(window.AstralK055K)return;let t=!1,e=null,n=null,o=!1;function i(){if(!t||!e||e.hidden)return;if("astral-3d-active"!==document.body.id)return void(e.hidden=!0);const o=window.visualViewport?.height||window.innerHeight,i=window.visualViewport?.offsetTop||0,a=n.getBoundingClientRect().top-i,r=Math.max(10,Math.min(o-70,o-a+7)),s=Math.max(90,Math.min(390,a-18,.47*o));e.style.setProperty("bottom",r.toFixed(0)+"px","important"),e.style.setProperty("max-height",s.toFixed(0)+"px","important")}function a(){o||(o=!0,requestAnimationFrame(()=>{o=!1,i()}))}function r(){if(t)return!0;if(e=document.getElementById("k055g-panel"),n=document.getElementById("k055g-tools"),!e||!n||!window.AstralToolMode)return!1;e.parentElement!==document.body&&document.body.appendChild(e);const o=document.createElement("style");return o.id="k055k-viewport-style",o.textContent=["#k055g-panel:not([hidden]){position:fixed!important;z-index:1001!important;left:max(9px,env(safe-area-inset-left))!important;right:max(9px,env(safe-area-inset-right))!important;top:auto!important;width:auto!important;min-width:0!important;max-width:none!important;overflow-y:auto!important;overflow-x:hidden!important;box-sizing:border-box!important;padding:7px 9px!important;margin:0!important;background:#142d42!important;border:2px solid #debc7e!important;border-radius:12px!important;box-shadow:0 3px 15px #0008!important;overscroll-behavior:contain!important;-webkit-overflow-scrolling:touch;color:#fff7df!important}","#k055g-panel label{max-width:100%!important;box-sizing:border-box!important}","#k055g-panel select{max-width:100%!important}","#k055j-detail-head{position:sticky!important;top:-7px!important;z-index:1002!important}","#k055j-detail-close{min-height:40px!important}"].join("\n"),document.head.append(o),n.addEventListener("click",()=>{queueMicrotask(a)},!1),e.addEventListener("click",()=>{queueMicrotask(a)},!1),window.addEventListener("resize",a,{passive:!0}),window.visualViewport?.addEventListener("resize",a,{passive:!0}),window.visualViewport?.addEventListener("scroll",a,{passive:!0}),document.addEventListener("scroll",a,{capture:!0,passive:!0}),new MutationObserver(()=>{"astral-3d-active"!==document.body.id?e.hidden=!0:a()}).observe(document.body,{attributes:!0,attributeFilter:["id"]}),t=!0,a(),window.AstralK055K=Object.freeze({version:"K055K",layout:i,status:()=>({visible:!e.hidden,parent:e.parentElement?.tagName,bottom:e.style.bottom,maxHeight:e.style.maxHeight})}),!0}if(!r()){let t=0;const e=()=>{r()||++t>45||setTimeout(e,250)};"loading"===document.readyState?document.addEventListener("DOMContentLoaded",e,{once:!0}):setTimeout(e,250)}})(),(()=>{"use strict";if(window.AstralK055L)return;let t=null,e=null,n=null,o=!1,i=!1;const a=()=>"astral-3d-active"===document.body.id;function r(){if(!o)return;if(!a())return t.parentElement!==e&&(n?.parentNode===e?e.insertBefore(t,n):e.appendChild(t)),t.style.removeProperty("bottom"),void window.AstralK055K?.layout?.();t.parentElement!==document.body&&document.body.appendChild(t);const i=window.visualViewport,r=window.innerHeight,s=i?i.offsetTop+i.height:r,d=Math.max(0,r-s),l=Math.max(9,Math.min(.3*r,d+12));t.style.setProperty("bottom",Math.round(l)+"px","important"),window.AstralK055K?.layout?.()}function s(){i||(i=!0,requestAnimationFrame(()=>{i=!1,r()}))}function d(){if(o)return!0;if(t=document.getElementById("cz-dock"),!t||!document.getElementById("k055g-tools")||!window.AstralK055K)return!1;e=t.parentElement,n=t.nextSibling;const i=document.createElement("style");return i.id="k055l-visible-dock",i.textContent=["body#astral-3d-active #cz-dock{position:fixed!important;left:max(8px,env(safe-area-inset-left))!important;right:max(8px,env(safe-area-inset-right))!important;top:auto!important;width:auto!important;max-width:none!important;max-height:min(50dvh,435px)!important;z-index:1000!important;overflow-y:auto!important;overflow-x:hidden!important;overscroll-behavior:contain!important;box-sizing:border-box!important;background:#102b40f7!important;border:2px solid #e1bf87!important;border-radius:12px!important}","body#astral-3d-active #b5-dock-toggle{min-height:42px!important;display:block!important;padding:8px 12px!important;background:#30516f!important;color:#fff9df!important;border-top:1px solid #e2c58f!important;font:700 14px system-ui!important;text-align:center!important}","body#astral-3d-active #b5-dock-content:not([hidden]){max-height:min(29dvh,235px)!important;overflow-y:auto!important;overscroll-behavior:contain!important}","body#astral-3d-active #k055g-tools{margin:0 0 2px!important}","body#astral-3d-active #cz-dock button:focus-visible{outline:2px solid #f5dfa4!important}"].join("\n"),document.head.appendChild(i),new MutationObserver(s).observe(document.body,{attributes:!0,attributeFilter:["id"]}),window.addEventListener("resize",s,{passive:!0}),window.addEventListener("orientationchange",s,{passive:!0}),window.visualViewport?.addEventListener("resize",s,{passive:!0}),window.visualViewport?.addEventListener("scroll",s,{passive:!0}),t.addEventListener("click",()=>queueMicrotask(s)),o=!0,window.AstralK055L=Object.freeze({version:"K055L",layout:r,status:()=>({visible:a(),parent:t.parentElement?.tagName||"",bottom:t.style.bottom,drawerOpen:"true"===document.getElementById("b5-dock-toggle")?.getAttribute("aria-expanded"),mode:window.AstralToolMode?.getMode?.()})}),s(),!0}if(!d()){let t=0;const e=()=>{d()||++t>=55||setTimeout(e,220)};"loading"===document.readyState?document.addEventListener("DOMContentLoaded",e,{once:!0}):setTimeout(e,220)}})();
/* K055M — Reversible live tool for the existing K055L explosion slider. */
(()=>{'use strict';
if(window.AstralK055MUI)return;
const en=document.documentElement.lang==='en',tr=(fi,eng)=>en?eng:fi,$=id=>document.getElementById(id);
let installed=false,frame=0,group=null,slider=null,output=null,accept=null,cancel=null,hint=null,scene=null,starting=0;
function setText(message){if(hint)hint.textContent=message;}
function groupCurrent(){
 return scene?.current(group?.value||'*')||{count:0,percent:0};
}
function refresh(){
 const current=groupCurrent();
 starting=Math.max(0,Math.min(100,current.percent));
 slider.value=String(starting);output.textContent=starting+' %';
 setText(tr('Vedä liukusäädintä avataksesi osia. Esikatselu ei vielä tallenna.','Drag to separate parts. Preview is not saved yet.'));
}
function cancelPreview(){
 if(frame){cancelAnimationFrame(frame);frame=0}
 scene?.cancel();
 refresh();
}
function previewNow(){
 frame=0;
 const value=Number(slider.value);
 const result=scene.preview(group.value||'*',value);
 if(!result.ok){
  setText(result.reason==='limits'
   ?tr('Valitussa ryhmässä on liian vähän tai liian paljon osia.','Invalid part count or too many vertices.')
   :tr('Esikatselu ei ole juuri nyt käytettävissä.','Preview currently unavailable.'));
  return false;
 }
 output.textContent=value+' %';
 setText(tr('Esikatselu: ','Preview: ')+result.count+tr(' osaa · Hyväksy tallentaaksesi',' parts · Accept to save'));
 return true;
}
function requestPreview(){
 if(frame)return;
 frame=requestAnimationFrame(previewNow);
}
function install(){
 if(installed)return true;
 scene=window.AstralK055MScene;
 const tools=window.AstralToolMode,panel=$('k055g-explode');
 if(!scene||!tools||!panel)return false;
 group=$('k055g-group');slider=panel.querySelector('input[type=range]');
 output=panel.querySelector('output');accept=panel.querySelector('button');
 if(!group||!slider||!output||!accept)return false;
 const style=document.createElement('style');style.id='k055m-ui-css';
 style.textContent='#k055m-cancel{min-height:40px!important;margin:4px!important;background:#334a5e!important;color:#fff5db!important;border:1px solid #d4b67d!important;border-radius:8px!important}#k055m-hint{font:12px/1.35 system-ui!important;color:#d6f5ec!important;margin:5px 0!important}';
 document.head.appendChild(style);
 accept.textContent=tr('Hyväksy räjäytys','Accept separation');
 accept.setAttribute('aria-label',tr('Tallenna räjäytyksen nykyinen tila','Save current explosion'));
 cancel=document.createElement('button');cancel.id='k055m-cancel';cancel.type='button';cancel.textContent=tr('Peruuta esikatselu','Cancel preview');
 hint=document.createElement('p');hint.id='k055m-hint';hint.setAttribute('role','status');
 accept.insertAdjacentElement('afterend',cancel);
 cancel.insertAdjacentElement('afterend',hint);
 slider.oninput=()=>{output.textContent=slider.value+' %';requestPreview()};
 group.addEventListener('change',()=>{cancelPreview();requestPreview()});
 cancel.addEventListener('click',cancelPreview);
 accept.onclick=()=>{
  if(frame){cancelAnimationFrame(frame);frame=0}
  const result=scene.preview(group.value||'*',Number(slider.value));
  if(!result.ok){setText(tr('Räjäytys edellyttää vähintään kahta soveltuvaa osaa.','Explosion requires at least two suitable parts.'));return}
  if(scene.commit()){
   setText(tr('Hyväksytty. Yksi Kumoa-askel tallennettu.','Applied. One Undo step saved.'));
   starting=Number(slider.value);
  }
 };
 // Changing tool or closing this settings sheet abandons an uncommitted preview.
 const tabs=$('k055g-tools');
 tabs?.addEventListener('click',event=>{
  const button=event.target?.closest?.('[data-tool]');
  if(button?.dataset.tool && button.dataset.tool!=='explode')cancelPreview();
 },true);
 $('k055j-detail-close')?.addEventListener('click',cancelPreview,true);
 const modeSwitch=$('board-3d-choice');
 modeSwitch?.addEventListener('click',cancelPreview,true);
 window.addEventListener('pagehide',()=>scene.cancel(),{passive:true});
 installed=true;refresh();
 window.AstralK055MUI=Object.freeze({
  version:'K055M',refresh,preview:previewNow,cancel:cancelPreview,
  status:()=>({installed,percent:Number(slider.value),group:group.value,previewActive:scene.status().previewActive})
 });
 return true;
}
if(!install()){
 let tries=0;const again=()=>{if(install()||++tries>85)return;setTimeout(again,180)};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',again,{once:true});
 else setTimeout(again,180);
}
})();

/* K055N – An opt-in preview panel inside the EXISTING N3 group dialog. */
(()=>{'use strict';
if(window.AstralK055NUI)return;
const en=document.documentElement.lang==='en',tr=(fi,english)=>en?english:fi;
const $=id=>document.getElementById(id);
let ready=false,section=null,scene=null,inputs={},message=null;
const button=(fi,english)=>{const b=document.createElement('button');b.type='button';b.textContent=tr(fi,english);return b};
const say=t=>{if(message)message.textContent=t};
const values=()=>({dx:inputs.dx.value,dy:inputs.dy.value,dz:inputs.dz.value,
 axis:inputs.axis.value,degrees:inputs.degrees.value,scale:Number(inputs.scale.value)/100});
function cancel(){
 scene?.cancel();
 say(tr('Esikatselu peruttu. Alkuperäinen ryhmä palautettu.','Preview canceled. Original group restored.'));
}
function preview(){
 const result=scene.preview(values());
 if(result.ok){
  say(tr('Esikatselu: ','Preview: ')+result.count+tr(' kohdetta · Hyväksy tallentaaksesi.',' objects · Accept to save.'));
  return true;
 }
 say(result.reason==='rig'?tr('Nivelmallia ei muuteta tällä työkalulla. Käytä Nivelet-toimintoa.','Rigged model protected. Use Joints.')
   :result.reason==='selectionChanged'?tr('Ryhmä vaihtui. Peruuta esikatselu ensin.','Group changed. Cancel current preview first.')
   :result.reason==='selection'?tr('Valitse ensin kohde tai ryhmä.','Select an object or group first.')
   :result.reason==='bounds'||result.reason==='range'?tr('Arvot ylittävät sallitun alueen.','Values are outside the allowed range.')
   :tr('Muunnos estetty: tarkista lukitukset ja kiertokeskus.','Transform blocked: check locks and pivot.'));
 return false;
}
function install(){
 if(ready)return true;
 scene=window.AstralK055NScene;
 const panel=$('cz-n3-panel'),group=$('cz-n3-group'),object=$('cz-n3-object'),
       dialog=$('astral-group-dialog');
 if(!scene||!panel||!group||!object||!dialog)return false;
 section=document.createElement('details');section.id='k055n-transform';
 const summary=document.createElement('summary');
 summary.textContent=tr('XYZ-ryhmämuunnos · esikatselu','XYZ group transform · preview');
 section.append(summary);
 const grid=document.createElement('div');grid.className='k055n-grid';
 const number=(key,fi,english,val,min,max,step)=>{
  const label=document.createElement('label');label.textContent=tr(fi,english);
  const input=document.createElement('input');input.type='number';input.value=val;input.min=min;input.max=max;input.step=step;
  input.id='k055n-'+key;input.setAttribute('inputmode','decimal');
  inputs[key]=input;label.append(input);grid.append(label);
 };
 number('dx','Siirrä X','Move X',0,-10,10,.1);
 number('dy','Siirrä Y','Move Y',0,-10,10,.1);
 number('dz','Siirrä Z','Move Z',0,-10,10,.1);
 const axisLabel=document.createElement('label');axisLabel.textContent=tr('Kiertoakseli','Rotation axis');
 const axis=document.createElement('select');axis.id='k055n-axis';inputs.axis=axis;
 for(const id of ['x','y','z']){
  const opt=document.createElement('option');opt.value=id;opt.textContent=id.toUpperCase();axis.append(opt);
 }
 axis.value='z';axisLabel.append(axis);grid.append(axisLabel);
 number('degrees','Kierto °','Rotation °',0,-180,180,5);
 number('scale','Koko %','Scale %',100,25,200,5);
 section.append(grid);
 const row=document.createElement('div');row.className='k055n-actions';
 const pv=button('Esikatsele','Preview'),apply=button('Hyväksy muunnos','Apply transform'),
       no=button('Peruuta','Cancel');
 pv.id='k055n-preview';apply.id='k055n-apply';no.id='k055n-cancel';
 pv.addEventListener('click',preview);
 apply.addEventListener('click',()=>{
  if(!scene.status().active){say(tr('Esikatsele ensin.','Preview first.'));return}
  say(scene.commit()?tr('Tallennettu yhtenä Kumoa-askeleena.','Saved as one Undo step.'):tr('Ei muutosta tallennettavaksi.','Nothing changed.'));
 });
 no.addEventListener('click',cancel);
 row.append(pv,apply,no);section.append(row);
 message=document.createElement('p');message.id='k055n-status';message.setAttribute('role','status');
 message.textContent=tr('Käyttää nykyisen N3-ryhmän kiertokeskusta.','Uses the current N3 group pivot.');
 section.append(message);
 const style=document.createElement('style');style.id='k055n-style';
 style.textContent=[
 '#k055n-transform{margin:8px 0!important;padding:6px!important;border:1px solid #d0b47c!important;border-radius:10px!important;background:#1a354d!important}',
 '#k055n-transform summary{cursor:pointer;padding:9px 3px!important;font:700 13px system-ui!important;color:#fff0c9!important}',
 '#k055n-transform .k055n-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:6px!important}',
 '#k055n-transform label{display:flex!important;flex-direction:column!important;gap:3px!important;color:#f5e4c0!important;font:12px system-ui!important;min-width:0!important}',
 '#k055n-transform input,#k055n-transform select{box-sizing:border-box!important;width:100%!important;min-width:0!important;min-height:38px!important;border:1px solid #c3ab7e!important;border-radius:6px!important;background:#223c53!important;color:white!important;font:14px system-ui!important}',
 '#k055n-transform .k055n-actions{display:flex!important;flex-wrap:wrap!important;gap:5px!important;margin-top:7px!important}',
 '#k055n-transform .k055n-actions button{flex:1 1 95px!important;min-height:40px!important;border-radius:7px!important;background:#315671!important;color:#fff5df!important;border:1px solid #d4ba87!important;font:600 12px system-ui!important}',
 '#k055n-status{font:12px/1.35 system-ui!important;color:#dbedd9!important;margin:7px 0!important}'
 ].join('\n');
 document.head.append(style);const selectorRow=group.closest('.cz-row');if(selectorRow?.parentElement===panel)selectorRow.after(section);else panel.append(section);
 group.addEventListener('change',cancel,true);
 object.addEventListener('change',cancel,true);
 dialog.addEventListener('close',cancel);
 window.addEventListener('pagehide',()=>scene.cancel(),{passive:true});
 ready=true;
 window.AstralK055NUI=Object.freeze({version:'K055N',preview,cancel,status:()=>({installed:ready,open:section.open,active:scene.status().active})});
 return true;
}
if(!install()){
 let tries=0;const retry=()=>{if(install()||++tries>80)return;setTimeout(retry,190)};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',retry,{once:true});
 else setTimeout(retry,190);
}
})();

/* K055O – Discoverable Ryhmä shortcut next to Select/Draw/Explode/Joints.
   Delegates to the existing N3 dialog; never creates a second group engine. */
(()=>{'use strict';
if(window.AstralK055OUI)return;
const $=id=>document.getElementById(id);
const en=document.documentElement.lang==='en',tr=(fi,english)=>en?english:fi;
let installed=false,button=null,dialog=null,original=null;
function sync(){
 if(!installed)return;
 const info=window.AstralK055OSelection?.status?.();
 const hasGroup=typeof info?.group==='string'&&info.group.startsWith('n3-');
 button.textContent=tr('Ryhmä','Group')+(hasGroup?' ✓':'');
 button.setAttribute('aria-label',hasGroup?
  tr('Avaa valittu magneettikohteen ryhmä','Open the group of the selected magnet object'):
  tr('Avaa ryhmätyökalu, luo ryhmä tai valitse kohde','Open group tool, create group or select an object'));
 button.setAttribute('aria-expanded',String(!!dialog.open));
 button.setAttribute('aria-pressed',String(!!dialog.open));
 button.title=hasGroup?
  tr('Magneetin kohde kuuluu valittuun ryhmään','Magnet target belongs to selected group'):
  tr('Luo ryhmä tai valitse kohde. Magneettipiste valitsee kohteen.','Create a group or select an object. Magnetic point picks the object.');
}
function openGroup(){
 window.AstralToolMode?.setMode?.('select');
 original.click();
 sync();
}
function install(){
 if(installed)return true;
 const modes=$('k055g-tools');
 original=$('cz-n3-dock');dialog=$('astral-group-dialog');
 if(!modes||!original||!dialog||!window.AstralK055OSelection||!window.AstralToolMode)return false;
 const css=document.createElement('style');css.id='k055o-group-style';
 css.textContent=[
 // The five primary actions remain readable without a horizontal scroll on
 // 360px–430px mobile; no overlays or additional fixed panels.
 '#k055g-tools{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:3px!important;padding:4px!important;flex-wrap:nowrap!important;min-width:0!important}',
 '#k055g-tools>button{min-width:0!important;width:100%!important;max-width:100%!important;box-sizing:border-box!important;height:42px!important;padding:4px 2px!important;font:600 11.5px/1.2 system-ui!important;white-space:nowrap!important}',
 '#k055o-group-button{background:#345773!important;border:1px solid #e1c58b!important;color:#fff5d9!important}',
 '#k055o-group-button[aria-pressed=true]{background:#765a34!important;border-color:#ffe7a2!important}',
 '#astral-group-dialog{max-width:calc(100vw - 18px)!important;width:min(94vw,440px)!important;max-height:min(65dvh,560px)!important;overflow-y:auto!important;overscroll-behavior:contain!important;box-sizing:border-box!important;padding:8px!important}',
 '#astral-group-dialog::backdrop{background:rgba(0,0,0,.34)}'
 ].join('\n');
 document.head.append(css);
 button=document.createElement('button');button.type='button';button.id='k055o-group-button';
 button.setAttribute('data-quick-role','group');
 button.addEventListener('click',openGroup);
 modes.append(button);
 document.addEventListener('astral:n3-focused',sync);
 dialog.addEventListener('close',sync);
 dialog.addEventListener('cancel',sync);
 installed=true;
 sync();
 window.AstralK055OUI=Object.freeze({version:'K055O',open:openGroup,refresh:sync,
  status:()=>({visible:!modes.hidden,buttonCount:document.querySelectorAll('#k055o-group-button').length,group:window.AstralK055OSelection?.status?.().group||'',dialogOpen:dialog.open})
 });
 return true;
}
if(!install()){
 let tries=0;
 const retry=()=>{if(install()||++tries>80)return;setTimeout(retry,190)};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',retry,{once:true});
 else setTimeout(retry,190);
}
})();

/* K055P: visible one-tap object selection workflow inside old N3 dialog. */
(()=>{'use strict';
if(window.AstralK055PUI)return;
const $=id=>document.getElementById(id),en=document.documentElement.lang==='en';
const tr=(fi,english)=>en?english:fi;
let installed=false,button=null,status=null;
function update(){
 if(!installed)return;
 const info=window.AstralK055PSelection.status();
 const group=window.AstralK055OSelection?.status?.().group||'';
 status.textContent=info.hasObject?
  tr('Valittu kohde ','Selected object ')+(info.selectedObject+1)+(group?
    tr(' · Ryhmä valittu',' · Group selected'):
    tr(' · Ei ryhmää (Luo ryhmä)',' · No group (Create group)')):
  tr('Ei kohdetta valittuna. Käytä alla olevaa valintaa.','No object selected. Use the canvas picker.');
}
function install(){
 if(installed)return true;
 const panel=$('cz-n3-panel'),dialog=$('astral-group-dialog'),selection=window.AstralK055PSelection;
 if(!panel||!dialog||!selection)return false;
 const style=document.createElement('style');style.id='k055p-style';
 style.textContent=[
 '#k055p-pick-row{display:flex!important;flex-direction:column!important;gap:5px!important;margin:8px 0!important;padding:6px!important;border:1px solid #d8b879!important;border-radius:9px!important;background:#254158!important}',
 '#k055p-pick-from-canvas{min-height:43px!important;width:100%!important;box-sizing:border-box!important;border:2px solid #ebcb8c!important;border-radius:7px!important;background:#41607a!important;color:#fff8e0!important;font:700 13px system-ui!important;touch-action:manipulation!important}',
 '#k055p-selected-label{font:12px/1.4 system-ui!important;color:#f0deb5!important}',
 '#astral-group-dialog{max-height:min(66dvh,570px)!important;overflow-y:auto!important}'
 ].join('\n');document.head.appendChild(style);
 const row=document.createElement('div');row.id='k055p-pick-row';
 button=document.createElement('button');button.id='k055p-pick-from-canvas';button.type='button';
 button.textContent=tr('◎ Valitse kohde 3D-kankaalta','◎ Pick object on 3D canvas');
 button.onclick=()=>selection.arm();
 status=document.createElement('span');status.id='k055p-selected-label';status.setAttribute('role','status');
 row.append(button,status);
 const heading=panel.querySelector('strong');
 if(heading)heading.insertAdjacentElement('afterend',row);
 else panel.prepend(row);
 installed=true;
 document.addEventListener('astral:n3-focused',update);
 dialog.addEventListener('close',()=>queueMicrotask(update));
 dialog.addEventListener('click',()=>queueMicrotask(update));
 update();
 window.AstralK055PUI=Object.freeze({
 version:'K055P',arm:()=>selection.arm(),refresh:update,
 status:()=>({buttonCount:document.querySelectorAll('#k055p-pick-from-canvas').length,selected:selection.status().hasObject,dialogOpen:dialog.open})
 });
 return true;
}
if(!install()){
 let tries=0;const retry=()=>{if(install()||++tries>80)return;setTimeout(retry,180)};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',retry,{once:true});
 else setTimeout(retry,180);
}
})();
