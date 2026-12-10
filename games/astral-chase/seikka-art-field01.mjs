// ASTRAL – SEIKKA art-traced field geometry 01
// First navigable 3D pass traced from the user's Taivas/Helvetti reference map.
// The source image is a design reference; this module builds actual XYZ floors,
// raised corridor walls, blockers and a matching walkability projection.
import {createSeikkaField,fieldCellToWorld,worldToFieldCell,isFieldCellWalkable,resolveSeikkaWaypoint} from "./seikka-field-core01.mjs";
import {createSeikkaEnvironmentMeshes} from "./seikka-environment-mesh01.mjs";

const SCALE=0.035, MAP={width:640,height:480}, CELL=0.25, WALL_HEIGHT=1.55, WALL_THICKNESS=0.18;
const point=(x,y)=>({x:(x-320)*SCALE,z:(y-240)*SCALE});
const pxPoint=p=>({x:p[0],y:p[1]});
const configs={
 heaven:{
  start:[90,230],exit:[320,160],palette:{floor:[0.78,0.86,0.91],wall:[0.78,0.88,0.96],stone:[0.80,0.88,0.94],accent:[1.0,0.72,0.24]},
  paths:[
   [[320,42],[320,68]],
   [[250,92],[225,105],[205,125],[205,155],[185,170],[150,170],[120,170],[82,170],[82,205],[105,225],[150,230],[200,230],[230,230],[245,215],[245,185],[245,160]],
   [[390,160],[425,160],[455,160],[475,180],[490,205],[520,220],[550,230]],
   [[480,120],[480,85],[500,60],[550,60],[580,80],[580,120],[570,150]],
   [[320,240],[320,265],[345,285],[375,300],[405,305]],
   [[100,360],[100,400],[125,430],[170,445],[220,445],[255,430],[285,410]],
   [[445,350],[475,350],[510,350],[520,385],[520,425],[545,450],[585,450]],
   [[405,395],[405,425],[385,450],[350,450],[320,430]],
   [[550,330],[555,370],[555,410],[580,430]],
   [[210,100],[170,100],[130,100],[100,115],[80,135]],
   [[240,300],[270,320],[300,325],[330,320]],
   [[90,230],[150,230],[200,230],[230,230],[245,215],[245,185],[245,160]],
   [[320,240],[320,220],[320,190],[320,175]]
  ],
  rings:[
   {center:[320,160],radius:78,halfWidth:17,openings:[-Math.PI/2,0,Math.PI/2,Math.PI,-2.37]},
   {center:[100,310],radius:48,halfWidth:14,openings:[-Math.PI/2,Math.PI/2,0]},
   {center:[560,280],radius:48,halfWidth:13,openings:[-Math.PI/2,Math.PI,Math.PI/2,-1.78,1.78]},
   {center:[400,350],radius:45,halfWidth:13,openings:[-Math.PI/2,Math.PI,0,Math.PI/2,-2.4,-1.95]},
   {center:[245,390],radius:28,halfWidth:10,openings:[-Math.PI/2,Math.PI/2,Math.PI,.3]}
  ],
  plazas:[{center:[320,160],radius:58},{center:[100,310],radius:19},{center:[560,280],radius:20},{center:[400,350],radius:18}]
 },
 hell:{
  start:[80,245],exit:[320,170],palette:{floor:[0.29,0.24,0.21],wall:[0.20,0.15,0.13],stone:[0.25,0.19,0.16],accent:[0.95,0.25,0.06]},
  paths:[
   [[320,40],[320,65],[320,85]],
   [[240,105],[205,85],[165,85],[125,100],[85,125],[80,165],[115,175],[155,175],[195,175],[220,185]],
   [[400,115],[445,100],[490,100],[540,100],[585,120],[585,165],[545,175],[500,175],[430,180]],
   [[80,245],[80,280],[90,315],[100,340]],
   [[100,400],[130,425],[175,430],[220,430],[260,430],[285,405],[265,375],[240,350]],
   [[320,250],[350,280],[380,300],[420,315],[445,345],[425,370],[385,380],[345,370],[320,345]],
   [[300,430],[350,450],[420,450],[500,450],[520,420]],
   [[520,300],[520,350],[520,400],[550,430]],
   [[570,230],[600,200],[600,160]],
   [[160,250],[200,250],[220,230],[250,200],[250,170]],
   [[80,245],[140,245],[200,245],[220,230],[220,200],[250,180],[250,160]],
   [[320,250],[320,220],[320,200],[320,190]]
  ],
  rings:[
   {center:[320,170],radius:82,halfWidth:18,openings:[-Math.PI/2,0,Math.PI/2,Math.PI,-2.46,-.6]},
   {center:[100,350],radius:50,halfWidth:15,openings:[-Math.PI/2,Math.PI/2,0]},
   {center:[570,280],radius:50,halfWidth:14,openings:[-Math.PI/2,Math.PI,Math.PI/2,2.75]},
   {center:[380,345],radius:42,halfWidth:13,openings:[-Math.PI/2,Math.PI,0,Math.PI/2,-2.13,-.64]}
  ],
  plazas:[{center:[320,170],radius:54},{center:[100,350],radius:18},{center:[570,280],radius:20},{center:[380,345],radius:18}]
 }
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function distanceToSegment(p,a,b){
 const dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz||1;
 const t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/l2,0,1);
 return Math.hypot(p.x-(a.x+t*dx),p.z-(a.z+t*dz));
}
function distanceToSegmentPx(p,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy||1;
 const t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l2,0,1);
 return Math.hypot(p[0]-(a[0]+t*dx),p[1]-(a[1]+t*dy));
}
function containsPixel(config,x,y,safe=true){
 const p=[x,y],corridorRadius=safe?13:19,ringMargin=safe?6:0,plazaMargin=safe?8:0;
 if(config.paths.some(path=>path.slice(1).some((b,i)=>distanceToSegmentPx(p,path[i],b)<=corridorRadius)))return true;
 if(config.rings.some(r=>Math.abs(Math.hypot(x-r.center[0],y-r.center[1])-r.radius)<=Math.max(4,r.halfWidth-ringMargin)))return true;
 return config.plazas.some(q=>Math.hypot(x-q.center[0],y-q.center[1])<=Math.max(8,q.radius-plazaMargin));
}
function blockedByWater(x,z,zones){
 for(const zone of zones||[]){
  if(zone.type==="ellipse"&&((x-zone.x)/Math.max(.001,zone.radiusX))**2+((z-zone.z)/Math.max(.001,zone.radiusZ))**2<=1)return true;
  if(zone.type==="capsule"&&distanceToSegment({x,z},zone.a,zone.b)<=zone.radius)return true;
 }
 return false;
}
function addFace(v,idx,points,normal){
 const base=v.length/6;
 for(const p of points)v.push(p[0],p[1],p[2],normal[0],normal[1],normal[2]);
 idx.push(base,base+1,base+2,base,base+2,base+3);
}
function addWallBox(v,idx,a,b,baseY,thickness,height){
 const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
 if(len<0.015)return;
 const tx=dx/len,tz=dz/len,nx=-tz,nz=tx,mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
 const l=len/2+thickness*.18,d=thickness/2,y0=baseY,y1=baseY+height;
 const corner=(along,side,y)=>[mx+tx*along+nx*side,y,mz+tz*along+nz*side];
 const p=[
  corner(-l,-d,y0),corner(l,-d,y0),corner(l,d,y0),corner(-l,d,y0),
  corner(-l,-d,y1),corner(l,-d,y1),corner(l,d,y1),corner(-l,d,y1)
 ];
 addFace(v,idx,[p[0],p[1],p[5],p[4]],[-nx,0,-nz]);
 addFace(v,idx,[p[2],p[3],p[7],p[6]],[nx,0,nz]);
 addFace(v,idx,[p[1],p[2],p[6],p[5]],[tx,0,tz]);
 addFace(v,idx,[p[3],p[0],p[4],p[7]],[-tx,0,-tz]);
 addFace(v,idx,[p[4],p[5],p[6],p[7]],[0,1,0]);
 addFace(v,idx,[p[3],p[2],p[1],p[0]],[0,-1,0]);
}
function buildWallData(config,terrainHeight){
 const vertices=[],indices=[],blockers=[],wallWidth=WALL_THICKNESS,collisionRadius=.25;
 const addSegment=(aPx,bPx,halfWidthPx)=>{
  const a=point(aPx[0],aPx[1]),b=point(bPx[0],bPx[1]),dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
  if(len<.02)return;
  const nx=-dz/len,nz=dx/len,offset=halfWidthPx*SCALE+wallWidth/2+0.025;
  for(const sign of [-1,1]){
   const sideA={x:a.x+nx*offset*sign,z:a.z+nz*offset*sign};
   const sideB={x:b.x+nx*offset*sign,z:b.z+nz*offset*sign};
   const y=(terrainHeight(sideA.x,sideA.z)+terrainHeight(sideB.x,sideB.z))/2;
   addWallBox(vertices,indices,sideA,sideB,y,wallWidth,WALL_HEIGHT);
   blockers.push({type:"capsule",a:sideA,b:sideB,radius:collisionRadius});
  }
 };
 for(const path of config.paths)for(let i=1;i<path.length;i++)addSegment(path[i-1],path[i],21);
 const ringSegments=48;
 for(const ring of config.rings){
  for(const radiusPx of [ring.radius-ring.halfWidth-3,ring.radius+ring.halfWidth+3]){
   for(let i=0;i<ringSegments;i++){
    const a0=i/ringSegments*Math.PI*2,a1=(i+1)/ringSegments*Math.PI*2,mid=(a0+a1)/2;
    if(ring.openings.some(angle=>Math.abs(Math.atan2(Math.sin(mid-angle),Math.cos(mid-angle)))<.28))continue;
    const aPx=[ring.center[0]+Math.cos(a0)*radiusPx,ring.center[1]+Math.sin(a0)*radiusPx];
    const bPx=[ring.center[0]+Math.cos(a1)*radiusPx,ring.center[1]+Math.sin(a1)*radiusPx];
    addSegment(aPx,bPx,0);
   }
  }
 }
 return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices),blockers};
}
function addTriangle(v,idx,points,normal){
 const base=v.length/6;
 for(const p of points)v.push(p[0],p[1],p[2],normal[0],normal[1],normal[2]);
 idx.push(base,base+1,base+2);
}
function addCylinder(v,idx,x,z,baseY,radius,height,segments=16){
 for(let i=0;i<segments;i++){
  const a0=i/segments*Math.PI*2,a1=(i+1)/segments*Math.PI*2,mid=(a0+a1)/2;
  const p0=[x+Math.cos(a0)*radius,baseY,z+Math.sin(a0)*radius];
  const p1=[x+Math.cos(a1)*radius,baseY,z+Math.sin(a1)*radius];
  const p2=[p1[0],baseY+height,p1[2]],p3=[p0[0],baseY+height,p0[2]];
  const normal=[Math.cos(mid),0,Math.sin(mid)];
  addFace(v,idx,[p0,p1,p2,p3],normal);
  addTriangle(v,idx,[[x,baseY+height,z],p3,p2],[0,1,0]);
  addTriangle(v,idx,[[x,baseY,z],p1,p0],[0,-1,0]);
 }
}
function buildLandmarkMeshes(config,terrainHeight){
 const center=point(...config.exit),base=terrainHeight(center.x,center.z);
 const stoneV=[],stoneI=[],accentV=[],accentI=[],blockers=[];
 for(let i=0;i<8;i++){
  if(i===2)continue;
  const a=i/8*Math.PI*2,x=center.x+Math.cos(a)*1.02,z=center.z+Math.sin(a)*1.02,y=terrainHeight(x,z);
  addCylinder(stoneV,stoneI,x,z,y,.13,1.58,12);
  blockers.push({type:"circle",x,z,radius:.22});
 }
 addCylinder(stoneV,stoneI,center.x,center.z,base+1.52,1.48,.22,32);
 addCylinder(accentV,accentI,center.x,center.z,base+.35,.28,1.25,20);
 const entrance=point(...config.start),entryY=terrainHeight(entrance.x,entrance.z);
 for(const sign of [-1,1]){
  const x=entrance.x,z=entrance.z+sign*.57,y=terrainHeight(x,z);
  addCylinder(stoneV,stoneI,x,z,y,.12,1.34,12);
  blockers.push({type:"circle",x,z,radius:.20});
 }
 addWallBox(accentV,accentI,{x:entrance.x,z:entrance.z-.68},{x:entrance.x,z:entrance.z+.68},entryY+1.22,.18,.22);
 return {meshes:[
  {vertices:new Float32Array(stoneV),indices:new Uint16Array(stoneI),color:config.palette.stone},
  {vertices:new Float32Array(accentV),indices:new Uint16Array(accentI),color:config.palette.accent}
 ],blockers};
}
function buildFloorMesh(field,terrainHeight,config){
 const vertices=[],indices=[],size=field.cellSize,offset=.045;
 for(let row=0;row<field.rows;row++)for(let col=0;col<field.cols;col++){
  const c=field.cells[row][col],x=c.x,z=c.z,p=seikkaWorldToPixel({x,z});if(!Number.isFinite(c.y)||!containsPixel(config,p[0],p[1],false))continue;
  const y=c.y+offset,half=size*.5;
  const dx=terrainHeight(x+size*.25,z)-terrainHeight(x-size*.25,z),dz=terrainHeight(x,z+size*.25)-terrainHeight(x,z-size*.25);
  const nLen=Math.hypot(dx,2*size*.25,dz)||1,nx=-dx/nLen,ny=2*size*.25/nLen,nz=-dz/nLen;
  const base=vertices.length/6;
  vertices.push(x-half,y,z-half,nx,ny,nz,x+half,y,z-half,nx,ny,nz,x+half,y,z+half,nx,ny,nz,x-half,y,z+half,nx,ny,nz);
  indices.push(base,base+1,base+2,base,base+2,base+3);
 }
 return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}
export function seikkaPixelToWorld(pixel){if(!Array.isArray(pixel)||pixel.length!==2||!pixel.every(Number.isFinite))throw new TypeError("seikka-pixel-invalid");return point(pixel[0],pixel[1]);}
export function seikkaWorldToPixel(world){if(!world||!Number.isFinite(world.x)||!Number.isFinite(world.z))throw new TypeError("seikka-world-invalid");return [world.x/SCALE+320,world.z/SCALE+240];}
export function createSeikkaGridField({scene,terrainHeight,waterZones=[],lavaZones=[],islands=[],stairs=[]}={}){
 const config=configs[scene];if(!config)throw new TypeError("seikka-art-scene-unknown");
 if(typeof terrainHeight!=="function")throw new TypeError("seikka-art-terrain-height-required");
 const bounds={minX:-11.2,maxX:11.2,minZ:-8.4,maxZ:8.4},landmarks=buildLandmarkMeshes(config,terrainHeight),environmentMeshes=createSeikkaEnvironmentMeshes({terrainHeight,waterZones,lavaZones,islands,stairs});
 const containsWalkable=(x,z)=>{const p=seikkaWorldToPixel({x,z});return p[0]>=0&&p[0]<=MAP.width&&p[1]>=0&&p[1]<=MAP.height&&containsPixel(config,p[0],p[1])&&!blockedByWater(x,z,[...waterZones,...lavaZones])&&!landmarks.blockers.some(b=>Math.hypot(x-b.x,z-b.z)<=b.radius)&&!environmentMeshes.islandBlockers.some(b=>Math.hypot(x-b.x,z-b.z)<=b.radius)&&!environmentMeshes.stairBlockers.some(b=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ);};
 const terrainField=createSeikkaField({bounds,cellSize:CELL,terrainHeight,isWalkable:(x,z,y)=>{if(!Number.isFinite(y)||!containsWalkable(x,z))return false;const probe=CELL*.25;for(const [sx,sz] of [[x+probe,z],[x-probe,z],[x,z+probe],[x,z-probe]]){const h=terrainHeight(sx,sz);if(!Number.isFinite(h)||Math.abs(h-y)/probe>1.05)return false;}return true;}});
 const startPoint=point(...config.start),exitPoint=point(...config.exit);
 const start=worldToFieldCell(terrainField,startPoint),exit=worldToFieldCell(terrainField,exitPoint);
 if(!start||!exit||!isFieldCellWalkable(terrainField,start)||!isFieldCellWalkable(terrainField,exit))throw new Error("seikka-art-start-or-exit-not-walkable:"+scene);
 const grid=terrainField.cells.map(row=>row.map(cell=>cell.walkable?".":"#").join(""));
 const walls=buildWallData(config,terrainHeight),floorMesh=buildFloorMesh(terrainField,terrainHeight,config);
 const startWorld=fieldCellToWorld(terrainField,start),exitWorld=fieldCellToWorld(terrainField,exit);
 return Object.freeze({id:"seikka-art-"+scene,scene,bounds,cellSize:CELL,rows:terrainField.rows,cols:terrainField.cols,
  origin:{x:bounds.minX,z:bounds.minZ},grid,terrainField,start,exit:{...exitWorld,row:exit.row,col:exit.col,type:"exit",id:"seikka-art-"+scene+"-exit"},markers:[{...exitWorld,row:exit.row,col:exit.col,type:"exit",id:"seikka-art-"+scene+"-exit"}],exitCell:exit,
  startWorld,exitWorld,
  wallMesh:{vertices:walls.vertices,indices:walls.indices},floorMesh,landmarkMeshes:landmarks.meshes,blockers:Object.freeze([...landmarks.blockers,...environmentMeshes.blockers,...environmentMeshes.islandBlockers,...environmentMeshes.stairBlockers]),wallBlockers:Object.freeze(walls.blockers),landmarkBlockers:Object.freeze(landmarks.blockers),environmentMeshes,
  containsWalkable,palette:config.palette});
}
export function findSeikkaGridRoute(field,from,to){const result=field?.terrainField?resolveSeikkaWaypoint(field.terrainField,from,to):null;return result?.path?.length?result:null;}
export function seikkaGridCellToWorld(field,cell){return field?.terrainField?fieldCellToWorld(field.terrainField,cell):null;}
