import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=new URL(process.env.RECOVERY_ORIGIN);
const preview='http://menu-test-randuxnet-4977.vercel.app:'+origin.port;
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-proxy-server','--host-resolver-rules=MAP menu-test-randuxnet-4977.vercel.app 127.0.0.1','--unsafely-treat-insecure-origin-as-secure='+preview]});
try{
 const page=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true});
 await page.route('**/*',r=>new URL(r.request().url()).origin===preview?r.continue():r.abort());
 const links=['dist/index.html','dist/aloita/index.html','dist/observatorio/index.html','dist/observatorio/en.html'];
 for(const file of links){
   const html=fs.readFileSync(file,'utf8');
   const urls=[...html.matchAll(/href="([^"]*terrain02=1[^"]*)"/g)].map(m=>new URL(m[1].replaceAll('&amp;','&'),preview));
   assert.ok(urls.length,file);
   for(const u of urls){assert.equal(u.searchParams.get('menuCore'),'1',file);assert.equal(u.searchParams.get('menuSkin'),'1',file);}
 }
 await page.goto(preview+'/');
 // Follow the actual visible home link, not an artificial fully parameterized test URL.
 const entry=page.locator('a[href*="terrain02=1"]').first();
 await entry.click();
 await page.waitForFunction(()=>window.AstralMenuCorePilot===true&&window.AstralMenuCore02Skin?.status?.().active===true&&window.AstralBoard3D?.getStatus?.().active&&window.AstralDrySiteNative02?.status?.().ready&&window.AstralPreviewStorageUI03b?.isolated===true,null,{timeout:45000});
 async function layout(){
   return page.evaluate(()=>{
     const visible=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden';
     const bar=document.getElementById('menu-core01-bar'),style=getComputedStyle(bar),r=bar.getBoundingClientRect();
     const legacy=['cz-top','cz-dock','k055j-bar','board-3d-choice','astral-d16h-head','astral-d16h-menu','astral-preset-launcher'].filter(id=>visible(document.getElementById(id)));
     return {scope:window.AstralMenuCorePilot,skin:window.AstralMenuCore02Skin.status().active,isolated:window.AstralPreviewStorageUI03b.isolated,legacy,display:style.display,wrap:style.flexWrap,height:r.height,overflowY:style.overflowY,scrollWidth:bar.scrollWidth,clientWidth:bar.clientWidth,buttonCount:[...bar.querySelectorAll('button')].filter(visible).length};
   });
 }
 for(const viewport of [{width:393,height:873},{width:873,height:393}]){
   await page.setViewportSize(viewport);
   await page.waitForFunction(()=>{const b=document.getElementById('menu-core01-bar');return b&&getComputedStyle(b).flexWrap==='nowrap'&&b.getBoundingClientRect().height>0;});
   const q=await layout();console.log('MENU-ROUTE layout '+JSON.stringify({viewport,...q}));
   assert.equal(q.scope,true);assert.equal(q.skin,true);assert.equal(q.isolated,true);assert.deepEqual(q.legacy,[]);
   assert.equal(q.display,'flex');assert.equal(q.wrap,'nowrap');assert.ok(q.height<=60&&q.height>=44);assert.equal(q.overflowY,'hidden');assert.ok(q.buttonCount>0);
 }
 console.log('RECOVERY410 MENU-ROUTE PASS: all four links, real preview origin dry terrain, unified shell, hidden legacy menus and one-row bar in portrait/landscape.');
}finally{await browser.close();}
