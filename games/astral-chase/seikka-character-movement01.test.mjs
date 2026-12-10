import test from "node:test";
import assert from "node:assert/strict";
import {buildSeikkaActorField} from "./seikka-actor-field01.mjs";
import {canSeikkaActorMove,canSeikkaActorUseAction} from "./seikka-character-movement01.mjs";
const grid=[[".",".","#","W","W"],[".",".","#","W","#"],["#",".",".",".","."],["W","W","#",".","."]];
const field=buildSeikkaActorField({grid,heights:grid.map(row=>row.map(()=>0)),cellSize:.5,airspaceClearance:4});
test("ground characters stay on walkable cells and cannot inherit rabbit-only actions",()=>{
 assert.equal(canSeikkaActorMove(field,"fox",{x:.5,y:0,z:.5},{x:.5,y:0,z:.5}).ok,true);
 assert.equal(canSeikkaActorMove(field,"fox",{x:.5,y:0,z:.5},{x:1,y:0,z:.5}).reason,"ground-route-blocked");
 assert.equal(canSeikkaActorUseAction("rabbit","burrow"),true);
 for(const id of ["fox","snake","assistant","magician"])assert.equal(canSeikkaActorUseAction(id,"burrow"),false);
 assert.equal(canSeikkaActorUseAction("rabbit","collect"),true);
 assert.equal(canSeikkaActorUseAction("fox","collect"),false);
});
test("snake requires authored low clearance and fox respects its clearance envelope",()=>{
 assert.equal(canSeikkaActorMove(field,"snake",{x:.5,z:.5},{x:.5,z:.5}).reason,"low-clearance-not-authored");
 assert.equal(canSeikkaActorMove(field,"snake",{x:.5,z:.5},{x:.5,z:.5},{ceilingClearance:.5}).ok,true);
 assert.equal(canSeikkaActorMove(field,"fox",{x:.5,z:.5},{x:.5,z:.5},{radius:.5}).reason,"animal-clearance-exceeded");
});
test("shark remains in authored water and is blocked until depth is specified",()=>{
 assert.equal(canSeikkaActorMove(field,"shark",{x:1.5,z:0},{x:1.5,z:0}).reason,"water-depth-not-authored");
 assert.equal(canSeikkaActorMove(field,"shark",{x:1.5,z:0},{x:1.5,z:0},{waterDepth:1.2}).ok,true);
 assert.equal(canSeikkaActorMove(field,"shark",{x:1.5,z:0},{x:.5,z:.5},{waterDepth:1.2}).reason,"water-only");
});
test("UFO and dragon are blocked by wall volume and cannot teleport outside airspace",()=>{
 assert.equal(canSeikkaActorMove(field,"ufo",{x:.5,y:2,z:.5},{x:1,y:1,z:.5}).reason,"airspace-or-altitude-blocked");
 assert.equal(canSeikkaActorMove(field,"dragon",{x:.5,y:2,z:.5},{x:1.5,y:2,z:.5}).ok,true);
 assert.equal(canSeikkaActorMove(field,"ufo",{x:.5,y:2,z:.5},{x:99,y:2,z:99}).reason,"outside-field");
});
test("unknown actors and invalid coordinates fail closed",()=>{
 assert.equal(canSeikkaActorMove(field,"unknown",{x:0,z:0},{x:0,z:0}).ok,false);
 assert.equal(canSeikkaActorMove(field,"rabbit",{x:NaN,z:0},{x:0,z:0}).ok,false);
});

test("shark reads cell-authored depth from the shared field instead of trusting a blue water label",()=>{
 const depths=grid.map(row=>row.map((tile)=>tile==="W"?1.25:null));
 const authored=buildSeikkaActorField({grid,heights:grid.map(row=>row.map(()=>0)),waterDepths:depths,cellSize:.5,airspaceClearance:4});
 assert.equal(authored.waterDepthAuthored,true);
 assert.equal(authored.waterBodies[0].depthStatus,"authored");
 assert.equal(canSeikkaActorMove(authored,"shark",{x:1.5,z:0},{x:1.5,z:0}).ok,true);
 const incomplete=depths.map(row=>[...row]);incomplete[0][3]=null;
 const partial=buildSeikkaActorField({grid,heights:grid.map(row=>row.map(()=>0)),waterDepths:incomplete,cellSize:.5});
 assert.equal(partial.waterDepthAuthored,false);
 assert.equal(canSeikkaActorMove(partial,"shark",{x:1.5,z:0},{x:1.5,z:0}).reason,"water-depth-not-authored");
 assert.throws(()=>buildSeikkaActorField({grid,heights:grid.map(row=>row.map(()=>0)),waterDepths:grid.map(row=>row.map(()=>-1))}),/water-depths-invalid/);
});
