/* Astral K04N · Leonardo da Vincin Vitruviuksen mies: yksi valmiiksi mukana oleva 3D-tekstuurikoe. */
(()=>{'use strict';
 if(window.AstralK04N)return;
 const KEY='astral.k04m.fur.image.v1', DRAFT='astral.3d.draft.02cl.v1';
 const en=document.documentElement.lang==='en';
 const tr=(fi,eng)=>en?eng:fi;
 let button,notice;
 const say=s=>{if(notice)notice.textContent=s};
 function catState(){
   let doc;try{doc=JSON.parse(localStorage.getItem(DRAFT)||'null')}catch(_){return null}
   if(!Array.isArray(doc?.strokes))return null;
   const base=doc.strokes.filter(s=>!s.k04lFur);
   if(base.length<23||base.slice(0,23).reduce((n,s)=>n+(Array.isArray(s.edges)?s.edges.length:0),0)!==561)return null;
   return {hasFur:doc.strokes.some(s=>s.k04lFur)};
 }
 async function apply(){
   const state=catState();
   if(!state){say(tr('Avaa ensin 3D-kissa.','Open the 3D cat first.'));return;}
   if(!window.AstralK04M?.refresh){say(tr('Kuvan tuonti ei ole vielä valmis.','Image import is not ready yet.'));return;}
   button.disabled=true;
   try{
     const res=await fetch('./vitruvian-man.webp',{cache:'force-cache'});
     if(!res.ok)throw Error('HTTP '+res.status);
     const blob=await res.blob();
     if(blob.type!=='image/webp'||blob.size>35000)throw Error('invalid demo image');
     const data=await new Promise((resolve,reject)=>{
       const reader=new FileReader();
       reader.onload=()=>resolve(reader.result);
       reader.onerror=()=>reject(Error('image read failed'));
       reader.readAsDataURL(blob);
     });
     if(typeof data!=='string'||data.length>50000)throw Error('image too large');
     const previous=localStorage.getItem(KEY);
     if(previous!==null)localStorage.setItem('astral.k04n.previous.image.v1',previous);
     localStorage.setItem(KEY,JSON.stringify({
       version:1,data,targetGroup:0,width:240,height:329,
       source:'Leonardo da Vinci / Wikimedia Commons – public domain'
     }));
     if(!state.hasFur){
       const add=[...document.querySelectorAll('#k04l-fur-controls button')]
         .find(b=>/Kevyt turkki|Light fur/.test(b.textContent));
       if(!add)throw Error('fur option missing');
       say(tr('Liitetään kuva ja turkkikerros…','Attaching image and fur…'));
       add.click();
     }else{
       window.AstralK04M.refresh();
       say(tr('Da Vincin mies on kiinnitetty 3D-pintaan.','Vitruvian Man attached to the 3D surface.'));
     }
   }catch(err){say(tr('Kuvan liittäminen epäonnistui: ','Could not attach image: ')+err.message);}
   finally{button.disabled=false;}
 }
 function install(){
   if(document.getElementById('k04n-vitruvian'))return true;
   const root=document.getElementById('k04m-image-import');
   if(!root)return false;
   const row=root.firstElementChild;
   if(!row)return false;
   button=document.createElement('button');
   button.id='k04n-vitruvian';button.type='button';
   button.textContent=tr('Da Vincin mies','Vitruvian Man');
   button.title=tr('Leonardo da Vincin teos 3D-tekstuurikokeiluun','Leonardo da Vinci artwork for 3D texture testing');
   button.addEventListener('click',apply);
   row.insertBefore(button,row.children[1]||null);
   notice=document.createElement('div');notice.setAttribute('role','status');
   notice.style.cssText='font-size:12px;margin-top:4px';
   root.appendChild(notice);
   return true;
 }
 function boot(){
   if(install())return;
   const obs=new MutationObserver(()=>{if(install())obs.disconnect();});
   obs.observe(document.body,{childList:true,subtree:true});
 }
 window.AstralK04N=Object.freeze({version:'K04N',ready:()=>!!document.getElementById('k04n-vitruvian')});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
