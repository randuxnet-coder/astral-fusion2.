import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import crypto from 'node:crypto';
const protectedPaths=['dist/reaktori/index.html','dist/liitutaulu/index.html','dist/Astral-QA01c4d.html'];
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const before=protectedPaths.map(hash);
const guide=fs.readFileSync('home/astral-verkko-opas.html','utf8');
for(const s of ['id="fi"','id="en"','id="prompt-fi"','id="prompt-en"','data-lang="fi"','data-lang="en"','href="/#edu01"','get(\'lang\')'])assert.ok(guide.includes(s),s);
for(const m of guide.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
for(const file of ['dist/index.html','dist/aloita/index.html']){
 const h=fs.readFileSync(file,'utf8');
 assert.ok(h.indexOf('aria-labelledby="scene-title"')<h.indexOf('id="edu01"')&&h.indexOf('id="edu01"')<h.indexOf('aria-labelledby="work-title"'),'guide placement');
 for(const lang of ['fi','en'])assert.ok(h.includes('/astral-verkko-opas.html?lang='+lang),lang);
}
fs.copyFileSync('home/astral-verkko-opas.html','dist/astral-verkko-opas.html');
assert.deepEqual(protectedPaths.map(hash),before);
console.log('EDU01 PASS bilingual guide, syntax, links, location and protected modules');
