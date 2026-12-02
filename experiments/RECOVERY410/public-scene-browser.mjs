import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=new URL(process.env.RECOVERY_ORIGIN);
const preview='https://astral-fusion2-alfa.vercel.app:'+origin.port;
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-proxy-server','--host-resolver-rules=MAP astral-fusion2-alfa.vercel.app 127.0.0.1','--ignore-certificate-errors']});
try{
 const page=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});
 await page.route('**/*',r=>new URL(r.request().url()).origin===preview?r.continue():r.abort());
 for(const id of ['house','ufo']){
   await page.goto(preview+'/');
   await page.evaluate(()=>localStorage.setItem('recovery410-public-user','keep'));
   const link=page.locator('a[href*="astralPreset='+id+'"]');assert.equal(await link.count(),1);
   const href=await link.getAttribute('href');
   assert.equal(new URL(href,preview).searchParams.get('presetReturn'),'/liitutaulu/?view=3d&menuCore=1&menuSkin=1&workspace=1');
   await link.click();
   await page.waitForFunction(id=>window.AstralMenuCorePilot===true&&window.AstralPresetScope===id&&window.AstralMenuCore02Skin?.status?.().active===true&&window.AstralPreviewStorageUI03b?.isolated===true&&window.AstralPresetWorkspace?.status?.()?.preset===id&&window.AstralBoard3D?.getStatus?.().loaded,id,{timeout:45000});
   assert.equal(await page.evaluate(()=>localStorage.getItem('recovery410-public-user')),null);
   try{await page.waitForFunction(()=>!new URLSearchParams(location.search).has('sceneLaunch')&&window.AstralBoard3D?.getStatus?.().strokes>0,null,{timeout:45000});}catch(e){console.error('PUBLIC SCENE',id,await page.evaluate(()=>({status:window.AstralBoard3D?.getStatus?.(),preset:window.AstralPresetWorkspace?.status?.(),dialog:document.getElementById('astral-preset-status')?.textContent})));throw e;}
   await page.goto(preview+new URL(href,preview).searchParams.get('presetReturn'));
   await page.waitForFunction(()=>window.AstralPersistentWorkspace===true&&window.AstralMenuCore02Skin?.status?.().active===true);
   assert.equal(await page.evaluate(()=>localStorage.getItem('recovery410-public-user')),'keep');
   console.log('RECOVERY410 PUBLIC SCENE PASS '+id);
 }
}finally{await browser.close();}
