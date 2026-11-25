/* Astral 02CM: existing-deck ritual adapter, no duplicate deck or interpretations. */
(()=>{'use strict';
 if(window.AstralTarotRitual)return;
 const TIME={3:4140,5:5280,8:6990};
 const BACK='selkapuoli_02m_uusi.webp';
 let run=0;
 const cssReady=()=>Boolean(document.querySelector('link[href$="02cm-ritual.css"]'));
 const label=(language,fi,en)=>language==='en'?en:fi;
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 function validate({cards,count,backUrl,dealerUrl}){
   if(!Object.prototype.hasOwnProperty.call(TIME,count))throw Error('Unsupported spread');
   if(!Array.isArray(cards)||cards.length!==count||new Set(cards).size!==count)throw Error('Invalid source draw');
   if(cards.some(c=>!c||!Number.isInteger(c.id)||typeof c.art!=='string'||!c.art))throw Error('Original art missing');
   if(typeof backUrl!=='string'||!backUrl||typeof dealerUrl!=='string'||!dealerUrl)throw Error('Original deck assets missing');
 }
 function el(tag,cls,text){
   const e=document.createElement(tag);if(cls)e.className=cls;
   if(text!==undefined)e.textContent=text;return e;
 }
 function image(url,alt,cls){
   const node=el('img',cls);node.src=url;node.alt=alt;node.decoding='async';node.loading='eager';return node;
 }
 function preload(url){
   return new Promise(resolve=>{
     const img=new Image();let done=false;
     const finish=ok=>{if(done)return;done=true;clearTimeout(timer);img.onload=img.onerror=null;resolve(ok)};
     const timer=setTimeout(()=>finish(false),2200);
     img.onload=()=>finish(true);img.onerror=()=>finish(false);img.src=url;
   });
 }
 async function play({cards,count,language,backUrl=BACK,dealerUrl}){
   validate({cards,count,backUrl,dealerUrl});
   if(!cssReady())throw Error('Astral visual stylesheet missing');
   if(!document.getElementById('board'))throw Error('Original Tarot board missing');
   if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return false;
   if(document.hidden)return false;
   const stamp=++run;
   const images=await Promise.all([preload(dealerUrl),preload(backUrl)]);
   if(!images.every(Boolean))throw Error('Original art did not load');
   const board=document.getElementById('board'),spread=document.getElementById('spread');
   const deckMode=document.getElementById('deckMode'),spreadMode=document.getElementById('spreadMode'),reset=document.getElementById('reset');
   if(!spread)throw Error('Original Tarot spread missing');
   const wasDisabled=[deckMode?.disabled,spreadMode?.disabled,reset?.disabled];
   [deckMode,spreadMode,reset].forEach(e=>{if(e)e.disabled=true});
   const scene=el('section','astral-ritual-scene count-'+count);
   scene.setAttribute('role','group');
   scene.setAttribute('aria-label',label(language,'Taikurin korttijako','The Magician deals the cards'));
   const phase=el('p','astral-ritual-phase',label(language,'Taikuri sekoittaa kortit','The Magician shuffles the cards'));
   phase.setAttribute('role','status');
   phase.setAttribute('aria-live','polite');
   const dealer=el('div','astral-ritual-dealer');
   dealer.append(image(dealerUrl,label(language,'Alkuperäinen Taikuri-kortti','Original Magician card'),'astral-ritual-magician'));
   const held=el('div','astral-ritual-held');held.append(image(backUrl,'','astral-ritual-back'));
   dealer.append(held);
   const table=el('div','astral-ritual-table');
   for(let i=0;i<count;i++){
     const slot=el('div','astral-ritual-slot');
     slot.style.setProperty('--index',String(i));
     slot.style.setProperty('--delay',String(2200+i*570)+'ms');
     slot.append(image(backUrl,'','astral-ritual-card-back'));
     table.append(slot);
   }
   const prog=el('div','astral-ritual-progress');const fill=el('div','astral-ritual-fill');
   fill.style.animationDuration=TIME[count]+'ms';prog.append(fill);
   const guide=el('p','astral-ritual-hint',label(language,'Odota jakoa. Käännä sitten kortit itse.','After the deal, turn the cards yourself.'));
   scene.append(phase,dealer,table,prog,guide);
   board.classList.add('astral-ritual-running');
   board.insertBefore(scene,spread);
   let stopped=false;
   const stop=()=>{stopped=true};
   window.addEventListener('pagehide',stop,{once:true});
   try{
     await sleep(2200);
     if(stamp!==run||stopped)return false;
     phase.textContent=label(language,'Taikuri jakaa kortit','The Magician deals the cards');
     await sleep(TIME[count]-2200);
     if(stamp!==run||stopped)return false;
     phase.textContent=label(language,'Käännä kortit itse','Turn the cards yourself');
     return true;
   }finally{
     window.removeEventListener('pagehide',stop);
     scene.remove();board.classList.remove('astral-ritual-running');
     [deckMode,spreadMode,reset].forEach((e,i)=>{if(e)e.disabled=Boolean(wasDisabled[i])});
   }
 }
 window.AstralTarotRitual=Object.freeze({version:'02CM',timeFor:n=>TIME[n]||null,play,usesOriginalDeck:true});
})();

