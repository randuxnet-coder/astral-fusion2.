import {peekTransfer,acknowledgeImported} from './transport.mjs';
(()=>{
 'use strict';
 const param=new URLSearchParams(location.search).get('astral-transfer');
 if(!param)return;
 function mount(){
  const panel=document.createElement('section');panel.id='cp-r2-inbox';
  panel.style.cssText='position:fixed;z-index:20000;left:8px;right:8px;top:8px;max-width:460px;background:#0c2937;color:white;border:1px solid #68cddd;border-radius:10px;padding:11px;font:13px system-ui';
  const message=document.createElement('div');message.setAttribute('role','status');
  const importButton=document.createElement('button');importButton.type='button';importButton.textContent='Luo muokattava 3D-kopio';
  const exportButton=document.createElement('button');exportButton.type='button';exportButton.textContent='Tallenna JSON-varakopio';
  const closeButton=document.createElement('button');closeButton.type='button';closeButton.textContent='Sulje ilmoitus';
  for(const b of [importButton,exportButton,closeButton])b.style.cssText='margin:6px 6px 0 0;min-height:40px;padding:5px;border:1px solid #6acddd;border-radius:6px;color:#fff;background:#17495b';
  panel.append(message,importButton,exportButton,closeButton);document.body.append(panel);
  let payload;
  try{
   payload=peekTransfer({storage:sessionStorage,ticketId:param});
   message.textContent='Reaktorin 3D-kopio vastaanotettu: '+payload.opened.source.partId+'. Alkuperäinen huoltopaikka pysyy varattuna.';
  }catch(e){message.textContent='Siirtoa ei voitu vastaanottaa: '+String(e.message||e);importButton.disabled=true;exportButton.disabled=true;return;}
  // Existing 3D editor must explicitly provide an import hook; never create a second canvas.
  importButton.addEventListener('click',()=>{
   const hook=window.AstralCPR2XYZImporter;
   if(!hook || typeof hook.importEditableMesh!=='function'){
    message.textContent='Muokattavan XYZ-mallin liitin ei vielä ole käytettävissä. JSON-varakopio on tallennettavissa.';
    return;
   }
   try{
    const receipt=hook.importEditableMesh({schema:payload.transfer.schema,
      ticketId:payload.opened.ticketId,component:structuredClone(payload.opened.draft),
      coordinateSystem:'xyz',editable:true,installAllowed:false});
    if(!receipt || receipt.ok!==true)throw Error(receipt?.reason||'IMPORT_NOT_CONFIRMED');
    acknowledgeImported({storage:sessionStorage,ticketId:param});
    // CP_R2J_ACK_TO_REACTOR — only after successful B6 import + copied-store acknowledgement.
    // Same-origin restricted postMessage; never call installation or mutate reactor.
    try{window.opener?.postMessage({schema:'astral.cp-r2.import-ack.v1',ticketId:param},location.origin);}
    catch(e){console.warn('CP_R2J_ACK_OPTIONAL',String(e?.message||e));}
    // CP-R2h: select the imported object using the EXISTING B6 editing tool.
    // This only changes UI selection; the read-only reactor part and slot are untouched.
    let selected=false;
    const editor=window.AstralB6Editor;
    if(receipt.ids?.length&&editor?.setEditing&&editor?.select){
     try{editor.setEditing(true);selected=editor.select(receipt.ids[0],false)===receipt.ids[0];}
     catch(e){console.warn('CP_R2H_SELECT_OPTIONAL',String(e?.message||e));}
    }
    message.textContent=selected?
     '3D-kopio vastaanotettu ja valittu muokattavaksi. Laajenna Muokkaa-paneeli (+). Alkuperäinen reaktorin osa jäi huoltoon.':
     '3D-kopio lisätty. Valitse osa Muokkaa-työkalulla. Alkuperäinen reaktorin osa jäi huoltoon.';
    // CP-R3a/b: preserve the verified original transfer only in this editor tab's memory.
    document.dispatchEvent(new CustomEvent('astral:cp-r3-editor-imported',{detail:{ticketId:param,
      transfer:structuredClone(payload.transfer),ids:receipt.ids.slice()}}));
    importButton.disabled=true;
   }catch(e){message.textContent='Tuonti keskeytyi: '+String(e.message||e);}
  });
  exportButton.addEventListener('click',()=>{
   const json=JSON.stringify(payload.transfer,null,2)+'\n';
   const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));
   const a=document.createElement('a');a.href=url;
   a.download='astral-cp209-'+payload.opened.source.partId+'.json';a.click();
   setTimeout(()=>URL.revokeObjectURL(url),2000);
  });
  closeButton.addEventListener('click',()=>panel.remove());
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
