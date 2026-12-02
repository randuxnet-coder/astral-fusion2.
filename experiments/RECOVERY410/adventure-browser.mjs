import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=new URL(process.env.RECOVERY_ORIGIN);
assert.equal(origin.protocol,'https:','online adventure requires real HTTPS');
const preview='https://adventure-test-randuxnet-4977.vercel.app:'+origin.port;
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-proxy-server','--host-resolver-rules=MAP adventure-test-randuxnet-4977.vercel.app 127.0.0.1','--ignore-certificate-errors']});
try{
 const page=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300));});
 await page.route('**/*',r=>new URL(r.request().url()).origin===preview?r.continue():r.abort());
 for(const file of ['dist/index.html','dist/aloita/index.html','dist/observatorio/index.html','dist/observatorio/en.html']){
   const html=fs.readFileSync(file,'utf8');
   const links=[...html.matchAll(/href="([^"]*seikkailu01=1[^"]*)"/g)];
   assert.ok(links.length,file);for(const l of links){const q=new URL(l[1].replaceAll('&amp;','&'),preview).searchParams;assert.equal(q.get('menuCore'),'1');assert.equal(q.get('menuSkin'),'1');}
 }
 await page.goto(preview+'/');
 const secure=await page.evaluate(()=>({secure:isSecureContext,uuid:typeof crypto.randomUUID}));
 console.log('ADVENTURE browser security '+JSON.stringify(secure));
 assert.deepEqual(secure,{secure:true,uuid:'function'});
 await page.evaluate(()=>localStorage.setItem('recovery410-adventure-user','keep'));
 await page.locator('#astral-adventure-guide').click();
 const ready=()=>page.waitForFunction(()=>window.AstralMenuCorePilot===true&&window.AstralMenuCore02Skin?.status?.().active===true&&window.AstralBoard3D?.getStatus?.().loaded&&window.AstralBoard3D?.getStatus?.().active&&window.AstralPreviewStorageUI03b?.isolated===true&&window.AstralAnimator?.openAdventureOpening,null,{timeout:45000});
 try{await ready();}catch(e){console.error('ADVENTURE BOOT',JSON.stringify({errors,state:await page.evaluate(()=>({scope:window.AstralMenuCorePilot,skin:window.AstralMenuCore02Skin?.status?.().active,board:window.AstralBoard3D?.getStatus?.(),storage:window.AstralPreviewStorageUI03b?.isolated}))}));throw e;}
 assert.equal(await page.evaluate(()=>localStorage.getItem('recovery410-adventure-user')),null);
 await page.evaluate(()=>localStorage.setItem('recovery410-adventure-marker','adventure'));
 const layout=await page.evaluate(()=>{const b=document.getElementById('menu-core01-bar');const visible=e=>!!e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none';return {wrap:getComputedStyle(b).flexWrap,height:b.getBoundingClientRect().height,legacy:['cz-top','cz-dock','k055j-bar','board-3d-choice','astral-d16h-head','astral-d16h-menu','astral-preset-launcher'].filter(id=>visible(document.getElementById(id)))};});
 assert.equal(layout.wrap,'nowrap');assert.equal(layout.height,56);assert.deepEqual(layout.legacy,[]);
 const start=page.locator('#seikkailu01-opening');await start.click();
 await page.waitForFunction(()=>!document.getElementById('seikkailu01-opening')||document.getElementById('seikkailu01-opening')?.textContent?.startsWith('Virhe:'),null,{timeout:45000});
 if(await start.count())throw Error('Adventure launch: '+await start.innerText()+' '+JSON.stringify(errors.slice(-10)));
 const scene=await page.evaluate(()=>{const a=window.AstralAnimator.scene();return {playing:a.playing,enabled:a.enabled,sections:a.timeline?.sections?.length,duration:a.timeline?.sections?.reduce((n,s)=>n+Number(s.duration),0),parts:window.AstralBoard3D.getStatus().strokes};});
 console.log('ADVENTURE native launch '+JSON.stringify(scene));
 assert.equal(scene.enabled,true);assert.equal(scene.duration,120);assert.equal(scene.sections,12);assert.ok(scene.parts>0);
 await page.goto(preview+'/liitutaulu/?terrain02=1&view=3d&menuCore=1&menuSkin=1');
 await page.waitForFunction(()=>window.AstralDrySiteNative02?.status?.().ready&&window.AstralPreviewStorageUI03b?.isolated===true);
 assert.equal(await page.evaluate(()=>localStorage.getItem('recovery410-adventure-marker')),null);
 await page.goto(preview+'/');assert.equal(await page.evaluate(()=>localStorage.getItem('recovery410-adventure-user')),'keep');
 console.log('RECOVERY410 ADVENTURE PASS: actual home launch, shared menu, 120 s native timeline, isolated terrain and ordinary storage.');
}finally{await browser.close();}
