#!/usr/bin/env python3
"""Generoi proseduraaliset 3MF-testitiedostot DRAGON-STRESS01-rasitustestiin.

Vain oma generointi (ruudukkoverkot) — ei ulkoisia malleja, P0-TOOL-säännön
mukaisesti. Tiedostot kirjoitetaan ZIP_STORED-muodossa (pakkaamaton), jotta
testiharnessin oma stored-ZIP-lukija pystyy lukemaan ne ilman fflatea.

3MF-malli: yksi <model>-XML, jossa <resources>/<object>/<mesh> ja
<build>/<item>. Tuonti tarkistaa (three-mf-d12.js, parseArchive):
  - tiedosto <= 5 Mt pakattuna, <= 35 Mt purettuna, ZIP-osia 1-64, ei ZIP64
  - per objekti: pisteitä <= 70 000, kolmioita <= 40 000
  - osia (build-item) 1-40
  - kolmioita yhteensä <= 45 000

Ajo: python3 generate-3mf-fixtures.py [--out DIR]
Oletus: tämän skriptin hakemisto.
"""
import argparse
import math
import os
import zipfile
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))


def grid(n, m, ox=0.0, oy=0.0, step=0.01):
    """Ruudukkoverkko: (n+1)x(m+1) pistettä, 2nm kolmiota."""
    verts = []
    for j in range(m + 1):
        for i in range(n + 1):
            verts.append((ox + i * step, oy + j * step, 0.0))
    tris = []
    cols = n + 1
    for j in range(m):
        for i in range(n):
            a = j * cols + i
            b = a + 1
            c = a + cols
            d = c + 1
            tris.append((a, b, d))
            tris.append((a, d, c))
    return verts, tris


def grid_for_triangles(target, ox=0.0, oy=0.0, step=0.01):
    """Verkko, jossa on tarkalleen `target` kolmiota (pariton: +1 erillinen)."""
    assert target >= 1
    base = target if target % 2 == 0 else target - 1
    # Etsi n,m siten että 2nm = base (n~m, neliönmuotoinen).
    m = max(1, int(math.isqrt(base // 2)))
    while base % (2 * m) != 0 and m > 1:
        m -= 1
    n = base // (2 * m)
    verts, tris = grid(n, m, ox, oy, step)
    assert len(tris) == base, (len(tris), base)
    if target % 2 == 1:
        # Yksi ylimääräinen kolmio uudella pisteellä.
        v0 = len(verts)
        verts.append((ox + 0.5, oy + 0.5, 0.05))
        tris.append((0, 1, v0))
    assert len(tris) == target
    return verts, tris


def model_xml(objects):
    """objects: lista (name, verts, tris). Palauttaa 3dmodel.model-XML:n."""
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<model unit="millimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">',
             ' <resources>']
    for idx, (name, verts, tris) in enumerate(objects, start=1):
        lines.append(f'  <object id="{idx}" name="{name}" type="model">')
        lines.append('   <mesh>')
        lines.append('    <vertices>')
        for (x, y, z) in verts:
            lines.append(f'     <vertex x="{x:.6f}" y="{y:.6f}" z="{z:.6f}"/>')
        lines.append('    </vertices>')
        lines.append('    <triangles>')
        for (a, b, c) in tris:
            lines.append(f'     <triangle v1="{a}" v2="{b}" v3="{c}"/>')
        lines.append('    </triangles>')
        lines.append('   </mesh>')
        lines.append('  </object>')
    lines.append(' </resources>')
    lines.append(' <build>')
    for idx in range(1, len(objects) + 1):
        lines.append(f'  <item objectid="{idx}"/>')
    lines.append(' </build>')
    lines.append('</model>')
    return '\n'.join(lines).encode('utf-8')


def write_3mf(path, objects):
    data = model_xml(objects)
    with zipfile.ZipFile(path, 'w', compression=zipfile.ZIP_STORED) as zf:
        zf.writestr('3D/3dmodel.model', data)
    return os.path.getsize(path), len(data)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=HERE)
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    plan = []

    def emit(fname, objects, note):
        p = os.path.join(args.out, fname)
        zsize, raw = write_3mf(p, objects)
        total_tris = sum(len(t) for _, _, t in objects)
        total_verts = sum(len(v) for _, v, _ in objects)
        plan.append((fname, len(objects), total_verts, total_tris, zsize, raw, note))
        print(f'{fname}: {len(objects)} osaa, {total_verts} pistettä, '
              f'{total_tris} kolmiota, zip {zsize} tavua, xml {raw} tavua ({note})')

    # Kolmiotikas: 1k / 10k / 40k / 45k / 45 001 / 100k.
    emit('tri-1000.3mf', [('Part', *grid_for_triangles(1000))], 'alle rajan')
    emit('tri-10000.3mf', [('Part', *grid_for_triangles(10000))], 'alle rajan')
    emit('tri-40000.3mf', [('Part', *grid_for_triangles(40000))], 'per-objekti max')
    emit('tri-45000.3mf',
         [('Part A', *grid_for_triangles(22500)),
          ('Part B', *grid_for_triangles(22500, ox=2.0))],
         'kokonaisraja tasan')
    emit('tri-45001.3mf',
         [('Part A', *grid_for_triangles(22501)),
          ('Part B', *grid_for_triangles(22500, ox=2.0))],
         'yksi yli kokonaisrajan')
    emit('tri-100000.3mf',
         [('Part A', *grid_for_triangles(40000)),
          ('Part B', *grid_for_triangles(40000, ox=2.0)),
          ('Part C', *grid_for_triangles(20000, ox=4.0))],
         'yli rajan + yli 5 Mt pakattuna (kokoraja laukeaa ensin)')
    # Osamäärä: 40 ok / 41 liikaa.
    one_tri = ([(0.0, 0.0, 0.0), (1.0, 0.0, 0.0), (0.0, 1.0, 0.0)],
               [(0, 1, 2)])
    emit('parts-40.3mf',
         [(f'Part {i}', *one_tri) for i in range(40)], 'osaraja tasan')
    emit('parts-41.3mf',
         [(f'Part {i}', *one_tri) for i in range(41)], 'yksi osa yli rajan')
    # Pisteraja: 70 001 pistettä, 1 kolmio.
    verts = [(i * 0.001, (i % 100) * 0.001, 0.0) for i in range(70001)]
    emit('verts-70001.3mf', [('Part', verts, [(0, 1, 2)])], 'yksi piste yli rajan')
    # Per-objekti kolmioraja: 40 001 kolmiota yhdessä objektissa.
    emit('tris-per-object-40001.3mf',
         [('Part', *grid_for_triangles(40001))], 'yksi kolmio yli per-objekti-rajan')

    print(f'Valmis: {len(plan)} fixtureä hakemistossa {args.out}')


if __name__ == '__main__':
    main()
