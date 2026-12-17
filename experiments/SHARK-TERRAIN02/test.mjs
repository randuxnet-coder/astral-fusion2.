import fs from 'node:fs';import '../../place01-attach.js';import '../../place01-touch.js';import '../../place01-transform.js';import '../../place01-relations.js';import vm from 'node:vm';import assert from 'node:assert/strict';
const dir='dist/liitutaulu/',native=fs.readFileSync(dir+'02cz-3d.js','utf8');
const context=vm.createContext({console,location:{search:'?terrain02=1'},URLSearchParams,localStorage:{getItem:()=>null,setItem(){}},document:{readyState:'loading',documentElement:{lang:'fi'},addEventListener(){},querySelector:()=>true,getElementById:()=>null},AstralPreviewStorageUI03b:{isolated:true}});
context.window=context;let uid=0;context.crypto={randomUUID:()=>('00000000-0000-4000-8000-'+String(++uid).padStart(12,'0'))};
const run=(name)=>vm.runInContext(fs.readFileSync(dir+name,'utf8'),context,{filename:name});
run('dry-site02.js');run('terrain-d14b.js');run('xyz-skin.js');
const i=native.indexOf('function b13c5Compute('),j=native.indexOf('function b13c5PreviewUpdate()',i);
assert.ok(i>=0&&j>i);
vm.runInContext("const b13c5Kinds=['cube','sphere','cylinder','cone','line','triangle'].map(id=>({id}));"+native.slice(i,j)+";window.compute=b13c5Compute;",context);
const T=context.AstralTerrainD14B,M=context.AstralDrySite02;
assert.equal(T.status().water,false);assert.equal(T.status().vertices,625);assert.equal(T.polygons().length,1152);
const parts=M.parts(context.compute,context.AstralSkin.fit,T.sample,1);
assert.ok(parts.length>100&&parts.length<160);
assert.equal(new Set(parts.map(p=>p.sourceId)).size,parts.length);
for(const p of parts){assert.ok(p.skin&&p.points.every(q=>q.length===3&&q.every(Number.isFinite)));assert.ok(p.edges.every(e=>e.length===2&&e.every(i=>Number.isInteger(i)&&i>=0&&i<p.points.length)));}
assert.ok(parts.some(p=>p.name==='Punainen mittausmerkkiehdokas'));assert.ok(parts.some(p=>p.name==='Kerrostalo 1'));
const before=JSON.stringify(T.exportData().heights);
T.setBrush(0,.6,.72,.16);assert.ok(T.edit('lower'));assert.notEqual(JSON.stringify(T.exportData().heights),before);
assert.ok(T.undo());assert.equal(JSON.stringify(T.exportData().heights),before);assert.equal(T.status().water,false);
assert.equal(T.sharkPond().water,false);
console.log('DRYSITE02 NATIVE_MATH_PASS '+JSON.stringify({vertices:625,triangles:1152,parts:parts.length,uniqueIds:true,nativeGeometry:true,nativeSkin:true,terrainUndo:true,water:false,excavated:false}));

const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const heights=T.exportData().heights,step=10/24;
let sampleChecks=0;
for(let iz=0;iz<24;iz++)for(let ix=0;ix<24;ix++)for(const [u,v] of [[.2,.3],[.7,.8],[.5,.5]]){
 const a=heights[iz*25+ix],b=heights[iz*25+ix+1],c=heights[(iz+1)*25+ix],d=heights[(iz+1)*25+ix+1];
 const expected=u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
 assert.ok(Math.abs(T.sample(-5+(ix+u)*step,-5+(iz+v)*step)-expected)<1e-9);sampleChecks++;
}
const end=native.indexOf('function n3Apply('),start=native.indexOf('function n3Rodrigues(');assert.ok(start>=0&&end>start);
vm.runInContext(native.slice(start,end)+';window.AstralLinkedGeometryB13C5={compute:window.compute};',context);
for(const n of ['dragon-d01.js','dragon-joints.js','dragon-flight.js','dragon-fold01b1.js','terrain-feet01d2.js','terrain-body01d3.js','dragon-walk01b2.js','dragon-landing01c1.js','route-flight01f3c.js','live-dragon01d1.js','attachment-d08a.js','d16zb-magician-model.js','d16w-finger-joints.js','rider01f3.js','place01-support.js','rider-contact01d5.js','human-joints01d6.js','rider-pose01d4.js'])run(n);
const A=globalThis.AstralPlace01Attach,U=globalThis.AstralPlace01Touch,X=globalThis.AstralPlace01Transform,R=globalThis.AstralPlace01Relations;
const F=context.AstralRouteFlight01f3c,V=context.AstralLiveDragon01d1,W=context.AstralDragonFold01b1,J=context.AstralDragonJoints,H=context.AstralRiderPose01d4,G=context.AstralRiderContact01d5,rot=context.n3Rodrigues;
const roof=Math.max(...parts.flatMap(p=>p.points.map(q=>q[1])),...heights);
let frames=0,minClearance=Infinity;
for(const yaw of [0,90,180,270])for(const scale of [.3,.5]){
 const dragon=context.AstralDragonParts(false),place=X.plan(dragon,[0,roof+1.25,0],[0,yaw,0],scale,'absolute',T.sample);assert.ok(place);
 for(let i=0;i<dragon.length;i++){dragon[i].points=place.points[i];dragon[i].placeActorId='dragon';}
 const back=G.back(dragon,context.AstralSkin,context.AstralPlace01Support);assert.ok(back);
 const wizard=context.AstralRider01f3.wizardParts(context.AstralAttachmentD08a,context.AstralMagicianModelD16ZB,context.AstralMagicianHandsD16W,context.AstralSkin,'wizard-'+uid);assert.equal(wizard.length,81);
 for(const p of wizard){p.placeActorId='wizard';p.points=p.points.map(q=>q.map(v=>v*scale/3));}
 const mount=context.AstralRider01f3.plan(wizard,dragon,X.rotate,back.sample);assert.ok(mount);
 for(let i=0;i<wizard.length;i++)wizard[i].points=mount.points[i];
 const all=[...parts,...dragon,...wizard];assert.ok(R.link(all,'wizard','dragon').ok);
 const initial=JSON.stringify(all),center=back.center.slice(),v=V.start(dragon,center,F,W,J,rot,'flight');assert.ok(v);v.m.terrainSample=T.sample;
 let from=center.slice();
 for(let k=0;k<=40;k++){
  const angle=k*Math.PI*2/40,at=[center[0]+1.1*Math.sin(angle),center[1]+.22*Math.sin(angle*.5),center[2]+.8*(1-Math.cos(angle))];
  V.move(v,from,at,'flight',at[1]-T.sample(at[0],at[2]),false);V.tick(v,k*100,F);from=at;
  const visual=H.visual(V.visual(v,all,at,F,J,rot,A,U),'dragon',v.m,rot,A,U);
  assert.equal(visual.length,all.length);assert.equal(JSON.stringify(all),initial);
  for(let i=0;i<parts.length;i++)assert.equal(visual[i],parts[i]);
  const moving=visual.filter(p=>p.placeActorId==='dragon'||p.placeActorId==='wizard');
  assert.equal(moving.length,dragon.length+104);
  assert.ok(moving.filter(p=>p.placeActorId==='wizard'&&/^(Vasen|Oikea) jalka$/.test(p.name)).every(p=>p.points.length===3),'rider knees');
  for(const p of moving)for(const q of p.points){assert.ok(q.every(Number.isFinite));const ground=T.sample(q[0],q[2]);assert.ok(Number.isFinite(ground),'within native terrain');const clearance=q[1]-Math.max(ground,roof);minClearance=Math.min(minClearance,clearance);assert.ok(clearance>0,'flight above site geometry');}
  frames++;
 }
}
console.log('DRYSITE02_FLIGHT_PASS '+JSON.stringify({frames,orientations:4,scales:2,sampleChecks,minVertexClearance:minClearance,actualDragonAndWizard:true,nativeFlightAndRiderPose:true,originalSceneUnchanged:true,fullMeshCollision:false,takeoffLanding:false,browserFlight:false}));
