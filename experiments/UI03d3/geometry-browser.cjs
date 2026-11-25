// Exercise the existing geometry projection, without committing or deleting a shape.
module.exports=async function testGeometry(page,assert,orientation){
  const state=()=>page.evaluate(()=>window.AstralChalkboardB12.state());
  const saved=()=>page.evaluate(()=>window.AstralChalkboardB12.exportShapes());
  const switchView=async(view)=>{
    await page.locator('#ui03-view-switch button[data-view="'+view+'"]').tap({timeout:6000});
    await page.waitForFunction(view=>{const stage=document.getElementById('stage'),edit=document.querySelector('#ui03-menu-launchers button[data-menu=edit]'),selected=document.querySelector('#ui03-view-switch button[data-view="'+view+'"]');return stage.dataset.view===view&&edit.disabled===(view==='2d')&&selected.getAttribute('aria-pressed')==='true';},view,{timeout:6000});
    console.log('UI03_VIEW_SYNC_PASS '+view);
  };
  const openDock=async()=>{
    await page.locator('#ui03-menu-launchers button[data-menu=dock]').tap({timeout:6000});
    await page.waitForFunction(()=>document.body.dataset.ui01cPanel==='dock',null,{timeout:6000});
  };
  const closeDock=async()=>{
    await page.locator('#ui01c-bar').getByRole('button',{name:'Sulje valikko'}).tap({timeout:6000});
    await page.waitForFunction(()=>document.body.dataset.ui01cPanel==='none',null,{timeout:6000});
  };
  await switchView('2d');
  assert.equal(await page.locator('#ui03-menu-launchers button[data-menu=edit]').isDisabled(),true);
  const before=await state(),original=await saved();
  assert.equal(before.selecting,null);
  assert.equal(before.A,null);assert.equal(before.B,null);
  await openDock();
  const panel=page.locator('#b12-geometry-panel');
  assert.equal(await panel.count(),1);
  const a=panel.locator('#b12-select-a');
  await a.scrollIntoViewIfNeeded();
  const hit=await a.evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {height:r.height,width:r.width,top:r.top,bottom:r.bottom,minHeight:s.minHeight,display:s.display,inert:!!e.closest('[inert]'),hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};});
  console.log('UI03_GEOMETRY_TARGET '+JSON.stringify({orientation,...hit}));assert.ok(hit.height>=44&&hit.hit&&!hit.inert,'native A target too small or obstructed');
  await a.tap({timeout:6000});
  await page.waitForFunction(()=>document.body.dataset.ui01cPanel==='none'&&window.AstralChalkboardB12.state().selecting==='A',null,{timeout:6000});
  await openDock();
  assert.equal((await state()).selecting,'A');
  const cancel=panel.locator('#b12-cancel');
  await cancel.scrollIntoViewIfNeeded();await cancel.tap({timeout:6000});
  assert.equal((await state()).selecting,null);
  assert.deepEqual(await saved(),original,'pending selection cancellation must not change saved shapes');
  await closeDock();
  await switchView('3d');
  assert.equal(await page.locator('#ui03-menu-launchers button[data-menu=edit]').isDisabled(),false);
  console.log('UI03_GEOMETRY_NATIVE_PASS '+JSON.stringify({orientation,nativeViewSwitch:true,pendingAnchorPreserved:true,cancelled:true,savedShapesUnchanged:true}));
};