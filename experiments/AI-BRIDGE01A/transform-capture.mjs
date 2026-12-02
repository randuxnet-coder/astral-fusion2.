// Build only the experimental native editor. Keep receipts beside the existing
// undo slots so identical snapshots and unrelated edits cannot identify a command.
import fs from 'node:fs';
import vm from 'node:vm';

function createCapture(readContext,resolve){
 const receipts=new Map();
 let firstSlot=0;
 function current(target){
  const context=readContext();
  return context?.ok&&context.owners.some(owner=>owner.id===target)?context.project:null;
 }
 return {
  preview(group,indices,args){
   if(args.move.every(value=>value===0)&&args.degrees===0&&args.scale===1)return null;
   const target='group:'+group;
   const project=current(target);
   if(!project)return null;
   const members=resolve(target)?.indices;
   if(!Array.isArray(members)||members.length!==indices.length||
      !indices.every(index=>members.includes(index)))return null;
   const [dx,dy,dz]=args.move;
   const params=Object.freeze({dx,dy,dz,degrees:args.degrees,scale:args.scale,
    axis:'xyz'[args.axis],scaleAxis:args.scaleAxis===null?null:'xyz'[args.scaleAxis],unit:'native-xyz'});
   return Object.freeze({operation:'group.transform',target,project,params});
  },
  accept(receipt,length){
   if(receipt&&current(receipt.target)===receipt.project)receipts.set(firstSlot+length,receipt);
  },
  shift(){receipts.delete(++firstSlot);},
  undo(length){return receipts.delete(firstSlot+length);},
  list(){
   const context=readContext();
   if(!context?.ok)return [];
   return [...receipts.values()].filter(r=>r.project===context.project&&context.owners.some(o=>o.id===r.target));
  }
 };
}

function replaceExactly(source,from,to,count=1){
 if(source.split(from).length!==count+1)throw Error('Unexpected native capture anchor: '+from);
 return source.split(from).join(to);
}

export function installTransformCapture(){
 const engine='dist/liitutaulu/02cz-3d.js',panel='dist/liitutaulu/k055g-tools.js';
 let code=fs.readFileSync(engine,'utf8'),ui=fs.readFileSync(panel,'utf8');
 const patch=(from,to,count)=>{code=replaceExactly(code,from,to,count);};
 patch('const undoStack=[],redoStack=[];',`const undoStack=[],redoStack=[];
 const capture=(${createCapture})(()=>window.AstralProjectLibraryD16ZK?.readAIContext?.(),
  id=>window.AstralAnimationBridge?.resolve?.(id));`);
 patch('if(undoStack.length>30)undoStack.shift();','if(undoStack.length>30){undoStack.shift();capture.shift();}',3);
 patch('restoreEdit(undoStack.pop());',`const removedReceipt=capture.undo(undoStack.length);restoreEdit(undoStack.pop());
 if(removedReceipt)document.getElementById('astral-a2-captures')?.dispatchEvent(new Event('astral-receipts-changed'));`);
 patch('return {move:[dx,dy,dz],angle:degrees','return {move:[dx,dy,dz],degrees,angle:degrees');
 patch('function k055nPreview(v){','function k055nPreview(v){\n if(k055nPending)k055nPending.receipt=null;');
 patch("state.last={count:members.length,group:n3Id||'',pivot:state.pivot.slice()};",
       "state.last={count:members.length,group:n3Id||'',pivot:state.pivot.slice()};\n state.receipt=capture.preview(n3Id,indices,args);");
 patch('function k055nCommit(){','function k055nCommit(event){');
 patch('k055nPending=null;changed();return true;',`const receipt=k055nPending.receipt;
 k055nPending=null;changed();
 if(event instanceof MouseEvent&&event.isTrusted&&event.type==='click'&&event.currentTarget===document.getElementById('k055n-apply'))
  capture.accept(receipt,undoStack.length);
 return true;`);
 patch("version:'K055N',preview:k055nPreview","version:'K055N',acceptedSteps:capture.list,preview:k055nPreview");
 ui=replaceExactly(ui,"apply.addEventListener('click',()=>{\n  if(!scene.status().active)",
                      "apply.addEventListener('click',event=>{\n  if(!scene.status().active)");
 ui=replaceExactly(ui,"say(scene.commit()?tr('Tallennettu","say(scene.commit(event)?tr('Tallennettu");
 new vm.Script(code);new vm.Script(ui);
 fs.writeFileSync(engine,code);fs.writeFileSync(panel,ui);
}
