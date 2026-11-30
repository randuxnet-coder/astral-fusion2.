// Transient mechanism-channel schema for D07f. Persistence and UI are separate acceptance gates.
// All channels share D07f's supplied scene time and poseHierarchy; no private clock.
export function sampleMechanismTracks(raw,time,sample){
 const fail=reason=>({ok:false,reason});
 if(raw===undefined)return {ok:true,channels:[]};
 if(!Array.isArray(raw)||raw.length>48||!Number.isFinite(time)||typeof sample!=='function')return fail('mechanism-input');
 const channels=[],seen=new Set();
 for(const r of raw){
  if(!r||typeof r.partId!=='string'||!r.partId||r.partId.length>210||!['x','y','z'].includes(r.axis)||!['spin','slide'].includes(r.kind)||!['local','baseline'].includes(r.space??'local'))return fail('mechanism-track');
  const key=JSON.stringify([r.partId,r.kind,r.axis]);if(seen.has(key))return fail('duplicate-mechanism');seen.add(key);
  const c={partId:r.partId,kind:r.kind,axis:r.axis,space:r.space??'local'};
  if(r.kind==='spin'){
   if(!Number.isFinite(r.rate)||!Number.isFinite(r.phase??0)||!Number.isFinite(r.start??0)||(r.start??0)<0||
      (r.stop!==undefined&&(!Number.isFinite(r.stop)||r.stop<(r.start??0))))return fail('mechanism-spin');
   channels.push({...c,rate:r.rate,phase:r.phase??0,start:r.start??0,...(r.stop===undefined?{}:{stop:r.stop})});
  }else{
   if(!Array.isArray(r.keys)||r.keys.length<2||r.keys.length>48||r.keys[0]?.t!==0)return fail('mechanism-slide');
   const keys=[];
   for(const k of r.keys){
    if(!k||!Number.isFinite(k.t)||k.t<0||k.t>120||!Number.isFinite(k.distance)||(keys.length&&k.t<=keys[keys.length-1].t))return fail('mechanism-slide');
    keys.push({t:k.t,deg:k.distance});
   }
   const distance=sample({keys,loop:false},time);
   if(!Number.isFinite(distance))return fail('mechanism-slide');
   channels.push({...c,distance});
  }
 }
 return {ok:true,channels};
}
