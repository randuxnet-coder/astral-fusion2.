import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';import vm from 'node:vm';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const protectedPaths=['dist/index.html','dist/aloita/index.html','dist/reaktori/index.html'].filter(p=>fs.existsSync(p));
const before=protectedPaths.map(sha);
for(const [file,en] of [['index.html',false],['en.html',true]]){
 const p='dist/observatorio/'+file,s=fs.readFileSync(p,'utf8'),anchor='<div class="grid">';
 assert.equal(s.split(anchor).length,2);
 const card=en?'<article class="tile" id="obs-xyz-adventure-test"><h2>Astral · 120-second interactive XYZ adventure</h2><p>Owner-approved preview for testing. Native 3D objects and free camera. Not a validated production guide.</p><a href="/liitutaulu/?view=3d&amp;seikkailu01=1" style="display:inline-flex;align-items:center;min-height:44px">Open 3D test</a></article>':'<article class="tile" id="obs-xyz-adventure-test"><h2>Astral · kahden minuutin XYZ-seikkailu</h2><p>Omistajan hyväksymä testiversio. Aidot 3D-kohteet ja vapaa kamera. Ei vielä hyväksytty tuotanto-opas.</p><a href="/liitutaulu/?view=3d&amp;seikkailu01=1" style="display:inline-flex;align-items:center;min-height:44px">Avaa interaktiivinen 3D-testi</a></article>';
 const next=s.replace(anchor,()=>anchor+card);assert.equal(next.replace(card,''),s);fs.writeFileSync(p,next);
}
const board='dist/liitutaulu/index.html';let html=fs.readFileSync(board,'utf8');const anchor='</body>';assert.equal(html.split(anchor).length,2);
const back='<script id="seikkailu01-back">if(new URLSearchParams(location.search).get("seikkailu01")==="1"&&window.AstralPreviewStorageUI03b?.isolated){const a=document.createElement("a");a.href="/observatorio/";a.textContent="Observatorio";a.style.cssText="position:fixed;left:8px;top:8px;z-index:1400;padding:8px;background:#152b40;color:#ffe3a8;min-height:28px;border-radius:6px";document.body.append(a);}</script>';
new vm.Script(back.slice(back.indexOf('>')+1,back.lastIndexOf('</script>')));html=html.replace(anchor,()=>back+anchor);fs.writeFileSync(board,html);
assert.deepEqual(protectedPaths.map(sha),before);for(const p of protectedPaths)assert.ok(!fs.readFileSync(p,'utf8').includes('obs-xyz-adventure-test'));
console.log('OBSERVATORY_ONLY_PREVIEW '+JSON.stringify({observatoryLanguages:2,protectedPages:protectedPaths,production:false,phone:false}));
