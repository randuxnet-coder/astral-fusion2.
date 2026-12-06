import test from "node:test";
import assert from "node:assert/strict";
import { createCanonicalFoxLibraryPacket } from "./fox-gallery-audit.mjs";
import { buildFoxSharedCharacterPacket } from "./fox-shared-character-adapter.mjs";
import {
  sampleSharedCharacterClip,buildSharedCharacterSkinMatrices,
  deformSharedCharacterMesh,evaluateSharedCharacterAnimation
} from "./shared-character-animation-runtime.mjs";

const packet=()=>buildFoxSharedCharacterPacket(createCanonicalFoxLibraryPacket()).packet;
const maxDelta=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));

test("Fox idle bind sample produces identity skin matrices and preserves the source mesh",()=>{
  const model=packet(),pose=sampleSharedCharacterClip(model,"fox-idle",0);
  const matrices=buildSharedCharacterSkinMatrices(model,pose);
  for(const joint of model.rig.joints){
    const matrix=matrices.get(joint.id);
    assert.ok(matrix);
    assert.ok(maxDelta(matrix,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])<2e-4,joint.id);
  }
  const before=model.meshParts[0].vertices[0].slice();
  const result=deformSharedCharacterMesh(model,matrices);
  assert.ok(maxDelta(result.meshParts[0].vertices[0],before)<2e-4);
  assert.deepEqual(model.meshParts[0].vertices[0],before,"bind-pose evaluation must not mutate source mesh");
});

test("Fox walk clip evaluates through hierarchy and deforms mesh vertices",()=>{
  const model=packet(),result=evaluateSharedCharacterAnimation(model,"fox-walk",30);
  assert.equal(result.pose.clipId,"fox-walk");
  assert.equal(result.meshParts.length,model.meshParts.length);
  const before=model.meshParts.flatMap(part=>part.vertices);
  const after=result.meshParts.flatMap(part=>part.vertices);
  let changed=0;
  for(let i=0;i<before.length;i++)if(maxDelta(before[i],after[i])>1e-4)changed++;
  assert.ok(changed>0,"walk pose should deform vertices");
  for(const part of result.meshParts){
    assert.ok(part.vertices.every(point=>point.every(Number.isFinite)));
    assert.ok(part.normals.every(normal=>normal.every(Number.isFinite)));
  }
});

test("shared animation runtime rejects missing clips and missing skin matrices",()=>{
  const model=packet();
  assert.throws(()=>sampleSharedCharacterClip(model,"missing-clip",0),/shared-animation-clip-invalid/);
  const pose=sampleSharedCharacterClip(model,"fox-idle",0);
  const matrices=buildSharedCharacterSkinMatrices(model,pose);
  matrices.delete(model.rig.joints[0].id);
  assert.throws(()=>deformSharedCharacterMesh(model,matrices),/shared-character-skin-matrix-missing/);
});

test("shared animation runtime interpolates between keyframes and wraps locomotion clips",()=>{
  const model=packet();
  const middle=sampleSharedCharacterClip(model,"fox-walk",7.5);
  const wrapped=sampleSharedCharacterClip(model,"fox-walk",127.5);
  assert.equal(middle.tick,7.5);
  assert.equal(wrapped.tick,7.5);
  const id=model.rig.joints[0].id;
  assert.deepEqual(middle.joints[id],wrapped.joints[id]);
});
