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
    fs.writeFileSync('dist/liitutaulu/recovery410-'+id+'.html','<!doctype html><html lang="fi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+label+'</title><p role="status">Avataan liitutaulua…</p><script>'+guard.replace(namespace,prefix)+'</script><script>('+bootstrap+')('+config+').catch(error=>{console.error("RECOVERY410 bootstrap",error);const status=document.querySelector("[role=status]");if(status)status.textContent="Mallia ei voitu avata.";});</script></html>');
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
