function openEditor({prefix,route,draft,name}) {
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
  // Arm the existing legacy startup protection before writing any model data.
  sessionStorage.setItem('astral.k04w.desk-started.v1','1');
  sessionStorage.setItem('astral.k04h.open3d.once','1');
  // The existing packet library reads this session-scoped database identifier.
  // Initialize only this model's isolated scope, with a collision-resistant
  // random token available even without secure-context randomUUID.
  const scopeKey='astral.project.packets.scope.v1';
  if(!sessionStorage.getItem(scopeKey)){
    const bytes=crypto.getRandomValues(new Uint8Array(16));
    sessionStorage.setItem(scopeKey,Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(''));
  }
  const key = 'astral.3d.draft.02cl.v1';
  const identityKey='astral.menuCore02.activeProject.v1';
  // Same non-security local project ID convention as the existing project
  // library; also works in contexts where crypto.randomUUID is unavailable.
  if(localStorage.getItem(identityKey)===null){
    const id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
    localStorage.setItem(identityKey,JSON.stringify({id,name}));
  }
  if (localStorage.getItem(key)===null) localStorage.setItem(key,JSON.stringify(draft));
  // Query normalization is useful but cannot be allowed to interrupt seeding.
  const url=new URL(location.href);
  url.searchParams.set('view','3d');
  url.searchParams.set('menuCore','1');
  url.searchParams.set('menuSkin','1');
  if(url.href!==location.href)history.replaceState(history.state,'',url);
}
