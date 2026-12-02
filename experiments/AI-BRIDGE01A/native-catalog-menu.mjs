// Populate the existing menu's action list; do not create a second panel,
// call native commands, persist preferences or surface project identifiers.
export function renderNativeCatalog({list, button, el, tr, en, description, back, model, readContext, eligibleIds=null, choose=null}) {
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
  if(draft){
   const fields=el('ul',null);
   for(const field of Object.values(entry.parameters)){
    fields.append(el('li',null,field.label[language]+(field.type==='number'?' ('+field.min+' … '+field.max+')':'')));
   }
   detail.append(fields);
  }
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
   tr('Omat työkalut tulevat vaiheessa A2.','Custom tools are planned for A2.'):
   tr('Ei hakutuloksia.','No results.')));
  renderDetail();
 };
 search.oninput=()=>{model.search(search.value);renderRows();};
 group.onchange=()=>{model.setCategory(group.value);renderRows();};
 const context=readContext();
 status.textContent=context?.ok?tr('Projekti tunnistettu. Vain luku.','Project recognized. Read only.'):
  context?.reason==='project-unavailable'?tr('Ei aktiivista projektia.','No active project.'):
  tr('Työtilaa ei voi lukea juuri nyt.','Workspace is not readable right now.');
 const backButton=button('astral-a1-catalog-back',tr('Takaisin','Back'),back);
 const heading=el('h2',null,tr('Työkalukatalogi','Tool catalog'));heading.style.margin='0';
 list.replaceChildren(backButton,heading,notice,status,search,group,detail,rows);
 for(const child of list.children)child.style.gridColumn='1 / -1';
 renderRows();backButton.focus();
}
