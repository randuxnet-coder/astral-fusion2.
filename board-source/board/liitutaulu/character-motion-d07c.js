/* Astral D07c: deterministic, scene-level articulation for any rigged XYZ character.
   All poses are evaluated on per-frame parts, never on persisted strokes. */
(()=>{'use strict';
if(window.AstralCharacterMotionD07c)return;
const ROLES=['none','torso','belly','head','face','left-arm','right-arm','left-foot','right-foot',
 'left-ear','right-ear','left-ear-inner','right-ear-inner','tail','left-thigh','right-thigh',
 'left-shin','right-shin'];
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const vec=(p)=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const copy=x=>JSON.parse(JSON.stringify(x));
const EPS=1e-10;
const ROLE_LABELS={none:['Ei liikettä','No motion'],torso:['Vartalo','Torso'],belly:['Vatsa','Belly'],head:['Pää','Head'],face:['Kasvot','Face'],
 'left-arm':['Vasen etujalka','Left arm'], 'right-arm':['Oikea etujalka','Right arm'],
 'left-foot':['Vasen takatassu','Left foot'],'right-foot':['Oikea takatassu','Right foot'],
 'left-ear':['Vasen korva','Left ear'],'right-ear':['Oikea korva','Right ear'],
 'left-ear-inner':['Vasemman korvan sisus','Left inner ear'],'right-ear-inner':['Oikean korvan sisus','Right inner ear'],
 tail:['Häntä','Tail'],'left-thigh':['Vasen reisi','Left thigh'],'right-thigh':['Oikea reisi','Right thigh'],
 'left-shin':['Vasen sääri','Left shin'],'right-shin':['Oikea sääri','Right shin']};
const validRole=r=>ROLES.includes(r);
function sanitizeConfig(raw){
 const r=raw&&typeof raw==='object'?raw:{};
 return {enabled:r.enabled!==false,period:Number.isFinite(r.period)?clamp(r.period,.7,2.5):1.22,
   strength:Number.isFinite(r.strength)?clamp(r.strength,0,1.8):1};
}
function sanitizeBindings(raw){
 const out={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
 for(const [k,v] of Object.entries(raw).slice(0,100))
  if(k&&k.length<211&&validRole(v))out[k]=v;
 return out;
}
function hop(seconds,period=1.22){
 if(!Number.isFinite(seconds))return null;
 const p=((seconds/Math.max(.7,Math.min(2.5,period)))%1+1)%1;
 const preload=Math.max(0,1-smooth(.05,.19,p)+smooth(.81,.95,p));
 const push=smooth(.09,.17,p)*(1-smooth(.22,.34,p));
 const airborne=smooth(.19,.34,p)*(1-smooth(.65,.84,p));
 const land=smooth(.70,.83,p)*(1-smooth(.91,.99,p));
 const u=clamp((p-.17)/.68,0,1);
 const height=.135*Math.pow(Math.max(0,Math.sin(Math.PI*u)),1.12);
 return {phase:p,height,preload:clamp(preload,0,1),push,airborne,land,
  state:p<.17?'crouch':p<.30?'takeoff':p<.70?'flight':p<.87?'landing':'absorb'};
}
function gait(seconds,clip,config){
 const c=sanitizeConfig(config);
 if(['hop','jump','orbit'].includes(clip))return hop(seconds,c.period);
 if(['run','walk'].includes(clip)){
  const p=((seconds/(c.period*(clip==='run'?.62:.85)))%1+1)%1;
  const step=Math.sin(p*2*Math.PI);
  return {phase:p,height:0,preload:0,push:Math.max(0,step),airborne:Math.abs(step),land:Math.max(0,-step),state:'stride'};
 }
 return {phase:((seconds/c.period)%1+1)%1,height:0,preload:0,push:0,
  airborne:0,land:0,state:'idle'};
}
// Do not infer whole-model semantics from an index for arbitrary imports.
// First-party rabbit has distinctive localized part names; imports can explicitly bind roles.
function infer(name){
 const n=String(name||'').trim().toLowerCase();
 if(/^(?:vasen korva|left ear)/.test(n))return 'left-ear';
 if(/^(?:oikea korva|right ear)/.test(n))return 'right-ear';
 if(/^(?:vasemman korvan sisus|inner left ear)/.test(n))return 'left-ear-inner';
 if(/^(?:oikean korvan sisus|inner right ear)/.test(n))return 'right-ear-inner';
 if(/^(?:vasen käsi|left arm|left foreleg|vasen etujalka)/.test(n))return 'left-arm';
 if(/^(?:oikea käsi|right arm|right foreleg|oikea etujalka)/.test(n))return 'right-arm';
 if(/^(?:vasen tassu|left foot|left paw)/.test(n))return 'left-foot';
 if(/^(?:oikea tassu|right foot|right paw)/.test(n))return 'right-foot';
 if(/^(?:vasen reisi|left thigh)/.test(n))return 'left-thigh';
 if(/^(?:oikea reisi|right thigh)/.test(n))return 'right-thigh';
 if(/^(?:vasen sääri|left shin)/.test(n))return 'left-shin';
 if(/^(?:oikea sääri|right shin)/.test(n))return 'right-shin';
 if(/^(?:pää|head|skull)$/.test(n))return 'head';
 if(/^(?:vartalo|body|torso|rintakehä)$/.test(n))return 'torso';
 if(/^(?:vatsa|belly)$/.test(n))return 'belly';
 if(/^(?:häntä|tail)$/.test(n))return 'tail';
 if(/^(?:vasen poski|oikea poski|left cheek|right cheek|vasen silmä|oikea silmä|left eye|right eye|nenä|nose|vasen suu|oikea suu|left smile|right smile|vasen viiksi|oikea viiksi|left whisker|right whisker)/.test(n))return 'face';
 return 'none';
}
function roleFor(part,bindings){
 return validRole(bindings?.[part.sourceId||('index:'+part._astralIndex)])?bindings[part.sourceId]:validRole(part.motionRole)?part.motionRole:infer(part.name);
}
function rotatePoint(p,pivot,angle,translation=[0,0,0]){
 const c=Math.cos(angle),s=Math.sin(angle),x=p[0]-pivot[0],y=p[1]-pivot[1];
 return [pivot[0]+x*c-y*s+translation[0],pivot[1]+x*s+y*c+translation[1],p[2]+translation[2]];
}
function rigid(part,pivot,angle,translation=[0,0,0]){part.points=part.points.map(p=>rotatePoint(p,pivot,angle,translation));}
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const mean=pts=>[0,1,2].map(i=>pts.reduce((sum,p)=>sum+p[i],0)/pts.length);
function connectLeg(upper,lower,foot,rootAngle,rootShift,rootPivot){
 if(!upper||!lower||!foot||upper.points.length!==2||lower.points.length!==2)return false;
 const root=rotatePoint(upper.points[0],rootPivot,rootAngle,rootShift),baseKnee=upper.points[1],baseFoot=lower.points[1],ankle=mean(foot.points);
 const a=distance(upper.points[0],baseKnee),b=distance(baseKnee,baseFoot),d=distance(root,ankle);
 if(a<EPS||b<EPS||d<EPS)return false;
 const direction=root.map((v,i)=>(ankle[i]-v)/d);
 let knee;
 if(d>a+b-1e-7||d<Math.abs(a-b)+1e-7){
  knee=root.map((v,i)=>v+direction[i]*d*a/(a+b));
 }else{
  const along=(a*a-b*b+d*d)/(2*d),span=Math.sqrt(Math.max(0,a*a-along*along));
  const outward=[-direction[1],direction[0],0],mag=Math.hypot(...outward)||1;
  const side=(baseKnee[0]-upper.points[0][0])*outward[0]+(baseKnee[1]-upper.points[0][1])*outward[1];
  const sign=side<0?-1:1;
  knee=root.map((v,i)=>v+along*direction[i]+sign*span*outward[i]/mag);
 }
 if(![root,knee,ankle].every(vec))return false;
 upper.points=[root,knee];lower.points=[knee,ankle];return true;
}
function bbox(parts){
 const all=parts.flatMap(p=>p.points||[]).filter(vec);if(!all.length)return null;
 const lo=[0,1,2].map(i=>Math.min(...all.map(p=>p[i]))),hi=[0,1,2].map(i=>Math.max(...all.map(p=>p[i])));
 return {lo,hi,size:hi.map((v,i)=>v-lo[i]),center:hi.map((v,i)=>(v+lo[i])*.5)};
}
function pose(parts,entry,seconds){
 if(!Array.isArray(parts)||parts.length>140||!entry||!Number.isFinite(seconds))return {ok:false,reason:'input'};
 const cfg=sanitizeConfig(entry.motion),bindings=sanitizeBindings(entry.motionBindings);
 if(!cfg.enabled)return {ok:true,animated:0,disabled:true};
 // Generic character parts are only animated when bound to anatomical roles.
 const group=parts.map(p=>({p,role:roleFor(p,bindings)}));
 const assigned=group.filter(g=>g.role!=='none');if(!assigned.length)return {ok:true,animated:0,noRig:true};
 if(parts.some(p=>!Array.isArray(p.points)||p.points.some(x=>!vec(x))))return {ok:false,reason:'geometry'};
 const bb=bbox(parts);if(!bb)return {ok:false,reason:'empty'};
 const H=Math.max(.001,bb.size[1]),W=Math.max(.001,bb.size[0]),
  anchor=(x,y,z=0)=>[bb.center[0]+x*W,bb.lo[1]+y*H,bb.center[2]+z*bb.size[2]];
 const gaitState=gait(seconds,entry.clip,cfg),s=cfg.strength;
 const bones={};for(const e of group)if(['left-thigh','right-thigh','left-shin','right-shin','left-foot','right-foot'].includes(e.role))bones[e.role]=e.p;
 const moveBody=-.023*H*gaitState.preload*s+.035*H*gaitState.push*s;
 const lean=(.12*gaitState.push-.10*gaitState.land)*s;
 const flex=(.37*gaitState.push+.16*gaitState.airborne-.26*gaitState.land)*s;
 const extend=(.40*gaitState.land-.25*gaitState.airborne+.10*gaitState.preload)*s;
 const swing=Math.sin(gaitState.phase*2*Math.PI)*s;
 let animated=0;
 for(const {p,role} of group){
  if(role==='none')continue;
  if(role.endsWith('thigh')||role.endsWith('shin'))continue;
  const side=role.startsWith('left')?-1:role.startsWith('right')?1:0;
  if(role==='torso'||role==='belly'){
   rigid(p,anchor(0,.34),lean,[0,moveBody,0]);
  }else if(role==='head'||role==='face'){
   rigid(p,anchor(0,.51),lean*.6+(.085*gaitState.push-.065*gaitState.land)*s,[0,moveBody+(.015*H*gaitState.airborne*s),0]);
  }else if(role.includes('ear')){
   const pivot=anchor(side*.30,.66);
   rigid(p,pivot,lean*.6-side*(.14*gaitState.push+.22*gaitState.airborne-.19*gaitState.land)*s,
     [0,moveBody+(.015*H*gaitState.airborne*s),0]);
  }else if(role.endsWith('arm')){
   rigid(p,anchor(side*.28,.52),side*(extend+.12*swing),[0,moveBody*.75,0]);
  }else if(role.endsWith('foot')||role.endsWith('shin')||role.endsWith('thigh')){
   const originalSole=Math.min(...p.points.map(q=>q[1]));
   const footLift=(.012*gaitState.push+.035*gaitState.airborne)*H*s;
   rigid(p,anchor(side*.26,.22),side*(flex+.14*swing),[0,footLift,0]);
   if(role.endsWith('foot')){
    const newSole=Math.min(...p.points.map(q=>q[1]));
    if(newSole<originalSole)p.points=p.points.map(q=>[q[0],q[1]+originalSole-newSole,q[2]]);
   }
  }else if(role==='tail'){
   rigid(p,anchor(.39,.25),(.15*gaitState.airborne+.09*swing)*s,[0,moveBody*.6,0]);
  }
  if(p.points.some(q=>!q.every(Number.isFinite)))return {ok:false,reason:'numeric'};
  animated++;
 }
 for(const side of ['left','right'])if(connectLeg(bones[side+'-thigh'],bones[side+'-shin'],bones[side+'-foot'],lean, [0,moveBody,0],anchor(0,.34)))animated+=2;
 return {ok:true,animated,state:gaitState.state,phase:gaitState.phase,height:gaitState.height};
}
function renderControls(parent,ctx){
 const make=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e};
 const entry=ctx?.entry?.();if(!entry){parent.append(make('p',tr('Valitse hahmo Aikajanasta.','Choose an actor in Timeline.')));return;}
 if(entry.id?.startsWith('dragon:')){
  parent.append(make('p',tr('Lohikäärmeellä on oma nivelletty kerrosjärjestelmä.','Dragon has a separate joint animation system.')));
  return;
 }
 const cfg=sanitizeConfig(entry.motion),bindings=sanitizeBindings(entry.motionBindings);
 const header=make('strong',tr('Sisäinen animaatio','Internal animation'));parent.append(header);
 const subtitle=make('p',tr('Koko kehon liikerata koostuu erillisistä XYZ-osista. Ponnistus, lento ja laskeutuminen toistuvat jokaisessa loikassa.',
  'Articulated XYZ parts follow takeoff, flight and landing on each hop.'));
 subtitle.className='anim-note';parent.append(subtitle);
 const row=make('div');row.className='anim-library';parent.append(row);
 const on=make('button',cfg.enabled?tr('Sisäinen liike ✓','Internal motion ✓'):tr('Sisäinen liike –','Internal motion –'));
 on.type='button';on.setAttribute('aria-pressed',String(cfg.enabled));on.onclick=()=>ctx.change?.({motion:{...cfg,enabled:!cfg.enabled}});row.append(on);
 for(const [id,fi,en,min,max,step] of [['period','Pompahduksen kesto','Hop duration',.7,2.5,.05],['strength','Liikkeen voimakkuus','Motion strength',0,1.8,.1]]){
  const label=make('label',tr(fi,en));label.style.cssText='display:block;margin:4px 0';
  const slider=make('input');slider.type='range';slider.min=min;slider.max=max;slider.step=step;slider.value=String(cfg[id]);slider.style.width='100%';
  const output=make('output',String(cfg[id]));label.append(slider,output);parent.append(label);
  slider.oninput=()=>{output.textContent=slider.value;ctx.change?.({motion:{...sanitizeConfig(entry.motion),[id]:Number(slider.value)}},false)};
  slider.onchange=()=>ctx.change?.({motion:{...sanitizeConfig(entry.motion),[id]:Number(slider.value)}});
 }
 const details=make('details');details.className='anim-roles';
 const summary=make('summary',tr('Liitä mallin osat niveliin','Bind model parts to joints'));
 details.append(summary);
 const help=make('p',tr('Valitse kullekin osalle rooli. Automaattinen tunnistus käyttää osien nimiä. Ilman rooleja hahmo seuraa vain ulkoista reittiä.',
 'Assign a role to each model part. Automatic detection uses part names. Without roles the character only follows its main path.'));
 help.className='anim-note';details.append(help);
 const parts=ctx.parts?.(entry.id)||[];
 for(const part of parts.slice(0,80)){
  if(typeof part.sourceId!=='string')continue;
  const line=make('label');line.style.cssText='display:flex;align-items:center;gap:5px;margin:5px 0';
  const name=make('span',String(part.name||part.sourceId).slice(0,35));name.style.cssText='flex:1;min-width:0';
  const select=make('select');select.style.cssText='min-width:116px;max-width:50%';
  const automatic=make('option',tr('Automaattinen','Automatic'));automatic.value='auto';select.append(automatic);
  for(const role of ROLES){const o=make('option',tr(...ROLE_LABELS[role]));o.value=role;select.append(o)}
  select.value=bindings[part.sourceId]||'auto';
  select.onchange=()=>{const next=sanitizeBindings(entry.motionBindings);if(select.value==='auto')delete next[part.sourceId];else next[part.sourceId]=select.value;ctx.change?.({motionBindings:next});};
  line.append(name,select);details.append(line);
 }
 if(parts.length>80)details.append(make('p',tr('Näytetään ensimmäiset 80 osaa.','Showing first 80 parts.')));
 parent.append(details);
}
// Preserve the original 25-part rabbit and append four editable, true XYZ limb bones.
// Existing 25-part scenes remain readable and animate through the same role system.
function extendRabbitParts(parts,en=false){
 if(!Array.isArray(parts)||parts.length!==25)return parts;
 const result=parts.map(p=>({...p,points:p.points.map(q=>q.slice()),edges:p.edges?.map(e=>e.slice())}));
 for(const [side,index,fi,english,role] of [
   [-1,4,'Vasen','Left','left'],[1,5,'Oikea','Right','right']]){
  const foot=result[index],ankle=mean(foot.points);
  const hip=[side*.034,.080,ankle[2]-.009],knee=[side*.056,.048,ankle[2]-.004];
  const bone=(a,b,name,roleName)=>({name,points:[a.slice(),b.slice()],edges:[[0,1]],shape:'line',
     color:'#f1e9d1',width:.007,motionRole:roleName});
  result.push(bone(hip,knee,en?english+' thigh':fi+' reisi',role+'-thigh'));
  result.push(bone(knee,ankle,en?english+' shin':fi+' sääri',role+'-shin'));
 }
 return result;
}
// The City API is immutable; build a compatible wrapper without changing old model files.
const city=window.AstralCity;
if(city&&typeof city.rabbit==='function'&&typeof city.geometry==='function'){
 window.AstralCity=Object.freeze({...city,
  rabbit:en=>extendRabbitParts(city.rabbit(en),en),
  geometry:(data,label)=>city.geometry(data,label).map((p,i)=>({
    ...p,...(validRole(data[i]?.motionRole)?{motionRole:data[i].motionRole}:{})
  }))});
}
window.AstralCharacterMotionD07c=Object.freeze({version:'D07c',ROLES,hop,gait,pose,infer,roleFor,
 sanitizeConfig,sanitizeBindings,renderControls,extendRabbitParts});
})();