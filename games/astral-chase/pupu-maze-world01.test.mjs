import test from "node:test";
import assert from "node:assert/strict";
import {createMazeField,cellToWorld,worldToCell,isWalkable,buildMazeWallBoxes,findMazePath,createMazeSnapshot,buildMazeMapModel,resolveMazeWaypoint} from "./pupu-maze-world01.mjs";

const field=createMazeField();

test("maze field has a stable shared XYZ identity and dimensions",()=>{
 assert.equal(field.schema,"astral.pupu.maze-world.v1");
 assert.equal(field.rows,11);assert.equal(field.cols,11);
 assert.equal(field.grid.length,11);assert.ok(field.grid.every(row=>row.length===11));
});
test("cell-to-world and world-to-cell preserve the same XYZ cell",()=>{
 for(let row=1;row<10;row++)for(let col=1;col<10;col++){
  const p=cellToWorld(field,{row,col},.25);
  assert.deepEqual(worldToCell(field,p),{row,col});
  assert.equal(p.y,.25);
 }
});
test("wall boxes are generated from the same cells that the map marks as walls",()=>{
 const boxes=buildMazeWallBoxes(field);
 assert.equal(boxes.length,field.grid.flat().filter(v=>v===1).length);
 for(const box of boxes){const cell=worldToCell(field,box);assert.equal(field.grid[cell.row][cell.col],1);assert.equal(box.height,field.wallHeight);}
});
test("start, goal and all carrots are reachable through open cells",()=>{
 assert.ok(isWalkable(field,field.start));assert.ok(isWalkable(field,field.goal));
 for(const carrot of field.carrots)assert.ok(findMazePath(field,field.start,carrot).length>0);
 assert.ok(findMazePath(field,field.start,field.goal).length>0);
});
test("path finder never returns a wall cell",()=>{
 const path=findMazePath(field,field.start,field.goal);
 assert.ok(path.length>0);assert.deepEqual(path[0],field.start);assert.deepEqual(path.at(-1),field.goal);
 assert.ok(path.every(cell=>isWalkable(field,cell)));
});
test("snapshot projects the same player XYZ and collectible state",()=>{
 const p=cellToWorld(field,{row:3,col:3});
 const snapshot=createMazeSnapshot(field,{player:{...p,yaw:1.2},collectedCarrotIds:["carrot-a"]});
 const map=buildMazeMapModel(field,snapshot);
 assert.deepEqual(map.playerCell,{row:3,col:3});assert.equal(map.player.yaw,1.2);
 assert.equal(map.carrots.length,2);assert.equal(map.fieldId,field.id);
});
test("waypoint returns a route but never teleports or mutates player coordinates",()=>{
 const player=cellToWorld(field,field.start),before={...player};
 const waypoint=resolveMazeWaypoint(field,player,field.goal);
 assert.ok(waypoint);assert.equal(waypoint.fieldId,field.id);
 assert.deepEqual(player,before);assert.ok(waypoint.cells.every(cell=>isWalkable(field,cell)));
});
test("wall and out-of-bounds cells cannot become waypoints",()=>{
 const player=cellToWorld(field,field.start);
 assert.equal(resolveMazeWaypoint(field,player,{row:0,col:0}),null);
 assert.equal(resolveMazeWaypoint(field,player,{row:99,col:99}),null);
});
