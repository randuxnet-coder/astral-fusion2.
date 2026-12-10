import test from "node:test";
import assert from "node:assert/strict";
import {SEIKKA_ACTOR_PROFILES,evaluateSeikkaActorSupport} from "./seikka-actor-profiles01.mjs";
test("Seikka field design includes UFO, dragon and shark as first-class actors",()=>{
 assert.deepEqual(Object.keys(SEIKKA_ACTOR_PROFILES),["ufo","dragon","shark"]);
 assert.equal(SEIKKA_ACTOR_PROFILES.ufo.navigation,"volume-3d");
 assert.equal(SEIKKA_ACTOR_PROFILES.dragon.motion,"fly");
 assert.equal(SEIKKA_ACTOR_PROFILES.shark.motion,"swim");
});
test("actor readiness never pretends unsupported flight or swimming is playable",()=>{
 const dry=evaluateSeikkaActorSupport({waterZones:[]});
 assert.equal(dry.find(x=>x.actorId==="shark").status,"needs-water-route");
 assert.ok(dry.find(x=>x.actorId==="dragon").missing.includes("altitude-aware-collision"));
 assert.ok(dry.find(x=>x.actorId==="ufo").missing.includes("landing-zones"));
 const wet=evaluateSeikkaActorSupport({waterZones:[{x:0,z:0}]});
 assert.match(wet.find(x=>x.actorId==="shark").status,/needs-connected-swim-validation/);
});
