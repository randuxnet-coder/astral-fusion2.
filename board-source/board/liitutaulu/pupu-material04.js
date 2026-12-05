/* Astral PUPU-04 — deterministic grouped 3D fur detail and material accents.
 * These are real XYZ strand curves, not UV image textures. The current shared
 * renderer is vertex-colour based and has no UV sampler; true texture maps need
 * a later renderer extension and are not claimed here.
 */
(()=>{'use strict';
if(window.AstralPupuMaterials04)return;
const FI=document.documentElement.lang!=='en',tr=(fi,en)=>FI?fi:en;
const COLORS=['#f5f0e7','#d8d1c7','#e7d8cb'];
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.hypot(...a)||1,unit=a=>mul(a,1/norm(a));
const round=p=>p.map(v=>+v.toFixed(5));
function rng(seed){let x=seed>>>0;return()=>{x=(1664525*x+1013904223)>>>0;return x/4294967296;};}
function build(options={}){
 const body=options.body||window.AstralPupuBody03?.build?.();if(!body)throw Error('PUPU-03 is not loaded');
 const eligible=body.surfaceParts.filter(p=>['fur','furLight'].includes(p.pupuMaterial));
 const totalEdges=eligible.reduce((n,p)=>n+p.edges.length,0);
 const maxStrands=Math.max(80,Math.min(900,Number(options.maxStrands)||480));
 const stride=Math.max(1,Math.ceil(totalEdges/maxStrands)),random=rng(24011);
 const groups=COLORS.map((color,i)=>({plane:1,shape:'line',name:tr('Turkin yksityiskohta ','Fur detail ')+(i+1),
  color,width:.0022,points:[],edges:[],pupuMaterial04:'fur-strands',
  metadata:{role:'pupu-procedural-fur',editableXYZ:true,nonPhysical:true,material:'fur'}}));
 let visited=0,strands=0;
 for(let pi=0;pi<eligible.length;pi++){
  const part=eligible[pi],centroid=mul(part.points.reduce((a,p)=>add(a,p),[0,0,0]),1/part.points.length);
  for(let ei=0;ei<part.edges.length;ei++){
   if(visited++%stride)continue;
   const [ia,ib]=part.edges[ei],a=part.points[ia],b=part.points[ib],tangent=unit(sub(b,a));
   const t=.28+.44*random(),base=add(a,mul(sub(b,a),t));
   let outward=sub(base,centroid);outward=sub(outward,mul(tangent,dot(outward,tangent)));
   if(Math.hypot(...outward)<1e-5)outward=cross(tangent,Math.abs(tangent[1])<.9?[0,1,0]:[1,0,0]);
   outward=unit(outward);const lateral=unit(cross(outward,tangent));
   const len=.009+random()*.009,lean=(random()-.5)*.55;
   const p1=add(base,add(mul(outward,len*.55),mul(lateral,lean*len*.35)));
   const p2=add(base,add(mul(outward,len),mul(lateral,lean*len)));
   const bucket=random()<.70?0:random()<.65?1:2,g=groups[bucket],off=g.points.length;
   g.points.push(round(base),round(p1),round(p2));g.edges.push([off,off+1],[off+1,off+2]);strands++;
  }
 }
 const nonempty=groups.filter(g=>g.edges.length);
 return {groups:nonempty,strands,sourceParts:eligible.length,totalEdges,stride,
  validation:{finite:nonempty.every(g=>g.points.every(p=>p.length===3&&p.every(Number.isFinite))),
   edges:nonempty.every(g=>g.edges.every(e=>e.length===2&&e.every(i=>i>=0&&i<g.points.length))),
   bounded:nonempty.every(g=>g.points.length<=3200&&g.edges.length<=6000),
   uvTextureMaps:false,rendererMode:'vertex-colour'}};
}
function insert(){
 const bridge=window.AstralAnimationBridge;
 if(!window.AstralBoard3D?.getStatus?.().active)return{ok:false,reason:'open-3d-first'};
 if(!bridge?.insertCharacter||!window.AstralCity?.geometry)return{ok:false,reason:'native-3d-unavailable'};
 const model=build();
 if(!model.validation.finite||!model.validation.edges||!model.validation.bounded||!model.strands)
  return{ok:false,reason:'fur-validation'};
 const actor=bridge.insertCharacter(model.groups,tr('Pupun turkkidetaljit · PUPU-04','Rabbit fur details · PUPU-04'));
 if(!actor?.id)return{ok:false,reason:'insert-failed'};
 bridge.selectActor?.(actor.id);
 window.dispatchEvent(new CustomEvent('astral:pupu-materials-added',{detail:{actorId:actor.id,
  strands:model.strands,groups:model.groups.length,sourceParts:model.sourceParts}}));
 return{ok:true,actorId:actor.id,strands:model.strands,groups:model.groups.length,
  sourceParts:model.sourceParts,validation:model.validation};
}
function install(){
 if(document.getElementById('pupu-material04-card'))return true;
 const panel=document.getElementById('k04h-panel');if(!panel)return false;
 const card=document.createElement('section');card.id='pupu-material04-card';
 card.style.cssText='margin:10px 0;padding:10px;border:1px solid #d5b58d;border-radius:11px;background:#10273be8;color:#f5e8ce;font:13px/1.45 system-ui';
 const title=document.createElement('strong');title.textContent=tr('PUPU-04 · Turkki ja pintamateriaalit','PUPU-04 · Fur and surface materials');
 const desc=document.createElement('p');desc.textContent=tr('Luo ryhmitellyt 3D-turkkisäikeet ja materiaalien sävyerot. Huomaa: tämä ei ole vielä UV-kuvatekstuuri; nykyinen piirturi käyttää kärkipistevärejä.','Creates grouped 3D fur strands and material-tone variation. Note: this is not yet a UV image texture; the current renderer uses vertex colours.');
 desc.style.cssText='font-size:12px;color:#d5e0e8;margin:6px 0';
 const button=document.createElement('button');button.type='button';button.textContent=tr('Lisää pupun turkkidetaljit','Add rabbit fur details');
 button.style.cssText='width:100%;min-height:42px;border:1px solid #d5b58d;border-radius:8px;background:#5a463d;color:#fff2d6;padding:7px;font:650 13px system-ui';
 const status=document.createElement('p');status.setAttribute('role','status');status.style.cssText='font-size:12px;margin:6px 0 0;color:#f1d89c';
 button.addEventListener('click',()=>{const r=insert();status.textContent=r.ok?
  tr('Turkkidetaljit lisätty: ','Fur detail added: ')+r.strands+' '+tr('karvasäiettä.','fur strands.'):
  tr('Turkkia ei lisätty: ','Fur not added: ')+r.reason;});
 card.append(title,desc,button,status);panel.append(card);return true;
}
let tries=0;const timer=setInterval(()=>{if(install()||++tries>80)clearInterval(timer)},150);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
window.AstralPupuMaterials04=Object.freeze({version:'PUPU-04',build,insert,
 validate:()=>{const m=build();return{ok:m.strands>0&&m.validation.finite&&m.validation.edges&&m.validation.bounded,
  strands:m.strands,groups:m.groups.length,sourceParts:m.sourceParts,validation:m.validation};}});
})();