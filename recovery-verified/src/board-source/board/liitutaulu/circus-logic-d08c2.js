/* ASTRAL D08c2 — deterministic flying permissions, roof clearance and feet-first arrival.
 * Uses the original real XYZ actor parts. No separate scene, no new canvas or source mutation.
 * This is a bounded kinematic/contact pass, not a rigid-body simulation. */
(()=>{'use strict';
if(window.AstralCircusD08c2)return;
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);};
const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const center=parts=>{const n=parts.reduce((s,p)=>s+(p.points?.length||0),0);if(!n)return null;
 const out=[0,0,0];for(const p of parts)for(const q of p.points||[])for(let j=0;j<3;j++)out[j]+=q[j]/n;return out;};
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
let scene=null,last={time:0,blockedPigeons:0,landed:false,footY:null,dragonClearance:true};
function configure(value){scene=window.AstralTentD08c1?.cleanTent?.(value)||null;return !!scene;}
function isFlightAllowed(entry,name=''){
 const tag=entry?.assetTag,dragon=entry?.cityRole==='dragon'||String(entry?.id||'').startsWith('dragon:');
 if(tag==='pigeon'||dragon)return true;
 if(['rabbit','magician','hat'].includes(tag)||/jänö|rabbit|taikuri|magician|hattu|^hat$/i.test(String(name)))return false;
 return window.AstralTentD08c1?.capability?.(entry,name)==='fly';
}
function routePermission(index,opened){
 const tent=window.AstralTentD08c1;
 if(!scene||!tent||!opened)return{ok:false,reason:'hole-closed'};
 if(!Number.isInteger(index)||index<0||index>=3)return{ok:false,reason:'index'};
 const points=tent.pigeonRoute(scene,index);
 if(!Array.isArray(points)||points.length<3||points.some(p=>!validPoint(p)))return{ok:false,reason:'route'};
 const result=tent.allowRoute(scene,points,{assetTag:'pigeon'},true);
 return result?.ok?{ok:true,points}:{ok:false,reason:result?.reason||'fabric'};
}
const feetId=p=>/(?:fore|hind)[LR](?:foot|toe-?\d+)$/i.test(p.sourceId||'');
const legId=p=>/-(?:fore|hind)[LR](?:upper|lower|foot)$/.test(p.sourceId||'');
function lowestFeet(parts){
 const legs=parts.filter(feetId),basis=legs.length?legs:parts;
 const points=basis.flatMap(p=>p.points||[]).filter(validPoint);
 return points.length?Math.min(...points.map(x=>x[1])):null;
}
function rotate(q,pivot,axis,angle){
 const k=Math.hypot(...axis);if(k<1e-10)return q.slice();
 const n=axis.map(x=>x/k),v=q.map((x,i)=>x-pivot[i]),co=Math.cos(angle),si=Math.sin(angle);
 const cross=[n[1]*v[2]-n[2]*v[1],n[2]*v[0]-n[0]*v[2],n[0]*v[1]-n[1]*v[0]];
 const dot=n.reduce((sum,x,i)=>sum+x*v[i],0);
 return v.map((x,i)=>pivot[i]+x*co+cross[i]*si+n[i]*dot*(1-co));
}
function extendLegs(parts,alpha){
 const api=window.AstralDragonJoints;
 if(!api?.prepare||alpha<=0||!parts.some(legId))return false;
 // The native cityflight animates these leg joints to a tucked 62/28/-56 degree
 // pose on ephemeral part copies. Restore a standing pose without writing joints
 // or quaternions into the persistent original model.
 const copies=parts.map(p=>({...p,points:p.points}));
 let applied=0;
 for(const stem of ['foreL','foreR','hindL','hindR'])for(const [suffix,flight] of [['upper',62],['lower',28],['foot',-56]]){
  const name=stem+suffix,part=copies.find(p=>(p.sourceId||'').endsWith('-'+name));
  if(!part)continue;
  // The build-in flight pose was computed before this pass; transient points are
  // already at flight angle but original source jointDegrees is often zero.
  part.jointDegrees=flight;
  const next=flight*(1-alpha);
  let change=null;
  try{change=api.prepare(copies,name,next,rotate);}catch{}
  if(!change?.changes)continue;
  for(const x of change.changes)x.p.points=x.points;
  if(change.part)change.part.jointDegrees=change.next;
  applied++;
 }
 if(!applied)return false;
 for(let i=0;i<parts.length;i++)if(copies[i].points!==parts[i].points)parts[i].points=copies[i].points;
 return true;
}
function roofHeight(x,z){const r=Math.hypot(x-scene.center[0],z-scene.center[2]);
 return scene.center[1]+scene.eave+scene.rise*(1-r/scene.radius);}
function keepAboveIntactRoof(parts){
 if(!scene)return 0;
 let need=0;
 for(const part of parts)for(const q of part.points||[]){
  const r=Math.hypot(q[0]-scene.center[0],q[2]-scene.center[2]);
  if(r>scene.radius)continue;
  need=Math.max(need,roofHeight(q[0],q[2])+.06-q[1]);
 }
 if(need>0){for(const part of parts)part.points=part.points.map(q=>[q[0],q[1]+need,q[2]]);}
 return Math.max(0,need);
}
function stayAtRoost(parts,index){
 const home=window.AstralTentD08c1?.pigeonRoute?.(scene,index)?.[0],now=center(parts);
 if(!validPoint(home)||!validPoint(now))return false;
 const d=home.map((v,i)=>v-now[i]);
 for(const part of parts)part.points=part.points.map(q=>q.map((v,i)=>v+d[i]));
 return true;
}
function afterArrival(entries,getParts,time){
 if(!scene||!Array.isArray(entries)||typeof getParts!=='function'||!Number.isFinite(time))return{ok:false,reason:'scene'};
 const T=window.AstralTentD08c1,state=T?.state?.();
 if(!state?.enabled)return{ok:false,reason:'tent'};
 let blockedPigeons=0,allowPigeons=0;
 for(const e of entries){if(e?.assetTag!=='pigeon')continue;
  const index=Number(e.pigeonIndex)||0;
  const fly=isFlightAllowed(e),permission=routePermission(index,state.opened),moving=T.pigeonPosition(scene,index,time,state.openedAt)?.phase!=='perched';
  if(fly&&permission.ok){allowPigeons++;continue;}
  if(moving){const parts=getParts(e.id);if(parts?.length&&stayAtRoost(parts,index))blockedPigeons++;}
 }
 let landed=false,footY=null,clearance=true;
 const dragon=entries.find(e=>e&&(e.cityRole==='dragon'||String(e.id||'').startsWith('dragon:')));
 const burn=state.openedAt;
 if(dragon&&Number.isFinite(burn)&&time>=burn-2){
  const parts=getParts(dragon.id)||[];
  if(parts.length){
   if(time<burn){clearance=keepAboveIntactRoof(parts)===0;}
   else if(time>=burn+1.45){
    const alpha=smooth(burn+1.45,burn+3.10,time),contact=smooth(burn+2.05,burn+3.2,time);
    if(dragon.clip==='cityflight'||dragon.clip==='fly')extendLegs(parts,alpha);
    const foot=lowestFeet(parts);
    if(Number.isFinite(foot)){
     const floor=scene.center[1],correction=floor-foot;
     // Never sink a foot into the stage. Above-stage feet descend progressively.
     const shift=correction>0?correction:correction*contact;
     if(shift)for(const p of parts)p.points=p.points.map(q=>[q[0],q[1]+shift,q[2]]);
     footY=foot+shift;landed=contact>=1-1e-9;
    }
   }
  }
 }
 last={time,blockedPigeons,allowPigeons,landed,footY,dragonClearance:clearance,holeOpen:!!state.opened};
 return{ok:true,...last};
}
function status(){return {...last};}
function render(parent){
 const d=document.createElement('details');d.className='anim-note';
 const summary=document.createElement('summary');summary.textContent=tr('Lentoluvat ja laskeutuminen','Flight permissions and landing');d.append(summary);
 const p=document.createElement('p');const st=window.AstralTentD08c1?.state?.()||{};
 p.textContent=tr('Pupu: vain maa ja loikat · Kyyhkyt: lento aukon jälkeen · Lohikäärme: lento ja jalkakosketus. Aukko: ',
  'Rabbit: ground and hops · Pigeons: fly only after breach · Dragon: flight and foot contact. Opening: ')+
  (st.opened?tr('avoin','open'):tr('ehjä','closed'))+' · '+
  (last.landed?tr('lohikäärme maassa','dragon landed'):tr('laskeutuminen kesken','landing pending'));
 d.append(p);parent.append(d);
}
window.AstralCircusD08c2=Object.freeze({version:'D08c2',configure,isFlightAllowed,routePermission,
 lowestFeet,rotate,extendLegs,keepAboveIntactRoof,afterArrival,status,render});
})();