import test from "node:test";
import assert from "node:assert/strict";
import { triangleBudgetAtDistance, selectDistanceLod } from "./astral-distance-lod.mjs";

test("triangle budget follows inverse-square distance",()=>{
 const at10=triangleBudgetAtDistance({referenceTriangles:16000,referenceDistance:10,distance:10});
 const at20=triangleBudgetAtDistance({referenceTriangles:16000,referenceDistance:10,distance:20});
 const at40=triangleBudgetAtDistance({referenceTriangles:16000,referenceDistance:10,distance:40});
 assert.equal(at10.targetTriangles,16000);
 assert.equal(at20.targetTriangles,4000);
 assert.equal(at40.targetTriangles,1000);
});

test("distance LOD selects the highest available level within budget",()=>{
 const levels=[{triangles:16000,mesh:"high"},{triangles:4000,mesh:"mid"},{triangles:1000,mesh:"low"}];
 assert.equal(selectDistanceLod({levels,distance:20,referenceDistance:10,referenceTriangles:16000}).level.mesh,"mid");
 assert.equal(selectDistanceLod({levels,distance:40,referenceDistance:10,referenceTriangles:16000}).level.mesh,"low");
});

test("invalid inputs and empty levels fail closed",()=>{
 assert.equal(triangleBudgetAtDistance({referenceTriangles:0,referenceDistance:10,distance:10}).ok,false);
 assert.equal(selectDistanceLod({levels:[],distance:10,referenceDistance:10,referenceTriangles:100}).ok,false);
});

test("minimum triangle floor is respected",()=>{
 const result=triangleBudgetAtDistance({referenceTriangles:16000,referenceDistance:10,distance:1000,minimumTriangles:128});
 assert.equal(result.targetTriangles,128);
});
