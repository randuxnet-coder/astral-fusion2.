/* Astral entry routes 2026-11-17 */
(()=>{'use strict';const selector='.v152-watermark,.wm-label,#astral-watermark-tarot-launch';
function open(e){if(!e.target?.closest?.(selector))return;if(e.type==='keydown'&&!['Enter',' '].includes(e.key))return;e.preventDefault();e.stopImmediatePropagation();const en=String(document.getElementById('langBtn')?.textContent||'EN').trim()==='FI';const u=new URL('/tarot/',location.origin);u.searchParams.set('portti','nimmari');const b=new Uint8Array(16);crypto.getRandomValues(b);u.searchParams.set('avain',Array.from(b,x=>x.toString(16).padStart(2,'0')).join(''));u.searchParams.set('lang',en?'en':'fi');location.assign(u.href);}
window.addEventListener('click',open,true);window.addEventListener('keydown',open,true);
})();

/* Astral F2P · Reactor chamber -> 3D chalk desk geometry contract.
 * Local, deterministic geometry; no physics, network or DOM writes.
 */
(function (root) {'use strict';
 const SCHEMA='ASTRAL_CHAMBER_MM_TRANSFER_V1', VERSION=1;
 const KEYS=['wall','blanket','shield','vessel'];
 const COLORS={inner:'#1fb3ca',wall:'#d4b26c',blanket:'#2ca98e',shield:'#ba9cea',vessel:'#e88a73'};
 const MAX_RADIUS=250000, MAX_LAYER=5000;
 function numeric(v,label,min,max,nullable=false){
  if(nullable&&(v===null||v===undefined||v===''))return null;
  if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw new RangeError('Invalid '+label);
  return Math.round(v*1000)/1000;
 }
 function validate(spec){
  if(!spec||spec.schema!==SCHEMA||spec.version!==VERSION||spec.units!=='mm')throw new TypeError('Unsupported chamber transfer');
  if(!['sphere','cylinder','roller'].includes(spec.geometry))throw new TypeError('Unsupported geometry');
  const radiusMm=numeric(spec.radiusMm,'radiusMm',1,MAX_RADIUS);
  const lengthMm=spec.geometry==='cylinder'?numeric(spec.lengthMm,'lengthMm',1,500000):null;
  const layersMm={};for(const key of KEYS)layersMm[key]=numeric(spec.layersMm?.[key],'layersMm.'+key,0,MAX_LAYER,true);
  const isDraft=spec.designOnly===true;
  if(!isDraft)throw new TypeError('Must remain design only');
  // Deliberately do not carry arbitrary data, paths or code through the URL.
  return {schema:SCHEMA,version:VERSION,units:'mm',geometry:spec.geometry,
   radiusMm,lengthMm,layersMm,designOnly:true,
   source:'ASTRAL_CP241G135_CHAMBER_SCREEN',basis:'SCREENING_ONLY_NOT_VALIDATED_MANUFACTURING_DIMENSIONS',
   rollerBasis:spec.geometry==='roller'?'SPHERICAL_REFERENCE_NOT_ROLLER_ENGINEERING_BOUNDARY':null};
 }
 function parseInputLayer(doc,id){
  const el=doc.getElementById(id);if(!el||String(el.value??'').trim()==='')return null;
  const n=Number(el.value);if(!Number.isFinite(n)||n<0||n>MAX_LAYER)throw new RangeError('Invalid reactor layer '+id);
  return n;
 }
 function fromReactor(win){
  const api=win.IFE,st=api?.getState?.()||{},geo=api?.getChamberGeometryScreen?.();
  if(!geo||!Number.isFinite(geo.R_chamber_m)||geo.R_chamber_m<=0)throw new Error('Reactor chamber geometry not ready');
  const selected=win.AstralCP241BChambers?.getStatus?.()?.selected;
  const geom=['sphere','cylinder','roller'].includes(selected)?selected:
    ['sphere','cylinder','roller'].includes(st.chamberGeom)?st.chamberGeom:geo.geometry;
  if(!['sphere','cylinder','roller'].includes(geom))throw new Error('Unsupported chamber geometry');
  // Study geometry may differ from the physical solver state. Request the original READ-ONLY
  // calculator's screening metadata for that geometry; never duplicate the radius formula.
  let screen=geo;
  if(geom!==geo.geometry&&geom!=='roller'){
   const derived=api?.calculate?.({...st,chamberGeom:geom})?.geometry_screen;
   if(!derived||derived.geometry!==geom||!Number.isFinite(derived.R_chamber_m))throw new Error('Selected chamber geometry is not available from the original calculator');
   screen=derived;
  }
  // The roller uses the existing spherical SCREEN reference. Never claim engineering dimensions.
  const radiusMm=screen.R_chamber_m*1000;
  const lengthMm=geom==='cylinder'?screen.dimensions_m?.length*1000:null;
  const layersMm={wall:parseInputLayer(win.document,'reactor-thk-wall-v0135'),
   blanket:parseInputLayer(win.document,'reactor-thk-blanket-v0135'),
   shield:parseInputLayer(win.document,'reactor-thk-shield-v0135'),
   vessel:parseInputLayer(win.document,'reactor-thk-vessel-v0135')};
  return validate({schema:SCHEMA,version:VERSION,units:'mm',geometry:geom,radiusMm,lengthMm,layersMm,designOnly:true});
 }
 function boundaries(spec){
  const s=validate(spec),out=[{id:'inner',radiusMm:s.radiusMm,color:COLORS.inner}];
  let running=s.radiusMm,known=true;
  for(const key of KEYS){const d=s.layersMm[key];if(d===null)known=false;
   if(known){running+=d;out.push({id:key,radiusMm:Math.round(running*1000)/1000,color:COLORS[key]});}
   else out.push({id:key,radiusMm:null,color:COLORS[key]});
  }return out;
 }
 function encode(spec){
  const text=JSON.stringify(validate(spec)),bytes=new TextEncoder().encode(text);
  if(bytes.length>2800)throw new RangeError('Transfer too large');
  let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);
  return 'v1.'+btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 }
 function decode(token){
  if(typeof token!=='string'||token.length>4096||!/^v1\.[a-zA-Z0-9_-]+$/.test(token))throw new TypeError('Invalid transfer token');
  const data=token.slice(3).replace(/-/g,'+').replace(/_/g,'/');
  let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(data),x=>x.charCodeAt(0)));}
  catch(e){throw new TypeError('Invalid transfer bytes');}
  if(text.length>2800)throw new RangeError('Transfer too large');
  return validate(JSON.parse(text));
 }
 const hashIn='#astral-mm-in=',hashOut='#astral-mm-return=';
 function readHash(hash,kind='in'){
  const prefix=kind==='in'?hashIn:hashOut;
  if(typeof hash!=='string'||!hash.startsWith(prefix))return null;
  return decode(hash.slice(prefix.length));
 }
 function wireframes(spec){
  const s=validate(spec),bounds=boundaries(s),known=bounds.filter(x=>x.radiusMm!==null);
  const maxRadius=Math.max(...known.map(x=>x.radiusMm));
  const mmPerWorldUnit=Math.max(1000,maxRadius/1.25);const count=48;const objects=[];
  const add=(id,color,pointsMm)=>objects.push({id,color,points:pointsMm.map(p=>p.map(v=>Math.round(v/mmPerWorldUnit*1e6)/1e6))});
  const circle=(r,plane,z=0)=>{const p=[];for(let i=0;i<=count;i++){
   const t=2*Math.PI*i/count,a=r*Math.cos(t),b=r*Math.sin(t);
   p.push(plane==='xy'?[a,b,z]:plane==='xz'?[a,z,b]:[z,a,b]);
  }return p;};
  for(const b of known){const r=b.radiusMm;
   if(s.geometry==='cylinder'){
    const half=s.lengthMm/2;
    add(b.id,b.color,circle(r,'xy',-half));add(b.id,b.color,circle(r,'xy',half));
    for(let i=0;i<4;i++){const a=i*Math.PI/2,x=r*Math.cos(a),y=r*Math.sin(a);add(b.id,b.color,[[x,y,-half],[x,y,half]]);}
   }else{
    add(b.id,b.color,circle(r,'xy'));add(b.id,b.color,circle(r,'xz'));add(b.id,b.color,circle(r,'yz'));
   }
  }
  return {mmPerWorldUnit,objects,totalPoints:objects.reduce((n,o)=>n+o.points.length,0)};
 }
 function applyToProject(project,spec){
  const s=validate(spec),m=wireframes(s),p=JSON.parse(JSON.stringify(project));
  if(p.format!=='astral-liitutaulu'||p.version!==1||!p.scene||!Array.isArray(p.scene.objects)||!p.history)throw new TypeError('Not an Astral project');
  if(!Array.isArray(p.history.undo)||!Array.isArray(p.history.redo))throw new TypeError('Bad project history');
  const previous=JSON.parse(JSON.stringify(p.scene));
  p.scene.objects=p.scene.objects.filter(x=>x.source!=='astral-reactor-mm');
  for(const item of m.objects){const id='obj-'+p.scene.nextObjectId++;
   p.scene.objects.push({id,kind:'polyline',layerId:p.scene.activeLayerId,points:item.points,
    style:{width:item.id==='inner'?3:2,color:item.color},source:'astral-reactor-mm',
    reactorBoundary:{id:item.id,units:'mm',mmPerWorldUnit:m.mmPerWorldUnit,nonPrintableGuide:true}});
  }
  p.scene.reactorMmDesign={...s,mmPerWorldUnit:m.mmPerWorldUnit,guideObjectCount:m.objects.length};
  p.history.undo.push(previous);if(p.history.undo.length>100)p.history.undo.shift();p.history.redo=[];
  return p;
 }
 const api=Object.freeze({schema:SCHEMA,version:VERSION,validate,fromReactor,boundaries,encode,decode,readHash,hashIn,hashOut,wireframes,applyToProject});
 root.AstralChamberMMContract=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
/* Astral F2P — independent rabbit entry from the live reactor's 3D chamber.
 * No solver writes, no changes to the Tarot rabbit, watermark, or original Canvas.
 */
(()=>{'use strict';
 const C=window.AstralChamberMMContract;if(!C)return;
 const DESK='/suunnittelupoyta/';
 const ids={wall:'reactor-thk-wall-v0135',blanket:'reactor-thk-blanket-v0135',shield:'reactor-thk-shield-v0135',vessel:'reactor-thk-vessel-v0135'};
 const en=(document.documentElement.lang||'fi').toLowerCase().startsWith('en');
 const boundaryNames=en?{inner:'Inner boundary',wall:'First wall',blanket:'Blanket',shield:'Shield',vessel:'Outer vessel'}:{inner:'Sisäraja',wall:'Ensiseinä',blanket:'Blanket',shield:'Suojaus',vessel:'Ulkovaippa'};
 const W=en?{rabbit:'3D design table',title:'Rabbit · Chamber to 3D design table',open:'Open 3D design table',cancel:'Close',description:'The current chamber screening boundaries are copied in millimetres. No physics state is changed.',unvalidated:'These are screening dimensions, not validated engineering boundaries.',unknown:'not specified',radius:'Chamber reference radius',length:'Cylinder reference length',design:'Returned design draft',apply:'Apply only layer thicknesses to reactor fields',download:'Download mm design JSON',returnInfo:'Edited radius / length remain a design proposal; reactor physics remains unchanged.',error:'Could not open design table: ',ready:'Design ready',notReady:'Chamber dimensions are not available.'}:
 {rabbit:'3D-liitupöytä',title:'Pupu · Kammiosta 3D-suunnittelupöytään',open:'Avaa 3D-liitupöytä',cancel:'Sulje',description:'Nykyisen kammion seulontarajat kopioidaan millimetreinä suunnitteluun. Fysiikkamallia ei muuteta.',unvalidated:'Mitat ovat seulonta-arvoja, eivät vahvistettuja valmistusmittoja.',unknown:'ei määritelty',radius:'Kammion viitesäde',length:'Sylinterin viitepituus',design:'Palautunut suunnitteluehdotus',apply:'Hyväksy vain kerrospaksuudet kammion kenttiin',download:'Tallenna mm-suunnitelma JSON',returnInfo:'Muokattu säde tai pituus säilyy suunnitteluehdotuksena. Reaktorin fysiikkalaskentaa ei muuteta.',error:'Suunnittelupöydän avaus epäonnistui: ',ready:'Suunnitelma valmis',notReady:'Kammion mitat eivät ole saatavilla.'};
 let button=null,dialog=null,proposal=null,lastError=null,lastDraft=null,openCount=0;
 const E=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;};
 const css=E('style');css.id='astral-mm-rabbit-style';css.textContent=`
 #astral-mm-rabbit{min-height:38px!important;min-width:38px!important;padding:5px 9px!important;border:1px solid #67c7c2!important;border-radius:10px!important;background:#123d4c!important;color:#e9ffff!important;white-space:nowrap;font:600 12px system-ui;touch-action:manipulation;cursor:pointer}
 #astral-mm-dialog[hidden]{display:none!important}#astral-mm-dialog{position:fixed;inset:auto max(8px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));z-index:100095;max-height:68dvh;max-width:460px;margin:auto;overflow:auto;overscroll-behavior:contain;border:1px solid #69b9c4;border-radius:14px;background:#102837f9;color:#f0fcff;padding:13px;box-shadow:0 4px 30px #000b;font:13px/1.5 system-ui}
 #astral-mm-dialog::backdrop{background:#0008}#astral-mm-dialog h3{margin:0 0 7px;font-size:15px;font-weight:700;color:#aee8ef}#astral-mm-dialog p{margin:6px 0;color:#c5d9e3}#astral-mm-dialog .mm-actions{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:10px}#astral-mm-dialog button{min-height:40px;padding:7px;background:#18566a;color:white;border:1px solid #5faeba;border-radius:8px;cursor:pointer;font:600 12px system-ui}#astral-mm-dialog button.mm-secondary{background:#273848;border-color:#72879b}#astral-mm-dialog strong{color:#fff}#astral-mm-dialog .mm-small{font-size:11px;color:#d7bb79}
 @media(max-width:350px){#astral-mm-rabbit .mm-label{display:none}#astral-mm-dialog{max-height:73dvh;padding:9px}}
 `;document.head.append(css);
 const ensureStyle=()=>{if(!document.getElementById('astral-mm-rabbit-style'))document.head.append(css);};
 function clearDialog(){if(dialog){if(dialog.open)dialog.close();dialog.hidden=true;}}
 function showDialog(){dialog.hidden=false;if(typeof dialog.showModal==='function'&&!dialog.open)dialog.showModal();}
 function render(spec,returning=false){ensureStyle();const s=C.validate(spec),b=C.boundaries(s),name=returning?W.design:W.title;
  dialog.replaceChildren();dialog.append(E('h3',null,name));
  const d=E('p',null,returning?W.returnInfo:W.description);dialog.append(d);
  dialog.append(E('p','mm-small',W.unvalidated));
  const row=E('p');row.innerHTML='<strong>'+W.radius+':</strong> '+s.radiusMm.toLocaleString(en?'en-US':'fi-FI')+' mm';dialog.append(row);
  if(s.lengthMm!==null){const l=E('p');l.innerHTML='<strong>'+W.length+':</strong> '+s.lengthMm.toLocaleString(en?'en-US':'fi-FI')+' mm';dialog.append(l);}
  for(const it of b){const n=E('p');n.textContent=boundaryNames[it.id]+': '+(it.radiusMm===null?W.unknown:it.radiusMm.toLocaleString(en?'en-US':'fi-FI')+' mm');dialog.append(n);}
  const foot=E('div','mm-actions');dialog.append(foot);
  const add=(label,fn,secondary=false)=>{const b=E('button',secondary?'mm-secondary':'',label);b.type='button';b.onclick=fn;foot.append(b);return b;};
  if(returning){add(W.download,()=>download(s));add(W.apply,()=>applyLayers(s));}
  else add(W.open,()=>launch(s));
  add(W.cancel,clearDialog,true);showDialog();
 }
 function launch(spec){
  const url=new URL(DESK,location.href);
  url.searchParams.set('reactor',location.pathname.endsWith('_LAHDE_PUPU_MM_2026-11-16.html')?'source':'phone');
  url.hash=C.hashIn+C.encode(spec);
  openCount++;location.assign(url.href);
 }
 function download(spec){const b=new Blob([JSON.stringify(C.validate(spec),null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(b),a=E('a');a.href=url;a.download='ASTRAL_kammion_suunnittelurajat_mm.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
 function applyLayers(spec){
  try{const s=C.validate(spec),now=C.fromReactor(window);
   if(now.geometry!==s.geometry)throw new Error('Kammion tyyppi muuttunut / chamber type changed');
   if(!window.confirm(en?'Apply only layer thicknesses to the existing reactor controls? No chamber radius or physics solver changes.':'Hyväksytäänkö vain kerrospaksuudet kammion olemassa oleviin kenttiin? Säde ja fysiikkalaskenta eivät muutu.'))return;
   // A complete preflight prevents a partial write when a control is unavailable.
   for(const key of Object.keys(ids)){const el=document.getElementById(ids[key]);if(!el)throw new Error('Missing field '+ids[key]);}
   for(const key of Object.keys(ids)){const el=document.getElementById(ids[key]),value=s.layersMm[key];el.value=value===null?'':String(value);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}
   dialog.append(E('p','mm-small',W.ready));lastDraft=s;
  }catch(e){lastError=String(e.message||e);dialog.append(E('p','mm-small',W.error+lastError));}
 }
 function open(){try{proposal=C.fromReactor(window);render(proposal,false);return true;}catch(e){lastError=String(e.message||e);if(dialog){dialog.replaceChildren(E('p',null,W.notReady+' '+lastError));showDialog();}return false;}}
 function mount(){if(button)return true;const parent=document.getElementById('reactor-3d-panel-v0130');if(!parent)return false;
  ensureStyle();const heading=parent.querySelector(':scope > div:first-child')||parent;
  button=E('button');button.id='astral-mm-rabbit';button.type='button';button.innerHTML='<span aria-hidden="true">🐇</span> <span class="mm-label"></span>';
  button.querySelector('.mm-label').textContent=W.rabbit;button.title=W.title;button.setAttribute('aria-label',W.title);button.onclick=open;heading.append(button);
  dialog=E('dialog');dialog.id='astral-mm-dialog';dialog.hidden=true;dialog.addEventListener('close',()=>{dialog.hidden=true;});dialog.setAttribute('role','dialog');dialog.setAttribute('aria-label',W.title);document.body.append(dialog);
  // Returned specifications are never silently applied to the physics core.
  try{const s=C.readHash(location.hash,'return');if(s){lastDraft=s;render(s,true);}}catch(e){lastError=String(e.message||e);}
  return true;
 }
 function waitForPanel(){if(mount())return;let tries=0;const timer=setInterval(()=>{tries++;if(mount()||tries>=90)clearInterval(timer);},250);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',waitForPanel,{once:true});else waitForPanel();
 window.AstralReactorMmRabbit=Object.freeze({version:'F2P-mm-portal-v1',open,getReactorSpec:()=>C.fromReactor(window),getDraft:()=>lastDraft,getStatus:()=>({mounted:!!button,openCount,lastError,dialogOpen:!!dialog&&!dialog.hidden,solverWrites:0,tarotWrites:0,modelUnits:'mm',draftOnly:true})});
})();



/* Astral F2V — bounded, read-only 3D visual transfer.
   The preview never becomes solver geometry. All coordinates in the transfer are millimetres. */
(function(root){'use strict';
 const SCHEMA='ASTRAL_VISUAL_SCENE_V1', MAX_BYTES=1600000, MAX_OBJECTS=160, MAX_POINTS=12000, MAX_SEGMENTS=16000, MAX_EXTENT=750000;
 const cleanColor=v=>typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v)?v:'#8cbed3';
 const f=(n)=>Math.round(n*1000)/1000;
 function vec(v){if(!Array.isArray(v)||v.length!==3||v.some(q=>typeof q!=='number'||!Number.isFinite(q)))throw new TypeError('Invalid 3D coordinate');return v.map(x=>{if(Math.abs(x)>MAX_EXTENT)throw new RangeError('Coordinate exceeds permitted mm range');return f(x);});}
 function validate(s){
  if(!s||s.schema!==SCHEMA||s.version!==1||s.units!=='mm'||s.designOnly!==true||!Array.isArray(s.objects))throw new TypeError('Not an Astral F2V preview');
  if(s.objects.length>MAX_OBJECTS)throw new RangeError('Too many objects');
  const objects=[];let pts=0,segs=0;
  for(const o of s.objects){if(!o||typeof o.id!=='string'||o.id.length>100||!Array.isArray(o.points)||!Array.isArray(o.edges))throw new TypeError('Invalid preview object');
   pts+=o.points.length;segs+=o.edges.length;if(pts>MAX_POINTS||segs>MAX_SEGMENTS)throw new RangeError('Visualisation complexity exceeded');
   const p=o.points.map(vec),e=o.edges.map(edge=>{if(!Array.isArray(edge)||edge.length!==2||edge.some(i=>!Number.isInteger(i)||i<0||i>=p.length)||edge[0]===edge[1])throw new TypeError('Invalid segment');return edge.slice();});
   objects.push({id:o.id,name:String(o.name||o.id).slice(0,90),color:cleanColor(o.color),points:p,edges:e,guide:o.guide===true});
  }
  const mmSpec=s.mmSpec==null?null:root.AstralChamberMMContract?.validate(s.mmSpec);
  if(s.mmSpec!=null&&!mmSpec)throw new TypeError('No millimetre validator');
  return {schema:SCHEMA,version:1,units:'mm',designOnly:true,origin:'ASTRAL_F2V_DEVELOPMENT_PREVIEW',mmSpec,objects};
 }
 function edgesFromObject(obj){if(Array.isArray(obj.edges)&&obj.edges.length)return obj.edges;
  if(Array.isArray(obj.mesh?.triangles)){const out=[],ids=new Set();for(const t of obj.mesh.triangles){if(!Array.isArray(t)||t.length!==3)continue;for(let k=0;k<3;k++){const a=t[k],b=t[(k+1)%3],key=[a,b].sort((x,y)=>x-y).join(':');if(!ids.has(key)){ids.add(key);out.push([a,b]);}}}return out;}
  return Array.from({length:Math.max(0,(obj.points?.length||0)-1)},(_,i)=>[i,i+1]);
 }
 function fromProject(raw){
  // Accept both the full local Astral-JSON envelope and the internal B5 export object.
  const p=raw?.project?.scene?raw.project:raw;
  if(p?.format!=='astral-liitutaulu'||!p.scene||!Array.isArray(p.scene.objects))throw new TypeError('Not an Astral drawing project');
  const spec=p.scene.reactorMmDesign;
  if(!spec)throw new Error('Chamber mm design must be created first');
  const C=root.AstralChamberMMContract;
  const mmSpec=C.validate(spec);
  const objects=[];
  for(const obj of p.scene.objects){
   if(!Array.isArray(obj.points)||obj.points.length<2)continue;
   const perUnit=obj.reactorBoundary?.mmPerWorldUnit||obj.mesh?.mmPerWorldUnit||100;
   if(typeof perUnit!=='number'||!Number.isFinite(perUnit)||perUnit<=0||perUnit>500000)throw new RangeError('No valid mm scale for '+obj.id);
   const points=obj.points.map(x=>vec(x.map(z=>z*perUnit)));
   const edges=edgesFromObject(obj);
   if(obj.kind==='polyline'&&!Array.isArray(obj.edges)&&!obj.mesh){ /* preserve open lines */ }
   objects.push({id:obj.id,name:obj.mesh?.name||obj.reactorBoundary?.id||obj.id,color:obj.style?.color,points,edges,guide:obj.reactorBoundary?.nonPrintableGuide===true});
  }
  return validate({schema:SCHEMA,version:1,units:'mm',designOnly:true,mmSpec,objects});
 }
 function fromReactorSpec(mmSpec){const C=root.AstralChamberMMContract;
  const s=C.validate(mmSpec),g=C.wireframes(s);
  const objects=g.objects.map((o,i)=>({id:'guide-'+(i+1),name:o.id,color:o.color,guide:true,points:o.points.map(p=>p.map(v=>v*g.mmPerWorldUnit)),edges:Array.from({length:o.points.length-1},(_,k)=>[k,k+1])}));
  return validate({schema:SCHEMA,version:1,units:'mm',designOnly:true,mmSpec:s,objects});
 }
 function readText(text){if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_BYTES)throw new RangeError('File too large');
  const data=JSON.parse(text);
  if(data?.schema===SCHEMA)return validate(data);
  return fromProject(data);
 }
 function serialize(d){const v=validate(d),text=JSON.stringify(v,null,2)+'\n';if(new TextEncoder().encode(text).length>MAX_BYTES)throw new RangeError('File too large');return text;}
 root.AstralVisualScene=Object.freeze({schema:SCHEMA,validate,fromProject,fromReactorSpec,readText,serialize,limits:{bytes:MAX_BYTES,objects:MAX_OBJECTS,points:MAX_POINTS,edges:MAX_SEGMENTS}});
 if(typeof module==='object'&&module.exports)module.exports=root.AstralVisualScene;
})(typeof window!=='undefined'?window:globalThis);

/* Astral F2V — independent wireframe viewer reachable from the original chamber rabbit.
   Intentional: not overlaid on the reactor's proprietary chamber camera. */
(()=>{'use strict';const V=window.AstralVisualScene,C=window.AstralChamberMMContract;
 if(!V||!C||window.AstralF2VReactor)return;
 const en=(document.documentElement.lang||'fi').startsWith('en');
 const W=en?{preview:'Preview 3D design',open:'Open 3D JSON',back:'Close',title:'Reactor · 3D design preview',hint:'View-only design geometry in mm. Orbit with one finger; two fingers zoom. Reactor rendering and physics stay unchanged.',empty:'Open via the rabbit or import a 3D preview JSON.',error:'Invalid preview: ',guide:'Guides',parts:'Parts',scale:'Reference radius',warning:'This preview uses its own camera. It does not yet follow the reactor camera.',focus:'Focus on parts',all:'Show whole chamber'}:
 {preview:'Näytä 3D-luonnos',open:'Avaa 3D-JSON',back:'Sulje',title:'Reaktori · 3D-suunnittelun esikatselu',hint:'Katseltava suunnittelugeometria millimetreinä. Yhdellä sormella kierrät; kahdella zoomaat. Reaktorin fysiikka ja oma renderöinti pysyvät ennallaan.',empty:'Avaa pupusta tai tuo 3D-esikatselun JSON.',error:'Virheellinen 3D-luonnos: ',guide:'Apurajat',parts:'Osat',scale:'Viitesäde',warning:'Esikatselulla on oma kamera. Se ei vielä seuraa reaktorin kameran asentoa.',focus:'Kohdista osiin',all:'Näytä koko kammio'};
 const css=document.createElement('style');css.id='astral-f2v-style';css.textContent=`
 #astral-f2v-dialog{border:1px solid #5ea9c5;border-radius:14px;background:#102838;color:#eefbff;padding:10px;box-sizing:border-box;width:min(95vw,530px);max-width:530px;max-height:86dvh;overflow:auto;box-shadow:0 9px 35px #000a;font:12px/1.5 system-ui}
 #astral-f2v-dialog::backdrop{background:#0009}#astral-f2v-dialog[hidden]{display:none!important}
 #astral-f2v-dialog .f2v-head{display:flex;justify-content:space-between;align-items:center;gap:6px}
 #astral-f2v-dialog h3{margin:0;color:#d2f3fb;font-size:14px}
 #astral-f2v-dialog button{background:#165a73;color:white;border:1px solid #78bad0;min-height:39px;padding:6px 8px;border-radius:8px;font:600 12px system-ui;cursor:pointer}
 #astral-f2v-dialog .f2v-canvas{display:block;width:100%;height:auto;aspect-ratio:1.45;background:#071720;border:1px solid #426d87;border-radius:10px;touch-action:none;box-sizing:border-box}
 #astral-f2v-dialog .f2v-actions{display:flex;gap:7px;align-items:center;margin:7px 0;flex-wrap:wrap}
 #astral-f2v-dialog p{margin:6px 0;color:#c5dbe5;font-size:11px}
 #astral-f2v-dialog .f2v-note{color:#f3d296}
 #astral-f2v-dialog output{white-space:pre-line;display:block;color:#b9e7c8;font-size:11px}
 `;document.head.append(css);
 const d=document.createElement('dialog');d.id='astral-f2v-dialog';d.hidden=true;
 const head=document.createElement('div');head.className='f2v-head';const h=document.createElement('h3');h.textContent=W.title;head.append(h);const close=document.createElement('button');close.textContent=W.back;close.onclick=()=>d.close();head.append(close);d.append(head);
 const hint=document.createElement('p');hint.textContent=W.hint;d.append(hint);
 const canvas=document.createElement('canvas');canvas.className='f2v-canvas';canvas.width=650;canvas.height=450;d.append(canvas);
 const buttons=document.createElement('div');buttons.className='f2v-actions';d.append(buttons);
 const inp=document.createElement('input');inp.type='file';inp.accept='.json,application/json';inp.hidden=true;d.append(inp);
 const load=document.createElement('button');load.textContent=W.open;load.onclick=()=>inp.click();buttons.append(load);
 const focusBtn=document.createElement('button');focusBtn.type='button';focusBtn.hidden=true;focusBtn.textContent=W.focus;buttons.append(focusBtn);
 const note=document.createElement('p');note.className='f2v-note';note.textContent=W.warning;d.append(note);
 const status=document.createElement('output');status.id='astral-f2v-status';d.append(status);
 d.addEventListener('close',()=>{d.hidden=true;});document.body.append(d);
 let scene=null,yaw=.62,pitch=.34,zoom=1,partsOnly=false,drag=null,points=new Map(),lastError=null,loads=0,previewCount=0;
 const toggleParts=()=>{partsOnly=!partsOnly;focusBtn.textContent=partsOnly?W.all:W.focus;zoom=1;draw();};
 function transform(v,center,scale){let x=(v[0]-center[0])*scale,y=(v[1]-center[1])*scale,z=(v[2]-center[2])*scale;
  const a=x*Math.cos(yaw)-y*Math.sin(yaw),b=x*Math.sin(yaw)+y*Math.cos(yaw);x=a;y=b;
  const c=y*Math.cos(pitch)-z*Math.sin(pitch),e=y*Math.sin(pitch)+z*Math.cos(pitch);
  return [canvas.width/2+x,canvas.height/2-c,e];}
 function draw(){const ctx=canvas.getContext('2d');if(!ctx)return;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#071720';ctx.fillRect(0,0,canvas.width,canvas.height);
  if(!scene){status.textContent=W.empty;return;}
  const visible=partsOnly?scene.objects.filter(o=>!o.guide):scene.objects;
  const pts=visible.flatMap(o=>o.points);if(!pts.length)return;
  let mi=[Infinity,Infinity,Infinity],ma=[-Infinity,-Infinity,-Infinity];for(const p of pts)for(let i=0;i<3;i++){mi[i]=Math.min(mi[i],p[i]);ma[i]=Math.max(ma[i],p[i]);}
  const center=mi.map((v,i)=>(v+ma[i])/2),span=Math.max(...ma.map((v,i)=>v-mi[i]),1);
  const scale=Math.min(canvas.width,canvas.height)*.72/span*zoom;
  const items=[];
  for(const obj of visible){const vertices=obj.points.map(p=>transform(p,center,scale));for(const [i,j] of obj.edges)items.push({a:vertices[i],b:vertices[j],z:(vertices[i][2]+vertices[j][2])/2,color:obj.color,guide:obj.guide});}
  items.sort((a,b)=>a.z-b.z);
  ctx.lineCap='round';for(const e of items){ctx.beginPath();ctx.lineWidth=e.guide?1.6:2.8;ctx.globalAlpha=e.guide?0.75:1;ctx.strokeStyle=e.color;ctx.moveTo(e.a[0],e.a[1]);ctx.lineTo(e.b[0],e.b[1]);ctx.stroke();}ctx.globalAlpha=1;
  const nonGuides=scene.objects.filter(o=>!o.guide).length;
  status.textContent=`${W.scale}: ${Math.round(scene.mmSpec?.radiusMm||0)} mm · ${W.guide}: ${scene.objects.length-nonGuides} · ${W.parts}: ${nonGuides} · ${scene.objects.length} 3D-obj.`;
 }
 function setScene(raw){scene=V.validate(raw);loads++;yaw=.62;pitch=.34;zoom=1;partsOnly=false;focusBtn.hidden=!scene.objects.some(o=>!o.guide);focusBtn.textContent=W.focus;draw();return scene;}
 function open(raw){try{
  if(raw)setScene(raw);else if(!scene){const spec=window.AstralReactorMmRabbit?.getDraft?.()||C.readHash(location.hash,'return')||window.AstralReactorMmRabbit?.getReactorSpec?.();if(spec)setScene(V.fromReactorSpec(spec));}
  const rabbit=document.getElementById('astral-mm-dialog');if(rabbit?.open)rabbit.close();
  // The original packed CP241G135 app re-renders body at boot. Restore this dialog.
  if(!d.isConnected)document.body.append(d);
  // Restore the file handler after the packed reactor has rebuilt its document.
  inp.onchange=onFileChange;focusBtn.onclick=toggleParts;close.onclick=()=>d.close();load.onclick=()=>inp.click();installGestures();
  if(!css.isConnected)document.head.append(css);
  d.hidden=false;d.showModal();draw();previewCount++;return true;
 }catch(e){lastError=String(e.message||e);status.textContent=W.error+lastError;return false;}}
 async function importText(text){try{const sceneData=V.readText(text);setScene(sceneData);lastError=null;return true;}catch(e){lastError=String(e.message||e);status.textContent=W.error+lastError;return false;}}
 async function onFileChange(){const file=inp.files?.[0];if(!file)return;inp.value='';
  try{if(file.size>V.limits.bytes)throw new RangeError('Too large');await importText(await file.text());}catch(e){lastError=String(e.message||e);status.textContent=W.error+lastError;}}
 // input handler is (re)bound when dialog opens after the packed core may rebuild its DOM.
 function attach(){const dialog=document.getElementById('astral-mm-dialog');if(!dialog)return false;
  const actions=dialog.querySelector('.mm-actions');if(!actions)return false;
  if(actions.querySelector('#astral-f2v-preview'))return true;
  const btn=document.createElement('button');btn.id='astral-f2v-preview';btn.type='button';btn.textContent=W.preview;btn.onclick=()=>open();actions.prepend(btn);return true;}
 const obs=new MutationObserver(()=>attach());let tr=0;const interval=setInterval(()=>{tr++;if(attach()||tr>140)clearInterval(interval);},150);
 const connect=()=>{const rabbit=document.getElementById('astral-mm-dialog');if(rabbit){obs.observe(rabbit,{subtree:true,childList:true});attach();return true;}return false;};
 let tries=0;const poll=setInterval(()=>{if(connect()||++tries>100)clearInterval(poll);},120);
 // Bind handlers AFTER the packed reactor may have rebuilt its HTML DOM.
 function installGestures(){
  canvas.onpointerdown=e=>{canvas.setPointerCapture?.(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);drag=null;};
  canvas.onpointermove=e=>{if(!points.has(e.pointerId))return;const prev=points.get(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);if(points.size===1){yaw+=(e.clientX-prev[0])*.008;pitch=Math.max(-1.43,Math.min(1.43,pitch+(e.clientY-prev[1])*.008));}else if(points.size===2){const all=[...points.values()],dist=Math.hypot(all[0][0]-all[1][0],all[0][1]-all[1][1]);if(drag)zoom=Math.max(.25,Math.min(8,zoom*dist/Math.max(1,drag)));drag=dist;}draw();};
  canvas.onpointerup=e=>{points.delete(e.pointerId);drag=null;};
  canvas.onpointercancel=e=>{points.delete(e.pointerId);drag=null;};
 }
 window.AstralF2VReactor=Object.freeze({open,setScene,importText,getScene:()=>scene?JSON.parse(JSON.stringify(scene)):null,getStatus:()=>({mounted:true,loaded:!!scene,loads,previewCount,objects:scene?.objects.length||0,lastError,solverWrites:0,rendererWrites:0,units:'mm',partsOnly,yaw,pitch,zoom})});
})();


/* ASTRAL F2W native bridge: pure, bounded mm -> existing IFE 3D-world mapping. */
(function(root){'use strict';
 const MAX_RENDER_EDGES=2400, MAX_POSITION=3.25;
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 function prepare(source,displayGeometry='sphere'){
  const V=root.AstralVisualScene;
  if(!V?.validate)throw new Error('Visual scene validator unavailable');
  const scene=V.validate(source),spec=scene.mmSpec;
  if(!spec||!finite(spec.radiusMm)||spec.radiusMm<=0)throw new Error('No valid mm reference radius');
  const shape=spec.geometry==='roller'?'sphere':spec.geometry;
  if(shape!==displayGeometry)throw new Error('Chamber type does not match active 3D scene');
  const reference=shape==='cylinder'?.47:.48;
  const mmToWorld=reference/spec.radiusMm;
  let segmentCount=0,skippedGuides=0;
  const groups=new Map();
  for(const o of scene.objects){
   if(o.guide){skippedGuides++;continue;}
   const color=o.color;
   for(const [i,j] of o.edges){
    const a=o.points[i].map(n=>n*mmToWorld),b=o.points[j].map(n=>n*mmToWorld);
    if([...a,...b].some(v=>!finite(v)||Math.abs(v)>MAX_POSITION))throw new RangeError('Part outside F2W visual envelope');
    if(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<1e-8)continue;
    if(++segmentCount>MAX_RENDER_EDGES)throw new RangeError('Too many segments for a mobile native overlay');
    if(!groups.has(color))groups.set(color,[]);
    groups.get(color).push([a,b]);
   }
  }
  return {schema:'ASTRAL_F2W_NATIVE_GEOMETRY_V1',unit:'normalized-reactor-world',sourceUnits:'mm',mmToWorld,
   radiusMm:spec.radiusMm,geometry:shape,segments:segmentCount,skippedGuides,
   batches:[...groups].map(([color,lines])=>({color,lines})),designOnly:true};
 }
 root.AstralF2WGeometry=Object.freeze({prepare,limits:{edges:MAX_RENDER_EDGES,extent:MAX_POSITION}});
 if(typeof module==='object'&&module.exports)module.exports=root.AstralF2WGeometry;
})(typeof window!=='undefined'?window:globalThis);

/* F2W: one context-specific control in the EXISTING pupu preview. No extra menu. */
(()=>{'use strict';const en=(document.documentElement.lang||'fi').startsWith('en');
 const W=en?{show:'Show in reactor 3D',hide:'Hide 3D layer',no:'WebGL not available. Independent 3D preview remains usable.',err:'Cannot show in chamber: ',on:'Design layer in reactor 3D',off:'Design layer hidden'}:
 {show:'Näytä reaktorin 3D:ssä',hide:'Piilota 3D-kerros',no:'WebGL ei ole käytössä. Erillinen 3D-esikatselu toimii edelleen.',err:'Kammion 3D-kerrosta ei voi näyttää: ',on:'Suunnittelukerros reaktorin 3D:ssä',off:'Suunnittelukerros piilotettu'};
 let count=0,lastError=null,lastMessage='';
 function getNative(){return window.AstralF2WNative;}
 function show(){try{
  const bridge=getNative(),viewer=window.AstralF2VReactor;
  const scene=viewer?.getScene?.();if(!bridge||!scene)throw new Error('No valid design scene opened');
  if(!bridge.getStatus().webglAvailable){lastMessage=W.no;lastError='WEBGL_UNAVAILABLE';report();return false;}
  if(!bridge.importScene(scene))throw new Error(bridge.getStatus().error||'native import failed');
  count++;lastError=null;lastMessage=W.on;report();return true;
 }catch(e){lastError=String(e.message||e);lastMessage=W.err+lastError;report();return false;}}
 function report(){const el=document.getElementById('astral-f2w-readout');if(el)el.textContent=lastMessage;}
 function mount(){const parent=document.querySelector('#astral-f2v-dialog .f2v-actions');if(!parent||parent.querySelector('#astral-f2w-native'))return !!parent;
  const b=document.createElement('button');b.id='astral-f2w-native';b.type='button';b.textContent=W.show;
  b.onclick=()=>{const n=getNative();if(n?.getStatus().visible){n.show(false);lastMessage=W.off;lastError=null;report();b.textContent=W.show;}else if(show()){b.textContent=W.hide;}};
  const status=document.createElement('output');status.id='astral-f2w-readout';status.style.cssText='display:block;flex-basis:100%;font:11px system-ui;color:#a9d6ea';
  parent.append(b,status);return true;
 }
 const observer=new MutationObserver(mount);observer.observe(document.documentElement,{childList:true,subtree:true});
 let n=0,t=setInterval(()=>{if(mount()||++n>180)clearInterval(t)},120);
 window.AstralF2WUI=Object.freeze({getStatus:()=>({mounted:!!document.getElementById('astral-f2w-native'),loads:count,error:lastError,message:lastMessage,physicsWrites:0}),show,mount});
})();


/* Astral F2X-01: sama HTTPS-alkuperä, ei palvelintallennusta */
(()=>{'use strict';
 const ROLE=window.AstralF2VReactor?'reactor':window.AstralF2VDesk?'desk':null;
 const KIND='ASTRAL_F2X_DESIGN_TRANSFER_V1',origin=location.origin;
 const safeOrigin=/^https?:$/.test(location.protocol)&&origin!=='null';
 const en=(document.documentElement.lang||'fi').startsWith('en');
 let attempts=0,accepted=0,rejected=0,errors=0,lastMessage='',pending=null;
 const label=en?'Send drawing to reactor 3D':'Siirrä piirros reaktorin 3D:hen';
 const message={nohttp:en?'Direct transfer requires the same HTTPS site. Use 3D JSON export offline.':'Suora siirto vaatii saman HTTPS-sivuston. Käytä offline-tilassa 3D-JSON-vientiä.',
  failed:en?'Transfer failed: ':'Siirto epäonnistui: ',sent:en?'Drawing sent. Open the reactor tab.':'Piirros siirretty. Avaa reaktorin välilehti.',
  received:en?'Design preview received.':'3D-luonnos vastaanotettu.'};
 function report(txt){lastMessage=txt;const o=document.getElementById('astral-f2x-status')||document.getElementById('astral-f2v-status');if(o)o.textContent=txt;}
 function serialize(){const b=window.AstralB2Bridge,v=window.AstralVisualScene;
  if(!b?.exportProject||!v?.fromProject)throw Error('Piirustus tai mittatiedot eivät ole valmiina');
  return v.serialize(v.fromProject(b.exportProject()));}
 function send(){attempts++;try{
  if(!safeOrigin){report(message.nohttp);return false;}
  const sceneText=serialize(),dest=new URL('/',location.origin);
  if(dest.origin!==origin)throw Error('Cross-origin target refused');
  const win=window.open(dest.href,'_blank');if(!win)throw Error('Browser blocked new tab');
  pending={win,sceneText,ready:false};report(en?'Opening reactor…':'Reaktorinäkymä avautuu…');return true;
 }catch(e){errors++;report(message.failed+String(e.message||e));return false;}}
 function onMessage(ev){
  if(!safeOrigin||ev.origin!==origin||!ev.data||ev.data.kind!==KIND||ev.data.version!==1)return;
  if(ROLE==='desk'){
   if(!pending||ev.source!==pending.win||ev.data.phase!=='READY'||pending.ready){rejected++;return;}
   pending.ready=true;pending.win.postMessage({kind:KIND,version:1,phase:'SCENE',sceneText:pending.sceneText},origin);
   pending=null;accepted++;report(message.sent);return;
  }
  if(ROLE==='reactor'){
   if(!window.opener||ev.source!==window.opener||ev.data.phase!=='SCENE'){rejected++;return;}
   try{
    if(typeof ev.data.sceneText!=='string'||new TextEncoder().encode(ev.data.sceneText).length>1600000)throw Error('Too large');
    const visual=window.AstralVisualScene,viewer=window.AstralF2VReactor;
    const parsed=visual.readText(ev.data.sceneText);viewer.setScene(parsed);viewer.open();
    accepted++;report(message.received);
   }catch(e){errors++;report(message.failed+String(e.message||e));}
  }
 }
 window.addEventListener('message',onMessage);
 if(ROLE==='reactor'){
  function announce(){if(window.opener&&safeOrigin)window.opener.postMessage({kind:KIND,version:1,phase:'READY'},origin);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',announce,{once:true});else setTimeout(announce,0);
 }
 if(ROLE==='desk'){
  function mount(){const panel=document.querySelector('#astral-mm-desk-panel .mm-actions');if(!panel)return false;
   if(panel.querySelector('#astral-f2x-send'))return true;
   const b=document.createElement('button');b.type='button';b.id='astral-f2x-send';b.textContent=label;b.addEventListener('click',send);panel.append(b);
   const o=document.createElement('output');o.id='astral-f2x-status';o.setAttribute('aria-live','polite');panel.parentNode.append(o);return true;}
  const obs=new MutationObserver(mount);obs.observe(document.documentElement,{subtree:true,childList:true});mount();
 }
 window.AstralF2XTransfer=Object.freeze({role:ROLE,send,getStatus:()=>({role:ROLE,safeOrigin,attempts,accepted,rejected,errors,lastMessage,physicsWrites:0,serverWrites:0})});
})();

