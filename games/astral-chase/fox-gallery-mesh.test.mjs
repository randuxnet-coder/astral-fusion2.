import test from "node:test";
import assert from "node:assert/strict";
import { createCanonicalFoxLibraryPacket, auditFoxGallerySourcePacket } from "./fox-gallery-audit.mjs";
import { triangulateFoxLibraryPacket } from "./fox-gallery-mesh.mjs";

test("Fox XYZ parts become indexed triangle surfaces while editable source data is retained", () => {
  const source=createCanonicalFoxLibraryPacket(),built=triangulateFoxLibraryPacket(source),audit=auditFoxGallerySourcePacket(built);
  assert.equal(audit.ok,true,audit.errors.join(","));
  assert.equal(audit.registrationReady,true);
  assert.equal(built.meshBuild.triangleParts,source.strokes.length);
  assert.ok(built.meshBuild.triangleCount>source.strokes.length*100);
  for(let i=0;i<source.strokes.length;i++){
    const before=source.strokes[i],after=built.strokes[i];
    assert.deepEqual(after.points,before.points);
    assert.deepEqual(after.edges,before.edges);
    assert.equal(after.jointName,before.jointName);
    assert.equal(after.parentJoint,before.parentJoint);
    assert.equal(after.material,before.material);
    assert.ok(after.surfaceVertices.length>100);
    assert.ok(after.triangles.length>100);
    assert.equal(after.normals.length,after.surfaceVertices.length);
    assert.equal(after.uvs.length,after.surfaceVertices.length);
    assert.equal(after.surfaceFrame.center.length,3);
    assert.equal(after.surfaceFrame.axes.length,3);
    assert.equal(after.surfaceFrame.radii.length,3);
    for(const axis of after.surfaceFrame.axes)assert.ok(Math.abs(Math.hypot(...axis)-1)<1e-5);
  }
});

test("edited Fox XYZ coordinates alter generated surface geometry", () => {
  const packet=createCanonicalFoxLibraryPacket();
  const part=packet.strokes[0];
  const before=triangulateFoxLibraryPacket(packet).strokes[0].surfaceVertices;
  part.points=part.points.map(p=>[p[0]+.37,p[1]-.12,p[2]+.21]);
  const after=triangulateFoxLibraryPacket(packet).strokes[0].surfaceVertices;
  const center=points=>points.reduce((sum,p)=>sum.map((v,i)=>v+p[i]/points.length),[0,0,0]);
  const a=center(before),b=center(after);
  assert.ok(Math.hypot(b[0]-a[0]-.37,b[1]-a[1]+.12,b[2]-a[2]-.21)<1e-5);
});

test("Fox mesh builder rejects non-finite and degenerate source geometry", () => {
  const packet=createCanonicalFoxLibraryPacket();
  packet.strokes[0].points[0][1]=Infinity;
  assert.throws(()=>triangulateFoxLibraryPacket(packet),/fox-source-points-invalid/);
  const degenerate=createCanonicalFoxLibraryPacket();
  degenerate.strokes[0].points=degenerate.strokes[0].points.map(()=>[1,1,1]);
  assert.throws(()=>triangulateFoxLibraryPacket(degenerate),/fox-source-degenerate-part/);
});
