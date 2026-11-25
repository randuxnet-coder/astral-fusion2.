module.exports=async function teacherTest(browser,assert){
 const context=await browser.newContext({viewport:{width:393,height:873},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 try{
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const base='http://127.0.0.1:8765/liitutaulu/?view=3d&sharkTest=1&placeTest=1&uiTest=1';
 await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.AstralPreviewStorageUI03b?.isolated===true);
 assert.equal(await page.locator('#teacher01-panel').count(),0,'must be opt-in');
 await page.evaluate(()=>localStorage.setItem('astral.3d.draft.02cl.v1',JSON.stringify({version:1,planes:[{id:1,yaw:0,pitch:0}],strokes:[{plane:1,shape:'line',name:'Teacher test A',points:[[0,0,0],[.2,.3,.1]],color:'#ffffff',width:.008},{plane:1,shape:'line',name:'Teacher test B',points:[[.5,0,0],[.6,.3,.1]],color:'#ffffff',width:.008}]})));
 await page.goto(base+'&teacherTest=1',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.AstralTeacher01&&window.AstralBoard3D?.getStatus()?.active,null,{timeout:45000});
 const state=()=>page.evaluate(()=>window.AstralTeacher01.status());
 const snapshot=()=>page.evaluate(()=>localStorage.getItem('astral.3d.draft.02cl.v1'));
 const original=await snapshot();
 for(const [orientation,size] of [['portrait',{width:393,height:873}],['landscape',{width:873,height:393}]]){
 await page.setViewportSize(size);await page.locator('#teacher01-toggle').tap();
 await page.locator('#teacher01-object').selectOption('0');
 await page.waitForFunction(()=>window.AstralTeacher01.status().selectedObject===0);
 const before=await state();assert.equal(before.editable,true,JSON.stringify(before));
 const visible=await page.evaluate(()=>{const p=document.getElementById('teacher01-panel').getBoundingClientRect(),e=document.getElementById('teacher01-plus'),r=e.getBoundingClientRect();return {within:p.left>=0&&p.right<=innerWidth+1&&p.top>=0&&p.bottom<=innerHeight+1,target:r.height>=44,visible:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),view:document.getElementById('stage').dataset.view};});
 assert.ok(visible.within&&visible.target&&visible.visible&&visible.view==='3d',JSON.stringify(visible));
 await page.locator('#teacher01-plus').tap();const after=await state();
 assert.equal(after.undo,before.undo+1);assert.equal(after.strokes,before.strokes);assert.ok(after.points.every((p,i)=>Math.abs(p[0]-before.points[i][0]-.05)<1e-8&&p[1]===before.points[i][1]&&p[2]===before.points[i][2]));
 await page.locator('#teacher01-close').tap();assert.equal((await state()).open,false);
 await page.keyboard.press('Control+z');await page.waitForFunction(p=>JSON.stringify(window.AstralTeacher01.status().points)===JSON.stringify(p),before.points);
 console.log('TEACHER01_NATIVE_PASS '+JSON.stringify({orientation,selection:true,nativeUndo:true,liveXYZ:true,visible,errors}));
 }
 assert.deepEqual(errors,[]);
 const saved=await snapshot();assert.equal(JSON.stringify(JSON.parse(saved).strokes.map(s=>s.points)),JSON.stringify(JSON.parse(original).strokes.map(s=>s.points)));
 }finally{await context.close();}
};