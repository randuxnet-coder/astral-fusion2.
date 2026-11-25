/* Astral Tarot 02CO: independently animated head and hands, original Taikuri pixels only. */
(()=>{'use strict';
const previous=window.AstralTarotRitual;
if(!previous||previous.version!=='02CN')return;
const $=id=>document.getElementById(id);
const times={3:4140,5:5280,8:6990};
const L={fi:{shuffle:'Taikuri sekoittaa kortit',deal:'Taikuri jakaa kortit',major:'Suuri arkana · 3 korttia',minor:'Pieni arkana · 5 korttia',flip:'Käännä kortit itse'},
en:{shuffle:'The Magician shuffles the deck',deal:'The Magician deals the cards',major:'Major Arcana · 3 cards',minor:'Minor Arcana · 5 cards',flip:'Turn the cards yourself'}};
const NS='http://www.w3.org/2000/svg';
const paths={
 head:'M190 211 L215 153 L243 105 L291 75 L376 68 L447 105 L490 156 L505 215 L490 278 L462 328 L445 372 L417 400 L342 419 L285 400 L251 368 L220 319 L206 273 Z',
 left:'M116 480 L154 431 L195 407 L242 421 L277 432 L315 436 L339 453 L348 474 L328 496 L321 513 L294 527 L282 544 L254 553 L230 576 L197 587 L159 560 L135 528 Z',
 right:'M379 742 L396 711 L427 688 L453 684 L480 685 L492 670 L516 666 L543 679 L565 693 L609 727 L639 752 L624 793 L599 822 L550 838 L490 828 L430 806 L398 783 Z'
};
const el=(tag,cl,text)=>{const x=document.createElement(tag);if(cl)x.className=cl;if(text!==undefined)x.textContent=text;return x};
function svgEl(tag,attrs={}){const x=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))x.setAttribute(k,String(v));return x}
function img(src,klass){const x=el('img',klass);x.src=src;x.alt='';x.decoding='async';x.loading='eager';return x}
function preload(url){return new Promise(resolve=>{
 const x=new Image();let done=false;const finish=ok=>{if(done)return;done=true;clearTimeout(timer);x.onload=x.onerror=null;resolve(ok)};
 const timer=setTimeout(()=>finish(false),2600);x.onload=()=>finish(true);x.onerror=()=>finish(false);x.src=url;
})}
let run=0;
function renderMagician(url){
 const svg=svgEl('svg',{viewBox:'0 0 720 875',role:'img','aria-label':'Taikuri – alkuperäiset kasvot, erikseen liikkuva pää ja kädet',preserveAspectRatio:'xMidYMid meet'});
 svg.classList.add('astral-02co-svg');
 const defs=svgEl('defs');
 const blur=svgEl('filter',{id:'astral-02co-blur',x:'-15%',y:'-15%',width:'130%',height:'130%'});
 blur.append(svgEl('feGaussianBlur',{stdDeviation:'16'}));defs.append(blur);
 const mask=svgEl('mask',{id:'astral-02co-cut',maskUnits:'userSpaceOnUse',x:0,y:0,width:720,height:1080});
 mask.append(svgEl('rect',{x:0,y:0,width:720,height:1080,fill:'white'}));
 for(const p of Object.values(paths))mask.append(svgEl('path',{d:p,fill:'black',stroke:'black','stroke-width':'7'}));
 defs.append(mask);
 for(const [key,value]of Object.entries(paths)){
  const clip=svgEl('clipPath',{id:'astral-02co-'+key,clipPathUnits:'userSpaceOnUse'});
  clip.append(svgEl('path',{d:value}));defs.append(clip);
 }
 svg.append(defs);
 const background=()=>svgEl('image',{href:url,x:0,y:0,width:720,height:1080,preserveAspectRatio:'none'});
 const back=background();back.setAttribute('filter','url(#astral-02co-blur)');svg.append(back);
 const still=background();still.setAttribute('mask','url(#astral-02co-cut)');svg.append(still);
 for(const key of ['head','left','right']){
  const group=svgEl('g',{class:'astral-02co-'+key});
  const patch=background();patch.setAttribute('clip-path','url(#astral-02co-'+key+')');group.append(patch);svg.append(group);
 }
 return svg
}
function layout(table,from,to,label,type,backUrl){
 const group=el('section','astral-02co-group '+type),h=el('h3','astral-02co-group-title',label);
 group.append(h);const row=el('div','astral-02co-row');
 for(let i=from;i<to;i++){
  const slot=el('div','astral-02co-slot');slot.style.setProperty('--card-index',i);
  const card=img(backUrl,'astral-02co-dealt-card');slot.append(card);row.append(slot);
 }
 group.append(row);table.append(group)
}
async function play({cards,count,language,backUrl='selkapuoli_02m_uusi.webp',dealerUrl='taikuri.webp'}){
 if(!times[count]||!Array.isArray(cards)||cards.length!==count||new Set(cards.map(c=>c?.id)).size!==count||
 cards.some(c=>!Number.isInteger(c?.id)||!c.art))throw Error('Invalid original deck selection');
 if(document.hidden||(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches))return false;
 if(!await preload(dealerUrl)||!await preload(backUrl))throw Error('Original art unavailable');
 const board=$('board'),spread=$('spread');if(!board||!spread)throw Error('Tarot root missing');
 const w=L[language==='en'?'en':'fi'],token=++run,buttons=['deckMode','spreadMode','reset'];
 const was=buttons.map(id=>$(id)?.disabled);buttons.forEach(id=>{if($(id))$(id).disabled=true});
 const scene=el('section','astral-02co-scene'),title=el('p','astral-02co-caption',w.shuffle);
 title.setAttribute('aria-live','polite');
 const figure=el('div','astral-02co-figure');figure.append(renderMagician(dealerUrl));
 for(const side of ['left','right']){
  const deck=el('div','astral-02co-deck astral-02co-deck-'+side);deck.append(img(backUrl,'astral-02co-deck-image'));figure.append(deck)
 }
 const table=el('div','astral-02co-table');
 if(count===8){layout(table,0,3,w.major,'major',backUrl);layout(table,3,8,w.minor,'minor',backUrl)}
 else layout(table,0,count,'','single',backUrl);
 const progress=el('div','astral-02co-progress'),fill=el('div','astral-02co-fill');
 fill.style.animationDuration=times[count]+'ms';progress.append(fill);
 const info=el('p','astral-02co-help',w.flip);
 scene.append(title,figure,table,progress,info);
 board.classList.add('astral-02co-running');board.insertBefore(scene,spread);
 let abandoned=false;const leave=()=>{abandoned=true};window.addEventListener('pagehide',leave,{once:true});
 try{
  await new Promise(ok=>setTimeout(ok,2110));if(abandoned||token!==run)return false;
  title.textContent=w.deal;scene.classList.add('astral-02co-dealing');
  await new Promise(ok=>setTimeout(ok,times[count]-2110));return !abandoned&&token===run
 }finally{
  window.removeEventListener('pagehide',leave);scene.remove();board.classList.remove('astral-02co-running');
  buttons.forEach((id,i)=>{if($(id))$(id).disabled=Boolean(was[i])})
 }
}
window.AstralTarotRitual=Object.freeze({version:'02CO',play,timeFor:n=>times[n]||null,usesOriginalDeck:true,faceSource:'taikuri.webp',animationParts:['head','left-hand','right-hand']});
})();


/* Astral 02CR: restore star/rabbit/board links without modifying Tarot deck or ritual. */
(()=>{'use strict';
 if(window.Astral02CR) return;
 const isEn=()=>document.documentElement.lang.toLowerCase().startsWith('en');
 const text=(fi,en)=>isEn()?en:fi;
 const lang=()=>isEn()?'en':'fi';
 const load=(path)=>new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src=path;script.async=false;
  script.addEventListener('load',resolve,{once:true});script.addEventListener('error',()=>reject(new Error(path)),{once:true});
  document.body.appendChild(script);
 });
 const style=document.createElement('style');style.id='astral-02cr-styles';
 style.textContent='#astral02crExit{display:inline-flex;align-items:center;justify-content:center;border:1px solid #b9a479;border-radius:20px;padding:9px 12px;min-height:44px;background:#282044;color:#fff0d1;text-decoration:none;font-weight:650;font-size:12px}#astral02crExit:focus-visible{outline:3px solid #ffe9a2;outline-offset:3px}.header-actions{flex-wrap:wrap}';
 document.head.appendChild(style);
 const mast=document.querySelector('.header-actions');
 if(mast&&!document.getElementById('astral02crExit')){
  const exit=document.createElement('a');exit.id='astral02crExit';exit.href='/';
  const update=()=>{exit.textContent=text('Sulje Tarot','Close Tarot');exit.setAttribute('aria-label',text('Sulje Tarot ja palaa Astralin 3D-näkymään','Close Tarot and return to Astral 3D'));};
  update();mast.appendChild(exit);
  document.getElementById('switchFi')?.addEventListener('click',()=>queueMicrotask(update));
  document.getElementById('switchEn')?.addEventListener('click',()=>queueMicrotask(update));
  new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 }
 const diagnostics={version:'02CR',star:false,boardTarget:'/liitutaulu/',close:false,error:null};
 window.Astral02CR=diagnostics;
 (async()=>{
  try{
   await load('/tarot/02bk-star.js');
   const star=document.getElementById('astral02bkStar');
   if(!star)throw new Error('STAR_NOT_FOUND');
   star.addEventListener('click',event=>{
    if(document.getElementById('astral02bkOwner')?.open)return;
    if(document.getElementById('app')?.classList.contains('hidden'))return;
    event.preventDefault();event.stopImmediatePropagation();
    const bunny=document.getElementById('astral02bkBunny');
    if(bunny)bunny.src='/pupu/pupu_auki.webp';
    try{sessionStorage.setItem('astral02crBoardReturn','/tarot/?lang='+lang());}catch(_){}
    setTimeout(()=>location.assign('/liitutaulu/?lang='+lang()+'&from=tarot'),180);
   },true);
   diagnostics.star=true;
   await load('/tarot/02bs-close.js');
   diagnostics.close=true;
  }catch(error){diagnostics.error=String(error);console.error('Astral 02CR',error);}
 })();
})();


/* Astral 02CT: remove competing 02CS star; retain 02CR single accessible star and its owner-key hold. */
;(()=>{'use strict';const style=document.createElement('style');style.id='astral-02ct-star-mobile';style.textContent='.hero .sigil+.astral02bk-bunny{display:block!important;width:clamp(72px,21vw,98px)!important;height:auto!important;margin:0 auto 10px!important;object-fit:contain;position:relative;z-index:1;pointer-events:none}.hero .sigil{position:relative;z-index:2}.hero .astral02bk-star{min-height:48px;min-width:56px}@media(max-height:440px){.hero .sigil+.astral02bk-bunny{width:72px!important;margin-bottom:4px!important}}';document.head.appendChild(style);})();
