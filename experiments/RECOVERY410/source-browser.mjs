import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import {createRequire} from 'node:module';
import {compilePuppet,makePuppet} from '../RIG01/puppet-native.mjs';
const src='board-source/board/liitutaulu/';
const rows=compilePuppet(fs.readFileSync(src+'k04o-puppet.js','utf8'));
const a=makePuppet(rows,false,'test-puppet-a'),b=makePuppet(rows,true,'test-puppet-b');
assert.equal(a.length,11);assert.equal(b.length,11);
assert.equal(new Set([...a,...b].map(x=>x.sourceId)).size,22);
assert.ok(a.every(x=>x.points.length===x.puppetSurface.uv.length&&x.skin.faces.length>0&&x.jointRig.pivotIndex===0));
assert.deepEqual(Object.fromEntries(a.map(x=>[x.puppetPart,x.jointRig.parent])),{torso:null,pelvis:null,head:'torso',lua:'torso',lfa:'lua',rua:'torso',rfa:'rua',lth:'pelvis',lca:'lth',rth:'pelvis',rca:'rth'});
const unchanged=JSON.stringify(b);a[0].points[0][0]+=1;assert.equal(JSON.stringify(b),unchanged);
console.log('PUPPET SOURCE PASS: 11 native parts, hierarchy, UV, independent instances; not legacy launch or full editor.');
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const draftKey='astral.3d.draft.02cl.v1';
const fixture=JSON.stringify({version:1,planes:[{id:1,yaw:0,pitch:0}],strokes:[{plane:1,shape:'line',points:[[0,0,0],[.1,.2,.3]],edges:[[0,1]],color:'#ffffff',width:.008}]});
const realProject=JSON.stringify({id:'named-project-test',name:'Säilytettävä projekti'});
const scopedFixture=JSON.stringify({version:1,planes:[{id:1,yaw:0,pitch:0}],strokes:[{plane:1,shape:'line',points:[[0,0,0],[.3,.2,.1]],edges:[[0,1]],color:'#ffeeaa',width:.008}]});
const guard=fs.readFileSync('experiments/UI03b/preview-storage.js','utf8');
const print=fs.readFileSync(src+'k04v-print.js','utf8');
const pageHtml='<!doctype html><html lang="fi"><head><meta charset="utf-8"><script src="/guard.js"></script><script>if(!window.AstralPreviewStorageUI03b?.isolated)throw Error("isolation missing");if(!sessionStorage.getItem("legacy-test-seeded")){localStorage.setItem('+JSON.stringify(draftKey)+','+JSON.stringify(scopedFixture)+');sessionStorage.setItem("legacy-test-seeded","1");}</script></head><body><main id="k04h-panel"></main><script src="/print.js"></script></body></html>';
const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://127.0.0.1').pathname;if(p==='/guard.js'||p==='/print.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(p==='/guard.js'?guard:print);}else if(p==='/preview'||p==='/seed'){res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'});res.end(p==='/preview'?pageHtml:'<!doctype html><title>Fixture</title>');}else{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});
 const ctx=await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{const l=window.localStorage,s=window.sessionStorage;window.originalSnapshot=()=>({local:Object.fromEntries(Array.from({length:l.length},(_,i)=>l.key(i)).sort().map(k=>[k,l.getItem(k)])),session:Object.fromEntries(Array.from({length:s.length},(_,i)=>s.key(i)).filter(k=>!k.startsWith('__astral.ui03b.preview.v1:')).sort().map(k=>[k,s.getItem(k)]))});});
 await page.goto(origin+'/seed');
 await page.evaluate(async ({draftKey,fixture,realProject})=>{localStorage.setItem(draftKey,fixture);localStorage.setItem('astral.menuCore02.activeProject.v1',realProject);sessionStorage.setItem('original-session','keep');await new Promise((resolve,reject)=>{const r=indexedDB.open('legacy-test-original-project',1);r.onupgradeneeded=()=>r.result.createObjectStore('projects');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction('projects','readwrite');t.objectStore('projects').put(realProject,'named');t.oncomplete=()=>{db.close();resolve()};t.onerror=()=>reject(t.error);}});},{draftKey,fixture,realProject});
 const original=await page.evaluate(()=>window.originalSnapshot());
 await page.goto(origin+'/preview');await page.locator('#k04v-sphere').waitFor();
 assert.equal(await page.evaluate(()=>window.AstralPreviewStorageUI03b?.isolated),true);
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),draftKey),scopedFixture);
 assert.deepEqual(await page.evaluate(()=>window.originalSnapshot()),original);
 const inventory=await page.evaluate(()=>['sphere','bed1','bed2','bed3'].map(view=>{const p=window.AstralK04V.build(view);return {view,valid:window.AstralK04V.validate(p),sectors:p.strokes.filter(x=>x.printSector).map(x=>x.printSector),ready:p.printPlan.printReady};}));
 assert.deepEqual(inventory.map(x=>x.sectors),[[1,2,3,4,5,6,7,8,9],[1,2,3,4],[5,6,7,8],[9]]);assert.ok(inventory.every(x=>x.valid&&!x.ready));
 page.once('dialog',d=>d.dismiss());await page.locator('#k04v-sphere').click();
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),draftKey),scopedFixture);
 const clickReload=async id=>{page.once('dialog',d=>d.accept());await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),page.locator(id).click()]);await page.locator('#k04v-sphere').waitFor();page.removeAllListeners('dialog');};
 await clickReload('#k04v-sphere');assert.equal(await page.evaluate(()=>window.AstralK04V.status().activeView),'sphere');
 // Later model views do not prompt because the draft is already K04V.
 for(const n of [1,2,3]){await clickReload('#k04v-bed'+n);assert.equal(await page.evaluate(()=>window.AstralK04V.status().activeView),'bed'+n);assert.deepEqual(await page.evaluate(()=>window.originalSnapshot()),original);}
 await clickReload('#k04v-restore');assert.equal(await page.evaluate(k=>localStorage.getItem(k),draftKey),scopedFixture);
 assert.deepEqual(await page.evaluate(()=>window.originalSnapshot()),original);
 // Direct legacy model query, including the native loader's query consumption and reload.
 page.once('dialog',d=>d.accept());await page.goto(origin+'/preview?model=reactor-print',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.AstralK04V?.status().activeView==='sphere'&&!new URLSearchParams(location.search).has('model'));await page.locator('#k04v-sphere').waitFor();
 assert.deepEqual(await page.evaluate(()=>window.originalSnapshot()),original);
 await clickReload('#k04v-restore');assert.equal(await page.evaluate(k=>localStorage.getItem(k),draftKey),scopedFixture);
 await page.goto(origin+'/seed');assert.deepEqual(await page.evaluate(()=>window.originalSnapshot()),original);
 const dbValue=await page.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('legacy-test-original-project',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,q=db.transaction('projects').objectStore('projects').get('named');q.onsuccess=()=>{resolve(q.result);db.close()};q.onerror=()=>reject(q.error);}}));
 assert.equal(dbValue,realProject);assert.deepEqual(errors,[]);
 console.log('K04V SOURCE BROWSER PASS: real source buttons, 9 sectors, 4+4+1, cancel, open, reload, restore, query launch, original local/session and seeded IndexedDB unchanged in isolated harness. Not full Astral.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
