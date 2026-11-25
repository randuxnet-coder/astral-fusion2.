/* Astral D16ZF: frame the active juggling performer with the native camera.
   One-time setup only; all ordinary free-camera gestures remain available. */
(()=>{'use strict';
if(window.AstralJuggleFocusD16ZF)return;
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
function focusActor(id){
 const bridge=window.AstralAnimationBridge;
 const p=bridge?.actorFrameCenter?.(id)||bridge?.actorCenter?.(id);
 if(!valid(p))return{ok:false,reason:'missing-actor-center'};
 // Native house/city 3D viewer controls the same camera used by the animator.
 const cam=window.AstralWizardResidenceNativeD15C;
 if(!cam?.focus?.(p,3.0))return{ok:false,reason:'camera-unavailable'};
 const canvas=document.getElementById('astral-3d-canvas');
 if(canvas&&typeof WheelEvent==='function'){
  const r=canvas.getBoundingClientRect();
  // One standard WebGL zoom gesture, dispatched once, not a new camera loop.
  canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:-1,clientX:r.left+r.width/2,
    clientY:r.top+r.height/2,bubbles:true,cancelable:true}));
 }
 return{ok:true,actorId:id,target:p.slice(),mode:'native-free-camera'};
}
window.AstralJuggleFocusD16ZF=Object.freeze({version:'D16ZF',focus:focusActor});
})();