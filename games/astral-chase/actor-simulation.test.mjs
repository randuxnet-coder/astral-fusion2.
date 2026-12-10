import test from "node:test";
import assert from "node:assert/strict";
import { createActorWorld, stepActorWorld, actorWorldStatus, ACTOR_SPEEDS } from "./actor-simulation.mjs";

test("Seikka starts as a rabbit with two independently controlled fox roles",()=>{
 const world=createActorWorld();
 assert.equal(world.selected,"rabbit");
 assert.equal(world.fox.role,"tracker");
 assert.equal(world.fox2.role,"flanker");
 assert.notDeepEqual([world.fox.x,world.fox.z],[world.fox2.x,world.fox2.z]);
});

test("both foxes pursue the player-controlled rabbit without network access",()=>{
 const world=createActorWorld();world.rabbit.x=0;world.rabbit.z=0;world.rabbit.vx=1;world.rabbit.vz=0;
 const before=[[world.fox.x,world.fox.z],[world.fox2.x,world.fox2.z]];
 for(let i=0;i<60;i++)stepActorWorld(world,1/60,{controlled:"rabbit"});
 assert.notDeepEqual([world.fox.x,world.fox.z],before[0]);
 assert.notDeepEqual([world.fox2.x,world.fox2.z],before[1]);
 assert.ok(Math.hypot(world.fox.x,world.fox.z)<Math.hypot(before[0][0],before[0][1]));
 assert.notDeepEqual([world.fox.x,world.fox.z],[world.fox2.x,world.fox2.z]);
 assert.equal(world.fox.state,"pursuing");assert.equal(world.fox2.state,"flanking");
});

test("fox two predicts the rabbit's motion and approaches from a different angle",()=>{
 const world=createActorWorld();world.rabbit.x=0;world.rabbit.z=0;world.rabbit.vx=1;world.rabbit.vz=0;
 stepActorWorld(world,1/30,{controlled:"rabbit"});
 assert.ok(world.fox2.x<world.rabbit.x);
 assert.ok(world.fox2.z>world.rabbit.z);
});

test("AI remains deterministic and bounded for long offline sessions",()=>{
 const a=createActorWorld(),b=createActorWorld();
 for(let i=0;i<1200;i++){stepActorWorld(a,1/60,{controlled:"rabbit"});stepActorWorld(b,1/60,{controlled:"rabbit"});}
 assert.deepEqual(actorWorldStatus(a),actorWorldStatus(b));
 for(const actor of [a.rabbit,a.fox,a.fox2])assert.ok(Math.abs(actor.x)<=10&&Math.abs(actor.z)<=10);
 assert.ok(ACTOR_SPEEDS.fox>0&&ACTOR_SPEEDS.fox2>0);
});
