import test from "node:test";
import assert from "node:assert/strict";
import {createSeikkaGridField,findSeikkaGridRoute,seikkaGridCellToWorld} from "./seikka-grid-field01.mjs";
for(const scene of ["heaven","hell"]){
 test(scene+" converts the authored 2D map into real XYZ wall geometry",()=>{
  const field=createSeikkaGridField({scene,terrainHeight:()=>.25});
  assert.equal(field.rows,13);assert.equal(field.cols,20);
  assert.equal(field.terrainField.cellSize,field.cellSize);
  assert.equal(field.terrainField.rows,field.rows);assert.equal(field.terrainField.cols,field.cols);
  assert.ok(field.walls.length>0);assert.ok(field.wallMesh.vertices.length>0);
  assert.equal(field.wallMesh.vertices.length%6,0);
  assert.equal(field.wallMesh.indices.length,field.walls.length*36);
  assert.ok(field.exit);assert.equal(field.exit.type,"exit");
  const start=seikkaGridCellToWorld(field,field.start);
  assert.ok(start);assert.notEqual(field.grid[field.start.row][field.start.col],"#");
  assert.ok(Math.abs(start.x-(field.origin.x+field.start.col*field.cellSize))<1e-9);
  assert.ok(Math.abs(start.z-(field.origin.z+field.start.row*field.cellSize))<1e-9);
  for(const wall of field.walls)assert.ok(field.blockers.some(b=>wall.x>=b.minX&&wall.x<=b.maxX&&wall.z>=b.minZ&&wall.z<=b.maxZ));
 });
 test(scene+" route reaches its exit without entering a wall",()=>{
  const field=createSeikkaGridField({scene,terrainHeight:()=>0});
  const start=seikkaGridCellToWorld(field,field.start);
  const target={x:field.exit.x,z:field.exit.z};
  const route=findSeikkaGridRoute(field,start,target);
  assert.ok(route);assert.ok(route.path.length>0);
  for(const p of route.path){
   const col=Math.round((p.x-field.origin.x)/field.cellSize),row=Math.round((p.z-field.origin.z)/field.cellSize);
   assert.ok(field.grid[row][col]!== "#");
  }
  assert.ok(Math.abs(route.target.x-target.x)<1e-9);
  assert.ok(Math.abs(route.target.z-target.z)<1e-9);
 });
}
test("invalid map selection and terrain geometry are rejected",()=>{
 assert.throws(()=>createSeikkaGridField({scene:"surface"}),TypeError);
 assert.throws(()=>createSeikkaGridField({scene:"heaven",terrainHeight:()=>null}),/Terrain height/);
});

test("live water zones are excluded from the same maze route field",()=>{
 const base=createSeikkaGridField({scene:"heaven",terrainHeight:()=>0});
 const start=seikkaGridCellToWorld(base,base.start);
 const field=createSeikkaGridField({scene:"heaven",terrainHeight:()=>0,
  waterZones:[{type:"ellipse",x:start.x,z:start.z,radiusX:.3,radiusZ:.3}]});
 assert.equal(field.terrainField.cells[field.start.row][field.start.col].walkable,false);
 assert.equal(findSeikkaGridRoute(field,start,{x:field.exit.x,z:field.exit.z}),null);
});
