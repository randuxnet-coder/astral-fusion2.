import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {APPROVED_IMAGE as a,menuCore02Layout as layout} from './menu-core02-layout.mjs';

export function verifyMenuCore02Layout(){
 const contains=(outer,r)=>r.left>=outer.left-.001&&r.top>=outer.top-.001&&r.left+r.width<=outer.left+outer.width+.001&&r.top+r.height<=outer.top+outer.height+.001;
 const overlap=(a,b)=>a.left<b.left+b.width-.001&&b.left<a.left+a.width-.001&&a.top<b.top+b.height-.001&&b.top<a.top+a.height-.001;
 let n=0;
 for(const [w,h] of [[320,482],[393,787],[412,829],[850,326],[850,307],[850,203],[850,159],[850,682],[1280,720],[1920,994],[240,400]]){
  const q=layout(w,h);assert.ok(q,w+'x'+h);
  const stage={left:0,top:0,width:w,height:h};
  assert.ok(Math.abs(q.image.width/q.image.height-a.width/a.headerHeight)<1e-8,'uniform header scale');assert.ok(contains(q.header,q.image));
  for(const name of ['title','left','right','nose','structure','views']){assert.ok(contains(q.header,q[name]),name+' header bounds '+w+'x'+h);assert.ok(q[name].width>=44&&q[name].height>=44,name+' touch target');}
  assert.ok(!overlap(q.title,q.left)&&!overlap(q.title,q.right)&&!overlap(q.left,q.right)&&!overlap(q.nose,q.left)&&!overlap(q.nose,q.right)&&!overlap(q.title,q.nose),'distinct targets');
  for(const name of ['title','left','right','nose','rabbit','signature','canvas'])assert.ok(!overlap(q.structure,q[name]),'structure disjoint '+name+' '+w+'x'+h);
  assert.ok(q.structure.top+q.structure.height<=q.right.top+.001,'structure above B');
  for(const name of ['title','left','right','nose','rabbit','signature','canvas','structure'])assert.ok(!overlap(q.views,q[name]),'views disjoint '+name+' '+w+'x'+h);
  assert.ok(q.views.top+q.views.height<=q.left.top+.001,'views above A');
  assert.ok(contains(q.header,q.rabbit)&&contains(q.frame,q.canvas)&&contains(stage,q.frame));
  assert.ok(q.canvas.top>=q.header.height&&!overlap(q.header,q.canvas));
  // A3: the CSS border and logical XYZ input viewport must share the same insets.
  const inset=q.canvas.left-q.frame.left;
  assert.ok(Math.abs(inset-Math.round(inset))<1e-8,'whole CSS pixel inset');
  assert.ok(Math.abs(q.canvas.top-q.frame.top-inset)<1e-8,'top inset');
  assert.ok(Math.abs(q.frame.left+q.frame.width-q.canvas.left-q.canvas.width-inset)<1e-8,'right inset');
  assert.ok(Math.abs(q.frame.top+q.frame.height-q.canvas.top-q.canvas.height-inset)<1e-8,'bottom inset');
  for(const name of ['title','left','right','nose','rabbit'])assert.ok(!overlap(q[name],q.canvas),name+' outside input viewport');
  assert.equal(q.header.height,Math.max(q.image.height,88,102*q.scale),'signature never adds header height');
  assert.equal(q.frame.top,q.header.height,'no extra signature row');
  assert.ok(contains(stage,q.signature),'signature stage bounds');
  assert.ok(Math.abs(q.signature.left+q.signature.width/2-w/2)<.001,'signature centered below rabbit');
  assert.ok(q.signature.width>0&&q.signature.height>0&&q.signature.top>=q.nose.top+q.nose.height-.001,'signature below nose target');
  for(const name of ['title','left','right','nose','rabbit','canvas'])assert.ok(!overlap(q.signature,q[name]),'signature disjoint '+name+' '+w+'x'+h);
  n++;
 }
 assert.equal(layout(0,0),null);assert.equal(layout(200,150),null);assert.equal(layout(NaN,500),null);
 console.log('MENU-CORE02A1 layout geometry PASS '+(n+3)+' cases; no DOM or physical-device acceptance yet');
 // Never substitute a different image or enable the new skin on absence.
 const url=new URL('./menu-core02-approved.webp',import.meta.url);
 if(!fs.existsSync(url)){console.log('MENU-CORE02A1 ASSET PENDING: exact approved WebP not yet in repo; existing UI unchanged');return false;}
 const bytes=fs.readFileSync(url);
 assert.equal(bytes.length,a.bytes,'approved image length');assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256,'approved image hash');
 assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,16).toString(),'WEBPVP8X');assert.equal(bytes.readUIntLE(24,3)+1,a.width);assert.equal(bytes.readUIntLE(27,3)+1,a.height);
 console.log('MENU-CORE02A1 approved image PASS (bytes, hash, dimensions)');return true;
}
