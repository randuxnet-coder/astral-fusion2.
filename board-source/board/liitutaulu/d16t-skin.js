/* ASTRAL D16T · lightweight procedural animated skin, no textures to download.
 * Render-copy material only; existing 69 XYZ parts, eyelids, lips, joints and hands remain editable.
 * Skin chooser is inside the existing "Asusteet" panel to avoid another floating menu. */
(()=>{'use strict';
if(window.AstralAssistantSkinD16T)return;
const KEY='astral.d16t.skin.v1';
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const TONES=Object.freeze({
 natural:{fi:'Luonnollinen',en:'Natural',base:'#e7bc9d',shadow:'#c48f78',blush:'#db8d92',knuckle:'#d4a58d',light:'#f2cfb5'},
 warm:{fi:'Lämmin',en:'Warm',base:'#dba783',shadow:'#b6785f',blush:'#ca7c75',knuckle:'#c68e71',light:'#e9b895'},
 fairy:{fi:'Satumainen',en:'Fairytale',base:'#f1d3c7',shadow:'#cda9af',blush:'#e7a9ba',knuckle:'#e1b8b8',light:'#f7e5da'}
});
let current='natural',installed=false,ui=null,last={triangles:0,parts:0},observe=null;
try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v?.version===1&&TONES[v.tone])current=v.tone}catch(_){}
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const add=(a,b)=>a.map((v,i)=>v+b[i]),diff=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,k)=>a.map(v=>v*k),norm=a=>mul(a,1/(Math.hypot(...a)||1));
const mean=points=>mul(points.reduce(add,[0,0,0]),1/points.length);
const rgb=h=>[1,3,5].map(i=>parseInt(h.substring(i,i+2),16)/255);
const blend=(a,b,w)=>a.map((v,i)=>v*(1-w)+b[i]*w);
const clamp=v=>Math.max(0,Math.min(1,v));
const shade=(c,k)=>c.map(v=>clamp(v*k));
function skinRole(item){
 const name=String(item?.name||'');
 if(!name.endsWith(' · D16L'))return null;
 if(name==='Pää · D16L')return 'face';
 if(name==='Kaula · D16L')return 'neck';
 if(name==='Nenä · D16L')return 'nose';
 if(/^(Vasen|Oikea) korva · D16L$/.test(name))return 'ear';
 if(/^(Vasen|Oikea) kyynärvarsi · D16L$/.test(name))return 'forearm';
 if(/^(Vasen|Oikea) kämmen · D16L$/.test(name))return 'palm';
 if(/^(Vasen|Oikea) sääri · D16L$/.test(name))return 'shin';
 if(/^(Vasen|Oikea) (etusormi|keskisormi|nimetön|pikkusormi|peukalo) nivel [1-3] · D16L$/.test(name))return 'finger';
 return null;
}
function tintParts(parts){
 if(!Array.isArray(parts))return parts;
 const base=TONES[current].base;
 return parts.map(p=>skinRole(p)?{...p,color:base}:p);
}
function push(out,a,b,c,color){
 if(out.length>=2300||!finite(a)||!finite(b)||!finite(c)||!color.every(Number.isFinite))return;
 out.push({v:[a,b,c],c:color,a:.99});
}
function ellipse(out,p,role,tone){
 const pts=p.points;
 if(pts?.length!==36||!pts.every(finite))return;
 const mid=mean(pts),vx=diff(pts[0],mid),vy=diff(pts[3],mid),vz=diff(pts[15],mid);
 const rx=Math.hypot(...vx),ry=Math.hypot(...vy),rz=Math.hypot(...vz);
 if(Math.min(rx,ry,rz)<.0005||Math.max(rx,ry,rz)>15)return;
 const ux=norm(vx),uy=norm(vy),uz=norm(vz);
 const N=role==='face'?16:role==='palm'?12:10,M=role==='face'?10:7;
 const base=rgb(tone.base),shadow=rgb(tone.shadow),blush=rgb(tone.blush),light=rgb(tone.light);
 function v(t,f){return add(mid,add(add(mul(ux,rx*Math.sin(t)*Math.cos(f)),mul(uy,ry*Math.cos(t))),mul(uz,rz*Math.sin(t)*Math.sin(f))))}
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){
  const t0=Math.PI*j/M,t1=Math.PI*(j+1)/M,f0=2*Math.PI*i/N,f1=2*Math.PI*(i+1)/N;
  const a=v(t0,f0),b=v(t1,f0),c=v(t1,f1),d=v(t0,f1),center=mean([a,b,c,d]);
  const x=diff(center,mid).map((q,k)=>q/([rx,ry,rz][k]||1));
  // Leave a face-only front aperture for the already working eyes, brows, mouth and eyelids.
  if(role==='face'&&x[2]>.45&&Math.abs(x[0])<.68&&x[1]>-.43&&x[1]<.48)continue;
  let color=shade(base,.94+.075*Math.cos(i*1.57+j*.81));
  if(x[1]<-.22)color=blend(color,shadow,role==='face'?.15:.11);
  else if(x[1]>.42)color=blend(color,light,.18);
  if(role==='face'&&x[2]>.24&&Math.abs(x[0])>.45&&Math.abs(x[0])<.93&&x[1]>-.36&&x[1]<.24)
   color=blend(color,blush,.26);
  if(role==='ear'&&x[2]>.22&&x[1]<.5)color=blend(color,blush,.16);
  if(role==='palm'&&x[2]>.15&&x[1]<-.1)color=blend(color,shadow,.12);
  push(out,a,b,c,color);push(out,a,c,d,color);
 }
}
function tube(out,p,role,tone){
 const pts=p.points,n=pts?.length/2;
 if(!Number.isInteger(n)||n<6||n>12||!pts.every(finite))return;
 const base=rgb(tone.base),shadow=rgb(tone.shadow),knuckle=rgb(tone.knuckle),light=rgb(tone.light);
 for(let i=0;i<n;i++){
  const next=(i+1)%n;
  let color=shade(base,.92+.1*Math.cos(i*2*Math.PI/n+.4));
  if(role==='finger'&&(i===1||i===2))color=blend(color,knuckle,.3);
  if(role==='neck'||role==='shin')color=blend(color,i>n/2?shadow:light,.07);
  push(out,pts[i],pts[n+i],pts[n+next],color);
  push(out,pts[i],pts[n+next],pts[next],color);
 }
}
function polygons(parts){
 if(!Array.isArray(parts))return[];
 const out=[],tone=TONES[current];let count=0;
 for(const p of parts){
  const role=skinRole(p);
  if(!role)continue;
  count++;
  if(p.points?.length===36)ellipse(out,p,role,tone);
  else tube(out,p,role,tone);
 }
 last={parts:count,triangles:out.length,style:current};return out;
}
function select(tone){
 if(!TONES[tone])return{ok:false,reason:'unknown-tone'};
 current=tone;
 try{localStorage.setItem(KEY,JSON.stringify({version:1,tone:current}))}catch(_){}
 if(ui){
  for(const b of ui.querySelectorAll('button[data-skin-tone]'))b.setAttribute('aria-pressed',String(b.dataset.skinTone===tone));
  const s=ui.querySelector('#astral-d16t-status');if(s)s.textContent=tr('Iho: ','Skin: ')+TONES[tone][document.documentElement.lang==='en'?'en':'fi'];
 }
 document.dispatchEvent(new CustomEvent('astral:d16s-style',{detail:{skinTone:tone}}));
 return{ok:true,tone};
}
function install(){
 if(installed)return true;
 const panel=document.getElementById('astral-d16s-panel');
 if(!panel)return false;
 const css=document.createElement('style');css.id='astral-d16t-css';
 css.textContent='#astral-d16t-skin{border-top:1px solid #978777;margin:10px 0;padding-top:8px;font-size:12px}#astral-d16t-skin strong{display:block;margin-bottom:5px}#astral-d16t-buttons{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}#astral-d16t-buttons button{min-height:40px;font-size:11px;padding:5px 3px;white-space:normal}#astral-d16t-buttons button[aria-pressed=true]{outline:2px solid #ffe0a1;outline-offset:-3px}#astral-d16t-status{display:block;font-size:11px;margin-top:6px;color:#f5ddb4}';
 document.head.append(css);
 ui=document.createElement('section');ui.id='astral-d16t-skin';
 const title=document.createElement('strong');title.textContent=tr('Ihon tekstuuri','Skin texture');
 const buttons=document.createElement('div');buttons.id='astral-d16t-buttons';
 for(const [id,info] of Object.entries(TONES)){
  const b=document.createElement('button');b.type='button';b.dataset.skinTone=id;b.setAttribute('aria-pressed',String(id===current));
  b.textContent=tr(info.fi,info.en);b.addEventListener('click',()=>select(id));buttons.append(b);
 }
 const status=document.createElement('span');status.id='astral-d16t-status';status.setAttribute('role','status');
 status.textContent=tr('Iho: ','Skin: ')+TONES[current][document.documentElement.lang==='en'?'en':'fi'];
 ui.append(title,buttons,status);
 const close=panel.lastElementChild;if(close&&close.parentElement===panel)panel.insertBefore(ui,close);else panel.append(ui);
 installed=true;return true;
}
function boot(){
 if(install())return;
 if(observe)return;
 observe=new MutationObserver(()=>{if(install()){observe.disconnect();observe=null;}});
 observe.observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.AstralAssistantSkinD16T=Object.freeze({
 version:'D16T',style:tintParts,polygons,select,install,tones:()=>Object.keys(TONES),
 status:()=>({installed,style:current,...last})
});
})();