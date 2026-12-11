// ASTRAL – Fotorealistinen lohikäärme: rasitustesti, VAIHE 2.
// Puhdas JS-mittaus renderöijän yhden puskurin skaalautumisesta.
// EI lataa repositorion koodia — mittaa vain JS-moottorin käyttäytymistä
// niillä mitoilla, joita 02cz-3d.js:n buildGeometry() käyttää:
// yksi indeksoimaton Float32Array, 7 floatia/kärki, 3 kärkeä/kolmio,
// rakennetaan ensin tavallisena JS-taulukkona ja muunnetaan
// new Float32Array(data) -kutsulla (ks. 02cz-3d.js ~r. 2330-2360).
// Ajo: node experiments/DRAGON-STRESS01/measure-buffer.mjs
import { performance } from 'node:perf_hooks';

const LADDER = [5454, 45000, 100000, 1000000, 5000000, 20000000];
const rows = [];

function fmtBytes(n) {
  if (n >= 1024 ** 3) return (n / 1024 ** 3).toFixed(2) + ' GiB';
  if (n >= 1024 ** 2) return (n / 1024 ** 2).toFixed(1) + ' MiB';
  return (n / 1024).toFixed(1) + ' KiB';
}

for (const tris of LADDER) {
  const verts = tris * 3;
  const floats = verts * 7;
  const bytes = floats * 4;
  const row = { triangles: tris, vertices: verts, floats, bytes, bytesHuman: fmtBytes(bytes) };
  // (a) Float32Array-varaus + täyttö.
  try {
    const t0 = performance.now();
    const buf = new Float32Array(floats);
    buf.fill(0.5);
    row.allocFillMs = Math.round((performance.now() - t0) * 10) / 10;
    // Varmista ettei täyttöä optimoida pois.
    row.checksum = buf[0] + buf[floats - 1];
  } catch (e) {
    row.allocFillMs = null;
    row.allocError = e.constructor.name + ': ' + e.message;
  }
  // (b) Tavallinen JS-taulukko + muunnos (kuten buildGeometry tekee).
  // Rajoitettu 1M kolmioon: 5M kolmiota = 105M lukua (~840 Mt) JS-taulukkona.
  if (tris <= 1000000) {
    try {
      const t0 = performance.now();
      const data = new Array(floats);
      for (let i = 0; i < floats; i++) data[i] = 0.5;
      const t1 = performance.now();
      const conv = new Float32Array(data);
      row.arrayBuildMs = Math.round((t1 - t0) * 10) / 10;
      row.arrayConvertMs = Math.round((performance.now() - t1) * 10) / 10;
      row.convertChecksum = conv[0] + conv[floats - 1];
    } catch (e) {
      row.arrayBuildMs = null;
      row.arrayError = e.constructor.name + ': ' + e.message;
    }
  } else {
    row.arrayBuildMs = 'skipped (>1M tris: JS number array would exceed ~840 MB)';
  }
  rows.push(row);
  console.log(JSON.stringify(row));
}

// (c) Tallennuskoko: JSON-koko lohikäärmeen mittakaavassa (oma generaattori).
{
  const parts = [];
  for (let p = 0; p < 71; p++) {
    const pts = [];
    for (let i = 0; i < 44; i++) pts.push([i * 0.01, Math.sin(i) * 0.1, Math.cos(i) * 0.1]);
    parts.push({ shape: 'sphere', name: 'Part ' + p, points: pts, edges: [], color: '#63c5a6', width: 0.003 });
  }
  const json = JSON.stringify({ format: 'ASTRAL_3D_DRAWING', version: 1, strokes: parts });
  console.log(JSON.stringify({
    jsonSizeDragonScale71Parts: json.length,
    jsonSizeHuman: fmtBytes(json.length),
    bytesPerPointApprox: Math.round(json.length / (71 * 44)),
    note: 'oma generaattori (71 osaa x 44 pistettä), ei Astralin koodia',
  }));
}

console.log(JSON.stringify({ summary: 'Float32Array 7 float/kärki; 20M kolmiota = 420M floatia = 1.68 GiB yhdessä puskurissa' }));
