// RECOVERY410 persistent working desk: the existing menu, actual local work.
// This candidate is deliberately limited to the approved preview host scope.
// No change to the original isolated pilot, model, terrain or offline paths.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const dir='dist/liitutaulu/';
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'workspace anchor '+a.slice(0,100));return s.replace(a,()=>b);};
const persistent=()=>{const q=new URLSearchParams(location.search);return window.AstralMenuCorePilot===true&&['/liitutaulu/','/liitutaulu/index.html'].includes(location.pathname)&&['workspace','menuCore','menuSkin','view'].every(k=>q.getAll(k).length===1)&&q.get('workspace')==='1'&&q.get('menuCore')==='1'&&q.get('menuSkin')==='1'&&q.get('view')==='3d'&&!['astralPreset','rabbitLoad','sharkTest','terrain02','seikkailu01','uiTest','placeTest','model','malli','serviceHandoff','diceBoard','clock08','clock09','astralAloitus'].some(k=>q.has(k));};
const marker='window.AstralPersistentWorkspace=('+persistent.toString()+')();';
new vm.Script(marker);
for(const [pilot,path,query,expected] of [
 [true,'/liitutaulu/','?view=3d&menuCore=1&menuSkin=1&workspace=1',true],
 [false,'/liitutaulu/','?view=3d&menuCore=1&menuSkin=1&workspace=1',false],
 [true,'/liitutaulu/','?view=3d&menuCore=1&menuSkin=1',false],
 [true,'/liitutaulu/','?view=3d&menuCore=1&menuSkin=1&workspace=1&terrain02=1',false],
 [true,'/liitutaulu/recovery410-sphere.html','?view=3d&menuCore=1&menuSkin=1&workspace=1',false]
]){const window={AstralMenuCorePilot:pilot};vm.runInNewContext(marker,{window,URLSearchParams,location:{pathname:path,search:query}});assert.equal(window.AstralPersistentWorkspace,expected);}
let html=fs.readFileSync(dir+'index.html','utf8');
const storage=/<script id="ui03-preview-storage">([\s\S]*?)<\/script>/;
const match=html.match(storage);assert.ok(match);
const script='if(!window.AstralPersistentWorkspace){\n'+match[1]+'\n}';
new vm.Script(script);
html=once(html,match[0],'<script id="recovery410-persistent-workspace">'+marker+'</script><script id="ui03-preview-storage">'+script+'</script>');
// Scope marker must execute before legacy destructive startup migrations.
assert.ok(html.indexOf('id="menu-core01-scope"')<html.indexOf('id="recovery410-persistent-workspace"'));
assert.ok(html.indexOf('id="recovery410-persistent-workspace"')<html.indexOf('id="k04w-early-boot"'));
const early=html.match(/<script id="k04w-early-boot">([\s\S]*?)<\/script>/);assert.ok(early);
const earlyCode='if(!window.AstralPersistentWorkspace){\n'+early[1]+'\n}';new vm.Script(earlyCode);
html=once(html,early[0],'<script id="k04w-early-boot">'+earlyCode+'</script>');
for(const key of ['astral.liitutaulu.b6.testclean.v1','astral.liitutaulu.b13c7.testclean.v1']){
 const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].filter(m=>m[1].includes(key)&&m[1].includes('testclean'));
 assert.equal(scripts.length,1,key);
 const m=scripts[0],start=m[0].indexOf('>')+1;
 const code='if(!window.AstralPersistentWorkspace){\n'+m[1]+'\n}';new vm.Script(code);
 html=once(html,m[0],m[0].slice(0,start)+code+'</script>');
}
fs.writeFileSync(dir+'index.html',html);
function patch(file,old,replacement){const p=dir+file,s=once(fs.readFileSync(p,'utf8'),old,replacement);new vm.Script(s);fs.writeFileSync(p,s);}
patch('ui01c.js',"if(!window.AstralPreviewStorageUI03b?.isolated){console.error('MENU-CORE01: isolated storage unavailable');return;}","if(!window.AstralPreviewStorageUI03b?.isolated&&window.AstralPersistentWorkspace!==true){console.error('MENU-CORE01: storage scope unavailable');return;}");
patch('02cz-3d.js',"window.AstralMenuCorePilot===true&&window.AstralPreviewStorageUI03b?.isolated===true&&q.get('menuSkin')==='1'","window.AstralMenuCorePilot===true&&(window.AstralPreviewStorageUI03b?.isolated===true||window.AstralPersistentWorkspace===true)&&q.get('menuSkin')==='1'");
patch('02cz-3d.js',"window.AstralMenuCore02Skin?.status?.().active===true&&window.AstralPreviewStorageUI03b?.isolated===true&&!sh01Test()","window.AstralMenuCore02Skin?.status?.().active===true&&(window.AstralPreviewStorageUI03b?.isolated===true||window.AstralPersistentWorkspace===true)&&!sh01Test()");
const dest='/liitutaulu/?view=3d&amp;menuCore=1&amp;menuSkin=1&amp;workspace=1';
for(const path of ['dist/index.html','dist/aloita/index.html']){
 const h=fs.readFileSync(path,'utf8');
 fs.writeFileSync(path,once(h,'class="card" href="/liitutaulu/"','class="card" href="'+dest+'"'));
}
for(const path of ['dist/aloita/aiempi/index.html','dist/liitutaulu/palapeli/index.html']){
 const h=fs.readFileSync(path,'utf8');
 fs.writeFileSync(path,once(h,'href="/liitutaulu/?view=3d&amp;menuCore=1&amp;menuSkin=1">Palaa omaan liitutauluun','href="'+dest+'">Palaa omaan liitutauluun'));
}
console.log('RECOVERY410 WORKSPACE: persistent preview desk, legacy cleanup guarded; no preset storage changes.');
