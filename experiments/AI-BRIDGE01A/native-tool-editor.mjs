// Session-only definitions. The editor receives descriptors and never a command runner.
import {lineScaleValid} from './line-draft.mjs';
import {sessionShapeChoices} from './session-ai-draft.mjs';
import {renderLineAssembly} from './line-assembly.mjs';
import {objectScaleValid} from './selected-object-draft.mjs';
export function renderToolEditor({list,el,button,tr,language,tools,available,initial,assemblySources=[],previewAssembly,save,back,revisionMode=false,validateStep=()=>true}){
 const working={name:initial?.name||'',steps:JSON.parse(JSON.stringify(initial?.steps||[]))};
 const history=[];
 const checkpoint=()=>{
  history.push(JSON.stringify({name:working.name,steps:working.steps}));
  if(history.length>50)history.shift();
  undo.disabled=history.length===0;
 };
 const undoLast=()=>{
  const previous=history.pop();if(!previous)return;
  const restored=JSON.parse(previous);
  working.name=restored.name;working.steps=restored.steps;
  name.value=working.name;refresh();
  feedback.textContent=tr('Edellinen muutos kumottu tässä istunnossa.','Previous change undone in this session.');
  undo.disabled=history.length===0;
 };
 const title=el('h2',null,tr('Työkalueditori','Tool editor'));
 const nameLabel=el('label',null,tr('Työkalun nimi','Tool name'));
 const name=el('input','astral-a2-name');
 name.maxLength=80;name.value=working.name;nameLabel.append(name);
 const choices=el('select','astral-a2-choice');
 const choicesLabel=el('label',null,tr('Natiivityökalu','Native tool'));
 choicesLabel.append(choices);
 for(const tool of tools){
  const option=el('option',null,tool.label[language]);option.value=tool.id;choices.append(option);
 }
 const chain=el('ol','astral-a2-chain');
 const feedback=el('p','astral-a2-feedback');feedback.setAttribute('role','status');
 const undo=button('astral-a2-undo',tr('Kumoa viimeisin muutos','Undo last change'),undoLast);
 undo.disabled=true;
 const captures=el('div','astral-a2-captures');
 const describe=step=>{
  const p=step.params;
  return tr('Ryhmän XYZ-muunnos','Group XYZ transform')+' · '+step.target+
   ' · XYZ ('+[p.dx,p.dy,p.dz].join(', ')+') · '+p.axis.toUpperCase()+' '+p.degrees+'° · '+(p.scaleAxis?.toUpperCase()||'XYZ')+' ×'+p.scale;
 };
 const add=button('astral-a2-add',tr('Lisää työvaihe','Add step'),()=>{
  if(working.steps.length<32&&tools.some(tool=>tool.id===choices.value)){checkpoint();working.steps.push(choices.value);}
  refresh();
 });
 const confirm=button('astral-a2-keep',revisionMode?tr('Tallenna uusi versio','Save new version'):tr('Säilytä istunnossa','Keep for this session'),event=>{
  if(revisionMode&&!event?.isTrusted)return;
  const clean=name.value.trim();
  if(clean&&clean.length<=80&&working.steps.length&&working.steps.length<=32&&
     working.steps.every(s=>(s.operation!=='xyz.line-template'||lineScaleValid(s.scale))&&
     (s.operation!=='xyz.object-template'||objectScaleValid(s.scale))&&
      (s.operation!=='xyz.line-assembly'||previewAssembly(s).ok)&&validateStep(s))){
   const outcome=save({name:clean,steps:[...working.steps]},event);
   if(typeof outcome==='string')feedback.textContent=outcome;
   else if(outcome===false)
    feedback.textContent=tr('Luonnosta tai sen lähdettä ei voi käyttää tässä projektissa.','The draft or its source is unavailable in this project.');
  }
 });
 const checkConfirm=()=>{
  confirm.disabled=!name.value.trim()||!working.steps.length||
   working.steps.some(s=>!validateStep(s)||s.operation==='xyz.line-template'&&!lineScaleValid(s.scale)||
     s.operation==='xyz.object-template'&&!objectScaleValid(s.scale)||
     s.operation==='xyz.line-assembly'&&!previewAssembly(s).ok);
 };
 const refresh=()=>{
  captures.replaceChildren();
  for(const step of available()){
   if(working.steps.includes(step))continue;
   const pick=button(null,tr('Poimi: ','Capture: ')+describe(step),()=>{
    if(available().includes(step)&&!working.steps.includes(step)&&working.steps.length<32){checkpoint();working.steps.push(step);}
    refresh();
   });
   pick.disabled=working.steps.length>=32;captures.append(pick);
  }
  chain.replaceChildren();
  working.steps.forEach((id,index)=>{
   const tool=tools.find(item=>item.id===id);
   const line=id.operation==='xyz.line-template', object=id.operation==='xyz.object-template', ai=id.operation==='ai.shape-example', assembly=id.operation==='xyz.line-assembly';
   const item=el('li',null,(tool?tool.label[language]:line?tr('Viivaluonnos','Line draft'):ai?tr('Paikallinen AI-esimerkkiluonnos','Local AI example draft'):assembly?
    tr('Viivayhdistelmän luonnos','Line assembly draft'):object?
    tr('Valitun XYZ-objektin luonnos','Selected XYZ object draft'):describe(id))+' ');
   if(line){
    const label=el('label',null,tr('Pituuskerroin (0,25–2)','Length factor (0.25–2)'));
    const input=el('input',null);input.type='number';input.min='0.25';input.max='2';input.step='any';
    input.className='astral-a2-line-scale';
    input.style.cssText='max-width:100%;min-height:44px;font:inherit';
    input.value=Number.isFinite(id.scale)?String(id.scale):'';
    const summary=el('p',null);
    const [a,b]=id.source.points, length=Math.hypot(...b.map((n,i)=>n-a[i]));
    const summarize=scale=>{
     const valid=lineScaleValid(scale);
     input.setAttribute('aria-invalid',String(!valid));
     summary.textContent=valid?tr('Pituusarvio: ','Estimated length: ')+
      new Intl.NumberFormat(language,{maximumFractionDigits:4}).format(length*scale)+' XYZ':
      tr('Tarkista pituuskerroin.','Check length factor.');
    };
    summarize(id.scale);
    input.oninput=()=>{
     if(working.steps[index].scale!==input.valueAsNumber){checkpoint();working.steps[index]=Object.freeze({...working.steps[index],scale:input.valueAsNumber});}
     summarize(input.valueAsNumber);checkConfirm();
    };
    label.append(input);item.append(label,summary);
   }
   if(object){
    const label=el('label',null,tr('Geometrian mittakaava (0,25–2)','Geometry scale (0.25–2)'));
    const input=el('input',null);input.type='number';input.min='0.25';input.max='2';input.step='any';
    input.className='astral-a2-object-scale';input.style.cssText='max-width:100%;min-height:44px;font:inherit';
    input.value=Number.isFinite(id.scale)?String(id.scale):'';
    const summary=el('p',null);
    const geometry=id.source?.geometry;
    const summarize=scale=>{
     const valid=objectScaleValid(scale);
     input.setAttribute('aria-invalid',String(!valid));
     summary.textContent=valid&&geometry?tr('Kopioitu geometria: ','Copied geometry: ')+
      geometry.points.length+' '+tr('XYZ-pistettä · mittakaava ','XYZ points · scale ')+scale:
      tr('Geometrian lähde tai mittakaava ei kelpaa.','Geometry source or scale is invalid.');
    };
    summarize(id.scale);
    input.oninput=()=>{
     if(working.steps[index].scale!==input.valueAsNumber){checkpoint();working.steps[index]=Object.freeze({...working.steps[index],scale:input.valueAsNumber});}
     summarize(input.valueAsNumber);checkConfirm();
    };
    label.append(input);item.append(label,summary,
     el('p',null,tr('Luonnos käyttää vain lähteen lukukopiota. Alkuperäistä XYZ-objektia ei muuteta.','The draft uses a read-only source copy. The original XYZ object is not changed.')));
   }
   if(ai){
    const labels={line:'Viiva',circle:'Ympyrä',plane:'Taso',cube:'Kuutio',sphere:'Pallo',cylinder:'Sylinteri',cone:'Kartio'};
    const label=el('label',null,tr('Perusmuoto','Primitive'));
    const control=el('select','astral-a2-ai-shape-'+index);
    control.style.cssText='max-width:100%;min-height:44px;font:inherit';
    for(const shape of sessionShapeChoices()){
     const option=el('option',null,tr(labels[shape],shape));option.value=shape;control.append(option);
    }
    control.value=id.shape;
    control.onchange=()=>{
     if(sessionShapeChoices().includes(control.value)&&working.steps[index].shape!==control.value){
      checkpoint();working.steps[index]=Object.freeze({...working.steps[index],shape:control.value});
     }
    };
    label.append(control);
    item.append(label,el('p',null,tr('Esimerkki ei ota yhteyttä tekoälypalveluun eikä piirrä taululle.',
     'The example does not contact an AI service or draw on the board.')));
   }
   if(assembly)item.append(renderLineAssembly({el,button,tr,step:id,sources:assemblySources,preview:previewAssembly,
    showOnBoard:(event,step)=>window.AstralChalkboardXYZ3D?.previewLineAssembly?.(event,step),
    clearOnBoard:()=>window.AstralChalkboardXYZ3D?.cancelLineAssemblyPreview?.(),
    confirmOnBoard:event=>window.AstralChalkboardXYZ3D?.confirmLineAssembly?.(event),
    update:next=>{checkpoint();working.steps[index]=next;checkConfirm();}}));
   const up=button(null,tr('Ylös','Up'),()=>{
    if(index>0){checkpoint();[working.steps[index-1],working.steps[index]]=[working.steps[index],working.steps[index-1]];}
    refresh();
   });
   up.disabled=index===0;
   const remove=button(null,tr('Poista','Remove'),()=>{checkpoint();working.steps.splice(index,1);refresh();});
   item.append(up,remove);chain.append(item);
  });
  checkConfirm();
  add.disabled=working.steps.length>=32;
 };
 captures.addEventListener('astral-receipts-changed',()=>{
  const remaining=available();
  const retained=working.steps.filter(step=>step.operation!=='group.transform'||initial?.steps.includes(step)||remaining.includes(step));
  if(retained.length!==working.steps.length){checkpoint();working.steps=retained;}
  refresh();
 });
 name.oninput=()=>{if(name.value!==working.name){checkpoint();working.name=name.value;}refresh();};
 list.replaceChildren(title,el('p',null,revisionMode?
  tr('Muokkaa kirjaston työkalua. Tallennus säilyttää aiemmat versiot.','Edit the library tool. Saving keeps previous versions.'):
  tr('Järjestä työvaiheet. Määrittely säilyy tämän sivun istunnossa.','Arrange the steps. The definition stays in this page session.')),
  nameLabel,choicesLabel,add,undo,captures,chain,feedback,confirm,button('astral-a2-cancel',tr('Peruuta','Cancel'),back));
 for(const item of list.children)item.style.gridColumn='1 / -1';
 for(const item of [nameLabel,choicesLabel])item.style.cssText+=';display:grid;min-width:0';
 for(const item of [name,choices])item.style.cssText='max-width:100%;min-width:0;min-height:44px;font:inherit';
 refresh();name.focus();
}
