(()=>{
 'use strict';
 const Q=new URLSearchParams(location.search),KEY='astral.home.scene.v2';
 const allowed=new Set(['taikurintalo','ufo-nouto']);
 let saved=null;try{saved=JSON.parse(sessionStorage.getItem(KEY)||'null')}catch(_){}
 const request=Q.get('astralAloitus'),fresh=allowed.has(request);
 const valid=!!saved&&allowed.has(saved.kind)&&Number.isFinite(saved.at)&&Date.now()-saved.at<600000;
 const kind=fresh?request:valid?saved.kind:null;
 if(!kind)return;
 let phase=fresh?'start':valid?(saved.phase||'start'):'start';
 const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const until=async(fn,ms)=>{const end=Date.now()+ms;while(Date.now()<end){try{const r=fn();if(r)return r}catch(_){}await delay(180)}return null};
 const save=p=>{phase=p;try{sessionStorage.setItem(KEY,JSON.stringify({kind,phase:p,at:Date.now()}))}catch(_){}};
 const finish=()=>{try{sessionStorage.removeItem(KEY)}catch(_){}};
 let panel=null,msg=null,retry=null,detail=null,running=false;
 function ensurePanel(){
  if(panel)return;
  panel=document.createElement('div');panel.id='astral-home-scene-status';
  panel.style.cssText='position:fixed;z-index:99999;top:calc(env(safe-area-inset-top) + 9px);left:8px;right:8px;max-width:630px;margin:auto;padding:12px;border:2px solid #f0c476;background:#082a3cf2;color:#fff;border-radius:12px;font:13px/1.45 system-ui;box-shadow:0 7px 25px #0008;max-height:40vh;overflow:auto';
  msg=document.createElement('div');msg.setAttribute('role','status');msg.setAttribute('aria-live','polite');
  detail=document.createElement('small');detail.style.cssText='display:block;margin:5px 0 8px;opacity:.85';
  retry=document.createElement('button');retry.textContent='Yritä uudelleen';retry.hidden=true;
  retry.style.cssText='min-height:38px;margin-right:8px;padding:6px 10px;background:#24587a;color:white;border:1px solid #9de0fc;border-radius:7px';
  retry.onclick=()=>{retry.hidden=true;run()};
  const copy=document.createElement('button');copy.textContent='Kopioi vikaraportti';copy.style.cssText=retry.style.cssText;
  copy.onclick=async()=>{let d=window.AstralR2Diagnostics?.report?.()||'Ei diagnostiikkaa';try{await navigator.clipboard.writeText(d);copy.textContent='Kopioitu'}catch(_){detail.textContent=d}};
  const back=document.createElement('a');back.href='/';back.textContent='Etusivu';back.style.cssText='color:#cdeaff;margin-left:9px';
  panel.append(msg,detail,retry,copy,back);document.body.append(panel);
 }
 function say(x){ensurePanel();msg.textContent=x;detail.textContent='ASTRAL R2 · '+kind+' · '+phase}
 function fail(x){finish();say('KÄYNNISTYSVIRHE: '+x);retry.hidden=false;detail.textContent=window.AstralR2Diagnostics?.report?.()||'Tarkemmat tiedot puuttuvat';detail.style.whiteSpace='pre-wrap'}
 function done(x){finish();say(x);setTimeout(()=>panel?.remove(),8500)}
 async function ensure3d(){
  let b=await until(()=>window.AstralBoard3D?.getStatus?.()&&window.AstralBoard3D,21000);
  if(!b)throw Error('02CZ 3D-moottori ei rekisteröitynyt');
  if(!b.getStatus().active){const btn=await until(()=>document.getElementById('board-3d-toggle'),9000);if(!btn)throw Error('3D-painiketta ei luotu');btn.click();}
  let s=await until(()=>{let x=b.getStatus();return x?.active&&x?.renderer&&x.renderer!=='none'?x:null},17000);
  if(!s)throw Error('3D-tila tai piirtoalusta ei aktivoitunut');
  return s;
 }
 async function loadUfo(){
  if(window.AstralUfoD17A?.completeShow)return true;
  const loaded=await new Promise(resolve=>{const s=document.createElement('script');s.src='/liitutaulu/ufo-d17a.js?v=D17U2-R6';s.onload=()=>resolve(true);s.onerror=()=>resolve(false);document.head.append(s)});
  return loaded&&!!await until(()=>window.AstralUfoD17A?.completeShow,8000);
 }
 async function run(){
  if(running)return;running=true;
  try{
   say('Vaihe 1/3: tarkistetaan alkuperäinen 3D-työtila…');
   const s=await ensure3d();say('3D-työtila valmis ('+s.renderer+').');
   const starter=await until(()=>window.AstralWizardStarterD16K?.complete&&window.AstralWizardStarterD16K,13000);
   if(!starter)throw Error('Taikuritalon D16K-rakennin ei latautunut');
   if(kind==='taikurintalo'){
    if(phase==='start'){
     say('Vaihe 2/3: tallennetaan entinen työ ja käynnistetään uusi taloprojekti…');
     save('build');
     const ok=starter.startNew()===true;
     if(!ok)throw Error('Taloprojektin aloitus peruttiin tai epäonnistui');
     say('Ladataan uusi 3D-työpöytä…');return;
    }
    say('Vaihe 3/3: odotetaan talon natiivin rakennusprosessin valmistumista…');
    await delay(1800);
    let initial=starter.status?.();
    if(!initial?.running&&!initial?.last){
     say('Automaattista rakennusta ei havaittu; käynnistetään rakennus kerran…');
     await starter.complete();
    }
    let last=await until(()=>starter.status?.()?.last,50000);
    if(!last)throw Error('Talon rakennuksen valmistumisilmoitusta ei tullut');
    if(!last.ok)throw Error('Talon rakentaminen jäi kesken: '+String(last.reason||last.errors?.join(', ')||'tarkista 3D-työtila'));
    done('Taikuritalo avattu muokattavaan 3D-tilaan.');return;
   }
   say('Vaihe 2/3: tarkistetaan UFO:n 3D-riippuvuudet…');
   if(!window.AstralUfoTransportD17D)throw Error('UFO:n kuljetusmoduuli D17D puuttuu: toiminto ei voi käynnistyä ennen moduulin palautusta');
   if(!await loadUfo())throw Error('UFO:n D17S-moduuli ei latautunut');
   say('Vaihe 3/3: käynnistetään UFO:n koko esitys…');
   const result=await window.AstralUfoD17A.completeShow();
   if(result===false||result?.ok===false)throw Error('UFO:n esitys ei käynnistynyt: '+String(result?.reason||result?.message||document.getElementById('astral-ufo-status-d17a')?.textContent||'tuntematon virhe'));
   done('UFO:n noutoesitys on käynnistetty 3D-tilassa.');
  }catch(e){fail(String(e?.message||e))}
  finally{running=false}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run,{once:true});else run();
})();