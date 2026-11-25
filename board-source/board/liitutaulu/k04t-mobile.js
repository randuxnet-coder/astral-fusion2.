(()=>{"use strict";if(window.AstralK04R)return;const D=matchMedia("(pointer:coarse)").matches||/Android|iPhone|iPad/i.test(navigator.userAgent),J=document.documentElement.lang==="en",b=(t,o)=>J?o:t,z={torso:{width:.355,uv:[.4,.38,.6,.57]},pelvis:{width:.325,uv:[.42,.54,.58,.62]},head:{width:.245,uv:[.44,.23,.56,.4]},lua:{width:.145,uv:[.23,.39,.41,.48]},lfa:{width:.12,uv:[.07,.4,.26,.48]},rua:{width:.145,uv:[.59,.39,.77,.48]},rfa:{width:.12,uv:[.75,.4,.93,.48]},lth:{width:.145,uv:[.39,.58,.5,.77]},lca:{width:.113,uv:[.29,.73,.45,.94]},rth:{width:.145,uv:[.5,.58,.61,.77]},rca:{width:.113,uv:[.55,.73,.71,.94]}},U=["lca","rca","lth","rth","lfa","rfa","lua","rua","pelvis","torso","head"],m=(t,o,n)=>Math.max(o,Math.min(n,t));let s=null,e=null,h=null,rt="off",W=0,K=!1,Q=0,I="",C=-.12,T=-.16,S=1,X=0,O=0,R=0,M=null,x=new Map,P=[],Y=0,q=0,v=!1,p=null;
const K052_FUR_KEY='astral.k04r.puppet.fur.v1';
const k052Read=()=>{try{const v=localStorage.getItem(K052_FUR_KEY);return v==='light'||v==='dense'?v:'off'}catch(_){return'off'}};
let k052FurMode=k052Read(),k052FurButton=null;
function k052Sync(){
 if(!k052FurButton)return;
 const active=k();
 k052FurButton.hidden=!active;
 k052FurButton.style.display=active?'inline-flex':'none';
 const on=k052FurMode!=='off';
 k052FurButton.textContent=J?(on?'Fur ✓':'Fur'):(on?'Turkki ✓':'Turkki');
 k052FurButton.setAttribute('aria-pressed',String(on));
 k052FurButton.setAttribute('aria-label',b(on?'Poista sätkyukon turkki':'Lisää näkyvä 3D-turkki sätkyukolle',on?'Remove puppet fur':'Add visible 3D fur to puppet'));
 k052FurButton.title=b('Kosketa: turkki päälle tai pois. Muuta tiheyttä Mallit-valikossa.','Tap to toggle fur. Set density in Models.');
}
function k052SetFur(mode){
 if(!['off','light','dense'].includes(mode))return false;
 k052FurMode=mode;
 try{localStorage.setItem(K052_FUR_KEY,mode)}catch(_){}
 k052Sync();f();return true;
}
function k052Fur(part,w,h){
 if(k052FurMode==='off'||!part?.from||!part?.to)return;
 const a=part.from,d=part.to,delta=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
 const len=Math.hypot(...delta);if(len<1e-6)return;
 const axis=delta.map(x=>x/len);
 const helper=Math.abs(axis[2])<.88?[0,0,1]:[0,1,0];
 const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 let side=cross(axis,helper),sideLen=Math.hypot(...side);
 if(sideLen<1e-6)return;
 side=side.map(v=>v/sideLen);
 const other=cross(axis,side);
 const dense=k052FurMode==='dense';
 // A continuous 3D capsule-surface approximation follows each articulated XYZ segment.
 // No UV/mesh geometry or editable 3D fibers are claimed at this stage.
 const count=dense?102:48;
 const baseLength=dense?.029:.022;
 const radius=Math.max(.016,(Number(part.width)||.1)*.50);
 const hash=part.id.split('').reduce((n,ch)=>n+ch.charCodeAt(0),0);
 const palette=['rgba(249,232,205,.76)','rgba(224,203,169,.70)',
  'rgba(180,151,121,.55)','rgba(252,238,218,.56)','rgba(199,170,138,.57)'];
 e.save();e.lineCap='round';e.lineJoin='round';
 for(let i=0;i<count;i++){
  // Golden-angle distribution avoids repeatedly aligned spikes.
  const along=.04+.92*(((i+1)*.61803398875+hash*.019)%1);
  const angle=(i*2.399963229728653+hash*.31)%(Math.PI*2);
  const ca=Math.cos(angle),sa=Math.sin(angle);
  const radial=[side[0]*ca+other[0]*sa,side[1]*ca+other[1]*sa,side[2]*ca+other[2]*sa];
  const tangent=[-side[0]*sa+other[0]*ca,-side[1]*sa+other[1]*ca,-side[2]*sa+other[2]*ca];
  const root=[0,1,2].map(n=>a[n]+delta[n]*along+radial[n]*radius);
  const size=baseLength*(.65+((i*13+hash)%13)*.038);
  const bend=((i*17+hash)%11-5)/5;
  const mid=[0,1,2].map(n=>root[n]+radial[n]*size*.30+axis[n]*size*.27+tangent[n]*size*bend*.09);
  const tip=[0,1,2].map(n=>root[n]+radial[n]*size*.78+axis[n]*size*.47+tangent[n]*size*bend*.23);
  const p=j(root,w,h),q=j(tip,w,h),m=j(mid,w,h);
  if(![p.x,p.y,q.x,q.y,m.x,m.y].every(Number.isFinite))continue;
  // Hide fibers on the back; keep edge fibers so fur breaks the silhouette naturally.
  if(q.z<p.z-.010)continue;
  const projected=Math.hypot(q.x-p.x,q.y-p.y);
  if(projected<.43||projected>18)continue;
  e.beginPath();e.moveTo(p.x,p.y);e.quadraticCurveTo(m.x,m.y,q.x,q.y);
  e.strokeStyle=palette[(i+hash)%palette.length];
  e.lineWidth=dense?.88:.70;
  e.stroke();
 }
 e.restore();
}
function A(){p&&(p.hidden=!k(),p.style.display=k()?"inline-flex":"none",p.textContent=v?b("Nukke","Puppet"):b("N\xE4kym\xE4","View"),p.setAttribute("aria-pressed",String(v)),p.setAttribute("aria-label",v?b("Palaa nuken nivelten ohjaukseen","Return to puppet joint controls"):b("Siirry kameran ohjaukseen","Switch to camera controls")),p.title=v?b("Niveli\xE4 voi j\xE4lleen liikuttaa","Drag joints again"):b("Kierr\xE4 yhdell\xE4 sormella, zoomaa kahdella","Orbit with one finger, pinch to zoom"))}function B(t){v=!!t,M=null,x.clear(),A(),f()}const k=()=>!!window.AstralK04O?.state?.().active&&document.body.id==="astral-3d-active",_=()=>{if(!window.AstralK04O?.exportXYZ)return[];const t=window.AstralK04O.exportXYZ(),o={};for(const n of t.strokes)n.k04oPart&&n.points?.length>=2&&(o[n.k04oPart]=n);return U.filter(n=>o[n]).map(n=>{const i=o[n],a=i.points[0],r=i.points[i.points.length-1];return{id:n,from:a,to:r,width:z[n].width*(t.pose?.scale||1),uv:z[n].uv,selected:n===t.pose?.selected}})};function j(t,o,n){let[i,a,r]=t;const c=Math.cos(C),l=Math.sin(C),u=c*i+l*r;r=-l*i+c*r,i=u;const y=Math.cos(T),d=Math.sin(T),w=y*a-d*r;r=d*a+y*r,a=w;const g=3.2/(3.6-r)*S,E=o/n;return{x:(1+i*g/E)*o/2,y:(1-a*g)*n/2,z:r,scale:g*n/2}}function $(t,o){const n=e.createRadialGradient(t*.5,o*.43,10,t*.5,o*.5,o*.8);n.addColorStop(0,"#19334d"),n.addColorStop(.7,"#0d2238"),n.addColorStop(1,"#071827"),e.fillStyle=n,e.fillRect(0,0,t,o),e.lineWidth=1,e.strokeStyle="rgba(134,160,175,.11)",e.beginPath();for(let i=1;i<8;i++){const a=t*i/8;e.moveTo(a,0),e.lineTo(a,o)}for(let i=1;i<12;i++){const a=o*i/12;e.moveTo(0,a),e.lineTo(t,a)}e.stroke()}function Z(t,o,n=!1){if(n){e.beginPath(),e.ellipse(0,o/2,t/2,o/2,0,0,Math.PI*2),e.closePath();return}const i=Math.min(t/2,Math.max(1,o/4));e.beginPath(),e.moveTo(-t/2+i,0),e.lineTo(t/2-i,0),e.quadraticCurveTo(t/2,0,t/2,i),e.lineTo(t/2,o-i),e.quadraticCurveTo(t/2,o,t/2-i,o),e.lineTo(-t/2+i,o),e.quadraticCurveTo(-t/2,o,-t/2,o-i),e.lineTo(-t/2,i),e.quadraticCurveTo(-t/2,0,-t/2+i,0),e.closePath()}function tt(t,o,n,i){const a=j(t.from,o,n),r=j(t.to,o,n),c=r.x-a.x,l=r.y-a.y,u=Math.max(.1,Math.hypot(c,l)),y=m(t.width*(a.scale+r.scale)/2,5,Math.min(o,n)*.5),d=t.id==="head"?Math.min(y,u*1.16):y;if(t.screen={ax:a.x,ay:a.y,bx:r.x,by:r.y,width:d},e.save(),e.translate(a.x,a.y),e.rotate(Math.atan2(l,c)-Math.PI/2),Z(d,u,t.id==="head"),e.clip(),e.fillStyle="#ead1a8",e.fillRect(-d/2,0,d,u),h?.complete&&h.naturalWidth){const[w,g,E,L]=t.uv,F=m(Math.round(w*h.naturalWidth),0,h.naturalWidth-1),G=m(Math.round(g*h.naturalHeight),0,h.naturalHeight-1),ot=m(Math.round((E-w)*h.naturalWidth),1,h.naturalWidth-F),at=m(Math.round((L-g)*h.naturalHeight),1,h.naturalHeight-G);e.drawImage(h,F,G,ot,at,-d/2,0,d,u),e.fillStyle="rgba(202,169,114,.10)",e.fillRect(-d/2,0,d,u)}window.AstralK04T?.paintSegment&&window.AstralK04T.paintSegment(e,t.id,d,u),e.restore(),e.save(),e.translate(a.x,a.y),e.rotate(Math.atan2(l,c)-Math.PI/2),Z(d,u,t.id==="head"),e.strokeStyle=i?"#5ce9ce":"rgba(99,71,47,.88)",e.lineWidth=i?1.8:.85,e.stroke(),e.restore()}function et(t,o){const n=Object.fromEntries(P.map(i=>[i.id,i]));for(const[i,a]of[["head","torso"],["lua","torso"],["rua","torso"],["lfa","lua"],["rfa","rua"],["lth","pelvis"],["rth","pelvis"],["lca","lth"],["rca","rth"]]){const r=n[i],c=n[a];if(!r||!c||!r.screen)continue;const l=j(r.from,t,o),u=Math.max(3,Math.min(11,r.screen.width*.34));e.save(),e.beginPath(),e.arc(l.x,l.y,u,0,Math.PI*2),e.fillStyle="rgba(209,185,151,.96)",e.fill(),e.lineWidth=.8,e.strokeStyle="rgba(98,72,52,.78)",e.stroke(),e.restore()}}if(!document.getElementById("astral-k04u-magnet-style")){const t=document.createElement("style");t.id="astral-k04u-magnet-style",t.textContent="body.astral-k04u-puppet-live .astral-b13c9-recent-magnet{display:none!important}",document.head.appendChild(t)}function nt(){if(document.body.classList.toggle("astral-k04u-puppet-live",k()),A(),k052Sync(),!e||!s||!k()){K=!1,s&&(s.style.display="none");return}K=!0,s.style.display="block";const t=s.getBoundingClientRect();if(!t.width||!t.height)return;const o=t.width,n=t.height,i=Math.min(1.25,window.devicePixelRatio||1);(s.width!==Math.round(o*i)||s.height!==Math.round(n*i))&&(s.width=Math.max(1,Math.round(o*i)),s.height=Math.max(1,Math.round(n*i))),e.setTransform(i,0,0,i,0,0),e.clearRect(0,0,o,n),$(o,n);try{P=_();for(const r of P)tt(r,o,n,r.selected);for(const r of P)k052Fur(r,o,n);et(o,n);const a=P.find(r=>r.selected);if(a){const r=[[a.screen.ax,a.screen.ay],[(a.screen.ax+a.screen.bx)/2,(a.screen.ay+a.screen.by)/2],[a.screen.bx,a.screen.by]];for(const[c,l]of r.entries())e.beginPath(),e.arc(l[0],l[1],3.6,0,Math.PI*2),e.fillStyle=c===1?"#ffd876":"#51e7cf",e.fill(),e.strokeStyle="#0f2d34",e.lineWidth=1.4,e.stroke()}I=""}catch(a){I=String(a?.message||a)}W++,Q++,Y=o,q=n}function f(){if(!D||!s||O||R)return;const t=Math.max(0,38-(performance.now()-X)),o=()=>{O=requestAnimationFrame(()=>{O=0,X=performance.now(),nt()})};t>4?R=setTimeout(()=>{R=0,o()},t):o()}function it(t,o){let n=null,i=32;for(const a of P){if(!a.screen)continue;const{ax:r,ay:c,bx:l,by:u,width:y}=a.screen,d=l-r,w=u-c,g=d*d+w*w||1,E=m(((t-r)*d+(o-c)*w)/g,0,1),L=Math.hypot(t-r-d*E,o-c-w*E);L<i+y*.23&&(i=L,n=a.id)}return n}function H(t){const o=s.getBoundingClientRect();return{x:t.clientX-o.left,y:t.clientY-o.top}}function V(){if(!D||s)return!0;const t=document.getElementById("board-wrap");if(!t||!window.AstralK04O?.exportXYZ)return!1;if(s=document.createElement("canvas"),s.id="k04r-mobile-projection",s.setAttribute("aria-label",b("Da Vincin XYZ-s\xE4tkynuken kevyt 3D-n\xE4kym\xE4","Lightweight 3D view of Da Vinci XYZ puppet")),s.style.cssText="position:absolute;inset:0;width:100%;height:100%;z-index:12;display:none;touch-action:none;user-select:none;",t.appendChild(s),e=s.getContext("2d",{alpha:!1,desynchronized:!0}),!e)return I="Canvas 2D unavailable",!0;p=document.createElement("button"),p.id="k04s-camera-toggle",p.type="button",p.style.cssText="position:absolute;top:12px;right:12px;z-index:20;display:inline-flex;align-items:center;justify-content:center;min-width:88px;min-height:41px;padding:8px 12px;border:1px solid #d2b779;border-radius:11px;background:#10263dee;color:#f7ebd0;font:600 14px/1.3 system-ui;touch-action:manipulation;box-shadow:0 3px 8px #0006;",p.addEventListener("click",()=>B(!v)),t.appendChild(p),k052FurButton=document.createElement('button'),k052FurButton.id='k052-puppet-fur',k052FurButton.type='button',
k052FurButton.style.cssText='position:absolute;top:8px;left:8px;z-index:21;display:none;align-items:center;justify-content:center;min-width:78px;min-height:44px;padding:5px 9px;border:1px solid #d2b779;border-radius:10px;background:#10263dee;color:#fff1d6;font:650 12px/1.2 system-ui;touch-action:manipulation',
k052FurButton.addEventListener('click',()=>k052SetFur(k052FurMode==='off'?'light':'off')),
t.appendChild(k052FurButton),A(),k052Sync(),h=new Image,h.onload=f,h.onerror=()=>{I="Texture unavailable",f()},h.src="./vitruvian-man.webp",s.addEventListener("pointerdown",n=>{if(!k())return;n.preventDefault(),n.stopPropagation();const i=H(n),a=v?null:it(i.x,i.y);a&&window.AstralK04O.selectPart(a),M={id:n.pointerId,x:i.x,y:i.y,part:a},x.set(n.pointerId,i),s.setPointerCapture?.(n.pointerId),f()}),s.addEventListener("pointermove",n=>{if(!k()||!x.has(n.pointerId))return;n.preventDefault(),n.stopPropagation();const i=H(n),a=x.get(n.pointerId);if(x.set(n.pointerId,i),!a)return;const r=i.x-a.x,c=i.y-a.y;if(x.size===2){const l=[...x.entries()].find(([u])=>u!==n.pointerId)?.[1];if(l){const u=Math.hypot(a.x-l.x,a.y-l.y)||1,y=Math.hypot(i.x-l.x,i.y-l.y);S=m(S*y/u,.55,1.65)}}else M?.part&&M.id===n.pointerId?window.AstralK04O.nudgePart(M.part,r*.011,c*.005):(C=m(C+r*.007,-2.8,2.8),T=m(T+c*.006,-1.25,1.25));f()});const o=n=>{x.delete(n.pointerId),M?.id===n.pointerId&&(M=null)};return s.addEventListener("pointerup",o),s.addEventListener("pointercancel",o),window.addEventListener("resize",f,{passive:!0}),window.addEventListener("deviceorientation",f,{passive:!0}),new MutationObserver(()=>{A(),f()}).observe(document.body,{attributes:!0,attributeFilter:["id"]}),f(),!0}const N=()=>{if(V())return;const t=new MutationObserver(()=>{V()&&t.disconnect()});t.observe(document.body,{childList:!0,subtree:!0})};window.AstralK04R=Object.freeze({version:"K04U",status:()=>({installed:!!s,active:K,draws:W,width:Y,height:q,photoLoaded:!!h?.complete,parts:P.length,lastError:I,lastMode:k()?"3D":"2D",fallback:D,control:v?"camera":"puppet",yaw:C,pitch:T,zoom:S,cameraButtonVisible:!!p&&!p.hidden,fur:k052FurMode,furButtonVisible:!!k052FurButton&&!k052FurButton.hidden}),refresh:f,setCameraMode:B,setFur:k052SetFur}),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",N,{once:!0}):N()})();
