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
      const bones=sampleRig(entry.state),joints=[];
      for(const bone of bones){
        const bind=bindByName.get(bone.name),base=baseByName.get(bone.name);
        if(!bind||!base)throw new TypeError("fox-animation-joint-map-missing:"+bone.name);
        const basePosition=base.transform.position||[0,0,0];
        const posePosition=bone.transform.position||[0,0,0];
        const deltaPosition=posePosition.map((value,i)=>(value-basePosition[i])*SCALE);
        const translation=bind.bindPosition.map((value,i)=>round5(value+deltaPosition[i]));
        const baseRotation=qFromEuler(base.transform.rotation||[0,0,0]);
        const poseRotation=qFromEuler(bone.transform.rotation||[0,0,0]);
        const deltaRotation=qMul(qInverse(baseRotation),poseRotation);
        const bindRotation=bind.bindRotation;
        const rotation=qNormalize(qMul(bindRotation,deltaRotation)).map(round5);
        joints.push({jointId:bind.id,translation,rotation,scale:[1,1,1]});
      }
      keyframes.push({tick:entry.tick,timeSeconds:round5(entry.tick/60),joints});
    }
    clips.push({
      id:spec.id,kind:spec.kind,source:"buildFoxRig",timeUnit:"tick",
      durationTicks:keyframes[keyframes.length-1]?.tick||0,interpolation:"linear",
      keyframes
    });
    for(const joint of bindJoints)for(const channel of ["translation","rotation"])
      bindings.push({clipId:spec.id,channel,jointId:joint.id});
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
