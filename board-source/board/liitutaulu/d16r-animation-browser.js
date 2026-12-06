/* ASTRAL D16R · Animated movement and tricks browser for existing 3D scene. */
(()=>{'use strict';
if(window.AstralAnimationBrowserD16R)return;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const A=()=>window.AstralAnimator,B=()=>window.AstralAnimationBridge,P=()=>window.AstralAssistantJuggleD16N,D=()=>window.AstralAssistantD16L;
const ROOT='astral-animation-browser-d16r';
const groups=[
 {fi:'Perusliikkeet',en:'Basic movement',ids:['idle','walk','run','hop','jump','bow']},
 {fi:'Eleet ja esineet',en:'Gestures and objects',ids:['wave','point','talk','grasp','dooropen']},
 {fi:'Lento ja kierrokset',en:'Flight and orbit',ids:['fly','cityflight','orbit']}
];
let installed=false,panel=null,toggle=null,who=null,filter=null,results=null,report=null,last=null;
const all=()=>B()?.entities?.().filter(e=>e&&typeof e.id==='string'&&B()?.resolve?.(e.id))||[];
function actor(){return all().find(e=>e.id===who?.value)||null}
function note(fi,en,err=false){
 if(report){report.textContent=tr(fi,en);report.dataset.error=err?'1':'0';}
 const native=document.getElementById('astral-anim-status');
 if(native)native.textContent=tr(fi,en);
}
function btn(name,fn,cls=''){
 const el=document.createElement('button');el.type='button';el.textContent=name;if(cls)el.className=cls;el.addEventListener('click',fn);return el;
}
function chooseActors(){
 const actors=all();
 const selected=who.value;
 const current=A()?.scene?.()?.focusedActorId||B()?.selection?.()?.id||'';
 const assistant=actors.find(x=>x.name==='Taikurin apulainen')?.id||'';
 const ids=new Set(actors.map(e=>e.id));
 who.replaceChildren();
 const blank=document.createElement('option');blank.value='';blank.textContent=tr('Valitse hahmo','Choose actor');who.append(blank);
 const ordered=actors.slice().sort((a,b)=>Number(b.name==='Taikurin apulainen')-Number(a.name==='Taikurin apulainen'));
 for(const e of ordered){
  const opt=document.createElement('option');opt.value=e.id;opt.textContent=(e.name||e.id).slice(0,65);who.append(opt);
 }
 who.value=ids.has(selected)?selected:ids.has(current)?current:assistant||'';
 if(!who.value&&actors.length===1)who.value=actors[0].id;
}
function currentScene(){return A()?.scene?.()||null}
function ready(){
 const dock=document.getElementById('astral-animation-dock');
 const root=document.getElementById(ROOT);
 const shown=!!window.AstralBoard3D?.getStatus?.()?.active;
 if(root)root.hidden=!shown;
 if(!shown&&panel)panel.hidden=true;
 if(toggle)toggle.setAttribute('aria-expanded',String(shown&&!panel?.hidden));
}
function applyClip(id){
 const target=actor(),api=A(),bridge=B();
 if(!target||!api||!bridge){
  note('Valitse ensin hahmo.','Choose an actor first.',true);return{ok:false,reason:'actor'};
 }
 const available=bridge.presets||[];
 if(!available.some(p=>p.id===id)){
  note('Liikettä ei löytynyt.','Movement not found.',true);return{ok:false,reason:'preset'};
 }
 const previous=currentScene()?.entries?.find(e=>e.id===target.id)?.clip;
 bridge.selectActor?.(target.id);
 if(!api.scene()?.enabled)api.enter?.();
 if(!api.addExisting?.(target.id)){
  note('Animaatioraitaa ei voitu lisätä.','Could not add animation track.',true);return{ok:false,reason:'track'};
 }
 api.clip(id);
 const after=api.scene()?.entries?.find(e=>e.id===target.id)?.clip;
 if(after!==id){
  note('Tätä liikettä ei voi käyttää valitulla hahmolla.','Movement not allowed for this actor.',true);
  return{ok:false,reason:'clip'};
 }
 api.previewAt(0);
 if(!api.scene()?.playing)api.play();
 last={id,actorId:target.id};
 note('Toistetaan: '+available.find(p=>p.id===id).fi+'.','Playing: '+available.find(p=>p.id===id).en+'.');
 panel.hidden=true;ready();
 return{ok:true,id,actorId:target.id,replaced:!!previous&&previous!==id};
}
function applyTrick(count){
 let target=actor();
 if(!target||target.name!=='Taikurin apulainen'){
  note('Valitse jongleerausta varten Taikurin apulainen.','Select the magician assistant to juggle.',true);
  return{ok:false,reason:'actor'};
 }
 B()?.selectActor?.(target.id);
 const result=P()?.perform?.(count);
 if(result?.ok){
  last={id:'juggle-'+count,actorId:target.id};
  note('Jongleeraus: '+count+' palloa.','Juggling: '+count+' balls.');
  panel.hidden=true;ready();
 }else note('Jongleeraus ei käynnistynyt: '+(result?.reason||'tuntematon syy'),
             'Juggling failed: '+(result?.reason||'unknown reason'),true);
 return result||{ok:false,reason:'missing-module'};
}
function choose(id){
 if(id.startsWith('juggle-'))return applyTrick(Number(id.split('-').at(-1)));
 return applyClip(id);
}
function makeSection(title,items){
 if(!items.length)return;
 const heading=document.createElement('strong');heading.textContent=title;heading.className='astral-d16r-section';
 results.append(heading);
 for(const x of items){
  const p=btn(x.label,()=>choose(x.id),'astral-d16r-movement');
  p.dataset.id=x.id;results.append(p);
 }
}
function render(){
 results.replaceChildren();
 const list=B()?.presets||[];
 const q=(filter.value||'').toLocaleLowerCase('fi').trim();
 const target=actor();
 const matches=x=>!q||x.label.toLocaleLowerCase('fi').includes(q);
 for(const group of groups){
  const items=group.ids.flatMap(id=>{
   const p=list.find(p=>p.id===id);if(!p)return[];
   const label=tr(p.fi,p.en);return [{id,label}];
  }).filter(matches);
  makeSection(tr(group.fi,group.en),items);
 }
 if(target?.name==='Taikurin apulainen'){
  makeSection(tr('Jongleeraus ja temput','Juggling and tricks'),[1,2,3].map(count=>({
   id:'juggle-'+count,label:tr('🤹 Jongleeraa '+count+' pallolla','🤹 Juggle '+count+' balls')
  })).filter(matches));
 }
 if(!results.children.length){
  const empty=document.createElement('p');
  empty.textContent=tr('Ei hakutuloksia. Valitse toinen hakusana tai hahmo.','No results. Try another search or actor.');
  results.append(empty);
 }
}
function addAssistant(){
 if(!window.AstralBoard3D?.getStatus?.()?.active){note('Avaa 3D ensin.','Open 3D first.',true);return;}
 const existing=all().find(x=>x.name==='Taikurin apulainen');
 if(existing){chooseActors();who.value=existing.id;B()?.selectActor?.(existing.id);render();note('Apulainen on jo työpöydällä.','Assistant already on workspace.');return;}
 const result=D()?.addAssistant?.(false);
 if(result?.ok){chooseActors();who.value=result.id;render();note('Apulainen lisätty. Valitse temppu.','Assistant added. Choose a trick.');}
 else note('Hahmon lisäys epäonnistui.','Could not add assistant.',true);
}

function closeLegacyTools(){
 const content=document.getElementById('b5-dock-content');
 if(content&&!content.hidden)document.getElementById('b5-dock-toggle')?.click();
 const editor=document.getElementById('cz-panel');
 if(editor&&!editor.hidden)editor.hidden=true;
}
function ensureSelected(name){
 chooseActors();
 const found=all().find(x=>x.name===name||(name==='Taikuri'&&x.name==='Magician'));
 if(found){who.value=found.id;B()?.selectActor?.(found.id);render();}
 return found||null;
}
function addMagician(){
 const result=window.AstralMagicianD16V?.setup?.();
 if(result?.ok){
  ensureSelected('Taikuri');
  note('Taikuri, hattu ja pupu valmiina. Valitse temppu.',
       'Magician, hat and rabbit ready. Choose a trick.');
 }else note('Taikuria ei voitu lisätä: '+(result?.reason||'virhe'),
             'Could not add magician: '+(result?.reason||'error'),true);
 return result||{ok:false,reason:'missing-module'};
}
function playMagic(){
 const result=window.AstralMagicianD16V?.show?.();
 if(result?.ok){
  ensureSelected('Taikuri');panel.hidden=true;
  note('Hattutemppu käynnistyi.','Hat trick started.');
 }else note('Hattutemppu ei käynnistynyt: '+(result?.reason||'virhe'),
             'Hat trick did not start: '+(result?.reason||'error'),true);
 ready();return result||{ok:false,reason:'missing-module'};
}


function playMagicianJuggling(){
 const M=window.AstralMagicianD16V,engine=window.AstralJugglingD11;
 const init=M?.setup?.()||{ok:false,reason:'unavailable-magician'};
 if(!init.ok){note('Taikurin lisääminen epäonnistui: '+(init.reason||'?'),
 'Unable to add magician: '+(init.reason||'?'),true);return init}
 const id=A()?.magicActors?.()?.magician?.id;
 if(!id){const err={ok:false,reason:'missing-magician'};note('Taikuria ei löytynyt.','Magician not found.',true);return err}
 B()?.selectActor?.(id);
 if(!A()?.addExisting?.(id)){const err={ok:false,reason:'track'};note('Taikurin animaatioraita puuttuu.','Magician track missing.',true);return err}
 A()?.clip?.('juggle');
 const started=!!engine?.start?.('magician-juggle-3');
 if(!started){const err={ok:false,reason:'juggle-start'};note('Taikurin jongleeraus ei käynnistynyt.','Magician juggling did not start.',true);return err}
 window.AstralJuggleFocusD16ZF?.focus?.(id);
 chooseActors();who.value=id;render();panel.hidden=true;
 note('Taikuri jongleeraa kolmella pallolla.','Magician juggling three balls.');
 ready();
 return{ok:true,actorId:id,role:'magician',count:3};
}
function playAssistantJuggling(){
 let actor=all().find(x=>x.name==='Taikurin apulainen');
 if(!actor){
  const added=D()?.addAssistant?.(false);
  if(!added?.ok){
   note('Apulaista ei voitu lisätä: '+(added?.reason||'virhe'),
        'Could not add assistant: '+(added?.reason||'error'),true);
   return added||{ok:false,reason:'missing-module'};
  }
  actor=all().find(x=>x.name==='Taikurin apulainen');
 }
 if(actor)B()?.selectActor?.(actor.id);
 const result=P()?.perform?.(3);
 if(result?.ok){
  chooseActors();if(actor)who.value=actor.id;render();
  panel.hidden=true;note('Jongleeraus käynnistyi.','Juggling started.');
 }else note('Jongleeraus ei käynnistynyt: '+(result?.reason||'virhe'),
             'Juggling did not start: '+(result?.reason||'error'),true);
 ready();return result||{ok:false,reason:'missing-module'};
}

function closeOtherPanels(){
 for(const [buttonId,panelId] of [['astral-d16s-toggle','astral-d16s-panel'],['astral-d16r-toggle','astral-d16r-panel'],['k04h-toggle','k04h-panel']]){
  const button=document.getElementById(buttonId),other=document.getElementById(panelId);
  if(button&&other&&!other.hidden&&button!==toggle)button.click();
 }
 const texture=document.getElementById('d17tb-character-textures');
 if(texture)texture.style.display='none';
}
function togglePanel(){
 if(panel.hidden){closeOtherPanels();closeLegacyTools();chooseActors();render();panel.hidden=false;}
 else panel.hidden=true;
 ready();
}
function install(){
 if(installed)return true;
 const stage=document.getElementById('stage'),dock=document.getElementById('astral-animation-dock');
 if(!stage||!dock||!A()||!B())return false;
 const css=document.createElement('style');css.id='astral-d16r-style';
 css.textContent=[
 '#'+ROOT+'{position:absolute;top:clamp(232px,32dvh,310px);left:10px;right:auto;z-index:2100;max-width:calc(100% - 20px);font:13px/1.35 system-ui;color:#fcecc7}',
 '#'+ROOT+'[hidden],#astral-d16r-panel[hidden]{display:none!important}',
 '#'+ROOT+' button,#'+ROOT+' select,#'+ROOT+' input{box-sizing:border-box;font:inherit}',
 '#astral-d16r-toggle{min-height:42px;padding:7px 12px;border-radius:10px;border:1px solid #ddc491;background:#8a6334;color:white;font-weight:750!important;box-shadow:0 3px 14px #0007}',
 '#astral-d16r-panel{margin-top:6px;width:min(345px,calc(100vw - 28px));max-height:min(58dvh,460px);overflow-y:auto;overscroll-behavior:contain;padding:12px;border:1px solid #d0ad70;border-radius:12px;background:#132e40f5;box-shadow:0 8px 24px #0009}',
 '#astral-d16r-panel label{display:block;font-weight:650;margin-top:8px}',
 '#astral-d16r-panel select,#astral-d16r-panel input{width:100%;min-height:40px;margin-top:4px;padding:5px 7px;border:1px solid #ab9e82;border-radius:7px;background:#f8f4ec;color:#172d3b}',
 '#astral-d16r-results{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:7px}',
 '#astral-d16r-results .astral-d16r-section{grid-column:1/-1;margin-top:7px;color:#f1d28c}',
 '#astral-d16r-results .astral-d16r-movement{min-height:43px;padding:7px 4px;border:1px solid #ae946c;border-radius:8px;background:#28516b;color:#fff;font-size:12px}',
 '#astral-d16r-panel .astral-d16r-add{min-height:40px;background:#456878;color:white;border:1px solid #d1bd90;border-radius:7px;padding:5px 8px;margin-top:7px}',
 '#astral-d16r-feedback{display:block;max-width:180px;margin:3px 0 0 auto;font-size:11px;text-align:right;color:#f2d49a}',
 '#astral-d16r-feedback[data-error="1"]{color:#ffc3a3}',
 '#astral-d16x-quick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:9px 0 12px}',
 '#astral-d16x-quick button{min-height:48px;padding:7px 5px;font-size:12px;font-weight:700;background:#466479;border:1px solid #dfc28b;color:#fff5e8;border-radius:8px}',
 '#astral-d16x-quick button[data-main]{background:#886238}',
 '#astral-d16x-advanced{border-top:1px solid #d2af77;margin:10px 0 5px;padding-top:9px}',
 '#astral-d16x-advanced summary{min-height:35px;cursor:pointer;color:#f0d595;font-weight:700}',
 '#astral-quick-performance-d16p{display:none!important}',
 '@media(min-width:800px){#'+ROOT+'{top:185px;right:16px}}'
 ].join('');
 document.head.append(css);
 const root=document.createElement('section');root.id=ROOT;root.hidden=true;
 toggle=btn(tr('🎭 Hahmot ja temput','🎭 Characters & tricks'),togglePanel);toggle.id='astral-d16r-toggle';toggle.setAttribute('aria-expanded','false');
 panel=document.createElement('div');panel.id='astral-d16r-panel';panel.hidden=true;
 const title=document.createElement('strong');title.textContent=tr('Hahmot ja temput','Characters and tricks');
 const info=document.createElement('p');info.textContent=tr('Lisää hahmot ja käynnistä temput tästä. Muut liikkeet löytyvät alta.','Add characters and start tricks here. Other motions are below.');
 const whoLabel=document.createElement('label');whoLabel.textContent=tr('Hahmo','Actor');whoLabel.htmlFor='astral-d16r-actor';
 who=document.createElement('select');who.id='astral-d16r-actor';who.addEventListener('change',render);
 const quick=document.createElement('div');quick.id='astral-d16x-quick';
 const add=btn(tr('👩 Lisää apulainen','👩 Add assistant'),addAssistant);
 const addMag=btn(tr('🎩 Lisää taikuri','🎩 Add magician'),addMagician);
 addMag.dataset.main='yes';
 const magic=btn(tr('▶ Hattutemppu','▶ Hat trick'),playMagic);
 const juggle=btn(tr('🤹 Taikuri jongleeraa','🤹 Magician juggles'),playMagicianJuggling);
 const juggleAssistant=btn(tr('🤹 Apulainen jongleeraa','🤹 Assistant juggles'),playAssistantJuggling);
 juggle.dataset.main='yes';
 quick.append(addMag,add,magic,juggle,juggleAssistant);
 const searchLabel=document.createElement('label');searchLabel.textContent=tr('Hae animaatiota','Search animations');searchLabel.htmlFor='astral-d16r-search';
 filter=document.createElement('input');filter.id='astral-d16r-search';filter.type='search';filter.placeholder=tr('esim. kävele, lennä, jongleeraa','e.g. walk, fly, juggle');filter.addEventListener('input',render);
 results=document.createElement('div');results.id='astral-d16r-results';
 const close=btn(tr('Sulje','Close'),()=>{panel.hidden=true;ready()},'astral-d16r-add');
 panel.append(title,info,quick,whoLabel,who,searchLabel,filter,results,close);
 report=document.createElement('span');report.id='astral-d16r-feedback';report.setAttribute('role','status');report.setAttribute('aria-live','polite');
 root.append(toggle,panel,report);
 for(const e of ['pointerdown','pointermove','pointerup','touchstart','click'])root.addEventListener(e,ev=>ev.stopPropagation());
 stage.append(root);installed=true;ready();
 const sync=new MutationObserver(ready);
 sync.observe(dock,{attributes:true,attributeFilter:['hidden']});
 sync.observe(document.body,{attributes:true,attributeFilter:['id','class']});
 return true;
}
let startup=null;
function boot(){
 if(install())return;
 if(startup)return;
 startup=new MutationObserver(()=>{if(install()){startup.disconnect();startup=null;}});
 startup.observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
else boot();
window.AstralAnimationBrowserD16R=Object.freeze({version:'D16ZD',install,choose,refresh:()=>{chooseActors();render();ready();},status:()=>({installed,open:installed&&!panel.hidden,last})});
})();