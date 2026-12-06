// Astral snake — compact articulated 3D spine with deterministic slither motion.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function getSnakeTunnelProgress(tick){const phase=((Math.trunc(tick)%180)+180)%180;if(phase<60){const t=phase/60;return t*t*(3-2*t)}if(phase<90)return 1;if(phase<150){const t=(phase-90)/60;return 1-t*t*(3-2*t)}return 0;}
export function getSnakeGardenEmergence(tick,respawnedAt,duration=24){if(!Number.isFinite(respawnedAt))return 1;const t=clamp((tick-respawnedAt)/Math.max(1,duration),0,1);return t*t*(3-2*t);}
export function buildSnakeRig(state={}){
 const tick=Number.isFinite(state.tick)?state.tick:0,mode=state.mode||"slither";
 const active=mode==="slither"||mode==="alert",tunnel=mode==="tunnel",emergence=clamp(Number.isFinite(state.emergence)?state.emergence:0,0,1),phase=tick*.16,bones=[];
 const add=(name,parent,position,rotation,scale,color="snake",shape="sphere")=>bones.push({name,parent,transform:{position,rotation,scale},color,shape});
 add("root",null,[0,0,0],[tunnel?(1-emergence)*.12:0,Number.isFinite(state.facingYaw)?state.facingYaw:0,0],[1,1,1],"snake","none");
 let parent="root";
 for(let i=0;i<11;i++){
  const t=i/10,side=active?Math.sin(phase-i*.48)*(.10+t*.055):Math.sin(i*.22)*.012;
  const tunnelLift=tunnel?clamp((emergence-(1-t)*.42)/.58,0,1)*.62:0;
  const lift=tunnel?-.58+tunnelLift:active?Math.sin(phase-i*.48+.7)*.035:0,width=.19*(1-t*.72),height=.13*(1-t*.55),length=i===0?.23:.27;
  const name="body_"+String(i).padStart(2,"0");
  add(name,parent,[side,lift,-length],[0,0,active?Math.sin(phase-i*.48)*.14:0],[width,height,length*.82],i<2||i%3===0?"snake-light":"snake");
  parent=name;
 }
 add("tail_tip",parent,[0,0,-.22],[0,0,0],[.045,.04,.16],"snake-light");
 add("head",parent,[0,tunnel?.05+emergence*.12:0,-.24],[mode==="alert"?.12+Math.sin(phase*.45)*.025:active?Math.sin(phase-4.8)*.04:0,0,0],[.22,.16,.25],"snake-head");
 add("eye_left","head",[-.16,.075,-.12],[0,0,0],[.035,.04,.025],"snake-eye");
 add("eye_right","head",[.16,.075,-.12],[0,0,0],[.035,.04,.025],"snake-eye");
 add("eye_glint_left","head",[-.17,.09,-.14],[0,0,0],[.012,.014,.01],"snake-white");
 add("eye_glint_right","head",[.15,.09,-.14],[0,0,0],[.012,.014,.01],"snake-white");
 const flick=tick%96<9?Math.sin((tick%96)/9*Math.PI):0;
 add("tongue","head",[0,-.055,-.28],[.18+flick*.18,0,0],[.018,.018,.17+flick*.08],"snake-tongue");
 add("tongue_left","tongue",[-.045,0,-.12],[0,0,-.25],[.012,.012,.09],"snake-tongue");
 add("tongue_right","tongue",[.045,0,-.12],[0,0,.25],[.012,.012,.09],"snake-tongue");
 return bones;
}
