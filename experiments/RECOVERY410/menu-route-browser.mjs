import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=new URL(process.env.RECOVERY_ORIGIN);
const preview='http://menu-test-randuxnet-4977.vercel.app:'+origin.port;
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-proxy-server','--host-resolver-rules=MAP menu-test-randuxnet-4977.vercel.app 127.0.0.1','--unsafely-treat-insecure-origin-as-secure='+preview]});
try{
 const page=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true});
 // Test-only trace of actual native writes; no runtime behavior change.
 await page.addInitScript(()=>{
   if(!location.pathname.startsWith('/liitutaulu/recovery410-'))return;
   const trace=[];window.__recovery410DraftTrace=trace;
   // Model boot must work even when secure-context UUID generation is absent.
   Object.defineProperty(crypto,'randomUUID',{value:undefined,configurable:true});
   const summarize=v=>{try{const d=JSON.parse(v);return {total:d?.strokes?.length??null,sectors:d?.strokes?.filter(p=>p.printSector).length??null,puppet:d?.strokes?.filter(p=>p.puppetPart).length??null,first:d?.strokes?.[0]?.sourceId??null};}catch{return null;}};
   const relevant=k=>String(k).startsWith('__astral.recovery410.')&&(String(k).endsWith('astral.3d.draft.02cl.v1')||String(k).endsWith('astral.menuCore02.activeProject.v1')||String(k).endsWith('astral.k04w.desk-started.v1')||String(k).endsWith('testclean.v1'));
   const record=(op,k,v)=>{if(relevant(k)&&trace.length<50)trace.push({op,key:String(k),value:String(k).endsWith('draft.02cl.v1')?summarize(v):String(v).slice(0,120),stack:new Error().stack?.split('\n').slice(2,7).join(' | ')});};
   const set=Storage.prototype.setItem,remove=Storage.prototype.removeItem,clear=Storage.prototype.clear;
   Storage.prototype.setItem=function(k,v){record('set',k,v);return set.call(this,k,v);};
   Storage.prototype.removeItem=function(k){record('remove',k,null);return remove.call(this,k);};
   Storage.prototype.clear=function(){trace.push({op:'clear',stack:new Error().stack});return clear.call(this);};
 });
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
   const detail=await page.evaluate(k=>{const d=JSON.parse(localStorage.getItem(k)||'null'),s=window.AstralBoard3D?.getStatus?.();return {total:d?.strokes?.length,live:s?.strokes,loaded:s?.loaded,identity:window.AstralProjectLibraryD16ZK?.working?.(),first:d?.strokes?.[0]?{sourceId:d.strokes[0].sourceId,printSector:d.strokes[0].printSector,keys:Object.keys(d.strokes[0])}:null,trace:window.__recovery410DraftTrace};},key);
   if(model.count!==counts[i]||detail.total!==detail.live||model.identity?.name!==name||detail.identity?.id!==model.identity?.id)console.error('RECOVERY410 DRAFT DIAGNOSTIC',JSON.stringify({name,expected:counts[i],model,detail}));
   assert.equal(model.count,counts[i]);assert.equal(detail.total,detail.live);assert.equal(model.identity.name,name);
   assert.deepEqual(detail.identity,model.identity);
   const packetScope=await page.evaluate(()=>sessionStorage.getItem('astral.project.packets.scope.v1'));
   assert.ok(packetScope,'isolated packet scope');
   // Exercise the real named project library under the same menu and isolation.
   if(i===0){
    const saved=await page.evaluate(async name=>await window.AstralProjectLibraryD16ZK.save(name),'Mallin varmennustallenne');
    assert.equal(saved.ok,true,JSON.stringify(saved));
    const packet=await page.evaluate(id=>window.AstralProjectLibraryD16ZK.get(id),saved.id);
    assert.equal(JSON.parse(packet.state[key]).strokes.filter(p=>p.printSector||p.puppetPart).length,counts[i]);
   }
   assert.ok(detail.trace.some(x=>x.op==='set'&&x.key.endsWith('desk-started.v1')),'boot guard trace');
   assert.ok(!detail.trace.some(x=>x.key?.endsWith('draft.02cl.v1')&&x.value?.total===0),'no startup write of empty geometry');
   if(i===0){
    await page.reload();
    await page.waitForFunction(()=>window.AstralMenuCore02Skin?.status?.().active===true&&window.AstralBoard3D?.getStatus?.().active,null,{timeout:45000});
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('astral.menuCore02.activeProject.v1'))),model.identity);
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('astral.project.packets.scope.v1')),packetScope);
   }
   console.log('RECOVERY410 MODEL MENU PASS '+name+' '+model.count);
   await page.getByRole('link',{name:'Palaa mallin valintaan'}).click();
  }
 }
 console.log('RECOVERY410 MODEL MENU PASS: five isolated models, existing unified menu and persistent identity.');
}finally{await browser.close();}
