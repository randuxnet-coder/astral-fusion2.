(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const mobilePanels = [
    {id:'gallery', toggle:'galleryToggle'},
    {id:'diarySection', toggle:'diaryToggle'}
  ];
  const isEn = () => document.documentElement.lang.toLowerCase().startsWith('en');
  const t = (fi,en) => isEn()?en:fi;

  // Never reconstruct Tarot's diary or cards. Reuse the program's own toggles
  // to preserve translations, aria-expanded, storage, and opened card state.
  function collapse(id) {
    const obj = mobilePanels.find(x=>x.id===id);
    const section = get(id), button = get(obj?.toggle);
    if (!section || section.classList.contains('hidden')) return;
    if (button) button.click();
  }
  function closeOther(targetId) {
    for (const x of mobilePanels) if (x.id !== targetId) collapse(x.id);
  }
  function setPanelState() {
    for (const {id,toggle} of mobilePanels) {
      const p=get(id),b=get(toggle);
      if(p&&b){
        const open=!p.classList.contains('hidden');
        b.setAttribute('aria-expanded',String(open));
        b.setAttribute('aria-controls',id);
      }
    }
  }
  function label() {
    const msg = get('astral-02bw-help');
    if (msg) msg.textContent=t(
      'Vain yksi laaja lisänäkymä on avoinna kerrallaan. Sulkeminen ei poista kortteja tai päiväkirjaa.',
      'Only one expanded view opens at a time. Closing a view does not delete cards or your diary.');
    setPanelState();
    // The in-panel Sulje button is the single explicit close action.
    // Keep the navigation labels stable, and use aria-expanded plus an
    // active border to indicate which additional view is open.
    const gallery=get('galleryToggle'),diary=get('diaryToggle');
    if(gallery)gallery.textContent=t('Korttigalleria','Card gallery');
    if(diary)diary.textContent=t('Päiväkirja','Diary');
  }
  function install(){
    if(get('astral-02bw-help'))return;
    const nav=document.querySelector('#app .nav');
    const intro=document.createElement('p');
    intro.id='astral-02bw-help';intro.className='astral-02bw-help';
    if(nav) nav.after(intro);
    for(const {id,toggle} of mobilePanels){
      const btn=get(toggle);
      if(!btn)continue;
      btn.addEventListener('click',()=>{
        // Capture listeners aren't needed: original click handler will open.
        if(get(id)?.classList.contains('hidden'))closeOther(id);
        queueMicrotask(setPanelState);
      },true);
    }
    for(const id of ['draw','reset']){
      get(id)?.addEventListener('click',()=>{collapse('gallery');collapse('diarySection')},true);
    }
    for (const id of ['gallery','diarySection','board','reading']) {
      get(id)?.querySelector('.astral-02bs-close')?.setAttribute('aria-controls',id);
    }
    for(const id of ['switchFi','switchEn']) get(id)?.addEventListener('click',()=>queueMicrotask(label));
    new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    label();
    window.AstralTarot02BW = Object.freeze({
      version:'02BW',
      getState:()=>({
        galleryOpen:!get('gallery')?.classList.contains('hidden'),
        diaryOpen:!get('diarySection')?.classList.contains('hidden'),
        readingOpen:!get('reading')?.classList.contains('hidden'),
        drawOpen:!get('board')?.classList.contains('hidden'),
        language:document.documentElement.lang
      })
    });
  }
  const css=document.createElement('style');
  css.id='astral-02bw-menu-fix-css';
  css.textContent=`
    #app .nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-items:stretch}
    #app .nav>*{min-width:0;min-height:44px;white-space:normal;overflow-wrap:anywhere}
    #app .nav button[aria-expanded='true']{border-color:#f3d296!important;
      box-shadow:inset 0 0 0 1px #d7a95b;background:#312347!important}
    #app .controls{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    #app .controls>*{min-width:0;max-width:100%;flex:1 1 130px}
    .astral-02bw-help{font:12px/1.4 system-ui,sans-serif;color:#c9b5e2;margin:6px 0 12px;max-width:65ch}
    #gallery,#board,#reading,#diarySection{position:relative;display:flow-root;scroll-margin-top:10px;min-width:0}
    #gallery.hidden,#board.hidden,#reading.hidden,#diarySection.hidden{display:none!important}
    #gallery>.astral-02bs-close,#board>.astral-02bs-close,
    #reading>.astral-02bs-close,#diarySection>.astral-02bs-close{
      position:relative!important;top:auto!important;right:auto!important;
      display:block;float:none!important;clear:both;box-sizing:border-box;
      margin:4px 0 10px auto!important;min-height:44px;min-width:82px;
      z-index:1;max-width:100%;
    }
    #gallery>h2,#board>h2,#reading>h2,#diarySection>h2{
      padding-right:0!important;clear:both;overflow-wrap:anywhere
    }
    #app button:focus-visible,#app a:focus-visible{outline:3px solid #ffe2a0;outline-offset:2px}
    @media(max-width:420px){
      #app .nav{grid-template-columns:1fr 1fr;gap:6px}
      #app .nav .button{padding:9px 6px;font-size:12px;min-height:46px}
      #app .controls .button{flex-basis:130px}
      #app .pane{overflow-wrap:anywhere}
      #app .spread.five{grid-template-columns:repeat(3,minmax(0,1fr))}
      #app .spread-group .group-cards{gap:5px}
      .header-actions{display:flex;gap:7px;flex-wrap:wrap;justify-content:flex-end;align-items:center}
      .header-actions>*{max-width:100%;min-height:38px}
    }
    @media(max-width:350px){#app .nav{grid-template-columns:1fr}#app .spread.five{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(prefers-reduced-motion:reduce){.astral-02bs-close{transition:none!important}}
  `;
  document.head.append(css);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});
  else install();
})();