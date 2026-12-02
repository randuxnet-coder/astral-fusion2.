import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import crypto from 'node:crypto';
const protectedPaths=['dist/reaktori/index.html','dist/liitutaulu/index.html','dist/Astral-QA01c4d.html'];
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const before=protectedPaths.map(hash);
const guide=fs.readFileSync('home/astral-verkko-opas.html','utf8');
for(const s of ['id="fi"','id="en"','id="prompt-fi"','id="prompt-en"','data-lang="fi"','data-lang="en"','href="/#edu01"',"get('lang')"])assert.ok(guide.includes(s),s);
for(const m of guide.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
const edu="<section class=\"workflow\" aria-labelledby=\"edu01-title\" id=\"edu01\">\n <p class=\"eyebrow\">Opi tekemällä · Learn by doing</p><h2 id=\"edu01-title\">Omasta ideasta julkiseksi verkkosivustoksi</h2>\n <p class=\"workflow-summary\">Tutustu siihen, miten Astral rakennettiin ChatGPT:n, Vercelin ja GitHubin avulla. Kokeile samaa toimintamallia omassa projektissasi, vaikka et vielä osaisi ohjelmoida.</p>\n <div class=\"scene-list\">\n <a class=\"scene-card\" href=\"/astral-verkko-opas.html?lang=fi\"><span class=\"scene-icon\" aria-hidden=\"true\">✦</span><div><h3>Opi tekemällä</h3><span class=\"linklabel\">Lue opas suomeksi</span></div></a>\n <a class=\"scene-card\" href=\"/astral-verkko-opas.html?lang=en\" lang=\"en\"><span class=\"scene-icon\" aria-hidden=\"true\">✦</span><div><h3>Learn by doing</h3><span class=\"linklabel\">Read the guide in English</span></div></a>\n </div>\n </section>";
const route=preset=>'/liitutaulu/?view=3d&menuCore=1&menuSkin=1&astralPreset='+preset+'&sceneLaunch=1&presetReturn='+encodeURIComponent('/liitutaulu/?view=3d&menuCore=1&menuSkin=1');
const htmlRoute=preset=>route(preset).replaceAll('&','&amp;');
function replaceOne(h,a,b){assert.equal(h.split(a).length,2,'home anchor: '+a);return h.replace(a,()=>b);}
for(const file of ['dist/index.html','dist/aloita/index.html']){
 let h=fs.readFileSync(file,'utf8');
 h=replaceOne(h,'href="/liitutaulu/?view=3d&amp;astralAloitus=taikurintalo"','href="'+htmlRoute('house')+'"');
 h=replaceOne(h,'href="/liitutaulu/?view=3d&amp;astralAloitus=ufo-nouto"','href="'+htmlRoute('ufo')+'"');
 const anchor='<section class="workflow" aria-labelledby="work-title">';
 assert.ok(!h.includes('id="edu01"'),'no duplicate EDU01');
 h=replaceOne(h,anchor,edu+'\n '+anchor);
 const sceneEnd='aria-labelledby="scene-title"';
 assert.ok(h.indexOf(sceneEnd)<h.indexOf('id="edu01"')&&h.indexOf('id="edu01"')<h.indexOf('aria-labelledby="work-title"'),'guide placement');
 for(const lang of ['fi','en'])assert.ok(h.includes('/astral-verkko-opas.html?lang='+lang),lang);
 for(const preset of ['house','ufo']){
   const u=new URL(route(preset),'https://example.invalid');
   assert.equal(u.pathname,'/liitutaulu/');
   assert.equal(u.searchParams.get('astralPreset'),preset);
   assert.equal(u.searchParams.get('sceneLaunch'),'1');
   assert.equal(u.searchParams.get('presetReturn'),'/liitutaulu/?view=3d&menuCore=1&menuSkin=1');
   assert.ok(h.includes('href="'+htmlRoute(preset)+'"'));
 }
 assert.ok(!h.includes('astralAloitus=taikurintalo')&&!h.includes('astralAloitus=ufo-nouto'));
 fs.writeFileSync(file,h);
}
fs.copyFileSync('home/astral-verkko-opas.html','dist/astral-verkko-opas.html');
assert.deepEqual(protectedPaths.map(hash),before);
console.log('RELEASE-USER01 EDU01 PASS bilingual guide, relative native scene routes, placement and unchanged protected modules');
