/* ASTRAL D14c · Two terrain choices only: Piirrä 2D / Muokkaa 3D.
 * Same XYZ height mesh, same WebGL canvas and the existing undo/redo history.
 * 2D is a top-down projection; never an independent 2D drawing geometry. */
(()=>{'use strict';
if(window.AstralTerrainD14C)return;
const t=window.AstralTerrainD14B;
if(!t?.paintPath)return;
const fi=document.documentElement.lang!=='en',say=(a,b)=>fi?a:b;
const native=()=>window.AstralTerrainNativeD14C;
const canvas=document.getElementById('astral-3d-canvas');
const wrap=document.getElementById('board-wrap');
const stage=document.getElementById('stage');
if(!canvas||!wrap||!stage)return;
let mode=null,host=null,selected='raise',points=[],contacts=new Map(),wasPinch=false;
let feedback=null,controls=null,lastTime=0,lastGesture=null;
const selectOptions=[
 {id:'raise',fi:'Nosta',en:'Raise'},
 {id:'lower',fi:'Laske',en:'Lower'},
 {id:'flatten',fi:'Tasoita',en:'Flatten'},
 {id:'mountain',fi:'Vuori',en:'Mountain'},
 {id:'lake',fi:'Järvi',en:'Lake'},
 {id:'river',fi:'Joki',en:'River'},
 {id:'island',fi:'Saari',en:'Island'}
];
const displayButtons={};
function report(text){if(feedback)feedback.textContent=text}
function refresh(){
 for(const [name,b] of Object.entries(displayButtons)){
  b.setAttribute('aria-pressed',String(name===mode));
  b.style.background=name===mode?'#356956':'#21354a';
 }
 if(controls)controls.hidden=!mode;
}
function active(){
 return!!mode&&!!host?.isConnected&&host.open&&stage.dataset.view==='3d'&&
  document.body.id==='astral-3d-active';
}
function stop(){
 contacts.clear();points=[];wasPinch=false;lastGesture=null;
 mode=null;native()?.leave?.();refresh();
}
function ensureView(){
 if(stage.dataset.view!=='3d')document.getElementById('board-3d-toggle')?.click();
 return stage.dataset.view==='3d'&&document.body.id==='astral-3d-active';
}
function use(next){
 if(next!=='2d'&&next!=='3d')return false;
 if(!ensureView()){report(say('Avaa ensin Astralin 3D-näkymä.','Open the native Astral 3D view first.'));return false;}
 contacts.clear();points=[];wasPinch=false;
 if(!native()?.enter?.(next)){report(say('Kameratilaa ei voitu vaihtaa.','Cannot switch camera mode.'));return false;}
 mode=next;refresh();
 report(next==='2d'?
  say('Piirrä sormella ylhäältä nähtyä maastoa. Korkeus muuttuu oikeassa XYZ-mallissa.',
      'Draw on the top-view projection. Actual XYZ heights change.'):
  say('Kosketa ja vedä maaston pintaa. Kahdella sormella voit kiertää ja lähentää.',
      'Touch and drag on actual terrain. Use two fingers to orbit and zoom.'));
 return true;
}
function action(value){
 if(!selectOptions.some(x=>x.id===value))return false;
 selected=value;return true;
}
function marker(pt){
 // Update the existing XYZ marker only on completion; never write localStorage every pointermove.
 return pt;
}
function during(){
 const stamp=Date.now();
 if(stamp-lastTime>40){lastTime=stamp;window.AstralAnimationBridge?.invalidate?.()}
}
function trail(){
 if(!active()||points.length<2)return[];
 const faces=[],col=[.99,.71,.21];
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  if(len<.01)continue;
  const x=-dz/len*.012,z=dx/len*.012;
  const f=(p,s)=>[p[0]+s*x,(t.sample(p[0],p[1])??-.57)+.025,p[1]+s*z];
  faces.push({v:[f(a,1),f(a,-1),f(b,1)],c:col});
  faces.push({v:[f(a,-1),f(b,-1),f(b,1)],c:col});
 }
 return faces.slice(-384);
}
function commit(){
 if(!points.length)return false;
 const path=points.slice(0,512),last=path[path.length-1];
 let ok=false;
 if(['raise','lower','flatten','mountain'].includes(selected)){
  t.setBrush(last[0],last[1]);
  ok=t.paintPath(path,selected);
 }else{
  t.setBrush(last[0],last[1]);
  ok=t.edit(selected);
 }
 report(ok?say('Maastoon tehtiin yksi XYZ-muutos. Kumoa palauttaa koko vedon.',
               'One real XYZ terrain change. Undo restores the entire stroke.'):
          say('Tämä veto ei muuttanut maastoa. Valitse toinen kohta tai suurempi sivellin.',
              'This stroke did not change terrain. Try another location or a bigger brush.'));
 points=[];window.AstralAnimationBridge?.invalidate?.();return ok;
}
function hit(e){
 const p=native()?.pick?.(e.clientX,e.clientY);
 return Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p.every(q=>Math.abs(q)<=5)?p:null;
}
function capture(e){
 if(!active()||e.target!==canvas||e.button!==0)return;
 contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(contacts.size===1){
  wasPinch=false;points=[];
  const p=hit(e);if(p){points.push(p);marker(p);}
 }else{
  wasPinch=true;points=[];
  const c=[...contacts.values()];
  lastGesture={distance:Math.hypot(c[0].x-c[1].x,c[0].y-c[1].y),
   x:(c[0].x+c[1].x)/2,y:(c[0].y+c[1].y)/2};
 }
 canvas.setPointerCapture?.(e.pointerId);
 e.preventDefault();e.stopImmediatePropagation();
}
function dragging(e){
 if(!active()||!contacts.has(e.pointerId))return;
 contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(contacts.size>=2){
  const c=[...contacts.values()].slice(0,2);
  const current={distance:Math.hypot(c[0].x-c[1].x,c[0].y-c[1].y),
   x:(c[0].x+c[1].x)/2,y:(c[0].y+c[1].y)/2};
  if(lastGesture?.distance>.1&&current.distance>.1){
   native()?.gesture?.(current.x-lastGesture.x,current.y-lastGesture.y,
     Math.max(.78,Math.min(1.22,current.distance/lastGesture.distance)),mode);
  }
  lastGesture=current;
 }else if(!wasPinch){
  const p=hit(e),last=points[points.length-1];
  if(p&&(!last||Math.hypot(p[0]-last[0],p[1]-last[1])>.055)){
   if(points.length<512)points.push(p);
   during();
  }
 }
 e.preventDefault();e.stopImmediatePropagation();
}
function release(e){
 if(!contacts.has(e.pointerId))return;
 contacts.delete(e.pointerId);
 if(contacts.size===0){
  if(!wasPinch){
   const p=hit(e),prior=points[points.length-1];
   if(p&&(!prior||Math.hypot(p[0]-prior[0],p[1]-prior[1])>.035))points.push(p);
   if(e.type==='pointerup')commit();
  }
  points=[];wasPinch=false;lastGesture=null;
 }
 e.preventDefault();e.stopImmediatePropagation();
}
// Parent capture precedes all native canvas pointer handlers, but only while terrain mode is active.
wrap.addEventListener('pointerdown',capture,true);
wrap.addEventListener('pointermove',dragging,true);
wrap.addEventListener('pointerup',release,true);
wrap.addEventListener('pointercancel',release,true);
wrap.addEventListener('lostpointercapture',release,true);
const resize=()=>{if(active()&&mode==='2d')report(say('Ylhäältä katsottava maasto. Kahden sormen ele muuttaa näkymää.',
 'Top-down terrain. Two-finger gestures change the view.'))};
window.addEventListener('resize',resize);
if(typeof MutationObserver==='function'){
 new MutationObserver(()=>{if(mode&&stage.dataset.view!=='3d')stop()})
  .observe(stage,{attributes:true,attributeFilter:['data-view']});
}
function render(parent){
 if(host?.isConnected){stop();host.remove();}
 const box=document.createElement('details');box.id='astral-terrain-two-modes-d14c';
 const heading=document.createElement('summary');heading.textContent=say('🏔 Maasto','🏔 Terrain');box.append(heading);
 const choose=document.createElement('div');choose.setAttribute('role','group');
 choose.setAttribute('aria-label',say('Maaston kaksi työtilaa','Two terrain workspaces'));
 choose.style.cssText='display:flex;gap:6px;margin:7px 0';
 for(const [id,label] of [['2d',say('Piirrä 2D','Draw 2D')],['3d',say('Muokkaa 3D','Edit 3D')]]){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.style.cssText='flex:1;min-height:44px;border-radius:9px;color:#f6f0de;border:1px solid #aab7be;font-weight:700;touch-action:manipulation';
  b.addEventListener('click',()=>use(id));choose.append(b);displayButtons[id]=b;
 }
 box.append(choose);
 const config=document.createElement('div');config.hidden=true;
 const note=document.createElement('p');note.className='anim-note';
 note.textContent=say('Molemmat muuttavat yhtä XYZ-maastoa. Ei toista 2D-kuvaa tai työpöytää.',
 'Both edit one XYZ terrain. No separate 2D image or workspace.');config.append(note);
 const pick=document.createElement('label');pick.style.cssText='display:flex;gap:8px;align-items:center';
 pick.textContent=say('Muotoilu','Sculpt');
 const selector=document.createElement('select');selector.id='d14c-terrain-action';
 selector.style.cssText='flex:1;min-width:0;min-height:36px';
 for(const opt of selectOptions){
  const option=document.createElement('option');option.value=opt.id;option.textContent=fi?opt.fi:opt.en;
  selector.append(option);
 }
 selector.value=selected;selector.addEventListener('change',()=>action(selector.value));
 pick.append(selector);config.append(pick);
 function slider(name,min,max,step,value,update){
  const label=document.createElement('label');label.style.cssText='display:flex;gap:6px;align-items:center;font:12px system-ui;min-height:34px';
  const span=document.createElement('span');span.textContent=name;span.style.cssText='min-width:42px';
  const input=document.createElement('input');input.type='range';input.min=min;input.max=max;input.step=step;input.value=value;
  input.style.cssText='flex:1;min-width:50px';
  const output=document.createElement('output');output.textContent=Number(value).toFixed(2);
  input.addEventListener('input',()=>{
   output.textContent=(+input.value).toFixed(2);update(+input.value);
  });
  label.append(span,input,output);config.append(label);
 }
 const original=t.status(),originalData=t.exportData();
 let radius=originalData.radius,strength=originalData.strength;
 const applySetting=()=>t.setBrush(original.brush[0],original.brush[1],radius,strength);
 slider(say('Säde','Radius'),.2,2.2,.1,radius,v=>{radius=v;applySetting()});
 slider(say('Voima','Power'),.03,.4,.01,strength,v=>{strength=v;applySetting()});
 const add=(row,a,b,fn)=>{const el=document.createElement('button');el.type='button';el.textContent=say(a,b);
  el.style.cssText='min-height:40px;touch-action:manipulation;flex:1 1 120px';el.addEventListener('click',()=>{
   const ok=fn();report(ok?say('Maisema ladattu maastoon.','Landscape loaded into terrain.'):say('Ei muutosta.','No change.'));
  });row.append(el);};
 const library=document.createElement('details');library.open=true;
 const libraryHeading=document.createElement('summary');libraryHeading.textContent=say('Maisemakirjasto','Landscape library');library.append(libraryHeading);
 const libraryRow=document.createElement('div');libraryRow.style.cssText='display:flex;gap:6px;flex-wrap:wrap;padding:7px 0';
 add(libraryRow,'☁ Taivas 3D','☁ Heaven 3D',()=>t.applyLandscape('heaven'));
 add(libraryRow,'🔥 Helvetti 3D','🔥 Hell 3D',()=>t.applyLandscape('hell'));
 library.append(libraryRow);config.append(library);
 const extra=document.createElement('details');const extraHeading=document.createElement('summary');
 extraHeading.textContent=say('Kumoa ja palautus','Undo and reset');extra.append(extraHeading);
 const row=document.createElement('div');row.style.cssText='display:flex;gap:5px;flex-wrap:wrap;padding:5px 0';
 add(row,'Kumoa','Undo',()=>t.undo());add(row,'Tee uudelleen','Redo',()=>t.redo());
 add(row,'Palauta maasto','Reset terrain',()=>{
  if(typeof window.confirm==='function'&&!window.confirm(say('Palautetaanko alkuperäinen maasto?','Reset original terrain?')))return false;
  return t.reset();
 });
 extra.append(row);config.append(extra);
 const status=document.createElement('p');status.setAttribute('role','status');status.className='anim-note';status.style.cssText='min-height:18px';
 config.append(status);box.append(config);parent.append(box);
 host=box;controls=config;feedback=status;
 box.addEventListener('toggle',()=>{if(!box.open)stop();});
 refresh();return box;
}
window.AstralTerrainD14C=Object.freeze({
 version:'D14c',render,use,stop,active,action,trail,
 status:()=>({mode,active:active(),selected,contactCount:contacts.size,
  xyzVertices:t.status().vertices,twoChoices:Object.keys(displayButtons).length}),
 testing:{hit,commit,points:()=>points.slice()}
});
/* D16ZZ — direct entry in the main editor toolbar; independent of the hidden animation dock. */
function installLandscapeLibraryEntry(){
 const bar=document.getElementById('board-3d-choice');
 if(!bar||document.getElementById('astral-landscape-library-entry'))return false;
 const details=document.createElement('details');details.id='astral-landscape-library-entry';
 details.style.cssText='position:relative;display:inline-block;vertical-align:middle;z-index:92';
 const summary=document.createElement('summary');summary.textContent=say('🏔 Maisemat','🏔 Landscapes');
 summary.style.cssText='list-style:none;cursor:pointer;min-height:38px;display:flex;align-items:center;padding:5px 9px;border:1px solid #c6ad7a;border-radius:7px;background:#263d51;color:#fff0d0;font:600 12px system-ui';
 const panel=document.createElement('div');panel.style.cssText='position:absolute;top:calc(100% + 5px);right:0;min-width:190px;padding:8px;background:#17283a;border:1px solid #c6ad7a;border-radius:9px;box-shadow:0 6px 20px #0009';
 const heading=document.createElement('strong');heading.textContent=say('Maisemakirjasto · 3D','Landscape library · 3D');heading.style.cssText='display:block;margin:2px 3px 7px;color:#f2d69b;font:600 12px system-ui';panel.append(heading);
 const status=document.createElement('p');status.setAttribute('role','status');status.style.cssText='min-height:16px;margin:5px 3px;color:#c5d0df;font:11px system-ui';
 const add=(fiText,enText,id)=>{const button=document.createElement('button');button.type='button';button.textContent=say(fiText,enText);button.style.cssText='display:block;width:100%;min-height:40px;margin:5px 0;padding:7px 9px;border:1px solid #8794aa;border-radius:7px;background:#263653;color:#fff;font:600 12px system-ui';button.addEventListener('click',()=>{const ok=t.applyLandscape(id);status.textContent=ok?say('Maisema ladattu.','Landscape loaded.'):say('Maisemaa ei voitu ladata.','Could not load landscape.');});panel.append(button);};
 add('☁ Taivas · kelluvat saaret','☁ Heaven · floating islands','heaven');
 add('🔥 Helvetti · laavakuilut','🔥 Hell · lava ravines','hell');
 panel.append(status);details.append(summary,panel);bar.append(details);return true;
}
installLandscapeLibraryEntry();
})();
