import { createSenatintori } from '../astral-world-senatintori01.mjs';

const MAX_VERTICES = 60000;

function normalOf(a, b, c) {
  const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2];
  const vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
  const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
  const length=Math.hypot(nx,ny,nz)||1;
  return [nx/length,ny/length,nz/length];
}

function makeTerrainMeshes(world, meshFactory) {
  const groups = new Map();
  for (const face of world.polygons()) {
    const color = face.c;
    const key = color.map(v => Math.round(v*255)).join(',');
    let buckets = groups.get(key);
    if (!buckets) { buckets=[]; groups.set(key,buckets); }
    let bucket = buckets[buckets.length-1];
    if (!bucket || bucket.v.length/6+3 > MAX_VERTICES) {
      bucket={v:[],i:[],color:color.slice()};
      buckets.push(bucket);
    }
    const [a,b,c]=face.v;
    const normal=normalOf(a,b,c);
    const offset=bucket.v.length/6;
    for (const p of [a,b,c]) bucket.v.push(p[0],p[1],p[2],normal[0],normal[1],normal[2]);
    bucket.i.push(offset,offset+1,offset+2);
  }
  const meshes=[];
  for (const buckets of groups.values()) for (const bucket of buckets) {
    meshes.push({
      mesh: meshFactory({v:new Float32Array(bucket.v),i:new Uint16Array(bucket.i)}),
      color: bucket.color,
    });
  }
  return meshes;
}

function chooseCarrots(world, start) {
  const bounds=world.describe().bounds;
  const candidates=[];
  for(let x=Math.ceil(bounds.min[0]/6)*6;x<=bounds.max[0];x+=6) {
    for(let z=Math.ceil(bounds.min[2]/6)*6;z<=bounds.max[2];z+=6) {
      const y=world.heightAt(x,z);
      if(y!==null && !world.obstacleAt(x,z)) candidates.push({x,z,y});
    }
  }
  const chosen=[];
  while(chosen.length<3 && candidates.length) {
    let bestIndex=-1,bestScore=-Infinity;
    for(let i=0;i<candidates.length;i++) {
      const p=candidates[i];
      const score=chosen.length
        ? Math.min(...chosen.map(q=>Math.hypot(p.x-q.x,p.z-q.z)))
        : Math.hypot(p.x-start.x,p.z-start.z);
      if(score>bestScore){bestScore=score;bestIndex=i;}
    }
    if(bestIndex<0)break;
    chosen.push(candidates.splice(bestIndex,1)[0]);
  }
  if(chosen.length!==3) throw new Error('Senaatintorin kartalta ei löytynyt kolmea turvallista keräyspaikkaa.');
  return chosen.map((p,i)=>({id:'carrot-'+String.fromCharCode(97+i),x:p.x,z:p.z}));
}

export function createSenatintoriPupupeliAdapter(meshFactory) {
  if(typeof meshFactory!=='function') throw new TypeError('meshFactory must be a function');
  const world=createSenatintori();
  const start={x:0,z:0};
  if(world.heightAt(start.x,start.z)===null) throw new Error('Pupupelin aloituspaikka ei ole käveltävä.');
  return Object.freeze({
    world,
    start:Object.freeze(start),
    meshes:Object.freeze(makeTerrainMeshes(world,meshFactory)),
    carrots:Object.freeze(chooseCarrots(world,start).map(Object.freeze)),
    heightAt:(x,z)=>world.heightAt(x,z),
    stepBlocked:(x0,z0,x1,z1)=>world.stepBlocked(x0,z0,x1,z1),
    describe:()=>world.describe(),
  });
}
