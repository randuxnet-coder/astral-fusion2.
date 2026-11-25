/* ASTRAL F2X-02: one-finger free-floating camera and centre reticle.
   Read-only geometry; no redefinition of original draw or magnet tools. */
(()=>{'use strict';
 const stage=document.getElementById('stage'),wrap=document.getElementById('board-wrap'),
       canvas=document.getElementById('astral-3d-canvas'),board=window.AstralBoard3D,
       picker=window.AstralB7Controller;
 if(!stage||!wrap||!canvas||!board?.getB2Draft||!picker?.choose||!board?.setB5Camera)return;
 if(document.getElementById('astral-f2x-aim-btn'))return;
 const en=document.documentElement.lang?.startsWith('en');
 const W=en?{start:'Aim / Float',stop:'Exit aiming',help:'1 finger: orbit · 2 fingers: zoom / move · tap: pick at crosshair',miss:'No magnet point under crosshair. Aim at an endpoint or crossing.',hit:'Point selected — continue the line with the magnet tools.'}:
 {start:'Tähtää / Kellu',stop:'Lopeta tähtäys',help:'1 sormi: kierrä · 2 sormea: zoomaa / siirrä · napauta: valitse tähtäimestä',miss:'Tähtäimessä ei ole magneettipistettä. Tähtää viivan päähän tai risteämään.',hit:'Piste valittu — jatka viivaa magneettityökaluilla.'};
 const style=document.createElement('style');style.id='astral-f2x-aim-style';style.textContent=`
 #stage #astral-f2x-aim-btn{position:absolute;left:8px;top:48px;z-index:30;min-width:92px;min-height:38px;padding:5px 8px;background:#18304ceb;color:#fdf1d1;border:1px solid #d6bc81;border-radius:11px;font:600 12px system-ui;touch-action:manipulation;box-shadow:0 2px 6px #08152477}
 #stage #astral-f2x-aim-btn[aria-pressed="true"]{background:#72522e;color:white;border-color:#ffe789}
 #stage[data-view="2d"] #astral-f2x-aim-btn{display:none!important}
 #astral-f2x-aim-layer{position:absolute;inset:0;z-index:21;touch-action:none;user-select:none;cursor:crosshair;background:transparent}
 #astral-f2x-aim-layer[hidden]{display:none!important}
 #astral-f2x-aim-crosshair{position:absolute;left:50%;top:50%;width:30px;height:30px;border:1.5px solid #fff5b6;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none;box-shadow:0 0 5px #17263c}
 #astral-f2x-aim-crosshair:before{content:'';position:absolute;left:50%;top:-9px;width:1.5px;height:46px;background:linear-gradient(#fff4ad 0 17%,transparent 17% 83%,#fff4ad 83%);transform:translateX(-50%)}
 #astral-f2x-aim-crosshair:after{content:'';position:absolute;top:50%;left:-9px;height:1.5px;width:46px;background:linear-gradient(to right,#fff4ad 0 17%,transparent 17% 83%,#fff4ad 83%);transform:translateY(-50%)}
 #astral-f2x-aim-note{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);width:calc(100% - 16px);max-width:340px;text-align:center;font:10px/1.3 system-ui;color:#fdf0cd;pointer-events:none;text-shadow:0 1px 3px #0b1326}
 #stage[data-astral-aim="true"] #astral-b7-point-panel{display:none!important}
 `;document.head.append(style);
 const button=document.createElement('button');button.id='astral-f2x-aim-btn';button.type='button';button.textContent='🎯 '+W.start;button.setAttribute('aria-pressed','false');button.setAttribute('aria-label',W.start);wrap.append(button);
 const layer=document.createElement('div');layer.id='astral-f2x-aim-layer';layer.hidden=true;
 layer.setAttribute('role','application');layer.setAttribute('aria-label',W.help);
 const sight=document.createElement('div');sight.id='astral-f2x-aim-crosshair';sight.setAttribute('aria-hidden','true');
 const note=document.createElement('div');note.id='astral-f2x-aim-note';note.textContent=W.help;
 layer.append(sight,note);wrap.append(layer);
 let active=false,wasMagnet=false,pointers=new Map(),gesture=null,orbits=0,pinches=0,taps=0,hits=0;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function current(){return board.getB2Draft().camera;}
 function setCamera(c){
  const yaw=((c.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  board.setB5Camera({...c,yaw,pitch:clamp(c.pitch,-1.48,1.48),zoom:clamp(c.zoom,.5,3.6),panX:clamp(c.panX??0,-1.8,1.8),panY:clamp(c.panY??0,-1.8,1.8)});
 }
 function start(){
  if(stage.dataset.view!=='3d')return;
  wasMagnet=picker.isMagnetActive?.()??false;
  picker.setMagnet(true);
  active=true;layer.hidden=false;stage.dataset.astralAim='true';button.textContent='✕ '+W.stop;
  button.setAttribute('aria-pressed','true');pointers.clear();gesture=null;note.textContent=W.help;
 }
 function stop(selected=false){
  if(!active)return;
  active=false;layer.hidden=true;delete stage.dataset.astralAim;button.textContent='🎯 '+W.start;
  button.setAttribute('aria-pressed','false');pointers.clear();gesture=null;
  if(!selected&&!wasMagnet)picker.setMagnet(false);
 }
 function pt(e){return {x:e.clientX,y:e.clientY};}
 function begin(e){
  if(!active)return;e.preventDefault();e.stopPropagation();
  try{layer.setPointerCapture(e.pointerId);}catch{}
  pointers.set(e.pointerId,pt(e));
  if(pointers.size===1){gesture={type:'one',id:e.pointerId,start:pt(e),prev:pt(e),moved:false};}
  else if(pointers.size===2){const ps=[...pointers.values()];gesture={type:'two',camera:current(),pair:ps.map(x=>({...x})),moved:true};}
  else gesture={type:'blocked',moved:true};
 }
 function move(e){
  if(!active||!pointers.has(e.pointerId))return;e.preventDefault();e.stopPropagation();
  const old=pointers.get(e.pointerId);pointers.set(e.pointerId,pt(e));
  if(pointers.size>=2&&gesture?.type==='two'){
   const ps=[...pointers.values()].slice(0,2),[a,b]=gesture.pair,[u,v]=ps;
   const d0=Math.max(12,Math.hypot(a.x-b.x,a.y-b.y)),d1=Math.max(12,Math.hypot(u.x-v.x,u.y-v.y));
   const rect=canvas.getBoundingClientRect(),h=Math.max(80,rect.height);
   const dx=((u.x+v.x)-(a.x+b.x))/2,dy=((u.y+v.y)-(a.y+b.y))/2;
   setCamera({...gesture.camera,zoom:gesture.camera.zoom*d1/d0,panX:(gesture.camera.panX??0)+dx*2/h,panY:(gesture.camera.panY??0)-dy*2/h});pinches++;return;
  }
  if(pointers.size!==1||gesture?.type!=='one'||gesture.id!==e.pointerId)return;
  if(Math.hypot(e.clientX-gesture.start.x,e.clientY-gesture.start.y)>8)gesture.moved=true;
  if(gesture.moved){const c=current();setCamera({...c,yaw:c.yaw+(e.clientX-old.x)*.009,pitch:c.pitch+(e.clientY-old.y)*.008});orbits++;}
  gesture.prev=pt(e);
 }
 function end(e){
  if(!active||!pointers.has(e.pointerId))return;e.preventDefault();e.stopPropagation();
  pointers.delete(e.pointerId);const g=gesture;
  if(pointers.size===1){const [id,p]=[...pointers.entries()][0];gesture={type:'one',id,start:p,prev:p,moved:true};return;}
  if(pointers.size){gesture={type:'blocked',moved:true};return;}
  gesture=null;
  if(g?.type==='one'&&!g.moved){
   taps++;picker.setMagnet(true);
   const r=canvas.getBoundingClientRect(),ok=picker.choose(r.left+r.width/2,r.top+r.height/2,true);
   if(ok){hits++;stop(true);}
   else note.textContent=W.miss;
  }
 }
 function cancel(){pointers.clear();gesture=null;}
 button.addEventListener('click',()=>active?stop():start());
 for(const [type,fn] of [['pointerdown',begin],['pointermove',move],['pointerup',end],['pointercancel',cancel],['lostpointercapture',cancel]])layer.addEventListener(type,fn);
 new MutationObserver(()=>{if(stage.dataset.view!=='3d')stop();}).observe(stage,{attributes:true,attributeFilter:['data-view']});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
 window.AstralF2XFreeAim=Object.freeze({version:'F2X-02',start,stop,getStatus:()=>({active,orbits,pinches,taps,hits,pointers:pointers.size,camera:current()})});
})();