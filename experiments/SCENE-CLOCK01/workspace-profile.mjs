// Only UI preferences. No project, geometry, scene, routes, or credentials.
export function validateWorkspaceProfile(value,commandIds,rootIds){
 const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const fail=()=>{throw Error('invalid workspace profile');};
 if(!exact(value,['schema','version','toolbars','rootOrder','hints','pivot','camera'])||value.schema!=='astral.workspace.preferences'||value.version!==1||typeof value.hints!=='boolean'||typeof value.pivot!=='boolean')fail();
 const legacy=['left','title','right'],slots=[...legacy,'structure'],valid=new Set(commandIds),bar={names:{}};
 const old=exact(value.toolbars,[...legacy,'names'])&&exact(value.toolbars.names,legacy);
 if(!old&&(!exact(value.toolbars,[...slots,'names'])||!exact(value.toolbars.names,slots)))fail();
 for(const slot of slots){
  const ids=old&&slot==='structure'?['edit.select','edit.group','edit.transform','edit.joints','edit.explode','models.library'].filter(id=>valid.has(id)):value.toolbars[slot],names=old&&slot==='structure'?{}:value.toolbars.names[slot];
  if(!Array.isArray(ids)||ids.length>valid.size||new Set(ids).size!==ids.length||ids.some(id=>!valid.has(id))||!plain(names))fail();
  bar[slot]=ids.slice();bar.names[slot]={};
  for(const [id,n] of Object.entries(names)){
   if(!ids.includes(id)||typeof n!=='string'||Array.from(n).length>32||n!==n.trim()||/\p{Cc}/u.test(n))fail();
   if(n)bar.names[slot][id]=n;
  }
 }
 if(!Array.isArray(value.rootOrder)||value.rootOrder.length!==rootIds.length||new Set(value.rootOrder).size!==rootIds.length||value.rootOrder.some(id=>!rootIds.includes(id)))fail();
 const c=value.camera;
 if(!exact(c,['mode','horizon','pan','turn','zoom','roll','action','combined'])||!['free','orbit','separate'].includes(c.mode)||!['pan','turn','zoom','roll'].includes(c.action)||typeof c.horizon!=='boolean'||typeof c.combined!=='boolean'||(c.horizon&&c.action==='roll'))fail();
 for(const k of ['pan','turn','zoom','roll'])if(!Number.isFinite(c[k])||c[k]<(k==='roll'?0:25)||c[k]>(k==='pan'?1000:250))fail();
 return {schema:value.schema,version:1,toolbars:bar,rootOrder:value.rootOrder.slice(),hints:value.hints,pivot:value.pivot,camera:{...c}};
}
