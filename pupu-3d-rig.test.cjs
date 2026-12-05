const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const root=__dirname;
const emitted=[];
const context={
 window:{dispatchEvent(event){emitted.push(event);}},
 document:{documentElement:{lang:'fi'},readyState:'complete',getElementById(){return null;}},
 crypto:{randomUUID(){return 'pupu-test-actor';}},
 setInterval(){return 1;},clearInterval(){},
 console
};
vm.createContext(context);
for(const file of [
 'board-source/board/liitutaulu/pupu-skeleton01.js',
 'board-source/board/liitutaulu/pupu-rig02.js',
 'board-source/board/liitutaulu/pupu-body03.js',
 'board-source/board/liitutaulu/pupu-material04.js',
 'board-source/board/liitutaulu/pupu-skin05.js',
 'board-source/board/liitutaulu/pupu-skin06.js',
 'board-source/board/liitutaulu/pupu-texture07.js',
 'board-source/board/liitutaulu/city-d06.js'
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

const body=context.window.AstralPupuBody03;
test('PUPU-03 builds bounded volumetric XYZ body surfaces',()=>{
 const r=body.validate();
 assert.equal(r.ok,true);
 assert.ok(r.bodyParts>=30&&r.bodyParts<100);
 assert.equal(r.boneCount,43);
 assert.equal(r.jointCount,26);
 const model=body.build();
 assert.equal(model.surfaceParts.length,r.bodyParts);
 assert.ok(model.surfaceParts.every(p=>p.shape==='sphere'||p.shape==='line'));
 assert.ok(model.surfaceParts.every(p=>p.points.every(v=>v.length===3&&v.every(Number.isFinite))));
 assert.ok(model.surfaceParts.every(p=>p.edges.every(e=>e.length===2&&e.every(i=>i>=0&&i<p.points.length))));
});
test('PUPU-03 body parts reference existing PUPU-01 bones',()=>{
 const model=body.build();
 const ids=new Set(model.bones.map(b=>b.id));
 assert.ok(model.surfaceParts.every(p=>ids.has(p.pupuSkinBone)), 'all surface parts must have a valid bone ID');
 assert.ok(model.surfaceParts.length<100, 'native Astral character geometry limit is 100 parts');
});

test('PUPU-03 inserts the body as a bounded surface actor',()=>{
 let inserted=0;
 const prior=context.window.AstralAnimationBridge;
 context.window.AstralAnimationBridge={
  insertCharacter(parts,label){inserted=parts.length;assert.match(label,/PUPU-03/);return{id:'pupu-body-test'};},
  selectActor(id){assert.equal(id,'pupu-body-test');}
 };
 const result=body.insert();
 assert.equal(result.ok,true);
 assert.equal(inserted,result.bodyParts);
 assert.ok(inserted<100);
 assert.equal(emitted.at(-1).type,'astral:pupu-body-added');
 context.window.AstralAnimationBridge=prior;
});

const materials=context.window.AstralPupuMaterials04;
test('PUPU-04 creates deterministic bounded 3D fur strands',()=>{
 const a=materials.build(),b=materials.build();
 assert.ok(a.strands>0);
 assert.ok(a.groups.length>0&&a.groups.length<=3);
 assert.equal(JSON.stringify(a.groups),JSON.stringify(b.groups));
 assert.equal(a.validation.finite,true);
 assert.equal(a.validation.edges,true);
 assert.equal(a.validation.bounded,true);
 assert.equal(a.validation.uvTextureMaps,false);
 assert.ok(a.groups.every(g=>g.points.length<=3200&&g.edges.length<=6000));
});
test('PUPU-04 material detail inserts as a small separate actor',()=>{
 let inserted=0;
 const prior=context.window.AstralAnimationBridge;
 context.window.AstralAnimationBridge={
  insertCharacter(parts,label){inserted=parts.length;assert.match(label,/PUPU-04/);return{id:'pupu-fur-test'};},
  selectActor(id){assert.equal(id,'pupu-fur-test');}
 };
 const result=materials.insert();
 assert.equal(result.ok,true);
 assert.ok(inserted>0&&inserted<=3);
 assert.equal(emitted.at(-1).type,'astral:pupu-materials-added');
 context.window.AstralAnimationBridge=prior;
});

test('PUPU-02 rigidly binds tagged surface parts to the selected bone chain',()=>{
 const posed=rig.poseBody(42,'shoulder-L');
 assert.equal(posed.validation.finite,true);
 assert.equal(posed.validation.edges,true);
 assert.ok(posed.validation.movedParts>0);
 const moved=posed.surfaceParts.find(p=>p.pupuSkinBone==='humerus-L');
 const base=body.build().surfaceParts.find(p=>p.pupuSkinBone==='humerus-L');
 assert.notEqual(JSON.stringify(moved.points),JSON.stringify(base.points));
});
const skin=context.window.AstralPupuSkin05;
test('PUPU-05 binds all 12 controllable joint chains to body surfaces',()=>{
 const r=skin.validate();
 assert.equal(r.ok,true);
 assert.equal(r.tests.length,12);
 assert.ok(r.tests.every(t=>t.movedParts>0&&t.furStrands>0));
});
test('PUPU-05 builds rig and bound surfaces below the native part limit',()=>{
 const m=skin.build('knee-L',-45);
 assert.equal(m.skeleton.strokes.length,84);
 assert.ok(m.bodyActor.length<100);
 assert.equal(m.validation.bodyFinite,true);
 assert.equal(m.validation.furFinite,true);
 assert.equal(m.validation.rigidBindings,true);
});
test('PUPU-05 inserts the skeleton and bound body as separate actors',()=>{
 let calls=0;
 const prior=context.window.AstralAnimationBridge;
 context.window.AstralBoard3D={getStatus:()=>({active:true})};
 context.window.AstralCity={geometry(){}};
 context.window.AstralAnimationBridge={
  insertCharacter(parts,label){calls++;assert.ok(parts.length>0);assert.match(label,/Pupu|Rabbit/i);return{id:'pupu-rigged-'+calls};},
  selectActor(id){assert.equal(id,'pupu-rigged-2');}
 };
 const result=skin.insert('shoulder-R',32);
 assert.equal(result.ok,true);
 assert.equal(calls,2);
 assert.equal(emitted.at(-1).type,'astral:pupu-skin-added');
 context.window.AstralAnimationBridge=prior;
});

const softSkin=context.window.AstralPupuSkin06;
test('PUPU-06 smoothly blends parent and child surfaces for all 12 joints',()=>{
 const r=softSkin.validate();
 assert.equal(r.ok,true);
 assert.equal(r.tests.length,12);
 assert.ok(r.tests.every(t=>t.parentParts>0&&t.childParts>0&&t.blendedVertices>0&&t.furStrands>0));
});
test('PUPU-06 applies a bounded smooth transition without changing the source model',()=>{
 const original=body.build();
 const before=JSON.stringify(original.surfaceParts);
 const posed=rig.poseBodyWeighted(42,'shoulder-L',.18);
 assert.equal(posed.validation.finite,true);
 assert.equal(posed.validation.edges,true);
 assert.equal(posed.validation.radiusValid,true);
 assert.ok(posed.validation.parentParts>0);
 assert.ok(posed.validation.childParts>0);
 assert.ok(posed.validation.blendedVertices>0);
 assert.notEqual(JSON.stringify(posed.surfaceParts),before);
 assert.equal(JSON.stringify(body.build().surfaceParts),before);
});
test('PUPU-06 regenerates deterministic fur from the softly deformed body',()=>{
 const a=softSkin.build('knee-R',-42,.22),b=softSkin.build('knee-R',-42,.22);
 assert.equal(a.validation.bodyFinite,true);
 assert.equal(a.validation.parentBlend,true);
 assert.equal(a.validation.childSkin,true);
 assert.equal(a.validation.furFinite,true);
 assert.ok(a.bodyActor.length<100);
 assert.equal(JSON.stringify(a.fur.groups),JSON.stringify(b.fur.groups));
});

const texture07=context.window.AstralPupuTexture07;
const nativeCity=context.window.AstralCity;
test('PUPU-07 creates deterministic bounded UV coordinates for every volumetric rabbit surface',()=>{
 const result=texture07.validate();
 assert.equal(result.ok,true);
 assert.equal(result.finite,true);
 assert.equal(result.faces,true);
 assert.equal(result.materials,true);
 assert.equal(result.deterministic,true);
 assert.equal(result.immutable,true);
 assert.ok(result.parts>=30);
 assert.ok(result.materialCount>=7);
});
test('PUPU-08A carries UVs through native actor geometry and validated face metadata',()=>{
 const source={pupuBody03:1,shape:'sphere',name:'test rabbit surface',color:'#e9e4d7',
  points:[[1,0,0],[0,1,0],[-1,0,0],[0,-1,0]],edges:[[0,1],[1,2],[2,3],[3,0]],
  pupuTextureFrame:{center:[0,0,0],radii:[1,1,1],basis:[[1,0,0],[0,1,0],[0,0,1]]},
  skin:{kind:'solid',layout:'faces',faces:[[0,1,2],[0,2,3]]}};
 const before=JSON.stringify(source);
 const native=nativeCity.geometry([source],'PUPU-08A');
 assert.equal(native.length,1);
 assert.equal(native[0].pupuTexture07.version,1);
 assert.equal(native[0].pupuTexture07.faceUvs.length,2);
 const faces=[{v:[native[0].points[0],native[0].points[1],native[0].points[2]],c:[1,1,1]},
  {v:[native[0].points[0],native[0].points[2],native[0].points[3]],c:[1,1,1]}];
 const attached=texture07.attachFaces(native[0],faces);
 assert.ok(attached.every((face,i)=>face.uv.length===3&&face.pupuMaterial==='fur'));
 assert.equal(JSON.stringify(source),before);
 const ordinary=texture07.attachFaces({points:source.points},faces);
 assert.ok(ordinary.every(face=>!face.uv));
});

test('PUPU-07 keeps UV data separate from the existing vertex-colour renderer contract',()=>{
 const model=body.build(),mapped=texture07.build(model);
 assert.ok(mapped.parts.every(p=>p.pupuTexture07.version===1));
 assert.ok(mapped.parts.every(p=>p.pupuTexture07.uv.length===p.points.length));
 assert.ok(mapped.parts.every(p=>p.color&&p.points.length>0));
});


test('PUPU-08B renders UV-driven procedural rabbit materials in the WebGL shader',()=>{
 const source=fs.readFileSync(root+'/board-source/board/liitutaulu/02cz-3d.js','utf8');
 assert.match(source,/attribute vec2 a_uv;attribute float a_pupu/);
 assert.match(source,/varying vec2 v_uv;varying float v_pupu/);
 assert.match(source,/v_uv=a_uv;v_pupu=a_pupu/);
 assert.match(source,/v_uv\\.y\\*220\\.0/);
 assert.match(source,/pupuMaterialId=key=>\\(\\{fur:1,belly:2/);
 assert.match(source,/vertexAttribPointer\\(uv,2,gl\\.FLOAT,false,44,28\\)/);
 assert.match(source,/vertexAttribPointer\\(pupu,1,gl\\.FLOAT,false,44,36\\)/);
 assert.match(source,/uv\\?\\.\\[i\\]/);
 assert.match(source,/gl_FragColor=c/);
});
