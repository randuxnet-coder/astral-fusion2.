import {LEVELS,LEVEL_ORDER} from "./levels.mjs";
const DIRS={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},eq=(a,b)=>a[0]===b[0]&&a[1]===b[1],clone=x=>structuredClone(x);
const blocked=(id,p)=>{const l=LEVELS[id];return p[0]<0||p[1]<0||p[0]>=l.width||p[1]>=l.height||l.walls.some(q=>eq(q,p));};
function route(a,b,id,avoid=[]){if(eq(a,b))return[];const q=[a],prev=new Map([[a.join(","),null]]);let found=false;for(let i=0;i<q.length;i++){const p=q[i];for(const d of Object.values(DIRS)){const n=[p[0]+d[0],p[1]+d[1]],k=n.join(",");if(blocked(id,n)||avoid.some(p=>eq(p,n))||prev.has(k))continue;prev.set(k,p.join(","));if(eq(n,b)){found=true;break;}q.push(n);}if(found)break;}if(!found)return[];let at=b.join(","),out=[];while(at!==a.join(",")){out.unshift(at.split(",").map(Number));at=prev.get(at);}return out;}
const SNAKE_GARDEN_START=[1,2],SNAKE_RESPAWN_DELAY=45;
function findSpawnCell(levelId,preferred,occupied=[]){
 const level=LEVELS[levelId],taken=new Set(occupied.map(p=>p.join(",")));
 const cells=[];
 for(let y=0;y<level.height;y++)for(let x=0;x<level.width;x++){
  const p=[x,y],key=p.join(",");
  if(!blocked(levelId,p)&&!taken.has(key))cells.push(p);
 }
 cells.sort((a,b)=>Math.abs(a[0]-preferred[0])+Math.abs(a[1]-preferred[1])-(Math.abs(b[0]-preferred[0])+Math.abs(b[1]-preferred[1]))||a[1]-b[1]||a[0]-b[0]);
 return cells[0]||null;
}
function buildSnakeGardenRoute(start,avoid=[]){
 const goal=findSpawnCell("surface",[1,7],[...avoid,start])||start,outbound=route(start,goal,"surface",avoid);
 if(!outbound.length)return[];
 const inbound=route(goal,start,"surface",avoid);
 return outbound.concat(inbound);
}
export function createGame({seed=0xA57A1,playerStart=null,level="surface"}={}){
 if(!LEVELS[level])throw Error("Unknown level");
 const l=LEVELS[level],p=playerStart||l.start;
 if(blocked(level,p))throw Error("Invalid start");
 const foxPos=findSpawnCell("surface",[9,4],[p])||[9,4];
 const snakeStart=findSpawnCell("surface",SNAKE_GARDEN_START,[p,foxPos])||[...SNAKE_GARDEN_START];
 const snakeRoute=buildSnakeGardenRoute(snakeStart,[p,foxPos]);
 return{version:"0.3",tick:0,seed:seed>>>0,level,player:{pos:[...p],facing:"right",jumping:false,carried:0,delivered:0},fox:{pos:[...foxPos],mode:"patrol",target:[...foxPos],lastSeen:null,patrolIndex:0,eatAt:null,eatPosition:null},snake:{pos:[...snakeStart],start:[...snakeStart],route:snakeRoute,status:"active",routeIndex:0,respawnAt:null,respawnedAt:null,lastEatenAt:null,protectedUntil:0},status:"playing",events:[],collectibles:Object.fromEntries(LEVEL_ORDER.map(id=>[id,LEVELS[id].collectibles.map(p=>[...p])]))};
}
const emit=(s,type,detail={})=>{s.events.push({tick:s.tick,type,...detail});if(s.events.length>24)s.events.shift();};
function move(s,input){s.player.jumping=!!input.jump;const d=DIRS[input.direction];if(!d)return;s.player.facing=input.direction;const n=[s.player.pos[0]+d[0],s.player.pos[1]+d[1]],l=LEVELS[s.level];if(blocked(s.level,n))return;if(s.level==="surface"&&eq(n,s.fox.pos)&&!input.jump){s.status="caught";emit(s,"fox-caught");return;}s.player.pos=n;const items=s.collectibles[s.level],i=items.findIndex(p=>eq(p,n));if(i>=0){items.splice(i,1);if(s.level==="surface"||s.level==="deep")s.player.carried++;emit(s,"item-collected",{level:s.level});}if(l.hazards.some(p=>eq(p,n))){s.status="hazard-hit";emit(s,"hazard-hit");return;}if(l.den&&eq(n,l.den)&&s.player.carried){s.player.delivered+=s.player.carried;emit(s,"carrots-delivered");s.player.carried=0;}}
function advanceSnake(s){
 const snake=s.snake;if(!snake)return;
 if(snake.status==="eaten"){
  if(s.tick>=snake.respawnAt){snake.status="active";snake.pos=[...(snake.start||SNAKE_GARDEN_START)];snake.routeIndex=0;snake.respawnAt=null;snake.respawnedAt=s.tick;snake.protectedUntil=s.tick+24;emit(s,"snake-respawned",{level:"surface",pos:[...snake.pos]});}
  return;
 }
 if(s.tick<(snake.protectedUntil||0))return;
 if(s.tick%8!==0)return;
 const next=snake.route?.[snake.routeIndex];
 if(next){snake.pos=[...next];snake.routeIndex++;}
 else{snake.routeIndex=0;snake.pos=[...(snake.start||SNAKE_GARDEN_START)];}
}
function eatSnake(s){const snake=s.snake;if(!snake||snake.status!=="active"||!eq(s.fox.pos,snake.pos))return false;snake.status="eaten";snake.lastEatenAt=s.tick;snake.respawnAt=s.tick+SNAKE_RESPAWN_DELAY;s.fox.eatAt=s.tick;s.fox.eatPosition=[...snake.pos];emit(s,"fox-ate-snake",{respawnAt:snake.respawnAt,pos:[...snake.pos]});s.fox.mode="patrol";return true;}
function fox(s){
 const f=s.fox,snake=s.snake;
 if(snake?.status==="active"){
  const sd=Math.abs(snake.pos[0]-f.pos[0])+Math.abs(snake.pos[1]-f.pos[1]);
  if(sd<=3&&s.tick>=(snake.protectedUntil||0)){f.mode="hunt-snake";f.target=[...snake.pos];}
 }
 if(f.mode==="hunt-snake"&&snake?.status==="active"){
  const path=route(f.pos,snake.pos,"surface");
  if(path.length)f.pos=path[0];
  if(eatSnake(s))return;
  if(eq(f.pos,snake.pos))return;
  return;
 }
 if(s.level!=="surface")return;
 const p=s.player.pos;
 const d=Math.abs(p[0]-f.pos[0])+Math.abs(p[1]-f.pos[1]);
 if(d<=5){f.mode=d<=3?"chase":"investigate";f.target=[...p];f.lastSeen=[...p];}
 else if(f.lastSeen){f.target=[...f.lastSeen];f.mode="investigate";if(eq(f.pos,f.target)){f.lastSeen=null;f.mode="patrol";}}
 else{const patrol=[[9,4],[11,4],[11,6],[9,6],[7,4]];f.target=patrol[f.patrolIndex%patrol.length];f.mode="patrol";if(eq(f.pos,f.target))f.patrolIndex++;}
 const path=route(f.pos,f.target,"surface");if(path.length){const n=path[0];if(eq(n,p)){if(s.player.jumping)emit(s,"fox-evaded");else{s.status="caught";emit(s,"fox-caught");return;}}else f.pos=n;}
 if(eq(f.pos,p)){if(s.player.jumping)emit(s,"fox-evaded");else{s.status="caught";emit(s,"fox-caught");}}
}
export function stepGame(state,input={}){const s=clone(state);s.events=[];if(s.status!=="playing")return s;s.tick++;move(s,input);if(s.status==="playing"){advanceSnake(s);fox(s);}return s;}
/** Exits are selectable only when the rabbit is standing on or one tile from an opening. */
export function getNearbyExits(state){const level=LEVELS[state.level];if(!level)return[];return level.exits.map((exit,index)=>({index,...exit,destination:LEVELS[exit.to]?.name??exit.to,destinationKind:LEVELS[exit.to]?.kind??"unknown"})).filter(exit=>Math.abs(state.player.pos[0]-exit.at[0])+Math.abs(state.player.pos[1]-exit.at[1])<=1);}
export function travelThroughExit(state,index){if(state.status!=="playing")return null;const exit=getNearbyExits(state).find(item=>item.index===index);if(!exit)return null;const next=clone(state);next.tick++;next.events=[];next.level=exit.to;next.player.pos=[...exit.arrive];next.player.jumping=false;emit(next,"level-changed",{level:next.level,from:state.level,route:exit.label});return next;}
export function getGameSnapshot(s){const l=LEVELS[s.level];return{level:s.level,player:s.player,fox:s.level==="surface"?s.fox:null,snake:s.level==="surface"&&s.snake?.status==="active"?s.snake:null,collectibles:s.collectibles[s.level],hazards:l.hazards,den:l.den,carried:s.player.carried,delivered:s.player.delivered,status:s.status,events:s.events,nearbyExits:getNearbyExits(s)};}
export {LEVELS,LEVEL_ORDER};
