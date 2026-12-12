import assert from "node:assert/strict";
import test from "node:test";
import { createSenaatintoriDragonAdapter } from "./SenaatintoriDragonAdapter.mjs";

function mockBabylon() {
  const state={meshes:[],materials:[],lines:[]};
  class Mesh {
    constructor(name,scene){this.name=name;this.scene=scene;this.updates=[];state.meshes.push(this);}
    updateVerticesData(kind,data){this.updates.push({kind,data:data.slice()});}
    dispose(){this.disposed=true;}
  }
  class VertexData { applyToMesh(mesh,updatable){mesh.vertexData=this;mesh.updatable=updatable;} }
  class StandardMaterial { constructor(name){this.name=name;state.materials.push(this);} dispose(){this.disposed=true;} }
  class Vector3 { constructor(x,y,z){Object.assign(this,{x,y,z});} }
  class Color3 { constructor(r,g,b){Object.assign(this,{r,g,b});} }
  const MeshBuilder={CreateLineSystem(name,options,scene){
    if(options.instance){options.instance.lines=options.lines;return options.instance;}
    const mesh={name,scene,lines:options.lines,dispose(){this.disposed=true;}};
    state.lines.push(mesh);
    return mesh;
  }};
  return {api:{Mesh,VertexData,StandardMaterial,Vector3,Color3,MeshBuilder},state};
}
const part=(sourceId,color="#a0b0c0")=>({
  sourceId,libraryModel:"astral-test",name:sourceId,shape:"test",color,
  points:[[0,0,0],[1,0,0],[0,1,0]],edges:[[0,1],[1,2],[2,0]],
  skin:{kind:"solid",faces:[[0,1,2]]},
});

test("mounts the city and native dragon in one shared Babylon scene",()=>{
  const {api,state}=mockBabylon(),scene={};
  const city=part("senatintori:terrain"),dragon=part("dragon-instance:spine");
  const adapter=createSenaatintoriDragonAdapter({cityParts:[city],dragonParts:[dragon]});
  adapter.mount({scene,babylon:api});
  assert.equal(state.meshes.length,2);
  assert.ok(state.meshes.every(mesh=>mesh.scene===scene));
  assert.deepEqual(adapter.diagnostics(),{
    cityParts:1,dragonParts:1,materialCount:1,poseUpdates:0,animationFailed:false,animationError:null,sameScene:true,chunkVisibility:null,disposed:false,
  });
  adapter.unmount();
  assert.ok(state.meshes.every(mesh=>mesh.disposed));
});

test("updates only the dragon from the supplied native pose pipeline",()=>{
  const {api,state}=mockBabylon(),scene={};
  const city=part("senatintori:terrain"),dragon=part("dragon-instance:spine");
  const adapter=createSenaatintoriDragonAdapter({
    cityParts:[city],dragonParts:[dragon],
    poseAtTime:({elapsedSeconds,sourceParts})=>sourceParts.map(p=>({
      ...p,points:p.points.map(([x,y,z])=>[x,y+elapsedSeconds,z]),
    })),
  });
  adapter.mount({scene,babylon:api});
  assert.equal(adapter.update({deltaSeconds:0.1,elapsedSeconds:2}),true);
  const cityMesh=state.meshes.find(m=>m.name.includes("senatintori"));
  const dragonMesh=state.meshes.find(m=>m.name.includes("dragon-instance"));
  assert.equal(cityMesh.updates.length,0);
  assert.equal(dragonMesh.updates.length,3);
  assert.equal(adapter.diagnostics().poseUpdates,1);
  adapter.unmount();
});

test("applies chunk visibility on mount and when the camera moves",()=>{
  const {api,state}=mockBabylon(),scene={};
  const plazaPart={...part("senatintori:plaza-part"),chunk:"plaza",kind:"building"};
  const northPart={...part("senatintori:north-part"),chunk:"pohjoinen",kind:"building"};
  const preset={
    chunks:[
      {id:"plaza",bounds:{min:[-10,0,-10],max:[10,10,10]}},
      {id:"pohjoinen",bounds:{min:[-10,0,-300],max:[10,10,-290]}},
    ],
    parts:[plazaPart,northPart],
  };
  let camera=[0,5,0];
  const adapter=createSenaatintoriDragonAdapter({
    cityParts:[plazaPart,northPart],dragonParts:[part("dragon-instance:spine")],
    chunkVisibility:{preset,cameraPositionProvider:()=>camera},
  });
  adapter.mount({scene,babylon:api});
  const plazaMesh=state.meshes.find(m=>m.name.includes("plaza-part"));
  const northMesh=state.meshes.find(m=>m.name.includes("north-part"));
  assert.equal(plazaMesh.isVisible,true);
  assert.equal(northMesh.isVisible,false);
  assert.equal(adapter.diagnostics().chunkVisibility.hidden,1);
  camera=[0,5,-295];
  adapter.update({deltaSeconds:0.1,elapsedSeconds:1});
  assert.equal(northMesh.isVisible,true);
  assert.equal(plazaMesh.isVisible,false);
  assert.equal(adapter.diagnostics().chunkVisibility.hidden,1);
  assert.equal(adapter.diagnostics().chunkVisibility.states.pohjoinen,"full");
  assert.equal(adapter.diagnostics().chunkVisibility.states.plaza,"hidden");
  adapter.unmount();
});

test("ground parts get an emissive base so daylight shows on the ground",()=>{
  const {api,state}=mockBabylon(),scene={};
  const ground=part("senatintori:ground","#828486");
  const adapter=createSenaatintoriDragonAdapter({
    cityParts:[ground],dragonParts:[part("dragon-instance:spine")],
  });
  adapter.mount({scene,babylon:api});
  const groundMaterial=state.materials.find(m=>m.emissiveColor);
  assert.ok(groundMaterial, "a ground material carries an emissive colour");
  const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<0.001,`${actual} !== ${expected}`);
  close(groundMaterial.emissiveColor.r,130/255*0.30);
  close(groundMaterial.emissiveColor.g,132/255*0.30);
  close(groundMaterial.emissiveColor.b,134/255*0.30);
  close(groundMaterial.diffuseColor.r,130/255);
  adapter.unmount();
});

test("citySkipLines omits city line systems while the dragon keeps its lines",()=>{
  const {api,state}=mockBabylon(),scene={};
  const wire={...part("senatintori:wire"),points:[[0,0,0],[0,1,0]],edges:[[0,1]],skin:undefined};
  const dragon=part("dragon-instance:spine");
  const skipped=createSenaatintoriDragonAdapter({
    cityParts:[wire],dragonParts:[dragon],citySkipLines:true,
  });
  skipped.mount({scene,babylon:api});
  assert.equal(state.lines.length,0);
  skipped.unmount();
  const kept=createSenaatintoriDragonAdapter({
    cityParts:[wire],dragonParts:[dragon],
  });
  kept.mount({scene,babylon:api});
  assert.equal(state.lines.length,1);
  kept.unmount();
});

test("rejects duplicate source IDs across city and dragon",()=>{
  const shared=part("same-id");
  assert.throws(()=>createSenaatintoriDragonAdapter({
    cityParts:[shared],dragonParts:[shared],
  }),/Duplicate combined-scene sourceId/);
});


test("contains a dragon animation error without stopping the shared scene",()=>{
  const {api,state}=mockBabylon(),scene={};
  let reported=null;
  const adapter=createSenaatintoriDragonAdapter({
    cityParts:[part("senatintori:terrain")],
    dragonParts:[part("dragon-instance:spine")],
    poseAtTime(){throw new Error("invalid native pose");},
    onAnimationError(error){reported=error.message;},
  });
  adapter.mount({scene,babylon:api});
  assert.equal(adapter.update({deltaSeconds:0.1,elapsedSeconds:1}),false);
  assert.equal(adapter.update({deltaSeconds:0.1,elapsedSeconds:2}),false);
  assert.equal(reported,"invalid native pose");
  assert.equal(adapter.diagnostics().animationFailed,true);
  assert.equal(adapter.diagnostics().animationError,"invalid native pose");
  assert.ok(state.meshes.every(mesh=>!mesh.disposed));
  adapter.unmount();
});
