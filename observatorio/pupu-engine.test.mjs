import test from "node:test";
import assert from "node:assert/strict";
import {MAPS,createGame,tileAt,isWalkable,movePlayer,enterTunnel,deliverLargeCarrot,
 makeGuideProposal,acceptGuideProposal,serializeGame,restoreGame} from "./pupu-engine.mjs";
test("molemmat maailmat ovat suorakulmaisia ja niissä on useita tunneleita",()=>{
 for(const rows of Object.values(MAPS)){assert.equal(rows.length,13);assert.ok(rows.every(r=>r.length===20));}
 assert.equal([...MAPS.surface.join("")].filter(c=>c==="H").length,2);
 assert.equal([...MAPS.underground.join("")].filter(c=>c==="H").length,2);
 assert.equal([...MAPS.sky.join("")].filter(c=>c==="H").length,1);
 assert.equal(MAPS.sky[1][18],"B");
});
test("maanalaisen ja taivastason tehtäviin on esteetön reitti",()=>{
 const reachable=(scene,start,target)=>{
  const queue=[start],seen=new Set([start.x+","+start.y]);
  for(let i=0;i<queue.length;i++){
   const p=queue[i];if(p.x===target.x&&p.y===target.y)return true;
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const x=p.x+dx,y=p.y+dy,key=x+","+y;
    if(!seen.has(key)&&isWalkable(scene,x,y)){seen.add(key);queue.push({x,y});}
   }
  }
  return false;
 };
 assert.ok(reachable("underground",{x:1,y:11},{x:10,y:11}));
 assert.ok(reachable("underground",{x:10,y:11},{x:1,y:1}));
 assert.ok(reachable("sky",{x:1,y:11},{x:18,y:1}));
 assert.ok(reachable("sky",{x:18,y:1},{x:1,y:11}));
});
test("pieni porkkana antaa pisteitä ja hyppyvoimaa",()=>{
 const s=createGame();s.x=2;s.y=1;const n=movePlayer(s,"right");
 assert.equal(n.score,10);assert.equal(n.smallCollected,1);assert.equal(n.boost,2);
});
test("kolo vaihtaa pinnan ja maanalaisen välillä",()=>{
 const s=createGame();s.x=1;s.y=2;const n=enterTunnel(s);
 assert.equal(n.scene,"underground");assert.equal(tileAt(n.scene,n.x,n.y),"H");
 const back=enterTunnel(n);assert.equal(back.scene,"surface");
});
test("molemmat tunneliparit toimivat molempiin suuntiin",()=>{
 const left=createGame();left.x=1;left.y=2;
 const leftIn=enterTunnel(left);assert.equal(leftIn.scene,"underground");assert.equal(tileAt(leftIn.scene,leftIn.x,leftIn.y),"H");
 const leftOut=enterTunnel(leftIn);assert.equal(leftOut.scene,"surface");assert.equal(tileAt(leftOut.scene,leftOut.x,leftOut.y),"H");
 const right=createGame();right.x=10;right.y=9;
 const rightIn=enterTunnel(right);assert.equal(rightIn.scene,"underground");assert.equal(rightIn.x,16);assert.equal(rightIn.y,11);assert.equal(tileAt(rightIn.scene,rightIn.x,rightIn.y),"H");
 const rightOut=enterTunnel(rightIn);assert.equal(rightOut.scene,"surface");assert.equal(rightOut.x,10);assert.equal(rightOut.y,9);assert.equal(tileAt(rightOut.scene,rightOut.x,rightOut.y),"H");
});
test("törmäys tarkistetaan pelaajan liikkeen jälkeen sekä parittomilla että parillisilla vuoroilla",()=>{
 const odd=createGame();odd.foxes=[{x:3,y:2}];odd.snakes=[];
 const oddHit=movePlayer(odd,"right");assert.equal(oddHit.lives,2);assert.equal(oddHit.x,2);assert.equal(oddHit.y,2);
 const even=createGame();even.turn=1;even.foxes=[{x:4,y:2}];even.snakes=[];
 const evenHit=movePlayer(even,"right");assert.equal(evenHit.lives,2);assert.equal(evenHit.x,2);assert.equal(evenHit.y,2);
});
test("maanalaisen tason porkkana avaa taivastason ja taivaan porkkana päättää pelin",()=>{
 const s=createGame();s.scene="underground";s.level=2;s.x=9;s.y=11;s.snakes=[];
 const carrying=movePlayer(s,"right");assert.equal(carrying.bigCarrot,true);
 carrying.x=2;carrying.y=1;const atNest=movePlayer(carrying,"left");
 const sky=deliverLargeCarrot(atNest);assert.equal(sky.stored,1);assert.equal(sky.won,false);
 assert.equal(sky.scene,"sky");assert.equal(sky.level,3);assert.equal(sky.x,1);assert.equal(sky.y,11);
 sky.birds=[];sky.x=17;sky.y=1;const skyCarrot=movePlayer(sky,"right");assert.equal(skyCarrot.bigCarrot,true);
 skyCarrot.x=2;skyCarrot.y=11;const skyNest=movePlayer(skyCarrot,"left");
 const done=deliverLargeCarrot(skyNest);assert.equal(done.stored,2);assert.equal(done.won,true);assert.equal(done.over,true);
});
test("taivastason AI-opas ehdottaa taivaan porkkanaa ja paluupesää",()=>{
 const s=createGame();s.scene="sky";s.level=3;s.birds=[];
 const carrot=makeGuideProposal(s);assert.deepEqual(carrot.target,{scene:"sky",x:18,y:1});
 s.bigCarrot=true;const home=makeGuideProposal(s);assert.deepEqual(home.target,{scene:"sky",x:1,y:11});
});
test("AI-mockin hyväksytty reittimerkki ei siirrä pupua eikä muuta pisteitä",()=>{
 const s=createGame();const p=makeGuideProposal(s);const result=acceptGuideProposal(s,p);
 assert.equal(result.ok,true);assert.equal(result.state.x,s.x);assert.equal(result.state.y,s.y);
 assert.equal(result.state.score,s.score);assert.deepEqual(result.state.guideTarget,p.target);
});
test("virheellinen AI-ehdotus hylätään",()=>{
 const s=createGame();const r=acceptGuideProposal(s,{schema:"astral.chase.proposal.v1",kind:"teleport",target:{scene:"surface",x:9,y:9},reason:"x"});
 assert.equal(r.ok,false);assert.equal(r.state.x,s.x);
});
test("tallennus palautuu, mutta virheellinen data ei",()=>{
 const s=createGame();const saved=restoreGame(serializeGame(s));assert.equal(saved.scene,"surface");
 const sky=restoreGame(serializeGame({...s,scene:"sky",level:3,x:1,y:11}));assert.equal(sky.scene,"sky");assert.equal(sky.level,3);
 assert.equal(restoreGame('{"schema":"astral.chase.save.v1","x":999}'),null);
});


test("Taivas ja Helvetti ovat erilliset, saavutettavat ylä- ja alahaarat",()=>{
 const reachable=(scene,start,target)=>{
  const queue=[start],seen=new Set([start.x+","+start.y]);
  for(let i=0;i<queue.length;i++){
   const p=queue[i];if(p.x===target.x&&p.y===target.y)return true;
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const x=p.x+dx,y=p.y+dy,key=x+","+y;
    if(!seen.has(key)&&isWalkable(scene,x,y)){seen.add(key);queue.push({x,y});}
   }
  }return false;
 };
 for(const scene of ["heaven","hell"]){assert.equal(MAPS[scene].length,13);assert.ok(MAPS[scene].every(r=>r.length===20));}
 assert.ok(reachable("underground",{x:1,y:11},{x:1,y:7}));
 assert.ok(reachable("underground",{x:1,y:11},{x:18,y:7}));
 assert.ok(reachable("heaven",{x:1,y:1},{x:18,y:11}));
 assert.ok(reachable("hell",{x:18,y:11},{x:1,y:1}));
 const up=createGame();up.scene="underground";up.level=2;up.x=1;up.y=7;
 const heaven=enterTunnel(up);assert.equal(heaven.scene,"heaven");assert.equal(heaven.level,4);
 const atHeavenExit={...heaven,x:18,y:11};const backUp=enterTunnel(atHeavenExit);assert.equal(backUp.scene,"underground");assert.equal(backUp.x,1);assert.equal(backUp.y,7);
 const down=createGame();down.scene="underground";down.level=2;down.x=18;down.y=7;
 const hell=enterTunnel(down);assert.equal(hell.scene,"hell");assert.equal(hell.level,5);
 const atHellExit={...hell,x:1,y:1};const backDown=enterTunnel(atHellExit);assert.equal(backDown.scene,"underground");assert.equal(backDown.x,18);assert.equal(backDown.y,7);
 assert.equal(restoreGame(serializeGame(heaven)).scene,"heaven");
 assert.equal(restoreGame(serializeGame(hell)).level,5);
});

import {readFileSync} from "node:fs";
test("Observatorio avaa pelin ja AI pysyy paikallisena mockina",()=>{
 const landing=readFileSync(new URL("./index.html",import.meta.url),"utf8");
 const page=readFileSync(new URL("./pupu-ja-pako.html",import.meta.url),"utf8");
 assert.ok(landing.includes("pupu-ja-pako.html"));
 assert.ok(page.includes('from "./pupu-engine.mjs"'));
 assert.ok(page.includes("paikallinen, deterministinen AI-mock"));
 assert.ok(page.includes("id=\"ai-intro\""));
 assert.ok(page.includes("document.querySelector(\"#ai-intro\").hidden=state.smallCollected>0"));
 assert.ok(page.includes("3 · Taivas"));
 assert.ok(page.includes("4 · Taivaan haara"));
 assert.ok(page.includes("5 · Helvetin haara"));
 assert.ok(page.includes("Nousit Taivaan sokkeloon."));
 assert.ok(page.includes("function bird(p)"));
 assert.ok(page.includes('if(big){'));
 assert.ok(page.includes('ctx.shadowColor="#ffd45c"'));
 assert.ok(page.includes('ctx.fillStyle="#f5a623"'));
 assert.equal(page.includes("Pupu ja pako · TESTI33"),false);
 assert.equal(/fetch\s*\(/.test(page),false);
});
