// Native camera mode must survive opening and closing its presentation.
module.exports=async function testCamera(page,assert,orientation){
 const state=()=>page.evaluate(()=>({camera:window.AstralCameraControlsD08e.status(),board:window.AstralBoard3D.getStatus().drawMode}));
 const launch=async()=>{await page.locator('#ui03-menu-launchers button[data-menu=camera]').tap({timeout:6000});await page.waitForFunction(()=>document.body.dataset.ui01cPanel==='camera'&&document.getElementById('astral-camera-nav-bar').matches(':popover-open'),null,{timeout:6000});};
 const close=async()=>{await page.locator('#ui01c-bar').getByRole('button',{name:'Sulje valikko'}).tap({timeout:6000});await page.waitForFunction(()=>document.body.dataset.ui01cPanel==='none',null,{timeout:6000});};
 await launch();const active=await state();assert.equal(active.camera.navigation,true);
 const bar=page.locator('#astral-camera-nav-bar');const info=await bar.evaluate(e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:innerHeight,targets:[...e.querySelectorAll('button')].filter(b=>{const q=b.getBoundingClientRect();return q.height>=44&&b.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2));}).length};});
 assert.ok(info.top>=0&&info.bottom<=info.height+1&&info.targets>0);
 await close();assert.deepEqual(await state(),active);
 assert.equal(await bar.evaluate(e=>!e.matches(':popover-open')&&getComputedStyle(e).display==='none'),true);
 await page.locator('#ui03-menu-launchers button[data-menu=models]').tap({timeout:6000});
 await page.waitForFunction(()=>document.body.dataset.ui01cPanel==='models',null,{timeout:6000});await close();
 assert.deepEqual(await state(),active);
 await launch();assert.deepEqual(await state(),active);
 const draw=bar.getByRole('button',{name:'Piirrä',exact:true});await draw.scrollIntoViewIfNeeded();await draw.tap({timeout:6000});
 await page.waitForFunction(()=>!window.AstralCameraControlsD08e.status().navigation&&document.body.dataset.ui01cPanel==='none',null,{timeout:6000});
 assert.equal((await state()).board,'draw');
 console.log('UI03_CAMERA_NATIVE_PASS '+JSON.stringify({orientation,targets:info.targets,presentationPreservedMode:true,otherMenuPreservedMode:true,explicitDraw:true}));
};