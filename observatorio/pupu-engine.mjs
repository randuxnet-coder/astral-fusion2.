// OBS-CHASE02A — deterministic, local-only rabbit game engine.
export const MAPS = Object.freeze({
  surface: Object.freeze([
    "####################",
    "#..c....#....c.....#",
    "#H.....##..........#",
    "#......#.....#.....#",
    "#..c...#.....#..c..#",
    "#......#.....#.....#",
    "#...#...........#..#",
    "#...#..c...c....#..#",
    "#......#.....#.....#",
    "#.........H..#.....#",
    "#..c...........c...#",
    "#..................#",
    "####################"
  ]),
  underground: Object.freeze([
    "####################",
    "#N....#....#.......#",
    "###.#.#.##.#.###.#.#",
    "#...#...#..#...#...#",
    "#.#####.#.#####.##.#",
    "#.....#.#.....#....#",
    "#####.#.#####.####.#",
    "#.....#.....#......#",
    "#.#########.#.####.#",
    "#...s.....#.#...s..#",
    "###.#####.#.###.##.#",
    "#H........B.....H..#",
    "####################"
  ])
});
export const TILE = 40;
const FOX_START = [{x:16,y:2},{x:3,y:9}];
const SNAKE_START = [{x:4,y:9},{x:15,y:9}];
const SMALL_START = Object.entries(MAPS).flatMap(([scene,rows]) =>
  rows.flatMap((row,y)=>[...row].flatMap((c,x)=>c==="c"?[{scene,x,y}]:[])));
const clone = s => ({...s, foxes:s.foxes.map(p=>({...p})), snakes:s.snakes.map(p=>({...p})),
  smallCarrots:s.smallCarrots.map(p=>({...p})), guideTarget:s.guideTarget?{...s.guideTarget}:null});
export function tileAt(scene,x,y){return MAPS[scene]?.[y]?.[x]??"#";}
export function isWalkable(scene,x,y){return scene in MAPS && tileAt(scene,x,y)!=="#";}
export function createGame(){
 return {schema:"astral.chase.save.v1",scene:"surface",x:2,y:2,lives:3,score:0,boost:1,
  smallCollected:0,smallCarrots:SMALL_START.map(p=>({...p})),bigCarrot:false,stored:0,
  foxes:FOX_START.map(p=>({...p})),snakes:SNAKE_START.map(p=>({...p})),
  turn:0,over:false,won:false,guideTarget:null};
}
function collectAt(s){
 const i=s.smallCarrots.findIndex(p=>p.scene===s.scene&&p.x===s.x&&p.y===s.y);
 if(i>=0){s.smallCarrots.splice(i,1);s.score+=10;s.smallCollected++;s.boost=Math.min(5,s.boost+1);}
 if(s.scene==="underground"&&s.x===10&&s.y===11&&!s.bigCarrot){s.bigCarrot=true;}
}
function collide(s){
 const hazards=s.scene==="surface"?s.foxes:s.snakes;
 if(!hazards.some(p=>p.x===s.x&&p.y===s.y))return;
 s.lives=Math.max(0,s.lives-1);s.guideTarget=null;
 if(s.lives===0){s.over=true;return;}
 if(s.scene==="surface"){s.x=2;s.y=2;}else{s.x=1;s.y=1;}
}
function moveHazards(s){
 const hazards=s.scene==="surface"?s.foxes:s.snakes;
 if(s.turn%2!==0){collide(s);return;}
 for(const h of hazards){
  const options=[{x:h.x+Math.sign(s.x-h.x),y:h.y},{x:h.x,y:h.y+Math.sign(s.y-h.y)}]
    .filter(p=>isWalkable(s.scene,p.x,p.y));
  const next=options.find(p=>Math.abs(p.x-s.x)+Math.abs(p.y-s.y)<
    Math.abs(h.x-s.x)+Math.abs(h.y-s.y));
  if(next){h.x=next.x;h.y=next.y;}
 }
 collide(s);
}
export function movePlayer(state,direction,{dash=false}={}){
 const s=clone(state);if(s.over||!({up:1,down:1,left:1,right:1})[direction])return s;
 if(dash){if(s.boost<1)return s;s.boost--;}
 const delta={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[direction];
 const steps=dash?2:1;
 for(let i=0;i<steps&&!s.over;i++){
  const nx=s.x+delta[0],ny=s.y+delta[1];
  if(!isWalkable(s.scene,nx,ny))break;
  s.x=nx;s.y=ny;collectAt(s);s.turn++;moveHazards(s);
 }
 return s;
}
export function enterTunnel(state){
 const s=clone(state);if(s.over||tileAt(s.scene,s.x,s.y)!=="H")return s;
 if(s.scene==="surface"){
  if(s.x===1){s.scene="underground";s.x=1;s.y=11;}
  else{s.scene="underground";s.x=16;s.y=11;}
 }else{
  if(s.x===1){s.scene="surface";s.x=1;s.y=2;}
  else{s.scene="surface";s.x=10;s.y=9;}
 }
 s.guideTarget=null;return s;
}
export function deliverLargeCarrot(state){
 const s=clone(state);
 if(!s.over&&s.scene==="underground"&&s.x===1&&s.y===1&&s.bigCarrot){
  s.bigCarrot=false;s.stored++;s.score+=100;s.won=true;s.over=true;
 }
 return s;
}
export function makeGuideProposal(state){
 let target;
 if(state.scene==="underground"&&state.bigCarrot)target={scene:"underground",x:1,y:1};
 else if(state.scene==="underground")target={scene:"underground",x:10,y:11};
 else{
  const carrots=state.smallCarrots.filter(p=>p.scene==="surface");
  const holes=[{scene:"surface",x:1,y:2},{scene:"surface",x:10,y:9}];
  const choices=carrots.length?carrots:holes;
  target=choices.reduce((best,p)=>!best||Math.abs(p.x-state.x)+Math.abs(p.y-state.y)<
    Math.abs(best.x-state.x)+Math.abs(best.y-state.y)?p:best,null);
  target={scene:"surface",x:target.x,y:target.y};
 }
 const reason=state.scene==="underground"&&state.bigCarrot?"Vie suuri porkkana pesään."
  :state.scene==="underground"?"Etsi suuri porkkana sokkelon keskiosasta."
  :"Kerää pieniä porkkanoita tai etsi lähin kolo.";
 return Object.freeze({schema:"astral.chase.proposal.v1",kind:"mark-route",target:Object.freeze(target),reason});
}
export function acceptGuideProposal(state,proposal){
 if(!proposal||proposal.schema!=="astral.chase.proposal.v1"||proposal.kind!=="mark-route"||
    !proposal.target||proposal.target.scene!==state.scene||
    !Number.isInteger(proposal.target.x)||!Number.isInteger(proposal.target.y)||
    !isWalkable(state.scene,proposal.target.x,proposal.target.y)||
    typeof proposal.reason!=="string"||proposal.reason.length>120)return {ok:false,state:clone(state)};
 const next=clone(state);next.guideTarget={...proposal.target};return {ok:true,state:next};
}
export function serializeGame(state){
 return JSON.stringify({schema:"astral.chase.save.v1",scene:state.scene,x:state.x,y:state.y,
  lives:state.lives,score:state.score,boost:state.boost,smallCollected:state.smallCollected,
  smallCarrots:state.smallCarrots,bigCarrot:state.bigCarrot,stored:state.stored,turn:state.turn,
  over:state.over,won:state.won});
}
export function restoreGame(raw){
 try{
  if(typeof raw!=="string"||raw.length>12000)return null;
  const v=JSON.parse(raw);
  if(!v||v.schema!=="astral.chase.save.v1"||!["surface","underground"].includes(v.scene)||
    !Number.isInteger(v.x)||!Number.isInteger(v.y)||!isWalkable(v.scene,v.x,v.y)||
    !Number.isInteger(v.lives)||v.lives<0||v.lives>3||!Number.isInteger(v.score)||v.score<0||
    !Number.isInteger(v.boost)||v.boost<0||v.boost>5||!Number.isInteger(v.smallCollected)||
    !Array.isArray(v.smallCarrots)||v.smallCarrots.length>40||
    !v.smallCarrots.every(p=>p&&["surface","underground"].includes(p.scene)&&Number.isInteger(p.x)&&
      Number.isInteger(p.y)&&isWalkable(p.scene,p.x,p.y))||
    typeof v.bigCarrot!=="boolean"||!Number.isInteger(v.stored)||v.stored<0||
    !Number.isInteger(v.turn)||v.turn<0||typeof v.over!=="boolean"||typeof v.won!=="boolean")return null;
  return {...createGame(),...v,foxes:FOX_START.map(p=>({...p})),snakes:SNAKE_START.map(p=>({...p})),guideTarget:null};
 }catch{return null;}
}
