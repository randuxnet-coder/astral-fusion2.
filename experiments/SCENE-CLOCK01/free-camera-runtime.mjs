// FREECAM01b: one native perspective pose, independent local six-axis motion.
export function freeCameraRuntime(){
 const M=freeCameraMath();let roll=0;const contacts=new Map();
 const defaults=Object.freeze({mode:'free',horizon:true,pan:250,turn:100,zoom:100,roll:100,action:'pan',combined:false});
 const settingsKey='astral.freeCamera.settings.v1';
 function sanitize(v){const next={...defaults};if(!v||typeof v!=='object')return next;
  if(['free','orbit','separate'].includes(v.mode))next.mode=v.mode;
  if(['pan','turn','zoom','roll'].includes(v.action))next.action=v.action;
  if(typeof v.horizon==='boolean')next.horizon=v.horizon;
  if(typeof v.combined==='boolean')next.combined=v.combined;
  for(const k of ['pan','turn','zoom','roll'])if(Number.isFinite(v[k]))next[k]=Math.max(k==='roll'?0:25,Math.min(k==='pan'?1000:250,v[k]));
  if(next.horizon&&next.action==='roll')next.action='pan';
  return next;
 }
 let prefs={...defaults};try{prefs=sanitize(JSON.parse(window.AstralCameraPrefs01?.read()||localStorage.getItem(settingsKey)||'null'));}catch(_){}
 const settings=()=>({...prefs});
 function setSettings(v){prefs=sanitize({...prefs,...v});if(prefs.horizon)roll=0;try{if(window.AstralCameraPrefs01)window.AstralCameraPrefs01.write(JSON.stringify(prefs));else localStorage.setItem(settingsKey,JSON.stringify(prefs));}catch(_){}resetGesture(mainGesture);schedule();return settings();}
 function resetGesture(g){g.kind=null;g.start=null;g.last=null;g.multi=false;}
 const mainGesture={};resetGesture(mainGesture);
 const mid=a=>[(a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2],span=a=>Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),angle=a=>Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x);
 function pairDelta(a,b){const x=mid(a),y=mid(b),s=span(a),t=span(b);if(s<8||t<8)return null;return {dx:y[0]-x[0],dy:y[1]-x[1],log:Math.log(t/s),twist:-M.angleDelta(angle(a),angle(b)),span:t-s,angleDistance:Math.abs(M.angleDelta(angle(a),angle(b)))*s*.5};}
 function pairGesture(g,before,after,orthographic=false){
  if(before.length!==2||after.length!==2)return null;g.multi=true;
  if(!g.start){g.start=before;g.last=before;g.kind=null;}
  const total=pairDelta(g.start,after);if(!total)return null;
  if(!g.kind){
   if(prefs.mode==='separate'&&!orthographic)g.kind=prefs.action;
   else if(prefs.combined&&!prefs.horizon&&!orthographic)g.kind='combined';
   else{
    const options=[['pan',Math.hypot(total.dx,total.dy)/8],['zoom',Math.abs(total.span)/12]];
    if(!prefs.horizon&&!orthographic)options.push(['roll',total.angleDistance/12]);
    options.sort((a,b)=>b[1]-a[1]);if(options[0][1]<1||options[0][1]<options[1][1]*1.2&&options[0][1]<2.5)return null;g.kind=options[0][0];
   }
  }
  const d=pairDelta(g.last,after);g.last=after;if(!d)return null;
  return {kind:g.kind,dx:d.dx,dy:d.dy,log:d.log,twist:d.twist};
 }
 function oneGesture(p,dx,dy,height){if(prefs.mode==='separate'){if(prefs.action==='pan')return moved(p,dx,dy,0,height);if(prefs.action==='zoom')return moved(p,0,0,-dy*.008,height);if(prefs.action==='roll')return turned(p,0,0,dx*.008);}return turned(p,dx,dy);}
 function pairPose(p,d,height){if(!d)return p;if(d.kind==='combined')return turned(moved(p,d.dx,d.dy,d.log,height),0,0,d.twist);if(d.kind==='pan')return moved(p,d.dx,d.dy,0,height);if(d.kind==='zoom')return moved(p,0,0,d.log,height);if(d.kind==='roll')return turned(p,0,0,d.twist);return turned(p,d.dx,d.dy);}
 function renderSettings(parent){
  const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
  const section=document.createElement('details');section.id='astral-camera-settings';section.style.cssText='grid-column:1/-1;padding:8px;border:1px solid #8da1b3;border-radius:8px;display:block';
  const title=document.createElement('summary');title.textContent=tr('Kamera-asetukset','Camera settings');title.style.cssText='min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600';section.append(title);
  const fields=document.createElement('div');section.append(fields);
  function paint(){fields.replaceChildren();
   const label=(txt,control)=>{const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;flex-wrap:wrap';l.append(document.createTextNode(txt),control);fields.append(l);};
   function select(id,txt,items,key){const x=document.createElement('select');x.id=id;x.style.cssText='max-width:100%;min-height:44px;font:inherit';for(const [v,fi,en] of items){const o=document.createElement('option');o.value=v;o.textContent=tr(fi,en);x.append(o);}x.value=prefs[key];x.onchange=()=>{setSettings({[key]:x.value});paint();};label(txt,x);}
   select('astral-camera-mode',tr('Ohjaustapa','Control mode'),[['free','Vapaa kamera','Free camera'],['orbit','Kohdekamera','Orbit camera'],['separate','Erilliset toiminnot','Separate actions']],'mode');
   const lock=document.createElement('input');lock.type='checkbox';lock.id='astral-camera-horizon';lock.checked=prefs.horizon;lock.onchange=()=>{setSettings({horizon:lock.checked});paint();};label(tr('Lukitse horisontti','Lock horizon'),lock);
   if(prefs.mode==='separate')select('astral-camera-action',tr('Eleen toiminto','Gesture action'),[['pan','Siirto','Pan'],['turn','Kierto','Turn'],['zoom','Zoomaus','Zoom'],...(!prefs.horizon?[['roll','Kallistus','Roll']]:[])],'action');
   for(const [key,fi,en,min] of [['pan','Siirtoherkkyys','Pan sensitivity',25],['turn','Kiertoherkkyys','Turn sensitivity',25],['zoom','Zoomausherkkyys','Zoom sensitivity',25],['roll','Kallistusherkkyys','Roll sensitivity',0]]){if(key==='roll'&&prefs.horizon)continue;const x=document.createElement('input'),o=document.createElement('output'),wrap=document.createElement('span');x.type='range';x.id='astral-camera-'+key;x.min=String(min);x.max=key==='pan'?'1000':'250';x.step='5';x.value=String(prefs[key]);x.style.width='min(36vw,180px)';o.textContent=x.value+' %';x.oninput=()=>{setSettings({[key]:Number(x.value)});o.textContent=x.value+' %';};wrap.append(x,o);label(tr(fi,en),wrap);}
   if(!prefs.horizon&&prefs.mode==='free'){const x=document.createElement('input');x.id='astral-camera-combined';x.type='checkbox';x.checked=prefs.combined;x.onchange=()=>setSettings({combined:x.checked});label(tr('Yhdistetyt vapaat eleet','Combined free gestures'),x);}
   const help=document.createElement('p');help.textContent=tr('Yksi sormi: katselusuunta. Kaksi sormea: siirto tai nipistys. Erillisessä tilassa ele tekee vain valittua toimintoa.','One finger: view direction. Two fingers: pan or pinch. Separate mode uses only the chosen action.');fields.append(help);
   const reset=document.createElement('button');reset.type='button';reset.id='astral-camera-defaults';reset.textContent=tr('Palauta oletusasetukset','Restore defaults');reset.onclick=()=>{setSettings(defaults);paint();};fields.append(reset);
  }paint();parent.append(section);
 }

 const scope=()=>window.AstralMenuCorePilot===true&&document.documentElement.classList.contains('menu-core02-unified-entry');
 const ready=()=>scope()&&active&&loaded&&!e2View&&drawMode==='turn'&&(!actorUiToolOwnsPointer()||!!place01?.general)&&!gyroEnabled&&!canvas.inert&&!cam01PresentationLocked()&&!document.querySelector('dialog[open]')&&(['canvas','native-workspace'].includes(document.body.dataset.menuCore01Owner)||!!place01?.general&&document.body.dataset.menuCore01Owner==='native-tool')&&!window.AstralUfoD17A?.cameraFollowStatus?.().following;
 const basis=()=>M.basis(yaw,pitch,roll);
 function state(p){const b=M.basis(p.yaw,p.pitch,p.roll||0);return {eye:p.focus.map((v,i)=>v+b.back[i]*p.distance),...b};}
 function pose(){return{yaw,pitch,roll,focus:cameraFocus.slice(),distance:cameraDistance,zoom,travel:cameraTravelActive,eye:cameraEyePosition?.slice()||null};}
 function fromState(p,s){
  const h=Math.hypot(s.back[0],s.back[2]),y=h>1e-10?Math.atan2(-s.back[0],s.back[2]):p.yaw,t=Math.atan2(s.back[1],h),b=M.basis(y,t);
  return {...p,yaw:y,pitch:t,roll:Math.atan2(M.dot(s.right,b.up),M.dot(s.right,b.right)),eye:s.eye.slice(),focus:s.eye.map((v,i)=>v-s.back[i]*p.distance),travel:true};
 }
 function turned(p,dx,dy,twist=0){
  const s=state(p),orbit=prefs.mode==='orbit';
  if(prefs.horizon){
   const y=p.yaw-dx*.008*prefs.turn/100,t=Math.max(-Math.PI/2+.001,Math.min(Math.PI/2-.001,p.pitch+dy*.008*prefs.turn/100)),b=M.basis(y,t,0);
   const eye=orbit?p.focus.map((v,i)=>v+b.back[i]*p.distance):s.eye.slice();
   return {...p,yaw:y,pitch:t,roll:0,eye,focus:eye.map((v,i)=>v-b.back[i]*p.distance),travel:true};
  }
  const next=fromState(p,M.turn(s,-dx*.008*prefs.turn/100,dy*.008*prefs.turn/100,twist*prefs.roll/100));
  if(orbit){next.focus=p.focus.slice();next.eye=state(next).eye;}
  return next;
 }
 function moved(p,dx,dy,log=0,height=1){
  const clean=prefs.horizon?{...p,roll:0}:p;
  const unit=2*p.distance/(3.2*p.zoom*Math.max(1,height))*prefs.pan/100,z=log*prefs.zoom/100;
  const s=M.translate(state(clean),-dx*unit,dy*unit,prefs.mode==='orbit'?0:z*p.distance*1.6);
  const next=fromState(clean,s);
  if(prefs.horizon)next.roll=0;
  if(prefs.mode==='orbit'){next.distance=Math.max(.12,Math.min(250,p.distance*Math.exp(-z)));next.eye=state(next).eye;}
  return next;
 }
 function apply(p){if(![p.yaw,p.pitch,p.roll,...p.focus,...p.eye].every(Number.isFinite))return false;cameraStopTween();yaw=p.yaw;pitch=p.pitch;roll=prefs.horizon?0:p.roll;cameraFocus=p.focus;cameraDistance=p.distance;cameraEyePosition=p.eye;cameraTravelActive=true;window.AstralCameraPerf01?.input?.();schedule();return true;}
 function projectPose(p,q,r){const v=M.project(state(p),q,3.2*p.zoom,r.width/r.height);return v?{x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2,depth:3.6-v.near}:{x:NaN,y:NaN,depth:3.6};}
 function ray(x,y){const r=canvas.getBoundingClientRect(),s=state(pose());return {eye:s.eye,dir:M.ray(s,2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height,3.2*zoom,r.width/r.height)};}
 function worldPointAt(e){const p=activePlane(),n=M.basis(p.yaw,p.pitch).back,{eye,dir}=ray(e.clientX,e.clientY),anchor=cameraTravelActive?cameraDrawOrigin:[0,0,0],den=M.dot(n,dir);const t=Math.abs(den)<.08?cameraDistance:((p.id%25)*.003+M.dot(n,anchor)-M.dot(n,eye))/den;return eye.map((v,i)=>+(v+t*dir[i]).toFixed(5));}
 function worldZ(x,y,z){if(![x,y,z].every(Number.isFinite)||Math.abs(z)>12)return null;const {eye,dir}=ray(x,y);if(Math.abs(dir[2])<.035)return null;const t=(z-eye[2])/dir[2];if(t<.08)return null;const q=eye.map((v,i)=>v+dir[i]*t);return q.every(n=>Number.isFinite(n)&&Math.abs(n)<=12)?q:null;}
 const stop=e=>{if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();};
 window.addEventListener('pointerdown',e=>{if(!ready()||e.target!==canvas||e.button>0)return;stop(e);if(!contacts.size)resetGesture(mainGesture);contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(contacts.size>1)mainGesture.multi=true;try{canvas.setPointerCapture(e.pointerId);}catch(_){}},{capture:true,passive:false});
 window.addEventListener('pointermove',e=>{if(!contacts.has(e.pointerId))return;stop(e);if(!ready()){contacts.clear();resetGesture(mainGesture);return;}const old=contacts.get(e.pointerId),before=[...contacts.values()];contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});const after=[...contacts.values()],h=canvas.getBoundingClientRect().height;if(after.length===1&&!mainGesture.multi){if(place01?.general&&!place01.cameraMode)place01Pick(e.clientX,e.clientY);else apply(oneGesture(pose(),e.clientX-old.x,e.clientY-old.y,h));}else if(after.length===2){const delta=pairGesture(mainGesture,before,after);if(delta)apply(pairPose(pose(),delta,h));}},{capture:true,passive:false});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,e=>{if(!contacts.has(e.pointerId))return;stop(e);if(type==='pointerup'&&contacts.size===1&&!mainGesture.multi&&place01?.general&&!place01.cameraMode&&ready())place01Pick(e.clientX,e.clientY);contacts.delete(e.pointerId);if(!contacts.size)resetGesture(mainGesture);},{capture:true,passive:false});
 for(const type of ['blur','pagehide'])window.addEventListener(type,()=>{contacts.clear();resetGesture(mainGesture);});
 window.addEventListener('wheel',e=>{if(!ready()||e.target!==canvas)return;stop(e);apply(moved(pose(),0,0,Math.max(-1,Math.min(1,-e.deltaY*.002))));},{capture:true,passive:false});
 return Object.freeze({basis,pose,turned,moved,oneGesture,pairGesture,pairPose,resetGesture,settings,setSettings,renderSettings,projectPose,ray,worldPointAt,worldZ,scope,roll:()=>roll,setRoll:v=>{roll=!prefs.horizon&&Number.isFinite(v)?v:0;},status:()=>{const p=pose(),s=state(p);return {ready:ready(),...p,eye:s.eye,basis:basis()};}});
}
