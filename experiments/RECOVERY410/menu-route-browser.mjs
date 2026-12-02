import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=new URL(process.env.RECOVERY_ORIGIN);
const preview='http://menu-test-randuxnet-4977.vercel.app:'+origin.port;
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-proxy-server','--host-resolver-rules=MAP menu-test-randuxnet-4977.vercel.app 127.0.0.1','--unsafely-treat-insecure-origin-as-secure='+preview]});
try{
 const page=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
 const diagnostic=async()=>console.error('MODEL MENU BOOT',JSON.stringify({url:page.url(),errors:errors.slice(-12),state:await page.evaluate(()=>({ready:document.readyState,scope:window.AstralMenuCorePilot,skin:window.AstralMenuCore02Skin?.status?.(),board:window.AstralBoard3D?.getStatus?.(),storage:window.AstralPreviewStorageUI03b?.isolated,menu:!!window.AstralMenuCore01,body:document.body?.className,owner:document.body?.dataset.menuCore01Owner,seed:!!document.getElementById('recovery410-model-seed')}))}));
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
 const key='astral.3d.draft.02cl.v1';
 await page.setViewportSize({width:393,height:873});
 for(const [route,names,counts] of [
  ['/liitutaulu/palapeli/',['Koottu pallo','Alusta 1/3','Alusta 2/3','Alusta 3/3'],[9,4,4,1]],
  ['/aloita/aiempi/',['Avaa sätkyukko'],[11]]
 ]){
  await page.goto(preview+route);
  for(const [i,name] of names.entries()){
   await page.getByRole('link',{name,exact:true}).click();
   try{await page.waitForFunction(()=>window.AstralMenuCorePilot===true&&window.AstralMenuCore02Skin?.status?.().active===true&&window.AstralBoard3D?.getStatus?.().active&&window.AstralPreviewStorageUI03b?.isolated===true,null,{timeout:45000});}catch(e){await diagnostic();throw e;}
   const q=await layout();
   assert.deepEqual(q.legacy,[]);assert.equal(q.wrap,'nowrap');assert.equal(q.height,56);
   const model=await page.evaluate(k=>{const parts=JSON.parse(localStorage.getItem(k)).strokes;return {count:parts.filter(p=>p.printSector||p.puppetPart).length,identity:JSON.parse(localStorage.getItem('astral.menuCore02.activeProject.v1'))};},key);
   assert.equal(model.count,counts[i]);assert.equal(model.identity.name,name);
   if(i===0){
    await page.reload();
    await page.waitForFunction(()=>window.AstralMenuCore02Skin?.status?.().active===true&&window.AstralBoard3D?.getStatus?.().active,null,{timeout:45000});
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('astral.menuCore02.activeProject.v1'))),model.identity);
   }
   console.log('RECOVERY410 MODEL MENU PASS '+name+' '+model.count);
   await page.getByRole('link',{name:'Palaa mallin valintaan'}).click();
  }
 }
 console.log('RECOVERY410 MODEL MENU PASS: five isolated models, existing unified menu and persistent identity.');
}finally{await browser.close();}
