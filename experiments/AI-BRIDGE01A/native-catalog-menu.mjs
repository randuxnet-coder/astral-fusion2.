import {renderToolEditor} from './native-tool-editor.mjs';
import {listParameterIssue} from './parameter-draft.mjs';
// Populate the existing menu's action list; do not create a second panel,
// call native commands, persist preferences or surface project identifiers.
export function renderNativeCatalog({list, button, el, tr, en, description, back, model, readContext, definitions, picked, library, eligibleIds=null, choose=null}) {
 model.language(en?'en':'fi');
 const language=model.status().lang;
 const search=el('input','astral-a1-catalog-search');
 search.type='search';search.maxLength=120;
 search.placeholder=tr('Etsi työkaluja','Search tools');
 search.setAttribute('aria-label',search.placeholder);
 search.style.cssText='max-width:100%;min-width:0;min-height:44px;font:inherit';
 const group=el('select','astral-a1-catalog-group');
 group.setAttribute('aria-label',tr('Työkaluryhmä','Tool group'));
 group.style.cssText='max-width:100%;min-width:0;min-height:44px;font:inherit';
 for(const item of model.categories()){
  const option=el('option',null,item.label);option.value=item.id;group.append(option);
 }
 const notice=el('p',null,choose?tr('Valitse työkalu. Vahvista lisäys työkalupalkin asetuksissa.','Choose a tool, then confirm in toolbar settings.'):tr('Työkalujen kuvaukset. Valinta ei suorita työkalua.','Tool descriptions. Selecting does not run a tool.'));
 const status=el('p','astral-a1-catalog-status');
 status.setAttribute('role','status');
 const rows=el('div','astral-a1-catalog-rows');
 rows.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,8rem),1fr));gap:4px;min-width:0';
 const detail=el('section','astral-a1-catalog-detail');
 detail.style.cssText='min-width:0;overflow-wrap:anywhere';
 const renderDetail=()=>{
  const entry=model.detail();
  detail.replaceChildren();
  if(!entry)return;
  detail.append(el('strong',null,entry.label[language]));
  const draft=entry.status==='draft-validation-only';
  const hint=draft?tr('Parametriluonnos. Ei suoritettavissa.','Parameter draft. Not executable.'):
   description(entry.id)||tr('Sisäinen valikkokuvaus.','Internal menu description.');
  detail.append(el('p',null,hint));
  if(draft)renderParameterSummary({detail,entry,language,el,tr,button});
  if(choose&&eligibleIds.has(entry.id))detail.append(button('astral-a1-catalog-choose',tr('Valitse työkalupalkkiin','Choose for toolbar'),()=>choose(entry.id)));
  for(const item of rows.children)item.setAttribute('aria-pressed',String(item.dataset.toolId===entry.id));
 };
 const renderRows=()=>{
  const entries=model.list().filter(entry=>!eligibleIds||eligibleIds.has(entry.id));
  if(entries.length){
   rows.replaceChildren(...entries.map(entry=>{
    const item=button(null,entry.label[language],()=>{model.select(entry.id);renderDetail();});
    item.style.cssText='min-width:0;min-height:44px;white-space:normal;overflow-wrap:anywhere';
    item.dataset.toolId=entry.id;item.setAttribute('aria-pressed','false');return item;
   }));
  }else rows.replaceChildren(el('p',null,group.value==='own'?
   tr('Istunnon omat työkalut näkyvät luontipainikkeen yhteydessä.','Session tools appear beside the creation button.'):
   tr('Ei hakutuloksia.','No results.')));
  renderDetail();
 };
 search.oninput=()=>{model.search(search.value);renderRows();};
 group.onchange=()=>{model.setCategory(group.value);renderRows();};
 const context=readContext();
 status.textContent=context?.ok?tr('Projekti tunnistettu. Vain luku.','Project recognized. Read only.'):
  context?.reason==='project-unavailable'?tr('Ei aktiivista projektia.','No active project.'):
  tr('Työtilaa ei voi lukea juuri nyt.','Workspace is not readable right now.');
 const own=el('section','astral-a2-tools');
 const project=context?.ok?context.project:null;
 const ownsWorkspace=()=>{const current=readContext();return current?.ok&&current.project===project;};
 if(!choose&&project){
  const tools=model.list().filter(tool=>['edit.select','edit.line','edit.free','edit.group','edit.transform'].includes(tool.id));
  const lineSource=()=>ownsWorkspace()?window.AstralChalkboardXYZ3D?.selectedLineDraft?.():null;
  const objectSource=()=>ownsWorkspace()?window.AstralChalkboardXYZ3D?.selectedObjectDraft?.():null;
  const validLines=steps=>steps.every(step=>{
   if(step.operation!=='xyz.line-template')return true;
   if(step.project!==project||!step.source?.uid)return false;
   const current=window.AstralChalkboardXYZ3D?.lineDraftSource?.(step.source.uid);
   return !!current&&JSON.stringify(current)===JSON.stringify(step.source);
  });
  const validObjects=steps=>steps.every(step=>{
   if(step.operation!=='xyz.object-template')return true;
   if(step.project!==project||!step.source?.uid)return false;
   const current=window.AstralChalkboardXYZ3D?.objectDraftSource?.(step.source.uid);
   return !!current&&JSON.stringify(current)===JSON.stringify(step.source);
  });
  const hasSource=uid=>ownsWorkspace()&&!!window.AstralChalkboardXYZ3D?.hasLineDraftSource?.(uid);
  const assemblySources=()=>{
   const result=new Map();
   for(const definition of definitions.get(project)||[]){
    for(const step of definition.steps){
     if(step.operation==='xyz.line-template'&&step.project===project&&hasSource(step.source.uid)&&!result.has(step.source.uid))
      result.set(step.source.uid,{name:definition.name,source:step.source,scale:step.scale});
    }
   }
   return [...result.values()];
  };
  const previewAssembly=step=>previewLineAssembly({project:step.project,items:step.items},{project,hasSource});
  const noticeLibrary=el('p','astral-a4-status');
  noticeLibrary.setAttribute('role','status');
  noticeLibrary.tabIndex=-1;
  const openEditor=(index=null,seed=null,copy=null)=>{
   if(!ownsWorkspace())return back();
   const existing=definitions.get(project)||[];
   const returnToCatalog=()=>{show();own.querySelector('button')?.focus();};
   const available=()=>ownsWorkspace()?(window.AstralK055NScene?.acceptedSteps()||[]).filter(step=>!picked.has(step)):[];
   const initial=copy??(seed?{name:'',steps:[seed]}:existing[index]);
   renderToolEditor({list,el,button,tr,language,tools,available,initial,assemblySources:assemblySources(),previewAssembly,
    back:returnToCatalog,
    validateStep:step=>validLines([step])&&validObjects([step])&&
     (step.operation!=='xyz.line-assembly'||previewAssembly(step).ok)&&
     (step.operation!=='ai.shape-example'||(step.project===project&&
      !!readSessionAIExample(buildSessionAIExample(step.project,step.shape),readContext()))),
    save:definition=>{
    if(!ownsWorkspace())return back();
    if(!validLines(definition.steps)||!validObjects(definition.steps)||definition.steps.some(step=>
     step.operation==='xyz.line-assembly'&&!previewAssembly(step).ok))return false;
    const context=readContext();
    if(definition.steps.some(step=>step.operation==='ai.shape-example'&&
      (step.project!==project||!readSessionAIExample(buildSessionAIExample(step.project,step.shape),context))))return false;
    const additions=definition.steps.filter(step=>step.operation==='group.transform'&&!existing[index]?.steps.includes(step));
    if(additions.some(step=>!available().includes(step)))return returnToCatalog();
    for(const step of additions)picked.add(step);
    if(index===null)existing.push(definition);else existing[index]=definition;
    definitions.set(project,existing);renderOwn();returnToCatalog();
   }});
  };
  // A4 revision editing is deliberately separate from an editable session copy.
  const openRevision=record=>{
   if(!ownsWorkspace())return back();
   const initial=record.versions.at(-1);
   const returnToCatalog=()=>{renderOwn();show();own.querySelector('button')?.focus();};
   renderToolEditor({list,el,button,tr,language,tools,available:()=>[],initial,revisionMode:true,
    back:returnToCatalog,save:(definition,event)=>{
     if(!event?.isTrusted||!ownsWorkspace())return tr('Työtila tai vahvistus ei kelpaa.','Workspace or confirmation is invalid.');
     const result=library.revise(project,record.id,record.revision,definition);
     if(!result.ok)return result.reason==='stale'?tr('Versio on muuttunut. Avaa työkalu uudelleen.','The version changed. Reopen the tool.'):
      result.reason==='duplicate'?tr('Kirjastossa on jo samanniminen työkalu.','A tool with this name is already in the library.'):
      tr('Tallennus ei onnistunut. Aiemmat versiot säilyivät.','Save failed. Previous versions were kept.');
     returnToCatalog();
     noticeLibrary.textContent=tr('Työkalun versio tallennettu.','Tool version saved.');
     noticeLibrary.focus();
    }});
  };
  // Import is staged in the existing menu; reading a file never writes a project.
  const appendTransfer=section=>{
   const input=el('input','astral-a4-import-file');
   input.type='file';input.accept='.json,application/json';
   input.setAttribute('aria-label',tr('Valitse työkalutiedosto','Choose tool file'));
   input.style.cssText='max-width:100%;min-width:0;font:inherit';
   const preview=el('div','astral-a4-import-preview');
   preview.setAttribute('role','status');
   let generation=0, pending=null;
   const active=()=>ownsWorkspace()&&list.contains(section);
   const clear=()=>{generation++;pending=null;input.value='';preview.replaceChildren();};
   input.onchange=async()=>{
    const ticket=++generation;
    pending=null;preview.replaceChildren();
    if(!active())return;
    const file=input.files?.[0];
    if(!file)return;
    const invalid=()=>{preview.replaceChildren(el('p',null,tr('Työkalutiedosto ei kelpaa.','Invalid tool file.')));};
    if(input.files.length!==1||file.size>131072)return invalid();
    let raw;
    try{raw=await file.text();}catch{if(ticket===generation&&active())invalid();return;}
    if(ticket!==generation||!active())return;
    const result=library.decodePackage(raw);
    if(!result.ok)return invalid();
    pending=raw;
    const latest=result.versions.at(-1);
    preview.append(el('p',null,latest.name+' · '+tr('Versioita: ','Versions: ')+result.versions.length+' · '+tr('Työvaiheita: ','Steps: ')+latest.steps.length),
     el('p',null,tr('Tuodaan uutena työkaluna tähän projektiin. Ei suoriteta työvaiheita.','Import as a new tool in this project. No steps will be executed.')),
     button('astral-a4-import-confirm',tr('Vahvista tuonti','Confirm import'),event=>{
      if(!event?.isTrusted||!active()||ticket!==generation||pending!==raw)return;
      const saved=library.importTool(project,raw);
      if(!saved.ok){
       noticeLibrary.textContent=saved.reason==='duplicate'?tr('Kirjastossa on jo samanniminen työkalu.','A tool with this name is already in the library.'):
        tr('Tuonti ei onnistunut. Aiemmat työkalut säilyivät.','Import failed. Existing tools were kept.');
       noticeLibrary.focus();return;
      }
      clear();renderOwn();noticeLibrary.textContent=tr('Työkalu tuotu kirjastoon.','Tool imported into the library.');noticeLibrary.focus();
     }),
     button('astral-a4-import-cancel',tr('Peruuta tuonti','Cancel import'),clear));
   };
   const label=el('label',null,tr('Tuo työkalutiedosto','Import tool file'));label.append(input);
   label.style.cssText='display:grid;min-width:0';
   section.append(label,preview);
  };
  // Permission is local metadata for the exact current tool description.
  // Never transmit a description or execute a command from this menu.
  const appendPermission=(section,record,permissions)=>{
   const entry=record.versions.at(-1);
   const area=el('div',null);
   area.dataset.a4Permission=String(record.id);
   const state=el('p',null);
   state.setAttribute('role','status');
   area.append(state);section.append(area);
   const active=()=>ownsWorkspace()&&list.contains(area);
   if(!permissions.ok){
    state.textContent=tr('AI-lupatietoa ei voi lukea. Ei lupaa.','AI permission data unavailable. No permission.');
    return;
   }
   const allowed=permissions.entries.some(g=>g.id===record.id&&g.revision===record.revision);
   state.textContent=allowed?tr('AI-kuvauslupa: sallittu tälle versiolle.','AI description permission: granted for this version.'):
    tr('AI-kuvauslupa: ei sallittu.','AI description permission: not granted.');
   const apply=(event,enabled)=>{
    if(!event?.isTrusted||!active())return;
    const result=library.setPermission(project,record.id,record.revision,enabled);
    if(!result.ok){
     noticeLibrary.textContent=tr('Lupamuutos ei onnistunut. Avaa kirjasto uudelleen.','Permission change failed. Reopen the library.');
     noticeLibrary.focus();return;
    }
    renderOwn();
    noticeLibrary.textContent=enabled?tr('AI-kuvauslupa myönnetty tälle versiolle.','AI description permission granted for this version.'):
     tr('AI-kuvauslupa peruutettu.','AI description permission revoked.');
    noticeLibrary.focus();
   };
   if(allowed){
    area.append(button(null,tr('Peruuta AI-lupa: ','Revoke AI permission: ')+entry.name,event=>apply(event,false)));
   }else{
    const prompt=el('div',null);
    const grant=button(null,tr('Salli AI-kuvaus: ','Allow AI description: ')+entry.name,event=>{
     if(!event?.isTrusted||!active())return;
     grant.disabled=true;
     prompt.replaceChildren(el('p',null,tr('Salli tämän työkalun nykyisen version kuvaus AI:lle. Tämä ei suorita työkalua eikä lähetä tietoja nyt.',
      'Allow AI access to the current tool description. This does not execute the tool or send data now.')),
      button(null,tr('Vahvista AI-lupa: ','Confirm AI permission: ')+entry.name,e=>apply(e,true)),
      button(null,tr('Peruuta luvan myöntäminen','Cancel permission grant'),()=>{prompt.replaceChildren();grant.disabled=false;}));
    });
    area.append(grant,prompt);
   }
  };
  const renderOwn=()=>{
   own.replaceChildren(button('astral-a2-create',tr('Luo uusi työkalu','Create new tool'),()=>openEditor()));
   const object=objectSource();
   if(object)own.append(button('astral-a2-from-object',tr('Tee valitusta XYZ-objektista luonnos','Draft from selected XYZ object'),()=>{
    const current=objectSource();
    if(current?.uid===object.uid&&current.geometry)
     openEditor(null,Object.freeze({operation:'xyz.object-template',project,source:current,scale:1}));
   }));
   const source=lineSource();
   if(source)own.append(button('astral-a2-from-line',tr('Tee valitusta viivasta työkalu','Make tool from selected line'),()=>{
    const current=lineSource();if(current?.uid===source.uid)
     openEditor(null,Object.freeze({operation:'xyz.line-template',project,source:current,scale:1}));
   }));
   own.append(button('astral-a2-ai-example',tr('Kokeile AI-esimerkkiluonnosta','Try an AI example draft'),()=>{
    if(!ownsWorkspace())return back();
    const seed=readSessionAIExample(buildSessionAIExample(project),readContext());
    if(seed)openEditor(null,seed);
   }));
   if(assemblySources().length>=2)
    own.append(button('astral-a3-combine',tr('Yhdistä kaksi viivaluonnosta','Combine two line drafts'),()=>{
     const candidates=assemblySources();
     if(candidates.length<2)return;
     const items=candidates.slice(0,2).map((entry,index)=>({
      id:index?'b':'a',source:entry.source,after:index?'a':null,
      parameter:{label:index?tr('Toinen pituus','Second length'):tr('Ensimmäinen pituus','First length'),value:entry.scale}
     }));
     openEditor(null,{operation:'xyz.line-assembly',project,items});
    }));
   const stored=ownsWorkspace()?library.inspect(project):{ok:false,entries:[]};
   const permissions=ownsWorkspace()?library.readAllowed(project):{ok:false,entries:[]};
   for(const [index,definition] of (definitions.get(project)||[]).entries()){
    own.append(button(null,tr('Muokkaa: ','Edit: ')+definition.name,()=>openEditor(index)));
    if(library.supports(definition))
     own.append(button(null,tr('Tallenna kirjastoon: ','Save to library: ')+definition.name,event=>{
      if(!event.isTrusted||!ownsWorkspace()||(definitions.get(project)||[])[index]!==definition)return;
      const result=library.add(project,definition);
      renderOwn();
      noticeLibrary.textContent=result.ok?tr('Työkalu tallennettu kirjastoon.','Tool saved to the library.'):
       result.reason==='duplicate'?tr('Kirjastossa on jo samanniminen työkalu.','A tool with this name is already in the library.'):
       tr('Tallennus ei onnistunut. Aiemmat työkalut säilyivät.','Save failed. Existing tools were kept.');
      noticeLibrary.focus();
     }));
   }
   const section=el('section','astral-a4-library');
   section.append(el('h3',null,tr('Paikallinen työkalukirjasto','Local tool library')),
    el('p',null,tr('Vain käsin koottujen työkalujen kuvaukset. Kokeilussa kirjasto säilyy tässä välilehdessä uudelleenlatauksen yli.',
     'Manually assembled tool descriptions only. In this experiment the library survives a reload in this tab.')));
   if(!stored.ok)section.append(el('p',null,tr('Kirjastoa ei voi lukea.','Cannot read the library.')));
   else if(!stored.entries.length)section.append(el('p',null,tr('Ei tallennettuja työkaluja.','No saved tools.')));
   else for(const record of stored.entries){
    const entry=record.versions.at(-1);
    section.append(el('p',null,entry.name+' · '+tr('Versio ','Version ')+record.revision),
     button(null,tr('Avaa muokkauskopio: ','Open editable copy: ')+entry.name,()=>openEditor(null,null,entry)),
     button(null,tr('Muokkaa kirjastossa: ','Edit in library: ')+entry.name,()=>openRevision(record)),
     button(null,tr('Vie työkalu: ','Export tool: ')+entry.name,event=>{
      if(!event?.isTrusted||!ownsWorkspace()||!list.contains(section))return;
      const result=library.exportTool(project,record.id,record.revision);
      if(!result.ok){noticeLibrary.textContent=tr('Vienti ei onnistunut. Avaa kirjasto uudelleen.','Export failed. Reopen the library.');return;}
      const url=URL.createObjectURL(new Blob([result.data],{type:'application/json'}));
      const link=el('a',null);link.href=url;link.download='astral-tyokalu.json';
      section.append(link);
      try{link.click();}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
     }));
    const history=el('details',null);
    history.append(el('summary',null,tr('Versiohistoria: ','Version history: ')+entry.name));
    for(const [index,version] of record.versions.entries()){
     history.append(button(null,tr('Avaa version muokkauskopio: ','Open version copy: ')+version.name+' (v'+(index+1)+')',
      ()=>openEditor(null,null,version)));
    }
    section.append(history);
    appendPermission(section,record,permissions);
   }
   if(stored.ok)appendTransfer(section);
   section.append(noticeLibrary);own.append(section);
  };
  renderOwn();
 }
 const backButton=button('astral-a1-catalog-back',tr('Takaisin','Back'),back);
 const heading=el('h2',null,tr('Työkalukatalogi','Tool catalog'));heading.style.margin='0';
 const show=()=>{
  list.replaceChildren(backButton,heading,notice,status,search,group,detail,rows);
  if(own.childElementCount)group.after(own);
  for(const child of list.children)child.style.gridColumn='1 / -1';
 };
 show();
 renderRows();backButton.focus();
}

function renderParameterSummary({detail,entry,language,el,tr,button}) {
 const controls=el('div',null);
 controls.style.cssText='display:grid;gap:6px;min-width:0';
 const summary=el('p','astral-a1-summary');
 summary.setAttribute('role','status');
 const readers=[];
 const valueLabel=value=>{
  const shapes={line:'Viiva',circle:'Ympyrä',plane:'Taso',cube:'Kuutio',sphere:'Pallo',cylinder:'Sylinteri',cone:'Kartio'};
  if(value===null)return tr('Kaikki akselit','All axes');
  if(value==='native-xyz')return 'XYZ';
  if(value===true)return tr('Kyllä','Yes');
  if(value===false)return tr('Ei','No');
  if(Object.hasOwn(shapes,value))return tr(shapes[value],value);
  return value.toUpperCase();
 };
 const update=()=>{
  const results=readers.map(read=>read());
  const invalid=results.filter(item=>item.invalid);
  summary.textContent=invalid.length?tr('Tarkista arvot: ','Check values: ')+invalid.map(item=>item.name).join(', '):
   results.filter(item=>item.value!==undefined).map(item=>item.name+' '+item.value).join(' · ')||tr('Luonnos on tyhjä.','Draft is empty.');
 };
 detail.append(el('h3',null,tr('Parametrien yhteenveto','Parameter summary')),
  el('p',null,tr('Kokeilu ei näytä XYZ-geometriaa eikä muuta projektia.','This trial summarizes values without displaying XYZ geometry or changing the project.')),controls,summary);
 for(const [key,field] of Object.entries(entry.parameters)){
  const name=field.label[language];
  if(field.type==='target'){
   controls.append(el('p',null,name+' — '+tr('Kohdetta ei sidota tässä kokeilussa.','Targets are unbound in this trial.')));
   continue;
  }
  if(field.type==='xyz-list'||field.type==='key-list'){
   const points=field.type==='xyz-list';
   const label=el('label',null,name+' ('+field.minItems+'–'+field.maxItems+')');
   const help=points?tr('Kirjoita X Y Z välilyönnein, yksi piste riville.','Enter X Y Z separated by spaces, one point per line.'):
    tr('Kirjoita aika ja kulma välilyönnillä, yksi avainruutu riville.','Enter time and angle separated by a space, one keyframe per line.');
   const input=el('textarea',null);
   input.maxLength=8192;input.rows=3;input.dataset.parameter=key;
   label.style.cssText='display:grid;min-width:0';input.style.cssText='max-width:100%;min-width:0;font:inherit';
   label.append(el('small',null,help),input);controls.append(label);
   readers.push(()=>{
    const raw=input.value.trim();
    const rows=raw?raw.split(/\r?\n/).map(line=>line.trim().split(/\s+/).map(token=>
     /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(token)?Number(token.replace(',','.')):NaN)):[];
    const values=points?rows:rows.map(row=>row.length===2?{t:row[0],deg:row[1]}:null);
    const invalid=!!raw&&!!listParameterIssue(field,values);
    input.setAttribute('aria-invalid',String(invalid));
    return {name,invalid,value:raw?rows.map(row=>'('+row.join(' / ')+')').join(' → '):undefined};
   });
   input.oninput=update;
   continue;
  }
  const numeric=field.type==='number';
  const label=el('label',null,name+(numeric?' ('+field.min+' … '+field.max+')':''));
  label.style.cssText='display:grid;min-width:0';
  const input=el(numeric?'input':'select',null);
  input.dataset.parameter=key;
  input.style.cssText='min-width:0;max-width:100%;min-height:44px;font:inherit';
  if(numeric){
   input.type='number'; input.step='any'; input.min=field.min; input.max=field.max;
  }else{
   const placeholder=el('option',null,tr('Valitse','Choose'));placeholder.value='';input.append(placeholder);
   for(const value of field.values||[false,true]){
    const option=el('option',null,valueLabel(value));option.value=JSON.stringify(value);input.append(option);
   }
  }
  readers.push(()=>{
   const invalid=!input.validity.valid;
   input.setAttribute('aria-invalid',String(invalid));
   const value=input.value===''?undefined:numeric?input.valueAsNumber:valueLabel(JSON.parse(input.value));
   return {name,value,invalid};
  });
  input.oninput=update;input.onchange=update;
  label.append(input);controls.append(label);
 }
 detail.append(button('astral-a1-clear',tr('Tyhjennä luonnos','Clear draft'),()=>{
  for(const input of controls.querySelectorAll('input,select,textarea'))input.value='';
  update();
 }));
 update();
}
