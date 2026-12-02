import assert from 'node:assert/strict';
import vm from 'node:vm';
export function verifyRigOverrides(jointSource,animatorSource,createProjectStorage){
 const window={};vm.runInNewContext(jointSource,{window});
 const engine=window.AstralJointD07f,normalize=engine.normalizeRigOverrides;
 const parts=[{sourceId:'arm',jointRig:{id:'a',parent:null,pivotIndex:0,limits:{z:[-90,90]}},points:[[0,0,0],[1,0,0],[2,0,0]]},{sourceId:'hand',jointRig:{id:'h',parent:'a',pivotIndex:0},points:[[2,0,0],[3,0,0]]}];
 const entry={id:'actor',clip:'idle',jointTracks:[{partId:'arm',axis:'z',keys:[{t:0,deg:0},{t:2,deg:90}]}]};
 const before=JSON.stringify({parts,entry});
 const edit=(changes,e=entry)=>engine.prepareSceneRigEdit(parts,e,{partId:'arm',changes},2);
 const near=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-8,JSON.stringify([a,b])));
 let r=edit({pivotIndex:1});assert.ok(r.ok,r.reason);assert.equal(r.overrides.length,1);near(r.preview[1].points[1],[1,2,0]);
 const changed={...entry,rigOverrides:r.overrides};
 let work=JSON.parse(JSON.stringify(parts));assert.ok(engine.pose(work,changed,2).ok);near(work[1].points[1],[1,2,0]);assert.equal(work[0].jointRig.pivotIndex,0);
 r=edit({limits:{z:[-30,30]}},changed);assert.ok(r.ok,r.reason);assert.equal(r.overrides[0].pivotIndex,1);near(r.preview[1].points[1],[1+Math.sqrt(3),1,0]);
 r=edit({pivotIndex:0},changed);assert.ok(r.ok,r.reason);assert.equal(r.overrides.length,0);
 for(const raw of [[{partId:'missing',pivotIndex:0}],[{partId:'arm',pivotIndex:999}],[{partId:'arm',pivotIndex:0,id:'bad'}]]){
  work=JSON.parse(JSON.stringify(parts));const copy=JSON.stringify(work);assert.equal(engine.pose(work,{...entry,rigOverrides:raw},2).ok,false);assert.equal(JSON.stringify(work),copy);
 }
 assert.equal(JSON.stringify({parts,entry}),before);
 const sceneKey='astral.animation.scene.d05a.v1',store=new Map([[sceneKey,JSON.stringify({version:1,entries:[changed]})]]);
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 const start=animatorSource.indexOf('function restoreRigOverrides(raw){'),end=animatorSource.indexOf('function use(action){',start);assert.ok(start>=0&&end>start);
 const context={window,localStorage,KEY:sceneKey,FREQ:'quick',entries:[],timeline:null,circus:null,savedClock09:null,quickData:{},actorCapacity:()=>12,presets:()=>[{id:'idle'}],BRIDGE:()=>({placement:()=>({}),layersOf:()=>[]}),sceneObjects:{restore(){},serialize(){return []}},console:{warn(){}}};
 const code=animatorSource.slice(start,end);
 const roundTrip=()=>vm.runInNewContext(code+'\nsafeLoad();save();',context);
 roundTrip();assert.deepEqual(JSON.parse(store.get(sceneKey)).entries[0].rigOverrides,JSON.parse(JSON.stringify(changed.rigOverrides)));
 const registry=createProjectStorage(localStorage,()=>{},engine.normalizeMechanismTracks,normalize);
 const packet=registry.snapshot();registry.checkField(sceneKey,packet[sceneKey]);store.delete(sceneKey);registry.restore({state:packet,resources:{threeMF:{}}});roundTrip();
 assert.deepEqual(JSON.parse(store.get(sceneKey)).entries[0].rigOverrides,JSON.parse(JSON.stringify(changed.rigOverrides)));
 const invalid={version:1,entries:[{...entry,rigOverrides:[{partId:'arm',pivotIndex:0,parent:'bad'}]}]};
 assert.throws(()=>registry.checkField(sceneKey,JSON.stringify(invalid)),/invalid-rig-overrides/);store.set(sceneKey,JSON.stringify(invalid));roundTrip();assert.deepEqual(JSON.parse(store.get(sceneKey)).entries[0].rigOverrides,invalid.entries[0].rigOverrides);
 store.set(sceneKey,JSON.stringify({version:1,entries:[entry]}));roundTrip();assert.ok(!Object.hasOwn(JSON.parse(store.get(sceneKey)).entries[0],'rigOverrides'));
 console.log('RIG01c4b1 PASS scene-local pivot/limit overrides, native pose, immutable rig identity, D05a save/load, registry validation and legacy recovery');
}
