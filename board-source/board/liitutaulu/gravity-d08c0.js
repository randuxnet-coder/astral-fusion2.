/* ASTRAL D08c0 · deterministic scene gravity and carried-object constraints.
 * Scene units are illustrative (~metres); this is NOT a rigid-body physics engine.
 * No independent WebGL canvas, geometry store or background simulation clock. */
(()=>{'use strict';
if(window.AstralGravityD08c0)return;
const DEFAULT_G=9.81,DEFAULT_GROUND=-.55,MAX_TIME=120;
const actorLimit=()=>window.AstralAnimationBridge?.previewActorCapacity||12;
const locomotion=new Set(['hop','jump','walk','run','orbit','cityflight','fly']);
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const short=s=>typeof s==='string'&&s.length>0&&s.length<=210;
const cleanNumber=(x,base,min,max)=>Number.isFinite(x)?Math.round(clamp(x,min,max)*1000)/1000:base;
const validPoint=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
function cleanPhysics(value){
 if(!value||value.body!=='dynamic'||!Number.isFinite(value.releaseAt))return null;
 return {body:'dynamic',releaseAt:cleanNumber(value.releaseAt,0,0,MAX_TIME),
  groundY:cleanNumber(value.groundY,DEFAULT_GROUND,-12,12),
  gravity:cleanNumber(value.gravity,DEFAULT_G,0.2,20),
  velocityY:cleanNumber(value.velocityY,0,-4,4)};
}
function released(time,previous,options){
 if(!Number.isFinite(time))return null;
 const old=cleanPhysics(previous)||{};
 return cleanPhysics({body:'dynamic',releaseAt:time,
  groundY:options?.groundY??old.groundY??DEFAULT_GROUND,
  gravity:options?.gravity??old.gravity??DEFAULT_G,
  velocityY:options?.velocityY??0});
}
function still(entry){
 if(!entry||typeof entry!=='object')return false;
 return !!entry.attachment||!!cleanPhysics(entry.physics);
}
function prepare(entries,time){
 if(!Array.isArray(entries)||entries.length>actorLimit())return [];
 return entries.map(entry=>{
  if(!entry||!short(entry.id))return entry;
  const a=window.AstralAttachmentD08a?.cleanAttachment?.(entry.attachment,entry.id)||null;
  const falling=!a&&!!cleanPhysics(entry.physics)&&time>=entry.physics.releaseAt;
  const contained=a?.mode==='inside',carried=!!a;
  const preventTravel=contained||falling||(carried&&locomotion.has(entry.clip));
  if(!preventTravel)return entry;
  const e={...entry};
  if(locomotion.has(e.clip))e.clip='idle';
  if(contained||falling){e.jointTracks=[];e.motion={...(e.motion||{}),enabled:false};}
  else if(e.motion?.enabled)e.motion={...e.motion,enabled:false};
  e.followRoute=false;
  // Prevent cached scene-travel offsets from simulating a hop after being picked up.
  e.start=0;
  return e;
 });
}
function falling(time,physics){
 const p=cleanPhysics(physics);if(!p||!Number.isFinite(time)||time<p.releaseAt)return 0;
 const dt=time-p.releaseAt;
 return p.velocityY*dt-0.5*p.gravity*dt*dt;
}
function apply(entries,getParts,time){
 if(!Array.isArray(entries)||entries.length>actorLimit()||typeof getParts!=='function'||!Number.isFinite(time))return{ok:false,reason:'input'};
 let free=0,grounded=0,attached=0;
 for(const entry of entries){
  if(!entry||!short(entry.id))continue;
  const a=window.AstralAttachmentD08a?.cleanAttachment?.(entry.attachment,entry.id);
  if(a){attached++;continue;} // socket wins over any gravity impulse
  const p=cleanPhysics(entry.physics);
  if(!p||time<p.releaseAt)continue;
  const parts=getParts(entry.id);
  if(!Array.isArray(parts)||parts.length>200||parts.some(s=>!Array.isArray(s.points)))continue;
  let bottom=Infinity,count=0;
  for(const part of parts)for(const pt of part.points){
   if(!validPoint(pt))return {ok:false,reason:'XYZ'};
   bottom=Math.min(bottom,pt[1]);count++;
  }
  if(!count||count>12000)continue;
  const dy=Math.max(falling(time,p),p.groundY-bottom);
  if(bottom+dy<=p.groundY+1e-8)grounded++;
  if(!Number.isFinite(dy)||Math.abs(dy)>100)continue;
  for(const part of parts)part.points=part.points.map(pt=>[pt[0],+(pt[1]+dy).toFixed(8),pt[2]]);
  free++;
 }
 return{ok:true,free,grounded,attached};
}
function secureHat(plan,ids,sockets){
 const S=window.AstralSequencerD08b;
 if(!S||!plan||!short(ids?.hat)||!short(ids?.magician)||!short(sockets?.head)||!short(sockets?.leftHand))return plan;
 let clean=S.sanitize(plan);if(!clean)return null;
 const head={parentId:ids.magician,socketId:sockets.head,mode:'hold',offset:[0,.35,0]};
 const hand={parentId:ids.magician,socketId:sockets.leftHand,mode:'hold',offset:[0,0,0]};
 function add(section,at,attachment){
  const target=clean.sections.find(s=>s.id===section);
  if(!target)return;
  target.events.push({kind:'attach',at,targetId:ids.hat,attachment});
 }
 // Sequence is deterministic even when seeking directly into the show.
 add('intro',0,head); // hat on magician's head until picked up at .6 s
 add('travel',.1,head); // properly returned to head during walk
 add('reveal',.1,hand); // taken off again for the trick
 add('bow',.2,head); // head still supports hat during the bow
 const bow=clean.sections.find(s=>s.id==='bow');
 const drop=bow?.events?.find(e=>e.kind==='detach'&&e.targetId===ids.rabbit);
 if(drop)drop.position=[-.58,.35,.15]; // released above the stage, falling to floor
 return S.sanitize(clean);
}
function render(parent,ctx){
 const root=document.createElement('details');root.className='anim-roles';
 const h=document.createElement('summary');h.textContent=tr('🌍 Painovoima ja tuet','🌍 Gravity and supports');root.append(h);
 const info=document.createElement('p');info.className='anim-note';
 info.textContent=tr('Vapaa esine putoaa lattialle. Päähän tai käteen kiinnitetty esine pysyy kiinnityspisteessään. Hatussa oleva pupu ei loiki.','Loose objects fall to the floor. Head/hand attachments stay put. A rabbit inside a hat cannot hop.');root.append(info);
 const button=(fi,en,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=tr(fi,en);b.onclick=fn;return b;};
 const row=document.createElement('div');row.className='astral-play-row';
 const e=ctx.entry?.(),p=cleanPhysics(e?.physics);
 row.append(button('⬇ Pudota valittu','⬇ Drop selected',()=>ctx.drop?.()),button('📍 Pysäytä painovoima','📍 Pin in place',()=>ctx.pin?.()));
 if(!e){for(const b of row.querySelectorAll('button'))b.disabled=true;}
 root.append(row);
 const status=document.createElement('p');status.className='anim-note';status.textContent=p?
  tr('Painovoima käytössä · lattia ','Gravity enabled · floor ')+p.groundY.toFixed(2):
  tr('Valittu kohde liikkuu tällä hetkellä animaatiolla tai kiinnityksellä.','Selected actor is driven by animation or attachment.');
 root.append(status);parent.append(root);
}
window.AstralGravityD08c0=Object.freeze({version:'D08c0',DEFAULT_G,DEFAULT_GROUND,cleanPhysics,released,still,prepare,falling,apply,secureHat,render});
})();