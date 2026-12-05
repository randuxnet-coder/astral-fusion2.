import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import crypto from "node:crypto";
import {buildRabbitCharacter,toLiitutauluStrokes,toGameRabbitParts,readEditedRabbitParts,buildGameRabbitRig,RABBIT_CHARACTER_ID,RABBIT_CHARACTER_SCHEMA,RABBIT_LIBRARY_KEY} from "./rabbit-character.mjs";
import {composeRabbitTransform,composeRabbitJointTransform} from "./rabbit-rig.mjs";
import {buildRabbitBodyMesh,buildRabbitSkinDeformer,buildRabbitSkinWeights,analyzeTriangleMesh,RABBIT_MERGED_SKIN_PARTS,analyzeRabbitSkinBind} from "./scene3d.mjs";
const localWeights=buildRabbitSkinWeights({vertices:new Float32Array([0,0,0,1,0,0,.5,0,0])},[
 {name:"left",center:[0,0,0],radius:.3},{name:"right",center:[1,0,0],radius:.3}
]);
assert.equal(localWeights.indices[0],0,"vertices inside the left anatomical region must bind to the left joint");
assert.equal(localWeights.indices[4],1,"vertices inside the right anatomical region must bind to the right joint");
assert.ok(Math.abs(localWeights.weights[0]-1)<.00001&&Math.abs(localWeights.weights[4]-1)<.00001,"distant joints outside an influence radius must not smear the surface");
assert.ok(localWeights.weights[8]>0&&localWeights.weights[9]>0,"overlapping anatomical regions must blend smoothly near their boundary");
for(let vertex=0;vertex<3;vertex++){
 const total=localWeights.weights.slice(vertex*4,vertex*4+4).reduce((sum,value)=>sum+value,0);
 assert.ok(Math.abs(total-1)<.00001,"each vertex must have normalized skin weights");
}
const childTransform={position:[0,-.17,0],rotation:[0,0,0],scale:[.1,.1,.1]};
assert.ok(Math.abs(composeRabbitJointTransform(childTransform)[13]+.17)<1e-6,"joint offsets must not be compressed by the parent's mesh scale");
assert.ok(Math.abs(composeRabbitTransform(childTransform)[13]*.1+.017)<1e-6,"a scaled parent would compress a shape-space child offset");
const idlePose=buildRabbitCharacter({tick:0,player:{facing:"right",jumping:false}}).rig;
const hopPose=buildRabbitCharacter({tick:2,player:{facing:"right",jumping:true}}).rig;
for(const part of ["ear_left","ear_right","tail"]){
 assert.notDeepEqual(hopPose.find(b=>b.name===part).transform.rotation,idlePose.find(b=>b.name===part).transform.rotation,part+" must follow the rabbit's movement cycle");
}
const blinkPose=buildRabbitCharacter({tick:1,player:{facing:"right",jumping:false}}).rig;
assert.ok(blinkPose.find(b=>b.name==="eye_left").transform.scale[1]<idlePose.find(b=>b.name==="eye_left").transform.scale[1],"rabbit eyes must blink without a random timer");
const breathePose=buildRabbitCharacter({tick:20,player:{facing:"right",jumping:false}}).rig;
assert.notEqual(breathePose.find(b=>b.name==="torso").transform.scale[0],idlePose.find(b=>b.name==="torso").transform.scale[0],"rabbit torso must have a subtle deterministic breathing cycle");

const state={tick:8,player:{facing:"right",jumping:false}};
const character=buildRabbitCharacter(state);
assert.equal(character.schema,RABBIT_CHARACTER_SCHEMA);
assert.equal(character.id,RABBIT_CHARACTER_ID);
assert.equal(character.name,"Astralin pupu");
assert.equal(character.metadata.editable,true);
assert.ok(character.rig.length>=35);
assert.equal(character.metadata.jointCount,character.rig.length);
const strokes=toLiitutauluStrokes(character);
assert.ok(strokes.length>=35,"native library export must include separate editable body parts");
assert.equal(new Set(strokes.map(s=>s.sourceId)).size,strokes.length,"every body part needs a stable source id");
for(const stroke of strokes){
 assert.equal(stroke.shape,"sphere","Liitutaulu parts must be eligible for native solid skin generation");
 assert.equal(stroke.actorName,character.name);
 assert.equal(stroke.libraryModel,RABBIT_CHARACTER_ID);
 assert.ok(stroke.points.length>=36);
 assert.ok(stroke.edges.length>=36);
 assert.ok(stroke.points.every(p=>p.length===3&&p.every(Number.isFinite)));
 assert.ok(stroke.edges.every(([a,b])=>Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b<stroke.points.length));
 assert.ok(stroke.editable);
 assert.ok(character.materials.some(m=>m.id===stroke.material),"every editable part must reference a declared material");
}
const rigSource=fs.readFileSync("games/astral-chase/rabbit-rig.mjs","utf8");
for(const joint of ["neck","upper_arm_left","upper_arm_right","forearm_left","forearm_right","thigh_left","thigh_right","shin_left","shin_right"]){
 const bone=character.rig.find(item=>item.name===joint);
 assert.equal(bone.shape,"capsule",joint+" must use a rounded continuous limb form instead of a separate oval");
}
const rendererSource=fs.readFileSync("games/astral-chase/scene3d.mjs","utf8");
assert.ok(rendererSource.includes("export function buildCapsuleVertices"),"renderer must provide a smooth capsule mesh");
assert.ok(rendererSource.includes('capsule:mesh(capsule.vertices,capsule.uvs,capsule.normals)'),"capsule anatomy must be rendered as a dedicated 3D mesh");
assert.ok(rendererSource.includes("rabbitBody:mesh(rabbitBody.vertices,rabbitBody.uvs,rabbitBody.normals,rabbitBody.colors,rabbitBody.indices)"),"rabbit anatomy must render as one merged skin mesh with per-vertex materials");
assert.ok(rendererSource.includes("attribute vec3 aColor")&&rendererSource.includes("vColor=aColor")&&rendererSource.includes("m.colorBuffer"),"WebGL must shade per-vertex material colors on the unified skin");
assert.ok(rendererSource.includes("gl.drawElements(gl.TRIANGLES,m.count,m.indexType,0)"),"WebGL must draw the indexed shared skin rather than duplicate every triangle vertex");
assert.ok(rendererSource.includes('bone.shape!=="none"&&!RABBIT_MERGED_SKIN_SET.has(bone.name)'),"merged anatomical parts must not be redrawn as detached primitive ellipsoids");
const bodyMesh=buildRabbitBodyMesh(30);
for(const part of ["head","muzzle","ear_left","ear_right","forearm_left","forearm_right","shin_left","shin_right","front_paw_left","front_paw_right","hind_paw_left","hind_paw_right","tail"]){
 assert.ok(RABBIT_MERGED_SKIN_PARTS.includes(part),part+" must belong to the continuous rabbit skin");
}
assert.ok(bodyMesh.vertices.some((v,i)=>i%3===1&&v>1.0),"the unified skin must reach the top of both ears");
assert.ok(bodyMesh.vertices.some((v,i)=>i%3===2&&v<-.95),"the unified skin must include the complete head and muzzle");
assert.ok(bodyMesh.vertices.some((v,i)=>i%3===1&&v<-.25),"the unified skin must include the lower paws");

const topology=analyzeTriangleMesh(bodyMesh);

assert.equal(topology.components,1,"the merged rabbit body must be one connected surface, not disconnected anatomical islands");
assert.equal(topology.boundaryEdges,0,"the merged rabbit skin must have no open boundary edges");
assert.equal(topology.nonManifoldEdges,0,"the merged rabbit skin must not contain non-manifold edges");
assert.equal(topology.degenerateTriangles,0,"the merged rabbit skin must not contain zero-area triangles");

const restRig=buildRabbitCharacter({tick:0,player:{facing:"right",jumping:false}}).rig;
const bindDeltas=analyzeRabbitSkinBind(restRig);
assert.equal(bindDeltas.length,RABBIT_MERGED_SKIN_PARTS.length,"every merged anatomical part must have a skin bind matrix");
assert.ok(bindDeltas.every(item=>!item.missing&&item.delta<.00001),"every anatomical joint must invert its rest bind matrix accurately");
const skinDeformer=buildRabbitSkinDeformer(bodyMesh,restRig);
const restSkin=skinDeformer(restRig);
const restVertices=restSkin.vertices.slice();
assert.equal(restSkin.vertices.length,bodyMesh.vertices.length,"skinning must preserve the complete continuous surface vertex count");
assert.equal(restSkin.normals.length,bodyMesh.normals.length,"skinning must update the surface normals with the vertices");
let maxRestDelta=0;for(let i=0;i<bodyMesh.vertices.length;i++)maxRestDelta=Math.max(maxRestDelta,Math.abs(restSkin.vertices[i]-bodyMesh.vertices[i]));assert.ok(maxRestDelta<.0001,"zero pose must preserve the rest surface");
assert.ok([...restSkin.vertices,...restSkin.normals].every(Number.isFinite),"skinned surface must remain finite");
for(let i=0;i<restSkin.normals.length;i+=3)assert.ok(Math.abs(Math.hypot(restSkin.normals[i],restSkin.normals[i+1],restSkin.normals[i+2])-1)<.002,"deformed normals must remain normalized");
assert.ok(rendererSource.includes("buildRabbitSkinDeformer")&&rendererSource.includes("bufferSubData"),"renderer must upload the deformed body surface each frame");
assert.ok(rendererSource.includes("normalDeltas[j]=invertSkinMatrix(deltas[j])")&&rendererSource.includes("normal[0]*nx+normal[1]*ny+normal[2]*nz"),"skinned normals must use each joint's inverse-transpose deformation matrix");
const scaledPose=character.rig.map(bone=>({...bone,transform:{...bone.transform,scale:bone.transform.scale.map((v,i)=>bone.name==="upper_arm_left"?v*[1.35,.72,1.1][i]:v)}}));
const scaledSkin=skinDeformer(scaledPose);
assert.ok([...scaledSkin.vertices,...scaledSkin.normals].every(Number.isFinite),"non-uniformly scaled joints must not create invalid surface data");
for(let i=0;i<scaledSkin.normals.length;i+=3)assert.ok(Math.abs(Math.hypot(scaledSkin.normals[i],scaledSkin.normals[i+1],scaledSkin.normals[i+2])-1)<.002,"inverse-transpose normals must remain normalized after non-uniform scaling");
for(let tick=0;tick<96;tick+=4){
 const pose=buildRabbitCharacter({tick,player:{facing:tick%8===0?"left":"right",jumping:tick%12<4}});
 const sample=skinDeformer(pose.rig);
 assert.ok([...sample.vertices,...sample.normals].every(Number.isFinite),"motion sweep at tick "+tick+" must keep the continuous skin finite");
 for(let i=0;i<sample.normals.length;i+=3)assert.ok(Math.abs(Math.hypot(sample.normals[i],sample.normals[i+1],sample.normals[i+2])-1)<.002,"motion sweep normals must stay normalized at tick "+tick);
}

assert.ok(bodyMesh.vertices.length>1500,"merged body skin must contain a real triangulated 3D surface");
assert.ok(bodyMesh.vertices.length/3<10000,"full rabbit skin must stay within a mobile-friendly vertex budget");
assert.equal(bodyMesh.vertices.length%3,0,"indexed skin positions must contain complete XYZ vertices");
assert.equal(bodyMesh.indices.length%3,0,"indexed skin must contain complete triangles");
assert.ok(bodyMesh.indices.length>bodyMesh.vertices.length/3,"shared indices must reuse vertices across triangles");
assert.ok(bodyMesh.indices instanceof Uint16Array&&bodyMesh.indices.every(index=>index<bodyMesh.vertices.length/3),"mobile WebGL 1 rendering must use valid 16-bit mesh indices");
assert.equal(bodyMesh.uvs.length/2,bodyMesh.vertices.length/3,"body skin must have one UV per vertex");
assert.equal(bodyMesh.colors.length/3,bodyMesh.vertices.length/3,"unified skin must carry a color for every surface vertex");
assert.ok([...bodyMesh.vertices,...bodyMesh.uvs,...bodyMesh.colors].every(Number.isFinite),"body skin vertices, UVs and colors must be finite");
assert.ok(bodyMesh.colors.some((v,i)=>i%3===0&&v>.98),"muzzle, paws and tail must retain their cream material on the unified skin");
assert.ok(bodyMesh.vertices.some(v=>v<-.3)&&bodyMesh.vertices.some(v=>v>.3),"body skin must span both sides of the torso");
assert.ok(bodyMesh.vertices.some((v,i)=>i%3===1&&v<0),"unified skin must extend below the pelvis into the upper hind legs");
const hop=buildRabbitCharacter({tick:8,player:{facing:"right",jumping:true}});
const movingSkin=skinDeformer(hop.rig);
assert.ok(movingSkin.vertices.some((v,i)=>Math.abs(v-restVertices[i])>.0005),"joint pose must deform the continuous body surface");
const movedRegion=predicate=>{for(let i=0;i<restVertices.length;i+=3){const p=[restVertices[i],restVertices[i+1],restVertices[i+2]];if(predicate(p)&&Math.hypot(movingSkin.vertices[i]-p[0],movingSkin.vertices[i+1]-p[1],movingSkin.vertices[i+2]-p[2])>.001)return true}return false};
assert.ok(movedRegion(p=>p[1]>.82&&p[2]<-.55&&Math.abs(p[0])<.30),"ear surfaces must follow their animated joints");
assert.ok(movedRegion(p=>p[2]>.28&&Math.abs(p[0])<.20),"tail surface must follow its wagging joint");

assert.strictEqual(movingSkin.vertices,restSkin.vertices,"mobile renderer must reuse the skinned vertex buffer instead of allocating every frame");
assert.ok(movingSkin.vertices.every(Number.isFinite),"joint deformation must not create invalid vertices");

const hopStrokes=toLiitutauluStrokes(hop);
assert.notDeepEqual(hop.rig.find(b=>b.name==="root").transform.position,character.rig.find(b=>b.name==="root").transform.position,"jump pose must be reflected in shared root rig");
assert.notDeepEqual(hopStrokes.find(s=>s.jointName==="head").points,strokes.find(s=>s.jointName==="head").points,"game jump pose must export to editable library geometry");
const idleAgain=buildRabbitCharacter(state);
assert.deepEqual(toLiitutauluStrokes(idleAgain),strokes,"export must be deterministic");
const cityContext={window:{},crypto};
vm.runInNewContext(fs.readFileSync("board-source/board/liitutaulu/city-d06.js","utf8"),cityContext);
const native=cityContext.window.AstralCity.geometry(strokes,character.name);
assert.equal(native.length,strokes.length,"Liitutaulu must retain every body part");
for(let i=0;i<native.length;i++){
 assert.equal(native[i].sourceCharacterId,strokes[i].sourceId,"native geometry retains source joint id");
 assert.equal(native[i].jointName,strokes[i].jointName);
 assert.equal(native[i].material,strokes[i].material);
}
const secondImport=cityContext.window.AstralCity.geometry(native,character.name);
for(let i=0;i<secondImport.length;i++)assert.equal(secondImport[i].sourceCharacterId,strokes[i].sourceId,"re-import must preserve original joint id");
const storage=new Map([["astral.character.library.rabbit.v1",JSON.stringify({schema:RABBIT_CHARACTER_SCHEMA,id:RABBIT_CHARACTER_ID,strokes})]]);
const libraryContext={window:{},document:{readyState:"loading",addEventListener(){}},
 localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)},
 console,URL,Blob,setTimeout(){}};
vm.runInNewContext(fs.readFileSync("board-source/board/liitutaulu/d16zk-project-library.js","utf8"),libraryContext);
const projectLibrary=libraryContext.window.AstralProjectLibraryD16ZK;
assert.ok(projectLibrary.keys().includes("astral.character.library.rabbit.v1"),"Astral project snapshots must include the rabbit character library");
assert.equal(JSON.parse(projectLibrary.snapshot()["astral.character.library.rabbit.v1"]).id,RABBIT_CHARACTER_ID,"saved rabbit must survive project snapshot and restore/export");
const gameParts=toGameRabbitParts({schema:RABBIT_LIBRARY_KEY,strokes:native});
assert.equal(gameParts.length,strokes.length,"game adapter must preserve every Liitutaulu-native body part");
assert.ok(gameParts.every(p=>p.position.length===3&&p.scale.length===3&&p.scale.every(v=>v>0)),"edited parts must become valid game-local ellipsoids");
assert.ok(gameParts.some(p=>p.name==="head"),"edited head must remain identifiable in game geometry");
for(const part of gameParts){
 const source=strokes.find(s=>s.jointName===part.jointName);
 assert.ok(source,"game adapter must preserve each source joint");
 assert.equal(part.parentJoint,source.parentJoint,"joint parent relationship must survive the Liitutaulu-to-game transfer");
 assert.equal(part.sourceCharacterId,source.sourceId,"stable source id must survive the round trip");
 assert.equal(part.material,source.material,"material identity must survive the round trip");
 assert.equal(part.libraryModel,RABBIT_CHARACTER_ID);
}
assert.deepEqual(readEditedRabbitParts(null),[],"game adapter must safely handle unavailable storage");
const editedStrokes=strokes.map(s=>({...s,points:s.points.map(p=>p.slice()),edges:s.edges.map(e=>e.slice())}));
const editedHead=editedStrokes.find(s=>s.jointName==="head");
editedHead.points=editedHead.points.map(p=>[p[0]+.12,p[1],p[2]]);
editedHead.material="rabbit-pink";editedHead.color="#e87991";
const editedMuzzle=editedStrokes.find(s=>s.jointName==="torso");
const muzzleCenter=[0,1,2].map(axis=>editedMuzzle.points.reduce((sum,p)=>sum+p[axis],0)/editedMuzzle.points.length);
editedMuzzle.points=editedMuzzle.points.map(p=>[muzzleCenter[0]+(p[0]-muzzleCenter[0])*10,p[1],p[2]]);
const editedParts=toGameRabbitParts({schema:RABBIT_LIBRARY_KEY,strokes:editedStrokes});
const baselineDirectParts=toGameRabbitParts({schema:RABBIT_LIBRARY_KEY,strokes});
const originalHead=baselineDirectParts.find(p=>p.jointName==="head"),changedHead=editedParts.find(p=>p.jointName==="head");
const originalMuzzle=baselineDirectParts.find(p=>p.jointName==="torso"),changedMuzzle=editedParts.find(p=>p.jointName==="torso");
assert.ok(changedHead.position[0]>originalHead.position[0]+.05,"moving the head in Liitutaulu must move the corresponding game joint");
assert.equal(changedHead.material,"rabbit-pink","material edits in Liitutaulu must reach the game character");
assert.ok(changedMuzzle.scale[0]>originalMuzzle.scale[0]*1.2,"scaling the torso width in Liitutaulu must change its game proportions");
const movedRig=buildGameRabbitRig({tick:0,player:{facing:"right",jumping:false}},editedParts);
assert.equal(movedRig.find(b=>b.name==="head").parent,character.rig.find(b=>b.name==="head").parent,"editing a joint must not break its parent relationship");
const animatedRig=buildGameRabbitRig({tick:0,player:{facing:"right",jumping:false}},gameParts);
assert.equal(animatedRig.length,character.rig.length,"edited character must retain the complete animation rig");
for(const bone of animatedRig){
 const source=character.rig.find(item=>item.name===bone.name);
 assert.equal(bone.parent,source.parent,"edited rig must retain the original parent hierarchy");
 const edited=gameParts.find(item=>item.jointName===bone.name);
 if(edited)assert.ok(bone.transform.scale.every(v=>Number.isFinite(v)&&v>0),"edited body-part proportions must produce valid local joint scales");
}
const mul=(a,b)=>{const o=new Float32Array(16);for(let col=0;col<4;col++)for(let row=0;row<4;row++)o[col*4+row]=a[row]*b[col*4]+a[4+row]*b[col*4+1]+a[8+row]*b[col*4+2]+a[12+row]*b[col*4+3];return o};
const world=new Map();
for(const bone of animatedRig){
 const local=composeRabbitTransform(bone.transform),jointLocal=bone.name==="root"?local:composeRabbitJointTransform(bone.transform),parent=bone.parent?world.get(bone.parent):new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
 world.set(bone.name,mul(parent,jointLocal));
 const edited=gameParts.find(item=>item.jointName===bone.name);
 if(edited){
  const m=world.get(bone.name),center=[m[12],m[13],m[14]];
  assert.ok(center.every((v,i)=>Math.abs(v-edited.position[i])<.001),`edited joint center mismatch for ${bone.name}: actual=${center.join(",")} expected=${edited.position.join(",")}`);
 }
}
const jumpRig=buildGameRabbitRig({tick:12,player:{facing:"right",jumping:true}},gameParts);
assert.ok(jumpRig.find(b=>b.name==="head").transform.scale.every(Number.isFinite),"edited head must remain valid in an animated pose");
assert.ok(jumpRig[0].transform.position[1]>animatedRig[0].transform.position[1],"edited rabbit must retain root jump motion");
const editedPacket={schema:RABBIT_LIBRARY_KEY,strokes};
const gameStorage={getItem:key=>key===RABBIT_LIBRARY_KEY?JSON.stringify(editedPacket):null};
const firstRead=readEditedRabbitParts(gameStorage);
assert.equal(firstRead.length,strokes.length,"game must read the Liitutaulu-saved character packet");
assert.equal(readEditedRabbitParts(gameStorage),firstRead,"unchanged saved geometry must reuse the cached game adapter result");
const custom=toLiitutauluStrokes(character,{scale:.5,origin:[1,2,3]});
assert.notDeepEqual(custom[0].points[0],strokes[0].points[0],"library placement options must apply");
const rabbitBridge=fs.readFileSync("board-source/board/liitutaulu/d16zr-rabbit-character.js","utf8");
assert.ok(rabbitBridge.includes("rotationInputs.map")&&rabbitBridge.includes("Rotation (degrees)"),"rabbit Liitutaulu editor must expose all three joint rotation axes");
console.log("Astral shared rabbit character tests passed");
