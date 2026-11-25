import fs from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';import crypto from 'node:crypto';
const file='dist/liitutaulu/index.html',old=fs.readFileSync(file,'utf8');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const protectedFiles=['dist/liitutaulu/tausta.webp','dist/liitutaulu/app.js','dist/liitutaulu/02cz-3d.js','dist/Astral-QA01c4d.html','dist/observatorio/index.html','dist/observatorio/en.html'];
const before=protectedFiles.map(hash);
const anchor='<button id="nose" class="hotspot" aria-label="Omistajan avain – jäniksen nenä">Omistajan avain</button>';
assert.equal(old.split(anchor).length,2);
const markup=`<a id="astral-board-observatory-signature" href="/observatorio/" aria-label="Nimikirjoitus · avaa observatorio" title="Avaa observatorio">Mika Härkönen</a>`;
const css=`<style id="alfa01-board-signature-css">
#stage #astral-board-observatory-signature{position:absolute;left:50%;top:13.2%;transform:translate(-50%,-50%);z-index:12;display:flex;align-items:center;justify-content:center;min-height:44px;min-width:112px;padding:0 4px;white-space:nowrap;text-decoration:none;color:#4b2b19;font:italic 600 clamp(12px,2.8vw,19px)/1 "Segoe Script","Brush Script MT",cursive;text-shadow:0 0 2px #ffedc0,0 0 5px #ffedc0;touch-action:manipulation}
#stage #astral-board-observatory-signature:focus-visible{outline:2px solid #ffe17c;outline-offset:1px;border-radius:5px}
@media(max-height:460px) and (orientation:landscape){#stage #astral-board-observatory-signature{left:2%;top:7%;transform:none;min-width:0;width:13%;font-size:clamp(10px,1.8vw,15px);min-height:44px}}
</style>`;
const js=`(()=>{const a=document.getElementById('astral-board-observatory-signature');if(!a)return;const en=new URLSearchParams(location.search).get('lang')==='en';if(en){a.href='/observatorio/en.html';a.setAttribute('aria-label','Signature · open observatory');a.title='Open observatory';}})();`;
new vm.Script(js);
const h=old.replace(anchor,anchor+'\n'+markup+'\n'+css+'\n<script id="alfa01-board-signature-route">'+js+'</script>');
assert.equal(h.replace('\n'+markup+'\n'+css+'\n<script id="alfa01-board-signature-route">'+js+'</script>',''),old);
for(const lang of ['fi','en']){const el={href:'/observatorio/',setAttribute(){}};vm.runInNewContext(js,{document:{getElementById:()=>el},URLSearchParams,location:{search:'?lang='+lang}});assert.equal(el.href,lang==='en'?'/observatorio/en.html':'/observatorio/');}
fs.writeFileSync(file,h);assert.deepEqual(protectedFiles.map(hash),before);
console.log('ALFA01_SIGNATURE_BUILD_PASS '+JSON.stringify({boardLink:true,languageCases:2,originalOwnerKeyMarkup:true,artworkUnchanged:true,offlineUnchanged:true,otherModulesUnchanged:true,placementNeedsVisualCheck:true}));
