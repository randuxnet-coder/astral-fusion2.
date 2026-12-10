import test from "node:test";
import assert from "node:assert/strict";
import {createSeikkaField,worldToFieldCell,fieldCellToWorld,isFieldCellWalkable,findSeikkaPath,resolveSeikkaWaypoint} from "./seikka-field-core01.mjs";
const bounds={minX:0,maxX:4,minZ:0,maxZ:4};
const walls=new Set(["1:1","1:2","1:3"]);
const field=createSeikkaField({bounds,cellSize:1,terrainHeight:(x,z)=>x*.1+z*.05,
  isWalkable:(x,z)=>!walls.has(Math.round(z)+":"+Math.round(x))});
test("projection samples the supplied XYZ geometry and keeps one field identity",()=>{
 assert.equal(field.schema,"astral.seikka.field-projection.v1");
 assert.equal(field.rows,5);assert.equal(field.cols,5);
 assert.equal(field.cells[2][3].y,.4);
 assert.deepEqual(worldToFieldCell(field,{x:3,z:2}),{row:2,col:3});
 assert.deepEqual(fieldCellToWorld(field,{row:2,col:3}),{x:3,y:.4,z:2});
});
test("unwalkable geometry cells cannot be traversed",()=>{
 assert.equal(isFieldCellWalkable(field,{row:1,col:2}),false);
 assert.equal(isFieldCellWalkable(field,{row:0,col:2}),true);
});
test("route finder returns only walkable cells and reaches a reachable target",()=>{
 const path=findSeikkaPath(field,{x:0,z:0},{x:4,z:4});
 assert.ok(path.length>0);
 assert.deepEqual(path[0],{x:0,y:0,z:0});
 assert.equal(path.at(-1).x,4);assert.equal(path.at(-1).z,4);assert.ok(Math.abs(path.at(-1).y-.6)<1e-9);
 for(const p of path)assert.equal(isFieldCellWalkable(field,worldToFieldCell(field,p)),true);
});
test("blocked or out-of-bounds targets have no route",()=>{
 assert.deepEqual(findSeikkaPath(field,{x:0,z:0},{x:2,z:1}),[]);
 assert.deepEqual(findSeikkaPath(field,{x:0,z:0},{x:8,z:8}),[]);assert.equal(worldToFieldCell(field,{x:4.1,z:4}),null);
});
test("waypoint planning never mutates the live player position",()=>{
 const player={x:0,y:0,z:0},before={...player};
 const result=resolveSeikkaWaypoint(field,player,{x:4,z:4});
 assert.ok(result);assert.deepEqual(player,before);
 assert.equal(result.fieldId,"astral.seikka.field-projection.v1");
 assert.deepEqual(result.target,result.path.at(-1));
});
test("disconnected target returns no path",()=>{
 const sealed=createSeikkaField({bounds,cellSize:1,terrainHeight:()=>0,
   isWalkable:(x,z)=>!(Math.round(x)===2)});
 assert.deepEqual(findSeikkaPath(sealed,{x:0,z:2},{x:4,z:2}),[]);
});
