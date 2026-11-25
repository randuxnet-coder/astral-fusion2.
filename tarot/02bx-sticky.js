(() => {
  'use strict';
  function install() {
    const bar = document.getElementById('astral-02bx-quick');
    const app = document.getElementById('app');
    if (!bar || !app) return false;
    if (document.getElementById('astral-02bx-slot')) return true;
    const slot = document.createElement('div');
    slot.id = 'astral-02bx-slot';
    bar.before(slot);
    slot.append(bar);
    const style = document.createElement('style');
    style.id = 'astral-02bx-sticky-fix';
    style.textContent = `
      #astral-02bx-slot{position:relative;min-height:60px;margin:11px 0 14px;}
      #astral-02bx-slot > #astral-02bx-quick{width:100%;margin:0!important;}
      #astral-02bx-quick.astral-02bx-floating {
        position:fixed!important;top:max(4px,env(safe-area-inset-top))!important;
        margin:0!important;z-index:1100!important;
      }`;
    document.head.append(style);
    let scheduled = false;
    function update() {
      scheduled = false;
      slot.style.minHeight = Math.max(60,bar.offsetHeight+7)+'px';
      const r = slot.getBoundingClientRect();
      const bottom = app.getBoundingClientRect().bottom;
      const show = !app.classList.contains('hidden') && r.top < 4 && bottom > bar.offsetHeight + 12;
      bar.classList.toggle('astral-02bx-floating',show);
      if (show) {
        bar.style.left = Math.max(4,r.left)+'px';
        bar.style.width = Math.min(r.width,window.innerWidth-8)+'px';
      } else {
        bar.style.left = '';
        bar.style.width = '';
      }
    }
    function schedule() {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(update);
    }
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule,{passive:true});
    new MutationObserver(schedule).observe(app,{attributes:true,attributeFilter:['class']});
    schedule();
    return true;
  }
  let tries = 0;
  const poll = setInterval(() => {if (install() || ++tries >= 30) clearInterval(poll);},100);
})();