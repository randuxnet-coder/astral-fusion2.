// CAM01d12b: deterministic time-to-distance runtime for the native assistant rig.
// The render bridge can request a frame by animation time; source strokes stay untouched.
import {createModelGait} from '../CAM01d11/model-gait-adapter.mjs';

const validVector=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite);
const cloneParts=parts=>parts.map(p=>({...p,points:p.points.map(q=>q.slice())}));
const fail=reason=>({ok:false,reason});

export function createAssistantGaitRuntime(parts,H,{
  heading=[0,1],speed=.08,stepLength,footSpacing,clearance,heightAt=()=>0,bend
}={}) {
  if(!Array.isArray(parts)||!parts.length||!validVector(heading)||Math.hypot(...heading)<1e-9)
    throw new TypeError('Invalid native assistant runtime input');
  if(!Number.isFinite(speed)||speed<=0||speed>4)throw new RangeError('Invalid gait speed');
  if(typeof heightAt!=='function')throw new TypeError('heightAt must be a function');
  const source=cloneParts(parts);
  let gait=createModelGait(source,H,{heading,stepLength,footSpacing,clearance,heightAt,bend});
  let lastTime=0;
  function frameAt(seconds){
    if(!Number.isFinite(seconds)||seconds<0||seconds>3600)return fail('time');
    // Timeline scrubbing may move backwards; rebuild deterministic gait state and replay.
    if(seconds<lastTime-1e-9)reset();
    const frame=gait.frame(seconds*speed);
    if(!frame.ok)return frame;
    lastTime=seconds;
    return {...frame,time:seconds};
  }
  function reset(){
    gait=createModelGait(source,H,{heading,stepLength,footSpacing,clearance,heightAt,bend});
    lastTime=0;
    return true;
  }
  return Object.freeze({
    kind:'assistant',stepLength:gait.stepLength,speed,frameAt,reset,
    snapshot:()=>({time:lastTime,sourceParts:source.length,sourceUnchanged:JSON.stringify(parts)===JSON.stringify(source)})
  });
}
