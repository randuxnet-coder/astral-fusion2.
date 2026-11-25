/* Astral K04L - kevyt, ryhmitelty 3D-turkkigeometria (prototyyppi).
 * Ei muuta reaktorin laskentaytinta tai alkuperaista 3D-mallia.
 * Huom: johdettu XYZ-viivoista, EI oikea pinnan UV/tekstuurimalli.
 * Sisalto luodaan kerran. Piirrin voi yhdistaa kunkin ryhman yhteen GPU-puskuriin.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AstralFurGroups = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
  const finite = x => typeof x === 'number' && Number.isFinite(x);
  const vec = p => Array.isArray(p) && p.length===3 && p.every(finite);
  const sub = (a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const add = (a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const mul = (a,k)=>[a[0]*k,a[1]*k,a[2]*k];
  const dot = (a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const norm=a=>{const n=Math.hypot(...a);return n>1e-9?mul(a,1/n):[0,0,1]};
  function random(seed){let state=seed>>>0;return ()=>{state=(1664525*state+1013904223)>>>0;return state/4294967296;};}
  const isEdge=(e,n)=>Array.isArray(e)&&e.length===2&&e.every(i=>Number.isInteger(i)&&i>=0&&i<n);
  function validateModel(model){
    if (!model||!Array.isArray(model.strokes)||!model.strokes.length) throw new TypeError('3D-mallista puuttuvat XYZ-osat');
    model.strokes.forEach((s,i)=>{
      if(!Array.isArray(s.points)||!s.points.every(vec)||!Array.isArray(s.edges)||!s.edges.every(e=>isEdge(e,s.points.length)))
        throw new TypeError('Kelvoton XYZ-osa '+i);
    });
    return true;
  }
  // Kukin alkuperainen XYZ-osa saa enintaan yhden valittavan turkkiryhman.
  // Yksittainen karva ei ole muokattava objekti eika siita tehda fysiikkasolmua.
  function generate(model, options={}){
    validateModel(model);
    const strandsPerEdge=clamp(Math.floor(options.strandsPerEdge ?? 5),1,12);
    const maxStrands=clamp(Math.floor(options.maxStrands ?? 2800),1,6000);
    const furLength=clamp(Number(options.furLength ?? 0.014),0.0005,0.2);
    const seed=(options.seed ?? 24011)>>>0;
    const levels=[{name:'near',stride:1},{name:'far',stride:3}];
    const edgeTotal=model.strokes.reduce((n,s)=>n+s.edges.length,0);
    const requested=edgeTotal*strandsPerEdge;
    const selectionStride=Math.max(1,Math.ceil(requested/maxStrands));
    const result={schema:'astral.fur.groups.v1',sourceStrokeCount:model.strokes.length,sourceEdgeCount:edgeTotal,
      limits:{maxStrands,selectionStride,furLength},groups:[],lods:{near:[],far:[]}};
    // Ankkurit ovat lahteen omassa paikallisessa XYZ-koordinaatistossa.
    // Isamallin muunnos (siirto/kierto/skaalaus) sidotaan koko ryhmaan piirrossa.
    for(let i=0;i<model.strokes.length;i++){
      const s=model.strokes[i],rng=random((seed^(i*2654435761))>>>0);
      const centroid=s.points.length ? mul(s.points.reduce((a,p)=>add(a,p),[0,0,0]),1/s.points.length):[0,0,0];
      const raw=[];
      s.edges.forEach((edge,eIndex)=>{
        const a=s.points[edge[0]],b=s.points[edge[1]];
        const tangent=sub(b,a),edgeLen=Math.hypot(...tangent);
        if(edgeLen<1e-8) return;
        const t=norm(tangent);
        for(let k=0;k<strandsPerEdge;k++){
          // Maailmanlaajuinen, deterministinen tiheydenrajoitus.
          const ordinal=(result._edgeCounter||0)*strandsPerEdge+k;
          if(ordinal%selectionStride) continue;
          const u=clamp((k+0.24+0.52*rng())/strandsPerEdge,0.01,0.99);
          const base=add(a,mul(tangent,u));
          let outward=sub(base,centroid);
          outward=sub(outward,mul(t,dot(outward,t)));
          if(Math.hypot(...outward)<1e-6)outward=cross(t,Math.abs(t[1])<0.9?[0,1,0]:[1,0,0]);
          outward=norm(outward);
          const lateral=norm(cross(t,outward));
          const len=furLength*(0.65+0.65*rng());
          const lean=(rng()-.5)*0.42;
          const p1=add(base,add(mul(outward,len*.52),mul(lateral,len*lean*.3)));
          const p2=add(base,add(mul(outward,len),mul(lateral,len*lean)));
          raw.push([base,p1,p2]);
        }
        result._edgeCounter=(result._edgeCounter||0)+1;
      });
      const groupId='turkki-osa-'+(i+1);
      result.groups.push({id:groupId,parentStrokeIndex:i,plane:s.plane??null,strands:raw.length,selectable:true,perStrandSelection:false});
      for(const level of levels){
        const points=[],edges=[];
        for(let n=0;n<raw.length;n+=level.stride){
          const off=points.length;points.push(...raw[n]);edges.push([off,off+1],[off+1,off+2]);
        }
        // Yksi turkkiryhma = yksi piirtokappale, jonka kaikki 3D-karvat ovat vain yhdessa pistepuskurissa.
        result.lods[level.name].push({id:groupId,parentStrokeIndex:i,plane:s.plane??null,points,edges,
          metadata:{role:'fur-surface-detail',drawBatch:true,nonPhysical:true,selectWholeGroup:true}});
      }
    }
    delete result._edgeCounter;
    result.stats={nearStrands:result.lods.near.reduce((n,g)=>n+g.edges.length/2,0),
      farStrands:result.lods.far.reduce((n,g)=>n+g.edges.length/2,0),
      batches:result.groups.length};
    return result;
  }
  // Sovitin natiivia WebGL-piirrinta varten: yhdessa ryhmassa vain YKSI gl.drawArrays(gl.LINES,...).
  // Kunkin ryhman GPU-puskuri tehdaan kerran; kameran kääntö muuttaa vain matriisia.
  function lineVertexBuffer(group){
    const out=new Float32Array(group.edges.length*6);let j=0;
    for(const [a,b] of group.edges){for(const idx of [a,b])for(const n of group.points[idx])out[j++]=n;}
    return out;
  }
  return Object.freeze({generate,lineVertexBuffer,validateModel});
});
/* Astral K04L – 23 turkkiryhman turvallinen liitos 3D-kissan Mallit-korttiin. */
(()=>{'use strict';
 if(window.AstralK04LFurUI)return;
 window.AstralK04LFurUI=true;
 const DRAFT='astral.3d.draft.02cl.v1';
 const BACKUP='astral.k04l.pre-fur.v1';
 const REOPEN='astral.k04h.open3d.once';
 const en=document.documentElement.lang==='en';
 const tr=(fi,enText)=>en?enText:fi;
 let notice=null;
 function say(message){if(notice)notice.textContent=message;}
 function draftData(){
   const raw=localStorage.getItem(DRAFT);
   if(raw===null)throw Error(tr('Avaa ensin 3D-kissa.','Open the 3D cat first.'));
   const doc=JSON.parse(raw);
   if(!doc||doc.version!==1||!Array.isArray(doc.planes)||!Array.isArray(doc.strokes))throw Error('Invalid 3D draft');
   return {raw,doc};
 }
 function catParts(doc){
   const normal=doc.strokes.filter(s=>!s.k04lFur);
   if(normal.length<23)throw Error(tr('Avaa ensin 3D-kissa.','Open the 3D cat first.'));
   const first=normal.slice(0,23);
   const edges=first.reduce((n,s)=>n+(s.edges?.length||0),0);
   if(edges!==561)throw Error(tr('Valitse ensin 23-osainen 3D-kissa.','Select the 23-part 3D cat first.'));
   window.AstralFurGroups.validateModel({strokes:first});
   return {normal,first};
 }
 function reload3D(){try{sessionStorage.setItem(REOPEN,'1')}catch(_){ }location.reload();}
 function commit(previous,doc){
   const serialized=JSON.stringify(doc);
   if(serialized.length>400000)throw Error(tr('Turkkimallin tallenne on liian suuri.','Fur draft is too large.'));
   if(localStorage.getItem(BACKUP)===null)localStorage.setItem(BACKUP,previous);
   try{localStorage.setItem(DRAFT,serialized)}catch(e){
     try{localStorage.setItem(DRAFT,previous)}catch(_){}
     throw e;
   }
   reload3D();
 }
 function apply(level){
   try{
     if(window.AstralK04O?.state?.().active){
       if(!window.AstralK04R?.setFur?.(level==='near'?'dense':'light'))throw Error(tr('Sätkyukon 3D-turkki ei ole käytettävissä.','Puppet 3D fur is not available.'));
       say(tr('Sätkyukon turkki näkyy nyt 3D-pinnalla.','Puppet fur is now visible on the 3D surface.'));
       return;
     }
     if(!window.AstralFurGroups)throw Error('Fur generator not loaded');
     const {raw,doc}=draftData();
     const {normal,first}=catParts(doc);
     const mobile=matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent);
     const fur=window.AstralFurGroups.generate({strokes:first},{
       strandsPerEdge:mobile?2:5,maxStrands:mobile?560:2800,furLength:0.014
     });
     const added=fur.lods[level].map((g,i)=>({
       plane:g.plane,points:g.points,edges:g.edges,shape:'polyline',
       color:'#d0b3a2',width:1,k04lFur:true,k04lParent:i,
       name:tr('Turkki · osa ','Fur · part ')+(i+1),
       metadata:{role:'fur-surface-detail',nonPhysical:true,groupId:g.id}
     }));
     if(added.length!==23)throw Error('Invalid fur group count');
     commit(raw,{...doc,strokes:[...normal,...added]});
   }catch(e){say(tr('Turkin lisääminen epäonnistui: ','Could not add fur: ')+e.message);}
 }
 function remove(){
   try{
     if(window.AstralK04O?.state?.().active){
       if(!window.AstralK04R?.setFur?.('off'))throw Error('Puppet fur renderer unavailable');
       say(tr('Sätkyukon turkki poistettu näkyvistä.','Puppet fur hidden.'));
       return;
     }
     const {raw,doc}=draftData();
     const count=doc.strokes.filter(s=>s.k04lFur).length;
     if(!count){say(tr('Turkkikerrosta ei ole käytössä.','No fur layer is active.'));return;}
     commit(raw,{...doc,strokes:doc.strokes.filter(s=>!s.k04lFur)});
   }catch(e){say(e.message);}
 }
 function control(label,fn){
   const b=document.createElement('button');b.type='button';b.textContent=label;
   b.style.cssText='min-height:38px;padding:7px 10px;margin:3px;border:1px solid #d5b99b;border-radius:8px;background:#283248;color:#fffbe9;font:inherit;cursor:pointer';
   b.addEventListener('click',fn);return b;
 }
 function install(){
   if(document.getElementById('k04l-fur-controls'))return true;
   const card=document.getElementById('k04cat-model');if(!card)return false;
   const area=document.createElement('section');area.id='k04l-fur-controls';
   area.style.cssText='margin-top:9px;padding-top:8px;border-top:1px solid #70758c';
   const heading=document.createElement('div');heading.textContent=tr('Turkki · kissa ja sätkyukko','Fur · cat and puppet');heading.style.fontWeight='700';
   area.appendChild(heading);
   const row=document.createElement('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:2px';
   row.append(control(tr('Kevyt turkki','Light fur'),()=>apply('far')),
     control(tr('Tiheä turkki','Dense fur'),()=>apply('near')),
     control(tr('Poista turkki','Remove fur'),remove));
   area.appendChild(row);
   notice=document.createElement('div');notice.setAttribute('role','status');notice.style.cssText='font-size:12px;margin-top:4px;opacity:.9';
   notice.textContent=tr('Kissa: 23 ryhmää. Sätkyukko: liikkeitä seuraava 3D-turkki.','Cat: 23 groups. Puppet: articulated 3D fur.');
   area.appendChild(notice);card.appendChild(area);
   return true;
 }
 const ready=()=>{
   if(install())return;
   const obs=new MutationObserver(()=>{if(install())obs.disconnect()});
   obs.observe(document.body,{childList:true,subtree:true});
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
