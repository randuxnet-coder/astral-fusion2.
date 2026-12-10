import test from "node:test"; import assert from "node:assert/strict";
import { hellWorld, recordHellEruption, recoverHellCore, discoverHellCave } from "./seikka-world-hell01.mjs";
test("Helvetti: eruption, cave discovery and core recovery are local state",()=>{let s=hellWorld.createInitialState();s=recordHellEruption(s);s=discoverHellCave(s,"lava-cave");s=recoverHellCore(s);assert.equal(s.eruptionCount,1);assert.equal(s.coreRecovered,true);assert.equal(hellWorld.validateState(s),true);});
test("Helvetti: rare core is recovered only once",()=>{const s=recoverHellCore(hellWorld.createInitialState());assert.throws(()=>recoverHellCore(s),/seikka-hell-core-already-recovered/);});
