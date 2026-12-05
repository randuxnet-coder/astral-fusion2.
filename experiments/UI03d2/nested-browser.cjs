// UI03d2: actual native nested disclosures; no real library imports or print generation.
module.exports=async function testNested(page,assert,orientation){
  const snapshot=()=>page.evaluate(()=>{const v=window.AstralBoard3D.getStatus();return {strokes:v.strokes,planes:v.planes,planeId:v.planeId,selectedObject:v.selectedObject,undoCount:v.undoCount,redoCount:v.redoCount};});
  const before=await snapshot();
  const lib=page.locator('#astral-assembly-panel'),honey=page.locator('#astral-honeycomb-panel');
  assert.equal(await lib.count(),1);assert.equal(await honey.count(),1);
  assert.equal(await honey.evaluate(e=>e.closest('#astral-assembly-panel')?.id),'astral-assembly-panel');
  assert.equal(await lib.evaluate(e=>e.closest('#cz-panel')?.id),'cz-panel');
  for(const [name,panel] of [['parts',lib],['print',honey]]){
    const summary=panel.locator(':scope > summary');
    await summary.scrollIntoViewIfNeeded();
    assert.ok(await summary.evaluate(e=>e.getBoundingClientRect().height>=44),name+' touch target');
    if(!(await panel.evaluate(e=>e.open)))await summary.tap({timeout:6000});
    assert.equal(await panel.evaluate(e=>e.open),true);
    assert.equal(await page.evaluate(()=>document.body.dataset.ui01cPanel),'edit');
  }
  const dimensions=await honey.evaluate(e=>Array.from(e.querySelectorAll('input[type=number]'),n=>({value:n.value,min:n.min,max:n.max})));
  assert.equal(dimensions.length,4);
  await honey.locator(':scope > summary').tap({timeout:6000});
  assert.equal(await honey.evaluate(e=>e.open),false);
  assert.equal(await lib.evaluate(e=>e.open),true);
  await honey.locator(':scope > summary').tap({timeout:6000});
  assert.deepEqual(await honey.evaluate(e=>Array.from(e.querySelectorAll('input[type=number]'),n=>({value:n.value,min:n.min,max:n.max}))),dimensions);
  assert.deepEqual(await snapshot(),before,'opening disclosures must not edit geometry or history');
  console.log('UI03_NESTED_NATIVE_PASS '+JSON.stringify({orientation,parts:true,print:true,parentOwner:'edit',numericFields:dimensions.length,geometryUnchanged:true}));
};