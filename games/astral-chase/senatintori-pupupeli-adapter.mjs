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


const PARK_TERRAIN = Object.freeze({
  id: 'cathedral-east-park-square',
  x: 14,
  z: -80,
  size: 12,
  segments: 12,
  color: Object.freeze([0.31, 0.52, 0.27]),
  rise: 0.78,
});

// One small, genuinely triangulated terrain patch beside the east side of
// the Cathedral. Its perimeter joins the authored map ground; the interior
// has a low, smooth rise so the surface is not a flat textured plane.
function makeParkTerrain(world, meshFactory) {
  const { x, z, size, segments, rise, color } = PARK_TERRAIN;
  const stride = segments + 1;
  const heights = new Float32Array(stride * stride);
  const baseHeights = new Float32Array(stride * stride);
  const index = (ix, iz) => iz * stride + ix;

  for (let iz = 0; iz <= segments; iz++) {
    for (let ix = 0; ix <= segments; ix++) {
      const px = x + size * ix / segments;
      const pz = z + size * iz / segments;
      const base = world.heightAt(px, pz);
      // Do not place custom ground over a building, obstacle, or map void.
      if (base === null || world.obstacleAt(px, pz)) return null;
      const u = ix / segments, v = iz / segments;
      const mound = rise * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
      const gentleRidge = 0.10 * Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * v);
      const k = index(ix, iz);
      baseHeights[k] = base;
      heights[k] = base + mound + gentleRidge;
    }
  }

  const vertices = new Float32Array(stride * stride * 6);
  for (let iz = 0; iz <= segments; iz++) {
    for (let ix = 0; ix <= segments; ix++) {
      const k = index(ix, iz);
      const left = heights[index(Math.max(0, ix - 1), iz)];
      const right = heights[index(Math.min(segments, ix + 1), iz)];
      const back = heights[index(ix, Math.max(0, iz - 1))];
      const front = heights[index(ix, Math.min(segments, iz + 1))];
      const dx = (right - left) / (ix === 0 || ix === segments ? size / segments : 2 * size / segments);
      const dz = (front - back) / (iz === 0 || iz === segments ? size / segments : 2 * size / segments);
      let nx = -dx, ny = 1, nz = -dz;
      const length = Math.hypot(nx, ny, nz) || 1;
      nx /= length; ny /= length; nz /= length;
      const offset = k * 6;
      vertices[offset] = x + size * ix / segments;
      vertices[offset + 1] = heights[k];
      vertices[offset + 2] = z + size * iz / segments;
      vertices[offset + 3] = nx;
      vertices[offset + 4] = ny;
      vertices[offset + 5] = nz;
    }
  }

  const indices = [];
  for (let iz = 0; iz < segments; iz++) {
    for (let ix = 0; ix < segments; ix++) {
      const a = index(ix, iz), c = a + 1;
      const d = index(ix, iz + 1), e = d + 1;
      indices.push(a, d, e, a, e, c);
    }
  }
  const mesh = meshFactory({ v: vertices, i: new Uint16Array(indices) });

  function contains(px, pz) {
    return px >= x && px <= x + size && pz >= z && pz <= z + size;
  }
  function heightAt(px, pz) {
    if (!contains(px, pz)) return null;
    const gx = Math.min(segments - 1, Math.max(0, (px - x) / size * segments));
    const gz = Math.min(segments - 1, Math.max(0, (pz - z) / size * segments));
    const ix = Math.floor(gx), iz = Math.floor(gz);
    const fx = gx - ix, fz = gz - iz;
    const a = heights[index(ix, iz)];
    const c = heights[index(ix + 1, iz)];
    const d = heights[index(ix, iz + 1)];
    const e = heights[index(ix + 1, iz + 1)];
    // Match the exact diagonal used by the two rendered triangles.
    return fx <= fz
      ? a * (1 - fz) + d * (fz - fx) + e * fx
      : a * (1 - fx) + e * fz + c * (fx - fz);
  }
  return Object.freeze({
    id: PARK_TERRAIN.id,
    bounds: Object.freeze({ min: Object.freeze([x, z]), max: Object.freeze([x + size, z + size]) }),
    vertexCount: stride * stride,
    triangleCount: indices.length / 3,
    minHeight: Math.min(...heights),
    maxHeight: Math.max(...heights),
    edgeBaseHeightRange: Math.max(...baseHeights) - Math.min(...baseHeights),
    mesh: Object.freeze({ mesh, color: color.slice() }),
    contains,
    heightAt,
  });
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
  const parkTerrain=makeParkTerrain(world,meshFactory);
  const start={x:0,z:0};
  if(world.heightAt(start.x,start.z)===null) throw new Error('Pupupelin aloituspaikka ei ole käveltävä.');
  return Object.freeze({
    world,
    start:Object.freeze(start),
    meshes:Object.freeze([
      ...makeTerrainMeshes(world,meshFactory),
      ...(parkTerrain ? [parkTerrain.mesh] : []),
    ]),
    carrots:Object.freeze(chooseCarrots(world,start).map(Object.freeze)),
    parkTerrain,
    heightAt:(x,z)=>parkTerrain?.contains(x,z) ? parkTerrain.heightAt(x,z) : world.heightAt(x,z),
    stepBlocked:(x0,z0,x1,z1)=>{
      if(!parkTerrain?.contains(x0,z0) && !parkTerrain?.contains(x1,z1)) {
        return world.stepBlocked(x0,z0,x1,z1);
      }
      const h0=parkTerrain.contains(x0,z0) ? parkTerrain.heightAt(x0,z0) : world.heightAt(x0,z0);
      const h1=parkTerrain.contains(x1,z1) ? parkTerrain.heightAt(x1,z1) : world.heightAt(x1,z1);
      if(h0===null || h1===null || world.obstacleAt(x1,z1)) return true;
      return Math.abs(h1-h0)>0.6;
    },
    describe:()=>({
      ...world.describe(),
      parkTerrain:parkTerrain ? {
        id:parkTerrain.id,
        bounds:parkTerrain.bounds,
        vertexCount:parkTerrain.vertexCount,
        triangleCount:parkTerrain.triangleCount,
        minHeight:parkTerrain.minHeight,
        maxHeight:parkTerrain.maxHeight,
      } : null,
    }),
  });
}
