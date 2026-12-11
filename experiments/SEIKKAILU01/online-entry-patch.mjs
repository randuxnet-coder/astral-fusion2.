import fs from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';import crypto from 'node:crypto';
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'unique '+a.slice(0,100));return s.replace(a,()=>b);};
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const protectedPaths=['dist/reaktori/index.html','dist/suunnittelupoyta/index.html','dist/Astral-QA01c4d.html'];
const before=protectedPaths.map(sha);
const p='dist/liitutaulu/index.html';let html=fs.readFileSync(p,'utf8');
const q=k=>"new URLSearchParams(location.search).get('"+k+"')==='1'";
const a=q('seikkailu01'),t=q('terrain02'),mixed='('+a+'&&'+t+')';
const old="location.hostname==='astral-fusion2-alfa.vercel.app'&&"+t;
const allowed="location.hostname==='astral-fusion2-alfa.vercel.app'&&("+t+"||"+a+")";
const match=html.match(/<script id="ui03-preview-storage">([\s\S]*?)<\/script>/);assert.ok(match);
let guard=once(match[1],old,allowed);
assert.ok(guard.startsWith('if('));guard='if(!'+mixed+'&&'+guard.slice(3);
new vm.Script(guard);
html=once(html,match[0],'<script id="ui03-preview-storage">'+guard+'</script>');
const ap=html.match(/<script id="alfa03-local-only">([\s\S]*?)<\/script>/);assert.ok(ap);
const api=once(ap[1],"new URLSearchParams(location.search).get('terrain02')!=='1'","!("+t+"||"+a+")");
new vm.Script(api);html=once(html,ap[0],'<script id="alfa03-local-only">'+api+'</script>');
// Extract the actual storage condition and verify canonical and preview boundaries.
const cond=guard.slice(3,guard.indexOf('){'));assert.ok(cond.length>0);
function test(host,params,expected){const location={hostname:host,search:params};const actual=new Function('location','URLSearchParams','window','return ('+cond+')')(location,URLSearchParams,{});assert.equal(actual,expected,host+params);}
for(const host of ['astral-fusion2-alfa.vercel.app','demo-randuxnet-4977.vercel.app']){
 test(host,'?seikkailu01=1',true);test(host,'?terrain02=1',true);test(host,'?terrain02=1&seikkailu01=1',false);test(host,'',false);
}
test('unknown.example','?seikkailu01=1',false);
fs.writeFileSync(p,html);
for(const f of ['dist/index.html','dist/aloita/index.html']){
 let h=fs.readFileSync(f,'utf8');const card='<a class="scene-card" id="astral-adventure-guide" href="/liitutaulu/?view=3d&amp;seikkailu01=1"><span class="scene-icon" aria-hidden="true">✦</span><div><h3>Astral · kahden minuutin seikkailu</h3><p class="desc">Tutustu liitutaulun aitoon XYZ-animaatioon. Vapaa kamera, taikuri, avustaja, pupu, lohikäärme, hai ja UFO. Avaa erillinen kokeilutila.</p><span class="linklabel">Avaa interaktiivinen opas</span></div></a>';
 const seikkaCard='<a class="scene-card" id="astral-seikka-game" href="/liitutaulu/?view=3d&amp;seikkailu01=1&amp;menuCore=1&amp;menuSkin=1"><span class="scene-icon" aria-hidden="true">🐉</span><div><h3>Seikka – Lohikäärmeen kristalliseikkailu</h3><p class="desc">Lennä lohikäärmeellä Taivaan kentällä ja kerää kolme kristallia.</p><span class="linklabel">Pelaa Seikkaa</span></div></a>';
 h=once(h,'<div class="scene-list">','<div class="scene-list">'+seikkaCard+card);assert.ok(h.includes('/liitutaulu/?terrain02=1&amp;view=3d'));assert.ok(h.includes('/liitutaulu/?view=3d&amp;seikkailu01=1&amp;menuCore=1&amp;menuSkin=1'));fs.writeFileSync(f,h);
}
for(const [file,en] of [['index.html',false],['en.html',true]]){
 const p='dist/observatorio/'+file;let h=fs.readFileSync(p,'utf8');
 h=once(h,en?'Owner-approved preview for testing. Native 3D objects and free camera. Not a validated production guide.':'Omistajan hyväksymä testiversio. Aidot 3D-kohteet ja vapaa kamera. Ei vielä hyväksytty tuotanto-opas.',en?'Interactive 3D adventure. Native objects and free camera.':'Interaktiivinen 3D-seikkailu. Aidot 3D-kohteet ja vapaa kamera.');
 h=once(h,en?'Open 3D test':'Avaa interaktiivinen 3D-testi',en?'Open 3D adventure':'Avaa interaktiivinen 3D-seikkailu');
 const card=en?'<article class="tile" id="obs-dry-terrain"><h2>Alternative terrain · dry site</h2><p>Editable XYZ terrain without a pool or sharks. Separate from the adventure.</p><a href="/liitutaulu/?terrain02=1&amp;view=3d">Open dry terrain</a></article>':'<article class="tile" id="obs-dry-terrain"><h2>Vaihtoehtoinen maasto · kuiva maasto</h2><p>Muokattava XYZ-maastokartta ilman allasta ja haita. Seikkailusta erillinen tila.</p><a href="/liitutaulu/?terrain02=1&amp;view=3d">Avaa kuiva maasto</a></article>';
 h=once(h,'<div class="grid">','<div class="grid">'+card);fs.writeFileSync(p,h);
}
assert.deepEqual(protectedPaths.map(sha),before);
console.log('SEIKKAILU01_ONLINE_PASS '+JSON.stringify({storageBoundaryCases:9,independentTerrain:true,homeAndObservatory:true,protectedPaths,phoneOwnerReported:true,otherDevices:false}));
