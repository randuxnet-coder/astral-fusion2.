/* PUPU-ANIM-22 — fixed burrow traversal with articulated entry and emergence.
 * Existing entrances only; no terrain edits, tunnel creation, or editor dependencies.
 */
(()=>{'use strict';
if(window.AstralPupuAnimation22)return;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>{const u=clamp(t,0,1);return u*u*(3-2*u);};
function sample(input={}){
 const phase=input.phase||'idle',u=clamp(Number(input.progress)||0,0,1),wave=Math.sin((Number(input.time)||0)*15);
 const crawl=phase==='enter'||phase==='underground'||phase==='emerge';
 const a={'shoulder-L':0,'shoulder-R':0,'elbow-L':0,'elbow-R':0,'hip-L':0,'hip-R':0,'knee-L':0,'knee-R':0,neck:0,'ear-L':0,'ear-R':0,'tail-root':0,'spine-pitch':0,'body-bounce':0,'body-lean':0};
 if(phase==='approach'){const t=smooth(u);a['spine-pitch']=.13*t;a.neck=-.11*t;a['shoulder-L']=a['shoulder-R']=-.12*t;a['hip-L']=a['hip-R']=.08*t;a['ear-L']=a['ear-R']=-.16*t;}
 else if(crawl){const entering=phase==='enter',underground=phase==='underground',tuck=underground?1:entering?u:1-u,reach=entering?smooth(u):phase==='emerge'?1-smooth(u):.55;
 a['shoulder-L']=-.42*reach+.055*wave;a['shoulder-R']=-.42*reach-.055*wave;a['elbow-L']=-.34-.09*Math.max(0,wave);a['elbow-R']=-.34-.09*Math.max(0,-wave);
 a['hip-L']=.20*tuck;a['hip-R']=.20*tuck;a['knee-L']=-.48*tuck;a['knee-R']=-.48*tuck;a.neck=-.25*tuck;a['ear-L']=-.48*tuck;a['ear-R']=-.45*tuck;a['tail-root']=.28*tuck;a['spine-pitch']=.20*tuck;a['body-bounce']=underground?0:.008*Math.abs(wave);}
 else if(phase==='recover'){const t=1-smooth(u);a['spine-pitch']=.10*t;a.neck=-.07*t;a['ear-L']=-.13*t;a['ear-R']=-.12*t;a['tail-root']=.10*t;}
 const rootDrop=phase==='underground'?-1.05:phase==='enter'?-1.05*smooth(u):phase==='emerge'?-1.05*(1-smooth(u)):0;
 return Object.freeze({phase,angles:Object.freeze(a),rootDrop});
}
window.AstralPupuAnimation22=Object.freeze({version:'PUPU-ANIM-22',sample});
})();