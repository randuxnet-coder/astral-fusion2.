import assert from 'node:assert/strict';
import {buildSessionAIExample,readSessionAIExample,sessionShapeChoices} from './session-ai-draft.mjs';
const context={ok:true,project:'project-a',revision:null,executionEnabled:false};
const source=buildSessionAIExample(context.project);
for(const shape of sessionShapeChoices()){
 const result=readSessionAIExample(buildSessionAIExample(context.project,shape),context);
 assert.deepEqual(result,{operation:'ai.shape-example',project:context.project,shape});
 assert.ok(Object.isFrozen(result));
}
for(const bad of ['{',' '.repeat(1025),buildSessionAIExample('project-b'),buildSessionAIExample(context.project,'unknown'),
 ...['target','revision','steps','url','script'].map(k=>JSON.stringify({...JSON.parse(source),[k]:'unexpected'}))])
 assert.equal(readSessionAIExample(bad,context),null);
for(const bad of [null,{...context,ok:false},{...context,executionEnabled:true},{...context,project:'project-b'}])
 assert.equal(readSessionAIExample(source,bad),null);
console.log('Local, targetless AI example accepts no project revision, targets, commands or scripts PASS');
