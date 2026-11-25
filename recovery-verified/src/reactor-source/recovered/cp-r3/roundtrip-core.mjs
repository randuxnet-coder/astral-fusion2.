/** CP-R3a/b: immutable 3D service group and edited return proposal.
 * Pure functions; no storage, DOM, reactor source or solver writes.
 */
import {openOnChalkboard,proposeReturnToService} from '../cp-r2/astral-huolto-siirto-v1.mjs';
import {buildEditableMeshProject,SOURCE_NAME,LIMITS} from '../cp-r2/board-import-core.mjs';

const copy=o=>JSON.parse(JSON.stringify(o));
const fail=m=>{throw new Error('CP_R3_'+m)};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1e6;
const xyz=p=>Array.isArray(p)&&p.length===3&&p.every(finite);
const id16=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const key=c=>c.sourceMesh+'|'+c.chunk+'/'+c.chunks;
const size=x=>new TextEncoder().encode(JSON.stringify(x)).length;
function blankProject(){return {
 format:'astral-liitutaulu',version:1,
 scene:{format:'astral-liitutaulu',version:1,nextObjectId:1,activeLayerId:'layer-1',layers:[{id:'layer-1',visible:true}],objects:[]},
 view:{mode:'3d',camera:{yaw:0,pitch:0,zoom:1}},history:{undo:[],redo:[]}
};}
/** Return all imported pieces as one logical service item without collapsing its geometry. */
export function inspectServiceGroup({transfer,project,importedIds}){
 const opened=openOnChalkboard(transfer),{component}=transfer;
 if(!eq(component.mount.matrix,id16))fail('UNSUPPORTED_NONIDENTITY_MOUNT'); // Current CP209 source is identity.
 if(!project?.scene||!Array.isArray(project.scene.objects))fail('INVALID_EDITOR_PROJECT');
 if(!Array.isArray(importedIds)||!importedIds.length||new Set(importedIds).size!==importedIds.length)fail('MISSING_IMPORT_MANIFEST');
 const expected=buildEditableMeshProject({project:blankProject(),schema:transfer.schema,ticketId:transfer.ticketId,
  component,coordinateSystem:'xyz',editable:true,installAllowed:false});
 const ref=new Map(expected.project.scene.objects.map(o=>[key(o.reactorCopy),o]));
 if(ref.size!==expected.ids.length||ref.size!==importedIds.length)fail('MISSING_OR_EXTRA_PIECE');
 const objects=project.scene.objects.filter(o=>o?.reactorCopy?.ticketId===transfer.ticketId);
 if(objects.length!==importedIds.length)fail('GROUP_CHANGED');
 const ids=new Set(importedIds),actual=new Map();
 for(const o of objects){
  if(!ids.has(o.id)||o.source!==SOURCE_NAME||o.kind!=='wireframe')fail('FOREIGN_OR_RENAMED_OBJECT');
  const m=o.reactorCopy;
  if(m.partId!==component.id||m.geometryId!==component.geometryId||m.ticketId!==transfer.ticketId||
    m.units!==component.mount.units||m.installationAuthorized!==false||!eq(m.sourceMatrix,component.mount.matrix))fail('SOURCE_ID_MISMATCH');
  const k=key(m),r=ref.get(k);
  if(!r||actual.has(k))fail('MISSING_OR_DUPLICATE_CHUNK');
  if(m.faceCount!==r.reactorCopy.faceCount||m.chunks!==r.reactorCopy.chunks||
    m.sourceKind!==r.reactorCopy.sourceKind)fail('TOPOLOGY_METADATA_CHANGED');
  if(!Array.isArray(o.points)||o.points.length!==r.points.length||!o.points.every(xyz))fail('POINTS_DAMAGED');
  if(!eq(o.edges,r.edges))fail('EDGES_CHANGED');
  const expectedFaces=r.reactorCopy.faces||r.mesh?.triangles||[];
  const actualFaces=o.reactorCopy.faces||o.mesh?.triangles||[];
  if(!eq(actualFaces,expectedFaces))fail('FACES_CHANGED');
  actual.set(k,o);
 }
 if(actual.size!==ref.size)fail('PIECES_MISSING');
 for(const id of ids)if(!objects.some(o=>o.id===id))fail('IMPORTED_PIECE_DELETED');
 return Object.freeze({ticketId:transfer.ticketId,partId:component.id,geometryId:component.geometryId,
  parts:actual.size,triangles:[...ref.values()].reduce((n,o)=>n+(o.reactorCopy.faceCount||0),0),
  objects:expected.project.scene.objects.map(o=>{const current=actual.get(key(o.reactorCopy));return {id:current.id,key:key(o.reactorCopy),sourceMesh:o.reactorCopy.sourceMesh,
   chunk:o.reactorCopy.chunk,chunks:o.reactorCopy.chunks,
   points:copy(current.points),edges:copy(current.edges),faces:copy(current.reactorCopy.faces||current.mesh?.triangles||[])};}),
  unchanged:expected.project.scene.objects.every(o=>eq(actual.get(key(o.reactorCopy)).points,o.points))});
}
/** Preserve each original chunk. Never fuse unrelated IDs or silently lose triangles. */
export function makeEditedReturn({transfer,project,importedIds}){
 const group=inspectServiceGroup({transfer,project,importedIds});
 const component=copy(transfer.component),parts=[];
 for(const o of group.objects){
  const name=o.chunks===1?o.sourceMesh:o.sourceMesh.slice(0,95)+' · osa '+o.chunk+'/'+o.chunks;
  parts.push({name,points:o.points,edges:o.edges,faces:o.faces,
   materialId:component.mesh.find(m=>m.name===o.sourceMesh)?.materialId});
 }
 if(new Set(parts.map(p=>p.name)).size!==parts.length)fail('DUPLICATE_RETURN_NAME');
 component.mesh=parts;
 const summary={sourceTicketId:transfer.ticketId,partId:component.id,geometryId:component.geometryId,
  objects:group.parts,triangles:group.triangles,geometryUnchanged:group.unchanged};
 const payload={schema:'astral.maintenance.return-request.v1',ticketId:transfer.ticketId,
  origin:{partId:component.id,geometryId:component.geometryId},draft:component,summary};
 if(size(payload)>2_400_000)fail('RETURN_TOO_LARGE');
 return copy(payload);
}
/** Reactor-only authority: live CP209 status is required, cannot install from a return packet. */
export function acceptServiceReturn({transfer,request,currentServiceStatus}){
 if(request?.schema!=='astral.maintenance.return-request.v1'||request.ticketId!==transfer?.ticketId||
   request.origin?.partId!==transfer.origin?.partId||request.origin?.geometryId!==transfer.origin?.geometryId)
   fail('RETURN_TICKET_OR_PART_MISMATCH');
 if(size(request)>2_400_000)fail('RETURN_TOO_LARGE');
 // Compare against the immutable, deterministic source topology, not return metadata.
 const ref=buildEditableMeshProject({project:blankProject(),schema:transfer.schema,ticketId:transfer.ticketId,
  component:transfer.component,coordinateSystem:'xyz',editable:true,installAllowed:false});
 const pieces=ref.project.scene.objects;
 if(request.draft?.mesh?.length!==pieces.length || request.summary?.objects!==pieces.length)fail('RETURN_GROUP_INCOMPLETE');
 const faceSum=pieces.reduce((s,o)=>s+o.reactorCopy.faceCount,0);
 if(request.summary.triangles!==faceSum)fail('RETURN_TRIANGLE_COUNT_CHANGED');
 for(let k=0;k<pieces.length;k++){
  const o=pieces[k],m=o.reactorCopy,p=request.draft.mesh[k];
  const name=m.chunks===1?m.sourceMesh:m.sourceMesh.slice(0,95)+' · osa '+m.chunk+'/'+m.chunks;
  const faces=o.reactorCopy.faces||o.mesh?.triangles||[];
  if(p.name!==name||p.points?.length!==o.points.length||!p.points.every(xyz)||
    !eq(p.edges,o.edges)||!eq(p.faces,faces))fail('RETURN_SOURCE_TOPOLOGY_CHANGED');
 }
 const result=proposeReturnToService({transfer,draft:copy(request.draft),currentServiceStatus});
 if(result.installationAuthorized!==false||result.state!=='requires-maintenance-review')fail('INSTALL_PERMISSION');
 if(result.targetSlot.partId!==request.origin.partId)fail('TARGET_CHANGED');
 if(!eq(result.proposal.component,request.draft))fail('PROPOSAL_CHANGED');
 return result;
}