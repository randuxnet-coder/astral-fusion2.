/* TEACHER01: opt-in native-scene inspector. No separate 2D model or persistence. */
if((new URLSearchParams(location.search).get('teacherTest')==='1'||new URLSearchParams(location.search).get('terrain02')==='1')&&window.AstralPreviewStorageUI03b?.isolated===true){
 const el=(tag,txt)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;return e;};
 const tr=(fi,eng)=>en?eng:fi;
 const panel=el('section');panel.id='teacher01-panel';panel.hidden=true;panel.setAttribute('aria-label',tr('Opettajan lunttilappu','Teacher inspector'));
 const toggle=el('button',tr('Lunttilappu','Inspector'));toggle.id='teacher01-toggle';toggle.type='button';
 const heading=el('strong',tr('Opettajan lunttilappu','Teacher inspector'));
 const close=el('button',tr('Sulje','Close'));close.type='button';close.id='teacher01-close';
 const head=el('div');head.className='teacher01-row';head.append(heading,close);
 const projection=el('canvas');projection.id='teacher01-projection';projection.width=320;projection.height=160;projection.setAttribute('aria-label',tr('Valitun XYZ-kohteen etuprojektio','Selected XYZ object front projection'));
 const picker=el('select');picker.id='teacher01-object';picker.setAttribute('aria-label',tr('Kohde','Object'));
 const info=el('output');info.id='teacher01-info';
 const row=el('div');row.className='teacher01-row';
 const axis=el('select');axis.id='teacher01-axis';for(const a of ['X','Y','Z'])axis.append(new Option(a,a));
 const minus=el('button','−0.05');minus.id='teacher01-minus';minus.type='button';
 const plus=el('button','+0.05');plus.id='teacher01-plus';plus.type='button';
 row.append(axis,minus,plus);row.style.flexWrap='wrap';
 const note=el('small',tr('Etuprojektio · kokeilu: vain irrallisen viivan siirto, muut kohteet tarkasteltavia.','Front projection · trial: translate standalone lines only; inspect other objects.'));
 panel.append(head,picker,projection,info,row,note);
 const style=el('style');style.textContent='#teacher01-toggle{position:fixed;z-index:90;top:20%;right:6px;min-height:44px;max-width:110px;background:#263b4e;color:#f5e1b7;border:1px solid #c9ae7b;border-radius:8px}#teacher01-panel{position:fixed;z-index:90;right:6px;top:25%;width:min(42vw,390px);max-height:65dvh;overflow:auto;background:#152d3df5;color:#f8e6bd;padding:8px;border:1px solid #b8a274;border-radius:10px;display:grid;gap:5px;font:12px/1.4 system-ui}#teacher01-panel[hidden],#teacher01-toggle[hidden]{display:none!important}#teacher01-panel button,#teacher01-panel select{min-height:44px;min-width:44px;background:#263b4e;color:#fff4d4;border:1px solid #a48b60;border-radius:5px}#teacher01-panel .teacher01-row{display:flex;gap:5px;align-items:center;justify-content:space-between}#teacher01-projection{width:100%;height:auto;background:#173840;touch-action:manipulation;border:1px solid #5e8889}#teacher01-info{overflow-wrap:anywhere}@media(orientation:portrait){#teacher01-panel{top:auto;bottom:7%;right:2%;width:96%;max-height:43dvh}#teacher01-projection{max-height:13dvh;object-fit:contain}#teacher01-toggle{top:22%}}';
 document.head.append(style);document.body.append(toggle,panel);
 const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 const current=()=>strokes[selectedObject];
 const busy=()=>!!(drawing||pointers.size||path01Draft||path01Recording||path01Playing||seq01Record||seq01Playing||n3Mode!=='off'||b13Selecting||b13ContinueActive||window.AstralAssemblyD12B2?.status?.().exploded);
 function allowed(s){
  return !!s&&s.shape==='line'&&s.points?.length===2&&s.points.every(finite)&&!s._n3&&!s.libraryModel&&!s.actorName&&!s.sourceId&&!s.skin&&!s._b13cLink&&!s._b13c8Link&&!s.bridgeType&&!s._3mf&&!s._b13c6?.unlocked?.length&&!s._b13c7?.unlockedRoles?.length&&!strokes.some(t=>t!==s&&(t._b13cLink?.A?.uid===s._b13cUID||t._b13cLink?.B?.uid===s._b13cUID)&&s._b13cUID)&&!Object.values(b13cAnchors).some(a=>a?.ref?.uid&&a.ref.uid===s._b13cUID);
 }
 function canEdit(s){return active&&stage.dataset.view==='3d'&&!busy()&&allowed(s);}
 function translate(sign){
  const s=current();if(!canEdit(s))return;
  const i=['X','Y','Z'].indexOf(axis.value);if(i<0)return;
  const pts=s.points.map(p=>p.map((v,k)=>v+(i===k?sign*.05:0)));
  if(!pts.every(p=>finite(p)&&p.every(v=>Math.abs(v)<1e6)))return;
  remember();s.points=pts;b13c7Attach(s);changed();n3Update();refresh(true);
 }
 minus.onclick=()=>translate(-1);plus.onclick=()=>translate(1);
 picker.onchange=()=>{const i=Number(picker.value);if(Number.isInteger(i)&&strokes[i]&&!busy())k055oSelectFocusedStroke(strokes[i]);refresh(true);};
 let signature='',open=false;
 function refresh(force=false){
  const usable=active&&loaded&&stage.dataset.view==='3d';
  toggle.hidden=!usable;panel.hidden=!usable||!open;
  if(!usable||!open)return;
  const s=current(),editable=canEdit(s);
  const key=JSON.stringify([selectedObject,strokes.length,editable,s?.points?.length,s?.points?.slice(0,3200),s?.edges?.length,s?.name]);
  if(!force&&signature===key)return;signature=key;
  if(force||picker!==document.activeElement){picker.replaceChildren(new Option(tr('Valitse kohde','Select object'),'-1'));for(let i=0;i<strokes.length;i++)picker.append(new Option(strokes[i].name||tr('Kohde ','Object ')+(i+1),String(i)));picker.value=String(selectedObject);}
  picker.disabled=busy();minus.disabled=plus.disabled=!editable;
  const ctx=projection.getContext('2d');ctx.clearRect(0,0,320,160);ctx.strokeStyle='#759d97';ctx.lineWidth=.5;ctx.beginPath();ctx.moveTo(160,0);ctx.lineTo(160,160);ctx.moveTo(0,80);ctx.lineTo(320,80);ctx.stroke();
  const pts=s?.points;if(!Array.isArray(pts)||!pts.length||!pts.every(finite)||pts.length>3200){info.textContent=tr('Valitse 3D-kohde','Select a 3D object');return;}
  const lo=[0,1,2].map(i=>Math.min(...pts.map(p=>p[i]))),hi=[0,1,2].map(i=>Math.max(...pts.map(p=>p[i])));
  const c=lo.map((v,i)=>(v+hi[i])/2);const sc=Math.min(280/Math.max(hi[0]-lo[0],.1),124/Math.max(hi[1]-lo[1],.1));
  const xy=p=>[160+(p[0]-c[0])*sc,80-(p[1]-c[1])*sc];
  const edges=Array.isArray(s.edges)?s.edges:pts.slice(1).map((_,i)=>[i,i+1]);
  ctx.strokeStyle='#f2ce77';ctx.lineWidth=2;ctx.beginPath();
  for(const e of edges.slice(0,12000)){if(e?.length!==2||!pts[e[0]]||!pts[e[1]])continue;ctx.moveTo(...xy(pts[e[0]]));ctx.lineTo(...xy(pts[e[1]]));}ctx.stroke();
  ctx.fillStyle='#f2ce77';for(const p of pts){const [x,y]=xy(p);ctx.fillRect(x-1.5,y-1.5,3,3);}
  info.textContent='XYZ '+c.map(v=>v.toFixed(3)).join(' / ')+' · '+pts.length+tr(' pistettä',' points')+(editable?'':tr(' · vain tarkastelu',' · inspect only'));
 }
 toggle.onclick=()=>{open=!open;refresh(true);};close.onclick=()=>{open=false;refresh(true);};
 setInterval(()=>refresh(),160);
 window.AstralTeacher01=Object.freeze({status:()=>({open,selectedObject,editable:canEdit(current()),view:stage.dataset.view,points:current()?.points?.map(p=>p.slice())||[],strokes:strokes.length,undo:undoStack.length})});
}
