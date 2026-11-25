/* PLACE01a – shared XYZ reference resolver. */
(function(root){'use strict';
function resolve(x,z,mode,offset,sample,water){
 if(![x,z,offset].every(Number.isFinite)||typeof sample!=='function')return null;
 const ground=sample(x,z);if(!Number.isFinite(ground))return null;
 let ref=ground;
 if(mode==='water'){
 if(!water||!water.visible||!water.water||![water.x,water.y,water.z,water.rx,water.rz].every(Number.isFinite)||water.rx<=0||water.rz<=0||((x-water.x)/water.rx)**2+((z-water.z)/water.rz)**2>1||ground>water.y)return null;
 ref=water.y;
 }else if(mode==='absolute')ref=0;
 else if(mode==='ground'||mode==='air')offset=Math.max(0,offset);
 else if(mode==='underground')offset=Math.min(0,offset);
 else return null;
 const y=ref+offset;if(!Number.isFinite(y))return null;
 return {point:[x,y,z],reference:ref,ground,offset,mode};
}
root.AstralPlace01Core=Object.freeze({resolve});
})(typeof window==='undefined'?globalThis:window);