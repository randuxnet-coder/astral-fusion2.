// RIG01d1: compile the original K04O 11-part Da Vinci geometry into native XYZ parts.
// No legacy singleton, storage writes, reload, custom canvas or parallel joint engine.
import vm from 'node:vm';
import assert from 'node:assert/strict';
export function compilePuppet(source){
 const extract=(start,end)=>{
  const a=source.indexOf(start),b=source.indexOf(end,a+start.length);
  assert.ok(a>=0&&b>a,'K04O geometry anchor '+start);
  return source.slice(a,b);
 };
 const definitions=extract('J=[',',de=Object.fromEntries');
 const legacy=vm.runInNewContext(`
 const ${definitions};
 const C=(a,b)=>a.map((v,i)=>v+b[i]),Ge=(a,b)=>a.map((v,i)=>v-b[i]),U=(a,f)=>a.map(v=>v*f);
 const l={root:[0,0,0],rot:[0,0,0],scale:1,selected:null,joints:Object.fromEntries(J.map(x=>[x[0],{angle:0,depth:0}]))};
 ${extract('function Ve(e,t){','function Ee(){')}
 ${extract('function Ke(e){','function qe(e,t){')}
 ({names:J.map(x=>x.slice(0,3)),parts:Q().map(p=>({...p,mesh:Array.from(Ke([p]))}))})
 `);
 const names=new Map(legacy.names.map(([id,fi,en])=>[id,{fi,en}]));
 assert.equal(legacy.parts.length,11);
 // Preserve actual source surface triangles and per-vertex UVs for the native material pass.
 // The three original joint centreline points retain their indices; the actual pivot is index 0.
 const rows=legacy.parts.map(p=>{
  const points=[p.start,p.start.map((v,i)=>(v+p.end[i])*.5),p.end].map(q=>q.slice()),uv=[null,null,null],faces=[];
  assert.equal(p.mesh.length%21,0);
  for(let i=0;i<p.mesh.length;i+=21){
   const face=[];
   for(let j=0;j<21;j+=7){const a=i+j;face.push(points.length);points.push(p.mesh.slice(a,a+3));uv.push(p.mesh.slice(a+3,a+5));}
   faces.push(face);
  }
  assert.ok(faces.length>0&&points.every(q=>q.length===3&&q.every(Number.isFinite)));
  assert.deepEqual(points[0],p.pivot);
  // Preserve the original angle/depth envelope conservatively on native XYZ axes.
  const jointRig={id:p.id,parent:p.parent,pivotIndex:0,limits:{x:[-51.5,51.5],y:[-51.5,51.5],z:[-83,83]}};
  return {puppetPart:p.id,names:names.get(p.id),points,edges:[[0,1],[1,2]],shape:'line',color:'#d0b58d',width:.007,skin:{kind:'solid',layout:'faces',faces},puppetSurface:{asset:'vitruvian-man.webp',uv},jointRig};
 });
 assert.equal(new Set(rows.map(r=>r.puppetPart)).size,11);
 return JSON.parse(JSON.stringify(rows));
}
export function makePuppet(rows,en,group){
 return JSON.parse(JSON.stringify(rows)).map(p=>{
  const {names,...part}=p;
  return {...part,plane:1,name:en?names.en:names.fi,sourceId:group+'-'+part.puppetPart,_n3:group,metadata:{role:'articulated-xyz',nonPhysical:true}};
 });
}
export function verifyPuppet(rows,make,engine){
 const a=make(rows,false,'n3-puppet-a'),b=make(rows,true,'n3-puppet-b');
 assert.equal(a.length,11);assert.equal(b.length,11);
 assert.ok(a.every(p=>!p.k04oPuppet&&p.puppetSurface.uv.length===p.points.length));
 assert.equal(new Set([...a,...b].map(p=>p.sourceId)).size,22);
 const parent=Object.fromEntries(a.map(p=>[p.jointRig.id,p.jointRig.parent]));
 assert.deepEqual(parent,{torso:null,pelvis:null,head:'torso',lua:'torso',lfa:'lua',rua:'torso',rfa:'rua',lth:'pelvis',lca:'lth',rth:'pelvis',rca:'rth'});
 const before=JSON.stringify(a),other=JSON.stringify(b),work=JSON.parse(before);
 const arm=work.find(p=>p.puppetPart==='lua');
 const track={partId:arm.sourceId,axis:'z',keys:[{t:0,deg:0},{t:2,deg:45}]};
 assert.ok(engine.pose(work,{jointTracks:[track]},2).ok);
 assert.notDeepEqual(work.find(p=>p.puppetPart==='lua').points,a.find(p=>p.puppetPart==='lua').points);
 assert.notDeepEqual(work.find(p=>p.puppetPart==='lfa').points,a.find(p=>p.puppetPart==='lfa').points);
 assert.deepEqual(work.find(p=>p.puppetPart==='rfa').points,a.find(p=>p.puppetPart==='rfa').points);
 assert.equal(JSON.stringify(a),before);assert.equal(JSON.stringify(b),other);
 console.log('RIG01d1 PASS original K04O eleven XYZ parts, surface triangles/UV, native parent/pivot, independent instances and descendant motion');
}
