import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {schedule} from './schedule.mjs';
import {ownership} from './ownership.mjs';
import {arrange} from './arrange.mjs';

function installEditor() {
  const query = new URLSearchParams(location.search);
  if (query.get('clock08') !== '1') return;
  const adventure = query.get('seikkailu01') === '1';
  if (adventure && !window.AstralPreviewStorageUI03b?.isolated) return;
  const fi = !document.documentElement.lang.startsWith('en');
  const tr = (a,b) => fi ? a : b;
  const templates = {
    circus:{name:tr('Sirkus','Circus'),actors:['magician','assistant','rabbit','dragon'],duration:80},
    shark:{name:tr('Hai','Shark'),actors:['shark'],duration:78},
    ufo:{name:'UFO',actors:['magician','assistant','rabbit','ship'],duration:40}
  };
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
    return adventure ? (score.at('circus',t)?.time ?? 0) : 0;
  }
  function actorEntry(entry) {
    if (!score || adventure) return entry;
    const frame=score.at('actor/'+entry.id,master);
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
    return window.AstralAnimator.scene().entries.map(e=>{
      const name=window.AstralAnimationBridge?.resolve(e.id)?.name ?? e.id;
      return ['actor/'+e.id,{name:name+' · '+e.clip,actors:[e.id],duration:12,motion:e.clip}];
    });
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
    if (panel) {panel.hidden=false;refreshPicker();return;}
    score=arrange(adventure?['circus','shark','ufo'].map((kind,i)=>make(kind,[0,8,80][i],templates[kind])):[]);
    panel=element('details',document.body);
    panel.id='astral-scene-clock08';
    panel.style.cssText='position:fixed;left:8px;bottom:76px;z-index:1401;background:#19232e;color:white;padding:8px;max-width:92vw;max-height:55vh;overflow:auto';
    element('summary',panel,tr('Yhteinen aikajana','Shared timeline'));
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
      change([...score.clips,make(item[0],start.valueAsNumber,item[1])]);
    });
    status=element('output',panel);status.setAttribute('aria-live','polite');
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
    nativeTime,actorEntry,boardEnter(){if(!adventure || panel) mount();},
    hide(){if(panel) panel.hidden=true;},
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
const runtime='(()=>{'+[schedule,ownership,arrange,installEditor].map(f=>f.toString()).join('\n')+'\ninstallEditor();})();';
new vm.Script(runtime);
patch('index.html',[['</body>','<script>'+runtime+'</script></body>']]);
patch('animator-d05a.js',[
  ['window.AstralClock07?.duration() ||','window.AstralClock07?.duration() ?? ('],
  ['?.length?.(timeline)||12;}','?.length?.(timeline)||12);}'],
  ["if(panelMode==='explode')return;\n const valid=", "if(panelMode==='explode')return;\n drawSceneAt(window.AstralClock08?.nativeTime(t) ?? t);\n}\nfunction drawSceneAt(t){\n const valid="],
  ['BRIDGE().animate(active,','BRIDGE().animate(window.AstralClock08 ? active.map(window.AstralClock08.actorEntry) : active,'],
  ['function togglePlay(){','function togglePlay(){\n if(window.AstralClock08?.empty())return;'],
  ['function finish(){','function finish(){\n window.AstralClock08?.hide();'],
  ["enabled=true;panelMode='play';","enabled=true;window.AstralClock08?.boardEnter();panelMode='play';"],
  ['?.locate?.(timeline,previous),to=window.AstralSequencerD08b?.locate?.(timeline,t);','?.locate?.(timeline,window.AstralClock08?.nativeTime(previous) ?? previous),to=window.AstralSequencerD08b?.locate?.(timeline,window.AstralClock08?.nativeTime(t) ?? t);']
]);
patch('02cz-3d.js',[
  ['const {seconds,dx,raise}=travel(entry,t);','const actorTime=entry.clock08Time ?? t;\n      const {seconds,dx,raise}=travel(entry,actorTime);'],
  ['frame?.(entry,t,pivot,','frame?.(entry,actorTime,pivot,'],
  ['dragonWorld(entry,t,base,entity)):null;','dragonWorld(entry,actorTime,base,entity)):null;'],
  ['applyDragonLayers(parts,entry,t);','applyDragonLayers(parts,entry,actorTime);'],
  ['AstralJointD07f?.pose?.(parts,entry,t);','AstralJointD07f?.pose?.(parts,entry,actorTime);'],
  ['AstralAssistantMotionD16M?.pose?.(parts,entry,t);','AstralAssistantMotionD16M?.pose?.(parts,entry,actorTime);']
]);
console.log('SCENE-CLOCK08 editor integrated');
