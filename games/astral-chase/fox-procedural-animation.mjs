// CP06d-E: deterministic sampling of the existing Fox procedural rig into shared joint channels.
import { buildFoxCharacter } from "./fox-character.mjs";

const SCALE=.43;
const NEUTRAL=Object.freeze({
  motionFrom:"idle",motionTo:"idle",motionBlend:1,tick:0,turnDirection:0,
  catchPhase:-1,eatPhase:-1,facingYaw:0,expression:"neutral",gaze:[0,0],blink:0,soundDirection:0
});
const qMul=(a,b)=>[
  a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
  a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
  a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
  a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]
];
const qInverse=q=>[-q[0],-q[1],-q[2],q[3]];
const qNormalize=q=>{const n=Math.hypot(...q)||1;return q.map(v=>v/n);};
function qFromEuler([x=0,y=0,z=0]){
  const sx=Math.sin(x/2),cx=Math.cos(x/2),sy=Math.sin(y/2),cy=Math.cos(y/2),sz=Math.sin(z/2),cz=Math.cos(z/2);
  return qNormalize(qMul(qMul([0,0,sz,cz],[0,sy,0,cy]),[sx,0,0,cx]));
}
function matrixFromPose(transform){
  const q=qFromEuler(transform.rotation||[0,0,0]),[x,y,z,w]=q;
  const px=(transform.position||[0,0,0]).map(v=>v*SCALE);
  return [
    1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),0,
    2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),0,
    2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y),0,
    px[0],px[1],px[2],1
  ];
}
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
    r00,r01,r02,0,r10,r11,r12,0,r20,r21,r22,0,
    -(r00*x+r10*y+r20*z),-(r01*x+r11*y+r21*z),-(r02*x+r12*y+r22*z),1
  ];
}
function qFromMatrix(m){
  const r00=m[0],r01=m[4],r02=m[8],r10=m[1],r11=m[5],r12=m[9],r20=m[2],r21=m[6],r22=m[10];
  const trace=r00+r11+r22;let x,y,z,w;
  if(trace>0){const s=Math.sqrt(trace+1)*2;w=.25*s;x=(r21-r12)/s;y=(r02-r20)/s;z=(r10-r01)/s;}
  else if(r00>r11&&r00>r22){const s=Math.sqrt(1+r00-r11-r22)*2;w=(r21-r12)/s;x=.25*s;y=(r01+r10)/s;z=(r02+r20)/s;}
  else if(r11>r22){const s=Math.sqrt(1+r11-r00-r22)*2;w=(r02-r20)/s;x=(r01+r10)/s;y=.25*s;z=(r12+r21)/s;}
  else{const s=Math.sqrt(1+r22-r00-r11)*2;w=(r10-r01)/s;x=(r02+r20)/s;y=(r12+r21)/s;z=.25*s;}
  return qNormalize([x,y,z,w]);
}
const round5=value=>+Number(value).toFixed(5);
function sampleRig(state){
  return buildFoxCharacter({...NEUTRAL,...state}).rig;
}
const sampleTicks=[0,15,30,45,60,75,90,105,120];
const locomotion=["idle","walk","trot","run"];
const actionPhases=[0,.12,.24,.42,.60,.72,.80,.90,1];
function clipSpec(){
  const clips=[];
  for(const mode of locomotion){
    clips.push({
      id:"fox-"+mode,kind:"locomotion",states:sampleTicks.map(tick=>({
        tick,state:{motionFrom:mode,motionTo:mode,motionBlend:1,tick}
      }))
    });
  }
  clips.push({id:"fox-jump",kind:"action",states:actionPhases.map((catchPhase,index)=>({
    tick:index*15,state:{catchPhase,tick:0}
  }))});
  clips.push({id:"fox-eat",kind:"action",states:actionPhases.map((eatPhase,index)=>({
    tick:index*15,state:{eatPhase,tick:0}
  }))});
  for(const expression of ["neutral","alert","curious","happy","cautious"])
    clips.push({id:"fox-expression-"+expression,kind:"expression",states:[{tick:0,state:{expression}}]});
  return clips;
}

export function buildFoxProceduralAnimationData(bindJoints){
  if(!Array.isArray(bindJoints)||!bindJoints.length)throw new TypeError("fox-animation-bind-joints-required");
  const bindByName=new Map(bindJoints.map(joint=>[joint.id.replace(/^fox-/,""),joint]));
  const baseByName=new Map(sampleRig({}).map(bone=>[bone.name,bone]));
  const clips=[],bindings=[];
  for(const spec of clipSpec()){
    const keyframes=[];
    for(const entry of spec.states){
      const bones=sampleRig(entry.state),translations=[],rotations=[];
      for(const bone of bones){
        const bind=bindByName.get(bone.name),base=baseByName.get(bone.name);
        if(!bind||!base)throw new TypeError("fox-animation-joint-map-missing:"+bone.name);
        if(!Array.isArray(bind.bindLocalMatrix)||bind.bindLocalMatrix.length!==16)
          throw new TypeError("fox-animation-bind-local-matrix-missing:"+bone.name);
        const baseLocal=matrixFromPose(base.transform),poseLocal=matrixFromPose(bone.transform);
        const localDelta=multiply4(inverseRigid(baseLocal),poseLocal);
        const animatedLocal=multiply4(bind.bindLocalMatrix,localDelta);
        const translation=animatedLocal.slice(12,15).map(round5);
        const rotation=qFromMatrix(animatedLocal).map(round5);
        translations.push(...translation);rotations.push(...rotation);
      }
      keyframes.push({tick:entry.tick,timeSeconds:round5(entry.tick/60),translations,rotations});
    }
    clips.push({
      id:spec.id,kind:spec.kind,source:"buildFoxRig",timeUnit:"tick",jointOrder:bindJoints.map(joint=>joint.id),
      durationTicks:keyframes[keyframes.length-1]?.tick||0,interpolation:"linear",
      keyframes
    });
    for(const joint of bindJoints)bindings.push({clipId:spec.id,channel:"transform",jointId:joint.id});
  }
  return {
    clips,bindings,
    metadata:{
      status:"procedural-sampled",source:"games/astral-chase/fox-rig.mjs",
      locomotionClips:locomotion.map(mode=>"fox-"+mode),
      actionClips:["fox-jump","fox-eat"],
      expressionClips:["neutral","alert","curious","happy","cautious"].map(value=>"fox-expression-"+value),
      runtimePlaybackReady:false,
      note:"Deterministic joint samples are exported; Pupupeli playback integration remains a separate acceptance gate"
    }
  };
}
