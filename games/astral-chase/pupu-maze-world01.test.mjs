import test from "node:test";
import assert from "node:assert/strict";
import {createMazeField,buildPupuLiveField,cellToWorld,worldToCell,isWalkable,buildMazeWallBoxes,findMazePath,createMazeSnapshot,buildMazeMapModel,resolveMazeWaypoint} from "./pupu-maze-world01.mjs";
import {clampPanelSize,clampPanelPosition,panelCornerPosition,MAZE_PANEL_MIN_WIDTH,MAZE_PANEL_MIN_HEIGHT} from "./pupu-maze-companion01.mjs";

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

// PUPU-2VIEW askel 1: live-kenttä oikeasta peligeometriasta.
const REAL_CARROTS=[{id:"carrot-a",x:-1.7,z:2.1},{id:"carrot-b",x:1.8,z:4.1},{id:"carrot-c",x:-.2,z:6.2}];
const REAL_BURROWS=[{id:"burrow-west",x:-4.4,z:4.2},{id:"burrow-east",x:4.5,z:-3.8}];
const liveField=buildPupuLiveField({terrainHeight:(x,z)=>Math.sin(x)*.2+Math.cos(z)*.2,carrots:REAL_CARROTS,burrows:REAL_BURROWS,cave:{x:.05,z:.18,rx:2.34,rz:1.94}});

test("live field covers the real ±10 m world with real carrot cells and no invented goal",()=>{
  assert.equal(liveField.id,"pupu-live-world01");
  assert.equal(liveField.schema,"astral.pupu.maze-world.v1");
  assert.equal(liveField.rows,21);assert.equal(liveField.cols,21);
  assert.equal(liveField.goal,null);
  assert.equal(liveField.carrots.length,3);
  for(const carrot of REAL_CARROTS){
    const cell=worldToCell(liveField,carrot);
    assert.ok(cell, "real carrot must map to a live cell");
    assert.ok(liveField.carrots.some(c=>c.id===carrot.id&&c.row===cell.row&&c.col===cell.col));
    assert.ok(isWalkable(liveField,cell));
  }
  assert.ok(isWalkable(liveField,liveField.start));
});
test("live field invents no walls: the open terrain has zero wall boxes",()=>{
  assert.ok(liveField.grid.flat().every(v=>v===0));
  assert.equal(buildMazeWallBoxes(liveField).length,0);
});
test("live field obstacles are the real burrow mouths, the cave footprint and the world edge — not walls",()=>{
  const kinds=liveField.obstacles.map(o=>o.kind).sort();
  assert.deepEqual(kinds,["bounds","burrow","burrow","cave"]);
  const burrows=liveField.obstacles.filter(o=>o.kind==="burrow");
  for(const b of burrows){
    const cell=worldToCell(liveField,b);
    assert.ok(isWalkable(liveField,cell), "a burrow mouth is an entrance, not a wall");
  }
  assert.equal(liveField.obstacles.find(o=>o.kind==="bounds").half,10);
  assert.equal(typeof liveField.sampleHeight,"function");
});
test("live snapshot projects real player XYZ and real carrots, with a null goal",()=>{
  const snapshot=createMazeSnapshot(liveField,{player:{x:-1.7,y:0,z:2.1,yaw:.5},carrots:REAL_CARROTS.map(c=>({...c})),collectedCarrotIds:["carrot-a"]});
  assert.equal(snapshot.fieldId,liveField.id);
  assert.equal(snapshot.goal,null);
  assert.equal(snapshot.player.x,-1.7);assert.equal(snapshot.player.z,2.1);assert.equal(snapshot.player.yaw,.5);
  assert.deepEqual(snapshot.player.cell,worldToCell(liveField,{x:-1.7,z:2.1}));
  const map=buildMazeMapModel(liveField,snapshot);
  assert.equal(map.goal,null);
  assert.equal(map.carrots.length,2);
  assert.equal(map.obstacles.length,4);
});
test("live waypoint returns a route but never teleports or mutates player coordinates",()=>{
  const player={x:0,y:0,z:0},before={...player};
  const target=worldToCell(liveField,{x:-1.7,z:2.1});
  const waypoint=resolveMazeWaypoint(liveField,player,target);
  assert.ok(waypoint);assert.equal(waypoint.fieldId,liveField.id);
  assert.deepEqual(player,before);
  assert.ok(waypoint.cells.every(cell=>isWalkable(liveField,cell)));
  assert.deepEqual(waypoint.cells.at(-1),target);
});

// PUPU-2VIEW — molemmat ikkunat säädettävissä: karttaikkunan sijainti/koko/kulma.
test("map panel size clamps to min 126x140 and to the host minus 16 px",()=>{
  assert.equal(MAZE_PANEL_MIN_WIDTH,126);
  assert.equal(MAZE_PANEL_MIN_HEIGHT,140);
  assert.deepEqual(clampPanelSize(50,50,800,600),{width:126,height:140});
  assert.deepEqual(clampPanelSize(1000,1000,800,600),{width:784,height:584});
  assert.deepEqual(clampPanelSize(200,300,800,600),{width:200,height:300});
  // Pieni isäntä (puhelin): minimi voittaa, ikkuna ei voi kutistua alle minimin.
  assert.deepEqual(clampPanelSize(200,300,100,100),{width:126,height:140});
});
test("map panel position always stays inside the host with an 8 px edge",()=>{
  assert.deepEqual(clampPanelPosition(-50,-50,200,200,800,600),{left:8,top:8});
  assert.deepEqual(clampPanelPosition(700,500,200,200,800,600),{left:592,top:392});
  assert.deepEqual(clampPanelPosition(100,100,200,200,800,600),{left:100,top:100});
  // Ikkuna isäntää suurempi: jää kiinni 8 px reunaan.
  assert.deepEqual(clampPanelPosition(0,0,900,700,800,600),{left:8,top:8});
});
test("map panel corner placement cycles through all four corners",()=>{
  const w=800,h=600,pw=200,ph=200;
  assert.deepEqual(panelCornerPosition(0,w,h,pw,ph),{left:592,top:140});
  assert.deepEqual(panelCornerPosition(1,w,h,pw,ph),{left:8,top:140});
  assert.deepEqual(panelCornerPosition(2,w,h,pw,ph),{left:8,top:392});
  assert.deepEqual(panelCornerPosition(3,w,h,pw,ph),{left:592,top:392});
  // Kulmanumerointi kiertää: 4 == 0, -1 == 3.
  assert.deepEqual(panelCornerPosition(4,w,h,pw,ph),panelCornerPosition(0,w,h,pw,ph));
  assert.deepEqual(panelCornerPosition(-1,w,h,pw,ph),panelCornerPosition(3,w,h,pw,ph));
  // Yläkulmat eivät nouse otsikko-/kameranappien päälle (top 140 px).
  assert.ok(panelCornerPosition(0,w,h,pw,ph).top>=140);
  assert.ok(panelCornerPosition(1,w,h,pw,ph).top>=140);
});
