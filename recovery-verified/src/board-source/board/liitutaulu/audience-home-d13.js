/* ASTRAL D13a — one existing 3D audience actor walks home and sweeps its yard.
   Kinematic joints, deterministic frame-local pose, editable named motion record.
   Reuses D08d audience, original tent opening and nearest reachable house.
   This module creates no canvas and changes no saved source XYZ vertex. */
(()=>{'use strict';
if(window.AstralAudienceHomeD13)return;
const $=id=>document.getElementById(id);
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const KEY='astral.animation.library.audience-home.d13.v1',ID='audience-home-sweep-d13';
const PI=Math.PI,clamp=(v,min,max)=>Math.max(min,Math.min(max,v)),rad=d=>d*PI/180;
const copy=p=>p.map(n=>n);
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const lerp=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
const smooth=x=>{const u=clamp(x,0,1);return u*u*(3-2*u)};
const d2=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const SEGMENTS=Object.freeze([
 {id:'watch',fi:'Katselee esitystä',en:'Watching the show',from:0,to:11},
 {id:'stand',fi:'Nousee paikaltaan',en:'Standing up',from:11,to:13},
 {id:'aisle',fi:'Kävelee oviaukolle',en:'Walking to the tent door',from:13,to:19},
 {id:'door',fi:'Kulkee ulos oikeasta ovesta',en:'Walking through the real doorway',from:19,to:24},
 {id:'street',fi:'Kävelee kotiin',en:'Walking home',from:24,to:38},
 {id:'porch',fi:'Saapuu kotipihalle',en:'Arriving at the yard',from:38,to:40},
 {id:'sweep',fi:'Lakaisee pihaa',en:'Sweeping the yard',from:40,to:48},
 {id:'rest',fi:'Lopettaa askareen',en:'Finishing the chore',from:48,to:50}
]);
const JOINTS=Object.freeze([
 {id:'root',fi:'Koko keho',en:'Body root',axis:'XYZ',pivot:'jalkojen tukipiste'},
 {id:'spine',fi:'Selkäranka',en:'Spine',axis:'X',pivot:'lantio'},
 {id:'neck',fi:'Niska',en:'Neck',axis:'X',pivot:'pään keskipiste'},
 {id:'leftShoulder',fi:'Vasen olkapää',en:'Left shoulder',axis:'X',pivot:'vasen olka'},
 {id:'rightShoulder',fi:'Oikea olkapää',en:'Right shoulder',axis:'X',pivot:'oikea olka'},
 {id:'leftElbow',fi:'Vasen kyynärpää',en:'Left elbow',axis:'X',pivot:'vasen kyynärpää'},
 {id:'rightElbow',fi:'Oikea kyynärpää',en:'Right elbow',axis:'X',pivot:'oikea kyynärpää'},
 {id:'leftHip',fi:'Vasen lonkka',en:'Left hip',axis:'X',pivot:'vasen lonkka'},
 {id:'rightHip',fi:'Oikea lonkka',en:'Right hip',axis:'X',pivot:'oikea lonkka'},
 {id:'leftKnee',fi:'Vasen polvi',en:'Left knee',axis:'X',pivot:'vasen polvi'},
 {id:'rightKnee',fi:'Oikea polvi',en:'Right knee',axis:'X',pivot:'oikea polvi'}
]);
let enabled=false,last=null,broom=[],notice=null,configuredCircus=null;
try{enabled=JSON.parse(localStorage.getItem(KEY)||'null')?.enabled===true}catch(_){}
function tell(fi,en){if(notice)notice.textContent=tr(fi,en);}
function actorIndex(entries){return entries?.find(x=>x?.assetTag==='audience'&&Number(x.audienceIndex)===0)||null;}
function getHome(circus){
 const api=window.AstralSceneObjects,tent=window.AstralTentD08c1?.cleanTent?.(circus);
 const door=window.AstralCircusShowD08d?.doorPath?.(tent);
 if(!api||!tent||!door||door.length<3)return null;
 const start=door[0],c=tent.center,r=tent.radius;
 const options=(api.serialize?.()||[]).filter(x=>x?.model==='house').map(x=>{
  const p=api.position?.(x)||x.position;
  if(!valid(p))return null;
  // House fronts are +Z, as in the existing house's local doorway geometry.
  const porch=[p[0],p[1],p[2]+.39];
  const vx=porch[0]-start[0],vz=porch[2]-start[2],l=vx*vx+vz*vz;
  const u=l?clamp(((c[0]-start[0])*vx+(c[2]-start[2])*vz)/l,0,1):0;
  const near=[start[0]+vx*u,0,start[2]+vz*u];
  const clear=Math.hypot(near[0]-c[0],near[2]-c[2])-r;
  return {id:x.id,house:p.slice(),porch,clear,distance:d2(start,porch)};
 }).filter(Boolean);
 const safe=options.filter(x=>x.clear>=.10&&x.distance>=.32).sort((a,b)=>a.distance-b.distance);
 return safe.length?safe[0]:null; // Don't drive someone through the tent fabric.
}
function route(circus,house){
 const t=window.AstralTentD08c1?.cleanTent?.(circus);
 const api=window.AstralCircusShowD08d;
 const door=api?.doorPath?.(t),aud=api?.audiencePosition?.(t,0);
 if(!t||!house||!door||!aud)return null;
 const floor=t.center[1],base=p=>[p[0],floor,p[2]];
 return{
  audience:base(aud),inside:base(door[2]),threshold:base(door[1]),
  outside:base(door[0]),yard:house.porch.slice(),houseId:house.id,clearance:house.clear};
}
function segmentAt(time){
 const t=clamp(Number(time)||0,0,50);
 return SEGMENTS.find(s=>t>=s.from&&t<s.to)||SEGMENTS[SEGMENTS.length-1];
}
function target(time,path){
 const s=segmentAt(time),u=s.to>s.from?smooth((time-s.from)/(s.to-s.from)):1;
 switch(s.id){
 case 'aisle':return lerp(path.audience,path.inside,u);
 case 'door':return time<22?lerp(path.inside,path.threshold,smooth((time-19)/3)):lerp(path.threshold,path.outside,smooth((time-22)/2));
 case 'street':return lerp(path.outside,path.yard,u);
 case 'porch':case 'sweep':case 'rest':return path.yard.slice();
 default:return path.audience.slice();
 }
}
function facing(time,path){
 const s=segmentAt(time);
 if(s.id==='aisle')return Math.atan2(path.inside[0]-path.audience[0],path.inside[2]-path.audience[2]);
 if(s.id==='door'){
  const a=time<22?path.inside:path.threshold,b=time<22?path.threshold:path.outside;
  return Math.atan2(b[0]-a[0],b[2]-a[2]);
 }
 if(s.id==='street'||s.id==='porch')return Math.atan2(path.yard[0]-path.outside[0],path.yard[2]-path.outside[2]);
 if(s.id==='sweep'||s.id==='rest')return PI;
 return 0;
}
function angles(time){
 const seg=segmentAt(time),walk=['aisle','door','street'].includes(seg.id);
 const freq=seg.id==='door'?1.55:1.32,phase=2*PI*(time-seg.from)/freq;
 const amp=walk?(seg.id==='door'?15:24):0,step=Math.sin(phase);
 const bend=walk?Math.max(0,Math.cos(phase)):0;
 const sweep=seg.id==='sweep',swing=sweep?Math.sin(2*PI*(time-40)/1.75):0;
 const standing=seg.id==='stand'?1-smooth((time-11)/2):seg.id==='watch'?1:0;
 const a={
  root:0,spine:standing*9+(sweep?14:walk?3:0),
  neck:sweep?-10:standing?-4:0,
  leftShoulder:walk?-19*step:sweep?-11:3,
  rightShoulder:walk?19*step:sweep?-29-17*swing:3,
  leftElbow:sweep?14:7,rightElbow:sweep?39+13*swing:7,
  leftHip:amp*step,rightHip:-amp*step,
  leftKnee:walk?14+19*bend:standing?24:6,
  rightKnee:walk?14+19*Math.max(0,-Math.cos(phase)):standing?24:6
 };
 if(seg.id==='porch'){a.leftShoulder=-5;a.rightShoulder=-8;}
 if(seg.id==='rest'){a.spine=3;a.rightElbow=7;a.leftElbow=7;}
 return a;
}
function rotateX(p,pivot,deg){
 const a=rad(deg),dy=p[1]-pivot[1],dz=p[2]-pivot[2];
 return[p[0],pivot[1]+dy*Math.cos(a)-dz*Math.sin(a),pivot[2]+dy*Math.sin(a)+dz*Math.cos(a)];
}
function rotateY(p,pivot,a){
 const dx=p[0]-pivot[0],dz=p[2]-pivot[2];
 return[pivot[0]+dx*Math.cos(a)+dz*Math.sin(a),p[1],pivot[2]-dx*Math.sin(a)+dz*Math.cos(a)];
}
function translate(parts,d){
 for(const part of parts)part.points=part.points.map(p=>p.map((v,k)=>v+d[k]));
}
function part(parts,pattern){return parts.find(p=>pattern.test(p.name||''))||null;}
function pose(parts,time,targetAt,yaw,ground){
 const source=window.AstralCircusShowD08d;
 const joints=angles(time),allPoints=parts.flatMap(x=>x.points||[]).filter(valid);
 if(!allPoints.length)return null;
 const leftLeg=part(parts,/yleisön vasen jalka|left leg/i),
  rightLeg=part(parts,/yleisön oikea jalka|right leg/i);
 const legParts=[leftLeg,rightLeg];
 if(legParts.some(x=>!x||x.points.length<2))return null;
 // D08d originally has 2-point legs; create a frame-local knee only.
 for(const l of legParts){
  if(l.points.length===2){
   const a=l.points[0],b=l.points[1];
   l.points=[a,lerp(a,b,.55).map((v,i)=>v+(i===2?.025:0)),b];
   l.edges=[[0,1],[1,2]];
  }
 }
 const oldFeet=legParts.map(l=>l.points[l.points.length-1][1]);
 const floor=Math.min(...oldFeet);
 const oldFootCenter=[(legParts[0].points.at(-1)[0]+legParts[1].points.at(-1)[0])/2,
  floor,(legParts[0].points.at(-1)[2]+legParts[1].points.at(-1)[2])/2];
 translate(parts,[targetAt[0]-oldFootCenter[0],ground-floor,targetAt[2]-oldFootCenter[2]]);
 const named={
  leftArm:part(parts,/yleisön vasen käsivarsi|left arm/i),
  rightArm:part(parts,/yleisön oikea käsivarsi|right arm/i),
  head:part(parts,/yleisön pää|head/i),
  body:part(parts,/yleisön vartalo|torso|body/i),
  back:part(parts,/yleisön selkä|back/i)
 };
 const actArm=(p,shoulder,elbow)=>{
  if(!p||p.points.length<2)return;
  const pivot=p.points[0].slice();
  p.points=p.points.map((q,i)=>i===0?q:rotateX(q,pivot,shoulder));
  if(p.points.length>=3){const mid=p.points[1].slice();p.points[2]=rotateX(p.points[2],mid,elbow);}
 };
 actArm(named.leftArm,joints.leftShoulder,joints.leftElbow);
 actArm(named.rightArm,joints.rightShoulder,joints.rightElbow);
 const actLeg=(p,hip,knee)=>{
  if(!p)return;
  const pivot=p.points[0].slice();
  p.points=p.points.map((q,i)=>i===0?q:rotateX(q,pivot,hip));
  const hinge=p.points[1].slice();p.points[2]=rotateX(p.points[2],hinge,knee);
 };
 actLeg(leftLeg,joints.leftHip,joints.leftKnee);
 actLeg(rightLeg,joints.rightHip,joints.rightKnee);
 if(named.head?.points?.length){
  const headCenter=[0,1,2].map(i=>named.head.points.reduce((s,q)=>s+q[i],0)/named.head.points.length);
  named.head.points=named.head.points.map(q=>rotateX(q,headCenter,joints.neck));
 }
 const hip=[targetAt[0],ground+.115,targetAt[2]];
 for(const p of [named.body,named.back,named.head,named.leftArm,named.rightArm].filter(Boolean))
  p.points=p.points.map(q=>rotateX(q,hip,joints.spine));
 // Establish one grounded foot. Other foot can lift, never pass below ground.
 const minFoot=Math.min(...legParts.map(l=>l.points.at(-1)[1]));
 translate(parts,[0,ground-minFoot,0]);
 const spin=[targetAt[0],ground,targetAt[2]];
 for(const p of parts)p.points=p.points.map(q=>rotateY(q,spin,yaw));
 const drift=parts.flatMap(p=>p.points||[]).every(valid);
 return drift?{joints,hand:named.rightArm?.points?.at(-1)||null,feet:legParts.map(l=>l.points.at(-1)),ground}:null;
}
function prism(a,b,radius,sides,color){
 const vector=a.map((v,k)=>b[k]-v),length=Math.hypot(...vector);
 if(!(length>.001))return[];
 const dir=vector.map(v=>v/length),x=Math.abs(dir[1])<.95?[0,1,0]:[1,0,0];
 const u=[dir[1]*x[2]-dir[2]*x[1],dir[2]*x[0]-dir[0]*x[2],dir[0]*x[1]-dir[1]*x[0]];
 const norm=Math.hypot(...u)||1,v=u.map(z=>z/norm);
 const w=[dir[1]*v[2]-dir[2]*v[1],dir[2]*v[0]-dir[0]*v[2],dir[0]*v[1]-dir[1]*v[0]];
 const rings=[a,b].map(point=>Array.from({length:sides},(_,i)=>{
  const t=2*PI*i/sides;
  return point.map((val,k)=>val+radius*(v[k]*Math.cos(t)+w[k]*Math.sin(t)));
 }));
 const faces=[];
 for(let i=0;i<sides;i++){
  const j=(i+1)%sides;
  faces.push({v:[rings[0][i],rings[1][i],rings[0][j]],c:color});
  faces.push({v:[rings[0][j],rings[1][i],rings[1][j]],c:color});
 }
 return faces;
}
function broomMesh(hand,time,yaw,ground){
 if(!valid(hand))return[];
 const side=[Math.cos(yaw),0,-Math.sin(yaw)],front=[Math.sin(yaw),0,Math.cos(yaw)];
 const slide=.055*Math.sin(2*PI*(time-40)/1.75);
 const end=[hand[0]+front[0]*.19+side[0]*slide,ground+.006,
            hand[2]+front[2]*.19+side[2]*slide];
 const handle=[hand[0]-front[0]*.03,hand[1]+.05,hand[2]-front[2]*.03];
 const base=prism(handle,end,.006,6,[.63,.41,.22]);
 for(let i=-2;i<=2;i++){
  const tip=end.map((v,k)=>v+side[k]*i*.016);
  base.push(...prism([tip[0],ground+.045,tip[2]],[tip[0],ground+.005,tip[2]],.004,4,[.8,.64,.3]));
 }
 return base;
}
function apply(entries,getParts,time){
 broom=[];last=null;
 if(!enabled||!Array.isArray(entries)||typeof getParts!=='function'||!Number.isFinite(time))return{ok:false,reason:'inactive'};
 const selected=actorIndex(entries),circus=configuredCircus||window.AstralAnimator?.scene?.()?.circus;
 const home=getHome(circus),r=route(circus,home);
 if(!selected||!home||!r)return{ok:false,reason:!selected?'audience':!home?'safe-house':'route'};
 const parts=getParts(selected.id)||[];
 if(parts.length<5)return{ok:false,reason:'parts'};
 const phase=segmentAt(time),point=target(time,r),yaw=facing(time,r);
 const animated=pose(parts,time,point,yaw,point[1]);
 if(!animated)return{ok:false,reason:'joints'};
 if(phase.id==='sweep'&&animated.hand)broom=broomMesh(animated.hand,time,yaw,point[1]);
 last={time,actorId:selected.id,audienceIndex:0,phase:phase.id,phaseLabel:tr(phase.fi,phase.en),
  homeId:home.id,routeClearance:home.clear,position:point,heading:yaw,joints:animated.joints,
  broomFaces:broom.length,grounded:Math.abs(Math.min(...animated.feet.map(p=>p[1]))-point[1])<1e-4};
 return{ok:true,phase:phase.id,actorId:selected.id,homeId:home.id,parts:parts.length,broomFaces:broom.length};
}
function exportData(){
 const scene=window.AstralAnimator?.scene?.(),circus=configuredCircus||scene?.circus,home=getHome(circus),r=route(circus,home);
 const samples=r?Array.from({length:101},(_,i)=>{const time=i*.5;return{
  time,phase:segmentAt(time).id,position:target(time,r),heading:facing(time,r),joints:angles(time)
 }}):[];
 return{schema:'astral.motion.clip.v1',id:ID,version:'D13a',name:'Katsoja kotiaskareisiin',
  actor:{assetTag:'audience',audienceIndex:0},duration:50,enabled,
  houseId:home?.id||null,routeClearance:home?.clear??null,
  coordinateSystem:'Astral XYZ (Y up)',jointUnits:'degrees',geometry:'existing-frame-copies',
  joints:JOINTS.map(x=>({...x})),segments:SEGMENTS.map(x=>({...x})),route:r,
  samplingSeconds:.5,samples,
  notes:['Reitti kulkee teltan oikean oviaukon kautta, ei kankaan läpi.',
   'Yksi katsoja kävelee kotiin ja lakaisee pihaa, ei talon sisälle.',
   'Magneetit ja alkuperäiset XYZ-pisteet säilyvät muuttumattomina.']};
}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify({version:1,enabled,record:exportData()}));return true}
 catch(_){tell('Liiketietojen paikallinen tallennus epäonnistui.','Local motion save failed.');return false}
}
function configure(circus){configuredCircus=circus||null;return !!configuredCircus;}
function enable(value){
 enabled=value===true;save();
 tell(enabled?'Kotimatka käytössä: 1 katsoja, 11 niveltä, 8 liikettä.':
              'Kotimatka pois käytöstä. Tallennettu liikemalli säilyy.',
      enabled?'Home routine on: one spectator, 11 joints and 8 phases.':
              'Home routine off. Stored motion clip preserved.');
 return enabled;
}
function download(){
 const data=exportData(),blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
 const link=document.createElement('a'),url=URL.createObjectURL(blob);
 link.href=url;link.download='astral-katsoja-kotiaskareet-D13a.json';
 document.body.append(link);link.click();
 setTimeout(()=>{link.remove();URL.revokeObjectURL(url)},1000);return data;
}
function render(parent,ctx={}){
 const box=document.createElement('details'),summary=document.createElement('summary');
 summary.textContent=tr('🏠 Katsojan kotimatka ja askareet','🏠 Audience member goes home');
 box.append(summary);
 const explanation=document.createElement('p');
 explanation.className='anim-note';
 explanation.textContent=tr('Yksi olemassa oleva katsoja nousee, kulkee teltan oikeasta ovesta talolle ja lakaisee pihaa. Kahdeksan vaihetta ja 11 niveltä tallentuvat liikeratana.',
  'One existing spectator exits by the real door, walks to a house and sweeps. Eight phases and 11 joints are recorded.');
 box.append(explanation);
 const actions=document.createElement('div');actions.style.cssText='display:flex;gap:6px;flex-wrap:wrap';
 const btn=(fi,en,fn)=>{const el=document.createElement('button');el.type='button';el.textContent=tr(fi,en);
  el.style.cssText='min-height:38px';el.addEventListener('click',fn);actions.append(el);return el;};
 btn('▶ Toista kotimatka','▶ Play trip home',()=>{
  const e=window.AstralAnimator?.scene?.();
  if(!e?.circus){tell('Luo ensin sirkusesitys.','Create the circus show first.');return}
  ctx.addAudience?.();
  const home=getHome(window.AstralAnimator?.scene?.().circus);
  if(!home){tell('Teltan oven kautta saavutettavaa taloa ei löytynyt.','No reachable house from tent door.');return}
  window.AstralJugglingD11?.stop?.();
  enable(true);ctx.play?.(11);
 });
 btn('⏹ Poista kotimatka','⏹ Disable routine',()=>{enable(false);ctx.seek?.(0)});
 btn('Vie nivelet ja liikkeet JSON','Export joint and motion JSON',()=>download());
 const status=document.createElement('p');status.className='anim-note';status.setAttribute('role','status');
 status.textContent=tr(enabled?'Liikerata on käytössä.':'Liikerata odottaa käynnistystä.',
  enabled?'Motion track enabled.':'Motion track not started.');
 box.append(actions,status);notice=status;parent.append(box);
 const pre=document.createElement('p');pre.className='anim-note';
 pre.textContent=tr('Vaiheet: katselee → nousee → kulkee ovesta → kävelee kotiin → lakaisee → lopettaa.',
  'Phases: watch → stand → exit through door → walk home → sweep → finish.');
 box.append(pre);
 return box;
}
window.AstralAudienceHomeD13=Object.freeze({version:'D13a',configure,apply,polygons:()=>broom.slice(),render,enable,
 segments:()=>SEGMENTS.map(x=>({...x})),joints:()=>JOINTS.map(x=>({...x})),
 exportData,status:()=>({enabled,last:last?{...last}:null,joints:JOINTS.length,phases:SEGMENTS.length}),
 testing:{getHome,route,segmentAt,target,facing,angles,pose,prism,broomMesh}});
})();
