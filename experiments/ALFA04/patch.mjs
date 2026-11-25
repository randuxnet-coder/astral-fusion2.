import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';import vm from 'node:vm';
const dir='dist/observatorio/',source='experiments/ALFA04/Astral_Observatorio_Seikkailu_OBS-ADV01.html';
const original=fs.readFileSync(source,'utf8'),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
assert.equal(hash(original),'493cc42685f5756c0611146bd30e178010c76d246908cae91b6c406d09b06272','Exact recovered prototype');
const images=[...original.matchAll(/data:image\/[^;]+;base64,([A-Za-z0-9+/=]+)/g)];
assert.equal(images.length,2);
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'unique '+a.slice(0,100));return s.replace(a,()=>b);};
const ret='<a id="obs-adv-return" href="/observatorio/" style="color:#ebc987;display:inline-flex;align-items:center;min-height:44px;padding:8px 12px;text-decoration:underline">Palaa observatorioon</a>';
const signature='<a id="obs-adv-signature" href="/aloita/" aria-label="Nimikirjoitus · palaa Astralin etusivulle" title="Palaa Astralin etusivulle">Mika Härkönen</a>';
const signatureCSS='<style id="obs-adv-signature-css">header{flex-wrap:wrap}#obs-adv-signature{display:inline-flex;align-items:center;min-height:44px;max-width:100%;padding:4px 8px;color:var(--gold);text-decoration:none;font:italic 600 16px/1.2 "Segoe Script","Brush Script MT",cursive;touch-action:manipulation}#obs-adv-signature:focus-visible{outline:2px solid var(--gold);outline-offset:2px}</style>';
let game=once(original,'<footer>','<footer>'+ret);
game=once(game,'</header>',signature+'</header>');
game=once(game,'</head>',signatureCSS+'</head>');
const boot='<script id="obs-adv-return-lang">if(new URLSearchParams(location.search).get("from")==="en"){document.getElementById("obs-adv-return").href="/observatorio/en.html";}</script>';
game=once(game,'</body></html>',boot+'</body></html>');
assert.equal(game.replace(ret,'').replace(boot,'').replace(signature,'').replace(signatureCSS,''),original);
for(const m of game.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
fs.writeFileSync(dir+'seikkailu.html',game);
for(const [file,en] of [['index.html',false],['en.html',true]]){
 const p=dir+file;let h=fs.readFileSync(p,'utf8');
 const card=en?'<article class="tile" id="obs-adventure"><h2>The secret of Star Street</h2><p>Explore the observatory and solve the magician’s first riddle. Illustrated adventure prototype (in Finnish).</p><a href="/observatorio/seikkailu.html?from=en" style="display:inline-flex;align-items:center;min-height:44px">Start adventure</a></article>':'<article class="tile" id="obs-adventure"><h2>Tähtikadun salaisuus</h2><p>Tutki observatorion ympäristöä ja ratkaise taikurin ensimmäinen arvoitus. Kuvallinen minipeliprototyyppi.</p><a href="/observatorio/seikkailu.html" style="display:inline-flex;align-items:center;min-height:44px">Aloita seikkailu</a></article>';
 h=once(h,'<div class="grid">','<div class="grid">'+card);
 assert.ok(h.includes('/reaktori/?astralView=reactor-start'));
 fs.writeFileSync(p,h);
}
console.log('ALFA04_OBS_ADVENTURE_BUILD_PASS '+JSON.stringify({originalHash:hash(original),imageCount:images.length,gameLogicUnchanged:true,returnLink:true,homeSignature:true,fiEnEntry:true,gameLanguage:'fi'}));
