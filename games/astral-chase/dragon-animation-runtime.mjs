// Deterministic articulated dragon animation for the shared Astral renderer.
// Deforms the imported native triangle mesh; it never substitutes proxy ellipsoids.
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=v=>Math.hypot(...v);
const unit=v=>{const n=norm(v);return n>1e-10?v.map(x=>x/n):null;};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rotateVector(v,axis,angle){
  const c=Math.cos(angle),s=Math.sin(angle),d=dot(axis,v),x=cross(axis,v);
  return v.map((n,i)=>n*c+x[i]*s+axis[i]*d*(1-c));
}
function rotatePoint(p,pivot,axis,angle){
  const moved=rotateVector(sub(p,pivot),axis,angle);
  return moved.map((v,i)=>v+pivot[i]);
}
function partFrame(part){
  const points=part?.points;
  const ids=part?.shape==="sphere"?[0,20,10]:[0,1,2];
  if(!Array.isArray(points)||ids.some(i=>!points[i]))return null;
  const origin=points[ids[0]],along=sub(points[ids[1]],origin),normal=cross(along,sub(points[ids[2]],origin));
  const x=unit(along),z=unit(normal);
  if(!x||!z)return null;
  return {origin,scale:norm(along),axes:[x,unit(cross(z,x)),z]};
}
function localToWorld(frame,local){
  return [0,1,2].map(k=>frame.axes.reduce((sum,axis,i)=>sum+axis[k]*local[i],0));
}
function animationAngle(id,seconds,clipId){
  const moving=clipId!=="dragon-idle";
  const speed=moving?1.0:.42;
  const phase=seconds*2*Math.PI*speed;
  const side=id.endsWith("L")?1:id.endsWith("R")?-1:1;
  if(id==="spine")return moving?Math.sin(phase*2)*.07:Math.sin(phase)*.025;
  if(/^neck[123]$/.test(id))return Math.sin(phase*.5-Number(id.slice(-1))*.22)*.035;
  if(id==="skull")return Math.sin(phase*.5)*.045;
  if(id==="jaw")return Math.max(0,Math.sin(phase*.5))*.09;
  if(/^humerus[LR]$/.test(id))return Math.sin(phase+side*.08)*(moving?.72:.16)*side;
  if(/^forearm[LR]$/.test(id))return Math.sin(phase+side*.08+.42)*(moving?.34:.08)*side;
  if(/^digit[LR][12]$/.test(id))return Math.sin(phase+.8)*.16*side;
  if(/^(fore|hind)[LR](upper|lower|foot)$/.test(id)){
    const hind=id.startsWith("hind"),lower=id.includes("lower"),foot=id.endsWith("foot");
    return Math.sin(phase+(side<0?Math.PI:0)+(hind?Math.PI:0))*(moving?.22:.035)*(lower?-1:1)*(foot?.5:1);
  }
  const tail=/^tail([1-6])$/.exec(id);
  if(tail)return Math.sin(phase*.7-Number(tail[1])*.34)*(moving?.22:.07);
  return 0;
}
function makeJointTransforms(character,clipId,tick){
  const joints=character.joints||[],parts=character.parts||[],owners=new Map((character.owners||[]).map(x=>[x.part,x.joint]));
  const partById=new Map(parts.map(p=>[p.id,p]));
  const byId=new Map(joints.map(j=>[j.id,j]));
  const result=new Map(),pose={};
  const seconds=tick/30;
  for(const joint of joints){
    const ownerEntry=[...owners.entries()].find(([,jointId])=>jointId===joint.id);
    const anchor=ownerEntry?partById.get(ownerEntry[0]):null;
    const frame=partFrame(anchor);
    if(!frame)continue;
    const pivot=frame.origin.map((v,k)=>v+localToWorld(frame,joint.offset)[k]*frame.scale);
    const axis=unit(localToWorld(frame,joint.axis));
    if(!axis)continue;
    const chain=[];let parent=joint.parent;
    while(parent){const transform=result.get(parent);if(!transform)break;chain.unshift(transform);parent=byId.get(parent)?.parent||null;}
    let worldPivot=pivot.slice(),worldAxis=axis.slice();
    for(const parentTransform of chain){
      worldPivot=rotatePoint(worldPivot,parentTransform.pivot,parentTransform.axis,parentTransform.angle);
      worldAxis=rotateVector(worldAxis,parentTransform.axis,parentTransform.angle);
    }
    worldAxis=unit(worldAxis);
    const angle=clamp(animationAngle(joint.id,seconds,clipId),-joint.limit*Math.PI/180,joint.limit*Math.PI/180);
    result.set(joint.id,{pivot:worldPivot,axis:worldAxis,angle});
    const half=angle/2;
    pose[joint.id]={translation:[0,0,0],rotation:[worldAxis[0]*Math.sin(half),worldAxis[1]*Math.sin(half),worldAxis[2]*Math.sin(half),Math.cos(half)],scale:[1,1,1]};
  }
  return {transforms:result,pose};
}
function jointChain(owner,character,transforms){
  const chain=[],joints=new Map((character.joints||[]).map(j=>[j.id,j]));
  let current=owner;
  while(current){
    const transform=transforms.get(current);
    if(transform)chain.unshift(transform);
    current=joints.get(current)?.parent||null;
  }
  return chain;
}
function transformPoints(points,chain){
  return points.map(vertex=>{
    let point=vertex.slice();
    for(const transform of chain)point=rotatePoint(point,transform.pivot,transform.axis,transform.angle);
    return point;
  });
}
function resolvePartId(value,partsById){
  if(typeof value!=="string")return null;
  if(partsById.has(value))return value;
  const stable="astral-dragon-01:"+value;
  return partsById.has(stable)?stable:null;
}
function recalculateNormals(vertices,triangles){
  const normals=Array.from({length:vertices.length},()=>[0,0,0]);
  for(const tri of triangles){
    const a=vertices[tri[0]],b=vertices[tri[1]],c=vertices[tri[2]],n=unit(cross(sub(b,a),sub(c,a)))||[0,1,0];
    for(const index of tri)normals[index]=n;
  }
  return normals;
}
export function animateDragonSharedMesh(mesh,character,clipId,tick){
  if(!mesh?.ok||!Array.isArray(mesh.meshParts)||!character?.ok||!Array.isArray(character.joints)||!Array.isArray(character.parts)||!Number.isFinite(tick)||typeof clipId!=="string")
    throw new TypeError("dragon-animation-input-invalid");
  const {transforms,pose}=makeJointTransforms(character,clipId,tick);
  const owners=new Map((character.owners||[]).map(x=>[x.part,x.joint]));
  const partsById=new Map(character.parts.map(part=>[part.id,part]));
  const transformedSources=new Map();
  for(const source of character.parts){
    const owner=owners.get(source.id)||null;
    transformedSources.set(source.id,transformPoints(source.points,jointChain(owner,character,transforms)));
  }
  const meshParts=mesh.meshParts.map(part=>{
    const source=partsById.get(part.id);
    const owner=owners.get(part.id)||null;
    let vertices=transformPoints(part.vertices,jointChain(owner,character,transforms));
    const sourceIndices=part.sourcePointIndices;
    if(source&&Array.isArray(sourceIndices)&&sourceIndices.length===vertices.length){
      const attachments=source.wingAttachments;
      if(Array.isArray(attachments)){
        vertices=vertices.map((vertex,vertexIndex)=>{
          const link=attachments[sourceIndices[vertexIndex]];
          if(!Array.isArray(link)||link.length!==2)return vertex;
          const boneId=resolvePartId(link[0],partsById),bone=boneId&&partsById.get(boneId);
          const moved=boneId&&transformedSources.get(boneId),pointIndex=link[1];
          if(!bone||!moved||!Number.isInteger(pointIndex)||!bone.points[pointIndex]||!moved[pointIndex])return vertex;
          const delta=sub(moved[pointIndex],bone.points[pointIndex]);
          return vertex.map((value,k)=>value+delta[k]);
        });
      }
      const seam=source.tailSeam;
      if(seam&&Number.isInteger(seam.start)&&Number.isInteger(seam.count)){
        const childId=resolvePartId(seam.child,partsById),child=childId&&transformedSources.get(childId);
        if(child)vertices=vertices.map((vertex,vertexIndex)=>{
          const sourceIndex=sourceIndices[vertexIndex];
          if(sourceIndex<seam.start||sourceIndex>=seam.start+seam.count)return vertex;
          const childIndex=2+(sourceIndex-seam.start);
          return child[childIndex]?child[childIndex].slice():vertex;
        });
      }
    }
    return {...part,vertices,normals:recalculateNormals(vertices,part.triangles)};
  });
  return {...mesh,meshParts,pose:{joints:pose},animation:{clipId,tick,jointCount:transforms.size}};
}
