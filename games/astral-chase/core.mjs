// Astral Chase core 0.1 — deterministic, offline-first game rules.
const DIRS = Object.freeze({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]});
const SURFACE_W=13, SURFACE_H=9, CAVE_W=13, CAVE_H=9;
const SURFACE_WALLS=new Set(["4,1","4,2","4,3","8,5","8,6","8,7","2,6","3,6"]);
const CAVE_WALLS=new Set(["2,1","3,1","5,1","6,1","9,1","10,1","2,2","6,2","10,2","2,3","4,3","6,3","8,3","10,3","4,4","8,4","2,5","4,5","8,5","10,5","2,6","6,6","10,6","2,7","3,7","6,7","7,7","10,7"]);
const ENTRANCES=[{surface:[1,7],cave:[1,1]},{surface:[11,1],cave:[11,1]},{surface:[11,7],cave:[11,7]}];
const CARROT_START=[[2,2],[6,1],[10,2],[2,5],[6,7],[10,6]];
const SNAKES=[[4,2],[7,4],[9,6]];
const DEN=[6,4];
const key=([x,y])=>x+","+y;
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const inside=([x,y],w,h)=>x>=0&&y>=0&&x<w&&y<h;
const copy=s=>structuredClone(s);
function rngNext(seed){let x=seed>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0;}
function randomIndex(seed,n){const next=rngNext(seed);return{seed:next,index:next%n};}
function blocked(level,p){if(!inside(p,level==="surface"?SURFACE_W:SAVE_CAVE_W,level==="surface"?SURFACE_H:SAVE_CAVE_H))return true;return(level==="surface"?SURFACE_WALLS:CAVE_WALLS).has(key(p));}
const SAVE_CAVE_W=CAVE_W,SAVE_CAVE_H=CAVE_H;
function neighbors(p,level){return Object.values(DIRS).map(d=>[p[0]+d[0],p[1]+d[1]]).filter(q=>!blocked(level,q));}
function route(start,goal,level){if(same(start,goal))return[];const queue=[start],prev=new Map([[key(start),null]]);let found=false;for(let i=0;i<queue.length;i++){const p=queue[i];for(const q of neighbors(p,level)){const k=key(q);if(prev.has(k))continue;prev.set(k,key(p));if(same(q,goal)){found=true;break;}queue.push(q);}if(found)break;}if(!found)return[];let at=key(goal),path=[];while(at!==key(start)){const [x,y]=at.split(",").map(Number);path.unshift([x,y]);at=prev.get(at);}return path;}
function entranceAt(level,pos){return ENTRANCES.find(e=>same(pos,level==="surface"?e.surface:e.cave));}
function walkable(level,pos){return !blocked(level,pos);}
function makeFox(){return{pos:[9,4],mode:"patrol",target:[9,4],lastSeen:null,patrolIndex:0,alert:0};}
export function createGame({seed=0xA57A1,playerStart=[1,1]}={}){if(!inside(playerStart,SURFACE_W,SURFACE_H)||!walkable("surface",playerStart))throw new Error("Invalid player start");return{version:"astral-chase-core-0.1",tick:0,seed:seed>>>0,level:"surface",player:{pos:[...playerStart],facing:"right",jumping:false,carried:0,delivered:0},fox:makeFox(),carrots:CARROT_START.map(p=>[...p]),snakes:SNAKES.map(p=>[...p]),den:[...DEN],status:"playing",events:[]};}
function emit(s,type,detail={}){s.events.push({tick:s.tick,type,...detail});if(s.events.length>30)s.events.shift();}
function movePlayer(s,input){const d=DIRS[input.direction];s.player.jumping=!!input.jump;if(!d)return;s.player.facing=input.direction;const next=[s.player.pos[0]+d[0],s.player.pos[1]+d[1]];if(!walkable(s.level,next))return;
 const foxHere=s.level==="surface"&&same(next,s.fox.pos);if(foxHere&&!input.jump){s.status="caught";emit(s,"fox-caught");return;}
 s.player.pos=next;
 if(s.level==="surface"){const i=s.carrots.findIndex(p=>same(p,next));if(i>=0){s.carrots.splice(i,1);s.player.carried++;emit(s,"carrot-collected",{carried:s.player.carried});}}
 else if(s.snakes.some(p=>same(p,next))){s.status="snake-hit";emit(s,"snake-hit");return;}
 if(s.level==="cave"&&same(next,s.den)&&s.player.carried>0){s.player.delivered+=s.player.carried;emit(s,"carrots-delivered",{count:s.player.carried,total:s.player.delivered});s.player.carried=0;}
 const entrance=entranceAt(s.level,next);if(entrance){s.level=s.level==="surface"?"cave":"surface";s.player.pos=[...(s.level==="cave"?entrance.cave:entrance.surface)];s.player.jumping=false;emit(s,"level-changed",{level:s.level});}
}
function foxStep(s){if(s.level!=="surface")return;const fox=s.fox,p=s.player.pos;const dx=Math.abs(p[0]-fox.pos[0]),dy=Math.abs(p[1]-fox.pos[1]);const visible=dx+dy<=5;
 if(visible){fox.mode=dx+dy<=3?"chase":"investigate";fox.lastSeen=[...p];fox.target=[...p];fox.alert=Math.min(5,fox.alert+1);}
 else if(fox.lastSeen){fox.mode="investigate";fox.target=[...fox.lastSeen];if(same(fox.pos,fox.target)){fox.lastSeen=null;fox.mode="patrol";}}
 else{fox.mode="patrol";const patrol=[[9,4],[11,4],[11,6],[9,6],[7,4]];fox.target=patrol[fox.patrolIndex%patrol.length];if(same(fox.pos,fox.target))fox.patrolIndex++;}
 const path=route(fox.pos,fox.target,"surface");if(path.length){const candidate=path[0];if(same(candidate,p)){if(s.player.jumping){emit(s,"fox-jumped-over");}else{s.status="caught";emit(s,"fox-caught");return;}}else fox.pos=candidate;}
 if(same(fox.pos,p)){if(s.player.jumping)emit(s,"fox-jumped-over");else{s.status="caught";emit(s,"fox-caught");}}
}
export function stepGame(state,input={}){const s=copy(state);s.events=[];if(s.status!=="playing")return s;s.tick++;movePlayer(s,input);if(s.status==="playing")foxStep(s);return s;}
export function getGameSnapshot(s){return{version:s.version,tick:s.tick,level:s.level,player:{...s.player,pos:[...s.player.pos]},fox:s.level==="surface"?{...s.fox,pos:[...s.fox.pos],target:[...s.fox.target]}:null,carrotsRemaining:s.carrots.length,carried:s.player.carried,delivered:s.player.delivered,den:[...s.den],snakes:s.level==="cave"?s.snakes.map(p=>[...p]):[],status:s.status,events:s.events.map(e=>({...e}))};}
export const gameConstants=Object.freeze({surface:{width:SURFACE_W,height:SURFACE_H,walls:[...SURFACE_WALLS]},cave:{width:CAVE_W,height:CAVE_H,walls:[...CAVE_WALLS],snakes:SNAKES,den:DEN},entrances:ENTRANCES,carrots:CARROT_START});
