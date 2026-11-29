import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {APPROVED_IMAGE as a,menuCore02Layout as layout} from './menu-core02-layout.mjs';

export function verifyMenuCore02Layout(){
 const contains=(outer,r)=>r.left>=outer.left-.001&&r.top>=outer.top-.001&&r.left+r.width<=outer.left+outer.width+.001&&r.top+r.height<=outer.top+outer.height+.001;
 const overlap=(a,b)=>a.left<b.left+b.width&&b.left<a.left+a.width&&a.top<b.top+b.height&&b.top<a.top+a.height;
 let n=0;
 for(const [w,h] of [[320,482],[393,787],[412,829],[850,326],[850,307],[850,682],[1280,720],[1920,994],[240,400]]){
  const q=layout(w,h);assert.ok(q,w+'x'+h);
  const stage={left:0,top:0,width:w,height:h};
  assert.ok(Math.abs(q.header.width/q.header.height-a.width/a.headerHeight)<1e-8,'uniform header scale');
  for(const name of ['title','left','right','nose']){assert.ok(contains(q.header,q[name]),name+' header bounds '+w+'x'+h);assert.ok(q[name].width>=44&&q[name].height>=44,name+' touch target');}
  assert.ok(!overlap(q.title,q.left)&&!overlap(q.title,q.right)&&!overlap(q.left,q.right)&&!overlap(q.nose,q.left)&&!overlap(q.nose,q.right)&&!overlap(q.title,q.nose),'distinct targets');
  assert.ok(contains(q.header,q.rabbit)&&contains(q.frame,q.canvas)&&contains(stage,q.frame));
  assert.ok(q.canvas.top>=q.header.height&&!overlap(q.header,q.canvas));
  n++;
 }
 assert.equal(layout(0,0),null);assert.equal(layout(200,150),null);assert.equal(layout(NaN,500),null);
 console.log('MENU-CORE02A1 layout geometry PASS '+(n+3)+' cases; no DOM or physical-device acceptance yet');
 // Never substitute a different image or enable the new skin on absence.
 const url=new URL('./menu-core02-approved.png',import.meta.url);
 if(!fs.existsSync(url)){console.log('MENU-CORE02A1 ASSET PENDING: exact approved PNG not yet in repo; existing UI unchanged');return false;}
 const bytes=fs.readFileSync(url);
 assert.equal(bytes.length,a.bytes,'approved image length');assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256,'approved image hash');
 assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(bytes.readUInt32BE(16),a.width);assert.equal(bytes.readUInt32BE(20),a.height);
 console.log('MENU-CORE02A1 approved image PASS (bytes, hash, dimensions)');return true;
}
