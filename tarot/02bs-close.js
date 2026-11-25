(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const isEn = () => document.documentElement.lang.toLowerCase().startsWith('en');
  const language = (fi, en) => isEn() ? en : fi;
  const targetSections = [
    ['gallery', 'galleryToggle'],
    ['board', null],
    ['reading', null],
    ['diarySection', 'diaryToggle']
  ];

  function closePanel(id) {
    const panel = $(id);
    if (!panel || panel.classList.contains('hidden')) return;
    const toggler = id === 'gallery' ? $('galleryToggle') : id === 'diarySection' ? $('diaryToggle') : null;
    if (toggler && toggler.getAttribute('aria-expanded') === 'true') {
      // Call the original Astral toggle to keep its internal state and label consistent.
      toggler.click();
      toggler.focus({ preventScroll: true });
    } else {
      panel.classList.add('hidden');
      if (id === 'reading') $('board')?.classList.add('hidden');
      $('draw')?.focus({ preventScroll: true });
    }
  }

  function localize() {
    for (const item of document.querySelectorAll('.astral-02bs-close')) {
      item.textContent = language('Sulje', 'Close');
      item.setAttribute('aria-label', language('Sulje tämä näkymä', 'Close this view'));
    }
    const guide = $('astral-02bs-guide');
    if (guide) guide.textContent = language('Ohjeet ja jakaminen', 'Guide & share');
    const oldBack = $('backAstral');
    if (oldBack) oldBack.href = '/';
  }

  function install() {
    for (const [id] of targetSections) {
      const panel = $(id);
      if (!panel || panel.querySelector('.astral-02bs-close')) continue;
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'astral-02bs-close';
      close.dataset.for = id;
      close.addEventListener('click', () => closePanel(id));
      panel.insertBefore(close, panel.firstChild);
    }
    const preview = $('previewDialog');
    if (preview && !preview.querySelector('.astral-02bs-close')) {
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'astral-02bs-close astral-02bs-dialog-close';
      close.addEventListener('click', () => $('closePreview')?.click());
      preview.appendChild(close);
    }
    const owner = $('astral02bkOwner');
    if (owner && !owner.querySelector('.astral-02bs-close')) {
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'astral-02bs-close astral-02bs-dialog-close';
      close.addEventListener('click', () => owner.close?.());
      owner.appendChild(close);
    }
    const top = document.querySelector('.header-actions');
    if (top && !$('astral-02bs-guide')) {
      const guide = document.createElement('a');
      guide.id = 'astral-02bs-guide';
      guide.href = '/aloita/';
      guide.className = 'astral-02bs-guide';
      top.appendChild(guide);
    }
    const oldBack = $('backAstral');
    if (oldBack) oldBack.href = '/';
    localize();
  }

  const css = document.createElement('style');
  css.id = 'astral-02bs-close-css';
  css.textContent = `
    #gallery, #board, #reading, #diarySection { position: relative; }
    #gallery > .astral-02bs-close, #board > .astral-02bs-close,
    #reading > .astral-02bs-close, #diarySection > .astral-02bs-close {
      position: sticky; float: right; top: 7px; right: 4px; z-index: 12;
      background: #292a54; border: 1px solid #e8bc78; color: #fff2d1;
      border-radius: 20px; min-height: 44px; min-width: 90px;
      padding: 9px 15px; cursor: pointer; margin: 5px 0 8px 10px;
      font: 700 13px/1.2 system-ui, sans-serif;
    }
    #gallery > h2, #reading > h2, #diarySection > h2 { padding-right: 102px; }
    .astral-02bs-dialog-close {
      position: absolute; top: 10px; right: 10px; z-index: 50;
      min-height: 44px; min-width: 84px; border: 1px solid #e8bc78;
      border-radius: 22px; background: #27264f; color: #fff5d7;
      font: 700 13px system-ui, sans-serif; cursor: pointer;
    }
    .astral-02bs-guide { display: inline-flex; align-items: center; justify-content: center;
      padding: 10px 13px; border: 1px solid #b9a479; border-radius: 25px;
      background: #182c48; color: #ffebc0; font-weight: 650; font-size: 12px;
      text-decoration: none; min-height: 43px; }
    .header-actions { flex-wrap: wrap; }
    .astral-02bs-close:focus-visible, .astral-02bs-guide:focus-visible {
      outline: 3px solid #ffd87d; outline-offset: 3px;
    }
  `;
  document.head.appendChild(css);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
  else install();
  $('switchFi')?.addEventListener('click', () => setTimeout(localize, 0));
  $('switchEn')?.addEventListener('click', () => setTimeout(localize, 0));
  new MutationObserver(localize).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if ($('previewDialog')?.open) { $('closePreview')?.click(); return; }
    if ($('astral02bkOwner')?.open) { $('astral02bkOwner').close(); return; }
    for (const id of ['diarySection', 'gallery', 'reading', 'board']) {
      if (!$(id)?.classList.contains('hidden')) { closePanel(id); return; }
    }
  });
})();