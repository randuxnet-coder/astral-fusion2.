import test from "node:test";
import assert from "node:assert/strict";
import { createCanonicalFoxLibraryPacket } from "./fox-gallery-audit.mjs";
import { buildFoxSharedCharacterPacket } from "./fox-shared-character-adapter.mjs";
import { validateSharedCharacterPacket } from "./shared-character-contract.mjs";

test("adapts the canonical Fox source into a validated shared mesh and rig packet",()=>{
  const source=createCanonicalFoxLibraryPacket();
  const result=buildFoxSharedCharacterPacket(source);
  assert.equal(result.validation.ok,true,result.validation.errors.join(","));
  assert.equal(validateSharedCharacterPacket(result.packet).ok,true);
  assert.equal(result.packet.characterId,"astral-kettu");
  assert.equal(result.packet.meshParts.length,source.strokes.length);
  assert.ok(result.packet.rig.joints.length>40);
  assert.equal(result.packet.materials.length,6);
  assert.ok(result.packet.animationBindings.length>0);
  assert.equal(result.animationReady,true);
  assert.equal(result.animationDataReady,true);
  assert.equal(result.runtimeAnimationReady,false);
  assert.equal(result.packet.animationMetadata.status,"procedural-sampled");
  assert.ok(result.packet.animationClips.some(clip=>clip.id==="fox-walk"));
  assert.ok(result.packet.animationClips.some(clip=>clip.id==="fox-run"));
  assert.ok(result.packet.animationClips.some(clip=>clip.id==="fox-jump"));
  assert.ok(result.packet.animationClips.some(clip=>clip.id==="fox-eat"));
  const idleStart=result.packet.animationClips.find(clip=>clip.id==="fox-idle").keyframes[0];
  for(const pose of idleStart.joints){
    const bind=result.packet.rig.joints.find(joint=>joint.id===pose.jointId);
    for(let axis=0;axis<3;axis++)assert.ok(Math.abs(pose.translation[axis]-bind.bindPosition[axis])<1e-4);
    const dot=Math.abs(pose.rotation.reduce((sum,value,i)=>sum+value*bind.bindRotation[i],0));
    assert.ok(Math.abs(dot-1)<1e-4,"neutral sample must reproduce bind rotation: "+pose.jointId);
  }
  for(const clip of result.packet.animationClips){
    assert.ok(clip.keyframes.length>=1);
    for(const frame of clip.keyframes){
      assert.equal(frame.joints.length,result.packet.rig.joints.length);
      for(const pose of frame.joints){
        assert.equal(pose.translation.length,3);
        assert.equal(pose.rotation.length,4);
        assert.ok(Math.abs(Math.hypot(...pose.rotation)-1)<1e-4);
        assert.equal(pose.scale.length,3);
      }
    }
  }
  assert.equal(result.packet.editableSource.parts.length,source.strokes.length);
  assert.equal(result.bindPoseReady,true);
  for(const joint of result.packet.rig.joints){
    assert.equal(joint.bindWorldMatrix.length,16);
    assert.equal(joint.inverseBindMatrix.length,16);
    assert.equal(joint.bindLocalMatrix.length,16);
    const q=joint.bindRotation;
    assert.ok(Math.abs(Math.hypot(...q)-1)<1e-4);
    const product=Array(16).fill(0),a=joint.inverseBindMatrix,b=joint.bindWorldMatrix;
    for(let c=0;c<4;c++)for(let r=0;r<4;r++)
      product[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];
    for(let i=0;i<16;i++)assert.ok(Math.abs(product[i]-(i%5===0?1:0))<1e-4, joint.id+" inverse bind mismatch at "+i);
  }
  for(const part of result.packet.meshParts){
    assert.ok(part.vertices.length>50);
    assert.ok(part.triangles.length>50);
    assert.equal(part.normals.length,part.vertices.length);
    assert.equal(part.uvs.length,part.vertices.length);
    assert.equal(part.skinWeights.length,part.vertices.length);
    for(const weights of part.skinWeights){
      assert.ok(weights.length>=1&&weights.length<=2);
      assert.ok(Math.abs(weights.reduce((sum,item)=>sum+item.weight,0)-1)<1e-4);
    }
  }
});

test("saved Liitutaulu XYZ edits change the shared Fox mesh and remain in editable provenance",()=>{
  const source=createCanonicalFoxLibraryPacket();
  const edited=structuredClone(source);
  const target=edited.strokes.find(part=>part.jointName==="head");
  target.points=target.points.map(p=>[p[0]+.21,p[1]-.08,p[2]+.13]);
  const before=buildFoxSharedCharacterPacket(source).packet;
  const after=buildFoxSharedCharacterPacket(edited).packet;
  const beforePart=before.meshParts.find(part=>part.sourceJointName==="head");
  const afterPart=after.meshParts.find(part=>part.sourceJointName==="head");
  const centroid=vertices=>vertices.reduce((sum,p)=>sum.map((v,i)=>v+p[i]/vertices.length),[0,0,0]);
  const a=centroid(beforePart.vertices),b=centroid(afterPart.vertices);
  assert.ok(Math.hypot(b[0]-a[0]-.21,b[1]-a[1]+.08,b[2]-a[2]-.13)<1e-4);
  const savedPoints=after.editableSource.parts.find(part=>part.jointName==="head").points;
  assert.equal(savedPoints.length,target.points.length);
  for(let i=0;i<savedPoints.length;i++)for(let axis=0;axis<3;axis++)assert.ok(Math.abs(savedPoints[i][axis]-target.points[i][axis])<1e-5);
  assert.notEqual(after.source.checksum,before.source.checksum);
});

test("rejects invalid Fox source geometry before creating a shared candidate packet",()=>{
  const source=createCanonicalFoxLibraryPacket();
  source.strokes[0].points[0][0]=Number.NaN;
  assert.throws(()=>buildFoxSharedCharacterPacket(source),/fox-library-source-invalid/);
});

test("shared Fox packet stays below the contract size limit",()=>{
  const result=buildFoxSharedCharacterPacket(createCanonicalFoxLibraryPacket());
  assert.ok(result.validation.bytes<1_500_000, "packet bytes: "+result.validation.bytes);
});
