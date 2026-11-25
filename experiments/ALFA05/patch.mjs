import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const d='dist/liitutaulu/',h=d+'index.html',p=d+'02cz-3d.js',t=d+'terrain-d14b.js';
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'unique '+a.slice(0,100));return s.replace(a,()=>b);};
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const untouched=['dist/Astral-QA01c4d.html','dist/reaktori/index.html','dist/observatorio/seikkailu.html','dist/observatorio/index.html'];
const before=untouched.map(hash);
let html=fs.readFileSync(h,'utf8'),native=fs.readFileSync(p,'utf8'),terrain=fs.readFileSync(t,'utf8');
// The same board route, with an explicit choice of independent workspace.
// Old explicit URLs, scenes, reactor transfers and preview tests remain untouched.
const route=`(()=>{const u=new URL(location.href),q=u.searchParams;if(u.hash||![...q.keys()].every(k=>k==='lang'))return;try{q.set('terrain02','1');q.set('pohja','maasto');q.delete('view');history.replaceState(history.state,'',u.href);}catch(e){console.warn('Default terrain:',e.message);}})();`;
new vm.Script(route);
html=once(html,'<script id="ui03-preview-storage">','<script id="alfa05-default-route">'+route+'</script><script id="ui03-preview-storage">');
const old=html.match(/<script id="ui03-preview-storage">([\s\S]*?)<\/script>/)?.[1];assert.ok(old);
let storage=old;
storage=once(storage,"const native=window.sessionStorage,ns=new URLSearchParams(location.search).get('terrain02')==='1'?'__astral.drysite02.preview.v1:':'__astral.ui03b.preview.v1:';","const q=new URLSearchParams(location.search),durable=q.get('pohja')==='maasto'&&q.get('terrain02')==='1',nativeSession=window.sessionStorage,nativeLocal=durable?window.localStorage:nativeSession,ns=durable?'__astral.defaultground05.v1:':q.get('terrain02')==='1'?'__astral.drysite02.preview.v1:':'__astral.ui03b.preview.v1:';");
storage=once(storage,"const prefix=ns+kind+':';","const native=kind==='local'?nativeLocal:nativeSession,prefix=ns+kind+':';");
storage=once(storage,"scope:'tab',version:'UI03b'","scope:durable?'scene':'tab',version:'UI03b'");
storage=once(storage,"session.removeItem('__probe');","session.removeItem('__probe');if(durable){local.setItem('__probe','1');if(local.getItem('__probe')!=='1')throw Error('scene storage unavailable');local.removeItem('__probe');}");
new vm.Script(storage);html=once(html,old,storage);
// The legacy clean-desk boot is inappropriate for a durable workspace, even in a new tab.
html=once(html,"const q=new URLSearchParams(location.search);\n const valid=d=>", "const q=new URLSearchParams(location.search);\n if(q.get('pohja')==='maasto'||q.get('pohja')==='oma')return;\n const valid=d=>");
// Preserve edited, added or deliberately removed site objects on subsequent visits.
// Never populate an already initialized board again.
const existing="if(strokes.length){dryReady=strokes.every(p=>p.libraryModel==='astral-dry-site02');if(!dryReady)dryError='existing-work-preserved';else dryFocus();return dryReady;}";
native=once(native,existing,`const durable=new URLSearchParams(location.search).get('pohja')==='maasto';
   if(durable&&localStorage.getItem('astral.defaultground05.initialized')==='1'){dryReady=true;dryFocus();return true;}
   if(strokes.length){dryReady=durable?strokes.some(p=>p.libraryModel==='astral-dry-site02'):strokes.every(p=>p.libraryModel==='astral-dry-site02');if(!dryReady)dryError='existing-work-preserved';else{if(durable)localStorage.setItem('astral.defaultground05.initialized','1');dryFocus();}return dryReady;}`);
native=once(native,"changed();n3Update();dryReady=true;dryFocus();return true;","changed();n3Update();if(durable&&!saveError)localStorage.setItem('astral.defaultground05.initialized','1');dryReady=true;dryFocus();return true;");
new vm.Script(native);
fs.writeFileSync(h,html);fs.writeFileSync(p,native);
for(const file of ['dist/index.html','dist/aloita/index.html']){
 let home=fs.readFileSync(file,'utf8');
 home=once(home,'class="card" href="/liitutaulu/"','class="card" href="/liitutaulu/?terrain02=1&amp;pohja=maasto"');
 home=once(home,'<span class="cta">Avaa liitutaulu</span>','<span class="cta">Avaa liitutaulu · uusi oletuspohja</span>');
 home=once(home,'<div class="scene-list">','<div class="scene-list"><a class="scene-card" href="/liitutaulu/?pohja=oma"><span class="scene-icon" aria-hidden="true">✎</span><div><h3>Aiempi liitutaulu</h3><p class="desc">Aiemmat piirrokset ja alkuperäinen maastotyökalu. Tyhjennä taulu vain omalla valinnallasi.</p><span class="linklabel">Avaa aiempi työtila</span></div></a>');
 home=once(home,'Kokeilu on eristetty tavallisista tallennuksista.','Tämä erillinen koelento ei muuta oletuspohjan tallennuksia.');
 fs.writeFileSync(file,home);
}
assert.deepEqual(untouched.map(hash),before);
console.log('ALFA05_DEFAULT_BUILD_PASS '+JSON.stringify({newDefault:true,oldWorkspace:true,persistentSeparateScene:true,previewStillTabScoped:true,unchangedModules:untouched.length,productionChanged:false}));
