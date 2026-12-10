/* Astral PUPU-07 — deterministic UV mapping metadata for rabbit surfaces.
 * This stage prepares UV coordinates and material descriptors only.
 * The current Astral WebGL renderer is vertex-colour based; visible image-texture
 * sampling is deliberately deferred to a separately gated renderer stage.
 */
(()=>{'use strict';
if(window.AstralPupuTexture07)return;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const MATERIALS=Object.freeze({
 fur:{base:'#e9e4d7',roughness:.92,pattern:'short-fur',scale:18},
 belly:{base:'#d6e5e3',roughness:.96,pattern:'soft-fur',scale:12},
 'inner-ear':{base:'#d99cac',roughness:.78,pattern:'fine-satin',scale:10},
 eye:{base:'#243449',roughness:.18,pattern:'gloss',scale:1},
 nose:{base:'#d9859a',roughness:.32,pattern:'soft-gloss',scale:4},
 paw:{base:'#dfc9c4',roughness:.88,pattern:'short-fur',scale:9},
 claw:{base:'#eee6da',roughness:.42,pattern:'keratin',scale:2},
 whisker:{base:'#c9d4d2',roughness:.7,pattern:'smooth',scale:1}
});
function materialFor(part){const key=part?.pupuMaterial||'fur';return{key,...(MATERIALS[key]||MATERIALS.fur)};}
function mapPart(part){
 const frame=part?.pupuTextureFrame;
 if(!frame||!Array.isArray(part.points)||!Array.isArray(frame.basis)||frame.basis.length!==3)return null;
 const radii=frame.radii,center=frame.center,basis=frame.basis;
 if(!Array.isArray(radii)||radii.length!==3||radii.some(v=>!Number.isFinite(v)||v<=0)||
    !Array.isArray(center)||center.length!==3||center.some(v=>!Number.isFinite(v)))return null;
 const uv=part.points.map(p=>{
  const delta=p.map((v,i)=>v-center[i]),local=basis.map((axis,i)=>dot(delta,axis)/radii[i]);
  const length=Math.hypot(...local)||1;
  return [+((Math.atan2(local[2],local[0])/(2*Math.PI)+1)%1).toFixed(7),
   +(Math.acos(clamp(local[1]/length,-1,1))/Math.PI).toFixed(7)];
 });
 const faces=Array.isArray(part.skin?.faces)?part.skin.faces:[];
 const faceUvs=faces.filter(face=>Array.isArray(face)&&face.length>=3&&face.every(i=>Number.isInteger(i)&&uv[i]))
  .map(face=>{const values=face.map(i=>uv[i].slice()),us=values.map(x=>x[0]);
   if(Math.max(...us)-Math.min(...us)>.5)for(const value of values)if(value[0]<.5)value[0]=+(value[0]+1).toFixed(7);
   return{indices:face.slice(),uv:values};});
 return{...part,pupuTexture07:{version:1,material:materialFor(part),uv,faceUvs,
  seamFaces:faceUvs.filter(f=>Math.max(...f.uv.map(x=>x[0]))>1).length}};
}
function attachFaces(part,faces){
 const texture=part?.pupuTexture07;
 if(texture?.version!==1||!Array.isArray(texture.faceUvs)||!Array.isArray(faces)||!Array.isArray(part.points))return faces;
 return faces.map(face=>{
  if(!Array.isArray(face?.v)||face.v.length<3)return face;
  const indices=face.v.map(point=>part.points.indexOf(point));
  if(indices.some(i=>i<0))return face;
  const entry=texture.faceUvs.find(candidate=>Array.isArray(candidate.indices)&&candidate.indices.length===indices.length&&candidate.indices.every((v,i)=>v===indices[i]));
  return entry?{...face,uv:entry.uv.map(q=>q.slice()),pupuMaterial:texture.material.key}:face;
 });
}
function build(model){
 const source=Array.isArray(model?.surfaceParts)?model.surfaceParts:[];
 const parts=source.map(mapPart).filter(Boolean),skipped=source.length-parts.length;
 return{version:'PUPU-07',parts,skipped,sourceParts:source.length,materials:Object.keys(MATERIALS),
  validation:validateParts(parts,source.length,skipped)};
}
function validateParts(parts,total,skipped){
 const finite=parts.every(p=>p.pupuTexture07.uv.length===p.points.length&&p.pupuTexture07.uv.every(uv=>
  uv.length===2&&uv.every(Number.isFinite)&&uv[0]>=0&&uv[0]<=1&&uv[1]>=0&&uv[1]<=1));
 const faces=parts.every(p=>p.pupuTexture07.faceUvs.every(f=>f.indices.length===f.uv.length&&f.uv.every(uv=>uv.every(Number.isFinite))));
 const materials=parts.every(p=>!!MATERIALS[p.pupuTexture07.material.key]);
 return{finite,faces,materials,sourceUnchanged:total===parts.length+skipped,parts:parts.length,skipped};
}
function validate(){
 const model=window.AstralPupuBody03?.build?.();if(!model)return{ok:false,reason:'PUPU-03 unavailable'};
 const before=JSON.stringify(model.surfaceParts),a=build(model),b=build(model);
 const deterministic=JSON.stringify(a.parts.map(p=>p.pupuTexture07))===JSON.stringify(b.parts.map(p=>p.pupuTexture07));
 const immutable=JSON.stringify(model.surfaceParts)===before;
 return{ok:a.validation.finite&&a.validation.faces&&a.validation.materials&&a.validation.sourceUnchanged&&deterministic&&immutable,
  ...a.validation,deterministic,immutable,materialCount:a.materials.length};
}
window.AstralPupuTexture07=Object.freeze({version:'PUPU-07',materials:()=>({...MATERIALS}),mapPart,attachFaces,build,validate});
})();