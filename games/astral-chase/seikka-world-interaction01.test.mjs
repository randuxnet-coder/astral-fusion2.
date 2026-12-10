import test from "node:test";
import assert from "node:assert/strict";
import { createSeikkaWorldInteractables, findNearbySeikkaInteractable, evaluateSeikkaWorldInteraction } from "./seikka-world-interaction01.mjs";

function field(size=11) {
  const cells=Array.from({length:size},(_,row)=>Array.from({length:size},(_,col)=>({x:col-5,y:0,z:row-5,walkable:true})));
  return {bounds:{minX:-5,maxX:5,minZ:-5,maxZ:5},cellSize:1,rows:size,cols:size,cells};
}
const base = (activeWorld="surface",completedActions=[],inventory={}) => ({
  activeWorld,
  progression:{completedActions,inventory,worldProgress:{sky:{islandGrowthUnlocked:true}}}
});

test("places Surface objects on distinct reachable 3D terrain cells",()=>{
  const snapshot=base();
  const objects=createSeikkaWorldInteractables({snapshot,field:field(),start:{x:0,z:0}});
  assert.equal(objects.length,2);
  assert.notDeepEqual(objects[0].position,objects[1].position);
  assert.ok(objects.every(item=>field().cells[Math.round(item.position.z+5)][Math.round(item.position.x+5)].walkable));
});

test("only exposes Sky and Hell objects when their progression requirements are met",()=>{
  assert.deepEqual(createSeikkaWorldInteractables({snapshot:base("sky"),field:field(),start:{x:0,z:0}}),[]);
  const sky=base("sky",[],{"sky-blueprint":1,"hell-core":1,"sky-seed":1});
  assert.deepEqual(createSeikkaWorldInteractables({snapshot:sky,field:field(),start:{x:0,z:0}}).map(x=>x.actionId),[
    "activate-sky-gateway","install-hell-core","grow-sky-island"
  ]);
  assert.equal(createSeikkaWorldInteractables({snapshot:base("hell"),field:field(),start:{x:0,z:0}}).length,1);
});

test("interactions are accepted only inside the object's proximity radius",()=>{
  const snapshot=base(),objects=createSeikkaWorldInteractables({snapshot,field:field(),start:{x:0,z:0}});
  const item=objects[0];
  assert.equal(evaluateSeikkaWorldInteraction({snapshot,interactables:objects,player:{x:item.position.x+4,z:item.position.z},actionId:item.actionId}).reason,"out-of-range");
  const near=findNearbySeikkaInteractable(objects,item.position);
  assert.equal(near.actionId,item.actionId);
  assert.equal(evaluateSeikkaWorldInteraction({snapshot,interactables:objects,player:item.position,actionId:item.actionId}).accepted,true);
});

test("unreachable or invalid fields fail closed without inventing object positions",()=>{
  const blocked=field();for(const row of blocked.cells)for(const cell of row)cell.walkable=false;
  assert.deepEqual(createSeikkaWorldInteractables({snapshot:base(),field:blocked,start:{x:0,z:0}}),[]);
  assert.deepEqual(createSeikkaWorldInteractables({snapshot:base(),field:null,start:{x:0,z:0}}),[]);
});
