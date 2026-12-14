/* Astral D16N — assemble the existing Wizard house and D16M lift without
 * starting a new workspace. Astral consumes frame/prompt events; Liitutaulu
 * owns the native XYZ shaft and cabin geometry.
 */
(()=>{'use strict';
if(window.AstralWizardHouseLiftD16N)return;
const VERSION='D16N';
const STORE='astral.d16n.house-lift.v1';
let runtime=null,busy=false,last=null;
const emit=(name,detail)=>{
 try{window.dispatchEvent(new CustomEvent(name,{detail}));}catch(_){}
};
function status(){
 let saved=null;try{saved=JSON.parse(localStorage.getItem(STORE)||'null')}catch(_){}
 return {version:VERSION,busy,last,installed:!!runtime,ids:saved};
}
async function build(options={}){
 if(busy)return {ok:false,reason:'busy'};
 if(document.body.id!=='astral-3d-active')return {ok:false,reason:'open-3d-first'};
 const house=window.AstralWizardStarterD16K;
 const lift=window.AstralElevatorD16M;
 const bridge=window.AstralAnimationBridge;
 if(!house?.complete||!lift?.insert||!bridge?.insertCharacter)
  return {ok:false,reason:'native-house-or-lift-module-unavailable'};
 busy=true;
 try{
  // D16K.complete appends to the current native 3D workspace. Never call startNew().
  const houseResult=await house.complete();
  if(!houseResult?.ok)return last={ok:false,stage:'house',house:houseResult};
  const frame=(state)=>{
   emit('astral:wizard-lift-frame',state);
   if(typeof options.onFrame==='function')options.onFrame(state);
  };
  const prompt=(question)=>{
   emit('astral:wizard-lift-prompt',question);
   if(typeof options.onPrompt==='function')options.onPrompt(question);
  };
  const inserted=lift.insert({
   origin:options.origin||[0,0,0],
   width:options.width||.58,depth:options.depth||.62,
   startFloor:Number.isInteger(options.startFloor)?options.startFloor:1,
   onFrame:frame,onPrompt:prompt,
   onArrive:state=>{emit('astral:wizard-lift-arrived',state);options.onArrive?.(state);}
  });
  if(!inserted?.ok)return last={ok:false,stage:'lift',house:houseResult,lift:inserted};
  runtime=inserted;
  const saved={version:VERSION,shaftId:inserted.shaftId,cabinId:inserted.cabinId,
   origin:options.origin||[0,0,0],at:Date.now()};
  try{localStorage.setItem(STORE,JSON.stringify(saved));}catch(_){}
  last={ok:true,version:VERSION,house:houseResult,lift:{shaftId:inserted.shaftId,
   cabinId:inserted.cabinId,dimensions:inserted.model.dimensions},
   integration:'native XYZ geometry inserted; Astral frame/prompt events exposed',
   runtimeMovement:'requires Astral game-loop listener for astral:wizard-lift-frame'};
  emit('astral:wizard-house-lift-ready',last);
  return last;
 }catch(error){
  last={ok:false,reason:String(error?.message||error)};
  return last;
 }finally{busy=false;}
}
function call(actorId=null){
 if(!runtime)return {ok:false,reason:'lift-not-built'};
 return runtime.controller.call(actorId);
}
function selectFloor(floor,actorId=null){
 if(!runtime)return {ok:false,reason:'lift-not-built'};
 if(actorId)runtime.controller.attachRider(actorId);
 return runtime.controller.selectFloor(floor,actorId);
}
function step(dt){
 if(!runtime)return null;
 return runtime.controller.step(dt);
}
function detachRider(){runtime?.controller.detachRider();}
window.AstralWizardHouseLiftD16N=Object.freeze({
 version:VERSION,build,call,selectFloor,step,detachRider,status,
 get controller(){return runtime?.controller||null;}
});
})();