// PUPU-INTEGRATION01 — narrow production build integration.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const source='board-source/board/',out='dist/';
const modules=['liitutaulu/pupu-skeleton01.js','liitutaulu/pupu-rig02.js','liitutaulu/pupu-body03.js','liitutaulu/pupu-animation01.js','liitutaulu/pupu-animation22.js','liitutaulu/pupu-underground23.js','liitutaulu/pupu-material04.js','liitutaulu/pupu-skin05.js','liitutaulu/pupu-skin06.js','liitutaulu/pupu-texture07.js','liitutaulu/d16zr-rabbit-character.js','liitutaulu/d16zs-fox-character.js','liitutaulu/d17sa-snake-character.js','liitutaulu/d17tb-character-textures.js','liitutaulu/d17tc-character-handoff.js'];
const game=['pupupeli/index.html','pupupeli/game.css','pupupeli/game.js'];
const shared=['games/astral-chase/shared-character-bridge.mjs','games/astral-chase/rabbit-character.mjs','games/astral-chase/rabbit-rig.mjs','games/astral-chase/fox-character.mjs','games/astral-chase/fox-rig.mjs','games/astral-chase/snake-character.mjs','games/astral-chase/snake-rig.mjs','games/astral-chase/cave-encounter.mjs','games/astral-chase/actor-simulation.mjs'];
for(const rel of [...modules,...game]){const from=path.join(source,rel),to=path.join(out,rel);assert.ok(fs.existsSync(from),'Missing PUPU source: '+from);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);}
for(const rel of shared){const from=rel,to=path.join(out,rel);assert.ok(fs.existsSync(from),'Missing shared character source: '+from);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);}
for(const rel of [...modules,'pupupeli/game.js',...shared])assert.ok(fs.statSync(path.join(out,rel)).size>100,'Empty runtime asset: '+rel);
const home='dist/index.html';let html=fs.readFileSync(home,'utf8');const marker='<!-- PUPU-INTEGRATION01 -->';
const card='<a class="card" href="/pupupeli/"><span class="card-icon" aria-hidden="true">🐇</span><h3>Pupupeli</h3><p class="desc">Ohjaa pupua, kerää porkkanoita ja tutki rajattua maanalaista kammiota.</p><span class="cta">Avaa pupupeli</span></a>';
if(!html.includes(marker)){const start=html.indexOf('<nav class="choices"'),end=html.indexOf('</nav>',start);assert.ok(start>=0&&end>start,'Home choices navigation missing');html=html.slice(0,end)+marker+'\n '+card+'\n '+html.slice(end);}
html=html.replace('<h3>Tarot ja pupu</h3><p class="desc">Tutustu Astralin erilliseen Tarot-kokonaisuuteen.</p>','<h3>Tarot</h3><p class="desc">Tutustu Astralin Tarot-kokonaisuuteen.</p>');
fs.writeFileSync(home,html);assert.equal(html.split(marker).length,2);assert.ok(html.includes('href="/pupupeli/"'));assert.ok(fs.existsSync('dist/pupupeli/index.html'));
console.log('PUPU-INTEGRATION01 PASS '+JSON.stringify({modules:modules.length,gameFiles:game.length,sharedCharacterFiles:shared.length,homeCard:true,tarotSeparate:true,productionChanged:false}));
