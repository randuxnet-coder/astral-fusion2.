/* ASTRAL D16S – procedurally textured 3D outfit for the existing articulated assistant.
 * All material triangles are generated from the current animated XYZ geometry,
 * never modify source strokes, joints, hands, or the saved animator. */
(()=>{'use strict';
if(window.AstralAssistantOutfitD16S)return;
const KEY='astral.d16s.outfit.v1',tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const PALETTES=Object.freeze({
 classic:{fi:'Klassinen taikuri',en:'Classic magician',top:'#69438c',skirt:'#b39ad7',hip:'#8e5ca4',gold:'#e9bb67',hair:'#603b53',hairHi:'#aa7688',shoe:'#302839',hosiery:'#bcb0d4'},
 gala:{fi:'Juhla-asu',en:'Gala outfit',top:'#552b78',skirt:'#9b72ad',hip:'#7a4c96',gold:'#f3d59a',hair:'#432b3b',hairHi:'#b58473',shoe:'#211d31',hosiery:'#d3c0d9'},
 mystic:{fi:'Tumma mystinen',en:'Dark mystic',top:'#25365a',skirt:'#455179',hip:'#31476b',gold:'#b7c2da',hair:'#29263c',hairHi:'#726d8f',shoe:'#1f2330',hosiery:'#39455e'},
 fairy:{fi:'Vaalea satumainen',en:'Light fairytale',top:'#b592c9',skirt:'#eed8ed',hip:'#c5a2d6',gold:'#f2c981',hair:'#986c66',hairHi:'#d5a69a',shoe:'#705c87',hosiery:'#e0c7eb'}
});
let key='classic',ui=null,ready=false,last={style:'classic',triangles:0},loader=null;
try{const x=JSON.parse(localStorage.getItem(KEY)||'null');if(x?.version===1&&PALETTES[x.style])key=x.style;}catch(_){}
const palette=()=>PALETTES[key],n3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,k)=>a.map(v=>v*k);
const norm=a=>scale(a,1/(Math.hypot(...a)||1)),avg=a=>a.reduce((s,p)=>add(s,p),[0,0,0]).map(v=>v/a.length);
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const shade=(c,k)=>c.map(v=>Math.min(1,Math.max(0,v*k)));
function role(p){
 const name=String(p.name||'');
 if(!name.endsWith(' · D16L'))return null;
 if(/^Vartalo ·/.test(name))return 'top';
 if(/^Lantio ·/.test(name))return 'hip';
 if(/^Hame ·/.test(name))return 'skirt';
 if(/olkavarsi ·/.test(name))return 'top';
 if(/reisi ·/.test(name))return 'hosiery';
 if(/juhlakengän kärki|kengän korko/.test(name))return 'shoe';
 if(/Hiusten yläosa|Hiusotsis|hiussuortuva/.test(name))return 'hair';
 return null;
}
function style(items){
 if(!Array.isArray(items))return items;
 const pal=palette();let changed=0;
 const out=items.map(item=>{
  const r=role(item);if(!r)return item;
  changed++;
  const color=r==='hair'&&/otsis|suortuva 2/.test(item.name)?pal.hairHi:pal[r];
  return {...item,color,width:Math.max(.007,Math.min(.018,Number(item.width)||.009))};
 });
 last={...last,style:key,styledParts:changed};
 return out;
}
function tri(list,a,b,c,col,alpha=1){
 if(!n3(a)||!n3(b)||!n3(c)||list.length>=2500)return;
 list.push({v:[a,b,c],c:col,a:alpha});
}
function ellipsoid(list,part,roleName,pal){
 const pts=part.points;
 if(pts?.length!==36||!pts.every(n3))return;
 const c=avg(pts),vx=sub(pts[0],c),vy=sub(pts[3],c),vz=sub(pts[15],c);
 const rx=Math.hypot(...vx),ry=Math.hypot(...vy),rz=Math.hypot(...vz);
 if(Math.min(rx,ry,rz)<.002||Math.max(rx,ry,rz)>15)return;
 const ux=norm(vx),uy=norm(vy),uz=norm(vz),N=roleName==='skirt'?16:12,M=8;
 const point=(theta,phi)=>{
  const a=add(scale(ux,rx*Math.sin(theta)*Math.cos(phi)),scale(uy,ry*Math.cos(theta)));
  return add(c,add(a,scale(uz,rz*Math.sin(theta)*Math.sin(phi))));
 };
 const base=rgb(pal[roleName]),gold=rgb(pal.gold);
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){
  const t0=Math.PI*j/M,t1=Math.PI*(j+1)/M,f0=2*Math.PI*i/N,f1=2*Math.PI*(i+1)/N;
  const p0=point(t0,f0),p1=point(t1,f0),p2=point(t1,f1),p3=point(t0,f1);
  const skirtTrim=roleName==='skirt'&&(j===6||j===2)&&i%2===0;
  const torsoSeam=(roleName==='top'||roleName==='hip')&&i%6===0&&j>0&&j<M-1;
  const hairStrand=roleName==='hair'&&i%3===0;
  const shoesGlint=roleName==='shoe'&&i%5===0&&j<5;
  const highlighted=skirtTrim||torsoSeam||hairStrand||shoesGlint;
  const color=skirtTrim||torsoSeam?gold:shade(base,(highlighted?1.14:.92)+.06*Math.cos(i*2.6+j*.8));
  tri(list,p0,p1,p2,color);tri(list,p0,p2,p3,color);
 }
}
function cylinder(list,part,roleName,pal){
 const pts=part.points,n=(pts?.length||0)/2;
 if(!Number.isInteger(n)||n<6||n>12||!pts.every(n3))return;
 const base=rgb(pal[roleName]),gold=rgb(pal.gold);
 for(let i=0;i<n;i++){
  const k=(i+1)%n,highlight=(roleName==='top'&&(i===0||i===n-1));
  const col=highlight?gold:shade(base,.93+.10*Math.cos(i*1.4));
  tri(list,pts[i],pts[n+i],pts[n+k],col,.96);
  tri(list,pts[i],pts[n+k],pts[k],col,.96);
 }
}
function polygons(items){
 if(!Array.isArray(items))return [];
 const faces=[],pal=palette();
 for(const item of items){
  const roleName=role(item);
  if(!roleName)continue;
  if(item.points?.length===36)ellipsoid(faces,item,roleName,pal);
  else if(['top','hair','hosiery','shoe'].includes(roleName))cylinder(faces,item,roleName,pal);
 }
 last={...last,style:key,triangles:faces.length};
 return faces;
}
function redraw(){
 document.dispatchEvent(new CustomEvent('astral:d16s-style',{detail:{style:key}}));
}
function choose(name){
 if(!PALETTES[name])return {ok:false,reason:'unknown-outfit'};
 key=name;
 try{localStorage.setItem(KEY,JSON.stringify({version:1,style:key}))}catch(_){}
 if(ui){
  for(const b of ui.querySelectorAll?.('button[data-style]')||[])b.setAttribute('aria-pressed',String(b.dataset.style===key));
  const status=ui.querySelector?.('#astral-d16s-status');
  if(status)status.textContent=tr('Asu: ','Outfit: ')+PALETTES[key][document.documentElement.lang==='en'?'en':'fi'];
 }
 redraw();return{ok:true,style:key};
}
function install(){
 if(ready)return true;
 const stage=document.getElementById('stage');
 if(!stage)return false;
 const css=document.createElement('style');css.id='astral-d16s-style';
 css.textContent='#astral-d16s{position:absolute;left:10px;top:clamp(155px,23dvh,220px);z-index:1550;color:#f8e7ca;font:13px/1.4 system-ui;max-width:calc(100% - 20px)}#astral-d16s[hidden],#astral-d16s-panel[hidden]{display:none!important}#astral-d16s button{border:1px solid #dbba89;border-radius:8px;padding:8px 10px;min-height:41px;background:#564075;color:#fff5e5;font:650 13px system-ui}#astral-d16s-toggle{box-shadow:0 3px 10px #0007}#astral-d16s-panel{margin-top:6px;background:#142e41f7;padding:11px;border:1px solid #ceac77;border-radius:11px;width:min(284px,calc(100vw - 34px));box-sizing:border-box;box-shadow:0 6px 18px #0009}#astral-d16s-themes{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:9px 0}#astral-d16s button[aria-pressed=true]{background:#9c7540}#astral-d16s small{display:block;line-height:1.4;margin-top:4px;color:#e6d3b0}#astral-d16s-status{display:block;margin-top:7px;color:#e4d09b}';
 document.head.append(css);
 ui=document.createElement('section');ui.id='astral-d16s';ui.hidden=true;
 const toggle=document.createElement('button');toggle.id='astral-d16s-toggle';toggle.type='button';toggle.textContent=tr('🎨 Asusteet','🎨 Outfits');toggle.setAttribute('aria-expanded','false');
 const panel=document.createElement('div');panel.id='astral-d16s-panel';panel.hidden=true;
 const title=document.createElement('strong');title.textContent=tr('Apulaisen asut','Assistant outfits');
 const help=document.createElement('small');help.textContent=tr('Valitse asu. Värilliset kankaat ja koristesaumat seuraavat alkuperäisiä 3D-osia myös animaatiossa.','Choose an outfit. Cloth and trims follow the original animated 3D parts.');
 const buttons=document.createElement('div');buttons.id='astral-d16s-themes';
 for(const [id,p] of Object.entries(PALETTES)){
  const b=document.createElement('button');b.type='button';b.dataset.style=id;b.textContent=tr(p.fi,p.en);b.setAttribute('aria-pressed',String(id===key));b.addEventListener('click',()=>{choose(id);panel.hidden=true;toggle.setAttribute('aria-expanded','false')});buttons.append(b);
 }
 const status=document.createElement('span');status.id='astral-d16s-status';status.setAttribute('role','status');status.textContent=tr('Asu: ','Outfit: ')+palette()[document.documentElement.lang==='en'?'en':'fi'];
 const close=document.createElement('button');close.type='button';close.textContent=tr('Sulje','Close');close.addEventListener('click',()=>{panel.hidden=true;toggle.setAttribute('aria-expanded','false')});
 panel.append(title,help,buttons,status,close);
 toggle.addEventListener('click',()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden))});
 ui.append(toggle,panel);
 for(const e of ['pointerdown','pointermove','pointerup','touchstart','click'])ui.addEventListener(e,event=>event.stopPropagation());
 stage.append(ui);
 const visibility=()=>{
  const active=document.body.id==='astral-3d-active'&&!!window.AstralBoard3D?.getStatus?.().active;
  ui.hidden=!active;
  if(!active){panel.hidden=true;toggle.setAttribute('aria-expanded','false')}
 };
 const observer=new MutationObserver(visibility);observer.observe(document.body,{attributes:true,attributeFilter:['id']});
 ready=true;visibility();redraw();return true;
}
function boot(){
 if(install())return;
 if(loader)return;
 loader=new MutationObserver(()=>{if(install()){loader.disconnect();loader=null}});
 loader.observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.AstralAssistantOutfitD16S=Object.freeze({version:'D16S',style,polygons,choose,install,palettes:()=>Object.keys(PALETTES),status:()=>({ready,...last,style:key})});
})();