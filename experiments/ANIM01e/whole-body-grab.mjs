// ANIM01d: bounded XYZ whole-body grab proposal using distance constraints.
// Point graph only; no renderer, persistence, angular joint limits or collision solver.
// A pinned hand is exact; other points may follow unless explicitly pinned.
const vec=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&p.every(x=>Math.abs(x)<=1e6);
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const validId=id=>typeof id==='string'&&/^[A-Za-z][A-Za-z0-9_.:-]{0,79}$/.test(id)&&!['__proto__','constructor','prototype'].includes(id);
export function solveGrab({points,restPoints=points,links,grab,target,pins=[],iterations=120,tolerance=1e-5}={}){
 if(!points||typeof points!=='object'||Array.isArray(points)||!Array.isArray(links)||!Array.isArray(pins)||!vec(target)||!Number.isInteger(iterations)||iterations<1||iterations>240||!Number.isFinite(tolerance)||tolerance<1e-9||tolerance>.01)throw Error('invalid grab input');
 const ids=Object.keys(points),p=new Map(),rest=new Map();
 if(ids.length<2||ids.length>256||links.length<1||links.length>1024||!ids.includes(grab)||!ids.every(id=>validId(id)&&vec(points[id])))throw Error('invalid points');
 if(!restPoints||Object.keys(restPoints).length!==ids.length||!ids.every(id=>Object.hasOwn(restPoints,id)&&vec(restPoints[id])))throw Error('invalid rest geometry');
 for(const id of ids){p.set(id,points[id].slice());rest.set(id,restPoints[id].slice());}
 const fixed=new Map();
 for(const id of pins){if(!p.has(id)||fixed.has(id)||id===grab)throw Error('invalid pin');fixed.set(id,p.get(id).slice());}
 fixed.set(grab,target.slice());
 const seen=new Set(),edges=[],adj=new Map(ids.map(id=>[id,[]]));
 for(const pair of links){
  if(!Array.isArray(pair)||pair.length!==2||!p.has(pair[0])||!p.has(pair[1])||pair[0]===pair[1])throw Error('invalid link');
  const [a,b]=pair,key=[a,b].sort().join('|'),length=dist(rest.get(a),rest.get(b));
  if(seen.has(key)||!Number.isFinite(length)||length<1e-9)throw Error('invalid length/duplicate');
  seen.add(key);edges.push({a,b,length,dir:sub(rest.get(b),rest.get(a)).map(x=>x/length)});
  adj.get(a).push(b);adj.get(b).push(a);
 }
 // Only the connected component is legal: unrelated scene objects must not be dragged.
 const reached=new Set([grab]),queue=[grab];
 for(let i=0;i<queue.length;i++)for(const next of adj.get(queue[i]))if(!reached.has(next)){reached.add(next);queue.push(next);}
 if(reached.size!==ids.length)throw Error('disconnected graph');
 const delta=sub(target,p.get(grab));
 // Free bodies initially follow the hand. Pinned bodies retain rest locations and solve around anchors.
 if(pins.length===0){
  // Propagate part of the drag through the body, rather than immediately translating every part.
  for(const id of ids)p.set(id,p.get(id).map((x,k)=>x+delta[k]*.35));
 }
 for(const [id,xyz] of fixed)p.set(id,xyz.slice());
 let maxError=Infinity,used=0;
 for(let i=0;i<iterations;i++){
  for(const {a,b,length,dir} of edges){
   const x=p.get(a),y=p.get(b),wa=fixed.has(a)?0:1,wb=fixed.has(b)?0:1;
   if(!wa&&!wb)continue;
   const d=dist(x,y),u=d>1e-12?sub(y,x).map(v=>v/d):dir;
   const e=(d-length)/(wa+wb);
   if(wa)p.set(a,x.map((v,k)=>v+u[k]*e*wa));
   if(wb)p.set(b,y.map((v,k)=>v-u[k]*e*wb));
  }
  for(const [id,xyz] of fixed)p.set(id,xyz.slice());
  maxError=Math.max(...edges.map(e=>Math.abs(dist(p.get(e.a),p.get(e.b))-e.length)));
  used=i+1;if(maxError<=tolerance)break;
 }
 if(![...p.values()].every(vec)||!Number.isFinite(maxError))throw Error('invalid solved geometry');
 const candidate=Object.fromEntries(p);
 return {ok:maxError<=tolerance,points:candidate,maxLengthError:maxError,iterations:used,grabError:dist(p.get(grab),target),pinnedErrors:Object.fromEntries(pins.map(id=>[id,dist(p.get(id),points[id])]))};
}
// Adapt the original K04O exportXYZ strokes into a connected point graph.
// Same actual XYZ endpoints are shared; offset joints are braced to parent start/end.
// Braces preserve attachment distances, not a complete physical joint model.
export function puppetGraph(strokes){
 if(!Array.isArray(strokes)||strokes.length!==11||strokes.some(s=>!s?.k04oPuppet||!validId(s.k04oPart)||!Array.isArray(s.points)||s.points.length!==3||!s.points.every(vec)))throw Error('invalid puppet');
 const points={},parts={},links=[],seen=new Set();
 const node=(id,p)=>{const found=Object.entries(points).find(([_,q])=>dist(p,q)<1e-7);if(found)return found[0];points[id]=p.slice();return id;};
 const edge=(a,b)=>{if(a===b)return;const k=[a,b].sort().join('|');if(seen.has(k))return;seen.add(k);links.push([a,b]);};
 for(const s of strokes){if(Object.hasOwn(parts,s.k04oPart))throw Error('duplicate part');const a=node(s.k04oPart+'.start',s.points[0]),b=node(s.k04oPart+'.end',s.points[2]);if(a===b)throw Error('zero limb');parts[s.k04oPart]={start:a,end:b,parent:s.k04uParent};edge(a,b);}
 for(const part of Object.values(parts))if(part.parent!==null){const parent=parts[part.parent];if(!parent)throw Error('missing parent');edge(part.start,parent.start);edge(part.start,parent.end);}
 return {points,links,parts};
}
