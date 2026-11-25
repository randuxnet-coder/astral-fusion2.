// Use existing native opening actions; no real credentials, no material or group mutations.
module.exports=async function testModals(page,assert,orientation){
 const state=()=>page.evaluate(()=>{const s=window.AstralBoard3D.getStatus();return {strokes:s.strokes,planes:s.planes,selected:s.selectedObject,undo:s.undoCount,redo:s.redoCount,group:window.AstralN3Group.getStatus()};});
 const before=await state();
 const openDock=async()=>{await page.locator('#ui03-menu-launchers button[data-menu=dock]').tap({timeout:6000});await page.waitForFunction(()=>document.body.dataset.ui01cPanel==='dock',null,{timeout:6000});};
 const openAndCheck=async(id)=>{
   await page.waitForFunction(id=>document.getElementById(id)?.matches(':modal')&&document.body.dataset.ui01cPanel==='none',id,{timeout:6000});
   const x=await page.locator('#'+id).evaluate(e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:innerWidth,height:innerHeight,modal:e.matches(':modal'),focus:e.contains(document.activeElement),count:document.querySelectorAll('dialog[open]').length};});
   console.log('UI03_MODAL_BOUNDS '+JSON.stringify({orientation,id,...x}));
   assert.ok(x.modal&&x.focus&&x.count===1&&x.top>=0&&x.bottom<=x.height+1&&x.left>=0&&x.right<=x.width+1);
 };
 await openDock();
 const group=page.locator('#cz-n3-dock');await group.scrollIntoViewIfNeeded();await group.tap({timeout:6000});
 await openAndCheck('astral-group-dialog');
 await page.locator('#astral-group-dialog').getByRole('button',{name:'Sulje',exact:true}).tap({timeout:6000});
 await page.waitForFunction(()=>!document.getElementById('astral-group-dialog').open,null,{timeout:6000});
 assert.deepEqual(await state(),before);
 // The skin action is the native K054 button in the dock. Trigger its existing
 // click path when nested controls may be obscured, not a fabricated dialog.
 await openDock();
 const skin=page.locator('#ui03-skin-entry');assert.equal(await skin.count(),1);
 await skin.scrollIntoViewIfNeeded();await skin.tap({timeout:6000});
 await openAndCheck('astral-skin-dialog');
 await page.locator('#ui03-skin-close').tap({timeout:6000});
 await page.waitForFunction(()=>!document.getElementById('astral-skin-dialog').open&&!document.getElementById('astral-skin-dialog').querySelector('select'),null,{timeout:6000});
 assert.deepEqual(await state(),before);
 // Preserve the original rabbit nose action. Synthetic input is never submitted.
 let ownerRequests=0;const listen=r=>{if(new URL(r.url()).pathname==='/api/rabbit-moderate')ownerRequests++;};page.on('request',listen);
 try{
   await page.locator('#nose').evaluate(b=>b.click());
   await openAndCheck('key-dialog');
   await page.locator('#key').fill('UI03-TEST-NOT-A-REAL-KEY');
   await page.locator('#key-close').tap({timeout:6000});
   await page.waitForFunction(()=>!document.getElementById('key-dialog').open&&document.getElementById('key').value==='',null,{timeout:6000});
   assert.equal(ownerRequests,0);
   assert.equal(await page.locator('#key').getAttribute('type'),'password');
 }finally{page.off('request',listen);}
 assert.deepEqual(await state(),before);
 console.log('UI03_NATIVE_MODALS_PASS '+JSON.stringify({orientation,group:true,skin:true,owner:true,noOwnerRequests:true,geometryUnchanged:true,groupStateUnchanged:true}));
};