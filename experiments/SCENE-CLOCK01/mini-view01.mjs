// MENU-CORE02 F/G: one native renderer, one world and one set of anchors.
// Installed inside the native renderer closure. No separate scene, canvas or clock.
export function miniViewRuntime(){
 const tr=(fi,english)=>en?english:fi;
 const directions=[['front','⊙','Edestä','Front'],['back','⊗','Takaa','Back'],['left','←','Vasemmalta','Left'],['right','→','Oikealta','Right'],['top','↑','Ylhäältä','Top'],['bottom','↓','Alhaalta','Bottom']];
 let root,head,view,tools,popup,markers,heading,directionButton,anchorButtons={},rabbit,box=null,open=false,initialized=false,rendered=0,lastPass=null,pick=null,choice=null;
 let ortho={direction:'front',roll:0,focus:[0,0,0],distance:6,zoom:1};
 let perspective={yaw:0,pitch:0,focus:[0,0,0],distance:6,zoom:1,travel:false,eye:null};
 const copy=o=>({...o,focus:o.focus.slice(),...(o.eye?{eye:o.eye.slice()}: {})});
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const scope=()=>e2Scope()&&document.documentElement.classList.contains('menu-core02-unified-entry');
 const mode=()=>e2View?'3d':'2d';
 const cam=()=>mode()==='2d'?ortho:perspective;
 const eligible=()=>scope()&&active&&!!gl&&stage.classList.contains('menu-core02-skin')&&!cam01PresentationLocked()&&!document.querySelector('dialog[open]')&&['canvas','native-tool','native-workspace'].includes(document.body.dataset.menuCore01Owner);
 const canOpen=()=>scope()&&active&&loaded&&!!gl&&eligible();
 const transaction=()=>!!drawing||!!cam01ErasePending||!!pointers.size||!!window.AstralK055NScene?.status?.().active||!!window.AstralGestureD07e?.status?.().armed||!!window.AstralJointD07f?.status?.().armed||window.AstralAnimator?.scene?.().mode==='place';
 const canSwap=()=>!transaction()&&!actorUiToolOwnsPointer()&&!gyroEnabled;
 function mainOrtho(){return {direction:e2View||e2Last,roll:e2Roll,focus:e2Focus.slice(),distance:e2Distance,zoom:e2Zoom};}
 function mainPerspective(){return freeCam.pose();}
 function initial(){
  const p=mainPerspective();
  ortho={...mainOrtho(),focus:p.focus.slice(),distance:p.distance,zoom:p.zoom};
  perspective=p;
  if(e2View){perspective.focus=e2Focus.slice();perspective.distance=e2Distance;perspective.zoom=e2Zoom;perspective.eye=null;perspective.travel=false;}
  const pts=strokes.flatMap(s=>s.points||[]).filter(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite));
  if(!e2View&&pts.length){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const q of pts)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],q[k]);hi[k]=Math.max(hi[k],q[k]);}ortho.focus=lo.map((v,i)=>(v+hi[i])/2);ortho.distance=Math.max(.6,Math.hypot(...hi.map((v,i)=>v-lo[i]))*2.7);ortho.zoom=1;}
  initialized=true;
 }
 function layout(){
  if(!root)return false;
  const r=canvas.getBoundingClientRect();
  if(r.width<190||r.height<155)return false;
  if(!box)box={w:Math.min(270,r.width*.78),h:Math.min(260,r.height*.65),x:r.width,y:6};
  box.w=clamp(box.w,Math.min(190,r.width-8),r.width-8);
  box.h=clamp(box.h,Math.min(155,r.height-8),r.height-8);
  box.x=clamp(box.x,4,r.width-box.w-4);box.y=clamp(box.y,4,r.height-box.h-4);
  const next={left:box.x+'px',top:box.y+'px',width:box.w+'px',height:box.h+'px'};for(const [k,v] of Object.entries(next))if(root.style[k]!==v)root.style[k]=v;
  return true;
 }
 function update(){
  if(!root)return false;
  const show=open&&eligible()&&layout();
  if(root.hidden===show)root.hidden=!show;
  if(!show){closePopup();return false;}
  if(freeCam.settings().horizon)perspective.roll=0;
  const m=mode();
  const label=tr('Apuikkuna','Auxiliary view')+' · '+(m==='2d'?'2D':'3D');if(heading.textContent!==label)heading.textContent=label;
  if(directionButton.hidden!==(m!=='2d'))directionButton.hidden=m!=='2d';
  const state=b13cState();
  for(const name of ['A','B']){
   const pressed=String(state.selecting===name),txt=name+(state[name]?.locked?' 🔒':'');
   if(anchorButtons[name].getAttribute('aria-pressed')!==pressed)anchorButtons[name].setAttribute('aria-pressed',pressed);
   if(anchorButtons[name].textContent!==txt)anchorButtons[name].textContent=txt;
  }
  if(rabbit?.getAttribute('aria-expanded')!==String(open))rabbit?.setAttribute('aria-expanded',String(open));
  return true;
 }
 function closePopup(){if(popup){popup.hidden=true;popup.replaceChildren();}choice=null;}
 function toggle(force){
  if(!root)install();
  if(!root)return false;
  const next=typeof force==='boolean'?force:!open;
  if(next&&!canOpen())return false;
  if(next&&!initialized)initial();
  open=next;if(!open)closePopup();rabbit?.setAttribute('aria-expanded',String(open));update();schedule();return true;
 }
 function setDirection(d){
  if(mode()!=='2d'||!directions.some(q=>q[0]===d))return false;
  ortho.direction=d;closePopup();schedule();return true;
 }
 function rotate(delta){if(mode()!=='2d')return false;ortho.roll=delta===0?0:(ortho.roll+delta+4)%4;schedule();return true;}
 function swap(){
  if(!open||!eligible()||!canSwap())return false;
  cameraStopTween();closePopup();
  if(e2View){
   ortho=mainOrtho();const p=copy(perspective);
   yaw=p.yaw;pitch=p.pitch;freeCam.setRoll(p.roll||0);zoom=p.zoom;cameraFocus=p.focus;cameraDistance=p.distance;
   cameraTravelActive=p.travel;cameraEyePosition=p.eye||null;
   e2View=null;
  }else{
   perspective=mainPerspective();const o=copy(ortho);
   e2View=o.direction;e2Last=o.direction;e2Roll=o.roll;e2Focus=o.focus;e2Distance=o.distance;e2Zoom=o.zoom;e2Initialized=true;
  }
  update();schedule();return true;
 }
 function projector(){
  const r=view?.getBoundingClientRect();if(!r?.width||!r.height)return null;
  if(mode()==='2d'){
   const o=ortho;const p=e2Projection({...o,width:r.width,height:r.height,left:r.left,top:r.top});
   return p&&{...p,ortho:true};
  }
  const p=perspective,b=freeCameraMath().basis(p.yaw,p.pitch,p.roll||0);
  return {ortho:false,scale:1.6*p.zoom*r.height/p.distance,basis:()=>({right:b.right,up:b.up,normal:b.back}),project:q=>freeCam.projectPose(p,q,r)};
 }
 // Reuse the auxiliary projection only for the duration of a native pick.
 function withPickProjection(fn){
  if(!open||!eligible()||typeof fn!=='function')return [];
  const p=projector();if(!p)return [];
  const previous=pick;pick=p;try{return fn();}finally{pick=previous;}
 }
 function pickProjection(q){
  if(!pick)return null;const p=pick.project(q);
  return p?{...p,depth:pick.ortho?p.depth/100:p.depth}:{x:NaN,y:NaN,depth:3.6};
 }
 function pan(dx,dy){
  const p=projector();if(!p)return;const b=p.basis(),c=cam();
  if(mode()==='3d')perspective=freeCam.moved(perspective,dx,dy,0,view.clientHeight);
  else c.focus=c.focus.map((v,i)=>v+(-dx*b.right[i]+dy*b.up[i])/p.scale*freeCam.settings().pan/100);
  schedule();
 }
 function orbit(dx,dy){
  if(mode()==='2d'){pan(dx,dy);return;}
  perspective=freeCam.turned(perspective,dx,dy);schedule();
 }
 function zoomBy(f){
  if(!Number.isFinite(f)||f<=0)return;if(mode()==='3d')perspective=freeCam.moved(perspective,0,0,Math.log(f),view.clientHeight);else ortho.zoom=clamp(ortho.zoom*Math.pow(f,freeCam.settings().zoom/100),.04,30);schedule();
 }
 function arm(name){
  if(transaction()||actorUiDrawArmed||n3Mode!=='off'||abRouteMode||k055pArmed||gyroEnabled)return false;
  closePopup();const ok=b13cChoose(name);update();schedule();return ok;
 }
 function applyHit(h,armed){
  if(!h||transaction()||actorUiDrawArmed||!eligible()||b13cTarget!==armed)return false;
  if(armed&&magnetOn){if(!b13cBind(armed,h))return false;}
  else if(b13Selecting&&magnetOn){
   b13Locked=h.point.slice();b13bSelectedKind=h.kind;b13Selecting=false;magnetOn=false;b13Candidate=null;
   b13StopContinuation();b13SyncUI();
  }else if(!b13c6FocusHit(h))return false;
  closePopup();schedule();return true;
 }
 function chooseAt(x,y){
  if(!open||!eligible()||transaction()||actorUiDrawArmed||n3Mode!=='off'||abRouteMode||k055pArmed)return false;
  const p=projector();if(!p)return false;let hits;
  pick=p;try{hits=b13bFind({clientX:x,clientY:y},true,true);}finally{pick=null;}
  if(!hits?.length){closePopup();return false;}
  const armed=b13cTarget;
  if(hits.length===1)return applyHit(hits[0],armed);
  closePopup();choice={armed,hits:hits.map(h=>({...h,ref:b13cMakeRef(h),source:strokes[h.stroke]}))};
  const title=document.createElement('span');title.textContent=tr('Valitse magneettipiste','Choose snap point');popup.append(title);
  choice.hits.forEach((h,i)=>{
   const b=button((i+1)+' · '+h.point.map(v=>v.toFixed(2)).join(' / '),b13bDescribe(h.kind),b13bDescribe(h.kind),()=>{
    if(!choice||choice.armed!==b13cTarget||!strokes.includes(h.source))return closePopup();
    const q=b13cResolve(h.ref);if(!q||b13bDist(q,h.point)>.005)return closePopup();
    applyHit({...h,stroke:strokes.indexOf(h.source),point:q},armed);
   });b.dataset.miniCandidate=String(i);popup.append(b);
  });
  popup.append(button(tr('Sulje','Close'),'Sulje ehdokkaat','Close candidates',closePopup));
  popup.hidden=false;return true;
 }
 function showDirections(){
  if(mode()!=='2d')return;
  if(!popup.hidden&&!choice){closePopup();return;}
  closePopup();
  for(const [d,txt,fi,english] of directions){const b=button(txt,fi,english,()=>setDirection(d));b.dataset.miniDirection=d;b.setAttribute('aria-pressed',String(ortho.direction===d));popup.append(b);}
  for(const [n,txt,fi,english] of [[-1,'↶','Kierrä vasemmalle','Rotate left'],[1,'↷','Kierrä oikealle','Rotate right'],[0,'0°','Nollaa kierto','Reset rotation']])popup.append(button(txt,fi,english,()=>rotate(n)));
  popup.hidden=false;
 }
 function button(txt,fi,english,fn,id){
  const b=document.createElement('button');b.type='button';if(id)b.id=id;b.textContent=txt;b.title=tr(fi,english);b.setAttribute('aria-label',b.title);b.onclick=fn;return b;
 }
 function make(tag,id){const el=document.createElement(tag);el.id=id;return el;}
 function install(){
  if(root||!scope()||!gl)return;
  rabbit=document.getElementById('rabbit');if(!rabbit)return;
  root=make('section','astral-mini-view01');root.hidden=true;root.setAttribute('aria-label',tr('Apuikkuna','Auxiliary view'));
  head=make('div','astral-mini-head');heading=make('span','astral-mini-heading');view=make('div','astral-mini-surface');tools=make('div','astral-mini-tools');popup=make('div','astral-mini-popup');popup.hidden=true;markers=make('div','astral-mini-markers');
  head.append(heading,button('⇄','Vaihda pää- ja apunäkymää','Swap main and auxiliary views',swap,'astral-mini-swap'),button('×','Sulje apuikkuna','Close auxiliary view',()=>toggle(false),'astral-mini-close'));
  view.append(markers,popup);
  directionButton=button('◇','Katselusuunta','View direction',showDirections,'astral-mini-directions');tools.append(directionButton);
  for(const name of ['A','B']){const b=button(name,'Valitse magneettipiste '+name,'Select anchor '+name,()=>arm(name),'astral-mini-anchor-'+name);anchorButtons[name]=b;tools.append(b);}
  const resize=button('↘','Muuta ikkunan kokoa','Resize window',()=>{},'astral-mini-resize');tools.append(resize);
  root.append(head,view,tools);wrap.append(root);
  const css=make('style','astral-mini-css');css.textContent='#astral-mini-view01{position:absolute;z-index:150;box-sizing:border-box;border:1px solid #bca578;border-radius:8px;overflow:hidden;background:transparent;color:#fff0d0;touch-action:none;user-select:none;pointer-events:auto;font:12px system-ui;display:flex;flex-direction:column}#astral-mini-view01[hidden],#astral-mini-view01 [hidden]{display:none!important}#astral-mini-head,#astral-mini-tools{display:flex;align-items:center;background:#162d43;flex:0 0 44px}#astral-mini-heading{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-left:5px;cursor:move}#astral-mini-surface{flex:1;min-height:0;position:relative;background:transparent;overflow:hidden;touch-action:none}#astral-mini-view01 button{min-width:44px;min-height:44px;border:1px solid #9a8b68;border-radius:4px;background:#28465c;color:#fff0d0;font:600 12px system-ui;touch-action:manipulation;padding:0 2px}#astral-mini-tools button{flex:1}#astral-mini-view01 button[aria-pressed=true]{background:#476d59}#astral-mini-popup{position:absolute;inset:0;overflow:auto;background:#162d43;z-index:2;display:flex;flex-wrap:wrap;align-content:flex-start;touch-action:pan-y}#astral-mini-popup span{width:100%;padding:4px}#astral-mini-popup button{flex:1 0 30%}#astral-mini-markers{position:absolute;inset:0;pointer-events:none;overflow:hidden}#astral-mini-markers span{position:absolute;transform:translate(-50%,-50%);border:1px solid #fff0d0;border-radius:50%;background:#223c50;color:white;min-width:13px;min-height:13px;text-align:center;font:700 10px system-ui}';
  document.head.append(css);
  rabbit.setAttribute('aria-label',tr('Avaa tai sulje apuikkuna','Open or close auxiliary view'));rabbit.setAttribute('aria-controls',root.id);rabbit.setAttribute('aria-expanded','false');
  rabbit.addEventListener('click',e=>{if(!scope()||!stage.classList.contains('menu-core02-skin'))return;e.preventDefault();e.stopImmediatePropagation();toggle();},true);
  const contacts=new Map(),gesture={};freeCam.resetGesture(gesture);let moved=false,press=null;
  function consume(e){if(e.cancelable)e.preventDefault();e.stopPropagation();}
  view.addEventListener('pointerdown',e=>{
   if(e.target.closest('#astral-mini-popup'))return;
   consume(e);if(contacts.size===0){moved=false;freeCam.resetGesture(gesture);press={x:e.clientX,y:e.clientY};}
   contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(contacts.size>1){moved=true;gesture.multi=true;}
   try{view.setPointerCapture(e.pointerId);}catch(_){}
  });
  const mid=a=>[(a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2],span=a=>Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);
  view.addEventListener('pointermove',e=>{
   if(!contacts.has(e.pointerId))return;consume(e);
   const before=[...contacts.values()],old=contacts.get(e.pointerId);
   contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});const after=[...contacts.values()];
   if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>7)moved=true;
   if(after.length===1&&moved&&!gesture.multi){if(mode()==='2d')pan(e.clientX-old.x,e.clientY-old.y);else{perspective=freeCam.oneGesture(perspective,e.clientX-old.x,e.clientY-old.y,view.clientHeight);schedule();}}
   if(after.length===2){const d=freeCam.pairGesture(gesture,before,after,mode()==='2d');if(!d)return;if(mode()==='2d'){if(d.kind==='pan')pan(d.dx,d.dy);if(d.kind==='zoom')zoomBy(Math.exp(d.log));}else{perspective=freeCam.pairPose(perspective,d,view.clientHeight);schedule();}}
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(type,e=>{
   if(!contacts.has(e.pointerId))return;consume(e);contacts.delete(e.pointerId);
   if(!contacts.size){freeCam.resetGesture(gesture);if(type==='pointerup'&&!moved)chooseAt(e.clientX,e.clientY);}
  });
  view.addEventListener('wheel',e=>{consume(e);zoomBy(Math.exp(clamp(-e.deltaY*.002,-.5,.5)));},{passive:false});
  function drag(handle,resizeMode){
   let p=null;
   handle.addEventListener('pointerdown',e=>{if(!resizeMode&&e.target.closest('button'))return;consume(e);p={id:e.pointerId,x:e.clientX,y:e.clientY,box:{...box}};try{handle.setPointerCapture(e.pointerId);}catch(_){}});
   handle.addEventListener('pointermove',e=>{if(p?.id!==e.pointerId)return;consume(e);const dx=e.clientX-p.x,dy=e.clientY-p.y;box=resizeMode?{...p.box,w:p.box.w+dx,h:p.box.h+dy}:{...p.box,x:p.box.x+dx,y:p.box.y+dy};layout();schedule();});
   for(const event of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(event,e=>{if(p?.id===e.pointerId){consume(e);p=null;}});
  }
  drag(head,false);drag(resize,true);
  new MutationObserver(()=>{if(open){update();schedule();}}).observe(document.body,{attributes:true,attributeFilter:['class','data-menu-core01-owner']});
  new ResizeObserver(()=>{if(open){update();schedule();}}).observe(wrap);
 }
 function mark(){
  if(!markers)return;const p=projector(),r=view.getBoundingClientRect();if(!p){if(markers.childElementCount)markers.replaceChildren();return;}let count=0;
  const st=b13cState(),entries=[];
  for(const name of ['A','B'])if(st[name]?.point&&!st[name].missing)entries.push({point:st[name].point,label:name+(st[name].locked?'':'·')});
  for(const v of b13c6Visible())entries.push({point:v.point,label:v.selected?'K':'·'});
  for(const e of entries){const q=p.project(e.point);if(!q||!Number.isFinite(q.x)||!Number.isFinite(q.y)||q.x<r.left||q.x>r.right||q.y<r.top||q.y>r.bottom)continue;const el=markers.children[count]||document.createElement('span');if(el.textContent!==e.label)el.textContent=e.label;const x=q.x-r.left+'px',y=q.y-r.top+'px';if(el.style.left!==x)el.style.left=x;if(el.style.top!==y)el.style.top=y;if(!el.parentNode)markers.append(el);count++;}while(markers.childElementCount>count)markers.lastElementChild.remove();
 }
 function uniforms(is2,o,p,aspect){
  const one=(name,v)=>gl.uniform1f(gl.getUniformLocation(program,name),v),three=(name,v)=>gl.uniform3fv(gl.getUniformLocation(program,name),new Float32Array(v));
  one('u_aspect',aspect);one('u_e2Active',is2?1:0);
  if(is2){const basis=e2Projection({...o,width:1,height:1}).basis();three('u_e2Right',basis.right);three('u_e2Up',basis.up);three('u_e2Normal',basis.normal);three('u_e2Focus',o.focus);one('u_e2Scale',3.2*o.zoom/o.distance);}
  else{one('u_freeRoll',p.roll||0);one('u_yaw',p.yaw);one('u_pitch',p.pitch);one('u_zoom',p.zoom);three('u_viewFocus',p.focus);one('u_viewDistance',p.distance);one('u_cameraTravel',p.travel?1:0);}
 }
 function paint(w,h,passes){
  if(!scope())return;if(!root)install();if(!open||!update()||!gl)return;
  const r=view.getBoundingClientRect(),c=canvas.getBoundingClientRect();
  const x=Math.round((r.left-c.left)*w/c.width),y=Math.round((c.bottom-r.bottom)*h/c.height),ww=Math.round(r.width*w/c.width),hh=Math.round(r.height*h/c.height);
  if(x<0||y<0||ww<1||hh<1||x+ww>w+1||y+hh>h+1)return;
  // Same vertex buffer, shaders and draw passes, clipped to one extra viewport.
  gl.enable(gl.SCISSOR_TEST);gl.scissor(x,y,ww,hh);gl.viewport(x,y,ww,hh);
  try{
   gl.depthMask(true);gl.clearColor(.045,.09,.16,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   uniforms(mode()==='2d',ortho,perspective,ww/hh);passes();
   lastPass={mode:mode(),viewport:[x,y,ww,hh]};rendered++;
  }finally{
   gl.depthMask(true);gl.disable(gl.SCISSOR_TEST);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);
   // Restore every main-view uniform, including perspective when main is 2D.
   uniforms(false,mainOrtho(),mainPerspective(),w/h);
   if(e2View)uniforms(true,mainOrtho(),mainPerspective(),w/h);
  }
  mark();
 }
 return Object.freeze({paint,pickProjection,withPickProjection,picking:()=>!!pick,orthographicPicking:()=>!!pick?.ortho,toggle,
  status:()=>({open,visible:!!root&&!root.hidden,mode:mode(),direction:ortho.direction,roll:ortho.roll,rendered,lastPass,box:box&&{...box},candidates:choice?.hits.length||0}),project:q=>open?projector()?.project(q)||null:null});
}
