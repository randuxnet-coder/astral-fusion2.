// Astral Chase: Taikuri turns toward the mobile crane after leaving his house.
// Coordinates follow the game convention: yaw = atan2(deltaX, deltaZ).
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function pointOf(value){
  if(!value)return null;
  const p=value.position||value;
  return Number.isFinite(p.x)&&Number.isFinite(p.z)?{x:p.x,z:p.z}:null;
}
export function createWizardExitGaze({turnRate=3.4,holdSeconds=2.2,tolerance=.035}={}){
  let phase='idle',elapsed=0,lastYaw=null;
  const rate=clamp(Number(turnRate)||3.4,.2,8);
  const hold=clamp(Number(holdSeconds)||2.2,.2,10);
  const epsilon=clamp(Number(tolerance)||.035,.005,.2);
  function begin(){phase='waiting-for-crane';elapsed=0;return status();}
  function step({wizard,crane,dt=0}={}){
    const actor=pointOf(wizard),target=pointOf(crane);
    if(phase==='idle'||phase==='done'||!actor)return{active:false,phase,yaw:lastYaw};
    const delta=Math.max(0,Math.min(.05,Number(dt)||0));
    if(!target)return{active:true,phase:'waiting-for-crane',yaw:Number.isFinite(wizard.yaw)?wizard.yaw:lastYaw};
    const desired=Math.atan2(target.x-actor.x,target.z-actor.z);
    if(!Number.isFinite(wizard.yaw))wizard.yaw=lastYaw??0;
    const difference=wrap(desired-wizard.yaw);
    if(Math.abs(difference)>epsilon){
      phase='turning';elapsed=0;
      wizard.yaw=wrap(wizard.yaw+difference*Math.min(1,rate*delta));
    }else{
      wizard.yaw=desired;
      phase='looking-at-crane';elapsed+=delta;
      if(elapsed>=hold)phase='done';
    }
    lastYaw=wizard.yaw;
    return{active:phase!=='done',phase,yaw:wizard.yaw,targetYaw:desired,aligned:Math.abs(wrap(desired-wizard.yaw))<=epsilon};
  }
  function cancel(){phase='idle';elapsed=0;return status();}
  function status(){return{phase,elapsed,active:phase!=='idle'&&phase!=='done',yaw:lastYaw};}
  return Object.freeze({begin,step,cancel,status});
}
