// Session-only definitions. The editor receives descriptors and never a command runner.
export function renderToolEditor({list,el,button,tr,language,tools,initial,save,back}){
 const working={name:initial?.name||'',steps:[...(initial?.steps||[])]};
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
 const add=button('astral-a2-add',tr('Lisää työvaihe','Add step'),()=>{
  if(working.steps.length<32&&tools.some(tool=>tool.id===choices.value))working.steps.push(choices.value);
  refresh();
 });
 const confirm=button('astral-a2-keep',tr('Säilytä istunnossa','Keep for this session'),()=>{
  const clean=name.value.trim();
  if(clean&&clean.length<=80&&working.steps.length&&working.steps.length<=32)
   save({name:clean,steps:[...working.steps]});
 });
 const refresh=()=>{
  chain.replaceChildren();
  working.steps.forEach((id,index)=>{
   const tool=tools.find(item=>item.id===id);
   const item=el('li',null,tool.label[language]+' ');
   const up=button(null,tr('Ylös','Up'),()=>{
    if(index>0)[working.steps[index-1],working.steps[index]]=[id,working.steps[index-1]];
    refresh();
   });
   up.disabled=index===0;
   const remove=button(null,tr('Poista','Remove'),()=>{working.steps.splice(index,1);refresh();});
   item.append(up,remove);chain.append(item);
  });
  confirm.disabled=!name.value.trim()||!working.steps.length;
  add.disabled=working.steps.length>=32;
 };
 name.oninput=refresh;
 list.replaceChildren(title,el('p',null,tr('Järjestä työvaiheet. Määrittely säilyy tämän sivun istunnossa.','Arrange the steps. The definition stays in this page session.')),
  nameLabel,choicesLabel,add,chain,confirm,button('astral-a2-cancel',tr('Peruuta','Cancel'),back));
 for(const item of list.children)item.style.gridColumn='1 / -1';
 for(const item of [nameLabel,choicesLabel])item.style.cssText+=';display:grid;min-width:0';
 for(const item of [name,choices])item.style.cssText='max-width:100%;min-width:0;min-height:44px;font:inherit';
 refresh();name.focus();
}
