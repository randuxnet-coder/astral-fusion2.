import {
  SHARED_CHARACTER_SCHEMA, SHARED_CHARACTER_COORDINATES, validateSharedCharacterPacket
} from "./shared-character-contract.mjs";

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.hypot(...a);
const unit=a=>{const n=norm(a)||1;return mul(a,1/n);};
const finite3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const round5=value=>+Number(value).toFixed(5);
const compactWeights=weights=>weights.map(item=>({jointId:item.jointId,weight:round5(item.weight)}));
const hexColor=value=>{const m=/^#([0-9a-f]{6})$/i.exec(value||"");if(!m)return[.8,.8,.8,1];const n=parseInt(m[1],16);return[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255,1];};
const stableId=value=>String(value).toLowerCase().replace(/[^a-z0-9._-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60);

function makeField(parts){
 const ellipsoids=parts.filter(p=>p?.pupuTextureFrame&&p.pupuMaterial==="fur"&&Array.isArray(p.points)&&p.points.length>=12);
 if(!ellipsoids.length)throw Error("pupu-no-volumes");
 const shapes=ellipsoids.map(part=>{
  const f=part.pupuTextureFrame;
  if(!finite3(f.center)||!Array.isArray(f.radii)||f.radii.length!==3||f.radii.some(r=>!Number.isFinite(r)||r<=0)||!Array.isArray(f.basis)||f.basis.length!==3||f.basis.some(a=>!finite3(a)))throw Error("pupu-invalid-ellipsoid");
  return{part,center:f.center,radii:f.radii,basis:f.basis,minRadius:Math.min(...f.radii)};
 });
 const field=p=>{
  let best=Infinity;
  for(const s of shapes){
   const d=sub(p,s.center),q=s.basis.map((axis,i)=>dot(d,axis)/s.radii[i]),r=norm(q);
   const sdf=(r-1)*s.minRadius;
   if(sdf<best)best=sdf;
  }
  return best;
 };
 return{shapes,field};
}

function gridBounds(shapes,step,padding){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const s of shapes)for(let axis=0;axis<3;axis++){
  const extent=Math.hypot(...s.basis.map((v,i)=>v[axis]*s.radii[i]));
  lo[axis]=Math.min(lo[axis],s.center[axis]-extent-padding);
  hi[axis]=Math.max(hi[axis],s.center[axis]+extent+padding);
 }
 const origin=lo.map(v=>Math.floor(v/step)*step);
 const dims=lo.map((v,i)=>Math.ceil((hi[i]-origin[i])/step)+1);
 if(dims.some(v=>v<2||v>180))throw Error("pupu-grid-bounds");
 return{origin,dims};
}

function nearestBones(p,bones,children,maxInfluences=2){
 const distances=bones.map(b=>{
  const ab=sub(b.end,b.start),den=dot(ab,ab)||1,t=clamp(dot(sub(p,b.start),ab)/den,0,1);
  return{bone:b,distance:norm(sub(p,add(b.start,mul(ab,t))))};
 }).sort((a,b)=>a.distance-b.distance);
 const first=distances[0];
 const candidates=[first.bone];
 if(first.bone.parent){const parent=bones.find(b=>b.id===first.bone.parent);if(parent)candidates.push(parent);}
 for(const child of children.get(first.bone.id)||[])candidates.push(child);
 const unique=[...new Map(candidates.map(b=>[b.id,b])).values()];
 const selected=unique.map(b=>({bone:b,distance:distances.find(d=>d.bone.id===b.id)?.distance??Infinity}))
  .sort((a,b)=>a.distance-b.distance).slice(0,maxInfluences);
 const raw=selected.map(x=>1/Math.pow(x.distance+.035,2)),sum=raw.reduce((a,b)=>a+b,0)||1;
 return selected.map((x,i)=>({jointId:x.bone.id,weight:raw[i]/sum}));
}

function quatMultiply(a,b){
 return[
  a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
  a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
  a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
  a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]
 ];
}
function quatConjugate(q){return[-q[0],-q[1],-q[2],q[3]];}
function quatFromAxisAngle(axis,angle){
 if(!finite3(axis)||!Number.isFinite(angle)||norm(axis)<1e-8)throw Error("shared-pose-axis-angle-invalid");
 const half=angle/2,s=Math.sin(half),n=unit(axis);
 return[n[0]*s,n[1]*s,n[2]*s,Math.cos(half)];
}
function quatRotate(q,v){
 const p=[v[0],v[1],v[2],0],r=quatMultiply(quatMultiply(q,p),quatConjugate(q));
 return r.slice(0,3);
}
function quatFromY(direction){
 const d=unit(direction),dotY=clamp(d[1],-1,1);
 if(dotY>1-1e-8)return[0,0,0,1];
 if(dotY< -1+1e-8)return[1,0,0,0];
 const axis=unit([d[2],0,-d[0]]),s=Math.sqrt((1+dotY)*2);
 return[axis[0]*s/2,axis[1]*s/2,axis[2]*s/2,s/2];
}
function matrixFromPose(q,position){
 const [x,y,z,w]=q;
 return[
  1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),0,
  2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),0,
  2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y),0,
  position[0],position[1],position[2],1
 ];
}
function multiplyMatrices(a,b){
 const out=new Array(16).fill(0);
 for(let column=0;column<4;column++)for(let row=0;row<4;row++)
  for(let k=0;k<4;k++)out[column*4+row]+=a[k*4+row]*b[column*4+k];
 return out;
}
function normalizeQuaternion(q){
 if(!Array.isArray(q)||q.length!==4||!q.every(Number.isFinite))throw Error("shared-pose-quaternion-invalid");
 const length=Math.hypot(...q);
 if(length<1e-8)throw Error("shared-pose-quaternion-zero");
 return q.map(value=>value/length);
}
function matrixFromInversePose(q,position){
 const x=q[0],y=q[1],z=q[2],w=q[3];
 const tx=-((1-2*(y*y+z*z))*position[0]+2*(x*y-z*w)*position[1]+2*(x*z+y*w)*position[2]);
 const ty=-(2*(x*y+z*w)*position[0]+(1-2*(x*x+z*z))*position[1]+2*(y*z-x*w)*position[2]);
 const tz=-(2*(x*z-y*w)*position[0]+2*(y*z+x*w)*position[1]+(1-2*(x*x+y*y))*position[2]);
 return[
  1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),0,
  2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),0,
  2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y),0,
  tx,ty,tz,1
 ];
}
function bindRig(bones){
 const ids=new Set(),children=new Map(),byId=new Map();
 for(const b of bones){
  if(!b||typeof b.id!=="string"||ids.has(b.id)||!finite3(b.start)||!finite3(b.end))throw Error("pupu-invalid-bone");
  ids.add(b.id);byId.set(b.id,b);
  if(b.parent!=null){if(!children.has(b.parent))children.set(b.parent,[]);children.get(b.parent).push(b);}
 }
 for(const b of bones)if(b.parent!=null&&!ids.has(b.parent))throw Error("pupu-missing-bone-parent");
 const world=new Map(),visiting=new Set();
 const resolve=id=>{
  if(world.has(id))return world.get(id);
  if(visiting.has(id))throw Error("pupu-bone-cycle");
  visiting.add(id);
  const bone=byId.get(id),orientation=quatFromY(sub(bone.end,bone.start));
  const result={position:bone.start.slice(),rotation:orientation};
  world.set(id,result);visiting.delete(id);return result;
 };
 const joints=bones.map(b=>{
  const worldPose=resolve(b.id),parent=b.parent?resolve(b.parent):null;
  const localRotation=parent?quatMultiply(quatConjugate(parent.rotation),worldPose.rotation):worldPose.rotation;
  const localPosition=parent?quatRotate(quatConjugate(parent.rotation),sub(b.start,parent.position)):b.start.slice();
  return{id:b.id,parent:b.parent??null,bindPosition:localPosition,bindRotation:localRotation,bindScale:[1,1,1],
   inverseBindMatrix:matrixFromInversePose(quatConjugate(worldPose.rotation),worldPose.position)};
 });
 return{joints,children};
}
function materialTable(textureMaterials){
 const source=textureMaterials||{};
 const entries=Object.entries(source);
 if(source.fur&&!source.furLight)entries.push(["furLight",{...source.fur,base:"#f7f2e8"}]);
 if(!entries.length)throw Error("pupu-materials-missing");
 return entries.map(([key,m])=>({id:"pupu-"+stableId(key),key,baseColor:hexColor(m.base),roughness:clamp(Number(m.roughness??.9),0,1),metallic:0,
  textures:[],pattern:m.pattern||"source-material",patternScale:Number(m.scale)||1}));
}

function buildVolumeMeshes(shapes,field,bounds,bones,children,materials,step){
 const [nx,ny,nz]=bounds.dims,origin=bounds.origin;
 const gridId=(x,y,z)=>(x*ny+y)*nz+z;
 const values=new Float32Array(nx*ny*nz);
 const point=(x,y,z)=>[origin[0]+x*step,origin[1]+y*step,origin[2]+z*step];
 for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++)values[gridId(x,y,z)]=field(point(x,y,z));
 const corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
 const tetra=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
 const tetraEdges=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
 const cache=new Map(),groups=new Map();
 const gradient=p=>{const e=step*.22;return unit([
  field([p[0]+e,p[1],p[2]])-field([p[0]-e,p[1],p[2]]),
  field([p[0],p[1]+e,p[2]])-field([p[0],p[1]-e,p[2]]),
  field([p[0],p[1],p[2]+e])-field([p[0],p[1],p[2]-e])
 ]);};
 const edgeVertex=(a,b,pa,pb,va,vb,group)=>{
  const key=a<b?a+":"+b:b+":"+a,cacheKey=group.id+":"+key;
  if(cache.has(cacheKey))return cache.get(cacheKey);
  const t=clamp(va/(va-vb),0,1),p=add(pa,mul(sub(pb,pa),t)),n=gradient(p);
  const idx=group.vertices.length;
  group.vertices.push(p.map(round5));group.normals.push(n.map(round5));group.uvs.push([
   round5(clamp((p[0]-origin[0])/((nx-1)*step),0,1)),round5(clamp((p[2]-origin[2])/((nz-1)*step),0,1))
  ]);group.skinWeights.push(compactWeights(nearestBones(p,bones,children)));
  cache.set(cacheKey,idx);return idx;
 };
 const addTriangle=(edges,positions,vals,gridIds)=>{
  const points=edges.map(([a,b])=>{const t=clamp(vals[a]/(vals[a]-vals[b]),0,1);return add(positions[a],mul(sub(positions[b],positions[a]),t));});
  const center=mul(points.reduce(add,[0,0,0]),1/3);
  const nearest=shapes.map(s=>({s,distance:Math.abs((norm(s.basis.map((axis,i)=>dot(sub(center,s.center),axis)/s.radii[i]))-1)*s.minRadius)})).sort((a,b)=>a.distance-b.distance)[0].s;
  const materialKey=nearest.part.pupuMaterial==="furLight"?"furLight":nearest.part.pupuMaterial;
  const material=materials.find(m=>m.key===materialKey);
  if(!material)throw Error("pupu-unknown-material");
  let g=groups.get(material.id);if(!g){g={id:"pupu-core-"+material.id,materialId:material.id,vertices:[],normals:[],uvs:[],triangles:[],skinWeights:[]};groups.set(material.id,g);}
  let tri=edges.map(([a,b])=>edgeVertex(gridIds[a],gridIds[b],positions[a],positions[b],vals[a],vals[b],g));
  const a=g.vertices[tri[0]],b=g.vertices[tri[1]],c=g.vertices[tri[2]],normal=gradient(center);
  if(dot(cross(sub(b,a),sub(c,a)),normal)<0)tri=[tri[0],tri[2],tri[1]];
  if(new Set(tri).size===3)g.triangles.push(tri);
 };
 for(let x=0;x<nx-1;x++)for(let y=0;y<ny-1;y++)for(let z=0;z<nz-1;z++){
  const pos=corners.map(([dx,dy,dz])=>point(x+dx,y+dy,z+dz));
  const gids=corners.map(([dx,dy,dz])=>gridId(x+dx,y+dy,z+dz));
  const val=gids.map(i=>values[i]);
  if(val.every(v=>v>=0)||val.every(v=>v<0))continue;
  for(const tet of tetra){
   const inside=tet.filter(i=>val[i]<0),outside=tet.filter(i=>val[i]>=0);
   if(!inside.length||!outside.length)continue;
   if(inside.length===1||outside.length===1){
    const pivot=inside.length===1?inside[0]:outside[0],others=inside.length===1?outside:inside;
    addTriangle(others.map(i=>[pivot,i]),pos,val,gids);
   }else{
    const [a,b]=inside,[c,d]=outside;
    const quad=[[a,c],[a,d],[b,d],[b,c]];
    addTriangle([quad[0],quad[1],quad[2]],pos,val,gids);
    addTriangle([quad[0],quad[2],quad[3]],pos,val,gids);
   }
  }
 }
 return [...groups.values()].filter(g=>g.triangles.length).map(g=>({
  id:g.id,materialId:g.materialId,vertices:g.vertices,triangles:g.triangles,normals:g.normals,uvs:g.uvs,skinWeights:g.skinWeights
 }));
}


function addDetailMeshes(sourceParts,bones,children,materials){
 const groups=new Map(),rings=6,segments=10;
 const appendTriangle=(group,a,b,c)=>{
  const pa=group.vertices[a],pb=group.vertices[b],pc=group.vertices[c],na=group.normals[a],nb=group.normals[b],nc=group.normals[c];
  const normal=unit(add(add(na,nb),nc));
  group.triangles.push(dot(cross(sub(pb,pa),sub(pc,pa)),normal)<0?[a,c,b]:[a,b,c]);
 };
 let detailParts=0;
 for(const part of sourceParts){
  const frame=part?.pupuTextureFrame;
  if(!frame||part.pupuMaterial==="fur")continue;
  const key=part.pupuMaterial==="furLight"?"furLight":part.pupuMaterial,material=materials.find(m=>m.key===key);
  if(!material)throw Error("pupu-detail-material-missing:"+key);
  let group=groups.get(material.id);
  if(!group){group={id:"pupu-detail-"+material.id,materialId:material.id,vertices:[],triangles:[],normals:[],uvs:[],skinWeights:[]};groups.set(material.id,group);}
  const offset=group.vertices.length,center=frame.center,radii=frame.radii,basis=frame.basis;
  for(let i=0;i<=rings;i++){
   const phi=Math.PI*i/rings,sp=Math.sin(phi),cp=Math.cos(phi);
   for(let j=0;j<=segments;j++){
    const theta=Math.PI*2*j/segments,local=[sp*Math.cos(theta),cp,sp*Math.sin(theta)];
    const p=add(center,basis.map((axis,k)=>mul(axis,radii[k]*local[k])).reduce(add,[0,0,0]));
    const normal=unit(basis.map((axis,k)=>mul(axis,local[k]/radii[k])).reduce(add,[0,0,0]));
    group.vertices.push(p.map(round5));group.normals.push(normal.map(round5));group.uvs.push([round5(j/segments),round5(i/rings)]);group.skinWeights.push(compactWeights(nearestBones(p,bones,children)));
   }
  }
  for(let i=0;i<rings;i++)for(let j=0;j<segments;j++){
   const a=offset+i*(segments+1)+j,b=offset+(i+1)*(segments+1)+j,c=b+1,d=a+1;
   if(i===0)appendTriangle(group,b,c,d);
   else if(i===rings-1)appendTriangle(group,a,b,d);
   else{appendTriangle(group,a,b,d);appendTriangle(group,b,c,d);}
  }
  detailParts++;
 }
 return{meshParts:[...groups.values()],detailParts};
}

function addWhiskerMeshes(sourceParts,bones,children,materials,step){
 const whiskers=sourceParts.filter(p=>p?.metadata?.role==="pupu-whisker"),material=materials.find(m=>m.key==="whisker");
 if(!whiskers.length||!material)return null;
 const mesh={id:"pupu-whiskers",materialId:material.id,vertices:[],triangles:[],normals:[],uvs:[],skinWeights:[]};
 const sides=6,radius=Math.max(.0008,step*.045);
 for(const line of whiskers)for(const edge of line.edges){
  const a=line.points[edge[0]],b=line.points[edge[1]],axis=unit(sub(b,a)),ref=Math.abs(axis[1])<.9?[0,1,0]:[1,0,0],u=unit(cross(axis,ref)),v=unit(cross(axis,u)),base=mesh.vertices.length;
  for(const p of [a,b])for(let i=0;i<sides;i++){
   const angle=i/sides*Math.PI*2,n=unit(add(mul(u,Math.cos(angle)),mul(v,Math.sin(angle))));
   mesh.vertices.push(add(p,mul(n,radius)).map(round5));mesh.normals.push(n.map(round5));mesh.uvs.push([round5(i/sides),p===a?0:1]);mesh.skinWeights.push(compactWeights(nearestBones(p,bones,children)));
  }
  for(let i=0;i<sides;i++){const j=(i+1)%sides;mesh.triangles.push([base+i,base+j,base+sides+j],[base+i,base+sides+j,base+sides+i]);}
 }
 return mesh;
}


function addFurStrandMeshes(furDetails,bones,children,materials){
 const groups=Array.isArray(furDetails?.groups)?furDetails.groups:[],meshParts=[];
 let strands=0;
 groups.forEach((source,index)=>{
  if(!Array.isArray(source.points)||!Array.isArray(source.edges)||!source.points.length)return;
  const materialId="pupu-fur-strands-"+index;
  materials.push({id:materialId,key:"fur-strands-"+index,baseColor:hexColor(source.color),roughness:.94,metallic:0,
   textures:[],pattern:"procedural-fur-strand",patternScale:1});
  const mesh={id:"pupu-fur-strands-"+index,materialId,vertices:[],triangles:[],normals:[],uvs:[],skinWeights:[]};
  const edges=source.edges;
  for(let e=0;e+1<edges.length;e+=2){
   const first=edges[e],second=edges[e+1];
   if(!Array.isArray(first)||!Array.isArray(second)||first[1]!==second[0])continue;
   const ids=[first[0],first[1],second[1]];
   if(ids.some(id=>!Number.isInteger(id)||!finite3(source.points[id])))continue;
   const points=ids.map(id=>source.points[id]),tangent=unit(sub(points[2],points[0]));
   const center=mul(points.reduce(add,[0,0,0]),1/3),outward=unit(sub(center,[0,.64,0]));
   let side=unit(cross(tangent,outward));
   if(norm(side)<1e-5)side=unit(cross(tangent,[1,0,0]));
   const normal=unit(cross(tangent,side)),radius=.00135,base=mesh.vertices.length;
   for(let i=0;i<3;i++){
    for(const sign of [-1,1]){
     const p=add(points[i],mul(side,radius*sign));
     mesh.vertices.push(p.map(round5));mesh.normals.push(normal.map(round5));mesh.uvs.push([sign<0?0:1,round5(i/2)]);
     mesh.skinWeights.push(compactWeights(nearestBones(p,bones,children,1)));
    }
   }
   for(let segment=0;segment<2;segment++){
    const a=base+segment*2,b=a+2,c=b+1,d=a+1;
    const addFace=(x,y,z)=>{
     const pa=mesh.vertices[x],pb=mesh.vertices[y],pc=mesh.vertices[z];
     mesh.triangles.push(dot(cross(sub(pb,pa),sub(pc,pa)),normal)<0?[x,z,y]:[x,y,z]);
    };
    addFace(a,b,c);addFace(a,c,d);
   }
   strands++;
  }
  if(mesh.triangles.length)meshParts.push(mesh);
 });
 return{meshParts,strands};
}

export function buildPupuSharedCandidate({body,skeleton,textureMaterials,furDetails=null,jointControls=[],sourceChecksum="sha256:unverified",resolution=.07,version=1}={}){
 if(!body||!Array.isArray(body.surfaceParts)||!skeleton||!Array.isArray(skeleton.bones)||!skeleton.bones.length)throw Error("pupu-source-missing");
 if(!Number.isFinite(resolution)||resolution<.025||resolution>.09)throw Error("pupu-resolution-out-of-range");
 const {shapes,field}=makeField(body.surfaceParts),bounds=gridBounds(shapes,resolution,resolution*1.5);
 if(!Array.isArray(jointControls))throw Error("pupu-joint-controls-invalid");
 const rig=bindRig(skeleton.bones),materials=materialTable(textureMaterials);
 const volume=buildVolumeMeshes(shapes,field,bounds,skeleton.bones,rig.children,materials,resolution);
 const details=addDetailMeshes(body.surfaceParts,skeleton.bones,rig.children,materials);
 const whiskers=addWhiskerMeshes(body.surfaceParts,skeleton.bones,rig.children,materials,resolution);
 const fur=addFurStrandMeshes(furDetails,skeleton.bones,rig.children,materials);
 const meshParts=[...volume,...details.meshParts,...(whiskers?[whiskers]:[]),...fur.meshParts];
 const animationAnchors={
  "shoulder-L":"scapula-L","shoulder-R":"scapula-R",
  "elbow-L":"radius-ulna-L","elbow-R":"radius-ulna-R",
  "hip-L":"femur-L","hip-R":"femur-R",
  "knee-L":"tibia-fibula-L","knee-R":"tibia-fibula-R",
  neck:"cervical-spine","ear-L":"ear-base-L","ear-R":"ear-base-R","tail-root":"tail-base"
 };
 const animationBindings=[];
 for(const control of jointControls){
  const jointId=animationAnchors[control.id],anchor=rig.joints.find(j=>j.id===jointId),bone=skeleton.bones.find(b=>b.id===jointId);
  if(!jointId||!anchor||!bone||!finite3(control.axis)||!finite3(control.pivot))continue;
  const pivotMatches=[bone.start,bone.end].some(point=>norm(sub(point,control.pivot))<.001);
  if(!pivotMatches)throw Error("pupu-animation-pivot-mismatch:"+control.id);
  for(const clipId of ["PUPU-ANIM-01","PUPU-ANIM-22"])
   animationBindings.push({clipId,channel:control.id,controlId:control.id,jointId,axis:control.axis.slice(),pivot:control.pivot.slice()});
 }
 const packet={
  schema:SHARED_CHARACTER_SCHEMA,characterId:"astral-pupu",modelId:"astral-pupu-anatomy",
  version,coordinateSystem:SHARED_CHARACTER_COORDINATES,rig:{joints:rig.joints},materials,
  meshParts,animationBindings,
  source:{project:"liitutaulu",modelId:"pupu-body03",version:3,checksum:sourceChecksum}
 };
 const validation=validateSharedCharacterPacket(packet);
 if(!validation.ok)throw Object.assign(Error("pupu-shared-contract-invalid: "+validation.errors.join(",")+"; bytes="+validation.bytes),{details:validation.errors});
 return{packet,validation:{...validation,resolution,bounds:bounds.dims,volumeParts:volume.length,detailParts:details.detailParts,whiskersIncluded:!!whiskers,furStrands:fur.strands,sourceParts:body.surfaceParts.length}};
}


export function deformSharedMeshParts(meshParts,skinMatrices){
 if(!Array.isArray(meshParts)||!meshParts.length)throw Error("shared-mesh-parts-missing");
 const getMatrix=id=>skinMatrices instanceof Map?skinMatrices.get(id):skinMatrices?.[id];
 const transform=(matrix,point,normal=false)=>{
  const x=point[0],y=point[1],z=point[2];
  return normal?[
   matrix[0]*x+matrix[4]*y+matrix[8]*z,
   matrix[1]*x+matrix[5]*y+matrix[9]*z,
   matrix[2]*x+matrix[6]*y+matrix[10]*z
  ]:[
   matrix[0]*x+matrix[4]*y+matrix[8]*z+matrix[12],
   matrix[1]*x+matrix[5]*y+matrix[9]*z+matrix[13],
   matrix[2]*x+matrix[6]*y+matrix[10]*z+matrix[14]
  ];
 };
 const output=meshParts.map(part=>{
  if(!Array.isArray(part?.vertices)||!Array.isArray(part?.skinWeights)||part.vertices.length!==part.skinWeights.length)throw Error("shared-mesh-weight-count");
  const vertices=[],normals=[];
  for(let i=0;i<part.vertices.length;i++){
   const point=part.vertices[i],weights=part.skinWeights[i];
   if(!finite3(point)||!Array.isArray(weights)||!weights.length||weights.length>4)throw Error("shared-mesh-weight-invalid");
   let p=[0,0,0],n=[0,0,0];
   for(const influence of weights){
    const matrix=getMatrix(influence?.jointId);
    if(!Array.isArray(matrix)&&!(matrix instanceof Float32Array))throw Error("shared-mesh-skin-matrix-missing:"+influence?.jointId);
    if(matrix.length!==16||!Array.from(matrix).every(Number.isFinite)||!Number.isFinite(influence.weight)||influence.weight<0)throw Error("shared-mesh-skin-matrix-invalid");
    const moved=transform(matrix,point),weighted=mul(moved,influence.weight);
    p=add(p,weighted);
    if(Array.isArray(part.normals)&&part.normals[i])n=add(n,mul(transform(matrix,part.normals[i],true),influence.weight));
   }
   vertices.push(p.map(round5));
   if(Array.isArray(part.normals)&&part.normals[i])normals.push(unit(n).map(round5));
  }
  return{...part,vertices,normals:Array.isArray(part.normals)?normals:part.normals};
 });
 return{meshParts:output,vertices:output.reduce((sum,part)=>sum+part.vertices.length,0)};
}

export function buildSharedAnimationPoseChannels(animationBindings,{clipId,angles}={}){
 if(typeof clipId!=="string"||!clipId||!angles||typeof angles!=="object")throw Error("shared-animation-sample-invalid");
 const channels={};
 for(const binding of animationBindings||[]){
  if(binding.clipId!==clipId||!Object.prototype.hasOwnProperty.call(angles,binding.channel))continue;
  const angle=Number(angles[binding.channel]);
  if(!Number.isFinite(angle))throw Error("shared-animation-angle-invalid:"+binding.channel);
  channels[binding.jointId]={axis:binding.axis.slice(),pivot:binding.pivot.slice(),angle};
 }
 return channels;
}

export function buildSharedSkinMatrices(rigJoints,poseChannels={}){
 if(!Array.isArray(rigJoints)||!rigJoints.length)throw Error("shared-rig-joints-missing");
 const byId=new Map(),resolved=new Map(),visiting=new Set(),skinMatrices={};
 for(const joint of rigJoints){
  if(!joint||typeof joint.id!=="string"||byId.has(joint.id)||!finite3(joint.bindPosition)||
   !Array.isArray(joint.bindRotation)||joint.bindRotation.length!==4||!joint.bindRotation.every(Number.isFinite)||
   !Array.isArray(joint.inverseBindMatrix)||joint.inverseBindMatrix.length!==16||!joint.inverseBindMatrix.every(Number.isFinite))
   throw Error("shared-rig-joint-invalid");
  byId.set(joint.id,joint);
 }
 const getPose=id=>poseChannels instanceof Map?poseChannels.get(id):poseChannels?.[id];
 const resolve=id=>{
  if(resolved.has(id))return resolved.get(id);
  if(visiting.has(id))throw Error("shared-rig-cycle");
  const joint=byId.get(id);if(!joint)throw Error("shared-rig-parent-missing:"+id);
  visiting.add(id);
  const parentBind=joint.parent==null?null:resolve(joint.parent);
  const bindPosition=parentBind
   ?add(parentBind.bindPosition,quatRotate(parentBind.bindRotation,joint.bindPosition))
   :joint.bindPosition.slice();
  const bindRotation=parentBind?quatMultiply(parentBind.bindRotation,joint.bindRotation):joint.bindRotation.slice();
  const channel=getPose(id);
  let localPosition=joint.bindPosition.slice(),localRotation=joint.bindRotation.slice();
  if(channel?.axis){
   if(!finite3(channel.pivot)||!Number.isFinite(channel.angle))throw Error("shared-pose-pivot-invalid:"+id);
   const delta=quatFromAxisAngle(channel.axis,channel.angle);
   const desiredPosition=add(channel.pivot,quatRotate(delta,sub(bindPosition,channel.pivot)));
   const desiredRotation=quatMultiply(delta,bindRotation);
   if(parentBind){
    const inverseParent=quatConjugate(parentBind.bindRotation);
    localPosition=quatRotate(inverseParent,sub(desiredPosition,parentBind.bindPosition));
    localRotation=quatMultiply(inverseParent,desiredRotation);
   }else{localPosition=desiredPosition;localRotation=desiredRotation;}
  }else if(channel?.rotation){
   localRotation=quatMultiply(joint.bindRotation,normalizeQuaternion(channel.rotation));
  }
  const parentCurrent=joint.parent==null?null:resolved.get(joint.parent).current;
  const currentPosition=parentCurrent
   ?add(parentCurrent.position,quatRotate(parentCurrent.rotation,localPosition))
   :localPosition;
  const currentRotation=parentCurrent
   ?quatMultiply(parentCurrent.rotation,localRotation)
   :localRotation;
  const currentMatrix=matrixFromPose(currentRotation,currentPosition);
  const skin=multiplyMatrices(currentMatrix,joint.inverseBindMatrix);
  if(!skin.every(Number.isFinite))throw Error("shared-skin-matrix-non-finite:"+id);
  const result={bindPosition,bindRotation,current:{position:currentPosition,rotation:currentRotation},matrix:currentMatrix};
  resolved.set(id,result);skinMatrices[id]=skin;visiting.delete(id);
  return result;
 };
 for(const joint of rigJoints)resolve(joint.id);
 const supplied=poseChannels instanceof Map?[...poseChannels.keys()]:Object.keys(poseChannels||{});
 for(const id of supplied)if(!byId.has(id))throw Error("shared-pose-joint-unknown:"+id);
 return skinMatrices;
}

if(typeof window!=="undefined")window.AstralPupuSharedMesh08=Object.freeze({
 version:"PUPU-SHARED-MESH-08",build:buildPupuSharedCandidate,deform:deformSharedMeshParts,buildSkinMatrices:buildSharedSkinMatrices,buildAnimationPoseChannels:buildSharedAnimationPoseChannels
});
