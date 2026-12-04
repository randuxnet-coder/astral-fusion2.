// RECOVERY410: allow only the existing isolated adventure in the shared menu.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const dir='dist/liitutaulu/';
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'adventure anchor '+a.slice(0,100));return s.replace(a,()=>b);};
let html=fs.readFileSync(dir+'index.html','utf8');
const scope=html.match(/<script id="menu-core01-scope">([\s\S]*?)<\/script>/);assert.ok(scope);
let code=once(scope[1],"['seikkailu01','model','malli'].some(k=>q.has(k))","['model','malli'].some(k=>q.has(k))");
code=once(code,"const keys=['astralPreset','rabbitLoad','sharkTest','terrain02']","if(q.has('seikkailu01'))return q.getAll('seikkailu01').length===1&&q.get('seikkailu01')==='1'&&q.get('menuSkin')==='1'&&!['astralPreset','rabbitLoad','sharkTest','terrain02','uiTest','placeTest','workspace','serviceHandoff','diceBoard'].some(k=>q.has(k));\n const keys=['astralPreset','rabbitLoad','sharkTest','terrain02']");
new vm.Script(code);
for(const [query,expected] of [
 ['?view=3d&menuCore=1&menuSkin=1&seikkailu01=1',true],
 ['?view=3d&menuCore=1&menuSkin=1&seikkailu01=1&terrain02=1',false],
 ['?view=3d&menuCore=1&menuSkin=1&seikkailu01=1&workspace=1',false],
 ['?view=3d&menuCore=1&seikkailu01=1',false],
 ['?view=3d&seikkailu01=1',false],
]){const window={};vm.runInNewContext(code,{window,URLSearchParams,location:{hostname:'demo-randuxnet-4977.vercel.app',search:query}});assert.equal(window.AstralMenuCorePilot,expected);}
html=once(html,scope[0],'<script id="menu-core01-scope">'+code+'</script>');
// Keep the adventure's original namespace, never the ordinary menu pilot.
const guard=html.match(/<script id="ui03-preview-storage">([\s\S]*?)<\/script>/);assert.ok(guard);
const revised=once(guard[1],"!['sharkTest','terrain02'].some(k=>new URLSearchParams(location.search).has(k))","!['sharkTest','terrain02','seikkailu01'].some(k=>new URLSearchParams(location.search).has(k))");
new vm.Script(revised);html=once(html,guard[0],'<script id="ui03-preview-storage">'+revised+'</script>');
// The existing dedicated launch/back controls stay reachable, outside the
// native drawing area. Do not mount another animation engine or toolbar.
fs.writeFileSync(dir+'index.html',html);
const lib=dir+'d16zk-project-library.js';
let js=fs.readFileSync(lib,'utf8');
js=once(js,"!['astralPreset','rabbitLoad','sharkTest','terrain02'].some(k=>new URLSearchParams(location.search).has(k))","!['astralPreset','rabbitLoad','sharkTest','terrain02','seikkailu01'].some(k=>new URLSearchParams(location.search).has(k))");
new vm.Script(js);fs.writeFileSync(lib,js);
const old='/liitutaulu/?view=3d&amp;seikkailu01=1';
const dest=old+'&amp;menuCore=1&amp;menuSkin=1';
for(const path of ['dist/index.html','dist/aloita/index.html','dist/observatorio/index.html','dist/observatorio/en.html']){
 let h=fs.readFileSync(path,'utf8');const needle='href="'+old+'"';
 h=once(h,needle,'href="'+dest+'"');fs.writeFileSync(path,h);
}
console.log('RECOVERY410 ADVENTURE: unified menu on isolated existing adventure, independent storage and native launch.');
