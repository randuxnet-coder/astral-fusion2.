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
 // SEIKKA-HOME07: Seikka is the homepage's primary entry, not one
 // scene card among others. The featured card goes before the project
 // status and the main choices, full-width and larger; the adventure
 // guide card stays in the scene list because it is a different entry
 // (the guided two-minute circus adventure without the game menus).
 // SEIKKA-HOME08: on a phone the warning block plus the release line,
 // eyebrow, H1 and intro pushed the card a full screen down, so the
 // primary entry was invisible without scrolling. The card now opens
 // <main> (before the release line and title block) and a small style
 // compacts the warning/header/card spacing on narrow screens. The
 // warning itself stays fully visible above the card.
 const seikkaCard='<a class="scene-card seikka-featured" id="astral-seikka-game" href="/liitutaulu/?view=3d&amp;seikkailu01=1&amp;menuCore=1&amp;menuSkin=1" style="display:flex;align-items:center;gap:18px;min-height:168px;padding:24px;margin:0 0 18px;border:2px solid #d5bd85;border-radius:18px;background:linear-gradient(140deg,#173a50,#0a2035 88%);box-shadow:0 14px 28px #0005"><span class="scene-icon" aria-hidden="true" style="font-size:3.2rem;line-height:1">🐉</span><div><p class="eyebrow" style="margin:0 0 4px">Astralin peli</p><h2 style="font-size:clamp(1.45rem,5vw,2.1rem);margin:0 0 6px">Seikka – Lohikäärmeen kristalliseikkailu</h2><p class="desc" style="font-size:1rem;margin:0 0 12px">Lennä lohikäärmeellä Taivaan kentällä, ohjaa kartalla pitkällä painalluksella ja kerää kolme kristallia.</p><span class="linklabel" style="display:inline-block;min-height:44px;padding:11px 18px;border:1px solid #77bfce;border-radius:11px;background:#164e63;color:#fff;font-weight:800">▶ Pelaa Seikkaa</span></div></a>';
 // SENATINTORI-HOME02 (preview 17.12.): Mika asked to see the
 // Senaatintori card ABOVE the Seikka card, so this branch swaps
 // the order — Senaatintori opens <main>, Seikka is second.
 // Same cards, only the order changes. Merging this swaps the
 // homepage order in production; this branch is a preview only.
 const senatintoriCard='<a class="scene-card senatintori-featured" id="astral-senatintori-map" href="/senatintori-karttapohja/karttapohja.html" style="display:flex;align-items:center;gap:18px;min-height:168px;padding:24px;margin:0 0 18px;border:2px solid #8fb8c9;border-radius:18px;background:linear-gradient(140deg,#1d4a3a,#0a2a22 88%);box-shadow:0 14px 28px #0005"><span class="scene-icon" aria-hidden="true" style="font-size:3.2rem;line-height:1">🚋</span><div><p class="eyebrow" style="margin:0 0 4px">Helsingin kartta · 3D</p><h2 style="font-size:clamp(1.45rem,5vw,2.1rem);margin:0 0 6px">Senaatintori – 3D-kartta</h2><p class="desc" style="font-size:1rem;margin:0 0 12px">Tuomiokirkko, tori ja linjan 2 ratikat kiertämässä silmukkaa. Tutki kaupunkia 3D:nä ja ylhäältä 2D-apukartalta.</p><span class="linklabel" style="display:inline-block;min-height:44px;padding:11px 18px;border:1px solid #8fb8c9;border-radius:11px;background:#14532d;color:#fff;font-weight:800">🗺️ Avaa kartta</span></div></a>';
 // TAIKURI-HOME01 (Mika 2026-12-23: uusi kortti etusivulle ihmisten
 // testattavaksi): uusi taikuri on etusivun ensimmäinen kortti.
 // Se linkittää kartalle ?hahmo=taikuri-3-0:lla, joten testaaja
 // aloittaa suoraan uudella taikurilla — nosturin ohjaajana.
 const taikuriCard='<a class="scene-card taikuri-featured" id="astral-uusi-taikuri" href="/senatintori-karttapohja/karttapohja.html?hahmo=taikuri-3-0" style="display:flex;align-items:center;gap:18px;min-height:168px;padding:24px;margin:0 0 18px;border:2px solid #8b8bd8;border-radius:18px;background:linear-gradient(140deg,#2b2b63,#12102e 88%);box-shadow:0 14px 28px #0005"><span class="scene-icon" aria-hidden="true" style="font-size:3.2rem;line-height:1">🧙</span><div><p class="eyebrow" style="margin:0 0 4px">Uusi pelattava hahmo · testaus</p><h2 style="font-size:clamp(1.45rem,5vw,2.1rem);margin:0 0 6px">Uusi taikuri – nosturin ohjaaja</h2><p class="desc" style="font-size:1rem;margin:0 0 12px">Testaa uutta taikuria Senaatintorin kartalla: pitkä harmaa parta ja kristallisauva. Kiipeä nosturin tikkaat, mene ohjaamoon ja ohjaa koukkua.</p><span class="linklabel" style="display:inline-block;min-height:44px;padding:11px 18px;border:1px solid #8b8bd8;border-radius:11px;background:#1e3a6e;color:#fff;font-weight:800">🧙 Testaa uutta taikuria</span></div></a>';
 const seikkaHomeStyle='<style id="seikka-home08">@media(max-width:760px){#astral-qa-warning{margin:.5rem auto!important;padding:.65rem .8rem!important;font-size:.86rem;line-height:1.35}#astral-qa-warning h2{font-size:1rem!important;margin:0 0 .25rem!important}#astral-qa-warning p{margin:.25rem 0!important}.site-head{min-height:56px}.home{padding-top:14px}.seikka-featured{min-height:0!important;padding:16px!important;gap:12px!important;margin-bottom:14px!important}.seikka-featured .scene-icon{font-size:2.4rem!important}.seikka-featured .desc{margin-bottom:8px!important}.senatintori-featured{min-height:0!important;padding:16px!important;gap:12px!important;margin-bottom:14px!important}.senatintori-featured .scene-icon{font-size:2.4rem!important}.senatintori-featured .desc{margin-bottom:8px!important}.taikuri-featured{min-height:0!important;padding:16px!important;gap:12px!important;margin-bottom:14px!important}.taikuri-featured .scene-icon{font-size:2.4rem!important}.taikuri-featured .desc{margin-bottom:8px!important}}</style>';
 h=once(h,'</head>',seikkaHomeStyle+'</head>');
 h=once(h,'<main id="sisalto" class="wrap home">','<main id="sisalto" class="wrap home">'+taikuriCard+senatintoriCard+seikkaCard);
 h=once(h,'<div class="scene-list">','<div class="scene-list">'+card);
 assert.ok(h.indexOf('id="astral-senatintori-map"')<h.indexOf('<p class="release">'),'Senaatintori featured card must open main, before the release line');
 assert.ok(h.indexOf('id="astral-senatintori-map"')<h.indexOf('<h1>'),'Senaatintori featured card must precede the title block');
 assert.ok(h.indexOf('id="astral-senatintori-map"')<h.indexOf('id="astral-seikka-game"'),'Senaatintori card must come before the Seikka card');
 assert.ok(h.indexOf('id="astral-uusi-taikuri"')<h.indexOf('<p class="release">'),'Uusi taikuri featured card must open main, before the release line');
 assert.ok(h.indexOf('id="astral-uusi-taikuri"')<h.indexOf('<h1>'),'Uusi taikuri featured card must precede the title block');
 assert.ok(h.indexOf('id="astral-uusi-taikuri"')<h.indexOf('id="astral-senatintori-map"'),'Uusi taikuri card must come before the Senaatintori card');
 assert.ok(h.indexOf('id="astral-seikka-game"')<h.indexOf('<p class="release">'),'Seikka featured card must be before the release line');
 assert.ok(h.indexOf('id="astral-seikka-game"')<h.indexOf('<h1>'),'Seikka featured card must precede the title block');
 assert.ok(h.includes('/senatintori-karttapohja/karttapohja.html'),'Senaatintori card must link to the map page');
 assert.ok(h.indexOf('id="astral-seikka-game"')<h.indexOf('<nav class="choices"'),'Seikka featured card must precede the main choices');
 assert.ok(h.indexOf('id="astral-seikka-game"')<h.indexOf('id="astral-adventure-guide"'),'Seikka featured card must precede the adventure guide');assert.ok(h.includes('/liitutaulu/?terrain02=1&amp;view=3d'));assert.ok(h.includes('/liitutaulu/?view=3d&amp;seikkailu01=1&amp;menuCore=1&amp;menuSkin=1'));fs.writeFileSync(f,h);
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
