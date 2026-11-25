/** CP-R2b: pure transactional conversion into the EXISTING Astral B1/B5/B6 XYZ scene.
 * This is a copy. Never touches CP209 slot, reactor physics, source render meshes or cloud storage.
 */
import {TRANSFER_SCHEMA} from './astral-huolto-siirto-v1.mjs';

export const SOURCE_NAME='cp-r2-reactor-copy';
export const LIMITS=Object.freeze({bytes:1_850_000,objects:700,vertices:3000,facesPerObject:280,
  maxParts:4096,maxMeshes:50000,maxFaces:100000,maxTotalPoints:150000,maxTicket:200});
const error=code=>{throw new Error('CP_R2B_'+code)};
const clone=o=>JSON.parse(JSON.stringify(o));
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1e9;
const vec3=v=>Array.isArray(v)&&v.length===3&&v.every(finite);
const safe=s=>typeof s==='string'&&s.length>0&&s.length<=128&&!/[\u0000-\u001f]/.test(s);
const bytes=o=>new TextEncoder().encode(JSON.stringify(o)).byteLength;
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];

function verify(component,{schema,ticketId,coordinateSystem,editable,installAllowed}){
 if(schema!==TRANSFER_SCHEMA||!safe(ticketId)||ticketId.length>LIMITS.maxTicket||coordinateSystem!=='xyz'||editable!==true||installAllowed!==false)
  error('RECEIPT_CONTRACT');
 if(!component||!safe(component.id)||!safe(component.geometryId)||!component.mount||
    component.mount.coordinateSystem!=='xyz'||!['source-model-units','m','mm'].includes(component.mount.units))
  error('COMPONENT');
 const matrix=component.mount.matrix;
 if(!Array.isArray(matrix)||matrix.length!==16||!matrix.every(finite))error('MATRIX');
 if(!Array.isArray(component.mesh)||!component.mesh.length||component.mesh.length>LIMITS.maxParts)error('MESH_COUNT');
 if(bytes(component)>2_400_000)error('SOURCE_TOO_LARGE');
 return matrix;
}
function transform(p,m){
 if(!vec3(p))error('INVALID_XYZ');
 // Column-major 4x4 (WebGL convention), as explicitly supplied by the source.
 const x=p[0],y=p[1],z=p[2],w=m[3]*x+m[7]*y+m[11]*z+m[15];
 if(!Number.isFinite(w)||Math.abs(w)<1e-12)error('INVALID_HOMOGENEOUS_TRANSFORM');
 const q=[(m[0]*x+m[4]*y+m[8]*z+m[12])/w,
          (m[1]*x+m[5]*y+m[9]*z+m[13])/w,
          (m[2]*x+m[6]*y+m[10]*z+m[14])/w];
 if(!vec3(q)||q.some(n=>Math.abs(n)>1e6))error('XYZ_OUT_OF_EDITOR_RANGE');
 return q;
}
function faceDegenerate(a,b,c){
 const u=a.map((v,k)=>b[k]-v),v=a.map((w,k)=>c[k]-w);
 return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<=1e-13;
}
function uniqueEdges(triangles){const seen=new Set(),edges=[];
 for(const [a,b,c] of triangles)for(const [u,v] of [[a,b],[b,c],[c,a]]){
  const k=Math.min(u,v)+':'+Math.max(u,v);if(!seen.has(k)){seen.add(k);edges.push([u,v]);}
 }return edges;
}
function faceChunks(part,matrix){
 const {points,faces}=part;
 const output=[];
 for(let start=0;start<faces.length;start+=LIMITS.facesPerObject){
  const source=faces.slice(start,start+LIMITS.facesPerObject);
  const indexMap=new Map(),vertices=[],triangles=[];
  for(const face of source){
   if(!Array.isArray(face)||face.length!==3||face.some(i=>!Number.isSafeInteger(i)||i<0||i>=points.length))error('BAD_FACE');
   const converted=face.map(i=>{
    if(!indexMap.has(i)){indexMap.set(i,vertices.length);vertices.push(transform(points[i],matrix));}
    return indexMap.get(i);
   });
   if(new Set(converted).size!==3||faceDegenerate(...converted.map(i=>vertices[i])))error('DEGENERATE_FACE');
   triangles.push(converted);
  }
  if(vertices.length<3||vertices.length>LIMITS.vertices)error('VERTEX_BUDGET');
  output.push({points:vertices,edges:uniqueEdges(triangles),triangles});
 }
 return output;
}
function edgeChunks(part,matrix){
 const output=[];const {points,edges}=part;
 for(let start=0;start<edges.length;start+=LIMITS.facesPerObject*2){
  const source=edges.slice(start,start+LIMITS.facesPerObject*2);
  const map=new Map(),vertices=[],pairs=[];
  for(const edge of source){
   if(!Array.isArray(edge)||edge.length!==2||edge.some(i=>!Number.isSafeInteger(i)||i<0||i>=points.length))error('BAD_EDGE');
   const mapped=edge.map(i=>{
    if(!map.has(i)){map.set(i,vertices.length);vertices.push(transform(points[i],matrix));}
    return map.get(i);
   });
   if(mapped[0]===mapped[1])error('ZERO_EDGE');
   pairs.push(mapped);
  }
  if(vertices.length<2||vertices.length>LIMITS.vertices)error('VERTEX_BUDGET');
  output.push({points:vertices,edges:pairs,triangles:[]});
 }
 return output;
}
function ensureProject(project){
 if(!project||!project.scene||!Array.isArray(project.scene.objects)||!Array.isArray(project.scene.layers)||
    !Number.isSafeInteger(project.scene.nextObjectId)||project.scene.nextObjectId<1||
    !project.scene.layers.some(x=>x.id===project.scene.activeLayerId)||
    project.format!=='astral-liitutaulu'||project.version!==1)error('EDITOR_FORMAT');
 if(!project.history||!Array.isArray(project.history.undo)||!Array.isArray(project.history.redo)||
    project.history.undo.length>100||project.history.redo.length>100)error('HISTORY');
}
/** Pure calculation: validate everything before returning a candidate. No side effects. */
export function buildEditableMeshProject({project,schema,ticketId,component,coordinateSystem,editable,installAllowed}){
 const matrix=verify(component,{schema,ticketId,coordinateSystem,editable,installAllowed});
 ensureProject(project);
 const result=clone(project);
 const already=result.scene.objects.filter(o=>o?.reactorCopy?.ticketId===ticketId);
 if(already.length){
  if(already.some(o=>o.reactorCopy.partId!==component.id||o.reactorCopy.geometryId!==component.geometryId))
   error('TICKET_REUSED_DIFFERENT_SOURCE');
  return {project:result,ids:already.map(o=>o.id),duplicate:true,triangles:already.reduce((s,o)=>s+(o.reactorCopy.faceCount||0),0)};
 }
 if(result.scene.objects.some(o=>o?.id===undefined))error('MALFORMED_EDITOR_OBJECT');
 const objects=[];let totalPoints=0,totalFaces=0;
 const names=new Set();
 for(const part of component.mesh){
  if(!safe(part?.name)||names.has(part.name))error('INVALID_MESH_NAME');
  names.add(part.name);
  if(!Array.isArray(part.points)||!part.points.length||part.points.length>LIMITS.maxMeshes)error('SOURCE_VERTEX_LIMIT');
  totalPoints+=part.points.length;if(totalPoints>LIMITS.maxTotalPoints)error('SOURCE_VERTEX_BUDGET');
  if(!part.points.every(vec3))error('SOURCE_INVALID_POINT');
  const faces=part.faces,edges=part.edges;
  if((!Array.isArray(faces)||!faces.length)&&(!Array.isArray(edges)||!edges.length))error('NO_SOURCE_TOPOLOGY');
  if(Array.isArray(faces)&&faces.length>LIMITS.maxFaces)error('SOURCE_FACE_LIMIT');
  const chunks=Array.isArray(faces)&&faces.length?faceChunks(part,matrix):edgeChunks(part,matrix);
  for(let index=0;index<chunks.length;index++){
   const chunk=chunks[index];
   const id='obj-'+(result.scene.nextObjectId+objects.length);
   const obj={id,kind:'wireframe',layerId:result.scene.activeLayerId,
    points:chunk.points,edges:chunk.edges,style:{width:3,color:'#70c9e5'},source:SOURCE_NAME,
    reactorCopy:{ticketId,partId:component.id,geometryId:component.geometryId,
      sourceMesh:part.name,chunk:index+1,chunks:chunks.length,
      units:component.mount.units,sourceMatrix:matrix.slice(),faceCount:chunk.triangles.length,
      installationAuthorized:false,sourceKind:'display-triangle-mesh-not-validated-CAD'}};
   // C3 print export is allowed only when the unit mapping is explicit.
   if(chunk.triangles.length && component.mount.units!=='source-model-units'){
    obj.mesh={version:1,triangles:chunk.triangles,mmPerWorldUnit:component.mount.units==='mm'?1:1000,
      sourceFormat:'reactor-display-triangles',name:part.name.slice(0,80)};
   }else if(chunk.triangles.length){obj.reactorCopy.faces=chunk.triangles;}
   objects.push(obj);totalFaces+=chunk.triangles.length;
  }
 }
 if(!objects.length||result.scene.objects.length+objects.length>LIMITS.objects)error('EDITOR_OBJECT_LIMIT');
 const existingIds=new Set(result.scene.objects.map(o=>o.id));
 if(objects.some(o=>existingIds.has(o.id)))error('EDITOR_ID_COLLISION');
 const prior=clone(result.scene);
 result.history.undo.push(prior);
 if(result.history.undo.length>100)result.history.undo.shift();
 result.history.redo=[];
 result.scene.objects.push(...objects);
 result.scene.nextObjectId+=objects.length;
 if(bytes(result)>LIMITS.bytes)error('EDITOR_SIZE_LIMIT');
 return {project:result,ids:objects.map(o=>o.id),duplicate:false,triangles:totalFaces,
   vertices:objects.reduce((s,o)=>s+o.points.length,0)};
}
export {identity};
