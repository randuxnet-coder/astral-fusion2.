/* ASTRAL D16I — live parent/child XYZ attachment, one native 3D canvas.
   Room and attached furniture share each N3 preview/history transaction.
   Other native committed room edits also propagate 3D rigid/scale transforms. */
(()=>{'use strict';
if(window.AstralRoomFollowD16I)return;
const rooms=()=>window.AstralHouseObjectsD16B?.records?.().filter(r=>r.category==='rooms')||[];
const links=()=>window.AstralHouseAttachmentsD16C?.links?.()||[];
const native=()=>window.AstralAnimationBridge;
const valid3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const len=v=>Math.hypot(...v);
const norm=v=>{const d=len(v);return d>1e-9?v.map(x=>x/d):null};
const nearly=(a,b,tol=1e-5)=>valid3(a)&&valid3(b)&&len(sub(a,b))<tol;
let baseline=new Map(),syncCount=0,previewCount=0,guard=false,lastError='',initialised=false;
function roomFrame(roomId,resolve,strokes){
 const e=resolve?.(roomId);
 if(!e||e.indices.length<2)return null;
 const floor=strokes[e.indices[0]]?.points,wall=strokes[e.indices[1]]?.points;
 if(!floor||floor.length<4||!wall||wall.length<5)return null;
 const o=floor[0],ex=sub(floor[1],o),ez=sub(floor[3],o),ey=sub(wall[4],wall[0]);
 const dirs=[norm(ex),norm(ey),norm(ez)],sizes=[len(ex),len(ey),len(ez)];
 if(!valid3(o)||dirs.some(v=>!v)||sizes.some(v=>v<.00001||v>10000))return null;
 // Avoid arbitrary warping of distorted or degenerate rooms.
 if(Math.abs(dot(dirs[0],dirs[1]))>.15||Math.abs(dot(dirs[0],dirs[2]))>.15||Math.abs(dot(dirs[1],dirs[2]))>.15)return null;
 return {o:o.slice(),dirs,sizes};
}
function transform(point,from,to){
 const v=sub(point,from.o);
 const local=from.dirs.map((d,i)=>dot(v,d)/from.sizes[i]);
 return add(to.o,to.dirs[0].map((_,j)=>local.reduce((s,k,i)=>s+k*to.sizes[i]*to.dirs[i][j],0)));
}
function sameFrame(a,b){
 if(!a||!b)return false;
 return nearly(a.o,b.o,1e-6)&&a.dirs.every((v,i)=>nearly(v,b.dirs[i],1e-6))&&a.sizes.every((v,i)=>Math.abs(v-b.sizes[i])<1e-6);
}
function samples(roomId,resolve,strokes){
 const result=new Map();
 for(const link of links().filter(e=>e.parent===roomId)){
  const entity=resolve?.(link.child),first=entity&&strokes[entity.indices[0]]?.points?.[0];
  if(valid3(first))result.set(link.child,first.slice());
 }
 return result;
}
function capture(resolve,strokes){
 const next=new Map();
 for(const room of rooms()){
  const f=roomFrame(room.actorId,resolve,strokes);
  if(f)next.set(room.actorId,{frame:f,children:samples(room.actorId,resolve,strokes)});
 }
 baseline=next;
 return baseline.size;
}
function onChanged(strokes,resolve){
 if(guard||!Array.isArray(strokes)||typeof resolve!=='function')return;
 guard=true;
 try{
  const parents=rooms();
  for(const room of parents){
   const id=room.actorId,next=roomFrame(id,resolve,strokes),prev=baseline.get(id);
   if(!next||!prev?.frame||sameFrame(prev.frame,next))continue;
   for(const link of links().filter(x=>x.parent===id)){
    const child=resolve(link.child);
    if(!child||!child.indices?.length)continue;
    const currentFirst=strokes[child.indices[0]]?.points?.[0];
    if(!valid3(currentFirst))continue;
    const oldFirst=prev.children?.get(link.child);
    // In an N3 preview the attached child was already transformed atomically.
    if(oldFirst&&nearly(currentFirst,transform(oldFirst,prev.frame,next),.00015))continue;
    for(const index of child.indices){
     const stroke=strokes[index];
     if(!Array.isArray(stroke?.points))continue;
     stroke.points=stroke.points.map(p=>valid3(p)?transform(p,prev.frame,next).map(x=>+x.toFixed(7)):p);
    }
    syncCount++;
   }
  }
  capture(resolve,strokes);
 }catch(err){lastError=String(err?.message||err).slice(0,150)}
 finally{guard=false}
}
function extendSelection(selected,resolve,strokes){
 if(!Array.isArray(selected)||!selected.length)return selected;
 const selectedSet=new Set(selected);
 const linked=links();
 if(!linked.length)return selected;
 const extras=[];
 const handled=new Set();
 for(const room of rooms()){
  const parent=resolve?.(room.actorId);
  if(!parent||!parent.indices?.length||!parent.indices.every(i=>selectedSet.has(strokes[i])))continue;
  for(const link of linked){
   if(link.parent!==room.actorId||handled.has(link.child))continue;
   handled.add(link.child);
   const child=resolve(link.child);
   if(!child?.indices?.length)continue;
   for(const index of child.indices){
    const st=strokes[index];
    if(st&&!selectedSet.has(st)){selectedSet.add(st);extras.push(st)}
   }
  }
 }
 if(!extras.length)return selected;
 const merged=[...selected,...extras];
 if(merged.length>160||merged.reduce((n,p)=>n+(p.points?.length||0),0)>12000){
  lastError='native-transaction-capacity';
  return selected;
 }
 previewCount++;
 return merged;
}
function nativePivot(original,members,nativePivot){
 return original!==members&&typeof nativePivot==='function'?nativePivot(original):nativePivot(members);
}
function refresh(){
 // Can rebaseline on independent object insertion or after a new link is attached.
 const api=native();
 const ent=api?.resolve;
 // Current native strokes are intentionally not public. The 3D renderer calls
 // this hook through its own geometry closure, retaining stable actual references.
 if(typeof window.AstralD16IRefreshNative==='function')return window.AstralD16IRefreshNative();
 return baseline.size;
}
document.addEventListener('astral:d16b-added',()=>refresh());
document.addEventListener('astral:d16c-linkchanged',()=>refresh());
window.AstralRoomFollowD16I=Object.freeze({
 version:'D16I',extendSelection,nativePivot,onChanged,capture,refresh,
 status:()=>({rooms:rooms().length,links:links().length,baselines:baseline.size,
   previewGroups:previewCount,propagatedChanges:syncCount,lastError,
   native3D:!!native()?.resolve})
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refresh,{once:true});else refresh();
})();