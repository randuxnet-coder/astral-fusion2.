import fs from 'node:fs';import assert from 'node:assert/strict';import cp from 'node:child_process';
const original=fs.readFileSync('qa02-place01c.mjs','utf8'),anchor='document:{querySelector:()=>true}';
assert.equal(original.split(anchor).length,2,'unique VM document anchor');
// Browser startup callbacks are not invoked by the isolated geometry audit.
// Geometry, skin and joint definitions remain the genuine production functions.
const fixed=original.replace(anchor,"document:{readyState:'loading',addEventListener:()=>{},querySelector:()=>true,getElementById:()=>null}");
fs.writeFileSync('qa02-place01c1-verified.mjs',fixed);
try{cp.execFileSync(process.execPath,['qa02-place01c1-verified.mjs'],{stdio:'inherit'});}finally{fs.unlinkSync('qa02-place01c1-verified.mjs');}
const p='dist/qa02-place01c-result.json',result=JSON.parse(fs.readFileSync(p,'utf8'));assert.equal(result.transformCases,100);assert.ok(result.dragonParts>50);assert.equal(result.jointIdentifiersRetained,true);
fs.writeFileSync('dist/qa02-place01c1-result.json',JSON.stringify({...result,checkpoint:'QA02-PLACE01c1',fix:'VM browser startup isolation',appImplementationChanged:false}));
console.log('QA02-PLACE01c1 PASS '+JSON.stringify({transformCases:result.transformCases,dragonParts:result.dragonParts,originalTestsPreserved:true,browser:'NOT TESTED',android:'NOT TESTED'}));