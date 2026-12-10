// PUPU-ACTORS02 — offline, deterministic two-fox pursuit for Seikka single-player.
// Coordinates use the game's X/Z plane. No DOM, network, renderer, or storage side effects.
export const ACTOR_SPEEDS=Object.freeze({rabbit:1.55,fox:1.18,fox2:1.12,snake:.42});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const norm=(x,z)=>{const n=Math.hypot(x,z)||1;return{x:x/n,z:z/n};};
const finite=Number.isFinite;
export function createActorWorld(){
 return {
  rabbit:{id:"rabbit",x:-2.8,z:-1.6,vx:0,vz:0,yaw:0,zone:"surface",state:"player"},
  fox:{id:"fox",x:2.7,z:-1.8,vx:0,vz:0,yaw:0,zone:"surface",state:"tracking",role:"tracker"},
  fox2:{id:"fox2",x:-3.8,z:3.2,vx:0,vz:0,yaw:0,zone:"surface",state:"flanking",role:"flanker"},
  snake:{id:"snake",x:.05,z:.18,vx:0,vz:0,yaw:0,zone:"cave",state:"resting"},
  dragon:{id:"dragon",x:0,z:4.8,vx:0,vz:0,yaw:0,zone:"surface",state:"resting"},
  selected:"rabbit",carrots:[{x:-1.7,z:2.1,got:false},{x:1.8,z:4.1,got:false},{x:-.2,z:6.2,got:false}],
  encounter:"calm",lastEscape:null
 };
}
function inCave(p){const e=((p.x-.05)/2.34)**2+((p.z-.18)/1.94)**2;if(e<=1)return true;const a={x:-4.4,z:4.2},b={x:4.5,z:-3.8},dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz),0,1);return dist(p,{x:a.x+t*dx,z:a.z+t*dz})<=.68;}
function steer(actor,target,speed,dt){if(!target)return;const d=dist(actor,target),v=norm(target.x-actor.x,target.z-actor.z),want=d<.22?0:speed,blend=1-Math.exp(-3.2*dt);actor.vx+=(v.x*want-actor.vx)*blend;actor.vz+=(v.z*want-actor.vz)*blend;if(Math.hypot(actor.vx,actor.vz)>.03)actor.yaw=Math.atan2(actor.vx,actor.vz);actor.x+=actor.vx*dt;actor.z+=actor.vz*dt;}
function foxTargets(world){
 const r=world.rabbit,velocity=norm(r.vx||0,r.vz||0),moving=Math.hypot(r.vx||0,r.vz||0)>.18;
 // Fox 1 tracks the rabbit's current position; Fox 2 predicts ahead and approaches from the opposite flank.
 const lead=moving?1.35:.45,side=1.15;
 const flank={x:r.x+velocity.x*lead-velocity.z*side,z:r.z+velocity.z*lead+velocity.x*side};
 return {tracker:{x:r.x,z:r.z},flanker:flank};
}
export function stepActorWorld(world,dt,{controlled=world?.selected,exitRoutes=2}={}){
 if(!world||!world.rabbit||!world.fox||!world.fox2||![world.rabbit.x,world.rabbit.z,world.fox.x,world.fox.z,world.fox2.x,world.fox2.z].every(finite))return world;
 const t=clamp(Number(dt)||0,0,.05),{rabbit,fox,fox2,snake}=world;world.selected=controlled;
 if(controlled!=="rabbit"){
  const carrot=world.carrots.filter(c=>!c.got).sort((a,b)=>dist(rabbit,a)-dist(rabbit,b))[0];
  if(carrot){rabbit.state="seeking";steer(rabbit,carrot,ACTOR_SPEEDS.rabbit,t);}else rabbit.state="wandering";
 }
 const targets=foxTargets(world);
 fox.state="pursuing";fox.role="tracker";steer(fox,targets.tracker,ACTOR_SPEEDS.fox,t);
 fox2.state="flanking";fox2.role="flanker";steer(fox2,targets.flanker,ACTOR_SPEEDS.fox2,t);
 const separation=dist(rabbit,snake),inside=inCave(rabbit);
 world.encounter=!inside?"calm":separation<=.95?"defend":separation<=1.65?"warn":"calm";
 if(controlled!=="snake"){
  if(world.encounter==="defend"){
   const escape=exitRoutes>0?{x:rabbit.x+(rabbit.x-snake.x),z:rabbit.z+(rabbit.z-snake.z)}:null;world.lastEscape=escape;
   if(escape){snake.state="yielding";steer(snake,{x:snake.x+(snake.x-rabbit.x),z:snake.z+(snake.z-rabbit.z)},ACTOR_SPEEDS.snake,t);}else snake.state="holding";
  }else if(world.encounter==="warn"){snake.state="warning";snake.vx*=Math.exp(-5*t);snake.vz*=Math.exp(-5*t);}else{snake.state="resting";snake.vx*=Math.exp(-3*t);snake.vz*=Math.exp(-3*t);}
 }
 for(const a of [rabbit,fox,fox2,snake]){a.x=clamp(a.x,-10,10);a.z=clamp(a.z,-10,10);}
 return world;
}
export function actorWorldStatus(world){return{selected:world.selected,positions:Object.fromEntries(["rabbit","fox","fox2","snake"].map(k=>[k,{x:world[k].x,z:world[k].z,state:world[k].state,role:world[k].role||null}])),encounter:world.encounter,escapeAvailable:!!world.lastEscape};}
