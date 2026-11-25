/* Astral K04f – pair selection UI. Native XYZ geometry stays untouched. */
(() => {
  'use strict';
  const tag='black-hole-pair-v1';
  const en=document.documentElement.lang==='en';
  const title=en?'Black hole':'Musta aukko';
  const words={
    a:en?'Hole A':'Aukko A',b:en?'Hole B':'Aukko B',
    centre:en?'centre':'keskus',ring:en?'ring':'rengas',
    choose:en?'Choose the hole to edit':'Valitse muokattava aukko',
    anchor:en?'Pivot: ':'Tukipiste: ',
    start:en?'start':'alku',middle:en?'middle':'keski',end:en?'end':'loppu',
    focus:en?'Group selected: ':'Ryhmä valittu: ',
    note:en?'Uses existing XYZ points; does not join the holes or snap them automatically.':'Käyttää nykyisiä XYZ-pisteitä; ei yhdistä aukkoja eikä kohdista niitä automaattisesti.'
  };
  const $=id=>document.getElementById(id);
  let card,info,anchorButton,queued=false,attached=false;
  const get=()=>{
    try{
      const raw=window.AstralMuistitaulu?.read3D?.();
      const strokes=JSON.parse(raw||'{}').strokes||[];
      const groups=[];
      strokes.forEach((stroke,index)=>{
        if(stroke.libraryModel!==tag||typeof stroke._n3!=='string')return;
        let group=groups.find(g=>g.id===stroke._n3);
        if(!group){group={id:stroke._n3,indexes:[]};groups.push(group);}
        group.indexes.push(index);
      });
      return {groups,strokes};
    }catch{return {groups:[],strokes:[]};}
  };
  function renameOptions(select,groups,strokes){
    if(!select)return;
    const dict=new Map(groups.slice(0,2).map((g,i)=>[g.id,i]));
    for(const option of select.options){
      const n=Number(option.value);
      const stroke=Number.isInteger(n)&&n>=0?strokes[n]:null;
      if(!stroke || !dict.has(stroke._n3))continue;
      const g=dict.get(stroke._n3);
      const pos=groups[g].indexes.indexOf(n);
      const label=(g===0?words.a:words.b)+' · '+(pos===0?words.centre:(words.ring+' '+pos));
      if(option.textContent!==label)option.textContent=label;
    }
  }
  function refresh(){
    const panel=$('cz-n3-panel'),sel=$('cz-n3-group');
    if(!panel||!sel||!window.AstralMuistitaulu)return;
    const {groups,strokes}=get();
    if(card)card.hidden=groups.length!==2;
    if(groups.length!==2)return;
    if(!card){
      card=document.createElement('section');card.id='k04f-pair-panel';
      card.style.cssText='border:1px solid #9fbee0;border-radius:10px;padding:8px;margin:8px 0;background:#102239;color:#f2f7ff';
      const heading=document.createElement('strong');heading.textContent=words.choose;
      const buttons=document.createElement('div');buttons.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:6px 0';
      for(let i=0;i<2;i++){
        const b=document.createElement('button');b.type='button';b.id='k04f-hole-'+(i+1);
        b.textContent=i===0?words.a:words.b;
        b.addEventListener('click',()=>choose(i));buttons.append(b);
      }
      anchorButton=document.createElement('button');anchorButton.type='button';
      anchorButton.id='k04f-pivot';anchorButton.addEventListener('click',nextPivot);
      buttons.append(anchorButton);
      info=document.createElement('div');info.id='k04f-status';info.style.cssText='font-size:12px;opacity:.85';
      const note=document.createElement('small');note.textContent=words.note;note.style.cssText='display:block;opacity:.75;margin-top:4px';
      card.append(heading,buttons,info,note);panel.insertBefore(card,panel.firstChild);
    }
    const counts=new Map(groups.map(g=>[g.id,g.indexes.length]));
    for(const opt of sel.options){
      const ix=groups.findIndex(g=>g.id===opt.value);
      if(ix<0)continue;
      const label=(ix===0?words.a:words.b)+' · '+counts.get(opt.value);
      if(opt.textContent!==label)opt.textContent=label;
    }
    renameOptions($('cz-object'),groups,strokes);
    renameOptions($('cz-n3-object'),groups,strokes);
    const pivot=$('cz-n3-pivot')?.value||'center';
    const active=groups.findIndex(g=>g.id===sel.value);
    if(info)info.textContent=active<0?words.choose:words.focus+(active===0?words.a:words.b);
    if(anchorButton)anchorButton.textContent=words.anchor+(
      pivot==='start'?words.start:pivot==='middle'?words.middle:pivot==='end'?words.end:words.centre
    );
    card.hidden=false;
    if(!attached){
      attached=true;
      for(const id of ['cz-n3-group','cz-object','cz-n3-object']){
        const el=$(id);
        if(el)new MutationObserver(()=>queue()).observe(el,{childList:true,subtree:true});
      }
    }
  }
  function choose(n){
    const {groups}=get(),g=groups[n],sel=$('cz-n3-group'),obj=$('cz-object');
    if(!g||!sel||!obj)return;
    sel.value=g.id;
    if(sel.value!==g.id)return;
    sel.dispatchEvent(new Event('change',{bubbles:true}));
    obj.value=String(g.indexes[0]);
    if(obj.value===String(g.indexes[0]))obj.dispatchEvent(new Event('change',{bubbles:true}));
    const pivot=$('cz-n3-pivot');if(pivot){pivot.value='center';pivot.dispatchEvent(new Event('change',{bubbles:true}));}
    queue();
  }
  function nextPivot(){
    const pivot=$('cz-n3-pivot');
    if(!pivot)return;
    const opts=['center','start','middle','end'];
    pivot.value=opts[(opts.indexOf(pivot.value)+1)%opts.length];
    pivot.dispatchEvent(new Event('change',{bubbles:true}));
    queue();
  }
  function queue(){
    if(queued)return;
    queued=true;
    requestAnimationFrame(()=>{queued=false;refresh();});
  }
  document.addEventListener('click',queue,true);
  document.addEventListener('change',queue,true);
  document.addEventListener('pointerup',queue,true);
  document.addEventListener('visibilitychange',queue);
  window.addEventListener('focus',queue);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',queue,{once:true});
  else queue();
  const startup=setInterval(()=>{
    queue();
    if(card&&window.AstralMuistitaulu)clearInterval(startup);
  },500);
  setTimeout(()=>clearInterval(startup),20000);
  window.AstralK04f=Object.freeze({version:'K04f',status:()=>{
    const {groups}=get();return {groups:groups.map(g=>({count:g.indexes.length})),ready:!!card&&!card.hidden};
  }});
})();

/* K04g feature loader */
(()=>{const s=document.createElement('script');s.src='./k04g-snap.js?v=K04gA';s.async=false;document.head.append(s)})();
