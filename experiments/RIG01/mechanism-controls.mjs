// RIG01c2: extend the existing D07g control area. No clock or independent history.
export function renderMechanismControls(parent,ctx){
 const entry=ctx?.entry?.();if(!entry||!ctx.rigParts||!ctx.editMechanism)return;
 const parts=ctx.rigParts(entry.id)||[];
 if(!parts.length||!parts.every(p=>p.jointRig))return;
 const engine=window.AstralJointD07f,checked=engine.normalizeMechanismTracks(entry.mechanismTracks);
 const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
 const node=(tag,container,label)=>{const n=document.createElement(tag);if(label!==undefined)n.textContent=label;container.append(n);return n;};
 const box=node('details',parent);box.className='anim-joint-key-editor';
 node('summary',box,tr('Mekaaniset nivelkanavat','Mechanical joint channels'));
 const note=node('p',box);note.className='anim-note';note.textContent=tr('Käyttää samaa niveltä ja aikajanaa. Vahvistus ei muuta XYZ-perusgeometriaa.','Uses the same joint and timeline. Applying does not alter baseline XYZ geometry.');
 if(!checked.ok){note.textContent=tr('Virheellinen tallennus säilytetään palautusta varten.','Invalid saved data is retained for recovery.');return;}
 const select=(label,items)=>{const row=node('label',box,label+' '),s=node('select',row);s.setAttribute('aria-label',label);for(const [v,n] of items){const opt=node('option',s,n);opt.value=v;}s.value=items[0]?.[0]??'';return s;};
 const part=select(tr('Osa','Part'),parts.map(p=>[p.sourceId,p.name||p.sourceId]));
 const kind=select(tr('Liiketyyppi','Motion type'),[['spin',tr('Jatkuva kierto','Continuous rotation')],['slide',tr('Liuku','Slide')]]);
 const axis=select(tr('Akseli','Axis'),['x','y','z'].map(a=>[a,a.toUpperCase()]));
 const space=select(tr('Koordinaatisto','Coordinate frame'),[['local',tr('Paikallinen','Local')],['baseline',tr('Perusgeometrian akselit','Baseline axes')]]);
 const fields=node('div',box),status=node('p',box);status.className='anim-note';status.setAttribute('aria-live','polite');
 const row=node('div',box);row.className='anim-library';
 const apply=node('button',row,tr('Vahvista liike','Apply motion'));apply.type='button';
 const remove=node('button',row,tr('Poista kanava','Remove channel'));remove.type='button';
 let readTrack=null,previewButton=null;
 if(ctx.previewMechanism&&ctx.cancelMechanismPreview){
  previewButton=node('button',row,tr('Esikatsele','Preview'));previewButton.type='button';
  const cancel=node('button',row,tr('Peruuta esikatselu','Cancel preview'));cancel.type='button';
  previewButton.onclick=()=>{if(previewButton.disabled||!readTrack)return;const r=ctx.previewMechanism(entry.id,{op:'put',track:readTrack()});status.textContent=r?.ok?tr('Esikatselu · ei tallennettu','Preview · not saved'):tr('Esikatselu hylätty.','Preview rejected.');};
  cancel.onclick=()=>{ctx.cancelMechanismPreview();status.textContent='';};
 }
 const current=()=>checked.tracks.find(c=>c.partId===part.value&&c.kind===kind.value&&c.axis===axis.value);
 const number=(label,value,step='any')=>{const r=node('label',fields,label+' ');const n=node('input',r);n.type='number';n.step=step;n.value=value===undefined?'':String(value);n.setAttribute('aria-label',label);n.style.width='6em';return n;};
 const val=n=>n.value.trim()===''?NaN:Number(n.value);
 function show(){
  fields.replaceChildren();const p=parts.find(p=>p.sourceId===part.value),c=current(),k=kind.value,a=axis.value;
  const allowed=k==='spin'?!p?.jointRig?.limits?.[a]:!!p?.jointRig?.slideLimits?.[a];
  apply.disabled=!allowed;remove.disabled=!c;if(previewButton)previewButton.disabled=!allowed;space.value=c?.space||'local';status.textContent=allowed?'':tr('Valittu akseli ei tue tätä liikettä.','Selected axis does not support this motion.');
  const base=()=>({partId:part.value,kind:kind.value,axis:axis.value,space:space.value});
  if(k==='spin'){
   const rate=number(tr('Nopeus °/s','Rate °/s'),c?.rate??90),phase=number(tr('Vaihe °','Phase °'),c?.phase??0),start=number(tr('Alku s','Start s'),c?.start??0),stop=number(tr('Loppu s (valinnainen)','Stop s (optional)'),c?.stop);
   readTrack=()=>({...base(),rate:val(rate),phase:val(phase),start:val(start),...(stop.value.trim()===''?{}:{stop:val(stop)})});
  }else{
   const keys=(c?.keys||[{t:0,distance:0},{t:2,distance:0}]).map(k=>({...k}));
   const last=keys[keys.length-1],initial=number(tr('Alkusiirtymä XYZ','Initial XYZ displacement'),keys[0].distance),end=number(tr('Loppusiirtymä XYZ','Final XYZ displacement'),last.distance),duration=number(tr('Loppuaika s','End time s'),last.t);
   if(keys.length>2)node('p',fields,tr('Välissä olevat avainruudut säilyvät.','Intermediate keyframes are preserved.'));
   readTrack=()=>({...base(),keys:[{t:0,distance:val(initial)},...keys.slice(1,-1),{t:val(duration),distance:val(end)}]});
  }
 }
 part.onchange=kind.onchange=axis.onchange=()=>{ctx.cancelMechanismPreview?.();show();};
 function submit(edit){const r=ctx.editMechanism(entry.id,edit);if(!r?.ok)status.textContent=tr('Muutosta ei hyväksytty. Tarkista arvot ja nivelrajat.','Edit rejected. Check values and joint limits.');}
 apply.onclick=()=>{if(!apply.disabled&&readTrack)submit({op:'put',track:readTrack()});};
 remove.onclick=()=>{const c=current();if(c)submit({op:'remove',partId:c.partId,kind:c.kind,axis:c.axis});};
 show();
}
