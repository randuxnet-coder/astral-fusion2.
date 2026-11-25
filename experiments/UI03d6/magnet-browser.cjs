// UI03d6: existing native magnet actions; opening the alias is presentation only.
module.exports=async function testMagnet(page,assert,orientation){
 const switchView=async(view)=>{
  if(await page.locator('#stage').getAttribute('data-view')===view)return;
  await page.locator('#ui03-view-switch button[data-view="'+view+'"]').tap({timeout:6000});
  await page.waitForFunction(v=>document.getElementById('stage').dataset.view===v,view,{timeout:6000});
 };
 const state=()=>page.evaluate(()=>{
  const v=document.getElementById('stage').dataset.view;
  const b=window.AstralBoard3D.getStatus(),m=window.AstralChalkboardB10;
  return {view:v,magnet:v==='3d'?window.AstralChalkboardB13A.state():{selecting:m.selecting(),continuing:m.continuing(),armed:m.armed(),locked:m.hasLock(),automatic:m.automatic()},
    strokes:b.strokes,undo:b.undoCount,redo:b.redoCount,shapes:window.AstralChalkboardB12.exportShapes()};
 });
 const close=async()=>{
  await page.locator('#ui01c-bar').getByRole('button',{name:'Sulje valikko'}).tap({timeout:6000});
  await page.waitForFunction(()=>document.body.dataset.ui01cPanel==='none',null,{timeout:6000});
 };
 for(const view of ['3d','2d']){
  await switchView(view);
  const id=view==='3d'?'astral-02cy-magnet':'b9-magnet-toggle';
  const launch=async()=>{
   await page.locator('#ui03-menu-launchers button[data-menu=magnet]').tap({timeout:6000});
   const inspect=()=>page.evaluate(id=>{const e=document.getElementById(id),d=document.getElementById('b5-dock-content'),r=e?.getBoundingClientRect(),h=r&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {view:document.getElementById('stage').dataset.view,panel:document.body.dataset.ui01cPanel,popover:d?.matches(':popover-open'),dockHidden:d?.hidden,scrollTop:d?.scrollTop,dockRect:d?.getBoundingClientRect().toJSON(),targetRect:r?.toJSON(),minHeight:e&&getComputedStyle(e).minHeight,hitId:h?.id,hitTag:h?.tagName,targetHit:!!(e&&h&&e.contains(h)),ancestorHidden:e?.closest('[hidden]')?.id};},id);
   try{
   await page.waitForFunction(id=>{const e=document.getElementById(id),d=document.getElementById('b5-dock-content'),r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return document.body.dataset.ui01cPanel==='dock'&&d.matches(':popover-open')&&r.height>=44&&e.contains(document.elementFromPoint(x,y));},id,{timeout:6000});
   }catch(error){console.log('UI03_MAGNET_TARGET_FAILURE '+JSON.stringify({orientation,view,...await inspect()}));throw error;}
   console.log('UI03_MAGNET_TARGET '+JSON.stringify({orientation,view,...await inspect()}));
   assert.equal(await page.locator('#'+id).count(),1);
  };
  const initial=await state();assert.equal(initial.magnet.selecting,false);
  await launch();assert.deepEqual(await state(),initial,'opening must not activate magnet');
  await close();assert.deepEqual(await state(),initial,'closing must not change native state');
  await launch();
  await page.locator('#'+id).tap({timeout:6000});
  await page.waitForFunction(v=>document.body.dataset.ui01cPanel==='none'&&(v==='3d'?window.AstralChalkboardB13A.state().selecting:window.AstralChalkboardB10.selecting()),view,{timeout:6000});
  const active=await state();
  await launch();assert.deepEqual(await state(),active);
  await close();assert.deepEqual(await state(),active);
  await page.locator('#ui03-menu-launchers button[data-menu=models]').tap({timeout:6000});
  await page.waitForFunction(()=>document.body.dataset.ui01cPanel==='models',null,{timeout:6000});
  await close();assert.deepEqual(await state(),active);
  await launch();await page.locator('#'+id).tap({timeout:6000});
  await page.waitForFunction(v=>document.body.dataset.ui01cPanel==='none'&&!(v==='3d'?window.AstralChalkboardB13A.state().selecting:window.AstralChalkboardB10.selecting()),view,{timeout:6000});
  const final=await state();assert.equal(final.strokes,initial.strokes);assert.equal(final.undo,initial.undo);assert.equal(final.redo,initial.redo);assert.deepEqual(final.shapes,initial.shapes);
  console.log('UI03_MAGNET_NATIVE_PASS '+JSON.stringify({orientation,view,nativeTarget:true,passiveOpenClose:true,selectionModePreserved:true,otherMenuPreserved:true,geometryUnchanged:true}));
 }
 await switchView('3d');
};
