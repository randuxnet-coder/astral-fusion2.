import fs from 'node:fs';import vm from 'node:vm';
function openingPlan(S,base){
 const source=S.sanitize(base);if(!source)return null;
 const e=(section,kind,target)=>source.sections.find(s=>s.id===section)?.events.filter(x=>x.kind===kind&&(!target||x.targetId===target))||[];
 const inside=e('conceal','attach').find(x=>x.attachment.mode==='inside');
 if(!inside)return null;
 const rabbit=inside.targetId,hat=inside.attachment.parentId;
 const head=e('intro','attach',hat).find(x=>x.at===0);
 const hand=e('intro','attach',hat).find(x=>x.at>0);
 const held=e('intro','attach',rabbit)[0];
 const revealed=e('reveal','attach',rabbit)[0];
 const release=e('bow','detach',rabbit)[0];
 if(!head||!hand||!held||!revealed||!release)return null;
 const events=[[head,0],[hand,.6],[held,2],[inside,4],[revealed,7],[release,9]].map(([event,at])=>({...event,at}));
 const plan=S.sanitize({version:1,sections:[{id:'seikkailu01-opening',name:'1. Taikurin esitys',duration:12,events}]});
 return plan&&plan.sections[0].events.length===6&&S.length(plan)===12?plan:null;
}
function transformOpening(s){
 const anchor="function renderSequence(){";
 if(s.split(anchor).length!==2)throw Error("Opening anchor");
 s=s.replace(anchor,()=>openingPlan.toString()+`
function openAdventureOpening(){
 if(!window.AstralPreviewStorageUI03b?.isolated||new URLSearchParams(location.search).get('seikkailu01')!=='1')return {ok:false,reason:'isolated-preview-only'};
 if(!enabled)begin();
 if(!enabled||!createMagicShow())return {ok:false,reason:'native-magic-setup'};
 const plan=openingPlan(window.AstralSequencerD08b,timeline);
 if(!plan)return {ok:false,reason:'native-sockets'};
 if(!setTimeline(plan))return {ok:false,reason:'timeline'};
 stop();t=0;panelMode='closed';redraw();renderPane();
 window.AstralViewModesD14A?.setMode?.('free');
 return {ok:true,duration:timelineLength(),scene:'opening',completeAdventure:false};
}
`+anchor);
 const exportAnchor="version:'D16V',magicCreate,createMagicShow,";
 if(s.split(exportAnchor).length!==2)throw Error("Export anchor");
 return s.replace(exportAnchor,exportAnchor+"openAdventureOpening,");
}
function testOpening(S,G){
 const ids={magician:'m',hat:'h',rabbit:'r'},sockets={head:'head',leftHand:'left',rightHand:'right',hatInside:'inside',hatRim:'rim'};
 const p=openingPlan(S,G.secureHat(S.magicPlan(ids,sockets),ids,sockets));const entries=Object.values(ids).map(id=>({id,position:[0,0,0],clip:'idle'}));
 const at=t=>S.frame(p,entries,t).entries.find(e=>e.id==='r');
 const check=(x,msg)=>{if(!x)throw Error(msg)};
 check(S.length(p)===12,"duration");check(at(4.1).attachment?.mode==='inside',"inside");check(at(7.1).attachment?.socketId==='rim',"reveal");check(at(9.1).attachment===null&&at(9.1).physics?.releaseAt===9,"gravity release");check(JSON.stringify(at(4.1))===JSON.stringify(at(4.1)),"reproducible");at(11);check(at(4.1).attachment?.mode==='inside',"rewind");check(entries.every(e=>!e.attachment&&!e.physics),"baseline preserved");return 7;
}
const d='dist/liitutaulu/',p=d+'animator-d05a.js',h=d+'index.html';
const w={},doc={documentElement:{lang:'fi'}};
for(const f of ['attachment-d08a.js','sequencer-d08b.js','gravity-d08c0.js'])vm.runInNewContext(fs.readFileSync(d+f,'utf8'),{window:w,document:doc});
const tests=testOpening(w.AstralSequencerD08b,w.AstralGravityD08c0);
const native=transformOpening(fs.readFileSync(p,'utf8'));new vm.Script(native);fs.writeFileSync(p,native);
let html=fs.readFileSync(h,'utf8');const once=(a,b)=>{if(html.split(a).length!==2)throw Error('HTML anchor '+a);html=html.replace(a,()=>b)};
const oldGuard="['uiTest','sharkTest','placeTest'].every(k=>new URLSearchParams(location.search).get(k)==='1')";
once(oldGuard,"("+oldGuard+"||new URLSearchParams(location.search).get('seikkailu01')==='1')");
once("ns=new URLSearchParams(location.search).get('terrain02')","ns=new URLSearchParams(location.search).get('seikkailu01')==='1'?'__astral.seikkailu01.preview.v1:':new URLSearchParams(location.search).get('terrain02')");
const boot=`(()=>{if(new URLSearchParams(location.search).get('seikkailu01')!=='1'||!window.AstralPreviewStorageUI03b?.isolated)return;const b=document.createElement('button');b.id='seikkailu01-opening';b.type='button';b.textContent='Seikkailu01 · 0–12 s';b.style.cssText='position:fixed;left:8px;bottom:80px;z-index:1400;min-height:44px';b.onclick=()=>{const r=window.AstralAnimator?.openAdventureOpening?.();if(r?.ok){window.AstralAnimator.play();b.remove();}else b.textContent='Virhe: '+(r?.reason||'not-ready');};document.body.append(b);})();`;
new vm.Script(boot);once('</body>','<script>'+boot+'</script></body>');
for(const m of html.matchAll(/<script id="ui03-preview-storage">([\\s\\S]*?)<\\/script>/g))new vm.Script(m[1]);
fs.writeFileSync(h,html);console.log('SEIKKAILU01_OPENING_PASS '+JSON.stringify({nativeEventTests:tests,duration:12,physicalPhone:false,fullAdventure:false}));
