import test from "node:test";
import assert from "node:assert/strict";
import {createSeikkaGridField,findSeikkaGridRoute,seikkaGridCellToWorld,seikkaPixelToWorld,seikkaWorldToPixel} from "./seikka-art-field01.mjs";
import {createSeikkaTerrainNavigation} from "./seikka-terrain-navigation01.mjs";

const flat=()=>0;
for(const scene of ["heaven","hell"]){
 test(scene+" traces a connected walkable route from the map entrance to its central goal",()=>{
  const field=createSeikkaGridField({scene,terrainHeight:flat});
  const start=seikkaGridCellToWorld(field,field.start),exit=field.exit;
  assert.ok(field.rows>60&&field.cols>80);
  assert.equal(field.terrainField.cellSize,.25);
  assert.ok(field.terrainField.cells[field.start.row][field.start.col].walkable);
  assert.ok(field.terrainField.cells[field.exitCell.row][field.exitCell.col].walkable);
  const route=findSeikkaGridRoute(field,start,exit);
  assert.ok(route&&route.path.length>10);
  assert.deepEqual(route.path[0],start);
  assert.deepEqual({x:route.path.at(-1).x,y:route.path.at(-1).y,z:route.path.at(-1).z},{x:exit.x,y:exit.y,z:exit.z});
  assert.ok(field.floorMesh.vertices.length>0&&field.floorMesh.indices.length>0);
  assert.ok(field.wallMesh.vertices.length>0&&field.wallMesh.indices.length>0);
  assert.ok(field.blockers.length>100);
  assert.equal(field.containsWalkable(...Object.values(seikkaPixelToWorld([30,30]))),false);
  const navigation=createSeikkaTerrainNavigation({terrainHeight:flat,bounds:field.bounds,cellSize:field.cellSize,maxSlope:1.05,blockers:field.blockers,surfaceWalkable:field.containsWalkable});
  for(let i=1;i<route.path.length;i++)assert.equal(navigation.canMove(route.path[i-1],route.path[i]),true,scene+" route segment "+i+" must be collision-safe");
 });
}
test("map-pixel and XYZ conversion round-trips the traced source coordinates",()=>{
 const pixel=[320,160],world=seikkaPixelToWorld(pixel),roundTrip=seikkaWorldToPixel(world);
 assert.ok(Math.abs(roundTrip[0]-pixel[0])<1e-9);
 assert.ok(Math.abs(roundTrip[1]-pixel[1])<1e-9);
});
test("water zones cut holes from the authored walkability surface",()=>{
 const point=seikkaPixelToWorld([150,230]);
 const field=createSeikkaGridField({scene:"heaven",terrainHeight:flat,waterZones:[{type:"ellipse",x:point.x,z:point.z,radiusX:1,radiusZ:1}]});
 assert.equal(field.containsWalkable(point.x,point.z),false);
});
