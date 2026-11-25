/* ASTRAL D08c1 — shared XYZ circus tent, truthful passages and flight capabilities.
 * The portal is a real gap in the existing WebGL polygon mesh. Birds are ordinary
 * Astral XYZ actors; their per-frame motion is deterministic, not baked into strokes.
 * This is a scene-level kinematic/navigation guard, not full rigid-body CFD/fire. */
(()=>{'use strict';
if(window.AstralTentD08c1)return;
const N=20,TAU=Math.PI*2,MAX_PIGEONS=3;
const DEFAULT=Object.freeze({enabled:true,center:[1.25,-.55,-.88],radius:.89,eave:.82,rise:.76,manualBurnAt:null});
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<20);
const copy=p=>p.slice();
function cleanTent(data){
 if(!data||data.enabled!==true)return null;
 const c=finite(data.center)?data.center.map((x,i)=>+(clamp(x,i===1?-2:-8,i===1?2:8)).toFixed(4)):copy(DEFAULT.center);
 return {enabled:true,center:c,radius:Number.isFinite(data.radius)?clamp(data.radius,.55,1.5):DEFAULT.radius,
  eave:Number.isFinite(data.eave)?clamp(data.eave,.6,1.6):DEFAULT.eave,
  rise:Number.isFinite(data.rise)?clamp(data.rise,.4,1.4):DEFAULT.rise,
  manualBurnAt:Number.isFinite(data.manualBurnAt)?clamp(data.manualBurnAt,0,120):null};
}
const capability=(entry,actorName='')=>{
 const kind=entry?.assetTag||((entry?.cityRole==='dragon'||String(entry?.id||'').startsWith('dragon:'))?'dragon':/jänö|rabbit/i.test(actorName)?'rabbit':/taikuri|magician/i.test(actorName)?'magician':'generic');
 if(kind==='pigeon')return'fly';
 if(kind==='dragon')return'fly';
 if(kind==='rabbit'||kind==='magician'||kind==='hat')return'ground';
 return 'unspecified';
};
function canClip(entry,clip,actorName=''){
 const c=capability(entry,actorName);
 if(!['fly','cityflight'].includes(clip))return true;
 return c==='fly'||c==='unspecified';
}
function normalizeActors(entries,nameOf){
 return Array.isArray(entries)?entries.map(e=>{
  if(!e)return e;
  const cap=capability(e,nameOf?.(e.id)||'');
  if(cap==='ground'&&['fly','cityflight'].includes(e.clip))return{...e,clip:e.assetTag==='rabbit'?'hop':'idle',followRoute:false};
  return e;
 }):[];
}
function sector(angle){let a=angle%TAU;if(a<0)a+=TAU;return Math.floor(a*N/TAU)%N;}
const doorSector=k=>k>=4&&k<=6;
const holeSector=k=>k>=11&&k<=14;
function point(tent,r,angle,height){return[tent.center[0]+r*Math.cos(angle),tent.center[1]+height,tent.center[2]+r*Math.sin(angle)];}
function roofHeight(tent,x,z){const r=Math.hypot(x-tent.center[0],z-tent.center[2]);return tent.center[1]+tent.eave+tent.rise*(1-r/tent.radius);}
function portalPoint(data){const t=cleanTent(data)||DEFAULT,ang=12.5*TAU/N,r=t.radius*.70;
 return point(t,r,ang,t.eave+t.rise*(1-r/t.radius));}
function distanceXZ(q,t){return Math.hypot(q[0]-t.center[0],q[2]-t.center[2]);}
function circleIntersections(a,b,t){
 const ax=a[0]-t.center[0],az=a[2]-t.center[2],dx=b[0]-a[0],dz=b[2]-a[2];
 const A=dx*dx+dz*dz;if(A<1e-12)return[];
 const B=2*(ax*dx+az*dz),C=ax*ax+az*az-t.radius*t.radius,D=B*B-4*A*C;
 if(D<0)return[];return[(-B-Math.sqrt(D))/(2*A),(-B+Math.sqrt(D))/(2*A)].filter(u=>u>=0&&u<=1);
}
function classifyCrossing(data,a,b,kind='ground',opened=false){
 const t=cleanTent(data)||DEFAULT;
 if(!finite(a)||!finite(b))return{ok:false,via:'invalid'};
 const r1=distanceXZ(a,t),r2=distanceXZ(b,t);
 // Side walls are not permeable except at the actual lower doorway.
 if((r1<t.radius-1e-5)!==(r2<t.radius-1e-5)){
  const hits=circleIntersections(a,b,t);
  const u=hits.length?hits[0]:null;
  if(u===null)return{ok:false,via:'wall'};
  const q=a.map((v,i)=>v+(b[i]-v)*u),ang=Math.atan2(q[2]-t.center[2],q[0]-t.center[0]);
  if(doorSector(sector(ang))&&q[1]>=t.center[1]-.08&&q[1]<=t.center[1]+.77)return{ok:true,via:'door',point:q};
  if(q[1]<=t.center[1]+t.eave+.08)return{ok:false,via:'wall',point:q};
 }
 // Roof is a separate true surface. Search signed crossing against conical roof.
 let last=null,hit=null;
 for(let i=0;i<=80;i++){
  const u=i/80,q=a.map((v,j)=>v+(b[j]-v)*u),r=distanceXZ(q,t);
  if(r>t.radius+.001){last=null;continue;}
  const f=q[1]-roofHeight(t,q[0],q[2]);
  if(last&&f*last.f<=0){hit={q,u};break;}
  last={f,u};
 }
 if(hit){
  const q=hit.q,r=distanceXZ(q,t),ang=Math.atan2(q[2]-t.center[2],q[0]-t.center[0]);
  if(opened&&['fly','dragon','pigeon'].includes(kind)&&holeSector(sector(ang))&&r>=t.radius*.31&&r<=t.radius*.99)
   return{ok:true,via:'burned-hole',point:q};
  return{ok:false,via:'roof',point:q};
 }
 return{ok:true,via:'clear'};
}
function allowRoute(data,points,entry,opened=false){
 if(!Array.isArray(points)||points.length<2||points.some(p=>!finite(p)))return{ok:false,reason:'points'};
 const kind=capability(entry);
 for(let i=1;i<points.length;i++){
  const crossing=classifyCrossing(data,points[i-1],points[i],kind==='fly'?'fly':'ground',opened);
  if(!crossing.ok)return{ok:false,reason:crossing.via,segment:i-1};
  if(crossing.via==='burned-hole'&&kind!=='fly')return{ok:false,reason:'cannot-fly',segment:i-1};
 }
 return{ok:true};
}
function guardEntries(entries,getRoute){
 if(!scene||!Array.isArray(entries)||typeof getRoute!=='function')return entries;
 return entries.map(e=>{
  if(!e?.followRoute||!e.routeId)return e;
  const points=getRoute(e.routeId);
  if(!Array.isArray(points)||points.length<2)return e;
  const check=allowRoute(scene,points,e,state().opened);
  return check.ok?e:{...e,followRoute:false,navigationBlocked:check.reason};
 });
}
let scene=null,frame={time:0,openedAt:null};
function configure(next){scene=cleanTent(next);return!!scene;}
function setFrame(time,eventBurnAt=null){
 frame={time:Number.isFinite(time)?time:0,openedAt:Number.isFinite(eventBurnAt)?eventBurnAt:scene?.manualBurnAt??null};
 return state();
}
function state(){const opened=!!scene&&frame.openedAt!==null&&frame.time>=frame.openedAt;
 return{enabled:!!scene,opened,openedAt:frame.openedAt,time:frame.time,burning:opened&&frame.time-frame.openedAt<1.7};}
const triangle=(a,b,c,color)=>({v:[a,b,c],c:color});
function polygons(){
 if(!scene)return[];
 const t=scene,open=state().opened,fire=state().burning,faces=[];
 const stripes=[[.68,.20,.28],[.97,.78,.48],[.23,.41,.74],[.98,.85,.58]];
 for(let k=0;k<N;k++){
  const a=TAU*k/N,b=TAU*(k+1)/N,c=stripes[k%4];
  const g1=point(t,t.radius,a,0),g2=point(t,t.radius,b,0),u1=point(t,t.radius,a,t.eave),u2=point(t,t.radius,b,t.eave);
  if(doorSector(k)){
   const v1=point(t,t.radius,a,.78),v2=point(t,t.radius,b,.78);
   faces.push(triangle(v1,u1,u2,c),triangle(v1,u2,v2,c));
  }else{faces.push(triangle(g1,u1,u2,c),triangle(g1,u2,g2,c));}
  const tip=point(t,0,0,t.eave+t.rise);
  if(open&&holeSector(k)){
   // A real missing roof face; a glowing or charred rim remains in XYZ space.
   const mid1=point(t,t.radius*.3,a,t.eave+t.rise*.7),mid2=point(t,t.radius*.3,b,t.eave+t.rise*.7);
   faces.push(triangle(tip,mid1,mid2,[.22,.21,.22]));
   const edgeColor=fire?[1,.42,.05]:[.15,.13,.13],th=.037;
   const q1=point(t,t.radius*.31,a,t.eave+t.rise*.69),q2=point(t,t.radius*.95,a,t.eave+t.rise*.05);
   const p1=point(t,t.radius*.31,b,t.eave+t.rise*.69),p2=point(t,t.radius*.95,b,t.eave+t.rise*.05);
   faces.push(triangle(q1,q2,point(t,t.radius*.31+th,a,t.eave+t.rise*.69),edgeColor));
   faces.push(triangle(p1,p2,point(t,t.radius*.31+th,b,t.eave+t.rise*.69),edgeColor));
  }else faces.push(triangle(tip,u1,u2,c));
 }
 return faces;
}
const lerp=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
function pigeonParts(i=0){
 const color=i%2===1?'#c3ced2':'#e1ded8';
 function ellipsoid(name,center,radius,clr){const vertices=[],edges=[];for(let l=0;l<=6;l++){
  const v=Math.PI*l/6;for(let k=0;k<12;k++){
   const a=TAU*k/12;vertices.push([center[0]+radius[0]*Math.sin(v)*Math.cos(a),center[1]+radius[1]*Math.cos(v),center[2]+radius[2]*Math.sin(v)*Math.sin(a)]);
   if(l>0)edges.push([(l-1)*12+k,l*12+k]);if(k>0)edges.push([l*12+k-1,l*12+k]);
  }}return{name,points:vertices,edges,color:clr,shape:'line',width:.003};}
 function limb(name,points,clr=color){return{name,points,edges:points.slice(1).map((_,j)=>[j,j+1]),color:clr,shape:'line',width:.004};}
 return[
  ellipsoid('Kyyhkyn vartalo',[0,0,0],[.115,.077,.085],color),
  ellipsoid('Kyyhkyn pää',[.095,.065,0],[.061,.06,.057],color),
  limb('Kyyhkyn nokka',[[.15,.07,0],[.21,.055,0]],'#d5a15c'),
  limb('Kyyhkyn vasen siipi',[[0,.025,.03],[-.015,.09,.15],[.03,.08,.32]],'#a8b6cb'),
  limb('Kyyhkyn oikea siipi',[[0,.025,-.03],[-.015,.09,-.15],[.03,.08,-.32]],'#a8b6cb'),
  limb('Kyyhkyn pyrstö',[[-.095,0,0],[-.24,.045,.06],[-.24,.045,-.06],[-.095,0,0]],'#65788c')
 ];
}
function pigeonRoute(data,index=0){const t=cleanTent(data)||DEFAULT;
 const shift=(index-1)*.11,base=t.center;
 const inside=[base[0]+shift,base[1]+.42,base[2]-.04],portal=portalPoint(t);
 return [inside,lerp(inside,portal,.6),portal,
  [portal[0]-.65,portal[1]+.65,portal[2]-.60],
  [portal[0]-1.10,portal[1]+.98,portal[2]-1.17],
  [portal[0]-1.8,portal[1]+1.1,portal[2]-1.20]].map(p=>p.map(x=>+x.toFixed(5)));
}
function pigeonPosition(data,index,globalTime,burnAt){
 const points=pigeonRoute(data,index);
 if(!Number.isFinite(burnAt)||globalTime<burnAt)return{point:points[0],phase:'perched',progress:0};
 const start=burnAt+.55+index*.47;
 if(globalTime<start)return{point:points[0],phase:'perched',progress:0};
 const u=clamp((globalTime-start)/3.4,0,1),scaled=u*(points.length-1),i=Math.min(points.length-2,Math.floor(scaled));
 return{point:lerp(points[i],points[i+1],scaled-i),phase:u>=1?'outside':'flying',progress:u};
}
function applyPigeons(entries,getParts,time){
 if(!scene||!Array.isArray(entries)||typeof getParts!=='function')return{count:0};
 let count=0;
 for(const e of entries){if(e.assetTag!=='pigeon')continue;
  const idx=clamp(Number(e.pigeonIndex)||0,0,MAX_PIGEONS-1),target=pigeonPosition(scene,idx,time,frame.openedAt),parts=getParts(e.id);
  if(!Array.isArray(parts)||!parts.length)continue;
  const pts=parts.flatMap(p=>p.points||[]);if(!pts.length)continue;
  const center=[0,0,0];for(const p of pts)for(let j=0;j<3;j++)center[j]+=p[j]/pts.length;
  const offset=target.point.map((v,j)=>v-center[j]);
  const flap=target.phase==='flying'?Math.sin((time-(frame.openedAt||0))*17+idx)*.095:0;
  for(const part of parts){
   const wing=/siipi|wing/i.test(part.name||'');
   part.points=part.points.map(q=>[+(q[0]+offset[0]).toFixed(7),+(q[1]+offset[1]+(wing?flap:0)).toFixed(7),+(q[2]+offset[2]).toFixed(7)]);
  }
  count++;
 }
 return{count};
}
function dragonArrival(entries,getParts,time){
 if(!scene||frame.openedAt===null||time<frame.openedAt-2||!Array.isArray(entries)||typeof getParts!=='function')return{moving:false};
 const dragon=entries.find(e=>capability(e)==='fly'&&(e.cityRole==='dragon'||String(e.id).startsWith('dragon:')));
 if(!dragon)return{moving:false};
 const parts=getParts(dragon.id);if(!Array.isArray(parts)||!parts.length)return{moving:false};
 const center=scene.center,roof=portalPoint(scene),burn=frame.openedAt;
 const magician=entries.find(e=>e.assetTag==='magician'),magParts=magician?getParts(magician.id):null;
 const mpts=Array.isArray(magParts)?magParts.flatMap(p=>p.points||[]):[];
 const near=mpts.length?mpts.reduce((a,p)=>[a[0]+p[0]/mpts.length,a[1]+p[1]/mpts.length,a[2]+p[2]/mpts.length],[0,0,0]):[center[0],scene.center[1]+.65,center[2]];
 const stages=[
  {at:burn-2,point:[center[0]-1.70,center[1]+2.20,center[2]-1.70]},
  {at:burn-.20,point:[roof[0]-.38,roof[1]+.45,roof[2]-.40]},
  {at:burn+.40,point:[roof[0]+.07,roof[1]-.09,roof[2]+.07]},
  {at:burn+1.45,point:[center[0]+.06,center[1]+1.05,center[2]+.04]},
  {at:burn+3.2,point:[near[0]+.56,center[1]+.35,near[2]-.36]}
 ];
 let at=0;while(at<stages.length-2&&time>stages[at+1].at)at++;
 const p=stages[at],q=stages[at+1],u=clamp((time-p.at)/(q.at-p.at),0,1);
 const target=time>=stages.at(-1).at?stages.at(-1).point:lerp(p.point,q.point,u);
 const vertices=parts.flatMap(part=>part.points||[]);if(!vertices.length)return{moving:false};
 const origin=vertices.reduce((a,v)=>[a[0]+v[0]/vertices.length,a[1]+v[1]/vertices.length,a[2]+v[2]/vertices.length],[0,0,0]);
 const delta=target.map((v,i)=>v-origin[i]);
 for(const part of parts)part.points=part.points.map(v=>v.map((n,i)=>+(n+delta[i]).toFixed(7)));
 return{moving:true,phase:time<burn?'approach':time<burn+1.45?'through-hole':'landing',target};
}
function enforceCapabilities(entries,nameOf){return normalizeActors(entries,nameOf);}
function render(parent,ctx){
 const root=document.createElement('details');root.className='anim-roles';root.open=!!ctx.showOpen;
 const heading=document.createElement('summary');heading.textContent=tr('🎪 Sirkusteltta, lohikäärme ja kyyhkyt','🎪 Circus tent, dragon and pigeons');root.append(heading);
 const hint=document.createElement('p');hint.className='anim-note';hint.textContent=tr('Taikuri käyttää ovea. Lohikäärme polttaa kankaaseen todellisen aukon, josta kyyhkyt lentävät ulos. Pupu voi loikkia, muttei lentää.',
  'Magician uses the door. Dragon burns a real opening in the canvas; pigeons escape through it. Rabbit can hop but not fly.');root.append(hint);
 const actions=document.createElement('div');actions.className='astral-play-row';
 function button(fi,en,fn){const b=document.createElement('button');b.type='button';b.textContent=tr(fi,en);b.onclick=fn;return b;}
 actions.append(button('＋ Teltta ja 3 kyyhkyä','＋ Tent and 3 pigeons',()=>ctx.create?.()),button('🐉 Polta aukko','🐉 Burn opening',()=>ctx.burn?.()),button('▶ Koko sirkusesitys','▶ Full circus show',()=>ctx.show?.()));root.append(actions);
 const s=ctx.state?.()||{enabled:false};const info=document.createElement('p');info.className='anim-note';
 info.textContent=s.enabled?(s.opened?tr('Telttakankaassa on kulkukelpoinen aukko. Kyyhkyt voivat poistua.','The tent has a passable opening; pigeons can exit.'):
  tr('Kangas ehjä. Kyyhkyt odottavat teltan sisällä.','Canvas intact. Pigeons are waiting inside.')):tr('Telttaa ei vielä ole lisätty kohtaukseen.','No circus tent in the scene yet.');root.append(info);
 parent.append(root);
}
window.AstralTentD08c1=Object.freeze({version:'D08c1',MAX_PIGEONS,cleanTent,capability,canClip,normalizeActors,enforceCapabilities,
 classifyCrossing,allowRoute,guardEntries,portalPoint,pigeonParts,pigeonRoute,pigeonPosition,configure,setFrame,state,polygons,applyPigeons,dragonArrival,render});
})();