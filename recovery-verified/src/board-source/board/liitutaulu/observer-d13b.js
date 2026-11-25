/* ASTRAL D13b — one shared global time, one XYZ scene, multiple actual observers.
   Existing spectator #2 walks to center after D09 hat fall / D10 mount, looks
   at the real riding magician, occasionally at the grounded hat.
   D13a spectator #1 starts home only after #2 reaches the center.
   No duplicate actors, independent clocks, saved-geometry changes or canvases. */
(()=>{'use strict';
if(window.AstralObserverD13B)return;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const rad=d=>d*Math.PI/180,PI=Math.PI,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
const mix=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const move=(parts,d)=>{for(const p of parts)p.points=p.points.map(pt=>pt.map((v,i)=>v+d[i]))};
const center=parts=>{
 const v=[0,0,0];let n=0;
 for(const p of parts||[])for(const q of p.points||[]){
  if(!finite(q))continue;n++;for(let i=0;i<3;i++)v[i]+=q[i];
 }return n?v.map(a=>a/n):null;
};
const rotateY=(p,pivot,a)=>{
 const x=p[0]-pivot[0],z=p[2]-pivot[2];
 return[pivot[0]+x*Math.cos(a)+z*Math.sin(a),p[1],pivot[2]-x*Math.sin(a)+z*Math.cos(a)];
};
const rotateX=(p,pivot,a)=>{
 const y=p[1]-pivot[1],z=p[2]-pivot[2];
 return[p[0],pivot[1]+y*Math.cos(a)-z*Math.sin(a),pivot[2]+y*Math.sin(a)+z*Math.cos(a)];
};
const JOINTS=[
 {id:'root',fi:'Koko keho',en:'Root XYZ'},
 {id:'spine',fi:'Selkäranka',en:'Spine pitch'},
 {id:'neck',fi:'Niska',en:'Neck pitch'},
 {id:'neckYaw',fi:'Katseen vaakakääntö',en:'Neck yaw'},
 {id:'neckPitch',fi:'Katseen pystykääntö',en:'Neck tilt'},
 {id:'leftShoulder',fi:'Vasen olkapää',en:'Left shoulder'},
 {id:'rightShoulder',fi:'Oikea olkapää',en:'Right shoulder'},
 {id:'leftElbow',fi:'Vasen kyynärpää',en:'Left elbow'},
 {id:'rightElbow',fi:'Oikea kyynärpää',en:'Right elbow'},
 {id:'leftHip',fi:'Vasen lonkka',en:'Left hip'},
 {id:'rightHip',fi:'Oikea lonkka',en:'Right hip'},
 {id:'leftKnee',fi:'Vasen polvi',en:'Left knee'},
 {id:'rightKnee',fi:'Oikea polvi',en:'Right knee'}
];
const STEPS=[
 {id:'watch',fi:'Seuraa esitystä',from:-Infinity,to:0},
 {id:'stand',fi:'Nousee katsomosta',from:0,to:2},
 {id:'walk',fi:'Kävelee keskelle',from:2,to:8},
 {id:'settle',fi:'Pysähtyy keskelle',from:8,to:9},
 {id:'look',fi:'Seuraa taikuria lohikäärmeen selässä',from:9,to:Infinity}
];
const KEY='astral.motion.observer-d13b.v1',ACTOR_INDEX=1,MIN_MOUNT=4.25;
let enabled=false,prevHome=null,last=null,notice=null,samples=new Map(),configuredCircus=null;
try{const old=JSON.parse(localStorage.getItem(KEY)||'null');
 enabled=old?.enabled===true;prevHome=typeof old?.priorHome==='boolean'?old.priorHome:null;
}catch(_){}
function scene(){return window.AstralAnimator?.scene?.()||null}
function configure(circus){configuredCircus=circus||null;return!!configuredCircus}
function actor(entries){return entries?.find?.(e=>e?.assetTag==='audience'&&Number(e.audienceIndex)===ACTOR_INDEX)||null}
function track(globalTime){
 const hat=window.AstralHatInteractionD09?.status?.();
 const ride=window.AstralDragonRideD10?.status?.();
 if(!hat?.triggered||!hat.grounded||!ride?.active||!Number.isFinite(hat.elapsed))return null;
 const t=Number.isFinite(globalTime)?globalTime:scene()?.time;
 if(!Number.isFinite(t))return null;
 if(!configuredCircus&&!scene()?.circus)return null;
 const mountAt=t-hat.elapsed+MIN_MOUNT;
 return{hat,ride,start:mountAt};
}
function homeLocalTime(time){
 if(!enabled)return null;
 const live=track(time);
 // No separate home clock: spectator #1 waits until spectator #2 reaches center.
 if(!live)return 0;
 return clamp(time-(live.start+8),0,50);
}
function positionAt(circus,progress){
 const audience=window.AstralCircusShowD08d?.audiencePosition?.(circus,ACTOR_INDEX);
 const tent=window.AstralTentD08c1?.cleanTent?.(circus);
 if(!finite(audience)||!tent||!finite(tent.center))return null;
 const middle=[tent.center[0]+.07,tent.center[1],tent.center[2]+.08];
 return{start:audience,middle,point:mix(audience,middle,smooth(progress)),radius:tent.radius};
}
function stepAt(s){
 return s<0?STEPS[0]:STEPS.find(x=>s>=x.from&&s<x.to)||STEPS.at(-1);
}
function animationPose(parts,seconds,route,magician,hat){
 const core=window.AstralAudienceHomeD13?.testing;
 if(!core?.pose||!parts.length)return null;
 const step=stepAt(seconds),u=clamp((seconds-2)/6,0,1);
 const walkPose=step.id==='stand'?11+clamp(seconds,0,2):
  step.id==='walk'?13+clamp(seconds-2,0,6):
  step.id==='settle'?38.5:48.5;
 const point=step.id==='stand'?route.start:
  step.id==='walk'?positionAt(configuredCircus||scene()?.circus,u)?.point||route.start:route.middle;
 if(!finite(point))return null;
 const endWorld=center(magician);
 const hatWorld=center(hat);
 const onApproach=step.id==='stand'||step.id==='walk';
 const direction=onApproach?route.middle:endWorld||route.middle;
 const yaw=Math.atan2(direction[0]-point[0],direction[2]-point[2]);
 const posed=core.pose(parts,walkPose,point,yaw,point[1]);if(!posed)return null;
 let lookAt=null,lookKind='none',neckYaw=0,neckPitch=0;
 if(step.id==='settle'||step.id==='look'){
  const validHat=window.AstralHatInteractionD09?.status?.().grounded&&finite(hatWorld);
  // Brief glance at real grounded hat every ~6s. Rider is always the main target.
  const glance=validHat&&(seconds>=10)&&(seconds%6.0>=4.65&&seconds%6.0<5.5);
  lookAt=glance?hatWorld:endWorld;lookKind=glance?'hat':'magician';
  const head=parts.find(p=>/yleisön pää|audience head/i.test(p.name||''));
  const headCenter=head?center([head]):null;
  if(head&&finite(headCenter)&&finite(lookAt)){
   const delta=lookAt.map((v,i)=>v-headCenter[i]);
   const dist=Math.hypot(delta[0],delta[2]);
   const lookYaw=Math.atan2(delta[0],delta[2]);
   let offset=lookYaw-yaw;
   while(offset>PI)offset-=2*PI;while(offset<-PI)offset+=2*PI;
   neckYaw=clamp(offset,-rad(62),rad(62));
   neckPitch=clamp(Math.atan2(delta[1],Math.max(.08,dist)),-rad(35),rad(42));
   // Lower torso turns partially, head aims at the same real moving point.
   const torso=parts.filter(p=>/vartalo|selkä|käsivarsi|body|back|arm/i.test(p.name||''));
   const hip=[point[0],point[1]+.13,point[2]];
   for(const p of torso)p.points=p.points.map(q=>rotateY(q,hip,neckYaw*.35));
   head.points=head.points.map(q=>rotateX(rotateY(q,headCenter,neckYaw),headCenter,-neckPitch));
  }
 }
 return{step:step.id,point,yaw,lookKind,lookAt,neckYaw:neckYaw*180/PI,
  neckPitch:neckPitch*180/PI,joints:{...posed.joints,neckYaw:neckYaw*180/PI,neckPitch:neckPitch*180/PI},
  grounded:Math.abs(Math.min(...posed.feet.map(p=>p[1]))-point[1])<1e-4};
}
function apply(entries,getParts,time){
 last=null;
 if(!enabled||!Array.isArray(entries)||typeof getParts!=='function'||!Number.isFinite(time))return{ok:false,reason:'disabled'};
 const person=actor(entries),circus=configuredCircus||scene()?.circus;
 const c=window.AstralTentD08c1?.cleanTent?.(circus);
 if(!person||!c)return{ok:false,reason:!person?'missing-audience':'no-tent'};
 const active=track(time);
 if(!active)return{ok:false,reason:'waiting-for-grounded-hat-and-mounted-magician'};
 const seconds=time-active.start;
 if(seconds<0)return{ok:false,reason:'waiting-for-mount'};
 const route=positionAt(circus,clamp((seconds-2)/6,0,1));
 if(!route)return{ok:false,reason:'missing-route'};
 const parts=getParts(person.id)||[];
 const magician=getParts(active.ride.magicianId)||[];
 const hat=getParts(active.hat.hatId)||[];
 if(parts.length<5||!magician.length)return{ok:false,reason:'missing-live-geometry'};
 const pose=animationPose(parts,seconds,route,magician,hat);
 if(!pose)return{ok:false,reason:'joint-pose'};
 const frame={globalTime:time,eventAt:active.start-MIN_MOUNT,seconds,
  actorId:person.id,phase:pose.step,lookKind:pose.lookKind,
  targetId:pose.lookKind==='hat'?active.hat.hatId:pose.lookKind==='magician'?active.ride.magicianId:null,
  position:pose.point,heading:pose.yaw,lookAt:pose.lookAt,
  joints:pose.joints,grounded:pose.grounded,homeLocal:homeLocalTime(time)};
 last=frame;
 // Small bounded numeric capture — no effect on the main animation timeline.
 if(samples.size<220){
  const k=Math.round(time*2)/2;
  samples.set(k,{...frame,globalTime:k});
 }
 return{ok:true,...frame};
}
function motionData(){
 const s=scene(),lastFrame=last;
 return{schema:'astral.motion.clip.v1',id:'audience-watch-rider-d13b',
  checkpoint:'D13b',globalClock:'AstralSequencerD08b',coordinateSystem:'XYZ; Y up',
  name:'Katsoja 2 seuraa taikuria ja hattua',
  actor:{assetTag:'audience',audienceIndex:ACTOR_INDEX},
  dependsOn:['D09 ground-hat','D10 mounted-magician','D08d audience'],
  trigger:'D09 hat fall + D10 mount',startOffsetAfterHat:MIN_MOUNT,
  firstSpectatorHomeGateSeconds:8,steps:STEPS.map(x=>({...x})),
  joints:JOINTS.map(x=>({...x})),
  references:{magician:window.AstralDragonRideD10?.status?.().magicianId||null,
    hat:window.AstralHatInteractionD09?.status?.().hatId||null},
  samples:[...samples.values()].sort((a,b)=>a.globalTime-b.globalTime),
  last: lastFrame?{...lastFrame}:null,
  editable:{path:'audience position → tent center',headTracking:'live magician XYZ or grounded hat XYZ'},
  note:'Katse lasketaan yhteisestä 3D-kehyksestä, ei erillisestä kamerasta. Muut katsojat säilyvät.'};
}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify({version:1,enabled,priorHome:prevHome,clip:motionData()}));return true}
 catch(_){return false}
}
function activate(value){
 if(value&&!enabled){
  prevHome=window.AstralAudienceHomeD13?.status?.().enabled||false;
  window.AstralAudienceHomeD13?.enable?.(true);
 }
 if(!value&&enabled&&prevHome!==null){
  window.AstralAudienceHomeD13?.enable?.(prevHome);prevHome=null;
 }
 enabled=value===true;
 if(!enabled){last=null;samples.clear();}
 save();return enabled;
}
function exportJSON(){
 const data=motionData(),blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.download='astral-katsoja2-seuraa-taikuria-D13b.json';a.href=url;document.body.append(a);a.click();
 setTimeout(()=>{a.remove();URL.revokeObjectURL(url)},1000);
 return data;
}
function render(parent,ctx={}){
 const detail=document.createElement('details'),summary=document.createElement('summary');
 summary.textContent=tr('👀 Katsoja 2: seuraa taikuria lohikäärmeellä','👀 Spectator 2 watches the rider');
 detail.append(summary);
 const description=document.createElement('p');description.className='anim-note';
 description.textContent=tr('Yksi yhteinen aikajana: katsoja 2 nousee, kävelee teltan keskelle ja seuraa oikeaa ratsastavaa taikuria. Hattu jää maahan. Katsoja 1 odottaa ennen kotimatkaansa.',
 'One timeline: spectator 2 walks to the middle and follows the actual magician riding the dragon. Hat remains grounded. Spectator 1 waits.');
 detail.append(description);
 const controls=document.createElement('div');controls.style.cssText='display:flex;gap:6px;flex-wrap:wrap';
 function button(fi,en,fn){
  const b=document.createElement('button');b.type='button';b.style.cssText='min-height:38px';
  b.textContent=tr(fi,en);b.addEventListener('click',fn);controls.append(b);
 }
 const stat=document.createElement('p');stat.className='anim-note';stat.setAttribute('role','status');stat.setAttribute('aria-live','polite');
 function update(msg){stat.textContent=msg}
 button('▶ Käynnistä yhteinen kohtaus','▶ Start shared scene',()=>{
  const sc=scene();
  if(!sc?.circus){update(tr('Luo ensin sirkusesitys.','Create circus show first.'));return}
  ctx.addAudience?.();
  ctx.extendTimeline?.();
  activate(true);
  if(!window.AstralHatInteractionD09?.status?.().triggered){
   if(window.AstralHatInteractionD09?.eligible?.()){
    const started=window.AstralHatInteractionD09?.triggerFromScene?.();
    if(!started)update(tr('Napauta taikurin hattua, kun pupu on sisällä.','Tap the magician hat while the rabbit is inside.'));
   }else update(tr('Siirry esityksen hetkeen, jossa pupu on hatussa, ja napauta hattua.','Go to the scene moment with rabbit inside hat, then tap hat.'));
  }
  ctx.play?.();
  update(tr('Odota hatun putoamista ja lohikäärmeen selkään nousua. Molemmat katsojat käyttävät samaa aikaa.',
    'Wait for hat fall and dragon mount. All observers use the same clock.'));
 });
 button('⏸ Poista katsojan seuranta','⏸ Disable tracking',()=>{activate(false);ctx.seek?.(0);update(tr('Seuranta pois, alkuperäinen kohtaus säilyy.','Tracking disabled; original scene retained.'))});
 button('Tallenna liikerata','Save motion track',()=>{
  update(save()?tr('Nivelet ja havaitut asennot tallennettu selaimeen.','Joints and observed poses saved locally.'):
   tr('Tallennus epäonnistui.','Save failed.'));
 });
 button('Vie nivelet ja liikkeet JSON','Export joints and motions JSON',()=>exportJSON());
 detail.append(controls,stat);parent.append(detail);
 return detail;
}
window.AstralObserverD13B=Object.freeze({
 version:'D13b',configure,apply,activate,homeLocalTime,render,exportJSON,motionData,
 status:()=>({enabled,last:last?{...last}:null,samples:samples.size,
  homeDelayed:enabled,jointCount:JOINTS.length}),
 testing:{positionAt,stepAt,animationPose,track}
});
})();
