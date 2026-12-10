import test from "node:test"; import assert from "node:assert/strict";
import { skyWorld, installSkyEnergyCore, growSkyIsland, addSkyStructure } from "./seikka-world-sky01.mjs";
test("Taivas: growth is locked until the energy core is installed",()=>{let s=skyWorld.createInitialState();assert.throws(()=>growSkyIsland(s),/seikka-sky-energy-locked/);s=installSkyEnergyCore(s);s=growSkyIsland(s);assert.equal(s.islandGrowthLevel,1);assert.equal(skyWorld.validateState(s),true);});
test("Taivas: structures belong to the Sky module and cannot be duplicated",()=>{let s=addSkyStructure(skyWorld.createInitialState(),"harbor");assert.throws(()=>addSkyStructure(s,"harbor"),/seikka-sky-structure-exists/);});
