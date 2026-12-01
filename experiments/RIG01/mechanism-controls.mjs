// RIG01c2: extend the existing D07g control area. No clock or independent history.
export function renderMechanismControls(parent,ctx){
 const entry=ctx?.entry?.();if(!entry||!ctx.rigParts||!ctx.editMechanism)return;
 const baseline=ctx.rigParts(entry.id)||[];
 const effective=window.AstralJointD07f.applyRigOverrides?.(baseline,entry.rigOverrides)||{ok:true,parts:baseline};
 const parts=effective.parts||baseline;
 if(!parts.length||!parts.every(p=>p.jointRig))return;
 const engine=window.AstralJointD07f,checked=engine.normalizeMechanismTracks(entry.mechanismTracks);
 const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
 const node=(tag,container,label)=>{const n=document.createElement(tag);if(label!==undefined)n.textContent=label;container.append(n);return n;};
 const box=node('details',parent);box.className='anim-joint-key-editor';
 node('summary',box,tr('Mekaaniset nivelkanavat','Mechanical joint channels'));
 const note=node('p',box);note.className='anim-note';note.textContent=tr('Käyttää samaa niveltä ja aikajanaa. Vahvistus ei muuta XYZ-perusgeometriaa.','Uses the same joint and timeline. Applying does not alter baseline XYZ geometry.');
 if(!checked.ok||!effective.ok){note.textContent=tr('Virheellinen tallennus säilytetään palautusta varten.','Invalid saved data is retained for recovery.');return;}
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
 const settings=ctx.editRig?node('details',box):null;
 if(settings)node('summary',settings,tr('Nivelpiste ja liikerajat','Pivot and movement limits'));
 const settingsFields=settings?node('div',settings):null;
 function showSettings(){
  if(!settingsFields)return;
  settingsFields.replaceChildren();
  const p=parts.find(p=>p.sourceId===part.value);if(!p)return;
  const label=(title)=>node('label',settingsFields,title+' ');
  const num=(title,v,step='any')=>{const n=node('input',label(title));n.type='number';n.step=step;n.value=v===undefined?'':String(v);n.setAttribute('aria-label',title);n.style.width='6em';return n;};
  const pivot=num(tr('Nivelpisteen indeksi','Pivot point index'),p.jointRig.pivotIndex,'1');pivot.min='0';pivot.max=String(p.points.length-1);
  const position=node('output',settingsFields);
  const showPivot=()=>{const q=p.points[Number(pivot.value)];position.textContent=q?'XYZ: '+q.map(v=>Number(v.toFixed(3))).join(', '):tr('Virheellinen piste','Invalid point');};
  pivot.oninput=showPivot;showPivot();
  if(ctx.pickRigPivot){
   const b=node('button',settingsFields,tr('Valitse magneetilla','Pick with magnet'));b.type='button';
   const choices=node('div',settingsFields),hint=node('p',settingsFields);hint.setAttribute('aria-live','polite');
   b.onclick=()=>{
    choices.replaceChildren();hint.textContent=tr('Kosketa valitun osan pistettä kankaalla.','Touch a vertex of the selected part on the canvas.');
    const ok=ctx.pickRigPivot(entry.id,p.sourceId,hits=>{
     choices.replaceChildren();
     if(!hits?.length){hint.textContent=tr('Ei sopivaa pistettä. Valitse uudelleen.','No valid vertex. Pick again.');return;}
     const use=hit=>{pivot.value=String(hit.index);showPivot();ctx.markRigPivot?.(entry.id,p.sourceId,hit.index);hint.textContent=tr('Piste valittu · ei tallennettu','Vertex selected · not saved');};
     use(hits[0]);
     for(const hit of hits){const pick=node('button',choices,String(hit.index)+' · '+hit.point.map(v=>Number(v.toFixed(2))).join(', '));pick.type='button';pick.onclick=()=>use(hit);}
    });
    if(!ok)hint.textContent=tr('Valinta ei ole käytettävissä.','Picking unavailable.');
   };
   const cancel=node('button',settingsFields,tr('Peruuta magneettivalinta','Cancel magnet pick'));cancel.type='button';cancel.onclick=()=>{ctx.cancelRigPivot?.();choices.replaceChildren();pivot.value=String(p.jointRig.pivotIndex);showPivot();hint.textContent='';};
  }
  const a=axis.value,ang=p.jointRig.limits?.[a],lin=p.jointRig.slideLimits?.[a];
  const low=num(tr('Kiertoraja min °','Rotation min °'),ang?.[0]),high=num(tr('Kiertoraja max °','Rotation max °'),ang?.[1]);
  const min=num(tr('Liukuraja min','Slide min'),lin?.[0]),max=num(tr('Liukuraja max','Slide max'),lin?.[1]);
  node('p',settingsFields,tr('Tyhjät rajaparit poistavat kyseisen akselin rajan. Indeksi 0 on osan ensimmäinen XYZ-piste.','Empty range pairs remove the selected axis limit. Index 0 is the first XYZ point.'));
  const readRange=(lo,hi)=>lo.value.trim()===''&&hi.value.trim()===''?null:[val(lo),val(hi)];
  const edit=()=>({partId:part.value,changes:{pivotIndex:val(pivot),limits:{[a]:readRange(low,high)},slideLimits:{[a]:readRange(min,max)}}});
  const result=node('p',settingsFields);result.setAttribute('aria-live','polite');
  const run=(preview)=>{const r=(preview?ctx.previewRig:ctx.editRig)(entry.id,edit());result.textContent=r?.ok?(preview?tr('Esikatselu · ei tallennettu','Preview · not saved'):tr('Nivelasetukset vahvistettu','Joint settings applied')):tr('Nivelasetukset hylätty. Tarkista rajat ja liikkeet.','Joint settings rejected. Check limits and motions.');};
  const apply=node('button',settingsFields,tr('Vahvista nivelasetukset','Apply joint settings'));apply.type='button';apply.onclick=()=>run(false);
  if(ctx.previewRig){const b=node('button',settingsFields,tr('Esikatsele nivelasetukset','Preview joint settings'));b.type='button';b.onclick=()=>run(true);}
  if(ctx.cancelMechanismPreview){const b=node('button',settingsFields,tr('Peruuta nivelasetusten esikatselu','Cancel joint settings preview'));b.type='button';b.onclick=()=>{ctx.cancelMechanismPreview();result.textContent='';};}
 }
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
  apply.disabled=!allowed;remove.disabled=!c;if(previewButton)previewButton.disabled=!allowed;space.value=c?.space||'local';showSettings();status.textContent=allowed?'':tr('Valittu akseli ei tue tätä liikettä.','Selected axis does not support this motion.');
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
 part.onchange=kind.onchange=axis.onchange=()=>{ctx.cancelRigPivot?.();ctx.cancelMechanismPreview?.();show();};
 function submit(edit){const r=ctx.editMechanism(entry.id,edit);if(!r?.ok)status.textContent=tr('Muutosta ei hyväksytty. Tarkista arvot ja nivelrajat.','Edit rejected. Check values and joint limits.');}
 apply.onclick=()=>{if(!apply.disabled&&readTrack)submit({op:'put',track:readTrack()});};
 remove.onclick=()=>{const c=current();if(c)submit({op:'remove',partId:c.partId,kind:c.kind,axis:c.axis});};
 show();
}
