import fs from 'node:fs';import assert from 'node:assert/strict';import cp from 'node:child_process';
import './test-ui03a.mjs';
const d='dist/liitutaulu/',p=d+'ui02a-quick.js',m=d+'ui01c.js';
function once(s,a,b){assert.equal(s.split(a).length,2,'anchor '+a.slice(0,140));return s.replace(a,b);}
let quick=fs.readFileSync(p,'utf8'),menu=fs.readFileSync(m,'utf8');
const enabled="new URLSearchParams(location.search).get('uiTest')==='1'";
quick=once(quick,"const $=id=>","const ui03="+enabled+";let diagnostics={faults:[],conflicts:[]};\nconst $=id=>");
quick=once(quick,"if(available){try{next=P.normalize(P.choose([...providers.values()]));}catch(e){console.warn('UI02a provider',e);}}","if(available){try{if(ui03){const resolved=P.choosePrioritized([...providers.entries()],current?.providerId);next=resolved.selected;diagnostics={faults:resolved.faults,conflicts:resolved.conflicts};}else next=P.normalize(P.choose([...providers.values()]));}catch(e){console.warn('UI02a provider',e);}}");
quick=once(quick,"caption.textContent=next.title;","caption.textContent=next.title+(ui03&&diagnostics.conflicts.length?tr(' · Keskeneräinen toiminto',' · Transaction in progress'):'');");
quick=once(quick,"window.AstralQuickUI02a=Object.freeze({register});","window.AstralQuickUI02a=Object.freeze({register,unregister:id=>providers.delete(id),status:()=>({version:ui03?'UI03a':'UI02a',context:current?.context||null,owner:current?.providerId||null,actions:current?.actions.map(({id,label,disabled})=>({id,label,disabled}))||[],...diagnostics})});");
quick=once(quick,"const key=P.signature(next),show=","const key=P.signature(next)+(ui03?JSON.stringify(diagnostics):''),show=");
quick=once(quick,"document.head.append(css);","if(ui03)css.textContent+='\\n#ui02a-quick button{min-height:44px!important;min-width:44px!important}';document.head.append(css);");
menu=once(menu,"let closing=false,entered=false,scheduled=false,active=null,","const ui03="+enabled+";let requested=null;let closing=false,entered=false,scheduled=false,active=null,");
menu=once(menu,"const chosen=opened.includes(active)?active:opened.at(-1);","const key=ui03?window.AstralQuickPolicyUI02a.resolvePanel(opened.map(g=>g.key),requested?.key,active?.key):null;const chosen=ui03?opened.find(g=>g.key===key):(opened.includes(active)?active:opened.at(-1));requested=null;");
menu=once(menu,"closeOthers(g);active=g;schedule();","closeOthers(g);active=g;if(ui03)requested=g;schedule();");
menu=once(menu,"function finish(){closeOthers();mark(null);schedule();}","function finish(){requested=null;closeOthers();mark(null);schedule();}");
menu=once(menu,"function mark(g){active=g;","function mark(g){if(ui03){for(const x of groups){const el=$(x.panel);if(el&&x.kind!=='details'&&el.inert===open(x))el.inert=!open(x);}}active=g;");
fs.writeFileSync(p,quick);fs.writeFileSync(m,menu);fs.copyFileSync('experiments/UI03a/ui03a-policy.js',d+'ui02a-policy.js');
// The editor coordinator reads the policy during its deferred script evaluation.
// Load the extended UI03a policy before ui01c.js, not merely before place01-ui.js.
let html=fs.readFileSync(d+'index.html','utf8');
const policyTag='<script src="./ui02a-policy.js?v=UI02A" defer></script>';
const menuTag='<script src="./ui01c.js?v=UI01C" defer></script>';
assert.equal(html.split(policyTag).length,2,'unique UI03a policy script tag');
assert.equal(html.split(menuTag).length,2,'unique UI01c coordinator script tag');
html=html.replace(policyTag,'').replace(menuTag,policyTag+menuTag);
assert.ok(html.indexOf(policyTag)<html.indexOf(menuTag),'UI03a policy must load before UI01c coordinator');
fs.writeFileSync(d+'index.html',html);
// For real browser regression on the local CI web server only. Existing
// preview host behavior and production hostname remain unchanged.
const host="location.hostname.endsWith('-randuxnet-4977.vercel.app')";
const local="("+host+"||(['127.0.0.1','localhost'].includes(location.hostname)&&"+enabled+"))";
let patched=0;
for(const file of [...fs.readdirSync(d).filter(n=>/\.(js|html)$/.test(n)).map(n=>d+n),'dist/r6-scene-launcher.js']){
 let s=fs.readFileSync(file,'utf8');if(!s.includes('sharkTest')||!s.includes(host))continue;
 s=s.split(host).join(local);fs.writeFileSync(file,s);patched++;if(file.endsWith('.js'))cp.execFileSync(process.execPath,['--check',file]);
}
assert.ok(patched>=5);for(const file of [p,m,d+'ui02a-policy.js'])cp.execFileSync(process.execPath,['--check',file]);
console.log('UI03a INTEGRATION PASS '+JSON.stringify({prioritizedQuickBar:true,existingMenuCoordinator:true,existingProviders:true,policyBeforeMenuCoordinator:true,localTestGuards:patched,productionEnabled:false,browser:'NOT TESTED'}));
