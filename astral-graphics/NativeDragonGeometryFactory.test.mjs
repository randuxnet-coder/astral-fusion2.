import assert from "node:assert/strict";
import test from "node:test";
import { computeAstralDragonPrimitive } from "./NativeDragonGeometryFactory.mjs";

const A=[-0.39,0.02,0],B=[0.25,0.02,0];

test("matches the original Astral sphere, cylinder and cone primitive topology",()=>{
  const sphere=computeAstralDragonPrimitive("sphere",A,B,0.45);
  const cylinder=computeAstralDragonPrimitive("cylinder",A,B,0.16);
  const cone=computeAstralDragonPrimitive("cone",A,B,0.32);
  assert.equal(sphere.points.length,120);
  assert.equal(sphere.edges.length,120);
  assert.equal(cylinder.points.length,50);
  assert.equal(cylinder.edges.length,81);
  assert.equal(cone.points.length,26);
  assert.equal(cone.edges.length,53);
  for(const geometry of [sphere,cylinder,cone]){
    assert.ok(geometry.points.every(p=>p.length===3&&p.every(Number.isFinite)));
    assert.ok(geometry.edges.every(([a,b])=>Number.isInteger(a)&&Number.isInteger(b)&&a!==b));
  }
});

test("cylinder and cone preserve native A/B anchors as the first points",()=>{
  for(const kind of ["cylinder","cone"]){
    const geometry=computeAstralDragonPrimitive(kind,A,B,0.4);
    assert.deepEqual(geometry.points[0],A);
    assert.deepEqual(geometry.points[1],B);
  }
});

test("rejects unsupported shapes, invalid anchors and degenerate lengths",()=>{
  assert.equal(computeAstralDragonPrimitive("torus",A,B),null);
  assert.equal(computeAstralDragonPrimitive("sphere",A,[0.25,0.02]),null);
  assert.equal(computeAstralDragonPrimitive("cone",A,A),null);
  assert.equal(computeAstralDragonPrimitive("cylinder",A,[NaN,0,0]),null);
});
