// ASTRAL – SEIKKA grid-to-XYZ field bridge 01
// Converts the existing authored Heaven/Hell tile maps into one 3D wall
// geometry and a matching walkability field. It does not create a second map.
import {MAPS} from "../../observatorio/pupu-engine.mjs";
import {createSeikkaField,resolveSeikkaWaypoint} from "./seikka-field-core01.mjs";
const finite=Number.isFinite,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distanceToSegment=(px,pz,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz||1,t=clamp(((px-a.x)*dx+(pz-a.z)*dz)/l2,0,1);return Math.hypot(px-(a.x+t*dx),pz-(a.z+t*dz));};
const STARTS=Object.freeze({heaven:{col:1,row:1},hell:{col:18,row:11}});
function addFace(vertices,indices,points,normal){
 const base=vertices.length/6;
 for(const p of points)vertices.push(p[0],p[1],p[2],normal[0],normal[1],normal[2]);
 indices.push(base,base+1,base+2,base,base+2,base+3);
}
function wallGeometry(walls){
 const vertices=[],indices=[];
 for(const w of walls){
  const x=w.x,z=w.z,hx=w.width/2,hz=w.depth/2,y0=w.baseY,y1=y0+w.height;
  addFace(vertices,indices,[[x+hx,y0,z-hz],[x+hx,y0,z+hz],[x+hx,y1,z+hz],[x+hx,y1,z-hz]],[1,0,0]);
  addFace(vertices,indices,[[x-hx,y0,z+hz],[x-hx,y0,z-hz],[x-hx,y1,z-hz],[x-hx,y1,z+hz]],[-1,0,0]);
  addFace(vertices,indices,[[x-hx,y1,z-hz],[x+hx,y1,z-hz],[x+hx,y1,z+hz],[x-hx,y1,z+hz]],[0,1,0]);
  addFace(vertices,indices,[[x-hx,y0,z+hz],[x+hx,y0,z+hz],[x+hx,y0,z-hz],[x-hx,y0,z-hz]],[0,-1,0]);
  addFace(vertices,indices,[[x+hx,y0,z+hz],[x-hx,y0,z+hz],[x-hx,y1,z+hz],[x+hx,y1,z+hz]],[0,0,1]);
  addFace(vertices,indices,[[x-hx,y0,z-hz],[x+hx,y0,z-hz],[x+hx,y1,z-hz],[x-hx,y1,z-hz]],[0,0,-1]);
 }
 return Object.freeze({vertices:new Float32Array(vertices),indices:new Uint16Array(indices)});
}
export function createSeikkaGridField({scene,cellSize=1,wallHeight=1.8,wallInset=.02,terrainHeight=()=>0,waterZones=[]}={}){
 const rows=MAPS[scene];
 if(!["heaven","hell"].includes(scene)||!Array.isArray(rows))throw new TypeError("Seikka field scene must be heaven or hell");
 if(!finite(cellSize)||cellSize<=0||!finite(wallHeight)||wallHeight<=0||!finite(wallInset)||wallInset<0||wallInset>=cellSize/2)throw new TypeError("Invalid grid field dimensions");
 if(typeof terrainHeight!=="function")throw new TypeError("terrainHeight must be a function");
 const rowCount=rows.length,colCount=rows[0].length;
 if(rows.some(row=>row.length!==colCount))throw new Error("Authored map rows must have equal width");
 const origin=Object.freeze({x:-(colCount-1)*cellSize/2,z:-(rowCount-1)*cellSize/2});
 const toWorld=(col,row)=>({x:origin.x+col*cellSize,z:origin.z+row*cellSize});
 const cells=rows.map(row=>[...row]);
 const walls=[],blockers=[],markers=[];
 for(let row=0;row<rowCount;row++)for(let col=0;col<colCount;col++){
  const tile=cells[row][col],p=toWorld(col,row);
  if(tile==="#"){
   const cornerHeights=[terrainHeight(p.x-cellSize/2,p.z-cellSize/2),terrainHeight(p.x+cellSize/2,p.z-cellSize/2),terrainHeight(p.x-cellSize/2,p.z+cellSize/2),terrainHeight(p.x+cellSize/2,p.z+cellSize/2),terrainHeight(p.x,p.z)];
   if(!cornerHeights.every(finite))throw new Error("Terrain height is unavailable under a wall");
   const baseY=Math.min(...cornerHeights)-.08;
   const width=cellSize-wallInset*2;
   walls.push(Object.freeze({id:scene+"-wall-"+row+"-"+col,x:p.x,z:p.z,baseY,width,depth:width,height:wallHeight}));
   blockers.push(Object.freeze({type:"box",minX:p.x-cellSize/2+wallInset/2,maxX:p.x+cellSize/2-wallInset/2,minZ:p.z-cellSize/2+wallInset/2,maxZ:p.z+cellSize/2-wallInset/2}));
  }else if(tile!=="." ){
   markers.push(Object.freeze({id:scene+"-"+tile+"-"+row+"-"+col,type:tile==="c"?"carrot":tile==="R"?"exit":tile==="H"||tile==="U"||tile==="D"?"portal":"marker",tile,...p,row,col}));
  }
 }
 const start=Object.freeze({...STARTS[scene]}),exit=markers.find(m=>m.type==="exit")||null;
 const bounds=Object.freeze({minX:origin.x,maxX:origin.x+(colCount-1)*cellSize,minZ:origin.z,maxZ:origin.z+(rowCount-1)*cellSize});
 const terrainField=createSeikkaField({bounds,cellSize,terrainHeight,isWalkable:(x,z,y)=>{const col=Math.round((x-origin.x)/cellSize),row=Math.round((z-origin.z)/cellSize);if(row<0||row>=rowCount||col<0||col>=colCount||cells[row][col]==="#")return false;for(const zone of waterZones){if(zone.type==="ellipse"){const rx=Math.max(.001,zone.radiusX),rz=Math.max(.001,zone.radiusZ);if(((x-zone.x)/rx)**2+((z-zone.z)/rz)**2<=1)return false;}else if(zone.type==="capsule"&&distanceToSegment(x,z,zone.a,zone.b)<=zone.radius)return false;}const probe=cellSize*.25;for(const [sx,sz] of [[x+probe,z],[x-probe,z],[x,z+probe],[x,z-probe]]){const h=terrainHeight(sx,sz);if(!finite(h)||Math.abs(h-y)/probe>1.05)return false;}return true;}});
 const wallMesh=wallGeometry(walls);
 return Object.freeze({id:"astral.seikka."+scene+".field01",scene,rows:rowCount,cols:colCount,cellSize,wallHeight,origin,bounds,
  grid:Object.freeze(cells.map(row=>Object.freeze(row))),start,exit,markers:Object.freeze(markers),walls:Object.freeze(walls),
  blockers:Object.freeze(blockers),wallMesh,terrainField});
}
export function seikkaGridCellToWorld(field,cell){
 if(!field||!Number.isInteger(cell?.row)||!Number.isInteger(cell?.col)||cell.row<0||cell.row>=field.rows||cell.col<0||cell.col>=field.cols)return null;
 return {...field.terrainField.cells[cell.row][cell.col]};
}
export function findSeikkaGridRoute(field,from,to){
 if(!field||!from||!to)return null;
 return resolveSeikkaWaypoint(field.terrainField,from,to);
}
