// Astral wolf — independent quadruped skeleton with articulated ears, paws and bushy tail.
const add=(bones,name,parent,position,rotation,scale,color="wolf",shape="sphere")=>bones.push({name,parent,transform:{position,rotation,scale},color,shape});
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const GAIT={idle:{amplitude:0,rate:.7,bob:0,tail:.07},walk:{amplitude:.11,rate:.8,bob:.016,tail:.15},trot:{amplitude:.19,rate:1.15,bob:.028,tail:.22},run:{amplitude:.25,rate:1.5,bob:.04,tail:.28}};
export function buildWolfRig(state={}){
 const bones=[],phase=Number.isFinite(state.tick)?state.tick*.52:0,pose=GAIT[state.pose]||GAIT.idle;
 const moving=pose.amplitude>0.001,gait=phase*pose.rate,turn=clamp(Number.isFinite(state.turnDirection)?state.turnDirection:0,-1,1);
 const bob=moving?Math.abs(Math.sin(gait*2))*pose.bob:0,tail=moving?Math.sin(gait*.7)*pose.tail:Math.sin(phase*.3)*.07;
 const yaw=Number.isFinite(state.facingYaw)?state.facingYaw:0;
 const expression=state.expression||"neutral",ear=expression==="alert"?.05:expression==="cautious"?.32:0;
 add(bones,"root",null,[0,bob,0],[0,yaw+turn*.38,0],[1,1,1],"wolf","none");
 add(bones,"pelvis","root",[0,.91,.48],[0,0,0],[.34,.31,.36]);
 add(bones,"spine_lower","pelvis",[0,.02,-.22],[moving?Math.sin(gait*2)*.025:0,-turn*.035,0],[.33,.28,.40]);
 add(bones,"spine_mid","spine_lower",[0,.02,-.31],[moving?Math.sin(gait*2+.5)*.03:0,-turn*.05,0],[.34,.29,.41]);
 add(bones,"chest","spine_mid",[0,.02,-.30],[moving?Math.sin(gait*2+1)*.02:0,0,0],[.36,.34,.31]);
 add(bones,"chest_ruff","chest",[0,-.055,-.11],[.10,0,0],[.27,.28,.15],"cream");
 add(bones,"neck","chest",[0,.13,-.22],[.14,0,0],[.24,.27,.26]);
 add(bones,"head","neck",[0,.17,-.18],[0,0,turn*.025],[.29,.25,.30]);
 add(bones,"muzzle_upper","head",[0,-.045,-.30],[.04,0,0],[.16,.12,.31],"cream");
 add(bones,"muzzle_lower","head",[0,-.13,-.27],[0,0,0],[.14,.06,.23],"cream");
 add(bones,"chin_beard","head",[0,-.205,-.205],[.08,0,0],[.17,.105,.15],"beard");
 add(bones,"beard_left","head",[-.105,-.145,-.17],[0,0,-.16],[.09,.12,.13],"beard");
 add(bones,"beard_right","head",[.105,-.145,-.17],[0,0,.16],[.09,.12,.13],"beard");
 add(bones,"nose","muzzle_upper",[0,.015,-.29],[0,0,0],[.065,.05,.07],"dark");
 add(bones,"cheek_left","head",[-.18,-.075,-.12],[0,0,-.08],[.13,.11,.14],"cream");
 add(bones,"cheek_right","head",[.18,-.075,-.12],[0,0,.08],[.13,.11,.14],"cream");
 add(bones,"eye_left","head",[-.235,.055,-.20],[0,0,0],[.035,.045,.03],"dark");
 add(bones,"eye_right","head",[.235,.055,-.20],[0,0,0],[.035,.045,.03],"dark");
 add(bones,"ear_left","head",[-.17,.23,.015],[0,0,-.12-ear],[.09,.28,.08],"wolf");
 add(bones,"ear_right","head",[.17,.23,.015],[0,0,.12+ear],[.09,.28,.08],"wolf");
 add(bones,"ear_inner_left","ear_left",[0,0,-.10],[0,0,0],[.46,.72,.28],"pink");
 add(bones,"ear_inner_right","ear_right",[0,0,-.10],[0,0,0],[.46,.72,.28],"pink");
 add(bones,"brow_left","head",[-.19,.12,-.18],[0,0,-.08],[.09,.045,.045],"dark");
 add(bones,"brow_right","head",[.19,.12,-.18],[0,0,.08],[.09,.045,.045],"dark");
 add(bones,"tail_base","pelvis",[0,.10,.31],[.12,0,tail],[.21,.21,.28],"wolf");
 add(bones,"tail_mid","tail_base",[0,.02,.35],[.10,0,tail*.7],[.22,.21,.39],"wolf");
 add(bones,"tail_tip","tail_mid",[0,.02,.39],[.04,0,tail*.4],[.18,.18,.30],"dark");
 for(const side of [-1,1]){
  const tag=side<0?"left":"right",frontPhase=gait+(side<0?0:Math.PI),hindPhase=frontPhase+Math.PI;
  const fs=moving?Math.sin(frontPhase)*pose.amplitude:0,hs=moving?Math.sin(hindPhase)*pose.amplitude*.88:0;
  const ff=moving?Math.max(0,Math.sin(frontPhase+1.1))*.28:0,hf=moving?Math.max(0,Math.sin(hindPhase+1))*.32:0;
  add(bones,"shoulder_"+tag,"chest",[side*.24,-.12,-.08],[fs*.45,0,side*.04],[.16,.18,.17]);
  add(bones,"upper_front_leg_"+tag,"shoulder_"+tag,[0,-.20,-.01],[fs,0,0],[.13,.24,.14]);
  add(bones,"front_elbow_"+tag,"upper_front_leg_"+tag,[0,-.21,-.01],[ff,0,0],[.10,.11,.10]);
  add(bones,"front_lower_leg_"+tag,"front_elbow_"+tag,[0,-.19,-.015],[-fs*.45-ff*.35,0,0],[.09,.20,.09],"dark");
  add(bones,"front_paw_"+tag,"front_lower_leg_"+tag,[0,-.19,-.07],[0,0,0],[.14,.075,.19],"dark");
  add(bones,"hip_"+tag,"pelvis",[side*.22,-.11,.20],[hs,0,side*.04],[.18,.19,.18]);
  add(bones,"thigh_"+tag,"hip_"+tag,[0,-.16,.08],[hs,0,0],[.17,.26,.18]);
  add(bones,"hind_knee_"+tag,"thigh_"+tag,[0,-.20,-.02],[hf,0,0],[.11,.12,.11]);
  add(bones,"hind_lower_leg_"+tag,"hind_knee_"+tag,[0,-.19,-.015],[-hs*.5-hf*.3,0,0],[.095,.20,.10],"dark");
  add(bones,"hind_paw_"+tag,"hind_lower_leg_"+tag,[0,-.19,-.07],[0,0,0],[.15,.075,.20],"dark");
 }
 return bones;
}
