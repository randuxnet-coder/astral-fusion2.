/* ASTRAL D14m · One native action dispatcher for hardware keyboard + phone.
   Never overrides text input, never runs on 2D, no duplicate renderer/scene.
   K055N owns transforms; D08b owns play; 02CZ owns undo, save and selection. */
(()=>{'use strict';
 if(window.AstralShortcutsD14M)return;
 const native=()=>window.AstralShortcutNativeD14M;
 const en=document.documentElement.lang==='en',tr=(a,b)=>en?b:a;
 const wrap=document.getElementById('board-wrap');
 if(!wrap)return;
 const KEY='astral.shortcuts.d14m.v1';
 const tools=[
  ['select','Valitse','Select','Napauta kohdetta','Tap an object','Valitse ensin muokattava kohde'],
  ['move','Siirrä','Move','G · X/Y/Z','G · X/Y/Z'],
  ['rotate','Kierrä','Rotate','R · X/Y/Z','R · X/Y/Z'],
  ['scale','Skaalaa','Scale','S · yhtenäinen tai X/Y/Z','S · uniform or X/Y/Z'],
  ['focus','Kohdista','Focus','F','F'],
  ['undo','Kumoa','Undo','Ctrl+Z','Ctrl+Z'],
  ['redo','Tee uudelleen','Redo','Ctrl+Shift+Z','Ctrl+Shift+Z'],
  ['play','Toisto / tauko','Play / pause','Space','Space'],
  ['duplicate','Monista kohde','Duplicate object','Shift+D','Shift+D'],
  ['cancel','Peruuta','Cancel','Esc','Esc'],
  ['search','Hae työkalu','Find tool','F3','F3'],
  ['save','Tallenna paikallisesti','Save locally','Ctrl+S','Ctrl+S'],
  ['reset','Palauta näkymä','Reset view','Home','Home']
 ];
 let recent='select',mode=null,axis=null,steps=0,opened=false;
 try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(tools.some(t=>t[0]===v?.recent))recent=v.recent;}catch(_){}
 function record(id){recent=id;try{localStorage.setItem(KEY,JSON.stringify({recent:id}))}catch(_){}}
 const ui=document.createElement('section');ui.id='astral-shortcuts-d14m';
 const toggle=document.createElement('button');toggle.type='button';toggle.id='astral-shortcuts-toggle-d14m';
 toggle.textContent='⚡';toggle.title=tr('Älykkäät pikavalinnat (F3)','Smart shortcuts (F3)');
 toggle.setAttribute('aria-label',toggle.title);toggle.setAttribute('aria-expanded','false');
 toggle.style.cssText='position:absolute;top:61px;right:96px;z-index:87;min-width:41px;min-height:38px;border:1px solid #d3ba81;background:#1c3854;color:#fff1d8;border-radius:9px;touch-action:manipulation;font:600 15px system-ui';
 const panel=document.createElement('div');panel.id='astral-shortcuts-panel-d14m';panel.hidden=true;
 panel.style.cssText='position:absolute;top:105px;right:9px;z-index:91;width:min(340px,calc(100vw - 22px));max-height:min(62vh,440px);overflow:auto;background:#0a243aef;border:1px solid #c8ae78;border-radius:11px;padding:10px;box-sizing:border-box;color:#fff4e2;font:12px system-ui;box-shadow:0 6px 16px #0009';
 const title=document.createElement('strong');title.textContent=tr('⚡ Astralin pikakomennot','⚡ Astral shortcuts');
 const close=document.createElement('button');close.type='button';close.textContent='×';close.style.cssText='float:right;min-height:30px;min-width:32px';
 const search=document.createElement('input');search.type='search';search.id='astral-shortcuts-search-d14m';search.placeholder=tr('Hae työkalua','Search tools');
 search.style.cssText='width:100%;min-height:39px;box-sizing:border-box;margin:7px 0;background:#19364f;color:#fff7e6;border:1px solid #849caf;border-radius:7px;padding:7px';
 const summary=document.createElement('p');summary.id='astral-shortcuts-status-d14m';summary.setAttribute('role','status');
 summary.style.cssText='min-height:16px;margin:6px 0;color:#ffe3ac;font-size:11px';
 const transform=document.createElement('div');transform.id='astral-shortcuts-transform-d14m';transform.hidden=true;
 const actions=document.createElement('div');actions.id='astral-shortcuts-list-d14m';
 actions.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:5px';
 panel.append(title,close,search,summary,transform,actions);
 wrap.append(toggle,panel);
 const control=(text,cb,where=actions)=>{
  const b=document.createElement('button');b.type='button';b.textContent=text;
  b.style.cssText='min-height:40px;border:1px solid #7e99a7;background:#1a4057;border-radius:7px;color:#fff3dc;padding:5px 7px;font:12px system-ui;touch-action:manipulation;text-align:left';
  b.onclick=cb;where.append(b);return b;
 };
 function say(value){summary.textContent=value}
 function available(){return!!native()?.active?.()}
 function closePanel(){opened=false;panel.hidden=true;toggle.setAttribute('aria-expanded','false')}
 function showPanel(focus=false){
  if(!available())return false;
  opened=true;panel.hidden=false;toggle.setAttribute('aria-expanded','true');
  render();
  if(focus)search.focus();
  return true;
 }
 toggle.onclick=()=>opened?closePanel():showPanel();
 close.onclick=closePanel;
 for(const type of ['pointerdown','pointermove','pointerup','wheel','touchstart','touchmove'])panel.addEventListener(type,e=>e.stopPropagation());
 function statusLabel(){
  const s=native()?.status?.(),anim=window.AstralAnimator?.scene?.();
  if(!s?.selected)return tr('Valitse kohde ennen muunnosta.','Select an object to transform.');
  if(anim?.enabled&&anim?.playing)return tr('Animaatio pyörii. Pysäytä se ennen geometrian muokkausta.','Pause animation before editing geometry.');
  return tr('Valittu kohde · Magneetti ja ryhmäkytkennät säilyvät.','Selected object · Magnets and groups preserved.');
 }
 function isPlaying(){
  const s=window.AstralAnimator?.scene?.();
  return!!(s?.enabled&&s?.playing);
 }
 function safeTransform(){
  if(!native()?.status?.().selected)return false;
  if(isPlaying())return false;
  if(window.AstralTerrainD14C?.active?.())return false;
  return true;
 }
 function params(){
  const n=Math.max(-80,Math.min(80,steps));
  const isScale=mode==='scale',isRotate=mode==='rotate';
  const scale=Math.pow(1.05,n),angle=5*n,shift=.06*n;
  const vector=[0,0,0],index=axis==='x'?0:axis==='y'?1:axis==='z'?2:0;
  if(mode==='move')vector[index]=shift;
  const p={dx:vector[0],dy:vector[1],dz:vector[2],degrees:isRotate?angle:0,scale:isScale?scale:1,axis:axis||'z'};
  if(isScale&&axis)p.scaleAxis=axis;
  return p;
 }
 function apply(snap=false){
  if(!mode)return false;
  const p=params();
  if(snap&&mode==='move'&&axis){
   const v=native()?.snap?.(p.dx,p.dy,p.dz,axis);
   if(Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)){p.dx=v[0];p.dy=v[1];p.dz=v[2]}
  }
  const result=native()?.transform?.(p);
  if(!result?.ok){say(tr('Muunnos estetty: ','Transform blocked: ')+(result?.reason||'selection'));return false;}
  return true;
 }
 function begin(kind){
  if(!['move','rotate','scale'].includes(kind)||!safeTransform()){say(statusLabel());return false;}
  native()?.cancel?.();
  mode=kind;axis=kind==='rotate'?'z':kind==='move'?'x':null;steps=0;
  if(!apply()){mode=null;return false;}
  record(kind);showPanel();render();return true;
 }
 function finish(commit=true){
  if(!mode)return false;
  const was=mode;mode=null;axis=null;steps=0;
  const ok=commit?native()?.commit?.():native()?.cancel?.();
  if(ok)say(commit?tr('Muunnos tallennettu, Kumoa palauttaa.','Transform committed; Undo restores it.'):
                       tr('Muunnos peruttu.','Transform cancelled.'));
  else say(commit?tr('Ei muutosta tallennettavaksi.','No changes to commit.'):
                       tr('Muunnos suljettu.','Transform closed.'));
  render();return !!ok;
 }
 function axisPick(next){
  if(!mode||!['x','y','z','free'].includes(next))return false;
  axis=next==='free'?null:next;steps=0;apply();render();return true;
 }
 function change(delta,snap=false){
  if(!mode)return false;
  steps=Math.max(-80,Math.min(80,steps+delta));
  const ok=apply(snap);render();return ok;
 }
 function run(id){
  if(!available())return false;
  if(id==='search')return showPanel(true);
  if(id==='undo'&&mode)return finish(false);
  if(id==='cancel'){
   if(mode)return finish(false);
   closePanel();return true;
  }
  if(['move','rotate','scale'].includes(id))return begin(id);
  const m=native();
  let ok=false;
  if(id==='select'){if(mode)finish(false);ok=!!m?.select?.()}
  else if(id==='focus')ok=!!m?.focus?.();
  else if(id==='reset')ok=!!m?.resetView?.();
  else if(id==='undo'){if(mode)finish(false);ok=!!m?.undo?.();}
  else if(id==='redo'){if(mode)finish(false);ok=!!m?.redo?.();}
  else if(id==='duplicate'){if(mode)finish(false);if(!isPlaying())ok=!!m?.duplicate?.();}
  else if(id==='save')ok=!!m?.save?.();
  else if(id==='play'){
   if(mode)finish(false);
   const anim=window.AstralAnimator,scene=anim?.scene?.();
   if(scene?.enabled&&Array.isArray(scene.entries)&&scene.entries.length){
    anim.play();ok=true;
   }
  }
  if(ok){record(id);say(tr('Työkalu: ','Tool: ')+(en?tools.find(t=>t[0]===id)?.[2]:tools.find(t=>t[0]===id)?.[1]));}
  else say(tr('Toiminto ei ole käytettävissä tässä valinnassa tai työtilassa.','Action unavailable for this selection or workspace.'));
  render();return ok;
 }
 function render(){
  if(!opened)return;
  actions.replaceChildren();
  const q=search.value.trim().toLocaleLowerCase();
  const s=native()?.status?.();
  let list=tools.slice();
  list.sort((a,b)=>(a[0]===recent?-1:b[0]===recent?1:0));
  const filtered=list.filter(t=>[t[1],t[2],t[3],t[4]||''].join(' ').toLocaleLowerCase().includes(q));
  for(const t of filtered){
   const suffix=t[0]===recent?' ★':'';
   const b=control((en?t[2]:t[1])+suffix+' · '+(en?t[4]||t[3]:t[3]),()=>run(t[0]));
   b.dataset.shortcut=t[0];
  }
  transform.replaceChildren();transform.hidden=!mode;
  if(mode){
   const text=document.createElement('p');
   text.textContent=(mode==='move'?'G':mode==='rotate'?'R':'S')+
    ' · '+(axis?.toUpperCase()||(en?'Uniform':'Yhtenäinen'))+
    ' · '+(mode==='move'?(.06*steps).toFixed(2)+' XYZ':
      mode==='rotate'?String(steps*5)+'°':Math.pow(1.05,steps).toFixed(3)+'×');
   transform.append(text);
   const row=document.createElement('div');row.style.cssText='display:flex;gap:4px;flex-wrap:wrap';
   transform.append(row);
   if(mode==='scale')control(en?'Uniform':'Yhtenäinen',()=>axisPick('free'),row);
   for(const a of ['x','y','z'])control(a.toUpperCase(),()=>axisPick(a),row);
   control('−',()=>change(-1),row);control('+',()=>change(1),row);
   control('✓ '+(en?'Apply':'Valmis'),()=>finish(true),row);
   control('× '+(en?'Cancel':'Peruuta'),()=>finish(false),row);
  }else{
   if(!q)say(statusLabel());
  }
 }
 search.addEventListener('input',render);
 function editable(target){
  if(!target||typeof target.closest!=='function')return false;
  return!!target.closest('input,textarea,select,[contenteditable="true"],[role="textbox"]');
 }
 function key(event){
  if(!available()||event.defaultPrevented||event.isComposing||event.altKey)return;
  const k=String(event.key||''),lower=k.toLowerCase(),ctrl=event.ctrlKey||event.metaKey;
  if(k==='Escape'&&mode){finish(false);event.preventDefault();event.stopImmediatePropagation();return}
  if(k==='Escape'&&opened){closePanel();event.preventDefault();event.stopImmediatePropagation();return}
  if(editable(event.target))return;
  // Keep Space on focused buttons accessible: a focused button should activate itself.
  if(k===' '&&event.target?.tagName==='BUTTON')return;
  let handled=false;
  if(ctrl){
   if(lower==='z')handled=run(event.shiftKey?'redo':'undo');
   else if(lower==='y')handled=run('redo');
   else if(lower==='s')handled=run('save');
   else if(mode&&(k==='ArrowUp'||k==='ArrowRight'||k==='+'||k==='='))handled=change(1,true);
   else if(mode&&(k==='ArrowDown'||k==='ArrowLeft'||k==='-'))handled=change(-1,true);
   else return;
  }else if(k==='F3')handled=run('search');
  else if(k==='Escape'&&mode)handled=finish(false);
  else if(k==='Escape'&&opened){closePanel();handled=true}
  else if(mode){
   if(['x','y','z'].includes(lower))handled=axisPick(lower);
   else if(k==='Enter')handled=finish(true);
   else if(k==='ArrowUp'||k==='ArrowRight'||k==='+'||k==='=')handled=change(1);
   else if(k==='ArrowDown'||k==='ArrowLeft'||k==='-')handled=change(-1);
  }else if(k===' '||k==='Spacebar')handled=run('play');
  else if(lower==='g')handled=run('move');
  else if(lower==='r')handled=run('rotate');
  else if(lower==='s')handled=run('scale');
  else if(lower==='f')handled=run('focus');
  else if(k==='Home')handled=run('reset');
  else if(event.shiftKey&&lower==='d')handled=run('duplicate');
  if(handled){event.preventDefault();event.stopImmediatePropagation();}
 }
 // Capture precedes legacy 02CZ Ctrl+Z listener, without replacing its original undo.
 window.addEventListener('keydown',key,true);
 const scene=new MutationObserver(()=>{
  if(!available()){
   if(mode){native()?.cancel?.();mode=null;axis=null;steps=0;}
   closePanel();
  }
 });
 scene.observe(document.getElementById('stage'),{attributes:true,attributeFilter:['data-view']});
 window.AstralShortcutsD14M=Object.freeze({
  version:'D14m',run,show:showPanel,close:closePanel,begin,axis:axisPick,change,finish,
  status:()=>({active:available(),mode,axis,steps,recent,opened}),
  catalog:()=>tools.map(t=>({id:t[0],name:en?t[2]:t[1],key:en?t[4]||t[3]:t[3]}))
 });
})();
