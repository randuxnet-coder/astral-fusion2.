/* CP-R3j compatibility: stable source module and original installer API preserved. */
/* CP-R4a: native B2/B6 rigid XYZ rotations. Whole part, one pivot, one undo. */
/** Astral CP-R3k — safe whole-service-part transformations in native B2/B6 3D project.
 * An individual physical mesh may contain multiple split chunks, and the ring assembly
 * may contain multiple source meshes. This intentionally supersedes R3j sourceMesh-only grouping.
 * Never mutates its input, foreign objects, reactor geometry, or CP209 service state.
 */
const fail=m=>{throw new Error('CP_R3K_GROUP_'+m)};
const clone=x=>JSON.parse(JSON.stringify(x));
const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<1e6);
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function assertProject(p){
 if(p?.format!=='astral-liitutaulu'||p?.version!==1||!Array.isArray(p?.scene?.objects)||
   !Array.isArray(p?.history?.undo)||!Array.isArray(p?.history?.redo))fail('PROJECT');
}
export function sourceGroup(project,selectedId){
 assertProject(project);
 const selected=project.scene.objects.find(o=>o.id===selectedId);
 const meta=selected?.reactorCopy;
 if(!meta?.ticketId||typeof meta.sourceMesh!=='string'||!meta.partId||!meta.geometryId)fail('NOT_IMPORTED_MESH');
 const {ticketId,partId,geometryId}=meta;
 // CRITICAL: the whole one-slot maintenance part is the safe default, NOT one sourceMesh.
 const members=project.scene.objects.filter(o=>o.reactorCopy?.ticketId===ticketId&&
  o.reactorCopy?.partId===partId&&o.reactorCopy?.geometryId===geometryId);
 if(!members.length||members.some(o=>!Array.isArray(o.points)||o.points.length<2||!o.points.every(validPoint)))fail('BROKEN_MEMBER');
 const names=new Map();
 for(const obj of members){
  const m=obj.reactorCopy;
  if(typeof m.sourceMesh!=='string'||!m.sourceMesh||!Number.isSafeInteger(m.chunks)||m.chunks<1||
     !Number.isSafeInteger(m.chunk)||m.chunk<1||m.chunk>m.chunks)fail('BROKEN_METADATA');
  let entry=names.get(m.sourceMesh);
  if(!entry){entry={chunks:m.chunks,parts:new Set()};names.set(m.sourceMesh,entry)}
  if(entry.chunks!==m.chunks||entry.parts.has(m.chunk))fail('DUPLICATE_OR_INCONSISTENT_CHUNK');
  entry.parts.add(m.chunk);
 }
 for(const {chunks,parts} of names.values()){
   if(parts.size!==chunks||[...Array(chunks)].some((_,i)=>!parts.has(i+1)))fail('MISSING_CHUNK');
 }
 if(new Set(members.map(x=>x.id)).size!==members.length)fail('DUPLICATE_ID');
 return {partId,geometryId,ticketId,ids:members.map(o=>o.id),chunks:members.length,
   meshes:names.size,points:members.reduce((n,o)=>n+o.points.length,0),scope:'whole-maintenance-part'};
}
/** Stable geometry centroid in XYZ world coords: no per-chunk pivot resets.
 * Recomputed from the same vertices on each call, translation/rotation covariant.
 * This is a geometric centroid of editor points, NOT the physical centre of mass
 * or an independently verified reactor mounting origin.
 */
export function groupPivot(project,selectedId){
 const g=sourceGroup(project,selectedId),memberIds=new Set(g.ids);let n=0;
 const sum=[0,0,0];
 for(const o of project.scene.objects){if(!memberIds.has(o.id))continue;
  for(const p of o.points){n++;for(let k=0;k<3;k++)sum[k]+=p[k];}
 }
 if(n<2||!sum.every(Number.isFinite))fail('PIVOT');
 return sum.map(v=>v/n);
}
export function rigidEdit(project,selectedId,operation,args={}){
 const group=sourceGroup(project,selectedId);
 if(!['translate','rotate','scale'].includes(operation))fail('OPERATION');
 const byId=new Set(group.ids),members=project.scene.objects.filter(o=>byId.has(o.id));
 const pivot=groupPivot(project,selectedId),axisIndex=['X','Y','Z'].indexOf(args.axis);
 if(operation!=='scale'&&axisIndex<0)fail('AXIS');
 if(operation==='rotate'&&(!Number.isFinite(args.radians)||Math.abs(args.radians)>Math.PI))fail('ANGLE');
 if(operation==='scale'&&(!Number.isFinite(args.factor)||args.factor<.5||args.factor>2))fail('SCALE');
 if(operation==='translate'&&(!Number.isFinite(args.amount)||Math.abs(args.amount)>10))fail('TRANSLATION');
 if(project.history.undo.length>100||project.history.redo.length>100)fail('HISTORY_BUDGET');
 const out=clone(project);
 for(const o of out.scene.objects){if(!byId.has(o.id))continue;
   o.points=o.points.map(p=>{
    const q=p.slice();
    if(operation==='translate')q[axisIndex]+=args.amount;
    else if(operation==='scale')for(let i=0;i<3;i++)q[i]=pivot[i]+(q[i]-pivot[i])*args.factor;
    else{
     const u=(axisIndex+1)%3,v=(axisIndex+2)%3,c=Math.cos(args.radians),s=Math.sin(args.radians);
     const x=q[u]-pivot[u],y=q[v]-pivot[v];q[u]=pivot[u]+c*x-s*y;q[v]=pivot[v]+s*x+c*y;
    }
    if(!validPoint(q))fail('RESULT_OUT_OF_RANGE');return q;
   });
 }
 out.history.undo=[...project.history.undo,clone(project.scene)].slice(-100);
 out.history.redo=[];
 return {project:out,group,pivot};
}