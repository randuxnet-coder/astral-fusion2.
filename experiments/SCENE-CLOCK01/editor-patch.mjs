import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {schedule} from './schedule.mjs';
import {ownership} from './ownership.mjs';
import {arrange} from './arrange.mjs';
import {boardArchive} from './board-archive.mjs';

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

const dir='dist/liitutaulu/';
function patch(name,edits) {
  const path=dir+name;
  let src=fs.readFileSync(path,'utf8');
  for(const [before,after] of edits) {
    assert.equal(src.split(before).length,2,name+' '+before);
    src=src.replace(before,()=>after);
  }
  if(name.endsWith('.js')) new vm.Script(src);
  fs.writeFileSync(path,src);
}
const runtime='(()=>{'+[schedule,ownership,arrange,boardArchive,installEditor].map(f=>f.toString()).join('\n')+'\ninstallEditor();})();';
new vm.Script(runtime);
patch('index.html',[['</body>','<script>'+runtime+'</script></body>']]);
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
