import test from "node:test";
import assert from "node:assert/strict";
import {ROADSTER_START,stepRoadsterState,roadsterCanEnter} from "./TaikuriRoadster01.mjs";
test("roadster accelerates forward and remains bounded",()=>{
 let s={...ROADSTER_START,speed:0};for(let i=0;i<60;i++)s=stepRoadsterState(s,{x:0,y:1},1/60);
 assert.ok(s.speed>4&&s.speed<=11);assert.ok(s.z>ROADSTER_START.z);
});
test("roadster steering changes heading and collision prevents penetration",()=>{
 const s={...ROADSTER_START,speed:5};const turned=stepRoadsterState(s,{x:1,y:1},1/30);
 assert.notEqual(turned.yaw,s.yaw);
 const stopped=stepRoadsterState(s,{x:0,y:1},1/30,()=>true);
 assert.equal(stopped.x,s.x);assert.equal(stopped.z,s.z);assert.equal(stopped.speed,0);
});
test("entry is limited to a parked car within three metres",()=>{
 const car={x:0,z:0,speed:0};
 assert.equal(roadsterCanEnter(car,{mode:"walk",x:2.9,z:0}),true);
 assert.equal(roadsterCanEnter(car,{mode:"walk",x:3.1,z:0}),false);
 assert.equal(roadsterCanEnter({...car,speed:1},{mode:"walk",x:0,z:0}),false);
 assert.equal(roadsterCanEnter(car,{mode:"drive",x:0,z:0}),false);
});

test("roadster exposes separate low root anchors for the driver and passenger", async () => {
 const { ROADSTER_SEATS } = await import("./TaikuriRoadster01.mjs");
 assert.equal(ROADSTER_SEATS.driver.y, 0.06);
 assert.equal(ROADSTER_SEATS.passenger.y, 0.06);
 assert.ok(ROADSTER_SEATS.driver.x < 0);
 assert.ok(ROADSTER_SEATS.passenger.x > 0);
 assert.ok(ROADSTER_SEATS.steeringWheel.y > 1);
 assert.ok(ROADSTER_SEATS.steeringWheel.z > 0.4);
});

test("roadster preserves its lift-carrier height while driving",()=>{
 const carried={...ROADSTER_START,y:12.5,speed:0};
 const next=stepRoadsterState(carried,{x:0,y:1},1/30);
 assert.equal(next.y,12.5);
});
