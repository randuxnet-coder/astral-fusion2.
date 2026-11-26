/* OBS-XYZ01 — bounded native Astral XYZ model; low-poly reconstruction, not photorealistic. */
export function makeScene(){
 const parts=[], TAU=Math.PI*2;
 const C={wood:"#563426",dark:"#261b20",gold:"#cda34c",brass:"#ae792d",violet:"#41235e",purple:"#593473",skin:"#bc8a72",hair:"#493931",beard:"#9d9991",white:"#e6dfce",black:"#211c1c",red:"#9b3026",dragonbelly:"#bd7940",stone:"#504c50",blue:"#142747",glass:"#203858",paper:"#d3bd91"};
 const round=v=>+v.toFixed(5);
 const add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,b)=>a.map(x=>x*b),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));
 function mesh(group,name,points,faces,color){
  const edges=[],seen=new Set();
  for(const f of faces)for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length],k=[a,b].sort((x,y)=>x-y).join(":");if(!seen.has(k)){seen.add(k);edges.push([a,b]);}}
  parts.push({plane:1,shape:"polyline",name,actorName:group,_n3:"n3-obsxyz01-"+group,sourceId:"obsxyz01-"+parts.length,points:points.map(p=>p.map(round)),edges,color,width:.004,skin:{kind:"solid",layout:"faces",faces}});
 }
 function box(g,n,c,d,col){
  const p=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(a=>a.map((v,i)=>c[i]+v*d[i]/2));
  mesh(g,n,p,[[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]],col);
 }
 function ball(g,n,c,r,col,N=12,T=7,tilt=0){
  const rot=p=>[p[0]*Math.cos(tilt)-p[1]*Math.sin(tilt),p[0]*Math.sin(tilt)+p[1]*Math.cos(tilt),p[2]];
  const p=[add(c,rot([0,r[1],0]))],f=[];
  for(let j=1;j<T;j++)for(let i=0;i<N;i++){const t=Math.PI*j/T,a=TAU*i/N;p.push(add(c,rot([r[0]*Math.sin(t)*Math.cos(a),r[1]*Math.cos(t),r[2]*Math.sin(t)*Math.sin(a)])));}
  const bot=p.length;p.push(add(c,rot([0,-r[1],0])));
  for(let i=0;i<N;i++){const k=(i+1)%N;f.push([0,1+k,1+i]);for(let j=0;j<T-2;j++){const a=1+j*N+i,b=1+j*N+k;f.push([a,b,b+N,a+N]);}f.push([bot,bot-N+i,bot-N+k]);}
  mesh(g,n,p,f,col);
 }
 function tube(g,n,a,b,r0,r1,col,N=10){
  const u=unit(sub(b,a)),v=unit(cross(u,Math.abs(u[1])>.85?[1,0,0]:[0,1,0])),w=cross(u,v);
  const p=[...Array.from({length:N},(_,i)=>add(a,add(mul(v,r0*Math.cos(TAU*i/N)),mul(w,r0*Math.sin(TAU*i/N))))),...Array.from({length:N},(_,i)=>add(b,add(mul(v,r1*Math.cos(TAU*i/N)),mul(w,r1*Math.sin(TAU*i/N)))))];
  const f=[Array.from({length:N},(_,i)=>N-1-i),Array.from({length:N},(_,i)=>N+i)];
  for(let i=0;i<N;i++){const k=(i+1)%N;f.push([i,k,k+N,i+N]);}mesh(g,n,p,f,col);
 }
 function ring(g,n,c,R,r,col,axis="z",N=16,M=5){
  const p=[],f=[];for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=TAU*i/N,b=TAU*j/M,q=[(R+r*Math.cos(b))*Math.cos(a),(R+r*Math.cos(b))*Math.sin(a),r*Math.sin(b)];p.push(add(c,axis==="y"?[q[0],q[2],q[1]]:axis==="x"?[q[2],q[0],q[1]]:q));}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++)f.push([i*M+j,((i+1)%N)*M+j,((i+1)%N)*M+(j+1)%M,i*M+(j+1)%M]);mesh(g,n,p,f,col);
 }
 const line=(g,n,a,b,c,r=.018)=>tube(g,n,a,b,r,r,c,6);
 // Open-front study: all surfaces are native editable 3D; no background image.
 const room="Observatorio – huone";
 box(room,"Lattia",[0,-1.39,0],[5.1,.16,4.15],C.wood);
 box(room,"Takaseinä",[0,.15,-2.05],[5.1,2.95,.13],C.stone);
 box(room,"Vasen seinä",[-2.53,.15,-.75],[.13,2.95,2.6],C.stone);
 for(let i=0;i<9;i++)box(room,"Lattialauta "+(i+1),[-2.26+i*.56,-1.30,0],[.54,.025,4.04],i%2?"#704a33":"#62412d");
 box(room,"Matto",[0,-1.25,.28],[3.75,.035,2.8],"#383356");
 for(const x of [-1.83,1.83])box(room,"Maton kultareuna",[x,-1.224,.28],[.045,.02,2.77],C.gold);
 for(const z of [-1.08,1.64])box(room,"Maton kultareuna",[0,-1.224,z],[3.7,.02,.045],C.gold);
 const window="Tähtikupolin ikkuna";
 box(window,"Yötaivas",[.85,.31,-1.968],[2.08,2.35,.05],C.blue);
 for(const x of [-.22,.85,1.92])box(window,"Messinkipystylista",[x,.31,-1.92],[.045,2.37,.08],C.brass);
 for(const y of [-.86,-.1,.68,1.49])box(window,"Messinkivaakalista",[.85,y,-1.92],[2.2,.045,.08],C.brass);
 ball(window,"Kuu",[1.45,1.0,-1.921],[.23,.23,.025],"#c5d8ea",16,8);
 for(let i=0;i<16;i++){const x=.85+.90*Math.sin(i*12.9898),y=.35+1.06*Math.sin(i*7.31+.8);ball(window,"Tähti "+i,[x,y,-1.915],[.012,.012,.006],"#ecd7a3",5,3);}
 const shelf="Kirjahyllyt";
 for(const [x,z] of [[-1.48,-1.79],[-2.36,-.55]]){
  const side=x<-2;const w=side?.34:1.45,d=side?1.45:.34;
  box(shelf,"Hyllyn tausta",[x,.09,z],[w,2.7,d],C.dark);
  for(let j=0;j<5;j++){let y=-1.17+j*.58;box(shelf,"Hyllylevy",[x,y,z+(side?0:.18)],[w+.08,.07,d+.17],C.wood);
   for(let i=0;i<7;i++){const h=.25+(i%3)*.08;const c=side?[x+.17,y+.06+h/2,z-.58+i*.18]:[x-.60+i*.18,y+.06+h/2,z+.22];box(shelf,"Kirja "+j+"."+i,c,side?[.24,h,.14]:[.14,h,.24],[C.violet,"#78442f","#394650","#7b693c","#493428"][i%5]);}
  }
 }
 const desk="Työpöytä";
 box(desk,"Pöytälevy",[0,-.32,.55],[2.75,.14,1.43],C.wood);
 for(const x of [-1.18,1.18])for(const z of [-.04,1.14])box(desk,"Pöydän jalka",[x,-.87,z],[.17,1,.17],C.dark);
 box(desk,"Pöydän etusarja",[0,-.49,1.15],[2.61,.20,.13],C.dark);
 for(const x of [-.69,0,.69])box(desk,"Laatikon etusarja",[x,-.48,1.226],[.62,.15,.025],C.wood);
 const chair="Velhon tuoli";box(chair,"Istuin",[0,-.67,-.52],[.85,.15,.8],C.dark);ball(chair,"Nahkaselkänoja",[0,.19,-.88],[.54,.74,.115],"#513123",14,8);for(const x of [-.38,.38])for(const z of [-.8,-.26])box(chair,"Tuolin jalka",[x,-.99,z],[.12,.7,.12],C.wood);
 const telescope="Messinkikaukoputki",a=[1.73,.16,-.7],b=[1.54,1.10,-1.56];
 tube(telescope,"Kaukoputken runko",a,b,.18,.25,C.brass,18);
 for(const t of [.12,.55,.91]){const p=add(a,mul(sub(b,a),t));tube(telescope,"Messinkivanne",add(p,mul(unit(sub(b,a)),-.035)),add(p,mul(unit(sub(b,a)),.035)),.235+t*.045,.235+t*.045,C.gold,18);}
 tube(telescope,"Objektiivi",b,add(b,mul(unit(sub(b,a)),.025)),.225,.225,"#39546d",18);
 tube(telescope,"Okulaari",a,add(a,mul(unit(sub(b,a)),-.17)),.09,.07,C.dark,12);
 tube(telescope,"Jalustan pylväs",[1.73,-.97,-.7],[1.73,.11,-.7],.10,.08,C.brass,12);
 for(let i=0;i<3;i++){let q=TAU*i/3;line(telescope,"Jalustan jalka",[1.73,-.66,-.7],[1.73+.45*Math.cos(q),-1.29,-.7+.45*Math.sin(q)],C.brass,.065);}
 const wizard="Taikuri";
 ball(wizard,"Viitan vartalo",[0,.05,-.46],[.49,.61,.28],C.violet,18,10);
 ball(wizard,"Huppu",[0,.83,-.55],[.39,.48,.30],C.violet,18,10);
 ball(wizard,"Pää",[0,.84,-.31],[.26,.35,.23],C.skin,20,12);
 ball(wizard,"Hiukset",[0,1.07,-.39],[.28,.13,.23],C.hair,16,8);
 for(const x of [-.24,.24])ball(wizard,"Hiussuortuva",[x,.86,-.35],[.065,.28,.16],C.hair,12,7);
 ball(wizard,"Parta",[0,.48,-.15],[.225,.29,.15],C.beard,18,10);
 for(let i=0;i<11;i++){const x=(i-5)*.033;line(wizard,"Partasuortuva",[x,.62,-.02],[x*.72,.27,-.055],i%2?"#c6beb2":"#786b61",.011);}
 ball(wizard,"Nenä",[0,.82,-.075],[.058,.085,.068],C.skin,12,8);
 for(const x of [-.102,.102]){ball(wizard,"Silmä",[x,.91,-.105],[.06,.028,.025],C.white,12,6);ball(wizard,"Iiris",[x,.91,-.08],[.017,.017,.008],"#486575",10,5);ball(wizard,"Pupilli",[x,.91,-.073],[.008,.01,.004],C.black,8,4);ball(wizard,"Kulmakarva",[x,.969,-.105],[.073,.015,.025],C.hair,12,5);}
 for(const sign of [-1,1])ball(wizard,"Viiksi",[sign*.072,.719,-.075],[.082,.027,.055],C.hair,12,6,sign*.12);
 ball(wizard,"Suu",[0,.675,-.04],[.071,.018,.02],"#6d3d3b",12,5);
 // One arm on desk, the other searches the hood. Separate fingers are editable.
 tube(wizard,"Oikea hiha",[-.38,.25,-.42],[-.55,-.12,.09],.19,.16,C.purple,14);
 tube(wizard,"Oikea kyynärvarsi",[-.55,-.12,.09],[-.27,-.235,.58],.15,.115,C.purple,14);
 tube(wizard,"Kultainen kalvosin",[-.31,-.23,.51],[-.25,-.23,.64],.12,.11,C.gold,14);
 ball(wizard,"Oikea kämmen",[-.20,-.19,.69],[.105,.055,.13],C.skin,14,7);
 for(let i=0;i<5;i++)tube(wizard,"Oikea sormi "+(i+1),[-.30+i*.045,-.18,.72],[-.32+i*.05,-.21,.85-(i===0||i===4?.05:0)],.021,.015,C.skin,8);
 tube(wizard,"Vasen hiha",[.38,.20,-.43],[.67,.50,-.25],.19,.155,C.purple,14);
 tube(wizard,"Vasen kyynärvarsi",[.67,.50,-.25],[.39,1.10,-.20],.15,.105,C.purple,14);
 ball(wizard,"Vasen kämmen",[.35,1.14,-.22],[.10,.055,.11],C.skin,14,7);
 for(let i=0;i<5;i++)tube(wizard,"Vasen sormi "+(i+1),[.31+i*.027,1.16,-.17],[.21+i*.027,1.22,-.24],.017,.013,C.skin,8);
 for(const s of [-1,1]){line(wizard,"Viitan kultakirjailu",[s*.38,.43,-.24],[s*.22,-.46,-.19],C.gold,.015);ring(wizard,"Viitan tähtikoriste",[s*.30,.06,-.19],.055,.009,C.gold,"z",10,4);}
 const cat="Kissa";
 ball(cat,"Vartalo",[-1.02,-.035,.63],[.27,.23,.38],"#776a59",16,9);
 ball(cat,"Pää",[-1.05,.10,.98],[.20,.18,.17],"#837566",16,9);
 for(const s of [-1,1]){tube(cat,"Korva",[-1.05+s*.12,.20,.96],[-1.05+s*.14,.37,.96],.075,.012,"#60534b",9);ball(cat,"Silmä",[-1.05+s*.075,.13,1.128],[.045,.028,.018],"#abb864",10,6);ball(cat,"Pupilli",[-1.05+s*.075,.13,1.144],[.009,.024,.006],C.black,8,4);ball(cat,"Etutassu",[-1.05+s*.12,-.19,1.02],[.075,.055,.12],"#b1a18c",12,7);}
 ball(cat,"Kuono",[-1.05,.052,1.12],[.095,.058,.05],"#dbd0b8",12,7);ball(cat,"Nenä",[-1.05,.086,1.166],[.033,.020,.02],"#9c655d",10,5);
 for(let i=0;i<5;i++)ring(cat,"Turkin juova "+i,[-1.02,-.035,.38+i*.105],.19,.009,"#4e443d","z",14,4);
 const tail=[[-1.12,.02,.29],[-1.33,.05,.14],[-1.52,.18,.22],[-1.6,.30,.38]];for(let i=1;i<tail.length;i++)tube(cat,"Häntä "+i,tail[i-1],tail[i],.055-.008*i,.049-.008*i,"#746455",10);
 const rabbit="Pupu";
 ball(rabbit,"Vartalo",[1.02,-.04,.78],[.21,.23,.26],C.white,16,9);
 ball(rabbit,"Pää",[1.02,.20,.87],[.17,.18,.16],C.white,16,9);
 for(const s of [-1,1]){ball(rabbit,"Korva",[1.02+s*.105,.49,.85],[.061,.25,.046],C.white,12,8,-s*.19);ball(rabbit,"Korvan sisäpuoli",[1.02+s*.105,.49,.887],[.035,.19,.015],"#cda8a3",12,7,-s*.19);ball(rabbit,"Silmä",[1.02+s*.068,.23,1.014],[.025,.029,.015],C.black,10,6);ball(rabbit,"Etutassu",[1.02+s*.095,-.18,.98],[.064,.058,.10],C.white,12,7);ring(rabbit,"Lukulasien linssikehys",[1.02+s*.075,.23,1.035],.057,.009,C.brass,"z",18,5);}
 line(rabbit,"Lasien silta",[.999,.23,1.035],[1.041,.23,1.035],C.brass,.008);
 ball(rabbit,"Nenä",[1.02,.14,1.026],[.027,.022,.018],"#c89991",10,5);
 ball(rabbit,"Häntä",[1.03,-.06,.52],[.09,.085,.075],C.white,12,6);
 const dragon="Lohikäärme";
 ball(dragon,"Vartalo",[-1.32,.02,-.76],[.35,.64,.29],C.red,16,10);
 ball(dragon,"Kaula",[-1.33,.67,-.70],[.22,.50,.21],C.red,16,9,-.18);
 ball(dragon,"Pää",[-1.22,1.09,-.49],[.24,.24,.30],C.red,16,9);
 ball(dragon,"Kuono",[-1.20,1.00,-.21],[.17,.115,.26],C.red,16,8);
 ball(dragon,"Leuka",[-1.20,.915,-.24],[.15,.07,.21],C.dragonbelly,14,7);
 for(const s of [-1,1]){const x=-1.22+s*.18;tube(dragon,"Sarvi",[x,1.24,-.59],[x+s*.08,1.56,-.76],.065,.009,"#d2ae7b",12);ball(dragon,"Silmä",[x,1.11,-.27],[.048,.035,.035],"#d4a93d",12,7);ball(dragon,"Pupilli",[x,1.11,-.242],[.012,.027,.01],C.black,10,6);}
 for(let i=0;i<5;i++){const y=.25+i*.17;tube(dragon,"Selkäpiikki "+i,[-1.42,y,-.93],[-1.48,y+.1,-1.08],.065,.008,"#c65b30",8);}
 for(let i=0;i<4;i++)ball(dragon,"Vatsalevy "+i,[-1.30,-.21+i*.16,-.50],[.22,.10,.04],C.dragonbelly,12,6);
 tube(dragon,"Etujalka",[-1.13,.36,-.62],[-.72,.36,-.39],.11,.08,C.red,12);ball(dragon,"Kynsikäsi",[-.70,.35,-.38],[.12,.06,.10],C.red,12,6);
 for(let i=0;i<3;i++)tube(dragon,"Kynsi "+i,[-.76+i*.065,.36,-.31],[-.76+i*.065,.33,-.22],.018,.005,"#d6c1a4",8);
 mesh(dragon,"Vasen siipi",[[-1.48,.43,-.88],[-1.95,1.22,-1.12],[-2.09,.65,-.85],[-1.88,.19,-.81],[-1.52,.03,-.85],[-1.45,.40,-.72]],[[0,1,2],[0,2,3],[0,3,4],[0,4,5]],"#713032");
 line(dragon,"Siiven luu",[-1.48,.43,-.88],[-1.95,1.22,-1.12],C.red,.045);line(dragon,"Siiven luu",[-1.48,.43,-.88],[-2.09,.65,-.85],C.red,.035);
 const props="Tutkimusvälineet";
 box(props,"Muistivihko",[.35,-.23,.53],[.38,.035,.49],"#553a30");
 for(const z of [.31,.75])box(props,"Muistivihon kultareuna",[.35,-.209,z],[.34,.008,.018],C.gold);
 box(props,"Tähtikartta",[.01,-.237,.87],[.63,.012,.35],C.paper);
 for(const x of [-.19,.0,.19])ring(props,"Tähtikartan piirros",[x,-.225,.87],.067,.004,"#836747","y",12,4);
 for(let i=0;i<3;i++)box(props,"Kirjapino "+i,[1.17,-.22+i*.08,.30],[.39,.07,.34],[C.violet,"#6b4632","#34495e"][i]);
 ball(props,"Maapallo",[.99,.04,1.05],[.16,.16,.16],"#96723f",16,9);tube(props,"Maapallon jalka",[.99,-.25,1.05],[.99,-.08,1.05],.10,.04,C.brass,12);
 ring(props,"Maapallon meridiaani",[.99,.04,1.05],.18,.013,C.gold,"z",20,5);
 ball(props,"Mustepullo",[-.60,-.16,1.05],[.09,.10,.075],"#24375b",12,7);line(props,"Sulkakynä",[-.60,-.10,1.05],[-.76,.22,1.02],C.paper,.018);
 const lamp="Lyhty";
 tube(lamp,"Lyhdyn jalka",[-1.77,-.25,.31],[-1.77,-.20,.31],.13,.11,C.brass,12);
 tube(lamp,"Lyhdyn lasi",[-1.77,-.19,.31],[-1.77,.14,.31],.09,.09,"#e0a347",12);
 for(let i=0;i<4;i++){const a=TAU*i/4;line(lamp,"Lyhdyn kehys",[-1.77+.10*Math.cos(a),-.19,.31+.10*Math.sin(a)],[-1.77+.10*Math.cos(a),.14,.31+.10*Math.sin(a)],C.brass,.018);}
 tube(lamp,"Lyhdyn kupu",[-1.77,.14,.31],[-1.77,.23,.31],.14,.05,C.brass,12);
 const draft={version:1,planes:[{id:1,yaw:-.16,pitch:.12}],strokes:parts};
 const stats={parts:parts.length,groups:new Set(parts.map(x=>x._n3)).size,vertices:parts.reduce((s,p)=>s+p.points.length,0),triangles:parts.reduce((s,p)=>s+p.skin.faces.reduce((a,f)=>a+f.length-2,0),0)};
 return{draft,stats};
}
