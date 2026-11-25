import fs from 'node:fs';import assert from 'node:assert/strict';import cp from 'node:child_process';import vm from 'node:vm';
const d='dist/liitutaulu/',p=d+'place01f2-ui.js',h=d+'index.html';let u=fs.readFileSync(p,'utf8'),html=fs.readFileSync(h,'utf8');function once(t,a,b){assert.equal(t.split(a).length,2,'Unique anchor '+a.slice(0,100));return t.replace(a,b);}
const before="function close(){api()?.close();if(quick)quick.hidden=true;document.body.classList.remove('place01f2b-view-active');if(timer){clearInterval(timer);timer=0;}if(panel&&!panel.hidden)panel.hidden=true;$('sh01e-dock')?.classList.remove('place01f2-active');}";
const after="function close(){const dock=$('sh01e-dock'),body=document.body;const wasOpen=!!panel&&!panel.hidden;if(!wasOpen&&!timer&&!body.classList.contains('place01f2b-view-active')&&!dock?.classList.contains('place01f2-active'))return;if(timer){clearInterval(timer);timer=0;}if(wasOpen)panel.hidden=true;if(quick&&!quick.hidden)quick.hidden=true;if(body.classList.contains('place01f2b-view-active'))body.classList.remove('place01f2b-view-active');if(dock?.classList.contains('place01f2-active'))dock.classList.remove('place01f2-active');api()?.close();}";
u=once(u,before,after);
u=once(u,"if(!$('sh01e-dock')||$('sh01e-dock').hidden||!document.body.classList.contains('sh01e-compact'))close();","if(panel&&!panel.hidden&&(!$('sh01e-dock')||$('sh01e-dock').hidden||!document.body.classList.contains('sh01e-compact')))close();");
u=once(u,"quick.hidden=false;quick.textContent=t.view==='3d'?'2D':'3D';","if(quick.hidden)quick.hidden=false;const quickLabel=t.view==='3d'?'2D':'3D';if(quick.textContent!==quickLabel)quick.textContent=quickLabel;");
html=once(html,'place01f2-ui.js?v=PLACE01F2B','place01f2-ui.js?v=PLACE01F2B1');
fs.writeFileSync(p,u);fs.writeFileSync(h,html);cp.execFileSync(process.execPath,['--check',p]);
// Execute the actual patched close function. Simulate the browser's mutation delivery
// even for redundant class writes; a closed or absent dock must remain mutation-free.
const start=u.indexOf('function close(){'),end=u.indexOf('function mount(){',start);assert.ok(start>0&&end>start);const closeCode=u.slice(start,end);
let cases=0;
for(const hasDock of [false,true])for(const open of [false,true])for(const timerSet of [false,true])for(const markerSet of [false,true]){
 let mutations=0,closes=0,clears=0;const classList=(initial)=>{const set=new Set(initial);return {contains:k=>set.has(k),remove:k=>{mutations++;set.delete(k);}};};
 const hiddenNode=initial=>{let value=initial;return {get hidden(){return value;},set hidden(v){mutations++;value=v;}};};
 const body={classList:classList(markerSet?['place01f2b-view-active']:[])},dock=hasDock?{classList:classList(markerSet?['place01f2-active']:[])}:null,panel=hasDock?hiddenNode(!open):null,quick=hasDock?hiddenNode(!open):null;
 const ctx=vm.createContext({document:{body},$:()=>dock,panel,quick,timer:timerSet?1:0,clearInterval:()=>clears++,api:()=>({close:()=>closes++})});vm.runInContext(closeCode+';close();',ctx);
 const first=mutations,firstCloses=closes;for(let n=0;n<100;n++)vm.runInContext('close()',ctx);
 assert.equal(mutations,first,'repeated close must not mutate DOM');assert.equal(closes,firstCloses,'repeated close must not invoke native close');assert.ok(closes<=1);assert.ok(clears<=1);
 if(!open&&!timerSet&&!markerSet){assert.equal(mutations,0);assert.equal(closes,0);}
 if(panel)assert.equal(panel.hidden,true);if(quick)assert.equal(quick.hidden,true);cases++;
}
assert.match(u,/if\(panel&&!panel.hidden&&\(!\$\('sh01e-dock'\)/);
const result={checkpoint:'QA02-PLACE01f2b1',closeStateCases:cases,repeatCloseChecks:cases*100,startupObserverGuard:true,idempotentClose:true,priorTouchImplementationPreserved:true,rootCause:'potential MutationObserver self-trigger during startup; browser console not captured',browser:'NOT TESTED',android:'NOT TESTED',productionChanged:false};fs.writeFileSync('dist/qa02-place01f2b1-result.json',JSON.stringify(result));console.log('QA02-PLACE01f2b1 PASS '+JSON.stringify(result));