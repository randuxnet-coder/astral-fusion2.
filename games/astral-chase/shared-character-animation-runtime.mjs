// Shared character animation runtime for Pupupeli and other consumers.
// Supports compact joint channels, hierarchy evaluation and CPU mesh deformation.
const finite3=value=>Array.isArray(value)&&value.length===3&&value.every(Number.isFinite);
const finite4=value=>Array.isArray(value)&&value.length===4&&value.every(Number.isFinite);
const identity=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const normalize3=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
function multiply4(a,b){
  const out=Array(16).fill(0);
  for(let c=0;c<4;c++)for(let r=0;r<4;r++)
    out[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];
  return out;
}
function matrixFromTRS(position,rotation,scale=[1,1,1]){
  const [x,y,z,w]=rotation;
  const x2=x+x,y2=y+y,z2=z+z,xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2;
  return [
    (1-(yy+zz))*scale[0],(xy+wz)*scale[0],(xz-wy)*scale[0],0,
    (xy-wz)*scale[1],(1-(xx+zz))*scale[1],(yz+wx)*scale[1],0,
    (xz+wy)*scale[2],(yz-wx)*scale[2],(1-(xx+yy))*scale[2],0,
    position[0],position[1],position[2],1
  ];
}
function slerp(a,b,t){
  let dot=a.reduce((sum,v,i)=>sum+v*b[i],0),target=b;
  if(dot<0){dot=-dot;target=b.map(v=>-v);}
  if(dot>.9995){const q=a.map((v,i)=>v+(target[i]-v)*t),n=Math.hypot(...q)||1;return q.map(v=>v/n);}
  const theta=Math.acos(clamp(dot,-1,1)),sin=Math.sin(theta);
  const wa=Math.sin((1-t)*theta)/sin,wb=Math.sin(t*theta)/sin;
  return a.map((v,i)=>v*wa+target[i]*wb);
}
function lerpArray(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t);}
function validateClip(clip){
  if(!clip||typeof clip.id!=="string"||!Array.isArray(clip.jointOrder)||!clip.jointOrder.length||
     !Array.isArray(clip.keyframes)||!clip.keyframes.length)throw new TypeError("shared-animation-clip-invalid");
  const count=clip.jointOrder.length;
  for(const frame of clip.keyframes){
    if(!Number.isFinite(frame.tick)||!Array.isArray(frame.translations)||frame.translations.length!==count*3||
       !frame.translations.every(Number.isFinite)||!Array.isArray(frame.rotations)||frame.rotations.length!==count*4||
       !frame.rotations.every(Number.isFinite))throw new TypeError("shared-animation-frame-invalid:"+clip.id);
  }
  return true;
}
export function sampleSharedCharacterClip(packet,clipId,tick){
  const clip=(packet?.animationClips||[]).find(item=>item.id===clipId);
  validateClip(clip);
  if(!Number.isFinite(tick))throw new TypeError("shared-animation-tick-invalid");
  const frames=clip.keyframes.slice().sort((a,b)=>a.tick-b.tick);
  const duration=clip.durationTicks||frames[frames.length-1].tick||0;
  let time=clamp(tick,frames[0].tick,frames[frames.length-1].tick);
  if(clip.kind==="locomotion"&&duration>0){
    time=((tick%duration)+duration)%duration;
    if(time<frames[0].tick)time+=duration;
  }
  let left=frames[0],right=frames[frames.length-1];
  for(let i=0;i<frames.length-1;i++)if(time>=frames[i].tick&&time<=frames[i+1].tick){left=frames[i];right=frames[i+1];break;}
  const span=right.tick-left.tick,alpha=span>0?clamp((time-left.tick)/span,0,1):0;
  const joints={};
  for(let i=0;i<clip.jointOrder.length;i++){
    const translation=lerpArray(left.translations.slice(i*3,i*3+3),right.translations.slice(i*3,i*3+3),alpha);
    const rotation=slerp(left.rotations.slice(i*4,i*4+4),right.rotations.slice(i*4,i*4+4),alpha);
    joints[clip.jointOrder[i]]={translation,rotation,scale:[1,1,1]};
  }
  return {clipId,tick:time,joints,jointOrder:clip.jointOrder.slice()};
}
export function buildSharedCharacterSkinMatrices(packet,pose){
  const joints=packet?.rig?.joints;
  if(!Array.isArray(joints)||!joints.length)throw new TypeError("shared-character-rig-missing");
  const world=new Map(),skin=new Map();
  for(const joint of joints){
    const localPose=pose?.joints?.[joint.id];
    const translation=localPose?.translation||joint.bindPosition;
    const rotation=localPose?.rotation||joint.bindRotation;
    const scale=localPose?.scale||joint.bindScale||[1,1,1];
    if(!finite3(translation)||!finite4(rotation)||!finite3(scale)||
       !Array.isArray(joint.inverseBindMatrix)||joint.inverseBindMatrix.length!==16||
       !joint.inverseBindMatrix.every(Number.isFinite))throw new TypeError("shared-character-joint-pose-invalid:"+joint.id);
    const parentWorld=joint.parent?world.get(joint.parent):identity();
    if(!parentWorld)throw new TypeError("shared-character-joint-parent-order-invalid:"+joint.id);
    const currentWorld=multiply4(parentWorld,matrixFromTRS(translation,rotation,scale));
    world.set(joint.id,currentWorld);
    skin.set(joint.id,multiply4(currentWorld,joint.inverseBindMatrix));
  }
  return skin;
}
function transformPoint(matrix,point){
  return [
    matrix[0]*point[0]+matrix[4]*point[1]+matrix[8]*point[2]+matrix[12],
    matrix[1]*point[0]+matrix[5]*point[1]+matrix[9]*point[2]+matrix[13],
    matrix[2]*point[0]+matrix[6]*point[1]+matrix[10]*point[2]+matrix[14]
  ];
}
function transformVector(matrix,vector){
  return [
    matrix[0]*vector[0]+matrix[4]*vector[1]+matrix[8]*vector[2],
    matrix[1]*vector[0]+matrix[5]*vector[1]+matrix[9]*vector[2],
    matrix[2]*vector[0]+matrix[6]*vector[1]+matrix[10]*vector[2]
  ];
}
export function deformSharedCharacterMesh(packet,skinMatrices){
  if(!Array.isArray(packet?.meshParts)||!skinMatrices||typeof skinMatrices.get!=="function")
    throw new TypeError("shared-character-mesh-input-invalid");
  const meshParts=packet.meshParts.map(part=>{
    const vertices=part.vertices.map((point,index)=>{
      const weights=part.skinWeights?.[index];
      if(!Array.isArray(weights)||!weights.length)throw new TypeError("shared-character-vertex-weights-missing:"+part.id+":"+index);
      const result=[0,0,0];
      for(const influence of weights){
        const matrix=skinMatrices.get(influence.jointId);
        if(!matrix||matrix.length!==16||!matrix.every(Number.isFinite))throw new TypeError("shared-character-skin-matrix-missing:"+influence.jointId);
        const moved=transformPoint(matrix,point);
        for(let axis=0;axis<3;axis++)result[axis]+=moved[axis]*influence.weight;
      }
      return result;
    });
    const normals=part.normals.map((normal,index)=>{
      const result=[0,0,0];
      for(const influence of part.skinWeights[index]){
        const moved=transformVector(skinMatrices.get(influence.jointId),normal);
        for(let axis=0;axis<3;axis++)result[axis]+=moved[axis]*influence.weight;
      }
      return normalize3(result);
    });
    return {...part,vertices,normals};
  });
  return {meshParts};
}
export function evaluateSharedCharacterAnimation(packet,clipId,tick){
  const pose=sampleSharedCharacterClip(packet,clipId,tick);
  const skinMatrices=buildSharedCharacterSkinMatrices(packet,pose);
  const deformed=deformSharedCharacterMesh(packet,skinMatrices);
  return {pose,skinMatrices,meshParts:deformed.meshParts};
}
