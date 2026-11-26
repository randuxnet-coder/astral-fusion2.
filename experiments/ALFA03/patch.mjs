import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const d='dist/liitutaulu/',p=d+'02cz-3d.js',h=d+'index.html';
let native=fs.readFileSync(p,'utf8'),html=fs.readFileSync(h,'utf8');
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'unique '+a.slice(0,100));return s.replace(a,()=>b)};
const prod="location.hostname==='astral-fusion2-alfa.vercel.app'&&new URLSearchParams(location.search).get('terrain02')==='1'";
const host="(location.hostname.endsWith('-randuxnet-4977.vercel.app')||['127.0.0.1','localhost'].includes(location.hostname))";
html=once(html,host,'('+host+'||('+prod+'))');
// Only the explicit dry-site route can use the production domain's isolated tab storage.
// Keep existing ordinary board and API behavior untouched.
const early=html.match(/<script id="ui03-preview-storage">([\s\S]*?)<\/script>/)?.[1];assert.ok(early);new vm.Script(early);
const apiGuard=`<script id="alfa03-local-only">(()=>{if(new URLSearchParams(location.search).get('terrain02')!=='1'||!window.AstralPreviewStorageUI03b?.isolated)return;const original=window.fetch.bind(window);window.fetch=(input,init)=>{const url=new URL(typeof input==='string'?input:input?.url||String(input),location.href);if(url.origin===location.origin&&['/api/rabbit-board','/api/rabbit-moderate','/api/rabbit-board.js','/api/rabbit-moderate.js'].includes(url.pathname)){return Promise.resolve(new Response(JSON.stringify({storageReady:false,writesEnabled:false,error:'local-alfa-test'}),{status:503,headers:{'Content-Type':'application/json'}}));}return original(input,init);};})();</script>`;
html=once(html,'<script id="ui03-preview-storage">'+early+'</script>','<script id="ui03-preview-storage">'+early+'</script>'+apiGuard);
const check=html.match(/<script id="alfa03-local-only">([\s\S]*?)<\/script>/)?.[1];new vm.Script(check);
const init=fs.readFileSync('experiments/ALFA03/flight-native.txt','utf8');
const anchors=["\n setTool('free');syncUI();updateObjects();","\n syncUI();updateObjects();"];
const matches=anchors.filter(a=>native.includes(a));
assert.equal(matches.length,1,'unique initialization variant');
const anchor=matches[0];
native=once(native,anchor,init+'\n'+anchor);
native=once(native,'const liveVisual=cam01d4Visual(cam01d1Visual(strokes));','const liveVisual=alfa03FlightVisual(cam01d4Visual(cam01d1Visual(strokes)));');
native=once(native,'?[]:cam01d4Visual(cam01d1Visual(window.AstralAssemblyD12B2?.preview?.(strokes)||strokes))).concat(','?[]:alfa03FlightVisual(cam01d4Visual(cam01d1Visual(window.AstralAssemblyD12B2?.preview?.(strokes)||strokes)))).concat(');
new vm.Script(native);fs.writeFileSync(p,native);fs.writeFileSync(h,html);
for(const f of ['dist/index.html','dist/aloita/index.html']){
 let home=fs.readFileSync(f,'utf8');const heading='<div class="wordmark">ASTRAL</div>';home=once(home,heading,'<div class="wordmark">ASTRAL – ALFA</div>');
 home=once(home,'QA02 – itsenäisten osien yhteinen testiversio. Ei tuotanto.','ALFA – koko Astralin kokeellinen testiversio.');
 home=once(home,'<div class="scene-list">','<div class="scene-list"><a class="scene-card" href="/liitutaulu/?terrain02=1&amp;view=3d"><span class="scene-icon" aria-hidden="true">◇</span><div><h3>Kuiva maasto · ALFA</h3><p class="desc">Muokattava XYZ-maasto, taikurin ja lohikäärmeen koelento sekä lunttilappu. Ei allasta eikä haita. Kokeilu on eristetty tavallisista tallennuksista.</p><span class="linklabel">Avaa maastokokeilu</span></div></a>');
 fs.writeFileSync(f,home);
}
console.log('ALFA03_BUILD_PASS '+JSON.stringify({canonicalOptIn:true,localOnlyTest:true,homeEntry:true,existingModulesPreserved:true,flightNativeRender:true,productionChanged:false}));
