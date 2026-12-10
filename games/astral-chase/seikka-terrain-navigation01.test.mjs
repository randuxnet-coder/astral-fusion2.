import test from "node:test";
import assert from "node:assert/strict";
import {createSeikkaTerrainNavigation,createSeikkaWaterZones} from "./seikka-terrain-navigation01.mjs";
const flat=()=>0;
test("terrain navigation uses the supplied XYZ height surface",()=>{
 const nav=createSeikkaTerrainNavigation({terrainHeight:flat,bounds:{minX:-2,maxX:2,minZ:-2,maxZ:2},cellSize:.5});
 assert.equal(nav.canOccupy({x:0,z:0}),true);
 assert.equal(nav.canOccupy({x:3,z:0}),false);
 assert.equal(nav.canMove({x:-1,z:0},{x:1,z:0}),true);
});
test("water zones block occupation and route planning",()=>{
 const nav=createSeikkaTerrainNavigation({terrainHeight:flat,bounds:{minX:-2,maxX:2,minZ:-2,maxZ:2},cellSize:.25,
  waterZones:[{type:"ellipse",x:0,z:0,radiusX:.6,radiusZ:1.5}]});
 assert.equal(nav.canOccupy({x:0,z:0}),false);
 assert.equal(nav.canMove({x:-1,z:0},{x:1,z:0}),false);
 const route=nav.plan({x:-1,z:0},{x:1,z:0});
 assert.ok(route);
 assert.ok(route.path.every(p=>!nav.blocked(p.x,p.z)));
});
test("steep slopes are rejected using live height samples",()=>{
 const nav=createSeikkaTerrainNavigation({terrainHeight:(x)=>x*2,bounds:{minX:-2,maxX:2,minZ:-2,maxZ:2},cellSize:.5,maxSlope:.9});
 assert.equal(nav.canOccupy({x:0,z:0}),false);
});
test("capsule and box blockers stop movement",()=>{
 const nav=createSeikkaTerrainNavigation({terrainHeight:flat,bounds:{minX:-2,maxX:2,minZ:-2,maxZ:2},cellSize:.25,
  blockers:[{type:"box",minX:-.2,maxX:.2,minZ:-1,maxZ:1}]});
 assert.equal(nav.canOccupy({x:0,z:0}),false);
 assert.equal(nav.canMove({x:-1,z:0},{x:1,z:0}),false);
});
test("D14 terrain water geometry converts to game-world scale",()=>{
 const zones=createSeikkaWaterZones({lake:[1,2],lakeSize:[.5,.75],riverShift:0});
 assert.equal(zones[0].x,2);assert.equal(zones[0].z,4);
 assert.equal(zones[0].radiusX,1);assert.equal(zones[0].radiusZ,1.5);
 assert.equal(zones.length,33);
});

test("authored corridor boundaries restrict both occupancy and swept movement",()=>{
 const nav=createSeikkaTerrainNavigation({terrainHeight:()=>0,bounds:{minX:0,maxX:2,minZ:0,maxZ:2},cellSize:.25,surfaceWalkable:(x,z)=>x<=.5});
 assert.equal(nav.canOccupy({x:.25,z:.25}),true);
 assert.equal(nav.canOccupy({x:1,z:.25}),false);
 assert.equal(nav.canMove({x:.25,z:.25},{x:.75,z:.25}),false);
});
