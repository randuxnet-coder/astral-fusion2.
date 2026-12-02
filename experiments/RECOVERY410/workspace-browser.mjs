import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=new URL(process.env.RECOVERY_ORIGIN);
const preview='http://workspace-test-randuxnet-4977.vercel.app:'+origin.port;
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-proxy-server','--host-resolver-rules=MAP workspace-test-randuxnet-4977.vercel.app 127.0.0.1','--unsafely-treat-insecure-origin-as-secure='+preview]});
const context=await browser.newContext({viewport:{width:393,height:873},isMobile:true,hasTouch:true});
const key='astral.3d.draft.02cl.v1';
try{
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>new URL(r.request().url()).origin===preview?r.continue():r.abort());
 await page.goto(preview+'/');
 // An old draft with no prior cleanup marker or new project identity.
 await page.evaluate(k=>{localStorage.setItem(k,JSON.stringify({version:1,planes:[{id:1,yaw:0,pitch:0}],strokes:[{plane:1,shape:'line',points:[[0,0,0],[.1,.2,.3]],edges:[[0,1]],width:.008,color:'#ffffff',sourceId:'persistent-original'}]}));localStorage.setItem('recovery410-user-marker','keep');},key);
 const entry=page.locator('a.card[href*="workspace=1"]');assert.equal(await entry.count(),1);
 await entry.click();
 const ready=p=>p.waitForFunction(()=>window.AstralPersistentWorkspace===true&&window.AstralMenuCorePilot===true&&window.AstralMenuCore02Skin?.status?.().active===true&&window.AstralBoard3D?.getStatus?.().loaded&&window.AstralBoard3D?.getStatus?.().active&&window.AstralProjectLibraryD16ZK,null,{timeout:45000});
 await ready(page);
 const state=p=>p.evaluate(k=>({isolated:!!window.AstralPreviewStorageUI03b?.isolated,storage:localStorage instanceof Storage,marker:localStorage.getItem('recovery410-user-marker'),parts:JSON.parse(localStorage.getItem(k)).strokes.map(p=>p.sourceId),count:window.AstralBoard3D.getStatus().strokes,bar:getComputedStyle(document.getElementById('menu-core01-bar')).flexWrap,working:window.AstralProjectLibraryD16ZK.working()}),key);
 let st=await state(page);assert.equal(st.isolated,false);assert.equal(st.storage,true);assert.equal(st.marker,'keep');assert.deepEqual(st.parts,['persistent-original']);assert.equal(st.count,1);assert.equal(st.bar,'nowrap');
 const saved=await page.evaluate(()=>window.AstralProjectLibraryD16ZK.save('Säilytettävä pysyvä työ'));assert.equal(saved.ok,true,JSON.stringify(saved));
 const packet=await page.evaluate(id=>window.AstralProjectLibraryD16ZK.get(id),saved.id);
 const other=await context.newPage();await other.goto(page.url());await ready(other);
 assert.deepEqual(await state(other),st);assert.deepEqual(await other.evaluate(id=>window.AstralProjectLibraryD16ZK.get(id),saved.id),packet);
 // Old drafts and ordinary named packets must not become tab-local when
 // moving from the editor to the separate experiment and back.
 await other.goto(preview+'/liitutaulu/?terrain02=1&view=3d&menuCore=1&menuSkin=1');
 await other.waitForFunction(()=>window.AstralDrySiteNative02?.status?.().ready&&window.AstralPreviewStorageUI03b?.isolated===true);
 assert.equal(await other.evaluate(()=>localStorage.getItem('recovery410-user-marker')),null);
 await other.goto(page.url());await ready(other);
 assert.deepEqual(await state(other),st);assert.deepEqual(await other.evaluate(id=>window.AstralProjectLibraryD16ZK.get(id),saved.id),packet);
 assert.deepEqual(errors,[]);
 console.log('RECOVERY410 WORKSPACE PASS: old draft, persistent native localStorage/IndexedDB, single menu, independent tab and experiment isolation.');
}finally{await browser.close();}
