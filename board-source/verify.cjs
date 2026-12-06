const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const cp=require('node:child_process');

const expected=JSON.parse(fs.readFileSync('asset-manifest.json','utf8'));
let bytes=0;
for(const file of expected){
 const data=fs.readFileSync(path.join('board',file.file));
 if(crypto.createHash('sha1').update(data).digest('hex')!==file.sha)throw Error('SHA mismatch '+file.file);
 bytes+=data.length;
}

const html=fs.readFileSync('board/liitutaulu/index.html','utf8');
const missing=[],external=[],shared=[];
for(const tag of html.matchAll(/<(?:script|link)\\b[^>]*>/gi)){
 const match=tag[0].match(/\\b(?:src|href)\\s*=\\s*["']([^"']+)["']/i);
 if(!match)continue;
 const url=match[1].split(/[?#]/)[0];
 if(!url)continue;
 if(/^(?:https?:|\\/\\/|data:)/i.test(url)){external.push(url);continue;}
 if(url.startsWith('/games/')){
  const relative=path.posix.normalize(url.slice(1));
  if(!fs.existsSync(path.join('..',relative)))missing.push(relative);
  else shared.push(relative);
  continue;
 }
 const relative=path.posix.normalize(url.startsWith('/')?url.slice(1):'liitutaulu/'+url);
 if(!fs.existsSync(path.join('board',relative)))missing.push(relative);
}
if(missing.length)throw Error('Missing HTML resources: '+JSON.stringify(missing));

for(const file of ['02cz-3d.js','ufo-d17a.js','d17s-circus.js'])
 cp.execFileSync(process.execPath,['--check',path.join('board/liitutaulu',file)],{stdio:'inherit'});

fs.mkdirSync('dist',{recursive:true});
fs.cpSync('board','dist',{recursive:true});
if(fs.existsSync('../games'))fs.cpSync('../games','dist/games',{recursive:true});
for(const file of shared){
 const copied=path.join('dist',file);
 if(!fs.existsSync(copied))throw Error('Shared runtime not copied to QA build: '+file);
}
fs.writeFileSync('dist/index.html','<!doctype html><html lang="fi"><meta charset="utf-8"><title>Astral QA01b</title><h1>QA01b – itsenäinen R7-liitutaulu</h1><p>Vain testiversio. Reaktori ja Tarot eivät kuulu tähän testiin.</p><a href="/liitutaulu/">Avaa liitutaulu</a>');
const report={checkpoint:'QA01b',verifiedAssets:expected.length,bytes,missing,external,sharedRuntimeAssets:shared,syntaxChecks:3,buildNetworkFetches:0,production:false,androidConfirmed:false};
fs.writeFileSync('dist/qa01b-result.json',JSON.stringify(report));
console.log('QA01B_PASS '+JSON.stringify(report));
