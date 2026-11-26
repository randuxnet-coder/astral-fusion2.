/* Astral D07a. One editable XYZ route model in the EXISTING animation scene.
   Routes are scene metadata, not editor strokes, skin images or a second canvas.
   D07b will consume these curves; D07a deliberately does not move actors. */
(()=>{'use strict';
if(window.AstralRoutesD07a)return;
const MAX_ROUTES=16,MAX_POINTS=64,MIN_STEP=.055;
const routes=new Map();let selectedId=null,selectedPoint=-1,visible=false,mode='camera',drawZ=0;
let panelVisibility=true;
let next=1,host=null,context=null,gesture=null,history=[],future=[];
const copy=x=>JSON.parse(JSON.stringify(x));
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=12);
const pos=p=>p.map(n=>+n.toFixed(5));
const mag=a=>a&&typeof a.uid==='string'&&a.uid.length<65&&['start','middle','end'].includes(a.role)?{uid:a.uid,role:a.role}:null;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const dist=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
const bridge=()=>window.AstralAnimationBridge;
function clean(raw){
 if(!raw||typeof raw.id!=='string'||!/^route:[a-z0-9-]{1,58}$/.test(raw.id)||
    typeof raw.ownerId!=='string'||raw.ownerId.length>210||!Array.isArray(raw.points)||raw.points.length>MAX_POINTS)return null;
 const seen=new Set(),points=[];
 for(const p of raw.points){
  if(!p||typeof p.id!=='string'||!/^p[0-9]+$/.test(p.id)||seen.has(p.id)||!valid(p.xyz))return null;
  seen.add(p.id);points.push({id:p.id,xyz:pos(p.xyz),anchor:mag(p.anchor),
   ...(Number.isFinite(p.at)&&p.at>=0&&p.at<=12?{at:+p.at.toFixed(3)}:{})});
 }
 return {id:raw.id,ownerId:raw.ownerId,points,closed:false};
}
function serialize(){return Array.from(routes.values(),copy);}
function restore(data){
 routes.clear();history=[];future=[];selectedId=null;selectedPoint=-1;
 if(!Array.isArray(data))return false;
 for(const raw of data.slice(0,MAX_ROUTES)){
  const r=clean(raw);if(r&&!routes.has(r.id))routes.set(r.id,r);
 }
 next=1;while(routes.has('route:'+next))next++;
 return true;
}
function snapshot(){history.push(serialize());if(history.length>32)history.shift();future.length=0;}
function exchange(from,to){if(!from.length)return false;to.push(serialize());restoreKeepHistory(from.pop());invalidate();return true;}
function restoreKeepHistory(data){routes.clear();for(const raw of data){const r=clean(raw);if(r)routes.set(r.id,r);}if(!routes.has(selectedId)){selectedId=routes.keys().next().value||null;selectedPoint=-1;}}
function undo(){return exchange(history,future);}
function redo(){return exchange(future,history);}
function get(id=selectedId){const r=routes.get(id);return r?copy(r):null;}
function list(ownerId){return serialize().filter(r=>!ownerId||r.ownerId===ownerId);}
function choose(id){if(!routes.has(id))return false;selectedId=id;selectedPoint=-1;invalidate();return true;}
function create(ownerId){
 if(typeof ownerId!=='string'||ownerId.length>210||!ownerId||routes.size>=MAX_ROUTES)return null;
 snapshot();while(routes.has('route:'+next))next++;
 const r={id:'route:'+next++,ownerId,points:[],closed:false};routes.set(r.id,r);
 selectedId=r.id;selectedPoint=-1;invalidate();return r.id;
}
function addPoint(id,xyz,at){const r=routes.get(id);if(!r||!valid(xyz)||r.points.length>=MAX_POINTS)return false;
 const n=r.points.reduce((m,p)=>Math.max(m,Number(p.id.slice(1))||0),0)+1;
 r.points.push({id:'p'+n,xyz:pos(xyz),anchor:null,...(Number.isFinite(at)&&at>=0&&at<=12?{at:+at.toFixed(3)}:{})});selectedPoint=r.points.length-1;invalidate();return true;
}
function append(id,xyz,at){const r=routes.get(id);if(!r||!valid(xyz)||r.points.length>=MAX_POINTS)return false;
 if(r.points.length&&dist(effective(r.points.at(-1)),xyz)<MIN_STEP)return false;
 snapshot();return addPoint(id,xyz,at);
}
function pointAt(p){
 const a=mag(p.anchor);
 const found=a&&window.AstralChalkboardXYZ3D?.anchors?.(a.uid)?.find(q=>q.role===a.role)?.point;
 return valid(found)?found.slice():p.xyz.slice();
}
function effective(p){return pointAt(p);}
function coords(id=selectedId){const r=routes.get(id);return r?r.points.map(pointAt):[];}
function setPoint(id,index,xyz,breakAnchor=false){
 const r=routes.get(id),p=r?.points[index];if(!p||!valid(xyz)||p.anchor&&!breakAnchor)return false;
 p.xyz=pos(xyz);if(breakAnchor)p.anchor=null;selectedPoint=index;invalidate();return true;
}
function move(id,index,xyz){const r=routes.get(id);if(!r||!r.points[index]||r.points[index].anchor)return false;
 snapshot();return setPoint(id,index,xyz);
}
function setAnchor(id,index,ref){
 const p=routes.get(id)?.points[index],a=mag(ref);if(!p||!a)return false;
 const world=window.AstralChalkboardXYZ3D?.anchors?.(a.uid)?.find(x=>x.role===a.role)?.point;
 if(!valid(world))return false;
 snapshot();p.anchor=a;p.xyz=pos(world);invalidate();return true;
}
function detach(id,index){const p=routes.get(id)?.points[index];if(!p||!p.anchor)return false;
 snapshot();p.xyz=pointAt(p);p.anchor=null;invalidate();return true;
}
function snap(id,index){const p=routes.get(id)?.points[index];if(!p)return false;
 const a=bridge()?.nearestAnchor?.(pointAt(p));return a&&dist(a.position,pointAt(p))<=.38?setAnchor(id,index,a):false;
}
function removePoint(id,index){const r=routes.get(id);if(!r||index<0||index>=r.points.length)return false;
 snapshot();r.points.splice(index,1);selectedPoint=Math.min(index,r.points.length-1);invalidate();return true;
}
function deleteRoute(id){if(!routes.has(id))return false;snapshot();routes.delete(id);
 if(selectedId===id){selectedId=routes.keys().next().value||null;selectedPoint=-1;}
 invalidate();return true;}
function invalidate(){bridge()?.invalidate?.();}
function setVisible(on){visible=!!on;if(!visible){gesture=null;mode='camera';}invalidate();}
function setMode(value){if(!['camera','draw','point','edit'].includes(value))return false;mode=value;gesture=null;invalidate();return true;}
const add=(a,b)=>a.map((n,i)=>n+b[i]),mul=(a,k)=>a.map(n=>n*k);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const n=Math.hypot(...a);return n>1e-8?mul(a,1/n):null;};
const tri=(a,b,c,col)=>({v:[a,b,c],c:col});
function tube(a,b,faces){
 const tangent=unit(b.map((n,i)=>n-a[i]));if(!tangent)return;
 const n=unit(cross(tangent,Math.abs(tangent[1])<.84?[0,1,0]:[1,0,0]));if(!n)return;
 const q=unit(cross(tangent,n));const c=[.24,.92,.91];
 for(const normal of [n,q]){
  const d=mul(normal,.013),p=add(a,d),r=add(b,d),s=add(a,mul(d,-1)),v=add(b,mul(d,-1));
  faces.push(tri(p,r,s,c),tri(s,r,v,c));
 }
}
function diamond(at,color){
 const r=.045,px=[r,0,0],py=[0,r,0],pz=[0,0,r];
 const p=[add(at,px),add(at,mul(px,-1)),add(at,py),add(at,mul(py,-1)),add(at,pz),add(at,mul(pz,-1))];
 return [[0,2,4],[4,2,1],[1,2,5],[5,2,0],[4,3,0],[1,3,4],[5,3,1],[0,3,5]].map(([a,b,c])=>tri(p[a],p[b],p[c],color));
}
function polygons(){
 if(!visible)return [];
 const r=routes.get(selectedId);if(!r)return [];
 const world=r.points.map(pointAt),faces=[];
 for(let i=1;i<world.length;i++){if(faces.length>=310)break;tube(world[i-1],world[i],faces);}
 const marks=new Set([0,world.length-1,selectedPoint]);
 for(let i=0;i<world.length;i+=Math.max(1,Math.ceil(world.length/12)))marks.add(i);
 for(const i of marks)if(world[i])faces.push(...diamond(world[i],i===selectedPoint?[1,.78,.18]:r.points[i]?.anchor?[1,.34,.72]:[.30,.86,1]));
 return faces.slice(0,430);
}
function bridgePoint(e,z=drawZ){const p=bridge()?.screenWorld?.(e.clientX,e.clientY,z);
 return valid(p)?pos(p):null;
}
function nearestVertex(e){const r=routes.get(selectedId);if(!r)return -1;
 let best=-1,d=36;
 r.points.forEach((p,i)=>{const q=bridge()?.project?.(pointAt(p));if(!q)return;
  const n=Math.hypot(q.x-e.clientX,q.y-e.clientY);if(n<d){d=n;best=i;}});
 return best;
}
function commit(){context?.save?.();context?.refresh?.();}
function sync(){invalidate();context?.refreshPanel?.();}
function installInput(stage,canvas){
 if(stage.dataset.astralRouteD07a)return;
 stage.dataset.astralRouteD07a='1';
 const eligible=e=>visible&&mode!=='camera'&&(e.target===canvas||canvas.contains(e.target));
 const swallow=e=>{e.preventDefault();e.stopImmediatePropagation();};
 stage.addEventListener('pointerdown',e=>{
  if(!eligible(e))return;
  swallow(e);
  if(gesture){gesture.cancel=true;return;}
  if(e.pointerType==='mouse'&&e.button!==0)return;
  const r=routes.get(selectedId);if(!r)return;
  if(mode==='edit'){
   const idx=nearestVertex(e);if(idx<0)return;
   selectedPoint=idx;gesture={id:e.pointerId,kind:'edit',index:idx,changed:false,cancel:false};
   sync();
  }else{
   const xyz=bridgePoint(e);if(!xyz)return;
   snapshot();addPoint(r.id,xyz);
   gesture={id:e.pointerId,kind:mode,index:selectedPoint,lastX:e.clientX,lastY:e.clientY,changed:true,cancel:false};
   sync();
  }
  try{canvas.setPointerCapture?.(e.pointerId)}catch{}
 },true);
 stage.addEventListener('pointermove',e=>{
  if(!gesture||e.pointerId!==gesture.id||!visible)return;
  swallow(e);if(gesture.cancel)return;
  const r=routes.get(selectedId);if(!r)return;
  const xyz=bridgePoint(e,gesture.kind==='edit'?r.points[gesture.index]?.xyz[2]:drawZ);if(!xyz)return;
  if(gesture.kind==='draw'){
   if(Math.hypot(e.clientX-gesture.lastX,e.clientY-gesture.lastY)<9)return;
   if(addPoint(r.id,xyz)){gesture.lastX=e.clientX;gesture.lastY=e.clientY;gesture.changed=true;}
  }else if(gesture.kind==='edit'){
   if(r.points[gesture.index]?.anchor)return;
   if(!gesture.changed){snapshot();gesture.changed=true;}
   setPoint(r.id,gesture.index,xyz);
  }
 },true);
 function finish(e){if(!gesture||e.pointerId!==gesture.id||!visible)return;
  swallow(e);const done=gesture;gesture=null;
  try{canvas.releasePointerCapture?.(e.pointerId)}catch{}
  if(done.changed){commit();sync();}
 }
 stage.addEventListener('pointerup',finish,true);stage.addEventListener('pointercancel',finish,true);
}
function renderPanel(parent,ctx){
 context=ctx;setVisible(panelVisibility);
 const owner=ctx.owner?.(),own=owner&&bridge()?.resolve?.(owner);
 if(selectedId&&!routes.has(selectedId))selectedId=null;
 if(own&&(!selectedId||routes.get(selectedId)?.ownerId!==owner)){
  selectedId=list(owner)[0]?.id||null;selectedPoint=-1;
 }
 const row=(cls='anim-library')=>{const e=document.createElement('div');e.className=cls;parent.append(e);return e;};
 const b=(label,fn,parentNode)=>{const e=document.createElement('button');e.type='button';e.textContent=label;e.onclick=fn;parentNode.append(e);return e;};
 const tip=document.createElement('p');tip.className='anim-note';
 tip.textContent=tr('3D-reitti on hahmosta riippumaton XYZ-kohde. D07a muokkaa reittiä; hahmo seuraa sitä vasta D07b:ssä.',
 'Routes are reusable 3D XYZ objects. D07a edits routes; the actor follows in D07b.');parent.append(tip);
 if(!own){b(tr('Valitse hahmo','Choose actor'),()=>ctx.chooseActor?.(),row());return;}
 const target=document.createElement('p');target.className='anim-note';target.textContent=tr('Hahmo: ','Actor: ')+own.name;parent.append(target);
 const routesFor=list(owner),choices=row();
 for(const [i,r] of routesFor.entries()){
  const button=b(tr('Reitti ','Route ')+(i+1),()=>{choose(r.id);sync()},choices);
  button.setAttribute('aria-pressed',String(selectedId===r.id));
 }
 b(tr('+ Uusi reitti','+ New route'),()=>{if(create(owner)){commit();sync();}},choices).disabled=routes.size>=MAX_ROUTES;
 const current=routes.get(selectedId);
 if(!current){const n=document.createElement('p');n.textContent=tr('Lisää reitti aloittaaksesi.','Add a route to begin.');parent.append(n);return;}
 const visibility=row();
 const toggle=b(visible?tr('Piilota reitti','Hide route'):tr('Näytä reitti','Show route'),()=>{panelVisibility=!visible;setVisible(panelVisibility);sync();},visibility);
 toggle.setAttribute('aria-pressed',String(visible));
 const tools=row();
 for(const [kind,fi,en] of [['camera','Kamera','Camera'],['draw','Piirrä','Draw'],['point','Piste','Point'],['edit','Muokkaa','Edit']]){
  const button=b(tr(fi,en),()=>{if(kind!=='camera'){panelVisibility=true;setVisible(true);}setMode(kind);sync();},tools);button.setAttribute('aria-pressed',String(mode===kind));
 }
 const info=document.createElement('p');info.className='anim-note';
 info.textContent=tr('Kamera: käännä ja zoomaa normaalisti. Piirrä: vedä. Piste: napauta. Muokkaa: vedä keltaista pistettä.','Camera: orbit and zoom. Draw: drag. Point: tap. Edit: drag the yellow point.');parent.append(info);
 const status=document.createElement('p');status.className='anim-note';status.setAttribute('role','status');
 status.textContent=tr('Reitillä ','Route contains ')+current.points.length+tr(' XYZ-pistettä · piirron Z ',' XYZ points · drawing Z ')+drawZ.toFixed(2);
 parent.append(status);
 const depth=row();
 b('Z −',()=>{depthStep(-.1);commit();sync()},depth);
 b('Z +',()=>{depthStep(.1);commit();sync()},depth);
 b(tr('Edellinen piste','Previous point'),()=>{selectedPoint=Math.max(0,selectedPoint-1);sync()},depth).disabled=!current.points.length;
 b(tr('Seuraava piste','Next point'),()=>{selectedPoint=Math.min(current.points.length-1,selectedPoint+1);sync()},depth).disabled=!current.points.length;
 const tools2=row();
 b(tr('Kiinnitä magneettiin','Snap to magnet'),()=>{if(snap(selectedId,selectedPoint)){commit();sync();}},tools2).disabled=selectedPoint<0;
 b(tr('Irrota magneetti','Release magnet'),()=>{if(detach(selectedId,selectedPoint)){commit();sync();}},tools2).disabled=selectedPoint<0;
 b(tr('Poista piste','Delete point'),()=>{if(removePoint(selectedId,selectedPoint)){commit();sync();}},tools2).disabled=selectedPoint<0;
 const tools3=row();
 b(tr('Kumoa','Undo'),()=>{if(undo()){commit();sync();}},tools3).disabled=!history.length;
 b(tr('Palauta','Redo'),()=>{if(redo()){commit();sync();}},tools3).disabled=!future.length;
 b(tr('Poista reitti','Delete route'),()=>{if(deleteRoute(selectedId)){commit();sync();}},tools3);
 installInput(document.getElementById('stage'),document.getElementById('astral-3d-canvas'));
}
function depthStep(delta){const r=routes.get(selectedId),p=r?.points[selectedPoint];
 if(mode==='edit'&&p){if(p.anchor)return false;return move(selectedId,selectedPoint,[p.xyz[0],p.xyz[1],Math.max(-12,Math.min(12,p.xyz[2]+delta))]);}
 drawZ=Math.max(-12,Math.min(12,+(drawZ+delta).toFixed(2)));return true;
}
window.AstralRoutesD07a=Object.freeze({version:'D07a',MAX_ROUTES,MAX_POINTS,restore,serialize,create,choose,get,list,coords,
 append,move,setPoint,setAnchor,detach,snap,removePoint,deleteRoute,undo,redo,polygons,setVisible,setMode,
 renderPanel,status:()=>({selectedId,selectedPoint,visible,mode,drawZ,count:routes.size})});
})();