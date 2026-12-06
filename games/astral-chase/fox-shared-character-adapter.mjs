// CP06d-C: adapt the edited Liitutaulu Fox library into the shared character contract.
// The editable source packet is retained alongside the runtime mesh; this is a candidate,
// not an approval or activation step. Animation clips remain unbound until authored channels exist.
import { buildFoxCharacter } from "./fox-character.mjs";
import { auditFoxGallerySourcePacket } from "./fox-gallery-audit.mjs";
import { triangulateFoxLibraryPacket } from "./fox-gallery-mesh.mjs";
import {
  SHARED_CHARACTER_SCHEMA, SHARED_CHARACTER_COORDINATES, validateSharedCharacterPacket
} from "./shared-character-contract.mjs";

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const round5=v=>+Number(v).toFixed(5);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const centerOf=points=>points.reduce((sum,p)=>add(sum,p),[0,0,0]).map(v=>v/points.length);
const cleanId=value=>String(value).toLowerCase().replace(/[^a-z0-9._-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60);
const color=value=>{
  const match=/^#([0-9a-f]{6})$/i.exec(value||"");
  if(!match)throw new TypeError("fox-shared-material-color-invalid");
  const n=parseInt(match[1],16);
  return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255,1].map(round5);
};
const identityInverseAt=position=>[
  1,0,0,0, 0,1,0,0, 0,0,1,0,
  round5(-position[0]),round5(-position[1]),round5(-position[2]),1
];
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
  const b=1/Math.pow(distance(point,parent)+.025,2);
  const sum=a+b;
  return [{jointId,weight:round5(a/sum)},{jointId:parentId,weight:round5(1-a/sum)}];
}

export function buildFoxSharedCharacterPacket(sourcePacket,options={}){
  if(!sourcePacket||typeof sourcePacket!=="object")throw new TypeError("fox-library-packet-required");
  const sourceAudit=auditFoxGallerySourcePacket(sourcePacket);
  if(!sourceAudit.ok)throw new TypeError("fox-library-source-invalid:"+sourceAudit.errors.join(","));
  // Always regenerate from saved editable XYZ coordinates; stale generated surfaces are ignored.
  const generated=triangulateFoxLibraryPacket(sourcePacket,{latitudes:8,longitudes:12});
  const rig=buildFoxCharacter(options.state||{}).rig;
  const rigByName=new Map(rig.map(bone=>[bone.name,bone]));
  const sourceByJoint=new Map(generated.strokes.map(part=>[part.jointName,part]));
  const centers=new Map();
  for(const bone of rig){
    const part=sourceByJoint.get(bone.name);
    centers.set(bone.name,part?centerOf(part.points):[0,0,0]);
  }
  const joints=rig.map(bone=>{
    const position=centers.get(bone.name),parentPosition=bone.parent?centers.get(bone.parent):[0,0,0];
    return {
      id:"fox-"+cleanId(bone.name),parent:bone.parent?"fox-"+cleanId(bone.parent):null,
      bindPosition:sub(position,parentPosition).map(round5),bindRotation:[0,0,0,1],bindScale:[1,1,1],
      inverseBindMatrix:identityInverseAt(position)
    };
  });
  const materials=sourcePacket.materials.map(item=>({
    id:item.id,baseColor:color(item.color),roughness:.92,metallic:0,textures:[],
    sourceTexture:item.texture||null
  }));
  const materialIds=new Set(materials.map(item=>item.id));
  const meshParts=generated.strokes.map(part=>{
    const jointId="fox-"+cleanId(part.jointName);
    const bone=rigByName.get(part.jointName);
    if(!bone)throw new TypeError("fox-shared-rig-joint-missing:"+part.jointName);
    if(!materialIds.has(part.material))throw new TypeError("fox-shared-material-missing:"+part.material);
    const vertices=part.surfaceVertices.map(p=>p.map(round5));
    return {
      id:cleanId(part.sourceId),materialId:part.material,vertices,
      triangles:part.triangles.map(face=>face.slice()),
      normals:part.normals.map(n=>n.map(round5)),uvs:part.uvs.map(uv=>uv.map(round5)),
      skinWeights:vertices.map(point=>normalizedWeights(point,part.jointName,bone.parent,centers)),
      sourcePartId:part.sourceId,sourceJointName:part.jointName,sourceParentJoint:part.parentJoint
    };
  });
  const version=Number.isInteger(sourcePacket.version)&&sourcePacket.version>0?sourcePacket.version:1;
  const packet={
    schema:SHARED_CHARACTER_SCHEMA,characterId:"astral-kettu",modelId:"astral-fox-01",version,
    coordinateSystem:SHARED_CHARACTER_COORDINATES,
    rig:{joints},materials,meshParts,animationBindings:[],
    animationMetadata:{status:"not-bound",reason:"fox-rig-is-procedural-state-driven; authored shared animation clips are not yet present"},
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
  return {packet,validation,sourceAudit,meshBuild:generated.meshBuild,animationReady:false};
}
