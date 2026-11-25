/* Astral 02CN: original-identity Magician motion, 3+5 layout, opt-in narrated readings. */
(()=>{'use strict';
const old=window.AstralTarotRitual;
if(!old||old.version!=='02CM')return;
const $=id=>document.getElementById(id), durations={3:4140,5:5280,8:6990};
const langs={
fi:{shuffle:'Taikuri sekoittaa kortit',deal:'Taikuri jakaa kortit',flip:'Käännä kortit itse',major:'Suuri arkana · 3 korttia',minor:'Pieni arkana · 5 korttia',listen:'Kuuntele tulkinta',pause:'Tauko',continue:'Jatka',stop:'Lopeta',unavailable:'Ääniluku ei ole käytettävissä tällä selaimella',ready:'Valitse Kuuntele aloittaaksesi',playing:'Tulkintaa luetaan ääneen',paused:'Ääniluku keskeytetty',complete:'Ääniluku päättyi'},
en:{shuffle:'The Magician shuffles the deck',deal:'The Magician deals the cards',flip:'Turn the cards yourself',major:'Major Arcana · 3 cards',minor:'Minor Arcana · 5 cards',listen:'Listen to interpretation',pause:'Pause',continue:'Resume',stop:'Stop',unavailable:'Speech reading is unavailable in this browser',ready:'Select Listen to begin',playing:'Reading the interpretation',paused:'Reading paused',complete:'Reading finished'}
};
const tr=()=>langs[document.documentElement.lang==='en'?'en':'fi'];
const put=(tag,className,txt)=>{const e=document.createElement(tag);if(className)e.className=className;if(txt!==undefined)e.textContent=txt;return e};
function photo(src,cls,alt=''){const i=put('img',cls);i.src=src;i.alt=alt;i.decoding='async';i.loading='eager';i.draggable=false;return i}
function getTiming(n){return durations[n]||null}
function validCards(cards,count){
 if(!Object.prototype.hasOwnProperty.call(durations,count)||!Array.isArray(cards)||cards.length!==count)return false;
 return new Set(cards.map(x=>x?.id)).size===count&&cards.every(c=>Number.isInteger(c.id)&&typeof c.art==='string'&&c.art.length>0);
}
function preload(url){return new Promise(done=>{const im=new Image();let settled=false;const finish=ok=>{if(settled)return;settled=true;clearTimeout(w);im.onload=im.onerror=null;done(ok)};const w=setTimeout(()=>finish(false),2500);im.onload=()=>finish(true);im.onerror=()=>finish(false);im.src=url;})}
let run=0;
async function play({cards,count,language,backUrl='selkapuoli_02m_uusi.webp',dealerUrl='taikuri.webp'}){
 if(!validCards(cards,count))throw Error('Original Astral deck is unavailable');
 if(document.hidden||(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches))return false;
 if(!await preload(dealerUrl)||!await preload(backUrl))throw Error('Original Magician or card back did not load');
 const board=$('board'),spread=$('spread');if(!board||!spread)throw Error('Tarot host missing');
 const locale=language==='en'?'en':'fi',w=langs[locale],id=++run;
 const toggleIds=['deckMode','spreadMode','reset'],state=toggleIds.map(key=>$(key)?.disabled);
 toggleIds.forEach(key=>{if($(key))$(key).disabled=true});
 const scene=put('section','astral-02cn-scene');
 scene.setAttribute('aria-label',w.shuffle);scene.setAttribute('role','group');
 const header=put('p','astral-02cn-caption',w.shuffle);header.setAttribute('aria-live','polite');
 const figure=put('div','astral-02cn-figure');
 // Face and hands are all repeated crops of the original image; no new/replaced facial pixels.
 figure.append(photo(dealerUrl,'astral-02cn-portrait',locale==='fi'?'Alkuperäinen Taikuri':'Original Magician'));
 figure.append(photo(dealerUrl,'astral-02cn-head'),photo(dealerUrl,'astral-02cn-left-hand'),photo(dealerUrl,'astral-02cn-right-hand'));
 const handdeck=put('div','astral-02cn-handdeck');handdeck.append(photo(backUrl,'astral-02cn-deckback'));figure.append(handdeck);
 const table=put('div','astral-02cn-table');
 function group(from,to,label,type){
  const area=put('section','astral-02cn-group '+type);
  const title=put('h3','astral-02cn-group-title',label);area.append(title);
  const grid=put('div','astral-02cn-grid');
  for(let i=from;i<to;i++){const slot=put('div','astral-02cn-slot');slot.style.setProperty('--i',i);slot.setAttribute('aria-label',(i+1)+'. '+(type==='major'?w.major:w.minor));slot.append(photo(backUrl,'astral-02cn-card'));grid.append(slot)}
  area.append(grid);table.append(area);
 }
 if(count===8){group(0,3,w.major,'major');group(3,8,w.minor,'minor')}
 else group(0,count,'',count===3?'three':'five');
 const bar=put('div','astral-02cn-progress');const fill=put('div','astral-02cn-progress-fill');fill.style.animationDuration=durations[count]+'ms';bar.append(fill);
 const hint=put('p','astral-02cn-help',w.flip);
 scene.append(header,figure,table,bar,hint);board.classList.add('astral-02cn-running');board.insertBefore(scene,spread);
 let left=false;const gone=()=>{left=true};window.addEventListener('pagehide',gone,{once:true});
 try{
  await new Promise(ok=>setTimeout(ok,2110));if(id!==run||left)return false;
  header.textContent=w.deal;figure.classList.add('dealing');
  await new Promise(ok=>setTimeout(ok,durations[count]-2110));
  return id===run&&!left;
 }finally{
  window.removeEventListener('pagehide',gone);scene.remove();board.classList.remove('astral-02cn-running');
  toggleIds.forEach((key,i)=>{if($(key))$(key).disabled=!!state[i]});
 }
}
window.AstralTarotRitual=Object.freeze({version:'02CN',timeFor:getTiming,play,usesOriginalDeck:true,originalFace:'taikuri.webp'});
// Optional browser speech: never automatically starts. Controls are attached to existing reading, not the 3D board.
const reading=$('reading'),interp=$('interpretation');
if(!reading||!interp)return;
const panel=put('section','astral-02cn-speech');panel.id='astral-02cn-speech';
const row=put('div','astral-02cn-speech-row');
const listen=put('button','button',tr().listen),pause=put('button','button secondary',tr().pause),stop=put('button','button secondary',tr().stop);
for(const b of [listen,pause,stop])b.type='button';
const hint=put('p','astral-02cn-speech-status',tr().ready);hint.setAttribute('role','status');hint.setAttribute('aria-live','polite');
row.append(listen,pause,stop);panel.append(row,hint);reading.insertBefore(panel,interp);
const synth=window.speechSynthesis,available=!!(synth&&window.SpeechSynthesisUtterance);
let generation=0,units=[],cursor=0,started=false,paused=false;
if(!available){listen.disabled=pause.disabled=stop.disabled=true;hint.textContent=tr().unavailable}
function updateButtons(){pause.disabled=!available||!started;stop.disabled=!available||!started;pause.textContent=paused?tr().continue:tr().pause;listen.textContent=tr().listen}
function cancel(status){generation++;units=[];cursor=0;started=false;paused=false;if(available)synth.cancel();if(status)hint.textContent=status;updateButtons()}
function chunks(text){
 const words=text.replace(/\s+/g,' ').trim().split(' '),out=[];let part='';
 for(const word of words){if(!word)continue;if((part+' '+word).length>165&&part){out.push(part);part=word}else part+=(part?' ':'')+word}
 if(part)out.push(part);return out
}
function voicesFor(locale){const voices=synth.getVoices?.()||[],lang=locale==='fi'?'fi':'en';
 const choices=voices.filter(x=>x.lang?.toLowerCase().startsWith(lang));
 const maleHints=locale==='fi'?/matti|heikki|juhani|pekka|male|mies/i:/david|daniel|mark|george|male|man/i;
 return choices.find(x=>maleHints.test(x.name))||choices.find(x=>x.default)||choices[0]||null
}
function nextPart(token,locale){
 if(token!==generation||!started||!available)return;
 if(cursor>=units.length){cancel(tr().complete);return}
 const unit=new window.SpeechSynthesisUtterance(units[cursor++]);
 unit.lang=locale==='fi'?'fi-FI':'en-US';unit.rate=.87;unit.pitch=.85;unit.volume=1;
 const v=voicesFor(locale);if(v)unit.voice=v;
 unit.onend=()=>nextPart(token,locale);
 unit.onerror=e=>{if(e.error==='interrupted'||e.error==='canceled')return;cancel(tr().unavailable)};
 synth.speak(unit)
}
listen.addEventListener('click',()=>{
 if(!available)return;
 cancel();const locale=document.documentElement.lang==='en'?'en':'fi';
 // Use already rendered existing interpretation, not a separate interpretation algorithm.
 const text=[reading.querySelector('#readingHeading')?.textContent,interp.textContent,$('synthesis')?.textContent].filter(Boolean).join('. ');
 units=chunks(text);if(!units.length){hint.textContent=tr().ready;return}
 started=true;updateButtons();hint.textContent=tr().playing;nextPart(generation,locale)
});
pause.addEventListener('click',()=>{
 if(!available||!started)return;
 if(paused){synth.resume();paused=false;hint.textContent=tr().playing}
 else{synth.pause();paused=true;hint.textContent=tr().paused}
 updateButtons()
});
stop.addEventListener('click',()=>cancel(tr().ready));
for(const id of ['reset','draw','switchFi','switchEn','deckMode','spreadMode'])$(id)?.addEventListener('click',()=>cancel(tr().ready));
window.addEventListener('pagehide',()=>cancel());
if(window.MutationObserver){
 const watcher=new MutationObserver(()=>{cancel(tr().ready);listen.textContent=tr().listen;stop.textContent=tr().stop;updateButtons()});
 watcher.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}
updateButtons();
})();
