/* K04gA · true XYZ pair snap: deliberate confirmation, native undo/redo. */
(()=>{'use strict';
const en=document.documentElement.lang==='en', tr=(fi,english)=>en?english:fi;
const $=id=>document.getElementById(id),api=()=>window.AstralK04gBridge;
let panel,msg,source,target,btnPreview,btnApply,btnDetach,plan=null;
function draw(){
 const base=$('k04f-pair-panel'),core=api();if(!base||!core)return;
 if(!panel){
  panel=document.createElement('section');panel.id='k04g-snap-panel';
  panel.style.cssText='margin-top:8px;padding:8px 0;border-top:1px solid #8aa7d0;font-size:12px';
  const h=document.createElement('strong');h.textContent=tr('Aukkojen XYZ-magneetti','Black-hole XYZ magnet');
  const row=document.createElement('div');row.style.cssText='display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0';
  function select(label,def){
   const l=document.createElement('label');l.textContent=label+' ';
   const s=document.createElement('select');s.style.cssText='min-height:36px;max-width:95px';
   for(const [v,fi,english] of [['start','Alku','Start'],['middle','Keski','Middle'],['end','Loppu','End']]){
    const o=document.createElement('option');o.value=v;o.textContent=tr(fi,english);s.append(o);
   }
   s.value=def;s.onchange=()=>{plan=null;show()};l.append(s);row.append(l);return s;
  }
  source=select('A:','end');target=select('B:','start');
  function button(id,fi,english,fn){
   const b=document.createElement('button');b.id=id;b.type='button';b.textContent=tr(fi,english);
   b.style.cssText='min-height:38px;padding:6px';b.addEventListener('click',fn);row.append(b);return b;
  }
  btnPreview=button('k04g-preview','Esikatsele','Preview',()=>{plan=api().preview(source.value,target.value);show();});
  btnApply=button('k04g-apply','Kohdista B → A','Snap B to A',()=>{
   const r=api().apply(plan);plan=null;show();if(!r.ok)msg.textContent=tr('Ei siirretty: päivitä esikatselu.','No move: update preview.');
  });
  btnDetach=button('k04g-detach','Irrota','Detach',()=>{
   const ok=api().detach();plan=null;show();
   if(ok)msg.textContent=tr('Sidos irrotettu, XYZ-sijainti säilytetty.','Link detached, XYZ position preserved.');
  });
  button('k04g-undo','Kumoa','Undo',()=>{api().undo();plan=null;show()});
  button('k04g-redo','Tee uudelleen','Redo',()=>{api().redo();plan=null;show()});
  msg=document.createElement('output');msg.id='k04g-status';msg.style.cssText='display:block;margin:4px 0;overflow-wrap:anywhere';
  const note=document.createElement('small');note.textContent=tr('Vain B:n kuusi XYZ-objektia liikkuvat. Irrotus säilyttää sijainnin. Kyseessä on kertakohdistus, ei jatkuva sidottu liike.',
  'Only B’s six XYZ objects move. Detach retains position. This is a one-time alignment, not continuous linked motion.');
  panel.append(h,row,msg,note);base.append(panel);
 }
 panel.hidden=base.hidden||!core.status().available;
 if(!panel.hidden)show();
}
function show(){
 if(!panel||panel.hidden)return;
 const state=api().status();btnApply.disabled=!plan?.ok||state.linked;
 btnDetach.disabled=!state.linked;btnPreview.disabled=state.linked;
 if(state.linked){msg.textContent=tr('Kohdistus kirjattu. Irrota tai kumoa.', 'Alignment recorded. Detach or undo.');return;}
 if(!plan){msg.textContent=tr('Valitse A:n ja B:n pisteet. Esikatselu ei muuta geometriaa.',
   'Choose A/B anchors. Preview does not alter geometry.');return;}
 if(!plan.ok){msg.textContent=tr('3D-kohdistus estetty: ','3D alignment blocked: ')+plan.reason;return;}
 msg.textContent=tr('XYZ-siirtymä: ','XYZ translation: ')+plan.delta.map(v=>v.toFixed(4)).join(' / ')+
 tr(' · etäisyys ',' · distance ')+plan.distance.toFixed(4)+tr(' · vaatii vahvistuksen',' · confirm to apply');
}
let pending=false;
function queue(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;draw()})}
for(const ev of ['click','change','pointerup'])document.addEventListener(ev,queue,true);
window.addEventListener('focus',queue);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',queue,{once:true});else queue();
const interval=setInterval(queue,500);setTimeout(()=>clearInterval(interval),30000);
window.AstralK04g=Object.freeze({version:'K04gA',status:()=>({ready:!!panel,visible:!!panel&&!panel.hidden,linked:!!api()?.status().linked})});
})();
/* K04gB · saavutettava XYZ-pikavalikko, ei muuta piirto- eikä magneettimoottoria. */
(()=>{'use strict';
 if(window.AstralK04gB)return;
 const en=document.documentElement.lang==='en';
 const tr=(fi,english)=>en?english:fi;
 const id=x=>document.getElementById(x);
 const api=()=>window.AstralK04gBridge;
 const stage=id('stage');if(!stage)return;
 const style=document.createElement('style');style.id='k04gb-style';
 style.textContent=`
 #k04gb-access{position:absolute;left:3%;right:3%;bottom:50px;z-index:75;pointer-events:auto;font:12px/1.3 system-ui;color:#fff1cd}
 #k04gb-access[hidden],#k04gb-details[hidden]{display:none!important}
 #k04gb-bar{display:flex;gap:5px;align-items:center;justify-content:center;padding:4px;border:1px solid #9aafcb;border-radius:10px;background:#0c233beF;box-shadow:0 3px 12px #0009}
 #k04gb-access button{min-width:0;min-height:38px;padding:5px 7px;border:1px solid #b7a478;border-radius:8px;background:#273f5b;color:#fff0cd;font:600 12px system-ui;touch-action:manipulation}
 #k04gb-bar button{flex:1}
 #k04gb-access button:focus-visible{outline:3px solid #ffe48c;outline-offset:1px}
 #k04gb-access button[disabled]{opacity:.45}
 #k04gb-details{position:absolute;left:0;right:0;bottom:calc(100% + 5px);max-height:min(39dvh,330px);overflow-y:auto;overscroll-behavior:contain;padding:10px;background:#0b1d33f7;border:1px solid #9aafcb;border-radius:12px;box-shadow:0 4px 15px #000c}
 #k04gb-details header{display:flex;align-items:center;justify-content:space-between;gap:8px}
 #k04gb-details .k04gb-row{display:flex;gap:5px;flex-wrap:wrap;margin:7px 0}
 #k04gb-details .k04gb-row button{flex:1 1 115px}
 #k04gb-text{display:block;overflow-wrap:anywhere;line-height:1.4;margin:6px 0}
 @media(max-width:360px){#k04gb-access button{font-size:11px;padding:4px 5px}#k04gb-access{left:2%;right:2%}}
 `;
 document.head.append(style);
 const root=document.createElement('section');root.id='k04gb-access';root.hidden=true;
 root.setAttribute('aria-label',tr('Mustien aukkojen pikavalinnat','Black-hole quick controls'));
 root.innerHTML=`
 <div id="k04gb-bar">
  <button id="k04gb-hole-a" type="button">${tr('Aukko A','Hole A')}</button>
  <button id="k04gb-hole-b" type="button">${tr('Aukko B','Hole B')}</button>
  <button id="k04gb-toggle" type="button" aria-expanded="false" aria-controls="k04gb-details">${tr('XYZ-magneetti','XYZ magnet')}</button>
 </div>
 <section id="k04gb-details" hidden>
  <header><strong>${tr('Aukkojen XYZ-kohdistus','Black-hole XYZ alignment')}</strong><button id="k04gb-close" type="button">${tr('Sulje','Close')}</button></header>
  <div class="k04gb-row"><button id="k04gb-point-a" type="button"></button><button id="k04gb-point-b" type="button"></button></div>
  <div class="k04gb-row"><button id="k04gb-preview" type="button">${tr('Esikatsele','Preview')}</button><button id="k04gb-apply" type="button">${tr('Kohdista B → A','Align B to A')}</button></div>
  <output id="k04gb-text" aria-live="polite"></output>
  <div class="k04gb-row"><button id="k04gb-undo" type="button">${tr('Kumoa','Undo')}</button><button id="k04gb-redo" type="button">${tr('Tee uudelleen','Redo')}</button><button id="k04gb-detach" type="button">${tr('Irrota','Detach')}</button></div>
  <small>${tr('Vain Aukko B siirtyy. Irrota ei palauta sijaintia.','Only Hole B moves. Detach does not restore its position.')}</small>
 </section>`;
 stage.append(root);
 const pts=['start','middle','end'];
 const word=p=>({start:tr('alku','start'),middle:tr('keski','middle'),end:tr('loppu','end')})[p];
 let a='end',b='start',plan=null,open=false,notice='';
 const status=()=>{try{return api()?.status?.()||{}}catch{return {}}};
 function refresh(){
  const st=status();
  const visible=stage.dataset.view==='3d' && st.available===true &&
   Array.isArray(st.counts)&&st.counts.length===2&&st.counts[0]===6&&st.counts[1]===6&&
   !!window.AstralK04f?.status?.().ready;
  root.hidden=!visible;
  if(!visible){open=false;plan=null;}
  id('k04gb-details').hidden=!open||!visible;
  id('k04gb-toggle').setAttribute('aria-expanded',String(open&&visible));
  id('k04gb-point-a').textContent=tr('A:n piste: ','A point: ')+word(a);
  id('k04gb-point-b').textContent=tr('B:n piste: ','B point: ')+word(b);
  id('k04gb-apply').disabled=!plan?.ok||st.linked;
  id('k04gb-preview').disabled=!!st.linked;
  id('k04gb-detach').disabled=!st.linked;
  let message=notice;
  if(st.linked)message=tr('Kohdistus tehty. Voit irrottaa sidoksen tai kumota siirron.','Aligned. Detach or undo the move.');
  else if(plan?.ok)message=tr('XYZ-siirtymä: ','XYZ shift: ')+plan.delta.map(x=>Number(x).toFixed(3)).join(' / ')+
    tr(' · Vahvista kohdistus.',' · Confirm alignment.');
  else if(plan&&!plan.ok)message=tr('Kohdistusta ei voi tehdä: ','Cannot align: ')+(plan.reason||'');
  else if(!message)message=tr('Valitse ankkurit ja esikatsele. XYZ ei muutu ilman vahvistusta.','Choose anchors and preview. XYZ changes only when confirmed.');
  id('k04gb-text').textContent=message;
 }
 function act(key,fn){id('k04gb-'+key).addEventListener('click',()=>{try{fn()}catch(e){notice=tr('Toiminto epäonnistui.','Action failed.')}refresh()});}
 act('hole-a',()=>{id('k04f-hole-1')?.click();notice=tr('Aukko A valittu.','Hole A selected.');plan=null;});
 act('hole-b',()=>{id('k04f-hole-2')?.click();notice=tr('Aukko B valittu.','Hole B selected.');plan=null;});
 act('toggle',()=>{open=!open;notice='';});
 act('close',()=>{open=false;});
 act('point-a',()=>{a=pts[(pts.indexOf(a)+1)%pts.length];plan=null;notice='';});
 act('point-b',()=>{b=pts[(pts.indexOf(b)+1)%pts.length];plan=null;notice='';});
 act('preview',()=>{plan=api()?.preview(a,b)||{ok:false};notice='';});
 act('apply',()=>{const result=api()?.apply(plan);plan=null;notice=result?.ok?'':tr('Esikatselu on vanhentunut. Esikatsele uudelleen.','Preview expired. Please preview again.');});
 act('undo',()=>{api()?.undo();plan=null;notice='';});
 act('redo',()=>{api()?.redo();plan=null;notice='';});
 act('detach',()=>{api()?.detach();plan=null;notice=tr('Sidos irrotettu. XYZ-sijainti säilytettiin.','Link detached. XYZ position retained.');});
 for(const ev of ['pointerdown','pointerup','click'])root.addEventListener(ev,e=>e.stopPropagation());
 document.addEventListener('click',refresh,true);
 document.addEventListener('change',refresh,true);
 setInterval(refresh,850);
 refresh();
 window.AstralK04gB=Object.freeze({version:'K04gB',status:()=>({ready:!root.hidden,open,linked:!!status().linked})});
})();


/* K04h loader */
(()=>{const s=document.createElement('script');s.src='./k04h-template.js?v=K04h';s.async=false;document.head.append(s)})();
