import fs from 'node:fs';import crypto from 'node:crypto';import vm from 'node:vm';import assert from 'node:assert/strict';
function patchObs(h,en=false){
 const must=(a,b)=>{if(h.split(a).length!==2)throw Error("OBS anchor mismatch: "+a);h=h.replace(a,b)};
 must("</style>",".obs-nav{display:flex;justify-content:flex-end;margin-bottom:12px}.obs-signature{display:inline-flex;min-height:44px;align-items:center;padding:4px 10px;font:italic 600 1rem Georgia,serif;border:1px solid #a98954;border-radius:8px;text-decoration:none;margin:10px 0 14px}.obs-signature:focus-visible,.obs-nav a:focus-visible{outline:2px solid var(--gold);outline-offset:3px}</style>");
 must("<main>","<main><nav class=\"obs-nav\" aria-label=\""+(en?"Language":"Kieli")+"\"><a lang=\""+(en?"fi":"en")+"\" href=\""+(en?"/observatorio/":"/observatorio/en.html")+"\">"+(en?"Suomeksi":"English")+"</a></nav>");
 must("</footer>",`<a class="obs-signature" href="/reaktori/?astralView=plant-anchored&amp;lang=${en?"en":"fi"}" aria-label="${en?"Return to the anchored Astral power plant view":"Palaa Astralin ankkuroituun voimalanäkymään"}">Mika Härkönen</a></footer>`);
 must("OBS01 · Suunnitteluesikatselu","OBS02 · Suunnitteluesikatselu");must("OBS01 · Kuvallinen","OBS02 · Kuvallinen");
 if(en){for(const [a,b] of [
 ['<html lang="fi">','<html lang="en">'],
 ['Astral · Salainen observatorio','Astral · Secret observatory'],
 ['Velhon talon salainen observatorio: tähtikupoli, kaukoputki, pupu ja kosmiset tutkimusvälineet','The wizard’s secret observatory: star dome, telescope, rabbit and cosmic research instruments'],
 ['OBS02 · Suunnitteluesikatselu','OBS02 · Design preview'],
 ['<h1>Salainen observatorio</h1>','<h1>Secret observatory</h1>'],
 ['Tähtien, luonnonlakien ja mielikuvituksen kohtaamispaikka.','Where stars, laws of nature and imagination meet.'],
 ['<strong>Observatorio on työn alla.</strong> Tähtitaivas ja 3D-tutkimuslaboratorio ovat esittelyvaiheessa. Pupu ja pako on ensimmäinen pelattava testikohde.','<strong>The observatory is in development.</strong> The night sky and 3D research lab are previews. Rabbit escape is the first playable test game.'],
 ['<h2>Pupu ja pako</h2>','<h2>Rabbit escape</h2>'],
 ['Pelattava pakoseikkailu: porkkanat, maanalainen pesä, ketut, käärmeet ja paikallinen AI-opas.','Playable escape adventure: carrots, an underground burrow, foxes, snakes and a local AI guide.'],
 ['Avaa Pupu ja pako','Play Rabbit escape'],
 ['<h2>Tähtitaivas</h2>','<h2>Night sky</h2>'],
 ['Tutkittavat tähdet, planeetat, galaksit ja mustat aukot.','Explore stars, planets, galaxies and black holes.'],
 ['<h2>Tutkimuslaboratorio</h2>','<h2>Research laboratory</h2>'],
 ['Muokattavat XYZ-mallit ja kokeet Astralin yhteisellä laskentaperustalla.','Editable XYZ models and experiments using Astral’s shared calculation core.'],
 ['<h2>Salaiset huoneet</h2>','<h2>Secret rooms</h2>'],
 ['Taikurin, avustajan ja pupun opastamia löytöjä, mekanismeja ja arvoituksia.','Discoveries, mechanisms and mysteries guided by the magician, assistant and rabbit.'],
 ['<h2>Hypoteesit</h2>','<h2>Hypotheses</h2>'],
 ['Tunnettu fysiikka ja spekulatiiviset mallit selvästi erillään.','Established physics and speculative models clearly distinguished.'],
 ['Palaa Astralin etusivulle','Return to Astral home'],
 ['OBS02 · Kuvallinen suunnitteluesikatselu · Ei vielä 3D-simulaatiota.','OBS02 · Illustrated design preview · No 3D simulation yet.']
 ])must(a,b)}
 return h;
}
function patchEntry(s){
 const old=/^\/\* Astral entry routes 2026-11-17 \*\/\s*\(\(\)=>\{'use strict';const selector='\.v152-watermark,\.wm-label,#astral-watermark-tarot-launch';\nfunction open\(e\)\{[^\n]*new URL\('\/tarot\/',location\.origin\)[^\n]*\}\nwindow\.addEventListener\('click',open,true\);window\.addEventListener\('keydown',open,true\);\n\}\)\(\);\s*/;
 if(!old.test(s))throw Error("Legacy entry handler not found");
 return s.replace(old,"/* QA02-OBS02: signature route handled exclusively by astral-watermark-20261117.js */\n");
}
function patchWatermark(s){
 const old="const u=new URL('/observatorio/',location.origin);location.assign(u.href);";
 if(s.split(old).length!==2)throw Error("Active watermark mismatch");
 return s.replace(old,"const u=new URL(en?'/observatorio/en.html':'/observatorio/',location.origin);location.assign(u.href);");
}
function returnBoot(){
 'use strict';
 const query=new URLSearchParams(location.search);
 if(query.get('astralView')!=='plant-anchored')return;
 function run(){
  let tries=0;
  function attempt(){
   const nav=window.AstralEquipmentNavV0189, full=window.AstralFullscreenOpeningV0186, fallback=window.AstralFallbackCutawayV0189;
   if(typeof nav?.setView!=='function'||typeof full?.anchor!=='function'){
    if(++tries<60)requestAnimationFrame(attempt);
    else document.documentElement.dataset.obs02Return='unavailable';
    return;
   }
   try{
    const lang=query.get('lang'), btn=document.getElementById('langBtn'), label=String(btn?.textContent||'').trim();
    if(btn&&((lang==='en'&&label==='EN')||(lang==='fi'&&label==='FI')))btn.click();
    if(nav.setView('plant')===false)throw Error('Plant view unavailable');
    if(fallback?.getStatus?.()?.fullscreen)fallback.anchor();
    full.anchor();
    document.documentElement.dataset.obs02Return=nav.getStatus?.()?.view==='plant'&&full.getStatus?.()?.anchored?'ok':'unverified';
   }catch(e){document.documentElement.dataset.obs02Return='error';console.warn('OBS02 return:',e);}
  }
  requestAnimationFrame(()=>requestAnimationFrame(attempt));
 }
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',run,{once:true}):run();
}
function patchReactor(h){
 for(const s of ['window.AstralEquipmentNavV0189=','window.AstralFullscreenOpeningV0186=','window.AstralFallbackCutawayV0189='])if(!h.includes(s))throw Error("Reactor API missing "+s);
 if(h.includes('qa02-obs02-return'))throw Error("Duplicate return controller");
 return h+'\n<script id="qa02-obs02-return">('+returnBoot.toString()+')();</script>\n';
}
const read=p=>fs.readFileSync(p,'utf8');const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');const offline='dist/Astral-QA01c4d.html',image='dist/observatorio/tausta.webp';const offBefore=hash(offline),imgBefore=hash(image);const obs=read('dist/observatorio/index.html'),entry=read('dist/astral-entry-20261117.js'),wm=read('dist/astral-watermark-20261117.js'),reactor=read('dist/reaktori/index.html');const fi=patchObs(obs),en=patchObs(obs,true),e=patchEntry(entry),w=patchWatermark(wm),r=patchReactor(reactor);const tests=[];function ck(n,v){assert.ok(v,n);tests.push({name:n,pass:true});}ck('FI language',fi.includes('lang="fi"'));ck('EN language',en.includes('lang="en"'));ck('same approved image',fi.includes('/observatorio/tausta.webp')&&en.includes('/observatorio/tausta.webp'));ck('portrait sizing',fi.includes('object-fit:contain')&&en.includes('object-fit:contain'));ck('FI return',fi.includes('astralView=plant-anchored&amp;lang=fi'));ck('EN return',en.includes('astralView=plant-anchored&amp;lang=en'));ck('legacy Tarot handler removed',!e.includes("new URL('/tarot/',location.origin)"));ck('chamber transfer preserved',e.includes('AstralChamberMMContract'));ck('watermark languages',w.includes("en?'/observatorio/en.html':'/observatorio/'"));new vm.Script(e);new vm.Script(w);new vm.Script('('+returnBoot.toString()+')();');ck('script syntax',true);ck('reactor only appended',r.startsWith(reactor));ck('home return preserved',fi.includes('/aloita/')&&en.includes('/aloita/'));fs.writeFileSync('dist/observatorio/index.html',fi);fs.writeFileSync('dist/observatorio/en.html',en);fs.writeFileSync('dist/astral-entry-20261117.js',e);fs.writeFileSync('dist/astral-watermark-20261117.js',w);fs.writeFileSync('dist/reaktori/index.html',r);ck('offline unchanged',hash(offline)===offBefore);ck('image unchanged',hash(image)===imgBefore);fs.writeFileSync('dist/qa02-obs02-result.json',JSON.stringify({checkpoint:'QA02-OBS02',tests,passed:tests.length,physicalDeviceTest:false,production:false},null,2));console.log('QA02-OBS02',tests.length+'/'+tests.length);