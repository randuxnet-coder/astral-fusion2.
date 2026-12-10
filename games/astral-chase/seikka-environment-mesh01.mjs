// ASTRAL – Seikka environmental XYZ geometry 01
// Pure mesh builder for authored water, lava, side-island and stair features.
// It does not create a renderer or a second map. Navigation receives the same
// water/lava zone objects so visible surfaces and walkability share coordinates.
const finite=Number.isFinite;
const TAU=Math.PI*2;
const point=(x,y,z)=>[x,y,z];
function pushVertex(vertices,p,n){vertices.push(p[0],p[1],p[2],n[0],n[1],n[2]);}
function addTriangle(vertices,indices,a,b,c,normal){
 const base=vertices.length/6;
 pushVertex(vertices,a,normal);pushVertex(vertices,b,normal);pushVertex(vertices,c,normal);
 indices.push(base,base+1,base+2);
}
function surfaceMesh(points,heightAt,offset=0){
 const vertices=[],indices=[];
 if(points.length<3)return{vertices:new Float32Array(),indices:new Uint16Array()};
 const center=points.reduce((p,q)=>[p[0]+q[0]/points.length,p[1]+q[1]/points.length],[0,0]);
 const y=heightAt(center[0],center[1])+offset;
 const center3=point(center[0],y,center[1]);
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],dx=b[0]-a[0],dz=b[1]-a[1];
  const normal=[0,1,0];
  addTriangle(vertices,indices,center3,point(a[0],heightAt(a[0],a[1])+offset,a[1]),point(b[0],heightAt(b[0],b[1])+offset,b[1]),normal);
 }
 return{vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}
function ellipsePolygon(zone,segments=40){
 const out=[];
 for(let i=0;i<segments;i++){const a=i/segments*TAU;out.push([zone.x+Math.cos(a)*zone.radiusX,zone.z+Math.sin(a)*zone.radiusZ]);}
 return out;
}
function capsulePolygon(zone,segments=12){
 const dx=zone.b.x-zone.a.x,dz=zone.b.z-zone.a.z,len=Math.hypot(dx,dz);
 if(len<1e-6)return ellipsePolygon({x:zone.a.x,z:zone.a.z,radiusX:zone.radius,radiusZ:zone.radius},segments*2);
 const angle=Math.atan2(dz,dx),out=[];
 for(let i=0;i<=segments;i++){const a=angle-Math.PI/2+i/segments*Math.PI;out.push([zone.b.x+Math.cos(a)*zone.radius,zone.b.z+Math.sin(a)*zone.radius]);}
 for(let i=0;i<=segments;i++){const a=angle+Math.PI/2+i/segments*Math.PI;out.push([zone.a.x+Math.cos(a)*zone.radius,zone.a.z+Math.sin(a)*zone.radius]);}
 return out;
}
function zonePolygon(zone){
 if(zone.type==="ellipse"&&[zone.x,zone.z,zone.radiusX,zone.radiusZ].every(finite)&&zone.radiusX>0&&zone.radiusZ>0)return ellipsePolygon(zone);
 if(zone.type==="capsule"&&zone.a&&zone.b&&[zone.a.x,zone.a.z,zone.b.x,zone.b.z,zone.radius].every(finite)&&zone.radius>0)return capsulePolygon(zone);
 throw new TypeError("seikka-environment-zone-invalid");
}
function boxMesh(a,b,width,heightAt,stepHeight){
 const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
 if(len<.05||!finite(width)||width<=0||!finite(stepHeight)||stepHeight<=0)throw new TypeError("seikka-environment-stair-invalid");
 const tx=dx/len,tz=dz/len,nx=-tz,nz=tx,steps=Math.max(2,Math.ceil(len/.34)),vertices=[],indices=[],blockers=[];
 for(let i=0;i<steps;i++){
  const t0=i/steps,t1=(i+1)/steps,mid=(t0+t1)/2;
  const cx=a.x+dx*mid,cz=a.z+dz*mid,base=heightAt(cx,cz),rise=stepHeight*(i+1);
  const halfLen=len/steps/2+.015,halfW=width/2;
  const corners=[[-halfLen,-halfW],[halfLen,-halfW],[halfLen,halfW],[-halfLen,halfW]].map(([u,v])=>[cx+tx*u+nx*v,cz+tz*u+nz*v]);
  const top=corners.map(([x,z])=>point(x,base+rise,z)),normal=[0,1,0];
  const baseIndex=vertices.length/6;
  for(const p of top)pushVertex(vertices,p,normal);
  indices.push(baseIndex,baseIndex+1,baseIndex+2,baseIndex,baseIndex+2,baseIndex+3);
  const low=base+rise-stepHeight;
  for(let k=0;k<4;k++){
   const j=(k+1)%4,p0=point(corners[k][0],low,corners[k][1]),p1=point(corners[j][0],low,corners[j][1]);
   const p2=top[j],p3=top[k],side=[corners[j][0]-corners[k][0],0,corners[j][1]-corners[k][1]],nLen=Math.hypot(side[0],side[2])||1;
   const n=[side[2]/nLen,0,-side[0]/nLen];
   addTriangle(vertices,indices,p0,p1,p2,n);addTriangle(vertices,indices,p0,p2,p3,n);
  }
  blockers.push({type:"box",minX:Math.min(...corners.map(p=>p[0])),maxX:Math.max(...corners.map(p=>p[0])),minZ:Math.min(...corners.map(p=>p[1])),maxZ:Math.max(...corners.map(p=>p[1])),maxY:base+rise});
 }
 return{mesh:{vertices:new Float32Array(vertices),indices:new Uint16Array(indices)},blockers};
}
function islandMesh(island,heightAt){
 const {x,z,radiusX,radiusZ,rise=.65}=island;
 if(![x,z,radiusX,radiusZ,rise].every(finite)||radiusX<=.3||radiusZ<=.3||rise<=0)throw new TypeError("seikka-environment-island-invalid");
 const segments=32,vertices=[],indices=[],base=heightAt(x,z),ring=[];
 for(let i=0;i<segments;i++){const a=i/segments*TAU,px=x+Math.cos(a)*radiusX,pz=z+Math.sin(a)*radiusZ;ring.push([px,pz]);}
 for(let i=0;i<segments;i++){
  const a=ring[i],b=ring[(i+1)%segments],midA=[(x+a[0])/2,(z+a[1])/2],midB=[(x+b[0])/2,(z+b[1])/2];
  addTriangle(vertices,indices,point(x,base+rise,z),point(midA[0],heightAt(midA[0],midA[1])+rise*.75,midA[1]),point(midB[0],heightAt(midB[0],midB[1])+rise*.75,midB[1]),[0,1,0]);
  addTriangle(vertices,indices,point(a[0],heightAt(a[0],a[1]),a[1]),point(b[0],heightAt(b[0],b[1]),b[1]),point(x,base+rise,z),[0,0,1]);
 }
 return{vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}
export function createSeikkaEnvironmentMeshes({terrainHeight,waterZones=[],lavaZones=[],islands=[],stairs=[]}={}){
 if(typeof terrainHeight!=="function")throw new TypeError("seikka-environment-terrain-height-required");
 const water=waterZones.map(zone=>({zone,mesh:surfaceMesh(zonePolygon(zone),terrainHeight,.035),material:"water",walkable:false}));
 const lava=lavaZones.map(zone=>({zone,mesh:surfaceMesh(zonePolygon(zone),terrainHeight,.055),material:"lava",walkable:false}));
 const islandParts=islands.map(island=>({mesh:islandMesh(island,terrainHeight),material:"island",walkable:false,blocker:{type:"circle",x:island.x,z:island.z,radius:Math.max(island.radiusX,island.radiusZ)}}));
 const stairParts=stairs.map(stair=>{const result=boxMesh(stair.from,stair.to,stair.width??.9,terrainHeight,stair.rise??.16);return{...result,material:"stone-stairs",walkable:true};});
 return Object.freeze({water:Object.freeze(water),lava:Object.freeze(lava),islands:Object.freeze(islandParts),stairs:Object.freeze(stairParts),blockers:Object.freeze([...waterZones,...lavaZones]),islandBlockers:Object.freeze(islandParts.map(part=>part.blocker)),stairBlockers:Object.freeze(stairParts.flatMap(part=>part.blockers))});
}
