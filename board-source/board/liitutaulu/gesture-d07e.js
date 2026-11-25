/* ASTRAL D07e: one-gesture XYZ motion capture into the SAME editable route model.
   A route may carry optional timestamps; no parallel drawing or second canvas. */
(()=>{'use strict';
if(window.AstralGestureD07e)return;
const R=()=>window.AstralRoutesD07a, B=()=>window.AstralAnimationBridge;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=12);
const limit=x=>Math.max(-12,Math.min(12,x));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let armed=null,drag=null,stage=null,canvas=null;
const status=()=>({armed:!!armed,dragging:!!drag,owner:armed?.owner||null,points:drag?.id?R()?.get(drag.id)?.points.length||0:0});
function note(fi,en){armed?.context?.notify?.(tr(fi,en));}
function discard(){
 if(drag?.id)R()?.deleteRoute?.(drag.id);
 drag=null;R()?.setVisible?.(false);
}
function cancel(){
 const prior=!!armed;if(!prior)return false;
 const context=armed.context,original=drag?.original;
 discard();armed=null;canvas?.classList?.remove('astral-d07e-grab');
 // A cancelled preview must restore exactly the previous route binding.
 // Never replace a saved scene or break the earlier movement/layers.
 if(original&&context.entry?.()?.id===original.id){
  context.update?.({routeId:original.routeId??null,followRoute:original.followRoute===true,
   routeSeconds:original.routeSeconds??12,turnWithPath:original.turnWithPath!==false});
  context.seek?.(0);
 }
 return true;
}
function start(context){
 if(armed){cancel();return false;}
 const entry=context?.entry?.(),bridge=B();
 if(!entry||!bridge?.resolve?.(entry.id)||!bridge?.actorCenter?.(entry.id)||!R()?.create){context?.notify?.(tr('Valitse ensin hahmo.','Choose a character first.'));return false;}
 context.stop?.();
 const center=bridge.actorCenter(entry.id);
 if(!valid(center)){context?.notify?.(tr('Hahmon sijaintia ei löydy.','Cannot locate the character.'));return false;}
 armed={owner:entry.id,context};canvas?.classList?.add('astral-d07e-grab');
 note('Tartu hahmoon sormella ja liikuta. Irrota sormi tallentaaksesi.','Touch and move the character. Release to save.');return true;
}
function candidate(e){
 if(!armed||!canvas||(e.target!==canvas&&!canvas.contains(e.target)))return false;
 if(e.pointerType==='mouse'&&e.button!==0)return false;
 return true;
}
function swallow(e){e.preventDefault();e.stopImmediatePropagation();}
function onDown(e){
 if(!candidate(e))return;
 swallow(e);
 if(drag){discard();note('Kahden sormen ele perui nauhoituksen. Kokeile yhdellä sormella.','Two-finger gesture cancelled the recording. Try one finger.');cancel();return;}
 const center=B()?.actorCenter?.(armed.owner);
 const projected=valid(center)?B()?.project?.(center):null;
 if(!projected||!Number.isFinite(projected.x)||!Number.isFinite(projected.y)||
    Math.hypot(projected.x-e.clientX,projected.y-e.clientY)>105){
  note('Tartu hahmon vartalon kohdalle.','Touch near the character’s body.');return;
 }
 drag={pointerId:e.pointerId,owner:armed.owner,center:center.slice(),start:[e.clientX,e.clientY],startedAt:e.timeStamp,
       id:null,lastAt:0,original:{...armed.context.entry?.()},dragged:false};
 try{canvas.setPointerCapture?.(e.pointerId);}catch{}
}
function onMove(e){
 if(!drag||e.pointerId!==drag.pointerId)return;swallow(e);
 const dx=e.clientX-drag.start[0],dy=e.clientY-drag.start[1];
 if(Math.hypot(dx,dy)<9&&!drag.id)return;
 const delta=B()?.worldDrag?.(drag.center,dx,dy);
 if(!valid(delta))return;
 const world=drag.center.map((n,i)=>limit(n+delta[i]));
 if(!valid(world))return;
 const seconds=clamp((e.timeStamp-drag.startedAt)/1000,0,12);
 if(!drag.id){
  const id=R()?.create?.(drag.owner);
  if(!id){note('Reittejä on liikaa. Poista vanha reitti tai käytä tarkkoja työkaluja.','Too many routes. Remove an old route first.');cancel();return;}
  drag.id=id;
  if(!R().append(id,drag.center,0)){discard();cancel();return;}
  R().setMode?.('camera');R().setVisible?.(true);
 }
 const old=R().get(drag.id)?.points.length||0;
 if(old<64){
  // Timed XYZ points are also available in the full route editor.
  if(R().append(drag.id,world,+seconds.toFixed(3)))drag.dragged=true;
 }
 if(drag.dragged){
   const duration=clamp(Math.max(1,seconds),1,12),entry=armed?.context?.entry?.();
   if(entry&&entry.id===drag.owner){
     armed.context.update?.({routeId:drag.id,followRoute:true,routeSeconds:duration,turnWithPath:true});
     armed.context.seek?.(duration);
   }
 }
}
function onUp(e){
 if(!drag||e.pointerId!==drag.pointerId)return;swallow(e);
 if(e.type==='pointercancel'){cancel();return;}
 // Include final position even when the browser coalesced the last move.
 const snapshot=drag,entry=armed?.context?.entry?.();const route=R()?.get?.(snapshot.id);
 if(!snapshot.dragged||!route||route.points.length<2||!entry||entry.id!==snapshot.owner){
   cancel();return;
 }
 const finalTime=clamp(Math.max(.7,(e.timeStamp-snapshot.startedAt)/1000),1,12);
 const context=armed.context;
 const patch={routeId:snapshot.id,followRoute:true,routeSeconds:finalTime,turnWithPath:true};
 drag=null;armed=null;canvas?.classList?.remove('astral-d07e-grab');R()?.setVisible?.(false);
 context.commit?.(patch);context.seek?.(0);context.notify?.(tr('Liike tallennettu! Voit avata saman reitin tarkkaan muokkaukseen.','Movement saved! Open the same route for precise editing.'));
 context.refreshPanel?.();
}
function install(container,viewport){
 if(!container||!viewport||canvas)return false;
 stage=container;canvas=viewport;
 for(const [event,fn] of [['pointerdown',onDown],['pointermove',onMove],['pointerup',onUp],['pointercancel',onUp]]){
  // Capturing listener only intercepts touches explicitly armed by the user.
  stage.addEventListener(event,fn,true);
 }
 const css=document.createElement('style');css.textContent='#astral-3d-canvas.astral-d07e-grab{touch-action:none!important;cursor:grab}';
 document.head.append(css);return true;
}
window.AstralGestureD07e=Object.freeze({version:'D07e',install,start,cancel,status});
})();