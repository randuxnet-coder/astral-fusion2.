import test from "node:test"; import assert from "node:assert/strict";
import { loadSeikkaWorldModule, listSeikkaWorldModules } from "./seikka-world-loader01.mjs";
test("world loader lazily resolves one selected module",async()=>{assert.deepEqual(listSeikkaWorldModules(),["surface","sky","hell"]);for(const id of listSeikkaWorldModules())assert.equal((await loadSeikkaWorldModule(id)).id,id);await assert.rejects(()=>loadSeikkaWorldModule("moon"),/seikka-world-unknown/);});
