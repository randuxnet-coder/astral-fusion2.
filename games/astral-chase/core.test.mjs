import assert from "node:assert/strict";
import {createGame,stepGame,getGameSnapshot,gameConstants} from "./core.mjs";
let s=createGame();
assert.equal(s.level,"surface");
assert.equal(getGameSnapshot(s).fox.mode,undefined); // snapshot intentionally exposes position, not internal mode
// Movement and deterministic replay.
const a=stepGame(s,{direction:"right"}),b=stepGame(s,{direction:"right"});
assert.deepEqual(a,b);
assert.deepEqual(a.player.pos,[2,1]);
// Walls block movement.
const wallStart=createGame({playerStart:[3,1]});
assert.deepEqual(stepGame(wallStart,{direction:"right"}).player.pos,[3,1]);
// Surface carrots are collectible.
const carrotStart=createGame({playerStart:[1,2]});
const carrot=stepGame(carrotStart,{direction:"right"});
assert.equal(carrot.player.carried,1);
assert.equal(carrot.carrots.length,gameConstants.carrots.length-1);
// The cave entrance switches levels; fox is not simulated underground.
const entrance=createGame({playerStart:[1,6]});
const cave=stepGame(entrance,{direction:"down"});
assert.equal(cave.level,"cave");
assert.equal(getGameSnapshot(cave).fox,null);
assert.equal(getGameSnapshot(cave).snakes.length,3);
// Cave snakes are hazards; jumping does not bypass them.
const snakeStart=createGame({playerStart:[3,2]});
snakeStart.level="cave";snakeStart.player.pos=[3,2];
const snake=stepGame(snakeStart,{direction:"right",jump:true});
assert.equal(snake.status,"snake-hit");
// The fox can be jumped over; normal contact is dangerous.
const foxStart=createGame({playerStart:[8,4]});
foxStart.fox.pos=[9,4];foxStart.fox.target=[9,4];
const jump=stepGame(foxStart,{direction:"right",jump:true});
assert.notEqual(jump.status,"caught");
const noJump=stepGame(foxStart,{direction:"right",jump:false});
assert.equal(noJump.status,"caught");
// Snapshot hides fox while underground and reports collected inventory.
assert.equal(getGameSnapshot(carrot).carried,1);
console.log("Astral Chase core tests passed");
