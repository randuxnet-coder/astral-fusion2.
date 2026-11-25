(()=>{"use strict";const star=document.getElementById("astral02bkStar"),bunny=document.getElementById("astral02bkBunny"),owner=document.getElementById("astral02bkOwner");if(!star)return;star.addEventListener("click",e=>{if(owner?.open)return;e.preventDefault();e.stopImmediatePropagation();if(bunny)bunny.src="/pupu/pupu_auki.webp";const lang=document.documentElement.lang==="en"?"en":"fi";setTimeout(()=>location.assign("/liitutaulu/?legacy=1&view=2d&lang="+encodeURIComponent(lang)),100)},true);if(bunny){bunny.removeAttribute("aria-hidden");bunny.alt="Avaa perinteinen liitutaulu";bunny.setAttribute("role","button");bunny.tabIndex=0;bunny.style.cursor="pointer";bunny.addEventListener("click",()=>star.click());bunny.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();star.click()}})} })();/* The interactive rabbit receives taps at its painted position beneath the star. */
(() => {
 const style = document.createElement('style');
 style.textContent = '#astral02bkBunny[role="button"]{pointer-events:auto!important;position:relative;z-index:3;touch-action:manipulation}';
 document.head.append(style);
})();
