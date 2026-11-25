/* Event timeline, independent of per-actor routes. Bounded snapshots of native XYZ. */
(function(root){'use strict';
const copy=v=>JSON.parse(JSON.stringify(v)),LIMIT=400,COORD_LIMIT=1200000;
function items(parts){const seen=new Map();return parts.filter(p=>p.placeActorId).map(p=>{const n=seen.get(p.placeActorId)||0;seen.set(p.placeActorId,n+1);return {key:p.placeActorId+':'+n,part:p};});}
function capture(parts){return items(parts).map(({key,part:p})=>({key,actor:p.placeActorId,source:p.sourceId||'',points:p.points.map(q=>q.slice()),link:p.placeAttachment?copy(p.placeAttachment):null}));}
function compatible(a,b){return a.length===b.length&&a.every((p,i)=>p.key===b[i].key&&p.actor===b[i].actor&&p.source===b[i].source&&p.points.length===b[i].points.length);}
function valid(a){return a.length>0&&a.every(p=>p.points.length&&p.points.every(q=>q.length===3&&q.every(Number.isFinite)));}
function begin(parts){const a=capture(parts),size=a.reduce((s,p)=>s+p.points.length*3,0);return valid(a)&&size*2<=COORD_LIMIT?{version:1,size,frames:[{t:0,kind:'start',state:a}]}:null;}
function append(seq,parts,dt,kind){const state=capture(parts),last=seq.frames.at(-1);if(!compatible(last.state,state)||!valid(state))return 'topology';if(JSON.stringify(last.state)===JSON.stringify(state))return 'same';if(seq.frames.length>=LIMIT||(seq.frames.length+1)*seq.size>COORD_LIMIT)return 'limit';seq.frames.push({t:last.t+Math.max(.04,Math.min(.4,Number.isFinite(dt)?dt:.1)),kind,state});return 'ok';}
function sample(seq,time){const frames=seq.frames,L=frames.at(-1).t,t=Math.max(0,Math.min(L,time));if(t>=L)return {state:copy(frames.at(-1).state),done:true};let i=1;while(i<frames.length-1&&frames[i].t<=t)i++;const a=frames[i-1],b=frames[i],f=(t-a.t)/(b.t-a.t);return {state:a.state.map((p,j)=>({...p,link:p.link?copy(p.link):null,points:p.points.map((q,k)=>q.map((v,n)=>v+(b.state[j].points[k][n]-v)*f))})),done:false};}
function apply(parts,state,A){const live=items(parts);if(!compatible(capture(parts),state)||!valid(state))return null;for(let i=0;i<live.length;i++){const p=live[i].part,s=state[i];p.points=s.points.map(q=>q.slice());if(s.link)p.placeAttachment=copy(s.link);else delete p.placeAttachment;}
 // Recorded poses already include passengers. Rebase the rigid attachment frame
 // to the recorded parent pose so the normal geometry sync does not move them twice.
 const g=A.groups(parts);for(const {part:p} of live){const l=p.placeAttachment;if(!l)continue;const anchor=g.get(l.parent)?.find(a=>a.sourceId===l.anchor),f=anchor&&A.frame(anchor.points,l.indices);if(f)l.frame=f;}
 return live.map(x=>x.part);}
root.AstralSequence01b2=Object.freeze({capture,compatible,begin,append,sample,apply,LIMIT,COORD_LIMIT});
})(typeof window==='undefined'?globalThis:window);