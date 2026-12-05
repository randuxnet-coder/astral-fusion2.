const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const root=__dirname;
const emitted=[];
const context={
 window:{dispatchEvent(event){emitted.push(event);}},
 document:{documentElement:{lang:'fi'},readyState:'complete',getElementById(){return null;}},
 setInterval(){return 1;},clearInterval(){},
 console
};
vm.createContext(context);
for(const file of [
 'board-source/board/liitutaulu/pupu-skeleton01.js',
 'board-source/board/liitutaulu/pupu-rig02.js'
])vm.runInContext(fs.readFileSync(require('node:path').join(root,file),'utf8'),context,{filename:file});
const base=context.window.AstralPupuSkeleton01;
const rig=context.window.AstralPupuRig02;
test('PUPU-01 skeleton contains the complete named XYZ structure',()=>{
 const r=base.validate();
 assert.equal(r.ok,true);
 assert.equal(r.boneCount,43);
 assert.equal(r.jointCount,26);
 assert.equal(r.strokeCount,84);
});
test('PUPU-02 exposes 12 independently selectable joint controls',()=>{
 assert.equal(rig.joints().length,12);
 assert.equal(rig.validate().ok,true);
});
test('every joint stays finite and within its own angle limits',()=>{
 for(const j of rig.joints()){
  for(const angle of [j.min,0,j.max]){
   const p=rig.pose(angle,j.id);
   assert.equal(p.validation.finite,true,j.id+' '+angle);
   assert.equal(p.validation.edges,true,j.id+' '+angle);
   assert.ok(p.validation.movedBones>0,j.id+' has no child bones');
   assert.ok(p.strokes.every(s=>s.points.every(v=>v.length===3&&v.every(Number.isFinite))));
   assert.ok(p.strokes.every(s=>s.edges.every(e=>e.length===2&&e.every(i=>i>=0&&i<s.points.length))));
  }
 }
});
test('a joint pose moves child geometry but leaves the source skeleton unchanged',()=>{
 const original=base.build();
 const before=JSON.stringify(original.strokes);
 const posed=rig.pose(35,'shoulder-L');
 assert.notEqual(JSON.stringify(posed.strokes),before);
 assert.equal(JSON.stringify(base.build().strokes),before);
});
test('the preview carries joint metadata and never writes to the saved board draft',()=>{
 const posed=rig.pose(24,'ear-R');
 assert.ok(posed.joints.some(j=>j.id==='ear-mid-R'));
 assert.equal(context.localStorage,undefined);
 assert.equal(posed.validation.finite,true);
});

test('PUPU-01 uses the native Astral character insertion bridge',()=>{
 let inserted=0,selected='';
 context.window.AstralBoard3D={getStatus:()=>({active:true})};
 context.window.AstralCity={geometry(){}};
 context.window.AstralAnimationBridge={
  insertCharacter(strokes,label){inserted=strokes.length;assert.match(label,/Pupu|pupu/i);return{id:'pupu-test-actor'};},
  selectActor(id){selected=id;}
 };
 context.CustomEvent=function(type,init){this.type=type;this.detail=init.detail;};
 const result=base.insert();
 assert.equal(result.ok,true);
 assert.equal(inserted,84);
 assert.equal(selected,'pupu-test-actor');
 assert.equal(emitted.at(-1).type,'astral:pupu-skeleton-added');
});
