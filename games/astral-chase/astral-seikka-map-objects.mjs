// Astral Seikka map objects: reuse the native D15C wizard-house geometry and
// place it on the Cathedral-side park square in the shared Senaatintori map.
// Local game coordinates are relative to map origin (20,-74); the house
// center (3.85,0.28) therefore lands at world map coordinate (23.85,-73.72).
// Provide a deterministic UFO pickup/flight/roof-landing state machine.
const HOUSE = Object.freeze({ x: 3.85, z: 0.28, yaw: 0, scale: 1 });
const UFO_HOME_HEIGHT = 7.4;
const UFO_FIT_MARGIN = 0.82;
const ROOF = Object.freeze({ minX: 3.5, maxX: 4.3, minZ: -0.12, maxZ: 0.68, rise: 1.9 });

function packFaces(faces, meshFactory) {
  const groups = new Map();
  for (const face of faces) {
    const key = face.c.map(v => Math.round(v * 255)).join(',');
    let group = groups.get(key);
    if (!group) { group = { color: face.c.slice(), vertices: [], indices: [] }; groups.set(key, group); }
    const offset = group.vertices.length / 6;
    const [a,b,c] = face.v;
    const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2];
    const vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
    let nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
    const length=Math.hypot(nx,ny,nz)||1; nx/=length; ny/=length; nz/=length;
    for (const p of [a,b,c]) group.vertices.push(p[0],p[1],p[2],nx,ny,nz);
    group.indices.push(offset,offset+1,offset+2);
  }
  return [...groups.values()].map(g => ({
    mesh: meshFactory({ v: new Float32Array(g.vertices), i: new Uint16Array(g.indices) }),
    color: g.color,
  }));
}

function strokeBounds(strokes) {
  const min=[Infinity,Infinity,Infinity], max=[-Infinity,-Infinity,-Infinity];
  for(const stroke of strokes) for(const point of stroke.points||[]) for(let axis=0;axis<3;axis++) {
    min[axis]=Math.min(min[axis],point[axis]); max[axis]=Math.max(max[axis],point[axis]);
  }
  if(!min.every(Number.isFinite)||!max.every(Number.isFinite)) throw new Error('D17A UFO geometry has no finite XYZ points');
  return {min,max,width:max[0]-min[0],height:max[1]-min[1],depth:max[2]-min[2]};
}

function packUfoStrokes(strokes, meshFactory, scale, centerX, centerZ) {
  const groups=new Map();
  const transform=p=>[(p[0]-centerX)*scale,p[1]*scale,(p[2]-centerZ)*scale];
  const sides=5,maxVertices=60000;
  for(const stroke of strokes||[]) {
    const points=stroke.points||[], color=stroke.color||'#78c9f7';
    let buckets=groups.get(color);
    if(!buckets){buckets=[];groups.set(color,buckets);}
    const radius=Math.max(.012,(Number(stroke.width)||.0035)*3.2)*scale;
    for(let i=0;i<points.length-1;i++) {
      const a=transform(points[i]),b=transform(points[i+1]),axis=b.map((v,k)=>v-a[k]),length=Math.hypot(...axis);
      if(length<1e-6)continue;
      let group=buckets[buckets.length-1];
      if(!group||group.vertices.length/6+sides*2>maxVertices){
        group={color,vertices:[],indices:[]};buckets.push(group);
      }
      const n=axis.map(v=>v/length),ref=Math.abs(n[1])>.88?[1,0,0]:[0,1,0];
      const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      const raw=cross(n,ref),mag=Math.hypot(...raw)||1,u=raw.map(v=>v/mag),v=cross(n,u);
      const base=group.vertices.length/6;
      for(const p of [a,b])for(let j=0;j<sides;j++){
        const angle=j*2*Math.PI/sides,normal=u.map((q,k)=>q*Math.cos(angle)+v[k]*Math.sin(angle));
        group.vertices.push(p[0]+normal[0]*radius,p[1]+normal[1]*radius,p[2]+normal[2]*radius,...normal);
      }
      for(let j=0;j<sides;j++){
        const next=(j+1)%sides,a0=base+j,a1=base+next,b0=base+sides+j,b1=base+sides+next;
        group.indices.push(a0,b0,a1,a1,b0,b1);
      }
    }
  }
  return [...groups.values()].flat().filter(g=>g.indices.length).map(g=>({
    mesh:meshFactory({v:new Float32Array(g.vertices),i:new Uint16Array(g.indices)}),
    color:g.color.startsWith('#')?[0,2,4].map(i=>parseInt(g.color.slice(i+1,i+3),16)/255):[.47,.79,.95],
  }));
}

function sphereData(lat=12, lon=18) {
  const v=[], i=[];
  for(let y=0;y<=lat;y++) {
    const a=y*Math.PI/lat;
    for(let x=0;x<=lon;x++) {
      const b=x*2*Math.PI/lon;
      const n=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];
      v.push(...n,...n);
    }
  }
  for(let y=0;y<lat;y++) for(let x=0;x<lon;x++) {
    const k=y*(lon+1)+x, row=lon+1;
    i.push(k,k+row,k+1,k+1,k+row,k+row+1);
  }
  return { v:new Float32Array(v), i:new Uint16Array(i) };
}


function makeShelterCutaway(meshFactory, ground) {
  // Educational, non-dimensioned concept model. The cutaway shows a reinforced
  // protected envelope, airlock, service room, ventilation and a separate exit.
  // It is intentionally NOT a construction specification or approved shelter plan.
  const faces=[];
  const colors={
    concrete:[.58,.62,.64],floor:[.43,.48,.50],soil:[.34,.30,.25],
    door:[.25,.31,.34],seal:[.82,.67,.34],duct:[.68,.73,.75],
    filter:[.38,.54,.48],pipe:[.45,.62,.69],light:[.95,.76,.38]
  };
  const y=ground-2.4, x=HOUSE.x, z=HOUSE.z-2.65;
  const addBox=(cx,cy,cz,w,h,d,color,omit=[])=>{
    const a=cx-w/2,b=cx+w/2,c=cy-h/2,e=cy+h/2,g=cz-d/2,k=cz+d/2;
    const p=[[a,c,g],[b,c,g],[b,e,g],[a,e,g],[a,c,k],[b,c,k],[b,e,k],[a,e,k]];
    const quads=[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]];
    const names=["back","front","left","right","top","bottom"];
    quads.forEach((q,i)=>{if(omit.includes(names[i]))return;for(const tri of [[0,1,2],[0,2,3]])faces.push({v:tri.map(j=>p[q[j]]),c:color,kind:"shelter:"+names[i]});});
  };
  // Protected room envelope; near/front wall is deliberately cut away for viewing.
  addBox(x,y,z,4.0,.22,3.0,colors.floor);
  addBox(x,y+1.55,z,4.0,.28,3.0,colors.concrete);
  addBox(x-1.89,y+.77,z,.22,1.55,3.0,colors.concrete);
  addBox(x+1.89,y+.77,z,.22,1.55,3.0,colors.concrete);
  addBox(x,y+.77,z-1.39,3.8,1.55,.22,colors.concrete);
  // Airlock partition and sealed door leaves.
  addBox(x-.55,y+.77,z+.20,.16,1.55,2.25,colors.concrete,["front"]);
  addBox(x-.55,y+.78,z+.94,.10,1.18,.06,colors.door);
  addBox(x-.55,y+.78,z+.89,.025,1.24,.025,colors.seal);
  // Main entrance door and visible pressure-seal perimeter.
  addBox(x+.62,y+.76,z+1.39,.92,1.25,.10,colors.door);
  addBox(x+.62,y+.76,z+1.45,1.02,1.35,.035,colors.seal);
  // Ventilation plant/filter cabinet in the service bay.
  addBox(x+1.28,y+.57,z-.82,.78,1.05,.72,colors.filter);
  addBox(x+1.28,y+1.14,z-.82,.86,.12,.80,colors.duct);
  // Separate intake/exhaust ducts shown as simple rectangular runs.
  addBox(x+1.28,y+1.34,z-.18,.18,.18,1.55,colors.duct);
  addBox(x+1.28,y+1.34,z-.92,.72,.18,.18,colors.duct);
  // Water and waste service lines, visually differentiated.
  addBox(x-.95,y+.18,z-.82,.10,.10,1.45,colors.pipe);
  addBox(x-.78,y+.18,z-.82,.10,.10,1.45,colors.soil);
  // Sloped protected passage descends from the cellar threshold to the airlock.
  const rampX=x, zTop=z+3.05, zBottom=z+1.42;
  const yTop=ground-.70, yBottom=y+.24;
  const rampCorners=[
    [rampX-.48,yTop,zTop],[rampX+.48,yTop,zTop],
    [rampX+.48,yBottom,zBottom],[rampX-.48,yBottom,zBottom]
  ];
  for(const tri of [[0,1,2],[0,2,3]])faces.push({v:tri.map(i=>rampCorners[i]),c:colors.floor,kind:"shelter:ramp"});
  const wallTop=1.05;
  for(const side of [-1,1]){
    const xx=rampX+side*.56;
    const a=[xx,yTop,zTop],b=[xx,yTop+wallTop,zTop],c=[xx,yBottom+wallTop,zBottom],d=[xx,yBottom,zBottom];
    faces.push({v:[a,b,c],c:colors.concrete,kind:"shelter:ramp-wall"},{v:[a,c,d],c:colors.concrete,kind:"shelter:ramp-wall"});
  }
  // The lift terminates at the cellar threshold; it has no shaft into the shelter.
  addBox(x-1.30,ground-.60,HOUSE.z+.28,.72,1.35,.72,colors.concrete,["front","top"]);
  addBox(x-1.30,ground-.60,HOUSE.z+.64,.62,1.05,.08,colors.door);
  // Independent emergency escape passage and surface hatch.
  addBox(x+1.35,y+.20,z-2.35,.90,.18,1.55,colors.floor);
  addBox(x+.91,y+.64,z-2.35,.14,.90,1.55,colors.concrete);
  addBox(x+1.79,y+.64,z-2.35,.14,.90,1.55,colors.concrete);
  addBox(x+1.35,y+1.10,z-2.35,.90,.16,1.55,colors.concrete);
  addBox(x+1.35,ground-y-.12,z-3.18,.95,.18,.95,colors.door);
  const packed=packFaces(faces,meshFactory);
  return Object.freeze({meshes:packed,position:Object.freeze({x,y,z}),level:y,
    notes:Object.freeze(["Suojatila ja sulkutila","Ilmanvaihto ja suodatus","Vesi- ja jätevesilinjat","Hissi päättyy kellariin","Erillinen hätäpoistumisreitti"])});
}

export function createAstralSeikkaMapObjects(meshFactory, groundAt, options={}) {
  if(typeof meshFactory!=='function'||typeof groundAt!=='function') throw new TypeError('meshFactory and groundAt are required');
  const api=globalThis.window?.AstralWizardResidenceD15C;
  if(!api?.gamePolygonsAt) throw new Error('D15C game geometry bridge is unavailable');
  const ground=groundAt(HOUSE.x,HOUSE.z);
  if(!Number.isFinite(ground)) throw new Error('Wizard house site has no valid map ground');
  const houseFaces=api.gamePolygonsAt([HOUSE.x,ground,HOUSE.z],HOUSE.yaw,HOUSE.scale);
  if(!Array.isArray(houseFaces)||houseFaces.length<100) throw new Error('D15C returned incomplete native house geometry');
  const houseMeshes=packFaces(houseFaces,meshFactory);
  const shelter=makeShelterCutaway(meshFactory,ground);
  const ufoModel=globalThis.window?.AstralUfoD17A?.makeParts?.();
  // D17A returns { id, list }; older callers may provide the list directly.
  const ufoStrokes=Array.isArray(ufoModel)?ufoModel:ufoModel?.list;
  if(!Array.isArray(ufoStrokes)||!ufoStrokes.length) throw new Error('D17A native UFO geometry is unavailable or has an invalid {id,list} contract');
  const bounds=strokeBounds(ufoStrokes);
  const fit=options.ufoFitArea||{};
  const centerX=Number.isFinite(fit.centerX)?fit.centerX:0;
  const centerZ=Number.isFinite(fit.centerZ)?fit.centerZ:0;
  const fitWidth=Number.isFinite(fit.width)&&fit.width>0?fit.width:12;
  const fitDepth=Number.isFinite(fit.depth)&&fit.depth>0?fit.depth:12;
  const margin=Number.isFinite(fit.margin)?Math.max(.5,Math.min(.92,fit.margin)):UFO_FIT_MARGIN;
  const sourceFootprint=Math.max(bounds.width,bounds.depth);
  if(sourceFootprint<=0) throw new Error('D17A UFO geometry has no horizontal footprint');
  const ufoScale=Math.min(fitWidth,fitDepth)*margin/sourceFootprint;
  const ufoCenterX=(bounds.min[0]+bounds.max[0])/2;
  const ufoCenterZ=(bounds.min[2]+bounds.max[2])/2;
  const ufoGround=groundAt(centerX,centerZ);
  if(!Number.isFinite(ufoGround)) throw new Error('The UFO pickup point has no valid park ground');
  const UFO_HOME=Object.freeze({x:centerX,z:centerZ,y:ufoGround+UFO_HOME_HEIGHT});
  const beamRadius=.22*ufoScale;
  const beamOffsetY=-.33*ufoScale;
  const ufoFootprint=Object.freeze({width:bounds.width*ufoScale,depth:bounds.depth*ufoScale,height:bounds.height*ufoScale,fitWidth,fitDepth,margin});
  const ufoMeshes=packUfoStrokes(ufoStrokes,meshFactory,ufoScale,ufoCenterX,ufoCenterZ);
  if(!ufoMeshes.length) throw new Error('D17A native UFO geometry did not produce renderable meshes');
  const roofHeight=ground+ROOF.rise;
  let ride=null;
  const clamp=t=>Math.max(0,Math.min(1,t));
  const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
  function startPickup(player) {
    if(ride) return false;
    if(!player||Math.hypot(player.x-UFO_HOME.x,player.z-UFO_HOME.z)>4.2) return false;
    const pickupGround=groundAt(player.x,player.z);
    if(!Number.isFinite(pickupGround)) return false;
    ride={phase:'pickup',elapsed:0,from:{x:player.x,z:player.z,y:player.y||0,ground:pickupGround}};
    return true;
  }
  function step(dt, player) {
    if(!ride||!player) return false;
    ride.elapsed+=Math.max(0,Math.min(.05,Number(dt)||0));
    if(ride.phase==='pickup') {
      const t=ease(ride.elapsed/1.35);
      player.x=ride.from.x; player.z=ride.from.z; player.y=ride.from.y+5.3*t;
      if(ride.elapsed>=1.35){ride.phase='flight';ride.elapsed=0;}
    } else if(ride.phase==='flight') {
      const t=ease(ride.elapsed/3.2);
      player.x=ride.from.x+(HOUSE.x-ride.from.x)*t;
      player.z=ride.from.z+(HOUSE.z-ride.from.z)*t;
      player.y=5.3+(1.0-5.3)*t;
      if(ride.elapsed>=3.2){ride.phase='landing';ride.elapsed=0;}
    } else if(ride.phase==='landing') {
      const t=ease(ride.elapsed/1.15);
      player.x=HOUSE.x; player.z=HOUSE.z;
      player.y=1.0*(1-t);
      if(ride.elapsed>=1.15){player.y=0;ride=null;return 'landed';}
    }
    return true;
  }
  function visual() {
    if(!ride) return {ufo:{...UFO_HOME},beam:false,phase:'idle'};
    const t=ride.elapsed;
    if(ride.phase==='pickup') return {ufo:{...UFO_HOME},beam:true,beamTop:UFO_HOME.y+beamOffsetY,beamBottom:ride.from.ground+ride.from.y+5.3*ease(t/1.35),beamRadius,phase:ride.phase};
    if(ride.phase==='flight') {
      const p=ease(t/3.2);
      const x=UFO_HOME.x+(HOUSE.x-UFO_HOME.x)*p,z=UFO_HOME.z+(HOUSE.z-UFO_HOME.z)*p;
      const y=UFO_HOME.y+(roofHeight+3-UFO_HOME.y)*p;
      const playerY=5.3+(1.0-5.3)*p;
      return {ufo:{x,y,z},beam:true,beamTop:y+beamOffsetY,beamBottom:(groundAt(x,z)??ground)+playerY,beamRadius,phase:ride.phase};
    }
    const landingT=ease(t/1.15);
    return {ufo:{x:HOUSE.x,y:roofHeight+3,z:HOUSE.z},beam:true,beamTop:roofHeight+3+beamOffsetY,beamBottom:roofHeight+1.0*(1-landingT),beamRadius,phase:ride.phase};
  }
  const onRoof=(x,z)=>x>=ROOF.minX&&x<=ROOF.maxX&&z>=ROOF.minZ&&z<=ROOF.maxZ;
  const insideHouse=(x,z)=>x>=2.85&&x<=5.55&&z>=-0.92&&z<=1.52;
  const blockedAt=(x,z)=>insideHouse(x,z)&&!onRoof(x,z);
  return Object.freeze({
    houseMeshes,shelterMeshes:shelter.meshes,shelterPosition:shelter.position,shelterNotes:shelter.notes,ufoMeshes,housePosition:Object.freeze({x:HOUSE.x,y:ground,z:HOUSE.z}),
    ufoHome:UFO_HOME,ufoScale,ufoFootprint,ufoGround,beamRadius,
    roofHeight,roofBounds:ROOF,onRoof,blockedAt,
    heightAt:(x,z)=>onRoof(x,z)?roofHeight:null,
    startPickup,step,visual,
    get transporting(){return !!ride;},
    status:()=>({houseFaces:houseFaces.length,houseMeshes:houseMeshes.length,houseGround:ground,roofHeight,ufoGround,ufoHome:UFO_HOME,ufoScale,ufoFootprint,ridePhase:ride?.phase||'idle'}),
  });
}
