// Astral Chase — articulated rabbit rig (offline, deterministic).
// Local transforms are parented so each limb segment follows its real joint.
const I=()=>{const m=new Float32Array(16);m[0]=m[5]=m[10]=m[15]=1;return m};
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const translate=(x,y,z)=>{const m=I();m[12]=x;m[13]=y;m[14]=z;return m};
const scale=(x,y,z)=>{const m=I();m[0]=x;m[5]=y;m[10]=z;return m};
const rx=a=>{const c=Math.cos(a),s=Math.sin(a),m=I();m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m};
const ry=a=>{const c=Math.cos(a),s=Math.sin(a),m=I();m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m};
const rz=a=>{const c=Math.cos(a),s=Math.sin(a),m=I();m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m};
export function composeRabbitTransform(t){
 const p=t.position||[0,0,0],r=t.rotation||[0,0,0],s=t.scale||[1,1,1];
 return mul(mul(mul(mul(mul(translate(...p),rz(r[2])),ry(r[1])),rx(r[0])),scale(...s)),I());
}
// Parent joints use rigid transforms: a bone mesh scale must not shrink its child joint offsets.
export function composeRabbitJointTransform(t){
 const p=t.position||[0,0,0],r=t.rotation||[0,0,0];
 return mul(mul(mul(translate(...p),rz(r[2])),ry(r[1])),rx(r[0]));
}
export function buildRabbitRig(state={}){
 const player=state.player||{},tick=Number.isFinite(state.tick)?state.tick:0;
 const hopping=!!player.jumping,phase=tick*.72;
 const catchPhase=Number.isFinite(state.catchPhase)?Math.max(0,Math.min(1,state.catchPhase)):-1;
 const startle=catchPhase<0?0:catchPhase<.16?catchPhase/.16:catchPhase<.72?1:Math.max(0,1-(catchPhase-.72)/.28);
 const bounce=hopping?.18:Math.sin(phase)*.018+startle*.035;
 const stride=hopping?.48:Math.sin(phase)*.10;
 const earFlop=hopping?Math.sin(phase*1.1)*.16:Math.sin(phase*.45)*.035;
 const tailWag=Math.sin(phase*.7)*.10+(hopping?-.12:0);
 const breath=1+Math.sin(phase*.16)*.012;
 const blinkTick=tick%96,blink=blinkTick<3?Math.sin(blinkTick/3*Math.PI):0,eyeOpen=1-blink*.92;
 const crouch=hopping?-.12:-startle*.10;
 const yaw=player.facing==="left"?Math.PI:player.facing==="up"?-.55:player.facing==="down"?.55:0;
 const bones=[];
 const add=(name,parent,position,rotation,dimensions,color="rabbit",fur=true,shape="sphere")=>bones.push({
  name,parent,transform:{position,rotation,scale:dimensions},color,fur,shape
 });
 add("root",null,[0,bounce,0],[0,yaw,-startle*.055],[1,1,1],"rabbit",false,"none");
 add("pelvis","root",[0,.30,0],[crouch,0,0],[.31,.27,.38]);
 add("torso","pelvis",[0,.06,-.12],[.02,0,-stride*.12],[.34*breath,.34*breath,.48*breath]);
 add("chest","torso",[0,.06,-.30],[0,0,0],[.28*breath,.29*breath,.27*breath]);
 add("neck","chest",[0,.12,-.20],[.10,0,0],[.17,.20,.18],"rabbit",true,"capsule");
 add("head","neck",[0,.14,-.12],[Math.sin(phase*.5)*.035+startle*.12,0,startle*.035],[.285,.275,.29]);
 add("muzzle","head",[0,-.075,-.22],[0,0,0],[.16,.105,.12],"cream",true);
 add("nose","muzzle",[0,.005,-.115],[0,0,0],[.052,.038,.045],"pink",false);
 add("eye_left","head",[-.205,.045,-.075],[0,0,0],[.045,.055*eyeOpen,.035],"dark",false);
 add("eye_right","head",[.205,.045,-.075],[0,0,0],[.045,.055*eyeOpen,.035],"dark",false);
 add("eye_glint_left","head",[-.215,.065,-.104],[0,0,0],[.014,.016*eyeOpen,.012],"white",false);
 add("eye_glint_right","head",[.195,.065,-.104],[0,0,0],[.014,.016*eyeOpen,.012],"white",false);
 add("ear_left","head",[-.12,.245,.015],[0,0,-.12-startle*.30+earFlop],[.085,.30,.075]);
 add("ear_right","head",[.12,.245,.015],[0,0,.12+startle*.30-earFlop],[.085,.30,.075]);
 add("ear_inner_left","ear_left",[0,0,-.91],[0,0,0],[.48,.78,.28],"pink",false);
 add("ear_inner_right","ear_right",[0,0,-.91],[0,0,0],[.48,.78,.28],"pink",false);
 add("tail","pelvis",[0,.10,.34],[tailWag,0,0],[.16,.16,.16],"cream",true);
 for(const side of [-1,1]){
  const tag=side<0?"left":"right";
  add("shoulder_"+tag,"torso",[side*.245,.13,-.25],[stride*.55,0,side*.08],[.125,.125,.13]);
  add("upper_arm_"+tag,"shoulder_"+tag,[0,-.105,0],[stride,0,side*.04],[.105,.19,.105],"rabbit",true,"capsule");
  add("elbow_"+tag,"upper_arm_"+tag,[0,-.17,0],[0,0,0],[.085,.085,.085]);
  add("forearm_"+tag,"elbow_"+tag,[0,-.09,0],[-stride*.45,0,0],[.082,.16,.085],"rabbit",true,"capsule");
  add("front_paw_"+tag,"forearm_"+tag,[0,-.15,-.025],[0,0,0],[.105,.075,.15],"cream",true);
  add("hip_"+tag,"pelvis",[side*.205,-.07,.20],[-stride*.65,0,side*.06],[.16,.16,.16]);
  add("thigh_"+tag,"hip_"+tag,[0,-.13,.015],[stride,0,side*.05],[.145,.22,.16],"rabbit",true,"capsule");
  add("knee_"+tag,"thigh_"+tag,[0,-.19,0],[0,0,0],[.105,.105,.105]);
  add("shin_"+tag,"knee_"+tag,[0,-.10,0],[-stride*.55,0,0],[.095,.17,.10],"rabbit",true,"capsule");
  add("hind_paw_"+tag,"shin_"+tag,[0,-.16,-.035],[0,0,0],[.13,.075,.19],"cream",true);
 }
 for(let i=0;i<3;i++){
  const z=-.205-i*.035,y=-.095-i*.012;
  add("whisker_left_"+i,"muzzle",[-.13,y,z],[0,0,-.16-i*.07],[.13,.012,.012],"cream",false);
  add("whisker_right_"+i,"muzzle",[.13,y,z],[0,0,.16+i*.07],[.13,.012,.012],"cream",false);
 }
 return bones;
}
