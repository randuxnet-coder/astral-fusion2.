(()=>{'use strict';
const $=id=>document.getElementById(id);
const language=new URLSearchParams(location.search).get('lang')==='en'?'en':'fi';
document.documentElement.lang=language;
const words={fi:{back:'Takaisin Tarotiin',rabbit:'Jänö ja liitutaulu',nose:'Omistajan avain – jäniksen nenä',out:'Loitonna',in:'Lähennä',gyro:'Gyro',finger:'Sormi',modeLabel:'Piirtotapa',fingerHint:'Piirrä yhdellä sormella',gyroHint:'Piirrä kallistamalla puhelinta',crop:'Leikkaus',more:'Merkinnät · Piirto',sheet:'Yhteinen liitutaulu',close:'Sulje',help:'Viimeisin julkaistu piirros on keltainen. Aiemmat näkyvät liidunvalkoisina. Luonnos pysyy yksityisenä julkaisemiseen asti.',day:'Näytä merkinnät päivään asti',refresh:'Päivitä',input:'Muistiinpano (valinnainen)',placeholder:'Kirjoita yhteinen muistiinpano…',erase:'Pyyhi oma luonnos',publish:'Julkaise yhteiselle taululle',history:'Julkaistut muistiinpanot',privacy:'Julkaistu piirros näkyy kaikille. Muiden merkintöjä ei voi poistaa tästä näkymästä.',loading:'Haetaan yhteisiä merkintöjä…',empty:'Yhteinen taulu on vielä tyhjä.',count:'Julkaistuja merkintöjä:',ready:'Piirrä sormella tai valitse gyro.',draft:'Oma luonnos · ei vielä julkaistu',full:'Luonnos täynnä: julkaise tai pyyhi.',publishWait:'Julkaistaan…',published:'Julkaistu yhteiselle taululle.',failed:'Tallennus epäonnistui. Luonnos säilyi.',noWrites:'Julkaisu ei ole nyt käytettävissä.',offline:'Merkintöjä ei saatu ladattua. Oma luonnos toimii.',noNotes:'Ei julkaistuja muistiinpanoja.',keyTitle:'Omistajan avain',keyHelp:'Avain tarkistetaan palvelimella eikä sitä tallenneta selaimeen.',verify:'Tarkista',checking:'Tarkistetaan…',accepted:'Avain vahvistettu.',denied:'Avain ei kelpaa.',network:'Yhteysvirhe.',gyroUnsupported:'Laitteen kallistusohjaus ei ole käytettävissä.',gyroHelp:'Liikuta puhelinta liikuttaaksesi tähtäintä. Napauta taulua aloittaaksesi tai lopettaaksesi piirtämisen.',gyroOn:'Gyro käytössä · napauta aloittaaksesi piirtämisen.',fingerOn:'Yhden sormen piirto käytössä.',cropOn:'Rajaa alue vetämällä sormella.',cropShort:'Rajaus on liian pieni.',reset:'Zoom palautettu.',limit:'Enintään 160 piirtojaksoa yhdessä julkaisussa.',tap:'Napauta taulua piirtääksesi.',practice:'Fuusiokammion tähtäys',practiceOff:'Lopeta harjoitus',practiceStart:'Fuusiokammio: tähtää maalitaulun ytimeen ja napauta piirtoalustaa.',practiceHit:'Täysosuma! Fuusiokammio on leikillisesti sytytetty! 🐇',practiceClose:'Melkein! Reaktorin pupu nyökkää hyväksyvästi.',practiceMiss:'Huti! Pupu pyytää tähtäämään uudelleen.',practiceDisabled:'Gyroa ei saatu käyttöön; harjoitusta ei aloitettu.',practiceHint:'Keskusta on maalitaulussa keltainen. Tähtäin liikkuu kallistamalla.',practiceTitle:'Gyron säädöt ja harjoitus',practiceNotPhysics:'Fuusiokammio on humoristinen käyttöliittymän tähtäystesti, ei oikea sytytyskoe.',practiceNew:'Uusi maali',practiceSettings:'Avaa säätimet',practiceSensor:'Pidä laitetta haluamassasi asennossa, myös lähes pystysuorassa. Kalibroi sitten.',calibrate:'Kalibroi nykyinen asento',calibrated:'Asento kalibroitu. Voit kallistaa puhelinta myös lähes pystysuorassa.',calibrateWaiting:'Gyro ei vielä välitä suuntatietoa. Tarkista laitteen oikeudet.',xSensitivity:'X-herkkyys',ySensitivity:'Y-herkkyys',gyroAngle:'Puhelimen kallistus',gyroNoEvents:'Gyro ei välitä suuntatietoa; tarkista selaimen oikeudet.'},en:{back:'Back to Tarot',rabbit:'Rabbit and chalkboard',nose:'Owner key – rabbit nose',out:'Zoom out',in:'Zoom in',gyro:'Gyro',finger:'Finger',modeLabel:'Drawing mode',fingerHint:'Draw with one finger',gyroHint:'Draw by tilting your phone',crop:'Crop',more:'Notes · Drawing',sheet:'Shared chalkboard',close:'Close',help:'The latest published drawing is yellow. Earlier ones are chalk white. A draft stays private until published.',day:'Show marks through date',refresh:'Refresh',input:'Note (optional)',placeholder:'Write a shared note…',erase:'Erase my draft',publish:'Publish to shared board',history:'Published notes',privacy:'Published drawings are visible to everyone. You cannot delete others’ marks here.',loading:'Loading shared marks…',empty:'The shared chalkboard is still empty.',count:'Published marks:',ready:'Draw with one finger, or choose gyro.',draft:'My draft · not published',full:'Draft full: publish or erase.',publishWait:'Publishing…',published:'Published to the shared board.',failed:'Save failed. Your draft was kept.',noWrites:'Publishing is currently unavailable.',offline:'Could not load shared marks. You can still draw.',noNotes:'No published notes yet.',keyTitle:'Owner key',keyHelp:'The key is checked on the server and never stored in the browser.',verify:'Verify',checking:'Checking…',accepted:'Key verified.',denied:'Invalid key.',network:'Connection error.',gyroUnsupported:'Device motion is unavailable.',gyroHelp:'Move your phone to aim. Tap the board to start or stop drawing.',gyroOn:'Gyro enabled · tap to start drawing.',fingerOn:'One-finger drawing enabled.',cropOn:'Drag on the board to crop.',cropShort:'Crop area is too small.',reset:'Zoom reset.',limit:'Up to 160 drawing segments per publication.',tap:'Tap the board to draw.',practice:'Fusion chamber target',practiceOff:'End practice',practiceStart:'Fusion chamber: aim at the target center, then tap the canvas.',practiceHit:'Bullseye! The pretend fusion chamber has ignited! 🐇',practiceClose:'So close! The reactor rabbit nods approvingly.',practiceMiss:'Miss! The rabbit asks you to try aiming again.',practiceDisabled:'Gyro is unavailable; practice did not start.',practiceHint:'The yellow center is the target. Aim by tilting the phone.',practiceTitle:'Gyro settings and practice',practiceNotPhysics:'This fusion chamber is a playful input-control test, not a physical ignition test.',practiceNew:'Next target',practiceSettings:'Open settings',practiceSensor:'Hold your device in a comfortable position, even nearly upright. Then calibrate.',calibrate:'Calibrate current pose',calibrated:'Pose calibrated. You can also use the phone nearly upright.',calibrateWaiting:'No gyro readings have arrived. Check device permissions.',xSensitivity:'X sensitivity',ySensitivity:'Y sensitivity',gyroAngle:'Device tilt',gyroNoEvents:'No gyro readings. Check browser permissions.'}};
const w=words[language],svg=$('board-svg'),frame=$('board-wrap'),pub=$('published'),draft=$('draft'),cursor=$('aim'),cropBox=$('selection'),day=$('day'),status=$('status'),hint=$('hint'),notes=$('history');
const NS='http://www.w3.org/2000/svg';const targetPoints=[{x:310,y:98},{x:165,y:85},{x:274,y:138},{x:210,y:110}];
let view={x:0,y:0,w:480,h:210},mode='finger',drawMode='finger',gyroPermissionRequest=0,practice=false,practicePosition=0,sensorSample=null,lastSensorTime=0,gyroSensitivityX=1,gyroSensitivityY=1,smoothGyro=null,gyroEventCount=0,cropping=false,gyroRecord=false,baseline=null,orientation=null,gyroPoint={x:240,y:105},gesture=null,seq=0,busy=false,writesEnabled=false,calendarToday='',currentYear=new Date().getFullYear(),entries=[],strokes=[],ongoing=null,activePointer=null,pointers=new Map(),latestNote='',loaded=false;
function setText(){for(const [id,key] of Object.entries({'back':'back','rabbit':'rabbit','nose':'nose','zoom-out':'out','zoom-in':'in','gyro':'gyro','finger':'finger','crop':'crop','more':'more','sheet-title':'sheet','sheet-close':'close','sheet-help':'help','day-label':'day','refresh':'refresh','input-label':'input','erase':'erase','publish':'publish','history-title':'history','privacy':'privacy','gyro-config-title':'practiceTitle','gyro-sim-note':'practiceNotPhysics','sens-x-label':'xSensitivity','sens-y-label':'ySensitivity','gyro-calibrate':'calibrate','gyro-new-target':'practiceNew','key-title':'keyTitle','key-help':'keyHelp','verify':'verify','key-close':'close'})){const el=$(id);if(el){if(el.classList.contains('hotspot')||['rabbit','nose'].includes(id))el.setAttribute('aria-label',w[key]);else el.textContent=w[key]}}$('note-input').placeholder=w.placeholder;$('gyro-practice').textContent=w.practice;$('sensor-state').textContent=w.practiceSensor;$('drawing-mode-label').textContent=w.modeLabel;$('finger').setAttribute('aria-label',w.fingerHint);$('gyro').setAttribute('aria-label',w.gyroHint)}
setText();
function tell(text){status.textContent=text;hint.textContent=text}
function today(){const a=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Helsinki',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));return `${a.year}-${a.month}-${a.day}`}
calendarToday=today();currentYear=Number(calendarToday.slice(0,4));day.value=day.max=calendarToday;day.min=String(currentYear)+'-01-01';
function addSvg(tag,attrs,parent){const n=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));parent.append(n);return n}
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
function setView(){view.w=clamp(view.w,480/6,480);view.h=clamp(view.h,210/6,210);view.x=clamp(view.x,0,480-view.w);view.y=clamp(view.y,0,210-view.h);window.AstralChalkboardB9?.refreshMarker?.();window.AstralChalkboardB12?.refresh?.();svg.setAttribute('viewBox',`${view.x.toFixed(3)} ${view.y.toFixed(3)} ${view.w.toFixed(3)} ${view.h.toFixed(3)}`)}
function zoomAt(factor,px=.5,py=.5){const oldX=view.x+view.w*px,oldY=view.y+view.h*py;const ratio=view.w/view.h;const width=clamp(view.w/factor,480/6,480);view.w=width;view.h=width/ratio;view.x=oldX-px*view.w;view.y=oldY-py*view.h;setView()}
function resetZoom(){view={x:0,y:0,w:480,h:210};setView();tell(w.reset)}
function toLogical(e){const r=svg.getBoundingClientRect();return {x:clamp(view.x+(e.clientX-r.left)/Math.max(1,r.width)*view.w,0,480),y:clamp(view.y+(e.clientY-r.top)/Math.max(1,r.height)*view.h,0,210)}}
function toPixel(p){const r=svg.getBoundingClientRect();return{x:(p.x-view.x)/view.w*r.width,y:(p.y-view.y)/view.h*r.height}}
function showCursor(eOrPoint,isLogical=false){const r=svg.getBoundingClientRect();const x=isLogical?(eOrPoint.x-view.x)/view.w*r.width:eOrPoint.clientX-r.left;const y=isLogical?(eOrPoint.y-view.y)/view.h*r.height:eOrPoint.clientY-r.top;cursor.style.left=`${clamp(x,0,r.width)}px`;cursor.style.top=`${clamp(y,0,r.height)}px`;cursor.style.display='block'}
function addSegment(a,b,pressure){if(strokes.length>=4000){tell(w.full);return}const p=clamp(pressure||.5,.1,1);const width=Math.round(clamp(1.25+p*6,1.5,8.9)*100)/100;const seg=[a.x,a.y,b.x,b.y,width].map(x=>+x.toFixed(2));b9OnSegmentAdded();strokes.push(seg);const isDot=Math.hypot(a.x-b.x,a.y-b.y)<.1;const path=isDot?`M${a.x} ${a.y}l.15 .15`:`M${a.x} ${a.y}L${b.x} ${b.y}`;addSvg('path',{d:path,stroke:'#ffe36a','stroke-width':width,'vector-effect':'non-scaling-stroke'},draft);$('publish').disabled=busy||!writesEnabled||(!strokes.length&&!$('note-input').value.trim())||day.value!==calendarToday}
function appendPoint(p,pressure){if(!ongoing){ongoing=p;return}const d=Math.hypot(p.x-ongoing.x,p.y-ongoing.y);if(d<.75)return;addSegment(ongoing,p,pressure);ongoing=p}
function finishStroke(){if(ongoing&&!strokes.length){const a=ongoing;addSegment(a,{x:clamp(a.x+.4,0,480),y:a.y},.5)}ongoing=null;activePointer=null}
function renderHistory(){const cutoff=day.value||calendarToday;const selected=entries.filter(e=>e._day<=cutoff);const drawn=selected.filter(e=>Array.isArray(e.segments)&&e.segments.length);const latest=drawn.at(-1);const groups=[new Map(),new Map()];for(const e of selected){const group=groups[e===latest?1:0];for(const seg of e.segments||[]){if(!Array.isArray(seg)||seg.length!==5||seg.some(v=>!Number.isFinite(Number(v))))continue;const width=clamp(Math.round(seg[4]*2)/2,1.5,9.5);const d=`M${seg[0]} ${seg[1]}L${seg[2]} ${seg[3]}`;group.set(width,(group.get(width)||'')+d)}}pub.replaceChildren();for(let i=0;i<groups.length;i++){for(const [width,d] of groups[i])addSvg('path',{d,stroke:i?'#ffe06b':'#f4f1e8','stroke-width':width,'stroke-opacity':i?1:.91,'vector-effect':'non-scaling-stroke'},pub)}const messages=selected.filter(e=>typeof e.message==='string'&&e.message.trim());const last=messages.at(-1);$('latest-note').textContent=last?`${last._day} · ${last.message}`:'';notes.replaceChildren();if(!messages.length){const li=document.createElement('li');li.textContent=w.noNotes;notes.append(li)}for(const e of messages){const li=document.createElement('li');li.textContent=`${e._day} · ${e.message}`;if(e===last)li.classList.add('latest');notes.append(li)}if(loaded)tell(selected.length?(language==='en'?'Saved locally: ':'Laitteelle tallennettuja: ')+selected.length:(language==='en'?'No local marks yet':'Ei vielä laitteelle tallennettuja merkintöjä'))}
async function request(path,opts={}){if(opts.method&&opts.method!=='GET')throw Error('Remote writes disabled');const url=new URL(path,location.origin),year=Number(url.searchParams.get('year')||new Date().getFullYear());if(url.searchParams.get('mode')==='index')return window.AstralLocalBoardD16ZJ.index(year);if(url.searchParams.get('mode')==='day')return window.AstralLocalBoardD16ZJ.day(year,url.searchParams.get('day'));throw Error('Unsupported local request')}
async function refresh(){const id=++seq;loaded=false;tell(w.loading);try{const index=await request(`/api/rabbit-board?mode=index&year=${currentYear}`);if(id!==seq)return;writesEnabled=index.writesEnabled===true&&index.storageReady===true;calendarToday=index.today||today();day.max=calendarToday;if(day.value>day.max)day.value=day.max;const days=(Array.isArray(index.days)?index.days:[]).filter(s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&s.slice(0,4)===String(currentYear)&&s>='2026-11-17').sort();const out=new Array(days.length);let next=0;async function worker(){while(next<days.length){const ix=next++;const d=days[ix];const result=await request(`/api/rabbit-board?mode=day&year=${currentYear}&day=${encodeURIComponent(d)}`);out[ix]=Array.isArray(result.entries)?result.entries.map((e,i)=>({...e,_day:d,_seq:i})):[]}}await Promise.all(Array.from({length:Math.min(4,days.length)},worker));if(id!==seq)return;entries=out.flat();loaded=true;renderHistory();if(!writesEnabled)tell(w.noWrites)}catch(e){if(id!==seq)return;loaded=false;writesEnabled=false;tell(language==='en'?'Shared storage unavailable. Private draft unchanged. Use Save private backup in the drawing panel.':'Verkkotallennus ei vastaa. Yksityinen luonnos säilyy. Tallenna varmuuskopio Merkinnät-valikosta.')}finally{if(id===seq)updatePublish()}}
function updatePublish(){const note=$('note-input').value.trim();$('publish').disabled=busy||!writesEnabled||day.value!==calendarToday||(!strokes.length&&!note)}
function setMode(next){
 if(!['gyro','finger','crop'].includes(next))return;
 gyroPermissionRequest++;
 if(next!=='crop')drawMode=next;
 if(practice&&next!=='gyro')setPractice(false);
 mode=next;cropping=false;gesture=null;activePointer=null;ongoing=null;gyroRecord=false;
 for(const k of ['gyro','finger']){const selected=drawMode===k;$(k).dataset.on=String(selected);$(k).setAttribute('aria-checked',String(selected))}
 $('crop').dataset.on=String(next==='crop');$('crop').setAttribute('aria-pressed',String(next==='crop'));
 cursor.style.display='none';tell(next==='gyro'?w.gyroHelp:next==='crop'?w.cropOn:w.fingerOn)
}
async function enableGyro(){
 const request=++gyroPermissionRequest;
 try{const D=window.DeviceOrientationEvent;if(!D)throw Error('unsupported');
  if(typeof D.requestPermission==='function'&&await D.requestPermission()!=='granted')throw Error('denied');
  if(request!==gyroPermissionRequest)return false;
  baseline=null;smoothGyro=null;setMode('gyro');return true;
 }catch(_){if(request!==gyroPermissionRequest)return false;setMode('finger');tell(w.gyroUnsupported);return false}
}
function readSensitivity(){gyroSensitivityX=+($('sens-x').value)||1;gyroSensitivityY=+($('sens-y').value)||1;$('sens-x-value').textContent=gyroSensitivityX.toFixed(1)+'×';$('sens-y-value').textContent=gyroSensitivityY.toFixed(1)+'×'}
function calibrateGyro(){if(!sensorSample||Date.now()-lastSensorTime>10000){tell(w.calibrateWaiting);return false}baseline={...sensorSample};smoothGyro=null;gyroPoint={x:240,y:105};showCursor(gyroPoint,true);tell(w.calibrated);$('sensor-state').textContent=w.calibrated;return true}
function orientationAxes(e){const dx=normalizeAngle(e.gamma-baseline.gamma),dy=normalizeAngle(e.beta-baseline.beta);const ang=(window.screen?.orientation?.angle??0)%360;if(ang===90)return{x:-dy,y:dx};if(ang===270)return{x:dy,y:-dx};if(ang===180)return{x:-dx,y:-dy};return{x:dx,y:dy}}
function renderPracticeTarget(){const group=$('target-overlay'),p=targetPoints[practicePosition%targetPoints.length];group.replaceChildren();if(!practice){group.classList.remove('on');return}group.classList.add('on');const bounds=svg.getBoundingClientRect(),scaleY=(bounds.width/Math.max(1,view.w))/(bounds.height/Math.max(1,view.h));const target=addSvg('g',{transform:`translate(${p.x} ${p.y}) scale(1 ${scaleY.toFixed(4)})`},group);addSvg('circle',{r:65,class:'hull'},target);addSvg('circle',{r:53,class:'ring'},target);addSvg('circle',{r:37,fill:'#2d4552',stroke:'#ffeec6','stroke-width':2},target);addSvg('circle',{r:24,fill:'#552c67',stroke:'#e9d4f5','stroke-width':2},target);addSvg('circle',{r:16,class:'bullseye'},target);for(let i=0;i<8;i++){const a=i*Math.PI/4;addSvg('circle',{cx:(58*Math.cos(a)).toFixed(2),cy:(58*Math.sin(a)).toFixed(2),r:3,class:'bolts'},target)}const text=addSvg('text',{'text-anchor':'middle',y:-72},target);text.textContent=language==='fi'?'FUUSIO-KAMMIO':'FUSION CHAMBER';const caption=addSvg('text',{'text-anchor':'middle',y:4,'font-size':'9'},target);caption.textContent=language==='fi'?'YDIN':'CORE'}
function evaluatePractice(){const p=targetPoints[practicePosition%targetPoints.length],r=svg.getBoundingClientRect(),d=Math.hypot((gyroPoint.x-p.x)*r.width/view.w,(gyroPoint.y-p.y)*r.height/view.h);const feedback=$('target-feedback');feedback.classList.add('show');feedback.textContent=d<=17?w.practiceHit:d<=34?w.practiceClose:w.practiceMiss;feedback.dataset.result=d<=17?'hit':d<=34?'close':'miss';tell(feedback.textContent);return d}
function setPractice(on){practice=!!on;$('gyro-practice').setAttribute('aria-pressed',String(practice));$('gyro-practice').textContent=practice?w.practiceOff:w.practice;$('gyro-config').hidden=!practice;$('target-feedback').classList.remove('show');if(practice){practicePosition=0;resetZoom();renderPracticeTarget();gyroRecord=false;ongoing=null;readSensitivity();tell(w.practiceStart);const previous=gyroEventCount;setTimeout(()=>{if(practice&&mode==='gyro'&&gyroEventCount===previous){$('sensor-state').textContent=w.gyroNoEvents;tell(w.gyroNoEvents)}},2600)}else{renderPracticeTarget();tell(w.ready)}}

function normalizeAngle(n){while(n>180)n-=360;while(n<-180)n+=360;return n}
window.addEventListener('deviceorientation',e=>{
 if(!Number.isFinite(e.gamma)||!Number.isFinite(e.beta))return;
 sensorSample={gamma:e.gamma,beta:e.beta};lastSensorTime=Date.now();gyroEventCount++;
 if(mode!=='gyro')return;
 if(!baseline)baseline={...sensorSample};
 const r=orientationAxes(sensorSample);const dx=clamp(r.x*2.4*gyroSensitivityX,-225,225),dy=clamp(r.y*1.2*gyroSensitivityY,-95,95);
 const desired={x:clamp(240+dx,0,480),y:clamp(105+dy,0,210)};
 if(!smoothGyro)smoothGyro=desired;
 else smoothGyro={x:.62*smoothGyro.x+.38*desired.x,y:.62*smoothGyro.y+.38*desired.y};
 gyroPoint={...smoothGyro};showCursor(gyroPoint,true);
 $('sensor-state').textContent=w.gyroAngle+`: β ${e.beta.toFixed(1)}°, γ ${e.gamma.toFixed(1)}°`;
 if(gyroRecord&&!practice)appendPoint(gyroPoint,.5);
}, {passive:true});
function selectCrop(p){const r=frame.getBoundingClientRect(),point=toPixel(p);cropBox.style.left=point.x+'px';cropBox.style.top=point.y+'px';cropBox.style.width='0';cropBox.style.height='0';cropBox.style.display='block'}
function cropUpdate(a,b){const x=toPixel(a),y=toPixel(b);cropBox.style.left=Math.min(x.x,y.x)+'px';cropBox.style.top=Math.min(x.y,y.y)+'px';cropBox.style.width=Math.abs(y.x-x.x)+'px';cropBox.style.height=Math.abs(y.y-x.y)+'px'}
function finishCrop(a,b){cropBox.style.display='none';const left=Math.min(a.x,b.x),right=Math.max(a.x,b.x),top=Math.min(a.y,b.y),bottom=Math.max(a.y,b.y);const w1=right-left,h1=bottom-top;if(w1<5||h1<4){tell(w.cropShort);return}const factor=Math.min(6,480/w1,210/h1);view.w=480/factor;view.h=210/factor;view.x=(left+right-view.w)/2;view.y=(top+bottom-view.h)/2;setView();setMode(drawMode)}
function pinch(){const a=[...pointers.values()];if(a.length!==2)return;const d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),m={x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2};if(!gesture){gesture={d,m,view:{...view}};return}if(!gesture.d)return;const fac=d/gesture.d,rect=frame.getBoundingClientRect();const w0=gesture.view.w,h0=gesture.view.h;const newW=clamp(w0/fac,480/6,480),newH=h0*newW/w0;const px=clamp((gesture.m.x-rect.left)/rect.width,0,1),py=clamp((gesture.m.y-rect.top)/rect.height,0,1);view.w=newW;view.h=newH;view.x=gesture.view.x+px*w0-px*newW-(m.x-gesture.m.x)/rect.width*newW;view.y=gesture.view.y+py*h0-py*newH-(m.y-gesture.m.y)/rect.height*newH;setView()}

/* ASTRAL_B5_2D_ERASER_AND_UNDO: private strokes only, one undo per gesture. */
let b5Erase2D=false,b5EraseGesture=false;
const b5UndoHistory=[];
function b5UndoRemember(){
 const snap=JSON.stringify({segments:strokes,hidden:b4HidePublished,magnet2d:b9ExportGraph(),shapes2d:b12ExportShapes(),anchors2d:b12bExport(),xyz2d:b13c7Export(),xyzBridge2d:b13c8Packet});
 if(b5UndoHistory.at(-1)!==snap){b5UndoHistory.push(snap);if(b5UndoHistory.length>30)b5UndoHistory.shift();}
}
function b5Undo(){
 if(!b5UndoHistory.length){tell(language==='en'?'Nothing to undo':'Ei kumottavaa');return false;}
 const state=JSON.parse(b5UndoHistory.pop());
 window.AstralChalkboard02BO.restoreDraft(state.segments);
 b9RestoreGraph(state.magnet2d||null);b12RestoreShapes(state.shapes2d||null);b12bRestore(state.anchors2d||null);b13c7Rebuild(state.xyz2d?.objects||[]);b13c8RestoreBridge(state.xyzBridge2d||null);b10Cancel();
 b4SetPubHidden(!!state.hidden);
 tell(language==='en'?'Last change undone':'Edellinen muutos kumottu');
 return true;
}
function b5Distance(px,py,ax,ay,bx,by){
 const dx=bx-ax,dy=by-ay;
 const t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/Math.max(.0001,dx*dx+dy*dy)));
 return Math.hypot(px-ax-dx*t,py-ay-dy*t);
}

function b5Erase2DAt(q){
 if(!strokes.length)return false;
 const rect=svg.getBoundingClientRect();
 if(!(rect.width>0&&rect.height>0))return false;
 const qp=toPixel(q),radius=b8Diameter2/2;
 const remove=[];
 for(let i=0;i<strokes.length;i++){
  const s=strokes[i],a=toPixel({x:s[0],y:s[1]}),b=toPixel({x:s[2],y:s[3]});
  if(b5Distance(qp.x,qp.y,a.x,a.y,b.x,b.y)<=radius)remove.push(i);
 }
 if(!remove.length)return false;
 if(!b5EraseGesture){b5UndoRemember();b5EraseGesture=true;}
 const children=draft.children;
 if(children.length!==strokes.length){
  b9Erased(remove);for(let i=remove.length-1;i>=0;i--)strokes.splice(remove[i],1);
  draft.replaceChildren();
  for(const s of strokes){
   const [ax,ay,bx,by,width]=s;
   const path=Math.hypot(ax-bx,ay-by)<.1?'M'+ax+' '+ay+'l.15 .15':'M'+ax+' '+ay+'L'+bx+' '+by;
   addSvg('path',{d:path,stroke:'#ffe36a','stroke-width':width,'vector-effect':'non-scaling-stroke'},draft);
  }
 }else{
  b9Erased(remove);for(let i=remove.length-1;i>=0;i--){
   const index=remove[i];children[index]?.remove();strokes.splice(index,1);
  }
 }
 b9RebuildConnectivity();b12AfterErase(remove);b9SaveGraph();updatePublish();
 if(strokes.length===0)document.dispatchEvent(new CustomEvent('astral:b5-empty2d'));
 return true;
}

function b5SetEraser(enabled){
 b5Erase2D=!!enabled;b5EraseGesture=false;ongoing=null;activePointer=null;
 if(b5Erase2D){setMode('finger');b9CancelSelection();b10Cancel();}if(!b5Erase2D)window.AstralChalkboardB8?.hideCursor?.();
 tell(b5Erase2D?(language==='en'?'2D eraser enabled: touch a private line':'2D-pyyhekumi käytössä: kosketa omaa viivaa'):(language==='en'?'2D draw mode':'2D-piirtotila'));
 return b5Erase2D;
}
window.AstralChalkboardB5=Object.freeze({undo:b5Undo,setEraser:b5SetEraser,getEraser:()=>b5Erase2D,undoCount:()=>b5UndoHistory.length});


/* ASTRAL_B8_2D_ERASER_CURSOR: adjustable diameter in screen pixels, no public erasure. */
const b8SizeKey2='astral.liitutaulu.eraser2d.size.v1';
let b8Diameter2=36;
try{const stored=Number(localStorage.getItem(b8SizeKey2));if(Number.isFinite(stored)&&stored>=8&&stored<=100)b8Diameter2=stored;}catch(_){}
const b8CursorTwo=document.createElement('div');b8CursorTwo.id='b8-eraser-2d';b8CursorTwo.className='b8-eraser-circle';b8CursorTwo.setAttribute('aria-hidden','true');b8CursorTwo.hidden=true;
frame.append(b8CursorTwo);
function b8HideTwo(){b8CursorTwo.hidden=true;}
function b8CursorTwoMove(e){
 if(!b5Erase2D)return;
 const r=svg.getBoundingClientRect();
 if(!r.width||!r.height)return;
 b8CursorTwo.hidden=false;
 b8CursorTwo.style.left=(e.clientX-r.left)+'px';
 b8CursorTwo.style.top=(e.clientY-r.top)+'px';
 b8CursorTwo.style.width=b8Diameter2+'px';b8CursorTwo.style.height=b8Diameter2+'px';
}
function b8SetDiameterTwo(next){
 const n=Math.round(Number(next));
 if(!Number.isFinite(n))return b8Diameter2;
 b8Diameter2=Math.max(8,Math.min(100,n));
 b8CursorTwo.style.width=b8Diameter2+'px';b8CursorTwo.style.height=b8Diameter2+'px';
 try{localStorage.setItem(b8SizeKey2,String(b8Diameter2));}catch(_){}
 return b8Diameter2;
}
window.AstralChalkboardB8=Object.freeze({getDiameter:()=>b8Diameter2,setDiameter:b8SetDiameterTwo,hideCursor:b8HideTwo,isErasing:()=>b5Erase2D});
svg.addEventListener('pointerdown',b8CursorTwoMove,{passive:true});
svg.addEventListener('pointermove',b8CursorTwoMove,{passive:true});
svg.addEventListener('pointerup',b8HideTwo,{passive:true});
svg.addEventListener('pointercancel',b8HideTwo,{passive:true});
svg.addEventListener('pointerleave',b8HideTwo,{passive:true});


/* ASTRAL_B9_MAGNET_2D: endpoint/edge/intersection snap and persistent connected stroke graph. */
const B9_KEY='astral.liitutaulu.magnet2d.v1',B9_PREF='astral.liitutaulu.magnet2d.settings.v1';
let b9Enabled=true,b9Radius=16,b9Choose=false,b9Pending=null,b9ActiveGroup=0,b9NextGroup=1,b9Groups=[],b9Junctions=[],b9StrokeStart=0;
try{const settings=JSON.parse(localStorage.getItem(B9_PREF)||'null');if(settings){b9Enabled=settings.enabled!==false;const d=Number(settings.radius);if(Number.isFinite(d)&&d>=8&&d<=28)b9Radius=d;}}catch(_){}
let b9MarkerPoint=null;
const b9Indicator=document.createElement('div');b9Indicator.id='b9-magnet-marker';b9Indicator.hidden=true;
b9Indicator.setAttribute('aria-hidden','true');
b9Indicator.style.cssText='position:absolute;pointer-events:none;z-index:46;width:23px;height:23px;border-radius:50%;border:2px dashed #68eddb;background:#68eddb20;box-shadow:0 0 10px #68eddbb0;transform:translate(-50%,-50%)';
const b9Cross=document.createElement('div');b9Cross.style.cssText='position:absolute;inset:7px;border:2px solid #eafffb;border-radius:50%';b9Indicator.append(b9Cross);frame.append(b9Indicator);
function b9Notice(fi,english){tell(language==='en'?english:fi);}
function b9Point(x,y){return{x:+Math.max(0,Math.min(480,x)).toFixed(2),y:+Math.max(0,Math.min(210,y)).toFixed(2)};}
function b9Marker(q){
 b9MarkerPoint=q?{x:q.x,y:q.y}:null;
 if(!q){b9Indicator.hidden=true;return}
 const p=toPixel(q);b9Indicator.hidden=false;
 b9Indicator.style.left=p.x+'px';b9Indicator.style.top=p.y+'px';
}
function b9RefreshMarker(){if(b9MarkerPoint)b9Marker(b9MarkerPoint)}
function b9Hash(){
 let h=2166136261;
 for(const seg of strokes){for(const x of seg){
  const s=String(x)+';';
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}
 }}
 return (h>>>0).toString(16)+':'+strokes.length;
}
function b9ExportGraph(){b9Ensure();return{version:1,signature:b9Hash(),groups:b9Groups.slice(),junctions:b9Junctions.map(p=>[p[0],p[1]]),nextGroup:b9NextGroup};}
function b9SaveGraph(){
 try{localStorage.setItem(B9_KEY,JSON.stringify(b9ExportGraph()));b12SaveShapes();b13c7Rebuild();return true}catch(_){return false}
}
function b9Ensure(){
 if(b9Groups.length!==strokes.length){
  b9Groups=strokes.map((_,i)=>i+1);b9NextGroup=strokes.length+1;b9Junctions=[];
 }
}
function b9RestoreGraph(value){
 let data=value;
 if(!data){try{data=JSON.parse(localStorage.getItem(B9_KEY)||'null')}catch(_){data=null}}
 const valid=data?.version===1&&data.signature===b9Hash()&&Array.isArray(data.groups)&&data.groups.length===strokes.length&&
  data.groups.every(x=>Number.isSafeInteger(x)&&x>0&&x<10000000)&&Array.isArray(data.junctions)&&data.junctions.length<5000&&
  data.junctions.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite));
 if(valid){
  b9Groups=data.groups.slice();
  b9Junctions=data.junctions.map(p=>p.slice());
  b9NextGroup=Math.max(1,Math.max(0,...b9Groups)+1,Number.isSafeInteger(data.nextGroup)?data.nextGroup:1);
 }else{
  b9Groups=strokes.map((_,i)=>i+1);b9Junctions=[];b9NextGroup=strokes.length+1;
 }
 b9ActiveGroup=0;b9Pending=null;b9Choose=false;b9Marker(null);
 b9SaveGraph();
 return !!valid;
}
function b9OnRestoreDraft(){b9RestoreGraph(null);}
function b9ClearGraph(){
 b9Groups=[];b9Junctions=[];b9NextGroup=1;b9ActiveGroup=0;b9Pending=null;b9Choose=false;b9Marker(null);b9SaveGraph();
}
function b9OnSegmentAdded(){b9Ensure();b9Groups.push(b9ActiveGroup||(b9NextGroup++));}
function b9Erased(indices){
 b9Ensure();
 for(let i=indices.length-1;i>=0;i--)b9Groups.splice(indices[i],1);
 b9Pending=null;b9Marker(null);
}
function b9RebuildConnectivity(){
 const n=strokes.length;
 if(!n){b9Groups=[];b9Junctions=[];return}
 const parent=Array.from({length:n},(_,i)=>i);
 const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i};
 const union=(i,j)=>{const a=find(i),b=find(j);if(a!==b)parent[b]=a};
 const owners=new Map();
 const key=(x,y)=>Math.round(x*20)+':'+Math.round(y*20);
 for(let i=0;i<n;i++)for(const pos of [[strokes[i][0],strokes[i][1]],[strokes[i][2],strokes[i][3]]]){
  const k=key(pos[0],pos[1]);if(owners.has(k))union(i,owners.get(k));else owners.set(k,i);
 }
 const label=new Map();
 b9Groups=strokes.map((_,i)=>{
  const root=find(i);if(!label.has(root))label.set(root,b9NextGroup++);return label.get(root);
 });
 const counts=new Map();
 for(const seg of strokes)for(const k of [key(seg[0],seg[1]),key(seg[2],seg[3])])counts.set(k,(counts.get(k)||0)+1);
 b9Junctions=b9Junctions.filter(p=>(counts.get(key(p[0],p[1]))||0)>=2);
}
function b9MergeGroup(primary,other){
 if(!primary||!other||primary===other)return;
 for(let i=0;i<b9Groups.length;i++)if(b9Groups[i]===other)b9Groups[i]=primary;
}
function b9Junction(point){
 const p=b9Point(point.x,point.y);
 if(!b9Junctions.some(a=>Math.hypot(a[0]-p.x,a[1]-p.y)<.2))b9Junctions.push([p.x,p.y]);
 if(b9Junctions.length>2000)b9Junctions.shift();
}
function b9Redraw(){
 draft.replaceChildren();
 for(const seg of strokes){
  const [ax,ay,bx,by,width]=seg;
  const d=Math.hypot(ax-bx,ay-by)<.1?'M'+ax+' '+ay+'l.15 .15':'M'+ax+' '+ay+'L'+bx+' '+by;
  addSvg('path',{d,stroke:'#ffe36a','stroke-width':width,'vector-effect':'non-scaling-stroke'},draft);
 }
 updatePublish();
}
function b9Split(index,p){
 if(index<0||index>=strokes.length||strokes.length>=4000)return false;
 const s=strokes[index],x=p.x,y=p.y;
 const dx=s[2]-s[0],dy=s[3]-s[1],len2=dx*dx+dy*dy;
 if(len2<.0001)return false;
 const t=((x-s[0])*dx+(y-s[1])*dy)/len2;
 if(t<=.025||t>=.975)return false;
 const a=[s[0],s[1],x,y,s[4]],b=[x,y,s[2],s[3],s[4]],group=b9Groups[index];
 strokes.splice(index,1,a,b);b9Groups.splice(index,1,group,group);b12OnSplit(index);
 if(index<b9StrokeStart)b9StrokeStart++;
 return true;
}
function b9Projection(point,seg,sx,sy){
 const ax=seg[0]*sx,ay=seg[1]*sy,bx=seg[2]*sx,by=seg[3]*sy;
 const qx=point.x*sx,qy=point.y*sy,dx=bx-ax,dy=by-ay;
 const t=Math.max(0,Math.min(1,((qx-ax)*dx+(qy-ay)*dy)/Math.max(.0001,dx*dx+dy*dy)));
 const x=seg[0]+(seg[2]-seg[0])*t,y=seg[1]+(seg[3]-seg[1])*t;
 return{t,point:b9Point(x,y),distance:Math.hypot(qx-(ax+t*dx),qy-(ay+t*dy))};
}
function b9Intersection(a,b){
 const rx=a[2]-a[0],ry=a[3]-a[1],sx=b[2]-b[0],sy=b[3]-b[1],cross=rx*sy-ry*sx;
 if(Math.abs(cross)<.00001)return null;
 const dx=b[0]-a[0],dy=b[1]-a[1],t=(dx*sy-dy*sx)/cross,u=(dx*ry-dy*rx)/cross;
 if(t<.02||t>.98||u<.02||u>.98)return null;
 return b9Point(a[0]+t*rx,a[1]+t*ry);
}
/* ASTRAL_B13C7_2D_SHARED_XYZ_MAGNETS: whole strokes and shapes, not microsegments.
   XYZ depth is stored even when 2D draws only x/y. */
const b13c7XYZ=window.AstralMagnetXYZB13C7;
const B13C7_KEY='astral.liitutaulu.xyz-objects.v1';
let b13c7Objects=[],b13c7Restored=null;
try{const data=JSON.parse(localStorage.getItem(B13C7_KEY)||'null');if(data?.version===1&&Array.isArray(data.objects)&&data.objects.length<=5000)b13c7Restored=data.objects}catch(_){}
function b13c7Rebuild(useObjects=null){
 b9Ensure();
 const old=Array.isArray(useObjects)?useObjects:(b13c7Objects.length?b13c7Objects:b13c7Restored||[]);
 const prior=new Map(old.filter(x=>x&&typeof x.id==='string').map(x=>[x.id,x]));
 const covered=new Set(),records=[];
 if(typeof b12Shapes!=='undefined')for(const sh of b12Shapes){
  if(!sh||!Number.isInteger(sh.start)||!Number.isInteger(sh.count)||sh.count<1||
    sh.start<0||sh.start+sh.count>strokes.length)continue;
  for(let i=sh.start;i<sh.start+sh.count;i++)covered.add(i);
  const id='2d:shape:'+sh.id,previous=prior.get(id);
  const A=[sh.A?.[0],sh.A?.[1],0],B=[sh.B?.[0],sh.B?.[1],0];
  const anchors=b13c7XYZ.pair(A,B);
  if(!anchors.length)continue;
  records.push({id,kind:sh.kind,group:b9Groups[sh.start]||0,index:sh.start,
   start:sh.start,count:sh.count,anchors:b13c7XYZ.update2D(previous?.anchors,anchors)});
 }
 const groups=new Map();
 for(let i=0;i<strokes.length;i++){
  if(covered.has(i))continue;
  const seg=strokes[i],g=b9Groups[i]||i+1;
  if(!Array.isArray(seg)||seg.length<4)continue;
  if(!groups.has(g))groups.set(g,[]);
  groups.get(g).push({seg,index:i});
 }
 for(const [g,items] of groups){
  const id='2d:stroke:'+g,previous=prior.get(id);
  const anchors=b13c7XYZ.segments(items.map(item=>item.seg));
  if(!anchors.length)continue;
  records.push({id,kind:anchors.length===1?'point':'stroke',group:g,index:items[0].index,
   start:items[0].index,count:items.length,anchors:b13c7XYZ.update2D(previous?.anchors,anchors)});
 }
 b13c7Objects=records.sort((a,b)=>a.index-b.index||a.id.localeCompare(b.id));
 if(window.AstralRecentFive2DB13C9?.redraw)window.AstralRecentFive2DB13C9.redraw();
 b13c7Restored=null;
 try{localStorage.setItem(B13C7_KEY,JSON.stringify({version:1,signature:b9Hash(),objects:b13c7Objects}))}catch(_){}
 return b13c7Objects;
}
function b13c7Candidates(q,limit,select,sx,sy){
 const target=b9Radius;
 for(const obj of b13c7Objects){
  if(!Number.isInteger(obj.index)||obj.index>=limit)continue;
  for(const a of obj.anchors){
   const p={x:a.point[0],y:a.point[1]};
   const d=Math.hypot((q.x-p.x)*sx,(q.y-p.y)*sy);
   if(d<=target)select(a.role==='middle'?'middle':'end',obj.index,p,d);
  }
 }
}
function b13c7SetZ(objectId,role,z){
 if(typeof objectId!=='string'||!['start','middle','end'].includes(role)||!Number.isFinite(z))return false;
 const obj=b13c7Objects.find(x=>x.id===objectId),anchor=obj?.anchors.find(x=>x.role===role);
 if(!anchor)return false;
 anchor.point[2]=z;
 try{localStorage.setItem(B13C7_KEY,JSON.stringify({version:1,signature:b9Hash(),objects:b13c7Objects}))}catch(_){}
 return true;
}
function b13c7Export(){return JSON.parse(JSON.stringify({version:1,signature:b9Hash(),objects:b13c7Objects}));}
window.AstralChalkboardXYZ2D=Object.freeze({
 version:1,objects:()=>b13c7Export().objects,rebuild:b13c7Rebuild,
 anchors:(id)=>b13c7Export().objects.find(x=>x.id===id)?.anchors||[],
 preserveDepth:b13c7SetZ,project:a=>b13c7XYZ.to2D(a),shared:()=>b13c7XYZ
});

/* ASTRAL_B13C8_2D_LINKED_XYZ_SIDE_CAR: editable 2D projection retains
   original 3D vertices, source UID, Jacobian, and per-role lock state. */
const B13C8_BRIDGE_KEY='astral.liitutaulu.xyz-bridge.v1';
let b13c8Packet=null;
try{
 const v=JSON.parse(localStorage.getItem(B13C8_BRIDGE_KEY)||'null');
 if(window.AstralXYZBridgeB13C8?.validate(v))b13c8Packet=v;
}catch(_){}
function b13c8SaveBridge(){
 try{
  if(b13c8Packet)localStorage.setItem(B13C8_BRIDGE_KEY,JSON.stringify(b13c8Packet));
  else localStorage.removeItem(B13C8_BRIDGE_KEY);
  return true;
 }catch(_){return false}
}
function b13c8BindBridge(packet){
 const api=window.AstralXYZBridgeB13C8;
 if(!api?.validate(packet)||strokes.length!==packet.segments.length||!strokes.every((s,i)=>
  JSON.stringify(s)===JSON.stringify(packet.segments[i])))return false;
 const before=b13c8Packet;
 const group=Math.max(1,b9NextGroup);
 const linked=JSON.parse(JSON.stringify(packet));linked.local2DGroupId=group;
 b13c8Packet=linked;
 if(!b13c8SaveBridge()){b13c8Packet=before;return false}
 // Imported projected edges form one semantic object, retaining 3D identity.
 b9NextGroup=group+1;
 b9Groups=strokes.map(()=>group);
 b9Junctions=[];b9SaveGraph();
 b13c7Rebuild();
 const record=b13c7Objects.find(o=>o.group===group);
 if(record){
  for(const a of record.anchors){
   const orig=b13c8Packet.anchors?.find(v=>v.role===a.role);
   if(orig?.point?.length===3&&orig.point.every(Number.isFinite)){
    a.point[2]=orig.point[2];a.locked=orig.locked!==false;
   }
  }
  try{localStorage.setItem(B13C7_KEY,JSON.stringify({version:1,signature:b9Hash(),objects:b13c7Objects}))}catch(_){}
 }
 return true;
}
function b13c8GetBridge(){
 if(!b13c8Packet)return null;
 return{packet:JSON.parse(JSON.stringify(b13c8Packet)),segments:strokes.map(s=>s.slice()),
  compatible:strokes.length===b13c8Packet.segments.length&&
   Number.isInteger(b13c8Packet.local2DGroupId)&&
   b9Groups.length===strokes.length&&b9Groups.every(g=>g===b13c8Packet.local2DGroupId)};
}
function b13c8RestoreBridge(packet){
 b13c8Packet=window.AstralXYZBridgeB13C8?.validate(packet)?JSON.parse(JSON.stringify(packet)):null;
 return b13c8SaveBridge();
}
window.AstralChalkboardXYZBridge2D=Object.freeze({
 bind:b13c8BindBridge,snapshot:b13c8GetBridge,restore:b13c8RestoreBridge
});

function b9Find(point,limit=strokes.length,endpointsOnly=false){
 if(!b9Enabled)return null;
 const r=svg.getBoundingClientRect();
 if(!(r.width>0&&r.height>0))return null;
 const sx=r.width/view.w,sy=r.height/view.h;
 const q=b9Point(point.x,point.y),target=b9Radius,near=[],cap=Math.min(limit,strokes.length);
 let best=null;
 const select=(type,i,p,d,other=null)=>{
  if(d>target)return;
  const priority=type==='end'?0:type==='middle'?1:type==='cross'?2:3;
  if(type==='middle'&&d<=Math.min(3,target*.5)&&(!best||d<=best.distance+.15))best={type,index:i,other,point:p,distance:d,priority,group:b9Groups[i]};
  else if(!best||priority<best.priority||(priority===best.priority&&d<best.distance))best={type,index:i,other,point:p,distance:d,priority,group:b9Groups[i]};
 };
 for(let i=0;i<cap;i++){
  const seg=strokes[i];if(!Array.isArray(seg)||seg.length!==5)continue;
  const projected=b9Projection(q,seg,sx,sy);
  if(projected.distance>target)continue;
  const first={x:seg[0],y:seg[1]},last={x:seg[2],y:seg[3]};
  const dA=Math.hypot((q.x-first.x)*sx,(q.y-first.y)*sy);
  const dB=Math.hypot((q.x-last.x)*sx,(q.y-last.y)*sy);
  if(dA<=target)select('end',i,first,dA);
  if(dB<=target)select('end',i,last,dB);
  if(!endpointsOnly){
   if(projected.t>.025&&projected.t<.975)select('edge',i,projected.point,projected.distance);
   if(near.length<28)near.push({index:i});
  }
 }
 b13c7Candidates(q,cap,select,sx,sy);
 if(!endpointsOnly&&(!best||best.priority>0)){
  for(let a=0;a<near.length;a++)for(let z=a+1;z<near.length;z++){
   const i=near[a].index,j=near[z].index,pointX=b9Intersection(strokes[i],strokes[j]);
   if(!pointX)continue;
   const distance=Math.hypot((pointX.x-q.x)*sx,(pointX.y-q.y)*sy);
   select('cross',i,pointX,distance,j);
  }
 }
 return best;
}
function b9Snap(hit){
 if(!hit)return null;
 const p=hit.point,base=b9Groups[hit.index];
 if(hit.type==='edge'){
  if(b9Split(hit.index,p))b9Redraw();
 }else if(hit.type==='cross'&&hit.other!==null){
  const other=b9Groups[hit.other];
  const list=[hit.index,hit.other].sort((a,b)=>b-a);
  let modified=false;
  for(const index of list)modified=b9Split(index,p)||modified;
  b9MergeGroup(base,other);if(modified)b9Redraw();
 }
 b9Junction(p);
 return {point:b9Point(p.x,p.y),group:base};
}
function b9Start(point){
 b9Ensure();
 if(!b9Enabled){b9ActiveGroup=b9NextGroup++;b9StrokeStart=strokes.length;return{point};}
 if(b9Choose){
  const chosen=b9Find(point,strokes.length,true);
  if(chosen){
   b9Pending={point:b9Point(chosen.point.x,chosen.point.y),group:chosen.group};
   b9Choose=false;b9Marker(b9Pending.point);
   b9Notice('Jatkopiste valittu. Kosketa samaa pistettä uudelleen ja piirrä.','Continuation point selected. Touch it again and draw.');
  }else b9Notice('Kosketa ensin olemassa olevan viivan päätepistettä.','Touch the endpoint of an existing line first.');
  return{selectOnly:true};
 }
 if(b9Pending){
  const p=toPixel(point),t=toPixel(b9Pending.point);
  if(Math.hypot(p.x-t.x,p.y-t.y)>b9Radius*1.5){
   b9Marker(b9Pending.point);
   b9Notice('Jatka valitun pisteen läheltä tai poista Jatka viivaa -valinta.','Draw near the selected point, or cancel Continue line.');
   return{selectOnly:true};
  }
  b9ActiveGroup=b9Pending.group;b9StrokeStart=strokes.length;
  const start=b9Pending.point;b9Pending=null;b9Marker(start);
  return{point:start};
 }
 const hit=b9Find(point),snap=hit?b9Snap(hit):null;
 b9ActiveGroup=snap?.group||(b9NextGroup++);
 b9StrokeStart=strokes.length;
 b9Marker(snap?.point||null);
 if(snap)b9Notice('Magneettiliitos lukittu. Piirrä jatko.','Magnetic junction locked. Continue drawing.');
 return{point:snap?.point||point};
}
function b9End(point,cancelled=false){
 if(!b9ActiveGroup)return;
 if(!cancelled&&mode==='finger'&&ongoing){
  // Finish on the actual finger-lift location; snap its endpoint to existing geometry only.
  let hit=b9Enabled?b9Find(point,b9StrokeStart):null;
  if(hit&&b11GestureAnchor){
   const t=toPixel(hit.point),a=toPixel(b11GestureAnchor);
   if(Math.hypot(t.x-a.x,t.y-a.y)<=2){
    let distance=0;
    for(let j=b9StrokeStart;j<strokes.length;j++){
     const s=strokes[j],start=toPixel({x:s[0],y:s[1]}),end=toPixel({x:s[2],y:s[3]});
     distance+=Math.hypot(end.x-start.x,end.y-start.y);
    }
    if(distance<Math.max(28,b9Radius*2))hit=null;
   }
  }
  let end=point;
  if(hit){
   const snap=b9Snap(hit);
   if(snap){end=snap.point;b9MergeGroup(b9ActiveGroup,snap.group);b9Marker(end);}
  }
  const gap=Math.hypot(end.x-ongoing.x,end.y-ongoing.y);
  if(gap>.75)appendPoint(end,.5);
  if(hit&&b9ActiveGroup)b9Junction(end);
  if(!hit&&strokes.length>b9StrokeStart)b9Marker(end);
 }
 b9ActiveGroup=0;b9SaveGraph();
}
function b9SetEnabled(on){
 b9Enabled=!!on;b9Pending=null;b9Choose=false;b9Marker(null);
 try{localStorage.setItem(B9_PREF,JSON.stringify({enabled:b9Enabled,radius:b9Radius}));}catch(_){}
 return b9Enabled;
}
function b9SetRadius(value){
 const v=Math.round(Number(value));if(Number.isFinite(v))b9Radius=Math.max(8,Math.min(28,v));
 try{localStorage.setItem(B9_PREF,JSON.stringify({enabled:b9Enabled,radius:b9Radius}));}catch(_){}
 return b9Radius;
}
function b9ChooseEndpoint(){
 if(!b9Enabled)b9SetEnabled(true);
 b9Choose=!b9Choose;b9Pending=null;b9Marker(null);
 if(b9Choose)b9Notice('Valitse viivan päätepiste koskettamalla sitä.','Tap an existing line endpoint to select it.');
 return b9Choose;
}
function b9CancelSelection(){b9Pending=null;b9Choose=false;b9Marker(null);}
window.AstralChalkboardB9=Object.freeze({
 enabled:()=>b9Enabled,toggle:()=>b9SetEnabled(!b9Enabled),
 radius:()=>b9Radius,setRadius:b9SetRadius,
 choose:b9ChooseEndpoint,choosing:()=>b9Choose,pending:()=>!!b9Pending,
 cancel:b9CancelSelection,refreshMarker:b9RefreshMarker,
 exportGraph:b9ExportGraph,restoreGraph:b9RestoreGraph,
 state:()=>({groups:b9Groups.length,junctions:b9Junctions.length,segments:strokes.length}),
});
/* Archived graph remains untouched until a matching private draft is restored. */


/* ASTRAL_B10_MAGNET_STATE_MACHINE: choose A without drawing, then continue in either mode. */
const B10_PREF='astral.liitutaulu.magnet2d.continuation.v1';
/* ASTRAL_B12C_EXPLICIT_CONTINUATION_SWITCH: continuation requires a selected active button, not just auto preference. */
let b10Automatic=true,b10Selecting=false,b10Armed=false,b10Moved=false,b10Touch=null,b10UsedLock=false,b10PaintStart=0;
let b12cContinuation=false;
try{const saved=JSON.parse(localStorage.getItem(B10_PREF)||'null');if(saved&&typeof saved.automatic==='boolean')b10Automatic=saved.automatic;}catch(_){}
function b10Notify(){try{document.dispatchEvent(new CustomEvent('astral:b10-change'));}catch(_){}}
function b10Visual(state){
 const c=state==='locked'?'#4ce0ab':state==='drawing'?'#87c5ff':'#f6d46e';
 b9Indicator.style.borderColor=c;b9Indicator.style.boxShadow='0 0 12px '+c+'a0';b9Indicator.style.backgroundColor=c+'26';
}
function b10Mode(automatic){
 b10Automatic=!!automatic;
 try{localStorage.setItem(B10_PREF,JSON.stringify({automatic:b10Automatic}));}catch(_){}
 if(!b10Automatic){b10Armed=false;b12cContinuation=false;}
 else if(b12cContinuation&&b9Pending&&!b10Selecting)b10Armed=true;
 b10Notify();return b10Automatic;
}
function b10Lock(point,group){
 if(!point||!group)return false;
 b9Pending={point:b9Point(point.x,point.y),group};
 b9Marker(b9Pending.point);b10Visual('locked');b10Notify();return true;
}
function b10ToggleSelect(){
 b10Selecting=!b10Selecting;b10Armed=false;b12cContinuation=false;b10Touch=null;b10Moved=false;
 if(b10Selecting){
  setMode('finger');if(!b9Enabled)b9SetEnabled(true);
  b9Notice('Magneetti valitsee vain pisteen. Kosketa viivaa ja nosta sormi.','Magnet only selects a point. Touch a line and lift.');
 }else if(b9Pending){b9Marker(b9Pending.point);b10Visual('locked');}
 else b9Marker(null);
 b10Notify();return b10Selecting;
}
function b10Candidate(p){
 const hit=b9Find(p,strokes.length,false);
 if(hit){b9Marker(hit.point);b10Visual('candidate');}
 else if(b9Pending){b9Marker(b9Pending.point);b10Visual('locked');}
 else b9Marker(null);
 return hit;
}
function b10Select(p){
 if(!b10Selecting)return false;
 b9Ensure();const hit=b9Find(p,strokes.length,false);
 if(!hit){
  b9Notice('Valitse liitoskohta olemassa olevalta viivalta.','Select a point on an existing line.');
  if(b9Pending){b9Marker(b9Pending.point);b10Visual('locked');}else b9Marker(null);
  return false;
 }
 b5UndoRemember();
 const snap=b9Snap(hit);if(!snap)return false;
 b9SaveGraph();b10Lock(snap.point,snap.group);b10Armed=false;
 b9Notice('Piste A lukittu. Paina Jatka viivaa.','Point A locked. Tap Continue line.');
 return true;
}
function b12cStop(){
 b12cContinuation=false;b10Armed=false;b10UsedLock=false;b11GestureAnchor=null;
 if(b9Pending){b9Marker(b9Pending.point);b10Visual('locked');}else b9Marker(null);
 b10Notify();return true;
}
function b10Arm(){
 if(b12cContinuation)return b12cStop();
 if(!b9Pending){
  b10Selecting=true;b10Armed=false;setMode('finger');
  b9Notice('Valitse ensin magneetilla piste A.','Select point A with Magnet first.');
  b10Notify();return false;
 }
 b12cContinuation=true;b10Armed=true;b10Selecting=false;setMode('finger');
 b9Marker(b9Pending.point);b10Visual('locked');
 b9Notice('Jatka mistä tahansa sormivedosta: viiva alkaa lukitusta pisteestä A.','Draw anywhere: the stroke begins at locked point A.');
 b10Notify();return true;
}
/* ASTRAL_B11_RELATIVE_STROKE: finger is only a motion controller, not the stroke origin. */
let b11GestureAnchor=null;
function b11CanvasPoint(p){
 if(!b11GestureAnchor||!b10Touch)return p;
 return b9Point(b11GestureAnchor.x+(p.x-b10Touch.x),b11GestureAnchor.y+(p.y-b10Touch.y));
}
function b11Follow(p){
 if(!b11GestureAnchor)return;
 b9Marker(p);b10Visual("drawing");
}
function b10Begin(p){
 b9Ensure();b10Moved=false;b10Touch={x:p.x,y:p.y};b10PaintStart=strokes.length;b10UsedLock=false;b11GestureAnchor=null;
 if(b10Selecting)return{selectOnly:true};
 if(b12cContinuation&&b10Armed&&b9Pending){
  const lock=b9Pending;
  if(b9Groups.includes(lock.group)){
   b10UsedLock=true;b11GestureAnchor={x:lock.point.x,y:lock.point.y};b9ActiveGroup=lock.group;b9StrokeStart=strokes.length;
   b9Marker(lock.point);b10Visual('drawing');return{point:b9Point(lock.point.x,lock.point.y)};
  }
  b9Pending=null;b10Armed=false;b9Marker(null);b10Notify();
 }
 b9ActiveGroup=b9NextGroup++;b9StrokeStart=strokes.length;return{point:p};
}
function b10Movement(p){
 if(b10Selecting)return false;
 if(!b10Touch)return true;
 const a=toPixel(b10Touch),b=toPixel(p);
 if(Math.hypot(a.x-b.x,a.y-b.y)>=2)b10Moved=true;
 return b10Moved;
}

/* ASTRAL_B12D_SMART_FREE_ENDPOINT: optional release-only snap, never attached start. */
const B12D_PREF='astral.liitutaulu.smart-free-endpoint.v1';
let b12dEnabled=true;
try{const x=JSON.parse(localStorage.getItem(B12D_PREF)||'null');if(x&&typeof x.enabled==='boolean')b12dEnabled=x.enabled;}catch(_){}
const b12dHalo=document.createElement('div');
b12dHalo.id='b12d-endpoint-preview';
b12dHalo.style.cssText='position:absolute;pointer-events:none;z-index:48;width:20px;height:20px;border:2px dashed #55e4bc;border-radius:50%;background:#55e4bc18;box-shadow:0 0 10px #55e4bc;transform:translate(-50%,-50%);display:none';
frame.append(b12dHalo);
function b12dHide(){b12dHalo.style.display='none'}
function b12dFind(p){
 if(!b12dEnabled||!b9Enabled||mode!=='finger'||b10Selecting||b12cContinuation||b12aDrag||b12Target)return null;
 return b9Find(p,b9StrokeStart,false);
}
function b12dPreview(p){
 const hit=b12dFind(p);
 if(!hit){b12dHide();return null}
 const screen=toPixel(hit.point);
 b12dHalo.style.left=screen.x+'px';b12dHalo.style.top=screen.y+'px';b12dHalo.style.display='block';
 return hit;
}
function b12dCommit(p){
 const startGroup=b9ActiveGroup,hit=b12dFind(p);
 const snap=hit?b9Snap(hit):null;
 const target=snap?snap.point:p;
 const distance=ongoing?Math.hypot(target.x-ongoing.x,target.y-ongoing.y):0;
 if(ongoing&&distance>.75)appendPoint(target,.5);
 else if(snap&&strokes.length>b9StrokeStart){
  const last=strokes.at(-1);
  last[2]=target.x;last[3]=target.y;ongoing=target;b9Redraw();
 }
 if(snap&&startGroup){
  b9MergeGroup(snap.group,startGroup);
  b9Junction(target);
 }
 b9ActiveGroup=0;b9SaveGraph();b12dHide();
 return !!snap;
}
function b12dToggle(){
 b12dEnabled=!b12dEnabled;
 try{localStorage.setItem(B12D_PREF,JSON.stringify({enabled:b12dEnabled}))}catch(_){}
 if(!b12dEnabled)b12dHide();
 try{document.dispatchEvent(new CustomEvent('astral:b12d-change'))}catch(_){}
 return b12dEnabled;
}
window.AstralChalkboardB12D=Object.freeze({enabled:()=>b12dEnabled,toggle:b12dToggle,radius:()=>b9Radius,preview:b12dPreview});

function b10End(p,cancelled){
 if(b10Selecting){b10Moved=false;b10Touch=null;return;}
 if(cancelled||!b10Moved){
  b12dHide();
  if(cancelled){b12cContinuation=false;b10Armed=false;}
  // Tapping or lifting at the same position must not draw a phantom line.
  if(!cancelled&&!b10UsedLock&&strokes.length===0&&ongoing){
   const pt=ongoing;addSegment(pt,{x:clamp(pt.x+.4,0,480),y:pt.y},.5);
  }
  b9ActiveGroup=0;b10Touch=null;b10Moved=false;b11GestureAnchor=null;
  if(b9Pending){b9Marker(b9Pending.point);b10Visual('locked');}
  b10Notify();return;
 }
 const from=b9StrokeStart;
 if(b12cContinuation&&b10UsedLock){
  b12dHide();b9End(p,false);
 }else{
  // Free strokes remain independent at the start; their end may attach on lift.
  b12dCommit(p);
 }
 const last=strokes.at(-1);
 if(last&&strokes.length>from){
  if(b12cContinuation&&b10UsedLock){
   b10Lock({x:last[2],y:last[3]},b9Groups.at(-1));
   b10Armed=b10Automatic;
   if(!b10Automatic)b12cContinuation=false;
   b9Notice(
    b10Automatic?'Uusi päätepiste lukittu. Jatka seuraavalla vedolla.':'Uusi päätepiste lukittu. Paina Jatka viivaa.',
    b10Automatic?'New endpoint locked. Draw again to continue.':'New endpoint locked. Tap Continue line.'
   );
  }else{
   // Ordinary finger drawing must never auto-link or enable continuation.
   b10Armed=false;b12cContinuation=false;
   if(!b9Pending)b9Marker(null);
  }
  b9SaveGraph();
 }else{
  b10Armed=b12cContinuation&&b10Automatic&&!!b9Pending;
  if(!b10UsedLock)b12cContinuation=false;
 }
 b10UsedLock=false;b10Moved=false;b10Touch=null;b11GestureAnchor=null;b10Notify();
}
function b10Cancel(){
 b10Selecting=false;b10Armed=false;b12cContinuation=false;b10UsedLock=false;b10Moved=false;b10Touch=null;b11GestureAnchor=null;
 b9Pending=null;b9Marker(null);b10Notify();
}
window.AstralChalkboardB10=Object.freeze({
 automatic:()=>b10Automatic,setAutomatic:b10Mode,
 selecting:()=>b10Selecting,toggleSelect:b10ToggleSelect,
 armed:()=>b10Armed,continuing:()=>b12cContinuation,arm:b10Arm,stop:b12cStop,hasLock:()=>!!b9Pending,
 lockPoint:()=>b9Pending?{...b9Pending.point}:null,cancel:b10Cancel
});


/* ASTRAL_B12_2D_AB_GEOMETRY: private parametric shape authoring on the existing canvas. */
const B12_KEY='astral.liitutaulu.shapes2d.v1';
let b12A=null,b12B=null,b12Target=null,b12Kind='line',b12Curve=75,b12Sides=6,b12Shapes=[],b12NextId=1;
const b12Overlay=document.createElementNS(NS,'svg');
b12Overlay.id='b12-geometry-preview';
b12Overlay.setAttribute('viewBox','0 0 480 210');
b12Overlay.setAttribute('preserveAspectRatio','none');
b12Overlay.setAttribute('aria-hidden','true');
b12Overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:8;pointer-events:none;overflow:hidden';
frame.append(b12Overlay);
/* ASTRAL_B13C9_LAST_FIVE_VISIBLE_2D_MAGNETS:
   5 newest logical strokes/shapes, max 3 canonical anchors each.
   View-only: pointer events pass to the original magnetic snapping system. */
const b13c9Recent2D=window.AstralRecentFiveB13C9;
const b13c9Overlay=document.createElementNS(NS,'svg');
b13c9Overlay.id='b13c9-recent-five-2d';
b13c9Overlay.setAttribute('viewBox','0 0 480 210');
b13c9Overlay.setAttribute('preserveAspectRatio','none');
b13c9Overlay.setAttribute('aria-hidden','true');
b13c9Overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:7;pointer-events:none;overflow:hidden';
frame.append(b13c9Overlay);
const b13c9LastColors=['#62e7c3','#89c9f5','#c0d98f','#e9c987','#e1ae98'];
function b13c9Render2D(){
 b13c9Overlay.setAttribute('viewBox',view.x+' '+view.y+' '+view.w+' '+view.h);
 b13c9Overlay.replaceChildren();
 if(!b13c9Recent2D?.enabled())return [];
 const items=b13c9Recent2D.recent(b13c7Objects);
 const unit=Math.max(.6,view.w/480),screen=svg.getBoundingClientRect();
 const rx=9.5*view.w/Math.max(1,screen.width),ry=9.5*view.h/Math.max(1,screen.height);
 const textSize=11*view.h/Math.max(1,screen.height),labelScale=(screen.height/view.h)/(screen.width/view.w);
 for(const item of items){
  const x=item.point[0],y=item.point[1];
  if(x<view.x-15*unit||x>view.x+view.w+15*unit||y<view.y-15*unit||y>view.y+view.h+15*unit)continue;
  const color=b13c9LastColors[item.rank-1],opacity=Math.max(.61,1-(item.rank-1)*.095);
  const g=document.createElementNS(NS,'g');
  g.setAttribute('opacity',String(opacity));
  g.setAttribute('data-object-rank',String(item.rank));
  g.setAttribute('data-magnet-role',item.role);
  const circle=document.createElementNS(NS,'ellipse');
  for(const [k,v]of Object.entries({cx:x,cy:y,rx,ry,fill:'#102d3c',stroke:color,
   'stroke-width':1.7,'vector-effect':'non-scaling-stroke','fill-opacity':'.9'}))circle.setAttribute(k,String(v));
  const label=document.createElementNS(NS,'text');
  for(const [k,v]of Object.entries({x,y:y+3.4*view.h/Math.max(1,screen.height),fill:color,'font-size':textSize,transform:'translate('+x+' 0) scale('+labelScale+' 1) translate('+-x+' 0)',
   'font-family':'system-ui,sans-serif','font-weight':'700','text-anchor':'middle'}))label.setAttribute(k,String(v));
  label.textContent=item.label;
  const title=document.createElementNS(NS,'title');
  title.textContent=(language==='en'?'Recent object ':'Viimeisin objekti ')+item.rank+
    ' · '+(item.role==='start'?(language==='en'?'Start':'Alku'):item.role==='middle'?(language==='en'?'Middle':'Keski'):(language==='en'?'End':'Pääty'));
  g.append(circle,label,title);b13c9Overlay.append(g);
 }
 return items;
}
document.addEventListener('astral:recent-five-magnets',()=>b13c9Render2D());
window.AstralRecentFive2DB13C9=Object.freeze({
 visible:()=>!!b13c9Recent2D?.enabled(),objects:()=>b13c9Recent2D?.recent(b13c7Objects)||[],
 redraw:()=>b13c9Render2D()
});

/* ASTRAL_B13C10_2D_DRAG_UNLOCKED_MAGNET: isolated touch editing, no accidental new strokes. */
const b13c10Math2D=window.AstralAnchorDragB13C10;
let b13c10Editing2D=false,b13c10Selected2D=null,b13c10Drag2D=null;
function b13c10Say2D(fi,en){
 try{tell(language==='en'?en:fi)}catch(_){}
}
function b13c10Pick2D(e){
 if(!window.AstralRecentFiveB13C9?.enabled())return null;
 const anchors=window.AstralRecentFiveB13C9.recent(b13c7Objects);
 let closest=null,dist=26;
 for(const p of anchors){
  const pos=toPixel({x:p.point[0],y:p.point[1]});
  const r=svg.getBoundingClientRect(),d=Math.hypot(e.clientX-r.left-pos.x,e.clientY-r.top-pos.y);
  if(d<dist){closest=p;dist=d}
 }
 return closest;
}
function b13c10Lock2D(locked){
 if(!b13c10Selected2D)return false;
 const obj=b13c7Objects.find(o=>o.id===b13c10Selected2D.id);
 const anchor=obj?.anchors?.find(a=>a.role===b13c10Selected2D.role);
 if(!anchor)return false;
 if(anchor.locked===locked)return true;
 b5UndoRemember();anchor.locked=locked;
 try{localStorage.setItem(B13C7_KEY,JSON.stringify({version:1,signature:b9Hash(),objects:b13c7Objects}))}catch(_){}
 b13c9Render2D();b13c10Say2D(locked?'Magneettipiste lukittu':'Magneettipiste vapautettu',locked?'Magnet locked':'Magnet released');
 return true;
}
function b13c10Toggle2D(){
 b13c10Editing2D=!b13c10Editing2D;
 if(!b13c10Editing2D)b13c10Drag2D=null;
 if(b13c10Editing2D)window.AstralRecentFiveB13C9?.setEnabled(true);
 b13c10Say2D(b13c10Editing2D?'Valitse A, K tai B. Vapauta piste, sitten vedä.':'Pistemuokkaus pois päältä',
 b13c10Editing2D?'Select A, K or B. Release it, then drag.':'Point editing off');
 return b13c10Editing2D;
}
function b13c10RedrawDraft2D(){
 draft.replaceChildren();
 for(const seg of strokes){
  const [x1,y1,x2,y2,w]=seg;
  const tiny=Math.hypot(x1-x2,y1-y2)<.1;
  const d=tiny?('M'+x1+' '+y1+'l.15 .15'):('M'+x1+' '+y1+'L'+x2+' '+y2);
  addSvg('path',{d,stroke:'#ffe36a','stroke-width':w,'vector-effect':'non-scaling-stroke'},draft);
 }
}
function b13c10Down2D(e){
 if(!b13c10Editing2D)return false;
 if(e.pointerType==='mouse'&&e.button!==0)return false;
 e.preventDefault();e.stopImmediatePropagation();
 const p=b13c10Pick2D(e);
 if(!p){b13c10Say2D('Kosketa näkyvää A-, K- tai B-pistettä.','Tap a visible A, K or B magnet.');return true}
 const obj=b13c7Objects.find(o=>o.id===p.objectId);
 if(!obj)return true;
 b13c10Selected2D={id:obj.id,role:p.role};
 if(obj.kind!=='stroke'&&obj.kind!=='point'){
  b13c10Say2D('Parametrinen muoto: siirrä ensin sen A/B-kohdistusta.','Parametric shape: edit its A/B alignment first.');return true;
 }
 if(p.locked){b13c10Say2D('Piste lukittu. Valitse Vapauta piste.','Point locked. Choose Release point.');return true}
 const indices=[];
 b9Ensure();
 for(let i=0;i<strokes.length;i++)if(b9Groups[i]===obj.group)indices.push(i);
 if(!indices.length)return true;
 const orig=indices.map(i=>strokes[i].slice());
 b5UndoRemember();
 b13c10Drag2D={pointer:e.pointerId,indices,orig,role:p.role,start:toLogical(e),moved:false};
 try{svg.setPointerCapture(e.pointerId)}catch(_){}
 return true;
}
function b13c10Move2D(e){
 if(!b13c10Editing2D)return false;
 e.preventDefault();e.stopImmediatePropagation();
 const d=b13c10Drag2D;
 if(!d||d.pointer!==e.pointerId)return true;
 const p=toLogical(e),deltaX=p.x-d.start.x,deltaY=p.y-d.start.y;
 const moved=b13c10Math2D.deform2D(d.orig,d.role,deltaX,deltaY);
 if(!moved)return true;
 for(let i=0;i<d.indices.length;i++)strokes[d.indices[i]]=moved[i];
 d.moved=d.moved||Math.hypot(deltaX,deltaY)>.5;
 b13c7Rebuild();b13c10RedrawDraft2D();b13c9Render2D();
 return true;
}
function b13c10End2D(e){
 if(!b13c10Editing2D||!b13c10Drag2D)return false;
 e.preventDefault();e.stopImmediatePropagation();
 const d=b13c10Drag2D;
 if(d.pointer!==e.pointerId)return true;
 b13c10Drag2D=null;
 if(e.type!=='pointerup'){
  d.indices.forEach((idx,i)=>strokes[idx]=d.orig[i]);
  b13c10Say2D('Muokkaus peruttiin','Edit cancelled');
 }else if(d.moved)b13c10Say2D('Piste siirretty. Kumoa toimii.','Point moved. Undo is available.');
 b9SaveGraph();b13c10RedrawDraft2D();b13c9Render2D();updatePublish();
 try{svg.releasePointerCapture(e.pointerId)}catch(_){}
 return true;
}
svg.addEventListener('pointerdown',b13c10Down2D,{capture:true,passive:false});
svg.addEventListener('pointermove',b13c10Move2D,{capture:true,passive:false});
svg.addEventListener('pointerup',b13c10End2D,{capture:true,passive:false});
svg.addEventListener('pointercancel',b13c10End2D,{capture:true,passive:false});
window.AstralPointEdit2DB13C10=Object.freeze({
 toggle:b13c10Toggle2D,enabled:()=>b13c10Editing2D,
 selected:()=>b13c10Selected2D?{...b13c10Selected2D}:null,
 lock:b13c10Lock2D,debug:()=>({active:!!b13c10Drag2D,segments:strokes.length})
});

function b12Emit(){try{document.dispatchEvent(new CustomEvent('astral:b12-update'));}catch(_){}}
function b12Point(p){return b9Point(p.x,p.y);}
function b12Distance(a,b){return Math.hypot(b.x-a.x,b.y-a.y);}
function b12Coordinates(type,A,B,opts={}){
 if(!A||!B||b12Distance(A,B)<2)return[];
 const a=b12Point(A),b=b12Point(B),dx=b.x-a.x,dy=b.y-a.y;
 let pts=[];
 if(type==='line')pts=[a,b];
 else if(type==='rectangle')pts=[a,{x:b.x,y:a.y},b,{x:a.x,y:b.y},a];
 else if(type==='circle'){
  const c={x:(a.x+b.x)/2,y:(a.y+b.y)/2},r=b12Distance(a,b)/2,n=48;
  const start=Math.atan2(a.y-c.y,a.x-c.x);
  for(let i=0;i<=n;i++){const t=start+i*2*Math.PI/n;pts.push({x:c.x+r*Math.cos(t),y:c.y+r*Math.sin(t)})}
 }else if(type==='triangle'){
  const height=Math.max(20,Math.min(150,Number(opts.curve)||75))/100;
  const peak={x:(a.x+b.x)/2+dy*height,y:(a.y+b.y)/2-dx*height};
  pts=[a,peak,b,a];
 }else if(type==='arc'){
  const height=Math.max(20,Math.min(150,Number(opts.curve)||75))/100;
  for(let i=0;i<=32;i++){
   const t=i/32,offset=4*height*t*(1-t);
   pts.push({x:a.x+dx*t+dy*offset,y:a.y+dy*t-dx*offset});
  }
 }else if(type==='polygon'){
  const sides=Math.max(3,Math.min(12,Math.round(Number(opts.sides)||6))),n=sides;
  const c={x:(a.x+b.x)/2,y:(a.y+b.y)/2},r=b12Distance(a,b)/2;
  const angle=Math.atan2(a.y-c.y,a.x-c.x);
  for(let i=0;i<=n;i++){const t=angle+i*2*Math.PI/n;pts.push({x:c.x+r*Math.cos(t),y:c.y+r*Math.sin(t)})}
 }else return[];
 return pts.map(b12Point).filter((p,i,all)=>i===0||b12Distance(p,all[i-1])>=.08);
}
function b12Segments(type,A,B,opts={}){
 const points=b12Coordinates(type,A,B,opts),segments=[];
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i];if(b12Distance(a,b)<.08)continue;
  segments.push([a.x,a.y,b.x,b.y,3]);
 }
 return segments;
}
function b12DrawSvg(tag,attrs){
 const e=document.createElementNS(NS,tag);
 for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));
 b12Overlay.append(e);return e;
}
function b12Render(){
 b12Overlay.setAttribute('viewBox',view.x+' '+view.y+' '+view.w+' '+view.h);
 b12Overlay.replaceChildren();
 const previewA=b12Target==='A'&&b12bCandidate?b12bCandidate.point:b12A;
 const previewB=b12Target==='B'&&b12bCandidate?b12bCandidate.point:b12B;
 if(previewA&&previewB){
  const segments=b12Segments(b12Kind,previewA,previewB,{curve:b12Curve,sides:b12Sides});
  if(segments.length){
   const path='M'+segments[0][0]+' '+segments[0][1]+segments.map(s=>'L'+s[2]+' '+s[3]).join('');
   b12DrawSvg('path',{d:path,stroke:'#76e5ef','stroke-width':1.5,'stroke-dasharray':'5 3','fill':'none','vector-effect':'non-scaling-stroke'});
  }
 }
 for(const [label,p,color] of [['A',previewA,'#45e4b5'],['B',previewB,'#78bdf7']]){
  if(!p)continue;
  const radius=Math.max(2.4,9*view.w/480);
  const open=b12Target===label;
  b12DrawSvg('circle',{cx:p.x,cy:p.y,r:radius,stroke:open?'#ffcd72':color,'stroke-width':1.8,'stroke-dasharray':open?'4 3':'none',fill:color,'fill-opacity':open?'.03':'.16','vector-effect':'non-scaling-stroke'});
  const text=b12DrawSvg('text',{x:p.x+radius+1,y:p.y-radius-1,fill:color,'font-size':Math.max(5,10*view.w/480),'font-weight':'bold'});
  text.textContent=label+(b12Target===label?' ◌':' ●');
 }
 b13c9Render2D();
}
function b12State(){return{A:b12A?{...b12A}:null,B:b12B?{...b12B}:null,selecting:b12Target,kind:b12Kind,curve:b12Curve,sides:b12Sides,saved:b12Shapes.length,lockA:!!b12A&&b12bLocks.A,lockB:!!b12B&&b12bLocks.B,candidate:!!b12bCandidate,canCancelLast:b12aCanUndoShape(),dragging:!!b12aDrag,ready:!!b12A&&!!b12B&&b12bLocks.A&&b12bLocks.B&&b12Distance(b12A,b12B)>=2};}
function b12SetKind(kind){
 if(!['line','rectangle','circle','triangle','arc','polygon'].includes(kind))return false;
 b12Kind=kind;b12bSave();b12Render();b12Emit();return true;
}
function b12SetCurve(n){const v=Number(n);if(Number.isFinite(v))b12Curve=Math.max(20,Math.min(150,Math.round(v)));b12bSave();b12Render();b12Emit();return b12Curve;}
function b12SetSides(n){const v=Number(n);if(Number.isFinite(v))b12Sides=Math.max(3,Math.min(12,Math.round(v)));b12bSave();b12Render();b12Emit();return b12Sides;}
/* ASTRAL_B12B_LOCKED_AB_ANCHORS: only explicit reselect releases one magnet point. */
const B12B_KEY='astral.liitutaulu.editor-anchors2d.v1';
const b12bLocks={A:false,B:false};
let b12bCandidate=null;
function b12bPointCopy(p){
 return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:p.x,y:p.y,group:Number.isSafeInteger(p.group)?p.group:null}:null;
}
function b12bExport(){
 return{version:1,signature:b9Hash(),
  A:b12bPointCopy(b12A),B:b12bPointCopy(b12B),
  locks:{A:!!(b12A&&b12bLocks.A),B:!!(b12B&&b12bLocks.B)},target:b12Target,
  kind:b12Kind,curve:b12Curve,sides:b12Sides
 };
}
function b12bSave(){
 try{localStorage.setItem(B12B_KEY,JSON.stringify(b12bExport()))}catch(_){}
}
function b12bReset(){
 b12bLocks.A=false;b12bLocks.B=false;b12bCandidate=null;
 try{localStorage.removeItem(B12B_KEY)}catch(_){}
}
function b12bRestore(v){
 let data=v;
 const isLocal=arguments.length===0;
 if(isLocal)try{data=JSON.parse(localStorage.getItem(B12B_KEY)||'null')}catch(_){data=null}
 if(!data&& !isLocal){b12A=null;b12B=null;b12Target=null;b12bReset();b12Render();b12Emit();return false}
 if(!data||data.version!==1||data.signature!==b9Hash()||
  !['line','rectangle','circle','triangle','arc','polygon'].includes(data.kind))return false;
 const valid=p=>!p||(Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=480&&p.y>=0&&p.y<=210);
 if(!valid(data.A)||!valid(data.B))return false;
 b12A=b12bPointCopy(data.A);b12B=b12bPointCopy(data.B);
 b12bLocks.A=!!b12A&&data.locks?.A!==false;b12bLocks.B=!!b12B&&data.locks?.B!==false;
 b12Kind=data.kind;
 if(Number.isFinite(data.curve))b12Curve=Math.max(20,Math.min(150,data.curve));
 if(Number.isFinite(data.sides))b12Sides=Math.max(3,Math.min(12,data.sides));
 b12Target=(data.target==='A'||data.target==='B')?data.target:null;
 b12bCandidate=null;
 if(b12Target)b12bLocks[b12Target]=false;
 if(b12Target&&!b10Selecting)b10ToggleSelect();
 if(!b12Target&&b10Selecting)b10ToggleSelect();
 b12bSave();b12Render();b12Emit();
 return true;
}
function b12bLook(p){
 if(!b12Target)return false;
 b9Ensure();
 const hit=b9Find(p,strokes.length,false);
 // An existing anchor can only relocate onto a real magnetic target.
 // A new A/B may initially be placed on free canvas, as in B12.
 b12bCandidate=hit?{point:{...hit.point},group:hit.group,hit}:
  ((b12Target==='A'?b12A:b12B)?null:{point:b12Point(p),group:null,hit:null});
 b12Render();
 if(hit){b9Marker(hit.point);b10Visual('candidate')}
 else b9Marker(null);
 return true;
}
function b12bSelectionText(){
 const part=b12Target;
 if(!part)return;
 const old=part==='A'?b12A:b12B;
 b9Notice(old?
  ('Piste '+part+' vapautettu. Etsi magneetilla uusi liitos; toinen piste pysyy lukittuna.'):
  ('Valitse uusi '+part+'-piste. Magneetti etsii lähimmän liitoksen.'),
  old?
  ('Point '+part+' unlocked. Find a magnetic junction; the other anchor stays locked.'):
  ('Choose point '+part+'. Magnet will find the nearest junction.'));
}

function b12ChooseSlot(which){
 if(which!=='A'&&which!=='B')return false;
 if(b12Target===which){
  b12Target=null;b12bCandidate=null;b12bLocks[which]=!!(which==='A'?b12A:b12B);
  if(b10Selecting)b10ToggleSelect();
  b9Marker(null);b12bSave();b12Render();b12Emit();return true;
 }
 if(b12Target&&b12Target!==which){
  b12bLocks[b12Target]=!!(b12Target==='A'?b12A:b12B);
  b12Target=null;b12bCandidate=null;
  if(b10Selecting)b10ToggleSelect();
 }
 b10Cancel();b12Target=which;b12bCandidate=null;b12bLocks[which]=false;
 b10ToggleSelect();b12bSave();b12Render();b12Emit();
 b12bSelectionText();return true;
}
function b12TakePoint(p){
 if(!b12Target)return false;
 b9Ensure();b12bLook(p);
 const which=b12Target,previous=which==='A'?b12A:b12B;
 const candidate=b12bCandidate;
 if(!candidate){
  b9Notice('Liitoskohtaa ei löytynyt. '+which+' pysyy vapautettuna, toinen ankkuri lukittuna.',
   'No junction found. '+which+' stays unlocked; the other anchor remains fixed.');
  b12bSave();b12Render();b12Emit();return false;
 }
 let chosen={...candidate.point,group:candidate.group||null};
 if(candidate.hit){
  b5UndoRemember();
  const snap=b9Snap(candidate.hit);
  if(snap){chosen={...snap.point,group:snap.group};b9SaveGraph();}
 }
 if(which==='A')b12A=chosen;else b12B=chosen;
 b12bLocks[which]=true;b12Target=null;b12bCandidate=null;
 if(b10Selecting)b10ToggleSelect();
 b9Marker(null);b12bSave();b12Render();b12Emit();
 b9Notice('Piste '+which+' lukittu.','Point '+which+' locked.');
 return true;
}
/* ASTRAL_B12A_TOUCH_PREVIEW_AND_CANCEL: select or drag preview, never paint accidentally. */
let b12aDrag=null,b12aLastCommit=null;
function b12aCanUndoShape(){
 return !!(b12aLastCommit&&b12Shapes.at(-1)?.id===b12aLastCommit.id&&
 b9Hash()===b12aLastCommit.signature&&b5UndoHistory.length===b12aLastCommit.undoCount);
}
function b12aInside(p,polygon){
 let inside=false;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const a=polygon[i],b=polygon[j];
  if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
 }
 return inside;
}
function b12aHit(p){
 const a=toPixel(b12A),b=toPixel(b12B),q=toPixel(p);
 const da=Math.hypot(a.x-q.x,a.y-q.y),db=Math.hypot(b.x-q.x,b.y-q.y);
 if(da<=22||db<=22)return da<=db?'A':'B';
 const segments=b12Segments(b12Kind,b12A,b12B,{curve:b12Curve,sides:b12Sides});
 const edge=segments.some(s=>{
  const v=toPixel({x:s[0],y:s[1]}),w=toPixel({x:s[2],y:s[3]});
  return b5Distance(q.x,q.y,v.x,v.y,w.x,w.y)<=18;
 });
 const poly=segments.map(s=>({x:s[0],y:s[1]}));
 if(segments.length)poly.push({x:segments.at(-1)[2],y:segments.at(-1)[3]});
 return edge||(!['line','arc'].includes(b12Kind)&&b12aInside(p,poly))?'move':'none';
}
function b12aBegin(p,id){
 if(b12Target||b10Selecting||!b12A||!b12B)return false;
 const kind='locked';
 b12aDrag={id,kind,start:{x:p.x,y:p.y},a:{...b12A},b:{...b12B},moved:false};
 if(kind==='locked')b9Notice('Ankkurit lukittu. Vapauta A tai B valitsemalla piste uudelleen.','Anchors locked. Reselect A or B to unlock it.');
 return true;
}
function b12aMove(p,id){
 if(!b12aDrag||b12aDrag.id!==id)return false;
 const d=b12aDrag;if(d.kind==='none'||d.kind==='locked')return true;
 const dx=p.x-d.start.x,dy=p.y-d.start.y;
 if(Math.hypot(dx,dy)<.15&&!d.moved)return true;
 d.moved=true;
 if(d.kind==='A'){
  const next=b12Point({x:d.a.x+dx,y:d.a.y+dy});
  b12A={...next,group:Math.hypot(next.x-d.a.x,next.y-d.a.y)<.08?d.a.group:null};
 }else if(d.kind==='B'){
  const next=b12Point({x:d.b.x+dx,y:d.b.y+dy});
  b12B={...next,group:Math.hypot(next.x-d.b.x,next.y-d.b.y)<.08?d.b.group:null};
 }else{
  const mx=Math.max(-Math.min(d.a.x,d.b.x),Math.min(480-Math.max(d.a.x,d.b.x),dx));
  const my=Math.max(-Math.min(d.a.y,d.b.y),Math.min(210-Math.max(d.a.y,d.b.y),dy));
  const changed=Math.hypot(mx,my)>.08;
  b12A={...b12Point({x:d.a.x+mx,y:d.a.y+my}),group:changed?null:d.a.group};
  b12B={...b12Point({x:d.b.x+mx,y:d.b.y+my}),group:changed?null:d.b.group};
 }
 b12Render();return true;
}
function b12aEnd(id,cancelled=false){
 if(!b12aDrag||b12aDrag.id!==id)return false;
 if(cancelled){b12A=b12aDrag.a;b12B=b12aDrag.b;}
 b12aDrag=null;b12Render();b12Emit();return true;
}
function b12aDismiss(){
 b12aDrag=null;b12Target=null;b12A=null;b12B=null;b12bReset();
 if(b10Selecting)b10ToggleSelect();
 b9Marker(null);b12Render();b12Emit();return true;
}

function b12Cancel(){
 if(b12A||b12B||b12Target||b12aDrag)return b12aDismiss();
 if(b12aCanUndoShape()){
  b12aLastCommit=null;const changed=b5Undo();
  b9Notice('Viimeksi lisätty muoto poistettu.','Last added shape removed.');
  b12Emit();return changed;
 }
 return b12aDismiss();
}
function b12ExportShapes(){
 return{version:1,signature:b9Hash(),shapes:b12Shapes.map(s=>({...s,A:s.A.slice(),B:s.B.slice(),settings:{...s.settings}})),nextId:b12NextId};
}
function b12SaveShapes(){
 try{localStorage.setItem(B12_KEY,JSON.stringify(b12ExportShapes()));return true}catch(_){return false}
}
function b12RestoreShapes(value){
 let v=value;
 if(!v){try{v=JSON.parse(localStorage.getItem(B12_KEY)||'null')}catch(_){v=null}}
 const valid=v?.version===1&&v.signature===b9Hash()&&Array.isArray(v.shapes)&&v.shapes.length<=600&&
  v.shapes.every(s=>s&&Number.isSafeInteger(s.id)&&s.id>0&&
   ['line','rectangle','circle','triangle','arc','polygon'].includes(s.kind)&&
   Number.isInteger(s.start)&&Number.isInteger(s.count)&&s.start>=0&&s.count>0&&s.start+s.count<=strokes.length&&
   [s.A,s.B].every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)));
 b12Shapes=valid?v.shapes.map(s=>({...s,A:s.A.slice(),B:s.B.slice(),settings:{...s.settings}})):[];
 b12NextId=Math.max(1,...b12Shapes.map(s=>s.id+1),Number(v?.nextId)||1);
 b12aLastCommit=null;b12Target=null;b12A=null;b12B=null;b12bCandidate=null;b12bLocks.A=false;b12bLocks.B=false;b12bRestore();b12Render();b12Emit();
 return !!valid;
}
function b12ClearShapes(){
 b12aLastCommit=null;b12Shapes=[];b12NextId=1;b12aDismiss();
 try{localStorage.removeItem(B12_KEY)}catch(_){}
}
function b12OnSplit(index){
 for(const s of b12Shapes){
  if(index<s.start)s.start++;
  else if(index<s.start+s.count)s.count++;
 }
}
function b12AfterErase(indices){
 if(!indices.length)return;
 const sorted=indices.slice().sort((a,b)=>a-b);
 b12Shapes=b12Shapes.filter(s=>{
  const hit=sorted.some(i=>i>=s.start&&i<s.start+s.count);
  if(hit)return false;
  s.start-=sorted.filter(i=>i<s.start).length;
  return true;
 });
}
function b12Confirm(){
 if(!b12A||!b12B||!b12bLocks.A||!b12bLocks.B||b12Distance(b12A,b12B)<2){b9Notice('Valitse ensin pisteet A ja B.','Select points A and B first.');return false;}
 const opts={curve:b12Curve,sides:b12Sides};
 const segments=b12Segments(b12Kind,b12A,b12B,opts);
 if(!segments.length||strokes.length+segments.length>4000){
  b9Notice('Piirtoalue täynnä tai liian pienet mitat.','Canvas full or selected points too close.');return false;
 }
 b9Ensure();b5UndoRemember();
 const gid=(b12A.group&&b9Groups.includes(b12A.group)?b12A.group:null)||
  (b12B.group&&b9Groups.includes(b12B.group)?b12B.group:null)||(b9NextGroup++);
 const start=strokes.length;
 b9ActiveGroup=gid;
 for(const s of segments)addSegment({x:s[0],y:s[1]},{x:s[2],y:s[3]},.30);
 b9ActiveGroup=0;
 if(b12A.group&&b9Groups.includes(b12A.group))b9MergeGroup(gid,b12A.group);
 if(b12B.group&&b9Groups.includes(b12B.group))b9MergeGroup(gid,b12B.group);
 if(b12A.group)b9Junction(b12A);
 if(b12B.group)b9Junction(b12B);
 b12Shapes.push({id:b12NextId++,kind:b12Kind,A:[b12A.x,b12A.y],B:[b12B.x,b12B.y],settings:opts,start,count:segments.length});
 b9SaveGraph();b12SaveShapes();
 b9Notice('Muoto lisätty yksityiseen 2D-piirrokseen. Kumoa palauttaa aiemman.','Shape added to private 2D drawing. Undo restores previous state.');
 b12aLastCommit={id:b12Shapes.at(-1).id,signature:b9Hash(),undoCount:b5UndoHistory.length};
 b12A=null;b12B=null;b12bReset();b12Render();b12Emit();return true;
}
window.AstralChalkboardB12=Object.freeze({
 state:b12State,select:b12ChooseSlot,take:b12TakePoint,kind:b12SetKind,
 curve:b12SetCurve,sides:b12SetSides,confirm:b12Confirm,cancel:b12Cancel,
 preview:b12Segments,exportShapes:b12ExportShapes,restoreShapes:b12RestoreShapes,
 clearShapes:b12ClearShapes,refresh:b12Render
});
b12Render();
window.AstralChalkboardB12B=Object.freeze({exportAnchors:b12bExport,restoreAnchors:b12bRestore,locks:()=>({...b12bLocks}),candidate:()=>b12bCandidate?{...b12bCandidate.point}:null});
svg.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{svg.setPointerCapture(e.pointerId)}catch(_){}if(pointers.size===2){if(b12aDrag)b12aEnd(b12aDrag.id,true);ongoing=null;activePointer=null;gesture=null;pinch();return}if(b5Erase2D){activePointer=e.pointerId;b5EraseGesture=false;b5Erase2DAt(toLogical(e));return;}if(b10Selecting){b12dHide();activePointer=e.pointerId;ongoing=null;if(b12Target)b12bLook(toLogical(e));else b10Candidate(toLogical(e));return;}if(b12aBegin(toLogical(e),e.pointerId)){activePointer=e.pointerId;ongoing=null;return;}if(practice&&mode==='gyro'){showCursor(gyroPoint,true);evaluatePractice();return}if(mode!=='gyro')showCursor(e);if(mode==='gyro'){if(!gyroRecord)b5UndoRemember();gyroRecord=!gyroRecord;ongoing=gyroRecord?{...gyroPoint}:null;tell(gyroRecord?w.gyroOn:w.ready);return}if(mode==='finger')b5UndoRemember();const b9StartResult=mode==='finger'?b10Begin(toLogical(e)):null;if(b9StartResult?.selectOnly){activePointer=null;ongoing=null;return;}activePointer=e.pointerId;ongoing=b9StartResult?.point||toLogical(e);if(mode==='crop'){selectCrop(ongoing);return}tell(w.draft)}, {passive:false});
svg.addEventListener('pointermove',e=>{if(pointers.has(e.pointerId))pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>=2){e.preventDefault();b12dHide();pinch();return}if(b5Erase2D){if(e.pointerId===activePointer){e.preventDefault();b5Erase2DAt(toLogical(e));}return;}if(b10Selecting){if(e.pointerId===activePointer){e.preventDefault();if(b12Target)b12bLook(toLogical(e));else b10Candidate(toLogical(e));}return;}if(b12aDrag&&b12aDrag.id===e.pointerId){e.preventDefault();b12aMove(toLogical(e),e.pointerId);return;}if(mode!=='gyro')showCursor(e);if(e.pointerId!==activePointer)return;e.preventDefault();const p=toLogical(e);if(mode==='crop'){cropUpdate(ongoing,p);return}if(mode!=='finger')return;const list=typeof e.getCoalescedEvents==='function'&&e.getCoalescedEvents().length?e.getCoalescedEvents():[e];for(const x of list){const p=toLogical(x);if(b10Movement(p)){const next=b11CanvasPoint(p);appendPoint(next,x.pressure);b11Follow(next);if(!b12cContinuation)b12dPreview(p);else b12dHide();}}}, {passive:false});
function pointerEnd(e){
 if(e.type==='pointercancel')b12dHide();
 if(b12aEnd(e.pointerId,e.type==='pointercancel')){
  pointers.delete(e.pointerId);if(pointers.size<2)gesture=null;
  activePointer=null;ongoing=null;
  try{svg.releasePointerCapture(e.pointerId)}catch(_){}
  return;
 }
 if(b10Selecting&&activePointer===e.pointerId){
  if(e.type!=='pointercancel'&&pointers.size<=1){if(b12Target)b12TakePoint(toLogical(e));else b10Select(toLogical(e));}
  pointers.delete(e.pointerId);activePointer=null;ongoing=null;
  try{svg.releasePointerCapture(e.pointerId)}catch(_){}
  return;
 }
 if(b5Erase2D&&e.pointerId===activePointer)b5EraseGesture=false;
 if(pointers.has(e.pointerId))pointers.delete(e.pointerId);
 if(pointers.size<2)gesture=null;
 if(mode==='crop'&&activePointer===e.pointerId&&ongoing)finishCrop(ongoing,toLogical(e));
 else if(activePointer===e.pointerId){
  if(mode==='finger'&&ongoing)b10End(b11CanvasPoint(toLogical(e)),e.type==='pointercancel');
  finishStroke();
 }
 activePointer=null;ongoing=null;
 try{svg.releasePointerCapture(e.pointerId)}catch(_){}
}
svg.addEventListener('pointerup',pointerEnd);svg.addEventListener('pointercancel',pointerEnd);svg.addEventListener('lostpointercapture',()=>{b12dHide();activePointer=null;ongoing=null;gesture=null});
$('back').onclick=()=>{if(history.length>1&&document.referrer.startsWith(location.origin))history.back();else location.assign('/tarot/')};$('rabbit').onclick=()=>{tell(w.ready);$('more').focus()};$('nose').onclick=()=>{const dialog=$('key-dialog');dialog.showModal();$('key').focus()};
$('zoom-out').onclick=()=>zoomAt(1/1.4);$('zoom-in').onclick=()=>zoomAt(1.4);$('crop').onclick=()=>{if(practice)setPractice(false);setMode(mode==='crop'?drawMode:'crop')};$('finger').onclick=()=>setMode('finger');$('gyro').onclick=()=>{if(mode!=='gyro')enableGyro()};
window.addEventListener('resize',()=>{if(practice)renderPracticeTarget()});
$('gyro-practice').addEventListener('click',async()=>{if(practice){setPractice(false);return}const ok=mode==='gyro'||await enableGyro();if(!ok){tell(w.practiceDisabled);return}setPractice(true);if(sensorSample)calibrateGyro();});
$('gyro-calibrate').onclick=calibrateGyro;
$('gyro-new-target').onclick=()=>{practicePosition=(practicePosition+1)%targetPoints.length;renderPracticeTarget();$('target-feedback').classList.remove('show');tell(w.practiceStart)};
for(const id of ['sens-x','sens-y'])$(id).addEventListener('input',readSensitivity);
$('drawing-mode').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const target=e.key==='ArrowLeft'?'finger':'gyro';$(target).focus();$(target).click()}});
$('more').onclick=()=>{const next=$('sheet').hidden;$('sheet').hidden=!next;$('more').setAttribute('aria-expanded',String(next));if(next)$('sheet-close').focus()};$('sheet-close').onclick=()=>{$('sheet').hidden=true;$('more').setAttribute('aria-expanded','false');$('more').focus()};
$('erase').onclick=()=>b4CleanTwo();$('note-input').addEventListener('input',updatePublish);$('refresh').onclick=refresh;day.addEventListener('change',()=>{renderHistory();updatePublish()});

/* ASTRAL_B6_PUBLICATION_PERMISSION: each public post needs explicit owner approval. */
const b6Dialog=document.createElement('dialog');b6Dialog.id='b6-publication-consent';
b6Dialog.setAttribute('aria-label',language==='en'?'Owner publication approval':'Omistajan julkaisulupa');
b6Dialog.style.cssText='max-width:min(94vw,430px);width:430px;border:1px solid #e1c18a;border-radius:13px;background:#14223a;color:#fff1cc;padding:16px;font:14px system-ui;z-index:999999';
const b6Title=document.createElement('h2');b6Title.textContent=language==='en'?'Publication approval':'Julkaisulupa';b6Title.style.cssText='font:600 18px system-ui;margin:0 0 12px';
const b6Copy=document.createElement('p');b6Copy.style.cssText='font-size:13px;line-height:1.5';
b6Copy.textContent=language==='en'?'Only the selected 2D drawing and note will become publicly visible after owner approval. Memory-board archives and 3D objects stay private.':'Julkaistaan vain tämän 2D-kankaan piirros ja muistiinpano omistajan hyväksynnän jälkeen. Muistitaulun arkisto ja 3D-objektit pysyvät yksityisinä.';
const b6ConsentLabel=document.createElement('label');b6ConsentLabel.style.cssText='display:flex;align-items:flex-start;gap:10px;margin:12px 0';
const b6Consent=document.createElement('input');b6Consent.type='checkbox';b6Consent.id='b6-consent';b6Consent.style.cssText='flex:0 0 18px;width:18px;height:18px;margin-top:2px';
const b6ConsentText=document.createElement('span');b6ConsentText.textContent=language==='en'?'I have permission to publish this drawing publicly.':'Minulla on lupa julkaista tämä piirros julkisesti.';
b6ConsentLabel.append(b6Consent,b6ConsentText);
const b6KeyLabel=document.createElement('label');b6KeyLabel.style.cssText='display:block;font-weight:600;font-size:12px;margin:12px 0 4px';
b6KeyLabel.textContent=language==='en'?'Owner approval key':'Omistajan julkaisulupa-avain';
const b6Key=document.createElement('input');b6Key.type='password';b6Key.autocomplete='off';b6Key.id='b6-owner-key';
b6Key.style.cssText='width:100%;box-sizing:border-box;background:#1f304d;color:white;border:1px solid #99845e;border-radius:8px;min-height:40px;padding:6px';
const b6Warn=document.createElement('p');b6Warn.style.cssText='min-height:18px;font-size:12px;color:#ffcc9b';
const b6Actions=document.createElement('div');b6Actions.style.cssText='display:flex;gap:8px;margin-top:12px;flex-wrap:wrap';
const b6Cancel=document.createElement('button');b6Cancel.type='button';b6Cancel.textContent=language==='en'?'Cancel':'Peruuta';
const b6Approve=document.createElement('button');b6Approve.type='button';b6Approve.textContent=language==='en'?'Approve and publish':'Hyväksy ja julkaise';
for(const b of [b6Cancel,b6Approve])b.style.cssText='flex:1 1 130px;min-height:41px;border-radius:8px;padding:7px;background:#30465e;color:#ffefc5;border:1px solid #b6a07b';
b6Actions.append(b6Cancel,b6Approve);
b6Dialog.append(b6Title,b6Copy,b6ConsentLabel,b6KeyLabel,b6Key,b6Warn,b6Actions);
document.body.append(b6Dialog);
function b6ForgetKey(){b6Key.value='';b6Consent.checked=false;b6Warn.textContent=''}
b6Dialog.addEventListener('close',b6ForgetKey);
b6Cancel.addEventListener('click',()=>b6Dialog.close());

/* D16ZH: Private device-only emergency export. No server writes or uploads.
   Does not restore, mutate or alter the shared history. */
const d16zhBackupRow=document.createElement('div');
d16zhBackupRow.id='d16zh-local-backup-row';
d16zhBackupRow.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0 14px';
const d16zhBackupButton=document.createElement('button');
d16zhBackupButton.id='d16zh-local-backup';
d16zhBackupButton.type='button';
d16zhBackupButton.textContent=language==='en'?'Save private backup (JSON)':'Tallenna yksityinen varmuuskopio (JSON)';
d16zhBackupButton.title=language==='en'?'Download only this device’s private draft. Never sends data to the server.':
 'Lataa vain tämän laitteen yksityinen luonnos. Tietoja ei lähetetä palvelimelle.';
d16zhBackupButton.style.cssText='max-width:100%;min-height:40px;white-space:normal;font-size:14px;padding:8px 12px';
d16zhBackupRow.append(d16zhBackupButton);
$('history-title').parentNode.insertBefore(d16zhBackupRow,$('history-title'));
function d16zhPacket(){
 const segments=strokes.map(a=>Array.isArray(a)?a.slice():a);
 return {schema:'astral.private-2d-backup.v1',timestamp:new Date().toISOString(),scope:'private-current-device',
  segments, note:$('note-input').value,
  magnet2d:b9ExportGraph(),shapes2d:b12ExportShapes(),anchors2d:b12bExport(),
  geometry2d:b13c7Objects.map(o=>JSON.parse(JSON.stringify(o)))};
}
function d16zhDownload(){
 try{
  const packet=d16zhPacket();
  if(!packet.segments.length&&!packet.note&&!packet.geometry2d.length){
   tell(language==='en'?'No private draft to back up.':'Ei yksityistä luonnosta varmuuskopioitavaksi.');
   return{ok:false,reason:'empty'};
  }
  const body=JSON.stringify(packet);
  const blob=new Blob([body],{type:'application/json;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download='Astral-yksityinen-luonnos-'+new Date().toISOString().slice(0,10)+'.json';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1200);
  tell(language==='en'?'Private draft downloaded to this device. No upload.':
       'Yksityinen luonnos ladattu tähän laitteeseen. Tietoja ei lähetetty verkkoon.');
  return{ok:true,bytes:body.length};
 }catch(e){
  tell(language==='en'?'Could not save backup. Draft remains unchanged.':
       'Varmuuskopio ei tallentunut. Luonnos säilyi muuttumattomana.');
  return{ok:false,reason:'download-failed'};
 }
}
d16zhBackupButton.addEventListener('click',d16zhDownload);
window.AstralPrivateBackupD16ZH=Object.freeze({version:'D16ZH',packet:d16zhPacket,download:d16zhDownload});

/* D16ZI: Strict, explicit local restore for D16ZH JSON backups.
   Does not call /api, does not mutate server history, keeps pre-import snapshot. */
const d16ziInput=document.createElement('input');
d16ziInput.id='d16zi-import-file';
d16ziInput.type='file';d16ziInput.accept='.json,application/json';
d16ziInput.hidden=true;
const d16ziButton=document.createElement('button');
d16ziButton.id='d16zi-import';
d16ziButton.type='button';
d16ziButton.textContent=language==='en'?'Restore private backup (JSON)':'Palauta yksityinen varmuuskopio (JSON)';
d16ziButton.style.cssText='max-width:100%;min-height:40px;white-space:normal;font-size:14px;padding:8px 12px';
d16zhBackupRow.append(d16ziButton,d16ziInput);
const d16ziFinite=v=>typeof v==='number'&&Number.isFinite(v);
function d16ziValidate(input){
 if(!input||typeof input!=='object'||Array.isArray(input)||
  input.schema!=='astral.private-2d-backup.v1'||input.scope!=='private-current-device')
   throw Error('unsupported-schema');
 if(!Array.isArray(input.segments)||input.segments.length>4000)
   throw Error('segments');
 const segments=input.segments.map(seg=>{
  if(!Array.isArray(seg)||seg.length!==5||!seg.every(d16ziFinite)||
   seg[0]<0||seg[0]>480||seg[2]<0||seg[2]>480||seg[1]<0||seg[1]>210||
   seg[3]<0||seg[3]>210||seg[4]<=0||seg[4]>10)throw Error('segment-bounds');
  return seg.slice();
 });
 if(typeof input.note!=='string'||input.note.length>120)throw Error('note-bounds');
 const geom=input.geometry2d;
 if(!Array.isArray(geom)||geom.length>5000)throw Error('geometry');
 const geometry2d=geom.map(o=>{
  if(!o||typeof o!=='object'||Array.isArray(o)||
   typeof o.id!=='string'||!/^2d:(?:shape|stroke):[1-9]\d{0,7}$/.test(o.id)||
   !Array.isArray(o.anchors)||o.anchors.length>800)throw Error('anchor');
  return{id:o.id,anchors:o.anchors.map(a=>{
   if(!a||typeof a!=='object'||typeof a.role!=='string'||a.role.length>32||
    !Array.isArray(a.point)||a.point.length!==3||!a.point.every(d16ziFinite)||
    Math.abs(a.point[2])>10000)throw Error('point');
   return{role:a.role,point:a.point.slice()};
  })};
 });
 if(input.magnet2d!=null&&(
   input.magnet2d.version!==1||!Array.isArray(input.magnet2d.groups)||
   input.magnet2d.groups.length!==segments.length))throw Error('magnet');
 if(input.shapes2d!=null&&(
   input.shapes2d.version!==1||!Array.isArray(input.shapes2d.shapes)||
   input.shapes2d.shapes.length>600))throw Error('shapes');
 if(input.anchors2d!=null&&input.anchors2d.version!==1)throw Error('anchors');
 return{schema:'astral.private-2d-backup.v1',scope:'private-current-device',
  segments,note:input.note,geometry2d,
  magnet2d:input.magnet2d??null,shapes2d:input.shapes2d??null,
  anchors2d:input.anchors2d??null};
}
function d16ziApply(packet){
 window.AstralChalkboard02BO.restoreDraft(packet.segments);
 $('note-input').value=packet.note;
 if(packet.magnet2d)b9RestoreGraph(packet.magnet2d);
 if(packet.shapes2d)b12RestoreShapes(packet.shapes2d);
 if(packet.anchors2d)b12bRestore(packet.anchors2d);
 b13c7Rebuild(packet.geometry2d);
 updatePublish();
}
function d16ziRestore(packet,approved=false){
 try{
  const v=d16ziValidate(packet);
  if(!approved)return{ok:false,reason:'approval-required'};
  const before=d16zhPacket();
  const key='astral.liitutaulu.pre-import.'+Date.now()+'-'+Math.floor(Math.random()*100000);
  // If browser storage is unavailable, abort rather than risk losing the work.
  localStorage.setItem(key,JSON.stringify(before));
  try{d16ziApply(v)}
  catch(e){try{d16ziApply(d16ziValidate(before))}catch(_){}throw e}
  tell(language==='en'?'Private draft restored locally. Shared history unchanged.':
    'Yksityinen luonnos palautettu laitteelle. Yhteinen historia säilyi ennallaan.');
  return{ok:true,segments:v.segments.length,preImportKey:key};
 }catch(e){
  tell(language==='en'?'Restore failed; current draft was kept.':
      'Palautus epäonnistui. Nykyinen luonnos säilytettiin.');
  return{ok:false,reason:'invalid-or-storage-failed'};
 }
}
d16ziButton.addEventListener('click',()=>d16ziInput.click());
d16ziInput.addEventListener('change',async()=>{
 const file=d16ziInput.files?.[0];
 d16ziInput.value='';
 if(!file)return;
 try{
  if(file.size>2000000||file.size<20)throw Error('file-size');
  const packet=d16ziValidate(JSON.parse(await file.text()));
  const ok=window.confirm(language==='en'?
   'Replace the current PRIVATE 2D draft with this backup? A safety copy is saved locally first. Public history will not change.':
   'Korvataanko nykyinen YKSITYINEN 2D-luonnos varmuuskopiolla? Nykyisestä luonnoksesta tallennetaan ensin paikallinen turvakopio. Julkinen historia ei muutu.');
  if(ok)d16ziRestore(packet,true);
 }catch(_){tell(language==='en'?'Invalid backup file. No changes made.':
  'Virheellinen varmuuskopio. Mitään ei muutettu.')}
});
window.AstralPrivateRestoreD16ZI=Object.freeze({
 version:'D16ZI',validate:d16ziValidate,restore:d16ziRestore
});


$('publish').textContent=language==='en'?'Ask for publication approval':'Pyydä julkaisulupa';
$('publish').onclick=()=>{
 if(busy||!writesEnabled||day.value!==calendarToday)return;
 if(!strokes.length&&!$('note-input').value.trim())return;if(strokes.length>160){tell(language==='en'?'Public sharing supports up to 160 segments; save this detailed sketch privately in Memory first.':'Julkinen julkaisu tukee enintään 160 viivaosaa. Tallenna yksityiskohtainen piirros ensin Muistitauluun.');return;}
 b6ForgetKey();b6Dialog.showModal();
};
b6Approve.addEventListener('click',async()=>{
 if(busy)return;
 if(!b6Consent.checked){b6Warn.textContent=language==='en'?'Confirm permission first.':'Vahvista julkaisulupa ensin.';return}
 const approval=b6Key.value.trim();
 if(approval.length<32){b6Warn.textContent=language==='en'?'An owner approval key is required.':'Omistajan julkaisulupa-avain vaaditaan.';return}
 if(!writesEnabled||day.value!==calendarToday){b6Warn.textContent=language==='en'?'Publishing is not available.':'Julkaisu ei ole nyt käytettävissä.';return}
 const message=$('note-input').value.trim(),segs=strokes.map(s=>s.slice());
 if(!segs.length&&!message){b6Dialog.close();return}
 busy=true;b6Approve.disabled=true;updatePublish();tell(w.publishWait);
 try{
  await request('/api/rabbit-board',{method:'POST',headers:{
   'Content-Type':'application/json','X-Astral-Public-Post':'1','X-Astral-Publication-Approval':approval
  },body:JSON.stringify({segments:segs,message})});
  strokes=[];draft.replaceChildren();b9ClearGraph();b12ClearShapes();$('note-input').value='';
  b6Dialog.close();
  if(typeof b4SetPubHidden==='function')b4SetPubHidden(false);
  await refresh();tell(w.published);
 }catch(err){
  b6Warn.textContent=String(err?.message||'').includes('owner_approval_required')?
   (language==='en'?'The owner approval key was not accepted.':'Omistajan julkaisulupaa ei hyväksytty.') :
   (language==='en'?'Publishing failed. Your private drawing is unchanged.':'Julkaisu epäonnistui. Yksityinen piirros säilyi.');
  tell(w.failed);
 }finally{b6ForgetKey();busy=false;b6Approve.disabled=false;updatePublish()}
});

$('key-close').onclick=()=>$('key-dialog').close();$('key-dialog').addEventListener('close',()=>{$('key').value='';$('key-status').textContent=''});$('key-form').onsubmit=async e=>{e.preventDefault();const input=$('key'),key=input.value;input.value='';if(!key)return;$('key-status').textContent=w.checking;const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);try{const r=await fetch('/api/rabbit-moderate',{method:'POST',headers:{'Authorization':'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({action:'status'}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});$('key-status').textContent=r.ok?w.accepted:w.denied}catch(_){$('key-status').textContent=w.network}finally{clearTimeout(timeout)}};
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('sheet').hidden){$('sheet-close').click()}else if(e.key==='0'&&!e.ctrlKey&&!e.metaKey)resetZoom()});

/* ASTRAL_B4_CLEAR_2D: clear 2D working surface, published history only hidden locally. */
const b4HideKey='astral.chalkboard.b4.hidePublished.v1';
const b4BackupKey='astral.chalkboard.b4.preClear.v1';
let b4HidePublished=false;
try{b4HidePublished=localStorage.getItem(b4HideKey)==='1'}catch(_){}
function b4SetPubHidden(hidden){
 b4HidePublished=!!hidden;
 pub.style.display=hidden?'none':'';
 const note=$('latest-note');if(note)note.style.display=hidden?'none':'';
 const show=$('b4-show2d');if(show)show.hidden=(!hidden);
 try{localStorage.setItem(b4HideKey,hidden?'1':'0')}catch(_){}
}
function b4CleanTwo(){
 const backup=strokes.map(s=>s.slice());
 if(!backup.length&&b4HidePublished){tell(language==='en'?'2D canvas already clear':'2D-kangas on jo puhdas');return}
 const question=language==='en'?'Clear the 2D canvas? Your drawing is backed up and published history is hidden only on your screen.':'Puhdistetaanko 2D-kangas? Oma piirros varmuuskopioidaan ja julkaistut merkinnät vain piilotetaan tältä näytöltä.';
 if(!confirm(question))return;
 try{localStorage.setItem(b4BackupKey,JSON.stringify({version:1,time:Date.now(),segments:backup,hidden:b4HidePublished,magnet2d:b9ExportGraph(),shapes2d:b12ExportShapes()}))}
 catch(_){tell(language==='en'?'Backup failed: drawing was not cleared':'Varmuuskopiointi epäonnistui: piirrosta ei poistettu');return}
 b5UndoRemember();strokes=[];ongoing=null;activePointer=null;draft.replaceChildren();b9ClearGraph();b12ClearShapes();b10Cancel();
 b4SetPubHidden(true);
 const target=$('target-overlay');if(target)target.replaceChildren();
 const selection=$('selection');if(selection)selection.hidden=true;
 updatePublish();
 document.dispatchEvent(new CustomEvent('astral:b4-clear2d'));
 tell(language==='en'?'2D canvas cleared. Restore in Tools.':'2D-kangas puhdistettu. Palauta-painike löytyy Työkaluista.');
}
function b4RestoreTwo(){
 let backup;try{backup=JSON.parse(localStorage.getItem(b4BackupKey)||'null')}catch(_){}
 if(!backup||backup.version!==1||!Array.isArray(backup.segments)){
  tell(language==='en'?'No previous 2D drawing backup':'Aiempaa 2D-varmuuskopiota ei löydy');return;
 }
 if(!confirm(language==='en'?'Restore the 2D drawing from before the last clear?':'Palautetaanko puhdistusta edeltänyt 2D-piirros?'))return;
 try{window.AstralChalkboard02BO.restoreDraft(backup.segments);b9RestoreGraph(backup.magnet2d||null);b12RestoreShapes(backup.shapes2d||null);b4SetPubHidden(backup.hidden)}
 catch(_){tell(language==='en'?'Restore failed':'Palautus epäonnistui');return}
 tell(language==='en'?'Previous 2D drawing restored':'Edellinen 2D-piirros palautettu');
}
const b4Clear2D=document.createElement('button');b4Clear2D.id='b4-clear-2d';b4Clear2D.type='button';
b4Clear2D.textContent=language==='en'?'Clean 2D canvas':'Puhdista 2D-kangas';
b4Clear2D.addEventListener('click',b4CleanTwo);
$('erase').after(b4Clear2D);
const b4RecoveryRow=document.createElement('div');b4RecoveryRow.className='sheet-row';
const b4Restore2D=document.createElement('button');b4Restore2D.id='b4-restore-2d';b4Restore2D.type='button';
b4Restore2D.textContent=language==='en'?'Restore 2D drawing':'Palauta 2D-piirros';
b4Restore2D.addEventListener('click',b4RestoreTwo);
const b4Show2D=document.createElement('button');b4Show2D.id='b4-show2d';b4Show2D.type='button';
b4Show2D.textContent=language==='en'?'Show saved drawings':'Näytä tallennetut';
b4Show2D.addEventListener('click',()=>{b4SetPubHidden(false);tell(language==='en'?'Saved drawings visible':'Tallennetut piirrokset näkyvät taas')});
b4RecoveryRow.append(b4Restore2D,b4Show2D);
$('erase').parentElement.after(b4RecoveryRow);
b4SetPubHidden(b4HidePublished);

window.AstralChalkboard02BO=Object.freeze({getDraft:()=>strokes.map(seg=>seg.slice()),restoreDraft:(data)=>{if(!Array.isArray(data)||data.length>4000)throw Error('Invalid 2D draft');const validated=data.map(seg=>{if(!Array.isArray(seg)||seg.length!==5||!seg.every(Number.isFinite))throw Error('Invalid segment');if(seg[0]<0||seg[0]>480||seg[2]<0||seg[2]>480||seg[1]<0||seg[1]>210||seg[3]<0||seg[3]>210||seg[4]<=0||seg[4]>10)throw Error('Invalid bounds');return seg.slice()});strokes=[];draft.replaceChildren();for(const seg of validated){strokes.push(seg);const [x1,y1,x2,y2,width]=seg;const path=Math.hypot(x1-x2,y1-y2)<.1?'M'+x1+' '+y1+'l.15 .15':'M'+x1+' '+y1+'L'+x2+' '+y2;addSvg('path',{d:path,stroke:'#ffe36a','stroke-width':width,'vector-effect':'non-scaling-stroke'},draft)}ongoing=null;activePointer=null;b9OnRestoreDraft();b12RestoreShapes(null);b13c7Rebuild();b13c8RestoreBridge(null);b10Cancel();updatePublish();return strokes.length},getState:()=>({loaded,writesEnabled,entries:entries.length,draftSegments:strokes.length,mode,drawMode,practice,practicePosition,gyroEvents:gyroEventCount,calibrated:!!baseline,sensitivityX:gyroSensitivityX,sensitivityY:gyroSensitivityY,gyroPoint:{...gyroPoint},zoom:+(480/view.w).toFixed(2),ownerKeyInSource:false}),calibrate:calibrateGyro,aimTest:()=>evaluatePractice(),renderHistory,resetZoom});

/* D16ZJ — paikallinen tallennus, ei palvelinkutsuja eikä yhteistä julkaisemista. */
const D16ZJ_HISTORY='astral.liitutaulu.local-history.v1';
const D16ZJ_DRAFT='astral.liitutaulu.local-draft.v1';
const d16zjNotice=(fi,en)=>tell(language==='en'?en:fi);
function d16zjHistory(){
 const raw=localStorage.getItem(D16ZJ_HISTORY);
 if(!raw)return [];
 const parsed=JSON.parse(raw);
 if(parsed?.version!==1||!Array.isArray(parsed.entries)||parsed.entries.length>250)
  throw Error('Invalid local journal — kept untouched');
 return parsed.entries;
}
function d16zjIndex(year){
 const data=d16zjHistory().filter(e=>typeof e.day==='string'&&e.day.slice(0,4)===String(year));
 return{writesEnabled:true,storageReady:true,today:today(),days:[...new Set(data.map(x=>x.day))].sort()};
}
function d16zjDay(year,day){
 return{entries:d16zjHistory().filter(e=>e.day===day&&day.slice(0,4)===String(year))
  .map(e=>({segments:e.segments,message:e.message,at:e.at}))};
}
function d16zjSave(){
 const segs=strokes.map(s=>s.slice()),message=$('note-input').value.trim();
 if(!segs.length&&!message)return{ok:false,reason:'empty'};
 try{
  const old=d16zjHistory();
  if(old.length>=250)throw Error('history-full');
  const next=old.concat([{day:today(),at:new Date().toISOString(),segments:segs,message}]);
  const raw=JSON.stringify({version:1,entries:next});
  if(raw.length>2700000)throw Error('storage-full');
  localStorage.setItem(D16ZJ_HISTORY,raw);
  strokes=[];draft.replaceChildren();
  b9ClearGraph();b12ClearShapes();$('note-input').value='';
  d16zjSaveDraft();
  refresh();d16zjNotice('Tallennettu tähän laitteeseen.','Saved on this device.');
  return{ok:true,entries:next.length};
 }catch(e){
  d16zjNotice('Tallennus ei onnistunut. Piirrosta ei poistettu. Voit tehdä JSON-varmuuskopion.',
   'Could not save locally. The drawing was kept. You can export a JSON backup.');
  return{ok:false,reason:'storage-unavailable'};
 }
}
function d16zjSaveDraft(){
 try{
  const packet=d16zhPacket();
  const body=JSON.stringify({version:1,packet});
  if(body.length>1900000)throw Error('large-draft');
  localStorage.setItem(D16ZJ_DRAFT,body);
  return true;
 }catch(_){return false}
}
let d16zjPending=0;
function d16zjScheduleDraft(){
 clearTimeout(d16zjPending);
 d16zjPending=setTimeout(d16zjSaveDraft,250);
}
const d16zjStorageStatus=()=>{
 try{const parsed=JSON.parse(localStorage.getItem(D16ZJ_DRAFT)||'null');return !!parsed&&parsed.version===1}
 catch(_){return false}
};
function d16zjRestoreOnOpen(){
 let data=null;
 try{
  const v=JSON.parse(localStorage.getItem(D16ZJ_DRAFT)||'null');
  if(v?.version===1)data=d16ziValidate(v.packet);
 }catch(_){}
 if(data){
  try{
   window.AstralChalkboard02BO.restoreDraft(data.segments);
   $('note-input').value=data.note;
   if(data.magnet2d)b9RestoreGraph(data.magnet2d);
   if(data.shapes2d)b12RestoreShapes(data.shapes2d);
   if(data.anchors2d)b12bRestore(data.anchors2d);
   b13c7Rebuild(data.geometry2d);
  }catch(_){
   d16zjNotice('Paikallisen luonnoksen avaaminen epäonnistui. Varmuuskopio säilyi.',
       'Local draft could not be opened. The backup was preserved.');
  }
 }
}
window.AstralLocalBoardD16ZJ=Object.freeze({
 version:'D16ZJ',index:d16zjIndex,day:d16zjDay,
 save:d16zjSave,saveDraft:d16zjSaveDraft,status:()=>({
  localOnly:true,draftExists:d16zjStorageStatus(),
  historyCount:(()=>{try{return d16zjHistory().length}catch(_){return null}})()
 })
});
$('publish').textContent=language==='en'?'Save on device':'Tallenna laitteelle';
$('publish').onclick=d16zjSave;
$('refresh').textContent=language==='en'?'Local history':'Laitteen historia';
$('history-title').textContent=language==='en'?'Saved on this device':'Laitteelle tallennetut';
$('sheet-title').textContent=language==='en'?'Private device chalkboard':'Laitteen yksityinen liitutaulu';
$('sheet-help').textContent=language==='en'?
 'Drawings stay only in this browser on this device. Export JSON before clearing browser data.':
 'Piirrokset säilyvät vain tällä laitteella tässä selaimessa. Vie JSON-varmuuskopio ennen selaintietojen tyhjentämistä.';
$('privacy').textContent=language==='en'?
 'Local-only • no network storage • export JSON for backup':
 'Vain paikallinen • ei verkkotallennusta • JSON-varmuuskopio';
if(typeof b6Dialog!=='undefined')b6Dialog.close?.();
d16zjRestoreOnOpen();
$('note-input').addEventListener('input',d16zjScheduleDraft);
new MutationObserver(d16zjScheduleDraft).observe(draft,{childList:true,subtree:false});
window.addEventListener('pagehide',()=>{clearTimeout(d16zjPending);d16zjSaveDraft()});

setView();setMode('finger');refresh();
b13c7Rebuild();
})();
