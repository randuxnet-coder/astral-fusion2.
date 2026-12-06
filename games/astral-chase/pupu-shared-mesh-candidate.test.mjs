import test from "node:test";
import assert from "node:assert/strict";
import { buildPupuSharedCandidate } from "./pupu-shared-mesh-candidate.mjs";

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
 assert.ok(result.packet.animationBindings.some(b=>b.clipId==="PUPU-ANIM-01"&&b.channel==="shoulder-L"&&b.jointId==="humerus-L"));
 assert.ok(result.packet.animationBindings.some(b=>b.clipId==="PUPU-ANIM-22"&&b.channel==="tail-root"&&b.jointId==="tail-base"));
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
