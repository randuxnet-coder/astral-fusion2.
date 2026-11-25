/* ASTRAL D11: reusable 3D juggling and character trick library.
 * Live XYZ ball entities and per-frame joint poses; no bitmap, second canvas,
 * mutation of source strokes or hidden user/developer modes. */
(()=>{'use strict';
if(window.AstralJugglingD11)return;
const KEY='astral.skill.library.d11.v1',G=9.81,WORLD_SCALE=.145;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const center=parts=>{
 const p=(parts||[]).flatMap(x=>x.points||[]).filter(valid);
 return p.length?[0,1,2].map(i=>p.reduce((sum,q)=>sum+q[i],0)/p.length):null;
};
const every=(parts,predicate)=>parts.filter(x=>predicate(String(x.name||'')));
const box=parts=>{
 const points=(parts||[]).flatMap(x=>x.points||[]).filter(valid);
 if(!points.length)return null;
 return{min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),
  max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))};
};
const templates=Object.freeze([
 {id:'assistant-juggle-1',kind:'skill',actor:'assistant',balls:1,
  fi:'Apulainen: yksi pallo',en:'Assistant: one ball',outcomes:['caught','dropped'],duration:8},
 {id:'assistant-juggle-2',kind:'skill',actor:'assistant',balls:2,
  fi:'Apulainen: kaksi palloa',en:'Assistant: two balls',outcomes:['caught','dropped'],duration:8},
 {id:'assistant-juggle-3',kind:'skill',actor:'assistant',balls:3,
  fi:'Apulainen: kolme palloa',en:'Assistant: three balls',outcomes:['caught','dropped'],duration:8},
 {id:'magician-juggle-3',kind:'skill',actor:'magician',balls:3,
  fi:'Taikuri: kolme palloa',en:'Magician: three balls',outcomes:['caught','dropped'],duration:8},
 {id:'rabbit-juggle-train',kind:'skill',actor:'rabbit',balls:3,
  fi:'Pupu: harjoittele jongleerausta',en:'Rabbit: learn juggling',outcomes:['learned','dropped'],duration:8},
 {id:'scene-magic-hat',kind:'scene',actor:'magician',balls:0,
  fi:'Taikurin hattutemppu',en:'Magician hat trick',outcomes:['hat-touch','ordinary'],duration:50},
 {id:'scene-rabbit-tunnel',kind:'scene',actor:'rabbit',balls:0,
  fi:'Pupun kaivama tunneli',en:'Rabbit digs a tunnel',outcomes:['tunnel','hop'],duration:50},
 {id:'scene-dragon-rider',kind:'scene',actor:'dragon',balls:0,
  fi:'Lohikäärmeratsastus',en:'Dragon ride',outcomes:['mounted','flight'],duration:50}
].map(x=>Object.freeze(x)));
let state={schema:'astral.skills.v1',rabbitLevel:1,results:[],selected:null};
function load(){
 try{const stored=JSON.parse(localStorage.getItem(KEY)||'null');
  if(stored?.schema===state.schema&&Array.isArray(stored.results)){
   state.rabbitLevel=clamp(Math.floor(stored.rabbitLevel)||1,1,3);
   state.results=stored.results.filter(x=>templates.some(t=>t.id===x.skillId)&&
    typeof x.outcome==='string'&&Number.isFinite(x.at)).slice(-80);
  }
 }catch(_){}
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));return true;}catch(_){return false;}}
load();
let signalBucket=-1;
let active=null,balls=[],faces=[],raf=0,uiState={button:null,panel:null,note:null,items:null},lastOutcome='';
const scene=()=>window.AstralAnimator?.scene?.();
const bridge=()=>window.AstralAnimationBridge;
function locate(entries,actor){
 return (entries||[]).find(x=>(actor==='assistant'&&
  window.AstralAnimationBridge?.resolve?.(x?.id)?.name==='Taikurin apulainen')||
  x?.assetTag===actor||
  (actor==='dragon'&&(x?.cityRole==='dragon'||String(x?.id).startsWith('dragon:'))));
}
function hands(parts,actor){
 const body=center(parts),extent=box(parts);
 if(!body||!extent)return null;
 const right=center(every(parts,n=>actor==='magician'||actor==='assistant'?/oikea kämmen|right palm/i.test(n):/oikea.*tassu|right.*paw/i.test(n)));
 const left=center(every(parts,n=>actor==='magician'||actor==='assistant'?/vasen kämmen|left palm/i.test(n):/vasen.*tassu|left.*paw/i.test(n)));
 const width=Math.max(.07,Math.min(.6,extent.max[0]-extent.min[0]));
 const scale=actor==='rabbit'?.45:.38;
 const y=body[1]+Math.max(.05,(extent.max[1]-extent.min[1])*.08);
 const z=body[2]+Math.max(.025,(extent.max[2]-extent.min[2])*.16);
 return{left:left||[body[0]-width*scale,y,z],
  right:right||[body[0]+width*scale,y,z]};
}
function lerp(a,b,u){return a.map((v,i)=>v+(b[i]-v)*u);}
function ballTrajectory(t,id,count,H,actor){
 const flight=1.27,offset=id*flight/count,gravity=actor==='assistant'?.33:WORLD_SCALE;
 const local=t-offset;
 if(local<0)return {position:H[id%2?'right':'left'].slice(),velocityY:0,phase:'held'};
 const throwNumber=Math.floor(local/flight);
 const dt=local-throwNumber*flight,u=clamp(dt/flight,0,1),startRight=((id+throwNumber)&1)===1;
 const from=startRight?H.right:H.left,to=startRight?H.left:H.right;
 const p=lerp(from,to,u);
 const v0=G*gravity*flight/2,vy=v0-G*gravity*dt;
 p[1]+=v0*dt-.5*G*gravity*dt*dt;
 p[2]+=.028*Math.sin(Math.PI*u);
 return{position:p,velocityY:vy,phase:u>.94?'catch':'flight'};
}
function sphere(center,radius,color,detail=9){
 const mesh=[];
 for(let i=0;i<6;i++){
  const v0=Math.PI*i/6,v1=Math.PI*(i+1)/6;
  for(let j=0;j<detail;j++){
   const u0=2*Math.PI*j/detail,u1=2*Math.PI*(j+1)/detail;
   const p=(theta,phi)=>[
    center[0]+radius*Math.sin(theta)*Math.cos(phi),
    center[1]+radius*Math.cos(theta),
    center[2]+radius*Math.sin(theta)*Math.sin(phi)];
   const A=p(v0,u0),B=p(v1,u0),C=p(v1,u1),D=p(v0,u1);
   mesh.push({v:[A,B,C],c:color},{v:[A,C,D],c:color});
  }
 }
 return mesh;
}
function interrupt(index){
 if(!active||active.finished||!balls[index])return false;
 if(active.touches.some(x=>x.index===index))return false;
 const b=balls[index];
 active.touches.push({index,at:active.elapsed,xyz:b.xyz.slice(),velocityY:b.velocityY||0});
 lastOutcome=tr('Pallo putosi – yritä uudelleen','A ball fell – try again');
 updateUI();
 return true;
}
function emit(entries,getParts,t){
 balls=[];faces=[];
 if(!active||active.finished&&active.elapsed>active.duration+.05)return false;
 const entry=locate(entries,active.role);
 if(!entry)return false;
 const parts=getParts(entry.id);
 if(!Array.isArray(parts)||!parts.length)return false;
 // Explicit juggling overrides a previously triggered hat trick; balls stay visible.
 const elapsed=clamp(t-active.startedAt,0,active.duration);
 active.elapsed=elapsed;
 const H=hands(parts,active.role);if(!H)return false;
 // Freeze throw/catch launch sockets at the beginning of the act. Free-flight
 // balls must not drift when animated hands move; catches follow live palms.
 if(!active.handFrame)active.handFrame={left:H.left.slice(),right:H.right.slice()};
 const launchSockets=active.handFrame;
 const ground=Number(scene()?.circus?.center?.[1]);
 const floor=Number.isFinite(ground)?ground:Math.min(...parts.flatMap(p=>p.points.map(q=>q[1])));
 const shades=[[.98,.24,.21],[.14,.54,.97],[.99,.76,.17]];
 for(let i=0;i<active.count;i++){
  const curve=ballTrajectory(elapsed,i,active.count,launchSockets,active.role);
  let xyz=curve.position.slice(),stateName=curve.phase;
  // At the start of an act keep waiting balls in the actual moving palms.
  if(stateName==='held')xyz=H[i%2?'right':'left'].slice();
  // The catch interval glides into the live hand without dragging the ball
  // around earlier in its flight. Each actor uses exactly one XYZ world frame.
  if(stateName==='catch'){
    const local=elapsed-i*1.27/active.count;
    const progress=local>=0?(local%1.27)/1.27:0;
    const u=clamp((progress-.89)/.11,0,1);const eased=u*u*(3-2*u);
    const throwNum=Math.max(0,Math.floor(local/1.27));
    const destination=((i+throwNum)&1)===1?H.left:H.right;
    xyz=lerp(xyz,destination,eased);
  }
  const dropped=active.touches.find(x=>x.index===i);
  if(dropped&&elapsed>=dropped.at){
   const age=elapsed-dropped.at,v=dropped.velocityY;
   xyz=[dropped.xyz[0]+.08*age,dropped.xyz[1]+v*age-.5*G*(active.role==='assistant'?.33:WORLD_SCALE)*age*age,
     dropped.xyz[2]+.045*age];
 const radius=active.role==='assistant'?.070:active.role==='rabbit'?.024:.068;
   if(xyz[1]<floor+radius)xyz[1]=floor+radius;
   stateName='dropped';
  }
  // D16ZG: both magician and assistant finish with visible real 3D catches.
  // A deterministic final .84s transition collects all balls into their
  // hands; unlike simply freezing at t=7.8, no ball is left floating.
  // The source model is not modified. The rabbit skill stays unchanged.
  if((active.role==='assistant'||active.role==='magician')&&!dropped&&elapsed>=active.duration-.84){
   const start=active.duration-.84;
   const launch=ballTrajectory(start,i,active.count,launchSockets,active.role).position;
   const u=clamp((elapsed-start)/.84,0,1);
   const eased=u*u*(3-2*u);
   const hand=H[i%2?'right':'left'].slice();
   if(active.count===3&&i!==1)hand[0]+=(i===0?1:-1)*(active.role==='magician'?.078:.041);
   xyz=launch.map((v,k)=>v+(hand[k]-v)*eased);
   stateName=u>.995?'caught':'catch';
  }
  const radius=active.role==='assistant'?.070:active.role==='rabbit'?.024:.068;
  const color=shades[i];const b={id:'juggle:'+active.role+':'+i,sourceActorId:entry.id,
   index:i,xyz,radius,velocityY:curve.velocityY,phase:stateName};
  balls.push(b);faces.push(...sphere(xyz,radius,color));
  if(active.role==='assistant'&&stateName==='flight'&&elapsed>.15){
   const trail=ballTrajectory(elapsed-.12,i,active.count,launchSockets,active.role);
   if(trail.phase==='flight')faces.push(...sphere(trail.position,radius*.37,color,6));
  }
 }
 if((active.role==='assistant'||active.role==='magician')&&signalBucket!==Math.floor(elapsed*4)){
  signalBucket=Math.floor(elapsed*4);
  document.dispatchEvent(new CustomEvent('astral:d16q-ball-frame',{
   detail:{time:elapsed,count:balls.length,height:Math.max(...balls.map(b=>b.xyz[1]))-Math.min(H.left[1],H.right[1])}
  }));
 }
 // Arm/paw motion applies exclusively to freshly copied XYZ geometry.
 // No joins or source model points are rewritten.
 for(const part of parts){
  if(!/kämmen|palm|tassu|paw|kyynärvarsi|forearm/i.test(part.name||''))continue;
  const right=/oikea|right/i.test(part.name||''),wave=Math.sin(elapsed*2*Math.PI/1.27+(right?0:Math.PI));
  const lift=active.touches.length?0:.012*wave;
  part.points=part.points.map(p=>[p[0],p[1]+lift,p[2]]);
 }
 // Finish on the same native animator clock. Never run an extra RAF,
 // and keep the completed catch visible at t=duration.
 if(elapsed>=active.duration-.015&&!active.logged){
  stamp(active.touches.length?'dropped':active.role==='rabbit'?'learned':'caught');
  active.finished=true;
  if(active.role==='assistant'){
    document.dispatchEvent(new CustomEvent('astral:d16p-juggle-finished',{detail:{caught:!active.touches.length}}));
    if(!active.touches.length)try{window.AstralAssistantMotionD16M?.animateAssistant?.('bow')}catch(_){}
  }
 }
 return true;
}
function stamp(outcome){
 if(!active||active.logged)return;
 active.logged=true;
 const at=Date.now(),entry={skillId:active.templateId,actor:active.role,balls:active.count,
  outcome,touches:active.touches.map(x=>({index:x.index,at:+x.at.toFixed(3)})),at};
 state.results.push(entry);state.results=state.results.slice(-80);state.selected=active.templateId;
 if(active.role==='rabbit'&&outcome==='learned')state.rabbitLevel=clamp(state.rabbitLevel+1,1,3);
 save();
 lastOutcome=outcome==='dropped'?tr('Temppu keskeytyi: pallo putosi','Trick interrupted: ball dropped'):
  active.role==='rabbit'?tr('Pupu oppi lisää!','Rabbit learned more!'):
  active.role==='assistant'?tr('Apulainen sai pallot kiinni!','The assistant caught the balls!'):
   tr('Taikurin temppu onnistui!','The magician succeeded!');
 updateUI();
}
function stop(reset=true){
 cancelAnimationFrame(raf);raf=0;
 if(active&&!active.logged&&active.elapsed>=active.duration-.07)
  stamp(active.touches.length?'dropped':active.role==='rabbit'?'learned':'caught');
 if(reset){active=null;balls=[];faces=[];}
 updateUI();return true;
}
function run(id){
 const spec=templates.find(t=>t.id===id);
 if(!spec)return false;
 const A=window.AstralAnimator,sc=A?.scene?.();
 if(!A||!sc?.enabled||!locate(sc.entries,spec.actor)){lastOutcome=tr('Lisää ensin hahmo ja avaa animaattori','Add the character and open the animator');updateUI();return false;}
 stop();
 window.AstralHatInteractionD09?.reset?.();
 window.AstralDragonRideD10?.reset?.();
 state.selected=id;save();
 if(spec.kind==='scene'){
  A.previewAt(0);A.play?.();
  lastOutcome=tr('Kohtaus käynnistyi. Kosketa hahmoja muuttaaksesi tapahtumia.',
   'Scene started. Touch characters to change events.');
  updateUI();return true;
 }
 const count=spec.actor==='rabbit'?state.rabbitLevel:spec.balls;
 signalBucket=-1;
 const timelineLength=Number(window.AstralSequencerD08b?.length?.(sc.timeline))||12;
 const duration=Math.min(12,Math.max(4,timelineLength));
 active={templateId:id,role:spec.actor,count,startedAt:0,duration,elapsed:0,
  touches:[],finished:false,logged:false,handFrame:null};
 A.previewAt(0);
 if(!A.scene()?.playing)A.play?.();
 lastOutcome=spec.actor==='rabbit'?tr('Pupu harjoittelee '+count+' pallolla','Rabbit practices with '+count+' ball(s)'):
  spec.actor==='assistant'?tr('Apulainen jongleeraa '+count+' pallolla','Assistant juggles '+count+' ball(s)'):
  tr('Taikuri jongleeraa kolmella pallolla','Magician juggles three balls');
 updateUI();return true;
}
function onDown(e){
 if(!active||active.finished||!balls.length||e.target?.id!=='astral-3d-canvas')return;
 if(e.pointerType==='mouse'&&e.button!==0)return;
 const P=bridge()?.project;
 if(typeof P!=='function')return;
 let best=null;
 for(const b of balls){
  if(b.phase==='dropped')continue;
  const p=P(b.xyz);if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))continue;
  const d=Math.hypot(p.x-e.clientX,p.y-e.clientY);
  if(d<40&&(!best||d<best.distance))best={index:b.index,distance:d};
 }
 if(best){
  touch={pointerId:e.pointerId,index:best.index,x:e.clientX,y:e.clientY};
  e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();
 }
}
let touch=null;
function onUp(e){
 if(!touch||e.pointerId!==touch.pointerId)return;
 if(Math.hypot(e.clientX-touch.x,e.clientY-touch.y)<20){
  interrupt(touch.index);
  // Preserve the present frame while changing the live 3D ball trajectory.
  window.AstralAnimator?.previewAt?.(active?.elapsed||0);
 }
 touch=null;e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();
}
function onCancel(e){if(touch?.pointerId===e.pointerId)touch=null;}
document.addEventListener('pointerdown',onDown,true);
document.addEventListener('pointerup',onUp,true);
document.addEventListener('pointercancel',onCancel,true);
function exportData(){
 const blob=new Blob([JSON.stringify({schema:state.schema,templates,progress:{
  rabbitLevel:state.rabbitLevel},results:state.results},null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='astral-temppukirjasto-d11.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);return true;
}
function updateUI(){
 const note=uiState.note;if(!note)return;
 note.textContent=lastOutcome||tr('Valitse temppu. Kaikki pallot liikkuvat 3D-avaruudessa.',
  'Choose a trick. All balls move in 3D space.');
 if(uiState.items){
  const resultCount=state.results.length;
  uiState.items.textContent=tr('Pupun taitotaso','Rabbit skill level')+': '+state.rabbitLevel+'/3 · '+
   tr('Tallennetut suoritukset','Saved performances')+': '+resultCount;
 }
}
function installUI(){
 if(uiState.button)return true;
 const canvas=document.getElementById('astral-3d-canvas');
 const parent=canvas?.parentElement;if(!parent)return false;
 const wrap=document.createElement('div');wrap.id='astral-tricks-d11';
 wrap.style.cssText='position:absolute;left:6px;top:50px;z-index:85;max-width:min(300px,86vw);font:12px system-ui;color:#fff5dd';
 const btn=document.createElement('button');btn.type='button';btn.textContent=tr('🎪 Temput','🎪 Tricks');
 btn.style.cssText='min-height:36px;padding:6px 10px;border-radius:8px;border:1px solid #cbaa74;background:#17334c;color:#fff4df;font:600 12px system-ui';
 btn.setAttribute('aria-expanded','false');
 const panel=document.createElement('div');panel.hidden=true;
 panel.style.cssText='margin-top:4px;padding:7px;background:rgba(10,28,45,.97);border:1px solid #cbaa74;border-radius:8px;max-height:55dvh;overflow-y:auto';
 const title=document.createElement('strong');title.textContent=tr('Hahmojen temppukirjasto','Character trick library');
 title.style.cssText='display:block;margin-bottom:5px';
 panel.append(title);
 for(const spec of templates){
  const b=document.createElement('button');b.type='button';b.textContent=tr(spec.fi,spec.en);
  b.style.cssText='display:block;width:100%;margin:3px 0;padding:7px;text-align:left;border:1px solid #819eab;border-radius:5px;background:#234157;color:#fff4df;font:12px system-ui';
  b.addEventListener('click',()=>{run(spec.id);panel.hidden=true;btn.setAttribute('aria-expanded','false');});
  panel.append(b);
 }
 const info=document.createElement('div');info.style.cssText='margin:7px 0;font-size:11px;color:#e5d7bf';
 panel.append(info);
 const note=document.createElement('div');note.style.cssText='margin:5px 0;font-size:11px;max-width:280px;color:#ffe5a7';
 panel.append(note);
 const row=document.createElement('div');row.style.cssText='display:flex;gap:4px';
 for(const [title,cb] of [
  [tr('Lopeta','Stop'),()=>stop()],
  [tr('Vie JSON','Export JSON'),exportData]
 ]){
  const b=document.createElement('button');b.type='button';b.textContent=title;
  b.style.cssText='flex:1;min-height:32px;background:#234157;color:#fff4df;border:1px solid #819eab;border-radius:5px';
  b.addEventListener('click',cb);row.append(b);
 }
 panel.append(row);
 btn.addEventListener('click',()=>{panel.hidden=!panel.hidden;btn.setAttribute('aria-expanded',String(!panel.hidden));updateUI();});
 wrap.append(btn,panel);parent.append(wrap);
 uiState={button:btn,panel,note,items:info};updateUI();return true;
}
let retries=0;
function boot(){
 if(installUI())return;
 if(retries++<90)setTimeout(boot,250);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.AstralJugglingD11=Object.freeze({
 version:'D16ZG',templates:()=>templates.map(x=>({...x,outcomes:x.outcomes.slice()})),
 catalog:()=>({schema:state.schema,rabbitLevel:state.rabbitLevel,results:state.results.map(x=>({...x}))}),
 start:run,stop,apply:emit,polygons:()=>faces,balls:()=>balls.map(x=>({...x,xyz:x.xyz.slice()})),
 interrupt,status:()=>({active:!!active,actor:active?.role||null,balls:active?.count||0,
  elapsed:active?.elapsed||0,finished:!!active?.finished,result:lastOutcome,
  rabbitLevel:state.rabbitLevel}),exportData,
 testing:{trajectory:ballTrajectory,sphere,locate}
});
})();
