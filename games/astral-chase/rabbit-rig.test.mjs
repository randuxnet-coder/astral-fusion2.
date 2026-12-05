import assert from "node:assert/strict";
import {buildRabbitRig,composeRabbitTransform} from "./rabbit-rig.mjs";
const state={tick:12,player:{facing:"right",jumping:false}};
const rig=buildRabbitRig(state),names=rig.map(b=>b.name),known=new Set();
assert.ok(rig.length>=35,"rabbit rig must expose a detailed articulated skeleton");
assert.equal(new Set(names).size,names.length,"joint and bone names must be unique");
assert.equal(rig[0].name,"root");
assert.equal(rig[0].parent,null);
for(const bone of rig){
  if(bone.parent)assert.ok(known.has(bone.parent),bone.name+" parent must precede child");
  known.add(bone.name);
  const matrix=composeRabbitTransform(bone.transform);
  assert.equal(matrix.length,16,bone.name+" transform must be a 4x4 matrix");
  assert.ok([...matrix].every(Number.isFinite),bone.name+" transform must be finite");
  assert.ok(bone.transform.scale.every(v=>v>0),bone.name+" scale must be positive");
}
for(const name of ["head","ear_left","ear_right","shoulder_left","elbow_left","hip_left","knee_left","hind_paw_right","whisker_left_0","tail"])
  assert.ok(names.includes(name),"missing articulated feature "+name);
const hop=buildRabbitRig({tick:12,player:{facing:"right",jumping:true}});
const get=(list,name)=>list.find(b=>b.name===name);
assert.notDeepEqual(get(hop,"root").transform.position,get(rig,"root").transform.position,"jump must lift the rig root");
assert.notDeepEqual(get(hop,"upper_arm_left").transform.rotation,get(rig,"upper_arm_left").transform.rotation,"jump must pose the arms");
const startled=buildRabbitRig({tick:12,player:{facing:"right",jumping:false},catchPhase:.35});
const settledCatch=buildRabbitRig({tick:12,player:{facing:"right",jumping:false},catchPhase:1});
assert.ok(get(startled,"root").transform.position[1]>get(rig,"root").transform.position[1],"rabbit must show a brief harmless startled recoil at the catch event");
assert.ok(get(startled,"pelvis").transform.rotation[0]<get(rig,"pelvis").transform.rotation[0],"rabbit must make a small protective crouch without a hurt pose");
assert.ok(Math.abs(get(startled,"ear_left").transform.rotation[2])>Math.abs(get(rig,"ear_left").transform.rotation[2]),"rabbit ears must react visibly to the encounter");
assert.deepEqual(get(settledCatch,"root").transform.position,get(rig,"root").transform.position,"rabbit reaction must settle back to a neutral pose");
assert.deepEqual(get(settledCatch,"ear_left").transform.rotation,get(rig,"ear_left").transform.rotation,"rabbit ears must return to their neutral pose");
const left=buildRabbitRig({tick:12,player:{facing:"left",jumping:false}});
assert.notDeepEqual(get(left,"root").transform.rotation,get(rig,"root").transform.rotation,"facing must rotate the whole rig");
const idle2=buildRabbitRig({tick:18,player:{facing:"right",jumping:false}});
assert.notDeepEqual(get(idle2,"head").transform.rotation,get(rig,"head").transform.rotation,"head idle pose must be deterministic and tick-driven");
console.log("Astral Chase articulated rabbit rig tests passed");
