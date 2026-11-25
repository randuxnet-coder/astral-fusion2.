/** CP-R3a/b: one logical maintenance unit, editable per original B6 object.
 * Sends an uninstalled return request exclusively to its opener on the same origin.
 */
import {inspectServiceGroup,makeEditedReturn} from './roundtrip-core.mjs';
import {createRelay} from '../cp-r3j/return-relay.mjs';
import {makeReturnFile} from '../cp-r3k/return-file.mjs';
(()=>{'use strict';
 const transferTicket=new URLSearchParams(location.search).get('astral-transfer');
 if(!transferTicket)return;
 let active=null,revision=0,lastSent=0,waiting=false,lastRequest=null,relay=null;
 // CP_R3E_ACK_GATED_CLOSE: close ONLY after positive service acknowledgement.
 function mount(){
  if(document.getElementById('cp-r3-return-bar'))return;
  const box=document.createElement('section');box.id='cp-r3-return-bar';
  box.style.cssText='position:fixed;z-index:19999;left:10px;right:10px;bottom:116px;max-width:570px;max-height:calc(100dvh - 290px);overflow-y:auto;border:1px solid #77c7bc;border-radius:10px;padding:9px;background:#092c32ef;color:#f1ffff;font:12px/1.4 system-ui;display:none';
  box.setAttribute('role','region');box.setAttribute('aria-label','Huoltopalautus');
  const caption=document.createElement('div');caption.id='cp-r3-group-label';caption.style.cssText='font-weight:700;margin-bottom:7px';
  const btn=document.createElement('button');btn.type='button';btn.id='cp-r3-return-button';btn.textContent='Palauta muokattu kokonaisuus huoltoon';
  btn.style.cssText='background:#1b615d;color:white;border:1px solid #97f1d8;border-radius:8px;min-height:44px;padding:8px 11px;width:100%;font:600 13px system-ui';
  const status=document.createElement('div');status.id='cp-r3-return-status';status.setAttribute('role','status');status.style.marginTop='6px';
  const back=document.createElement('button');back.type='button';back.id='cp-r3-return-focus';back.textContent='Palaa reaktorin huoltoon';
  back.style.cssText='display:none;margin-top:8px;min-height:44px;background:#17545a;border:1px solid #9cd4ca;color:#fff;border-radius:7px;padding:7px 11px';
  back.onclick=()=>{try{
   if(lastRequest&&waiting){
    try{window.opener?.postMessage?.(lastRequest,location.origin)}catch(_){}
    try{if(window.parent!==window)window.parent.postMessage(lastRequest,location.origin)}catch(_){}
    try{relay?.publish('return',lastRequest)}catch(_){}
   }
   if(window.opener&&!window.opener.closed)window.opener.focus?.();
   else show('Vaihda takaisin alkuperäiseen reaktorivälilehteen selaimen välilehtivalitsimella. Älä avaa uutta reaktorin sivua.');
  }catch(e){show('Paluun tarkistus epäonnistui: '+String(e.message||e));}};
  // CP-R3k: explicit transport independent of browser tab partitioning.
  // File download is not a cloud upload and never installs a source component.
  const fileButton=document.createElement('button');fileButton.type='button';
  fileButton.id='cp-r3k-save-return';fileButton.textContent='Tallenna huoltopalautus tiedostona';
  fileButton.style.cssText='display:none;margin-top:8px;min-height:44px;background:#17545a;border:1px solid #9cd4ca;color:#fff;border-radius:7px;padding:7px 11px';
  fileButton.onclick=()=>{
   try{
    if(!active)throw Error('Huollettavaa osaa ei ole tuotu tähän suunnittelupöytään.');
    if(!lastRequest){
      const current=window.AstralB2Bridge?.exportProject?.();
      if(!current)throw Error('3D-projekti puuttuu.');
      revision++;lastSent=revision;
      lastRequest={...makeEditedReturn({transfer:active.transfer,project:current,importedIds:active.ids}),revision};
    }
    const contents=makeReturnFile({request:lastRequest,revision:lastRequest.revision});
    const blob=new Blob([contents],{type:'application/json'});
    const url=URL.createObjectURL(blob),anchor=document.createElement('a');
    anchor.href=url;anchor.download='Astral_'+String(lastRequest.origin.partId).replace(/[^a-zA-Z0-9_-]/g,'_')+'_huoltopalautus.json';
    document.body.append(anchor);anchor.click();anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
    show('Huoltopalautus tallennettu laitteelle. Siirry ALKUPERÄISEEN reaktorivälilehteen ja valitse siellä Tuo huoltopalautus tiedostosta. Älä avaa uutta reaktoria.');
    back.style.display='inline-block';
   }catch(e){show('Tiedostopalautus estetty: '+String(e?.message||e));}
  };
  const minimize=document.createElement('button');minimize.type='button';minimize.textContent='Piilota';minimize.style.cssText='padding:6px 10px;border:1px solid #77c7bc;border-radius:6px;background:#143d46;color:white;margin-top:7px';
  const reopen=document.createElement('button');reopen.type='button';reopen.id='cp-r3-return-open';reopen.textContent='Huoltopalautus';
  reopen.style.cssText='position:fixed;right:12px;top:min(280px,31dvh);bottom:auto;z-index:19998;border:1px solid #77c7bc;border-radius:22px;background:#123a47;color:white;min-height:44px;padding:7px 12px;font:600 12px system-ui;display:none';
  // CP-R3k: only one usable editor control layer at once. Collapsed return
  // leaves native B6 usable; expanded return makes underlying edit controls inert.
  let b6Old=null;
  function setReturnPanel(open){
   const b6=document.getElementById('astral-b6-panel');
   if(open){
    if(b6&&!b6Old){b6Old={el:b6,inert:b6.inert,aria:b6.getAttribute('aria-hidden'),visibility:b6.style.visibility};
      b6.inert=true;b6.setAttribute('aria-hidden','true');b6.style.visibility='hidden';}
    box.style.display='block';reopen.style.display='none';
   }else{
    box.style.display='none';reopen.style.display='block';
    if(b6Old){const {el,inert,aria,visibility}=b6Old;el.inert=inert;
      if(aria===null)el.removeAttribute('aria-hidden');else el.setAttribute('aria-hidden',aria);
      el.style.visibility=visibility;b6Old=null;}
   }
   reopen.setAttribute('aria-expanded',String(open));
  }
  minimize.onclick=()=>setReturnPanel(false);
  reopen.onclick=()=>setReturnPanel(true);
  function show(t){status.textContent=t;}
  btn.onclick=()=>{
   try{
    if(waiting){back.style.display='inline-block';if(lastRequest){
     try{window.opener?.postMessage?.(lastRequest,location.origin)}catch(_){}
    try{if(window.parent!==window)window.parent.postMessage(lastRequest,location.origin)}catch(_){}
     try{relay?.publish('return',lastRequest)}catch(_){}
    }return;}
    if(!active)throw Error('Muokattava reaktoriosa puuttuu.');
    const current=window.AstralB2Bridge?.exportProject?.();if(!current)throw Error('3D-muokkausprojekti puuttuu.');
    const request=makeEditedReturn({transfer:active.transfer,project:current,importedIds:active.ids});
    const group=inspectServiceGroup({transfer:active.transfer,project:current,importedIds:active.ids});
    revision++;
    lastSent=revision;lastRequest={...request,revision};waiting=true;btn.disabled=true;back.style.display='inline-block';
    // CP_R3J_OPENERLESS_EDITOR: direct opener messages plus same-origin relay/mailbox.
    const imported={schema:'astral.cp-r2.import-ack.v1',ticketId:active.transfer.ticketId};
    let delivered=false;
    try{window.opener?.postMessage?.(imported,location.origin);
      window.opener?.postMessage?.(lastRequest,location.origin);delivered=!!window.opener;}catch(_){}
    // CP_R4C_DIRECT_PARENT_RETURN: same-tab editor does not depend on localStorage or window.opener.
    try{if(window.parent!==window){window.parent.postMessage(imported,location.origin);window.parent.postMessage(lastRequest,location.origin);delivered=true;}}catch(_){}
    try{relay?.publish('import',imported);relay?.publish('return',lastRequest);delivered=true;}catch(_){}
    if(!delivered){waiting=false;btn.disabled=false;throw Error('Välilehtien välinen yhteys ei ole käytettävissä. Kopio säilyi.');}
    show('Palautetaan '+group.parts+' osaverkkoa huoltoon. Siirry alkuperäiseen reaktorivälilehteen, jos kuittaus ei tule heti.');
    try{window.opener?.focus?.();}catch(_){}
    setTimeout(()=>{if(waiting&&lastSent===revision){waiting=false;btn.disabled=false;show('Huolto ei kuitannut välilehtiviestiä. Avaa alkuperäinen reaktorivälilehti ja kokeile uudelleen tai tallenna huoltopalautus tiedostona. Kopio säilyy täällä.');}},7500);
   }catch(e){show('Palautus estetty: '+String(e.message||e));}
  };
  const onAck=data=>{
   if(!active||data?.schema!=='astral.maintenance.return-ack.v1'||
     data.ticketId!==active.transfer.ticketId||data.revision!==lastSent)return;
   waiting=false;btn.disabled=false;
   if(!data.accepted){show('Reaktorin huolto hylkäsi palautuksen: '+String(data.reason||'tarkistus epäonnistui'));return;}
   // CP_R3J_ACK_GATED_CLOSE: only the ORIGINAL live CP209 can accept a return.
   try{relay?.clear('return')}catch(_){}
   lastRequest=null;back.style.display='none';
   show('Muokattu kokonaisuus hyväksytty huoltoon. Palataan reaktorin huoltoikkunaan.');
   try{window.opener?.focus?.();}catch(_){}
   if(window.parent===window)try{window.close();}catch(_){}
   if(window.parent!==window){show('Palautus hyväksytty. Reaktorin huoltonäkymä avautuu automaattisesti.');}
   else if(!window.closed){back.style.display='inline-block';show('Palautus hyväksyttiin. Sulje tämä välilehti tai vaihda alkuperäiseen reaktorivälilehteen.');}
  };
  window.addEventListener('message',event=>{
   if(event.origin===location.origin&&(event.source===window.opener||
       (window.parent!==window&&event.source===window.parent)))onAck(event.data);
  });
  try{relay=createRelay(transferTicket,(type,payload)=>{if(type==='ack')onAck(payload)});}catch(e){show('Välilehtien rinnakkaisyhteys ei latautunut: '+String(e.message||e))}
  // If the return ACK arrived while Android suspended this tab, read it on focus.
  window.addEventListener('focus',()=>relay?.poll());
  document.addEventListener('astral:cp-r3-editor-imported',event=>{
   const d=event.detail;
   if(!d||d.ticketId!==transferTicket||!Array.isArray(d.ids)||!d.ids.length)return;
   active={transfer:d.transfer,ids:d.ids.slice()};
   // Import ACK may be lost in an embedded browser. Re-send via the same-origin relay.
   try{relay?.publish('import',{schema:'astral.cp-r2.import-ack.v1',ticketId:active.transfer.ticketId});}catch(_){}
   try{if(window.parent!==window)window.parent.postMessage({schema:'astral.cp-r2.import-ack.v1',ticketId:active.transfer.ticketId},location.origin);}catch(_){}
   try{const g=inspectServiceGroup({transfer:active.transfer,project:window.AstralB2Bridge.exportProject(),importedIds:active.ids});
    caption.textContent='Huollettava osa: '+g.partId+' · '+g.parts+' muokattavaa 3D-osaverkkoa';
    show('Muokkaa ensin 3D-kokonaisuutta turvallisessa yhteistilassa. Avaa Huoltopalautus, kun haluat palauttaa osan.');setReturnPanel(false);
    fileButton.style.display='inline-block';
   }catch(e){caption.textContent='Huoltopalautus ei ole valmis';show('Mallikokonaisuuden tarkistus estetty: '+String(e.message||e));setReturnPanel(true);btn.disabled=true;}
  });
  box.append(caption,btn,status,back,fileButton,minimize);document.body.append(box,reopen);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();