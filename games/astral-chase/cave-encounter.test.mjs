import test from "node:test";
import assert from "node:assert/strict";
import { snakeEncounterState, chooseRabbitEscape, snakeDefenseIntent } from "./cave-encounter.mjs";

test("snake remains calm outside the cave and at safe distance", () => {
  assert.equal(snakeEncounterState({inCave:false,rabbit:{x:0,z:0},snake:{x:0,z:0}}),"calm");
  assert.equal(snakeEncounterState({inCave:true,rabbit:{x:0,z:0},snake:{x:3,z:0}}),"calm");
});
test("snake warns first and defends only at close range", () => {
  assert.equal(snakeEncounterState({inCave:true,rabbit:{x:0,z:0},snake:{x:1.3,z:0}}),"warn");
  assert.equal(snakeEncounterState({inCave:true,rabbit:{x:0,z:0},snake:{x:.7,z:0}}),"defend");
});
test("rabbit never receives a route without a verified cave exit", () => {
  const result=chooseRabbitEscape({rabbit:{x:0,z:0},snake:{x:.2,z:0},exitRoutes:0,candidates:[{x:2,z:0,open:true,exitReachable:true}]});
  assert.equal(result.action,"hold");
  assert.equal(result.reason,"no-verified-exit");
});
test("rabbit escape rejects closed, unreachable, and snake-adjacent routes", () => {
  const result=chooseRabbitEscape({rabbit:{x:0,z:0},snake:{x:0,z:0},exitRoutes:1,candidates:[
    {x:.5,z:0,open:true,exitReachable:true},
    {x:2,z:0,open:false,exitReachable:true},
    {x:3,z:0,open:true,exitReachable:false},
    {x:-2,z:0,open:true,exitReachable:true,exitClearance:4}
  ]});
  assert.equal(result.action,"evade");
  assert.deepEqual(result.target,{x:-2,z:0});
});
test("snake yields instead of blocking the only exit", () => {
  const result=snakeDefenseIntent({state:"defend",snake:{x:0,z:0},rabbit:{x:1,z:0},exitRoutes:1,retreatTarget:{x:2,z:0}});
  assert.equal(result.action,"yield");
  assert.deepEqual(result.target,{x:2,z:0});
});
test("snake can use a non-blocking warning feint when multiple exits remain", () => {
  const result=snakeDefenseIntent({state:"defend",snake:{x:0,z:0},rabbit:{x:1,z:0},exitRoutes:2});
  assert.equal(result.action,"warning-feint");
});
