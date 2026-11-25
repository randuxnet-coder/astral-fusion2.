import {prepareTransfer,stageTransfer,STORAGE_KEY} from './transport.mjs';
(()=>{
 'use strict';
 function mount(){
  const service=document.getElementById('cp209-service-window');
  const install=document.getElementById('cp209-install');
  if(!service || !install || document.getElementById('cp-r2-export-part'))return;
  const btn=document.createElement('button');btn.id='cp-r2-export-part';btn.type='button';
  btn.textContent='Siirrä kopio liitutaululle';
  btn.style.cssText='min-height:38px;padding:6px 9px;border:1px solid #6acadd;border-radius:7px;background:#134e65;color:#fff;touch-action:manipulation';
  btn.title='Alkuperäinen osa jää huoltoon. Ei palauta eikä asenna osaa.';
  const note=document.createElement('span');note.id='cp-r2-export-message';
  note.setAttribute('role','status');note.style.cssText='font:12px system-ui;color:#d1f7ff';
  install.after(btn,note);
  const statusUnavailable='Huollon tilatietoa ei saatu. Siirto estetty; alkuperäinen osa säilyy huollossa.';
  function refresh(){
   try{
    const s=window.AstralCP209Maintenance?.getStatus?.();
    btn.disabled=!(s?.count===1 && s?.slot && s?.active &&
      typeof window.AstralCP209Maintenance?.readDetachedPart==='function');
    if(note.textContent===statusUnavailable)note.textContent='';
   }catch(_){
    // Optional transfer UI must fail closed, without propagating a status-read error.
    btn.disabled=true;
    note.textContent=statusUnavailable;
   }
  }
  btn.addEventListener('click',()=>{
   try{
    const uuid=globalThis.crypto?.randomUUID?.();
    if(!uuid)throw Error('Turvallinen siirtotunnus ei ole käytettävissä');
    const maintenance=window.AstralCP209Maintenance;
    const transfer=prepareTransfer({maintenance,ticketId:'cp209:'+uuid});
    const saved=stageTransfer({transfer,storage:sessionStorage});

    // CP_R2I_KEEP_REACTOR_TAB — original CP209 slot exists only in the live reactor document.
    // A same-tab navigation would silently discard the detached service slot.
    const url='/suunnittelupoyta/?astralB2=1&astralB3=1&astralB4=1&astralB5=1&astralB6=1&astral-transfer='+encodeURIComponent(saved.ticketId);
    let plannerTab=null;
    // CP_R2J_ACK_FROM_PLANNER — use both sender WindowProxy and exact ticket.
    // Cloned sessionStorage is independent: the planner cannot clear source tab storage directly.
    const onImported=(event)=>{
     if(event.origin!==location.origin||event.source!==plannerTab||
        event.data?.schema!=='astral.cp-r2.import-ack.v1'||event.data?.ticketId!==saved.ticketId)return;
     try{const pending=JSON.parse(sessionStorage.getItem(STORAGE_KEY)||'null');
       if(pending?.ticketId!==saved.ticketId)return;
       sessionStorage.removeItem(STORAGE_KEY);
       note.textContent='3D-kopion vastaanotto vahvistettu. Alkuperäinen osa on edelleen huollossa tässä reaktorivälilehdessä.';
       window.removeEventListener('message',onImported);
     }catch(e){note.textContent='Kuittaus vastaanotettu, mutta siirtotietueen tarkistus epäonnistui: '+String(e?.message||e);}
    };
    window.addEventListener('message',onImported);
    try{plannerTab=window.open(url,'_blank');}catch(_){plannerTab=null;}
    if(!plannerTab){
      window.removeEventListener('message',onImported);
      // Discard only this click's staged ticket; do not disturb the reactor or a prior ticket.
      try{const pending=JSON.parse(sessionStorage.getItem(STORAGE_KEY)||'null');
       if(pending?.ticketId===saved.ticketId)sessionStorage.removeItem(STORAGE_KEY);}catch(_){ /* retained source stays in reactor */ }
      throw Error('Uuden välilehden avaus estettiin. Salli ponnahdusikkuna ja yritä uudelleen; reaktoriosa pysyy huollossa.');
    }
    // The new same-origin tab receives a clone of this tab's sessionStorage.
    // Do not use noopener here: it prevents the cloned transfer used by this protocol.
    note.textContent='3D-kopio avattiin uuteen välilehteen. Pidä tämä reaktorivälilehti auki: huoltopaikka on muistissa vain täällä.';
   }catch(e){note.textContent='Siirto estetty: '+String(e?.message||e);}
  });
  window.addEventListener('astral-cp209-service-state',refresh);
  refresh();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
