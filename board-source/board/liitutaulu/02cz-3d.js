/* Astral 02CL: 3D plane-based drawing; original 2D board isolated. */
(()=>{'use strict';
 if(window.AstralBoard3D)return;
 const $=id=>document.getElementById(id);
 const wrap=$('board-wrap'),svg=$('board-svg'),more=$('more');
 if(!wrap||!svg||!more)return;
 const en=document.documentElement.lang==='en';
 let refreshCatControls;
 const words=en?{
  open:'3D',close:'2D',reset:'Center',cut:'Cut layers',gyro:'Tilt view',
  calibrate:'Calibrate',loading:'Loading local marks…',ready:'Depth layers',
  empty:'No local drawings yet',unsupported:'3D is unavailable; 2D is preserved.',
  unavailable:'Could not load history. 2D remains available.',layers:'layers',notes:'Private 3D draft on this device',refresh:'Refresh local marks',refreshShort:'Refresh',prev:'Previous',next:'Next',focus:'Only selected',all:'Show all',play:'Play',stop:'Stop',pick:'Choose layer',layer:'Layer',segments:'segments'
 }:{
  open:'3D',close:'2D',reset:'Keskitä',cut:'Leikkaa kerroksia',gyro:'Kallistus',
  calibrate:'Kalibroi',loading:'Haetaan laitteen piirroksia…',ready:'Syvyyskerrokset',
  empty:'Ei vielä paikallisia piirroksia',unsupported:'3D ei ole käytettävissä; 2D säilyy.',
  unavailable:'Historiaa ei saatu ladattua. 2D toimii edelleen.',layers:'kerrosta',notes:'3D-luonnos vain tässä selaimessa',refresh:'Päivitä laitteen piirrokset',refreshShort:'Päivitä',prev:'Edellinen',next:'Seuraava',focus:'Vain valittu',all:'Näytä kaikki',play:'Toista',stop:'Pysäytä',pick:'Valitse kerros',layer:'Kerros',segments:'viivaa'
 };
 const css=document.createElement('style');css.id='astral-02ch-viewer-css';
 css.textContent=[
 '#board-3d-toggle{position:absolute;top:29.8%;left:6.8%;z-index:8;min-height:33px;min-width:72px;padding:5px 10px;border:1px solid #d9c080;border-radius:18px;color:#fff1c8;background:#263454e9;font-size:12px;font-weight:700;touch-action:manipulation}',
 '#board-3d-toggle[aria-pressed="true"]{border-color:#ffdc83;background:#50466b}',
 '#astral-3d-canvas{width:100%;height:100%;display:none;touch-action:none;user-select:none;outline:none;cursor:grab}',
 '#astral-3d-active #board-svg,#astral-3d-active #aim,#astral-3d-active #selection,#astral-3d-active #target-feedback{display:none!important}',
 '#astral-3d-active #astral-3d-canvas{display:block}',
 '#astral-3d-active #quick-actions{opacity:.34;pointer-events:none}',
 '#astral-3d-active #hint,#astral-3d-active #gyro-practice,#astral-3d-active #more{display:none!important}',
 '#board-3d-toolbar{position:absolute;top:2%;left:5%;right:5%;z-index:12;display:none;flex-wrap:wrap;align-items:center;justify-content:center;gap:5px;padding:5px;border-radius:10px;background:#0b1d33e6;box-shadow:0 2px 12px #06101b99;color:#f7e8c5;font-size:11px}',
 '#astral-3d-active #board-3d-toolbar{display:flex}',
 '#board-3d-toolbar button{border:1px solid #d2b573;border-radius:13px;background:#283854;color:#fff0cf;min-height:30px;font-size:11px;padding:4px 7px}',
 '#board-3d-toolbar input{width:66px;accent-color:#f9d783}',
 '#board-3d-state{position:absolute;left:7%;right:7%;bottom:7%;text-align:center;z-index:11;display:none;color:#f7e5be;background:#132338d9;border-radius:10px;padding:5px 8px;font-size:11px;pointer-events:none}',
 '#astral-3d-active #board-3d-state{display:block}',
 '#board-3d-layers{display:none;position:absolute;bottom:18%;left:3%;right:3%;z-index:12;align-items:center;justify-content:center;gap:4px;flex-wrap:wrap;padding:5px;background:#0b1d33f2;border:1px solid #b2ae77;border-radius:10px;color:#fff4d5;font-size:11px}',
 '#astral-3d-active #board-3d-layers{display:flex}',
 '#board-3d-layers button{min-height:31px;padding:4px 7px;border:1px solid #d9bf86;border-radius:9px;background:#2d3e55;color:#fff1c7;font-size:11px}',
 '#board-3d-layers button[aria-pressed="true"]{background:#366e70}',
 '#board-3d-layers input{width:min(28vw,150px);min-width:60px;accent-color:#a9e5cc}',
 '#board-3d-layer-detail{flex-basis:100%;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
 '@media(max-height:420px){#board-3d-layers{padding:3px;gap:3px}#board-3d-layers button{min-height:27px}}',
 '@media(max-width:350px){#board-3d-toolbar{gap:3px;font-size:10px}#board-3d-toolbar button{min-height:28px;font-size:10px}}'
 ].join('\n');document.head.append(css);
 
 const sty=document.createElement('style');sty.id='astral-02cl-ui';
 sty.textContent=[
 '#board-3d-choice{position:absolute;top:14.5%;left:5.5%;z-index:9;display:flex;gap:4px;border:1px solid #d7bd7f;background:#12233aeb;border-radius:18px;padding:3px}',
 '#board-3d-choice button{position:static!important;min-width:47px!important;min-height:32px!important;background:transparent!important;border:0!important;border-radius:15px!important;padding:5px 12px!important;color:#fff0cd!important;font-size:12px!important;font-weight:700!important}',
 '#board-3d-choice button[aria-pressed=true]{background:#927650!important;color:#fff!important}',
 '#more{top:14.5%!important;right:3.5%!important;min-width:80px;max-width:29%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
 '#hint{display:none!important}',
 '#sheet #gyro-practice{position:static!important;display:block!important;width:100%!important;max-width:none!important;min-height:42px!important;white-space:normal!important}',
 '#astral-3d-active #drawing-mode,#astral-3d-active #zoom-out,#astral-3d-active #zoom-in,#astral-3d-active #crop,#astral-3d-active #gyro-practice,#astral-3d-active #latest-note,#astral-3d-active #sheet,#astral-3d-active #status{display:none!important}',
 '#board-3d-toolbar{top:auto!important;bottom:1.5%;left:2%;right:2%;padding:5px;display:none;justify-content:space-between}',
 '#board-3d-toolbar button{min-height:38px!important;flex:1;min-width:0!important;font-size:clamp(10px,2.8vw,13px)!important;padding:3px 5px!important}',
 '#astral-3d-active #board-3d-toolbar{display:flex!important}',
 '#board-3d-layers{display:none!important}',
 '#astral-3d-active #board-3d-layers.history-open{display:flex!important;bottom:18%;left:3%;right:3%;}',
 '#board-3d-state{bottom:13%!important;left:7%;right:7%;font-size:10px!important}',
 '#board-3d-more{position:absolute;z-index:14;left:3%;right:3%;bottom:20%;padding:9px;background:#112039f2;border:1px solid #baab82;border-radius:12px;display:none;gap:6px;flex-wrap:wrap;justify-content:center}',
 '#astral-3d-active #board-3d-more:not([hidden]){display:flex}',
 '#board-3d-more button{background:#293d57;color:#ffebd0;border:1px solid #b4a47b;border-radius:9px;min-height:37px;padding:6px 10px;font-size:11px}',
 '#board-3d-more p{flex-basis:100%;margin:0;text-align:center;font-size:11px;color:#ffedc5}',
 '@media(max-width:350px){#board-3d-choice button{min-width:40px!important;padding:5px 8px!important}}'
 ].join("\n");document.head.append(sty);
 const practice=$('gyro-practice'),sheet=$('sheet');
 if(practice&&sheet){const row=document.createElement('div');row.className='sheet-row';row.append(practice);const help=$('sheet-help');if(help)help.after(row);else sheet.append(row);}
 more.textContent=en?'More':'Lisää';
 const choice=document.createElement('div');choice.id='board-3d-choice';choice.setAttribute('role','group');
 const two=document.createElement('button');two.type='button';two.textContent='2D';two.setAttribute('aria-pressed','true');choice.append(two);
 const btn=document.createElement('button');
 btn.id='board-3d-toggle';btn.type='button';btn.textContent=words.open;btn.setAttribute('aria-pressed','false');
 btn.textContent='3D';btn.setAttribute('aria-pressed','false');choice.append(btn);$('stage').append(choice);
 const toolbar=document.createElement('div');toolbar.id='board-3d-toolbar';
 const reset=document.createElement('button');reset.type='button';reset.textContent=words.reset;
 const cutLabel=document.createElement('label');cutLabel.textContent=words.cut+' ';
 const cut=document.createElement('input');cut.type='range';cut.min='0';cut.max='100';cut.step='5';cut.value='0';cut.setAttribute('aria-label',words.cut);
 cutLabel.append(cut);
 const gyro=document.createElement('button');gyro.type='button';gyro.textContent=words.gyro;gyro.setAttribute('aria-pressed','false');
 const calibrate=document.createElement('button');calibrate.type='button';calibrate.textContent=words.calibrate;
 const turn=document.createElement('button');turn.type='button';turn.textContent=en?'Rotate':'Käännä';turn.setAttribute('aria-pressed','false');
 const undo=document.createElement('button');undo.type='button';undo.textContent=en?'Undo':'Kumoa';
 const addPlane=document.createElement('button');addPlane.type='button';addPlane.textContent=en?'New plane':'Uusi taso';
 const more3D=document.createElement('button');more3D.type='button';more3D.id='board-more-toggle';more3D.textContent=en?'More':'Lisää';more3D.setAttribute('aria-expanded','false');
 toolbar.append(turn,undo,addPlane,more3D);
 const magnetButton=document.createElement('button');magnetButton.id='astral-02cy-magnet';magnetButton.type='button';
 let magnetOn=false;

/* ASTRAL_B13A_3D_EXPLICIT_MODES: selecting a 3D endpoint never paints; continuation is opt-in. */
const B13A_PREF='astral.liitutaulu.3d-continuation-mode.v1';
/* ASTRAL_B13C2_PICK_GESTURE_ISOLATION: latch an entire touch gesture as selection, never drawing. */
let b13cPickPointerId=null,b13cPickWasMulti=false;
let b13Auto=true,b13Selecting=false,b13ContinueActive=false,b13Armed=false,b13Locked=null,b13Candidate=null;
/* ASTRAL_B13C_STABLE_3D_AB_ANCHORS_AND_BOUND_LINKS.
   Anchors refer to persistent stroke IDs plus vertex or segment parameters, never screen pixels. */
const b13cAnchors={A:null,B:null};
let b13cTarget=null,b13cActive=null,b13cNextUid=1;
const b13cMarkers={};
for(const name of ['A','B']){
 const marker=document.createElement('div');
 marker.className='b13c-anchor-marker';
 marker.style.cssText='position:fixed;pointer-events:none;z-index:81;border:2px solid #54dca7;transform:translate(-50%,-50%);width:24px;height:24px;border-radius:50%;background:#102d33df;color:white;font:700 11px sans-serif;display:none;text-align:center;line-height:20px';
 marker.textContent=name;document.body.append(marker);b13cMarkers[name]=marker;
}
/* ASTRAL_B13C6_OBJECT_MAGNET_LOCKS_NEAREST_FIVE:
   Every existing 3D stroke/shape is a unique persistent object; its geometry
   points are locked by default and selection is independent of editing. */
let b13c6FocusId=null,b13c6FocusVertex=null;
const b13c6Markers=[];
/* ASTRAL_B13C7_3D_CANONICAL_XYZ_MAGNETS:
   Real 3D XYZ source coordinates for start, arc-length middle, and end.
   Dots use a single anchor; all anchors are locked unless explicitly released. */
const b13c7XYZ3=window.AstralMagnetXYZB13C7;
function b13c7Attach(st){
 if(!st||!Array.isArray(st.points)||!st.points.length)return null;
 const uid=b13cUID(st),old=st._b13c7,prev=old?.anchors||[];
 let anchors=[];
 const pair=st._b13cLink;
 if(pair?.A&&pair?.B){
  const a=pair.A?.uid===uid?null:b13cResolve(pair.A),b=pair.B?.uid===uid?null:b13cResolve(pair.B);
  if(a&&b)anchors=b13c7XYZ3.pair(a,b);
 }
 if(!anchors.length){
  // A free stroke: start, true path midpoint, last point. The tiny legacy dot
  // placeholder is not a second real magnetic point.
  const pts=st.points,kind=String(st.shape||'');
  if(pts.length===1)anchors=b13c7XYZ3.path(pts,{isPoint:true});
  else if(['sphere','cube','cylinder','cone','pyramid','circle','ellipse','rectangle','plane','polygon'].includes(kind)){
   const first=pts[0],far=pts.reduce((best,p)=>b13c7XYZ3.dist(first,p)>b13c7XYZ3.dist(first,best)?p:best,pts[0]);
   anchors=b13c7XYZ3.pair(first,far);
  }else anchors=b13c7XYZ3.path(pts,{dotTolerance:.006,closeTolerance:.006});
 }
 if(!anchors.length)return null;
 const released=Array.isArray(old?.unlockedRoles)?old.unlockedRoles.filter(r=>['start','middle','end'].includes(r)):[];
 st._b13c7={version:1,objectId:uid,kind:st.shape||'stroke',anchors:anchors.map(a=>({
  role:a.role,point:a.point.slice(),locked:!released.includes(a.role)
 })),unlockedRoles:released};
 return st._b13c7;
}
function b13c7Lock(uid,role,locked){
 if(!['start','middle','end'].includes(role)||typeof uid!=='string')return false;
 const st=strokes.find(s=>s._b13cUID===uid);
 if(!st)return false;
 const meta=b13c7Attach(st),anchor=meta?.anchors.find(a=>a.role===role);
 if(!anchor)return false;
 const nowLocked=!meta.unlockedRoles.includes(role);
 if(nowLocked===locked)return true;
 remember();
 meta.unlockedRoles=locked?meta.unlockedRoles.filter(r=>r!==role):[...meta.unlockedRoles,role];
 anchor.locked=locked;
 localSave();
 b13c6UpdateUI();
 return true;
}
window.AstralChalkboardXYZ3D=Object.freeze({
 version:1,
 objects:()=>strokes.map(s=>b13c7Attach(s)).filter(Boolean).map(s=>JSON.parse(JSON.stringify(s))),
 anchors:uid=>{
  const st=strokes.find(s=>s._b13cUID===uid);
  return st?JSON.parse(JSON.stringify(b13c7Attach(st)?.anchors||[])):[];
 },
 lock:b13c7Lock,shared:()=>b13c7XYZ3
});

function b13c6Ensure(st){
 if(!st||!Array.isArray(st.points)||!st.points.length)return null;
 const uid=b13cUID(st);
 if(!st._b13c6||st._b13c6.version!==1||st._b13c6.objectId!==uid){
  st._b13c6={version:1,objectId:uid,unlocked:[]};
 }
 if(!Array.isArray(st._b13c6.unlocked))st._b13c6.unlocked=[];
 st._b13c6.unlocked=Array.from(new Set(st._b13c6.unlocked.filter(i=>Number.isInteger(i)&&i>=0&&i<st.points.length))).sort((a,b)=>a-b);
 b13c7Attach(st);
 return st._b13c6;
}
function b13c6Source(){
 if(!b13c6FocusId)return null;
 const st=strokes.find(x=>x._b13cUID===b13c6FocusId);
 if(!st||!Array.isArray(st.points)||!st.points.length){b13c6FocusId=null;b13c6FocusVertex=null;return null;}
 b13c6Ensure(st);
 if(!Number.isInteger(b13c6FocusVertex)||b13c6FocusVertex<0||b13c6FocusVertex>=st.points.length)b13c6FocusVertex=0;
 return st;
}
function b13c6NearestVertex(points,q){
 if(!Array.isArray(q)||q.length!==3)return 0;
 let best=0,dist=Infinity;
 for(let i=0;i<points.length;i++){
  const p=points[i];
  if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))continue;
  const d=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;
  if(d<dist){best=i;dist=d}
 }
 return best;
}
function b13c6Focus(st,index=null,at=null){
 if(!st||!strokes.includes(st))return false;
 const meta=b13c6Ensure(st);if(!meta)return false;
 b13c6FocusId=meta.objectId;
 b13c6FocusVertex=Number.isInteger(index)&&index>=0&&index<st.points.length?index:b13c6NearestVertex(st.points,at);
 b13c6UpdateUI();b13c6DrawMarkers();
 window.AstralK055OSelection?.fromStroke?.(st);
 return true;
}
function b13c6FocusHit(hit){
 if(!Number.isInteger(hit?.stroke)||!strokes[hit.stroke])return false;
 return b13c6Focus(strokes[hit.stroke],null,hit.point);
}
function b13c6Visible(){
 const st=b13c6Source();if(!st)return [];
 const selected=b13c6FocusVertex,points=st.points,orig=points[selected];
 const others=[];
 for(let i=0;i<points.length;i++){
  if(i===selected)continue;
  const p=points[i];
  if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))continue;
  others.push({index:i,distance:(p[0]-orig[0])**2+(p[1]-orig[1])**2+(p[2]-orig[2])**2});
 }
 others.sort((a,b)=>a.distance-b.distance||a.index-b.index);
 const indices=[selected,...(points.length<=6?others:others.slice(0,5)).map(x=>x.index)];
 return indices.map(index=>({
  index,point:points[index].slice(),selected:index===selected,
  locked:!st._b13c6.unlocked.includes(index),objectId:st._b13cUID
 }));
}
function b13c6Select(index){
 const st=b13c6Source();
 if(!st||!Number.isInteger(index)||index<0||index>=st.points.length)return false;
 b13c6FocusVertex=index;b13c6UpdateUI();b13c6DrawMarkers();return true;
}
function b13c6Lock(index,locked){
 const st=b13c6Source();
 if(!st||!Number.isInteger(index)||index<0||index>=st.points.length)return false;
 const meta=b13c6Ensure(st),isLocked=!meta.unlocked.includes(index);
 if(isLocked===locked)return true;
 remember();
 if(locked)meta.unlocked=meta.unlocked.filter(i=>i!==index);
 else meta.unlocked.push(index);
 meta.unlocked.sort((a,b)=>a-b);
 localSave();b13c6UpdateUI();b13c6DrawMarkers();
 paintStatus(en?(locked?'Point locked':'Point unlocked'):(locked?'Piste lukittu':'Piste vapautettu'));
 return true;
}
function b13c6LockAll(locked){
 const st=b13c6Source();if(!st)return false;
 const meta=b13c6Ensure(st),next=locked?[]:st.points.map((_,i)=>i);
 if(JSON.stringify(meta.unlocked)===JSON.stringify(next))return true;
 remember();meta.unlocked=next;
 localSave();b13c6UpdateUI();b13c6DrawMarkers();
 paintStatus(en?(locked?'Object points locked':'Object points unlocked'):(locked?'Objektin pisteet lukittu':'Objektin pisteet vapautettu'));
 return true;
}
function b13c6DrawMarkers(){
 const st=b13c6Source();
 const entries=st?b13c6Visible():[];
 for(let i=0;i<b13c6Markers.length;i++){
  const marker=b13c6Markers[i],point=entries[i];
  if(!point){marker.style.display='none';continue}
  const q=projectEndpoint(point.point),rect=canvas.getBoundingClientRect();
  if(!Number.isFinite(q.x)||!Number.isFinite(q.y)||!Number.isFinite(q.depth)||
   q.depth>=3.52||q.x<rect.left-15||q.x>rect.right+15||q.y<rect.top-15||q.y>rect.bottom+15){
   marker.style.display='none';continue;
  }
  marker.style.display='block';marker.style.left=q.x+'px';marker.style.top=q.y+'px';
  marker.style.width=(point.selected?24:19)+'px';
  marker.style.height=(point.selected?24:19)+'px';
  marker.style.borderColor=point.selected?'#f9d46b':point.locked?'#65d4aa':'#ff946b';
  marker.style.background=point.selected?'#483a24d9':'#122d39e8';
  marker.style.color=point.locked?'#bff8e0':'#ffd0b7';
  marker.textContent=String(point.index+1);
  marker._b13c6Index=point.index;
  marker.setAttribute('aria-label',(en?'Select point ':'Valitse piste ')+(point.index+1)+(point.locked?' 🔒':''));
 }
}
function b13c6State(){
 const st=b13c6Source();
 return st?{
  objectId:st._b13cUID,shape:st.shape||'free',count:st.points.length,
  selected:b13c6FocusVertex,unlocked:st._b13c6.unlocked.slice(),
  visible:b13c6Visible()
 }:null;
}
window.AstralChalkboardB13C6=Object.freeze({
 state:b13c6State,focus:b13c6FocusHit,select:b13c6Select,
 visible:b13c6Visible,lock:b13c6Lock,lockAll:b13c6LockAll,
 ensure:b13c6Ensure
});

function b13cUID(stroke){
 if(!stroke)return null;
 if(typeof stroke._b13cUID==='string'&&stroke._b13cUID.length<65)return stroke._b13cUID;
 const prefix='3d'+Date.now().toString(36);
 stroke._b13cUID=prefix+'-'+(b13cNextUid++).toString(36);
 return stroke._b13cUID;
}
function b13cClone(ref){
 return ref?JSON.parse(JSON.stringify(ref)):null;
}
function b13cMakeRef(hit){
 if(hit?.kind==='free'&&Array.isArray(hit.point)&&hit.point.length===3&&hit.point.every(Number.isFinite))return {kind:'free',point:hit.point.slice(),plane:planeId};
 if(!hit||!Number.isInteger(hit.stroke)||!strokes[hit.stroke])return null;
 const st=strokes[hit.stroke];if(!Array.isArray(st.points)||st.points.length<2)return null;
 if(hit.kind==='canonical'&&['start','middle','end'].includes(hit.role))return {uid:b13cUID(st),kind:'canonical',role:hit.role};
 const end=st.points.length-1;
 const vertex=(hit.kind==='endpoint'||hit.kind==='vertex');
 const idx=Math.max(0,Math.min(end,Math.round(hit.index??0)));
 const segment=Math.max(0,Math.min(end-1,Math.round(hit.index??0)));
 const t=Math.max(0,Math.min(1,Number(hit.t)||0));
 return{uid:b13cUID(st),kind:hit.kind||'segment',vertex:vertex?idx:null,segment:vertex?null:segment,t:vertex?null:t};
}
function b13cResolve(ref){
 if(ref?.kind==='free')return Array.isArray(ref.point)&&ref.point.length===3&&ref.point.every(Number.isFinite)?ref.point.slice():null;
 if(!ref||typeof ref.uid!=='string')return null;
 const st=strokes.find(st=>st._b13cUID===ref.uid);
 const pts=st?.points;
 if(!Array.isArray(pts)||pts.length<2)return null;
 if(ref.kind==='canonical')return b13c7Attach(st)?.anchors.find(x=>x.role===ref.role)?.point.slice()||null;
 if(Number.isInteger(ref.vertex)){
  const v=pts[ref.vertex];return v&&v.length===3&&v.every(Number.isFinite)?v.slice():null;
 }
 if(!Number.isInteger(ref.segment)||ref.segment<0||ref.segment+1>=pts.length)return null;
 const a=pts[ref.segment],b=pts[ref.segment+1],t=ref.t;
 if(!a||!b||a.length!==3||b.length!==3||![...a,...b,t].every(Number.isFinite)||t<0||t>1)return null;
 return a.map((v,i)=>+(v+(b[i]-v)*t).toFixed(6));
}
function b13cExport(){
 return{version:1,active:b13cActive,target:b13cTarget,nextUid:b13cNextUid,
  A:b13cClone(b13cAnchors.A),B:b13cClone(b13cAnchors.B)};
}
function b13cRestore(data){
 b13cTarget=null;b13cActive=null;b13Locked=null;b13ContinueActive=false;b13Armed=false;resumeAnchor=null;
 for(const name of ['A','B'])b13cAnchors[name]=null;
 if(data?.version===1){
  for(const name of ['A','B']){
   const a=data[name],ref=a?.ref;
   if(ref&&((ref.kind==='free'&&Array.isArray(ref.point)&&ref.point.length===3&&ref.point.every(Number.isFinite))||
  (typeof ref.uid==='string'&&ref.uid.length<=64&&(['endpoint','vertex','midpoint','segment','crossing'].includes(ref.kind)&&
      (Number.isInteger(ref.vertex)||Number.isInteger(ref.segment))||ref.kind==='canonical'&&['start','middle','end'].includes(ref.role)))))
     b13cAnchors[name]={ref:b13cClone(ref),point:null,kind:ref.kind,locked:!!a.locked,missing:false};
  }
  if(['A','B'].includes(data.active))b13cActive=data.active;
  if(Number.isSafeInteger(data.nextUid)&&data.nextUid>0&&data.nextUid<1000000000)b13cNextUid=Math.max(b13cNextUid,data.nextUid);
 }
 b13cSync();
 b13cDrawMarkers();
}
function b13cHydrate(){
 const d=JSON.parse(localStorage.getItem(KEY)||'null');
 if(d?.version===1)b13cRestore(d.anchors3d);
 else b13cRestore(null);
}
/* ASTRAL_B13C5_LINKED_2D_3D_GEOMETRY: one 3D wireframe primitive from stable A/B anchors. */
let b13c5Kind='line',b13c5Adjust=.45,b13c5Preview=null,b13c5PreviewEnabled=false;
const b13c5Kinds=[
 {group:'flat',id:'line',fi:'Suora viiva',en:'Straight line'},
 {group:'flat',id:'arc',fi:'Kaari',en:'Arc'},
 {group:'flat',id:'circle',fi:'Ympyrä',en:'Circle'},
 {group:'flat',id:'ellipse',fi:'Ellipsi',en:'Ellipse'},
 {group:'flat',id:'triangle',fi:'Kolmio',en:'Triangle'},
 {group:'flat',id:'rectangle',fi:'Suorakulmio',en:'Rectangle'},
 {group:'flat',id:'pentagon',fi:'Viisikulmio',en:'Pentagon'},
 {group:'flat',id:'hexagon',fi:'Kuusikulmio',en:'Hexagon'},
 {group:'solid',id:'plane',fi:'Taso',en:'Plane'},
 {group:'solid',id:'cube',fi:'Kuutio',en:'Cube'},
 {group:'solid',id:'sphere',fi:'Pallo',en:'Sphere'},
 {group:'solid',id:'cylinder',fi:'Sylinteri',en:'Cylinder'},
 {group:'solid',id:'cone',fi:'Kartio',en:'Cone'},
 {group:'solid',id:'pyramid',fi:'Pyramidi',en:'Pyramid'}
];
function b13c5Label(kind){
 const obj=b13c5Kinds.find(s=>s.id===kind);
 return obj?(en?obj.en:obj.fi):kind;
}
function b13c5Compute(kind,A,B,adjust=.45){
 if(!b13c5Kinds.some(k=>k.id===kind)||!Array.isArray(A)||!Array.isArray(B)||
    A.length!==3||B.length!==3||![...A,...B].every(Number.isFinite))return null;
 const vec=(a,b)=>a.map((v,i)=>b[i]-v),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const mul=(a,n)=>a.map(x=>x*n),dot=(a,b)=>a.reduce((o,v,i)=>o+v*b[i],0);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const norm=a=>{const n=Math.hypot(...a);return n<1e-9?null:mul(a,1/n)};
 const L=Math.hypot(...vec(A,B));if(!Number.isFinite(L)||L<.001||L>200)return null;
 const u=norm(vec(A,B)),ref=Math.abs(u[2])>.91?[0,1,0]:[0,0,1],v=norm(cross(u,ref)),w=norm(cross(u,v));
 if(!v||!w)return null;
 const mid=mul(add(A,B),.5),adj=Math.max(.15,Math.min(.85,Number(adjust)||.45));
 const points=[],edges=[];
 const node=q=>(points.push(q.map(x=>+x.toFixed(7))),points.length-1);
 const edge=(a,b)=>{if(a!==b)edges.push([a,b])};
 const cycle=ids=>ids.forEach((id,i)=>edge(id,ids[(i+1)%ids.length]));
 const line=ids=>ids.slice(1).forEach((id,i)=>edge(ids[i],id));
 const offset=(x=0,y=0,z=0)=>add(add(add(mid,mul(u,x*L)),mul(v,y*L)),mul(w,z*L));
 function ring(center,radU,radV,U,V,n=40){
  const ids=[];
  for(let i=0;i<n;i++){
   const th=2*Math.PI*i/n;
   const point=add(add(center,mul(U,radU*Math.cos(th))),mul(V,radV*Math.sin(th)));
   ids.push(node(point));
  }
  cycle(ids);return ids;
 }
 if(kind==='line'){edge(node(A),node(B))}
 if(kind==='arc'){
  const ids=[];for(let i=0;i<=28;i++){const t=i/28;ids.push(node(add(add(A,mul(vec(A,B),t)),mul(v,Math.sin(Math.PI*t)*L*adj))))}
  line(ids);
 }
 if(kind==='circle'||kind==='ellipse'){
  const radius=kind==='circle'?.5:adj;
  ring(mid,L*.5,L*radius,mul(u,-1),v,40);
 }
 if(kind==='rectangle'||kind==='plane'){
  const t=adj,half=Math.sqrt(t*(1-t))*L;
  const first=node(A),sideA=node(add(add(A,mul(vec(A,B),t)),mul(v,half)));
  const far=node(B),sideB=node(sub(add(A,mul(vec(A,B),1-t)),mul(v,half)));
  cycle([first,sideA,far,sideB]);
  if(kind==='plane'){edge(first,far);edge(sideA,sideB);}
 }
 if(['triangle','pentagon','hexagon'].includes(kind)){
  const num=kind==='triangle'?3:kind==='pentagon'?5:6;
  const k=Math.floor(num/2),phi=2*Math.PI*k/num;
  const dx=Math.cos(phi)-1,dy=Math.sin(phi),den=dx*dx+dy*dy;
  const ids=[];
  for(let i=0;i<num;i++){
   const theta=2*Math.PI*i/num,px=Math.cos(theta)-1,py=Math.sin(theta);
   const alpha=(px*dx+py*dy)/den,beta=(dx*py-dy*px)/den;
   ids.push(node(add(add(A,mul(vec(A,B),alpha)),mul(v,L*beta))));
  }
  cycle(ids);
 }
 if(kind==='cube'){
  const basis=[];
  for(let j=0;j<3;j++){
   const t=j*Math.PI*2/3;
   basis.push(add(mul(u,L/3),mul(add(mul(v,Math.cos(t)),mul(w,Math.sin(t))),L*Math.SQRT2/3)));
  }
  for(let i=0;i<8;i++){
   let p=A.slice();for(let j=0;j<3;j++)if(i&(1<<j))p=add(p,basis[j]);
   node(p);
  }
  for(let i=0;i<8;i++)for(let j=0;j<3;j++)if(!(i&(1<<j)))edge(i,i+(1<<j));
 }
 if(kind==='sphere'){
  const radius=L*.5;
  ring(mid,radius,radius,mul(u,-1),v,40);
  ring(mid,radius,radius,mul(u,-1),w,40);
  ring(mid,radius,radius,v,w,40);
 }
 if(['cylinder','cone','pyramid'].includes(kind)){
  const rad=L*adj*.56,round=kind!=='pyramid',count=round?24:4;
  // Cap centers are precisely the A/B anchor coordinates.
  const aCenter=node(A),bCenter=node(B),start=[];
  for(let i=0;i<count;i++){
   const t=2*Math.PI*i/count,p=add(add(A,mul(v,rad*Math.cos(t))),mul(w,rad*Math.sin(t)));
   start.push(node(p));
  }
  cycle(start);
  if(kind==='cylinder'){
   const end=[];
   for(let i=0;i<count;i++){
    const t=2*Math.PI*i/count,p=add(add(B,mul(v,rad*Math.cos(t))),mul(w,rad*Math.sin(t)));
    end.push(node(p));
   }
   cycle(end);
   for(let i=0;i<count;i+=round?4:1)edge(start[i],end[i]);
   for(let i=0;i<count;i+=round?6:1){edge(aCenter,start[i]);edge(bCenter,end[i])}
   edge(aCenter,bCenter);
  }else{
   for(let i=0;i<count;i+=round?4:1)edge(start[i],bCenter);
   for(let i=0;i<count;i+=round?6:1)edge(aCenter,start[i]);
   edge(aCenter,bCenter);
  }
 }
 if(!points.length||!edges.length||!points.every(p=>p.length===3&&p.every(Number.isFinite)))return null;
 return{points,edges,shape:kind};
}
function b13c5PreviewUpdate(){
 const state=b13cState();
 if(!b13c5PreviewEnabled||!state.ready||window.AstralMagnetB13C4?.routeEnabled?.()){
  b13c5Preview=null;return;
 }
 const shape=b13c5Compute(b13c5Kind,state.A.point,state.B.point,b13c5Adjust);
 b13c5Preview=shape?{...shape,plane:planeId,color:'#64d5ac',width:.005}:null;
}
function b13c5Pick(kind){
 if(!b13c5Kinds.some(s=>s.id===kind))return false;
 b13c5Kind=kind;b13c5PreviewEnabled=true;
 if(typeof b13c5ShapeSelect!=='undefined')b13c5ShapeSelect.value=kind;
 b13c5PreviewUpdate();b13c5ControlsSync();buildGeometry();schedule();
 // Old full-screen overlay should not cover geometry or magnetic targets.
 if(typeof toolsPanel!=='undefined'){toolsPanel.hidden=true;toolsButton.setAttribute('aria-expanded','false')}
 return true;
}
function b13c5AddShape(){
 b13cSync();
 const state=b13cState();
 if(!state.ready){paintStatus(en?'Lock A and B first':'Lukitse ensin A ja B');return false}
 if(strokes.length>=2048){paintStatus(en?'3D object limit reached':'3D-kohderaja saavutettu');return false}
 const shape=b13c5Compute(b13c5Kind,state.A.point,state.B.point,b13c5Adjust);
 if(!shape){paintStatus(en?'Anchors too close or invalid':'Ankkurit liian lähellä tai virheellisiä');return false}
 remember();
 const link={...shape,plane:planeId,color:ink,width:penWidth,
  _b13cLink:{A:b13cClone(b13cAnchors.A.ref),B:b13cClone(b13cAnchors.B.ref),kind:b13c5Kind,adjust:b13c5Adjust}};
 b13cUID(link);strokes.push(link);selectedObject=strokes.length-1;b13c6Focus(link,0);
 b13c5PreviewEnabled=false;b13c5Preview=null;
 changed();b13cSyncUI();buildGeometry();schedule();
 paintStatus((en?'Attached geometry added: ':'Ankkureihin sidottu muoto lisätty: ')+b13c5Label(b13c5Kind));
 return true;
}
function b13c5RefreshLinked(st,a,b){
 const l=st?._b13cLink;
 if(!l?.kind)return false;
 const shape=b13c5Compute(l.kind,a,b,l.adjust);
 if(!shape)return false;
 if(Array.isArray(st._b13c8Offsets)&&st._b13c8Offsets.length===shape.points.length){
  shape.points=shape.points.map((p,i)=>p.map((v,k)=>+(v+(Number(st._b13c8Offsets[i]?.[k])||0)).toFixed(7)));
 }
 const before=JSON.stringify([st.points,st.edges]);
 const after=JSON.stringify([shape.points,shape.edges]);
 if(before===after)return false;
 st.points=shape.points;st.edges=shape.edges;st.shape=shape.shape;b13c7Attach(st);
 return true;
}
window.AstralLinkedGeometryB13C5=Object.freeze({
 types:()=>b13c5Kinds.map(k=>k.id),
 previewEnabled:()=>b13c5PreviewEnabled,
 selected:()=>b13c5Kind,
 compute:b13c5Compute,
 choose:b13c5Pick,
 add:b13c5AddShape
});

function b13cSync(){
 if(!Array.isArray(strokes))return false;
 for(const st of strokes){b13cUID(st);b13c6Ensure(st)}
 let modified=false;
 for(const name of ['A','B']){
  const a=b13cAnchors[name];
  if(!a)continue;
  const p=b13cResolve(a.ref);
  a.missing=!p;
  if(p){a.point=p;if(b13cActive===name&&a.locked)b13Locked=p.slice();}
 }
 for(const st of strokes){
  const l=st._b13cLink;
  if(!l)continue;
  const a=b13cResolve(l.A),b=b13cResolve(l.B);
  st._b13cMissing=!(a&&b);
  if(!a||!b)continue;
  if(l.kind){if(b13c5RefreshLinked(st,a,b))modified=true;continue;}
  if(!Array.isArray(st.points)||st.points.length!==2||[0,1,2].some(i=>st.points[0][i]!==a[i]||st.points[1][i]!==b[i])){
   st.points=[a,b];modified=true;
  }
 }
 return modified;
}
function b13cDrawMarkers(){
 if(window.AstralRecentFive3DB13C9?.redraw)window.AstralRecentFive3DB13C9.redraw();
 b13c6DrawMarkers();
 if(typeof canvas==='undefined'||!canvas?.getBoundingClientRect)return;
 const rect=canvas.getBoundingClientRect();
 for(const name of ['A','B']){
  const el=b13cMarkers[name],a=b13cAnchors[name];
  const q=b13cTarget===name&&b13Candidate?.point?b13Candidate.point:a?.point;
  if(!q||rect.width<10||rect.height<10){el.style.display='none';continue}
  const p=projectEndpoint(q);
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.depth)||p.depth>=3.52||
    p.x<rect.left-18||p.x>rect.right+18||p.y<rect.top-18||p.y>rect.bottom+18){el.style.display='none';continue}
  const open=b13cTarget===name;
  el.style.left=p.x+'px';el.style.top=p.y+'px';el.style.display='block';
  el.style.borderColor=open?'#e8c968':a?.missing?'#ec8376':name==='A'?'#54dca7':'#79bdf4';
  el.style.borderStyle=open?'dashed':'solid';
  el.textContent=name;
 }
}
function b13cState(){
 const entry=name=>{
  const a=b13cAnchors[name];
  return a?{point:a.point?.slice()||null,locked:!!a.locked&&b13cTarget!==name,missing:!!a.missing,kind:a.kind,uid:a.ref.uid}:null;
 };
 return{A:entry('A'),B:entry('B'),selecting:b13cTarget,active:b13cActive,
  ready:!!(b13cAnchors.A?.locked&&!b13cAnchors.A?.missing&&b13cAnchors.B?.locked&&!b13cAnchors.B?.missing&&
    !b13cTarget&&b13cAnchors.A.point&&b13cAnchors.B.point),links:strokes.filter(x=>x._b13cLink).length};
}
/* ASTRAL_B13C1_PICK_B_NO_DRAW: choosing 3D anchor B never paints a line. */
/* ASTRAL_B13C4_EXCLUSIVE_3D_MAGNET_CONTROLLERS: preserve both modes, one pointer owner. */
function b13cChoose(which){
 if(which!=='A'&&which!=='B')return false;
 // A/B anchor picker always owns this gesture; geometry-route mode must relinquish it.
 if(abRouteMode){abRouteMode=false;abContacts.clear();abClear();abRefresh();}
 b13cPickPointerId=null;b13cPickWasMulti=false;
 if(b13cTarget===which){
  b13cTarget=null;
  const prev=b13cAnchors[which];if(prev&&!prev.missing)prev.locked=true;
  b13Selecting=false;magnetOn=false;b13Candidate=null;
  b13StopContinuation();b13SyncUI();b13cSyncUI();
  return true;
 }
 // Enter magnet picking without changing the other anchor.
 if(b13cTarget&&b13cAnchors[b13cTarget]&&!b13cAnchors[b13cTarget].missing)
  b13cAnchors[b13cTarget].locked=true;
 // Selecting B must discard any unfinished gesture, never finish a stroke from A.
 drawing=null;resumeAnchor=null;pointers.clear();twoGesture=false;lastPinch=0;
 setTool('free');
 // 3D anchor selection must use touch drawing mode, not rotation.
 if(drawMode!=='draw'){
  drawMode='draw';turn.textContent=en?'Rotate':'Käännä';turn.setAttribute('aria-pressed','false');
  rotateChanged=false;
 }
 b13cTarget=which;
 if(typeof toolsPanel!=='undefined'){toolsPanel.hidden=true;toolsButton.setAttribute('aria-expanded','false');}
 b13Selecting=true;magnetOn=true;b13Candidate=null;
 if(b13cAnchors[which])b13cAnchors[which].locked=false;
 b13StopContinuation();b13SyncUI();b13cSyncUI();
 paintStatus((en?'Choose a new snap point for ':'Valitse uusi magneettipiste: ')+which);
 return true;
}
/* ASTRAL_B13C3_2D_BASED_SNAP_SELECTION:
  Use 2D b12bLook / b12TakePoint principles:
  snap to real target; otherwise allow first A/B free placement; lock on release only. */
function b13c3PickCandidate(e){
 if(!b13cTarget||!magnetOn||!e)return null;
 const x=Number(e.clientX),y=Number(e.clientY);
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 const rect=canvas.getBoundingClientRect();
 if(!(rect.width>0&&rect.height>0)||x<rect.left||x>rect.right||y<rect.top||y>rect.bottom)return null;
 const hit=b13bFind(e);
 if(hit&&Array.isArray(hit.point)&&hit.point.length===3&&hit.point.every(Number.isFinite))
  return {...hit,free:false};
 if(b13cAnchors[b13cTarget])return null;
 const point=worldPoint(e);
 if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))return null;
 const opposite=b13cAnchors[b13cTarget==='A'?'B':'A']?.point;
 if(opposite&&b13bDist(point,opposite)<.025)return null;
 return{kind:'free',point:point.slice(),free:true,stroke:null,index:null,t:0,depth:projectEndpoint(point).depth,distance:0};
}
function b13c3ShowCandidate(e){
 if(!b13cTarget)return false;
 b13Candidate=b13c3PickCandidate(e);
 b13bSelectedKind=b13Candidate?.kind||'';
 if(typeof b13bHint!=='undefined'){
  b13bHint.textContent=b13Candidate?
   (b13Candidate.free?(en?'New free 3D anchor':'Uusi vapaa 3D-ankkuri'):(en?'Magnet: ':'Magneetti: ')+b13bDescribe(b13Candidate.kind)):
   (en?'No snap point. Move near the existing line.':'Magneettipistettä ei löytynyt. Siirrä sormi viivan lähelle.');
 }
 b13ShowMarker();b13cDrawMarkers();b13cSyncUI();
 return !!b13Candidate;
}

function b13cBind(which,hit){
 if(b13cTarget!==which||!hit||!magnetOn)return false;
 const ref=b13cMakeRef(hit);if(!ref)return false;
 remember();
 b13cAnchors[which]={ref,point:hit.point.slice(),kind:hit.kind,locked:true,missing:false};
 b13cTarget=null;b13cActive=which;b13Locked=hit.point.slice();
 b13Selecting=false;magnetOn=false;b13Candidate=null;
 b13StopContinuation();b13cSync();b13c6FocusHit(hit);localSave();b13SyncUI();b13cSyncUI();
 paintStatus((en?'3D anchor ':'3D-ankkuri ')+which+(hit.free?(en?' placed freely':' asetettu vapaasti'):(en?' locked magnetically':' lukittu magneettiin')));
 return true;
}
function b13cConnect(){
 if(b13c5Kind!=='line')return b13c5AddShape();
 b13c5PreviewEnabled=false;b13c5Preview=null;
 b13cSync();
 const state=b13cState();
 if(!state.ready){paintStatus(en?'Lock both A and B before connecting':'Lukitse A ja B ennen yhdistämistä');return false}
 if(strokes.length>=2048){paintStatus(en?'Too many 3D objects':'3D-objektien enimmäismäärä täynnä');return false}
 const a=state.A.point,b=state.B.point;
 if(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<.001){paintStatus(en?'Anchors overlap':'Ankkurit ovat päällekkäin');return false}
 remember();
 const link={plane:planeId,points:[a.slice(),b.slice()],color:ink,width:penWidth,
  _b13cLink:{A:b13cClone(b13cAnchors.A.ref),B:b13cClone(b13cAnchors.B.ref)}};
 b13cUID(link);strokes.push(link);selectedObject=strokes.length-1;b13c6Focus(link,0);changed();b13cSyncUI();
 paintStatus(en?'Editable 3D connection created between A and B':'Muokattava 3D-yhteys luotu A:n ja B:n väliin');
 return true;
}
function b13cSyncUI(){
 if(typeof b13cButtonA==='undefined')return;
 const state=b13cState();
 if(b13c5PreviewEnabled){b13c5PreviewUpdate();buildGeometry();schedule();}
 for(const name of ['A','B']){
  const button=name==='A'?b13cButtonA:b13cButtonB;
  const a=state[name];
  button.textContent=state.selecting===name?(name+' ◌'):(!a?(en?'Select ':'Valitse ')+name:(name+(a.missing?' !':' 🔒')));
  button.setAttribute('aria-pressed',String(state.selecting===name));
 }
 b13cJoinButton.disabled=!state.ready;
 b13cInfo.textContent=state.selecting?
  (b13Candidate?(b13Candidate.free?(en?'Free 3D point ready · Lift finger to lock':'Vapaa 3D-piste löytyi · Nosta sormi lukitaksesi'):(en?'Magnet found: ':'Magneetti löytyi: ')+b13bDescribe(b13Candidate.kind)):(en?'Searching for point '+state.selecting+' · No line will be drawn':'Etsitään pistettä '+state.selecting+' · Viivaa ei piirretä')):
  state.A?.missing||state.B?.missing?
   (en?'Anchor source missing; reselect its point.':'Ankkurin lähdeobjekti puuttuu; valitse piste uudelleen.'):
  state.ready?
   (en?'A and B locked to 3D geometry. You can create an attached connecting line.':'A ja B lukittu 3D-geometriaan. Voit lisätä niihin kiinnittyvän yhdysviivan.'):
   (en?'Choose 3D magnetic points A and B.':'Valitse 3D-magneettipisteet A ja B.');
 b13cDrawMarkers();
}
window.AstralChalkboardB13C=Object.freeze({
 state:b13cState,select:b13cChoose,connect:b13cConnect,
 exportAnchors:b13cExport,restoreAnchors:b13cRestore,
 sync:b13cSync,resolve:b13cResolve
});

try{const p=JSON.parse(localStorage.getItem(B13A_PREF)||'null');if(p&&typeof p.automatic==='boolean')b13Auto=p.automatic;}catch(_){}
const b13Marker=document.createElement('div');
b13Marker.id='b13a-3d-locked-marker';
b13Marker.style.cssText='position:fixed;z-index:80;pointer-events:none;width:24px;height:24px;border-radius:50%;transform:translate(-50%,-50%);border:2px solid #4de1ad;background:#4de1ad22;box-shadow:0 0 9px #4de1ad;display:none';
document.body.append(b13Marker);
function b13ShowMarker(){
 b13cDrawMarkers();
 b13cDrawMarkers();
 const q=b13Selecting?b13Candidate?.point:b13Locked;
 if(!q){b13Marker.style.display='none';return}
 const rect=canvas.getBoundingClientRect();
 if(rect.width<10||rect.height<10){b13Marker.style.display='none';return}
 const screen=projectEndpoint(q);
 if(!Number.isFinite(screen.x)||!Number.isFinite(screen.y)){b13Marker.style.display='none';return}
 b13Marker.style.display='block';b13Marker.style.left=screen.x+'px';b13Marker.style.top=screen.y+'px';
 b13Marker.style.borderColor=b13Selecting?'#e8c969':'#4de1ad';
 b13Marker.style.boxShadow='0 0 9px '+(b13Selecting?'#e8c969':'#4de1ad');
}
function b13SyncUI(){
 magnetLabel();
 if(typeof b13ContinueButton==='undefined')return;
 b13ContinueButton.textContent=b13ContinueActive?
  (en?'Stop continuation':'Lopeta jatko'):(en?'Continue 3D line':'Jatka 3D-viivaa');
 b13ContinueButton.setAttribute('aria-pressed',String(b13ContinueActive));
 b13ContinueButton.title=b13ContinueActive?
  (en?'Tap to return to free 3D drawing':'Palaa vapaaseen 3D-piirtoon'):
  (b13Locked?(en?'Continue from locked 3D point':'Jatka lukitusta 3D-pisteestä'):(en?'Select a 3D point first':'Valitse ensin 3D-piste'));
 b13ModeSelect.value=b13Auto?'auto':'manual';
 b13ShowMarker();
}
function b13StopContinuation(){
 b13ContinueActive=false;b13Armed=false;resumeAnchor=null;b13SyncUI();
}
function b13ToggleSelect(){
 if(b13cTarget)return b13cChoose(b13cTarget);
 const enable=!b13Selecting;
 setTool('free');
 b13Selecting=enable;magnetOn=enable;b13Candidate=null;b13StopContinuation();
 paintStatus(enable?(en?'Select an existing 3D endpoint: no drawing':'Valitse olemassa oleva 3D-päätepiste, ei piirtämistä'):
 (en?'3D point selection ended':'3D-pisteen valinta päättyi'));
 b13SyncUI();
}
function b13SelectPreview(e){
 if(b13cTarget)return b13c3ShowCandidate(e);
 b13Candidate=nearestEndpoint(e);
 if(b13Candidate){b13bSelectedKind=b13Candidate.kind;if(typeof b13bHint!=='undefined')b13bHint.textContent=(en?'Found: ':'Löytyi: ')+b13bDescribe(b13Candidate.kind);}
 b13ShowMarker();
 return b13Candidate;
}
function b13LockAt(e){
 const hit=b13cTarget?b13c3PickCandidate(e):nearestEndpoint(e);
 if(b13cTarget){
  if(!hit){b13Candidate=null;b13cSyncUI();paintStatus(en?'No magnetic target nearby. Move toward an existing line.':'Magneettikohdetta ei löydy. Siirrä sormea lähemmäksi viivaa.');return false;}
  return b13cBind(b13cTarget,hit);
 }
 if(!hit){b13Candidate=null;b13ShowMarker();paintStatus(en?'No valid 3D magnet point nearby':'Lähellä ei ole sopivaa 3D-magneettikohdetta');return false}
 b13Locked=hit.point.slice();b13bSelectedKind=hit.kind;b13Selecting=false;magnetOn=false;b13Candidate=null;
 b13StopContinuation();b13SyncUI();
 paintStatus((en?'Locked: ':'Lukittu: ')+b13bDescribe(hit.kind)+(en?' · Continue 3D line to draw':' · Jatka 3D-viivaa aloittaaksesi'));
 return true;
}
function b13ToggleContinue(){
 if(b13ContinueActive){b13StopContinuation();paintStatus(en?'Free 3D drawing':'Vapaa 3D-piirto');return}
 if(!b13Locked){if(!b13Selecting)b13ToggleSelect();paintStatus(en?'Select a 3D endpoint first':'Valitse ensin 3D-päätepiste');return}
 setTool('free');b13Selecting=false;magnetOn=false;b13ContinueActive=true;b13Armed=true;
 resumeAnchor=b13Locked.slice();b13SyncUI();
 paintStatus(en?'Continue starts from the locked point, not the finger position':'Jatko alkaa lukitusta pisteestä, ei sormen sijainnista');
}
function b13SetAuto(value){
 b13Auto=!!value;
 try{localStorage.setItem(B13A_PREF,JSON.stringify({automatic:b13Auto}))}catch(_){}
 // Setting the preference alone must never activate continuation.
 b13SyncUI();return b13Auto;
}
window.AstralChalkboardB13A=Object.freeze({
 state:()=>({automatic:b13Auto,selecting:b13Selecting,continuing:b13ContinueActive,armed:b13Armed,
  point:b13Locked?b13Locked.slice():null}),
 select:b13ToggleSelect,continueLine:b13ToggleContinue,stop:b13StopContinuation,
 setAutomatic:b13SetAuto,refreshMarker:b13ShowMarker
});

function magnetLabel(){magnetButton.textContent=(en?'Magnet: select 3D point':'Magneetti: valitse 3D-piste')+(magnetOn?' ✓':'');magnetButton.setAttribute('aria-pressed',String(magnetOn))}
 magnetLabel();magnetButton.addEventListener('click',()=>b13ToggleSelect());
 toolbar.insertBefore(magnetButton,undo);
 
 const extras=document.createElement('div');extras.id='board-3d-more';extras.hidden=true;
 extras.append(reset,cutLabel,gyro,calibrate);
 const historyToggle=document.createElement('button');historyToggle.type='button';historyToggle.textContent=en?'History':'Historia';
 const saveFile=document.createElement('button');saveFile.type='button';saveFile.textContent=en?'Export 3D':'Vie 3D';
 const clearDraft=document.createElement('button');clearDraft.type='button';clearDraft.textContent=en?'Clear 3D draft':'Tyhjennä 3D';
 const note=document.createElement('p');note.textContent=en?'3D saved privately in this browser, not published.':'3D tallentuu vain tähän selaimeen, ei yhteiselle taululle.';
 extras.append(historyToggle,saveFile,clearDraft,note);wrap.append(extras);
 wrap.append(toolbar);
 const state=document.createElement('div');state.id='board-3d-state';state.setAttribute('role','status');state.setAttribute('aria-live','polite');wrap.append(state);
 const panel=document.createElement('div');panel.id='board-3d-layers';
 const prev=document.createElement('button');prev.type='button';prev.textContent='◀';prev.setAttribute('aria-label',words.prev);
 const range=document.createElement('input');range.type='range';range.min=range.max=range.value='0';range.step='1';range.setAttribute('aria-label',words.pick);
 const next=document.createElement('button');next.type='button';next.textContent='▶';next.setAttribute('aria-label',words.next);
 const focus=document.createElement('button');focus.type='button';focus.textContent=words.focus;focus.setAttribute('aria-pressed','false');
 const play=document.createElement('button');play.type='button';play.textContent=words.play;play.setAttribute('aria-pressed','false');
 const refreshButton=document.createElement('button');refreshButton.type='button';refreshButton.textContent='↻';refreshButton.setAttribute('aria-label',words.refresh);refreshButton.title=words.refresh;
 const detail=document.createElement('div');detail.id='board-3d-layer-detail';detail.setAttribute('role','status');
 panel.append(prev,range,next,focus,play,refreshButton,detail);wrap.append(panel);
 const canvas=document.createElement('canvas');canvas.id='astral-3d-canvas';
 canvas.setAttribute('aria-label',en?'3D drawing layers. Drag to orbit; pinch to zoom.':'Piirrosten 3D-kerrokset. Käännä sormella ja zoomaa kahdella sormella.');
 canvas.setAttribute('tabindex','0');wrap.insertBefore(canvas,wrap.firstChild);
 let software=null,gl=null,program=null,buffer=null,count=0,active=false,loaded=false,events=[],yaw=-.12,pitch=-.16,zoom=1,cutPercent=0;
   let sensor=null,baseSensor=null,gyroEnabled=false,pointers=new Map(),lastPinch=0,raf=0;
// D08e: one camera transform shared by WebGL, fallback, XYZ picking and drawing.
  let cameraFocus=[0,0,0],cameraDistance=3.6,cameraTravelActive=false,cameraNavEnabled=false,
      cameraEyePosition=null,cameraDrawOrigin=[0,0,0],cameraTween=0;

 let selected=-1,focusOnly=false,playing=false,timer=null,refreshing=false;
 const KEY='astral.3d.draft.02cl.v1';
 function previewActorCapacity(){
  const requested=Number(new URLSearchParams(location.search).get('actorCapacity'));
  return location.hostname.endsWith('-randuxnet-4977.vercel.app')&&window.AstralPreviewStorageUI03b?.isolated===true&&[25,50,100].includes(requested)?requested:12;
 }
 // A full native rabbit has at most 29 parts, including its four leg bones.
 const actorStrokeBudget=()=>Math.max(2048,29*previewActorCapacity());
 let planes=[{id:1,yaw,pitch}],planeId=1,strokes=[],drawing=null,drawMode='draw',rotateChanged=false,twoGesture=false,historyShown=false,saveError=false;let resumeAnchor=null;
 // D08e: navigation is not painting. Keep camera pose when returning to drawing.
  const cameraLib=()=>window.AstralCameraD08e;
  const cameraBtn=document.createElement('button');cameraBtn.type='button';cameraBtn.id='astral-camera-nav-toggle';
  cameraBtn.textContent=en?'📷 Camera':'📷 Kamera';
  cameraBtn.setAttribute('aria-pressed','false');
  toolbar.insertBefore(cameraBtn,toolbar.firstChild);
  const cameraBar=document.createElement('div');cameraBar.id='astral-camera-nav-bar';cameraBar.hidden=true;
  cameraBar.style.cssText='position:absolute;left:5px;right:5px;bottom:54px;z-index:77;max-height:95px;box-sizing:border-box;padding:6px;background:rgba(10,29,48,.96);color:#fff4d9;border:1px solid #d4b989;border-radius:9px;display:flex;gap:5px;align-items:center;overflow-x:auto;overscroll-behavior:contain;touch-action:pan-x';
  cameraBar.style.display='none';
  function cameraAction(fi,english,fn){const b=document.createElement('button');b.type='button';b.textContent=en?english:fi;b.style.cssText='font:600 12px system-ui;color:#fff2dc;border:1px solid #bfa87b;background:#25435b;min-height:36px;border-radius:6px;padding:4px 7px;flex:0 0 auto';b.onclick=fn;cameraBar.append(b);return b;}
  const cameraHint=document.createElement('span');cameraHint.style.cssText='font:11px system-ui;flex:0 0 auto;max-width:85px';cameraHint.setAttribute('role','status');
  cameraBar.append(cameraHint);
  cameraBar.addEventListener('pointerdown',e=>e.stopPropagation());cameraBar.addEventListener('pointerup',e=>e.stopPropagation());
  cameraBar.addEventListener('pointermove',e=>e.stopPropagation());
  wrap.append(cameraBar);
  function cameraTent(){return window.AstralAnimator?.scene?.().circus||null;}
  function cameraEye(){return cameraEyePosition?cameraEyePosition.slice():cameraLib().eye(cameraFocus,yaw,pitch,cameraDistance);}
  function cameraSetEye(pos){if(!cameraLib()?.valid(pos))return false;cameraEyePosition=pos.slice();cameraFocus=cameraLib().focusFromEye(pos,yaw,pitch,cameraDistance);schedule();return true;}
  function cameraSyncFocus(){if(cameraTravelActive&&cameraEyePosition)cameraFocus=cameraLib().focusFromEye(cameraEyePosition,yaw,pitch,cameraDistance);}
  function cameraStatus(){const t=cameraTent(),eye=cameraEye();cameraHint.textContent=t?(cameraLib().inside(t,eye)?(en?'Inside':'Sisällä'):(en?'Outside':'Ulkona')):(en?'Free':'Vapaa');}
  function cameraStopTween(){if(cameraTween){cancelAnimationFrame(cameraTween);cameraTween=0;}}
  function cameraEnable(value){
   if(!cameraLib())return false;
   if(value){cam01ErasePending=null;drawing=null;resumeAnchor=null;b13Selecting=false;b13Candidate=null;
    window.AstralGestureD07e?.cancel?.();window.AstralJointD07f?.cancel?.();
    gyroEnabled=false;gyro.setAttribute('aria-pressed','false');drawMode='turn';
    turn.textContent=en?'Draw':'Piirrä';turn.setAttribute('aria-pressed','true');
    if(!cameraTravelActive){cameraTravelActive=true;cameraDistance=3.6;cameraEyePosition=cameraLib().eye(cameraFocus,yaw,pitch,cameraDistance);}
   }else{cameraStopTween();drawMode='draw';turn.textContent=en?'Rotate':'Käännä';turn.setAttribute('aria-pressed','false');
    cameraDrawOrigin=cameraFocus.slice();if(!planeLocked)newPlane(true);
   }
   cameraNavEnabled=!!value;cameraBtn.setAttribute('aria-pressed',String(cameraNavEnabled));
   cameraBtn.textContent=cameraNavEnabled?(en?'📷 Camera ✓':'📷 Kamera ✓'):(en?'📷 Camera':'📷 Kamera');
   cameraBar.hidden=!cameraNavEnabled;cameraBar.style.display=cameraNavEnabled?'flex':'none';
   cameraStatus();buildGeometry();schedule();return true;
  }
  function cameraResetState(){cameraStopTween();cameraNavEnabled=false;cameraTravelActive=false;cameraEyePosition=null;drawMode='draw';
   turn.textContent=en?'Rotate':'Käännä';turn.setAttribute('aria-pressed','false');
   cameraFocus=[0,0,0];cameraDistance=3.6;cameraDrawOrigin=[0,0,0];
   cameraBar.hidden=true;cameraBar.style.display='none';cameraBtn.setAttribute('aria-pressed','false');cameraBtn.textContent=en?'📷 Camera':'📷 Kamera';
  }
  /* D16F: reactor-equivalent native gesture basis.
 One finger orbits; two-finger center drags in camera right/up plane;
 two-finger span dollies along camera forward vector. No new canvas or scene. */
function d16fReactorPan(dx,dy){
 if(!cameraNavEnabled||!cameraTravelActive||!Number.isFinite(dx)||!Number.isFinite(dy))return false;
 const right=[Math.cos(yaw),0,Math.sin(yaw)];
 const up=[Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)];
 const rect=canvas.getBoundingClientRect();
 const unit=Math.max(.006,Math.min(.08,Math.max(.7,cameraDistance)*1.55/Math.max(160,Math.min(rect.width,rect.height))));
 const eye=cameraEye();
 const target=eye.map((v,i)=>v+(-right[i]*dx+up[i]*dy)*unit);
 if(!target.every(Number.isFinite))return false;
 cameraStopTween();return cameraSetEye(target);
}
function d16fReactorDolly(logRatio){
 if(!cameraNavEnabled||!cameraTravelActive||!Number.isFinite(logRatio))return false;
 const eye=cameraEye(),fwd=cameraLib()?.forward(yaw,pitch);
 if(!fwd||!fwd.every(Number.isFinite))return false;
 const meters=Math.max(-.85,Math.min(.85,logRatio*Math.max(1.6,cameraDistance)*.85));
 const next=eye.map((v,i)=>v+fwd[i]*meters);
 if(!next.every(Number.isFinite))return false;
 cameraStopTween();return cameraSetEye(next);
}
function cameraMove(forwardStep=0,sideStep=0){
   const L=cameraLib();if(!L)return false;
   cameraStopTween();const eye=cameraEye(),fw=L.forward(yaw,0),right=[Math.cos(yaw),0,Math.sin(yaw)];
   let dest=eye.map((x,i)=>x+fw[i]*forwardStep+right[i]*sideStep);
   if(window.AstralViewModesD14A?.mode?.()==='free'&&document.body.classList.contains('astral-d16d-present')){cameraStopTween();return cameraSetEye(dest);}
   const t=cameraTent();if(t){
    if((window.AstralSpectator4FreeD15D?.active?.()||window.AstralViewModesD14A?.mode?.()==='free')&&!L.inside(t,eye)){
      // Outdoors: unlike a tent occupant, observer4 keeps chosen altitude.
      dest[1]=L.clamp(dest[1],t.center[1]-1.2,t.center[1]+3.5);
    }else{dest[1]=L.clamp(dest[1],t.center[1]+.18,t.center[1]+Math.min(.72,t.eave-.07));}
    const pass=L.passage(t,eye,dest,window.AstralTentD08c1?.state?.().opened);
    if(!pass.ok){cameraHint.textContent=en?'Blocked: wall or roof':'Este: seinä tai katto';return false;}}
   cameraSetEye(dest);cameraStatus();return true;
  }
  function cameraDoor(inwards){
   const L=cameraLib(),tent=cameraTent(),route=L?.doorRoute(tent);
   if(!route){cameraHint.textContent=en?'Add a circus tent first':'Lisää ensin sirkusteltta';return false;}
   const points=inwards?[route.outside,route.threshold,route.inside]:[route.inside,route.threshold,route.outside];
   if(!L.routeCheck(tent,points).ok){cameraHint.textContent=en?'Door is blocked':'Ovi ei ole kulkukelpoinen';return false;}
   cameraEnable(true);cameraStopTween();yaw=inwards?route.inward.yaw:route.inward.yaw+Math.PI;pitch=0;zoom=.85;cameraDistance=.32;
   cameraSetEye(points[0]);const start=performance.now(),duration=950;
   function animateFrame(stamp){
    if(!cameraNavEnabled)return;
    const u=L.clamp((stamp-start)/duration,0,1),progress=u*(points.length-1),index=Math.min(points.length-2,Math.floor(progress));
    const pos=L.lerp(points[index],points[index+1],progress-index);
    cameraSetEye(pos);cameraStatus();
    if(u<1)cameraTween=requestAnimationFrame(animateFrame);else{cameraTween=0;cameraDrawOrigin=cameraFocus.slice();}
   }
   cameraTween=requestAnimationFrame(animateFrame);return true;
  }
  cameraAction('🚪 Sisään','🚪 Enter',()=>cameraDoor(true));
  cameraAction('↩ Ulos','↩ Exit',()=>cameraDoor(false));
  cameraAction('↑ Eteen','↑ Forward',()=>cameraMove(.12,0));
  cameraAction('↓ Taakse','↓ Back',()=>cameraMove(-.12,0));
  cameraAction('← Sivulle','← Strafe',()=>cameraMove(0,-.12));
  cameraAction('Sivulle →','Strafe →',()=>cameraMove(0,.12));
  cameraAction('Piirrä','Draw',()=>cameraEnable(false));
  cameraBtn.onclick=()=>cameraEnable(!cameraNavEnabled);
  /* D16E: altitude through the existing physical XYZ camera. */
function d16eVerticalCamera(step){
 if(!cameraNavEnabled||!cameraTravelActive||!Number.isFinite(step)||Math.abs(step)>.30)return false;
 const L=cameraLib(),eye=cameraEye(),tent=cameraTent();
 if(!L?.valid?.(eye))return false;
 if(document.body.classList.contains('astral-d16d-present')&&window.AstralViewModesD14A?.mode?.()==='free'){const dest=eye.slice();dest[1]+=step;cameraStopTween();return cameraSetEye(dest);}
 let low=-5,high=9;
 if(tent&&L.inside(tent,eye)){
  low=tent.center[1]+.18;
  high=tent.center[1]+Math.min(.78,tent.eave-.08);
 }
 const dest=eye.slice();dest[1]=L.clamp(eye[1]+step,low,high);
 if(Math.abs(dest[1]-eye[1])<.0001)return false;
 if(tent&&!L.passage(tent,eye,dest,window.AstralTentD08c1?.state?.().opened).ok)return false;
 cameraStopTween();return cameraSetEye(dest);
}
 // R7: a single free-camera input owner while viewing the UFO. The opening
 // pose is set once; no per-frame camera recentering and no second canvas.
 let r7UfoCamera=false,r7GestureCount=0;
 const r7Touches=new Map();
 function r7CameraActive(){
  return r7UfoCamera&&active&&cameraNavEnabled&&cameraTravelActive&&
   window.AstralViewModesD14A?.mode?.()==='free'&&!window.AstralUfoD17A?.cameraFollowStatus?.().following;
 }
 function r7CameraTarget(e){return e.target===canvas||e.target?.id==='k04w-canvas';}
 function r7Consume(e){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();}
 function r7CameraStatus(){return{enabled:r7UfoCamera,free:r7CameraActive(),gestures:r7GestureCount,yaw,pitch,focus:cameraFocus.slice(),distance:cameraDistance,eye:cameraEye()};}
 function r7Orbit(dx,dy){
  yaw+=dx*.009;pitch=Math.max(-1.35,Math.min(1.35,pitch+dy*.008));
  cameraEyePosition=cameraLib().eye(cameraFocus,yaw,pitch,cameraDistance);
 }
 function r7Pair(dx,dy,ratio){
  if(!Number.isFinite(ratio)||ratio<=0)return false;
  const rect=canvas.getBoundingClientRect(),unit=cameraDistance/(3.2*Math.max(.15,zoom)*Math.max(1,rect.height)/2);
  const right=[Math.cos(yaw),0,Math.sin(yaw)],up=[Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)];
  cameraFocus=cameraFocus.map((v,i)=>v+(-right[i]*dx+up[i]*dy)*unit);
  cameraDistance=Math.max(.25,Math.min(250,cameraDistance/ratio));
  cameraEyePosition=cameraLib().eye(cameraFocus,yaw,pitch,cameraDistance);
  return true;
 }
 // Window capture precedes legacy group/magnet handlers on the same canvas.
 // Buttons and drawers do not match r7CameraTarget and keep normal behavior.
 window.addEventListener('pointerdown',e=>{
  if(!r7CameraActive()||!r7CameraTarget(e)||e.button>0)return;
  r7Consume(e);cameraStopTween();r7Touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  try{canvas.setPointerCapture(e.pointerId)}catch(_){}
 },{capture:true,passive:false});
 window.addEventListener('pointermove',e=>{
  if(!r7Touches.has(e.pointerId))return;
  if(!r7CameraActive()){r7Touches.clear();return;}
  r7Consume(e);
  const before=[...r7Touches.values()],old=r7Touches.get(e.pointerId);
  r7Touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const after=[...r7Touches.values()];
  if(after.length===1)r7Orbit(e.clientX-old.x,e.clientY-old.y);
  else if(after.length===2){
   const dist=p=>Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
   r7Pair((after[0].x+after[1].x-before[0].x-before[1].x)/2,(after[0].y+after[1].y-before[0].y-before[1].y)/2,Math.max(.75,Math.min(1.33,dist(after)/Math.max(1,dist(before)))));
  }
  r7GestureCount++;cameraStatus();schedule();
 },{capture:true,passive:false});
 function r7End(e){if(!r7Touches.has(e.pointerId))return;r7Consume(e);r7Touches.delete(e.pointerId);}
 for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,r7End,{capture:true,passive:false});
 window.addEventListener('wheel',e=>{if(!r7CameraActive()||!r7CameraTarget(e))return;r7Consume(e);r7Pair(0,0,e.deltaY>0?.92:1.08);r7GestureCount++;schedule();},{capture:true,passive:false});
 window.AstralCameraControlsD08e=Object.freeze({version:'R7',ufoFreeStatus:r7CameraStatus,frameUfo:(points)=>{
   if(!Array.isArray(points)||!points.length||!points.every(p=>cameraLib()?.valid(p)))return false;
   d10ReleaseCamera();cameraEnable(true);cameraStopTween();
   const lo=[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),hi=[0,1,2].map(i=>Math.max(...points.map(p=>p[i])));
   cameraFocus=lo.map((v,i)=>(v+hi[i])/2);yaw=-.32;pitch=.30;zoom=1;
   const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return false;
   cameraDistance=Math.max(3.6,Math.hypot(...hi.map((v,i)=>v-lo[i]))*.8);
   for(let i=0;i<40;i++){const qs=points.map(projectEndpoint);if(qs.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)&&Math.abs(2*(q.x-r.left)/r.width-1)<=.78&&Math.abs(2*(q.y-r.top)/r.height-1)<=.66))break;cameraDistance*=1.18;}
   cameraTravelActive=true;cameraEyePosition=cameraLib().eye(cameraFocus,yaw,pitch,cameraDistance);
   r7UfoCamera=true;r7Touches.clear();r7GestureCount=0;canvas.style.touchAction='none';
   cameraStatus();buildGeometry();schedule();return true;
 },enable:cameraEnable,enter:()=>cameraDoor(true),exit:()=>cameraDoor(false),move:cameraMove,vertical:d16eVerticalCamera,
   reset:()=>{cameraResetState();yaw=-.12;pitch=-.16;zoom=1;buildGeometry();schedule();},
   status:()=>({navigation:cameraNavEnabled,travel:cameraTravelActive,eye:cameraEye(),focus:cameraFocus.slice(),distance:cameraDistance,
      tent:cameraTent()?cameraLib().status(cameraTent(),cameraEye()):'none'})});

  // D10: keep real 3D viewpoint in the existing WebGL camera.
  let d10SavedCamera=null;
  function d10FollowCamera(pov){
   if(window.AstralTerrainD14C?.active?.())return true;
   if(window.AstralViewModesD14A?.hasOverride?.() && !(pov?.allowFreeMode===true && window.AstralViewModesD14A?.mode?.()==='free'))return true;
   const L=cameraLib();
   if(!L?.valid?.(pov?.eye)||!Number.isFinite(pov.yaw)||!Number.isFinite(pov.pitch))return false;
   if(!d10SavedCamera)d10SavedCamera={
    focus:cameraFocus.slice(),distance:cameraDistance,yaw,pitch,zoom,
    travel:cameraTravelActive,navigation:cameraNavEnabled,
    eye:cameraEyePosition?cameraEyePosition.slice():null,drawMode
   };
   cameraStopTween();
   yaw=pov.yaw;pitch=L.clamp(pov.pitch,-1.15,1.15);
   cameraDistance=.32;zoom=1.05;cameraTravelActive=true;cameraNavEnabled=false;
   cameraEyePosition=pov.eye.slice();cameraSyncFocus();
   drawMode='turn';cameraBar.hidden=true;cameraBar.style.display='none';
   cameraBtn.setAttribute('aria-pressed','false');
   return true;
  }
  function d10ReleaseCamera(){
   if(!d10SavedCamera)return false;
   const p=d10SavedCamera;d10SavedCamera=null;
   cameraFocus=p.focus;cameraDistance=p.distance;yaw=p.yaw;pitch=p.pitch;zoom=p.zoom;
   cameraTravelActive=p.travel;cameraNavEnabled=p.navigation;
   cameraEyePosition=p.eye;drawMode=p.drawMode;
   cameraBar.hidden=!cameraNavEnabled;cameraBar.style.display=cameraNavEnabled?'flex':'none';
   cameraBtn.setAttribute('aria-pressed',String(cameraNavEnabled));
   schedule();return true;
  }
  window.AstralRiderCameraD10=Object.freeze({
   follow:d10FollowCamera,release:d10ReleaseCamera,
   status:()=>({lockedToHead:!!d10SavedCamera,eye:cameraEye()})
  });
/* D14c — Native Astral camera projection for terrain plan and sculpt modes.
   No second canvas, scene, clock, physics, or plane-specific saved points. */
let d14cTerrainCameraSaved=null,d14cTerrainTop=false;
function d14cTerrainCapture(){
 return{yaw,pitch,zoom,focus:cameraFocus.slice(),distance:cameraDistance,
  travel:cameraTravelActive,eye:cameraEyePosition?cameraEyePosition.slice():null,
  nav:cameraNavEnabled,drawMode,barHidden:cameraBar.hidden};
}
function d14cTerrainApply(s){
 yaw=s.yaw;pitch=s.pitch;zoom=s.zoom;cameraFocus=s.focus.slice();cameraDistance=s.distance;
 cameraTravelActive=s.travel;cameraEyePosition=s.eye?s.eye.slice():null;
 cameraNavEnabled=s.nav;drawMode=s.drawMode;
 cameraBar.hidden=s.barHidden;cameraBar.style.display=s.barHidden?'none':'flex';
 cameraBtn.setAttribute('aria-pressed',String(cameraNavEnabled));
 cameraBtn.textContent=cameraNavEnabled?(en?'📷 Camera ✓':'📷 Kamera ✓'):(en?'📷 Camera':'📷 Kamera');
 turn.textContent=drawMode==='turn'?(en?'Draw':'Piirrä'):(en?'Rotate':'Käännä');
 turn.setAttribute('aria-pressed',String(drawMode==='turn'));
}
function d14cTerrainEnter(mode){
 if(mode!=='2d'&&mode!=='3d')return false;
 if(!active||stage.dataset.view!=='3d')return false;
 if(!d14cTerrainCameraSaved)d14cTerrainCameraSaved=d14cTerrainCapture();
 const before=d14cTerrainCameraSaved;cameraStopTween();stopStroke();
 d14cTerrainApply(before);
 d14cTerrainTop=mode==='2d';
 drawMode='turn';turn.textContent=en?'Draw':'Piirrä';turn.setAttribute('aria-pressed','true');
 // Hide legacy camera menu when drawing terrain, but retain user's previous camera state.
 cameraNavEnabled=false;cameraBar.hidden=true;cameraBar.style.display='none';
 if(d14cTerrainTop){
  cameraTravelActive=false;cameraEyePosition=null;
  cameraFocus=[0,-.57,0];yaw=0;pitch=Math.PI/2-.0008;zoom=1;
  const r=canvas.getBoundingClientRect(),aspect=Math.max(.36,r.width/Math.max(1,r.height));
  cameraDistance=12/Math.min(1,aspect);
 }else{
  cameraTravelActive=false;cameraEyePosition=null;
  cameraFocus=[0,-.57,0];yaw=-.34;pitch=.67;zoom=1;cameraDistance=11;
 }
 buildGeometry();schedule();return true;
}
function d14cTerrainLeave(){
 if(!d14cTerrainCameraSaved)return false;
 const old=d14cTerrainCameraSaved;d14cTerrainCameraSaved=null;d14cTerrainTop=false;
 d14cTerrainApply(old);buildGeometry();schedule();return true;
}
function d14cTerrainRay(px,py){
 const r=canvas.getBoundingClientRect();
 if(!r.width||!r.height||!Number.isFinite(px)||!Number.isFinite(py))return null;
 const x=(2*(px-r.left)-r.width)/r.height/(3.2*zoom),y=(1-2*(py-r.top)/r.height)/(3.2*zoom);
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const inv=q=>[cy*q[0]+sy*sp*q[1]-sy*cp*q[2],cp*q[1]+sp*q[2],sy*q[0]-cy*sp*q[1]+cy*cp*q[2]];
 const origin=cameraEye(),direction=inv([x,y,-1]);
 if(!origin.every(Number.isFinite)||!direction.every(Number.isFinite))return null;
 return{origin,direction};
}
function d14cTerrainPick(px,py){
 const terrain=window.AstralTerrainD14B,ray=d14cTerrainRay(px,py);
 if(!terrain||!ray)return null;
 const {origin:o,direction:d}=ray;
 let low=0,high=70;
 for(let i=0;i<3;i++){
  const bounds=i===1?[-.99,1.37]:[-5,5];
  if(Math.abs(d[i])<1e-10){
   if(o[i]<bounds[0]||o[i]>bounds[1])return null;
   continue;
  }
  let lo=(bounds[0]-o[i])/d[i],hi=(bounds[1]-o[i])/d[i];
  if(lo>hi)[lo,hi]=[hi,lo];
  low=Math.max(low,lo);high=Math.min(high,hi);
 }
 if(high<=low)return null;
 let prior=null;
 const at=t=>{
  const x=o[0]+d[0]*t,z=o[2]+d[2]*t,y=o[1]+d[1]*t;
  const h=terrain.sample(x,z);
  return h===null||!Number.isFinite(h)?null:{t,x,z,side:y-h};
 };
 const n=88;
 for(let i=0;i<=n;i++){
  const v=at(low+(high-low)*i/n);
  if(!v){prior=null;continue}
  if(prior&&prior.side>=0&&v.side<=0){
   let a=prior.t,b=v.t;
   for(let j=0;j<10;j++){
    const mid=(a+b)/2,m=at(mid);
    if(!m)break;
    if(m.side>0)a=mid;else b=mid;
   }
   const hit=at((a+b)/2);
   return hit?[hit.x,hit.z]:null;
  }
  prior=v;
 }
 return null;
}
function d14cTerrainGesture(dx,dy,scale,mode){
 if(!d14cTerrainCameraSaved||!Number.isFinite(scale))return false;
 zoom=Math.max(.55,Math.min(2.4,zoom*scale));
 if(mode==='2d'){
  const r=canvas.getBoundingClientRect(),unit=cameraDistance/(3.2*zoom*Math.max(1,r.height)/2);
  cameraFocus[0]-=dx*unit;cameraFocus[2]+=dy*unit;
  cameraFocus[0]=Math.max(-3.5,Math.min(3.5,cameraFocus[0]));
  cameraFocus[2]=Math.max(-3.5,Math.min(3.5,cameraFocus[2]));
 }else{
  yaw+=dx*.006;
  pitch=Math.max(-1.4,Math.min(1.4,pitch+dy*.005));
  cameraSyncFocus();
 }
 schedule();return true;
}
window.AstralTerrainNativeD14C=Object.freeze({
 enter:d14cTerrainEnter,leave:d14cTerrainLeave,pick:d14cTerrainPick,gesture:d14cTerrainGesture,
 active:()=>!!d14cTerrainCameraSaved,view:()=>d14cTerrainTop?'2d':'3d',
 camera:()=>({yaw,pitch,zoom,focus:cameraFocus.slice(),distance:cameraDistance})
});


/* ASTRAL D14a · ONE editable camera / ONE existing WebGL canvas / ONE scene clock.
   Live actor eye-follow and head-level POV, never a separate camera renderer.
   Default D10 legacy camera remains until the designer explicitly chooses a mode. */
const d14AngleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const d14Is3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const d14Centroid=parts=>{
 let n=0,sum=[0,0,0];for(const part of parts||[])for(const q of part?.points||[]){
  if(!d14Is3(q))continue;n++;for(let j=0;j<3;j++)sum[j]+=q[j];
 }return n?sum.map(v=>v/n):null;
};
const d14HeadPart=p=>/pää|head|kallo|skull|kasvot|face/i.test((p?.name||'')+' '+(p?.sourceId||''))&&
 !/kaula|neck|korva|ear/i.test((p?.name||'')+' '+(p?.sourceId||''));
const d14MuzzlePart=p=>/nokka|beak|kuono|muzzle|nose|turpa|snout|jaw|leuka/i.test((p?.name||'')+' '+(p?.sourceId||''));
function d14ExtractEyes(parts,prior=null){
 if(!Array.isArray(parts)||!parts.length)return null;
 const headParts=parts.filter(d14HeadPart);
 const head=d14Centroid(headParts);
 if(!head)return null; // No fabricated eye anchor for models without heads.
 const face=d14Centroid(parts.filter(d14MuzzlePart)),body=d14Centroid(parts);
 let forward=face?face.map((v,i)=>v-head[i]):body?[head[0]-body[0],0,head[2]-body[2]]:[0,0,0];
 let len=Math.hypot(forward[0],forward[2]);
 if(len<.016&&prior?.head){
  forward=[head[0]-prior.head[0],0,head[2]-prior.head[2]];
  len=Math.hypot(forward[0],forward[2]);
 }
 if(len<.016){forward=[0,0,-1];len=1;}
 forward=[forward[0]/len,0,forward[2]/len];
 const ext=headParts.flatMap(p=>p.points||[]).filter(d14Is3);
 const radius=Math.max(.018,Math.min(.09,Math.max(...ext.map(p=>Math.hypot(p[0]-head[0],p[2]-head[2])),.035)*.65));
 const eye=head.map((v,i)=>v+forward[i]*radius);
 return{head,eye,forward,precision:face?'directional':'estimated'};
}
let d14CameraMode='legacy',d14Target='',d14UserYaw=0,d14UserPitch=0,d14Auto=null,d14PriorHead=null;
let d14Last={mode:'legacy',target:null,eye:null,time:null};
const d14CameraSelect=document.createElement('select');
d14CameraSelect.id='astral-eye-actor-d14a';
d14CameraSelect.setAttribute('aria-label',en?'Viewpoint actor':'Näkijähahmo');
d14CameraSelect.style.cssText='flex:0 0 112px;min-width:105px;max-width:150px;min-height:36px;padding:4px;border:1px solid #c7b18e;border-radius:7px;background:#21354c;color:#fff6e5;font:12px system-ui';
cameraBar.insertBefore(d14CameraSelect,cameraBar.firstChild);
function d14Entries(){
 const entries=window.AstralAnimator?.scene?.()?.entries||[];
 const bridge=window.AstralAnimationBridge;
 // Every animation entry is a selectable native 3D group, including untagged rabbits and cats.
 // Hide inanimate props, but keep spectators, pigeons, generic groups and new character types.
 return entries.filter(e=>e?.id&&bridge?.resolve?.(e.id)
  &&!['hat','prop','fire','particle','stage','tent'].includes(String(e.assetTag||'').toLowerCase())
  &&!['hat','house','prop','tent'].includes(String(e.cityRole||'').toLowerCase())
  &&bridge.resolve(e.id)?.name!=='Taikurin ovi');
}
function d14Label(e){
 if(e.assetTag==='pigeon')return(en?'Pigeon ':'Kyyhky ')+(Number(e.pigeonIndex)+1);
 if(e.assetTag==='audience')return(en?'Spectator ':'Katsoja ')+(Number(e.audienceIndex)+1);
 if(e.assetTag==='rabbit')return en?'Rabbit':'Jänö';
 if(e.assetTag==='magician')return en?'Magician':'Taikuri';
 if(e.assetTag==='cat'||/cat|kissa/i.test((e.libraryModel||'')+' '+(e.name||'')+' '+(e.id||'')))return en?'Cat':'Kissa';
 if(e.cityRole==='dragon'||e.assetTag==='dragon'||String(e.id).startsWith('dragon:'))return en?'Dragon':'Lohikäärme';
 return String(e.name||window.AstralAnimationBridge?.resolve?.(e.id)?.name||e.id).slice(0,40);
}
function d16gAvailable(){
 const entries=d14Entries(),base=entries.map(d14Label),frequencies=new Map(),index=new Map();
 for(const label of base)frequencies.set(label,(frequencies.get(label)||0)+1);
 return entries.map((entry,i)=>{
  const label=base[i];index.set(label,(index.get(label)||0)+1);
  return {id:entry.id,label:frequencies.get(label)>1?label+' '+index.get(label):label};
 });
}
function d14UpdateChoices(){
 const actors=d14Entries(),old=d14CameraSelect.value||d14Target;
 d14CameraSelect.replaceChildren();
 const hint=document.createElement('option');hint.value='';hint.textContent=en?'Choose actor':'Valitse hahmo';d14CameraSelect.append(hint);
 for(const a of actors){
  const option=document.createElement('option');option.value=a.id;option.textContent=d16gAvailable().find(e=>e.id===a.id)?.label||d14Label(a);
  d14CameraSelect.append(option);
 }
 d14CameraSelect.value=actors.some(a=>a.id===old)?old:'';
 if(!d14CameraSelect.value&&actors.length)d14CameraSelect.value=actors[0].id;
 d14Target=d14CameraSelect.value;
 return actors.length;
}
d14CameraSelect.addEventListener('focus',d14UpdateChoices);
d14CameraSelect.addEventListener('change',()=>{
 d14Target=d14CameraSelect.value;d14PriorHead=null;d14Auto=null;d14UserYaw=0;d14UserPitch=0;
 if(d14Target&&d14CameraMode==='free')d14CameraSetMode('follow');
});
const d14ModeButtons={},d14ExistingFirst=cameraBar.children[1]||null;
function d14CameraSetMode(mode){
 if(!['free','follow','eyes'].includes(mode))return false;
 // D17O: native spectator mode takes precedence; never silently recapture the camera.
 if(window.AstralUfoD17A?.cameraFollowStatus?.().following)window.AstralUfoD17A.setCameraFollow(false);
 if(mode!=='free')window.AstralSpectator4FreeD15D?.release?.();
 d14CameraMode=mode;d14PriorHead=null;d14Auto=null;d14UserYaw=0;d14UserPitch=0;
 if(d14CameraMode!=='free'&&!d14Target)d14UpdateChoices();
 if(d14CameraMode!=='free'&&!d14Target){cameraHint.textContent=en?'Add a character':'Lisää ensin hahmo';return false;}
 d10ReleaseCamera();
 cameraEnable(true); // Reuses native gestures, physical 3D camera and existing drawer.
 for(const [k,b] of Object.entries(d14ModeButtons))b.setAttribute('aria-pressed',String(k===mode));
 d14Last={mode,target:d14Target,eye:null,time:null};
 return true;
}
for(const [mode,fi,english] of [
 ['free','Vapaa','Free'],['follow','Seuraa','Follow'],['eyes','Silmistä','Eyes']]){
 const b=cameraAction(fi,english,()=>d14CameraSetMode(mode));
 if(d14ExistingFirst)cameraBar.insertBefore(b,d14ExistingFirst);
 b.setAttribute('aria-pressed','false');d14ModeButtons[mode]=b;
}
const d14EyeOpen=document.createElement('button');
d14EyeOpen.id='astral-eye-toggle-d14a';d14EyeOpen.type='button';
d14EyeOpen.textContent='👁';
d14EyeOpen.title=en?'View from anyone’s eyes':'Näkymä minkä tahansa hahmon silmistä';
d14EyeOpen.setAttribute('aria-label',d14EyeOpen.title);
d14EyeOpen.style.cssText='min-width:36px;min-height:35px;padding:5px 7px;font:18px system-ui;border-radius:7px;touch-action:manipulation';
toolbar.insertBefore(d14EyeOpen,cameraBtn.nextSibling);
d14EyeOpen.addEventListener('click',()=>{
 d14UpdateChoices();
 if(!['free','follow','eyes'].includes(d14CameraMode))d14CameraSetMode('free');
 else cameraEnable(true);
 cameraBar.scrollLeft=0;
});
/* D16G: frame the moving group using actual animation-frame XYZ geometry. */
function d16gFollowGroup(entries,getParts,time){
 const animated=new Set(d14Entries().map(e=>e.id));
 const centers=[];
 for(const entry of entries){
  if(!animated.has(entry?.id))continue;
  const parts=getParts(entry.id);
  const center=d14Centroid(parts);
  if(d14Is3(center))centers.push(center);
 }
 if(!centers.length)return false;
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const c of centers)for(let i=0;i<3;i++){min[i]=Math.min(min[i],c[i]);max[i]=Math.max(max[i],c[i]);}
 const mid=min.map((v,i)=>(v+max[i])*.5);
 const radius=Math.max(...centers.map(p=>Math.hypot(...p.map((x,i)=>x-mid[i]))),.4);
 const needed=Math.max(2.25,Math.min(36,2.2+radius*2.8));
 const previous=d14Auto?.group?d14Auto:null;
 const ease=.23;
 const center=previous?previous.center.map((v,i)=>v+(mid[i]-v)*ease):mid;
 const range=previous?previous.range+(needed-previous.range)*ease:needed;
 const lib=cameraLib();
 if(!lib?.eye)return false;
 const eye=lib.eye(center,yaw,pitch,range);
 if(!d14Is3(eye))return false;
 cameraDistance=range;
 cameraTravelActive=true;
 cameraEyePosition=eye.slice();
 cameraFocus=center.slice();
 d14Auto={group:true,center:center.slice(),range};
 d14PriorHead=null;
 d14Last={mode:'follow',target:'__all__',eye:eye.slice(),time,precision:'group-bounds',members:centers.length};
 cameraStatus();schedule();return true;
}
function d14CameraOnFrame(entries,getParts,time){
 if(window.AstralTerrainD14C?.active?.())return false;
 if(d14CameraMode!=='eyes'&&d14CameraMode!=='follow')return false;
 if(!Number.isFinite(time)||!Array.isArray(entries)||typeof getParts!=='function')return false;
 if(d14Target==='__all__')return d16gFollowGroup(entries,getParts,time);
 const target=entries.find(e=>e?.id===d14Target);
 if(!target)return false;
 const parts=getParts(target.id);
 const current=d14ExtractEyes(parts,d14PriorHead)||(()=>{
  const center=d14Centroid(parts);
  return d14Is3(center)?{head:center,eye:center.map((v,i)=>v+(i===1?.16:i===2?.08:0)),forward:[0,0,-1],precision:'group-center'}:null;
 })();
 if(!current)return false;
 const old=d14Auto;
 if(old){
  d14UserYaw=Math.max(-Math.PI,Math.min(Math.PI,d14UserYaw+d14AngleDelta(yaw,old.yaw)));
  d14UserPitch=Math.max(-.8,Math.min(.8,d14UserPitch+pitch-old.pitch));
 }
 const from=current.eye,to=current.eye.map((v,i)=>v+current.forward[i]*2);
 const aligned=cameraLib()?.lookAt?.(from,to);
 if(!aligned)return false;
 yaw=aligned.yaw+d14UserYaw;
 pitch=Math.max(-1.15,Math.min(1.15,aligned.pitch+d14UserPitch));
 d14Auto={yaw,pitch};
 // Head level is a geometric estimate unless a source head/eye anchor exists.
 const pos=d14CameraMode==='eyes'?from:
  from.map((v,i)=>v-current.forward[i]*.46+(i===1?.13:0));
 cameraDistance=d14CameraMode==='eyes'?.26:.85;
 cameraTravelActive=true;cameraEyePosition=pos.slice();
 cameraFocus=cameraLib().focusFromEye(pos,yaw,pitch,cameraDistance);
 d14PriorHead={head:current.head.slice()};
 d14Last={mode:d14CameraMode,target:target.id,eye:pos.slice(),time,precision:current.precision};
 cameraStatus();schedule();
 return true;
}
window.AstralViewModesD14A=Object.freeze({
 version:'D14a',hasOverride:()=>d14CameraMode!=='legacy',
 mode:()=>d14CameraMode,setMode:d14CameraSetMode,choose:id=>{
  d14UpdateChoices();
  if(id==='__all__'&&d14Entries().length){d14Target=id;d14PriorHead=null;d14Auto=null;return true;}
  if(!d14Entries().some(e=>e.id===id))return false;
  d14Target=id;d14CameraSelect.value=id;d14PriorHead=null;return true;
 },onFrame:d14CameraOnFrame,extractEyes:d14ExtractEyes,
 status:()=>({...d14Last,mode:d14CameraMode,available:d16gAvailable(),groupAvailable:d14Entries().length>0})
});

/* Astral D14f · discoverable rabbit hole + one-clock, one-canvas viewer camera.
   Existing D14a eye anchors and D08f/D14d excavated geometry only. */
const d14fPanel=document.createElement('div');
d14fPanel.id='astral-rabbit-eye-finder-d14f';
d14fPanel.style.cssText='position:absolute;top:10px;right:9px;z-index:88;max-width:min(300px,calc(100vw - 24px));font:12px system-ui;pointer-events:auto;color:#fff6dc';
const d14fButton=document.createElement('button');d14fButton.type='button';d14fButton.id='astral-viewer-quick-d14f';
d14fButton.textContent=en?'👁 Eyes / hole':'👁 Silmät / kolo';
d14fButton.style.cssText='min-height:40px;background:#183754;border:1px solid #d7bd89;border-radius:10px;padding:7px 12px;color:#fff7de;font:600 12px system-ui;float:right;touch-action:manipulation';
d14fButton.setAttribute('aria-expanded','false');d14fPanel.append(d14fButton);
const d14fDrawer=document.createElement('div');d14fDrawer.hidden=true;
d14fDrawer.style.cssText='clear:both;background:rgba(9,30,45,.96);border:1px solid #af9d70;border-radius:10px;padding:9px;box-shadow:0 5px 18px #0008;margin-top:4px;max-height:230px;overflow:auto';
const d14fTitle=document.createElement('strong');d14fTitle.textContent=en?'Find and follow':'Etsi ja seuraa';d14fDrawer.append(d14fTitle);
const d14fHint=document.createElement('p');d14fHint.id='astral-rabbit-eye-status-d14f';
d14fHint.style.cssText='font:12px system-ui;margin:6px 0;line-height:1.35';d14fHint.setAttribute('role','status');d14fHint.setAttribute('aria-live','polite');
d14fHint.textContent=en?'Find the rabbit hole, or choose eyes of a moving character.':'Etsi jänön kolo tai seuraa liikkuvan hahmon silmiä.';
d14fDrawer.append(d14fHint);
function d14fRow(){const row=document.createElement('div');row.style.cssText='display:flex;gap:5px;flex-wrap:wrap;margin:4px 0';d14fDrawer.append(row);return row;}
function d14fAction(target,label,fn){
 const b=document.createElement('button');b.type='button';b.textContent=label;
 b.style.cssText='min-height:40px;flex:1 1 auto;padding:7px 9px;border-radius:7px;border:1px solid #9dacb4;background:#25445b;color:#f9f4e7;font:600 12px system-ui;touch-action:manipulation';
 b.addEventListener('click',fn);target.append(b);return b;
}
const d14fFirst=d14fRow();
const d14fFind=d14fAction(d14fFirst,en?'🐇 Find hole':'🐇 Näytä kolo',()=>{
 const result=window.AstralAnimator?.inspectRabbitHole?.();
 if(!result?.ok){d14fHint.textContent=result?.error||(en?'No rabbit digging scene. Open the circus first.':'Jänön kaivamiskohtausta ei löydy. Avaa ensin sirkus.');return;}
 if(!d14fFocusHole(result.mouth)){d14fHint.textContent=en?'Hole found but camera could not focus.':'Kolo löytyi, mutta kamera ei pystynyt kohdistamaan.';return;}
 d14fHint.textContent=en?'Hole found. You can orbit or switch to rabbit eyes.':'Kolo löytyi. Voit kiertää kameraa tai vaihtaa pupun silmiin.';
 d14fDrawer.hidden=true;d14fButton.setAttribute('aria-expanded','false');
});
const d14fRabbitEye=d14fAction(d14fFirst,en?'👁 Rabbit eyes':'👁 Pupun silmät',()=>{
 const actor=window.AstralViewModesD14A?.status?.().available.find(a=>/^Pupu$|^Rabbit$/i.test(a.label));
 if(!actor){d14fHint.textContent=en?'Rabbit is not in the current scene.':'Pupu ei ole nykyisessä kohtauksessa.';return;}
 d14fSelectViewer(actor.id,'eyes');
});
const d14fSelect=document.createElement('select');d14fSelect.id='astral-viewer-select-d14f';
d14fSelect.setAttribute('aria-label',en?'Character to follow':'Seurattava hahmo');
d14fSelect.style.cssText='box-sizing:border-box;width:100%;min-height:39px;margin:6px 0;background:#182b41;color:#fff7e0;border:1px solid #c1af8e;border-radius:7px;padding:4px;font:12px system-ui';
d14fDrawer.append(d14fSelect);
function d14fChoices(){
 const old=d14fSelect.value,available=window.AstralViewModesD14A?.status?.().available||[];
 d14fSelect.replaceChildren();
 const option=document.createElement('option');option.value='';option.textContent=en?'Choose character':'Valitse hahmo';d14fSelect.append(option);
 for(const item of available){
  const opt=document.createElement('option');opt.value=item.id;opt.textContent='👁 '+item.label;d14fSelect.append(opt);
 }
 d14fSelect.value=available.some(a=>a.id===old)?old:'';
 return available;
}
function d14fSelectViewer(id,mode='eyes'){
 const viewer=window.AstralViewModesD14A,available=viewer?.status?.().available||[];
 const choice=available.find(a=>a.id===id);
 if(!choice||!viewer?.choose?.(id)||!viewer?.setMode?.(mode)){
  d14fHint.textContent=en?'Choose a character from the list.':'Valitse ensin hahmo listalta.';return false;
 }
 const sc=window.AstralAnimator?.scene?.();
 if(sc?.enabled&&!sc.playing)window.AstralAnimator?.previewAt?.(sc.time);
 d14fHint.textContent=(en?'Following ':'Seurataan ')+choice.label+(mode==='eyes'?' · '+(en?'Eyes':'Silmistä'):' · '+(en?'Follow':'Seuraa'));
 d14fSelect.value=id;d14fDrawer.hidden=true;d14fButton.setAttribute('aria-expanded','false');
 return true;
}
const d14fModes=d14fRow();
d14fAction(d14fModes,en?'Eyes':'Silmistä',()=>d14fSelectViewer(d14fSelect.value,'eyes'));
d14fAction(d14fModes,en?'Follow':'Seuraa',()=>d14fSelectViewer(d14fSelect.value,'follow'));
d14fAction(d14fModes,en?'Free':'Vapaa',()=>{
 window.AstralViewModesD14A?.setMode?.('free');
 d14fDrawer.hidden=true;d14fButton.setAttribute('aria-expanded','false');
});
d14fPanel.append(d14fDrawer);
d14fButton.addEventListener('click',()=>{
 const show=d14fDrawer.hidden;
 d14fDrawer.hidden=!show;d14fButton.setAttribute('aria-expanded',String(show));
 if(show)d14fChoices();
});
for(const event of ['pointerdown','pointermove','pointerup','wheel','touchstart','touchmove'])
 d14fPanel.addEventListener(event,e=>e.stopPropagation());
wrap.append(d14fPanel);
let d14fHoleBeacon=false;
function d14fFocusHole(m){
 if(!Array.isArray(m)||m.length!==3||!m.every(Number.isFinite))return false;
 const viewer=window.AstralViewModesD14A;
 viewer?.setMode?.('free'); // stop native D10 rider camera overriding manual inspection
 cameraEnable(true);cameraStopTween();
 const eye=[m[0]+.48,m[1]+.69,m[2]+.86];
 const target=[m[0],m[1]-.07,m[2]];
 const orientation=cameraLib()?.lookAt?.(eye,target);
 if(!orientation||!Number.isFinite(orientation.yaw)||!Number.isFinite(orientation.pitch))return false;
 yaw=orientation.yaw;pitch=orientation.pitch;zoom=1.2;cameraDistance=.76;
 cameraTravelActive=true;cameraEyePosition=eye.slice();
 cameraFocus=cameraLib().focusFromEye(eye,yaw,pitch,cameraDistance);
 d14fHoleBeacon=true;cameraStatus();schedule();return true;
}
function d14fBeacons(){
 if(!d14fHoleBeacon)return[];
 const hole=window.AstralTerrainD14B?.holeState?.(),m=window.AstralRabbitTunnelD08f?.mouth?.();
 if(!hole||!m||!m.every(Number.isFinite))return[];
 const rings=[],N=28,r=Math.max(.11,hole.radius+.085),y=m[1]+.045;
 const c=[.98,.73,.23];
 for(let i=0;i<N;i++){
  const a=2*Math.PI*i/N,b=2*Math.PI*(i+1)/N;
  const p=(angle,R)=>[m[0]+R*Math.cos(angle),y,m[2]+R*Math.sin(angle)];
  rings.push({v:[p(a,r),p(b,r),p(a,r+.018)],c});
  rings.push({v:[p(a,r+.018),p(b,r),p(b,r+.018)],c});
 }
 return rings;
}
window.AstralRabbitViewD14F=Object.freeze({
 version:'D14f',focusHole:d14fFocusHole,selectViewer:d14fSelectViewer,
 beacons:d14fBeacons,open:()=>{d14fDrawer.hidden=false;d14fButton.setAttribute('aria-expanded','true');d14fChoices();},
 status:()=>({active:d14fHoleBeacon,view:window.AstralViewModesD14A?.status?.(),hole:window.AstralTerrainD14B?.holeState?.()})
});



/* ASTRAL D15d — spectator 4 independent free camera, existing one native 02CZ camera.
 * No additional renderer, clock, fake spectator or mutation of other actors.
 * Explicit opt-in adds missing fourth audience actor in original animator.
 * The independent eye stays manual for timeline seek, rewind and playback.
 */
let d15dFreeCamera=false,d15dActorId=null,d15dSafeEye=null,d15dEnteredTime=null;
function d15dEligible(){
 return active&&stage.dataset.view==='3d'&&!window.AstralBasementD15A?.active?.()&&
  !window.AstralMagicHouseD15B?.active?.()&&!window.AstralTerrainD14C?.active?.()&&
  n3Mode==='off'&&!!cameraLib();
}
function d15dSpectator4Start(){
 if(!d15dEligible()){
  d14fHint.textContent=en?'Open the 3D circus and finish other tools first.':
   'Avaa 3D-sirkus ja sulje keskeneräiset muut työkalut.';
  return false;
 }
 const animator=window.AstralAnimator,scene=animator?.scene?.(),
  circus=scene?.circus;
 if(!scene?.enabled||!circus){
  d14fHint.textContent=en?'Open a circus show before choosing Spectator 4.':
   'Avaa ensin sirkusesitys, jotta katsoja 4 voidaan sijoittaa.';
  return false;
 }
 const id=animator?.ensureSpectator4?.();
 const next=animator?.scene?.(),e=next?.entries?.find(q=>q.id===id&&q.assetTag==='audience'&&Number(q.audienceIndex)===3);
 if(!e){
  d14fHint.textContent=en?'Could not add Spectator 4: check the 12-actor scene limit.':
   'Katsojaa 4 ei voitu lisätä: tarkista kohtauksen 12 hahmon raja.';
  return false;
 }
 const at=window.AstralCircusShowD08d?.audiencePosition?.(circus,3);
 if(!cameraLib()?.valid?.(at))return false;
 const eye=[at[0],at[1]+.33,at[2]],
   target=[circus.center[0],circus.center[1]+Math.min(.54,circus.eave*.65),circus.center[2]];
 const heading=cameraLib().lookAt(eye,target);
 if(!heading||!Number.isFinite(heading.yaw)||!Number.isFinite(heading.pitch))return false;
 // Releases rider/actor-follow ownership BEFORE installing a stable manual pose.
 if(!d14CameraSetMode('free'))return false;
 cameraStopTween();
 d15dActorId=id;d15dFreeCamera=true;d15dSafeEye=eye.slice();
 d15dEnteredTime=next.time;
 yaw=heading.yaw;pitch=heading.pitch;zoom=1;cameraDistance=.32;
 cameraTravelActive=true;
 cameraEyePosition=eye.slice();
 cameraFocus=cameraLib().focusFromEye(eye,yaw,pitch,cameraDistance);
 cameraDrawOrigin=cameraFocus.slice();
 d14Last={mode:'free',target:id,eye:eye.slice(),time:next.time,precision:'spectator-eye-start'};
 cameraStatus();schedule();
 // No previewAt or timeline seek here: playback continues uninterrupted.
 d14fHint.textContent=en?'Spectator 4: independent free camera. One finger: look. Two: move. Pinch: forward/back.':
  'Katsoja 4: vapaa kamera. Yksi sormi katsoo, kaksi siirtää, nipistys vie eteen/taakse.';
 d14fDrawer.hidden=true;d14fButton.setAttribute('aria-expanded','false');
 return true;
}
function d15dIsActive(){
 return d15dFreeCamera&&cameraNavEnabled&&cameraTravelActive&&d14CameraMode==='free'&&active&&!window.AstralArchitectD14N?.enabled?.();
}
function d15dPan(dx,dy){
 if(!d15dIsActive()||!Number.isFinite(dx)||!Number.isFinite(dy))return false;
 // Two-finger center drag is movement, never an unbounded camera teleport.
 // Existing D08e cameraMove retains real tent door/wall crossing checks.
 const forward=Math.max(-.15,Math.min(.15,-dy*.0032)),
  right=Math.max(-.15,Math.min(.15,dx*.0032));
 if(Math.abs(forward)+Math.abs(right)<.0002)return false;
 return cameraMove(forward,right);
}
function d15dVertical(step){
 if(!d15dIsActive()||!Number.isFinite(step)||Math.abs(step)>.4)return false;
 const L=cameraLib(),eye=cameraEye(),tent=cameraTent();
 if(!L?.valid?.(eye))return false;
 let low=-1.65,high=2.7;
 if(tent&&L.inside(tent,eye)){
  low=tent.center[1]+.18;
  high=tent.center[1]+Math.min(.78,tent.eave-.08);
 }
 const dest=eye.slice();dest[1]=L.clamp(dest[1]+step,low,high);
 if(Math.abs(dest[1]-eye[1])<.001)return false;
 if(tent&&!L.passage(tent,eye,dest,window.AstralTentD08c1?.state?.().opened).ok)return false;
 cameraStopTween();return cameraSetEye(dest);
}
function d15dRelease(){d15dFreeCamera=false;d15dActorId=null;d15dEnteredTime=null;return true}
const d15dDrawerRow=d14fRow();
d14fAction(d15dDrawerRow,en?'👁 4 · Free walk':'👁 Katsoja 4 · Vapaa kamera',d15dSpectator4Start);
const d15dReturn=d14fAction(d15dDrawerRow,en?'↺ Reset viewer 4':'↺ Palauta katsoja 4',d15dSpectator4Start);
d15dReturn.title=en?'Restore a safe view without resetting animation time':'Palauta turvallinen näkymä muuttamatta animaatioaikaa';
cameraAction('⤒ Ylös','⤒ Up',()=>d15dVertical(.08));
cameraAction('⤓ Alas','⤓ Down',()=>d15dVertical(-.08));
cameraAction('👁 4 · Palauta','👁 4 · Reset',d15dSpectator4Start);
window.AstralSpectator4FreeD15D=Object.freeze({
 version:'D15d',start:d15dSpectator4Start,reset:d15dSpectator4Start,
 pan:d15dPan,vertical:d15dVertical,release:d15dRelease,
 active:d15dIsActive,status:()=>({
  active:d15dIsActive(),id:d15dActorId,entryTime:d15dEnteredTime,
  eye:cameraEye(),safeEye:d15dSafeEye?.slice()||null,
  animation:window.AstralAnimator?.scene?.()?.time??null,
  playing:window.AstralAnimator?.scene?.()?.playing??null,
  nav:cameraNavEnabled,mode:d14CameraMode
 })
});


/* ASTRAL D14n — Architecture camera presets, pan and read-only rabbit-tunnel cutaway.
 * All camera mutations run inside original 02CZ closure. No new canvas or scene.
 * Existing camera gestures remain untouched until architect mode is explicitly enabled. */
let d14nMode=false,d14nSection=false,d14nView='3d';
const d14nPanel=document.createElement('div');
d14nPanel.id='astral-architect-panel-d14n';
d14nPanel.hidden=true;
d14nPanel.style.cssText='position:absolute;top:55px;left:9px;z-index:91;max-width:min(330px,calc(100% - 18px));max-height:65%;overflow:auto;border:1px solid #c8b88d;border-radius:10px;background:rgba(9,32,50,.97);padding:9px;color:#fff4da;font:12px system-ui;box-shadow:0 6px 14px #0007';
const d14nQuick=document.createElement('button');
d14nQuick.id='astral-architect-toggle-d14n';
d14nQuick.type='button';
d14nQuick.textContent=en?'🏗 Views':'🏗 Näkymät';
d14nQuick.setAttribute('aria-expanded','false');
d14nQuick.setAttribute('aria-label',en?'Architectural views and tunnel section':'Arkkitehdin näkymät ja tunnelin leikkaus');
d14nQuick.style.cssText='position:absolute;top:9px;left:9px;z-index:88;min-height:39px;background:#19415a;border:1px solid #d7bd89;border-radius:8px;padding:7px 10px;color:#fff3df;font:600 12px system-ui;touch-action:manipulation';
const d14nStyle=document.createElement('style');
d14nStyle.textContent='body:not(#astral-3d-active) #astral-architect-toggle-d14n,body:not(#astral-3d-active) #astral-architect-panel-d14n{display:none!important}';
document.head.append(d14nStyle);
const d14nHeading=document.createElement('strong');d14nHeading.textContent=en?'🏗 Building and tunnel':'🏗 Rakennus ja tunnelit';
const d14nHint=document.createElement('p');
d14nHint.id='astral-architect-status-d14n';
d14nHint.setAttribute('role','status');
d14nHint.style.cssText='margin:6px 0;font:12px system-ui;line-height:1.4;color:#f9e0aa';
const d14nRows=document.createElement('div');d14nRows.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px';
function d14nButton(fi,english,action){
 const b=document.createElement('button');b.type='button';
 b.textContent=en?english:fi;
 b.style.cssText='min-height:39px;white-space:normal;border-radius:7px;border:1px solid #89a3b3;background:#28485f;color:#fff4e0;font:600 12px system-ui;padding:5px;touch-action:manipulation';
 b.onclick=action;d14nRows.append(b);return b;
}
function d14nSay(fi,english){d14nHint.textContent=en?english:fi}
function d14nPresent(){
 d14nPanel.hidden=false;d14nQuick.setAttribute('aria-expanded','true');
 d14nSay('Kamera tarkastelee samoja XYZ-objekteja. Tunnelileikkaus ei muuta maastoa.',
   'Same XYZ objects, shared camera. Tunnel section does not edit terrain.');
}
function d14nClose(){d14nPanel.hidden=true;d14nQuick.setAttribute('aria-expanded','false')}
d14nQuick.onclick=()=>d14nPanel.hidden?d14nPresent():d14nClose();
function d14nPrepare(){
 if(!active||document.body.id!=='astral-3d-active'||!cameraLib())return false;
 if(window.AstralTerrainD14C?.active?.()||n3Mode!=='off')return false;
 window.AstralViewModesD14A?.setMode?.('free');
 cameraEnable(true);cameraStopTween();d14nMode=true;
 return true;
}
function d14nDirection(kind,focus=null){
 if(!['top','front','side','3d'].includes(kind)||!d14nPrepare())return false;
 if(focus&&(!Array.isArray(focus)||focus.length!==3||!focus.every(Number.isFinite)))return false;
 if(focus)cameraFocus=focus.slice();
 const angles={
  top:[0,1.555],front:[0,0],side:[Math.PI/2,0], '3d':[-.55,.62]
 };
 [yaw,pitch]=angles[kind];d14nView=kind;zoom=1;
 if(!(cameraDistance>.25&&cameraDistance<((window.AstralBasementD15A?.active?.()||window.AstralMagicHouseD15B?.active?.())?100:12)))cameraDistance=3.6;
 // Camera stays consistent with the same projection/pivot used by existing drawing tools.
 cameraTravelActive=true;cameraEyePosition=cameraLib().eye(cameraFocus,yaw,pitch,cameraDistance);
 cameraStatus();buildGeometry();schedule();
 d14nSay(
  kind==='top'?'Pohjanäkymä (perspektiivi; ortografinen tasokuva tulee D14o:ssa).':
  kind==='front'?'Julkisivu edestä (perspektiivi).':
  kind==='side'?'Sivujulkisivu (perspektiivi).':'Vapaa perspektiivinen 3D-näkymä.',
  kind==='top'?'Top view (perspective; orthographic arrives in D14o).':
  kind==='front'?'Front elevation (perspective).':
  kind==='side'?'Side elevation (perspective).':'Free perspective 3D view.');
 return true;
}
function d14nPan(dx,dy){
 if(!d14nMode||!cameraNavEnabled||!active||!Number.isFinite(dx)||!Number.isFinite(dy))return false;
 const rect=canvas.getBoundingClientRect();
 if(rect.height<1)return false;
 // Exactly the reciprocal of original 02CZ projection at the current target distance.
 const unit=cameraDistance/(1.6*zoom*rect.height);
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const shift=[
  (-cy*dx+sp*sy*dy)*unit,
  (cp*dy)*unit,
  (-sy*dx-sp*cy*dy)*unit
 ];
 if(!shift.every(Number.isFinite)||Math.hypot(...shift)>10)return false;
 cameraFocus=cameraFocus.map((p,i)=>p+shift[i]);
 if(cameraEyePosition)cameraEyePosition=cameraEyePosition.map((p,i)=>p+shift[i]);
 cameraDrawOrigin=cameraDrawOrigin.map((p,i)=>p+shift[i]);
 cameraStatus();schedule();
 return true;
}
function d14nSectionToggle(value){
 const next=!!value;
 if(next===d14nSection)return true;
 d14nSection=next;
 buildGeometry();schedule();
 return true;
}
function d14nTunnel(){
 if(window.AstralBasementD15A?.active?.()||window.AstralMagicHouseD15B?.active?.()){d14nSay('Sulje rakennusprojekti ennen pupun tunnelia.','Close current building project before rabbit tunnel.');return false;}
 if(!d14nPrepare())return false;
 // Existing D14f/ D08f uses the original global animation timeline and geometry.
 const a=window.AstralAnimator;
 const result=a?.inspectRabbitHole?.();
 const hole=window.AstralTerrainD14B?.holeState?.();
 if(!result?.ok||!hole||!Array.isArray(result.mouth)){
  d14nSay('Kaivettu tunneli ei ole saatavilla. Avaa sirkus, jossa pupu ja tunnelitemppu ovat mukana.',
   'Excavated tunnel is unavailable. Open the circus with rabbit and tunnel act.');
  return false;
 }
 d14nSectionToggle(true);
 const m=result.mouth;
 cameraFocus=[m[0]+.19,m[1]-.14,m[2]];
 yaw=-.52;pitch=1.00;zoom=1.18;cameraDistance=1.85;
 cameraTravelActive=true;cameraEyePosition=cameraLib().eye(cameraFocus,yaw,pitch,cameraDistance);
 d14nView='tunnel';cameraStatus();buildGeometry();schedule();
 d14nSay('Tunnelin olemassa oleva pystykuilu ja käytävä näkyvät katon leikkauksesta. Maa-ainesta ei poisteta.',
  'Existing rabbit shaft and tube are shown through a view-only roof cut. No soil is removed.');
 return true;
}
function d14nExit(){
 d14nSectionToggle(false);d14nMode=false;d14nView='3d';d14nClose();
 d14nSay('Arkkitehdin tarkastelutila päättyi. Tavallinen kameraohjaus säilyi.',
 'Architect inspection ended. Native camera gestures are restored.');
 return true;
}
d14nButton('3D','3D',()=>d14nDirection('3d'));
d14nButton('Pohja','Top',()=>d14nDirection('top'));
d14nButton('Etu','Front',()=>d14nDirection('front'));
d14nButton('Sivu','Side',()=>d14nDirection('side'));
d14nButton('🐇 Näytä tunneli','🐇 Inspect tunnel',d14nTunnel);
d14nButton('Sulje leikkaus','Close cut',()=>{d14nSectionToggle(false);d14nSay('Koko maanpinta palautettu näkymään.','Whole ground surface shown again.');});
d14nButton('Poistu tarkastelusta','Exit inspection',d14nExit);
d14nButton('Sulje valikko','Close menu',d14nClose);
d14nPanel.append(d14nHeading,d14nHint,d14nRows);
for(const type of ['pointerdown','pointermove','pointerup','wheel','touchstart','touchmove'])
 d14nPanel.addEventListener(type,e=>e.stopPropagation());
wrap.append(d14nQuick,d14nPanel);
window.AstralArchitectD14N=Object.freeze({
 version:'D14n',enabled:()=>d14nMode,section:()=>d14nSection,
 view:d14nDirection,pan:d14nPan,tunnel:d14nTunnel,cut:d14nSectionToggle,exit:d14nExit,
 open:d14nPresent,
 status:()=>({enabled:d14nMode,section:d14nSection,view:d14nView,
  camera:{focus:cameraFocus.slice(),eye:cameraEyePosition?.slice()||null,distance:cameraDistance,yaw,pitch,zoom}})
});



/* D15a native study binding — isolated real-metre XYZ foundation workspace.
 * Reuses the sole 02CZ renderer, existing camera and saves original camera pose.
 * This does not overwrite strokes, localStorage, the animated circus or landscape. */
let d15aSavedCamera=null;
async function d15aEnter(){
 if(d15aSavedCamera)return true;
 if(n3Mode!=='off'||window.AstralTerrainD14C?.active?.()||window.AstralMagicHouseD15B?.active?.())return false;
 if(!active)await activate();
 if(!active)return false;
 d15aSavedCamera={
  yaw,pitch,zoom,cameraFocus:cameraFocus.slice(),cameraDistance,
  cameraTravelActive,cameraEyePosition:cameraEyePosition?.slice()||null,
  cameraDrawOrigin:cameraDrawOrigin.slice(),cameraNavEnabled,
  drawMode,turnText:turn.textContent,turnPressed:turn.getAttribute('aria-pressed'),
  cameraBtnText:cameraBtn.textContent,cameraBtnPressed:cameraBtn.getAttribute('aria-pressed'),
  viewMode:window.AstralViewModesD14A?.mode?.()||'legacy'
 };
 window.AstralViewModesD14A?.setMode?.('free');
 cameraEnable(true);cameraStopTween();
 // Fit an actual 10m-wide geometry on a tall phone without changing the XYZ scale.
 const rect=canvas.getBoundingClientRect(),aspect=Math.max(.34,rect.width/Math.max(1,rect.height));
 cameraFocus=[0,-1.25,0];
 cameraDistance=Math.max(13.3,Math.min(95,3.2*6.5/aspect));
 yaw=-.54;pitch=.52;zoom=1;
 cameraTravelActive=true;cameraEyePosition=cameraLib().eye(cameraFocus,yaw,pitch,cameraDistance);
 cameraDrawOrigin=cameraFocus.slice();
 cameraStatus();schedule();return true;
}
function d15aExit(){
 const s=d15aSavedCamera;if(!s)return true;
 d15aSavedCamera=null;
 cameraStopTween();
 yaw=s.yaw;pitch=s.pitch;zoom=s.zoom;cameraFocus=s.cameraFocus;
 cameraDistance=s.cameraDistance;cameraTravelActive=s.cameraTravelActive;
 cameraEyePosition=s.cameraEyePosition;cameraDrawOrigin=s.cameraDrawOrigin;
 cameraNavEnabled=s.cameraNavEnabled;drawMode=s.drawMode;
 turn.textContent=s.turnText;turn.setAttribute('aria-pressed',s.turnPressed);
 cameraBtn.textContent=s.cameraBtnText;cameraBtn.setAttribute('aria-pressed',s.cameraBtnPressed);
 cameraBar.hidden=!cameraNavEnabled;cameraBar.style.display=cameraNavEnabled?'flex':'none';
 window.AstralViewModesD14A?.setMode?.(s.viewMode);
 cameraStatus();buildGeometry();schedule();return true;
}
window.AstralBasementNativeD15A=Object.freeze({
 version:'D15a',
 bind:()=>window.AstralBasementD15A?.bind?.({
  activate:d15aEnter,deactivate:d15aExit,
  refresh:()=>{buildGeometry();schedule()}
 })
});
window.AstralBasementNativeD15A.bind();


/* D15b native camera workspace for NEW Taikurin talo project.
 * Existing geometry/timeline/terrain and D15a remain intact, only one renderer.
 * Taps and N3 shortcuts are not allowed to select hidden circus objects. */
let d15bSavedCamera=null;
async function d15bEnter(){
 if(d15bSavedCamera)return true;
 if(n3Mode!=='off'||window.AstralTerrainD14C?.active?.()||
    window.AstralBasementD15A?.active?.())return false;
 if(!active)await activate();
 if(!active)return false;
 d15bSavedCamera={
  yaw,pitch,zoom,cameraFocus:cameraFocus.slice(),cameraDistance,
  cameraTravelActive,cameraEyePosition:cameraEyePosition?.slice()||null,
  cameraDrawOrigin:cameraDrawOrigin.slice(),cameraNavEnabled,drawMode,
  turnText:turn.textContent,turnPressed:turn.getAttribute('aria-pressed'),
  cameraBtnText:cameraBtn.textContent,cameraBtnPressed:cameraBtn.getAttribute('aria-pressed'),
  viewMode:window.AstralViewModesD14A?.mode?.()||'legacy'
 };
 window.AstralViewModesD14A?.setMode?.('free');
 cameraEnable(true);cameraStopTween();
 const rect=canvas.getBoundingClientRect(),aspect=Math.max(.35,rect.width/Math.max(1,rect.height));
 cameraFocus=[0,-2.0,5.0];
 cameraDistance=Math.max(24,Math.min(100,3.1*10/aspect));
 yaw=-.55;pitch=.56;zoom=1;
 cameraTravelActive=true;cameraEyePosition=cameraLib().eye(cameraFocus,yaw,pitch,cameraDistance);
 cameraDrawOrigin=cameraFocus.slice();cameraStatus();schedule();return true;
}
function d15bExit(){
 const s=d15bSavedCamera;if(!s)return true;
 d15bSavedCamera=null;
 cameraStopTween();yaw=s.yaw;pitch=s.pitch;zoom=s.zoom;
 cameraFocus=s.cameraFocus;cameraDistance=s.cameraDistance;
 cameraTravelActive=s.cameraTravelActive;cameraEyePosition=s.cameraEyePosition;
 cameraDrawOrigin=s.cameraDrawOrigin;cameraNavEnabled=s.cameraNavEnabled;drawMode=s.drawMode;
 turn.textContent=s.turnText;turn.setAttribute('aria-pressed',s.turnPressed);
 cameraBtn.textContent=s.cameraBtnText;cameraBtn.setAttribute('aria-pressed',s.cameraBtnPressed);
 cameraBar.hidden=!cameraNavEnabled;cameraBar.style.display=cameraNavEnabled?'flex':'none';
 window.AstralViewModesD14A?.setMode?.(s.viewMode);
 cameraStatus();buildGeometry();schedule();return true;
}
window.AstralMagicHouseNativeD15B=Object.freeze({
 version:'D15b',bind:()=>window.AstralMagicHouseD15B?.bind?.({
  activate:d15bEnter,deactivate:d15bExit,
  refresh:()=>{buildGeometry();schedule()}
 })
});
window.AstralMagicHouseNativeD15B.bind();


/* ASTRAL D15c: bridge into the EXISTING native 02CZ camera.
 * No camera controller/render loop is constructed. House stays in shared scene. */
window.AstralWizardResidenceNativeD15C=Object.freeze({
 version:'D15c',
 distance:at=>{
  if(!Array.isArray(at)||at.length!==3||at.some(v=>!Number.isFinite(v)))return null;
  const eye=Array.isArray(cameraEyePosition)&&cameraEyePosition.every(Number.isFinite)?
   cameraEyePosition:cameraLib()?.eye?.(cameraFocus,yaw,pitch,cameraDistance);
  return eye&&eye.length===3?Math.hypot(...eye.map((v,i)=>v-at[i])):null;
 },
 focus:(target,radius)=>{
  if(!active||stage.dataset.view!=='3d'||window.AstralBasementD15A?.active?.()||
     window.AstralMagicHouseD15B?.active?.()||n3Mode!=='off')return false;
  if(!Array.isArray(target)||target.length!==3||target.some(v=>!Number.isFinite(v)))return false;
  cameraStopTween();
  window.AstralViewModesD14A?.setMode?.('free');
  cameraEnable(true);
  cameraFocus=target.slice();yaw=-.58;pitch=.47;
  cameraDistance=Math.min(13,Math.max(1.5,Number(radius)||3.5));
  cameraEyePosition=cameraLib().eye(cameraFocus,yaw,pitch,cameraDistance);
  cameraTravelActive=true;cameraDrawOrigin=cameraFocus.slice();
  cameraStatus();buildGeometry();schedule();return true;
 }
});


  function activePlane(){return planes.find(p=>p.id===planeId)||planes[planes.length-1]}
 function paintStatus(message=''){
  status((message?message+' · ':'')+(en?'Plane ':'Taso ')+planeId+' · '+(drawMode==='turn'?(en?'Rotate':'Käännä'):(en?'Draw':'Piirrä'))+' · '+strokes.length+' · '+words.notes);
 }
 function localSave(){
  b13cSync();
  try{localStorage.setItem(KEY,JSON.stringify({version:1,planes,strokes,anchors3d:b13cExport()}));saveError=false}
  catch(e){saveError=true;paintStatus(en?'Local save failed – export JSON':'Tallennus epäonnistui – vie JSON')}
 }
 try{const d=JSON.parse(localStorage.getItem(KEY)||'null');
  if(d?.version===1&&Array.isArray(d.planes)&&Array.isArray(d.strokes)){
   const pp=d.planes.filter(p=>Number.isSafeInteger(p.id)&&p.id>0&&Number.isFinite(p.yaw)&&Number.isFinite(p.pitch)).slice(0,500);
   const ids=new Set(pp.map(p=>p.id));
   const ss=d.strokes.filter(st=>ids.has(st.plane)&&Array.isArray(st.points)&&st.points.length>=2&&st.points.length<3200&&st.points.every(q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite))).slice(-actorStrokeBudget());
   if(pp.length){planes=pp;strokes=ss;planeId=planes[planes.length-1].id;yaw=activePlane().yaw;pitch=activePlane().pitch;}
  }
 }catch(e){console.warn('Astral 3D local restore:',e.message)}
 try{b13cHydrate()}catch(e){console.warn('Astral 3D anchor restore:',e.message)}
 function newPlane(force=false){
  const p=activePlane();if(!force&&Math.abs(yaw-p.yaw)+Math.abs(pitch-p.pitch)<.035)return;
  if(planes.length>=500){paintStatus(en?'Plane limit':'Tasoraja');return}
  planeId=Math.max(...planes.map(p=>p.id))+1;
  planes.push({id:planeId,yaw,pitch});localSave();
 }
 function worldPoint(e){
  const r=canvas.getBoundingClientRect(),p=activePlane();
  const x=(2*(e.clientX-r.left)-r.width)/r.height/(3.2*zoom),y=(1-2*(e.clientY-r.top)/r.height)/(3.2*zoom);
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const inv=q=>[cy*q[0]+sy*sp*q[1]-sy*cp*q[2],cp*q[1]+sp*q[2],sy*q[0]-cy*sp*q[1]+cy*cp*q[2]];
     const origin=inv([0,0,cameraDistance]).map((v,i)=>v+cameraFocus[i]),ray=inv([x,y,-1]);
  const n=[-Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),Math.cos(p.yaw)*Math.cos(p.pitch)];
  const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),den=dot(n,ray);
     if(Math.abs(den)<.08)return inv([x*cameraDistance,y*cameraDistance,0]).map((v,i)=>v+cameraFocus[i]);
     const anchor=cameraTravelActive?cameraDrawOrigin:[0,0,0];
   const t=((p.id%25)*.003+dot(n,anchor)-dot(n,origin))/den;
  return origin.map((v,i)=>+(v+t*ray[i]).toFixed(5));
 }
 function projectEndpoint(q){
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
     const p=q.map((v,i)=>v-cameraFocus[i]);
   const x=cy*p[0]+sy*p[2],z=-sy*p[0]+cy*p[2];
   const y=cp*p[1]-sp*z,depth=sp*p[1]+cp*z;
   const near=cameraDistance-depth,r=canvas.getBoundingClientRect();
   if(near<=.08)return{x:NaN,y:NaN,depth:3.6};
   const k=3.2*zoom/near;
   return {x:r.left+(1+x*k/(r.width/r.height))*r.width/2,y:r.top+(1-y*k)*r.height/2,depth:3.6-near};
 }
 /* ASTRAL_B13B_TRUE_3D_SNAP: 3D segment, midpoint and real crossing detection. */
const B13B_PREF='astral.liitutaulu.snap3d.v1';
let b13bRadius=26,b13bSelectedKind='';
try{
 const settings=JSON.parse(localStorage.getItem(B13B_PREF)||'null');
 if(Number.isFinite(settings?.radius))b13bRadius=Math.max(10,Math.min(48,Math.round(settings.radius)));
}catch(_){}
const b13bPriority={crossing:0,endpoint:1,vertex:2,midpoint:3,segment:4};
const b13bDist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const b13bLerp=(a,b,t)=>[0,1,2].map(i=>a[i]+t*(b[i]-a[i]));
function b13bScreenDistance(point,e){
 const v=projectEndpoint(point);
 if(!Number.isFinite(v.x)||!Number.isFinite(v.y)||!Number.isFinite(v.depth)||v.depth>=3.52)return null;
 return{dist:Math.hypot(v.x-e.clientX,v.y-e.clientY),depth:v.depth};
}
function b13bScreenSegment(e,a,b){
 const va=projectEndpoint(a),vb=projectEndpoint(b);
 if(![va.x,va.y,va.depth,vb.x,vb.y,vb.depth].every(Number.isFinite))return null;
 if(va.depth>=3.52||vb.depth>=3.52)return null;
 const dx=vb.x-va.x,dy=vb.y-va.y;
 const den=dx*dx+dy*dy;
 if(den<.0001)return null;
 const tScreen=Math.max(0,Math.min(1,((e.clientX-va.x)*dx+(e.clientY-va.y)*dy)/den));
 const k0=1/(3.6-va.depth),k1=1/(3.6-vb.depth);
 const t=Math.max(0,Math.min(1,tScreen*k1/Math.max(1e-7,(1-tScreen)*k0+tScreen*k1)));
 const point=b13bLerp(a,b,t),projected=projectEndpoint(point);
 return{t,point,dist:Math.hypot(projected.x-e.clientX,projected.y-e.clientY),depth:projected.depth};
}
function b13bClosest3D(a,b,c,d){
 const u=[0,1,2].map(i=>b[i]-a[i]),v=[0,1,2].map(i=>d[i]-c[i]),w=[0,1,2].map(i=>a[i]-c[i]);
 const dot=(x,y)=>x[0]*y[0]+x[1]*y[1]+x[2]*y[2];
 const aa=dot(u,u),bb=dot(u,v),cc=dot(v,v),dd=dot(u,w),ee=dot(v,w),den=aa*cc-bb*bb;
 if(den<1e-10||aa<1e-8||cc<1e-8)return null;
 const t=(bb*ee-cc*dd)/den,s=(aa*ee-bb*dd)/den;
 if(t<.015||t>.985||s<.015||s>.985)return null;
 const p=b13bLerp(a,b,t),q=b13bLerp(c,d,s);
 // World-space tolerance: close projected crossings at different depth are NOT intersections.
 if(b13bDist(p,q)>.012)return null;
 return {point:[0,1,2].map(i=>(p[i]+q[i])/2),t,s,separation:b13bDist(p,q)};
}
function b13bFind(e,allowSelection=false){
 if((!magnetOn&&!allowSelection)||!strokes.length)return null;
 const hits=[],localSegments=[];
 let edges=0;
 for(const st of strokes)if(Array.isArray(st.points))edges+=Math.max(0,st.points.length-1);
 const stride=Math.max(1,Math.ceil(edges/1800));
 function propose(kind,point,stroke,index,t,screen){
  if(!screen||screen.dist>b13bRadius)return;
  hits.push({kind,point:point.slice(),depth:screen.depth,distance:screen.dist,stroke,index,t});
 }
 for(let si=0;si<strokes.length;si++){
  const st=strokes[si],pts=st.points;
  if(!Array.isArray(pts)||pts.length<2)continue;
  const canonical=b13c7Attach(st)?.anchors||[];
  for(let i=0;i<canonical.length;i++){
   const q=canonical[i].point,screen=b13bScreenDistance(q,e);
   if(screen?.dist<=b13bRadius)hits.push({kind:'canonical',role:canonical[i].role,point:q.slice(),depth:screen.depth,distance:screen.dist,stroke:si,index:i,t:0});
  }
  for(const idx of [0,pts.length-1]){
   const q=pts[idx];if(!Array.isArray(q)||q.length<3||!q.every(Number.isFinite))continue;
   propose('endpoint',q,si,idx,idx===0?0:1,b13bScreenDistance(q,e));
  }
  for(let i=0;i<pts.length-1;i+=stride){
   const p=pts[i],q=pts[i+1];
   if(!Array.isArray(p)||!Array.isArray(q)||p.length<3||q.length<3||![...p,...q].every(Number.isFinite))continue;
   if(b13bDist(p,q)<.001)continue;
   const hit=b13bScreenSegment(e,p,q);
   if(!hit||hit.dist>b13bRadius+3)continue;
   const info={stroke:si,index:i,a:p,b:q,dist:hit.dist,depth:hit.depth};
   localSegments.push(info);
   if(hit.dist>b13bRadius)continue;
   propose(i===0&&hit.t<.04?'endpoint':i===pts.length-2&&hit.t>.96?'endpoint':
      Math.abs(hit.t-.5)<=.075?'midpoint':'segment',hit.point,si,i,hit.t,hit);
   // 3D vertices (including corners of 3D geometric primitives) are independent targets.
   if(i>0)propose('vertex',p,si,i,0,b13bScreenDistance(p,e));
   if(i+1<pts.length-1)propose('vertex',q,si,i+1,1,b13bScreenDistance(q,e));
  }
 }
 // Check only nearby segments; full pairwise geometry over every stroke would lag on Android.
 localSegments.sort((a,b)=>a.dist-b.dist);
 const shortlist=localSegments.slice(0,26);
 for(let i=0;i<shortlist.length;i++)for(let j=i+1;j<shortlist.length;j++){
  const a=shortlist[i],b=shortlist[j];
  if(a.stroke===b.stroke&&Math.abs(a.index-b.index)<=1)continue;
  const crossing=b13bClosest3D(a.a,a.b,b.a,b.b);
  if(!crossing)continue;
  propose('crossing',crossing.point,a.stroke,a.index,crossing.t,b13bScreenDistance(crossing.point,e));
 }
 if(!hits.length)return null;
 hits.sort((a,b)=>{
  // Prefer real endpoints/corners/crossings within the finger radius, as in 2D.
  if(Math.abs(a.distance-b.distance)>Math.max(2,b13bRadius*.42))return a.distance-b.distance;
  const rank=(b13bPriority[a.kind]||0)-(b13bPriority[b.kind]||0);
  return rank||b.depth-a.depth||a.distance-b.distance;
 });
 // A/B picking excludes the opposite locked point so B cannot select A by mistake.
 const other=b13cTarget==='A'?'B':b13cTarget==='B'?'A':null;
 const otherPoint=other&&b13cAnchors[other]?.point;
 const h=otherPoint?hits.find(candidate=>b13bDist(candidate.point,otherPoint)>.025):hits[0];
 if(!h)return null;
 return {point:h.point,depth:h.depth,kind:h.kind,role:h.role,stroke:h.stroke,index:h.index,t:h.t,distance:h.distance};
}
function b13bSetRadius(value){
 const x=Number(value);if(!Number.isFinite(x))return b13bRadius;
 b13bRadius=Math.max(10,Math.min(48,Math.round(x)));
 try{localStorage.setItem(B13B_PREF,JSON.stringify({radius:b13bRadius}))}catch(_){}
 return b13bRadius;
}
function b13bDescribe(kind){
 const fi={endpoint:'päätepiste',vertex:'kulmapiste',midpoint:'keskipiste',segment:'viivan kohta',crossing:'todellinen 3D-risteys'};
 const eng={endpoint:'endpoint',vertex:'vertex',midpoint:'midpoint',segment:'line segment',crossing:'true 3D crossing'};
 return (en?eng:fi)[kind]||(en?'3D point':'3D-piste');
}
window.AstralChalkboardB13B=Object.freeze({
 find:b13bFind,radius:()=>b13bRadius,setRadius:b13bSetRadius,kind:()=>b13bSelectedKind
});

function nearestEndpoint(e){return b13bFind(e)}
 function snappedPoint(e){
  if(!drawing||!drawing._snap)return worldPoint(e);
  const a=drawing._snap,r=canvas.getBoundingClientRect(),scale=(3.6-a.depth)/(3.2*zoom);
  const dx=2*(e.clientX-a.x)/Math.max(1,r.height)*scale,dy=-2*(e.clientY-a.y)/Math.max(1,r.height)*scale;
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  return [a.point[0]+cy*dx+sy*sp*dy,a.point[1]+cp*dy,a.point[2]+sy*dx-cy*sp*dy].map(v=>+v.toFixed(5));
 }
 function cam01PresentationLocked(){return document.body.classList.contains('astral-d16d-present');}
 function startStroke(e){
  if(cam01PresentationLocked()){drawing=null;cam01ErasePending=null;return;}
  if(b13cTarget||b13Selecting||b13cPickPointerId!==null){drawing=null;return}
  if(eraseMode){resumeAnchor=null;cam01ErasePending=[{clientX:e.clientX,clientY:e.clientY}];return}
  if(strokes.length>=2048){paintStatus(en?'Export or undo strokes':'Vie tiedosto tai kumoa vetoja');return}
  const continuing=b13ContinueActive&&b13Armed&&!!b13Locked;
  const point=continuing?b13Locked.slice():worldPoint(e);
  drawing={plane:planeId,points:[point.slice()],color:ink,width:penWidth,_b13FromAnchor:continuing};
  if(continuing){drawing._snap={point:point.slice(),depth:projectEndpoint(point).depth,x:e.clientX,y:e.clientY}}
 }
 function addStrokePoint(e){if(cam01PresentationLocked()){drawing=null;cam01ErasePending=null;return;}if(b13cTarget||b13Selecting||b13cPickPointerId!==null){drawing=null;return}if(eraseMode){if(cam01ErasePending&&cam01ErasePending.length<3000)cam01ErasePending.push({clientX:e.clientX,clientY:e.clientY});return}if(!drawing)return;const point=snappedPoint(e),last=drawing.points[drawing.points.length-1];
  if(Math.hypot(...point.map((x,i)=>x-last[i]))>.004&&drawing.points.length<3000){if(shapeTool==='line')drawing.points=[drawing.points[0],point];else drawing.points.push(point);buildGeometry();schedule()}}
 function stopStroke(){
  if(b13cTarget||b13Selecting||b13cPickPointerId!==null){drawing=null;return}
  if(!drawing)return;
  const rec=drawing;drawing=null;
  if(rec.points.length===1&&rec._b13FromAnchor){buildGeometry();schedule();return}
  if(rec.points.length===1){const q=rec.points[0];rec.points.push([q[0]+.004,q[1]+.004,q[2]])}
  if(rec._b13FromAnchor){
   b13Locked=rec.points[rec.points.length-1].slice();
   b13Armed=b13Auto;
   b13ContinueActive=b13Auto;
  }else{b13ContinueActive=false;b13Armed=false;}
  resumeAnchor=b13ContinueActive?b13Locked.slice():null;
  delete rec._snap;delete rec._b13FromAnchor;
  remember();strokes.push(rec);b13c7Attach(rec);selectedObject=strokes.length-1;localSave();updateObjects();buildGeometry();b13SyncUI();schedule();
 }
 function endRotate(){if(rotateChanged&&!planeLocked)newPlane();rotateChanged=false;drawMode='draw';gyroEnabled=false;baseSensor=null;gyro.setAttribute('aria-pressed','false');
  turn.textContent=en?'Rotate':'Käännä';turn.setAttribute('aria-pressed','false');paintStatus();buildGeometry();schedule()}
 turn.addEventListener('click',()=>{if(cameraNavEnabled){cameraEnable(false);return;}stopStroke();resumeAnchor=null;if(drawMode==='turn'){endRotate();return}drawMode='turn';turn.textContent=en?'Draw':'Piirrä';turn.setAttribute('aria-pressed','true');paintStatus()});
 undo.addEventListener('click',()=>{stopStroke();resumeAnchor=null;undoEdit()});
 addPlane.addEventListener('click',()=>{stopStroke();resumeAnchor=null;newPlane(true);buildGeometry();schedule();paintStatus()});
 more3D.addEventListener('click',()=>{extras.hidden=!extras.hidden;more3D.setAttribute('aria-expanded',String(!extras.hidden))});
 historyToggle.addEventListener('click',()=>{historyShown=!historyShown;panel.classList.toggle('history-open',historyShown);buildGeometry();schedule()});
 
/* ASTRAL_B4_CLEAR_3D: one-action clear of editable 3D objects and history overlay. */
clearDraft.textContent=en?'Clean 3D canvas':'Puhdista 3D-kangas';
toolbar.append(clearDraft);
clearDraft.addEventListener('click',()=>{
 if(!strokes.length&&!historyShown){paintStatus(en?'3D canvas already clear':'3D-kangas on jo puhdas');return}
 if(!confirm(en?'Clear all visible 3D drawings and objects? Undo restores local objects; 2D drafts and saved memory are unaffected.':'Puhdistetaanko kaikki näkyvät 3D-piirrokset ja -objektit? Kumoa palauttaa paikalliset kohteet. 2D-luonnokset ja Muistitaulun tallenteet säilyvät.'))return;
 stopStroke();
 remember();
 strokes=[];drawing=null;selectedObject=-1;resumeAnchor=null;
 historyShown=false;panel.classList.remove('history-open');
 planes=[{id:1,yaw,pitch}];planeId=1;
 if(br3Enabled){br3Enabled=false;br3Conflict=false;br3Save();br3Draw();}
 changed();
 paintStatus(en?'3D canvas cleared – Undo restores previous objects':'3D-kangas puhdistettu – Kumoa palauttaa edelliset objektit');
});

saveFile.addEventListener('click',()=>{const data=JSON.stringify({format:'ASTRAL_3D_DRAWING',version:1,planes,strokes});
  const blob=new Blob([data],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ASTRAL_3D_piirros.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)});
 two.addEventListener('click',()=>{if(active)deactivate()});

 function status(t){state.textContent=t}
 /* D15F_OPENING_CAMERA_FIT: one first-activation fit to saved 3D geometry.
   Never alter 3D objects or saved drawing data. */
let d15fOpeningFramed=false;
function d15fFrameOpening(force=false){
  if(!active||(!force&&(d15fOpeningFramed||cameraNavEnabled||cameraTravelActive||pointers.size)))return false;
  const rect=canvas.getBoundingClientRect();
  if(!rect||rect.width<40||rect.height<40)return false;
  const all=strokes.filter(st=>Array.isArray(st?.points)&&st.points.length>0);
  const cats=all.filter(st=>st.catRig===1||/^cat[-_]/i.test(String(st.sourceId||'')));
  const subjects=cats.length>=4?cats.slice(-23):all.slice(-32);
  const pts=[];
  for(const st of subjects)for(const p of st.points){
    if(Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))pts.push(p);
  }
  if(pts.length<2){
    try{
      const house=window.AstralWizardResidenceD15C?.boundsPoints?.()||[];
      for(const p of house)if(Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))pts.push(p);
    }catch(_){}
  }
  if(pts.length<2)return false;
  const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
  for(const p of pts)for(let i=0;i<3;i++){low[i]=Math.min(low[i],p[i]);high[i]=Math.max(high[i],p[i]);}
  if(!low.every(Number.isFinite)||high.every((v,i)=>v-low[i]<1e-5))return false;
  cameraStopTween();
  cameraTravelActive=false;cameraEyePosition=null;
  cameraFocus=low.map((v,i)=>(v+high[i])/2);
  yaw=-.12;pitch=-.16;zoom=1;
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const aspect=Math.max(.35,rect.width/rect.height);
  let required=3.0;
  for(const p of pts){
    const x=p[0]-cameraFocus[0],y=p[1]-cameraFocus[1],z=p[2]-cameraFocus[2];
    const rx=cy*x+sy*z,rz=-sy*x+cy*z;
    const ry=cp*y-sp*rz,depth=sp*y+cp*rz;
    required=Math.max(required,depth+Math.max(3.2*Math.abs(rx)/(.72*aspect),3.2*Math.abs(ry)/.70));
  }
  cameraDistance=Math.max(3.0,Math.min(250,required*1.08));
  d15fOpeningFramed=true;
  schedule();
  return true;
}
function resetView(){cameraResetState();yaw=-.12;pitch=-.16;zoom=1;d15fFrameOpening(true);if(!planeLocked)newPlane();buildGeometry();draw()}
 function layers(){return events.filter(e=>Array.isArray(e.segments)&&e.segments.length)}
 function updateDetail(){
  const a=layers(),n=a.length,i=Math.max(0,Math.min(n-1,selected));
  range.max=String(Math.max(0,n-1));range.value=String(i);range.disabled=n<2;
  prev.disabled=n<2||i===0;next.disabled=n<2||i===n-1;play.disabled=n<2;focus.disabled=!n;
  focus.textContent=focusOnly?words.all:words.focus;focus.setAttribute('aria-pressed',String(focusOnly));
  if(!n){detail.textContent=words.empty;return}
  const e=a[i],date=String(e._day||e.at||'').slice(0,10),time=typeof e.at==='string'?e.at.slice(11,16):'';
  detail.textContent=words.layer+' '+(i+1)+' / '+n+' · '+date+(time?' '+time:'')+' · '+e.segments.length+' '+words.segments;
 }
 function choose(i){
  const n=layers().length;if(!n)return;
  selected=Math.max(0,Math.min(n-1,Math.round(i)));
  if(n>1&&Math.round((n-1)*cutPercent/100)>selected){cutPercent=Math.floor(selected/(n-1)*100);cut.value=String(cutPercent)}
  updateDetail();buildGeometry();schedule();
 }
 function stopPlay(){
  const wasPlaying=playing;
  if(timer!==null){clearInterval(timer);timer=null}
  playing=false;play.textContent=words.play;play.setAttribute('aria-pressed','false');
  if(wasPlaying){buildGeometry();schedule()}
 }
 prev.addEventListener('click',()=>{stopPlay();choose(selected-1)});
 next.addEventListener('click',()=>{stopPlay();choose(selected+1)});
 range.addEventListener('input',()=>{stopPlay();choose(Number(range.value))});
 focus.addEventListener('click',()=>{focusOnly=!focusOnly;updateDetail();buildGeometry();schedule()});
 play.addEventListener('click',()=>{
  if(playing){stopPlay();return}if(layers().length<2)return;
  if(selected>=layers().length-1)choose(0);
  playing=true;play.textContent=words.stop;play.setAttribute('aria-pressed','true');buildGeometry();schedule();
  timer=setInterval(()=>{if(!active||document.hidden){stopPlay();return}
   if(selected>=layers().length-1){stopPlay();return}
   choose(selected+1);if(selected===layers().length-1)stopPlay();
  },1100);
 });
 function compile(type,source){
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)||'shader failed');
  return s;
 }
 function initGL(){
  if(gl||software)return true;
  try{
   gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,preserveDrawingBuffer:false});
   if(!gl)throw Error('WebGL unavailable');
   const vs=compile(gl.VERTEX_SHADER,
    'attribute vec3 a_pos;attribute vec4 a_col;uniform float u_yaw;uniform float u_pitch;uniform float u_zoom;uniform float u_aspect,u_viewDistance,u_cameraTravel;uniform vec3 u_viewFocus;varying vec4 v_col;void main(){vec3 p=a_pos-u_viewFocus;float cy=cos(u_yaw),sy=sin(u_yaw);p=vec3(cy*p.x+sy*p.z,p.y,-sy*p.x+cy*p.z);float cx=cos(u_pitch),sx=sin(u_pitch);p=vec3(p.x,cx*p.y-sx*p.z,sx*p.y+cx*p.z);float near=u_viewDistance-p.z;gl_Position=vec4(p.x*3.2*u_zoom/u_aspect,p.y*3.2*u_zoom,near-.16,near);v_col=a_col;}');
   const fs=compile(gl.FRAGMENT_SHADER,'precision mediump float;varying vec4 v_col;void main(){gl_FragColor=v_col;}');
   program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Could not link WebGL program');
   buffer=gl.createBuffer();gl.useProgram(program);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearDepth(1);
   return true;
  }catch(error){console.warn('Astral 3D:',error.message);gl=null;software=canvas.getContext('2d');return !!software;}
 }
 // D15G: Mobile WebGL contexts can be evicted while backgrounded.
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();
  gl=null;program=null;buffer=null;
  if(active)paintStatus(en?'3D graphics paused – restoring':'3D-piirto keskeytyi – palautetaan');
 });
 canvas.addEventListener('webglcontextrestored',()=>{
  gl=null;program=null;buffer=null;
  if(active&&initGL()){buildGeometry();schedule();}
 });
 document.addEventListener('visibilitychange',()=>{
  if(active&&!document.hidden&&gl&&!gl.isContextLost?.())schedule();
 });
 const coord=seg=>[(Number(seg[0])-240)/240*.9,(105-Number(seg[1]))/105*.9];
 function strokeWidth(item){
  return Math.max(.006,Math.min(.035,Number(item.width)||.008));
 }
 let skinPolygons=[];
 const D17TB_IMAGE_KEY='astral.character.texture.library.v1';
 const d17mImageCache=new Map();
 function d17mImageLibrary(){try{const x=JSON.parse(localStorage.getItem(D17TB_IMAGE_KEY)||'null');return x?.version===1&&Array.isArray(x.items)?x.items:[]}catch(_){return []}}
 function d17mLoadImage(id){
  if(!id)return null;
  if(d17mImageCache.has(id))return d17mImageCache.get(id);
  const entry=d17mImageLibrary().find(x=>x.id===id&&typeof x.dataUrl==='string');
  if(!entry){d17mImageCache.set(id,null);return null}
  const image=new Image(),pending={loading:true};d17mImageCache.set(id,pending);
  image.onload=()=>{
   try{const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    const w=Math.min(256,image.naturalWidth||256),h=Math.min(256,image.naturalHeight||256);
    canvas.width=w;canvas.height=h;ctx.drawImage(image,0,0,w,h);
    const data=ctx.getImageData(0,0,w,h);const ready={width:w,height:h,pixels:data.data};
    d17mImageCache.set(id,ready);if(active){buildGeometry();schedule();}
   }catch(_){d17mImageCache.set(id,null)}
  };
  image.onerror=()=>d17mImageCache.set(id,null);image.src=entry.dataUrl;return pending;
 }
 function d17mTextureColor(face,point,base){
  const t=face?.astralCharacterTexture;if(!t)return base;
  if(Array.isArray(t.layers)&&t.layers.length){
   let color=base;
   for(const layer of t.layers){
    const sub={...face,astralCharacterTexture:layer,astralCharacterImage:face.astralCharacterImages?.[layer.imageId]||null,layers:null};
    color=d17mTextureColor(sub,point,color);
   }
   return color;
  }
  if(t.pattern==='none'&&!face.astralCharacterImage)return base;
  const v=face.v||[],a=v[0]||point,b=v[1]||point,d=v[2]||point;
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
  const nx=Math.abs(uy*vz-uz*vy),ny=Math.abs(uz*vx-ux*vz),nz=Math.abs(ux*vy-uy*vx);
  const u=nx>=ny&&nx>=nz?point[1]:point[0],w=nx>=ny&&nx>=nz?point[2]:point[1];
  const angle=t.rotation*Math.PI/180,cs=Math.cos(angle),sn=Math.sin(angle),scale=t.scale*7;
  const X=(u*cs-w*sn)*scale,Y=(u*sn+w*cs)*scale,fx=X-Math.floor(X),fy=Y-Math.floor(Y),ix=Math.floor(X),iy=Math.floor(Y);
  const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
  let pattern=t.pattern==='none'?1:.5;
  if(t.pattern==='fur')pattern=.72+.28*(.5+.5*Math.sin(Y*5+Math.sin(X*2.2)*1.7));
  else if(t.pattern==='scales'){const diamond=Math.abs(fx-.5)+Math.abs(fy-.5);pattern=diamond>.43?.58:.88+.12*hash(ix,iy)}
  else if(t.pattern==='stripes')pattern=.62+.38*(.5+.5*Math.sin(X*2.4));
  else if(t.pattern==='spots'){const dx=fx-.5,dy=fy-.5;pattern=dx*dx+dy*dy<.075?.58:.96}
  else if(t.pattern==='dots')pattern=hash(ix,iy)>.78?.58:.98;
  else if(t.pattern==='checker')pattern=((ix+iy)&1)?.68:1;
  else if(t.pattern==='fabric')pattern=.76+.24*(Math.sin(X*8)*Math.sin(Y*8)>0?1:.45);
  else if(t.pattern==='wood')pattern=.72+.28*(.5+.5*Math.sin(Math.hypot(X,Y*.34)*2.1));
  else if(t.pattern==='stone')pattern=.72+.28*hash(Math.floor(X*2),Math.floor(Y*2));
  else if(t.pattern==='noise')pattern=.72+.28*hash(Math.floor(X*5),Math.floor(Y*5));
  const amount=t.intensity,shade=1+(pattern-1)*amount;
  let color=base.map(x=>Math.max(0,Math.min(1,x*shade)));
  if(t.tint){const tint=[1,3,5].map(i=>parseInt(t.tint.slice(i-1,i+1),16)/255);color=color.map((x,i)=>x*(1-amount*.22)+tint[i]*amount*.22)}
  const image=face.astralCharacterImage;
  if(image?.pixels&&image.width&&image.height){
   const imageScale=Math.max(.25,Math.min(8,Number(t.imageScale)||1)),iu=((u*imageScale+.5)%1+1)%1,iv=((w*imageScale+.5)%1+1)%1;
   const px=Math.min(image.width-1,Math.floor(iu*image.width)),py=Math.min(image.height-1,Math.floor(iv*image.height)),at=(py*image.width+px)*4;
   const alpha=(Math.max(0,Math.min(1,Number(t.imageOpacity??.85)))*image.pixels[at+3])/255;
   if(alpha>0)for(let i=0;i<3;i++)color[i]=color[i]*(1-alpha)+(image.pixels[at+i]/255)*alpha;
  }
  return color;
 }
 function d17mTextureFaceColor(face,points,base){
  if(!face?.astralCharacterTexture)return base;
  const colors=points.map(point=>d17mTextureColor(face,point,base));
  return base.map((_,i)=>colors.reduce((sum,c)=>sum+c[i],0)/Math.max(1,colors.length));
 }
 // D17P: stable implicit line topology cache. Stores no points, materials or actor copies.
 const d17pEdgesById=new Map(),d17pEdgesByObject=new WeakMap(),d17pColorCache=new Map();
 function d17pImplicitEdges(item){
  const points=item.points, count=Array.isArray(points)?points.length:0;
  const key=typeof item.sourceId==='string'&&item.sourceId?item.sourceId:null;
  const previous=key?d17pEdgesById.get(key):d17pEdgesByObject.get(item);
  if(previous?.count===count)return previous.edges;
  const edges=new Array(Math.max(0,count-1));
  for(let i=1;i<count;i++)edges[i-1]=[i-1,i];
  const next={count,edges};
  if(key){
   if(d17pEdgesById.size>3500)d17pEdgesById.clear();
   d17pEdgesById.set(key,next);
  }else d17pEdgesByObject.set(item,next);
  return edges;
 }
 function d17pColor(hex){
  let c=d17pColorCache.get(hex);
  if(c)return c;
  c=[parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255,.95];
  if(d17pColorCache.size>512)d17pColorCache.clear();
  d17pColorCache.set(hex,c);return c;
 }
 // D17M: Cache triangulation for the house's static material geometry only.
 // Edits automatically invalidate by rechecking every XYZ point and material.
 const d17mHouseTriCache=new Map();
 function d17mTextureFaces(item,faces){
  if(!item||!['astral-rabbit-01','astral-fox-01','astral-snake-01'].includes(item.libraryModel))return faces;
  const spec=item.texture&&typeof item.texture==='object'?item.texture:{};
  const normalize=layer=>{
   const p=layer&&typeof layer==='object'?layer:{};
   const pattern=['none','fur','scales','stripes','spots','dots','checker','fabric','wood','stone','noise'].includes(p.pattern)?p.pattern:'none';
   return{pattern,scale:Number.isFinite(p.scale)?Math.max(.5,Math.min(16,p.scale)):4,intensity:Number.isFinite(p.intensity)?Math.max(0,Math.min(1,p.intensity)):.55,rotation:Number.isFinite(p.rotation)?Math.max(-180,Math.min(180,p.rotation)):0,tint:/^#[0-9a-f]{6}$/i.test(p.tint||'')?p.tint:null,imageId:typeof p.imageId==='string'&&/^[a-z0-9-]{5,48}$/.test(p.imageId)?p.imageId:null,imageScale:Number.isFinite(p.imageScale)?Math.max(.25,Math.min(8,p.imageScale)):1,imageOpacity:Number.isFinite(p.imageOpacity)?Math.max(0,Math.min(1,p.imageOpacity)):.85};
  };
  const layers=Array.isArray(spec.layers)?spec.layers.slice(0,3).map(normalize):[normalize(spec)];
  if(!layers.some(x=>x.pattern!=='none'||x.imageId))return faces;
  const texture={...layers[0],layers};
  const images={};for(const layer of layers)if(layer.imageId){const image=d17mLoadImage(layer.imageId);if(image&&!image.loading)images[layer.imageId]=image;}
  for(const face of faces){face.astralCharacterTexture=texture;face.astralCharacterImages=images;face.astralCharacterImage=images[layers[0].imageId]||null;}
  return faces;
 }
 function d17mTriangles(item){
  if(!item.skin)return [];
  const glass=item.ufoGroup==='glass';
  const group=String(item.actorName||'');
  const stillHouse=/^(Taikurin talo · pintamateriaalit|Wizard house · materials) [12]$/.test(group);
  if(!stillHouse){
   const faces=d17mTextureFaces(item,window.AstralSkin.polygons(item));
   if(glass)for(const face of faces)face.a=.32;
   return faces;
  }
  const key=item.sourceId||group+':'+item.name;
  const points=item.points;
  const old=d17mHouseTriCache.get(key);
  const n=points.length;
  let matching=!!old&&old.count===n&&old.color===item.color&&old.skin===item.skin?.kind;
  if(matching)for(let i=0;i<n;i++){
   const pt=points[i],prev=old.points[i];
   if(!prev||pt[0]!==prev[0]||pt[1]!==prev[1]||pt[2]!==prev[2]){matching=false;break;}
  }
  if(matching)return old.faces;
  const faces=d17mTextureFaces(item,window.AstralSkin.polygons(item));
  if(d17mHouseTriCache.size>250)d17mHouseTriCache.clear();
  d17mHouseTriCache.set(key,{count:n,color:item.color,skin:item.skin?.kind,
   points:points.map(q=>q.slice()),faces});
  return faces;
 }
 function buildGeometry(){
  const basementStudy=!!window.AstralBasementD15A?.active?.();
  const sewerStudy=!!window.AstralMagicHouseD15B?.active?.();
  const isolatedStudy=basementStudy||sewerStudy;
  const nakedVisual=isolatedStudy?[]:(window.AstralAssemblyD12B2?.preview?.(strokes)||strokes);
  const dressedVisual=window.AstralAssistantOutfitD16S?.style?.(nakedVisual)||nakedVisual;
  const b2Visual=window.AstralAssistantSkinD16T?.style?.(dressedVisual)||dressedVisual;
  const firstSkin=Math.floor(strokes.length*cutPercent/101);
  skinPolygons=sewerStudy?window.AstralMagicHouseD15B.polygons():
   basementStudy?window.AstralBasementD15A.polygons():
   b2Visual.slice(firstSkin).flatMap(d17mTriangles);
  if(!isolatedStudy){
  skinPolygons.push(...(window.AstralAssistantOutfitD16S?.polygons?.(b2Visual)||[]));
  skinPolygons.push(...(window.AstralAssistantSkinD16T?.polygons?.(b2Visual)||[]));
  skinPolygons.push(...(window.AstralMagicianD16V?.polygons?.(b2Visual)||[]));
  skinPolygons.push(...(window.AstralMagicianHandsD16W?.polygons?.(b2Visual)||[]));
  skinPolygons.push(...(window.AstralMagicianModelD16ZB?.polygons?.(b2Visual)||[]));
  // D05b2 temporary real XYZ triangles share existing WebGL and Canvas2D. No saved model data.
  const flames=[...(window.AstralDynamicPreview?.polygons?.()||[]),...(window.AstralCampfire?.polygons?.()||[])];
  if(Array.isArray(flames)&&flames.length)skinPolygons.push(...flames.slice(0,160));
  skinPolygons.push(...(window.AstralSceneObjects?.polygons()||[]));
  skinPolygons.push(...(window.AstralArchitectureD14A?.polygons?.()||[]));
  skinPolygons.push(...(window.AstralTerrainD14B?.polygons?.()||[]));
  skinPolygons.push(...(window.AstralTerrainD14C?.trail?.()||[]));
  skinPolygons.push(...(window.AstralRoutesD07a?.polygons?.()||[]));
  skinPolygons.push(...(window.AstralJointD07g?.polygons?.()||[]));
  skinPolygons.push(...(window.AstralTentD08c1?.polygons?.()||[]));
  skinPolygons.push(...(window.AstralRabbitTunnelD08f?.polygons?.()||[]));
  skinPolygons.push(...(window.AstralRabbitViewD14F?.beacons?.()||[]));
  skinPolygons.push(...(window.AstralJugglingD11?.polygons?.()||[]));
  skinPolygons.push(...(window.AstralAudienceHomeD13?.polygons?.()||[]));
  skinPolygons.push(...(window.Astral3MFD12?.polygons?.(b2Visual,cutPercent,selectedObject)||[]));
  skinPolygons.push(...(window.AstralAssemblyD12B2?.polygons?.(strokes)||[]));
  skinPolygons.push(...(window.AstralWizardResidenceD15C?.polygons?.()||[]));
  skinPolygons.push(...(window.AstralDayNightD14I?.shadow?.()||[]));
  skinPolygons.push(...(window.AstralDayNightD14I?.celestial?.()||[]));
  }
  if(!gl)return;
  const drawn=!isolatedStudy&&historyShown?events.filter(e=>Array.isArray(e.segments)&&e.segments.length):[],first=Math.max(0,Math.round((drawn.length-1)*cutPercent/100));
  const visible=drawn.slice(first),newest=drawn.length-1,data=[],maxSegments=16000;let added=0;
  function v(x,y,z,r,g,b,a){data.push(x,y,z,r,g,b,a)}
  function line(ax,ay,bx,by,z,width,color){
   const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)||1;
   const wx=-dy/len*width*.0032,wy=dx/len*width*.0032;
   const A=[ax+wx,ay+wy],B=[ax-wx,ay-wy],C=[bx+wx,by+wy],D=[bx-wx,by-wy];
   for(const p of [A,B,C,B,C,D])v(p[0],p[1],z,...color);
  }
  for(let i=0;i<visible.length;i++){
   const e=visible[i],originalIndex=i+first,z=drawn.length===1?0:-.55+1.1*originalIndex/(drawn.length-1);
   if(focusOnly&&originalIndex!==selected)continue;
   if(playing&&originalIndex>selected)continue;
   const newestEntry=originalIndex===newest;
   const color=newestEntry?[1,.84,.30,.96]:(originalIndex===selected?[.42,1,.82,.97]:[.93,.94,.91,.48]);
   for(const s of e.segments){
    if(added++>=maxSegments)break;
    if(!Array.isArray(s)||s.length!==5||s.some(x=>!Number.isFinite(Number(x))))continue;
    const A=coord(s),B=[(Number(s[2])-240)/240*.9,(105-Number(s[3]))/105*.9];
    line(A[0],A[1],B[0],B[1],z,Math.min(9.5,Math.max(1.5,Number(s[4]))),color);
   }
   if(added>=maxSegments)break;
  }
  // Native 3D strokes: every point stays on the world-space plane active when drawn.
  function norm(p){const cy=Math.cos(p.yaw),sy=Math.sin(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch);return [-sy*cp,sp,cy*cp]}
  // D17M: direct XYZ line-quad math avoids temporary vectors per segment.
  let currentWidth=.008;function line3(a,b,normal,color){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    let ux=normal[1]*dz-normal[2]*dy;
    let uy=normal[2]*dx-normal[0]*dz;
    let uz=normal[0]*dy-normal[1]*dx;
    const scale=currentWidth/(Math.hypot(ux,uy,uz)||1);
    ux*=scale;uy*=scale;uz*=scale;
    const ax=a[0],ay=a[1],az=a[2],bx=b[0],by=b[1],bz=b[2];
    const r=color[0],g=color[1],bl=color[2],alpha=color[3];
    v(ax+ux,ay+uy,az+uz,r,g,bl,alpha);
    v(ax-ux,ay-uy,az-uz,r,g,bl,alpha);
    v(bx+ux,by+uy,bz+uz,r,g,bl,alpha);
    v(ax-ux,ay-uy,az-uz,r,g,bl,alpha);
    v(bx+ux,by+uy,bz+uz,r,g,bl,alpha);
    v(bx-ux,by-uy,bz-uz,r,g,bl,alpha);
  }
  // D17P cache invariant: implicit consecutive edges depend only on point count,
  // never on animated XYZ coordinates; explicit topology always wins.
  const d17pNormal=norm({yaw,pitch});
  const localItems=b2Visual.concat(drawing?[drawing]:[],b13c5Preview?[b13c5Preview]:[]);
  for(const [objectIndex,item] of localItems.entries()){
   if(cutPercent>0 && objectIndex<Math.floor(strokes.length*cutPercent/101))continue;
   if(item.skin)continue;
   const normal=d17pNormal;
   const hex=/^#[0-9a-f]{6}$/i.test(item.color||'')?item.color:'#ffe36a';
   const color=d17pColor(hex);
   currentWidth=strokeWidth(item);
   const edges=Array.isArray(item.edges)?item.edges:d17pImplicitEdges(item);
   for(const [a,b] of edges){if(added++>=16000)break;if(item.points[a]&&item.points[b])line3(item.points[a],item.points[b],normal,color);}
  }
  // Subtle backplane, to indicate depth without affecting the data.
  const bg=[.36,.43,.63,.24],z=-.78;
  for(let k=0;k<=6;k++){const y=-.90+k*.3;line(-.90,y,.90,y,z,.6,bg);}
  for(let k=0;k<=8;k++){const x=-.90+k*.225;line(x,-.90,x,.90,z,.6,bg);}
  for(const face of skinPolygons){
   const c=window.AstralDayNightD14I?.shade?.(face)||face.c;
   const opacity=Number.isFinite(face.a)?face.a:1;
   const a=face.v[0],r=c[0],g=c[1],b=c[2];
   for(let i=1;i<face.v.length-1;i++){
    const q=face.v[i],e=face.v[i+1];
    const ca=d17mTextureColor(face,a,c),cq=d17mTextureColor(face,q,c),ce=d17mTextureColor(face,e,c);
    v(a[0],a[1],a[2],ca[0],ca[1],ca[2],opacity);
    v(q[0],q[1],q[2],cq[0],cq[1],cq[2],opacity);
    v(e[0],e[1],e[2],ce[0],ce[1],ce[2],opacity);
   }
  }
  const floats=new Float32Array(data);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,floats,gl.STATIC_DRAW);count=data.length/7;
  paintStatus();
 }
 function draw(){
  refreshCatControls?.();
  if(!active||(!gl&&!software))return;
  const rect=wrap.getBoundingClientRect(),dpr=Math.min(1.5,window.matchMedia?.('(pointer: coarse)')?.matches?1.1:(window.devicePixelRatio||1),Math.sqrt(1350000/Math.max(1,rect.width*rect.height)));
  const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  if(software){drawSoftware(w,h,dpr);return;}gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  const pos=gl.getAttribLocation(program,'a_pos'),col=gl.getAttribLocation(program,'a_col');
  gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(col);
  gl.vertexAttribPointer(pos,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(col,4,gl.FLOAT,false,28,12);
  gl.uniform1f(gl.getUniformLocation(program,'u_yaw'),yaw);
  gl.uniform1f(gl.getUniformLocation(program,'u_pitch'),pitch);
  gl.uniform1f(gl.getUniformLocation(program,'u_zoom'),zoom);gl.uniform1f(gl.getUniformLocation(program,'u_aspect'),w/h);
  gl.uniform3fv(gl.getUniformLocation(program,'u_viewFocus'),new Float32Array(cameraFocus));
  gl.uniform1f(gl.getUniformLocation(program,'u_viewDistance'),cameraDistance);
  gl.uniform1f(gl.getUniformLocation(program,'u_cameraTravel'),cameraTravelActive?1:0);
  gl.drawArrays(gl.TRIANGLES,0,count);
 }

 function drawSoftware(w,h,dpr){
  const c=software;c.clearRect(0,0,w,h);c.lineCap='round';c.lineJoin='round';const rect=canvas.getBoundingClientRect();
  const point=q=>{const p=projectEndpoint(q);return [(p.x-rect.left)*dpr,(p.y-rect.top)*dpr]};
  function line(a,b,color,width){const A=point(a),B=point(b);c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...A);c.lineTo(...B);c.stroke();}
  for(let k=0;k<=6;k++){const t=-.9+k*.3;line([-.9,t,-.78],[.9,t,-.78],'#53617a55',dpr);line([t,-.9,-.78],[t,.9,-.78],'#53617a55',dpr);}
  if(historyShown&&!window.AstralBasementD15A?.active?.()&&!window.AstralMagicHouseD15B?.active?.()){const list=layers(),first=Math.round((list.length-1)*cutPercent/100);for(let i=first;i<list.length;i++){if(focusOnly&&i!==selected||playing&&i>selected)continue;const z=list.length===1?0:-.55+1.1*i/(list.length-1);for(const seg of list[i].segments){if(!Array.isArray(seg)||seg.length!==5)continue;line([...coord(seg),z],[(seg[2]-240)/240*.9,(105-seg[3])/105*.9,z],i===list.length-1?'#ffe36a':'#d1e1e9',Math.max(1,Number(seg[4]))*dpr);}}}
  for(const [i,item] of ((window.AstralBasementD15A?.active?.()||window.AstralMagicHouseD15B?.active?.())?[]:(window.AstralAssemblyD12B2?.preview?.(strokes)||strokes)).concat((window.AstralBasementD15A?.active?.()||window.AstralMagicHouseD15B?.active?.())?[]:(drawing?[drawing]:[])).entries()){if(item.skin||cutPercent>0&&i<Math.floor(strokes.length*cutPercent/101))continue;const edges=Array.isArray(item.edges)?item.edges:item.points.slice(1).map((_,j)=>[j,j+1]);for(const [a,b] of edges)if(item.points[a]&&item.points[b])line(item.points[a],item.points[b],/^#[0-9a-f]{6}$/i.test(item.color||'')?item.color:'#ffe36a',Math.max(1,strokeWidth(item)*h*.8));}
  if(skinPolygons.length){
   const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
   const project=([x,y,z])=>{
         const p=[x-cameraFocus[0],y-cameraFocus[1],z-cameraFocus[2]];
     const rotatedZ=-sy*p[0]+cy*p[2],depth=sp*p[1]+cp*rotatedZ,near=cameraDistance-depth;
     if(cameraTravelActive&&near<=.05)return [NaN,NaN,3.6];
     const scale=h*1.6*zoom/near;
     return [w/2+(cy*p[0]+sy*p[2])*scale,h/2-(cp*p[1]-sp*rotatedZ)*scale,3.6-near];
   };
   const visible=[];
   for(const face of skinPolygons){
    const points=face.v.map(project);
    if(points.some(p=>p[2]>=3.59))continue;
    const base=window.AstralDayNightD14I?.shade?.(face)||face.c;
    visible.push({points,color:d17mTextureFaceColor(face,face.v,base),depth:points.reduce((sum,p)=>sum+p[2],0)/points.length});
   }
   visible.sort((a,b)=>a.depth-b.depth);
   for(const face of visible){
    c.fillStyle='rgb('+face.color.map(v=>Math.round(v*255)).join(',')+')';
    c.beginPath();c.moveTo(face.points[0][0],face.points[0][1]);
    for(const p of face.points.slice(1))c.lineTo(p[0],p[1]);
    c.closePath();c.fill();
   }
  }
  paintStatus();
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw();if(!window.AstralBasementD15A?.active?.()&&!window.AstralMagicHouseD15B?.active?.()){window.AstralChalkboardB13A?.refreshMarker?.();n35PivotRender()}})}
 async function refresh(){
  if(refreshing)return;
  refreshing=true;refreshButton.disabled=true;status(words.loading);
  try{
   const year=new Date().getFullYear();
   const idxRes={ok:true,json:async()=>window.AstralLocalBoardD16ZJ.index(year)};
   if(!idxRes.ok)throw Error('Index request failed');
   const idx=await idxRes.json();const days=(idx.days||[]).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>='2026-11-17').slice(-366);
   const results=new Array(days.length);let next=0;const workers=Array.from({length:Math.min(4,days.length)},async()=>{
    let i;while((i=next++)<days.length){
     const r={ok:true,json:async()=>window.AstralLocalBoardD16ZJ.day(year,days[i])};
     if(!r.ok)throw Error('Day request failed');
     const j=await r.json();results[i]=(j.entries||[]).map(x=>({...x,_day:days[i]}));
    }
   });
   // Workers do not send any writes; only existing public marks are loaded.
   await Promise.all(workers);
   events=results.flat().filter(x=>x&&Array.isArray(x.segments)).sort((a,b)=>(a._day+' '+a.at).localeCompare(b._day+' '+b.at));
   selected=layers().length-1;loaded=true;updateDetail();buildGeometry();draw();
  }catch(e){status(words.unavailable);console.warn('Astral 3D history:',e.message)}
  finally{refreshing=false;refreshButton.disabled=false}
 }
 // Separate loader avoids depending on (and mutating) 2D journal state.
 function startRefresh(){return refresh()}
 async function activate(){
  if(active)return; if(!initGL()){const hint=$('hint');if(hint)hint.textContent=words.unsupported;return}
  active=true;document.getElementById('astral-3d-active')?.removeAttribute('id');
  $('sheet').hidden=true;more.setAttribute('aria-expanded','false');
  document.body.id='astral-3d-active';btn.textContent='3D';btn.setAttribute('aria-pressed','true');two.setAttribute('aria-pressed','false');
  status(words.loading);d15fFrameOpening();buildGeometry();draw();if(!loaded)await startRefresh();else {updateDetail();buildGeometry();draw()}
 }
 function deactivate(){
  if(!active)return;
  if(window.AstralMagicHouseD15B?.active?.())window.AstralMagicHouseD15B.close();
  if(window.AstralBasementD15A?.active?.())window.AstralBasementD15A.close();
  stopStroke();stopPlay();active=false;gyroEnabled=false;two.setAttribute('aria-pressed','true');baseSensor=null;gyro.setAttribute('aria-pressed','false');
  document.body.id='';refreshCatControls?.();btn.textContent='3D';btn.setAttribute('aria-pressed','false');pointers.clear();drawMode='draw';twoGesture=false;extras.hidden=true;
 }
 btn.addEventListener('click',()=>{if(!active)activate()});
 refreshButton.addEventListener('click',()=>{stopPlay();return refresh()});
 reset.addEventListener('click',resetView);
 cut.addEventListener('input',()=>{cutPercent=Number(cut.value);buildGeometry();schedule()});
   canvas.addEventListener('pointerdown',e=>{
   if(!cameraNavEnabled&&!cam01PresentationLocked()&&b13c10Down3D(e))return;
  e.preventDefault();canvas.setPointerCapture?.(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
     if(pointers.size===1&&!twoGesture&&drawMode==='draw'&&!cameraNavEnabled&&!cam01PresentationLocked()){if(eraseMode)b5EraserGesture=false;if(b13cTarget||b13Selecting){b13cPickPointerId=e.pointerId;b13cPickWasMulti=false;drawing=null;b13SelectPreview(e);}else startStroke(e);}
  if(pointers.size>=2){cam01ErasePending=null;twoGesture=true;b13cPickWasMulti=true;if(b13Selecting)b13Candidate=null;if(drawing&&drawing.points.length===1){drawing=null;}else if(drawing)delete drawing._snap;buildGeometry();schedule()}
  if(pointers.size===2){const p=[...pointers.values()];lastPinch=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);}
 });
   canvas.addEventListener('pointermove',e=>{
   if(!cameraNavEnabled&&!cam01PresentationLocked()&&b13c10Move3D(e))return;
  if(!pointers.has(e.pointerId))return;e.preventDefault();
  const old=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
     if(pointers.size===1&&!twoGesture){
    if(cameraNavEnabled){
      if(window.AstralArchitectD14N?.enabled?.()&&(e.buttons&2)){
       window.AstralArchitectD14N.pan(e.clientX-old.x,e.clientY-old.y);
      }else{yaw+=(e.clientX-old.x)*.009;pitch=Math.max(-1.48,Math.min(1.48,pitch+(e.clientY-old.y)*.008));cameraSyncFocus();schedule();}
      return;}
    if(b13cPickPointerId===e.pointerId&&!cam01PresentationLocked()){drawing=null;b13SelectPreview(e);return;}
   if(drawMode==='draw'&&!cam01PresentationLocked()){if(b13cTarget||b13Selecting){drawing=null;b13SelectPreview(e);}else addStrokePoint(e);return;}
       yaw=cameraTravelActive?yaw+(e.clientX-old.x)*.012:Math.max(-1.8,Math.min(1.8,yaw+(e.clientX-old.x)*.012));
    pitch=Math.max(-1.15,Math.min(1.15,pitch+(e.clientY-old.y)*.009));rotateChanged=true;cameraSyncFocus();
  }
     if(pointers.size===2){const p=[...pointers.values()],distance=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
    const dx=(e.clientX-old.x)*.5,dy=(e.clientY-old.y)*.5;
    if(cameraNavEnabled){
   if(document.body.classList.contains('astral-d16d-present')&&window.AstralViewModesD14A?.mode?.()==='free'){
    // Accumulate both touch points before moving. Per-pointer pinch deltas would
    // otherwise cancel each other when the two fingers drag together.
    const key=[...pointers.keys()].sort((a,b)=>a-b).join(':');
    const cx=(p[0].x+p[1].x)*.5,cy=(p[0].y+p[1].y)*.5;
    let g=canvas.__d16ePair;
    if(!g||g.key!==key){
      g={key,cx:cx-(e.clientX-old.x)*.5,cy:cy-(e.clientY-old.y)*.5,distance:lastPinch>0?lastPinch:distance,moved:new Set()};
      canvas.__d16ePair=g;
    }
    g.moved.add(e.pointerId);
    if(g.moved.size>=2){
      const dcx=cx-g.cx,dcy=cy-g.cy;
      const pinch=Math.log(Math.max(.2,distance/Math.max(1,g.distance)));
      if(Math.abs(pinch)>.025)d16fReactorDolly(pinch);
      else d16fReactorPan(dcx,dcy);
      g.cx=cx;g.cy=cy;g.distance=distance;g.moved.clear();
    }
    lastPinch=distance;schedule();return;
   }
   if(window.AstralSpectator4FreeD15D?.active?.()){
      // Two-finger drag moves the camera physically in XYZ. Pinch moves
      // along its forward axis with original D08e tent-door collision.
      const pinch=lastPinch>0?Math.log(Math.max(.2,distance/lastPinch)):0;
      if(Math.abs(pinch)>.045)cameraMove(Math.max(-.20,Math.min(.20,pinch*.85)),0);
      else window.AstralSpectator4FreeD15D.pan(dx,dy);
      lastPinch=distance;schedule();return;
     }if(window.AstralArchitectD14N?.enabled?.()){
      window.AstralArchitectD14N.pan(dx,dy);
     }else if(Math.abs(dx)>.1||Math.abs(dy)>.1){yaw+=dx*.008;pitch=Math.max(-1.42,Math.min(1.42,pitch+dy*.006));cameraSyncFocus();}if(lastPinch>0){const step=Math.log(Math.max(.2,distance/lastPinch))*.9;if(Math.abs(step)>.002)cameraMove(step,0);}lastPinch=distance;schedule();return;}
   if(Math.abs(dx)+Math.abs(dy)>.1){yaw=Math.max(-1.8,Math.min(1.8,yaw+dx*.012));pitch=Math.max(-1.15,Math.min(1.15,pitch+dy*.009));rotateChanged=true;}
   if(lastPinch>0)zoom=Math.max(.65,Math.min(2.4,zoom*distance/lastPinch));lastPinch=distance;}
  schedule();
 });
   function endPointer(e){
   if(!cameraNavEnabled&&!cam01PresentationLocked()&&b13c10End3D(e))return;
  // A/B point picking never falls through into stopStroke() or drawing history.
  if(b13cPickPointerId===e.pointerId){
   const valid=pointers.has(e.pointerId)&&pointers.size===1&&!twoGesture&&!b13cPickWasMulti&&e.type==='pointerup';
   pointers.delete(e.pointerId);
   b13cPickPointerId=null;
   if(pointers.size<2)lastPinch=0;
   if(!pointers.size){twoGesture=false;b5EraserGesture=false;}
   drawing=null;resumeAnchor=null;
   if(valid&&!cam01PresentationLocked())b13LockAt(e);
   else if(e.type!=='pointerup')paintStatus(en?'3D point selection canceled':'3D-pisteen valinta peruttu');
   b13cSyncUI();schedule();
   return;
  }
  if(!pointers.has(e.pointerId))return;
  if(pointers.size===1&&cam01ErasePending){const pending=cam01ErasePending;cam01ErasePending=null;if(e.type==='pointerup'&&!twoGesture&&eraseMode&&drawMode==='draw'&&!cameraNavEnabled&&!cam01PresentationLocked()){for(const point of pending)eraseAt(point);}}
  if(e.type!=='pointerup'||cam01PresentationLocked()){drawing=null;cam01ErasePending=null;buildGeometry();schedule();}
  pointers.delete(e.pointerId);if(!pointers.size)b5EraserGesture=false;if(pointers.size<2)lastPinch=0;
  if(pointers.size===1){
   // Keep a camera gesture latched until all fingers are lifted, unless an intentional stroke was already in progress.
   twoGesture=!drawing;
   if(drawMode==='draw'&&drawing&&!b13cTarget&&!b13Selecting){
    const q=drawing.points[drawing.points.length-1],p=[...pointers.values()][0];
    drawing._snap={point:q.slice(),depth:projectEndpoint(q).depth,x:p.x,y:p.y};
   }
  }else if(pointers.size===0){
   const choosing=drawMode==='draw'&&(b13cTarget||b13Selecting);
   if(choosing&&e.type==='pointerup'&&!twoGesture&&!cam01PresentationLocked()){drawing=null;b13LockAt(e);}
   twoGesture=false;if(drawMode==='draw'&&!choosing)stopStroke();
   if(rotateChanged&&!planeLocked&&!cameraNavEnabled)newPlane();
   rotateChanged=false;paintStatus();
  }
 }
 canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);canvas.addEventListener('lostpointercapture',endPointer);
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.65,Math.min(2.4,zoom*(e.deltaY>0?.92:1.08)));schedule()},{passive:false});
 canvas.addEventListener('contextmenu',e=>{if(window.AstralArchitectD14N?.enabled?.()){e.preventDefault();}});
 canvas.addEventListener('keydown',e=>{
     if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;e.preventDefault();
   if(cameraNavEnabled){if(e.key==='ArrowUp')cameraMove(.12);else if(e.key==='ArrowDown')cameraMove(-.12);else if(e.key==='ArrowLeft'){yaw-=.1;cameraSyncFocus();}else if(e.key==='ArrowRight'){yaw+=.1;cameraSyncFocus();}else if(e.key==='+')cameraMove(.12);else if(e.key==='-')cameraMove(-.12);schedule();return;}
  if(e.key==='ArrowLeft')yaw-=.12;if(e.key==='ArrowRight')yaw+=.12;
  if(e.key==='ArrowUp')pitch-=.1;if(e.key==='ArrowDown')pitch+=.1;
  if(e.key==='+')zoom=Math.min(2.4,zoom*1.1);if(e.key==='-')zoom=Math.max(.65,zoom/1.1);
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){rotateChanged=true;endRotate()}
  schedule();
 });
 gyro.addEventListener('click',async()=>{
  if(gyroEnabled){gyroEnabled=false;gyro.setAttribute('aria-pressed','false');endRotate();return}
  const D=window.DeviceOrientationEvent;if(!D){status(words.unsupported);return}
  try{if(typeof D.requestPermission==='function'&&(await D.requestPermission())!=='granted')return;
   gyroEnabled=true;baseSensor=sensor?{...sensor}:null;drawMode='turn';turn.textContent=en?'Draw':'Piirrä';turn.setAttribute('aria-pressed','true');gyro.setAttribute('aria-pressed','true');paintStatus();
  }catch(_){status(words.unsupported)}
 });
 calibrate.addEventListener('click',()=>{if(sensor){baseSensor={...sensor};yaw=0;pitch=0;schedule()}});
 window.addEventListener('deviceorientation',e=>{
  if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
  sensor={beta:e.beta,gamma:e.gamma};
  if(!active||!gyroEnabled)return;
  if(!baseSensor)baseSensor={...sensor};
  const sx=Number($('sens-x')?.value||1),sy=Number($('sens-y')?.value||1);
  const delta=(a,b)=>((a-b+540)%360)-180;
  yaw=Math.max(-1.8,Math.min(1.8,activePlane().yaw+delta(sensor.gamma,baseSensor.gamma)*Math.PI/180*sx*1.6));
  pitch=Math.max(-1.15,Math.min(1.15,activePlane().pitch+delta(sensor.beta,baseSensor.beta)*Math.PI/180*sy*1.3));rotateChanged=true;
  schedule();
 },{passive:true});
 window.addEventListener('resize',schedule,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopPlay();gyroEnabled=false;gyro.setAttribute('aria-pressed','false')}});

 window.Astral3MFEditorD12=Object.freeze({
  planeId:()=>planeId,
  proxies:()=>strokes.filter(s=>s._3mf).map(s=>({name:s.name,_3mf:{...s._3mf}})),
  addParts(parts){
   if(!Array.isArray(parts)||!parts.length||strokes.length+parts.length>2048)return false;
   if(!parts.every(p=>p&&Array.isArray(p.points)&&p.points.length===4&&p.points.every(v=>v.every(Number.isFinite))))return false;
   stopStroke();remember();const first=strokes.length;
   for(const p of parts){strokes.push(p);b13c7Attach(p);}
   selectedObject=first;changed();n3Update();return true;
  },
  invalidate:()=>{buildGeometry();schedule();},
  count:()=>strokes.length,
  selected:()=>selectedObject
 });
 document.addEventListener('astral:d16s-style',()=>{if(active){buildGeometry();schedule();}});
 window.AstralBoard3D=Object.freeze({version:'02CZ',activate:()=>activate(),getStatus:()=>({camera:window.AstralCameraControlsD08e?.status?.(),active,loaded,entries:events.length,cutPercent,selectedLayer:selected,focusOnly,playing,refreshing,gyroEnabled,webglReady:!!gl,renderer:gl?'webgl':software?'canvas':'none',drawMode,planeId,planes:planes.length,strokes:strokes.length,saveError,magnetOn,shapeTool,planeLocked,selectedObject,undoCount:undoStack.length,redoCount:redoStack.length,writes:0})});
 // 02CZ: shared, real controls and editable wireframe drawing aids.
 let ink='#ffe36a',penWidth=.008,shapeTool='free',eraseMode=false,planeLocked=false,selectedObject=-1;
 const undoStack=[],redoStack=[];
 const snapshot=()=>JSON.stringify({planes,strokes,planeId,anchors3d:b13cExport()});
 function remember(){undoStack.push(snapshot());if(undoStack.length>30)undoStack.shift();redoStack.length=0;}
 function restoreEdit(value){const d=JSON.parse(value);planes=d.planes;strokes=d.strokes;planeId=d.planeId;drawing=null;selectedObject=Math.min(selectedObject,strokes.length-1);b13cRestore(d.anchors3d);changed();}
 function undoEdit(){if(drawing){drawing=null;buildGeometry();schedule();return}if(!undoStack.length&&strokes.length){remember();strokes.pop();changed();return}if(!undoStack.length)return;redoStack.push(snapshot());restoreEdit(undoStack.pop());}
 function redoEdit(){if(!redoStack.length)return;undoStack.push(snapshot());restoreEdit(redoStack.pop());}
 function changed(){window.AstralRoomFollowD16I?.onChanged?.(strokes,window.AstralAnimationBridge?.resolve);localSave();buildGeometry();schedule();updateObjects();if(window.AstralRecentFive3DB13C9?.redraw)window.AstralRecentFive3DB13C9.redraw();paintStatus();if(window.AstralChalkboardB13C6)b13c6UpdateUI();if(window.AstralChalkboardB13C)b13cSyncUI();}
/* K055M — In-memory preview of existing XYZ geometry.
   One scene, one history entry on commit; no navigation and no autosave on drag. */
let k055mState=null;
const k055mCopy=p=>p.map(q=>q.slice());
function k055mValid(s){return Array.isArray(s?.points)&&s.points.length>0&&s.points.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))}
function k055mBase(s){
 const known=s._k055gExplode?.base;
 if(Array.isArray(known)&&known.length===s.points.length&&known.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)))return k055mCopy(known);
 const offset=s.towerExplosion?.offset;
 if(Array.isArray(offset)&&offset.length===3&&offset.every(Number.isFinite)){
  return s.points.map(p=>p.map((v,k)=>+(v-offset[k]).toFixed(7)));
 }
 return k055mCopy(s.points);
}
function k055mCurrent(group='*'){
 const list=strokes.filter(s=>k055mValid(s)&&(group==='*'||s._n3===group));
 return {count:list.length,percent:Number(list[0]?._k055gExplode?.amount??list[0]?.towerExplosion?.percent??0)||0};
}
function k055mPreview(group='*',percent=0){
 if(!active||drawMode!=='turn'&&window.AstralToolMode?.getMode?.()!=='explode')return {ok:false,reason:'inactive'};
 const pct=Number(percent);
 if(!Number.isFinite(pct))return {ok:false,reason:'percent'};
 const target=Math.max(0,Math.min(100,pct));
 if(!k055mState){
  const original=strokes.map(s=>k055mValid(s)?k055mCopy(s.points):null);
  const base=strokes.map(s=>k055mValid(s)?k055mBase(s):null);
  k055mState={before:snapshot(),original,base,metadata:strokes.map(s=>s.towerExplosion?JSON.parse(JSON.stringify(s.towerExplosion)):null),oldExplode:strokes.map(s=>s._k055gExplode?JSON.parse(JSON.stringify(s._k055gExplode)):null)};
 }
 const state=k055mState;
 const chosen=strokes.map((s,i)=>({s,i})).filter(({s})=>k055mValid(s)&&(group==='*'||s._n3===group));
 const count=chosen.length,points=chosen.reduce((n,{s})=>n+s.points.length,0);
 if(count<2||count>160||points>12000)return {ok:false,reason:'limits',count,points};
 const centers=chosen.map(({i})=>[0,1,2].map(k=>state.base[i].reduce((sum,p)=>sum+p[k],0)/state.base[i].length));
 const mid=[0,1,2].map(k=>centers.reduce((sum,c)=>sum+c[k],0)/centers.length);
 const distance=c=>Math.hypot(...c.map((v,k)=>v-mid[k]));
 const range=Math.max(.04,...centers.map(distance)),spread=range*1.45*target/100;
 const selected=new Map(chosen.map((x,j)=>[x.i,j]));
 for(let i=0;i<strokes.length;i++){
  const s=strokes[i],points0=state.original[i];
  if(!points0)continue;
  if(!selected.has(i)){
   s.points=k055mCopy(points0);
   if(state.oldExplode[i])s._k055gExplode=JSON.parse(JSON.stringify(state.oldExplode[i]));
   else delete s._k055gExplode;
   if(state.metadata[i])s.towerExplosion=JSON.parse(JSON.stringify(state.metadata[i]));
   continue;
  }
  const j=selected.get(i),c=centers[j];
  let radial=c.map((v,k)=>v-mid[k]),norm=Math.hypot(...radial);
  if(norm<1e-6){const theta=j*2.3999632297;radial=[Math.cos(theta),(j-(count-1)/2)/Math.max(1,count),Math.sin(theta)];norm=Math.hypot(...radial)}
  let offset=radial.map(v=>spread*v/norm);
  // Existing K055F Burj tower: retain its exact original explosion axis/tier
  // rather than switching to generic radial scattering on first slider move.
  const previous=state.metadata[i],oldPercent=Number(previous?.percent);
  if(previous?.version===1&&oldPercent>0&&Array.isArray(previous.offset)&&previous.offset.length===3&&previous.offset.every(Number.isFinite))
   offset=previous.offset.map(v=>v*target/oldPercent);
  s.points=state.base[i].map(p=>p.map((v,k)=>+(v+offset[k]).toFixed(7)));
  s._k055gExplode={version:1,base:k055mCopy(state.base[i]),amount:target,group};
  if(s.towerExplosion){s.towerExplosion.percent=target;s.towerExplosion.offset=offset.slice()}
 }
 buildGeometry();schedule();updateObjects();
 state.last={group,percent:target,count};
 return {ok:true,...state.last};
}
function k055mCancel(){
 if(!k055mState)return false;
 const restore=JSON.parse(k055mState.before);
 strokes=restore.strokes;k055mState=null;
 buildGeometry();schedule();updateObjects();paintStatus();
 return true;
}
function k055mCommit(){
 if(!k055mState?.last)return false;
 const before=k055mState.before;
 if(snapshot()===before){k055mState=null;return false}
 undoStack.push(before);if(undoStack.length>30)undoStack.shift();redoStack.length=0;
 k055mState=null;
 changed();return true;
}
window.AstralK055MScene=Object.freeze({
 version:'K055M',preview:k055mPreview,cancel:k055mCancel,commit:k055mCommit,
 current:k055mCurrent,status:()=>({previewActive:!!k055mState,last:k055mState?.last||null})
});

/* K055N: reversible N3 group transformation, original N3 owns group/pivot. */
let k055nPending=null;
const k055nCopy=p=>p.map(q=>q.slice());
const k055nRig=s=>s?.catRig===1||/astral-cat|puppet|sätky|satky/i.test(String(s?.libraryModel||''));
function k055nValues(v){
 const dx=Number(v?.dx),dy=Number(v?.dy),dz=Number(v?.dz),
   degrees=Number(v?.degrees),scale=Number(v?.scale),axis=v?.axis,
   scaleAxis=v?.scaleAxis===undefined||v?.scaleAxis===null?null:({x:0,y:1,z:2}[v.scaleAxis]);
 if(![dx,dy,dz,degrees,scale].every(Number.isFinite)||![0,1,2,'x','y','z'].includes(axis)||
    !(scaleAxis===null||[0,1,2].includes(scaleAxis)))return null;
 if([dx,dy,dz].some(n=>Math.abs(n)>10)||Math.abs(degrees)>180||scale<.25||scale>2)return null;
 return {move:[dx,dy,dz],angle:degrees*Math.PI/180,scale,scaleAxis,axis:typeof axis==='number'?axis:({x:0,y:1,z:2}[axis])};
}
function k055nPreview(v){
 const args=k055nValues(v);if(!args)return {ok:false,reason:'range'};
 if(!k055nPending)window.AstralK055MScene?.cancel?.();
 const originalMembers=n3Safe();
 const members=window.AstralRoomFollowD16I?.extendSelection?.(originalMembers,window.AstralAnimationBridge?.resolve,strokes)||originalMembers;
 if(!Array.isArray(members)||!members.length)return {ok:false,reason:'selection'};
 if(members.some(k055nRig))return {ok:false,reason:'rig'};
 const pointCount=members.reduce((n,s)=>n+(s.points?.length||0),0);
 if(members.length>160||pointCount>12000)return {ok:false,reason:'limits'};
 const indices=members.map(s=>strokes.indexOf(s));
 if(indices.some(i=>i<0)||members.some(s=>!Array.isArray(s.points)||s.points.some(p=>!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))))return {ok:false,reason:'geometry'};
 if(k055nPending&&JSON.stringify(indices)!==JSON.stringify(k055nPending.indices))return {ok:false,reason:'selectionChanged'};
 if(!k055nPending){
  const pivot=window.AstralRoomFollowD16I?.nativePivot?.(originalMembers,members,n3Pivot)||n3Pivot(members);
  if(!Array.isArray(pivot)||pivot.length!==3||!pivot.every(Number.isFinite))return {ok:false,reason:'pivot'};
  k055nPending={indices,initial:indices.map(i=>k055nCopy(strokes[i].points)),pivot:pivot.slice(),before:snapshot(),last:null};
 }
 const state=k055nPending,{move,angle,scale,axis,scaleAxis}=args,ct=Math.cos(angle),st=Math.sin(angle),transformed=[];
 for(const initial of state.initial){
  const pts=[];
  for(const p of initial){
   const r=p.map((v,k)=>(v-state.pivot[k])*(scaleAxis===null||scaleAxis===k?scale:1));
   const a=(axis+1)%3,b=(axis+2)%3,x=r[a],y=r[b];
   r[a]=ct*x-st*y;r[b]=st*x+ct*y;
   const target=r.map((v,k)=>+(v+state.pivot[k]+move[k]).toFixed(7));
   if(target.some(v=>!Number.isFinite(v)||Math.abs(v)>1e6))return {ok:false,reason:'bounds'};
   pts.push(target);
  }
  transformed.push(pts);
 }
 for(let j=0;j<state.indices.length;j++)strokes[state.indices[j]].points=transformed[j];
 state.last={count:members.length,group:n3Id||'',pivot:state.pivot.slice()};
 buildGeometry();schedule();updateObjects();
 return {ok:true,count:state.last.count,pivot:state.last.pivot};
}
function k055nCancel(){
 if(!k055nPending)return false;
 for(let j=0;j<k055nPending.indices.length;j++){
  const i=k055nPending.indices[j];if(strokes[i])strokes[i].points=k055nCopy(k055nPending.initial[j]);
 }
 k055nPending=null;buildGeometry();schedule();updateObjects();return true;
}
function k055nCommit(){
 if(!k055nPending?.last)return false;
 const before=k055nPending.before;
 if(snapshot()===before){k055nPending=null;return false}
 undoStack.push(before);if(undoStack.length>30)undoStack.shift();redoStack.length=0;
 k055nPending=null;changed();return true;
}
window.AstralK055NScene=Object.freeze({
 version:'K055N',preview:k055nPreview,cancel:k055nCancel,commit:k055nCommit,
 status:()=>({active:!!k055nPending,count:k055nPending?.last?.count||0,pivot:k055nPending?.pivot||null})
});
/* D14m: native keyboard bridge only. Reuse N3/K055N geometry transactions,
   B13C7 anchors, K055P selection and the existing 02CZ undo stack. */
const d14mValid3=()=>active&&stage.dataset.view==='3d'&&document.body.id==='astral-3d-active'&&!window.AstralBasementD15A?.active?.()&&!window.AstralMagicHouseD15B?.active?.();
function d14mFocus(){
 if(!d14mValid3())return false;
 const members=n3Members();if(!members.length)return false;
 const points=members.flatMap(s=>Array.isArray(s.points)?s.points:[]).filter(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite));
 if(!points.length)return false;
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const p of points)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);}
 cameraStopTween();window.AstralViewModesD14A?.setMode?.('free');
 cameraTravelActive=false;cameraEyePosition=null;
 cameraFocus=lo.map((v,i)=>(v+hi[i])/2);
 cameraDistance=Math.max(.55,Math.min(10,1.1+Math.hypot(...lo.map((v,i)=>hi[i]-v))*2));
 zoom=1;buildGeometry();schedule();return true;
}
function d14mDuplicate(){
 if(!d14mValid3()||strokes.length>=2048||selectedObject<0||!strokes[selectedObject])return false;
 const st=strokes[selectedObject];
 // A single unlinked shape can be duplicated; joint rigs, full model groups, 3MF and
 // cross-object magnets must use their existing native creation/assembly tools.
 if(st._n3||st._b13cLink||st.catRig||st._3mf||st.libraryModel||st.towerExplosion)return false;
 if(!Array.isArray(st.points)||!st.points.length||st.points.length>3000||
    st.points.some(p=>!Array.isArray(p)||p.length!==3||p.some(v=>!Number.isFinite(v))))return false;
 const copy=JSON.parse(JSON.stringify(st));
 delete copy._b13cUID;delete copy._b13c7;delete copy._b13cLink;delete copy._n3;
 delete copy._k055gExplode;delete copy._3mf;delete copy.towerExplosion;
 const uid='d14m-'+Date.now().toString(36)+'-'+Math.round(Math.random()*1e6).toString(36);
 copy.sourceId=uid;copy.name=(String(st.name||'Kohde').slice(0,74))+(en?' copy':' kopio');
 copy.points=st.points.map(p=>[p[0]+.17,p[1],p[2]]);
 remember();strokes.push(copy);selectedObject=strokes.length-1;
 b13c7Attach(copy);changed();n3Id='';n3Update();return true;
}
function d14mSnap(dx,dy,dz,axis){
 if(!['x','y','z'].includes(axis))return [dx,dy,dz];
 const parts=n3Members();const pivot=parts.length?n3Pivot(parts):null;
 if(!pivot||!pivot.every(Number.isFinite))return[dx,dy,dz];
 const i={x:0,y:1,z:2}[axis],desired=pivot[i]+[dx,dy,dz][i],moving=new Set(parts);
 let nearest=null,dist=.18;
 for(const part of strokes){
  if(moving.has(part))continue;
  const anchors=b13c7Attach(part)?.anchors||[];
  for(const anchor of anchors){
   if(!anchor.locked)continue;
   const d=Math.abs(anchor.point[i]-desired);
   if(d<dist){nearest=anchor.point[i];dist=d;}
  }
 }
 if(nearest===null)return[dx,dy,dz];
 const r=[dx,dy,dz];r[i]=nearest-pivot[i];return r;
}
window.AstralShortcutNativeD14M=Object.freeze({
 version:'D14m',active:d14mValid3,
 status:()=>({active:d14mValid3(),selectedObject,group:n3Id,selected:!!strokes[selectedObject],
  selectedType:strokes[selectedObject]?.shape||'',n3Mode,undoCount:undoStack.length,redoCount:redoStack.length}),
 transform:data=>{
  if(!d14mValid3()||n3Mode!=='off')return{ok:false,reason:'mode'};
  stopStroke();
  return window.AstralK055NScene?.preview?.(data)||{ok:false,reason:'missing'};
 },
 commit:()=>!!window.AstralK055NScene?.commit?.(),
 cancel:()=>!!window.AstralK055NScene?.cancel?.(),
 snap:d14mSnap,
 undo:()=>{if(!d14mValid3()||!undoStack.length)return false;undoEdit();n3Update();return true},
 redo:()=>{if(!d14mValid3()||!redoStack.length)return false;redoEdit();n3Update();return true},
 select:()=>d14mValid3()&&!!window.AstralK055PSelection?.arm?.(),
 focus:d14mFocus,
 resetView:()=>{if(!d14mValid3())return false;cameraResetState();yaw=0;pitch=0;zoom=1;buildGeometry();schedule();return true},
 duplicate:d14mDuplicate,
 save:()=>{if(!d14mValid3())return false;localSave();return !saveError}
});



 
/* ASTRAL_B5_3D_ERASER: touch an edge or point; remove one local 3D object. */
let b5EraserGesture=false;
let cam01ErasePending=null;
/* ASTRAL_B8_ERASER_DIAMETER */
let b8Diameter3=40;
function eraseAt(e){
 let best=-1,bestDistance=b8Diameter3/2;
 const px=e.clientX,py=e.clientY;
 for(let i=0;i<strokes.length;i++){
  const item=strokes[i];
  if(!Array.isArray(item.points)||!item.points.length)continue;
  const projections=item.points.map(q=>projectEndpoint(q));
  const consider=(p,q)=>{
   if(!p||!q||!Number.isFinite(p.x)||!Number.isFinite(q.x))return;
   const dx=q.x-p.x,dy=q.y-p.y;
   const t=Math.max(0,Math.min(1,((px-p.x)*dx+(py-p.y)*dy)/Math.max(.00001,dx*dx+dy*dy)));
   const distance=Math.hypot(px-p.x-t*dx,py-p.y-t*dy);
   if(distance<bestDistance){bestDistance=distance;best=i;}
  };
  if(Array.isArray(item.edges)&&item.edges.length){
   for(const edge of item.edges){
    if(!Array.isArray(edge)||edge.length<2)continue;
    consider(projections[edge[0]],projections[edge[1]]);
   }
  }else{
   for(let j=1;j<projections.length;j++)consider(projections[j-1],projections[j]);
  }
  for(const p of projections)consider(p,p);
 }
 if(best<0)return;
 if(!b5EraserGesture){remember();b5EraserGesture=true;}
 const removed=strokes.splice(best,1)[0];
 selectedObject=-1;
 if(removed?.bridgeType==='planar-2d'&&br3Enabled){
  br3Enabled=false;br3Conflict=false;br3Save();br3Draw();
 }
 changed();
}

const stage=$('stage');stage.dataset.version='02CZ';
 const ui=document.createElement('div');ui.id='cz-top';
 stage.append(ui);ui.append(choice,more);
 const button=(fi,english,fn,id)=>{const b=document.createElement('button');b.type='button';b.textContent=en?english:fi;if(id)b.id=id;b.addEventListener('click',fn);return b;};
 const toolsButton=button('Lisää','More',()=>{toolsPanel.hidden=!toolsPanel.hidden;toolsButton.setAttribute('aria-expanded',String(!toolsPanel.hidden));},'cz-tools');ui.append(toolsButton);
 const dock=document.createElement('div');dock.id='cz-dock';stage.append(dock);
 const twoDock=document.createElement('div');twoDock.id='cz-2d-dock';
 const threeDock=document.createElement('div');threeDock.id='cz-3d-dock';dock.append(twoDock,threeDock);
 for(const id of ['zoom-out','zoom-in','drawing-mode','crop']){const el=$(id);twoDock.append(el);if(id!=='drawing-mode'){el.classList.remove('hotspot');el.textContent=id==='zoom-out'?'−':id==='zoom-in'?'+':(en?'Crop':'Rajaa');}}
 const controls=document.createElement('div');controls.className='cz-row';threeDock.append(controls);
 const zoomOut=button('−','−',()=>{zoom=Math.max(.3,zoom/1.15);schedule();},'cz-zoom-out');zoomOut.setAttribute('aria-label',en?'Zoom out':'Loitonna');
 const zoomIn=button('+','+',()=>{zoom=Math.min(5,zoom*1.15);schedule();},'cz-zoom-in');zoomIn.setAttribute('aria-label',en?'Zoom in':'Lähennä');
 const finger=button('Sormi','Finger',()=>{gyroEnabled=false;gyro.setAttribute('aria-pressed','false');if(drawMode==='turn')endRotate();syncUI();},'cz-finger');
 controls.append(zoomOut,zoomIn,gyro,finger,turn);
 gyro.textContent='Gyro';gyro.id='cz-gyro';turn.id='cz-turn';
 const second=document.createElement('div');second.className='cz-row';threeDock.append(second);
 const redo=button('Tee uudelleen','Redo',redoEdit,'cz-redo');
 undo.id='cz-undo';second.append(undo,redo,magnetButton);
 const cutButton=button('Leikkaus','Cut',()=>{toolsPanel.hidden=false;cut.focus();toolsButton.setAttribute('aria-expanded','true');},'cz-cut');second.append(cutButton);
 const toolsPanel=document.createElement('section');toolsPanel.id='cz-panel';toolsPanel.hidden=true;toolsPanel.setAttribute('aria-label',en?'3D tools':'3D-työkalut');stage.append(toolsPanel);
 const head=document.createElement('div');head.className='cz-row';toolsPanel.append(head);
 const title=document.createElement('strong');title.textContent=en?'3D tools':'3D-työkalut';head.append(title,button('Sulje','Close',()=>{toolsPanel.hidden=true;toolsButton.setAttribute('aria-expanded','false');}));
 const row=()=>{const r=document.createElement('div');r.className='cz-row';toolsPanel.append(r);return r;};
 const labeled=(fi,english,el,parent)=>{const l=document.createElement('label');l.append(document.createTextNode(en?english:fi),el);parent.append(l);return el;};
 const penRow=row(),colorInput=document.createElement('input');colorInput.type='color';colorInput.value=ink;colorInput.id='cz-color';colorInput.addEventListener('input',()=>{ink=colorInput.value;});labeled('Väri','Color',colorInput,penRow);
 const widthInput=document.createElement('input');widthInput.type='range';widthInput.min='2';widthInput.max='24';widthInput.value='8';widthInput.id='cz-width';widthInput.addEventListener('input',()=>{penWidth=Number(widthInput.value)/1000;});labeled('Paksuus','Width',widthInput,penRow);
 const modeRow=row();
 const free=button('Vapaa piirto','Freehand',()=>setTool('free'), 'cz-free');
 const straight=button('Suora viiva','Straight line',()=>setTool('line'),'cz-line');
 const eraser=button('Pyyhi kohde','Erase object',()=>setTool('erase'),'cz-erase');modeRow.append(free,straight,eraser,button('Uusi viiva','New stroke',()=>{stopStroke();resumeAnchor=null;paintStatus(en?'New stroke':'Uusi viiva')},'cz-new-stroke'));
 function setTool(tool){stopStroke();resumeAnchor=null;b13Selecting=false;b13ContinueActive=false;b13Armed=false;b13Candidate=null;if(magnetOn){magnetOn=false;magnetLabel();}shapeTool=tool;eraseMode=tool==='erase';if(drawMode==='turn')endRotate();gyroEnabled=false;gyro.setAttribute('aria-pressed','false');for(const [b,t] of [[free,'free'],[straight,'line'],[eraser,'erase']])b.setAttribute('aria-pressed',String(tool===t));paintStatus(en?'Draw on the board':'Piirrä taululle');b5Sync3DEraserButton();b8SyncThree();b13SyncUI();}
 const formRow=row(),shape=document.createElement('select');shape.id='cz-shape';
 for(const [v,fi,english] of [['line','Viiva','Line'],['circle','Ympyrä','Circle'],['plane','Taso','Plane'],['cube','Kuutio','Cube'],['sphere','Pallo','Sphere'],['cylinder','Sylinteri','Cylinder'],['cone','Kartio','Cone']]){const o=document.createElement('option');o.value=v;o.textContent=en?english:fi;shape.append(o);}
 labeled('Perusmuoto','Shape',shape,formRow);formRow.append(button('Lisää muoto','Add shape',()=>addShape(shape.value),'cz-add-shape'));
 const shapeHint=document.createElement('p');shapeHint.textContent=en?'Wireframe guides. Select an object below to move, scale or rotate it.':'Rautalankamuodot piirron avuksi. Valitse kohde alta ja säädä paikkaa, kokoa tai kiertoa.';toolsPanel.append(shapeHint);
 function addShape(kind){if(strokes.length>=2048){paintStatus(en?'Object limit reached':'Kohderaja saavutettu');return}const points=[],edges=[];
  const vertex=q=>(points.push(q),points.length-1),edge=(a,b)=>edges.push([a,b]);
  function ring(axis,height,radius=.45){const ids=[];for(let i=0;i<32;i++){const a=i*Math.PI/16,q=axis==='y'?[radius*Math.cos(a),height,radius*Math.sin(a)]:axis==='x'?[height,radius*Math.cos(a),radius*Math.sin(a)]:[radius*Math.cos(a),radius*Math.sin(a),height];ids.push(vertex(q));}for(let i=0;i<32;i++)edge(ids[i],ids[(i+1)%32]);return ids;}
  if(kind==='line'){edge(vertex([-.45,0,0]),vertex([.45,0,0]));}
  if(kind==='circle')ring('z',0);
  if(kind==='plane'){const ids=[[-.45,-.45,0],[.45,-.45,0],[.45,.45,0],[-.45,.45,0]].map(vertex);ids.forEach((v,i)=>edge(v,ids[(i+1)%4]));}
  if(kind==='cube'){for(const x of [-.4,.4])for(const y of [-.4,.4])for(const z of [-.4,.4])vertex([x,y,z]);for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)if(points[i].filter((v,k)=>v!==points[j][k]).length===1)edge(i,j);}
  if(kind==='sphere'){for(const axis of ['x','y','z'])ring(axis,0);for(const y of [-.3,.3])ring('y',y,Math.sqrt(.45**2-y*y));}
  if(kind==='cylinder'){const a=ring('y',-.45),b=ring('y',.45);for(let i=0;i<32;i+=4)edge(a[i],b[i]);}
  if(kind==='cone'){const a=ring('y',-.4),tip=vertex([0,.5,0]);for(let i=0;i<32;i+=4)edge(a[i],tip);}
  remember();strokes.push({plane:planeId,points,edges,color:ink,width:penWidth,shape:kind});selectedObject=strokes.length-1;changed();
 }
 const objectRow=row(),objects=document.createElement('select');objects.id='cz-object';labeled('Muokkaa kohdetta','Edit object',objects,objectRow);
 // D12a: current object editor, never a new canvas or separate cutting control.
 const d12Import=document.createElement('button');d12Import.type='button';d12Import.id='astral-3mf-import';
 d12Import.textContent='Tuo 3MF';d12Import.style.cssText='min-height:36px';
 const d12File=document.createElement('input');d12File.type='file';d12File.accept='.3mf';d12File.hidden=true;
 const d12Notice=document.createElement('span');d12Notice.setAttribute('role','status');d12Notice.id='astral-3mf-status';
 d12Notice.style.cssText='display:block;width:100%;font-size:11px;overflow-wrap:anywhere;color:inherit';
 const d12Example=document.createElement('button');d12Example.type='button';d12Example.id='astral-3mf-example';
 d12Example.textContent='Kokeile 3MF';d12Example.style.cssText='min-height:36px';
 objectRow.append(d12Import,d12Example,d12File,d12Notice);
 d12Example.addEventListener('click',()=>window.Astral3MFD12?.example?.());
 d12Import.addEventListener('click',()=>d12File.click());
 d12File.addEventListener('change',async()=>{
  const file=d12File.files?.[0];if(file)await window.Astral3MFD12?.importFile?.(file);
  d12File.value='';
 });
 setTimeout(()=>window.Astral3MFD12?.setNotice?.(d12Notice),0);

 objects.addEventListener('change',()=>{selectedObject=Number(objects.value);if(strokes[selectedObject])b13c6Focus(strokes[selectedObject],0);else{b13c6FocusId=null;b13c6FocusVertex=null;b13c6UpdateUI();b13c6DrawMarkers()}});
 const names={line:en?'Line':'Viiva',circle:en?'Circle':'Ympyrä',plane:en?'Plane':'Taso',cube:en?'Cube':'Kuutio',sphere:en?'Sphere':'Pallo',cylinder:en?'Cylinder':'Sylinteri',cone:en?'Cone':'Kartio'};
 function updateObjects(){if(!objects)return;objects.replaceChildren();const none=document.createElement('option');none.value='-1';none.textContent=en?'Select object':'Valitse kohde';objects.append(none);strokes.forEach((s,i)=>{const o=document.createElement('option');o.value=i;o.textContent=(i+1)+'. '+(s.name||names[s.shape]||(en?'Stroke':'Veto'));objects.append(o);});objects.value=String(selectedObject);undo.disabled=!strokes.length&&!undoStack.length;redo.disabled=!redoStack.length;}
 const transform=row(),axis=document.createElement('select');axis.id='cz-axis';for(const v of ['X','Y','Z']){const o=document.createElement('option');o.value=v;o.textContent=v;axis.append(o);}labeled('Akseli','Axis',axis,transform);
 function transformObject(type,amount){const obj=strokes[selectedObject];if(!obj){paintStatus(en?'Select an object first':'Valitse ensin kohde');return}remember();const a=['X','Y','Z'].indexOf(axis.value),center=[0,1,2].map(k=>obj.points.reduce((sum,q)=>sum+q[k],0)/obj.points.length);obj.points=obj.points.map(q=>{if(type==='move')return q.map((v,k)=>v+(k===a?amount:0));let v=q.map((x,k)=>x-center[k]);if(type==='scale')v=v.map(x=>x*amount);else{const b=(a+1)%3,c=(a+2)%3,t=v[b];v[b]=t*Math.cos(amount)-v[c]*Math.sin(amount);v[c]=t*Math.sin(amount)+v[c]*Math.cos(amount);}return v.map((x,k)=>x+center[k]);});changed();}
 transform.append(button('Siirrä −','Move −',()=>transformObject('move',-.1)),button('Siirrä +','Move +',()=>transformObject('move',.1)));
 const resizeRow=row();resizeRow.append(button('Pienennä','Smaller',()=>transformObject('scale',.9)),button('Suurenna','Larger',()=>transformObject('scale',1.1)),button('Kierrä −15°','Rotate −15°',()=>transformObject('rotate',-Math.PI/12)),button('Kierrä +15°','Rotate +15°',()=>transformObject('rotate',Math.PI/12)));
 /* CP-N3.1 · Real XYZ group transforms. Changes use the same stroke model and undo history. */
 let gestureCenter=null;
 let n3Id='',n3Mode='off',n3Count=0;
 const n3Touches=new Map();
 function applySkin(kind,all){
  const items=all?strokes:[strokes[selectedObject]].filter(Boolean);
  if(!items.length){paintStatus(en?'Select an object first':'Valitse ensin kohde');return}
  const edits=items.map(item=>[item,kind?window.AstralSkin.fit(item,kind):null]).filter(([item,skin])=>kind?skin:item.skin);
  if(!edits.length)return;
  remember();
  for(const [item,skin] of edits){if(skin)item.skin=skin;else delete item.skin;}
  changed();
 }
 refreshCatControls=window.AstralCatJoints.controls({wrap,en,strokes:()=>strokes,project:projectEndpoint,remember,preview:()=>{buildGeometry();schedule();},commit:changed});
 window.AstralSkinEditor={apply:applySkin,objects:()=>strokes.map((s,i)=>s.name||s.sourceId||((en?'Object ':'Kohde ')+(i+1))),select:i=>{selectedObject=i;objects.value=String(i);}};
 const n3UI=document.createElement('section');n3UI.id='cz-n3-panel';
 n3UI.style.cssText='border:1px solid #d3b674;border-radius:12px;padding:8px;background:#15253d;margin:7px 0';
 const n3Heading=document.createElement('strong');n3Heading.textContent=en?'Group editing':'Ryhmän muokkaus';n3UI.append(n3Heading);
 const n3Line=()=>{const r=document.createElement('div');r.className='cz-row';r.style.cssText='display:flex;flex-wrap:wrap;gap:5px;margin:5px 0';n3UI.append(r);return r;};
 const n3Button=(fi,english,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=en?english:fi;b.addEventListener('click',fn);return b;};
 const n3Row=n3Line(),n3Select=document.createElement('select');n3Select.id='cz-n3-group';n3Row.append(n3Select);
 const n3Pick=document.createElement('select');
 n3Pick.setAttribute('aria-label',en?'Object':'Kohde');
 n3Pick.id='cz-n3-object';n3Row.prepend(n3Pick);
 n3Pick.onchange=()=>{objects.value=n3Pick.value;objects.dispatchEvent(new Event('change'))};
 const n3SelectRow=n3Line();
 n3SelectRow.append(
  n3Button('Luo ryhmä','Create group',()=>{if(!strokes[selectedObject])return n3Msg(en?'Select an object':'Valitse kohde');remember();n3Id='n3-'+Date.now().toString(36)+'-'+(++n3Count);strokes[selectedObject]._n3=n3Id;changed();n3Update();}),
  n3Button('Lisää valittu','Add selected',()=>{if(!n3Id||!strokes[selectedObject])return n3Msg(en?'Select group and object':'Valitse ryhmä ja kohde');remember();strokes[selectedObject]._n3=n3Id;changed();n3Update();}),
  n3Button('Irrota valittu','Remove selected',()=>{if(!strokes[selectedObject]?._n3)return;remember();delete strokes[selectedObject]._n3;changed();n3Update();})
 );
 const n3PivotRow=n3Line(),n3PivotSelect=document.createElement('select');n3PivotSelect.id='cz-n3-pivot';
 for(const [k,fi,english] of [['center','Ryhmän keskus','Group centre'],['start','Valitun alku','Selected start'],['middle','Valitun keskikohta','Selected middle'],['end','Valitun loppu','Selected end'],['xyz','Oma XYZ','Custom XYZ']]){
  const o=document.createElement('option');o.value=k;o.textContent=en?english:fi;n3PivotSelect.append(o);
 }
 const n3PivotLabel=document.createElement('label');n3PivotLabel.textContent=en?'Pivot ':'Kiertokeskus ';n3PivotLabel.append(n3PivotSelect);n3PivotRow.append(n3PivotLabel);
 // CP-N3.4: stable pivot coordinates, shown in both editing modes.
 const n34PivotOutput=document.createElement('output');n34PivotOutput.id='cz-n34-pivot-xyz';
 n34PivotOutput.setAttribute('aria-live','off');
 n34PivotOutput.style.cssText='display:block;flex:1 1 100%;font-size:12px;line-height:1.4;color:#ffe7ab;margin:1px 0;';
 n3PivotRow.append(n34PivotOutput);
 // CP-N3.5: visible XYZ pivot follows the existing 3D camera and geometry.
 const n35Marker=document.createElement('div');
 n35Marker.id='cz-n35-pivot-marker';
 n35Marker.setAttribute('aria-hidden','true');
 n35Marker.style.cssText='display:none;position:fixed;z-index:73;pointer-events:none;transform:translate(-50%,-50%);width:23px;height:23px;border:2px solid #ffda75;border-radius:50%;box-sizing:border-box;background:#101a2e44;box-shadow:0 0 0 2px #07162599,0 0 9px #ffdc7d99;';
 const n35Cross=document.createElement('span');
 n35Cross.style.cssText='position:absolute;left:50%;top:50%;width:5px;height:5px;border-radius:50%;background:#ffe7ad;transform:translate(-50%,-50%)';
 n35Marker.append(n35Cross);
 const n35Label=document.createElement('span');
 n35Label.textContent=en?'Pivot':'Keskus';
 n35Label.style.cssText='position:absolute;top:-21px;left:50%;transform:translateX(-50%);white-space:nowrap;font:700 10px/14px system-ui;background:#14283de8;color:#ffe4a9;padding:1px 5px;border-radius:5px;border:1px solid #b59a5e;letter-spacing:.1px';
 n35Marker.append(n35Label);
 const n35Hide2D=document.createElement('style');
 n35Hide2D.textContent='body:not(#astral-3d-active) #cz-n35-pivot-marker{display:none!important}';
 document.head.append(n35Hide2D);
 document.body.append(n35Marker);

 function n35PivotRender(){
  const m=n3Members();
  if(!active||stage.dataset.view!=='3d'||(!n3Id&&n3Mode==='off')||!m.length){
   n35Marker.style.display='none';return;
  }
  const center=n3Pivot(m),rect=canvas.getBoundingClientRect();
  if(!center||!center.every(Number.isFinite)||rect.width<30||rect.height<30){
   n35Marker.style.display='none';return;
  }
  const q=projectEndpoint(center);
  if(!q||![q.x,q.y,q.depth].every(Number.isFinite)||q.depth>=3.52||
      q.x<rect.left+13||q.x>rect.right-13||q.y<rect.top+13||q.y>rect.bottom-13){
   n35Marker.style.display='none';return;
  }
  n35Marker.style.left=q.x.toFixed(2)+'px';
  n35Marker.style.top=q.y.toFixed(2)+'px';
  n35Marker.style.display='block';
  n35Marker.dataset.x=center[0].toFixed(5);
  n35Marker.dataset.y=center[1].toFixed(5);
  n35Marker.dataset.z=center[2].toFixed(5);
  n35Marker.title=(en?'XYZ pivot: ':'XYZ-kiertokeskus: ')+center.map(x=>x.toFixed(3)).join(' / ');
 }
 const n35ViewObserver=new MutationObserver(()=>n35PivotRender());
 n35ViewObserver.observe(stage,{attributes:true,attributeFilter:['data-view']});

 const n3XYZ=n3Line(),n3Inputs=['X','Y','Z'].map(k=>{const i=document.createElement('input');i.type='number';i.value='0';i.step='.01';i.id='cz-n3-'+k.toLowerCase();i.style.cssText='width:4.3em;max-width:19vw';const l=document.createElement('label');l.textContent=k+' ';l.append(i);n3XYZ.append(l);return i;});
 n3XYZ.hidden=true;n3PivotSelect.addEventListener('change',()=>{n3XYZ.hidden=n3PivotSelect.value!=='xyz';n3Update();});n3Inputs.forEach(input=>input.addEventListener('input',()=>n3Update()));
 const n3Modes=n3Line();
 const n3Move=n3Button('Siirrä ryhmää','Move group',()=>n3Set('move'));
 const n3Rotate=n3Button('Kierrä/käännä/skaalaa','Rotate/tilt/scale',()=>n3Set('rotate'));
 const n3Stop=n3Button('Lopeta','Finish',()=>n3Set('off'));
 n3Modes.append(n3Move,n3Rotate,n3Stop);
 const n3Quick=n3Line();
 n3Quick.append(
   n3Button('Siirrä −','Move −',()=>n3Click('move',-.1)),
   n3Button('Siirrä +','Move +',()=>n3Click('move',.1)),
   n3Button('Kierrä 15°','Rotate 15°',()=>n3Click('rotate',Math.PI/12)),
   n3Button('×0,9','×0.9',()=>n3Click('scale',.9)),
   n3Button('×1,1','×1.1',()=>n3Click('scale',1.1))
 );
 const n3Info=document.createElement('p');n3Info.id='cz-n3-status';n3Info.style.cssText='color:#f5e6bb;font-size:12px;line-height:1.35;margin:4px 0';n3UI.append(n3Info);
 const n3Dialog=document.createElement('dialog');
 n3Dialog.id='astral-group-dialog';
 n3Dialog.style.cssText='position:fixed;inset:auto 0 3.5rem;margin:0 auto;padding:.4rem;width:min(92vw,420px);max-height:48dvh;overflow:auto;background:#15253d;color:white;border:1px solid #d3b674;border-radius:12px;';
 const n3Close=n3Button('Sulje','Close',()=>n3Dialog.close());
 n3UI.prepend(n3Close);n3Dialog.append(n3UI);document.body.append(n3Dialog);
 const n3Dock=n3Button('Ryhmä','Group',()=>{b5DockContent.hidden=true;b5UpdateDock();n3Update();if(!n3Dialog.open)n3Dialog.showModal();});
 const n3Style=document.createElement('style');
 n3Style.textContent='body.group-edit-active .b13c6-point-marker{pointer-events:none!important}';
 document.head.append(n3Style);
 const finishGroup=n3Button('Lopeta ryhmän muokkaus','Finish group edit',()=>n3Set('off'));
 finishGroup.hidden=true;ui.append(finishGroup);
 const leaveGroup=new MutationObserver(()=>{if(stage.dataset.view!=='3d'&&n3Mode!=='off')n3Set('off')});
 leaveGroup.observe(stage,{attributes:true,attributeFilter:['data-view']});
 n3Dock.id='cz-n3-dock';threeDock.append(n3Dock);
 /* K055O: shared selection — a 3D magnetic-point focus selects its source
   stroke and preselects that stroke's existing N3 group; no group mutation. */
function k055oSelectFocusedStroke(st){
 const index=strokes.indexOf(st);
 if(index<0||!st)return false;
 selectedObject=index;
 updateObjects();
 objects.value=String(index);
 const group=st._n3;
 n3Id=typeof group==='string'&&group.startsWith('n3-')?group:'';
 n3Update();
 document.dispatchEvent(new CustomEvent('astral:n3-focused',{
   detail:{index,group:n3Id,pointCount:Array.isArray(st.points)?st.points.length:0}
 }));
 return true;
}
window.AstralK055OSelection=Object.freeze({
 version:'K055O',fromStroke:k055oSelectFocusedStroke,
 status:()=>({selectedObject,group:n3Id,groups:n3Groups().length})
});

/* K055P: one-tap, non-drawing XYZ object selection in original 3D canvas.
   Reuse existing magnet projection, anchors, N3 group and K055O source focus. */
let k055pArmed=false,k055pPointer=null;
const k055pPointers=new Set();
const k055pThreshold=12;
function k055pCanPick(){
 return active&&!window.AstralBasementD15A?.active?.()&&!window.AstralMagicHouseD15B?.active?.()&&stage.dataset.view==='3d'&&drawMode!=='draw'&&
        n3Mode==='off'&&!n3Dialog.open&&
        !window.AstralAssemblyD12B2?.status?.().exploded&&
        window.AstralToolMode?.getMode?.()==='select';
}
function k055pFallback(e){
 // Surface tap fallback: a solid mesh may not have an edge underneath
 // the finger. Approximate projected per-object bounds; never hit empty sky.
 const x=Number(e?.clientX),y=Number(e?.clientY);
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 const rect=canvas.getBoundingClientRect();
 if(!rect.width||!rect.height||x<rect.left||x>rect.right||y<rect.top||y>rect.bottom)return null;
 let best=null;
 for(let i=0;i<strokes.length&&i<2048;i++){
  const pts=strokes[i]?.points;
  if(!Array.isArray(pts)||pts.length<2)continue;
  let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity,depth=-Infinity,visible=0;
  const stride=Math.max(1,Math.ceil(pts.length/72));
  const sample=(p)=>{
   if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))return;
   const v=projectEndpoint(p);
   if(!v||![v.x,v.y,v.depth].every(Number.isFinite)||v.depth>=3.52)return;
   loX=Math.min(loX,v.x);hiX=Math.max(hiX,v.x);
   loY=Math.min(loY,v.y);hiY=Math.max(hiY,v.y);
   depth=Math.max(depth,v.depth);visible++;
  };
  for(let k=0;k<pts.length;k+=stride)sample(pts[k]);
  if((pts.length-1)%stride!==0)sample(pts[pts.length-1]);
  if(visible<2)continue;
  const pad=7;
  if(x<loX-pad||x>hiX+pad||y<loY-pad||y>hiY+pad)continue;
  const cx=(loX+hiX)/2,cy=(loY+hiY)/2;
  const area=Math.max(15,(hiX-loX)*(hiY-loY));
  const dist=Math.hypot(cx-x,cy-y);
  const score=Math.log(area+1)*3+dist/Math.max(10,Math.sqrt(area))-(depth*.15);
  if(!best||score<best.score)best={stroke:i,point:pts[0],score,kind:'surface'};
 }
 return best;
}
function k055pAfterSelection(st,index){
 const count=st._n3?strokes.filter(x=>x._n3===st._n3).length:0;
 const label=(en?'Object ':'Kohde ')+(index+1)+(count?
  (en?' · Group: ':' · Ryhmässä: ')+count:
  (en?' · No group yet; use Create group':' · Ei ryhmää; valitse Luo ryhmä'));
 paintStatus(label);
 if(k055pArmed){
  k055pArmed=false;
  queueMicrotask(()=>{
   if(active&&stage.dataset.view==='3d'&&!n3Dialog.open)n3Dock.click();
  });
 }
}
function k055pMarker(st){
 if(!st||!k055pCanPick())return false;
 if(!window.AstralK055OSelection?.fromStroke?.(st))return false;
 k055pAfterSelection(st,strokes.indexOf(st));
 return true;
}
function k055pSelect(e){
 // Use exact original 3D magnet hit test first, even when magnet mode is
 // inactive. This is read-only; it does not change A/B anchors or draw lines.
 const hit=b13bFind(e,true)||k055pFallback(e);
 if(!hit||!Number.isInteger(hit.stroke)||!strokes[hit.stroke]){
  paintStatus(en?'No object at that point. Tap an A/B/K marker or a visible part.':
                 'Kohdetta ei löytynyt. Napauta A/B/K-pistettä tai näkyvää osaa.');
  return false;
 }
 const st=strokes[hit.stroke];
 if(!b13c6Focus(st,null,hit.point))return false;
 k055pAfterSelection(st,hit.stroke);
 return true;
}
canvas.addEventListener('pointerdown',e=>{
 k055pPointers.add(e.pointerId);
 if(k055pPointer)k055pPointer.cancelled=true;
 if(k055pCanPick()&&k055pPointers.size===1){
  k055pPointer={id:e.pointerId,x:e.clientX,y:e.clientY,cancelled:false};
 }
},true);
canvas.addEventListener('pointermove',e=>{
 if(!k055pPointer||k055pPointer.id!==e.pointerId)return;
 if(Math.hypot(e.clientX-k055pPointer.x,e.clientY-k055pPointer.y)>k055pThreshold)
  k055pPointer.cancelled=true;
},true);
canvas.addEventListener('pointerup',e=>{
 const pointer=k055pPointer;
 k055pPointers.delete(e.pointerId);
 if(!pointer||pointer.id!==e.pointerId)return;
 k055pPointer=null;
 if(!pointer.cancelled&&k055pPointers.size===0&&k055pCanPick()&&
    Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<=k055pThreshold)k055pSelect(e);
 // Original camera pointerup still receives this event to reset its state.
},true);
canvas.addEventListener('pointercancel',e=>{
 k055pPointers.delete(e.pointerId);
 if(k055pPointer?.id===e.pointerId)k055pPointer=null;
},true);
function k055pArm(){
 window.AstralToolMode?.setMode?.('select');
 if(n3Mode!=='off')n3Set('off');
 if(n3Dialog.open)n3Dialog.close();
 k055pArmed=true;
 paintStatus(en?'Tap an object or magnetic A/B/K point on the 3D canvas.':
                'Napauta 3D-kankaalta kohdetta tai sen A/B/K-magneettipistettä.');
 return true;
}
window.AstralK055PSelection=Object.freeze({
 version:'K055P',arm:k055pArm,selectHit:k055pSelect,marker:k055pMarker,cancel:()=>{k055pArmed=false;return true;},
 status:()=>({armed:k055pArmed,selectedObject,group:n3Id||'',hasObject:!!strokes[selectedObject]})
});

 function n3Groups(){
  for(const part of strokes){
    const group=part._n3;
    if(part.libraryModel==='astral-dragon-d01' && typeof group==='string' &&
       group.startsWith('dragon-') && part.sourceId?.startsWith(group.slice(0,43)+'-') &&
       /^dragon-[0-9a-f-]{36}-(body|neck|head|jaw|wing[LR]|fore[LR]|hind[LR]|tail)$/.test(group)){
      part._n3='n3-'+group;
      if(n3Id===group)n3Id=part._n3;
    }
  }
return [...new Set(strokes.map(s=>s._n3).filter(v=>typeof v==='string'&&v.startsWith('n3-')))];}
 function n3Members(){const groups=n3Groups();if(n3Id&&!groups.includes(n3Id))n3Id='';return n3Id?strokes.filter(s=>s._n3===n3Id):(strokes[selectedObject]?[strokes[selectedObject]]:[]);}
 function n3Msg(t){n3Info.textContent=t;paintStatus(t);}
 function n3Update(){
  n3Pick.replaceChildren(...Array.from(objects.options,o=>o.cloneNode(true)));n3Pick.value=String(selectedObject);
  const groups=n3Groups();n3Select.replaceChildren();const opt=document.createElement('option');opt.value='';opt.textContent=en?'Selected object only':'Vain valittu kohde';n3Select.append(opt);
  groups.forEach((v,i)=>{const o=document.createElement('option');o.value=v;o.textContent=(en?'Group ':'Ryhmä ')+(i+1)+' · '+strokes.filter(s=>s._n3===v).length;n3Select.append(o);});
  if(n3Id&&!groups.includes(n3Id))n3Id='';n3Select.value=n3Id;
  const m=n3Members();
  n3Info.textContent=(en?'Objects ':'Kohteita ')+m.length+' · '+(n3Mode==='move'?(en?'Drag moves group; others stay still':'Sormi siirtää ryhmää, muut pysyvät'):n3Mode==='rotate'?(en?'One finger turns, two pinch/rotate':'Yksi sormi kiertää, kahdella zoomaa/käännä'):en?'Select a gesture mode':'Valitse kosketustila');
  const n34Center=n3Pivot(m);
  n34PivotOutput.textContent=n34Center?.every(Number.isFinite)
   ?(en?'Pivot XYZ: ':'Kiertokeskus XYZ: ')+n34Center.map(v=>(Math.abs(v)<.00005?0:v).toFixed(3)).join(' / ')
   :(en?'Pivot: select an object':'Kiertokeskus: valitse kohde');
  n3Move.setAttribute('aria-pressed',String(n3Mode==='move'));n3Rotate.setAttribute('aria-pressed',String(n3Mode==='rotate'));
  n3Dock.textContent=(en?'Group':'Ryhmä')+(n3Mode==='off'?'':' ●');
  n35PivotRender();
 }
 n3Select.addEventListener('change',()=>{n3Id=n3Select.value;const i=strokes.findIndex(s=>s._n3===n3Id);if(i>=0&&n3Id){selectedObject=i;objects.value=String(i);}n3Update();});
 objects.addEventListener('change',()=>{const s=strokes[selectedObject];if(s?._n3)n3Id=s._n3;n3Update();});
 function n3Pivot(m){
  if(!m.length)return null;
  if(gestureCenter)return gestureCenter.slice();
  if(n3PivotSelect.value==='xyz'){const p=n3Inputs.map(i=>Number(i.value));return p.every(Number.isFinite)&&p.every(x=>Math.abs(x)<1000000)?p:null;}
  if(n3PivotSelect.value!=='center'){
   const selected=strokes[selectedObject],s=m.includes(selected)?selected:m[0],anchor=b13c7Attach(s)?.anchors?.find(a=>a.role===n3PivotSelect.value);
   if(Array.isArray(anchor?.point)&&anchor.point.length===3&&anchor.point.every(Number.isFinite))return anchor.point.slice();
   const pointIndex=n3PivotSelect.value==='end'?s.points.length-1:n3PivotSelect.value==='middle'?Math.floor((s.points.length-1)/2):0;return s.points[pointIndex].slice();
  }
  // Geometric bounding-box centre; never weight the pivot by mesh vertex count.
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];let any=false;
  for(const s of m)for(const point of s.points||[]){
   if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))continue;
   any=true;for(let k=0;k<3;k++){if(point[k]<lo[k])lo[k]=point[k];if(point[k]>hi[k])hi[k]=point[k];}
  }
  return any?lo.map((v,k)=>(v+hi[k])/2):null;
 }
 function n3Safe(){
  const m=n3Members(),ids=new Set(m.map(s=>b13cUID(s)));
  if(!m.length){n3Msg(en?'Select an object first':'Valitse ensin kohde');return null;}
  if(m.reduce((n,s)=>n+(s.points?.length||0),0)>20000){n3Msg(en?'Too many points':'Liian monta pistettä');return null;}
  if(m.some(s=>[s._b13cLink?.A?.uid,s._b13cLink?.B?.uid].some(uid=>uid&&!ids.has(uid)))){n3Msg(en?'Locked to another object — add it to the group':'Ulkopuolinen lukittu liitos — lisää kohde ryhmään');return null;}
  return m;
 }
 function n3Rodrigues(p,c,u,t){
  const len=Math.hypot(...u);if(len<1e-10)return p.slice();
  u=u.map(x=>x/len);const v=p.map((x,i)=>x-c[i]),ca=Math.cos(t),sa=Math.sin(t),dot=u.reduce((a,x,i)=>a+x*v[i],0),cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  return v.map((x,i)=>c[i]+x*ca+cross[i]*sa+u[i]*dot*(1-ca));
 }
 function n3Apply(kind,x){
  const m=n3Safe(),c=m&&n3Pivot(m);if(!m||!c){if(!c)n3Msg(en?'Invalid pivot':'Virheellinen kiertokeskus');return false;}
  m.forEach(s=>{
   s.points=s.points.map(p=>kind==='move'?p.map((v,i)=>v+x[i]):kind==='scale'?p.map((v,i)=>c[i]+(v-c[i])*x):kind==='rotate'?n3Rodrigues(p,c,x.axis,x.angle):p);
   b13c7Attach(s);
  });
  changed();n3Update();return true;
 }
/* Astral K04gA: native pair XYZ alignment, single undo transaction. */
 window.AstralK04gBridge=Object.freeze((()=>{
 const model='black-hole-pair-v1',roles=['start','middle','end'];
 const valid=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<1e6);
 function get(){
  const gs=[];strokes.forEach(s=>{
   if(s.libraryModel!==model||typeof s._n3!=='string')return;
   let g=gs.find(g=>g.id===s._n3);if(!g){g={id:s._n3,items:[]};gs.push(g)}g.items.push(s);
  });
  return gs.length===2&&gs.every(g=>g.items.length===6)?gs:null;
 }
 function anchor(g,role){
  const a=b13c7Attach(g.items[0])?.anchors?.find(a=>a.role===role);
  return valid(a?.point)?a.point.slice():null;
 }
 function preview(a='end',b='start'){
  const gs=get();if(!gs||!roles.includes(a)||!roles.includes(b))return {ok:false,reason:'pair'};
  const foreign=gs[1].items.some(s=>[s._b13cLink?.A?.uid,s._b13cLink?.B?.uid].some(uid=>
   uid&&!gs[1].items.some(t=>t._b13cUID===uid)));
  if(foreign)return {ok:false,reason:'locked'};
  if(gs[1].items.some(s=>!Array.isArray(s.points)||!s.points.length||s.points.some(p=>!valid(p))))
   return {ok:false,reason:'xyz'};
  const A=anchor(gs[0],a),B=anchor(gs[1],b);
  if(!A||!B)return {ok:false,reason:'anchor'};
  const delta=A.map((x,i)=>x-B[i]),distance=Math.hypot(...delta);
  if(!Number.isFinite(distance)||distance>10)return {ok:false,reason:'distance'};
  return {ok:true,a,b,idA:gs[0].id,idB:gs[1].id,delta,distance,
   linked:!!gs[1].items[0]._k04g};
 }
 function apply(p){
  if(!p?.ok||p.linked)return {ok:false,reason:'not-previewed'};
  const n=preview(p.a,p.b),gs=get();
  if(!n.ok||n.linked||!gs||n.idA!==p.idA||n.idB!==p.idB||
    n.delta.some((v,i)=>Math.abs(v-p.delta[i])>1e-7))return {ok:false,reason:'changed'};
  n3Set('off');remember();
  for(const s of gs[1].items){
   s.points=s.points.map(q=>q.map((v,i)=>v+n.delta[i]));b13c7Attach(s);
  }
  gs[1].items[0]._k04g={version:1,source:gs[0].id,target:gs[1].id,
   sourceRole:n.a,targetRole:n.b,delta:n.delta.slice(),oneShot:true};
  changed();n3Update();return {ok:true,moved:6};
 }
 function detach(){
  const gs=get(),s=gs?.[1]?.items[0];if(!s?._k04g)return false;
  n3Set('off');remember();delete s._k04g;changed();n3Update();return true;
 }
 return {version:'K04gA',preview,apply,detach,undo:()=>{undoEdit();n3Update();},
  redo:()=>{redoEdit();n3Update();},status:()=>{const gs=get();return{
   available:!!gs,linked:!!gs?.[1].items[0]._k04g,counts:gs?.map(g=>g.items.length)||[]}}};
 })());

 function n3Click(kind,value){
  if(!n3Safe())return;remember();
  const axisIndex=Math.max(0,['X','Y','Z'].indexOf(axis.value)),a=[0,0,0];a[axisIndex]=1;
  n3Apply(kind,kind==='move'?a.map(x=>x*value):kind==='rotate'?{axis:a,angle:value}:value);
 }
 function n3Set(mode){
  if(mode!=='off'&&!n3Safe())return;
  n3Touches.clear();gestureCenter=null;n3Mode=mode;document.body.classList.toggle('group-edit-active',mode!=='off');finishGroup.hidden=mode==='off';if(n3Dialog.open)n3Dialog.close();
  if(mode!=='off'){
   b5DockContent.hidden=true;b5UpdateDock();stopStroke();pointers.clear();gyroEnabled=false;gyro.setAttribute('aria-pressed','false');
   toolsPanel.hidden=true;toolsButton.setAttribute('aria-expanded','false');
  }
  n3Update();
 }
 function n3Dist(a){return Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y);}
 function n34MoveScreen(dx,dy,w,h){
  if(Math.abs(dx)<.01&&Math.abs(dy)<.01)return;
  const f=2.9/(Math.max(.1,zoom)*Math.min(w,h));
  n3Apply('move',[(dx*Math.cos(yaw)-dy*Math.sin(yaw)*Math.sin(pitch))*f,-dy*Math.cos(pitch)*f,(dx*Math.sin(yaw)+dy*Math.cos(yaw)*Math.sin(pitch))*f]);
 }
 function n3Angle(a){return Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x);}
 canvas.addEventListener('pointerdown',e=>{
  if(n3Mode==='off'||!active||stage.dataset.view!=='3d')return;
  if(n3Touches.size===0){const members=n3Safe();if(!members)return;gestureCenter=null;if(n3Mode==='rotate')gestureCenter=n3Pivot(members);remember();}
  n3Touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  try{canvas.setPointerCapture(e.pointerId);}catch(_){}
  e.preventDefault();e.stopImmediatePropagation();
 },true);
 canvas.addEventListener('pointermove',e=>{
  if(!n3Touches.has(e.pointerId))return;
  const before=[...n3Touches.values()],p=n3Touches.get(e.pointerId),dx=e.clientX-p.x,dy=e.clientY-p.y;
  n3Touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const after=[...n3Touches.values()],r=canvas.getBoundingClientRect(),h=Math.max(150,r.height),w=Math.max(150,r.width);
  if(after.length===2&&before.length===2){
   if(n3Mode==='move'){
    // Two-finger move translates the group; never pinch-scale in move mode.
    const dx=((after[0].x+after[1].x)-(before[0].x+before[1].x))/2;
    const dy=((after[0].y+after[1].y)-(before[0].y+before[1].y))/2;
    n34MoveScreen(dx,dy,w,h);
   }else if(n3Mode==='rotate'){
    const scale=n3Dist(after)/Math.max(1,n3Dist(before));
    if(Number.isFinite(scale)&&Math.abs(scale-1)>.002)n3Apply('scale',Math.max(.75,Math.min(1.25,scale)));
    const twist=n3Angle(after)-n3Angle(before);
    if(Math.abs(twist)>.003&&Math.abs(twist)<Math.PI)n3Apply('rotate',{axis:[Math.sin(yaw),0,Math.cos(yaw)],angle:twist});
   }
  }else if(after.length===1){
   if(n3Mode==='move')n34MoveScreen(dx,dy,w,h);
   else if(n3Mode==='rotate'){
    if(Math.abs(dx)>.15)n3Apply('rotate',{axis:[0,1,0],angle:dx*Math.PI/w});
    if(Math.abs(dy)>.15)n3Apply('rotate',{axis:[Math.cos(yaw),0,-Math.sin(yaw)],angle:dy*Math.PI/h});
   }
  }
  e.preventDefault();e.stopImmediatePropagation();
 },true);
 const n3End=e=>{if(!n3Touches.has(e.pointerId))return;n3Touches.delete(e.pointerId);if(!n3Touches.size)gestureCenter=null;e.preventDefault();e.stopImmediatePropagation();};
 canvas.addEventListener('pointerup',n3End,true);canvas.addEventListener('pointercancel',n3End,true);
 // Cancel stale pointers when Android changes apps, orientation or touch capture.
 canvas.addEventListener('lostpointercapture',e=>{n3Touches.delete(e.pointerId);if(!n3Touches.size)gestureCenter=null},true);
 window.addEventListener('blur',()=>{n3Touches.clear();gestureCenter=null});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){n3Touches.clear();gestureCenter=null;}});

 window.AstralN3Group=Object.freeze({version:'N3.1',getStatus:()=>({active,mode:n3Mode,groupSize:n3Members().length,pivot:n3PivotSelect.value})});
 n3Update();

/* Load the editable pair from the same library in either view. */
const pairTemplate = [{"points":[[-0.6,0.3152336050000001,-0.1],[-0.6,0.31109795163212317,-0.05801000669185784],[-0.6,0.298849922368119,-0.017633665278288038],[-0.6,0.2789602021038292,0.019577384083499058],[-0.6,0.25219314163472684,0.052193141634726825],[-0.6,0.21957738408349908,0.07896020210382917],[-0.6,0.182366334721712,0.09884992236811901],[-0.6,0.1419899933081422,0.11109795163212316],[-0.6,0.10000000000000002,0.11523360500000007],[-0.6,0.05801000669185786,0.11109795163212316],[-0.6,0.017633665278288066,0.09884992236811901],[-0.6,-0.019577384083498975,0.07896020210382923],[-0.6,-0.052193141634726825,0.052193141634726825],[-0.6,-0.07896020210382917,0.019577384083499058],[-0.6,-0.09884992236811901,-0.01763366527828801],[-0.6,-0.11109795163212316,-0.058010006691857754],[-0.6,-0.11523360500000007,-0.09999999999999998],[-0.6,-0.11109795163212316,-0.1419899933081422],[-0.6,-0.09884992236811901,-0.18236633472171193],[-0.6,-0.07896020210382923,-0.21957738408349897],[-0.6,-0.052193141634726825,-0.25219314163472684],[-0.6,-0.01957738408349903,-0.2789602021038292],[-0.6,0.017633665278287927,-0.298849922368119],[-0.6,0.05801000669185776,-0.31109795163212317],[-0.6,0.09999999999999996,-0.3152336050000001],[-0.6,0.1419899933081422,-0.31109795163212317],[-0.6,0.18236633472171201,-0.298849922368119],[-0.6,0.21957738408349897,-0.2789602021038292],[-0.6,0.25219314163472684,-0.25219314163472684],[-0.6,0.2789602021038292,-0.21957738408349903],[-0.6,0.298849922368119,-0.1823663347217121],[-0.6,0.31109795163212317,-0.14198999330814227],[-0.384766395,0.1,-0.1],[-0.3889020483678769,0.1,-0.05801000669185784],[-0.40115007763188104,0.1,-0.017633665278288038],[-0.42103979789617085,0.1,0.019577384083499058],[-0.44780685836527323,0.1,0.052193141634726825],[-0.48042261591650093,0.1,0.07896020210382917],[-0.517633665278288,0.1,0.09884992236811901],[-0.5580100066918577,0.1,0.11109795163212316],[-0.6,0.1,0.11523360500000007],[-0.6419899933081421,0.1,0.11109795163212316],[-0.6823663347217119,0.1,0.09884992236811901],[-0.7195773840834989,0.1,0.07896020210382923],[-0.7521931416347267,0.1,0.052193141634726825],[-0.7789602021038291,0.1,0.019577384083499058],[-0.7988499223681189,0.1,-0.01763366527828801],[-0.8110979516321231,0.1,-0.058010006691857754],[-0.815233605,0.1,-0.09999999999999998],[-0.8110979516321231,0.1,-0.1419899933081422],[-0.7988499223681189,0.1,-0.18236633472171193],[-0.7789602021038291,0.1,-0.21957738408349897],[-0.7521931416347267,0.1,-0.25219314163472684],[-0.7195773840834989,0.1,-0.2789602021038292],[-0.682366334721712,0.1,-0.298849922368119],[-0.6419899933081422,0.1,-0.31109795163212317],[-0.6,0.1,-0.3152336050000001],[-0.5580100066918577,0.1,-0.31109795163212317],[-0.517633665278288,0.1,-0.298849922368119],[-0.48042261591650104,0.1,-0.2789602021038292],[-0.44780685836527323,0.1,-0.25219314163472684],[-0.42103979789617085,0.1,-0.21957738408349903],[-0.40115007763188104,0.1,-0.1823663347217121],[-0.3889020483678769,0.1,-0.14198999330814227],[-0.384766395,0.1,-0.1],[-0.3889020483678769,0.14198999330814216,-0.1],[-0.40115007763188104,0.182366334721712,-0.1],[-0.42103979789617085,0.21957738408349903,-0.1],[-0.44780685836527323,0.25219314163472684,-0.1],[-0.48042261591650093,0.2789602021038292,-0.1],[-0.517633665278288,0.298849922368119,-0.1],[-0.5580100066918577,0.31109795163212317,-0.1],[-0.6,0.3152336050000001,-0.1],[-0.6419899933081421,0.31109795163212317,-0.1],[-0.6823663347217119,0.298849922368119,-0.1],[-0.7195773840834989,0.2789602021038292,-0.1],[-0.7521931416347267,0.25219314163472684,-0.1],[-0.7789602021038291,0.21957738408349903,-0.1],[-0.7988499223681189,0.182366334721712,-0.1],[-0.8110979516321231,0.14198999330814224,-0.1],[-0.815233605,0.10000000000000003,-0.1],[-0.8110979516321231,0.05801000669185782,-0.1],[-0.7988499223681189,0.01763366527828808,-0.1],[-0.7789602021038291,-0.019577384083498975,-0.1],[-0.7521931416347267,-0.052193141634726825,-0.1],[-0.7195773840834989,-0.07896020210382917,-0.1],[-0.682366334721712,-0.09884992236811899,-0.1],[-0.6419899933081422,-0.11109795163212316,-0.1],[-0.6,-0.11523360500000007,-0.1],[-0.5580100066918577,-0.11109795163212316,-0.1],[-0.517633665278288,-0.09884992236811899,-0.1],[-0.48042261591650104,-0.07896020210382923,-0.1],[-0.44780685836527323,-0.052193141634726825,-0.1],[-0.42103979789617085,-0.01957738408349903,-0.1],[-0.40115007763188104,0.017633665278287927,-0.1],[-0.3889020483678769,0.05801000669185775,-0.1],[-0.43957434272588713,-0.04348907000000002,-0.1],[-0.44265687674653664,-0.04348907000000002,-0.06870250686274429],[-0.45178601875477664,-0.04348907000000002,-0.03860775883491693],[-0.46661094094291233,-0.04348907000000002,-0.010872280205898269],[-0.4865619298651658,-0.04348907000000002,0.01343807013483421],[-0.5108722802058983,-0.04348907000000002,0.03338905905708764],[-0.538607758834917,-0.04348907000000002,0.04821398124522333],[-0.5687025068627443,-0.04348907000000002,0.05734312325346336],[-0.6,-0.04348907000000002,0.06042565727411289],[-0.6312974931372557,-0.04348907000000002,0.05734312325346336],[-0.661392241165083,-0.04348907000000002,0.04821398124522333],[-0.6891277197941016,-0.04348907000000002,0.033389059057087694],[-0.7134380701348342,-0.04348907000000002,0.013438070134834237],[-0.7333890590570876,-0.04348907000000002,-0.010872280205898269],[-0.7482139812452233,-0.04348907000000002,-0.03860775883491693],[-0.7573431232534633,-0.04348907000000002,-0.06870250686274423],[-0.7604256572741128,-0.04348907000000002,-0.09999999999999998],[-0.7573431232534633,-0.04348907000000002,-0.13129749313725575],[-0.7482139812452233,-0.04348907000000002,-0.16139224116508305],[-0.7333890590570876,-0.04348907000000002,-0.1891277197941017],[-0.7134380701348342,-0.04348907000000002,-0.21343807013483423],[-0.6891277197941017,-0.04348907000000002,-0.23338905905708765],[-0.6613922411650831,-0.04348907000000002,-0.2482139812452233],[-0.6312974931372557,-0.04348907000000002,-0.25734312325346337],[-0.6,-0.04348907000000002,-0.26042565727411293],[-0.5687025068627443,-0.04348907000000002,-0.25734312325346337],[-0.538607758834917,-0.04348907000000002,-0.24821398124522334],[-0.5108722802058983,-0.04348907000000002,-0.2333890590570877],[-0.4865619298651658,-0.04348907000000002,-0.21343807013483423],[-0.46661094094291233,-0.04348907000000002,-0.18912771979410176],[-0.45178601875477675,-0.04348907000000002,-0.16139224116508316],[-0.44265687674653664,-0.04348907000000002,-0.1312974931372558],[-0.43957434272588713,0.24348907000000003,-0.1],[-0.44265687674653664,0.24348907000000003,-0.06870250686274429],[-0.45178601875477664,0.24348907000000003,-0.03860775883491693],[-0.46661094094291233,0.24348907000000003,-0.010872280205898269],[-0.4865619298651658,0.24348907000000003,0.01343807013483421],[-0.5108722802058983,0.24348907000000003,0.03338905905708764],[-0.538607758834917,0.24348907000000003,0.04821398124522333],[-0.5687025068627443,0.24348907000000003,0.05734312325346336],[-0.6,0.24348907000000003,0.06042565727411289],[-0.6312974931372557,0.24348907000000003,0.05734312325346336],[-0.661392241165083,0.24348907000000003,0.04821398124522333],[-0.6891277197941016,0.24348907000000003,0.033389059057087694],[-0.7134380701348342,0.24348907000000003,0.013438070134834237],[-0.7333890590570876,0.24348907000000003,-0.010872280205898269],[-0.7482139812452233,0.24348907000000003,-0.03860775883491693],[-0.7573431232534633,0.24348907000000003,-0.06870250686274423],[-0.7604256572741128,0.24348907000000003,-0.09999999999999998],[-0.7573431232534633,0.24348907000000003,-0.13129749313725575],[-0.7482139812452233,0.24348907000000003,-0.16139224116508305],[-0.7333890590570876,0.24348907000000003,-0.1891277197941017],[-0.7134380701348342,0.24348907000000003,-0.21343807013483423],[-0.6891277197941017,0.24348907000000003,-0.23338905905708765],[-0.6613922411650831,0.24348907000000003,-0.2482139812452233],[-0.6312974931372557,0.24348907000000003,-0.25734312325346337],[-0.6,0.24348907000000003,-0.26042565727411293],[-0.5687025068627443,0.24348907000000003,-0.25734312325346337],[-0.538607758834917,0.24348907000000003,-0.24821398124522334],[-0.5108722802058983,0.24348907000000003,-0.2333890590570877],[-0.4865619298651658,0.24348907000000003,-0.21343807013483423],[-0.46661094094291233,0.24348907000000003,-0.18912771979410176],[-0.45178601875477675,0.24348907000000003,-0.16139224116508316],[-0.44265687674653664,0.24348907000000003,-0.1312974931372558]],"edges":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,20],[20,21],[21,22],[22,23],[23,24],[24,25],[25,26],[26,27],[27,28],[28,29],[29,30],[30,31],[31,0],[32,33],[33,34],[34,35],[35,36],[36,37],[37,38],[38,39],[39,40],[40,41],[41,42],[42,43],[43,44],[44,45],[45,46],[46,47],[47,48],[48,49],[49,50],[50,51],[51,52],[52,53],[53,54],[54,55],[55,56],[56,57],[57,58],[58,59],[59,60],[60,61],[61,62],[62,63],[63,32],[64,65],[65,66],[66,67],[67,68],[68,69],[69,70],[70,71],[71,72],[72,73],[73,74],[74,75],[75,76],[76,77],[77,78],[78,79],[79,80],[80,81],[81,82],[82,83],[83,84],[84,85],[85,86],[86,87],[87,88],[88,89],[89,90],[90,91],[91,92],[92,93],[93,94],[94,95],[95,64],[96,97],[97,98],[98,99],[99,100],[100,101],[101,102],[102,103],[103,104],[104,105],[105,106],[106,107],[107,108],[108,109],[109,110],[110,111],[111,112],[112,113],[113,114],[114,115],[115,116],[116,117],[117,118],[118,119],[119,120],[120,121],[121,122],[122,123],[123,124],[124,125],[125,126],[126,127],[127,96],[128,129],[129,130],[130,131],[131,132],[132,133],[133,134],[134,135],[135,136],[136,137],[137,138],[138,139],[139,140],[140,141],[141,142],[142,143],[143,144],[144,145],[145,146],[146,147],[147,148],[148,149],[149,150],[150,151],[151,152],[152,153],[153,154],[154,155],[155,156],[156,157],[157,158],[158,159],[159,128]],"color":"#ffb453","width":0.007,"shape":"sphere","group":0},{"points":[[-0.2831280326858711,0.015094412254118075,-0.10000000000000002],[-0.2849294931299123,0.03272569434920185,-0.038181345858802535],[-0.298838936459395,0.05294229028258054,0.021261652072049345],[-0.324321830567673,0.074967287610132,0.07604463271809031],[-0.3603988821251366,0.09795427803631923,0.12406231685574262],[-0.4056836702726765,0.12101988441031664,0.1634694118122236],[-0.45843592599778404,0.14327770841451257,0.19275152502810913],[-0.5166284096967496,0.16387239435475723,0.2107833613141111],[-0.5780248168557425,0.18201250000000002,0.21687196731412892],[-0.6402657179791446,0.1970009112633827,0.2107833613141111],[-0.7009592301418828,0.2082616319056514,0.19275152502810913],[-0.757772935708857,0.2153619187476085,0.16346941181222366],[-0.8085235158366217,0.21802891174780437,0.12406231685574268],[-0.8512606541921199,0.21616011986090838,0.07604463271809031],[-0.884341986515613,0.2098273597111034,0.021261652072049414],[-0.9064962157581344,0.19927399571949367,-0.038181345858802423],[-0.9168719673141288,0.18490558774588198,-0.09999999999999998],[-0.9150705068700876,0.1672743056507982,-0.16181865414119753],[-0.9011610635406049,0.1470577097174195,-0.2212616520720494],[-0.875678169432327,0.12503271238986813,-0.2760446327180903],[-0.8396011178748634,0.10204572196368082,-0.32406231685574255],[-0.7943163297273235,0.0789801155896834,-0.3634694118122235],[-0.741564074002216,0.05672229158548752,-0.39275152502810906],[-0.6833715903032505,0.036127605645242825,-0.4107833613141111],[-0.6219751831442575,0.01798749999999999,-0.4168719673141289],[-0.5597342820208554,0.002999088736617306,-0.4107833613141111],[-0.49904076985811696,-0.008261631905651365,-0.39275152502810906],[-0.442227064291143,-0.015361918747608463,-0.3634694118122236],[-0.3914764841633782,-0.018028911747804285,-0.3240623168557426],[-0.3487393458078801,-0.016160119860908317,-0.2760446327180903],[-0.3156580134843869,-0.009827359711103448,-0.2212616520720496],[-0.2935037842418655,0.0007260042805063843,-0.16181865414119764]],"edges":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,20],[20,21],[21,22],[22,23],[23,24],[24,25],[25,26],[26,27],[27,28],[28,29],[29,30],[30,31],[31,0]],"color":"#fff0aa","width":0.011,"shape":"circle","group":0},{"points":[[-0.24792003631763462,0.005660458060131199,-0.10000000000000003],[-0.24992165903323585,0.02525077149911316,-0.03131260650978063],[-0.26537659606599445,0.04771365586953393,0.034735168968943714],[-0.29369092285296994,0.0721858751223689,0.09560514746454482],[-0.33377653569459625,0.09772697559591027,0.14895812983971396],[-0.38409296696964046,0.12335542712257408,0.19274379090247065],[-0.4427065844419823,0.14808634268279178,0.2252794722534546],[-0.5073648996630551,0.1709693270608414,0.24531484590456784],[-0.5755831298397138,0.1911250000000001,0.2520799636823654],[-0.6447396866434939,0.20777879029264745,0.24531484590456784],[-0.7121769223798697,0.22029070211739044,0.2252794722534546],[-0.77530326189873,0.228179909719565,0.1927437909024707],[-0.8316927953740241,0.23114323527533817,0.14895812983971407],[-0.879178504657911,0.22906679984545378,0.09560514746454482],[-0.9159355405729034,0.22203039967900381,0.03473516896894377],[-0.9405513508423716,0.21030443968832627,-0.0313126065097805],[-0.9520799636823654,0.19433954193986885,-0.09999999999999999],[-0.950078340966764,0.17474922850088684,-0.1686873934902195],[-0.9346234039340054,0.15228634413046616,-0.23473516896894372],[-0.90630907714703,0.12781412487763122,-0.29560514746454475],[-0.8662234643054036,0.10227302440408982,-0.34895812983971397],[-0.8159070330303594,0.07664457287742596,-0.3927437909024706],[-0.7572934155580178,0.051913657317208366,-0.42527947225345464],[-0.692635100336945,0.02903067293915866,-0.44531484590456794],[-0.6244168701602861,0.008874999999999897,-0.4520799636823656],[-0.5552603133565059,-0.0077787902926474695,-0.44531484590456794],[-0.48782307762013,-0.020290702117390383,-0.42527947225345464],[-0.42469673810126995,-0.02817990971956494,-0.3927437909024707],[-0.3683072046259759,-0.031143235275338133,-0.34895812983971397],[-0.3208214953420889,-0.029066799845453684,-0.29560514746454486],[-0.2840644594270965,-0.022030399679003776,-0.23473516896894397],[-0.25944864915762833,-0.010304439688326256,-0.1686873934902196]],"edges":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,20],[20,21],[21,22],[22,23],[23,24],[24,25],[25,26],[26,27],[27,28],[28,29],[29,30],[30,31],[31,0]],"color":"#ffd066","width":0.006,"shape":"circle","group":0},{"points":[[-0.20880004035292735,-0.004821713266520908,-0.1],[-0.21102406559248435,0.01694530166568127,-0.023680673899756227],[-0.22819621785110492,0.04190406207725988,0.04970574329882638],[-0.2596565809477444,0.06909541680263204,0.11733905273838313],[-0.30419615077177364,0.09747441732878917,0.17662014426634878],[-0.36010329663293383,0.12595047458063785,0.22527087878052285],[-0.42522953826886933,0.15342926964754633,0.2614216358371718],[-0.49707211073672786,0.17885480784537933,0.2836831621161866],[-0.5728701442663487,0.20125000000000007,0.2911999596470727],[-0.6497107629372154,0.219754211436275,0.2836831621161866],[-0.724641024866522,0.23365633568598929,0.2614216358371718],[-0.7947814021096999,0.24242212191062773,0.22527087878052302],[-0.8574364393044712,0.24571470586148683,0.17662014426634884],[-0.9101983385087901,0.24340755538383746,0.11733905273838313],[-0.9510394895254483,0.23558933297667087,0.04970574329882643],[-0.9783903898248574,0.22256048854258476,-0.023680673899756102],[-0.9911999596470726,0.20482171326652093,-0.09999999999999996],[-0.9889759344075156,0.1830546983343187,-0.17631932610024387],[-0.971803782148895,0.15809593792274015,-0.24970574329882633],[-0.9403434190522556,0.13090458319736803,-0.31733905273838303],[-0.8958038492282263,0.10252558267121087,-0.3766201442663488],[-0.839896703367066,0.07404952541936215,-0.42527087878052294],[-0.7747704617311308,0.04657073035245367,-0.46142163583717166],[-0.7029278892632721,0.02114519215462078,-0.48368316211618656],[-0.6271298557336512,-0.0012500000000000566,-0.49119995964707264],[-0.5502892370627844,-0.019754211436274968,-0.48368316211618656],[-0.4753589751334778,-0.033656335685989386,-0.46142163583717166],[-0.4052185978903,-0.04242212191062769,-0.42527087878052305],[-0.34256356069552873,-0.045714705861486765,-0.37662014426634893],[-0.28980166149120995,-0.04340755538383745,-0.31733905273838314],[-0.24896051047455173,-0.03558933297667091,-0.24970574329882667],[-0.2216096101751426,-0.02256048854258476,-0.17631932610024398]],"edges":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,20],[20,21],[21,22],[22,23],[23,24],[24,25],[25,26],[26,27],[27,28],[28,29],[29,30],[30,31],[31,0]],"color":"#ffae43","width":0.006,"shape":"circle","group":0},{"points":[[-0.16533337816991925,-0.016468570296134313,-0.10000000000000002],[-0.1678045173249825,0.007717001850756994,-0.015200748777506906],[-0.18688468650122772,0.03544895786362215,0.06633971477647377],[-0.22184064549749385,0.06566157422514679,0.14148783637598125],[-0.27132905641308186,0.09719379703198795,0.20735571585149867],[-0.3334481073699266,0.12883386064515312,0.2614120875339142],[-0.4058105980765214,0.1593658551639404,0.3015795953746353],[-0.48563567859636436,0.18761645316153258,0.32631462457354066],[-0.5698557158514986,0.21250000000000008,0.33466662183008067],[-0.6552341810413504,0.23306023492919442,0.32631462457354066],[-0.7384900276294689,0.24850703965109924,0.3015795953746353],[-0.8164237801218889,0.2582468021229197,0.2614120875339143],[-0.8860404881160792,0.26190522873498534,0.20735571585149878],[-0.9446648205653222,0.25934172820426393,0.14148783637598125],[-0.990043877250498,0.2506548144185232,0.06633971477647385],[-1.0204337664720637,0.23617832060287197,-0.015200748777506767],[-1.0346666218300806,0.21646857029613437,-0.09999999999999996],[-1.0321954826750175,0.19228299814924305,-0.1847992512224932],[-1.0131153134987723,0.16455104213637795,-0.2663397147764737],[-0.9781593545025062,0.13433842577485336,-0.3414878363759811],[-0.9286709435869182,0.1028062029680121,-0.40735571585149866],[-0.8665518926300733,0.07116613935484692,-0.46141208753391416],[-0.7941894019234788,0.04063414483605967,-0.5015795953746351],[-0.7143643214036357,0.012383546838467499,-0.5263146245735406],[-0.6301442841485013,-0.012500000000000025,-0.5346666218300807],[-0.5447658189586494,-0.03306023492919441,-0.5263146245735407],[-0.46150997237053093,-0.04850703965109929,-0.5015795953746351],[-0.3835762198781111,-0.05824680212291963,-0.4614120875339143],[-0.31395951188392085,-0.0619052287349853,-0.40735571585149877],[-0.25533517943467776,-0.05934172820426378,-0.34148783637598124],[-0.20995612274950196,-0.05065481441852318,-0.26633971477647406],[-0.17956623352793624,-0.03617832060287193,-0.1847992512224933]],"edges":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,20],[20,21],[21,22],[22,23],[23,24],[24,25],[25,26],[26,27],[27,28],[28,29],[29,30],[30,31],[31,0]],"color":"#ea722e","width":0.006,"shape":"circle","group":0},{"points":[[-0.12186671598691112,-0.02811542732574776,-0.10000000000000002],[-0.12458496905748073,-0.0015112979641673518,-0.006720823655257613],[-0.1455731551513504,0.02899385364998429,0.08297368625412113],[-0.1840247100472431,0.062227731647661357,0.1656366200135794],[-0.23846196205439,0.09691317673518672,0.23809128743664856],[-0.3067929181069192,0.13171724670966842,0.29755329628730576],[-0.3863916578841735,0.1653024406803344,0.3417375549120988],[-0.47419924645600076,0.19637809847768578,0.3689460870308948],[-0.5668412874366485,0.22375000000000006,0.3781332840130889],[-0.6607575991454856,0.2463662584221138,0.3689460870308948],[-0.7523390303924158,0.26335774361620923,0.3417375549120988],[-0.8380661581340778,0.2740714823352117,0.29755329628730587],[-0.9146445369276871,0.2780957516084838,0.23809128743664856],[-0.9791313026218545,0.27527590102469024,0.1656366200135794],[-1.029048264975548,0.2657202958603755,0.08297368625412122],[-1.0624771431192703,0.24979615266315916,-0.006720823655257432],[-1.0781332840130888,0.2281154273257478,-0.09999999999999996],[-1.0754150309425192,0.20151129796416734,-0.19327917634474245],[-1.0544268448486496,0.1710061463500157,-0.2829736862541211],[-1.015975289952757,0.13777226835233866,-0.3656366200135793],[-0.96153803794561,0.10308682326481326,-0.4380912874366485],[-0.8932070818930806,0.06828275329033154,-0.4975532962873058],[-0.8136083421158267,0.03469755931966566,-0.5417375549120987],[-0.7258007535439993,0.0036219015223143136,-0.5689460870308947],[-0.6331587125633515,-0.023750000000000077,-0.5781332840130888],[-0.5392424008545144,-0.04636625842211381,-0.5689460870308948],[-0.44766096960758406,-0.06335774361620919,-0.5417375549120987],[-0.36193384186592215,-0.0740714823352116,-0.49755329628730594],[-0.2853554630723129,-0.07809575160848384,-0.4380912874366486],[-0.22086869737814543,-0.07527590102469026,-0.36563662001357944],[-0.17095173502445207,-0.0657202958603755,-0.28297368625412145],[-0.13752285688072974,-0.04979615266315915,-0.19327917634474265]],"edges":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,20],[20,21],[21,22],[22,23],[23,24],[24,25],[25,26],[26,27],[27,28],[28,29],[29,30],[30,31],[31,0]],"color":"#9d4129","width":0.006,"shape":"circle","group":0},{"points":[[0.6,0.05690529804500008,0.2],[0.6,0.05389040673981779,0.23061070512163565],[0.6,0.044961593406358774,0.26004505801212807],[0.6,0.03046198733369146,0.28717191299687084],[0.6,0.010948800251715851,0.3109488002517159],[0.6,-0.012828087003129165,0.3304619873336915],[0.6,-0.039954941987871966,0.3449615934063588],[0.6,-0.06938929487836436,0.35389040673981775],[0.6,-0.09999999999999999,0.35690529804500004],[0.6,-0.13061070512163564,0.35389040673981775],[0.6,-0.160045058012128,0.3449615934063588],[0.6,-0.18717191299687078,0.33046198733369153],[0.6,-0.21094880025171586,0.3109488002517159],[0.6,-0.23046198733369147,0.28717191299687084],[0.6,-0.24496159340635879,0.26004505801212807],[0.6,-0.2538904067398178,0.23061070512163573],[0.6,-0.25690529804500006,0.20000000000000004],[0.6,-0.2538904067398178,0.16938929487836435],[0.6,-0.24496159340635879,0.139954941987872],[0.6,-0.23046198733369153,0.11282808700312927],[0.6,-0.21094880025171586,0.08905119974828415],[0.6,-0.1871719129968708,0.06953801266630855],[0.6,-0.1600450580121281,0.05503840659364126],[0.6,-0.1306107051216357,0.04610959326018221],[0.6,-0.10000000000000003,0.043094701954999926],[0.6,-0.06938929487836436,0.04610959326018221],[0.6,-0.03995494198787194,0.05503840659364126],[0.6,-0.012828087003129263,0.06953801266630849],[0.6,0.010948800251715851,0.08905119974828415],[0.6,0.03046198733369146,0.11282808700312924],[0.6,0.044961593406358746,0.1399549419878719],[0.6,0.05389040673981779,0.1693892948783643],[0.756905298045,-0.1,0.2],[0.7538904067398177,-0.1,0.23061070512163565],[0.7449615934063587,-0.1,0.26004505801212807],[0.7304619873336914,-0.1,0.28717191299687084],[0.7109488002517158,-0.1,0.3109488002517159],[0.6871719129968707,-0.1,0.3304619873336915],[0.660045058012128,-0.1,0.3449615934063588],[0.6306107051216356,-0.1,0.35389040673981775],[0.6,-0.1,0.35690529804500004],[0.5693892948783643,-0.1,0.35389040673981775],[0.539954941987872,-0.1,0.3449615934063588],[0.5128280870031292,-0.1,0.33046198733369153],[0.48905119974828415,-0.1,0.3109488002517159],[0.46953801266630857,-0.1,0.28717191299687084],[0.45503840659364125,-0.1,0.26004505801212807],[0.4461095932601822,-0.1,0.23061070512163573],[0.4430947019549999,-0.1,0.20000000000000004],[0.4461095932601822,-0.1,0.16938929487836435],[0.45503840659364125,-0.1,0.139954941987872],[0.46953801266630846,-0.1,0.11282808700312927],[0.48905119974828415,-0.1,0.08905119974828415],[0.5128280870031292,-0.1,0.06953801266630855],[0.5399549419878719,-0.1,0.05503840659364126],[0.5693892948783643,-0.1,0.04610959326018221],[0.6,-0.1,0.043094701954999926],[0.6306107051216356,-0.1,0.04610959326018221],[0.660045058012128,-0.1,0.05503840659364126],[0.6871719129968706,-0.1,0.06953801266630849],[0.7109488002517158,-0.1,0.08905119974828415],[0.7304619873336914,-0.1,0.11282808700312924],[0.7449615934063587,-0.1,0.1399549419878719],[0.7538904067398177,-0.1,0.1693892948783643],[0.756905298045,-0.1,0.2],[0.7538904067398177,-0.06938929487836437,0.2],[0.7449615934063587,-0.03995494198787198,0.2],[0.7304619873336914,-0.012828087003129207,0.2],[0.7109488002517158,0.010948800251715851,0.2],[0.6871719129968707,0.03046198733369146,0.2],[0.660045058012128,0.044961593406358774,0.2],[0.6306107051216356,0.05389040673981779,0.2],[0.6,0.05690529804500008,0.2],[0.5693892948783643,0.05389040673981779,0.2],[0.539954941987872,0.044961593406358774,0.2],[0.5128280870031292,0.030461987333691515,0.2],[0.48905119974828415,0.010948800251715851,0.2],[0.46953801266630857,-0.012828087003129207,0.2],[0.45503840659364125,-0.03995494198787195,0.2],[0.4461095932601822,-0.06938929487836432,0.2],[0.4430947019549999,-0.09999999999999999,0.2],[0.4461095932601822,-0.13061070512163567,0.2],[0.45503840659364125,-0.160045058012128,0.2],[0.46953801266630846,-0.18717191299687078,0.2],[0.48905119974828415,-0.21094880025171586,0.2],[0.5128280870031292,-0.23046198733369147,0.2],[0.5399549419878719,-0.24496159340635876,0.2],[0.5693892948783643,-0.2538904067398178,0.2],[0.6,-0.25690529804500006,0.2],[0.6306107051216356,-0.2538904067398178,0.2],[0.660045058012128,-0.24496159340635876,0.2],[0.6871719129968706,-0.23046198733369153,0.2],[0.7109488002517158,-0.21094880025171586,0.2],[0.7304619873336914,-0.1871719129968708,0.2],[0.7449615934063587,-0.1600450580121281,0.2],[0.7538904067398177,-0.13061070512163572,0.2],[0.7169503041528282,-0.20460353203000003,0.2],[0.7147031368517748,-0.20460353203000003,0.22281587249705942],[0.7080479923277677,-0.20460353203000003,0.24475494380934557],[0.6972406240526168,-0.20460353203000003,0.26497410772990015],[0.6826963531282941,-0.20460353203000003,0.28269635312829416],[0.6649741077299001,-0.20460353203000003,0.297240624052617],[0.6447549438093455,-0.20460353203000003,0.3080479923277678],[0.6228158724970594,-0.20460353203000003,0.31470313685177487],[0.6,-0.20460353203000003,0.3169503041528283],[0.5771841275029406,-0.20460353203000003,0.31470313685177487],[0.5552450561906545,-0.20460353203000003,0.3080479923277678],[0.5350258922700999,-0.20460353203000003,0.297240624052617],[0.5173036468717058,-0.20460353203000003,0.2826963531282942],[0.5027593759473831,-0.20460353203000003,0.26497410772990015],[0.49195200767223213,-0.20460353203000003,0.24475494380934557],[0.4852968631482252,-0.20460353203000003,0.22281587249705948],[0.4830496958471716,-0.20460353203000003,0.2],[0.4852968631482252,-0.20460353203000003,0.1771841275029406],[0.49195200767223213,-0.20460353203000003,0.15524505619065446],[0.5027593759473831,-0.20460353203000003,0.13502589227009987],[0.5173036468717058,-0.20460353203000003,0.11730364687170586],[0.5350258922700998,-0.20460353203000003,0.10275937594738312],[0.5552450561906543,-0.20460353203000003,0.09195200767223223],[0.5771841275029405,-0.20460353203000003,0.08529686314822521],[0.6,-0.20460353203000003,0.0830496958471717],[0.6228158724970594,-0.20460353203000003,0.08529686314822521],[0.6447549438093455,-0.20460353203000003,0.09195200767223219],[0.6649741077299001,-0.20460353203000003,0.10275937594738309],[0.682696353128294,-0.20460353203000003,0.11730364687170584],[0.6972406240526168,-0.20460353203000003,0.13502589227009987],[0.7080479923277677,-0.20460353203000003,0.1552450561906544],[0.7147031368517748,-0.20460353203000003,0.17718412750294055],[0.7169503041528282,0.004603532030000024,0.2],[0.7147031368517748,0.004603532030000024,0.22281587249705942],[0.7080479923277677,0.004603532030000024,0.24475494380934557],[0.6972406240526168,0.004603532030000024,0.26497410772990015],[0.6826963531282941,0.004603532030000024,0.28269635312829416],[0.6649741077299001,0.004603532030000024,0.297240624052617],[0.6447549438093455,0.004603532030000024,0.3080479923277678],[0.6228158724970594,0.004603532030000024,0.31470313685177487],[0.6,0.004603532030000024,0.3169503041528283],[0.5771841275029406,0.004603532030000024,0.31470313685177487],[0.5552450561906545,0.004603532030000024,0.3080479923277678],[0.5350258922700999,0.004603532030000024,0.297240624052617],[0.5173036468717058,0.004603532030000024,0.2826963531282942],[0.5027593759473831,0.004603532030000024,0.26497410772990015],[0.49195200767223213,0.004603532030000024,0.24475494380934557],[0.4852968631482252,0.004603532030000024,0.22281587249705948],[0.4830496958471716,0.004603532030000024,0.2],[0.4852968631482252,0.004603532030000024,0.1771841275029406],[0.49195200767223213,0.004603532030000024,0.15524505619065446],[0.5027593759473831,0.004603532030000024,0.13502589227009987],[0.5173036468717058,0.004603532030000024,0.11730364687170586],[0.5350258922700998,0.004603532030000024,0.10275937594738312],[0.5552450561906543,0.004603532030000024,0.09195200767223223],[0.5771841275029405,0.004603532030000024,0.08529686314822521],[0.6,0.004603532030000024,0.0830496958471717],[0.6228158724970594,0.004603532030000024,0.08529686314822521],[0.6447549438093455,0.004603532030000024,0.09195200767223219],[0.6649741077299001,0.004603532030000024,0.10275937594738309],[0.682696353128294,0.004603532030000024,0.11730364687170584],[0.6972406240526168,0.004603532030000024,0.13502589227009987],[0.7080479923277677,0.004603532030000024,0.1552450561906544],[0.7147031368517748,0.004603532030000024,0.17718412750294055]],"edges":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,20],[20,21],[21,22],[22,23],[23,24],[24,25],[25,26],[26,27],[27,28],[28,29],[29,30],[30,31],[31,0],[32,33],[33,34],[34,35],[35,36],[36,37],[37,38],[38,39],[39,40],[40,41],[41,42],[42,43],[43,44],[44,45],[45,46],[46,47],[47,48],[48,49],[49,50],[50,51],[51,52],[52,53],[53,54],[54,55],[55,56],[56,57],[57,58],[58,59],[59,60],[60,61],[61,62],[62,63],[63,32],[64,65],[65,66],[66,67],[67,68],[68,69],[69,70],[70,71],[71,72],[72,73],[73,74],[74,75],[75,76],[76,77],[77,78],[78,79],[79,80],[80,81],[81,82],[82,83],[83,84],[84,85],[85,86],[86,87],[87,88],[88,89],[89,90],[90,91],[91,92],[92,93],[93,94],[94,95],[95,64],[96,97],[97,98],[98,99],[99,100],[100,101],[101,102],[102,103],[103,104],[104,105],[105,106],[106,107],[107,108],[108,109],[109,110],[110,111],[111,112],[112,113],[113,114],[114,115],[115,116],[116,117],[117,118],[118,119],[119,120],[120,121],[121,122],[122,123],[123,124],[124,125],[125,126],[126,127],[127,96],[128,129],[129,130],[130,131],[131,132],[132,133],[133,134],[134,135],[135,136],[136,137],[137,138],[138,139],[139,140],[140,141],[141,142],[142,143],[143,144],[144,145],[145,146],[146,147],[147,148],[148,149],[149,150],[150,151],[151,152],[152,153],[153,154],[154,155],[155,156],[156,157],[157,158],[158,159],[159,128]],"color":"#8cdbff","width":0.007,"shape":"sphere","group":1},{"points":[[0.8071086329756726,0.01957422500000003,0.2],[0.7970914264603778,0.027734194816896485,0.24506579886893298],[0.779500106956356,0.03098541116114134,0.28839974436052396],[0.7550106990068212,0.029202931611928384,0.3283365372514879],[0.7245643168254557,0.022455255858707918,0.3633414289878364],[0.6893309978049617,0.011001693296535858,0.3920692012111109],[0.6506647386362236,-0.004717602088555234,0.4134158617454916],[0.6100514619748084,-0.02409854659039881,0.4265610703979871],[0.569051913266626,-0.04639634138074791,0.430999664172],[0.5292416821757202,-0.07075409471055677,0.4265610703979871],[0.49215065355707965,-0.09623575177934629,0.4134158617454916],[0.45920421483963025,-0.12186206679624079,0.392069201211111],[0.4316684791867079,-0.1466482348465441,0.3633414289878364],[0.4106016294772358,-0.16964173739232624,0.3283365372514879],[0.3968132529311238,-0.18995894702565752,0.28839974436052407],[0.39083322912642804,-0.20681908477435149,0.24506579886893307],[0.39289136702432725,-0.219574225,0.20000000000000004],[0.40290857353962206,-0.2277341948168965,0.15493420113106704],[0.4204998930436439,-0.23098541116114132,0.11160025563947605],[0.4449893009931787,-0.22920293161192842,0.07166346274851221],[0.4754356831745441,-0.22245525585870793,0.03665857101216369],[0.5106690021950382,-0.2110016932965358,0.007930798788889082],[0.5493352613637762,-0.19528239791144483,-0.013415861745491586],[0.5899485380251914,-0.17590145340960123,-0.02656107039798708],[0.6309480867333739,-0.15360365861925213,-0.030999664172000035],[0.6707583178242797,-0.12924590528944324,-0.02656107039798708],[0.7078493464429203,-0.10376424822065368,-0.013415861745491586],[0.7407957851603696,-0.0781379332037592,0.007930798788889054],[0.768331520813292,-0.0533517651534559,0.03665857101216363],[0.789398370522764,-0.030358262607673797,0.07166346274851215],[0.803186747068876,-0.010041052974342518,0.11160025563947584],[0.8091667708735717,0.006819084774351447,0.15493420113106696]],"edges":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,20],[20,21],[21,22],[22,23],[23,24],[24,25],[25,26],[26,27],[27,28],[28,29],[29,30],[30,31],[31,0]],"color":"#d2faff","width":0.011,"shape":"circle","group":1},{"points":[[0.8301207033063029,0.03286025000000001,0.2],[0.8189904738448642,0.04192688312988499,0.2500731098543699],[0.7994445632848399,0.045539345734601444,0.29822193817836],[0.772234110007579,0.04355881290214261,0.3425961525016532],[0.7384047964727286,0.036061395398564317,0.3814904766531515],[0.6992566642277351,0.023335214773928747,0.413410223567901],[0.6562941540402485,0.005869331012716389,0.4371287352727684],[0.6111682910831204,-0.015665051767109806,0.45173452266443004],[0.5656132369629178,-0.04044037931194213,0.45666629352444443],[0.5213796468619113,-0.06750454967839642,0.45173452266443004],[0.4801673928411996,-0.09581750197705144,0.4371287352727684],[0.4435602387107004,-0.12429118532915642,0.41341022356790114],[0.4129649768741199,-0.15183137205171565,0.3814904766531516],[0.3895573660858176,-0.17737970821369586,0.3425961525016532],[0.3742369477012487,-0.1999543855840639,0.29822193817836007],[0.36759247680714235,-0.21868787197150164,0.25007310985437003],[0.369879296693697,-0.23286025000000005,0.20000000000000007],[0.3810095261551356,-0.241926883129885,0.14992689014563004],[0.4005554367151599,-0.24553934573460148,0.10177806182164004],[0.4277658899924208,-0.24355881290214268,0.05740384749834693],[0.46159520352727124,-0.23606139539856433,0.018509523346848578],[0.5007433357722647,-0.2233352147739287,-0.013410223567901003],[0.5437058459597512,-0.20586933101271648,-0.03712873527276844],[0.5888317089168794,-0.18433494823289026,-0.05173452266443007],[0.6343867630370822,-0.15955962068805793,-0.05666629352444447],[0.6786203531380887,-0.13249545032160356,-0.05173452266443007],[0.7198326071588004,-0.1041824980229485,-0.03712873527276844],[0.7564397612892996,-0.07570881467084359,-0.013410223567901086],[0.78703502312588,-0.04816862794828429,0.01850952334684855],[0.8104426339141823,-0.02262029178630419,0.057403847498346816],[0.8257630522987512,-4.5614415936132136e-05,0.10177806182163986],[0.8324075231928575,0.01868787197150161,0.14992689014562993]],"edges":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,20],[20,21],[21,22],[22,23],[23,24],[24,25],[25,26],[26,27],[27,28],[28,29],[29,30],[30,31],[31,0]],"color":"#8be8ff","width":0.006,"shape":"circle","group":1},{"points":[[0.8556896703403366,0.04762250000000007,0.2],[0.8433227487165158,0.05769653681098333,0.25563678872707774],[0.8216050703164889,0.06171038414955721,0.30913548686484443],[0.7913712333417545,0.05950979211349186,0.3584401694462813],[0.7537831071919207,0.05117932822062701,0.4016560851701684],[0.7102851824752614,0.03703912752658747,0.4371224706310012],[0.6625490600447206,0.017632590014129368,0.4634763725252983],[0.6124092123145782,-0.006294501963455351,0.4797050251827],[0.561792485514353,-0.03382264367993569,0.48518477058271603],[0.5126440520687904,-0.06389394408710714,0.4797050251827],[0.46685265871244397,-0.09535277997450156,0.4634763725252983],[0.42617804301188933,-0.1269902059212849,0.4371224706310013],[0.392183307637911,-0.15759041339079521,0.4016560851701684],[0.366174851206464,-0.18597745357077317,0.3584401694462813],[0.34915216411249855,-0.21106042842673764,0.3091354868648445],[0.3417694186746027,-0.23187541330166847,0.25563678872707785],[0.34431032965966335,-0.2476225,0.20000000000000004],[0.35667725128348415,-0.25769653681098326,0.14436321127292223],[0.37839492968351107,-0.26171038414955716,0.09086451313515559],[0.4086287666582452,-0.25950979211349184,0.04155983055371881],[0.4462168928080792,-0.25117932822062705,-0.0016560851701682977],[0.48971481752473867,-0.23703912752658743,-0.03712247063100116],[0.5374509399552791,-0.21763259001412938,-0.0634763725252982],[0.5875907876854216,-0.1937054980365447,-0.0797050251827],[0.6382075144856468,-0.16617735632006433,-0.08518477058271612],[0.6873559479312096,-0.13610605591289282,-0.0797050251827],[0.733147341287556,-0.10464722002549831,-0.0634763725252982],[0.7738219569881106,-0.07300979407871508,-0.037122470631001214],[0.8078166923620889,-0.042409586609204755,-0.0016560851701683255],[0.8338251487935359,-0.0140225464292269,0.041559830553718674],[0.8508478358875013,0.011060428426737628,0.09086451313515538],[0.8582305813253972,0.03187541330166846,0.14436321127292215]],"edges":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,20],[20,21],[21,22],[22,23],[23,24],[24,25],[25,26],[26,27],[27,28],[28,29],[29,30],[30,31],[31,0]],"color":"#54cbec","width":0.006,"shape":"circle","group":1},{"points":[[0.884099633711485,0.06402500000000005,0.2],[0.8703586096850175,0.0752183742344259,0.2618186541411975],[0.8462278559072098,0.07967820461061911,0.3212616520720494],[0.8126347037130606,0.07723310234832431,0.3760446327180903],[0.7708701191021341,0.0679770313562523,0.4240623168557426],[0.7225390916391793,0.052265697251763915,0.46346941181222356],[0.6694989556052451,0.03070287779347705,0.49275152502810915],[0.6137880136828647,0.004117220040605163,0.5107833613141111],[0.557547206127059,-0.026469604088817447,0.5168719673141289],[0.5029378356319893,-0.05988216009678571,0.5107833613141111],[0.4520585096804933,-0.09483642219389066,0.49275152502810915],[0.40686449223543253,-0.1299891176903165,0.4634694118122237],[0.3690925640421233,-0.16398934821199468,0.4240623168557427],[0.3401942791182933,-0.1955305039675257,0.3760446327180903],[0.3212801823472206,-0.22340047602970847,0.32126165207204943],[0.3130771318606696,-0.24652823700185383,0.2618186541411976],[0.31590036628851487,-0.264025,0.20000000000000004],[0.3296413903149824,-0.27521837423442586,0.13818134585880248],[0.3537721440927901,-0.2796782046106191,0.07873834792795063],[0.3873652962869393,-0.27723310234832427,0.023955367281909723],[0.42912988089786575,-0.2679770313562522,-0.024062316855742533],[0.47746090836082067,-0.2522656972517638,-0.06346941181222349],[0.5305010443947547,-0.23070287779347706,-0.09275152502810907],[0.5862119863171351,-0.20411722004060517,-0.11078336131411104],[0.6424527938729409,-0.17353039591118255,-0.11687196731412886],[0.6970621643680106,-0.14011783990321422,-0.11078336131411104],[0.7479414903195066,-0.10516357780610923,-0.09275152502810907],[0.7931355077645673,-0.07001088230968347,-0.0634694118122236],[0.8309074359578766,-0.036010651788005305,-0.024062316855742588],[0.8598057208817065,-0.004469496032474318,0.023955367281909667],[0.8787198176527793,0.023400476029708434,0.07873834792795043],[0.8869228681393303,0.04652823700185382,0.13818134585880237]],"edges":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,20],[20,21],[21,22],[22,23],[23,24],[24,25],[25,26],[26,27],[27,28],[28,29],[29,30],[30,31],[31,0]],"color":"#3588bb","width":0.006,"shape":"circle","group":1},{"points":[[0.9156662596794278,0.08225000000000005,0.19999999999999998],[0.9003984552055752,0.09468708248269547,0.2686873934902194],[0.8735865065635665,0.09964244956735457,0.33473516896894373],[0.8362607819034007,0.09692566927591592,0.3956051474645448],[0.7898556878912601,0.08664114595139144,0.44895812983971395],[0.7361545462657548,0.06918410805751546,0.49274379090247067],[0.6772210617836056,0.04522541977053007,0.5252794722534546],[0.615320015203183,0.015685800045116827,0.5453148459045678],[0.5528302290300655,-0.018299560098686024,0.5520799636823653],[0.49215315070221033,-0.05542462232976191,0.5453148459045678],[0.43562056631165935,-0.09426269132654516,0.5252794722534546],[0.3854049913727028,-0.13332124187812947,0.49274379090247067],[0.34343618226902595,-0.17109927579110518,0.44895812983971406],[0.3113269767981038,-0.20614500440836186,0.3956051474645448],[0.29031131371913405,-0.23711164003300939,0.3347351689689438],[0.2811968131785219,-0.262809152224282,0.26868739349021953],[0.28433374032057207,-0.28225,0.2],[0.2996015447944249,-0.2946870824826954,0.13131260650978052],[0.32641349343643344,-0.29964244956735453,0.06526483103105629],[0.36373921809659926,-0.2969256692759158,0.004394852535455268],[0.4101443121087398,-0.2866411459513914,-0.048958129839713954],[0.46384545373424524,-0.26918410805751536,-0.09274379090247059],[0.5227789382163941,-0.24522541977053008,-0.1252794722534546],[0.5846799847968168,-0.21568580004511692,-0.14531484590456795],[0.6471697709699344,-0.18170043990131407,-0.1520799636823655],[0.7078468492977896,-0.14457537767023806,-0.14531484590456795],[0.7643794336883407,-0.10573730867345472,-0.1252794722534546],[0.8145950086272971,-0.06667875812187052,-0.0927437909024707],[0.856563817730974,-0.028900724208894835,-0.04895812983971398],[0.8886730232018961,0.006145004408361895,0.004394852535455157],[0.9096886862808659,0.03711164003300943,0.06526483103105604],[0.918803186821478,0.06280915222428202,0.13131260650978044]],"edges":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,20],[20,21],[21,22],[22,23],[23,24],[24,25],[25,26],[26,27],[27,28],[28,29],[29,30],[30,31],[31,0]],"color":"#28567d","width":0.006,"shape":"circle","group":1}];
const pairTag = 'black-hole-pair-v1';
function fitHolePair(){
 const rect=canvas.getBoundingClientRect();
 if(rect.width<1||rect.height<1)return;
 let extent=0;
 for(const stroke of strokes)if(stroke.libraryModel===pairTag){
  for(const point of stroke.points){
   const q=projectEndpoint(point);
   extent=Math.max(extent,Math.abs((q.x-rect.left)/rect.width*2-1),Math.abs((q.y-rect.top)/rect.height*2-1));
  }
 }
 if(Number.isFinite(extent)&&extent>0)zoom=Math.min(zoom,.87*zoom/extent);
 schedule();
}

window.addEventListener('DOMContentLoaded',()=>{
  window.AstralDragonJoints.install({getScene:()=>strokes,getSelected:()=>strokes[selectedObject],active:()=>active,
    canvas,project:projectEndpoint,camera:()=>[yaw,pitch],
    orbit:(dx,dy,ratio)=>{
      yaw=Math.max(-1.8,Math.min(1.8,yaw+dx*.012));pitch=Math.max(-1.15,Math.min(1.15,pitch+dy*.009));
      zoom=Math.max(.65,Math.min(2.4,zoom*ratio));schedule();
    },preview:()=>{buildGeometry();schedule();},remember,changed,attach:b13c7Attach,rotate:n3Rodrigues,en});
},{once:true});
/* ASTRAL D04/D05a – scene-owned, reversible model poses.
   Loaded inside the EXISTING 02CZ editor closure, not in a second canvas.
   Never saves geometry from animation or exploded preview. */
(function(){
  const MODEL='astral-dragon-d01';
  const instanceId=s=>s?.libraryModel===MODEL&&/^dragon-[a-f0-9-]{36}-/.test(s.sourceId||'')
    ?s.sourceId.slice(0,43):null;
  const clone=p=>p.map(q=>q.slice());
  const valid=s=>s&&Array.isArray(s.points)&&s.points.length>0&&s.points.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite));
  const center=p=>[0,1,2].map(i=>p.reduce((sum,q)=>sum+q[i],0)/p.length);
  const distance=(a,b)=>Math.hypot(...a.map((x,k)=>x-b[k]));
  const refresh=()=>{buildGeometry();schedule();};
  let activePreview=null;
  // Temporary 3D effects are not added to strokes, never selectable, and
  // never saved into the original editable XYZ model.
  let transientFaces=[],transientInstances=[];
  const dynamic=Object.freeze({
    polygons:()=>transientFaces,
    instances:()=>transientInstances.map(x=>({...x,origin:x.origin.slice(),direction:x.direction.slice(),position:x.position.slice()})),
    status:()=>({count:transientInstances.length,faces:transientFaces.length}),
    clear:()=>{transientFaces=[];transientInstances=[];}
  });
  window.AstralDynamicPreview=dynamic;
  function resolve(id){
    if(typeof id!=='string'||id.length>210)return null;
    const indices=[];
    for(let i=0;i<strokes.length;i++){
      const s=strokes[i];
      if(!s)continue;
      const uid=instanceId(s);
      if(id.startsWith('dragon:')&&uid===id.slice(7))indices.push(i);
      else if(id.startsWith('group:')&&typeof s._n3==='string'&&s._n3===id.slice(6))indices.push(i);
      else if(id.startsWith('stroke:')&&s.sourceId===id.slice(7))indices.push(i);
      else if(id.startsWith('index:')&&i===Number(id.slice(6)))indices.push(i);
    }
    if(!indices.length||indices.length>200||!indices.every(i=>valid(strokes[i])))return null;
    const total=indices.reduce((sum,i)=>sum+strokes[i].points.length,0);
    if(total>12000)return null;
    return {id,indices,dragon:id.startsWith('dragon:'),name:id.startsWith('dragon:')?(en?'Dragon':'Lohikäärme'):(strokes[indices[0]].actorName||strokes[indices[0]].name||id.split(':')[0]),count:indices.length};
  }
  function selection(){
    const s=strokes[selectedObject];
    if(!valid(s))return null;
    const dragon=instanceId(s);
    const id=dragon?'dragon:'+dragon:
      (typeof s._n3==='string'&&s._n3.startsWith('n3-'))?'group:'+s._n3:
      typeof s.sourceId==='string'&&s.sourceId.length?'stroke:'+s.sourceId:'index:'+selectedObject;
    return resolve(id);
  }
  function entities(){
    const result=[],seen=new Set();
    for(let i=0;i<strokes.length;i++){
      if(!valid(strokes[i]))continue;
      const d=instanceId(strokes[i]);
      const id=d?'dragon:'+d:
        (typeof strokes[i]._n3==='string'&&strokes[i]._n3.startsWith('n3-'))?'group:'+strokes[i]._n3:
        typeof strokes[i].sourceId==='string'&&strokes[i].sourceId.length?'stroke:'+strokes[i].sourceId:'index:'+i;
      if(seen.has(id))continue;
      seen.add(id);
      const entity=resolve(id);
      if(entity)result.push(entity);
    }
    return result;
  }
  function restore(redraw=true){
    dynamic.clear();
    if(!activePreview){if(redraw)refresh();return false;}
    for(const item of activePreview.original){
      if(strokes[item.index])strokes[item.index].points=clone(item.points);
    }
    activePreview=null;if(redraw)refresh();return true;
  }
  function start(kind,ids,actors){
    if(activePreview&&activePreview.kind===kind&&JSON.stringify(activePreview.ids)===JSON.stringify(ids))return activePreview;
    restore(false);
    window.AstralK055MScene?.cancel?.();
    window.AstralK055NScene?.cancel?.();
    const indices=[...new Set(ids.flatMap(id=>(actors?.get(id)||resolve(id))?.indices||[]))];
    const capacity=kind==='animate'?previewActorCapacity():12;
    const partLimit=capacity>12?Math.max(360,capacity*29):360;
    const pointLimit=capacity>12?Math.max(12000,capacity*900):12000;
    if(!indices.length||indices.length>partLimit||indices.reduce((n,i)=>n+strokes[i].points.length,0)>pointLimit){
      refresh();return null;
    }
    const originals=indices.map(index=>({index,points:clone(strokes[index].points)}));
    activePreview={kind,ids:ids.slice(),original:originals};
    return activePreview;
  }
  function sceneFromBaseline(state){
    const base=new Map(state.original.map(item=>[item.index,item.points]));
    for(const {index,points} of state.original)strokes[index].points=clone(points);
    return base;
  }
  // Placement belongs to the scene/actor track; geometry only receives a
  // temporary computed projection, never a persistent edit.
  function placement(data){
    const zero={position:[0,0,0],rotation:[0,0,0]};
    if(!data||typeof data!=='object')return zero;
    const safe=(values,limit)=>{
      if(!Array.isArray(values)||values.length!==3)return [0,0,0];
      return values.map(n=>Number.isFinite(n)?Math.max(-limit,Math.min(limit,n)):0);
    };
    return {position:safe(data.position,12),rotation:safe(data.rotation,180)};
  }
  function positionPoint(p,c,pose){
    const angles=pose.rotation.map(d=>d*Math.PI/180);
    let out=p.slice();
    for(let axis=0;axis<3;axis++){
      if(Math.abs(angles[axis])<1e-12)continue;
      const vector=[0,0,0];vector[axis]=1;
      out=n3Rodrigues(out,c,vector,angles[axis]);
    }
    return out.map((v,k)=>+(v+pose.position[k]).toFixed(8));
  }
  function pivotOf(entity,base){
    return center(entity.indices.map(i=>center(base.get(i))));
  }
  function worldDrag(id,dx,dy){
    const entity=Array.isArray(id)?null:resolve(id);
    if((!entity&&!Array.isArray(id))||![dx,dy].every(Number.isFinite))return null;
    const c=Array.isArray(id)?id:center(entity.indices.map(i=>center(strokes[i].points)));
    const right=[Math.cos(yaw),0,Math.sin(yaw)];
    const up=[Math.sin(pitch)*Math.sin(yaw),Math.cos(pitch),-Math.sin(pitch)*Math.cos(yaw)];
    const a=projectEndpoint(c),b=projectEndpoint(c.map((v,i)=>v+right[i]));
    const d=projectEndpoint(c.map((v,i)=>v+up[i]));
    const scaleX=b.x-a.x,scaleY=a.y-d.y;
    if(!Number.isFinite(scaleX)||!Number.isFinite(scaleY)||
       Math.abs(scaleX)<1||Math.abs(scaleY)<1)return null;
    const nx=Math.max(-10,Math.min(10,dx/scaleX));
    const ny=Math.max(-10,Math.min(10,-dy/scaleY));
    return right.map((v,i)=>v*nx+up[i]*ny);
  }
  // D07a: map screen pixels onto the user-selected world-Z plane.
  function screenWorld(px,py,z=0){
    if(![px,py,z].every(Number.isFinite)||Math.abs(z)>12)return null;
    const r=canvas.getBoundingClientRect();if(r.width<1||r.height<1)return null;
    const u=(2*(px-r.left)/r.width-1)*r.width/r.height;
    const v=1-2*(py-r.top)/r.height;
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const k0=3.2*zoom,A=(sy*u-cy*sp*v)/k0,den=cy*cp-A;
       if(Math.abs(den)<.035)return null;
   const depth=((z-cameraFocus[2])-cameraDistance*A)/den,near=cameraDistance-depth;
    if(near<.08)return null;
    const X=u*near/k0,Y=v*near/k0,Z=-sp*Y+cp*depth;
    const x=cameraFocus[0]+cy*X-sy*Z,y=cameraFocus[1]+cp*Y+sp*depth;
    const q=[x,y,z];return q.every(n=>Number.isFinite(n)&&Math.abs(n)<=12)?q:null;
  }
  function invalidate(){buildGeometry();schedule();}
  // D07e: world XYZ centroid of the selected animated actor (same scene as 3D strokes).
  function actorCenter(id){const e=resolve(id);return e?center(e.indices.map(i=>center(strokes[i].points))):null;}
  // D07f: pickable part centers from actual animated scene geometry; no second canvas.
  function partCenters(id){
    const e=resolve(id);if(!e)return [];
    return e.indices.slice(0,100).map(i=>({
      name:String(strokes[i].name||'Osa '+i).slice(0,80),
      sourceId:typeof strokes[i].sourceId==='string'&&strokes[i].sourceId?strokes[i].sourceId:'index:'+i,
      point:center(strokes[i].points)
    })).filter(p=>p.point?.length===3&&p.point.every(Number.isFinite));
  }
  // D07g: segment-based precise mobile picking on the EXISTING projected XYZ parts.
  // Nearest projected true edge wins, rather than centroid of large parts.
  function partPickAt(id,x,y,radius=44){
    const entity=resolve(id);
    if(!entity||![x,y,radius].every(Number.isFinite))return null;
    const distance2=(q,a,b)=>{
      const dx=b.x-a.x,dy=b.y-a.y,n=dx*dx+dy*dy;
      const u=n>1e-8?Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.y-a.y)*dy)/n)):0;
      return {dist:Math.hypot(q.x-(a.x+u*dx),q.y-(a.y+u*dy)),u};
    };
    const hits=[];
    for(const index of entity.indices.slice(0,100)){
      const part=strokes[index];if(!Array.isArray(part.points)||!part.points.length)continue;
      const pts=part.points;const edges=Array.isArray(part.edges)&&part.edges.length?part.edges:null;
      const centerPoint=center(pts),centerScreen=projectEndpoint(centerPoint);
      let best=Number.isFinite(centerScreen.x)&&Number.isFinite(centerScreen.y)?Math.hypot(centerScreen.x-x,centerScreen.y-y):Infinity;
      let point=centerPoint,depth=Number.isFinite(centerScreen.depth)?centerScreen.depth:-Infinity;
      const limit=edges?Math.min(160,edges.length):Math.min(160,Math.max(0,pts.length-1));
      const step=limit?Math.max(1,Math.ceil((edges?.length||pts.length-1)/limit)):1;
      for(let j=0;j<(edges?.length||pts.length-1);j+=step){
        const pair=edges?edges[j]:[j,j+1];if(!pair||pair.length!==2)continue;
        const A=pts[pair[0]],B=pts[pair[1]];if(!A||!B)continue;
        const a=projectEndpoint(A),b=projectEndpoint(B);
        if(![a.x,a.y,a.depth,b.x,b.y,b.depth].every(Number.isFinite)||a.depth>=3.55||b.depth>=3.55)continue;
        const screen=distance2({x,y},a,b);
        if(screen.dist<best){best=screen.dist;point=A.map((v,i)=>v+(B[i]-v)*screen.u);depth=a.depth+(b.depth-a.depth)*screen.u;}
      }
      // Tiny ornaments should not steal nearby ears/legs/tail, while still
      // remaining selectable if touched precisely on their own segments.
      const n=String(part.name||'').toLowerCase();
      const ornament=/viiksi|whisker|silmä|eye|sisus|inner|hammas|tooth|suun|smile/.test(n);
      const score=best+(ornament?5:0);
      if(best<=Math.max(15,Math.min(60,radius))&&point.every(Number.isFinite)&&depth<3.55){
        hits.push({name:String(part.name||'Osa').slice(0,80),sourceId:typeof part.sourceId==='string'&&part.sourceId?part.sourceId:'index:'+index,
          point,dist:best,score,depth});
      }
    }
    hits.sort((a,b)=>a.score-b.score||b.depth-a.depth||a.sourceId.localeCompare(b.sourceId));
    return hits[0]||null;
  }
  // D08a: original XYZ center for release without changing saved vertex data.
  function actorFrameCenter(id){
    const e=resolve(id);return e?window.AstralAttachmentD08a?.center?.(e.indices.map(i=>strokes[i])):null;
  }
  function actorRestCenter(id){
    const e=resolve(id);if(!e)return null;
    const old=new Map((activePreview?.original||[]).map(x=>[x.index,x.points]));
    return window.AstralAttachmentD08a?.center?.(e.indices.map(i=>({points:old.get(i)||strokes[i].points})))||null;
  }
  function actorParts(id){
    const e=resolve(id);if(!e)return [];
    return e.indices.slice(0,100).map(i=>({
      name:String(strokes[i].name||'Osa '+i).slice(0,80),
      sourceId:typeof strokes[i].sourceId==='string'&&strokes[i].sourceId?strokes[i].sourceId:'index:'+i
    }));
  }
  // Read-only geometry export for the editable character library.
  function actorGeometry(id){
    const e=resolve(id);if(!e)return null;
    return e.indices.map(i=>{
      const p=strokes[i];
      return {name:String(p.name||'Osa '+i).slice(0,80),shape:p.shape==='sphere'?'sphere':'line',
        points:p.points.map(q=>q.slice()),edges:Array.isArray(p.edges)?p.edges.map(edge=>edge.slice()):[],
        color:typeof p.color==='string'?p.color:'#e8dcc8',actorName:String(p.actorName||e.name).slice(0,80),
        sourceId:typeof p.sourceId==='string'?p.sourceId:'',sourceCharacterId:typeof p.sourceCharacterId==='string'?p.sourceCharacterId:'',libraryModel:typeof p.libraryModel==='string'?p.libraryModel:'',
        jointName:typeof p.jointName==='string'?p.jointName:'',parentJoint:typeof p.parentJoint==='string'?p.parentJoint:null,
        material:typeof p.material==='string'?p.material:'rabbit-fur',texture:p.texture&&typeof p.texture==='object'?JSON.parse(JSON.stringify(p.texture)):null,editable:true};
    });
  }
  // D16ZR: safe, undoable edits to one shared rabbit body part.
  function updateActorPart(actorId,sourceId,patch={}){
    const entity=resolve(actorId);
    if(!entity||typeof sourceId!=='string'||!patch||typeof patch!=='object')return{ok:false,reason:'part'};
    const index=entity.indices.find(i=>strokes[i]?.sourceId===sourceId);
    if(index===undefined)return{ok:false,reason:'part'};
    const part=strokes[index];
    if(!['astral-rabbit-01','astral-fox-01','astral-snake-01'].includes(part.libraryModel)||part.editable!==true||!Array.isArray(part.points)||!part.points.length)return{ok:false,reason:'not-editable-character'};
    const offset=Array.isArray(patch.offset)?patch.offset:[0,0,0],rotation=Array.isArray(patch.rotation)?patch.rotation:[0,0,0],factor=Number.isFinite(patch.scale)?patch.scale:1;
    if(offset.length!==3||!offset.every(v=>Number.isFinite(v)&&Math.abs(v)<=.75)||rotation.length!==3||!rotation.every(v=>Number.isFinite(v)&&Math.abs(v)<=180)||!Number.isFinite(factor)||factor<.25||factor>3)return{ok:false,reason:'range'};
    const materialColors={'rabbit-fur':'#e8dcc8','rabbit-cream':'#fff0dc','rabbit-pink':'#e87991','rabbit-dark':'#302a29','rabbit-white':'#ffffff','fox-fur':'#d96b24','fox-cream':'#f5e4c8','fox-white':'#fffaf0','fox-dark':'#302723','fox-pink':'#d98791','fox-black':'#17191d','snake-scales':'#398c58','snake-light':'#70b978','snake-head':'#438e5b','snake-eye':'#20272a','snake-white':'#ffffff','snake-tongue':'#dc6475'};
    const material=typeof patch.material==='string'?patch.material:part.material;
    if(!Object.prototype.hasOwnProperty.call(materialColors,material))return{ok:false,reason:'material'};
    let texture=part.texture||null;
    if(Object.prototype.hasOwnProperty.call(patch,'texture')){
      const t=patch.texture;
      if(t===null)texture=null;
      else if(!t||typeof t!=='object'||!['none','fur','scales','stripes','spots','dots','checker','fabric','wood','stone','noise'].includes(t.pattern)||!Number.isFinite(t.scale)||t.scale<.5||t.scale>16||!Number.isFinite(t.intensity)||t.intensity<0||t.intensity>1||!Number.isFinite(t.rotation)||t.rotation< -180||t.rotation>180||!(t.tint===null||/^#[0-9a-f]{6}$/i.test(t.tint))||!(t.imageId===undefined||t.imageId===null||typeof t.imageId==='string'&&/^[a-z0-9-]{5,48}$/.test(t.imageId))||!(t.imageScale===undefined||Number.isFinite(t.imageScale)&&t.imageScale>=.25&&t.imageScale<=8)||!(t.imageOpacity===undefined||Number.isFinite(t.imageOpacity)&&t.imageOpacity>=0&&t.imageOpacity<=1))return{ok:false,reason:'texture'};
      else {
       const validLayer=x=>x&&typeof x==='object'&&['none','fur','scales','stripes','spots','dots','checker','fabric','wood','stone','noise'].includes(x.pattern)&&Number.isFinite(x.scale)&&x.scale>=.5&&x.scale<=16&&Number.isFinite(x.intensity)&&x.intensity>=0&&x.intensity<=1&&Number.isFinite(x.rotation)&&x.rotation>=-180&&x.rotation<=180&&(x.tint===null||/^#[0-9a-f]{6}$/i.test(x.tint))&&(x.imageId===undefined||x.imageId===null||typeof x.imageId==='string'&&/^[a-z0-9-]{5,48}$/.test(x.imageId))&&(x.imageScale===undefined||Number.isFinite(x.imageScale)&&x.imageScale>=.25&&x.imageScale<=8)&&(x.imageOpacity===undefined||Number.isFinite(x.imageOpacity)&&x.imageOpacity>=0&&x.imageOpacity<=1);
       if(t.layers!==undefined&&(!Array.isArray(t.layers)||t.layers.length<1||t.layers.length>3||!t.layers.every(validLayer)))return{ok:false,reason:'texture-layers'};
       texture={pattern:t.pattern,scale:t.scale,intensity:t.intensity,rotation:t.rotation,tint:t.tint,imageId:t.imageId||null,imageScale:t.imageScale??1,imageOpacity:t.imageOpacity??.85,layers:t.layers?JSON.parse(JSON.stringify(t.layers)):undefined};
      }
    }
    remember();
    const centerPoint=center(part.points),radians=rotation.map(v=>v*Math.PI/180);
    part.points=part.points.map(p=>{
      let x=(p[0]-centerPoint[0])*factor,y=(p[1]-centerPoint[1])*factor,z=(p[2]-centerPoint[2])*factor;
      let nextY=y*Math.cos(radians[0])-z*Math.sin(radians[0]),nextZ=y*Math.sin(radians[0])+z*Math.cos(radians[0]);y=nextY;z=nextZ;
      let nextX=x*Math.cos(radians[1])+z*Math.sin(radians[1]);nextZ=-x*Math.sin(radians[1])+z*Math.cos(radians[1]);x=nextX;z=nextZ;
      nextX=x*Math.cos(radians[2])-y*Math.sin(radians[2]);nextY=x*Math.sin(radians[2])+y*Math.cos(radians[2]);x=nextX;y=nextY;
      return [+(centerPoint[0]+x+offset[0]).toFixed(8),+(centerPoint[1]+y+offset[1]).toFixed(8),+(centerPoint[2]+z+offset[2]).toFixed(8)];
    });
    part.material=material;part.color=materialColors[material];part.texture=texture;
    if(part.shape==='sphere'&&window.AstralSkin?.fit)part.skin=window.AstralSkin.fit(part,'solid');
    changed();
    return{ok:true,joint:part.jointName||part.name,material:part.material,texture:part.texture||null,scale:factor,offset,rotation};
  }
  function selectActor(id){
    const entity=resolve(id);
    if(!entity)return false;
    const s=strokes[entity.indices[0]];
    if(window.AstralK055OSelection?.fromStroke){
      window.AstralK055OSelection.fromStroke(s);
    }else{
      selectedObject=entity.indices[0];
      updateObjects();objects.value=String(selectedObject);
      n3Id=typeof s._n3==='string'?s._n3:'';
      n3Update();
    }
    return true;
  }
  function explode(id,percent,actorPlacement){
    if(!Number.isFinite(percent)||percent<0||percent>100)return {ok:false,reason:'percent'};
    const entity=resolve(id);if(!entity||entity.indices.length<2)return {ok:false,reason:'parts'};
    const state=start('explode',[id]);if(!state)return {ok:false,reason:'limits'};
    const base=sceneFromBaseline(state);
    // The exploded view starts from the selected actor's SAVED scene placement.
    const pose=placement(actorPlacement),pivot=pivotOf(entity,base);
    for(const index of entity.indices)base.set(index,base.get(index).map(p=>positionPoint(p,pivot,pose)));
    const groups=new Map();
    for(const index of entity.indices){
      const s=strokes[index],key=s._n3||'part:'+index;
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(index);
    }
    if(groups.size<2){
      groups.clear();
      for(const index of entity.indices)groups.set('part:'+index,[index]);
    }
    const groupData=[...groups.values()].map(indices=>{
      const centers=indices.map(index=>center(base.get(index)));
      return {indices,c:center(centers)};
    });
    const overall=center(groupData.map(g=>g.c));
    const span=Math.max(.1,...groupData.map(g=>distance(g.c,overall)));
    const magnitude=span*1.35*percent/100;
    groupData.forEach((g,k)=>{
      const vector=g.c.map((x,i)=>x-overall[i]);
      let length=Math.hypot(...vector);
      if(length<1e-7){const a=k*2.3999632297;vector[0]=Math.cos(a);vector[1]=Math.sin(a);vector[2]=(k%3-1)*.4;length=Math.hypot(...vector);}
      const offset=vector.map(n=>magnitude*n/length);
      for(const index of g.indices)strokes[index].points=base.get(index).map(p=>p.map((v,j)=>+(v+offset[j]).toFixed(8)));
    });
    refresh();
    return {ok:true,count:entity.count,groups:groups.size,percent};
  }
  const PRESETS=Object.freeze([
    {id:'idle',fi:'Hengitä / paikallaan',en:'Breathe / idle',duration:4},
    {id:'walk',fi:'Kävele',en:'Walk',duration:3},
    {id:'run',fi:'Juokse',en:'Run',duration:2},
    {id:'orbit',fi:'Loiki nuotion ympäri',en:'Hop around campfire',duration:6},
    {id:'hop',fi:'Hypi',en:'Hop',duration:2},
    {id:'jump',fi:'Hyppää',en:'Jump',duration:3},
    {id:'cityflight',fi:'Kaarra aukiolle',en:'Circle the square',duration:12},
    {id:'fly',fi:'Lennä',en:'Fly',duration:4},
    {id:'bow',fi:'Kumarru',en:'Bow',duration:3},
    {id:'wave',fi:'Apulainen · Vilkuta',en:'Assistant · Wave',duration:3},
    {id:'grasp',fi:'Apulainen · Tartu',en:'Assistant · Grip',duration:3},
    {id:'point',fi:'Apulainen · Osoita',en:'Assistant · Point',duration:3},
    {id:'talk',fi:'Apulainen · Puhu',en:'Assistant · Talk',duration:4},
    {id:'dooropen',fi:'Apulainen · Avaa ovi',en:'Assistant · Open door',duration:4},
    {id:'juggle',fi:'Apulainen · Jongleeraa',en:'Assistant · Juggle',duration:8},
  ]);
  function sample(id,seconds){
    const tau=Math.PI*2;
    switch(id){
      case 'walk':return {phase:tau*seconds/1.6,swing:22,lift:.025,dx:.07};
      case 'run':return {phase:tau*seconds/.82,swing:36,lift:.055,dx:.12};
      case 'hop':return {phase:tau*seconds/1.1,swing:19,lift:.17,dx:0};
      case 'jump':return {phase:tau*seconds/2.4,swing:24,lift:.25,dx:.04};
      case 'cityflight':
      case 'fly':return {phase:tau*seconds/1.25,swing:36,lift:.09,dx:.08};
      case 'bow':return {phase:tau*seconds/3,swing:20,lift:.015,dx:0};
      default:return {phase:tau*seconds/4,swing:3,lift:.018,dx:0};
    }
  }
  // Cat uses the real Cat Joints geometry, not the old sliding placeholder.
  // Rig is adapted on per-frame COPIES, so the original painted XYZ never changes.
  function applyCatPose(partCopies,clip,secs){
    const api=window.AstralCatJoints;
    if(!api?.pose||!Array.isArray(api.joints))return false;
    const cat=partCopies.filter(p=>/^cat-/.test(p.sourceId||''));
    if(!cat.some(p=>p.sourceId==='cat-vartalo')||cat.length<8)return false;
    for(const p of cat){p.catRig=1;if(p.catPose)p.catPose={...p.catPose};}
    const body=cat.find(p=>p.sourceId==='cat-vartalo');
    if(body?.catBoundRest)body.catBoundRest=JSON.parse(JSON.stringify(body.catBoundRest));
    const phase=sample(clip,secs).phase,swing=Math.sin(phase);
    const trot=['walk','run','hop','jump'].includes(clip);
    const magnitude=clip==='run'?35:clip==='walk'?21:clip==='hop'?14:clip==='jump'?18:3;
    let changed=false;
    for(const spec of api.joints){
      let degrees=0;
      if(trot&&/^(?:etu|taka)tassu/.test(spec.id)){
        const isFront=spec.id.startsWith('etu');
        const side=spec.id.endsWith('-1')?-1:1;
        const opposition=(isFront?1:-1)*side;
        degrees=magnitude*swing*opposition;
      }else if(spec.id==='tail')degrees=(trot?11:4)*Math.sin(phase-.55);
      else if(spec.id==='neck')degrees=clip==='bow'?20*Math.sin(phase*.5):3*Math.sin(phase*.5);
      else if(spec.id.startsWith('ear'))degrees=2*Math.sin(phase*.7);
      if(!degrees)continue;
      const baseline=Number(body?.catPose?.[spec.id])||0;
      changed=api.pose(cat,spec,Math.max(-spec.limit,Math.min(spec.limit,baseline+degrees)))||changed;
    }
    return changed;
  }
  // Build a low-detail native mesh once per batch. Keep the rabbit's articulation,
  // colors and six axis extrema; no browser-specific sprites or secondary scene.
  function compactRabbit(parts){
    const mesh=new Map();
    const caps=[[0,2,4],[2,1,4],[1,3,4],[3,0,4],[2,0,5],[1,2,5],[3,1,5],[0,3,5]];
    for(const part of parts){
      const role=part.motionRole||window.AstralCharacterMotionD07c?.infer?.(part.name)||part.name;
      const solid=part.shape==='sphere';
      const key=JSON.stringify([role,part.color,solid]);
      if(!mesh.has(key))mesh.set(key,{name:part.name,motionRole:role,color:part.color,shape:'line',width:.003,
        points:[],edges:[],...(solid?{skin:{kind:'solid',layout:'faces',faces:[]}}:{})});
      const item=mesh.get(key),offset=item.points.length;
      if(solid){
        const bounds=[0,1,2].map(axis=>[Math.min(...part.points.map(p=>p[axis])),Math.max(...part.points.map(p=>p[axis]))]);
        const middle=bounds.map(([min,max])=>(min+max)/2);
        for(let axis=0;axis<3;axis++)for(const value of bounds[axis]){
          const p=middle.slice();p[axis]=value;item.points.push(p);
        }
        for(const face of caps)item.skin.faces.push(face.map(i=>offset+i));
        for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)if((i>>1)!==(j>>1))item.edges.push([offset+i,offset+j]);
      }else{
        item.points.push(...part.points);
        for(const [a,b] of part.edges)item.edges.push([offset+a,offset+b]);
      }
    }
    return [...mesh.values()];
  }
  function insertCharacterBatch(parts,labels,positions){
    const capacity=previewActorCapacity();
    if(capacity===12||!Array.isArray(labels)||!labels.length||labels.length>25||
       !Array.isArray(positions)||positions.length!==labels.length||
       !positions.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)))return [];
    const mesh=compactRabbit(window.AstralCity.geometry(parts,labels[0]));
    if(strokes.length+mesh.length*labels.length>actorStrokeBudget())return [];
    const groups=labels.map((label,i)=>{
      const group='n3-character-'+crypto.randomUUID();
      return mesh.map((item,j)=>{
        const part={...item,actorName:label,plane:planeId,_n3:group,sourceId:group+'-'+j,
          points:item.points.map(p=>p.map((v,k)=>+(v+positions[i][k]).toFixed(8))),
          edges:item.edges.map(edge=>edge.slice())};
        if(item.skin)part.skin={...item.skin,faces:item.skin.faces.map(face=>face.slice())};
        b13c7Attach(part);
        return part;
      });
    });
    restore(false);stopStroke();remember();
    const actors=[];
    for(const group of groups){
      const first=strokes.length;
      strokes.push(...group);
      actors.push({id:'group:'+group[0]._n3,indices:group.map((_,j)=>first+j),dragon:false,name:group[0].actorName,count:group.length});
    }
    selectedObject=actors[actors.length-1].indices[0];
    changed();n3Update();return actors;
  }
  // Place each newly inserted character in an unoccupied ground-plane slot.
  // Character models use Y as their vertical axis; X/Z are the placement plane.
  function characterSpawnOffset(items){
    const points=items.flatMap(item=>Array.isArray(item.points)?item.points:[]).filter(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite));
    if(!points.length)return[0,0,0];
    const bounds=axis=>[Math.min(...points.map(p=>p[axis])),Math.max(...points.map(p=>p[axis]))];
    const bx=bounds(0),bz=bounds(2),width=Math.max(.35,bx[1]-bx[0]),depth=Math.max(.35,bz[1]-bz[0]);
    const cx=(bx[0]+bx[1])/2,cz=(bz[0]+bz[1])/2,gap=.55,stepX=width+gap,stepZ=depth+gap;
    const occupied=[];
    for(const entity of entities()){
      const ps=entity.indices.flatMap(i=>strokes[i]?.points||[]).filter(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite));
      if(!ps.length)continue;
      const ex=[Math.min(...ps.map(p=>p[0])),Math.max(...ps.map(p=>p[0]))],ez=[Math.min(...ps.map(p=>p[2])),Math.max(...ps.map(p=>p[2]))];
      // Ignore oversized scene/terrain geometry; it is not a character placement obstacle.
      if(ex[1]-ex[0]>18||ez[1]-ez[0]>18)continue;
      occupied.push({x:ex,z:ez});
    }
    const candidates=[[0,0]];
    for(let ring=1;ring<=16;ring++){
      for(let x=-ring;x<=ring;x++)candidates.push([x, -ring],[x,ring]);
      for(let z=-ring+1;z<ring;z++)candidates.push([-ring,z],[ring,z]);
    }
    for(const [gx,gz] of candidates){
      const targetX=gx*stepX,targetZ=gz*stepZ;
      const boxX=[targetX-width/2-gap/2,targetX+width/2+gap/2],boxZ=[targetZ-depth/2-gap/2,targetZ+depth/2+gap/2];
      const collision=occupied.some(o=>boxX[0]<o.x[1]+gap/2&&boxX[1]>o.x[0]-gap/2&&boxZ[0]<o.z[1]+gap/2&&boxZ[1]>o.z[0]-gap/2);
      if(!collision)return[+(targetX-cx).toFixed(8),0,+(targetZ-cz).toFixed(8)];
    }
    return[+(17*stepX-cx).toFixed(8),0,-cz];
  }
  function insertCharacter(parts,label){
    const items=window.AstralCity.geometry(parts,label);
    if(strokes.length+items.length>2048)return null;
    const offset=characterSpawnOffset(items);
    restore();stopStroke();remember();selectedObject=strokes.length;
    for(const part of items){
      part.points=part.points.map(p=>[+(p[0]+offset[0]).toFixed(8),+(p[1]+offset[1]).toFixed(8),+(p[2]+offset[2]).toFixed(8)]);
      if(part.shape==='sphere')part.skin=window.AstralSkin.fit(part,'solid');
      part.plane=planeId;strokes.push(part);b13c7Attach(part);
    }
    changed();n3Update();return selection();
  }
     function frameCity(points){
     cameraResetState();yaw=-.22;pitch=.34;const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
    let extent=0;
    for(const p of [...points,...strokes.flatMap(obj=>obj.points),...window.AstralSceneObjects.polygons().flatMap(face=>face.v),...(window.AstralWizardResidenceD15C?.boundsPoints?.()||[])]){
      const q=projectEndpoint(p);extent=Math.max(extent,Math.abs(2*(q.x-rect.left)/rect.width-1),Math.abs(2*(q.y-rect.top)/rect.height-1));
    }
    if(extent>0)zoom=Math.min(1.5,.76*zoom/extent);schedule();
  }
  function insertCat(data){
    if(!data||data.format!=='ASTRAL_3D_DRAWING'||data.version!==1||
      !Array.isArray(data.strokes)||data.strokes.length!==23)return {ok:false,reason:'model'};
    const existing=strokes.findIndex(p=>p.sourceId==='cat-vartalo');
    if(existing>=0){
      selectedObject=existing;updateObjects();n3Update();schedule();
      return {ok:true,existing:true,actor:selection()};
    }
    if(strokes.length+data.strokes.length>2048)return {ok:false,reason:'capacity'};
    const cat=data.strokes.map(s=>({...s,points:s.points?.map(p=>p.slice()),edges:s.edges?.map(e=>e.slice())}));
    if(cat.some(p=>!valid(p)||!Array.isArray(p.edges)||p.points.length>3199||
      p.edges.some(e=>!Array.isArray(e)||e.length!==2||e.some(i=>!Number.isInteger(i)||i<0||i>=p.points.length))))
      return {ok:false,reason:'invalid'};
    if(cat.reduce((total,p)=>total+p.edges.length,0)!==561)return {ok:false,reason:'edges'};
    const currentMax=strokes.reduce((max,s)=>Math.max(max,...(Array.isArray(s.points)?s.points.map(p=>p[0]):[])), -Infinity);
    const catMin=Math.min(...cat.flatMap(s=>s.points.map(p=>p[0])));
    const offset=Number.isFinite(currentMax)?currentMax+.65-catMin:0;
    stopStroke();remember();
    const first=strokes.length;
    for(const part of cat){
      part.points=part.points.map(p=>[p[0]+offset,p[1],p[2]]);
      part.plane=planeId;
      part.catRig=1;
      try{if(window.AstralSkin?.fit)part.skin=window.AstralSkin.fit(part,'solid')}catch{}
      strokes.push(part);b13c7Attach(part);
    }
    selectedObject=first;
    changed();n3Update();
    const rect=canvas.getBoundingClientRect();
    if(rect.width&&rect.height){
      let extent=0;
      for(const s of strokes)for(const point of s.points){
        const q=projectEndpoint(point);
        if(q&&Number.isFinite(q.x)&&Number.isFinite(q.y))
          extent=Math.max(extent,Math.abs(2*(q.x-rect.left)/rect.width-1),Math.abs(2*(q.y-rect.top)/rect.height-1));
      }
      if(extent>1)zoom=Math.min(zoom,.84*zoom/extent);
    }
    schedule();
    return {ok:true,existing:false,actor:selection(),count:cat.length};
  }
  function applyDragonPose(partCopies,clip,secs){
    const api=window.AstralDragonJoints;
    if(!api?.prepare)return;
    const s=sample(clip,secs),v=Math.sin(s.phase);
    const settle=clip==='cityflight'?window.AstralDragonFlight.smooth(8.3,11.3,secs):0;
    const swing=s.swing*v*(1-settle)-56*settle;
    const joints=[];
    if(clip==='fly'||clip==='cityflight'){
      if(clip==='cityflight')joints.push(...window.AstralDragonFlight.legs(secs));
      joints.push(['humerusL',swing],['humerusR',swing],['forearmL',swing*.25+56*settle],['forearmR',swing*.25+56*settle],
        ['tail1',4*v],['tail2',7*v],['neck1',4*v]);
    }else if(['walk','run','hop','jump'].includes(clip)){
      joints.push(['foreLupper',swing],['hindRupper',swing],['foreRupper',-swing],['hindLupper',-swing],
        ['foreLlower',Math.max(0,swing)*.32],['foreRlower',Math.max(0,-swing)*.32],
        ['hindLlower',Math.max(0,-swing)*.25],['hindRlower',Math.max(0,swing)*.25],
        ['tail1',5*v],['tail2',8*v]);
    }else if(clip==='bow'){
      joints.push(['neck1',12*Math.sin(s.phase*.5)],['skull',9*Math.sin(s.phase*.5)],['jaw',7*Math.max(0,v)]);
    }else{
      joints.push(['tail1',2*v],['neck1',2*v],['jaw',3*Math.max(0,v)]);
    }
    const parts=partCopies.filter(p=>p.libraryModel===MODEL);
    for(const [name,degrees] of joints){
      const p=parts.find(p=>p.sourceId?.endsWith('-'+name));
      if(!p)continue;
      const change=api.prepare(parts,name,(p.jointDegrees||0)+degrees,n3Rodrigues);
      if(!change?.changes)continue;
      for(const item of change.changes)item.p.points=item.points;
      if(change.part)change.part.jointDegrees=change.next;
    }
  }
  // D05b1: one base clip plus independent, deterministic additive joint layers.
  // A layer never creates or saves model geometry: all animation is performed on
  // ephemeral part copies and restored before the next sampled frame.
  const LAYER_TYPES=Object.freeze([
    {id:'head',fi:'Pään liike',en:'Head movement'},
    {id:'jaw',fi:'Avaa suu',en:'Open jaw'},
    {id:'tail',fi:'Hännän liike',en:'Tail movement'},
    {id:'fire',fi:'Tulensyöksy',en:'Fire breath'}
  ]);
  function layerSpec(value){
    if(!value||typeof value!=='object'||!LAYER_TYPES.some(x=>x.id===value.type))return null;
    if(!Number.isFinite(value.start)||!Number.isFinite(value.duration))return null;
    const start=Math.max(0,Math.min(12,value.start));
    const duration=Math.max(.2,Math.min(12-start,value.duration));
    if(!(duration>=.2))return null;
    return {type:value.type,start,duration,enabled:value.enabled!==false};
  }
  function layersOf(entry){
    if(!Array.isArray(entry?.layers))return [];
    const used=new Set();
    return entry.layers.slice(0,4).map(layerSpec).filter(layer=>{
      if(!layer||used.has(layer.type))return false;
      used.add(layer.type);return true;
    });
  }
  function applyDragonLayers(partCopies,entry,time){
    const api=window.AstralDragonJoints;
    if(!api?.prepare)return 0;
    const parts=partCopies.filter(p=>p.libraryModel===MODEL);
    if(!parts.length)return 0;
    let count=0;
    for(const layer of layersOf(entry)){
      if(!layer.enabled||time<layer.start||time>layer.start+layer.duration)continue;
      const progress=time-layer.start,until=layer.duration-progress;
      const envelope=Math.max(0,Math.min(1,progress/.25,until/.25));
      if(!envelope)continue;
      let joints;
      if(layer.type==='head'){
        const angle=12*Math.sin(Math.PI*2*progress/1.5)*envelope;
        joints=[['neck2',angle],['skull',angle*.65]];
      }else if(layer.type==='jaw'||layer.type==='fire'){
        const angle=(layer.type==='fire'?27:31)*envelope;
        joints=[['jaw',angle]];
      }else{
        const angle=9*Math.sin(Math.PI*2*progress/1.1)*envelope;
        joints=[['tail1',angle],['tail2',angle*.55]];
      }
      for(const [name,angle] of joints){
        const part=parts.find(p=>p.sourceId?.endsWith('-'+name));
        if(!part||!Number.isFinite(angle))continue;
        const change=api.prepare(parts,name,(part.jointDegrees||0)+angle,n3Rodrigues);
        if(!change?.changes)continue;
        for(const piece of change.changes)piece.p.points=piece.points;
        if(change.part)change.part.jointDegrees=change.next;
        count++;
      }
    }
    return count;
  }
  const FIRE_INTERVAL=.22,FIRE_LIFETIME=.88,FIRE_MAX_VISIBLE=6;
  const vecAdd=(a,b)=>a.map((v,i)=>v+b[i]);
  const vecSub=(a,b)=>a.map((v,i)=>v-b[i]);
  const vecMul=(a,k)=>a.map(v=>v*k);
  const unit=v=>{
    const len=Math.hypot(...v);
    return len>1e-8?v.map(x=>x/len):[-1,0,0];
  };
  function travel(entry,t){
      const seconds=Math.max(0,(t-(Number(entry.start)||0)));
      const props=sample(entry.clip,seconds);
      const phase=props.phase,sine=Math.sin(phase);
      const raise=entry.clip==='jump'?props.lift*Math.pow(Math.max(0,Math.sin(phase*.5)),2)
        :entry.clip==='hop'?props.lift*Math.abs(sine)
        :props.lift*Math.sin(phase);
      const dx=['walk','run','fly'].includes(entry.clip)
      ?props.dx*seconds*.45:props.dx*Math.sin(phase*.5);
    return {seconds,dx,raise};
  }
  function dragonWorld(entry,t,base,entity){
    const pivot=pivotOf(entity,base),pose=placement(entry),{seconds,dx,raise}=travel(entry,t);
    const custom=window.AstralRouteFollowerD07b?.frame?.(entry,t,pivot);
    if(custom)return custom.world;
    if(entry.clip!=='cityflight')return q=>positionPoint([q[0]+dx,q[1]+raise,q[2]],pivot,pose);
    const route=entry.circusOrbit && window.AstralD17S?.flightFrame
      ?window.AstralD17S.flightFrame(seconds,entry.flightTrim)
      :window.AstralDragonFlight.frame(seconds,entry.flightTrim);
    return q=>positionPoint(route.world(q),[0,0,0],pose);
  }
  function sampleDragonAt(entity,entry,seconds,base){
    const parts=entity.indices.map(index=>({
      ...strokes[index],points:clone(base.get(index)),_astralIndex:index
    }));
    applyDragonPose(parts,entry.followRoute&&window.AstralRouteFollowerD07b?.hasRoute?.(entry)?'fly':entry.clip,Math.max(0,seconds-(Number(entry.start)||0)));
    applyDragonLayers(parts,entry,seconds);
    window.AstralJointD07f?.pose?.(parts,entry,seconds);
    const world=dragonWorld(entry,seconds,base,entity);
    const sampled=parts.filter(p=>/-(skull|snout)$/.test(p.sourceId)).map(p=>({...p,points:p.points.map(world)}));
    const skull=sampled.find(p=>p.sourceId?.endsWith('-skull'));
    const snout=sampled.find(p=>p.sourceId?.endsWith('-snout'));
    if(!skull||!snout)return null;
    const c1=center(skull.points),c2=center(snout.points);
    const dir=unit(vecSub(c2,c1));
    const origin=vecAdd(c2,vecMul(dir,.10));
    return {origin,direction:dir};
  }
  function fireGeometry(inst){
    const {direction,position,age,life}=inst;
    const up=Math.abs(direction[1])>.90?[1,0,0]:[0,1,0];
    const v=unit([
      direction[1]*up[2]-direction[2]*up[1],
      direction[2]*up[0]-direction[0]*up[2],
      direction[0]*up[1]-direction[1]*up[0]
    ]);
    const w=[
      direction[1]*v[2]-direction[2]*v[1],
      direction[2]*v[0]-direction[0]*v[2],
      direction[0]*v[1]-direction[1]*v[0]
    ];
    const fade=Math.max(0,Math.sin(Math.PI*age/life));
    const radius=(.055+.045*age)*fade;
    if(radius<.0005)return [];
    const length=(.16+.13*age)*fade;
    const tail=vecAdd(position,vecMul(direction,-length*.5));
    const tip=vecAdd(position,vecMul(direction,length*.8));
    const n=7,colors=[[1,.28,.03],[1,.51,.06],[1,.78,.14]];
    const faces=[];
    for(let i=0;i<n;i++){
      const theta=2*Math.PI*i/n,theta2=2*Math.PI*(i+1)/n;
      const ring=(angle)=>{
        const offset=vecAdd(vecMul(v,Math.cos(angle)*radius),vecMul(w,Math.sin(angle)*radius));
        return vecAdd(position,offset);
      };
      const a=ring(theta),b=ring(theta2);
      const color=colors[(inst.sequence+i)%colors.length];
      faces.push({v:[a,b,tip],c:color});
      faces.push({v:[tail,b,a],c:[.75,.19,.025]});
    }
    return faces;
  }
  function birthsFor(entry,entity,base){
    const fire=layersOf(entry).find(x=>x.type==='fire'&&x.enabled);
    if(!fire||!entity.dragon)return [];
    const first=fire.start+.07,last=fire.start+fire.duration-.07;
    if(last<first)return [];
    const spawned=[];
    for(let k=0; ;k++){
      const spawnTime=+(first+k*FIRE_INTERVAL).toFixed(4);
      if(spawnTime>last)break;
      const anchor=sampleDragonAt(entity,entry,spawnTime,base);
      if(!anchor)continue;
      // D17S: target the actual existing campfire from the real dragon snout.
      // The native parabolic projectile is retained; no scripted fake ignition.
      const target=entry.circusOrbit?window.AstralCampfire?.config?.().position:null;
      const impactAge=.82;
      const aim=target&&Array.isArray(target)&&target.length===3
        ?target.map((v,i)=>(v-anchor.origin[i]+(i===1?.045*impactAge*impactAge:0))/
            (.16+.65*impactAge))
        :anchor.direction;
      spawned.push({
        id:entry.id+':fire:'+fire.start.toFixed(2)+':'+k,
        type:'fire-breath',
        sourceActorId:entry.id,
        spawnTime,lifetime:entry.circusOrbit?1.3:FIRE_LIFETIME,
        life:entry.circusOrbit?1.3:FIRE_LIFETIME,
        origin:anchor.origin,direction:aim,sequence:k
      });
    }
    return spawned;
  }
  function nearestAnchor(point){
    const moving=new Set(activePreview?.original.map(x=>x.index)||[]);
    let best=null,dist=Infinity;
    strokes.forEach((st,i)=>{
      if(moving.has(i)||st._b13cLink)return;
      const meta=b13c7Attach(st);
      for(const a of meta?.anchors||[]){
        const d=Math.hypot(...a.point.map((v,j)=>v-point[j]));
        if(d<dist){dist=d;best={uid:meta.objectId,role:a.role,position:a.point.slice()};}
      }
    });
    return best;
  }
  function animate(entries,t,campDraft,globalTime=t){
    const capacity=previewActorCapacity();
    if(!Array.isArray(entries)||entries.length>Math.max(24,capacity)||!Number.isFinite(t))return {ok:false,reason:'data'};
    const actors=new Map();
    const frameActor=id=>{
      if(!actors.has(id))actors.set(id,resolve(id));
      return actors.get(id);
    };
    const validEntries=entries.filter(x=>x&&frameActor(x.id)&&PRESETS.some(p=>p.id===x.clip)).slice(0,capacity);
    const ids=validEntries.map(x=>x.id);
    if(!ids.length){restore();return {ok:false,reason:'empty'};}
    const state=start('animate',ids,actors);
    if(!state)return {ok:false,reason:'limits'};
    const base=sceneFromBaseline(state);
    const d17s=validEntries.some(e=>e.circusOrbit===true);
    const d17sFire=!d17s||(globalTime>=20&&globalTime<28);
    const camp=window.AstralCampfire, cfg=camp.config(), key=JSON.stringify(validEntries)+
      JSON.stringify(validEntries.filter(e=>e.followRoute).map(e=>window.AstralRoutesD07a?.coords?.(e.routeId)||[]))+String(d17sFire);
    if(state.birthKey!==key){
      state.births=validEntries.flatMap(e=>e.circusOrbit&&!d17sFire?[]:birthsFor(e,frameActor(e.id),base));
      state.birthKey=key;
    }
    const particles=state.births.filter(p=>p.spawnTime<=t&&t<p.spawnTime+p.lifetime)
      .map(p=>({...p,age:t-p.spawnTime,position:camp.positionAt(p,t-p.spawnTime)}));
    const anchor=campDraft?null:cfg.anchor;
    const point=anchor&&window.AstralChalkboardXYZ3D.anchors(anchor.uid).find(a=>a.role===anchor.role)?.point;
    camp.sample(state.births,t,campDraft||point||cfg.position,
      d17s?globalTime:null,d17s?globalTime-t:0);
    const orbitCenter=camp.status().position;
    for(const entry of validEntries){
      const entity=frameActor(entry.id);
      if(!entity)continue;
      const {seconds,dx,raise}=travel(entry,t);
      const parts=entity.indices.map(index=>({...strokes[index],points:clone(base.get(index)),_astralIndex:index}));
      const pose=placement(entry),pivot=pivotOf(entity,base);
      const hopRaise=entry.clip==='orbit'?window.AstralCharacterMotionD07c?.hop?.(seconds,entry.motion?.period)?.height||0:0;
      const routeTransform=window.AstralRouteFollowerD07b?.frame?.(entry,t,pivot,['hop','jump'].includes(entry.clip)?raise:hopRaise)?.world||null;
      const dragonTransform=entity.dragon?(routeTransform||dragonWorld(entry,t,base,entity)):null;
      if(entity.dragon){
        applyDragonPose(parts,entry.followRoute&&window.AstralRouteFollowerD07b?.hasRoute?.(entry)?'fly':entry.clip,seconds);
        applyDragonLayers(parts,entry,t);
        if(entry.clip==='cityflight'&&!window.AstralRouteFollowerD07b?.hasRoute?.(entry))window.AstralDragonFlight.plant(parts,seconds);

      }else {
        applyCatPose(parts,entry.clip,seconds);
        // Imported characters and Pupu use per-part XYZ motions, never the saved strokes.
        if(!parts.some(p=>/^cat-/.test(p.sourceId||''))&&!parts.some(p=>p.actorName==='Taikurin apulainen'||p.actorName==='Taikurin ovi'))
          window.AstralCharacterMotionD07c?.pose?.(parts,entry,seconds);
      }
      // Additive per-part channel is evaluated after built-in gait and before world XYZ route.
      window.AstralJointD07f?.pose?.(parts,entry,t);
      window.AstralAssistantMotionD16M?.pose?.(parts,entry,t);
      window.AstralMagicianD16V?.pose?.(parts,entry,seconds);
      window.AstralMagicianHandsD16W?.pose?.(parts,entry,seconds);
      window.AstralMagicianModelD16ZB?.animate?.(parts,entry,seconds);
      for(const p of parts){
        const idx=p._astralIndex;
        if(!base.has(idx))continue;
        strokes[idx].points=p.points.map(q=>
          dragonTransform?dragonTransform(q):routeTransform?routeTransform(q):entry.clip==='orbit'?window.AstralCity.orbit(positionPoint(q,pivot,pose),orbitCenter,seconds,entry.motion):
          positionPoint([q[0]+dx,q[1]+raise,q[2]],pivot,pose));
      }
    }
    // D08a: socket relations compose AFTER every actor's ordinary XYZ animation.
    // The next frame resets all points from state.original, so no baked transforms.
    window.AstralAttachmentD08a?.apply?.(validEntries,id=>{
      const ent=frameActor(id);return ent?ent.indices.map(i=>strokes[i]):[];
    });
    // D08c0: gravity is a frame-local XYZ effect AFTER D08a constraints.
    // A supported hat cannot fall, and a released rabbit lands on the stage.
    window.AstralGravityD08c0?.apply?.(validEntries,id=>{
      const ent=frameActor(id);return ent?ent.indices.map(i=>strokes[i]):[];
    },globalTime);
    window.AstralAssistantMotionD16M?.contact?.(validEntries,id=>{
      const ent=frameActor(id);return ent?ent.indices.map(i=>strokes[i]):[];
    },globalTime);
    // D08c1: each pigeon is an ordinary editable XYZ actor, flying only after
    // the same time-stamped canvas opening exists. No separate sprites/canvas.
    const d08c1Parts=id=>{const ent=frameActor(id);return ent?ent.indices.map(i=>strokes[i]):[];};
    // D08d: door-constrained walk before the dragon reads the magician position.
    // Shift the hat and rabbit along with their existing XYZ parent relationship.
    window.AstralCircusShowD08d?.moveMagician?.(validEntries,d08c1Parts,globalTime);
    window.AstralTentD08c1?.applyPigeons?.(validEntries,d08c1Parts,globalTime);
    window.AstralTentD08c1?.dragonArrival?.(validEntries,d08c1Parts,globalTime);
    // D08c2 validates the shared roof crossing and resolves native dragon feet
    // against the same stage floor. Source strokes remain unchanged.
    window.AstralCircusD08c2?.afterArrival?.(validEntries,d08c1Parts,globalTime);
    window.AstralCircusShowD08d?.afterAudience?.(validEntries,d08c1Parts,globalTime);
    window.AstralAudienceHomeD13?.apply?.(validEntries,d08c1Parts,window.AstralObserverD13B?.homeLocalTime?.(globalTime)??globalTime);
    // D08f: one existing rabbit digs after dragon arrival. Geometry is frame-only.
    window.AstralRabbitTunnelD08f?.applyRabbit?.(validEntries,d08c1Parts,globalTime);
    window.AstralDragonRideD10?.apply?.(validEntries,d08c1Parts,globalTime);
    window.AstralJugglingD11?.apply?.(validEntries,d08c1Parts,globalTime);
    window.AstralObserverD13B?.apply?.(validEntries,d08c1Parts,globalTime);
    window.AstralViewModesD14A?.onFrame?.(validEntries,d08c1Parts,globalTime);
    window.AstralDayNightD14I?.setDragonFrame?.(validEntries,d08c1Parts,globalTime);
    transientInstances=particles;
    transientFaces=particles.flatMap(fireGeometry);

    refresh();
    return {ok:true,actors:validEntries.length,time:t,effects:transientInstances.length};
  }
  window.AstralD16IRefreshNative=()=>window.AstralRoomFollowD16I?.capture?.(window.AstralAnimationBridge?.resolve,strokes)||0;
   /* D16L.1: native face morph. Changes original XYZ vertices atomically.
     Undo/redo, normal scene persistence and the single WebGL renderer are reused. */
  function d16lFace(id,next={}){
    const entity=resolve(id);
    if(!entity?.indices?.length||!next||typeof next!=='object')return {ok:false,reason:'character'};
    const first=strokes[entity.indices[0]];
    if(first?.actorName!=='Taikurin apulainen')return {ok:false,reason:'not-assistant'};
    const old=first.astralAssistantFace||{eyesOpen:true,mouthOpen:false};
    const state={
      eyesOpen:typeof next.eyesOpen==='boolean'?next.eyesOpen:old.eyesOpen!==false,
      mouthOpen:typeof next.mouthOpen==='boolean'?next.mouthOpen:!!old.mouthOpen
    };
    if(state.eyesOpen===(old.eyesOpen!==false)&&state.mouthOpen===!!old.mouthOpen)
      return {ok:true,unchanged:true,...state};
    const head=entity.indices.map(i=>strokes[i]).find(s=>s.name==='Pää · D16L');
    const headPts=head?.points;
    if(!Array.isArray(headPts)||headPts.length<12)return {ok:false,reason:'head-frame'};
    const direction=headPts[3].map((v,i)=>v-headPts[9][i]);
    const magnitude=Math.hypot(...direction);
    if(!Number.isFinite(magnitude)||magnitude<1e-9)return {ok:false,reason:'head-up'};
    const up=direction.map(v=>v/magnitude);
    const factorEyes=state.eyesOpen===false?.085:1/.085;
    const factorMouth=state.mouthOpen?5.2:1/5.2;
    const needEye=state.eyesOpen!==(old.eyesOpen!==false);
    const needMouth=state.mouthOpen!==!!old.mouthOpen;
    const targets=entity.indices.map(i=>strokes[i]).filter(s=>
      needEye&&/^(Vasen|Oikea) (silmä|pupilli) · D16L$/.test(s.name)
      ||needMouth&&s.name==='Suu · D16L');
    if(targets.length!==(needEye?4:0)+(needMouth?1:0))return {ok:false,reason:'face-parts'};
    remember();
    for(const s of targets){
      const center=[0,1,2].map(i=>s.points.reduce((sum,p)=>sum+p[i],0)/s.points.length);
      const factor=s.name==='Suu · D16L'?factorMouth:factorEyes;
      s.points=s.points.map(point=>{
        const delta=point.map((v,i)=>v-center[i]);
        const projection=delta.reduce((sum,v,i)=>sum+v*up[i],0);
        return point.map((v,i)=>+(v+(factor-1)*projection*up[i]).toFixed(7));
      });
    }
    first.astralAssistantFace=state;
    changed();
    return{ok:true,changed:targets.length,...state};
  }
/* D16M: true 3D joint, hinge and reach edits; same undo and scene save. */
function d16mJoint(id,pose){
 const e=resolve(id),api=window.AstralAssistantMotionD16M;
 if(!e||!api||!pose||typeof pose!=='object')return{ok:false,reason:'data'};
 const first=strokes[e.indices[0]];
 if(first?.actorName!=='Taikurin apulainen')return{ok:false,reason:'type'};
 if(activePreview)restore();
 if(window.AstralK055NScene?.status()?.active)window.AstralK055NScene.cancel();
 const current={...(first.astralAssistantJoint||{})},next={...current},changes=[];
 const copies=e.indices.map(i=>({...strokes[i],points:clone(strokes[i].points),_index:i}));
 for(const joint of api.JOINTS){
  if(!Object.prototype.hasOwnProperty.call(pose,joint))continue;
  const n=Number(pose[joint]),limit=api.limits[joint];
  if(!Number.isFinite(n)||!limit)return{ok:false,reason:'range'};
  const value=Math.max(-limit,Math.min(limit,n)),delta=value-(Number(current[joint])||0);
  next[joint]=value;
  if(Math.abs(delta)<1e-7)continue;
  const r=api.rotateJoint(copies,joint,delta);
  if(!r?.ok)return{ok:false,reason:r?.reason||'pivot'};
  changes.push(joint);
 }
 if(!changes.length)return{ok:true,changed:0};
 remember();
 for(const item of copies)strokes[item._index].points=item.points;
 first.astralAssistantJoint=next;
 changed();n3Update();return{ok:true,changed:changes.length,angles:next};
}
function d16mDoor(id,angle){
 const e=resolve(id),api=window.AstralAssistantMotionD16M;
 if(!e||!api||!Number.isFinite(angle)||angle<0||angle>95)return{ok:false,reason:'data'};
 const first=strokes[e.indices[0]];
 if(first?.actorName!=='Taikurin ovi')return{ok:false,reason:'door'};
 if(activePreview)restore();
 const prev=Number(first.astralDoorAngle)||0,delta=angle-prev;
 if(Math.abs(delta)<1e-7)return{ok:true,angle,unchanged:true};
 const copies=e.indices.map(i=>({...strokes[i],points:clone(strokes[i].points),_index:i}));
 const r=api.rotateDoor(copies,delta);if(!r?.ok)return r;
 remember();for(const item of copies)strokes[item._index].points=item.points;
 first.astralDoorAngle=angle;changed();n3Update();
 return{ok:true,angle,changed:r.count};
}
function d16mApproachDoor(id,doorId){
 const a=resolve(id),d=resolve(doorId),M=window.AstralAssistantMotionD16M;
 if(!a||!d||!M||strokes[a.indices[0]].actorName!=='Taikurin apulainen'||strokes[d.indices[0]].actorName!=='Taikurin ovi')
  return{ok:false,reason:'actors'};
 if(activePreview)restore();
 const copies=a.indices.map(i=>({...strokes[i],points:clone(strokes[i].points)}));
 M.pose(copies,{id,clip:'grasp',start:0},1.3);
 const palm=copies.find(p=>p.name==='Oikea kämmen · D16L');
 const handle=strokes[d.indices.find(i=>strokes[i]?.name==='Oven kahva · D16M')];
 if(!palm||!handle)return{ok:false,reason:'geometry'};
 const avg=points=>points.reduce((s,p)=>s.map((v,i)=>v+p[i]/points.length),[0,0,0]);
 const pos=avg(palm.points),target=avg(handle.points),shift=target.map((v,i)=>v-pos[i]),distance=Math.hypot(...shift);
 if(!Number.isFinite(distance)||distance>1.9)return{ok:false,reason:'reach',distance};
 if(distance<.01)return{ok:true,shift:[0,0,0],distance};
 if(!selectActor(id))return{ok:false,reason:'selection'};
 const p=k055nPreview({dx:shift[0],dy:shift[1],dz:shift[2],degrees:0,scale:1,axis:'y'});
 if(!p?.ok)return{ok:false,reason:p?.reason||'move'};
 if(!k055nCommit()){k055nCancel();return{ok:false,reason:'commit'}}
 return{ok:true,shift,distance};
}
  // D16W: append real individual finger segments to an existing or new magician actor.
  // Preserve native N3 group, source vertices, editor undo and saved scene.
  function d16zbUpgrade(id){
    restore();
    const e=resolve(id);
    if(!e||!['Taikuri','Magician'].includes(e.name))return{ok:false,reason:'magician'};
    if(e.indices.some(i=>String(strokes[i].name||'').endsWith(' · D16ZB')))return{ok:true,added:0};
    const group=strokes[e.indices[0]]?._n3;
    if(typeof group!=='string'||!group.startsWith('n3-'))return{ok:false,reason:'group'};
    const base=e.indices.map(i=>strokes[i]);
    const extras=window.AstralMagicianModelD16ZB?.details?.(base)||[];
    if(extras.length!==36||strokes.length+extras.length>2048||e.indices.length+extras.length>100)return{ok:false,reason:'capacity',available:extras.length};
    if(!extras.every(p=>p.points?.length===36&&p.points.every(q=>q.length===3&&q.every(Number.isFinite))))return{ok:false,reason:'geometry'};
    stopStroke();remember();
    for(let i=0;i<extras.length;i++){
      const raw=extras[i],item={...raw,points:raw.points.map(q=>q.slice()),edges:raw.edges.map(q=>q.slice()),
        actorName:e.name,_n3:group,sourceId:group+'-d16zb-'+i,plane:planeId};
      strokes.push(item);b13c7Attach(item);
    }
    changed();n3Update();return{ok:true,added:extras.length};
  }
  function d16wUpgrade(id){
    restore();
    const e=resolve(id);
    if(!e||!['Taikuri','Magician'].includes(e.name))return{ok:false,reason:'magician'};
    if(e.indices.some(i=>String(strokes[i].name||'').includes(' · D16W')))return{ok:true,added:0};
    const group=strokes[e.indices[0]]._n3;
    if(typeof group!=='string'||!group.startsWith('n3-'))return{ok:false,reason:'group'};
    const base=e.indices.map(i=>strokes[i]);
    const fingers=window.AstralMagicianHandsD16W?.fingers?.(base)||[];
    if(fingers.length!==30||strokes.length+30>2048||e.indices.length+30>100)return{ok:false,reason:'capacity'};
    if(!fingers.every(p=>p.points?.length===2&&p.points.every(q=>q.length===3&&q.every(Number.isFinite))))return{ok:false,reason:'geometry'};
    stopStroke();remember();
    for(let i=0;i<fingers.length;i++){
      const raw=fingers[i],item={...raw,points:raw.points.map(p=>p.slice()),edges:[[0,1]],actorName:e.name,
        _n3:group,sourceId:group+'-d16w-'+i,plane:planeId,astralFingerAngle:0};
      strokes.push(item);b13c7Attach(item);
    }
    changed();n3Update();return{ok:true,added:30};
  }
  function d16wEdit(id,side,finger,angles){
    restore();
    const e=resolve(id);
    if(!e||!['Taikuri','Magician'].includes(e.name))return{ok:false,reason:'magician'};
    if(!['Oikea','Vasen'].includes(side)||!['peukalo','etusormi','keskisormi','nimetön','pikkusormi'].includes(finger)
      ||!angles||typeof angles!=='object')return{ok:false,reason:'selection'};
    const parts=e.indices.map(i=>strokes[i]),jointPart=j=>parts.find(p=>p.name==='Taikurin '+side+' '+finger+' nivel '+j+' · D16W');
    if(![1,2,3].every(j=>jointPart(j)?.points?.length===2))return{ok:false,reason:'finger-parts'};
    const ops=[];
    for(const [key,value] of Object.entries(angles)){
      const j=Number(key);
      if(!Number.isInteger(j)||j<1||j>3||!Number.isFinite(value)||value<0||value>75)return{ok:false,reason:'angle'};
      ops.push([j,value]);
    }
    if(!ops.length)return{ok:false,reason:'empty'};
    const changedOps=ops.filter(([j,target])=>Math.abs((jointPart(j).astralFingerAngle||0)-target)>1e-8);
    if(!changedOps.length)return{ok:true,updated:0};
    stopStroke();remember();
    for(const [j,target] of changedOps){
      const p=jointPart(j),delta=target-(p.astralFingerAngle||0),pivot=p.points[0],a=-delta*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
      for(let k=j;k<=3;k++){
        const q=jointPart(k);
        q.points=q.points.map(v=>{
          const dy=v[1]-pivot[1],dz=v[2]-pivot[2];
          return [v[0],+(pivot[1]+dy*c-dz*s).toFixed(8),+(pivot[2]+dy*s+dz*c).toFixed(8)];
        });
      }
      p.astralFingerAngle=target;
    }
    changed();n3Update();return{ok:true,updated:changedOps.length};
  }
  function d16wBend(id,side,finger,joint,angle){
    return d16wEdit(id,side,finger,{[joint]:angle});
  }
  function d16wGrip(id,side,strength){
    if(!Number.isFinite(strength)||strength<0||strength>75)return{ok:false,reason:'angle'};
    const e=resolve(id);if(!e)return{ok:false,reason:'magician'};
    let total=0;
    // A single history checkpoint for all 15 finger joints per hand.
    restore();stopStroke();remember();
    for(const finger of ['peukalo','etusormi','keskisormi','nimetön','pikkusormi']){
      const indices=e.indices,parts=indices.map(i=>strokes[i]);
      const joints=[1,2,3].map(j=>parts.find(p=>p.name==='Taikurin '+side+' '+finger+' nivel '+j+' · D16W'));
      if(joints.some(j=>!j?.points?.length))return{ok:false,reason:'finger-parts'};
      for(let i=0;i<3;i++){
        const part=joints[i],target=Math.round(strength*(i===0?.7:i===1?1:.75)),delta=target-(part.astralFingerAngle||0);
        if(Math.abs(delta)<1e-8)continue;
        const pivot=part.points[0],a=-delta*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
        for(let k=i;k<3;k++)joints[k].points=joints[k].points.map(v=>{
          const dy=v[1]-pivot[1],dz=v[2]-pivot[2];
          return [v[0],+(pivot[1]+dy*c-dz*s).toFixed(8),+(pivot[2]+dy*s+dz*c).toFixed(8)];
        });
        part.astralFingerAngle=target;total++;
      }
    }
    changed();n3Update();return{ok:true,updated:total};
  }

window.AstralAnimationBridge=Object.freeze({
    get previewActorCapacity(){return previewActorCapacity()},insertCharacterBatch,version:'R6',freezeUfoPose:()=>{activePreview=null;dynamic.clear();refresh();return true;},d16zbUpgrade,d16wUpgrade,d16wBend,d16wGrip,selection,resolve,entities,explode,animate,restore,insertCat,insertCharacter,frameCity,d16lFace,d16mJoint,d16mDoor,d16mApproachDoor,
    layerTypes:LAYER_TYPES,layersOf,project:projectEndpoint,screenWorld,invalidate,
    placement,worldDrag,nearestAnchor,selectActor,actorParts,actorGeometry,updateActorPart,actorCenter,actorFrameCenter,actorRestCenter,partCenters,partPickAt,
    presets:PRESETS,
    status:()=>({active:!!activePreview,kind:activePreview?.kind||null,ids:activePreview?.ids||[],selected:selectedObject})
  });
})();

/* D17B: narrowly scoped native scene target bridge for the actual Astral rabbit. */
let ufoRabbitOriginal=null;
function ufoRabbitEntity(){
  return (window.AstralAnimationBridge?.entities?.()||[]).find(e=>/jänö|pupu|rabbit/i.test(e.name||'')&&!String(e.id).includes('ufo-d17a'))||null;
}
function ufoRabbitInfo(){
  const e=ufoRabbitEntity();return e?{id:e.id,name:e.name,center:window.AstralAnimationBridge?.actorCenter?.(e.id)}:null;
}
function ufoRabbitMove(worldCenter){
  if(!Array.isArray(worldCenter)||worldCenter.length!==3||!worldCenter.every(Number.isFinite))return false;
  const e=ufoRabbitEntity();if(!e||e.indices.length>100)return false;
  if(!ufoRabbitOriginal||ufoRabbitOriginal.id!==e.id){
    ufoRabbitOriginal={id:e.id,center:window.AstralAnimationBridge?.actorCenter?.(e.id).slice(),
      items:e.indices.map(i=>({index:i,points:strokes[i].points.map(p=>p.slice())}))};
  }
  const delta=worldCenter.map((v,i)=>v-ufoRabbitOriginal.center[i]);
  for(const item of ufoRabbitOriginal.items){
    if(!strokes[item.index])continue;
    strokes[item.index].points=item.points.map(p=>p.map((v,i)=>v+delta[i]));
  }
  return true;
}
function ufoRabbitReset(){
  if(!ufoRabbitOriginal)return false;
  for(const item of ufoRabbitOriginal.items)if(strokes[item.index])
    strokes[item.index].points=item.points.map(p=>p.slice());
  ufoRabbitOriginal=null;window.AstralAnimationBridge?.invalidate?.();return true;
}
window.AstralUfoWorldD17B=Object.freeze({
 rabbit:ufoRabbitInfo,
 moveRabbit:ufoRabbitMove,
 resetRabbit:ufoRabbitReset,
 selectRoof:()=>{const e=window.AstralAnimationBridge?.selection?.();if(!e||/ufo|pupu|jänö|rabbit/i.test(e.name||''))return null;
  const c=window.AstralAnimationBridge?.actorCenter?.(e.id);return c?{id:e.id,name:e.name,center:c.slice()}:null;},
 invalidate:()=>window.AstralAnimationBridge?.invalidate?.(),
 status:()=>({rabbitTarget:!!ufoRabbitEntity(),rabbitMoved:!!ufoRabbitOriginal})
});


/* ASTRAL D17D native multi-passenger XYZ bridge — never creates copies. */
const ufoD17DPassengers=new Map();
const ufoD17DRoles=Object.freeze({
rabbit:/^(?:Jänö|Pupu|Rabbit)$/i,
magician:/^(?:Taikuri|Magician)$/i,
assistant:/^(?:Taikurin apulainen|Avustaja|Assistant|Magician assistant)$/i
});
function ufoD17DLookup(role){
const pattern=ufoD17DRoles[role],b=window.AstralAnimationBridge;
if(!pattern||!b?.entities)return null;
const e=b.entities().find(x=>pattern.test(String(x.name||'').trim()));
if(!e)return null;
const center=b.actorCenter?.(e.id);
if(!center?.every(Number.isFinite))return null;
return {id:e.id,name:e.name,center:center.slice(),parts:e.indices.length};
}
function ufoD17DCapture(roles=['rabbit','magician','assistant']){
const b=window.AstralAnimationBridge,found=[];
for(const role of roles){
const x=ufoD17DLookup(role);
if(!x){found.push({role,found:false});continue}
let state=ufoD17DPassengers.get(role);
if(state?.id!==x.id){
if(!Array.isArray(b?.resolve?.(x.id)?.indices))continue;
const indices=b.resolve(x.id).indices;
if(indices.length>150){found.push({role,found:false,reason:'group_limit'});continue}
state={id:x.id,name:x.name,origin:x.center.slice(),center:x.center.slice(),
items:indices.map(index=>({index,ref:strokes[index],points:strokes[index].points.map(p=>p.slice())})),
status:'scene'};
ufoD17DPassengers.set(role,state);
}
found.push({role,found:true,id:state.id,name:state.name,center:state.origin.slice(),parts:state.items.length,status:state.status});
}
return found;
}
function ufoD17DMove(role,center,status='onboard',angle=0){
const state=ufoD17DPassengers.get(role),b=window.AstralAnimationBridge;
if(!state||!Array.isArray(center)||center.length!==3||!center.every(Number.isFinite))return false;
if(state.items.some(x=>strokes[x.index]!==x.ref||x.ref.points.length!==x.points.length))return false;
const dx=center[0]-state.origin[0],dy=center[1]-state.origin[1],dz=center[2]-state.origin[2];
for(const x of state.items){
const current=x.ref.points,reference=x.points;
for(let i=0;i<reference.length;i++){
const dst=current[i],src=reference[i];
const x=src[0]-state.origin[0],z=src[2]-state.origin[2],c=Math.cos(angle),s=Math.sin(angle);
dst[0]=center[0]+x*c-z*s;dst[1]=src[1]+dy;dst[2]=center[2]+x*s+z*c;
}
}
state.center=[center[0],center[1],center[2]];state.status=status;
return true;
}
function ufoD17DRestore(){
for(const state of ufoD17DPassengers.values()){
const valid=window.AstralAnimationBridge?.resolve?.(state.id)?.indices||[];
for(const x of state.items)if(valid.includes(x.index)&&strokes[x.index])
strokes[x.index].points=x.points.map(p=>p.slice());
}
ufoD17DPassengers.clear();
window.AstralAnimationBridge?.invalidate?.();
return true;
}
function ufoD17DDrop(place,roles=['rabbit','magician','assistant']){
if(!Array.isArray(place)||place.length!==3||!place.every(Number.isFinite))return false;
const slots={rabbit:[0,.14,.40],magician:[-.50,.72,0],assistant:[.50,.72,0]};
let n=0;
for(const role of roles){
const state=ufoD17DPassengers.get(role);
if(!state||!['onboard','boarding','dropping'].includes(state.status))continue;
const s=slots[role];
if(ufoD17DMove(role,place.map((v,i)=>v+s[i]),'dropped'))n++;
}
if(n){changed();return true}
return false;
}
function ufoD17DFCrafts(){
const found=new Map();
for(const part of strokes){
if(part?.libraryModel!=='astral-ufo-d17a'||typeof part.sourceId!=='string')continue;
const match=part.sourceId.match(/^(ufo-d17a-.+)-(\d+)$/);
if(!match)continue;
if(!found.has(match[1]))found.set(match[1],[]);
found.get(match[1]).push(part);
}
return [...found].map(([id,parts])=>({id,parts:parts.sort((a,b)=>Number(a.sourceId.match(/-(\d+)$/)?.[1])-Number(b.sourceId.match(/-(\d+)$/)?.[1]))}))
.filter(c=>c.parts.length>=100);
}
/* D17G — landing geometry comes from existing edited native XYZ roof parts. */
function ufoD17GHouseRoof(){
const b=window.AstralAnimationBridge;
if(!b?.entities||!b?.resolve)return null;
const candidates=b.entities().filter(e=>/^(Taikurin talo\s*·\s*katto|Wizard house\s*·\s*roof)$/i.test(String(e.name||'').trim()));
if(!candidates.length)return null;
const selected=b.selection?.()?.id;
const candidate=candidates.find(e=>e.id===selected)||candidates[0];
const ent=b.resolve(candidate.id),parts=ent?.indices.map(i=>strokes[i]).filter(Boolean)||[];
const ridge=parts.find(s=>/(?:Harjapuu|Roof ridge)/i.test(s.name||'')&&s.points.length>=2);
const slopes=parts.filter(s=>/(?:Kattolape|Roof pitch)/i.test(s.name||'')&&s.points.length>=4);
if(!ridge||slopes.length<2)return null;
const a=ridge.points[0],end=ridge.points[ridge.points.length-1];
const rd=[end[0]-a[0],end[2]-a[2]],length=Math.hypot(...rd);
if(length<.4||Math.abs(a[1]-end[1])>.04)return null;
const axis=[rd[0]/length,rd[1]/length],cross=[-axis[1],axis[0]];
const origin=[(a[0]+end[0])/2,(a[1]+end[1])/2,(a[2]+end[2])/2];
const points=slopes.flatMap(s=>s.points);
const locals=points.map(p=>{const x=p[0]-origin[0],z=p[2]-origin[2];return [x*axis[0]+z*axis[1],-x*axis[1]+z*axis[0]]});
const halfLength=Math.max(...locals.map(q=>Math.abs(q[0])));
const halfWidth=Math.max(...locals.map(q=>Math.abs(q[1])));
const ridgeY=origin[1],eaveY=Math.min(...points.map(p=>p[1]));
if(halfLength<1.25||halfWidth<1.2||eaveY>=ridgeY||ridgeY-eaveY>halfWidth*1.25)return null;
return {id:candidate.id,name:candidate.name,center:origin,axis,cross,
halfLength,halfWidth,ridgeY,eaveY,slope:(ridgeY-eaveY)/halfWidth};
}
function ufoD17GRoofHeight(roof,x,z){
if(!roof||![x,z].every(Number.isFinite))return null;
const dx=x-roof.center[0],dz=z-roof.center[2],u=dx*roof.axis[0]+dz*roof.axis[1],v=dx*roof.cross[0]+dz*roof.cross[1];
if(Math.abs(u)>roof.halfLength+.0001||Math.abs(v)>roof.halfWidth+.0001)return null;
return roof.ridgeY-roof.slope*Math.abs(v);
}
function ufoD17GCalculateDock(){
const roof=ufoD17GHouseRoof();
if(!roof)return {ok:false,reason:'roof-not-found'};
if(roof.halfLength<1.2||roof.halfWidth<1.2)return {ok:false,reason:'roof-too-small'};
const pads=Array.from({length:4},(_,j)=>{
const a=j*Math.PI/2+Math.PI/4;
const x=roof.center[0]+.72*Math.cos(a),z=roof.center[2]+.72*Math.sin(a);
return {x,z,height:ufoD17GRoofHeight(roof,x,z)};
});
if(pads.some(p=>p.height===null))return {ok:false,reason:'roof-pad-outside'};
const y=Math.max(roof.ridgeY+.305,...pads.map(p=>p.height+.48+.025));
const legs=pads.map(p=>y-.48-p.height);
if(legs.some(l=>l<0||l>.32))return {ok:false,reason:'leg-travel-exceeded'};
return {ok:true,roof,center:[roof.center[0],y,roof.center[2]],legs,pads,
hullClearance:y-.235-roof.ridgeY};
}
function ufoD17GActorBounds(role){
const state=ufoD17DPassengers.get(role);
if(!state)return null;
const pts=state.items.flatMap(x=>x.points);
const minY=Math.min(...pts.map(p=>p[1]));
const maxY=Math.max(...pts.map(p=>p[1]));
const minX=Math.min(...pts.map(p=>p[0])),maxX=Math.max(...pts.map(p=>p[0]));
const minZ=Math.min(...pts.map(p=>p[2])),maxZ=Math.max(...pts.map(p=>p[2]));
const radius=Math.max(...pts.map(p=>Math.hypot(p[0]-state.origin[0],p[2]-state.origin[2])));
return {role,center:state.origin.slice(),radius,minY,maxY,
halfX:(maxX-minX)/2,halfZ:(maxZ-minZ)/2,centerToFoot:state.origin[1]-minY};
}
function ufoD17GPlacePassengers(dock){
if(!dock?.ok)return {ok:false,reason:'no-roof'};
const roof=dock.roof;
const roles=['magician','assistant','rabbit'].filter(role=>ufoD17DPassengers.has(role));
const candidateOffsets=[
[-1.60,0],[1.60,0],[0,1.30],[0,-1.30],
[-1.72,.15],[1.72,-.15],[-1.45,.45],[1.45,-.45],
[-1.75,-.35],[1.75,.35],[0,1.46],[0,-1.46],
[-1.25,1.08],[1.25,-1.08]
];
const placed=[];
for(const role of roles){
const b=ufoD17GActorBounds(role);if(!b)return {ok:false,reason:'unknown-passenger'};
let found=null;
for(const [u,v] of candidateOffsets){
const worldX=roof.center[0]+u*roof.axis[0]+v*roof.cross[0];
const worldZ=roof.center[2]+u*roof.axis[1]+v*roof.cross[1];
const extent=Math.max(.10,b.radius);
const within= Math.abs(u)+extent+.04<=roof.halfLength && Math.abs(v)+extent+.04<=roof.halfWidth;
if(!within)continue;
if(Math.hypot(u,v)<1.14+extent+.09)continue;
if(placed.some(p=>Math.hypot(p.center[0]-worldX,p.center[2]-worldZ)<p.radius+extent+.15))continue;
const height=ufoD17GRoofHeight(roof,worldX,worldZ);
if(height===null)continue;
const support=Math.min(roof.ridgeY,height+roof.slope*extent);
found={role,center:[worldX,support+b.centerToFoot+.06,worldZ],radius:extent,supportHeight:support};
break;
}
if(!found)return {ok:false,reason:'roof-exit-space-unavailable',role,placed};
placed.push(found);
}
return {ok:true,places:placed,roofId:roof.id};
}
function ufoD17GDropAtTargets(places){
if(!Array.isArray(places)||!places.length||places.some(p=>!p?.role||!Array.isArray(p.center)))return false;
const eligible=places.filter(p=>['onboard','boarding','dropping'].includes(ufoD17DPassengers.get(p.role)?.status));
if(!eligible.length)return false;
if(eligible.some(p=>!ufoD17DPassengers.has(p.role)))return false;
for(const p of eligible)if(!ufoD17DMove(p.role,p.center,'dropped'))return false;
changed();return true;
}
/* D17G — if the roof has no room beside the disk, disembark at house entrance grade. */
/* D17I — check the real bounding volumes of independent scene groups at exits. */
function ufoD17IObstacles(){
const b=window.AstralAnimationBridge;
if(!b?.entities)return [];
const excluded=new Set([...ufoD17DPassengers.values()].map(v=>v.id));
const obstacles=[];
for(const e of b.entities()){
if(excluded.has(e.id)||/ufo|lentolautanen|spacecraft/i.test(e.name||''))continue;
let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
for(const i of e.indices||[]){
const item=strokes[i];if(!item||item.libraryModel==='astral-ufo-d17a')continue;
for(const xyz of item.points||[]){
if(!xyz?.every(Number.isFinite))continue;
minX=Math.min(minX,xyz[0]);maxX=Math.max(maxX,xyz[0]);
minY=Math.min(minY,xyz[1]);maxY=Math.max(maxY,xyz[1]);
minZ=Math.min(minZ,xyz[2]);maxZ=Math.max(maxZ,xyz[2]);
}
}
if(Number.isFinite(minX))obstacles.push({
id:e.id,name:e.name,
minX,maxX,minY,maxY,minZ,maxZ
});
}
return obstacles;
}
function ufoD17GYardExit(dock,ship){
const roof=dock?.roof||ufoD17GHouseRoof();
const anchor=roof?.center||[Number(ship?.[0]||0),0,Number(ship?.[2]||0)];
const along=roof?.axis||[1,0],cross=roof?.cross||[0,1];
const depth=roof?.halfWidth||0,obstacles=ufoD17IObstacles();
const list=[];
const offsets={magician:[-1.38,0],assistant:[1.35,0],rabbit:[0,1.04]};
const trials=[[0,0],[-.65,.50],[.65,.50],[-1.25,.75],[1.25,.75],[0,1.30],
[-1.9,1.1],[1.9,1.1],[-2.7,1.65],[2.7,1.65],[0,2.5],[-3.4,2.4],[3.4,2.4]];
for(const role of ['magician','assistant','rabbit']){
const state=ufoD17DPassengers.get(role);if(!state)continue;
const bounds=ufoD17GActorBounds(role);if(!bounds)return {ok:false,reason:'untracked-passenger',role};
let place=null;
for(const [shiftU,shiftV] of trials){
const u=offsets[role][0]+shiftU,v=depth+.58+bounds.halfZ+offsets[role][1]+shiftV;
const x=anchor[0]+u*along[0]+v*cross[0],z=anchor[2]+u*along[1]+v*cross[1];
const minY=.06,maxY=.06+bounds.maxY-bounds.minY;
const collision=obstacles.some(o=>
x+bounds.halfX+.12>o.minX && x-bounds.halfX-.12<o.maxX &&
z+bounds.halfZ+.12>o.minZ && z-bounds.halfZ-.12<o.maxZ &&
maxY+.06>o.minY && minY-.06<o.maxY);
if(collision)continue;
if(list.some(q=>Math.hypot(x-q.center[0],z-q.center[2])<q.radius+bounds.radius+.16))continue;
place={role,center:[x,bounds.centerToFoot+.06,z],radius:bounds.radius,halfX:bounds.halfX,halfZ:bounds.halfZ};
break;
}
if(!place)return {ok:false,reason:'blocked-yard',role,placed:list.length,obstacles:obstacles.length};
list.push(place);
}
if(!list.length)return {ok:false,reason:'no-passengers'};
return {ok:true,places:list,mode:'yard',groundY:0,roofId:roof?.id||null,checkedObstacles:obstacles.length};
}
/* D17L native scale — geometry stays editable with all original joints and fingers. */
function ufoD17LMeasure(role){
const info=ufoD17DLookup(role),bridge=window.AstralAnimationBridge;
if(!info)return null;
const e=bridge?.resolve?.(info.id);
const objects=e?.indices?.map(i=>strokes[i]).filter(Boolean)||[];
if(!objects.length)return null;
const xyz=objects.flatMap(s=>s.points);
const lo=[0,1,2].map(j=>Math.min(...xyz.map(v=>v[j])));
const hi=[0,1,2].map(j=>Math.max(...xyz.map(v=>v[j])));
return{role,id:info.id,name:info.name,parts:objects.length,
center:info.center,lo,hi,span:hi.map((v,i)=>v-lo[i]),
scaled:objects.every(s=>Number.isFinite(s._astralScaleD17L))};
}
function ufoD17LScaleRoles(){
const roles=['magician','assistant'],target=.535;
const changedRoles=[],skipped=[];
const b=window.AstralAnimationBridge;
for(const role of roles){
const a=ufoD17LMeasure(role);
if(!a){skipped.push({role,reason:'missing'});continue;}
const e=b.resolve(a.id),parts=e.indices.map(i=>strokes[i]);
const tags=parts.filter(p=>Number.isFinite(p._astralScaleD17L));
if(tags.length===parts.length){skipped.push({role,reason:'already-scaled',factor:tags[0]._astralScaleD17L});continue;}
if(tags.length!==0){skipped.push({role,reason:'partial-scale-marker'});continue;}
if(ufoD17DPassengers.size){skipped.push({role,reason:'transport-running'});continue;}
const oldHeight=a.span[1],factor=Math.min(1,target/(oldHeight||1));
if(oldHeight<=target+.035){skipped.push({role,reason:'already-fits',factor:1});continue;}
const pivot=[a.center[0],a.lo[1],a.center[2]];
for(const part of parts){
for(const point of part.points)for(let i=0;i<3;i++)point[i]=Math.round((pivot[i]+(point[i]-pivot[i])*factor)*1e7)/1e7;
part._astralScaleD17L=factor;
}
changedRoles.push({role,id:a.id,factor,oldHeight,newHeight:oldHeight*factor,parts:parts.length});
}
if(changedRoles.length)changed();
return{ok:skipped.every(x=>!['partial-scale-marker','transport-running'].includes(x.reason)),changed:changedRoles,skipped,
dimensions:['magician','assistant','rabbit'].map(ufoD17LMeasure)};
}
/* D17L: native house material panels, with the original door opening left clear. */
let ufoD17LMaterialsOn=true;
function ufoD17LHousePanels(){
const b=window.AstralAnimationBridge,skins=window.AstralSkin;
if(!b?.insertCharacter||!skins?.fit)return{ok:false,reason:'native-geometry-unavailable'};
const house=ufoD17GHouseRoof();
if(!house)return{ok:false,reason:'house-roof-missing'};
const prefix=document.documentElement.lang==='en'?'Wizard house · materials':'Taikurin talo · pintamateriaalit';
const objects=[];
const pal={plaster:['#d7c4a6','#cbb99c','#e0d0b5','#c3b298'],tile:['#9a6052','#ae7059','#824d48','#ba7a61'],trim:'#ddbf8b',glass:'#9bc5ce',base:'#a79b89'};
function poly(name,points,color){
const p={name,plane:1,shape:'line',color,width:.0025,points,
edges:points.map((_,i)=>[i,(i+1)%points.length]),_astralHouseSurfaceD17L:true};
objects.push(p);
}
function quad(name,a,b,c,d,color){poly(name,[a,b,c,d],color)}
const x=2.29,z=1.54,lo=-1.26,hi=1.10,front=z+.007,back=-z-.007,sideX=x+.007;
const xs=[-x,-1.12,-.68,-.32,.32,.68,1.12,x];
const ys=[lo,-.31,-.13,.05,.50,.55,.91,hi];
for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){
const window=(i===1||i===5)&&(j===1||j===5),door=i===3&&(j===2||j===3);
if(window||door)continue;
quad('Etuseinän rappaus '+i+'.'+j,[xs[i],ys[j],front],[xs[i+1],ys[j],front],
[xs[i+1],ys[j+1],front],[xs[i],ys[j+1],front],pal.plaster[(i+j)%4]);
}
const xRows=[-x,-1.15,0,1.15,x],yRows=[lo,-.55,.30,hi],zRows=[-z,-.76,0,.76,z];
for(let i=0;i<4;i++)for(let j=0;j<3;j++){
quad('Takaseinän rappaus '+i+'.'+j,[xRows[i],yRows[j],back],[xRows[i+1],yRows[j],back],
[xRows[i+1],yRows[j+1],back],[xRows[i],yRows[j+1],back],pal.plaster[(i+j+1)%4]);
}
for(const side of [-1,1])for(let i=0;i<4;i++)for(let j=0;j<3;j++){
const a=side*sideX;
quad('Sivuseinän rappaus '+side+'.'+i+'.'+j,[a,yRows[j],zRows[i]],[a,yRows[j],zRows[i+1]],
[a,yRows[j+1],zRows[i+1]],[a,yRows[j+1],zRows[i]],pal.plaster[(i+j+(side>0?1:2))%4]);
}
const tx=[-2.35,-1.5667,-.7833,0,.7833,1.5667,2.35];
for(const side of [-1,1])for(let i=0;i<6;i++)for(let j=0;j<3;j++){
const v0=j/3,v1=(j+1)/3;
const z0=side*1.60*v0,z1=side*1.60*v1;
const y0=1.62-.49*v0,y1=1.62-.49*v1;
quad('Kattotiili '+side+'.'+i+'.'+j,[tx[i],y0,z0],[tx[i+1],y0,z0],
[tx[i+1],y1,z1],[tx[i],y1,z1],pal.tile[(i+j+(side>0?0:1))%4]);
}
for(const side of [-1,1]){
const xx=side*2.36;
poly('Harjakaton pääty '+side,[[xx,1.12,-1.60],[xx,1.61,0],[xx,1.12,1.60]],pal.plaster[side>0?1:0]);
}
for(const wx of [-.9,.9])for(const wy of [-.13,.73]){
quad('Ikkunalasi '+wx+'.'+wy,[wx-.19,wy-.17,front+.010],[wx+.19,wy-.17,front+.010],
[wx+.19,wy+.17,front+.010],[wx-.19,wy+.17,front+.010],pal.glass);
}
for(const wx of [-.9,.9])for(const wy of [-.13,.73]){
const xx0=wx-.21,xx1=wx+.21,yy0=wy-.19,yy1=wy+.19,zz=front+.018,th=.022;
quad('Ikkunapieli vasen '+wx+'.'+wy,[xx0,yy0,zz],[xx0+th,yy0,zz],[xx0+th,yy1,zz],[xx0,yy1,zz],pal.trim);
quad('Ikkunapieli oikea '+wx+'.'+wy,[xx1-th,yy0,zz],[xx1,yy0,zz],[xx1,yy1,zz],[xx1-th,yy1,zz],pal.trim);
quad('Ikkunapieli ylä '+wx+'.'+wy,[xx0,yy1-th,zz],[xx1,yy1-th,zz],[xx1,yy1,zz],[xx0,yy1,zz],pal.trim);
quad('Ikkunapieli ala '+wx+'.'+wy,[xx0,yy0,zz],[xx1,yy0,zz],[xx1,yy0+th,zz],[xx0,yy0+th,zz],pal.trim);
}
const face=front+.019;
quad('Oven vasen pielilauta',[-.355,-.15,face],[-.31,-.15,face],[-.31,.55,face],[-.355,.55,face],pal.trim);
quad('Oven oikea pielilauta',[.31,-.15,face],[.355,-.15,face],[.355,.55,face],[.31,.55,face],pal.trim);
quad('Oven ylälista',[-.355,.50,face],[.355,.50,face],[.355,.56,face],[-.355,.56,face],pal.trim);
quad('Oven kynnyspuu',[-.31,-.145,front+.020],[.31,-.145,front+.020],
[.31,-.145,front+.084],[-.31,-.145,front+.084],pal.base);
for(let i=0;i<4;i++){
const x0=-x+i*x/2,x1=-x+(i+1)*x/2;
quad('Etupuolen kivijalka '+i,[x0,lo,front+.009],[x1,lo,front+.009],
[x1,lo+.115,front+.009],[x0,lo+.115,front+.009],pal.base);
}
const chunkSize=75,batches=[],ids=[];
let createdAny=false;
for(let start=0;start<objects.length;start+=chunkSize){
const index=batches.length,partList=objects.slice(start,start+chunkSize),name=prefix+' '+(index+1);
const existing=b.entities().find(e=>e.name===name);
if(existing){batches.push({index,parts:existing.indices.length,existing:true});ids.push(existing.id);continue;}
const result=b.insertCharacter(partList,name);
if(!result?.id)return{ok:false,reason:'house-material-capacity',created:ids.length};
const native=b.resolve(result.id)?.indices||[];
if(native.length!==partList.length)return{ok:false,reason:'material-part-mismatch'};
for(const i of native){
const part=strokes[i];
part._astralHouseSurfaceD17L=true;
part.skin=skins.fit(part,'solid');
if(!part.skin)return{ok:false,reason:'house-skin-geometry'};
}
ids.push(result.id);batches.push({index,parts:native.length,existing:false});
createdAny=true;
}
if(createdAny)changed();
return{ok:true,ids,existing:!createdAny,parts:objects.length,batches,
roofs:objects.filter(x=>x.name.startsWith('Kattotiili')).length,
windows:objects.filter(x=>x.name.startsWith('Ikkunalasi')).length};
}
function ufoD17LToggleHouseMaterials(){
const b=window.AstralAnimationBridge;
const groups=b?.entities?.().filter(e=>/^(Taikurin talo · pintamateriaalit|Wizard house · materials) [12]$/.test(e.name||''))||[];
if(!groups.length)return{ok:false,reason:'house-materials-not-found'};
const indices=groups.flatMap(g=>b.resolve(g.id)?.indices||[]);
const visible=indices.some(i=>strokes[i]?.skin?.kind==='solid');
ufoD17LMaterialsOn=!visible;
for(const i of indices){
const p=strokes[i];if(!p)continue;
if(ufoD17LMaterialsOn)p.skin=p._d17lMaterial||window.AstralSkin?.fit?.(p,'solid')||null;
else {p._d17lMaterial=p.skin;p.skin=null;}
}
changed();
return{ok:true,visible:ufoD17LMaterialsOn,parts:indices.length};
}
/* D17L cabin clearance validation using actual native XYZ points, not bounding guesses. */
function ufoD17LCabinFit(){
const seats={magician:[-.19,.37,.01],assistant:[.19,.37,.01],rabbit:[0,.30,.28]};
const outline=[[0,.82],[.08,.82],[.20,.78],[.32,.70],[.42,.55],[.49,.33]];
const errors=[],boxes=[];
function roofY(r){
if(r>outline.at(-1)[0])return null;
for(let i=1;i<outline.length;i++)if(r<=outline[i][0]){
const a=outline[i-1],b=outline[i],f=(r-a[0])/(b[0]-a[0]);
return a[1]+f*(b[1]-a[1]);
}
return null;
}
for(const [role,seat] of Object.entries(seats)){
const info=ufoD17LMeasure(role),b=window.AstralAnimationBridge;
if(!info){errors.push({role,reason:'not-found'});continue;}
const ent=b?.resolve?.(info.id);
if(!ent){errors.push({role,reason:'invalid-actor'});continue;}
const worldPoints=ent.indices.flatMap(i=>strokes[i]?.points||[]);
const points=worldPoints.map(q=>q.map((v,j)=>v-info.center[j]+seat[j]));
const lo=[0,1,2].map(j=>Math.min(...points.map(q=>q[j])));
const hi=[0,1,2].map(j=>Math.max(...points.map(q=>q[j])));
const maxRad=Math.max(...points.map(q=>Math.hypot(q[0],q[2])));
let shell=0,vertical=0;
for(const q of points){
const radius=Math.hypot(q[0],q[2]),limit=roofY(radius);
if(radius>.49+.015||limit!==null&&q[1]>limit+.03)shell++;
if(q[1]<-.235-.015)vertical++;
}
if(shell||vertical)errors.push({role,reason:'crosses-cabin-shell',shell,vertical,maxRad});
boxes.push({role,lo,hi,maxRad,points:points.length});
}
for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
const a=boxes[i],b=boxes[j],dx=Math.min(a.hi[0],b.hi[0])-Math.max(a.lo[0],b.lo[0]),
dy=Math.min(a.hi[1],b.hi[1])-Math.max(a.lo[1],b.lo[1]),
dz=Math.min(a.hi[2],b.hi[2])-Math.max(a.lo[2],b.lo[2]);
if(dx>.018&&dy>.018&&dz>.018)errors.push({reason:'overlapping-seats',roles:[a.role,b.role],overlap:[dx,dy,dz]});
}
return{ok:errors.length===0,reason:errors[0]?.reason||null,errors,seats:boxes,diameter:2.26,roofCenterHeight:.82};
}
function ufoD17LHouseMaterialStatus(){
const b=window.AstralAnimationBridge;
const groups=b?.entities?.().filter(e=>/^(Taikurin talo · pintamateriaalit|Wizard house · materials) [12]$/.test(e.name||''))||[];
const parts=groups.flatMap(g=>b.resolve(g.id)?.indices||[]).map(i=>strokes[i]).filter(Boolean);
const solid=parts.filter(p=>p.skin?.kind==='solid');
const triangles=solid.reduce((n,p)=>n+(window.AstralSkin?.polygons?.(p)?.length||0),0);
return{groups:groups.length,parts:parts.length,solid:solid.length,triangles,roofTiles:parts.filter(x=>x.name.startsWith('Kattotiili')).length,
windowFrames:parts.filter(x=>x.name.startsWith('Ikkunapieli')).length,
doorFrames:parts.filter(x=>x.name.startsWith('Oven ')).length,
status:solid.length?'visible':'hidden'};
}
window.AstralUfoTransportD17D=Object.freeze({
roles:()=>['rabbit','magician','assistant'],measure:ufoD17LMeasure,scaleActors:ufoD17LScaleRoles,cabinFit:ufoD17LCabinFit,decorateHouse:ufoD17LHousePanels,houseMaterialStatus:ufoD17LHouseMaterialStatus,toggleHouseMaterials:ufoD17LToggleHouseMaterials,crafts:ufoD17DFCrafts,roof:ufoD17GHouseRoof,dock:ufoD17GCalculateDock,exitPlan:ufoD17GPlacePassengers,yardExit:ufoD17GYardExit,obstacles:ufoD17IObstacles,dropTargets:ufoD17GDropAtTargets,bounds:ufoD17GActorBounds,
find:ufoD17DLookup,capture:ufoD17DCapture,move:ufoD17DMove,
restore:ufoD17DRestore,drop:ufoD17DDrop,
commit:()=>{changed();return true;},
status:()=>[...ufoD17DPassengers].map(([role,s])=>{const actual=window.AstralAnimationBridge?.actorCenter?.(s.id);return {role,id:s.id,name:s.name,status:s.status,center:s.center.slice(),actual,centerError:actual?Math.hypot(...actual.map((v,i)=>v-s.center[i])):null}})
});

window.astralInsertDragon = function() {
  const parts = window.AstralDragonParts(en);
  if(strokes.length + parts.length > 2048) {
    alert(en?'The board has too many objects for a dragon.':'Taululla ei ole tilaa lohikäärmeen kaikille osille.');
    return false;
  }
  if(!active) btn.click();
  if(!active) return false;
  // Place additional instances beside existing geometry.
  let dx = 0;
  if(strokes.length){
    let xmax=-Infinity;
    for(const stroke of strokes) for(const point of stroke.points) xmax=Math.max(xmax,point[0]);
    dx=xmax+1.13;
  }
  stopStroke();remember();
  for(const part of parts){
    part.plane=planeId;
    for(const point of part.points) point[0]+=dx;
    strokes.push(part);b13c7Attach(part);
  }
  selectedObject=strokes.length-parts.length;
  changed();n3Update();
  // Refresh the clean workdesk after inserting into a previously blank scene.
  const deskEdit=document.getElementById('k04w-edit');
  if(deskEdit?.getClientRects().length && !window.AstralK04W?.state().edit)deskEdit.click();
  const rect=canvas.getBoundingClientRect();
  if(rect.width && rect.height){
    let extent=0;
    for(const stroke of strokes) for(const p of stroke.points){
      const q=projectEndpoint(p);
      extent=Math.max(extent,Math.abs(2*(q.x-rect.left)/rect.width-1),Math.abs(2*(q.y-rect.top)/rect.height-1));
    }
    if(extent>0) zoom=Math.min(zoom,.84*zoom/extent);
  }
  schedule();return true;
};
function showHolePair() {
 if (!active) btn.click();
 if (!active) return false;
 const existing = strokes.find(s => s.libraryModel === pairTag);
 if (!existing && strokes.length + pairTemplate.length > 2048) {
  alert(en?'The board needs room for 12 objects.':'Taululla tarvitaan tilaa 12 kohteelle.');
  return false;
 }
 if (!existing) {
  const prefix = 'n3-' + crypto.randomUUID();
  const items = pairTemplate.map(({group,...item}) => ({
   ...structuredClone(item),plane:planeId,_n3:prefix+'-'+group,libraryModel:pairTag
  }));
  stopStroke();remember();strokes.push(...items);changed();
 }
 const first = existing || strokes[strokes.length-pairTemplate.length];
 selectedObject=strokes.indexOf(first);objects.value=String(selectedObject);n3Id=first._n3;
 n3Update();toolsPanel.hidden=true;b5DockContent.hidden=true;b5UpdateDock();
 document.querySelectorAll('#astral-ref-library-2d,#astral-ref-library-3d').forEach(el=>el.open=false);
 fitHolePair();return true;
}
function installPairButtons() {
 for(const id of ['astral-ref-library-2d','astral-ref-library-3d']){
  const library=document.getElementById(id);
  if(!library || library.querySelector('[data-hole-pair]'))continue;
  const add=document.createElement('button');add.type='button';add.dataset.holePair='1';
  add.textContent=en?'Open black hole pair in 3D':'Avaa mustien aukkojen pari 3D:ssä';
  add.style.cssText='min-height:44px;margin:6px 0;max-width:100%;white-space:normal';
  add.onclick=showHolePair;library.querySelector('summary').after(add);
 }
 return !!document.querySelector('#astral-ref-library-2d [data-hole-pair]') &&
        !!document.querySelector('#astral-ref-library-3d [data-hole-pair]');
}
if(!installPairButtons()){
 const watchLibrary=new MutationObserver(()=>{if(installPairButtons())watchLibrary.disconnect()});
 watchLibrary.observe(document.body,{childList:true,subtree:true});
}
if(strokes.length && strokes.every(s=>s.libraryModel===pairTag)){
 window.addEventListener('load',()=>requestAnimationFrame(fitHolePair),{once:true});
}
if(new URL(location.href).searchParams.get('malli')==='mustat-aukot'){
 window.addEventListener('load',()=>{if(showHolePair()){
   const url=new URL(location.href);url.searchParams.delete('malli');history.replaceState(history.state,'',url);
 }},{once:true});
}

 const editRow=row();editRow.append(button('Väritä valittu','Color selected',()=>{const obj=strokes[selectedObject];if(!obj)return;remember();obj.color=ink;obj.width=penWidth;changed();}),button('Poista valittu','Delete selected',()=>{if(!strokes[selectedObject])return;remember();strokes.splice(selectedObject,1);selectedObject=-1;changed();}));
 const planeRow=row(),planeSelect=document.createElement('select');planeSelect.id='cz-plane';labeled('Piirtotaso','Drawing plane',planeSelect,planeRow);planeSelect.addEventListener('change',()=>{planeId=Number(planeSelect.value);const p=activePlane();yaw=p.yaw;pitch=p.pitch;changed();});
 addPlane.id='cz-new-plane';planeRow.append(addPlane);
 const lock=button('Lukitse taso','Lock plane',()=>{planeLocked=!planeLocked;lock.setAttribute('aria-pressed',String(planeLocked));},'cz-plane-lock');planeRow.append(lock);
 const viewRow=row();reset.id='cz-center';viewRow.append(reset,calibrate);cut.id='cz-cut-range';cutLabel.firstChild.textContent=en?'Hide oldest objects ':'Piilota vanhimpia kohteita ';row().append(cutLabel);
 const fileRow=row();fileRow.append(saveFile,clearDraft,historyToggle);toolsPanel.append(note);toolsPanel.append(panel);
 historyToggle.addEventListener('click',()=>panel.hidden=!historyShown);panel.hidden=true;
 const publish2D=button('2D-julkaisuasetukset','2D publishing settings',()=>{two.click();$('sheet').hidden=false;more.setAttribute('aria-expanded','true');},'cz-publish-2d');row().append(publish2D);
 const hint=document.createElement('p');hint.textContent=en?'3D export saves a private JSON file. 2D publishing shares only the 2D drawing.':'3D-vienti tallentaa yksityisen JSON-tiedoston. 2D-julkaisu jakaa vain 2D-piirroksen.';toolsPanel.append(hint);
 stage.append(state);toolbar.hidden=true;extras.hidden=true;
 const marker=document.createElement('div');marker.id='cz-snap-marker';marker.hidden=true;wrap.append(marker);
 canvas.addEventListener('pointermove',e=>{const hit=nearestEndpoint(e);marker.hidden=!hit;if(hit){const p=projectEndpoint(hit.point),r=wrap.getBoundingClientRect();marker.style.left=(p.x-r.left)+'px';marker.style.top=(p.y-r.top)+'px';}});
 canvas.addEventListener('pointerleave',()=>{marker.hidden=true;});
 function syncUI(){const is3=btn.getAttribute('aria-pressed')==='true';stage.dataset.view=is3?'3d':'2d';twoDock.hidden=is3;threeDock.hidden=!is3;toolsButton.hidden=!is3;more.hidden=is3;if(!is3)toolsPanel.hidden=true;toolsButton.setAttribute('aria-expanded',String(!toolsPanel.hidden));btn.textContent='3D';two.textContent='2D';finger.setAttribute('aria-pressed',String(!gyroEnabled&&drawMode==='draw'));turn.setAttribute('aria-pressed',String(drawMode==='turn'));turn.textContent=en?'Rotate':'Käännä';if(is3){const old=planeSelect.value;planeSelect.replaceChildren();planes.forEach(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=(en?'Plane ':'Taso ')+p.id;planeSelect.append(o);});planeSelect.value=String(planeId);} }
 
/* ASTRAL_B5_BOTTOM_DRAWER: one collapsible dock, controls follow active canvas. */
const b5Style=document.createElement('style');b5Style.id='astral-b5-bottom-css';
b5Style.textContent=[
 '#cz-dock{position:absolute!important;left:2%!important;right:2%!important;bottom:0.65%!important;z-index:22!important;max-width:96%!important;background:#0b1b31f2;color:#fce8bd;border:1px solid #bdab80;border-radius:12px;box-shadow:0 2px 12px #000a;overflow:hidden;font-size:12px}',
 '#b5-dock-toggle{display:block;width:100%;min-height:34px;background:#263c55;color:#ffe8aa;border:0;font-weight:700;font-size:13px;padding:5px 12px;letter-spacing:.1px}',
 '#b5-dock-content{padding:7px;max-height:min(32dvh,230px);overflow-y:auto;overscroll-behavior:contain}',
 '#b5-dock-content[hidden]{display:none!important}',
 '#cz-2d-dock[hidden],#cz-3d-dock[hidden]{display:none!important}',
 '#cz-2d-dock,#cz-3d-dock{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center}',
 '#cz-dock button:not(#b5-dock-toggle){position:static!important;width:auto!important;min-width:42px!important;min-height:38px!important;display:inline-flex;align-items:center;justify-content:center;text-align:center;white-space:normal;background:#283c57;color:#fff0cf;border:1px solid #b6a477;border-radius:8px;font-size:11px;padding:5px 9px;touch-action:manipulation}',
 '#cz-dock button[aria-pressed=true]{background:#806538!important;color:#fff!important;border-color:#e5bf62!important}',
 '#cz-dock .b5-actions{display:flex;flex:1 1 100%;gap:5px;flex-wrap:wrap;justify-content:space-evenly}',
 '#cz-dock .b5-actions button{flex:1 1 78px}',
 '#cz-dock .cz-row{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;align-items:center}',
 '#cz-2d-dock #drawing-mode{position:static!important;left:auto!important;top:auto!important;width:auto!important;height:47px!important;min-width:150px!important;z-index:auto!important;flex:1 1 160px}',
 '#cz-2d-dock #drawing-mode-label{font-size:10px!important}',
 '#cz-2d-dock #gyro,#cz-2d-dock #finger{position:static!important;min-height:32px!important}',
 '#cz-2d-dock #zoom-out,#cz-2d-dock #zoom-in,#cz-2d-dock #crop{position:static!important;height:auto!important;max-width:90px!important}',
 '#b5-2d-erase[aria-pressed=true],#b5-3d-erase[aria-pressed=true]{outline:2px solid #f8d36a;outline-offset:1px}',
 '#astral-3d-active #board-3d-toolbar{display:none!important}',
 '#cz-tools{position:absolute!important;z-index:17;top:14.5%;right:3.5%;min-height:33px;background:#283d55;color:#ffe8bd;border:1px solid #bb9f6f;border-radius:14px;padding:4px 9px;font-size:11px}',
 '#cz-tools[hidden]{display:none!important}',
 '#cz-panel{position:absolute;left:2%;right:2%;bottom:10%;z-index:21;padding:10px;background:#0e2137f5;border:1px solid #c5a971;border-radius:11px;max-height:min(63dvh,420px);overflow:auto;color:#ffebc5;box-shadow:0 4px 18px #000a}',
 '#cz-panel[hidden]{display:none!important}',
 '#cz-panel .cz-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:3px 0}',
 '#cz-panel button,#cz-panel select,#cz-panel input{min-height:33px;touch-action:manipulation}',
 '#cz-panel button{background:#293e57;color:#ffe9c7;border:1px solid #ae986b;border-radius:8px;padding:5px 8px}',
 '#cz-panel p{font-size:11px;line-height:1.4}',
 '#cz-top #board-3d-choice{top:12.3%!important;left:4%!important}',
 '@media(max-width:420px){#cz-dock{left:1%!important;right:1%!important}#cz-dock button:not(#b5-dock-toggle){font-size:10px!important;padding:4px 6px!important}#cz-panel{bottom:9%;max-height:67dvh}}'
].join('\n');
document.head.append(b5Style);
const b7Css=document.createElement('style');b7Css.id='astral-b7-css';b7Css.textContent="/* ASTRAL_B7_COLLAPSIBLE_DOCK_FIX */\n#cz-dock{box-sizing:border-box!important;min-height:0!important;top:auto!important}\n#cz-dock.b7-collapsed{height:42px!important;min-height:0!important;max-height:42px!important;overflow:hidden!important;padding:0!important}\n#cz-dock.b7-collapsed #b5-dock-content{display:none!important;height:0!important;min-height:0!important;padding:0!important;margin:0!important}\n#cz-dock:not(.b7-collapsed){height:auto!important;max-height:min(43dvh,360px)!important}\n#b5-dock-toggle{box-sizing:border-box!important;height:40px!important;min-height:40px!important;max-height:40px!important}\n#cz-tools[hidden],#more[hidden],#b5-dock-content[hidden]{display:none!important}\n@media(max-width:420px){#cz-dock.b7-collapsed{height:42px!important}}";document.head.append(b7Css);
const b5DockToggle=document.createElement('button');b5DockToggle.type='button';b5DockToggle.id='b5-dock-toggle';
const b5DockContent=document.createElement('div');b5DockContent.id='b5-dock-content';b5DockContent.hidden=true;
dock.prepend(b5DockToggle);dock.append(b5DockContent);b5DockContent.append(twoDock,threeDock);
const b5TwoActions=document.createElement('div');b5TwoActions.className='b5-actions';twoDock.prepend(b5TwoActions);
const b5ThreeActions=document.createElement('div');b5ThreeActions.className='b5-actions';threeDock.prepend(b5ThreeActions);
const b5Create=(label,id,fn)=>{
 const b=document.createElement('button');b.type='button';b.id=id;b.textContent=label;b.addEventListener('click',fn);return b;
};
const b5ClearTwo=b5Create(en?'Clear canvas':'Tyhjennä kangas','b5-2d-clear',()=>{
 const action=$('b4-clear-2d');if(action)action.click();
});
const b5UndoTwo=b5Create(en?'Undo':'Kumoa','b5-2d-undo',()=>window.AstralChalkboardB5?.undo?.());
const b5EraserTwo=b5Create(en?'Eraser':'Pyyhekumi','b5-2d-erase',()=>{
 const active=window.AstralChalkboardB5?.setEraser?.(!window.AstralChalkboardB5?.getEraser?.());
 b5EraserTwo.setAttribute('aria-pressed',String(!!active));
 b5EraserTwo.textContent=(en?'Eraser':'Pyyhekumi')+(active?' ✓':'');
 b5DockContent.hidden=true;b5UpdateDock();
});
b5EraserTwo.setAttribute('aria-pressed','false');
b5TwoActions.append(b5ClearTwo,b5UndoTwo,b5EraserTwo);
const b5ClearThree=b5Create(en?'Clear canvas':'Tyhjennä kangas','b5-3d-clear',()=>clearDraft.click());
const b5EraserThree=b5Create(en?'Eraser':'Pyyhekumi','b5-3d-erase',()=>{
 setTool(eraseMode?'free':'erase');
 b5DockContent.hidden=true;b5UpdateDock();
});
b5EraserThree.setAttribute('aria-pressed','false');
b5ThreeActions.append(b5ClearThree,undo,b5EraserThree);
/* ASTRAL_B12E_SHARED_2D_3D_DOCK: shared placement, independent canvas engines.
   Move existing nodes; do not duplicate functional controls. */
const b12eShared3DRow=document.createElement('div');
b12eShared3DRow.className='b5-actions';
b12eShared3DRow.id='b12e-shared-3d-actions';
threeDock.insertBefore(b12eShared3DRow,b5ThreeActions.nextSibling);
b12eShared3DRow.append(magnetButton,redo,toolsButton);

/* ASTRAL_B13A_MOBILE_MODE_CONTROLS: same automatic/manual concept as 2D, separate 3D state. */
const b13ContinueButton=b5Create(en?'Continue 3D line':'Jatka 3D-viivaa','b13a-continue-3d',()=>b13ToggleContinue());
const b13ModeSelect=document.createElement('select');
b13ModeSelect.id='b13a-continuation-style';
b13ModeSelect.style.cssText='flex:1;min-width:115px;max-width:175px;color:#fce8c0;background:#283a52;border:1px solid #af9b78;border-radius:7px;min-height:35px;padding:4px;font-size:12px';
b13ModeSelect.setAttribute('aria-label',en?'3D continuation after lifting finger':'3D-jatko sormen nostamisen jälkeen');
for(const [key,fi,eng] of [['auto','Automaattinen','Automatic'],['manual','Manuaalinen','Manual']]){
 const opt=document.createElement('option');opt.value=key;opt.textContent=en?eng:fi;b13ModeSelect.append(opt);
}
b13ModeSelect.addEventListener('change',()=>b13SetAuto(b13ModeSelect.value==='auto'));
const b13ModeRow=document.createElement('div');b13ModeRow.className='b8-size-row';
const b13ModeLabel=document.createElement('label');b13ModeLabel.textContent=en?'3D continuation':'3D-jatkotapa';
b13ModeRow.append(b13ModeLabel,b13ModeSelect);
b12eShared3DRow.append(b13ContinueButton);
b12eShared3DRow.after(b13ModeRow);
/* ASTRAL_B13B_SNAP_3D_CONTROLS: single touch-friendly slider and target indicator. */
const b13bDistanceRow=document.createElement('div');b13bDistanceRow.className='b8-size-row';
const b13bDistanceLabel=document.createElement('label');
b13bDistanceLabel.textContent=en?'3D snap distance':'3D-magneetin etäisyys';
const b13bDistanceInput=document.createElement('input');
b13bDistanceInput.type='range';b13bDistanceInput.min='10';b13bDistanceInput.max='48';
b13bDistanceInput.step='1';b13bDistanceInput.value=String(b13bRadius);
const b13bDistanceOutput=document.createElement('output');b13bDistanceOutput.textContent=b13bRadius+' px';
b13bDistanceInput.addEventListener('input',()=>{b13bDistanceOutput.textContent=b13bSetRadius(b13bDistanceInput.value)+' px'});
b13bDistanceRow.append(b13bDistanceLabel,b13bDistanceInput,b13bDistanceOutput);
const b13bHint=document.createElement('div');
b13bHint.id='b13b-snap-target';b13bHint.style.cssText='font-size:11px;color:#b4e6cd';
b13bHint.textContent=en?'Targets: ends, corners, midpoints, segments, true 3D crossings.':
 'Kohteet: päät, kulmat, keskipisteet, viivat, aidot 3D-risteykset.';
b13ModeRow.after(b13bDistanceRow,b13bHint);
/* ASTRAL_B13C_MOBILE_3D_ANCHOR_PANEL: same lock-select concept as 2D. */
const b13cRow=document.createElement('div');
b13cRow.id='b13c-anchor-controls';b13cRow.className='b5-actions';
const b13cButtonA=b5Create(en?'Select A':'Valitse A','b13c-select-a',()=>{
 b13cChoose('A');b5DockContent.hidden=true;b5UpdateDock();
});
const b13cButtonB=b5Create(en?'Select B':'Valitse B','b13c-select-b',()=>{
 b13cChoose('B');b5DockContent.hidden=true;b5UpdateDock();
});
const b13cJoinButton=b5Create(en?'Connect A–B':'Yhdistä A–B','b13c-connect-ab',()=>b13cConnect());
const b13cRouteButton=b5Create(en?'Geometry magnet':'Reittimagneetti','b13c-route-magnet',()=>abToggleRoute());
b13cRouteButton.title=en?'Separate 3D geometry routing mode; confirmation required':'Erillinen 3D-geometrian reittimagneetti; liitos vahvistetaan erikseen';
b13cRow.append(b13cButtonA,b13cButtonB,b13cJoinButton,b13cRouteButton);
const b13cInfo=document.createElement('div');
b13cInfo.style.cssText='font-size:11px;color:#b4e6cd;padding:3px 5px;max-width:100%';
b13cInfo.id='b13c-anchored-help';
b13bHint.after(b13cRow,b13cInfo);
/* ASTRAL_B13C5_MOBILE_GEOMETRY_CHOOSER: 14 2D/3D primitives anchored to 3D A/B. */
const b13c5Css=document.createElement('style');
b13c5Css.textContent=[
 '#cz-3d-dock #b13c5-geometry-box [hidden]{display:none!important}',
 '#cz-3d-dock #b13c5-geometry-box{width:100%;display:flex;flex-direction:column;gap:5px;padding:7px 6px;border:1px solid #9bbaad;border-radius:9px;background:#132d3a;color:#f6ead1}',
 '#b13c5-geometry-box .b13c5-picks{display:flex;gap:4px;flex-wrap:wrap;align-items:center;justify-content:space-between}',
 '#b13c5-geometry-box .b13c5-picks button{flex:1 1 55px;min-width:50px!important;min-height:34px!important;padding:3px 6px!important}',
 '#b13c5-geometry-box select{width:100%;min-height:43px;background:#263c55;color:#fff0d8;border:1px solid #afbfba;border-radius:7px;padding:4px 6px;font-size:14px}',
 '#b13c5-geometry-box .b13c5-actions{display:flex;align-items:center;gap:5px;flex-wrap:wrap}',
 '#b13c5-geometry-box .b13c5-actions button{flex:1 1 130px}',
 '#b13c5-geometry-box .b13c5-adjust{display:flex;align-items:center;gap:6px}',
 '#b13c5-geometry-box .b13c5-adjust input{flex:1 1 auto;min-width:70px}',
 '#cz-3d-dock #cz-panel{position:relative!important;left:auto!important;right:auto!important;bottom:auto!important;z-index:auto!important;width:100%;max-height:min(42dvh,320px);overflow:auto;box-shadow:none;margin:4px 0;padding:9px;box-sizing:border-box}',
 '#cz-3d-dock #cz-panel[hidden]{display:none!important}',
 '#cz-3d-dock #cz-panel .cz-row{width:100%;justify-content:space-between}'
].join('');
document.head.append(b13c5Css);
const b13c5Box=document.createElement('div');b13c5Box.id='b13c5-geometry-box';
const b13c5Heading=document.createElement('div');
b13c5Heading.textContent=en?'A–B connected geometry':'A–B · yhdistettävä geometria';
b13c5Heading.style.cssText='font-size:12px;font-weight:700';
b13c5Box.append(b13c5Heading);
const b13c5ShapeSelect=document.createElement('select');b13c5ShapeSelect.id='b13c5-shape-kind';
b13c5ShapeSelect.setAttribute('aria-label',en?'Connected geometry shape':'Yhdistettävä geometrinen muoto');
for(const group of ['flat','solid']){
 const optgroup=document.createElement('optgroup');
 optgroup.label=group==='flat'?(en?'Lines and planar shapes':'Viivat ja tasomuodot'):(en?'3D shapes':'Kolmiulotteiset muodot');
 for(const kind of b13c5Kinds.filter(x=>x.group===group)){
  const opt=document.createElement('option');opt.value=kind.id;opt.textContent=en?kind.en:kind.fi;optgroup.append(opt);
 }
 b13c5ShapeSelect.append(optgroup);
}
b13c5ShapeSelect.value='line';
b13c5ShapeSelect.addEventListener('change',()=>b13c5Pick(b13c5ShapeSelect.value));
b13c5Box.append(b13c5ShapeSelect);
const b13c5Quick=document.createElement('div');b13c5Quick.className='b13c5-picks';
const b13c5QuickButtons=[];
for(const kind of ['line','arc','circle','cube','sphere']){
 const k=b13c5Kinds.find(o=>o.id===kind);
 const button=b5Create(en?k.en:k.fi,'b13c5-quick-'+kind,()=>b13c5Pick(kind));
 button.setAttribute('aria-label',(en?'Choose ':'Valitse ')+(en?k.en:k.fi));
 b13c5QuickButtons.push({kind,button});b13c5Quick.append(button);
}
b13c5Box.append(b13c5Quick);
const b13c5Actions=document.createElement('div');b13c5Actions.className='b13c5-actions';
const b13c5PreviewButton=b5Create(en?'Preview shape':'Näytä esikatselu','b13c5-preview',()=>{
 b13c5PreviewEnabled=!b13c5PreviewEnabled;b13c5PreviewUpdate();b13c5ControlsSync();buildGeometry();schedule();
});
b13c5Actions.append(b13c5PreviewButton);
b13c5Box.append(b13c5Actions);
const b13c5AdjustRow=document.createElement('label');b13c5AdjustRow.className='b13c5-adjust';
const b13c5AdjustText=document.createElement('span');b13c5AdjustText.textContent=en?'Size':'Koko';
const b13c5AdjustInput=document.createElement('input');b13c5AdjustInput.type='range';
b13c5AdjustInput.min='.15';b13c5AdjustInput.max='.85';b13c5AdjustInput.step='.05';b13c5AdjustInput.value=String(b13c5Adjust);
b13c5AdjustInput.setAttribute('aria-label',en?'Shape depth or curvature':'Muodon kaarevuus tai leveys');
b13c5AdjustInput.addEventListener('input',()=>{
 b13c5Adjust=Number(b13c5AdjustInput.value);b13c5PreviewEnabled=true;
 b13c5PreviewUpdate();b13c5ControlsSync();buildGeometry();schedule();
});
b13c5AdjustRow.append(b13c5AdjustText,b13c5AdjustInput);
b13c5Box.append(b13c5AdjustRow);
b13cRow.after(b13c5Box);
/* ASTRAL_B13C6_MOBILE_LOCKED_POINTS: compact object toolbox and max 6 markers. */
const b13c6Style=document.createElement('style');
b13c6Style.textContent=[
 '#b13c6-objects{border:1px solid #719b98;border-radius:9px;padding:6px;display:none;gap:5px;color:#e7f1ea;margin:5px 0}',
 '#b13c6-objects[data-open="true"]{display:grid}',
 '#b13c6-objects .b13c6-actions{display:flex;flex-wrap:wrap;gap:5px}',
 '#b13c6-objects .b13c6-actions button{flex:1 1 90px;padding:6px 7px;min-height:36px;max-width:none}',
 '#b13c6-objects select{width:100%;background:#263c55;color:#fff1d6;border:1px solid #91aaa9;border-radius:7px;min-height:40px}',
 '#b13c6-objects .b13c6-head{font-size:12px;font-weight:700}',
 '#b13c6-objects .b13c6-note{font-size:11px;color:#bbd8d0}'
].join('');
document.head.append(b13c6Style);
const b13c6Box=document.createElement('div');b13c6Box.id='b13c6-objects';
const b13c6Title=document.createElement('div');b13c6Title.className='b13c6-head';
const b13c6Note=document.createElement('div');b13c6Note.className='b13c6-note';
const b13c6Choices=document.createElement('select');b13c6Choices.id='b13c6-choose-point';
b13c6Choices.setAttribute('aria-label',en?'Visible magnetic points':'Näytettävät magneettipisteet');
b13c6Choices.addEventListener('change',()=>b13c6Select(Number(b13c6Choices.value)));
const b13c6Buttons=document.createElement('div');b13c6Buttons.className='b13c6-actions';
const b13c6Toggle=b5Create(en?'Release point':'Vapauta piste','b13c6-toggle-point',()=>{
 const state=b13c6State();if(state)b13c6Lock(state.selected,state.unlocked.includes(state.selected));
});
const b13c6LockAllButton=b5Create(en?'Lock all':'Lukitse kaikki','b13c6-lock-all',()=>b13c6LockAll(true));
const b13c6ReleaseAllButton=b5Create(en?'Release all':'Vapauta kaikki','b13c6-release-all',()=>b13c6LockAll(false));
b13c6Buttons.append(b13c6Toggle,b13c6LockAllButton,b13c6ReleaseAllButton);
b13c6Box.append(b13c6Title,b13c6Note,b13c6Choices,b13c6Buttons);
b13c5Box.after(b13c6Box);
/* ASTRAL_B13C9_LAST_FIVE_VISIBLE_3D_MAGNETS:
   A/K/B anchors of 5 newest actual 3D objects; selected object's detailed
   five-nearest-vertex controls remain unchanged. */
const b13c9Recent3D=window.AstralRecentFiveB13C9;
const b13c9Palette3D=['#62e7c3','#89c9f5','#c0d98f','#e9c987','#e1ae98'];
const b13c9Markers3D=[];
for(let i=0;i<15;i++){
 const marker=document.createElement('span');
 marker.className='astral-b13c9-recent-magnet';
 marker.style.cssText='display:none;position:fixed;z-index:74;transform:translate(-50%,-50%);pointer-events:none;border:1.5px solid #62e7c3;border-radius:50%;width:17px;height:17px;background:#102d3ce6;color:#62e7c3;font:700 10px/15px system-ui,sans-serif;text-align:center;box-shadow:0 0 5px #0008;user-select:none';
 marker.setAttribute('aria-hidden','true');
 document.body.append(marker);b13c9Markers3D.push(marker);
}
function b13c9Render3D(){
 const enabled=!!b13c9Recent3D?.enabled();
 const rect=canvas.getBoundingClientRect();
 const list=enabled&&rect.width>10&&rect.height>10
  ?b13c9Recent3D.recent(strokes,st=>b13c7Attach(st)?.anchors||[]):[];
 for(let i=0;i<b13c9Markers3D.length;i++){
  const node=b13c9Markers3D[i],a=list[i];
  if(!a){node.style.display='none';continue}
  const q=projectEndpoint(a.point);
  if(!q||!Number.isFinite(q.x)||!Number.isFinite(q.y)||!Number.isFinite(q.depth)||
   q.depth>=3.52||q.x<rect.left-12||q.x>rect.right+12||
   q.y<rect.top-12||q.y>rect.bottom+12){
    node.style.display='none';continue;
  }
  node.style.display='block';node.style.left=q.x+'px';node.style.top=q.y+'px';
  const color=b13c9Palette3D[a.rank-1];
  node.style.borderColor=color;node.style.color=color;
  node.style.opacity=String(Math.max(.61,1-(a.rank-1)*.095));
  node.textContent=a.label;
  node.setAttribute('data-object-rank',String(a.rank));
  node.setAttribute('data-magnet-role',a.role);
  node.title=(en?'Recent object ':'Viimeisin objekti ')+a.rank+' · '+a.role;
 }
 return list;
}
const b13c9Toggle2D=b5Create(en?'Recent 5 magnets':'Viimeiset 5 magneettia','b13c9-toggle-2d',()=>{
 b13c9Recent3D.setEnabled(!b13c9Recent3D.enabled());
});
const b13c9Toggle3D=b5Create(en?'Recent 5 magnets':'Viimeiset 5 magneettia','b13c9-toggle-3d',()=>{
 b13c9Recent3D.setEnabled(!b13c9Recent3D.enabled());
});
function b13c9SyncToggles(){
 const enabled=!!b13c9Recent3D?.enabled();
 for(const btn of [b13c9Toggle2D,b13c9Toggle3D]){
  btn.textContent=(en?'Recent 5 magnets: ':'Viimeiset 5 magneettia: ')+
   (enabled?(en?'Visible':'Näkyvissä'):(en?'Hidden':'Piilotettu'));
  btn.setAttribute('aria-pressed',String(enabled));
 }
}
twoDock.append(b13c9Toggle2D);
threeDock.append(b13c9Toggle3D);
document.addEventListener('astral:recent-five-magnets',()=>{
 b13c9SyncToggles();b13c9Render3D();
});
b13c9SyncToggles();
window.AstralRecentFive3DB13C9=Object.freeze({
 visible:()=>!!b13c9Recent3D?.enabled(),
 objects:()=>b13c9Recent3D?.recent(strokes,st=>b13c7Attach(st)?.anchors||[])||[],
 redraw:()=>b13c9Render3D()
});

/* ASTRAL_B13C10_3D_DRAG_UNLOCKED_MAGNET: direct XYZ edits on a fixed
   camera-normal plane. A/B mag-picking and free drawing remain untouched. */
const b13c10Math3D=window.AstralAnchorDragB13C10;
let b13c10Editing3D=false,b13c10Selected3D=null,b13c10Drag3D=null;
function b13c10Message3D(fi,english){paintStatus(en?english:fi)}
function b13c10Toggle3D(){
 b13c10Editing3D=!b13c10Editing3D;
 if(!b13c10Editing3D)b13c10Drag3D=null;
 if(b13c10Editing3D)window.AstralRecentFiveB13C9?.setEnabled(true);
 for(const button of b13c6Markers)button.style.pointerEvents=b13c10Editing3D?'none':'auto';
 b13c10Message3D(b13c10Editing3D?'Valitse A, K tai B. Vapauta piste ja vedä.':'Pistemuokkaus pois päältä',
 b13c10Editing3D?'Select A, K or B. Release the anchor and drag.':'Point editing off');
 return b13c10Editing3D;
}
function b13c10Pick3D(e){
 if(!window.AstralRecentFiveB13C9?.enabled())return null;
 const available=window.AstralRecentFiveB13C9.recent(strokes,st=>b13c7Attach(st)?.anchors||[]);
 const current=b13c6Source();
 if(current&&!available.some(x=>x.objectId===current._b13cUID))
  available.push(...(b13c7Attach(current)?.anchors||[]).map(a=>({
   objectId:current._b13cUID,role:a.role,point:a.point,locked:a.locked
  })));
 let nearest=null,dist=27;
 for(const a of available){
  const q=projectEndpoint(a.point);
  if(!Number.isFinite(q.x)||!Number.isFinite(q.y)||q.depth>=3.52)continue;
  const d=Math.hypot(e.clientX-q.x,e.clientY-q.y);
  if(d<dist){nearest=a;dist=d}
 }
 return nearest;
}
function b13c10Lock3D(locked){
 if(!b13c10Selected3D)return false;
 const ok=b13c7Lock(b13c10Selected3D.id,b13c10Selected3D.role,locked);
 if(ok){b13c10Message3D(locked?'Magneettipiste lukittu':'Magneettipiste vapautettu',
 locked?'Magnet locked':'Magnet released');b13cDrawMarkers();}
 return ok;
}
function b13c10Down3D(e){
 if(!b13c10Editing3D||b13cTarget||b13Selecting)return false;
 if(e.pointerType==='mouse'&&e.button!==0)return false;
 e.preventDefault();e.stopImmediatePropagation();
 const anchor=b13c10Pick3D(e);
 if(!anchor){b13c10Message3D('Kosketa näkyvää A-, K- tai B-pistettä.',
 'Tap a visible A, K or B magnet.');return true}
 const st=strokes.find(x=>x._b13cUID===anchor.objectId);
 if(!st)return true;
 b13c10Selected3D={id:anchor.objectId,role:anchor.role};
 b13c6Focus(st,0,anchor.point);
 b13c10UpdateButtons();
 if(st._b13cLink){
  b13c10Message3D('Parametrinen 3D-muoto: muuta A/B-sidoksia, ei sen pisteverkkoa.',
  'Parametric 3D shape: edit its A/B sources, not its mesh.');return true;
 }
 if(anchor.locked){b13c10Message3D('Piste lukittu. Valitse Vapauta piste.',
 'Point locked. Choose Release point.');return true}
 remember();
 b13c10Drag3D={pointer:e.pointerId,id:anchor.objectId,role:anchor.role,
  orig:st.points.map(p=>p.slice()),origin:anchor.point.slice(),
  x:e.clientX,y:e.clientY,yaw,pitch,moved:false};
 try{canvas.setPointerCapture(e.pointerId)}catch(_){}
 return true;
}
function b13c10Move3D(e){
 if(!b13c10Editing3D)return false;
 e.preventDefault();e.stopImmediatePropagation();
 const d=b13c10Drag3D;
 if(!d||d.pointer!==e.pointerId)return true;
 const st=strokes.find(x=>x._b13cUID===d.id);if(!st){b13c10Drag3D=null;return true}
 const delta=b13c10Math3D.worldDelta(d.origin,e.clientX-d.x,e.clientY-d.y,
 projectEndpoint,d.yaw,d.pitch);
 if(!delta)return true;
 const points=b13c10Math3D.deform3D(d.orig,d.role,delta);
 if(!points)return true;
 st.points=points;b13c7Attach(st);
 d.moved=d.moved||Math.hypot(e.clientX-d.x,e.clientY-d.y)>2;
 buildGeometry();schedule();b13cDrawMarkers();
 return true;
}
function b13c10End3D(e){
 if(!b13c10Editing3D||!b13c10Drag3D)return false;
 e.preventDefault();e.stopImmediatePropagation();
 const d=b13c10Drag3D;
 if(d.pointer!==e.pointerId)return true;
 b13c10Drag3D=null;
 const st=strokes.find(x=>x._b13cUID===d.id);
 if(e.type!=='pointerup'&&st){st.points=d.orig.map(p=>p.slice());b13c7Attach(st)}
 changed();b13cDrawMarkers();
 try{canvas.releasePointerCapture(e.pointerId)}catch(_){}
 b13c10Message3D(e.type==='pointerup'&&d.moved?'Piste siirretty. Kumoa palauttaa.':'Pistemuokkaus päättyi.',
 e.type==='pointerup'&&d.moved?'Point moved. Undo restores it.':'Point editing ended.');
 return true;
}
function b13c10MakeBar(target,mode,unlock,lock){
 const row=document.createElement('div');
 row.style.cssText='display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin:4px 0';
 const arm=b5Create(en?'Edit magnets':'Muokkaa magneetteja','b13c10-edit-'+mode,()=>{
  if(mode==='2d')window.AstralPointEdit2DB13C10?.toggle();else b13c10Toggle3D();
  b13c10UpdateButtons();
 });
 const free=b5Create(en?'Release point':'Vapauta piste','b13c10-free-'+mode,()=>{
  const ok=unlock();if(!ok)b13c10Message3D('Valitse ensin A-, K- tai B-piste.','Select A, K or B first.');
  b13c10UpdateButtons();
 });
 const pin=b5Create(en?'Lock point':'Lukitse piste','b13c10-lock-'+mode,()=>{
  const ok=lock();if(!ok)b13c10Message3D('Valitse ensin A-, K- tai B-piste.','Select A, K or B first.');
  b13c10UpdateButtons();
 });
 row.append(arm,free,pin);target.append(row);
 return{row,arm,free,pin,mode};
}
const b13c10Bar2D=b13c10MakeBar(twoDock,'2d',
 ()=>!!window.AstralPointEdit2DB13C10?.lock(false),
 ()=>!!window.AstralPointEdit2DB13C10?.lock(true));
const b13c10Bar3D=b13c10MakeBar(threeDock,'3d',
 ()=>b13c10Lock3D(false),()=>b13c10Lock3D(true));
function b13c10UpdateButtons(){
 const mode2=!!window.AstralPointEdit2DB13C10?.enabled();
 for(const bar of [b13c10Bar2D,b13c10Bar3D]){
  const armed=bar.mode==='2d'?mode2:b13c10Editing3D;
  bar.arm.textContent=(en?'Edit magnets: ':'Muokkaa magneetteja: ')+(armed?(en?'On':'Päällä'):(en?'Off':'Pois'));
  bar.arm.setAttribute('aria-pressed',String(armed));
  bar.free.hidden=!armed;bar.pin.hidden=!armed;
 }
}
b13c10UpdateButtons();
window.AstralPointEdit3DB13C10=Object.freeze({
 toggle:b13c10Toggle3D,enabled:()=>b13c10Editing3D,
 selected:()=>b13c10Selected3D?{...b13c10Selected3D}:null,
 lock:b13c10Lock3D,debug:()=>({active:!!b13c10Drag3D,objects:strokes.length})
});

for(let i=0;i<6;i++){
 const marker=document.createElement('button');marker.type='button';
 marker.className='b13c6-point-marker';
 marker.style.cssText='position:fixed;z-index:82;pointer-events:auto;border:2px solid #65d4aa;border-radius:50%;transform:translate(-50%,-50%);display:none;font:700 10px system-ui;line-height:17px;text-align:center;cursor:pointer;padding:0;box-shadow:0 0 8px #0008';
 marker.setAttribute('aria-label',en?'Select object point':'Valitse objektin piste');
 marker.addEventListener('pointerdown',e=>e.stopPropagation());
 marker.addEventListener('pointerup',e=>e.stopPropagation());
 marker.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();b13c6Select(marker._b13c6Index);window.AstralK055PSelection?.marker?.(b13c6Source());});
 document.body.append(marker);b13c6Markers.push(marker);
}
function b13c6UpdateUI(){
 const state=b13c6State();
 b13c6Box.dataset.open=state?'true':'false';
 if(!state)return;
 b13c6Title.textContent=(en?'Object ':'Objekti ')+state.objectId.slice(-9)+' · '+state.count+(en?' points':' pistettä');
 const count=state.count,more=count>6,locked=!state.unlocked.includes(state.selected);
 b13c6Note.textContent=more?(en?'Selected + 5 nearest points · all locked by default':'Valittu + 5 lähintä pistettä · lukitus oletuksena'):
  (en?'All object points shown · locked by default':'Objektin kaikki pisteet · lukitus oletuksena');
 b13c6Choices.replaceChildren();
 for(const o of state.visible){
  const opt=document.createElement('option');opt.value=String(o.index);
  opt.textContent=(o.selected?'● ':'')+(en?'Point ':'Piste ')+(o.index+1)+' '+(o.locked?'🔒':'◯');
  b13c6Choices.append(opt);
 }
 b13c6Choices.value=String(state.selected);
 b13c6Toggle.textContent=locked?(en?'Release point':'Vapauta piste'):(en?'Lock point':'Lukitse piste');
 b13c6Toggle.setAttribute('aria-pressed',String(!locked));
}
b13c6UpdateUI();

function b13c5ControlsSync(){
 b13c5ShapeSelect.value=b13c5Kind;
 for(const {kind,button} of b13c5QuickButtons)button.setAttribute('aria-pressed',String(kind===b13c5Kind));
 b13c5PreviewButton.textContent=b13c5PreviewEnabled?(en?'Hide preview':'Piilota esikatselu'):(en?'Preview':'Esikatsele');
 b13c5PreviewButton.setAttribute('aria-pressed',String(b13c5PreviewEnabled));
 b13c5AdjustText.textContent=['arc'].includes(b13c5Kind)?(en?'Curvature':'Kaarevuus'):(en?'Width':'Leveys');
 b13c5AdjustRow.hidden=!['arc','ellipse','rectangle','plane','cylinder','cone','pyramid'].includes(b13c5Kind);
 b13cJoinButton.textContent=(en?'Add A–B: ':'Lisää A–B: ')+b13c5Label(b13c5Kind);
}
b13c5ControlsSync();
// Move long legacy 3D tools out of drawing area into the same scrollable lower drawer.
threeDock.append(toolsPanel);
toolsButton.addEventListener('click',()=>{if(!toolsPanel.hidden){b5DockContent.hidden=false;b5UpdateDock()}});

b13cSyncUI();


b13SyncUI();

toolsButton.textContent=en?'3D shapes & edit':'Muodot · 3D';
toolsButton.title=en?'Open 3D shapes and object editing':'Avaa 3D-perusmuodot ja objektien muokkaus';
magnetButton.title=en?'Select 3D endpoints, corners, midpoints, segments or true spatial crossings':'Valitse 3D-päät, kulmat, keskipisteet, viivat tai aidot 3D-risteykset';
toolsButton.addEventListener('click',()=>{
 if(!toolsPanel.hidden){b5DockContent.hidden=true;b5UpdateDock()}
});
magnetButton.addEventListener('click',()=>{
 b5DockContent.hidden=true;b5UpdateDock();
});
second.append(addPlane,more3D);
function b5Sync3DEraserButton(){
 b5EraserThree.setAttribute('aria-pressed',String(eraseMode));
 b5EraserThree.textContent=(en?'Eraser':'Pyyhekumi')+(eraseMode?' ✓':'');
}
function b5UpdateDock(){
 dock.classList.toggle('b7-collapsed',b5DockContent.hidden);
 const is3=btn.getAttribute('aria-pressed')==='true';
 b5DockToggle.textContent=(en?'Tools':'Työkalut')+' · '+(is3?'3D':'2D')+(b5DockContent.hidden?' ▴':' ▾');
 b5DockToggle.setAttribute('aria-expanded',String(!b5DockContent.hidden));
 b5DockToggle.setAttribute('aria-controls','b5-dock-content');
}
b5DockToggle.addEventListener('click',()=>{
 b5DockContent.hidden=!b5DockContent.hidden;
 b5UpdateDock();
});
const b5OnView=()=>{
 b5DockContent.hidden=true;
 b5UpdateDock();
};
two.addEventListener('click',b5OnView);
btn.addEventListener('click',b5OnView);
b5UpdateDock();
syncUI();


/* ASTRAL_D12B1_MOBILE_UNIFIED_DOCK:
   Four persistent actions in the EXISTING B5 drawer.
   Reuses K055P selection, current objects selector, original cut slider,
   native history layers, and IndexedDB print library.
   No new WebGL canvas, no duplicate cut engine. */
const d12b1Style=document.createElement('style');
d12b1Style.id='astral-d12b1-mobile-css';
d12b1Style.textContent=[
 '#stage[data-view="3d"] #cz-dock.b7-collapsed{height:auto!important;max-height:min(44dvh,210px)!important}',
 '#stage[data-view="3d"] #cz-dock:not(.b7-collapsed){max-height:min(60dvh,400px)!important}',
 '#stage[data-view="3d"] #cz-dock:not(.b7-collapsed) #b5-dock-content{max-height:min(30dvh,210px)!important;overflow-y:auto!important}',
  '#d12b1-quick{display:none;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:4px 5px 5px;border-top:1px solid #6b778788}',
 '#stage[data-view="3d"] #d12b1-quick{display:grid}',
 '#cz-dock #d12b1-quick button{font-size:clamp(10px,2.55vw,12px)!important;min-width:0!important;min-height:38px!important;padding:5px 2px!important;white-space:nowrap!important;touch-action:manipulation}',
 '#cz-dock #d12b1-quick button[aria-pressed="true"]{background:#856937!important;color:#fff8df!important;border-color:#e5c16f!important}',
 '#d12b1-detail{display:none;padding:4px 6px 7px;border-top:1px solid #5b677577;gap:4px}',
 '#stage[data-view="3d"] #d12b1-detail:not([hidden]){display:flex;flex-direction:column}',
 '#d12b1-select[hidden],#d12b1-cut[hidden],#d12b1-msg[hidden]{display:none!important}',
 '#d12b1-select{display:flex;align-items:center;gap:6px}',
 '#d12b1-select select{width:100%;min-width:0;max-width:none;min-height:35px;background:#1f354e;color:#ffebc8;border:1px solid #ad9c7a;border-radius:7px;padding:5px}',
 '#d12b1-cut{display:flex;align-items:center;gap:6px}',
 '#d12b1-cut label{display:flex;width:100%;align-items:center;gap:8px;font-size:11px}',
 '#d12b1-cut input[type=range]{width:100%;min-width:50px;flex:1;accent-color:#dfbf74;touch-action:pan-x}',
 '#d12b1-msg{display:block;margin:0;font:11px/1.35 system-ui;color:#e9dab9;overflow-wrap:anywhere}',
 '@media(max-width:370px){#d12b1-quick{gap:2px;padding:3px}#cz-dock #d12b1-quick button{font-size:10px!important;min-height:40px!important}}'
].join('\n');
document.head.append(d12b1Style);
const d12b1Quick=document.createElement('div');d12b1Quick.id='d12b1-quick';
d12b1Quick.setAttribute('role','group');
d12b1Quick.setAttribute('aria-label',en?'Quick 3D tools':'3D-pikatyökalut');
const d12b1Detail=document.createElement('div');d12b1Detail.id='d12b1-detail';d12b1Detail.hidden=true;
const d12b1Select=document.createElement('div');d12b1Select.id='d12b1-select';d12b1Select.hidden=true;
const d12b1Cut=document.createElement('div');d12b1Cut.id='d12b1-cut';d12b1Cut.hidden=true;
const d12b1Info=document.createElement('p');d12b1Info.id='d12b1-msg';
d12b1Info.setAttribute('role','status');d12b1Info.setAttribute('aria-live','polite');
d12b1Detail.append(d12b1Select,d12b1Cut,d12b1Info);
dock.insertBefore(d12b1Quick,b5DockContent);dock.insertBefore(d12b1Detail,b5DockContent);
const d12b1ObjectParent=objects.parentNode,d12b1CutParent=cutLabel.parentNode;
objects.setAttribute('aria-label',en?'3D object':'3D-kohde');
let d12b1Mode='off',d12b1MeasureSerial=0;
const d12b1Actions={};
for(const [id,fi,english] of [
 ['select','Valitse','Select'],['measure','Mittaa','Measure'],
 ['cut','Leikkaa','Cut'],['layers','Kerrokset','Layers']]){
 const el=document.createElement('button');el.type='button';el.id='d12b1-action-'+id;el.textContent=en?english:fi;
 el.setAttribute('aria-pressed','false');el.setAttribute('aria-controls','d12b1-detail');
 d12b1Quick.append(el);d12b1Actions[id]=el;
 el.addEventListener('click',()=>d12b1Choose(id));
}
function d12b1Text(fi,english){d12b1Info.textContent=en?english:fi;}
function d12b1Restore(){
 if(objects.parentNode!==d12b1ObjectParent)d12b1ObjectParent.append(objects);
 if(cutLabel.parentNode!==d12b1CutParent)d12b1CutParent.append(cutLabel);
 d12b1Detail.hidden=true;d12b1Select.hidden=true;d12b1Cut.hidden=true;
}
function d12b1SyncButtons(){
 for(const [key,b] of Object.entries(d12b1Actions))b.setAttribute('aria-pressed',String(key===d12b1Mode));
}
function d12b1Box(points){
 if(!Array.isArray(points)||!points.length)return null;
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const p of points){
  if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))return null;
  for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k]);}
 }
 return hi.map((v,k)=>v-lo[k]);
}
function d12b1BoundsOfPrintPart(part){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 let verts=0;
 for(const mesh of part?.meshes||[]){
  const xyz=mesh?.positions;if(!xyz||xyz.length%3)return null;
  for(let i=0;i<xyz.length;i+=3){
   verts++;
   for(let k=0;k<3;k++){
    const v=Number(xyz[i+k]);
    if(!Number.isFinite(v))return null;
    lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v);
   }
  }
 }
 return verts?hi.map((v,k)=>v-lo[k]):null;
}
async function d12b1Measure(){
 const serial=++d12b1MeasureSerial;
 const s=strokes[selectedObject];
 if(!s){
  d12b1Text('Valitse kohde luettelosta tai napauta sitä 3D-näkymässä.',
            'Choose an object or tap it in the 3D scene.');
  return null;
 }
 const name=String(s.name||s.actorName||(en?'Object':'Kohde')).slice(0,70);
 const fmt=n=>Math.round(n*100)/100;
 if(s._3mf||s.assemblyKey){
  try{
   const key=s._3mf?'3mf:'+s._3mf.key+':'+s._3mf.part:s.assemblyKey;
   const original=(await libReadAll()).find(p=>p?.key===key);
   if(serial!==d12b1MeasureSerial||d12b1Mode!=='measure')return null;
   if(original){
    const model=window.Astral3MFD12?.printPart?.(original,strokes)||original;
    const box=d12b1BoundsOfPrintPart(model);
    const mm=Number(model.mmPerWorldUnit);
    if(box&&Number.isFinite(mm)&&mm>0){
     const lengths=box.map(v=>fmt(v*mm));
     d12b1Text(name+' · X '+lengths[0]+' × Y '+lengths[1]+' × Z '+lengths[2]+' mm (rajaava laatikko)',
               name+' · X '+lengths[0]+' × Y '+lengths[1]+' × Z '+lengths[2]+' mm (bounding box)');
     return {type:'millimeters',dimensions:lengths,name};
    }
   }
  }catch(e){console.warn('Astral D12b1 measure',e.message)}
 }
 const box=d12b1Box(s.points);
 if(!box){d12b1Text('Kohteen mittoja ei saatu.','Object dimensions unavailable.');return null;}
 const lengths=box.map(fmt);
 d12b1Text(name+' · X '+lengths[0]+' × Y '+lengths[1]+' × Z '+lengths[2]+' Astralin XYZ-yksikköä (pisteiden rajat; ei mm)',
           name+' · X '+lengths[0]+' × Y '+lengths[1]+' × Z '+lengths[2]+' Astral XYZ units (point bounds, not mm)');
 return {type:'astral-units',dimensions:lengths,name};
}
function d12b1ShowSelect(){
 d12b1Select.hidden=false;
 if(objects.parentNode!==d12b1Select)d12b1Select.append(objects);
}
function d12b1ShowCut(){
 d12b1Cut.hidden=false;
 if(cutLabel.parentNode!==d12b1Cut)d12b1Cut.append(cutLabel);
 cut.setAttribute('aria-label',en?'Shared 3D cut preview':'Yhteinen 3D-esikatseluleikkaus');
}
function d12b1Close(){
 ++d12b1MeasureSerial;d12b1Mode='off';d12b1Restore();d12b1SyncButtons();
}
function d12b1Choose(mode){
 if(stage.dataset.view!=='3d')return false;
 if(d12b1Mode===mode){d12b1Close();return true;}
 ++d12b1MeasureSerial;
 d12b1Restore();
 d12b1Mode=mode;d12b1Detail.hidden=false;
 b5DockContent.hidden=true;b5UpdateDock();
 toolsPanel.hidden=true;toolsButton.setAttribute('aria-expanded','false');
 extras.hidden=true;more3D.setAttribute('aria-expanded','false');
 if(mode==='select'){
  window.AstralK055PSelection?.arm?.();d12b1ShowSelect();
  d12b1Text('Valitse kohde luettelosta tai napauta mallia.',
            'Choose an object from the list or tap the model.');
 }else if(mode==='measure'){
  d12b1ShowSelect();window.AstralK055PSelection?.arm?.();
  void d12b1Measure();
 }else if(mode==='cut'){
  d12b1ShowCut();
  d12b1Text('Sama leikkaussäädin kuin Astralin muissa 3D-työkaluissa. Tämä on esikatselu, ei materiaalin poisto.',
            'Same 3D cut slider. Preview only; does not remove printable material.');
 }else if(mode==='layers'){
  if(strokes[selectedObject]?._3mf){
   d12b1ShowCut();
   d12b1Text('3MF:n kerrosnäkymä käyttää samaa leikkaussäädintä. Ei vielä tulostimen viipalointia.',
             '3MF layer inspection uses the shared cut slider. Not printer slicing.');
  }else{
   if(!historyShown)historyToggle.click();
   d12b1Text('Piirtohistorian kerrokset. Tulostuskerrosten laskenta kuuluu seuraavaan vaiheeseen.',
             'Drawing history layers. Printer slicing is a later step.');
  }
 }
 d12b1SyncButtons();return true;
}
objects.addEventListener('change',()=>{if(d12b1Mode==='measure')void d12b1Measure();});
document.addEventListener('astral:n3-focused',()=>{if(d12b1Mode==='measure')void d12b1Measure();});
two.addEventListener('click',d12b1Close);
btn.addEventListener('click',()=>{if(stage.dataset.view!=='3d')d12b1Close();});
window.AstralMobileDockD12B1=Object.freeze({
 version:'D12b1',
 status:()=>({mode:d12b1Mode,active:stage.dataset.view==='3d',
  quickButtons:d12b1Quick.querySelectorAll('button').length,
  cutControlIsOriginal:cutLabel.contains(cut),
  selectedObject,detailOpen:!d12b1Detail.hidden}),
 activate:d12b1Choose,close:d12b1Close,measure:d12b1Measure
});


/* ASTRAL D12b2 · non-destructive 3D assembly preview and shared print-unit grid.
   Every display transformation is a clone; never mutate saved strokes,
   physical 3MF print geometry, anchors, or original export data. */
const b2=(fi,english)=>en?english:fi;
const b2Bar=document.createElement('div');b2Bar.id='d12b2-assembly-controls';
b2Bar.setAttribute('role','group');b2Bar.setAttribute('aria-label',b2('Kokoonpanon tarkastus','Assembly inspection'));
const b2Make=(id,fi,english,fn)=>{
 const el=document.createElement('button');el.type='button';el.id='d12b2-'+id;
 el.textContent=b2(fi,english);el.addEventListener('click',fn);b2Bar.append(el);return el;
};
const b2Style=document.createElement('style');b2Style.id='astral-d12b2-css';
b2Style.textContent=[
 '#stage[data-view="3d"] #cz-dock.b7-collapsed:has(#d12b1-detail:not([hidden])){overflow-y:auto!important;overscroll-behavior:contain;max-height:min(59dvh,290px)!important}',
 '#stage[data-view="3d"] #cz-dock.b7-collapsed:not(:has(#d12b1-detail:not([hidden]))){overflow:hidden!important}',
  '#d12b2-assembly-controls{display:none;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:4px 0;max-width:100%}',
 '#stage[data-view="3d"] #d12b1-detail:not([hidden]) #d12b2-assembly-controls{display:grid}',
 '#cz-dock #d12b2-assembly-controls button{min-width:0!important;padding:5px 2px!important;min-height:38px!important;font-size:clamp(10px,2.5vw,12px)!important;white-space:normal!important;touch-action:manipulation}',
 '#cz-dock #d12b2-assembly-controls button[aria-pressed="true"]{background:#765d36!important;color:#fff2d3!important;border-color:#efc46c!important}',
 '#d12b2-status{font:11px/1.35 system-ui;min-height:14px;color:#e4dbbc;overflow-wrap:anywhere}',
 '@media(max-width:360px){#cz-dock #d12b2-assembly-controls button{font-size:10px!important;padding:5px 1px!important}}'
].join('\n');
document.head.append(b2Style);
const b2Info=document.createElement('p');b2Info.id='d12b2-status';b2Info.setAttribute('role','status');
d12b1Detail.append(b2Bar,b2Info);
let b2Exploded=false,b2Grid=false,b2Chosen=[],b2Magnitude=0,b2Serial=0;
const b2Valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
function b2Bounds(item){
 const pts=item?.points;if(!Array.isArray(pts)||!pts.length||!pts.every(b2Valid))return null;
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const p of pts)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k]);}
 return{center:lo.map((v,k)=>(v+hi[k])/2),radius:lo.map((v,k)=>(hi[k]-v)/2)};
}
function b2Group(strokes,index){
 if(!Array.isArray(strokes)||!strokes.length)return[];
 const current=strokes[index];
 if(current?._3mf?.key)return strokes.map((s,i)=>s?._3mf?.key===current._3mf.key?i:-1).filter(i=>i>=0);
 if(current?._n3)return strokes.map((s,i)=>s?._n3===current._n3?i:-1).filter(i=>i>=0);
 if(current?.assemblyKey)return strokes.map((s,i)=>s?.assemblyKey===current.assemblyKey?i:-1).filter(i=>i>=0);
 const last3mf=strokes.map(s=>s?._3mf?.key).filter(Boolean).at(-1);
 if(last3mf)return strokes.map((s,i)=>s?._3mf?.key===last3mf?i:-1).filter(i=>i>=0);
 return strokes.map((s,i)=>b2Bounds(s)?i:-1).filter(i=>i>=0).slice(-40);
}
function b2Spreads(strokes,chosen){
 if(!Array.isArray(chosen)||chosen.length<2||chosen.length>48)return null;
 const boxes=chosen.map(i=>b2Bounds(strokes[i]));
 if(boxes.some(b=>!b))return null;
 const center=[0,0,0];
 for(const box of boxes)for(let k=0;k<3;k++)center[k]+=box.center[k]/boxes.length;
 const sceneSpan=Math.max(.18,...boxes.flatMap(b=>b.center.map((v,k)=>Math.abs(v-center[k])+b.radius[k])));
 const shift=Math.max(.08,Math.min(.48,sceneSpan*.48));
 const transforms=new Map();
 for(let j=0;j<chosen.length;j++){
  const v=boxes[j].center.map((x,k)=>x-center[k]);
  const length=Math.hypot(...v);
  // Coincident centers get stable, separate radial directions.
  const angle=j*2.399963229728653;
  const dir=length>1e-5?v.map(x=>x/length):[Math.cos(angle),Math.sin(angle)*.33,Math.sin(angle)];
  const norm=Math.hypot(...dir)||1;
  transforms.set(chosen[j],dir.map(x=>shift*x/norm));
 }
 return{transforms,shift,center};
}
function b2Preview(strokes){
 if(!b2Exploded||!b2Offsets)return strokes;
 const shadows=strokes.slice();
 for(const [index,delta] of b2Offsets.transforms.entries()){
  const item=strokes[index];if(!item||!Array.isArray(item.points))continue;
  shadows[index]={...item,points:item.points.map(p=>p.map((v,k)=>v+delta[k]))};
 }
 return shadows;
}
function b2Line(a,b,thickness,color){
 const vector=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
 const normal=[-vector[2],0,vector[0]];
 const len=Math.hypot(...normal)||1,off=normal.map(v=>v/len*thickness);
 const pts=[a.map((x,k)=>x+off[k]),a.map((x,k)=>x-off[k]),b.map((x,k)=>x+off[k]),b.map((x,k)=>x-off[k])];
 return[{v:[pts[0],pts[1],pts[2]],c:color},{v:[pts[1],pts[3],pts[2]],c:color}];
}
function b2Polygons(strokes){
 if(!b2Grid||stage.dataset.view!=='3d')return[];
 const item=strokes[selectedObject];
 if(!item)return[];
 const bounds=b2Bounds(item);if(!bounds)return[];
 const metric=window.Astral3MFD12?.metric?.(item);
 const step=metric?.mmPerWorldUnit?10/metric.mmPerWorldUnit:.20;
 if(!Number.isFinite(step)||step<.001||step>5)return[];
 const cx=bounds.center[0],cz=bounds.center[2],y=bounds.center[1]-bounds.radius[1]-.025;
 const color=[.30,.58,.66],lines=[],amount=5,tick=Math.min(.003,step*.013);
 for(let i=-amount;i<=amount;i++){
  const d=i*step;
  lines.push(...b2Line([cx+d,y,cz-amount*step],[cx+d,y,cz+amount*step],tick,color));
  lines.push(...b2Line([cx-amount*step,y,cz+d],[cx+amount*step,y,cz+d],tick,color));
 }
 return lines;
}
let b2Offsets=null;
function b2Status(fi,english){b2Info.textContent=b2(fi,english)}
function b2Buttons(){
 b2ExplodeButton.setAttribute('aria-pressed',String(b2Exploded));
 b2GridButton.setAttribute('aria-pressed',String(b2Grid));
 b2ExplodeButton.textContent=b2(b2Exploded?'Kokoa':'Levitä',b2Exploded?'Assemble':'Explode');
 b2GridButton.textContent=b2(b2Grid?'Ruudukko ✓':'Ruudukko',b2Grid?'Grid ✓':'Grid');
}
function b2Restore(){
 const was=b2Exploded;b2Exploded=false;b2Offsets=null;b2Chosen=[];b2Buttons();
 if(was){buildGeometry();schedule();}
 return was;
}
function b2Explode(){
 if(b2Exploded){b2Restore();b2Status('Osat ovat alkuperäisissä paikoissaan.','Parts are in original positions.');return true;}
 const chosen=b2Group(strokes,selectedObject);
 const offsets=b2Spreads(strokes,chosen);
 if(!offsets){b2Status('Valitse vähintään kaksi 3D-osaa samaan kokoonpanoon.','Choose at least two pieces from one assembly.');return false;}
 b2Chosen=chosen;b2Offsets=offsets;b2Exploded=true;b2Buttons();
 window.AstralK055PSelection?.cancel?.();
 const orbit=window.AstralCameraControlsD08e?.enable?.(true);
 if(orbit===false&&drawMode==='draw')turn.click();
 buildGeometry();schedule();
 b2Status(chosen.length+' osaa levitetty vain esikatselussa. Alkuperäinen geometria ja tulostustiedot säilyvät.',
          chosen.length+' parts exploded in preview only. Original geometry and print data remain unchanged.');
 return true;
}
function b2ToggleGrid(){
 b2Grid=!b2Grid;b2Buttons();buildGeometry();schedule();
 const unit=window.Astral3MFD12?.metric?.(strokes[selectedObject])?'10 mm':'Astralin XYZ-yksikköä';
 b2Status(b2Grid?'Mittaruudukko: '+unit+'. Ei sisälly tulostettavaan geometriaan.':'Mittaruudukko piilotettu.',
          b2Grid?'Measurement grid shown. Not part of exported geometry.':'Measurement grid hidden.');
 return b2Grid;
}
function b2Magnet(){
 b2Restore();window.AstralCameraControlsD08e?.enable?.(false);b2Status('Alkuperäinen kokoonpano palautettu. Astralin oma magneettityökalu käytössä.',
                       'Assembly restored. Astral native magnet tool activated.');
 d12b1Close();b5DockContent.hidden=false;b5UpdateDock();
 magnetButton.click();
 return true;
}
const b2ExplodeButton=b2Make('explode','Levitä','Explode',b2Explode);
const b2RestoreButton=b2Make('restore','Palauta','Restore',()=>{b2Restore();b2Status('Alkuperäiset osasijainnit palautettu.','Original part positions restored.');});
const b2GridButton=b2Make('grid','Ruudukko','Grid',b2ToggleGrid);
const b2MagnetButton=b2Make('magnet','Magneetti','Magnet',b2Magnet);
b2Buttons();
// Camera orbit and pinch remain available while parts are exploded.
 // Native selection and editing are guarded in the shared 3D picking path instead.
d12b1Quick.addEventListener('click',()=>{if(b2Exploded)b2Restore();},true);
d12b1Detail.addEventListener('click',e=>{if(b2Exploded&&e.target!==b2ExplodeButton&&e.target!==b2RestoreButton&&e.target!==b2GridButton)b2Restore();},true);
const b2OnView=()=>{if(stage.dataset.view!=='3d')b2Restore();};
two.addEventListener('click',b2OnView);btn.addEventListener('click',b2OnView);
window.AstralAssemblyD12B2=Object.freeze({
 version:'D12b2',
 preview:b2Preview,polygons:b2Polygons,explode:b2Explode,restore:b2Restore,
 grid:b2ToggleGrid,magnet:b2Magnet,
 status:()=>({exploded:b2Exploded,grid:b2Grid,parts:b2Chosen.length,
  restoredWithoutMutation:true,mmGrid:!!window.Astral3MFD12?.metric?.(strokes[selectedObject])}),
 testing:{group:b2Group,spread:b2Spreads,bounds:b2Bounds}
});


/* ASTRAL_N32_3D_DOCK_SYNC: follow automatic 3D activation without a click. */
const n32ViewSync=new MutationObserver(()=>{
  const is3=btn.getAttribute('aria-pressed')==='true';
  if(stage.dataset.view!==(is3?'3d':'2d'))syncUI();
  b5UpdateDock();
});
n32ViewSync.observe(btn,{attributes:true,attributeFilter:['aria-pressed']});



/* ASTRAL_B8_ADJUSTABLE_ERASER: visible crosshair plus independent 2D/3D size controls. */
const b8Style=document.createElement('style');b8Style.id='astral-b8-css';
b8Style.textContent=[
 '.b8-eraser-circle{position:absolute!important;pointer-events:none!important;z-index:45!important;box-sizing:border-box!important;transform:translate(-50%,-50%)!important;border:2px dashed #ffdc7f!important;border-radius:50%!important;background:radial-gradient(circle,rgba(255,230,140,.17) 0%,rgba(255,230,140,.06) 60%,transparent 76%)!important;box-shadow:0 0 0 1px #0e1d30,0 0 10px #ffdc7f66!important}',
 '.b8-eraser-circle::before,.b8-eraser-circle::after{content:"";position:absolute;top:50%;left:50%;background:#ffe9aa;transform:translate(-50%,-50%);pointer-events:none}',
 '.b8-eraser-circle::before{width:14px;height:1.5px}', '.b8-eraser-circle::after{height:14px;width:1.5px}',
 '.b8-eraser-circle[hidden]{display:none!important}',
 '#cz-dock .b8-size-row{display:flex;align-items:center;gap:9px;flex:1 1 100%;padding:5px 7px;border:1px solid #7284a3;border-radius:9px;background:#101d31;color:#ffedc5;font-size:12px}',
 '#cz-dock .b8-size-row[hidden]{display:none!important}',
 '#cz-dock .b8-size-row label{white-space:nowrap;font-weight:600}',
 '#cz-dock .b8-size-row input[type=range]{min-width:60px;flex:1;accent-color:#edc772;min-height:32px}',
 '#cz-dock .b8-size-row output{font-variant-numeric:tabular-nums;min-width:45px;text-align:right}',
 '@media(max-width:400px){#cz-dock .b8-size-row{font-size:11px;gap:5px}}'
].join('\n');
document.head.append(b8Style);
const b8CursorThree=document.createElement('div');b8CursorThree.id='b8-eraser-3d';b8CursorThree.className='b8-eraser-circle';b8CursorThree.setAttribute('aria-hidden','true');b8CursorThree.hidden=true;wrap.append(b8CursorThree);
const b8SizeKey3='astral.liitutaulu.eraser3d.size.v1';
try{const v=Number(localStorage.getItem(b8SizeKey3));if(Number.isFinite(v)&&v>=8&&v<=100)b8Diameter3=v;}catch(_){}
function b8MakeRow(fi,enText,diameter,onChange){
 const box=document.createElement('div');box.className='b8-size-row';box.hidden=true;
 const label=document.createElement('label');label.textContent=en?enText:fi;
 const slider=document.createElement('input');slider.type='range';slider.min='8';slider.max='100';slider.step='4';slider.value=String(diameter);slider.setAttribute('aria-label',en?'Eraser diameter':'Pyyhekumin halkaisija');
 const output=document.createElement('output');output.textContent=diameter+' px';slider.addEventListener('input',()=>{output.textContent=onChange(slider.value)+' px';});
 box.append(label,slider,output);return box;
}
const b8RowTwo=b8MakeRow('Pyyhkijän koko','Eraser size',window.AstralChalkboardB8?.getDiameter?.()||36,v=>window.AstralChalkboardB8?.setDiameter?.(v)||36);
const b8RowThree=b8MakeRow('Pyyhkijän koko','Eraser size',b8Diameter3,v=>{
 b8Diameter3=Math.max(8,Math.min(100,Math.round(Number(v)||40)));
 try{localStorage.setItem(b8SizeKey3,String(b8Diameter3));}catch(_){}
 b8CursorThree.style.width=b8Diameter3+'px';b8CursorThree.style.height=b8Diameter3+'px';
 return b8Diameter3;
});
b5TwoActions.after(b8RowTwo);b5ThreeActions.after(b8RowThree);
function b8SyncThree(){b8RowThree.hidden=!eraseMode;if(!eraseMode)b8CursorThree.hidden=true;}
function b8SyncTwo(){const active=window.AstralChalkboardB8?.isErasing?.()===true;b8RowTwo.hidden=!active;if(!active)window.AstralChalkboardB8?.hideCursor?.();}
b5EraserTwo.addEventListener('click',b8SyncTwo);
function b8PointThree(e){
 if(!eraseMode)return;
 const r=wrap.getBoundingClientRect();
 if(!r.width||!r.height)return;
 b8CursorThree.hidden=false;
 b8CursorThree.style.left=(e.clientX-r.left)+'px';b8CursorThree.style.top=(e.clientY-r.top)+'px';
 b8CursorThree.style.width=b8Diameter3+'px';b8CursorThree.style.height=b8Diameter3+'px';
}
canvas.addEventListener('pointerdown',b8PointThree,{passive:true});
canvas.addEventListener('pointermove',b8PointThree,{passive:true});
canvas.addEventListener('pointerup',()=>{b8CursorThree.hidden=true},{passive:true});
canvas.addEventListener('pointercancel',()=>{b8CursorThree.hidden=true},{passive:true});
canvas.addEventListener('pointerleave',()=>{b8CursorThree.hidden=true},{passive:true});
b8SyncTwo();b8SyncThree();


/* ASTRAL_B9_2D_MAGNET_UI: mobile controls in existing collapsible 2D dock. */
const b9Api=window.AstralChalkboardB9;
const b9MagButton=b5Create(en?'Magnet':'Magneetti','b9-magnet-toggle',()=>{
 if(window.AstralChalkboardB8?.isErasing?.())b5EraserTwo.click();b10Api?.toggleSelect?.();b9UpdateControls();b5DockContent.hidden=true;b5UpdateDock();
});
const b9ContinueButton=b5Create(en?'Continue line':'Jatka viivaa','b9-continue',()=>{
 if(window.AstralChalkboardB8?.isErasing?.())b5EraserTwo.click();
 b10Api?.arm?.();b9UpdateControls();
 b5DockContent.hidden=true;b5UpdateDock();
});
b5TwoActions.append(b9MagButton,b9ContinueButton);
const b9ExtraStyle=document.createElement('style');b9ExtraStyle.textContent='#astral-3d-active #b9-magnet-marker{display:none!important}';document.head.append(b9ExtraStyle);
const b9RadiusRow=document.createElement('div');b9RadiusRow.className='b8-size-row';b9RadiusRow.id='b9-magnet-radius';
const b9RadiusLabel=document.createElement('label');b9RadiusLabel.textContent=en?'Snap range':'Tartuntaetäisyys';
const b9Slider=document.createElement('input');b9Slider.type='range';b9Slider.id='b9-radius-slider';b9Slider.min='8';b9Slider.max='28';b9Slider.step='2';b9Slider.value=String(b9Api?.radius?.()||16);b9Slider.setAttribute('aria-label',en?'2D magnet snap distance':'2D-magneetin tartuntaetäisyys');
const b9RadiusOut=document.createElement('output');b9RadiusOut.textContent=b9Slider.value+' px';
b9Slider.addEventListener('input',()=>{const v=b9Api?.setRadius?.(b9Slider.value)||16;b9RadiusOut.textContent=v+' px';});
b9RadiusRow.append(b9RadiusLabel,b9Slider,b9RadiusOut);b5TwoActions.after(b9RadiusRow);

/* ASTRAL_B12D_ONE_SMART_ENDPOINT_CONTROL: share existing snap radius. */
const b12dApi=window.AstralChalkboardB12D;
const b12dButton=b5Create(en?'Smart endpoint':'Älykäs pääte','b12d-smart-endpoint',()=>{
 b12dApi?.toggle?.();b9UpdateControls();
});
b5TwoActions.append(b12dButton);
function b12dSync(){
 const on=b12dApi?.enabled?.()===true;
 b12dButton.setAttribute('aria-pressed',String(on));
 b12dButton.textContent=(en?'Smart endpoint':'Älykäs pääte')+(on?' ✓':'');
 b12dButton.title=on?
  (en?'Free strokes snap only on finger lift.':'Vapaa viiva liittyy lähellä olevaan magneettipisteeseen vain sormen nostamisen hetkellä.'):
  (en?'Free endpoints will not snap.':'Vapaan viivan päätä ei kiinnitetä automaattisesti.');
}
document.addEventListener('astral:b12d-change',b12dSync);
b12dSync();

function b9UpdateControls(){
 const selecting=b10Api?.selecting?.()===true,ready=b10Api?.continuing?.()===true&&b10Api?.armed?.()===true,locked=b10Api?.hasLock?.()===true;
 b9MagButton.setAttribute('aria-pressed',String(selecting));
 b9MagButton.textContent=(en?'Magnet: select A':'Magneetti: valitse A')+(selecting?' ✓':'');
 b9ContinueButton.setAttribute('aria-pressed',String(ready));
 b9ContinueButton.textContent=ready?(en?'End continuation':'Lopeta jatko'):(en?'Continue line':'Jatka viivaa');
 b9RadiusRow.hidden=!(selecting||b12dApi?.enabled?.())||(window.AstralChalkboardB8?.isErasing?.()===true);
 b10Select.value=b10Api?.automatic?.()?'auto':'manual';
 b12dSync();
 b9ContinueButton.title=ready?(en?'Tap again to draw freely':'Paina uudelleen palataksesi vapaaseen piirtoon'):(locked?(en?'Point A selected. Continue only when this button is pressed.':'Piste A valittu. Jatko vain painikkeen ollessa päällä.'):(en?'Choose point A first':'Valitse ensin piste A'));
}

/* ASTRAL_B10_UI: automatic and manual continuation live side by side. */
const b10Api=window.AstralChalkboardB10;
const b10Row=document.createElement('div');b10Row.className='b8-size-row';b10Row.id='b10-continuation-mode';
const b10Label=document.createElement('label');b10Label.textContent=en?'After lifting':'Jatkon lukitus';
const b10Select=document.createElement('select');b10Select.id='b10-continuation-choice';
b10Select.setAttribute('aria-label',en?'Continuation after lifting':'Viivan jatkaminen sormen nostamisen jälkeen');
const b10Auto=document.createElement('option');b10Auto.value='auto';b10Auto.textContent=en?'Automatic':'Automaattinen';
const b10Manual=document.createElement('option');b10Manual.value='manual';b10Manual.textContent=en?'Manual':'Manuaalinen';
b10Select.append(b10Auto,b10Manual);
b10Select.style.cssText='flex:1;min-width:110px;max-width:200px;color:#fce8c0;background:#283a52;border:1px solid #af9b78;border-radius:7px;min-height:35px;padding:5px;font-size:12px';
b10Select.value=b10Api?.automatic?.()?'auto':'manual';
b10Select.addEventListener('change',()=>{b10Api?.setAutomatic?.(b10Select.value==='auto');b9UpdateControls();});
b10Row.append(b10Label,b10Select);b9RadiusRow.after(b10Row);

b5EraserTwo.addEventListener('click',()=>{
 if(window.AstralChalkboardB8?.isErasing?.())b9Api?.cancel?.();
 b9UpdateControls();
});
document.addEventListener('astral:b10-change',b9UpdateControls);
b9UpdateControls();


/* ASTRAL_B12_MOBILE_GEOMETRY_PANEL: explicit preview, add and cancel, no passive drawing. */
const b12Api=window.AstralChalkboardB12;
const b12Panel=document.createElement('div');b12Panel.id='b12-geometry-panel';
b12Panel.style.cssText='display:grid;gap:7px;padding:7px;border:1px solid #7284a3;border-radius:9px;background:#101d31;margin-top:5px';
const b12Heading=document.createElement('div');b12Heading.textContent=en?'2D Shapes · select A and B':'2D-muodot · valitse A ja B';b12Heading.style.cssText='font-size:12px;color:#ffe9b5;font-weight:700';
const b12Actions=document.createElement('div');b12Actions.className='b5-actions';
const b12AButton=b5Create(en?'Select A':'Valitse A','b12-select-a',()=>{if(window.AstralChalkboardB8?.isErasing?.())b5EraserTwo.click();b12Api?.select?.('A');b12Refresh();b5DockContent.hidden=true;b5UpdateDock();});
const b12BButton=b5Create(en?'Select B':'Valitse B','b12-select-b',()=>{if(window.AstralChalkboardB8?.isErasing?.())b5EraserTwo.click();b12Api?.select?.('B');b12Refresh();b5DockContent.hidden=true;b5UpdateDock();});
const b12AddButton=b5Create(en?'Add shape':'Lisää muoto','b12-confirm',()=>{b12Api?.confirm?.();b12Refresh();});
const b12CancelButton=b5Create(en?'Cancel':'Peruuta','b12-cancel',()=>{b12Api?.cancel?.();b12Refresh();});
b12Actions.append(b12AButton,b12BButton,b12AddButton,b12CancelButton);
const b12SelectRow=document.createElement('div');b12SelectRow.className='b8-size-row';
const b12ShapeLabel=document.createElement('label');b12ShapeLabel.textContent=en?'Shape':'Muoto';
const b12Select=document.createElement('select');b12Select.id='b12-shape-select';b12Select.style.cssText='flex:1;min-width:100px;color:#fce8c0;background:#283a52;border:1px solid #af9b78;border-radius:7px;min-height:35px;padding:4px';
for(const [value,fi,eng]of [
 ['line','Viiva','Line'],['rectangle','Suorakulmio','Rectangle'],['circle','Ympyrä','Circle'],
 ['triangle','Kolmio','Triangle'],['arc','Kaari','Arc'],['polygon','Monikulmio','Polygon']
]){const option=document.createElement('option');option.value=value;option.textContent=en?eng:fi;b12Select.append(option)}
b12Select.addEventListener('change',()=>{b12Api?.kind?.(b12Select.value);b12Refresh();});
b12SelectRow.append(b12ShapeLabel,b12Select);
const b12CurveRow=document.createElement('div');b12CurveRow.className='b8-size-row';
const b12CurveLabel=document.createElement('label');b12CurveLabel.textContent=en?'Height':'Korkeus';
const b12CurveInput=document.createElement('input');b12CurveInput.type='range';b12CurveInput.min='20';b12CurveInput.max='150';b12CurveInput.step='5';b12CurveInput.value='75';
const b12CurveOut=document.createElement('output');b12CurveOut.textContent='75 %';
b12CurveInput.addEventListener('input',()=>{b12CurveOut.textContent=b12Api?.curve?.(b12CurveInput.value)+' %';});
b12CurveRow.append(b12CurveLabel,b12CurveInput,b12CurveOut);
const b12SidesRow=document.createElement('div');b12SidesRow.className='b8-size-row';
const b12SidesLabel=document.createElement('label');b12SidesLabel.textContent=en?'Sides':'Kulmia';
const b12SidesInput=document.createElement('input');b12SidesInput.type='range';b12SidesInput.min='3';b12SidesInput.max='12';b12SidesInput.step='1';b12SidesInput.value='6';
const b12SidesOut=document.createElement('output');b12SidesOut.textContent='6';
b12SidesInput.addEventListener('input',()=>{b12SidesOut.textContent=String(b12Api?.sides?.(b12SidesInput.value));});
b12SidesRow.append(b12SidesLabel,b12SidesInput,b12SidesOut);
const b12Help=document.createElement('div');b12Help.style.cssText='font-size:11px;color:#c4dadd';
b12Panel.append(b12Heading,b12Actions,b12SelectRow,b12CurveRow,b12SidesRow,b12Help);
b10Row.after(b12Panel);
function b12Refresh(){
 const state=b12Api?.state?.();if(!state)return;
 b12AButton.textContent=state.A?(state.lockA?'A 🔒':'A 🔓'):(en?'Select A':'Valitse A');
 b12BButton.textContent=state.B?(state.lockB?'B 🔒':'B 🔓'):(en?'Select B':'Valitse B');
 b12AButton.setAttribute('aria-pressed',String(state.selecting==='A'));
 b12BButton.setAttribute('aria-pressed',String(state.selecting==='B'));
 b12AddButton.disabled=!state.ready;
 b12CancelButton.textContent=(state.A||state.B||state.selecting)?(en?'Cancel preview':'Peruuta esikatselu'):(state.canCancelLast?(en?'Remove last shape':'Poista viimeisin muoto'):(en?'Cancel':'Peruuta'));
 b12CancelButton.disabled=!(state.A||state.B||state.selecting||state.canCancelLast);
 b12Select.value=state.kind;
 b12CurveRow.hidden=!['triangle','arc'].includes(state.kind);
 b12SidesRow.hidden=state.kind!=='polygon';
 b12Help.textContent=state.selecting?(en?'Only '+state.selecting+' is unlocked. Move near a junction and release to lock; the other anchor stays fixed.':'Vain '+state.selecting+' on vapaa. Etsi liitoskohtaa ja nosta sormi lukitaksesi; toinen ankkuri pysyy kiinni.'):
  (state.A&&state.B?(en?'Both anchors locked. Reselect A or B to release only that point.':'Molemmat ankkurit lukittu. Valitse A tai B uudelleen vapauttaaksesi vain sen pisteen.'):
  (state.canCancelLast?(en?'Remove the last shape to undo its addition.':'Poista viimeisin muoto peruuttaaksesi sen lisäämisen.'):(en?'Choose A and B. Free points or magnetic junctions both work.':'Valitse A ja B. Vapaa piste tai magneettinen liitos käy.')));
}
document.addEventListener('astral:b12-update',b12Refresh);
b12Refresh();

new MutationObserver(syncUI).observe(btn,{attributes:true,attributeFilter:['aria-pressed']});
 stage.addEventListener('click',()=>{syncUI();updateObjects();});
 window.addEventListener('keydown',e=>{if(e.key==='Escape'){toolsPanel.hidden=true;syncUI();}if((e.ctrlKey||e.metaKey)&&e.key==='z'&&active&&!['INPUT','TEXTAREA'].includes(e.target.tagName)){e.preventDefault();e.shiftKey?redoEdit():undoEdit();}});
 new ResizeObserver(()=>{stage.style.setProperty('--dock-height',dock.getBoundingClientRect().height+'px');schedule();}).observe(dock);

/* E2: Non-destructive 2D->3D surface fitting on the selected private object.
   Local edits only; never touches 2D publication or fusion calculation. */
 const fitRow=row();
 const fitAngle=document.createElement('input');
 fitAngle.id='cz-fit-angle';fitAngle.type='range';fitAngle.min='-180';fitAngle.max='180';fitAngle.step='5';fitAngle.value='0';
 fitAngle.style.cssText='width:100%;min-width:65px;flex:1';
 const fitLabel=document.createElement('label');fitLabel.textContent=en?'Surface angle 0°':'Pintakulma 0°';fitLabel.style.cssText='font-size:11px;display:grid;gap:4px;flex:1;min-width:80px';
 fitLabel.append(fitAngle);
 fitAngle.addEventListener('input',()=>{fitLabel.firstChild.textContent=(en?'Surface angle ':'Pintakulma ')+fitAngle.value+'°';});
 const fitButton=button('Sovita pintaan','Fit to surface',()=>fitToSurface());
 fitButton.id='cz-fit-surface';
 fitRow.append(fitLabel,fitButton);
 const fitHint=document.createElement('p');fitHint.textContent=en?'Select a 3D plane, sphere or cylinder above. The private 2D sketch is copied onto its surface; Undo removes the copy. If magnet A is on the selected object, it guides the alignment.':'Valitse yllä 3D-taso, pallo tai sylinteri. Oma 2D-luonnos kopioidaan sen pintaan. Kumoa poistaa kopion. Valitun kohteen magneettipiste A ohjaa kohdistusta.';
 fitHint.style.cssText='font-size:11px;margin:2px 0 8px;opacity:.8';
 toolsPanel.append(fitHint);
 function fitToSurface(){
  const src=window.AstralChalkboard02BO?.getDraft?.();
  if(!Array.isArray(src)||!src.length){paintStatus(en?'Draw in 2D first':'Piirrä ensin 2D-tilassa');return;}
  if(src.length>160||!src.every(a=>Array.isArray(a)&&a.length===5&&a.every(Number.isFinite))){paintStatus(en?'Invalid 2D draft':'2D-luonnos ei kelpaa');return;}
  const targetIndex=selectedObject,target=strokes[targetIndex];
  if(!target||!['plane','sphere','cylinder'].includes(target.shape)){paintStatus(en?'Select a plane, sphere or cylinder':'Valitse 3D-taso, pallo tai sylinteri');return;}
  if(strokes.length>=2048){paintStatus(en?'Object limit reached':'Kohderaja saavutettu');return;}
  const verts=target.points;
  if(!Array.isArray(verts)||verts.length<4)return;
  const center=[0,1,2].map(k=>(Math.min(...verts.map(p=>p[k]))+Math.max(...verts.map(p=>p[k])))/2);
  const sub=(a,b)=>a.map((v,k)=>v-b[k]);
  const add=(a,b)=>a.map((v,k)=>v+b[k]);
  const mul=(a,t)=>a.map(v=>v*t);
  const dot=(a,b)=>a.reduce((z,v,k)=>z+v*b[k],0);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const length=a=>Math.hypot(...a);
  const unit=a=>length(a)>1e-8?mul(a,1/length(a)):null;
  const bounds=[0,1,2].map(k=>Math.max(...verts.map(p=>p[k]))-Math.min(...verts.map(p=>p[k])));
  const angle=Number(fitAngle.value)*Math.PI/180;
  const anchor=(typeof abA!=='undefined' && abA && abA.refs?.some(ref=>ref.si===targetIndex))?abA.point:null;
  let projector;
  if(target.shape==='plane'){
   const right0=unit(sub(verts[1],verts[0])),up0=unit(sub(verts[3],verts[0]));
   if(!right0||!up0||Math.abs(dot(right0,up0))>.15){paintStatus(en?'Invalid plane orientation':'Piirtotason suunta virheellinen');return;}
   const width=length(sub(verts[1],verts[0]))*.94,height=length(sub(verts[3],verts[0]))*.94;
   const right=add(mul(right0,Math.cos(angle)),mul(up0,Math.sin(angle)));
   const up=add(mul(up0,Math.cos(angle)),mul(right0,-Math.sin(angle)));
   const origin=anchor||center;
   projector=(x,y)=>add(origin,add(mul(right,(x/480-.5)*width),mul(up,(.5-y/210)*height)));
  }else if(target.shape==='sphere'){
   const radius=Math.max(...verts.map(q=>length(sub(q,center))));
   let normal=unit(anchor?sub(anchor,center):[0,0,1])||[0,0,1];
   let right=unit(cross(Math.abs(normal[1])>.95?[1,0,0]:[0,1,0],normal))||[1,0,0];
   let up=unit(cross(normal,right))||[0,1,0];
   const rotated=add(mul(right,Math.cos(angle)),mul(up,Math.sin(angle)));
   up=add(mul(up,Math.cos(angle)),mul(right,-Math.sin(angle)));right=rotated;
   projector=(x,y)=>{
    const lon=(x/480-.5)*2.2,lat=(.5-y/210)*1.8;
    return add(center,mul(add(add(mul(normal,Math.cos(lon)*Math.cos(lat)),mul(right,Math.sin(lon)*Math.cos(lat))),mul(up,Math.sin(lat))),radius*1.006));
   };
  }else{
   const radius=Math.max(...verts.map(q=>Math.hypot(q[0]-center[0],q[2]-center[2])));
   if(radius<1e-5||bounds[1]<1e-5)return;
   const n=unit(anchor?[anchor[0]-center[0],0,anchor[2]-center[2]]:[0,0,1])||[0,0,1],r=[n[2],0,-n[0]];
   projector=(x,y)=>{const phi=(x/480-.5)*2.4+angle;return [center[0]+radius*1.006*(n[0]*Math.cos(phi)+r[0]*Math.sin(phi)),center[1]+(.5-y/210)*bounds[1]*.94,center[2]+radius*1.006*(n[2]*Math.cos(phi)+r[2]*Math.sin(phi))];};
  }
  const points=[],edges=[];
  for(const seg of src){
   if(seg[0]<0||seg[0]>480||seg[2]<0||seg[2]>480||seg[1]<0||seg[1]>210||seg[3]<0||seg[3]>210)continue;
   const a=projector(seg[0],seg[1]),b=projector(seg[2],seg[3]);
   if(!a.every(Number.isFinite)||!b.every(Number.isFinite))continue;
   const idx=points.length;points.push(a,b);edges.push([idx,idx+1]);
  }
  if(!edges.length){paintStatus(en?'No usable lines':'Ei sovitettavia viivoja');return;}
  remember();strokes.push({plane:planeId,points,edges,color:ink,width:penWidth,shape:'surface-fit',fitSource:'private-2d',fitTarget:targetIndex,fitAngle:Number(fitAngle.value)});
  selectedObject=strokes.length-1;changed();
  paintStatus((en?'2D copied onto 3D surface: ':'2D kopioitu 3D-pintaan: ')+edges.length+(en?' segments':' viivaa'));
 }




/* B2: reversible, manually synchronized 2D/3D private-draft bridge. */
const BR2_KEY='astral.liitutaulu.bridge2d.backup.v1';
const br2Row=row();
const br2Title=document.createElement('p');
br2Title.textContent=en?'Shared sketch (manual transfer)':'Yhteinen luonnos (siirrä tarvittaessa)';
br2Title.style.cssText='font-size:11px;opacity:.85';
toolsPanel.append(br2Title);
const br2Import=button('2D → 3D','2D → 3D',()=>br2Into3D());
 const br8Quick2D=button('Vie objekti 3D:hen','Send object to 3D',()=>{if(b13c8Into3D()){three.click();syncUI()}});
 br8Quick2D.id='cz-bridge-xyz-2d-quick';twoDock.append(br8Quick2D);
const br2Export=button('3D → 2D','3D → 2D',()=>br2Into2D());
br2Import.id='cz-bridge-2d-to-3d';br2Export.id='cz-bridge-3d-to-2d';
br2Row.append(br2Import,br2Export);
const br2Backup=button('Palauta 2D-varmuuskopio','Restore 2D backup',()=>br2Restore());
br2Backup.id='cz-bridge-restore';row().append(br2Backup);
const br2Label=document.createElement('p');br2Label.id='cz-bridge-status';br2Label.setAttribute('role','status');
br2Label.style.cssText='font-size:11px;opacity:.8;max-width:100%';
br2Label.textContent=en?'Transfers are manual; the original is retained.':'Siirrot tehdään erikseen, alkuperäinen säilyy.';
toolsPanel.append(br2Label);
function br2Say(fi,english){br2Label.textContent=en?english:fi;paintStatus(en?english:fi);}
const br2Valid=a=>Array.isArray(a)&&a.length===5&&a.every(Number.isFinite)&&
a[0]>=0&&a[0]<=480&&a[2]>=0&&a[2]<=480&&a[1]>=0&&a[1]<=210&&
a[3]>=0&&a[3]<=210&&a[4]>0&&a[4]<=10;
/* ASTRAL_B13C8_BIDIRECTIONAL_XYZ_OBJECT_TRANSFER:
   linked object identity, true world-space Z, preserved role locks, no silent
   overwrite if the source changed on the other canvas. */
const b13c8API=window.AstralXYZBridgeB13C8;
const b13c8SourceBox=document.createElement('div');
b13c8SourceBox.style.cssText='display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin:5px 0';
const b13c8SourceSelect=document.createElement('select');
b13c8SourceSelect.id='cz-bridge-xyz-source';
b13c8SourceSelect.style.cssText='flex:1 1 145px;min-width:105px;min-height:38px;max-width:100%;border:1px solid #a1b8b7;border-radius:6px;background:#243b55;color:#fff0d4';
b13c8SourceSelect.setAttribute('aria-label',en?'Choose 2D object to transfer':'Valitse siirrettävä 2D-objekti');
const b13c8SourceRefresh=button('Päivitä kohteet','Refresh objects',()=>b13c8List());
b13c8SourceRefresh.id='cz-bridge-xyz-refresh';
b13c8SourceBox.append(b13c8SourceSelect,b13c8SourceRefresh);
br2Title.after(b13c8SourceBox);
const b13c8Info=document.createElement('p');
b13c8Info.id='cz-bridge-xyz-status';b13c8Info.setAttribute('role','status');
b13c8Info.style.cssText='font-size:11px;margin:3px 0;color:#c9eee3';
br2Row.after(b13c8Info);
function b13c8Message(fi,english){b13c8Info.textContent=en?english:fi;br2Say(fi,english)}
function b13c8List(){
 const previous=b13c8SourceSelect.value,records=window.AstralChalkboardXYZ2D?.objects?.()||[];
 b13c8SourceSelect.replaceChildren();
 for(const rec of records.filter(x=>x&&typeof x.id==='string'&&x.count>0)){
  const option=document.createElement('option');option.value=rec.id;
  option.textContent=(rec.kind==='point'?(en?'Point':'Piste'):rec.kind==='stroke'?(en?'Line':'Viiva'):rec.kind)+
    ' · '+(en?'object ':'objekti ')+rec.id.split(':').at(-1)+' ('+rec.count+')';
  b13c8SourceSelect.append(option);
 }
 if(records.some(x=>x.id===previous))b13c8SourceSelect.value=previous;
 else if(b13c8SourceSelect.options.length)b13c8SourceSelect.value=b13c8SourceSelect.options[b13c8SourceSelect.options.length-1].value;
 const bridge=window.AstralChalkboardXYZBridge2D?.snapshot?.();
 if(bridge&&records.length===1&&b13c8SourceSelect.options.length===1)b13c8SourceSelect.value=records[0].id;
 return records;
}
function b13c8Into3D(options={}){
 if(!b13c8API||!window.AstralChalkboardXYZ2D){b13c8Message('XYZ-siirto ei ole käytettävissä','XYZ transfer unavailable');return false}
 const draft=window.AstralChalkboard02BO?.getDraft?.(),records=b13c8List();
 if(!Array.isArray(draft)||!draft.length||!records.length){b13c8Message('Piirrä ensin 2D-objekti','Draw a 2D object first');return false}
 const selected=records.find(r=>r.id===b13c8SourceSelect.value)||records[0];
 const exported=window.AstralChalkboardXYZBridge2D?.snapshot?.();
 const compatible=exported&&exported.compatible&&records.length===1&&selected.count===draft.length;
 if(exported&&!exported.compatible&&records.length===1&&selected.count===draft.length){
  b13c8Message('2D-viivojen rakenne muuttui – valitse uusi objekti tai palauta alkuperäinen','2D topology changed: choose a new object or restore');return false;
 }
 let idx=-1,item=null,sourceLink=null;
 if(compatible){
  const packet=exported.packet,original=strokes.findIndex(s=>s._b13cUID===packet.sourceUid);
  const lifted=b13c8API.lift(packet,draft);
  if(!lifted.ok){
   b13c8Message('XYZ-palautus estetty: '+lifted.reason,'XYZ reconstruction prevented: '+lifted.reason);return false;
  }
  idx=original;
  if(idx>=0&&!b13c8API.compareSource(packet,strokes[idx])){
   b13c8Message('3D-alkuperäistä on muutettu – säilytä molemmat, ratkaise ristiriita ensin','3D source changed – preserve both and resolve conflict');return false;
  }
  if(idx<0&&strokes.length>=2048){b13c8Message('3D-kohderaja saavutettu','3D object limit reached');return false}
  const existing=idx>=0?strokes[idx]:null;
  if(!options.silent&&existing&&!lifted.unchanged&&!confirm(en?
   'Apply edited 2D projection to this 3D object? Undo restores previous geometry.':
   'Päivitetäänkö sama 3D-objekti 2D-muutosten mukaan? Kumoa palauttaa edellisen?'))return false;
  item=existing?{...existing}:{
   plane:planes[planes.length-1].id,color:packet.sourceColor||ink,width:packet.sourceWidth||penWidth,
   shape:packet.sourceKind||'bridge-2d',_b13cUID:packet.sourceUid
  };
  item.points=lifted.points;item.edges=lifted.edges;
  item._b13cUID=packet.sourceUid;
  item._b13c8Link={version:1,sourceUid:packet.sourceUid,source2DId:selected.id,
   cameraProjected:true,depthPreserved:true,edited:!lifted.unchanged};
  item._b13c6={version:1,objectId:packet.sourceUid,unlocked:Array.isArray(packet.pointLocks)?packet.pointLocks.slice():[]};
  const unlocked=selected.anchors.filter(a=>a.locked===false).map(a=>a.role);
  item._b13c7={version:1,objectId:packet.sourceUid,unlockedRoles:unlocked,
   anchors:packet.anchors||[]};
  if(!lifted.unchanged&&item._b13cLink){
   // Preserve parametric A/B anchors while retaining edited per-vertex offsets.
   const params=item._b13cLink,alpha=b13cResolve(params.A),beta=b13cResolve(params.B);
   const canonical=alpha&&beta?b13c5Compute(params.kind,alpha,beta,params.adjust):null;
   if(canonical?.points.length===item.points.length){
    item._b13c8Offsets=item.points.map((p,i)=>p.map((v,k)=>+(v-canonical.points[i][k]).toFixed(7)));
   }else{
    b13c8Message('Muodon parametrinen liitos ei täsmää – alkuperäinen 3D säästettiin','Parametric source mismatch – original preserved');
    return false;
   }
  }
  sourceLink='xyz-roundtrip';
 }else{
  const subset=draft.slice(selected.start,selected.start+selected.count);
  if(subset.length<1||subset.length>160||!subset.every(b13c8API.validSegment)){
   b13c8Message('Valittu 2D-objekti on liian suuri tai virheellinen','Invalid/oversized 2D object');return false;
  }
  idx=strokes.findIndex(s=>s._b13c8Link?.source2DId===selected.id);
  const previous=idx>=0?strokes[idx]:null;
  if(previous&&previous._b13c8Link?.geometryHash&&
   JSON.stringify({points:previous.points,edges:previous.edges})!==previous._b13c8Link.geometryHash){
   b13c8Message('3D-kohdetta muokattiin erikseen – automaattinen ylikirjoitus estettiin','3D object independently edited – overwrite blocked');return false;
  }
  if(previous&&!options.silent&&!confirm(en?
   'Update this linked 3D object from its 2D source?':'Päivitetäänkö linkitetty 3D-objekti 2D-lähteestä?'))return false;
  if(!previous&&strokes.length>=2048){b13c8Message('3D-kohderaja saavutettu','3D object limit reached');return false}
  const p=activePlane(),basis=b13c8API.basisFromAngles(p.yaw,p.pitch);
  const origin=previous?.bridgeOrigin||[0,0,(p.id%25)*.003];
  const geometry=b13c8API.from2D(subset,selected.anchors,basis,origin);
  if(!geometry){b13c8Message('XYZ-geometrian muodostaminen epäonnistui','Could not build XYZ geometry');return false}
  item={plane:p.id,...geometry,color:previous?.color||ink,width:previous?.width||penWidth,
   shape:'bridge-2d',bridgeType:'planar-2d',bridgeOrigin:origin.slice(),
   bridgeVersion:3,_b13cUID:previous?b13cUID(previous):undefined};
  if(!item._b13cUID)b13cUID(item);
  const sourceUid=item._b13cUID;
  item._b13c7={version:1,objectId:sourceUid,unlockedRoles:
   selected.anchors.filter(a=>a.locked===false).map(a=>a.role)};
  item._b13c6={version:1,objectId:sourceUid,unlocked:[]};
  item._b13c8Link={version:1,source2DId:selected.id,sourceUid,depthPreserved:true};
  sourceLink='new-2d-linked';
 }
 remember();
 if(idx>=0)strokes[idx]=item;else{idx=strokes.length;strokes.push(item)}
 b13c7Attach(item);
 if(sourceLink==='new-2d-linked')item._b13c8Link.geometryHash=JSON.stringify({points:item.points,edges:item.edges});
 selectedObject=idx;
 changed();b13c6Focus(item,0);
 b13c8Message(sourceLink==='xyz-roundtrip'?
  'Sama XYZ-objekti päivitetty: syvyys ja lukitukset säilyivät.':
  '2D-objekti siirretty linkitetyksi 3D-kohteeksi (XYZ säilyy).',
  sourceLink==='xyz-roundtrip'?'Same XYZ object updated with depth and locks intact.':
  '2D object linked into 3D with XYZ preserved.');
 return true;
}
window.AstralB13C8BridgeStatus=()=>Object.freeze({
 enabled:true,selected2D:b13c8SourceSelect.value,linked3D:strokes.filter(o=>o._b13c8Link).length,
 bridge2D:window.AstralChalkboardXYZBridge2D?.snapshot?.()?.packet?.sourceUid||null
});

function br2Into3D(options={}){
 return b13c8Into3D(options);
 const source=window.AstralChalkboard02BO?.getDraft?.();
 if(!Array.isArray(source)||!source.length){br2Say('Piirrä ensin 2D-tilassa','Draw in 2D first');return;}
 if(source.length>160||!source.every(br2Valid)){br2Say('2D-luonnoksen rajat ylittyvät','Invalid 2D draft');return;}
 let idx=selectedObject>=0&&strokes[selectedObject]?.bridgeType==='planar-2d'?selectedObject:strokes.findIndex(s=>s.bridgeType==='planar-2d');
 const previous=idx>=0?strokes[idx]:null;
 if(!previous&&strokes.length>=2048){br2Say('3D-kohderaja saavutettu','3D object limit reached');return;}
 if(previous&&!options.silent&&!confirm(en?'Update existing linked 3D object? Undo keeps its previous form.':'Päivitetäänkö olemassa oleva 3D-kohde? Kumoa palauttaa sen edellisen muodon.'))return;
 const p=activePlane(),a=p.yaw,b=p.pitch;
 const right=[Math.cos(a),0,Math.sin(a)],up=[Math.sin(a)*Math.sin(b),Math.cos(b),-Math.cos(a)*Math.sin(b)];
 const origin=previous&&Array.isArray(previous.bridgeOrigin)?previous.bridgeOrigin:[0,0,(p.id%25)*.003];
 const world=(x,y)=>origin.map((v,k)=>+(v+(x/480-.5)*2.1*right[k]+(.5-y/210)*.92*up[k]).toFixed(5));
 const points=[],edges=[];
 for(const seg of source){const n=points.length;points.push(world(seg[0],seg[1]),world(seg[2],seg[3]));edges.push([n,n+1]);}
 const item={plane:p.id,points,edges,color:ink,width:penWidth,shape:'bridge-2d',bridgeType:'planar-2d',bridgeOrigin:origin.slice(),bridgeVersion:2};
 remember();if(previous)strokes[idx]=item;else{idx=strokes.length;strokes.push(item);}
 selectedObject=idx;changed();
 br2Say('2D siirretty muokattavaksi 3D-kohteeksi: '+edges.length+' viivaa','2D linked to editable 3D object: '+edges.length+' lines');
 return true;
}
function br2Into2D(options={}){
 const obj=strokes[Number.isInteger(options.targetIndex)?options.targetIndex:selectedObject];
 if(!obj||!Array.isArray(obj.points)||obj.points.length<2){br2Say('Valitse ensin 3D-kohde','Select a 3D object first');return;}
 const edges=Array.isArray(obj.edges)&&obj.edges.length?obj.edges:obj.points.slice(1).map((_,i)=>[i,i+1]);
 if(!edges.length||edges.length>160||!edges.every(a=>Array.isArray(a)&&a.length===2&&a.every(n=>Number.isInteger(n)&&n>=0&&n<obj.points.length))){br2Say('Liikaa viivoja tai virheellinen 3D-kohde (enintään 160)','Invalid 3D edges (max 160)');return;}
 const coords=edges.map(e=>e.map(i=>projectEndpoint(obj.points[i]))),all=coords.flat();
 if(!all.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.y))){br2Say('Projektio epäonnistui','Projection failed');return;}
 const minX=Math.min(...all.map(a=>a.x)),maxX=Math.max(...all.map(a=>a.x)),minY=Math.min(...all.map(a=>a.y)),maxY=Math.max(...all.map(a=>a.y));
 const scale=Math.min(440/Math.max(maxX-minX,.01),174/Math.max(maxY-minY,.01)),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
 const width=Math.max(.5,Math.min(10,Number(obj.width)>1?obj.width:2));
 const lines=coords.map(([a,b])=>[240+(a.x-cx)*scale,105+(a.y-cy)*scale,240+(b.x-cx)*scale,105+(b.y-cy)*scale,width].map(x=>+x.toFixed(3)));
 if(!lines.every(br2Valid)){br2Say('Kuva ei mahdu 2D-alueelle','Projection outside 2D area');return;}
 b13cUID(obj);b13c7Attach(obj);
 const xyzPacket=b13c8API.create(obj,edges,lines,projectEndpoint,b13c8API.basisFromAngles(yaw,pitch),scale);
 if(!xyzPacket){b13c8Message('XYZ-näkymää ei voitu muodostaa – alkuperäinen säilyi','Cannot form XYZ projection – original kept');return false;}
 const api=window.AstralChalkboard02BO,old=api?.getDraft?.();
 if(!Array.isArray(old)||!api?.restoreDraft){br2Say('2D-luonnos ei ole käytettävissä','2D draft unavailable');return;}
 if(old.length&&!options.silent&&!confirm(en?'Replace existing 2D draft with the selected 3D view? A backup is saved.':'Korvataanko 2D-luonnos valitun 3D-kohteen näkymällä? Varmuuskopio tallennetaan.'))return;
 if(!options.silent){try{localStorage.setItem(BR2_KEY,JSON.stringify({version:1,when:Date.now(),segments:old,xyzBridge:window.AstralChalkboardXYZBridge2D?.snapshot?.()?.packet||null}));}
 catch(_){br2Say('Varmuuskopiointi epäonnistui – siirtoa ei tehty','Backup failed – no transfer');return;}}
 try{api.restoreDraft(lines);}catch(_){br2Say('2D-siirto epäonnistui','2D transfer failed');return false;}
 if(!window.AstralChalkboardXYZBridge2D?.bind?.(xyzPacket)){
  try{api.restoreDraft(old);}catch(_){}
  b13c8Message('XYZ-sidoksen tallennus epäonnistui; aiempi 2D palautettiin','XYZ link save failed; original 2D restored');return false;
 }
 br2Label.textContent=en?'3D camera view is editable in 2D; 3D original retained.':'3D-näkymä siirrettiin 2D-muokattavaksi; 3D-alkuperäinen säilyi.';
 if(!options.silent){toolsPanel.hidden=true;two.click();syncUI();}
 return true;
}
function br2Restore(){
 let data;try{data=JSON.parse(localStorage.getItem(BR2_KEY)||'null');}catch(_){}
 const api=window.AstralChalkboard02BO;
 if(!data||data.version!==1||!Array.isArray(data.segments)||!api?.restoreDraft){br2Say('2D-varmuuskopiota ei löytynyt','2D backup not found');return;}
 if(!confirm(en?'Restore previous 2D draft over the current one?':'Palautetaanko aiempi 2D-luonnos nykyisen tilalle?'))return;
 try{api.restoreDraft(data.segments);window.AstralChalkboardXYZBridge2D?.restore?.(data.xyzBridge||null);br2Say('Aiempi 2D-luonnos palautettu','Previous 2D draft restored');}
 catch(_){br2Say('Palautus epäonnistui','Restore failed');}
}

/* Astral B3: opt-in synchronized local geometry mirror on view changes.
   Non-destructive. Conflicts never overwrite drafts without a choice. */
const BR3_KEY='astral.liitutaulu.shared.bridge.v1';
const BR3_BACKUP='astral.liitutaulu.shared.firstbackup.v1';
let br3Enabled=false,br3Last2D=null,br3Last3D=null,br3Revision=0,br3Conflict=false;
function br3Index(){return strokes.findIndex(s=>s&&s.bridgeType==='planar-2d');}
function br3Two(){
 const value=window.AstralChalkboard02BO?.getDraft?.();
 return Array.isArray(value)?JSON.stringify(value):null;
}
function br3Three(){
 const idx=br3Index(),o=strokes[idx];
 return idx<0?null:JSON.stringify({points:o.points,edges:o.edges,plane:o.plane,color:o.color,width:o.width,shape:o.shape});
}
function br3Save(){
 try{localStorage.setItem(BR3_KEY,JSON.stringify({version:1,enabled:br3Enabled,last2D:br3Last2D,last3D:br3Last3D,revision:br3Revision}));return true;}
 catch(_){return false;}
}
function br3Capture(){
 br3Last2D=br3Two();br3Last3D=br3Three();
 if(br3Last2D===null||br3Last3D===null)return false;
 br3Revision++;
 return br3Save();
}
const br3Row=row(),br3Switch=button('Yhdistä 2D ja 3D','Link 2D and 3D',()=>br3Toggle());
br3Switch.id='cz-bridge-shared';br3Row.append(br3Switch);
const br3Hint=document.createElement('p');br3Hint.id='cz-bridge-shared-status';br3Hint.setAttribute('role','status');
br3Hint.style.cssText='font-size:11px;margin:3px 0 8px;opacity:.85';
toolsPanel.append(br3Hint);
const br3Choices=row();
br3Choices.hidden=true;
const br3Take2=button('Säilytä 2D','Keep 2D',()=>br3Resolve('2d'));
const br3Take3=button('Säilytä 3D','Keep 3D',()=>br3Resolve('3d'));
br3Choices.append(br3Take2,br3Take3);
function br3Message(fi,english){br3Hint.textContent=en?english:fi;}
function br3Draw(){
 br3Switch.textContent=en?(br3Enabled?'Linked 2D/3D ✓':'Link 2D and 3D'):(br3Enabled?'2D/3D yhdistetty ✓':'Yhdistä 2D ja 3D');
 br3Switch.setAttribute('aria-pressed',String(br3Enabled));
 br3Choices.hidden=!br3Conflict;
 if(!br3Conflict)br3Message(br3Enabled?'Yhdistetty: synkronoi näkymää vaihtaessa.':'Erilliset luonnokset: yhdistä halutessasi.',br3Enabled?'Linked: changes synchronize when switching views.':'Separate drafts: link when ready.');
}
function br3Toggle(){
 if(br3Enabled){br3Enabled=false;br3Conflict=false;br3Save();br3Draw();return;}
 const orig=br3Two();
 if(orig===null){br3Message('2D-luonnos ei ole käytettävissä','2D draft unavailable');return;}
 if(br3Index()<0){
  if(orig==='[]'){br3Message('Piirrä ensin 2D-tilassa tai tee siirto 2D → 3D','Draw in 2D first or transfer 2D → 3D');return;}
  if(!confirm(en?'Create a linked 3D copy of the current 2D sketch? Other 3D objects remain.':'Luodaanko nykyisestä 2D-piirroksesta yhdistetty 3D-kopio? Muut 3D-kohteet säilyvät.'))return;
  if(!br2Into3D({silent:true})){br3Message('Yhdistäminen epäonnistui','Linking failed');return;}
 }else if(orig==='[]'){
  if(!confirm(en?'Use the linked 3D object to initialize the empty 2D sketch?':'Luodaanko tyhjään 2D-tilaan piirros yhdistetystä 3D-kohteesta?'))return;
  if(!br2Into2D({silent:true,targetIndex:br3Index()})){br3Message('3D-siirto epäonnistui','3D transfer failed');return;}
 }else{
  if(!confirm(en?'Start the link from the current 2D sketch? The existing linked 3D object will be updated (Undo is available).':'Aloitetaanko yhdistäminen nykyisestä 2D-piirroksesta? Yhdistetty 3D-kohde päivitetään (Kumoa käytettävissä).'))return;
  if(!br2Into3D({silent:true})){br3Message('Yhdistäminen epäonnistui','Linking failed');return;}
 }
 try{
  if(localStorage.getItem(BR3_BACKUP)===null)localStorage.setItem(BR3_BACKUP,JSON.stringify({version:1,timestamp:Date.now(),draft:JSON.parse(orig)}));
 }catch(_){br3Message('Varmuuskopiointi epäonnistui – yhdistämistä ei kytketty','Backup failed; link was not enabled');return;}
 br3Enabled=true;br3Conflict=false;
 if(!br3Capture()){br3Enabled=false;br3Message('Yhteistä mallia ei voitu tallentaa','Could not save shared model');return;}
 br3Draw();
}
function br3Resolve(source){
 if(!br3Enabled||!br3Conflict)return;
 const idx=br3Index();
 if(idx<0){br3Message('Yhdistettyä 3D-kohdetta ei löydy','Linked 3D object is missing');return;}
 const ok=source==='2d'?br2Into3D({silent:true}):br2Into2D({silent:true,targetIndex:idx});
 if(!ok){br3Message('Ristiriidan ratkaisu epäonnistui','Could not resolve conflict');return;}
 br3Conflict=false;
 if(!br3Capture())br3Message('Tallennus epäonnistui','Save failed');
 else br3Draw();
}
function br3Reconcile(direction){
 if(!br3Enabled||br3Conflict)return;
 const a=br3Two(),b=br3Three();
 if(a===null||b===null){br3Message('Yhteys puuttuu: luonnoksia ei korvattu','Link missing: drafts preserved');return;}
 if(br3Last2D===null||br3Last3D===null){br3Message('Synkronoinnin lähtötila puuttuu','Sync baseline missing');return;}
 const twoChanged=a!==br3Last2D,threeChanged=b!==br3Last3D;
 if(twoChanged&&threeChanged){
  br3Conflict=true;br3Choices.hidden=false;
  br3Message('Molempia muokattu: valitse Säilytä 2D tai Säilytä 3D.','Both versions changed: choose Keep 2D or Keep 3D.');
  return;
 }
 if(direction==='3d'&&twoChanged){
  if(br2Into3D({silent:true})&&br3Capture())br3Message('2D-muutos siirretty 3D-kohteeseen','2D changes synced into 3D');
 }else if(direction==='2d'&&threeChanged){
  const idx=br3Index();
  if(br2Into2D({silent:true,targetIndex:idx})&&br3Capture())br3Message('3D-muutos siirretty 2D-piirrokseen','3D changes synced into 2D');
 }else if(!twoChanged&&!threeChanged)br3Message('Piirrokset ovat ajan tasalla','Sketches are synchronized');
}
try{
 const d=JSON.parse(localStorage.getItem(BR3_KEY)||'null');
 if(d?.version===1&&d.enabled===true&&typeof d.last2D==='string'&&typeof d.last3D==='string'&&Number.isSafeInteger(d.revision)){
  br3Enabled=true;br3Last2D=d.last2D;br3Last3D=d.last3D;br3Revision=d.revision;
 }
}catch(_){}
br3Draw();
btn.addEventListener('click',()=>queueMicrotask(()=>br3Reconcile('3d')));
two.addEventListener('click',()=>queueMicrotask(()=>br3Reconcile('2d')));


/* B4: a clear command pauses B3 syncing so the erased sketch stays erased. */
document.addEventListener('astral:b4-clear2d',()=>{
 if(br3Enabled){br3Enabled=false;br3Conflict=false;br3Save();br3Draw();}
 br3Message('2D-kangas puhdistettu. Yhdistä näkymät uudelleen halutessasi.','2D canvas cleared. Link views again when ready.');
});


document.addEventListener('astral:b5-empty2d',()=>{
 if(br3Enabled){br3Enabled=false;br3Conflict=false;br3Save();br3Draw();}
 br3Message('2D-pyyhekumi tyhjensi luonnoksen. Yhdistä tarvittaessa uudelleen.','2D eraser cleared the sketch. Link views again when ready.');
});

/* AB magnet: live 02CZ 3D closure integration; C1/B7 point/edge rules. */
 const AB=window.AstralMagnetABGeometry;
 if(!AB)throw Error('Astral A–B geometry not loaded');
 const abStyle=document.createElement('style');
 abStyle.textContent='#astral-ab-panel{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:2px 4px;background:#112c45;border:1px solid #9bded2;border-radius:8px;color:#e6fcef;font-size:11px}#astral-ab-panel[hidden]{display:none!important}#astral-ab-panel button{flex:1 1 75px;min-height:34px;font-size:12px;padding:3px;background:#25465b;color:#fff;border:1px solid #8fb8c0;border-radius:6px}#astral-ab-status{flex:1 1 100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;min-width:0}#astral-ab-overlay{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:16}#astral-ab-overlay[hidden]{display:none!important}';
 document.head.append(abStyle);
 const abPanel=document.createElement('div');abPanel.id='astral-ab-panel';abPanel.hidden=true;
 const abStatus=document.createElement('span');abStatus.id='astral-ab-status';abStatus.setAttribute('role','status');abStatus.setAttribute('aria-live','polite');
 abPanel.append(abStatus);
 const abButton=(label,aria,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',aria);b.title=aria;b.addEventListener('click',fn);abPanel.append(b);return b;};
 let abA=null,abLastB=null,abHits=[],abHitIndex=0,abPreview=null,abModeLabel='',abPair=null,abHadPinch=false,abLastDistance=0,abRouteMode=false;
 const abContacts=new Map();
 const abOverlay=document.createElementNS('http://www.w3.org/2000/svg','svg');abOverlay.id='astral-ab-overlay';abOverlay.hidden=true;abOverlay.setAttribute('aria-hidden','true');wrap.append(abOverlay);
 function abRefresh(){
  b13cRouteButton.textContent=abRouteMode?(en?'Finish route mode':'Lopeta reittitila'):(en?'Geometry magnet':'Reittimagneetti');
  b13cRouteButton.setAttribute('aria-pressed',String(abRouteMode));
  abPanel.hidden=!abRouteMode;
  if(!abRouteMode||!active){abOverlay.hidden=true;return;}
  abOverlay.hidden=false;
  abStatus.textContent=abA?(abPreview?(en?'Route ready · confirm below':'Reitti löytyi · vahvista alla'):(en?'A fixed · choose route end':'A lukittu · valitse reitin loppu')):(en?'Select geometry route start':'Valitse reitin alkupiste');
  const r=wrap.getBoundingClientRect();if(r.width<1||r.height<1)return;
  abOverlay.setAttribute('viewBox','0 0 '+r.width+' '+r.height);abOverlay.replaceChildren();
  const ns='http://www.w3.org/2000/svg';
  function loc(q){const p=projectEndpoint(q);return [p.x-r.left,p.y-r.top];}
  function dot(q,color,size){if(!q)return;const [x,y]=loc(q);if(!Number.isFinite(x+y))return;const c=document.createElementNS(ns,'circle');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',size);c.setAttribute('stroke','#061a22');c.setAttribute('stroke-width','2');c.setAttribute('fill',color);abOverlay.append(c);}
  if(abA&&abPreview){let route=AB.route(strokes,abA,abPreview);if(route&&route.points.length>=2){
   const poly=document.createElementNS(ns,'polyline');poly.setAttribute('points',route.points.slice(0,1200).map(q=>loc(q).join(',')).join(' '));poly.setAttribute('fill','none');poly.setAttribute('stroke','#89ffcf');poly.setAttribute('stroke-width','2.7');poly.setAttribute('stroke-dasharray','6 5');abOverlay.append(poly);
  }}
  dot(abA?.point,'#ffe37a',7);dot(abPreview?.point,'#6affd2',5);
 }
 function abClear(){abA=null;abLastB=null;abHits=[];abPreview=null;abModeLabel='';abRefresh();}
 function abToggleRoute(){
  abRouteMode=!abRouteMode;
  abContacts.clear();abPair=null;abHadPinch=false;abPreview=null;
  if(abRouteMode){
   // Turn off standard A/B selection and line continuation without committing a stroke.
   drawing=null;resumeAnchor=null;pointers.clear();twoGesture=false;
   if(b13cTarget&&b13cAnchors[b13cTarget]&&!b13cAnchors[b13cTarget].missing)b13cAnchors[b13cTarget].locked=true;
   b13cTarget=null;b13Selecting=false;magnetOn=false;b13Candidate=null;
   b13ContinueActive=false;b13Armed=false;
   if(drawMode!=='draw'){drawMode='draw';turn.textContent=en?'Rotate':'Käännä';turn.setAttribute('aria-pressed','false');rotateChanged=false;}
   b13SyncUI();b13cSyncUI();b13cJoinButton.disabled=true;
   paintStatus(en?'Geometry route mode · select two points · confirm':'Reittimagneetti · valitse kaksi pistettä · vahvista');
  }else{abClear();b13cSyncUI();}
  abRefresh();
 }
 abButton('A×',en?'Release A':'Vapauta A-piste',abClear);
 abButton('B→A',en?'Continue from B':'Jatka B-pisteestä',()=>{if(abLastB){abA=abLastB;abLastB=null;abHits=[abA];abHitIndex=0;abPreview=null;abModeLabel='';abRefresh()}});
 abButton('↻',en?'Next magnet candidate':'Vaihda lähellä oleva magneettipiste',()=>{if(abHits.length>1){abHitIndex=(abHitIndex+1)%abHits.length;abA=abHits[abHitIndex];abRefresh()}});
 abButton(en?'Confirm route':'Yhdistä reitti',en?'Create the previewed geometry path':'Luo esikatseltu geometrian mukainen reitti',()=>{if(abRouteMode&&abPreview)abCommit(abPreview);else abRefresh()});
 threeDock.append(abPanel);
 const abSnap=e=>AB.pick(strokes,{x:e.clientX,y:e.clientY},projectEndpoint,point=>worldPoint({clientX:point.x,clientY:point.y}),e.pointerType==='touch'?28:20);
 const abPtDist=(a,b)=>Math.hypot(...a.point.map((n,i)=>n-b.point[i]));
 function abCommit(B){
  if(!abA||!B||abPtDist(abA,B)<1e-5){abModeLabel=en?'select another point':'valitse eri piste';abRefresh();return false;}
  if(strokes.length>=2048){paintStatus(en?'Object limit reached':'Kohderaja saavutettu');return false;}
  const routed=AB.route(strokes,abA,B);if(!routed||routed.points.length<2)return false;
  stopStroke();resumeAnchor=null;
  const record={plane:planeId,points:routed.points.map(q=>q.slice()),shape:'magnet',color:ink,width:penWidth,
   magnet:{version:1,auto:true,route:routed.mode,source:routed.shape||null,a:abA.point.slice(),b:B.point.slice()}};
  remember();strokes.push(record);selectedObject=strokes.length-1;localSave();updateObjects();buildGeometry();schedule();
  abLastB=B;abPreview=null;abModeLabel=routed.mode==='shape'?(en?'shape path':'muodon reitti'):(en?'straight 3D':'suora 3D');
  abRefresh();return true;
 }
 function abPickEnd(e){const hits=abSnap(e);return hits[0]||null;}
 const abMousePos=e=>({x:e.clientX,y:e.clientY});
 function abConsume(e){if(!abRouteMode||!active)return false;if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();return true;}
 canvas.addEventListener('pointerdown',e=>{
  if(!abConsume(e))return;
  if(e.pointerType==='mouse'&&e.button!==0)return;
  try{canvas.setPointerCapture(e.pointerId)}catch{}
  abContacts.set(e.pointerId,abMousePos(e));
  if(abContacts.size===1){abHadPinch=false;abPair={start:abMousePos(e),pointerId:e.pointerId,startHits:abA?[]:abSnap(e)};}
  else {abHadPinch=true;abPair=null;abPreview=null;}
  if(abContacts.size===2){const p=[...abContacts.values()];abLastDistance=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}
  abRefresh();
 },true);
 canvas.addEventListener('pointermove',e=>{
  if(!abConsume(e))return;if(!abContacts.has(e.pointerId))return;
  const old=abContacts.get(e.pointerId);abContacts.set(e.pointerId,abMousePos(e));
  if(abContacts.size>=2){
   const p=[...abContacts.values()];if(p.length===2){
    const nextDist=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
    const dx=(e.clientX-old.x)*.5,dy=(e.clientY-old.y)*.5;
    if(Math.abs(dx)+Math.abs(dy)>.1){yaw=cameraTravelActive?yaw+dx*.012:Math.max(-1.8,Math.min(1.8,yaw+dx*.012));pitch=Math.max(-1.15,Math.min(1.15,pitch+dy*.009));rotateChanged=true;cameraSyncFocus();}
    if(abLastDistance>0)zoom=Math.max(.65,Math.min(2.4,zoom*nextDist/abLastDistance));abLastDistance=nextDist;
   }
   schedule();abRefresh();return;
  }
  if(abHadPinch)return;
  if(abA){abPreview={kind:'free',point:worldPoint(e),refs:[]};abRefresh();}
 },true);
 function abEnd(e,cancelled){
  if(!abConsume(e))return;if(!abContacts.has(e.pointerId))return;
  abContacts.delete(e.pointerId);
  if(abContacts.size>=1)return;
  const wasPinch=abHadPinch;abHadPinch=false;abLastDistance=0;const gesture=abPair;abPair=null;
  if(rotateChanged){if(!planeLocked)newPlane();rotateChanged=false;}
  if(wasPinch||cancelled||!gesture){abPreview=null;abRefresh();return;}
  const movement=Math.hypot(e.clientX-gesture.start.x,e.clientY-gesture.start.y);
  if(!abA){
   abHits=gesture.startHits.length?gesture.startHits:abSnap(e);abHitIndex=0;abA=abHits[0]||null;
   if(movement>14){const B=abPickEnd(e);if(B)abPreview=B;}
  }else{const B=abPickEnd(e);if(B)abPreview=B;}
  abRefresh();
 }
 canvas.addEventListener('pointerup',e=>abEnd(e,false),true);
 canvas.addEventListener('pointercancel',e=>abEnd(e,true),true);
 canvas.addEventListener('lostpointercapture',e=>abEnd(e,true),true);
 magnetButton.addEventListener('click',()=>{
  // The standard endpoint magnet and route magnet are mutually exclusive.
  if(abRouteMode){abRouteMode=false;abContacts.clear();abClear();}
  if(magnetOn){resumeAnchor=null;gyroEnabled=false;gyro.setAttribute('aria-pressed','false');}
  abRefresh();
 });
 const abObserve=new MutationObserver(()=>{if(btn.getAttribute('aria-pressed')!=='true'){abRouteMode=false;abOverlay.hidden=true;abPanel.hidden=true;abContacts.clear();abA=null;}else abRefresh();});
 abObserve.observe(btn,{attributes:true,attributeFilter:['aria-pressed']});
 for(const b of [zoomOut,zoomIn,reset,turn,undo,redo,addPlane,clearDraft])b?.addEventListener('click',()=>{if(b===turn||b===undo||b===redo||b===clearDraft||b===addPlane)abClear();else abRefresh()});
 window.addEventListener('resize',abRefresh);
 window.AstralMagnetABStatus=()=>Object.freeze({enabled:!!(active&&abRouteMode),a:abA?.point.slice()||null,lastB:abLastB?.point.slice()||null,branchCount:strokes.filter(s=>s.shape==='magnet').length,route:abModeLabel});
window.AstralMagnetB13C4=Object.freeze({routeEnabled:()=>abRouteMode,routePreview:()=>abPreview?.point.slice()||null,routeConfirm:()=>abRouteMode&&!!abPreview&&abCommit(abPreview),routeToggle:abToggleRoute});


 // Automatic same-tab service import: copies geometry, never rewrites the reactor.
 (function importServicePart(){
  const SERVICE_KEY='astral.service.handoff.v1',LOCAL_KEY='astral.3d.draft.02cl.v1';
  let raw=null;
  try{raw=sessionStorage.getItem(SERVICE_KEY);}catch{}
  if(!raw)return;
  try{
   const pkg=JSON.parse(raw);
   if(pkg?.schema!=='ASTRAL_SERVICE_TO_BOARD_V1'||!Array.isArray(pkg.objects)||!pkg.objects.length||pkg.objects.length>40)throw Error('Virheellinen huoltomalli');
   const valid=st=>st?.plane===1&&Array.isArray(st.points)&&st.points.length>=2&&st.points.length<=3100&&
    st.points.every(p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<100))&&
    Array.isArray(st.edges)&&st.edges.length<1500&&st.edges.every(e=>Array.isArray(e)&&e.length===2&&e.every(n=>Number.isInteger(n)&&n>=0&&n<st.points.length));
   if(!pkg.objects.every(valid))throw Error('Huoltomallissa on virheellisiä pisteitä tai särmiä');
   // Preserve the previous editable local project before opening a service copy.
   const previous=localStorage.getItem(LOCAL_KEY);
   let backupKey=null;
   if(previous){
    backupKey='astral.3d.pre-service.'+Date.now();
    localStorage.setItem(backupKey,previous);
   }
   stopStroke();resumeAnchor=null;
   planes=[{id:1,yaw:-.12,pitch:-.16}];planeId=1;
   yaw=-.12;pitch=-.16;zoom=1;cutPercent=0;
   selectedObject=0;drawing=null;
   strokes=pkg.objects.map(st=>({...st,points:st.points.map(p=>p.slice()),edges:st.edges.map(e=>e.slice())}));
   localSave();updateObjects();buildGeometry();schedule();
   sessionStorage.removeItem(SERVICE_KEY);
   const label=String(pkg.label||pkg.id||'Huolto-osa').slice(0,105);
   const note=document.createElement('div');note.id='astral-service-import-note';
   note.style.cssText='display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px;padding:5px 8px;background:#153b42;color:#d4fff2;border:1px solid #6dc4af;border-radius:7px;font:11px system-ui;';
   const title=document.createElement('span');title.textContent='🐇 '+label+' · Muokattava 3D-verkkoluonnos';title.style.cssText='flex:1;min-width:110px;';
   note.append(title);
   if(backupKey){
    const restore=document.createElement('button');restore.type='button';restore.textContent='Edellinen luonnos';
    restore.title='Palauta ennen huolto-osan tuontia tallennettu piirustus';
    restore.style.cssText='border:1px solid #91c9b6;border-radius:6px;background:#295763;color:#fff;padding:4px 7px;font:11px system-ui;';
    restore.addEventListener('click',()=>{
     const old=localStorage.getItem(backupKey);
     if(!old)return;
     try{
      const p=JSON.parse(old);if(p?.version!==1||!Array.isArray(p.planes)||!Array.isArray(p.strokes))throw Error('Varmuuskopion muoto ei kelpaa');
      const pp=p.planes.filter(q=>Number.isSafeInteger(q.id)&&q.id>0&&Number.isFinite(q.yaw)&&Number.isFinite(q.pitch)).slice(0,500);
      const ids=new Set(pp.map(q=>q.id)),ss=p.strokes.filter(st=>ids.has(st.plane)&&Array.isArray(st.points)&&st.points.length>=2&&st.points.length<3200&&st.points.every(q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite))).slice(-actorStrokeBudget());
      if(!pp.length)throw Error('Tyhjä varmuuskopio');
      planes=pp;strokes=ss;planeId=pp[pp.length-1].id;yaw=pp[pp.length-1].yaw;pitch=pp[pp.length-1].pitch;
      selectedObject=-1;resumeAnchor=null;localSave();updateObjects();buildGeometry();schedule();note.remove();
     }catch(e){window.alert('Aiemman luonnoksen palautus epäonnistui: '+e.message);}
    });
    note.append(restore);
   }
   threeDock.append(note);
   paintStatus('Huolto-osa '+String(pkg.id).slice(0,80)+' · '+pkg.objects.length+' muokattavaa 3D-osaa');
  }catch(err){
   console.warn('Astral huolto-osan tuonti:',err);
   window.alert('Huolto-osan tuonti epäonnistui. Aiempi luonnos säilytettiin. '+(err?.message||''));
  }
 })();


  // Shared reactor coordinates + exact triangle storage in IndexedDB.
  const Puzzle=window.AstralPuzzleV1;
  if(!Puzzle)throw Error('Astralin osakirjaston geometriatyökalu ei latautunut');
  const libOpen=()=>new Promise((resolve,reject)=>{
   if(!indexedDB){reject(Error('Paikallinen 3D-osakirjasto puuttuu selaimesta'));return;}
   const req=indexedDB.open('astral.puzzle.parts.v1',1);
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('parts'))req.result.createObjectStore('parts',{keyPath:'key'});};
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error('Tietokantaa ei voi avata'));
  });
  async function libReadAll(){const db=await libOpen();try{
   return await new Promise((resolve,reject)=>{const tx=db.transaction('parts','readonly'),req=tx.objectStore('parts').getAll();
    req.onsuccess=()=>resolve(Array.isArray(req.result)?req.result:[]);req.onerror=()=>reject(req.error);});
  }finally{db.close()}}
  const libPanel=document.createElement('details');libPanel.id='astral-assembly-panel';
  libPanel.style.cssText='margin:8px 0;border:1px solid #81bba9;border-radius:9px;padding:8px;background:#173748;color:#e9fff5;font:12px system-ui;';
  const libSummary=document.createElement('summary');libSummary.textContent='🧩 Yhteinen 3D-osakirjasto';libSummary.style.cssText='cursor:pointer;font-weight:700;padding:5px 0;';
  libPanel.append(libSummary);
  const libInfo=document.createElement('p');libInfo.style.cssText='margin:5px 0;font-size:11px;';
  const libSelect=document.createElement('select');libSelect.id='astral-assembly-select';libSelect.style.cssText='width:100%;min-height:38px;color:#fff;background:#294b59;border:1px solid #9cd4c7;';
  const libScaleLabel=document.createElement('label');libScaleLabel.textContent='Mittakaava: mm / reaktorin piirtoyksikkö (määritä itse)';
  const libScale=document.createElement('input');libScale.type='number';libScale.id='astral-assembly-mm-scale';libScale.min='0.00001';libScale.max='10000000';libScale.step='any';libScale.placeholder='Ei määritetty';
  libScale.style.cssText='display:block;width:100%;max-width:210px;margin:4px 0 9px;background:#f4fdf9;color:#102735;border-radius:5px;padding:6px;';
  try{const v=localStorage.getItem('astral.puzzle.scale.v1');if(v&&Number(v)>0)libScale.value=v;}catch{}
  libScale.addEventListener('change',()=>{const value=Number(libScale.value);if(libScale.value&&Number.isFinite(value)&&value>0&&value<=10000000){try{localStorage.setItem('astral.puzzle.scale.v1',String(value));}catch{}}else{libScale.value='';try{localStorage.removeItem('astral.puzzle.scale.v1');}catch{}}});
  libScaleLabel.append(libScale);
  const libRow=document.createElement('div');libRow.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:7px 0;';
  const libButton=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;
   b.style.cssText='min-height:36px;padding:5px 8px;border-radius:7px;background:#245f65;color:white;border:1px solid #95d5bf;font:12px system-ui;';
   b.addEventListener('click',fn);libRow.append(b);return b;};
  const libNotice=document.createElement('p');libNotice.style.cssText='font-size:11px;margin:6px 0;color:#d5f2e8;white-space:pre-wrap;';
  libPanel.append(libInfo,libSelect,libScaleLabel,libRow,libNotice);
  toolsPanel.append(libPanel);
  let libParts=[],libBusy=false;
  function libSay(s){libNotice.textContent=s;}
  function libPart(){const base=libParts.find(p=>p.key===libSelect.value)||null;return window.Astral3MFD12?.printPart?.(base,strokes)||base;}
  function libFile(name,data,type){const blob=data instanceof Blob?data:new Blob([data],{type});
   const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name.replace(/[^a-zA-Z0-9_.-]/g,'_');
   a.style.display='none';document.body.append(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u);},1000);}
  function libAddPreview(part){
   if(part?.from3mf){
    const old=strokes.findIndex(s=>s?._3mf?.key===part.from3mf.key&&s?._3mf?.part===part.from3mf.part);
    if(old>=0){selectedObject=old;objects.value=String(old);buildGeometry();schedule();
     libSay('3MF-osa on jo yhteisellä 3D-työpöydällä.');return;}
   }

   const old=strokes.findIndex(o=>o.assemblyKey===part.key);
   if(old>=0){selectedObject=old;buildGeometry();schedule();libSay('Osa on jo 3D-näkymässä.');return;}
   if(strokes.length>=2048){libSay('Piirtoalueen 2048 kohteen raja täynnä. Osakirjasto on tallessa.');return;}
   const model=Puzzle.preview(window.Astral3MFD12?.scenePreview?.(part,strokes)||part,1100);if(model&&part.supportOnly){model.color='#dfd2a9';model.width=.003;}
   if(!model){libSay('Tämän osan 3D-esikatselu ei ole saatavissa. Kolmioverkko on silti osakirjastossa.');return;}
   model.plane=planeId;remember();strokes.push(model);selectedObject=strokes.length-1;
   resumeAnchor=null;localSave();updateObjects();buildGeometry();schedule();
   libSay('Lisätty yhteiseen 3D-näkymään: '+part.label+' ('+part.copiedTriangles+' kolmiota).');
  }
  async function libRefresh(pending){
   libParts=await libReadAll();libSelect.replaceChildren();
   const sorted=libParts.slice().sort((a,b)=>String(a.group).localeCompare(String(b.group),'fi')||String(a.label).localeCompare(String(b.label),'fi'));
   for(const p of sorted){const o=document.createElement('option');o.value=p.key;o.textContent=p.label+(p.complete?'':' · RAJOITETTU');libSelect.append(o);}
   libSummary.textContent='🧩 3D-osakirjasto ('+libParts.length+')';
   libInfo.textContent='Reaktorin ja 3MF:n osat säilyvät yhteisessä tarkkojen kolmioiden kirjastossa. Osa voidaan näyttää, leikata, tukea ja viedä STL:nä.';
   if(pending&&libParts.some(p=>p.key===pending)){libSelect.value=pending;libPanel.open=true;libAddPreview(libPart());}
   else if(!libParts.length)libSay('Siirrä ensimmäinen osa reaktorin huoltoikkunan pupulla.');
  }
  window.AstralPrintLibraryD12=Object.freeze({
   async importParts(parts){
    if(!Array.isArray(parts)||!parts.length||parts.some(p=>p.schema!=='ASTRAL_REACTOR_PART_V1'))
     throw Error('Virheelliset tulostusosat');
    let limited=0;
    for(const item of parts){
     const stat=Puzzle.analyze(item);
     if(!stat.watertight){item.complete=false;limited++;item.importWarnings={
      degenerate:stat.degenerate,boundaryEdges:stat.boundaryEdges,
      nonManifoldEdges:stat.nonManifoldEdges,inconsistentEdges:stat.inconsistentEdges};}
    }
    const db=await libOpen();
    try{
     await new Promise((resolve,reject)=>{
      const tx=db.transaction('parts','readwrite'),store=tx.objectStore('parts');
      for(const p of parts)store.put(p);
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||Error('Osakirjaston tallennus epäonnistui'));
     });
    }finally{db.close()}
    await libRefresh();libSelect.value=parts[0].key;libPanel.open=true;
    libSay('3MF-tuonti: '+parts.length+' osaa. Tulostusverkon tarkistus: '+(parts.length-limited)+
     ' läpäisi, '+limited+' vaatii korjausta ennen STL-vientiä. Osat ovat yhteisessä 3D-osakirjastossa.');
    return true;
   }
  });
  libButton('Näytä osa',()=>{const p=libPart();if(p)libAddPreview(p);});
  libButton('Tarkista verkko',()=>{const p=libPart();if(!p)return;libSay('Tarkistetaan kolmioverkkoa…');
   setTimeout(()=>{try{const s=Puzzle.analyze(p);libSay('Kolmiot '+s.triangles+' · avoimet reunat '+s.boundaryEdges+' · epäkelvot reunat '+s.nonManifoldEdges+' · suuntavirheet '+s.inconsistentEdges+' · nollapinnat '+s.degenerate+(p.complete?'':' · OSITTAINEN SIIRTO')+(s.watertight?' · Suljettu verkko':' · Ei tulostusvalmis'));}catch(e){libSay('Verkon tarkistus epäonnistui: '+e.message)}},30);
  });
  libButton('Vie STL',()=>{const p=libPart();if(!p)return;
   const mm=Number(p.mmPerWorldUnit||libScale.value);try{const data=Puzzle.exportStl(p,mm);libFile('ASTRAL_'+p.id+'.stl',data,'model/stl');libSay('STL viety millimetreinä. Tarkista vielä tulostettavuus ja liitosvälykset ulkoisessa viipalointiohjelmassa.');}
   catch(e){libSay('STL-vienti estetty: '+e.message)}
  });
  libButton('Vie kokoonpanoluettelo',()=>{const mm=Number(libScale.value);const file=Puzzle.manifest(libParts.filter(p=>!p.supportOnly),mm);
   libFile('ASTRAL_REAKTORI_KOKOONPANO.json',JSON.stringify(file,null,2),'application/json');
   libSay('Osaluettelo tallennettu. 3D-osien kokoaminen ja liitosgeometriat eivät ole vielä automaattisesti validoituja.');});
  libButton('Palaa reaktoriin',()=>{window.location.assign('/?v=PUZZLE-01')});
  const lastKey=(()=>{try{return sessionStorage.getItem('astral.puzzle.pending.v1')}catch{return null}})();
  libRefresh(lastKey).then(()=>{if(lastKey)try{sessionStorage.removeItem('astral.puzzle.pending.v1')}catch{}}).catch(err=>{
   libSay('Osakirjaston avaaminen epäonnistui: '+err.message);libPanel.open=true;
  });


 // Torus: a separate printable chamber geometry, not a new fusion solver.
 const torusBox=document.createElement('details');torusBox.id='astral-torus-cad';
 torusBox.style.cssText='border:1px solid #88cebf;padding:8px;border-radius:8px;margin:8px 0;background:#173a43;color:#f2fff7;';
 const torusTitle=document.createElement('summary');torusTitle.textContent='◎ Torus · rengaskammion 3D-osat';torusTitle.style.cssText='font-weight:700;cursor:pointer;padding:6px 0;';
 torusBox.append(torusTitle);
 const torusHelp=document.createElement('p');torusHelp.textContent='Kokeellinen ontto rengaskammio. Luo yhtenäinen malli tai kaksi toisistaan erotettavaa puoliskoa. Mitat ovat millimetreinä; reaktorin fysiikkalaskenta ei muutu.';
 torusHelp.style.cssText='font:11px/1.45 system-ui;';torusBox.append(torusHelp);
 const tg=document.createElement('div');tg.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px;';
 const tf=(label,value,choices)=>{
  const w=document.createElement('label');w.textContent=label;w.style.cssText='display:flex;flex-direction:column;gap:3px;font:11px system-ui;';
  let x;if(choices){x=document.createElement('select');for(const [v,t] of choices){const o=document.createElement('option');o.value=v;o.textContent=t;x.append(o);}}
  else{x=document.createElement('input');x.type='number';x.value=String(value);x.min='.01';x.max='100000';x.step='any';}
  x.style.cssText='min-height:37px;width:100%;box-sizing:border-box;padding:5px;background:#edf8f3;color:#14272d;border-radius:5px;border:1px solid #b2d8c8;';
  w.append(x);tg.append(w);return x;};
 const tMajor=tf('Pääsäde (mm)',22),tTube=tf('Putken säde (mm)',6),tWall=tf('Seinämä (mm)',1.5);
 const tMode=tf('Tulostusosat','',[['both','Ylä- ja alapuolisko'],['full','Kokonainen torus'],['upper','Yläpuolisko'],['lower','Alapuolisko']]);
 torusBox.append(tg);
 const torusButton=document.createElement('button');torusButton.type='button';torusButton.textContent='Luo toruksen osat';
 torusButton.style.cssText='width:100%;min-height:42px;margin:8px 0;background:#236a61;border:1px solid #a3e8d6;color:white;border-radius:7px;font-weight:700;';
 const torusNote=document.createElement('p');torusNote.setAttribute('role','status');torusNote.style.cssText='font-size:11px;white-space:pre-wrap;';
 torusBox.append(torusButton,torusNote);libPanel.append(torusBox);
 torusButton.addEventListener('click',async()=>{
  torusButton.disabled=true;torusNote.textContent='Luodaan toruksen suljettuja 3D-verkkoja…';
  try{
   const choices=tMode.value==='both'?['upper','lower']:[tMode.value],group='TORUS-'+Date.now().toString(36),parts=[];
   for(const mode of choices){
    const result=window.AstralTorusCAD.make({majorRadius:tMajor.value,tubeRadius:tTube.value,wallMm:tWall.value,mode});
    const name=mode==='upper'?'Yläpuolisko':mode==='lower'?'Alapuolisko':'Kokonainen rengas';
    const key='torus:'+group+':'+mode,part={schema:'ASTRAL_REACTOR_PART_V1',key,id:'TORUS-'+mode.toUpperCase(),
     group:'torus',label:'Torus · '+name,chamberGeometry:'torus-experimental',complete:true,
     sourceUnit:'reactor-render-unit',mmPerWorldUnit:result.mmPerWorldUnit,originalWorldTransform:'torus-local',
     meshCount:1,sourceMeshCount:1,sourceTriangles:result.triangles,copiedTriangles:result.triangles,
     meshes:[{id:key,positions:result.positions,triangleCount:result.triangles,sourceTriangleCount:result.triangles}],
     assemblyReference:{coordinateSystem:'torus-local',dimensionsMm:result.dimensionsMm},
     joints:mode==='full'?[]:[{kind:'assembly-seam',plane:'z=0',mate:mode==='upper'?'lower':'upper',group,
      clearanceMm:null,fitNotValidated:true}],
     importedAt:Date.now()};
    const stat=Puzzle.analyze(part);
    if(!stat.watertight)throw Error('Torusverkon tarkistus epäonnistui: '+stat.boundaryEdges+' avointa reunaa');
    parts.push(part);
   }
   const db=await libOpen();
   try{await new Promise((resolve,reject)=>{const tx=db.transaction('parts','readwrite');
    for(const p of parts)tx.objectStore('parts').put(p);
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||Error('Osakirjaston tallennus epäonnistui'));
   });}finally{db.close()}
   await libRefresh(parts[0].key);
   libScale.value=String(parts[0].mmPerWorldUnit);
   try{localStorage.setItem('astral.puzzle.scale.v1',libScale.value);}catch{}
   for(const p of parts.slice(1))libAddPreview(p);
   torusNote.textContent='Valmis: '+parts.length+' torusosaa, '+parts.reduce((n,p)=>n+p.copiedTriangles,0)+' kolmiota. STL-vienti käytettävissä osakirjastosta. Ennen tulostusta lisää sovitusvarat, liitokset ja tarvittavat aukot.';
  }catch(e){torusNote.textContent='Toruksen luominen epäonnistui: '+String(e?.message||e).slice(0,190);}
  finally{torusButton.disabled=false;}
 });


  // PUZZLE-02: real solid/void subtraction (not an outline on the 3D canvas).
  const cutPanel=document.createElement('details');cutPanel.id='astral-assembly-cuts';
  cutPanel.style.cssText='margin-top:8px;border:1px solid #b2d8ce;border-radius:8px;padding:6px;background:#1b3f49;color:#effff8;';
  const cutHead=document.createElement('summary');cutHead.textContent='✂ Kolot, reiät ja leikkaukset';cutHead.style.cssText='font-weight:700;cursor:pointer;padding:6px;';
  cutPanel.append(cutHead);
  const cutDesc=document.createElement('p');cutDesc.textContent='Tämä poistaa materiaalia oikeasta, suljetusta 3D-kappaleesta. Alkuperäinen osa säilyy osakirjastossa. Mittakaava määritetään millimetreinä ennen leikkausta.';
  cutDesc.style.cssText='font-size:11px;line-height:1.4;margin:4px 0 10px;';cutPanel.append(cutDesc);
  function cutField(text,type,value,choices){
   const label=document.createElement('label');label.textContent=text;label.style.cssText='display:flex;flex-direction:column;gap:3px;font-size:11px;min-width:82px;';
   let input;
   if(type==='select'){input=document.createElement('select');for(const [k,v] of choices){const o=document.createElement('option');o.value=k;o.textContent=v;input.append(o);}}
   else{input=document.createElement('input');input.type='number';input.step='any';input.value=value;input.min='-100000';input.max='100000';}
   input.style.cssText='width:100%;box-sizing:border-box;padding:7px 5px;min-height:36px;border-radius:5px;background:#f8fcfa;color:#112a30;border:1px solid #99cebd;';
   label.append(input);cutPanel.append(label);return input;
  }
  const cutGrid=document.createElement('div');cutGrid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;';
  function field(t,type,v,opts){const el=cutField(t,type,v,opts);cutGrid.append(el.parentNode);return el;}
  const cutShape=field('Leikkaus','select','', [['throughRound','Läpireikä'],['throughRect','Suorakaideaukko'],['pocketRound','Pyöreä syvennys'],['pocketRect','Suorakaidesyvennys']]);
  const cutAxis=field('Suunta','select','',[['z','Z'],['x','X'],['y','Y']]);
  const diameter=field('Halkaisija (mm)','number','6');
  const width=field('Leveys (mm)','number','8');
  const height=field('Korkeus (mm)','number','8');
  const depth=field('Syvyys (mm)','number','4');
  const ox=field('X-siirto (mm)','number','0');
  const oy=field('Y-siirto (mm)','number','0');
  const oz=field('Z-siirto (mm)','number','0');
  cutPanel.append(cutGrid);
  const cutMessage=document.createElement('p');cutMessage.setAttribute('role','status');cutMessage.style.cssText='font-size:11px;white-space:pre-wrap;';
  const cutApply=document.createElement('button');cutApply.type='button';cutApply.textContent='Leikkaa 3D-kappale';
  cutApply.style.cssText='width:100%;margin-top:8px;min-height:42px;background:#207463;color:#fff;font-weight:700;border:1px solid #9ce1c8;border-radius:7px;';
  cutPanel.append(cutApply,cutMessage);libPanel.append(cutPanel);
  const cutVisibility=()=>{
   const round=cutShape.value.includes('Round'),through=cutShape.value.startsWith('through');
   diameter.parentNode.hidden=!round;width.parentNode.hidden=round;height.parentNode.hidden=round;depth.parentNode.hidden=through;
  };cutShape.addEventListener('change',cutVisibility);cutVisibility();
  let cutWorker=null,cutBusy=false,cutCounter=0;
  function cutResult(input){return new Promise((resolve,reject)=>{
   const worker=new Worker('./astral-puzzle-csg-worker.js?v=PUZZLE-02');
   let id=++cutCounter,ended=false;
   function finish(){if(ended)return;ended=true;worker.terminate();cutWorker=null;}
   cutWorker=worker;
   worker.onmessage=e=>{if(e.data?.id!==id)return;finish();if(e.data.ok)resolve(e.data.data);else reject(Error(e.data.error||'Leikkaus epäonnistui'))};
   worker.onerror=e=>{finish();reject(Error('Leikkausmoottori ei käynnistynyt: '+String(e.message||'')))};
   worker.postMessage({id,part:input.part,job:input.job});
  })}
  cutApply.addEventListener('click',async()=>{
   if(cutBusy)return;
   const source=libPart();
   if(!source){cutMessage.textContent='Valitse ensin osakirjastosta osa.';return;}
   const mm=Number(source.mmPerWorldUnit||libScale.value),job={kind:cutShape.value,axis:cutAxis.value,diameter:diameter.value,width:width.value,
    height:height.value,depth:depth.value,offset:[ox.value,oy.value,oz.value].map(Number),mmPerWorldUnit:mm};
   if(!Number.isFinite(mm)||mm<=0){cutMessage.textContent='Määritä ensin mittakaava: mm / reaktorin piirtoyksikkö.';return;}
   if(source.supportOnly){cutMessage.textContent='Tukiverkot ovat tilapäisiä. Leikkaukset tehdään varsinaiseen reaktoriosaan.';return;}if(source?.complete!==true){cutMessage.textContent='Tämä verkko on osittainen. Leikkaus sallitaan vain ehjälle verkolle.';return;}
   if(source.chamberGeometry==='torus-experimental'){cutMessage.textContent='Toruksen portit ja leikkaukset vaativat vielä erillisen topologiatestin. Valmista STL-reikää ei tehdä automaattisesti.';return;} const stat=Puzzle.analyze(source);if(!stat.watertight){cutMessage.textContent='Kappale ei ole suljettu. Avoimia reunoja: '+stat.boundaryEdges+'. Leikkausta ei tehdä.';return;}
   cutBusy=true;cutApply.disabled=true;cutMessage.textContent='Lasketaan todellista materiaalin poistoa…';
   try{
    const result=await cutResult({part:source,job});
    const key=String(source.key)+':CUT:'+Date.now(),pos=new Float32Array(result.positions);
    const child={...source,key,id:String(source.id).slice(0,100)+'-C'+Date.now().toString(36).slice(-5),
     label:String(source.label).slice(0,92)+' · leikkaus',derivedFrom:source.key,complete:true,
     sourceTriangles:pos.length/9,copiedTriangles:pos.length/9,sourceMeshCount:1,meshCount:1,
     meshes:[{id:'cut-geometry',positions:pos,triangleCount:pos.length/9,sourceTriangleCount:pos.length/9}],
     mmPerWorldUnit:mm,cutPlan:{...job,volumeRemovedMm3:result.removedMm3},importedAt:Date.now()};
    const analyzed=Puzzle.analyze(child);
    if(!analyzed.watertight)throw Error('Tulostusverkon jälkitarkistus epäonnistui: reunoja '+analyzed.boundaryEdges);
    const db=await libOpen();
    try{await new Promise((resolve,reject)=>{const tx=db.transaction('parts','readwrite');tx.objectStore('parts').put(child);
     tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||Error('Tallennus epäonnistui'))})}finally{db.close()}
    libScale.value=String(mm);try{localStorage.setItem('astral.puzzle.scale.v1',String(mm))}catch{}
    await libRefresh(child.key);cutMessage.textContent='Todellinen leikkaus onnistui. Poistettu '+Math.round(result.removedMm3*100)/100+' mm³. Uusi osa on osakirjastossa, alkuperäinen säilyy. Vie STL nykyisestä osasta.';
   }catch(error){cutMessage.textContent='Leikkaus estetty: '+String(error.message||error).slice(0,200);}
   finally{cutBusy=false;cutApply.disabled=false;}
  });


 // PUZZLE-03: honeycomb is a separate sacrificial print object, not part of the reactor shell.
 const honeyPanel=document.createElement('details');honeyPanel.id='astral-honeycomb-panel';
 honeyPanel.style.cssText='border:1px solid #c9cca2;border-radius:8px;padding:8px;margin:8px 0;background:#333d40;color:#f5fbf3;';
 const honeySummary=document.createElement('summary');honeySummary.textContent='⬡ Hunajakennotuet · irrotettavat';honeySummary.style.cssText='font-weight:700;cursor:pointer;padding:5px 0;';
 honeyPanel.append(honeySummary);
 const honeyInfo=document.createElement('p');honeyInfo.textContent='Tee 3D-osalle erillinen kennoverkko. Tuki tulostetaan samaan sijaintiin kuin osa ja poistetaan ennen palapelin kokoamista. Tuen ja kappaleen STL-tiedostot pysyvät erillisinä.';
 honeyInfo.style.cssText='font:11px/1.4 system-ui;margin:6px 0 9px;';honeyPanel.append(honeyInfo);
 const honeyGrid=document.createElement('div');honeyGrid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;';
 function honeyField(label,value,min,max){
  const outer=document.createElement('label');outer.textContent=label;outer.style.cssText='display:flex;flex-direction:column;gap:4px;font:11px system-ui;';
  const inp=document.createElement('input');inp.type='number';inp.value=String(value);inp.step='any';inp.min=String(min);inp.max=String(max);
  inp.style.cssText='min-height:36px;box-sizing:border-box;width:100%;background:#f5fff9;color:#112c32;border-radius:5px;padding:5px;';
  outer.append(inp);honeyGrid.append(outer);return inp;
 }
 const honeyCell=honeyField('Kennon säde (mm)',3,2.5,20);
 const honeyWall=honeyField('Seinämä (mm)',0.8,0.45,2.5);
 const honeyGap=honeyField('Irrotusvälys (mm)',0.3,0.12,1.5);
 const honeySpacing=honeyField('Kennojen väli (mm)',0.65,0.3,3);
 honeyPanel.append(honeyGrid);
 const honeyMake=document.createElement('button');honeyMake.type='button';honeyMake.textContent='Luo erillinen tukiverkko';
 honeyMake.style.cssText='width:100%;min-height:42px;margin:10px 0 4px;background:#60715b;color:#fff;border:1px solid #e1f7b1;border-radius:7px;font-weight:700;';
 const honeyNote=document.createElement('p');honeyNote.setAttribute('role','status');honeyNote.style.cssText='font-size:11px;white-space:pre-wrap;';
 honeyPanel.append(honeyMake,honeyNote);libPanel.append(honeyPanel);
 let honeyReqId=0,honeyBusy=false;
 function honeyGenerate(part,options){return new Promise((resolve,reject)=>{
  const w=new Worker('./astral-honeycomb-worker.js?v=HONEY-01'),id=++honeyReqId;
  let done=false;const end=()=>{if(done)return;done=true;w.terminate();};
  w.onmessage=e=>{if(e.data?.id!==id)return;end();if(e.data.ok)resolve(e.data.out);else reject(new Error(e.data.error||'Tukiverkon muodostaminen epäonnistui'));};
  w.onerror=e=>{end();reject(new Error('Hunajakennojen laskenta ei käynnistynyt: '+String(e.message||'')))};
  w.postMessage({id,part,options});
 });}
 honeyMake.addEventListener('click',async()=>{
  if(honeyBusy)return;
  const part=libPart();
  if(!part){honeyNote.textContent='Valitse ensin osakirjastosta reaktoriosa.';return;}
  if(part.supportOnly){honeyNote.textContent='Tukiverkolle ei luoda toista tukiverkkoa.';return;}
  const mm=Number(part.mmPerWorldUnit||libScale.value);
  if(!Number.isFinite(mm)||mm<=0){honeyNote.textContent='Aseta ensin osan oikea millimetrimittakaava.';return;}
  honeyBusy=true;honeyMake.disabled=true;honeyNote.textContent='Lasketaan tukien sijainteja osan alapinnan mukaan…';
  try{
   const made=await honeyGenerate(part,{mmPerWorldUnit:mm,cellRadiusMm:honeyCell.value,wallMm:honeyWall.value,gapMm:honeyGap.value,spacingMm:honeySpacing.value,maxCells:250});
   const now=Date.now(),key='support:'+part.key+':'+now;
   const support={schema:'ASTRAL_REACTOR_PART_V1',key,id:'TUKI-'+now.toString(36).slice(-6),
    group:'irrotettava-tuki',label:'⬡ Tuki · '+String(part.label||part.id).slice(0,80),
    supportOnly:true,supportFor:part.key,complete:true,chamberGeometry:part.chamberGeometry,
    sourceUnit:'reactor-render-unit',mmPerWorldUnit:mm,originalWorldTransform:'same-coordinates-as-supported-part',
    meshCount:1,sourceMeshCount:1,sourceTriangles:made.triangles,copiedTriangles:made.triangles,
    meshes:[{id:key,positions:made.positions,triangleCount:made.triangles,sourceTriangleCount:made.triangles}],
    assemblyReference:{coordinateSystem:'reactor-world',orientation:'Z-up',supportFor:part.key,
      removable:true,releaseGapMm:made.releaseGapMm,honeycombCells:made.columnCount,cellRadiusMm:made.cellRadiusMm,
      wallMm:made.wallMm,spacingMm:made.spacingMm,printFitValidated:false},
    importedAt:now};
   const inspection=Puzzle.analyze(support);
   if(!inspection.watertight)throw new Error('Tukiverkko ei läpäissyt sulkeutuvuustarkistusta ('+inspection.boundaryEdges+' avointa reunaa)');
   const db=await libOpen();
   try{await new Promise((resolve,reject)=>{const tx=db.transaction('parts','readwrite');tx.objectStore('parts').put(support);
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Tukiverkon tallennus epäonnistui'));
   });}finally{db.close();}
   await libRefresh(support.key);
   libScale.value=String(mm);
   honeyNote.textContent='Luotu '+made.columnCount+' hunajakennotukea ('+made.triangles+' kolmiota). Tukiverkko on omana osanaan. Valitse osakirjastosta tukiverkko ja paina Vie STL. Tulosta se yhdessä alkuperäisen osan kanssa, sama alkuperä säilyttäen. Poista tuet ennen kokoamista.';
  }catch(e){honeyNote.textContent='Tukiverkon muodostaminen estettiin: '+String(e.message||e).slice(0,240);}
  finally{honeyBusy=false;honeyMake.disabled=false;}
 });

 setTool('free');
 // Presentation entry must never inherit the default freehand tool.
 const cam01Query=new URLSearchParams(location.search);
 if(cam01Query.get('astralAloitus')==='ufo-nouto'||cam01Query.get('seikkailu01')==='1'){
  drawMode='turn';turn.setAttribute('aria-pressed','true');
 }
 syncUI();updateObjects();
 if(new URLSearchParams(location.search).get('view')!=='2d')activate();

})();