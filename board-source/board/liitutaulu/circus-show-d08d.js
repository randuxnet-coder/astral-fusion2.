/* ASTRAL / FUSION 2 D08d — floor-supported door walk, parented props, and real XYZ audience.
 * Works after the ordinary Astral animation/constraints pass on frame-local part copies.
 * Geometry/source strokes, the camera, WebGL canvas and saved timeline remain shared. */
(()=>{'use strict';
if(window.AstralCircusShowD08d)return;
const PI=Math.PI,TAU=2*PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const smooth=u=>{const t=clamp(u,0,1);return t*t*(3-2*t);};
let tent=null,timeline=null,last={time:0,doorValid:false,magicianInside:false,audience:0,walkBlocked:null};
function configure(circus,sections){tent=window.AstralTentD08c1?.cleanTent?.(circus)||null;timeline=sections||null;return!!tent;}
function span(data,id){
 let start=0;for(const item of data?.sections||[]){
  if(item?.id===id)return{start,end:start+item.duration,duration:item.duration};
  start+=Number.isFinite(item?.duration)?item.duration:0;
 }return null;
}
function doorPath(data){
 const t=window.AstralTentD08c1?.cleanTent?.(data);if(!t)return null;
 // D08c1's door sectors are 4,5,6 of 20, so 5.5 is their center.
 const angle=5.5*TAU/20;
 return [1.38,.97,.18].map(rad=>[
  +(t.center[0]+t.radius*rad*Math.cos(angle)).toFixed(6),
  +(t.center[1]+.32).toFixed(6),
  +(t.center[2]+t.radius*rad*Math.sin(angle)).toFixed(6)
 ]);
}
function clearance(parts,top=.78){
 const points=parts.flatMap(p=>p.points||[]).filter(valid);
 if(!points.length)return{ok:false,why:'parts'};
 const min=Math.min(...points.map(p=>p[1])),max=Math.max(...points.map(p=>p[1]));
 return{ok:max-min<=top-.01,height:max-min,headroom:top-(max-min)};
}
function walkPermission(data,parts){
 const T=window.AstralTentD08c1,p=doorPath(data);if(!p||!T)return{ok:false,reason:'tent'};
 // A real character must fit under the same lintel that is present in the polygons.
 const fit=clearance(parts);if(!fit.ok)return{ok:false,reason:'headroom',height:fit.height};
 const route=T.allowRoute(data,p,{assetTag:'magician'},false);
 if(!route?.ok)return{ok:false,reason:route?.reason||'wall'};
 return{ok:true,path:p,headroom:fit.headroom};
}
function center(parts){const pts=parts.flatMap(p=>p.points||[]).filter(valid);if(!pts.length)return null;
 const value=[0,0,0];for(const p of pts)for(let i=0;i<3;i++)value[i]+=p[i]/pts.length;return value;}
function translate(parts,offset){for(const part of parts)part.points=part.points.map(p=>p.map((v,i)=>v+offset[i]));}
function walkTarget(data,sections,at){
 const travel=span(sections,'travel'),path=doorPath(data);if(!travel||!path||!Number.isFinite(at))return null;
 let progress=clamp((at-travel.start)/travel.duration,0,1),i=progress<.6?0:1;
 let u=i===0?progress/.6:(progress-.6)/.4;
 u=smooth(u);const a=path[i],b=path[i+1];
 return{point:a.map((n,j)=>n+(b[j]-n)*u),phase:progress<=0?'outside':progress>=1?'inside':i===0?'approach':'entering',progress,span:travel};
}
function parentedWith(entries,rootId){
 const ids=new Set([rootId]);
 for(let k=0;k<entries.length;k++){
  let changed=false;
  for(const e of entries)if(e?.attachment?.parentId&&ids.has(e.attachment.parentId)&&!ids.has(e.id)){
   ids.add(e.id);changed=true;
  }
  if(!changed)break;
 }
 return ids;
}
function moveMagician(entries,getParts,time){
 if(!tent||!timeline||!Array.isArray(entries)||typeof getParts!=='function'||!Number.isFinite(time))return{ok:false,reason:'scene'};
 const mag=entries.find(e=>e?.assetTag==='magician');const target=walkTarget(tent,timeline,time);
 if(!mag||!target)return{ok:false,reason:'actor-or-section'};
 const parts=getParts(mag.id)||[],world=center(parts),route=walkPermission(tent,parts);
 if(!world||!route.ok){last={...last,time,walkBlocked:route.reason||'parts',doorValid:false};return{ok:false,reason:route.reason||'parts'};}
 const lowest=Math.min(...parts.flatMap(p=>p.points||[]).map(p=>p[1]));
 // Follow the verified door centerline while keeping feet on the stage floor.
 const delta=[target.point[0]-world[0],tent.center[1]-lowest,target.point[2]-world[2]];
 const attached=parentedWith(entries,mag.id);
 for(const e of entries)if(attached.has(e.id)){const own=getParts(e.id);if(Array.isArray(own)&&own.length)translate(own,delta);}
 last={...last,time,magicianInside:target.phase==='inside',doorValid:true,walkBlocked:null,walkPhase:target.phase};
 return{ok:true,phase:target.phase,progress:target.progress,delta,attached:attached.size};
}
function line(name,pts,color){return{name,points:pts,edges:pts.slice(1).map((_,i)=>[i,i+1]),shape:'line',color,width:.004};}
function audienceParts(index=0){
 const clothes=['#537fa3','#a2697a','#5b987d','#baa066'],skin='#e7c6a7',cloth=clothes[index%clothes.length];
 const head=[];for(let i=0;i<=12;i++){const a=i*TAU/12;head.push([.075*Math.cos(a),.31+.075*Math.sin(a),0]);}
 return[
  line('Yleisön pää',head,skin),
  line('Yleisön vartalo',[[0,.25,0],[0,.11,0]],cloth),
  line('Yleisön selkä',[[0,.16,0],[-.04,.09,0]],cloth),
  line('Yleisön vasen käsivarsi',[[-.025,.23,0],[-.10,.14,.01],[-.13,.11,.02]],cloth),
  line('Yleisön oikea käsivarsi',[[.025,.23,0],[.10,.14,.01],[.13,.11,.02]],cloth),
  line('Yleisön vasen jalka',[[-.027,.11,0],[-.052,0,.02]],cloth),
  line('Yleisön oikea jalka',[[.027,.11,0],[.052,0,.02]],cloth)
 ];
}
function audiencePosition(data,index){
 const t=window.AstralTentD08c1?.cleanTent?.(data);if(!t)return null;
 const angles=[2.75,3.55,4.35,5.15],a=angles[clamp(Math.floor(Number(index)||0),0,3)];
 return [t.center[0]+t.radius*.60*Math.cos(a),t.center[1],t.center[2]+t.radius*.60*Math.sin(a)].map(n=>+n.toFixed(6));
}
function afterAudience(entries,getParts,time){
 if(!tent||!Array.isArray(entries)||typeof getParts!=='function')return{ok:false};
 let count=0;const state=window.AstralTentD08c1?.state?.(),burn=state?.openedAt;
 for(const e of entries){if(e?.assetTag!=='audience')continue;
  const idx=clamp(Number(e.audienceIndex)||0,0,3),parts=getParts(e.id)||[];
  if(!parts.length)continue;
  const at=audiencePosition(tent,idx),now=center(parts);if(!at||!now)continue;
  const lowest=Math.min(...parts.flatMap(p=>p.points).map(p=>p[1]));
  translate(parts,[at[0]-now[0],tent.center[1]-lowest,at[2]-now[2]]);
  const active=Number.isFinite(burn)&&time>=burn+.4,amp=active?clamp((time-burn-.4)/.6,0,1)*.065:0;
  for(const p of parts)if(/käsivarsi|arm/i.test(p.name||'')){
   const wave=amp*(1+.45*Math.sin(time*9+idx*2));
   p.points=p.points.map((q,i)=>[q[0],q[1]+(i?wave:0),q[2]]);
  }
  count++;
 }
 last={...last,audience:count};return{ok:true,audience:count};
}
function status(){return{...last};}
function render(parent,ctx){
 const details=document.createElement('details');details.className='anim-roles';
 const sum=document.createElement('summary');sum.textContent=tr('🎭 Yleisö ja oven kautta kulku','🎭 Audience and entrance route');details.append(sum);
 const info=document.createElement('p');info.className='anim-note';
 info.textContent=tr('Taikurin reitti kulkee telttakankaan aidosta oviaukosta. Sama hattu ja pupu seuraavat mukana. Yleisö on muokattavaa XYZ-geometriaa.',
 'Magician walks through the real doorway. Hat and rabbit remain parented. Audience is editable XYZ geometry.');details.append(info);
 const button=document.createElement('button');button.type='button';button.textContent=tr('＋ Lisää kolme katsojaa','＋ Add three spectators');button.onclick=()=>ctx.addAudience?.();details.append(button);
 const note=document.createElement('p');note.className='anim-note';
 const state=status();note.textContent=(state.walkBlocked?tr('Sisäänmeno estetty: ','Entrance blocked: ')+state.walkBlocked:
 state.doorValid?tr('Oven reitti tarkistettu.','Door route checked.'):tr('Luo sirkusesitys reitin testaamiseksi.','Create the circus show to check the route.'));
 details.append(note);parent.append(details);
}
window.AstralCircusShowD08d=Object.freeze({version:'D08d',configure,span,doorPath,walkTarget,clearance,walkPermission,
 audienceParts,audiencePosition,parentedWith,moveMagician,afterAudience,status,render});
})();