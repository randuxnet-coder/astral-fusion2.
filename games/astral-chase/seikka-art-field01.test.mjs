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
  assert.ok(field.blockers.length>8);
  assert.ok(field.wallBlockers.length>100);
  assert.ok(field.landmarkMeshes.length>=2);
  for(const part of field.landmarkMeshes)assert.ok(part.vertices.length>0&&part.indices.length>0);
  assert.equal(field.containsWalkable(...Object.values(seikkaPixelToWorld([30,30]))),false);
  const navigation=createSeikkaTerrainNavigation({terrainHeight:flat,bounds:field.bounds,cellSize:field.cellSize,maxSlope:1.05,blockers:field.blockers,surfaceWalkable:field.containsWalkable});
  for(let i=1;i<route.path.length;i++){const from=route.path[i-1],to=route.path[i],mid={x:(from.x+to.x)/2,z:(from.z+to.z)/2};assert.equal(navigation.canMove(from,to),true,scene+" route segment "+i+" "+JSON.stringify(from)+" -> "+JSON.stringify(to)+" occupy="+navigation.canOccupy(from)+"/"+navigation.canOccupy(to)+" midpointBlocked="+navigation.blocked(mid.x,mid.z));}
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

test("art-traced field carries environment meshes into its shared field model",()=>{
 const field=createSeikkaGridField({scene:"heaven",terrainHeight:flat,
  waterZones:[{type:"ellipse",x:30,z:30,radiusX:1.2,radiusZ:.8}],
  lavaZones:[{type:"capsule",a:{x:33,z:30},b:{x:35,z:32},radius:.4}],
  islands:[{x:38,z:30,radiusX:1.4,radiusZ:1.1,rise:.7}],
  stairs:[{from:{x:41,z:30},to:{x:43,z:30},width:1,rise:.12}]
 });
 const env=field.environmentMeshes;
 assert.equal(env.water.length,1);assert.equal(env.lava.length,1);
 assert.ok(env.water[0].mesh.vertices.length>0);
 assert.ok(env.lava[0].mesh.vertices.length>0);
 assert.ok(env.islands[0].mesh.vertices.length>0);
 assert.equal(env.islandBlockers.length,1);
 assert.ok(env.stairs[0].mesh.vertices.length>0);
 assert.ok(field.blockers.some(x=>x.type==="ellipse"));
 assert.ok(field.blockers.some(x=>x.type==="capsule"));
 assert.ok(field.blockers.some(x=>x.type==="box"));
});
test("water and lava are both excluded from walkable field cells",()=>{
 const water=seikkaPixelToWorld([150,230]),lava=seikkaPixelToWorld([210,230]);
 const field=createSeikkaGridField({scene:"heaven",terrainHeight:flat,
  waterZones:[{type:"ellipse",x:water.x,z:water.z,radiusX:.8,radiusZ:.8}],
  lavaZones:[{type:"ellipse",x:lava.x,z:lava.z,radiusX:.8,radiusZ:.8}]
 });
 assert.equal(field.containsWalkable(water.x,water.z),false);
 assert.equal(field.containsWalkable(lava.x,lava.z),false);
});
