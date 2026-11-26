import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const dir='dist/liitutaulu/';
const protectedFiles=['dist/reaktori/index.html','dist/Astral-QA01c4d.html','dist/suunnittelupoyta/index.html','dist/index.html'];
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'), before=protectedFiles.map(hash);
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'unique '+a.slice(0,100));return s.replace(a,()=>b)};
function edit(file,fn){const p=dir+file,s=fn(fs.readFileSync(p,'utf8'));new vm.Script(s);fs.writeFileSync(p,s);}
edit('02cz-3d.js',s=>{
 const anchor="window.AstralK055PSelection=Object.freeze({";
 s=once(s,anchor,`// Common hand-off from completed playback to the existing XYZ editor.
window.AstralAnimationEditRelease=Object.freeze({
 release(reason='playback'){
  if(!active||stage.dataset.view!=='3d')return false;
  if(window.AstralAnimator?.scene?.().playing||window.AstralUfoD17A?.transportActive?.())return false;
  k055pArmed=false;k055pPointer=null;k055pPointers.clear();
  if(n3Mode!=='off'||n3Dialog.open)n3Set('off');
  window.AstralViewModesD14A?.setMode?.('free');
  window.AstralToolMode?.setMode?.('select');
  updateObjects();n3Update();schedule();
  paintStatus(en?'Select a part to edit its surface':'Valitse osa ja muokkaa sen pintaa');
  document.dispatchEvent(new CustomEvent('astral:animation-edit-ready',{detail:{reason}}));
  return true;
 },
 status:()=>({selectable:k055pCanPick(),groupMode:n3Mode,selectedObject,parts:strokes.length})
});
`+anchor);
 const old="select:i=>{selectedObject=i;objects.value=String(i);}";
 s=once(s,old,"select:i=>{if(!Number.isInteger(i)||!strokes[i])return false;return k055oSelectFocusedStroke(strokes[i]);}");
 return s;
});
edit('animator-d05a.js',s=>{
 s=once(s,"if(t>=timelineLength()){stop();return;}","if(t>=timelineLength()){finish('completed');return;}");
 s=once(s,"if(playing){stop();return;}", "if(playing){finish('stopped');return;}");
 s=once(s,"function finish(){","function finish(reason='closed'){");
 s=once(s,"// Never change the geometry draft: only the separate animation scene was saved.","// Never change the geometry draft: only the separate animation scene was saved.\n window.AstralAnimationEditRelease?.release?.(reason);");
 return s;
});
edit('ufo-d17a.js',s=>{
 s=once(s,"if(m.autoDisembark){\nm.autoDisembark=false;\ndrop();\n}","if(m.autoDisembark){\nm.autoDisembark=false;\nif(!drop())window.AstralAnimationEditRelease?.release?.('ufo-arrival');\n}else{d17nSetFollow(false);window.AstralAnimationEditRelease?.release?.('ufo-arrival');}");
 s=once(s,"m.exitMode=scene.mode;m.exitAnimating=false;m.exitAnimation=null;m.playing=false;","m.exitMode=scene.mode;m.exitAnimating=false;m.exitAnimation=null;m.playing=false;\nd17nSetFollow(false);window.AstralAnimationEditRelease?.release?.('ufo-disembarked');");
 s=once(s,"stop(true);\nconst route=makeRoute();","stop(true,false);\nconst route=makeRoute();");
 s=once(s,"function stop(reset=true){","function stop(reset=true,release=true){");
 s=once(s,"d17oSyncCameraControl();\n}\nfunction toggleTexture(){","d17oSyncCameraControl();\nif(release)window.AstralAnimationEditRelease?.release?.('ufo-stopped');\n}\nfunction toggleTexture(){");
 return s;
});
assert.deepEqual(protectedFiles.map(hash),before);
console.log('EDIT_AFTER_ANIMATION01_BUILD_PASS '+JSON.stringify({sharedRelease:true,animatorCompleteAndStop:true,ufoCompleteAndStop:true,originalDraftNotBaked:true,reactorOfflineUnchanged:true}));
