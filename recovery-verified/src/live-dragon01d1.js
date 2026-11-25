(function(root){'use strict';
const clone=p=>({...p,points:p.points.map(q=>q.slice()),...(p.placeAttachment?{placeAttachment:{...p.placeAttachment}}:{})}),clamp=x=>Math.max(0,Math.min(1,x)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function start(parts,center,F,W,J,rotate,mode){if(!F||!W||!J||!rotate)return null;const m=F.begin(parts,center);if(!m)return null;m.foldedBase=W.fold(m.base,J,rotate);if(!m.foldedBase)return null;m.style=mode==='walk'?'walk':'flight';return {m,mode,last:null,travel:0,heading:m.baseYaw,foldTime:null,takeoffTime:null,approach:0,revision:0,rendered:-1,cache:null,owner:parts[0].placeActorId};}
function move(v,from,to,mode,clearance,descending){if(!v)return;const m=v.m,h=Math.hypot(to[0]-from[0],to[2]-from[2]);if(h>1e-7){v.heading=Math.atan2(to[2]-from[2],from[0]-to[0]);if(mode==='walk'&&v.mode==='walk')v.travel+=h;}
if(mode!==v.mode){if(mode==='walk'){v.foldTime=0;v.takeoffTime=null;v.travel=0;}else{v.foldTime=null;v.takeoffTime=0;}v.mode=mode;}
const spine=m.base.find(p=>p.sourceId?.endsWith('-spine')),size=spine?Math.hypot(...spine.points[1].map((x,i)=>x-spine.points[0][i])):.3;
v.approach=mode==='flight'&&descending&&Number.isFinite(clearance)?clamp(1-clearance/Math.max(.08,size*.6)):0;v.revision++;}
function tick(v,now,F){if(!v||!Number.isFinite(now))return false;const dt=v.last===null?0:Math.min(.12,Math.max(0,(now-v.last)/1000));v.last=now;let changing=false;
const m=v.m;m.time+=dt;
if(Math.abs(wrap(v.heading-m.yaw))>1e-6){F.turn(m,v.heading,dt);changing=true;}
if(v.foldTime!==null){v.foldTime+=dt;if(v.foldTime>=.65)v.foldTime=null;changing=true;}
if(v.takeoffTime!==null){v.takeoffTime+=dt;if(v.takeoffTime>=.45)v.takeoffTime=null;changing=true;}
m.style=v.mode==='walk'&&v.foldTime===null?'walk':'flight';m.travel=v.travel;m.takeoff=v.takeoffTime===null?null:clamp(v.takeoffTime/.45);m.landing=v.foldTime!==null?{progress:1,fold:clamp(v.foldTime/.65)}:v.mode==='flight'&&v.approach>0?{progress:v.approach,fold:0}:null;
if(v.mode==='flight'||changing)v.revision++;return v.rendered!==v.revision;}
function visual(v,source,center,F,J,rotate,A,T){if(!v||!source||!center)return source;const m=v.m,g=A.groups(source),actor=g.get(v.owner);if(!actor||actor.length!==m.refs.length||!actor.every((p,i)=>p===m.refs[i]))return source;
if(v.cache&&v.cache.source===source&&v.cache.center.every((x,i)=>x===center[i])&&v.rendered===v.revision)return v.cache.parts;
const posed=F.pose(m,center,J,rotate),byRef=new Map(actor.map((p,i)=>[p,posed[i]])),chain=source.filter(p=>p.placeActorId&&T.rootId(g,p.placeActorId)===v.owner).map(p=>{const q=clone(p);if(byRef.has(p))q.points=byRef.get(p);return q;});A.sync(chain);const map=new Map(chain.map(p=>[p.sourceId,p])),parts=source.map(p=>p.placeActorId&&T.rootId(g,p.placeActorId)===v.owner?(map.get(p.sourceId)||p):p);v.rendered=v.revision;v.cache={source,center:center.slice(),parts};return parts;}
root.AstralLiveDragon01d1=Object.freeze({start,move,tick,visual});
})(typeof window==='undefined'?globalThis:window);