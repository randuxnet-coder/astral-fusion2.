// Build every part with the same A/B geometry tool as a hand-drawn Astral shape.
window.AstralDragonParts = function dragonParts(en) {
  const instance = 'dragon-' + crypto.randomUUID();
  const parts = [];
  let group = 'body';
  const jade = '#63c5a6', bone = '#f3d795', crest = '#e68155';
  function add(id, fi, english, shape, a, b, width, color = jade, scale = [1,1,1]) {
    const geom = window.AstralLinkedGeometryB13C5.compute(shape, a, b, width);
    if (!geom) throw Error('Invalid dragon part: ' + id);
    const center = a.map((v,i) => (v + b[i]) / 2);
    const part={...geom, points: geom.points.map(p => p.map((v,i) => center[i] + (v-center[i])*scale[i])),
      color, width:.003, name:en ? english : fi, sourceId:instance+'-'+id,
      libraryModel:'astral-dragon-d01', _n3:'n3-'+instance+'-'+group};
    if(id==='hips'||['neck','head','jaw','foreL','foreR','hindL','hindR','wingL','wingR'].includes(group))part.skin=window.AstralSkin.fit(part,'solid');
    parts.push(part);
  }
  add('chest','Rintakehä','Chest','sphere',[-.39,.02,0],[.25,.02,0],.45,jade,[1,.71,.61]);
  add('hips','Lantio','Pelvis','sphere',[.05,-.02,0],[.52,-.02,0],.45,jade,[1,.72,.66]);
  add('spine','Selkäranka','Spine','cylinder',[-.28,.11,0],[.43,.09,0],.16);
  const neck=[[-.29,.06,0],[-.41,.17,0],[-.48,.31,0],[-.61,.38,0]];
  group='neck';
  for(let i=1;i<neck.length;i++) add('neck'+i,'Kaula '+i,'Neck '+i,'cylinder',neck[i-1],neck[i],.75);
  group='head';
  add('skull','Pää','Head','sphere',[-.81,.39,0],[-.56,.39,0],.45,jade,[1,.75,.75]);
  add('snout','Yläleuka','Upper jaw','sphere',[-.94,.37,0],[-.69,.37,0],.45,jade,[1,.4,.62]);
  group='jaw';
  add('jaw','Alaleuka','Lower jaw','sphere',[-.93,.27,0],[-.68,.31,0],.45,jade,[1,.25,.55]);
  for(const s of [-1,1]) {
    const side=s===1?'L':'R', fi=s===1?'Vasen ':'Oikea ', english=s===1?'Left ':'Right ';
    group='head';
    add('horn'+side,fi+'sarvi',english+'horn','cone',[-.63,.45,s*.07],[-.52,.61,s*.13],.32,bone);
    add('eye'+side,fi+'silmä',english+'eye','sphere',[-.765,.415,s*.078],[-.72,.415,s*.078],.45,'#ffd85e');
    for(let i=0;i<3;i++){
      const x=-.90+i*.045;
      add('tooth'+side+i,fi+'hammas '+(i+1),english+'tooth '+(i+1),'cone',[x,.347,s*.038],[x-.006,.307,s*.04],.35,bone);
    }
    group='wing'+side;
    const shoulder=[-.14,.13,s*.12], elbow=[-.03,.38,s*.34], wrist=[-.23,.61,s*.58];
    add('humerus'+side,fi+'siiven olkaluu',english+'wing upper arm','cylinder',shoulder,elbow,.24);
    add('forearm'+side,fi+'siiven kyynärvarsi',english+'wing forearm','cylinder',elbow,wrist,.19);
    for(const [i,tip] of [[1,[.04,.65,s*.94]],[2,[.43,.39,s*.76]]]){
      add('digit'+side+i,fi+'siipisormi '+i,english+'wing finger '+i,'cone',wrist,tip,.15,crest);
    }
    // The two skin triangles share the wrist-to-rear-finger edge.
    // Bind local vertex indices to the actual native A/B primitive endpoints.
    const attachments=[
      ['forearm'+side,0],['forearm'+side,1],['digit'+side+'1',1],['digit'+side+'2',1]
    ];
    const points=attachments.map(([id,index])=>parts.find(p=>p.sourceId===instance+'-'+id).points[index].slice());
    parts.push({shape:'polyline',name:fi+'siipikalvo',sourceId:instance+'-membrane'+side,
      libraryModel:'astral-dragon-d01',_n3:'n3-'+instance+'-'+group,
      points,edges:[[0,1],[1,2],[2,3],[3,0],[1,3]],color:'#d69757',width:.003,
      skin:{kind:'solid',layout:'faces',faces:[[0,1,3],[1,2,3]]},wingAttachments:attachments});
    if(en)parts[parts.length-1].name=english+'wing membrane';
    for(const front of [true,false]){
      const x=front?-.23:.32, leg=front?'etu':'taka', eng=front?'fore':'hind';
      const hip=[x,0,s*.12],knee=[x+(front?.08:-.09),-.19,s*.16],ankle=[x+.03,-.34,s*.18],foot=[x-.085,-.395,s*.19];
      group=(front?'fore':'hind')+side;
      for(const [n,fn,ne,a,b] of [['upper','reisi',' upper leg',hip,knee],['lower','sääri',' shin',knee,ankle],['foot','tassu',' paw',ankle,foot]]){
        add(group+n,fi+leg+'jalan '+fn,english+eng+ne,'cylinder',a,b,.35);
      }
      for(let i=-1;i<=1;i++) add(group+'toe'+i,fi+leg+'jalan varvas '+(i+2),english+eng+' toe '+(i+2),'cone',foot,[foot[0]-.087,foot[1]-.01,foot[2]+i*.043],.22,bone);
    }
  }
  group='tail';
  const tail=[[.41,0,0],[.54,-.04,.015],[.67,-.06,.055],[.79,-.035,.09],[.88,.025,.13],[.94,.105,.15],[.96,.19,.155]];
  for(let i=1;i<tail.length;i++) add('tail'+i,'Häntä '+i,'Tail '+i,i===6?'cone':'cylinder',tail[i-1],tail[i],.82-i*.095);
  // Keep the native A/B centres as joint pivots. Leave room on each
  // side of a pivot for the strip connecting the two moving rings.
  const segments=parts.slice(-6), count=24;
  for(const [i,segment] of segments.entries()){
    const pts=segment.points,faces=[];
    const shift=pts[1].map((v,k)=>(v-pts[0][k])*.24);
    for(let j=0;j<count;j++){
      const a=2+j,b=2+(j+1)%count;
      if(i>0)pts[a]=pts[a].map((v,k)=>v+shift[k]);
      if(i===0)faces.push([0,b,a]);
      if(i===segments.length-1){faces.push([a,b,1]);continue;}
      pts[a+count]=pts[a+count].map((v,k)=>v-shift[k]);
      faces.push([a,b,b+count],[a,b+count,a+count]);
    }
    segment.skin={kind:'solid',layout:'faces',faces};
  }
  for(let i=0;i<segments.length-1;i++){
    const parent=segments[i],child=segments[i+1],start=parent.points.length;
    parent.tailSeam={child:'tail'+(i+2),start,count};
    for(let j=0;j<count;j++){
      const next=(j+1)%count,a=2+count+j,b=2+count+next;
      parent.points.push(child.points[2+j].slice());
      parent.skin.faces.push([a,b,start+next],[a,start+next,start+j]);
      parent.edges.push([start+j,start+next],[a,start+j]);
    }
  }
  group='body';
  for(let i=0;i<6;i++){
    const x=-.28+i*.12, y=.20-Math.max(0,i-2)*.025;
    add('crest'+i,'Selkäpiikki '+(i+1),'Dorsal spike '+(i+1),'cone',[x,y,0],[x+.044,y+.105,0],.48,crest);
    add('plate'+i,'Vatsalevy '+(i+1),'Belly plate '+(i+1),'sphere',[x-.05,-y+.01,0],[x+.05,-y+.01,0],.45,bone,[1,.42,2.2]);
  }
  const byId=id=>parts.find(p=>p.sourceId===instance+'-'+id);
  function tileTorso(torso,plates){
    const axes=[0,1,2].map(k=>torso.points.map(p=>p[k]));
    const center=axes.map(values=>(Math.max(...values)+Math.min(...values))/2);
    const radius=axes.map(values=>(Math.max(...values)-Math.min(...values))/2);
    const rows=6, columns=16;
    const rings=Array.from({length:rows+1},(_,r)=>Array.from({length:columns},(_,j)=>{
      const t=Math.PI*r/rows, angle=2*Math.PI*j/columns;
      if(r===0||r===rows)return [center[0]+(r===0?-1:1)*radius[0],center[1],center[2]];
      return [center[0]-radius[0]*Math.cos(t),center[1]+radius[1]*Math.sin(t)*Math.cos(angle),
        center[2]-radius[2]*Math.sin(t)*Math.sin(angle)];
    }));
    const meshes=[torso,...plates].map(part=>{
      const indices=new Map();
      part.points=[];part.edges=[];part.shape='polyline';
      part.skin={kind:'solid',layout:'faces',faces:[]};
      const edges=new Set();
      function vertex(q){const k=q.join(',');if(!indices.has(k)){indices.set(k,part.points.length);part.points.push(q.slice());}return indices.get(k);}
      return function face(a,b,c){
        const ids=[a,b,c].map(vertex);
        if(new Set(ids).size<3)return;
        part.skin.faces.push(ids);
        for(let i=0;i<3;i++){
          const u=ids[i],v=ids[(i+1)%3],key=Math.min(u,v)+','+Math.max(u,v);
          if(!edges.has(key)){edges.add(key);part.edges.push([u,v]);}
        }
      };
    });
    for(let r=0;r<rows;r++)for(let j=0;j<columns;j++){
      const k=(j+1)%columns;
      const corners=[rings[r][j],rings[r+1][j],rings[r+1][k],rings[r][k]];
      const ventral=r>=1 && r<=4 && j>=6 && j<10;
      const face=meshes[ventral ? 1+Math.floor((r-1)*plates.length/4) : 0];
      if(r===0||r===rows-1){face(corners[0],corners[1],corners[2]);face(corners[0],corners[2],corners[3]);continue;}
      const ridge=center.map((c,i)=>{
        const v=corners.reduce((sum,q,n)=>sum+q[i]*([.12,.38,.38,.12][n]),0);
        return c+(v-c)*(ventral?1.045:1.13);
      });
      for(let n=0;n<4;n++)face(corners[n],corners[(n+1)%4],ridge);
    }
    return rings.map(ring=>ring[0]);
  }
  const chest=byId('chest'), pelvis=byId('hips');
  const frontRidge=tileTorso(chest,[0,1,2,3].map(i=>byId('plate'+i)));
  const rearRidge=tileTorso(pelvis,[4,5].map(i=>byId('plate'+i)));
  for(let i=0;i<6;i++){
    const spike=byId('crest'+i), base=spike.points[0];
    const anchor=i<4 ? frontRidge[i+1] : rearRidge[i-1];
    const offset=anchor.map((v,k)=>v-base[k]);
    spike.points=spike.points.map(q=>q.map((v,k)=>v+offset[k]));
    spike.skin=window.AstralSkin.fit(spike,'solid');
  }
  return parts;
};
