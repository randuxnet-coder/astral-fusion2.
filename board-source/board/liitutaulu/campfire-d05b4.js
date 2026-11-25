/* D05b4. All times are animation seconds and positions are scene XYZ. */
(()=>{'use strict';
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const copy=p=>JSON.parse(JSON.stringify(p));
const defaults={enabled:false,position:[0,-.5,0],anchor:null};
let config=copy(defaults), preview=false, time=0, pos=config.position, events=[], memo=null, d17sHold=null;
const past=[],future=[];
function restoreConfig(value){
 if(!value||typeof value.enabled!=='boolean'||!valid(value.position))return false;
 const a=value.anchor;
 config={enabled:value.enabled,position:value.position.map(x=>Math.max(-12,Math.min(12,x))),
 anchor:a&&typeof a.uid==='string'&&['start','middle','end'].includes(a.role)?{uid:a.uid,role:a.role}:null};
 pos=config.position;memo=null;events=[];return true;
}
function edit(patch){
 const before=copy(config);
 if(!restoreConfig({...config,...patch}))return false;
 if(JSON.stringify(before)!==JSON.stringify(config)){past.push(before);if(past.length>64)past.shift();future.length=0;}
 return true;
}
function step(from,to){if(!from.length)return false;to.push(copy(config));return restoreConfig(from.pop());}
function positionAt(p,age){return p.origin.map((x,k)=>x+p.direction[k]*(.16+.65*age)-(k===1?.045*age*age:0));}
// Isolate roots on monotone intervals between derivative roots, including tangencies.
function roots(c,lo,hi){
 const evalAt=x=>c.reduceRight((v,n)=>v*x+n,0);
 if(c.length===2){const x=-c[0]/c[1];return x>=lo&&x<=hi?[x]:[];}
 const cuts=[lo,...roots(c.slice(1).map((v,i)=>v*(i+1)),lo,hi),hi];
 const result=cuts.filter(x=>Math.abs(evalAt(x))<1e-12);
 for(let i=1;i<cuts.length;i++){
  let a=cuts[i-1],b=cuts[i];const negative=evalAt(a)<0;
  if(negative===(evalAt(b)<0))continue;
  for(let j=0;j<42;j++){const m=(a+b)/2;if((evalAt(m)<0)===negative)a=m;else b=m;}
  result.push((a+b)/2);
 }
 return result.sort((a,b)=>a-b);
}
function collision(p,target){
 if(!valid(target)||p?.type!=='fire-breath'||!valid(p.origin)||!valid(p.direction)||!Number.isFinite(p.spawnTime)||!(p.lifetime>0&&p.lifetime<=12))return null;
 const d=positionAt(p,0).map((x,i)=>x-target[i]),v=p.direction.map(x=>x*.65);
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const c=[dot(d,d)-.27**2,2*dot(d,v),dot(v,v)-.09*d[1],-.09*v[1],.045**2];
 const age=c[0]<=0?0:roots(c,0,p.lifetime)[0];
 return age===undefined?null:p.spawnTime+age;
}
function sample(births,t,position=config.position,globalTime=null,sectionOffset=0){
 time=Number.isFinite(globalTime)?globalTime:t;pos=position;
 if(!preview||!config.enabled){events=[];return;}
 const key=pos.join(',')+':'+sectionOffset;
 if(memo?.births===births&&memo.key===key)return;
 const hits=window.AstralCity.contacts(births,[{id:'campfire',position:pos}],(p,target)=>collision(p,target.position));
 events=Number.isFinite(globalTime)?hits.map(e=>({...e,at:e.at+sectionOffset})):hits;
 if(Number.isFinite(globalTime)&&events.length){
   const first=events.reduce((a,b)=>a.at<b.at?a:b);
   if(!d17sHold||first.at<d17sHold.at)d17sHold={...first};
 }
 memo={births,key};
}
function cycle(){
 if(d17sHold){
  if(time<d17sHold.at)return {state:'off',litAt:null};
  const age=time-d17sHold.at;
  return {state:age<.25?'igniting':'burning',litAt:d17sHold.at,age,remaining:Infinity,source:d17sHold.source};
 }
 let first=null,last=null;
 for(const hit of events){if(hit.at>time)break;if(!last||hit.at>=last.at+2.5)first=hit;last=hit;}
 if(!last||time>=last.at+2.5)return {state:'off',litAt:null};
 const age=time-first.at,remaining=last.at+2.5-time;
 return {state:age<.25?'igniting':remaining<=.5?'extinguishing':'burning',litAt:first.at,age,remaining,source:first.source};
}
function intensity(){const c=cycle();return Math.min(1,(c.age||0)/.25,(c.remaining||0)/.5);}
const tri=(a,b,c,color)=>({v:[a,b,c],c:color});
function rockFaces(){
 const faces=[];const dark=[.15,.12,.105],wood=[.36,.19,.09];
 // Fire-pit stones: real triangular faces in XYZ, no editor strokes.
 for(let k=0;k<8;k++){
  const a=Math.PI*k/4,b=a+Math.PI/4;
  const P=(radius,theta,y)=>[pos[0]+radius*Math.cos(theta),pos[1]+y,pos[2]+radius*Math.sin(theta)];
  faces.push(tri(P(.24,a,0),P(.24,b,0),P(.18,a,.075),dark));
  faces.push(tri(P(.24,b,0),P(.18,b,.075),P(.18,a,.075),dark));
 }
 for(const axis of [0,Math.PI/2]){
  const dir=[Math.cos(axis),0,Math.sin(axis)],side=[-dir[2],0,dir[0]];
  const P=(u,w,y)=>[pos[0]+u*dir[0]+w*side[0],pos[1]+y,pos[2]+u*dir[2]+w*side[2]];
  faces.push(tri(P(-.19,-.045,.08),P(.19,-.045,.08),P(.19,.045,.105),wood));
  faces.push(tri(P(-.19,-.045,.08),P(.19,.045,.105),P(-.19,.045,.105),wood));
 }
 return faces;
}
function flameFaces(){
 const faces=[],flame=[1,.44,.06],bright=[1,.75,.11];
 for(let k=0;k<5;k++){
  const a=2*Math.PI*k/5,rad=.09,ang=2*Math.PI*(k+1)/5;
  const y=.1+intensity()*(.06+.22*(.82+.18*Math.sin(time*11+k)));
  const p=theta=>[pos[0]+rad*Math.cos(theta),pos[1]+.095,pos[2]+rad*Math.sin(theta)];
  faces.push(tri(p(a),p(ang),[pos[0]+.02*Math.sin(k+time*7),pos[1]+y,pos[2]],k%2?flame:bright));
 }
 return faces;
}

function clearRuntime(){preview=false;events=[];time=0;memo=null;d17sHold=null;}
window.AstralCampfire=Object.freeze({version:'D06',eventsBetween:(a,b)=>events.filter(e=>a<e.at&&e.at<=b).map(e=>({...e})),positionAt,collision,sample,edit,
 restoreConfig,config:()=>copy(config),undo:()=>step(past,future),redo:()=>step(future,past),
 setEnabled:enabled=>edit({enabled}),placeAtFire:items=>{const p=items?.find(x=>valid(x.position));return !!p&&edit({position:p.position,anchor:null,enabled:true});},
 clearRuntime,setPreviewActive:on=>{clearRuntime();preview=on;},
 polygons:()=>preview&&config.enabled?rockFaces().concat(cycle().state==='off'?[]:flameFaces()):[],
 status:()=>({...copy(config),position:pos.slice(),preview,time,...cycle(),canUndo:!!past.length,canRedo:!!future.length})});
})();