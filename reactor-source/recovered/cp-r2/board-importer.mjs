/** CP-R2b: bridge to EXISTING 02CZ/B1/B6 editor. No new renderer or local storage. */
import {buildEditableMeshProject} from './board-import-core.mjs';
const name='AstralCPR2XYZImporter';
if(globalThis.window&& !Object.prototype.hasOwnProperty.call(window,name)){
 const install=()=>{
  if(!window.AstralB2Bridge?.exportProject||!window.AstralB2Bridge?.replaceB5Project||
     !window.AstralB6Editor?.getNativeStrokes||!window.AstralBoard3D?.requestB6Render)
   return false;
  if(document.querySelectorAll('#astral-3d-canvas').length!==1)return false;
  const api=Object.freeze({
   version:'CP-R2b-original-XYZ-scene',
   getStatus:()=>({ready:!!window.AstralB2Bridge?.exportProject&&
     !!window.AstralB6Editor?.getNativeStrokes,
     oneCanvas:document.querySelectorAll('#astral-3d-canvas').length===1,
     solverWrites:0,sourceMutations:0,installationAllowed:false}),
   importEditableMesh(request){
    const bridge=window.AstralB2Bridge;
    if(!bridge?.exportProject||!bridge?.replaceB5Project||
      document.querySelectorAll('#astral-3d-canvas').length!==1)
      return {ok:false,reason:'ORIGINAL_EDITOR_NOT_READY'};
    const before=bridge.exportProject();
    let built;
    try{built=buildEditableMeshProject({project:before,...request});}
    catch(e){return {ok:false,reason:String(e?.message||e)};}
    if(built.duplicate)return {ok:true,duplicate:true,ids:built.ids};
    try{
     bridge.replaceB5Project(built.project);
     const after=bridge.exportProject();
     const have=new Set(after.scene.objects.map(o=>o.id));
     if(!built.ids.every(id=>have.has(id)))throw Error('POST_COMMIT_MISSING_OBJECT');
     const native=new Set(window.AstralB6Editor.getNativeStrokes().map(s=>s._sharedId));
     if(!built.ids.every(id=>native.has(id)))throw Error('POST_COMMIT_NATIVE_GEOMETRY_MISSING');
     window.AstralBoard3D.requestB6Render();
     return {ok:true,duplicate:false,ids:built.ids,triangles:built.triangles};
    }catch(e){
     // Recovery is best effort, but is only attempted for the exact synchronous failed write.
     try{bridge.replaceB5Project(before);window.AstralBoard3D.requestB6Render();}catch{}
     return {ok:false,reason:String(e?.message||e)};
    }
   }
  });
  Object.defineProperty(window,name,{value:api,configurable:false,writable:false});
  return true;
 };
 if(!install()){
  // 02CZ/B1/B6 may finish initializing after module evaluation.
  let attempts=0;
  const onReady=()=>{attempts++;if(install()||attempts>=25)document.removeEventListener('astral:b4edit',onReady)};
  document.addEventListener('astral:b4edit',onReady);
  document.addEventListener('DOMContentLoaded',onReady,{once:true});
  window.addEventListener('load',onReady,{once:true});
 }
}
