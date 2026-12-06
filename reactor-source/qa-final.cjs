const fs=require('fs'),cp=require('child_process');let s=fs.readFileSync('qa01c4d.cjs','utf8');const anchor="const tHits=s.split(";if(!s.includes(anchor))throw Error('patch insertion point missing');const a="$('tri-tdbl').textContent=isFinite(tri.t_double_ode)?tri.t_double_ode.toFixed(2)+' v':'∞';";const b="$('tri-tdbl').textContent=!M.fc.needs_TBR?(lang==='fi'?'Ei sovellu':'Not applicable'):Number.isFinite(tri.t_double_ode)?tri.t_double_ode.toFixed(2)+(lang==='fi'?' v':' yr'):tri.t_double_ode===Infinity?(lang==='fi'?'Ei äärellistä kaksinkertaistumisaikaa':'No finite doubling time'):(lang==='fi'?'Virheellinen tulos':'Invalid result');";s=s.replace(anchor,'rep('+JSON.stringify(a)+','+JSON.stringify(b)+');\n'+anchor);const old="const tStatus=tFinite?'FINITE':M.t_double===Infinity?";if(!s.includes(old))throw Error('tritium helper missing');s=s.replace(old,"const tStatus=!M.fc.needs_TBR?'NOT_APPLICABLE_NO_TRITIUM':tFinite?'FINITE':M.t_double===Infinity?");s=s.replace("value:tFinite?M.t_double:null,status:tStatus,unit:'year',label:tFinite?", "value:tStatus==='FINITE'?M.t_double:null,status:tStatus,unit:'year',label:tStatus==='NOT_APPLICABLE_NO_TRITIUM'?(fi?'Ei sovellu':'Not applicable'):tFinite?");fs.writeFileSync('qa01c4d.cjs',s);cp.execFileSync(process.execPath,['qa-fix.cjs'],{stdio:'inherit'});
const path=require('path');
const out=path.join('dist','reaktori','index.html');
const controllerSrc=path.join('recovered','astral-window-controller.mjs');
const controllerDst=path.join('dist','astral-window-controller.mjs');
const sharedCoreSrc=path.join('..','games','astral-chase','astral-window-core.mjs');
const sharedCoreDst=path.join('dist','games','astral-chase','astral-window-core.mjs');
if(!fs.existsSync(controllerSrc))throw Error('shared window controller missing');
if(!fs.existsSync(sharedCoreSrc))throw Error('shared window core missing');
fs.mkdirSync(path.dirname(controllerDst),{recursive:true});
fs.mkdirSync(path.dirname(sharedCoreDst),{recursive:true});
fs.copyFileSync(controllerSrc,controllerDst);
fs.copyFileSync(sharedCoreSrc,sharedCoreDst);
let html=fs.readFileSync(out,'utf8');
const scriptTag='<script type="module" src="/astral-window-controller.mjs"></script>';
if(!html.includes(scriptTag)){
 const at=html.toLowerCase().lastIndexOf('</body>');
 if(at<0)throw Error('reactor body closing tag missing for shared window controller');
 html=html.slice(0,at)+scriptTag+html.slice(at);
 fs.writeFileSync(out,html);
}
console.log('ASTRAL_SHARED_WINDOW_S2',JSON.stringify({controllerCopied:true,sharedCoreCopied:true,scriptInjected:html.includes(scriptTag),production:'UNCHANGED'}));
