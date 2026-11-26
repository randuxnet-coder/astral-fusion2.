(()=>{'use strict';
 const root=document.getElementById('astral-showcase');if(!root)return;
 if(window.AstralShowcase?.active)return;
 const fi=new URLSearchParams(location.search).get('lang')!=='en';
 const tr=(a,b)=>fi?a:b;
 let frame=null,host=null,name=null,check=null,timer=null,generation=0,activeLease=null;
 function memoryLease(){
  let alive=true;
  const store=()=>{
   const data=new Map();let size=0;
   const api=Object.freeze({
    length:()=>alive?data.size:0,key:i=>alive?[...data.keys()][i]??null:null,
    getItem:k=>alive?data.get(String(k))??null:null,
    setItem(k,v){if(!alive)return;k=String(k);v=String(v);const next=size+(data.has(k)?0:k.length)+v.length-(data.get(k)?.length||0);if(next>6_000_000)throw new DOMException('Esikatselun muistiraja','QuotaExceededError');data.set(k,v);size=next;},
    removeItem(k){if(!alive)return;k=String(k);if(data.has(k)){size-=k.length+data.get(k).length;data.delete(k);}},
    clear(){data.clear();size=0;}
   });
   return api;
  };
  const local=store(),session=store();
  return {api:Object.freeze({local,session}),revoke(){alive=false;local.clear();session.clear();}};
 }
 window.AstralHomeShowcaseStorage=Object.freeze({acquire:token=>token===name&&activeLease?activeLease.api:null});
 const clear=()=>{clearInterval(check);clearTimeout(timer);check=timer=null;generation++;
  activeLease?.revoke();activeLease=null;name=null;
  const old=frame;frame=null;if(old)old.remove();if(host){host.hidden=true;host.replaceChildren();}host=null;
  root.querySelectorAll('[data-preview]').forEach(b=>{b.setAttribute('aria-expanded','false');b.textContent=b.dataset.label;});
 };
 function start(button){const existing=button.getAttribute('aria-expanded')==='true';clear();if(existing)return;
  const card=button.closest('article'),kind=card.dataset.demo,url=card.dataset.url;host=card.querySelector('.demo-stage');host.hidden=false;
  const status=document.createElement('p');status.className='demo-status';status.setAttribute('role','status');status.textContent=tr('Ladataan Astralin oikeaa esitystä…','Loading Astral’s native demo…');
  const controls=document.createElement('div');controls.className='demo-controls';const restart=document.createElement('button');restart.type='button';restart.textContent=tr('↻ Alusta','↻ Restart');restart.onclick=()=>{clear();start(button);};const close=document.createElement('button');close.type='button';close.textContent=tr('Sulje','Close');close.onclick=clear;controls.append(restart,close);
  name='astral-showcase-'+crypto.randomUUID();activeLease=memoryLease();const f=document.createElement('iframe');frame=f;f.name=name;f.title=card.querySelector('h3').textContent;f.setAttribute('sandbox','allow-scripts allow-same-origin');f.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'; clipboard-write 'none'; fullscreen 'none'");f.referrerPolicy='no-referrer';f.src=url;host.append(status,controls,f);
  button.setAttribute('aria-expanded','true');button.textContent=tr('Sulje esikatselu','Close preview');let started=false;const id=generation;
  function poll(){if(frame!==f||id!==generation)return;try{const w=f.contentWindow;if(!w.AstralShowcase?.active)return;
   if(kind==='landscape'){const dry=w.AstralDrySiteNative02?.status();if(dry?.error){status.textContent=tr('Maaston käynnistys keskeytyi: ','Terrain failed: ')+dry.error;return;}if(!dry?.ready)return;if(!started){started=w.AstralAlfaFlight03?.start()===true;if(!started)return;status.textContent=tr('Maisema valmis – taikuri lentää lohikäärmeellä.','Landscape ready – wizard rides the dragon.');}const flight=w.AstralAlfaFlight03?.status();if(flight?.error){status.textContent=tr('Lento keskeytyi: ','Flight failed: ')+flight.error;clearInterval(check);}else if(flight?.frames>0&&!flight.playing){status.textContent=tr('Esitys päättyi. Katso uudelleen painamalla Alusta.','Demo finished. Select Restart to replay.');clearInterval(check);}return;}
   if(kind==='board'){const b=w.AstralBoard3D?.getStatus?.();if(!b?.active||!b.renderer||b.renderer==='none'||typeof w.astralInsertDragon!=='function')return;if(!started){started=w.astralInsertDragon()===true;if(!started)return;}status.textContent=tr('Muokattava lohikäärmemalli oikeassa XYZ-liitutaulussa.','Editable dragon in the real XYZ board.');clearInterval(check);return;}
   if(kind==='house'||kind==='ufo'){const native=w.document.getElementById('astral-home-scene-status');const msg=native?.innerText||'';if(/KÄYNNISTYSVIRHE/.test(msg)){status.textContent=msg.slice(0,220);clearInterval(check);return;}if(/avattu muokattavaan|noutoesitys on käynnistetty/.test(msg)){status.textContent=tr('Natiivi 3D-esitys käynnissä.','Native 3D demo ready.');clearInterval(check);return;}if(msg)status.textContent=msg.split('\n')[0];return;}
   if(w.document.readyState==='complete'){status.textContent=tr('Esikatselu avattu. Voit kokeilla näkymää.','Preview opened. Explore the view.');clearInterval(check);}
  }catch(_){}}
  check=setInterval(poll,250);timer=setTimeout(()=>{if(frame===f&&status.textContent.startsWith(tr('Ladataan','Loading')))status.textContent=tr('Esikatselu latautuu hitaasti. Voit yrittää uudelleen tai avata työtilan.','Preview is slow. Restart or open the workspace.');},60000);
  f.addEventListener('load',poll);
 }
 for(const b of root.querySelectorAll('[data-preview]')){b.dataset.label=b.textContent;b.onclick=()=>start(b);}
 addEventListener('pagehide',clear);
 window.AstralHomeShowcase=Object.freeze({close:clear,status:()=>({active:!!frame,kind:host?.closest('article')?.dataset.demo||null})});
})();