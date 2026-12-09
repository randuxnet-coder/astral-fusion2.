import assert from "node:assert/strict";
import {createGame,stepGame,getGameSnapshot,LEVELS,LEVEL_ORDER} from "./core.mjs";
let s=createGame();assert.equal(s.level,"surface");const a=stepGame(s,{direction:"right"});assert.deepEqual(a,stepGame(s,{direction:"right"}));assert.deepEqual(a.player.pos,[2,1]);
assert.deepEqual(stepGame(createGame({playerStart:[3,1]}),{direction:"right"}).player.pos,[3,1]);
assert.equal(stepGame(createGame({playerStart:[1,2]}),{direction:"right"}).player.carried,1);
let cave=stepGame(createGame({playerStart:[1,6]}),{direction:"down"});assert.equal(cave.level,"burrow");assert.equal(getGameSnapshot(cave).fox,null);
assert.equal(stepGame(createGame({level:"burrow",playerStart:[11,6]}),{direction:"down"}).level,"deep");
assert.equal(stepGame(createGame({playerStart:[10,1]}),{direction:"right"}).level,"sky");
assert.equal(stepGame(createGame({level:"burrow",playerStart:[3,2]}),{direction:"right",jump:true}).status,"hazard-hit");
const j=createGame({playerStart:[8,4]});j.fox.pos=[9,4];assert.notEqual(stepGame(j,{direction:"right",jump:true}).status,"caught");
assert.deepEqual(LEVEL_ORDER,["surface","burrow","deep","sky","taivas","helvetti"]);assert.equal(Object.keys(LEVELS).length,6);
for(const id of ["taivas","helvetti"]){
  const l=LEVELS[id],walls=new Set(l.walls.map(p=>p.join(","))),open=(p)=>p[0]>=0&&p[1]>=0&&p[0]<l.width&&p[1]<l.height&&!walls.has(p.join(","));
  assert.ok(open(l.start),id+" start must be walkable");
  for(const e of l.exits)assert.ok(open(e.at),id+" exit must be walkable");
  const seen=new Set([l.start.join(",")]),q=[l.start];
  for(let i=0;i<q.length;i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=[q[i][0]+dx,q[i][1]+dy],k=p.join(",");if(open(p)&&!seen.has(k)){seen.add(k);q.push(p)}}
  for(const e of l.exits)assert.ok(seen.has(e.at.join(",")),id+" exit must be reachable");
  assert.ok(l.collectibles.every(open),id+" collectibles must be on walkable cells");
  assert.ok(l.hazards.every(open),id+" hazards must be on walkable cells");
}
assert.equal(stepGame(createGame({level:"taivas"}),{direction:"right"}).level,"taivas");
assert.equal(stepGame(createGame({level:"helvetti"}),{direction:"right"}).level,"helvetti");
console.log("Astral Chase six-level core and maze reachability tests passed");
