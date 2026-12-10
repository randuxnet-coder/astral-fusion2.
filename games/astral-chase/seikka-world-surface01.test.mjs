import test from "node:test"; import assert from "node:assert/strict";
import { surfaceWorld, discoverSurfacePlace, advanceSurfaceSettlement } from "./seikka-world-surface01.mjs";
test("Maanpinta: its own initial state and place discovery",()=>{let s=surfaceWorld.createInitialState();s=discoverSurfacePlace(s,"village");s=advanceSurfaceSettlement(s);assert.equal(s.settlementLevel,1);assert.deepEqual(s.discoveredPlaces,["village"]);assert.equal(surfaceWorld.validateState(s),true);});
test("Maanpinta: duplicate discoveries do not mutate state",()=>{let s=surfaceWorld.createInitialState();s=discoverSurfacePlace(s,"forest");assert.equal(discoverSurfacePlace(s,"forest"),s);});
