// BUILD01: ordered, fail-closed execution of the existing checkpoint scripts.
// Do not reorder the legacy stages: later stages patch the outputs of earlier stages.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const groups = Object.freeze([
  {
    "name": "Perusrakenne ja julkaisut",
    "steps": [
      "qa02-obs01.mjs",
      "qa02-obs02.mjs",
      "qa02-obs03.mjs",
      "qa02-obs04.mjs",
      "qa02-release01.mjs",
      "qa02-release02.mjs"
    ]
  },
  {
    "name": "Hai ja käyttöliittymä",
    "steps": [
      "qa02-shark01.mjs",
      "qa02-shark01b.mjs",
      "qa02-shark01c.mjs",
      "qa02-shark01d.mjs",
      "qa02-shark01e.mjs",
      "qa02-shark01f.mjs",
      "qa02-shark01f1.mjs",
      "qa02-ui01b.mjs",
      "qa02-ui01c.mjs"
    ]
  },
  {
    "name": "Sijoitus ja reitit",
    "steps": [
      "qa02-place01a.mjs",
      "qa02-place01b.mjs",
      "qa02-place01c1-run.mjs",
      "qa02-place01d.mjs",
      "qa02-place01e.mjs",
      "qa02-place01f1.mjs",
      "qa02-place01f2.mjs",
      "qa02-place01f2a.mjs",
      "qa02-place01f2b.mjs",
      "qa02-place01f2b1.mjs",
      "qa02-path01a.mjs",
      "qa02-ui02a.mjs",
      "qa02-path01b.mjs",
      "qa02-path01b2.mjs",
      "qa02-path01b3.mjs",
      "qa02-path01c.mjs",
      "qa02-path01d.mjs",
      "qa02-place01f3.mjs",
      "qa02-place01f3a.mjs",
      "qa02-place01f3b.mjs",
      "qa02-place01f3c.mjs"
    ]
  },
  {
    "name": "Kamera, maasto ja nivelet",
    "steps": [
      "qa02-cam01a.mjs",
      "qa02-cam01a1.mjs",
      "qa02-cam01a2.mjs",
      "qa02-cam01a2b.mjs",
      "qa02-cam01b1.mjs",
      "qa02-cam01b2.mjs",
      "qa02-cam01b3.mjs",
      "qa02-cam01c1.mjs",
      "qa02-cam01c2.mjs",
      "qa02-cam01c3.mjs",
      "qa02-cam01d1.mjs",
      "qa02-cam01d2.mjs",
      "qa02-cam01d3.mjs",
      "qa02-cam01d4.mjs",
      "qa02-cam01d5.mjs",
      "qa02-cam01d6.mjs",
      "qa02-cam01d7.mjs"
    ]
  }
].map(g=>Object.freeze({...g,steps:Object.freeze(g.steps)})));
export const stages = Object.freeze(groups.flatMap(g=>g.steps));
export function runBuild({cwd=path.dirname(fileURLToPath(import.meta.url)),execute=spawnSync,exists=existsSync,log=console.log}={}) {
  if(new Set(stages).size!==stages.length) throw Error('Duplicate build stage');
  for(const stage of stages) {
    if(!/^qa02-[a-z0-9-]+\.mjs$/.test(stage)||!exists(path.join(cwd,stage))) throw Error('Missing or invalid build stage: '+stage);
  }
  let done=0;
  for(const group of groups){
    log('BUILD01 · '+group.name);
    for(const stage of group.steps){
      log('BUILD01 ['+(done+1)+'/'+stages.length+'] '+stage);
      const result=execute(process.execPath,[stage],{cwd,stdio:'inherit',timeout:180000,killSignal:'SIGKILL'});
      if(result.error||result.status!==0){
        const reason=result.error?.message||result.signal||String(result.status);
        throw Error('Build stopped at '+stage+': '+reason);
      }
      done++;
    }
  }
  log('BUILD01 PASS '+done+'/'+stages.length+' stages');
  return done;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{runBuild();}catch(error){console.error(error.message);process.exitCode=1;}
}
