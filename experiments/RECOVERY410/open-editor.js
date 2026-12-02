async function openEditor({prefix,route,draft}) {
  if (!window.AstralPreviewStorageUI03b?.isolated) throw Error('storage');
  // The full editor also uses named IndexedDB databases. Keep its saves separate.
  const databases = window.indexedDB;
  Object.defineProperty(window,'indexedDB',{value:Object.freeze({
    open:(name,...args)=>databases.open(prefix+name,...args),
    deleteDatabase:name=>databases.deleteDatabase(prefix+name),
    cmp:(a,b)=>databases.cmp(a,b)
  })});
  // These retired one-time migrations clear the active draft on a fresh board.
  // This namespace starts from current model data and needs neither migration.
  localStorage.setItem('astral.liitutaulu.b6.testclean.v1','1');
  localStorage.setItem('astral.liitutaulu.b13c7.testclean.v1','1');
  const key = 'astral.3d.draft.02cl.v1';
  if (localStorage.getItem(key)===null) localStorage.setItem(key,JSON.stringify(draft));
  sessionStorage.setItem('astral.k04w.desk-started.v1','1');
  sessionStorage.setItem('astral.k04h.open3d.once','1');
  const response = await fetch('/liitutaulu/index.html');
  if (!response.ok) throw Error('editor');
  const html = await response.text();
  if (!html.includes('id="stage"') || !html.includes('<head>')) throw Error('editor');
  const back = document.createElement('a');
  back.href = route;
  back.textContent = 'Palaa mallin valintaan';
  back.style.cssText = 'position:fixed;left:4px;bottom:4px;z-index:2147483646;padding:6px;background:#102036;color:#fff';
  // Parser-blocking native scripts may delay creation of body after document.close().
  document.open();
  document.write(html.replace('</body>',()=>back.outerHTML+'</body>'));
  document.close();
}
