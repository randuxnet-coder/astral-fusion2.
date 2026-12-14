import test from 'node:test';
import assert from 'node:assert/strict';
import {createWizardExitGaze} from './wizard-exit-gaze.mjs';

test('wizard waits for the mobile crane position instead of facing the old tower crane',()=>{
 const gaze=createWizardExitGaze();gaze.begin();
 const wizard={x:0,z:0,yaw:0};
 const waiting=gaze.step({wizard,crane:null,dt:.05});
 assert.equal(waiting.phase,'waiting-for-crane');
 assert.equal(wizard.yaw,0);
});

test('wizard smoothly turns toward the current mobile crane and holds the gaze',()=>{
 const gaze=createWizardExitGaze({turnRate:8,holdSeconds:.2});gaze.begin();
 const wizard={x:0,z:0,yaw:0},crane={x:10,z:0};
 let result;
 for(let i=0;i<80;i++)result=gaze.step({wizard,crane,dt:.05});
 assert.ok(Math.abs(Math.atan2(Math.sin(wizard.yaw-Math.PI/2),Math.cos(wizard.yaw-Math.PI/2)))<.04);
 assert.equal(result.phase,'done');
 assert.equal(result.active,false);
});

test('wizard tracks a moving mobile crane while turning',()=>{
 const gaze=createWizardExitGaze({turnRate:8});gaze.begin();
 const wizard={x:0,z:0,yaw:0};
 gaze.step({wizard,crane:{x:10,z:0},dt:.05});
 const before=wizard.yaw;
 gaze.step({wizard,crane:{x:-10,z:0},dt:.05});
 assert.notEqual(wizard.yaw,before);
});
