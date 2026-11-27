import assert from 'node:assert/strict';
import questions from '../../tarot-questions.mjs';
import {combineReflection,spreadReflection} from '../../lib/tarot-combination.mjs';
assert.equal(questions.length,78);
for(const lang of ['fi','en']){
 const l=lang==='fi'?0:1;
 assert.equal(new Set(questions.map(q=>q[l])).size,78);
 const seen=new Set();
 for(let a=0;a<22;a++)for(let b=22;b<78;b++){
  const c=b===22?23:22;
  const p=combineReflection([a,b,c],lang).find(p=>p.id===a+':'+b);
  assert.equal(p.theme,questions[a][l]);
  assert.equal(p.practice,questions[b][l]);
  seen.add(p.id);
 }
 assert.equal(seen.size,1232);
 const spread=combineReflection([0,1,2,22,23,24,25,26],lang);
 assert.equal(spread.length,15);
 assert.equal(new Set(spread.map(p=>p.id)).size,15);
}
for(const ids of [[0,0,1],[0,1,78],[0,1],[0,1,2.5]])assert.throws(()=>combineReflection(ids));
assert.throws(()=>combineReflection([0,1,2],'xx'));
console.log('TAROT-REFLECTION01: 1232 distinct major-minor pairs per language; mixed spread and invalid inputs checked');

for(const lang of ['fi','en'])for(const ids of [[0,1,2],[22,23,24,25,26],[0,1,2,22,23,24,25,26]]){
 const result=spreadReflection(ids,lang);
 for(const id of ids){const q=questions[id][lang==='fi'?0:1];assert.equal(result.text.split(q).length,2);}
 assert.equal(result.signature,ids.join('-'));
}

import {readFileSync} from 'node:fs';
import {patchQuestions,patchCombination} from '../../lib/tarot-reflection.mjs';
import vm from 'node:vm';
const html=readFileSync(new URL('../../tarot-original.html',import.meta.url),'utf8');
const patched=patchCombination(patchQuestions(html));
assert.ok(patched.includes('function spreadReflection(ids'));
assert.ok(patched.includes('spreadReflection(drawn,inLang).text'));
assert.equal(patchCombination(patched),patched);
for(const match of patched.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
 if(!/\bsrc\s*=|type\s*=/.test(match[1]))new vm.Script(match[2]);
}
console.log('Tarot HTML integration and script syntax checked');
