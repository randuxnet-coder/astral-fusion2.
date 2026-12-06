const fs=require('fs'),cp=require('child_process'),vm=require('vm'),crypto=require('crypto'),path=require('path');
const manifest=JSON.parse(fs.readFileSync('manifest.json'));const original=Buffer.concat(manifest.chunks.map(x=>fs.readFileSync(x.file))).toString('utf8');const tests=[];function check(name,pass){tests.push({name,pass:!!pass});if(!pass)throw Error(name)}const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const helper=String.raw`
function qa01c4dBoundaryResults(M,st,language){
  const fi=language==='fi',qFinite=Number.isFinite(M.Q_req_avg),tFinite=Number.isFinite(M.t_double);
  const qStatus=qFinite?'FINITE':st.f===0?'NOT_APPLICABLE_NO_SHOTS':M.Q_req_avg===Infinity?'NO_FINITE_BREAK_EVEN':'INVALID_RESULT';
  const tStatus=tFinite?'FINITE':M.t_double===Infinity?'NO_FINITE_DOUBLING_AT_MODELED_SURPLUS':'INVALID_RESULT';
  return {Q_req:{value:qFinite?M.Q_req_avg:null,status:qStatus,label:qFinite?M.Q_req_avg.toFixed(1):qStatus==='NOT_APPLICABLE_NO_SHOTS'?(fi?'Ei sovellu (0 Hz)':'Not applicable (0 Hz)'):qStatus==='NO_FINITE_BREAK_EVEN'?(fi?'Ei äärellistä Q-rajaa':'No finite Q threshold'):(fi?'Virheellinen tulos':'Invalid result')},tritium_doubling:{value:tFinite?M.t_double:null,status:tStatus,unit:'year',label:tFinite?M.t_double.toFixed(2)+(fi?' v':' yr'):tStatus==='NO_FINITE_DOUBLING_AT_MODELED_SURPLUS'?(fi?'Ei äärellistä kaksinkertaistumisaikaa':'No finite doubling time'):(fi?'Virheellinen tulos':'Invalid result')}};
}
`;
function patchHtml(html){const matches=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].filter(x=>/\bfunction physicsCore\s*\(/.test(x[2]));if(matches.length!==1)throw Error('physics script count '+matches.length);const m=matches[0],before=m[2];let s=before;const edits=[];function rep(a,b){const n=s.split(a).length-1;if(n!==1)throw Error('expected one match '+n+' '+a.slice(0,120));s=s.replace(a,()=>b);edits.push(a.slice(0,100));}
rep('function updatePhysicsChart(){',helper+'\nfunction updatePhysicsChart(){');
rep('    if (M.Q_eff >= M.Q_req_avg) {',"    if (!Number.isFinite(M.Q_req_avg)) {\n      items.push('<div class=\"hero-item warn\"><span class=\"icon\">⚠</span><div><strong>'+qa01c4dBoundaryResults(M,state,lang).Q_req.label+'</strong><span>'+(state.f===0?(lang==='fi'?'Ei pulsseja; Q-seula ei sovellu':'No shots; Q screen not applicable'):(lang==='fi'?'Q-raja ei ole äärellinen':'Q threshold is not finite'))+'</span></div></div>');\n    } else if (M.Q_eff >= M.Q_req_avg) {");
rep("  if (qOk) {\n    if (M.Q_eff", "  if (!Number.isFinite(M.Q_req_avg)) {\n    setHint('fr-hint-qeff', qa01c4dBoundaryResults(M,state,lang).Q_req.label, 'warn');\n  } else if (qOk) {\n    if (M.Q_eff");
rep("    if (M.is_subcritical) { txt = '⚠ ALIKRIT.';", "    if (state.f===0) { txt = lang==='fi'?'0 Hz · EI PULSSEJA':'0 Hz · NO SHOTS'; hint = lang==='fi'?'Ei fuusiopulsseja':'No fusion shots'; }\n    else if (M.is_subcritical) { txt = '⚠ ALIKRIT.';");
rep("  $('phys-Qreq').textContent=M.Q_req_avg.toFixed(1);", "  $('phys-Qreq').textContent=qa01c4dBoundaryResults(M,state,lang).Q_req.label;");
rep("    if(!(M.Q_eff>=M.Q_req_avg))why.push('Q ei täytä mallin break-even-rajaa');","    if(!Number.isFinite(M.Q_req_avg))why.push(qa01c4dBoundaryResults(M,state,lang).Q_req.label);\n    else if(!(M.Q_eff>=M.Q_req_avg))why.push('Q ei täytä mallin break-even-rajaa');");
rep("Q_req:M.Q_req_avg,F_th:M.F_th", "Q_req:M.Q_req_avg,boundary_results:qa01c4dBoundaryResults(M,candidate,'en'),F_th:M.F_th");
rep("timestamp:new Date().toISOString(),state,results:{P_net:M.P_net_avg", "timestamp:new Date().toISOString(),state,results:{boundary_results:qa01c4dBoundaryResults(M,state,lang),P_net:M.P_net_avg");
rep("    const margin = ((M.f_max - state.f) / state.f * 100);", "    const margin = state.f>0?((M.f_max - state.f) / state.f * 100):null;");
rep("    if (margin > 30) setHint('fr-hint-fmax'", "    if (margin===null) setHint('fr-hint-fmax',lang==='fi'?'Ei pulsseja':'No shots','ok');\n    else if (margin > 30) setHint('fr-hint-fmax'");
const tHits=s.split('\n').map((line,i)=>({i:i+1,line:line.trim().slice(0,450)})).filter(x=>/t_double|doubling|kaksinkertaistum/i.test(x.line)).slice(0,50);
const coreEnd='function energyClosureAudit';const core=before.slice(0,before.indexOf(coreEnd));check('laskentaydin bitilleen sama',core===s.slice(0,s.indexOf(coreEnd)));fs.writeFileSync('qa-check.js',s);cp.execFileSync(process.execPath,['--check','qa-check.js']);return {html:html.slice(0,m.index)+m[0].replace(before,()=>s)+html.slice(m.index+m[0].length),core,edits,tHits,scriptSha:sha(s)};}
const online=patchHtml(original);
check('shared animation scene API uses original reactor renderer',online.html.includes('AstralSharedAnimationSceneV1')&&online.html.includes('drawSharedAnimationFrames()')&&online.html.includes("renderer:'original-reactor-webgl'"));
check('Pupupeli embedded mode retains the original reactor canvas',online.html.includes("get('astralEmbedded')==='PUPUPELI'")&&online.html.includes('nativeCanvas:canvas?.id'));
check('shared scene pass supports terrain and multiple characters',online.html.includes('sharedAnimationBuffers=new Map()')&&online.html.includes('sharedAnimationBuffers.set(frame.characterId,next)')&&online.html.includes('sharedAnimationBuffers.values()'));
check('Pupupeli can drive the original camera without a second camera',online.html.includes('setPose:pose=>')&&online.html.includes('setViewPreset:preset=>'));


const ctx={console,localStorage:{getItem:()=>null,setItem:()=>{}},sessionStorage:{getItem:()=>null,setItem:()=>{}},window:{},document:{getElementById:()=>null},location:{search:'',hash:''},URLSearchParams};vm.createContext(ctx);
const probes=vm.runInContext(online.core+helper+String.raw`
;[0,0.000001,1,5,10].map(f=>{const st={...DEFAULT_STATE,f};const m=physicsCore(st);return {f,Q_req:String(m.Q_req_avg),t_double:String(m.t_double),P_net:m.P_net_avg,fi:qa01c4dBoundaryResults(m,st,'fi'),en:qa01c4dBoundaryResults(m,st,'en')}})
`,ctx,{timeout:3000});
check('0 Hz Q status',probes[0].fi.Q_req.status==='NOT_APPLICABLE_NO_SHOTS'&&probes[0].fi.Q_req.value===null);
check('0 Hz tritium status',probes[0].fi.tritium_doubling.status==='NO_FINITE_DOUBLING_AT_MODELED_SURPLUS'&&probes[0].fi.tritium_doubling.value===null);
check('positive frequency finite Q',probes.slice(1).every(p=>p.fi.Q_req.status==='FINITE'&&Number.isFinite(p.fi.Q_req.value)));
check('JSON roundtrip preserves statuses',JSON.parse(JSON.stringify(probes))[0].fi.Q_req.status==='NOT_APPLICABLE_NO_SHOTS');
check('original power calculation',probes[0].P_net===-45&&Math.abs(probes[3].P_net-(-109.59958081098038))<1e-10);
cp.execFileSync(process.execPath,['repair.cjs'],{stdio:'inherit'});const off0=fs.readFileSync('dist/Astral-QA01c3d.html','utf8');const offline=patchHtml(off0);
check('online offline common physics core',online.core===offline.core);check('same UI patch edits',JSON.stringify(online.edits)===JSON.stringify(offline.edits));
for(const a of manifest.assets){const dest=path.join('dist',a.file.slice(10));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(a.file,dest);}
fs.mkdirSync('dist/reaktori',{recursive:true});fs.writeFileSync('dist/reaktori/index.html',online.html);fs.writeFileSync('dist/Astral-QA01c4d.html',offline.html);
const report={checkpoint:'QA01c4d',tests,probes,sourceManifestEntries:manifest.chunks.length+manifest.assets.length,sourceCoreSha:sha(online.core),onlineScriptSha:online.scriptSha,offlineScriptSha:offline.scriptSha,edits:online.edits,remainingTritiumContexts:online.tHits,onlineBytes:Buffer.byteLength(online.html),offlineBytes:Buffer.byteLength(offline.html),android:'NOT TESTED',browser:'NOT TESTED',production:'UNCHANGED'};
fs.writeFileSync('dist/qa01c4d-result.json',JSON.stringify(report,null,2));fs.writeFileSync('dist/index.html','<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><h1>Astral QA01c4d</h1><p><a href="/reaktori/">Avaa online-reaktori</a></p><p><a download href="/Astral-QA01c4d.html">Tallenna offline-HTML</a></p><p><a href="/qa01c4d-result.json">Testiraportti</a></p>');console.log('QA01c4d',JSON.stringify({tests,onlineBytes:report.onlineBytes,offlineBytes:report.offlineBytes}));