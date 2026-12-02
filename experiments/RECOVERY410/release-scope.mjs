// RECOVERY410: public HTTPS release routing must not require a Vercel hostname.
// Preserve the historical HTTP preview/test paths. Do not change offline builds.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const dir='dist/liitutaulu/';
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'release scope anchor '+a.slice(0,120));return s.replace(a,()=>b);};
const preview="host.endsWith('-randuxnet-4977.vercel.app')";
const normalize=()=>{
 const q=new URLSearchParams(location.search);
 if(location.protocol!=='https:'||location.hostname.endsWith('-randuxnet-4977.vercel.app')||!['/liitutaulu/','/liitutaulu/index.html'].includes(location.pathname))return;
 // Only ordinary desk links; never turn a model, preset, Tarot handoff or
 // mixed/unknown query into an ordinary mutable workspace.
 const allowed=['view','menuCore','menuSkin','workspace','lang'];
 if([...q.keys()].some(k=>!allowed.includes(k)||q.getAll(k).length!==1))return;
 if(['menuCore','menuSkin','workspace'].some(k=>q.has(k)&&q.get(k)!=='1')||(q.has('view')&&q.get('view')!=='3d'))return;
 const u=new URL(location.href);
 for(const [k,v] of [['view','3d'],['menuCore','1'],['menuSkin','1'],['workspace','1']])u.searchParams.set(k,v);
 if(u.href!==location.href)history.replaceState(history.state,'',u);
};
const normalizeCode='('+normalize.toString()+')();';new vm.Script(normalizeCode);
for(const file of ['index.html',...fs.readdirSync(dir).filter(n=>/^recovery410-.*\.html$/.test(n))]){
 let html=fs.readFileSync(dir+file,'utf8');
 const scope=html.match(/<script id="menu-core01-scope">([\s\S]*?)<\/script>/);assert.ok(scope,file);
 // New hosts require HTTPS and both explicit menu flags. The already tested
 // preview hosts retain their old query contract.
 let code=once(scope[1],'!'+preview,"(!"+preview+"&&(location.protocol!=='https:'||q.get('menuSkin')!=='1'||q.getAll('menuCore').length!==1||q.getAll('menuSkin').length!==1))");
 new vm.Script(code);
 if(file==='index.html'){
  for(const [hostname,protocol,query,expected] of [
   ['astral-fusion2-alfa.vercel.app','https:','?view=3d&menuCore=1&menuSkin=1&workspace=1',true],
   ['example.invalid','https:','?view=3d&menuCore=1&menuSkin=1&astralPreset=house',true],
   ['example.invalid','https:','?view=3d&menuCore=1&menuSkin=1&seikkailu01=1',true],
   ['example.invalid','https:','?view=3d&menuCore=1&menuSkin=1&terrain02=1',true],
   ['example.invalid','http:','?view=3d&menuCore=1&menuSkin=1&workspace=1',false],
   ['example.invalid','https:','?menuCore=1',false],
   ['example.invalid','https:','?menuCore=1&menuSkin=1&astralPreset=house&terrain02=1',false],
   ['demo-randuxnet-4977.vercel.app','http:','?menuCore=1',true]
  ]){const window={};vm.runInNewContext(code,{window,URLSearchParams,location:{hostname,protocol,search:query}});assert.equal(window.AstralMenuCorePilot,expected,hostname+query);}
 }
 html=once(html,scope[0],(file==='index.html'?'<script id="recovery410-public-entry">'+normalizeCode+'</script>':'')+'<script id="menu-core01-scope">'+code+'</script>');
 const preset=html.match(/<script id="astral-preset-scope">([\s\S]*?)<\/script>/);assert.ok(preset,file);
 const p=once(preset[1],'!'+preview,"(!"+preview+"&&!(location.protocol==='https:'&&window.AstralMenuCorePilot===true))");
 new vm.Script(p);html=once(html,preset[0],'<script id="astral-preset-scope">'+p+'</script>');
 fs.writeFileSync(dir+file,html);
}
const p=dir+'d17s-circus.js';let js=fs.readFileSync(p,'utf8');
js=once(js,'if(!'+preview+')return null;',"if(!"+preview+"&&!(location.protocol==='https:'&&window.AstralMenuCorePilot===true))return null;");
js=once(js,"if(location.hostname.endsWith('-randuxnet-4977.vercel.app')){installPresetMenu();return;}","if(location.hostname.endsWith('-randuxnet-4977.vercel.app')||window.AstralMenuCorePilot===true){installPresetMenu();return;}");
new vm.Script(js);fs.writeFileSync(p,js);
// Public house/UFO entry links must return to the real persistent desk.
const old=encodeURIComponent('/liitutaulu/?view=3d&menuCore=1&menuSkin=1');
const next=encodeURIComponent('/liitutaulu/?view=3d&menuCore=1&menuSkin=1&workspace=1');
for(const f of ['dist/index.html','dist/aloita/index.html']){
 let h=fs.readFileSync(f,'utf8');assert.equal(h.split('presetReturn='+old).length,3,f);
 h=h.replaceAll('presetReturn='+old,'presetReturn='+next);fs.writeFileSync(f,h);
}
console.log('RECOVERY410 RELEASE SCOPE PASS: explicit public HTTPS scope, preview compatibility, persistent scene return.');
