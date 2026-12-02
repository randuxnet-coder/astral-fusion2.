// Test-build instrumentation only. Never invoked by the production build.
// The scope test is inside the existing native project-library closure.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const path='dist/liitutaulu/d16zk-project-library.js';
const source=fs.readFileSync(path,'utf8');
const anchor='working:workingProject,';
assert.equal(source.split(anchor).length,2,'native project scope hook must be unique');
const hook="working:workingProject,aiA1TestScope:()=>{const q=new URLSearchParams(location.search);return workingScope()&&window.AstralMenuCorePilot===true&&!window.AstralPresetScope&&!['astralPreset','rabbitLoad','sharkTest','terrain02','uiTest','placeTest','serviceHandoff','seikkailu01','sceneLaunch','diceBoard'].some(k=>q.has(k))?'workspace':'unavailable';},";
const patched=source.replace(anchor,hook);
new vm.Script(patched);
fs.writeFileSync(path,patched);
fs.copyFileSync(new URL('./native-context.mjs',import.meta.url),'dist/liitutaulu/ai-a1-test-context.mjs');
console.log('Native scope test hook installed in disposable dist only');
