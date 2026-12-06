// PUPU-ACTORS01 — deterministic three-actor autonomy and cave safety.
// Coordinates use the game's X/Z plane. No DOM, rendering, or storage side effects.
export const ACTOR_SPEEDS=Object.freeze({rabbit:1.05,fox:1.18,snake:.42});
export const CAVE_RULES=Object.freeze({warn:1.65,defend:.95,escape:1.35,minimumExitRoutes:1});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const norm=(x,z)=>{const n=Math.hypot(x,z)||1;return{x:x/n,z:z/n};};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createActorWorld(){
 return {
  rabbit:{id:"rabbit",x:-2.8,z:-1.6,vx:0,vz:0,yaw:0,zone:"surface",state:"seeking"},
  fox:{id:"fox",x:2.7,z:-1.8,vx:0,vz:0,yaw:0,zone:"surface",state:"patrolling"},
  snake:{id:"snake",x:.05,z:.18,vx:0,vz:0,yaw:0,zone:"cave",state:"resting"},
  dragon:{id:"dragon",x:0,z:4.8,vx:0,vz:0,yaw:0,zone:"surface",state:"resting"},
  werewolfMagician:{id:"werewolfMagician",x:0,z:-2.2,vx:0,vz:0,yaw:0,zone:"surface",state:"resting"},
  selected:"rabbit",carrots:[{x:-1.7,z:2.1,got:false},{x:1.8,z:4.1,got:false},{x:-.2,z:6.2,got:false}],
  encounter:"calm",lastEscape:null
 };
}
const inCave=p=>{const e=((p.x-.05)/2.34)**2+((p.z-.18)/1.94)**2;if(e<=1)return true;const a={x:-4.4,z:4.2},b={x:4.5,z:-3.8},dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz),0,1);return dist(p,{x:a.x+t*dx,z:a.z+t*dz})<=.68;};
function escapeTarget(rabbit,snake,exitRoutes){
 if(exitRoutes<CAVE_RULES.minimumExitRoutes)return null;
 const candidates=[{x:-2.05,z:.18},{x:2.15,z:.18},{x:.05,z:-1.65},{x:.05,z:1.9},{x:-3.7,z:3.55},{x:3.75,z:-3.2}];
 return candidates.filter(p=>inCave(p)&&dist(p,snake)>=CAVE_RULES.escape)
  .sort((a,b)=>dist(b,snake)-dist(a,snake))[0]||null;
}
function steer(actor,target,speed,dt){
 if(!target)return;
 const d=dist(actor,target),v=norm(target.x-actor.x,target.z-actor.z),want=d<.16?0:speed;
 const blend=1-Math.exp(-3.2*dt);actor.vx+=(v.x*want-actor.vx)*blend;actor.vz+=(v.z*want-actor.vz)*blend;
 if(Math.hypot(actor.vx,actor.vz)>.03)actor.yaw=Math.atan2(actor.vx,actor.vz);
 actor.x+=actor.vx*dt;actor.z+=actor.vz*dt;
}
export function stepActorWorld(world,dt,{controlled=world.selected,exitRoutes=2}={}){
 const t=clamp(Number(dt)||0,0,.05),{rabbit,fox,snake}=world;
 world.selected=controlled;
 if(controlled!=="rabbit"){
  const carrot=world.carrots.filter(c=>!c.got).sort((a,b)=>dist(rabbit,a)-dist(rabbit,b))[0];
  if(carrot){rabbit.state="seeking";steer(rabbit,carrot,ACTOR_SPEEDS.rabbit,t);}
  else rabbit.state="wandering";
 }
 if(controlled!=="fox"){
  fox.state="pursuing";steer(fox,rabbit,ACTOR_SPEEDS.fox,t);
 }
 const separation=dist(rabbit,snake),inside=inCave(rabbit);
 world.encounter=!inside?"calm":separation<=CAVE_RULES.defend?"defend":separation<=CAVE_RULES.warn?"warn":"calm";
 if(controlled!=="snake"){
  if(world.encounter==="defend"){
   const escape=escapeTarget(rabbit,snake,exitRoutes);world.lastEscape=escape;
   if(escape){snake.state="yielding";steer(snake,{x:snake.x+(snake.x-rabbit.x),z:snake.z+(snake.z-rabbit.z)},ACTOR_SPEEDS.snake,t);}
   else snake.state="holding"; // Never lunge when no safe escape can be proven.
  }else if(world.encounter==="warn"){snake.state="warning";snake.vx*=Math.exp(-5*t);snake.vz*=Math.exp(-5*t);}
  else {snake.state="resting";snake.vx*=Math.exp(-3*t);snake.vz*=Math.exp(-3*t);}
 }
 for(const a of [rabbit,fox,snake]){
  a.x=clamp(a.x,-10,10);a.z=clamp(a.z,-10,10);
 }
 return world;
}
export function actorWorldStatus(world){return{selected:world.selected,positions:Object.fromEntries(["rabbit","fox","snake"].map(k=>[k,{x:world[k].x,z:world[k].z,state:world[k].state}])),encounter:world.encounter,escapeAvailable:!!world.lastEscape};}
