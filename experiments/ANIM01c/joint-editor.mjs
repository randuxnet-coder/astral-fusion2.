// ANIM01c: touch-first edit session over the generic joint rig.
// No DOM or second renderer; host routes gestures and renders the returned pose.
// One session per actor; no writes until explicit commit. All values relative to rest.
import {poseRig} from '../ANIM01b/rig.mjs';
const clone=x=>JSON.parse(JSON.stringify(x));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const has=(o,k)=>Object.hasOwn(o,k);
export function createJointEditor(rig,{initial={},maxHistory=20}={}){
 if(!Number.isInteger(maxHistory)||maxHistory<1||maxHistory>100)throw Error('invalid history limit');
 const byId=new Map(rig.joints.map(j=>[j.id,j]));
 function normalize(v){return Object.fromEntries(Object.entries(poseRig(rig,v).applied));}
 let saved=normalize(initial),draft=null,selected=null,gesture='idle',undo=[],redo=[];
 const state=()=>({selected,gesture,editing:draft!==null,values:clone(draft||saved),committed:clone(saved),canUndo:undo.length>0&&draft===null,canRedo:redo.length>0&&draft===null});
 function select(id){
  if(gesture!=='idle'||draft!==null||!byId.has(id))return false;
  selected=id;return true;
 }
 function begin(){
  if(!selected||byId.get(selected).type==='fixed'||draft!==null||gesture!=='idle')return false;
  draft=clone(saved);gesture='edit';return true;
 }
 function update(value,axis){
  if(!draft||gesture!=='edit')return false;
  const joint=byId.get(selected);let v=value;
  if(joint.type==='ball'&&axis!==undefined){
   if(!['x','y','z'].includes(axis)||!Number.isFinite(value))return false;
   v=draft[selected].slice();v[['x','y','z'].indexOf(axis)]=value;
  }
  try{const next=normalize({...draft,[selected]:v});draft=next;return true;}catch{return false;}
 }
 // Two-finger gestures go to the existing camera controller, never to joint editing.
 // A host must rebase the finger-drag origin when resume() succeeds.
 function cameraStart(){if(!draft||gesture!=='edit')return false;gesture='camera';return true;}
 function cameraEnd(){if(!draft||gesture!=='camera')return false;gesture='paused';return true;}
 function resume(){if(!draft||gesture!=='paused')return false;gesture='edit';return true;}
 function commit(){
  if(!draft||gesture==='camera')return false;
  if(!same(saved,draft)){undo.push(clone(saved));if(undo.length>maxHistory)undo.shift();saved=clone(draft);redo=[];}
  draft=null;gesture='idle';return true;
 }
 function cancel(){if(!draft)return false;draft=null;gesture='idle';return true;}
 function undoEdit(){if(draft||!undo.length)return false;redo.push(clone(saved));saved=undo.pop();return true;}
 function redoEdit(){if(draft||!redo.length)return false;undo.push(clone(saved));saved=redo.pop();return true;}
 function controls(){
  const j=byId.get(selected);if(!j)return null;
  return {id:j.id,type:j.type,editable:j.type!=='fixed',axis:j.axis?.slice()||null,limits:j.limits?clone(j.limits):null,unit:j.type==='slide'?'scene-units':j.type==='fixed'?null:'radians',continuous:j.type==='spin',channels:j.type==='ball'?['x','y','z']:j.type==='fixed'?[]:['value']};
 }
 return Object.freeze({state,select,begin,update,cameraStart,cameraEnd,resume,commit,cancel,undo:undoEdit,redo:redoEdit,controls,preview:()=>poseRig(rig,draft||saved)});
}
