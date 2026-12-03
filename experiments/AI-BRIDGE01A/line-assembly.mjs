import {lineScaleValid} from './line-draft.mjs';

// A3 design only. Outputs immutable native XYZ data; no editor or storage calls.
export function previewLineAssembly(draft,context){
 const fail=reason=>Object.freeze({ok:false,reason});
 const exact=(v,ks)=>v&&Object.getPrototypeOf(v)===Object.prototype&&
  Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
 const id=v=>typeof v==='string'&&/^[a-z][a-z0-9-]{0,31}$/.test(v);
 const bounded=n=>Number.isFinite(n)&&Math.abs(n)<=1000;
 const point=p=>Array.isArray(p)&&p.length===3&&[...p].every(bounded);
 const label=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=48;
 if(!exact(draft,['project','items'])||typeof draft.project!=='string'||!draft.project||
    context?.project!==draft.project||typeof context.hasSource!=='function')return fail('project');
 if(!Array.isArray(draft.items)||draft.items.length<2||draft.items.length>12)return fail('count');
 const planned=new Map(),names=new Set(),sources=new Set();
 for(const item of draft.items){
  if(!exact(item,['id','source','parameter','after'])||!id(item.id)||planned.has(item.id)||
     !exact(item.parameter,['label','value'])||!label(item.parameter.label)||!lineScaleValid(item.parameter.value))
   return fail('parameter');
  const name=item.parameter.label.trim(),folded=name.toLocaleLowerCase('fi-FI');
  if(names.has(folded))return fail('duplicate-parameter');
  if(item.after!==null&&(!id(item.after)||!planned.has(item.after)))return fail('dependency');
  const {source}=item;
  if(!exact(source,['uid','points'])||typeof source.uid!=='string'||!/^3d[a-z0-9]+-[a-z0-9]+$/.test(source.uid)||
     sources.has(source.uid)||!context.hasSource(source.uid)||
     !Array.isArray(source.points)||source.points.length!==2||![...source.points].every(point))return fail('source');
  const [a,b]=source.points;
  const start=[...(item.after===null?a:planned.get(item.after).points[1])];
  const delta=b.map((value,k)=>(value-a[k])*item.parameter.value);
  const end=start.map((value,k)=>value+delta[k]);
  if(!point(end)||Math.hypot(...end.map((value,k)=>value-start[k]))<=0)return fail('geometry');
  const parameter=Object.freeze({label:name,value:item.parameter.value});
  planned.set(item.id,Object.freeze({id:item.id,source:source.uid,parameter,after:item.after,
   points:Object.freeze([Object.freeze(start),Object.freeze(end)])}));
  names.add(folded);
  sources.add(source.uid);
 }
 return Object.freeze({ok:true,segments:Object.freeze([...planned.values()])});
}

export function renderLineAssembly({el,button,tr,step,sources,preview,showOnBoard,clearOnBoard,confirmOnBoard,update}){
 const section=el('section',null);
 section.append(el('p',null,tr('XYZ-yhteenveto. Ei piirrä tai muuta taulua.','XYZ summary. Does not draw or change the board.')));
 const summary=el('p','astral-a3-summary');summary.setAttribute('role','status');
 const feedback=el('p',null);feedback.setAttribute('role','status');
 let current=step;
 const show=button('astral-a3-preview',tr('Näytä 3D-esikatselu','Show 3D preview'),event=>{
  const shown=showOnBoard(event,current);
  commit.disabled=!shown;
  feedback.textContent=shown?tr('Esikatselu näkyy taululla. Mitään ei tallenneta.','Preview is visible on the board. Nothing is saved.'):
   tr('Esikatselu ei ole käytettävissä. Tarkista lähdeviivat.','Preview unavailable. Check the source lines.');
 });
 const commit=button('astral-a3-confirm',tr('Vahvista taululle','Confirm on the board'),event=>{
  const result=confirmOnBoard(event);
  if(!event.isTrusted)return;
  commit.disabled=true;
  feedback.textContent=result==='ok'?tr('Yhdistelmä lisätty. Kumoa poistaa molemmat viivat.','Assembly added. Undo removes both lines.'):
   result==='storage'?tr('Tallennus epäonnistui. Taulu ei muuttunut.','Save failed. The board did not change.'):
   tr('Esikatselu on vanhentunut. Tarkista lähdeviivat.','The preview is stale. Check the source lines.');
 });
 commit.disabled=true;
 const cancel=button('astral-a3-cancel-preview',tr('Sulje 3D-esikatselu','Close 3D preview'),()=>{
  clearOnBoard();feedback.textContent='';commit.disabled=true;
 });
 const items=step.items.map(item=>({...item,parameter:{...item.parameter}}));
 const publish=()=>{
  const next=Object.freeze({...step,items:Object.freeze(items.map(item=>
   Object.freeze({...item,parameter:Object.freeze({...item.parameter})})))});
  clearOnBoard();feedback.textContent='';commit.disabled=true;current=next;
  const result=preview(next);
  show.disabled=!result.ok;
  const number=new Intl.NumberFormat(undefined,{maximumFractionDigits:4});
  const coordinates=p=>'('+p.map(x=>number.format(x)).join(' / ')+')';
  summary.textContent=result.ok?result.segments.map(item=>
   item.parameter.label+': '+item.points.map(coordinates).join(' → ')).join(' · '):
   tr('Tarkista nimet, arvot ja lähdeviivat.','Check the names, values, and source lines.');
  update(next,result.ok);
 };
 for(const [index,item] of items.entries()){
  const sourceLabel=el('label',null,index===0?tr('Ensimmäinen lähdeviiva','First source line'):tr('Toinen lähdeviiva','Second source line'));
  const source=el('select','astral-a3-source-'+index);
  const candidates=sources.some(s=>s.source.uid===item.source.uid)?sources:
   [...sources,{name:tr('Alkuperäinen lähde','Original source'),source:item.source}];
  for(const entry of candidates){
   const option=el('option',null,entry.name);option.value=entry.source.uid;source.append(option);
  }
  source.value=item.source.uid;
  source.onchange=()=>{
   const candidate=candidates.find(s=>s.source.uid===source.value);
   if(candidate){item.source=candidate.source;publish();}
  };
  const nameLabel=el('label',null,tr('Parametrin nimi','Parameter name'));
  const name=el('input','astral-a3-parameter-'+index);name.maxLength=48;name.value=item.parameter.label;
  name.oninput=()=>{item.parameter.label=name.value;publish();};
  const valueLabel=el('label',null,tr('Pituuskerroin (0,25–2)','Length factor (0.25–2)'));
  const value=el('input','astral-a3-value-'+index);value.type='number';value.step='any';value.min='0.25';value.max='2';
  value.value=Number.isFinite(item.parameter.value)?String(item.parameter.value):'';
  value.oninput=()=>{item.parameter.value=value.valueAsNumber;publish();};
  for(const input of [source,name,value])input.style.cssText='max-width:100%;min-width:0;min-height:44px;font:inherit';
  for(const label of [sourceLabel,nameLabel,valueLabel])label.style.cssText='display:grid;min-width:0';
  sourceLabel.append(source);nameLabel.append(name);valueLabel.append(value);
  section.append(sourceLabel,nameLabel,valueLabel);
 }
 const depLabel=el('label',null,tr('Toisen viivan riippuvuus','Second line dependency'));
 const dep=el('select','astral-a3-dependency');
 dep.style.cssText='max-width:100%;min-height:44px;font:inherit';
 for(const [id,title] of [['',tr('Itsenäinen','Independent')],[items[0].id,tr('Ensimmäisen viivan päähän','Attach to the end of the first line')]]){
  const option=el('option',null,title);option.value=id;dep.append(option);
 }
 dep.value=items[1].after??'';
 dep.onchange=()=>{items[1].after=dep.value||null;publish();};
 depLabel.style.cssText='display:grid;min-width:0';
 depLabel.append(dep);section.append(depLabel,summary,show,commit,cancel,feedback);
 publish();
 return section;
}
