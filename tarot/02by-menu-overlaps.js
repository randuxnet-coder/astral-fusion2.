(()=>{
 'use strict';
 if(document.getElementById('astral-02by-menu-overlaps'))return;
 const style=document.createElement('style');style.id='astral-02by-menu-overlaps';
 style.textContent=`
  /* Clearance between the original sticky 3/5/8 bar and expanded sections. */
  #app #gallery,#app #board,#app #reading,#app #diarySection,
  #app .astral-02bx-panelhead{scroll-margin-top:calc(72px + env(safe-area-inset-top));}
  #app .astral-02bx-panelhead{clear:both!important;min-width:0;gap:8px!important;}
  #app .astral-02bx-panelhead h2{overflow-wrap:break-word;min-width:0!important;}
  #app .astral-02bx-panelhead .astral-02bs-close{white-space:nowrap!important;}
  #app #astral-02bx-quick{max-width:100%;box-sizing:border-box;}
  #app .nav{min-width:0;}
  #app .nav button{min-width:0;overflow-wrap:anywhere;}
  #app #interpretation{min-width:0;overflow-wrap:anywhere;}
  #app .reading-item{min-width:0;overflow-wrap:anywhere;}
  #app .spread,#app .spread-group{min-width:0;}
  #app .card,#app .card-inner{min-width:0;}
  #app .astral-02bx-choice{flex:0 0 auto;}
  @media(max-width:390px){
   #app #astral-02bx-quick{gap:3px!important;padding:4px 5px!important;min-height:48px!important;}
   #app #astral-02bx-quick .astral-02bx-label{display:none;}
   #app #astral-02bx-quick button{min-width:43px!important;min-height:42px!important;padding:7px 9px!important;}
   #app #astral-02bx-quick #astral-02bx-quick-draw{min-width:66px!important;}
   #app .astral-02bx-panelhead .astral-02bs-close{min-width:64px!important;margin:0!important;}
  }
  @media(max-width:335px){
   #app #astral-02bx-quick button{min-width:40px!important;padding:7px 6px!important;}
   #app #astral-02bx-quick #astral-02bx-quick-draw{min-width:59px!important;}
   #app .astral-02bx-panelhead h2{font-size:18px!important;}
  }
 `;
 document.head.append(style);
 // The original 02BW logic owns gallery and diary exclusivity; do not duplicate it.
 // Do not scroll or focus unexpectedly when a reading is shown; retain card state.
 window.Astral02BYTarotLayout=Object.freeze({version:'02BY',getStatus:()=>({cssReady:!!document.getElementById('astral-02by-menu-overlaps'),preservesOriginalDraw:true})});
})();