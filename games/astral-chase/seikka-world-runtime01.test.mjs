import test from "node:test";
import assert from "node:assert/strict";
import { createSeikkaWorldRuntime } from "./seikka-world-runtime-loader01.mjs";
import { validateSeikkaWorldRuntime } from "./seikka-world-runtime-contract01.mjs";
import { surfaceWorld } from "./seikka-world-surface01.mjs";
import { skyWorld } from "./seikka-world-sky01.mjs";
import { hellWorld } from "./seikka-world-hell01.mjs";

const flat = () => 0;
function hostRecorder() { const calls=[]; return { calls, mountWorld(id,assets){calls.push(["mount",id,assets.schema]);}, unmountWorld(id){calls.push(["unmount",id]);} }; }

test("surface runtime builds from injected existing terrain provider and mounts independently", async () => {
 const runtime=await createSeikkaWorldRuntime("surface",{terrainAdapter:{buildRegion:()=>({geometry:"existing-astral-xyz"})}});
 assert.equal(validateSeikkaWorldRuntime(runtime),true); const built=runtime.build(); assert.equal(built.region.geometry,"existing-astral-xyz");
 const host=hostRecorder();runtime.mount(host);runtime.unmount();assert.deepEqual(host.calls,[["mount","surface","astral.seikka.surface-region.v1"],["unmount","surface"]]);runtime.dispose();
});
test("Sky runtime builds its own 3D field without importing Surface or Hell runtime", async () => {
 const runtime=await createSeikkaWorldRuntime("sky",{terrainHeight:flat});const built=runtime.build();
 assert.equal(built.schema,"astral.seikka.sky-region.v1");assert.ok(built.field.startWorld);assert.equal(runtime.getState().energyPlantOnline,false);runtime.dispose();
});
test("Hell runtime owns its field and volcano assets without building other worlds", async () => {
 const runtime=await createSeikkaWorldRuntime("hell",{terrainHeight:flat,volcano:{x:8.45,z:1.45,baseRadius:1.65,height:2.25,craterRadius:.52,craterDepth:.36},lavaPath:[{x:8.35,z:1.45},{x:7.95,z:1.85}],eruption:{seed:20261210}});
 const built=runtime.build();assert.equal(built.schema,"astral.seikka.hell-region.v1");assert.equal(built.volcano.blocker.type,"volcano");assert.equal(built.eruption.seed,20261210);runtime.dispose();
});
test("runtime state adapters reject state belonging to another world", async () => {
 const runtime=await createSeikkaWorldRuntime("sky",{terrainHeight:flat});
 assert.throws(()=>runtime.setState(surfaceWorld.createInitialState()),/seikka-sky-state-invalid/);
 runtime.setState(skyWorld.createInitialState());assert.equal(runtime.getState().islandGrowthLevel,0);runtime.dispose();
 const hell=await createSeikkaWorldRuntime("hell",{terrainHeight:flat});assert.throws(()=>hell.setState(skyWorld.createInitialState()),/seikka-hell-state-invalid/);hell.dispose();
 assert.equal(hellWorld.createInitialState().coreRecovered,false);
});
test("world runtime loader rejects unknown IDs", async () => { await assert.rejects(()=>createSeikkaWorldRuntime("moon"),/seikka-world-unknown/); });
