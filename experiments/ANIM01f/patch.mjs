import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import cp from 'node:child_process';
const d='dist/liitutaulu/',p=d+'02cz-3d.js',h=d+'index.html';let s=fs.readFileSync(p,'utf8'),html=fs.readFileSync(h,'utf8');
function once(t,a,b){assert.equal(t.split(a).length,2,'anchor '+a.slice(0,100));return t.replace(a,b);}
const no=()=>{},ctx=vm.createContext({document:{documentElement:{lang:'fi'},readyState:'loading',body:{},addEventListener:no},localStorage:{getItem:()=>null},matchMedia:()=>({matches:true}),MutationObserver:class{observe(){}},console});ctx.window=ctx;ctx.addEventListener=no;
vm.runInContext(fs.readFileSync('board-source/board/liitutaulu/k04o-puppet.js','utf8'),ctx,{timeout:2000});const strokes=JSON.parse(JSON.stringify(ctx.AstralK04O.exportXYZ().strokes));assert.equal(strokes.length,11);
fs.writeFileSync(d+'anim01f-puppet.json',JSON.stringify(strokes));
const dir='experiments/ANIM01f/';for(const n of ['whole-body-grab.mjs','grab-editor.mjs','preview.mjs'])fs.copyFileSync(dir+n,d+n);
s=once(s,' // Window capture precedes legacy group/magnet handlers on the same canvas.',fs.readFileSync(dir+'native.txt','utf8')+'\n // Window capture precedes legacy group/magnet handlers on the same canvas.');
s=once(s,'function localSave(){','function localSave(){\n  if(window.__astralGrabTest)return;');
s=once(s,'  if(!gl)return;\n  const drawn=',"  if(window.__astralGrabTest&&window.AstralGrabPreview)skinPolygons=window.AstralGrabPreview.polygons();\n  if(!gl)return;\n  const drawn=");
s=once(s,'const drawn=!isolatedStudy&&historyShown?', 'const drawn=!window.__astralGrabTest&&!isolatedStudy&&historyShown?');
s=once(s,'const localItems=b2Visual.concat(drawing?[drawing]:[],b13c5Preview?[b13c5Preview]:[]);','const localItems=window.__astralGrabTest?[]:b2Visual.concat(drawing?[drawing]:[],b13c5Preview?[b13c5Preview]:[]);');
s=once(s,'if(historyShown&&!window.AstralBasementD15A?.active?.()', 'if(!window.__astralGrabTest&&historyShown&&!window.AstralBasementD15A?.active?.()');
s=once(s,'for(const [i,item] of ((window.AstralBasementD15A?.active?.()', 'for(const [i,item] of (window.__astralGrabTest?[]:((window.AstralBasementD15A?.active?.()');
s=once(s,'?[]:(drawing?[drawing]:[])).entries()){if(item.skin', '?[]:(drawing?[drawing]:[]))).entries()){if(item.skin');
html=once(html,'<script id="k04w-early-boot">','<script>window.__astralGrabTest=(location.hostname.endsWith("-randuxnet-4977.vercel.app")||["localhost","127.0.0.1"].includes(location.hostname))&&new URLSearchParams(location.search).get("grabTest")==="1";</script>\n<script id="k04w-early-boot">');
html=once(html," const q=new URLSearchParams(location.search);"," const q=new URLSearchParams(location.search);\n if(window.__astralGrabTest)return;");
html=once(html,'</body>','<script type="module">if(window.__astralGrabTest)import("./preview.mjs").catch(e=>{console.error("ANIM01f",e);document.body.classList.remove("anim01f-preview");const n=document.getElementById("hint");if(n)n.textContent="Tartuntatesti ei käynnistynyt.";});</script>\n</body>');
// Reuse the native shark test's existing volatile-scene isolation, without
// altering the normal board or enabling any shark-only controls in grabTest.
const sharkPredicate="location.hostname.endsWith('-randuxnet-4977.vercel.app')&&new URLSearchParams(location.search).get('sharkTest')==='1'";
const isolated='(window.__astralGrabTest||('+sharkPredicate+'))';
s=once(s,'const ui01bIsolatedTest=('+sharkPredicate+');','const ui01bIsolatedTest='+isolated+';');
s=once(s,'function frameCity(points){','function frameCity(points){\n     if(window.__astralGrabTest){console.info("ANIM01f: suppressed legacy city framing");return;}');
const deskPath=d+'k04w-workdesk.js',launcherPath='dist/r6-scene-launcher.js';
for(const path of [deskPath,launcherPath]){
 let code=fs.readFileSync(path,'utf8');code=once(code,sharkPredicate,isolated);fs.writeFileSync(path,code);cp.execFileSync(process.execPath,['--check',path]);
}
// Guard the asynchronous city creator and a previously pending house build
// before any geometry or local project data can be touched.
const animatorPath=d+'animator-d05a.js',starterPath=d+'d16k-starter.js';
let animator=fs.readFileSync(animatorPath,'utf8'),starter=fs.readFileSync(starterPath,'utf8');
animator=once(animator,'async function openCity(){','async function openCity(){\n if(window.__astralGrabTest){console.info("ANIM01f: suppressed legacy city startup");return;}');
starter=once(starter,'function boot(){','function boot(){\n if(window.__astralGrabTest)return;');
fs.writeFileSync(animatorPath,animator);fs.writeFileSync(starterPath,starter);
for(const path of [animatorPath,starterPath])cp.execFileSync(process.execPath,['--check',path]);
assert.match(s,/const ui01bIsolatedTest=\(window\.__astralGrabTest/);
assert.match(s,/const d=ui01bIsolatedTest\?null/);
assert.match(s,/if\(ui01bIsolatedTest\)return;/);
console.log('ANIM01f2: native volatile draft, legacy workdesk/scene/house startup and city framing isolated');
fs.writeFileSync(p,s);fs.writeFileSync(h,html);
for(const n of [p,d+'preview.mjs',d+'grab-editor.mjs',d+'whole-body-grab.mjs'])cp.execFileSync(process.execPath,['--check',n]);
console.log('ANIM01f PASS: original 11-part puppet; existing board renderer; opt-in preview only');
