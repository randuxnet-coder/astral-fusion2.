// Astral fox — independent quadruped skeleton with articulated tail, ears and paws.
const add=(bones,name,parent,position,rotation,scale,color="fox",shape="sphere")=>bones.push({name,parent,transform:{position,rotation,scale},color,shape});
const MOTION={idle:{amplitude:0,rate:.7,bob:0,tail:.08,head:0},walk:{amplitude:.12,rate:.82,bob:.018,tail:.20,head:.012},trot:{amplitude:.19,rate:1.18,bob:.030,tail:.25,head:.018},run:{amplitude:.26,rate:1.55,bob:.045,tail:.30,head:.025}};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function motionSettings(state){
 const to=state.motionTo||state.pose||(state.walking===true?"walk":"idle");
 const from=state.motionFrom||to;
 const a=MOTION[from]||MOTION.idle,b=MOTION[to]||MOTION.idle;
 const rawBlend=Number.isFinite(state.motionBlend)?clamp(state.motionBlend,0,1):1;
 const blend=rawBlend*rawBlend*(3-2*rawBlend);
 const mix=key=>a[key]+(b[key]-a[key])*blend;
 return{from,to,blend,amplitude:mix("amplitude"),rate:mix("rate"),bob:mix("bob"),tail:mix("tail"),head:mix("head")};
}
export function buildFoxRig(state={}){
 const bones=[],phase=Number.isFinite(state.tick)?state.tick*.52:0,motion=motionSettings(state);
 const moving=motion.amplitude>0.001;
 const amplitude=motion.amplitude;
 const gait=phase*motion.rate;
 const bodyBob=moving?Math.abs(Math.sin(gait*2))*motion.bob:0;
 const tail= moving?Math.sin(gait*.7)*motion.tail:Math.sin(phase*.35)*.08;
 const headBob=moving?Math.sin(gait*2+.4)*motion.head:0;
 const turn=Number.isFinite(state.turnDirection)?clamp(state.turnDirection,-1,1):0;
 const turnAngle=turn*.42;
 const catchPhase=Number.isFinite(state.catchPhase)?clamp(state.catchPhase,0,1):-1;
 const eatPhase=Number.isFinite(state.eatPhase)?clamp(state.eatPhase,0,1):-1;
 const eatActive=eatPhase>=0&&eatPhase<1?1:0;
 const eatCrouch=eatActive&&eatPhase<.28?Math.sin((eatPhase/.28)*Math.PI/2):0;
 const eatDip=eatActive?Math.sin(clamp((eatPhase-.12)/.58,0,1)*Math.PI/2):0;
 const eatChew=eatActive&&eatPhase>.32?Math.max(0,Math.sin((eatPhase-.32)*Math.PI*9))*.12:0;
 const eatJaw=eatActive?(.08+eatChew):0;
 const anticipation=catchPhase>=0&&catchPhase<.22?1-catchPhase/.22:0;
 const jumpT=clamp((catchPhase-.18)/.52,0,1);
 const jumpArc=catchPhase>=.18&&catchPhase<=.70?Math.sin(jumpT*Math.PI):0;
 const landingT=clamp((catchPhase-.70)/.16,0,1);
 const landingImpact=landingT>0&&landingT<1?Math.sin(landingT*Math.PI):0;
 const jumpLift=jumpArc*.58;
 const landingDip=landingImpact*.055;
 const facingYaw=Number.isFinite(state.facingYaw)?state.facingYaw:0;
 const expressions={
  neutral:{earL:-.10,earR:.10,headRoll:0,jaw:0,tailLift:.15,mouth:0},
  alert:{earL:-.02,earR:.02,headRoll:0,jaw:-.015,tailLift:.30,mouth:.01},
  curious:{earL:-.34,earR:.16,headRoll:-.12,jaw:0,tailLift:.12,mouth:0},
  happy:{earL:-.18,earR:.18,headRoll:0,jaw:-.10,tailLift:.38,mouth:.035},
  cautious:{earL:.34,earR:-.34,headRoll:.04,jaw:0,tailLift:-.20,mouth:-.02}
 };
 const expression=expressions[state.expression]||expressions.neutral;
 const gaze=Array.isArray(state.gaze)?state.gaze:[0,0];
 const gazeX=Math.max(-.35,Math.min(.35,Number.isFinite(gaze[0])?gaze[0]:0));
 const gazeY=Math.max(-.25,Math.min(.25,Number.isFinite(gaze[1])?gaze[1]:0));
 // A short, deterministic blink pulse; callers may override it for authored animation.
 const tick=Number.isFinite(state.tick)?Math.max(0,state.tick):0;
 const blinkOverride=Number.isFinite(state.blink)?Math.max(0,Math.min(1,state.blink)):null;
 const blinkPhase=tick%210;
 const autoBlink=blinkPhase<7?Math.sin((blinkPhase/7)*Math.PI):0;
 const blink=blinkOverride===null?autoBlink:blinkOverride;
 const eyeHeight=.045*Math.max(.06,1-blink*.96);
 const glintHeight=.013*Math.max(.06,1-blink*.96);
 // Small, bounded ear response: only the ear nearest the sound turns slightly.
 const soundDirection=Number.isFinite(state.soundDirection)?Math.max(-1,Math.min(1,state.soundDirection)):0;
 const earTurnLeft=Math.max(0,-soundDirection)*.16;
 const earTurnRight=Math.max(0,soundDirection)*.16;
 // One brief, alternating ear flick every 240 ticks; no random timing or extra state.
 const earCycle=tick%480;
 const earFlickLeft=earCycle<6?Math.sin(earCycle/6*Math.PI)*.055:0;
 const earFlickRight=earCycle>=240&&earCycle<246?Math.sin((earCycle-240)/6*Math.PI)*.055:0;
 const tailLift=expression.tailLift+jumpArc*.38;
 add(bones,"root",null,[0,bodyBob-anticipation*.10+jumpLift-landingDip-eatCrouch*.07,-jumpArc*.30],[0,facingYaw+turnAngle,0],[1,1,1],"fox","none");
 add(bones,"pelvis","root",[0,.90,.48],[0,0,0],[.32,.30,.34]);
 add(bones,"spine_lower","pelvis",[0,.02,-.22],[moving?Math.sin(gait*2)*.025:0,-anticipation*.10+jumpArc*.10,-turn*.035],[.31,.27,.39]);
 add(bones,"spine_mid","spine_lower",[0,.02,-.31],[moving?Math.sin(gait*2+.5)*.035:0,-anticipation*.08+jumpArc*.08,-turn*.055],[.32,.28,.40]);
 add(bones,"chest","spine_mid",[0,.02,-.30],[moving?Math.sin(gait*2+1)*.025:0,jumpArc*.16,0],[.34,.32,.30]);
 add(bones,"chest_ruff","chest",[0,-.055,-.105],[.10,0,0],[.245,.255,.135],"cream");
 add(bones,"neck","chest",[0,.12,-.22],[.16+headBob,0,0],[.22,.25,.25]);
 add(bones,"head","neck",[0,.16,-.17],[headBob+eatDip*.24,0,expression.headRoll+turn*.035],[.285,.25,.30]);
 add(bones,"muzzle_upper","head",[0,-.045,-.30],[.04,0,0],[.155,.115,.31],"cream");
 add(bones,"muzzle_lower","head",[0,-.13,-.27],[expression.jaw+eatJaw,0,0],[.13,.055,.23],"cream");
 add(bones,"nose","muzzle_upper",[0,.015,-.29],[0,0,0],[.065,.05,.07],"dark");
 add(bones,"mouth_left","muzzle_upper",[-.065,-.095,-.22],[0,0,-expression.mouth],[.055,.012,.018],"dark");
 add(bones,"mouth_right","muzzle_upper",[.065,-.095,-.22],[0,0,expression.mouth],[.055,.012,.018],"dark");
 add(bones,"cheek_left","head",[-.18,-.075,-.12],[0,0,-.08],[.12,.10,.14],"cream");
 add(bones,"cheek_right","head",[.18,-.075,-.12],[0,0,.08],[.12,.10,.14],"cream");
 add(bones,"eye_left","head",[-.235,.055,-.20],[gazeY,gazeX,0],[.035,eyeHeight,.03],"black");
 add(bones,"eye_right","head",[.235,.055,-.20],[gazeY,gazeX,0],[.035,eyeHeight,.03],"black");
 add(bones,"eye_glint_left","head",[-.246+gazeX*.025,.073+gazeY*.025,-.224],[0,0,0],[.012,glintHeight,.01],"white");
 add(bones,"eye_glint_right","head",[.224+gazeX*.025,.073+gazeY*.025,-.224],[0,0,0],[.012,glintHeight,.01],"white");
 add(bones,"ear_left","head",[-.17,.23,.015],[0,-earTurnLeft,expression.earL+(moving?Math.sin(gait*2)*.035:0)+earFlickLeft],[.095,.27,.085],"fox");
 add(bones,"ear_right","head",[.17,.23,.015],[0,earTurnRight,expression.earR-(moving?Math.sin(gait*2)*.035:0)+earFlickRight],[.095,.27,.085],"fox");
 add(bones,"ear_inner_left","ear_left",[0,0,-.10],[0,0,0],[.48,.76,.30],"pink");
 add(bones,"ear_inner_right","ear_right",[0,0,-.10],[0,0,0],[.48,.76,.30],"pink");
 add(bones,"tail_base","pelvis",[0,.10,.31],[tailLift,0,tail+turn*.10],[.20,.20,.27],"fox");
 add(bones,"tail_mid","tail_base",[0,.02,.34],[tailLift*.55,0,tail*.7],[.19,.19,.38],"cream");
 add(bones,"tail_tip","tail_mid",[0,.02,.39],[.04,0,tail*.4],[.16,.16,.28],"white");
 add(bones,"tail_tuft_left","tail_tip",[-.085,0,.005],[0,0,-.18],[.105,.12,.17],"white");
 add(bones,"tail_tuft_right","tail_tip",[.085,0,.005],[0,0,.18],[.105,.12,.17],"white");
 for(const side of [-1,1]){
  const tag=side<0?"left":"right";
  // Diagonal trot: left-front/right-hind and right-front/left-hind move as pairs.
  const frontPhase=gait+(side<0?0:Math.PI);
  const hindPhase=frontPhase+Math.PI;
  const frontSwing=(moving?Math.sin(frontPhase)*amplitude:0)-jumpArc*.42;
  const hindSwing=(moving?Math.sin(hindPhase)*amplitude*.88:0)+jumpArc*.20;
  const frontFlex=(moving?Math.max(0,Math.sin(frontPhase+Math.PI*.35))*(.22+motion.amplitude*1.05):0)+jumpArc*.75+eatCrouch*.22;
  const hindFlex=(moving?Math.max(0,Math.sin(hindPhase+Math.PI*.25))*(.27+motion.amplitude*1.2):0)+jumpArc*.28+eatCrouch*.14;
  add(bones,"shoulder_"+tag,"chest",[side*.235,-.12,-.08],[frontSwing*.45,0,side*.04],[.15,.17,.16]);
  add(bones,"upper_front_leg_"+tag,"shoulder_"+tag,[0,-.20,-.01],[frontSwing,0,0],[.12,.23,.13]);
  add(bones,"front_elbow_"+tag,"upper_front_leg_"+tag,[0,-.21,-.01],[frontFlex,0,0],[.095,.10,.10],"fox");
  add(bones,"front_lower_leg_"+tag,"front_elbow_"+tag,[0,-.19,-.015],[-frontSwing*.45-frontFlex*.35,0,0],[.085,.20,.09],"dark");
  add(bones,"front_paw_"+tag,"front_lower_leg_"+tag,[0,-.19,-.07],[0,0,0],[.13,.075,.19],"dark");
  for(let toe=0;toe<3;toe++)add(bones,"front_toe_"+tag+"_"+toe,"front_paw_"+tag,[(toe-1)*.065,-.015,-.12],[0,0,0],[.035,.045,.09],"dark");
  add(bones,"hip_"+tag,"pelvis",[side*.21,-.11,.20],[hindSwing,0,side*.04],[.17,.18,.17]);
  add(bones,"thigh_"+tag,"hip_"+tag,[0,-.16,.08],[hindSwing,0,0],[.16,.25,.17],"fox");
  add(bones,"hind_knee_"+tag,"thigh_"+tag,[0,-.20,-.02],[hindFlex,0,0],[.105,.11,.11]);
  add(bones,"hind_lower_leg_"+tag,"hind_knee_"+tag,[0,-.19,-.015],[-hindSwing*.5-hindFlex*.3,0,0],[.09,.20,.095],"dark");
  add(bones,"hind_paw_"+tag,"hind_lower_leg_"+tag,[0,-.19,-.07],[0,0,0],[.14,.075,.20],"dark");
  for(let toe=0;toe<3;toe++)add(bones,"hind_toe_"+tag+"_"+toe,"hind_paw_"+tag,[(toe-1)*.07,-.012,-.13],[0,0,0],[.038,.043,.095],"dark");
 }
 for(let i=0;i<3;i++){
  add(bones,"whisker_left_"+i,"muzzle_upper",[-.13,-.08,-.18-i*.035],[0,0,-.18-i*.08],[.13,.009,.009],"cream");
  add(bones,"whisker_right_"+i,"muzzle_upper",[.13,-.08,-.18-i*.035],[0,0,.18+i*.08],[.13,.009,.009],"cream");
 }
 return bones;
}
