// ASTRAL – SEIKKA terrain navigation adapter 01
// Derives walkability and movement collision from the same live XYZ terrain
// height function used by the renderer. Water and steep slopes are blockers.
import {createSeikkaField,resolveSeikkaWaypoint,worldToFieldCell,isFieldCellWalkable} from "./seikka-field-core01.mjs";
const finite=Number.isFinite,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distanceToSegment=(px,pz,a,b)=>{
 const dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz||1;
 const t=clamp(((px-a.x)*dx+(pz-a.z)*dz)/l2,0,1);
 return Math.hypot(px-(a.x+t*dx),pz-(a.z+t*dz));
};
export function createSeikkaTerrainNavigation({
 terrainHeight,bounds={minX:-10,maxX:10,minZ:-10,maxZ:10},
 cellSize=.5,maxSlope=.9,slopeProbe=.25,waterZones=[],blockers=[],surfaceWalkable=null
}={}){
 if(typeof terrainHeight!=="function")throw new TypeError("terrainHeight must be a function");
 if(!finite(maxSlope)||maxSlope<=0||!finite(slopeProbe)||slopeProbe<=0)throw new TypeError("Invalid slope settings");
 const blocked=(x,z)=>{
  for(const zone of waterZones){
   if(zone.type==="ellipse"){
    const rx=Math.max(.001,zone.radiusX),rz=Math.max(.001,zone.radiusZ);
    if(((x-zone.x)/rx)**2+((z-zone.z)/rz)**2<=1)return true;
   }else if(zone.type==="capsule"&&distanceToSegment(x,z,zone.a,zone.b)<=zone.radius)return true;
  }
  for(const shape of blockers){
   if(shape.type==="circle"&&Math.hypot(x-shape.x,z-shape.z)<=shape.radius)return true;
   if(shape.type==="box"&&x>=shape.minX&&x<=shape.maxX&&z>=shape.minZ&&z<=shape.maxZ)return true;
   if(shape.type==="capsule"&&distanceToSegment(x,z,shape.a,shape.b)<=shape.radius)return true;
  }
  return false;
 };
 const isWalkable=(x,z,y)=>{
  if(blocked(x,z))return false;
  if(typeof surfaceWalkable==="function"&&!surfaceWalkable(x,z))return false;
  const samples=[[x+slopeProbe,z],[x-slopeProbe,z],[x,z+slopeProbe],[x,z-slopeProbe]];
  for(const [sx,sz] of samples){
   const h=terrainHeight(sx,sz);
   if(!finite(h)||Math.abs(h-y)/slopeProbe>maxSlope)return false;
  }
  return true;
 };
 const field=createSeikkaField({bounds,cellSize,terrainHeight,isWalkable});
 const canOccupy=point=>{
  if(!point||!finite(point.x)||!finite(point.z)||point.x<bounds.minX||point.x>bounds.maxX||point.z<bounds.minZ||point.z>bounds.maxZ)return false;
  const y=terrainHeight(point.x,point.z);
  return finite(y)&&isWalkable(point.x,point.z,y);
 };
 const canMove=(from,to,{sampleSpacing=cellSize*.35}={})=>{
  if(!canOccupy(from)||!canOccupy(to))return false;
  const distance=Math.hypot(to.x-from.x,to.z-from.z),steps=Math.max(1,Math.ceil(distance/Math.max(.05,sampleSpacing)));
  for(let i=1;i<=steps;i++){
   const t=i/steps,x=from.x+(to.x-from.x)*t,z=from.z+(to.z-from.z)*t,y=terrainHeight(x,z);
   if(!finite(y)||!isWalkable(x,z,y))return false;
  }
  return true;
 };
 const plan=(from,to,options)=>resolveSeikkaWaypoint(field,from,to,options);
 const cellWalkable=point=>{const cell=worldToFieldCell(field,point);return !!cell&&isFieldCellWalkable(field,cell);};
 return Object.freeze({field,canOccupy,canMove,plan,cellWalkable,blocked});
}
export function createSeikkaWaterZones(terrainData){
 if(!terrainData||typeof terrainData!=="object")return [];
 const zones=[];
 if(Array.isArray(terrainData.lake)&&Array.isArray(terrainData.lakeSize)){
  zones.push({type:"ellipse",x:terrainData.lake[0]*2,z:terrainData.lake[1]*2,
   radiusX:Math.max(.15,terrainData.lakeSize[0]*2),radiusZ:Math.max(.15,terrainData.lakeSize[1]*2)});
 }
 if(finite(terrainData.riverShift)){
  const a=[],count=32;
  for(let i=0;i<=count;i++){const z=-10+i*(20/count),localZ=z/2;
   a.push({x:2*(-3.55+.17*Math.sin(localZ*.9)+terrainData.riverShift),z});}
  for(let i=0;i<count;i++)zones.push({type:"capsule",a:a[i],b:a[i+1],radius:.34});
 }
 return zones;
}
