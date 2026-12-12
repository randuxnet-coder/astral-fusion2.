const LIBRARY = "astral-senatintori-xyz-v1";
const WIDTH = 90;
const DEPTH = 60;
const GRID_X = 91;
const GRID_Z = 61;

const PALETTES = Object.freeze({
  night: {
    ground: "#4a4540", stone: "#e8e4da", shadow: "#777b83",
    roof: "#7a8a6a", gold: "#c9a227", window: "#f5dca0",
    wood: "#76513b", roofWood: "#9b6847", trim: "#d8b15c",
    tree: "#285b43", darkTree: "#183e31", light: "#ffe6a1",
    lamp: "#ffd88b", pedestal: "#827b72",
  },
  day: {
    ground: "#8a7f72", stone: "#e8e4da", shadow: "#9a9288",
    roof: "#7a8a6a", gold: "#c9a227", window: "#d9c99c",
    wood: "#76513b", roofWood: "#9b6847", trim: "#d8b15c",
    tree: "#39704f", darkTree: "#24563c", light: "#f5e5bb",
    lamp: "#fff0c8", pedestal: "#827b72",
  },
});

function boundsFromPoints(points) {
  const min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
  return { min, max };
}

function createBuilder() {
  const parts = [];
  const objects = [];
  const colliders = [];

  function addPart(id, label, kind, points, faces, edges, color, collidable = true) {
    if (parts.some(p => p.sourceId === `senatintori:${id}`)) {
      throw new Error(`Duplicate Senaatintori part id: ${id}`);
    }
    const bounds = boundsFromPoints(points);
    const center = bounds.min.map((v, i) => (v + bounds.max[i]) / 2);
    const part = {
      sourceId: `senatintori:${id}`,
      libraryModel: LIBRARY,
      name: label,
      shape: "polyline",
      color,
      width: 0.003,
      points,
      edges,
      skin: { kind: "solid", layout: "faces", faces },
    };
    parts.push(part);
    const object = {
      id,
      label,
      kind,
      position: center,
      bounds,
      color,
      collidable,
      sourceId: part.sourceId,
    };
    objects.push(object);
    if (collidable) colliders.push({ id, min: bounds.min.slice(), max: bounds.max.slice(), kind });
    return part;
  }

  function box(id, label, kind, center, size, color, collidable = true) {
    const [x, y, z] = center, [sx, sy, sz] = size;
    const x0 = x - sx / 2, x1 = x + sx / 2;
    const y0 = y - sy / 2, y1 = y + sy / 2;
    const z0 = z - sz / 2, z1 = z + sz / 2;
    const points = [
      [x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],
      [x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],
    ];
    const faces = [
      [0,1,2,3],       // bottom, -Y
      [4,7,6,5],       // top, +Y
      [0,4,5,1],       // front, -Z
      [3,2,6,7],       // back, +Z
      [0,3,7,4],       // left, -X
      [1,5,6,2],       // right, +X
    ];
    const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    return addPart(id,label,kind,points,faces,edges,color,collidable);
  }

  function cylinder(id,label,kind,center,radius,height,color,segments=16,collidable=true) {
    const [x,y,z] = center, bottom=y-height/2, top=y+height/2;
    const points=[];
    for(let i=0;i<segments;i++){
      const a=2*Math.PI*i/segments;
      points.push([x+radius*Math.cos(a),bottom,z+radius*Math.sin(a)]);
    }
    for(let i=0;i<segments;i++){
      const a=2*Math.PI*i/segments;
      points.push([x+radius*Math.cos(a),top,z+radius*Math.sin(a)]);
    }
    const bottomCenter=points.length;points.push([x,bottom,z]);
    const topCenter=points.length;points.push([x,top,z]);
    const faces=[[bottomCenter,...Array.from({length:segments},(_,i)=>i)]];
    faces.push([topCenter,...Array.from({length:segments},(_,i)=>segments+(segments-1-i))]);
    const edges=[];
    for(let i=0;i<segments;i++){
      const n=(i+1)%segments;
      faces.push([i,segments+i,segments+n,n]);
      edges.push([i,n],[segments+i,segments+n],[i,segments+i]);
    }
    return addPart(id,label,kind,points,faces,edges,color,collidable);
  }

  function cone(id,label,kind,center,radius,height,color,segments=20,collidable=true) {
    const [x,y,z]=center, base=y-height/2, top=y+height/2;
    const points=[];
    for(let i=0;i<segments;i++){
      const a=2*Math.PI*i/segments;
      points.push([x+radius*Math.cos(a),base,z+radius*Math.sin(a)]);
    }
    const apex=points.length;points.push([x,top,z]);
    const bottomCenter=points.length;points.push([x,base,z]);
    const faces=[[bottomCenter,...Array.from({length:segments},(_,i)=>i)]];
    const edges=[];
    for(let i=0;i<segments;i++){
      const n=(i+1)%segments;
      faces.push([i,apex,n]);
      edges.push([i,n],[i,apex]);
    }
    return addPart(id,label,kind,points,faces,edges,color,collidable);
  }

  function dome(id,label,center,radius,color,segments=20,levels=6) {
    const [x,y,z]=center,points=[],rings=[];
    for(let j=0;j<levels;j++){
      const theta=(Math.PI/2)*j/levels;
      const r=radius*Math.cos(theta),h=radius*Math.sin(theta);
      const ring=[];
      for(let i=0;i<segments;i++){
        const a=2*Math.PI*i/segments;
        ring.push(points.length);
        points.push([x+r*Math.cos(a),y+h,z+r*Math.sin(a)]);
      }
      rings.push(ring);
    }
    const apex=points.length;points.push([x,y+radius,z]);
    const faces=[];
    for(let i=0;i<segments;i++)faces.push([rings[0][i],rings[0][(i+1)%segments],rings[0][(i+1)%segments]]);
    faces.length=0;
    for(let j=0;j<rings.length-1;j++){
      for(let i=0;i<segments;i++){
        const n=(i+1)%segments;
        faces.push([rings[j][i],rings[j+1][i],rings[j+1][n],rings[j][n]]);
      }
    }
    const last=rings[rings.length-1];
    for(let i=0;i<segments;i++)faces.push([last[i],apex,last[(i+1)%segments]]);
    const edges=[];
    for(const ring of rings)for(let i=0;i<segments;i++)edges.push([ring[i],ring[(i+1)%segments]]);
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++)edges.push([rings[j][i],rings[j+1][i]]);
    for(let i=0;i<segments;i++)edges.push([last[i],apex]);
    return addPart(id,label,"dome",points,faces,edges,color,true);
  }

  function sphere(id,label,center,radius,color,segments=10,levels=6,collidable=false) {
    const [x,y,z]=center,points=[[x,y+radius,z]],rings=[];
    for(let j=1;j<levels;j++){
      const theta=Math.PI*j/levels,r=radius*Math.sin(theta),h=radius*Math.cos(theta);
      const ring=[];
      for(let i=0;i<segments;i++){
        const a=2*Math.PI*i/segments;
        ring.push(points.length);
        points.push([x+r*Math.cos(a),y+h,z+r*Math.sin(a)]);
      }
      rings.push(ring);
    }
    const bottom=points.length;points.push([x,y-radius,z]);
    const faces=[],edges=[];
    const first=rings[0];
    for(let i=0;i<segments;i++){
      const n=(i+1)%segments;
      faces.push([0,first[n],first[i]]);
      edges.push([0,first[i]]);
    }
    for(let j=0;j<rings.length-1;j++){
      for(let i=0;i<segments;i++){
        const n=(i+1)%segments;
        faces.push([rings[j][i],rings[j+1][i],rings[j+1][n],rings[j][n]]);
        edges.push([rings[j][i],rings[j+1][i]]);
      }
    }
    const last=rings[rings.length-1];
    for(let i=0;i<segments;i++){
      const n=(i+1)%segments;
      faces.push([last[i],last[n],bottom]);
      edges.push([last[i],bottom],[last[i],last[n]]);
    }
    return addPart(id,label,"light-sphere",points,faces,edges,color,collidable);
  }

  function trianglePrism(id,label,center,width,height,depth,color) {
    const [x,y,z]=center,x0=x-width/2,x1=x+width/2,z0=z-depth/2,z1=z+depth/2;
    const points=[
      [x0,y-height/2,z0],[x1,y-height/2,z0],[x,y+height/2,z0],
      [x0,y-height/2,z1],[x1,y-height/2,z1],[x,y+height/2,z1],
    ];
    const faces=[[0,2,1],[3,4,5],[0,1,4,3],[0,3,5,2],[1,2,5,4]];
    const edges=[[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[0,3],[1,4],[2,5]];
    return addPart(id,label,"pediment",points,faces,edges,color,true);
  }

  return { parts, objects, colliders, box, cylinder, cone, dome, sphere, trianglePrism };
}

function buildTerrain(builder) {
  const points=[];
  for(let iz=0;iz<GRID_Z;iz++){
    const z=-DEPTH/2+iz;
    for(let ix=0;ix<GRID_X;ix++)points.push([-WIDTH/2+ix,0,z]);
  }
  const faces=[];
  for(let iz=0;iz<GRID_Z-1;iz++)for(let ix=0;ix<GRID_X-1;ix++){
    const a=iz*GRID_X+ix,b=a+1,d=(iz+1)*GRID_X+ix,c=d+1;
    faces.push([a,d,c],[a,c,b]);
  }
  const edges=[];
  builder.parts.push({
    sourceId:"senatintori:terrain",
    libraryModel:LIBRARY,
    name:"Senaatintori · aukio",
    shape:"polyline",
    color:"#4a4540",
    width:0.003,
    points,
    edges,
    skin:{kind:"solid",layout:"faces",faces},
  });
  const bounds={min:[-WIDTH/2,0,-DEPTH/2],max:[WIDTH/2,0,DEPTH/2]};
  builder.objects.push({
    id:"terrain",label:"Senaatintori · aukio",kind:"terrain",
    position:[0,0,0],bounds,color:"#4a4540",collidable:true,sourceId:"senatintori:terrain",
  });
  builder.colliders.push({id:"terrain",min:bounds.min.slice(),max:bounds.max.slice(),kind:"terrain"});
}

function buildCathedral(b, p) {
  const frontZ=-14.5;
  b.box("cathedral:body","Tuomiokirkko · runko","building",[0,5,-22],[24,10,16],p.stone,true);
  b.box("cathedral:left-wing","Tuomiokirkko · vasen sivusiipi","building",[-14,3.5,-22],[5,7,13],p.shadow,true);
  b.box("cathedral:right-wing","Tuomiokirkko · oikea sivusiipi","building",[14,3.5,-22],[5,7,13],p.shadow,true);
  for(let i=0;i<6;i++){
    const x=-10+i*4;
    b.cylinder(`cathedral:column:${i}`,`Tuomiokirkko · pylväs ${i+1}`,"column",[x,4.5,frontZ],0.5,9,p.stone,16,true);
  }
  b.trianglePrism("cathedral:pediment","Tuomiokirkko · frontoni",[0,10.7,frontZ],24,3.4,1.2,p.stone);
  b.cylinder("cathedral:drum","Tuomiokirkko · päärumpu","drum",[0,11.3,-22],4,2.6,p.stone,24,true);
  b.dome("cathedral:dome","Tuomiokirkko · pääkupoli",[0,12.6,-22],4,p.roof,24,7);
  for(let i=0;i<4;i++){
    const x=i%2===0?-7:7,z=i<2?-26:-18;
    b.cylinder(`cathedral:small-drum:${i}`,`Tuomiokirkko · sivukupolin rumpu ${i+1}`,"drum",[x,9.3,z],1.3,1.1,p.stone,16,true);
    b.dome(`cathedral:small-dome:${i}`,`Tuomiokirkko · sivukupoli ${i+1}`,[x,9.85,z],1.3,p.roof,16,5);
  }
  for(let i=0;i<16;i++){
    const col=i%8,row=Math.floor(i/8),x=-9+col*(18/7),z=row===0?frontZ-0.04:-29.96;
    b.box(`cathedral:window:${i}`,`Tuomiokirkko · ikkuna ${i+1}`,"window",[x,4.8,z],[0.65,1.8,0.12],p.window,false);
  }
}

function buildSteps(b,p) {
  const count=9,rise=0.45,tread=0.7,width=24;
  for(let i=0;i<count;i++){
    const y=(i+0.5)*rise,z=-7.2-i*tread;
    b.box(`cathedral:step:${i}`,`Tuomiokirkko · porras ${i+1}`,"step",[0,y,z],[width,rise,tread],p.stone,true);
  }
}

function buildMarket(b,p,stalls) {
  const rows=[-2.5,5.5],columns=Math.ceil(stalls/2);
  for(let i=0;i<stalls;i++){
    const row=i%2,col=Math.floor(i/2),x=-18+col*(36/Math.max(1,columns-1)),z=rows[row];
    b.box(`market:stall:${i}:body`,`Joulutori · koju ${i+1} · runko`,"stall",[x,1.1,z],[3.1,2.2,2.4],p.wood,true);
    b.box(`market:stall:${i}:roof`,`Joulutori · koju ${i+1} · katto`,"stall-roof",[x,2.45,z],[3.6,0.45,2.9],p.roofWood,true);
    b.box(`market:stall:${i}:counter`,`Joulutori · koju ${i+1} · tiski`,"stall-counter",[x,0.75,z+1.25],[2.8,0.8,0.28],p.trim,true);
  }
}

function buildChristmasTree(b,p,lightMode) {
  const x=0,z=10;
  b.cylinder("market:tree:trunk","Joulukuusi · runko","tree-trunk",[x,1.2,z],0.45,2.4,p.wood,12,true);
  for(let i=0;i<3;i++){
    const h=5.1-i*0.65,r=3.7-i*0.55,y=2.7+i*2.15;
    b.cone(`market:tree:layer:${i}`,`Joulukuusi · oksakerros ${i+1}`,"tree-layer",[x,y+h/2,z],r,h,i===0?p.darkTree:p.tree,20,true);
  }
  if(lightMode==="spheres"){
    for(let i=0;i<20;i++){
      const angle=2*Math.PI*i/20,y=3.2+(i%5)*1.25,r=2.6-(i%5)*0.42;
      b.sphere(`market:tree:light:${i}`,`Joulukuusi · valo ${i+1}`,[x+r*Math.cos(angle),y,z+r*Math.sin(angle)],0.12,p.light,8,5,false);
    }
  }else if(lightMode==="cone"){
    b.cone("market:tree:glow","Joulukuusi · yhtenäinen valo","tree-glow",[x,6.8,z],2.7,7.8,p.light,24,false);
  }
}

function buildStatue(b,p,mode) {
  if(mode==="none")return;
  b.box("square:statue-plinth","Aleksanteri II · jalusta","statue-plinth",[0,0.75,-1],[2.5,1.5,2.5],p.pedestal,true);
}

function buildLamps(b,p,count) {
  for(let i=0;i<count;i++){
    const x=i%2===0?-35:35,z=-20+Math.floor(i/2)*12;
    b.cylinder(`square:lamp:${i}:post`,`Lyhty ${i+1} · pylväs`,"lamp-post",[x,3,z],0.13,6,p.shadow,10,true);
    b.sphere(`square:lamp:${i}:globe`,`Lyhty ${i+1} · valo`,[x,6.25,z],0.32,p.lamp,10,6,false);
  }
}

function buildBareTrees(b,p,count) {
  for(let i=0;i<count;i++){
    const x=i%2===0?-40:40,z=-18+Math.floor(i/2)*14;
    b.cylinder(`square:tree:${i}:trunk`,`Lehtipuu ${i+1} · runko`,"tree-trunk",[x,2.1,z],0.22,4.2,p.wood,10,true);
    // One joined branch bundle keeps the part budget bounded.
    const a=[x,2.8,z],points=[
      a,[x-1.0,4.4,z],[x+1.0,4.5,z],[x,4.2,z-0.9],[x,4.6,z+0.9],
    ];
    const faces=[[0,1,2],[0,3,4]];
    b.parts.push({
      sourceId:`senatintori:square:tree:${i}:branches`,
      libraryModel:LIBRARY,
      name:`Lehtipuu ${i+1} · oksat`,
      shape:"polyline",color:p.shadow,width:0.08,points,edges:[[0,1],[0,2],[0,3],[0,4]],
      skin:{kind:"solid",layout:"faces",faces},
    });
    const bb=boundsFromPoints(points);
    b.objects.push({id:`square:tree:${i}:branches`,label:`Lehtipuu ${i+1} · oksat`,kind:"tree-branches",position:bb.min.map((v,k)=>(v+bb.max[k])/2),bounds:bb,color:p.shadow,collidable:false,sourceId:`senatintori:square:tree:${i}:branches`});
  }
}

function validateOptions(options) {
  const o={variant:"night",stalls:12,treeLights:"spheres",statue:"pedestal",camera:"overview",includeStreet:false,lamps:8,bareTrees:5,...options};
  if(!PALETTES[o.variant])throw new RangeError("Unknown Senaatintori lighting variant.");
  if(![8,12].includes(o.stalls))throw new RangeError("Senaatintori stall count must be 8 or 12.");
  if(!["spheres","cone","none"].includes(o.treeLights))throw new RangeError("Invalid Christmas tree light mode.");
  if(!["pedestal","none"].includes(o.statue))throw new RangeError("Invalid statue option.");
  if(!["overview","follow"].includes(o.camera))throw new RangeError("Invalid camera option.");
  if(typeof o.includeStreet!=="boolean")throw new TypeError("includeStreet must be boolean.");
  if(![6,8].includes(o.lamps)||![4,5,6].includes(o.bareTrees))throw new RangeError("Invalid lamp/tree count.");
  return o;
}

export function buildSenaatintoriPreset(options={}) {
  const config=validateOptions(options),p=PALETTES[config.variant],b=createBuilder();
  buildTerrain(b);
  buildCathedral(b,p);
  buildSteps(b,p);
  buildMarket(b,p,config.stalls);
  buildChristmasTree(b,p,config.treeLights);
  buildStatue(b,p,config.statue);
  buildLamps(b,p,config.lamps);
  buildBareTrees(b,p,config.bareTrees);

  const mapFeatures=b.objects.map(o=>({
    id:o.id, label:o.label, kind:o.kind,
    x:o.position[0], z:o.position[2],
    minX:o.bounds.min[0], maxX:o.bounds.max[0],
    minZ:o.bounds.min[2], maxZ:o.bounds.max[2],
    collidable:o.collidable,
  }));
  return Object.freeze({
    schema:"astral.senatintori.xyz.v1",
    libraryModel:LIBRARY,
    units:"Astral XYZ, Y-up; approximate metres",
    bounds:Object.freeze({min:[-45,0,-30],max:[45,18,30]}),
    grid:Object.freeze({x:GRID_X,z:GRID_Z,step:1,vertices:GRID_X*GRID_Z}),
    options:Object.freeze(config),
    parts:b.parts,
    mapFeatures,
    colliders:b.colliders,
    counts:Object.freeze({
      parts:b.parts.length,
      mapFeatures:mapFeatures.length,
      colliders:b.colliders.length,
      triangles:b.parts.reduce((sum,part)=>sum+(part.skin?.faces||[]).reduce((n,face)=>n+Math.max(0,face.length-2),0),0),
      stairs:9,
      stalls:config.stalls,
    }),
    mapFromSameGeometry:true,
  });
}
