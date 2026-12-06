import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createHash } from "node:crypto";
import { buildPupuSharedCandidate, deformSharedMeshParts, buildSharedSkinMatrices, buildSharedAnimationPoseChannels } from "./pupu-shared-mesh-candidate.mjs";
import { toLiitutauluStrokes } from "./rabbit-character.mjs";
import { toGameCharacterParts } from "./shared-character-bridge.mjs";
import { buildPupuBodyFromLibraryParts, buildPupuTextureMaterialsFromLibraryParts } from "./pupu-shared-mesh-runtime.mjs";

const fixture=()=>({
 body:{surfaceParts:[
  {name:"body",pupuMaterial:"fur",pupuTextureFrame:{center:[0,0,0],radii:[.3,.24,.42],basis:[[1,0,0],[0,1,0],[0,0,1]]},points:Array.from({length:16},(_,i)=>[.3*Math.cos(i*Math.PI/8),.24*Math.sin(i*Math.PI/8),.42*Math.sin(i*Math.PI/8)]),edges:[]},
  {name:"whisker",pupuMaterial:"whisker",metadata:{role:"pupu-whisker"},points:[[.2,.1,.2],[.4,.1,.2]],edges:[[0,1]]}
 ]},
 skeleton:{bones:[
  {id:"root",parent:null,start:[0,0,0],end:[0,0,.2]},
  {id:"thoracic-spine",parent:"root",start:[0,0,.2],end:[0,0,.3]},
  {id:"humerus-L",parent:"thoracic-spine",start:[0,0,.3],end:[.1,0,.3]},
  {id:"tail-base",parent:"root",start:[0,0,0],end:[0,0,-.2]}
 ]},
 textureMaterials:{
  fur:{base:"#e9e4d7",roughness:.92,pattern:"short-fur"},
  whisker:{base:"#c9d4d2",roughness:.7,pattern:"smooth"}
 }
});

test("Pupu candidate creates a closed continuous triangle surface and tube whiskers",()=>{
 const f=fixture(),result=buildPupuSharedCandidate({...f,resolution:.055,sourceChecksum:"sha256:test-fixture"});
 assert.equal(result.validation.ok,true);
 assert.ok(result.validation.vertices>100);
 assert.ok(result.validation.meshParts>=2);
 assert.equal(result.validation.whiskersIncluded,true);
 const rig=result.packet.rig.joints;
 assert.ok(Math.abs(rig[0].bindRotation[0]-Math.SQRT1_2)<1e-6,"root bone orientation must follow its XYZ axis");
 assert.ok(Math.abs(rig[1].bindPosition[1]-.2)<1e-6,"child bind position must be parent-local");
 const core=result.packet.meshParts.find(p=>p.id.startsWith("pupu-core-"));
 assert.ok(core);
 const edges=new Map();
 for(const tri of core.triangles)for(let i=0;i<3;i++){
  const a=tri[i],b=tri[(i+1)%3],key=a<b?a+":"+b:b+":"+a;
  edges.set(key,(edges.get(key)||0)+1);
 }
 assert.ok([...edges.values()].every(count=>count===2),"core surface must have no open edges");
});

test("Pupu candidate is deterministic and does not mutate Liitutaulu sources",()=>{
 const f=fixture(),before=JSON.stringify(f);
 const a=buildPupuSharedCandidate({...f,resolution:.06,sourceChecksum:"sha256:test-fixture"});
 const b=buildPupuSharedCandidate({...f,resolution:.06,sourceChecksum:"sha256:test-fixture"});
 assert.equal(JSON.stringify(a.packet),JSON.stringify(b.packet));
 assert.equal(JSON.stringify(f),before);
});

test("Pupu candidate refuses missing rig parents and unsafe grid settings",()=>{
 const f=fixture();
 f.skeleton.bones[1].parent="missing";
 assert.throws(()=>buildPupuSharedCandidate({...f,resolution:.06}),/pupu-missing-bone-parent/);
 assert.throws(()=>buildPupuSharedCandidate({...fixture(),resolution:.01}),/pupu-resolution-out-of-range/);
});


test("real PUPU-01/03/07 source builds a contract-valid candidate without changing source",()=>{
 const files=[
  "board-source/board/liitutaulu/pupu-skeleton01.js",
  "board-source/board/liitutaulu/pupu-rig02.js",
  "board-source/board/liitutaulu/pupu-body03.js",
  "board-source/board/liitutaulu/pupu-animation01.js",
  "board-source/board/liitutaulu/pupu-animation22.js",
  "board-source/board/liitutaulu/pupu-texture07.js",
  "board-source/board/liitutaulu/pupu-material04.js"
 ];
 const window={};
 const document={documentElement:{lang:"fi"},readyState:"loading",getElementById:()=>null,addEventListener:()=>{}};
 const context={window,document,setInterval:()=>0,clearInterval:()=>{},CustomEvent:class{}};
 const before=files.map(file=>fs.readFileSync(file,"utf8"));
 for(const source of before)vm.runInNewContext(source,context);
 const body=window.AstralPupuBody03.build();
 const skeleton=window.AstralPupuSkeleton01.build();
 const materials=window.AstralPupuTexture07.materials();
 const furDetails=window.AstralPupuMaterials04.build({body});
 const checksum=createHash("sha256").update(before.join("\n")).digest("hex");
 const jointControls=window.AstralPupuRig02.joints();
 const result=buildPupuSharedCandidate({body,skeleton,textureMaterials:materials,furDetails,jointControls,resolution:.07,sourceChecksum:"sha256:"+checksum});
 console.log("PUPU_CANDIDATE_STATS "+JSON.stringify(result.validation));
 assert.equal(result.validation.ok,true);
 assert.equal(result.validation.sourceParts,body.surfaceParts.length);
 assert.ok(result.validation.whiskersIncluded);
 assert.equal(result.validation.furStrands,furDetails.strands);
 assert.ok(result.validation.furStrands>0);
 assert.ok(result.packet.meshParts.some(part=>part.id.startsWith("pupu-fur-strands-")));
 assert.ok(result.validation.detailParts>0);
 assert.ok(result.packet.meshParts.some(part=>part.materialId==="pupu-paw"));
 assert.ok(result.packet.meshParts.some(part=>part.materialId==="pupu-eye"));
 assert.equal(result.packet.animationBindings.length,24);
 assert.ok(result.packet.animationBindings.some(binding=>binding.clipId==="PUPU-ANIM-01"&&binding.channel==="shoulder-L"&&binding.jointId==="scapula-L"));
 assert.ok(result.packet.animationBindings.some(binding=>binding.clipId==="PUPU-ANIM-22"&&binding.channel==="neck"&&binding.jointId==="cervical-spine"));
 assert.ok(result.packet.animationBindings.some(binding=>binding.clipId==="PUPU-ANIM-22"&&binding.channel==="tail-root"&&binding.jointId==="tail-base"));
 const walk=window.AstralPupuAnimation01.sample({time:.4,speed:2.5,maxSpeed:5.5});
 const walkPose=buildSharedAnimationPoseChannels(result.packet.animationBindings,{clipId:"PUPU-ANIM-01",angles:walk.angles});
 assert.equal(Object.keys(walkPose).length,12);
 const walkMatrices=buildSharedSkinMatrices(result.packet.rig.joints,walkPose);
 const walkMesh=deformSharedMeshParts(result.packet.meshParts,walkMatrices);
 const bindVertices=result.packet.meshParts.flatMap(part=>part.vertices);
 const walkVertices=walkMesh.meshParts.flatMap(part=>part.vertices);
 assert.ok(walkVertices.some((point,index)=>Math.hypot(...point.map((v,axis)=>v-bindVertices[index][axis]))>1e-4),
  "real PUPU-ANIM-01 sample must deform the source-driven shared mesh");
 const crawl=window.AstralPupuAnimation22.sample({time:.4,phase:"enter",progress:.5});
 const crawlPose=buildSharedAnimationPoseChannels(result.packet.animationBindings,{clipId:"PUPU-ANIM-22",angles:crawl.angles});
 assert.equal(Object.keys(crawlPose).length,12);
 const crawlMatrices=buildSharedSkinMatrices(result.packet.rig.joints,crawlPose);
 const crawlMesh=deformSharedMeshParts(result.packet.meshParts,crawlMatrices);
 assert.ok(crawlMesh.vertices>0);
 assert.ok(Number.isFinite(crawl.rootDrop));
});


test("shared mesh deformation applies weighted joint matrices without mutating bind mesh",()=>{
 const source=[{id:"triangle",vertices:[[1,2,3],[0,0,0],[-1,1,0]],normals:[[0,1,0],[0,1,0],[0,1,0]],
  skinWeights:Array.from({length:3},()=>[{jointId:"root",weight:1}]),triangles:[[0,1,2]]}];
 const before=JSON.stringify(source);
 const translate=[1,0,0,0,0,1,0,0,0,0,1,0,2,0,0,1];
 const result=deformSharedMeshParts(source,{root:translate});
 assert.deepEqual(result.meshParts[0].vertices,[[3,2,3],[2,0,0],[1,1,0]]);
 assert.deepEqual(result.meshParts[0].normals,[[0,1,0],[0,1,0],[0,1,0]]);
 assert.equal(result.vertices,3);
 assert.equal(JSON.stringify(source),before);
});

test("shared mesh deformation fails closed when an influence matrix is missing",()=>{
 const source=[{vertices:[[0,0,0]],skinWeights:[[{jointId:"missing",weight:1}]]}];
 assert.throws(()=>deformSharedMeshParts(source,{}),/shared-mesh-skin-matrix-missing/);
});


test("shared rig pose builder produces identity skin matrices in bind pose",()=>{
 const f=fixture(),candidate=buildPupuSharedCandidate({...f,resolution:.06,sourceChecksum:"sha256:pose-test"});
 const matrices=buildSharedSkinMatrices(candidate.packet.rig.joints);
 for(const matrix of Object.values(matrices)){
  assert.equal(matrix.length,16);
  const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  matrix.forEach((value,index)=>assert.ok(Math.abs(value-identity[index])<1e-5,`bind matrix element ${index}: ${value}`));
 }
});

test("shared rig pose builder rotates a child bone around its own bind pivot",()=>{
 const f=fixture(),candidate=buildPupuSharedCandidate({...f,resolution:.06,sourceChecksum:"sha256:pose-test"});
 const half=Math.SQRT1_2;
 const matrices=buildSharedSkinMatrices(candidate.packet.rig.joints,{
  "thoracic-spine":{rotation:[half,0,0,half]}
 });
 const mesh=[{id:"test-vertex",vertices:[[0,0,.4]],normals:[[0,1,0]],
  skinWeights:[[{jointId:"thoracic-spine",weight:1}]],triangles:[]}];
 const moved=deformSharedMeshParts(mesh,matrices).meshParts[0].vertices[0];
 assert.ok(Math.abs(moved[0])<1e-5);
 assert.ok(Math.abs(moved[1]+.2)<1e-5);
 assert.ok(Math.abs(moved[2]-.2)<1e-5);
});

test("shared rig pose builder rejects unknown joints and malformed rotations",()=>{
 const f=fixture(),candidate=buildPupuSharedCandidate({...f,resolution:.06,sourceChecksum:"sha256:pose-test"});
 assert.throws(()=>buildSharedSkinMatrices(candidate.packet.rig.joints,{"not-a-joint":{rotation:[0,0,0,1]}}),/shared-pose-joint-unknown/);
 assert.throws(()=>buildSharedSkinMatrices(candidate.packet.rig.joints,{root:{rotation:[0,0,0,0]}}),/shared-pose-quaternion-zero/);
});


test("source animation channel samples map to their actual world pivots",()=>{
 const f=fixture(),candidate=buildPupuSharedCandidate({...f,resolution:.06,sourceChecksum:"sha256:pose-test"});
 const pose=buildSharedSkinMatrices(candidate.packet.rig.joints,{
  "thoracic-spine":{axis:[1,0,0],pivot:[0,0,.2],angle:Math.PI/2}
 });
 const mesh=[{vertices:[[0,0,.4]],normals:[[0,1,0]],skinWeights:[[{jointId:"thoracic-spine",weight:1}]],triangles:[]}];
 const moved=deformSharedMeshParts(mesh,pose).meshParts[0].vertices[0];
 assert.ok(Math.abs(moved[0])<1e-5);
 assert.ok(Math.abs(moved[1]+.2)<1e-5);
 assert.ok(Math.abs(moved[2]-.2)<1e-5);
});

test("animation pose helper ignores root-only channels and filters by clip",()=>{
 const bindings=[
  {clipId:"walk",channel:"hip",jointId:"femur",axis:[0,0,1],pivot:[0,0,0]}
 ];
 const pose=buildSharedAnimationPoseChannels(bindings,{clipId:"walk",angles:{hip:.3,"body-bounce":.02}});
 assert.deepEqual(Object.keys(pose),["femur"]);
 assert.equal(pose.femur.angle,.3);
 assert.deepEqual(buildSharedAnimationPoseChannels(bindings,{clipId:"other",angles:{hip:.3}}),{});
});


test("edited Liitutaulu rabbit library can produce a valid animated shared mesh packet",()=>{
 const files=[
  "board-source/board/liitutaulu/pupu-skeleton01.js",
  "board-source/board/liitutaulu/pupu-rig02.js",
  "board-source/board/liitutaulu/pupu-animation01.js",
  "board-source/board/liitutaulu/pupu-animation22.js",
  "board-source/board/liitutaulu/pupu-texture07.js",
  "board-source/board/liitutaulu/pupu-material04.js"
 ];
 const window={};
 const document={documentElement:{lang:"fi"},readyState:"loading",getElementById:()=>null,addEventListener:()=>{}};
 const context={window,document,setInterval:()=>0,clearInterval:()=>{},CustomEvent:class{}};
 for(const file of files)vm.runInNewContext(fs.readFileSync(file,"utf8"),context);
 const originalStrokes=toLiitutauluStrokes();
 const original=toGameCharacterParts({schema:"astral.character.library.rabbit.v1",strokes:originalStrokes},"rabbit");
 assert.equal(original.ok,true);
 const strokes=toLiitutauluStrokes();
 strokes[0]={...strokes[0],points:strokes[0].points.map(point=>[point[0]+.08,point[1],point[2]])};
 const library={schema:"astral.character.library.rabbit.v1",version:2,updated:"2026-12-06T00:00:00.000Z",strokes};
 const converted=toGameCharacterParts(library,"rabbit");
 assert.equal(converted.ok,true,converted.errors?.join(","));
 assert.ok(converted.parts.length>=30);
 assert.notDeepEqual(converted.parts[0].center,original.parts[0].center,"edited Liitutaulu geometry must reach the game-space adapter");
 const body=buildPupuBodyFromLibraryParts(converted.parts);
 const skeleton=window.AstralPupuSkeleton01.build();
 const textureMaterials=buildPupuTextureMaterialsFromLibraryParts(window.AstralPupuTexture07.materials(),converted.parts);
 const furDetails=window.AstralPupuMaterials04.build({body});
 const result=buildPupuSharedCandidate({body,skeleton,textureMaterials,furDetails,jointControls:window.AstralPupuRig02.joints(),resolution:.07,sourceChecksum:"liitutaulu-library:test"});
 assert.equal(result.validation.ok,true,result.validation.errors?.join(","));
 assert.ok(result.validation.vertices>1000);
 assert.ok(result.packet.meshParts.some(part=>part.materialId==="pupu-highlight"));
 assert.equal(result.packet.animationBindings.length,24);
 const sample=window.AstralPupuAnimation01.sample({time:.5,speed:2.4,maxSpeed:5.5});
 const pose=buildSharedAnimationPoseChannels(result.packet.animationBindings,{clipId:"PUPU-ANIM-01",angles:sample.angles});
 const matrices=buildSharedSkinMatrices(result.packet.rig.joints,pose);
 const deformed=deformSharedMeshParts(result.packet.meshParts,matrices);
 assert.equal(deformed.vertices,result.validation.vertices);
});
