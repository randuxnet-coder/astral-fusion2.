// CP06d-D: bind Fox's shared rig to the actual edited XYZ-derived mesh frames.
// This produces a validated candidate only; it does not register, approve or activate Fox.
import { buildFoxCharacter } from "./fox-character.mjs";
import { auditFoxGallerySourcePacket } from "./fox-gallery-audit.mjs";
import { triangulateFoxLibraryPacket } from "./fox-gallery-mesh.mjs";
import { buildFoxProceduralAnimationData } from "./fox-procedural-animation.mjs";
import {
  SHARED_CHARACTER_SCHEMA, SHARED_CHARACTER_COORDINATES, validateSharedCharacterPacket
} from "./shared-character-contract.mjs";

const round5=v=>+Number(v).toFixed(5);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const cleanId=value=>String(value).toLowerCase().replace(/[^a-z0-9._-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60);
const color=value=>{
  const match=/^#([0-9a-f]{6})$/i.exec(value||"");
  if(!match)throw new TypeError("fox-shared-material-color-invalid");
  const n=parseInt(match[1],16);
  return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255,1].map(round5);
};
const identity=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function multiply4(a,b){
  const out=Array(16).fill(0);
  for(let c=0;c<4;c++)for(let r=0;r<4;r++)
    out[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];
  return out;
}
function inverseRigid(m){
  const r00=m[0],r01=m[4],r02=m[8],r10=m[1],r11=m[5],r12=m[9],r20=m[2],r21=m[6],r22=m[10];
  const x=m[12],y=m[13],z=m[14];
  return [
    r00,r01,r02,0, r10,r11,r12,0, r20,r21,r22,0,
    -(r00*x+r10*y+r20*z),-(r01*x+r11*y+r21*z),-(r02*x+r12*y+r22*z),1
  ].map(round5);
}
function matrixFromFrame(frame){
  if(!frame||!Array.isArray(frame.center)||frame.center.length!==3||
     !frame.center.every(Number.isFinite)||!Array.isArray(frame.axes)||frame.axes.length!==3||
     frame.axes.some(axis=>!Array.isArray(axis)||axis.length!==3||!axis.every(Number.isFinite)))
    throw new TypeError("fox-bind-frame-invalid");
  return [
    ...frame.axes[0],0,...frame.axes[1],0,...frame.axes[2],0,
    ...frame.center,1
  ].map(round5);
}
function quaternionFromMatrix(m){
  const r00=m[0],r01=m[4],r02=m[8],r10=m[1],r11=m[5],r12=m[9],r20=m[2],r21=m[6],r22=m[10];
  const trace=r00+r11+r22;let x,y,z,w;
  if(trace>0){const s=Math.sqrt(trace+1)*2;w=.25*s;x=(r21-r12)/s;y=(r02-r20)/s;z=(r10-r01)/s;}
  else if(r00>r11&&r00>r22){const s=Math.sqrt(1+r00-r11-r22)*2;w=(r21-r12)/s;x=.25*s;y=(r01+r10)/s;z=(r02+r20)/s;}
  else if(r11>r22){const s=Math.sqrt(1+r11-r00-r22)*2;w=(r02-r20)/s;x=(r01+r10)/s;y=.25*s;z=(r12+r21)/s;}
  else{const s=Math.sqrt(1+r22-r00-r11)*2;w=(r10-r01)/s;x=(r02+r20)/s;y=(r12+r21)/s;z=.25*s;}
  const n=Math.hypot(x,y,z,w)||1;
  return [x/n,y/n,z/n,w/n].map(round5);
}
const stableString=value=>{
  if(Array.isArray(value))return "["+value.map(stableString).join(",")+"]";
  if(value&&typeof value==="object")return "{"+Object.keys(value).sort().map(k=>JSON.stringify(k)+":"+stableString(value[k])).join(",")+"}";
  return JSON.stringify(value);
};
function sourceChecksum(packet){
  const text=stableString(packet);let hash=0x811c9dc5;
  for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,0x01000193);}
  return "fnv1a32:"+((hash>>>0).toString(16).padStart(8,"0"));
}
function normalizedWeights(point,jointName,parentName,centers){
  const primary=centers.get(jointName),jointId="fox-"+cleanId(jointName);
  if(!primary)throw new TypeError("fox-shared-joint-center-missing:"+jointName);
  if(!parentName)return [{jointId,weight:1}];
  const parent=centers.get(parentName),parentId="fox-"+cleanId(parentName);
  if(!parent)throw new TypeError("fox-shared-parent-center-missing:"+parentName);
  const a=1/Math.pow(distance(point,primary)+.025,2);
  const b=1/Math.pow(distance(point,parent)+.025,2),sum=a+b;
  const first=round5(a/sum);
  return [{jointId,weight:first},{jointId:parentId,weight:round5(1-first)}];
}
const NEUTRAL_STATE=Object.freeze({
  motionFrom:"idle",motionTo:"idle",motionBlend:1,tick:0,turnDirection:0,
  catchPhase:-1,eatPhase:-1,facingYaw:0,expression:"neutral",gaze:[0,0],blink:0,soundDirection:0
});

export function buildFoxSharedCharacterPacket(sourcePacket,options={}){
  if(!sourcePacket||typeof sourcePacket!=="object")throw new TypeError("fox-library-packet-required");
  const sourceAudit=auditFoxGallerySourcePacket(sourcePacket);
  if(!sourceAudit.ok)throw new TypeError("fox-library-source-invalid:"+sourceAudit.errors.join(","));
  // Ignore cached generated surfaces: rebuild from the currently saved editable XYZ source.
  const generated=triangulateFoxLibraryPacket(sourcePacket,{latitudes:8,longitudes:12});
  const rig=buildFoxCharacter({...NEUTRAL_STATE,...(options.state||{})}).rig;
  const rigByName=new Map(rig.map(bone=>[bone.name,bone]));
  const sourceByJoint=new Map(generated.strokes.map(part=>[part.jointName,part]));
  const worldFrames=new Map(),centers=new Map();
  for(const bone of rig){
    const part=sourceByJoint.get(bone.name);
    const world=part?matrixFromFrame(part.surfaceFrame):(bone.parent?worldFrames.get(bone.parent):identity());
    if(!world)throw new TypeError("fox-bind-parent-frame-missing:"+bone.name);
    worldFrames.set(bone.name,world);
    centers.set(bone.name,part?part.surfaceFrame.center.slice():(bone.parent?centers.get(bone.parent):[0,0,0]));
  }
  const joints=rig.map(bone=>{
    const world=worldFrames.get(bone.name),parentWorld=bone.parent?worldFrames.get(bone.parent):identity();
    const local=multiply4(inverseRigid(parentWorld),world);
    return {
      id:"fox-"+cleanId(bone.name),parent:bone.parent?"fox-"+cleanId(bone.parent):null,
      bindPosition:local.slice(12,15).map(round5),bindRotation:quaternionFromMatrix(local),bindScale:[1,1,1],
      bindLocalMatrix:local.map(round5),inverseBindMatrix:inverseRigid(world),bindWorldMatrix:world.map(round5)
    };
  });
  const materials=sourcePacket.materials.map(item=>({
    id:item.id,baseColor:color(item.color),roughness:.92,metallic:0,textures:[],
    sourceTexture:item.texture||null
  }));
  const materialIds=new Set(materials.map(item=>item.id));
  const meshParts=generated.strokes.map(part=>{
    const bone=rigByName.get(part.jointName);
    if(!bone)throw new TypeError("fox-shared-rig-joint-missing:"+part.jointName);
    if(!materialIds.has(part.material))throw new TypeError("fox-shared-material-missing:"+part.material);
    const vertices=part.surfaceVertices.map(p=>p.map(round5));
    return {
      id:cleanId(part.sourceId),materialId:part.material,vertices,
      triangles:part.triangles.map(face=>face.slice()),
      normals:part.normals.map(n=>n.map(round5)),uvs:part.uvs.map(uv=>uv.map(round5)),
      skinWeights:vertices.map(point=>normalizedWeights(point,part.jointName,bone.parent,centers)),
      sourcePartId:part.sourceId,sourceJointName:part.jointName,sourceParentJoint:part.parentJoint,
      bindFrame:part.surfaceFrame
    };
  });
  const animation=buildFoxProceduralAnimationData(joints);
  const version=Number.isInteger(sourcePacket.version)&&sourcePacket.version>0?sourcePacket.version:1;
  const packet={
    schema:SHARED_CHARACTER_SCHEMA,characterId:"astral-kettu",modelId:"astral-fox-01",version,
    coordinateSystem:SHARED_CHARACTER_COORDINATES,
    rig:{joints},materials,meshParts,animationBindings:animation.bindings,animationClips:animation.clips,
    animationMetadata:animation.metadata,
    editableSource:{
      schema:sourcePacket.schema,version:sourcePacket.version,
      parts:generated.strokes.map(part=>({
        sourceId:part.sourceId,jointName:part.jointName,parentJoint:part.parentJoint,material:part.material,
        points:part.points.map(p=>p.map(round5)),edges:part.edges.map(edge=>edge.slice())
      }))
    },
    source:{project:"liitutaulu",modelId:"astral-fox-01",version:sourcePacket.version,checksum:sourceChecksum(sourcePacket)}
  };
  const validation=validateSharedCharacterPacket(packet);
  if(!validation.ok)throw new TypeError("fox-shared-packet-invalid:"+validation.errors.join(","));
  return {packet,validation,sourceAudit,meshBuild:generated.meshBuild,animationReady:true,animationDataReady:true,runtimeAnimationReady:false,bindPoseReady:true};
}
