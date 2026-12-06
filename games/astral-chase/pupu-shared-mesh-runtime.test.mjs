import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPupuRuntimePacket, packPupuRuntimePart, uploadPupuRuntimeMeshes,
  updatePupuRuntimeMeshes, disposePupuRuntimeMeshes,
  writePupuRuntimePacket, readPupuRuntimePacket, restorePupuRuntimePacket, PUPU_RUNTIME_PACKET_KEY, PUPU_RUNTIME_BACKUP_KEY,
  buildPupuBodyFromLibraryParts, buildPupuTextureMaterialsFromLibraryParts
} from "./pupu-shared-mesh-runtime.mjs";

const part = {
  id: "mesh-body", materialId: "fur", vertices: [[0,0,0],[1,0,0],[0,1,0]],
  normals: [[0,0,1],[0,0,1],[0,0,1]], triangles: [[0,1,2]],
  skinWeights: [[{jointId:"root",weight:1}],[{jointId:"root",weight:1}],[{jointId:"root",weight:1}]]
};
const packet = {rig:{joints:[{id:"root"}]},materials:[{id:"fur",baseColor:[.8,.7,.6,1]}],meshParts:[part]};
function mockGl() {
  let next=0;
  return {
    ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,DYNAMIC_DRAW:3,STATIC_DRAW:4,
    created:[],deleted:[],uploads:[],
    createBuffer(){const b={id:++next};this.created.push(b);return b;},
    bindBuffer(target,buffer){this.bound={target,buffer};},
    bufferData(target,data,usage){this.uploads.push({target,usage,length:data.length,buffer:this.bound?.buffer});},
    deleteBuffer(buffer){this.deleted.push(buffer);}
  };
}

test("runtime candidate builder rejects missing API and returns validated packet",()=>{
  assert.throws(()=>buildPupuRuntimePacket({},{}),/builder-missing/);
  const result=buildPupuRuntimePacket({body:{},skeleton:{},textureMaterials:{},furDetails:{},jointControls:[]},{
    build(source){assert.equal(source.resolution,.07);return{packet,validation:{ok:true,vertices:3}};}
  });
  assert.equal(result.packet,packet);
});

test("mesh packing creates finite interleaved vertices and indexed triangles",()=>{
  const packed=packPupuRuntimePart(part);
  assert.deepEqual([...packed.vertices],[0,0,0,0,0,1,1,0,0,0,0,1,0,1,0,0,0,1]);
  assert.deepEqual([...packed.indices],[0,1,2]);
  assert.equal(packed.count,3);
  assert.throws(()=>packPupuRuntimePart({...part,triangles:[[0,1,4]]}),/triangle-invalid/);
  assert.throws(()=>packPupuRuntimePart({...part,normals:[[0,0,1]]}),/shape-invalid/);
});

test("GPU upload and CPU skin updates preserve topology and dispose buffers",()=>{
  const gl=mockGl();
  const meshes=uploadPupuRuntimeMeshes(gl,packet);
  assert.equal(meshes.length,1);
  assert.equal(meshes[0].count,3);
  const updated=updatePupuRuntimeMeshes(gl,meshes,packet,{},{ 
    buildSkinMatrices(joints,pose){assert.equal(joints.length,1);return{root:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]};},
    deform(parts){return{vertices:3,meshParts:parts.map(p=>({...p,vertices:p.vertices.map(v=>[v[0]+.25,v[1],v[2]])}))};}
  });
  assert.equal(updated,3);
  assert.equal(gl.uploads.length,3);
  assert.equal(gl.uploads[0].usage,gl.DYNAMIC_DRAW);
  assert.equal(gl.uploads[1].usage,gl.STATIC_DRAW);
  assert.equal(gl.uploads[2].usage,gl.DYNAMIC_DRAW);
  disposePupuRuntimeMeshes(meshes);
  assert.equal(gl.deleted.length,2);
});

test("upload fails closed when material references are missing",()=>{
  const gl=mockGl();
  assert.throws(()=>uploadPupuRuntimeMeshes(gl,{...packet,materials:[]}),/material-missing/);
});

test("shared packet save is validated, read back and preserves a rollback copy",()=>{
  const values=new Map();
  const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
  const validate=value=>({ok:value?.schema==="shared-pupu",errors:[]});
  const first={schema:"shared-pupu",version:1};
  const second={schema:"shared-pupu",version:2};
  assert.equal(writePupuRuntimePacket(storage,first,validate).ok,true);
  assert.equal(readPupuRuntimePacket(storage,validate).packet.version,1);
  assert.equal(writePupuRuntimePacket(storage,second,validate).backup,true);
  assert.equal(readPupuRuntimePacket(storage,validate).packet.version,2);
  assert.equal(JSON.parse(storage.getItem(PUPU_RUNTIME_BACKUP_KEY)).version,1);
  assert.equal(JSON.parse(storage.getItem(PUPU_RUNTIME_PACKET_KEY)).version,2);
  assert.throws(()=>writePupuRuntimePacket(storage,{schema:"bad"},validate),/packet-invalid/);
});

test("rollback restores the previous validated mesh packet and swaps the backup",()=>{
  const values=new Map();
  const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
  const validate=value=>({ok:value?.schema==="shared-pupu",errors:[]});
  writePupuRuntimePacket(storage,{schema:"shared-pupu",version:1},validate);
  writePupuRuntimePacket(storage,{schema:"shared-pupu",version:2},validate);
  const restored=restorePupuRuntimePacket(storage,validate);
  assert.equal(restored.ok,true);
  assert.equal(readPupuRuntimePacket(storage,validate).packet.version,1);
  assert.equal(JSON.parse(storage.getItem(PUPU_RUNTIME_BACKUP_KEY)).version,2);
  assert.equal(restorePupuRuntimePacket({getItem:()=>null,setItem(){},removeItem(){}},validate).reason,"rollback-not-available");
});

test("edited Liitutaulu rabbit library parts adapt to shared Pupu source surfaces",()=>{
  const parts=Array.from({length:30},(_,index)=>({
    name:"part-"+index,material:index===0?"rabbit-fur":index===1?"rabbit-cream":index===2?"rabbit-pink":index===3?"rabbit-dark":"rabbit-white",
    color:index===0?"#c8b9a2":index===1?"#f5e8d8":index===2?"#df8da1":index===3?"#302a29":"#ffffff",
    center:[index*.01,.5,index*.02],radii:[.1,.08,.12],
    basis:[[1,0,0],[0,1,0],[0,0,1]],
    sourceStroke:{name:index===2?"inner ear":"part",sourceId:"astral-rabbit-01:"+index}
  }));
  const body=buildPupuBodyFromLibraryParts(parts);
  assert.equal(body.surfaceParts.length,30);
  assert.equal(body.surfaceParts[0].pupuMaterial,"fur");
  assert.equal(body.surfaceParts[1].pupuMaterial,"furLight");
  assert.equal(body.surfaceParts[2].pupuMaterial,"inner-ear");
  assert.equal(body.surfaceParts[4].pupuMaterial,"highlight");
  assert.equal(body.surfaceParts[0].points.length,48);
  assert.equal(body.surfaceParts[0].edges.length,48);
  assert.ok(body.surfaceParts.every(part=>part.points.every(p=>p.every(Number.isFinite))));
  const materials=buildPupuTextureMaterialsFromLibraryParts({
    fur:{base:"#ffffff"},furLight:{base:"#eeeeee"},"inner-ear":{base:"#ff00ff"},nose:{base:"#ff00ff"},eye:{base:"#111111"}
  },parts);
  assert.equal(materials.fur.base,"#c8b9a2");
  assert.equal(materials.furLight.base,"#f5e8d8");
  assert.equal(materials["inner-ear"].base,"#df8da1");
  assert.equal(materials.highlight.base,"#ffffff");
  assert.throws(()=>buildPupuBodyFromLibraryParts(parts.slice(0,5)),/part-count-invalid/);
});
