import test from "node:test";
import assert from "node:assert/strict";
import {analyzeSeikkaPhoto,setSeikkaPhotoEndpoints,setSeikkaPhotoWaterDepth,editSeikkaPhotoCell,buildSeikkaPhotoField} from "./seikka-photo-field-editor01.mjs";

function photo(width=24,height=24){
 const data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=(y*width+x)*4,v=(x===12||y===12)?255:0;data[i]=v;data[i+1]=v;data[i+2]=v;data[i+3]=255;}
 return {width,height,data};
}
test("photo analysis creates an editable grid rather than a background image",()=>{
 const draft=analyzeSeikkaPhoto(photo(),{cols:24,rows:24,mode:"light-paths",elevationScale:0});
 assert.equal(draft.schema,"astral.seikka.photo-draft.v1");
 assert.equal(draft.grid[12][2],".");
 assert.equal(draft.grid[2][2],"#");
 assert.equal(draft.reviewRequired,true);
});
test("photo draft requires selected endpoints and validates a connected playable route",()=>{
 const draft=analyzeSeikkaPhoto(photo(),{cols:24,rows:24,mode:"light-paths",elevationScale:0});
 const ready=setSeikkaPhotoEndpoints(draft,{row:12,col:1},{row:12,col:22});
 assert.equal(ready.routeExists,true);
 const field=buildSeikkaPhotoField(ready,{cellSize:.3});
 assert.ok(field.terrainField.cells.length===24);
 assert.ok(field.route.length>10);
 assert.ok(field.wallMeshes.length>0); for(const part of field.wallMeshes){assert.ok(part.vertices.length>0);assert.ok(part.indices.length>0);assert.ok(part.indices.every(i=>i<65536));}
 assert.ok(field.blockers.length>0);
 assert.equal(field.reviewRequired,true);
 assert.deepEqual(field.actorProfiles,["ufo","dragon","shark","assistant","magician","rabbit","fox","snake"]);
 assert.equal(field.actorField.schema,"astral.seikka.actor-field.v1");
 assert.ok(field.actorField.airspace.cells.length>0);
 assert.ok(field.actorField.flightBlockers.length>0);
 assert.equal(field.actorField.airspace.collisionReady,false);
 assert.equal(field.actorField.landingCandidates.length,2);
 assert.equal(field.actorField.waterDepthAuthored,false);
 assert.deepEqual(field.actorSupport.map(actor=>actor.actorId),["ufo","dragon","shark","assistant","magician","rabbit","fox","snake"]);
 assert.ok(field.actorSupport.find(actor=>actor.actorId==="dragon").missing.includes("altitude-aware-collision"));
});
test("manual cell edits update the route validation",()=>{
 const draft=analyzeSeikkaPhoto(photo(),{cols:24,rows:24,mode:"light-paths",elevationScale:0});
 const ready=setSeikkaPhotoEndpoints(draft,{row:12,col:1},{row:12,col:22});
 const cut=editSeikkaPhotoCell(ready,{row:12,col:12},"#");
 assert.equal(cut.routeExists,false);
 assert.equal(ready.routeExists,true);
});
test("water and lava photo colors become non-walkable environmental zones",()=>{
 const p=photo(),waterIndex=(6*p.width+6)*4,lavaIndex=(18*p.width+18)*4;
 p.data.set([0,80,255,255],waterIndex);p.data.set([255,30,0,255],lavaIndex);
 const draft=analyzeSeikkaPhoto(p,{cols:24,rows:24,mode:"light-paths",elevationScale:0});
 const ready=setSeikkaPhotoEndpoints(draft,{row:12,col:1},{row:12,col:22});
 const field=buildSeikkaPhotoField(ready);
 assert.ok(field.waterZones.length>0);assert.ok(field.lavaZones.length>0);
});
test("invalid images, modes, endpoints and disconnected fields fail closed",()=>{
 assert.throws(()=>analyzeSeikkaPhoto(null),TypeError);
 assert.throws(()=>analyzeSeikkaPhoto(photo(),{mode:"guess"}),TypeError);
 const draft=analyzeSeikkaPhoto(photo(),{cols:24,rows:24,mode:"light-paths",elevationScale:0});
 assert.throws(()=>setSeikkaPhotoEndpoints(draft,{row:2,col:2},{row:22,col:22}),/endpoint/);
 const ready=setSeikkaPhotoEndpoints(draft,{row:12,col:1},{row:12,col:22});
 const cut=editSeikkaPhotoCell(ready,{row:12,col:12},"#");
 assert.throws(()=>buildSeikkaPhotoField(cut),/route-not-connected/);
});

test("water depth is manually authored per water cell, retained through build, and never inferred from photo color",()=>{
 const p=photo(),idx=(6*p.width+6)*4;p.data.set([0,80,255,255],idx);
 const draft=analyzeSeikkaPhoto(p,{cols:24,rows:24,mode:"light-paths",elevationScale:0});
 const waterCell={row:6,col:6};assert.equal(draft.grid[6][6],"W");
 const authored=setSeikkaPhotoWaterDepth(draft,waterCell,1.4);
 assert.equal(authored.waterDepths[6][6],1.4);assert.equal(draft.waterDepths[6][6],null);
 const undone=setSeikkaPhotoWaterDepth(authored,waterCell,null);assert.equal(undone.waterDepths[6][6],null);\n const paintedOver=editSeikkaPhotoCell(authored,waterCell,"#");assert.equal(paintedOver.waterDepths[6][6],null);
 assert.throws(()=>setSeikkaPhotoWaterDepth(draft,{row:5,col:5},1),/water-cell-required/);
 assert.throws(()=>setSeikkaPhotoWaterDepth(draft,waterCell,0),/water-depth-invalid/);
 const ready=setSeikkaPhotoEndpoints(authored,{row:12,col:1},{row:12,col:22});
 const field=buildSeikkaPhotoField(ready);assert.equal(field.actorField.waterDepths[6][6],1.4);
 assert.equal(field.actorField.waterDepthAuthored,false);
});
