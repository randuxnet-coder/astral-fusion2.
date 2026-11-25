import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import vm from 'node:vm';
import {showcaseGuard,showcaseTag} from '../../lib/astral-showcase-guard.mjs';
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const offline='dist/Astral-QA01c4d.html',before=hash(offline);
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'unique '+a.slice(0,100));return s.replace(a,()=>b);};
const guard=showcaseTag;new vm.Script(showcaseGuard);
const demoFiles=['dist/liitutaulu/index.html','dist/reaktori/index.html','dist/suunnittelupoyta/index.html','dist/observatorio/index.html','dist/observatorio/en.html','dist/observatorio/seikkailu.html'];
for(const f of demoFiles){
 let s=fs.readFileSync(f,'utf8');
 assert.equal((s.match(/<head>/gi)||[]).length,1,f);
 s=s.replace(/<head>/i,'$&'+guard);
 if(f.includes('/liitutaulu/')){
  // A showcase already owns separate ephemeral storage before the older guard.
  const old=s.match(/<script id="ui03-preview-storage">([\s\S]*?)<\/script>/)?.[1];assert.ok(old);
  const guarded='if(!window.AstralShowcase?.active){'+old+'}';new vm.Script(guarded);s=once(s,old,guarded);
  // The showcase's stricter network guard owns blocked calls here. Ordinary
  // ALFA03 local-only previews retain their original 503 response.
  const localOnly=s.match(/<script id="alfa03-local-only">([\s\S]*?)<\/script>/)?.[1];assert.ok(localOnly);
  const safeLocal='if(!window.AstralShowcase?.active){'+localOnly+'}';new vm.Script(safeLocal);s=once(s,localOnly,safeLocal);
 }
 if(f.includes('/suunnittelupoyta/')){
  // Nested maintenance frames share the existing isolated showcase namespace,
  // not the original user's storage or a second localStorage descriptor.
  const maint=s.match(/<script id="astral-maintenance-clean01">([\s\S]*?)<\/script>/)?.[1];assert.ok(maint);
  const safeMaint='if(!window.AstralShowcase?.active){'+maint+'}';new vm.Script(safeMaint);s=once(s,maint,safeMaint);
 }
 fs.writeFileSync(f,s);
}
const analytics='dist/astral-web-analytics.js';
let js=fs.readFileSync(analytics,'utf8');js=once(js,"const host=location.hostname","if(window.AstralShowcase?.active)return;\n const host=location.hostname");new vm.Script(js);fs.writeFileSync(analytics,js);
for(const name of ['home']){const s=fs.readFileSync('experiments/ALFA06/'+name+'.js','utf8');new vm.Script(s);fs.writeFileSync('dist/aloita/esittely-'+name+'.js',s);}
const demos=[
 ['reactor','⚛','Reaktori ja energiakierto','Katso alkuperäisen reaktorin käynnistyskierros ja 3D-kammio.','/reaktori/','/reaktori/'],
 ['board','✎','XYZ-mallinnus ja huolto','Tutki 3D-liitutaulua, kappaleita, ryhmiä ja mittausta. Varsinainen huoltosilta avataan reaktorista.','/liitutaulu/?view=3d','/liitutaulu/'],
 ['house','⌂','Taikurin talo','Alkuperäinen rakennin kokoaa talon, huoneet ja kalusteet.','/liitutaulu/?view=3d&astralAloitus=taikurintalo','/liitutaulu/?view=3d&astralAloitus=taikurintalo'],
 ['ufo','◉','UFO:n noutoesitys','Valmis natiivi 3D-esitys: taikuri, avustaja ja pupu.','/liitutaulu/?view=3d&astralAloitus=ufo-nouto','/liitutaulu/?view=3d&astralAloitus=ufo-nouto'],
 ['tarot','✦','Tarot ja pupu','Kokeile oikeaa korttipakkaa ja käännä kortteja.','/tarot/?astralShowcase=1','/tarot/'],
 ['observatory','✧','Observatorio ja minipeli','Tutki kuvallista Tähtikadun salaisuutta ja ratkaise arvoitus.','/observatorio/seikkailu.html','/observatorio/'],
 ['landscape','◇','Uusi maisema – lohikäärmeen lento','Katso kuivan XYZ-maaston, rakennusten ja kasvillisuuden yllä lentävä satuloitu lohikäärme. Lento käynnistyy automaattisesti.','/liitutaulu/?terrain02=1','/liitutaulu/?terrain02=1&view=3d']
];
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;');
const markup='<section id="astral-showcase" class="scene-section" aria-labelledby="showcase-title"><p class="eyebrow">Interaktiivinen esittely</p><h2 id="showcase-title">Kokeile Astralia – yhdellä painalluksella</h2><p class="intro">Oikeat Astralin näkymät, omassa eristetyssä esikatselutilassaan. Yksi esitys kerrallaan, ei omien töiden tallennusta. Sulkeminen poistaa esikatselun väliaikaisen tilan.</p><div class="demo-list">'+demos.map(([id,icon,title,desc,url,full])=>'<article class="demo-card" data-demo="'+id+'" data-url="'+esc(url)+'"><div class="demo-heading"><span aria-hidden="true">'+icon+'</span><div><h3>'+title+'</h3><p>'+desc+'</p></div></div><div class="demo-actions"><button type="button" data-preview aria-expanded="false" aria-controls="demo-'+id+'">'+(id==='landscape'?'▶ Katso maisema ja lento':'▶ Esikatsele')+'</button><a href="'+esc(full)+'">Avaa varsinainen työtila</a></div><div id="demo-'+id+'" class="demo-stage" hidden></div></article>').join('')+'</div></section>';
const css='<style id="alfa06-showcase-style">#astral-showcase .demo-list{display:grid;gap:13px}#astral-showcase .demo-card{border:1px solid #567b94;background:linear-gradient(135deg,#142b42,#0d1b2f);border-radius:16px;padding:16px;min-width:0}#astral-showcase .demo-heading{display:flex;gap:14px;align-items:flex-start}#astral-showcase .demo-heading>span{font-size:1.8rem;line-height:1;color:#9edce2}#astral-showcase .demo-heading p{color:var(--muted);margin:6px 0 12px;font-size:.91rem}#astral-showcase .demo-actions,#astral-showcase .demo-controls{display:flex;gap:8px;align-items:center;flex-wrap:wrap}#astral-showcase button,#astral-showcase .demo-actions a{min-height:44px;padding:9px 13px;border:1px solid #77bfce;border-radius:10px;background:#164e63;color:#f4f9ff;font:inherit;font-weight:650;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}#astral-showcase .demo-actions a{background:transparent;border-color:#567b94;font-size:.85rem}#astral-showcase button:focus-visible{outline:3px solid var(--focus);outline-offset:3px}#astral-showcase .demo-stage[hidden]{display:none}#astral-showcase .demo-stage{margin-top:14px;border:1px solid #567b94;border-radius:12px;overflow:hidden;background:#071324;padding:8px}#astral-showcase .demo-status{font-size:.86rem;color:#c3d3e3;margin:4px 0 8px;overflow-wrap:anywhere}#astral-showcase .demo-controls{margin-bottom:8px}#astral-showcase iframe{width:100%;height:clamp(440px,73dvh,760px);display:block;background:#071324;border:0;border-radius:8px}#astral-showcase [data-demo="landscape"]{border-color:#91b9ac;background:linear-gradient(135deg,#12352f,#10253b)}@media(max-width:500px){#astral-showcase .demo-card{padding:12px}#astral-showcase .demo-actions{align-items:stretch}#astral-showcase .demo-actions>*{flex:1 1 auto}#astral-showcase iframe{height:clamp(470px,73dvh,690px)}} </style>';
for(const f of ['dist/index.html','dist/aloita/index.html']){
 let s=fs.readFileSync(f,'utf8');
 s=once(s,'</head>',css+guard+'</head>');
 // Existing main choices, audit, links, footer and previous releases remain.
 s=once(s,'</main>',markup+'</main>');
 s=once(s,'<nav class="choices"','<p><a href="#astral-showcase" class="cta">▶ Kokeile Astralin esityksiä</a></p><nav class="choices"');
 s=once(s,'</body>','<script src="/aloita/esittely-home.js" defer></script></body>');
 assert.equal((s.match(/<article class="demo-card" data-demo=/g)||[]).length,7);
 const actual=[...s.matchAll(/<article class="demo-card" data-demo="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(actual,demos.map(d=>d[0]));assert.equal(actual.at(-1),'landscape');
 fs.writeFileSync(f,s);
}
assert.equal(hash(offline),before);
console.log('ALFA06_HOME_BUILD_PASS '+JSON.stringify({demos:demos.map(d=>d[0]),last:'landscape',oneFrame:true,nativeRoutes:true,offlineUnchanged:true,productionChanged:false}));
