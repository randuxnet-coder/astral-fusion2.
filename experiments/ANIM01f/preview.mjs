import {puppetGraph} from './whole-body-grab.mjs';
import {createGrabEditor} from './grab-editor.mjs';
if(window.__astralGrabTest){
 const graph=puppetGraph(await fetch('./anim01f-puppet.json').then(r=>{if(!r.ok)throw Error('Puppet asset '+r.status);return r.json();}));
 const A=window.AstralGrabNative;
 const handIds=Object.values(graph.parts).map(p=>p.end);
 const e=createGrabEditor(graph,{iterations:240,tolerance:1e-4});
 const initial=()=>Object.values(graph.points);
 let pointers=new Map(),mode='none',queued=null,raf=0,disposed=false,ready=false,drawn=0,gestureCount=0,lastMove=null,moveCount=0;
 const stage=document.getElementById('stage'),panel=document.createElement('section');
 panel.id='anim01f-panel';panel.setAttribute('aria-label','Sätkyukon tartuntatesti');
 const status=document.createElement('p');status.id='anim01f-status';status.setAttribute('role','status');
 const row=document.createElement('div');row.className='anim01f-row';
 const controls={};const button=(id,label,fn)=>{const b=document.createElement('button');b.id='anim01f-'+id;b.textContent=label;b.type='button';b.onclick=()=>{fn();render();};row.append(b);controls[id]=b;};
 const clearPending=()=>{if(raf)cancelAnimationFrame(raf);raf=0;queued=null;};
 const flush=()=>{if(raf)cancelAnimationFrame(raf);raf=0;if(queued){const p=queued;queued=null;const ok=e.move(p);lastMove={ok,reason:e.state().reason,pixel:p.slice()};moveCount++;render();}};
 button('commit','Hyväksy',()=>{flush();if(!pointers.size)e.commit();});
 button('cancel','Peruuta',()=>{clearPending();e.cancel();});
 button('undo','Kumoa',()=>e.undo());
 button('redo','Uudelleen',()=>e.redo());
 button('pin','Lukitse jalat',()=>{const s=e.state();if(!s.editing)e.setPins(s.pins.length?[]:[graph.parts.lca.end,graph.parts.rca.end].filter(x=>x!==s.selected));});
 button('center','Keskitä',()=>{if(!pointers.size){if(e.state().gesture==='edit')e.lift();A.frame(Object.values(e.state().points));}});
 const link=document.createElement('a');link.href='/liitutaulu/';link.textContent='Palaa liitutauluun';
 panel.append(status,row,link);stage.append(panel);
 const css=document.createElement('style');css.textContent=`
 body.anim01f-preview #stage>:not(#board-wrap):not(#anim01f-panel){display:none!important;visibility:hidden!important;pointer-events:none!important}
 body.anim01f-preview #board-wrap{left:0!important;right:0!important;top:0!important;bottom:var(--anim01f-panel-height,150px)!important;width:100%!important;height:auto!important;visibility:visible!important;z-index:2200!important}
 body.anim01f-preview #board-wrap>*:not(#astral-3d-canvas){display:none!important;visibility:hidden!important;pointer-events:none!important}
 body.anim01f-preview #astral-3d-canvas{visibility:visible!important;touch-action:none!important}
 #anim01f-panel{position:absolute;left:0;right:0;bottom:0;z-index:4000;background:#10293c;color:#fff;padding:6px 8px max(6px,env(safe-area-inset-bottom));font:12px system-ui;text-align:center}
 #anim01f-panel p{margin:0 0 5px;min-height:17px}#anim01f-panel .anim01f-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
 #anim01f-panel button{min-height:44px;padding:3px;border:1px solid #9bb6c6;border-radius:7px;color:white;background:#29495f;touch-action:manipulation}#anim01f-panel button:disabled{opacity:.45}
 #anim01f-panel a{color:#dbe7ed;font-size:11px;display:inline-block;margin-top:3px}
 @media(orientation:landscape){#anim01f-panel .anim01f-row{grid-template-columns:repeat(6,minmax(0,1fr));}}
 `;document.head.append(css);
 document.body.classList.add('anim01f-preview');
 // Legacy dock descendants can override inherited visibility/pointer-events.
 // Remove their containing boxes from layout, only within this opt-in preview.
 const wrap=document.getElementById('board-wrap'),canvas=A.canvas();
 // Keep the native canvas and preview panel in their original DOM tree.
 // Isolate sibling branches along BOTH paths all the way to body: legacy
 // toolbars may be inserted outside #stage, including fixed-position overlays.
 const keep=new Set(),parents=new Set();
 for(const leaf of [canvas,panel])for(let node=leaf;node&&node!==document.body;node=node.parentElement){
  keep.add(node);if(node.parentElement)parents.add(node.parentElement);
 }
 const hidden=new Map();
 const hide=child=>{
  if(keep.has(child)||['SCRIPT','STYLE','LINK','TEMPLATE'].includes(child.tagName))return;
  if(!hidden.has(child))hidden.set(child,{display:child.style.getPropertyValue('display'),priority:child.style.getPropertyPriority('display'),inert:child.inert});
  if(child.style.getPropertyValue('display')!=='none'||child.style.getPropertyPriority('display')!=='important')child.style.setProperty('display','none','important');
  if(!child.inert)child.inert=true;
 };
 const isolate=()=>{for(const parent of parents)for(const child of parent.children)hide(child);};
 // Observe child insertions on protected paths and direct changes to hidden
 // roots. Do not observe the full scene subtree or renderer's per-frame DOM.
 const isolationObserver=new MutationObserver(records=>{
  for(const record of records)if(record.type==='childList')isolate();else if(hidden.has(record.target))hide(record.target);
  for(const node of hidden.keys())if(node.isConnected)isolationObserver.observe(node,{attributes:true,attributeFilter:['style','inert']});
 });
 isolate();
 for(const parent of parents)isolationObserver.observe(parent,{childList:true});
 for(const node of hidden.keys())isolationObserver.observe(node,{attributes:true,attributeFilter:['style','inert']});
 window.addEventListener('pagehide',()=>{isolationObserver.disconnect();for(const [node,old] of hidden){node.inert=old.inert;if(old.display)node.style.setProperty('display',old.display,old.priority);else node.style.removeProperty('display');}},{once:true});

 // Native styles previously left top at 176px despite the preview CSS.
 // Use explicit preview-local inline priority and the measured panel height.
 for(const [key,value] of Object.entries({position:'absolute',left:'0',right:'0',top:'0',bottom:'var(--anim01f-panel-height,150px)',width:'100%',height:'auto',visibility:'visible','z-index':'2200'}))wrap.style.setProperty(key,value,'important');
 panel.style.setProperty('z-index','2147483000','important');
 panel.style.setProperty('pointer-events','auto','important');
 for(const b of Object.values(controls))b.style.setProperty('pointer-events','auto','important');
 canvas.style.setProperty('touch-action','none','important');
 const syncLayout=()=>{stage.style.setProperty('--anim01f-panel-height',Math.ceil(panel.getBoundingClientRect().height)+'px');};syncLayout();
 const layoutObserver=new ResizeObserver(()=>{syncLayout();if(ready)A.redraw();});layoutObserver.observe(panel);
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=v=>mul(v,1/(Math.hypot(...v)||1));
 function rod(a,b,r,c){
  const v=unit(sub(b,a)),u=unit(cross(v,Math.abs(v[1])<.8?[0,1,0]:[1,0,0])),w=cross(v,u),out=[];
  for(let i=0;i<8;i++){const q=k=>add(mul(u,r*Math.cos(k*Math.PI/4)),mul(w,r*Math.sin(k*Math.PI/4))),p=q(i),n=q(i+1);out.push({v:[add(a,p),add(a,n),add(b,n),add(b,p)],c});}return out;
 }
 function dot(p,r,c){const v=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(q=>add(p,mul(q,r)));return [[0,2,4],[4,2,1],[1,2,5],[5,2,0],[4,3,0],[1,3,4],[5,3,1],[0,3,5]].map(f=>({v:f.map(i=>v[i]),c}));}
 function polygons(){const s=e.state(),out=[];for(const [name,p] of Object.entries(graph.parts))out.push(...rod(s.points[p.start],s.points[p.end],name==='torso'?.04:.022,[.72,.82,.86]));for(const id of Object.keys(s.points))out.push(...dot(s.points[id],id===s.selected?.045:.023,id===s.selected?[1,.76,.18]:s.pins.includes(id)?[.32,1,.5]:[.35,.64,.86]));drawn=out.length;return out;}
 function render(){const s=e.state();status.textContent=s.blocked?'Asentoa ei ratkaistu – viimeinen kelvollinen asento':s.gesture==='camera'?'Kamera – tartunta säilyy':s.editing?'Vedä tai vaihda kameraa, lopuksi hyväksy':'Tartu niveleen · kaksi sormea kameraan';controls.commit.disabled=!s.editing||s.blocked||pointers.size>0;controls.cancel.disabled=!s.editing;controls.undo.disabled=!s.canUndo;controls.redo.disabled=!s.canRedo;controls.pin.disabled=s.editing;controls.pin.textContent=s.pins.length?'Vapauta jalat':'Lukitse jalat';A.redraw();}
 const pick=(x,y)=>{const s=e.state();let best=null,min=38;for(const id of handIds){if(s.pins.includes(id))continue;const q=A.project(s.points[id]),d=Math.hypot(q.x-x,q.y-y);if(d<min){min=d;best=id;}}return best;};
 const dist=a=>Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);
 function pointer(ev){
  if(disposed||!ready||!A.status().active)return false;
  const id=ev.pointerId,pt=[ev.clientX,ev.clientY],type=ev.type;
  if(type==='pointerdown'){
   if(ev.target!==A.canvas()||ev.button>0)return false;
   if(pointers.size>=2)return true;
   pointers.set(id,pt);try{A.canvas().setPointerCapture(id)}catch{}
   if(pointers.size===2){flush();if(e.state().gesture==='edit')e.cameraStart();mode='pair';render();return true;}
   const s=e.state();
   if(s.editing&&s.gesture==='paused'){mode=e.resume(pt,A.basis(s.points[s.selected]))?'grab':'none';}
   else {const k=pick(...pt);mode=k&&e.select(k)&&e.begin(pt,A.basis(s.points[k]))?'grab':'orbit';}
   render();return true;
  }
  if(!pointers.has(id))return false;
  if(type==='pointermove'){
   const before=[...pointers.values()],old=pointers.get(id);pointers.set(id,pt);const after=[...pointers.values()];
   if(mode==='pair'&&after.length===2){A.camera((pt[0]-old[0])*.5,(pt[1]-old[1])*.5,Math.max(.8,Math.min(1.25,dist(after)/Math.max(1,dist(before)))));gestureCount++;}
   else if(mode==='grab'&&after.length===1){queued=pt;if(!raf)raf=requestAnimationFrame(flush);}
   else if(mode==='orbit'&&after.length===1)A.camera(pt[0]-old[0],pt[1]-old[1]);
   return true;
  }
  if(type==='pointercancel'||type==='lostpointercapture'){clearPending();pointers.clear();e.cancel();mode='none';render();return true;}
  if(type==='pointerup'){
   flush();pointers.delete(id);
   if(mode==='pair'){if(e.state().gesture==='camera')e.cameraEnd();if(pointers.size===1&&e.state().editing){const s=e.state();mode=e.resume([...pointers.values()][0],A.basis(s.points[s.selected]))?'grab':'none';}else mode=pointers.size?'orbit':'none';}
   else if(!pointers.size){if(e.state().gesture==='edit')e.lift();mode='none';}
   render();return true;
  }return false;
 }
 window.AstralGrabPreview=Object.freeze({pointer,polygons,status:()=>({...e.state(),drawn,gestureCount,ready,moveCount,lastMove:lastMove?{...lastMove}:null,native:A.status()}),screen:id=>A.project(e.state().points[id]),handIds:()=>handIds.slice()});
 await A.activate();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));syncLayout();if(!A.frame(initial()))throw Error('Native camera framing failed');render();await new Promise(r=>requestAnimationFrame(r));ready=true;
}
