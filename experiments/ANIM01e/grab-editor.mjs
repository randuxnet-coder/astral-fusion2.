// ANIM01e: mobile gesture transactions for the actual XYZ grab solver.
// Reuses the ANIM01c edit/camera/paused/idle protocol. Host still owns actual camera,
// touch routing, selection, rendering and persistent scene commit.
import {solveGrab} from './whole-body-grab.mjs';
const clone=x=>JSON.parse(JSON.stringify(x));
const vec=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function basis(b){
 if(!b||!vec(b.right)||!vec(b.up)||!Number.isFinite(b.unitsPerPixel)||b.unitsPerPixel<=0||b.unitsPerPixel>1)return null;
 const r=Math.hypot(...b.right),u=Math.hypot(...b.up);
 if(Math.abs(r-1)>1e-6||Math.abs(u-1)>1e-6||Math.abs(dot(b.right,b.up))>1e-6)return null;
 return clone(b);
}
const screen=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
export function createGrabEditor(graph,{maxHistory=20,iterations=240,tolerance=2e-5}={}){
 if(!graph?.points||!Array.isArray(graph.links)||!Number.isInteger(maxHistory)||maxHistory<1||maxHistory>100)throw Error('invalid editor');
 const rest=clone(graph.points),links=clone(graph.links),ids=new Set(Object.keys(rest));
 const first=ids.values().next().value;
 const check=solveGrab({points:rest,links,grab:first,target:rest[first],iterations,tolerance});
 if(!check.ok)throw Error('invalid initial geometry');
 let saved=clone(rest),draft=null,selected=null,pins=[],gesture='idle',anchor=null,start=null,camera=null,blocked=false,reason=null,history=[],future=[];
 const state=()=>({selected,pins:pins.slice(),gesture,blocked,reason,editing:draft!==null,points:clone(draft||saved),committed:clone(saved),canUndo:!draft&&history.length>0,canRedo:!draft&&future.length>0});
 function select(id){if(draft||!ids.has(id)||pins.includes(id))return false;selected=id;return true;}
 function setPins(next){if(draft||!Array.isArray(next)||new Set(next).size!==next.length||next.some(id=>!ids.has(id)||id===selected))return false;pins=next.slice();return true;}
 function rebase(pixel,b){const c=basis(b);if(!screen(pixel)||!c)return false;anchor=draft[selected].slice();start=pixel.slice();camera=c;return true;}
 function begin(pixel,b){if(draft||!selected)return false;draft=clone(saved);if(!rebase(pixel,b)){draft=null;return false;}gesture='edit';blocked=false;reason=null;return true;}
 function move(pixel){
  if(!draft||gesture!=='edit'||!screen(pixel))return false;
  const x=(pixel[0]-start[0])*camera.unitsPerPixel,y=-(pixel[1]-start[1])*camera.unitsPerPixel;
  const target=anchor.map((v,i)=>v+camera.right[i]*x+camera.up[i]*y);
  try{
   // Original lengths are immutable across all edits and history operations.
   // Start each proposal from the last accepted committed pose, not an accumulating per-frame result.
   const r=solveGrab({points:saved,restPoints:rest,links,grab:selected,target,pins,iterations,tolerance});
   if(!r.ok){blocked=true;reason='unreachable-or-not-converged';return false;}
   draft=clone(r.points);blocked=false;reason=null;return true;
  }catch{blocked=true;reason='invalid-target';return false;}
 }
 function cameraStart(){if(gesture!=='edit'||!draft)return false;gesture='camera';return true;}
 function cameraEnd(){if(gesture!=='camera')return false;gesture='paused';return true;}
 function lift(){if(gesture!=='edit')return false;gesture='paused';return true;}
 function resume(pixel,b){if(gesture!=='paused'||!draft||!rebase(pixel,b))return false;gesture='edit';return true;}
 function clear(){draft=null;anchor=null;start=null;camera=null;gesture='idle';blocked=false;reason=null;}
 function commit(){
  if(!draft||gesture==='camera'||blocked)return false;
  if(Object.keys(saved).some(id=>distance(saved[id],draft[id])>1e-12)){history.push(clone(saved));if(history.length>maxHistory)history.shift();saved=clone(draft);future=[];}
  clear();return true;
 }
 function cancel(){if(!draft)return false;clear();return true;}
 function undo(){if(draft||!history.length)return false;future.push(clone(saved));saved=history.pop();return true;}
 function redo(){if(draft||!future.length)return false;history.push(clone(saved));saved=future.pop();return true;}
 return Object.freeze({state,select,setPins,begin,move,cameraStart,cameraEnd,lift,resume,commit,cancel,undo,redo});
}
