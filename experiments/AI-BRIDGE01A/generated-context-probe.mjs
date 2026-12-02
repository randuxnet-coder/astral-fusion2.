// A1 development branch build integration, not an external API or command executor.
// Install one synchronous reader inside the native project-library closure.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const path='dist/liitutaulu/d16zk-project-library.js';
const source=fs.readFileSync(path,'utf8');
const anchor='working:workingProject,';
assert.equal(source.split(anchor).length,2,'native project scope hook must be unique');
const moduleSource=fs.readFileSync(new URL('./native-context.mjs',import.meta.url),'utf8');
const reader=moduleSource.replace(/^export function /gm,'function ');
assert.equal((moduleSource.match(/^export function /gm)||[]).length,2,'unexpected native module exports');
assert.ok(!/^\s*(import|export)\s/m.test(reader),'native context must remain self-contained');
const hook=`working:workingProject,readAIContext:(()=>{\n${reader}\n
 const scope=()=>{const q=new URLSearchParams(location.search);
  return workingScope()&&window.AstralMenuCorePilot===true&&!window.AstralPresetScope&&
   !['astralPreset','rabbitLoad','sharkTest','terrain02','uiTest','placeTest','serviceHandoff','seikkailu01','sceneLaunch','diceBoard'].some(k=>q.has(k))?'workspace':'unavailable';
 };
 return ()=>readNativeContext({scope,library:window.AstralProjectLibraryD16ZK,board:window.AstralBoard3D,animation:window.AstralAnimationBridge});
})(),`;
const patched=source.replace(anchor,()=>hook);
assert.ok(!patched.includes('aiA1TestScope'),'test-only hook must not be present');
new vm.Script(patched);
fs.writeFileSync(path,patched);
console.log('A1 native read-only context integrated into the editor build');
