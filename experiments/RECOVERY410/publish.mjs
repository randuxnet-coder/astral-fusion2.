import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {compilePuppet, makePuppet} from '../RIG01/puppet-native.mjs';

const read = path => fs.readFileSync(path, 'utf8');
const board = 'board-source/board/liitutaulu/';
const context = {window:{}, document:{documentElement:{lang:'fi'}}, setInterval(){}};
vm.runInNewContext(read(board+'k04v-print.js'), context);
const puzzle = context.window.AstralK04V;
const rows = compilePuppet(read(board+'k04o-puppet.js'));
const puppet = {version:1, planes:[{id:1,yaw:0,pitch:0}], strokes:makePuppet(rows,false,'n3-puppet-recovery')};
const guard = read('experiments/UI03b/preview-storage.js');
const namespace = '__astral.ui03b.preview.v1:';
assert.equal(guard.split(namespace).length,2);
const models = [
  ['aloita/aiempi','Sätkyukko',[['puppet','Avaa sätkyukko',puppet]]],
  ['liitutaulu/palapeli','Reaktoripalapeli', ['sphere','bed1','bed2','bed3'].map((id,i)=>{
    const draft = puzzle.build(id);
    assert.ok(puzzle.validate(draft));
    return [id,i?'Alusta '+i+'/3':'Koottu pallo',draft];
  })]
];
for (const [route,title,views] of models) {
  const dir = 'dist/'+route;
  fs.mkdirSync(dir,{recursive:true});
  const links = views.map(([id,label])=>'<p><a href="/liitutaulu/recovery410-'+id+'.html?view=3d&amp;menuCore=1&amp;menuSkin=1">'+label+'</a></p>').join('');
  fs.writeFileSync(dir+'/index.html','<!doctype html><html lang="fi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><style>body{font:18px system-ui;background:#102036;color:#fff;padding:1rem}a{color:#ffe0a6;display:inline-block;padding:.5rem}</style><main id="satkyukko"><h1>'+title+'</h1><p>Malli avautuu Liitutaulussa. Malliin tehdyt muutokset säilyvät tässä välilehdessä.</p>'+links+'<a href="/liitutaulu/?view=3d&amp;menuCore=1&amp;menuSkin=1">Palaa omaan liitutauluun</a><a href="/">Etusivu</a></main></html>');
  for (const [id,label,draft] of views) {
    const prefix = '__astral.recovery410.'+id+':';
    const bootstrap = read('experiments/RECOVERY410/open-editor.js');
    assert.ok(!/<\/script\b/i.test(bootstrap),'inline bootstrap must not terminate its HTML script');
    new vm.Script('('+bootstrap+')');
    const config = JSON.stringify({prefix,route:'/'+route+'/',draft,name:label}).replaceAll('<','\\u003c');
    // Generate the same native editor at build time. Do not fetch and
    // document.write an already loaded document: its load lifecycle is needed
    // by the approved menu skin. Guard and seed run before every native script.
    let html=read('dist/liitutaulu/index.html');
    assert.equal(html.split('<head>').length,2,'native editor head');
    assert.equal(html.split('</body>').length,2,'native editor body');
    const storage=/<script id="ui03-preview-storage">[\s\S]*?<\/script>/g;
    assert.equal([...html.matchAll(storage)].length,1,'native storage contract');
    html=html.replace(storage,()=>'<script id="ui03-preview-storage">if(!window.AstralPreviewStorageUI03b?.isolated)throw Error("model storage");</script>');
    const seed=guard.replace(namespace,prefix)+'\ntry{('+bootstrap+')('+config+');}catch(error){console.error("RECOVERY410 bootstrap",error);document.open();document.write("<!doctype html><meta charset=utf-8><p>Mallia ei voitu avata turvallisesti.</p>");document.close();throw error;}';
    assert.ok(!/<\/script\b/i.test(seed),'inline seed');
    new vm.Script(seed);
    html=html.replace('<head>',()=>'<head><script id="recovery410-model-seed">'+seed+'</script>');
    html=html.replace('</body>',()=>'<a href="/'+route+'/" style="position:fixed;left:4px;bottom:4px;z-index:2147483646;padding:6px;background:#102036;color:#fff">Palaa mallin valintaan</a></body>');
    fs.writeFileSync('dist/liitutaulu/recovery410-'+id+'.html',html);
  }
}

 // MENU-ROUTE regression: use the already approved unified shell for dry-site
 // preview entry points, not the historical multi-menu path. Late in the build
 // so all existing ALFA03/SEIKKAILU build assertions stay unchanged.
 const oldTerrain='/liitutaulu/?terrain02=1&amp;view=3d';
 const newTerrain=oldTerrain+'&amp;menuCore=1&amp;menuSkin=1';
 for(const path of ['dist/index.html','dist/aloita/index.html','dist/observatorio/index.html','dist/observatorio/en.html']){
   const html=read(path);
   const needle='href="'+oldTerrain+'"';
   assert.equal(html.split(needle).length,2,'canonical terrain link: '+path);
   fs.writeFileSync(path,html.replace(needle,'href="'+newTerrain+'"'));
 }
 console.log('RECOVERY410 MENU-ROUTE: four dry-site entry links use existing unified menu.');

await import('./persistent-workspace.mjs');

await import('./adventure-menu.mjs');

await import('./release-scope.mjs');
