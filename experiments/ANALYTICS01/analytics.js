(()=>{'use strict';
 // Only public online pages, plus explicitly requested preview smoke tests.
 const host=location.hostname,prod=host==='astral-fusion2-alfa.vercel.app';
 const preview=host.startsWith('astral-fusion2-alfa-')&&host.endsWith('-randuxnet-4977.vercel.app')&&new URLSearchParams(location.search).get('analyticsTest')==='1';
 if(location.protocol!=='https:'||(!prod&&!preview)||window.__astralAnalyticsLoaded||navigator.globalPrivacyControl===true||navigator.doNotTrack==='1')return;
 const allowed=new Set(['/','/aloita/','/aloita/index.html','/reaktori/','/reaktori/index.html','/liitutaulu/','/liitutaulu/index.html','/tarot/','/tarot/index.html','/observatorio/','/observatorio/index.html','/observatorio/en.html']);
 function safe(u){try{const v=new URL(u,location.origin);if(v.origin!==location.origin||!allowed.has(v.pathname))return null;for(const k of v.searchParams.keys())if(/token|key|avain|secret|password|auth|service|huolto|owner|test/i.test(k)&&!(preview&&k==='analyticsTest'))return null;v.search='';v.hash='';return v.href;}catch{return null;}}
 if(!safe(location.href))return;
 try{if(localStorage.getItem('va-disable'))return;}catch{return;}
 // The vendor may include document.referrer. Do not track if a referrer
 // contains parameters or fragments rather than risking their disclosure.
 try{if(document.referrer){const r=new URL(document.referrer);if(r.search||r.hash)return;}}catch{return;}
 window.__astralAnalyticsLoaded=true;
 window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};
 window.va('beforeSend',event=>{try{if(event.type!=='pageview'||localStorage.getItem('va-disable')||navigator.globalPrivacyControl===true||navigator.doNotTrack==='1')return null;const url=safe(event.url);return url?{...event,url}:null;}catch{return null;}});
 const tag=document.createElement('script');tag.defer=true;tag.referrerPolicy='no-referrer';tag.src='/_vercel/insights/script.js';document.head.append(tag);
})();