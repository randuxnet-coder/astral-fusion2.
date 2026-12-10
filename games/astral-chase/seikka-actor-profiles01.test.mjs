import test from "node:test";
import assert from "node:assert/strict";
import {SEIKKA_ACTOR_PROFILES,evaluateSeikkaActorSupport} from "./seikka-actor-profiles01.mjs";
import {buildSeikkaActorField,canSeikkaActorOccupyAirspace} from "./seikka-actor-field01.mjs";
test("Seikka field design includes all eight existing Astral characters",()=>{
 assert.deepEqual(Object.keys(SEIKKA_ACTOR_PROFILES),["ufo","dragon","shark","assistant","magician","rabbit","fox","snake"]);
 assert.equal(SEIKKA_ACTOR_PROFILES.assistant.motion,"ground-companion");
 assert.equal(SEIKKA_ACTOR_PROFILES.magician.motion,"ground-character");
 assert.equal(SEIKKA_ACTOR_PROFILES.rabbit.motion,"ground-animal");
 assert.equal(SEIKKA_ACTOR_PROFILES.fox.motion,"ground-animal");
 assert.equal(SEIKKA_ACTOR_PROFILES.snake.motion,"ground-animal");
 assert.ok(SEIKKA_ACTOR_PROFILES.rabbit.capabilities.includes("burrow"));
 assert.ok(SEIKKA_ACTOR_PROFILES.snake.capabilities.includes("slither"));
 assert.equal(SEIKKA_ACTOR_PROFILES.ufo.navigation,"volume-3d");
 assert.equal(SEIKKA_ACTOR_PROFILES.dragon.motion,"fly");
 assert.equal(SEIKKA_ACTOR_PROFILES.shark.motion,"swim");
});
test("actor readiness never pretends unsupported flight or swimming is playable",()=>{
 const dry=evaluateSeikkaActorSupport({waterZones:[]});
 assert.equal(dry.find(x=>x.actorId==="shark").status,"needs-water-route");
 assert.ok(dry.find(x=>x.actorId==="dragon").missing.includes("altitude-aware-collision"));
 assert.ok(dry.find(x=>x.actorId==="ufo").missing.includes("landing-zones"));
 for(const id of ["assistant","magician","rabbit","fox","snake"])assert.ok(dry.some(x=>x.actorId===id),"Missing support status for "+id);
 assert.ok(dry.find(x=>x.actorId==="rabbit").missing.includes("burrow-entrances"));
 assert.ok(dry.find(x=>x.actorId==="magician").missing.includes("performance-zones"));
 const wet=evaluateSeikkaActorSupport({waterZones:[{x:0,z:0}]});
 assert.match(wet.find(x=>x.actorId==="shark").status,/needs-connected-swim-validation/);
});

test("actor field creates connected water bodies, flight corridors and unverified landing candidates",()=>{
 const grid=[
  [".",".","#","W","W"],
  [".",".","#","W","#"],
  ["#",".",".",".","."],
  ["W","W","#",".","."]
 ];
 const heights=grid.map(row=>row.map(()=>0));
 const field=buildSeikkaActorField({grid,heights,cellSize:.5,start:{row:0,col:0},exit:{row:3,col:4}});
 assert.equal(field.schema,"astral.seikka.actor-field.v1");
 assert.equal(field.waterBodies.length,2);
 assert.ok(field.waterBodies.every(body=>body.connected&&body.depth===null));
 assert.ok(field.waterBodies[0].shoreCells.length>0);
 assert.ok(field.airspace.cells.length>0);
 assert.ok(field.flightBlockers.length>0);
 assert.equal(canSeikkaActorOccupyAirspace(field,{x:1,y:1,z:.5},{radius:.1}),false);
 assert.equal(canSeikkaActorOccupyAirspace(field,{x:1,y:2,z:.5},{radius:.1}),true);
 assert.ok(field.flightCorridors.length>0);
 assert.equal(field.landingCandidates.length,2);
 assert.ok(field.landingCandidates.every(point=>point.status==="unverified"));
 assert.equal(field.airspace.collisionReady,false);
});
test("actor field rejects mismatched height grids",()=>{
 assert.throws(()=>buildSeikkaActorField({grid:[[".","W"]],heights:[[0]]}),/heights-invalid/);
});
