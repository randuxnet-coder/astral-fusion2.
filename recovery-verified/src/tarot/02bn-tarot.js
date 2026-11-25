(()=>{'use strict';
// Astral 02BO: the existing Tarot star or rabbit opens the ONE shared chalkboard.
// Old star owner-key long press is intentionally blocked; the key is on the board rabbit's nose.
const hit=e=>e.target?.closest?.('#astral02bkStar,#astral02bkBunny');
document.addEventListener('pointerdown',e=>{if(e.target?.closest?.('#astral02bkStar'))e.stopPropagation()},true);
document.addEventListener('click',e=>{
 if(!hit(e)||document.getElementById('astral02bkOwner')?.open)return;
 e.preventDefault();e.stopImmediatePropagation();
 const bunny=document.getElementById('astral02bkBunny');if(bunny)bunny.src='/pupu/pupu_auki.webp';
 const lang=document.documentElement.lang==='en'?'en':'fi';
 location.assign('/liitutaulu/?lang='+lang);
},true);
})();
