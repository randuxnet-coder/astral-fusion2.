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

const encounter=createGame({playerStart:[12,8]});
encounter.fox.pos=[1,1];
encounter.snake.pos=[1,2];
encounter.snake.routeIndex=1;
let eaten=stepGame(encounter);
assert.equal(eaten.snake.status,"eaten","fox must eat a snake when it reaches the same tile");
assert.ok(eaten.snake.respawnAt>eaten.tick,"eaten snake must receive a deterministic respawn tick");
assert.ok(eaten.events.some(e=>e.type==="fox-ate-snake"));
let waiting=eaten;
waiting.fox.pos=[9,4];
for(let i=0;i<44;i++)waiting=stepGame(waiting);
assert.equal(waiting.snake.status,"eaten","snake must remain absent during its return delay");
console.log("SNAKE-RESPAWN-DEBUG",JSON.stringify({tick:waiting.tick,respawnAt:waiting.snake.respawnAt,fox:waiting.fox,snake:waiting.snake}));
const returned=stepGame(waiting);
assert.equal(returned.snake.status,"active","snake must return after the fixed delay");
assert.deepEqual(returned.snake.pos,[1,1],"snake must respawn at the carrot garden start");
assert.ok(returned.events.some(e=>e.type==="snake-respawned"));
assert.ok(returned.snake.protectedUntil>returned.tick,"fox must not immediately eat the returning snake again");
let departing=returned;
for(let i=0;i<8;i++)departing=stepGame(departing);
assert.deepEqual(departing.snake.pos,[1,2],"respawned snake must set off along its garden route");
assert.equal(getGameSnapshot(departing).snake.status,"active");
console.log("Astral fox-snake lifecycle tests passed");
