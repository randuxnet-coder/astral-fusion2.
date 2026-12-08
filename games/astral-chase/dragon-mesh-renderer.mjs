// Native triangle-mesh renderer for the imported Astral dragon.
// The source point/edge/surface data stays in the shared character packet.
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub = (a,b) => a.map((value,index)=>value-b[index]);
const normalize = vector => {
  const length = Math.hypot(...vector);
  if (!Number.isFinite(length) || length < 1e-10) return null;
  return vector.map(value=>value/length);
};

export function buildDragonMeshData(part) {
  const points = part?.points;
  const faces = part?.faces;
  if (!Array.isArray(points) || points.length < 3 ||
      points.some(point=>!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite)) ||
      !Array.isArray(faces) || !faces.length) {
    return { ok:false, errors:["mesh-source-invalid"], vertices:new Float32Array(), indices:new Uint16Array(), triangles:0 };
  }
  const vertices = [], indices = [], sourcePointIndices = [];
  for (const face of faces) {
    if (!Array.isArray(face) || face.length < 3 ||
        face.some(index=>!Number.isInteger(index)||index<0||index>=points.length)) {
      return { ok:false, errors:["mesh-face-index-invalid"], vertices:new Float32Array(), indices:new Uint16Array(), triangles:0 };
    }
    for (let corner=1; corner<face.length-1; corner++) {
      const triangle = [points[face[0]],points[face[corner]],points[face[corner+1]]];
      const normal = normalize(cross(sub(triangle[1],triangle[0]),sub(triangle[2],triangle[0])));
      if (!normal) continue;
      for (const pointIndex of [face[0],face[corner],face[corner+1]]) {
        const point = points[pointIndex];
        vertices.push(point[0],point[1],point[2],normal[0],normal[1],normal[2]);
        indices.push(indices.length);
        sourcePointIndices.push(pointIndex);
      }
    }
  }
  if (!indices.length) return { ok:false, errors:["mesh-has-no-valid-triangles"], vertices:new Float32Array(), indices:new Uint16Array(), triangles:0 };
  if (indices.length > 65535) return { ok:false, errors:["mesh-index-limit"], vertices:new Float32Array(), indices:new Uint16Array(), triangles:0 };
  return { ok:true, errors:[], vertices:new Float32Array(vertices), indices:new Uint16Array(indices), sourcePointIndices, triangles:indices.length/3 };
}

export function createDragonMeshBuffers(gl, part) {
  if (!gl || typeof gl.createBuffer !== "function") return { ok:false, errors:["webgl-unavailable"] };
  const data = buildDragonMeshData(part);
  if (!data.ok) return data;
  const vertexBuffer = gl.createBuffer(), indexBuffer = gl.createBuffer();
  if (!vertexBuffer || !indexBuffer) {
    if (vertexBuffer) gl.deleteBuffer(vertexBuffer);
    if (indexBuffer) gl.deleteBuffer(indexBuffer);
    return { ok:false, errors:["webgl-buffer-allocation-failed"] };
  }
  try {
    gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,data.vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.indices,gl.STATIC_DRAW);
    return {
      ok:true, mesh:{vb:vertexBuffer,ib:indexBuffer,count:data.indices.length},
      triangles:data.triangles,
      dispose(){gl.deleteBuffer(vertexBuffer);gl.deleteBuffer(indexBuffer);}
    };
  } catch (error) {
    gl.deleteBuffer(vertexBuffer); gl.deleteBuffer(indexBuffer);
    return {ok:false,errors:[error?.message||"webgl-buffer-upload-failed"]};
  }
}
