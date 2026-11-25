import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';import vm from 'node:vm';
const root='dist',p=path.join(root,'reaktori','index.html');
function files(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(d,e.name)):[path.join(d,e.name)])}
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');const before=new Map(files(root).map(f=>[f,hash(f)]));
let html=fs.readFileSync(p,'utf8'),original=html;const condition="new URLSearchParams(location.search).get('astralView')==='reactor-start'";
const changes=[];
function edit(id,replacements){const re=new RegExp('<script id="'+id+'">[\\s\\S]*?<\\/script>','g');const found=[...html.matchAll(re)];assert.equal(found.length,1,id);const old=found[0][0];let s=old;
 for(const [a,b] of replacements){assert.equal(s.split(a).length,2,id+' '+a);s=s.replace(a,()=>b);}
 new vm.Script(s.slice(s.indexOf('>')+1,-9));html=html.replace(old,()=>s);changes.push({id,old,now:s});}
edit('cutaway-first-startup-v0116',[["function startCutawayFirst(){","function startCutawayFirst(){\n    if("+condition+")return;"]]);
edit('astral-cutaway07-live-dock',[["  applyDock(preferred==='float',{save:false});","  if("+condition+")preferred='anchor';\n  applyDock(preferred==='float',{save:false});"]]);
edit('astral-fullscreen-opening40-runtime',[[" // A fresh opening always uses fullscreen until the user explicitly anchors. No persistent layout surprise.\n enter();"," // A fresh opening always uses fullscreen except the explicit settings-page entry.\n if(!("+condition+"))enter();"]]);
edit('astral-startup-cycle38-runtime',[
["let phase=0,progress=0,playing=false,visible=true,loop=true","let phase=0,progress=0,playing=false,visible=!("+condition+"),loop=true"],
["let tourEntryViewCaptured=true;","let tourEntryViewCaptured=visible;"],
["  changePhase(0);updateThermal60();refreshButtons();syncCyclePlacement58();","  if(visible){changePhase(0);updateThermal60();}else overlay.hidden=true;\n  refreshButtons();syncCyclePlacement58();"],
["  if(!prefersReduced)play();else pause();","  if(visible&&!prefersReduced)play();else pause();"]]);
edit('astral-cutaway10-43-js',[["requestAnimationFrame(()=>requestAnimationFrame(()=>{if(mode3.disabled)enter();}));","requestAnimationFrame(()=>requestAnimationFrame(()=>{if(mode3.disabled&&!("+condition+"))enter();}));"]]);
const oldReturn=[...html.matchAll(/<script id="qa02-obs03-start">[\s\S]*?<\/script>/g)];assert.equal(oldReturn.length,1);
const replacement='<script id="qa02-obs04-entry">(function(){const q=new URLSearchParams(location.search);if(q.get("astralView")!=="reactor-start")return;document.documentElement.dataset.obs04Entry="settings";function init(){const lang=q.get("lang"),b=document.getElementById("langBtn"),label=String(b?.textContent||"").trim();if(b&&((lang==="en"&&label==="EN")||(lang==="fi"&&label==="FI")))b.click();}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();})();</script>';
new vm.Script(replacement.slice(replacement.indexOf('>')+1,-9));html=html.replace(oldReturn[0][0],()=>replacement);
let reverse=html.replace(replacement,()=>oldReturn[0][0]);for(const c of changes)reverse=reverse.replace(c.now,()=>c.old);assert.equal(reverse,original,'Only six scoped script edits');
for(const q of ['','?lang=fi','?astralView=plant-anchored','?astralView=reactor-start&lang=fi','?astralView=reactor-start&lang=en','?astralView=unknown']){
 const settings=q.includes('astralView=reactor-start');assert.equal(vm.runInNewContext(condition,{URLSearchParams,location:{search:q}}),settings);
 const s=changes[0].now;let switched=0,opened=0,fullscreen=0;const panel={dataset:{},classList:{contains:()=>true,add:()=>fullscreen++}};const btn={click:()=>opened++,setAttribute(){}};const doc={readyState:'complete',getElementById:id=>id==='cutaway-expanded-panel'?panel:btn,body:{classList:{add(){}}}};
 vm.runInNewContext(s.slice(s.indexOf('>')+1,-9),{URLSearchParams,location:{search:q},document:doc,window:{IFE:{UI:{switchTab(){switched++}},Cutaway:{renderExpanded(){}}}},setTimeout:f=>f(),requestAnimationFrame:f=>f()});
 assert.equal(switched,settings?0:1);assert.equal(opened,settings?0:1);assert.equal(fullscreen,settings?0:1);
}
assert.equal((html.match(/id="reactor-3d-canvas-v0130"/g)||[]).length,(original.match(/id="reactor-3d-canvas-v0130"/g)||[]).length);
assert.ok(html.includes("floatButton.addEventListener('click'"));assert.ok(html.includes("addEventListener('click',()=>requestAnimationFrame(enter))"));assert.ok(html.includes("open2D.addEventListener('click',enter)"));assert.ok(html.includes("anchored.addEventListener('click',startOver)"));
for(const [f,lang] of [['index.html','fi'],['en.html','en']])assert.ok(fs.readFileSync(path.join(root,'observatorio',f),'utf8').includes('/reaktori/?astralView=reactor-start&amp;lang='+lang));
fs.writeFileSync(p,html);for(const [f,sha] of before)if(f!==p)assert.equal(hash(f),sha,f);assert.equal(files(root).length,before.size);
console.log('QA02-OBS04 PASS '+JSON.stringify({changedScripts:changes.map(c=>c.id).concat('qa02-obs03-start -> qa02-obs04-entry'),routeCases:6,cutawayStartupCases:6,syntax:'pass',unchangedFiles:before.size-1,changedFiles:1,offline:'unchanged',ordinaryStartup:'original branches preserved',android:'NOT TESTED',browser:'NOT TESTED'}));