async function openEditor({prefix,route,draft}) {
  if (!window.AstralPreviewStorageUI03b?.isolated) throw Error('storage');
  // The full editor also uses named IndexedDB databases. Keep its saves separate.
  const databases = window.indexedDB;
  Object.defineProperty(window,'indexedDB',{value:Object.freeze({
    open:(name,...args)=>databases.open(prefix+name,...args),
    deleteDatabase:name=>databases.deleteDatabase(prefix+name),
    cmp:(a,b)=>databases.cmp(a,b)
  })});
  const key = 'astral.3d.draft.02cl.v1';
  if (localStorage.getItem(key)===null) localStorage.setItem(key,JSON.stringify(draft));
  sessionStorage.setItem('astral.k04w.desk-started.v1','1');
  sessionStorage.setItem('astral.k04h.open3d.once','1');
  const response = await fetch('/liitutaulu/index.html');
  if (!response.ok) throw Error('editor');
  const html = await response.text();
  if (!html.includes('id="stage"') || !html.includes('<head>')) throw Error('editor');
  document.open();
  document.write(html.replace('<head>','<head><base href="/liitutaulu/">'));
  document.close();
  const back = document.createElement('a');
  back.href = route;
  back.textContent = 'Palaa mallin valintaan';
  back.style.cssText = 'position:fixed;left:4px;bottom:4px;z-index:2147483646;padding:6px;background:#102036;color:#fff';
  document.body.append(back);
}
