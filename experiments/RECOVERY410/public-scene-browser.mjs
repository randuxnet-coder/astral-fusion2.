import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=new URL(process.env.RECOVERY_ORIGIN);
const preview='https://astral-fusion2-alfa.vercel.app:'+origin.port;
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-proxy-server','--host-resolver-rules=MAP astral-fusion2-alfa.vercel.app 127.0.0.1','--ignore-certificate-errors']});
try{
 const page=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});
 // Capture native storage before the editor installs a facade. This verifies
 // the real ordinary draft even while the scene is inside its own namespace.
 await page.addInitScript(()=>{window.__recovery410NativeLocal=window.localStorage;});
 const key='astral.3d.draft.02cl.v1';
 const original=JSON.stringify({version:1,planes:[{id:1,yaw:0,pitch:0}],strokes:[{plane:1,shape:'line',points:[[0,0,0],[.1,.2,.3]],edges:[[0,1]],width:.008,color:'#ffffff',sourceId:'public-original'}]});
 const errors=[];page.on('pageerror',e=>errors.push({type:'page',message:e.message,stack:e.stack?.slice(0,600)}));page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push({type:m.type(),message:m.text().slice(0,350)});});
 const boot=()=>page.evaluate(()=>({url:location.href,ready:document.readyState,secure:isSecureContext,uuid:typeof crypto.randomUUID,scope:window.AstralMenuCorePilot,preset:window.AstralPresetScope,working:window.AstralPresetWorkspace?.status?.(),storage:window.AstralPreviewStorageUI03b,board:window.AstralBoard3D?.getStatus?.(),menu:window.AstralMenuCore01?.status?.(),skin:window.AstralMenuCore02Skin?.status?.()?.active,body:document.body?.className,launcher:!!document.getElementById('astral-preset-launcher'),dialog:document.getElementById('astral-preset-dialog')?.open,dialogStatus:document.getElementById('astral-preset-status')?.textContent,presentation:window.AstralPresentationD16D?.status?.()?.presenting,scene:{playing:window.AstralAnimator?.scene?.()?.playing,entries:window.AstralAnimator?.scene?.()?.entries?.length}}));
 await page.route('**/*',r=>new URL(r.request().url()).origin===preview?r.continue():r.abort());
 for(const id of ['house','ufo']){
   await page.goto(preview+'/');
   await page.evaluate(({key,original})=>{localStorage.setItem('recovery410-public-user','keep');localStorage.setItem(key,original);},{key,original});
   const link=page.locator('a[href*="astralPreset='+id+'"]');assert.equal(await link.count(),1);
   const href=await link.getAttribute('href');
   assert.equal(new URL(href,preview).searchParams.get('presetReturn'),'/liitutaulu/?view=3d&menuCore=1&menuSkin=1&workspace=1');
   await link.click();
   errors.length=0;
   try{await page.waitForFunction(id=>window.AstralMenuCorePilot===true&&window.AstralPresetScope===id&&window.AstralMenuCore02Skin?.status?.().active===true&&window.AstralPreviewStorageUI03b?.isolated===true&&window.AstralPresetWorkspace?.status?.()?.preset===id&&window.AstralBoard3D?.getStatus?.().loaded,id,{timeout:45000});}catch(e){console.error('PUBLIC SCENE BOOT',id,JSON.stringify({state:await boot(),errors:errors.slice(-15)}));throw e;}
   console.log('PUBLIC SCENE READY',id,JSON.stringify(await boot()));
   assert.equal(await page.evaluate(()=>localStorage.getItem('recovery410-public-user')),null);
   assert.equal(await page.evaluate(k=>window.__recovery410NativeLocal.getItem(k),key),original);
   try{await page.waitForFunction(()=>!new URLSearchParams(location.search).has('sceneLaunch')&&window.AstralBoard3D?.getStatus?.().strokes>0,null,{timeout:45000});}catch(e){console.error('PUBLIC SCENE',id,await page.evaluate(()=>({status:window.AstralBoard3D?.getStatus?.(),preset:window.AstralPresetWorkspace?.status?.(),dialog:document.getElementById('astral-preset-status')?.textContent})));throw e;}
   assert.equal(await page.evaluate(k=>window.__recovery410NativeLocal.getItem(k),key),original);
   await page.goto(preview+new URL(href,preview).searchParams.get('presetReturn'));
   await page.waitForFunction(()=>window.AstralPersistentWorkspace===true&&window.AstralMenuCore02Skin?.status?.().active===true);
   assert.equal(await page.evaluate(()=>localStorage.getItem('recovery410-public-user')),'keep');
   assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).strokes[0]?.sourceId,key),'public-original');
   console.log('RECOVERY410 PUBLIC SCENE PASS '+id);
 }
}finally{await browser.close();}
