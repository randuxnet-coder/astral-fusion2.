import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';import vm from 'node:vm';import {attachAnalytics,marker} from '../../lib/astral-web-analytics.mjs';
const script=fs.readFileSync('experiments/ANALYTICS01/analytics.js','utf8');new vm.Script(script);
const files=['dist/index.html','dist/aloita/index.html','dist/reaktori/index.html','dist/liitutaulu/index.html','dist/observatorio/index.html','dist/observatorio/en.html'];
const digest=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const offline='dist/Astral-QA01c4d.html',before=digest(offline);
for(const file of files){const src=fs.readFileSync(file,'utf8'),out=attachAnalytics(src);assert.notEqual(src,out,file);assert.equal(out.replace(marker,''),src);assert.equal(attachAnalytics(out),out);fs.writeFileSync(file,out);}
assert.equal(digest(offline),before);assert.ok(!fs.readFileSync(offline,'utf8').includes('astral-web-analytics'));
fs.writeFileSync('dist/astral-web-analytics.js',script);
console.log('ANALYTICS01 BUILD PASS '+JSON.stringify({onlinePages:files.length,offlineUnchanged:true,productionPromotion:false}));
