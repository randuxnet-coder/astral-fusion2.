import assert from 'node:assert/strict';
import vm from 'node:vm';
import {diceFixture} from './test-dice01.mjs';
import {projection} from './menu-core02-projection.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
export function verifyDiceFixture(nativeSkinSource){
 // Native skin also installs unrelated browser UI. Mark just those two
 // existing UI nodes as mounted; execute the full unmodified geometry source.
 const window={},document={
  getElementById:id=>id==='k055f-explode-library'?{}:null,
  querySelector:selector=>selector==='script[data-astral-k055g]'?{}:null
 };
 vm.runInNewContext(nativeSkinSource,{window,document});
 assert.equal(typeof window.AstralSkin?.polygons,'function');
 for(const size of [.4,.8,1.2]){
  const d=diceFixture(size);
  const body=d.strokes[0];
  assert.equal(d.strokes.length,25);
  assert.equal(body.points.length,8);assert.equal(body.edges.length,12);assert.equal(body.skin.faces.length,12);
  for(let k=0;k<3;k++){
   near(Math.min(...body.points.map(p=>p[k])),-size/2);
   near(Math.max(...body.points.map(p=>p[k])),size/2);
  }
  assert.equal(d.sides.reduce((n,f)=>n+f.centers.length,0),21);
  const map=new Map(d.sides.map(s=>[s.direction,s]));
  for(const [a,b] of [['front','back'],['left','right'],['top','bottom']])assert.equal(map.get(a).value+map.get(b).value,7);
  for(const s of d.sides){
   assert.equal(s.centers.length,s.value);
   const p=projection({direction:s.direction,width:393,height:873});
   const n=p.basis().normal;
   n.forEach((v,i)=>near(v,s.normal[i]));
   const distinct=new Set();
   for(const c of s.centers){
    const q=p.project(c);near(q.depth,size*.503);
    distinct.add(q.x.toFixed(5)+','+q.y.toFixed(5));
   }
   assert.equal(distinct.size,s.value);
   for(const point of body.points){
    const a=p.project(point),b=p.project(point.map((x,k)=>x+n[k]*size*2));
    near(a.x,b.x);near(a.y,b.y);near(b.depth-a.depth,size*2);
   }
  }
  const marks=d.strokes.filter(s=>s.name.startsWith('dice-corner-'));
  assert.deepEqual(marks.map(s=>s.name),['dice-corner-front','dice-corner-right','dice-corner-top']);
  for(const s of d.strokes){
   assert.ok(s.points.every(p=>p.length===3&&p.every(Number.isFinite)));
   assert.ok(s.edges.every(e=>e.length===2&&e.every(i=>Number.isInteger(i)&&i>=0&&i<s.points.length)));
   assert.ok(s.skin.faces.every(f=>f.length===3&&f.every(i=>Number.isInteger(i)&&i>=0&&i<s.points.length)));
   assert.equal(window.AstralSkin.polygons(s).length,s.skin.faces.length,s.name);
  }
  assert.deepEqual(d.route,[[-2,0,0],[2,0,0],[2,2,0],[2,2,2],[-2,0,-2],[-2,0,0]].map(p=>p.map(x=>x*size)));
  const copy=diceFixture(size);assert.deepEqual(copy,d);d.strokes[0].points[0][0]=42;assert.notEqual(copy.strokes[0].points[0][0],42);
 }
 for(const v of [0,-1,Infinity,NaN,3])assert.throws(()=>diceFixture(v),RangeError);
 console.log('TEST-DICE01a PASS native stroke/skin geometry, 21 pips, corner, six XYZ projections, route data, independent copies; no live scene acceptance');
 return true;
}
