async function openEditor({prefix,route,draft,name}) {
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
  // This is an explicitly selected, named model working copy, not a new
  // empty project. Keep its identity and draft across reload in the same scope.
  const identityKey='astral.menuCore02.activeProject.v1';
  if(localStorage.getItem(identityKey)===null) localStorage.setItem(identityKey,JSON.stringify({id:crypto.randomUUID(),name}));
  const url=new URL(location.href);
  url.searchParams.set('view','3d');
  url.searchParams.set('menuCore','1');
  url.searchParams.set('menuSkin','1');
  history.replaceState(history.state,'',url);
  sessionStorage.setItem('astral.k04w.desk-started.v1','1');
  sessionStorage.setItem('astral.k04h.open3d.once','1');
  const response = await fetch('/liitutaulu/index.html');
  if (!response.ok) throw Error('editor');
  let html = await response.text();
  // The model's original UI03b guard has already run, before draft creation.
  // Never run the board's generic preview guard on the scoped Storage objects.
  const storageScript=/<script id="ui03-preview-storage">[\s\S]*?<\/script>/g;
  if([...html.matchAll(storageScript)].length!==1) throw Error('editor storage contract');
  html=html.replace(storageScript,()=>'<script id="ui03-preview-storage">if(!window.AstralPreviewStorageUI03b?.isolated)throw Error("model storage");</scr'+'ipt>');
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
