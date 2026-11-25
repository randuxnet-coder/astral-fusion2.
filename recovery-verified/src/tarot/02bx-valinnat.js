(() => {
  'use strict';
  // 02BX: Restore easy access to all three existing Tarot spreads without
  // replacing their original calculation, diary, card art or event handlers.
  const $ = id => document.getElementById(id);
  const isEn = () => document.documentElement.lang.toLowerCase().startsWith('en');
  const t = (fi,en) => isEn() ? en : fi;
  const modes = ['3','5','8'];
  let quick, select, draw, modeButtons=[], buttonDraw;
  const headings=[];
  const stateLabel = () => {
    if (!quick) return;
    quick.querySelector('.astral-02bx-label').textContent = t('Korttia','Cards');
    buttonDraw.textContent = t('Nosta','Draw');
    buttonDraw.setAttribute('aria-label',t('Nosta valittu määrä kortteja','Draw the selected number of cards'));
    quick.setAttribute('aria-label',t('Tarotin nostovalinnat','Tarot spread choices'));
    for (const [i,b] of modeButtons.entries()) {
      const n=modes[i];
      b.setAttribute('aria-label',n==='8'?t('8 korttia: 3 suurta ja 5 pientä arkanaa','8 cards: 3 major and 5 minor arcana'):t(`${n} korttia`,`${n} cards`));
      b.setAttribute('aria-pressed',String(select.value===n));
      b.title=n==='8'?t('3 suurta + 5 pientä arkanaa','3 major + 5 minor arcana'):t(`${n} kortin nosto`,`${n}-card spread`);
    }
    for(const h of headings) if(h.dataset.for==='board') h.textContent=t('Nostetut kortit','Drawn cards');
    if (draw) buttonDraw.disabled=draw.disabled;
  };
  function addQuickChoice(){
    const app=$('app'); select=$('spreadMode'); draw=$('draw');
    if(!app||!select||!draw||$('astral-02bx-quick')) return;
    quick=document.createElement('nav');
    quick.id='astral-02bx-quick';
    quick.setAttribute('aria-label','Tarotin nostovalinnat');
    const caption=document.createElement('span');caption.className='astral-02bx-label';
    quick.append(caption);
    const group=document.createElement('div');group.className='astral-02bx-modes';group.setAttribute('role','group');
    for(const n of modes){
      const b=document.createElement('button'); b.type='button';b.className='astral-02bx-choice';b.textContent=n;
      b.addEventListener('click',()=>{
        if(select.value!==n){select.value=n;select.dispatchEvent(new Event('change',{bubbles:true}));}
        stateLabel();
      });
      modeButtons.push(b);group.append(b);
    }
    quick.append(group);
    buttonDraw=document.createElement('button');buttonDraw.type='button';buttonDraw.id='astral-02bx-quick-draw';
    buttonDraw.addEventListener('click',()=>{
      if(!draw.disabled) draw.click(); // Preserve the original draw logic.
    });
    quick.append(buttonDraw);
    const anchor=$('deckCount')||app.firstChild;
    anchor.after(quick);
    select.addEventListener('change',stateLabel);
    new MutationObserver(stateLabel).observe(draw,{attributes:true,attributeFilter:['disabled']});
    new MutationObserver(stateLabel).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    stateLabel();
  }
  function groupCloseButtons(){
    for(const id of ['gallery','board','reading','diarySection']) {
      const panel=$(id),close=panel?.querySelector(':scope > .astral-02bs-close');
      if(!panel||!close||panel.querySelector(':scope > .astral-02bx-panelhead')) continue;
      const header=document.createElement('div');header.className='astral-02bx-panelhead';
      let title=panel.querySelector(':scope > h2');
      if(!title) {title=document.createElement('h2'); title.dataset.for=id;headings.push(title);}
      header.append(title,close);panel.insertBefore(header,panel.firstChild);
    }
    stateLabel();
  }
  // A single bounded retry for cards that failed to load on the phone.
  // Retried images stay on the same origin, and no new art is substituted.
  function retryImage(img){
    if(!(img instanceof HTMLImageElement)||img.dataset.astral02bxRetry==='1')return;
    const raw=img.getAttribute('src');if(!raw)return;
    let url;
    try{url=new URL(raw,location.href)}catch{return}
    if(url.origin!==location.origin||!url.pathname.endsWith('.webp'))return;
    img.dataset.astral02bxRetry='1';
    url.searchParams.set('astral_refresh','02bx');
    img.loading='eager';img.src=url.href;
  }
  function observeArt(){
    document.addEventListener('error',e=>{
      if(e.target instanceof HTMLImageElement && e.target.closest('#app,#previewDialog')) retryImage(e.target);
    },true);
    const find = root => {
      const images=root.querySelectorAll?.('img')||[];
      for(const img of images){
        if(img.complete && img.naturalWidth===0) retryImage(img);
      }
    };
    const root=$('app');if(root){
      find(root);
      new MutationObserver(records=>{
        for(const record of records){
          for(const node of record.addedNodes) if(node.nodeType===1) {
            if(node instanceof HTMLImageElement && node.complete&&node.naturalWidth===0)retryImage(node);
            find(node);
          }
        }
      }).observe(root,{subtree:true,childList:true});
    }
  }
  function install(){
    addQuickChoice();
    groupCloseButtons();
    observeArt();
  }
  const css=document.createElement('style');css.id='astral-02bx-css';
  css.textContent=`
    #astral-02bx-quick{position:sticky;top:max(3px,env(safe-area-inset-top));z-index:110;
      display:flex;align-items:center;gap:5px;max-width:100%;min-height:54px;margin:11px 0 14px;padding:5px 7px;
      background:#1c1636f7;border:1px solid #d0aa76;border-radius:13px;
      box-shadow:0 5px 16px #080715b8;backdrop-filter:blur(6px)}
    #astral-02bx-quick .astral-02bx-label{flex:0 0 auto;font:700 12px system-ui;color:#f9e2b6}
    #astral-02bx-quick .astral-02bx-modes{display:flex;gap:3px;min-width:0}
    #astral-02bx-quick button{appearance:none;min-height:42px;min-width:40px;padding:7px 9px;
      border:1px solid #977ca5;border-radius:8px;background:#312348;color:#fff0d4;
      font:750 14px system-ui;cursor:pointer;touch-action:manipulation}
    #astral-02bx-quick .astral-02bx-choice[aria-pressed=true]{background:#f2d69a;color:#221330;
      border-color:#ffedca;box-shadow:0 0 0 1px #cf9d4a}
    #astral-02bx-quick #astral-02bx-quick-draw{margin-left:auto;min-width:64px;
      background:#6f4f86;color:#fff2d4;border-color:#f3d39d}
    #astral-02bx-quick button:disabled{opacity:.48;cursor:not-allowed}
    #astral-02bx-quick button:focus-visible{outline:3px solid #ffe6a1;outline-offset:2px}
    #gallery > .astral-02bx-panelhead,#board > .astral-02bx-panelhead,
    #reading > .astral-02bx-panelhead,#diarySection > .astral-02bx-panelhead {
      display:flex;align-items:center;justify-content:space-between;gap:7px;
      position:relative;min-height:49px;margin:12px 0 8px;clear:both}
    #gallery > .astral-02bx-panelhead h2,#board > .astral-02bx-panelhead h2,
    #reading > .astral-02bx-panelhead h2,#diarySection > .astral-02bx-panelhead h2 {
      margin:0!important;padding:0!important;min-width:0;flex:1 1 auto;
      font-size:clamp(18px,4.5vw,25px);line-height:1.2}
    #gallery > .astral-02bx-panelhead .astral-02bs-close,
    #board > .astral-02bx-panelhead .astral-02bs-close,
    #reading > .astral-02bx-panelhead .astral-02bs-close,
    #diarySection > .astral-02bx-panelhead .astral-02bs-close{
      position:static!important;float:none!important;top:auto!important;right:auto!important;
      min-height:42px!important;min-width:64px!important;margin:0!important;padding:8px 12px!important;
      flex:0 0 auto!important;z-index:auto!important}
    @media(max-width:350px){
      #astral-02bx-quick{gap:3px;padding:4px}
      #astral-02bx-quick .astral-02bx-label{font-size:11px}
      #astral-02bx-quick button{min-width:37px;padding:6px 7px}
      #astral-02bx-quick #astral-02bx-quick-draw{min-width:57px}
    }
    @media(prefers-reduced-motion:reduce){#astral-02bx-quick{backdrop-filter:none}}
  `;
  document.head.append(css);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(install,0),{once:true});
  else setTimeout(install,0);
})();
