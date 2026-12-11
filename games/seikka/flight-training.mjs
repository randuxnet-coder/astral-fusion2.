/**
 * Seikka flight training — deterministic player flight state.
 * World convention matches the shared Astral camera: yaw 0 points toward -Z.
 * The Liitutaulu actor adapter applies this state to the existing dragon model.
 */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,f=0)=>Number.isFinite(v)?v:f;
export function createFlightState(origin=[0,0,0],yaw=0){
 if(!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isFinite))throw new TypeError("Flight origin must be a finite XYZ point");
 return {position:origin.slice(),yaw:finite(yaw),speed:0,verticalSpeed:0,pitch:0,airborne:false,groundY:origin[1],phase:"grounded"};
}
export function sanitizeFlightInput(input={}){
 return Object.freeze({throttle:clamp(finite(input.throttle),0,1),turn:clamp(finite(input.turn),-1,1),lift:clamp(finite(input.lift),-1,1)});
}
export function stepFlight(previous,input={},deltaSeconds=1/60){
 if(!previous||!Array.isArray(previous.position)||previous.position.length!==3||!previous.position.every(Number.isFinite))throw new TypeError("Invalid flight state");
 const dt=clamp(finite(deltaSeconds),0,.05),c=sanitizeFlightInput(input);
 const s={...previous,position:previous.position.slice(),yaw:finite(previous.yaw),speed:clamp(finite(previous.speed),0,12),verticalSpeed:clamp(finite(previous.verticalSpeed),-5,5),groundY:finite(previous.groundY,previous.position[1]),airborne:previous.airborne===true};
 if(dt===0)return s;
 const liftSpool=!s.airborne&&c.lift>.35?.6:0;
 const throttle=Math.max(c.throttle,liftSpool);
 s.speed=clamp(s.speed+(throttle*4.2-s.speed*.32)*dt,0,12);
 s.yaw+=c.turn*(.35+s.speed*.105)*dt;
 if(!s.airborne&&s.speed>2.2&&c.lift>.35){s.airborne=true;s.phase="takeoff";s.verticalSpeed=1.1;}
 if(s.airborne){
  s.verticalSpeed=clamp(s.verticalSpeed+(c.lift*5-2.15)*dt,-5,5);
  s.position[1]+=s.verticalSpeed*dt;
  if(s.position[1]<=s.groundY){s.position[1]=s.groundY;s.verticalSpeed=0;s.airborne=false;s.phase="landed";}
  else s.phase=s.verticalSpeed>.25?"climb":s.verticalSpeed<-.25?"descent":"glide";
 }else{s.position[1]=s.groundY;if(s.phase!=="landed")s.phase="grounded";}
 const horizontal=s.speed*(s.airborne?1:.72);
 s.position[0]+=Math.sin(s.yaw)*horizontal*dt;
 s.position[2]-=Math.cos(s.yaw)*horizontal*dt;
 s.pitch=s.airborne?clamp(s.verticalSpeed*.09,-.45,.45):0;
 return s;
}
