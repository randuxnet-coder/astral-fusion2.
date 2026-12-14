'use strict';
const assert=require('node:assert/strict');
global.window={};
require('../d16v-house-services.js');
const api=global.window.AstralHouseServicesD16V;
assert.ok(api,'D16V API installed');
const plan=api.createPlan();
assert.equal(plan.groups.length,5);
const result=api.validateFlow(plan);
assert.equal(result.ok,true,JSON.stringify(result.failed));
assert.equal(result.failed.length,0);
for(const group of plan.groups.filter(g=>['jätevesi','sadevesi','salaojat'].includes(g.key))){
  assert.ok(group.parts.length>0,group.key);
}
console.log('D16V PASS: 5 service groups; all gravity-drain segments descend.');
