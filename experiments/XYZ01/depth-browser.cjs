// Exercise the actual board source and its native camera; no edit or storage calls.
module.exports=async function testDepth(page,assert,orientation){
 const out=await page.evaluate(()=>{
  const api=window.AstralXYZDepth01;
  if(!api)return {error:'missing-native-probe'};
  const before=window.AstralBoard3D.getStatus(),saved=localStorage.getItem('astral.3d.draft.02cl.v1');
  const sample=api.sample();
  if(!sample)return {error:'no-visible-native-edge'};
  const result=api.probe(sample.x,sample.y,0);
  const match=result.candidates.find(c=>c.sources.some(s=>s.objectIndex===sample.objectIndex&&s.edge[0]===sample.edge[0]&&s.edge[1]===sample.edge[1])&&Math.hypot(...c.point.map((v,i)=>v-sample.point[i]))<1e-6);
  const after=window.AstralBoard3D.getStatus();
  return {complete:result.complete,reason:result.reason,checked:result.edgesChecked,hits:result.candidates.length,matched:!!match,depthOrder:result.candidates.every((c,i,a)=>i===0||c.near>=a[i-1].near),geometryUnchanged:before.strokes===after.strokes&&before.undoCount===after.undoCount&&before.redoCount===after.redoCount&&saved===localStorage.getItem('astral.3d.draft.02cl.v1')};
 });
 console.log('XYZ01_NATIVE_PROBE '+JSON.stringify({orientation,...out}));
 assert.equal(out.complete,true,JSON.stringify(out));assert.equal(out.matched,true);assert.equal(out.depthOrder,true);assert.equal(out.geometryUnchanged,true);assert.ok(out.checked>0);
};
