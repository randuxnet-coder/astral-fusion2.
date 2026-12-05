import {freeCameraRuntime} from './free-camera-runtime.mjs';
import {validateWorkspaceProfile} from './workspace-profile.mjs';
import {miniViewRuntime} from './mini-view01.mjs';
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {schedule} from './schedule.mjs';
import {ownership} from './ownership.mjs';
import {arrange} from './arrange.mjs';
import {boardArchive} from './board-archive.mjs';
import {createProjectStorage} from './project-storage.mjs';
import {createProjectPackets} from './project-packets.mjs';
import {verifyMenuCore02Layout} from './menu-core02-layout-test.mjs';
import {APPROVED_IMAGE,menuCore02Layout} from './menu-core02-layout.mjs';
const approvedMenuCore02AssetReady=verifyMenuCore02Layout();

function installEditor() {
  const query = new URLSearchParams(location.search);
  const portable=query.get('clock09')==='1' && window.AstralPreviewStorageUI03b?.isolated &&
    ['terrain02','seikkailu01'].some(k=>query.get(k)==='1');
  if (!portable && query.get('clock08') !== '1') return;
  const adventure = query.get('seikkailu01') === '1';
  if (adventure && !window.AstralPreviewStorageUI03b?.isolated) return;
  const fi = !document.documentElement.lang.startsWith('en');
  const tr = (a,b) => fi ? a : b;
  const templates = {
    circus:{name:tr('Sirkus','Circus'),actors:['magician','assistant','rabbit','dragon'],duration:80},
    shark:{name:tr('Hai','Shark'),actors:['shark'],duration:78},
    ufo:{name:'UFO',actors:['magician','assistant','rabbit','ship'],duration:40}
  };
  const archive=portable ? boardArchive(window.indexedDB,window.localStorage,window.sessionStorage,adventure?'adventure':'dry',window.AstralPreviewStorageUI03b) : null;
  let serial=0, score=null, master=0, panel, seek, timer, rows, status, picker, start, play;
  function make(kind,at,template) {
    return {...template,id:'scene-'+(++serial),kind,start:at};
  }
  function sample(kind,t,origin) {
    if (!score) return t;
    const frame=score.at(kind,master);
    if (!frame) return origin-1;
    // A later circus takes its passengers back from an already finished flight.
    if (kind==='ufo' && (score.at('circus',master)?.clip.start ?? -1)>frame.clip.start) return origin-1;
    return origin+frame.time;
  }
  function nativeTime(t) {
    if (!score) return t;
    return adventure ? (score.at('circus',t)?.time ?? 0) : (score.at('magic',t)?.time ?? 0);
  }
  function actorEntry(entry) {
    if (!score || adventure) return entry;
    const frame=score.at('actor/'+entry.id,master);
    const magic=score.at('magic',master);
    if(magic?.clip.actors.includes(entry.id) && (!frame||magic.clip.start>=frame.clip.start))
      return {...entry,clock08Time:magic.time};
    return {...entry,clip:frame?.clip.motion ?? 'idle',clock08Time:frame?.time ?? 0,start:0};
  }
  function element(tag,parent,label) {
    const node=document.createElement(tag);
    if(label!==undefined) node.textContent=label;
    parent.append(node);
    return node;
  }
  function button(parent,label,callback) {
    const node=element('button',parent,label);node.type='button';node.onclick=callback;return node;
  }
  function sync(t) {
    master=t;
    if (!seek || !score) return;
    seek.value=String(t);
    timer.textContent=t.toFixed(1)+' / '+score.duration+' s';
  }
  function change(proposed) {
    try {
      const next=arrange(proposed);
      score=next;
      status.textContent='';
      renderRows();
      if(portable && !window.AstralAnimator.persistClock09({version:1,clips:score.clips}))
        status.textContent=tr('Aikajana on käytössä, mutta tallennustila on täynnä.','Timeline is active but could not be saved.');
      window.AstralAnimator.previewAt(Math.min(master,next.duration));
      return true;
    } catch (error) {
      status.textContent=error.message==='actor-conflict'
        ? tr('Sama hahmo on jo käytössä tällä aikavälillä.','An actor is already in use during this interval.')
        : tr('Tarkista aloitusaika.','Check the start time.');
      return false;
    }
  }
  function number(parent,value,title) {
    const input=element('input',parent);
    Object.assign(input,{type:'number',min:'0',max:'86400',step:'0.1',value:String(value)});
    input.setAttribute('aria-label',title);input.style.width='6em';return input;
  }
  function renderRows() {
    rows.replaceChildren();
    for (const clip of score.clips) {
      const row=element('div',rows);
      element('span',row,clip.name+' · '+clip.duration+' s ');
      const label=tr('Alku (s)','Start (s)');
      const input=number(element('label',row,label+' '),clip.start,clip.name+' '+label);
      input.onchange=()=>{
        if (!valid(input) || !change(score.clips.map(c=>c.id===clip.id?{...c,start:input.valueAsNumber}:c))) input.value=String(clip.start);
      };
      button(row,tr('Poista','Remove'),()=>change(score.clips.filter(c=>c.id!==clip.id)));
    }
    seek.max=String(score.duration);
    seek.disabled=play.disabled=!score.clips.length;
  }
  function valid(input) {
    if (input.value!=='' && input.checkValidity()) return true;
    status.textContent=tr('Anna aloitusaika sekunteina (0–86400).','Enter a start time in seconds (0–86400).');
    return false;
  }
  function choices() {
    if(adventure) return Object.entries(templates);
    const shows=portable?[['magic',{name:tr('Taikurin hattutemppu','Magician’s hat trick'),duration:12}]]:[];
    return shows.concat(window.AstralAnimator.scene().entries.map(e=>{
      const name=window.AstralAnimationBridge?.resolve(e.id)?.name ?? e.id;
      return ['actor/'+e.id,{name:name+' · '+e.clip,actors:[e.id],duration:12,motion:e.clip}];
    }));
  }
  function refreshPicker() {
    const selected=picker.value;
    picker.replaceChildren();
    for (const [key,template] of choices()) {
      const option=element('option',picker,template.name);option.value=key;
    }
    if ([...picker.options].some(o=>o.value===selected)) picker.value=selected;
  }
  function mount() {
    if (panel) {panel.hidden=false;panel.open=false;refreshPicker();return;}
    score=arrange(adventure?['circus','shark','ufo'].map((kind,i)=>make(kind,[0,8,80][i],templates[kind])):[]);
    const stored=portable && window.AstralAnimator.savedClock09();
    let restoreError=false;
    if(stored){
      try {
        if(stored.version!==1||!Array.isArray(stored.clips)) throw Error('version');
        const restored=arrange(stored.clips);
        for(const row of restored.clips){
          if(!/^scene-\d+$/.test(row.id)) throw Error('id');
          serial=Math.max(serial,Number(row.id.slice(6)));
        }
        score=restored;
      } catch {restoreError=true;}
    }
    panel=element('details',document.body);
    panel.id='astral-scene-clock08';
    panel.style.cssText='position:fixed;left:8px;bottom:76px;z-index:1401;background:#19232e;color:white;padding:8px;max-width:92vw;max-height:55vh;overflow:auto';
    element('summary',panel,tr('Yhteinen aikajana','Shared timeline'));
    button(panel,tr('Sulje aikajana','Close timeline'),()=>{panel.open=false;});
    rows=element('div',panel);
    const controls=element('div',panel);
    picker=element('select',controls);
    picker.setAttribute('aria-label',tr('Lisättävä kohtaus','Scene to add'));
    picker.onfocus=refreshPicker;
    panel.ontoggle=()=>{if(panel.open) refreshPicker();};
    start=number(element('label',controls,tr(' Alku (s) ',' Start (s) ')),0,tr('Uuden kohtauksen alku','New scene start'));
    button(controls,tr('Lisää kohtaus','Add scene'),()=>{
      if(!valid(start)) return;
      const item=choices().find(([key])=>key===picker.value);
      if(!item){status.textContent=tr('Lisää ensin hahmo animaattoriin.','Add an actor to the animator first.');refreshPicker();return;}
      let template=item[1];
      if(item[0]==='magic'){
        const actors=window.AstralAnimator.magicActors();
        const existing=Object.values(actors).filter(Boolean).map(e=>e.id);
        try{arrange([...score.clips,make('magic',start.valueAsNumber,{...template,actors:['magic',...existing]})]);}
        catch{status.textContent=tr('Hahmo on jo käytössä tällä aikavälillä.','An actor is in use during this interval.');return;}
        const data=window.AstralAnimator.importOpening09();
        if(!data){status.textContent=tr('Hattutemppua ei voitu tuoda. Tarkista hahmojen määrä ja kiinnityspisteet.','Could not import the hat trick. Check actor capacity and sockets.');return;}
        template={...template,...data};
      }
      change([...score.clips,make(item[0],start.valueAsNumber,template)]);
    });
    status=element('output',panel);status.setAttribute('aria-live','polite');
    if(restoreError)status.textContent=tr('Tallennettua aikajanaa ei voitu lukea.','The saved timeline could not be read.');
    if(archive){
      const saves=element('div',panel);
      async function archiveAction(restore){
        const buttons=Array.from(saves.children);
        buttons.forEach(b=>b.disabled=true);
        try{
          if(restore){
            if(!window.confirm(tr('Avataanko tallennettu taulu tämän näkymän tilalle?','Replace this view with the saved board?'))) return;
            if(await archive.restore()){location.reload();return;}
            status.textContent=tr('Tälle maastolle ei ole tallennettua taulua.','No board saved for this terrain.');
          } else {
            window.AstralAnimator.previewAt(master);
            if(!window.AstralAnimator.persistClock09({version:1,clips:score.clips})) throw Error('save');
            await archive.save();
            status.textContent=tr('Taulu ja aikajana tallennettu tähän selaimeen.','Board and timeline saved in this browser.');
          }
        }catch(error){status.textContent=error instanceof AggregateError ? tr('Palautus ja peruutus epäonnistuivat. Älä sulje näkymää tai korvaa tallennetta.','Restore and rollback failed. Do not close this view or overwrite the archive.') : tr('Tallennus tai avaaminen epäonnistui.','Saving or opening failed.');}
        finally{buttons.forEach(b=>b.disabled=false);}
      }
      button(saves,tr('Tallenna taulu','Save board'),()=>archiveAction(false));
      button(saves,tr('Avaa tallennettu taulu','Open saved board'),()=>archiveAction(true));
    }
    const transport=element('div',panel);
    play=button(transport,tr('Toista / tauko','Play / pause'),()=>window.AstralAnimator.play());
    button(transport,tr('Alkuun','Reset'),()=>window.AstralAnimator.previewAt(0));
    seek=element('input',transport);Object.assign(seek,{type:'range',min:'0',step:'0.1'});
    seek.setAttribute('aria-label',tr('Esitysaika','Show time'));
    seek.oninput=()=>window.AstralAnimator.previewAt(seek.valueAsNumber);
    timer=element('output',transport);
    refreshPicker();renderRows();sync(0);
  }
  window.AstralClock08={
    plan:()=>!adventure && score?.at('magic',master)?.clip.plan || null,
    nativeTime,actorEntry,boardEnter(){if(!adventure || panel) mount();},
    hide(){if(panel){panel.open=false;panel.hidden=true;}},
    empty:()=>!!score&&!score.clips.length
  };
  window.AstralClock07={mount,sample,sync,duration:()=>score?.duration};
}

import {verifyDiceFixture} from './test-dice01-regression.mjs';
import {diceFixture} from './test-dice01.mjs';
import {freeCameraMath} from './free-camera-math.mjs';
import {diceCheckerboard} from './test-dice01.mjs';
import {projection,VIEW_ANGLES} from './menu-core02-projection.mjs';
const dir='dist/liitutaulu/';
assert.equal(verifyDiceFixture(fs.readFileSync(dir+'xyz-skin.js','utf8')),true);
// MENU-CORE02A4: publish only the verified original asset into the generated board.
// A missing or mismatched asset must not silently ship a replacement image.
if(approvedMenuCore02AssetReady){
  const source=new URL('./menu-core02-approved.webp',import.meta.url);
  const target=dir+'menu-core02-approved.webp';
  fs.copyFileSync(source,target);
  assert.ok(fs.readFileSync(target).equals(fs.readFileSync(source)),'MENU-CORE02 exact generated asset');
  console.log('MENU-CORE02A4 exact approved WebP copied into dist/liitutaulu');
}

function patch(name,edits) {
  const path=dir+name;
  let src=fs.readFileSync(path,'utf8');
  for(const [before,after] of edits) {
    const matches=src.split(before).length-1;
    if(matches===0&&src.includes(after))continue;
    assert.equal(matches,1,name+' '+before);
    src=src.replace(before,()=>after);
  }
  if(name.endsWith('.js')) new vm.Script(src);
  fs.writeFileSync(path,src);
}
const runtime='(()=>{'+[schedule,ownership,arrange,boardArchive,installEditor].map(f=>f.toString()).join('\n')+'\ninstallEditor();})();';
new vm.Script(runtime);
patch('index.html',[['</body>','<script>'+runtime+'</script></body>']]);


 // A5: visual-only skin for the explicitly isolated MENU-CORE01 pilot.
 // Keep the original stage, board-wrap, renderer, input handlers and menu.
 function installMenuCore02Skin(){
   if(!window.AstralMenuCorePilot||new URLSearchParams(location.search).get('menuSkin')!=='1')return;
   const stage=document.getElementById('stage'),wrap=document.getElementById('board-wrap');
   if(!stage||!wrap)return;
   // The owner key was moved to the observatory. Do not expose the legacy
   // nose hit target in the unified editor, including keyboard activation.
   const legacyNose=document.getElementById('nose');if(legacyNose){legacyNose.disabled=true;legacyNose.hidden=true;legacyNose.inert=true;legacyNose.setAttribute('aria-hidden','true');}
   const image=new Image();
   image.src='./menu-core02-approved.webp';
   image.onload=()=>{
     if(image.naturalWidth!==APPROVED_IMAGE.width||image.naturalHeight!==APPROVED_IMAGE.height)return;
     // Offscreen bitmap crops only; no extra scene or rendering engine.
     function crop(top,height){
       const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=height;
       c.getContext('2d').drawImage(image,0,top,c.width,height,0,0,c.width,height);
       return 'url("'+c.toDataURL('image/webp',0.95)+'")';
     }
     const header=document.createElement('div'),frame=document.createElement('div');
     header.id='menu-core02-header';frame.id='menu-core02-frame';
     header.setAttribute('aria-hidden','true');frame.setAttribute('aria-hidden','true');
     Object.assign(header.style,{position:'absolute',pointerEvents:'none',backgroundImage:crop(0,APPROVED_IMAGE.headerHeight),backgroundSize:'100% 100%',zIndex:'0'});
     Object.assign(frame.style,{position:'absolute',pointerEvents:'none',boxSizing:'border-box',borderStyle:'solid',borderImageSource:crop(250,image.naturalHeight-250),borderImageSlice:'85 75 84 75',borderImageRepeat:'round',zIndex:'0'});
     stage.prepend(frame,header);
     const headerButtons={};
     for(const [slot,fi,en] of [['left','A','A'],['title','Liitutaulu','Chalkboard'],['right','B','B'],['structure','Rakenne','Structure'],['views','Näkymät','Views']]){
       const b=document.createElement('button');b.type='button';b.id='menu-core02-'+slot;
       b.textContent=document.documentElement.lang==='en'?en:fi;b.setAttribute('aria-controls','menu-core01-panel');
       b.setAttribute('aria-label',['title','structure','views'].includes(slot)?b.textContent:(document.documentElement.lang==='en'?'Toolbar ':'Työkalupalkki ')+b.textContent);
       let press=null,longPress=false;
       b.addEventListener('pointerdown',e=>{press={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()};longPress=false;});
       b.addEventListener('pointerup',e=>{longPress=!!(press&&press.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<12&&performance.now()-press.t>=550);press=null;});
       b.addEventListener('pointercancel',()=>{press=null;longPress=false;});
       b.addEventListener('contextmenu',e=>e.preventDefault());
       b.onclick=e=>{const configure=e.detail!==0&&longPress;longPress=false;window.AstralMenuCore01?.openHeader?.(slot,slot==='views'?false:configure);};
       Object.assign(b.style,{position:'absolute',display:'block',color:'#fff0d0',font:'600 12px system-ui',textShadow:'0 1px 5px #000',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',border:'0',padding:'2px',background:'transparent',touchAction:'manipulation',zIndex:'3'});
       headerButtons[slot]=b;stage.append(b);
     }
     const style=document.createElement('style');style.textContent=
       // The original top toolbar is explicitly reachable in the existing legacy-selector mode.
       'body[data-menu-core01-owner="canvas"] #stage.menu-core02-skin #cz-top{display:none!important}'+
       '#stage.menu-core02-skin #board-wrap{position:absolute!important;left:var(--mc02-x)!important;top:var(--mc02-y)!important;width:var(--mc02-w)!important;height:var(--mc02-h)!important;right:auto!important;bottom:auto!important;border:0!important;border-radius:0!important;box-sizing:border-box!important}'+
       '#stage.menu-core02-skin :is(#rabbit,#nose){position:absolute!important;left:var(--mc02-hx)!important;top:var(--mc02-hy)!important;width:var(--mc02-hw)!important;height:var(--mc02-hh)!important;min-width:0!important;min-height:0!important;right:auto!important;bottom:auto!important}'+
       '#stage.menu-core02-skin #back{display:none!important}'+
       'html.menu-core02-unified-entry body #stage.menu-core02-skin #astral-board-observatory-signature{display:flex!important;position:absolute;left:var(--mc02-sx)!important;top:var(--mc02-sy)!important;width:var(--mc02-sw)!important;height:var(--mc02-sh)!important;min-width:0!important;max-width:none!important;min-height:0!important;padding:0!important;transform:none!important;z-index:12!important;justify-content:center;color:#e3cda0;opacity:.65;font:italic 600 clamp(9px,calc(var(--mc02-sh) * .78),19px)/1 "Segoe Script","Brush Script MT",cursive!important;text-shadow:0 0 2px #1a2039;white-space:nowrap}'+
       'html.menu-core02-unified-entry body #stage.menu-core02-skin #astral-board-observatory-signature:focus-visible{opacity:1}'+
       '#stage:not(.menu-core02-skin) :is(#menu-core02-header,#menu-core02-frame,#menu-core02-title,#menu-core02-left,#menu-core02-right,#menu-core02-structure,#menu-core02-views){display:none!important}';
     document.head.append(style);
     const put=(el,r)=>{Object.assign(el.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})};
     let last='',layout=null;
     const keys=['x','y','w','h'],rectValues=r=>[r.left,r.top,r.width,r.height];
     const apply=()=>{
       const q=menuCore02Layout(stage.clientWidth,stage.clientHeight);
       const owner=document.body.dataset.menuCore01Owner;
       const active=!!q&&!document.body.classList.contains('astral-d16d-present')&&owner!=='legacy-selector';
       const signature=active?JSON.stringify([stage.clientWidth,stage.clientHeight]):'inactive';
       if(signature===last)return;last=signature;
       layout=active?q:null;stage.classList.toggle('menu-core02-skin',active);
       if(active){
         put(header,q.image);put(frame,q.frame);for(const slot of Object.keys(headerButtons))put(headerButtons[slot],q[slot]);
         frame.style.borderWidth=(q.canvas.left-q.frame.left)+'px';
         rectValues(q.signature).forEach((v,i)=>stage.style.setProperty('--mc02-s'+keys[i],v+'px'));
         rectValues(q.canvas).forEach((v,i)=>stage.style.setProperty('--mc02-'+keys[i],v+'px'));
         for(const id of ['rabbit','nose']){
           const el=document.getElementById(id);if(el)rectValues(q[id]).forEach((v,i)=>el.style.setProperty('--mc02-h'+keys[i],v+'px'));
         }
       }
       // Native canvas measures its existing wrapper on resize.
       window.dispatchEvent(new Event('resize'));
     };
     new ResizeObserver(apply).observe(stage);
     new MutationObserver(apply).observe(document.body,{attributes:true,attributeFilter:['class','data-menu-core01-owner']});
     window.AstralMenuCore02Skin=Object.freeze({status:()=>({active:!!layout,layout})});
     apply();
   };
   image.onerror=()=>console.error('MENU-CORE02: approved skin asset unavailable');
 }

if(approvedMenuCore02AssetReady){
 const skinRuntime='(()=>{const APPROVED_IMAGE='+JSON.stringify(APPROVED_IMAGE)+';'+menuCore02Layout.toString()+';'+installMenuCore02Skin.toString()+';const start=()=>requestAnimationFrame(installMenuCore02Skin);if(document.readyState==="complete")start();else window.addEventListener("load",start,{once:true});})();';
 new vm.Script(skinRuntime);
 patch('index.html',[['</body>','<script>'+skinRuntime+'</script></body>']]);
}

patch('animator-d05a.js',[
  ['window.AstralClock07?.duration() ||','window.AstralClock07?.duration() ?? ('],
  ['?.length?.(timeline)||12;}','?.length?.(timeline)||12);}'],
  ["if(panelMode==='explode')return;\n const valid=", "if(panelMode==='explode')return;\n return drawSceneAt(window.AstralClock08?.nativeTime(t) ?? t);\n}\nfunction drawSceneAt(t){\n const valid="],
  ['BRIDGE().animate(active,','BRIDGE().animate(window.AstralClock08 ? active.map(window.AstralClock08.actorEntry) : active,'],
  ['function togglePlay(){','function togglePlay(){\n if(window.AstralClock08?.empty())return;'],
  ['function finish(){','function finish(){\n window.AstralClock08?.hide();'],
  ["enabled=true;panelMode=rabbitLoadEnabled()?'test':'play';","enabled=true;if(!rabbitLoadEnabled())window.AstralClock08?.boardEnter();panelMode=rabbitLoadEnabled()?'test':'play';"],
  ['?.locate?.(timeline,previous),to=window.AstralSequencerD08b?.locate?.(timeline,t);','?.locate?.(timeline,window.AstralClock08?.nativeTime(previous) ?? previous),to=window.AstralSequencerD08b?.locate?.(timeline,window.AstralClock08?.nativeTime(t) ?? t);']
]);
patch('animator-d05a.js',[
  ['let timeline=null,circus=null;', 'let timeline=null,circus=null,savedClock09=null;'],
  ['sceneObjects.restore(raw.objects,raw.campfire);','savedClock09=raw.clock09 ?? null;sceneObjects.restore(raw.objects,raw.campfire);'],
  ['timeline,circus}));}catch{}','timeline,circus,...(savedClock09?{clock09:savedClock09}:{})}));return true;}catch{return false;}'],
  ['function createMagicShow(){\n if(!magicCreate())return false;', 'function makeMagicPlan09(){'],
  [" if(!plan){message(tr('Näytöksen kiinnityspisteet puuttuvat.", " return plan;\n}\nfunction createMagicShow(){\n if(!magicCreate())return false;\n const plan=makeMagicPlan09();\n if(!plan){message(tr('Näytöksen kiinnityspisteet puuttuvat."],
  ['function renderSequence(){', `function importOpening09(){
 const before=magicActors();
 if(entries.length+Object.values(before).filter(e=>!e).length>12)return null;
 if(!magicCreate())return null;
 const actors=magicActors();
 const plan=openingPlan(window.AstralSequencerD08b,makeMagicPlan09());
 if(!plan)return null;
 const ground=window.AstralTerrainD14B?.sample;
 for(const [role,entry] of Object.entries(actors)){
   if(before[role]||!ground)continue;
   const y=ground(entry.position[0],entry.position[2]);
   if(Number.isFinite(y))entry.position[1]=y;
 }
 save();
 return {actors:['magic',...Object.values(actors).map(e=>e.id)],plan};
}
function renderSequence(){`],
  ["version:'D16V',magicCreate,","version:'D16V',importOpening09,savedClock09:()=>savedClock09,persistClock09:record=>{savedClock09=record;return save();},magicCreate,"],
  ['?.frame?.(timeline,valid,t);','?.frame?.(window.AstralClock08?.plan?.() ?? timeline,valid,t);']
]);
patch('02cz-3d.js',[
  ['const {seconds,dx,raise}=travel(entry,t);','const actorTime=entry.clock08Time ?? t;\n      const {seconds,dx,raise}=travel(entry,actorTime);'],
  ['frame?.(entry,t,pivot,','frame?.(entry,actorTime,pivot,'],
  ['dragonWorld(entry,t,base,entity)):null;','dragonWorld(entry,actorTime,base,entity)):null;'],
  ['applyDragonLayers(parts,entry,t);','applyDragonLayers(parts,entry,actorTime);'],
  ['AstralJointD07f?.pose?.(parts,entry,t);','AstralJointD07f?.pose?.(parts,entry,actorTime);'],
  ['AstralAssistantMotionD16M?.pose?.(parts,entry,t);','AstralAssistantMotionD16M?.pose?.(parts,entry,actorTime);']
]);

// ACTOR05c: test the generated redraw wrapper, not just the unpatched source.
// The load panel consumes its return value to distinguish success from failure.
{
  const src=fs.readFileSync(dir+'animator-d05a.js','utf8');
  const from=src.indexOf('function redraw(){');
  const to=src.indexOf('function drawSceneAt(t){',from);
  assert.ok(from>=0&&to>from,'redraw wrapper boundaries');
  const redrawSource=src.slice(from,to);
  for(const [enabled,panelMode,hasClock,ok] of [
    [true,'test',true,true],[true,'test',false,true],
    [true,'test',true,false],[false,'test',true,true],
    [true,'explode',true,true]
  ]){
    const sentinel={ok,actors:100,reason:ok?'ok':'limits'};
    const calls=[];
    const context={enabled,panelMode,t:7,slider:null,output:null,
      timelineLength:()=>12,entries:[],placementSession:null,
      sceneObjects:{preview(){}},window:hasClock?{AstralClock08:{nativeTime:t=>t+1}}:{},
      drawSceneAt:time=>{calls.push(time);return sentinel;}};
    const result=vm.runInNewContext(redrawSource+';redraw()',context);
    if(enabled&&panelMode!=='explode'){
      assert.equal(result,sentinel,'preserve native frame result');
      assert.deepEqual(calls,[hasClock?8:7]);
    }else{
      assert.equal(result,undefined);assert.equal(calls.length,0);
    }
  }
  console.log('ACTOR05c frame-return regression PASS 5/5');
}


// ACTOR05c: use the native free camera only inside the isolated rabbit test;
// no automatic camera changes or hidden unrelated controls in ordinary scenes.
patch('animator-d05a.js',[
  [
    "function renderRabbitLoadPanel(parent){",
    "function rabbitLoadCamera(){\n return enabled&&rabbitLoadEnabled()&&window.AstralViewModesD14A?.setMode?.('free')===true;\n}\nfunction rabbitLoadPresentation(active){\n document.body.classList.toggle('astral-rabbit-load-active',!!active&&rabbitLoadEnabled());\n if(active)rabbitLoadCamera();\n}\nfunction renderRabbitLoadPanel(parent){\n const camera=button('Vapaa kamera','Free camera');\n camera.onclick=()=>{if(!rabbitLoadCamera())message(tr('Kamera ei ole valmis.','Camera is not ready.'));};\n parent.append(camera);"
  ],
  [
    "quickButtons();renderPane();redraw();\n message(tr('Valitse malli",
    "quickButtons();renderPane();redraw();rabbitLoadPresentation(true);\n message(tr('Valitse malli"
  ],
  [
    "stop();BRIDGE()?.restore();enabled=false;",
    "stop();BRIDGE()?.restore();enabled=false;rabbitLoadPresentation(false);"
  ]
]);
patch('index.html', [['</head>', "<style id=\"actor05c-test-controls\">body.astral-rabbit-load-active #astral-ufo-d17a,body.astral-rabbit-load-active #astral-ufo-camera-d17o,body.astral-rabbit-load-active #astral-d17s-circus{display:none!important}</style></head>"]]);
{
 const src=fs.readFileSync(dir+'animator-d05a.js','utf8');
 const start=src.indexOf('function rabbitLoadCamera(){');
 const end=src.indexOf('function renderRabbitLoadPanel(parent){',start);
 assert.ok(start>=0&&end>start,'rabbit camera helper boundaries');
 const helpers=src.slice(start,end);
 for(const [active,allowed,enabled,hasCamera] of [
  [true,true,true,true],[true,false,true,true],[false,true,false,true],
  [true,true,true,false],[true,true,false,true]
 ]){
  const calls=[],toggles=[];
  const context={enabled,rabbitLoadEnabled:()=>allowed,
   window:hasCamera?{AstralViewModesD14A:{setMode:m=>{calls.push(m);return true;}}}:{},
   document:{body:{classList:{toggle:(k,v)=>toggles.push([k,v])}}},active};
  vm.runInNewContext(helpers+';rabbitLoadPresentation(active)',context);
  assert.deepEqual(toggles,[['astral-rabbit-load-active',!!(active&&allowed)]]);
  assert.deepEqual(calls,active&&allowed&&enabled&&hasCamera?['free']:[]);
 }
 console.log('ACTOR05c test-camera scope PASS 5/5');
}

console.log('SCENE-CLOCK08 editor integrated');

// ACTOR05d isolated CP198-style orbit, actual board projection.
function actor05dPairPlan(focus,distance,yaw,pitch,zoom,rect,oldMid,newMid,oldSpan,newSpan){
 if(![distance,yaw,pitch,zoom,rect.height,rect.width,rect.left,rect.top,oldSpan,newSpan,...focus,...oldMid,...newMid].every(Number.isFinite)||rect.height<=0||zoom<=0||oldSpan<12||newSpan<12)return null;
 const next=Math.max(.12,Math.min(250,distance*oldSpan/newSpan));
 const a=2*distance/(3.2*zoom*rect.height),b=2*next/(3.2*zoom*rect.height);
 const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
 const x=(oldMid[0]-cx)*a-(newMid[0]-cx)*b,y=(newMid[1]-cy)*b-(oldMid[1]-cy)*a;
 const right=[Math.cos(yaw),0,Math.sin(yaw)],up=[Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)];
 return {focus:focus.map((v,i)=>v+right[i]*x+up[i]*y),distance:next};
}

{
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
 const rect={left:10,top:25,width:390,height:700};
 let cases=0;
 for(const [yaw,pitch] of [[0,0],[.8,.4],[-1.2,-.8]])for(const [oldMid,newMid,oldSpan,newSpan] of [
 [[100,180],[150,260],80,80],[[100,180],[100,180],80,140],[[100,180],[180,330],80,140],[[260,350],[180,330],140,80]
 ]){
  const focus=[2,3,-4],d=5,zoom=1.1, p=actor05dPairPlan(focus,d,yaw,pitch,zoom,rect,oldMid,newMid,oldSpan,newSpan);
  const right=[Math.cos(yaw),0,Math.sin(yaw)],up=[Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)];
  const point=focus.map((v,i)=>v+right[i]*(oldMid[0]-rect.left-rect.width/2)*2*d/(3.2*zoom*rect.height)-up[i]*(oldMid[1]-rect.top-rect.height/2)*2*d/(3.2*zoom*rect.height));
  const delta=point.map((v,i)=>v-p.focus[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  near(rect.left+rect.width/2+dot(delta,right)*3.2*zoom*rect.height/(2*p.distance),newMid[0]);
  near(rect.top+rect.height/2-dot(delta,up)*3.2*zoom*rect.height/(2*p.distance),newMid[1]);
  near(p.distance,d*oldSpan/newSpan);cases++;
 }
 assert.equal(actor05dPairPlan([0,0,0],5,0,0,1,rect,[0,0],[1,1],1,100),null);
 console.log('ACTOR05d anchored orbit math PASS '+(cases+1)+' cases');
}

patch('02cz-3d.js', [['function r7CameraActive(){',actor05dPairPlan.toString()+'\n'+"\n const actor05dTouches=new Map();\n function actor05dActive(){return active&&cameraNavEnabled&&cameraTravelActive&&document.body.classList.contains('astral-rabbit-load-active')&&window.AstralPreviewStorageUI03b?.isolated===true&&new URLSearchParams(location.search).get('rabbitLoad')==='1'&&window.AstralViewModesD14A?.mode?.()==='free';}\n function actor05dApply(){cameraStopTween();cameraEyePosition=cameraLib().eye(cameraFocus,yaw,pitch,cameraDistance);schedule();}\n function actor05dOrbit(dx,dy){yaw-=dx*.008;pitch=Math.max(-1.48,Math.min(1.48,pitch+dy*.008));actor05dApply();}\n function actor05dPair(before,after){\n   const mid=p=>[(p[0].x+p[1].x)/2,(p[0].y+p[1].y)/2],span=p=>Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);\n   const p=actor05dPairPlan(cameraFocus,cameraDistance,yaw,pitch,zoom,canvas.getBoundingClientRect(),mid(before),mid(after),span(before),span(after));\n   if(!p)return false;cameraFocus=p.focus;cameraDistance=p.distance;actor05dApply();return true;\n }\n function actor05dClear(){const ids=[...actor05dTouches.keys()];actor05dTouches.clear();for(const id of ids){try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}catch(_){}}}\n function actor05dTarget(e){return e.target===canvas||e.target?.id==='k04w-canvas';}\n function actor05dConsume(e){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();}\n window.addEventListener('pointerdown',e=>{\n   if(!actor05dActive()||!actor05dTarget(e)||e.button>0)return;\n   actor05dConsume(e);cameraStopTween();actor05dTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});\n   try{canvas.setPointerCapture(e.pointerId)}catch(_){}\n },{capture:true,passive:false});\n window.addEventListener('pointermove',e=>{\n   if(!actor05dTouches.has(e.pointerId))return;\n   if(!actor05dActive()){actor05dClear();return;}\n   actor05dConsume(e);const before=[...actor05dTouches.values()],old=actor05dTouches.get(e.pointerId);\n   actor05dTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});const after=[...actor05dTouches.values()];\n   if(after.length===1)actor05dOrbit(e.clientX-old.x,e.clientY-old.y);\n   else if(after.length===2)actor05dPair(before,after);\n },{capture:true,passive:false});\n function actor05dEnd(e){if(!actor05dTouches.has(e.pointerId))return;actor05dConsume(e);actor05dTouches.delete(e.pointerId);}\n for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,actor05dEnd,{capture:true,passive:false});\n window.addEventListener('blur',actor05dClear);window.addEventListener('pagehide',actor05dClear);\n document.addEventListener('visibilitychange',()=>{if(document.hidden)actor05dClear();});\n window.addEventListener('wheel',e=>{\n   if(!actor05dActive()||!actor05dTarget(e))return;actor05dConsume(e);\n   const r=canvas.getBoundingClientRect(),mid=[e.clientX,e.clientY];\n   const p=actor05dPairPlan(cameraFocus,cameraDistance,yaw,pitch,zoom,r,mid,mid,100,100*Math.exp(Math.max(-.5,Math.min(.5,-e.deltaY*.001))));\n   if(p){cameraFocus=p.focus;cameraDistance=p.distance;actor05dApply();}\n },{capture:true,passive:false});\n window.AstralRabbitOrbit05d=Object.freeze({\n   activate(){if(!actor05dActive())return false;actor05dClear();actor05dApply();return true;},\n   clear:actor05dClear,\n   status:()=>({focus:cameraFocus.slice(),eye:cameraEye(),distance:cameraDistance,yaw,pitch,pointers:actor05dTouches.size,active:actor05dActive()}),\n   focus(p){if(!actor05dActive()||!cameraLib()?.valid(p))return false;actor05dClear();cameraFocus=p.slice();actor05dApply();return true;},\n   fit(){if(!actor05dActive())return false;const r=canvas.getBoundingClientRect();if(r.height<1||r.width<1)return false;\n     const pts=strokes.flatMap(s=>Array.isArray(s.points)?s.points:[]).filter(p=>cameraLib().valid(p));if(!pts.length)return false;\n     const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const p of pts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);}\n     cameraFocus=lo.map((v,i)=>(v+hi[i])/2);yaw=-.32;pitch=.3;zoom=1;\n     const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),aspect=r.width/r.height;\n     let required=.3;for(const p of pts){const [x,y,z]=p.map((v,i)=>v-cameraFocus[i]),rx=cy*x+sy*z,rz=-sy*x+cy*z,ry=cp*y-sp*rz,depth=sp*y+cp*rz;required=Math.max(required,depth+Math.max(3.2*Math.abs(rx)/(.75*aspect),3.2*Math.abs(ry)/.70));}\n     cameraDistance=Math.max(.3,Math.min(250,required*1.1));actor05dClear();actor05dApply();return true;\n   }\n });\n"+'\nfunction r7CameraActive(){']]);
patch('animator-d05a.js', [["parent.append(camera);\n appendHeading(parent,'Pupujen kuormitustesti'", "parent.append(camera);\n"+"\n const fit=button('Keskitä koko esitys','Fit whole show');\n fit.onclick=()=>{if(!window.AstralRabbitOrbit05d?.fit())message(tr('Lisää ensin pupuja.','Add rabbits first.'));};parent.append(fit);\n const xyz=wrap('details'),head=wrap('summary');head.textContent=tr('Kohdista XYZ','Set XYZ focus');xyz.append(head);\n const fields=Array.from('XYZ',axis=>{const label=wrap('label'),input=wrap('input');label.textContent=axis+' ';input.type='number';input.step='any';input.style.width='5.5em';input.setAttribute('aria-label',axis);label.append(input);xyz.append(label);return input;});\n const apply=button('Kohdista','Set focus');apply.onclick=()=>{const p=fields.map(f=>f.valueAsNumber);if(!window.AstralRabbitOrbit05d?.focus(p))message(tr('Tarkista XYZ-arvot.','Check XYZ values.'));};xyz.append(apply);\n xyz.addEventListener('toggle',()=>{if(xyz.open){const p=window.AstralRabbitOrbit05d?.status().focus;if(p)fields.forEach((f,i)=>f.value=String(+p[i].toFixed(5)));}});parent.append(xyz);\n"+"\n appendHeading(parent,'Pupujen kuormitustesti'"], ["if(active)rabbitLoadCamera();", "if(active){rabbitLoadCamera();window.AstralRabbitOrbit05d?.activate();}else window.AstralRabbitOrbit05d?.clear();"]]);

// ACTOR05e: ground contact in isolated rabbit test, preserve special routes and constraints.
function actor05eGroundFrame(parts,pivot,pose,entry,seconds,dx,orbitCenter,positionPoint,sample,hop){
 if(!Array.isArray(parts)||!parts.length||typeof sample!=='function')return null;
 const orbit=entry.clip==='orbit',a=seconds*Math.PI/3,c=Math.cos(a),s=Math.sin(a);
 const anchor=positionPoint(pivot,pivot,pose);
 const frames=parts.map(part=>part.points.map(q=>{
  const p=positionPoint(q,pivot,pose);
  if(!orbit)return [p[0]+dx,p[1],p[2]];
  const x=p[0]-anchor[0],z=p[2]-anchor[2];
  return [orbitCenter[0]+.46*c+x*c+z*s,p[1]-anchor[1],orbitCenter[2]+.46*s-x*s+z*c];
 }));
 let lift=-Infinity;
 for(const points of frames)for(const p of points){const ground=sample(p[0],p[2]);if(!Number.isFinite(ground))return null;lift=Math.max(lift,ground-p[1]);}
 if(!Number.isFinite(lift))return null;
 const height=['orbit','hop','jump'].includes(entry.clip)?Math.max(0,hop(seconds,entry.motion?.period)?.height||0):0;
 return frames.map(points=>points.map(p=>[p[0],p[1]+lift+height,p[2]]));
}

{
 let n=0;const pos=(p,c,pose)=>p.map((v,i)=>v+pose.position[i]),hop=t=>({height:t===0?0:.135});
 for(const clip of ['idle','walk','run','hop','jump','orbit'])for(const slope of [0,.24,-.31])for(const t of [0,2.7]){
  const pivot=[2,-.8,1],parts=[{points:[[1.9,-1,1],[2.1,-.9,1.1],[2,0,1]]}],prior=JSON.stringify(parts),sample=(x,z)=>.4+slope*x+.12*z;
  const p=actor05eGroundFrame(parts,pivot,{position:[.2,0,.1]}, {clip},t,.1,[0,-.5,0],pos,sample,hop);
  assert.ok(p);const gap=Math.min(...p.flat().map(q=>q[1]-sample(q[0],q[2])));
  assert.ok(Math.abs(gap-(['hop','jump','orbit'].includes(clip)&&t!==0?.135:0))<1e-8);
  assert.equal(JSON.stringify(parts),prior);if(clip==='orbit')assert.ok(p.flat().every(q=>Math.hypot(q[0],q[2])<1));n++;
 }
 assert.equal(actor05eGroundFrame([{points:[[0,0,0]]}],[0,0,0],{position:[0,0,0]},{clip:'hop'},0,0,[0,0,0],pos,()=>null,hop),null);
 console.log('ACTOR05e terrain contact PASS '+(n+1)+' cases');
}

patch('02cz-3d.js', [['  function animate(entries,t,campDraft,globalTime=t){',actor05eGroundFrame.toString()+'\n  function animate(entries,t,campDraft,globalTime=t){'], ['      for(const p of parts){\n        const idx=p._astralIndex;',"      const groundFrame=window.AstralPreviewStorageUI03b?.isolated===true&&window.AstralRabbitTerrainMode&&entry.assetTag==='rabbit'&&!entry.attachment&&!entry.physics&&!entry.followRoute&&!dragonTransform&&!routeTransform&&['idle','walk','run','hop','jump','orbit'].includes(entry.clip)\n        ?actor05eGroundFrame(parts,pivot,pose,entry,seconds,dx,orbitCenter,positionPoint,window.AstralTerrainD14B?.sample,window.AstralCharacterMotionD07c?.hop||(()=>({height:0}))):null;\n      for(const [partIndex,p] of parts.entries()){"+'\n        const idx=p._astralIndex;'], ['strokes[idx].points=p.points.map(q=>\n          dragonTransform?', 'strokes[idx].points=groundFrame?.[partIndex]??p.points.map(q=>\n          dragonTransform?']]);

// ACTOR05e: single capability filter for both motion menus and selection.
function actor05eRabbit(entry,name=''){return entry?.assetTag==='rabbit'||/^(?:testipupu|test rabbit|pupu|jänö|rabbit)(?:\s|$)/i.test(name);}
function actor05eClipAllowed(entry,id,name=''){
 if(!actor05eRabbit(entry,name))return true;
 if(entry?.attachment||entry?.physics)return id==='idle';
 return ['idle','walk','run','hop','jump','orbit'].includes(id);
}

{
 const ids=['idle','walk','run','hop','jump','orbit','cityflight','fly','bow','wave','grasp','point','talk','dooropen','juggle'];
 const allowed=ids.filter(id=>actor05eClipAllowed({assetTag:'rabbit'},id));
 assert.deepEqual(allowed,ids.slice(0,6));
 assert.deepEqual(ids.filter(id=>actor05eClipAllowed({assetTag:'rabbit',attachment:{mode:'inside'}},id)),['idle']);
 assert.deepEqual(ids.filter(id=>actor05eClipAllowed({assetTag:'rabbit',physics:{body:'dynamic'}},id)),['idle']);
 assert.equal(actor05eClipAllowed({},'fly','Testipupu 1'),false);
 assert.equal(actor05eClipAllowed({},'wave','Test rabbit 2'),false);
 assert.equal(actor05eClipAllowed({assetTag:'dragon'},'fly','Dragon'),true);
 console.log('ACTOR05e clip capability PASS 6 cases');
}

patch('animator-d05a.js',[["function clip(id){","function actor05eRabbit(entry,name=''){return entry?.assetTag==='rabbit'||/^(?:testipupu|test rabbit|pupu|jänö|rabbit)(?:\\s|$)/i.test(name);}\nfunction actor05eClipAllowed(entry,id,name=''){\n if(!actor05eRabbit(entry,name))return true;\n if(entry?.attachment||entry?.physics)return id==='idle';\n return ['idle','walk','run','hop','jump','orbit'].includes(id);\n}\nfunction actor05ePresets(entry){const name=BRIDGE()?.resolve(entry?.id)?.name||'';return presets().filter(p=>actor05eClipAllowed(entry,p.id,name)&&(!entry||!window.AstralTentD08c1||window.AstralTentD08c1.canClip(entry,p.id,name)));}\n\nfunction clip(id){"],[" if(window.AstralTentD08c1&&!window.AstralTentD08c1.canClip(e,id,BRIDGE()?.resolve(e.id)?.name)){"," if(!actor05eClipAllowed(e,id,BRIDGE()?.resolve(e.id)?.name)){message(tr('Liike ei sovi hahmolle tai sen nykyiseen tilaan.','Motion unavailable for this actor or state.'));return;}\n if(window.AstralTentD08c1&&!window.AstralTentD08c1.canClip(e,id,BRIDGE()?.resolve(e.id)?.name)){"],["for(const p of presets()){\n   const b=button(p.fi,p.en);","for(const p of actor05ePresets(actor)){\n   const b=button(p.fi,p.en);"],["for(const p of presets()){const o=new Option(tr(p.fi,p.en),p.id);choice.append(o)}","for(const p of actor05ePresets(e)){const o=new Option(tr(p.fi,p.en),p.id);choice.append(o)}"],["choice.value=e.clip;choice.onchange=()=>{selected=e.id;clip(choice.value)};","choice.value=e.clip;if(!choice.value)choice.selectedIndex=-1;choice.onchange=()=>{if(focusActor(e.id))clip(choice.value)};"],["toolsPane.append(fireNote);","if(!actor05eRabbit(actor,BRIDGE()?.resolve(actor?.id)?.name))toolsPane.append(fireNote);"]]);

// ACTOR05e: locally persisted, opt-in camera preferences; defaults equal ACTOR05d.
function actor05eCleanCamera(raw={}){
 raw=raw&&typeof raw==='object'?raw:{};
 const limit=(v,d,min,max)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
 return {horizontal:limit(raw.horizontal,100,25,250),vertical:limit(raw.vertical,100,25,250),pan:limit(raw.pan,100,25,250),zoom:limit(raw.zoom,100,25,250),
 invertX:raw.invertX===true,invertY:raw.invertY===true,min:limit(raw.min,.12,.12,5),max:limit(raw.max,250,5,250)};
}
function actor05eCameraPair(focus,distance,yaw,pitch,zoom,rect,oldMid,newMid,oldSpan,newSpan,prefs){
 const p=actor05eCleanCamera(prefs);
 if(![oldSpan,newSpan].every(Number.isFinite)||oldSpan<12||newSpan<12)return null;
 if(p.pan===100&&p.zoom===100&&p.min===.12&&p.max===250)return actor05dPairPlan(focus,distance,yaw,pitch,zoom,rect,oldMid,newMid,oldSpan,newSpan);
 const mid=oldMid.map((v,i)=>v+(newMid[i]-v)*p.pan/100);
 const d=Math.max(p.min,Math.min(p.max,distance*Math.pow(oldSpan/newSpan,p.zoom/100)));
 const ratio=distance/d,span=Math.max(12,12/ratio);
 return actor05dPairPlan(focus,distance,yaw,pitch,zoom,rect,oldMid,mid,span,span*ratio);
}

{
 const rect={left:0,top:0,width:390,height:700},args=[[1,2,3],4,.3,.2,1,rect,[70,100],[150,260],70,140];
 assert.deepEqual(actor05eCameraPair(...args,{}),actor05dPairPlan(...args));
 const p=actor05eCameraPair(...args,{zoom:200});assert.ok(Math.abs(p.distance-1)<1e-8);
 assert.equal(actor05eCameraPair(...args,{min:3}).distance,3);
 assert.deepEqual(actor05eCleanCamera(null),actor05eCleanCamera({}));
 assert.equal(actor05eCleanCamera({horizontal:999,vertical:-5,invertX:true}).horizontal,250);
 assert.equal(actor05eCleanCamera({horizontal:999,vertical:-5,invertX:true}).vertical,25);
 assert.equal(actor05eCleanCamera({horizontal:999,vertical:-5,invertX:true}).invertX,true);
 assert.equal(actor05eCameraPair(...args.slice(0,8),1,140,{}),null);
 console.log('ACTOR05e camera preferences PASS 8 cases');
}

patch('02cz-3d.js',[["const actor05dTouches=new Map();","function actor05eCleanCamera(raw={}){\n raw=raw&&typeof raw==='object'?raw:{};\n const limit=(v,d,min,max)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;\n return {horizontal:limit(raw.horizontal,100,25,250),vertical:limit(raw.vertical,100,25,250),pan:limit(raw.pan,100,25,250),zoom:limit(raw.zoom,100,25,250),\n invertX:raw.invertX===true,invertY:raw.invertY===true,min:limit(raw.min,.12,.12,5),max:limit(raw.max,250,5,250)};\n}\nfunction actor05eCameraPair(focus,distance,yaw,pitch,zoom,rect,oldMid,newMid,oldSpan,newSpan,prefs){\n const p=actor05eCleanCamera(prefs);\n if(![oldSpan,newSpan].every(Number.isFinite)||oldSpan<12||newSpan<12)return null;\n if(p.pan===100&&p.zoom===100&&p.min===.12&&p.max===250)return actor05dPairPlan(focus,distance,yaw,pitch,zoom,rect,oldMid,newMid,oldSpan,newSpan);\n const mid=oldMid.map((v,i)=>v+(newMid[i]-v)*p.pan/100);\n const d=Math.max(p.min,Math.min(p.max,distance*Math.pow(oldSpan/newSpan,p.zoom/100)));\n const ratio=distance/d,span=Math.max(12,12/ratio);\n return actor05dPairPlan(focus,distance,yaw,pitch,zoom,rect,oldMid,mid,span,span*ratio);\n}\n\n const actor05eSettingsKey='astral.actor05e.camera.v1';let actor05ePrefs=null;\n function actor05eGetPrefs(){if(!actor05ePrefs){try{actor05ePrefs=actor05eCleanCamera(JSON.parse(localStorage.getItem(actor05eSettingsKey)||'null'));}catch(_){actor05ePrefs=actor05eCleanCamera();}}return actor05ePrefs;}\n function actor05eSetPrefs(raw){if(!actor05dActive())return false;actor05ePrefs=actor05eCleanCamera(raw);try{localStorage.setItem(actor05eSettingsKey,JSON.stringify(actor05ePrefs));}catch(_){}\n const p=actor05ePrefs;const d=Math.max(p.min,Math.min(p.max,cameraDistance));if(d!==cameraDistance){cameraDistance=d;actor05dApply();}return true;}\n\n const actor05dTouches=new Map();"],["yaw-=dx*.008;pitch=Math.max(-1.48,Math.min(1.48,pitch+dy*.008));actor05dApply();","const p=actor05eGetPrefs();yaw-=dx*.008*p.horizontal/100*(p.invertX?-1:1);pitch=Math.max(-1.48,Math.min(1.48,pitch+dy*.008*p.vertical/100*(p.invertY?-1:1)));actor05dApply();"],["actor05dPairPlan(cameraFocus,cameraDistance,yaw,pitch,zoom,canvas.getBoundingClientRect(),mid(before),mid(after),span(before),span(after))","actor05eCameraPair(cameraFocus,cameraDistance,yaw,pitch,zoom,canvas.getBoundingClientRect(),mid(before),mid(after),span(before),span(after),actor05eGetPrefs())"],["actor05dPairPlan(cameraFocus,cameraDistance,yaw,pitch,zoom,r,mid,mid,100,100*Math.exp(Math.max(-.5,Math.min(.5,-e.deltaY*.001))))","actor05eCameraPair(cameraFocus,cameraDistance,yaw,pitch,zoom,r,mid,mid,100,100*Math.exp(Math.max(-.5,Math.min(.5,-e.deltaY*.001))),actor05eGetPrefs())"],["window.AstralRabbitOrbit05d=Object.freeze({","window.AstralRabbitOrbit05d=Object.freeze({\n   settings:()=>({...actor05eGetPrefs()}),setSettings:actor05eSetPrefs,"]]);
patch('animator-d05a.js',[["function renderRabbitLoadPanel(parent){","\nfunction actor05eCameraPanel(parent){\n if(!rabbitLoadEnabled())return;\n const api=window.AstralRabbitOrbit05d;if(!api?.settings)return;\n const d=wrap('details'),head=wrap('summary');head.textContent=tr('Kamera-asetukset','Camera settings');d.append(head);\n let prefs=api.settings();const controls={};\n for(const [key,fi,en,min,max,step] of [['horizontal','Vaakakierto','Horizontal orbit',25,250,5],['vertical','Pystykierto','Vertical orbit',25,250,5],['pan','Sivuttaissiirto','Pan',25,250,5],['zoom','Zoomaus','Zoom',25,250,5],['min','Minimietäisyys','Minimum distance',.12,5,.01],['max','Maksimietäisyys','Maximum distance',5,250,1]]){\n  const label=wrap('label'),input=wrap('input'),out=wrap('output');\n  label.style.display='block';label.textContent=tr(fi,en)+' ';input.type='range';input.min=String(min);input.max=String(max);input.step=String(step);input.style.width='48%';input.setAttribute('aria-label',tr(fi,en));\n  controls[key]={input,out};input.oninput=()=>{prefs={...prefs,[key]:input.valueAsNumber};out.textContent=input.value+(max===250&&min===25?' %':'');api.setSettings(prefs);};label.append(input,out);d.append(label);\n }\n for(const [key,fi,en] of [['invertX','Käänteinen vaakasuunta','Invert horizontal'],['invertY','Käänteinen pystysuunta','Invert vertical']]){\n  const label=wrap('label'),input=wrap('input');label.style.display='block';input.type='checkbox';controls[key]={input};input.onchange=()=>{prefs={...prefs,[key]:input.checked};api.setSettings(prefs);};label.append(input,document.createTextNode(tr(fi,en)));d.append(label);\n }\n const status=wrap('output');status.style.display='block';const refresh=button('Näytä XYZ / etäisyys','Show XYZ / distance');const show=()=>{const s=api.status();status.textContent='XYZ '+s.focus.map(v=>v.toFixed(2)).join(' / ')+' · '+tr('Etäisyys ','Distance ')+s.distance.toFixed(2);};refresh.onclick=show;\n const sync=()=>{prefs=api.settings();for(const [key,{input,out}] of Object.entries(controls)){if(input.type==='checkbox')input.checked=prefs[key];else{input.value=String(prefs[key]);out.textContent=input.value+(['horizontal','vertical','pan','zoom'].includes(key)?' %':'');}}show();};\n const reset=button('Palauta oletukset','Restore defaults');reset.onclick=()=>{api.setSettings({});sync();};d.addEventListener('toggle',()=>{if(d.open)sync();});d.append(refresh,status,reset);sync();parent.append(d);\n}\n\nfunction renderRabbitLoadPanel(parent){\n actor05eCameraPanel(parent);"],["appendHeading(toolsPane,'Kohtauksen animaatioraidat','Scene animation tracks');","appendHeading(toolsPane,'Kohtauksen animaatioraidat','Scene animation tracks');\n  actor05eCameraPanel(toolsPane);"]]);

// ACTOR05f: keep batch controls visible outside transient panels.
async function actor05fAdd(count,onProgress=()=>{}){
 if(!enabled||!rabbitLoadEnabled()||rabbitLoadBusy||['explode','place','route','motion'].includes(panelMode))return null;
 const wasPlaying=playing,at=t,mode=panelMode,priorDisabled=playButton?.disabled;
 if(wasPlaying)stop();
 if(playButton)playButton.disabled=true;
 try{return await addRabbitLoadBatch(count,onProgress);}
 finally{
  if(playButton)playButton.disabled=!!priorDisabled;
  if(wasPlaying&&enabled&&!playing&&t===at&&panelMode===mode&&!document.hidden)togglePlay();
 }
}

{
 let cases=0;
 for(const [initial,enabled,mode,hidden,changeMode] of [[true,true,'closed',false,false],[false,true,'tracks',false,false],[true,true,'tracks',true,false],[true,true,'closed',false,true],[true,false,'closed',false,false],[true,true,'route',false,false]]){
  const state={playing:initial,enabled,panelMode:mode,t:2.6,stops:0,resumes:0,batches:0};const playButton={disabled:false},document={hidden};
  const source=actor05fAdd.toString();
  const run=vm.runInNewContext(source+';actor05fAdd(10)',{get playing(){return state.playing},get enabled(){return state.enabled},get panelMode(){return state.panelMode},get t(){return state.t},rabbitLoadEnabled:()=>true,rabbitLoadBusy:false,playButton,document,stop:()=>{state.stops++;state.playing=false;},togglePlay:()=>{state.resumes++;state.playing=true;},addRabbitLoadBatch:async()=>{state.batches++;assert.equal(state.playing,false);assert.equal(playButton.disabled,true);if(changeMode)state.panelMode='examples';return {added:10};}});
  const r=await run;const accepted=enabled&&mode!=='route';assert.equal(state.batches,accepted?1:0);assert.equal(state.stops,accepted&&initial?1:0);assert.equal(state.resumes,accepted&&initial&&!hidden&&!changeMode?1:0);assert.equal(state.t,2.6);assert.equal(playButton.disabled,false);assert.equal(r?.added,accepted?10:undefined);cases++;
 }
 console.log('ACTOR05f persistent batch lifecycle PASS '+cases+' cases');
}

patch('animator-d05a.js',[["function renderRabbitLoadPanel(parent){","async function actor05fAdd(count,onProgress=()=>{}){\n if(!enabled||!rabbitLoadEnabled()||rabbitLoadBusy||['explode','place','route','motion'].includes(panelMode))return null;\n const wasPlaying=playing,at=t,mode=panelMode,priorDisabled=playButton?.disabled;\n if(wasPlaying)stop();\n if(playButton)playButton.disabled=true;\n try{return await addRabbitLoadBatch(count,onProgress);}\n finally{\n  if(playButton)playButton.disabled=!!priorDisabled;\n  if(wasPlaying&&enabled&&!playing&&t===at&&panelMode===mode&&!document.hidden)togglePlay();\n }\n}\n\nlet actor05fControls=null;\nfunction actor05fRenderRabbitControls(){\n if(!dock||!toolsPane)return;\n if(!enabled||!rabbitLoadEnabled()){if(actor05fControls)actor05fControls.hidden=true;return;}\n if(!actor05fControls){\n  const row=wrap('div','anim-test-actions');row.id='astral-rabbit-persistent-add';\n  row.style.cssText='position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:4px;padding:4px 0;background:#0b1d30;flex-wrap:wrap';\n  const output=wrap('output');output.id='astral-rabbit-load-result';output.setAttribute('aria-live','polite');output.style.cssText='font-size:11px;min-width:45px';\n  for(const n of [1,10,25]){\n   const b=button('+'+n,'+'+n);b.setAttribute('aria-label',tr('Lisää '+n+' pupua','Add '+n+' rabbits'));b.dataset.rabbitBatch=String(n);\n   b.onclick=async()=>{\n    if(rabbitLoadBusy)return;\n    for(const child of row.querySelectorAll('button[data-rabbit-batch]'))child.disabled=true;\n    try{\n     const r=await actor05fAdd(n,(added,total)=>{output.textContent=total+'/'+actorCapacity()+' · +'+added+'/'+n;});\n     const messages={busy:tr('Pysäytä toisto.','Pause playback.'),capacity:tr('Raja saavutettu.','Capacity reached.'),geometry:tr('Geometrian lisäys epäonnistui.','Could not insert geometry.'),terrain:tr('Vapaata maastopintaa ei löytynyt.','No free terrain surface found.'),frame:tr('Animaatiokuva epäonnistui.','Animation frame failed.')};\n     rabbitLoadStatus=r?r.total+'/'+actorCapacity()+' · +'+r.added+' · '+(messages[r.reason]||tr('Animoitu ','Animated ')+r.animated):tr('Sulje muokkaustyökalu ensin.','Close editing tool first.');\n    }catch(error){rabbitLoadStatus=String(error.message||error);}\n    renderPane();\n   };\n   row.append(b);\n  }\n  const settings=button('Pupuasetukset','Rabbit settings');settings.style.flex='0 0 auto';settings.onclick=()=>pane('test');row.append(settings,output);\n  actor05fControls=row;dock.insertBefore(row,toolsPane);\n }\n actor05fControls.hidden=false;actor05fControls.style.display='flex';\n const blocked=rabbitLoadBusy||entries.length>=actorCapacity()||['explode','place','route','motion'].includes(panelMode);\n for(const child of actor05fControls.querySelectorAll('button[data-rabbit-batch]'))child.disabled=blocked;\n actor05fControls.querySelector('output').textContent=rabbitLoadStatus||entries.length+'/'+actorCapacity();\n}\n\nfunction renderRabbitLoadPanel(parent){"],[" const controls=wrap('div','anim-test-actions'),result=wrap('output');\n result.id='astral-rabbit-load-result';result.setAttribute('aria-live','polite');\n result.textContent=rabbitLoadStatus||entries.length+'/'+actorCapacity();\n for(const n of [1,10,25]){\n  const b=button('+'+n+(n===1?' pupu':' pupua'),'+'+n+(n===1?' rabbit':' rabbits'));\n  b.disabled=rabbitLoadBusy||entries.length>=actorCapacity();\n  b.onclick=async()=>{\n   if(rabbitLoadBusy)return;\n   terrainSelect.disabled=true;\n   for(const item of controls.children)item.disabled=true;\n   try{\n    const r=await addRabbitLoadBatch(n,(added,total)=>{result.textContent=total+'/'+actorCapacity()+' · +'+added+'/'+n;});\n    const messages={busy:tr('Pysäytä toisto.','Pause playback.'),capacity:tr('Raja saavutettu.','Capacity reached.'),\n     geometry:tr('Geometrian lisäys epäonnistui.','Could not insert geometry.'),terrain:tr('Vapaata maastopintaa ei löytynyt.','No free terrain surface found.'),\n     frame:tr('Animaatiokuva epäonnistui.','Animation frame failed.')};\n    rabbitLoadStatus=r.total+'/'+actorCapacity()+' · +'+r.added+' · '+(messages[r.reason]||tr('Animoitu ','Animated ')+r.animated+' · '+Math.round(r.elapsedMs)+' ms');\n   }catch(error){rabbitLoadStatus=String(error.message||error);}\n   if(panelMode==='test')renderPane();\n  };\n  controls.append(b);\n }\n parent.append(controls,result);"," // Batch controls remain in the persistent dock row, independently of this panel."],[" if(!toolsPane)return;\n toolsPane.hidden=panelMode==='closed';"," if(!toolsPane)return;\n actor05fRenderRabbitControls();\n toolsPane.hidden=panelMode==='closed';"]]);


// ACTOR-UI-CAMERA01: camera is the default, editing is opt-in.
function actorUiDrawPermission(armed,mode,nav,locked){return armed===true&&mode==='draw'&&!nav&&!locked;}
function actorUiExplicitOwner(state){return !!(state.draw||state.anchor||state.route||state.place||state.group||state.joint||state.record||state.pick);}
{
 let cases=0;
 for(const a of [false,true])for(const m of ['draw','turn'])for(const n of [false,true])for(const l of [false,true]){assert.equal(actorUiDrawPermission(a,m,n,l),a&&m==='draw'&&!n&&!l);cases++;}
 for(const key of ['draw','anchor','route','place','group','joint','record','pick']){assert.equal(actorUiExplicitOwner({[key]:true}),true);cases++;}assert.equal(actorUiExplicitOwner({}),false);cases++;
 console.log('ACTOR-UI-CAMERA01 policy PASS '+cases+' cases');
}
patch('02cz-3d.js',[[" function cam01PresentationLocked(){return document.body.classList.contains('astral-d16d-present');}"," function actorUiDrawPermission(armed,mode,nav,locked){return armed===true&&mode==='draw'&&!nav&&!locked;}\n function actorUiExplicitOwner(state){return !!(state.draw||state.anchor||state.route||state.place||state.group||state.joint||state.record||state.pick);}\n\n let actorUiDrawArmed=false;\n function actorUiDrawAllowed(){return actorUiDrawPermission(actorUiDrawArmed,drawMode,cameraNavEnabled,cam01PresentationLocked());}\n function actorUiCameraIdle(){\n  actorUiDrawArmed=false;drawing=null;cam01ErasePending=null;resumeAnchor=null;\n  drawMode='turn';eraseMode=false;rotateChanged=false;\n  turn.textContent=en?'Draw':'Piirrä';turn.setAttribute('aria-pressed','true');\n  if(b13cTarget&&b13cAnchors[b13cTarget]&&!b13cAnchors[b13cTarget].missing)b13cAnchors[b13cTarget].locked=true;\n  b13cTarget=null;b13Selecting=false;b13Candidate=null;magnetOn=false;\n  b13ContinueActive=false;b13Armed=false;b13cPickPointerId=null;\n  if(abRouteMode){abRouteMode=false;abContacts.clear();abPair=null;abClear();}\n  window.AstralRoutesD07a?.setMode?.('camera');\n  if(n3Mode!=='off')n3Set('off');\n  window.AstralGestureD07e?.cancel?.();window.AstralJointD07f?.cancel?.();\n  window.AstralToolMode?.setMode?.('select');\n  b5Sync3DEraserButton();b13SyncUI();b13cSyncUI();\n }\n function actorUiEnterDraw(){\n  if(cam01PresentationLocked())return false;\n  if(cameraNavEnabled)cameraEnable(false);\n  actorUiDrawArmed=true;drawMode='draw';rotateChanged=false;\n  turn.textContent=en?'Rotate':'Käännä';turn.setAttribute('aria-pressed','false');\n  window.AstralToolMode?.setMode?.('draw');return true;\n }\n function actorUiToolOwnsPointer(){\n  const route=window.AstralRoutesD07a?.status?.();\n  return actorUiExplicitOwner({draw:actorUiDrawArmed,anchor:b13Selecting||!!b13cTarget||abRouteMode||b13c10Editing3D,\n    route:!!route?.visible&&route.mode!=='camera',place:window.AstralAnimator?.scene?.().mode==='place',\n    group:n3Mode!=='off',joint:!!window.AstralJointD07f?.status?.().armed,\n    record:!!window.AstralGestureD07e?.status?.().armed,pick:k055pArmed});\n }\n window.AstralActorUiCamera01=Object.freeze({idle:()=>{actorUiCameraIdle();buildGeometry();schedule();return true;},status:()=>({drawArmed:actorUiDrawArmed,drawMode,drawAllowed:actorUiDrawAllowed(),routeMode:window.AstralRoutesD07a?.status?.().mode||'camera',placement:window.AstralAnimator?.scene?.().mode==='place'})});\n\n function cam01PresentationLocked(){return document.body.classList.contains('astral-d16d-present');}"],["strokes=[],drawing=null,drawMode='draw',rotateChanged","strokes=[],drawing=null,drawMode='turn',rotateChanged"],["}else{cameraStopTween();drawMode='draw';turn.textContent=en?'Rotate':'Käännä';turn.setAttribute('aria-pressed','false');","}else{cameraStopTween();actorUiCameraIdle();"],["if(value){cam01ErasePending=null;drawing=null;resumeAnchor=null;b13Selecting=false;b13Candidate=null;","if(value){actorUiCameraIdle();cam01ErasePending=null;drawing=null;resumeAnchor=null;b13Selecting=false;b13Candidate=null;"],["cameraTravelActive=false;cameraEyePosition=null;drawMode='draw';\n   turn.textContent=en?'Rotate':'Käännä';turn.setAttribute('aria-pressed','false');","cameraTravelActive=false;cameraEyePosition=null;actorUiCameraIdle();"],["cameraAction('Piirrä','Draw',()=>cameraEnable(false));","cameraAction('Piirrä','Draw',()=>{actorUiEnterDraw();paintStatus();});"],[" function startStroke(e){\n  if(cam01PresentationLocked())"," function startStroke(e){\n  if(!actorUiDrawAllowed())"],[" function addStrokePoint(e){if(cam01PresentationLocked())"," function addStrokePoint(e){if(!actorUiDrawAllowed())"],[" function stopStroke(){\n  if(b13cTarget"," function stopStroke(){\n  if(!actorUiDrawAllowed()){drawing=null;cam01ErasePending=null;return;}\n  if(b13cTarget"],[" turn.addEventListener('click',()=>{if(cameraNavEnabled){cameraEnable(false);return;}stopStroke();resumeAnchor=null;if(drawMode==='turn'){endRotate();return}drawMode='turn';turn.textContent=en?'Draw':'Piirrä';turn.setAttribute('aria-pressed','true');paintStatus()});"," turn.addEventListener('click',()=>{if(drawMode==='turn'||cameraNavEnabled){actorUiEnterDraw();paintStatus();return;}stopStroke();actorUiCameraIdle();paintStatus();buildGeometry();schedule();});"],["  active=true;document.getElementById('astral-3d-active')","  actorUiCameraIdle();active=true;document.getElementById('astral-3d-active')"],["pointers.clear();drawMode='draw';twoGesture=false;extras.hidden=true;","pointers.clear();actorUiCameraIdle();twoGesture=false;extras.hidden=true;"],["if(pointers.size===1&&!twoGesture&&drawMode==='draw'&&!cameraNavEnabled&&!cam01PresentationLocked())","if(pointers.size===1&&!twoGesture&&drawMode==='draw'&&!cameraNavEnabled&&!cam01PresentationLocked()&&(actorUiDrawAllowed()||b13cTarget||b13Selecting))"],["if(drawMode==='draw'&&!cam01PresentationLocked()){if(b13cTarget||b13Selecting)","if(drawMode==='draw'&&!cam01PresentationLocked()&&(actorUiDrawAllowed()||b13cTarget||b13Selecting)){if(b13cTarget||b13Selecting)"],["e.type==='pointerup'&&!twoGesture&&eraseMode&&drawMode==='draw'&&!cameraNavEnabled&&!cam01PresentationLocked()","e.type==='pointerup'&&!twoGesture&&eraseMode&&actorUiDrawAllowed()"],["const finger=button('Sormi','Finger',()=>{gyroEnabled=false;gyro.setAttribute('aria-pressed','false');if(drawMode==='turn')endRotate();syncUI();},'cz-finger');","const finger=button('Sormi','Finger',()=>{gyroEnabled=false;gyro.setAttribute('aria-pressed','false');actorUiCameraIdle();syncUI();},'cz-finger');"],["function setTool(tool){stopStroke();","function setTool(tool,explicit=true){stopStroke();if(explicit&&!actorUiEnterDraw())return;"],[" setTool('free');\n // Presentation entry"," setTool('free',false);actorUiCameraIdle();\n // Presentation entry"],["if(abRouteMode){\n   // Turn off standard A/B","if(abRouteMode){\n   actorUiDrawArmed=false;\n   // Turn off standard A/B"],["}else{abClear();b13cSyncUI();}\n  abRefresh();","}else{abClear();actorUiCameraIdle();b13cSyncUI();}\n  abRefresh();"],["name:id.startsWith('dragon:')?(en?'Dragon':'Lohikäärme'):(strokes[indices[0]].actorName||strokes[indices[0]].name||id.split(':')[0])","name:id.startsWith('dragon:')?(en?'Dragon':'Lohikäärme'):(strokes[indices[0]].actorName||strokes[indices[0]].name||((en?'Object ':'Kohde ')+(indices[0]+1)))"],["if(!actor05dActive()||!actor05dTarget(e)||e.button>0)return;","if(!actor05dActive()||!actor05dTarget(e)||e.button>0||actorUiToolOwnsPointer())return;"]]);
patch('animator-d05a.js',[["function beginPlace(){\n stop();","function beginPlace(){\n window.AstralActorUiCamera01?.idle?.();\n stop();"],["function endPlace(cancel=false){\n if(!placementSession)","function endPlace(cancel=false){\n window.AstralActorUiCamera01?.idle?.();\n if(!placementSession)"],["function pane(mode){\n if(mode!=='play')","function pane(mode){\n window.AstralActorUiCamera01?.idle?.();\n if(mode!=='play')"],["function finish(){\n window.AstralClock08?.hide();","function finish(){\n window.AstralClock08?.hide();\n window.AstralActorUiCamera01?.idle?.();"],[" window.AstralToolMode?.setMode?.('select');\n if(window.AstralK055NScene"," window.AstralActorUiCamera01?.idle?.();\n window.AstralToolMode?.setMode?.('select');\n if(window.AstralK055NScene"]]);

// Camera gestures must not create even a drawing plane; do not restore an armed tool after reload.
patch('02cz-3d.js',[["if(rotateChanged&&!planeLocked&&!cameraNavEnabled)newPlane();","if(rotateChanged&&!planeLocked&&!cameraNavEnabled&&actorUiDrawArmed)newPlane();"],["if(n3Mode!=='off')n3Set('off');\n  window.AstralGestureD07e","if(n3Mode!=='off')n3Set('off');\n  if(b13c10Editing3D&&!b13c10Drag3D)b13c10Toggle3D();\n  k055pArmed=false;k055pPointer=null;k055pPointers.clear();\n  window.AstralGestureD07e"]]);
patch('k055g-tools.js',[["P(a.includes(Q)?Q:\"select\")","P(\"select\")"]]);
// OWN01b3: the existing K055L writer owns bottom, shared coordinator supplies its reserved area.
patch('k055g-tools.js',[["l=Math.max(9,Math.min(.3*r,d+12));t.style.setProperty(\"bottom\",Math.round(l)+\"px\",\"important\")","l=Math.max(9,Math.min(.3*r,d+12),Number(window.AstralMenuCore01?.dockBottomReserve?.())||0);t.style.setProperty(\"bottom\",Math.round(l)+\"px\",\"important\")"]]);

// ACTOR-UI-RETURN01: reuse the existing navigation button, retain preview scope in edit mode.
patch('animator-d05a.js',[[" if(topButton){topButton.setAttribute('aria-pressed','false');topButton.textContent=tr('Animoi','Animate');}"," if(topButton){topButton.setAttribute('aria-pressed','false');topButton.textContent=rabbitLoadEnabled()?tr('Pupujen testaus','Rabbit test'):tr('Animoi','Animate');}"],[" topButton.setAttribute('aria-pressed','true');topButton.textContent=tr('Animoi ✓','Animate ✓');"," topButton.setAttribute('aria-pressed','true');topButton.textContent=rabbitLoadEnabled()?tr('Pupujen testaus ✓','Rabbit test ✓'):tr('Animoi ✓','Animate ✓');\n document.body.classList.toggle('astral-rabbit-load-context',rabbitLoadEnabled());"],["{id:'draw',fi:'◀ Piirrä',en:'◀ Draw',go:finish}","{id:'draw',fi:rabbitLoadEnabled()?'Muokkaa 3D':'◀ Piirrä',en:rabbitLoadEnabled()?'Edit 3D':'◀ Draw',go:finish}"],[" message(tr('Valitse malli kankaalta ja paina Lisää animaatio.','Pick a model and choose Add animation.'));"," message(rabbitLoadEnabled()?tr('Pupujen testaus. Muokkaa 3D:stä palaat ylävalikon Pupujen testaus -painikkeella.','Rabbit test. Return from Edit 3D using the Rabbit test button above.'):tr('Valitse malli kankaalta ja paina Lisää animaatio.','Pick a model and choose Add animation.'));"]]);
patch('index.html',[["</head>","<style id=\"actor-ui-return-test\">body.astral-rabbit-load-context#astral-3d-active #astral-ufo-d17a,body.astral-rabbit-load-context#astral-3d-active #astral-ufo-camera-d17o,body.astral-rabbit-load-context#astral-3d-active #astral-d17s-circus{display:none!important}body.astral-rabbit-load-context #astral-animate-switch{white-space:normal!important;line-height:1.15!important;min-height:40px!important;font-size:12px!important}body.astral-rabbit-load-context #astral-animate-switch[aria-pressed=false]{background:#325d58!important;border:1px solid #a1e5ce!important}</style></head>"]]);

// ACTOR-UI-PRESET01: one native modal for presets, preview only.
function presetScope(q,host){
 if(!host.endsWith('-randuxnet-4977.vercel.app'))return null;
 const id=q.get('astralPreset');
 return ['circus','vehicle','ufo','house','dice','dice-dual'].includes(id)&&!['rabbitLoad','sharkTest','terrain02','seikkailu01'].some(k=>q.has(k))?id:null;
}
function presetRegistry(){
 return [
  {id:'circus',group:'shows',fi:'Sirkusesitys',en:'Circus show',query:'astralPreset=circus'},
  {id:'vehicle',group:'tests',fi:'Ajoneuvo · 3D',en:'Vehicle · 3D',query:'astralPreset=vehicle'},
  {id:'dice',group:'tests',fi:'Noppa · XYZ',en:'Dice · XYZ',query:'astralPreset=dice'},
  {id:'dice-dual',group:'tests',fi:'Noppalauta – kaksi noppaa',en:'Dice board – two dice',query:'astralPreset=dice-dual'},
  {id:'ufo',group:'shows',fi:'UFO:n noutoesitys',en:'UFO pickup show',query:'astralPreset=ufo'},
  {id:'house',group:'building',fi:'Taikurin talo',en:'Wizard house',query:'astralPreset=house'},
  {id:'shark',group:'worlds',fi:'Haiallas',en:'Shark pond',query:'uiTest=1&sharkTest=1&placeTest=1'},
  {id:'dry',group:'worlds',fi:'Maastokokeilu',en:'Terrain test',query:'terrain02=1'},
  {id:'rabbit',group:'tests',fi:'Pupujen testaus',en:'Rabbit test',query:'rabbitLoad=1&actorCapacity=100'},
  {id:'adventure',group:'shows',fi:'Kymmenen pupun seikkailu',en:'Ten-rabbit adventure',disabled:true}
 ];
}
function presetCurrent(q){
 const scope=q.get('astralPreset');
 if(['circus','vehicle','ufo','house','dice','dice-dual'].includes(scope))return scope;
 if(q.get('rabbitLoad')==='1')return 'rabbit';
 if(q.get('sharkTest')==='1')return 'shark';
 if(q.get('terrain02')==='1')return 'dry';
 return '';
}
function presetReturn(raw,origin){
 try{const u=new URL(raw,origin);if(u.origin!==origin||u.pathname!=='/liitutaulu/')return '';u.searchParams.delete('presetReturn');return u.pathname+u.search+u.hash;}catch{return ''}
}
function presetDestination(id,href){
 const entry=presetRegistry().find(e=>e.id===id&&!e.disabled);if(!entry)return null;
 const source=new URL(href),u=new URL('/liitutaulu/?view=3d&'+entry.query,source.origin);
 if(source.searchParams.get('lang')==='en')u.searchParams.set('lang','en');
 // C3b: forward the opt-in skin only to the explicitly isolated preset routes.
 if(source.searchParams.get('menuCore')==='1'&&source.searchParams.get('menuSkin')==='1'){u.searchParams.set('menuCore','1');u.searchParams.set('menuSkin','1');}
 const prior=presetReturn(source.searchParams.get('presetReturn')||source.href,source.origin);
 if(prior)u.searchParams.set('presetReturn',prior);
 return u.pathname+u.search;
}
{
 let cases=0;
 for(const id of ['circus','vehicle','ufo','house','dice','dice-dual','shark','dry','rabbit','adventure','unknown']){
  const q=new URLSearchParams('astralPreset='+id);
  assert.equal(presetScope(q,'demo-randuxnet-4977.vercel.app'),['circus','vehicle','ufo','house','dice','dice-dual'].includes(id)?id:null);cases++;
  assert.equal(presetScope(q,'astral-fusion2-alfa.vercel.app'),null);cases++;
 }
 for(const e of presetRegistry()){const u=presetDestination(e.id,'https://demo-randuxnet-4977.vercel.app/liitutaulu/?view=3d&lang=en');assert.equal(!!u,!e.disabled);if(u){const dest=new URL(u,'https://demo-randuxnet-4977.vercel.app');assert.equal(dest.searchParams.get('lang'),'en');assert.equal(dest.searchParams.get('presetReturn'),'/liitutaulu/?view=3d&lang=en');}cases++;}
 for(const e of presetRegistry().filter(e=>!e.disabled)){const u=new URL(presetDestination(e.id,'https://demo-randuxnet-4977.vercel.app/liitutaulu/?view=3d&menuCore=1&menuSkin=1'),'https://demo-randuxnet-4977.vercel.app');const shared=true;assert.equal(u.searchParams.get('menuCore')==='1',shared);assert.equal(u.searchParams.get('menuSkin')==='1',shared);assert.ok(u.searchParams.get('presetReturn').includes('menuSkin=1'));cases++;}
 for(const value of ['https://elsewhere.test/liitutaulu/','/tarot/','javascript:alert(1)']){assert.equal(presetReturn(value,'https://demo-randuxnet-4977.vercel.app'),'');cases++;}
 for(const [group,ids] of [['worlds',['shark','dry']],['building',['house']],['tests',['vehicle','dice','dice-dual','rabbit']],['shows',['circus','ufo','adventure']]]){assert.deepEqual(presetRegistry().filter(e=>e.group===group).map(e=>e.id),ids);cases++;}
 console.log('ACTOR-UI-PRESET01 registry and routing PASS '+cases+' cases');
}
patch('d17s-circus.js',[["function mount(){\n if(document.getElementById('astral-d17s-circus'))return;","function presetScope(q,host){\n if(!host.endsWith('-randuxnet-4977.vercel.app'))return null;\n const id=q.get('astralPreset');\n return ['circus','vehicle','ufo','house','dice','dice-dual'].includes(id)&&!['rabbitLoad','sharkTest','terrain02','seikkailu01'].some(k=>q.has(k))?id:null;\n}\nfunction presetRegistry(){\n return [\n  {id:'circus',group:'shows',fi:'Sirkusesitys',en:'Circus show',query:'astralPreset=circus'},\n  {id:'vehicle',group:'tests',fi:'Ajoneuvo · 3D',en:'Vehicle · 3D',query:'astralPreset=vehicle'},\n  {id:'dice',group:'tests',fi:'Noppa · XYZ',en:'Dice · XYZ',query:'astralPreset=dice'},\n  {id:'dice-dual',group:'tests',fi:'Noppalauta – kaksi noppaa',en:'Dice board – two dice',query:'astralPreset=dice-dual'},\n  {id:'ufo',group:'shows',fi:'UFO:n noutoesitys',en:'UFO pickup show',query:'astralPreset=ufo'},\n  {id:'house',group:'building',fi:'Taikurin talo',en:'Wizard house',query:'astralPreset=house'},\n  {id:'shark',group:'worlds',fi:'Haiallas',en:'Shark pond',query:'uiTest=1&sharkTest=1&placeTest=1'},\n  {id:'dry',group:'worlds',fi:'Maastokokeilu',en:'Terrain test',query:'terrain02=1'},\n  {id:'rabbit',group:'tests',fi:'Pupujen testaus',en:'Rabbit test',query:'rabbitLoad=1&actorCapacity=100'},\n  {id:'adventure',group:'shows',fi:'Kymmenen pupun seikkailu',en:'Ten-rabbit adventure',disabled:true}\n ];\n}\nfunction presetCurrent(q){\n const scope=q.get('astralPreset');\n if(['circus','vehicle','ufo','house','dice','dice-dual'].includes(scope))return scope;\n if(q.get('rabbitLoad')==='1')return 'rabbit';\n if(q.get('sharkTest')==='1')return 'shark';\n if(q.get('terrain02')==='1')return 'dry';\n return '';\n}\nfunction presetReturn(raw,origin){\n try{const u=new URL(raw,origin);if(u.origin!==origin||u.pathname!=='/liitutaulu/')return '';u.searchParams.delete('presetReturn');return u.pathname+u.search+u.hash;}catch{return ''}\n}\nfunction presetDestination(id,href){\n const entry=presetRegistry().find(e=>e.id===id&&!e.disabled);if(!entry)return null;\n const source=new URL(href),u=new URL('/liitutaulu/?view=3d&'+entry.query,source.origin);\n if(source.searchParams.get('lang')==='en')u.searchParams.set('lang','en');\n // C3b: forward the opt-in skin only to the explicitly isolated preset routes.\n if(source.searchParams.get('menuCore')==='1'&&source.searchParams.get('menuSkin')==='1'){u.searchParams.set('menuCore','1');u.searchParams.set('menuSkin','1');}\n const prior=presetReturn(source.searchParams.get('presetReturn')||source.href,source.origin);\n if(prior)u.searchParams.set('presetReturn',prior);\n return u.pathname+u.search;\n}\nfunction installPresetMenu(){\n const $=id=>document.getElementById(id);\n if($('astral-preset-launcher'))return;\n const query=new URLSearchParams(location.search),scope=window.AstralPresetScope,current=presetCurrent(query);\n const rows=presetRegistry(),stage=$('stage');if(!stage)return;\n // C3a: reuse the existing preset name for the isolated working context.\n // This is identity metadata only; never grant editing rights from a URL.\n const row=rows.find(e=>e.id===current&&!e.disabled);\n const oneScope=['astralPreset','rabbitLoad','sharkTest','terrain02','seikkailu01'].filter(k=>query.has(k)).length===1;\n if(row&&oneScope&&window.AstralPreviewStorageUI03b?.isolated&&(scope===current||['rabbit','shark','dry'].includes(current))){\n  try{\n   const key='astral.menuCore02.presetWorking.v1.'+current;\n   let identity=JSON.parse(localStorage.getItem(key)||'null');\n   if(!identity||identity.preset!==current||typeof identity.id!=='string'||!/^[a-z0-9-]{5,44}$/.test(identity.id)||![row.fi,row.en].includes(identity.name)){\n    identity={id:crypto.randomUUID(),name:tr(row.fi,row.en),preset:current};\n    localStorage.setItem(key,JSON.stringify(identity));\n   }\n   const working=Object.freeze({...identity});\n   window.AstralPresetWorkspace=Object.freeze({status:()=>({...working})});\n  }catch(error){console.warn('MENU-CORE02C3a preset identity unavailable',String(error?.message||error));}\n }\n document.body.classList.add('astral-preset-preview');\n const make=(tag,label)=>{const e=document.createElement(tag);if(label)e.textContent=label;return e};\n const button=(label,fn)=>{const e=make('button',label);e.type='button';e.onclick=fn;return e};\n const launcher=make('div');launcher.id='astral-preset-launcher';\n const dialog=make('dialog');dialog.id='astral-preset-dialog';dialog.setAttribute('aria-labelledby','astral-preset-heading');\n const header=make('div');header.className='preset-header';const title=make('strong',tr('Esiasetukset','Presets'));title.id='astral-preset-heading';\n const close=button(tr('Sulje','Close'),()=>dialog.close());close.id='astral-preset-close';header.append(title,close);dialog.append(header);\n const notice=make('p',tr('Valitse valmis kokonaisuus. Se avataan erilliseen testitilaan. Nykyistä työtä ei tyhjennetä.','Choose a preset. It opens in a separate test context. Current work is not cleared.'));\n const status=make('p');status.id='astral-preset-status';status.setAttribute('role','status');\n const tabs=make('div');tabs.className='preset-tabs';\n const list=make('div');list.id='astral-preset-list';let category='all',selected=current||'',busy=false;\n function canSwitch(){\n  const b=window.AstralBoard3D?.getStatus?.(),s=window.AstralActorUiCamera01?.status?.(),a=window.AstralAnimator?.scene?.(),g=window.AstralN3Group?.getStatus?.().mode;\n  return !(b?.saveError||s?.drawArmed||a?.playing||window.AstralUfoD17A?.transportActive?.()||window.AstralWizardStarterD16K?.status?.().running||s?.placement||(g&&g!=='off')||window.AstralGestureD07e?.status?.().armed||['route','motion','place','explode'].includes(a?.mode));\n }\n function blocked(){status.textContent=tr('Pysäytä toisto ja viimeistele muokkaus ennen ympäristön vaihtamista.','Stop playback and finish editing before switching environments.');}\n const action=button(tr('Avaa','Open'),async()=>{\n  if(busy)return;const row=rows.find(e=>e.id===selected&&!e.disabled);if(!row)return;\n  if(selected!==current){if(!canSwitch()){blocked();return;}const dest=presetDestination(selected,location.href);if(dest)location.assign(dest);return;}\n  if(['rabbit','shark','dry'].includes(current)){\n   if(current==='rabbit'&&!window.AstralAnimator?.scene?.().enabled)window.AstralAnimator?.enter?.();\n   dialog.close();return;\n  }\n  if(scope!==current||!window.AstralPreviewStorageUI03b?.isolated){status.textContent=tr('Eristetty testitila ei ole valmis.','Isolated test context is not ready.');return;}\n  if(!window.AstralBoard3D?.getStatus?.().active){status.textContent=tr('Avaa ensin 3D.','Open 3D first.');return;}\n  if(!canSwitch()){blocked();return;}\n  busy=true;action.disabled=true;close.disabled=true;back.disabled=true;\n  try{\n   if(window.AstralK04W?.state?.().loaded&&!window.AstralK04W.state().edit&&$('k04w-edit')?.getClientRects().length)$('k04w-edit').click();\n   window.AstralActorUiCamera01?.idle?.();\n   let result;\n   if(current==='circus')result=await window.AstralD17S?.launch?.();\n   if(current==='vehicle')result=window.AstralUfoD17A?.insert?.();\n   if(current==='dice'){result=await window.AstralProjectLibraryD16ZK?.openDicePreset?.();if(result?.ok&&result.needsReload){location.reload();return;}}\n   if(current==='ufo')result=await window.AstralUfoD17A?.completeShow?.();\n   if(current==='house')result=await window.AstralWizardStarterD16K?.complete?.();\n   if(result===true||result?.ok){dialog.close();return;}\n   status.textContent=tr('Käynnistys ei onnistunut: ','Launch did not complete: ')+String(result?.reason||tr('tarkista kohtaus','check scene'));\n  }catch(e){status.textContent=String(e?.message||e);}finally{busy=false;render();}\n });action.id='astral-preset-open';\n const back=button(tr('Palaa työtilaan','Return to workspace'),()=>{\n  if(busy)return;const target=presetReturn(query.get('presetReturn')||'',location.origin);\n  if(!canSwitch()){blocked();return;}if(target)location.assign(target);\n });back.id='astral-preset-back';back.hidden=!query.has('presetReturn');\n function render(){\n  list.replaceChildren();for(const e of rows.filter(e=>category==='all'||category===e.group)){\n   const b=button(tr(e.fi,e.en)+(e.disabled?tr(' · Kehitteillä',' · In development'):''),()=>{if(!busy){selected=e.id;status.textContent='';render();}});\n   b.dataset.preset=e.id;b.disabled=!!e.disabled||busy;b.setAttribute('aria-pressed',String(selected===e.id));list.append(b);\n  }\n  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.category===category));\n  action.disabled=busy||!rows.some(e=>e.id===selected&&!e.disabled);\n  action.textContent=selected===current?(['rabbit','shark','dry'].includes(current)?tr('Palaa testiin','Return to test'):tr('Käynnistä','Start')):tr('Avaa erillinen testitila','Open separate test context');\n  close.disabled=busy;back.disabled=busy;\n }\n for(const [id,fi,en] of [['all','Kaikki','All'],['shows','Esitykset','Shows'],['worlds','Ympäristöt','Environments'],['building','Rakentaminen','Building'],['tests','Kehitystestit','Development tests']]){\n  const b=button(tr(fi,en),()=>{if(!busy){category=id;render()}});b.dataset.category=id;tabs.append(b);\n }\n const footer=make('div');footer.className='preset-footer';footer.append(back,action);\n dialog.append(notice,tabs,list,status,footer);\n dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});\n const open=button(tr('Esiasetukset','Presets'),()=>{if(!dialog.open){render();dialog.showModal();}});open.id='astral-preset-toggle';open.setAttribute('aria-haspopup','dialog');open.setAttribute('aria-controls',dialog.id);launcher.append(open);\n document.body.append(launcher,dialog);render();\n const style=make('style');style.textContent=`\n #astral-preset-launcher{position:fixed;right:9px;bottom:157px;z-index:1480;max-width:48vw}\n #astral-preset-toggle{min-height:44px;background:#193451;color:#fff4d8;border:1px solid #dbbb83;border-radius:22px;padding:8px 13px;font:600 13px system-ui}\n body:not(#astral-3d-active) #astral-preset-launcher,body.astral-d16d-present #astral-preset-launcher{display:none!important}\n #astral-preset-dialog{box-sizing:border-box;width:min(92vw,460px);max-width:92vw;max-height:76dvh;padding:12px;overflow:auto;overscroll-behavior:contain;color:#fff0d0;background:#11283c;border:1px solid #c5ac83;border-radius:14px;font:14px system-ui}\n #astral-preset-dialog::backdrop{background:#031221b8}\n #astral-preset-dialog button{min-height:44px;background:#26465f;color:#fff4dd;border:1px solid #8da1b3;border-radius:8px;padding:7px;white-space:normal;font:600 13px system-ui}\n #astral-preset-dialog button[aria-pressed=true]{background:#365c53;border-color:#a6e5c4}\n #astral-preset-dialog button:disabled{opacity:.55}\n #astral-preset-dialog .preset-header,#astral-preset-dialog .preset-footer{display:flex;align-items:center;justify-content:space-between;gap:8px}\n #astral-preset-dialog .preset-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}\n #astral-preset-list{display:grid;gap:6px;margin:10px 0}\n #astral-preset-list button{text-align:left}\n #astral-preset-back[hidden]{display:none!important}\n #astral-preset-dialog .preset-footer{position:sticky;bottom:0;background:#11283c;padding:8px 0;z-index:4;flex-wrap:wrap}\n #astral-preset-open{flex:1;min-width:120px}\n body.astral-preset-preview #astral-d17s-circus,body.astral-preset-preview #astral-ufo-d17a,body.astral-preset-preview #astral-ufo-camera-d17o{display:none!important}\n body.astral-preset-preview #astral-preset-dialog #astral-ufo-d17a{display:block!important;position:static!important;max-width:100%!important;width:auto!important;margin:10px 0}\n body.astral-preset-preview #stage #astral-board-observatory-signature{left:4.5%!important;top:8%!important;transform:none!important;min-width:0!important;max-width:35%;min-height:40px!important;font-size:clamp(11px,2.8vw,16px)!important;z-index:4!important}\n @media(max-height:460px){body.astral-preset-preview #stage #astral-board-observatory-signature{top:3%!important;left:72%!important;max-width:24%}}\n `;document.head.append(style);\n function attachVehicle(){\n  if(!['vehicle','ufo'].includes(scope))return;\n  const ufo=$('astral-ufo-d17a');if(ufo&&!dialog.contains(ufo)){ufo.open=false;dialog.insertBefore(ufo,footer);}\n }\n let queued=false;\n function measure(){\n  queued=false;attachVehicle();\n  const b=$('board-wrap')?.getBoundingClientRect();if(!b||!b.width)return;\n  const tops=[b.bottom];\n  for(const id of ['cz-dock','astral-animation-dock','sh01e-dock','ui02a-quick']){\n   const e=$(id);if(e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none'){\n    const r=e.getBoundingClientRect();if(r.height>0&&r.top>b.top)tops.push(r.top);\n   }\n  }\n  const bottom=Math.max(8,Math.ceil(innerHeight-Math.min(...tops)+8))+'px';\n  if(launcher.style.bottom!==bottom)launcher.style.bottom=bottom;\n }\n function queue(){if(!queued){queued=true;requestAnimationFrame(measure)}}\n const observer=new ResizeObserver(queue);\n for(const id of ['board-wrap','cz-dock','astral-animation-dock','sh01e-dock','ui02a-quick']){const el=$(id);if(el)observer.observe(el);}\n new MutationObserver(queue).observe(document.body,{childList:true,attributes:true,attributeFilter:['class','id']});\n window.addEventListener('resize',queue);queue();\n}\nfunction mount(){\n if(location.hostname.endsWith('-randuxnet-4977.vercel.app')){installPresetMenu();return;}\n if(document.getElementById('astral-d17s-circus'))return;"]]);
patch('index.html',[["<script id=\"ui03-preview-storage\">","<script id=\"astral-preset-scope\">window.AstralPresetScope=(function presetScope(q,host){\n if(!host.endsWith('-randuxnet-4977.vercel.app'))return null;\n const id=q.get('astralPreset');\n return ['circus','vehicle','ufo','house','dice','dice-dual'].includes(id)&&!['rabbitLoad','sharkTest','terrain02','seikkailu01'].some(k=>q.has(k))?id:null;\n})(new URLSearchParams(location.search),location.hostname);</script><script id=\"ui03-preview-storage\">"],["||!!window.AstralRabbitTerrainMode","||!!window.AstralRabbitTerrainMode||!!window.AstralPresetScope"],["const native=window.sessionStorage,ns=","const native=window.sessionStorage,ns=window.AstralPresetScope?'__astral.preset01.'+window.AstralPresetScope+':':"],["if(!(new URLSearchParams(location.search).get('terrain02')==='1'||new URLSearchParams(location.search).get('seikkailu01')==='1')||!window.AstralPreviewStorageUI03b?.isolated)return;","if(!(new URLSearchParams(location.search).get('terrain02')==='1'||new URLSearchParams(location.search).get('seikkailu01')==='1'||!!window.AstralPresetScope)||!window.AstralPreviewStorageUI03b?.isolated)return;"]]);

// MENU-CORE01C: explicit isolated pilot reuses the UI01c owner and UI03a policy.
// MENU-CORE01H1: identify and retain the original native close handler in the pilot.
patch('models-d16b.js',[["finish.onclick=()=>dialog.close();","if(window.AstralMenuCorePilot)finish.id='astral-d16b-close';\n finish.onclick=e=>{if(window.AstralMenuCorePilot)e.stopPropagation();dialog.close();};"]]);
// MENU-CORE01K: retain the original starter-model close and confirmation handlers.
patch('k04h-template.js',[["close.onclick=()=>{panel.hidden=true;open.setAttribute('aria-expanded','false')};","if(window.AstralMenuCorePilot)close.id='menu-core01-model-close';\n close.onclick=()=>{panel.hidden=true;open.setAttribute('aria-expanded','false')};"]]);
// MENU-CORE01O: retain existing D14n/D14f native handlers and portal only their panels in the pilot.
patch('02cz-3d.js',[["wrap.append(d14nQuick,d14nPanel);","wrap.append(d14nQuick,d14nPanel);\nif(window.AstralMenuCorePilot)document.getElementById('stage')?.append(d14nPanel);"],["d14fPanel.append(d14fDrawer);\nd14fButton.addEventListener('click',()=>{","d14fPanel.append(d14fDrawer);\nif(window.AstralMenuCorePilot){\n d14fDrawer.id='astral-viewer-drawer-d14f';\n d14fButton.setAttribute('aria-controls',d14fDrawer.id);\n const close=d14fAction(d14fDrawer,en?'Close':'Sulje',()=>{if(!d14fDrawer.hidden)d14fButton.click();});\n close.id='astral-viewer-close-d14f';\n document.getElementById('stage')?.append(d14fDrawer);\n for(const type of ['pointerdown','pointermove','pointerup','wheel','touchstart','touchmove'])\n  d14fDrawer.addEventListener(type,e=>e.stopPropagation());\n}\nd14fButton.addEventListener('click',()=>{"]]);
// MENU-CORE01P1: the native cz-panel must not inherit the collapsed B5 drawer or hidden legacy dock.
patch('02cz-3d.js',[["threeDock.append(toolsPanel);","threeDock.append(toolsPanel);\nif(window.AstralMenuCorePilot)stage.append(toolsPanel);"]]);
// MENU-CORE01R1: leaving navigation for a non-drawing pick must not create a drawing plane.
patch('02cz-3d.js',[
 ["function cameraEnable(value){","function cameraEnable(value,preservePlane=false){"],
 ["cameraDrawOrigin=cameraFocus.slice();if(!planeLocked)newPlane(true);","cameraDrawOrigin=cameraFocus.slice();if(!planeLocked&&!preservePlane)newPlane(true);"]
]);
// MENU-CORE01R: reuse B13A picking but keep its input mode separate from explicit drawing in the isolated pilot.
patch('02cz-3d.js',[
 ["const enable=!b13Selecting;\n setTool('free');","const enable=!b13Selecting;\n if(window.AstralMenuCorePilot){\n  if(cameraNavEnabled)cameraEnable(false,true);\n  rotateChanged=false;\n  if(enable)drawMode='draw';\n  setTool('free',false);actorUiDrawArmed=false;\n  if(enable){drawMode='draw';turn.textContent=en?'Rotate':'Käännä';turn.setAttribute('aria-pressed','false');}\n }else setTool('free');"],
 ["b13Selecting=enable;magnetOn=enable;b13Candidate=null;b13StopContinuation();","b13Selecting=enable;magnetOn=enable;b13Candidate=null;b13StopContinuation();\n if(window.AstralMenuCorePilot&&!enable)actorUiCameraIdle();"],
 ["b13Locked=hit.point.slice();b13bSelectedKind=hit.kind;b13Selecting=false;magnetOn=false;b13Candidate=null;\n b13StopContinuation();b13SyncUI();","b13Locked=hit.point.slice();b13bSelectedKind=hit.kind;b13Selecting=false;magnetOn=false;b13Candidate=null;\n b13StopContinuation();b13SyncUI();\n if(window.AstralMenuCorePilot)actorUiCameraIdle();"]
]);
// MENU-CORE01S: keep the original K055K body panel and its layout writer, with pilot-specific reservation.
patch('k055g-tools.js',[
 ['M.onclick=()=>{c.hidden=!0}','M.onclick=()=>{c.hidden=!0;if(window.AstralMenuCorePilot)window.AstralToolMode?.setMode?.("select")}'],
 ['if("astral-3d-active"!==document.body.id)return void(e.hidden=!0);const o=window.visualViewport','if("astral-3d-active"!==document.body.id)return void(e.hidden=!0);if(window.AstralMenuCorePilot&&document.body.dataset.menuCore01Owner==="native-tool-panel"){const box=document.getElementById("stage")?.getBoundingClientRect();if(box){e.style.setProperty("bottom",Math.max(8,innerHeight-box.bottom+8)+"px","important");e.style.setProperty("max-height",Math.max(90,Math.floor(box.height*.7))+"px","important");return;}}const o=window.visualViewport']
]);
// MENU-CORE01T: explicit sensor permission and camera-only lifetime, preserving the legacy path outside the pilot.
patch('02cz-3d.js',[
 ["let actorUiDrawArmed=false;","let actorUiDrawArmed=false;\n let menuGyroEpoch=0,menuGyroPending=false;\n const menuGyroCancel=()=>{menuGyroEpoch++;menuGyroPending=false;gyroEnabled=false;baseSensor=null;gyro.setAttribute('aria-pressed','false');};\n window.AstralMenuGyro=Object.freeze({status:()=>({pending:menuGyroPending,enabled:gyroEnabled})});"],
 ["function actorUiCameraIdle(){\n  actorUiDrawArmed=false;","function actorUiCameraIdle(){\n  if(window.AstralMenuCorePilot)menuGyroCancel();\n  actorUiDrawArmed=false;"],
 ["function actorUiEnterDraw(){\n  if(cam01PresentationLocked())return false;","function actorUiEnterDraw(){\n  if(cam01PresentationLocked())return false;\n  if(window.AstralMenuCorePilot)menuGyroCancel();"],
 ["gyro.addEventListener('click',async()=>{\n  if(gyroEnabled)","gyro.addEventListener('click',async()=>{\n  if(window.AstralMenuCorePilot){\n   if(gyroEnabled||menuGyroPending){actorUiCameraIdle();paintStatus();schedule();return;}\n   const D=window.DeviceOrientationEvent;if(!D){status(words.unsupported);return;}\n   actorUiCameraIdle();const epoch=++menuGyroEpoch;menuGyroPending=true;\n   try{\n    if(typeof D.requestPermission==='function'&&(await D.requestPermission())!=='granted')return;\n    if(epoch!==menuGyroEpoch||!active||document.hidden||cam01PresentationLocked()||actorUiToolOwnsPointer()||drawMode!=='turn'||document.querySelector('dialog[open]'))return;\n    gyroEnabled=true;baseSensor=sensor?{...sensor}:null;gyro.setAttribute('aria-pressed','true');paintStatus();\n   }catch(_){status(words.unsupported)}finally{if(epoch===menuGyroEpoch)menuGyroPending=false;}\n   return;\n  }\n  if(gyroEnabled)"],
 ["if(!active||!gyroEnabled)return;","if(!active||!gyroEnabled)return;\n  if(window.AstralMenuCorePilot&&!['canvas','native-workspace'].includes(document.body.dataset.menuCore01Owner))return;"],
 ["if(document.hidden){stopPlay();gyroEnabled=false;","if(document.hidden){stopPlay();if(window.AstralMenuCorePilot)menuGyroCancel();gyroEnabled=false;"]
]);
// MENU-CORE01W1: D12 loads a local ZIP reader dynamically, so HTML-only
// resource checks cannot catch a missing runtime asset. Bundle the exact
// npm release already named in D12, including its MIT license.
{
 const root='node_modules/fflate/';
 const pkg=JSON.parse(fs.readFileSync(root+'package.json','utf8'));
 assert.equal(pkg.version,'0.8.3','3MF ZIP dependency version');
 const target=dir+'vendor/';
 fs.mkdirSync(target,{recursive:true});
 fs.copyFileSync(root+'umd/index.js',target+'fflate-0.8.3.umd.js');
 fs.copyFileSync(root+'LICENSE',target+'fflate-LICENSE.txt');
 const lib=fs.readFileSync(target+'fflate-0.8.3.umd.js','utf8');
 const result=vm.runInNewContext(lib+'\n;Array.from(fflate.unzipSync(fflate.zipSync({"3D/3dmodel.model":new Uint8Array([3,7,11])}))["3D/3dmodel.model"])',{});
 assert.deepEqual(Array.from(result),[3,7,11],'3MF browser ZIP bundle round trip');
 assert.ok(fs.readFileSync(dir+'three-mf-d12.js','utf8').includes('./vendor/fflate-0.8.3.umd.js'));
 console.log('MENU-CORE01W1 local fflate 0.8.3 and ZIP round trip PASS');
}
// PROJECT-STORE01A: wire the common registry into the original named project library.
{
 const name='d16zk-project-library.js',path=dir+name;
 const src=fs.readFileSync(path,'utf8');
 const start=src.indexOf('const BASE_KEYS='),end=src.indexOf("const INDEX=",start);
 assert.ok(start>=0&&end>start,'project registry anchors');
 const original=src.slice(start,end);
 patch(name,[[original,
  'const projectStorage=('+createProjectStorage.toString()+')(localStorage,raw=>{const bytes=Uint8Array.from(atob(raw),c=>c.charCodeAt(0));window.Astral3MFD12.archiveSafety(bytes);},('+normalizeMechanismTracks.toString()+'),('+normalizeRigOverrides.toString()+'));\nconst BASE_KEYS=projectStorage.base,KEYS=Object.freeze(projectStorage.keys());\n'
 ]]);
 patch(name,[
 ["const state={};\n for(const k of KEYS)state[k]=localStorage.getItem(k);\n return state;","return projectStorage.snapshot();"],
 ["function validate(packet){","function validate(packet,allowLocal=false){"],
 ["let size=0,contains=false;","if(packet.registryVersion!==undefined&&packet.registryVersion!==projectStorage.version)throw Error('project-registry-version');\n if(packet.registryVersion===projectStorage.version&&KEYS.some(k=>!keys.includes(k)))throw Error('incomplete-project-fields');\n let size=0;"],
 ["if(raw!==null&&(typeof raw!=='string'||raw.length>MAX_VALUE))throw Error('data-type');\n  if(raw!==null){size+=raw.length;const p=JSON.parse(raw);\n    if(p===null||typeof p!=='object') {\n      if(key==='astral.liitutaulu.luonnos2d.v1'&&Array.isArray(p)){}else throw Error('bad-json');\n    }\n    if(key==='astral.3d.draft.02cl.v1' || key==='astral.animation.scene.d05a.v1'){\n      if(!p||p.version!==1)throw Error('scene-schema');\n      contains=true;\n    }\n  }","projectStorage.checkField(key,raw);if(raw!==null)size+=raw.length;"],
 ["if(!contains||size>MAX_TOTAL)throw Error('size-or-empty');\n return{schema:SCHEMA,name:textSafe(packet.name),created:String(packet.created||''),state};","if(size>MAX_TOTAL)throw Error('project-state-too-large');\n const resources=projectStorage.dependencies(state,packet.resources,allowLocal);\n return{schema:SCHEMA,...(packet.registryVersion===projectStorage.version?{registryVersion:projectStorage.version}:{}),name:textSafe(packet.name),created:String(packet.created||''),state,resources};"],
 ["created:new Date().toISOString(),state:snapshot()});","created:new Date().toISOString(),registryVersion:projectStorage.version,state:snapshot()},true);"],
 ["const doc=validate(JSON.parse(raw));return{...doc,id,name:entry.name};","const doc=validate(JSON.parse(raw),true);return{...doc,id,name:entry.name};"],
 ["function atomicRestore(packet){","async function atomicRestore(packet){"],
 ["const before=make(tr('Ennen projektin avaamista','Before project opening'));","await window.Astral3MFD12.prepareProjectResources(doc.resources.threeMF,Array.from(projectStorage.references(doc.state),([key,parts])=>[key,[...parts]]));\n const before=make(tr('Ennen projektin avaamista','Before project opening'));"],
 ["// Pre-open recovery is written BEFORE modifying any live scene key.\n localStorage.setItem(RECOVERY,JSON.stringify(before));\n try{\n  for(const key of KEYS){\n   if(!Object.prototype.hasOwnProperty.call(doc.state,key))continue; // Legacy D16ZK project leaves later material fields untouched.\n   if(doc.state[key]===null)localStorage.removeItem(key);\n   else localStorage.setItem(key,doc.state[key]);\n  }\n }catch(e){\n  for(const key of KEYS){\n   try{if(before.state[key]===null)localStorage.removeItem(key);else localStorage.setItem(key,before.state[key]);}catch(_){}\n  }\n  throw e;\n }","projectStorage.restore(doc,RECOVERY,before);"],
 ["function openProject(id,approved=false){","async function openProject(id,approved=false){"],
 ["const result=atomicRestore(get(id));","const result=await atomicRestore(get(id));"],
 ["function recover(approved=false){","async function recover(approved=false){"],
 ["return atomicRestore(JSON.parse(raw));","return await atomicRestore(validate(JSON.parse(raw),true));"],
 ["function importPacket(packet){","async function importPacket(packet){"],
 ["const doc=validate(packet),cur=readIndex();","const doc=validate(packet),cur=readIndex();\n  await window.Astral3MFD12.prepareProjectResources(doc.resources.threeMF,Array.from(projectStorage.references(doc.state),([key,parts])=>[key,[...parts]]));"],
 ["go.onclick=()=>{","go.onclick=async()=>{"],
 ["const r=openProject(x.id,true);","const r=await openProject(x.id,true);"],
 ["backup.onclick=()=>{","backup.onclick=async()=>{"],
 ["const r=recover(true);","const r=await recover(true);"],
 ["if(f.size>2300000)throw Error('file-too-large');","if(f.size>16*1024*1024)throw Error('file-too-large');"],
 ["const result=importPacket(JSON.parse(await f.text()));","const result=await importPacket(JSON.parse(await f.text()));"],
 ["version:'D16ZM',audit:auditProject,keys:()=>KEYS.slice()","version:'PROJECT-STORE01A',registry:projectStorage.definitions,audit:auditProject,keys:()=>KEYS.slice()"]
 ]);
}
patch('three-mf-d12.js',[
 ["async function hydrate(){","async function prepareProjectResources(archives,refs){\n if(!refs.length)return true;\n await ensureZip();\n for(const [key,parts] of refs){const model=parseArchive(fromBase64(archives[key]));if(parts.some(i=>!model.parts[i]))throw Error('3mf-part-missing:'+key);}\n return true;\n}\nasync function hydrate(){"],
 ["try{cache.set(key,parseArchive(fromBase64(b64)));loaded++;}catch(e){console.warn('Astral 3MF:',e.message);}","try{const model=parseArchive(fromBase64(b64));await window.AstralPrintLibraryD12.restoreDerivedParts(libraryRecords(model,key));cache.set(key,model);loaded++;}catch(e){console.warn('Astral 3MF:',e.message);}"],
 ["version:'D12a',importFile,example,metric:","version:'D12a',importFile,example,prepareProjectResources,metric:"]
]);
patch('02cz-3d.js',[
 ["async importParts(parts){","async restoreDerivedParts(parts){\n    const existing=new Set((await libReadAll()).map(p=>p.key));\n    const missing=parts.filter(p=>!existing.has(p.key));\n    if(!missing.length)return true;\n    return await this.importParts(missing,{quiet:true});\n   },\n   async importParts(parts,options={}){"],
 ["await libRefresh();libSelect.value=parts[0].key;libPanel.open=true;","await libRefresh();if(!options.quiet){libSelect.value=parts[0].key;libPanel.open=true;}"]
]);
// PROJECT-STORE01B: the original print-library DB is the exact mesh provider.
// Stage only missing immutable records. Never overwrite an existing ID.
patch('02cz-3d.js',[
 ["async restoreDerivedParts(parts){","async readProjectParts(){return await libReadAll();},\n   async stageProjectParts(parts,pack){\n    if(!parts.length)return [];\n    const db=await libOpen();let failure=null;const added=[];\n    const canonical=v=>v&&typeof v==='object'?(Array.isArray(v)?v.map(canonical):Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]))):v;\n    const same=(a,b)=>JSON.stringify(canonical(pack(a)))===JSON.stringify(canonical(pack(b)));\n    try{return await new Promise((resolve,reject)=>{\n     const tx=db.transaction('parts','readwrite'),store=tx.objectStore('parts');\n     tx.oncomplete=()=>resolve(added);tx.onabort=()=>reject(failure||tx.error||Error('assembly-stage-aborted'));\n     for(const part of parts){const req=store.get(part.key);req.onsuccess=()=>{try{if(req.result){if(!same(req.result,part))throw Error('assembly-resource-conflict:'+part.key);return;}store.add({...part,meshes:part.meshes.map(m=>({...m,positions:Float64Array.from(m.positions)}))});added.push(part.key);}catch(e){failure=e;tx.abort();}};}\n    });}finally{db.close();}\n   },\n   async rollbackProjectParts(keys){\n    if(!keys.length)return;const db=await libOpen();try{await new Promise((resolve,reject)=>{const tx=db.transaction('parts','readwrite'),store=tx.objectStore('parts');for(const key of keys)store.delete(key);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('assembly-rollback-aborted'));});}finally{db.close();}\n   },\n   async restoreDerivedParts(parts){"]
]);
patch('d16zk-project-library.js',[
 ["function make(name){\n return validate({schema:SCHEMA,name:textSafe(name)||tr('Nimetön projekti','Untitled project'),\n  created:new Date().toISOString(),registryVersion:projectStorage.version,state:snapshot()},true);\n}","async function make(name){\n const state=snapshot();\n const assembly=projectStorage.assemblyRoots(state).length?projectStorage.assemblyClosure(state,await window.AstralPrintLibraryD12.readProjectParts(),false):[];\n if(JSON.stringify(state)!==JSON.stringify(snapshot()))throw Error('project-changed-during-save');\n return validate({schema:SCHEMA,name:textSafe(name)||tr('Nimetön projekti','Untitled project'),created:new Date().toISOString(),registryVersion:projectStorage.version,state,resources:{assembly}},true);\n}"],
 ["function saved(name){","async function saved(name){"],
 ["const doc=make(name);","const doc=await make(name);"],
 ["save.onclick=()=>{saved(projectName.value);projectName.value=''};","save.onclick=async()=>{save.disabled=true;try{const r=await saved(projectName.value);if(r.ok)projectName.value='';}finally{save.disabled=false;}};"],
 ["const before=make(tr('Ennen projektin avaamista','Before project opening'));\n projectStorage.restore(doc,RECOVERY,before);","const before=await make(tr('Ennen projektin avaamista','Before project opening'));\n const added=await window.AstralPrintLibraryD12.stageProjectParts(doc.resources.assembly,projectStorage.packPart);\n try{if(JSON.stringify(before.state)!==JSON.stringify(snapshot()))throw Error('project-changed-during-restore');projectStorage.restore(doc,RECOVERY,before);}\n catch(error){try{await window.AstralPrintLibraryD12.rollbackProjectParts(added);}catch(rollback){throw new AggregateError([error,rollback],'project-assembly-rollback-failed');}throw error;}"],
 ["version:'PROJECT-STORE01A',registry:","version:'PROJECT-STORE01B',registry:"]
]);
{
 const path=dir+'d16zk-project-library.js';
 const source=fs.readFileSync(path,'utf8');
 const old='projectStorage.references(doc.state)';
 assert.equal(source.split(old).length,3,'both project preflight call sites');
 const updated=source.replaceAll(old,'projectStorage.references(doc.state,doc.resources.assembly)');
 new vm.Script(updated);fs.writeFileSync(path,updated);
}

// PROJECT-STORE01C: switch the single native project library to IndexedDB.
// Keep legacy localStorage records untouched after one atomic migration.
patch('d16zk-project-library.js',[
 ["function readIndex(){","const packets=("+createProjectPackets.toString()+")(window.indexedDB,localStorage,sessionStorage,!!window.AstralPreviewStorageUI03b?.isolated,readLegacyIndex,PREFIX,RECOVERY,MAX_ITEMS);\nlet restoreBusy=false,renderEpoch=0;\nfunction readLegacyIndex(){"],
 ["const current=readIndex();\n  if(current.length>=MAX_ITEMS)throw Error('library-full');",""],
 ["localStorage.setItem(PREFIX+id,raw);\n  try{localStorage.setItem(INDEX,JSON.stringify({version:1,items:[...current,{id,name:doc.name,created:doc.created}]}));}\n  catch(e){localStorage.removeItem(PREFIX+id);throw e}\n  render();","await packets.add(id,doc);\n  await render();"],
 ["function list(){return readIndex().map(x=>({...x}));}","async function list(){return await packets.list();}"],
 ["function get(id){\n const entry=readIndex().find(x=>x.id===id);\n if(!entry)throw Error('not-found');\n const raw=localStorage.getItem(PREFIX+id);\n if(!raw)throw Error('missing-data');\n const doc=validate(JSON.parse(raw),true);return{...doc,id,name:entry.name};\n}","async function get(id){const {doc,meta}=await packets.get(id);return {...validate(doc,true),id,name:meta.name};}"],
 ["async function atomicRestore(packet){\n const doc=validate(packet);","async function atomicRestore(packet){\n if(restoreBusy)throw Error('project-restore-busy');restoreBusy=true;\n try{const doc=validate(packet);"],
 ["const added=await window.AstralPrintLibraryD12.stageProjectParts(doc.resources.assembly,projectStorage.packPart);\n try{if(JSON.stringify(before.state)!==JSON.stringify(snapshot()))throw Error('project-changed-during-restore');projectStorage.restore(doc,RECOVERY,before);}\n catch(error){try{await window.AstralPrintLibraryD12.rollbackProjectParts(added);}catch(rollback){throw new AggregateError([error,rollback],'project-assembly-rollback-failed');}throw error;}\n return{ok:true,name:doc.name,needsReload:true};","const previousRecovery=await packets.recovery();\n await packets.setRecovery(before);\n let added=[];\n try{added=await window.AstralPrintLibraryD12.stageProjectParts(doc.resources.assembly,projectStorage.packPart);if(JSON.stringify(before.state)!==JSON.stringify(snapshot()))throw Error('project-changed-during-restore');projectStorage.restore(doc);}\n catch(error){const failures=[];try{await window.AstralPrintLibraryD12.rollbackProjectParts(added);}catch(e){failures.push(e);}try{await packets.setRecovery(previousRecovery);}catch(e){failures.push(e);}if(failures.length)throw new AggregateError([error,...failures],'project-restore-rollback-failed');throw error;}\n return{ok:true,name:doc.name,needsReload:true};\n }finally{restoreBusy=false;}"],
 ["const result=await atomicRestore(get(id));","const result=await atomicRestore(await get(id));"],
 ["const raw=localStorage.getItem(RECOVERY);\n  if(!raw)throw Error('no-recovery');\n  return await atomicRestore(validate(JSON.parse(raw),true));","const doc=await packets.recovery();\n  if(!doc)throw Error('no-recovery');\n  return await atomicRestore(validate(doc,true));"],
 ["function remove(id,approved=false){","async function remove(id,approved=false){"],
 ["const items=readIndex();\n  if(!items.some(x=>x.id===id))throw Error('not-found');\n  const next=items.filter(x=>x.id!==id);\n  localStorage.setItem(INDEX,JSON.stringify({version:1,items:next}));\n  localStorage.removeItem(PREFIX+id);\n  render();return{ok:true};","await packets.remove(id);await render();return{ok:true};"],
 ["const doc=validate(packet),cur=readIndex();","const doc=validate(packet);"],
 ["if(cur.length>=MAX_ITEMS)throw Error('library-full');\n  const id=","const id="],
 ["localStorage.setItem(PREFIX+id,JSON.stringify(doc));\n  try{localStorage.setItem(INDEX,JSON.stringify({version:1,items:[...cur,{id,name:doc.name,created:doc.created}]}));}\n  catch(e){localStorage.removeItem(PREFIX+id);throw e}\n  render();return{ok:true,id};","await packets.add(id,doc);await render();return{ok:true,id};"],
 ["function auditProject(value){","async function auditProject(value){"],
 ["const doc=typeof value==='string'?get(value):validate(value);","const doc=typeof value==='string'?await get(value):validate(value);"],
 ["function render(){\n if(!projectList)return;\n projectList.replaceChildren();\n try{\n  const all=readIndex();","async function render(){\n if(!projectList)return;const epoch=++renderEpoch;\n try{\n  const all=await list(),previous=await packets.recovery();\n  if(epoch!==renderEpoch)return;projectList.replaceChildren();"],
 ["const inspect=button(tr('Tarkista','Inspect'));inspect.onclick=()=>{const a=auditProject(x.id);","const inspect=button(tr('Tarkista','Inspect'));inspect.onclick=async()=>{const a=await auditProject(x.id);"],
 ["exp.onclick=()=>{try{downloadPacket(get(x.id));","exp.onclick=async()=>{try{downloadPacket(await get(x.id));"],
 ["if(backup)backup.hidden=!localStorage.getItem(RECOVERY);","if(backup)backup.hidden=!previous;"],
 ["version:'PROJECT-STORE01B',registry:","version:'PROJECT-STORE01C',registry:"]
]);

// MENU-CORE01X: one native project library and one existing clear dialog.
patch('d16zk-project-library.js',[
 ["let restoreBusy=false,renderEpoch=0;","let restoreBusy=false,renderEpoch=0,projectUiBusy=false;\nasync function projectAction(action){if(projectUiBusy)return {ok:false,reason:'project-busy'};projectUiBusy=true;try{return await action();}finally{projectUiBusy=false;}}\nfunction showProject(mode='library'){if(!panel)return false;panel.hidden=false;panel.open=true;void render();if(mode==='save')projectName.focus();return true;}\nasync function clearProject(approved=false,name=null){if(!approved)return {ok:false,reason:'approval-required'};return projectAction(async()=>{try{if(name!==null){const r=await saved(name);if(!r.ok)return r;}const state=Object.fromEntries(KEYS.map(k=>[k,null]));state['astral.3d.draft.02cl.v1']=JSON.stringify({version:1,planes:[{id:1,yaw:-.25,pitch:-.25}],strokes:[]});return await atomicRestore({schema:SCHEMA,registryVersion:projectStorage.version,name:tr('Tyhjä työ','Empty workspace'),created:new Date().toISOString(),state,resources:{threeMF:{},assembly:[]}});}catch(e){return {ok:false,reason:String(e.message)};}});}"],
 ["const r=await saved(projectName.value);","const r=await projectAction(()=>saved(projectName.value));"],
 ["const r=await openProject(x.id,true);","const r=await projectAction(()=>openProject(x.id,true));"],
 ["const r=await recover(true);","const r=await projectAction(()=>recover(true));"],
 ["const result=await importPacket(JSON.parse(await f.text()));","const result=await projectAction(async()=>importPacket(JSON.parse(await f.text())));"],
 ["if(window.confirm(tr('Poistetaanko projekti","if(!projectUiBusy&&window.confirm(tr('Poistetaanko projekti"],
 ["panel.append(body);parent.append(panel);render();","panel.append(body);parent.append(panel);if(window.AstralMenuCorePilot){const close=button(tr('Sulje','Close'));close.id='menu-core01-project-close';close.onclick=()=>{if(!projectUiBusy&&!restoreBusy){panel.hidden=true;panel.open=false;}};body.prepend(close);summary.hidden=true;panel.hidden=true;document.getElementById('stage')?.append(panel);}render();"],
 ["version:'PROJECT-STORE01C',registry:","version:'PROJECT-STORE01C',show:showProject,clear:clearProject,busy:()=>projectUiBusy||restoreBusy,registry:"]
]);
// MENU-CORE02C2: native project lifecycle owns the active title; Save As is unchanged.
patch('d16zk-project-library.js',[
  [
    "let restoreBusy=false,renderEpoch=0,projectUiBusy=false;",
    "let restoreBusy=false,renderEpoch=0,projectUiBusy=false;\nconst workingScope=()=>!!window.AstralMenuCorePilot&&!['astralPreset','rabbitLoad','sharkTest','terrain02'].some(k=>new URLSearchParams(location.search).has(k))&&new URLSearchParams(location.search).get('menuSkin')==='1';\nfunction workingProject(){\n if(!workingScope()){const p=window.AstralPresetWorkspace?.status?.();return p?{id:p.id,name:p.name}:null;}\n try{const p=JSON.parse(localStorage.getItem('astral.menuCore02.activeProject.v1')||'null');return p&&typeof p.id==='string'&&/^[a-z0-9-]{5,44}$/.test(p.id)&&typeof p.name==='string'&&p.name.trim()&&p.name.length<=56?{id:p.id,name:p.name}:null;}catch{return null;}\n}\nasync function newProject(name,approved=false){\n if(!workingScope()||!approved)return {ok:false,reason:'approval-required'};\n if(typeof name!=='string'||!name.trim()||name.trim().length>56)return {ok:false,reason:'invalid-project-name'};\n return projectAction(async()=>{\n  const id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);\n  const state=Object.fromEntries(KEYS.map(k=>[k,null]));state['astral.3d.draft.02cl.v1']=JSON.stringify({version:1,planes:[{id:1,yaw:-.25,pitch:-.25}],strokes:[]});\n  const doc=validate({schema:SCHEMA,registryVersion:projectStorage.version,name:name.trim(),created:new Date().toISOString(),state,resources:{threeMF:{},assembly:[]}});\n  let added=false;\n  try{await packets.add(id,doc);added=true;const r=await atomicRestore(doc,{id,name:doc.name});return {...r,id};}\n  catch(e){if(added){try{await packets.remove(id);}catch{ return {ok:false,reason:'new-project-cleanup-failed'}; }}return {ok:false,reason:String(e.message)};}\n });\n}"
  ],
  [
    "async function atomicRestore(packet){\n if(restoreBusy)",
    "async function atomicRestore(packet,working=undefined){\n if(restoreBusy)"
  ],
  [
    "const before=await make(tr('Ennen projektin avaamista','Before project opening'));\n const previousRecovery=await packets.recovery();",
    "const before=await make(tr('Ennen projektin avaamista','Before project opening'));\n if(workingScope())before.working=workingProject();\n const previousRecovery=await packets.recovery();"
  ],
  [
    "projectStorage.restore(doc);}\n catch(error){const failures=[];",
    "projectStorage.restore(doc,workingScope()?working:undefined);}\n catch(error){const failures=[];"
  ],
  [
    "const result=await atomicRestore(await get(id));",
    "const doc=await get(id);const result=await atomicRestore(doc,workingScope()?{id,name:doc.name}:undefined);"
  ],
  [
    "return await atomicRestore(validate(doc,true));",
    "return await atomicRestore(validate(doc,true),workingScope()?(doc.working??null):undefined);"
  ],
  [
    "name:tr('Tyhjä työ','Empty workspace'),created:new Date().toISOString(),state,resources:{threeMF:{},assembly:[]}});",
    "name:tr('Tyhjä työ','Empty workspace'),created:new Date().toISOString(),state,resources:{threeMF:{},assembly:[]}},workingScope()?null:undefined);"
  ],
  [
    "body.append(save);\n const imp=button",
    "body.append(save);\n if(workingScope()){\n  const start=button(tr('Uusi 3D-projekti','New 3D project'));start.id='menu-core02-new-project';\n  start.onclick=async()=>{const name=projectName.value.trim();if(!name||name.length>56){note('Anna projektin nimi (1–56 merkkiä).','Enter a project name (1–56 characters).',true);return;}if(!window.confirm(tr('Luodaanko uusi tyhjä projekti? Nykyinen työ säilytetään palautuskopiona.','Create a new empty project? Current work will be kept as a recovery copy.')))return;start.disabled=true;try{const r=await newProject(name,true);if(r.ok)location.reload();else note('Projektin luonti epäonnistui: '+r.reason,'Project creation failed: '+r.reason,true);}finally{start.disabled=false;}};\n  body.append(start);\n }\n const imp=button"
  ],
  [
    "version:'PROJECT-STORE01C',show:showProject,clear:clearProject,busy:",
    "version:'PROJECT-STORE01C',working:workingProject,newProject,show:showProject,clear:clearProject,busy:"
  ]
]);
// TEST-DICE01c: optional linear interpolation in the existing native route follower.
// Historical routes remain Hermite curves; no additional animation clock.
patch('routes-d07a.js',[[ 'return {id:raw.id,ownerId:raw.ownerId,points,closed:false};',
 'return {id:raw.id,ownerId:raw.ownerId,points,closed:false,...(raw.interpolation===\'linear\'?{interpolation:\'linear\'}:{})};' ]]);
patch('route-follow-d07b.js',[
 ['function segment(points,index,u){','function segment(points,index,u,linear=false){'],
 ['if(length<EPS)return{point:p.slice(),derivative:[0,0,0]};','if(length<EPS)return{point:p.slice(),derivative:[0,0,0]};\n if(linear)return {point:add(p,mul(sub(q,p),u)),derivative:sub(q,p)};'],
 ['const key=JSON.stringify(points);','const linear=route.interpolation===\'linear\';const key=JSON.stringify([points,linear]);'],
 ['segment(points,i,u).point','segment(points,i,u,linear).point'],
 ['const result={key,id,points,table,length:distance};','const result={key,id,points,table,length:distance,linear};'],
 ['segment(c.points,seg,clamp(u,0,1))','segment(c.points,seg,clamp(u,0,1),c.linear)'],
 ['segment(c.points,Math.max(0,seg-1),.9)','segment(c.points,Math.max(0,seg-1),.9,c.linear)'],
 ['segment(c.points,Math.min(c.points.length-2,seg+1),.1)','segment(c.points,Math.min(c.points.length-2,seg+1),.1,c.linear)'],
 ['segment(c.points,i,u);','segment(c.points,i,u,c.linear);']
]);
patch('02cz-3d.js',[
 ['function pivotOf(entity,base){\n    return center(entity.indices.map(i=>center(base.get(i))));',
  'function pivotOf(entity,base){\n    if(entity.id.startsWith(\'group:n3-dice-\')){const body=entity.indices.find(i=>strokes[i].name===\'dice-body\');if(body!==undefined)return center(base.get(body));}\n    return center(entity.indices.map(i=>center(base.get(i))));']
]);
{
 const window={},document={documentElement:{lang:'fi'}};
 for(const file of ['routes-d07a.js','route-follow-d07b.js'])vm.runInNewContext(fs.readFileSync(dir+file,'utf8'),{window,document});
 const R=window.AstralRoutesD07a,F=window.AstralRouteFollowerD07b,coords=diceFixture().route,times=[0,2,4,6,9,12];
 const route={id:'route:dice',ownerId:'group:n3-dice-test',interpolation:'linear',points:coords.map((xyz,i)=>({id:'p'+(i+1),xyz,at:times[i]}))};
 assert.equal(R.restore([route]),true);assert.equal(R.get(route.id).interpolation,'linear');
 for(let i=0;i<times.length;i++){
  const p=F.sampleTimed(route.id,times[i]).position;assert.ok(p.every((v,k)=>Math.abs(v-coords[i][k])<1e-8));
  if(i<times.length-1){const p=F.sampleTimed(route.id,(times[i]+times[i+1])/2).position;assert.ok(p.every((v,k)=>Math.abs(v-(coords[i][k]+coords[i+1][k])/2)<1e-8));}
 }
 const curved={...route};delete curved.interpolation;assert.equal(R.restore([curved]),true);assert.equal(R.get(route.id).interpolation,undefined);
 assert.ok(F.sampleTimed(route.id,1).position.some((v,k)=>Math.abs(v-(coords[0][k]+coords[1][k])/2)>1e-5),'legacy curve changed or cache not invalidated');
 console.log('TEST-DICE01c PASS native linear timed XYZ samples and unchanged legacy curve mode');
}

// TEST-DICE01d: optional rigid pose keys in the existing animation entry.
// Old entries have no poseKeys and retain their original route and section behavior.
patch('route-follow-d07b.js',[
 ['function hasRoute(entry){',"function cleanPoseKeys(raw){\n if(!Array.isArray(raw)||raw.length<2||raw.length>32)return null;\n let prior=-1;const out=[];\n for(const k of raw){\n  if(!k||!Number.isFinite(k.at)||k.at<0||k.at>120||k.at<=prior||!valid(k.rotation)||k.rotation.some(v=>Math.abs(v)>180)||!Number.isFinite(k.scale)||k.scale<.25||k.scale>3)return null;\n  out.push({at:k.at,rotation:k.rotation.slice(),scale:k.scale});prior=k.at;\n }\n return out[0].at===0?out:null;\n}\nfunction samplePoseKeys(raw,time){\n const keys=cleanPoseKeys(raw);if(!keys||!Number.isFinite(time))return null;\n const t=clamp(time,0,keys.at(-1).at);\n let i=0;while(i<keys.length-2&&keys[i+1].at<t)i++;\n const a=keys[i],b=keys[i+1],u=clamp((t-a.at)/(b.at-a.at),0,1);\n return {rotation:a.rotation.map((v,k)=>v+(b.rotation[k]-v)*u),scale:a.scale+(b.scale-a.scale)*u};\n}\nfunction hasRoute(entry){"],
 ['sampleTimed,cacheSize:', 'sampleTimed,cleanPoseKeys,samplePoseKeys,cacheSize:']
]);
patch('animator-d05a.js',[
 ['turnWithPath:e.turnWithPath!==false,','turnWithPath:e.turnWithPath!==false,...(window.AstralRouteFollowerD07b?.cleanPoseKeys?.(e.poseKeys)?{poseKeys:window.AstralRouteFollowerD07b.cleanPoseKeys(e.poseKeys)}:{}),']
]);
patch('02cz-3d.js',[
 ["const groundFrame=window.AstralPreviewStorageUI03b?.isolated===true&&window.AstralRabbitTerrainMode",
  "const rigidPose=entry.turnWithPath===false?window.AstralRouteFollowerD07b?.samplePoseKeys?.(entry.poseKeys,globalTime):null;\n      const rigidRoute=rigidPose?window.AstralRouteFollowerD07b?.frame?.(entry,globalTime,pivot):null;\n      const rigidWorld=rigidRoute?q=>rigidRoute.world(positionPoint(q.map((v,k)=>pivot[k]+(v-pivot[k])*rigidPose.scale),pivot,{rotation:rigidPose.rotation,position:[0,0,0]})):null;\n      const groundFrame=window.AstralPreviewStorageUI03b?.isolated===true&&window.AstralRabbitTerrainMode"],
 ["strokes[idx].points=groundFrame?.[partIndex]??p.points.map(q=>\n          dragonTransform?",
  "strokes[idx].points=groundFrame?.[partIndex]??p.points.map(q=>\n          rigidWorld?rigidWorld(q):dragonTransform?"]
]);
{
 const window={},document={documentElement:{lang:'fi'}};
 vm.runInNewContext(fs.readFileSync(dir+'route-follow-d07b.js','utf8'),{window,document});
 const F=window.AstralRouteFollowerD07b;
 const keys=[{at:0,rotation:[0,0,0],scale:1},{at:2,rotation:[90,0,0],scale:1.5}];
 assert.equal(F.samplePoseKeys(keys,1).rotation[0],45);assert.equal(F.samplePoseKeys(keys,1).scale,1.25);
 assert.equal(F.samplePoseKeys(keys,100).scale,1.5);
 assert.equal(F.cleanPoseKeys([{...keys[0],scale:0},keys[1]]),null);
 assert.equal(F.cleanPoseKeys([keys[0],{...keys[1],at:0}]),null);
 assert.equal(F.samplePoseKeys(undefined,1),null);
 console.log('TEST-DICE01d PASS native pose key interpolation and legacy absence');
}

// TEST-DICE01b: persist a named working copy through the existing packet store.
// The generated template is immutable data, not a second geometry engine.
{
 const template=JSON.stringify(diceFixture().strokes),route=JSON.stringify(diceFixture().route);
 const approved=JSON.parse(fs.readFileSync(new URL('./dice-dual-approved.json',import.meta.url),'utf8'));
 const savedDraft=JSON.parse(approved.state['astral.3d.draft.02cl.v1']),savedScene=JSON.parse(approved.state['astral.animation.scene.d05a.v1']);
 assert.equal(savedDraft.strokes.length,67);assert.equal(savedScene.entries.length,2);assert.equal(savedScene.routes.length,2);assert.equal(savedScene.timeline.sections.reduce((n,s)=>n+s.duration,0),30);
 console.log('DICE-DUAL-PRESET01 approved saved packet validated');
 const init=`async function openDualDicePreset(){
  const identity=window.AstralPresetWorkspace?.status?.();
  if(window.AstralPresetScope!=='dice-dual'||!window.AstralPreviewStorageUI03b?.isolated||identity?.preset!=='dice-dual')return {ok:false,reason:'isolated-dual-dice-required'};
  return projectAction(async()=>{
   try{
    const board=window.AstralBoard3D?.getStatus?.(),scene=window.AstralAnimator?.scene?.();
    if((await packets.list()).some(p=>p.id===identity.id)){
     if(board?.active&&board.loaded&&!board.strokes&&!scene?.entries?.length&&!board.saveError)return await atomicRestore(await get(identity.id));
     return {ok:true,existing:true};
    }
    if(!board?.active||!board.loaded||board.strokes||scene?.entries?.length||board.saveError)return {ok:false,reason:'dice-workspace-not-empty'};
    const doc=validate({...${JSON.stringify(approved)},name:identity.name});
    let added=false;
    try{await packets.add(identity.id,doc);added=true;return await atomicRestore(doc);}
    catch(e){if(added){try{await packets.remove(identity.id);}catch{return {ok:false,reason:'dual-dice-cleanup-failed'};}}return {ok:false,reason:String(e.message)};}
   }catch(e){return {ok:false,reason:String(e.message)};}
  });
 }
 async function openDicePreset(){
  const identity=window.AstralPresetWorkspace?.status?.();
  if(window.AstralPresetScope!=='dice'||!window.AstralPreviewStorageUI03b?.isolated||identity?.preset!=='dice')return {ok:false,reason:'isolated-dice-required'};
  return projectAction(async()=>{
   try{
    if((await packets.list()).some(p=>p.id===identity.id))return {ok:true,existing:true};
    const board=window.AstralBoard3D?.getStatus?.(),scene=window.AstralAnimator?.scene?.();
    if(!board?.active||!board.loaded||board.strokes||scene?.entries?.length||board.saveError)return {ok:false,reason:'dice-workspace-not-empty'};
    const group='n3-dice-'+identity.id;
    const coords=${route},times=[0,2,4,6,9,12];
    const strokes=${template}.map((item,i)=>({...item,points:item.points.map(p=>p.map((v,k)=>v+coords[0][k])),_n3:group,sourceId:group+'-'+i,actorName:identity.name}));
    const state=Object.fromEntries(KEYS.map(k=>[k,null]));
    state['astral.3d.draft.02cl.v1']=JSON.stringify({version:1,planes:[{id:1,yaw:-.25,pitch:-.25}],strokes});
    const actorId='group:'+group,routeId='route:dice',poseKeys=[{"at":0,"rotation":[0,0,0],"scale":1},{"at":12,"rotation":[0,0,0],"scale":1},{"at":14,"rotation":[90,0,0],"scale":1},{"at":15,"rotation":[0,0,0],"scale":1},{"at":16,"rotation":[0,90,0],"scale":1},{"at":17,"rotation":[0,0,0],"scale":1},{"at":18,"rotation":[0,0,90],"scale":1},{"at":19,"rotation":[0,0,0],"scale":1},{"at":21,"rotation":[45,45,45],"scale":1},{"at":24,"rotation":[0,0,0],"scale":1},{"at":26,"rotation":[0,0,0],"scale":1.5},{"at":28,"rotation":[0,0,0],"scale":0.5},{"at":30,"rotation":[0,0,0],"scale":1}];
    state['astral.animation.scene.d05a.v1']=JSON.stringify({version:1,entries:[{id:actorId,clip:'idle',start:0,position:[0,0,0],rotation:[0,0,0],scale:1,motion:{enabled:false},layers:[],routeId,followRoute:true,routeSeconds:12,turnWithPath:false,poseKeys}],objects:[],routes:[{id:routeId,ownerId:actorId,interpolation:'linear',points:coords.map((xyz,i)=>({id:'p'+(i+1),xyz,anchor:null,at:times[i]})),closed:false}],timeline:{version:1,sections:[{id:'dice-route',name:tr('XYZ-reitti','XYZ route'),duration:12,events:[]},{id:'dice-rotation',name:tr('XYZ-kierto','XYZ rotation'),duration:12,events:[]},{id:'dice-scale',name:tr('Mittakaava','Scale'),duration:6,events:[]}]},circus:null});
    const doc=validate({schema:SCHEMA,registryVersion:projectStorage.version,name:identity.name,created:new Date().toISOString(),state,resources:{threeMF:{},assembly:[]}});
    let added=false;
    try{await packets.add(identity.id,doc);added=true;return await atomicRestore(doc);}
    catch(e){if(added){try{await packets.remove(identity.id);}catch{return {ok:false,reason:'dice-cleanup-failed'};}}return {ok:false,reason:String(e.message)};}
   }catch(e){return {ok:false,reason:String(e.message)};}
  });
 }
 `;
 patch('d16zk-project-library.js',[
  ['async function newProject(name,approved=false){',init+'async function newProject(name,approved=false){'],
  ["working:workingProject,newProject,show:showProject","working:workingProject,newProject,openDicePreset,openDualDicePreset,show:showProject"]
 ]);
}
patch('k04h-template.js',[
 ["function clear(saveName){","function clear(saveName){\n if(window.AstralMenuCorePilot){const lib=window.AstralProjectLibraryD16ZK;if(!lib||lib.busy())return false;for(const b of modal.querySelectorAll('button'))b.disabled=true;void lib.clear(true,saveName).then(r=>{if(r.ok){modal.close();location.reload();}else say(tr('Tyhjennys peruttiin: ','Clear aborted: ')+r.reason);}).finally(()=>{for(const b of modal.querySelectorAll('button'))b.disabled=false;});return true;}"],
 ["modal.querySelector('#k054-restore').hidden=!localStorage.getItem(BACK);","modal.querySelector('#k054-restore').hidden=!!window.AstralMenuCorePilot||!localStorage.getItem(BACK);"],
 ["modal.append(header,note,name,actions,status);","if(window.AstralMenuCorePilot){header.textContent=tr('Tyhjennä projekti','Clear project');note.textContent=tr('Koko aktiivinen projekti tyhjennetään. Palautuskopio tallennetaan aina ensin. Nimetyt projektit ja osakirjasto säilyvät.','The active project is cleared. A recovery copy is always saved first. Named projects and the parts library remain.');modal.querySelector?.('#k054-save');actions.querySelector('#k054-save').textContent=tr('Tallenna nimetty projekti ja tyhjennä','Save named project and clear');actions.querySelector('#k054-skip').textContent=tr('Tyhjennä · säilytä palautuskopio','Clear · keep recovery copy');}modal.append(header,note,name,actions,status);"]
]);

// MENU-CORE01W: existing browser file chooser and exact mesh importer; isolate the pilot print library too.
patch('02cz-3d.js',[
 ["const req=indexedDB.open('astral.puzzle.parts.v1',1);","const req=indexedDB.open(window.AstralMenuCorePilot?'astral.puzzle.parts.menuCore01.v1':'astral.puzzle.parts.v1',1);"],
 ["d12File.accept='.3mf';d12File.hidden=true;","d12File.accept='.3mf';d12File.hidden=true;if(window.AstralMenuCorePilot)d12File.id='menu-core01-3mf-file';"],
 ["d12Import.addEventListener('click',()=>d12File.click());","let menu3mfBusy=false,menu3mfResult=null;\n if(window.AstralMenuCorePilot)window.AstralMenuImport3MF=Object.freeze({status:()=>({busy:menu3mfBusy,result:menu3mfResult})});\n d12Import.addEventListener('click',()=>{if(!menu3mfBusy){menu3mfResult=null;d12File.click();}});"],
 ["const file=d12File.files?.[0];if(file)await window.Astral3MFD12?.importFile?.(file);\n  d12File.value='';","const file=d12File.files?.[0];\n  if(window.AstralMenuCorePilot&&file){\n   if(menu3mfBusy)return;menu3mfBusy=true;menu3mfResult=null;\n   try{menu3mfResult=await window.Astral3MFD12?.importFile?.(file)||{ok:false};}catch(_){menu3mfResult={ok:false};}finally{menu3mfBusy=false;d12File.value='';}\n   return;\n  }\n  if(file)await window.Astral3MFD12?.importFile?.(file);d12File.value='';"]
]);
// FULLSCREEN01a: returning from D16D to editing changes the view only.
// Preserve the native listener; playback is explicitly controlled by the existing animator.
assert.ok(fs.readFileSync(dir+'presentation-d16d.js','utf8').includes("edit.addEventListener('click',()=>setPresent(false));"),'FULLSCREEN01a native view-only return');
// FULLSCREEN01b: both native transports reset the same animator/clock.
// No second timer, no geometry mutation, no new project or menu owner.
patch('animator-d05a.js',[[`playButton.onclick=togglePlay;player.append(playButton);`,`playButton.onclick=togglePlay;player.append(playButton);
 if(window.AstralMenuCorePilot){
  const halt=button('■ Pysäytä','■ Stop');halt.id='astral-anim-stop';
  halt.setAttribute('aria-label',tr('Pysäytä','Stop'));halt.title=tr('Pysäytä ja palaa alkuun','Stop and return to start');
  halt.onclick=()=>window.AstralAnimator.previewAt(0);player.append(halt);
  player.style.flexWrap='wrap';
 }`]]);
patch('presentation-d16d.js',[[`mini.append(play,range,clock,edit);board.append(open,mini);`,`mini.append(play,range,clock,edit);
 if(window.AstralMenuCorePilot){
  const halt=document.createElement('button');halt.id='astral-d16d-stop';halt.type='button';
  halt.textContent=tr('■ Pysäytä','■ Stop');halt.setAttribute('aria-label',tr('Pysäytä','Stop'));
  halt.title=tr('Pysäytä ja palaa alkuun','Stop and return to start');
  halt.onclick=()=>{animator()?.previewAt?.(0);sync(true);};
  mini.insertBefore(halt,range);mini.style.flexWrap='wrap';
 }
 board.append(open,mini);`]]);

// MENU-CORE01P: existing light panel stays bound to its original native controls.
patch('daynight-d14i.js',[["wrap.append(btn,panel);return true;","wrap.append(btn,panel);if(window.AstralMenuCorePilot)document.getElementById('stage')?.append(panel);return true;"]]);
patch('ui01c.js',[["(()=>{'use strict';","(()=>{'use strict';\nif(window.AstralMenuCorePilot){const boot=function installMenuCorePilot(){\n const $=id=>document.getElementById(id),P=window.AstralQuickPolicyUI02a;\n if(!P?.menuTransition||$('menu-core01-bar'))return;\n const en=document.documentElement.lang==='en',tr=(fi,enText)=>en?enText:fi,label=r=>en?r.en:r.fi;\n const stage=$('stage');if(!stage)return;\n document.body.classList.add('menu-core01-pilot');\n const el=(tag,id,txt)=>{const e=document.createElement(tag);if(id)e.id=id;if(txt)e.textContent=txt;return e};\n const button=(id,txt,fn)=>{const b=el('button',id,txt);b.type='button';b.onclick=fn;return b};\n const fullscreenRoot=document.documentElement;\n const fullscreenClose=button('menu-core02-fullscreen-close',tr('Sulje','Close'),()=>{if(document.fullscreenElement===fullscreenRoot&&typeof document.exitFullscreen==='function'){try{Promise.resolve(document.exitFullscreen()).catch(fullscreenError);}catch{fullscreenError();}}});\n fullscreenClose.setAttribute('aria-label',tr('Sulje kokonäyttö','Exit fullscreen'));\n fullscreenClose.title=tr('Sulje kokonäyttö','Exit fullscreen');\n fullscreenClose.style.cssText='position:fixed;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));z-index:2147483647;min-width:44px;min-height:44px;padding:6px 12px;border:1px solid #d5bd85;border-radius:8px;background:#193451;color:#fff4d8;font:600 13px system-ui;touch-action:manipulation';\n fullscreenClose.hidden=true;document.body.append(fullscreenClose);\n function syncFullscreen(){fullscreenClose.hidden=document.fullscreenElement!==fullscreenRoot;}\n function fullscreenError(){syncFullscreen();message(tr('Kokonäyttö ei ole käytettävissä. Normaali työtila säilyy.','Fullscreen unavailable. The normal workspace remains available.'));}\n function enterFullscreen(){if(document.fullscreenElement===fullscreenRoot)return true;if(document.fullscreenElement||!document.fullscreenEnabled||typeof fullscreenRoot.requestFullscreen!=='function')return false;try{Promise.resolve(fullscreenRoot.requestFullscreen()).catch(fullscreenError);return true;}catch{fullscreenError();return false;}}\n document.addEventListener('fullscreenchange',syncFullscreen);document.addEventListener('fullscreenerror',fullscreenError);syncFullscreen();\n const bar=el('nav','menu-core01-bar');bar.setAttribute('aria-label',tr('Päävalikko','Main menu'));\n const panel=el('dialog','menu-core01-panel');panel.setAttribute('aria-labelledby','menu-core01-heading');\n const head=el('div','menu-core01-head'),heading=el('strong','menu-core01-heading'),close=button('menu-core01-close',tr('Sulje','Close'),()=>navigate({type:'close'}));\n head.append(heading,close);\n const list=el('div','menu-core01-actions'),info=el('p','menu-core01-info');\n info.setAttribute('role','status');\n const stateLabel=el('div','menu-core01-state');stateLabel.setAttribute('role','status');\n const done=button('menu-core01-done',tr('Valmis · Kamera','Done · Camera'),()=>{\n  if(transaction())return message(tr('Viimeistele keskeneräinen toiminto ensin.','Finish the active operation first.'));\n  window.AstralK055PSelection?.cancel?.();releaseView();window.AstralActorUiCamera01?.idle?.();refreshState();\n });\n const shortLandscape=matchMedia('(orientation:landscape) and (max-height:600px)');\n let layoutPreference='initial',uiOwner='canvas';\n const gatedCanvases=new Map();\n // A neutral hit surface, derived from the same owner, not a second canvas\n // or UI controller. Higher legacy controls remain directly interactive.\n const guard=el('div','menu-core01-input-guard');\n guard.setAttribute('aria-hidden','true');\n $('board-wrap')?.append(guard);\n for(const type of ['pointerdown','pointermove','pointerup','pointercancel','click','wheel'])\n  guard.addEventListener(type,e=>{if(e.cancelable)e.preventDefault();e.stopPropagation();},{passive:false});\n const legacy=button('menu-core01-legacy-toggle',tr('Vanhat työkalut','Legacy tools'),()=>{\n  if(nativeInput()?.drawArmed||transaction()||context().modalOpen||nativeScene()?.enabled||state.panel)return;\n  layoutPreference=layoutPreference==='canvas'?'legacy':'canvas';refreshState();\n });\n legacy.setAttribute('aria-pressed','false');\n const statusBar=el('div','menu-core01-status');\n let quickExpanded=false,lastDraw='edit.draw';\n const quick=el('nav','menu-core02-quick');quick.hidden=true;quick.setAttribute('aria-label',tr('Piirtotyökalut','Drawing tools'));\n const quickToggle=button('menu-core02-quick-toggle',tr('Työkalut','Tools'),()=>{quickExpanded=!quickExpanded;refreshState();});\n quickToggle.hidden=true;quickToggle.setAttribute('aria-controls',quick.id);quickToggle.setAttribute('aria-expanded','false');\n for(const [id,fi,english] of [['draw','Piirrä','Draw'],['edit.erase','Pyyhi','Erase'],['edit.undo','Kumoa','Undo'],['edit.redo','Toista','Redo'],['camera.free','Kamera','Camera']]){\n  const b=button(null,tr(fi,english),()=>execute(id==='draw'?lastDraw:id));b.dataset.quickCommand=id;quick.append(b);\n }\n statusBar.append(stateLabel,quickToggle,legacy,done);\n panel.append(head,list,info);document.body.append(bar,panel);\n bar.before(quick,statusBar);\n let state={panel:null,group:null},stageInertBefore=null,activeHeader=null,configuringHeader=false;\n const headerRoots={left:'edit',title:'project',right:'presets',structure:'edit',views:'camera'};\n const headerDefaults={left:['edit.draw','edit.erase','edit.undo','edit.redo','camera.free'],title:['project.library','project.save','project.import','project.recover','project.clear','presets.library','camera.fullscreen'],right:['presets.library','camera.views','animate.workspace'],structure:['edit.select','edit.group','edit.transform','edit.joints','edit.explode','models.library'],views:[]};\n // CMD-DESC01: descriptive metadata for existing registry IDs only; no command handlers.\n const descriptions=Object.freeze({\n  'camera.fullscreen':[\"Avaa selaimen kokonäyttö. Sulje palauttaa näkymän muuttamatta projektia tai toistoa.\",\"Enter browser fullscreen. Close returns to the view without changing the project or playback.\"],\n  'camera.free':[\"Siirry vapaaseen kameraohjaukseen.\",\"Switch to free camera control.\"],\n  'camera.views':[\"Avaa nykyiset kameran katselusuunnat.\",\"Open the current camera view controls.\"],\n  'camera.find':[\"Avaa kohteen etsimisen ja seuraamisen valinnat.\",\"Open subject finding and following controls.\"],\n  'camera.zoomIn':[\"Lähennä nykyistä näkymää.\",\"Zoom in on the current view.\"],\n  'camera.zoomOut':[\"Loitonna nykyistä näkymää.\",\"Zoom out from the current view.\"],\n  'camera.reset':[\"Palauta kameran oletusnäkymä.\",\"Reset the camera to its default view.\"],\n  'camera.gyro':[\"Ohjaa kameraa laitteen liikeanturilla, jos tuettu.\",\"Control the camera using device motion if supported.\"],\n  'camera.eyes':[\"Avaa hahmon silmin katsomisen valinnat.\",\"Open character point-of-view controls.\"],\n  'edit.draw':[\"Aktivoi piirto nykyisellä työkalulla.\",\"Activate drawing with the current tool.\"],\n  'edit.free':[\"Piirrä vapaa viiva XYZ-työtilaan.\",\"Draw a freehand line in XYZ space.\"],\n  'edit.line':[\"Piirrä suora XYZ-viiva.\",\"Draw a straight XYZ line.\"],\n  'edit.erase':[\"Aktivoi pyyhekumi.\",\"Activate the eraser.\"],\n  'edit.undo':[\"Kumoa viimeisin kumottavissa oleva muutos.\",\"Undo the last undoable edit.\"],\n  'edit.redo':[\"Palauta viimeisin kumottu muutos.\",\"Redo the last undone edit.\"],\n  'edit.native':[\"Avaa nykyiset tarkemmat piirtotyökalut.\",\"Open the existing advanced drawing tools.\"],\n  'edit.light':[\"Avaa valaistuksen asetukset.\",\"Open lighting settings.\"],\n  'edit.select':[\"Aktivoi objektin valinta kosketuksella.\",\"Activate object selection by touch.\"],\n  'edit.group':[\"Avaa objektien ryhmittely.\",\"Open object grouping.\"],\n  'edit.magnet':[\"Valitse XYZ-magneettipisteet.\",\"Select XYZ snap points.\"],\n  'edit.transform':[\"Avaa objektien siirron, kierron ja koon säädöt.\",\"Open object movement, rotation and size controls.\"],\n  'edit.joints':[\"Avaa nivelten muokkaustyökalut.\",\"Open joint editing tools.\"],\n  'edit.explode':[\"Avaa osien hajotusnäkymän työkalut.\",\"Open exploded-view tools.\"],\n  'models.library':[\"Avaa käytettävissä olevat mallit.\",\"Open available models.\"],\n  'models.rooms':[\"Avaa rakennusten ja huoneiden valinnat.\",\"Open building and room choices.\"],\n  'models.outfits':[\"Avaa hahmojen asujen asetukset.\",\"Open character outfit controls.\"],\n  'models.import3mf':[\"Tuo 3MF-malli tiedostosta.\",\"Import a 3MF model from a file.\"],\n  'animate.workspace':[\"Avaa tai sulje animaatiotyötila.\",\"Open or close the animation workspace.\"],\n  'animate.tracks':[\"Avaa animaatioraitojen työkalut.\",\"Open animation track tools.\"],\n  'animate.sequence':[\"Avaa animaatiojaksojen järjestely.\",\"Open animation sequence arrangement.\"],\n  'animate.route':[\"Avaa reittityötila. Valitse hahmo ja reitin piirto ennen hahmon vapaan XYZ-reitin piirtämistä.\",\"Open the route workspace. Select a character and route drawing before drawing its free XYZ route.\"],\n  'animate.browser':[\"Avaa animaatioiden valinnat.\",\"Open animation choices.\"],\n  'animate.presentation':[\"Avaa animaation esitysnäkymä.\",\"Open the animation presentation view.\"],\n  'presets.library':[\"Avaa esiasetusten ja testikohtausten valinnat.\",\"Open presets and test scene choices.\"],\n  'project.library':[\"Avaa tallennetut projektit.\",\"Open saved projects.\"],\n  'project.save':[\"Avaa projektin tallennus.\",\"Open project saving.\"],\n  'project.import':[\"Avaa projektitiedoston tuonti.\",\"Open project file import.\"],\n  'project.recover':[\"Avaa palautustoiminto, jos palautettavaa on.\",\"Open recovery if a recovery copy is available.\"],\n  'project.clear':[\"Avaa työtilan tyhjennyksen vahvistus.\",\"Open confirmation for clearing the workspace.\"],\n });\n const description=id=>{const d=descriptions[id];return P.menuCommand(id)&&d?tr(d[0],d[1]):'';};\n let headerPrefs={};\n try{const p=JSON.parse(localStorage.getItem('astral.menuCore02.header.v1')||'{}');if(p&&typeof p==='object'&&!Array.isArray(p))headerPrefs=p;}catch{}\n function headerCommands(slot){const a=headerPrefs[slot];return Array.isArray(a)?[...new Set(a.filter(id=>typeof id==='string'&&P.menuCommand(id)&&description(id)))].slice(0,Object.values(supported).flat().length):headerDefaults[slot].slice();}\n const cleanName=v=>typeof v==='string'?Array.from(v.trim().replace(/\\s+/g,' ')).slice(0,32).join(''):'';\n function headerName(slot,id){return cleanName(headerPrefs.names?.[slot]?.[id]);}\n function saveHeader(ids,names=null){\n  const kept={};for(const id of ids){const n=cleanName(names===null?headerName(activeHeader,id):names[id]);if(n)kept[id]=n;}\n  const next={...headerPrefs,[activeHeader]:ids.slice(),names:{...headerPrefs.names,[activeHeader]:kept}};\n  try{localStorage.setItem('astral.menuCore02.header.v1',JSON.stringify(next));headerPrefs=next;return true;}catch{message(tr('Asetusten tallennus epäonnistui.','Settings could not be saved.'));return false;}\n }\n function renameHeader(id,value){const ids=headerCommands(activeHeader),names=Object.fromEntries(ids.map(k=>[k,headerName(activeHeader,k)]));names[id]=cleanName(value);return saveHeader(ids,names);}\n function commandBlockReason(id){if(!adapter(id))return tr('Toiminto ei ole saatavilla tässä tilassa.','Action unavailable in this state.');if(!P.menuCommandPermission(id,{...context(),targetReady:true}).ok)return tr('Viimeistele aktiivinen toiminto tai pysäytä toisto.','Finish the active operation or pause playback.');return '';}\n function openHeader(slot,configure=false){\n  if(!Object.hasOwn(headerRoots,slot)||!window.AstralMenuCore02Skin?.status().active||!['canvas','native-tool'].includes(uiOwner))return;\n  navigate({type:'toggle',root:headerRoots[slot],headerSlot:slot,configureHeader:configure});\n }\n function blockStage(block){\n  if(block&&stageInertBefore===null){stageInertBefore=stage.inert;stage.inert=true;}\n  else if(!block&&stageInertBefore!==null){stage.inert=stageInertBefore;stageInertBefore=null;}\n }\n function gateCanvases(block){\n  for(const id of ['astral-3d-canvas','k04w-canvas']){\n   const node=$(id);if(!node)continue;\n   if(block&&!gatedCanvases.has(node)){gatedCanvases.set(node,node.inert);node.inert=true;}\n  }\n  for(const [node,previous] of gatedCanvases){\n   if(!block||!node.isConnected){node.inert=previous;gatedCanvases.delete(node);}\n  }\n }\n const supported={camera:['camera.free','camera.views','camera.find','camera.zoomIn','camera.zoomOut','camera.reset','camera.gyro','camera.eyes','camera.fullscreen'],edit:['edit.draw','edit.free','edit.line','edit.erase','edit.undo','edit.redo','edit.native','edit.light','edit.select','edit.group','edit.magnet','edit.transform','edit.joints','edit.explode'],models:['models.library','models.rooms','models.outfits','models.import3mf'],animate:['animate.workspace','animate.tracks','animate.sequence','animate.route','animate.browser','animate.presentation'],presets:['presets.library'],project:['project.library','project.save','project.import','project.recover','project.clear']};\n const handoffs=new Set(['presets.library','models.library','models.rooms','models.outfits','animate.workspace','animate.tracks','animate.sequence','animate.route','animate.browser','animate.presentation','camera.views','camera.find','camera.eyes','edit.native','edit.light','edit.select','edit.group','edit.magnet','edit.transform','edit.joints','edit.explode']);\n const nativeLibraries=[['astral-d16s-toggle','astral-d16s-panel'],['astral-d16r-toggle','astral-d16r-panel'],['astral-architect-toggle-d14n','astral-architect-panel-d14n'],['astral-viewer-quick-d14f','astral-viewer-drawer-d14f'],['cz-tools','cz-panel'],['astral-light-quick-d14i','astral-light-panel-d14i'],['menu-core01-project-close','astral-d16zk-project-library']];\n function openNativeLibrary(){return nativeLibraries.find(([,id])=>{const el=$(id);return el&&!el.hidden;})||null;}\n function closeNativeLibraries(){\n  for(const [toggle,id] of nativeLibraries){const el=$(id);if(el&&!el.hidden){$(toggle)?.click();if(!el.hidden)return false;}}\n  return true;\n }\n const nativeInput=()=>window.AstralActorUiCamera01?.status?.();\n const nativeScene=()=>window.AstralAnimator?.scene?.();\n function transaction(){\n  const s=nativeInput(),group=window.AstralN3Group?.getStatus?.().mode;\n  return !!(window.AstralProjectLibraryD16ZK?.busy?.()||window.AstralMenuImport3MF?.status?.().busy||s?.strokeInProgress||s?.placement||window.AstralK055NScene?.status?.().active||window.AstralK055MScene?.status?.().previewActive||window.AstralGestureD07e?.status?.().armed||window.AstralJointD07f?.status?.().armed||(group&&group!=='off')||(s?.routeMode&&s.routeMode!=='camera'));\n }\n const toolPanelMode=()=>{const p=$('k055g-panel'),mode=window.AstralToolMode?.getMode?.();return p&&!p.hidden&&['joints','explode'].includes(mode)?mode:null;};\n const followingView=()=>['eyes','follow'].includes(window.AstralViewModesD14A?.mode?.());\n function releaseView(){if(followingView())window.AstralViewModesD14A.setMode('free');}\n const pickArmed=()=>!!window.AstralK055PSelection?.status?.().armed;\n const magnetPicking=()=>!!window.AstralChalkboardB13A?.state?.().selecting;\n function context(){return {transaction:transaction()||pickArmed()||magnetPicking(),modalOpen:[...document.querySelectorAll('dialog[open]')].some(e=>e!==panel),playing:!!nativeScene()?.playing};}\n function message(txt){info.textContent=txt;stateLabel.textContent=txt;}\n function refreshState(){\n  const s=nativeInput(),board=window.AstralBoard3D?.getStatus?.();\n  const editing=!!s?.drawArmed,picking=pickArmed(),magnet=magnetPicking(),gyro=window.AstralMenuGyro?.status?.(),sensor=!!(gyro?.enabled||gyro?.pending),following=followingView();\n  document.body.classList.toggle('menu-core01-drawing',editing);\n  // UI ownership is distinct from the existing native tool ownership.\n  const scene=!!nativeScene()?.enabled,busy=transaction(),explicit=!!s?.explicitOwner,presenting=!!window.AstralPresentationD16D?.status?.().presenting;\n  const modal=context().modalOpen,active=!!board?.active,nativeLibrary=openNativeLibrary(),toolPanel=toolPanelMode();\n  const skinReady=!!window.AstralMenuCore02Skin,legacyAllowed=shortLandscape.matches||skinReady;\n  if(skinReady&&layoutPreference==='initial')layoutPreference='canvas';\n  if(layoutPreference==='legacy'&&(!legacyAllowed||!active||editing||busy||explicit||scene))\n   layoutPreference='canvas';\n  const selector=legacyAllowed&&active&&layoutPreference==='legacy';\n  const previousOwner=uiOwner;\n  uiOwner=modal?'native-modal':presenting?'native-presentation':state.panel?'shared-panel':nativeLibrary?'native-panel':toolPanel?'native-tool-panel':selector?'legacy-selector':\n   (scene?'native-workspace':editing||busy||explicit?'native-tool':'canvas');\n  const focused=shortLandscape.matches&&active&&(editing||picking||magnet||(layoutPreference==='canvas'&&!scene&&!busy&&!explicit));\n  document.body.classList.toggle('menu-core01-canvas-focus',focused);\n  document.body.dataset.menuCore01Owner=uiOwner;\n  gateCanvases(selector||!!nativeLibrary||toolPanel==='explode'||!!window.AstralProjectLibraryD16ZK?.busy?.()||!!window.AstralMenuImport3MF?.status?.().busy);\n  if(previousOwner!==uiOwner){window.AstralK055L?.layout?.();window.AstralK055K?.layout?.();}\n  legacy.hidden=!legacyAllowed||scene||!active;\n  legacy.disabled=editing||busy||explicit||modal||!!state.panel||!!nativeLibrary||!!toolPanel;\n  legacy.setAttribute('aria-pressed',String(skinReady?selector:!focused));\n  const labels={free:tr('Vapaa piirto','Freehand'),line:tr('Suora viiva','Straight line'),erase:tr('Pyyhekumi','Eraser')};\n  const routeLabels={draw:tr('Reitti · Piirrä','Route · Draw'),point:tr('Reitti · Piste','Route · Point'),edit:tr('Reitti · Muokkaa','Route · Edit')};\n  const imp=window.AstralMenuImport3MF?.status?.();\n  const text=imp?.busy?tr('Tuodaan 3MF-mallia…','Importing 3MF…'):routeLabels[s?.routeMode]||(sensor?tr(gyro.pending?'Gyroskoopin lupa':'Gyroskooppi',gyro.pending?'Gyroscope permission':'Gyroscope'):magnet?tr('Valitse magneettipiste','Pick magnetic point'):picking?tr('Valitse kohde','Pick object'):editing?(labels[board?.shapeTool]||tr('Piirto','Drawing')):following?tr('Hahmon näkökulma','Character view'):imp?.result?tr(imp.result.ok?'3MF tuotu':'3MF-tuonti epäonnistui',imp.result.ok?'3MF imported':'3MF import failed'):tr('Kamera','Camera'));\n  if(stateLabel.textContent!==text)stateLabel.textContent=text;\n  if(done.hidden===(editing||picking||magnet||sensor||following))done.hidden=!(editing||picking||magnet||sensor||following);\n  const blocked=!board?.active||!board?.loaded;\n  const title=$('menu-core02-title'),working=window.AstralProjectLibraryD16ZK?.working?.();\n  if(title){const name=working?.name||tr('Liitutaulu','Chalkboard');if(title.textContent!==name)title.textContent=name;title.title=name;title.setAttribute('aria-label',name);}\n  const quickAllowed=skinReady&&!blocked&&!scene&&!modal&&!state.panel&&!nativeLibrary&&!toolPanel&&['canvas','native-tool'].includes(uiOwner)&&innerHeight>=307;\n  quickToggle.hidden=!quickAllowed;\n  quick.hidden=!quickAllowed||!quickExpanded;\n  quickToggle.setAttribute('aria-expanded',String(!quick.hidden));\n  document.body.classList.toggle('menu-core02-quick-open',!quick.hidden);\n  for(const b of quick.children){\n   const id=b.dataset.quickCommand==='draw'?lastDraw:b.dataset.quickCommand;\n   const ready=!!adapter(id);\n   b.disabled=!P.menuCommandPermission(id,{...context(),targetReady:ready}).ok;\n   if(b.dataset.quickCommand==='draw')b.setAttribute('aria-pressed',String(editing&&board?.shapeTool!=='erase'));\n   if(id==='edit.erase')b.setAttribute('aria-pressed',String(editing&&board?.shapeTool==='erase'));\n  }\n  document.body.classList.toggle('menu-core01-presets-ready',!!adapter('presets.library'));\n  for(const b of bar.children){const disabled=blocked||!supported[b.dataset.root]?.some(id=>!!adapter(id));if(b.disabled!==disabled)b.disabled=disabled;}\n }\n function ensureNative(){\n  const b=window.AstralBoard3D?.getStatus?.(),desk=$('k04w-desk'),edit=$('k04w-edit');\n  if(!b?.active||!b.loaded)return false;\n  if(desk?.getClientRects().length&&getComputedStyle(desk).display!=='none'&&!window.AstralK04W?.state?.().edit&&edit?.getClientRects().length)edit.click();\n  const c=$('astral-3d-canvas');return !!(c?.getClientRects().length&&getComputedStyle(c).visibility==='visible');\n }\n function adapter(id){\n  const cmd=P.menuCommand(id);if(!cmd)return null;\n  if(id==='camera.fullscreen')return document.fullscreenEnabled&&typeof fullscreenRoot.requestFullscreen==='function'&&!document.fullscreenElement?enterFullscreen:null;\n  if(id==='camera.gyro'){const target=$('cz-gyro');return target&&!target.disabled&&window.AstralMenuGyro&&window.DeviceOrientationEvent?()=>{target.click();return true}:null;}\n  if(id==='camera.free')return typeof window.AstralActorUiCamera01?.idle==='function'?()=>{releaseView();return window.AstralActorUiCamera01.idle();}:null;\n  if(id==='camera.reset')return typeof window.AstralCameraControlsD08e?.reset==='function'?()=>{releaseView();window.AstralActorUiCamera01?.idle?.();window.AstralCameraControlsD08e.reset();return true}:null;\n  if(['animate.tracks','animate.sequence','animate.route'].includes(id)){\n   const A=window.AstralAnimator,mode=id.split('.')[1];\n   if(mode==='route'&&typeof window.AstralRoutesD07a?.status!=='function')return null;\n   if(!$('astral-animation-dock')||typeof A?.enter!=='function'||typeof A?.scene!=='function'||!$(cmd.target))return null;\n   return ()=>{\n    if(!A.scene().enabled)A.enter();\n    const target=$(cmd.target);\n    if(!A.scene().enabled||!target||target.disabled)return false;\n    target.click();return A.scene().mode===mode&&!A.scene().playing&&(mode!=='route'||window.AstralRoutesD07a.status().mode==='camera');\n   };\n  }\n  if(id==='animate.presentation'){\n   const target=$('astral-d16d-open'),P=window.AstralPresentationD16D;\n   return target&&$('astral-d16d-mini')&&typeof P?.status==='function'?()=>{if(!ensureNative())return false;releaseView();window.AstralActorUiCamera01?.idle?.();target.click();return P.status().presenting;}:null;\n  }\n  if(id==='animate.workspace'){\n   const A=window.AstralAnimator;\n   if(!$('astral-animation-dock')||typeof A?.enter!=='function'||typeof A?.exit!=='function')return null;\n   return ()=>{const was=!!A.scene().enabled;if(was)A.exit();else A.enter();return !!A.scene().enabled!==was;};\n  }\n  if(id==='camera.eyes'){\n   const viewer=window.AstralRabbitViewD14F,toggle=$('astral-viewer-quick-d14f'),native=$('astral-viewer-drawer-d14f');\n   return viewer&&toggle&&native&&!toggle.disabled&&$('astral-viewer-select-d14f')?()=>{if(native.hidden)toggle.click();return !native.hidden}:null;\n  }\n  if(['models.outfits','animate.browser','camera.views','camera.find','edit.native','edit.light'].includes(id)){\n   const index={'models.outfits':0,'animate.browser':1,'camera.views':2,'camera.find':3,'edit.native':4,'edit.light':5}[id];\n   const [toggle,panelId]=nativeLibraries[index],target=$(toggle),native=$(panelId);\n   return target&&native&&!target.disabled?()=>{if(native.hidden)target.click();return !native.hidden}:null;\n  }\n  if(id.startsWith('project.')){\n   const lib=window.AstralProjectLibraryD16ZK,native=$('astral-d16zk-project-library'),target=$(cmd.target);\n   if(!lib?.show||!native||!target||!$('menu-core01-project-close'))return null;\n   return ()=>{releaseView();window.AstralActorUiCamera01?.idle?.();if(id==='project.clear'){target.click();return !!$('k054-dialog')?.open;}if(!lib.show(id==='project.save'?'save':'library'))return false;if(id==='project.import')target.click();if(id==='project.recover'&&!target.hidden)target.click();return !native.hidden;};\n  }\n  if(id==='models.import3mf'){\n   const target=$('astral-3mf-import');return target&&$('menu-core01-3mf-file')&&window.AstralMenuImport3MF&&window.Astral3MFD12&&window.AstralPrintLibraryD12?()=>{releaseView();window.AstralActorUiCamera01?.idle?.();target.click();return true}:null;\n  }\n  if(id==='models.library'){\n   const target=$('k04h-toggle'),native=$('k04h-panel');\n   return target&&native&&$('menu-core01-model-close')&&!target.disabled?()=>{if(native.hidden)target.click();return !native.hidden}:null;\n  }\n  if(id==='presets.library'||id==='models.rooms'){\n   const target=$(id==='presets.library'?'astral-preset-toggle':'astral-d16b-launch'),native=$(id==='presets.library'?'astral-preset-dialog':'astral-d16b-dialog');\n   return target&&native&&typeof target.click==='function'&&!target.disabled?()=>{target.click();return native.open}:null;\n  }\n  if(id==='edit.select'){\n   const selection=window.AstralK055PSelection;\n   return typeof selection?.arm==='function'&&typeof selection?.cancel==='function'?()=>{if(!ensureNative())return false;window.AstralActorUiCamera01?.idle?.();return selection.arm()===true&&pickArmed();}:null;\n  }\n  if(id==='edit.joints'||id==='edit.explode'){\n   const mode=id.split('.')[1],tools=window.AstralToolMode,p=$('k055g-panel'),target=$(cmd.target);\n   return p&&target&&typeof tools?.setMode==='function'&&$('k055j-detail-close')&&(mode!=='explode'||window.AstralK055MUI)?()=>{if(!ensureNative())return false;window.AstralActorUiCamera01?.idle?.();tools.setMode(mode);if(mode==='explode')window.AstralK055MUI.refresh();return toolPanelMode()===mode&&!target.hidden;}:null;\n  }\n  if(id==='edit.magnet'){\n   const magnet=window.AstralChalkboardB13A;\n   return typeof magnet?.select==='function'?()=>{if(!ensureNative())return false;window.AstralActorUiCamera01?.idle?.();magnet.select();return magnetPicking()&&!nativeInput()?.drawArmed;}:null;\n  }\n  if(id==='edit.group'||id==='edit.transform'){\n   const target=$('k055o-group-button'),dialog=$('astral-group-dialog'),details=$('k055n-transform');\n   const transform=id==='edit.transform';\n   const summary=details?.querySelector('summary');\n   return target&&dialog&&!target.disabled&&(!transform||summary)?()=>{if(!ensureNative())return false;window.AstralActorUiCamera01?.idle?.();target.click();if(dialog.open&&transform&&!details.open)summary.click();return dialog.open&&(!transform||details.open);}:null;\n  }\n  if(id==='edit.draw')return typeof window.AstralToolMode?.setMode==='function'?()=>window.AstralToolMode.setMode('draw'):null;\n  const target=$(cmd.target);\n  return target&&typeof target.click==='function'&&!target.disabled?()=>{target.click();return true}:null;\n }\n function execute(id){\n  const run=adapter(id),permit=P.menuCommandPermission(id,{...context(),targetReady:!!run});\n  if(['models.library','models.outfits','models.import3mf','animate.browser'].includes(id)&&nativeScene()?.enabled&&id!=='animate.browser'){message(tr('Sulje animaatiotyötila ensin.','Close the animation workspace first.'));return;}\n  if((handoffs.has(id)||id.startsWith('project.'))&&(nativeInput()?.drawArmed||nativeScene()?.playing||id.startsWith('project.')&&nativeScene()?.enabled)){message(tr('Viimeistele muokkaus ja pysäytä toisto ensin.','Finish editing and stop playback first.'));return;}\n  if(!permit.ok){message(tr('Toiminto ei ole juuri nyt käytettävissä. Viimeistele muokkaus tai pysäytä toisto.','Action unavailable. Finish editing or pause playback.'));return;}\n  if(id!=='camera.fullscreen'&&!handoffs.has(id)&&!ensureNative()){message(tr('3D-työtila ei ole vielä valmis.','The 3D workspace is not ready.'));return;}\n  // Close the menu as a navigation operation only; invoke the existing handler\n  // solely in response to the explicit command selection.\n  state={panel:null,group:null};activeHeader=null;configuringHeader=false;if(panel.open)panel.close();render();\n  if(run()===false)message(tr('Työkalu ei aktivoitunut.','Tool did not activate.'));\n  else if(id!=='camera.fullscreen'){layoutPreference='canvas';if(['edit.draw','edit.free','edit.line'].includes(id))lastDraw=id;}\n  refreshState();\n }\n function render(){\n  for(const b of bar.children)b.setAttribute('aria-expanded',String(state.panel===b.dataset.root));\n  if(!state.panel){if(panel.open)panel.close();blockStage(false);return;}\n  heading.textContent=activeHeader?tr('Työkalupalkki ','Toolbar ')+({left:'A',title:window.AstralProjectLibraryD16ZK?.working?.()?.name||tr('Liitutaulu','Chalkboard'),right:'B',structure:tr('Rakenne','Structure'),views:tr('Näkymät','Views')})[activeHeader]:label([...P.menuRoots,P.projectRoot].find(r=>r.id===state.panel));\n  list.replaceChildren();\n  if(activeHeader&&configuringHeader){\n   const ids=headerCommands(activeHeader);\n   ids.forEach((id,index)=>{\n    const line=el('div',null);line.className='menu-core02-config-row';\n    const name=el('span',null,headerName(activeHeader,id)||label(P.menuCommand(id)));name.title=description(id);line.append(name);\n    for(const [txt,offset] of [['↑',-1],['↓',1],['×',0]]){\n     const b=button(null,txt,()=>{const a=headerCommands(activeHeader);if(offset===0)a.splice(index,1);else [a[index],a[index+offset]]=[a[index+offset],a[index]];if(saveHeader(a))render();});\n     b.setAttribute('aria-label',txt==='×'?tr('Poista','Remove'):offset<0?tr('Siirrä ylemmäs','Move up'):tr('Siirrä alemmas','Move down'));b.disabled=offset!==0&&(index+offset<0||index+offset>=ids.length);line.append(b);\n    }list.append(line);\n    const detail=el('div',null);detail.className='menu-core02-command-detail';detail.dataset.descriptionFor=id;detail.append(el('p',null,description(id)));const input=el('input',null);input.type='text';input.maxLength=32;input.value=headerName(activeHeader,id);input.placeholder=label(P.menuCommand(id));input.dataset.nameFor=id;input.setAttribute('aria-label',tr('Oma nimi: ','Custom name: ')+label(P.menuCommand(id)));const apply=button(null,tr('Tallenna nimi','Save name'),()=>{if(renameHeader(id,input.value))render();});apply.dataset.renameFor=id;detail.append(input,apply);list.append(detail);\n   });\n   const add=el('select','menu-core02-command-add');for(const id of Object.values(supported).flat().filter(id=>!ids.includes(id))){const cmd=P.menuCommand(id);if(!cmd)continue;const o=el('option',null,label(cmd));o.value=id;add.append(o);}\n   const append=button('menu-core02-add',tr('Lisää','Add'),()=>{if(add.value&&saveHeader([...headerCommands(activeHeader),add.value]))render();});append.disabled=!add.options.length;list.append(add,append);\n   const preview=el('p','menu-core02-command-preview');preview.setAttribute('aria-live','polite');preview.className='menu-core02-command-preview';\n   const showDescription=()=>{preview.textContent=[description(add.value),commandBlockReason(add.value)].filter(Boolean).join(' ');};add.onchange=showDescription;showDescription();list.append(preview);\n   list.append(button('menu-core02-defaults',tr('Palauta oletukset','Restore defaults'),()=>{if(saveHeader(headerDefaults[activeHeader],{}))render();}),button('menu-core02-config-done',tr('Valmis','Done'),()=>{configuringHeader=false;render();}));\n  }else for(const id of activeHeader?headerCommands(activeHeader):supported[state.panel]||[]){\n   const cmd=P.menuCommand(id);if(!cmd)continue;\n   const b=button(null,activeHeader?(headerName(activeHeader,id)||label(cmd)):label(cmd),()=>execute(id));b.dataset.command=id;b.disabled=!adapter(id);\n   if(activeHeader){const reason=commandBlockReason(id);b.disabled=!!reason;b.title=[description(id),reason].filter(Boolean).join(' ');b.setAttribute('aria-description',b.title);if(reason){const caption=el('span',null,reason);caption.className='menu-core02-disabled-reason';b.append(caption);}}\n   list.append(b);\n  }\n  if(activeHeader&&!configuringHeader)list.append(button('menu-core02-config',tr('Muokkaa työkalupalkkia','Edit toolbar'),()=>{configuringHeader=true;render();}));\n  info.textContent='';\n  if(!panel.open)panel.show();\n  blockStage(true);\n }\n let lastNavigation=null;\n function navigate(event){\n  try{const trace=window.__astralMenuDiagTrace||(window.__astralMenuDiagTrace=[]);trace.push({phase:'navigate-entry',event:{...event},owner:uiOwner,bodyOwner:document.body.dataset.menuCore01Owner||null,transaction:context().transaction,storage:window.AstralPreviewStorageUI03b?.isolated===true});}catch{}\n  if(window.AstralPresentationD16D?.status?.().presenting){lastNavigation={event:{...event},blocked:'presenting'};try{window.__astralMenuDiagTrace?.push({phase:'blocked-presenting'});}catch{}return;}\n  if(unifiedDismiss()&&event.type==='toggle'&&event.root==='presets'&&!event.headerSlot&&!event.configureRoot){execute('presets.library');return;}\n  const navigationContext=context();\n  const differentOpener=unifiedDismiss()&&event.type==='toggle'&&state.panel===event.root&&(activeHeader||null)!==(event.headerSlot||null);\n  const next=P.menuTransition(differentOpener?{panel:null,group:null}:state,event,navigationContext);\n  try{window.__astralMenuDiagTrace?.push({phase:'transition-result',ok:!!next?.ok,reason:next?.reason||null,state:next?.state?{...next.state}:null,context:{transaction:navigationContext.transaction,modalOpen:navigationContext.modalOpen}});}catch{}\n  lastNavigation={event:{...event},context:{...navigationContext},result:{ok:!!next.ok,reason:next.reason||null,state:next.state?{...next.state}:null},beforeState:{...state}};\n  if(!next.ok){message(tr('Viimeistele avoin toiminto ensin.','Finish the open operation first.'));return;}\n  if(next.state.panel&&toolPanelMode()){ $('k055j-detail-close')?.click();if(toolPanelMode()){message(tr('Sulje työkalun asetukset ensin.','Close tool settings first.'));return;} }\n  if(next.state.panel&&!closeNativeLibraries()){message(tr('Sulje avoin kirjasto ensin.','Close the open library first.'));return;}\n  const library=$('k04h-panel');\n  if(next.state.panel&&library&&!library.hidden){$('menu-core01-model-close')?.click();if(!library.hidden){message(tr('Sulje mallikirjasto ensin.','Close the model library first.'));return;}}\n  state=next.state;activeHeader=state.panel&&event.headerSlot?event.headerSlot:null;configuringHeader=!!(activeHeader&&event.configureHeader);render();refreshState();\n }\n for(const root of [...P.menuRoots,P.projectRoot]){\n  const b=button(null,'',()=>navigate({type:'toggle',root:root.id}));b.dataset.root=root.id;\n  const full=label(root);b.setAttribute('aria-label',full);b.title=full;\n  const caption=el('span',null,full);caption.className='menu-core01-root-label';b.append(caption);\n  b.setAttribute('aria-controls',panel.id);b.setAttribute('aria-expanded','false');\n  if(!supported[root.id]){b.disabled=true;b.title=tr('Seuraava toteutusvaihe','Next implementation phase');}\n  bar.append(b);\n }\n shortLandscape.addEventListener('change',refreshState);\n // Re-read native ownership after actual legacy button handlers run.\n document.addEventListener('click',()=>queueMicrotask(refreshState),true);\n panel.addEventListener('cancel',e=>{e.preventDefault();navigate({type:'close'});});\n document.addEventListener('keydown',e=>{if(panel.open&&e.key==='Escape'){e.preventDefault();navigate({type:'close'});}});\n panel.addEventListener('close',()=>{if(!panel.open&&state.panel){state={panel:null,group:null};activeHeader=null;configuringHeader=false;render();}});\n const style=el('style','menu-core01-css');style.textContent=`\n body.menu-core01-pilot{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:flex-start!important}\n body.menu-core01-pilot #stage{height:calc(100dvh - 86px)!important;flex:0 0 auto!important}\n body.menu-core01-pilot.menu-core02-quick-open #stage{height:calc(100dvh - 130px)!important}\n #menu-core02-quick{width:min(100vw,850px);height:44px;box-sizing:border-box;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;padding:2px 4px;flex:0 0 auto;background:#10273dee;color:#fff0d0}\n #menu-core02-quick[hidden],#menu-core02-quick-toggle[hidden],body.menu-core01-pilot.astral-d16d-present #menu-core02-quick{display:none!important}\n #menu-core02-quick button,#menu-core02-quick-toggle{min-width:0;border:1px solid #a78e60;border-radius:6px;background:#28465c;color:#fff0d0;font:600 11px system-ui;white-space:nowrap;touch-action:manipulation}\n #menu-core02-quick button[aria-pressed=true]{background:#476d59}\n #menu-core02-quick button:disabled{opacity:.42}\n #menu-core02-quick-toggle{min-height:26px;padding:2px 5px}\n #menu-core01-state{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n body.menu-core01-pilot.astral-d16d-present #stage{height:100dvh!important}\n body.menu-core01-pilot.astral-d16d-present :is(#menu-core01-bar,#menu-core01-status){display:none!important}\n #menu-core01-bar,#menu-core01-status{width:min(100vw,850px);box-sizing:border-box;position:relative;z-index:10000;flex:0 0 auto;background:#10273d;color:#fff0d0}\n #menu-core01-status{height:30px;display:flex;align-items:center;justify-content:space-between;padding:2px 6px;font:12px system-ui}\n #menu-core01-done{min-height:26px;background:#325d58;color:#fff0d0;border:1px solid #a1e5ce;border-radius:6px;padding:2px 7px}\n #menu-core01-done[hidden],#menu-core01-legacy-toggle[hidden]{display:none!important}\n #menu-core01-legacy-toggle{min-height:26px;margin-left:auto;background:#28465c;color:#fff0d0;border:1px solid #a78e60;border-radius:6px;padding:2px 7px;font:12px system-ui}\n #menu-core01-legacy-toggle[aria-pressed=true]{background:#476d59}\n #menu-core01-legacy-toggle:disabled{opacity:.42}\n #menu-core01-input-guard{position:absolute;inset:0;z-index:1;display:none;pointer-events:none;touch-action:none;user-select:none;cursor:default}\n body.menu-core01-pilot[data-menu-core01-owner=\"legacy-selector\"] #menu-core01-input-guard{display:block;pointer-events:auto}\n @media (orientation:landscape) and (max-height:600px){\n  body#astral-3d-active.menu-core01-pilot[data-menu-core01-owner=\"legacy-selector\"] #cz-dock{\n   position:fixed!important;top:auto!important;\n   left:max(8px,calc((100vw - 850px)/2 + 8px))!important;\n   right:max(8px,calc((100vw - 850px)/2 + 8px))!important;\n   width:auto!important;max-width:none!important;margin:0!important;\n   max-height:min(44dvh,180px)!important;overflow-y:auto!important;z-index:9998!important;\n  }\n  /* OWN01b4b: the native K04W title strip spans the otherwise free middle\n     of the locked canvas. Compact that existing strip to the right instead\n     of covering the full width; the native project/edit buttons stay live. */\n  body#astral-3d-active.menu-core01-pilot[data-menu-core01-owner=\"legacy-selector\"] #k04w-desk.k04w-edit > div:has(> #k04w-title){\n   left:auto!important;right:10px!important;width:min(48%,390px)!important;\n   box-sizing:border-box!important;flex-wrap:nowrap!important;\n  }\n  body#astral-3d-active.menu-core01-pilot[data-menu-core01-owner=\"legacy-selector\"] #k04w-desk.k04w-edit #k04w-title{\n   min-width:0!important;flex:1 1 0!important;overflow-wrap:anywhere;\n  }\n  body#astral-3d-active.menu-core01-pilot[data-menu-core01-owner=\"legacy-selector\"] #k04w-desk.k04w-edit :is(#k04w-projects,#k04w-edit){\n   flex:0 0 auto!important;\n  }\n }\n #menu-core01-bar{display:grid;grid-template-columns:repeat(6,minmax(48px,1fr));gap:3px;padding:4px;height:56px;border-top:1px solid #ba9c72;overflow-x:auto;overflow-y:hidden;scrollbar-width:none}\n #menu-core01-bar button,#menu-core01-panel button{min-height:44px;background:#28465c;color:#fff0d0;border:1px solid #a78e60;border-radius:7px;white-space:normal;overflow-wrap:anywhere;line-height:1.15;font:600 12px system-ui;touch-action:manipulation}\n #menu-core01-bar button{min-width:0;padding:3px 1px;font-size:clamp(10px,2.7vw,12px);white-space:nowrap;overflow-wrap:normal;word-break:normal;display:flex;align-items:center;justify-content:center;box-sizing:border-box}\n .menu-core01-root-label{display:block;width:100%;min-width:0;flex:0 1 100%;font:inherit;text-align:center;white-space:nowrap;overflow-wrap:normal;word-break:normal}\n #menu-core01-bar button:disabled,#menu-core01-panel button:disabled{opacity:.42}\n #menu-core01-bar button[aria-expanded=true]{background:#476d59}\n #menu-core01-panel{position:fixed;inset:auto 0 86px;margin:0 auto;z-index:10001;box-sizing:border-box;width:min(92vw,460px);max-width:92vw;max-height:calc(100dvh - 106px);overflow:auto;overscroll-behavior:contain;border:1px solid #c5ac83;border-radius:14px;background:#11283c;color:#fff0d0;padding:12px}\n #menu-core01-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}\n #menu-core01-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}\n .menu-core02-config-row{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) repeat(3,44px);gap:4px;align-items:center;font:12px system-ui}\n .menu-core02-config-row span{overflow-wrap:anywhere}\n #menu-core02-command-add{min-width:0;min-height:44px;background:#28465c;color:#fff0d0;border:1px solid #a78e60;border-radius:6px}\n .menu-core02-command-detail{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px;padding-bottom:7px;border-bottom:1px solid #a78e6055;font:12px system-ui}\n .menu-core02-command-detail p,.menu-core02-command-preview{grid-column:1/-1;margin:2px 0;font:12px system-ui;line-height:1.35}\n .menu-core02-command-detail input{min-width:0;color:#fff0d0;background:#172e40;border:1px solid #a78e60;border-radius:6px;padding:5px;font:13px system-ui}\n .menu-core02-disabled-reason{display:block;font:10px system-ui;padding-top:3px}\n #menu-core01-info{font:12px system-ui;min-height:16px}\n body.menu-core01-pilot.menu-core01-presets-ready #astral-preset-launcher{display:none!important}\n body.menu-core01-pilot #astral-d16b-dialog:not([open]){display:none!important}\n body#astral-3d-active.menu-core01-pilot #k04h-panel:not([hidden]){box-sizing:border-box;top:auto!important;bottom:8px;left:50%!important;transform:translateX(-50%);width:min(92vw,460px);max-height:calc(100dvh - 106px)!important;z-index:9999!important;overscroll-behavior:contain}\n body.menu-core01-pilot #k04h-panel[hidden]{display:none!important}\n /* Native libraries, not duplicate panels. Bound the existing content to\n    the stage above the shared bar, independently of moved legacy toggles. */\n body#astral-3d-active.menu-core01-pilot[data-menu-core01-owner=\"native-panel\"] :is(#astral-d16s,#astral-animation-browser-d16r){\n  top:auto!important;bottom:8px!important;left:50%!important;right:auto!important;\n  transform:translateX(-50%);width:min(92vw,460px)!important;max-width:92vw!important;z-index:9999!important;\n }\n body#astral-3d-active.menu-core01-pilot[data-menu-core01-owner=\"native-panel\"] :is(#astral-d16s-panel,#astral-d16r-panel):not([hidden]){\n  box-sizing:border-box;width:100%!important;max-height:calc(100dvh - 106px)!important;overflow-y:auto!important;overscroll-behavior:contain;\n }\n /* D14n/D14f: same native panels and handlers, now in the pilot stage\n    rather than the clipped board-wrap or hidden D16H tools tray. */\n body.menu-core01-pilot :is(#astral-architect-panel-d14n,#astral-viewer-drawer-d14f,#cz-panel,#astral-light-panel-d14i,#astral-d16zk-project-library)[hidden]{display:none!important}\n body#astral-3d-active.menu-core01-pilot[data-menu-core01-owner=\"native-panel\"] :is(#astral-architect-panel-d14n,#astral-viewer-drawer-d14f,#cz-panel,#astral-light-panel-d14i,#astral-d16zk-project-library):not([hidden]){\n  position:absolute!important;top:auto!important;bottom:8px!important;left:50%!important;right:auto!important;\n  transform:translateX(-50%);box-sizing:border-box;width:min(92vw,460px)!important;\n  max-width:92vw!important;max-height:calc(100dvh - 106px)!important;overflow-y:auto!important;\n  z-index:9999!important;overscroll-behavior:contain;\n }\n /* Keep one native canvas layout through drawing and idle camera gestures.\n    Legacy controls are still accessible by the explicit status-bar toggle. */\n @media (orientation:landscape) and (max-height:600px){\n  body#astral-3d-active.menu-core01-pilot.menu-core01-canvas-focus :is(#cz-top,#board-3d-choice,#cz-dock,#k055j-bar,#k04w-desk.k04w-edit,#astral-d16d-open,#astral-d16b-launch,#astral-d16c-quick-toggle){display:none!important}\n }\n `;\n document.head.append(style);\n // Fit actual text in the existing six root buttons, not a second toolbar.\n // Keep the full accessible name, even when the displayed preset label shortens.\n function fitRootLabels(){\n  if(!bar.clientWidth)return;\n  const buttons=[...bar.querySelectorAll('button[data-root]')],spans=buttons.map(b=>b.querySelector('.menu-core01-root-label'));\n  if(spans.some(s=>!s))return;\n  const bs=getComputedStyle(bar),number=v=>parseFloat(v)||0;\n  const available=bar.clientWidth-number(bs.paddingLeft)-number(bs.paddingRight)-number(bs.columnGap)*(buttons.length-1);\n  // Measure the actual unwrapped glyph run, not the span's scroll box\n  // (which may have intrinsic width or be temporarily hidden).\n  function widths(){\n   return buttons.map((b,i)=>{\n    const range=document.createRange();range.selectNodeContents(spans[i]);\n    const style=getComputedStyle(b),extra=number(style.paddingLeft)+number(style.paddingRight)+number(style.borderLeftWidth)+number(style.borderRightWidth);\n    return Math.max(48,Math.ceil(range.getBoundingClientRect().width+extra+2));\n   });\n  }\n  for(const [i,b] of buttons.entries()){spans[i].textContent=b.getAttribute('aria-label');b.style.fontSize='';}\n  let mins=widths();\n  if(mins.reduce((x,y)=>x+y,0)>available||Math.max(...mins)>available/buttons.length){\n   buttons.forEach(b=>b.style.fontSize='10px');mins=widths();\n  }\n  const i=buttons.findIndex(b=>b.dataset.root==='presets');\n  if(i>=0&&!en&&mins[i]>available/buttons.length){\n   spans[i].textContent='Esiaset.';mins=widths();\n  }\n  // Unequal minimums accommodate wider words; no truncation or wrapping.\n  // At exceptionally narrow widths the existing scrollable nav preserves hit areas.\n  bar.style.gridTemplateColumns=mins.map(n=>'minmax('+n+'px,1fr)').join(' ');\n  bar.dataset.labelLayout='ready';\n }\n const rootLayoutObserver=new ResizeObserver(fitRootLabels);rootLayoutObserver.observe(bar);\n fitRootLabels();document.fonts?.ready.then(fitRootLabels);\n refreshState();\n // Only a scoped pilot, so legacy controls remain available for unmigrated actions.\n window.AstralMenuCore01=Object.freeze({openHeader,commandDescription:description,dockBottomReserve:()=>uiOwner==='legacy-selector'?Math.max(0,Math.ceil(innerHeight-statusBar.getBoundingClientRect().top)):0,status:()=>({panel:state.panel,pilot:true,uiOwner,layoutPreference,available:Object.keys(supported).filter(r=>supported[r].some(id=>!!adapter(id))),transaction:transaction(),lastNavigation:lastNavigation?{...lastNavigation}:null} )});\n setInterval(refreshState,250);\n};const start=()=>{if(!window.AstralPreviewStorageUI03b?.isolated){console.error('MENU-CORE01: isolated storage unavailable');return;}if(!window.AstralQuickPolicyUI02a?.menuTransition){console.error('MENU-CORE01: policy not ready');return;}boot();};if(document.readyState!=='complete')window.addEventListener('load',start,{once:true});else start();return;}\n"]]);
patch('index.html',[["<script id=\"astral-preset-scope\">","<script id=\"menu-core01-scope\">window.AstralMenuCorePilot=(function menuCoreScope(q,host){\n if(!host.endsWith('-randuxnet-4977.vercel.app')||q.get('menuCore')!=='1'||['seikkailu01','model','malli'].some(k=>q.has(k)))return false;\n const keys=['astralPreset','rabbitLoad','sharkTest','terrain02'].filter(k=>q.has(k));\n if(!keys.length)return !q.has('uiTest')&&!q.has('placeTest');\n if(q.get('menuSkin')!=='1'||keys.length!==1||q.getAll(keys[0]).length!==1)return false;\n const k=keys[0];\n if(k==='astralPreset')return !q.has('uiTest')&&!q.has('placeTest')&&['circus','vehicle','ufo','house','dice','dice-dual'].includes(q.get(k));\n if(k==='rabbitLoad')return q.get(k)==='1'&&['25','50','100'].includes(q.get('actorCapacity'))&&q.getAll('actorCapacity').length===1&&!q.has('uiTest')&&!q.has('placeTest');\n if(k==='sharkTest')return ['uiTest','sharkTest','placeTest'].every(v=>q.get(v)==='1'&&q.getAll(v).length===1);\n return q.get('terrain02')==='1'&&!q.has('uiTest')&&!q.has('placeTest');\n})(new URLSearchParams(location.search),location.hostname);</script><script id=\"astral-preset-scope\">"],["const native=window.sessionStorage,ns=window.AstralPresetScope?","const native=window.sessionStorage,ns=window.AstralMenuCorePilot&&!window.AstralPresetScope&&!window.AstralRabbitTerrainMode&&!['sharkTest','terrain02'].some(k=>new URLSearchParams(location.search).has(k))?'__astral.menuCore01.preview.v1:':window.AstralPresetScope?"]]);
{
 const file=dir+'index.html';let html=fs.readFileSync(file,'utf8');for(const id of ['ui03-preview-storage','alfa03-local-only']){const re=new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>');const m=html.match(re);assert.ok(m,id);const old='||!!window.AstralPresetScope';assert.equal(m[1].split(old).length,2,id);const code=m[1].replace(old,old+'||!!window.AstralMenuCorePilot');new vm.Script(code);html=html.replace(m[0],()=>'<script id="'+id+'">'+code+'</script>');}fs.writeFileSync(file,html);
}
patch('02cz-3d.js',[["drawAllowed:actorUiDrawAllowed(),routeMode:","drawAllowed:actorUiDrawAllowed(),explicitOwner:actorUiToolOwnsPointer(),strokeInProgress:!!drawing||!!cam01ErasePending,routeMode:"]]);

 // Verify the exact generated bootstrap (not just a duplicate predicate).
 {
  const html=fs.readFileSync(dir+'index.html','utf8');
  const get=id=>html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))?.[1];
  const scope=get('menu-core01-scope'),preset=get('astral-preset-scope'),storage=get('ui03-preview-storage');
  assert.ok(scope&&preset&&storage);
  assert.ok(html.indexOf('id="menu-core01-scope"')<html.indexOf('id="ui03-preview-storage"'));
  const cond=storage.slice(3,storage.indexOf('){'));
  assert.ok(cond.includes('AstralMenuCorePilot'));
  for(const [host,query,expected] of [
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1',true],
    ['astral-fusion2-alfa.vercel.app','?view=3d&menuCore=1',false],
    ['test-randuxnet-4977.vercel.app','?view=3d',false],
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1&rabbitLoad=1',false],
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1&menuSkin=1&astralPreset=vehicle',true],
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1&menuSkin=1&astralPreset=dice',true],
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1&menuSkin=1&astralPreset=house',true],
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1&menuSkin=1&astralPreset=circus',true],
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1&menuSkin=1&astralPreset=ufo',true],
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1&menuSkin=1&astralPreset=unknown',false],
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1&menuSkin=1&astralPreset=vehicle&rabbitLoad=1',false],
    ['astral-fusion2-alfa.vercel.app','?view=3d&menuCore=1&menuSkin=1&astralPreset=vehicle',false],
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1&menuSkin=1&rabbitLoad=1&actorCapacity=100',true],
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1&menuSkin=1&rabbitLoad=1&actorCapacity=1000',false],
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1&menuSkin=1&uiTest=1&sharkTest=1&placeTest=1',true],
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1&menuSkin=1&sharkTest=1',false],
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1&menuSkin=1&terrain02=1',true],
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1&menuSkin=1&terrain02=1&sharkTest=1',false],
    ['test-randuxnet-4977.vercel.app','?view=3d&menuCore=1&menuSkin=1&seikkailu01=1',false]
  ]){
    const location={hostname:host,search:query},window={};
    vm.runInNewContext(scope+preset,{window,location,URLSearchParams});
    assert.equal(window.AstralMenuCorePilot,expected);
    const storageGuard=new Function('location','URLSearchParams','window','return ('+cond+')');
    const nativeIsolation=storageGuard(location,URLSearchParams,{...window,AstralMenuCorePilot:false});
    assert.equal(storageGuard(location,URLSearchParams,window),expected||nativeIsolation);
  }
  console.log('MENU-CORE01C bootstrap PASS 19 scope/storage cases');
 }

// MENU-CORE01E: a blank pilot workspace or explicit preset is not permission to load the legacy default city.
patch('d16c-anchors.js',[["async function boot(){","async function boot(){\n if(window.AstralMenuCorePilot||window.AstralPresetScope)return {ok:false,reason:'explicit-preset-required'};"]]);

 // Test the generated native boot body directly. Scope exits must precede
 // any localStorage reads or native scene construction, even on an empty desk.
 {
  const source=fs.readFileSync(dir+'d16c-anchors.js','utf8');
  const begin=source.indexOf('async function boot(){');
  const end=source.indexOf('\nfunction decorate(){',begin);
  assert.ok(begin>=0&&end>begin,'D16C boot boundaries');
  const body=source.slice(begin,end);
  for(const scope of [{AstralMenuCorePilot:true},{AstralPresetScope:'vehicle'},{AstralPresetScope:'house'},{AstralPresetScope:'circus'},{AstralPresetScope:'ufo'},{AstralPresetScope:'dice'}]){
   const result=await vm.runInNewContext(body+'\nboot()', {window:scope});
   assert.equal(result.ok,false);assert.equal(result.reason,'explicit-preset-required');
  }
  console.log('MENU-CORE01E native initializer guard PASS 6 scopes');
 }


// STAB-RETURN02: the rabbit test return is navigation, not a request
// to watch an animation. Preserve D16D's explicit Watch button and all
// non-rabbit behavior. Use the already isolated rabbit scope, not a new
// event listener or CSS override.
patch('presentation-d16d.js',[[
 "requestAnimationFrame(()=>{const sc=scene();\n   if(sc?.enabled&&(sc.entries?.length||0)>0)",
 "requestAnimationFrame(()=>{const sc=scene();\n   if(window.AstralPreviewStorageUI03b?.isolated===true&&window.AstralRabbitTerrainMode&&sc?.enabled&&sc.mode==='test'){setPresent(false);return;}\n   if(sc?.enabled&&(sc.entries?.length||0)>0)"
]]);

// Exercise the generated native init handler, not a duplicated predicate.
// The existing explicit Watch listener is intentionally untouched.
{
 const source=fs.readFileSync(dir+'presentation-d16d.js','utf8');
 const start=source.indexOf('function init(){');
 const end=source.indexOf("\nif(document.readyState",start);
 assert.ok(start>=0&&end>start,'D16D init boundaries');
 const init=source.slice(start,end);
 for(const [isolated,terrain,mode,enabled,entries,playing,expectedPresent,expectedPlay] of [
  [true,'dry','test',true,[{}],false,[false],0],
  [true,'original','test',true,[{}],false,[false],0],
  [true,'dry','test',true,[],false,[false],0],
  [true,'dry','test',true,[{}],true,[false],0],
  [false,'dry','test',true,[{}],false,[true],1],
  [true,null,'test',true,[{}],false,[true],1],
  [true,'dry','edit',true,[{}],false,[true],1],
  [false,null,'edit',true,[{}],true,[true],0],
  [true,'dry','test',false,[{}],false,[false],0],
  [false,null,'edit',true,[],false,[],0]
 ]){
  let click,plays=0;const frames=[],present=[];
  const sc={mode,enabled,entries,playing};
  const context={
   window:{AstralPreviewStorageUI03b:{isolated},AstralRabbitTerrainMode:terrain},
   nodes(){},document:{getElementById:()=>({addEventListener:(name,fn)=>{assert.equal(name,'click');click=fn;}})},
   requestAnimationFrame:fn=>frames.push(fn),scene:()=>sc,
   setPresent:next=>{present.push(next);return true;},animator:()=>({play:()=>plays++})
  };
  vm.runInNewContext(init+'\ninit()',context);
  assert.equal(typeof click,'function');click();assert.equal(frames.length,1);frames[0]();
  assert.deepEqual(present,expectedPresent);assert.equal(plays,expectedPlay);
 }
 assert.ok(source.includes("open.addEventListener('click',()=>{if(setPresent(true)&&scene()?.entries?.length&&!scene()?.playing)animator()?.play?.();});"));
 console.log('STAB-RETURN02 generated D16D handler PASS 10 cases; explicit Watch preserved');
}

 // MENU-CORE02E2a: first real orthographic preview in the existing renderer.
 // The same E1 math is embedded into the native IIFE, not a second canvas.
 {
  const basis='const e2Angles='+JSON.stringify(VIEW_ANGLES)+';const e2Projection=(()=>{const VIEW_ANGLES=e2Angles;const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);return ('+projection.toString()+');})();\n';
  const file=dir+'02cz-3d.js';let source=fs.readFileSync(file,'utf8');
  const replace=(a,b)=>{assert.equal(source.split(a).length,2,'E2a '+a);source=source.replace(a,()=>b);};
  replace("let d14nMode=false,d14nSection=false,d14nView='3d';",basis+"let e2View=null,e2Last='front',e2Roll=0,e2Focus=[0,0,0],e2Distance=3.6,e2Zoom=1,e2Initialized=false;\nfunction e2Scope(){const q=new URLSearchParams(location.search);return window.AstralMenuCorePilot===true&&window.AstralPreviewStorageUI03b?.isolated===true&&q.get('menuSkin')==='1'&&(['dice','dice-dual'].includes(window.AstralPresetScope)||!['astralPreset','rabbitLoad','sharkTest','terrain02','uiTest','placeTest','serviceHandoff'].some(k=>q.has(k)));}\nfunction e2Projector(){\n if(!e2View)return null;const r=canvas.getBoundingClientRect();\n return e2View?e2Projection({direction:e2View,focus:e2Focus,distance:e2Distance,zoom:e2Zoom,width:r.width,height:r.height,left:r.left,top:r.top,roll:e2Roll}):null;\n}\nfunction e2Select(direction){\n if(!e2Scope()||!active||!loaded||!Object.hasOwn(e2Angles,direction)||actorUiToolOwnsPointer()||window.AstralMenuGyro?.status?.().enabled||window.AstralMenuGyro?.status?.().pending)return false;\n if(!e2Initialized){\n  const r=canvas.getBoundingClientRect();if(!(r.width>0&&r.height>0))return false;\n  e2Focus=cameraFocus.slice();e2Zoom=1;\n  const route=window.AstralPresetScope==='dice'?(window.AstralRoutesD07a?.coords?.('route:dice')||[]):[];\n  let radius=1;\n  if(window.AstralPresetScope==='dice'){for(const p of route)if(Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))radius=Math.max(radius,Math.hypot(...p.map((v,k)=>v-e2Focus[k])));}\n  else for(const s of strokes)for(const p of s.points||[])if(Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))radius=Math.max(radius,Math.hypot(...p.map((v,k)=>v-e2Focus[k])));\n  radius+=1;\n  e2Distance=Math.max(cameraDistance,3.2*radius*r.height/Math.min(r.width,r.height)/.85);e2Initialized=true;\n }\n e2View=direction;e2Last=direction;schedule();return true;\n}\nfunction e2Exit(){e2View=null;schedule();return true;}\nfunction e2Rotate(delta){if(!e2View||![-1,0,1].includes(delta))return false;e2Roll=delta===0?0:(e2Roll+delta+4)%4;schedule();return true;}\nfunction e2Gpu(){\n if(!gl||!program||!e2View)return null;\n const get=n=>gl.getUniform(program,gl.getUniformLocation(program,n));\n return {active:get('u_e2Active'),right:Array.from(get('u_e2Right')),up:Array.from(get('u_e2Up')),normal:Array.from(get('u_e2Normal')),focus:Array.from(get('u_e2Focus')),scale:get('u_e2Scale')};\n}\nif(e2Scope())window.AstralProjectionE2=Object.freeze({\n select:e2Select,exit:e2Exit,rotate:e2Rotate,\n status:()=>({active:!!e2View,direction:e2View||e2Last,roll:e2Roll,focus:e2Focus.slice(),distance:e2Distance,zoom:e2Zoom}),\n project:q=>e2View?e2Projector()?.project(q)||null:null,gpu:e2Gpu\n});\n"+"let d14nMode=false,d14nSection=false,d14nView='3d';");
  replace('function projectEndpoint(q){','function projectEndpoint(q){\n  if(e2View){const p=e2Projector()?.project(q);if(p)return {...p,depth:3.6-e2Distance+p.depth};}');
  replace('d14nPanel.append(d14nHeading,d14nHint,d14nRows);',"if(e2Scope()){\n d14nRows.replaceChildren();\n d14nHeading.textContent=en?'2D / 3D views':'2D / 3D -näkymät';\n for(const [id,fi,english] of [['front','Etu','Front'],['back','Taka','Back'],['left','Vasen','Left'],['right','Oikea','Right'],['top','Ylhäältä','Top'],['bottom','Alhaalta','Bottom']]){\n  const b=d14nButton(fi,english,()=>{if(e2Select(id)){d14nSay('2D · '+fi+' · yhteinen XYZ-työtila','2D · '+english+' · shared XYZ workspace');d14nClose();}});\n  b.dataset.projection=id;b.style.minHeight='44px';\n }\n for(const [delta,fi,english] of [[1,'Kierrä ↻','Rotate ↻'],[-1,'Kierrä ↺','Rotate ↺'],[0,'Nollaa kierto','Reset rotation']]){\n  const b=d14nButton(fi,english,()=>{if(e2Rotate(delta))d14nClose();});b.dataset.projectionRoll=String(delta);b.style.minHeight='44px';\n }\n const back=d14nButton('3D','3D',()=>{e2Exit();d14nClose();});back.dataset.projection='3d';back.style.minHeight='44px';\n d14nButton('Sulje valikko','Close menu',d14nClose).style.minHeight='44px';\n}\n"+'d14nPanel.append(d14nHeading,d14nHint,d14nRows);');
  replace("d14nPanel.hidden=false;d14nQuick.setAttribute('aria-expanded','true');","d14nPanel.hidden=false;d14nQuick.setAttribute('aria-expanded','true');if(e2Scope()){d14nSay('Valitse kohtisuora XYZ-katselusuunta tai palaa 3D:hen.','Choose an orthographic XYZ view or return to 3D.');return;}");
  replace('function actorUiDrawAllowed(){return actorUiDrawPermission','function actorUiDrawAllowed(){return !e2View&&actorUiDrawPermission');
  replace('function actorUiEnterDraw(){','function actorUiEnterDraw(){if(e2View)return false;');
  const vsStart=source.indexOf('const vs=compile(gl.VERTEX_SHADER,'),vsEnd=source.indexOf('const fs=compile(gl.FRAGMENT_SHADER,',vsStart);
  assert.ok(vsStart>=0&&vsEnd>vsStart,'E2a vertex shader bounds');
  let vs=source.slice(vsStart,vsEnd);assert.equal(vs.split('void main(){').length,2,'E2a vertex shader entry');assert.ok(vs.includes('a_pos')&&vs.includes('a_col')&&vs.includes('u_aspect')&&vs.includes('v_col'));
  vs=vs.replace('void main(){',()=>"uniform float u_e2Active,u_e2Scale;uniform vec3 u_e2Right,u_e2Up,u_e2Normal,u_e2Focus;void main(){if(u_e2Active>0.5){vec3 e2p=a_pos-u_e2Focus;gl_Position=vec4(dot(e2p,u_e2Right)*u_e2Scale/u_aspect,dot(e2p,u_e2Up)*u_e2Scale,-dot(e2p,u_e2Normal)/100.0,1.0);v_col=a_col;return;}");
  source=source.slice(0,vsStart)+vs+source.slice(vsEnd);
  const drawStart=source.indexOf('function draw(){'),drawEnd=source.indexOf('function drawSoftware(',drawStart);
  assert.ok(drawStart>=0&&drawEnd>drawStart,'E2a draw bounds');
  let draw=source.slice(drawStart,drawEnd);const drawCalls=draw.match(/gl\.drawArrays\(gl\.TRIANGLES,[^;]+\);/g);assert.equal(drawCalls?.length,2,'E2a native opaque and transparent draw calls');
  const sharedUniform=draw.match(/gl\.uniform1f\(gl\.getUniformLocation\(program,'u_aspect'\),[^;]+\);/g);
  assert.equal(sharedUniform?.length,1,'E2a common aspect uniform');
  assert.ok(draw.indexOf(sharedUniform[0])<draw.indexOf(drawCalls[0]),'E2a uniforms precede both passes');
  draw=draw.replace(sharedUniform[0],()=>sharedUniform[0]+"const e2=e2Projector();\n  gl.uniform1f(gl.getUniformLocation(program,'u_e2Active'),e2?1:0);\n  if(e2){const basis=e2.basis();\n   for(const [name,value] of [['u_e2Right',basis.right],['u_e2Up',basis.up],['u_e2Normal',basis.normal],['u_e2Focus',e2Focus]])gl.uniform3fv(gl.getUniformLocation(program,name),new Float32Array(value));\n   gl.uniform1f(gl.getUniformLocation(program,'u_e2Scale'),3.2*e2Zoom/e2Distance);\n  }\n  ");
  source=source.slice(0,drawStart)+draw+source.slice(drawEnd);
  new vm.Script(source);fs.writeFileSync(file,source);
 }
 patch('ui01c.js',[
  ["gateCanvases(selector||!!nativeLibrary", "gateCanvases(!!window.AstralProjectionE2?.status?.().active||selector||!!nativeLibrary"],
  ["const cmd=P.menuCommand(id);if(!cmd)return null;\n  if(id==='camera.fullscreen')","const cmd=P.menuCommand(id);if(!cmd)return null;\n  const e2=window.AstralProjectionE2;if(e2?.status().active){if(id==='camera.free'||id==='camera.reset')return ()=>e2.exit();if(!['camera.views','camera.fullscreen'].includes(id))return null;}\n  if(id==='camera.fullscreen')"],
  ["(handoffs.has(id)||id.startsWith('project.'))&&(nativeInput()?.drawArmed||nativeScene()?.playing", "(handoffs.has(id)||id.startsWith('project.'))&&(nativeInput()?.drawArmed||(nativeScene()?.playing&&!(id==='camera.views'&&window.AstralProjectionE2))"],
  ["const text=imp?.busy?", "const text=window.AstralProjectionE2?.status().active?tr('2D-katselu','2D view'):imp?.busy?"]
 ]);
 console.log('MENU-CORE02E2a native orthographic preview wiring PASS syntax');

// MENU-CORE02E2b: use the same native editing paths with an orthographic inverse.
patch('02cz-3d.js',[
 ["function e2Select(direction){","let e2Depth=0;\nfunction e2Dot(a,b){return a.reduce((s,v,i)=>s+v*b[i],0);}\nfunction e2Axis(){const p=e2Projector();if(!p)return null;const n=p.basis().normal;const axis=n.findIndex(v=>Math.abs(v)>.99);return {p,n,axis};}\nfunction e2AbsolutePoint(x,y,depth=e2Depth){\n const a=e2Axis();if(!a||!Number.isFinite(depth))return null;\n const q=a.p.atDepth(x,y,a.n[a.axis]*depth-e2Dot(e2Focus,a.n));\n return q?.map(v=>+v.toFixed(5))||null;\n}\nfunction e2Delta(dx,dy){\n const p=e2Projector();if(!p||![dx,dy].every(Number.isFinite))return null;\n const {right,up}=p.basis();return right.map((v,i)=>(v*dx-up[i]*dy)/p.scale);\n}\nfunction e2AnchorPoint(e,anchor){\n const p=e2Projector();if(!p)return null;\n const delta=e2Delta(e.clientX-anchor.x,e.clientY-anchor.y);\n return anchor.point.map((v,i)=>+(v+delta[i]).toFixed(5));\n}\nfunction e2CanEdit(){return !!e2View&&!!window.AstralProjectLibraryD16ZK?.working?.()&&!window.AstralAnimator?.scene?.().enabled&&!cam01PresentationLocked();}\nfunction e2SetDepth(value){if(!e2CanEdit()||actorUiToolOwnsPointer()||!Number.isFinite(value)||Math.abs(value)>12)return false;e2Depth=value;return true;}\nfunction e2Pan(dx,dy,ratio=1){\n const q=e2Delta(dx,dy);if(!q||!Number.isFinite(ratio)||ratio<=0)return false;\n e2Focus=e2Focus.map((v,i)=>v-q[i]);e2Zoom=Math.max(.2,Math.min(8,e2Zoom*ratio));schedule();return true;\n}\nfunction e2AssignPlane(rec){\n const [y,p]=e2Angles[e2View];\n const found=planes.find(v=>Math.abs(v.yaw-y)<1e-7&&Math.abs(v.pitch-p)<1e-7);\n if(found){rec.plane=planeId=found.id;return;}\n if(planes.length>=500)return;\n planeId=Math.max(...planes.map(v=>v.id))+1;planes.push({id:planeId,yaw:y,pitch:p});rec.plane=planeId;\n}\nfunction e2Select(direction){"],
 ["function e2Exit(){e2View=null;schedule();return true;}","function e2Exit(){if(actorUiToolOwnsPointer())return false;e2View=null;schedule();return true;}"],
 ["select:e2Select,exit:e2Exit,rotate:e2Rotate,","select:e2Select,exit:e2Exit,rotate:e2Rotate,setDepth:e2SetDepth,unproject:e2AbsolutePoint,delta:e2Delta,zoom:ratio=>e2Pan(0,0,ratio),"],
 ["distance:e2Distance,zoom:e2Zoom}),","distance:e2Distance,zoom:e2Zoom,depth:e2Depth,editable:e2CanEdit()}),"],
 ["depth:3.6-e2Distance+p.depth","depth:p.depth/100"],
 ["function actorUiDrawAllowed(){return !e2View&&actorUiDrawPermission","function actorUiDrawAllowed(){return (!e2View||e2CanEdit())&&actorUiDrawPermission"],
 ["function actorUiEnterDraw(){if(e2View)return false;","function actorUiEnterDraw(){if(e2View&&!e2CanEdit())return false;"],
 ["function worldPoint(e){","function worldPoint(e){if(e2View)return e2AbsolutePoint(e.clientX,e.clientY);"],
 ["function snappedPoint(e){","function snappedPoint(e){if(e2View)return drawing?._snap?e2AnchorPoint(e,drawing._snap):worldPoint(e);"],
 ["function worldDrag(id,dx,dy){","function worldDrag(id,dx,dy){if(e2View)return e2Delta(dx,dy);"],
 ["function screenWorld(px,py,z=0){","function screenWorld(px,py,z=0){if(e2View){const a=e2Axis();return a?.axis===2?e2AbsolutePoint(px,py,z):null;}"],
 ["const t=Math.max(0,Math.min(1,tScreen*k1/Math.max(1e-7,(1-tScreen)*k0+tScreen*k1)));","const t=e2View?tScreen:Math.max(0,Math.min(1,tScreen*k1/Math.max(1e-7,(1-tScreen)*k0+tScreen*k1)));"],
 ["remember();strokes.push(rec);b13c7Attach(rec);","remember();if(e2View)e2AssignPlane(rec);strokes.push(rec);b13c7Attach(rec);"],
 ["rec.points.push([q[0]+.004,q[1]+.004,q[2]])","rec.points.push(e2View?q.map((v,i)=>v+.004*e2Projector().basis().right[i]):[q[0]+.004,q[1]+.004,q[2]])"],
 ["const delta=b13c10Math3D.worldDelta(d.origin,e.clientX-d.x,e.clientY-d.y,","const delta=e2View?e2Delta(e.clientX-d.x,e.clientY-d.y):b13c10Math3D.worldDelta(d.origin,e.clientX-d.x,e.clientY-d.y,"],
 ["const old=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});","const old=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});\n  if(e2View&&pointers.size===1&&!twoGesture&&drawMode==='turn'&&!b13cTarget&&!b13Selecting){e2Pan(e.clientX-old.x,e.clientY-old.y);return;}"],
 ["const dx=(e.clientX-old.x)*.5,dy=(e.clientY-old.y)*.5;\n    if(cameraNavEnabled){","const dx=(e.clientX-old.x)*.5,dy=(e.clientY-old.y)*.5;\n    if(e2View){e2Pan(dx,dy,lastPinch>0?distance/lastPinch:1);lastPinch=distance;return;}\n    if(cameraNavEnabled){"],
 ["canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=","canvas.addEventListener('wheel',e=>{e.preventDefault();if(e2View){e2Pan(0,0,e.deltaY>0?.92:1.08);return;}zoom="],
 ["if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;e.preventDefault();","if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;e.preventDefault();if(e2View){e2Pan(e.key==='ArrowLeft'?20:e.key==='ArrowRight'?-20:0,e.key==='ArrowUp'?20:e.key==='ArrowDown'?-20:0,e.key==='+'?1.1:e.key==='-'?1/1.1:1);return;}"],
 ["d14nPanel.append(d14nHeading,d14nHint,d14nRows);","if(e2Scope()){\n const depthLabel=document.createElement('label');depthLabel.id='astral-e2-depth-label';depthLabel.style.cssText='display:flex;align-items:center;gap:8px;grid-column:1/-1';\n const caption=document.createElement('span'),input=document.createElement('input');input.type='number';input.min='-12';input.max='12';input.step='.1';input.id='astral-e2-depth';input.style.cssText='width:90px;min-height:44px;font:inherit';\n input.addEventListener('change',()=>{if(!e2SetDepth(Number(input.value)))input.value=String(e2Depth);});\n depthLabel.append(caption,input);d14nRows.prepend(depthLabel);\n const refresh=()=>{const a=e2Axis();depthLabel.hidden=!a;depthLabel.style.display=a?'flex':'none';if(a){caption.textContent=(en?'Drawing depth ':'Piirtosyvyys ')+'XYZ'[a.axis];input.value=String(e2Depth);input.disabled=!e2CanEdit();}};\n const old=d14nQuick.onclick;d14nQuick.onclick=()=>{old();refresh();};\n d14nPanel.addEventListener('focusin',refresh,{once:true});refresh();\n}\nd14nPanel.append(d14nHeading,d14nHint,d14nRows);"]
]);
patch('ui01c.js',[
 ["gateCanvases(!!window.AstralProjectionE2?.status?.().active||selector","gateCanvases(!!window.AstralProjectionE2?.status?.().active&&!window.AstralProjectionE2.status().editable||selector"],
 ["const e2=window.AstralProjectionE2;if(e2?.status().active){if(id==='camera.free'||id==='camera.reset')return ()=>e2.exit();if(!['camera.views','camera.fullscreen'].includes(id))return null;}","const e2=window.AstralProjectionE2;if(e2?.status().active){if(id==='camera.reset')return ()=>e2.exit();if(id==='camera.free')return ()=>window.AstralActorUiCamera01.idle();if(id==='camera.zoomIn'||id==='camera.zoomOut')return ()=>e2.zoom(id==='camera.zoomIn'?1.1:1/1.1);if(!['camera.views','camera.fullscreen'].includes(id)&&(!e2.status().editable||!['edit.draw','edit.free','edit.line','edit.erase','edit.undo','edit.redo','edit.select','edit.magnet','edit.group','edit.transform','project.library','project.save','project.clear','project.recover','project.import'].includes(id)))return null;}"],
 ["const text=window.AstralProjectionE2?.status().active?tr('2D-katselu','2D view'):imp?.busy?","const text=window.AstralProjectionE2?.status().active&&!editing&&!picking&&!magnet?tr('2D · XYZ','2D · XYZ'):imp?.busy?"]
]);
console.log('MENU-CORE02E2b native orthographic edit wiring PASS syntax');

// MENU-CORE02E2c2: explicit drawing/eraser takes priority over selected vertex marker buttons.
patch('02cz-3d.js',[
 ["const marker=b13c6Markers[i],point=entries[i];","const marker=b13c6Markers[i],point=entries[i];\n  // Native drawing/eraser owns input; preserve marker display, not its hit target.\n  marker.style.pointerEvents=e2View&&actorUiDrawArmed?'none':'auto';"]
]);

// MENU-CORE02E2d: ordinary named workspace and same projection quick switch.
patch('ui01c.js',[
 ["statusBar.append(stateLabel,quickToggle,legacy,done);","const projectionQuick=button('menu-core02-projection-toggle','2D',()=>{const p=window.AstralProjectionE2;if(!p)return;const s=p.status();if(s.active?p.exit():p.select(s.direction)){refreshState();}});projectionQuick.style.cssText='min-height:44px;min-width:44px;flex-shrink:0';projectionQuick.hidden=true;\n statusBar.append(stateLabel,projectionQuick,quickToggle,legacy,done);"],
 ["const blocked=!board?.active||!board?.loaded;","const blocked=!board?.active||!board?.loaded;\n  const proj=window.AstralProjectionE2?.status?.();\n  projectionQuick.hidden=!proj||blocked||modal||!!state.panel||!!nativeLibrary||!!toolPanel||presenting||selector;\n  projectionQuick.disabled=!!(editing||busy||explicit||sensor||following);\n  projectionQuick.textContent=proj?.active?'◇ 3D':'◇ 2D';\n  projectionQuick.setAttribute('aria-label',proj?.active?tr('Palaa 3D-näkymään','Return to 3D view'):tr('Palaa 2D-näkymään','Return to 2D view'));"]
]);

// MENU-CORE02E2e: phone feedback, single lower dock and contained 44px touch targets.
patch('ui01c.js',[
 ["#menu-core01-status{height:30px;display:flex;align-items:center;justify-content:space-between;padding:2px 6px;font:12px system-ui}","#menu-core01-status{height:48px;display:flex;align-items:center;justify-content:flex-start;gap:4px;padding:2px 6px;font:12px system-ui;overflow:hidden}"],
 ["height:calc(100dvh - 86px)!important;flex:0 0 auto!important","height:calc(100dvh - 104px)!important;flex:0 0 auto!important"],
 ["height:calc(100dvh - 130px)!important","height:calc(100dvh - 148px)!important"],
 ["position:fixed;inset:auto 0 86px;","position:fixed;inset:auto 0 104px;"],
 ["#menu-core02-quick button,#menu-core02-quick-toggle{","#menu-core02-quick button,#menu-core02-quick-toggle,#menu-core02-projection-toggle{"],
 ["#menu-core02-quick-toggle{min-height:26px;padding:2px 5px}","#menu-core02-quick-toggle,#menu-core02-projection-toggle{min-height:44px;padding:2px 5px;flex-shrink:0}"],
 ["#menu-core01-state{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}","#menu-core01-state{flex:1 1 0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"],
 ["#menu-core01-done{min-height:26px;","#menu-core01-done{min-height:44px;min-width:0;white-space:normal;"],
 ["#menu-core01-legacy-toggle{min-height:26px;margin-left:auto;","#menu-core01-legacy-toggle{min-height:44px;min-width:0;max-width:37%;white-space:normal;margin-left:auto;"],
 ["#menu-core01-done[hidden],#menu-core01-legacy-toggle[hidden]","#menu-core01-done[hidden],#menu-core01-legacy-toggle[hidden],#menu-core02-projection-toggle[hidden]"],
 ["#menu-core01-bar{display:grid;","body.menu-core01-pilot:is([data-menu-core01-owner=\"canvas\"],[data-menu-core01-owner=\"native-tool\"],[data-menu-core01-owner=\"shared-panel\"]) #stage.menu-core02-skin :is(#cz-dock,#k055j-bar){display:none!important}\n #menu-core01-bar{display:grid;"]
]);

// MENU-CORE02E2f: new skin cannot reopen the legacy selector; one close owner for native tools.
patch('ui01c.js',[
 ["const skinReady=!!window.AstralMenuCore02Skin,legacyAllowed=shortLandscape.matches||skinReady;","const skinReady=!!window.AstralMenuCore02Skin,skinRequested=new URLSearchParams(location.search).get('menuSkin')==='1',legacyAllowed=!skinRequested&&shortLandscape.matches;"],
 ["if(skinReady&&layoutPreference==='initial')layoutPreference='canvas';","if(skinRequested&&layoutPreference==='initial')layoutPreference='canvas';"],
 ["if(nativeInput()?.drawArmed||transaction()||context().modalOpen||nativeScene()?.enabled||state.panel)return;","if(new URLSearchParams(location.search).get('menuSkin')==='1'||nativeInput()?.drawArmed||transaction()||context().modalOpen||nativeScene()?.enabled||state.panel)return;"],
 ["legacy.disabled=editing||busy||explicit||modal||!!state.panel||!!nativeLibrary||!!toolPanel;","legacy.disabled=!legacyAllowed||editing||busy||explicit||modal||!!state.panel||!!nativeLibrary||!!toolPanel;"],
 ["#menu-core01-bar{display:grid;","body.menu-core01-pilot[data-menu-core01-owner=\"native-panel\"]:has(#cz-panel:not([hidden])) #astral-close-menus{display:none!important;pointer-events:none!important}\n #menu-core01-bar{display:grid;"]
]);

// MENU-CORE02E2g: native docks may be siblings of stage; hide only retired launch bars throughout the approved skin, not native panels or handlers.
patch('ui01c.js',[
 ["document.body.classList.add('menu-core01-pilot');","document.body.classList.add('menu-core01-pilot');\n if(new URLSearchParams(location.search).get('menuSkin')==='1')document.body.classList.add('menu-core02-unified');"],
 ["#menu-core01-bar{display:grid;","body#astral-3d-active.menu-core01-pilot.menu-core02-unified :is(#cz-top,#cz-dock,#k055j-bar,#board-3d-choice){display:none!important;pointer-events:none!important}\n #menu-core01-bar{display:grid;"]
]);

// TEST-DICE01e: one explicit preset action creates/restores the isolated copy and starts its verified native 30s player. Ordinary reload does not autoplay.
patch('d17s-circus.js',[
 ["u.searchParams.delete('presetReturn');return u.pathname+u.search+u.hash;","u.searchParams.delete('presetReturn');u.searchParams.delete('diceLaunch');return u.pathname+u.search+u.hash;"],
 ["const action=button(tr('Avaa','Open'),async()=>{","function diceUnified(){return ['dice','dice-dual'].includes(current)&&scope===current&&window.AstralMenuCorePilot===true&&window.AstralPreviewStorageUI03b?.isolated===true&&query.get('menuSkin')==='1';}\n function dicePhase(value){\n  const u=new URL(location.href);if(value)u.searchParams.set('diceLaunch',value);else u.searchParams.delete('diceLaunch');\n  history.replaceState(history.state,'',u.pathname+u.search+u.hash);\n }\n function diceReady(){\n  const identity=window.AstralPresetWorkspace?.status?.(),board=window.AstralBoard3D?.getStatus?.(),A=window.AstralAnimator,scene=A?.scene?.();\n  const id='group:n3-dice-'+identity?.id,entities=window.AstralAnimationBridge?.entities?.()||[];\n  if(current==='dice-dual')return identity?.preset==='dice-dual'&&board?.active&&board.loaded&&board.strokes===67&&entities.filter(e=>e.count===42||e.count===25).length===2&&scene?.entries?.length===2&&window.AstralRoutesD07a?.list?.().length===2&&scene.entries.every(e=>{const r=window.AstralRoutesD07a.get(e.routeId);return !!r&&r.ownerId===e.id&&e.followRoute&&r.points.length>=2;})&&scene.timeline?.sections?.reduce((n,s)=>n+Number(s.duration),0)===30;\n  return identity?.preset==='dice'&&board?.active&&board.loaded&&board.strokes===25&&entities.some(e=>e.id===id&&e.count===25)&&scene?.entries?.some(e=>e.id===id&&e.routeId==='route:dice')&&scene.timeline?.sections?.reduce((n,s)=>n+Number(s.duration),0)===30;\n }\n async function startDice(phase='1'){\n  if(busy||!diceUnified())return;\n  if(!canSwitch()){blocked();return;}\n  busy=true;render();\n  try{\n   if(!window.AstralMenuCore02Skin?.status?.().active)throw Error('dice-skin-not-ready');\n   const result=await (current==='dice-dual'?window.AstralProjectLibraryD16ZK?.openDualDicePreset?.():window.AstralProjectLibraryD16ZK?.openDicePreset?.());\n   if(!result?.ok)throw Error(result?.reason||'dice-project-unavailable');\n   if(result.needsReload){\n    if(phase==='play')throw Error('dice-restore-not-loaded');\n    dicePhase('play');location.reload();return;\n   }\n   if(!diceReady())throw Error('dice-scene-not-ready');\n   dicePhase(null);\n   if(dialog.open)dialog.close();\n   const A=window.AstralAnimator;\n   if(!A.scene().enabled)A.enter();\n   if(!A.scene().enabled||window.AstralPresentationD16D?.status?.().presenting)throw Error('dice-player-not-ready');\n   A.previewAt(0);\n   if(!A.scene().playing)A.play();\n   if(!A.scene().playing)throw Error('dice-play-not-started');\n  }catch(e){\n   dicePhase(null);status.textContent=tr('Noppatesti ei käynnistynyt: ','Dice test did not start: ')+String(e?.message||e);\n   if(!dialog.open)dialog.showModal();\n  }finally{busy=false;render();}\n }\n function bootDice(){\n  const phase=query.get('diceLaunch');\n  if(!diceUnified()||query.getAll('diceLaunch').length!==1||!['1','play'].includes(phase))return;\n  const deadline=performance.now()+20000;\n  function ready(){\n   if(window.AstralBoard3D?.getStatus?.().loaded&&window.AstralProjectLibraryD16ZK?.openDicePreset&&window.AstralProjectLibraryD16ZK?.openDualDicePreset&&window.AstralAnimator?.scene&&window.AstralAnimationBridge?.entities&&window.AstralMenuCore02Skin?.status?.().active){void startDice(phase);return;}\n   if(performance.now()<deadline){setTimeout(ready,100);return;}\n   dicePhase(null);status.textContent=tr('Noppatestin lataus keskeytyi. Käynnistä uudelleen.','Dice loading stopped. Start again.');if(!dialog.open)dialog.showModal();\n  }\n  ready();\n }\n const action=button(tr('Avaa','Open'),async()=>{"],
 ["if(selected!==current){if(!canSwitch()){blocked();return;}const dest=presetDestination(selected,location.href);if(dest)location.assign(dest);return;}","if(selected!==current){if(!canSwitch()){blocked();return;}const dest=presetDestination(selected,location.href);if(dest){const u=new URL(dest,location.origin);if(['dice','dice-dual'].includes(selected)&&u.searchParams.get('menuCore')==='1'&&u.searchParams.get('menuSkin')==='1')u.searchParams.set('diceLaunch','1');location.assign(u.pathname+u.search+u.hash);}return;}\n  if(diceUnified()){await startDice();return;}"],
 ["action.textContent=selected===current?","action.textContent=['dice','dice-dual'].includes(selected)&&query.get('menuSkin')==='1'?tr('Käynnistä noppatesti','Start dice test'):selected===current?"],
 ["window.addEventListener('resize',queue);queue();\n}\nfunction mount(){","window.addEventListener('resize',queue);queue();bootDice();\n}\nfunction mount(){"]
]);
patch('d16zk-project-library.js',[
 ["if((await packets.list()).some(p=>p.id===identity.id))return {ok:true,existing:true};\n    const board=window.AstralBoard3D?.getStatus?.(),scene=window.AstralAnimator?.scene?.();","const board=window.AstralBoard3D?.getStatus?.(),scene=window.AstralAnimator?.scene?.();\n    if((await packets.list()).some(p=>p.id===identity.id)){\n     if(board?.active&&board.loaded&&!board.strokes&&!scene?.entries?.length&&!board.saveError)return await atomicRestore(await get(identity.id));\n     return {ok:true,existing:true};\n    }"]
]);

// OWN01-UNIFIED01a: retire audited launch chrome, preserve the native command targets, give the model panel exclusive input ownership in the new skin.
patch('ui01c.js',[
 ["const nativeLibraries=[['astral-d16s-toggle'","const nativeLibraries=[...(document.body.classList.contains('menu-core02-unified')?[['menu-core01-model-close','k04h-panel']]:[]),['astral-d16s-toggle'"],
 ["if(desk?.getClientRects().length&&getComputedStyle(desk).display!=='none'&&!window.AstralK04W?.state?.().edit&&edit?.getClientRects().length)edit.click();","if(desk?.getClientRects().length&&getComputedStyle(desk).display!=='none'&&!window.AstralK04W?.state?.().edit&&edit&&(document.body.classList.contains('menu-core02-unified')||edit.getClientRects().length))edit.click();"],
 ["#menu-core01-bar{display:grid;","body#astral-3d-active.menu-core01-pilot.menu-core02-unified :is(#astral-d16h-head,#astral-d16h-menu,#astral-close-menus,#astral-preset-launcher,#k04w-desk > div:has(> #k04w-title)){display:none!important;pointer-events:none!important}\n #menu-core01-bar{display:grid;"]
]);

// OWN01-UNIFIED01b: command identities must never depend on the ordering of the native owner registry.
patch('ui01c.js',[["const index={'models.outfits':0,'animate.browser':1,'camera.views':2,'camera.find':3,'edit.native':4,'edit.light':5}[id];\n   const [toggle,panelId]=nativeLibraries[index],target=$(toggle),native=$(panelId);","const toggleId={'models.outfits':'astral-d16s-toggle','animate.browser':'astral-d16r-toggle','camera.views':'astral-architect-toggle-d14n','camera.find':'astral-viewer-quick-d14f','edit.native':'cz-tools','edit.light':'astral-light-quick-d14i'}[id];\n   const entry=nativeLibraries.find(([toggle])=>toggle===toggleId);if(!entry)return null;\n   const [toggle,panelId]=entry,target=$(toggle),native=$(panelId);"]]);

// OWN01-DISMISS01a: one shared panel, same opener toggles it, different opener switches it; consume the complete canvas dismissal gesture.
patch('ui01c.js',[
 ["function openHeader(slot,configure=false){\n  if(!Object.hasOwn(headerRoots,slot)||!window.AstralMenuCore02Skin?.status().active||!['canvas','native-tool'].includes(uiOwner))return;","function openHeader(slot,configure=false){\n  if(!Object.hasOwn(headerRoots,slot)||!window.AstralMenuCore02Skin?.status().active||!(['canvas','native-tool'].includes(uiOwner)||unifiedDismiss()&&uiOwner==='shared-panel'||slot==='views'&&uiOwner==='native-workspace'&&!nativeScene()?.playing&&!context().transaction&&!nativeInput()?.explicitOwner))return;"],
 ["function blockStage(block){\n  if(block&&stageInertBefore===null)","function blockStage(block){\n  if(unifiedDismiss())return;\n  if(block&&stageInertBefore===null)"],
 ["gateCanvases(!!window.AstralProjectionE2?.status?.().active&&!window.AstralProjectionE2.status().editable||selector||!!nativeLibrary||toolPanel==='explode'","gateCanvases(!!window.AstralProjectionE2?.status?.().active&&!window.AstralProjectionE2.status().editable||selector||unifiedDismiss()&&!!state.panel||!!nativeLibrary||toolPanel==='explode'"],
 ["document.body.dataset.menuCore01Owner=uiOwner;","document.body.dataset.menuCore01Owner=uiOwner;\n  if(unifiedDismiss()&&state.panel){const layout=window.AstralMenuCore02Skin?.status?.().layout;if(layout?.canvas){const reserve=Math.ceil(layout.canvas.top)+(stage.clientWidth<540?44:0);panel.style.maxHeight=Math.max(64,stage.clientHeight-reserve)+'px';}}else if(unifiedDismiss())panel.style.removeProperty('max-height');"],
 ["for(const b of bar.children)b.setAttribute('aria-expanded',String(state.panel===b.dataset.root));","for(const b of bar.children)b.setAttribute('aria-expanded',String(state.panel===b.dataset.root&&(!unifiedDismiss()||!activeHeader)));\n  if(unifiedDismiss())for(const slot of Object.keys(headerRoots))$('menu-core02-'+slot)?.setAttribute('aria-expanded',String(!!state.panel&&activeHeader===slot));"],
 ["const navigationContext=context();\n  const next=P.menuTransition(state,event,navigationContext);","const differentOpener=unifiedDismiss()&&event.type==='toggle'&&state.panel===event.root&&(activeHeader||null)!==(event.headerSlot||null);\n  const next=P.menuTransition(differentOpener?{panel:null,group:null}:state,event,navigationContext);"],
 ["state=next.state;activeHeader=state.panel&&event.headerSlot?event.headerSlot:null;","if(unifiedDismiss()&&next.state.panel)quickExpanded=false;\n  state=next.state;activeHeader=state.panel&&event.headerSlot?event.headerSlot:null;"],
 ["shortLandscape.addEventListener('change',refreshState);","// The unified shell keeps header launchers reachable while canvas input is gated.\n const unifiedDismiss=()=>document.body.classList.contains('menu-core02-unified');\n const headerHit=e=>!!e.target?.closest?.('#menu-core02-left,#menu-core02-title,#menu-core02-right,#menu-core02-structure,#menu-core02-views');\n const inBoard=e=>{const r=$('board-wrap')?.getBoundingClientRect();return !!r&&e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom;};\n const dismissPointers=new Map();let dismissClick=false;\n function consumeDismiss(e){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();}\n document.addEventListener('pointerdown',e=>{\n  if(!unifiedDismiss())return;\n  dismissClick=false;\n  if(!dismissPointers.size&&(!panel.open||context().modalOpen||!stage.contains(e.target)||headerHit(e)))return;\n  const eligible=!dismissPointers.size&&inBoard(e);\n  for(const p of dismissPointers.values())p.eligible=false;\n  dismissPointers.set(e.pointerId,{x:e.clientX,y:e.clientY,eligible});\n  try{stage.setPointerCapture(e.pointerId);}catch{}\n  consumeDismiss(e);\n },{capture:true,passive:false});\n document.addEventListener('pointermove',e=>{\n  const p=dismissPointers.get(e.pointerId);if(!p)return;\n  if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>12)p.eligible=false;\n  consumeDismiss(e);\n },{capture:true,passive:false});\n for(const type of ['pointerup','pointercancel'])document.addEventListener(type,e=>{\n  const p=dismissPointers.get(e.pointerId);if(!p)return;\n  consumeDismiss(e);dismissPointers.delete(e.pointerId);dismissClick=true;\n  if(type==='pointerup'&&p.eligible&&!dismissPointers.size&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<=12&&panel.open&&!context().modalOpen&&!context().transaction)navigate({type:'close'});\n },{capture:true,passive:false});\n document.addEventListener('click',e=>{\n  if(!unifiedDismiss())return;\n  if(dismissClick&&e.detail!==0){dismissClick=false;consumeDismiss(e);return;}\n  if(panel.open&&stage.contains(e.target)&&!headerHit(e))consumeDismiss(e);\n },{capture:true,passive:false});\n document.addEventListener('wheel',e=>{if(unifiedDismiss()&&panel.open&&stage.contains(e.target))consumeDismiss(e);},{capture:true,passive:false});\n shortLandscape.addEventListener('change',refreshState);"]
]);

// OWN01-XYZ02b: guard the actual generated classic script, not a minifier-dependent source fragment.
// No legacy workdesk initialization (canvas, context, timer, observers, UI or API)
// on the unified editor route. Other routes keep their existing generated script.
{
  const path=dir+'k04w-workdesk.js';
  const original=fs.readFileSync(path,'utf8');
  assert.ok(original.includes('AstralK04W')&&original.includes('k04w-canvas'),'generated workdesk identity');
  const wrapped='if (!(window.AstralMenuCorePilot===true && new URLSearchParams(location.search).get("menuSkin")==="1")) {\n'+original+'\n}\n';
  const program=new vm.Script(wrapped);
  // Executing the generated file on a unified route must not touch document,
// storage, timers, or any of the legacy APIs; these are deliberately absent.
  const sandbox={window:{AstralMenuCorePilot:true},location:{search:'?menuCore=1&menuSkin=1'},URLSearchParams};
  program.runInNewContext(sandbox);
  assert.deepEqual(Object.keys(sandbox.window),['AstralMenuCorePilot']);
  fs.writeFileSync(path,wrapped);
  console.log('OWN01-XYZ02b PASS generated legacy renderer boot gate; native browser acceptance pending');
}

// FIRSTPAINT03: the retired board image is absent from the source and all generated routes.
{
 const path=dir+'index.html';let html=fs.readFileSync(path,'utf8');
 const scope='<script id="astral-preset-scope">';
 assert.equal(html.split(scope).length,2);
 const mark='<script id="menu-core02-first-paint">if(window.AstralMenuCorePilot===true&&new URLSearchParams(location.search).get("menuSkin")==="1")document.documentElement.classList.add("menu-core02-unified-entry");</script><style id="menu-core02-first-paint-css">html.menu-core02-unified-entry #stage:not(.menu-core02-skin) #astral-board-observatory-signature,html.menu-core02-unified-entry #nose{display:none!important;pointer-events:none!important}</style>';
 html=html.replace(scope,mark+scope);
 assert.ok(!/<img\\b[^>]*\\bid=(["'])background\\1[^>]*>/i.test(html),'retired background absent');
 assert.ok(!html.includes('./tausta.webp'),'retired bitmap reference absent');
 assert.ok(!fs.existsSync(dir+'tausta.webp'),'retired bitmap file absent');
 fs.writeFileSync(path,html);
 console.log('MENU-CORE02-FIRSTPAINT03 PASS retired image and restoration code absent');
}

// SIGNATURE01b: a shared panel has exactly its own close control, never generic legacy dismiss chrome.
patch('ui01c.js',[
 ["#menu-core01-bar{display:grid;","body.menu-core02-unified[data-menu-core01-owner=\"shared-panel\"] [data-menu-dismiss]{display:none!important;pointer-events:none!important}\n #menu-core01-bar{display:grid;"]
]);

 // FREECAM01a: verify unbounded translation and local rotation mathematics before native integration.
{
 const M=freeCameraMath();let s={eye:[0,0,0],...M.basis(0,0)};
 for(let i=0;i<720;i++)s=M.turn(s,.013,.019,.011);
 for(const v of [s.right,s.up,s.back])assert.ok(Math.abs(Math.hypot(...v)-1)<1e-10);
 for(const [a,b] of [[s.right,s.up],[s.right,s.back],[s.up,s.back]])assert.ok(Math.abs(M.dot(a,b))<1e-10);
 s=M.translate(s,1e5,-2e5,3e5);assert.ok(Math.hypot(...s.eye)>300000);
 const p=s.eye.map((v,i)=>v-10*s.back[i]+2*s.right[i]+3*s.up[i]);
 const q=M.project(s,p,3.2,1.5);assert.ok(Math.abs(q.x-3.2*2/15)<1e-9&&Math.abs(q.y-.96)<1e-9);
 const ray=M.ray(s,q.x,q.y,3.2,1.5);assert.ok(ray.every((v,i)=>Math.abs(s.eye[i]+10*v-p[i])<1e-8));
 assert.ok(Math.abs(M.angleDelta(Math.PI-.01,-Math.PI+.01)-.02)<1e-10);
 console.log('FREECAM01a PASS 6DOF orthonormal basis, outside world, CPU projection and ray');
}
// DICE-TERRAIN01: replace only the dice preset's native landscape polygon source.
// The geometry lives in the same XYZ renderer, not in an additional canvas or project.
{
 const faces=diceCheckerboard();assert.equal(faces.length,64);
 const wide=diceCheckerboard(true);assert.equal(wide.length,64);assert.equal(wide.filter(f=>f.c[0]>.5).length,32);assert.ok(Math.min(...wide.flatMap(f=>f.v.map(v=>v[2])))< -5.2);
 assert.equal(faces.filter(f=>f.c[0]>.5).length,32);assert.ok(faces.every(f=>f.v.length===4&&f.v.every(p=>p[1]===-.62)));
 const file=dir+'02cz-3d.js';let source=fs.readFileSync(file,'utf8');
 const terrain=source.match(/skinPolygons\.push\(\.\.\.\(window\.AstralTerrainD14B\?\.polygons\?\.\(\)\s*\|\|\s*\[\]\)\);/g);
 assert.equal(terrain?.length,1,'native terrain polygon source');
 source=source.replace(terrain[0],()=> 'skinPolygons.push(...(window.AstralMenuCorePilot&&(window.AstralPresetScope==="dice"||(window.AstralPresetScope==="dice-dual"||(!window.AstralPresetScope&&window.AstralPreviewStorageUI03b?.isolated===true&&new URLSearchParams(location.search).get("diceBoard")==="1")))?('+diceCheckerboard.toString()+')((window.AstralPresetScope==="dice-dual"||(!window.AstralPresetScope&&window.AstralPreviewStorageUI03b?.isolated===true&&new URLSearchParams(location.search).get("diceBoard")==="1"))):(window.AstralTerrainD14B?.polygons?.()||[])));');
 // Diagnostic reads the actual geometry list built for native WebGL/software rendering.
 const drawAt=source.indexOf('function draw(){');assert.ok(drawAt>0);
 source=source.slice(0,drawAt)+'window.AstralDiceTerrain01=Object.freeze({status:()=>({active:!!window.AstralMenuCorePilot&&(window.AstralPresetScope==="dice"||(window.AstralPresetScope==="dice-dual"||(!window.AstralPresetScope&&window.AstralPreviewStorageUI03b?.isolated===true&&new URLSearchParams(location.search).get("diceBoard")==="1"))),dual:!!window.AstralMenuCorePilot&&(window.AstralPresetScope==="dice-dual"||(!window.AstralPresetScope&&window.AstralPreviewStorageUI03b?.isolated===true&&new URLSearchParams(location.search).get("diceBoard")==="1")),faces:skinPolygons.filter(f=>f.v?.length===4&&f.v.every(p=>p[1]===-.62)).map(f=>({v:f.v,c:f.c}))})});\n'+source.slice(drawAt);
 new vm.Script(source);fs.writeFileSync(file,source);
 console.log('DICE-TERRAIN01 PASS 64 fixed XYZ cells in native renderer, no reflection or extra strokes');
}

// MINI-VIEW01 F/G integration: inject into native renderer, after all legacy/E2 transforms.
{
 const file=dir+'02cz-3d.js';let source=fs.readFileSync(file,'utf8');
 const replace=(before,after)=>{assert.equal(source.split(before).length,2,'MINI-VIEW01 '+before);source=source.replace(before,()=>after);};
 replace('function draw(){','const miniView=('+miniViewRuntime.toString()+')();\nwindow.AstralMiniView01=miniView;\nfunction draw(){');
 replace('function projectEndpoint(q){','function projectEndpoint(q){const miniHit=miniView.pickProjection(q);if(miniHit)return miniHit;');
 // A/B is explicit point picking, never freehand drawing (same policy as B13A).
 replace(" setTool('free');\n // 3D anchor selection must use touch drawing mode, not rotation."," if(e2Scope()){\n  if(cameraNavEnabled)cameraEnable(false,true);\n  rotateChanged=false;setTool('free',false);actorUiDrawArmed=false;\n }else setTool('free');\n // 3D anchor selection must use touch drawing mode, not rotation.");
 replace('function b13bFind(e,allowSelection=false){','function b13bFind(e,allowSelection=false,all=false){');
 replace('const h=otherPoint?hits.find(candidate=>b13bDist(candidate.point,otherPoint)>.025):hits[0];',
  'if(all){const nearest=[];for(const hit of hits.slice().sort((a,b)=>a.distance-b.distance||b.depth-a.depth)){if(otherPoint&&b13bDist(hit.point,otherPoint)<=.025)continue;if(nearest.some(h=>b13bDist(h.point,hit.point)<.00001))continue;nearest.push(hit);if(nearest.length===5)break;}return nearest;}\n const h=otherPoint?hits.find(candidate=>b13bDist(candidate.point,otherPoint)>.025):hits[0];');
 replace('const t=e2View?tScreen:','const t=(miniView.orthographicPicking()||(!miniView.picking()&&e2View))?tScreen:');
 const start=source.indexOf('function draw(){'),end=source.indexOf('function drawSoftware(',start);
 assert.ok(start>=0&&end>start,'MINI-VIEW01 draw bounds');
 let draw=source.slice(start,end),calls=draw.match(/gl\.drawArrays\(gl\.TRIANGLES,[^;]+\);/g);
 assert.equal(calls?.length,2,'same native opaque/transparent passes');
 const close=draw.lastIndexOf('}');assert.ok(close>draw.lastIndexOf(calls[1]));
 draw=draw.slice(0,close)+'\n  miniView.paint(w,h,()=>{gl.depthMask(true);'+calls[0]+'gl.depthMask(false);'+calls[1]+'gl.depthMask(true);});\n '+draw.slice(close);
 source=source.slice(0,start)+draw+source.slice(end);
 new vm.Script(source);fs.writeFileSync(file,source);
 console.log('MINI-VIEW01 native second viewport integration, shared XYZ hit test and draw passes');
}

// FREECAM01b: native shader, CPU picking and gestures use the same local pose.
{
 const file=dir+'02cz-3d.js';let source=fs.readFileSync(file,'utf8');
 const replace=(before,after)=>{assert.equal(source.split(before).length,2,'FREECAM01b '+before);source=source.replace(before,()=>after);};
 replace('const actor05dTouches=new Map();','const freeCameraMath='+freeCameraMath.toString()+';\nconst freeCam=('+freeCameraRuntime.toString()+')();\nwindow.AstralFreeCam01=freeCam;\nconst actor05dTouches=new Map();');
 replace('function cameraResetState(){','function cameraResetState(){freeCam.setRoll(0);');
 replace('if(e2View){const p=e2Projector()?.project(q);if(p)return {...p,depth:p.depth/100};}','if(e2View){const p=e2Projector()?.project(q);if(p)return {...p,depth:p.depth/100};}if(freeCam.scope()&&Math.abs(freeCam.roll())>1e-10)return freeCam.projectPose(freeCam.pose(),q,canvas.getBoundingClientRect());');
 replace('function worldPoint(e){if(e2View)return e2AbsolutePoint(e.clientX,e.clientY);','function worldPoint(e){if(e2View)return e2AbsolutePoint(e.clientX,e.clientY);if(freeCam.scope()&&Math.abs(freeCam.roll())>1e-10)return freeCam.worldPointAt(e);');
 replace('if(e2View){const a=e2Axis();return a?.axis===2?e2AbsolutePoint(px,py,z):null;}','if(e2View){const a=e2Axis();return a?.axis===2?e2AbsolutePoint(px,py,z):null;}if(freeCam.scope()&&Math.abs(freeCam.roll())>1e-10)return freeCam.worldZ(px,py,z);');
 replace('function snappedPoint(e){if(e2View)return drawing?._snap?e2AnchorPoint(e,drawing._snap):worldPoint(e);','function snappedPoint(e){if(e2View)return drawing?._snap?e2AnchorPoint(e,drawing._snap):worldPoint(e);if(freeCam.scope()&&Math.abs(freeCam.roll())>1e-10&&drawing?._snap){const a=drawing._snap,r=canvas.getBoundingClientRect(),k=2*(3.6-a.depth)/(3.2*zoom*r.height),b=freeCam.basis();return a.point.map((v,i)=>+(v+k*((e.clientX-a.x)*b.right[i]-(e.clientY-a.y)*b.up[i])).toFixed(5));}');
 replace('void main(){if(u_e2Active>0.5){','uniform float u_freeRoll;void main(){if(u_e2Active>0.5){');
 const shaderTail='v_col=a_col;return;}';
 replace(shaderTail,shaderTail+'if(abs(u_freeRoll)>0.0000001){vec3 fp=a_pos-u_viewFocus;float cy=cos(u_yaw),sy=sin(u_yaw),cp=cos(u_pitch),sp=sin(u_pitch);float x=cy*fp.x+sy*fp.z,z=-sy*fp.x+cy*fp.z,y=cp*fp.y-sp*z,d=sp*fp.y+cp*z;float c=cos(u_freeRoll),s=sin(u_freeRoll),n=u_viewDistance-d;gl_Position=vec4((c*x+s*y)*3.2*u_zoom/u_aspect,(-s*x+c*y)*3.2*u_zoom,n-.16,n);v_col=a_col;return;}');
 replace("const e2=e2Projector();\n  gl.uniform1f(gl.getUniformLocation(program,'u_e2Active'),e2?1:0);","const e2=e2Projector();\n  gl.uniform1f(gl.getUniformLocation(program,'u_freeRoll'),freeCam.scope()?freeCam.roll():0);\n  gl.uniform1f(gl.getUniformLocation(program,'u_e2Active'),e2?1:0);");
 const start=source.indexOf('function worldDrag(id,dx,dy){'),end=source.indexOf('function screenWorld(',start);assert.ok(start>=0&&end>start,'worldDrag bounds');
 let drag=source.slice(start,end);const basis=drag.match(/const right=\[Math\.cos\(yaw\),0,Math\.sin\(yaw\)\];\s*const up=\[Math\.sin\(pitch\)\*Math\.sin\(yaw\),Math\.cos\(pitch\),-Math\.sin\(pitch\)\*Math\.cos\(yaw\)\];/);assert.ok(basis,'native world drag basis');
 drag=drag.replace(basis[0],()=> 'const {right,up}=freeCam.scope()?freeCam.basis():freeCameraMath().basis(yaw,pitch);');source=source.slice(0,start)+drag+source.slice(end);
 new vm.Script(source);fs.writeFileSync(file,source);
 console.log('FREECAM01b native perspective/CPU rays and 6DOF gestures integrated');
}

// SURFACE-CLOSED01: general XYZ contour fill in the existing native tools panel.
{
 const file=dir+'02cz-3d.js';let source=fs.readFileSync(file,'utf8');
 const anchor=' const planeRow=row(),planeSelect=document.createElement(\'select\');';
 assert.equal(source.split(anchor).length,2,'SURFACE-CLOSED01 native panel anchor');
 source=source.replace(anchor,()=>"function closedContourSkin(item){\n const q=item?.points;\n if(item.skin||item.edges||!Array.isArray(q)||q.length<4||q.length>513||!q.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)))return null;\n const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];\n const n=q.length-1,span=Math.max(...q.map(p=>Math.hypot(...sub(p,q[0]))));\n if(span<.001||Math.hypot(...sub(q[0],q[n]))>Math.min(.025,span*.12))return null;\n const pts=q.slice(0,n),normal=[0,0,0];\n for(let i=0;i<n;i++){const c=cross(sub(pts[i],pts[0]),sub(pts[(i+1)%n],pts[0]));for(let k=0;k<3;k++)normal[k]+=c[k];}\n const area2=Math.hypot(...normal);if(area2<1e-8)return null;\n const unit=normal.map(v=>v/area2);\n if(pts.some(p=>Math.abs(dot(sub(p,pts[0]),unit))>1e-5))return null;\n // Only convex simple contours are filled in this first version; no convex-hull\n // fallback on concave or open paths. Native fit supplies all actual faces.\n for(let i=0;i<n;i++){const v=sub(pts[(i+1)%n],pts[i]),w=sub(pts[(i+2)%n],pts[(i+1)%n]);if(Math.hypot(...v)<1e-6||dot(cross(v,w),unit)<-1e-9)return null;}\n const edges=pts.map((_,i)=>[i,(i+1)%n]);\n const skin=window.AstralSkin?.fit({...item,points:pts,edges,shape:'polyline'},'solid');\n if(skin?.layout!=='faces'||!skin.faces?.length)return null;\n let filled=0;for(const f of skin.faces){if(f.length<3||f.some(i=>!Number.isInteger(i)||i<0||i>=n))return null;for(let i=1;i<f.length-1;i++)filled+=Math.abs(dot(cross(sub(pts[f[i]],pts[f[0]]),sub(pts[f[i+1]],pts[f[0]])),unit));}\n if(Math.abs(filled-area2)>Math.max(1e-8,area2*1e-5))return null;\n return skin;\n}\nfunction fillClosedContours(){\n if(!active||!loaded||drawing||cam01PresentationLocked()||window.AstralAnimator?.scene?.().playing)return;\n const edits=strokes.map(item=>[item,closedContourSkin(item)]).filter(([,skin])=>skin);\n if(!edits.length){paintStatus(en?'No unfilled closed convex planar outlines':'Ei täytettäviä suljettuja kuperia tasoääriviivoja');return;}\n remember();for(const [item,skin] of edits)item.skin=skin;changed();\n paintStatus((en?'Filled outlines: ':'Täytetyt ääriviivat: ')+edits.length);\n}\nif(window.AstralMenuCorePilot){const fill=button('Täytä suljetut kuperat ääriviivat','Fill closed convex outlines',fillClosedContours,'cz-fill-closed-contours');row().append(fill);}\n"+anchor);
 new vm.Script(source);fs.writeFileSync(file,source);
}

// N3-GROUP01: explicit destination survives picking the next member inside the group dialog.
// Ordinary canvas/object selection still follows the selected object's own group.
patch('02cz-3d.js',[["n3Pick.onchange=()=>{objects.value=n3Pick.value;objects.dispatchEvent(new Event('change'))};","n3Pick.onchange=()=>{const destination=n3Id;objects.value=n3Pick.value;objects.dispatchEvent(new Event('change'));if(destination&&n3Dialog.open&&n3Groups().includes(destination)){n3Id=destination;n3Update();}};"]]);

// N3-PIVOT01: version the native newly authored group IDs so saved legacy
// actor tracks retain their original centre semantics. Geometry is unchanged.
patch('02cz-3d.js',[["n3Id='n3-'+Date.now().toString(36)+'-'+(++n3Count);","n3Id='n3-xyz-'+Date.now().toString(36)+'-'+(++n3Count);"],["    if(entity.id.startsWith('group:n3-dice-')){const body=entity.indices.find(i=>strokes[i].name==='dice-body');if(body!==undefined)return center(base.get(body));}\n    return center(entity.indices.map(i=>center(base.get(i))));","    if(entity.id.startsWith('group:n3-xyz-')){\n      const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];let any=false;\n      for(const index of entity.indices)for(const point of base.get(index)||[]){\n        if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))continue;\n        any=true;for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],point[k]);hi[k]=Math.max(hi[k],point[k]);}\n      }\n      if(any)return lo.map((v,k)=>(v+hi[k])/2);\n    }\n    if(entity.id.startsWith('group:n3-dice-')){const body=entity.indices.find(i=>strokes[i].name==='dice-body');if(body!==undefined)return center(base.get(body));}\n    return center(entity.indices.map(i=>center(base.get(i))));"]]);

// POSEKEY-UI01: the existing pose track can be authored through native animation controls.
// A single initial zero key is valid; old multi-key tracks retain interpolation.
patch('route-follow-d07b.js',[["raw.length<2||raw.length>32","raw.length<1||raw.length>32"],["const t=clamp(time,0,keys.at(-1).at);","if(keys.length===1)return {rotation:keys[0].rotation.slice(),scale:keys[0].scale};\n const t=clamp(time,0,keys.at(-1).at);"]]);
patch('animator-d05a.js',[["function renderPane(){","function rigidKeyControls(parent){\n const e=getSelectedEntry(),F=window.AstralRouteFollowerD07b;\n if(!e||!e.id.startsWith('group:n3-xyz-'))return;\n const box=wrap('details');box.id='astral-posekeys';box.open=true;\n const heading=wrap('summary');heading.textContent=tr('Avainruudut · kierto ja koko','Keyframes · rotation and scale');box.append(heading);parent.append(box);\n const note=wrap('p','anim-note');note.textContent=tr('Valitse oma ryhmä, liitä reitti ja säilytä suunta. Ensimmäinen avainruutu on 0 s.','Select your group, attach a route and keep orientation fixed. First keyframe is at 0 s.');box.append(note);\n if(!F?.hasRoute?.(e)||e.turnWithPath!==false)return;\n const keys=F.cleanPoseKeys(e.poseKeys)||[];\n const row=wrap('div','anim-place-row');row.style.flexWrap='wrap';box.append(row);\n const field=(id,fi,en,min,max,step,value)=>{\n  const label=wrap('label');label.textContent=tr(fi,en)+' ';\n  const input=wrap('input');input.type='number';input.id=id;input.min=String(min);input.max=String(max);input.step=String(step);input.value=String(value);input.style.width='5.3em';input.setAttribute('aria-label',tr(fi,en));label.append(input);row.append(label);return input;\n };\n const time=field('astral-posekey-time','Aika s','Time s',0,timelineLength(),.1,keys.length?Math.min(t,timelineLength()):0);\n const current=F.samplePoseKeys(keys,Number(time.value))||{rotation:[0,0,0],scale:1};\n const xyz=['X','Y','Z'].map((axis,i)=>field('astral-posekey-'+axis.toLowerCase(),axis+' °',axis+' °',-180,180,1,current.rotation[i]));\n const scale=field('astral-posekey-scale','Koko %','Scale %',25,300,1,current.scale*100);\n const actions=wrap('div','anim-library');box.append(actions);\n const commit=button('Tallenna avainruutu','Save keyframe');commit.id='astral-posekey-save';actions.append(commit);\n commit.onclick=()=>{\n  const values=[time,...xyz,scale];if(values.some(x=>x.value.trim()===''||!x.checkValidity())){message(tr('Tarkista avainruudun arvot.','Check keyframe values.'));return;}\n  const at=Number(time.value),rotation=xyz.map(x=>Number(x.value)),factor=Number(scale.value)/100;\n  const next=F.cleanPoseKeys([...keys.filter(k=>Math.abs(k.at-at)>1e-8),{at,rotation,scale:factor}].sort((a,b)=>a.at-b.at));\n  if(!next){message(tr('Ensimmäinen avainruutu on 0 s; enintään 32 avainruutua.','First keyframe must be at 0 s; at most 32 keys.'));return;}\n  stop();e.poseKeys=next;t=at;save();redraw();renderPane();\n };\n for(const key of keys){\n  const line=wrap('div','anim-track');\n  const go=button(key.at+' s · '+key.rotation.join(' / ')+'° · '+Math.round(key.scale*100)+' %',key.at+' s · '+key.rotation.join(' / ')+'° · '+Math.round(key.scale*100)+' %');\n  go.dataset.posekeyAt=String(key.at);\n  go.onclick=()=>{stop();t=key.at;redraw();time.value=String(key.at);xyz.forEach((v,i)=>v.value=String(key.rotation[i]));scale.value=String(key.scale*100);};\n  const del=button('Poista','Remove');del.disabled=key.at===0&&keys.length>1;\n  del.onclick=()=>{const next=keys.filter(k=>k!==key);stop();if(next.length)e.poseKeys=next;else delete e.poseKeys;save();redraw();renderPane();};\n  line.append(go,del);box.append(line);\n }\n}\nfunction renderPane(){"],["quick.append(add,inspect,motion,magic);toolsPane.append(quick);","quick.append(add,inspect,motion,magic);toolsPane.append(quick);rigidKeyControls(toolsPane);"]]);

// PROJECT-LIST01: stable snapshot identity on the visible library row.
patch('d16zk-project-library.js',[["const title=document.createElement('span');title.textContent=x.name;","line.dataset.projectId=x.id;const title=document.createElement('span');title.textContent=x.name;"]]);

// CAMERA-SET01: the existing camera menu owns these settings, no second dialog.
patch('ui01c.js',[["  if(activeHeader&&!configuringHeader)list.append(button('menu-core02-config'","  if(state.panel==='camera'&&!activeHeader&&window.AstralFreeCam01?.scope?.())window.AstralFreeCam01.renderSettings(list);\n  if(activeHeader&&!configuringHeader)list.append(button('menu-core02-config'"]]);

// CAMERA-PERF01: opt-in, bounded CPU timings on the real native build/draw path.
// A completed draw is CPU submission, NOT GPU completion or touch-to-photon.
{
 const file=dir+'02cz-3d.js';let source=fs.readFileSync(file,'utf8');
 const replace=(before,after)=>{assert.equal(source.split(before).length,2,'CAMERA-PERF01 '+before);source=source.replace(before,()=>after);};
 replace('function buildGeometry(){',`var cameraPerfSession=null;
 function cameraPerfMeasure(key,fn){
  const m=cameraPerfSession;if(!m)return fn();
  const start=performance.now();try{return fn();}finally{const end=performance.now();if(m[key].length<512)m[key].push(end-start);
   if(key==='draw'){if(m.lastDraw!==null&&m.gaps.length<512)m.gaps.push(end-m.lastDraw);m.lastDraw=end;if(m.pending!==null&&m.response.length<512){m.response.push(end-m.pending);m.pending=null;}}
  }
 }
 function cameraPerfSummary(values){const sorted=values.slice().sort((a,b)=>a-b);return {count:sorted.length,median:sorted.length?sorted[Math.floor((sorted.length-1)*.5)]:null,p95:sorted.length?sorted[Math.floor((sorted.length-1)*.95)]:null,max:sorted.length?sorted.at(-1):null};}
 if(window.AstralMenuCorePilot)window.AstralCameraPerf01=Object.freeze({
  begin:()=>{cameraPerfSession={start:performance.now(),build:[],draw:[],gaps:[],response:[],pending:null,lastDraw:null,inputs:0,shaderLookups:0};return true;},
  input:()=>{const m=cameraPerfSession;if(m){m.inputs++;if(m.pending===null)m.pending=performance.now();}},
  end:()=>{const m=cameraPerfSession;cameraPerfSession=null;if(!m)return null;return {duration:performance.now()-m.start,inputs:m.inputs,shaderLookups:m.shaderLookups,build:cameraPerfSummary(m.build),draw:cameraPerfSummary(m.draw),gaps:cameraPerfSummary(m.gaps),response:cameraPerfSummary(m.response)};}
 });
 function buildGeometry(){return cameraPerfMeasure('build',buildGeometryNative);}
 function buildGeometryNative(){`);
 replace('function draw(){','function draw(){return cameraPerfMeasure("draw",drawNative);}\nfunction drawNative(){');
 new vm.Script(source);fs.writeFileSync(file,source);
 console.log('CAMERA-PERF01 bounded native CPU timing hooks');
}

// CAMERA-PERF02: native renderer only; cache immutable per-program locations.
// A different GL context/program starts a new cache, including on reinitialization.
{
 const file=dir+'02cz-3d.js';let source=fs.readFileSync(file,'utf8');
 const replace=(before,after)=>{assert.equal(source.split(before).length,2,'CAMERA-PERF02 '+before);source=source.replace(before,()=>after);};
 assert.ok(source.includes('gl.getUniformLocation(program,')&&source.includes('gl.getAttribLocation(program,'));
 source=source.replaceAll('gl.getUniformLocation(program,','cameraUniform(').replaceAll('gl.getAttribLocation(program,','cameraAttribute(');
 replace('var cameraPerfSession=null;',`var cameraPerfSession=null,cameraShaderCache;
 function cameraShaderLocation(kind,name){
  if(!cameraShaderCache||cameraShaderCache.gl!==gl||cameraShaderCache.program!==program)cameraShaderCache={gl,program,uniform:new Map(),attribute:new Map()};
  const map=cameraShaderCache[kind];if(!map.has(name)){
   if(cameraPerfSession)cameraPerfSession.shaderLookups++;
   map.set(name,kind==='uniform'?gl.getUniformLocation(program,name):gl.getAttribLocation(program,name));
  }return map.get(name);
 }
 function cameraUniform(name){return cameraShaderLocation('uniform',name);}
 function cameraAttribute(name){return cameraShaderLocation('attribute',name);}`);
 replace('function status(t){state.textContent=t}','function status(t){if(state.textContent!==t)state.textContent=t}');
 new vm.Script(source);fs.writeFileSync(file,source);
 console.log('CAMERA-PERF02 native shader locations cached per context/program; unchanged status not rewritten');
}

// MENU-ORDER01: isolated unified pilot; preserve all existing root command adapters.
patch('ui01c.js',[
  [
    " function fitRootLabels(){",
    "\n // MENU-ORDER01: customize only existing root launchers, with the same owner.\n const rootDefaults=[...P.menuRoots,P.projectRoot].map(r=>r.id);\n const rootOrderKey='astral.menuCore02.rootOrder.v1';\n function normalizedRootOrder(value){\n  const valid=Array.isArray(value)?[...new Set(value.filter(id=>rootDefaults.includes(id)))]:[];\n  return [...valid,...rootDefaults.filter(id=>!valid.includes(id))];\n }\n let rootOrder=rootDefaults.slice();\n try{rootOrder=normalizedRootOrder(JSON.parse(localStorage.getItem(rootOrderKey)||'null'));}catch{}\n function applyRootOrder(){\n  const nodes=new Map([...bar.querySelectorAll('button[data-root]')].map(b=>[b.dataset.root,b]));\n  for(const id of rootOrder){const b=nodes.get(id);if(b)bar.append(b);}\n }\n function saveRootOrder(value){\n  const next=normalizedRootOrder(value);\n  try{localStorage.setItem(rootOrderKey,JSON.stringify(next));}catch{message(tr('Järjestystä ei voitu tallentaa.','Could not save order.'));return false;}\n  rootOrder=next;applyRootOrder();fitRootLabels();return true;\n }\n function renderRootOrder(){\n  const details=el('details','menu-core02-root-order');\n  details.style.gridColumn='1/-1';\n  const summary=el('summary',null,tr('Järjestä ohjauspaneeli','Reorder control panel'));\n  summary.style.cssText='min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600';\n  details.append(summary);\n  const body=el('div',null);\n  details.append(body);list.append(details);\n  function paint(focusId=null,focusDir=null){\n   body.replaceChildren(el('p',null,tr('Vieritä ohjauspaneelia sivulle. Siirrä toimintoja nuolilla; mikään toiminto ei katoa.','Swipe the control panel sideways. Use the arrows to reorder; no action is removed.')));\n   for(const [index,id] of rootOrder.entries()){\n    const root=[...P.menuRoots,P.projectRoot].find(r=>r.id===id);\n    const line=el('div',null);line.className='menu-core02-config-row';line.style.gridTemplateColumns='minmax(0,1fr) repeat(2,44px)';\n    line.append(el('span',null,label(root)));\n    for(const [symbol,delta] of [['←',-1],['→',1]]){\n     const control=button(null,symbol,()=>{const next=rootOrder.slice(),i=next.indexOf(id),j=i+delta;if(j<0||j>=next.length)return;[next[i],next[j]]=[next[j],next[i]];if(saveRootOrder(next))paint(id,delta);});\n     control.dataset.moveRoot=id;control.dataset.moveDir=String(delta);\n     control.disabled=index+delta<0||index+delta>=rootOrder.length;\n     control.setAttribute('aria-label',label(root)+' · '+(delta<0?tr('Siirrä vasemmalle','Move left'):tr('Siirrä oikealle','Move right')));\n     line.append(control);\n    }\n    body.append(line);\n   }\n   body.append(button('menu-core02-root-defaults',tr('Palauta oletusjärjestys','Restore default order'),()=>{if(saveRootOrder(rootDefaults))paint();}));\n   if(focusId){const controls=[...body.querySelectorAll('button[data-move-root]')].filter(b=>b.dataset.moveRoot===focusId&&!b.disabled);(controls.find(b=>b.dataset.moveDir===String(focusDir))||controls[0])?.focus();}\n  }\n  paint();\n }\n function fitRootLabels(){"
  ],
  [
    "  info.textContent='';\n  if(!panel.open)panel.show();",
    "  if(!activeHeader&&unifiedDismiss())renderRootOrder();\n  info.textContent='';\n  if(!panel.open)panel.show();"
  ],
  [
    "  let mins=widths();",
    "  if(unifiedDismiss()){\n   buttons.forEach(b=>b.style.fontSize='12px');\n   const mins=widths();bar.style.gridTemplateColumns=mins.map(n=>'minmax('+n+'px,1fr)').join(' ');\n   bar.dataset.labelLayout='ready';return;\n  }\n  let mins=widths();"
  ],
  [
    " const rootLayoutObserver=new ResizeObserver(fitRootLabels);",
    " if(unifiedDismiss()){\n  applyRootOrder();bar.setAttribute('aria-description',tr('Vieritä sivusuunnassa. Järjestä valikon kautta.','Swipe sideways. Reorder from any menu.'));\n  const rootStyle=el('style','menu-core02-root-order-css');rootStyle.textContent='body.menu-core02-unified #menu-core01-bar{scrollbar-width:thin;scrollbar-color:#bca476 #10273d;overscroll-behavior-x:contain;touch-action:pan-x}body.menu-core02-unified #menu-core01-bar button{padding-inline:9px;touch-action:pan-x}body.menu-core02-unified #menu-core01-bar::-webkit-scrollbar{height:3px}body.menu-core02-unified #menu-core01-bar::-webkit-scrollbar-thumb{background:#bca476;border-radius:4px}';document.head.append(rootStyle);\n }\n const rootLayoutObserver=new ResizeObserver(fitRootLabels);"
  ]
]);
new vm.Script(fs.readFileSync(dir+'ui01c.js','utf8'));
console.log('MENU-ORDER01 root ordering syntax PASS');

// MENU-ORDER02: capture only a dedicated root-order preference before preview storage isolation.
patch('index.html',[["<script id=\"ui03-preview-storage\">","<script id=\"menu-core02-root-preferences\">(()=>{'use strict';if(window.AstralMenuCorePilot!==true||new URLSearchParams(location.search).get('menuSkin')!=='1')return;const key='astral.preview.menuCore02.rootOrder.v1';try{const store=window.localStorage;window.AstralRootOrderPrefs=Object.freeze({read:()=>store.getItem(key),write:value=>{if(typeof value!=='string'||value.length>512)throw Error('invalid root order');store.setItem(key,value);}});}catch{}})();</script><script id=\"ui03-preview-storage\">"]]);
patch('ui01c.js',[["localStorage.getItem(rootOrderKey)||'null'","window.AstralRootOrderPrefs?.read()||localStorage.getItem(rootOrderKey)||'null'"],["localStorage.setItem(rootOrderKey,JSON.stringify(next));","if(!window.AstralRootOrderPrefs)throw Error('persistent preferences unavailable');window.AstralRootOrderPrefs.write(JSON.stringify(next));"]]);
new vm.Script(fs.readFileSync(dir+'ui01c.js','utf8'));
console.log('MENU-ORDER02 isolated persistent root preference syntax PASS');

 
// MENU-DIAG01: preview-only runtime evidence for frozen menu reports.
{
 const code = String.raw`(()=>{'use strict';
 const q=new URLSearchParams(location.search);
 if(!location.hostname.endsWith('-randuxnet-4977.vercel.app')||q.get('menuDiag')!=='1'||window.AstralMenuCorePilot!==true)return;
 const events=[];
 const snapshot=()=>{
  const panel=document.getElementById('menu-core01-panel');
  const board=window.AstralBoard3D?.getStatus?.();
  const menu=window.AstralMenuCore01?.status?.()||null;
  const roots=[...document.querySelectorAll('#menu-core01-bar button[data-root]')].map(b=>({root:b.dataset.root,disabled:b.disabled,expanded:b.getAttribute('aria-expanded'),rect:(()=>{const r=b.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]})()}));
  return {checkpoint:'MENU-DIAG02',viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},scope:window.AstralMenuCorePilot,storage:window.AstralPreviewStorageUI03b?.isolated===true,persistentWorkspace:window.AstralPersistentWorkspace===true,policy:!!window.AstralQuickPolicyUI02a?.menuTransition,menu,owner:document.body.dataset.menuCore01Owner||null,bodyClasses:document.body.className,board:board?{active:board.active,loaded:board.loaded,renderer:board.renderer}:null,roots,panel:panel?{open:panel.open,hidden:panel.hidden,display:getComputedStyle(panel).display,rect:(()=>{const r=panel.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]})()}:null,dialogs:[...document.querySelectorAll('dialog[open]')].map(x=>x.id||'(unnamed)'),navigateTrace:(window.__astralMenuDiagTrace||[]).slice(-20),events:events.slice(-12)};
 };
 document.addEventListener('click',e=>{
  const b=e.target?.closest?.('#menu-core01-bar button[data-root],#menu-core02-left,#menu-core02-title,#menu-core02-right,#menu-core02-structure,#menu-core02-views');
  if(!b)return;
  events.push({phase:'capture',target:b.id||b.dataset.root||b.textContent,disabled:!!b.disabled,onclick:typeof b.onclick,handler:String(b.onclick||'').slice(0,240),defaultPrevented:e.defaultPrevented});
  queueMicrotask(()=>events.push({phase:'after-click',target:b.id||b.dataset.root||b.textContent,menu:window.AstralMenuCore01?.status?.()||null,panelOpen:!!document.getElementById('menu-core01-panel')?.open,bodyOwner:document.body.dataset.menuCore01Owner||null}));
 },true);
 function mount(){
  if(document.getElementById('menu-diag01'))return;
  const wrap=document.createElement('section');wrap.id='menu-diag01';
  wrap.style.cssText='position:fixed;right:8px;top:8px;z-index:2147483647;max-width:min(94vw,560px);max-height:30vh;overflow:auto;background:#10273d;color:#fff0d0;border:1px solid #bca476;border-radius:8px;padding:8px;font:12px system-ui;box-shadow:0 2px 12px #0009';
  const btn=document.createElement('button');btn.type='button';btn.textContent='Valikkodiagnostiikka';btn.style.cssText='min-height:44px;padding:8px;background:#28465c;color:#fff0d0;border:1px solid #bca476;border-radius:6px;font:600 13px system-ui';
  const out=document.createElement('textarea');out.readOnly=true;out.hidden=true;out.rows=12;out.style.cssText='display:block;width:min(88vw,520px);max-height:36vh;margin-top:8px;background:#071525;color:#fff0d0;font:11px monospace;white-space:pre;overflow:auto';
  btn.onclick=()=>{out.hidden=!out.hidden;if(!out.hidden){out.value=JSON.stringify(snapshot(),null,2);out.focus();out.select();}};
  wrap.append(btn,out);document.body.append(wrap);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 window.AstralMenuDiag01=Object.freeze({snapshot});
})();`;
 const html='</body>';
 const injected='<script>'+code+'</script></body>';
 patch('index.html',[[html,injected]]);
 new vm.Script(code);
 console.log('MENU-DIAG01 preview-only diagnostics syntax PASS');
}


// MENU-BOOT01: don't wait for unrelated image loads; show a scoped startup diagnosis.
patch('ui01c.js',[["};if(document.readyState!=='complete')window.addEventListener('load',start,{once:true});else start();return;}","};if(document.readyState==='complete')start();else{document.addEventListener('DOMContentLoaded',start,{once:true});window.addEventListener('load',start,{once:true});}return;}"]]);
patch('index.html',[["<script id=\"astral-preset-scope\">","<script id=\"menu-core02-startup\">(()=>{'use strict';if(!document.documentElement.classList.contains('menu-core02-unified-entry'))return;\n const failures=[];const add=v=>{const s=String(v||'').slice(0,200);if(s&&!failures.includes(s)&&failures.length<8)failures.push(s);};\n window.addEventListener('error',e=>add(e.message||e.target?.src||'asset error'),true);\n window.addEventListener('unhandledrejection',e=>add(e.reason?.message||e.reason));\n const start=Date.now();let pane,label,copy,retry,timer;\n const report=()=>{let board;try{board=window.AstralBoard3D?.getStatus?.();}catch(e){add(e.message);}\n return {checkpoint:'MENU-BOOT01',ready:document.readyState,scope:window.AstralMenuCorePilot===true,storage:window.AstralPreviewStorageUI03b?.isolated===true,policy:!!window.AstralQuickPolicyUI02a?.menuTransition,menu:!!window.AstralMenuCore01,skin:!!window.AstralMenuCore02Skin?.status?.()?.active,board:!!board,loaded:!!board?.loaded,active:!!board?.active,renderer:board?.renderer||'none',errors:failures.slice()};};\n function init(){if(pane||!document.body)return;const en=new URLSearchParams(location.search).get('lang')==='en';\n pane=document.createElement('section');pane.id='menu-core02-startup-status';pane.style.cssText='position:fixed;inset:0;z-index:2147483640;background:#0b1028;color:#fff0d0;display:grid;place-content:center;gap:12px;padding:24px;text-align:center;font:16px system-ui';pane.setAttribute('role','status');\n label=document.createElement('p');copy=document.createElement('button');retry=document.createElement('button');\n for(const b of [copy,retry]){b.type='button';b.style.cssText='min-height:44px;background:#28465c;color:#fff0d0;border:1px solid #a78e60;border-radius:8px;font:inherit';b.hidden=true;}\n retry.textContent=en?'Retry loading':'Lataa uudelleen';retry.onclick=()=>location.reload();\n copy.textContent=en?'Show diagnostics':'Näytä käynnistystiedot';copy.onclick=()=>{const out=document.createElement('textarea');out.readOnly=true;out.rows=9;out.value=JSON.stringify(report(),null,2);out.style.cssText='width:100%;max-width:90vw;box-sizing:border-box';pane.append(out);out.focus();out.select();copy.disabled=true;};\n pane.append(label,retry,copy);document.body.append(pane);const tick=()=>{const r=report();if(r.menu&&r.skin&&r.loaded&&r.active){clearInterval(timer);pane.remove();return;}const overdue=Date.now()-start>12000;label.textContent=overdue?(en?'The editor did not start. Retry or show diagnostics.':'Liitutaulu ei käynnistynyt. Yritä uudelleen tai näytä käynnistystiedot.'):(en?'Opening the editor…':'Avataan liitutaulua…');retry.hidden=copy.hidden=!overdue;};timer=setInterval(tick,250);tick();\n }\n document.addEventListener('DOMContentLoaded',init,{once:true});\n window.AstralMenuBoot01=Object.freeze({report});\n})();</script><script id=\"astral-preset-scope\">"],["if(document.readyState===\"complete\")start();else window.addEventListener(\"load\",start,{once:true});","if(document.readyState===\"loading\")document.addEventListener(\"DOMContentLoaded\",start,{once:true});else start();"]]);
new vm.Script(fs.readFileSync(dir+'ui01c.js','utf8'));
console.log('MENU-BOOT01 startup wiring syntax PASS');

// MENU-ROW03: one actual scrollable row; direct configuration, existing projection action last.
patch('ui01c.js',[
  [
    "let state={panel:null,group:null},stageInertBefore=null,activeHeader=null,configuringHeader=false;",
    "let state={panel:null,group:null},stageInertBefore=null,activeHeader=null,configuringHeader=false,rootOrderMode=false,rootOrderButton=null;"
  ],
  [
    "for(const b of bar.children){const disabled=blocked||!supported[b.dataset.root]?.some(id=>!!adapter(id));",
    "if(rootOrderButton)rootOrderButton.disabled=blocked||modal||editing||busy||explicit||presenting||!!nativeLibrary||!!toolPanel;\n  for(const b of bar.querySelectorAll('button[data-root]')){const disabled=blocked||!supported[b.dataset.root]?.some(id=>!!adapter(id));"
  ],
  [
    "for(const b of bar.children)b.setAttribute('aria-expanded',String(state.panel===b.dataset.root&&(!unifiedDismiss()||!activeHeader)));",
    "if(rootOrderButton)rootOrderButton.setAttribute('aria-expanded',String(!!state.panel&&rootOrderMode));\n  for(const b of bar.querySelectorAll('button[data-root]'))b.setAttribute('aria-expanded',String(state.panel===b.dataset.root&&(!unifiedDismiss()||!activeHeader&&!rootOrderMode)));"
  ],
  [
    "if(!state.panel){if(panel.open)panel.close();blockStage(false);return;}",
    "if(!state.panel){rootOrderMode=false;if(panel.open)panel.close();blockStage(false);return;}"
  ],
  [
    "  list.replaceChildren();\n  if(activeHeader&&configuringHeader){",
    "  list.replaceChildren();\n  if(rootOrderMode){heading.textContent=tr('Järjestä ohjauspaneeli','Reorder control panel');renderRootOrder();info.textContent='';if(!panel.open)panel.show();blockStage(true);return;}\n  if(activeHeader&&configuringHeader){"
  ],
  [
    "  if(!activeHeader&&unifiedDismiss())renderRootOrder();\n",
    ""
  ],
  [
    "state.panel===event.root&&(activeHeader||null)!==(event.headerSlot||null);",
    "state.panel===event.root&&((activeHeader||null)!==(event.headerSlot||null)||rootOrderMode!==!!event.configureRoot);"
  ],
  [
    "state=next.state;activeHeader=state.panel&&event.headerSlot?event.headerSlot:null;",
    "state=next.state;rootOrderMode=!!(state.panel&&event.configureRoot);activeHeader=state.panel&&event.headerSlot?event.headerSlot:null;"
  ],
  [
    "for(const id of rootOrder){const b=nodes.get(id);if(b)bar.append(b);}",
    "for(const id of rootOrder){const b=nodes.get(id);if(b)bar.insertBefore(b,quickToggle);}"
  ],
  [
    "  details.append(summary);",
    "  details.open=true;details.append(summary);"
  ],
  [
    "   buttons.forEach(b=>b.style.fontSize='12px');\n   const mins=widths();bar.style.gridTemplateColumns=mins.map(n=>'minmax('+n+'px,1fr)').join(' ');",
    "   buttons.forEach(b=>b.style.fontSize='12px');bar.style.removeProperty('grid-template-columns');"
  ],
  [
    "  applyRootOrder();bar.setAttribute('aria-description',tr('Vieritä sivusuunnassa. Järjestä valikon kautta.','Swipe sideways. Reorder from any menu.'));",
    "  rootOrderButton=button('menu-core02-root-order-open',tr('Järjestä','Reorder'),()=>navigate({type:'toggle',root:'project',configureRoot:true}));\n  rootOrderButton.setAttribute('aria-label',tr('Järjestä ohjauspaneeli','Reorder control panel'));rootOrderButton.setAttribute('aria-controls',panel.id);rootOrderButton.setAttribute('aria-expanded','false');\n  bar.prepend(rootOrderButton);bar.append(quickToggle,quick,done,projectionQuick);applyRootOrder();\n  bar.setAttribute('aria-description',tr('Vieritä sivusuunnassa. Järjestä-painikkeella voit muuttaa järjestystä.','Swipe sideways. Use Reorder to change the order.'));"
  ],
  [
    " const rootLayoutObserver=new ResizeObserver(fitRootLabels);",
    " if(unifiedDismiss()){const oneRowStyle=el('style','menu-core02-single-row-css');oneRowStyle.textContent=\"body.menu-core01-pilot.menu-core02-unified:not(.astral-d16d-present) #stage{height:calc(100dvh - 56px)!important}body.menu-core02-unified #menu-core01-status{display:none!important}body.menu-core02-unified #menu-core01-bar{display:flex;flex-flow:row nowrap;align-items:center;height:56px;gap:3px;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin}body.menu-core02-unified #menu-core01-bar button{flex:0 0 auto;min-width:44px;min-height:44px;height:44px;padding-inline:9px;white-space:nowrap}body.menu-core02-unified #menu-core01-bar .menu-core01-root-label{width:auto;flex:0 0 auto}body.menu-core02-unified #menu-core01-bar #menu-core02-quick:not([hidden]){display:flex;flex-flow:row nowrap;width:max-content;height:44px;padding:0;gap:3px;background:none}body.menu-core02-unified #menu-core01-bar #menu-core02-quick[hidden]{display:none!important}body.menu-core02-unified #menu-core01-panel{bottom:56px;max-height:calc(100dvh - 76px)}\";document.head.append(oneRowStyle);}\n const rootLayoutObserver=new ResizeObserver(fitRootLabels);"
  ]
]);
new vm.Script(fs.readFileSync(dir+'ui01c.js','utf8'));
console.log('MENU-ROW03 single row syntax PASS');

// PUBLIC-SCENE-ROUTES01: direct public entry uses the existing native preset launch; only empty isolated scenes.
patch('d17s-circus.js',[
  [
    "window.addEventListener('resize',queue);queue();bootDice();\n}\nfunction mount(){",
    "function bootPublicScene(){\n  if(!['house','ufo'].includes(current)||scope!==current||window.AstralMenuCorePilot!==true||window.AstralPreviewStorageUI03b?.isolated!==true||query.get('menuSkin')!=='1'||query.getAll('sceneLaunch').length!==1||query.get('sceneLaunch')!=='1')return;\n  const deadline=performance.now()+20000;\n  function consume(){const u=new URL(location.href);u.searchParams.delete('sceneLaunch');history.replaceState(history.state,'',u.pathname+u.search+u.hash);}\n  function ready(){\n   const b=window.AstralBoard3D?.getStatus?.(),a=window.AstralAnimator?.scene?.();\n   const launch=current==='house'?window.AstralWizardStarterD16K?.complete:window.AstralUfoD17A?.completeShow;\n   if(b?.active&&b.loaded&&a&&launch&&window.AstralMenuCore01?.status?.().uiOwner==='canvas'&&window.AstralMenuCore02Skin?.status?.().active&&window.AstralPresetWorkspace?.status?.()?.preset===current){\n    consume();\n    if(b.strokes||a.entries?.length||b.saveError)return;\n    render();if(!dialog.open)dialog.showModal();action.click();return;\n   }\n   if(performance.now()<deadline){setTimeout(ready,100);return;}\n   consume();render();status.textContent=tr('Kohtaus ei käynnistynyt. Valitse Käynnistä.','Scene did not start. Choose Start.');if(!dialog.open)dialog.showModal();\n  }\n  ready();\n }\n window.addEventListener('resize',queue);queue();bootDice();bootPublicScene();\n}\nfunction mount(){"
  ],
  [
    "u.searchParams.delete('presetReturn');u.searchParams.delete('diceLaunch');return u.pathname+u.search+u.hash;",
    "u.searchParams.delete('presetReturn');u.searchParams.delete('diceLaunch');u.searchParams.delete('sceneLaunch');return u.pathname+u.search+u.hash;"
  ]
]);
console.log('PUBLIC-SCENE-ROUTES01 syntax PASS');

// UI-WORKSPACE01: first integrated workspace checkpoint; native engines retained.
patch('ui01c.js',[
  [
    "'camera.find':[\"Avaa kohteen etsimisen ja seuraamisen valinnat.\",\"Open subject finding and following controls.\"],",
    "'camera.find':[\"Valitse nykyisen kohtauksen hahmo; kohdista, seuraa tai katso sen silmistä.\",\"Choose a character in the current scene; focus, follow or view through its eyes.\"],\n  'camera.pivot':[\"Näyttää tai piilottaa ryhmän XYZ-kiertokeskuksen muuttamatta geometriaa.\",\"Show or hide the group XYZ pivot without changing geometry.\"],\n  'models.character':[\"Avaa nykyiseen kohtaukseen lisäävien hahmojen kirjaston.\",\"Open the character library for adding to the current scene.\"],"
  ],
  [
    "left:['edit.draw','edit.erase','edit.undo','edit.redo','camera.free'],title:['project.library','project.save','project.import','project.recover','project.clear','presets.library','camera.fullscreen'],right:['presets.library','camera.views','animate.workspace']",
    "left:['edit.draw','edit.erase','edit.select','edit.group','edit.magnet','edit.undo','edit.redo','camera.free'],title:['project.library','project.save','project.import','project.recover','project.clear','presets.library','camera.fullscreen'],right:['presets.library','camera.views','models.character','camera.find','animate.workspace','animate.route','edit.joints','animate.tracks']"
  ],
  [
    "'camera.reset','camera.gyro','camera.eyes','camera.fullscreen'],edit:",
    "'camera.reset','camera.gyro','camera.eyes','camera.pivot','camera.fullscreen'],edit:"
  ],
  [
    "models:['models.library','models.rooms','models.outfits','models.import3mf']",
    "models:['models.library','models.character','models.rooms','models.outfits','models.import3mf']"
  ],
  [
    "const handoffs=new Set(['presets.library','models.library'",
    "const handoffs=new Set(['presets.library','models.character','models.library'"
  ],
  [
    "const cmd=P.menuCommand(id);if(!cmd)return null;\n  const e2=",
    "const cmd=P.menuCommand(id);if(!cmd)return null;\n  if(id==='camera.pivot')return window.AstralPivotVisibility01?()=>{window.AstralPivotVisibility01.toggle();return true}:null;\n  if(id==='models.character')return window.AstralAnimator?.openCharacterLibrary?()=>window.AstralAnimator.openCharacterLibrary():null;\n  const e2="
  ],
  [
    "const description=id=>{const d=descriptions[id];return P.menuCommand(id)&&d?tr(d[0],d[1]):'';};",
    "const description=id=>{const d=descriptions[id];return P.menuCommand(id)&&d?tr(d[0],d[1]):'';};\n function toolLocation(id){const cmd=P.menuCommand(id),root=[...P.menuRoots,P.projectRoot].find(r=>r.id===cmd?.root);return [root?label(root):'',id==='camera.pivot'?tr('3D · ryhmän muokkaus','3D · group editing'):id==='camera.find'||id==='camera.eyes'?tr('Hahmoja sisältävä kohtaus','Scene with characters'):id.startsWith('animate.')?tr('Animaatiotyötila','Animation workspace'):tr('Liitutaulu','Chalkboard')].filter(Boolean).join(' · ');}\n function describeButton(b,id){let press=null,long=false;const show=()=>{info.textContent=(headerName(activeHeader,id)||label(P.menuCommand(id)))+' · '+toolLocation(id)+' — '+description(id);info.dataset.toolHelp=id;info.scrollIntoView({block:'nearest'});};\n b.setAttribute('aria-description',[description(id),toolLocation(id),tr('Pitkä painallus: ohje','Long press: help')].join(' · '));\n b.addEventListener('pointerdown',e=>{long=false;press={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()};});\n b.addEventListener('pointermove',e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>12)press=null;});\n b.addEventListener('pointerup',e=>{long=!!(press&&press.id===e.pointerId&&performance.now()-press.t>=550);press=null;if(long)show();});\n b.addEventListener('pointercancel',()=>{press=null;long=false;});\n b.addEventListener('contextmenu',e=>{e.preventDefault();if(e.pointerType==='mouse'&&e.button===2)show();});\n b.addEventListener('click',e=>{if(long&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();long=false;}},true);\n b.addEventListener('keydown',e=>{if(e.key==='F1'||(e.shiftKey&&e.key==='F10')){e.preventDefault();show();}});\n }"
  ],
  [
    "const b=button(null,activeHeader?(headerName(activeHeader,id)||label(cmd)):label(cmd),()=>execute(id));b.dataset.command=id;b.disabled=!adapter(id);",
    "const b=button(null,activeHeader?(headerName(activeHeader,id)||label(cmd)):label(cmd),()=>execute(id));b.dataset.command=id;b.disabled=!adapter(id);describeButton(b,id);if(id==='camera.pivot')b.setAttribute('aria-pressed',String(window.AstralPivotVisibility01?.visible()));"
  ],
  [
    "detail.append(el('p',null,description(id)));",
    "detail.append(el('p',null,toolLocation(id)+' — '+description(id)));"
  ],
  [
    "preview.textContent=[description(add.value),commandBlockReason(add.value)].filter(Boolean).join(' ');",
    "preview.textContent=[toolLocation(add.value),description(add.value),commandBlockReason(add.value)].filter(Boolean).join(' · ');"
  ],
  [
    "JSON.parse(localStorage.getItem('astral.menuCore02.header.v1')||'{}')",
    "JSON.parse(window.AstralHeaderPrefs01?.read()||localStorage.getItem('astral.menuCore02.header.v1')||'{}')"
  ],
  [
    "localStorage.setItem('astral.menuCore02.header.v1',JSON.stringify(next));headerPrefs=next;",
    "if(window.AstralHeaderPrefs01)window.AstralHeaderPrefs01.write(JSON.stringify(next));else localStorage.setItem('astral.menuCore02.header.v1',JSON.stringify(next));headerPrefs=next;"
  ]
]);
patch('02cz-3d.js',[
  [
    " function n35PivotRender(){",
    " let pivotVisible=!window.AstralMenuCorePilot;\n if(window.AstralMenuCorePilot)try{pivotVisible=window.AstralPivotPrefs01?.read()==='1';}catch{}\n window.AstralPivotVisibility01=Object.freeze({visible:()=>pivotVisible,toggle:()=>{pivotVisible=!pivotVisible;try{window.AstralPivotPrefs01?.write(pivotVisible?'1':'0');}catch{}n35PivotRender();return pivotVisible;}});\n function n35PivotRender(){\n  if(!pivotVisible){n35Marker.style.display='none';return;}"
  ],
  [
    "d14fPanel.style.cssText='position:absolute;",
    "if(window.AstralMenuCorePilot)d14fPanel.hidden=true;\nd14fPanel.style.cssText='position:absolute;"
  ],
  [
    "d14fTitle.textContent=en?'Find and follow':'Etsi ja seuraa'",
    "d14fTitle.textContent=window.AstralMenuCorePilot?(en?'Select character':'Valitse hahmo'):(en?'Find and follow':'Etsi ja seuraa')"
  ],
  [
    "d14fHint.textContent=en?'Find the rabbit hole, or choose eyes of a moving character.':'Etsi jänön kolo tai seuraa liikkuvan hahmon silmiä.';",
    "d14fHint.textContent=window.AstralMenuCorePilot?(en?'Choose or add a character.':'Valitse tai lisää hahmo.'):(en?'Find the rabbit hole, or choose eyes of a moving character.':'Etsi jänön kolo tai seuraa liikkuvan hahmon silmiä.');"
  ],
  [
    "function d14fChoices(){",
    "if(window.AstralMenuCorePilot){d14fFirst.hidden=true;d14fFirst.style.display='none';const add=d14fAction(d14fDrawer,en?'Add character':'Lisää hahmo',()=>{if(d14fDrawer.hidden)return;d14fButton.click();window.AstralAnimator?.openCharacterLibrary?.();});add.id='astral-viewer-add-character';}\nfunction d14fChoices(){"
  ]
]);
patch('animator-d05a.js',[
  [
    "version:'D16V',importOpening09,",
    "openCharacterLibrary:()=>{if(playing||placementSession)return false;if(!enabled)begin();if(!enabled)return false;pane('models');return panelMode==='models';},version:'D16V',importOpening09,"
  ]
]);
patch('index.html',[["<script id=\"menu-core02-root-preferences\">","<script id=\"menu-core02-workspace-preferences\">(()=>{if(!window.AstralMenuCorePilot||new URLSearchParams(location.search).get(\"menuSkin\")!==\"1\")return;try{const store=window.localStorage;for(const [name,key] of [[\"AstralHeaderPrefs01\",\"astral.menuCore02.header.v1\"],[\"AstralPivotPrefs01\",\"astral.menuCore02.pivot.v1\"]])window[name]=Object.freeze({read:()=>store.getItem(key),write:v=>{if(typeof v!==\"string\"||v.length>16384)throw Error(\"invalid preference\");store.setItem(key,v);}});}catch{}})();</script><script id=\"menu-core02-root-preferences\">"]]);
for(const name of ['ui01c.js','02cz-3d.js','animator-d05a.js'])new vm.Script(fs.readFileSync(dir+name,'utf8'));
console.log('UI-WORKSPACE01 syntax PASS');

// UI-WORKSPACE02: discoverable gesture hints, origin preferences and catalog search.
patch('ui01c.js',[
  [
    "if(activeHeader&&configuringHeader){\n   const ids=headerCommands(activeHeader);",
    "if(activeHeader&&configuringHeader){\n   const ids=headerCommands(activeHeader);\n   const help=el('p','menu-core02-gesture-help',tr('Lyhyt painallus käyttää työkalua. Pitkä painallus näyttää kuvauksen. A-, B-, Rakenne- tai otsikkopainikkeen pitkä painallus avaa palkin muokkauksen.','Tap a tool to use it. Long press shows its description. Long press A, B, Structure or the title to edit that toolbar.'));help.className='menu-core02-command-preview';list.append(help);\n   const hintLabel=el('label','menu-core02-hints-label'),hintToggle=el('input','menu-core02-hints-toggle');hintToggle.type='checkbox';hintToggle.checked=window.AstralHintsPrefs01?.read()!=='0';hintToggle.onchange=()=>{try{window.AstralHintsPrefs01?.write(hintToggle.checked?'1':'0');}catch{message(tr('Asetusta ei voitu tallentaa.','Could not save setting.'));}};hintLabel.append(hintToggle,document.createTextNode(tr(' Näytä yleiset käyttövihjeet',' Show general usage hints')));list.append(hintLabel);"
  ],
  [
    "const add=el('select','menu-core02-command-add');for(const id of Object.values(supported).flat().filter(id=>!ids.includes(id))){const cmd=P.menuCommand(id);if(!cmd)continue;const o=el('option',null,label(cmd));o.value=id;add.append(o);}",
    "const search=el('input','menu-core02-command-search');search.type='search';search.placeholder=tr('Etsi työkalua…','Find a tool…');search.setAttribute('aria-label',search.placeholder);list.append(search);\n   const add=el('select','menu-core02-command-add');const catalog=Object.values(supported).flat().filter(id=>!ids.includes(id));function filterTools(){const q=search.value.trim().toLocaleLowerCase();add.replaceChildren();for(const id of catalog){const cmd=P.menuCommand(id);if(!cmd||![label(cmd),description(id),toolLocation(id)].join(' ').toLocaleLowerCase().includes(q))continue;const o=el('option',null,label(cmd));o.value=id;add.append(o);}}filterTools();"
  ],
  [
    "add.onchange=showDescription;showDescription();list.append(preview);",
    "add.onchange=showDescription;search.oninput=()=>{filterTools();append.disabled=!add.options.length;showDescription();};showDescription();list.append(preview);"
  ],
  [
    "if(activeHeader&&!configuringHeader)list.append(button('menu-core02-config'",
    "if(activeHeader&&!configuringHeader&&window.AstralHintsPrefs01?.read()!=='0'){const hint=el('p','menu-core02-gesture-hint',tr('Paina työkalua pitkään nähdäksesi sen kuvauksen.','Long press a tool to see its description.'));hint.className='menu-core02-command-preview';list.append(hint);}\n  if(activeHeader&&!configuringHeader)list.append(button('menu-core02-config'"
  ],
  [
    "if(id==='camera.pivot')b.setAttribute('aria-pressed',String(window.AstralPivotVisibility01?.visible()));",
    "if(id==='camera.pivot')b.setAttribute('aria-pressed',String(window.AstralPivotVisibility01?.visible()));if(['edit.draw','edit.erase','edit.free','edit.line'].includes(id)){const board=window.AstralBoard3D?.getStatus?.(),armed=nativeInput()?.drawArmed;b.setAttribute('aria-pressed',String(!!armed&&(id==='edit.draw'?board?.shapeTool!=='erase':board?.shapeTool===id.split('.')[1])));}"
  ]
]);
patch('index.html',[["[\"AstralPivotPrefs01\",\"astral.menuCore02.pivot.v1\"]","[\"AstralPivotPrefs01\",\"astral.menuCore02.pivot.v1\"],[\"AstralHintsPrefs01\",\"astral.menuCore02.hints.v1\"]"]]);
new vm.Script(fs.readFileSync(dir+'ui01c.js','utf8'));
console.log('UI-WORKSPACE02 syntax PASS');

// UI-WORKSPACE02b: canonical search terms supplement inflected Finnish help.
patch('ui01c.js',[["[label(cmd),description(id),toolLocation(id)].join(' ').toLocaleLowerCase().includes(q)","[label(cmd),description(id),toolLocation(id),id==='camera.pivot'?tr('kiertokeskus keskipiste keskus','pivot center centre rotation center'):id==='camera.find'?tr('hahmon valinta hahmohaku','character selection actor finder'):''].join(' ').toLocaleLowerCase().includes(q)"]]);
new vm.Script(fs.readFileSync(dir+'ui01c.js','utf8'));
console.log('UI-WORKSPACE02b search aliases syntax PASS');

// UI-WORKSPACE03a: portable, validated user preferences only; never project content.
patch('ui01c.js',[["function commandBlockReason(id){","const validateProfile="+validateWorkspaceProfile.toString()+";\n function profileSnapshot(){\n  const toolbars={names:{}};\n  for(const slot of ['left','title','right','structure']){toolbars[slot]=headerCommands(slot);toolbars.names[slot]=Object.fromEntries(toolbars[slot].map(id=>[id,headerName(slot,id)]).filter(([,n])=>n));}\n  return {schema:'astral.workspace.preferences',version:1,toolbars,rootOrder:rootOrder.slice(),hints:window.AstralHintsPrefs01?.read()!=='0',pivot:!!window.AstralPivotVisibility01?.visible(),camera:window.AstralFreeCam01.settings()};\n }\n function checkProfile(raw){return validateProfile(raw,Object.values(supported).flat(),rootDefaults);}\n function applyProfile(raw){\n  if(!window.AstralWorkspacePrefs01||transaction()||nativeScene()?.playing||nativeInput()?.drawArmed||context().modalOpen)return false;\n  const data=checkProfile(raw);\n  window.AstralWorkspacePrefs01.replace({header:JSON.stringify(data.toolbars),roots:JSON.stringify(data.rootOrder),hints:data.hints?'1':'0',pivot:data.pivot?'1':'0',camera:JSON.stringify(data.camera)});\n  headerPrefs=data.toolbars;rootOrder=data.rootOrder;applyRootOrder();fitRootLabels();\n  window.AstralPivotVisibility01?.set(data.pivot);window.AstralFreeCam01.setSettings(data.camera);\n  render();refreshState();message(tr('Työympäristöasetukset tuotu. Projekti säilyi.','Workspace preferences imported. Project retained.'));return true;\n }\n function renderProfile(){\n  if(!window.AstralWorkspacePrefs01||!window.AstralFreeCam01)return;\n  const area=el('details','menu-core02-profile'),sum=el('summary',null,tr('Työympäristöasetusten siirto','Transfer workspace preferences'));area.append(sum);\n  area.append(el('p',null,tr('Tiedosto sisältää vain työkalupalkit, ohjauspaneelin järjestyksen, käyttövihjeet, keskuspisteen ja kameran asetukset. Ei projekteja.','The file contains only toolbars, control panel order, hints, pivot visibility and camera preferences. No projects.')));\n  const output=el('p','menu-core02-profile-status');output.setAttribute('role','status');\n  const input=el('input','menu-core02-profile-file');input.type='file';input.accept='.json,application/json';input.hidden=true;\n  const download=button('menu-core02-profile-export',tr('Vie asetukset','Export preferences'),()=>{try{const data=checkProfile(profileSnapshot()),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=el('a');a.href=url;a.download='astral-tyoymparisto.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{output.textContent=tr('Vienti ei onnistunut.','Export failed.');}});\n  let pending=null;\n  const confirm=button('menu-core02-profile-confirm',tr('Korvaa omat asetukset','Replace my preferences'),()=>{if(!pending)return;try{if(!applyProfile(pending))output.textContent=tr('Viimeistele aktiivinen toiminto ensin.','Finish the active operation first.');}catch{output.textContent=tr('Asetuksia ei voitu tallentaa.','Could not save preferences.');}});confirm.hidden=true;\n  input.onchange=async()=>{pending=null;confirm.hidden=true;try{const file=input.files[0];if(!file)return;if(file.size>32768)throw Error('size');pending=checkProfile(JSON.parse(await file.text()));confirm.hidden=false;output.textContent=tr('Asetustiedosto tarkistettu. Vahvistus korvaa nykyiset käyttöliittymäasetukset, ei projektia.','Preferences checked. Confirm to replace current interface settings, not the project.');}catch{output.textContent=tr('Tiedosto ei ole kelvollinen Astralin asetustiedosto.','Not a valid Astral preferences file.');}finally{input.value='';}};\n  area.append(download,button('menu-core02-profile-import',tr('Tuo asetukset','Import preferences'),()=>input.click()),input,output,confirm);list.append(area);\n }\n function commandBlockReason(id){"],["list.append(button('menu-core02-defaults',","renderProfile();list.append(button('menu-core02-defaults',"],["{openHeader,commandDescription:description,","{openHeader,commandDescription:description,workspaceProfile:profileSnapshot,validateWorkspaceProfile:checkProfile,"]]);
patch('index.html',[["<script id=\"menu-core02-workspace-preferences\">","<script id=\"menu-core02-portable-preferences\">(()=>{'use strict';if(!window.AstralMenuCorePilot||new URLSearchParams(location.search).get('menuSkin')!=='1')return;try{const store=window.localStorage,keys={header:'astral.menuCore02.header.v1',roots:'astral.preview.menuCore02.rootOrder.v1',hints:'astral.menuCore02.hints.v1',pivot:'astral.menuCore02.pivot.v1',camera:'astral.freeCamera.settings.v1'};window.AstralCameraPrefs01=Object.freeze({read:()=>store.getItem(keys.camera),write:v=>store.setItem(keys.camera,v)});window.AstralWorkspacePrefs01=Object.freeze({replace:values=>{const names=Object.keys(keys);if(!values||Object.keys(values).length!==names.length||!names.every(k=>typeof values[k]==='string'&&values[k].length<=16384))throw Error('invalid preference transaction');const before=names.map(k=>[keys[k],store.getItem(keys[k])]);try{for(const k of names)store.setItem(keys[k],values[k]);}catch(e){for(const [k,v] of before){if(v===null)store.removeItem(k);else store.setItem(k,v);}throw e;}}});}catch{}})();</script><script id=\"menu-core02-workspace-preferences\">"]]);
patch('02cz-3d.js',[["visible:()=>pivotVisible,toggle:()=>{","visible:()=>pivotVisible,set:v=>{pivotVisible=v===true;n35PivotRender();return pivotVisible;},toggle:()=>{"]]);
new vm.Script(fs.readFileSync(dir+'ui01c.js','utf8'));new vm.Script(fs.readFileSync(dir+'02cz-3d.js','utf8'));
console.log('UI-WORKSPACE03a portable preferences syntax PASS');

// UI-WORKSPACE03b: reuse the existing placement state, transform, preview triangles and commit.
patch('02cz-3d.js',[
  [
    "function place01Active(){return !!place01&&place01Enabled()&&active;}",
    "function place01Active(){return !!place01&&active&&(place01.general?place01GeneralAllowed():place01Enabled());}\nfunction place01CharacterCatalog(){\n const api=window.AstralAttachmentD08a,city=window.AstralCity,assistant=window.AstralAssistantD16L;\n return [\n  {id:'rabbit',fi:'Pupu',en:'Rabbit',scale:1,ready:typeof city?.rabbit==='function'},\n  {id:'assistant',fi:'Taikurin apulainen',en:'Magician assistant',scale:1,ready:typeof assistant?.makeParts==='function'},\n  {id:'magician',fi:'Taikuri',en:'Magician',scale:1,ready:!!api?.magician&&!!window.AstralRider01f3},\n  {id:'dragon',fi:'Lohikäärme',en:'Dragon',scale:.45,ready:typeof window.AstralDragonParts==='function'}\n ];\n}\nfunction place01GeneralAllowed(){\n return active&&stage.dataset.view==='3d'&&window.AstralMenuCorePilot===true&&window.AstralMenuCore02Skin?.status?.().active===true&&window.AstralPreviewStorageUI03b?.isolated===true&&!sh01Test()&&!window.AstralBasementD15A?.active?.()&&!window.AstralMagicHouseD15B?.active?.();\n}\nfunction place01StartCharacter(kind){\n if(place01||!place01GeneralAllowed()||window.AstralAnimator?.scene?.().playing||actorUiToolOwnsPointer()||window.AstralMenuCore01?.status?.().transaction)return false;\n const entry=place01CharacterCatalog().find(x=>x.id===kind&&x.ready);\n if(!entry||!window.AstralPlace01Views||!window.AstralPlace01Transform)return false;\n const name=en?entry.en:entry.fi;\n let parts;\n try{\n  if(kind==='rabbit'||kind==='assistant'){\n   const raw=kind==='rabbit'?window.AstralCity.rabbit(en):window.AstralAssistantD16L.makeParts(false);\n   parts=window.AstralCity.geometry(raw,name);\n   for(const p of parts)if(p.shape==='sphere')p.skin=window.AstralSkin.fit(p,'solid');\n  }else parts=place01Factory(kind);\n }catch{return false;}\n if(!parts?.length||strokes.length+parts.length>2048)return false;\n const x=Math.max(-4,Math.min(4,cameraFocus[0])),z=Math.max(-4,Math.min(4,cameraFocus[2])),mode=window.AstralTerrainD14B?.status?.().visible?'ground':'absolute';\n const result=place01Resolve(x,z,mode,0);if(!result)return false;\n place01={general:true,characterName:name,x,z,mode,offset:0,result,kind,angles:[0,0,0],scale:entry.scale,error:'',parts,aim:false,magnet:false,snapKind:'',views:window.AstralPlace01Views.create(place01PreferredView),cameraMode:false};\n place01PreviewUpdate();return true;\n}\nfunction place01CharacterPreview(){\n if(!place01?.general)return null;\n const out=place01Plan();if(!out)return null;\n return {kind:place01.kind,name:place01.characterName,parts:out.parts.length,support:out.plan.support.slice(),bounds:out.plan.points.reduce((box,ps)=>{for(const q of ps)for(let k=0;k<3;k++){box.min[k]=Math.min(box.min[k],q[k]);box.max[k]=Math.max(box.max[k],q[k]);}return box;},{min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]})};\n}"
  ],
  [
    "function place01Model(kind){\n if(!place01Active()",
    "function place01Model(kind){\n if(place01?.general)return false;\n if(!place01Active()"
  ],
  [
    "const actorId=\"place-actor-\"+crypto.randomUUID(),actorName=({",
    "const actorId=\"place-actor-\"+crypto.randomUUID(),actorName=place01.general?place01.characterName:({"
  ],
  [
    "placeActorId:actorId,placeActorName:actorName,plane:planeId,points:plan.points[i].map(q=>q.slice())",
    "placeActorId:actorId,placeActorName:actorName,...(place01.general?{actorName,placeCharacterKind:place01.kind}:{}),plane:planeId,points:plan.points[i].map(q=>q.slice())"
  ],
  [
    "window.AstralPlace01Native=Object.freeze({mountTargets:",
    "window.AstralPlace01Native=Object.freeze({characterCatalog:place01CharacterCatalog,startCharacter:place01StartCharacter,characterPreview:place01CharacterPreview,pick:place01Pick,mountTargets:"
  ],
  [
    "place:window.AstralAnimator?.scene?.().mode==='place',",
    "place:window.AstralAnimator?.scene?.().mode==='place'||!!place01?.general,"
  ],
  [
    "placement:window.AstralAnimator?.scene?.().mode==='place'})",
    "placement:window.AstralAnimator?.scene?.().mode==='place'||!!place01?.general})"
  ]
]);
new vm.Script(fs.readFileSync(dir+'02cz-3d.js','utf8'));
console.log('UI-WORKSPACE03b shared character placement syntax PASS');

// UI-WORKSPACE03c: common actor picker, native camera touch integration, single placement row.
patch('02cz-3d.js',[
  [
    "function place01Pick(px,py){if(!place01Active())return false;",
    "function place01Pick(px,py){if(!place01Active())return false;if(place01.general&&place01.mode==='absolute'){const ray=freeCam.ray(px,py),den=ray.dir[1],t=Math.abs(den)>1e-8?(place01.offset-ray.eye[1])/den:NaN;const q=Number.isFinite(t)&&t>0?ray.eye.map((v,i)=>v+t*ray.dir[i]):null;if(!q||Math.abs(q[0])>5||Math.abs(q[2])>5){place01.result=null;place01PreviewUpdate();return false;}return place01Set(q[0],q[2],place01.mode,place01.offset);}"
  ],
  [
    "function d14cTerrainRay(px,py){",
    "function d14cTerrainRay(px,py){\n if(place01?.general&&freeCam.scope()){const r=freeCam.ray(px,py);return {origin:r.eye,direction:r.dir};}"
  ],
  [
    "return entries.filter(e=>e?.id&&bridge?.resolve?.(e.id)",
    "const visible=entries.filter(e=>e?.id&&bridge?.resolve?.(e.id)"
  ],
  [
    "&&bridge.resolve(e.id)?.name!=='Taikurin ovi');\n}",
    "&&bridge.resolve(e.id)?.name!=='Taikurin ovi');\n if(!window.AstralMenuCorePilot)return visible;\n const ids=new Set(entries.map(e=>e.id));for(const e of bridge?.entities?.()||[]){if(ids.has(e.id))continue;const ps=e.indices.map(i=>strokes[i]);const first=ps[0],name=String(e.name||'');if(!first||!first.placeCharacterKind&&!e.dragon&&!/^(pupu|jänö|rabbit|taikuri|magician|apulainen|assistant|kissa|cat|sätkyukko|puppet|hai|shark|kyyhky|pigeon|katsoja|spectator)(?:\\s|$)/i.test(name))continue;if(!first.placeCharacterKind&&!e.dragon&&(!e.id.startsWith('group:')||e.count<2||/hattu|hat|ovi|door|talo|house/i.test(name)&&!/apulainen|assistant/i.test(name)))continue;visible.push({id:e.id,name,assetTag:first.placeCharacterKind||'',staticActor:true});}return visible;\n}"
  ],
  [
    "const target=entries.find(e=>e?.id===d14Target);\n if(!target)return false;\n const parts=getParts(target.id);",
    "const target=entries.find(e=>e?.id===d14Target)||d14Entries().find(e=>e.id===d14Target&&e.staticActor);\n if(!target)return false;\n const parts=target.staticActor?window.AstralAnimationBridge?.resolve(target.id)?.indices.map(i=>strokes[i]):getParts(target.id);"
  ],
  [
    "if(sc?.enabled&&!sc.playing)window.AstralAnimator?.previewAt?.(sc.time);\n d14fHint.textContent=",
    "if(d14Entries().some(e=>e.id===id&&e.staticActor))d14CameraOnFrame([],()=>[],Number(sc?.time)||0);else if(sc?.enabled&&!sc.playing)window.AstralAnimator?.previewAt?.(sc.time);\n d14fHint.textContent="
  ],
  [
    "const add=d14fAction(d14fDrawer,en?'Add character':'Lisää hahmo',()=>{if(d14fDrawer.hidden)return;d14fButton.click();window.AstralAnimator?.openCharacterLibrary?.();});add.id='astral-viewer-add-character';",
    "const add=d14fAction(d14fDrawer,en?'Add character':'Lisää hahmo',()=>{if(d14fDrawer.hidden)return;d14fShowCatalog();});add.id='astral-viewer-add-character';"
  ],
  [
    "function d14fChoices(){",
    "let d14fCatalog=null;\nfunction d14fShowCatalog(){\n if(!d14fCatalog){d14fCatalog=document.createElement('section');d14fCatalog.id='astral-character-catalog';d14fDrawer.append(d14fCatalog);}\n d14fCatalog.replaceChildren();d14fCatalog.hidden=false;\n const heading=document.createElement('p');heading.textContent=en?'Choose a character to place':'Valitse sijoitettava hahmo';d14fCatalog.append(heading);\n for(const item of window.AstralPlace01Native?.characterCatalog?.()||[]){\n  const b=d14fAction(d14fCatalog,en?item.en:item.fi,()=>{\n   d14fDrawer.hidden=true;d14fButton.setAttribute('aria-expanded','false');\n   if(window.AstralPlace01Native.startCharacter(item.id)){d14fCatalog.hidden=true;window.AstralMenuCore01?.refreshPlacement?.();}\n   else{d14fDrawer.hidden=false;d14fButton.setAttribute('aria-expanded','true');d14fHint.textContent=en?'Finish editing or stop playback first.':'Viimeistele muokkaus tai pysäytä toisto ensin.';}\n  });b.dataset.characterKind=item.id;b.disabled=!item.ready;\n }\n return true;\n}\nfunction d14fOpenCatalog(){if(!window.AstralMenuCorePilot)return false;d14fDrawer.hidden=false;d14fButton.setAttribute('aria-expanded','true');d14fChoices();return d14fShowCatalog();}\nfunction d14fChoices(){"
  ],
  [
    "const old=d14fSelect.value,available=window.AstralViewModesD14A?.status?.().available||[];",
    "const old=d14fSelect.value,available=window.AstralViewModesD14A?.status?.().available||[];if(d14fCatalog)d14fCatalog.hidden=true;"
  ],
  [
    "const d14fModes=d14fRow();",
    "const d14fModes=d14fRow();\nif(window.AstralMenuCorePilot){const focus=d14fAction(d14fModes,en?'Focus':'Kohdista',()=>{const id=d14fSelect.value;if(!id||!window.AstralAnimationBridge?.selectActor?.(id)||!d14mFocus()){d14fHint.textContent=en?'Choose a character first.':'Valitse ensin hahmo.';return;}d14fDrawer.hidden=true;d14fButton.setAttribute('aria-expanded','false');});focus.id='astral-viewer-focus-character';}"
  ],
  [
    "version:'D14f',focusHole:d14fFocusHole,selectViewer:d14fSelectViewer,",
    "version:'D14f',focusHole:d14fFocusHole,selectViewer:d14fSelectViewer,openCharacterLibrary:d14fOpenCatalog,"
  ],
  [
    "const actorId=\"place-actor-\"+crypto.randomUUID(),actorName=place01.general?",
    "const general=!!place01.general,actorId=\"place-actor-\"+crypto.randomUUID(),actorName=place01.general?"
  ],
  [
    "place01f3bPreferred=actorId;place01FinishView();place01=null;changed();n3Update();sh01Refresh();return true;",
    "place01f3bPreferred=actorId;place01FinishView();place01=null;changed();n3Update();sh01Refresh();if(general){const actor=window.AstralAnimationBridge?.selection?.();if(actor?.id){d14fChoices();d14fSelect.value=actor.id;}}return true;"
  ],
  [
    "function place01CharacterPreview(){",
    "function place01CharacterStatus(){return place01?.general&&place01Active()?place01Status():null;}\nfunction place01CharacterPreview(){"
  ],
  [
    "characterPreview:place01CharacterPreview,pick:",
    "characterPreview:place01CharacterPreview,characterStatus:place01CharacterStatus,pick:"
  ]
]);
patch('ui01c.js',[
  [
    "if(id==='models.character')return window.AstralAnimator?.openCharacterLibrary?()=>window.AstralAnimator.openCharacterLibrary():null;",
    "if(id==='models.character')return window.AstralRabbitViewD14F?.openCharacterLibrary?()=>window.AstralRabbitViewD14F.openCharacterLibrary():null;"
  ],
  [
    "function refreshState(){",
    "let placementRow=null,placementMarker=null,placementKey='',placementControls=null;\n function refreshPlacement(){\n  const api=window.AstralPlace01Native,s=api?.characterStatus?.();\n  if(!s){if(placementRow){placementRow.hidden=true;placementMarker.hidden=true;}bar.classList.remove('menu-core02-placing');placementKey='';return;}\n  if(!placementRow){\n   placementRow=el('section','menu-core02-character-placement');placementRow.setAttribute('aria-label',tr('Hahmon sijoitus','Character placement'));\n   placementMarker=el('span','menu-core02-placement-cross');placementMarker.setAttribute('aria-hidden','true');document.body.append(placementMarker);\n   const cancel=button('menu-core02-place-cancel',tr('Peruuta','Cancel'),()=>{api.cancel();refreshPlacement();refreshState();});\n   const confirm=button('menu-core02-place-confirm',tr('Vahvista','Confirm'),()=>{if(api.commit()){refreshPlacement();refreshState();}else message(tr('Sijoituspiste ei kelpaa.','Invalid placement point.'));});\n   const camera=button('menu-core02-place-camera',tr('Kamera','Camera'),()=>{const v=api.characterStatus();if(v)api.cameraMode(!v.cameraMode);refreshPlacement();});\n   const fields={};for(const [key,name,min,max,step] of [['x','X',-5,5,.05],['z','Z',-5,5,.05],['offset','Y',-2,2,.05],['scale',tr('Koko','Size'),.1,3,.05],['angleX',tr('Kierto X','Rotation X'),-180,180,1],['angle',tr('Kierto Y','Rotation Y'),-180,180,1],['angleZ',tr('Kierto Z','Rotation Z'),-180,180,1]]){\n    const l=el('label',null,name),input=el('input','menu-core02-place-'+key);input.type='number';input.min=min;input.max=max;input.step=step;input.setAttribute('aria-label',name);input.onchange=()=>{const v=api.characterStatus(),n=Number(input.value);if(!v||input.value===''||!Number.isFinite(n))return;const axis=['angleX','angle','angleZ'].indexOf(key);if(key==='scale'||axis>=0){const angles=v.angles.slice();if(axis>=0)angles[axis]=n;api.transform(angles,key==='scale'?n:v.scale);}else api.set(key==='x'?n:v.x,key==='z'?n:v.z,v.mode,key==='offset'?n:v.offset);refreshPlacement();};l.append(input);fields[key]=input;\n   }\n   const output=el('output','menu-core02-place-info');output.setAttribute('aria-live','polite');placementRow.append(cancel,confirm,camera,...Object.values(fields).map(input=>input.parentElement),output);bar.append(placementRow);placementControls={confirm,camera,fields,output};\n   const css=el('style','menu-core02-placement-css');css.textContent='#menu-core01-bar.menu-core02-placing>*:not(#menu-core02-character-placement){display:none!important}#menu-core02-character-placement{display:flex;flex:0 0 auto;align-items:center;gap:4px;height:44px;white-space:nowrap}#menu-core02-character-placement[hidden],#menu-core02-placement-cross[hidden]{display:none!important}#menu-core02-character-placement label{display:flex;align-items:center;gap:3px;font-size:12px}#menu-core02-character-placement input{width:64px;min-height:36px;background:#213b51;color:#fff0d0;border:1px solid #a78e60;border-radius:4px}#menu-core02-place-info{font-size:12px;padding:0 6px}#menu-core02-placement-cross{position:fixed;z-index:2000;pointer-events:none;width:24px;height:24px;border:1px solid #ffdb73;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 4px #000}#menu-core02-placement-cross:before,#menu-core02-placement-cross:after{content:\"\";position:absolute;background:#ffdb73;left:50%;top:50%;transform:translate(-50%,-50%)}#menu-core02-placement-cross:before{width:32px;height:2px}#menu-core02-placement-cross:after{width:2px;height:32px}';document.head.append(css);\n  }\n  const entering=!bar.classList.contains('menu-core02-placing');bar.classList.add('menu-core02-placing');placementRow.hidden=false;if(entering)bar.scrollLeft=0;placementMarker.hidden=!s.screen;if(s.screen){placementMarker.style.left=s.screen.x+'px';placementMarker.style.top=s.screen.y+'px';}\n  const {confirm,camera,fields,output}=placementControls;camera.textContent=s.cameraMode?tr('Sijoita','Place'):tr('Kamera','Camera');camera.setAttribute('aria-pressed',String(s.cameraMode));\n  const values={x:s.x,z:s.z,offset:s.offset,scale:s.scale,angleX:s.angles[0],angle:s.angles[1],angleZ:s.angles[2]};for(const [k,v] of Object.entries(values))if(document.activeElement!==fields[k])fields[k].value=String(Math.round(v*100)/100);\n  const key=JSON.stringify([s.kind,s.result,s.angles,s.scale]);if(key!==placementKey){placementKey=key;const p=api.characterPreview();confirm.disabled=!p;output.textContent=p?tr('Esikatselu · ','Preview · ')+p.name:tr('Ei kelvollista sijoituspistettä','No valid placement point');}\n }\n function refreshState(){\n  refreshPlacement();"
  ],
  [
    "{openHeader,commandDescription:description,workspaceProfile:",
    "{openHeader,refreshPlacement,commandDescription:description,workspaceProfile:"
  ]
]);
for(const name of ['02cz-3d.js','ui01c.js'])new vm.Script(fs.readFileSync(dir+name,'utf8'));
console.log('UI-WORKSPACE03c actor picker and placement controls syntax PASS');

// UI-WORKSPACE03d: reuse native shark model, terrain contact and conservative placed-actor overlap checks.
patch('02cz-3d.js',[
  [
    "{id:'dragon',fi:'Lohikäärme',en:'Dragon',scale:.45,ready:typeof window.AstralDragonParts==='function'}",
    "{id:'dragon',fi:'Lohikäärme',en:'Dragon',scale:.45,ready:typeof window.AstralDragonParts==='function'},\n  {id:'shark',fi:'Hai',en:'Shark',scale:.7,ready:typeof window.AstralSharkSH01?.create==='function'&&typeof window.AstralLinkedGeometryB13C5?.compute==='function'&&typeof window.AstralSkin?.fit==='function'}"
  ],
  [
    "}else parts=place01Factory(kind);\n }catch{return false;}",
    "}else if(kind==='shark')parts=window.AstralSharkSH01.create(en,window.AstralLinkedGeometryB13C5.compute,window.AstralSkin.fit,'shark-'+crypto.randomUUID());else parts=place01Factory(kind);\n }catch{return false;}"
  ],
  [
    "function place01CharacterPreview(){\n if(!place01?.general)return null;\n const out=place01Plan();if(!out)return null;\n return {kind:place01.kind,name:place01.characterName,parts:out.parts.length,support:out.plan.support.slice(),bounds:out.plan.points.reduce((box,ps)=>{for(const q of ps)for(let k=0;k<3;k++){box.min[k]=Math.min(box.min[k],q[k]);box.max[k]=Math.max(box.max[k],q[k]);}return box;},{min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]})};\n}",
    "function place01Bounds(parts){return parts.reduce((box,ps)=>{for(const q of ps)for(let k=0;k<3;k++){box.min[k]=Math.min(box.min[k],q[k]);box.max[k]=Math.max(box.max[k],q[k]);}return box;},{min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]});}\nfunction place01CharacterOverlap(bounds){\n const existing=new Map();for(const p of strokes){if(!p.placeActorId||!p.placeCharacterKind||!Array.isArray(p.points))continue;const list=existing.get(p.placeActorId)||[];list.push(p.points);existing.set(p.placeActorId,list);}\n for(const ps of existing.values()){const box=place01Bounds(ps);if([0,1,2].every(k=>Math.min(box.max[k],bounds.max[k])-Math.max(box.min[k],bounds.min[k])>.001))return true;}return false;\n}\nfunction place01CharacterPreview(){\n if(!place01?.general)return null;\n const out=place01Plan();if(!out)return null;\n const bounds=place01Bounds(out.plan.points),overlap=place01CharacterOverlap(bounds);let clearance=null;\n if(['ground','air'].includes(place01.mode)){clearance=Infinity;for(const ps of out.plan.points)for(const p of ps){const h=window.AstralTerrainD14B.sample(p[0],p[2]);if(!Number.isFinite(h))return null;clearance=Math.min(clearance,p[1]-h);}}\n return {kind:place01.kind,name:place01.characterName,parts:out.parts.length,support:out.plan.support.slice(),bounds,overlap,clearance};\n}"
  ],
  [
    "function place01Commit(){\n if(!place01Active())return false;\n const out=place01Plan();if(!out)return false;const {parts,plan}=out;",
    "function place01Commit(){\n if(!place01Active())return false;\n const out=place01Plan();if(!out)return false;const {parts,plan}=out;if(place01.general&&place01CharacterOverlap(place01Bounds(plan.points)))return false;"
  ],
  [
    "if(!place01Active()||![x,z,offset].every(Number.isFinite))return false;place01.snapKind=\"\";",
    "if(!place01Active()||![x,z,offset].every(Number.isFinite))return false;if(place01.general&&!['ground','air','absolute','object'].includes(mode))return false;place01.snapKind=\"\";"
  ]
]);
patch('ui01c.js',[
  [
    "const fields={};for(const [key,name,min,max,step]",
    "const mode=el('select','menu-core02-place-mode'),modeLabel=el('label',null,tr('Pinta','Surface'));mode.setAttribute('aria-label',tr('Sijoituskorkeus','Placement reference'));for(const [id,fi,en] of [['ground','Maasto','Terrain'],['air','Ilmatila','Air'],['absolute','Vapaa Y','Absolute Y'],['object','Objektin pinta','Object surface']]){const opt=el('option',null,tr(fi,en));opt.value=id;mode.append(opt);}mode.onchange=()=>{const v=api.characterStatus();if(v)api.set(v.x,v.z,mode.value,mode.value==='air'?.2:0);refreshPlacement();};modeLabel.append(mode);\n   const fields={};for(const [key,name,min,max,step]"
  ],
  [
    "placementRow.append(cancel,confirm,camera,...Object.values(fields)",
    "placementRow.append(cancel,confirm,camera,modeLabel,...Object.values(fields)"
  ],
  [
    "placementControls={confirm,camera,fields,output};",
    "placementControls={confirm,camera,mode,fields,output};"
  ],
  [
    "#menu-core02-character-placement input{width:64px;",
    "#menu-core02-character-placement select{max-width:130px;min-height:36px;background:#213b51;color:#fff0d0;border:1px solid #a78e60;border-radius:4px}#menu-core02-character-placement input{width:64px;"
  ],
  [
    "const {confirm,camera,fields,output}=placementControls;",
    "const {confirm,camera,mode,fields,output}=placementControls;if(mode.value!==s.mode)mode.value=s.mode;"
  ],
  [
    "const key=JSON.stringify([s.kind,s.result,s.angles,s.scale]);if(key!==placementKey){placementKey=key;const p=api.characterPreview();confirm.disabled=!p;output.textContent=p?tr('Esikatselu · ','Preview · ')+p.name:tr('Ei kelvollista sijoituspistettä','No valid placement point');}",
    "const key=JSON.stringify([s.kind,s.mode,s.result,s.angles,s.scale]);if(key!==placementKey){placementKey=key;const p=api.characterPreview();confirm.disabled=!p||p.overlap;output.textContent=p?.overlap?tr('Hahmot ovat päällekkäin.','Characters overlap.'):p?tr('Esikatselu · ','Preview · ')+p.name:tr('Ei kelvollista sijoituspistettä','No valid placement point');}"
  ]
]);
for(const name of ['02cz-3d.js','ui01c.js'])new vm.Script(fs.readFileSync(dir+name,'utf8'));
console.log('UI-WORKSPACE03d shark factory, surface and overlap syntax PASS');

import {catParts} from './cat-model.mjs';

// UI-WORKSPACE03h: keep selection limits distinct from the total scene budget.
const rebuiltCat=catParts(false);
assert.equal(rebuiltCat.length,23);
assert.equal(rebuiltCat.reduce((n,p)=>n+p.edges.length,0),561);
assert.ok(rebuiltCat.every(p=>p.points.every(q=>q.length===3&&q.every(Number.isFinite))&&p.edges.every(e=>e.length===2&&e.every(i=>Number.isInteger(i)&&i>=0&&i<p.points.length))));
fs.writeFileSync(dir+'astral-kissa-3d.json',JSON.stringify({format:'ASTRAL_3D_DRAWING',version:1,planes:[{id:1,yaw:-.12,pitch:-.16}],strokes:rebuiltCat}));
patch('02cz-3d.js',[
 ['indices.length>200||!indices.every(i=>valid(strokes[i]))','indices.length>1024||!indices.every(i=>valid(strokes[i]))'],
 ['const partLimit=capacity>12?Math.max(360,capacity*29):360;','const largest=Math.max(0,...ids.map(id=>(actors?.get(id)||resolve(id))?.indices.length||0));\n    const partLimit=Math.max(Math.min(1024,largest),capacity>12?Math.max(360,capacity*29):360);'],
 ["{id:'rabbit',fi:'Pupu',en:'Rabbit',scale:1,ready:typeof city?.rabbit==='function'},", "{id:'cat',fi:'Kissa',en:'Cat',scale:1,ready:true},\n  {id:'rabbit',fi:'Pupu',en:'Rabbit',scale:1,ready:typeof city?.rabbit==='function'},"],
 ["if(kind==='rabbit'||kind==='assistant'){", "if(kind==='cat'){const group='n3-cat-'+crypto.randomUUID();parts=("+catParts.toString()+")(en).map(p=>({...p,_n3:group,sourceId:group+'-'+p.catPart}));}else if(kind==='rabbit'||kind==='assistant'){"]
]);
console.log('UI-WORKSPACE03h reconstructed cat 23 parts / 561 edges and expanded native actor selection syntax PASS');

// RIG01a1: extend the existing joint engine, not a second renderer or timeline.
import {poseHierarchy} from '../RIG01/joint-hierarchy.mjs';
import {normalizeMechanismTracks,sampleMechanismTracks} from '../RIG01/mechanism-tracks.mjs';
import {verifyMechanismPersistence} from '../RIG01/test-mechanism-persistence.mjs';
import {verifyD07fMechanisms} from '../RIG01/test-d07f-mechanisms.mjs';
import '../RIG01/test-joint-hierarchy.mjs';
import '../RIG01/test-motion-types.mjs';
import '../RIG01/test-subassembly-identity.mjs';
import {verifyD07fHierarchy} from '../RIG01/test-d07f-adapter.mjs';
const hierarchyAnchor='function pose(parts,entry,time){';
const trackAnchor='const tracks=sanitizeTracks(entry.jointTracks);if(!tracks.length)return {ok:true,animated:0};';
patch('joint-d07f.js',[
 [hierarchyAnchor,poseHierarchy.toString()+'\n'+normalizeMechanismTracks.toString()+'\n'+sampleMechanismTracks.toString()+'\n'+hierarchyAnchor],
 [trackAnchor,`
 const tracks=sanitizeTracks(entry.jointTracks);
 const mechanisms=sampleMechanismTracks(entry.mechanismTracks,time,sample);
 if(!mechanisms.ok)return mechanisms;
 const explicit=parts.some(p=>p?.jointRig);
 if(mechanisms.channels.length&&!explicit)return {ok:false,reason:'mechanism-rig-required'};
 if(!tracks.length&&!mechanisms.channels.length)return {ok:true,animated:0};
 if(explicit){
  const result=poseHierarchy(parts,[...tracks.map(t=>({partId:t.partId,axis:t.axis,deg:sample(t,time)})),...mechanisms.channels],rotate,time);
  if(!result.ok)return result;
  for(const c of result.changes)c.p.points=c.points;
  return {ok:true,animated:result.changes.length};
 }`]
]);
verifyD07fHierarchy(fs.readFileSync(dir+'joint-d07f.js','utf8'));
verifyD07fMechanisms(fs.readFileSync(dir+'joint-d07f.js','utf8'));

patch('joint-d07f.js',[["version:'D07f',sanitizeTracks,sample,pose,","version:'D07f',sanitizeTracks,normalizeMechanismTracks,sample,pose,"]]);
patch('animator-d05a.js',[
 ['function safeLoad(){',"function restoreMechanismTracks(raw){\n const checked=window.AstralJointD07f?.normalizeMechanismTracks?.(raw);\n if(checked?.ok)return checked.tracks;\n // Preserve malformed local input for recovery; the pose validator rejects it.\n // Do not silently erase the user's data on an ordinary scene save.\n console.warn('RIG01: invalid local mechanism tracks retained, not animated');\n return raw;\n}\n"+'function safeLoad(){'],
 ["jointTracks:window.AstralJointD07f?.sanitizeTracks?.(e.jointTracks)||[],","jointTracks:window.AstralJointD07f?.sanitizeTracks?.(e.jointTracks)||[],...(e.mechanismTracks!==undefined?{mechanismTracks:restoreMechanismTracks(e.mechanismTracks)}:{}),"]
]);
verifyMechanismPersistence(fs.readFileSync(dir+'joint-d07f.js','utf8'),fs.readFileSync(dir+'animator-d05a.js','utf8'),createProjectStorage);
 
// RIG01c1: prepare edits through the same D07f pose, without changing saved XYZ.
import {prepareMechanismEdit} from '../RIG01/mechanism-edit.mjs';
import {verifyMechanismEdit} from '../RIG01/test-mechanism-edit.mjs';
patch('joint-d07f.js',[
 ['function pose(parts,entry,time){',prepareMechanismEdit.toString()+'\nfunction pose(parts,entry,time){'],
 ["version:'D07f',sanitizeTracks,normalizeMechanismTracks,sample,pose,","version:'D07f',sanitizeTracks,normalizeMechanismTracks,sample,pose,prepareMechanismEdit:(parts,entry,edit,time)=>prepareMechanismEdit(parts,entry,edit,time,normalizeMechanismTracks,pose),"]
]);
verifyMechanismEdit(fs.readFileSync(dir+'joint-d07f.js','utf8'));
 
// RIG01c2: existing D07g panel, selected actor and D05a timeline.
import {renderMechanismControls} from '../RIG01/mechanism-controls.mjs';
import {verifyMechanismControls} from '../RIG01/test-mechanism-controls.mjs';
patch('joint-d07g.js',[
 ['function renderControls(parent,ctx){',renderMechanismControls.toString()+'\nfunction renderControls(parent,ctx){'],
 ['if(!tracks.length)return;', 'renderMechanismControls(parent,ctx);\n if(!tracks.length)return;'],
 ["version:'D07g',remember,","version:'D07g',renderMechanismControls,remember,"]
]);
patch('02cz-3d.js',[
 ['function actorParts(id){',`function rigParts(id){
    const e=resolve(id);if(!e)return [];
    const originals=new Map((activePreview?.original||[]).map(x=>[x.index,x.points]));
    return e.indices.map(i=>{const p=strokes[i];return {sourceId:p.sourceId,name:p.name,points:clone(originals.get(i)||p.points),jointRig:p.jointRig?JSON.parse(JSON.stringify(p.jointRig)):null};});
  }
  function actorParts(id){`],
 ['selectActor,actorParts,actorCenter,','selectActor,actorParts,rigParts,actorCenter,']
]);
patch('animator-d05a.js',[
 ['update:(jointTracks,options)=>{const e=getSelectedEntry();if(!e)return;',`rigParts:id=>BRIDGE()?.rigParts?.(id)||[],
   editMechanism:(owner,edit)=>{
    const e=getSelectedEntry();if(!e||e.id!==owner||panelMode!=='motion')return {ok:false,reason:'selection'};
    const r=window.AstralJointD07f.prepareMechanismEdit(BRIDGE()?.rigParts?.(owner)||[],e,edit,t);
    if(!r.ok||!r.changed)return r;
    stop();e.mechanismTracks=r.tracks;save();redraw();renderPane();
    message(tr('Mekaaninen nivelkanava tallennettu.','Mechanical joint channel saved.'));
    return r;
   },
   update:(jointTracks,options)=>{const e=getSelectedEntry();if(!e)return;`]
]);
verifyMechanismControls(fs.readFileSync(dir+'joint-d07g.js','utf8'),fs.readFileSync(dir+'joint-d07f.js','utf8'));
 
// RIG01c3: a single chronological per-actor history for both joint channel types.
patch('joint-d07g.js',[
 ['const equal=(a,b)=>JSON.stringify(getTracks(a))===JSON.stringify(getTracks(b));',`function jointState(raw){
  const legacy=Array.isArray(raw);
  if(!legacy&&(!raw||typeof raw!=='object'))return null;
  const mechanism=window.AstralJointD07f?.normalizeMechanismTracks?.(legacy?undefined:raw.mechanismTracks);
  if(!mechanism?.ok)return null;
  return {jointTracks:getTracks(legacy?raw:raw.jointTracks),mechanismTracks:mechanism.tracks};
 }
 const equal=(a,b)=>{const x=jointState(a),y=jointState(b);return !!x&&!!y&&JSON.stringify(x)===JSON.stringify(y);};
 const historyValue=(state,current)=>clone(Array.isArray(current)?state.jointTracks:state);`],
 ["if(typeof owner!=='string'||!owner||equal(before,after))return false;","if(typeof owner!=='string'||!owner||!jointState(before)||!jointState(after)||equal(before,after))return false;"],
 ["h.past.push({before:getTracks(before),after:getTracks(after)});","h.past.push({before:jointState(before),after:jointState(after)});"],
 ["return clone(e.before);","return historyValue(e.before,current);"],
 ["return clone(e.after);","return historyValue(e.after,current);"],
 ["const next=undo(entry.id,entry.jointTracks);if(next!==null)ctx?.update?.(next,{recordHistory:false});","const next=undo(entry.id,ctx.restoreJointState?entry:entry.jointTracks);if(next!==null){if(ctx.restoreJointState)ctx.restoreJointState(entry.id,next);else ctx?.update?.(next,{recordHistory:false});}"],
 ["const next=redo(entry.id,entry.jointTracks);if(next!==null)ctx?.update?.(next,{recordHistory:false});","const next=redo(entry.id,ctx.restoreJointState?entry:entry.jointTracks);if(next!==null){if(ctx.restoreJointState)ctx.restoreJointState(entry.id,next);else ctx?.update?.(next,{recordHistory:false});}"],
 ["back.disabled=!canUndo(entry.id,entry.jointTracks);forward.disabled=!canRedo(entry.id,entry.jointTracks);","back.disabled=!canUndo(entry.id,ctx.restoreJointState?entry:entry.jointTracks);forward.disabled=!canRedo(entry.id,ctx.restoreJointState?entry:entry.jointTracks);"]
]);
patch('joint-d07f.js',[
 ['window.AstralJointD07g?.remember?.(armed.owner,armed.original,tracks);',`const state=armed.context.entry?.();
 if(state?.id===armed.owner)window.AstralJointD07g?.remember?.(armed.owner,{...state,jointTracks:armed.original},{...state,jointTracks:tracks});`]
]);
patch('animator-d05a.js',[
 ['function drawSceneAt(t){\n const valid=entries.filter(e=>BRIDGE()?.resolve(e.id));',`let mechanismPreviewDraft=null,mechanismPreviewShown=false;
 function cancelMechanismPreview(){
  if(!mechanismPreviewShown)return false;
  mechanismPreviewShown=false;redraw();return true;
 }
 function restoreJointState(owner,state){
  const e=getSelectedEntry();if(!e||e.id!==owner||!state)return false;
  const normalized=window.AstralJointD07f.normalizeMechanismTracks(state.mechanismTracks);
  if(!normalized.ok)return false;
  stop();mechanismPreviewShown=false;
  e.jointTracks=window.AstralJointD07f.sanitizeTracks(state.jointTracks);
  e.mechanismTracks=normalized.tracks;save();redraw();renderPane();return true;
 }
 function drawSceneAt(t){
 const valid=entries.filter(e=>BRIDGE()?.resolve(e.id)).map(e=>mechanismPreviewDraft?.owner===e.id?{...e,mechanismTracks:mechanismPreviewDraft.tracks}:e);`],
 ['function redraw(){','function redraw(){\n mechanismPreviewShown=false;'],
 ['function renderPane(){','function renderPane(){\n cancelMechanismPreview();'],
 ['function pane(mode){','function pane(mode){\n cancelMechanismPreview();'],
 ['function finish(){','function finish(){\n mechanismPreviewShown=false;'],
 ['function togglePlay(){','function togglePlay(){\n cancelMechanismPreview();'],
 ['canUndo?.(e.id,e.jointTracks);','canUndo?.(e.id,e);'],
 ["const next=window.AstralJointD07g?.undo?.(e.id,e.jointTracks);if(next===null||next===undefined)return;e.jointTracks=next;save();redraw();renderPane();","const next=window.AstralJointD07g?.undo?.(e.id,e);if(next===null||next===undefined)return;restoreJointState(e.id,next);"],
 ["rigParts:id=>BRIDGE()?.rigParts?.(id)||[],",`rigParts:id=>BRIDGE()?.rigParts?.(id)||[],
   restoreJointState,cancelMechanismPreview,
   previewMechanism:(owner,edit)=>{
    const e=getSelectedEntry();if(!e||e.id!==owner||panelMode!=='motion')return {ok:false,reason:'selection'};
    cancelMechanismPreview();
    const r=window.AstralJointD07f.prepareMechanismEdit(BRIDGE()?.rigParts?.(owner)||[],e,edit,t);
    if(!r.ok)return r;
    stop();mechanismPreviewDraft={owner,tracks:r.tracks};
    try{const shown=redraw();mechanismPreviewShown=!!shown?.ok;return mechanismPreviewShown?r:{ok:false,reason:'preview'};}
    finally{mechanismPreviewDraft=null;if(!mechanismPreviewShown)redraw();}
   },`],
 ['stop();e.mechanismTracks=r.tracks;save();redraw();renderPane();','stop();window.AstralJointD07g?.remember?.(owner,e,{...e,mechanismTracks:r.tracks});e.mechanismTracks=r.tracks;save();redraw();renderPane();'],
 ['window.AstralJointD07g?.remember?.(e.id,e.jointTracks,next);','window.AstralJointD07g?.remember?.(e.id,e,{...e,jointTracks:next});']
]);
import {verifyUnifiedJointHistory} from '../RIG01/test-unified-joint-history.mjs';
verifyUnifiedJointHistory(fs.readFileSync(dir+'joint-d07g.js','utf8'),fs.readFileSync(dir+'joint-d07f.js','utf8'),fs.readFileSync(dir+'animator-d05a.js','utf8'));
 
// RIG01c4a: validate native joint metadata against the existing hierarchy and channels.
import {prepareRigEdit} from '../RIG01/rig-edit.mjs';
import {verifyRigEdit} from '../RIG01/test-rig-edit.mjs';
patch('joint-d07f.js',[
 ['function pose(parts,entry,time){',prepareRigEdit.toString()+'\nfunction pose(parts,entry,time){'],
 ["prepareMechanismEdit:(parts,entry,edit,time)=>prepareMechanismEdit(parts,entry,edit,time,normalizeMechanismTracks,pose),","prepareMechanismEdit:(parts,entry,edit,time)=>prepareMechanismEdit(parts,entry,edit,time,normalizeMechanismTracks,pose),prepareRigEdit:(parts,entry,edit,time)=>prepareRigEdit(parts,entry,edit,time,p=>poseHierarchy(p,[],rotate),pose,normalizeMechanismTracks),"]
]);
verifyRigEdit(fs.readFileSync(dir+'joint-d07f.js','utf8'));
 
// RIG01c4b1: persist validated scene-local settings through the native D07f pose.
import {normalizeRigOverrides,applyRigOverrides,prepareSceneRigEdit} from '../RIG01/rig-overrides.mjs';
import {verifyRigOverrides} from '../RIG01/test-rig-overrides.mjs';
patch('joint-d07f.js',[
 ['function pose(parts,entry,time){',[normalizeRigOverrides,applyRigOverrides,prepareSceneRigEdit].map(f=>f.toString()).join('\n')+'\nfunction pose(parts,entry,time){'],
 ['const explicit=parts.some(p=>p?.jointRig);',`const settings=applyRigOverrides(parts,entry.rigOverrides,normalizeRigOverrides);
 if(!settings.ok)return settings;
 const explicit=parts.some(p=>p?.jointRig);`],
 ['const result=poseHierarchy(parts,[...tracks.map','const result=poseHierarchy(settings.parts,[...tracks.map'],
 ['for(const c of result.changes)c.p.points=c.points;',`const bySource=new Map(parts.map(p=>[p.sourceId,p]));
  for(const c of result.changes)bySource.get(c.p.sourceId).points=c.points;`],
 ["version:'D07f',sanitizeTracks,normalizeMechanismTracks,sample,pose,","version:'D07f',sanitizeTracks,normalizeMechanismTracks,normalizeRigOverrides,applyRigOverrides:(parts,raw)=>applyRigOverrides(parts,raw,normalizeRigOverrides),prepareSceneRigEdit:(parts,entry,edit,time)=>prepareSceneRigEdit(parts,entry,edit,time,normalizeRigOverrides,applyRigOverrides,(p,e,d,t)=>prepareRigEdit(p,e,d,t,q=>poseHierarchy(q,[],rotate),pose,normalizeMechanismTracks)),sample,pose,"]
]);
patch('animator-d05a.js',[
 ['function restoreMechanismTracks(raw){',`function restoreRigOverrides(raw){
 const checked=window.AstralJointD07f?.normalizeRigOverrides?.(raw);
 if(checked?.ok)return checked.overrides;
 console.warn('RIG01: invalid local rig overrides retained, not animated');return raw;
 }
 function restoreMechanismTracks(raw){`],
 ['...(e.mechanismTracks!==undefined?{mechanismTracks:restoreMechanismTracks(e.mechanismTracks)}:{}),','...(e.mechanismTracks!==undefined?{mechanismTracks:restoreMechanismTracks(e.mechanismTracks)}:{}),...(e.rigOverrides!==undefined?{rigOverrides:restoreRigOverrides(e.rigOverrides)}:{}),']
]);
verifyRigOverrides(fs.readFileSync(dir+'joint-d07f.js','utf8'),fs.readFileSync(dir+'animator-d05a.js','utf8'),createProjectStorage);
 
// RIG01c4b2: same D07g controls/history and shared D05a preview for native rig settings.
patch('joint-d07g.js',[
 ['return {jointTracks:getTracks(legacy?raw:raw.jointTracks),mechanismTracks:mechanism.tracks};',`const settings=window.AstralJointD07f.normalizeRigOverrides(legacy?undefined:raw.rigOverrides);
  if(!settings.ok)return null;
  return {jointTracks:getTracks(legacy?raw:raw.jointTracks),mechanismTracks:mechanism.tracks,...(settings.overrides.length?{rigOverrides:settings.overrides}:{})};`],
 ['function undo(owner,current){if(!canUndo(owner,current))return null;const h=hist.get(owner),e=h.past.pop();','function undo(owner,current,accept){if(!canUndo(owner,current))return null;const h=hist.get(owner);if(accept&&!accept(historyValue(h.past[h.past.length-1].before,current)))return null;const e=h.past.pop();'],
 ['function redo(owner,current){if(!canRedo(owner,current))return null;const h=hist.get(owner),e=h.future.pop();','function redo(owner,current,accept){if(!canRedo(owner,current))return null;const h=hist.get(owner);if(accept&&!accept(historyValue(h.future[h.future.length-1].after,current)))return null;const e=h.future.pop();'],
 ['undo(entry.id,ctx.restoreJointState?entry:entry.jointTracks);','undo(entry.id,ctx.restoreJointState?entry:entry.jointTracks,ctx.validateJointState?state=>ctx.validateJointState(entry.id,state):undefined);'],
 ['redo(entry.id,ctx.restoreJointState?entry:entry.jointTracks);','redo(entry.id,ctx.restoreJointState?entry:entry.jointTracks,ctx.validateJointState?state=>ctx.validateJointState(entry.id,state):undefined);']
]);
patch('animator-d05a.js',[
 ['function restoreJointState(owner,state){',`function validateJointState(owner,state){
  const e=getSelectedEntry(),engine=window.AstralJointD07f;
  if(!e||e.id!==owner||!state||!engine.normalizeRigOverrides(state.rigOverrides).ok||!engine.normalizeMechanismTracks(state.mechanismTracks).ok)return false;
  const parts=BRIDGE()?.rigParts?.(owner)||[];
  if(!parts.length)return false;
  for(const time of new Set([0,120,t])){
   const copy=parts.map(p=>({...p,points:p.points.map(q=>q.slice())}));
   if(!engine.pose(copy,{...e,jointTracks:state.jointTracks,mechanismTracks:state.mechanismTracks,rigOverrides:state.rigOverrides},time).ok)return false;
  }
  return true;
 }
 function restoreJointState(owner,state){`],
 ['if(!normalized.ok)return false;\n  stop();mechanismPreviewShown=false;',`const settings=window.AstralJointD07f.normalizeRigOverrides(state.rigOverrides);
  if(!normalized.ok||!settings.ok||!validateJointState(owner,state))return false;
  stop();mechanismPreviewShown=false;
  if(settings.overrides.length)e.rigOverrides=settings.overrides;else delete e.rigOverrides;`],
 ['{...e,mechanismTracks:mechanismPreviewDraft.tracks}:e);','{...e,...(mechanismPreviewDraft.rigOverrides!==undefined?{rigOverrides:mechanismPreviewDraft.rigOverrides}:{mechanismTracks:mechanismPreviewDraft.tracks})}:e);'],
 ['window.AstralJointD07g?.undo?.(e.id,e);','window.AstralJointD07g?.undo?.(e.id,e,state=>validateJointState(e.id,state));'],
 ['restoreJointState,cancelMechanismPreview,',`restoreJointState,validateJointState,cancelMechanismPreview,
   editRig:(owner,edit)=>{
    const e=getSelectedEntry();if(!e||e.id!==owner||panelMode!=='motion')return {ok:false,reason:'selection'};
    const r=window.AstralJointD07f.prepareSceneRigEdit(BRIDGE()?.rigParts?.(owner)||[],e,edit,t);
    if(!r.ok||!r.changed)return r;
    stop();window.AstralJointD07g.remember(owner,e,{...e,rigOverrides:r.overrides});
    if(r.overrides.length)e.rigOverrides=r.overrides;else delete e.rigOverrides;
    save();redraw();renderPane();return r;
   },
   previewRig:(owner,edit)=>{
    const e=getSelectedEntry();if(!e||e.id!==owner||panelMode!=='motion')return {ok:false,reason:'selection'};
    cancelMechanismPreview();
    const r=window.AstralJointD07f.prepareSceneRigEdit(BRIDGE()?.rigParts?.(owner)||[],e,edit,t);
    if(!r.ok)return r;
    stop();mechanismPreviewDraft={owner,rigOverrides:r.overrides};
    try{const shown=redraw();mechanismPreviewShown=!!shown?.ok;return mechanismPreviewShown?r:{ok:false,reason:'preview'};}
    finally{mechanismPreviewDraft=null;if(!mechanismPreviewShown)redraw();}
   },`]
]);
import {verifyRigControlsHistory} from '../RIG01/test-rig-controls-history.mjs';
verifyRigControlsHistory(fs.readFileSync(dir+'joint-d07g.js','utf8'),fs.readFileSync(dir+'joint-d07f.js','utf8'),fs.readFileSync(dir+'animator-d05a.js','utf8'));
 
// RIG01c5a: reuse B13b point projection and D07f's exclusive pointer owner.
import {pivotCandidates} from '../RIG01/pivot-candidates.mjs';
import {verifyPivotPicker} from '../RIG01/test-pivot-picker.mjs';
patch('02cz-3d.js',[
 ['function rigParts(id){',pivotCandidates.toString()+'\n'+`function rigPivotCandidates(id,partId,event){
    const e=resolve(id);if(!e)return [];
    const p=e.indices.map(i=>strokes[i]).find(p=>p.sourceId===partId);
    return pivotCandidates(p,b13bScreenDistance,event,b13bRadius);
  }
  function rigPivotPoint(id,partId,index){
    const e=resolve(id);if(!e||!Number.isInteger(index))return null;
    const p=e.indices.map(i=>strokes[i]).find(p=>p.sourceId===partId);
    return p?.jointRig&&p.points[index]?p.points[index].slice():null;
  }
  function rigParts(id){`],
 ['actorParts,rigParts,actorCenter,','actorParts,rigParts,rigPivotCandidates,rigPivotPoint,actorCenter,']
]);
patch('joint-d07g.js',[
 ['function clear(){if(!chosen)return;','function selectPivot(owner,partId,index){if(!Number.isInteger(index)||!window.AstralAnimationBridge?.rigPivotPoint?.(owner,partId,index))return false;chosen={owner,partId,index};window.AstralAnimationBridge?.invalidate?.();return true;}\nfunction clear(){if(!chosen)return;'],
 ['const c=window.AstralAnimationBridge?.partCenters?.(chosen.owner)?.find(p=>p.sourceId===chosen.partId)?.point;','const c=Number.isInteger(chosen.index)?window.AstralAnimationBridge?.rigPivotPoint?.(chosen.owner,chosen.partId,chosen.index):window.AstralAnimationBridge?.partCenters?.(chosen.owner)?.find(p=>p.sourceId===chosen.partId)?.point;'],
 ['pick,select,clear,status,polygons','pick,select,selectPivot,clear,status,polygons']
]);
patch('joint-d07f.js',[
 ["let stage=null,canvas=null,armed=null,drag=null,axis='z';","let stage=null,canvas=null,armed=null,drag=null,axis='z',pivotPick=null,pivotPress=null;"],
 ['armed:!!armed,dragging:!!drag,','armed:!!armed||!!pivotPick,dragging:!!drag||!!pivotPress,'],
 ['function cancel(){if(!armed)return false;','function cancel(){if(pivotPick){cancelPivotPick();return true;}if(!armed)return false;'],
 ['function start(context){','function start(context){if(pivotPick)cancelPivotPick();'],
 ['function pointerDown(e){',`function cancelPivotPick(){
  const was=!!pivotPick||!!pivotPress;pivotPick=null;pivotPress=null;
  if(!armed)canvas?.classList.remove('astral-d07f-joint');
  window.AstralJointD07g?.clear?.();return was;
 }
 function startPivotPick(owner,partId,receive){
  if(!canvas||!owner||!partId||typeof receive!=='function'||!window.AstralAnimationBridge?.rigParts?.(owner)?.some(p=>p.sourceId===partId&&p.jointRig))return false;
  cancel();pivotPick={owner,partId,receive};canvas.classList.add('astral-d07f-joint');return true;
 }
 function pointerDown(e){
  if(pivotPick&&canvas&&(e.target===canvas||canvas.contains(e.target))&&!(e.pointerType==='mouse'&&e.button!==0)){
   swallow(e);if(pivotPress){cancelPivotPick();return;}
   pivotPress={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};try{canvas.setPointerCapture?.(e.pointerId)}catch{}return;
  }`],
 ['function pointerMove(e){','function pointerMove(e){\n if(pivotPress?.id===e.pointerId){swallow(e);if(Math.hypot(e.clientX-pivotPress.x,e.clientY-pivotPress.y)>12)pivotPress.moved=true;return;}'],
 ['function pointerEnd(e){',`function pointerEnd(e){
  if(pivotPress?.id===e.pointerId){
   swallow(e);const pick=pivotPick,press=pivotPress;cancelPivotPick();
   if(pick&&e.type==='pointerup'&&!press.moved&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<=12)pick.receive(window.AstralAnimationBridge?.rigPivotCandidates?.(pick.owner,pick.partId,e)||[]);
   return;
  }`],
 ['install,start,cancel,status,selectAxis,renderControls','install,start,cancel,startPivotPick,cancelPivotPick,status,selectAxis,renderControls']
]);
patch('animator-d05a.js',[
 ['function renderPane(){\n cancelMechanismPreview();','function renderPane(){\n window.AstralJointD07f?.cancelPivotPick?.();\n cancelMechanismPreview();'],
 ['restoreJointState,validateJointState,cancelMechanismPreview,',`restoreJointState,validateJointState,cancelMechanismPreview,
   pickRigPivot:(owner,partId,receive)=>{
    if(getSelectedEntry()?.id!==owner||panelMode!=='motion')return false;
    cancelMechanismPreview();stop();
    return window.AstralJointD07f.startPivotPick(owner,partId,hits=>{if(getSelectedEntry()?.id===owner&&panelMode==='motion')receive(hits);});
   },
   cancelRigPivot:()=>window.AstralJointD07f.cancelPivotPick(),
   markRigPivot:(owner,partId,index)=>{if(getSelectedEntry()?.id===owner&&panelMode==='motion')window.AstralJointD07g.selectPivot(owner,partId,index);},`]
]);
verifyPivotPicker(fs.readFileSync(dir+'joint-d07f.js','utf8'),fs.readFileSync(dir+'joint-d07g.js','utf8'),pivotCandidates);

// RIG01c5b1: verify the actual native bridge copies XYZ arrays and rig metadata separately.
{
 const source=fs.readFileSync(dir+'02cz-3d.js','utf8');
 const start=source.indexOf('function rigParts(id){'),end=source.indexOf('function actorParts(id){',start);
 assert.ok(start>=0&&end>start,'RIG01 bridge bounds');
 const strokes=[{sourceId:'rig-root',name:'Root',points:[[1,2,3],[2,2,3]],jointRig:{id:'root',parent:null,pivotIndex:0,limits:{z:[-90,90]}}}];
 const baseline=[[0,0,0],[1,0,0]];
 const ctx={strokes,resolve:id=>id==='group:rig'?{indices:[0]}:null,activePreview:{original:[{index:0,points:baseline}]},clone:p=>p.map(q=>q.slice())};
 const value=vm.runInNewContext(source.slice(start,end)+';rigParts("group:rig")',ctx);
 assert.equal(value.length,1);assert.equal(value[0].points[0][0],0);assert.equal(value[0].jointRig.id,'root');
 value[0].points[0][0]=42;value[0].jointRig.limits.z[0]=-1;
 assert.equal(baseline[0][0],0);assert.equal(strokes[0].jointRig.limits.z[0],-90);
 console.log('RIG01c5b1 PASS actual native rigParts baseline XYZ and independent joint metadata copy');
}
 
// RIG01c5c: both viewports route the same armed D07f vertex selection.
patch('02cz-3d.js',[
 ['return pivotCandidates(p,b13bScreenDistance,event,b13bRadius);',`const query=()=>pivotCandidates(p,b13bScreenDistance,event,b13bRadius);
    return event?.rigViewport==='aux'?miniView.withPickProjection(query):query();`]
]);
patch('joint-d07f.js',[
 ['if(pivotPick&&canvas&&(e.target===canvas||canvas.contains(e.target))&&!(e.pointerType===\'mouse\'&&e.button!==0)){',`const aux=e.target?.closest?.('#astral-mini-surface');
  const pickSurface=e.target===canvas||canvas?.contains(e.target)?canvas:aux&&!e.target?.closest?.('#astral-mini-popup')?aux:null;
  if(pivotPick&&pickSurface&&!(e.pointerType==='mouse'&&e.button!==0)){`],
 ['pivotPress={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};try{canvas.setPointerCapture?.(e.pointerId)}catch{}return;',`pivotPress={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,viewport:pickSurface===canvas?'main':'aux'};
   try{pickSurface.setPointerCapture?.(e.pointerId)}catch{}return;`],
 ['pick.receive(window.AstralAnimationBridge?.rigPivotCandidates?.(pick.owner,pick.partId,e)||[]);','pick.receive(window.AstralAnimationBridge?.rigPivotCandidates?.(pick.owner,pick.partId,{clientX:e.clientX,clientY:e.clientY,rigViewport:press.viewport})||[]);']
]);
verifyPivotPicker(fs.readFileSync(dir+'joint-d07f.js','utf8'),fs.readFileSync(dir+'joint-d07g.js','utf8'),pivotCandidates);

 
// RIG01d1: original Da Vinci geometry as ordinary native XYZ rig data.
import {compilePuppet,makePuppet,verifyPuppet} from '../RIG01/puppet-native.mjs';
const puppetRows=compilePuppet(fs.readFileSync(dir+'k04o-puppet.js','utf8'));
{
 const window={};vm.runInNewContext(fs.readFileSync(dir+'joint-d07f.js','utf8'),{window});
 verifyPuppet(puppetRows,makePuppet,window.AstralJointD07f);
}
patch('02cz-3d.js',[
 ["{id:'cat',fi:'Kissa',en:'Cat',scale:1,ready:true},","{id:'puppet',fi:'Sätkyukko',en:'Puppet',scale:1,ready:true},\\n  {id:'cat',fi:'Kissa',en:'Cat',scale:1,ready:true},".replace('\\n','\n')],
 ["if(kind==='cat'){const group='n3-cat-'+crypto.randomUUID();","if(kind==='puppet'){const group='n3-puppet-'+crypto.randomUUID();parts=("+makePuppet.toString()+")("+JSON.stringify(puppetRows)+",en,group);}else if(kind==='cat'){const group='n3-cat-'+crypto.randomUUID();"]
]);
console.log('RIG01d1 native placement factory wiring PASS syntax; image texture native material still open');

// RIG01d2: sample the preserved K04O UVs in the same native shader and both viewports.
// No second program, canvas, image picker or timeline. Existing vertex stride is preserved.
import {puppetTextureRuntime,puppetFaces} from '../RIG01/puppet-texture.mjs';
assert.ok(puppetRows.every(p=>puppetFaces(p)?.length===p.skin.faces.length),'K04O UV/face correspondence');
assert.equal(puppetFaces({...puppetRows[0],puppetSurface:{asset:'external.jpg',uv:puppetRows[0].puppetSurface.uv}}),null);
patch('xyz-skin.js',[
 ['polygons:function(s){','polygons:function(s){const textured=('+puppetFaces.toString()+')(s);if(textured)return textured;']
]);
{
 const file=dir+'02cz-3d.js';let source=fs.readFileSync(file,'utf8');
 const replace=(a,b)=>{assert.equal(source.split(a).length,2,'RIG01d2 '+a);source=source.replace(a,()=>b);};
 replace('let skinPolygons=[];',`let skinPolygons=[];
 const puppetTexture=(${puppetTextureRuntime.toString()})();window.AstralPuppetTexture01=puppetTexture;`);
 replace('precision mediump float;varying vec4 v_col;void main(){gl_FragColor=v_col;}','precision mediump float;varying vec4 v_col;uniform sampler2D u_puppetImage;uniform float u_puppetReady;void main(){if(v_col.b<0.0){vec3 paper=vec3(.816,.71,.55);vec3 rgb=paper;if(u_puppetReady>0.5){vec4 texel=texture2D(u_puppetImage,vec2(v_col.r,1.0-v_col.g));rgb=mix(texel.rgb,vec3(.81,.70,.53),.16);}gl_FragColor=vec4(rgb,1.0);}else gl_FragColor=v_col;}');
 // Texture flag occupies otherwise nonnegative blue; opacity and stride stay untouched.
 // The earlier SH01 renderer explicitly partitions opaque and water faces.
 // Inject into that live GPU loop, never the later software-renderer loop.
 const build=source.indexOf('function buildGeometryNative(){'),drawAt=source.indexOf('function drawNative(){',build);
 assert.ok(build>=0&&drawAt>build,'RIG01d2 build bounds');
 let gpu=source.slice(build,drawAt);
 const faceLoop='for(const face of [...sh01OpaqueFaces,...sh01LakeFaces]){';
 assert.equal(gpu.split(faceLoop).length,2,'RIG01d2 SH01 GPU face partition');
 gpu=gpu.replace(faceLoop,()=>`puppetTexture.geometry(skinPolygons.filter(f=>f.puppetUV?.length===3).length);
  ${faceLoop}
   if(face.puppetUV?.length===3){for(let j=0;j<3;j++){const p=face.v[j],uv=face.puppetUV[j];v(p[0],p[1],p[2],uv[0],uv[1],-1,1);}continue;}
  `);
 source=source.slice(0,build)+gpu+source.slice(drawAt);
 const drawStart=source.indexOf('function drawNative(){'),drawEnd=source.indexOf('function drawSoftware(',drawStart);
 assert.ok(drawStart>=0&&drawEnd>drawStart);
 let draw=source.slice(drawStart,drawEnd);
 const bind='gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);';
 assert.equal(draw.split(bind).length,2,'RIG01d2 shader bind');
 draw=draw.replace(bind,bind+'puppetTexture.bind();');
 source=source.slice(0,drawStart)+draw+source.slice(drawEnd);
 new vm.Script(source);fs.writeFileSync(file,source);
 console.log('RIG01d2 PASS UV validation and single native shader wiring; browser texture verification pending');
}

// RIG01e1: original 298-part D17A saucer through the shared native placement/rig path.
// Only rotor integration at this checkpoint; landing/flight/transport follow separately.
import {makeNativeUfo} from '../RIG01/ufo-native.mjs';
{
 const ufoSource=fs.readFileSync(dir+'ufo-d17a.js','utf8');
 const at=ufoSource.indexOf('function createParts(){'),end=ufoSource.indexOf('function rebind(){',at);
 assert.ok(at>=0&&end>at);
 const raw=JSON.parse(vm.runInNewContext(`
 const G={id:'astral-ufo-d17a'},C={hull:'#78c9f7',seam:'#d4e9ff',rotor:'#d976ff',gold:'#ffbc6c',coil:'#ff943f',core:'#fb68fd',cyan:'#55f5ff',steel:'#6b90bc',glass:'#a8dfff',beam:'#9cfaff'};
 const N=48,TAU=2*Math.PI,clean=v=>Number(v.toFixed(5)),tr=(fi,en)=>fi;
 ${ufoSource.slice(at,end)}
 JSON.stringify(createParts().list)`));
 const a=makeNativeUfo(raw,'n3-rig-ufo-a',(p,kind)=>({kind,layout:'faces',faces:[p.points.map((_,i)=>i)]}));
 const b=makeNativeUfo(raw,'n3-rig-ufo-b',(p,kind)=>({kind,layout:'faces',faces:[p.points.map((_,i)=>i)]}));
 assert.equal(a.length,298);assert.equal(b.length,298);
 assert.equal(new Set([...a,...b].map(p=>p.sourceId)).size,596);
 assert.ok(a.every((p,i)=>JSON.stringify(p.points.slice(0,raw[i].points.length))===JSON.stringify(raw[i].points)));
 const rotor=a.find(p=>p.ufoGroup==='rotor'),rotorId=rotor.sourceId;
 assert.deepEqual(rotor.points[rotor.jointRig.pivotIndex],[0,-.065,0]);
 const before=JSON.stringify(a),other=JSON.stringify(b),work=JSON.parse(before);
 const window={};vm.runInNewContext(fs.readFileSync(dir+'joint-d07f.js','utf8'),{window});
 const engine=window.AstralJointD07f,entry={mechanismTracks:[{partId:rotorId,kind:'spin',axis:'y',rate:90,phase:0,start:0,space:'local'}]};
 assert.ok(engine.pose(work,entry,1).ok);
 assert.ok(work.every((p,i)=>p.ufoGroup==='rotor'||JSON.stringify(p.points)===JSON.stringify(a[i].points)));
 assert.ok(work.filter(p=>p.ufoGroup==='rotor').every(p=>JSON.stringify(p.points)!==JSON.stringify(a.find(q=>q.sourceId===p.sourceId).points)));
 assert.equal(JSON.stringify(a),before);assert.equal(JSON.stringify(b),other);
 const legs=a.filter(p=>p.ufoGroup==='landing'),struts=legs.filter(p=>p.jointRig.slideLimits);
 assert.equal(struts.length,4);assert.equal(legs.length,8);
 for(let i=0;i<4;i++){
  assert.equal(legs[2*i+1].jointRig.parent,struts[i].jointRig.id);
  assert.deepEqual(struts[i].jointRig.slideLimits.y,[0,.12]);
 }
 const track=(p,distance)=>({partId:p.sourceId,kind:'slide',axis:'y',space:'local',keys:[{t:0,distance:0},{t:2,distance}]});
 const multi={mechanismTracks:[...entry.mechanismTracks,track(struts[0],.12),track(struts[2],.06)]};
 for(const time of [0,1,2,4,0]){
  const posed=JSON.parse(before);
  assert.ok(engine.pose(posed,multi,time).ok);
  for(let i=0;i<4;i++){
   const shift=(i===0?.12:i===2?.06:0)*Math.min(time/2,1);
   for(const p of legs.slice(i*2,i*2+2)){
    const q=posed.find(x=>x.sourceId===p.sourceId);
    assert.ok(q.points.every((v,k)=>v.every((x,j)=>Math.abs(x-p.points[k][j]-(j===1?shift:0))<1e-8)));
   }
  }
  assert.ok(posed.every((p,i)=>p.ufoGroup==='rotor'||p.ufoGroup==='landing'||JSON.stringify(p.points)===JSON.stringify(a[i].points)));
 }
 assert.equal(JSON.stringify(a),before);assert.equal(JSON.stringify(b),other);
 console.log('RIG01e2 PASS four native strut/foot pairs, independent bounded slides and simultaneous rotor, deterministic shared-time pose');
 console.log('RIG01e1 PASS 298 original D17A parts, native rotor hierarchy, exact axis, static hull, independent instances');
}
patch('02cz-3d.js',[
 ["{id:'puppet',fi:'Sätkyukko',en:'Puppet',scale:1,ready:true},","{id:'ufo',fi:'UFO',en:'UFO',scale:1,ready:typeof window.AstralUfoD17A?.makeParts==='function'},\n  {id:'puppet',fi:'Sätkyukko',en:'Puppet',scale:1,ready:true},"],
 ["if(kind==='puppet'){const group='n3-puppet-'+crypto.randomUUID();","if(kind==='ufo'){const group='n3-rig-ufo-'+crypto.randomUUID();parts=("+makeNativeUfo.toString()+")(window.AstralUfoD17A.makeParts().list,group,window.AstralSkin.fit);}else if(kind==='puppet'){const group='n3-puppet-'+crypto.randomUUID();"]
]);
console.log('RIG01e1 native UFO placement adapter syntax PASS; legacy transport unchanged');

// RIG01e2a: a rigid mechanical actor must not inherit the biological idle bob.
// Only the new native UFO actor is scoped here; the old transport and living actors remain unchanged.
patch('02cz-3d.js',[
 ['const {seconds,dx,raise}=travel(entry,actorTime);',`const nativeUfo=entity.indices.every(index=>strokes[index]?.ufoNativeRig===1);
      const {seconds,dx,raise:clipRaise}=travel(entry,actorTime);
      const raise=nativeUfo&&entry.clip==='idle'?0:clipRaise;`]
]);
console.log('RIG01e2a native UFO idle retains fixed world height; existing route and living actor clips unchanged');


// MAINT-SUB01b3: pure return candidate for existing native vertices.
// Do not modify the parent or the working copy. Preserve the parent's identity
// and joint/attachment metadata. Topology changes need a separate validated path.
function nativeReturnCandidate(parent,baseline,edited,ticket){
 const fail=reason=>({ok:false,reason}),copy=x=>JSON.parse(JSON.stringify(x));
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const point=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<1000000);
 if(!Array.isArray(parent)||!Array.isArray(baseline)||!Array.isArray(edited)||!ticket||
    !point(ticket.origin)||!Array.isArray(ticket.sourceIds)||!ticket.sourceIds.length||
    typeof ticket.sourceActor!=='string'||typeof ticket.workingActor!=='string')return fail('input');
 const ids=new Set(ticket.sourceIds);
 if(ids.size!==ticket.sourceIds.length||baseline.length!==ids.size||edited.length!==ids.size)return fail('topology-change');
 const map=rows=>new Map(rows.map(p=>[p.sourceId,p]));
 if([...baseline,...edited].some(p=>!p||!ids.has(p.sourceId)||'group:'+p._n3!==ticket.workingActor))return fail('working-identity');
 const old=map(baseline),work=map(edited);
 if(old.size!==ids.size||work.size!==ids.size)return fail('duplicate-part');
 const selected=parent.filter(p=>p&&ids.has(p.sourceId)&&'group:'+p._n3===ticket.sourceActor);
 const originals=map(selected);
 if(selected.length!==ids.size||originals.size!==ids.size)return fail('source-mismatch');
 const local=q=>q.map((v,k)=>+(v-ticket.origin[k]).toFixed(8));
 const delta=(original,before,after)=>original.map((v,k)=>before[k]===after[k]?v:v+(after[k]-before[k]));
 const allowed=new Set(['points','_b13c7','color','width','name']);
 const result=new Map();
 for(const id of ids){
  const source=originals.get(id),before=old.get(id),after=work.get(id);
  if(!source||!before||!after||!source.jointRig||!before.jointRig||
    source._b13cLink||source.assemblyKey||source._3mf||source.threeMF)return fail('unsupported-resource');
  if(source.jointRig.id!==before.jointRig.id)return fail('joint-identity');
  for(const key of new Set([...Object.keys(before),...Object.keys(after)])){
   if(!allowed.has(key)&&!equal(before[key],after[key]))return fail('unsupported-field:'+key);
  }
  if(!Array.isArray(source.points)||!Array.isArray(before.points)||!Array.isArray(after.points)||
     source.points.length!==before.points.length||before.points.length!==after.points.length||
     ![...source.points,...before.points,...after.points].every(point))return fail('geometry');
  if(!source.points.every((q,i)=>equal(local(q),before.points[i])))return fail('stale-source-geometry');
  const next=copy(source);
  next.points=source.points.map((q,i)=>delta(q,before.points[i],after.points[i]));
  if(!next.points.every(point))return fail('coordinate-limit');
  if(!equal(before._b13c7,after._b13c7)){
   // Existing anchor IDs/metadata may not change at this checkpoint.
   const a=source._b13c7,b=before._b13c7,c=after._b13c7;
   if(!a||!b||!c||![a,b,c].every(x=>Array.isArray(x.anchors))||
      a.anchors.length!==b.anchors.length||b.anchors.length!==c.anchors.length||
      !equal({...b,anchors:null},{...c,anchors:null}))return fail('anchor-topology');
   next._b13c7.anchors=a.anchors.map((v,i)=>{
    const x=b.anchors[i],y=c.anchors[i];
    if(!x||!y||![v.point,x.point,y.point].every(point)||
       !equal(local(v.point),x.point)||!equal({...v,point:null},{...x,point:null})||
       !equal({...x,point:null},{...y,point:null}))return null;
    return {...v,point:delta(v.point,x.point,y.point)};
   });
   if(next._b13c7.anchors.some(v=>!v||!point(v.point)))return fail('anchor-mismatch');
  }else if(!equal(before.points,after.points)&&source._b13c7?.anchors?.length){
   // Require the editor to provide corresponding updated anchor coordinates.
   return fail('anchor-update-required');
  }
  for(const key of ['color','width','name']){
   if(!equal(before[key],after[key])){
    const v=after[key];
    if(key==='width'?!(Number.isFinite(v)&&v>0&&v<=100):!(typeof v==='string'&&v.length>0&&v.length<=240))return fail('invalid-'+key);
    next[key]=v;
   }
  }
  result.set(id,next);
 }
 return {ok:true,parts:parent.map(p=>p&&'group:'+p._n3===ticket.sourceActor&&result.has(p.sourceId)?result.get(p.sourceId):copy(p))};
}

// MAINT-SUB01a: build the isolated working packet with the existing project registry.
// Read-only preparation, no writes, no second renderer, no production route changes.
import {describeSubassembly} from '../RIG01/subassembly-identity.mjs';
import {prepareSubassembly,ufoServiceOwnership,nativeWorkOwnership} from '../RIG01/subassembly-workcopy.mjs';
{
 const ufoSource=fs.readFileSync(dir+'ufo-d17a.js','utf8');
 const at=ufoSource.indexOf('function createParts(){'),end=ufoSource.indexOf('function rebind(){',at);
 assert.ok(at>=0&&end>at);
 const raw=JSON.parse(vm.runInNewContext(`
 const G={id:'astral-ufo-d17a'},C={hull:'#78c9f7',seam:'#d4e9ff',rotor:'#d976ff',gold:'#ffbc6c',coil:'#ff943f',core:'#fb68fd',cyan:'#55f5ff',steel:'#6b90bc',glass:'#a8dfff',beam:'#9cfaff'};
 const N=48,TAU=2*Math.PI,clean=v=>Number(v.toFixed(5)),tr=(fi,en)=>fi;
 ${ufoSource.slice(at,end)}
 JSON.stringify(createParts().list)`));
 const p=makeNativeUfo(raw,'n3-rig-ufo-test',(p,kind)=>({kind,layout:'faces',faces:[p.points.map((_,i)=>i)]}));
 const before=JSON.stringify(p),owner='group:n3-rig-ufo-test',own=ufoServiceOwnership(p,owner);
 const rotor=p.find(x=>x.ufoGroup==='rotor'),strut=p.find(x=>x.jointRig.slideLimits);
 const entry={id:owner,mechanismTracks:[{partId:rotor.sourceId,kind:'spin',axis:'y',rate:90},{partId:strut.sourceId,kind:'slide',axis:'y',keys:[{t:0,distance:0},{t:2,distance:.12}]}]};
 const result=prepareSubassembly(own.parts,own.assemblies,own.root+'/rotor',entry,'n3-maint-test','Huolto – roottori',describeSubassembly);
 assert.ok(result.ok);assert.equal(result.parts.length,52);assert.equal(result.boundary.length,1);
 const localOwn=nativeWorkOwnership(result.parts,result.motion.id);assert.ok(localOwn);
 const leaf=localOwn.parts.find(x=>x.sourceId!==rotor.sourceId);
 const localBefore=JSON.stringify(result.parts);
 const inner=prepareSubassembly(localOwn.parts,localOwn.assemblies,leaf.assemblyId,result.motion,'n3-maint-inner','Alihuolto',describeSubassembly);
 assert.ok(inner.ok,inner.reason);assert.equal(inner.parts.length,1);assert.deepEqual(inner.sourceIds,[leaf.sourceId]);
 assert.deepEqual(inner.parts[0].points[leaf.jointRig.pivotIndex],[0,0,0]);assert.equal(inner.parts[0].jointRig.parent,null);
 assert.equal(JSON.stringify(result.parts),localBefore);
 assert.equal(nativeWorkOwnership(inner.parts,inner.motion.id),null);
 assert.equal(nativeWorkOwnership(result.parts,'group:n3-maint-wrong'),null);
 console.log('MAINT-SUB01b8b PASS native work ownership, persistent leaf selection, local pivot and unchanged parent');
 assert.equal(result.motion.mechanismTracks.length,1);assert.equal(result.motion.mechanismTracks[0].partId,rotor.sourceId);
 assert.equal(result.parts.find(p=>p.sourceId===rotor.sourceId).jointRig.parent,null);
 assert.deepEqual(result.parts.find(p=>p.sourceId===rotor.sourceId).points[rotor.jointRig.pivotIndex],[0,0,0]);
 assert.equal(JSON.stringify(p),before);
 const window={};vm.runInNewContext(fs.readFileSync(dir+'joint-d07f.js','utf8'),{window});
 assert.ok(window.AstralJointD07f.pose(JSON.parse(JSON.stringify(result.parts)),result.motion,1).ok);
 assert.equal(prepareSubassembly(own.parts,own.assemblies,own.root+'/missing',entry,'n3-maint-test','Huolto',describeSubassembly).ok,false);
 console.log('MAINT-SUB01a PASS 52-part rotor-only local XYZ working copy, external joint boundary and filtered shared motion, original unchanged');
 const ticket={sourceActor:owner,workingActor:result.motion.id,sourceIds:result.sourceIds,origin:result.origin,boundary:result.boundary};
 const snapshot=JSON.stringify(result.parts),same=nativeReturnCandidate(p,result.parts,result.parts,ticket);
 assert.ok(same.ok,same.reason);assert.deepEqual(same.parts,p);
 const changed=JSON.parse(snapshot),selected=changed.find(x=>x.sourceId===rotor.sourceId);
 selected.points[0][0]+=.125;selected.color='#123456';
 const returned=nativeReturnCandidate(p,result.parts,changed,ticket);
 assert.ok(returned.ok,returned.reason);
 const updated=returned.parts.find(x=>x.sourceId===rotor.sourceId);
 assert.ok(Math.abs(updated.points[0][0]-rotor.points[0][0]-.125)<1e-10);
 assert.equal(updated.color,'#123456');assert.deepEqual(updated.jointRig,rotor.jointRig);
 assert.deepEqual(returned.parts.filter(x=>x.sourceId!==rotor.sourceId),p.filter(x=>x.sourceId!==rotor.sourceId));
 const stale=JSON.parse(before);stale.find(x=>x.sourceId===rotor.sourceId).points[0][0]+=.25;
 assert.equal(nativeReturnCandidate(stale,result.parts,changed,ticket).reason,'stale-source-geometry');
 const bad=JSON.parse(snapshot);bad[0].jointRig.parent='unrelated';
 assert.equal(nativeReturnCandidate(p,result.parts,bad,ticket).ok,false);
 assert.equal(nativeReturnCandidate(p,result.parts,changed.slice(1),ticket).ok,false);
 assert.equal(JSON.stringify(p),before);assert.equal(JSON.stringify(result.parts),snapshot);
 console.log('MAINT-SUB01b3 PASS unchanged native return, local XYZ delta, source joint boundary, unrelated parts, stale source and unsupported topology rejected');

}
{
 const prepareService=`function prepareUfoService(actorId,subsystem,partId=null){
  try{
   if(!workingScope()||!workingProject()||window.AstralProjectLibraryD16ZK.busy())return {ok:false,reason:'workspace-unavailable'};
   const nested=partId!==null;
   if(nested?typeof partId!=='string'||!partId||partId.length>210:typeof subsystem!=='string'||subsystem.length>80||!subsystem)return {ok:false,reason:'selection'};
   const state=snapshot(),draft=JSON.parse(state['astral.3d.draft.02cl.v1']||'null');
   const scene=JSON.parse(state['astral.animation.scene.d05a.v1']||'null');
   if(!draft||!Array.isArray(draft.strokes)||!Array.isArray(draft.planes))return {ok:false,reason:'draft'};
   const parts=draft.strokes.filter(p=>'group:'+p._n3===actorId);
   const own=nested?(${nativeWorkOwnership.toString()})(parts,actorId):(${ufoServiceOwnership.toString()})(parts,actorId);
   if(!own)return {ok:false,reason:nested?'native-work-required':'native-ufo-required'};
   const selected=nested?own.parts.find(p=>p.sourceId===partId):null;
   if(nested&&!selected)return {ok:false,reason:'selection'};
   const selection=nested?selected.assemblyId:own.root+'/'+subsystem;
   const group='n3-maint-'+crypto.randomUUID(),name=(nested?tr('Alihuolto – ','Nested maintenance – ')+String(selected.name||selected.ufoPart||partId):tr('Huolto – ','Maintenance – ')+(subsystem==='rotor'?tr('UFOn roottori','UFO rotor'):subsystem)).slice(0,56);
   const sourceEntry=scene?.entries?.find(e=>e.id===actorId);
   const result=(${prepareSubassembly.toString()})(own.parts,own.assemblies,selection,sourceEntry,group,name,(${describeSubassembly.toString()}));
   if(!result.ok)return result;
   const planes=draft.planes.filter(p=>result.parts.some(q=>q.plane===p.id));
   if(!planes.length)return {ok:false,reason:'planes'};
   const isolated=Object.fromEntries(KEYS.map(k=>[k,null]));
   isolated['astral.3d.draft.02cl.v1']=JSON.stringify({version:1,planes,strokes:result.parts});
   isolated['astral.animation.scene.d05a.v1']=JSON.stringify({version:1,entries:[result.motion],objects:[],routes:[],timeline:null,circus:null});
   const packet=validate({schema:SCHEMA,registryVersion:projectStorage.version,name,created:new Date().toISOString(),state:isolated,resources:{threeMF:{},assembly:[]}});
   return {ok:true,packet,origin:result.origin,boundary:result.boundary,sourceIds:result.sourceIds,sourceProject:workingProject(),sourceActor:actorId,workingActor:result.motion.id};
  }catch(error){return {ok:false,reason:String(error.message)};}
 }`;
 patch('d16zk-project-library.js',[
  ['async function newProject(name,approved=false){',prepareService+'\nasync function newProject(name,approved=false){'],
  ['working:workingProject,newProject,openDicePreset,openDualDicePreset,show:showProject','working:workingProject,newProject,openDicePreset,openDualDicePreset,prepareUfoService,show:showProject']
 ]);
 console.log('MAINT-SUB01a existing project library read-only service packet adapter syntax PASS');
}

// MAINT-SUB01a-FIX: keep the original project's stored 2D packet byte-for-byte
// when no content was edited. Freeze outgoing draft writes after successful
// atomic project restore, before pagehide or a pending debounce can run.
patch('app.js',[
  [
    "function d16zjSaveDraft(){\n try{\n  const packet=d16zhPacket();\n  const body=JSON.stringify({version:1,packet});\n  if(body.length>1900000)throw Error('large-draft');\n  localStorage.setItem(D16ZJ_DRAFT,body);\n  return true;\n }catch(_){return false}\n}\nlet d16zjPending=0;\nfunction d16zjScheduleDraft(){\n clearTimeout(d16zjPending);\n d16zjPending=setTimeout(d16zjSaveDraft,250);\n}",
    "let d16zjPending=0,d16zjBaseline=null,d16zjReady=false,d16zjSuspended=false;\nfunction d16zjFingerprint(packet){\n return JSON.stringify({...packet,timestamp:null});\n}\nfunction d16zjInitializeDraft(){\n try{\n  d16zjBaseline=d16zjFingerprint(d16zhPacket());\n  d16zjReady=true;\n }catch(_){d16zjReady=false;}\n}\nfunction d16zjSuspendDraft(){\n // The restored project is already in storage; the outgoing DOM is stale.\n d16zjSuspended=true;\n clearTimeout(d16zjPending);\n d16zjPending=0;\n}\nfunction d16zjSaveDraft(){\n if(!d16zjReady||d16zjSuspended)return false;\n try{\n  const packet=d16zhPacket(),fingerprint=d16zjFingerprint(packet);\n  // A reload or pagehide is not a content edit, including an absent draft.\n  if(fingerprint===d16zjBaseline)return true;\n  const body=JSON.stringify({version:1,packet});\n  if(body.length>1900000)throw Error('large-draft');\n  localStorage.setItem(D16ZJ_DRAFT,body);\n  d16zjBaseline=fingerprint;\n  return true;\n }catch(_){return false}\n}\nfunction d16zjScheduleDraft(){\n if(!d16zjReady||d16zjSuspended)return;\n clearTimeout(d16zjPending);\n d16zjPending=setTimeout(d16zjSaveDraft,250);\n}"
  ],
  [
    "save:d16zjSave,saveDraft:d16zjSaveDraft,status:()=>({",
    "save:d16zjSave,saveDraft:d16zjSaveDraft,suspendDraft:d16zjSuspendDraft,status:()=>({"
  ],
  [
    "setView();setMode('finger');refresh();\nb13c7Rebuild();\n})();",
    "setView();setMode('finger');refresh();\nb13c7Rebuild();\nd16zjInitializeDraft();\n})();"
  ]
]);
patch('d16zk-project-library.js',[
 ["projectStorage.restore(doc,workingScope()?working:undefined);}","projectStorage.restore(doc,workingScope()?working:undefined);window.AstralLocalBoardD16ZJ?.suspendDraft?.();}"]
]);
{
 const src=fs.readFileSync(dir+'app.js','utf8');
 const start=src.indexOf('let d16zjPending=0,d16zjBaseline='),end=src.indexOf('const d16zjStorageStatus=',start);
 assert.ok(start>=0&&end>start,'draft lifecycle source');
 const draftKey='astral.liitutaulu.local-draft.v1';
 let note='parent',serial=0,writes=0,raw=JSON.stringify({version:1,packet:{note,timestamp:'original'}});
 let scheduled=null;
 const ctx={assert,D16ZJ_DRAFT:draftKey,d16zhPacket:()=>({note,timestamp:String(++serial)}),
   localStorage:{setItem:(k,v)=>{assert.equal(k,draftKey);writes++;raw=v;}},
   setTimeout:fn=>{scheduled=fn;return 1;},clearTimeout:()=>{scheduled=null;}};
 vm.runInNewContext(src.slice(start,end)+';this.api={initialize:d16zjInitializeDraft,save:d16zjSaveDraft,suspend:d16zjSuspendDraft,schedule:d16zjScheduleDraft};',ctx);
 const api=ctx.api,initial=raw;
 api.initialize();assert.equal(api.save(),true);assert.equal(raw,initial);assert.equal(writes,0);
 note='edited parent';assert.equal(api.save(),true);assert.equal(JSON.parse(raw).packet.note,note);assert.equal(writes,1);
 assert.equal(api.save(),true);assert.equal(writes,1);
 note='stale outgoing';api.schedule();const staleCallback=scheduled;assert.equal(typeof staleCallback,'function');
 raw=JSON.stringify({version:1,packet:{note:'restored other project',timestamp:'kept'}});
 const restored=raw;api.suspend();assert.equal(scheduled,null);assert.equal(api.save(),false);staleCallback();api.schedule();
 assert.equal(raw,restored);assert.equal(writes,1);assert.equal(scheduled,null);
 // A fresh page with no saved draft must not create one just by opening.
 raw=null;note='';writes=0;
 const fresh={...ctx};vm.runInNewContext(src.slice(start,end)+';this.api={initialize:d16zjInitializeDraft,save:d16zjSaveDraft};',fresh);
 fresh.api.initialize();assert.equal(fresh.api.save(),true);assert.equal(raw,null);assert.equal(writes,0);
 note='new content';assert.equal(fresh.api.save(),true);assert.equal(JSON.parse(raw).packet.note,note);
 console.log('MAINT-SUB01a-FIX PASS unchanged draft, real edit, outgoing debounce and pagehide blocked, absent draft preserved');
}

// MAINT-SUB01b5a: bridge the committed IDB journal to the existing live
// project restore, without a second storage or rendering engine.
function maintenanceResumeRuntime(deps){
 let reloadRequired=false;
 const differingKeys=(a,b)=>[...new Set([...Object.keys(a||{}),...Object.keys(b||{})])].filter(k=>!Object.prototype.hasOwnProperty.call(a||{},k)||!Object.prototype.hasOwnProperty.call(b||{},k)||a[k]!==b[k]);
 const same=(a,b)=>differingKeys(a,b).length===0;
 const fail=reason=>({ok:false,reason});
 async function resume(automatic=false){
  try{
   if(!deps.scope())return fail('workspace-unavailable');
   const j=await deps.journal();
   if(!j||j.status!=='pending')return fail('no-pending-maintenance-return');
   const entering=j.direction==='enter',target=entering?j.workId:j.parentId,source=entering?j.parentId:j.workId;
   const active=deps.active();
   if(!active||![j.parentId,j.workId].includes(active.id))return fail('maintenance-workspace-conflict');
   const path=await deps.path();
   if(path.revision!==j.revision)return fail('maintenance-path-conflict');
   if(entering&&path.levels?.at(-1)?.id!==j.ticketId)return fail('maintenance-ticket-not-active');
   const doc=await deps.parent(target);
   if(active.id===target&&same(deps.snapshot(),doc.state)){
    // The outgoing page is never allowed to acknowledge its own restore.
    if(reloadRequired)return {ok:true,needsReload:true,pending:true};
    return {ok:true,needsReload:false,pending:true,readyToAcknowledge:true};
   }
   if(automatic||entering){
    if(active.id!==source)return fail('maintenance-live-state-conflict');
    const child=await deps.parent(source);
    const keys=differingKeys(deps.snapshot(),child.state);if(keys.length)return {...fail('maintenance-live-state-conflict'),keys};
   }
   const result=await deps.restore(doc,{id:target,name:doc.name},j);
   if(!result.ok)return result;
   reloadRequired=true;
   return {...result,needsReload:true,pending:true};
  }catch(e){return fail(String(e.message));}
 }
 async function acknowledge(){
  try{
   if(!deps.scope()||reloadRequired||!deps.loaded())return fail('maintenance-reload-required');
   const j=await deps.journal();
   if(!j||j.status!=='pending')return fail('no-pending-maintenance-return');
   const entering=j.direction==='enter',target=entering?j.workId:j.parentId,source=entering?j.parentId:j.workId;
   const active=deps.active();
   if(active?.id!==target)return fail('maintenance-workspace-conflict');
   const doc=await deps.parent(target);
   const keys=differingKeys(deps.snapshot(),doc.state);if(keys.length)return {...fail('maintenance-live-state-conflict'),keys};
   if(entering)await deps.confirmEntry(j.revision,j.ticketId,target);else await deps.confirm(j.revision,j.ticketId,target);
   return {ok:true,pending:false,parentId:j.parentId,activeId:target};
  }catch(e){return fail(String(e.message));}
 }
 return Object.freeze({resume,acknowledge});
}
{
 const anchor="async function atomicRestore(packet,working=undefined){\n if(restoreBusy)throw Error('project-restore-busy');restoreBusy=true;\n try{const doc=validate(packet);";
 const replacement="async function atomicRestore(packet,working=undefined,maintenanceTicket=null){\n if(restoreBusy)throw Error('project-restore-busy');restoreBusy=true;\n try{const pending=await packets.maintenanceReturnStatus();if(pending?.status==='pending'){if(!maintenanceTicket||pending.revision!==maintenanceTicket.revision||pending.ticketId!==maintenanceTicket.ticketId||(pending.direction==='enter'?pending.workId:pending.parentId)!==working?.id)throw Error('maintenance-return-pending');}else if(maintenanceTicket)throw Error('maintenance-ticket-not-active');const doc=validate(packet);";
 const runtime="const maintenanceResume=("+maintenanceResumeRuntime.toString()+")({scope:workingScope,journal:()=>packets.maintenanceReturnStatus(),path:()=>packets.maintenancePath(),active:workingProject,parent:async id=>validate((await packets.get(id)).doc,true),snapshot,restore:atomicRestore,loaded:()=>!!window.AstralBoard3D?.getStatus().loaded,confirm:(rev,ticket,id)=>packets.confirmMaintenanceReturn(rev,ticket,id),confirmEntry:(rev,ticket,id)=>packets.confirmMaintenanceEntry(rev,ticket,id)});\n";
 patch('d16zk-project-library.js',[
  [anchor,replacement],
  ["async function newProject(name,approved=false){",runtime+"async function newProject(name,approved=false){"],
  ["prepareUfoService,show:showProject","prepareUfoService,maintenanceReturnStatus:()=>packets.maintenanceReturnStatus(),resumeMaintenanceReturn:()=>projectAction(maintenanceResume.resume),acknowledgeMaintenanceReturn:()=>projectAction(maintenanceResume.acknowledge),show:showProject"]
 ]);
}
{
 const doc={name:'Emo',state:{fixture:'parent'}},j={revision:2,ticketId:'ticket-ci',parentId:'parent-ci',workId:'child-ci',status:'pending'};
 let active={id:'child-ci'},live={fixture:'child'},restores=0,acks=0,loaded=true,revision=2;
 const deps={scope:()=>true,journal:async()=>j,path:async()=>({revision}),active:()=>active,parent:async()=>doc,snapshot:()=>live,loaded:()=>loaded,
  restore:async(packet,identity,ticket)=>{assert.equal(ticket,j);assert.equal(packet,doc);restores++;active=identity;live=doc.state;return {ok:true,needsReload:true};},
  confirm:async(r,t,id)=>{assert.deepEqual([r,t,id],[2,'ticket-ci','parent-ci']);acks++;}};
 const first=maintenanceResumeRuntime(deps);
 assert.equal((await first.acknowledge()).ok,false);
 assert.equal((await first.resume()).needsReload,true);assert.equal(restores,1);
 assert.equal((await first.acknowledge()).reason,'maintenance-reload-required');
 assert.equal((await first.resume()).needsReload,true);assert.equal(restores,1);
 const fresh=maintenanceResumeRuntime(deps);
 assert.equal((await fresh.resume()).readyToAcknowledge,true);
 loaded=false;assert.equal((await fresh.acknowledge()).ok,false);loaded=true;
 live={fixture:'unexpected'};assert.equal((await fresh.acknowledge()).reason,'maintenance-live-state-conflict');
 live=doc.state;assert.equal((await fresh.acknowledge()).ok,true);assert.equal(acks,1);
 active={id:'other-ci'};assert.equal((await fresh.resume()).reason,'maintenance-workspace-conflict');
 active={id:'child-ci'};revision=3;assert.equal((await fresh.resume()).reason,'maintenance-path-conflict');
 console.log('MAINT-SUB01b5a PASS pending journal resume, stale workspace/revision guard, reload-only acknowledgement and exact live snapshot');
}

// MAINT-SUB01b5c: automatic startup recovery for already committed returns.
// Do not force a restore over any divergent live state. One page does at most
// one restore; the next page acknowledges only after the parent has loaded.
function maintenanceStartupRuntime(deps){
 let status={phase:'checking'},running=false;
 async function run(){
  if(running)return status;
  running=true;
  try{
   if(!deps.scope()){status={phase:'inactive'};return status;}
   const j=await deps.journal();
   if(j?.status!=='pending'){status={phase:'idle'};return status;}
   status={phase:'waiting',ticketId:j.ticketId};
   for(let i=0;!deps.loaded()&&i<200;i++)await deps.delay();
   if(!deps.loaded())throw Error('maintenance-editor-not-ready');
   const r=await deps.resume();
   if(!r.ok){status={phase:'blocked',reason:r.reason,keys:r.keys||[]};deps.report(r.reason);return status;}
   if(r.needsReload){status={phase:'reloading',ticketId:j.ticketId};deps.reload();return status;}
   if(!r.readyToAcknowledge)throw Error('maintenance-return-not-ready');
   const ack=await deps.ack();
   if(!ack.ok){status={phase:'blocked',reason:ack.reason,keys:ack.keys||[]};deps.report(ack.reason);return status;}
   status={phase:'applied',ticketId:j.ticketId};return status;
  }catch(e){status={phase:'blocked',reason:String(e.message)};deps.report(status.reason);return status;}
 }
 return Object.freeze({run,status:()=>({...status})});
}
{
 const startup="const maintenanceStartup=("+maintenanceStartupRuntime.toString()+")({scope:workingScope,journal:()=>packets.maintenanceReturnStatus(),loaded:()=>!!window.AstralBoard3D?.getStatus().loaded&&!!window.AstralMenuCore02Skin?.status().active,delay:()=>new Promise(resolve=>setTimeout(resolve,100)),resume:()=>projectAction(()=>maintenanceResume.resume(true)),ack:()=>projectAction(maintenanceResume.acknowledge),reload:()=>location.reload(),report:reason=>{console.warn('Astral maintenance recovery:',reason);note('Huoltopalautus odottaa tarkistusta. Työ säilytetty.','Maintenance return needs review. Work preserved.',true);}});";
 patch('d16zk-project-library.js',[
  ["async function newProject(name,approved=false){",startup+"\nasync function newProject(name,approved=false){"],
  ["maintenanceReturnStatus:()=>packets.maintenanceReturnStatus(),resumeMaintenanceReturn", "maintenanceStartupStatus:maintenanceStartup.status,maintenanceReturnStatus:()=>packets.maintenanceReturnStatus(),resumeMaintenanceReturn"],
  ["window.AstralProjectLibraryD16ZK=Object.freeze(", "if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{void maintenanceStartup.run();},{once:true});else void maintenanceStartup.run();\nwindow.AstralProjectLibraryD16ZK=Object.freeze("]
 ]);
}
{
 const j={status:'pending',ticketId:'ticket-ci'},calls=[];
 const deps={scope:()=>true,journal:async()=>j,loaded:()=>true,delay:async()=>{},resume:async()=>({ok:true,needsReload:true}),ack:async()=>{calls.push('ack');return {ok:true};},reload:()=>calls.push('reload'),report:r=>calls.push(r)};
 assert.equal((await maintenanceStartupRuntime(deps).run()).phase,'reloading');assert.deepEqual(calls,['reload']);
 assert.equal((await maintenanceStartupRuntime({...deps,resume:async()=>({ok:true,readyToAcknowledge:true})}).run()).phase,'applied');assert.deepEqual(calls,['reload','ack']);
 assert.equal((await maintenanceStartupRuntime({...deps,resume:async()=>({ok:false,reason:'maintenance-live-state-conflict'})}).run()).phase,'blocked');
 assert.deepEqual(calls,['reload','ack','maintenance-live-state-conflict']);
 console.log('MAINT-SUB01b5c PASS startup one-reload contract, exact-state acknowledgement and conflict preservation');
}

// MAINT-SUB01b5c-FIX2: rebuilding an empty derived XYZ sidecar must not
// manufacture a persisted field in a restored packet that had no sidecar.
// Retain the native rebuild, including existing nonempty/deletion writes.
patch('app.js',[
 ["function b13c7Rebuild(useObjects=null){",
  "function b13c7PersistRebuild(){\n try{const before=localStorage.getItem(B13C7_KEY);if(before===null&&b13c7Objects.length===0)return true;const next=JSON.stringify({version:1,signature:b9Hash(),objects:b13c7Objects});if(before!==next)localStorage.setItem(B13C7_KEY,next);return true;}catch(_){return false;}\n}\nfunction b13c7Rebuild(useObjects=null){"],
 ["b13c7Restored=null;\n try{localStorage.setItem(B13C7_KEY,JSON.stringify({version:1,signature:b9Hash(),objects:b13c7Objects}))}catch(_){}\n return b13c7Objects;",
  "b13c7Restored=null;\n b13c7PersistRebuild();\n return b13c7Objects;"]
]);
{
 const src=fs.readFileSync(dir+'app.js','utf8');
 const start=src.indexOf('function b13c7PersistRebuild(){'),end=src.indexOf('function b13c7Candidates(',start);
 assert.ok(start>=0&&end>start,'XYZ sidecar rebuild source');
 let raw=null,writes=0;
 const ctx=vm.createContext({
  B13C7_KEY:'astral.liitutaulu.xyz-objects.v1',b13c7Objects:[],b13c7Restored:null,
  strokes:[],b9Groups:[],b12Shapes:[],b9Ensure(){},b9Hash:()=>String(ctx.strokes.length),
  b13c7XYZ:{segments:items=>[{role:'start',point:[items[0][0],items[0][1],0],locked:true}],update2D:(old,anchors)=>old||anchors},
  window:{},localStorage:{getItem:()=>raw,setItem:(key,value)=>{assert.equal(key,'astral.liitutaulu.xyz-objects.v1');writes++;raw=value;}}
 });
 vm.runInContext(src.slice(start,end)+';this.rebuild=b13c7Rebuild;',ctx);
 ctx.rebuild();ctx.rebuild();assert.equal(raw,null);assert.equal(writes,0);
 ctx.strokes=[[1,2,3,4]];ctx.b9Groups=[1];ctx.rebuild();
 assert.equal(JSON.parse(raw).objects.length,1);assert.equal(writes,1);
 const existing=raw;ctx.rebuild();assert.equal(raw,existing);assert.equal(writes,1);
 ctx.strokes=[];ctx.b9Groups=[];ctx.rebuild();
 assert.equal(JSON.parse(raw).objects.length,0);assert.equal(writes,2);
 ctx.rebuild();assert.equal(writes,2);
 console.log('MAINT-SUB01b5c-FIX2 PASS absent empty XYZ sidecar preserved, real object saved, no-op rebuild and real deletion');
}

// MAINT-SUB01b6a: connect native geometry proposal and atomic packet return.
// This first adapter is intentionally restricted to existing native parts.
// No unsupported change may be silently dropped.
function nativePacketReturn(parent,baseline,edited,ticket,merge){
 const fail=reason=>({ok:false,reason}),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 try{
  const key='astral.3d.draft.02cl.v1';
  if(!parent?.state||!baseline?.state||!edited?.state||typeof merge!=='function')return fail('invalid-return-packet');
  if(!same(baseline.resources,edited.resources))return fail('unsupported-resources');
  for(const k of new Set([...Object.keys(baseline.state),...Object.keys(edited.state)])){
   if(k!==key&&baseline.state[k]!==edited.state[k])return fail('unsupported-state:'+k);
  }
  const p=JSON.parse(parent.state[key]||'null'),b=JSON.parse(baseline.state[key]||'null'),w=JSON.parse(edited.state[key]||'null');
  if(![p,b,w].every(d=>d&&Array.isArray(d.strokes)&&Array.isArray(d.planes)))return fail('draft');
  const rest=d=>Object.fromEntries(Object.entries(d).filter(([k])=>k!=='strokes'));
  if(!same(rest(b),rest(w)))return fail('unsupported-draft-metadata');
  const result=merge(p.strokes,b.strokes,w.strokes,ticket);
  if(!result.ok)return result;
  const draft=same(p.strokes,result.parts)?parent.state[key]:JSON.stringify({...p,strokes:result.parts});
  return {ok:true,packet:{...parent,state:{...parent.state,[key]:draft}}};
 }catch(e){return fail(String(e.message));}
}
{
 function maintenanceContentChanges(baseline,edited){
  if(!baseline?.state||!edited?.state)throw Error('maintenance-baseline-missing');
  const keys=[...new Set([...Object.keys(baseline.state),...Object.keys(edited.state)])].filter(k=>baseline.state[k]!==edited.state[k]||Object.prototype.hasOwnProperty.call(baseline.state,k)!==Object.prototype.hasOwnProperty.call(edited.state,k));
  const resourcesChanged=JSON.stringify(baseline.resources)!==JSON.stringify(edited.resources);
  return {changed:keys.length>0||resourcesChanged,keys,resourcesChanged};
 }
 {
  const b={state:{geometry:'original',note:null},resources:{assembly:[]}};
  assert.deepEqual(maintenanceContentChanges(b,JSON.parse(JSON.stringify(b))),{changed:false,keys:[],resourcesChanged:false});
  assert.deepEqual(maintenanceContentChanges(b,{...b,state:{geometry:'changed',note:null}}),{changed:true,keys:['geometry'],resourcesChanged:false});
  assert.equal(maintenanceContentChanges(b,{...b,state:{geometry:'original'}}).changed,true);
  assert.equal(maintenanceContentChanges(b,{...b,resources:{assembly:[1]}}).resourcesChanged,true);
  assert.throws(()=>maintenanceContentChanges(null,b),/baseline/);
  console.log('MAINT-SUB01b9a PASS conservative content comparison, missing baseline fails closed');
 }
 const api=`const maintenanceContentChanges=(${maintenanceContentChanges.toString()});
 const mergeNativeReturn=(${nativeReturnCandidate.toString()});
 const mergeNativePacket=(${nativePacketReturn.toString()});
 async function inspectMaintenanceNative(){
  return projectAction(async()=>{try{
   if(!workingScope()||!workingProject())return {ok:false,reason:'workspace-unavailable'};
   if((await packets.maintenanceReturnStatus())?.status==='pending')return {ok:false,reason:'maintenance-return-pending'};
   const path=await packets.maintenancePath(),top=path.levels.at(-1);
   if(!top||workingProject()?.id!==top.workId)return {ok:false,reason:'maintenance-ticket-not-active'};
   const baseline=await packets.maintenanceBaseline(top.id);
   if(!baseline)return {ok:false,reason:'maintenance-baseline-missing'};
   const live=snapshot(),actual=await make(baseline.name);
   if(workingProject()?.id!==top.workId||JSON.stringify(live)!==JSON.stringify(snapshot())||JSON.stringify(actual.state)!==JSON.stringify(live)||(await packets.maintenancePath()).revision!==path.revision)return {ok:false,reason:'maintenance-live-state-conflict'};
   return {ok:true,ticketId:top.id,depth:path.levels.length,...maintenanceContentChanges(baseline,actual)};
  }catch(e){return {ok:false,reason:String(e.message)};}});
 }
 async function reviewMaintenanceNativePath(close=false){
  return projectAction(async()=>{try{
   if(!workingScope()||!workingProject())return {ok:false,reason:'workspace-unavailable'};
   if((await packets.maintenanceReturnStatus())?.status==='pending')return {ok:false,reason:'maintenance-return-pending'};
   const path=await packets.maintenancePath(),top=path.levels.at(-1);
   if(!top||workingProject()?.id!==top.workId)return {ok:false,reason:'maintenance-ticket-not-active'};
   const saved=(await packets.get(top.workId)).doc,live=snapshot(),actual=await make(saved.name);
   const edited=validate({...saved,state:actual.state,resources:actual.resources},true);
   if(workingProject()?.id!==top.workId||JSON.stringify(live)!==JSON.stringify(snapshot())||JSON.stringify(actual.state)!==JSON.stringify(live))return {ok:false,reason:'maintenance-live-state-conflict'};
   if(close){
    const result=await packets.commitCleanMaintenanceRoot(path.revision,top.workId,edited);
    return result.ok?{...result,needsReload:true}:result;
   }
   const result=await packets.inspectMaintenancePath(path.revision,top.workId,edited);
   if(workingProject()?.id!==top.workId||JSON.stringify(live)!==JSON.stringify(snapshot()))return {ok:false,reason:'maintenance-live-state-conflict'};
   return {ok:true,...result};
  }catch(e){return {ok:false,reason:String(e.message)};}});
 }
 async function cancelMaintenanceNative(approved=false){
  if(approved!==true)return {ok:false,reason:'approval-required'};
  return projectAction(async()=>{try{
   if(!workingScope()||!workingProject())return {ok:false,reason:'workspace-unavailable'};
   if((await packets.maintenanceReturnStatus())?.status==='pending')return {ok:false,reason:'maintenance-return-pending'};
   const path=await packets.maintenancePath(),top=path.levels.at(-1);
   if(!top||workingProject()?.id!==top.workId)return {ok:false,reason:'maintenance-ticket-not-active'};
   const parent=(await packets.get(top.parentId)).doc,currentWork=(await packets.get(top.workId)).doc;
   const baseline=await packets.maintenanceBaseline(top.id);
   if(!baseline)return {ok:false,reason:'maintenance-baseline-missing'};
   const live=snapshot(),actual=await make(currentWork.name);
   const edited=validate({...currentWork,state:actual.state,resources:actual.resources},true);
   if(workingProject()?.id!==top.workId||JSON.stringify(live)!==JSON.stringify(snapshot())||JSON.stringify(actual.state)!==JSON.stringify(live))return {ok:false,reason:'maintenance-live-state-conflict'};
   const changes=maintenanceContentChanges(baseline,edited);
   // Do not merge any cancelled changes. Keep the outgoing packet for guarded
   // startup recovery, exactly as with normal return; no parent field changes.
   const result=await packets.commitMaintenanceReturn(path.revision,top.id,parent,currentWork,parent,edited);
   return {ok:true,...result,cancelled:true,changed:changes.changed,needsReload:true};
  }catch(e){return {ok:false,reason:String(e.message)};}});
 }
 async function returnMaintenanceNative(approved=false){
  if(!approved)return {ok:false,reason:'approval-required'};
  return projectAction(async()=>{try{
   if(!workingScope()||!workingProject())return {ok:false,reason:'workspace-unavailable'};
   const pending=await packets.maintenanceReturnStatus();
   if(pending?.status==='pending')return {ok:false,reason:'maintenance-return-pending'};
   const path=await packets.maintenancePath(),top=path.levels[path.levels.length-1];
   if(!top||workingProject()?.id!==top.workId)return {ok:false,reason:'maintenance-ticket-not-active'};
   const parent=(await packets.get(top.parentId)).doc,currentWork=(await packets.get(top.workId)).doc;
   const baseline=await packets.maintenanceBaseline(top.id)||currentWork;
   const live=snapshot(),edited=validate({...currentWork,state:live},true);
   const proposal=mergeNativePacket(parent,baseline,edited,top,mergeNativeReturn);
   if(!proposal.ok)return proposal;
   const candidate=validate(proposal.packet,true);
   if(workingProject()?.id!==top.workId||JSON.stringify(live)!==JSON.stringify(snapshot()))return {ok:false,reason:'maintenance-live-state-conflict'};
   const result=await packets.commitMaintenanceReturn(path.revision,top.id,parent,currentWork,candidate,edited);
   // The committed edited work packet makes guarded startup resume safe.
   // The caller must reload; no acknowledgement is fabricated on this page.
   return {ok:true,...result,needsReload:true};
  }catch(e){return {ok:false,reason:String(e.message)};}});
 }`;
 patch('d16zk-project-library.js',[
  ["async function newProject(name,approved=false){",api+"\nasync function newProject(name,approved=false){"],
  ["maintenanceStartupStatus:maintenanceStartup.status,","inspectMaintenanceNative,inspectMaintenanceNativePath:()=>reviewMaintenanceNativePath(false),returnCleanMaintenanceRoot:()=>reviewMaintenanceNativePath(true),cancelMaintenanceNative,returnMaintenanceNative,maintenanceStartupStatus:maintenanceStartup.status,"]
 ]);
}
{
 const key='astral.3d.draft.02cl.v1',ticket={origin:[10,0,0],sourceActor:'group:parent-ci',workingActor:'group:work-ci',sourceIds:['part-ci'],boundary:[]};
 const original={sourceId:'part-ci',_n3:'parent-ci',jointRig:{id:'joint-ci',parent:null,pivotIndex:0},points:[[10,0,0],[11,0,0]],color:'#123456'};
 const sibling={...original,sourceId:'other-ci',_n3:'other-ci'};
 const child={...original,_n3:'work-ci',points:[[0,0,0],[1,0,0]]};
 const packet=(name,parts)=>({name,created:'fixture',state:{[key]:JSON.stringify({version:1,planes:[{id:1}],strokes:parts}),scene:null},resources:{assembly:[],threeMF:{}}});
 const parent=packet('Emo',[original,sibling]),base=packet('Työ',[child]),edited=packet('Työ',[{...child,points:[[0,0,0],[2,0,0]],color:'#654321'}]);
 const same=nativePacketReturn(parent,base,base,ticket,nativeReturnCandidate);assert.ok(same.ok);assert.deepEqual(same.packet,parent);
 const result=nativePacketReturn(parent,base,edited,ticket,nativeReturnCandidate);assert.ok(result.ok,result.reason);
 const parts=JSON.parse(result.packet.state[key]).strokes;
 assert.deepEqual(parts[0].points,[[10,0,0],[12,0,0]]);assert.equal(parts[0].color,'#654321');assert.deepEqual(parts[1],sibling);
 assert.equal(nativePacketReturn(parent,base,{...edited,state:{...edited.state,scene:'changed'}},ticket,nativeReturnCandidate).reason,'unsupported-state:scene');
 assert.equal(nativePacketReturn(parent,base,{...edited,resources:{assembly:['foreign']}},ticket,nativeReturnCandidate).reason,'unsupported-resources');
 assert.deepEqual(JSON.parse(parent.state[key]).strokes,[original,sibling]);
 console.log('MAINT-SUB01b6a PASS native project packet return, exact unchanged packet, XYZ delta, unrelated part and unsupported state/resource rejection');
}

// MAINT-SUB01b7b: the same runtime resumes either direction. Stage the
// existing native UFO work packet and parent snapshot; reload to activate it.
{
 const entry=`
 async function nativeMaintenanceCatalog(){
  try{
   if(!workingScope()||!workingProject()||window.AstralProjectLibraryD16ZK.busy())return {ok:false,reason:'workspace-unavailable'};
   const active=workingProject(),live=snapshot(),path=await packets.maintenancePath(),top=path.levels.at(-1),pending=await packets.maintenanceReturnStatus();
   if(pending?.status==='pending'||top&&top.workId!==active.id)return {ok:false,reason:'maintenance-path-conflict'};
   const draft=JSON.parse(live['astral.3d.draft.02cl.v1']||'null'),parts=draft?.strokes||[];
   if(!Array.isArray(parts))return {ok:false,reason:'draft'};
   const byActor=new Map();
   for(const p of parts){if(!p?._n3)continue;const id='group:'+p._n3;if(!byActor.has(id))byActor.set(id,[]);byActor.get(id).push(p);}
   const rows=[];
   for(const [actor,members] of byActor){
    if(top&&actor!==top.workingActor)continue;
    const own=top?(${nativeWorkOwnership.toString()})(members,actor):(${ufoServiceOwnership.toString()})(members,actor);
    if(!own)continue;
    const choices=[];
    if(top){
     for(const part of own.parts){if(top.sourceIds.includes(part.sourceId))choices.push({id:part.sourceId,label:String(part.name||part.ufoPart||part.sourceId),count:1});}
    }else{
     const groups=new Map();
     for(const part of own.parts){const k=part.ufoSubsystem;groups.set(k,(groups.get(k)||0)+1);}
     for(const [id,count] of groups)choices.push({id,label:id==='rotor'?tr('Roottori','Rotor'):id,count});
    }
    if(choices.length)rows.push({actor,label:String(members[0].actorName||members[0].placeActorName||active.name),choices});
   }
   if(workingProject()?.id!==active.id||JSON.stringify(live)!==JSON.stringify(snapshot())||(await packets.maintenancePath()).revision!==path.revision)return {ok:false,reason:'maintenance-live-state-conflict'};
   return {ok:true,activeId:active.id,revision:path.revision,nested:!!top,rows};
  }catch(e){return {ok:false,reason:String(e.message)};}
 }
async function enterNativePartMaintenance(actorId,partId,approved=false){return enterUfoMaintenance(actorId,null,approved,partId);}
 async function enterUfoMaintenance(actorId,subsystem,approved=false,partId=null){
  if(!approved)return {ok:false,reason:'approval-required'};
  const live=snapshot(),prepared=prepareUfoService(actorId,subsystem,partId);
  if(!prepared.ok)return prepared;
  return projectAction(async()=>{try{
   const active=workingProject();
   if(!workingScope()||!active||active.id!==prepared.sourceProject?.id)return {ok:false,reason:'maintenance-workspace-conflict'};
   const path=await packets.maintenancePath(),top=path.levels.at(-1),pending=await packets.maintenanceReturnStatus();
   if(pending?.status==='pending')return {ok:false,reason:'maintenance-return-pending'};
   if(top&&top.workId!==active.id)return {ok:false,reason:'maintenance-ticket-not-active'};
   if(partId!==null&&(!top||top.workingActor!==actorId||!top.sourceIds.includes(partId)||prepared.sourceIds.length!==1||prepared.sourceIds[0]!==partId))return {ok:false,reason:'maintenance-selection-outside-level'};
   const before=(await packets.get(active.id)).doc,actual=await make(before.name);
   if(JSON.stringify(actual.state)!==JSON.stringify(live)||JSON.stringify(snapshot())!==JSON.stringify(live)||workingProject()?.id!==active.id)return {ok:false,reason:'maintenance-live-state-conflict'};
   const parent=validate({...before,state:actual.state,resources:actual.resources},true);
   const child=validate(prepared.packet,true);
   const ticket={id:crypto.randomUUID(),parentId:active.id,workId:crypto.randomUUID(),origin:prepared.origin,sourceActor:prepared.sourceActor,workingActor:prepared.workingActor,sourceIds:prepared.sourceIds,boundary:prepared.boundary};
   const result=await packets.commitMaintenanceEntry(path.revision,ticket,before,parent,child);
   return {ok:true,...result,needsReload:true};
  }catch(e){return {ok:false,reason:String(e.message)};}});
 }`;
 patch('d16zk-project-library.js',[
  ["async function newProject(name,approved=false){",entry+"\nasync function newProject(name,approved=false){"],
  ["returnMaintenanceNative,maintenanceStartupStatus:","enterUfoMaintenance,enterNativePartMaintenance,nativeMaintenanceCatalog,maintenancePath:()=>packets.maintenancePath(),returnMaintenanceNative,maintenanceStartupStatus:"]
 ]);
}
{
 const j={direction:'enter',revision:4,ticketId:'entry-ci',parentId:'parent-ci',workId:'child-ci',status:'pending'};
 const parent={name:'Emo',state:{fixture:'unfinished parent'}},child={name:'Huolto',state:{fixture:'child'}};
 let active={id:j.parentId},live=parent.state,restores=0,acks=0;
 const deps={scope:()=>true,journal:async()=>j,path:async()=>({revision:4,levels:[{id:j.ticketId}]}),active:()=>active,parent:async id=>id===j.parentId?parent:child,snapshot:()=>live,loaded:()=>true,
  restore:async(doc,id,ticket)=>{assert.equal(doc,child);assert.equal(ticket,j);active=id;live=doc.state;restores++;return {ok:true,needsReload:true};},
  confirm:async()=>{throw Error('wrong direction');},confirmEntry:async(r,t,id)=>{assert.deepEqual([r,t,id],[4,j.ticketId,j.workId]);acks++;}};
 const first=maintenanceResumeRuntime(deps);
 live={fixture:'divergent'};assert.equal((await first.resume()).reason,'maintenance-live-state-conflict');assert.equal(restores,0);
 live=parent.state;assert.equal((await first.resume(true)).needsReload,true);assert.equal(restores,1);
 assert.equal((await first.acknowledge()).reason,'maintenance-reload-required');
 const fresh=maintenanceResumeRuntime(deps);
 assert.equal((await fresh.resume(true)).readyToAcknowledge,true);
 assert.equal((await fresh.acknowledge()).activeId,j.workId);assert.equal(acks,1);
 console.log('MAINT-SUB01b7b PASS shared bidirectional resume, protected unfinished parent, entry reload acknowledgement');
}

// MAINT-SUB01c2a: mandatory native maintenance controls in the shared panel.
patch('ui01c.js',[["function render(){\n  if(rootOrderButton)rootOrderButton.setAttribute","\n function renderMaintenancePath(){\n  const lib=window.AstralProjectLibraryD16ZK;\n  if(!lib?.maintenancePath||activeHeader!=='structure')return;\n  const section=el('section','menu-core02-maintenance-path');\n  section.style.cssText='grid-column:1/-1;display:grid;gap:6px;min-width:0';\n  section.setAttribute('aria-label',tr('Huoltopolku','Maintenance path'));\n  const detail=el('p','menu-core02-maintenance-detail',tr('Tarkistetaan huoltopolku…','Checking maintenance path…'));\n  detail.setAttribute('role','status');section.append(detail);list.prepend(section);\n  const current=()=>section.isConnected&&activeHeader==='structure'&&panel.open;\n  const say=txt=>{if(current())detail.textContent=txt;};\n  const names={\n   'maintenance.return':tr('Palauta muutokset välittömään emokokonaisuuteen.','Return changes to the immediate parent.'),\n   'maintenance.cancel':tr('Hylkää vain tämän huoltotason muutokset.','Discard changes only at this maintenance level.'),\n   'maintenance.root':tr('Palaa pääkokonaisuuteen vain, jos kaikki tasot ovat muuttumattomia.','Return to the root only when every level is clean.')\n  };\n  (async()=>{\n   try{\n    const path=await lib.maintenancePath(),top=path.levels.at(-1),working=lib.working();\n    if(!current())return;\n    if(!top||working?.id!==top.workId){section.remove();return;}\n    const packets=await Promise.all([path.levels[0].parentId,...path.levels.map(l=>l.workId)].map(id=>lib.get(id)));\n    if(!current())return;\n    const heading=el('p',null,packets.map(p=>p.name).join(' → '));heading.style.cssText='overflow-wrap:anywhere;font-weight:600;margin:0';section.prepend(heading);\n    const review=await lib.inspectMaintenanceNativePath();\n    if(!current())return;\n    if(!review.ok){say(tr('Huoltopolkua ei voitu varmistaa. Työ säilytetään.','Could not verify the maintenance path. Work is retained.'));return;}\n    const dirty=review.levels.filter(l=>l.changed).map(l=>l.depth);\n    say(dirty.length?tr('Muutoksia tasoilla: ','Changes at levels: ')+dirty.join(', '):tr('Kaikki huoltotasot muuttumattomia.','All maintenance levels unchanged.'));\n    const controls=el('div',null);controls.style.cssText='display:flex;flex-wrap:wrap;gap:4px';\n    const defs=[\n     ['maintenance.return',()=>lib.returnMaintenanceNative(true)],\n     ['maintenance.cancel',()=>lib.cancelMaintenanceNative(true)],\n     ['maintenance.root',()=>lib.returnCleanMaintenanceRoot()]\n    ];\n    let busy=false;\n    for(const [id,run] of defs){\n     const cmd=P.menuCommand(id);if(!cmd)continue;\n     const b=button(null,label(cmd),async()=>{\n      if(busy||!current())return;\n      if(context().transaction||context().modalOpen||nativeInput()?.drawArmed||nativeScene()?.playing){say(tr('Viimeistele aktiivinen työkalu tai pysäytä toisto.','Finish the active tool or pause playback.'));return;}\n      if(id==='maintenance.cancel'&&!window.confirm(tr('Peruutetaanko tämän huoltotason muutokset? Ylemmän tason työ säilyy.','Discard changes at this maintenance level? Parent work is retained.')))return;\n      busy=true;for(const c of controls.querySelectorAll('button'))c.disabled=true;\n      try{\n       const result=await run();\n       if(result.ok&&result.needsReload){location.reload();return;}\n       say(result.reason==='maintenance-path-dirty'?tr('Pikapaluu estetty: huoltopolulla on muutoksia.','Quick return blocked: the path contains changes.'):tr('Toiminto ei onnistunut. Työ säilyy.','Action failed. Work is retained.'));\n      }catch{say(tr('Toiminto ei onnistunut. Työ säilyy.','Action failed. Work is retained.'));}\n      finally{busy=false;for(const c of controls.querySelectorAll('button'))c.disabled=c.dataset.maintenanceCommand==='maintenance.root'&&dirty.length>0;}\n     });\n     b.dataset.maintenanceCommand=id;b.style.minHeight='44px';b.title=names[id];b.setAttribute('aria-description',names[id]);b.disabled=id==='maintenance.root'&&dirty.length>0;controls.append(b);\n    }\n    section.append(controls);\n   }catch{say(tr('Huoltopolkua ei voitu lukea. Työ säilytetään.','Could not read the maintenance path. Work is retained.'));}\n  })();\n }\nfunction render(){\n  if(rootOrderButton)rootOrderButton.setAttribute"],["  info.textContent='';\n  if(!panel.open)panel.show();\n  blockStage(true);","  info.textContent='';\n  if(!panel.open)panel.show();\n  blockStage(true);\n  if(activeHeader==='structure'&&!configuringHeader)renderMaintenancePath();"]]);

// MAINT-SUB01c2b: serviceable native tree in the same Rakenne pane.
patch('ui01c.js',[["function renderMaintenancePath(){","\n function renderNativeStructure(){\n  const lib=window.AstralProjectLibraryD16ZK;if(!lib?.nativeMaintenanceCatalog)return;\n  const section=el('section','menu-core02-native-structure');section.style.cssText='grid-column:1/-1;display:grid;gap:6px;min-width:0';\n  section.append(el('strong',null,tr('Huollettavat rakenteet','Serviceable structures')));\n  const status=el('p','menu-core02-native-structure-status',tr('Tarkistetaan osat…','Checking parts…'));status.setAttribute('role','status');section.append(status);list.prepend(section);\n  const current=()=>section.isConnected&&panel.open&&activeHeader==='structure';\n  (async()=>{try{\n   const data=await lib.nativeMaintenanceCatalog();\n   if(!current())return;\n   if(!data.ok){status.textContent=tr('Rakennetta ei voitu varmistaa.','Could not verify structure.');return;}\n   if(!data.rows.length){status.textContent=tr('Ei tässä vaiheessa huollettavia osarakenteita.','No currently serviceable substructures.');return;}\n   status.textContent=tr('Valitse osakokonaisuus tai osa.','Choose a subsystem or part.');\n   let busy=false;\n   for(const row of data.rows){\n    const details=el('details',null);details.dataset.maintenanceActor=row.actor;\n    const sum=el('summary',null,row.label);sum.style.cssText='min-height:44px;display:flex;align-items:center;overflow-wrap:anywhere;cursor:pointer';details.append(sum);\n    const select=el('select',null);select.dataset.maintenanceChoice=row.actor;select.style.cssText='width:100%;min-height:44px;max-width:100%';\n    select.setAttribute('aria-label',tr('Huollettava osa','Serviceable part'));\n    for(const choice of row.choices){const option=el('option',null,choice.label+' · '+choice.count+' '+tr('osaa','parts'));option.value=choice.id;select.append(option);}\n    const cmd=P.menuCommand(data.nested?'maintenance.nested':'maintenance.enter');\n    if(!cmd)continue;\n    const enter=button(null,label(cmd),async()=>{\n     if(busy||!current())return;\n     if(context().transaction||context().modalOpen||nativeInput()?.drawArmed||nativeScene()?.playing){status.textContent=tr('Viimeistele aktiivinen työkalu tai pysäytä toisto.','Finish the active tool or pause playback.');return;}\n     const id=select.value;\n     if(!row.choices.some(c=>c.id===id))return;\n     busy=true;for(const b of section.querySelectorAll('button'))b.disabled=true;\n     try{\n      const latest=await lib.nativeMaintenanceCatalog();\n      if(!current()||!latest.ok||latest.activeId!==data.activeId||latest.revision!==data.revision||latest.nested!==data.nested||!latest.rows.some(a=>a.actor===row.actor&&a.choices.some(c=>c.id===id))){status.textContent=tr('Valinta muuttui. Avaa Rakenne uudelleen.','Selection changed. Reopen Structure.');return;}\n      const result=data.nested?await lib.enterNativePartMaintenance(row.actor,id,true):await lib.enterUfoMaintenance(row.actor,id,true);\n      if(result.ok&&result.needsReload){location.reload();return;}\n      status.textContent=tr('Huoltoon siirtyminen ei onnistunut. Työ säilyy.','Could not enter maintenance. Work is retained.');\n     }catch{status.textContent=tr('Huoltoon siirtyminen ei onnistunut. Työ säilyy.','Could not enter maintenance. Work is retained.');}\n     finally{busy=false;for(const b of section.querySelectorAll('button'))b.disabled=false;}\n    });\n    enter.dataset.maintenanceEnter=row.actor;enter.style.cssText='min-height:44px;width:100%';details.append(select,enter);section.append(details);\n   }\n  }catch{if(current())status.textContent=tr('Rakennetta ei voitu lukea.','Could not read structure.');}})();\n }\n\n function renderMaintenancePath(){"],["if(activeHeader==='structure'&&!configuringHeader)renderMaintenancePath();","if(activeHeader==='structure'&&!configuringHeader){renderNativeStructure();renderMaintenancePath();}"]]);

// VIEW-LAYERS01a: same native XYZ geometry and same shared menu.
import {rigDisplayGeometry} from './view-layers01.mjs';
{
 const fixture=[{_n3:'a',sourceId:'p',jointRig:{id:'r',parent:null,pivotIndex:0},points:[[0,0,0]]},{_n3:'a',sourceId:'c',jointRig:{id:'c',parent:'r',pivotIndex:0},points:[[1,2,3]]},{_n3:'b',sourceId:'other',jointRig:{id:'c',parent:'r',pivotIndex:0},points:[[5,6,7]]}];const before=JSON.stringify(fixture),both=rigDisplayGeometry(fixture,{bones:true,joints:true});assert.equal(both.bones.length,1);assert.equal(both.joints.length,3);assert.equal(both.faces.length,32);assert.deepEqual(both.bones[0].to,[1,2,3]);assert.equal(rigDisplayGeometry(fixture,{bones:false,joints:false}).faces.length,0);assert.equal(JSON.stringify(fixture),before);
 const markers=rigDisplayGeometry(fixture,{magnets:true},part=>[{role:'start',point:part.points[0],locked:part.sourceId!=='c'}]);assert.equal(markers.magnets.length,3);assert.equal(markers.faces.length,24);assert.deepEqual(markers.magnets[1],{sourceId:'c',role:'start',point:[1,2,3],locked:false});assert.equal(JSON.stringify(fixture),before);
 console.log('VIEW-LAYERS01a native XYZ geometry PASS');
}
patch('02cz-3d.js',[["function buildGeometryNative(){","var viewLayerFlags={bones:false,joints:false,magnets:false,whole:true,opacity:100},viewLayerNativeStats={faces:0,wireVertices:0,alpha:1},viewLayerGeometry={faces:[],bones:[],joints:[],magnets:[]};\n window.AstralViewLayers01=Object.freeze({\n  state:()=>({...viewLayerFlags}),\n  status:()=>({bones:viewLayerGeometry.bones.length,joints:viewLayerGeometry.joints.length,magnets:viewLayerGeometry.magnets.length,faces:viewLayerGeometry.faces.length}),\n  magnetMarkers:()=>viewLayerGeometry.magnets.map(m=>({...m,point:m.point.slice()})),\n  nativeStatus:()=>({...viewLayerNativeStats}),\n  set(next){if(!window.AstralMenuCorePilot||!next||typeof next.bones!=='boolean'||typeof next.joints!=='boolean'||typeof next.magnets!=='boolean'||typeof next.whole!=='boolean'||!Number.isInteger(next.opacity)||next.opacity<5||next.opacity>100)return false;\n   viewLayerFlags={bones:next.bones,joints:next.joints,magnets:next.magnets,whole:next.whole,opacity:next.opacity};buildGeometry();schedule();return true;}\n });\n "+'function buildGeometryNative(){'],["skinPolygons.push(...(window.AstralJointD07g?.polygons?.()||[]));","skinPolygons.push(...(window.AstralJointD07g?.polygons?.()||[]));\n  viewLayerGeometry=("+rigDisplayGeometry.toString()+")(b2Visual,viewLayerFlags,b13c7DisplayAnchors);skinPolygons.push(...viewLayerGeometry.faces);"]]);
patch('ui01c.js',[["function renderNativeStructure(){","function renderViewLayers(){\n const api=window.AstralViewLayers01;list.replaceChildren();\n if(!api){list.append(el('p',null,tr('Näkymät eivät ole käytettävissä.','Views unavailable.')));return;}\n const area=el('section','menu-core02-view-layers');area.style.cssText='grid-column:1/-1;display:grid;gap:6px';\n const initial=api.state();\n for(const [key,fi,english] of [['whole','Kokonaisuus','Whole model'],['bones','Luuranko','Skeleton'],['joints','Nivelet','Joints'],['magnets','Magneettipisteet','Magnetic points']]){\n  const label=el('label',null),input=el('input',null);input.type='checkbox';input.checked=initial[key];input.dataset.viewLayer=key;\n  label.style.cssText='min-height:44px;display:flex;align-items:center;gap:10px';label.append(input,document.createTextNode(tr(fi,english)));\n  input.onchange=()=>{if(!api.set({...api.state(),[key]:input.checked}))input.checked=api.state()[key];};area.append(label);\n }\n const opacityLabel=el('label',null,tr('Peittävyys','Opacity')+' '+initial.opacity+' %');opacityLabel.htmlFor='menu-core02-opacity';\n const range=el('input','menu-core02-opacity');range.type='range';range.min='5';range.max='100';range.step='1';range.value=String(initial.opacity);range.style.cssText='width:100%;min-height:44px';\n range.oninput=()=>{const value=Number(range.value);opacityLabel.textContent=tr('Peittävyys','Opacity')+' '+value+' %';};\n range.onchange=()=>{if(!api.set({...api.state(),opacity:Number(range.value)}))range.value=String(api.state().opacity);opacityLabel.textContent=tr('Peittävyys','Opacity')+' '+range.value+' %';};\n area.append(opacityLabel,range);\n area.append(button('menu-core02-views-reset',tr('Palauta normaali näkymä','Restore normal view'),()=>{api.set({bones:false,joints:false,magnets:false,whole:true,opacity:100});for(const input of area.querySelectorAll('input[type=checkbox]'))input.checked=input.dataset.viewLayer==='whole';range.value='100';opacityLabel.textContent=tr('Peittävyys','Opacity')+' 100 %';}));\n const hint=el('p',null,tr('Näyttökerrokset eivät muuta projektia.','Display layers do not change the project.'));area.append(hint);list.append(area);\n}\n \n function renderNativeStructure(){"],["if(activeHeader==='structure'&&!configuringHeader){renderNativeStructure();renderMaintenancePath();}","if(activeHeader==='structure'&&!configuringHeader){renderNativeStructure();renderMaintenancePath();}if(activeHeader==='views')renderViewLayers();"]]);

// VIEW-LAYERS01b1: share canonical magnet math without touching stored metadata.
patch('02cz-3d.js',[["function b13c7Attach(st){","function b13c7ShapeAnchors(st){\n if(!st||!Array.isArray(st.points)||!st.points.length)return [];\n const pts=st.points,kind=String(st.shape||'');\n if(pts.length===1)return b13c7XYZ3.path(pts,{isPoint:true});\n if(['sphere','cube','cylinder','cone','pyramid','circle','ellipse','rectangle','plane','polygon'].includes(kind)){\n  const first=pts[0],far=pts.reduce((best,p)=>b13c7XYZ3.dist(first,p)>b13c7XYZ3.dist(first,best)?p:best,pts[0]);\n  return b13c7XYZ3.pair(first,far);\n }\n return b13c7XYZ3.path(pts,{dotTolerance:.006,closeTolerance:.006});\n}\nfunction b13c7DisplayAnchors(st){\n // Linked anchors require a posed dependency resolver; never fabricate them.\n if(!st||st._b13cLink?.A&&st._b13cLink?.B)return [];\n const released=st._b13c7?.unlockedRoles||[];\n return b13c7ShapeAnchors(st).map(a=>({...a,locked:!released.includes(a.role)}));\n}\nfunction b13c7Attach(st){"],["if(!anchors.length){\n  // A free stroke: start, true path midpoint, last point. The tiny legacy dot\n  // placeholder is not a second real magnetic point.\n  const pts=st.points,kind=String(st.shape||'');\n  if(pts.length===1)anchors=b13c7XYZ3.path(pts,{isPoint:true});\n  else if(['sphere','cube','cylinder','cone','pyramid','circle','ellipse','rectangle','plane','polygon'].includes(kind)){\n   const first=pts[0],far=pts.reduce((best,p)=>b13c7XYZ3.dist(first,p)>b13c7XYZ3.dist(first,best)?p:best,pts[0]);\n   anchors=b13c7XYZ3.pair(first,far);\n  }else anchors=b13c7XYZ3.path(pts,{dotTolerance:.006,closeTolerance:.006});\n }","if(!anchors.length)anchors=b13c7ShapeAnchors(st);"]]);

// VIEW-LAYERS01b2: display-only native face and wire opacity, reuse transparent draw pass.
patch('02cz-3d.js',[["const firstSkin=Math.floor(strokes.length*cutPercent/101);","const firstSkin=Math.floor(strokes.length*cutPercent/101);\n  const viewNativeAlpha=viewLayerFlags.whole?viewLayerFlags.opacity/100:0;\n  viewLayerNativeStats={faces:0,wireVertices:0,alpha:viewNativeAlpha};"],["b2Visual.slice(firstSkin).flatMap(p=>d17mTriangles(p).map(f=>place01f2Tint(p,f)));","(viewNativeAlpha>0?b2Visual.slice(firstSkin).flatMap(p=>d17mTriangles(p).map(f=>place01f2Tint(p,f))).map(f=>viewNativeAlpha===1?f:{...f,a:(Number.isFinite(f.a)?f.a:1)*viewNativeAlpha,viewNativeTranslucent:true}):[]);\n  viewLayerNativeStats.faces=isolatedStudy?0:skinPolygons.length;"],["const localItems=b2Visual.concat(drawing?[drawing]:[],b13c5Preview?[b13c5Preview]:[]);","const localItems=b2Visual.concat(drawing?[drawing]:[],b13c5Preview?[b13c5Preview]:[]),viewDeferredWires=[];"],["if(item.skin)continue;\n   const normal=d17pNormal;","if(item.skin)continue;\n   const viewNative=objectIndex<b2Visual.length;if(viewNative&&viewNativeAlpha===0)continue;\n   const viewWireStart=data.length;\n   const normal=d17pNormal;"],["const color=d17pColor(hex);","const baseColor=d17pColor(hex),color=viewNative&&viewNativeAlpha<1?[baseColor[0],baseColor[1],baseColor[2],baseColor[3]*viewNativeAlpha]:baseColor;"],["if(item.points[a]&&item.points[b])line3(item.points[a],item.points[b],normal,color);}\n  }","if(item.points[a]&&item.points[b])line3(item.points[a],item.points[b],normal,color);}\n   if(viewNative){viewLayerNativeStats.wireVertices+=(data.length-viewWireStart)/7;if(viewNativeAlpha<1)viewDeferredWires.push(data.splice(viewWireStart));}\n  }"],["const sh01OpaqueFaces=skinPolygons.filter(f=>!f.sh01ClearLake),sh01LakeFaces=skinPolygons.filter(f=>f.sh01ClearLake);","const sh01OpaqueFaces=skinPolygons.filter(f=>!f.sh01ClearLake&&!f.viewNativeTranslucent),sh01LakeFaces=skinPolygons.filter(f=>f.sh01ClearLake||f.viewNativeTranslucent);"],["if(face.puppetUV?.length===3){for(let j=0;j<3;j++){const p=face.v[j],uv=face.puppetUV[j];v(p[0],p[1],p[2],uv[0],uv[1],-1,1);}continue;}","if((face.sh01ClearLake||face.viewNativeTranslucent)&&sh01WaterStart===null)sh01WaterStart=data.length/7;\n   if(face.puppetUV?.length===3){for(let j=0;j<3;j++){const p=face.v[j],uv=face.puppetUV[j];v(p[0],p[1],p[2],uv[0],uv[1],-1,Number.isFinite(face.a)?face.a:1);}continue;}"],["const floats=new Float32Array(data);","if(viewDeferredWires.length){if(sh01WaterStart===null)sh01WaterStart=data.length/7;for(const wire of viewDeferredWires)for(const value of wire)data.push(value);}\n  const floats=new Float32Array(data);"],["gl_FragColor=vec4(rgb,1.0);","gl_FragColor=vec4(rgb,v_col.a);"],["alpha:face.sh01ClearLake?.27:1,","alpha:face.viewNativeTranslucent?face.a:face.sh01ClearLake?.27:1,"],["if(item.skin||cutPercent>0&&i<Math.floor(strokes.length*cutPercent/101))continue;const edges=","if(item.skin||cutPercent>0&&i<Math.floor(strokes.length*cutPercent/101))continue;const nativeItem=item!==drawing;if(nativeItem&&!viewLayerFlags.whole)continue;c.globalAlpha=nativeItem?viewLayerFlags.opacity/100:1;const edges="],["Math.max(1,strokeWidth(item)*h*.8));}\n  if(skinPolygons.length){","Math.max(1,strokeWidth(item)*h*.8));}c.globalAlpha=1;\n  if(skinPolygons.length){"]]);

// VIEW-LAYERS01c1a: expose read-only true motion frames from the existing solver.
patch('joint-d07f.js',[["function pose(parts,entry,time){","function describeMotionFrames(parts,entry,time){\n if(!Array.isArray(parts)||!entry||!Number.isFinite(time))return {ok:false,reason:'input'};\n const settings=applyRigOverrides(parts,entry.rigOverrides,normalizeRigOverrides);\n if(!settings.ok)return settings;\n const tracks=sanitizeTracks(entry.jointTracks),mechanisms=sampleMechanismTracks(entry.mechanismTracks,time,sample);\n if(!mechanisms.ok)return mechanisms;\n const result=poseHierarchy(settings.parts,[...tracks.map(t=>({partId:t.partId,axis:t.axis,deg:sample(t,time)})),...mechanisms.channels],rotate,time,true);\n return result.ok?{ok:true,motionFrames:result.motionFrames}:result;\n}\nfunction pose(parts,entry,time){"],["version:'D07f',sanitizeTracks,normalizeMechanismTracks,normalizeRigOverrides,","version:'D07f',describeMotionFrames,sanitizeTracks,normalizeMechanismTracks,normalizeRigOverrides,"]]);
{
 const window={};vm.runInNewContext(fs.readFileSync(dir+'joint-d07f.js','utf8'),{window});
 const engine=window.AstralJointD07f;
 const parts=[{sourceId:'motor',jointRig:{id:'m',parent:null,pivotIndex:0},points:[[0,0,0],[1,0,0]]},{sourceId:'arm',jointRig:{id:'a',parent:'m',pivotIndex:0,slideLimits:{x:[0,.4]}},points:[[1,0,0],[1,1,0]]}];
 const entry={mechanismTracks:[{partId:'motor',kind:'spin',axis:'z',rate:90},{partId:'arm',kind:'slide',axis:'x',keys:[{t:0,distance:0},{t:2,distance:1}]}],rigOverrides:[{partId:'arm',pivotIndex:1,limits:{x:[-30,60]},slideLimits:{x:[0,.4]}}]};
 const before=JSON.stringify(parts),r=engine.describeMotionFrames(parts,entry,1);assert.ok(r.ok,r.reason);
 const arm=r.motionFrames.find(f=>f.sourceId==='arm'),near=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-8,JSON.stringify([a,b])));
 near(arm.axes.find(a=>a.kind==='slide').direction,[0,1,0]);assert.equal(arm.axes.find(a=>a.kind==='slide').value,.4);assert.equal(arm.pivotIndex,1);
 assert.equal(JSON.stringify(parts),before);
 const copy=JSON.parse(before);assert.ok(engine.pose(copy,entry,1).ok);near(arm.pivot,copy[1].points[1]);
 assert.equal(engine.describeMotionFrames(parts,{...entry,rigOverrides:[{partId:'missing',pivotIndex:0}]},1).ok,false);
 assert.equal(JSON.stringify(parts),before);
 console.log('VIEW-LAYERS01c1a D07f generated adapter PASS scene override, clamp, true moving pivot and read-only frame');
}

 
// VIEW-LAYERS01c1b3: draw the actual native solver's XYZ axes and limits.
// No saved strokes, extra canvas, clock, pointer ownership or production change.
import {jointMotionGeometry,verifyJointMotionGeometry} from './view-layers01.mjs';
function viewMotionSamePoints(a,b){
 return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((p,i)=>Array.isArray(p)&&Array.isArray(b[i])&&p.length===3&&b[i].length===3&&p.every((v,k)=>Number.isFinite(v)&&Number.isFinite(b[i][k])&&Math.abs(v-b[i][k])<1e-7));
}
function viewMotionWorld(geometry,world){
 const point=p=>world(p.slice());
 const faces=geometry.faces.map(f=>({...f,v:f.v.map(point)}));
 const markers=geometry.markers.map(m=>{
  const origin=point(m.origin),axisEnd=point(m.axisEnd),d=axisEnd.map((v,k)=>v-origin[k]),n=Math.hypot(...d);
  return {...m,origin,axisEnd,direction:n>1e-10?d.map(v=>v/n):[0,0,0],limitPoints:m.limitPoints.map(point),currentPoint:m.currentPoint?point(m.currentPoint):null};
 });
 if(!faces.every(f=>f.v.every(p=>p.every(Number.isFinite)))||!markers.every(m=>m.origin.every(Number.isFinite)))return {faces:[],markers:[]};
 return {faces,markers};
}
function viewMotionCollect(parts,activeIds,cache,describe,build,same,world){
 const faces=[],markers=[],groups=new Map();
 for(const p of parts||[]){
  if(typeof p?._n3!=='string'||!p.jointRig||typeof p.sourceId!=='string')continue;
  if(!groups.has(p._n3))groups.set(p._n3,[]);
  groups.get(p._n3).push(p);
 }
 const active=new Set(activeIds||[]);
 for(const [group,ps] of groups){
  let geometry;
  if(active.has('group:'+group)){
   const record=cache?.get(group);
   if(!record)continue;
   const bySource=new Map(ps.map(p=>[p.sourceId,p]));
   // Post-constraint / maintenance transforms must not leave misleading axes.
   if(!record.expected.every(e=>same(bySource.get(e.sourceId)?.points,e.points)))continue;
   geometry=world(build(record.frames),record.world);
  }else{
   const result=describe(ps,{},0);
   if(!result?.ok)continue;
   geometry=build(result.motionFrames);
  }
  for(const f of geometry.faces)faces.push(f);
  for(const m of geometry.markers)markers.push(m);
 }
 return {faces,markers};
}
{
 const tested=verifyJointMotionGeometry();
 assert.equal(tested.markers,3);
 const parts=[{_n3:'g',sourceId:'arm',jointRig:{id:'arm',parent:null,pivotIndex:0},points:[[1,2,3]]}];
 const frames=[{sourceId:'arm',jointId:'arm',pivot:[0,0,0],angularOrigin:[0,0,0],axes:[{axis:'x',kind:'slide',space:'local',direction:[1,0,0],range:[0,2],value:0}]}];
 const describe=()=>({ok:true,motionFrames:frames});
 const cache=new Map([['g',{frames,expected:[{sourceId:'arm',points:[[1,2,3]]}],world:p=>[1-p[1],2+p[0],3+p[2]]}]]);
 const collected=viewMotionCollect(parts,['group:g'],cache,describe,jointMotionGeometry,viewMotionSamePoints,viewMotionWorld);
 assert.equal(collected.markers.length,1);assert.deepEqual(collected.markers[0].origin,[1,2,3]);assert.deepEqual(collected.markers[0].limitPoints,[[1,2,3],[1,4,3]]);
 assert.equal(viewMotionCollect(parts,['group:g'],null,describe,jointMotionGeometry,viewMotionSamePoints,viewMotionWorld).markers.length,0);
 assert.equal(viewMotionCollect([{...parts[0],points:[[9,2,3]]}],['group:g'],cache,describe,jointMotionGeometry,viewMotionSamePoints,viewMotionWorld).markers.length,0);
 assert.equal(viewMotionCollect(parts,[],null,describe,jointMotionGeometry,viewMotionSamePoints,viewMotionWorld).markers.length,1);
 console.log('VIEW-LAYERS01c1b XYZ geometry, declared bounds, world transform and stale-frame rejection PASS');
}

patch('02cz-3d.js',[["var viewLayerFlags={bones:false,joints:false,magnets:false,whole:true,opacity:100},","var viewLayerFlags={bones:false,joints:false,magnets:false,motionAxes:false,whole:true,opacity:100},viewMotionCache=null,viewMotionGeometry={faces:[],markers:[]},\n"],["window.AstralViewLayers01=Object.freeze({","__VIEW_MOTION_GEOMETRY_SOURCE__\nfunction viewMotionSamePoints(a,b){\n return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((p,i)=>Array.isArray(p)&&Array.isArray(b[i])&&p.length===3&&b[i].length===3&&p.every((v,k)=>Number.isFinite(v)&&Number.isFinite(b[i][k])&&Math.abs(v-b[i][k])<1e-7));\n}\nfunction viewMotionWorld(geometry,world){\n const point=p=>world(p.slice());\n const faces=geometry.faces.map(f=>({...f,v:f.v.map(point)}));\n const markers=geometry.markers.map(m=>{\n  const origin=point(m.origin),axisEnd=point(m.axisEnd),d=axisEnd.map((v,k)=>v-origin[k]),n=Math.hypot(...d);\n  return {...m,origin,axisEnd,direction:n>1e-10?d.map(v=>v/n):[0,0,0],limitPoints:m.limitPoints.map(point),currentPoint:m.currentPoint?point(m.currentPoint):null};\n });\n if(!faces.every(f=>f.v.every(p=>p.every(Number.isFinite)))||!markers.every(m=>m.origin.every(Number.isFinite)))return {faces:[],markers:[]};\n return {faces,markers};\n}\nfunction viewMotionCollect(parts,activeIds,cache,describe,build,same,world){\n const faces=[],markers=[],groups=new Map();\n for(const p of parts||[]){\n  if(typeof p?._n3!=='string'||!p.jointRig||typeof p.sourceId!=='string')continue;\n  if(!groups.has(p._n3))groups.set(p._n3,[]);\n  groups.get(p._n3).push(p);\n }\n const active=new Set(activeIds||[]);\n for(const [group,ps] of groups){\n  let geometry;\n  if(active.has('group:'+group)){\n   const record=cache?.get(group);\n   if(!record)continue;\n   const bySource=new Map(ps.map(p=>[p.sourceId,p]));\n   // Post-constraint / maintenance transforms must not leave misleading axes.\n   if(!record.expected.every(e=>same(bySource.get(e.sourceId)?.points,e.points)))continue;\n   geometry=world(build(record.frames),record.world);\n  }else{\n   const result=describe(ps,{},0);\n   if(!result?.ok)continue;\n   geometry=build(result.motionFrames);\n  }\n  for(const f of geometry.faces)faces.push(f);\n  for(const m of geometry.markers)markers.push(m);\n }\n return {faces,markers};\n}\nwindow.AstralViewLayers01=Object.freeze({\n  motionStatus:()=>({markers:viewMotionGeometry.markers.length,faces:viewMotionGeometry.faces.length}),\n  motionMarkers:()=>JSON.parse(JSON.stringify(viewMotionGeometry.markers)),"],["viewLayerFlags={bones:next.bones,joints:next.joints,magnets:next.magnets,whole:next.whole,opacity:next.opacity};buildGeometry();schedule();return true;","if(next.motionAxes!==undefined&&typeof next.motionAxes!=='boolean')return false;\n   const motionChanged=!!next.motionAxes!==viewLayerFlags.motionAxes;\n   viewLayerFlags={bones:next.bones,joints:next.joints,magnets:next.magnets,motionAxes:!!next.motionAxes,whole:next.whole,opacity:next.opacity};\n   if(!viewLayerFlags.motionAxes)viewMotionCache=null;\n   if(motionChanged&&viewLayerFlags.motionAxes&&window.AstralAnimationBridge?.status?.().kind==='animate')window.AstralAnimator?.refreshViewLayers?.();\n   buildGeometry();schedule();return true;"],["function buildGeometryNative(){","function buildGeometryNative(){\n  viewMotionGeometry={faces:[],markers:[]};"],["skinPolygons.push(...viewLayerGeometry.faces);","skinPolygons.push(...viewLayerGeometry.faces);\n  if(viewLayerFlags.motionAxes&&window.AstralJointD07f?.describeMotionFrames){\n   const bridgeStatus=window.AstralAnimationBridge?.status?.();\n   viewMotionGeometry=viewMotionCollect(b2Visual,bridgeStatus?.active?bridgeStatus.ids:[],viewMotionCache,window.AstralJointD07f.describeMotionFrames,jointMotionGeometry,viewMotionSamePoints,viewMotionWorld);\n   for(const f of viewMotionGeometry.faces)skinPolygons.push(f);\n  }"],["function restore(redraw=true){\n    dynamic.clear();","function restore(redraw=true){\n    viewMotionCache=null;\n    dynamic.clear();"],["const d17s=validEntries.some(e=>e.circusOrbit===true);","viewMotionCache=viewLayerFlags?.motionAxes?new Map():null;\n    const d17s=validEntries.some(e=>e.circusOrbit===true);"],["window.AstralJointD07f?.pose?.(parts,entry,actorTime);","const viewMotionGroup=parts[0]?._n3;\n      const viewMotionResult=viewMotionCache&&typeof viewMotionGroup==='string'&&parts.some(p=>p.jointRig)?window.AstralJointD07f?.describeMotionFrames?.(parts,entry,actorTime):null;\n      window.AstralJointD07f?.pose?.(parts,entry,actorTime);\n      const viewMotionPosed=viewMotionResult?.ok?parts.map(p=>({sourceId:p.sourceId,points:p.points.map(q=>q.slice())})):null;"],["for(const [partIndex,p] of parts.entries()){\n        const idx=p._astralIndex;","const viewWorldPoint=q=>rigidWorld?rigidWorld(q):dragonTransform?dragonTransform(q):routeTransform?routeTransform(q):entry.clip==='orbit'?window.AstralCity.orbit(positionPoint(q,pivot,pose),orbitCenter,seconds,entry.motion):positionPoint([q[0]+dx,q[1]+raise,q[2]],pivot,pose);\n      if(viewMotionPosed&&!groundFrame&&viewMotionPosed.every((p,i)=>viewMotionSamePoints(p.points,parts[i].points))){\n       viewMotionCache.set(viewMotionGroup,{frames:viewMotionResult.motionFrames,expected:viewMotionPosed.map(p=>({sourceId:p.sourceId,points:p.points.map(viewWorldPoint)})),world:viewWorldPoint});\n      }\n      for(const [partIndex,p] of parts.entries()){\n        const idx=p._astralIndex;"],["strokes[idx].points=groundFrame?.[partIndex]??p.points.map(q=>\n          rigidWorld?rigidWorld(q):dragonTransform?dragonTransform(q):routeTransform?routeTransform(q):entry.clip==='orbit'?window.AstralCity.orbit(positionPoint(q,pivot,pose),orbitCenter,seconds,entry.motion):\n          positionPoint([q[0]+dx,q[1]+raise,q[2]],pivot,pose));","strokes[idx].points=groundFrame?.[partIndex]??p.points.map(viewWorldPoint);"]].map(([a,b])=>[a,b.replace('__VIEW_MOTION_GEOMETRY_SOURCE__',()=>jointMotionGeometry.toString())]));
patch('ui01c.js',[["['joints','Nivelet','Joints'],['magnets'","['joints','Nivelet','Joints'],['motionAxes','Nivelakselit ja liikerajat','Joint axes and limits'],['magnets'"],["api.set({bones:false,joints:false,magnets:false,whole:true,opacity:100});","api.set({bones:false,joints:false,magnets:false,motionAxes:false,whole:true,opacity:100});"],["area.append(hint);list.append(area);","area.append(hint);area.append(el('p',null,tr('X punainen, Y vihreä, Z sininen. Rajaton pyöriminen näkyy ympyränä.','X red, Y green, Z blue. Unlimited rotation is shown as a circle.')));list.append(area);"]]);
patch('animator-d05a.js',[["previewAt:t2=>{stop();t=t2;redraw();},","previewAt:t2=>{stop();t=t2;redraw();},refreshViewLayers:()=>{if(!enabled||panelMode==='explode')return false;redraw();return true;},"]]);


// VIEW-LAYERS01d1: extract the existing radial explosion math unchanged.
// Both legacy editor and render-only display use the same offsets.
function explosionOffsets(centers,percent){
 if(!Array.isArray(centers)||!centers.length||!Number.isFinite(percent)||percent<0||percent>100||!centers.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)))return null;
 const overall=[0,1,2].map(i=>centers.reduce((sum,p)=>sum+p[i],0)/centers.length);
 const span=Math.max(.1,...centers.map(c=>Math.hypot(...c.map((v,i)=>v-overall[i]))));
 const magnitude=span*1.35*percent/100;
 return centers.map((c,k)=>{
  const vector=c.map((v,i)=>v-overall[i]);let length=Math.hypot(...vector);
  if(length<1e-7){const a=k*2.3999632297;vector[0]=Math.cos(a);vector[1]=Math.sin(a);vector[2]=(k%3-1)*.4;length=Math.hypot(...vector);}
  return vector.map(n=>magnitude*n/length);
 });
}
function explosionDisplay(parts,percent,offsets,groupFilter=null){
 const unchanged=()=>({parts,offsets:new Map(),groups:0,shifted:0});
 if(!Array.isArray(parts)||!Number.isFinite(percent)||percent<=0||percent>100)return unchanged();
 const groups=new Map(),finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 for(const [index,p] of parts.entries()){
  if(!p||!Array.isArray(p.points)||!p.points.length||!p.points.every(finite))continue;
  const key=typeof p._n3==='string'&&p._n3?'group:'+p._n3:null;
  if(!key||groupFilter!==null&&p._n3!==groupFilter)continue;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(index);
 }
 const result=parts.slice(),moved=new Map();let count=0;
 for(const indices of groups.values()){
  if(indices.length<2)continue;
  const centers=indices.map(index=>[0,1,2].map(k=>parts[index].points.reduce((s,p)=>s+p[k],0)/parts[index].points.length));
  const shifts=offsets(centers,percent);if(!shifts)continue;
  count++;
  indices.forEach((index,k)=>{
   const p=parts[index],offset=shifts[k];moved.set(index,offset);
   result[index]={...p,points:p.points.map(q=>q.map((v,j)=>+(v+offset[j]).toFixed(8)))};
  });
 }
 return {parts:result,offsets:moved,groups:count,shifted:moved.size};
}
{
 const sample=[{"_n3":"a","sourceId":"first","points":[[0,0,0],[1,0,0]]},{"_n3":"a","sourceId":"second","points":[[2,0,0],[3,0,0]]},{"_n3":"b","sourceId":"unrelated","points":[[5,1,1]]}];
 const before=JSON.stringify(sample),half=explosionDisplay(sample,50,explosionOffsets),full=explosionDisplay(sample,100,explosionOffsets);
 assert.equal(half.shifted,2);assert.equal(half.groups,1);assert.equal(half.parts[2],sample[2]);
 assert.equal(explosionDisplay(sample,0,explosionOffsets).parts,sample);
 assert.ok(Math.abs(half.parts[0].points[0][0]*2-full.parts[0].points[0][0])<1e-8);
 assert.equal(JSON.stringify(sample),before);
 assert.ok(explosionOffsets([[0,0,0],[0,0,0]],100).flat().every(Number.isFinite));
 assert.equal(explosionOffsets([[0,0,0]],101),null);
 assert.deepEqual(explosionOffsets([[0,0,0],[2,0,0]],100),[[-1.35,0,0],[1.35,0,0]]);
 console.log('VIEW-LAYERS01d1 PASS shared legacy radial offsets, immutable XYZ display copies, zero and coincident centers');
}
patch('02cz-3d.js',[
 ['function explode(id,percent,actorPlacement){',explosionOffsets.toString()+'\n'+explosionDisplay.toString()+'\nfunction explode(id,percent,actorPlacement){'],
 ["const overall=center(groupData.map(g=>g.c));\n    const span=Math.max(.1,...groupData.map(g=>distance(g.c,overall)));\n    const magnitude=span*1.35*percent/100;\n    groupData.forEach((g,k)=>{\n      const vector=g.c.map((x,i)=>x-overall[i]);\n      let length=Math.hypot(...vector);\n      if(length<1e-7){const a=k*2.3999632297;vector[0]=Math.cos(a);vector[1]=Math.sin(a);vector[2]=(k%3-1)*.4;length=Math.hypot(...vector);}\n      const offset=vector.map(n=>magnitude*n/length);","const shifts=explosionOffsets(groupData.map(g=>g.c),percent);\n    if(!shifts)return {ok:false,reason:'geometry'};\n    groupData.forEach((g,k)=>{\n      const offset=shifts[k];"]
]);


// VIEW-LAYERS01d2: render-only explosion slider shares the old offsets and current posed XYZ.
// Motion frames are shifted per native part only AFTER the existing world transform.
function viewExplosionShiftedMotion(frames,group,build,world,transform,offsets){
 if(!offsets?.size)return transform?world(build(frames),transform):build(frames);
 const faces=[],markers=[];
 for(const frame of frames){
  const shift=offsets.get(group+'\0'+frame.sourceId);
  let geom=build([frame]);
  if(transform)geom=world(geom,transform);
  if(shift)geom=world(geom,p=>p.map((v,k)=>v+shift[k]));
  for(const f of geom.faces)faces.push(f);
  for(const m of geom.markers)markers.push(m);
 }
 return {faces,markers};
}
{
 const frame={sourceId:'arm',jointId:'a',pivot:[0,0,0],angularOrigin:[0,0,0],axes:[{axis:'x',kind:'slide',space:'local',direction:[1,0,0],range:[0,2],value:1}]};
 const result=viewExplosionShiftedMotion([frame],'g',jointMotionGeometry,viewMotionWorld,p=>[1-p[1],2+p[0],3+p[2]],new Map([['g\0arm',[4,5,6]]]));
 assert.equal(result.markers.length,1);assert.deepEqual(result.markers[0].origin,[5,6,9]);assert.deepEqual(result.markers[0].currentPoint,[5,7,9]);assert.deepEqual(result.markers[0].limitPoints,[[5,6,9],[5,8,9]]);
 console.log('VIEW-LAYERS01d2 PASS shifted motion geometry after actual world transform');
}
patch('02cz-3d.js',[["window.AstralAnimationBridge=Object.freeze({","window.AstralAnimationBridge=Object.freeze({\n    displayExplosion:(parts,pct)=>explosionDisplay(parts,pct,explosionOffsets),"],["motionAxes:false,whole:true,opacity:100},viewMotionCache=null","motionAxes:false,explosion:0,whole:true,opacity:100},viewExplosion={parts:[],offsets:new Map(),groups:0,shifted:0},viewMotionCache=null"],["window.AstralViewLayers01=Object.freeze({","function viewExplosionShiftedMotion(frames,group,build,world,transform,offsets){\n if(!offsets?.size)return transform?world(build(frames),transform):build(frames);\n const faces=[],markers=[];\n for(const frame of frames){\n  const shift=offsets.get(group+'\\0'+frame.sourceId);\n  let geom=build([frame]);\n  if(transform)geom=world(geom,transform);\n  if(shift)geom=world(geom,p=>p.map((v,k)=>v+shift[k]));\n  for(const f of geom.faces)faces.push(f);\n  for(const m of geom.markers)markers.push(m);\n }\n return {faces,markers};\n}\nwindow.AstralViewLayers01=Object.freeze({\n  explosionStatus:()=>({percent:viewLayerFlags.explosion,groups:viewExplosion.groups,shifted:viewExplosion.shifted}),"],["const motionChanged=!!next.motionAxes!==viewLayerFlags.motionAxes;","const explosion=next.explosion===undefined?viewLayerFlags.explosion:next.explosion;\n   if(!Number.isInteger(explosion)||explosion<0||explosion>100)return false;\n   const motionChanged=!!next.motionAxes!==viewLayerFlags.motionAxes;"],["motionAxes:!!next.motionAxes,whole:next.whole","motionAxes:!!next.motionAxes,explosion,whole:next.whole"],["const b2Visual=","const assembledVisual="],["const firstSkin=Math.floor(strokes.length*cutPercent/101);","viewExplosion=window.AstralAnimationBridge?.displayExplosion?.(assembledVisual,viewLayerFlags.explosion)||{parts:assembledVisual,offsets:new Map(),groups:0,shifted:0};\n  const b2Visual=viewExplosion.parts;\n  const firstSkin=Math.floor(strokes.length*cutPercent/101);"],["function viewMotionCollect(parts,activeIds,cache,describe,build,same,world){","function viewMotionCollect(parts,activeIds,cache,describe,build,same,world,offsets){"],["geometry=world(build(record.frames),record.world);","geometry=viewExplosionShiftedMotion(record.frames,group,build,world,record.world,offsets);"],["geometry=build(result.motionFrames);","geometry=viewExplosionShiftedMotion(result.motionFrames,group,build,world,null,offsets);"],["viewMotionGeometry=viewMotionCollect(b2Visual,bridgeStatus?.active?bridgeStatus.ids:[],viewMotionCache,window.AstralJointD07f.describeMotionFrames,jointMotionGeometry,viewMotionSamePoints,viewMotionWorld);","const offsets=new Map();for(const [i,shift] of viewExplosion.offsets){const p=assembledVisual[i];if(typeof p?._n3==='string'&&typeof p.sourceId==='string')offsets.set(p._n3+'\\0'+p.sourceId,shift);}\n   viewMotionGeometry=viewMotionCollect(assembledVisual,bridgeStatus?.active?bridgeStatus.ids:[],viewMotionCache,window.AstralJointD07f.describeMotionFrames,jointMotionGeometry,viewMotionSamePoints,viewMotionWorld,offsets);"]]);

// VIEW-LAYERS01d2-fix: use the actual generated software draw loop, retaining
// the previous renderer's complete ordinary expression and drawing preview.
{
 const file=dir+'02cz-3d.js',source=fs.readFileSync(file,'utf8');
 const start=source.indexOf('function drawSoftware(');
 assert.ok(start>=0,'software renderer exists');
 const tail=source.slice(start);
 const end=tail.indexOf('function schedule(');
 assert.ok(end>0,'software renderer bounds');
 const segment=tail.slice(0,end);
 const matches=[...segment.matchAll(/for\(const \[i,item\] of ([^\n]*?)\.entries\(\)\)\{/g)];
 assert.equal(matches.length,1,'unique software XYZ draw loop');
 const match=matches[0],expr=match[1],join=expr.lastIndexOf('.concat(');
 assert.ok(join>0,'software drawing preview concat');
 const base=expr.slice(0,join),suffix=expr.slice(join);
 const next='for(const [i,item] of (viewLayerFlags.explosion>0?viewExplosion.parts:('+base+'))'+suffix+'.entries()){';
 const changed=segment.slice(0,match.index)+next+segment.slice(match.index+match[0].length);
 const output=source.slice(0,start)+changed+tail.slice(end);
 new vm.Script(output);fs.writeFileSync(file,output);
 console.log('VIEW-LAYERS01d2-fix PASS shared software XYZ list and ordinary fallback preserved');
}

patch('ui01c.js',[["area.append(opacityLabel,range);","area.append(opacityLabel,range);\n const explodeLabel=el('label',null,tr('Räjäytys','Exploded view')+' '+initial.explosion+' %');explodeLabel.htmlFor='menu-core02-explosion';\n const explode=el('input','menu-core02-explosion');explode.type='range';explode.min='0';explode.max='100';explode.step='1';explode.value=String(initial.explosion);explode.style.cssText='width:100%;min-height:44px';\n explode.oninput=()=>{explodeLabel.textContent=tr('Räjäytys','Exploded view')+' '+explode.value+' %';};\n explode.onchange=()=>{if(!api.set({...api.state(),explosion:Number(explode.value)}))explode.value=String(api.state().explosion);explodeLabel.textContent=tr('Räjäytys','Exploded view')+' '+explode.value+' %';};\n area.append(explodeLabel,explode);"],["magnets:false,motionAxes:false,whole:true,opacity:100});","magnets:false,motionAxes:false,explosion:0,whole:true,opacity:100});"],["range.value='100';opacityLabel.textContent=tr('Peittävyys','Opacity')+' 100 %';","range.value='100';opacityLabel.textContent=tr('Peittävyys','Opacity')+' 100 %';explode.value='0';explodeLabel.textContent=tr('Räjäytys','Exploded view')+' 0 %';"]]);


// VIEW-LAYERS01d3: verified parent and explicit magnetic references only.
// No invented force, gear ratio, joint or cross-instance relation.
function explosionDependencyGeometry(parts, moved, readAnchors, options={}){
 const faces=[],links=[],pending=[],groups=new Map(),uids=new Map();
 const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 const avg=ps=>[0,1,2].map(k=>ps.reduce((s,p)=>s+p[k],0)/ps.length);
 const sub=(a,b)=>a.map((v,k)=>v-b[k]),add=(a,b)=>a.map((v,k)=>v+b[k]),mul=(a,n)=>a.map(v=>v*n),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>{const n=Math.hypot(...a);return n>1e-9?mul(a,1/n):null;};
 const insert=(m,key,value)=>{if(m.has(key))m.set(key,null);else m.set(key,value);};
 for(const [index,p] of (parts||[]).entries()){
  if(!Array.isArray(p?.points)||!p.points.length||!p.points.every(valid))continue;
  const r={p,index,center:avg(p.points)};
  if(typeof p._b13cUID==='string')insert(uids,p._b13cUID,r);
  if(typeof p._n3==='string'&&typeof p.jointRig?.id==='string'){
   if(!groups.has(p._n3))groups.set(p._n3,new Map());
   insert(groups.get(p._n3),p.jointRig.id,r);
  }
 }
 const arrow=(from,to,c)=>{
  const d=sub(to,from),len=Math.hypot(...d),u=unit(d);if(!u)return;
  const w=Math.min(.008,len*.045),side=mul(unit(cross(u,Math.abs(u[1])<.9?[0,1,0]:[1,0,0])),w),up=cross(u,side);
  const tipBase=add(to,mul(u,-Math.min(.045,len*.3)));
  const ring=[side,up,mul(side,-1),mul(up,-1)];
  for(let i=0;i<4;i++){const j=(i+1)%4;const a=add(from,ring[i]),b=add(from,ring[j]),c1=add(tipBase,ring[i]),d1=add(tipBase,ring[j]);faces.push({v:[a,b,c1],c,a:1},{v:[b,d1,c1],c,a:1},{v:[to,add(tipBase,mul(ring[i],2.7)),add(tipBase,mul(ring[j],2.7))],c,a:1});}
 };
 const edge=(from,to,kind,a,b,extra={})=>{
  if(!valid(a)||!valid(b)||from.index===to.index||!moved?.has(from.index)&&!moved?.has(to.index))return;
  if(options.kind&&options.kind!=='all'&&kind!==options.kind)return;
  pending.push({from:from.index,to:to.index,link:{kind,from:from.p.sourceId||from.p._b13cUID||null,to:to.p.sourceId||to.p._b13cUID||null,fromGroup:from.p._n3||null,toGroup:to.p._n3||null,start:a.slice(),end:b.slice(),...extra}});
 };
 for(const [group,items] of groups)for(const child of items.values()){
  if(!child)continue;
  const rig=child.p.jointRig,parent=items.get(rig.parent);
  if(!parent)continue;
  const parentPivot=parent.p.points[parent.p.jointRig.pivotIndex],childPivot=child.p.points[rig.pivotIndex];
  if(valid(parentPivot)&&valid(childPivot))edge(parent,child,'structure',parentPivot,childPivot,{parentJoint:parent.p.jointRig.id,childJoint:rig.id});
 }
 const resolve=(record,ref)=>{
  if(ref.kind==='canonical'&&typeof readAnchors==='function')return (readAnchors(record.p)||[]).find(a=>a.role===ref.role)?.point;
  if(Number.isInteger(ref.vertex))return record.p.points[ref.vertex];
  if(Number.isInteger(ref.segment)&&Number.isFinite(ref.t)&&ref.t>=0&&ref.t<=1){
   const a=record.p.points[ref.segment],b=record.p.points[ref.segment+1];
   if(valid(a)&&valid(b))return a.map((v,k)=>v+(b[k]-v)*ref.t);
  }
  return null;
 };
 for(const [index,p] of (parts||[]).entries()){
  if(!p?._b13cLink||!Array.isArray(p.points)||!p.points.length||!p.points.every(valid))continue;
  const child={p,index,center:avg(p.points)};
  for(const name of ['A','B']){
   const ref=p._b13cLink[name],target=typeof ref?.uid==='string'?uids.get(ref.uid):null;
   if(!target)continue;
   const point=resolve(target,ref);
   if(valid(point))edge(target,child,'magnet',point,child.center,{role:name});
  }
 }
 // Breadth-limited incident edges, using real native part indices only.
 const depth=options.depth||'all';
 let reachable=null;
 if(depth!=='all'){
  if(!Number.isInteger(options.selected)||options.selected<0)return {faces,links};
  reachable=new Set([options.selected]);
  const max=depth==='one'?1:2;
  for(let i=0;i<max-1;i++){
   const next=new Set(reachable);
   for(const e of pending)if(reachable.has(e.from)||reachable.has(e.to)){next.add(e.from);next.add(e.to);}
   reachable=next;
  }
 }
 for(const e of pending){
  if(reachable&&!reachable.has(e.from)&&!reachable.has(e.to))continue;
  const link=e.link;links.push(link);
  arrow(link.start,link.end,link.kind==='magnet'?[.34,.66,1]:[.97,.80,.36]);
 }
 return {faces,links};
}
{
 const sample=[{"_n3":"one","sourceId":"root","_b13cUID":"u1","jointRig":{"id":"r","parent":null,"pivotIndex":0},"points":[[0,0,0],[0,1,0]]},{"_n3":"one","sourceId":"child","jointRig":{"id":"c","parent":"r","pivotIndex":0},"points":[[1,0,0]],"_b13cLink":{"A":{"uid":"u1","vertex":1}}},{"_n3":"two","sourceId":"unrelated","jointRig":{"id":"c","parent":"r","pivotIndex":0},"points":[[2,0,0]]}];
 const before=JSON.stringify(sample),moved=new Map([[0,[0,0,0]],[1,[0,0,0]]]);
 const result=explosionDependencyGeometry(sample,moved);
 assert.equal(result.links.length,2);assert.equal(result.faces.length,24);
 assert.deepEqual(result.links.map(x=>x.kind),['structure','magnet']);
 assert.deepEqual(result.links[0].start,[0,0,0]);assert.deepEqual(result.links[1].start,[0,1,0]);
 assert.equal(explosionDependencyGeometry(sample,new Map()).links.length,0);
 assert.equal(JSON.stringify(sample),before);
 console.log('VIEW-LAYERS01d3 PASS directed native hierarchy, explicit magnetic reference, no cross-group or fictitious relations');
}
patch('02cz-3d.js',[["motionAxes:false,explosion:0,whole:true,opacity:100},viewExplosion=","motionAxes:false,explosion:0,dependencies:false,whole:true,opacity:100},viewDependencyGeometry={faces:[],links:[]},viewExplosion="],["window.AstralViewLayers01=Object.freeze({","function explosionDependencyGeometry(parts, moved, readAnchors, options={}){\n const faces=[],links=[],pending=[],groups=new Map(),uids=new Map();\n const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);\n const avg=ps=>[0,1,2].map(k=>ps.reduce((s,p)=>s+p[k],0)/ps.length);\n const sub=(a,b)=>a.map((v,k)=>v-b[k]),add=(a,b)=>a.map((v,k)=>v+b[k]),mul=(a,n)=>a.map(v=>v*n),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];\n const unit=a=>{const n=Math.hypot(...a);return n>1e-9?mul(a,1/n):null;};\n const insert=(m,key,value)=>{if(m.has(key))m.set(key,null);else m.set(key,value);};\n for(const [index,p] of (parts||[]).entries()){\n  if(!Array.isArray(p?.points)||!p.points.length||!p.points.every(valid))continue;\n  const r={p,index,center:avg(p.points)};\n  if(typeof p._b13cUID==='string')insert(uids,p._b13cUID,r);\n  if(typeof p._n3==='string'&&typeof p.jointRig?.id==='string'){\n   if(!groups.has(p._n3))groups.set(p._n3,new Map());\n   insert(groups.get(p._n3),p.jointRig.id,r);\n  }\n }\n const arrow=(from,to,c)=>{\n  const d=sub(to,from),len=Math.hypot(...d),u=unit(d);if(!u)return;\n  const w=Math.min(.008,len*.045),side=mul(unit(cross(u,Math.abs(u[1])<.9?[0,1,0]:[1,0,0])),w),up=cross(u,side);\n  const tipBase=add(to,mul(u,-Math.min(.045,len*.3)));\n  const ring=[side,up,mul(side,-1),mul(up,-1)];\n  for(let i=0;i<4;i++){const j=(i+1)%4;const a=add(from,ring[i]),b=add(from,ring[j]),c1=add(tipBase,ring[i]),d1=add(tipBase,ring[j]);faces.push({v:[a,b,c1],c,a:1},{v:[b,d1,c1],c,a:1},{v:[to,add(tipBase,mul(ring[i],2.7)),add(tipBase,mul(ring[j],2.7))],c,a:1});}\n };\n const edge=(from,to,kind,a,b,extra={})=>{\n  if(!valid(a)||!valid(b)||from.index===to.index||!moved?.has(from.index)&&!moved?.has(to.index))return;\n  if(options.kind&&options.kind!=='all'&&kind!==options.kind)return;\n  pending.push({from:from.index,to:to.index,link:{kind,from:from.p.sourceId||from.p._b13cUID||null,to:to.p.sourceId||to.p._b13cUID||null,fromGroup:from.p._n3||null,toGroup:to.p._n3||null,start:a.slice(),end:b.slice(),...extra}});\n };\n for(const [group,items] of groups)for(const child of items.values()){\n  if(!child)continue;\n  const rig=child.p.jointRig,parent=items.get(rig.parent);\n  if(!parent)continue;\n  const parentPivot=parent.p.points[parent.p.jointRig.pivotIndex],childPivot=child.p.points[rig.pivotIndex];\n  if(valid(parentPivot)&&valid(childPivot))edge(parent,child,'structure',parentPivot,childPivot,{parentJoint:parent.p.jointRig.id,childJoint:rig.id});\n }\n const resolve=(record,ref)=>{\n  if(ref.kind==='canonical'&&typeof readAnchors==='function')return (readAnchors(record.p)||[]).find(a=>a.role===ref.role)?.point;\n  if(Number.isInteger(ref.vertex))return record.p.points[ref.vertex];\n  if(Number.isInteger(ref.segment)&&Number.isFinite(ref.t)&&ref.t>=0&&ref.t<=1){\n   const a=record.p.points[ref.segment],b=record.p.points[ref.segment+1];\n   if(valid(a)&&valid(b))return a.map((v,k)=>v+(b[k]-v)*ref.t);\n  }\n  return null;\n };\n for(const [index,p] of (parts||[]).entries()){\n  if(!p?._b13cLink||!Array.isArray(p.points)||!p.points.length||!p.points.every(valid))continue;\n  const child={p,index,center:avg(p.points)};\n  for(const name of ['A','B']){\n   const ref=p._b13cLink[name],target=typeof ref?.uid==='string'?uids.get(ref.uid):null;\n   if(!target)continue;\n   const point=resolve(target,ref);\n   if(valid(point))edge(target,child,'magnet',point,child.center,{role:name});\n  }\n }\n // Breadth-limited incident edges, using real native part indices only.\n const depth=options.depth||'all';\n let reachable=null;\n if(depth!=='all'){\n  if(!Number.isInteger(options.selected)||options.selected<0)return {faces,links};\n  reachable=new Set([options.selected]);\n  const max=depth==='one'?1:2;\n  for(let i=0;i<max-1;i++){\n   const next=new Set(reachable);\n   for(const e of pending)if(reachable.has(e.from)||reachable.has(e.to)){next.add(e.from);next.add(e.to);}\n   reachable=next;\n  }\n }\n for(const e of pending){\n  if(reachable&&!reachable.has(e.from)&&!reachable.has(e.to))continue;\n  const link=e.link;links.push(link);\n  arrow(link.start,link.end,link.kind==='magnet'?[.34,.66,1]:[.97,.80,.36]);\n }\n return {faces,links};\n}\nwindow.AstralViewLayers01=Object.freeze({\n  dependencyStatus:()=>({links:viewDependencyGeometry.links.length,faces:viewDependencyGeometry.faces.length}),\n  dependencyMarkers:()=>JSON.parse(JSON.stringify(viewDependencyGeometry.links)),"],["const explosion=next.explosion===undefined?viewLayerFlags.explosion:next.explosion;","const dependencies=next.dependencies===undefined?viewLayerFlags.dependencies:next.dependencies;\n   if(typeof dependencies!=='boolean')return false;\n   const explosion=next.explosion===undefined?viewLayerFlags.explosion:next.explosion;"],["motionAxes:!!next.motionAxes,explosion,whole:next.whole","motionAxes:!!next.motionAxes,explosion,dependencies,whole:next.whole"],["function buildGeometryNative(){\n  viewMotionGeometry={faces:[],markers:[]};","function buildGeometryNative(){\n  viewMotionGeometry={faces:[],markers:[]};viewDependencyGeometry={faces:[],links:[]};"],["skinPolygons.push(...viewLayerGeometry.faces);","skinPolygons.push(...viewLayerGeometry.faces);\n  if(viewLayerFlags.dependencies&&viewLayerFlags.explosion>0){viewDependencyGeometry=explosionDependencyGeometry(b2Visual,viewExplosion.offsets,b13c7DisplayAnchors);for(const f of viewDependencyGeometry.faces)skinPolygons.push(f);}"]]);
patch('ui01c.js',[["['motionAxes','Nivelakselit ja liikerajat','Joint axes and limits'],['magnets'","['motionAxes','Nivelakselit ja liikerajat','Joint axes and limits'],['dependencies','Räjäytyksen riippuvuudet','Exploded dependencies'],['magnets'"],["magnets:false,motionAxes:false,explosion:0,whole:true","magnets:false,motionAxes:false,explosion:0,dependencies:false,whole:true"],["area.append(explodeLabel,explode);","area.append(explodeLabel,explode);area.append(el('p',null,tr('Riippuvuusnuolet: kulta = hierarkia, sininen = magneettiliitos. Nuoli osoittaa riippuvaan osaan.','Dependency arrows: gold = hierarchy, blue = magnetic link. Arrows point to the dependent part.')));"]]);


// VIEW-LAYERS01d5: read-only scope and actual dependency filters.
{
 const part=(group,id,parent,x)=>({_n3:group,sourceId:group+id,jointRig:{id,parent,pivotIndex:0},points:[[x,0,0]]});
 const parts=[part('a','r',null,0),part('a','b','r',1),part('a','c','b',2),part('a','d','c',3),part('b','r',null,4),part('b','b','r',5)];
 parts[0]._b13cUID='root-a';parts[1]._b13cLink={A:{uid:'root-a',vertex:0}};
 const before=JSON.stringify(parts),view=explosionDisplay(parts,50,explosionOffsets,'a');
 assert.equal(view.shifted,4);assert.equal(view.groups,1);assert.equal(view.parts[4],parts[4]);assert.equal(explosionDisplay(parts,50,explosionOffsets,'').shifted,0);
 const calc=options=>explosionDependencyGeometry(view.parts,view.offsets,null,options).links;
 assert.equal(calc({kind:'structure'}).length,3);assert.equal(calc({kind:'magnet'}).length,1);
 assert.equal(calc({kind:'structure',depth:'one',selected:0}).length,1);
 assert.equal(calc({kind:'structure',depth:'two',selected:0}).length,2);
 assert.equal(calc({kind:'structure',depth:'one',selected:-1}).length,0);
 assert.equal(JSON.stringify(parts),before);
 console.log('VIEW-LAYERS01d5 PASS scope, native dependency kinds and direct/two-level incident traversal, no writes');
}
patch('02cz-3d.js',[["dependencies:false,whole:true,opacity:100},viewDependencyGeometry=","dependencies:false,dependencyKind:'all',dependencyDepth:'all',explosionScope:'all',whole:true,opacity:100},viewDependencyGeometry="],["displayExplosion:(parts,pct)=>explosionDisplay(parts,pct,explosionOffsets),","displayExplosion:(parts,pct,groupFilter)=>explosionDisplay(parts,pct,explosionOffsets,groupFilter),"],["const dependencies=next.dependencies===undefined?viewLayerFlags.dependencies:next.dependencies;","const dependencyKind=next.dependencyKind??viewLayerFlags.dependencyKind,dependencyDepth=next.dependencyDepth??viewLayerFlags.dependencyDepth,explosionScope=next.explosionScope??viewLayerFlags.explosionScope;\n   if(!['all','structure','magnet'].includes(dependencyKind)||!['all','one','two'].includes(dependencyDepth)||!['all','selected'].includes(explosionScope))return false;\n   const dependencies=next.dependencies===undefined?viewLayerFlags.dependencies:next.dependencies;"],["motionAxes:!!next.motionAxes,explosion,dependencies,whole:next.whole","motionAxes:!!next.motionAxes,explosion,dependencies,dependencyKind,dependencyDepth,explosionScope,whole:next.whole"],["viewExplosion=window.AstralAnimationBridge?.displayExplosion?.(assembledVisual,viewLayerFlags.explosion)","const viewSelectedPart=strokes[selectedObject],viewSelectedGroup=viewSelectedPart?._n3;\n  const viewExplosionGroup=viewLayerFlags.explosionScope==='selected'?(typeof viewSelectedGroup==='string'&&viewSelectedGroup?viewSelectedGroup:''):null;\n  viewExplosion=window.AstralAnimationBridge?.displayExplosion?.(assembledVisual,viewLayerFlags.explosion,viewExplosionGroup)"],["explosionDependencyGeometry(b2Visual,viewExplosion.offsets,b13c7DisplayAnchors);","explosionDependencyGeometry(b2Visual,viewExplosion.offsets,b13c7DisplayAnchors,{kind:viewLayerFlags.dependencyKind,depth:viewLayerFlags.dependencyDepth,selected:assembledVisual.findIndex(p=>p===viewSelectedPart||typeof viewSelectedPart?._b13cUID==='string'&&p?._b13cUID===viewSelectedPart._b13cUID||typeof viewSelectedPart?.sourceId==='string'&&p?.sourceId===viewSelectedPart.sourceId&&p?._n3===viewSelectedPart._n3)});"],["objects.addEventListener('change',()=>{selectedObject=Number(objects.value);","objects.addEventListener('change',()=>{selectedObject=Number(objects.value);if(viewLayerFlags?.explosion>0) {buildGeometry();schedule();}"]]);
patch('ui01c.js',[["area.append(explodeLabel,explode);","area.append(explodeLabel,explode);\n const viewSelect=(id,field,fi,english,options)=>{const label=el('label',null,tr(fi,english));label.htmlFor=id;const sel=el('select',id);sel.style.cssText='min-height:44px;width:100%';for(const [v,f,e] of options){const opt=el('option',null,tr(f,e));opt.value=v;sel.append(opt);}sel.value=initial[field];sel.onchange=()=>{if(!api.set({...api.state(),[field]:sel.value}))sel.value=api.state()[field];};area.append(label,sel);return sel;};\n const scopeSelect=viewSelect('menu-core02-explosion-scope','explosionScope','Räjäytyksen kohde','Explosion target',[['all','Koko työtila','Whole workspace'],['selected','Valittu kokoonpano','Selected assembly']]);\n const kindSelect=viewSelect('menu-core02-dependency-kind','dependencyKind','Riippuvuustyyppi','Dependency type',[['all','Kaikki määritellyt','All defined'],['structure','Rakenne ja nivelhierarkia','Structure and joint hierarchy'],['magnet','Magneettiliitokset','Magnetic links']]);\n const depthSelect=viewSelect('menu-core02-dependency-depth','dependencyDepth','Riippuvuuksien syvyys valitusta osasta','Dependency depth from selected part',[['all','Kaikki','All'],['one','Suorat','Direct'],['two','Kaksi tasoa','Two levels']]);\n area.append(el('p',null,tr('Valitse osa ennen kohderajausta. Ilman valittua kokoonpanoa rajattu räjäytys ei siirrä osia.','Select a part before limiting the target. Without a selected assembly, scoped explosion moves no parts.')));"],["dependencies:false,whole:true,opacity:100});","dependencies:false,dependencyKind:'all',dependencyDepth:'all',explosionScope:'all',whole:true,opacity:100});"],["explode.value='0';explodeLabel.textContent=","scopeSelect.value='all';kindSelect.value='all';depthSelect.value='all';explode.value='0';explodeLabel.textContent="]]);


// VIEW-LAYERS01e1: read-only planned route samples from the existing follower.
// Explicitly route-target only: no inferred part motion, collision or actual trace.
function describePlannedPath(entry,at){
 // This is the authored route reference, not a measured actor/part trajectory.
 // The existing follower owns interpolation, timing, duration and clamping.
 if(!hasRoute(entry))return null;
 const c=compile(entry.routeId),route=V()?.get?.(entry.routeId);
 if(!c||!route||!Number.isFinite(c.length)||c.length<=EPS)return null;
 const start=Number.isFinite(entry.start)?entry.start:0;
 const duration=Number.isFinite(entry.routeSeconds)?clamp(entry.routeSeconds,1,12):12;
 const end=start+duration;if(!Number.isFinite(end))return null;
 const timed=route.points.every(p=>Number.isFinite(p.at))&&!!sampleTimed(entry.routeId,0);
 const fractions=new Set(Array.from({length:65},(_,i)=>i/64));
 // Retain authored knots too, in particular the corners of a linear route.
 if(timed){const last=route.points.at(-1).at;for(const p of route.points)fractions.add(clamp(p.at/last,0,1));}
 else for(const row of c.table){if(row.u===1)fractions.add(clamp(row.arc/c.length,0,1));}
 const samples=[];
 for(const u of [...fractions].sort((a,b)=>a-b)){
  const time=start+duration*u,reference=frame(entry,time,[0,0,0],0);
  if(!reference||!valid(reference.target))return null;
  samples.push({time,point:reference.target.slice()});
 }
 // Preserve exact geometric knots for the drawn path. Marker time and point
 // must instead agree with the native D08b centisecond timeline.
 const firstTick=Math.ceil(start*100-1e-8),lastTick=Math.floor(end*100+1e-8);
 const markerSamples=samples.map(sample=>{
  const time=Math.max(firstTick,Math.min(lastTick,Math.round(sample.time*100)))/100;
  const reference=frame(entry,time,[0,0,0],0);
  return reference&&valid(reference.target)?{time,point:reference.target.slice()}:null;
 });
 if(markerSamples.some(x=>!x))return null;
 const now=Number.isFinite(at)?frame(entry,at,[0,0,0],0):null;
 return {kind:'planned',reference:'route-target',routeId:entry.routeId,start,end,timed:!!timed,samples,markerSamples,
  current:now&&valid(now.target)?{time:clamp(at,start,end),point:now.target.slice()}:null};
}
patch('route-follow-d07b.js',[["function renderPanel(parent,context){",describePlannedPath.toString()+"\nfunction renderPanel(parent,context){"],["sampleTimed,cleanPoseKeys,samplePoseKeys,cacheSize:","sampleTimed,cleanPoseKeys,samplePoseKeys,describePlannedPath,cacheSize:"]]);
{
 const xyz=[[0,0,0],[1,1,0],[2,1,2]],route={id:'route:fixture',interpolation:'linear',points:xyz.map((p,i)=>({id:'p'+i,xyz:p,at:[0,1,4][i]}))};
 const window={AstralRoutesD07a:{get:id=>id===route.id?route:null,coords:id=>id===route.id?route.points.map(p=>p.xyz.slice()):[]}},document={documentElement:{lang:'fi'}};
 vm.runInNewContext(fs.readFileSync(dir+'route-follow-d07b.js','utf8'),{window,document});
 const F=window.AstralRouteFollowerD07b,entry={id:'group:fixture',routeId:route.id,followRoute:true,start:2,routeSeconds:8};
 const before=JSON.stringify([route,entry]),trace=F.describePlannedPath(entry,4);
 assert.equal(trace.kind,'planned');assert.equal(trace.reference,'route-target');assert.equal(trace.timed,true);
 assert.equal(trace.start,2);assert.equal(trace.end,10);assert.ok(trace.samples.length<=129);
 const equal=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
 equal(trace.samples[0].point,xyz[0]);equal(trace.samples.at(-1).point,xyz[2]);equal(trace.current.point,xyz[1]);
 for(const x of trace.samples)equal(x.point,F.frame(entry,x.time,[0,0,0]).target);
 assert.ok(trace.samples.some(x=>Math.abs(x.time*100-Math.round(x.time*100))>1e-6));
 for(const x of trace.markerSamples){assert.ok(Math.abs(x.time*100-Math.round(x.time*100))<1e-8);equal(x.point,F.frame(entry,x.time,[0,0,0]).target);}
 assert.equal(trace.markerSamples.length,trace.samples.length);
 assert.ok(trace.samples.some(x=>x.time===4));assert.equal(JSON.stringify([route,entry]),before);
 assert.equal(F.describePlannedPath({...entry,followRoute:false},4),null);
 assert.equal(F.describePlannedPath({...entry,routeId:'missing'},4),null);
 for(const p of route.points)delete p.at;
 const untimed=F.describePlannedPath(entry,100);assert.equal(untimed.timed,false);equal(untimed.current.point,xyz[2]);
 assert.ok(untimed.samples.some(x=>Math.hypot(...x.point.map((v,i)=>v-xyz[1][i]))<1e-8));
 route.interpolation='smooth';const smooth=F.describePlannedPath(entry,5);
 for(const x of smooth.samples)equal(x.point,F.frame(entry,x.time,[0,0,0]).target);
 assert.equal(F.describePlannedPath(entry,NaN).current,null);
 console.log('VIEW-LAYERS01e1 PASS native planned route-target sampling, timed/untimed, knots, current time, no invented routes or source edits');
}


 // VIEW-LAYERS01e2a: native XYZ render-only planned route and shared guide identities.
function plannedRouteDisplayGeometry(records,selectedId,scope='selected'){
 const faces=[],markers=[],paths=[];
 const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 const add=(a,b)=>a.map((v,k)=>v+b[k]),sub=(a,b)=>a.map((v,k)=>v-b[k]),mul=(a,n)=>a.map(v=>v*n);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>{const n=Math.hypot(...a);return n>1e-9&&Number.isFinite(n)?mul(a,1/n):null;};
 const color=[.22,.95,.75],currentColor=[.97,.80,.36];
 const tube=(a,b,c,width=.003)=>{
  const u=unit(sub(b,a));if(!u)return;
  const v=mul(unit(cross(u,Math.abs(u[1])<.9?[0,1,0]:[1,0,0])),width),w=cross(u,v);
  const ring=[v,w,mul(v,-1),mul(w,-1)];
  for(let i=0;i<4;i++){const j=(i+1)%4;const p=add(a,ring[i]),q=add(a,ring[j]),r=add(b,ring[i]),s=add(b,ring[j]);faces.push({v:[p,q,r],c,a:1},{v:[q,s,r],c,a:1});}
 };
 const dot=(p,c,w)=>{
  const a=(k,d)=>p.map((v,i)=>v+(i===k?d*w:0)),top=a(1,1),bottom=a(1,-1),ring=[a(0,1),a(2,1),a(0,-1),a(2,-1)];
  for(let i=0;i<4;i++){const j=(i+1)%4;faces.push({v:[top,ring[i],ring[j]],c,a:1},{v:[bottom,ring[j],ring[i]],c,a:1});}
 };
 if(!['selected','all'].includes(scope))return {faces,markers,paths};
 const ids=new Map();
 for(const r of records||[]){if(typeof r?.ownerId==='string'&&r.ownerId)ids.set(r.ownerId,(ids.get(r.ownerId)||0)+1);}
 for(const r of records||[]){
  if(ids.get(r?.ownerId)!==1||scope==='selected'&&r.ownerId!==selectedId)continue;
  const t=r.trace;
  if(t?.kind!=='planned'||t.reference!=='route-target'||typeof t.routeId!=='string'||!Number.isFinite(t.start)||!Number.isFinite(t.end)||t.end<=t.start||!Array.isArray(t.samples)||t.samples.length<2||t.samples.length>129)continue;
  if(t.samples.some((x,i)=>!valid(x?.point)||!Number.isFinite(x.time)||x.time<t.start-1e-8||x.time>t.end+1e-8||i&&x.time<t.samples[i-1].time))continue;
  const markerSamples=t.markerSamples??t.samples;
  if(!Array.isArray(markerSamples)||markerSamples.length!==t.samples.length||markerSamples.some(x=>!valid(x?.point)||!Number.isFinite(x.time)||x.time<t.start-1e-8||x.time>t.end+1e-8))continue;
  const prefix=['planned-route',r.ownerId,t.routeId];
  const sampleCopy=t.samples.map(x=>({time:x.time,point:x.point.slice()}));
  paths.push({id:JSON.stringify(prefix),ownerId:r.ownerId,routeId:t.routeId,kind:'planned',reference:'route-target',samples:sampleCopy});
  // Bounded dash count per native sample segment, retaining the actual sampled curve.
  for(let i=1;i<sampleCopy.length;i++){
   const a=sampleCopy[i-1].point,b=sampleCopy[i].point,d=sub(b,a),n=Math.min(8,Math.max(1,Math.ceil(Math.hypot(...d)/.12)));
   for(let j=0;j<n;j++)tube(add(a,mul(d,j/n)),add(a,mul(d,(j+.62)/n)),color);
  }
  const mark=(role,x,index)=>{
   const m={id:JSON.stringify([...prefix,role,index]),ownerId:r.ownerId,routeId:t.routeId,kind:'route-time',reference:'route-target',role,time:x.time,point:x.point.slice()};
   markers.push(m);dot(m.point,role==='current'?currentColor:color,role==='current'?.018:.012);
  };
  // Sparse time markers; keep endpoints and a bounded set of intermediate samples.
  const every=Math.max(1,Math.ceil((sampleCopy.length-1)/8));
  for(let i=0;i<sampleCopy.length;i++)if(i===0||i===sampleCopy.length-1||i%every===0)mark(i===0?'start':i===sampleCopy.length-1?'end':'sample',markerSamples[i],i);
  if(valid(t.current?.point)&&Number.isFinite(t.current.time)&&t.current.time>=t.start-1e-8&&t.current.time<=t.end+1e-8)mark('current',t.current,0);
 }
 return {faces,markers,paths};
}
{
 const trace={kind:'planned',reference:'route-target',routeId:'route:test',start:0,end:2,samples:[{time:0,point:[0,0,0]},{time:1,point:[1,0,1]},{time:2,point:[1,1,2]}],current:{time:1,point:[1,0,1]}};
 const records=[{ownerId:'group:a',trace},{ownerId:'group:b',trace}],before=JSON.stringify(records);
 const a=plannedRouteDisplayGeometry(records,'group:a');
 assert.equal(a.paths.length,1);assert.equal(a.markers.length,4);assert.ok(a.faces.length>0&&a.faces.every(f=>f.v.flat().every(Number.isFinite)));
 assert.deepEqual(a.markers.map(m=>m.role),['start','sample','end','current']);
 assert.deepEqual(a.markers[3].point,[1,0,1]);assert.equal(a.markers[3].time,1);
 const all=plannedRouteDisplayGeometry(records,null,'all');
 assert.equal(all.paths.length,2);assert.equal(new Set(all.markers.map(m=>m.id)).size,all.markers.length);
 assert.equal(plannedRouteDisplayGeometry(records,null).paths.length,0);
 assert.equal(plannedRouteDisplayGeometry([records[0],records[0]],'group:a').paths.length,0);
 assert.equal(plannedRouteDisplayGeometry([{ownerId:'group:a',trace:{...trace,reference:'actual'}}],'group:a').paths.length,0);
 assert.equal(plannedRouteDisplayGeometry([{ownerId:'group:a',trace:{...trace,samples:[{time:0,point:[NaN,0,0]},trace.samples[2]]}}],'group:a').faces.length,0);
 assert.equal(JSON.stringify(records),before);
 assert.deepEqual(plannedRouteDisplayGeometry(records,'group:a').markers,a.markers);
 console.log('VIEW-LAYERS01e2a PASS planned XYZ display geometry, scoped owner identities, distinct time markers, immutable source');
}


 // VIEW-LAYERS01e2b: existing renderer and shared clock, reference-route layer.
 // No secondary render engine or storage write. The current marker is route-target
 // time, not measured part motion or a global seek target for a layered score.
function collectPlannedRouteRecords(entries,selectedId,scope,follower,routes,cache){
 const records=[],keep=new Set();
 if(!follower?.describePlannedPath||!routes?.get||!routes?.coords||!['selected','all'].includes(scope))return records;
 for(const e of entries||[]){
  if(!e||typeof e.id!=='string'||e.followRoute!==true||typeof e.routeId!=='string')continue;
  if(scope==='selected'&&e.id!==selectedId)continue;
  const route=routes.get(e.routeId),coords=routes.coords(e.routeId);
  if(!route||!Array.isArray(coords)||coords.length<2)continue;
  const key=JSON.stringify([e.routeId,e.start,e.routeSeconds,route.interpolation,route.points.map(p=>p.at),coords]);
  keep.add(e.id);
  let item=cache.get(e.id);
  if(item?.key!==key){item={key,trace:follower.describePlannedPath(e,NaN)};cache.set(e.id,item);}
  if(!item.trace)continue;
  const at=e.viewRouteTime,now=Number.isFinite(at)?follower.frame(e,at,[0,0,0],0):null;
  const current=now&&Array.isArray(now.target)&&now.target.length===3&&now.target.every(Number.isFinite)?
    {time:Math.min(item.trace.end,Math.max(item.trace.start,at)),point:now.target.slice()}:null;
  records.push({ownerId:e.id,trace:{...item.trace,current}});
 }
 for(const id of cache.keys())if(!keep.has(id))cache.delete(id);
 return records;
}
{
 const trace={kind:'planned',reference:'route-target',routeId:'route:t',start:2,end:6,samples:[{time:2,point:[0,0,0]},{time:6,point:[4,0,0]}]};
 const route={interpolation:'linear',points:[{at:0},{at:4}]},coords=[[0,0,0],[4,0,0]],cache=new Map();
 let calls=0;
 const follower={describePlannedPath:()=>{calls++;return trace;},frame:(e,t)=>({target:[Math.max(0,Math.min(4,t-2)),0,0]})};
 const routes={get:()=>route,coords:()=>coords};
 const a={id:'group:a',routeId:'route:t',followRoute:true,start:2,routeSeconds:4,viewRouteTime:3};
 const b={...a,id:'group:b'};
 const before=JSON.stringify([a,b,trace,route,coords]);
 let records=collectPlannedRouteRecords([a,b],a.id,'selected',follower,routes,cache);
 assert.equal(records.length,1);assert.equal(calls,1);assert.deepEqual(records[0].trace.current,{time:3,point:[1,0,0]});
 records=collectPlannedRouteRecords([{...a,viewRouteTime:4},b],a.id,'selected',follower,routes,cache);
 assert.equal(calls,1);assert.deepEqual(records[0].trace.current,{time:4,point:[2,0,0]});
 assert.equal(collectPlannedRouteRecords([{...a,viewRouteTime:NaN}],a.id,'selected',follower,routes,cache)[0].trace.current,null);
 assert.equal(collectPlannedRouteRecords([a,b],null,'all',follower,routes,cache).length,2);
 assert.equal(JSON.stringify([a,b,trace,route,coords]),before);
 coords[1][0]=5;collectPlannedRouteRecords([a],a.id,'selected',follower,routes,cache);
 assert.equal(calls,3);assert.equal(cache.size,1);
 console.log('VIEW-LAYERS01e2b PASS bounded scoped route cache, native time marker, reference identity and no source mutation');
}
patch('animator-d05a.js',[
 ['refreshViewLayers:()=>{if(!enabled||panelMode===\'explode\')return false;redraw();return true;},',
 'refreshViewLayers:()=>{if(!enabled||panelMode===\'explode\')return false;redraw();return true;},plannedRouteEntries:()=>entries.filter(e=>e.followRoute===true).map(e=>({id:e.id,routeId:e.routeId,followRoute:true,start:e.start,routeSeconds:e.routeSeconds,turnWithPath:e.turnWithPath})),']
]);
patch('02cz-3d.js',[
 ["explosionScope:'all',whole:true,opacity:100},viewDependencyGeometry=","explosionScope:'all',plannedRoutes:false,routeScope:'selected',whole:true,opacity:100},viewRouteGeometry={faces:[],markers:[],paths:[]},viewRouteFrameEntries=null,viewRouteCache=new Map(),viewDependencyGeometry="],
 ["window.AstralViewLayers01=Object.freeze({",plannedRouteDisplayGeometry.toString()+"\n"+collectPlannedRouteRecords.toString()+"\nwindow.AstralViewLayers01=Object.freeze({\n  plannedRouteStatus:()=>({paths:viewRouteGeometry.paths.length,markers:viewRouteGeometry.markers.length,faces:viewRouteGeometry.faces.length}),\n  plannedRouteMarkers:()=>JSON.parse(JSON.stringify(viewRouteGeometry.markers)),\n  plannedRoutePaths:()=>JSON.parse(JSON.stringify(viewRouteGeometry.paths)),"],
 ["const motionChanged=!!next.motionAxes!==viewLayerFlags.motionAxes;","const plannedRoutes=next.plannedRoutes===undefined?viewLayerFlags.plannedRoutes:next.plannedRoutes,routeScope=next.routeScope??viewLayerFlags.routeScope;\n   if(typeof plannedRoutes!=='boolean'||!['selected','all'].includes(routeScope))return false;\n   const routeChanged=plannedRoutes!==viewLayerFlags.plannedRoutes;\n   const motionChanged=!!next.motionAxes!==viewLayerFlags.motionAxes;"],
 ["dependencies,dependencyKind,dependencyDepth,explosionScope,whole:next.whole","dependencies,dependencyKind,dependencyDepth,explosionScope,plannedRoutes,routeScope,whole:next.whole"],
 ["if(!viewLayerFlags.motionAxes)viewMotionCache=null;","if(!viewLayerFlags.motionAxes)viewMotionCache=null;\n   if(!plannedRoutes){viewRouteCache.clear();viewRouteFrameEntries=null;}\n   if(routeChanged&&plannedRoutes&&window.AstralAnimationBridge?.status?.().kind==='animate')window.AstralAnimator?.refreshViewLayers?.();"],
 ["function buildGeometryNative(){\n  viewMotionGeometry={faces:[],markers:[]};viewDependencyGeometry={faces:[],links:[]};","function buildGeometryNative(){\n  viewRouteGeometry={faces:[],markers:[],paths:[]};viewMotionGeometry={faces:[],markers:[]};viewDependencyGeometry={faces:[],links:[]};"],
 ["skinPolygons.push(...viewLayerGeometry.faces);","skinPolygons.push(...viewLayerGeometry.faces);\n  if(viewLayerFlags.plannedRoutes){\n   const bridge=window.AstralAnimationBridge,selectedId=bridge?.selection?.()?.id??null;\n   const entries=bridge?.status?.().kind==='animate'&&viewRouteFrameEntries?viewRouteFrameEntries:(window.AstralAnimator?.plannedRouteEntries?.()||[]);\n   const records=collectPlannedRouteRecords(entries.filter(e=>bridge?.resolve?.(e.id)),selectedId,viewLayerFlags.routeScope,window.AstralRouteFollowerD07b,window.AstralRoutesD07a,viewRouteCache);\n   viewRouteGeometry=plannedRouteDisplayGeometry(records,selectedId,viewLayerFlags.routeScope);\n   for(const f of viewRouteGeometry.faces)skinPolygons.push(f);\n  }"],
 ["function restore(redraw=true){\n    viewMotionCache=null;","function restore(redraw=true){\n    viewRouteFrameEntries=null;viewMotionCache=null;"],
 ["viewMotionCache=viewLayerFlags?.motionAxes?new Map():null;","viewRouteFrameEntries=viewLayerFlags?.plannedRoutes?validEntries.filter(e=>e.followRoute===true).map(e=>({id:e.id,routeId:e.routeId,followRoute:true,start:e.start,routeSeconds:e.routeSeconds,turnWithPath:e.turnWithPath,viewRouteTime:e.clock08Time??t})):null;\n    viewMotionCache=viewLayerFlags?.motionAxes?new Map():null;"],
 ["if(viewLayerFlags?.explosion>0) {buildGeometry();schedule();}","if(viewLayerFlags?.explosion>0||viewLayerFlags?.plannedRoutes) {buildGeometry();schedule();}"]
]);
patch('ui01c.js',[
 ["['magnets','Magneettipisteet','Magnetic points']","['magnets','Magneettipisteet','Magnetic points'],['plannedRoutes','Suunniteltu reitti','Planned route']"],
 ["const scopeSelect=viewSelect('menu-core02-explosion-scope'","const routeScopeSelect=viewSelect('menu-core02-route-scope','routeScope','Liikeradan kohde','Path target',[['selected','Valittu kohde','Selected object'],['all','Koko työtila','Whole workspace']]);\n area.append(el('p',null,tr('Katkoviiva näyttää määritetyn reittikohteen, ei vielä osan toteutunutta liikerataa.','Dashed line shows the authored route target, not a measured part trajectory.')));\n const scopeSelect=viewSelect('menu-core02-explosion-scope'"],
 ["explosionScope:'all',whole:true,opacity:100});","explosionScope:'all',plannedRoutes:false,routeScope:'selected',whole:true,opacity:100});"],
 ["scopeSelect.value='all';kindSelect.value='all';","routeScopeSelect.value='selected';scopeSelect.value='all';kindSelect.value='all';"]
]);


 // VIEW-LAYERS01e3a: shared projected guide picking and route-time inspection.
 // First safe pointer handoff is in guide-only view; depth-tested mixed model
 // picking, synchronized seek and editable transactions follow separately.
function guideHitCandidates(markers,x,y,project,radius=22){
 if(![x,y,radius].every(Number.isFinite)||radius<=0||typeof project!=='function')return [];
 const hits=[],seen=new Set();
 for(const m of markers||[]){
  if(typeof m?.id!=='string'||seen.has(m.id)||!Array.isArray(m.point)||m.point.length!==3||!m.point.every(Number.isFinite))continue;
  const q=project(m.point);if(!q||![q.x,q.y,q.depth].every(Number.isFinite)||q.depth>=3.52)continue;
  const distance=Math.hypot(q.x-x,q.y-y);if(distance>radius)continue;
  seen.add(m.id);hits.push({id:m.id,distance,depth:q.depth});
 }
 return hits.sort((a,b)=>a.distance-b.distance||b.depth-a.depth||a.id.localeCompare(b.id)).slice(0,12).map(h=>h.id);
}
{
 const pts=[{id:'one',point:[1,2,0]},{id:'two',point:[1,2,1]},{id:'three',point:[50,50,0]},{id:'near-plane',point:[1,2,4]},{id:'bad',point:[NaN,0,0]}];
 const project=p=>({x:p[0],y:p[1],depth:p[2]});
 const before=JSON.stringify(pts);
 assert.deepEqual(guideHitCandidates(pts,1,2,project),['two','one']);
 assert.deepEqual(guideHitCandidates(pts,100,100,project),[]);
 assert.deepEqual(guideHitCandidates(pts,NaN,2,project),[]);
 assert.equal(JSON.stringify(pts),before);
 console.log('VIEW-LAYERS01e3a PASS shared guide hit ordering, overlap choices, near-plane and empty rejection');
}
patch('02cz-3d.js',[
 ["viewRouteFrameEntries=null,viewRouteCache=new Map(),viewDependencyGeometry=","viewRouteFrameEntries=null,viewRouteCache=new Map(),viewGuideIds=[],viewGuideSelected=null,viewDependencyGeometry="],
 ["window.AstralViewLayers01=Object.freeze({",guideHitCandidates.toString()+"\nfunction viewGuideCandidates(){const byId=new Map(viewRouteGeometry.markers.map(m=>[m.id,m]));return viewGuideIds.map(id=>byId.get(id)).filter(Boolean);}\nfunction viewGuideOwnerReady(){const owner=window.AstralMenuCore01?.status?.();return !!owner&&!owner.transaction&&['canvas','native-workspace'].includes(owner.uiOwner)&&!window.AstralAnimator?.scene?.().playing&&!actorUiToolOwnsPointer()&&!cameraNavEnabled&&!cam01PresentationLocked();}\nfunction viewGuidePick(e){\n if(!viewLayerFlags?.plannedRoutes||viewLayerFlags.whole||!viewLayerFlags.interactiveGuides||actorUiToolOwnsPointer()||cameraNavEnabled||cam01PresentationLocked()||window.AstralAnimator?.scene?.().playing||!viewGuideOwnerReady())return false;\n viewGuideIds=guideHitCandidates(viewRouteGeometry.markers,e.clientX,e.clientY,projectEndpoint);if(!viewGuideIds.length){viewGuideSelected=null;return false;}\n viewGuideSelected=viewGuideIds.length===1?viewGuideIds[0]:null;\n queueMicrotask(()=>{if(viewGuideIds.length&&viewGuideOwnerReady())window.AstralMenuCore01.openHeader('views');});return true;\n}\nwindow.AstralViewLayers01=Object.freeze({\n  guideChoices:()=>JSON.parse(JSON.stringify(viewGuideCandidates())),\n  selectedGuide:()=>JSON.parse(JSON.stringify(viewGuideCandidates().find(m=>m.id===viewGuideSelected)||null)),\n  chooseGuide:id=>{const m=viewGuideCandidates().find(m=>m.id===id);if(!m)return false;viewGuideSelected=id;return true;},"],
 ["plannedRoutes:false,routeScope:'selected',whole:true,opacity:100},viewRouteGeometry=","plannedRoutes:false,routeScope:'selected',interactiveGuides:true,whole:true,opacity:100},viewRouteGeometry="],
 ["if(typeof plannedRoutes!=='boolean'||!['selected','all'].includes(routeScope))return false;","const interactiveGuides=next.interactiveGuides===undefined?viewLayerFlags.interactiveGuides:next.interactiveGuides;\n   if(typeof plannedRoutes!=='boolean'||typeof interactiveGuides!=='boolean'||!['selected','all'].includes(routeScope))return false;"],
 ["plannedRoutes,routeScope,whole:next.whole","plannedRoutes,routeScope,interactiveGuides,whole:next.whole"],
 ["if(!plannedRoutes){viewRouteCache.clear();viewRouteFrameEntries=null;}","if(!plannedRoutes){viewRouteCache.clear();viewRouteFrameEntries=null;}\n   if(!plannedRoutes||!interactiveGuides||next.whole||routeScope!==viewLayerFlags.routeScope){viewGuideIds=[];viewGuideSelected=null;}"],
 ["function k055pSelect(e){","function k055pSelect(e){\n if(viewGuidePick(e))return true;"]
]);
patch('ui01c.js',[
 ["['plannedRoutes','Suunniteltu reitti','Planned route']","['plannedRoutes','Suunniteltu reitti','Planned route'],['interactiveGuides','Interaktiiviset opasteet','Interactive guides']"],
 ["const initial=api.state();\n for(const [key,fi,english]","const initial=api.state();\n const guidePanel=el('section','menu-core02-guide-context');guidePanel.style.cssText='display:grid;gap:6px';\n const drawGuide=()=>{guidePanel.replaceChildren();const choices=api.guideChoices?.()||[];if(!choices.length)return;guidePanel.append(el('strong',null,tr('Valittu opaste','Selected guide')));\n const selected=api.selectedGuide?.();if(choices.length>1){const select=el('select','menu-core02-guide-choice');select.style.minHeight='44px';const prompt=el('option',null,tr('Valitse opaste','Choose guide'));prompt.value='';select.append(prompt);for(const m of choices){const opt=el('option',null,m.ownerId+' · '+m.time.toFixed(2)+' s');opt.value=m.id;select.append(opt);}select.value=selected?.id||'';select.onchange=()=>{if(api.chooseGuide(select.value))drawGuide();};guidePanel.append(select);}\n if(selected){guidePanel.append(el('p',null,tr('Suunniteltu reittikohde','Planned route target')+' · '+selected.time.toFixed(2)+' s'));guidePanel.append(el('p',null,'XYZ: '+selected.point.map(v=>v.toFixed(4)).join(' / ')));guidePanel.append(el('p',null,selected.ownerId));}};drawGuide();area.append(guidePanel);\n for(const [key,fi,english]"],
 ["if(!api.set({...api.state(),[key]:input.checked}))input.checked=api.state()[key];","if(!api.set({...api.state(),[key]:input.checked}))input.checked=api.state()[key];drawGuide();"],
 ["plannedRoutes:false,routeScope:'selected',whole:true,opacity:100});","plannedRoutes:false,routeScope:'selected',interactiveGuides:true,whole:true,opacity:100});"],
 ["input.checked=input.dataset.viewLayer==='whole';","input.checked=['whole','interactiveGuides'].includes(input.dataset.viewLayer);"],
 ["routeScopeSelect.value='selected';scopeSelect.value='all';","drawGuide();routeScopeSelect.value='selected';scopeSelect.value='all';"],
 ["Katkoviiva näyttää määritetyn reittikohteen, ei vielä osan toteutunutta liikerataa.","Katkoviiva näyttää määritetyn reittikohteen. Pysäytä toisto ja piilota Kokonaisuus, niin voit valita reitin aikapisteen napauttamalla."],
 ["Dashed line shows the authored route target, not a measured part trajectory.","Dashed line shows the authored route target. Pause playback and hide Whole model to tap a route time marker."]
]);


 // VIEW-LAYERS01e3b: use the existing global playhead only for a proved section mapping.
 // A route-local second is not generally a global second in a multi-scene score.
function guideTimelineTime(marker,scene,sequencer,follower,clock){
 if(marker?.kind!=='route-time'||typeof marker.ownerId!=='string'||typeof marker.routeId!=='string'||!Number.isFinite(marker.time)||!Array.isArray(marker.point)||marker.point.length!==3||!marker.point.every(Number.isFinite)||!scene?.enabled||scene.playing||['explode','place'].includes(scene.mode)||!Number.isFinite(scene.time)||Number.isFinite(clock?.duration?.())||!sequencer?.locate||!sequencer?.frame||!follower?.frame)return null;
 const loc=sequencer.locate(scene.timeline,scene.time);
 if(!loc||!Number.isFinite(loc.begin))return null;
 const at=loc.begin+marker.time;
 if(!Number.isFinite(at)||at<0||at>loc.total)return null;
 const targetLoc=sequencer.locate(scene.timeline,at);
 if(!targetLoc||targetLoc.index!==loc.index||Math.abs(targetLoc.localTime-marker.time)>1e-7)return null;
 if(clock?.nativeTime&&([scene.time,at].some(t=>Math.abs(clock.nativeTime(t)-t)>1e-7)))return null;
 const frame=sequencer.frame(scene.timeline,scene.entries,at),e=frame?.entries?.find(e=>e.id===marker.ownerId);
 if(!e||e.followRoute!==true||e.routeId!==marker.routeId)return null;
 const q=follower.frame(e,targetLoc.localTime,[0,0,0],0)?.target;
 if(!Array.isArray(q)||q.length!==3||q.some((v,k)=>!Number.isFinite(v)||Math.abs(v-marker.point[k])>1e-6))return null;
 return at;
}
{
 const marker={kind:'route-time',ownerId:'group:a',routeId:'route:r',time:2,point:[2,0,0]};
 const e={id:'group:a',routeId:'route:r',followRoute:true},scene={enabled:true,playing:false,mode:'closed',time:13,entries:[e]};
 const seq={locate:(_,t)=>({begin:t<10?0:10,index:t<10?0:1,localTime:t<10?t:t-10,total:20}),frame:(_,entries)=>({entries})};
 const follower={frame:(e,t)=>({target:[t,0,0]})};
 assert.equal(guideTimelineTime(marker,scene,seq,follower),12);
 assert.equal(guideTimelineTime({...marker,time:10,point:[10,0,0]},{...scene,time:3},seq,follower),null);
 assert.equal(guideTimelineTime(marker,{...scene,playing:true},seq,follower),null);
 assert.equal(guideTimelineTime({...marker,point:[5,0,0]},scene,seq,follower),null);
 assert.equal(guideTimelineTime(marker,scene,seq,follower,{duration:()=>40}),null);
 assert.equal(guideTimelineTime(marker,scene,seq,follower,{nativeTime:t=>t-1}),null);
 assert.equal(guideTimelineTime(marker,{...scene,entries:[{...e,followRoute:false}]},seq,follower),null);
 console.log('VIEW-LAYERS01e3b PASS exact local-to-global section mapping, wrong route/point/score/playback rejected');
}
patch('02cz-3d.js',[
 ["function viewGuideCandidates(){",guideTimelineTime.toString()+"\nfunction viewGuideSeek(id){const m=viewGuideCandidates().find(m=>m.id===id);if(!m||m.role==='current')return false;const api=window.AstralAnimator,scene=api?.scene?.();const at=guideTimelineTime(m,scene,window.AstralSequencerD08b,window.AstralRouteFollowerD07b,{duration:window.AstralClock07?.duration,nativeTime:window.AstralClock08?.nativeTime});if(at===null||typeof api?.previewAt!=='function')return false;api.previewAt(at);return true;}\nfunction viewGuideCandidates(){"],
 ["if(viewGuideIds.length&&viewGuideOwnerReady())window.AstralMenuCore01.openHeader('views');","if(viewGuideIds.length&&viewGuideOwnerReady()){if(viewGuideSelected)viewGuideSeek(viewGuideSelected);window.AstralMenuCore01.openHeader('views');}"],
 ["viewGuideSelected=id;return true;},","viewGuideSelected=id;viewGuideSeek(id);return true;},\n  seekGuide:()=>viewGuideSelected?viewGuideSeek(viewGuideSelected):false,"],
 ["const routeChanged=plannedRoutes!==viewLayerFlags.plannedRoutes;","const routeChanged=plannedRoutes!==viewLayerFlags.plannedRoutes,routeScopeChanged=routeScope!==viewLayerFlags.routeScope;"],
 ["next.whole||routeScope!==viewLayerFlags.routeScope","next.whole||routeScopeChanged"]
]);
patch('ui01c.js',[
 ["guidePanel.append(el('p',null,selected.ownerId));","guidePanel.append(el('p',null,selected.ownerId));if(selected.role!=='current')guidePanel.append(button('menu-core02-guide-seek',tr('Siirry aikapisteeseen','Go to time marker'),()=>{if(!api.seekGuide())message(tr('Aikapisteen yhteys nykyiseen aikajanaan ei ole varmistettu.','This marker has no verified mapping to the current timeline.'));drawGuide();}));"],
 ["if(!api.set({...api.state(),[field]:sel.value}))sel.value=api.state()[field];","if(!api.set({...api.state(),[field]:sel.value}))sel.value=api.state()[field];drawGuide();"]
]);

 // CAMERA-DEFAULT01: shared perspective pose and fit in the actually exposed canvas.
 // No secondary camera, no world writes, no automatic changes on ordinary play/pause.
function defaultCameraPlan(points,rect,visibleBottom){
 if(!rect||!(rect.width>=40&&rect.height>=40))return null;
 const valid=(points||[]).filter(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite));
 const center=[0,0,0];
 if(valid.length){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const p of valid)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k]);}for(let k=0;k<3;k++)center[k]=(lo[k]+hi[k])/2;}
 const yaw=-Math.PI/6,pitch=Math.PI/6,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const bottom=Math.min(rect.top+rect.height,Number.isFinite(visibleBottom)?visibleBottom:rect.top+rect.height);
 const fraction=(bottom-rect.top)/rect.height;if(fraction<.16)return null;
 const bias=1-fraction,aspect=rect.width/rect.height;
 let distance=3.6;
 for(const p of valid){const [x,y,z]=p.map((v,k)=>v-center[k]),rx=cy*x+sy*z,rz=-sy*x+cy*z,ry=cp*y-sp*rz,depth=sp*y+cp*rz;
  distance=Math.max(distance,depth+.2,depth+Math.max(3.2*Math.abs(rx)/(.76*aspect),Math.abs(3.2*ry+bias*depth)/(.76*fraction)));}
 distance*=1.08;if(distance>250)return null;
 const up=[sp*sy,cp,-sp*cy],focus=center.map((v,k)=>v-up[k]*bias*distance/3.2);
 return {yaw,pitch,focus,distance,zoom:1,center};
}
{
 const pts=[[-1.6,0,0],[1.6,1.6,1.6],[-1.6,0,-1.6]],r={top:100,width:353,height:698};
 const p=defaultCameraPlan(pts,r,450);
 assert.ok(p&&p.pitch>0&&p.yaw<0);assert.deepEqual(p.center,[0,.8,0]);
 const cy=Math.cos(p.yaw),sy=Math.sin(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch);
 for(const q of pts){const [x,y,z]=q.map((v,k)=>v-p.focus[k]),rx=cy*x+sy*z,rz=-sy*x+cy*z,ry=cp*y-sp*rz,d=p.distance-(sp*y+cp*rz);const px=r.width/2+rx*3.2*r.height/(2*d),py=r.top+r.height/2-ry*3.2*r.height/(2*d);assert.ok(px>0&&px<r.width&&py>r.top&&py<450);}
 assert.deepEqual(defaultCameraPlan([],{top:0,width:400,height:800},800).focus,[0,0,0]);
 console.log('CAMERA-DEFAULT01 PASS 30 degree shared pose, blank center and actual unobscured portrait fit');
}
patch('02cz-3d.js',[
 ['function d15fFrameOpening(force=false){',defaultCameraPlan.toString()+"\nfunction cameraDefaultFrame(routeOnly=false){\n if(!active||!window.AstralMenuCorePilot||e2View||cam01PresentationLocked()||window.AstralAnimator?.scene?.().playing)return false;\n const r=canvas.getBoundingClientRect(),dock=document.getElementById('astral-animation-dock');let bottom=r.bottom;\n if(dock&&!dock.hidden&&dock.getClientRects().length){const d=dock.getBoundingClientRect();if(d.top>r.top&&d.top<bottom&&d.width>0)bottom=d.top-10;}\n const scene=window.AstralAnimator?.scene?.(),routes=window.AstralRoutesD07a;\n const routePoints=routeOnly?viewRouteGeometry.paths.flatMap(path=>path.samples.map(s=>s.point)):(scene?.entries||[]).filter(e=>e.followRoute===true&&typeof e.routeId==='string').flatMap(e=>routes?.coords?.(e.routeId)||[]);\n if(routeOnly&&!routePoints.length)return false;\n const points=routeOnly?routePoints:[...strokes.flatMap(s=>s.points||[]),...routePoints];\n const p=defaultCameraPlan(points,r,bottom);if(!p)return false;cameraStopTween();freeCam.setRoll(0);yaw=p.yaw;pitch=p.pitch;zoom=p.zoom;cameraFocus=p.focus;cameraDistance=p.distance;cameraTravelActive=false;cameraEyePosition=null;schedule();return true;\n}\nfunction d15fFrameOpening(force=false){\n if(window.AstralMenuCorePilot&&active&&(force||!d15fOpeningFramed&&!cameraNavEnabled&&!cameraTravelActive&&!pointers.size)){if(cameraDefaultFrame()){d15fOpeningFramed=true;return true;}}"],
 ['reset:()=>{cameraResetState();yaw=-.12;pitch=-.16;zoom=1;buildGeometry();schedule();}',"reset:()=>{cameraResetState();yaw=-.12;pitch=-.16;zoom=1;if(window.AstralMenuCorePilot){actorUiCameraIdle();cameraDefaultFrame();}buildGeometry();schedule();}"],
 ['  seekGuide:()=>viewGuideSelected?viewGuideSeek(viewGuideSelected):false,',"  fitRoute:()=>!actorUiToolOwnsPointer()&&cameraDefaultFrame(true),\n  fitDefault:()=>cameraDefaultFrame(),\n  seekGuide:()=>viewGuideSelected?viewGuideSeek(viewGuideSelected):false,"],
 ['contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(contacts.size>1)mainGesture.multi=true;', 'contacts.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false});if(contacts.size>1)mainGesture.multi=true;'],
 ['const old=contacts.get(e.pointerId),before=[...contacts.values()];contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});', 'const old=contacts.get(e.pointerId),before=[...contacts.values()];const moved=old.moved||Math.hypot(e.clientX-old.startX,e.clientY-old.startY)>8;if(before.length===1&&!mainGesture.multi&&!moved&&!place01?.general)return;contacts.set(e.pointerId,{...old,x:e.clientX,y:e.clientY,moved});'],
 ["if(type==='pointerup'&&contacts.size===1&&!mainGesture.multi&&place01?.general&&!place01.cameraMode&&ready())place01Pick(e.clientX,e.clientY);contacts.delete(e.pointerId);", "if(type==='pointerup'&&contacts.size===1&&!mainGesture.multi&&ready()){const contact=contacts.get(e.pointerId);if(place01?.general&&!place01.cameraMode)place01Pick(e.clientX,e.clientY);else if(!place01?.general&&!contact.moved&&Math.hypot(e.clientX-contact.startX,e.clientY-contact.startY)<=8)viewGuidePick(e);}contacts.delete(e.pointerId);"]
]);
patch('ui01c.js',[
 ["const routeScopeSelect=viewSelect('menu-core02-route-scope'", "area.append(button('menu-core02-route-fit',tr('Sovita liikerata näkymään','Fit path to view'),()=>{if(!api.fitRoute())message(tr('Näytettävää liikerataa ei ole tai toisto on käynnissä.','No visible path or playback is running.'));}));\n const routeScopeSelect=viewSelect('menu-core02-route-scope'"]
]);
patch('d17s-circus.js',[
 ['A.previewAt(0);\n   if(!A.scene().playing)A.play();','A.previewAt(0);\n   window.AstralViewLayers01?.fitDefault?.();\n   if(!A.scene().playing)A.play();']
]);

 // VIEW-LAYERS01e3f: exercise the exact generated sequencer and follower together,
 // not just a synthetic unrounded clock. Preserve the rendered path's exact knots.
{
 const route={id:'route:clock-grid',interpolation:'linear',points:[{id:'p0',at:0,xyz:[0,0,0]},{id:'p1',at:2,xyz:[2,0,0]},{id:'p2',at:12,xyz:[2,4,0]}]};
 const window={AstralRoutesD07a:{get:id=>id===route.id?route:null,coords:id=>id===route.id?route.points.map(p=>p.xyz.slice()):[]}};
 const document={documentElement:{lang:'fi'}};
 for(const file of ['sequencer-d08b.js','route-follow-d07b.js'])vm.runInNewContext(fs.readFileSync(dir+file,'utf8'),{window,document});
 const F=window.AstralRouteFollowerD07b,S=window.AstralSequencerD08b;
 const entry={id:'group:grid',routeId:route.id,followRoute:true,start:0,routeSeconds:12,turnWithPath:false};
 const scene={enabled:true,playing:false,mode:'play',time:3,entries:[entry],timeline:{version:1,sections:[{id:'route',duration:12,events:[]},{id:'other',duration:12,events:[]}]}};
 const trace=F.describePlannedPath(entry,3),geometry=plannedRouteDisplayGeometry([{ownerId:entry.id,trace}],entry.id,'all');
 assert.ok(trace.samples.some(x=>Math.abs(x.time*100-Math.round(x.time*100))>1e-6));
 const markers=geometry.markers.filter(m=>m.role==='sample');assert.ok(markers.length>=4);
 for(const m of markers){const at=guideTimelineTime(m,scene,S,F);assert.equal(at,m.time);const q=F.frame(entry,S.locate(scene.timeline,at).localTime,[0,0,0],0).target;assert.ok(q.every((v,k)=>Math.abs(v-m.point[k])<1e-7));}
 assert.equal(guideTimelineTime(geometry.markers.find(m=>m.role==='end'),scene,S,F),null);
 console.log('VIEW-LAYERS01e3f PASS native centisecond time, exact route marker XYZ and section boundary rejection');
}

 // VIEW-LAYERS01e4a: measured, bounded in-memory XYZ trace from completed native
 // animation frames. No precomputed path, saved stroke, second clock or renderer.
function collectActualFrame(state,time,playing,samples){
 if(!Number.isFinite(time))return;
 if(!playing){if(state.last!==null&&Math.abs(time-state.last)>.15)state.discontinuous=true;return;}
 if(state.discontinuous||state.last!==null&&(time<state.last-1e-8||time-state.last>.75)){state.traces.clear();state.last=null;state.discontinuous=false;}
 if(state.last!==null&&time-state.last<.095)return;
 state.last=time;
 const keep=new Set();
 for(const x of (samples||[]).slice(0,24)){
  if(typeof x?.id!=='string'||typeof x.ownerId!=='string'||!Array.isArray(x.point)||x.point.length!==3||!x.point.every(Number.isFinite)||keep.has(x.id))continue;
  keep.add(x.id);let tr=state.traces.get(x.id);
  if(!tr){tr={id:x.id,ownerId:x.ownerId,partId:x.partId??null,samples:[]};state.traces.set(x.id,tr);}
  tr.samples.push({time,point:x.point.slice()});if(tr.samples.length>121)tr.samples.shift();
 }
 for(const id of state.traces.keys())if(!keep.has(id))state.traces.delete(id);
}
function actualTraceDisplay(traces,selectedId,scope){
 const faces=[],paths=[];
 for(const tr of traces||[]){
  if(scope==='selected'&&tr.ownerId!==selectedId||tr.samples.length<2)continue;
  paths.push({...tr,samples:tr.samples.map(s=>({time:s.time,point:s.point.slice()}))});
  // Solid small XYZ ribbon, distinct from the existing dashed planned route.
  for(let i=1;i<tr.samples.length;i++){
   const a=tr.samples[i-1].point,b=tr.samples[i].point,d=b.map((v,k)=>v-a[k]),n=Math.hypot(...d);
   if(n<1e-8)continue;
   const q=d.map(v=>v/n),ref=Math.abs(q[1])<.9?[0,1,0]:[1,0,0],v=[q[1]*ref[2]-q[2]*ref[1],q[2]*ref[0]-q[0]*ref[2],q[0]*ref[1]-q[1]*ref[0]],l=Math.hypot(...v),w=v.map(x=>x*.006/l),z=[q[1]*w[2]-q[2]*w[1],q[2]*w[0]-q[0]*w[2],q[0]*w[1]-q[1]*w[0]];
   for(const axis of [w,z]){
    const p=a.map((x,k)=>x+axis[k]),r=a.map((x,k)=>x-axis[k]),u=b.map((x,k)=>x+axis[k]),t=b.map((x,k)=>x-axis[k]);
    faces.push({v:[p,r,u],c:[.20,.85,.82],a:1},{v:[r,t,u],c:[.20,.85,.82],a:1});
   }
  }
 }
 return {faces,paths};
}
{
 const state={last:null,discontinuous:false,traces:new Map()},a={id:'a',ownerId:'a',point:[0,0,0]},b={id:'b',ownerId:'b',point:[0,1,0]};
 collectActualFrame(state,0,false,[a,b]);assert.equal(state.traces.size,0);
 collectActualFrame(state,0,true,[a,b]);collectActualFrame(state,.05,true,[a,b]);assert.equal(state.traces.get('a').samples.length,1);
 collectActualFrame(state,.1,true,[{...a,point:[1,0,0]},b]);
 const display=actualTraceDisplay([...state.traces.values()],'a','selected');assert.equal(display.paths.length,1);assert.equal(display.faces.length,4);assert.equal(actualTraceDisplay([...state.traces.values()],'a','all').paths.length,2);
 collectActualFrame(state,3,false,[a]);assert.equal(state.traces.get('a').samples.length,2);
 collectActualFrame(state,3,true,[a]);assert.equal(state.traces.size,1);assert.equal(state.traces.get('a').samples.length,1);
 for(let i=1;i<=200;i++)collectActualFrame(state,3+i*.1,true,[{...a,point:[i,0,0]}]);assert.equal(state.traces.get('a').samples.length,121);
 collectActualFrame(state,0,true,[a]);assert.equal(state.traces.get('a').samples.length,1);
 console.log('VIEW-LAYERS01e4a PASS measured-frame-only, selected/all scope, bounded memory, discontinuity and no fabricated seek segment');
}
patch('02cz-3d.js',[
 ["plannedRoutes:false,routeScope:'selected',interactiveGuides:true,whole:true,opacity:100},viewRouteGeometry=", "plannedRoutes:false,actualRoutes:false,routeScope:'selected',interactiveGuides:true,whole:true,opacity:100},viewActualTrace={last:null,discontinuous:false,traces:new Map()},viewActualGeometry={faces:[],paths:[]},viewRouteGeometry="],
 ["function viewGuideCandidates(){",collectActualFrame.toString()+"\n"+actualTraceDisplay.toString()+"\nfunction viewGuideCandidates(){"],
 ["  plannedRouteStatus:()=>", "  actualRouteStatus:()=>({paths:viewActualGeometry.paths.length,faces:viewActualGeometry.faces.length,samples:[...viewActualTrace.traces.values()].reduce((n,t)=>n+t.samples.length,0)}),\n  actualRoutePaths:()=>JSON.parse(JSON.stringify(viewActualGeometry.paths)),\n  plannedRouteStatus:()=>"],
 ["const routeChanged=plannedRoutes!==viewLayerFlags.plannedRoutes,routeScopeChanged=routeScope!==viewLayerFlags.routeScope;", "const actualRoutes=next.actualRoutes??viewLayerFlags.actualRoutes;if(typeof actualRoutes!=='boolean')return false;\n   const routeChanged=plannedRoutes!==viewLayerFlags.plannedRoutes,routeScopeChanged=routeScope!==viewLayerFlags.routeScope;"],
 ["plannedRoutes,routeScope,interactiveGuides,whole:next.whole", "plannedRoutes,actualRoutes,routeScope,interactiveGuides,whole:next.whole"],
 ["if(!plannedRoutes){viewRouteCache.clear();viewRouteFrameEntries=null;}", "if(!actualRoutes){viewActualTrace.traces.clear();viewActualTrace.last=null;viewActualTrace.discontinuous=false;}\n   if(!plannedRoutes){viewRouteCache.clear();viewRouteFrameEntries=null;}"],
 ["function buildGeometryNative(){\n  viewRouteGeometry=", "function buildGeometryNative(){\n  viewActualGeometry={faces:[],paths:[]};viewRouteGeometry="],
 ["skinPolygons.push(...viewLayerGeometry.faces);", "skinPolygons.push(...viewLayerGeometry.faces);\n  if(viewLayerFlags.actualRoutes){viewActualGeometry=actualTraceDisplay([...viewActualTrace.traces.values()],window.AstralAnimationBridge?.selection?.()?.id??null,viewLayerFlags.routeScope);for(const f of viewActualGeometry.faces)skinPolygons.push(f);}"],
 ["    refresh();\n    return {ok:true,actors:validEntries.length,time:t,effects:transientInstances.length};", "    if(viewLayerFlags?.actualRoutes){const scene=window.AstralAnimator?.scene?.();const samples=[];if(scene?.playing){for(const e of validEntries.slice(0,12)){const p=actorFrameCenter(e.id);if(p)samples.push({id:e.id,ownerId:e.id,point:p});const ent=frameActor(e.id),st=strokes[selectedObject];if(ent?.indices?.includes(selectedObject)&&typeof st?.sourceId==='string'){samples.push({id:JSON.stringify([e.id,st.sourceId]),ownerId:e.id,partId:st.sourceId,point:center(st.points)});}}}collectActualFrame(viewActualTrace,scene?.time,scene?.playing===true,samples);}\n    refresh();\n    return {ok:true,actors:validEntries.length,time:t,effects:transientInstances.length};"],
 ["function restore(redraw=true){\n    viewRouteFrameEntries=null;", "function restore(redraw=true){\n    viewActualTrace.traces.clear();viewActualTrace.last=null;viewActualTrace.discontinuous=false;viewRouteFrameEntries=null;"],
 ["if(viewLayerFlags?.explosion>0||viewLayerFlags?.plannedRoutes) {buildGeometry();schedule();}", "if(viewLayerFlags?.explosion>0||viewLayerFlags?.plannedRoutes||viewLayerFlags?.actualRoutes) {buildGeometry();schedule();}"]
]);
patch('ui01c.js',[
 ["['plannedRoutes','Suunniteltu reitti','Planned route'],['interactiveGuides'", "['plannedRoutes','Suunniteltu reitti','Planned route'],['actualRoutes','Toteutunut liikerata','Actual motion trail'],['interactiveGuides'"],
 ["plannedRoutes:false,routeScope:'selected',interactiveGuides:true,whole:true,opacity:100});", "plannedRoutes:false,actualRoutes:false,routeScope:'selected',interactiveGuides:true,whole:true,opacity:100});"],
 ["const routeScopeSelect=viewSelect('menu-core02-route-scope'", "area.append(el('p',null,tr('Yhtenäinen jälki näyttää toiston aikana mitatut XYZ-asennot. Aikajanan selaus ei luo jälkeä.','The solid trail shows XYZ positions sampled during playback. Seeking does not draw a trail.')));\n const routeScopeSelect=viewSelect('menu-core02-route-scope'"]
]);

 // VIEW-LAYERS01e5a: a separate possible-motion layer, using only the verified
 // native solver's local channel, angular zero, axis and defined limit or spin.
 // Angular arcs are direction/range guides, not swept part volumes.
function possibleJointGeometry(frames){
 const faces=[],markers=[],valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 const add=(a,b)=>a.map((v,k)=>v+b[k]),mul=(a,n)=>a.map(v=>v*n),sub=(a,b)=>add(a,mul(b,-1)),dot=(a,b)=>a.reduce((n,v,k)=>n+v*b[k],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a);return n>1e-10&&Number.isFinite(n)?mul(a,1/n):null;};
 const radius=.105,color=[.35,.86,.75];
 const segment=(a,b)=>{
  const d=unit(sub(b,a));if(!d)return;
  const u=mul(unit(cross(d,Math.abs(d[1])<.9?[0,1,0]:[1,0,0])),.003),w=cross(d,u);
  const c=add(a,mul(sub(b,a),.46));
  for(const v of [u,w]){const p=add(a,v),q=sub(a,v),r=add(c,v),s=sub(c,v);faces.push({v:[p,q,r],c:color,a:1},{v:[q,s,r],c:color,a:1});}
 };
 for(const f of frames||[]){
  if(!valid(f?.pivot)||!valid(f.angularOrigin)||!Array.isArray(f.axes))continue;
  for(const a of f.axes){
   if(!a||!['rotate','spin','slide'].includes(a.kind)||!valid(a.direction)||!Number.isFinite(a.value))continue;
   const d=unit(a.direction);if(!d)continue;
   const range=Array.isArray(a.range)&&a.range.length===2&&a.range.every(Number.isFinite)&&a.range[0]<=a.range[1]?a.range.slice():null;
   if(!range&&a.kind!=='spin')continue;
   const origin=a.kind==='slide'?sub(f.pivot,mul(d,a.value)):f.angularOrigin.slice();
   let point,bounds=range;
   if(a.kind==='slide')point=v=>add(origin,mul(d,v));
   else{if(!valid(a.reference))continue;const ref=unit(sub(a.reference,mul(d,dot(a.reference,d))));if(!ref)continue;const tangent=cross(d,ref);point=deg=>add(origin,add(mul(ref,radius*Math.cos(deg*Math.PI/180)),mul(tangent,radius*Math.sin(deg*Math.PI/180))));if(a.kind==='spin')bounds=[0,360];}
   const n=Math.max(1,Math.min(72,Math.ceil(Math.abs(bounds[1]-bounds[0])/(a.kind==='slide'?.035:10))));
   const pathPoints=Array.from({length:n+1},(_,i)=>point(bounds[0]+(bounds[1]-bounds[0])*i/n));
   for(let i=1;i<pathPoints.length;i++)segment(pathPoints[i-1],pathPoints[i]);
   markers.push({kind:a.kind,sourceId:f.sourceId,jointId:f.jointId,axis:a.axis,space:a.space,range:a.kind==='spin'?null:range,continuous:a.kind==='spin',value:a.value,origin,direction:d,axisEnd:add(origin,mul(d,radius)),limitPoints:a.kind==='spin'?[]:[pathPoints[0],pathPoints.at(-1)],currentPoint:point(a.value),pathPoints});
  }
 }
 return {faces,markers};
}
{
 const frame={sourceId:'arm',jointId:'j',pivot:[0,.3,0],angularOrigin:[0,0,0],axes:[{kind:'slide',axis:'y',direction:[0,1,0],range:[-.2,.4],value:.3},{kind:'rotate',axis:'z',direction:[0,0,1],reference:[1,0,0],range:[0,90],value:45},{kind:'spin',axis:'x',direction:[1,0,0],reference:[0,1,0],range:null,value:30},{kind:'rotate',axis:'x',direction:[1,0,0],reference:[0,1,0],range:null,value:0}]};
 const before=JSON.stringify(frame),g=possibleJointGeometry([frame]),near=(a,b)=>a.every((v,k)=>Math.abs(v-b[k])<1e-8);
 assert.equal(g.markers.length,3);assert.ok(g.faces.length>0);
 assert.ok(near(g.markers[0].limitPoints[0],[0,-.2,0])&&near(g.markers[0].limitPoints[1],[0,.4,0]));
 assert.ok(near(g.markers[1].limitPoints[1],[0,.105,0]));
 assert.equal(g.markers[2].continuous,true);assert.equal(g.markers[2].limitPoints.length,0);
 assert.equal(JSON.stringify(frame),before);
 console.log('VIEW-LAYERS01e5a PASS defined local slide/rotation limits, explicit continuous spin, unknown limits omitted, read-only XYZ');
}
patch('02cz-3d.js',[
 ["plannedRoutes:false,actualRoutes:false,routeScope:'selected',interactiveGuides:true,whole:true,opacity:100},viewActualTrace=", "plannedRoutes:false,actualRoutes:false,possibleRoutes:false,routeScope:'selected',interactiveGuides:true,whole:true,opacity:100},viewPossibleGeometry={faces:[],markers:[]},viewActualTrace="],
 ["function viewGuideCandidates(){",possibleJointGeometry.toString()+"\nfunction viewGuideCandidates(){"],
 ["  actualRouteStatus:()=>","  possibleRouteStatus:()=>({markers:viewPossibleGeometry.markers.length,faces:viewPossibleGeometry.faces.length}),\n  possibleRouteMarkers:()=>JSON.parse(JSON.stringify(viewPossibleGeometry.markers)),\n  actualRouteStatus:()=>"],
 ["const actualRoutes=next.actualRoutes??viewLayerFlags.actualRoutes;if(typeof actualRoutes!=='boolean')return false;", "const actualRoutes=next.actualRoutes??viewLayerFlags.actualRoutes,possibleRoutes=next.possibleRoutes??viewLayerFlags.possibleRoutes;if(typeof actualRoutes!=='boolean'||typeof possibleRoutes!=='boolean')return false;\n   const possibleChanged=possibleRoutes!==viewLayerFlags.possibleRoutes;"],
 ["plannedRoutes,actualRoutes,routeScope,interactiveGuides,whole:next.whole", "plannedRoutes,actualRoutes,possibleRoutes,routeScope,interactiveGuides,whole:next.whole"],
 ["if(!viewLayerFlags.motionAxes)viewMotionCache=null;", "if(!viewLayerFlags.motionAxes&&!possibleRoutes)viewMotionCache=null;\n   if(possibleChanged&&possibleRoutes&&window.AstralAnimationBridge?.status?.().kind==='animate')window.AstralAnimator?.refreshViewLayers?.();"],
 ["viewMotionCache=viewLayerFlags?.motionAxes?new Map():null;", "viewMotionCache=(viewLayerFlags?.motionAxes||viewLayerFlags?.possibleRoutes)?new Map():null;"],
 ["function buildGeometryNative(){\n  viewActualGeometry=", "function buildGeometryNative(){\n  viewPossibleGeometry={faces:[],markers:[]};viewActualGeometry="],
 ["limitPoints:m.limitPoints.map(point),currentPoint:m.currentPoint?point(m.currentPoint):null", "limitPoints:m.limitPoints.map(point),currentPoint:m.currentPoint?point(m.currentPoint):null,...(Array.isArray(m.pathPoints)?{pathPoints:m.pathPoints.map(point)}:{})"],
 ["if(viewLayerFlags.motionAxes&&window.AstralJointD07f?.describeMotionFrames){", "if(viewLayerFlags.possibleRoutes&&window.AstralJointD07f?.describeMotionFrames){\n   const bridge=window.AstralAnimationBridge,selectedId=bridge?.selection?.()?.id,offsets=new Map();\n   for(const [i,shift] of viewExplosion.offsets){const p=assembledVisual[i];if(typeof p?._n3==='string'&&typeof p.sourceId==='string')offsets.set(p._n3+'\\0'+p.sourceId,shift);}\n   const parts=viewLayerFlags.routeScope==='all'?assembledVisual:assembledVisual.filter(p=>'group:'+p._n3===selectedId);\n   const status=bridge?.status?.();viewPossibleGeometry=viewMotionCollect(parts,status?.active?status.ids:[],viewMotionCache,window.AstralJointD07f.describeMotionFrames,possibleJointGeometry,viewMotionSamePoints,viewMotionWorld,offsets);\n   for(const f of viewPossibleGeometry.faces)skinPolygons.push(f);\n  }\n  if(viewLayerFlags.motionAxes&&window.AstralJointD07f?.describeMotionFrames){"],
 ["if(viewLayerFlags?.explosion>0||viewLayerFlags?.plannedRoutes||viewLayerFlags?.actualRoutes) {buildGeometry();schedule();}", "if(viewLayerFlags?.explosion>0||viewLayerFlags?.plannedRoutes||viewLayerFlags?.actualRoutes||viewLayerFlags?.possibleRoutes) {buildGeometry();schedule();}"]
]);
patch('ui01c.js',[
 ["['actualRoutes','Toteutunut liikerata','Actual motion trail'],['interactiveGuides'", "['actualRoutes','Toteutunut liikerata','Actual motion trail'],['possibleRoutes','Mahdollinen nivelliike','Possible joint motion'],['interactiveGuides'"],
 ["plannedRoutes:false,actualRoutes:false,routeScope:'selected',interactiveGuides:true,whole:true,opacity:100});", "plannedRoutes:false,actualRoutes:false,possibleRoutes:false,routeScope:'selected',interactiveGuides:true,whole:true,opacity:100});"],
 ["const routeScopeSelect=viewSelect('menu-core02-route-scope'", "area.append(el('p',null,tr('Pisteviiva näyttää vain määritetyn nivelen liikerajan tai jatkuvan pyörimisen. Kaaren säde on opaste, ei osan kulkureitti.','Dotted guide shows only a defined joint limit or continuous rotation. Arc radius is a guide, not the path of a part.')));\n const routeScopeSelect=viewSelect('menu-core02-route-scope'"]
]);

 // VIEW-LAYERS01f1: independent viewport display-state contract.
 // Geometry, actor selection, camera, project and clock remain native/shared.
 // No visible auxiliary switches until the renderer consumes this state.
function createViewportLayerState(defaults){
 const keys=Object.keys(defaults);
 const enums={dependencyKind:['all','structure','magnet'],dependencyDepth:['all','one','two'],explosionScope:['all','selected'],routeScope:['all','selected']};
 const valid=(key,value)=>{
  if(typeof defaults[key]==='boolean')return typeof value==='boolean';
  if(key==='opacity')return Number.isInteger(value)&&value>=5&&value<=100;
  if(key==='explosion')return Number.isInteger(value)&&value>=0&&value<=100;
  return !!enums[key]?.includes(value);
 };
 if(keys.some(k=>!valid(k,defaults[k])))throw Error('VIEW-LAYERS01f1 invalid default');
 const baseline=Object.freeze({...defaults});
 let aux={...baseline};
 function normalize(current,delta){
  if(!delta||typeof delta!=='object'||Array.isArray(delta))return null;
  const next={...current};
  for(const key of Object.keys(delta)){
   if(!Object.hasOwn(baseline,key)||!valid(key,delta[key]))return null;
   next[key]=delta[key];
  }
  return next;
 }
 return Object.freeze({
  defaults:()=>({...baseline}),
  normalize,
  state:()=>({...aux}),
  set(delta){const next=normalize(aux,delta);if(!next)return false;aux=next;return true;},
  reset(){aux={...baseline};return {...aux};}
 });
}
{
 const base={bones:false,joints:false,magnets:false,motionAxes:false,explosion:0,dependencies:false,dependencyKind:'all',dependencyDepth:'all',explosionScope:'all',plannedRoutes:false,actualRoutes:false,possibleRoutes:false,routeScope:'selected',interactiveGuides:true,whole:true,opacity:100};
 const state=createViewportLayerState(base),before=JSON.stringify(base);
 assert.ok(state.set({whole:false,bones:true,explosion:75,routeScope:'all',actualRoutes:true}));
 assert.equal(state.state().explosion,75);assert.equal(base.explosion,0);
 const copy=state.state();copy.explosion=11;assert.equal(state.state().explosion,75);
 const saved=JSON.stringify(state.state());
 for(const invalid of [{opacity:0},{explosion:101},{routeScope:'bad'},{bones:1},{camera:[0,0,0]},{whole:true,opacity:101},null]){assert.equal(state.set(invalid),false);assert.equal(JSON.stringify(state.state()),saved);}
 assert.deepEqual(state.normalize(base,{opacity:35}),{...base,opacity:35});
 assert.equal(JSON.stringify(base),before);assert.deepEqual(state.reset(),base);
 console.log('VIEW-LAYERS01f1 PASS independent auxiliary view flags, immutable defaults/copies, atomic rejection, all layer scopes and exact reset');
}
patch('02cz-3d.js',[
 ["function viewGuideCandidates(){",createViewportLayerState.toString()+"\nfunction viewGuideCandidates(){"],
 ["window.AstralViewLayers01=Object.freeze({","const viewAuxLayerState=createViewportLayerState(viewLayerFlags);\nwindow.AstralViewLayers01=Object.freeze({\n  viewportState:viewport=>viewport==='main'?{...viewLayerFlags}:viewport==='aux'?viewAuxLayerState.state():null,\n  viewportDefaults:()=>viewAuxLayerState.defaults(),"],
 ["set(next){if(!window.AstralMenuCorePilot||!next||","set(next){if(!window.AstralMenuCorePilot||!next||!viewAuxLayerState.normalize(viewLayerFlags,next)||"]
]);

 // VIEW-LAYERS01f2a: native shared XYZ renderer, distinct render batches.
 // Only auxiliary display geometry is rebuilt; same shader, clock and source
 // strokes. A second GPU buffer is a transient vertex batch, not a scene.
{
 const file=dir+'02cz-3d.js';let source=fs.readFileSync(file,'utf8');
 const replace=(a,b)=>{assert.equal(source.split(a).length,2,'VIEW-LAYERS01f2a '+a);source=source.replace(a,()=>b);};
 replace('const viewAuxLayerState=createViewportLayerState(viewLayerFlags);',`const viewAuxLayerState=createViewportLayerState(viewLayerFlags);
 const viewAuxSupported=new Set(['whole','opacity','bones','joints','magnets','explosion','dependencies','dependencyKind','dependencyDepth','explosionScope']);
 let viewAuxBuilding=false,viewAuxRevision=0,viewMainRevision=0,viewAuxBatch=null,viewAuxGpu=null,viewAuxPass=null;
 function viewAuxInvalidate(){viewAuxRevision++;viewAuxBatch=null;schedule();}
 function viewAuxDraw(passes,pos,col){
  const flags=viewAuxLayerState.state(),main=viewLayerFlags;
  const differs=Object.keys(flags).some(k=>flags[k]!==main[k]);
  if(!differs){passes();viewAuxPass={shared:true,flags,vertices:count,faces:viewLayerNativeStats.faces};return;}
  const old={flags:main,skin:skinPolygons,stats:viewLayerNativeStats,layers:viewLayerGeometry,explosion:viewExplosion,dependencies:viewDependencyGeometry,motion:viewMotionGeometry,possible:viewPossibleGeometry,route:viewRouteGeometry,actual:viewActualGeometry,cache:viewRouteCache,count,water:sh01WaterStart};
  try{
   if(!viewAuxBatch||viewAuxBatch.mainRevision!==viewMainRevision||viewAuxBatch.auxRevision!==viewAuxRevision){
    viewAuxBuilding=true;viewLayerFlags=flags;viewRouteCache=new Map();
    try{buildGeometryNative();}finally{viewAuxBuilding=false;}
    if(!viewAuxBatch)throw Error('Missing auxiliary native vertex batch');
    viewAuxGpu=viewAuxGpu||gl.createBuffer();if(!viewAuxGpu)throw Error('Auxiliary vertex buffer unavailable');
    gl.bindBuffer(gl.ARRAY_BUFFER,viewAuxGpu);gl.bufferData(gl.ARRAY_BUFFER,viewAuxBatch.floats,gl.STATIC_DRAW);
    viewAuxBatch.floats=null;
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,viewAuxGpu);
   gl.vertexAttribPointer(pos,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(col,4,gl.FLOAT,false,28,12);
   count=viewAuxBatch.count;sh01WaterStart=viewAuxBatch.water;
   passes();
   viewAuxPass={shared:false,flags,vertices:count,faces:viewAuxBatch.faces,shifted:viewAuxBatch.shifted,markers:viewAuxBatch.markers};
  }finally{
   viewAuxBuilding=false;viewLayerFlags=old.flags;skinPolygons=old.skin;viewLayerNativeStats=old.stats;viewLayerGeometry=old.layers;viewExplosion=old.explosion;viewDependencyGeometry=old.dependencies;viewMotionGeometry=old.motion;viewPossibleGeometry=old.possible;viewRouteGeometry=old.route;viewActualGeometry=old.actual;viewRouteCache=old.cache;count=old.count;sh01WaterStart=old.water;
   puppetTexture.geometry(skinPolygons.filter(f=>f.puppetUV?.length===3).length);
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(col,4,gl.FLOAT,false,28,12);
  }
 }`);
 replace('viewportDefaults:()=>viewAuxLayerState.defaults(),',`viewportDefaults:()=>viewAuxLayerState.defaults(),
  setAux:delta=>{if(!window.AstralMenuCorePilot||!delta||Object.keys(delta).some(k=>!viewAuxSupported.has(k))||!viewAuxLayerState.set(delta))return false;viewAuxInvalidate();return true;},
  resetAux:()=>{viewAuxLayerState.reset();viewAuxInvalidate();return true;},
  auxiliaryPass:()=>viewAuxPass?JSON.parse(JSON.stringify(viewAuxPass)):null,`);
 replace('const floats=new Float32Array(data);',`const floats=new Float32Array(data);
  if(viewAuxBuilding){viewAuxBatch={mainRevision:viewMainRevision,auxRevision:viewAuxRevision,floats,count:data.length/7,water:sh01WaterStart,faces:viewLayerNativeStats.faces,shifted:viewExplosion.shifted,markers:viewLayerGeometry.bones.length+viewLayerGeometry.joints.length+viewLayerGeometry.magnets.length};return;}
  viewMainRevision++;`);
 const at=source.indexOf('miniView.paint(w,h,()=>{'),end=source.indexOf('});',at);
 assert.ok(at>=0&&end>at,'VIEW-LAYERS01f2a existing mini draw callback');
 const prev=source.slice(at,end+3);
 assert.equal((prev.match(/gl\.drawArrays\(/g)||[]).length,2,'native opaque and transparent draw calls');
 replace(prev,prev.replace('miniView.paint(w,h,()=>{','miniView.paint(w,h,()=>viewAuxDraw(()=>{').replace(/\}\);$/,'},pos,col));'));
 new vm.Script(source);fs.writeFileSync(file,source);
 console.log('VIEW-LAYERS01f2a PASS existing native GPU passes reused for independent auxiliary render batch and state restoration');
}

 // VIEW-LAYERS01f2b: sample the native frame once when either viewport requests
 // motion data. Visibility, scope and draw batches stay viewport-local.
patch('02cz-3d.js',[
 ["const viewAuxSupported=new Set(['whole','opacity','bones','joints','magnets','explosion','dependencies','dependencyKind','dependencyDepth','explosionScope']);",
  "const viewAuxSupported=new Set(['whole','opacity','bones','joints','magnets','motionAxes','explosion','dependencies','dependencyKind','dependencyDepth','explosionScope','plannedRoutes','actualRoutes','possibleRoutes','routeScope']);\n function viewAnyLayer(key){return !!(viewLayerFlags[key]||viewAuxLayerState.state()[key]);}\n function viewAuxChange(delta,reset=false){const prev=viewAuxLayerState.state();if(reset)viewAuxLayerState.reset();else if(!delta||Object.keys(delta).some(k=>!viewAuxSupported.has(k))||!viewAuxLayerState.set(delta))return false;\n const next=viewAuxLayerState.state();if(!viewAnyLayer('actualRoutes')){viewActualTrace.traces.clear();viewActualTrace.last=null;viewActualTrace.discontinuous=false;}\n if(!viewAnyLayer('plannedRoutes')){viewRouteCache.clear();viewRouteFrameEntries=null;}if(!viewAnyLayer('motionAxes')&&!viewAnyLayer('possibleRoutes'))viewMotionCache=null;\n viewAuxInvalidate();if(['plannedRoutes','motionAxes','possibleRoutes'].some(k=>next[k]&&!prev[k])&&window.AstralAnimationBridge?.status?.().kind==='animate')window.AstralAnimator?.refreshViewLayers?.();return true;}\n function viewRouteCounts(){return {planned:viewRouteGeometry.paths.length,plannedMarkers:viewRouteGeometry.markers.length,actual:viewActualGeometry.paths.length,possible:viewPossibleGeometry.markers.length,motion:viewMotionGeometry.markers.length};}"],
 ["setAux:delta=>{if(!window.AstralMenuCorePilot||!delta||Object.keys(delta).some(k=>!viewAuxSupported.has(k))||!viewAuxLayerState.set(delta))return false;viewAuxInvalidate();return true;},\n  resetAux:()=>{viewAuxLayerState.reset();viewAuxInvalidate();return true;},",
  "setAux:delta=>!!window.AstralMenuCorePilot&&viewAuxChange(delta),\n  resetAux:()=>!!window.AstralMenuCorePilot&&viewAuxChange(null,true),"],
 ["shared:true,flags,vertices:count,faces:viewLayerNativeStats.faces","shared:true,flags,vertices:count,faces:viewLayerNativeStats.faces,routes:viewRouteCounts()"],
 ["markers:viewAuxBatch.markers};","markers:viewAuxBatch.markers,routes:viewAuxBatch.routes};"],
 ["markers:viewLayerGeometry.bones.length+viewLayerGeometry.joints.length+viewLayerGeometry.magnets.length};return;}","markers:viewLayerGeometry.bones.length+viewLayerGeometry.joints.length+viewLayerGeometry.magnets.length,routes:viewRouteCounts()};return;}"],
 ["viewRouteFrameEntries=viewLayerFlags?.plannedRoutes?validEntries","viewRouteFrameEntries=viewAnyLayer('plannedRoutes')?validEntries"],
 ["viewMotionCache=(viewLayerFlags?.motionAxes||viewLayerFlags?.possibleRoutes)?new Map():null;","viewMotionCache=(viewAnyLayer('motionAxes')||viewAnyLayer('possibleRoutes'))?new Map():null;"],
 ["if(!viewLayerFlags.motionAxes&&!possibleRoutes)viewMotionCache=null;","if(!viewAnyLayer('motionAxes')&&!viewAnyLayer('possibleRoutes'))viewMotionCache=null;"],
 ["if(!actualRoutes){viewActualTrace.traces.clear();","if(!viewAnyLayer('actualRoutes')){viewActualTrace.traces.clear();"],
 ["if(!plannedRoutes){viewRouteCache.clear();viewRouteFrameEntries=null;}","if(!viewAnyLayer('plannedRoutes')){viewRouteCache.clear();viewRouteFrameEntries=null;}"],
 ["if(viewLayerFlags?.actualRoutes){const scene=window.AstralAnimator","if(viewAnyLayer('actualRoutes')){const scene=window.AstralAnimator"],
 ["if(viewLayerFlags?.explosion>0||viewLayerFlags?.plannedRoutes||viewLayerFlags?.actualRoutes||viewLayerFlags?.possibleRoutes) {buildGeometry();schedule();}","if(viewLayerFlags?.explosion>0||viewAuxLayerState.state().explosion>0||viewAnyLayer('plannedRoutes')||viewAnyLayer('actualRoutes')||viewAnyLayer('possibleRoutes')) {buildGeometry();schedule();}"]
]);
console.log('VIEW-LAYERS01f2b native shared motion sampling demand and independent route batches wired; browser acceptance pending');

 // VIEW-LAYERS01f3a: one owned Views menu; target selects the render viewport.
 // Auxiliary route rendering is available, but guide picking/fit stays in the
 // main view until the auxiliary hit test and camera fitting are verified.
patch('ui01c.js',[
 ["function renderViewLayers(){\n const api=window.AstralViewLayers01;list.replaceChildren();",
  "let viewLayerTarget='main';\nfunction renderViewLayers(){\n const native=window.AstralViewLayers01;list.replaceChildren();\n const aux=viewLayerTarget==='aux';\n const api=!native?null:aux?{state:()=>native.viewportState('aux'),set:next=>{const delta={...next};delete delta.interactiveGuides;return native.setAux(delta);}}:native;"],
 ["const initial=api.state();\n const guidePanel=",
  "const targetLabel=el('label',null,tr('Muokattava näkymä','View to edit'));targetLabel.htmlFor='menu-core02-view-target';\n const target=el('select','menu-core02-view-target');target.style.cssText='min-height:44px;width:100%';\n for(const [v,fi,english] of [['main','Pääikkuna','Main view'],['aux','Apuikkuna','Auxiliary view']]){const opt=el('option',null,tr(fi,english));opt.value=v;target.append(opt);}\n target.value=viewLayerTarget;target.onchange=()=>{viewLayerTarget=target.value==='aux'?'aux':'main';renderViewLayers();};area.append(targetLabel,target);\n if(aux)area.append(el('p',null,tr('Asetukset koskevat vain apuikkunaa. Avaa apuikkuna pupusta ja sulje valikko nähdäksesi muutokset.','Settings affect only the auxiliary view. Open it using the rabbit and close this menu to see the changes.')));\n const initial=api.state();\n const guidePanel="],
 ["const label=el('label',null),input=el('input',null);input.type='checkbox';input.checked=initial[key];input.dataset.viewLayer=key;",
  "if(aux&&key==='interactiveGuides')continue;\n  const label=el('label',null),input=el('input',null);input.type='checkbox';input.checked=initial[key];input.dataset.viewLayer=key;"],
 ["area.append(button('menu-core02-route-fit',","if(!aux)area.append(button('menu-core02-route-fit',"],
 ["Katkoviiva näyttää määritetyn reittikohteen. Pysäytä toisto ja piilota Kokonaisuus, niin voit valita reitin aikapisteen napauttamalla.",
  "Katkoviiva näyttää määritetyn reittikohteen. Pääikkunassa voit valita aikapisteen napauttamalla, kun toisto on pysäytetty ja Kokonaisuus piilotettu."],
 ["Dashed line shows the authored route target. Pause playback and hide Whole model to tap a route time marker.",
  "Dashed line shows the authored route target. In the main view, pause playback and hide Whole model to tap a route time marker."]
]);
console.log('VIEW-LAYERS01f3a single owned Views menu with independent main/aux target; native main-only guide actions preserved');

 // VIEW-LAYERS01f4a: use the actually drawn auxiliary XYZ route markers and
 // its native pick projection. The existing guide time validator owns seeks.
patch('02cz-3d.js',[
 ["'possibleRoutes','routeScope']);\n function viewAnyLayer", "'possibleRoutes','routeScope','interactiveGuides']);\n function viewAnyLayer"],
 ["let viewAuxBuilding=false,viewAuxRevision=0,viewMainRevision=0,viewAuxBatch=null,viewAuxGpu=null,viewAuxPass=null;",
  "let viewAuxBuilding=false,viewAuxRevision=0,viewMainRevision=0,viewAuxBatch=null,viewAuxGpu=null,viewAuxPass=null;\n let viewGuideTargetPending=null,viewAuxGuideMarkers=[],viewAuxGuideIds=[],viewAuxGuideSelected=null,viewAuxGuideDrawRevision=null;\n function viewAuxGuideCandidates(){const byId=new Map(viewAuxGuideMarkers.map(m=>[m.id,m]));return viewAuxGuideIds.map(id=>byId.get(id)).filter(Boolean);}\n function viewAuxGuideSeek(id){const m=viewAuxGuideCandidates().find(m=>m.id===id);if(!m||m.role==='current')return false;const api=window.AstralAnimator,scene=api?.scene?.();const at=guideTimelineTime(m,scene,window.AstralSequencerD08b,window.AstralRouteFollowerD07b,{duration:window.AstralClock07?.duration,nativeTime:window.AstralClock08?.nativeTime});if(at===null||typeof api?.previewAt!=='function')return false;api.previewAt(at);return true;}\n function viewAuxGuidePick(x,y){const flags=viewAuxLayerState.state(),rev=viewAuxGuideDrawRevision;if(!flags.plannedRoutes||flags.whole||!flags.interactiveGuides||!viewGuideOwnerReady()||!miniView.status().visible||b13cTarget||b13Selecting||magnetOn||!rev||rev.main!==viewMainRevision||rev.aux!==viewAuxRevision)return false;\n const ids=miniView.withPickProjection(()=>guideHitCandidates(viewAuxGuideMarkers,x,y,projectEndpoint));viewAuxGuideIds=ids||[];viewAuxGuideSelected=viewAuxGuideIds.length===1?viewAuxGuideIds[0]:null;if(!viewAuxGuideIds.length)return false;\n queueMicrotask(()=>{if(viewAuxGuideIds.length&&viewGuideOwnerReady()){if(viewAuxGuideSelected)viewAuxGuideSeek(viewAuxGuideSelected);viewGuideTargetPending='aux';window.AstralMenuCore01.openHeader('views');}});return true;}\n function viewAuxGuideRendered(markers){viewAuxGuideMarkers=markers;viewAuxGuideDrawRevision={main:viewMainRevision,aux:viewAuxRevision};}"],
 ["const next=viewAuxLayerState.state();if(!viewAnyLayer('actualRoutes'))",
  "const next=viewAuxLayerState.state();if(!next.plannedRoutes||next.whole||!next.interactiveGuides||next.routeScope!==prev.routeScope){viewAuxGuideIds=[];viewAuxGuideSelected=null;}if(!viewAnyLayer('actualRoutes'))"],
 ["if(!differs){passes();viewAuxPass=", "if(!differs){passes();viewAuxGuideRendered(viewRouteGeometry.markers);viewAuxPass="],
 ["   passes();\n   viewAuxPass={shared:false", "   passes();viewAuxGuideRendered(viewAuxBatch.routeMarkers);\n   viewAuxPass={shared:false"],
 ["routes:viewRouteCounts()};return;}\n  viewMainRevision++;", "routes:viewRouteCounts(),routeMarkers:viewRouteGeometry.markers};return;}\n  viewMainRevision++;"],
 ["  auxiliaryPass:()=>viewAuxPass?JSON.parse(JSON.stringify(viewAuxPass)):null,",
  "  auxiliaryPass:()=>viewAuxPass?JSON.parse(JSON.stringify(viewAuxPass)):null,\n  auxiliaryGuideMarkers:()=>JSON.parse(JSON.stringify(viewAuxGuideMarkers)),\n  guideChoicesAux:()=>JSON.parse(JSON.stringify(viewAuxGuideCandidates())),\n  selectedGuideAux:()=>JSON.parse(JSON.stringify(viewAuxGuideCandidates().find(m=>m.id===viewAuxGuideSelected)||null)),\n  chooseGuideAux:id=>{if(!viewAuxGuideCandidates().some(m=>m.id===id))return false;viewAuxGuideSelected=id;viewAuxGuideSeek(id);return true;},\n  seekGuideAux:()=>viewAuxGuideSelected?viewAuxGuideSeek(viewAuxGuideSelected):false,\n  consumeGuideTarget:()=>{const v=viewGuideTargetPending;viewGuideTargetPending=null;return v;},"],
 ["if(viewGuideSelected)viewGuideSeek(viewGuideSelected);window.AstralMenuCore01.openHeader('views');",
  "if(viewGuideSelected)viewGuideSeek(viewGuideSelected);viewGuideTargetPending='main';window.AstralMenuCore01.openHeader('views');"],
 ["const p=projector();if(!p)return false;let hits;",
  "if(viewAuxGuidePick(x,y)){closePopup();return true;}const p=projector();if(!p)return false;let hits;"]
]);
patch('ui01c.js',[
 ["const native=window.AstralViewLayers01;list.replaceChildren();\n const aux=viewLayerTarget==='aux';",
  "const native=window.AstralViewLayers01;list.replaceChildren();\n const guideTarget=native?.consumeGuideTarget?.();if(guideTarget==='main'||guideTarget==='aux')viewLayerTarget=guideTarget;\n const aux=viewLayerTarget==='aux';"],
 ["const api=!native?null:aux?{state:()=>native.viewportState('aux'),set:next=>{const delta={...next};delete delta.interactiveGuides;return native.setAux(delta);}}:native;",
  "const api=!native?null:aux?{state:()=>native.viewportState('aux'),set:next=>native.setAux(next),guideChoices:()=>native.guideChoicesAux(),selectedGuide:()=>native.selectedGuideAux(),chooseGuide:id=>native.chooseGuideAux(id),seekGuide:()=>native.seekGuideAux()}:native;"],
 ["if(aux&&key==='interactiveGuides')continue;\n  const label=", "const label="],
 ["Katkoviiva näyttää määritetyn reittikohteen. Pääikkunassa voit valita aikapisteen napauttamalla, kun toisto on pysäytetty ja Kokonaisuus piilotettu.",
  "Katkoviiva näyttää määritetyn reittikohteen. Voit valita aikapisteen napauttamalla, kun toisto on pysäytetty ja kyseisen ikkunan Kokonaisuus piilotettu."],
 ["Dashed line shows the authored route target. In the main view, pause playback and hide Whole model to tap a route time marker.",
  "Dashed line shows the authored route target. Pause playback and hide Whole model in the chosen viewport to tap a route time marker."]
]);
console.log('VIEW-LAYERS01f4a auxiliary guide selection uses rendered native markers, shared validated seek and existing Views menu; browser acceptance pending');

 // VIEW-LAYERS01f4b: explicit route fit in the auxiliary camera only.
 // The owned menu temporarily hides the auxiliary viewport; defer the camera
 // fit until its actual drawable rectangle returns, never change main pose.
patch('02cz-3d.js',[
 ["let ortho={direction:'front',roll:0,focus:[0,0,0],distance:6,zoom:1};",
  "let pendingRouteFit=null;\n let ortho={direction:'front',roll:0,focus:[0,0,0],distance:6,zoom:1};"],
 ["function paint(w,h,passes){",
  "function requestRouteFit(points){if(!active||!scope()||!open||!Array.isArray(points)||!points.length||window.AstralAnimator?.scene?.().playing)return false;pendingRouteFit=points.map(p=>p.slice());schedule();return true;}\n function applyRouteFit(r){if(!pendingRouteFit)return;const pts=pendingRouteFit;pendingRouteFit=null;if(window.AstralAnimator?.scene?.().playing||!r.width||!r.height)return;\n if(mode()==='2d'){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const q of pts)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],q[k]);hi[k]=Math.max(hi[k],q[k]);}const focus=lo.map((v,k)=>(v+hi[k])/2);const b=e2Projection({...ortho,focus,width:r.width,height:r.height}).basis();let distance=.6;for(const q of pts){const d=q.map((v,k)=>v-focus[k]),dot=a=>a.reduce((n,v,k)=>n+v*d[k],0);distance=Math.max(distance,3.2*Math.abs(dot(b.right))*r.height/(.76*r.width),3.2*Math.abs(dot(b.up))/.76);}ortho={...ortho,focus,distance,zoom:1};}\n else{const p=defaultCameraPlan(pts,r,r.bottom);if(p)perspective={...perspective,...p,roll:0,travel:false,eye:null};}}\n function paint(w,h,passes){"],
 ["  // Same vertex buffer, shaders and draw passes, clipped to one extra viewport.",
  "  applyRouteFit(r);\n  // Same vertex buffer, shaders and draw passes, clipped to one extra viewport."],
 ["open=next;if(!open)closePopup();","open=next;if(!open){pendingRouteFit=null;closePopup();}"],
 ["return Object.freeze({paint,pickProjection,withPickProjection,",
  "return Object.freeze({paint,requestRouteFit,pickProjection,withPickProjection,"],
 ["  fitRoute:()=>!actorUiToolOwnsPointer()&&cameraDefaultFrame(true),",
  "  fitRoute:()=>!actorUiToolOwnsPointer()&&cameraDefaultFrame(true),\n  fitRouteAux:()=>{const flags=viewAuxLayerState.state();if(!flags.plannedRoutes||actorUiToolOwnsPointer()||window.AstralAnimator?.scene?.().playing)return false;const bridge=window.AstralAnimationBridge,selected=bridge?.selection?.()?.id??null;const entries=bridge?.status?.().kind==='animate'&&viewRouteFrameEntries?viewRouteFrameEntries:(window.AstralAnimator?.plannedRouteEntries?.()||[]);const records=collectPlannedRouteRecords(entries.filter(e=>bridge?.resolve?.(e.id)),selected,flags.routeScope,window.AstralRouteFollowerD07b,window.AstralRoutesD07a,new Map());const points=plannedRouteDisplayGeometry(records,selected,flags.routeScope).paths.flatMap(p=>p.samples.map(s=>s.point));return miniView.requestRouteFit(points);},"]
]);
patch('ui01c.js',[
 ["seekGuide:()=>native.seekGuideAux()}:native;", "seekGuide:()=>native.seekGuideAux(),fitRoute:()=>native.fitRouteAux()}:native;"],
 ["if(!aux)area.append(button('menu-core02-route-fit',","area.append(button('menu-core02-route-fit',"],
 ["Näytettävää liikerataa ei ole tai toisto on käynnissä.","Näytettävää liikerataa ei ole, apuikkuna on suljettu tai toisto on käynnissä."],
 ["No visible path or playback is running.","No visible path, auxiliary view closed or playback running."]
]);
console.log('VIEW-LAYERS01f4b auxiliary route fit uses actual viewport and shared route samples; browser acceptance pending');

 // VIEW-LAYERS01g1: compare only the immutable baseline of the active
 // maintenance ticket with its current saved XYZ work copy. No restore,
 // write, guessed matching or physical simulation.
function compareMaintenanceXYZ(baseline,edited){
 const fail=reason=>({ok:false,reason});
 const index=packet=>{
  const parts=JSON.parse(packet?.state?.['astral.3d.draft.02cl.v1']||'null')?.strokes;
  if(!Array.isArray(parts))throw Error('missing-geometry');
  const map=new Map();
  for(const p of parts){
   if(typeof p.sourceId!=='string'||!p.sourceId||map.has(p.sourceId)||!Array.isArray(p.points)||!p.points.length||p.points.some(q=>!Array.isArray(q)||q.length!==3||!q.every(Number.isFinite)))throw Error('unverified-part-identity');
   map.set(p.sourceId,p);
  }
  return map;
 };
 try{
  const a=index(baseline),b=index(edited),rows=[];
  const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  const pivot=p=>{const i=p?.jointRig?.pivotIndex;return Number.isInteger(i)&&i>=0&&i<p.points.length?p.points[i].slice():null;};
  for(const id of new Set([...a.keys(),...b.keys()])){
   const old=a.get(id),now=b.get(id);
   if(!old||!now){rows.push({sourceId:id,status:old?'removed':'added',beforePivot:old?pivot(old):null,afterPivot:now?pivot(now):null});continue;}
   const beforePivot=pivot(old),afterPivot=pivot(now),delta=beforePivot&&afterPivot?afterPivot.map((v,k)=>v-beforePivot[k]):null;
   const topologySame=old.points.length===now.points.length&&same(old.edges??null,now.edges??null)&&same(old.skin??null,now.skin??null);
   const geometryChanged=!same(old.points,now.points)||!topologySame;
   const jointChanged=!same(old.jointRig??null,now.jointRig??null);
   const anchorsChanged=!same(old._b13c7?.anchors??null,now._b13c7?.anchors??null);
   const linksChanged=!same(old._b13cLink??null,now._b13cLink??null)||!same(old.jointRig?.parent??null,now.jointRig?.parent??null);
   rows.push({sourceId:id,status:geometryChanged||jointChanged||anchorsChanged||linksChanged?'changed':'unchanged',geometryChanged,jointChanged,anchorsChanged,linksChanged,topologySame,beforePivot,afterPivot,delta});
  }
  return {ok:true,rows,changed:rows.filter(r=>r.status!=='unchanged').length,beforeCount:a.size,afterCount:b.size};
 }catch(e){return fail(String(e.message));}
}
{
 const key='astral.3d.draft.02cl.v1',packet=parts=>({state:{[key]:JSON.stringify({strokes:parts})}});
 const a={sourceId:'a',points:[[0,0,0],[1,0,0]],jointRig:{id:'j-a',parent:null,pivotIndex:0}};
 const b={sourceId:'b',points:[[0,1,0]],jointRig:{id:'j-b',parent:'j-a',pivotIndex:0}};
 const base=packet([a,b]),before=JSON.stringify(base);
 const edited=packet([{...a,points:[[2,0,0],[3,0,0]]},{...b,jointRig:{...b.jointRig,parent:null}}]);
 const result=compareMaintenanceXYZ(base,edited);
 assert.ok(result.ok);assert.equal(result.changed,2);assert.deepEqual(result.rows[0].delta,[2,0,0]);assert.equal(result.rows[1].linksChanged,true);
 assert.equal(compareMaintenanceXYZ(base,base).changed,0);
 assert.equal(compareMaintenanceXYZ(base,packet([a,a])).ok,false);
 assert.equal(compareMaintenanceXYZ(base,packet([a])).rows[1].status,'removed');
 assert.equal(JSON.stringify(base),before);
 console.log('VIEW-LAYERS01g1 PASS exact source identity, baseline XYZ pivot delta, changed joint parent, added/removed and duplicate rejection; no writes');
}
patch('d16zk-project-library.js',[
 ["async function inspectMaintenanceNative(){",compareMaintenanceXYZ.toString()+"\nasync function compareMaintenanceNative(){\n return projectAction(async()=>{try{\n if(!workingScope()||!workingProject())return {ok:false,reason:'workspace-unavailable'};\n if((await packets.maintenanceReturnStatus())?.status==='pending')return {ok:false,reason:'maintenance-return-pending'};\n const path=await packets.maintenancePath(),top=path.levels.at(-1);\n if(!top||workingProject()?.id!==top.workId)return {ok:false,reason:'maintenance-ticket-not-active'};\n const baseline=await packets.maintenanceBaseline(top.id);if(!baseline)return {ok:false,reason:'maintenance-baseline-missing'};\n const live=snapshot(),actual=await make(baseline.name);\n if(workingProject()?.id!==top.workId||JSON.stringify(live)!==JSON.stringify(snapshot())||JSON.stringify(actual.state)!==JSON.stringify(live)||(await packets.maintenancePath()).revision!==path.revision)return {ok:false,reason:'maintenance-live-state-conflict'};\n const comparison=compareMaintenanceXYZ(baseline,actual);return comparison.ok?{...comparison,ticketId:top.id,depth:path.levels.length}:comparison;\n }catch(e){return {ok:false,reason:String(e.message)};}});\n}\nasync function inspectMaintenanceNative(){"],
 ["inspectMaintenanceNative,inspectMaintenanceNativePath:", "compareMaintenanceNative,inspectMaintenanceNative,inspectMaintenanceNativePath:"]
]);

 // VIEW-LAYERS01g2: read-only saved-pose difference markers on the existing
 // native render pass. No invented surfaces, dependencies or collision data.
function maintenanceDeltaGeometry(rows){
 const faces=[],markers=[];
 const line=(a,b,c,w=.012)=>{
  const d=b.map((v,k)=>v-a[k]),n=Math.hypot(...d);if(n<1e-8)return;
  const q=d.map(v=>v/n),ref=Math.abs(q[1])<.9?[0,1,0]:[1,0,0],v=[q[1]*ref[2]-q[2]*ref[1],q[2]*ref[0]-q[0]*ref[2],q[0]*ref[1]-q[1]*ref[0]],l=Math.hypot(...v),u=v.map(x=>x*w/l),z=[q[1]*u[2]-q[2]*u[1],q[2]*u[0]-q[0]*u[2],q[0]*u[1]-q[1]*u[0]];
  for(const axis of [u,z]){const p=a.map((x,k)=>x+axis[k]),r=a.map((x,k)=>x-axis[k]),s=b.map((x,k)=>x+axis[k]),t=b.map((x,k)=>x-axis[k]);faces.push({v:[p,r,s],c,a:1},{v:[r,t,s],c,a:1});}
 };
 const cross=(p,c)=>{for(let k=0;k<3;k++){const a=p.slice(),b=p.slice();a[k]-=.045;b[k]+=.045;line(a,b,c,.008);}};
 const old=[.65,.68,.72],now=[.20,.85,.82];
 for(const row of rows||[]){
  if(row.status==='unchanged')continue;
  const a=row.beforePivot,b=row.afterPivot;
  if(a){cross(a,old);markers.push({sourceId:row.sourceId,kind:'before',point:a.slice()});}
  if(b){cross(b,now);markers.push({sourceId:row.sourceId,kind:'after',point:b.slice()});}
  if(a&&b&&row.delta&&Math.hypot(...row.delta)>1e-8){
   line(a,b,now,.006);const d=b.map((v,k)=>v-a[k]),n=Math.hypot(...d),q=d.map(v=>v/n),ref=Math.abs(q[1])<.9?[0,1,0]:[1,0,0],v=[q[1]*ref[2]-q[2]*ref[1],q[2]*ref[0]-q[0]*ref[2],q[0]*ref[1]-q[1]*ref[0]],l=Math.hypot(...v),h=Math.min(.06,n*.3);
   for(const sign of [-1,1])line(b,b.map((x,k)=>x-q[k]*h+sign*v[k]/l*h*.5),now,.006);
  }
 }
 return {faces,markers};
}
{
 const result=maintenanceDeltaGeometry([{sourceId:'a',status:'changed',beforePivot:[0,0,0],afterPivot:[1,0,0],delta:[1,0,0]},{sourceId:'b',status:'unchanged'}]);
 assert.equal(result.markers.length,2);assert.ok(result.faces.length>0&&result.faces.every(f=>f.v.every(p=>p.every(Number.isFinite))));
 assert.deepEqual(maintenanceDeltaGeometry([]),{faces:[],markers:[]});
 console.log('VIEW-LAYERS01g2 PASS native saved-pose comparison crosses and directional delta geometry');
}
patch('d16zk-project-library.js',[
 ["return comparison.ok?{...comparison,ticketId:top.id,depth:path.levels.length}:comparison;",
  "return comparison.ok?{...comparison,ticketId:top.id,workId:top.workId,depth:path.levels.length,draft:live['astral.3d.draft.02cl.v1']}:comparison;"]
]);
patch('02cz-3d.js',[
 ["const viewAuxLayerState=createViewportLayerState(viewLayerFlags);",maintenanceDeltaGeometry.toString()+"\nconst viewAuxLayerState=createViewportLayerState(viewLayerFlags);\n const viewMaintenanceCompare={main:null,aux:null};\n function viewMaintenanceCurrent(record){if(!record)return false;const lib=window.AstralProjectLibraryD16ZK;return lib?.working?.()?.id===record.workId&&lib.snapshot()?.['astral.3d.draft.02cl.v1']===record.draft;}\n function viewMaintenanceSet(target,record){if(!['main','aux'].includes(target))return false;if(record&&(!record.ok||!viewMaintenanceCurrent(record)))return false;viewMaintenanceCompare[target]=record?{...record,geometry:maintenanceDeltaGeometry(record.rows)}:null;viewAuxInvalidate();buildGeometry();schedule();return true;}\n function viewMaintenanceStatus(target){const r=viewMaintenanceCompare[target];return r?{active:viewMaintenanceCurrent(r),changed:r.changed,markers:r.geometry.markers.length,faces:r.geometry.faces.length}:null;}\n function viewMaintenanceFaces(){const r=viewMaintenanceCompare[viewAuxBuilding?'aux':'main'];if(!viewMaintenanceCurrent(r)||viewLayerFlags.explosion>0||window.AstralAnimator?.scene?.().playing||window.AstralAnimationBridge?.status?.().kind==='animate')return [];return r.geometry.faces;}"],
 ["const differs=Object.keys(flags).some(k=>flags[k]!==main[k]);","const differs=Object.keys(flags).some(k=>flags[k]!==main[k])||viewMaintenanceCompare.main!==viewMaintenanceCompare.aux;"],
 ["skinPolygons.push(...viewLayerGeometry.faces);","skinPolygons.push(...viewLayerGeometry.faces);skinPolygons.push(...viewMaintenanceFaces());"],
 ["viewportDefaults:()=>viewAuxLayerState.defaults(),","viewportDefaults:()=>viewAuxLayerState.defaults(),\n  setMaintenanceComparison:viewMaintenanceSet,\n  maintenanceComparisonStatus:viewMaintenanceStatus,"]
]);
patch('ui01c.js',[
 ["const initial=api.state();\n const guidePanel=",
  "const initial=api.state();\n const comparisonLib=window.AstralProjectLibraryD16ZK,comparisonTarget=viewLayerTarget;\n if(comparisonLib?.compareMaintenanceNative){const section=el('section','menu-core02-maintenance-comparison');section.style.cssText='display:grid;gap:6px';\n const current=()=>section.isConnected&&panel.open&&activeHeader==='views'&&viewLayerTarget===comparisonTarget;\n void comparisonLib.maintenancePath().then(path=>{if(!current()||!path?.levels?.length||path.levels.at(-1)?.workId!==comparisonLib.working()?.id)return;\n section.append(el('strong',null,tr('Huoltovertailu','Maintenance comparison')));\n const detail=el('p',null,tr('Tallennetut nivelpisteet: harmaa alkuperäinen, turkoosi muutettu. Näkyy lepotilassa ilman räjäytystä.','Saved joint points: grey original, turquoise changed. Visible at rest without exploded view.'));section.append(detail);\n const state=el('p','menu-core02-comparison-status');state.setAttribute('role','status');section.append(state);const say=r=>{if(current())state.textContent=r?.active?tr('Muuttuneita osia: ','Changed parts: ')+r.changed+' · '+tr('Nivelpisteitä: ','Joint points: ')+r.markers:r?tr('Vertailu vanhentunut, päivitä.','Comparison stale, refresh.'):tr('Vertailu pois.','Comparison off.');};say(native.maintenanceComparisonStatus(comparisonTarget));\n section.append(button('menu-core02-comparison-show',tr('Näytä / päivitä vertailu','Show / refresh comparison'),async()=>{const result=await comparisonLib.compareMaintenanceNative();if(!current())return;if(!result?.ok||!native.setMaintenanceComparison(comparisonTarget,result)){state.textContent=tr('Vertailu ei ole käytettävissä.','Comparison unavailable.');return;}say(native.maintenanceComparisonStatus(comparisonTarget));}));\n section.append(button('menu-core02-comparison-clear',tr('Piilota vertailu','Hide comparison'),()=>{native.setMaintenanceComparison(comparisonTarget,null);say(null);}));\n }).catch(()=>{});area.append(section);}\n const guidePanel="],
 ["area.append(button('menu-core02-views-reset',tr('Palauta normaali näkymä','Restore normal view'),()=>{api.set(","area.append(button('menu-core02-views-reset',tr('Palauta normaali näkymä','Restore normal view'),()=>{native.setMaintenanceComparison(viewLayerTarget,null);api.set("]
]);
console.log('VIEW-LAYERS01g2 saved baseline pivot comparison drawn in existing native view; full geometry and motion comparison still pending');

 // VIEW-LAYERS01g3a: original geometry from explicit stored native triangles
 // and edges. A missing triangle is not reconstructed or guessed.
function maintenanceGhostGeometry(parts){
 const faces=[],segments=[],missing=[];
 for(const p of parts||[]){
  const points=p.points||[],valid=i=>Number.isInteger(i)&&i>=0&&i<points.length&&Array.isArray(points[i])&&points[i].length===3&&points[i].every(Number.isFinite);
  let count=0;
  for(const f of p.skin?.faces||[]){
   if(!Array.isArray(f)||f.length!==3||!f.every(valid))continue;
   faces.push({v:f.map(i=>points[i].slice()),c:[.65,.68,.72],a:.24});count++;
  }
  for(const edge of p.edges||[]){
   if(!Array.isArray(edge)||edge.length!==2||!edge.every(valid))continue;
   const a=points[edge[0]],b=points[edge[1]];
   if(Math.hypot(...b.map((v,k)=>v-a[k]))<1e-8)continue;
   segments.push({sourceId:p.sourceId,a:a.slice(),b:b.slice()});count++;
  }
  if(!count)missing.push(p.sourceId);
 }
 return {faces,segments,missing};
}
{
 const p={sourceId:'p',points:[[0,0,0],[1,0,0],[0,1,0]],skin:{faces:[[0,1,2],[0,1,9]]},edges:[[0,1],[0,0]]};
 const before=JSON.stringify(p),g=maintenanceGhostGeometry([p,{sourceId:'no-topology',points:[[0,0,0]]}]);
 assert.equal(g.faces.length,1);assert.equal(g.segments.length,1);assert.deepEqual(g.missing,['no-topology']);assert.deepEqual(g.faces[0].v,p.points);assert.equal(JSON.stringify(p),before);
 console.log('VIEW-LAYERS01g3a PASS original native face/edge geometry, unsupported topology omitted, exact source unchanged');
}
patch('d16zk-project-library.js',[
 ["function compareMaintenanceXYZ(baseline,edited){",maintenanceGhostGeometry.toString()+"\nfunction compareMaintenanceXYZ(baseline,edited){"],
 ["return {ok:true,rows,changed:rows.filter(r=>r.status!=='unchanged').length,beforeCount:a.size,afterCount:b.size};",
  "return {ok:true,rows,changed:rows.filter(r=>r.status!=='unchanged').length,beforeCount:a.size,afterCount:b.size,ghost:maintenanceGhostGeometry([...a.values()])};"]
]);
patch('02cz-3d.js',[
 ["function maintenanceDeltaGeometry(rows){","function maintenanceDeltaGeometry(rows,ghost=null){"],
 ["const old=[.65,.68,.72],now=[.20,.85,.82];","const old=[.65,.68,.72],now=[.20,.85,.82];\n const ghostFaces=ghost?.faces||[];for(const f of ghostFaces)faces.push(f);\n for(const e of ghost?.segments||[])line(e.a,e.b,old,.0025);"],
 ["geometry:maintenanceDeltaGeometry(record.rows)","geometry:maintenanceDeltaGeometry(record.rows,record.ghost)"],
 ["markers:r.geometry.markers.length,faces:r.geometry.faces.length","markers:r.geometry.markers.length,faces:r.geometry.faces.length,ghostFaces:r.ghost?.faces?.length||0,ghostEdges:r.ghost?.segments?.length||0,missing:r.ghost?.missing?.length||0"],
 ["maintenanceComparisonStatus:viewMaintenanceStatus,","maintenanceComparisonStatus:viewMaintenanceStatus,\n  maintenanceComparisonRows:target=>viewMaintenanceCurrent(viewMaintenanceCompare[target])?JSON.parse(JSON.stringify(viewMaintenanceCompare[target].rows)):[],"]
]);
patch('ui01c.js',[
 ["Tallennetut nivelpisteet: harmaa alkuperäinen, turkoosi muutettu. Näkyy lepotilassa ilman räjäytystä.","Harmaa haamukuva on alkuperäinen tallennettu geometria; turkoosi näyttää nivelpisteen muutoksen. Piilota Kokonaisuus nähdäksesi alkuperäisen erikseen. Näkyy lepotilassa ilman räjäytystä."],
 ["Saved joint points: grey original, turquoise changed. Visible at rest without exploded view.","Grey ghost is the original saved geometry; turquoise shows joint-point changes. Hide Whole model to see the original separately. Visible at rest without exploded view."],
 ["+r.markers:r?tr('Vertailu vanhentunut, päivitä.'","+r.markers+' · '+tr('Alkuperäisiä pintoja: ','Original faces: ')+r.ghostFaces+' · '+tr('Särmiä: ','Edges: ')+r.ghostEdges+(r.missing?' · '+tr('Puuttuva pintatieto osissa: ','Missing topology in parts: ')+r.missing:''):r?tr('Vertailu vanhentunut, päivitä.'"]
]);
console.log('VIEW-LAYERS01g3a native baseline ghost and changed geometry comparison; browser acceptance pending');

 // VIEW-LAYERS01g3b: compare explicit native dependency references by stable
 // source identity. Unresolved references are reported, not invented.
function maintenanceDependencyDiff(before,after){
 const read=parts=>{
  const result=new Map(),groups=new Map(),uids=new Map();
  const insert=(m,key,p)=>m.set(key,m.has(key)?null:p);
  for(const p of parts){
   if(typeof p._n3==='string'&&typeof p.jointRig?.id==='string')insert(groups,p._n3+'\0'+p.jointRig.id,p);
   if(typeof p._b13cUID==='string')insert(uids,p._b13cUID,p);
  }
  const pivot=p=>p?.points?.[p.jointRig?.pivotIndex]||null;
  const center=p=>[0,1,2].map(k=>p.points.reduce((n,q)=>n+q[k],0)/p.points.length);
  const finite=q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite);
  for(const p of parts){
   if(typeof p.jointRig?.parent==='string'){
    const parent=groups.get(p._n3+'\0'+p.jointRig.parent),a=pivot(parent),b=pivot(p);
    result.set(p.sourceId+'\0structure',{kind:'structure',child:p.sourceId,parent:parent?.sourceId??null,reference:p.jointRig.parent,a:finite(a)?a.slice():null,b:finite(b)?b.slice():null});
   }
   for(const role of ['A','B']){
    const ref=p._b13cLink?.[role];if(typeof ref?.uid!=='string')continue;
    const target=uids.get(ref.uid);let a=null;
    if(target&&ref.kind==='canonical')a=target._b13c7?.anchors?.find(x=>x.role===ref.role)?.point;
    else if(target&&Number.isInteger(ref.vertex))a=target.points[ref.vertex];
    else if(target&&Number.isInteger(ref.segment)&&Number.isFinite(ref.t)&&ref.t>=0&&ref.t<=1){const x=target.points[ref.segment],y=target.points[ref.segment+1];if(finite(x)&&finite(y))a=x.map((v,k)=>v+(y[k]-v)*ref.t);}
    result.set(p.sourceId+'\0magnet\0'+role,{kind:'magnet',role,child:p.sourceId,parent:target?.sourceId??null,reference:JSON.stringify(ref),a:finite(a)?a.slice():null,b:center(p)});
   }
  }
  return result;
 };
 const a=read(before),b=read(after),changes=[];
 for(const key of new Set([...a.keys(),...b.keys()])){
  const old=a.get(key)||null,now=b.get(key)||null;
  if(JSON.stringify(old)===JSON.stringify(now))continue;
  const status=!old?'added':!now?'removed':!now.parent||!now.a||!now.b?'unresolved':old.parent!==now.parent||old.reference!==now.reference?'changed':'moved';
  changes.push({status,before:old,after:now});
 }
 return changes;
}
{
 const a={sourceId:'a',_n3:'g',points:[[0,0,0]],jointRig:{id:'a',pivotIndex:0,parent:null}},b={sourceId:'b',_n3:'g',points:[[1,0,0]],jointRig:{id:'b',pivotIndex:0,parent:'a'}};
 const original=JSON.stringify([a,b]);
 const changes=maintenanceDependencyDiff([a,b],[a,{...b,jointRig:{...b.jointRig,parent:'missing'}}]);
 assert.equal(changes.length,1);assert.equal(changes[0].status,'unresolved');assert.equal(changes[0].before.parent,'a');assert.equal(changes[0].after.a,null);
 assert.equal(maintenanceDependencyDiff([a,b],[a,b]).length,0);
 assert.equal(maintenanceDependencyDiff([a,b],[a,{...b,points:[[2,0,0]]}])[0].status,'moved');
 assert.equal(JSON.stringify([a,b]),original);
 console.log('VIEW-LAYERS01g3b PASS exact native dependency changes, missing target and XYZ movement distinguished');
}
patch('d16zk-project-library.js',[
 ["function compareMaintenanceXYZ(baseline,edited){",maintenanceDependencyDiff.toString()+"\nfunction compareMaintenanceXYZ(baseline,edited){"],
 ["ghost:maintenanceGhostGeometry([...a.values()])","ghost:maintenanceGhostGeometry([...a.values()]),dependencies:maintenanceDependencyDiff([...a.values()],[...b.values()])"]
]);
patch('02cz-3d.js',[
 ["function maintenanceDeltaGeometry(rows,ghost=null){","function maintenanceDeltaGeometry(rows,ghost=null,dependencies=[]){"],
 [" for(const row of rows||[]){\n  if(row.status==='unchanged')continue;",
  " for(const change of dependencies){for(const [edge,color] of [[change.before,[.65,.68,.72]],[change.after,change.status==='unresolved'?[1,.25,.25]:change.after?.kind==='magnet'?[.34,.66,1]:[.97,.80,.36]]]){if(edge?.a&&edge?.b)line(edge.a,edge.b,color,.005);else if(edge?.b)cross(edge.b,color);}}\n for(const row of rows||[]){\n  if(row.status==='unchanged')continue;"],
 ["geometry:maintenanceDeltaGeometry(record.rows,record.ghost)","geometry:maintenanceDeltaGeometry(record.rows,record.ghost,record.dependencies)"],
 ["missing:r.ghost?.missing?.length||0","missing:r.ghost?.missing?.length||0,dependencies:r.dependencies?.length||0,unresolved:r.dependencies?.filter(d=>d.status==='unresolved').length||0"],
 ["maintenanceComparisonRows:target=>","maintenanceComparisonDependencies:target=>viewMaintenanceCurrent(viewMaintenanceCompare[target])?JSON.parse(JSON.stringify(viewMaintenanceCompare[target].dependencies||[])):[],\n  maintenanceComparisonRows:target=>"]
]);
patch('ui01c.js',[
 ["+r.ghostEdges+(r.missing?","+r.ghostEdges+' · '+tr('Riippuvuuserot: ','Dependency differences: ')+r.dependencies+' · '+tr('Ratkaisemattomat: ','Unresolved: ')+r.unresolved+(r.missing?"]
]);
console.log('VIEW-LAYERS01g3b explicit native dependency comparison drawn in existing render pass');

 // VIEW-LAYERS01g3c: compare verified mechanical motion guides at saved
 // local time zero, using native motion-frame calculation and guide geometry.
 // These are NOT measured playback traces or swept-volume collisions.
function maintenanceMotionDiff(baseline,edited,describe,build){
 const read=packet=>{
  const parts=JSON.parse(packet.state['astral.3d.draft.02cl.v1']).strokes;
  const scene=JSON.parse(packet.state['astral.animation.scene.d05a.v1']||'null');
  const groups=new Map(),markers=new Map(),unknown=[],definitions=new Map();
  for(const p of parts){if(!p.jointRig||typeof p._n3!=='string')continue;if(!groups.has(p._n3))groups.set(p._n3,[]);groups.get(p._n3).push(p);}
  for(const [id,ps] of groups){
   const entry=scene?.entries?.find(e=>e.id==='group:'+id)||{};
   for(const p of ps)definitions.set(p.sourceId,Object.fromEntries(['jointTracks','mechanismTracks','rigOverrides'].map(key=>[key,(entry[key]||[]).filter(t=>t.partId===p.sourceId)])));
   const result=describe(ps,entry,0);if(!result?.ok){unknown.push(...ps.map(p=>p.sourceId));continue;}
   for(const m of build(result.motionFrames).markers){const key=JSON.stringify([m.sourceId,m.kind,m.axis]);if(markers.has(key)){unknown.push(m.sourceId);markers.delete(key);}else markers.set(key,m);}
  }
  return {markers,unknown,definitions};
 };
 try{
  const a=read(baseline),b=read(edited),changes=[],definitions=[];
  for(const key of new Set([...a.markers.keys(),...b.markers.keys()])){
   const old=a.markers.get(key)||null,now=b.markers.get(key)||null;
   if(a.unknown.includes(old?.sourceId||now?.sourceId)||b.unknown.includes(old?.sourceId||now?.sourceId))continue;
   if(JSON.stringify(old)!==JSON.stringify(now))changes.push({before:old,after:now});
  }
  for(const id of new Set([...a.definitions.keys(),...b.definitions.keys()]))if(JSON.stringify(a.definitions.get(id))!==JSON.stringify(b.definitions.get(id)))definitions.push(id);
  return {changes,definitions,unknown:[...new Set([...a.unknown,...b.unknown])]};
 }catch(e){return {changes:[],definitions:[],unknown:[],error:String(e.message)};}
}
{
 const draft='astral.3d.draft.02cl.v1',scene='astral.animation.scene.d05a.v1',part={sourceId:'a',_n3:'g',jointRig:{id:'j'},points:[[0,0,0]]};
 const packet=n=>({state:{[draft]:JSON.stringify({strokes:[part]}),[scene]:JSON.stringify({entries:[{id:'group:g',rigOverrides:[{partId:'a',n}]}]})}});
 const describe=(_,e)=>({ok:true,motionFrames:[{sourceId:'a',kind:'slide',axis:'x',pathPoints:[[0,0,0],[e.rigOverrides[0].n,0,0]]}]}),build=markers=>({markers});
 const a=packet(1),b=packet(2),copy=JSON.stringify(a),r=maintenanceMotionDiff(a,b,describe,build);
 assert.equal(r.changes.length,1);assert.deepEqual(r.changes[0].after.pathPoints[1],[2,0,0]);assert.deepEqual(r.definitions,['a']);assert.equal(maintenanceMotionDiff(a,a,describe,build).changes.length,0);assert.equal(JSON.stringify(a),copy);
 console.log('VIEW-LAYERS01g3c PASS saved mechanical guide comparison and changed motion definitions');
}
patch('d16zk-project-library.js',[
 ["function compareMaintenanceXYZ(baseline,edited){",maintenanceMotionDiff.toString()+"\n"+possibleJointGeometry.toString()+"\nfunction compareMaintenanceXYZ(baseline,edited){"],
 ["return comparison.ok?{...comparison,ticketId:top.id,workId:top.workId,depth:path.levels.length,draft:live['astral.3d.draft.02cl.v1']}:comparison;",
  "return comparison.ok?{...comparison,motion:maintenanceMotionDiff(baseline,actual,window.AstralJointD07f.describeMotionFrames,possibleJointGeometry),ticketId:top.id,workId:top.workId,depth:path.levels.length,draft:live['astral.3d.draft.02cl.v1'],scene:live['astral.animation.scene.d05a.v1']}:comparison;"]
]);
patch('02cz-3d.js',[
 ["function maintenanceDeltaGeometry(rows,ghost=null,dependencies=[]){","function maintenanceDeltaGeometry(rows,ghost=null,dependencies=[],motion=null){"],
 [" for(const change of dependencies){"," for(const change of motion?.changes||[]){for(const [m,c] of [[change.before,[.65,.68,.72]],[change.after,[.35,.86,.75]]]){const points=m?.pathPoints||[];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];line(a,a.map((v,k)=>v+(b[k]-v)*.55),c,.003);}}}\n for(const change of dependencies){"],
 ["geometry:maintenanceDeltaGeometry(record.rows,record.ghost,record.dependencies)","geometry:maintenanceDeltaGeometry(record.rows,record.ghost,record.dependencies,record.motion)"],
 ["return lib?.working?.()?.id===record.workId&&lib.snapshot()?.['astral.3d.draft.02cl.v1']===record.draft;",
  "if(lib?.working?.()?.id!==record.workId)return false;const live=lib.snapshot();return live?.['astral.3d.draft.02cl.v1']===record.draft&&live?.['astral.animation.scene.d05a.v1']===record.scene;"],
 ["unresolved:r.dependencies?.filter(d=>d.status==='unresolved').length||0","unresolved:r.dependencies?.filter(d=>d.status==='unresolved').length||0,motionChanges:r.motion?.changes?.length||0,motionDefinitions:r.motion?.definitions?.length||0,motionUnknown:r.motion?.unknown?.length||0,motionError:r.motion?.error||null"],
 ["maintenanceComparisonDependencies:target=>","maintenanceComparisonMotion:target=>viewMaintenanceCurrent(viewMaintenanceCompare[target])?JSON.parse(JSON.stringify(viewMaintenanceCompare[target].motion)):null,\n  maintenanceComparisonDependencies:target=>"]
]);
patch('ui01c.js',[
 ["+r.unresolved+(r.missing?","+r.unresolved+' · '+tr('Mekaanisten liikerajojen erot (t=0): ','Mechanical guide differences (t=0): ')+r.motionChanges+' · '+tr('Muuttuneet liikeasetukset: ','Changed motion settings: ')+r.motionDefinitions+(r.motionUnknown||r.motionError?' · '+tr('Liikevertailu osin puuttuu','Motion comparison partly unavailable'):'')+(r.missing?"]
]);
console.log('VIEW-LAYERS01g3c native saved mechanical guides and definition changes compared; not playback trace comparison');

// VIEW-LAYERS01g3d1: bounded read-only joint pivot sampling groundwork.
// Local assembly XYZ, not global actor trajectory or measured playback.
function maintenancePivotTrace(packet,describe,sequencer){
 const draft='astral.3d.draft.02cl.v1',sceneKey='astral.animation.scene.d05a.v1';
 const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 const traces=[],unknown=[];
 try{
  const parts=JSON.parse(packet.state[draft]).strokes,scene=JSON.parse(packet.state[sceneKey]||'null');
  const groups=new Map();
  for(const p of parts){if(!p.jointRig||typeof p._n3!=='string')continue;if(!groups.has(p._n3))groups.set(p._n3,[]);groups.get(p._n3).push(p);}
  if(!groups.size)return {traces,unknown,approximate:true};
  if(!scene||!Array.isArray(scene.entries)||!Array.isArray(scene.timeline?.sections)||!scene.timeline.sections.length||!sequencer?.locate||!sequencer?.frame||typeof describe!=='function')return {traces,unknown:['timeline-unavailable'],approximate:true};
  const first=sequencer.locate(scene.timeline,0),total=first?.total;
  if(!Number.isFinite(total)||total<=0)return {traces,unknown:['timeline-duration'],approximate:true};
  if(scene.timeline.sections.length>32||parts.length>256||groups.size>32)return {traces,unknown:['sampling-budget'],approximate:true};
  let begin=0,budget=0;
  const seen=new Set();
  for(const section of scene.timeline.sections){
   const duration=section.duration,end=begin+duration;
   if(typeof section.id!=='string'||seen.has(section.id)||!Number.isFinite(duration)||duration<.01||end>total+1e-6)return {traces:[],unknown:['invalid-section'],approximate:true};
   seen.add(section.id);
   // Centisecond samples use the existing sequencer; never connect two sections.
   const last=Math.max(0,Math.floor(duration*100+1e-8)-1),steps=Math.min(64,last);
   const times=[...new Set(Array.from({length:steps+1},(_,i)=>Math.round(last*i/Math.max(1,steps))/100))];
   const rows=new Map(),bad=new Set();
   for(const time of times){
    const at=Math.round((begin+time)*100)/100,loc=sequencer.locate(scene.timeline,at),frame=sequencer.frame(scene.timeline,scene.entries,at);
    if(!loc||Math.abs(loc.begin-begin)>1e-6||Math.abs(loc.localTime-time)>1e-6||!Array.isArray(frame?.entries))return {traces:[],unknown:['timeline-mapping'],approximate:true};
    for(const [group,ps] of groups){
     const key=JSON.stringify([section.id,group]);
     if(bad.has(key))continue;
     const e=frame.entries.find(x=>x.id==='group:'+group);
     if(!e){bad.add(key);continue;}
     budget+=ps.length;if(budget>16384)return {traces:[],unknown:['sampling-budget'],approximate:true};
     const result=describe(ps,e,loc.localTime);
     if(!result?.ok||!Array.isArray(result.motionFrames)){bad.add(key);continue;}
     const ids=new Set();
     for(const f of result.motionFrames){
      if(typeof f.sourceId!=='string'||ids.has(f.sourceId)||!valid(f.pivot)){bad.add(key);break;}
      ids.add(f.sourceId);
      const id=JSON.stringify([section.id,group,f.sourceId]);
      if(!rows.has(id))rows.set(id,{id,section:section.id,group,sourceId:f.sourceId,samples:[]});
      rows.get(id).samples.push({time,point:f.pivot.slice()});
     }
    }
   }
   for(const [key,row] of rows){
    if(bad.has(JSON.stringify([row.section,row.group]))||row.samples.length!==times.length)continue;
    traces.push(row);
   }
   unknown.push(...bad);
   begin=end;
  }
  if(Math.abs(begin-total)>1e-6)return {traces:[],unknown:['timeline-duration-mismatch'],approximate:true};
  return {traces,unknown,approximate:true};
 }catch(e){return {traces:[],unknown:['sampling-error'],approximate:true};}
}
function maintenancePivotTraceDiff(baseline,edited,describe,sequencer){
 const a=maintenancePivotTrace(baseline,describe,sequencer),b=maintenancePivotTrace(edited,describe,sequencer);
 const old=new Map(a.traces.map(r=>[r.id,r])),now=new Map(b.traces.map(r=>[r.id,r]));
 const changes=[],unknown=[...new Set([...a.unknown,...b.unknown])];
 for(const id of new Set([...old.keys(),...now.keys()])){
  const before=old.get(id),after=now.get(id);
  // Missing or incomplete data are not interpreted as motion changes.
  if(!before||!after){unknown.push(id);continue;}
  if(before.samples.length!==after.samples.length||before.samples.some((s,i)=>s.time!==after.samples[i].time||s.point.some((v,k)=>Math.abs(v-after.samples[i].point[k])>1e-7)))changes.push({before,after});
 }
 return {changes,unknown:[...new Set(unknown)],approximate:true};
}

{
 const draft='astral.3d.draft.02cl.v1',scene='astral.animation.scene.d05a.v1';
 const packet=n=>({state:{[draft]:JSON.stringify({strokes:[{_n3:'g',sourceId:'a',jointRig:{id:'j'}}]}),[scene]:JSON.stringify({entries:[{id:'group:g',n}],timeline:{sections:[{id:'one',duration:1},{id:'two',duration:1}]}})}});
 const seq={locate:(_,t)=>({begin:t<1?0:1,localTime:Math.round((t%1)*100)/100,total:2}),frame:(_,entries)=>({entries})};
 const describe=(_,e,t)=>({ok:true,motionFrames:[{sourceId:'a',pivot:[e.n*t,0,0]}]});
 const a=packet(1),b=packet(2),copy=JSON.stringify(a),out=maintenancePivotTraceDiff(a,b,describe,seq);
 assert.equal(out.changes.length,2);assert.equal(out.unknown.length,0);
 assert.equal(maintenancePivotTraceDiff(a,a,describe,seq).changes.length,0);
 assert.equal(JSON.stringify(a),copy);assert.ok(maintenancePivotTraceDiff(a,b,()=>({ok:false}),seq).unknown.length);
 assert.ok(out.changes.every(r=>r.before.samples[0].time===0&&r.before.samples.at(-1).time===.99));
 console.log('VIEW-LAYERS01g3d1 PASS bounded section-local native pivot sampling, read-only and incomplete data guarded');
}

patch('d16zk-project-library.js',[
 ["function maintenanceMotionDiff(baseline,edited,describe,build){",maintenancePivotTrace.toString()+"\n"+maintenancePivotTraceDiff.toString()+"\nfunction maintenanceMotionDiff(baseline,edited,describe,build){"],
 ["motion:maintenanceMotionDiff(baseline,actual,window.AstralJointD07f.describeMotionFrames,possibleJointGeometry),","motion:maintenanceMotionDiff(baseline,actual,window.AstralJointD07f.describeMotionFrames,possibleJointGeometry),pivotTrace:maintenancePivotTraceDiff(baseline,actual,window.AstralJointD07f.describeMotionFrames,window.AstralSequencerD08b),"]
]);
console.log('VIEW-LAYERS01g3d1 sampled local joint pivot comparison data; drawing and browser acceptance pending');

// VIEW-LAYERS01g3d2: bounded render-only local mechanical pivot traces.
function maintenancePivotDisplay(trace,limit=4096){
 const segments=[],markers=[];let clipped=false;
 const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 for(const change of trace?.changes||[]){
  for(const [role,row] of [['before',change.before],['after',change.after]]){
   const points=row?.samples;if(!Array.isArray(points)||!points.length||!points.every(s=>valid(s.point)&&Number.isFinite(s.time)))continue;
   const color=role==='before'?[.65,.68,.72]:[.20,.85,.82];
   // Keep the entire section together or omit it rather than implying a shorter path.
   if(segments.length+Math.max(0,points.length-1)>limit||markers.length+2>limit){clipped=true;continue;}
   for(let i=1;i<points.length;i++){
    const a=points[i-1].point,b=points[i].point;
    if(Math.hypot(...b.map((v,k)=>v-a[k]))<1e-8)continue;
    segments.push({a:a.slice(),b:a.map((v,k)=>v+(b[k]-v)*.6),color});
   }
   for(const i of new Set([0,points.length-1])){const s=points[i];markers.push({kind:'maintenance-pivot-sample',role,sourceId:row.sourceId,section:row.section,time:s.time,point:s.point.slice()});}
  }
 }
 return {segments,markers,clipped};
}
{
 const sample={sourceId:'a',section:'s',samples:[{time:0,point:[0,0,0]},{time:1,point:[1,0,0]}]};
 const trace={changes:[{before:sample,after:{...sample,samples:[{time:0,point:[0,0,0]},{time:1,point:[0,2,0]}]}}]};
 const copy=JSON.stringify(trace),result=maintenancePivotDisplay(trace);
 assert.equal(result.segments.length,2);assert.equal(result.markers.length,4);
 assert.deepEqual(result.segments[0].b,[.6,0,0]);assert.deepEqual(result.segments[1].b,[0,1.2,0]);
 assert.equal(JSON.stringify(trace),copy);assert.ok(maintenancePivotDisplay(trace,1).clipped);
 assert.equal(maintenancePivotDisplay(null).segments.length,0);
 console.log('VIEW-LAYERS01g3d2 PASS local pivot dash colors, endpoints, bounds and immutability');
}
patch('02cz-3d.js',[
 ["function maintenanceDeltaGeometry(rows,ghost=null,dependencies=[],motion=null){",maintenancePivotDisplay.toString()+"\nfunction maintenanceDeltaGeometry(rows,ghost=null,dependencies=[],motion=null,pivotTrace=null){"],
 [" for(const change of motion?.changes||[]){"," const pivotDisplay=maintenancePivotDisplay(pivotTrace);\n for(const s of pivotDisplay.segments)line(s.a,s.b,s.color,.004);\n for(const m of pivotDisplay.markers){cross(m.point,m.role==='before'?[.65,.68,.72]:[.20,.85,.82]);markers.push(m);}\n for(const change of motion?.changes||[]){"],
 ["geometry:maintenanceDeltaGeometry(record.rows,record.ghost,record.dependencies,record.motion)","geometry:maintenanceDeltaGeometry(record.rows,record.ghost,record.dependencies,record.motion,record.pivotTrace)"],
 ["motionError:r.motion?.error||null","motionError:r.motion?.error||null,pivotTraceChanges:r.pivotTrace?.changes?.length||0,pivotTraceUnknown:r.pivotTrace?.unknown?.length||0,pivotTraceClipped:maintenancePivotDisplay(r.pivotTrace).clipped"],
 ["maintenanceComparisonMotion:target=>","maintenanceComparisonPivotTrace:target=>viewMaintenanceCurrent(viewMaintenanceCompare[target])?JSON.parse(JSON.stringify(viewMaintenanceCompare[target].pivotTrace||null)):null,\n  maintenanceComparisonMotion:target=>"]
]);
patch('ui01c.js',[
 ["+(r.motionUnknown||r.motionError?","+' · '+tr('Näytteistetyt paikalliset nivelradat: ','Sampled local joint paths: ')+r.pivotTraceChanges+(r.pivotTraceUnknown||r.pivotTraceClipped?' · '+tr('Nivelratojen vertailu osittainen','Joint path comparison partial'):'')+(r.motionUnknown||r.motionError?"]
]);
console.log('VIEW-LAYERS01g3d2 local mechanical pivot path overlay; interactive seeking and browser acceptance pending');

// VIEW-LAYERS01g3d3: comparison marker inspection through existing guide selection.
// Local XYZ samples are not world-space route targets; never auto-seek them.
function maintenanceGuideMarkers(record,visible){
 if(!visible||!record?.geometry?.markers)return [];
 return record.geometry.markers.filter(m=>m.kind==='maintenance-pivot-sample'&&['before','after'].includes(m.role)&&typeof m.id==='string'&&typeof m.ownerId==='string'&&Number.isFinite(m.time)&&Array.isArray(m.point)&&m.point.length===3&&m.point.every(Number.isFinite));
}
{
 const marker={kind:'maintenance-pivot-sample',id:'a',ownerId:'g/a',role:'before',time:0,point:[0,1,2]};
 const record={geometry:{markers:[marker,{kind:'before',point:[1,2,3]}]}};
 const copy=JSON.stringify(record);assert.deepEqual(maintenanceGuideMarkers(record,true),[marker]);
 assert.deepEqual(maintenanceGuideMarkers(record,false),[]);assert.deepEqual(maintenanceGuideMarkers(null,true),[]);
 assert.equal(JSON.stringify(record),copy);
 console.log('VIEW-LAYERS01g3d3 PASS read-only visible comparison endpoint candidates');
}
patch('02cz-3d.js',[
 ["markers.push({kind:'maintenance-pivot-sample',role,sourceId:row.sourceId,section:row.section,time:s.time,point:s.point.slice()});","markers.push({kind:'maintenance-pivot-sample',id:JSON.stringify(['maintenance-pivot-sample',row.id,role,i]),ownerId:row.group+'/'+row.sourceId,role,sourceId:row.sourceId,section:row.section,time:s.time,point:s.point.slice()});"],
 ["function viewGuideCandidates(){const byId=new Map(viewRouteGeometry.markers.map(m=>[m.id,m]));",maintenanceGuideMarkers.toString()+"\nfunction viewMaintenanceGuideMarkers(target){const r=viewMaintenanceCompare[target],flags=target==='aux'?viewAuxLayerState.state():viewLayerFlags;const visible=!!flags.interactiveGuides&&!flags.whole&&!flags.explosion&&viewMaintenanceCurrent(r)&&!window.AstralAnimator?.scene?.().playing&&window.AstralAnimationBridge?.status?.().kind!=='animate';return maintenanceGuideMarkers(r,visible);}\nfunction viewCombinedGuideMarkers(target,routeMarkers){const flags=target==='aux'?viewAuxLayerState.state():viewLayerFlags;return [...(flags.plannedRoutes?routeMarkers:[]),...viewMaintenanceGuideMarkers(target)];}\nfunction viewGuideCandidates(){const byId=new Map(viewCombinedGuideMarkers('main',viewRouteGeometry.markers).map(m=>[m.id,m]));"],
 ["if(!viewLayerFlags?.plannedRoutes||viewLayerFlags.whole||!viewLayerFlags.interactiveGuides","if((!viewLayerFlags?.plannedRoutes&&!viewMaintenanceGuideMarkers('main').length)||viewLayerFlags.whole||!viewLayerFlags.interactiveGuides"],
 ["guideHitCandidates(viewRouteGeometry.markers,e.clientX,e.clientY,projectEndpoint)","guideHitCandidates(viewCombinedGuideMarkers('main',viewRouteGeometry.markers),e.clientX,e.clientY,projectEndpoint)"],
 ["function viewAuxGuideCandidates(){const byId=new Map(viewAuxGuideMarkers.map(m=>[m.id,m]));","function viewAuxGuideCandidates(){const byId=new Map(viewCombinedGuideMarkers('aux',viewAuxGuideMarkers).map(m=>[m.id,m]));"],
 ["if(!flags.plannedRoutes||flags.whole||!flags.interactiveGuides||!viewGuideOwnerReady()","if((!flags.plannedRoutes&&!viewMaintenanceGuideMarkers('aux').length)||flags.whole||!flags.interactiveGuides||!viewGuideOwnerReady()"],
 ["guideHitCandidates(viewAuxGuideMarkers,x,y,projectEndpoint)","guideHitCandidates(viewCombinedGuideMarkers('aux',viewAuxGuideMarkers),x,y,projectEndpoint)"],
 ["function viewGuideSeek(id){const m=viewGuideCandidates().find(m=>m.id===id);if(!m||m.role==='current')return false;","function viewGuideSeek(id){const m=viewGuideCandidates().find(m=>m.id===id);if(!m||m.role==='current'||m.kind==='maintenance-pivot-sample')return false;"],
 ["function viewAuxGuideSeek(id){const m=viewAuxGuideCandidates().find(m=>m.id===id);if(!m||m.role==='current')return false;","function viewAuxGuideSeek(id){const m=viewAuxGuideCandidates().find(m=>m.id===id);if(!m||m.role==='current'||m.kind==='maintenance-pivot-sample')return false;"],
 ["viewMaintenanceCompare[target]=record?","if(target==='main'){viewGuideIds=[];viewGuideSelected=null;}else{viewAuxGuideIds=[];viewAuxGuideSelected=null;}viewMaintenanceCompare[target]=record?"]
]);
patch('ui01c.js',[
 ["m.ownerId+' · '+m.time.toFixed(2)+' s'","m.ownerId+' · '+(m.kind==='maintenance-pivot-sample'?(m.role==='before'?tr('Alkuperäinen','Original'):tr('Muutettu','Changed'))+' · ':'')+m.time.toFixed(2)+' s'"],
 ["tr('Suunniteltu reittikohde','Planned route target')+' · '+selected.time.toFixed(2)+' s'","(selected.kind==='maintenance-pivot-sample'?(selected.role==='before'?tr('Alkuperäinen nivelrata','Original joint path'):tr('Muutettu nivelrata','Changed joint path'))+' · '+tr('Paikallinen aika','Local time'):tr('Suunniteltu reittikohde','Planned route target'))+' · '+selected.time.toFixed(2)+' s'"],
 ["guidePanel.append(el('p',null,selected.ownerId));","guidePanel.append(el('p',null,selected.ownerId));if(selected.kind==='maintenance-pivot-sample')guidePanel.append(el('p',null,tr('Kohtausjakso: ','Timeline section: ')+selected.section+' · '+tr('Paikallinen XYZ-näyte, ei aikajanan kelausta.','Local XYZ sample, no timeline seek.')));"]
]);
console.log('VIEW-LAYERS01g3d3 comparison marker inspection in native main/aux guide panel; browser acceptance pending');

// RELEASE-USER01: alpha-only scope. Retained development branch has full features.
// Disable deferred entry points, not the underlying saved project data or tools.
patch('02cz-3d.js',[
 ["function viewMaintenanceSet(target,record){","function viewMaintenanceSet(target,record){if(record)return false;"],
 ["function viewAuxGuidePick(x,y){","function viewAuxGuidePick(x,y){return false;"],
 ["function viewAuxGuideSeek(id){","function viewAuxGuideSeek(id){return false;"]
]);
patch('ui01c.js',[
 ["if(comparisonLib?.compareMaintenanceNative){","if(false&&comparisonLib?.compareMaintenanceNative){"],
 ["const label=el('label',null),input=el('input',null);input.type='checkbox';input.checked=initial[key];input.dataset.viewLayer=key;","if(aux&&key==='interactiveGuides')continue;\n  const label=el('label',null),input=el('input',null);input.type='checkbox';input.checked=initial[key];input.dataset.viewLayer=key;"],
 ["Katkoviiva näyttää määritetyn reittikohteen. Voit valita aikapisteen napauttamalla, kun toisto on pysäytetty ja kyseisen ikkunan Kokonaisuus piilotettu.","Katkoviiva näyttää määritetyn reittikohteen. Pääikkunassa voit valita aikapisteen napauttamalla, kun toisto on pysäytetty ja Kokonaisuus piilotettu. Apuikkunan opasteet ja huoltovertailu täydentyvät myöhemmin."],
 ["Dashed line shows the authored route target. Pause playback and hide Whole model in the chosen viewport to tap a route time marker.","Dashed line shows the authored route target. Pause playback and hide Whole model in the main view to tap a route time marker. Advanced auxiliary guides and maintenance comparison are deferred."]
]);
console.log('RELEASE-USER01 scope: maintenance comparison and advanced auxiliary guide interaction disabled; existing main view, native tools and storage retained');
 
// AI-BRIDGE01E-DIAGNOSTIC01: opt-in, read-only trace at the real shared-menu transition.
// The browser test supplies window.__astralMenuOpenTrace; normal users see no change.
patch('ui01c.js',[
 ["const navigationContext=context();\n  const differentOpener=unifiedDismiss()&&event.type==='toggle'&&state.panel===event.root&&((activeHeader||null)!==(event.headerSlot||null)||rootOrderMode!==!!event.configureRoot);\n  const next=P.menuTransition(differentOpener?{panel:null,group:null}:state,event,navigationContext);\n  lastNavigation={event:{...event},context:{...navigationContext},result:{ok:!!next.ok,reason:next.reason||null,state:next.state?{...next.state}:null},beforeState:{...state}};\n  if(!next.ok){message(tr('Viimeistele avoin toiminto ensin.','Finish the open operation first.'));return;}\n",
  "const diagnostic=window.__astralMenuOpenTrace;\n  const diagnosticPush=(phase,data={})=>{if(!diagnostic)return;try{(diagnostic.navigateCalls||(diagnostic.navigateCalls=[])).push({phase,...data});}catch{}};\n  const diagnosticContext=context();\n  diagnosticPush('navigate-entry',{event:{...event},state:{...state},context:{...diagnosticContext},panel:{open:panel.open,hidden:panel.hidden,display:getComputedStyle(panel).display}});\n  const next=P.menuTransition(differentOpener?{panel:null,group:null}:state,event,diagnosticContext);\n  diagnosticPush('transition-result',{ok:next?.ok,reason:next?.reason||null,nextState:next?.state?{...next.state}:null});\n  if(!next.ok){diagnosticPush('transition-blocked',{reason:next?.reason||null,context:{...diagnosticContext}});message(tr('Viimeistele avoin toiminto ensin.','Finish the open operation first.'));return;}\n"],
  ["state=next.state;rootOrderMode=!!(state.panel&&event.configureRoot);activeHeader=state.panel&&event.headerSlot?event.headerSlot:null;",
   "state=next.state;rootOrderMode=!!(state.panel&&event.configureRoot);activeHeader=state.panel&&event.headerSlot?event.headerSlot:null;configuringHeader=!!(activeHeader&&event.configureHeader);diagnosticPush('before-render',{state:{...state},activeHeader,panelOpen:panel.open});render();diagnosticPush('after-render',{state:{...state},panelOpen:panel.open,panelHidden:panel.hidden,display:getComputedStyle(panel).display});refreshState();diagnosticPush('after-refresh',{owner:document.body.dataset.menuCore01Owner||null,panelOpen:panel.open});"],
]);
console.log('AI-BRIDGE01E-DIAGNOSTIC01 added: opt-in transition/guard/render trace; no behavior change');
