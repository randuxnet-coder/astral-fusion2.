/** Astral CP-R2k — opt-in, read-only service-transfer test panel.
 * Uses the live CP209 and the existing CP-R2j transfer button; never creates a service slot,
 * never copies a synthetic part and never installs a reactor component.
 */
import {prepareTransfer,MAX_TRANSFER_BYTES} from './transport.mjs';
(()=>{
 'use strict';
 if(new URLSearchParams(location.search).get('cpR2Test')!=='1')return;
 const theme='font:13px/1.45 system-ui,-apple-system,sans-serif;color:#e7f9ff;';
 const panel=document.createElement('section');panel.id='cp-r2-test-panel';panel.setAttribute('aria-label','Huoltosiirron testi');
 panel.style.cssText='position:fixed;z-index:21000;right:8px;bottom:8px;width:min(370px,calc(100vw - 16px));max-height:min(58dvh,400px);overflow:auto;border:1px solid #8cdee9;border-radius:10px;background:#092331;box-shadow:0 4px 24px #0009;padding:10px;'+theme;
 const heading=document.createElement('div');heading.textContent='Huoltosiirron testi · CP-R2k';heading.style.cssText='font-weight:750;margin:0 0 6px';
 const summary=document.createElement('div');summary.id='cp-r2-test-status';summary.setAttribute('role','status');summary.style.cssText='white-space:pre-line;margin:4px 0 7px';
 const detail=document.createElement('div');detail.id='cp-r2-test-result';detail.setAttribute('role','status');detail.style.cssText='white-space:pre-line;color:#c6f7d5;word-break:break-word;margin:6px 0';
 const controls=document.createElement('div');controls.style.cssText='display:flex;gap:5px;flex-wrap:wrap';
 const button=(label,id,handler)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.id=id;b.style.cssText='font:600 12px system-ui;min-height:40px;touch-action:manipulation;background:#166075;color:#fff;border:1px solid #79e1f0;padding:5px 8px;border-radius:7px';b.addEventListener('click',handler);controls.append(b);return b;};
 const status=()=>{let s=null,webgl=null,secure=!!isSecureContext,storageOk=false;
  try{s=window.AstralCP209Maintenance?.getStatus?.()||null;}catch(_){/* report missing */}
  try{webgl=window.AstralMobileRenderBudgetV0248?.getStatus?.()?.webglReady??null;}catch(_){/* optional */}
  try{const key='astral.cp-r2k.storage-probe';sessionStorage.setItem(key,'ok');storageOk=sessionStorage.getItem(key)==='ok';sessionStorage.removeItem(key);}catch(_){storageOk=false;}
  const ready=!!(s?.count===1&&s?.slot&&s?.active&&typeof window.AstralCP209Maintenance?.readDetachedPart==='function');
  return {s,webgl,secure,storageOk,ready};};
 const refresh=()=>{const q=status();let lines=[
  'WebGL: '+(q.webgl===true?'käytössä':q.webgl===false?'ei käytössä':'tilaa ei saatu'),
  'Selaimen turvallinen yhteys: '+(q.secure?'kyllä':'ei'),
  'Istuntotallennus: '+(q.storageOk?'toimii':'ei käytettävissä'),
  'Huoltopaikka: '+(q.s?.slot?'varattu · '+q.s.slot.id:'tyhjä'),
  'Huoltoikkuna: '+(q.s?.active?'auki · '+q.s.active:'kiinni'),
  'Siirto: '+(q.ready?'valmis tarkistettavaksi':'avaa irrotettu osa huoltoon')
 ];summary.textContent=lines.join('\n');
  return q;};
 button('Päivitä tila','cp-r2-test-refresh',()=>{refresh();detail.textContent='Tilanne päivitetty.';});
 button('Tarkista oikea osa','cp-r2-test-verify',()=>{detail.textContent='';const q=refresh();if(!q.ready){detail.textContent='Valitse ensin yksittäinen osa ja avaa se CP209-huoltoon. Osa pysyy paikallaan tässä testissä.';return;}
  try{const ticket='cp209:read-only-test-'+crypto.randomUUID();const transfer=prepareTransfer({maintenance:window.AstralCP209Maintenance,ticketId:ticket});const payload=JSON.stringify(transfer);const bytes=new TextEncoder().encode(payload).byteLength;const parts=transfer.component.mesh.length;const points=transfer.component.mesh.reduce((s,m)=>s+m.points.length,0);const faces=transfer.component.mesh.reduce((s,m)=>s+(m.faces?.length||0),0);
    detail.textContent='Oikea huolto-osa luettu ✓\nOsaverkkoja: '+parts+' · XYZ-pisteitä: '+points+' · kolmioita: '+faces+'\nSiirtokoko: '+bytes+' / '+MAX_TRANSFER_BYTES+' tavua\n'+(bytes<=MAX_TRANSFER_BYTES?'Valmis siirrettäväksi.':'Liian suuri — valitse pienempi osa.');
  }catch(e){detail.textContent='Siirtokelpoisuuden tarkistus epäonnistui: '+String(e?.message||e);}
 });
 button('Siirrä 3D-kopio','cp-r2-test-transfer',()=>{const q=refresh();const original=document.getElementById('cp-r2-export-part');if(!q.ready||!original||original.disabled){detail.textContent='Siirtopainike ei ole vielä käytettävissä. Irrota osa CP209-huoltoon ja yritä uudelleen.';return;}
   // Calling the original CP-R2j button preserves user activation in the current click handler.
   original.click();const note=document.getElementById('cp-r2-export-message');detail.textContent=note?.textContent||'Siirtopyyntö käynnistettiin. Katso uuden välilehden vastaanottopaneeli.';
 });
 const close=button('Piilota','cp-r2-test-hide',()=>{panel.remove();});close.style.background='#294650';
 const guide=document.createElement('div');guide.style.cssText='color:#bddde5;font-size:12px;margin-top:7px';
 guide.textContent='1. Valitse reaktorin Huolto-valikosta yksittäinen pieni 3D-osa (esimerkiksi yksi kela). 2. Irrota huoltoon. 3. Tarkista oikea osa. 4. Siirrä 3D-kopio ja paina uudessa välilehdessä ”Luo muokattava 3D-kopio”. Älä sulje reaktorivälilehteä.';
 panel.append(heading,summary,controls,detail,guide);
 function mount(){if(document.getElementById(panel.id))return;document.body.append(panel);refresh();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 window.addEventListener('astral-cp209-service-state',()=>{if(panel.isConnected)refresh();});
})();