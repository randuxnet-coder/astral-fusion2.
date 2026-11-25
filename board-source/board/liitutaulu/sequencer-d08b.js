/* ASTRAL D08b — one shared scene, composable finite timeline and deterministic socket events.
   3D geometry is owned by the original editor; sections only derive frame-local animation entries.
   A section is at most 12s to retain all D07 clip physics, while the show may be 120s. */
(()=>{'use strict';
if(window.AstralSequencerD08b)return;
const MAX_SECTIONS=12,MAX_EVENTS=10,MAX_TIME=120,MAX_PER=12;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const num=(x,a,b,defaultValue)=>Number.isFinite(x)?Math.round(Math.max(a,Math.min(b,x))*100)/100:defaultValue;
const id=x=>typeof x==='string'&&x.length>0&&x.length<=210;
const xyz=x=>Array.isArray(x)&&x.length===3&&x.every(v=>Number.isFinite(v)&&Math.abs(v)<=12);
const asText=(x,n=56)=>typeof x==='string'?x.slice(0,n):'';
const copy=x=>JSON.parse(JSON.stringify(x));
const motions=new Set(['idle','walk','run','hop','jump','fly','bow','orbit','cityflight','pose']);
const kinds=new Set(['attach','detach','clip','burnHole']);
const socket=a=>window.AstralAttachmentD08a?.cleanAttachment?.(a)||null;
function cleanEvent(e,duration){
 if(!e||typeof e!=='object'||!kinds.has(e.kind)||!id(e.targetId))return null;
 const at=num(e.at,0,duration,0);
 if(e.kind==='burnHole')return e.targetId==='tent:1'?{kind:'burnHole',at,targetId:'tent:1'}:null;
 if(e.kind==='attach'){
  const relation=socket(e.attachment);
  if(!relation||relation.parentId===e.targetId)return null;
  return{kind:'attach',at,targetId:e.targetId,attachment:relation};
 }
 if(e.kind==='detach'){
  const result={kind:'detach',at,targetId:e.targetId};
  if(xyz(e.position))result.position=e.position.map(x=>num(x,-12,12,0));
  return result;
 }
 if(!motions.has(e.clip))return null;
 return{kind:'clip',at,targetId:e.targetId,clip:e.clip};
}
function sanitize(data){
 if(!data||typeof data!=='object'||!Array.isArray(data.sections)||!data.sections.length)return null;
 let total=0;const sections=[],used=new Set();
 for(let i=0;i<Math.min(data.sections.length,MAX_SECTIONS);i++){
  const s=data.sections[i];if(!s||typeof s!=='object'||!Number.isFinite(s.duration))continue;
  const duration=num(s.duration,1,MAX_PER,5);if(total+duration>MAX_TIME)break;
  const key=id(s.id)&&!used.has(s.id)?s.id:'part-'+(i+1);if(used.has(key))continue;
  used.add(key);
  sections.push({id:key,name:asText(s.name)||tr('Jakso '+(i+1),'Section '+(i+1)),duration,
   events:(Array.isArray(s.events)?s.events:[]).slice(0,MAX_EVENTS).map(e=>cleanEvent(e,duration)).filter(Boolean)});
  total+=duration;
 }
 if(!sections.length)return null;
 return{version:1,sections};
}
function length(timeline){return sanitize(timeline)?.sections.reduce((n,s)=>n+s.duration,0)||12;}
function locate(timeline,seconds){
 const t=sanitize(timeline);if(!t)return{index:0,section:null,begin:0,localTime:num(seconds,0,12,0),total:12,globalTime:num(seconds,0,12,0)};
 const total=t.sections.reduce((n,s)=>n+s.duration,0),time=num(seconds,0,total,0);
 let begin=0;
 for(let i=0;i<t.sections.length;i++){
  const section=t.sections[i],end=begin+section.duration;
  if(time<end||i===t.sections.length-1)return{index:i,section,begin,localTime:num(time-begin,0,section.duration,0),total,globalTime:time};
  begin=end;
 }
 return null;
}
function frame(timeline,entries,seconds){
 if(!Array.isArray(entries))return null;
 const location=locate(timeline,seconds),clean=sanitize(timeline);
 // Any legacy scene without sections retains the exact original 0–12s behavior.
 if(!clean)return{...location,entries:entries.map(e=>({...e})),events:[]};
 const result=entries.map(e=>({...e,attachment:e.attachment?copy(e.attachment):null,
  position:Array.isArray(e.position)?e.position.slice():[0,0,0]}));
 const map=new Map(result.map(e=>[e.id,e]));
 const all=[];let position=0;
 clean.sections.forEach((section,sectionIndex)=>{
  section.events.forEach((event,index)=>all.push({event,at:position+event.at,sectionIndex,index}));
  position+=section.duration;
 });
 // Event targets have a clean baseline for the show; unrelated scene actors retain attachments.
 const scripted=new Set(all.filter(x=>x.event.kind==='attach'||x.event.kind==='detach').map(x=>x.event.targetId));
 for(const id of scripted){const e=map.get(id);if(e)e.attachment=null;}
 all.sort((a,b)=>a.at-b.at||a.sectionIndex-b.sectionIndex||a.index-b.index);
 const futureBurn=all.find(x=>x.event.kind==='burnHole')?.at??null;
 let applied=0;
 for(const item of all){if(item.at>location.globalTime+1e-9)break;
  if(item.event.kind==='burnHole'){applied++;continue;}
  const e=map.get(item.event.targetId),event=item.event;if(!e)continue;
  if(event.kind==='attach'){
   if(!map.has(event.attachment.parentId))continue;
   const candidate={...e,attachment:copy(event.attachment)};
   // Check against other effective attachments already reconstructed at this timestamp.
   const api=window.AstralAttachmentD08a;
   if(api?.createsCycle?.(e.id,event.attachment.parentId,result))continue;
   Object.assign(e,candidate);e.physics=null;applied++;
  }else if(event.kind==='detach'){
   e.attachment=null;e.followRoute=false;
   if(event.position)e.position=event.position.slice();
   e.physics=window.AstralGravityD08c0?.released?.(item.at,e.physics)||null;
   applied++;
  }else if(event.kind==='clip'){
   if(window.AstralTentD08c1&&!window.AstralTentD08c1.canClip(e,event.clip))continue;
   e.clip=event.clip;e.start=0;applied++;
  }
 }
 return{...location,entries:result,events:all.filter(x=>x.at<=location.globalTime+1e-9).map(x=>x.event),applied,environment:{tentHoleAt:futureBurn}};
}
function eventFor(kind,targetId,at,attachment){return cleanEvent({kind,targetId,at,attachment},12);}
function magicPlan(ids,sockets){
 const m=ids?.magician,h=ids?.hat,r=ids?.rabbit;
 if(!id(m)||!id(h)||!id(r)||new Set([m,h,r]).size!==3)return null;
 const socketIds=[sockets?.leftHand,sockets?.rightHand,sockets?.hatInside,sockets?.hatRim];
 if(!socketIds.every(id))return null;
 const attach=(at,who,parent,socketId,mode='hold',offset=[0,0,0])=>
  ({kind:'attach',at,targetId:who,attachment:{parentId:parent,socketId,mode,offset}});
 const clip=(at,who,kind)=>({kind:'clip',at,targetId:who,clip:kind});
 return sanitize({version:1,sections:[
  {id:'intro',name:'1. Tapaa pupu',duration:6,events:[attach(.6,h,m,sockets.leftHand),attach(3.2,r,m,sockets.rightHand)]},
  {id:'conceal',name:'2. Piilota pupu',duration:6,events:[attach(2.2,r,h,sockets.hatInside,'inside')]},
  {id:'travel',name:'3. Valmistaudu matkaan',duration:8,events:[clip(.1,m,'walk')]},
  {id:'reveal',name:'4. Paljasta pupu',duration:7,events:[clip(.1,m,'idle'),attach(2,r,h,sockets.hatRim,'hold',[0,.14,0])]},
  {id:'bow',name:'5. Kumarrus',duration:5,events:[{kind:'detach',at:1.5,targetId:r,position:[-.58,-.55,.15]},clip(2.5,m,'bow')]}
 ]});
}
function addSection(timeline,name='Uusi jakso',duration=5){
 const base=sanitize(timeline),sections=base?base.sections.map(copy):[];
 if(sections.length>=MAX_SECTIONS||length(base)+duration>MAX_TIME&&base)return base;
 let idNum=1;while(sections.some(s=>s.id==='part-'+idNum))idNum++;
 sections.push({id:'part-'+idNum,name:asText(name)||'Uusi jakso',duration:num(duration,1,12,5),events:[]});
 return sanitize({sections});
}
function setDuration(timeline,id,newDuration){
 const x=sanitize(timeline);if(!x)return null;
 const s=x.sections.find(y=>y.id===id);if(!s)return x;
 const other=length(x)-s.duration;
 s.duration=num(newDuration,1,Math.min(MAX_PER,MAX_TIME-other),s.duration);
 s.events=s.events.map(e=>cleanEvent(e,s.duration)).filter(Boolean);
 return sanitize(x);
}
function removeSection(timeline,id){const x=sanitize(timeline);if(!x||x.sections.length<2)return x;
 x.sections=x.sections.filter(s=>s.id!==id);return sanitize(x);}
function moveSection(timeline,id,delta){const x=sanitize(timeline);if(!x)return null;
 const i=x.sections.findIndex(s=>s.id===id),j=i+delta;if(i<0||j<0||j>=x.sections.length)return x;
 [x.sections[i],x.sections[j]]=[x.sections[j],x.sections[i]];return sanitize(x);}
function addEvent(timeline,sectionId,event){const x=sanitize(timeline);if(!x)return null;
 const s=x.sections.find(a=>a.id===sectionId);if(!s||s.events.length>=MAX_EVENTS)return x;
 const valid=cleanEvent(event,s.duration);if(valid)s.events.push(valid);
 return sanitize(x);}
function removeEvent(timeline,sectionId,index){const x=sanitize(timeline);if(!x)return null;
 const s=x.sections.find(a=>a.id===sectionId);if(s&&index>=0&&index<s.events.length)s.events.splice(index,1);
 return sanitize(x);}
function button(fi,en,fn){const b=document.createElement('button');b.type='button';b.textContent=tr(fi,en);b.onclick=fn;return b;}
function node(tag,content){const x=document.createElement(tag);if(content)x.textContent=content;return x;}
function render(parent,ctx){
 const timeline=sanitize(ctx.timeline?.()),has=!!timeline;
 const heading=node('strong',tr('🎬 Kohtausketju', '🎬 Scene sequence'));parent.append(heading);
 const note=node('p',tr('Jaksot liittyvät peräkkäin. Sama pupu ja hattu säilyvät jokaisessa jaksossa.','Sections play one after another. Same rabbit and hat remain.'));
 note.className='anim-note';parent.append(note);
 const row=()=>{const n=node('div');n.className='astral-play-row';parent.append(n);return n;};
 const top=row();top.append(button('🎩 Luo taikuriesitys','🎩 Make magic show',()=>ctx.magic?.()),
  button('▶ Alusta loppuun','▶ Play all',()=>ctx.play?.()));
 if(has)top.append(button('↩ Tavallinen 12 s tila','↩ Regular 12s mode',()=>ctx.clear?.()));
 if(!has){const p=node('p',tr('Luo taikuriesitys tai lisää ensimmäinen jakso. Vanha 12 sekunnin animaatio toimii yhä ennallaan.','Make a magic show or add a first section. Old 12s animation is unchanged.'));p.className='anim-note';parent.append(p);
  row().append(button('＋ Uusi jakso','＋ New section',()=>ctx.change?.(addSection(null))));return;}
 const duration=length(timeline);
 const output=node('p',tr('Esityksen kesto: ','Show duration: ')+duration.toFixed(1)+' s');output.className='anim-note';parent.append(output);
 let begin=0;
 for(const [index,section] of timeline.sections.entries()){
  const start=begin;begin+=section.duration;
  const item=node('details');item.className='anim-roles';item.open=index===locate(timeline,ctx.time?.()||0).index;
  const summary=node('summary',section.name+' · '+start.toFixed(1)+'–'+begin.toFixed(1)+' s');item.append(summary);
  const controls=node('div');controls.className='astral-play-row';item.append(controls);
  controls.append(button('▶ Katso jakso','▶ Preview section',()=>ctx.seek?.(start)),
   button('− 1 s','− 1 s',()=>ctx.change?.(setDuration(timeline,section.id,section.duration-1))),
   button('＋ 1 s','＋ 1 s',()=>ctx.change?.(setDuration(timeline,section.id,section.duration+1))),
   button('↑','↑',()=>ctx.change?.(moveSection(timeline,section.id,-1))),
   button('↓','↓',()=>ctx.change?.(moveSection(timeline,section.id,1))));
  const eventList=node('div');item.append(eventList);
  section.events.forEach((ev,j)=>{
   const a=node('div');a.className='anim-track';
   const label=node('span',ev.at.toFixed(1)+'s · '+(ev.kind==='attach'?tr('Kiinnitä','Attach'):ev.kind==='detach'?tr('Irrota','Release'):tr('Liike: ','Move: ')+ev.clip));
   a.append(label,button('×','×',()=>ctx.change?.(removeEvent(timeline,section.id,j))));eventList.append(a);
  });
  const advanced=node('details');advanced.append(node('summary',tr('＋ Lisää tapahtuma','＋ Add event')));
  const eventRow=node('div');eventRow.className='astral-play-row';advanced.append(eventRow);
  const who=node('select');for(const e of ctx.entries?.()||[])who.add(new Option(ctx.name?.(e.id)||e.id,e.id));
  const kind=node('select');for(const [key,fi,en] of [['detach','Irrota','Release'],['clip','Liike','Motion'],['attach','Kiinnitä','Attach']])kind.add(new Option(tr(fi,en),key));
  const when=node('input');when.type='number';when.min='0';when.max=String(section.duration);when.step='.5';when.value='0';when.setAttribute('aria-label',tr('Tapahtuman aika','Event time'));
  const move=node('select');for(const m of ['idle','walk','run','hop','fly','bow'])move.add(new Option(m,m));
  const parentChoice=node('select');for(const e of ctx.entries?.()||[])parentChoice.add(new Option(ctx.name?.(e.id)||e.id,e.id));
  const socketChoice=node('select');const reload=()=>{socketChoice.replaceChildren();for(const p of ctx.sockets?.(parentChoice.value)||[])socketChoice.add(new Option(p.name,p.id));};parentChoice.onchange=reload;reload();
  const typeUpdate=()=>{move.hidden=kind.value!=='clip';parentChoice.hidden=socketChoice.hidden=kind.value!=='attach';};kind.onchange=typeUpdate;typeUpdate();
  const commit=button('＋ Tallenna tapahtuma','＋ Save event',()=>{
   const targetId=who.value,at=Number(when.value),type=kind.value;
   let event={kind:type,at,targetId};if(type==='clip')event.clip=move.value;
   if(type==='attach')event.attachment={parentId:parentChoice.value,socketId:socketChoice.value,mode:'hold',offset:[0,0,0]};
   ctx.change?.(addEvent(timeline,section.id,event));
  });eventRow.append(who,kind,when,move,parentChoice,socketChoice,commit);item.append(advanced);
  const danger=node('div');danger.className='astral-play-row';danger.append(button('Poista jakso','Remove section',()=>ctx.change?.(removeSection(timeline,section.id))));item.append(danger);
  parent.append(item);
 }
 row().append(button('＋ Lisää 5 s jakso','＋ Add 5s section',()=>ctx.change?.(addSection(timeline))));
 const back=node('p',tr('Sirkusesityksen taikuri kulkee nyt teltan oven kautta. Kehittynyt täysvartalotörmäys ja ovien muokkaus ovat vielä keskeneräisiä.','The magician now uses the real circus doorway. Full-body collision and editable doors remain to be completed.'));back.className='anim-note';parent.append(back);
}
window.AstralSequencerD08b=Object.freeze({version:'D08b',MAX_SECTIONS,MAX_TIME,sanitize,length,locate,frame,magicPlan,addSection,setDuration,removeSection,moveSection,addEvent,removeEvent,render});
})();