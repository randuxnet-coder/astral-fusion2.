import assert from "node:assert/strict";
import {createGame,stepGame,getGameSnapshot,getNearbyExits,travelThroughExit,LEVELS,LEVEL_ORDER} from "./core.mjs";
let s=createGame();assert.equal(s.level,"surface");const a=stepGame(s,{direction:"right"});assert.deepEqual(a,stepGame(s,{direction:"right"}));assert.deepEqual(a.player.pos,[2,1]);
assert.deepEqual(stepGame(createGame({playerStart:[3,1]}),{direction:"right"}).player.pos,[3,1]);
assert.equal(stepGame(createGame({playerStart:[1,2]}),{direction:"right"}).player.carried,1);
// Walking onto an entrance no longer switches levels automatically.
const atEntrance=stepGame(createGame({playerStart:[1,6]}),{direction:"down"});assert.equal(atEntrance.level,"surface");assert.deepEqual(atEntrance.player.pos,[1,7]);
assert.equal(getNearbyExits(atEntrance).length,1);assert.equal(getNearbyExits(atEntrance)[0].to,"burrow");
const cave=travelThroughExit(atEntrance,0);assert.equal(cave.level,"burrow");assert.deepEqual(cave.player.pos,[1,1]);assert.equal(getGameSnapshot(cave).fox,null);
// The underground route selector offers the surface exit while the rabbit is at the opening.
assert.equal(getNearbyExits(cave).some(e=>e.to==="surface"),true);
const surface=travelThroughExit(cave,0);assert.equal(surface.level,"surface");assert.deepEqual(surface.player.pos,[1,7]);
// The deeper cave is reached through the second burrow exit, by explicit route selection.
const burrowDeep= createGame({level:"burrow",playerStart:[11,6]});
assert.equal(getNearbyExits(burrowDeep).length,1);
assert.equal(travelThroughExit(burrowDeep,getNearbyExits(burrowDeep)[0].index).level,"deep");
assert.equal(getNearbyExits(createGame()).length,0);
assert.equal(travelThroughExit(createGame(),0),null);
assert.equal(stepGame(createGame({level:"burrow",playerStart:[3,2]}),{direction:"right",jump:true}).status,"hazard-hit");
const j=createGame({playerStart:[8,4]});j.fox.pos=[9,4];assert.notEqual(stepGame(j,{direction:"right",jump:true}).status,"caught");
assert.deepEqual(LEVEL_ORDER,["surface","burrow","deep","sky"]);assert.equal(Object.keys(LEVELS).length,4);
console.log("Astral Chase route selection tests passed");
