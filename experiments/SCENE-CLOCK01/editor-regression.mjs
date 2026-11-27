import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html=fs.readFileSync(process.argv[2] ?? 'dist/liitutaulu/index.html','utf8');
const script=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('function installEditor()'));
assert.ok(script);

class Node {
  children=[]; style={}; value=''; textContent='';
  constructor(tag){this.tag=tag;}
  append(node){this.children.push(node);if(this.tag==='select'&&this.children.length===1)this.first=node;}
  replaceChildren(){this.children=[];this.first=null;this.value='';}
  setAttribute(){}
  get options(){return this.children;}
  get valueAsNumber(){return Number(this.value);}
  checkValidity(){return this.valueAsNumber>=0&&this.valueAsNumber<=86400;}
  all(){return [this,...this.children.flatMap(n=>n.all())];}
}

function test(adventure) {
  const body=new Node('body');
  const document={body,documentElement:{lang:'fi'},createElement:t=>new Node(t)};
  const entries=[{id:'a',clip:'walk'},{id:'b',clip:'run'}];
  const window={AstralPreviewStorageUI03b:{isolated:true},AstralAnimationBridge:{resolve:id=>({name:id})}};
  let t=0,playCount=0;
  window.AstralAnimator={scene:()=>({entries}),previewAt:v=>{t=v;window.AstralClock07.sync(v);},play:()=>playCount++};
  const context={window,document,URLSearchParams,location:{search:'?clock08=1'+(adventure?'&seikkailu01=1':'')}};
  vm.runInNewContext(script,context);
  const api=window.AstralClock07,editor=window.AstralClock08;
  adventure?api.mount():editor.boardEnter();
  const nodes=(tag,label)=>body.all().filter(n=>n.tag===tag&&(label===undefined||n.textContent===label));
  const settings=()=>nodes('input').filter(n=>n.type==='number');
  const remove=()=>nodes('button','Poista');
  const add=(kind,start)=>{
    nodes('select')[0].value=kind;settings().at(-1).value=String(start);nodes('button','Lisää kohtaus')[0].onclick();
  };
  if(adventure) {
    assert.equal(remove().length,3);
    const reject=settings()[2];reject.value='20';reject.onchange();assert.equal(reject.value,'80');
    assert.match(nodes('output')[0].textContent,/Sama hahmo/);
    remove()[2].onclick();assert.equal(api.duration(),86);
    add('shark',86);assert.equal(api.duration(),164);
    api.sync(90);assert.equal(api.sample('shark',0,42),46);
    api.sync(15);assert.equal(api.sample('shark',0,42),49);
    const range=nodes('input').find(n=>n.type==='range');range.value='28';range.oninput();assert.equal(t,28);
    remove()[0].onclick();assert.equal(editor.nativeTime(28),0);
  } else {
    assert.ok(editor.empty());add('actor/a',0);add('actor/b',4);
    api.sync(7);assert.equal(editor.actorEntry(entries[0]).clock08Time,7);
    assert.equal(editor.actorEntry(entries[1]).clock08Time,3);
    assert.equal(editor.actorEntry(entries[1]).clip,'run');
    add('actor/b',8);assert.equal(remove().length,2);
    remove()[0].onclick();assert.equal(editor.actorEntry(entries[0]).clip,'idle');
    assert.equal(editor.actorEntry(entries[1]).clip,'run');
  }
  while(remove().length)remove()[0].onclick();
  assert.ok(editor.empty());assert.equal(api.duration(),0);
  assert.ok(nodes('button','Toista / tauko')[0].disabled);
  assert.equal(t,0);
  editor.hide();editor.boardEnter();assert.equal(body.children.length,1);
  assert.deepEqual(entries,[{id:'a',clip:'walk'},{id:'b',clip:'run'}]);
  console.log(adventure?'Adventure controls PASS':'Board controls PASS');
}
test(true);test(false);
